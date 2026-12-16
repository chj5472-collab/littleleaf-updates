'use strict';

let sharpEyesTime=0;

const archerUnarmedHeight={
 male:{walk:468,jump:429,basic:443},
 female:{walk:477,jump:405,basic:449}
};

const shortbowMotions={
 piercingShot:{frames:[0,.10,.21,.33,.46,.57,.78,.89],impactFrame:6},
 keenEye:{frames:[0,.14,.31,.5,.72,.89],impactFrame:3},
 basic:{frames:[0,.11,.24,.43,.59,.84],impactFrame:4},
 rock:{frames:[0,.16,.34,.52,.67,.86],impactFrame:3},
 punch:{frames:[0,.16,.33,.49,.65,.84],impactFrame:3}
};
const shortbowBodyHeight={
 male:{walk:394,piercingShot:405,keenEye:490,idle:432,basic:436,rock:448,punch:441,jump:436},
 female:{walk:406,piercingShot:410,keenEye:408,idle:436,basic:444,rock:453,punch:449,jump:443}
};

function drawArcherBackstep(g,x,y,scale,pose){
 if(typeof Image==='undefined')return;
 const female=custom.gender==='female';
 const weapon=p.equipment?.weapon;
 const variant=weapon==='longbow'||weapon==='crossbow';
 const prefix=(female?'female':'male')+(variant?'-'+weapon:'');
 const image=portraitLayer(prefix+'-backstep','archer');
 if(!image.complete||!image.naturalWidth)return;
 const times=[0,.06,pose.impactAt,.19,.32,.38];
 const frame=times.filter(start=>pose.elapsed>=start).length-1;
 const cell=image.naturalWidth/3;
 const height=variant?(female?234:243):(female?334:339);
 const baseline=variant?271:(female?352:349);
 const unit=124*scale/(.85*height);
 g.save();
 g.translate(x,y);
 g.scale(pose.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame%3*cell,Math.floor(frame/3)*cell,cell,cell,
  -cell*unit/2,-baseline*unit,cell*unit,cell*unit);
 g.restore();
}

function archerJumpFrame(){
 return p.vy<-620?1:p.vy<-185?2:p.vy!==0?(p.vy<115?3:4):5;
}

function prepareShortbowMotion(attack){
 const motion=shortbowMotions[attack.kind];
 if(!motion)return;
 attack.shortbow=true;
 attack.impactAt=attack.duration*motion.frames[motion.impactFrame];
}

function drawShortbowArcher(g,x,y,scale,walk,pose){
 if(typeof Image==='undefined')return;
 const gender=custom.gender==='female'?'female':'male';
 for(const art of ['arrow','double-tip','double-release','double-impact','sharp-eye','pierce-release','pierce-spiral','pierce-impact'])portraitLayer(art,'archer');
 const images=Object.fromEntries(['basic','rock','punch','jump','idle','walk','keenEye','piercingShot'].map(motion=>
  [motion,portraitLayer(gender+'-shortbow-'+motion,'archer')]));
 let motion='jump',frame=0;
 if(pose?.shortbow){
  motion=pose.kind==='twinShot'?'basic':pose.kind;
  const cycle=pose.kind==='twinShot'?pose.duration/2:pose.duration;
  const elapsed=pose.kind==='twinShot'?Math.min(pose.elapsed,pose.duration-.00001)%cycle:pose.elapsed;
  frame=shortbowMotions[motion].frames.filter(start=>elapsed>=start*cycle).length-1;
 }else if(p.vy||adventurerLandingTime){
  frame=archerJumpFrame();
 }else if(walk&&!pose){
  motion='walk';frame=Math.floor(time*12)%8;
 }else if(!pose&&idleWeapon==='shortbow'&&weaponIdleTime>=idleStillDuration){
  motion='idle';
  frame=[0,.1,.29,.52,.73,.91].filter(start=>weaponIdleTime-idleStillDuration>=start).length-1;
 }
 let image=images[motion];
 if(!image.complete||!image.naturalWidth){
  image=images.jump;motion='jump';frame=0;
 }
 if(!image.complete||!image.naturalWidth)return;
 const unit=124*scale/(.85*shortbowBodyHeight[gender][motion]);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 const cell=motion==='keenEye'?640:512;
 const cols=motion==='walk'||motion==='piercingShot'?4:3;
 g.drawImage(image,frame%cols*cell,Math.floor(frame/cols)*cell,cell,cell,-cell*unit/2,-(cell-20)*unit,cell*unit,cell*unit);
 if(motion==='piercingShot'&&pose.elapsed<pose.impactAt){
  const handX=(gender==='female'?[10,45,77,95,90,90]:[-10,70,77,64,51,51])[frame];
  const handY=(gender==='female'?[-174,-172,-156,-170,-182,-182]:[-153,-169,-160,-156,-168,-168])[frame];
  drawPierceCharge(g,pose,unit,'green',handX,handY);
 }
 g.restore();
}

const longbowIdleDuration=1.8;
const longbowIdleFrames=[0,.12,.34,.60,.83,1.04,1.48,1.70];
const longbowMotion={
 idle:{height:[277,291]},
 keenEye:{height:[296,312]},
 piercingShot:{height:[307,328]},
 basic:{height:[312,318],contact:5},
 punch:{height:[305,312],contact:4},
 rock:{height:[307,315],contact:5},
 jump:{height:[293,298]},
 walk:{height:[309, 320]}
};

function drawLongbowArcher(g,x,y,scale,walk,pose){
 const landing=adventurerLandingTime>0;
 const airborne=p.vy!==0||(p.y<GROUND-.01&&!platforms.some(b=>
  Math.abs(p.y-b.y)<.01&&p.x>b.x-12&&p.x<b.x+b.w+12));
 if(pose&&!pose.longbow)return false;
 if(typeof Image==='undefined')return true;
 const practicing=idleWeapon==='longbow'&&weaponIdleTime>=idleStillDuration;
 const twin=pose?.kind==='twinShot';
 const motion=twin?'basic':pose?.kind??(airborne||landing?'jump':walk?'walk':practicing?'idle':'jump');
 const female=custom.gender==='female';
 if(!pose){
  portraitLayer((female?'female':'male')+'-longbow-piercingShot','archer');
  portraitLayer('gold-pierce-charge','archer');
 }
 const image=portraitLayer((female?'female':'male')+'-longbow-'+(motion==='idle'?'idle-v3':motion),'archer');
 if(!image.complete||!image.naturalWidth)return true;
 let frame=0;
 if(twin)frame=Math.min(15,Math.floor(16*pose.elapsed/pose.duration+1e-9))%8;
 else if(pose)frame=Math.min(7,Math.floor(8*pose.elapsed/pose.duration+1e-9));
 else if(airborne)frame=p.vy<-590?1:p.vy<-370?2:p.vy<-110?3:p.vy<120?4:5;
 else if(landing)frame=adventurerLandingTime>.045?6:7;
 else if(motion==='idle')frame=longbowIdleFrames.filter(start=>weaponIdleTime-idleStillDuration>=start).length-1;
 else if(motion==='walk')frame=Math.floor(time*12)%8;
 const unit=124*scale/(.85*longbowMotion[motion].height[female?0:1]);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame*360,0,360,360,-180*unit,-348*unit,360*unit,360*unit);
 if(motion==='piercingShot'&&frame<5){
  const handX=[-20,20,14,-4,-12][frame];
  const handY=(female?[-119,-164,-176,-196,-203]:[-120,-165,-182,-195,-203])[frame];
  drawPierceCharge(g,pose,unit,'gold',handX,handY);
 }
 g.restore();
 return true;
}

function drawPierceCharge(g,pose,unit,color,handX,handY){
 const progress=Math.min(1,pose.elapsed/pose.impactAt);
 const tint={green:'#74ff98',gold:'#ffda47',blue:'#53c6ff'}[color];
 const size=unit*(color==='green'?155:125);
 g.save();
 g.translate(handX*unit,handY*unit);
 g.fillStyle=tint;
 for(let i=0;i<8;i++){
  const inward=(2*progress+i/8)%1;
  const radius=size*(.68-.59*inward);
  const angle=i*Math.PI/4+progress*2;
  const dot=size*(.034+.025*inward);
  g.fillRect(Math.cos(angle)*radius-dot/2,Math.sin(angle)*radius-dot/2,dot,dot);
 }
 if(color!=='green'){
  const sheet=portraitLayer(color+'-pierce-charge','archer');
  if(sheet.complete&&sheet.naturalWidth){
   const width=sheet.naturalWidth/4;
   const height=size*sheet.naturalHeight/width;
   g.drawImage(sheet,Math.min(3,Math.floor(4*progress))*width,0,width,sheet.naturalHeight,-size/2,-height/2,size,height);
  }
 }
 const core=size*(.055+.095*progress);
 g.fillStyle='#ffffe5';
 g.fillRect(-core/2,-core/2,core,core);
 g.restore();
}

const crossbowIdleFrames=[0,.14,.32,.48,.63,.83];
const crossbowHeights={
 piercingShot:[335,343],keenEye:[394, 428],idle:[340,349],twinShot:[278,324],
 walk:[153,171],jump:[153,171],basic:[154,168],rock:[137,155],punch:[130,133]
};

function drawCrossbowArcher(g,x,y,scale,walk,pose){
 if(pose&&!pose.crossbow)return false;
 if(typeof Image==='undefined')return true;
 const frames=pose?.kind==='keenEye'?4:6;
 let motion='walk',frame=0;
 if(pose){
  motion=pose.kind;
  frame=Math.min(frames-1,Math.floor(frames*pose.elapsed/pose.duration+1e-9));
 }else if(p.vy||adventurerLandingTime){
  motion='jump';
  frame=adventurerLandingTime?5:p.vy<-650?0:p.vy<-430?1:p.vy<-110?2:p.vy<130?3:4;
 }else if(walk)frame=Math.floor(time*10)%6;
 else{
  motion='idle';
  if(idleWeapon==='crossbow'&&weaponIdleTime>=idleStillDuration){
   const elapsed=weaponIdleTime-idleStillDuration;
   frame=crossbowIdleFrames.findLastIndex(start=>elapsed>=start);
  }
 }
 const female=custom.gender==='female';
 if(!pose){
  portraitLayer((female?'female':'male')+'-crossbow-piercingShot','archer');
  portraitLayer('blue-pierce-charge','archer');
 }
 const image=portraitLayer((female?'female':'male')+'-crossbow-'+motion,'archer');
 if(!image.complete||!image.naturalWidth)return true;
 const unit=124*scale/(.85*crossbowHeights[motion][female?0:1]);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 const cell=image.naturalWidth/frames;
 g.drawImage(image,frame*cell,0,cell,cell,-cell*unit/2,-(cell-8)*unit,cell*unit,cell*unit);
 if(motion==='piercingShot'&&frame<3){
  const handX=(female?[13,16,42]:[13,20,38])[frame];
  const handY=(female?[-171,-144,-157]:[-172,-151,-157])[frame];
  drawPierceCharge(g,pose,unit,'blue',handX,handY);
 }
 g.restore();
 return true;
}

function drawUnarmedArcher(g,x,y,scale,walk,pose){
 if(typeof Image==='undefined')return;
 const gender=custom.gender==='female'?'female':'male';
 const prefix=gender+'-unarmed-';
 const idle=portraitLayer(prefix+'jump','archer');
 const walking=portraitLayer(prefix+'walk','archer');
 const basic=portraitLayer(prefix+'basic','archer');
 let motion='jump',image=idle,frame=0;
 if(pose?.kind==='basic'){
  motion='basic';image=basic;frame=unarmedBasicFrame(pose);
 }else if(p.vy||adventurerLandingTime){
  frame=archerJumpFrame();
 }else if(walk&&!pose){
  motion='walk';image=walking;frame=Math.floor(time*12)%6;
 }
 if(!image.complete||!image.naturalWidth){
  motion='jump';image=idle;frame=0;
 }
 if(!image.complete||!image.naturalWidth)return;
 const unit=124*scale/(.85*archerUnarmedHeight[gender][motion]);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame%3*512,Math.floor(frame/3)*512,512,512,-256*unit,-492*unit,512*unit,512*unit);
 g.restore();
}

function archerTargets(range,height,count,forward=0){
 const distance=m=>Math.hypot(m.x-p.x,m.y-p.y);
 return mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<=height&&distance(m)<=range&&
  (!forward||(m.x-p.x)*forward>0)).sort((a,b)=>distance(a)-distance(b)).slice(0,count);
}

let mechanicVolleyStep=0;
const mechanicVolleyCounts=[1,2,4];

function fireMechanicVolley(action,amount){
 const count=mechanicVolleyCounts[mechanicVolleyStep];
 const weapon=equippedWeapon();
 const unit=124*fieldArtScale.player/198;
 const target=archerTargets(weapon.range,245,1)[0];
 const dir=target?(Math.sign(target.x-p.x)||action.dir):action.dir;
 if(target){action.dir=dir;p.dir=dir;}
 const muzzleOffset=target?Math.min(81*unit,Math.abs(target.x-p.x)/2):81*unit;
 const x=p.x+dir*muzzleOffset;
 for(let i=0;i<count;i++){
  const lane=i-(count-1)/2;
  const y=p.y-122*unit+lane*6;
  const angle=target?Math.atan2(target.y-30-y,target.x-x):0;
  shoot('arrow',dir,amount,{
   x,y,vx:target?Math.cos(angle)*760:dir*760,vy:target?Math.sin(angle)*760:lane*22,
   life:weapon.range/760+.14,forwardOrigin:target&&target.x===p.x?undefined:p.x,
   fieldOrigin:true,pierce:weapon.pierce
  });
 }
 leafSound.play(count===4?'mechanicBoltClack':'mechanicBoltClick');
 mechanicVolleyStep=(mechanicVolleyStep+1)%mechanicVolleyCounts.length;
}

function launchCrossbowDouble(dir,amount,round){
 const female=custom.gender==='female';
 const unit=124*fieldArtScale.player/crossbowHeights.twinShot[female?0:1];
 const range=equippedWeapon()?.range??780;
 const target=archerTargets(range,145,1,dir)[0];
 shoot('arrow',dir,amount,{
  x:p.x+dir*(female?99:100)*unit,y:p.y-(female?170:213)*unit,
  life:range/760+.14,fieldOrigin:true,forwardOrigin:p.x,twin:true,blueRound:round,
  arrowTarget:target,guidance:3.1
 });
 leafSound.play('bowRelease');
}

function launchArcherArrow(dir,amount,twin=false,muzzleY=p.equipment?.weapon==='shortbow'?p.y-77:p.y-34,gold=false){
 const range=equippedWeapon()?.range??670;
 if(!twin&&p.equipment?.weapon==='crossbow'){
  const female=custom.gender==='female';
  const unit=124*fieldArtScale.player/crossbowHeights.basic[female?0:1];
  leafSound.play('bowRelease');
  shoot('arrow',dir,amount,{x:p.x+dir*(female?76:80)*unit,y:p.y-(female?86:93)*unit,
   vy:0,forwardOrigin:p.x,life:range/760+.14,pierce:equippedWeapon().pierce,fieldOrigin:true});
  return;
 }
 const target=archerTargets(range,twin?145:245,1,dir)[0];
 const shot={twin,gold,x:p.x+dir*(target?Math.min(40,Math.abs(target.x-p.x)*.5):40),y:muzzleY,life:range/760+.14,pierce:twin?1:equippedWeapon()?.pierce??1};
 if(!twin)shot.forwardOrigin=p.x;
 if(target&&twin){
  shot.arrowTarget=target;
  shot.guidance=3.1;
 }
 if(target){
  const angle=Math.atan2(target.y-30-muzzleY,target.x-shot.x);
  shot.vx=Math.cos(angle)*760;
  shot.vy=Math.sin(angle)*760;
 }
 if(twin)fx('doubleShotRelease',shot.x,shot.y,dir,.14,gold);
 leafSound.play('bowRelease');
 shoot('arrow',dir,amount,shot);
}

function drawArrowArt(name,progress,cols,rows,x,y,width,height,anchor){
 if(typeof Image==='undefined')return;
 const image=portraitLayer(name,'archer');
 if(!image.complete||!image.naturalWidth)return;
 const frame=Math.min(cols*rows-1,Math.max(0,Math.floor(progress*cols*rows)));
 const w=image.naturalWidth/cols,h=image.naturalHeight/rows;
 ctx.drawImage(image,frame%cols*w,Math.floor(frame/cols)*h,w,h,x-width*anchor,y-height/2,width,height);
}

function drawFlyingArrow(arrow){
 ctx.save();
 ctx.translate(arrow.x,arrow.y);
 ctx.rotate(Math.atan2(arrow.vy||0,arrow.vx));
 if(arrow.blueRound){
  drawArrowArt('blue-double-bolt',(arrow.blueRound-1)/2,2,1,0,0,75,56,.85);
  ctx.restore();
  return;
 }
 if(arrow.kind==='piercing'&&(arrow.gold||arrow.bluePierce)){
  const age=arrow.startLife-arrow.life;
  const launching=age<.14;
  const color=arrow.bluePierce?'blue':'gold';
  const anchor=arrow.bluePierce&&launching?.22+.78*age/.14:1;
  drawArrowArt(color+(launching?'-pierce-launch':'-pierce-flight'),launching?age/.14:(age*6)%1,4,1,0,0,76,38,anchor);
  ctx.restore();
  return;
 }
 drawArrowArt('arrow',0,1,1,0,0,43,7,1);
 if(arrow.kind==='piercing')drawArrowArt('pierce-spiral',(time*8)%1,4,1,1,0,63,37,1);
 if(arrow.twin)drawArrowArt(arrow.gold?'gold-double-tip':'double-tip',(time*7)%1,4,1,-2,0,36,47,.5);
 ctx.restore();
}

function guideArrow(arrow,dt){
 if(!arrow.arrowTarget?.alive)return;
 const target=arrow.arrowTarget,dx=target.x-arrow.x,dy=target.y-30-arrow.y;
 if(arrow.forwardOrigin!=null&&dx*arrow.dir<=0){
  arrow.arrowTarget=null;
  return;
 }
 const desired=Math.atan2(dy,dx),current=Math.atan2(arrow.vy||0,arrow.vx);
 const turn=Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
 const angle=current+Math.max(-arrow.guidance*dt,Math.min(arrow.guidance*dt,turn));
 const speed=arrow.speed??760;
 arrow.vx=Math.cos(angle)*speed;arrow.vy=Math.sin(angle)*speed;
}

// Each release holds for 32 ms; the next draw begins immediately afterward.
const rainTimeline=[
 [0,0],[.05,1],[.10,2],[.14,3],
 [.172,1],[.20,2],[.24,3],
 [.272,1],[.30,2],[.34,3],[.372,4]
];
const rainReleases=rainTimeline.filter(([,frame])=>frame===3).map(([at])=>at);

const crossbowRainTimeline=[
 [0,0],[.05,1],[rainReleases[0],2],[.172,3],[rainReleases[1],4],
 [.272,5],[rainReleases[2],6],[.372,7]
];

function drawRainArcher(g,x,y,scale,pose){
 if(typeof Image==='undefined')return;
 const female=custom.gender==='female';
 const image=portraitLayer((female?'female':'male')+(pose.crossbow?'-crossbow-arrow-rain':pose.longbow?'-longbow-arrow-rain':'-arrow-rain'),'archer');
 if(!image.complete||!image.naturalWidth)return;
 const timeline=pose.crossbow?crossbowRainTimeline:rainTimeline;
 const frame=timeline.findLast(([at])=>pose.elapsed>=at)[1];
 const bodyHeight=pose.crossbow?(female?289:305):pose.longbow?(female?282:314):(female?341:351);
 const cellHeight=pose.longbow||pose.crossbow?420:400;
 const unit=124*scale/(.85*bodyHeight);
 g.save();
 g.translate(x,y);
 g.scale(pose.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,420*frame,0,420,cellHeight,-210*unit,(22-cellHeight)*unit,420*unit,cellHeight*unit);
 g.restore();
}

function updateRainReleases(attack,previousElapsed){
 for(const at of rainReleases){
  if(previousElapsed<at&&attack.elapsed>=at){
   const offsetX=attack.crossbow||attack.longbow?45:23;
   const offsetY=attack.crossbow?110:113;
   fx('targetRainRelease',p.x+attack.dir*offsetX,p.y-offsetY,attack.dir,.18,attack.longbow,attack.crossbow);
   leafSound.play('bowRelease');
  }
 }
}

function castArrowRain(rank,power,dir,gold=false,blue=false){
 archerTargets(770,320,3).forEach((target,index)=>{
  const duration=.38+index*.065;
  const flight=.28;
  for(let wave=0;wave<2;wave++){
   const delay=duration+wave*.22;
   if(isHeavyArcher()){
    jobEvents.push({kind:'heavyRainArrow',target,dir,gold,delay:delay-flight,amount:power*(.9+.18*rank)/2});
    continue;
   }
   jobFX.push({kind:'targetRain',target,gold,blue,life:delay,max:delay,flight});
   jobEvents.push({kind:'targetRainHit',pierces:isHeavyArcher(),target,gold,blue,delay,dir,amount:power*(.9+.18*rank)/2});
  }
 });
}

function resolveTargetRain(event){
 const target=event.target;
 if(event.pierces){
  const x=target.x,y=target.y;
  for(const mob of mobs){
   if(mob.alive&&segmentCrossesMonster(mob,x,y-242,x,y,6,6)){
    damageMob(mob,'arrowRain',event.dir,event.amount);
    if(mob!==target)fx('targetRainImpact',mob.x,mob.y-42,event.dir,.21,event.gold,event.blue);
   }
  }
 }else{
  if(!target.alive)return;
  damageMob(target,'arrowRain',event.dir,event.amount);
 }
 fx('targetRainImpact',target.x,target.y-42,event.dir,.21,event.gold,event.blue);
 leafSound.play('rainStrike');
}

function drawArcherEffect(effect,t){
 if(effect.kind==='backstepDust'){
  ctx.save();
  ctx.translate(effect.x,effect.y);
  ctx.scale(effect.dir,1);
  // The ground line in each 512px source cell is at y=400.
  const size=130;
  drawArrowArt('backstep-dust',t,3,2,0,size*(.5-400/512),size,size,.5);
  ctx.restore();
 }else if(effect.kind==='pierceRelease'||effect.kind==='pierceImpact'||effect.kind==='pierceBlueImpact'){
  const release=effect.kind==='pierceRelease';
  ctx.save();ctx.translate(effect.x,effect.y);ctx.scale(effect.dir,1);
  if(!release&&(effect.gold||effect.kind==='pierceBlueImpact'))drawArrowArt(effect.gold?'gold-pierce-impact':'blue-pierce-impact',t,4,1,0,0,102,51,.5);
  else drawArrowArt(release?'pierce-release':'pierce-impact',t,4,1,0,0,release?83:78,release?63:68,release?.85:.24);
  ctx.restore();
 }else if(effect.kind==='doubleShotRelease'){
  ctx.save();
  ctx.translate(effect.x,effect.y);
  ctx.scale(effect.dir,1);
  drawArrowArt(effect.gold?'gold-double-release':'double-release',t,3,2,0,0,83,41,.16);
  ctx.restore();
 }else if(effect.kind==='doubleShotBlueImpact'){
  drawArrowArt('blue-double-impact',t,2,1,effect.x,effect.y,95,71,.5);
 }else if(effect.kind==='doubleShotImpact'){
  drawArrowArt(effect.gold?'gold-double-impact':'double-impact',t,3,2,effect.x,effect.y,90,90,.5);
 }else if(effect.kind==='sharpEyes'){
  drawPlayerArt(()=>drawArrowArt('sharp-eye',t,3,2,p.x,p.y-174,70,70,.5));
 }else if(effect.kind==='targetRainRelease'){
  ctx.save();
  ctx.translate(effect.x,effect.y);
  ctx.scale(effect.dir,1);
  drawArrowArt((effect.blue?'blue-':effect.gold?'gold-':'')+'rain-rise',t,3,2,0,-82,155,184,.5);
  ctx.restore();
 }else if(effect.kind==='targetRain'){
  if(!effect.target.alive||effect.life>effect.flight)return;
  const {x,y}=effect.target;
  drawArrowArt((effect.blue?'blue-':effect.gold?'gold-':'')+'rain-fall-clear',1-effect.life/effect.flight,3,2,x,y-42-100,164,200,.5);
 }else if(effect.kind==='targetRainImpact'){
  drawArrowArt((effect.blue?'blue-':effect.gold?'gold-':'')+'rain-hit',t,3,2,effect.x,effect.y,78,78,.5);
 }
}

const mechanicIdleDuration=2.8;
// Reuse the two repair poses on the second turn of the wrench.
const mechanicIdleTimeline=[[0,0],[.2,1],[.42,2],[.62,1],[.84,2],[1.12,3],[1.48,4],[1.58,5],[1.69,6],[1.82,7],[1.91,8],[2.01,7],[2.22,9]];
const mechanicViews=['clockNest','laserArm','wrench-idle','front','walk','jump','rock','punch','twinShot','piercingShot','keenEye','backstep','arrow-rain'];
function drawMechanic(g,x,y,scale,walk,pose){
 if(typeof Image==='undefined')return;
 let motion='twinShot',frame=0;
 if(pose){
  const kind=pose.kind;
  if(kind==='ragnarok'||kind==='royalTitan'||kind==='steamWalker'||kind==='airship'){
   motion='keenEye';frame=Math.min(3,Math.floor(4*pose.elapsed/pose.duration));
  }else if(kind==='arrowRain'){
   motion='arrow-rain';
   frame=crossbowRainTimeline.findLast(([at])=>pose.elapsed>=at)?.[1]??0;
  }else if(kind==='windStep'){
   motion='backstep';
   frame=[0,.06,pose.impactAt,.19,.32,.38].filter(at=>pose.elapsed>=at).length-1;
  }else if(kind==='basic'){
   frame=Math.min(3,Math.floor(4*pose.elapsed/pose.duration));
  }else if(mechanicViews.includes(kind)){
   motion=kind;
   const count=kind==='keenEye'?4:6;
   frame=Math.min(count-1,Math.floor(count*pose.elapsed/pose.duration));
  }
 }else if(p.vy||adventurerLandingTime){
  motion='jump';
  frame=adventurerLandingTime?5:p.vy<-650?0:p.vy<-430?1:p.vy<-110?2:p.vy<130?3:4;
 }else if(walk){
  motion='walk';frame=Math.floor(time*10)%6;
 }else if(idleWeapon==='crossbow'&&weaponIdleTime>=idleStillDuration){
  motion='wrench-idle';
  frame=mechanicIdleTimeline.findLast(([at])=>weaponIdleTime-idleStillDuration>=at)[1];
 }
 const image=portraitLayer(custom.gender+'-'+motion,'mechanic');
 if(!image.complete||!image.naturalWidth)return;
 const unit=124*scale/(.85*198);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 const width=motion==='wrench-idle'?320:256;
 g.drawImage(image,frame*width,0,width,256,-width*unit/2,-240*unit,width*unit,256*unit);
 if(motion==='piercingShot'&&frame<3)drawPierceCharge(g,pose,unit,'blue',65,[-95,-84,-73][frame]);
 g.restore();
}

let laserArm=null;
const laserRange=480, laserInterval=.8;
function throwLaserArm(attack){
 const x=Math.max(12,Math.min(WORLD-12,p.x+attack.dir*82));
 const y=platforms.reduce((floor,b)=>x>=b.x&&x<=b.x+b.w&&b.y>=p.y-2?Math.min(floor,b.y):floor,GROUND);
 laserArm={x,y,startX:p.x+attack.dir*28,startY:p.y-45,dir:attack.dir,
  age:-.68,lifetime:mechanicInstallSeconds('laserArm',attack.rank||p.jobSkills?.laserArm||1),next:laserInterval,power:basicPower()*mechanicPercent('laserArm',attack.rank||p.jobSkills?.laserArm||1)/100,beam:null,target:null};
}
function updateLaserArm(dt){
 const a=laserArm;
 if(!a)return;
 if(!isMechanic()||p.hp<=0){laserArm=null;return;}
 a.age+=dt;
 if(a.age<0)return;
 let nearest=laserRange;
 a.target=null;
 for(const m of mobs){
  if(!m.alive)continue;
  const distance=Math.hypot(m.x-a.x,m.y-monsterHitHeight(m)/2-(a.y-43));
  if(distance<=nearest){nearest=distance;a.target=m;}
 }
 if(a.target)a.dir=Math.sign(a.target.x-a.x)||a.dir;
 while(a.next<=Math.min(a.age+1e-8,a.lifetime)){
  a.next+=laserInterval;
  const m=a.target;
  if(!m?.alive)continue;
  const x=a.x+12*a.dir,y=a.y-43;
  const angle=Math.atan2(m.y-monsterHitHeight(m)/2-y,m.x-x);
  const endX=x+Math.cos(angle)*laserRange,endY=y+Math.sin(angle)*laserRange;
  const hits=mobs.filter(enemy=>enemy.alive&&segmentCrossesMonster(enemy,x,y,endX,endY,2,2));
  a.beam={x,y,endX,endY,at:a.age,contacts:hits.map(enemy=>({x:enemy.x,y:Math.max(enemy.y-monsterHitHeight(enemy),Math.min(enemy.y,y+(enemy.x-x)*Math.tan(angle)))}))};
  for(const enemy of hits)damageMob(enemy,'laserArm',Math.sign(endX-x)||a.dir,a.power,0,false);
  leafSound.play('mechanicLaser');
 }
 if(a.age>=a.lifetime)laserArm=null;
}
function drawLaserArm(){
 const a=laserArm;
 if(!a||!isMechanic())return;
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(a.age<-.4){
  const t=Math.min(1,(a.age+.68)/.28),orb=portraitLayer('laser-orb','mechanic');
  if(orb.naturalWidth)ctx.drawImage(orb,a.startX+(a.x-a.startX)*t-6,a.startY+(a.y-6-a.startY)*t-22*Math.sin(Math.PI*t)-6,12,12);
 }else{
  const sheet=portraitLayer('laser-deploy','mechanic');
  const frame=Math.min(5,Math.max(0,1+Math.floor((a.age+.4)/.1)));
  ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.dir,1);
  if(sheet.naturalWidth)ctx.drawImage(sheet,160*frame,0,160,160,-26,-50,52,52);
  ctx.restore();
  if(a.target){
   ctx.strokeStyle='#ffc463';ctx.lineWidth=1.5;
   const x=a.target.x,y=a.target.y-monsterHitHeight(a.target)/2;
   for(let k=0;k<4;k++){ctx.beginPath();ctx.arc(x,y,8,k*Math.PI/2+.15,k*Math.PI/2+.95);ctx.stroke();}
  }
  const b=a.beam;
  if(b&&a.age-b.at<.16){
   ctx.globalAlpha=1-(a.age-b.at)/.16;
   for(const [w,c] of [[9,'#168d99'],[5,'#39f4e6'],[2,'#ecffff']]){
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.endX,b.endY);ctx.stroke();
   }
   ctx.fillStyle='#ffce65';
   for(const pt of b.contacts)for(let i=0;i<4;i++){
    const rad=3+(a.age-b.at)*65,theta=i*Math.PI/2+.64;
    ctx.fillRect(pt.x+Math.cos(theta)*rad,pt.y+Math.sin(theta)*rad,3,3);
   }
  }
 }
 ctx.restore();
}

const clockNestInterval=1.5;
let clockNest=null;
let clockBirds=[];
function startClockNest(dir){
 const x=Math.max(25,Math.min(WORLD-25,p.x+dir*43));
 const y=platforms.reduce((floor,b)=>x>=b.x&&x<=b.x+b.w&&b.y>=p.y-1?Math.min(floor,b.y):floor,GROUND);
 clockNest={x,y,dir,age:-1,lifetime:mechanicInstallSeconds('clockNest'),volleys:0,power:basicPower()*mechanicPercent('clockNest',p.jobSkills?.clockNest||1)/100};
}
function birdTargets(x,y){
 const distance=m=>Math.hypot(m.x-x,m.y-monsterHitHeight(m)/2-y);
 return mobs.filter(m=>m.alive&&distance(m)<=600).sort((a,b)=>distance(a)-distance(b));
}
function flyClockBirds(dt){
 if(!clockNest&&!clockBirds.length)return;
 if(!isMechanic()||p.hp<=0){clockNest=null;clockBirds=[];return;}
 const nest=clockNest;
 if(nest){
  nest.age+=dt;
  while((nest.volleys+1)*clockNestInterval<=Math.min(nest.lifetime,nest.age+1e-8)){
   const y=nest.y-41,targets=birdTargets(nest.x,y);
   for(let i=0;i<3;i++)clockBirds.push({x:nest.x,y,dir:nest.dir,lane:i-1,age:0,
    target:targets.length?targets[i%targets.length]:null,power:nest.power});
   nest.volleys++;leafSound.play('clockBirdRelease');
  }
  if(nest.age+1e-8>=nest.lifetime)clockNest=null;
 }
 let popped=false;
 clockBirds=clockBirds.filter(b=>{
  b.age+=dt;
  if(b.age>4)return false;
  if(!b.target?.alive)b.target=birdTargets(b.x,b.y)[0];
  if(b.age<.16||!b.target){
   b.x+=b.dir*127.5*dt;b.y+=(-72+b.lane*105)*.85*dt;return true;
  }
  const m=b.target,dx=m.x-b.x,dy=m.y-monsterHitHeight(m)*.5-b.y;
  const dist=Math.hypot(dx,dy),step=476*dt;
  if(dist<=step+7){
   fx('clockBirdBurst',m.x,m.y-monsterHitHeight(m)*.5,b.dir,.30);
   damageMob(m,'clockNest',Math.sign(dx)||b.dir,b.power,0,false);popped=true;return false;
  }
  b.x+=dx/dist*step;b.y+=dy/dist*step;b.dir=Math.sign(dx)||b.dir;return true;
 });
 if(popped)leafSound.play('clockBirdPop');
}
function drawClockNest(){
 if(!clockNest&&!clockBirds.length)return;
 const img=portraitLayer('nest-atlas','mechanic');
 if(!img.naturalWidth)return;
 ctx.save();ctx.imageSmoothingEnabled=false;
 const n=clockNest;
 if(n){
  const frame=n.age<0?Math.min(4,Math.floor((1+n.age)*5)):n.volleys>0&&n.age-n.volleys*clockNestInterval<.22?5:4;
  ctx.drawImage(img,400*frame,0,400,400,n.x-51,n.y-99,102,102);
  if(n.age<0){
   for(let i=0;i<8;i++){
    const t=(1+n.age+i/8)%1;
    ctx.globalAlpha=.62*(1-t);ctx.fillStyle=i%2?'#e7ddc2':'#aaaeb3';
    const radius=4+7*t;
    ctx.beginPath();ctx.arc(n.x+Math.sin(i*3+t*5)*(12+10*t),n.y-9-45*t,radius,0,Math.PI*2);ctx.fill();
   }
   ctx.globalAlpha=1;
  }
 }
 for(const b of clockBirds){
  const frame=Math.floor(b.age*14+b.lane+6)%6;
  ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.dir,1);
  ctx.drawImage(img,frame*400,400,400,400,-21,-21,42,42);ctx.restore();
 }
 ctx.restore();
}

let steamWalker=null;
let walkerBombs=[];
function summonSteamWalker(dir){
 const upper=platforms.filter(b=>b.y<GROUND);
 const rise=upper.length?GROUND-Math.max(...upper.map(b=>b.y)):120;
 // Legs occupy ~40% of the canvas. Lift the boiler itself above the upper floor.
 const size=Math.max(370,(rise+32)/.36);
 steamWalker={x:p.x-dir*size*.35,dir,size,age:0,next:0,step:0,power:basicPower()*mechanicPercent('steamWalker',p.jobSkills?.steamWalker||1)/100*mechanicMobileMultiplier()};
}
function updateSteamWalker(dt){
 if(!steamWalker&&!walkerBombs.length)return;
 if(!isMechanic()||p.hp<=0){steamWalker=null;walkerBombs=[];return;}
 const w=steamWalker;
 if(w){
  w.age+=dt;w.x+=w.dir*270*dt;
  if(w.age>=w.next){
   w.next+=.58;w.step++;
   if(Math.abs(w.x-p.x)<W)leafSound.play('walkerPiston');
   const y=GROUND-w.size*.5;
   for(const side of [-1,1]){
    const x=w.x+w.dir*w.size*.18;
    const vx=side*(150+(w.step*37+(side+1)*35)%170);
    for(let lane=0;lane<2;lane++){
     walkerBombs.push({x:x+side*lane*14,y,vx:vx+side*lane*92,
      vy:-155-(w.step%3)*26-lane*78,power:w.power,dir:w.dir});
    }
   }
  }
  if(w.dir>0?w.x-w.size/2>WORLD:w.x+w.size/2<0)steamWalker=null;
 }
 walkerBombs=walkerBombs.filter(b=>{
  const oldX=b.x,oldY=b.y;b.vy+=850*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<0||b.x>WORLD)return false;
  const contact=mobs.some(m=>m.alive&&segmentCrossesMonster(m,oldX,oldY,b.x,b.y,12,12));
  let floor=GROUND;
  for(const ledge of platforms)if(b.x>=ledge.x&&b.x<=ledge.x+ledge.w&&oldY<=ledge.y&&b.y>=ledge.y)floor=Math.min(floor,ledge.y);
  if(!contact&&b.y<floor)return true;
  b.y=Math.min(b.y,floor);
  fx('walkerBurst',b.x,b.y,b.dir,.52);
  if(Math.abs(b.x-p.x)<W)leafSound.play('bombBurst');
  for(const m of mobs){
   if(!m.alive)continue;
   const h=monsterHitHeight(m),dx=Math.max(0,Math.abs(m.x-b.x)-monsterHitHalfWidth(m,h));
   const dy=Math.max(m.y-h-b.y,b.y-m.y,0);
   if(Math.hypot(dx,dy)<=95)damageMob(m,'steamWalker',Math.sign(m.x-b.x)||b.dir,b.power,0,false);
  }
  return false;
 });
}
function drawSteamWalker(){
 const w=steamWalker;
 if(w){
  const im=portraitLayer('walker','mechanic'),s=w.size;
  ctx.save();ctx.translate(w.x,GROUND);ctx.scale(w.dir,1);ctx.imageSmoothingEnabled=false;
  const phase=w.age*6/.58;
  if(im.naturalWidth)ctx.drawImage(im,Math.floor(phase)%6*400,0,400,400,-s/2,-s*.98,s,s);
  for(let i=0;i<6;i++){
   const t=(w.age/.58+i/6)%1;
   const x=s*(.19-t*.44),y=-s*(.77+t*.27);
   ctx.globalAlpha=.53*(1-t);ctx.fillStyle=i%2?'#f3e8cf':'#a99e90';
   ctx.beginPath();ctx.arc(x,y,s*(.022+.055*t),0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 if(!walkerBombs.length)return;
 const bomb=portraitLayer('walker-bomb','mechanic');
 for(const b of walkerBombs){
  ctx.save();
  ctx.translate(b.x,b.y);
  ctx.rotate(b.x*.024);
  ctx.imageSmoothingEnabled=false;
  if(bomb.naturalWidth)ctx.drawImage(bomb,-34,-44,68,68);
  ctx.restore();
 }
}

let airship=null;
const airshipWidth=435,airshipArrival=1.1,airshipSweep=.85,airshipExit=1.1;
// Mount coordinates are relative to the centre of the square ship illustration.
const airshipGuns=[[.15,.28],[.21,.28],[.28,.28]];
const airshipCannons=[[-.25,.28],[-.09,.28]];
function summonAirship(){
 const dir=p.dir,station=Math.max(airshipWidth/2,Math.min(WORLD-airshipWidth/2,p.x-dir*180));
 airship={dir,station,x:station,y:188,age:0,duration:mechanicInstallSeconds('airship'),
  entry:dir>0?cam-airshipWidth:cam+W+airshipWidth,nextGun:0,nextCannon:.45,
  power:basicPower(),rank:p.jobSkills?.airship||1,traces:[],shells:[],swept:new Set(),beam:null};
 leafSound.play('walkerPiston');
}
function airshipMount(s,mount){
 return {x:s.x+s.dir*mount[0]*airshipWidth,y:s.y+mount[1]*airshipWidth};
}
function airshipTargets(s){
 return mobs.filter(m=>m.alive&&Math.abs(m.x-s.x)<=W*.8).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x));
}
function fireAirshipBattery(s,heavy){
 const targets=airshipTargets(s);
 if(!targets.length)return;
 const mounts=heavy?airshipCannons:airshipGuns;
 mounts.forEach((mount,i)=>{
  const target=targets[i%targets.length];
  if(!target.alive)return;
  const from=airshipMount(s,mount),x=target.x,y=target.y-monsterHitHeight(target)*.5;
  if(heavy)s.shells.push({from,x,y,age:0});
  else{
   s.traces.push({from,x,y,at:s.age,target});

  }
 });
 leafSound.play(heavy?'mechanicBoltClack':'mechanicBoltClick');
}
function updateAirship(dt){
 const s=airship;
 if(!s)return;
 if(!isMechanic()||p.hp<=0){airship=null;return;}
 s.age+=dt;
 const elapsed=s.age-airshipArrival,finish=elapsed-s.duration;
 const arrival=Math.max(0,1-s.age/airshipArrival);
 const exit=Math.min(1,Math.max(0,(finish-airshipSweep)/airshipExit));
 // Only count the portion of a frame inside the patrol interval.
 const travel=Math.max(0,Math.min(elapsed,s.duration)-Math.max(0,elapsed-dt));
 const edge=airshipWidth/2;
 if(travel&&WORLD>airshipWidth){
  s.station+=s.dir*playerWalkSpeed*.85*travel;
  if(s.station>WORLD-edge||s.station<edge){
   s.station=2*(s.dir>0?WORLD-edge:edge)-s.station;
   s.dir*=-1;
  }
 }
 const exitX=s.dir>0?cam+W+airshipWidth:cam-airshipWidth;
 s.x=s.station+(s.entry-s.station)*arrival**2+(exitX-s.station)*exit**2;
 s.y=188+Math.sin(s.age*2.7)*7-95*arrival-150*exit**2;
 if(elapsed>=0&&finish<0){
  if(elapsed>=s.nextGun){s.nextGun+=.6;fireAirshipBattery(s,false);}
  if(elapsed>=s.nextCannon){s.nextCannon+=1.8;fireAirshipBattery(s,true);}
 }
 s.traces=s.traces.filter(t=>{
  if(s.age-t.at<.14)return true;
  if(t.target.alive)damageMob(t.target,'airship',Math.sign(t.x-t.from.x)||s.dir,s.power*mechanicPercent('airshipGun',s.rank)/100,0,false);
  return false;
 });
 s.shells=s.shells.filter(shell=>{
  shell.age+=dt;
  if(shell.age<.46)return true;
  fx('airshipBlast',shell.x,shell.y,s.dir,.36);
  for(const m of mobs){
   if(m.alive&&Math.hypot(m.x-shell.x,m.y-monsterHitHeight(m)*.5-shell.y)<=75)
    damageMob(m,'airship',Math.sign(m.x-shell.x)||s.dir,s.power*mechanicPercent('airshipBomb',s.rank)/100,0,false);
  }
  leafSound.play('clockBirdPop');return false;
 });
 if(finish>=0&&finish<airshipSweep){
  const from=airshipMount(s,[.17,.13]);
  if(!s.beam){
   const target=airshipTargets(s)[0];
   const centre=target?Math.atan2(target.y-monsterHitHeight(target)*.5-from.y,target.x-from.x):Math.PI/2;
   s.beam={centre,angle:centre-.65*s.dir};leafSound.play('airshipSweep');
  }
  const prev=s.beam.angle;
  s.beam.angle=s.beam.centre+(Math.min(1,(finish+dt)/airshipSweep)*1.3-.65)*s.dir;
  const reach=W*.95;
  for(const m of mobs){
   if(!m.alive||s.swept.has(m))continue;
   const dx=m.x-from.x,dy=m.y-monsterHitHeight(m)*.5-from.y;
   const offset=Math.atan2(Math.sin(Math.atan2(dy,dx)-prev),Math.cos(Math.atan2(dy,dx)-prev));
   const radius=Math.atan2(monsterHitHalfWidth(m,monsterHitHeight(m))+9,Math.hypot(dx,dy));
   const delta=s.beam.angle-prev;
   if(Math.hypot(dx,dy)<=reach&&offset>=Math.min(0,delta)-radius&&offset<=Math.max(0,delta)+radius){
    s.swept.add(m);damageMob(m,'airship',Math.sign(dx)||s.dir,s.power*mechanicPercent('airshipLaser',s.rank)/100,0,false);
   }
  }
 }
 if(exit>=1)airship=null;
}
function drawAirship(){
 const s=airship;
 if(!s)return;
 const im=portraitLayer('airship','mechanic');
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(s.dir,1);ctx.imageSmoothingEnabled=false;
 if(im.naturalWidth)ctx.drawImage(im,-airshipWidth/2,-airshipWidth/2,airshipWidth,airshipWidth);
 for(const [x,y] of [[-.21,-.30],[.17,-.36]]){
  const span=54*Math.cos(s.age*36);
  ctx.fillStyle='#ffe5a8';ctx.fillRect(x*airshipWidth-span,y*airshipWidth,span*2,2);
 }
 ctx.restore();ctx.save();
 ctx.imageSmoothingEnabled=false;
 function sprite(id,x,y,angle,w,h,anchor=.5){
  const img=portraitLayer('airship-'+id,'mechanic');
  if(!img.naturalWidth)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(img,-anchor*w,-h/2,w,h);ctx.restore();
 }
 for(const t of s.traces){
  const u=(s.age-t.at)/.14,dx=t.x-t.from.x,dy=t.y-t.from.y;
  const size=Math.min(86,Math.hypot(dx,dy)*.5);
  sprite('bullet',t.from.x+dx*u,t.from.y+dy*u,Math.atan2(dy,dx),size,78,.85);
  if(u<.45){
   ctx.fillStyle='#fff5ae';ctx.beginPath();ctx.arc(t.from.x,t.from.y,8*(1-u/.45),0,Math.PI*2);ctx.fill();
  }
 }
 for(const b of s.shells){
  const u=b.age/.46,dx=b.x-b.from.x,dy=b.y-b.from.y;
  const x=b.from.x+dx*u,y=b.from.y+dy*u-60*Math.sin(u*Math.PI);
  const size=42+12*u;
  sprite('orb',x,y,Math.atan2(-dx,dy-60*Math.PI*Math.cos(u*Math.PI))*.45,size,size);
 }
 if(s.beam&&s.age<airshipArrival+s.duration+airshipSweep){
  const from=airshipMount(s,[.17,.13]),u=(s.age-airshipArrival-s.duration)/airshipSweep;
  const pulse=1+.09*Math.sin(54*s.age);
  const thickness=(.48+.52*Math.min(1,u*8,(1-u)*8))*pulse;
  // Align the star at 14% of the image with the hull emitter.
  sprite('laser',from.x,from.y,s.beam.angle,W*.95/.86,235*thickness,.14);
 }
 ctx.restore();
}
