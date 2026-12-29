'use strict';
// Holy Revelation: 15 paid ranks, 12 independent tracking blades, then one fused blow.
// All motion and weapon textures are independent; the giant weapon is scaled independently of the body.
const revelationConfig=Object.freeze({count:12,hunt:10,interval:1,reach:780,bladeSpeed:820,bladeAcceleration:1320,slamDuration:1.05,weaponBodyRatio:4.5,impactWidth:800,impactHeight:800,impactDuration:1.15});
const revelationArt=['revelation-summon','revelation-flight','revelation-fusion','revelation-impact','revelation-blade','revelation-great'];
function revelationImages(){return [...revelationArt.map(n=>portraitLayer(n,'paladin')),paladinImage('revelation-summon'),paladinImage('revelation-slam')];}
const revelationHands={
 male:[[31,-83],[55,-106],[53,-167],[36,-195],[15,-222],[13,-223],[20,-209],[-17,-160],[54,-51],[53,-73],[52,-92],[35,-96]],
 female:[[34,-80],[39,-95],[58,-157],[32,-192],[16,-217],[2,-210],[-6,-173],[47,-52],[39,-56],[42,-56],[38,-57],[24,-58]]
};
const revelationAngles=[-.08,-.32,-.70,-1.05,-1.65,-2.25,-2.62,-1.25,.09,.09,.08,.11];
function revelationUnit(scale){return 124*scale/(.85*226);}
function revelationWeaponGeometry(x,y,scale,dir,frame){
 const u=revelationUnit(scale),hand=revelationHands[custom.gender==='female'?'female':'male'][frame];
 const len=226*u*revelationConfig.weaponBodyRatio,anchor=.115*len;
 const hx=x+dir*hand[0]*u,hy=y+hand[1]*u;
 let angle=revelationAngles[frame];
 if(frame>=8)angle=Math.asin(Math.max(-1,Math.min(1,(y-hy)/(len-anchor))));
 return {hx,hy,len,anchor,angle,tipX:hx+dir*Math.cos(angle)*(len-anchor),tipY:hy+Math.sin(angle)*(len-anchor)};
}
function beginRevelation(){
 const dir=p.dir,rank=p.jobSkills.holyRevelation;
 holyState.casts.set('holyRevelation',++holyState.serial);
 holyState.revelation={phase:'summon',age:0,rank,power:basicPower(),damage:paladinPercent('holyRevelation',rank)/100,finalDamage:paladinPercent('revelationFinal',rank)/100,dir,x:p.x,y:p.y,blades:[],soundWait:0};
 action={kind:'holyRevelation',dir,elapsed:0,duration:.8,hit:true};
 leafSound.play('revelationSummon');
}
function revelationRecall(){
 const r=holyState.revelation;
 if(!r||!['summon','hunt'].includes(r.phase))return false;
 r.requested=true;
 return true;
}
function startRevelationHunt(r){
 r.phase='hunt';r.age=0;
 for(let i=0;i<revelationConfig.count;i++){
  const a=-Math.PI+(i+.5)*Math.PI/revelationConfig.count;
  const launchSpeed=520;
  r.blades.push({i,x:r.x+Math.cos(a)*123,y:r.y-80+Math.sin(a)*123,angle:a,cycle:i/12,cool:i/12,
   vx:Math.cos(a)*launchSpeed,vy:Math.sin(a)*launchSpeed,target:null,trail:[]});
 }
 leafSound.play('revelationLaunch');
}
function revelationBoss(m){return !!(m.king||m.boss||m.isBoss);}
function revelationTargets(){
 const reach=revelationConfig.reach;
 return mobs.filter(m=>m.alive&&Math.hypot(m.x-p.x,m.y-p.y)<=reach)
  .sort((a,b)=>(Number(revelationBoss(b))-Number(revelationBoss(a)))||Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
}
function assignRevelationTargets(r,candidates){
 const boss=candidates.find(revelationBoss);
 if(boss){for(const b of r.blades)b.target=boss;return;}
 const normal=candidates.filter(m=>!revelationBoss(m)),counts=new Map();
 for(const b of r.blades){
  if(!b.target?.alive||!normal.includes(b.target)||(counts.get(b.target)||0)>=2)b.target=null;
  else counts.set(b.target,(counts.get(b.target)||0)+1);
 }
 for(const b of r.blades)if(!b.target){
  const target=normal.filter(m=>(counts.get(m)||0)<2)
   .sort((a,c)=>(counts.get(a)||0)-(counts.get(c)||0)||Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y))[0]||null;
  b.target=target;
  if(target)counts.set(target,(counts.get(target)||0)+1);
 }
}
function steerRevelationBlade(b,gx,gy,dt){
 const dx=gx-b.x,dy=gy-b.y,d=Math.hypot(dx,dy)||1;
 const desiredX=dx/d*revelationConfig.bladeSpeed,desiredY=dy/d*revelationConfig.bladeSpeed;
 const changeX=desiredX-b.vx,changeY=desiredY-b.vy,change=Math.hypot(changeX,changeY)||1;
 const amount=Math.min(change,revelationConfig.bladeAcceleration*dt);
 b.vx+=changeX/change*amount;b.vy+=changeY/change*amount;
 const speed=Math.hypot(b.vx,b.vy),max=revelationConfig.bladeSpeed;
 if(speed>max){b.vx=b.vx/speed*max;b.vy=b.vy/speed*max;}
 const ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(Math.hypot(b.vx,b.vy)>8)b.angle=Math.atan2(b.vy,b.vx);
 return {ox,oy};
}
function startRevelationFusion(r){
 r.phase='fusion';r.age=0;r.dir=p.dir;
 action={kind:'holyRevelationGather',dir:r.dir,elapsed:0,duration:.75,hit:true};
 r.blades.forEach(b=>{b.sx=b.x;b.sy=b.y;});
 leafSound.play('revelationGather');
}
function tickRevelation(dt){
 const r=holyState.revelation;
 if(!r)return;
 r.soundWait=Math.max(0,r.soundWait-dt);
 r.age+=dt;
 if(r.phase==='summon'){
  if(r.age>=.8)startRevelationHunt(r);
  return;
 }
 if(r.phase==='hunt'){
  const candidates=revelationTargets();
  assignRevelationTargets(r,candidates);
  let hit=false;
  for(const b of r.blades){
   b.cool=Math.max(0,b.cool-dt);b.cycle+=dt;
   const target=b.target;
   const orbit=b.i*Math.PI*2/12+r.age*2.4;
   const tx=target?target.x:p.x+Math.cos(orbit)*128,ty=target?target.y-monsterHitHeight(target)*.55:p.y-105+Math.sin(orbit)*55;
   const {ox,oy}=steerRevelationBlade(b,tx,ty,dt);
   if(target&&!b.cool&&segmentCrossesMonster(target,ox,oy,b.x,b.y,13,13)){
    damageMob(target,'holyRevelation',Math.sign(b.vx)||p.dir,r.power*r.damage,0,false,b.i%3*10);
    target.knock=0;b.cool=revelationConfig.interval;hit=true;
   }
  }
  if(hit&&!r.soundWait){leafSound.play('revelationCut');r.soundWait=.095;}
  if(r.age>=revelationConfig.hunt||r.requested){
   if(!action&&!arch.remaining&&p.vy===0)startRevelationFusion(r);
   else {r.phase='waiting';r.age=0;}
  }
  return;
 }
 if(r.phase==='waiting'){
  if(!action&&!arch.remaining&&p.vy===0)startRevelationFusion(r);
  return;
 }
 if(r.phase==='fusion'){
  const q=Math.min(1,r.age/.75),ease=q*q*(3-2*q);
  for(const b of r.blades){const swirl=(1-q)*45;
   b.x=b.sx+(p.x+p.dir*40-b.sx)*ease+Math.cos(b.i*Math.PI/6+r.age*11)*swirl;
   b.y=b.sy+(p.y-95-b.sy)*ease+Math.sin(b.i*Math.PI/6+r.age*11)*swirl;
   b.angle=Math.atan2(p.y-95-b.y,p.x+p.dir*40-b.x);
  }
  if(q>=1&&!action&&!arch.remaining){
   r.phase='slam';r.age=0;r.dir=p.dir;
   action={kind:'holyRevelationSlam',dir:r.dir,elapsed:0,duration:revelationConfig.slamDuration,hit:true};
   leafSound.play('revelationWind');
  }
  return;
 }
 if(r.phase==='slam'){
  if(r.age>=revelationConfig.slamDuration){holyState.revelation=null;}
 }
 if(r.phase==='impact'&&r.age>=revelationConfig.impactDuration)holyState.revelation=null;
}
function advanceRevelation(a,previous){
 const r=holyState.revelation;
 if(a.kind!=='holyRevelationSlam'||!r||a.revelationHit)return;
 const at=a.duration*8/12;
 if(a.elapsed<at)return;
 a.revelationHit=true;
 const s=fieldArtScale.player,geom=revelationWeaponGeometry(p.x,p.y,s,a.dir,8);
 r.phase='impact';r.age=0;r.impactX=Math.max(0,Math.min(WORLD,geom.tipX));r.impactY=p.y;
 const radius=revelationConfig.impactWidth*s*.5,high=revelationConfig.impactHeight*s*.60;
 for(const m of mobs){
  if(!m.alive)continue;
  const my=m.y-monsterHitHeight(m)*.5;
  const explosion=Math.hypot((m.x-r.impactX)/radius,(my-r.impactY)/high)<=1;
  const blade=segmentCrossesMonster(m,geom.hx,geom.hy,geom.tipX,geom.tipY,35*s,75*s);
  if(explosion||blade){damageMob(m,'holyRevelation',a.dir,r.power*r.finalDamage,.20,false);m.knock=0;}
 }
 leafSound.play('revelationImpact');
}
// The two sheets have luminous pixels right up to the cut between frames.
// Isolate one native-size tile before scaling, including on a repeated render.
// One 256 x 256 RGBA surface (256 KiB), shared by both phases and all casts.
let revelationTileCache;
function revelationTileBuffer(){
 if(revelationTileCache)return revelationTileCache;
 if(typeof document==='undefined'||!document.createElement)return null;
 const tile=document.createElement('canvas');
 tile.width=tile.height=256;
 const ctx=tile.getContext('2d');
 if(!ctx)return null;
 function feather(vertical,near,far){
  const mask=ctx.createLinearGradient(0,0,vertical?0:256,vertical?256:0);
  for(let i=0;i<=8;i++){
   const t=i/8,alpha=t*t*(3-2*t),color='rgba(0,0,0,'+alpha+')';
   mask.addColorStop((2+t*(near-2))/256,color);
   mask.addColorStop(1-(2+t*(far-2))/256,color);
  }
  return mask;
 }
 // The blade touches the ground at 92% height. Keep that contact fully lit.
 return revelationTileCache={tile,ctx,sides:feather(false,40,40),
  impact:feather(true,32,16),fusion:feather(true,32,32)};
}
function revelationDrawTile(g,name,frame,cw,ch,cols,x,y,w,h){
 const image=portraitLayer(name,'paladin');
 if(!image?.naturalWidth||!image.naturalHeight||image.complete===false)return;
 const sx=(frame%cols)*cw,sy=Math.floor(frame/cols)*ch;
 if(sx<0||sy<0||sx+cw>image.naturalWidth||sy+ch>image.naturalHeight)return;
 const edge=name==='revelation-impact'||name==='revelation-fusion';
 const buffer=edge&&cw===256&&ch===256&&revelationTileBuffer();
 if(!buffer){g.drawImage(image,sx,sy,cw,ch,x,y,w,h);return;}
 if(buffer.image!==image||buffer.frame!==frame||buffer.name!==name){
  const c=buffer.ctx;
  c.globalCompositeOperation='copy';
  c.drawImage(image,sx,sy,cw,ch,0,0,cw,ch);
  c.globalCompositeOperation='destination-in';
  c.fillStyle=buffer.sides;c.fillRect(0,0,cw,ch);
  c.fillStyle=name==='revelation-impact'?buffer.impact:buffer.fusion;
  c.fillRect(0,0,cw,ch);
  buffer.image=image;buffer.frame=frame;buffer.name=name;
 }
 g.drawImage(buffer.tile,x,y,w,h);
}
function drawRevelationPose(g,x,y,scale,a){
 const slam=a.kind==='holyRevelationSlam',gather=a.kind==='holyRevelationGather';
 const image=paladinImage(slam||gather?'revelation-slam':'revelation-summon');
 if(!image?.naturalWidth)return false;
 const frame=gather?0:Math.min(11,Math.floor(a.elapsed/a.duration*12)),u=revelationUnit(scale);
 if(slam){
  const weapon=portraitLayer('revelation-great','paladin'),v=revelationWeaponGeometry(x,y,scale,a.dir,frame);
  if(weapon?.naturalWidth){const h=v.len*weapon.naturalHeight/weapon.naturalWidth;
   g.save();g.translate(v.hx,v.hy);g.scale(a.dir,1);g.rotate(v.angle);g.imageSmoothingEnabled=true;
   g.drawImage(weapon,-v.anchor,-h/2,v.len,h);g.restore();
  }
 }
 g.save();g.translate(x,y);g.scale(a.dir*u,u);g.imageSmoothingEnabled=false;
 g.drawImage(image,(frame%4)*320,Math.floor(frame/4)*320,320,320,-160,-288,320,320);g.restore();
 return true;
}
function revelationBlade(g,b,scale,flight=true){
 if(b.x<cam-250||b.x>cam+W+250)return;
 const image=portraitLayer(flight?'revelation-flight':'revelation-blade','paladin');
 if(!image?.naturalWidth)return;
 const size=93*scale;
 g.save();g.translate(b.x,b.y);g.rotate(b.angle);g.imageSmoothingEnabled=false;
 if(flight){const f=Math.floor((b.cycle||0)*16)%8;g.drawImage(image,(f%4)*400,Math.floor(f/4)*400,400,400,-size*.5,-size*.5,size,size);}
 else {const h=size*image.naturalHeight/image.naturalWidth;g.drawImage(image,-size*.5,-h*.5,size,h);}
 g.restore();
}
function drawRevelationWorld(g){
 const r=holyState.revelation;if(!r)return;
 const s=fieldArtScale.player;
 g.save();
 if(r.phase==='summon'){
  const f=Math.min(23,Math.floor(r.age/.8*24)),d=320*s*(.90+.10*Math.min(1,f/8));
  // Use the ring-only phase as a separate animated seal, keeping exactly 12 independent swords.
  g.save();g.globalAlpha*=f>18?(24-f)/6:1;
  revelationDrawTile(g,'revelation-summon',Math.min(f,3),256,256,6,r.x-d/2,r.y-d*.84,d,d);g.restore();
  if(r.age>.16)for(let i=0;i<12;i++){
   const a=-Math.PI+(i+.5)*Math.PI/12,rad=(100+Math.max(0,r.age-.52)*180)*s;
   g.globalAlpha=Math.min(1,(r.age-.16)*8);
   revelationBlade(g,{x:r.x+Math.cos(a)*rad,y:r.y-92*s+Math.sin(a)*rad,angle:a},s,false);
  }
 }else if(r.phase==='hunt'||r.phase==='waiting'){
  for(const b of r.blades)revelationBlade(g,b,s);
 }else if(r.phase==='fusion'){
  const f=Math.min(23,Math.floor(r.age/.75*24));
  if(f<12)for(const b of r.blades)revelationBlade(g,b,s);
  const d=(340+Math.max(0,f-12)*22)*s;g.globalAlpha=Math.min(1,r.age*5);
  if(f<12){g.save();g.beginPath();g.arc(p.x,p.y-95*s,(18+f*4)*s,0,Math.PI*2);g.clip();}
  revelationDrawTile(g,'revelation-fusion',f,256,256,6,p.x-d/2,p.y-100*s-d/2,d,d);
  if(f<12)g.restore();
 }else if(r.phase==='impact'){
  const f=Math.min(23,Math.floor(r.age/revelationConfig.impactDuration*24));
  const w=revelationConfig.impactWidth*s,h=revelationConfig.impactHeight*s;
  if(r.impactX+w/2>=cam&&r.impactX-w/2<=cam+W)revelationDrawTile(g,'revelation-impact',f,256,256,6,r.impactX-w/2,r.impactY-h*.92,w,h);
 }
 g.restore();
}
