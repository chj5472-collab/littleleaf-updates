'use strict';
const spiralSpeedMultiplier=1.3;
const spiralFrameEnds=[.055,.095,.135,.175,.215,.255,.30,.365].map(end=>end/spiralSpeedMultiplier);
function startSpiral(a){
 const held=(key,raw)=>keys.has(bindings[key])||keys.has(raw)||touchActions.has(key);
 let x=Number(held('right','ArrowRight'))-Number(held('left','ArrowLeft'));
 const y=Number(held('dropThrough','ArrowDown'))-Number(held('jump','ArrowUp'));
 if(!x&&!y)x=p.dir;
 const length=Math.hypot(x,y);
 Object.assign(a,{dx:x/length,dy:y/length,dir:x||p.dir,hit:true,duration:spiralFrameEnds[7],struck:new Set()});
 p.dir=a.dir;p.vy=0;p.spiralDebt=(p.spiralDebt||0)+spiralRechargeSeconds;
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
  a.struck.add(m);damageMob(m,'spiralDash',a.dir,basicPower()*1.5,0,false);leafSound.play('dualContact');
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

const bladeStepLegTime=.085;
const bladeStepSpinTime=.38;

function bladeStepTargets(rank){
 const remaining=mobs.filter(m=>m.alive);
 const route=[];
 let x=p.x,y=p.y;
 while(route.length<rank+2){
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
 const stop=route.length*bladeStepLegTime;
 Object.assign(a,{route,marks:[],leg:0,fromX:p.x,fromY:p.y,stop,
  burstAt:stop+bladeStepSpinTime,duration:stop+bladeStepSpinTime+.24,
  power:basicPower()*(1.8+.4*rank),hit:true});
 p.vy=0;
 leafSound.play('dualThrust');
}

function advanceBladeStep(a){
 while(a.leg<a.route.length){
  const m=a.route[a.leg];
  const t=Math.max(0,Math.min(1,a.elapsed/bladeStepLegTime-a.leg));
  const dir=Math.sign(m.x-a.fromX)||a.dir;
  const endX=Math.max(35,Math.min(WORLD-35,m.x+dir*(monsterHitHalfWidth(m,monsterHitHeight(m))+32)));
  const endY=Math.max(55,Math.min(GROUND,m.y));
  p.dir=a.dir=dir;
  p.x=a.fromX+(endX-a.fromX)*t;p.y=a.fromY+(endY-a.fromY)*t;
  if(t<1)break;
  if(m.alive)a.marks.push(m);
  a.leg++;a.fromX=p.x;a.fromY=p.y;
  leafSound.play(a.leg===a.route.length?'twinMoonWind':'dualSlash');
 }
 if(!a.burst&&a.elapsed>=a.burstAt){
  a.burst=true;
  for(const m of a.marks)if(m.alive)damageMob(m,'bladeStep',Math.sign(m.x-p.x)||a.dir,a.power,0,false);
  leafSound.play('dualContact');
 }
}

function drawBladeStepMarks(g,a){
 const t=Math.max(0,(a.elapsed-a.burstAt)/.24);
 g.save();
 g.globalAlpha*=Math.max(0,1-t);
 for(const m of a.marks){
  const x=m.x,y=m.y-monsterHitHeight(m)*.55;
  const length=a.burst?17+45*t:12;
  for(const slope of [-.7,.7]){
   g.beginPath();g.moveTo(x-length,y-length*slope);g.lineTo(x+length,y+length*slope);
   g.strokeStyle=a.burst?'#84dcff':'#8465cc';g.lineWidth=a.burst?6:4;g.stroke();
   g.strokeStyle='#f4efff';g.lineWidth=1.5;g.stroke();
  }
 }
 g.restore();
}

function drawBladeStep(g,x,y,scale,a){
 if(a.elapsed<a.stop){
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
