'use strict';
const legionNames=['dagger','scythe','claw','bow'];
function legionFloor(x,y){
 return platforms.filter(b=>x>=b.x&&x<=b.x+b.w&&b.y>=y-2).reduce((f,b)=>Math.min(f,b.y),GROUND);
}
function legionAnchor(offset){
 const floor=legionFloor(p.x,p.y);
 const ledge=platforms.find(b=>b.y===floor&&p.x>=b.x&&p.x<=b.x+b.w);
 const left=ledge?ledge.x:25,right=ledge?ledge.x+ledge.w:WORLD-25;
 return {x:Math.max(left,Math.min(right,p.x+offset)),y:floor};
}
function summonLegion(){
 const members=legionNames.map((_,i)=>({...legionAnchor((i-1.5)*49),i,dir:p.dir,clock:0,pose:'rise',cycle:0,delay:i*.09}));
 addPlayerProjectile({kind:'shadowLegion',fieldOrigin:true,...legionAnchor(0),members,age:0,phase:'hunt',power:basicPower(),life:15,bolts:[]});
 leafSound.play('soulAbsorb');
}
function finishLegion(r){
 if(r.phase!=='hunt')return;
 Object.assign(r,legionAnchor(p.dir*215),{phase:'finish',clock:0,dir:p.dir,blasted:false,bolts:[]});
 leafSound.play('pierceDraw');
}
function legionStrike(r,s,t){
 const skill=s.pose,dir=s.dir;
 const hurt=(m,mult)=>damageMob(m,'piercing',dir,r.power*mult,0,false);
 if(s.i===3){
  const angle=Math.atan2(t.y-32-(s.y-58),t.x-s.x);
  for(const spread of skill==='first'?[-.25,0,.25]:[0]){
   r.bolts.push({x:s.x,y:s.y-58,angle:angle+spread,life:.50,hits:new Set(),pierce:skill==='second',power:r.power*(skill==='attack'?.55:1.05)});
  }
  leafSound.play('bowRelease');return;
 }
 if(s.i===0&&skill!=='attack'){
  s.x=Math.max(20,Math.min(WORLD-20,t.x+(s.hitIndex%2?1:-1)*38*dir));s.y=t.y;s.dir=Math.sign(t.x-s.x)||dir;
 }
 if(s.i===1&&skill==='first'&&!t.king)t.x+=Math.sign(s.x-t.x)*Math.min(100,Math.abs(s.x-t.x));
 if(s.i===2&&skill==='second'){s.x=t.x;s.y=t.y;}
 const radius=skill==='attack'?82:s.i===1?170:110;
 for(const m of mobs)if(m.alive&&Math.abs(s.x-m.x)<=radius&&Math.abs(s.y-m.y)<95)hurt(m,skill==='attack'?.55:1.05);
 leafSound.play(s.i===2?'fighterPunch':'pierceHit');
}
function advanceLegionMember(r,s,dt){
 s.clock+=dt;
 if(s.pose==='rise'){if(s.clock<.55+s.delay)return;s.pose='walk';s.clock=0;}
 if(['attack','first','second'].includes(s.pose)){
  const times=s.i===2&&s.pose==='first'?[.15,.25,.35,.45]:s.i===0&&s.pose==='second'?[.22,.42]:[.34];
  while(s.hitIndex<times.length&&s.clock>=times[s.hitIndex]){
   if(s.target?.alive)legionStrike(r,s,s.target);
   s.hitIndex++;
  }
  if(s.clock<.70)return;
  s.pose='walk';s.clock=0;
 }
 const options=mobs.filter(m=>m.alive&&Math.abs(m.x-p.x)<790)
  .sort((a,b)=>Number(!!b.king)-Number(!!a.king)||Math.abs(s.x-a.x)-Math.abs(s.x-b.x));
 const target=options[0]?.king?options[0]:options[s.i%Math.max(1,options.length)];
 const range=s.i===3?225:s.i===1?68:42;
 const goal=target?{x:target.x-(Math.sign(target.x-s.x)||s.dir)*range,y:target.y}:legionAnchor((s.i-1.5)*49);
 const dx=goal.x-s.x,dy=goal.y-s.y;
 s.dir=Math.sign((target?.x??goal.x)-s.x)||s.dir;
 s.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*475);
 s.y+=Math.sign(dy)*Math.min(Math.abs(dy),dt*450);
 s.pose=Math.abs(dy)>6?'jump':Math.abs(dx)>6?'walk':'idle';
 if(target&&Math.abs(dx)<35&&Math.abs(dy)<28&&s.clock>.24+s.delay){
  s.target=target;s.pose=['attack','first','attack','second'][s.cycle++%4];s.hitIndex=0;s.clock=0;
 }
}
function advanceLegion(r,dt){
 if(r.phase==='hunt'){
  r.age+=dt;
  for(const s of r.members)advanceLegionMember(r,s,dt);
  for(const b of r.bolts){
   const x=b.x,y=b.y;b.x+=Math.cos(b.angle)*dt*990;b.y+=Math.sin(b.angle)*dt*990;b.life-=dt;
   for(const m of mobs)if(m.alive&&!b.hits.has(m)&&segmentCrossesMonster(m,x,y,b.x,b.y,4,4)){
    b.hits.add(m);damageMob(m,'arrow',Math.sign(b.x-x)||1,b.power,0,false);
    if(!b.pierce){b.life=0;break;}
   }
  }
  r.bolts=r.bolts.filter(b=>b.life>0);
  if(r.age>=10)finishLegion(r);
  return;
 }
 const prev=r.clock;r.clock+=dt;
 if(prev<.62&&r.clock>=.62)leafSound.play('bowRelease');
 if(!r.blasted&&r.clock>=.89){
  r.blasted=true;leafSound.play('heavySlash');
  for(const m of mobs)if(m.alive&&Math.abs(m.x-r.x)<215&&Math.abs(m.y-r.y)<145)
   damageMob(m,'piercing',r.dir,r.power*14,0,false);
 }
 if(r.clock>=1.86)r.life=0;
}
function drawLegionFrame(key,frame,row,x,y,size,dir,final=false){
 const image=portraitLayer(key,'shadow-legion');if(!image.naturalWidth)return;
 const cell=final?320:144;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.drawImage(image,frame*cell,row*cell,cell,cell,-size/2,-size,size,size);ctx.restore();
}
function drawLegion(r){
 if(r.phase==='finish'){
  if(r.clock<1.26){
   const f=[0,.16,.32,.62,.76,.89].filter(v=>r.clock>=v).length-1;
   drawLegionFrame('final',f%3,Math.floor(f/3),r.x,r.y,490,r.dir,true);
  }else{
   for(const s of r.members)drawLegionFrame(s.i+'-summon',Math.min(7,Math.floor((r.clock-1.26)*14)),1,r.x+[-110,-175,110,175][s.i]*r.dir,r.y,112,s.i<2?r.dir:-r.dir);
  }
  return;
 }
 for(const s of r.members){
  const skill=['first','second'].includes(s.pose),rise=s.pose==='rise';
  const sheet=rise?'summon':skill?'skill':'move';
  const row=s.pose==='second'||s.pose==='jump'?1:s.pose==='attack'?2:0;
  const frame=s.pose==='idle'?0:rise?Math.min(7,Math.max(0,Math.floor((s.clock-s.delay)*15))):skill||s.pose==='attack'?Math.min(7,Math.floor(s.clock*12)):Math.floor(s.clock*12)%8;
  const height=s.pose==='jump'?18*Math.abs(Math.sin(s.clock*8)):0;
  drawLegionFrame(s.i+'-'+sheet,frame,row,s.x,s.y-height,112,s.dir);
 }
 for(const b of r.bolts){
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);ctx.strokeStyle='#ce9afc';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(0,0);ctx.lineTo(-6,-3);ctx.stroke();ctx.restore();
 }
}
