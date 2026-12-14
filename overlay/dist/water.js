'use strict';

function enterSakura(){
 if(!started||menuOpen||p.map!==JOB_GATE||p.level<10)return;
 if(p.job&&p.job!=='water')return msg('이미 다른 길로 전직했어요.');
 openMenu('portal',false,'water');
}

function drawWaterEstate(x,width){
 if(drawCrossroadsBuilding('dojo',x,width))return;
 const y=GROUND;
 block(ctx,x-width/2,y-178,width,178,'#e7cbb2');
 for(let step=0;step<9;step++)
  block(ctx,x-width/2-54+step*20,y-182-step*9,width+108-step*40,11,step%2?'#414759':'#2c3345');
 for(let offset=-width/2+12;offset<width/2-40;offset+=84){
  block(ctx,x+offset,y-161,72,130,'#8c5658');
  block(ctx,x+offset+5,y-155,61,117,'#f5dfc2');
  for(let j=1;j<4;j++)block(ctx,x+offset+19*j,y-155,3,117,'#b28473');
  for(let j=1;j<5;j++)block(ctx,x+offset+5,y-155+j*23,61,3,'#b28473');
 }
 block(ctx,x-width/2-20,y-24,width+40,24,'#66484e');
}

function drawSakuraGate(){
 drawWaterEstate(1120,440);
 drawCrossroadsPortal('sakura-portal',1060,'벚꽃 포탈','우부야시키 저택',134);
}

const WATER_SCALING={
 waterSurface:{base:1.35,perRank:.25},waterWheel:{base:1.55,perRank:.28},
 waterDance:{base:2.70,perRank:.20},waterTide:{base:1.10,perRank:0},
 waterRain:{base:15,perRank:0}
};
function waterMultiplier(id,rank){
 const {base,perRank}=WATER_SCALING[id];
 return base+perRank*rank;
}
const wheelScale=2;
const wheelHitFrames=[4,7,10];
function wheelHitMultiplier(rank){return waterMultiplier('waterWheel',rank)*.5;}

// The leap leaves the ground on frame three and lands as the ring breaks apart.
function updateWaterWheel(a,previousElapsed){
 const lift=a.duration*2/12,landing=a.duration*10/12;
 if(!kingFight?.sticky){
  if(previousElapsed<lift&&a.elapsed>=lift&&p.vy===0)p.vy=-310;
  const progress=t=>1-(1-Math.max(0,Math.min(1,(t-lift)/(landing-lift))))**2;
  const step=108*(progress(a.elapsed)-progress(previousElapsed));
  p.x=Math.max(35,Math.min(WORLD-35,p.x+a.dir*step));
 }
 for(const frame of wheelHitFrames){
  const at=a.duration*frame/12;
  if(previousElapsed<at&&a.elapsed>=at){
   for(const m of mobs){
    if(m.alive&&Math.abs(m.x-p.x)<=155*wheelScale&&Math.abs(m.y-p.y)<120*wheelScale)
     damageMob(m,'waterWheel',a.dir,a.wheelDamage);
   }
  }
 }
}

// Measured pivots in the padded source cells keep the torso steady while inverted.
const wheelAnchors=[
 [188,367],[194,365],[192,347],[185,336],[193,339],[199,349],
 [198,347],[189,347],[190,322],[180,322],[188,321],[189,321]
];
function drawWheelPose(g,x,y,scale,a){
 const body=portraitLayer('wheel-motion','water'),wave=portraitLayer('wheel-wave','water');
 const frame=Math.min(11,Math.floor(12*a.elapsed/a.duration));
 const unit=124*scale/(.85*327);
 const [anchorX,anchorY]=wheelAnchors[frame];
 g.save();g.translate(x,y);g.scale(a.dir*unit,unit);
 if(wave.complete&&wave.naturalWidth){
  const cell=wave.naturalWidth/4;
  const size=[140,220,330,440,490,500,500,500,500,460,425,388][frame];
  const offsetX=[110,78,37,10,0,0,0,0,0,0,0,0][frame];
  const offsetY=[-215,-110,-48,-10,4,4,4,4,4,0,0,0][frame];
  g.drawImage(wave,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,
   offsetX-size*wheelScale/2,offsetY-size*.94-size*(wheelScale-1)*(frame<9?.5:.94),size*wheelScale,size*wheelScale);
 }
 const ready=body.complete&&body.naturalWidth;
 if(ready){
  const cell=body.naturalWidth/4;
  g.drawImage(body,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,-anchorX,-anchorY,cell,cell);
 }
 g.restore();return Boolean(ready);
}
// Frame numbers follow the approved six-column sheet.
const danceDashes=[4,11,17];
const danceCuts=[7,14,20];
const danceFrameTime=.035;
const danceFrame=a=>Math.min(a.ranDance?47:23,Math.floor(a.elapsed/danceFrameTime))%24;

function beginWaterDance(a){
 a.ranDance=!!(isTanjiro()&&p.jobSkills?.waterRan);
 a.duration=(a.ranDance?48:24)*danceFrameTime;
 a.impactAt=danceCuts[0]*danceFrameTime;
 a.hit=true; // The three cuts have individual contact frames.
 a.lastCutDirection=new Map();
 a.amount=basicPower()*waterMultiplier('waterDance',p.jobSkills.waterDance);
 leafSound.play('danceVoice');
 leafSound.play('danceSplash');
}

function blinkToDanceTarget(a){
 let target=null,bestPriority=Infinity,bestDistance=Infinity,eligible=0;
 for(const m of mobs){
  const dx=m.x-p.x,dy=m.y-p.y;
  if(!m.alive||Math.abs(dx)>640||Math.abs(dy)>250)continue;
  eligible++;
  // Visit fresh targets first, then alternate survivors before repeating the last target.
  const priority=!a.lastCutDirection.has(m)?0:m===a.lastTarget?2:1;
  const distance=dx*dx+dy*dy;
  if(priority<bestPriority||(priority===bestPriority&&distance<bestDistance)){
   bestPriority=priority;bestDistance=distance;target=m;
  }
 }
 a.target=target;
 if(!target)return false;
 const fromX=p.x,fromY=p.y-49;
 const previous=a.lastCutDirection.get(target);
 a.dir=previous?-previous:eligible===1?1:(Math.sign(target.x-p.x)||a.dir);
 const offset=target.king?112:36;
 p.x=Math.max(35,Math.min(WORLD-35,target.x-a.dir*offset));
 p.y=target.y;p.vy=0;p.dir=a.dir;
 jobFX.push({kind:'waterDanceTrail',x:fromX,y:fromY,endX:p.x,endY:p.y-49,
  frame:danceFrame(a),life:.21,max:.21});
 leafSound.play('danceSplash');
 return true;
}

function finishRanDance(a){
 if(!a.ranDance||a.ranFinished||!a.lastTarget)return;
 a.ranFinished=true;
 const target=a.lastTarget;
 jobFX.push({kind:'ranFinish',x:target.x,y:target.y-monsterHitHeight(target)*.5,dir:a.dir,life:.32,max:.32});
 if(target.alive)damageMob(target,'waterDance',a.dir,a.amount);
}
function updateWaterDance(a,previousElapsed){
 const count=a.ranDance?6:3;
 for(let i=0;i<count;i++){
  const offset=i>=3?24:0;
  const dashTime=(offset+danceDashes[i%3])*danceFrameTime,cutTime=(offset+danceCuts[i%3])*danceFrameTime;
  if(previousElapsed<dashTime&&a.elapsed>=dashTime&&!blinkToDanceTarget(a)){
   finishRanDance(a);
   a.elapsed=a.duration-2*danceFrameTime;
   a.recovering=true;
   return;
  }
  if(previousElapsed<cutTime&&a.elapsed>=cutTime&&a.target){
   const target=a.target;a.target=null;
   if(!target.alive){if(i===count-1)finishRanDance(a);continue;}
   a.lastCutDirection.set(target,a.dir);
   a.lastTarget=target;
   fx('waterDanceSplash',target.x,target.y-monsterHitHeight(target)*.5,a.dir,.24);
   damageMob(target,'waterDance',a.dir,a.amount);
   if(i===count-1)finishRanDance(a);
  }
 }
}

const danceWaveScale=2;
function paintDanceWave(g,frame,x,y,width,height,angle=0,anchorX=.5){
 if(typeof Image==='undefined')return;
 const sheet=portraitLayer('dance-waves','water');
 if(!sheet.complete||!sheet.naturalWidth)return;
 const w=sheet.naturalWidth/6,h=sheet.naturalHeight/5;
 g.save();g.translate(x,y);g.rotate(angle);g.scale(danceWaveScale,danceWaveScale);
 g.drawImage(sheet,frame%6*w,Math.floor(frame/6)*h,w,h,-width*anchorX,-height/2,width,height);
 g.restore();
}

function drawDancePose(g,image,x,y,scale,a){
 const frame=danceFrame(a),cell=256,unit=124*scale/(.85*233);
 const foot=[244,238,240,245][Math.floor(frame/6)];
 g.save();g.translate(x,y);g.scale(a.dir*unit,unit);
 g.drawImage(image,frame%6*cell,Math.floor(frame/6)*cell,cell,cell,-128,-foot,cell,cell);
 // Hand and blade angle in each source frame, with the wave growing from the hilt.
 const [hx,hy,angle]=danceBlade[frame];
 const width=frame<4?70+frame*7:frame>=22?92-(frame-22)*42:145;
 const height=frame<4?16:frame>=22?44:72;
 paintDanceWave(g,frame,hx-128,hy-foot,width,height,angle,.05);
 g.restore();
}
const danceBlade=[
 [156,157,-.62],[149,162,-.44],[119,164,-.16],[144,164,.26],[153,158,-3.05],[161,168,-.42],
 [72,146,-2.43],[152,130,-.13],[151,129,-.04],[158,138,-.29],[126,167,.16],[153,155,-3.08],
 [115,176,.45],[143,159,-.67],[164,126,-1.1],[163,69,-.8],[160,115,-.72],[208,67,-2.93],
 [155,44,-2.98],[149,64,-2.68],[136,166,.56],[140,191,.27],[146,159,-.24],[157,158,-.67]
];

const tidePoseStarts=[0,.065,.13,.19,.25,.32,.39,.45,.52,.55,.58,.62,.69,.76,.83];
const tideDuration=.92;
const tideFrameHeights=[52,95,150,184,222,226,235,248,238,182,146,94];
function tideGeometry(wave,age){
 const t=Math.max(0,Math.min(1,age/tideDuration));
 const frame=Math.min(11,Math.floor(t*12));
 const distance=wave.reach*Math.min(1,(t/.84)**.88);
 const width=Math.min(distance,328);
 return {frame,distance,width,height:tideFrameHeights[frame]*.92};
}
function moveTideDash(a,prev){
 if(kingFight?.sticky)return;
 const progress=t=>Math.max(0,Math.min(1,(t-.52)/.08));
 p.x=Math.max(35,Math.min(WORLD-35,p.x+a.dir*58*(progress(a.elapsed)-progress(prev))));
}

function advanceTsunami(wave,dt){
 const age=wave.max-wave.life;
 const before=tideGeometry(wave,age),now=tideGeometry(wave,age+dt);
 const left=wave.x+wave.dir*Math.max(0,before.distance-before.width);
 const front=wave.x+wave.dir*now.distance;
 const midY=wave.y-now.height/2;
 for(const m of mobs){
  if(!m.alive||wave.hit.has(m)||!segmentCrossesMonster(m,left,midY,front,midY,0,now.height/2))continue;
  wave.hit.add(m);
  damageMob(m,'waterTide',wave.dir,wave.amount);
  for(const delay of [.075,.15,.225]){
   jobEvents.push({kind:'waterHit',skill:'waterTide',target:m,dir:wave.dir,amount:wave.amount,delay});
  }
 }
 if(age<tideDuration*.73&&age+dt>=tideDuration*.73)leafSound.play('tideWash');
}

function drawTidePose(g,x,y,scale,pose){
 const art=portraitLayer('tide-motion','water');
 if(!art.complete||!art.naturalWidth)return false;
 const frame=tidePoseStarts.reduce((last,start,i)=>pose.elapsed>=start?i:last,0);
 const cell=art.naturalWidth/5,unit=124*scale/(.85*264);
 g.save();g.translate(x,y);g.scale(pose.dir*unit,unit);
 g.drawImage(art,frame%5*cell,Math.floor(frame/5)*cell,cell,cell,-163,-340,cell,cell);
 g.restore();return true;
}

function applyWaterSkill(id,rank,power,dir){
 const {x,y}=p, amount=power*waterMultiplier(id,rank);
 if(id==='waterSurface'){
  strikeSurfaceWave(x,y,dir,amount);
  return;
 }
 if(id==='waterTide'){
  const origin=x+dir*10;
  const reach=Math.min(W/2,dir>0?WORLD-origin:origin);
  jobFX.push({kind:id,x:origin,y,dir,amount,reach:Math.max(0,reach),hit:new Set(),life:tideDuration,max:tideDuration});
  leafSound.play('tideSplash');
 }
}

function resolveWaterHit(e){
 if(e.skill==='waterSurface'){
  if(e.target.alive)damageMob(e.target,e.skill,e.dir,e.amount,0,true,30);
 }else if(e.skill==='waterTide'){
  if(e.target.alive)damageMob(e.target,e.skill,e.dir,e.amount);
 }
}

// Shape the cropped rear of each breaker once, in source pixels. The crest
// stays unwarped while the wake flattens into wisps at the waterline.
const tideWakeFrames=[];
function tideWakeFrame(sheet,frame){
 if(tideWakeFrames[frame])return tideWakeFrames[frame];
 const canvas=document.createElement('canvas');
 const w=canvas.width=sheet.naturalWidth/4,h=canvas.height=sheet.naturalHeight/3;
 const g=canvas.getContext('2d');
 const sx=frame%4*w,sy=Math.floor(frame/4)*h;
 const taper=Math.round(w*.38),baseline=h*.978;
 for(let x=0;x<taper;x++){
  const u=x/taper,blend=u*u*(3-2*u);
  const height=h*(.065+.935*blend);
  g.globalAlpha=Math.min(1,u*4);
  g.drawImage(sheet,sx+x,sy,1,h,x,baseline*(1-height/h),1,height);
 }
 g.globalAlpha=1;
 g.drawImage(sheet,sx+taper,sy,w-taper,h,taper,0,w-taper,h);
 // Each foam strand dissolves at a different point along its length.
 g.globalCompositeOperation='destination-out';
 for(let y=0;y<h;y+=2){
  const band=(Math.sin(y*.28)+Math.sin(y*.76+frame*.23)*.45)/1.45;
  const start=taper*(.09+.085*band);
  const fade=g.createLinearGradient(start,0,start+taper*.34,0);
  fade.addColorStop(0,'white');fade.addColorStop(1,'transparent');
  g.fillStyle=fade;g.fillRect(0,y,taper,2);
 }
 tideWakeFrames[frame]=canvas;
 return canvas;
}

// Ripples stay where the wave passed, losing opacity as the rear moves on.
function drawTideFoam(g,tail){
 if(tail<=0)return;
 g.save();
 const alpha=g.globalAlpha;
 for(let i=Math.max(0,Math.floor((tail-115)/17));i*17<tail;i++){
  const x=i*17,age=(tail-x)/115;
  if(age>=1)continue;
  const fade=(1-age)**2*Math.min(1,age*12);
  const y=-3-3*Math.sin(i*2.3),length=8+6*Math.cos(i*4.2)+age*8;
  g.globalAlpha=alpha*fade*.83;
  g.fillStyle=i%3?'#c5edff':'#64c9ee';
  g.beginPath();g.moveTo(x-length,y);
  g.quadraticCurveTo(x,y-4,x+length*.6,y-1);
  g.quadraticCurveTo(x,y-1,x-length,y);g.fill();
 }
 g.restore();
}

function drawWaterEffect(f,t){
 const {kind,dir}=f;
 if(kind==='waterTide'){
  if(typeof Image==='undefined')return;
  const sheet=portraitLayer('tide-tsunami','water');
  if(!sheet.complete||!sheet.naturalWidth)return;
  const {frame,width,distance}=tideGeometry(f,t*f.max);
  if(width<=0)return;
  const art=tideWakeFrame(sheet,frame);
  ctx.save();ctx.translate(f.x,f.y);ctx.scale(dir,1);
  ctx.globalAlpha*=Math.min(1,(1-t)*8);
  drawTideFoam(ctx,distance-width);
  ctx.drawImage(art,distance-width,-270,width,276);
  ctx.restore();return;
 }
 if(kind==='waterDanceTrail'){
  const dx=f.endX-f.x,dy=f.endY-f.y;
  ctx.save();ctx.globalAlpha=1-t;
  paintDanceWave(ctx,f.frame,(f.x+f.endX)/2,(f.y+f.endY)/2,Math.hypot(dx,dy)+24,38,Math.atan2(dy,dx));
  ctx.restore();
  return;
 }
 if(kind==='waterDanceSplash'){
  paintDanceWave(ctx,24+Math.min(5,Math.floor(t*6)),f.x,f.y,112,64);
  return;
 }
 if(kind==='waterSurfaceSplashHit'||kind==='waterWheelSplashHit'){
  const art=portraitLayer('hit-splashes','water');
  if(!art.complete||!art.naturalWidth)return;
  const wheel=kind==='waterWheelSplashHit',frame=Math.min(5,Math.floor(t*6));
  const w=art.naturalWidth/6,h=art.naturalHeight/2,size=wheel?108:94;
  ctx.save();
  ctx.translate(f.x,f.y);ctx.scale(dir,1);
  ctx.drawImage(art,frame*w,wheel?h:0,w,h,-size*(wheel?.43:.23),-size*(wheel?.72:.5),size,size);
  ctx.restore();
  return;
 }
 if(kind==='waterSurface'){
  drawSurfaceWave(ctx,f.x,f.y,dir,f.reach,Math.min(23,12+Math.floor(t*12)));
  return;
 }

 ctx.save();
 ctx.globalAlpha=Math.min(1,(1-t)*3);

  for(let i=0;i<45;i++){
   const u=i/44;
   const angle=u*Math.PI*1.1+t*2-1.6;
   const x=f.x+dir*(u*220+t*66);
   const arc=Math.sin(u*Math.PI)*Math.sin(angle);
   const y=f.y+arc*53;
   const width=4+Math.sin(u*Math.PI)*14;
   block(ctx,x-width/2,y-width/2,width+6,width+6,'#0c3157');
   block(ctx,x-width/2+2,y-width/2+1,width,width,'#1773ae');
   block(ctx,x-width/2+3,y-width/2,width*.65,width*.44,'#42cfef');
   const crest=y-width/2-3;
   if(i%3!==2)block(ctx,x-3,crest,9,4,'#f6ffff');
   if(i%6===1)block(ctx,x+dir*3,crest-5,6,5,'#ffffff');
   if(i%5===0){
    const spray=8+t*28;
    block(ctx,x+dir*Math.sin(i)*spray,y-width/2-spray,6,5,'#dcfaff');
    block(ctx,x+dir*Math.cos(i)*spray,y+spray*.7,4,4,'#70ddf2');
    block(ctx,x+2,y-width/2-4,5,4,'#fffdf1');
   }
  }
 ctx.restore();
}

// Pose starts are deliberately uneven: linger above the target, cross in 0.14s,
// then let the knees and coat settle. The fourth cell is genuinely empty.
const rainPoses=[0,.065,.13,.19,.255,.425,.605,.67,.745,.865,1.055,1.22];
const rainTrailFrames=[.605,.621,.638,.655,.671,.69,.71,.744,.82,.94,1.065,1.19];
const rainCutAt=rainPoses[8],rainDuration=1.36;
const rainTrailScale=2.5;
// Leading water tip, measured in each growing 362px source cell.
const rainTrailTips=[[279,107],[249,132],[196,170],[66,254],[50,267],[39,273],[25,284]];
function rainPassProgress(elapsed){
 return Math.max(0,Math.min(1,(elapsed-rainPoses[6])/(rainCutAt-rainPoses[6])));
}
function rainHolds(m){return action?.rainPath?.held?.has(m)??false;}
const rainTargetLimit=5;
const rainSlashReachX=96,rainSlashReachY=112;
function rainFrame(starts,t){return starts.reduce((n,at,i)=>t>=at?i:n,0);}
function rainPriority(x,y){
 return (a,b)=>b.hp-a.hp||Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y);
}
function rainViewLeft(){return Math.floor(cam/2)*2;}
function rainInView(m,left){
 const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
 return m.x+halfWidth>=left&&m.x-halfWidth<=left+W&&m.y>=0&&m.y-height<=H;
}
function rainPrimary(left=rainViewLeft()){
 return mobs.filter(m=>m.alive&&rainInView(m,left)).sort(rainPriority(p.x,p.y))[0];
}
function beginWaterRain(a,target,rank){
 a.duration=rainDuration;a.impactAt=rainDuration;a.hit=true;
 a.rainViewLeft=rainViewLeft();
 a.rainTarget=target;a.amount=basicPower()*waterMultiplier('waterRain',rank);
 leafSound.play('rainVoice');
}
function rainBoundX(x){return Math.max(35,Math.min(WORLD-35,x));}
function rainEndpoint(path,target,dir){
 path.endX=rainBoundX(target.x+dir*(target.king?150:106));
 path.endY=target.y-22;
 path.floor=meteorLandingY(path.endX,target.y);
}
function updateWaterRain(a,previous){
 if(kingFight?.sticky&&!a.rainPath?.held?.size){a.duration=a.elapsed;return;}
 if(previous<rainPoses[3]&&a.elapsed>=rainPoses[3])leafSound.play('rainBlink');
 if(previous<rainPoses[4]&&a.elapsed>=rainPoses[4]){
  const target=a.rainTarget.alive&&rainInView(a.rainTarget,a.rainViewLeft)?a.rainTarget:rainPrimary(a.rainViewLeft);
  if(!target){a.duration=a.elapsed;return;}
  a.rainTarget=target;
  a.dir=p.dir=Math.sign(target.x-p.x)||a.dir;
  const path=a.rainPath={
   startX:rainBoundX(target.x-a.dir*(target.king?152:112)),
   startY:target.y-48-monsterHitHeight(target)*.52,
   contacts:new Set()
  };
  rainEndpoint(path,target,a.dir);
 }
 const path=a.rainPath;
 if(!path)return;
 const dashAt=rainPoses[6],hover=rainPoses[4];
 p.vy=0;
 if(a.elapsed<dashAt){
  const u=(a.elapsed-hover)/(dashAt-hover);
  p.x=path.startX;p.y=path.startY-4*Math.sin(Math.PI*u);
  return;
 }
 if(previous<dashAt&&a.rainTarget.alive)rainEndpoint(path,a.rainTarget,a.dir);
 const along=(a,b,t)=>a+(b-a)*t;
 const u=rainPassProgress(a.elapsed);
 p.x=along(path.startX,path.endX,u);p.y=along(path.startY,path.endY,u);
 if(previous<rainCutAt){
  const old=rainPassProgress(previous);
  const bladeX=t=>along(path.startX,path.endX,t)+a.dir*18;
  const bladeY=t=>along(path.startY,path.endY,t)-18;
  // A cut crossing a tall or airborne target still reaches enemies at its feet.
  const below=Math.max(rainSlashReachY,a.rainTarget.base-Math.min(bladeY(0),bladeY(1)));
  for(const m of mobs){
   if(m.alive&&rainInView(m,a.rainViewLeft)&&
      segmentCrossesMonster(m,bladeX(old),bladeY(old),bladeX(u),bladeY(u),rainSlashReachX,rainSlashReachY,below))
    path.contacts.add(m);
  }
  if(a.elapsed>=rainCutAt){
   const live=[...path.contacts].filter(m=>m.alive);
   const priority=rainPriority(path.startX,path.startY);
   live.sort((l,r)=>Number(r===a.rainTarget)-Number(l===a.rainTarget)||priority(l,r));
   path.held=new Set(live.slice(0,rainTargetLimit));
   for(const m of path.held){
    m.hurt=.23;m.recoil=9; // Hold a readable recoil cel without dealing damage yet.
   }
  }
 }
 if(a.elapsed>=rainCutAt){
  const t=Math.min(1,(a.elapsed-rainCutAt)/(rainPoses[10]-rainCutAt));
  p.y=along(path.endY,path.floor,t*t*(3-2*t));
 }
 if(previous<a.impactAt&&a.elapsed>=a.impactAt){
  const struck=[...path.held].filter(m=>m.alive&&mobs.includes(m));
  path.held.clear();
  if(struck.length)leafSound.play('rainImpact');
  for(const m of struck)damageMob(m,'waterRain',a.dir,a.amount,0,false);
 }
}
function drawRainPose(g,x,y,scale,a){
 const frame=rainFrame(rainPoses,a.elapsed);
 if(frame===3)return true;
 const sheet=portraitLayer('rain-motion','water');
 if(!sheet.complete||!sheet.naturalWidth)return false;
 const cell=sheet.naturalWidth/4,unit=124*scale/(.85*342);
 g.save();g.translate(x,y);g.scale(-a.dir*unit,unit);
 g.drawImage(sheet,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,-200,-378,cell,cell);
 g.restore();return true;
}
function drawRainTrail(g,a){
 const path=a.rainPath;
 if(!path||a.elapsed<rainTrailFrames[0]||typeof Image==='undefined')return;
 const art=portraitLayer('rain-trail','water');
 if(!art.complete||!art.naturalWidth)return;
 const frame=rainFrame(rainTrailFrames,a.elapsed),cell=art.naturalWidth/4;
 // Measured start and finish of the filament in the 362px effect cells.
 const sx=Math.abs(path.endX-path.startX)/272,sy=(path.endY-path.startY)/186;
 // Scale around the moving blade tip, then leave the wake at the end of the cut.
 const u=rainPassProgress(a.elapsed),[tipX,tipY]=rainTrailTips[frame]??[24,280];
 const x=path.startX+(path.endX-path.startX)*u+a.dir*18;
 const y=path.startY+(path.endY-path.startY)*u-18;
 g.save();g.translate(x,y);g.scale(-a.dir*rainTrailScale,rainTrailScale);
 g.globalAlpha*=Math.min(1,Math.max(0,(rainDuration-a.elapsed)/.14));
 g.drawImage(art,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,-tipX*sx,-tipY*sy,cell*sx,cell*sy);
 g.restore();
}

function drawWaterMotion(g,x,y,scale,walk,pose){
 if(pose?.kind==='waterRain')return drawRainPose(g,x,y,scale,pose);
 if(pose?.kind==='waterTide')return drawTidePose(g,x,y,scale,pose);
 if(pose?.kind==='waterWheel')return drawWheelPose(g,x,y,scale,pose);
 let motion,frame;
 let basic=pose?.waterBasic;
 if(pose?.kind==='waterDance'){
  const sheet=portraitLayer('dance-motion','water');
  if(!sheet.complete||!sheet.naturalWidth)return false;
  drawDancePose(g,sheet,x,y,scale,pose);return true;
 }
 if(basic!=null){
  motion='basic-'+basic;
  frame=Math.min(5,Math.floor(6*pose.elapsed/pose.duration));
 }else if(pose){
  if(!['rock','punch','waterSurface'].includes(pose.kind))return false;
  motion=pose.kind;
  const frames=motion==='waterSurface'?16:8;
  frame=Math.min(frames-1,Math.floor(frames*pose.elapsed/pose.duration));
 }else if(p.vy||adventurerLandingTime){
  motion='jump';
  if(p.vy===0)frame=adventurerLandingTime>.045?6:7;
  else frame=p.vy<-605?0:p.vy<-540?1:p.vy<-420?2:p.vy<-150?3:p.vy<130?4:5;
 }else if(walk){
  motion='walk';
  frame=Math.floor(time*10)%8;
 }else if(waterComboStep>=0){
  basic=waterComboStep;
  motion='basic-'+basic;
  frame=5;
 }else return false;
 const image=portraitLayer(motion,'water');
 if(!image.complete||!image.naturalWidth)return false;
 const cell=image.naturalHeight;
 const bodyHeight=basic!=null?[239,230,230,230,363][basic]:motion==='waterSurface'?308:motion==='jump'?182:195;
 const size=cell*124*scale/(.85*bodyHeight);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame*cell,0,cell,cell,-size/2,-size,size,size);
 if(basic!=null&&(frame===3||frame===4)){
  const phase=Math.min(3,Math.max(0,Math.floor(12*pose.elapsed/pose.duration)-6));
  drawBasicGlint(g,basic,frame,phase,size/cell);
 }
 g.restore();
 if(motion==='waterSurface'&&frame>=6&&frame<11){
  const [hx,hy,blade]=surfaceBladePoses[frame];
  const unit=size/cell;
  const buildup=(pose.elapsed/pose.duration*16-6)/5;
  drawSurfaceWave(g,x+pose.dir*hx*unit,y+hy*unit,pose.dir,blade*unit*surfaceWaveScale*(1+.5*buildup),Math.min(11,Math.floor(buildup*12)));
 }
 return true;
}

// Coordinates measured on the 512px attack cells, from the planted-foot anchor.
const surfaceWaveScale=2.5;
const surfaceBladePoses=[
 [0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],
 [-6,-125,30],[-8,-116,135],[-10,-120,108],[30,-137,90],
 [62,-142,95],[94,-142,112]
];
function strikeSurfaceWave(x,y,dir,amount){
 leafSound.play('surfaceSplash');
 const unit=124/308*fieldArtScale.player;
 const [handX,handY,blade]=surfaceBladePoses[11];
 const reach=blade*unit*1.5*surfaceWaveScale;
 const wave={kind:'waterSurface',x:x+dir*handX*unit,y:y+handY*unit,
  dir,reach,life:.23,max:.23};
 jobFX.push(wave);
 const end=wave.x+dir*reach;
 const targets=mobs.filter(m=>m.alive&&segmentCrossesMonster(m,wave.x,wave.y,end,wave.y,0,reach*.15))
  .sort((a,b)=>Math.abs(a.x-wave.x)-Math.abs(b.x-wave.x));
 for(const target of targets.slice(0,2)){
  damageMob(target,'waterSurface',dir,amount);
  if(target.alive)jobEvents.push({kind:'waterHit',skill:'waterSurface',target,dir,amount,delay:.14});
 }
}

function drawSurfaceWave(g,x,y,dir,reach,frame){
 if(typeof Image==='undefined')return;
 const sheet=portraitLayer('surface-wave','water');
 if(!sheet.complete||!sheet.naturalWidth)return;
 const w=sheet.naturalWidth/6,h=sheet.naturalHeight/4;
 const scale=reach/w;
 g.save();
 g.translate(x,y);
 g.scale(dir,1);
 g.drawImage(sheet,(frame%6)*w,Math.floor(frame/6)*h,w,h,0,-115*scale,reach,h*scale);
 g.restore();
}

// Grip and tip coordinates in the two strike poses, relative to the foot anchor.
const basicBladeAnchors=[
 [[69,-108,145,-101],[87,-111,163,-118]],
 [[68,-157,98,-211],[75,-181,115,-241]],
 [[53,-46,-61,-200],[65,-61,149,-13]],
 [[114,-130,199,-132],[73,-115,146,-132]],
 [[50,-215,-123,-253],[2,-102,-179,-44]]
];
function drawBasicGlint(g,basic,frame,phase,unit){
 const art=portraitLayer('basic-glints','water');
 if(!art.complete||!art.naturalWidth)return;
 const [x,y,tipX,tipY]=basicBladeAnchors[basic][frame-3];
 const dx=(tipX-x)*unit,dy=(tipY-y)*unit;
 const width=Math.hypot(dx,dy)*1.1;
 const height=width*.75;
 const intrinsic=[-.12,-.66,.76,0,2.38][basic];
 g.save();
 g.translate((x+tipX)*unit/2,(y+tipY)*unit/2);
 g.rotate(Math.atan2(dy,dx)-intrinsic);
 g.drawImage(art,phase*256,basic*192,256,192,-width/2,-height/2,width,height);
 g.restore();
}
