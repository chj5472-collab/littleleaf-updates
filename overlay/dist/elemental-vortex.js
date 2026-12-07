'use strict';

const elementalVortexSpec={
 duration:2.5,fps:12,frames:30,scale:.75,targetLimit:12,
 cellWidth:1024,cellHeight:768,anchorX:180,anchorY:650,centerX:690,centerY:635,
 riseFrames:[6,8,10,12,14,16,18],slamFrame:24
};
const elementalVortexPoses=[0,0,1,1,2,2,2,3,3,3,3,3,4,4,4,4,4,4,4,5,5,5,6,6,6,7,7,7,0,0];
const elementalVortexElements=['fire','ice','earth','volt'];
// Source-pixel bounds follow the visible rising columns, then the grounded impact.
// The first pulses cannot hit high above fragments that have not risen there yet.
const elementalVortexRiseTops=[455,365,275,205,205,205,205];
const elementalVortexBeats=[
 {at:0,sound:'vortexGate'},
 ...elementalVortexSpec.riseFrames.map((frame,index)=>({
  at:(frame-1)/elementalVortexSpec.fps,phase:'rise',index,
  ...(index===0?{sound:'vortexRise'}:{})
 })),
 {at:14/12,sound:'vortexGather'},
 {at:19/12,sound:'vortexFall'},
 {at:23/12,phase:'slam',sound:'vortexImpact'}
].sort((a,b)=>a.at-b.at);

function beginElementalVortex(a,rank){
 const learned=Math.max(1,Math.min(6,Math.floor(Number(rank)||1)));
 const power=basicPower();
 Object.assign(a,{duration:elementalVortexSpec.duration,impactAt:23/12,hit:true,
  cutin:true,wait:0,originX:p.x,originY:p.y,dir:a.dir<0?-1:1});
 a.elementalVortex={map:p.map,rank:learned,scale:elementalVortexSpec.scale,
  targets:new Set(),nextBeat:0,cancelled:false,
  riseDamage:power*(80+20*learned)/100,slamDamage:power*(700+150*learned)/100};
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
 const left=a.originX+a.dir*(420-spec.anchorX)*scale;
 const right=a.originX+a.dir*(960-spec.anchorX)*scale;
 const top=beat.phase==='slam'?320:elementalVortexRiseTops[beat.index];
 return {left:Math.min(left,right),right:Math.max(left,right),
  top:a.originY+(top-spec.anchorY)*scale,bottom:a.originY+(725-spec.anchorY)*scale};
}

function elementalVortexContact(a,m,bounds){
 if(!m?.alive||!mobs.includes(m)||(m.x-a.originX)*a.dir<=0)return false;
 const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
 return m.x+halfWidth>=bounds.left&&m.x-halfWidth<=bounds.right&&
  m.y>=bounds.top&&m.y-height<=bounds.bottom;
}

function strikeElementalVortex(a,beat){
 const cast=a.elementalVortex,bounds=elementalVortexBounds(a,beat);
 const centerX=a.originX+a.dir*(elementalVortexSpec.centerX-elementalVortexSpec.anchorX)*cast.scale;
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

function elementalVortexEffectFrame(a){
 const elapsed=a?.cutin?0:Math.max(0,Number(a?.elapsed)||0);
 return Math.min(elementalVortexSpec.frames-1,Math.floor(elapsed*elementalVortexSpec.fps));
}

function elementalVortexFrame(a){return elementalVortexPoses[elementalVortexEffectFrame(a)];}

function elementalVortexAssets(){
 return [0,1,2,3].map(page=>portraitLayer('vortex-'+page,'elemental-master'));
}

function drawElementalVortex(a){
 if(a?.cutin||!elementalVortexActive(a))return false;
 const frame=elementalVortexEffectFrame(a),slot=frame%8;
 const image=portraitLayer('vortex-'+Math.floor(frame/8),'elemental-master');
 if(!image?.complete||!image.naturalWidth)return false;
 const spec=elementalVortexSpec,scale=a.elementalVortex.scale;
 ctx.save();ctx.translate(a.originX,a.originY);ctx.scale(a.dir*scale,scale);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,slot%4*spec.cellWidth,Math.floor(slot/4)*spec.cellHeight,
  spec.cellWidth,spec.cellHeight,-spec.anchorX,-spec.anchorY,spec.cellWidth,spec.cellHeight);
 ctx.restore();return true;
}
