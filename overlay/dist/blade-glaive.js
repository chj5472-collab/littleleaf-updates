'use strict';
let activeGlaive=null;
let glaiveShards=[];
let glaiveSparks=[];
function resetGlaive(){
 activeGlaive=null;glaiveShards=[];glaiveSparks=[];
}
function startGlaive(a,rank=p.jobSkills?.moonGlaive||1){
 Object.assign(a,{duration:.38,hit:true});
 activeGlaive={phase:'windup',age:0,dir:a.dir,x:p.x,y:p.y-60,power:basicPower(),spinMultiplier:bladePercent('moonGlaive',rank)/100,shardMultiplier:bladePercent('glaiveShard',rank)/100,hit:new Set(),ticks:0};
}
function glaiveContact(m,dir,power){
 damageMob(m,'moonGlaive',dir,power,0,false);
}
function strikeGlaivePath(b,x,y,radius,multiplier,once){
 for(const m of mobs){
  if(!m.alive||(once&&b.hit.has(m))||!segmentCrossesMonster(m,x,y,b.x,b.y,radius*1.5,radius*1.5))continue;
  if(once)b.hit.add(m);
  glaiveContact(m,Math.sign(b.x-x)||b.dir,b.power*multiplier);
 }
}
function burstGlaive(b){
 if(b.phase!=='spin')return;
 b.phase='burst';b.age=0;b.hit.clear();
 strikeGlaivePath(b,b.x,b.y,135,2.2,true);
 for(let i=0;i<4;i++){
  const angle=(i+.5)*Math.PI/2;
  glaiveShards.push({x:b.x,y:b.y,angle,power:b.power*b.shardMultiplier,hits:0,speed:190,launch:.13,bank:0,turn:i%2?1:-1,target:null});
 }
 leafSound.play('dualContact');
}
function recallGlaive(){
 const b=activeGlaive;
 if(!b)return false;
 if(b.phase==='spin')burstGlaive(b);
 else if(b.phase==='windup'||b.phase==='out')b.recall=true;
 return true;
}
function updateMainGlaive(b,dt){
 b.age+=dt;
 const x=b.x,y=b.y;
 if(b.phase==='windup'){
  if(b.age<.14)return;
  b.x=p.x+24*b.dir;b.y=p.y-60;b.end=Math.max(35,Math.min(WORLD-35,b.x+300*b.dir));
  b.phase='out';b.age=0;leafSound.play('dualThrust');
 }else if(b.phase==='out'){
  const travel=Math.min(Math.abs(b.end-x),920*dt);
  b.x=x+Math.sign(b.end-x)*travel;
  strikeGlaivePath(b,x,y,65,1.3,true);
  if(Math.abs(b.end-b.x)<.01){b.phase='spin';b.age=0;if(b.recall)burstGlaive(b);}
 }else if(b.phase==='spin'){
  const due=Math.min(20,Math.floor((b.age+.000001)*4));
  while(b.ticks<due){
   b.ticks++;strikeGlaivePath(b,x,y,90,b.spinMultiplier,false);
   if(b.ticks%4===1)leafSound.play('dualSlash');
  }
  if(b.age>=5)burstGlaive(b);
 }else if(b.phase==='burst'){
  if(b.age>=.19){b.phase='back';b.age=0;b.hit.clear();}
 }else{
  const dx=p.x-x,dy=p.y-60-y,d=Math.hypot(dx,dy);
  const t=Math.min(1,1050*dt/(d||1));
  b.x+=dx*t;b.y+=dy*t;b.dir=Math.sign(dx)||b.dir;
  strikeGlaivePath(b,x,y,65,1.5,true);
  if(t===1){
   activeGlaive=null;leafSound.play('dualSlash');
   if(!action)action={kind:'moonGlaive',catching:true,dir:p.dir,elapsed:0,duration:.21,hit:true};
  }
 }
}
function updateGlaiveShards(dt){
 for(const s of glaiveShards){
  if(s.bank>0){
   s.bank=Math.max(0,s.bank-dt);
   const progress=1-s.bank/.32;
   s.speed=Math.max(135,s.speed-2250*dt);
   s.angle+=s.turn*(1+7*progress)*dt;
   s.x+=Math.cos(s.angle)*s.speed*dt;s.y+=Math.sin(s.angle)*s.speed*dt;
   continue;
  }
  s.speed=Math.min(860,s.speed+1500*dt);
  if(s.launch>0){
   s.launch-=dt;s.x+=Math.cos(s.angle)*s.speed*dt;s.y+=Math.sin(s.angle)*s.speed*dt;continue;
  }
  if(!s.target?.alive){
   let nearest=Infinity;s.target=null;
   for(const m of mobs){
    if(!m.alive)continue;
    const d=Math.hypot(m.x-s.x,m.y-monsterHitHeight(m)/2-s.y);
    if(d<nearest){nearest=d;s.target=m;}
   }
  }
  const m=s.target;if(!m)continue;
  const dx=m.x-s.x,dy=m.y-monsterHitHeight(m)/2-s.y,d=Math.hypot(dx,dy);
  const delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-s.angle),Math.cos(Math.atan2(dy,dx)-s.angle));
  const maxTurn=(8+s.speed/Math.max(d,12))*dt;
  s.angle+=Math.max(-maxTurn,Math.min(maxTurn,delta));
  const travel=s.speed*dt;
  const vx=Math.cos(s.angle),vy=Math.sin(s.angle);
  s.x+=vx*travel;s.y+=vy*travel;
  const closest=Math.max(0,Math.min(travel,dx*vx+dy*vy));
  if(Math.hypot(dx-vx*closest,dy-vy*closest)>19)continue;
  s.hits++;glaiveContact(m,Math.sign(dx)||1,s.power);
  glaiveSparks.push({x:s.x,y:s.y,angle:s.angle,frame:[3,9,11][s.hits-1],life:.14});
  leafSound.play('dualContact');s.bank=.32;s.target=null;
 }
 glaiveShards=glaiveShards.filter(s=>s.hits<3);
}
function updateGlaive(dt){
 if(!activeGlaive&&!glaiveShards.length&&!glaiveSparks.length)return;
 if(p.hp<=0||!isBladeDancer()){resetGlaive();return;}
 glaiveSparks=glaiveSparks.filter(s=>(s.life-=dt)>0);
 if(activeGlaive)updateMainGlaive(activeGlaive,dt);
 updateGlaiveShards(dt);
}
function drawGlaiveWorld(g){
 if(!activeGlaive&&!glaiveShards.length&&!glaiveSparks.length)return;
 const sheet=portraitLayer('glaive-fx','blade-dancer');
 if(!sheet?.naturalWidth)return;
 function sprite(row,col,x,y,w,h,flip,angle){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(flip,1);
  g.drawImage(sheet,col*364,row*364,364,364,-w/2,-h/2,w,h);g.restore();
 }
 const b=activeGlaive;
 if(b&&b.phase!=='windup'){
  const row={out:0,spin:1,burst:2,back:3}[b.phase];
  const col=row===2?Math.min(3,Math.floor(b.age*22)):Math.floor(b.age*18)%4;
  sprite(row,col,b.x,b.y,row===2?495:390,row===2?426:336,row===3?-b.dir:b.dir,0);
 }
 // Correct for the heading painted into each cell before rotating to the live velocity.
 const headings=[-.4,-.4,-.4,0,.18,1.05,2.5,3.14,3.14,3.14,-2.6,0];
 function shardSprite(s,frame,size){
  sprite(4+Math.floor(frame/4),frame%4,s.x,s.y,size,size,1,s.angle-headings[frame]);
 }
 for(const s of glaiveShards){
  let frame=s.speed<350?0:s.speed<600?1:2;
  if(s.bank>0)frame=4+Math.min(3,Math.floor((.32-s.bank)/.08));
  else if(s.hits>0)frame=s.speed<420?7:s.speed<650?8:10;
  shardSprite(s,frame,122);
 }
 for(const s of glaiveSparks)shardSprite(s,s.frame,148);
}
function drawGlaivePose(g,x,y,scale,a){
 const body=portraitLayer('glaive-body','blade-dancer');
 if(!body?.naturalWidth)return;
 const frame=a.catching?4+Math.min(1,Math.floor(a.elapsed/.105)):Math.min(3,Math.floor(a.elapsed/.077));
 g.save();g.translate(x,y);g.scale(a.dir*scale,scale);
 g.drawImage(body,frame*256,custom.gender==='female'?256:0,256,256,-87,-164,174,174);g.restore();
}
