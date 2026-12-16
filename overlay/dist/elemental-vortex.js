'use strict';

const elementalVortexSpec={
 duration:2.5,fps:36/2.5,frames:36,scale:.75*1.5,targetLimit:12,
 cellWidth:1024,cellHeight:1024,anchorY:650,centerY:635,centerAhead:160,
 drawWidth:600,drawHeight:580,groundPixelY:850,hitWidth:540,screenMargin:12,
 riseTimes:[5,7,9,11,13,15,17].map(n=>n/12),slamTime:23/12
};
const elementalVortexPoses=[0,0,1,1,2,2,2,3,3,3,3,3,4,4,4,4,4,4,4,5,5,5,6,6,6,7,7,7,0,0];
const elementalVortexElements=['fire','ice','earth','volt'];
// Logical source bounds follow the rising columns; world scale is 1.5 times the original.
// The first pulses cannot hit high above fragments that have not risen there yet.
const elementalVortexRiseTops=[455,365,275,205,205,205,205];
const elementalVortexBeats=[
 {at:0,sound:'vortexGate'},
 ...elementalVortexSpec.riseTimes.map((at,index)=>({
  at,phase:'rise',index,
  ...(index===0?{sound:'vortexRise'}:{})
 })),
 {at:14/12,sound:'vortexGather'},
 {at:19/12,sound:'vortexFall'},
 {at:elementalVortexSpec.slamTime,phase:'slam',sound:'vortexImpact'}
].sort((a,b)=>a.at-b.at);

function beginElementalVortex(a,rank){
 const learned=1;
 const power=basicPower();
 Object.assign(a,{duration:elementalVortexSpec.duration,impactAt:elementalVortexSpec.slamTime,hit:true,
  cutin:true,wait:0,originX:p.x,originY:p.y,dir:a.dir<0?-1:1});
 const spec=elementalVortexSpec,half=spec.drawWidth*spec.scale/2+spec.screenMargin;
 const desired=a.originX+a.dir*spec.centerAhead;
 // Clamp at the actual map boundary, not the current screen, so the effect and hits never separate.
 const centerX=WORLD>=2*half?Math.max(half,Math.min(WORLD-half,desired)):WORLD/2;
 a.elementalVortex={map:p.map,rank:learned,scale:spec.scale,centerX,
  targets:new Set(),nextBeat:0,cancelled:false,
  riseDamage:power*vortexRisePercent/100,slamDamage:power*vortexSlamPercent/100};
 // Warm all nine atlas pages during the cinematic; look for a loaded neighbor if a page is late.
 for(const image of elementalVortexAssets())image?.decode?.().catch(()=>{});
 p.vx=0;p.vy=0;
 const gender=custom.gender==='female'?'female':'male';
 playUltimateCutin(a,'assets/elemental-master/'+gender+'-vortex-cutin.mp4');
}

function elementalVortexActive(a){
 const cast=a?.elementalVortex;
 return !!cast&&!cast.cancelled&&a===action&&started&&p.hp>0&&cast.map===p.map&&
  isElementalMaster()&&p.equipment?.weapon==='distanceStaff';
}

function elementalVortexBounds(a,beat){
 const spec=elementalVortexSpec,scale=a.elementalVortex.scale;
 const center=a.elementalVortex.centerX,half=spec.hitWidth*scale/2;
 const left=center-half,right=center+half;
 const top=beat.phase==='slam'?320:elementalVortexRiseTops[beat.index];
 return {left:Math.min(left,right),right:Math.max(left,right),
  top:a.originY+(top-spec.anchorY)*scale,bottom:a.originY+(725-spec.anchorY)*scale};
}

function elementalVortexContact(a,m,bounds){
 if(!m?.alive||!mobs.includes(m))return false;
 const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
 return m.x+halfWidth>=bounds.left&&m.x-halfWidth<=bounds.right&&
  m.y>=bounds.top&&m.y-height<=bounds.bottom;
}

function strikeElementalVortex(a,beat){
 const cast=a.elementalVortex,bounds=elementalVortexBounds(a,beat);
 const centerX=cast.centerX;
 const centerY=a.originY+(elementalVortexSpec.centerY-elementalVortexSpec.anchorY)*cast.scale;
 const distance=m=>Math.hypot(m.x-centerX,elementAimY(m)-centerY);
 const victims=mobs.filter(m=>elementalVortexContact(a,m,bounds)&&
  (cast.targets.has(m)||cast.targets.size<elementalVortexSpec.targetLimit))
  .sort((l,r)=>distance(l)-distance(r));
 const amount=beat.phase==='slam'?cast.slamDamage:cast.riseDamage;
 const struck=new Set();let hits=0;
 for(const m of victims){
  if(!elementalVortexActive(a))break;
  // A dead target still occupies its cast slot. Later pulses can accept newcomers
  // only while fewer than twelve different monsters have actually been hit.
  if(struck.has(m)||!elementalVortexContact(a,m,bounds)||
   (!cast.targets.has(m)&&cast.targets.size>=elementalVortexSpec.targetLimit))continue;
  struck.add(m);cast.targets.add(m);
  damageMob(m,'elementalVortex',a.dir,amount,0,false);
  for(const element of elementalVortexElements)applyElementalStatus(m,element,amount);
  hits++;
 }
 if(hits)leafSound.play('hit');
}

function advanceElementalVortex(a){
 const cast=a?.elementalVortex;if(!cast)return;
 if(!elementalVortexActive(a)){
  cast.cancelled=true;
  a.duration=Math.min(a.duration,Math.max(0,a.elapsed));
  return;
 }
 if(a.cutin)return;
 const elapsed=Math.max(0,Math.min(elementalVortexSpec.duration,a.elapsed));
 // One monotonic event cursor retains every contact when a slow frame spans
 // several beats and prevents repeated update calls from replaying a hit or cue.
 while(cast.nextBeat<elementalVortexBeats.length&&
  elementalVortexBeats[cast.nextBeat].at<=elapsed+1e-9){
  if(!elementalVortexActive(a)){cast.cancelled=true;break;}
  const beat=elementalVortexBeats[cast.nextBeat++];
  if(beat.sound)leafSound.play(beat.sound);
  if(beat.phase)strikeElementalVortex(a,beat);
 }
}

function elementalVortexFrameTime(frame){
 const spec=elementalVortexSpec;
 return frame<28?frame*spec.slamTime/28:spec.slamTime+(frame-28)*(spec.duration-spec.slamTime)/8;
}
function elementalVortexFrameSample(a){
 const spec=elementalVortexSpec,elapsed=a?.cutin?0:Math.max(0,Math.min(spec.duration,Number(a?.elapsed)||0));
 // Frame 28 is the impact keyframe. All 28 preceding cells are reached, with no skipped cell.
 const progress=elapsed<spec.slamTime?28*elapsed/spec.slamTime:28+8*(elapsed-spec.slamTime)/(spec.duration-spec.slamTime);
 const position=Math.min(spec.frames-1,Math.max(0,progress));
 const first=Math.floor(position+1e-9),next=Math.min(spec.frames-1,first+1);
 const mix=Math.max(0,Math.min(1,position-first));
 const fade=Math.max(0,Math.min(1,(spec.duration-elapsed)/.14));
 return {first,next,mix,opacity:fade*fade*(3-2*fade)};
}
function elementalVortexEffectFrame(a){return elementalVortexFrameSample(a).first;}
function elementalVortexArtBounds(a){
 const spec=elementalVortexSpec,scale=a.elementalVortex.scale,half=spec.drawWidth*scale/2;
 const top=a.originY-spec.groundPixelY/spec.cellHeight*spec.drawHeight*scale;
 return {left:a.elementalVortex.centerX-half,right:a.elementalVortex.centerX+half,top,bottom:top+spec.drawHeight*scale};
}
function elementalVortexCameraX(a,normal){
 const b=elementalVortexArtBounds(a),pad=elementalVortexSpec.screenMargin;
 return Math.max(0,Math.min(WORLD-W,Math.max(b.right-W+pad,Math.min(b.left-pad,normal))));
}
function elementalVortexCameraShift(a){
 if(!a?.elementalVortex||a.cutin||!elementalVortexActive(a))return 0;
 const b=elementalVortexArtBounds(a),pad=elementalVortexSpec.screenMargin;
 const shift=Math.max(0,Math.min(pad-b.top,H-pad-b.bottom));
 const smooth=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
 return shift*smooth(a.elapsed/.24)*smooth((a.duration-a.elapsed)/.18);
}

function elementalVortexFrame(a){
 // Existing eight character poses retain their original timing independently of the 36 VFX cells.
 const elapsed=a?.cutin?0:Math.max(0,Number(a?.elapsed)||0);
 return elementalVortexPoses[Math.min(elementalVortexPoses.length-1,Math.floor(elapsed*12))];
}

function elementalVortexAssets(){
 return Array.from({length:9},(_,page)=>portraitLayer('vortex-reborn-'+page,'elemental-master'));
}

let elementalVortexBlendCanvas=null;
function elementalVortexCell(frame){
 const image=portraitLayer('vortex-reborn-'+Math.floor(frame/4),'elemental-master');
 return image?.complete&&image.naturalWidth?{image,slot:frame%4}:null;
}
function elementalVortexNearestCell(frame){
 for(let offset=0;offset<elementalVortexSpec.frames;offset++){
  for(const candidate of offset?[frame-offset,frame+offset]:[frame]){
   if(candidate<0||candidate>=elementalVortexSpec.frames)continue;
   const cell=elementalVortexCell(candidate);if(cell)return cell;
  }
 }
 return null;
}
function drawElementalVortex(a){
 if(a?.cutin||!elementalVortexActive(a))return false;
 const spec=elementalVortexSpec,cast=a.elementalVortex,sample=elementalVortexFrameSample(a);
 const first=elementalVortexCell(sample.first)||elementalVortexNearestCell(sample.first);
 if(!first)return false;
 const next=sample.mix>1e-6?elementalVortexCell(sample.next):null;
 const y=-spec.groundPixelY/spec.cellHeight*spec.drawHeight;
 ctx.save();ctx.translate(cast.centerX,a.originY);ctx.scale(a.dir*cast.scale,cast.scale);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalAlpha*=sample.opacity;
 if(next&&sample.next!==sample.first){
  // Premultiplied-alpha cross-dissolve in a small reusable canvas: no opacity valley,
  // black transition, doubled bright core, or jump when the atlas page changes.
  if(!elementalVortexBlendCanvas){elementalVortexBlendCanvas=document.createElement('canvas');elementalVortexBlendCanvas.width=spec.cellWidth;elementalVortexBlendCanvas.height=spec.cellHeight;}
  const blend=elementalVortexBlendCanvas.getContext('2d');
  if(blend){
   blend.clearRect(0,0,spec.cellWidth,spec.cellHeight);blend.save();
   blend.globalCompositeOperation='source-over';blend.globalAlpha=1-sample.mix;
   blend.drawImage(first.image,first.slot*spec.cellWidth,0,spec.cellWidth,spec.cellHeight,0,0,spec.cellWidth,spec.cellHeight);
   blend.globalCompositeOperation='lighter';blend.globalAlpha=sample.mix;
   blend.drawImage(next.image,next.slot*spec.cellWidth,0,spec.cellWidth,spec.cellHeight,0,0,spec.cellWidth,spec.cellHeight);blend.restore();
   ctx.drawImage(elementalVortexBlendCanvas,-spec.drawWidth/2,y,spec.drawWidth,spec.drawHeight);
  }else ctx.drawImage(first.image,first.slot*spec.cellWidth,0,spec.cellWidth,spec.cellHeight,-spec.drawWidth/2,y,spec.drawWidth,spec.drawHeight);
 }else ctx.drawImage(first.image,first.slot*spec.cellWidth,0,spec.cellWidth,spec.cellHeight,-spec.drawWidth/2,y,spec.drawWidth,spec.drawHeight);
 ctx.restore();return true;
}
