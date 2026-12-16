'use strict';
const spiralSpeedMultiplier=1.3;
const spiralFrameEnds=[.055,.095,.135,.175,.215,.255,.30,.365].map(end=>end/spiralSpeedMultiplier);
function startSpiral(a,rank=p.jobSkills?.spiralDash||1){
 const held=(key,raw)=>keys.has(bindings[key])||keys.has(raw)||touchActions.has(key);
 let x=Number(held('right','ArrowRight'))-Number(held('left','ArrowLeft'));
 const y=Number(held('dropThrough','ArrowDown'))-Number(held('jump','ArrowUp'));
 if(!x&&!y)x=p.dir;
 const length=Math.hypot(x,y);
 Object.assign(a,{dx:x/length,dy:y/length,dir:x||p.dir,hit:true,duration:spiralFrameEnds[7],power:basicPower()*bladePercent('spiralDash',rank)/100,struck:new Set()});
 p.dir=a.dir;p.vy=0;p.spiralDebt=Math.min(3,(p.spiralDebt||0)+1);
 leafSound.play('dualThrust');
}
function advanceSpiral(a,previous){
 const distance=720*spiralSpeedMultiplier*(Math.min(a.elapsed,a.duration)-previous);
 const x=p.x,y=p.y;
 p.x=Math.max(35,Math.min(WORLD-35,x+a.dx*distance));
 p.y=Math.max(55,Math.min(GROUND,y+a.dy*distance));
 if(a.dy>0)for(const b of platforms)if(p.x>b.x-12&&p.x<b.x+b.w+12&&y<=b.y&&p.y>=b.y)p.y=b.y;
 const dx=p.x-x,dy=p.y-y;
 if(previous<spiralFrameEnds[2]&&a.elapsed>=spiralFrameEnds[2])leafSound.play('twinMoonWind');
 for(const m of mobs){
  if(!m.alive||a.struck.has(m))continue;
  const h=monsterHitHeight(m),mx=m.x-x,my=m.y-h/2-(y-45);
  const t=Math.max(0,Math.min(1,(mx*dx+my*dy)/(dx*dx+dy*dy||1)));
  if(Math.abs(mx-t*dx)>monsterHitHalfWidth(m,h)+55||Math.abs(my-t*dy)>h/2+25)continue;
  a.struck.add(m);damageMob(m,'spiralDash',a.dir,a.power,0,false);leafSound.play('dualContact');
 }
}
function drawSpiral(g,x,y,scale,a){
 let i=spiralFrameEnds.findIndex(end=>a.elapsed<end);if(i<0)i=7;
 const row=i>>2,col=i%4,body=portraitLayer('spiral-body','blade-dancer'),fx=portraitLayer('spiral-effect','blade-dancer');
 g.save();g.translate(x,y-50*scale);g.scale(a.dir*scale,scale);g.rotate(Math.atan2(a.dy,Math.abs(a.dx)));
 if(body?.naturalWidth)g.drawImage(body,col*160,(row+(custom.gender==='female'?2:0))*160,160,160,-82,-82,164,164);
 if(fx?.naturalWidth){g.globalAlpha*=.76;g.drawImage(fx,col*192,row*192,192,192,-99,-72,198,144);}
 g.restore();
}

const bladeRingWidth=620;
const bladeRingHeight=310;
const bladeRingCenterY=-76;
// Keep each selection stable through both depth passes and all six animation frames.
const bladeRingOffsets=[[-.18,0],[.15,-.09],[0,.12],[-.07,-.12],[.18,.08]];
function drawBladeRingTrails(g,cast,front){
 const sheet=portraitLayer('ring-fx','blade-dancer');
 if(!sheet?.naturalWidth)return;
 const step=Math.min(95,Math.floor(cast.elapsed*96/5));
 const burst=Math.floor(step/6),column=step%6;
 if(cast.ringBurst!==burst){
  const pool=[0,1,2,3,4,5,6,7];
  cast.ringRows=bladeRingOffsets.map(()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  cast.ringBurst=burst;
 }
 const half=front?1:0;
 const width=bladeRingWidth*512/444,height=bladeRingHeight*512/444;
 g.save();
 g.globalAlpha*=.80;
 for(const [i,row] of cast.ringRows.entries()){
  const [dx,dy]=bladeRingOffsets[i];
  g.drawImage(sheet,column*512,row*512+half*256,512,256,
   (dx-.5)*width,bladeRingCenterY+(dy+(half-1)/2)*height,width,height/2);
 }
 g.restore();
}
function drawBladeRing(g,x,y,scale,cast){
 const frame=Math.floor(cast.elapsed*32)%16;
 const sx=(frame%4)*160,sy=Math.floor(frame/4)*160;
 const body=portraitLayer(custom.gender==='female'?'ring-female':'ring-male','blade-dancer');
 g.save();
 g.translate(x,y);
 g.scale(scale*p.dir,scale);
 drawBladeRingTrails(g,cast,false);
 if(body?.naturalWidth)g.drawImage(body,sx,sy,160,160,-80,-150,160,160);
 drawBladeRingTrails(g,cast,true);
 g.restore();
}
function tickBladeRing(cast){
 const due=Math.min(50,Math.floor((cast.elapsed+.000001)*10));
 const scale=.85*fieldArtScale.player;
 const cy=p.y+bladeRingCenterY*scale;
 while(cast.ticks<due){
  cast.ticks++;
  if(cast.ticks%4===1)leafSound.play('dualSlash');
  let connected=false;
  for(const m of mobs){
   if(!m.alive)continue;
   const height=monsterHitHeight(m);
   const dx=Math.max(0,Math.abs(m.x-p.x)-monsterHitHalfWidth(m,height))/(bladeRingWidth*.5*scale);
   const dy=Math.max(0,m.y-height-cy,cy-m.y)/(bladeRingHeight*.27*scale);
   if(dx*dx+dy*dy>1)continue;
   damageMob(m,'bladeRing',Math.sign(m.x-p.x)||p.dir,cast.power,0,false);
   m.knock=0;
   connected=true;
  }
  if(connected&&cast.ticks%2===1)leafSound.play('dualContact');
 }
}

const bladeStepReadyTime=.5;
const bladeStepLegTime=.085;
const bladeStepSpinTime=.38;

function bladeStepTargets(rank){
 const remaining=mobs.filter(m=>m.alive);
 const route=[];
 let x=p.x,y=p.y;
 while(route.length<bladePercent('stepTargets',rank)){
  let best=-1,distance=Infinity;
  for(let i=0;i<remaining.length;i++){
   const m=remaining[i],dx=m.x-x,dy=m.y-y;
   const d=Math.hypot(dx,dy*1.4);
   if(d<=360&&d<distance){best=i;distance=d;}
  }
  if(best<0)break;
  const [next]=remaining.splice(best,1);
  route.push(next);x=next.x;y=next.y;
 }
 return route;
}

function startBladeStep(a,route,rank){
 const stop=bladeStepReadyTime+route.length*bladeStepLegTime;
 Object.assign(a,{route,targetLimit:bladePercent('stepTargets',rank),missingBonus:bladePercent('stepMissing',rank)/100,marks:[],markTimes:[],trail:[],nextEcho:0,leg:0,fromX:p.x,fromY:p.y,stop,
  burstAt:stop+bladeStepSpinTime,duration:stop+bladeStepSpinTime+.24,
  power:basicPower()*bladePercent('bladeStep',rank)/100,hit:true});
 p.dir=a.dir=Math.sign(route[0].x-p.x)||p.dir;
 p.vy=0;
}

function advanceBladeStep(a){
 if(a.elapsed<bladeStepReadyTime)return;
 if(!a.launched){a.launched=true;leafSound.play('dualThrust');}
 const dashTime=a.elapsed-bladeStepReadyTime;
 while(a.leg<a.route.length){
  const m=a.route[a.leg];
  const t=Math.max(0,Math.min(1,dashTime/bladeStepLegTime-a.leg));
  const dir=Math.sign(m.x-a.fromX)||a.dir;
  const endX=Math.max(35,Math.min(WORLD-35,m.x+dir*(monsterHitHalfWidth(m,monsterHitHeight(m))+32)));
  const endY=Math.max(55,Math.min(GROUND,m.y));
  p.dir=a.dir=dir;
  p.x=a.fromX+(endX-a.fromX)*t;p.y=a.fromY+(endY-a.fromY)*t;
  // Sample along the actual dash segment even when a render frame spans a whole leg.
  const legStart=a.leg*bladeStepLegTime;
  while(a.nextEcho*.026<=Math.min(dashTime,legStart+bladeStepLegTime)){
   const instant=a.nextEcho++*.026;
   const u=Math.max(0,(instant-legStart)/bladeStepLegTime);
   a.trail.push({x:a.fromX+(endX-a.fromX)*u,y:a.fromY+(endY-a.fromY)*u,
    dir,time:instant+bladeStepReadyTime,dx:endX-a.fromX,dy:endY-a.fromY});
  }
  if(t<1)break;
  if(m.alive){a.marks.push(m);a.markTimes.push(bladeStepReadyTime+legStart+bladeStepLegTime);}
  a.leg++;a.fromX=p.x;a.fromY=p.y;
  leafSound.play(a.leg===a.route.length?'twinMoonWind':'dualSlash');
 }
 a.trail=a.trail.filter(e=>a.elapsed-e.time<.17);
 if(!a.burst&&a.elapsed>=a.burstAt){
  a.burst=true;
  const targets=a.marks.filter(m=>m.alive);
  const damage=a.power*(1+a.missingBonus*Math.max(0,a.targetLimit-targets.length));
  for(const m of targets)damageMob(m,'bladeStep',Math.sign(m.x-p.x)||a.dir,damage,0,false);
  leafSound.play('dualContact');
 }
}

function drawBladeStepMarks(g,a){
 const sheet=portraitLayer('step-marks','blade-dancer');
 g.save();
 g.imageSmoothingEnabled=false;
 for(const e of a.trail){
  const fade=Math.max(0,1-(a.elapsed-e.time)/.17);
  g.save();g.translate(e.x,e.y);
  const scale=.85*fieldArtScale.player;
  g.globalAlpha*=.54*fade;
  g.save();g.translate(0,-53*scale);g.rotate(Math.atan2(e.dy,e.dx));
  if(sheet?.naturalWidth){
   const frame=Math.min(5,Math.floor((1-fade)*6));
   g.drawImage(sheet,frame*296,0,296,296,-140*scale,-49*scale,148*scale,98*scale);
  }
  g.restore();
  drawDualBladeMotion(g,0,0,scale,0,{dir:e.dir,dualBladeAttack:'rightThrust',duration:1,elapsed:.55});
  g.restore();
 }
 if(sheet?.naturalWidth){
  const progress=Math.max(0,(a.elapsed-a.burstAt)/.24);
  const size=a.burst?264:116;
  if(a.burst)g.globalAlpha*=Math.min(1,Math.max(0,(1-progress)*3));
  for(const [i,m] of a.marks.entries()){
   const age=Math.max(0,a.elapsed-a.markTimes[i]);
   const frame=Math.min(5,Math.floor(a.burst?progress*6:age*25));
   const cy=m.y-monsterHitHeight(m)*.55;
   g.drawImage(sheet,frame*296,a.burst?592:296,296,296,m.x-size/2,cy-size/2,size,size);
  }
 }
 g.restore();
}

function drawBladeStep(g,x,y,scale,a){
 if(a.elapsed<bladeStepReadyTime){
  // Plant the back foot, lower the hips and shift the shoulders over the lead knee.
  const frame=Math.min(7,Math.floor(a.elapsed*8/bladeStepReadyTime));
  const weight=[0,.12,.32,.58,.82,1,.96,.91][frame];
  g.save();g.translate(x,y);g.transform(1,0,-a.dir*.23*weight,1-.23*weight,-a.dir*7*weight*scale,0);
  drawDualBladeMotion(g,0,0,scale,0,{dir:a.dir,dualBladeAttack:'leftThrust',duration:1,
   elapsed:[.02,.04,.17,.20,.25,.32,.34,.36][frame]});
  g.restore();
 }else if(a.elapsed<a.stop){
  drawDualBladeMotion(g,x,y,scale,0,{dir:a.dir,dualBladeAttack:'rightThrust',duration:1,elapsed:.55});
 }else if(a.elapsed<a.burstAt){
  const t=(a.elapsed-a.stop)/bladeStepSpinTime;
  const frame=Math.min(15,Math.floor(t*16));
  const body=portraitLayer(custom.gender==='female'?'ring-female':'ring-male','blade-dancer');
  g.save();g.translate(x,y);g.scale(a.dir*scale,scale);
  if(body?.naturalWidth)g.drawImage(body,frame%4*160,(frame>>2)*160,160,160,-80,-150,160,160);
  for(const side of [-1,1]){
   const angle=t*Math.PI*2*side;
   g.beginPath();g.ellipse(side*28,-72,30,22,side*.5,angle,angle+2);
   g.strokeStyle='#ccecff';g.lineWidth=2.5;g.stroke();
  }
  g.restore();
 }else drawBladeDancer(g,x,y,scale,0);
}
