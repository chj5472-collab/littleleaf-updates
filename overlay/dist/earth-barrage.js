'use strict';

const earthBarrageSpec={duration:3.35,release:.62,waves:8,waveInterval:.25,rocksPerWave:8,range:900,targetLimit:6};
// The leading stone tip is the collision/drawing anchor; dust never extends the hit range.
const earthRockAnchors=[[304,200],[308,198],[313,199],[318,192],[310,187],[320,182],[320,179],[335,184]];

function startEarthBarrage(a){
 const scale=fieldArtScale.player,dir=a.dir<0?-1:1;
 a.dir=dir;a.duration=earthBarrageSpec.duration;a.impactAt=earthBarrageSpec.release;
 a.earthBarrage={x:p.x,y:p.y,dir,scale,portalX:p.x-dir*58*scale,portalY:p.y-140*scale,
  targets:new Set(),released:false};
 leafSound.play('earthGate');
}

function releaseEarthBarrage(a,rank){
 const cast=a.earthBarrage;
 if(!cast||cast.released)return;
 cast.released=true;
 const amount=basicPower()*elementalPercent('earthBarrage',rank)/100;
 for(let waveIndex=0;waveIndex<earthBarrageSpec.waves;waveIndex++){
  // Every physical rock in a wave shares its hit set; piercing cannot multiply a wave's damage.
  const wave={hitSet:new Set()};
  for(let lane=0;lane<earthBarrageSpec.rocksPerWave;lane++){
   const delay=waveIndex*earthBarrageSpec.waveInterval+lane*.025;
   const speed=1460+(waveIndex+lane)%3*70;
   const x=cast.portalX+cast.dir*(20+lane%3*6)*cast.scale;
   const y=cast.y-(24+lane*166/7+(waveIndex%3-1)*3)*cast.scale;
   const distance=earthBarrageSpec.range+(cast.x-x)*cast.dir;
   const travel=distance/speed,size=(90+(waveIndex+lane)%4*12)*cast.scale;
   queueElementFx({phase:'earthRock',x,y,dir:cast.dir,cast,wave,delay,speed,distance,travel,size,
    frame:(waveIndex*3+lane)%8,amount},delay+travel);
  }
 }
}

function advanceEarthBarrageFx(f,dt){
 if(f.phase==='earthImpact')return true;
 if(f.phase!=='earthRock')return false;
 const age=f.max-f.life,nextAge=age+dt;
 if(nextAge<f.delay)return true;
 if(!f.launchPlayed){f.launchPlayed=true;leafSound.play('earthLaunch');}
 const from=Math.max(0,Math.min(f.distance,(age-f.delay)*f.speed));
 const to=Math.max(0,Math.min(f.distance,(nextAge-f.delay)*f.speed));
 if(to<=from)return true;
 const x0=f.x+f.dir*from,x1=f.x+f.dir*to,cast=f.cast;
 const targets=mobs.filter(m=>{
  const forward=(m.x-cast.x)*f.dir;
  return m.alive&&forward>0&&forward<=earthBarrageSpec.range&&!f.wave.hitSet.has(m)&&
   (cast.targets.has(m)||cast.targets.size<earthBarrageSpec.targetLimit)&&
   segmentCrossesMonster(m,x0,f.y,x1,f.y,0,f.size*.105);
 }).sort((l,r)=>(l.x-r.x)*f.dir);
 for(const m of targets){
  if(!cast.targets.has(m)&&cast.targets.size>=earthBarrageSpec.targetLimit)continue;
  f.wave.hitSet.add(m);cast.targets.add(m);
  const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
  const impactX=Math.max(Math.min(x0,x1),Math.min(Math.max(x0,x1),m.x-f.dir*halfWidth));
  damageMob(m,'earthBarrage',f.dir,f.amount,0,false);
  applyElementalStatus(m,'earth',f.amount);
  queueElementFx({phase:'earthImpact',x:impactX,y:f.y,dir:f.dir,size:f.size*1.15},.44);
  leafSound.play('earthImpact');
 }
 return true;
}

function earthBarrageFrame(a){
 const elapsed=Math.max(0,a.elapsed);
 if(elapsed<.14)return 0;
 if(elapsed<.30)return 1;
 if(elapsed<.45)return 2;
 if(elapsed<earthBarrageSpec.release)return 3;
 if(elapsed<2.82)return [4,5,6,5][Math.floor((elapsed-earthBarrageSpec.release)/.13)%4];
 return elapsed<3.06?6:7;
}

function earthRockPosition(f,t){
 const age=f.max*t-f.delay;
 if(age<0||age>f.travel)return null;
 return {x:f.x+f.dir*Math.min(f.distance,age*f.speed),y:f.y,alpha:Math.min(1,age/.03)};
}

function drawEarthBarrageSprite(frame,x,y,size,dir,alpha=1){
 const sheet=portraitLayer('fx-earth-barrage','elemental-master');
 if(!sheet.complete||!sheet.naturalWidth)return;
 const cell=sheet.naturalHeight;
 const anchor=frame<8?earthRockAnchors[frame]:[181,181];
 ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);ctx.scale(dir,1);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sheet,frame*cell,0,cell,cell,-anchor[0]*size/362,-anchor[1]*size/362,size,size);
 ctx.restore();
}

function drawEarthBarrageFx(f,t){
 if(f.phase==='earthRock'){
  const position=earthRockPosition(f,t);
  // Rocks emerge behind the caster, then move to the foreground once clear of the face.
  if(position&&(position.x-f.cast.x)*f.dir>=34*f.cast.scale){
   drawEarthBarrageSprite(f.frame,position.x,position.y,f.size,f.dir,position.alpha);
  }
  return true;
 }
 if(f.phase==='earthImpact'){
  const frame=8+Math.min(3,Math.floor(t*4)),alpha=Math.min(1,(1-t)/.27);
  drawEarthBarrageSprite(frame,f.x,f.y,f.size,f.dir,alpha);
  return true;
 }
 return false;
}

function drawEarthBarrageBack(a){
 const cast=a?.earthBarrage;
 if(!cast)return;
 const elapsed=Math.max(0,a.elapsed);
 const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
 const opening=smooth((elapsed-.14)/.36),closing=1-smooth((elapsed-(a.duration-.46))/.46);
 const circle=portraitLayer('earth-circle','elemental-master');
 if(circle.complete&&circle.naturalWidth&&opening*closing>0){
  const size=282*cast.scale*(.90+.10*opening);
  ctx.save();ctx.globalAlpha*=.94*opening*closing;ctx.translate(cast.portalX,cast.portalY);
  ctx.scale(cast.dir,1);ctx.rotate(elapsed*Math.PI/3);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(circle,-size/2,-size/2,size,size);ctx.restore();
 }
 for(const f of jobFX){
  if(f.phase!=='earthRock'||f.cast!==cast)continue;
  const position=earthRockPosition(f,1-f.life/f.max);
  if(position&&(position.x-cast.x)*f.dir<34*cast.scale){
   drawEarthBarrageSprite(f.frame,position.x,position.y,f.size,f.dir,position.alpha);
  }
 }
}
