'use strict';

function mageAppearanceImage(view,weapon=p.equipment?.weapon){
 if(typeof Image==='undefined')return null;
 const appearance=Object.hasOwn(JOB_ITEMS.mage,weapon)?weapon:'unequipped';
 const gender=custom.gender==='female'?'female':'male';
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
 if(motion==='meteor'&&p.equipment?.weapon==='distanceStaff'){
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
 const unit=124*scale/(.85*(elemental?205:referenceHeight));
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(sheet,frame*cell,0,cell,cell,-cell*unit/2,-(cell-8)*unit,cell*unit,cell*unit);
 if(pose?.staffBolt&&motion==='basic')drawStaffCast(g,frame,female,scale);
 g.restore();
 return true;
}

function drawFieldMage(g,x,y,scale,walk,pose){
 if(drawMageMotion(g,x,y,scale,walk,pose))return;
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

function drawMageSpellArt(asset,frame,x,y,size,angle=0){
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
 if(typeof Image==='undefined')return;
 const sheet=portraitLayer('meteor-effects','mage');
 if(!sheet.complete||!sheet.naturalWidth)return;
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
 if(p.equipment?.weapon==='staff'){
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
 leafSound.play('staffBoltCharge');
}
function advancePrism(a){
 while(a.prismTicks<3&&a.elapsed>=prismHitTimes[a.prismTicks]){
  if(a.prismTicks===0){
   a.prismTarget=mobs.filter(m=>m.alive&&(m.x-p.x)*a.dir>0&&Math.abs(m.y-p.y)<170&&
    Math.hypot(m.x-p.x,m.y-p.y)<=a.prismRange).sort((l,r)=>Math.hypot(l.x-p.x,l.y-p.y)-Math.hypot(r.x-p.x,r.y-p.y))[0];
   leafSound.play('staffBoltLaunch');
  }
  a.prismTicks++;
  const m=a.prismTarget;
  if(m?.alive){
   damageMob(m,'basic',a.dir,a.prismPower,0,false);
   leafSound.play('staffBoltImpact');
  }
 }
}
function drawPrism(a){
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
