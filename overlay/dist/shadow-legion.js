'use strict';
const legionNames=['dagger','scythe','claw','bow'];
function legionFloor(x,y){
 return platforms.filter(b=>x>=b.x&&x<=b.x+b.w&&b.y>=y-2).reduce((f,b)=>Math.min(f,b.y),GROUND);
}
function legionStandNear(t,desired){
 const base=t.base??legionFloor(t.x,t.y);
 const ledge=platforms.find(b=>b.y===base&&t.x>=b.x&&t.x<=b.x+b.w);
 const x=ledge?Math.max(ledge.x,Math.min(ledge.x+ledge.w,desired)):Math.max(20,Math.min(WORLD-20,desired));
 return {x,y:legionFloor(x,base)};
}
function legionAnchor(offset){
 const floor=legionFloor(p.x,p.y);
 const ledge=platforms.find(b=>b.y===floor&&p.x>=b.x&&p.x<=b.x+b.w);
 const left=ledge?ledge.x:25,right=ledge?ledge.x+ledge.w:WORLD-25;
 return {x:Math.max(left,Math.min(right,p.x+offset)),y:floor};
}
function summonLegion(){
 const members=legionNames.map((_,i)=>({...legionAnchor((i-1.5)*49),i,vy:0,dir:p.dir,clock:0,pose:'rise',cycle:0,delay:i*.09}));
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
 const hurt=(m,mult)=>damageMob(m,'piercing',dir,r.power*2*mult,0,false);
 if(s.i===3){
  const angle=Math.atan2(t.y-32-(s.y-58),t.x-s.x);
  for(const spread of skill==='first'?[-.25,0,.25]:[0]){
   r.bolts.push({x:s.x,y:s.y-58,angle:angle+spread,life:.50,hits:new Set(),pierce:skill==='second',power:r.power*2*(skill==='attack'?.55:1.05)});
  }
  leafSound.play('bowRelease');return;
 }
 if(s.i===0&&skill!=='attack'){
  Object.assign(s,legionStandNear(t,t.x+(s.hitIndex%2?1:-1)*38*dir));s.dir=Math.sign(t.x-s.x)||dir;
 }
 if(s.i===1&&skill==='first'&&!yokaiBoss(t))t.x+=Math.sign(s.x-t.x)*Math.min(100,Math.abs(s.x-t.x));
 if(s.i===2&&skill==='second'){Object.assign(s,legionStandNear(t,t.x));}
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
 const candidates=mobs.filter(m=>m.alive&&Math.abs(m.x-p.x)<790);
 const boss=candidates.find(yokaiBoss);
 if(boss)s.target=boss;
 else {
  const available=candidates.filter(m=>!r.members.some(other=>other!==s&&other.target===m));
  if(!available.includes(s.target)){
  available.sort((a,b)=>Math.hypot(s.x-a.x,s.y-a.y)-Math.hypot(s.x-b.x,s.y-b.y));
  s.target=available[0];
  }
 }
 const target=s.target,home=legionAnchor((s.i-1.5)*49);
 const gx=target?.x??home.x,gy=target?(target.base??legionFloor(target.x,target.y)):home.y;
 const dx=gx-s.x,dy=gy-s.y,reach=[54,72,58,225][s.i];
 const threshold=target&&Math.abs(dy)<28?reach:5;
 const travel=Math.max(0,Math.abs(dx)-threshold);
 if(Math.abs(dx)>7)s.dir=Math.sign(dx);
 s.x=Math.max(15,Math.min(WORLD-15,s.x+Math.sign(dx)*Math.min(travel,dt*315)));
 // Jump toward the platform bearing the target; pass through upper floors on ascent.
 if(dy < -28&&Math.abs(dx)<210&&s.vy===0)s.vy=-Math.sqrt(2*1500*(-dy+28));
 const oldY=s.y;s.vy+=1500*dt;s.y+=s.vy*dt;
 let floor=GROUND;
 if(s.vy>=0)for(const b of platforms){
  if(b.y>=gy-2&&s.x>=b.x&&s.x<=b.x+b.w&&oldY<=b.y+1&&s.y>=b.y)floor=Math.min(floor,b.y);
 }
 if(s.y>=floor){s.y=floor;s.vy=0;}
 s.pose=s.vy?'jump':travel>3?'walk':'idle';
 if(target&&!s.vy&&Math.abs(dx)<=reach+12&&Math.abs(gy-s.y)<28&&s.clock>.20+s.delay){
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
 if(prev<1.23&&r.clock>=1.23)leafSound.play('bowRelease');
 if(!r.blasted&&r.clock>=1.79){
  r.blasted=true;leafSound.play('heavySlash');
  for(const m of mobs)if(m.alive&&Math.abs(m.x-r.x)<322.5&&Math.abs(m.y-r.y)<217.5)
   damageMob(m,'piercing',r.dir,r.power*14,0,false);
 }
 if(r.clock>=3.46)r.life=0;
}
function drawLegionFrame(key,frame,row,x,y,size,dir,final=false){
 const image=portraitLayer(key,'shadow-legion');if(!image.naturalWidth)return;
 const cell=final?image.naturalWidth/4:144;
 // Pixel baseline measured from the grounded poses of each assassin.
 const id=Number(key[0]);
 const soles=key.endsWith('-move')&&row===2?[133,134,136,137]:[128,134,136,134];
 const baseline=final?(key==='gather'?1:.91):soles[id]/144;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.drawImage(image,frame*cell,row*cell,cell,cell,-size/2,-size*baseline,size,size);ctx.restore();
}
function drawLegion(r){
 if(r.phase==='finish'){
  const offsets=[-110,-175,110,175];
  if(r.clock<.35){
   const u=r.clock/.35,e=u*u*(3-2*u);
   for(const s of r.members){
    const gx=r.x+offsets[s.i]*r.dir;
    drawLegionFrame(s.i+'-summon',Math.min(7,Math.floor(u*8)),1,s.x+(gx-s.x)*e,s.y+(r.y-s.y)*e-32*Math.sin(u*Math.PI),112,s.dir);
   }
  }else if(r.clock<1.23){
   const frame=Math.min(15,Math.floor((r.clock-.35)*16/.88));
   drawLegionFrame('gather',frame%4,Math.floor(frame/4),r.x,r.y,460,r.dir,true);
  }else if(r.clock<2.91){
   const frame=Math.min(47,Math.floor((r.clock-1.23)*48/1.68));
   if(frame<8){
    ctx.save();ctx.globalAlpha*=1-frame/8;
    drawLegionFrame('gather',3,3,r.x,r.y,460,r.dir,true);ctx.restore();
   }
   const phase=['ignition','eruption','afterglow'][Math.floor(frame/16)];
   drawLegionFrame(phase,frame%4,Math.floor(frame/4)%4,r.x,r.y,727.5,r.dir,true);
  }else{
   for(const s of r.members)drawLegionFrame(s.i+'-summon',Math.min(7,Math.floor((r.clock-2.91)*15)),1,r.x+offsets[s.i]*r.dir,r.y,112,s.i<2?r.dir:-r.dir);
  }
  return;
 }
 for(const s of r.members){
  const skill=['first','second'].includes(s.pose),rise=s.pose==='rise';
  const sheet=rise?'summon':skill?'skill':'move';
  const row=s.pose==='second'||s.pose==='jump'?1:s.pose==='attack'?2:0;
  const frame=s.pose==='idle'?0:rise?Math.min(7,Math.max(0,Math.floor((s.clock-s.delay)*15))):skill||s.pose==='attack'?Math.min(7,Math.floor(s.clock*12)):Math.floor(s.clock*12)%8;
  const height=0;
  drawLegionFrame(s.i+'-'+sheet,frame,row,s.x,s.y-height,112,s.dir);
 }
 for(const b of r.bolts){
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);ctx.strokeStyle='#ce9afc';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(0,0);ctx.lineTo(-6,-3);ctx.stroke();ctx.restore();
 }
}
