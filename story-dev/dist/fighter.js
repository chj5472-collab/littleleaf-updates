'use strict';

const FIGHTER_TIMINGS={
 fistChain:{duration:.64,impactAt:.09},
 galeKick:{duration:.59,impactAt:.16,motion:true},
 flashStep:{duration:.34,impactAt:.18,motion:true},
 skybreaker:{duration:.72,impactAt:.59,motion:true}
};

function prepareFighterMotion(attack){
 const {kind,dir}=attack;
 const target=kind==='flashStep'?mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<=280&&Math.hypot(m.x-p.x,m.y-p.y)<=720)
  .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]:null;
 const direction=target?(Math.sign(target.x-p.x)||dir):dir;
 const distance=kind==='galeKick'?144:kind==='skybreaker'?155:135;
 const x=Math.max(35,Math.min(WORLD-35,target?target.x-direction*46:p.x+direction*distance));
 const y=target?target.y:kind==='flashStep'?p.y:meteorLandingY(x,p.y);
 attack.dir=direction;
 attack.motion={x:p.x,y:p.y,toX:x,toY:y,target};
}

function moveFighterAttack(attack){
 if(!attack.motion||kingFight?.sticky)return;
 const {x,y,toX,toY}=attack.motion;
 const travel=attack.kind==='flashStep'?.18:attack.kind==='skybreaker'?.59:.54;
 const start=attack.kind==='flashStep'?.075:attack.kind==='skybreaker'?.095:0;
 if(start>0&&attack.elapsed>=start&&!attack.motion.launched){
  attack.motion.launched=true;
  leafSound.play(attack.kind==='flashStep'?'flashStepWind':'skybreakerWind');
  if(attack.kind==='flashStep')fx('fighterDashDust',x,y,attack.dir,.30);
  else fx('fighterJumpSand',x,y,attack.dir,.34);
 }
 const t=Math.max(0,Math.min(1,(attack.elapsed-start)/(travel-start)));
 const arc=attack.kind==='skybreaker'?148:attack.kind==='galeKick'?62:0;
 p.x=x+(toX-x)*(1-(1-t)**2);
 p.y=y+(toY-y)*t-Math.sin(t*Math.PI)*arc;
 p.vy=0;

}

function fighterTargets(dir,range,height,count){
 return mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<=height&&Math.abs(m.x-p.x)<=range&&(m.x-p.x)*dir>=-32)
  .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)).slice(0,count);
}

function applyFighterSkill(attack,rank,power){
 const {kind,dir}=attack;
 if(kind==='fistChain'){
  const targets=fighterTargets(dir,165,80,1);
  for(let i=0;i<5;i++)jobEvents.push({kind:'fighterHit',skill:kind,delay:i*.105,attack,targets,dir,amount:power*(.29+.07*rank),index:i});
 }else if(kind==='galeKick'){
  const origin=attack.motion?.x??p.x;
  const targets=mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<=120&&
   (m.x-origin)*dir>=-25&&(m.x-p.x)*dir<=190)
   .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)).slice(0,3);
  for(let i=0;i<2;i++)jobEvents.push({kind:'fighterHit',skill:kind,delay:i*.23,targets,dir,amount:power*(.76+.16*rank),index:i});
 }else if(kind==='flashStep'){
  const target=attack.motion?.target;
  if(target?.alive&&Math.abs(target.x-p.x)<130&&Math.abs(target.y-p.y)<95){
   fx('fighterDashContact',target.x,target.y-(target.king?66:34),dir,.18);
   damageMob(target,kind,dir,power*(1.7+.34*rank),0,false);
   leafSound.play('flashStepImpact');
  }
 }else{
  const x=p.x+dir*38;
  fx('fighterGroundBreak',x,p.y,dir,.64);
  areaHit(kind,x,p.y,220,power*(4.1+.72*rank),dir,.6);
  leafSound.play('skybreakerLanding');
 }
}

function resolveFighterHit(event){
 const {dir,skill,amount,targets,index}=event;
 const punching=skill==='fistChain';
 if(punching){
  event.attack.chainFrame=index+1;
  const life=index===4?.19:.13;
  jobFX.push({kind:'fighterFist',x:p.x+dir*45,y:p.y-[68,78,50,76,66][index],dir,index,life,max:life});
 }
 leafSound.play(punching?'fighterPunch':'galeKickSwing');
 let landed=false;
 for(const target of targets){
  const hp=target.hp;
  damageMob(target,skill,dir,amount,0,false);
  if(target.hp<hp)landed=true;
 }
 if(!punching&&landed)leafSound.play('galeKickImpact');
}

const fighterEffectClips={
 fighterDashDust:{view:'flash-fx',rows:2,first:0,count:4,width:150,pivotX:.75,pivotY:.80},
 fighterDashContact:{view:'flash-fx',rows:2,first:4,count:4,width:120,pivotX:.47,pivotY:.49},
 fighterJumpSand:{view:'sky-fx',rows:3,first:0,count:4,width:155,pivotX:.50,pivotY:.85},
 fighterGroundBreak:{view:'sky-fx',rows:3,first:4,count:8,width:254,pivotX:.50,pivotY:.79}
};

function drawFighterEffect(f,t){
 const {x,y,dir}=f;
 ctx.save();
 ctx.globalAlpha=1-t;
 if(f.kind==='fighterFist'){
  const image=fighterImage('chain-impact');
  if(image?.complete&&image.naturalWidth){
   ctx.translate(x+dir*t*36,y);
   ctx.scale(dir,1);
   ctx.drawImage(image,f.index*512,0,512,512,-18,-40,80,80);
  }
  }else{
  const clip=fighterEffectClips[f.kind];
  const image=clip&&fighterImage(clip.view);
  if(image?.complete&&image.naturalWidth){
   const frame=clip.first+Math.min(clip.count-1,Math.floor(t*clip.count));
   const w=image.naturalWidth/4,h=image.naturalHeight/clip.rows,height=clip.width*h/w;
   ctx.globalAlpha=Math.min(1,(1-t)*5);
   ctx.translate(x,y);ctx.scale(dir,1);
   ctx.drawImage(image,frame%4*w,Math.floor(frame/4)*h,w,h,-clip.width*clip.pivotX,-height*clip.pivotY,clip.width,height);
  }
 }
 ctx.restore();
}

const fighterArt=new Map();
const fighterArtVersions={front:'field-portrait',belt:'idle-six','field-jump':'jump-flow',
 chain:'skill-motion-2',gale:'skill-motion-2',flashStep:'skill-motion-2',skybreaker:'skill-motion-2'};
function fighterImage(view){
 if(typeof Image==='undefined')return null;
 const key=(view==='chain-impact'||view==='gale-trail'||view==='flash-fx'||view==='sky-fx')?view:(custom.gender==='female'?'female':'male')+'-'+view;
 if(!fighterArt.has(key)){
  const image=new Image();
  const version=fighterArtVersions[view];
  image.src='assets/fighter/'+key+'.webp'+(version?'?v='+version:'');
  fighterArt.set(key,image);
 }
 return fighterArt.get(key);
}

function fighterEquipmentArt(portrait=false,weapon=p.equipment?.weapon){
 if(typeof Image==='undefined'||!Object.hasOwn(JOB_ITEMS.fighter,weapon))return null;
 const gender=custom.gender==='female'?'female':'male';
 const key='equipment/'+gender+(portrait?'-front-':'-')+weapon;
 if(!fighterArt.has(key)){
  const image=new Image();
  image.src='assets/fighter/'+key+'.webp?v=larger-gloves';
  fighterArt.set(key,image);
 }
 return fighterArt.get(key);
}

function drawFighterHands(g,view,frame,x,y,unit){
 const art=fighterEquipmentArt();
 if(!art?.complete||!art.naturalWidth)return;
 const gender=custom.gender==='female'?'female':'male';
 const [sx,sy,w,h,dx,dy]=fighterHandFrames[gender][view][frame];
 g.drawImage(art,sx,sy,w,h,x+dx*unit,y+dy*unit,w*unit,h*unit);
}

const fighterFieldHeights={
 male:{walk:344,jump:376,basic:410,rock:336,punch:341},
 female:{walk:326,jump:348,basic:386,rock:321,punch:334}
};

function fighterAttackFrame(attack){
 const impact=attack.impactAt??.12;
 const before=attack.elapsed/impact;
 const after=(attack.elapsed-impact)/(attack.duration-impact);
 if(attack.kind==='basic')return before<1?(before<.5?0:1):after<.28?2:after<.7?3:4;
 if(before<1)return Math.min(2,Math.floor(before*3));
 return after<.34?3:after<.73?4:5;
}

function drawFighterFieldFrame(g,x,y,scale,dir,view,frame){
 const image=fighterImage('field-'+view);
 if(!image?.complete||!image.naturalWidth)return false;
 const gender=custom.gender==='female'?'female':'male';
 const unit=124*scale/(.85*fighterFieldHeights[gender][view]);
 g.save();g.translate(x,y);g.scale(dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(image,frame*512,0,512,512,-256*unit,-480*unit,512*unit,512*unit);
 drawFighterHands(g,'field-'+view,frame,-256*unit,-480*unit,unit);
 g.restore();
 return true;
}

const qiIdleFrameEnds=[.30,.44,.60,.72,.85,1.03,1.10,1.19,1.34,1.48,1.68,2.00];
const qiViews=['beam-forms','beam-cast','vortex','burst','wave-cast','first-skills','basic','idle','front','side','walk','jump','rock','punch'];
const wildcardMotionHeights={
 walk:[198,199],dash:[199,200],basic1:[200,198],basic2:[207,208],basic3:[194,191],basic4:[182,194]
};
const wildcardSkillHeights={cardSnap:[280,282],fistChain:[289,299],galeKick:[287,292],flashStep:[296,304],skybreaker:[298,298]};
function fighterEightFrameSkillPose(attack){
 if(attack.kind==='cardSnap')return [.06,.12,.18,.24,attack.impactAt,.40,.51].filter(t=>attack.elapsed>=t).length;
 const motion=fighterMotionSheets[attack.kind];
 if(motion)return motion.starts.filter(start=>attack.elapsed>=start).length;
 return attack.elapsed>.61?7:attack.elapsed>.56?6:attack.chainFrame??0;
}
const wildcardViews=['cardBarrage','deadHand','cardCyclone','cardOrbit','cardSpin','front','side','jump','rock','punch',...Object.keys(wildcardMotionHeights),...Object.keys(wildcardSkillHeights)];
let nextWildcardBasic=1;
function isWildcard(){return p.job==='fighter'&&p.secondJob==='wildcard';}
function drawWildcard(g,x,y,scale,walk,attack){
 let view='side',frame=0;
 if(attack?.kind==='cardBarrage'){
  view='cardBarrage';
  const t=attack.elapsed;
  frame=t<.24?Math.min(3,Math.floor(t/.06)):t<barrageLaunches[50]?4+Math.floor((t-.24)*14)%8:t<barrageLaunches[51]?12:t<barrageLaunches[51]+.12?13:t<barrageLaunches[51]+barrageFlight+.1?14:15;
 }else if(attack?.kind==='deadHand'){
  view='deadHand';frame=attack.elapsed<.22?0:attack.elapsed<.49?1:attack.elapsed<.66?2:3;
 }else if(attack?.kind==='cardCyclone'){
  view='cardCyclone';frame=Math.min(3,Math.floor(4*attack.elapsed/attack.duration));
 }else if(attack?.kind==='cardOrbit'){
  view='cardOrbit';frame=attack.command?3:Math.min(2,Math.floor(attack.elapsed*3/attack.duration));
 }else if(attack?.kind==='cardSpin'){
  view='cardSpin';frame=Math.min(7,Math.floor(attack.elapsed*8/attack.duration));
 }else if(attack&&Object.hasOwn(wildcardSkillHeights,attack.kind)){
  view=attack.kind;frame=fighterEightFrameSkillPose(attack);
 }else if(attack?.kind==='basic'){
  view='basic'+(attack.wildcardBasic??1);
  frame=Math.min(5,Math.floor(6*attack.elapsed/attack.duration));
 }else if(attack){
  view=attack.kind==='rock'?'rock':'punch';
  frame=fighterAttackFrame({...attack,kind:view});
 }else if(p.vy||adventurerLandingTime){
  view='jump';
  frame=p.vy===0?5:p.vy<-550?0:p.vy<-375?1:p.vy<-115?2:p.vy<135?3:4;
 }else if(walk){
  view='walk';frame=Math.floor(time*10)%6;
 }else if(fighterIdleTime>=wildcardIdleInterval){
  const elapsed=fighterIdleTime-wildcardIdleInterval;
  if(elapsed<6/5){
   view='dash';frame=Math.min(5,Math.floor(elapsed*5));
  }
 }
 let image=fighterImage('wild-'+view);
 if(!image?.naturalWidth){view='side';image=fighterImage('wild-side');}
 if(!image?.naturalWidth)return false;
 const height=124*scale/.85;
 g.save();g.translate(x,y);g.scale(attack?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 if(view==='cardBarrage'){
  const w=image.naturalWidth/8,h=image.naturalHeight/2,unit=height/(h*.9);
  g.drawImage(image,frame%8*w,Math.floor(frame/8)*h,w,h,-w*unit/2,-h*unit,w*unit,h*unit);
 }else if(view==='cardOrbit'||view==='cardCyclone'||view==='deadHand'){
  const w=image.naturalWidth/4,h=image.naturalHeight;
  const unit=height/(view==='deadHand'?h*.9:view==='cardCyclone'?h-12:custom.gender==='female'?393:380);
  g.drawImage(image,frame*w,0,w,h,-w*unit/2,-(h-5)*unit,w*unit,h*unit);
 }else if(view==='cardSpin'||wildcardSkillHeights[view]){
  const unit=height/(view==='cardSpin'?298:wildcardSkillHeights[view][custom.gender==='female'?1:0]);
  g.drawImage(image,frame*320,0,320,320,-160*unit,-314*unit,320*unit,320*unit);
  if(view==='galeKick')drawGaleTrail(g,frame,height/fighterMotionSheets.galeKick.height);
 }else if(wildcardMotionHeights[view]){
  const unit=height/wildcardMotionHeights[view][custom.gender==='female'?1:0];
  g.drawImage(image,frame*256,0,256,224,-128*unit,-220*unit,256*unit,224*unit);
 }else if(view==='side'){
  const width=height*image.naturalWidth/image.naturalHeight;
  g.drawImage(image,-width/2,-height+(walk?Math.sin(time*12)*1.5:0),width,height);
 }else{
  const unit=height/(custom.gender==='female'?160:153);
  g.drawImage(image,frame*192,0,192,180,-96*unit,-174*unit,192*unit,180*unit);
 }
 g.restore();return true;
}
// Fingertip positions in the 256 x 224 release cells, in basic-attack order.
const wildcardReleaseHands={
 male:[[205,95],[227,142],[231,119],[225,123]],
 female:[[214,99],[224,149],[227,135],[234,126]]
};
function launchWildcardCard(attack){
 const variant=attack.wildcardBasic;
 const female=custom.gender==='female';
 const [handX,handY]=wildcardReleaseHands[female?'female':'male'][variant-1];
 const unit=124*fieldArtScale.player/wildcardMotionHeights['basic'+variant][female?1:0];
 const rank=cardTempoRank(),roll=rank?Math.random():1;
 const count=roll<rank*.02?3:roll<rank*.14?2:1;
 for(let i=0;i<count;i++){
  const offset=i===0?0:i===1?-8:8;
  addPlayerProjectile({kind:'wildcardCard',dir:attack.dir,x:p.x+attack.dir*(handX-128)*unit,
  y:p.y+(handY-220)*unit+offset,fieldOrigin:true,forwardOrigin:p.x,
  colorRow:Math.random()<.5?0:1,vx:attack.dir*(720-i*45),life:.65,trail:[],amount:damage('basic')});
 }
}
const spinTravelRadius=240*.48*1.5;
const spinHitRadius=(spinTravelRadius+18)*1.10;
function drawCardSpinBurst(burst){
 const age=burst.max-burst.life;
 const radius=spinTravelRadius*age/burst.max;
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  drawWildcardCard({x:burst.x+Math.cos(angle)*radius,y:burst.y+Math.sin(angle)*radius,
   angle,colorRow:i%2,age},1.5);
 }
}
function updateCardSpin(attack,previous){
 const end=Math.min(attack.elapsed,attack.duration);
 const speed=100/attack.duration;
 const startX=p.x;
 const xAt=t=>kingFight?.sticky?startX:Math.max(35,Math.min(WORLD-35,startX+attack.dir*speed*(t-previous)));
 for(const phase of [.125,.625]){
  const release=phase*attack.duration;
  if(previous>=release||end<release)continue;
  const x=xAt(release),y=p.y-60*fieldArtScale.player;
  fx('cardSpinBurst',x,y,attack.dir,.32);
  const targets=[];
  for(const m of mobs){
   if(!m.alive)continue;
   const height=monsterHitHeight(m);
   const dx=Math.max(0,Math.abs(m.x-x)-monsterHitHalfWidth(m,height));
   const dy=Math.max(0,m.y-height-y,y-m.y);
   if(Math.hypot(dx,dy)<=spinHitRadius)targets.push(m);
  }
  const distance=m=>Math.hypot(m.x-x,m.y-monsterHitHeight(m)/2-y);
  targets.sort((a,b)=>distance(a)-distance(b));
  const amount=basicPower()*wildPercent('cardSpin',p.jobSkills.cardSpin)/100;
  for(const m of targets.slice(0,5)){
   addWildStacks(m,3);
   damageMob(m,'cardSpin',Math.sign(m.x-x)||attack.dir,amount);
  }
  leafSound.play('cardSpinSweep');
 }
 p.x=xAt(end);
}
function drawWildcardCard(card,scale=1){
 if(typeof Image==='undefined')return;
 const image=portraitLayer('wildcard-flight','projectiles');
 if(!image.complete||!image.naturalWidth)return;
 const frame=Math.floor((card.age??(card.startLife-card.life))*16)%4;
 ctx.save();ctx.translate(card.x,card.y);if(card.angle!=null)ctx.rotate(card.angle);else ctx.scale(card.dir,1);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,frame*320,card.colorRow*192,320,192,-22*scale,-10*scale,34*scale,20*scale);
 ctx.restore();
}
function isQiMaster(){return p.job==='fighter'&&p.secondJob==='qigong';}
let qiComboStep=-1,nextBeamForm=0;
function beamGeometry(a,stream){
 const unit=124*fieldArtScale.player/(stream?324:240);
 const female=custom.gender==='female';
 const offsets=stream?[88,female?178:170]:[[female?107:102,125],[111,101],[86,128]][a.beamForm];
 return {x:p.x+a.dir*offsets[0]*unit,y:p.y-offsets[1]*unit,length:stream?676:530,height:stream?101.4:64};
}
let qiCycleHits=0;
function countQiBasicHit(){
 const rank=isQiMaster()&&p.jobSkills?.qiCycle;
 if(!rank)return;
 if(++qiCycleHits===3){qiCycleHits=0;p.mp=Math.min(maxMP(),p.mp+qiCycleRecovery(rank));}
}
function strikeEnergyBeam(a,stream){
 const b=beamGeometry(a,stream);
 const amount=basicPower()*qiPercent('energyPalm',p.jobSkills.energyPalm,stream)/100;
 const targets=mobs.filter(m=>m.alive&&segmentCrossesMonster(m,b.x,b.y,b.x+a.dir*b.length,b.y,0,b.height*.32))
  .sort((first,second)=>(first.x-second.x)*a.dir).slice(0,stream?5:3);
 for(const m of targets){
  damageMob(m,'energyPalm',a.dir,amount,.08,false);
  if(stream&&m.alive)m.knock=0;
  if(!stream&&m.alive)damageMob(m,'energyPalm',a.dir,amount,.08,false,18);
 }
 if(!stream){if(targets.length)countQiBasicHit();leafSound.play('qiRelease');}
}
function advanceEnergyStream(a){
 const due=Math.min(15,1+Math.floor(a.elapsed/.2));
 while(a.pulses<due){
  strikeEnergyBeam(a,true);a.pulses++;
  if(a.pulses%3===0)leafSound.play('qiRelease');
 }
}
function drawPalmAura(){
 if(typeof Image==='undefined')return;
 const sheet=portraitLayer('qi-palm-radiance','projectiles');
 if(!sheet.naturalWidth)return;
 const age=JOB_SKILLS.energyPalm.duration-energyPalmTime;
 const fade=Math.min(1,age/.12,energyPalmTime/.20);
 const mix=(1-Math.cos(age*5))*.5;
 ctx.save();ctx.translate(p.x,p.y+4);ctx.imageSmoothingEnabled=true;
 const w=132+4*Math.sin(age*4),h=148+5*mix;
 for(const [source,weight] of [[145,1-mix],[895,mix]]){
  ctx.globalAlpha=fade*.88*weight;
  ctx.drawImage(sheet,source,0,470,533,-w/2,-h,w,h);
 }
 ctx.restore();
}
function drawEnergyBeam(a){
 if(typeof Image==='undefined')return;
 const sheet=portraitLayer('qi-palm-radiance','projectiles');
 if(!sheet.naturalWidth)return;
 const stream=a.kind==='energyStream',b=beamGeometry(a,stream);
 const age=Math.max(0,stream?a.elapsed:a.elapsed-a.impactAt);
 const duration=stream?3:a.duration-a.impactAt;
 const span=b.length*Math.min(1,.22+age/(stream?.085:.032));
 const height=b.height*(stream?1.20:1.32)*(.97+.03*Math.sin(age*42));
 ctx.save();ctx.translate(b.x,b.y);ctx.scale(a.dir,1);ctx.imageSmoothingEnabled=true;
 ctx.globalAlpha*=Math.min(1,Math.max(0,(duration-age)/(stream?.16:.045)));
 // The bright emission point lies slightly inside each illustration.
 const sx=stream?585:8,sw=stream?950:570,sy=stream?584:652,sh=stream?410:268;
 const muzzle=stream?.054:.077;
 const width=span/(1-muzzle);
 ctx.drawImage(sheet,sx,sy,sw,sh,-width*muzzle,-height/2,width,height);
 // Tapered packets travel inside the core, mirrored with the aim direction.
 ctx.save();ctx.beginPath();ctx.rect(0,-height/2,span,height);ctx.clip();
 ctx.globalCompositeOperation='lighter';
 const count=stream?8:3;
 for(let i=0;i<count;i++){
  const travel=(age*(stream?2.8:4.3)+i/count)%1;
  const head=travel*(span+70),tail=head-(stream?62:27);
  const y=height*(.08+.08*travel)*Math.sin(i*2.4+travel*6);
  const thick=stream?2.4:1.5;
  ctx.fillStyle=i%2?'rgba(139,255,206,.83)':'rgba(244,255,214,.92)';
  ctx.beginPath();ctx.moveTo(tail,y+thick);ctx.lineTo(head-8,y-thick);
  ctx.lineTo(head,y);ctx.lineTo(head-11,y+thick);ctx.closePath();ctx.fill();
 }
 ctx.restore();ctx.restore();
}
const qiPalmOffsets=[[45,76],[43,88],[47,72],[44,54],[43,74]];
function qiPalmOrigin(a){
 const [reach,height]=qiPalmOffsets[a.qiForm];
 const scale=fieldArtScale.player;
 return {x:p.x+a.dir*reach*scale,y:p.y-height*scale};
}
function launchQiOrb(a){
 const origin=qiPalmOrigin(a);
 const speed=610;
 addPlayerProjectile({...origin,kind:'qiOrb',form:a.qiForm,fieldOrigin:true,forwardOrigin:p.x,
  dir:a.dir,vx:a.dir*speed,life:248/speed,releaseY:origin.y,flightY:p.y-38,
  amount:damage('basic'),trail:[]});
 leafSound.play(a.qiForm===4?'qiHeavyRelease':'qiRelease');
}
function vortexHand(dir){
 const scale=fieldArtScale.player;
 const extended=action?.elapsed>=.36;
 return {x:p.x+dir*(extended?60:26)*scale,y:p.y-69*scale};
}
const vortexScale=1.5;
const vortexFlight=.24,vortexBlast=1.36,vortexLife=1.94;
function vortexFrame(age){
 if(age<vortexFlight)return 6+Math.min(5,Math.floor(age/vortexFlight*6));
 if(age<vortexBlast)return 12+Math.min(14,Math.floor((age-vortexFlight)/(vortexBlast-vortexFlight)*15));
 return 27+Math.min(47,Math.floor((age-vortexBlast)/(vortexLife-vortexBlast)*48));
}
// Frame, atlas cell, relative diameter, rotation (radians), opacity.
const vortexArtKeys=[
 [0,1,.20,0,.35],[5,1,1,.85,1],
 [6,0,.94,0,1],[11,0,1,0,1],
 [12,1,.93,0,1],[17,1,1,.72,1],[20,2,1,1.2,1],
 [23,2,.88,1.95,1],[25,3,.88,2.3,1],[26,3,.65,2.3,1],
 [27,4,.65,0,1],[28,4,1,0,1],[30,5,.98,.12,.95],[32,5,1,.24,0]
];
const vortexNovaCache=[];
function vortexNovaImage(i){
 if(typeof Image==='undefined')return null;
 if(!vortexNovaCache[i]){
  const im=new Image();
  im.src='assets/projectiles/vortex-nova-'+i+'.webp';
  vortexNovaCache[i]=im;
 }
 return vortexNovaCache[i];
}
function vortexNovaImages(){return Array.from({length:6},(_,i)=>vortexNovaImage(i)).filter(Boolean);}
function drawVortex(frame,x,y,dir,baseSize){
 if(typeof Image==='undefined')return;
 if(frame>=27){
  const index=Math.min(47,frame-27),diameter=baseSize*vortexScale,half=diameter/2;
  if(x+half<cam||x-half>cam+W||y+half<0||y-half>H)return;
  const sheet=vortexNovaImage(Math.floor(index/8));
  if(sheet?.naturalWidth){
   ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.imageSmoothingEnabled=true;
   ctx.drawImage(sheet,2+(index%4)*548,2+(Math.floor(index/4)%2)*548,544,544,-half,-half,diameter,diameter);
   ctx.restore();return;
  }
  frame=27+Math.floor(index/8);
 }
 const image=portraitLayer('qi-vortex-hd','projectiles');
 if(!image.naturalWidth)return;
 const end=vortexArtKeys.findIndex(key=>key[0]>=frame);
 const next=vortexArtKeys[end],prev=vortexArtKeys[Math.max(0,end-1)];
 const t=next===prev?0:(frame-prev[0])/(next[0]-prev[0]);
 const diameter=baseSize*vortexScale*(prev[2]+(next[2]-prev[2])*t);
 const rotation=prev[3]+(next[3]-prev[3])*t;
 const opacity=prev[4]+(next[4]-prev[4])*t;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(rotation);
 ctx.imageSmoothingEnabled=true;
 const alpha=ctx.globalAlpha;
 function layer(cell,weight){
  if(weight<=0)return;
  ctx.globalAlpha=alpha*opacity*weight;
  const center=cell===0?.76:.5;
  ctx.drawImage(image,cell%3*512,Math.floor(cell/3)*512,512,512,-diameter*center,-diameter/2,diameter,diameter);
 }
 if(prev[1]===next[1])layer(next[1],1);
 else{layer(prev[1],1-t);layer(next[1],t);}
 ctx.restore();
}
function startVortexPull(r){
 r.pulling=true;
 r.life=vortexLife-vortexFlight;
 leafSound.play('vortexPull');
}
function updateVortex(r,dt){
 if(!r.pulling){
  const speed=1040*vortexScale;
  const edge=r.dir>0?WORLD-28:28;
  const remaining=Math.max(0,Math.min(vortexFlight-(vortexLife-r.life),(edge-r.x)*r.dir/speed));
  const flight=Math.min(dt,remaining);
  r.x+=r.dir*flight*speed;r.life-=flight;
  if(dt<remaining)return;
  dt-=flight;
  startVortexPull(r);
 }
 const age=vortexLife-r.life;
 const next=Math.min(vortexLife,age+dt);
 const pull=Math.max(0,Math.min(next,vortexBlast)-age);
 if(pull){
  for(const m of mobs){
   if(!m.alive||grabAnchor(m))continue;
   const dx=r.x-m.x,dy=Math.max(0,r.y-m.y,m.y-monsterHitHeight(m)-r.y);
   if(Math.hypot(dx,dy)>180*vortexScale)continue;
   m.x+=dx*(1-Math.exp(-4*pull));m.knock=0;m.stun=Math.max(m.stun||0,.12);
  }
 }
 if(next>=vortexBlast){
  if(!r.targets){
   leafSound.play('vortexBlast');
   r.targets=mobs.filter(m=>{
    if(!m.alive)return false;
    const h=monsterHitHeight(m);
    return Math.hypot(Math.max(0,Math.abs(r.x-m.x)-monsterHitHalfWidth(m,h)),Math.max(0,r.y-m.y,m.y-h-r.y))<=155*vortexScale;
   });
  }
  const total=JOB_SKILLS.qiVortex.hits;
  const due=Math.min(total,1+Math.floor((next-vortexBlast)/.07));
  while(r.hitCount<due){
   for(const m of r.targets)if(m.alive){
    damageMob(m,'qiVortex',Math.sign(m.x-r.x)||r.dir,r.amount,.18,false,r.hitCount*8);
    if(r.hitCount+1<total||grabAnchor(m))m.knock=0;
   }
   r.hitCount++;
  }
 }
 r.life=Math.max(0,r.life-dt);
}
function volleyCandidates(origin){
 return mobs.filter(m=>m.alive&&Math.abs(m.x-origin.x)<=W&&Math.abs(m.y-origin.y)<=H);
}
function releaseQiBurst(a,amount){
 const origin={x:p.x,y:p.y};
 const targets=volleyCandidates(origin);
 for(let i=targets.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [targets[i],targets[j]]=[targets[j],targets[i]];
 }
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,dx=Math.cos(angle),dy=Math.sin(angle);
  addPlayerProjectile({kind:'qiVolley',qiDX:dx,qiDY:dy,fieldOrigin:true,origin,target:targets.length?targets[Math.floor(i/2)%targets.length]:null,
   x:p.x+dx*20,y:p.y-54+dy*20,dir:a.dir,vx:dx*350,vy:dy*350,life:3,amount});
 }
 jobFX.push({kind:'volleyRelease',x:p.x,y:p.y-54,dir:a.dir,life:.14,max:.14});
 leafSound.play('qiHeavyRelease');
}
function moveVolleyBolt(r,dt){
 qiHaloFX.trace(r);
 const step=Math.min(r.life,dt);
 if(!r.target?.alive){
  const candidates=volleyCandidates(r.origin);
  if(candidates.length){
   const loads=new Map(candidates.map(m=>[m,0]));
   for(const shot of projectiles)if(shot.origin===r.origin&&shot.life>0&&loads.has(shot.target))loads.set(shot.target,loads.get(shot.target)+1);
   r.target=candidates.reduce((best,m)=>loads.get(m)<loads.get(best)?m:best);
  }
 }
 const target=r.target;
 if(target?.alive&&r.startLife-r.life>=.14){
  const x=target.x,y=target.y-monsterHitHeight(target)*.5;
  const dx=x-r.x,dy=y-r.y,distance=Math.hypot(dx,dy);
  if(distance<=930*step+8){
   damageMob(target,'qiVolley',Math.sign(dx)||r.dir,r.amount,0,false);
   jobFX.push({kind:'volleyHit',x,y,dir:r.dir,life:.18,max:.18});
   leafSound.play('qiHit');r.life=0;return;
  }
  r.vx=930*dx/distance;r.vy=930*dy/distance;
 }
 r.x+=r.vx*step;r.y+=r.vy*step;r.life-=step;
}
// Qi volley: visual layers only. Physics and targeting stay in moveVolleyBolt.
const qiHaloFX=(()=>{
 const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
 const clamp=v=>Math.max(0,Math.min(1,v));
 const rand=i=>{const v=sin(i*131.31+31)*9173;return v-Math.floor(v)};
 const gold='#ffc24c',jade='#14ffcd',ice='#cffff3';
 function glow(c,x,y,r,color){
  let g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.35,color+'77');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 function slash(c,x,y,a,l,w,color){
  let dx=cos(a),dy=sin(a);
  c.fillStyle=color;c.beginPath();c.moveTo(x-l*dx,y-l*dy);
  c.lineTo(x-w*dy,y+w*dx);c.lineTo(x+l*.28*dx,y+l*.28*dy);c.lineTo(x+w*dy,y-w*dx);c.fill();
 }
 // Tapered circular brushstroke, split at the dry edge.
 function brush(c,a,r,len,w,color,k){
  c.beginPath();
  for(let j=0;j<=36;j++){
   let u=j<=18?j/18:(36-j)/18,b=a+u*len;
   let h=r+w*(.5-u+.12*sin(13*u+k)+(j<=18?.55:-.55)*sin(Math.PI*u)**.65);
   c.lineTo(h*cos(b),h*sin(b));
  }
  c.fillStyle=color;c.fill();
 }
 function core(c,x,y,r,t){
  c.save();c.translate(x,y);
  glow(c,0,0,r*2.5,'#04ecbf');
  glow(c,0,0,r*1.25,'#efff97');
  for(let i=0;i<6;i++)brush(c,t*tau+i*2.4,r*(.65+i*.085),2.9,r*.21,[ice,jade,gold][i%3],i);
  c.fillStyle='#ffffed';c.beginPath();c.arc(0,0,r*.56,0,tau);c.fill();
  slash(c,0,0,0,r*1.55,r*.1,ice);slash(c,0,0,Math.PI,r*1.55,r*.1,ice);
  c.restore();
 }
 const cache=new Map();
 function sprite(kind,n,res,frames,paint){
  n=Math.min(frames-1,Math.floor(clamp(n)*frames));
  let key=kind==='bolt'||kind==='seed'?kind+n:kind;
  let canvas=cache.get(key);
  if(!canvas){
   canvas=document.createElement('canvas');canvas.width=canvas.height=res;cache.set(key,canvas);
  }
  if(canvas.qiFrame!==n){
   let c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,res,res);
   c.save();c.translate(res/2,res/2);c.scale(res/400,res/400);paint(c,n/frames);c.restore();canvas.qiFrame=n;
  }
  return canvas;
 }
 function charge(g,x,y,age){
  const t=clamp(age/.52);
  const art=sprite('halo',t,1024,24,(c,u)=>{
   const open=1-(1-clamp(u/.63))**3;
   c.globalAlpha=clamp(u*7);
   for(let i=0;i<42;i++){
    let q=(u*1.3+rand(i))%1,dx=(i%2?1:-1)*(42+rand(i+21)*84);
    slash(c,dx*(1+q*.31),83-q*157,-1.57+dx*.002,4+rand(i)*15,1.3,i%3?gold:jade);
    if(i%4===0)slash(c,dx,82-q*66,-q*6,8,4,'#46392a');
   }
   c.scale(open,open);
   for(let i=0;i<18;i++){
    let b=i*tau/18;glow(c,125*cos(b),125*sin(b),60,'#008e80');
   }
   for(let i=0;i<120;i++){
    const a=i*2.4+u*(i%4===0?-3:4.5),r=98+rand(i)*55;
    brush(c,a,r,.2+rand(i+2)*1.5,i<18?19:1+rand(i)*4,
     i<18?'#006357':i%7===0?gold:i%3===0?ice:jade,i);
    slash(c,r*1.14*cos(a),r*1.14*sin(a),a+1.23,rand(i)*20,1.45,i%2?gold:ice);
   }
  });
  g.drawImage(art,x-160,y-160,320,320);
  for(let i=0;i<12;i++){
   const v=clamp((t-.29-i*.039)/.21);if(!v)continue;
   const b=i*tau/12-(1-v)*.44,r=90+v*10;
   const seed=sprite('seed',v,400,12,(c,u)=>core(c,0,0,75,u));
   let d=58*v;g.drawImage(seed,x+r*cos(b)-d/2,y+r*sin(b)-d/2,d,d);
  }
 }
 function flash(g,x,y,t,release){
  const art=sprite(release?'wave':'hit',t,release?800:600,12,(c,u)=>{
   const r=release?103+73*u:24+140*u;
   c.globalAlpha=(1-u)**.8;
   if(!release)glow(c,0,0,188,'#ffe598');
   for(let i=0;i<58;i++){
    let a=i*2.4,h=r*(.58+.5*rand(i));
    slash(c,h*cos(a),h*sin(a),a,rand(i+4)*h*(release?.32:1),1+rand(i)*5,i%3?ice:gold);
    if(i<23)brush(c,a+u,r*(.7+.3*rand(i)),1,rand(i)*13,i%2?jade:gold,i);
   }
   if(!release)core(c,0,0,63*(1-u),u);
  });
  let d=release?390:148;g.drawImage(art,x-d/2,y-d/2,d,d);
 }
 function point(r){
  const age=r.startLife-r.life;
  const offset=(80-160*Math.min(age,.14))*(1-clamp((age-.14)/.095));
  return {x:r.x+offset*r.qiDX,y:r.y+offset*r.qiDY,age};
 }
 function trace(r){
  const tip=point(r),history=r.qiTrail||(r.qiTrail=[]);
  history.push(tip);
  while(history.length>1&&tip.age-history[0].age>.16)history.shift();
 }
 function bolt(g,r){
  const tip=point(r),f=(tip.age*3)%1,h=r.qiTrail||[];
  const a=Math.atan2(r.vy,r.vx);
  g.save();g.lineCap='round';
  for(let j=0;j<4;j++){
   let prev=tip,dist=0;
   for(let i=h.length-1;i>=0;i--){
    const q=h[i];dist+=Math.hypot(prev.x-q.x,prev.y-q.y);
    if(dist>140)break;
    const s=1-dist/145;
    g.strokeStyle=['#0caa9280',jade,ice,gold][j];g.lineWidth=[24,11,5,2][j]*s;
    const dy=j===3?sin(dist*.07+f*tau)*12*s:0;
    g.beginPath();g.moveTo(prev.x,prev.y+(prev.off||0));g.lineTo(q.x,q.y+dy);g.stroke();prev={x:q.x,y:q.y,off:dy};
   }
  }
  g.translate(tip.x,tip.y);g.rotate(a);
  const art=sprite('bolt',f,400,12,(c,u)=>{
   for(let i=0;i<24;i++){
    const q=(rand(i)+u)%1;
    slash(c,-q*86,(rand(i+7)-.5)*75,.12*sin(i),10+q*17,2,i%3?jade:gold);
   }
   core(c,0,0,39,u);
  });
  const d=76*1.5*1.8;g.drawImage(art,-d/2,-d/2,d,d);g.restore();
 }
 return {charge,flash,trace,bolt};
})();
function qiWaveModelHeight(){return custom.gender==='female'?241:245;}
function launchQiWave(a,amount){
 const unit=124*fieldArtScale.player/qiWaveModelHeight();
 const female=custom.gender==='female';
 const reach=female?84:82,up=female?145.5:143;
 addPlayerProjectile({kind:'qiWave',fieldOrigin:true,x:p.x+a.dir*reach*unit,y:p.y-up*unit,
  hits:new Set(),dir:a.dir,vx:a.dir*720,vy:0,life:.80,amount});
 leafSound.play('qiHeavyRelease');
}
function qiWaveGrowth(age){return Math.min(1,.18+age*6);}
function drawQiWaveArt(hit,age,x,y,dir){
 if(typeof Image==='undefined')return;
 const image=portraitLayer(hit?'qi-wave-impact':'qi-wave-flight','projectiles');
 if(!image.naturalWidth)return;
 const frame=hit?Math.min(7,Math.floor(age*8)):Math.floor(age*18)%8;
 const cell=image.naturalHeight;
 const size=hit?208:224*qiWaveGrowth(age);
 ctx.save();
 ctx.translate(x,y);ctx.scale(dir,1);
 ctx.drawImage(image,frame*cell,0,cell,cell,-size*.5,-size*.5,size,size);
 ctx.restore();
}
function updateQiWave(r,dt){
 const step=Math.min(dt,r.life);
 const x=r.x+r.vx*step,y=r.y;
 const radius=58*qiWaveGrowth(r.startLife-r.life+step);
 const targets=mobs.filter(m=>m.alive&&!r.hits.has(m)&&(m.x-r.x)*r.dir>=-monsterHitHalfWidth(m,monsterHitHeight(m))&&segmentCrossesMonster(m,r.x,r.y,x,y,radius,radius*1.15))
  .sort((a,b)=>(a.x-b.x)*r.dir).slice(0,3-r.hits.size);
 r.x=x;r.y=y;r.life=Math.max(0,r.life-step);
 for(const target of targets){
  r.hits.add(target);
  const half=monsterHitHalfWidth(target,monsterHitHeight(target));
  const hitX=Math.max(target.x-half,Math.min(x,target.x+half));
  const hitY=Math.max(target.y-monsterHitHeight(target),Math.min(y,target.y));
  jobFX.push({kind:'qiWaveImpact',x:hitX,y:hitY,dir:r.dir,life:.34,max:.34});
  damageMob(target,'qiWave',r.dir,r.amount,0,false);
  damageMob(target,'qiWave',r.dir,r.amount,0,false,22);
 }
 if(targets.length)leafSound.play('qiHeavyHit');
 if(r.hits.size===3)r.life=0;
}
function updateQiOrb(r,dt){
 const oldX=r.life===r.startLife?r.forwardOrigin:r.x,oldY=r.y;
 const step=Math.min(dt,r.life);
 r.life=Math.max(0,r.life-step);
 r.x+=r.vx*step;
 const blend=Math.min(1,(r.startLife-r.life)/.16);
 r.y=r.releaseY+(r.flightY-r.releaseY)*blend;
 const radius=r.form===4?12:6;
 const target=mobs.filter(m=>m.alive&&(m.x-r.forwardOrigin)*r.dir>=-3&&
  segmentCrossesMonster(m,oldX,oldY,r.x,r.y,radius,radius))
  .sort((a,b)=>(a.x-b.x)*r.dir)[0];
 if(!target)return;
 const width=monsterHitHalfWidth(target,monsterHitHeight(target));
 const x=Math.max(target.x-width,Math.min(target.x+width,r.x));
 const life=r.form===4?.32:.22;
 jobFX.push({kind:'qiImpact',x,y:r.y,dir:r.dir,form:r.form,life,max:life});
 damageMob(target,'basic',r.dir,r.amount,0,false);countQiBasicHit();
 leafSound.play(r.form===4?'qiHeavyHit':'qiHit');
 r.life=0;
}
const qiImpactColors=['#fff2a0','#55ffe5','#fffde1'];
const qiRibbonColors=['#fff5a2','#42ffdf','#eafffb','#ffc254'];
function drawQiEffect(hit,form,frame,x,y,dir,t=0){
 if(typeof Image==='undefined')return;
 const image=portraitLayer(hit?'qi-impact':'qi-flight','projectiles');
 if(!image.naturalWidth)return;
 const w=image.naturalWidth/(hit?8:6),h=image.naturalHeight/(hit?2:5);
 const row=hit?Number(form===4):form;
 const scale=hit?.24:.19;
 ctx.save();ctx.translate(x,y);ctx.scale(dir*1.5,1.5);
 ctx.drawImage(image,frame*w,row*h,w,h,-w*(hit||frame<2||frame===5?.5:.73)*scale,-h*.5*scale,w*scale,h*scale);
 // Keep the enlarged art independent of the projectile's collision radius.
 const power=form===4?1:.57;
 ctx.scale(power,power);
 if(hit){
  ctx.globalAlpha*=Math.sin(Math.PI*t);
  for(let j=0;j<17;j++){
   ctx.save();ctx.rotate(j*2.4);
   const r=(12+25*t)*(.82+.18*Math.sin(j*71));
   ctx.fillStyle=qiImpactColors[j%3];
   ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(r*.49,1.35);
   ctx.lineTo(r*.15,0);ctx.lineTo(r*.49,-1);ctx.fill();ctx.restore();
  }
 }else if(frame>=1){
  if(frame<2)ctx.scale(.6,.6);
  const a=t*28+form*2;
  ctx.globalAlpha*=.94;
  for(let j=0;j<4;j++){
   const u=a+j*1.57,b=Math.sin(u),d=Math.sin(u+1);
   ctx.beginPath();ctx.moveTo(7,0);
   ctx.bezierCurveTo(-2,23*b,-18,-18*d,-36,8*d);
   ctx.bezierCurveTo(-20,-14*d,-2,16*b,7,0);
   ctx.fillStyle=qiRibbonColors[j];ctx.fill();
  }
  ctx.translate(-2,0);ctx.rotate(a);ctx.strokeStyle='#fff7ac';ctx.lineWidth=1.25;
  ctx.beginPath();ctx.ellipse(0,0,10,8,0,0,4.6);ctx.stroke();
  ctx.fillStyle='#ffffed';ctx.beginPath();ctx.arc(0,0,5.5,0,7);ctx.fill();
 }
 ctx.restore();
}
function drawQiPose(g,x,y,scale,walk,attack){
 if(attack?.kind==='qiDragon')return drawAzurePose(g,x,y,scale,attack);
 let view='side',frame=0;
 if(attack?.kind==='spiritBomb'&&attack.cutin)return drawQiPose(g,x,y,scale,false,null);
 if(attack?.kind==='spiritBomb'){
  if(attack.elapsed>=.42&&attack.elapsed<1.61)return drawQiPose(g,x,y,scale,false,palmPose(attack));
  const sheet=portraitLayer('spirit-motion-v2','fighter');
  if(sheet.naturalWidth){
   const size=175*scale/.85,w=sheet.naturalWidth/6,h=sheet.naturalHeight/2;
   g.save();g.translate(x,y);g.scale(attack.dir,1);
   g.drawImage(sheet,spiritPoseFrame(attack)*w,custom.gender==='female'?h:0,w,h,-size/2,-size*504/512,size,size);
   g.restore();return true;
  }
  return drawQiPose(g,x,y,scale,false,null);
 }
 if(attack){
  if(attack.kind==='energyPalm'){
   view='beam-cast';frame=Math.min(4,Math.floor(attack.elapsed/attack.duration*5));
  }else if(attack.kind==='energyStream'){
   view='beam-cast';frame=5;
  }else if(attack.beamForm!=null){
   view='beam-forms';
   const t=attack.elapsed/attack.duration;
   frame=attack.beamForm*4+(t<.22?0:t<.45?1:t<.90?2:3);
  }else if(attack.kind==='qiVortex'){
   view='vortex';
   frame=attack.elapsed<.08?0:attack.elapsed<.19?1:attack.elapsed<.36?2:attack.elapsed<.49?3:attack.elapsed<.65?4:5;
  }else if(attack.kind==='qiVolley'){
   view='burst';
   frame=attack.elapsed<.08?0:attack.elapsed<.19?1:attack.elapsed<.31?2:attack.elapsed<.52?3:attack.elapsed<.68?4:5;
  }else if(attack.kind==='qiWave'){
   view='wave-cast';
   frame=Math.min(11,Math.floor(12*attack.elapsed/attack.duration));
  }else if(!['rock','punch','basic'].includes(attack.kind))return false;
  else if(attack.qiForm!=null){
   view='basic';frame=Math.min(5,Math.floor(6*attack.elapsed/attack.duration));
  }else{
   view=attack.kind==='rock'?'rock':'punch';
   frame=fighterAttackFrame({...attack,kind:view});
  }
 }else if(p.vy||adventurerLandingTime){
  view='jump';
  frame=p.vy===0?5:p.vy< -550?0:p.vy< -375?1:p.vy< -115?2:p.vy<135?3:4;
 }else if(walk){
  view='walk';frame=Math.floor(time*12)%6;
 }else if(energyPalmTime>0){
  view='beam-forms';frame=Math.floor((JOB_SKILLS.energyPalm.duration-energyPalmTime)*9)%12;
 }else if(fighterIdleTime>=idleStillDuration&&!adventurerHitTime){
  view='idle';
  frame=qiIdleFrameEnds.findIndex(end=>fighterIdleTime-idleStillDuration<end);
  if(frame<0)frame=11;
 }
 let image=fighterImage('qi-'+view);
 if(!image?.naturalWidth){view='side';image=fighterImage('qi-side');}
 if(!image?.naturalWidth)return false;
 const height=124*scale/.85;
 g.save();g.translate(x,y);g.scale(attack?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 if(view==='side'){
  const width=image.naturalWidth*height/image.naturalHeight;
  g.drawImage(image,-width/2,-height,width,height);
 }else if(view==='beam-cast'){
  const unit=height/324;
  g.drawImage(image,frame*256,0,256,340,-128*unit,-333*unit,256*unit,340*unit);
 }else if(view==='beam-forms'){
  const unit=height/240;
  g.drawImage(image,frame%6*256,Math.floor(frame/6)*256,256,256,-128*unit,-249*unit,256*unit,256*unit);
 }else if(view==='vortex'){
  const unit=height/(custom.gender==='female'?275:267);
  g.drawImage(image,384*frame,0,384,320,-192*unit,-306*unit,384*unit,320*unit);
 }else if(view==='burst'){
  const unit=height/290;g.drawImage(image,352*frame,0,352,352,-176*unit,-330*unit,352*unit,352*unit);
 }else if(view==='wave-cast'){
  const unit=height/qiWaveModelHeight();
  g.drawImage(image,frame%6*256,Math.floor(frame/6)*256,256,256,-128*unit,-248*unit,256*unit,256*unit);
 }else if(view==='basic'){
  const unit=height/157;
  g.drawImage(image,frame*160,attack.qiForm*180,160,180,-80*unit,-172*unit,160*unit,180*unit);
 }else if(view==='idle'){
  const unit=height/(custom.gender==='female'?234:238);
  g.drawImage(image,(frame%6)*256,Math.floor(frame/6)*256,256,256,-128*unit,-249*unit,256*unit,256*unit);
 }else{
  const unit=height/(custom.gender==='female'?132:135);
  g.drawImage(image,frame*210,0,210,164,-105*unit,-158*unit,210*unit,164*unit);
 }
 g.restore();return true;
}

let fighterHighJump=false;
let fighterIdleTime=0;
const fighterIdleCycle=2.4;
const wildcardIdleInterval=5;
function updateFighterIdle(dt){
 if(p.job!=='fighter'||action||p.vx||p.vy||adventurerHitTime>0||adventurerLandingTime>0){
  fighterIdleTime=0;
  return;
 }
 if(isBreaker()){
  const before=fighterIdleTime;
  fighterIdleTime+=dt;
  for(const [offset,cue] of [[.2,'breakerClang'],[.5,'breakerClangHeavy']]){
   if(Math.floor((before-offset)/5)<Math.floor((fighterIdleTime-offset)/5)&&fighterIdleTime>=5)leafSound.play(cue);
  }
  return;
 }
 if(isWildcard()){
  fighterIdleTime+=dt;
  if(fighterIdleTime>=2*wildcardIdleInterval){
   fighterIdleTime=wildcardIdleInterval+fighterIdleTime%wildcardIdleInterval;
  }
  return;
 }
 fighterIdleTime=(fighterIdleTime+dt)%(idleStillDuration+(isQiMaster()?qiIdleFrameEnds.at(-1):fighterIdleCycle));
}
function fighterSkillFrame(walk,attack){
 if(attack)return -1;
 if(fighterHighJump){
  if(adventurerLandingTime>0&&p.vy===0)return 11;
  if(p.vy!==0||jumpFX>0)return p.vy< -920?8:p.vy< -580?9:10;
 }
 if(walk||p.vy!==0||adventurerLandingTime>0||adventurerHitTime>0)return -1;
 const breath=fighterIdleTime%fighterIdleCycle;
 if(fighterIdleTime>=idleStillDuration)return 16+Math.min(5,Math.floor((fighterIdleTime-idleStillDuration)*6/fighterIdleCycle));
 return 12+(breath<.8?0:breath<1.6?1:breath<1.72?2:3);
}

const fighterMotionSheets={
 galeKick:{view:'gale',height:425,starts:[.07,.16,.24,.31,.39,.47,.53]},
 flashStep:{view:'flashStep',height:409,starts:[.026,.052,.075,.105,.145,.205,.275]},
 skybreaker:{view:'skybreaker',height:377,starts:[.045,.095,.235,.34,.46,FIGHTER_TIMINGS.skybreaker.impactAt,.665]}
};

function drawGaleTrail(g,frame,unit){
   const trail=fighterImage('gale-trail');
   if(trail?.complete&&trail.naturalWidth){
    // Align each row's flash with the extended foot in the corresponding kick pose.
    const second=frame>=4,female=custom.gender==='female';
    const left=second?(female?0:-28):-65;
    const top=second?(female?-499:-450):(female?-589:-561);
    g.drawImage(trail,(frame%4)*384,second?512:0,384,512,left*unit,top*unit,384*unit,512*unit);
   }
}

function isBreaker(){return p.job==='fighter'&&p.secondJob==='breaker';}
const breakerSkillViews={fistChain:'chain',galeKick:'gale',flashStep:'flash',skybreaker:'sky'};
const breakerViews=['front','side','walk','basic','idle','rock','punch','jump','highjump',...breakerSkills.filter(id=>JOB_SKILLS[id].type==='active'&&id!=='impactLoad'&&id!=='zeroImpact'),...Object.values(breakerSkillViews)];
// Frames cover guard, wind-up, impact, recoil and return for each individual strike.
const breakerStrikeCount=5;
const breakerContacts=[.60,.45,.45,.50,.43];
function breakerAttackFrame(attack,gender){
 const phase=attack.elapsed/attack.duration,contact=breakerContacts[attack.strike];
 const windup=phase/contact,recovery=(phase-contact)/(1-contact);
 let pose;
 if(gender==='female'){
  pose=phase<contact?(windup<.24?0:windup<.58?1:2):recovery<.35?3:recovery<.80?4:0;
 }else{
  pose=phase<contact?(windup<.25?0:1):recovery<.32?2:recovery<.68?3:4;
 }
 return attack.strike*5+pose;
}
let ironRounds=0,ironRoundsArmed=false;
function armIronRounds(){
 if(ironRoundsArmed){msg('이미 격발 준비가 됐어요.');return false;}
 if(ironRounds<10){msg('철갑탄이 10스택 필요해요.');return false;}
 p.mp-=JOB_SKILLS.impactLoad.mp;ironRounds-=10;ironRoundsArmed=true;buildPistonStack();leafSound.play('breakerClangHeavy');return true;
}
function breakerBlastContact(target,dir){
 const rank=p.jobSkills?.impactLoad;if(!target||!rank||!isBreaker())return;
 if(!ironRoundsArmed)return;
 ironRoundsArmed=false;
 const amount=basicPower()*3.5;
 for(let i=1;i<=3;i++)jobEvents.push({kind:'ironRound',target,delay:i*.2,amount,dir});
}
function detonateIronRound(e){
 if(!e.target.alive||!mobs.includes(e.target))return;
 fx('missileImpact',e.target.x,e.target.y-monsterHitHeight(e.target)*.5,e.dir,.22);
 leafSound.play('missileImpact');damageMob(e.target,'impactLoad',e.dir,e.amount,.05,false);
}
const breakerBlastReach=372,breakerBlastHeight=170;
let breakerNextStrike=0;
function advanceBreakerAttack(a,previous){
 const phase=a.elapsed/a.duration,last=previous/a.duration;
 if(a.strike===0&&!kingFight?.sticky){
  const travel=t=>Math.min(1,t/.60);
  p.x=Math.max(35,Math.min(WORLD-35,p.x+a.dir*a.dashLength*(travel(phase)-travel(last))));
 }
 const contact=breakerContacts[a.strike];
 if(last>=contact||phase<contact)return;
 if(a.strike===4){
  leafSound.play('breakerDetonate');
  const x=p.x+a.dir*39,y=p.y-74;
  fx('breakerBlast',x,y,a.dir,.38);
  let primary=null;
  for(const m of mobs){
   if(!m.alive)continue;
   const dx=(m.x-x)*a.dir,h=monsterHitHeight(m);
   if(dx>=-20&&dx<=breakerBlastReach&&m.y>=y-breakerBlastHeight/2&&m.y-h<=y+breakerBlastHeight/2){
    primary??=m;damageMob(m,'basic',a.dir,a.power,0,false);
   }
  }
  breakerBlastContact(primary,a.dir);
 }else{
  leafSound.play(a.strike===0?'breakerDrive':'breakerJab');
  const target=fighterTargets(a.dir,125,95,1)[0];
  if(target){damageMob(target,'basic',a.dir,a.power*(a.strike===0?.5:1/3),.08,false);target.knock=0;}
 }
}
function drawBreaker(g,x,y,scale,walk,attack){
 if(attack?.kind==='zeroImpact'){if(zeroImpactFX.pass(g,x,y,scale,attack))return true;attack=null;}
 const gender=custom.gender==='female'?'female':'male';
 const highJumpFrame=fighterHighJump?fighterSkillFrame(walk,attack)-8:-1;
 let view='side',frame=0,cell=512,cols=7,anchor=480,height;
 if(attack?.kind==='ironGrab'&&attack.upperBuffered&&attack.phase==='pull'){
  view='groundUpper';cell=320;cols=4;anchor=285;height=205;
  frame=4+Math.min(2,Math.floor(3*(attack.elapsed-attack.phaseAt)/attack.travel));
 }else if(attack?.kind==='twinImpact'){
  if(attack.elapsed<2.82){view='twinImpact';cell=512;cols=4;anchor=317;height=205;frame=twinPose(attack.elapsed);}
  else if(p.vy){view='jump';frame=4;}
 }else if(attack?.kind==='redline'){
  view='redline';cell=512;cols=3;anchor=421;height=205;frame=redlinePose(attack);
 }else if(attack?.kind==='homingMissile'){
  view='homingMissile';cell=256;cols=4;anchor=224;height=280*cell/400;
  frame=homingPose(attack.elapsed);
 }else if(attack&&breakerSkills.includes(attack.kind)){
  view=attack.kind;cell=320;cols=4;anchor=285;height=205;
  frame=view==='groundUpper'?upperPose(attack):view==='deadBolt'?Math.min(7,Math.floor(attack.elapsed/attack.duration*8)):grabPose(attack);
 }else if(attack&&Object.hasOwn(breakerSkillViews,attack.kind)){
  view=breakerSkillViews[attack.kind];frame=fighterEightFrameSkillPose(attack);
  const chain=attack.kind==='fistChain';
  cell=chain?480:640;cols=4;anchor=chain?450:540;
  height=chain?335:fighterMotionSheets[attack.kind].height;
 }else if(attack?.kind==='basic'){
  view='basic';cell=320;cols=5;anchor=290;height=211;
  frame=breakerAttackFrame(attack,gender);
 }else if(attack&&['punch','rock'].includes(attack.kind)){
  view=attack.kind;frame=fighterAttackFrame(attack);
 }else if(highJumpFrame>=0&&highJumpFrame<4){
  view='highjump';frame=highJumpFrame;
  cell=362;cols=4;anchor=348;height=315;
 }else if(p.vy||adventurerLandingTime){
  view='jump';
  frame=p.vy===0?(adventurerLandingTime>.07?5:adventurerLandingTime>.025?6:5):p.vy<-555?0:p.vy<-375?1:p.vy<-115?2:p.vy<135?3:p.vy<490?4:5;
 }else if(walk){view='walk';frame=Math.floor(time*12)%6;}
 const idlePhase=fighterIdleTime%5;
 if(view==='side'&&fighterIdleTime>=5&&idlePhase<.8){
  view='idle';cell=256;cols=8;anchor=241;height=211;frame=Math.floor(idlePhase*10);
 }
 let image=fighterImage('breaker-'+view);
 if(!image?.naturalWidth){view='side';image=fighterImage('breaker-side');}
 if(!image?.naturalWidth)return false;
 g.save();g.translate(x,y);g.scale(attack?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 if(view==='side'){
  const h=124*scale/.85,w=h*image.naturalWidth/image.naturalHeight;
  g.drawImage(image,-w/2,-h,w,h);
 }else{
  const unit=124*scale/(.85*(height??fighterFieldHeights[gender][view]));
  g.drawImage(image,frame%cols*cell,Math.floor(frame/cols)*cell,cell,cell,-(view==='twinImpact'?150:view==='homingMissile'?158*cell/400:cell/2)*unit,-anchor*unit,cell*unit,cell*unit);
  if(view==='gale')drawGaleTrail(g,frame,unit);
  if(view==='idle'){
   const second=idlePhase>=.5,t=idlePhase-(second?.5:.2);
   if(t>=0&&t<.20){
    const sparks=portraitLayer('breaker-sparks','projectiles');
    if(sparks?.naturalWidth)g.drawImage(sparks,Math.min(3,Math.floor(t*20))*320,second?160:0,320,160,-80*unit,-177*unit,172*unit,86*unit);
   }
  }
 }
 g.restore();return true;
}
function drawFighterSprite(g,x,y,scale,walk,attack){
 if(isBreaker())return drawBreaker(g,x,y,scale,walk,attack);
 if(isWildcard())return drawWildcard(g,x,y,scale,walk,attack);
 if(isQiMaster()&&drawQiPose(g,x,y,scale,walk,attack))return true;
 const motion=fighterMotionSheets[attack?.kind];
 const qiSkill=isQiMaster()&&(motion||attack?.kind==='fistChain');
 if(qiSkill){
  const sheet=fighterImage('qi-first-skills');
  if(!sheet?.naturalWidth)return drawQiPose(g,x,y,scale,false,null);
  const row=['fistChain','galeKick','flashStep','skybreaker'].indexOf(attack.kind);
  const frame=fighterEightFrameSkillPose(attack);
  const unit=124*scale/(.85*145);
  g.save();g.translate(x,y);g.scale(attack.dir,1);g.imageSmoothingEnabled=false;
  g.drawImage(sheet,frame*180,row*180,180,180,-90*unit,-165*unit,180*unit,180*unit);
  if(attack.kind==='galeKick')drawGaleTrail(g,frame,124*scale/(.85*motion.height));
  g.restore();return true;
 }
 if(motion){
  const image=fighterImage(motion.view);
  if(image?.complete&&image.naturalWidth){
   const frame=motion.starts.filter(start=>attack.elapsed>=start).length;
   const cell=640,unit=124*scale/(.85*motion.height);
   g.save();
   g.translate(x,y);
   g.scale(attack.dir,1);
   g.imageSmoothingEnabled=false;
   g.drawImage(image,(frame%4)*cell,Math.floor(frame/4)*cell,cell,cell,-320*unit,-540*unit,cell*unit,cell*unit);
   drawFighterHands(g,motion.view,frame,-320*unit,-540*unit,unit);
   if(attack.kind==='galeKick')drawGaleTrail(g,frame,unit);
   g.restore();
   return true;
  }
  attack=null; // Show a neutral pose while the dedicated sheet loads.
  walk=false;
 }
 const dir=attack?.dir??p.dir;
 if(attack&&Object.hasOwn(fighterFieldHeights.male,attack.kind)){
  return drawFighterFieldFrame(g,x,y,scale,dir,attack.kind,fighterAttackFrame(attack));
 }
 if(!attack&&!fighterHighJump){
  if(p.vy||adventurerLandingTime){
   let frame;
   if(p.vy===0)frame=adventurerLandingTime>.07?5:adventurerLandingTime>.025?6:5;
   else frame=p.vy<-555?0:p.vy<-375?1:p.vy<-115?2:p.vy<135?3:p.vy<490?4:5;
   return drawFighterFieldFrame(g,x,y,scale,dir,'jump',frame);
  }
  if(walk)return drawFighterFieldFrame(g,x,y,scale,dir,'walk',Math.floor(time*12)%6);
 }
 const skill=fighterSkillFrame(walk,attack);
 if(skill>=12&&skill<16){
  const image=fighterImage('side');
  if(!image?.complete||!image.naturalWidth)return false;
  const height=124*scale/.85-(skill===13?1:0),width=height*image.naturalWidth/image.naturalHeight;
  g.save();g.translate(x,y);g.scale(dir,1);g.imageSmoothingEnabled=false;
  g.drawImage(image,-width/2,-height,width,height);
  drawFighterHands(g,'side',0,-width/2,-height,height/image.naturalHeight);
  g.restore();
  return true;
 }
 const chain=attack?.kind==='fistChain';
 const belt=skill>=16;
 const columns=belt?6:chain||skill>=0?4:3;
 const view=chain?'chain':belt?'belt':skill>=0?'skills':'motion';
 const image=fighterImage(view);
 if(!image?.complete||!image.naturalWidth)return false;
 const chainFrame=chain?(attack.elapsed>.61?7:attack.elapsed>.56?6:attack.chainFrame??0):0;
 const frame=chain?chainFrame:belt?skill-16:skill>=0?skill:9+Math.min(2,Math.max(0,Math.floor((.32-adventurerHitTime)/.107)));
 const cell=chain?480:362,anchor=chain?450:belt?357:348;
 const unit=124*scale/(.85*(chain?335:belt?(custom.gender==='female'?341:349):315));
 g.save();
 g.translate(x,y);
 g.scale(attack?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame%columns*cell,Math.floor(frame/columns)*cell,cell,cell,-cell/2*unit,-anchor*unit,cell*unit,cell*unit);
 drawFighterHands(g,view,frame,-cell/2*unit,-anchor*unit,unit);
 g.restore();
 return true;
}

// Spirit Bomb uses the original cinematic, followed by world-space animation.
const palmTimes=[.94,1.43],palmForms=[1,3],palmTravel=.39,spiritLift=1.72,spiritRelease=3.08;
const spiritChargeMax=438,spiritBurstSize=272*2.5*1.3;
const spiritBlastReach={
 horizontal:spiritBurstSize*(180/384)*1.5,
 above:spiritBurstSize*(.82-24/384)*1.5,
 below:spiritBurstSize*(327/384-.82)*1.5
};
const spiritBurstDuration=.86;
const novaRects=[[21,90,842,697],[21,70,842,717],[21,62,842,725],[22,62,840,725],[22,62,840,725],[22,62,840,725],[21,62,842,725],[21,62,842,725],[21,62,842,725],[21,62,842,725],[22,62,840,725],[13,62,858,724],[3,62,878,724],[10,62,864,724],[6,62,872,724],[4,62,876,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[3,62,878,724],[4,62,876,724],[4,62,876,724],[4,62,876,724],[4,62,876,724],[4,62,876,724],[4,62,876,724],[13,62,858,724],[15,62,854,724],[13,66,858,720],[12,66,860,720],[11,66,861,720],[14,65,856,720],[20,66,844,719],[25,63,834,722],[31,74,822,710],[31,78,822,706],[34,97,816,685],[45,128,796,649],[47,117,793,650],[48,106,788,641],[256,297,316,338]];
const spiritTexture=id=>portraitLayer(id,'qi-ult');
let novaPreparing=false;
function prepareNova(){
 if(novaPreparing||typeof Image==='undefined'||!isQiMaster()||p.level<50)return;
 novaPreparing=true;
 let next=0;
 async function loadLane(){
  while(next<novaRects.length&&isQiMaster()){
   const frame=spiritTexture('nova-'+next++);
   try{await frame.decode?.();}catch{ /* The browser can retry at draw time. */ }
  }
 }
 Promise.all([loadLane(),loadLane(),loadLane()]).finally(()=>{novaPreparing=false;});
}
function spiritImages(){
 if(p.level<50)return [];
 prepareNova();
 return typeof Image==='undefined'?[]:['palm','final'].map(spiritTexture);
}
function palmPose(a){
 const t=a.elapsed,i=t<1.15?0:1,rel=t-palmTimes[i];
 if(t<.51)return {kind:'qiVolley',elapsed:.12};
 if(rel<-.17)return {kind:'qiVolley',elapsed:.23};
 return {kind:'basic',qiForm:palmForms[i],duration:.36,elapsed:Math.min(.35,Math.max(0,rel+.18))};
}
function palmPoint(a,i,t){
 const k=fieldArtScale.player,[x,y]=qiPalmOffsets[palmForms[i]],u=Math.min(1,Math.max(0,(t-palmTimes[i]+.17)/.17));
 const side=i?-1:1;
 return {x:p.x+a.dir*k*(side*56*(1-u)+x*u),y:a.apex-k*((i?65:84)*(1-u)+y*u+(i?-18:14)*Math.sin(Math.PI*u))};
}
function spiritAim(a,range){
 const aim=Math.max(10,Math.min(WORLD-10,p.x+a.dir*range));
 if(a.landingY===GROUND)return aim;
 let best=Infinity,endX=p.x;
 for(const b of platforms){
  if(b.y!==a.landingY)continue;
  const candidate=Math.max(b.x,Math.min(b.x+b.w,aim));
  if((candidate-p.x)*a.dir < -12)continue;
  const distance=Math.abs(candidate-aim);
  if(distance<best){endX=candidate;best=distance;}
 }
 return endX;
}
function updateSpiritPalms(a){
 for(let i=0;i<2;i++){
  const age=a.elapsed-palmTimes[i];
  if(age<0)continue;
  if(!a.palms[i]){
   leafSound.play(i?'qiHeavyRelease':'qiRelease');
   a.palms[i]={...palmPoint(a,i,palmTimes[i]),endX:spiritAim(a,i?355:280),ground:a.landingY};
  }
  const s=a.palms[i];
  if(age<palmTravel||s.hit)continue;
  s.hit=true;leafSound.play(i?'qiHeavyHit':'qiHit');
  const targets=mobs.filter(m=>m.alive&&spiritBlastDistance(m,s)<=.40)
   .sort((a,b)=>Math.abs(a.x-s.endX)-Math.abs(b.x-s.endX)).slice(0,JOB_SKILLS.spiritBomb.maxTargets);
  for(const m of targets){
   damageMob(m,'spiritBomb',Math.sign(m.x-s.endX)||a.dir,a.palmAmount,0,false);
   m.knock=0;
  }
 }
}
const spiritCompression=.105;
const spiritReducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
function beginSpiritBomb(a){
 spiritImages();
 const power=basicPower(),def=JOB_SKILLS.spiritBomb;
 Object.assign(a,{hit:true,amount:power*def.giantPct/100,palmAmount:power*def.palmPct/100,pulses:0,palms:[],duration:5.1,originY:p.y,landingY:spiritCastFloorY(),apex:p.y-Math.min(210,Math.max(100,p.y-270)),cutin:true,wait:0});
 p.vy=0;
 const clipName=custom.gender==='female'?'spirit-cutin-female':'spirit-cutin';
 playUltimateCutin(a,'assets/fighter/'+clipName+'.mp4?v=eye-burst');
}
function playUltimateCutin(a,src){
 const clip=$('spiritCutin');
 if(!clip?.play){a.cutin=false;return;}
 if(clip.getAttribute('src')!==src)clip.src=src;
 clip.currentTime=0;
 clip.hidden=false;
 $('game').classList.toggle('breaker-cutin',a.kind==='twinImpact'||a.kind==='abyssJudgment');
 $('game').classList.toggle('elemental-cutin',a.kind==='elementalVortex'||a.kind==='lastWish');
 $('game').classList.add('spirit-playing');
 leafSound.enableCutinAudio(clip);
 clip.play().catch(()=>{
  if(action!==a||clip.hidden)return;
  if(clip.muted){a.clipFailed=true;return;}
  clip.muted=true;
  clip.play().catch(()=>{if(action===a)a.clipFailed=true;});
 });
}
function closeSpiritCutin(){
 const clip=$('spiritCutin');
 if(!clip||clip.hidden||!clip.pause)return;
 clip.pause();clip.hidden=true;
 $('game').classList.remove('spirit-playing','breaker-cutin','elemental-cutin');
}
function waitingForSpiritCutin(a,dt){
 const clip=$('spiritCutin');
 if(!started||!a?.cutin){closeSpiritCutin();return false;}
 a.wait+=dt;
 if(!a.clipFailed&&!clip.ended&&a.wait<6){
  jobCooldowns[a.kind]=Math.max(0,(jobCooldowns[a.kind]||0)-dt);
  return true;
 }
 closeSpiritCutin();a.cutin=false;return false;
}
function spiritPoseFrame(a){
 const t=a.elapsed;
 if(t<spiritRelease)return t<.14?0:t<.42?1:t<1.82?2:3;
 return a.shot&&t>=a.impactAtTime+a.fallDuration?5:4;
}
function spiritChargeSize(t){
 const growth=Math.min(1,Math.max(0,(t-spiritLift)/(spiritRelease-spiritLift)));
 return spiritChargeMax*(.075+.925*growth);
}
function spiritChargeCenter(a,t){
 const size=spiritChargeSize(t);
 return {x:p.x+15*a.dir,y:p.y-129-size*.444};
}
function spiritCastFloorY(){
 let floor=GROUND;
 for(const b of platforms){
  if(p.x>b.x-12&&p.x<b.x+b.w+12&&b.y>=p.y-.01)floor=Math.min(floor,b.y);
 }
 return floor;
}
function releaseSpiritBomb(a){
 leafSound.play('spiritThrow');
 const {x,y}=spiritChargeCenter(a,spiritRelease);
 // The lower edge of the luminous core meets a surface before its centre does.
 const ground=a.landingY,endY=ground-spiritChargeMax*.444,endX=spiritAim(a,335);
 const travel=Math.max(.45,Math.hypot(endX-x,endY-y)/900);
 a.shot={x,y,endX,endY,ground,travel};
 a.contactAt=spiritRelease+travel;
 a.impactAtTime=a.contactAt+spiritCompression;
 a.fallDuration=Math.max(.28,Math.sqrt(2*(a.landingY-a.apex)/1450));
 a.duration=a.impactAtTime+Math.max(spiritBurstDuration,a.fallDuration+.14);
}
function spiritBlastDistance(m,shot){
 const height=monsterHitHeight(m);
 const dx=Math.max(0,Math.abs(m.x-shot.endX)-monsterHitHalfWidth(m,height));
 const above=Math.max(0,shot.ground-m.y);
 const below=Math.max(0,m.y-height-shot.ground);
 return Math.hypot(dx/spiritBlastReach.horizontal,above/spiritBlastReach.above+below/spiritBlastReach.below);
}
function updateSpiritBlast(a){
 const def=JOB_SKILLS.spiritBomb;
 if(!a.targets){
  leafSound.play('spiritBlast');
  a.targets=mobs.filter(m=>m.alive)
   .map(m=>({m,distance:spiritBlastDistance(m,a.shot),center:Math.hypot(m.x-a.shot.endX,m.y-a.shot.ground)}))
   .filter(candidate=>candidate.distance<=1)
   .sort((a,b)=>a.center-b.center).slice(0,def.maxTargets).map(candidate=>candidate.m);
 }
 const count=def.hits;
 const due=Math.min(count,1+Math.floor((a.elapsed-a.impactAtTime)*count/spiritBurstDuration));
 while(a.pulses<due){
  for(const m of a.targets){
   if(!m.alive||!mobs.includes(m))continue;
   damageMob(m,'spiritBomb',Math.sign(m.x-a.shot.endX)||a.dir,a.amount,.12,false,a.pulses*12);
   if(a.pulses+1<count)m.knock=0;
  }
  a.pulses++;
 }
}
function updateSpiritBomb(a){
 if(!a.charging&&a.elapsed>=.42){
  a.charging=true;leafSound.play('spiritGather');
 }
 const rise=Math.max(0,Math.min(1,(a.elapsed-.14)/.42));
 p.vy=0;
 p.y=a.originY+(a.apex-a.originY)*rise*(2-rise);
 updateSpiritPalms(a);
 if(a.elapsed>=spiritLift&&!a.lifting){a.lifting=true;leafSound.play('spiritGather');}
 if(a.elapsed>=spiritRelease&&!a.shot)releaseSpiritBomb(a);
 if(a.shot&&a.elapsed>=a.impactAtTime){
  updateSpiritBlast(a);
  const fall=Math.min(1,(a.elapsed-a.impactAtTime)/a.fallDuration);
  p.y=a.apex+(a.landingY-a.apex)*fall*fall;
 }
}
function spiritCameraShift(a){
 if(!a||a.kind!=='spiritBomb'||a.cutin)return 0;
 const u=Math.min(1,Math.max(0,(a.elapsed-spiritLift+.12)/(spiritRelease-spiritLift)));
 const offset=Math.max(0,42-a.apex+129+spiritChargeMax*1.04);
 const flight=a.shot?Math.min(1,(a.elapsed-spiritRelease)/a.shot.travel):0;
 const impactOffset=Math.max(0,H-46-a.landingY);
 const age=a.elapsed-a.impactAtTime;
 const settle=a.shot?Math.min(1,Math.max(0,(age-.61)/(a.duration-a.impactAtTime-.61))):0;
 const kick=!spiritReducedMotion?.matches&&age>=0&&age<.28?Math.sin(age*68)*6*(1-age/.28)**2:0;
 const riseOffset=Math.max(0,145-a.apex)*Math.min(1,a.elapsed/.42);
 return (riseOffset+(offset-riseOffset)*u*(2-u)+(impactOffset-offset)*flight)*(1-settle*settle*(3-2*settle))+kick;
}
function drawGatheringWisps(a,progress,center){
 ctx.save();
 ctx.translate(center.x,center.y);
 ctx.scale(a.dir,1);
 ctx.globalCompositeOperation='lighter';
 ctx.lineCap='round';
 const shell=spiritChargeSize(a.elapsed)*.31;
 for(let i=0;i<17;i++){
  const phase=(progress*1.32+i*.618)%1;
  const angle=i*2.4+phase*1.2;
  const radius=shell+(1-phase)**1.65*(80+(i%5)*19);
  const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius*.77;
  const tail=radius+11+(1-phase)*18;
  ctx.globalAlpha=Math.sin(Math.PI*phase)*Math.sin(Math.PI*progress)*.76;
  ctx.strokeStyle=i%5===0?'#ffe8a3':'#95ffe0';
  ctx.lineWidth=1+i%3*.45;
  ctx.beginPath();
  ctx.moveTo(Math.cos(angle-.13)*tail,Math.sin(angle-.13)*tail*.77);
  ctx.quadraticCurveTo(Math.cos(angle-.04)*(radius+8),Math.sin(angle-.04)*(radius+8)*.77,x,y);
  ctx.stroke();
  ctx.fillStyle='#eefff9';ctx.fillRect(x-1,y-1,2,2);
 }
 ctx.restore();
}
function drawSpiritGroundLight(shot,intensity,spread){
 if(intensity<=0)return;
 ctx.save();ctx.translate(shot.endX,shot.ground);ctx.scale(spread,spread*.15);
 const light=ctx.createRadialGradient(0,0,0,0,0,1);
 light.addColorStop(0,'#e0fff2');light.addColorStop(.35,'#66ecc2');light.addColorStop(1,'rgba(23,159,111,0)');
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=intensity;ctx.fillStyle=light;
 ctx.fillRect(-1,-1,2,2);ctx.restore();
}
// A short lived wake sampled along the actual parabola. Each plume sheds
// independently so neither release point remains connected to the projectile.
function qiWake(s,u,large,t){
 const g=ctx,dx=s.endX-s.x,dy=(large?s.endY:s.ground-32)-s.y;
 const span=Math.min(u,large? .55:.62),r=large?146:32;
 if(span<.01)return;
 const phase=t*21,speed=large? .84:1;
 function at(v,side){
  const b=u-v*span,px=large?b*(.58+.42*b):b,py=large?px:b*b;
  const a=Math.atan2(large?dy:2*b*dy,dx);
  return [s.x+px*dx-side*Math.sin(a),s.y+py*dy+side*Math.cos(a)];
 }
 g.save();g.globalCompositeOperation='lighter';
 for(let j=0;j<12;j++){
  const k=j%2?1:-1,l=.56+.44*Math.sin(phase*.41+j*2.19)**2,offset=.09*j;
  const wave=v=>k*r*((.11+j*.057)*(1-v)+(.12+.04*(j%4))*Math.sin(phase*speed+v*8+j*2.41)+v*.32);
  const hue=j%4===0&&large?'#ffad18':j%3?'#05aaff':'#49fffa';
  for(let pass=0;pass<2;pass++){
   g.beginPath();
   for(let sign of [1,-1])for(let n=0;n<=16;n++){
    const f=sign===1?n/16:1-n/16,v=l*f;
    const width=r*(pass? .056:.24)*(1-f)**.72*(.75+.25*Math.sin(phase+offset+v*18));
    const [x,y]=at(v,wave(v)+sign*width);
    if(sign===1&&!n)g.moveTo(x,y);else g.lineTo(x,y);
   }
   g.closePath();g.fillStyle=pass?'#b5ffff':hue;g.globalAlpha=(pass? .68:.34)*l;g.fill();
  }
 }
 for(let j=0;j<36;j++){
  const f=(t*2.9+j*.618034)%1,v=.16+.84*f;
  const [x,y]=at(v,Math.sin(j*16.2)*r*(.62+f*1.36));
  g.globalAlpha=.96*(1-f)**.7;
  if(j%4===0)azureGlow(g,x,y,(large?14:8)*(1-f),j%3?'#37d4ff':'#ffae31');
  qiSpark(x,y,(large?10:5)*(1-f*.48),j%3?'#49efff':'#ffe08b');
 }
 g.restore();
}
function qiSpark(x,y,r,color){
 const g=ctx;g.fillStyle=color;g.beginPath();
 g.moveTo(x-r,y);g.lineTo(x-r*.18,y-r*.18);g.lineTo(x,y-1.5*r);g.lineTo(x+r*.18,y-r*.18);
 g.lineTo(x+r,y);g.lineTo(x+r*.18,y+r*.18);g.lineTo(x,y+1.5*r);g.lineTo(x-r*.18,y+r*.18);g.closePath();g.fill();
}
// Inclined orbits rendered on both sides of the occluding sphere.
function qiSatellites(r,t,front){
 const g=ctx;g.save();g.globalCompositeOperation='lighter';
 for(let j=0;j<3;j++){
  const tilt=[-.46,.88,2.91][j]+.16*Math.sin(3*t+j),a=t*(4.65+j*.55)+2.094*j;
  const col=['#ffae1a','#21ccff','#ffbe39'][j];
  g.save();g.rotate(tilt);
  const point=(v,off=0)=>{
   const b=a-v*1.86,z=Math.sin(b),scale=1+.125*z,d=r*(1.14+off)*scale;
   return [Math.cos(b)*d,z*d*.46,z];
  };
  for(let k=0;k<3;k++){
   const width=[.074,.028,.009][k];g.beginPath();
   for(let sign of [1,-1])for(let n=0;n<=48;n++){
    const v=sign>0?n/48:1-n/48;
    const [,,z]=point(v),on=(z>=0)===front;
    const delta=(k===2? .084*Math.sin(v*9+a):0)+sign*width*(1-v)**.8;
    const [x,y]=point(v,on?delta:0);
    if(!n&&sign===1)g.moveTo(x,y);else g.lineTo(x,y);
   }
   g.fillStyle=k===1?'#fffde4':col;g.globalAlpha=[.44,.96,.82][k];g.fill();
  }
  for(let n=1;n<25;n++){
   const v=(n*.618+t*.83)%1,[x,y,z]=point(v,.13*Math.sin(39*n+4*t)*v);
   if((z>=0)!==front)continue;
   g.globalAlpha=(1-v)*.91;qiSpark(x,y,r*(.008+.018*(n%4===0)),n%3?col:'#fffce0');
  }
  const [x,y,z]=point(0);
  if((z>=0)===front){
   const d=r*(.066+.024*z+.014*Math.sin(3*a));
   g.globalAlpha=.93;azureGlow(g,x,y,3.1*d,col);
   g.translate(x,y);g.rotate(-tilt+t*1.3);
   qiSpark(0,0,d*2.05,col);qiSpark(0,0,d*1.52,'#ffffff');
   g.rotate(.785);qiSpark(0,0,d*.92,'#fff9d0');
  }
  g.restore();
 }
 g.restore();
}
function drawQiSphere(x,y,size,age,large,dir){
 if(size<1||x+size<cam||x-size>cam+W)return;
 const im=spiritTexture(large?'final':'palm'),r=size*(large? .45:.407);
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 azureGlow(ctx,0,0,r*1.34,large?'#ffbb2e':'#04caff');
 if(large)qiSatellites(r,age,false);
 if(im.naturalWidth)ctx.drawImage(im,-size/2,-size/2,size,size);
 if(large)qiSatellites(r,age,true);
 ctx.restore();
}
function drawQiNova(s,age,duration,size,dir){
 if(age<0||age>=duration||s.endX+size/2<cam||s.endX-size/2>cam+W)return;
 const frame=Math.min(47,Math.floor(age*48/duration)),im=spiritTexture('nova-'+frame);
 const [x,y,w,h]=novaRects[frame],scale=size/884;
 drawSpiritGroundLight(s,(1-age/duration)*.82,size*.46);
 if(!im.naturalWidth)return;
 ctx.save();ctx.translate(s.endX,s.ground);ctx.scale(scale*dir,scale);
 const pivot=884*.82,upper=Math.min(h,pivot-y);
 if(upper>0)ctx.drawImage(im,0,0,w,upper,x-442,y-pivot,w,upper);
 // Foreshorten the low ground reflection without shrinking the airborne blast.
 if(h>upper)ctx.drawImage(im,0,upper,w,h-upper,x-442,0,w,(h-upper)*.62);
 ctx.restore();
}
function drawSpiritEffects(a){
 const t=a.elapsed;if(a.cutin||t<.48)return;
 for(let i=0;i<2;i++){
  const age=t-palmTimes[i],s=a.palms[i];
  if(!s){
   const q=palmPoint(a,i,t);
   drawQiSphere(q.x,q.y,94*Math.min(1,(t-.48)/.32),t,false,i?-a.dir:a.dir);
  }else if(age<palmTravel){
   const u=age/palmTravel,x=s.x+(s.endX-s.x)*u,y=s.y+(s.ground-32-s.y)*u*u;
   qiWake(s,u,false,t);
   drawQiSphere(x,y,94,t,false,a.dir);
  }else drawQiNova(s,age-palmTravel,.43,spiritBurstSize*.40,a.dir);
 }
 if(t<spiritLift)return;
 if(!a.shot){
  const progress=(t-spiritLift)/(spiritRelease-spiritLift),center=spiritChargeCenter(a,t);
  drawGatheringWisps(a,progress,center);
  drawQiSphere(center.x,center.y,spiritChargeSize(t),t,true,a.dir);
  return;
 }
 const s=a.shot;
 if(t<a.impactAtTime){
  const u=Math.min(1,(t-spiritRelease)/s.travel),f=u*(.58+.42*u);
  const compression=Math.max(0,(t-a.contactAt)/spiritCompression);
  const size=spiritChargeMax*(1-.67*compression);
  drawSpiritGroundLight(s,.54*f*f,244);
  if(compression<.99)qiWake(s,f,true,t);
  drawQiSphere(s.x+(s.endX-s.x)*f,s.y+(s.endY-s.y)*f+compression*(s.ground-s.endY)*.67,size,t,true,a.dir);
 }else drawQiNova(s,t-a.impactAtTime,spiritBurstDuration,spiritBurstSize,a.dir);
}

function orbitCardPose(deck,slot){
 const angle=deck.age*3+slot*Math.PI/5;
 return {x:p.x+Math.cos(angle)*65,y:p.y-58+Math.sin(angle)*34,
  angle:angle+Math.PI/2,colorRow:slot%2,age:deck.age};
}
function orbitTarget(x,y){
 let best=null;
 for(const m of mobs){
  if(!m.alive||m.hp<=0||Math.hypot(m.x-x,m.y-monsterHitHeight(m)/2-y)>540)continue;
  if(!best||m.hp>best.hp)best=m;
 }
 return best;
}
function fireOrbitCards(deck,all){
 const target=orbitTarget(p.x,p.y-58);
 if(!target)return false;
 const slots=deck.slots.splice(0,all?deck.slots.length:1);
 for(const slot of slots){
  projectiles.push({...orbitCardPose(deck,slot),kind:'orbitShot',target,life:1,amount:deck.amount});
 }
 if(!deck.slots.length)deck.life=0;
 leafSound.play(all?'cardSalvo':'cardWhistle');
 return true;
}
const orbitInterval=.3;
function updateOrbitDeck(deck,dt){
 deck.age+=dt;
 deck.timer+=dt;
 while(deck.slots.length&&deck.timer+1e-9>=orbitInterval){
  if(!fireOrbitCards(deck,false)){deck.timer=orbitInterval;break;}
  deck.timer=Math.max(0,deck.timer-orbitInterval);
 }
}
function randomCycloneTarget(){
 const candidates=mobs.filter(m=>m.alive&&m.hp>0);
 return candidates[Math.floor(Math.random()*candidates.length)];
}
function updateOrbitShot(card,dt){
 card.age+=dt;
 if(!card.target?.alive||card.target.hp<=0){
  card.target=card.kind==='cycloneShot'?randomCycloneTarget():orbitTarget(card.x,card.y)||orbitTarget(p.x,p.y-58);
  if(!card.target){card.life=0;return;}
 }
 const m=card.target,dx=m.x-card.x,dy=m.y-monsterHitHeight(m)/2-card.y;
 const distance=Math.hypot(dx,dy),step=480*dt;
 card.angle=Math.atan2(dy,dx);
 if(distance>step+4){
  card.x+=dx*step/distance;card.y+=dy*step/distance;return;
 }
 card.life=0;
 const cyclone=card.kind==='cycloneShot';
 leafSound.play('cardBurst');
 fx('orbitImpact',m.x,m.y-monsterHitHeight(m)/2,1,.30);
 addWildStacks(m,cyclone?1:2);
 damageMob(m,cyclone?'cardCyclone':'cardOrbit',Math.sign(dx)||p.dir,card.amount,0,false);
}

let cardTempoCount=0,cardTempoRemaining=0;
function cardTempoRank(){return isWildcard()?p.jobSkills?.cardTempo||0:0;}
function resetCardTempo(){cardTempoCount=0;cardTempoRemaining=0;}
function advanceCardTempo(){
 if(!cardTempoRank())return;
 if(cardTempoCount===9)leafSound.play('cardTempoReady');
 cardTempoCount=Math.min(10,cardTempoCount+1);
 if(cardTempoCount===10)cardTempoRemaining=10;
}
function tickCardTempo(dt){
 if(cardTempoRemaining<=0)return;
 cardTempoRemaining=Math.max(0,cardTempoRemaining-dt);
 if(!cardTempoRemaining)cardTempoCount=0;
}
function cardTempoSpeed(){return cardTempoRemaining>0&&cardTempoRank()?wildPercent('cardTempo',cardTempoRank())/100:1;}

function addWildStacks(source,count,canBounce=true){
 const before=source.cardStacks||0;
 source.cardStacks=before+count;
 if(!canBounce||!isWildcard()||!p.jobSkills.hiddenHand||before<5||Math.random()>=hiddenChance(p.jobSkills.hiddenHand)/100)return;
 const others=mobs.filter(m=>m!==source&&m.alive&&m.hp>0);
 const eligible=others.filter(m=>(m.cardStacks||0)<source.cardStacks);
 if(others.length&&!eligible.length)return;
 leafSound.play('cardRicochet');
 const target=eligible.length?eligible[Math.floor(Math.random()*eligible.length)]:source;
 const x=source.x,y=source.y-monsterHitHeight(source)*.5;
 const distance=Math.hypot(target.x-x,target.y-monsterHitHeight(target)*.5-y);
 projectiles.push({kind:'ricochetCard',x,y,startX:x,startY:y,target,self:target===source,
  age:0,duration:Math.max(.22,Math.min(.65,distance/650)),life:1,amount:basicPower()*wildPercent('hiddenHand',p.jobSkills.hiddenHand)/100});
}
function updateRicochet(card,dt){
 const m=card.target;
 if(!m.alive||m.hp<=0){card.life=0;return;}
 card.age+=dt;
 const t=Math.min(1,card.age/card.duration),arc=Math.sin(t*Math.PI);
 card.x=card.startX+(m.x-card.startX)*t+(card.self?Math.sin(t*2*Math.PI)*25:0);
 card.y=card.startY+(m.y-monsterHitHeight(m)*.5-card.startY)*t-arc*(card.self?68:32);
 if(t<1)return;
 card.life=0;
 addWildStacks(m,1,false);
 damageMob(m,'ricochetCard',Math.sign(m.x-card.startX)||p.dir,card.amount);
}
function drawRicochet(card){
 if(typeof Image==='undefined')return;
 const image=portraitLayer('ricochet-card','projectiles');
 if(!image.naturalWidth)return;
 ctx.save();ctx.translate(card.x,card.y);ctx.rotate(card.age*12*Math.PI);
 ctx.drawImage(image,-19,-19,38,38);ctx.restore();
}

const cycloneTravel=.20,cycloneDuration=4,cycloneTick=.2;
const cycloneWidth=327,cycloneHeight=255;
// World-space offsets stay on the same sides when the caster faces left.
const cycloneCardPorts=[[-.33,-.80],[-.48,-.45],[.33,-.80],[.48,-.45]];
function fireCycloneCards(storm){
 for(const [side,top] of cycloneCardPorts){
  const target=randomCycloneTarget();
  if(!target)return;
  const x=storm.x+side*cycloneWidth,y=storm.y+top*cycloneHeight;
  projectiles.push({kind:'cycloneShot',x,y,target,amount:storm.amount,life:1,age:0,colorRow:side<0?0:1,
   angle:Math.atan2(target.y-monsterHitHeight(target)/2-y,target.x-x)});
 }
}
function updateCardCyclone(storm,dt){
 storm.age+=storm.firstStep??dt;
 storm.firstStep=null;
 const elapsed=Math.min(cycloneDuration,storm.age-cycloneTravel);
 const due=Math.floor((elapsed+1e-8)/cycloneTick);
 while(storm.pulses<due){
  storm.pulses++;
  leafSound.play('cardCycloneWind');
  for(const m of mobs){
   if(!m.alive)continue;
   const h=monsterHitHeight(m);
   if(m.y-h>storm.y||m.y<storm.y-cycloneHeight)continue;
   const radius=cycloneWidth*.55;
   if(Math.abs(m.x-storm.x)>radius+monsterHitHalfWidth(m,h))continue;
   addWildStacks(m,1);
   const knock=m.knock;
   damageMob(m,'cardCyclone',storm.dir,storm.amount);
   if(m.alive)m.knock=knock;
  }
  if(storm.pulses%2===0)fireCycloneCards(storm);
 }
 if(storm.pulses===cycloneDuration/cycloneTick)storm.life=0;
}
function drawCardCyclone(storm){
 const elapsed=storm.age-cycloneTravel;
 if(elapsed<0){
  const t=storm.age/cycloneTravel;
  for(let i=-2;i<=2;i++){
   const x=storm.handX+(storm.x-storm.handX)*t;
   const y=storm.handY+(storm.y-90-storm.handY)*t+i*11*t-Math.sin(t*Math.PI)*12;
   drawWildcardCard({x,y,dir:storm.dir,colorRow:Math.abs(i)%2,age:storm.age});
  }
  return;
 }
 if(typeof Image==='undefined')return;
 const im=portraitLayer('card-cyclone','projectiles');
 if(!im.naturalWidth)return;
 const w=im.naturalWidth/4,h=im.naturalHeight/2,frame=Math.floor(elapsed*12)%8;
 const grow=.55+.45*Math.min(1,elapsed/.18);
 ctx.save();ctx.translate(storm.x,storm.y);ctx.scale(storm.dir,1);
 ctx.globalAlpha*=Math.max(0,Math.min(1,(cycloneDuration-elapsed)/.18));
 ctx.drawImage(im,frame%4*w,Math.floor(frame/4)*h,w,h,-cycloneWidth*grow/2,-cycloneHeight*grow,cycloneWidth*grow,cycloneHeight*grow);
 ctx.restore();
}

function selectDeadHandTarget(){
 let best=null;
 for(const m of mobs){
  if(!m.alive||!m.cardStacks)continue;
  if(!best||m.cardStacks>best.cardStacks||(m.cardStacks===best.cardStacks&&m.hp>best.hp))best=m;
 }
 return best;
}
const deadHandFrames=[0,0,1,2,3,3,4,4,5,5,5,6,6,7,7,8,9,9,9,10,10,11,11,11,11];
function drawDeadHand(a){
 if(typeof Image==='undefined')return;
 const t=a.elapsed,hand=t>=.95;
 if(t<.18||(t>=.92&&!hand))return;
 const image=portraitLayer(hand?'dead-hand':'dead-draw','projectiles');
 if(!image.naturalWidth)return;
 const w=image.naturalWidth/4,h=image.naturalHeight/(hand?3:1);
 let x=a.targetX,y=a.targetY,size,frame;
 if(hand){
  frame=deadHandFrames[Math.min(24,Math.floor((t-.95)*20+1e-8))];
  size=a.target.king?390:260;
 }else{
  frame=t<.38?0:t<.52?1:t<.66?2:3;
  const progress=Math.min(1,Math.max(0,(t-.38)/.14));
  x+=(p.x+44*a.dir-x)*progress;
  y-=a.target.king?118:42;
  y+=(p.y-76-y)*progress;
  size=frame===3?54:46;
 }
 ctx.save();ctx.translate(x,y);ctx.scale(a.dir,1);
 ctx.drawImage(image,frame%4*w,Math.floor(frame/4)*h,w,h,-size/2,-size,size,size);
 ctx.restore();
}

function randomHiddenTarget(source){
 const others=mobs.filter(m=>m!==source&&m.alive&&m.hp>0);
 if(others.length)return others[Math.floor(Math.random()*others.length)];
 return source.alive&&source.hp>0?source:null;
}
function releaseHiddenHand(source,count){
 const target=randomHiddenTarget(source);
 if(!target)return;
 const x=source.x,y=source.y-monsterHitHeight(source)*.54;
 projectiles.push({kind:'hiddenReturn',source,target,count,x,y,startX:x,startY:y,age:0,life:1,
  duration:.48,lift:65,colorRow:0,dir:p.dir,angle:0});
}
function updateHiddenReturn(card,dt){
 if(!card.target.alive){
  card.target=randomHiddenTarget(card.source);
  if(!card.target){card.life=0;return;}
  card.startX=card.x;card.startY=card.y;card.age=0;
 }
 const m=card.target;
 card.age+=dt;
 const t=Math.min(1,card.age/card.duration),dx=m.x-card.startX;
 const dy=m.y-monsterHitHeight(m)*.54-card.startY;
 card.x=card.startX+dx*t;
 card.y=card.startY+dy*t-card.lift*Math.sin(Math.PI*t);
 card.angle=Math.atan2(dy-card.lift*Math.PI*Math.cos(Math.PI*t),dx);
 if(t===1){card.life=0;addWildStacks(m,card.count,false);}
}

// Launch time and contact time share one clock for the visible deck and its hits.
const barrageFlight=.34;
const barrageLaunches=Array.from({length:52},(_,i)=>
 i===51?5.24:.24+4.72*i/50);
function selectCardBarrageTarget(){
 const radius=5*124*fieldArtScale.player;
 let target=null,nearest=Infinity;
 for(const m of mobs){
  if(!m.alive||m.hp<=0)continue;
  const distance=Math.hypot(m.x-p.x,m.y-p.y);
  if(distance>radius)continue;
  if(!target||m.hp>target.hp||(m.hp===target.hp&&distance<nearest)){
   target=m;nearest=distance;
  }
 }
 return target;
}
function beginCardBarrage(a,target,rank){
 const dir=Math.sign(target.x-p.x)||p.dir;
 Object.assign(a,{target,dir,hit:true,pulses:0,hits:0,duration:barrageLaunches[51]+barrageFlight+.42,cutin:true,wait:0,
  startX:p.x,endX:Math.max(35,Math.min(WORLD-35,target.x-dir*124)),
  amount:basicPower()*wildPercent('cardBarrage',rank)/100});
 p.dir=dir;
 playUltimateCutin(a,'assets/fighter/wildcard-'+(custom.gender==='female'?'female':'male')+'-fan.mp4');
}
function refreshBarrageTarget(a){
 if(a.target?.alive&&a.target.hp>0&&mobs.includes(a.target))return;
 a.target=selectCardBarrageTarget();
 if(a.target)p.dir=a.dir=Math.sign(a.target.x-p.x)||a.dir;
}
function updateCardBarrage(a){
 const approach=Math.min(1,a.elapsed/.24);
 p.x=a.startX+(a.endX-a.startX)*approach;
 refreshBarrageTarget(a);
 while(a.pulses<52&&a.elapsed>=barrageLaunches[a.pulses]+barrageFlight){
  a.pulses++;
  const m=a.target;
  if(!m)continue;
  a.hits++;
  addWildStacks(m,1,false);
  damageMob(m,'cardBarrage',a.dir,a.amount,0,false,(a.pulses%4)*10);
  if(a.pulses===52)leafSound.play('cardBurst');
  else if(a.pulses%4===1)leafSound.play('cardWhistle');
  if(!m.alive)refreshBarrageTarget(a);
 }
}
function drawCardBarrage(a){
 if(a.cutin)return;
 const t=a.elapsed,dir=a.dir;
 const tx=a.target?.x??p.x+160*dir,ty=a.target?a.target.y-monsterHitHeight(a.target)*.52:p.y-66;
 const sx=p.x+dir*25,sy=p.y-66;
 for(let i=0;i<52;i++){
  const u=(t-barrageLaunches[i])/barrageFlight;
  if(u<0||u>1)continue;
  const angle=i*2.39996,ace=i===51;
  const dx=ace?0:Math.cos(angle)*175*dir,dy=ace?-15:Math.sin(angle)*118;
  const arc=Math.sin(Math.PI*u);
  const x=sx+(tx-sx)*u+dx*arc,y=sy+(ty-sy)*u+dy*arc;
  const tangent=Math.atan2(ty-sy+Math.PI*dy*Math.cos(Math.PI*u),tx-sx+Math.PI*dx*Math.cos(Math.PI*u));
  ctx.save();ctx.translate(x,y);ctx.rotate(tangent);
  const trail=ctx.createLinearGradient(-36,0,0,0);
  trail.addColorStop(0,'transparent');trail.addColorStop(1,ace?'#ffe4a3':'#ef5851');
  ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(-36,0);ctx.lineTo(0,-3);ctx.lineTo(0,3);ctx.fill();ctx.restore();
  drawWildcardCard({x,y,angle:tangent,colorRow:i%2,age:u*barrageFlight},ace?1.5:1);
 }
 if(a.hits>0&&a.target){
  ctx.save();ctx.translate(tx,ty);
  if(a.pulses===52){
   const phase=Math.min(1,(t-barrageLaunches[51]-barrageFlight)/.42);
   ctx.save();ctx.globalAlpha=1-phase;ctx.scale(1+phase,1+phase);
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 92px serif';
   ctx.shadowColor='#ff394e';ctx.shadowBlur=16;ctx.lineWidth=4;ctx.strokeStyle='#ffdc92';
   ctx.strokeText('♠',0,0);ctx.fillStyle='#8b142e';ctx.fillText('♠',0,0);ctx.restore();
  }
  ctx.textAlign='center';ctx.font='bold 18px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#331622';ctx.fillStyle='#ffe8aa';
  const label=a.hits+' HIT';ctx.strokeText(label,0,-48);ctx.fillText(label,0,-48);ctx.restore();
 }
}

const grabRange=1040,grabVerticalReach=175,grabWindup=.10,grabPullDelay=.15;
function startZeroImpact(a){
 zeroImpactFX.prepare();
 const ledge=platforms.find(b=>Math.abs(b.y-p.y)<2&&p.x>=b.x-12&&p.x<=b.x+b.w+12);
 const edge=a.dir>0?(ledge?ledge.x+ledge.w:WORLD-35):(ledge?ledge.x:35);
 Object.assign(a,{duration:6.8,origin:p.x,floor:p.y,travel:Math.min(54,Math.max(0,(edge-p.x)*a.dir)),pulses:0});
 p.vx=0;p.vy=0;
}
function advanceZeroImpact(a){
 const slide=Math.max(0,Math.min(1,(a.elapsed-3.046)/.164));
 p.x=a.origin+a.dir*a.travel*slide*slide*(3-2*slide);p.y=a.floor;p.vy=0;
 if(a.elapsed<3.88)return;
 if(!a.victims){
  a.victims=mobs.filter(m=>{
   if(!m.alive)return false;
   const h=monsterHitHeight(m),w=monsterHitHalfWidth(m,h),dx=(m.x-a.origin)*a.dir;
   return dx>=-w&&dx<=W+w&&m.y>=p.y-360&&m.y-h<=p.y+115;
  }).sort((m,n)=>Math.abs(m.x-a.origin)-Math.abs(n.x-a.origin)).slice(0,12);
  breakerBlastContact(a.victims[0],a.dir);
 }
 while(a.pulses<7&&a.elapsed>=(a.pulses===0?3.88:3.97+.125*(a.pulses-1))){
  const hit=a.pulses++;
  for(const m of a.victims){
   if(!m.alive||!mobs.includes(m))continue;
   damageMob(m,'zeroImpact',a.dir,a.power*(hit===0?10:5),hit===0?.8:.18,false,(hit%3)*16);
   if(hit<6)m.knock=0;
  }
 }
}
function startBreakerSkill(a,rank){
 a.hit=true;a.power=basicPower();a.rank=rank;
 if(a.kind==='zeroImpact'){startZeroImpact(a);return;}
 if(a.kind==='twinImpact'){
  for(let page=0;page<10;page++)twinImpactSheet('eruption',page);
  for(let hit=0;hit<4;hit++)twinImpactSheet('punch',hit);
  const ledge=platforms.find(b=>Math.abs(b.y-p.y)<2&&p.x>=b.x-12&&p.x<=b.x+b.w+12);
  const end=a.dir>0?(ledge?ledge.x+ledge.w:WORLD-35):(ledge?ledge.x:35);
  const enemy=fighterTargets(a.dir,420,110,1)[0];
  const distance=enemy?Math.max(0,(enemy.x-p.x)*a.dir-65):245;
  a.origin=p.x;a.floor=p.y;a.dash=Math.max(0,Math.min(245,distance,(end-p.x)*a.dir));
  a.front=a.origin+a.dir*a.dash;a.back=Math.max(35,Math.min(WORLD-35,a.front-125*a.dir));
  const female=custom.gender==='female';
  a.impactX=a.back+(female?132:150)*a.dir;a.impactY=GROUND;
  for(const b of platforms)if(a.impactX>=b.x-12&&a.impactX<=b.x+b.w+12&&b.y>=a.floor-5)a.impactY=Math.min(a.impactY,b.y);
  a.wireDrop=female?32:43;a.duration=3.47;a.punches=0;return;
 }
 if(a.kind==='redline'){for(let page=0;page<8;page++)redlineSheet(page);a.duration=2.05;a.pins=0;leafSound.play('redlineSteam');leafSound.play('breakerClangHeavy');return;}
 if(a.kind==='homingMissile'){a.duration=1.62;a.shots=0;leafSound.play('breakerClang');return;}
 if(a.kind==='deadBolt'){a.duration=.80;leafSound.play('breakerDrive');return;}
 a.duration=2.5;a.phase='launch';a.phaseAt=0;a.x=p.x+32*a.dir;a.y=p.y-58;
 a.origin=a.x;a.originY=a.y;leafSound.play('breakerDrive');
}
function setGrabPhase(a,phase){
 a.phase=phase;a.phaseAt=a.elapsed;
}
function releaseGrab(a){
 a.target=null;a.fromX=a.x;a.fromY=a.y;setGrabPhase(a,'retract');
}
// Guardians keep their arena anchor. The breaker travels to them instead.
function grabAnchor(m){return m.king||m.boss||m.finaleBoss||m.storyBoss||m.roadBoss||m.albert||m.trialTarget}
function beginGrabPull(a){
 const m=a.target;
 a.self=Boolean(grabAnchor(m)||a.selfRequested);
 const mover=a.self?p:m;
 a.startX=mover.x;a.startY=mover.y;a.travel=Math.max(.16,Math.min(.48,Math.abs(m.x-p.x)/1450));
 setGrabPhase(a,'pull');leafSound.play('breakerClang');
}
function grabPose(a){
 const t=a.elapsed-a.phaseAt;
 if(a.phase==='launch')return Math.min(2,Math.floor(t/.065));
 if(a.phase==='hooked')return 3;
 if(a.phase==='pull')return (a.self?8:4)+Math.min(3,Math.floor(t/a.travel*4));
 return a.self?11:7;
}
function redlinePose(a){
 if(a.firedAt!=null){const t=a.elapsed-a.firedAt;return t<.08?6:t<.32?7:8;}
 return a.pins?2+a.pins:Math.min(2,Math.floor(a.elapsed/.12));
}
const redlinePins=[.36,.72,1.08],redlineWindow=.30;
function releaseRedline(a){
 a.firedAt=a.elapsed;
 a.perfect=a.elapsed>=redlinePins[2]&&a.elapsed<redlinePins[2]+redlineWindow;
 a.duration=a.elapsed+.52;
}
function redlineTargets(x,y,dir,reach,height){
 return mobs.filter(m=>m.alive&&segmentCrossesMonster(m,x,y,x+dir*reach,y,0,height));
}
function breakerMultiHit(candidates,limit,hits,interval,total,kind,dir,origin,stun,hold=false){
 const targets=candidates.sort((a,b)=>Math.abs(a.x-origin)-Math.abs(b.x-origin)).slice(0,limit);
 breakerBlastContact(targets[0],dir);
 const event={kind:'breakerPulse',targets,skill:kind,dir,origin,stun,hold,amount:Array.isArray(total)?total[0]:total/hits};
 for(let i=0;i<hits;i++){
  if(i===0)applyBreakerPulse(event,0);
  else jobEvents.push({...event,amount:Array.isArray(total)?total[i]:event.amount,delay:interval*i,index:i});
 }
}
function applyBreakerPulse(e,index){
 for(const m of e.targets){
  if(!m.alive)continue;
  const dir=e.skill==='twinImpact'&&!e.hold?Math.sign(m.x-e.origin)||e.dir:e.dir;
  damageMob(m,e.skill,dir,e.amount,e.stun,false,14*(index%3));
  if(e.hold)m.knock=0;
 }
}
// Frame-space bounds of the visible wave, sampled in 32-pixel strips across all 48 frames.
const redlineStrips=[[0,32,-67,49],[32,32,-65,52],[64,32,-85,55],[96,32,-79,66],[128,32,-101,79],[160,32,-105,82],[192,32,-120,93],[224,32,-130,102],[256,32,-153,108],[288,32,-146,110],[320,32,-166,121],[352,32,-175,122],[384,32,-178,117],[416,32,-179,116],[448,32,-168,125],[480,32,-176,133],[512,32,-187,140],[544,32,-193,132],[576,32,-196,141],[608,32,-229,144],[640,32,-233,150],[672,32,-231,169],[704,32,-222,172],[736,32,-231,172],[768,32,-232,165],[800,32,-232,174],[832,32,-237,173],[864,32,-237,171],[896,32,-239,172],[928,32,-240,160],[960,32,-233,151],[992,32,-204,145],[1024,32,-215,135],[1056,32,-185,98],[1088,32,-118,81],[1120,5,-33,-12]];
function redlineWaveTargets(wave){
 const {origin,scale}=redlinePlacement(wave);
 if(scale<=0)return [];
 return mobs.filter(m=>{
  if(!m.alive)return false;
  const height=monsterHitHeight(m),half=monsterHitHalfWidth(m,height)/scale;
  const center=(m.x-origin)*wave.dir/scale,feet=(m.y-wave.y)/scale;
  return redlineStrips.some(([x,width,top,bottom])=>
   center+half>=x&&center-half<=x+width&&feet>=top&&feet-height/scale<=bottom);
 });
}
function redlineImpact(a){
 const x=p.x+58*a.dir,y=p.y-51,width=a.perfect?382:200+36*a.pins;
 const wave={kind:'redlineWave',x,y,dir:a.dir,width,perfect:a.perfect,life:.80,max:.80};
 const targets=redlineWaveTargets(wave);
 const front=a.power*(430+20*a.rank)/100;
 const total=a.perfect?[front/2,front/2,a.power*(85+15*a.rank)/100]:
  a.power*(a.pins===2?306+14*a.rank:a.pins?190+10*a.rank:140+8*a.rank)/100;
 breakerMultiHit(targets,8,3,.12,total,'redline',a.dir,x,.20);
 jobFX.push(wave);
 leafSound.play(a.perfect?'redlineBurst':'breakerDetonate');
 if(a.perfect)jobEvents.push({kind:'redlineRubbleSound',delay:.24});
}
const twinFrames=[0,.10,.19,.36,.51,.68,.84,1.01,1.17,1.35,1.55,1.70,1.96,2.12,2.28,2.48];
function twinPose(t){return Math.max(0,twinFrames.findLastIndex(at=>at<=t));}
function advanceTwinImpact(a,previous){
 if(a.cutin)return;
 if(previous===0)leafSound.play('breakerDrive');
 const t=a.elapsed,progress=(start,length)=>Math.max(0,Math.min(1,(t-start)/length));
 const jump=progress(1.62,.43),drop=progress(2.12,.36);
 p.x=a.origin+a.dash*a.dir*progress(.14,.22)+(a.back-a.front)*jump;
 if(t<=2.68){
  p.y=a.floor-138*Math.sin(jump*Math.PI/2);
  p.y+=(a.impactY-a.wireDrop-(a.floor-138))*drop;p.vy=0;
 }
 if(t>2.68&&previous<=2.68)p.vy=0;
 const beats=[.36,.68,1.01,1.35];
 while(a.punches<4&&t>=beats[a.punches]){
  const index=a.punches++,x=a.front+52*a.dir,y=a.floor-58,w=240+index*35;
  jobFX.push({kind:'twinPunch',index,x,y,dir:a.dir,width:w,life:.32,max:.32});
  leafSound.play('twinPunchHit');
  const targets=redlineTargets(x,y,a.dir,w,68);
  breakerMultiHit(targets,5,2,.085,a.power*2*(240+10*a.rank)/100,'twinImpact',a.dir,x,.16,true);
 }
 if(previous<2.12&&t>=2.12)leafSound.play('breakerDrive');
 if(previous<2.48&&t>=2.48)leafSound.play('breakerClangHeavy');
 if(previous<2.60&&t>=2.60){
  fx('twinEruption',a.impactX,a.impactY,a.dir,1.04);leafSound.play('twinFinalBlast');
  const targets=mobs.filter(m=>m.alive&&Math.abs(m.x-a.impactX)<=700+monsterHitHalfWidth(m,monsterHitHeight(m))&&m.y>=a.impactY-580&&m.y-monsterHitHeight(m)<=a.impactY+24);
  breakerMultiHit(targets,12,8,.10,a.power*6,'twinImpact',a.dir,a.impactX,.38);
 }
}
function advanceBreakerSkill(a,previous){
 if(a.kind==='zeroImpact'){advanceZeroImpact(a);return;}
 if(a.kind==='twinImpact'){advanceTwinImpact(a,previous);return;}
 if(a.kind==='redline'){
  if(a.firedAt==null){
   while(a.pins<3&&a.elapsed>=redlinePins[a.pins]){a.pins++;leafSound.play('redlinePin'+a.pins);}
   if(a.elapsed>=1.68)releaseRedline(a);
  }
  if(a.firedAt!=null&&!a.impacted&&a.elapsed>=a.firedAt+.08){a.impacted=true;redlineImpact(a);}
  return;
 }
 if(a.kind==='homingMissile'){
  while(a.shots<36&&a.elapsed+1e-8>=.32+Math.floor(a.shots/3)*.1){fireBreakerMissile(a);a.shots++;}
  return;
 }
 if(a.kind==='groundUpper'){advanceGroundUpper(a);return;}
 if(a.kind==='deadBolt'){
  if(previous<.26&&a.elapsed>=.26){
   const target=fighterTargets(a.dir,155,100,1)[0];
   if(target){damageMob(target,'deadBolt',a.dir,a.power*breakerPct('deadBolt',a.rank,100,150)/100,.24);target.knock=0;}
  }
  if(previous<.48&&a.elapsed>=.48){
   const x=p.x+55*a.dir,y=p.y-70;
   leafSound.play('breakerDetonate');fx('deadBoltBlast',x,y,a.dir,.42);
   const targets=mobs.filter(m=>m.alive&&segmentCrossesMonster(m,x,y,x+breakerBlastReach*1.5*a.dir,y,0,breakerBlastHeight*.85));
   breakerBlastContact(targets[0],a.dir);
   for(const m of targets)damageMob(m,'deadBolt',a.dir,a.power*breakerPct('deadBolt',a.rank,200,350)/100,.18,false);
  }
  return;
 }
 const t=a.elapsed-a.phaseAt,m=a.target;
 if(m&&(!m.alive||!mobs.includes(m))){releaseGrab(a);return;}
 if(a.phase==='launch'){
  if(t<grabWindup)return;
  const distance=Math.min(grabRange,(t-grabWindup)*1650);
  const progress=(a.x-a.origin)*a.dir;
  let target=null,nearest=Infinity;
  for(const mob of mobs){
   if(!mob.alive||(mob.x-p.x)*a.dir<0)continue;
   const h=monsterHitHeight(mob),w=monsterHitHalfWidth(mob,h);
   const center=(mob.x-a.origin)*a.dir;
   if(center+w+24<progress||mob.y<a.originY-grabVerticalReach||mob.y-h>a.originY+grabVerticalReach)continue;
   const edge=Math.max(0,center-w-18);
   if(edge<=grabRange&&edge<nearest){target=mob;nearest=edge;}
  }
  a.x=a.origin+distance*a.dir;
  if(target){
   const aim=Math.max(target.y-monsterHitHeight(target)*.85,Math.min(target.y-monsterHitHeight(target)*.18,a.originY));
   a.y+=(aim-a.y)*Math.min(1,(distance-progress)/Math.max(1,nearest-progress));
  }
  if(!target||distance<nearest){if(distance>=grabRange)releaseGrab(a);return;}
  a.target=target;a.x=a.origin+a.dir*nearest;a.offsetX=a.x-target.x;a.offsetY=a.y-target.y;
  damageMob(a.target,'ironGrab',a.dir,a.power*(90+10*a.rank)/100,.12);a.target.knock=0;
  if(!a.target.alive){releaseGrab(a);return;}
  if(grabAnchor(a.target)||a.selfRequested)beginGrabPull(a);
  else setGrabPhase(a,'hooked');
  return;
 }
 if(a.phase==='retract'){
  const u=Math.min(1,t/.16);a.x=a.fromX+(p.x+32*a.dir-a.fromX)*u;a.y=a.fromY+(p.y-58-a.fromY)*u;
  if(u===1)a.duration=a.elapsed;return;
 }
 a.x=m.x+a.offsetX;a.y=m.y+a.offsetY;
 let pullTime=t;
 if(a.phase==='hooked'){
  if(t<grabPullDelay)return;
  beginGrabPull(a);
  pullTime=t-grabPullDelay;
  a.phaseAt-=pullTime;
 }
 const u=Math.min(1,pullTime/a.travel),ease=u*u*(3-2*u);
 const space=monsterHitHalfWidth(m,monsterHitHeight(m))+30;
 const mover=a.self?p:m,goalX=a.self?m.x-a.dir*space:p.x+a.dir*space;
 const goalY=a.self?Math.min(GROUND,m.y):p.y;
 mover.x=Math.max(35,Math.min(WORLD-35,a.startX+(goalX-a.startX)*ease));
 mover.y=a.startY+(goalY-a.startY)*ease;
 if(a.self)p.vy=0;
 else {m.knock=0;a.x=m.x+a.offsetX;a.y=m.y+a.offsetY;}
 if(u===1){
  if(!a.self){m.home=m.x;m.base=Math.min(GROUND,...platforms.filter(b=>m.x>=b.x&&m.x<=b.x+b.w&&b.y>=m.y-2).map(b=>b.y));m.y=m.base;m.stun=.25;}
  if(a.self){grabFollowTarget=m;grabFollowSeconds=.55;}
  releaseGrab(a);
  if(a.upperBuffered)castJobSkill('groundUpper');
 }
}
function drawIronGrab(a){
 const hx=p.x+32*a.dir,hy=p.y-58,dx=(a.x-hx)*a.dir,dy=a.y-hy;
 const t=a.elapsed-a.phaseAt;
 if(a.phase==='launch'&&t<.10)return;
 const sag=a.phase==='pull'?8*Math.max(0,1-t/.06):0;
 ctx.save();ctx.translate(hx,hy);ctx.scale(a.dir,1);
 ctx.beginPath();
 for(let i=0;i<=40;i++){
  const u=i/40,wave=a.phase==='launch'?8*Math.sin(u*12-t*30):0;
  const y=dy*u+(wave+sag)*Math.sin(Math.PI*u);
  if(i)ctx.lineTo(dx*u,y);else ctx.moveTo(0,0);
 }
 ctx.strokeStyle='#332c30';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#bcb2a3';ctx.lineWidth=2;ctx.stroke();
 const fist=portraitLayer('iron-fist','projectiles'),particles=portraitLayer('iron-particles','projectiles');
 if(fist?.naturalWidth)ctx.drawImage(fist,dx-5,dy-13,42,26);
 if(particles?.naturalWidth){
  const stamp=(row,frame,x,y,w,h)=>ctx.drawImage(particles,frame*64,row*64,64,64,x,y,w,h);
  const frame=Math.floor(t*22)%3;
  if(a.phase==='launch'){stamp(0,frame,-12,-22,45,37);stamp(1,frame,dx*.43-10,dy*.43-25,29,32);}
  if(a.phase==='pull'&&t<.09)stamp(0,frame,dx-14,dy-22,40,32);
  if(a.phase==='pull')stamp(2,frame,a.self?-30:dx-30,(a.self?0:dy)+35,65,32);
 }
 ctx.restore();
}

let pistonStacks=0,pistonSeconds=0,grabFollowTarget=null,grabFollowSeconds=0;
function pistonRank(){return isBreaker()?(p.jobSkills?.pistonDrive||0):0;}
function buildPistonStack(){
 const rank=pistonRank();
 if(rank){pistonStacks=Math.min(9+rank,pistonStacks+1);pistonSeconds=10;}
}
function tickBreakerState(dt){
 pistonSeconds=Math.max(0,pistonSeconds-dt);
 if(!pistonSeconds)pistonStacks=0;
 grabFollowSeconds=Math.max(0,grabFollowSeconds-dt);
 if(!grabFollowSeconds)grabFollowTarget=null;
}
function chooseUpperTarget(){
 if(grabFollowTarget?.alive&&mobs.includes(grabFollowTarget))return grabFollowTarget;
 const floor=platforms.filter(b=>p.x>=b.x&&p.x<=b.x+b.w&&b.y>=p.y-8).reduce((y,b)=>Math.min(y,b.y),GROUND);
 let best=null,bestScore=Infinity;
 for(const m of mobs){
  const dx=(m.x-p.x)*p.dir,dy=Math.abs(m.y-p.y);
  if(!m.alive||dx<0||dx>840||dy>380)continue;
  const score=(Math.abs((m.base??m.y)-floor)<12?0:1200)+Math.hypot(dx,dy);
  if(score<bestScore){best=m;bestScore=score;}
 }
 return best;
}
// Final uppercut only. Keep the ground pivot in the full 780x752 frame when trimming.
const upperFrames=[[20,505,533,222],[20,450,533,277],[20,351,546,376],[20,271,696,457],[20,199,714,528],[20,137,714,590],[20,99,714,628],[20,66,714,661],[20,49,714,678],[20,45,714,682],[20,38,714,689],[20,30,718,697],[20,26,723,701],[20,23,738,704],[20,21,739,706],[20,20,741,707],[20,20,746,707],[20,21,748,706],[20,22,747,705],[20,25,745,702],[20,27,740,700],[20,37,740,690],[22,37,738,690],[22,37,738,690],[25,37,735,690],[27,37,733,689],[28,37,732,689],[28,37,732,688],[32,37,728,687],[48,37,712,682],[48,37,712,681],[48,38,712,680],[48,38,712,680],[48,40,712,678],[48,41,712,677],[48,36,712,682],[48,47,712,671],[48,41,712,677],[48,35,711,683],[48,31,711,687],[49,45,710,673],[49,45,710,671],[49,78,710,636],[51,87,708,626],[52,69,707,644],[69,54,690,659],[74,52,679,661],[93,49,652,664]];
const upperDuration=48/60;
const upperWidth=390*2,upperHeight=376*2;
const upperPivotX=upperWidth*238/650,upperPivotY=upperHeight*587/650;
const upperFrameImage=i=>portraitLayer(String(i),'breaker-upper');
let upperWarmup=false;
function prepareGroundUpper(){
 if(upperWarmup||!isBreaker()||typeof Image==='undefined')return;
 upperWarmup=true;
 let next=0;
 async function decode(){
  while(next<upperFrames.length&&isBreaker()){
   const im=upperFrameImage(next++);
   try{await im.decode?.();}catch{ /* Draw from the cached image when available. */ }
  }
 }
 Promise.all([decode(),decode(),decode()]).finally(()=>{upperWarmup=false;});
}
function drawUpperEruption(f,t){
 const i=Math.max(0,Math.min(47,Math.floor(t*48+1e-6)));
 const [left,top,w,h]=upperFrames[i];
 const x=left-upperPivotX,y=top-upperPivotY;
 const edge=f.x+(f.dir<0?-x-w:x);
 if(edge>cam+W||edge+w<cam)return;
 const im=upperFrameImage(i);
 if(!im?.naturalWidth)return;
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
 ctx.drawImage(im,x,y,w,h);ctx.restore();
}
function upperCameraShift(a){
 if(!isBreaker())return 0;
 const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
 // Start the camera lift during the last scrape, return with the settling rubble.
 if(a?.kind==='groundUpper'&&!a.finished){
  return Math.max(0,H-56-a.floor)*smooth((a.elapsed-a.finish+.25)/.32);
 }
 for(const f of jobFX){
  if(f.kind!=='upperEruption')continue;
  const age=f.max-f.life;
  return Math.max(0,H-56-f.y)*smooth((age+.25)/.32)*smooth(f.life/.32);
 }
 return 0;
}
function startGroundUpper(a,m){
 prepareGroundUpper();
 a.target=m;a.contactX=m.x;a.linked=m===grabFollowTarget;grabFollowTarget=null;grabFollowSeconds=0;
 a.dir=Math.sign(m.x-p.x)||p.dir;p.dir=a.dir;
 a.startX=p.x;a.startY=p.y;a.floor=m.king?GROUND:(m.base??m.y);
 a.space=Math.min(70,monsterHitHalfWidth(m,monsterHitHeight(m))*.63+16);
 a.entry=a.linked?0:Math.max(.16,Math.min(.48,Math.hypot(m.x-p.x,a.floor-p.y)/1600));
 a.dragStart=a.entry;a.finish=a.entry+.60;a.duration=a.finish+.34;
 a.scrapes=0;a.power=basicPower();p.vy=0;
 leafSound.play(a.linked?'breakerClang':'breakerDrive');
}
function upperPose(a){
 const t=a.elapsed;
 if(t<a.entry)return Math.min(3,Math.floor(t/a.entry*4));
 if(t<a.dragStart+.09)return a.linked?7:8;
 if(t<a.finish-.10)return 8+Math.floor((t-a.dragStart)*15)%4;
 if(t<a.finish)return t<a.finish-.05?12:13;
 return t<a.finish+.20?14:15;
}
function groundUpperTargets(a,back,front,height){
 const targets=mobs.filter(m=>{
  if(!m.alive)return false;
  const h=monsterHitHeight(m),half=monsterHitHalfWidth(m,h),dx=(m.x-a.contactX)*a.dir;
  return dx+half>=-back&&dx-half<=front&&m.y>=a.floor-height&&m.y-h<=a.floor+8;
 });
 const distance=m=>Math.hypot(m.x-a.contactX,m.y-a.floor);
 return targets.sort((l,r)=>Number(r===a.target)-Number(l===a.target)||distance(l)-distance(r)).slice(0,5);
}
function advanceGroundUpper(a){
 const m=a.target,t=a.elapsed;
 if(a.finished)return;
 if(m?.alive&&mobs.includes(m))a.contactX=m.x;
 else a.target=null;
 const clampX=x=>Math.max(36,Math.min(WORLD-36,x));
 if(t<a.entry){
  const u=t/a.entry;p.x=clampX(a.startX+(a.contactX-a.dir*a.space-a.startX)*u);
  p.y=a.startY+(a.floor-a.startY)*u;p.vy=0;return;
 }
 if(a.dragX==null){
  a.dragX=clampX(a.contactX-a.dir*a.space);
  const ledge=platforms.find(b=>b.y===a.floor&&a.contactX>=b.x&&a.contactX<=b.x+b.w);
  const limit=a.dir>0?(ledge?ledge.x+ledge.w-12:WORLD-36):(ledge?ledge.x+12:36);
  a.distance=a.target&&grabAnchor(m)?0:Math.max(0,Math.min(235,(limit-a.contactX)*a.dir));
  fx('upperContact',a.contactX,a.floor,a.dir,.20);
 }
 const u=Math.min(1,(t-a.entry)/.50);
 const anchored=a.target&&grabAnchor(m);
 p.x=clampX(anchored?m.x-a.dir*a.space:a.dragX+a.dir*a.distance*u);p.y=a.floor;p.vy=0;
 a.contactX=anchored?m.x:clampX(p.x+a.dir*a.space);
 if(a.target&&!anchored){m.x=a.contactX;m.y=a.floor;m.knock=0;m.home=m.x;m.base=a.floor;}
 const pulses=Math.min(3,1+Math.floor((t-a.entry)/.18));
 while(a.scrapes<pulses){
  a.scrapes++;leafSound.play('groundScrape');
  for(const enemy of groundUpperTargets(a,145,32,80)){
   damageMob(enemy,'groundUpper',a.dir,a.power*(45+5*a.rank)/100,.14,false);
   if(enemy===a.target)enemy.knock=0;
  }
 }
 if(t>=a.finish){
  a.finished=true;fx('upperEruption',a.contactX,a.floor,a.dir,upperDuration);leafSound.play('groundBurst');
  const targets=groundUpperTargets(a,296,484,720);
  breakerBlastContact(targets[0],a.dir);
  for(const enemy of targets){
   damageMob(enemy,'groundUpper',a.dir,a.power*(335+15*a.rank)/100,.40,false);
   if(grabAnchor(enemy))enemy.knock=0;
  }
 }
}
function drawUpperSheet(name,frame,x,y,dir,w,h,anchor){
 const im=portraitLayer(name,'projectiles');if(!im?.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 ctx.drawImage(im,(frame%4)*256,Math.floor(frame/4)*256,256,256,-anchor*w,-h,w,h);ctx.restore();
}

function missileTarget(){
 const living=mobs.filter(m=>m.alive);
 return living.find(m=>m.king)||living[Math.floor(Math.random()*living.length)];
}
function homingPose(t){
 if(t<.32)return Math.floor(t/.08);
 if(t>=1.50)return t<1.56?10:11;
 return 4+Math.floor((t-.32)*20+1e-8)%6;
}
function fireBreakerMissile(a){
 const target=missileTarget(),dir=a.dir,x=p.x+dir*51,y=p.y-68;
 const spread=(a.shots%3-1)*.24;
 projectiles.push({kind:'homingMissile',target,x,y,dir,angle:(dir>0?0:Math.PI)+spread,age:0,life:5,amount:a.power*(48+2*a.rank)/100,lead:a.shots%3===0});
 if(a.shots%3===0){fx('homingFlash',x+dir*18,y+6,dir,.06);leafSound.play('missileLaunch');}
}
function updateBreakerMissile(r,dt){
 r.age+=dt;r.life-=dt;
 if(!r.target?.alive||!mobs.includes(r.target))r.target=missileTarget();
 const m=r.target;
 const tx=m?.x??r.x+r.dir*90,ty=m?m.y-monsterHitHeight(m)*.5:r.y;
 const dx=tx-r.x,dy=ty-r.y,d=Math.hypot(dx,dy),speed=760+Math.min(440,r.age*800);
 const aim=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(aim-r.angle),Math.cos(aim-r.angle));
 r.angle+=Math.sign(delta)*Math.min(Math.abs(delta),dt*(r.age<.075?1:11));
 if(r.lead&&!r.flightSound&&r.age>=.055){r.flightSound=true;leafSound.play('missileFlight');}
 if(m&&d<=speed*dt+9){
  const nearby=mobs.filter(other=>other.alive&&other!==m).map(other=>{
   const h=monsterHitHeight(other);
   return {other,distance:Math.hypot(Math.max(0,Math.abs(tx-other.x)-monsterHitHalfWidth(other,h)),Math.max(0,other.y-h-ty,ty-other.y))};
  }).filter(hit=>hit.distance<=85).sort((a,b)=>a.distance-b.distance);
  breakerBlastContact(m,r.dir);
  for(const enemy of [m,...nearby.slice(0,2).map(hit=>hit.other)])damageMob(enemy,'homingMissile',r.dir,r.amount,.08,false);
  fx('homingBurst',tx,ty,r.dir,.31);leafSound.play('missileImpact');r.life=0;return;
 }
 r.x+=Math.cos(r.angle)*speed*dt;r.y+=Math.sin(r.angle)*speed*dt;
}
function drawMissilePart(row,frame,x,y,width,height,angle=0){
 const art=portraitLayer('homing-missile','projectiles');if(!art?.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.drawImage(art,Math.min(5,frame)*128,row*128,128,128,-width/2,-height/2,width,height);ctx.restore();
}
function drawHomingFrame(kind,frame,x,y,size,angle=0){
 if(x<cam-size||x>cam+W+size||y<-size||y>H+size)return;
 const art=portraitLayer('breaker-homing-'+kind,'projectiles');
 if(!art?.naturalWidth)return;
 const cell=art.naturalWidth/4;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.drawImage(art,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,
  -size*(kind==='flight'?.71:.5),-size/2,size,size);
 ctx.restore();
}
function drawBreakerMissile(r){
 // Ease the visual origin from the larger gauntlet back to the original path.
 const fade=Math.max(0,1-r.age/.065);
 drawHomingFrame('flight',Math.floor(r.age*36)%12,r.x+18*r.dir*fade,r.y+6*fade,68,r.angle);
}

// Azure dragon. Captured regular foes follow the wave; bosses stay anchored.
function startAzureDragon(a,rank){
 const room=a.dir>0?WORLD-30-p.x:p.x-30;
 const reach=Math.min(560,Math.max(0,room));
 const height=Math.min(290,Math.max(64,p.y-94));
 Object.assign(a,{duration:3,hit:true,ox:p.x,oy:p.y,reach,height,rank,power:basicPower(),targets:new Map(),pulse:0});
 p.vx=0;leafSound.play('dragonGather');
}
const azurePulses=[.54,.71,.88,1.05,1.22,1.39,1.62,1.89,2.13,2.30];
function azureProgress(t){return Math.min(1,Math.max(0,(t-.45)/1.04));}
function azureRise(t){return Math.min(1,Math.max(0,(t-1.49)/.81));}
function azureMove(a,t){
 const u=azureProgress(t),v=azureRise(t),drop=Math.min(1,Math.max(0,(t-2.30)/.48));
 for(const [m,b] of a.targets){
  if(m.king||m.boss||m.kingMinion||b.dead||!m.alive||t>2.8)continue;
  m.knock=0;m.stun=Math.max(m.stun||0,.06);
  m.x=b.x+(a.ox+a.dir*(a.reach*u+b.offset)-b.x)*Math.min(1,Math.max(0,(t-b.time)/.17));
  m.x=Math.max(25,Math.min(WORLD-25,m.x));
  m.y=b.y+(a.oy-a.height*.83-b.y)*v*(1-drop*drop);
  if(drop===1)m.y=b.y;
 }
}
function azureRelease(a){
 for(const [m,b] of a.targets)if(!m.king&&!m.boss&&!m.kingMinion)m.y=b.y;
}
function advanceAzureDragon(a){
 if(!a.slam&&a.elapsed>=.45){a.slam=true;leafSound.play('dragonBreak');}
 while(a.pulse<10&&a.elapsed>=azurePulses[a.pulse]){
  const i=a.pulse++,t=azurePulses[i],u=azureProgress(t),v=azureRise(t);
  azureMove(a,t);
  const x=a.ox+a.dir*a.reach*u,y=a.oy-58-(a.height-58)*v;
  const radius=i===9?196:i<6?110:125;
  for(const m of mobs){
   if(a.targets.size>=10)break;
   if(!m.alive||a.targets.has(m)||(m.x-a.ox)*a.dir< -25)continue;
   const h=monsterHitHeight(m),w=monsterHitHalfWidth(m,h);
   if(Math.abs(m.x-x)>radius+w||m.y<y-radius||m.y-h>y+radius)continue;
   a.targets.set(m,{x:m.x,y:m.y,time:t,offset:-(a.targets.size%5)*13});
  }
  const pct=azurePercent(a.rank,i<6?0:i<9?1:2);
  for(const [m,b] of a.targets){
   if(!m.alive||b.dead)continue;
   damageMob(m,'qiDragon',a.dir,a.power*pct/100,.18,false,(i%3)*15);
   if(!m.alive){b.dead=true;m.y=b.y;}
  }
  if(i===6)leafSound.play('dragonRise');
  if(i===9)leafSound.play('dragonBurst');
 }
 azureMove(a,a.elapsed);
 if(a.elapsed>=2.78&&!a.released){azureRelease(a);a.released=true;}
}

// Source canvases: ground 800, flight 2048, nova 1024. Draw directly at screen scale.
const azureArt=new Map();
function azureImage(name){
 if(typeof Image==='undefined')return null;
 if(!azureArt.has(name)){const im=new Image();im.src='assets/fighter/dragon-'+name+'.webp';azureArt.set(name,im);}
 return azureArt.get(name);
}
function azureImages(){return ['poses','head','icon','tail','ground','nova'].map(azureImage).filter(Boolean);}
function azureGlow(g,x,y,r,color='#04caff'){
 if(r<=0)return;
 const c=g.createRadialGradient(x,y,0,x,y,r);
 c.addColorStop(0,'#f1ffff');c.addColorStop(.18,'#8effff');c.addColorStop(.47,color+'b0');c.addColorStop(1,color+'00');
 g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r);
}
function drawAzurePose(g,x,y,scale,a){
 const im=azureImage('poses');if(!im?.naturalWidth)return drawQiPose(g,x,y,scale,false,null);
 const f=Math.min(23,Math.floor(a.elapsed*24/1.6)),k=[0,1,2,3,4,4,5,6,6,7,7,8,8,8,9,9,9,10,10,10,11,11,11,11][f];
 const row=(custom.gender==='female'?2:0)+Math.floor(k/6);
 const h=124*scale/.85,unit=h/230;
 g.save();g.translate(x,y);g.scale(a.dir*unit,unit);
 g.imageSmoothingEnabled=true;
 g.drawImage(im,k%6*256,row*256,256,256,-128,-[245,244,245,244][row],256,256);
 if(f>0&&f<16){
  const hand=[[0,0],[50,-81],[58,-104],[62,-158],[64,-204],[64,-204],[72,-62],[51,-6],[50,-6],[51,-5],[51,-5],[35,-6],[35,-6],[35,-6],[52,-22],[52,-22]][f];
  azureGlow(g,...hand,18+Math.min(6,f)*5+Math.sin(f*1.4)*8);
 }
 if(f>=16&&f<23){g.globalAlpha*=1-(f-16)/7;azureGlow(g,47,-42-(f-16)*9,32);}
 g.restore();return true;
}
function azureStroke(g,path,color,width){
 g.beginPath();for(const [x,y] of path)g.lineTo(x,y);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function azureBolt(g,x,y,X,Y,phase,w){
 const line=[[x,y]];
 for(let j=1;j<11;j++){
  const u=j/11,n=Math.sin(phase*12+j*38.22)*Math.sin(Math.PI*u)*.095;
  line.push([x+(X-x)*u-(Y-y)*n,y+(Y-y)*u+(X-x)*n]);
 }
 line.push([X,Y]);azureStroke(g,line,'#197bff88',w*5);azureStroke(g,line,'#26eeff',w*2);azureStroke(g,line,'#efffff',w);
}
// Keep the stone fragments and forked lightning independent of the painted core.
function azureBlast(g,index,ground){
 const im=azureImage(ground?'ground':'nova'),u=index/(ground?24:36),tau=Math.PI*2;
 const front=1-(1-u)**4,decay=Math.min(1,(1-u)*2.45);
 g.save();g.globalAlpha*=decay;
 if(ground){
  const lateral=.26+.74*(1-(1-u)**6),up=.17+.83*Math.sin(Math.min(1,u*2.2)*Math.PI*.81);
  g.save();g.scale(lateral,1);
  for(let s of [-1,1])for(let i=0;i<3;i++){
   const y=i*7-5;
   azureStroke(g,[[0,0],[39*s,y+4],[74*s,y-3],[111*s,y+4],[(180-i*25)*s,y-1]],'#0563bd88',7-i);
   azureStroke(g,[[0,0],[39*s,y+4],[74*s,y-3],[111*s,y+4],[(180-i*25)*s,y-1]],'#c0ffff',2);
  }
  g.restore();
  if(im?.naturalWidth){
   const w=392*lateral,h=190*up;
   g.drawImage(im,-w/2,-h*.86,w,h);
  }
  for(let j=0;j<32;j++){
   const s=j%2?1:-1,b=.5+.5*Math.sin(j*172.8),x=s*(20+front*(54+124*b));
   const y=-Math.sin(u*Math.PI)*(.4+.6*Math.cos(j*1.74)**2)*156;
   g.save();g.translate(x,y);g.rotate(j+u*(j%3+3)*s);
   const k=(1-u)*(3+j%8);
   g.fillStyle=j%3?'#203355':'#ffdf80';g.beginPath();g.moveTo(-k,-.5*k);g.lineTo(.15*k,-k);g.lineTo(k,.2*k);g.lineTo(-k*.4,k*.7);g.fill();
   azureStroke(g,[[-k,-k*.5],[k*.15,-k],[k,k*.2]],'#95faff',1.6);g.restore();
  }
  azureGlow(g,0,-15,64*(1-u)**3);
 }else{
  const r=50+187*front;
  for(let j=0;j<9;j++){
   const th=j*tau/9+.14*Math.sin(j*93)+u*.23;
   const end=r*(.8+.2*Math.cos(j*8)**2);
   azureBolt(g,Math.cos(th)*r*.24,Math.sin(th)*r*.24,Math.cos(th)*end,Math.sin(th)*end,index*.06+j,2.6*(1-u));
  }
  if(im?.naturalWidth){
   g.save();g.rotate(.29*u);const w=2*r;
   g.drawImage(im,-r,-r,w,w);
   g.globalCompositeOperation='lighter';g.globalAlpha*=.55*(1-u);
   g.rotate(-1.37*u);g.scale(.54+u*.32,.54+u*.32);g.drawImage(im,-r,-r,w,w);g.restore();
  }
  for(let j=0;j<65;j++){
   const angle=j*2.39996+.1*u,dist=(.6+.4*Math.sin(j*31)**2)*(50+196*(1-(1-u)**2));
   const x=Math.cos(angle),y=Math.sin(angle),l=(1-u)**2*(16+j%6*6);
   azureStroke(g,[[x*(dist-l),y*(dist-l)],[x*dist,y*dist]],j%3?'#adfcff':'#ffdf75',.8+(j%4)*(1-u));
  }
  azureGlow(g,0,0,91*(1-u)**3);
 }
 g.restore();
}
// Integrate the direction along a fixed-length spine so the scales never stretch on turns.
function azureFlight(g,a,index){
 const t=.45+index/24,head=azureImage('head'),body=azureImage('tail');
 const u=azureProgress(t),v=azureRise(t),z=Math.min(1,(index+1)/5)*(1+.09*v);
 const x=22+(a.reach-22)*u+Math.sin(2*Math.PI*v)*Math.min(46,a.reach*.15)*(1-v);
 const y=-17-72*(1-(1-Math.min(1,u*4))**3)-Math.sin(u*Math.PI*3)*31-(a.height-89)*v;
 const theta=.14*Math.sin(7*u)-1.36*Math.sin(Math.min(1,v*1.7)*Math.PI/2);
 const length=Math.min(455,Math.max(90,a.reach*.82))*(1-.17*v),n=88,step=length/n;
 const shown=Math.min(n,Math.floor((index+1)*3.85));
 let px=x+z*(-43*Math.cos(theta)-4*Math.sin(theta)),py=y+z*(-43*Math.sin(theta)+4*Math.cos(theta));
 const path=[[px,py]];
 for(let i=1;i<=shown;i++){
  const d=i/n,follow=Math.max(0,Math.min(1,(d-.05)*4.4)),lag=Math.max(0,Math.min(1,(v-d*.87)*1.85));
  const wave=.78*Math.sin(9.2*d-8.7*u-6.4*v+.95)+.24*d*Math.sin(14*d-index*.32);
  let angle=theta+(wave-1.27*lag-theta)*follow*follow*(3-2*follow);
  const floorTurn=Math.max(0,Math.min(1,(py+112)/88));
  angle+=(.54-angle)*floorTurn*floorTurn;
  px-=step*Math.cos(angle);py-=step*Math.sin(angle);
  path.push([px,py]);
 }
 g.save();g.globalAlpha*=Math.min(1,(48-index)/5);
 g.lineCap='round';g.lineJoin='round';
 if(body?.naturalWidth){
  const sw=body.naturalWidth/n,sh=body.naturalHeight;
  for(let i=shown;i>0;i--){
   const [bx,by]=path[i],[fx,fy]=path[i-1],d=i/n;
   const w=Math.hypot(fx-bx,fy-by),h=164*z*(.69+.31*Math.min(1,d*6))*(.96+.04*Math.sin(index*.5-d*8));
   g.save();g.translate(bx,by);g.rotate(Math.atan2(fy-by,fx-bx));
   if(shown<n)g.globalAlpha*=Math.min(1,(shown-i+1)/6);
   g.drawImage(body,(n-i)*sw,0,sw,sh,-1.25,-h*(.46+.052*d),w+2.55,h);
   g.restore();
  }
 }
 for(let j=0;j<shown-10;j+=16){
  const [bx,by]=path[j],[fx,fy]=path[j+10],h=(1-j/n)*31;
  azureBolt(g,bx,by-h,fx,fy-h,index*.1+j,.82);
 }
 for(let j=0;j<shown;j+=2){
  const [bx,by]=path[j],p=j*47+index*.15;
  g.fillStyle=j%6?'#96fcff':'#ffdc81';
  g.fillRect(bx+Math.cos(p)*28,by+Math.sin(p)*47,2.4,2.4);
 }
 g.translate(x,y);g.rotate(theta);g.scale(z,z);
 g.save();g.globalAlpha*=.35;azureGlow(g,0,0,103);g.restore();
 if(head?.naturalWidth)g.drawImage(head,-107,-68,218,109);
 g.restore();
}
function drawAzureEffects(g,a){
 const t=a.elapsed;
 if(a.ox+Math.max(0,a.reach*a.dir)+260<cam||a.ox+Math.min(0,a.reach*a.dir)-260>cam+W)return;
 g.save();g.translate(a.ox,a.oy);g.scale(a.dir,1);g.imageSmoothingEnabled=true;
 if(t<.45){
  for(let j=0;j<12;j++){const angle=j*2.4+t*9,r=84*(1-t/.45);azureGlow(g,25+Math.cos(angle)*r,-70+Math.sin(angle)*r,5+j%4);}
 }
 if(t>=.45&&t<1.05){g.save();g.translate(31,-3);azureBlast(g,Math.min(23,Math.floor((t-.45)*40)),true);g.restore();}
 if(t>=.45&&t<2.45)azureFlight(g,a,Math.min(47,Math.floor((t-.45)*24)));
 if(t>=2.3&&t<3){g.translate(a.reach,-a.height);azureBlast(g,Math.min(35,Math.floor((t-2.3)*36/.7)),false);}
 g.restore();
}

