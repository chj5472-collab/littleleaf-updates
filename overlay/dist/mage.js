'use strict';

function mageAppearanceImage(view,weapon=p.equipment?.weapon){
 if(typeof Image==='undefined')return null;
 if(isYokai())return yokaiAppearanceImage(view);
 if(isDruid())return druidAppearanceImage(view);
 const appearance=Object.hasOwn(JOB_ITEMS.mage,weapon)?weapon:'unequipped';
 const gender=custom.gender==='female'?'female':'male';
 if(isScholar())return portraitLayer(gender+'-'+view,'scholar');
 if(isElementalMaster()&&appearance==='distanceStaff'){
  return portraitLayer(gender+'-'+view,'elemental-master');
 }
 if(appearance==='orb'&&view==='magicBolt')view='forwardCast';
 return portraitLayer(gender+'-'+appearance+'-'+view,'mage');
}

const orbIdleStarts=[0,.14,.22,.29,.36,.43,.52,.67];
const orbIdleDuration=.94;
const distanceIdleStarts=[0,.12,.20,.265,.33,.395,.50,.76];
const spellbookIdleStarts=[0,.18,.44,.76,1.04,1.18,1.36,1.66];
const spellbookIdleDuration=2.1;
const staffIdleDuration=2.15;
const staffIdleStarts=[0,.22,.48,.78,1.47,1.78];

// Gem centers in each 432px cell of the overhead staff sheet, measured from the top left.
const raisedStaffGem={
 male:[[267,191],[273,209],[293,119],[320,49],[266,190]],
 female:[[265,181],[268,205],[291,105],[317,45],[267,181]]
};
function raisedStaffFrame(pose){
 const starts=[0,pose.impactAt*.33,pose.impactAt*.7,pose.impactAt,pose.duration*.78];
 return starts.findLastIndex(start=>start<=pose.elapsed);
}
function raisedStaffHeight(){return custom.gender==='female'?351:364;}

const distanceMeteorGem={
 male:[[323,205],[412,178],[472,301],[421,457],[425,460],[355,221]],
 female:[[318,182],[414,162],[468,290],[421,447],[424,446],[357,206]]
};
function distanceMeteorHeight(){return custom.gender==='female'?342:336;}
function distanceMeteorFrame(pose){
 const starts=[0,.20,.37,.45,.59,.78];
 return starts.findLastIndex(start=>start*pose.duration<=pose.elapsed);
}

// Outer book corners in the five grounded 512px cells, in animation order.
const bookMeteorTips={
 male:[[419,163],[434,203],[432,246],[423,289],[393,387]],
 female:[[419,160],[434,201],[432,243],[423,286],[392,384]]
};
function bookMeteorHeight(){return custom.gender==='female'?382:392;}
function bookMeteorFrame(pose){return Math.min(4,Math.floor(5*pose.elapsed/pose.duration));}

function drawMageMotion(g,x,y,scale,walk,pose){
 const armed=!!p.equipment?.weapon;
 let motion=pose?.kind,frame=0;
 const boltCast=hasBasicBolt(p.equipment?.weapon);
 if(motion==='fireball'&&boltCast)motion='magicBolt';
 if(motion==='meteor'&&p.equipment?.weapon==='staff')motion='frostNova';
 if(motion==='elementalVortex'&&isElementalMaster()){
  frame=elementalVortexFrame(pose);
 }else if(motion==='earthBarrage'&&isElementalMaster()){
  frame=earthBarrageFrame(pose);
 }else if(motion==='lightningJudgment'&&isElementalMaster()){
  frame=lightningJudgmentFrame(pose);
 }else if(elementalCasts.includes(motion)&&isElementalMaster()){
  frame=Math.min(5,Math.floor(6*pose.elapsed/pose.duration));
 }else if(motion==='meteor'&&p.equipment?.weapon==='distanceStaff'){
  frame=distanceMeteorFrame(pose);
 }else if(motion==='meteor'&&p.equipment?.weapon==='spellbook'){
  frame=bookMeteorFrame(pose);
 }else if(motion==='frostNova'&&p.equipment?.weapon==='distanceStaff'){
  frame=Math.min(5,Math.floor(6*pose.elapsed/pose.duration));
 }else if(motion==='frostNova'&&p.equipment?.weapon==='staff'){
  frame=raisedStaffFrame(pose);
 }else if(['basic','magicBolt','frostNova','meteor'].includes(motion)&&p.equipment?.weapon==='orb'){
  frame=orbCastFrame(pose);
 }else if((motion==='frostNova'&&p.equipment?.weapon==='spellbook')||(motion==='magicBolt'&&boltCast)||((!armed||boltCast)&&motion==='basic')||motion==='punch'||motion==='rock'){
  frame=Math.min(3,Math.floor(4*pose.elapsed/pose.duration));
 }else if(!pose&&(p.vy||adventurerLandingTime)){
  motion='jump';
  frame=adventurerLandingTime?3:p.vy < -540?0:p.vy < -260?1:2;
 }else if(!pose&&walk){
  motion='walk';
  frame=Math.floor(walk)%(armed?4:8);
 }else if(!pose&&idleWeapon===p.equipment?.weapon&&['staff','distanceStaff','spellbook','orb'].includes(idleWeapon)&&weaponIdleTime>=idleStillDuration){
  motion='idle';
  const starts=idleWeapon==='orb'?orbIdleStarts:idleWeapon==='spellbook'?spellbookIdleStarts:idleWeapon==='distanceStaff'?distanceIdleStarts:staffIdleStarts;
  frame=starts.findLastIndex(start=>start<=weaponIdleTime-idleStillDuration);
 }else return false;
 const elemental=isElementalMaster()&&p.equipment?.weapon==='distanceStaff';
 if(elemental){
  if(motion==='basic')frame=prismPoseFrame(pose.elapsed);
  if(motion==='walk')frame=Math.floor(walk)%6;
  if(motion==='jump')frame=adventurerLandingTime?5:p.vy < -540?0:p.vy < -260?1:p.vy<0?2:p.vy<260?3:4;
  if(motion==='rock'||motion==='punch')frame=Math.min(5,Math.floor(6*pose.elapsed/pose.duration));
 }
 const sheet=mageAppearanceImage(motion);
 if(!sheet?.complete||!sheet.naturalWidth)return false;
 const cell=sheet.naturalHeight;
 const female=custom.gender==='female';
 const bodyHeight=p.equipment?.weapon==='staff'?(female?192:204):armed?210:motion==='walk'?280:motion==='basic'?(female?424:384):(female?196:202);
 let referenceHeight=motion==='frostNova'?raisedStaffHeight():bodyHeight;
 if(p.equipment?.weapon==='distanceStaff'){
  if(motion==='basic')referenceHeight=distanceBasicHeight(female);
  if(motion==='meteor')referenceHeight=distanceMeteorHeight();
  if(motion==='frostNova')referenceHeight=312;
  if(motion==='magicBolt')referenceHeight=distanceCastHeight;
  if(motion==='idle')referenceHeight=303;
  if(motion==='walk')referenceHeight=400;
  if(motion==='jump')referenceHeight=220;
  if(motion==='rock'||motion==='punch')referenceHeight=285;
 }
 if(p.equipment?.weapon==='spellbook'&&(motion==='walk'||motion==='jump'))referenceHeight=female?262:275;
 if(p.equipment?.weapon==='spellbook'&&(motion==='rock'||motion==='punch'))referenceHeight=female?283:296;
 if(p.equipment?.weapon==='spellbook'&&motion==='frostNova')referenceHeight=female?408:410;
 if(p.equipment?.weapon==='spellbook'&&motion==='meteor')referenceHeight=bookMeteorHeight();
 if(p.equipment?.weapon==='orb'&&motion==='frostNova')referenceHeight=female?344:352;
 if(p.equipment?.weapon==='orb'&&motion==='magicBolt')referenceHeight=orbCastHeight(female);
 if(p.equipment?.weapon==='orb'&&motion==='meteor')referenceHeight=orbMeteorHeight();
 if(p.equipment?.weapon==='orb'&&motion==='idle')referenceHeight=female?346:370;
 if(p.equipment?.weapon==='orb'&&motion==='basic')referenceHeight=orbBasicHeight(female);
 if(p.equipment?.weapon==='spellbook'&&motion==='idle')referenceHeight=276;
 if(p.equipment?.weapon==='spellbook'&&motion==='basic')referenceHeight=female?408:411;
 if(p.equipment?.weapon==='spellbook'&&motion==='magicBolt')referenceHeight=female?410:411;
 const anchoredElemental=motion==='earthBarrage'||motion==='lightningJudgment'||motion==='elementalVortex';
 const elementalHeight=anchoredElemental?(female?245:247):205;
 const unit=124*scale/(.85*(elemental?elementalHeight:referenceHeight));
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 const anchorX=motion==='elementalVortex'?160:anchoredElemental?136:cell/2;
 g.drawImage(sheet,frame*cell,0,cell,cell,-anchorX*unit,-(cell-8)*unit,cell*unit,cell*unit);
 if(pose?.staffBolt&&motion==='basic')drawStaffCast(g,frame,female,scale);
 g.restore();
 return true;
}

const scholarFrames={walk:6,jump:6,idle:12,basic:6,punch:6,rock:6,magicBolt:4,frostNova:4,meteor:5};
function drawScholarMotion(g,x,y,scale,walk,pose){
 if(drawScholarSkillPose(g,x,y,scale,pose))return true;
 let motion=pose?.kind,frame;
 if(motion==='fireball')motion='magicBolt';
 if(pose&&scholarFrames[motion])frame=Math.floor(scholarFrames[motion]*pose.elapsed/pose.duration);
 else if(p.vy||adventurerLandingTime){
  motion='jump';
  frame=adventurerLandingTime?5:p.vy < -540?0:p.vy < -260?1:p.vy<0?2:p.vy<260?3:4;
 }else if(walk){motion='walk';frame=Math.floor(Math.abs(walk))%6;}
 else if(weaponIdleTime>=idleStillDuration){motion='idle';frame=Math.floor((weaponIdleTime-idleStillDuration)*5);}
 else return false;
 const sheet=mageAppearanceImage(motion);
 if(!sheet?.complete||!sheet.naturalWidth)return false;
 frame=Math.min(scholarFrames[motion]-1,Math.max(0,frame));
 const unit=124*scale/(132*.85);
 g.save();g.translate(x,y);g.scale(pose?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(sheet,frame*256,0,256,256,-128*unit,-248*unit,256*unit,256*unit);
 g.restore();return true;
}
function drawFieldMage(g,x,y,scale,walk,pose){
 if(isYokai()){drawFieldYokai(g,x,y,scale,walk,pose);return;}
 if(isDruid()&&drawFieldDruid(g,x,y,scale,walk,pose))return;
 if(isScholar()&&drawScholarMotion(g,x,y,scale,walk,pose))return;
 if(!isScholar()&&drawMageMotion(g,x,y,scale,walk,pose))return;
 const image=mageAppearanceImage('side');
 if(!image?.complete||!image.naturalWidth)return;
 const height=124*scale/.85;
 const width=height*image.naturalWidth/image.naturalHeight;
 const step=walk?Math.abs(Math.sin(walk))*2:0;
 g.save();
 g.translate(x,y-step);
 g.scale(pose?.dir??p.dir,1);
 if(pose)g.rotate(Math.sin(Math.PI*pose.elapsed/pose.duration)*.055);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,-width/2,-height,width,height);
 if(isElementalMaster()&&p.equipment?.weapon==='distanceStaff'&&p.jobSkills?.elementBurst){
  const el=seasonCrownElements()[0];
  const rune=el?portraitLayer('fx-'+el,'elemental-master'):null;
  if(rune?.complete&&rune.naturalWidth)g.drawImage(rune,0,0,192,192,width*.20,-height*.97,height*.19,height*.19);
 }
 g.restore();
}


const staffGem={
 male:[[13,80],[12,80],[26,81],[14,80]],
 female:[[13,86],[12,85],[28,86],[15,85]]
};
// Pixel offsets from the planted boot to the crystal in each approved attack frame.
const distanceBasicGem={
 male:[[65,340],[76,339],[129,356],[90,341]],
 female:[[66,344],[76,343],[129,360],[90,344]]
};
function hasStaffBolt(weapon){return ['staff','distanceStaff','spellbook'].includes(weapon);}
function distanceBasicHeight(female){return female?355:375;}
function hasBasicBolt(weapon){return weapon==='orb'||hasStaffBolt(weapon);}
function orbBasicHeight(female){return female?320:328;}
const orbCenters={male:[[84,218],[100,217],[177,221],[167,248],[280,233],[228,231]],female:[[84,224],[100,225],[177,225],[167,252],[280,236],[228,237]]};
const elementalGem={
 cast:{male:[[20,171],[56,149],[88,146],[25,171]],female:[[21,172],[54,150],[85,147],[25,172]]},
 meteor:{male:[[24,181],[49,202],[94,136],[72,44],[57,27],[32,180]],female:[[25,179],[48,200],[94,136],[70,43],[58,26],[35,179]]}
};
function elementalGemOffset(motion,frame){
 return elementalGem[motion][custom.gender==='female'?'female':'male'][frame].map(n=>n*124/205);
}
function basicCastGem(frame,female){
 if(isYokai())return yokaiBasicGem(frame,female);
 if(isElementalMaster()&&p.equipment.weapon==='distanceStaff')return elementalGemOffset('cast',frame);
 const gender=female?'female':'male';
 if(p.equipment.weapon==='orb')return orbCenters[gender][frame].map(v=>v*124/orbBasicHeight(female));
 if(p.equipment.weapon==='spellbook'){
  // Forward page edge, measured from the attack sheet's ground anchor.
  const edge=female?[[123,294],[121,302],[121,302],[124,295]]:[[119,278],[118,286],[117,286],[118,280]];
  const unit=124/(female?408:411);
  return edge[frame].map(offset=>offset*unit);
 }
 if(p.equipment.weapon!=='distanceStaff')return staffGem[gender][frame];
 const unit=124/distanceBasicHeight(female);
 const [x,height]=distanceBasicGem[gender][frame];
 return [x*unit,height*unit];
}
const staffRuneOffset=17;
function staffBoltArt(part,gold=false,blue=false,purple=false){return portraitLayer((purple?'orb-bolt-':blue?'book-bolt-':gold?'distance-bolt-':'staff-bolt-')+part,'mage');}
function drawStaffCast(g,frame,female,scale){
 const [x,height]=basicCastGem(frame,female);
 g.save();g.scale(scale/.85,scale/.85);g.translate(x,-height);
 const gold=p.equipment.weapon==='distanceStaff';
 const blue=p.equipment.weapon==='spellbook';
 const purple=p.equipment.weapon==='orb';
 const phase=purple?[0,0,1,1,2,3][frame]:frame;
 const glint=staffBoltArt('glint',gold,blue,purple),rune=staffBoltArt('rune',gold,blue,purple);
 const size=[15,23,28,12][phase];
 if(glint.complete&&glint.naturalWidth)g.drawImage(glint,-size/2,-size/2,size,size);
 if(phase&&rune.complete&&rune.naturalWidth){
  g.globalAlpha*=phase===3?.35:phase===1?.78:1;
  g.drawImage(rune,staffRuneOffset-8,-14,16,28);
 }
 g.restore();
}
function drawStaffBoltFrame(part,frame,x,y,size,angle=0,gold=false,blue=false,purple=false){
 if(typeof isYokai==="function"&&isYokai())size*=yokaiEffectScale;
 if(typeof Image==='undefined')return;
 const sheet=staffBoltArt(part,gold,blue,purple);
 if(!sheet.complete||!sheet.naturalWidth)return;
 const cell=sheet.naturalHeight;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sheet,frame*cell,0,cell,cell,-size/2,-size/2,size,size);
 ctx.restore();
}

let iceShield=null;

function launchMageShot(kind,dir,amount){
 const fire=kind==='fireball',range=fire?780:equippedWeapon()?.range??670;
 const target=mobs.filter(m=>m.alive&&(fire?(m.x-p.x)*dir>=0:(m.x-p.x)*dir>0)&&Math.abs(m.y-p.y)<170&&
  Math.hypot(m.x-p.x,m.y-p.y)<range).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
 const speed=fire?500:760;
 const shot={life:range/speed,arrowTarget:target,guidance:fire?2:2.8,speed};
 if(fire){
  const origin=boltCastOrigin(dir);
  Object.assign(shot,origin,{fieldOrigin:true});
  if(target){
   const dx=Math.max(1,(target.x-origin.x)*dir),dy=target.y-30-origin.y;
   const length=Math.hypot(dx,dy);
   shot.vx=dir*speed*dx/length;shot.vy=speed*dy/length;
  }
  fx('fireballRelease',origin.x,origin.y,dir,.15);
  leafSound.play('fireballLaunch');
 }else{
  shot.forwardOrigin=p.x;
  if(target)shot.x=p.x+dir*Math.min(40,Math.abs(target.x-p.x)*.5);
 }
 if(kind==='bolt'&&p.equipment.weapon==='broom'){
  const x=p.x+dir*37*fieldArtScale.player,y=p.y-84*fieldArtScale.player;
  const aim=mobs.filter(m=>m.alive&&(m.x-p.x)*dir>=0)
   .map(m=>({m,distance:Math.hypot(m.x-x,constellationPoint(m).y-y)}))
   .filter(entry=>entry.distance<=range).sort((a,b)=>a.distance-b.distance)[0]?.m;
  shoot(kind,dir,amount,{fieldOrigin:true,scholarStar:true,starAim:aim,x,y,life:range/speed,speed,guidance:0});
  if(fairy)fairyVolley(fairy,fairyTargets(fairy,720*fairyScale));
  launchTailStars(amount);leafSound.play('scholarStar');
  return;
 }
 if(kind==='bolt'&&hasBasicBolt(p.equipment.weapon)){
  const purple=p.equipment.weapon==='orb';
  const [x,height]=basicCastGem(purple?4:2,custom.gender==='female');
  Object.assign(shot,{staffBolt:true,purple,gold:p.equipment.weapon==='distanceStaff',blue:p.equipment.weapon==='spellbook',fieldOrigin:true,x:p.x+dir*(x+staffRuneOffset)*fieldArtScale.player,y:p.y-height*fieldArtScale.player});
  if(target){
   const dx=Math.max(8,(target.x-shot.x)*dir),dy=target.y-30-shot.y;
   const distance=Math.hypot(dx,dy);
   shot.vx=dir*speed*dx/distance;shot.vy=speed*dy/distance;
  }
  leafSound.play('staffBoltLaunch');
 }
 shoot(kind,dir,amount,shot);
}

function tickBurn(m,dt){
 if(!m.burn||!m.alive)return;
 m.burn.time-=dt;
 while(m.burn?.ticks>0&&m.burn.time<=m.burn.ticks-1&&m.alive){
  m.burn.ticks--;
  if(m.burn.fireball)leafSound.play('fireballEmber');
  damageMob(m,'burn',0,m.burn.amount);
 }
 if(m.burn?.ticks===0||!m.alive)m.burn=null;
}

function summonIceShield(rank){
 const duration=5+rank;
 const capacity=18+rank*12+basicPower()*.35;
 iceShield={time:duration,duration,capacity,rank};
 leafSound.play('iceFreeze');
}

function breakIceShield(){
 if(!iceShield)return;
 const {rank}=iceShield;
 iceShield=null;
 areaHit('frostNova',p.x,p.y,210,basicPower()*(1+.2*rank),p.dir,.65);
 fx('iceShatter',p.x,p.y-65*fieldArtScale.player,p.dir,.50);
 leafSound.play('iceBurst');
}

function absorbIceDamage(damage){
 if(!iceShield)return damage;
 const absorbed=Math.min(iceShield.capacity,damage);
 iceShield.capacity-=absorbed;
 if(iceShield.capacity<=0)breakIceShield();
 return damage-absorbed;
}

function updateIceShield(dt){
 if(!iceShield)return;
 iceShield.time-=dt;
 if(iceShield.time<=0)breakIceShield();
}

const scholarEffectScale=1.5;
function drawMageSpellArt(asset,frame,x,y,size,angle=0){
 if(typeof isYokai==="function"&&isYokai())size*=yokaiEffectScale;
 if(isScholar())size*=scholarEffectScale;
 if(typeof Image==='undefined')return;
 const image=portraitLayer(asset,'mage');
 if(!image.complete||!image.naturalWidth)return;
 const cell=image.naturalHeight;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,frame*cell,0,cell,cell,-size/2,-size/2,size,size);
 ctx.restore();
}

function drawFireballBurn(m){
 if(m.alive&&m.burn?.fireball){
  const frame=Math.floor((3-m.burn.time)*10)%4;
  drawMageSpellArt('fireball-burn',frame,m.x,m.y-(m.king?70:25),m.king?95:45);
 }
}

const staffCastPortal={
 male:[[23,70],[30,73],[81,61]],female:[[23,74],[30,75],[83,65]]
};
const distanceCastHeight=390;
const distanceCastGem={
 male:[[73,358],[112,327],[204,306]],female:[[71,360],[114,328],[206,311]]
};
const orbCastCenters={"male": [[53, 145], [63, 182], [93, 190], [103, 191], [115, 191], [120, 192]], "female": [[50, 156], [62, 195], [92, 200], [102, 200], [113, 201], [120, 202]]};
function orbCastFrame(pose){return Math.min(5,Math.floor(6*pose.elapsed/pose.duration));}
function orbCastHeight(female){return female?316:318;}
function boltCastOrigin(dir,frame=p.equipment?.weapon==='orb'?4:2){
 if(isYokai())return yokaiCastOrigin(dir,frame);
 if(p.equipment?.weapon==='broom')return {x:p.x+dir*61*fieldArtScale.player,y:p.y-57*fieldArtScale.player};
 if(isDruid())return druidCastOrigin(dir,frame);
 if(p.equipment?.weapon==='orb'){
  const female=custom.gender==='female';
  const [forward,height]=orbCastCenters[female?'female':'male'][frame];
  const unit=124*fieldArtScale.player/orbCastHeight(female);
  return {x:p.x+dir*(forward*unit+14),y:p.y-height*unit};
 }
 if(p.equipment?.weapon==='spellbook'){
  // Forward page edge relative to the ground anchor of each casting pose.
  const female=custom.gender==='female';
  const edges=female?[[122,305],[187,297],[214,300]]:[[122,281],[189,271],[213,276]];
  const [forward,height]=edges[frame];
  const unit=124*fieldArtScale.player/(female?410:411);
  return {x:p.x+dir*(forward*unit+14),y:p.y-height*unit};
 }
 if(p.equipment?.weapon!=='distanceStaff')return magicBoltOrigin(dir,frame);
 if(isElementalMaster()){
  const [x,y]=elementalGemOffset('cast',frame);
  return {x:p.x+dir*x*fieldArtScale.player,y:p.y-y*fieldArtScale.player};
 }
 const [forward,height]=distanceCastGem[custom.gender==='female'?'female':'male'][frame];
 const unit=124*fieldArtScale.player/distanceCastHeight;
 return {x:p.x+dir*forward*unit,y:p.y-height*unit};
}
function magicBoltOrigin(dir,frame=2){
 const offsets={staff:staffCastPortal[custom.gender==='female'?'female':'male'][frame],distanceStaff:[39,99],spellbook:[49,67],orb:[43,72]};
 const [forward,height]=offsets[p.equipment?.weapon]??[40,62];
 return {x:p.x+dir*forward,y:p.y-height};
}

function drawElectric(x,y,seed,length=65){
 const points=[[0,0],[.27,-.16],[.42,.03],[.64,-.23],[.76,-.04],[1,-.25]];
 ctx.save();ctx.translate(x,y);ctx.rotate(seed);
 for(const [width,color] of [[8,'#7082dc'],[3,'#f5fcff']]){
  ctx.beginPath();
  points.forEach(([px,py],i)=>ctx[i?'lineTo':'moveTo'](px*length,py*length));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 ctx.restore();
}

function drawIceShield(){
 const elapsed=iceShield.duration-iceShield.time;
 const frame=Math.min(4,Math.floor(elapsed/.085));
 drawMageSpellArt('ice-shield-cast',frame,p.x,p.y-65,158);
}

const METEOR_RADIUS=410;
let meteorFires=[];

function meteorLandingY(x,fromY){
 return platforms.filter(platform=>x>=platform.x&&x<=platform.x+platform.w&&platform.y>=fromY-8)
  .reduce((floor,platform)=>Math.min(floor,platform.y),GROUND);
}

function landMeteor(event){
 areaHit('meteor',event.x,event.y,METEOR_RADIUS,event.amount,event.dir);
 const platform=platforms.find(b=>b.y===event.y&&event.x>=b.x&&event.x<=b.x+b.w);
 const left=Math.max(0,event.x-205,platform?.x??0);
 const right=Math.min(WORLD,event.x+205,platform?platform.x+platform.w:WORLD);
 meteorFires.push({left,right,x:event.x,dir:event.dir,y:event.y,time:3,amount:Math.max(1,event.amount*.025),inside:new Set()});
 leafSound.play('meteorImpact');
}

function updateMeteorFires(dt){
 for(const fire of meteorFires){
  if(fire.time<=0)continue;
  const inside=new Set();
  for(const m of mobs){
   if(!m.alive||m.x<fire.left||m.x>fire.right||Math.abs(m.y-fire.y)>28)continue;
   inside.add(m);
   if(!fire.inside.has(m)&&!m.burn)m.burn={time:3,ticks:3,amount:fire.amount};
  }
  fire.inside=inside;
  const previous=fire.time;
  fire.time-=dt;
  if(fire.time>0&&Math.floor((3-previous)/.58)<Math.floor((3-fire.time)/.58))leafSound.play('meteorCrackle');
 }
 meteorFires=meteorFires.filter(fire=>fire.time>0);
}

// Source rows have different heights. Impact and ground frames share a foot anchor.
const meteorArtRows={
 sigil:[0,282],flight:[284,278],impact:[565,257],ground:[892,219]
};
function drawMeteorArt(row,frame,x,y,width,height,dir=1,anchorX=.5,anchorY=1){
 if(typeof isYokai==="function"&&isYokai()){width*=yokaiEffectScale;height*=yokaiEffectScale;}
 if(typeof Image==='undefined')return;
 const sheet=portraitLayer('meteor-effects','mage');
 if(!sheet.complete||!sheet.naturalWidth)return;
 if(isScholar()){width*=scholarEffectScale;height*=scholarEffectScale;}
 const [top,h]=meteorArtRows[row];
 const left=Math.round(frame*sheet.naturalWidth/5);
 const right=Math.round((frame+1)*sheet.naturalWidth/5);
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sheet,left,top,right-left,h,-width*anchorX,-height*anchorY,width,height);
 ctx.restore();
}
const orbMeteorCenters={"male": [[32, 224], [33, 220], [57, 194], [69, 120], [61, 75], [53, 27]], "female": [[32, 226], [33, 221], [56, 195], [68, 122], [61, 77], [52, 28]]};
function orbMeteorHeight(){return custom.gender==='female'?198:202;}
function drawMeteorSigil(a){
 let origin;
 if(isYokai())origin=yokaiMeteorOrigin(a);
 else if(isDruid())origin=druidMeteorOrigin(a);
 else if(p.equipment?.weapon==='staff'){
  const gender=custom.gender==='female'?'female':'male';
  const [x,y]=raisedStaffGem[gender][raisedStaffFrame(a)];
  const unit=124/raisedStaffHeight();
  origin={x:p.x+a.dir*(x-216)*unit,y:p.y+(y-424)*unit};
 }else if(isElementalMaster()&&p.equipment?.weapon==='distanceStaff'){
  const [x,y]=elementalGemOffset('meteor',distanceMeteorFrame(a));
  origin={x:p.x+a.dir*x,y:p.y-y};
 }else if(p.equipment?.weapon==='distanceStaff'){
  const [x,y]=distanceMeteorGem[custom.gender==='female'?'female':'male'][distanceMeteorFrame(a)];
  const unit=124/distanceMeteorHeight();
  origin={x:p.x+a.dir*(x-256)*unit,y:p.y+(y-504)*unit};
 }else if(p.equipment?.weapon==='spellbook'){
  const [x,y]=bookMeteorTips[custom.gender==='female'?'female':'male'][bookMeteorFrame(a)];
  const unit=124/bookMeteorHeight();
  origin={x:p.x+a.dir*(x-256)*unit,y:p.y+(y-504)*unit};
 }else if(p.equipment?.weapon==='orb'){
  const [x,height]=orbMeteorCenters[custom.gender==='female'?'female':'male'][orbCastFrame(a)];
  const unit=124/orbMeteorHeight();
  origin={x:p.x+a.dir*x*unit,y:p.y-height*unit};
 }else origin=magicBoltOrigin(a.dir,0);
 drawMeteorArt('sigil',Math.min(4,Math.floor(5*a.elapsed/a.duration)),
  origin.x,origin.y,54,54,a.dir,.5,.5);
}
function drawMeteorFires(){
 for(const fire of meteorFires){
  const elapsed=3-fire.time;
  const impact=elapsed<.56;
  const frame=impact?Math.floor(elapsed/.56*5):Math.floor((elapsed-.56)*10)%5;
  ctx.save();
  ctx.beginPath();ctx.rect(fire.left,fire.y-260,fire.right-fire.left,270);ctx.clip();
  ctx.globalAlpha*=Math.min(1,fire.time*4);
  drawMeteorArt(impact?'impact':'ground',frame,fire.x,fire.y+4,410,impact?236:184,fire.dir);
  ctx.restore();
 }
}
function drawFallingMeteor(f,t){
 const descent=t*t,frame=Math.min(4,Math.floor(t*5));
 const x=f.x-f.dir*(1-descent)*350,y=f.y-(1-descent)*530;
 // Follow the leading tip as the rock grows across the approved flight frames.
 const noseX=[.59,.75,.86,.93,.96],noseY=[.52,.66,.78,.88,.96];
 drawMeteorArt('flight',frame,x,y,246,244,f.dir,noseX[frame],noseY[frame]);
}

// Seconds from button press. The beam is visible from .12 to .92.
const prismHitTimes=[.12,.48,.84];
function prismPoseFrame(elapsed){
 return [0,.06,.12,.32,.60,.92].findLastIndex(t=>elapsed>=t);
}
function startPrism(a){
 a.prism=true;
 a.hit=true;
 a.duration=1.02;
 a.prismTicks=0;
 a.prismRange=equippedWeapon().range;
 a.prismPower=damage('basic')/3;
 prepareSeasonCrownPrism(a);
 leafSound.play('staffBoltCharge');
}
function advancePrism(a){
 if(advanceSeasonCrownPrism(a))return;
 while(a.prismTicks<3&&a.elapsed>=prismHitTimes[a.prismTicks]){
  if(a.prismTicks===0){
   a.prismTarget=mobs.filter(m=>m.alive&&(m.x-p.x)*a.dir>0&&Math.abs(m.y-p.y)<170&&
    Math.hypot(m.x-p.x,m.y-p.y)<=a.prismRange).sort((l,r)=>Math.hypot(l.x-p.x,l.y-p.y)-Math.hypot(r.x-p.x,r.y-p.y))[0];
   leafSound.play('staffBoltLaunch');
  }
  a.prismTicks++;
  const m=a.prismTarget;
  if(m?.alive){
   const crowned=a.prismTicks===3&&a.crownElements?.length>0&&a.crownElements.length<4&&seasonCrownRank();
   const impactY=elementAimY(m);
   damageMob(m,'basic',a.dir,a.prismPower,0,false);
   if(crowned)refractSeasonCrown(a,m,impactY);
   leafSound.play('staffBoltImpact');
  }
 }
}
function drawPrism(a){
 if(a.crownOrbit)return;
 if(a.elapsed<.12||a.elapsed>=.92)return;
 const sheet=portraitLayer('prism-beam','elemental-master');
 if(!sheet.complete||!sheet.naturalWidth)return;
 const frame=prismPoseFrame(a.elapsed)-2;
 const gems=custom.gender==='female'?[[86,123],[84,116],[84,116]]:[[84,122],[83,114],[82,115]];
 const [dx,dy]=gems[frame],unit=124*fieldArtScale.player/205;
 const x=p.x+a.dir*dx*unit,y=p.y-dy*unit;
 const m=a.prismTarget;
 const endX=m?m.x:p.x+a.dir*a.prismRange,endY=m?m.y-monsterHitHeight(m)*.5:y;
 const dist=Math.hypot(endX-x,endY-y);
 if(dist<1)return;
 const row=a.elapsed<.21?0:a.elapsed<.48?1:a.elapsed<.57?2:a.elapsed<.84?3:a.elapsed<.90?4:5;
 const sy=row*70;
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(endY-y,endX-x));ctx.imageSmoothingEnabled=false;
 // Keep the emitter and impact at constant size even at point-blank range.
 const k=Math.min(.46,dist/130);
 const seam1=28*k,seam2=dist-55*k;
 ctx.drawImage(sheet,0,sy,56,70,-28*k,-35*k,56*k,70*k);
 ctx.drawImage(sheet,56,sy,583,70,seam1,-35*k,seam2-seam1,70*k);
 ctx.drawImage(sheet,639,sy,125,70,seam2,-35*k,125*k,70*k);
 ctx.restore();
}

const burstElements=['fire','earth','ice','volt'];
const elementNames=['불','땅','얼음','전기'];
const elementColors={fire:'#ff8b31',earth:'#c99149',ice:'#92f1ff',volt:'#ffeb62'};
function elementalTargets(x,y,radius,limit,filter=()=>true){
 const distance=m=>Math.hypot(m.x-x,m.y-y);
 return mobs.filter(m=>m.alive&&filter(m)&&distance(m)<=radius).sort((a,b)=>distance(a)-distance(b)).slice(0,limit);
}
function elementalArt(sheet,frame,x,y,w,h=w,angle=0){
 const image=portraitLayer('fx-'+sheet,'elemental-master');
 if(!image.complete||!image.naturalWidth)return;
 const cell=image.naturalHeight;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,cell*frame,0,cell,cell,-w/2,-h/2,w,h);ctx.restore();
}
function elementAimY(m){return m.y-monsterHitHeight(m)*.5;}
function queueElementFx(data,duration){
 jobFX.push({...data,elementFx:true,life:duration,max:duration});
}
function igniteElementTarget(m,amount){
 applyElementalStatus(m,'fire',amount);
}
function elementHit(m,element,a){
 if(!m?.alive)return;
 damageMob(m,a.sourceSkill||'elementBurst',a.dir,a.amount,0,false);
 applyElementalStatus(m,element,a.amount);
}
function elementFlight(element,origin,target,a,visited){
 const speed=element==='volt'?2100:element==='earth'?760:610;
 const duration=Math.max(.09,Math.hypot(target.x-origin.x,elementAimY(target)-origin.y)/speed);
 queueElementFx({phase:'flight',element,x:origin.x,y:origin.y,target,dir:a.dir,amount:a.amount,sourceSkill:a.sourceSkill||a.kind,visited},duration);
}
const elementBurstRangeScale=1.5;
function elementBurstRange(){return equippedWeapon().range*elementBurstRangeScale;}
function elementBurstTargetPresent(m,dir=p.dir){
 return glacierVisible(m)&&mobs.includes(m)&&(m.x-p.x)*dir>0&&Math.abs(m.y-p.y)<170*elementBurstRangeScale&&
  Math.hypot(m.x-p.x,m.y-p.y)<=elementBurstRange()&&activeElementalElements(m).length>0;
}
function selectElementBurstTargets(){
 return elementalTargets(p.x,p.y,elementBurstRange(),Infinity,m=>elementBurstTargetPresent(m));
}
// Flame Bloom: one 12-cell 400px animation, then eight independently steering shots.
const emberBloomRadius=255,emberSeekRadius=650,emberSeekSpeed=680,emberSeekCount=8;
function emberBloomBlastTargets(x,y){
 return mobs.filter(m=>{
  if(!m.alive)return false;
  const height=monsterHitHeight(m),half=monsterHitHalfWidth(m,height);
  const dx=Math.max(0,Math.abs(m.x-x)-half),dy=Math.max(0,m.y-height-y,y-m.y);
  return Math.hypot(dx,dy)<=emberBloomRadius;
 });
}
function emberSeekTargets(x,y){
 const distance=m=>Math.hypot(m.x-x,elementAimY(m)-y);
 return mobs.filter(m=>m.alive&&distance(m)<=emberSeekRadius).sort((a,b)=>distance(a)-distance(b));
}
function launchEmberSeekers(a){
 const targets=emberSeekTargets(a.x,a.y);
 for(let i=0;i<emberSeekCount;i++){
  const angle=-Math.PI/2+i*Math.PI*2/emberSeekCount,spread=22;
  queueElementFx({phase:'emberSeeking',x:a.x+Math.cos(angle)*spread,y:a.y+Math.sin(angle)*spread,
   originX:a.x,originY:a.y,angle,travel:0,target:targets.length?targets[i%targets.length]:null,
   amount:a.seekerAmount,dir:a.dir,index:i,trail:[],trailTime:0,hit:false},2.4);
 }
}
function advanceEmberSeeker(f,dt){
 if(f.hit||f.life<=0)return;
 const step=Math.min(dt,f.life);
 f.travel+=step;
 if(!f.target?.alive||!mobs.includes(f.target)){
  f.target=emberSeekTargets(f.originX,f.originY)[0]||null;
 }
 // Fan outward first; then turn continuously toward a living target, including vertically.
 let distance=Infinity;
 if(f.target&&f.travel>=.10){
  const dx=f.target.x-f.x,dy=elementAimY(f.target)-f.y;
  distance=Math.hypot(dx,dy);
  const desired=Math.atan2(dy,dx),turn=Math.atan2(Math.sin(desired-f.angle),Math.cos(desired-f.angle));
  const maxTurn=16*step;
  f.angle=distance<120?desired:f.angle+Math.max(-maxTurn,Math.min(maxTurn,turn));
 }
 f.trailTime+=step;
 if(f.trailTime>=.025){f.trailTime%=.025;f.trail.unshift({x:f.x,y:f.y,angle:f.angle});if(f.trail.length>5)f.trail.pop();}
 const oldX=f.x,oldY=f.y,speed=f.travel<.10?400:emberSeekSpeed;
 const travel=speed*step;
 const reach=f.target&&f.travel>=.10&&distance<=travel;
 f.x=reach?f.target.x:oldX+Math.cos(f.angle)*travel;
 f.y=reach?elementAimY(f.target):oldY+Math.sin(f.angle)*travel;
 if(f.target?.alive&&f.travel>=.10&&
    (reach||segmentCrossesMonster(f.target,oldX,oldY,f.x,f.y,12,12))){
  const m=f.target;f.hit=true;f.life=0;
  damageMob(m,'emberBloom',Math.cos(f.angle)>=0?1:-1,f.amount,0,false,f.index*10);
  if(m.alive)applyElementalStatus(m,'fire',f.amount);
  queueElementFx({phase:'emberImpact',x:f.x,y:f.y},.20);
  leafSound.play('elementSizzle');return;
 }
 // Even without a target, all eight fireballs visibly launch and fade out.
 if(!f.target&&f.travel>=.8)f.life=0;
}
function drawEmberBloomFrame(frame,x,y){
 const row=Math.floor(frame/4),col=frame%4,size=emberBloomRadius*2/.94;
 const im=portraitLayer('fx-ember-bloom-'+row,'elemental-master');
 if(!im?.complete||!im.naturalWidth)return;
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(im,col*400,0,400,400,x-size/2,y-size/2,size,size);ctx.restore();
}
function drawEmberSeeker(f){
 const frame=Math.floor(f.travel*16)%4;
 ctx.save();
 for(let i=f.trail.length-1;i>=0;i--){
  const q=f.trail[i];ctx.globalAlpha=.30*(1-i/5);
  drawMageSpellArt('fireball-flight',frame,q.x,q.y,42-i*4,q.angle);
 }
 ctx.restore();
 drawMageSpellArt('fireball-flight',frame,f.x,f.y,74,f.angle);
}
function startElementSkill(a,target){
 if(a.kind==='elementalVortex'){beginElementalVortex(a,p.jobSkills.elementalVortex);return;}
 if(a.kind==='lightningJudgment'){startLightningJudgment(a,target);return;}
 if(a.kind==='earthBarrage'){startEarthBarrage(a);return;}
 if(a.kind==='glacierRain'){
  a.duration=.95;a.impactAt=.49;leafSound.play('glacierWind');return;
 }
 a.duration=.86;a.impactAt=a.kind==='emberBloom'?.59:.45;
 a.x=p.x+a.dir*(a.kind==='emberBloom'?190:115);a.y=p.y-(a.kind==='emberBloom'?48:85);
 if(a.kind==='elementBurst'){
  a.burstTargets=Array.isArray(target)?target:[];
  leafSound.play('elementMark');
 }else leafSound.play('bloomKindle');
}
function releaseElementSkill(a,rank){
 if(a.kind==='elementalVortex')return;
 if(a.kind==='lightningJudgment'){releaseLightningJudgment(a,rank);return;}
 if(a.kind==='earthBarrage'){releaseEarthBarrage(a,rank);return;}
 if(a.kind==='glacierRain'){releaseGlacierRain(a,rank);return;}
 const power=basicPower();
 a.amount=power*(a.kind==='emberBloom'?elementalPercent('emberBloom',rank):elementBurstPercent)/100;
 if(a.kind==='emberBloom'){
  // The visible blast and its circular hitbox share the same center.
  const targets=emberBloomBlastTargets(a.x,a.y);
  queueElementFx({phase:'emberExplosion',x:a.x,y:a.y},.72);
  leafSound.play('bloomVolley');leafSound.play('element-fire');
  for(const m of targets){
   damageMob(m,'emberBloom',a.dir,a.amount,0,false);
   if(m.alive)applyElementalStatus(m,'fire',a.amount);
  }
  a.seekerAmount=power*elementalPercent('emberSeeker',rank)/100;
  launchEmberSeekers(a);
  return;
 }
 // Snapshot each monster's own live ailments before any damage or death cleanup.
 const victims=(a.burstTargets||[]).filter(m=>elementBurstTargetPresent(m,a.dir))
  .map(m=>({m,elements:activeElementalElements(m),x:m.x,y:elementAimY(m),ground:m.y}));
 const sounded=new Set();let charged=false;
 for(const {m,elements,x,y,ground} of victims)for(let i=0;i<elements.length;i++){
  const el=elements[i];
  queueElementFx({phase:'burst',element:el,target:m,x:x+(i-(elements.length-1)/2)*18*elementBurstRangeScale,y:el==='ice'?ground-18:y},.5);
  damageMob(m,'elementBurst',a.dir,a.amount,0,false,i*16);
  if(!sounded.has(el)){leafSound.play('element-'+el);sounded.add(el);}
  if(chargeSeasonCrown(el))charged=true;
 }
 if(charged)save();
}
function glacierVisible(m){
 return m.alive&&m.x>=cam&&m.x<=cam+W&&m.y>=0&&elementAimY(m)<=H;
}
function releaseGlacierRain(a,rank){
 const targets=elementalTargets(p.x,p.y,Infinity,10,glacierVisible);
 const cast={targets:new Set(targets)};
 const amount=basicPower()*elementalPercent('glacierRain',rank)/100;
 for(let i=0;i<36;i++){
  const target=targets.length?targets[i%targets.length]:null;
  const x=target?.x??cam+W*((i*.61803398875+.07)%1);
  const y=target?.y??GROUND;
  const delay=i*.043,fall=.42+.09*(i%3);
  queueElementFx({phase:'glacierFall',x,y,delay,fall,target,cast,hitSet:new Set(),amount,dir:a.dir,size:61+(i%4)*14},delay+fall);
 }
}
function glacierFallPosition(f,age){
 const u=Math.max(0,Math.min(1,(age-f.delay)/f.fall)),above=(1-u)*(f.y+f.size);
 return {x:f.x-above*.76,y:f.y-above-f.size*.32,u};
}
function advanceElementFx(f,dt){
 if(f.phase==='emberSeeking'){advanceEmberSeeker(f,dt);return;}
 if(advanceSeasonCrownFx(f,dt))return;
 if(advanceLightningJudgmentFx(f,dt))return;
 if(advanceEarthBarrageFx(f,dt))return;
 if(f.phase==='glacierFall'){
  // Play the falling cue at the delayed launch, not during the earlier casting pose.
  if(!f.fallSoundPlayed&&f.max-f.life+dt>=f.delay){
   f.fallSoundPlayed=true;leafSound.play('glacierFall');
  }
  if(f.target&&glacierVisible(f.target)){f.x=f.target.x;f.y=f.target.y;}
  const age=f.max-f.life,nextAge=age+dt;
  if(nextAge>=f.delay){
   const from=f.previousPosition||glacierFallPosition(f,age),to=glacierFallPosition(f,nextAge);
   for(const m of f.cast.targets)if(glacierVisible(m)&&mobs.includes(m)&&!f.hitSet.has(m)&&
    segmentCrossesMonster(m,from.x,from.y,to.x,to.y,f.size*.20,f.size*.23)){
    f.hitSet.add(m);
    damageMob(m,'glacierRain',f.dir,f.amount,0,false);
    applyElementalStatus(m,'ice',f.amount);
   }
   f.previousPosition=to;
  }
  if(f.life<=dt){
   queueElementFx({phase:'glacierBreak',x:f.x,y:f.y,size:f.size},.31);
   leafSound.play('glacierBreak');
  }
  return;
 }
 if(f.phase==='shard'){
  const t=1-f.life/f.max,u=Math.min(1,t+dt/f.max);
  for(const m of mobs)if(m.alive&&!f.seen.has(m)&&segmentCrossesMonster(m,f.x+f.dx*t,f.y+f.dy*t,f.x+f.dx*u,f.y+f.dy*u,8,8)){
   f.seen.add(m);elementHit(m,'ice',f);
  }
 }
 if(f.phase!=='flight'||f.life>dt||!f.target.alive)return;
 const m=f.target,x=m.x,y=elementAimY(m);elementHit(m,f.element,f);
 queueElementFx({phase:'impact',element:f.element,x,y},.20);
 if(f.element==='fire')leafSound.play('elementSizzle');
 if(f.element==='volt'&&f.visited.size<8){
  const next=elementalTargets(x,m.y,255,1,n=>!f.visited.has(n))[0];
  if(next){f.visited.add(next);elementFlight('volt',{x,y},next,f,f.visited);leafSound.play('elementArc');}
 }
}
function drawElementCast(a){
 if(a.kind==='earthBarrage'||a.kind==='lightningJudgment'||a.kind==='elementalVortex')return;
 if(a.hit)return;
 const t=Math.min(.999,a.elapsed/a.impactAt);
 if(a.kind==='emberBloom'){drawEmberBloomFrame(Math.min(5,Math.floor(t*6)),a.x,a.y);return;}
 for(const m of a.burstTargets||[])if(elementBurstTargetPresent(m,a.dir)){
  const elements=activeElementalElements(m);
  for(let i=0;i<elements.length;i++)elementalArt(elements[i],0,m.x+(i-(elements.length-1)/2)*34*elementBurstRangeScale,elementAimY(m),(42+t*18)*elementBurstRangeScale);
 }
}
function drawEmberExplosion(f,t){
 drawEmberBloomFrame(6+Math.min(5,Math.floor(t*6)),f.x,f.y);
}
function drawElementFx(f,t){
 if(f.phase==='emberExplosion')return drawEmberExplosion(f,t);
 if(f.phase==='emberSeeking')return drawEmberSeeker(f);
 if(f.phase==='emberImpact')return drawMageSpellArt('fireball-impact',Math.min(3,Math.floor(t*4)),f.x,f.y,88);
 if(drawSeasonCrownFx(f,t))return;
 if(drawLightningJudgmentFx(f,t))return;
 if(drawEarthBarrageFx(f,t))return;
 if(f.phase==='glacierFall'){
  if(f.max*t<f.delay)return;
  const {x,y,u}=glacierFallPosition(f,f.max*t);
  elementalArt('glacier',Math.min(3,Math.floor(u*4)),x,y,f.size);
  return;
 }
 if(f.phase==='glacierBreak'){
  elementalArt('glacier',4+Math.min(3,Math.floor(t*4)),f.x,f.y-f.size*.42,f.size*1.35);return;
 }
 if(f.phase==='crownRay'){
  ctx.save();ctx.globalAlpha=1-t;ctx.strokeStyle=elementColors[f.element];
  ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.endX,f.endY);ctx.stroke();
  ctx.lineWidth=1.5;ctx.strokeStyle='#fff9de';ctx.stroke();ctx.restore();return;
 }
 if(f.phase==='bloom')return elementalArt('bloom',4,f.x,f.y,140-24*t);
 if(f.phase==='burst')return elementalArt(f.element,Math.min(3,1+Math.floor(t*3)),f.x,f.y,(90+t*(f.element==='ice'?300:56))*elementBurstRangeScale);
 if(f.phase==='impact')return elementalArt(f.element==='fire'?'bloom':f.element,f.element==='fire'?6:1,f.x,f.y,38+18*t);
 if(f.phase==='shard'){
  const x=f.x+f.dx*t,y=f.y+f.dy*t;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(f.dy,f.dx));ctx.fillStyle='#66c8ff';
  ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-9,-5);ctx.lineTo(-14,1);ctx.lineTo(-7,5);ctx.fill();ctx.fillStyle='#e0fbff';ctx.fillRect(-6,-2,12,2);ctx.restore();return;
 }
 const tx=f.target.x,ty=elementAimY(f.target),dx=tx-f.x,dy=ty-f.y;
 if(f.element==='volt'){
  ctx.save();ctx.strokeStyle='#ad69ef';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(f.x,f.y);
  for(let i=1;i<=8;i++)ctx.lineTo(f.x+dx*i/8,f.y+dy*i/8+(i===8?0:Math.sin(i*7+Math.floor(t*5))*10));
  ctx.stroke();ctx.strokeStyle='#fff4a0';ctx.lineWidth=2;ctx.stroke();ctx.restore();return;
 }
 const arc=f.element==='fire'?34:0,x=f.x+t*dx,y=f.y+t*dy-arc*Math.sin(t*Math.PI);
 const angle=Math.atan2(dy-arc*Math.PI*Math.cos(t*Math.PI),dx);
 if(f.element==='fire')return elementalArt('bloom',5,x,y,57,38,angle);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(portraitLayer('stone-chip','elemental-master'),-18,-10,36,20);ctx.restore();
}

let scholarFlight=false, scholarInput=null, constellationTrails=[];
function resetScholarFlight(){
 scholarFlight=false;fairy=null;fairyPortals=[];starWhales=[];constellationTrails=[];chalkLines=[];giantStars=[];giantShots=[];spellBursts=[];tailFollowers=[];tailShots=[];tailHits=[];
}
function withScholarInput(source,perform){
 scholarInput=source;
 try{return perform();}finally{scholarInput=null;}
}
function constellationPoint(m){return {x:m.x,y:m.y-monsterHitHeight(m)*.5};}
function markConstellation(a){
 const limit=Math.min(scholarTargetCap(),3+Math.floor((a.elapsed+.00001)/.4));
 const distance=m=>{const q=constellationPoint(m);return Math.hypot(q.x-p.x,q.y-p.y+52);};
 const available=mobs.filter(m=>m.alive&&distance(m)<=620).sort((m,n)=>distance(m)-distance(n));
 const kept=a.targets.filter(m=>available.includes(m));
 const added=available.filter(m=>!kept.includes(m)).slice(0,limit-kept.length);
 a.targets=kept.concat(added);
 if(added.length)leafSound.play('scholarMark');
}
function releaseConstellation(a){
 if(!a||a.kind!=='constellation'||a.released)return;
 markConstellation(a);a.released=true;a.elapsed=0;a.duration=.50;
 constellationTrails.push({age:0,hit:false,points:a.targets.map(m=>({...constellationPoint(m),m})),amount:basicPower()*scholarPercent('constellation')/100,dir:a.dir});
 leafSound.play('scholarLink');
}
function releaseScholarInput(source){
 if(action?.kind==='skyBomb'&&action.source===source&&!action.released)releaseSkyBomb(action);
 if(action?.kind==='chargeShot'&&action.source===source&&!action.released)releaseChargeShot(action);
 if(action?.kind==='constellation'&&action.source===source)releaseConstellation(action);
}
function startScholarSkill(id){
 const def=JOB_SKILLS[id];
 if(id==='lastWish'){
  action={kind:id,dir:p.dir,elapsed:0,duration:7.5,hit:true,cutin:true,wait:0,pulses:0,power:basicPower(),x:p.x+200*p.dir,y:p.y-70};
  playUltimateCutin(action,'assets/scholar/'+(custom.gender==='female'?'female':'male')+'-wish.mp4');
 }else if(id==='starWhale'){
  action={kind:id,dir:p.dir,elapsed:0,duration:1.35,hit:true};
  const x=Math.max(32,Math.min(WORLD-32,p.x+280*p.dir));
  startStarWhale(x,meteorLandingY(x,p.y),p.dir,1);
 }else if(id==='scholarFairy'){
  action={kind:id,dir:p.dir,elapsed:0,duration:.72,hit:true};
  summonScholarFairy();
 }else if(id==='meteorChalk'){
  if(!scholarFlight){scholarFlight=true;p.vy=0;p.y=Math.max(55,p.y-14);leafSound.play('scholarLift');}
  action={kind:id,dir:p.dir,elapsed:0,duration:3,hit:true};
  chalkLines.push({points:[chalkTip(0)],age:0,pulse:0,next:0,hits:new Set(),power:basicPower()});
  leafSound.play('chalkWrite');
 }else if(id==='giantStar'){
  action={kind:id,dir:p.dir,elapsed:0,duration:.76,hit:true};
  leafSound.play('giantWindup');
 }else if(id==='broomFlight'){
  scholarFlight=!scholarFlight;p.vy=0;
  if(scholarFlight)p.y=Math.max(55,p.y-14);
  leafSound.play(scholarFlight?'scholarLift':'scholarLand');
 }else{
  const a={kind:id,dir:p.dir,elapsed:0,duration:4,hit:true,targets:[],source:scholarInput};
  markConstellation(a);
  if(!a.targets.length){msg('주변에 별자리로 이을 몬스터가 없어요.');return false;}
  action=a;if(a.source===null)releaseConstellation(a);
 }
 p.mp-=def.mp;jobCooldowns[id]=def.cd;return true;
}
function tickConstellation(dt){
 tickStarWhales(dt);tickFairy(dt);tickScholarSpells(dt);tickTailStars(dt);
 for(const t of constellationTrails){
  t.age+=dt;
  if(!t.hit&&t.age>=.18){
   t.hit=true;leafSound.play('scholarBurst');
   if(!t.owner||t.owner===fairy)gatherTailStars(t.points.filter(q=>q.m.alive),t.owner?.stock??tailFollowers);
   for(const q of t.points)if(q.m.alive)damageMob(q.m,'constellation',t.dir,t.amount,0,false);
  }
 }
 constellationTrails=constellationTrails.filter(t=>t.age<1.36);
}
function drawScholarSkillPose(g,x,y,scale,pose){
 if(pose?.kind==='lastWish'||pose?.kind==='starWhale'||pose?.kind==='meteorChalk'||pose?.kind==='giantStar'||pose?.kind==='scholarFairy'){
  const chalk=pose.kind==='meteorChalk',sheet=mageAppearanceImage(pose.kind==='lastWish'?(scholarFlight?'wish-flight':'wish-ground'):pose.kind==='starWhale'?(scholarFlight?'whale-flight':'whale-ground'):pose.kind==='scholarFairy'?(scholarFlight?'fairy-flight':'fairy-ground'):chalk?'broom-chalk':scholarFlight?'giant-flight':'giant-ground');
  if(sheet?.complete&&sheet.naturalWidth){
   const frame=chalk?Math.floor(pose.elapsed*9)%8:pose.kind==='lastWish'?Math.min(11,Math.floor(pose.elapsed*4.45)):pose.kind==='starWhale'?Math.min(9,Math.floor(pose.elapsed/pose.duration*10)):Math.min(7,Math.floor(pose.elapsed/pose.duration*8)),u=124*scale/(132*.85);
   g.save();g.translate(x,y);g.scale(chalk?p.dir:pose.dir,1);g.imageSmoothingEnabled=false;
   g.drawImage(sheet,frame*256,0,256,256,-128*u,-248*u,256*u,256*u);g.restore();return true;
  }
 }
 const cast=pose?.kind==='constellation';
 if(!cast&&!scholarFlight)return false;
 const sheet=mageAppearanceImage('skills');
 if(!sheet?.complete||!sheet.naturalWidth)return false;
 const ridingShot=scholarFlight&&pose?.kind==='basic';
 const row=ridingShot?5:cast?(scholarFlight?5:4):p.vy<0?1:p.vy>0?2:p.vx?3:0;
 const frame=ridingShot?Math.min(5,Math.floor(6*pose.elapsed/pose.duration)):cast?(pose.released?Math.min(5,3+Math.floor(pose.elapsed*6)):Math.min(2,Math.floor(pose.elapsed*8))):Math.floor(time*8)%4;
 const u=124*scale/(132*.85);
 g.save();g.translate(x,y);g.scale(pose?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(sheet,frame*256,row*256,256,256,-128*u,-248*u,256*u,256*u);g.restore();return true;
}
function drawConstellation(){
 if(action?.kind==='lastWish'&&!action.cutin)drawLastWish(action);
 drawStarWhales();drawScholarSpells();drawTailStars();drawFairy();
 if(!constellationTrails.length&&action?.kind!=='constellation')return;
 const sheet=portraitLayer('constellation-fx','scholar');
 function stamp(row,frame,q,size){
  size*=scholarEffectScale*(q.scale||1);
  if(sheet?.complete&&sheet.naturalWidth)ctx.drawImage(sheet,128*frame,128*row,128,128,q.x-size/2,q.y-size/2,size,size);
 }
 ctx.save();
 if(action?.kind==='constellation'&&!action.released){
  for(const m of action.targets)stamp(0,Math.floor(time*8)%4,constellationPoint(m),74);
 }
 for(const t of constellationTrails){
  ctx.save();ctx.globalAlpha=Math.min(1,(1.36-t.age)*2);
  const progress=Math.min(1,t.age/.18)*Math.max(0,t.points.length-1);
  ctx.beginPath();
  t.points.forEach((q,i)=>{
   if(!i){ctx.moveTo(q.x,q.y);return;}
   const prev=t.points[i-1],k=Math.max(0,Math.min(1,progress-i+1));
   if(k)ctx.lineTo(prev.x+(q.x-prev.x)*k,prev.y+(q.y-prev.y)*k);
  });
  ctx.strokeStyle='#292651';ctx.lineWidth=6*scholarEffectScale*(t.scale||1);ctx.stroke();ctx.strokeStyle='#ffe5a0';ctx.lineWidth=2*scholarEffectScale*(t.scale||1);ctx.stroke();
  for(const q of t.points){
   const burst=t.age>=.18&&t.age<.5;
   stamp(burst?2:t.age<.18?0:3,Math.min(3,Math.floor((burst?t.age-.18:t.age)*12)),q,burst?104:76);
  }
  ctx.restore();
 }
 ctx.restore();
}

let tailFollowers=[],tailShots=[],tailHits=[];
function gatherTailStars(points,stock=tailFollowers){
 const cap=isScholar()?p.jobSkills?.tailStar||0:0;
 const gain=Math.min(cap-stock.length,points.length-1);
 for(let i=0;i<gain;i++){
  const slot=stock.length;
  stock.push({x:points[i+1].x,y:points[i+1].y,age:0,slot,phase:slot*2.4+Math.random()*.5});
 }
 if(gain>0)leafSound.play('tailGather');
}
function tailCandidates(){
 return mobs.filter(m=>m.alive&&Math.hypot(m.x-p.x,constellationPoint(m).y-p.y+50)<=720);
}
function launchTailStars(amount){
 if(!isScholar()||!tailFollowers.length)return;
 const available=tailCandidates();
 const boss=available.find(m=>m.king);
 const candidates=boss?[boss]:available.map(m=>({m,key:Math.random()}))
  .sort((a,b)=>a.key-b.key).map(entry=>entry.m);
 if(!candidates.length)return;
 tailFollowers.forEach((s,i)=>tailShots.push({...s,target:candidates[i%candidates.length],age:-.045*i,angle:-Math.PI/2,amount:amount*scholarPercent('tailStar')/100}));
 tailFollowers=[];leafSound.play('tailLaunch');
}
function tickTailStars(dt){
 const mastery=JOB_SKILLS.tailStar.max;
 if(tailFollowers.length===mastery&&p.jobSkills?.tailStar===mastery)launchTailStars(damage('basic'));
 for(const s of tailFollowers){
  s.age+=dt;
  const x=p.x-p.dir*(34+27*Math.sin(time*(1.35+s.slot*.12)+s.phase));
  const y=p.y-70+26*Math.sin(time*(1.7+s.slot*.09)+s.phase*1.31);
  const follow=1-Math.exp(-dt*(5.5+s.slot*.5));
  s.x+=(x-s.x)*follow;s.y+=(y-s.y)*follow;
 }
 for(const s of tailShots){
  s.age+=dt;if(s.age<0)continue;
  if(!s.target.alive){
   const pool=s.fairyShot?giantTargets(s.x,s.y,.7):tailCandidates();
   if(!pool.length){s.done=true;continue;}
   s.target=pool.find(m=>m.king)||pool[Math.floor(Math.random()*pool.length)];
  }
  const q=constellationPoint(s.target),dx=q.x-s.x,dy=q.y-s.y,dist=Math.hypot(dx,dy);
  const step=(480+Math.min(1,s.age)*420)*dt;
  if(dist<=step+9){
   s.done=true;tailHits.push({...q,age:0,scale:s.scale});
   damageMob(s.target,'tailStar',Math.sign(dx)||p.dir,s.amount,0,false);leafSound.play('tailHit');continue;
  }
  const angle=Math.atan2(dy,dx)-Math.cos(s.phase)*.65*Math.exp(-s.age*4);
  s.angle=angle;s.x+=Math.cos(angle)*step;s.y+=Math.sin(angle)*step;
 }
 tailShots=tailShots.filter(s=>!s.done&&s.age<3);
 for(const h of tailHits)h.age+=dt;
 tailHits=tailHits.filter(h=>h.age<.32);
}
function drawTailStars(){
 if(!tailFollowers.length&&!tailShots.length&&!tailHits.length)return;
 const im=portraitLayer('tailstar','scholar');if(!im?.complete||!im.naturalWidth)return;
 function stamp(s,row,frame,size,angle=0){
  size*=scholarEffectScale*(s.scale||1);
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(angle);
  ctx.drawImage(im,frame*96,row*96,96,96,-size/2,-size/2,size,size);ctx.restore();
 }
 for(const s of tailFollowers)stamp(s,s.age<.32?0:1,s.age<.32?Math.floor(s.age/.08):Math.floor(time*6+s.phase)%4,19);
 for(const s of tailShots)stamp(s,s.age<0?1:2,Math.min(3,Math.max(0,Math.floor(s.age*14))),s.age<0?19:34,s.age<0?0:s.angle);
 for(const h of tailHits)stamp(h,3,Math.min(3,Math.floor(h.age/.08)),36);
}

const chalkTips={"male": [[65, 216], [64, 213], [63, 210], [64, 212], [64, 215], [66, 219], [69, 222], [67, 220]], "female": [[67, 219], [66, 215], [64, 212], [65, 213], [66, 218], [68, 221], [69, 224], [68, 221]]};
let chalkLines=[],giantStars=[],giantShots=[],spellBursts=[];
function chalkTip(age){
 const pair=(chalkTips[custom.gender]||chalkTips.male)[Math.floor(age*9)%8],u=124/132*fieldArtScale.player;
 return {x:p.x+(pair[0]-128)*u*p.dir,y:p.y+(pair[1]-248)*u};
}
function throwGiantStar(dir){
 const x=p.x+dir*48,y=p.y-65;
 giantStars.push({x,y,originY:y,dir,age:0,volley:0,power:basicPower(),contacts:new Map()});
 leafSound.play('giantThrow');
}
function satelliteAt(s,i){
 const phase=s.age*4+i*2*Math.PI/3;
 return {x:s.x+84*(s.scale||1)*Math.cos(phase),y:s.y+56*(s.scale||1)*Math.sin(phase),scale:s.scale};
}
function giantTargets(x,y,scale=1){
 const nearby=mobs.filter(m=>m.alive&&Math.hypot(m.x-x,constellationPoint(m).y-y)<=720*scale);
 const boss=nearby.find(m=>m.king);
 return boss?[boss]:nearby;
}
function tickChalk(line,dt){
 line.age+=dt;
 if(line.age<=3+dt&&(line.owner?line.owner===fairy&&fairy.line===line:action?.kind==='meteorChalk')){
  const point=line.owner?{x:line.owner.x,y:line.owner.y}:chalkTip(Math.min(3,line.age)),last=line.points.at(-1);
  if(Math.hypot(point.x-last.x,point.y-last.y)>=14)line.points.push({...point,scale:line.scale});
 }
 const pulse=Math.min(10,Math.floor(line.age-3+.000001));
 if(pulse<1)return;
 if(pulse>line.pulse){line.pulse=pulse;line.next=0;line.hits.clear();leafSound.play('chalkChain');}
 const progress=Math.min(1,(line.age-3-pulse+.000001)/.39);
 const end=Math.min(line.points.length,1+Math.floor(progress*(line.points.length-1)));
 while(line.next<end){
  const q=line.points[line.next++];spellBursts.push({...q,age:0,kind:'chalk',scale:line.scale});
  for(const m of mobs)if(m.alive&&!line.hits.has(m)&&segmentCrossesMonster(m,q.x,q.y,q.x,q.y,26*(line.scale||1),26*(line.scale||1))){
   line.hits.add(m);damageMob(m,'meteorChalk',Math.sign(m.x-p.x)||p.dir,line.power*scholarPercent('meteorChalk')/100,0,false);
  }
 }
}
function tickScholarSpells(dt){
 for(const line of chalkLines)tickChalk(line,dt);
 chalkLines=chalkLines.filter(line=>line.age<13.4);
 for(const s of giantStars){
  const oldX=s.x,oldY=s.y;s.age+=dt;s.x+=s.dir*135*dt;s.y=s.originY-58*(s.scale||1)*Math.sin(s.age*1.75);
  let impact=false;
  for(const m of mobs)if(m.alive&&s.age+.000001>=(s.contacts.get(m)||0)&&segmentCrossesMonster(m,oldX,oldY,s.x,s.y,66*(s.scale||1),60*(s.scale||1))){
   damageMob(m,'giantStar',s.dir,s.power*scholarPercent('giantStar')/100,0,false);s.contacts.set(m,s.age+.2);
   spellBursts.push({...constellationPoint(m),age:0,kind:'contact',scale:s.scale});impact=true;
  }
  if(impact)leafSound.play('giantContact');
  const volley=Math.floor((s.age+.000001)*2);
  if(volley>s.volley){
   s.volley=volley;const pool=giantTargets(s.x,s.y,s.scale);
   if(pool.length){
    for(let i=0;i<3;i++)giantShots.push({...satelliteAt(s,i),scale:s.scale,target:pool[(volley+i)%pool.length],age:0,angle:s.dir<0?Math.PI:0,power:s.power*scholarPercent('giantMeteor')/100});
    leafSound.play('giantVolley');
   }
  }
 }
 giantStars=giantStars.filter(s=>s.x>=0&&s.x<=WORLD&&(s.limit==null||(s.x-s.startX)*s.dir<=s.limit));
 let hit=false;
 for(const shot of giantShots){
  shot.age+=dt;
  if(!shot.target.alive||!mobs.includes(shot.target)){shot.target=giantTargets(shot.x,shot.y,shot.scale)[0];if(!shot.target){shot.done=true;continue;}}
  const q=constellationPoint(shot.target),dx=q.x-shot.x,dy=q.y-shot.y,dist=Math.hypot(dx,dy);
  shot.angle=Math.atan2(dy,dx);
  if(dist<=820*dt+7){
   shot.done=true;damageMob(shot.target,'giantMeteor',Math.sign(dx)||p.dir,shot.power,0,false);
   spellBursts.push({...q,age:0,kind:'meteor',scale:shot.scale});hit=true;
  }else{shot.x+=820*dt*dx/dist;shot.y+=820*dt*dy/dist;}
 }
 if(hit)leafSound.play('giantHit');
 giantShots=giantShots.filter(s=>!s.done&&s.age<3);
 for(const burst of spellBursts)burst.age+=dt;
 spellBursts=spellBursts.filter(b=>b.age<.22);
}
function drawScholarSpells(){
 if(!chalkLines.length&&!giantStars.length&&!giantShots.length&&!spellBursts.length&&action?.kind!=='giantStar')return;
 function stamp(chalk,row,frame,q,size,angle=0){
  const im=portraitLayer(chalk?'meteor-chalk-fx':'giant-fx','scholar'),cell=chalk?96:128;
  if(!im?.complete||!im.naturalWidth)return;
  size*=q.scale||1;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(angle);ctx.drawImage(im,frame*cell,row*cell,cell,cell,-size/2,-size/2,size,size);ctx.restore();
 }
 const frame=Math.floor(time*9)%4;
 for(const line of chalkLines){
  ctx.save();ctx.globalAlpha=Math.min(1,(13.4-line.age)*4);ctx.beginPath();
  line.points.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));
  ctx.lineWidth=5*(line.scale||1);ctx.strokeStyle='#7353ad';ctx.stroke();ctx.lineWidth=2*(line.scale||1);ctx.strokeStyle='#d1c2ff';ctx.stroke();
  line.points.forEach((q,i)=>{if(i%3===0)stamp(true,1,(i+frame)%4,q,25);});
  if(line.age<3)stamp(true,0,frame,line.points.at(-1),33);ctx.restore();
 }
 if(action?.kind==='giantStar'&&!action.thrown)stamp(false,0,frame,{x:p.x+action.dir*38,y:p.y-68},24+action.elapsed*210);
 for(const s of giantStars){
  stamp(false,0,Math.floor(s.age*8)%4,s,162);
  for(let i=0;i<3;i++)stamp(false,1,frame,satelliteAt(s,i),39,s.age*4+i*2*Math.PI/3+Math.PI/2);
 }
 for(const q of giantShots)stamp(false,1,frame,q,48,q.angle);
 for(const b of spellBursts)stamp(b.kind==='chalk',2,Math.min(3,Math.floor(b.age/.055)),b,b.kind==='chalk'?64:b.kind==='contact'?60:38);
}

let fairy=null,fairyPortals=[];
const fairyScale=.7;
function summonScholarFairy(){
 const x=p.x+p.dir*38,y=p.y-85;
 fairy={x,y,dir:p.dir,homeX:x,homeY:y,age:0,nextCast:3,nextWings:1.2,stock:[],castUntil:0,warpUntil:.32,pending:false,line:null};
 fairyPortals.push({x,y,age:0,row:0});leafSound.play('fairySummon');
}
function fairyTargets(f,radius){
 return mobs.filter(m=>m.alive&&Math.hypot(m.x-f.x,constellationPoint(m).y-f.y)<=radius)
  .sort((a,b)=>Number(!!b.king)-Number(!!a.king)||Math.hypot(a.x-f.x,constellationPoint(a).y-f.y)-Math.hypot(b.x-f.x,constellationPoint(b).y-f.y));
}
function moveFairy(f,x,y,dt){
 const dx=x-f.x,dy=y-f.y,d=Math.hypot(dx,dy);
 if(d<1)return;
 const step=Math.min(1,260*dt/d);f.x+=dx*step;f.y+=dy*step;
 if(Math.abs(dx)>2)f.dir=Math.sign(dx);
}
function fairyVolley(f,pool){
 if(!f.stock.length||!pool.length)return;
 const boss=pool.find(m=>m.king);
 const targets=boss?[boss]:pool.map(m=>({m,key:Math.random()})).sort((a,b)=>a.key-b.key).map(e=>e.m);
 f.stock.forEach((s,i)=>tailShots.push({...s,target:targets[i%targets.length],age:-i*.045,angle:0,amount:damage('basic')*scholarPercent('tailStar')/100*fairyScale,scale:fairyScale,fairyShot:true}));
 f.stock=[];leafSound.play('tailLaunch');
}
function rollFairySpell(f){
 const spells=['constellation','meteorChalk','giantStar','starWhale'].filter(id=>p.jobSkills[id]>0);
 if(!spells.length)return;
 const id=spells[Math.floor(Math.random()*spells.length)];
 if(id==='meteorChalk'){f.pending=true;return;}
 const targets=fairyTargets(f,(id==='constellation'?620:id==='starWhale'?540:WORLD)*fairyScale);
 if(!targets.length||!spendFairyMana(id))return;
 const target=targets[0];f.dir=Math.sign(target.x-f.x)||f.dir;f.castUntil=f.age+.48;
 if(id==='starWhale'){
  startStarWhale(target.x,target.y,f.dir,fairyScale);
 }else if(id==='constellation'){
  const points=targets.slice(0,scholarTargetCap()).map(m=>({...constellationPoint(m),m,scale:fairyScale}));
  constellationTrails.push({owner:f,scale:fairyScale,age:0,hit:false,points,amount:basicPower()*scholarPercent('constellation')/100*fairyScale,dir:f.dir});
  leafSound.play('scholarLink');
 }else{
  const x=f.x,y=f.y;
  giantStars.push({x,y,startX:x,originY:y,limit:(f.dir>0?WORLD-x:x)*fairyScale,dir:f.dir,scale:fairyScale,age:0,volley:0,power:basicPower()*fairyScale,contacts:new Map()});
  leafSound.play('giantThrow');
 }
}
function tickFairy(dt){
 for(const e of fairyPortals)e.age+=dt;
 fairyPortals=fairyPortals.filter(e=>e.age<.42);
 const f=fairy;if(!f)return;
 f.age+=dt;

 if(Math.hypot(f.x-p.x,f.y-p.y+70)>750){
  fairyPortals.push({x:f.x,y:f.y,age:0,row:1});f.x=p.x+p.dir*34;f.y=p.y-78;f.homeX=f.x;f.homeY=f.y;f.line=null;
  fairyPortals.push({x:f.x,y:f.y,age:0,row:1});f.warpUntil=f.age+.4;leafSound.play('fairyWarp');
 }
 const enemies=fairyTargets(f,850),target=enemies[0];
 if(f.line&&f.line.age+1e-6>=3)f.line=null;
 if(!f.line&&f.age+.000001>=f.nextCast){
  f.nextCast+=3;
  if(target){f.pending=false;rollFairySpell(f);}
 }
 if(f.line){
  const a=f.line.age;moveFairy(f,f.line.cx+f.line.dir*(a-.8)*72,f.line.cy+18*Math.sin(a*5),dt);
 }else if(target){
  const q=constellationPoint(target);
  if(f.pending){
   moveFairy(f,q.x,q.y,dt);
   const pad=26*fairyScale;
   if(segmentCrossesMonster(target,f.x,f.y,f.x,f.y,pad,pad)){
    f.pending=false;if(!spendFairyMana('meteorChalk'))return;f.castUntil=f.age+.4;
    f.line={owner:f,cx:q.x,cy:q.y,dir:f.dir,scale:fairyScale,points:[{x:f.x,y:f.y,scale:fairyScale}],age:0,pulse:0,next:0,hits:new Set(),power:basicPower()*fairyScale};
    chalkLines.push(f.line);leafSound.play('chalkWrite');
   }
  }else moveFairy(f,q.x-65+40*Math.sin(f.age*1.4),q.y-42+24*Math.cos(f.age*1.15),dt);
 }else moveFairy(f,f.homeX+74*Math.sin(f.age*.8),f.homeY+27*Math.cos(f.age*1.3),dt);
 if(f.age>=f.nextWings){leafSound.play('fairyWings');f.nextWings=f.age+2.6;}
 for(const s of f.stock){
  s.age+=dt;const follow=1-Math.exp(-dt*6);
  s.x+=(f.x-18*f.dir+16*Math.sin(f.age*1.5+s.phase)-s.x)*follow;
  s.y+=(f.y-7+12*Math.cos(f.age*1.9+s.phase)-s.y)*follow;
 }
 if(f.stock.length===5&&p.jobSkills.tailStar===5)fairyVolley(f,fairyTargets(f,720*fairyScale));

}
function drawFairy(){
 const f=fairy;
 if(!f&&!fairyPortals.length)return;
 function tile(name,cell,row,col,x,y,size,dir=1){
  const im=portraitLayer(name,'scholar');if(!im?.complete||!im.naturalWidth)return;
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,col*cell,row*cell,cell,cell,-size/2,-size/2,size,size);ctx.restore();
 }
 for(const e of fairyPortals)tile('summon-and-warp',64,e.row,Math.min(7,Math.floor(e.age*20)),e.x,e.y,52);
 if(!f)return;
 const row=f.age<f.warpUntil?3:f.age<f.castUntil?2:f.pending||f.line||fairyTargets(f,850).length?1:0;
 const frame=row===3?Math.min(3,Math.max(0,3-Math.floor((f.warpUntil-f.age)*10))):Math.floor(f.age*10)%4;
 tile('fairy',96,row,frame,f.x,f.y,62,f.dir);
 for(const s of f.stock)tile('tailstar',96,s.age<.32?0:1,Math.floor((s.age+s.phase)*7)%4,s.x,s.y,19*scholarEffectScale*fairyScale);
}

function dismissScholarFairy(){
 fairyPortals.push({x:fairy.x,y:fairy.y,age:0,row:0});fairy=null;
 leafSound.play('fairyDismiss');
}
function spendFairyMana(id){
 const cost=JOB_SKILLS[id].mp*scholarPercent('scholarFairy')/100;
 if(p.mp+1e-9<cost)return false;
 p.mp=Math.max(0,p.mp-cost);return true;
}

let starWhales=[];
function startStarWhale(x,y,dir,scale){
 starWhales.push({x,y,dir,scale,age:0,landed:false,hits:0,power:basicPower()*scholarPercent('starWhale')/100*scale});
 leafSound.play('whaleSurface');
}
function tickStarWhales(dt){
 for(const w of starWhales){
  w.age+=dt;
  while(w.hits<3&&w.age+1e-8>=2.8+w.hits*.12){
   if(!w.landed)leafSound.play('whaleSplash');
   w.landed=true;w.hits++;
   for(const m of mobs)if(m.alive&&segmentCrossesMonster(m,w.x,w.y,w.x,w.y,240*w.scale,95*w.scale)){
    damageMob(m,'starWhale',w.dir,w.power,0,false);
   }
  }
 }
 starWhales=starWhales.filter(w=>w.age<4.4);
}
function drawStarWhales(){
 if(!starWhales.length)return;
 const im=portraitLayer('star-whale-fx','scholar');if(!im?.complete||!im.naturalWidth)return;
 for(const w of starWhales){
  ctx.save();ctx.translate(w.x,w.y);ctx.scale(w.dir*w.scale,w.scale);ctx.imageSmoothingEnabled=false;
  const t=w.age;
  function tile(row,col,x,y,size,height=size){
   ctx.drawImage(im,col*320,row*320,320,320,x-size/2,y-height/2,size,height);
  }
  ctx.save();ctx.globalAlpha*=Math.min(1,(4.4-t)/.55);
  tile(1,Math.min(3,Math.floor(t*5)),-35,0,480*Math.min(1,.12+t/.65),300);ctx.restore();
  if(t>=.55&&t<2.8){
   const u=(t-.55)/2.25,stage=u<.30?0:u<.48?1:u<.64?2:3;
   ctx.save();ctx.beginPath();ctx.rect(-500,-550,1000,550);ctx.clip();
   tile(0,stage,-228+228*u,116-314*Math.sin(Math.PI*u),300);ctx.restore();
  }
  if(w.landed){
   const a=t-2.8,stage=a<.11?0:a<.38?1:a<.76?2:3;
   ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,(1.38-a)/.48));
   const size=stage<2?235+200*Math.min(a,.38):385+58*a;
   tile(2,stage,0,-size*[.43,.42,.25,.15][stage],size);ctx.restore();
  }
  ctx.restore();
 }
}
function tickLastWish(a){
 const nearby=mobs.filter(m=>m.alive&&Math.hypot(m.x-p.x,constellationPoint(m).y-p.y+64)<880);
 if(!a.touched){
  const target=nearby.find(m=>m.king)||nearby.reduce((best,m)=>!best||m.hp>best.hp?m:best,null);
  if(target){a.wishBase=target.y;a.x=target.x;a.y=target.y-monsterHitHeight(target);}
 }
 while(a.pulses<6&&a.elapsed>=2.3+a.pulses*.5){
  a.pulses++;leafSound.play('wishRain');
  for(const m of nearby)if(m.alive)damageMob(m,'lastWish',a.dir,a.power*3,0,false);
 }
 if(a.elapsed>=5.5&&!a.touched){a.touched=true;leafSound.play('wishTouch');}
 if(a.elapsed>=5.98&&!a.dawn){
  a.dawn=true;leafSound.play('wishDawn');
  for(const m of mobs)if(m.alive&&segmentCrossesMonster(m,a.x,a.y,a.x,a.y,350,205))damageMob(m,'lastWish',a.dir,a.power*18,0,false);
 }
}
function drawLastWish(a){
 const t=a.elapsed;
 function stamp(asset,i,x,y,w,h=w){
  const im=portraitLayer(asset,'scholar');if(!im?.complete||!im.naturalWidth)return;
  const c=im.naturalWidth/4;ctx.drawImage(im,i%4*c,Math.floor(i/4)*c,c,c,x-w/2,y-h/2,w,h);
 }
 function stampGrid(asset,i,cols,rows,x,y,w,h=w){
  const im=portraitLayer(asset,'scholar');if(!im?.complete||!im.naturalWidth)return;
  const cw=im.naturalWidth/cols,ch=im.naturalHeight/rows,frame=Math.max(0,Math.min(cols*rows-1,Math.floor(i)));
  // Anchor the meteor core and shock ring independently of atlas padding.
  const blast=asset==='wish-explosion-v2';
  const mx=blast?cw/2:[172,188,199,222,230,240,254,264,266,266,263,257][frame];
  const my=blast?[127,128,151,163,163,161][Math.floor(frame/6)]:[145,165,179,197,198,205,208,215,213,216,222,222][frame];
  ctx.drawImage(im,frame%cols*cw,Math.floor(frame/cols)*ch,cw,ch,x-w*mx/cw,y-h*my/ch,w,h);
 }
 ctx.save();ctx.fillStyle='rgba(8,8,29,'+(.64*Math.min(1,t/.6,Math.max(0,(7.5-t)/1.5)))+')';ctx.fillRect(cam,0,W,H);
 const hand=p.x+36*a.dir,hy=p.y-87;
 if(t<2.1)stamp('fairy',8+Math.floor(t*7)%4,hand+a.dir*(20+45*Math.max(0,1-t)),hy-18,45);
 for(let i=0;i<84;i++){
  const age=t-(2.3+2.35*Math.pow(i/83,.64)),life=.5+(i%7)*.07;
  if(age<0||age>life)continue;
  const u=age/life,x=cam+(i*353)%(W+280)-250+u*230,y=H*(u*1.2-.18);
  if(x<cam-130||x>cam+W+130||y< -130)continue;
  stampGrid('wish-meteors-v2',Math.min(11,Math.floor(u*12)),4,3,x,y,55+(i%3)*36);
 }
 if(t>=.35&&t<5.98){
  const u=Math.max(0,Math.min(1,(t-1.65)/3.85));
  stampGrid('wish-meteors-v2',Math.min(11,Math.floor(u*12)),4,3,hand+(a.x-hand)*u,hy+(a.y-hy)*u-200*Math.sin(Math.PI*u),60+160*u);
 }
 if(t>=5.98){
  const u=Math.min(1,(t-5.98)/1.5);ctx.globalAlpha*=Math.min(1,(1-u)*5);
  stampGrid('wish-explosion-v2',Math.min(35,Math.floor(u*36)),6,6,a.x,a.wishBase??(a.y+70),650);
 }
 ctx.restore();
}
