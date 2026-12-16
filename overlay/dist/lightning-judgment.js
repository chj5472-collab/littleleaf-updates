'use strict';

const lightningJudgmentSpec={duration:2.08,circleAt:.38,leaderAt:1.15,impactAt:1.29,effectEnd:2.04,targetLimit:8,shockDuration:4};
const lightningCastStarts=[0,.18,.34,.52,.76,1.15,1.43,1.75];
const lightningStrikeStarts=[0,.075,.14,.22,.34,.49,.60,.72];

function selectLightningTargets(){
 return elementalTargets(p.x,p.y,Infinity,lightningJudgmentSpec.targetLimit,glacierVisible);
}
function lightningTargetPresent(m){return !!m?.alive&&mobs.includes(m)&&glacierVisible(m);}
function lightningPlacement(m){
 const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
 return {x:m.x,y:m.y,emissionY:m.y-height-48,ringSize:Math.max(106,Math.min(260,halfWidth*2.7+40))};
}
function startLightningJudgment(a,targets=selectLightningTargets()){
 const victims=[...new Set(targets)].filter(lightningTargetPresent).slice(0,lightningJudgmentSpec.targetLimit)
  .map((m,index)=>({m,index,...lightningPlacement(m),struck:false,cancelled:false}));
 a.duration=lightningJudgmentSpec.duration;a.impactAt=lightningJudgmentSpec.impactAt;
 a.lightningJudgment={victims,released:false,chargePlayed:false};
 for(const victim of victims)queueElementFx({phase:'lightningTarget',victim,cast:a.lightningJudgment,dir:a.dir},lightningJudgmentSpec.effectEnd);
}
function advanceLightningJudgment(a){
 const cast=a.lightningJudgment;
 if(!cast||cast.chargePlayed||a.elapsed<lightningJudgmentSpec.circleAt)return;
 cast.chargePlayed=true;
 if(cast.victims.some(v=>!v.cancelled&&lightningTargetPresent(v.m)))leafSound.play('lightningCharge');
}
function releaseLightningJudgment(a,rank){
 const cast=a.lightningJudgment;
 if(!cast||cast.released)return;
 cast.released=true;
 const amount=basicPower()*elementalPercent('lightningJudgment',rank)/100;
 let hits=0;
 for(const victim of cast.victims){
  if(victim.cancelled||!lightningTargetPresent(victim.m)){victim.cancelled=true;continue;}
  // Lock the bolt to the actual contact point; only the later shock follows knockback.
  Object.assign(victim,lightningPlacement(victim.m));victim.struck=true;
  damageMob(victim.m,'lightningJudgment',a.dir,amount,0,false);
  applyElementalShock(victim.m);hits++;
 }
 if(hits){leafSound.play('lightningStrike');leafSound.play('hit');}
}
function applyElementalShock(m){
 return applyElementalStatus(m,'volt');
}
function tickElementalShock(dt){
 tickElementalStatuses(dt);
}
function clearElementalShocks(){
 for(const m of mobs){
  delete m.elementalShock;
  if(m.elementalStates){delete m.elementalStates.volt;if(!Object.keys(m.elementalStates).length)delete m.elementalStates;}
 }
}
function lightningJudgmentFrame(a){
 return Math.max(0,Math.min(7,lightningCastStarts.findLastIndex(start=>start<=a.elapsed)));
}
function advanceLightningJudgmentFx(f){
 if(f.phase!=='lightningTarget')return false;
 const v=f.victim;
 if(v.cancelled){f.life=0;return true;}
 if(!f.cast.released){
  if(!lightningTargetPresent(v.m)){v.cancelled=true;f.life=0;}
  else Object.assign(v,lightningPlacement(v.m));
 }else if(!v.struck){v.cancelled=true;f.life=0;}
 return true;
}
function lightningSmooth(value){const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);}
function drawLightningJudgmentFx(f,t){
 if(f.phase!=='lightningTarget')return false;
 const v=f.victim;if(v.cancelled)return true;
 if(!f.cast.released&&!lightningTargetPresent(v.m))return true;
 const placement=f.cast.released?v:lightningPlacement(v.m);
 const {x,y,emissionY,ringSize}=placement,age=f.max*t;
 const opening=lightningSmooth((age-lightningJudgmentSpec.circleAt)/.30);
 const closing=1-lightningSmooth((age-1.68)/.36);
 const circle=portraitLayer('lightning-circle','elemental-master');
 if(opening*closing>0&&circle?.complete&&circle.naturalWidth){
  ctx.save();ctx.globalAlpha*=opening*closing;ctx.translate(x,emissionY);
  ctx.scale(1,.34);ctx.rotate(age*.9+v.index*.09);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(circle,-ringSize/2,-ringSize/2,ringSize,ringSize);ctx.restore();
 }
 const boltAge=age-lightningJudgmentSpec.leaderAt;
 if(boltAge>=0&&boltAge<.89){
  const sheet=portraitLayer('fx-lightning-strike','elemental-master');
  if(sheet?.complete&&sheet.naturalWidth){
   const frame=Math.max(0,Math.min(7,lightningStrikeStarts.findLastIndex(start=>start<=boltAge)));
   const scale=(y-emissionY)/370,alpha=1-lightningSmooth((boltAge-.72)/.17);
   ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;
   // This strip uses rectangular 424×552 cells; its width is never inferred from its height.
   ctx.drawImage(sheet,frame*424,0,424,552,x-212*scale,emissionY-105*scale,424*scale,552*scale);
   ctx.restore();
  }
 }
 return true;
}
function drawElementalShocks(){
 if(!mobs.some(m=>m.alive&&m.elementalShock))return;
 const sheet=portraitLayer('fx-lightning-shock','elemental-master');
 if(!sheet?.complete||!sheet.naturalWidth)return;
 for(const m of mobs){
  const state=m.elementalShock;
  if(!state||!m.alive||!glacierVisible(m))continue;
  const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
  const width=Math.max(110,halfWidth*3.8),drawHeight=Math.max(104,height*1.40);
  const frame=Math.floor(state.elapsed/.10)%8;
  const alpha=lightningSmooth(state.elapsed/.08)*lightningSmooth(state.remaining/.32);
  ctx.save();ctx.globalAlpha*=alpha*.88;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sheet,frame*444,0,444,444,m.x-width/2,elementAimY(m)-drawHeight/2,width,drawHeight);
  ctx.restore();
 }
}
