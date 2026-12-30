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
// Coordinates of the complete, uncropped 512px tile. Both passes and collision
// use the same local origins. The player transform mirrors all five together.
const bladeRingTileW=bladeRingWidth*512/444,bladeRingTileH=bladeRingHeight*512/444;
const bladeRingPlanes=[[-.18,0],[.15,-.09],[0,.12],[-.07,-.12],[.18,.08]].map(([dx,dy])=>({
 x:(dx-.5)*bladeRingTileW,y:bladeRingCenterY+(dy-.5)*bladeRingTileH
}));
// Alpha coverage swept by each row's six frames, including both depth passes.
// Each row starts with its first Y, then [left,right, ...] spans per 8px strip.
// Generated from ring-fx.webp in blade-ring.test.cjs. No canvas readback at runtime.
const bladeRingMasks=[
 [192,[140,184,224,260],[108,168,180,256],[96,236],[84,204],[76,208],[68,192],[60,176],[56,168],[52,184,212,232],[52,252],[52,236],[56,268,448,456],[60,468],[72,448],[64,84,88,404],[76,304],[96,312]],
 [96,[276,280,360,376],[264,284,348,372,440,452],[252,288,336,372,428,448],[240,276,324,364,416,448],[228,268,292,312,316,356,384,392,408,444],[192,208,212,260,284,348,376,392,396,436],[180,252,272,340,364,428],[172,244,264,332,356,420],[168,240,260,328,352,412],[168,232,260,320,348,404],[156,224,252,312,340,400],[148,220,244,308,332,396],[140,216,236,308,328,396],[132,212,228,300,320,388],[124,204,224,292,316,384],[120,132,136,196,216,288,308,376],[116,124,132,188,212,280,304,368],[124,184,204,276,296,364],[120,176,200,272,292,364],[112,172,192,204,208,268,288,296,300,356],[108,164,192,196,200,260,292,348],[104,140,196,252,284,344],[96,132,192,228,236,244,276,316],[92,124,184,220,272,308],[88,116,180,212,264,300],[80,108,172,204,260,292],[76,100,168,196,252,288],[72,92,164,188,248,280],[68,84,156,180,240,272],[60,76,152,172,236,264],[56,72,148,168,232,256],[56,64,140,160,236,248],[52,56,140,152,232,244],[136,148],[136,140],[132,136]],
 [64,[356,412],[332,400],[316,396],[304,420],[288,432],[280,440],[272,424],[264,432],[256,436],[252,304,332,444],[248,272,280,284,340,448],[240,264,344,448],[236,252,348,452],[232,244,348,456],[228,240,348,440,444,456],[224,232,348,436,448,460],[348,440,456,460],[348,440],[344,444],[344,444],[340,444],[336,444],[332,444],[332,444],[328,444],[324,420,424,444],[320,420,424,444],[292,300,316,416,432,440],[288,300,312,416,432,440],[284,296,304,412,432,436],[280,296,300,412],[276,408],[272,404],[264,400],[260,396],[244,248,252,368,372,392],[236,360,372,384],[224,356,368,376],[212,348],[204,340],[184,332],[164,320],[140,280,284,312],[116,240,248,256,276,300],[76,212,264,284],[100,112,116,124,128,132,260,268]],
 [208,[152,256,328,344],[156,264,332,392],[344,416],[124,436],[128,456],[52,472],[72,468],[60,452],[140,184,192,216,264,268,272,436],[228,236,240,312,352,416],[164,248,336,396],[148,252,332,348]],
 [48,[244,300],[208,348],[204,376],[300,392],[216,404],[172,416],[156,376,396,424],[140,332,372,384],[128,344],[116,288,292,356],[120,308],[112,288],[104,228,244,264],[96,224],[88,212],[80,204],[76,196],[72,192],[68,200],[68,100,104,212,244,288],[68,92,96,232,244,320],[72,92,96,112,116,260,272,340],[76,108,124,308,324,340],[80,108,136,368],[88,108,176,388],[100,116,196,400],[248,412],[276,420],[284,424],[296,428],[308,408,416,432],[312,412,424,436],[312,412,428,440],[308,412,428,440],[300,412,436,440],[292,408,436,440],[284,404],[232,248,272,404],[208,240,256,396],[188,228,240,392],[168,216,224,356,360,384],[188,344,360,376],[168,328,360,364],[136,308],[96,288],[120,208,216,264],[212,228]],
 [64,[444,456],[60,88,428,456],[68,108,388,404,412,448],[80,140,372,436],[92,156,360,428],[100,168,348,420],[108,180,336,416],[116,184,324,412],[128,200,312,404],[132,216,312,396],[124,224,308,388],[128,236,300,380],[140,240,292,380],[148,232,236,248,284,372],[156,240,272,364],[164,248,264,356],[176,348],[184,340],[196,332],[204,312],[212,300],[208,300],[200,308],[192,316],[184,324],[164,172,176,332],[152,244,268,344],[140,236,276,372],[132,228,284,380],[124,216,292,392],[116,204,304,400],[108,196,312,408],[100,184,324,412],[92,176,316,420],[92,164,324,428],[88,136,140,152,336,416,420,428],[84,128,140,144,344,424],[76,116,356,432],[72,104,368,436],[68,96,380,388,392,408,412,444],[60,84,420,448],[56,76,432,456],[56,68,440,460],[56,60,452,468]],
 [48,[224,268],[196,244],[176,216],[160,200,276,300],[144,188,212,340],[132,176,188,352],[124,364],[112,376],[104,388],[100,400],[92,412],[88,400,408,420],[84,408],[76,256,300,416],[76,92,96,252,320,424],[72,84,92,216,328,428],[72,208,340,432],[68,148,156,200,340,440],[68,144,152,160,164,192,348,444],[72,140,148,152,184,188,348,448],[52,56,68,140,148,152,352,448],[52,56,68,136,144,152,356,432,436,452],[52,56,68,136,144,148,356,436,444,456],[52,60,64,72,76,136,360,436,444,456],[52,60,64,72,76,132,360,440,448,460],[52,68,76,132,344,352,360,440,452,460],[52,64,76,132,344,352,360,444,456,460],[56,68,80,132,344,356,360,444,456,460],[56,72,80,136,344,444,456,460],[60,76,80,132,344,444],[60,136,344,444],[64,140,340,444],[68,144,340,444],[72,148,336,440],[76,156,328,440],[80,164,308,312,324,440],[84,172,300,308,316,436],[72,76,92,188,296,436],[76,88,96,204,280,288,296,432],[84,100,104,284,292,428],[88,416,420,424],[100,412],[108,408],[120,400],[132,392],[140,300,312,384],[164,232,296,348,352,376],[284,336,344,364],[260,320,332,352],[228,300,332,336],[196,264]],
 [72,[48,52,116,120],[52,60,72,80,116,124],[56,64,76,88,120,132],[60,72,80,92,124,136],[64,76,84,100,128,140],[68,84,88,104,132,148],[76,112,136,152],[80,120,136,156],[84,128,136,160],[88,132,140,164],[92,140,144,172],[96,176],[100,180],[108,184,200,204],[112,192,200,208],[116,196,204,212],[120,200,208,216],[124,204,208,220],[108,120,128,224],[112,124,128,228],[116,232],[120,236],[124,240],[128,244,408,416],[136,248,400,424],[140,252,392,416],[52,60,144,160,164,256,340,344,380,412],[56,80,88,100,152,164,172,260,332,348,368,404],[64,92,96,112,176,264,280,284,328,344,360,400],[72,124,180,268,280,284,324,340,348,392,428,432],[80,144,172,272,280,288,316,336,340,388,412,444],[88,152,176,288,308,392,404,440],[96,160,184,292,304,392,400,432],[100,172,188,384,396,424],[100,184,192,376,404,408,412,420,452,456],[40,68,112,368,388,428,432,452,460,464],[44,92,120,464],[60,416,428,456],[108,408,432,440],[120,424],[84,432],[76,432]]
];
function bladeRingFrame(cast,elapsed){
 const step=Math.min(95,Math.floor(elapsed*96/5));
 const burst=Math.floor(step/6);
 if(cast.ringBurst!==burst){
  const pool=[0,1,2,3,4,5,6,7];
  cast.ringRows=bladeRingPlanes.map(()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  cast.ringBurst=burst;
 }
 return step%6;
}
function drawBladeRingTrails(g,cast,front){
 const sheet=portraitLayer('ring-fx','blade-dancer');
 if(!sheet?.naturalWidth)return;
 const column=bladeRingFrame(cast,cast.elapsed),half=front?1:0;
 g.save();
 g.globalAlpha*=.80;
 for(const [i,row] of cast.ringRows.entries()){
  const {x,y}=bladeRingPlanes[i];
  g.drawImage(sheet,column*512,row*512+half*256,512,256,
   x,y+half*bladeRingTileH/2,bladeRingTileW,bladeRingTileH/2);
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
function bladeRingTouches(rows,m,scale){
 const height=monsterHitHeight(m),half=monsterHitHalfWidth(m,height)/scale;
 const x=(m.x-p.x)*p.dir/scale,y=(m.y-p.y)/scale;
 const kx=512/bladeRingTileW,ky=512/bladeRingTileH;
 for(let i=0;i<rows.length;i++){
  const plane=bladeRingPlanes[i],mask=bladeRingMasks[rows[i]];
  const left=(x-half-plane.x)*kx,right=(x+half-plane.x)*kx;
  if(right<=0||left>=512)continue;
  const bottom=(y-plane.y)*ky-mask[0],top=bottom-height/scale*ky;
  const first=Math.max(0,Math.floor(top/8)),end=Math.min(mask.length-1,Math.ceil(bottom/8));
  for(let j=first;j<end;j++){
   const spans=mask[j+1];
   for(let k=0;k<spans.length;k+=2)if(left<spans[k+1]&&right>spans[k])return true;
  }
 }
 return false;
}
function tickBladeRing(cast){
 const due=Math.min(50,Math.floor((cast.elapsed+.000001)*10));
 const scale=.85*fieldArtScale.player*(MAPS[p.map]?.interior?.actorScale??1);
 while(cast.ticks<due){
  cast.ticks++;
  bladeRingFrame(cast,cast.ticks/10);
  if(cast.ticks%4===1)leafSound.play('dualSlash');
  const struck=new Set();
  for(const m of mobs){
   if(!m.alive||struck.has(m)||!bladeRingTouches(cast.ringRows,m,scale))continue;
   struck.add(m);
   damageMob(m,'bladeRing',Math.sign(m.x-p.x)||p.dir,cast.power,0,false);
   m.knock=0;
  }
  if(struck.size&&cast.ticks%2===1)leafSound.play('dualContact');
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
