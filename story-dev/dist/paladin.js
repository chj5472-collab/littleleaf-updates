'use strict';
const holyAttackScale=2;
const holyState={barrier:0,ticks:0,clock:0,serial:0,casts:new Map(),bursts:[],gungnir:null,gungnirBuffUntil:0,gungnirBuff:0};
function resetHoly(){
 arch.remaining=0;arch.rain=null;arch.waves.length=0;
 Object.assign(holyState,{revelation:null,orb:null,gungnir:null,gungnirBuffUntil:0,gungnirBuff:0,barrier:0,ticks:0,clock:0,serial:0});
 holyState.casts.clear();holyState.bursts.length=0;
}
function beginHolyCast(a){
 holyState.casts.set(a.kind,++holyState.serial);
 if(a.kind==='gungnir'){
  Object.assign(a,{duration:.90,hit:true,power:basicPower()});
  leafSound.play('gungnirCall');
  return;
 }
 if(a.kind==='holyOrb'){Object.assign(a,{duration:.8,hit:true});leafSound.play('dewHeal');return;}
 if(a.kind!=='holySword'&&a.kind!=='holyShield')return;
 Object.assign(a,{hit:true,duration:a.kind==='holySword'?.84:.72,power:basicPower(),ticks:0,struck:new Set()});
 leafSound.play('dewHeal');
}
function holyBurst(m,type){
 holyState.bursts.push({x:m.x,y:m.y-monsterHitHeight(m)*.55,type,age:0});
}
function markHolyTarget(m,kind,dir){
 const cast=holyState.casts.get(kind),rank=holyRank();
 if(!rank||!cast)return;
 if(kind==='holyOrb'&&holyState.orb){
  if(holyState.orb.marked.has(m))return;
  holyState.orb.marked.add(m);
 }
 if(m.holyMark===cast)return;
 const marked=!!m.holyMark;
 m.holyMark=cast;
 if(marked){
  holyBurst(m,'shard');
  damageMob(m,'holyShardBurst',dir,basicPower()*paladinPercent('holyShard',rank)/100,0,false,24);
  leafSound.play('dualContact');
 }
}
function advanceHoly(a,previous){
 if(a.kind==='gungnir'){
  if(previous<.32&&a.elapsed>=.32)releaseGungnir(a);
  return;
 }
 if(a.kind==='holyOrb'){if(previous<.62&&a.elapsed>=.62)releaseHolyOrb(a);return;}
 const scale=fieldArtScale.player;
 if(a.kind==='holySword'){
  const cues=[.39,.49,.59];
  while(a.ticks<3&&a.elapsed>=cues[a.ticks]){
   if(!a.ticks){
    leafSound.play('greatswordSwing');
    for(const m of mobs)if(m.alive&&segmentCrossesMonster(m,p.x,p.y-90*scale,p.x+a.dir*223*scale*holyAttackScale,p.y-90*scale,0,93*scale*holyAttackScale))a.struck.add(m);
   }
   for(const m of a.struck)if(m.alive){
    holyBurst(m,'hit'+a.ticks);
    damageMob(m,a.kind,a.dir,a.power*paladinPercent('holySword',p.jobSkills.holySword||1)/100,0,true,a.ticks*9);
    m.knock=0;
   }
   a.ticks++;
  }
  return;
 }
 const travel=t=>Math.min(.30,Math.max(0,t-.25));
 const distance=880*(travel(a.elapsed)-travel(previous));
 if(distance>0){
  const x=p.x;
  if(previous<=.25)leafSound.play('swordShieldSwing');
  p.x=Math.max(35,Math.min(WORLD-35,p.x+a.dir*distance));
  for(const m of mobs)if(m.alive&&!a.struck.has(m)&&segmentCrossesMonster(m,x,p.y-58*scale,p.x+a.dir*65*scale*holyAttackScale,p.y-58*scale,12*holyAttackScale,65*scale*holyAttackScale)){
   a.struck.add(m);damageMob(m,a.kind,a.dir,a.power*paladinPercent('holyShield',p.jobSkills.holyShield||1)/100,.18,true);
  }
 }
 if(previous<.55&&a.elapsed>=.55){holyState.ticks=10;holyState.clock=0;}
}
function tickHoly(dt){
 if(holyState.barrier>0)holyState.barrier=Math.min(holyState.barrier,maxHP()*.15);
 tickRevelation(dt);
 tickHolyOrb(dt);
 tickGungnir(dt);
 tickArchangel(dt);
 for(const burst of holyState.bursts)burst.age+=dt;
 holyState.bursts=holyState.bursts.filter(b=>b.age<.3);
 if(!holyState.ticks)return;
 holyState.clock+=dt;
 while(holyState.ticks&&holyState.clock+1e-8>=1){
  holyState.clock-=1;holyState.ticks--;
  const max=maxHP(),pulse=max*.05,heal=Math.min(pulse,Math.max(0,max-p.hp));
  p.hp=Math.min(max,p.hp+heal);
  const previous=holyState.barrier;
  holyState.barrier=Math.min(max*.15,previous+pulse-heal);
  if(heal>0||holyState.barrier>previous)leafSound.play(holyState.barrier>previous?'dewBarrier':'dewHeal');
 }
}
function holyTile(g,name,column,row,x,y,w,h,dir=1){
 const sheet=portraitLayer(name,'paladin');
 if(!sheet?.naturalWidth)return;
 g.save();g.translate(x,y);g.scale(dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(sheet,column*192,row*192,192,192,-w/2,-h/2,w,h);g.restore();
}
function drawHolyPose(g,x,y,scale,a){
 const image=paladinImage(a.kind==='gungnir'?'holySword':a.kind);
 if(!image?.naturalWidth)return false;
 const phase=Math.min(7,Math.floor(8*a.elapsed/a.duration));
 const frame=a.kind==='gungnir'?[0,1,2,3,3,3,3,7][phase]:phase,unit=124*scale/(.85*137);
 g.save();g.translate(x,y);g.scale(a.dir*unit,unit);
 g.drawImage(image,(frame%4)*320,(frame>>2)*320,320,320,-160,-300,320,320);g.restore();
 if(a.kind==='holySword'&&frame>=4&&frame<=6)
  holyTile(g,'sword-fx',frame-2,1,x+a.dir*124*scale*holyAttackScale,y-113*scale,260*scale*holyAttackScale,260*scale*holyAttackScale,a.dir);
 if(a.kind==='holyShield'&&frame>=3&&frame<=6)
  holyTile(g,'holy-fx',Math.min(3,frame-3),0,x+a.dir*82*scale*holyAttackScale,y-78*scale,192*scale*holyAttackScale,192*scale*holyAttackScale,a.dir);
 return true;
}
function drawHolyWorld(g){
 drawRevelationWorld(g);
 drawGungnir(g);
 drawArchangelWorld(g);
 const s=fieldArtScale.player,phase=Math.floor(time*4)%4;
 if(holyState.ticks)holyTile(g,'holy-fx',phase,1,p.x+p.dir*22*s,p.y-61*s,82*s,82*s,p.dir);
 if(holyState.barrier>0){
  g.save();g.globalAlpha*=.28;
  holyTile(g,'holy-fx',3,2,p.x,p.y-63*s,174*s,188*s);g.restore();
 }
 for(const m of mobs)if(m.alive&&m.holyMark)holyTile(g,'holy-fx',phase%2,3,m.x,m.y-monsterHitHeight(m)-34,80,80);
 for(const b of holyState.bursts){
  g.save();g.globalAlpha*=Math.min(1,(.3-b.age)*12);
  if(b.type==='shard')holyTile(g,'holy-fx',b.age<.07?2:3,3,b.x,b.y,150,150);
  else {const n=Number(b.type.slice(-1));holyTile(g,'sword-fx',n*2+1,2,b.x,b.y,(56+n*22)*holyAttackScale,(56+n*22)*holyAttackScale);}
  g.restore();
 }
}

const orbReach=380;
const holyOrbImages=['orb-loop','orb-gold-loop','orb-gold-beam','orb-support-beam'];
function holyOrbBuffRemaining(){
 const orb=holyState.orb;
 return isPaladin()&&orb&&Math.hypot(p.x-orb.x,p.y-orb.floor)<=orbReach?Math.max(0,10-orb.age):0;
}
function orbBuffMultiplier(){
 const orb=holyState.orb;
 return holyOrbBuffRemaining()>0?1+paladinPercent('orbBuff',orb.rank)/100:1;
}
function releaseHolyOrb(a){
 const s=fieldArtScale.player;
 holyState.orb={x:Math.max(16,Math.min(WORLD-16,p.x+a.dir*112*s)),floor:p.y,
  y:p.y-104*s,rank:p.jobSkills.holyOrb,age:0,ticks:0,targets:[],marked:new WeakSet()};
 leafSound.play('dewHeal');
}
function tickHolyOrb(dt){
 const orb=holyState.orb;
 if(!orb)return;
 orb.age=Math.min(10,orb.age+dt);
 const distance=m=>Math.hypot(m.x-orb.x,m.y-monsterHitHeight(m)*.5-orb.y);
 orb.targets=orb.targets.filter(m=>m.alive&&distance(m)<=orbReach);
 if(orb.targets.length<5){
  const candidates=mobs.filter(m=>m.alive&&!orb.targets.includes(m)&&distance(m)<=orbReach);
  candidates.sort((a,b)=>distance(a)-distance(b));
  orb.targets.push(...candidates.slice(0,5-orb.targets.length));
 }
 const due=Math.floor(orb.age*2+1e-8);
 while(orb.ticks<due){
  orb.ticks++;
  const power=basicPower()*paladinPercent('holyOrb',orb.rank)/100;
  for(const m of orb.targets)if(m.alive){
   damageMob(m,'holyOrb',Math.sign(m.x-orb.x)||p.dir,power,0,false);
   m.knock=0;
  }
  if(orb.targets.length)leafSound.play('magicBoltImpact');
 }
 if(orb.age>=10)holyState.orb=null;
}
function holySpark(g,x,y,r,color){
 x=Math.round(x);y=Math.round(y);
 g.fillStyle=color;g.fillRect(x-r,y-1,r*2+1,3);g.fillRect(x-1,y-r,3,r*2+1);
 g.fillStyle='#fffde3';g.fillRect(x-1,y-1,3,3);
}
function drawOrbLights(g,orb,h,phase,rise,hasGoldArt=false){
 const tau=Math.PI*2;
 // Two counter-rotating dotted bands travel across the pearl at different inclinations.
 for(let band=0;!hasGoldArt&&band<2;band++){
  const tilt=band?.74:-.48,turn=band?-phase:phase*2;
  for(let i=0;i<32;i++){
   const a=tau*i/32+turn,u=Math.cos(a)*.54*h*rise,v=Math.sin(a)*.18*h*rise;
   const x=orb.x+u*Math.cos(tilt)-v*Math.sin(tilt),y=orb.y+u*Math.sin(tilt)+v*Math.cos(tilt);
   if(i%8===0)holySpark(g,x,y,3,band?'#ffd05b':'#fff1ad');
   else{g.fillStyle=Math.sin(a)>0?'#fff0aa':'#bd904a';g.fillRect(Math.round(x),Math.round(y),2,2);}
  }
 }
 for(let i=0;i<24;i++){
  const a=tau*i/24+phase,x=orb.x+Math.cos(a)*1.7*h,y=orb.floor-.12*h+Math.sin(a)*.31*h;
  if(i%4===0)holySpark(g,x,y,3,'#ffd874');
  else{g.fillStyle='#ffdb7b';g.fillRect(Math.round(x),Math.round(y),2,3);}
 }
 for(let i=0;i<18;i++){
  const t=(phase/tau+i*7/18)%1,a=i*2.4+Math.sin(phase)*.16;
  const x=orb.x+Math.cos(a)*h*(1.35-.92*t),y=orb.floor-h*(.13+.96*t)+Math.sin(a)*.13*h;
  g.fillStyle=i%3?'#ffe49c':'#fff8da';g.fillRect(Math.round(x),Math.round(y),2,i%3?3:6);
 }
}
function drawHolyOrb(g){
 const orb=holyState.orb;
 if(!orb)return;
 const h=124*fieldArtScale.player,step=Math.floor(orb.age*32)%48;
 const phase=step*Math.PI/24,frame=Math.floor(step/4)%6;
 const art=portraitLayer('orb-loop','paladin'),gold=portraitLayer('orb-gold-loop','paladin');
 const attackBeam=portraitLayer('orb-gold-beam','paladin'),supportBeam=portraitLayer('orb-support-beam','paladin');
 const rise=Math.min(1,.13+orb.age*4),hasGoldArt=!!gold?.naturalWidth;
 g.save();g.globalAlpha*=Math.min(1,(10-orb.age)*5);
 if(art?.naturalWidth){
  g.drawImage(art,frame*256+3,180,250,58,orb.x-1.8*h,orb.floor-.50*h,3.6*h,.76*h);
  if(!hasGoldArt)g.drawImage(art,frame*256+49,35,158,148,orb.x-.54*h*rise,orb.y-.51*h*rise,1.08*h*rise,1.02*h*rise);
 }
 if(hasGoldArt){
  const n=Math.floor(orb.age*12)%12,size=1.17*h*rise;
  g.save();g.imageSmoothingEnabled=true;
  g.drawImage(gold,(n%4)*256,Math.floor(n/4)*256,256,256,orb.x-size/2,orb.y-size/2,size,size);
  g.restore();
 }
 drawOrbLights(g,orb,h,phase,rise,hasGoldArt);
 function beam(x,y,support){
  const dx=x-orb.x,dy=y-orb.y,length=Math.hypot(dx,dy);
  const nx=length>0?-dy/length:0,ny=length>0?dx/length:1;
  const bend=support?16:0;
  const rim=support?'#438d72':'#b96a30';
  const light=support?'#92e7ad':'#ffc658';
  const core=support?'#e4ffcf':'#fff5be';
  const pulse=(orb.age*2)%1,flash=(1-pulse)**4;
  const strength=Math.min(1,orb.age*12)*(1+flash*.65);
  const age=Math.floor(orb.age*40)/40;
  function pixel(t,offset,size){
   const px=orb.x+dx*t+nx*offset;
   const py=orb.y+dy*t+4*bend*t*(1-t)+ny*offset;
   g.fillRect(Math.round(px-size/2),Math.round(py-size/2),size,size);
  }

  const image=support?supportBeam:attackBeam;
  if(image?.naturalWidth&&length>0){
   const width=(support?12:18)*(1+flash*.45);
   g.save();g.translate(orb.x,orb.y);g.rotate(Math.atan2(dy,dx));
   g.imageSmoothingEnabled=true;
   g.globalAlpha*=Math.min(1,orb.age*12)*(.82+.18*Math.cos(age*17));
   g.drawImage(image,0,-width/2,length,width);g.restore();
   holySpark(g,x,y,Math.round(4+7*flash),light);
   return;
  }

  // Fallback when the supplied beam has not loaded.
  // Layer the rim and core so diagonal beams retain their bright center.
  const segments=Math.max(1,Math.ceil(length/3));
  for(let layer=0;layer<3;layer++){
   g.fillStyle=[rim,light,core][layer];
   for(let i=0;i<=segments;i++){
    const t=i/segments;
    const wave=.75+.25*Math.cos(t*25-age*38);
    const taper=.45+.55*Math.sin(Math.PI*t)**.6;
    const width=[15,10,5][layer]*(support?.78:1);
    pixel(t,0,Math.max(3,Math.round(width*taper*wave*strength)));
   }
  }

  // Two strands cross the beam while sparks stream from the pearl to the target.
  const strandPixels=Math.min(54,Math.ceil(length/5));
  for(let i=0;i<strandPixels;i++){
   const t=(age*1.8+i/strandPixels)%1;
   const wave=Math.sin(t*19-age*23)*(5+8*flash)*Math.sin(Math.PI*t);
   g.fillStyle=light;pixel(t,wave,i%4===0?4:2);
   g.fillStyle=core;pixel(t,-wave,i%4===0?3:2);
  }
  for(let i=0;i<12;i++){
   const t=(age*2.7+i/12)%1;
   const offset=(i%2?1:-1)*(7+i%4*3)*Math.sin(Math.PI*t);
   g.fillStyle=i%3?light:core;pixel(t,offset,i%3?2:4);
  }

  holySpark(g,orb.x+dx*.045,orb.y+dy*.045,Math.round(4+4*flash),light);
  holySpark(g,x,y,Math.round(4+7*flash),light);
  const angle=Math.atan2(dy,dx);
  const alpha=g.globalAlpha;
  g.globalAlpha*=1-pulse;
  for(let i=0;i<12;i++){
   const a=angle+i*Math.PI/6,r=6+pulse*(i%2?27:19);
   g.fillStyle=i%2?light:core;
   g.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r),i%3?2:4,2);
  }
  g.globalAlpha=alpha;
 }
 for(const m of orb.targets)if(m.alive)beam(m.x,m.y-monsterHitHeight(m)*.5,false);
 if(orbBuffMultiplier()>1)beam(p.x,p.y-.58*h,true);
 g.restore();
}

const gungnirImages=['gungnir-spear','gungnir-fall','gungnir-impact','gungnir-pulse','gungnir-icon'];
const gungnirFallTime=.46;
const gungnirLifetime=10;
const gungnirPulseHitAt=.45;

function gungnirBuffRemaining(){
 return isPaladin()?Math.max(0,holyState.gungnirBuffUntil-time):0;
}
function gungnirAttackMultiplier(){
 return gungnirBuffRemaining()>0?1+holyState.gungnirBuff/100:1;
}

function releaseGungnir(a){
 const height=124*fieldArtScale.player/.85;
 const x=Math.max(24,Math.min(WORLD-24,p.x+a.dir*height*1.45));
 const y=platforms.reduce((floor,b)=>
  x>=b.x&&x<=b.x+b.w&&b.y>=p.y-2?Math.min(floor,b.y):floor,GROUND);
 holyState.gungnir={x,y,dir:a.dir,height,age:0,power:a.power,rank:p.jobSkills.gungnir||1,landed:false,pulses:0};
 leafSound.play('gungnirFall');
}

function gungnirHits(x,y,spear,range){
 return Math.hypot((x-spear.x)/range,(y-spear.y)/(spear.height*.56))<=1;
}

function hitGungnirEnemies(spear,range,scale){
 for(const m of mobs){
  if(m.alive&&gungnirHits(m.x,m.y,spear,range)){
   damageMob(m,'gungnir',Math.sign(m.x-spear.x)||spear.dir,spear.power*scale,0,false);
   m.knock=0;
  }
 }
}

function tickGungnir(dt){
 const spear=holyState.gungnir;
 if(!spear)return;
 spear.age=Math.min(gungnirFallTime+gungnirLifetime,spear.age+dt);
 const age=spear.age-gungnirFallTime;
 if(age<0)return;
 if(!spear.landed){
  spear.landed=true;
  hitGungnirEnemies(spear,spear.height*1.19,paladinPercent('gungnir',spear.rank)/100);
  leafSound.play('gungnirImpact');
 }
 const range=spear.height*2.42;
 while(spear.pulses<gungnirLifetime&&age+1e-8>=spear.pulses+gungnirPulseHitAt){
  spear.pulses++;
  leafSound.play('gungnirPulse');
  hitGungnirEnemies(spear,range,paladinPercent('gungnirPulse',spear.rank)/100);
  if(p.hp>0&&gungnirHits(p.x,p.y,spear,range)){
   const limit=maxHP(),before=p.hp;
   p.hp=Math.min(limit,before+limit*.05);
   const first=holyState.gungnirBuffUntil<=time;
   holyState.gungnirBuffUntil=time+10;
   holyState.gungnirBuff=paladinPercent('gungnirBuff',spear.rank);
   if(first||p.hp>before)leafSound.play('dewHeal');
  }
 }
 if(age>=gungnirLifetime-1e-8)holyState.gungnir=null;
}

function drawGungnirLayer(g,name,frame,size,anchorX,anchorY){
 const sheet=portraitLayer(name,'paladin');
 if(!sheet.naturalWidth)return;
 g.drawImage(sheet,(frame%4)*224,Math.floor(frame/4)*224,224,224,
  -size*anchorX/224,-size*anchorY/224,size,size);
}

function drawGungnir(g){
 const spear=holyState.gungnir;
 if(!spear)return;
 const age=spear.age-gungnirFallTime;
 const fall=Math.min(1,spear.age/gungnirFallTime),remaining=1-fall*fall;
 const length=spear.height*4;
 g.save();
 g.translate(spear.x-spear.dir*length*remaining*.57,spear.y-length*remaining*.82);
 g.scale(spear.dir,1);
 g.imageSmoothingEnabled=true;
 if(age<0){
  drawGungnirLayer(g,'gungnir-fall',Math.min(7,Math.floor(fall*8)),length*1.07,186,184);
 }else{
  g.globalAlpha*=Math.min(1,(gungnirLifetime-age)*4);
  const wave=portraitLayer('gungnir-pulse','paladin');
  if(wave.naturalWidth){
   const phase=age%1;
   const frame=phase<.16?0:phase<.34?1:phase<.62?2:3;
   const scale=spear.height*6.25/887;
   g.drawImage(wave,(frame%2)*887,Math.floor(frame/2)*444,887,444,
    -443*scale,-234*scale,887*scale,444*scale);
  }
 }
 const image=portraitLayer('gungnir-spear','paladin');
 if(image.naturalWidth){
  // Normalized from the source sprite's tip and pommel, excluding transparent padding.
  g.drawImage(image,-length*.585,-length*.83678,length*.66038,length*.85337);
 }
 if(age>=0&&age<.56)
  drawGungnirLayer(g,'gungnir-impact',Math.min(7,Math.floor(age/.07)),spear.height*3.05,112,184);
 g.restore();
}

const arch={remaining:0,waves:[],rain:null};
const celestialWaveScale=2;
const judgmentWidth=960,judgmentHeight=432;
// Source art is 896 pixels tall. Its ground rings are centered at row 727.
const judgmentContact=727/896,judgmentSkyBand=.38;
function judgmentTerrain(x,dir,floor){
 const bounds=[0,judgmentWidth];
 const surfaces=platforms.filter(b=>b.y>=floor-.01);
 for(const b of surfaces){
  for(const edge of [b.x,b.x+b.w]){
   const u=(edge-x)*dir;
   if(u>0&&u<judgmentWidth)bounds.push(u);
  }
 }
 bounds.sort((a,b)=>a-b);
 const strips=[];
 for(let i=1;i<bounds.length;i++){
  const left=bounds[i-1],right=bounds[i];
  if(right<=left)continue;
  const mid=x+dir*(left+right)*.5;
  let y=GROUND;
  for(const b of surfaces)if(mid>=b.x&&mid<=b.x+b.w)y=Math.min(y,b.y);
  const previous=strips[strips.length-1];
  if(previous&&previous.y===y)previous.right=right;
  else strips.push({left,right,y});
 }
 return strips;
}
const judgmentFrames=Array.from({length:48},(_,i)=>'judgment-'+String(i+1).padStart(2,'0'));
function archImages(){
 return [...['hover','rise','celestial','revert'].map(paladinImage),...['arch-gate','arch-arc','arch-wave',...judgmentFrames].map(id=>portraitLayer(id,'paladin'))];
}
function finishArchangel(){
 if(arch.remaining<=0)return;
 arch.remaining=0;
 const dir=p.dir;
 action={kind:'archRevert',dir,elapsed:0,duration:.8,hit:true};
 const floor=spiritCastFloorY();
 arch.rain={x:p.x,y:floor,dir,age:0,ticks:0,power:basicPower()*.9,strips:judgmentTerrain(p.x,dir,floor)};
 leafSound.play('archJudgment');
}
function releaseCelestialWave(a){
 const size=fieldArtScale.player;
 arch.waves.push({x:p.x+a.dir*65*size,y:p.y-118*size,dir:a.dir,age:0,power:basicPower()*2.5,hits:new Set()});
 leafSound.play('archSlash');
}
function tickArchangel(dt){
 if(arch.remaining>0){
  if(arch.remaining<=dt)finishArchangel();
  else arch.remaining-=dt;
 }
 for(const w of arch.waves){
  const next=w.x+w.dir*790*Math.min(dt,.85-w.age);
  for(const m of mobs)if(m.alive&&!w.hits.has(m)&&segmentCrossesMonster(m,w.x,w.y,next,w.y,32*celestialWaveScale,63*celestialWaveScale)){
   w.hits.add(m);damageMob(m,'celestialWave',w.dir,w.power,0,false);
  }
  w.x=next;w.age+=dt;
 }
 arch.waves=arch.waves.filter(w=>w.age<.85);
 const r=arch.rain;
 if(!r)return;
 r.age=Math.min(5,r.age+dt);
 while(r.ticks<Math.floor((r.age+1e-8)*2)){
  r.ticks++;
  leafSound.play('archRain');
  for(const m of mobs){
   const u=(m.x-r.x)*r.dir;
   if(!m.alive||u<0||u>judgmentWidth||m.y<r.y-judgmentHeight)continue;
   const strip=r.strips.find(b=>u<b.right)||r.strips[r.strips.length-1];
   if(m.y-monsterHitHeight(m)<=strip.y)damageMob(m,'archJudgment',r.dir,r.power,0,false);
  }
 }
 if(r.age>=5){arch.rain=null;leafSound.play('archFade');}
}
function archTile(g,img,frame,x,y,size,dir){
 if(!img?.naturalWidth)return false;
 g.save();g.translate(x,y);g.scale(dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(img,(frame%4)*320,(frame>>2)*320,320,320,-size/2,-size/2,size,size);
 g.restore();return true;
}
function drawArchangel(g,x,y,s,a){
 const descending=a?.kind==='archangel',reverting=a?.kind==='archRevert';
 if(!descending&&!reverting&&!arch.remaining)return false;
 const phase=Math.min(7,Math.floor(8*(a?.elapsed||0)/(a?.duration||1)));
 const view=reverting?'revert':a?.celestial?'celestial':p.vy?'rise':'hover';
 const frame=reverting||a?.celestial?phase:p.vy?Math.max(0,Math.min(7,Math.floor((p.vy+650)/175))):Math.floor(time*9)%8;
 const dir=a?.dir??p.dir;
 if(descending&&phase<4){
  drawPaladin(g,x,y,s,0,null);
 }else{
  const normalHeight=124*s/.85;
  const size=normalHeight*1.8*(view==='revert'?(phase<4?1.22:1.04):1.30);
  const lift=reverting?Math.max(0,12-phase*2):12+Math.sin(time*5)*2;
  if(!archTile(g,paladinImage(view),frame,x,y-size*.48-lift,size,dir))return false;
 }
 if(descending)archTile(g,portraitLayer('arch-gate','paladin'),phase,x,y-145*s,355*s,dir);
 if(a?.celestial)archTile(g,portraitLayer('arch-arc','paladin'),phase,x+dir*99*s,y-127*s,205*s,dir);
 return true;
}
function drawJudgmentLight(g){
 const r=arch.rain;
 if(!r)return;
 const im=portraitLayer(judgmentFrames[Math.min(47,Math.floor(r.age*48/5))],'paladin');
 if(!im?.naturalWidth)return;
 const sky=r.y-judgmentHeight,join=sky+judgmentHeight*judgmentSkyBand/judgmentContact;
 const iw=im.naturalWidth,ih=im.naturalHeight,sy=ih*judgmentSkyBand;
 g.save();g.translate(r.x,0);g.scale(r.dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(im,0,0,iw,sy,0,sky,judgmentWidth,join-sky);
 for(const b of r.strips){
  const w=b.right-b.left;
  const scaleY=(b.y-join)/(ih*judgmentContact-sy);
  g.drawImage(im,b.left*iw/judgmentWidth,sy,w*iw/judgmentWidth,ih-sy,b.left,join,w,(ih-sy)*scaleY);
 }
 g.restore();
}
// A stationary orb must never hide the caster moving through it.
function drawHolyWorldBack(g){drawJudgmentLight(g);drawHolyOrb(g);}
function drawArchangelWorld(g){
 for(const w of arch.waves)archTile(g,portraitLayer('arch-wave','paladin'),Math.min(7,Math.floor(w.age/.85*8)),w.x,w.y,171*celestialWaveScale,w.dir);
}

