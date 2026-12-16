'use strict';

const seasonCrownSpec={duration:10,speed:760,targetLimit:4,size:108};

// The stored order is the visible left-to-right order, independent of facing.
// Older characters only have the bit mask, so append their missing entries in legacy order.
function seasonCrownElements(){
 const mask=(p.crownMask|0)&15,order=[];
 for(const element of Array.isArray(p.crownOrder)?p.crownOrder:[]){
  const index=burstElements.indexOf(element);
  if(index>=0&&(mask&(1<<index))&&!order.includes(element))order.push(element);
 }
 for(let i=0;i<burstElements.length;i++)if((mask&(1<<i))&&!order.includes(burstElements[i]))order.push(burstElements[i]);
 return order;
}
function seasonCrownBoostTime(){
 return Number.isFinite(p.crownBoostRemaining)?Math.max(0,Math.min(seasonCrownSpec.duration,p.crownBoostRemaining)):0;
}
function resetSeasonCrown(){
 p.crownMask=0;p.crownOrder=[];p.crownBoostRemaining=0;
}
function initializeSeasonCrownState(){
 if(!seasonCrownRank()){resetSeasonCrown();return;}
 const order=seasonCrownElements(),legacy=!Object.hasOwn(p,'crownBoostRemaining');
 p.crownOrder=order;p.crownMask=order.reduce((mask,element)=>mask|(1<<burstElements.indexOf(element)),0);
 if(order.length===4){
  // Only old saves without a timer receive a fresh activation. A saved expiry is final.
  const remaining=legacy?seasonCrownSpec.duration:seasonCrownBoostTime();
  if(remaining>0)p.crownBoostRemaining=remaining;
  else resetSeasonCrown();
 }else p.crownBoostRemaining=0;
}
function tickSeasonCrown(dt){
 if(!seasonCrownRank()){
  if(p.crownMask||p.crownBoostRemaining)resetSeasonCrown();
  return;
 }
 const remaining=seasonCrownBoostTime();if(!remaining)return;
 p.crownBoostRemaining=Math.max(0,remaining-Math.max(0,dt));
 if(p.crownBoostRemaining<=1e-9){resetSeasonCrown();save();}
}
function chargeSeasonCrown(element){
 const index=burstElements.indexOf(element);
 if(!seasonCrownRank()||index<0||seasonCrownBoostTime()>0)return false;
 const order=seasonCrownElements(),fresh=!order.includes(element);
 if(fresh)order.push(element);
 p.crownMask=((p.crownMask|0)&15)|(1<<index);p.crownOrder=order;
 if(fresh&&order.length===4)p.crownBoostRemaining=seasonCrownSpec.duration;
 return fresh;
}
function prepareSeasonCrownPrism(a){
 initializeSeasonCrownState();
 a.crownElements=seasonCrownRank()?seasonCrownElements():[];
 a.crownOrbit=seasonCrownBoostTime()>0&&a.crownElements.length===4;
 a.crownLaunched=false;
}
function advanceSeasonCrownPrism(a){
 if(a.crownLaunched||a.elapsed<prismHitTimes[0])return !!a.crownOrbit;
 if(a.crownOrbit&&seasonCrownBoostTime()<=0){
  // Expiry during the windup restores an ordinary beam; airborne circles are independent.
  a.crownOrbit=false;a.crownElements=[];
 }
 if(!a.crownOrbit){
  a.crownLaunched=true;
  const order=seasonCrownElements(),element=a.crownElements?.[0];
  if(element&&seasonCrownBoostTime()<=0&&order[0]===element){
   order.shift();p.crownOrder=order;
   p.crownMask=order.reduce((mask,el)=>mask|(1<<burstElements.indexOf(el)),0);
   // The attack keeps its captured element until its final refraction, even on a miss.
   save();
  }else a.crownElements=[];
  return false;
 }
 a.crownLaunched=true;a.prismTicks=3;
 const scale=fieldArtScale.player,dir=a.dir<0?-1:1;
 const [dx,dy]=custom.gender==='female'?[86,123]:[84,122],unit=124*scale/205;
 const x=p.x+dir*dx*unit,y=p.y-dy*unit;
 const distance=Math.max(1,a.prismRange-(x-p.x)*dir),speed=seasonCrownSpec.speed;
 queueElementFx({phase:'crownOrbit',x,y,originX:p.x,dir,distance,speed,
  range:a.prismRange,size:seasonCrownSpec.size*scale,amount:a.prismPower*3,
  elements:[...a.crownElements],hitSet:new Set()},distance/speed);
 leafSound.play('staffBoltLaunch');
 return true;
}
function refractSeasonCrown(a,primary,y){
 const elements=a.crownElements??(seasonCrownRank()?seasonCrownElements():[]);
 if(!elements.length||elements.length===4)return;
 const element=elements[0],amount=basicPower()*elementalPercent('seasonCrown',seasonCrownRank())/100;
 // The source beam and every split carry the same leftmost charged element.
 applyElementalStatus(primary,element,a.prismPower*3);
 const nearby=elementalTargets(primary.x,primary.y,340,seasonCrownSpec.targetLimit,m=>m!==primary);
 for(let i=0;i<seasonCrownSpec.targetLimit;i++){
  const m=nearby[i],angle=(i-1.5)*.48;
  queueElementFx({phase:'crownRay',element,x:primary.x,y,
   endX:m?.x??primary.x+a.dir*115*Math.cos(angle),endY:m?elementAimY(m):y+115*Math.sin(angle)},.29);
  if(m?.alive){damageMob(m,'seasonCrown',a.dir,amount,0,false);applyElementalStatus(m,element,amount);}
 }
 leafSound.play('element-'+element);
}
function advanceSeasonCrownFx(f,dt){
 if(f.phase!=='crownOrbit')return false;
 const age=Math.max(0,f.max-f.life),from=Math.min(f.distance,age*f.speed);
 const to=Math.min(f.distance,(age+Math.max(0,dt))*f.speed);
 if(to<=from||f.hitSet.size>=seasonCrownSpec.targetLimit)return true;
 const x0=f.x+f.dir*from,x1=f.x+f.dir*to,padding=f.size*.31;
 const targets=mobs.filter(m=>{
  const forward=(m.x-f.originX)*f.dir;
  return m.alive&&forward>0&&forward<=f.range&&!f.hitSet.has(m)&&
   segmentCrossesMonster(m,x0,f.y,x1,f.y,padding,padding);
 }).sort((l,r)=>(l.x-r.x)*f.dir);
 let struck=false;
 for(const m of targets){
  if(f.hitSet.size>=seasonCrownSpec.targetLimit)break;
  f.hitSet.add(m);struck=true;
  const x=m.x,y=elementAimY(m);
  damageMob(m,'basic',f.dir,f.amount,0,false);
  for(const element of f.elements)applyElementalStatus(m,element,f.amount);
  queueElementFx({phase:'crownOrbitImpact',x,y,elements:f.elements,size:f.size*.68},.24);
 }
 if(struck)leafSound.play('staffBoltImpact');
 return true;
}
function drawSeasonCrownRune(x,y,size,rotation,elements,alpha=1){
 ctx.save();ctx.translate(x,y);ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;
 const circle=portraitLayer('earth-circle','elemental-master');
 ctx.save();ctx.rotate(rotation);
 if(circle?.complete&&circle.naturalWidth)ctx.drawImage(circle,-size/2,-size/2,size,size);
 ctx.strokeStyle='#fff3c1';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,size*.32,0,Math.PI*2);ctx.stroke();
 ctx.restore();
 for(let i=0;i<4;i++){
  const element=elements[i],angle=rotation-Math.PI/2+i*Math.PI/2;
  const ex=Math.cos(angle)*size*.34,ey=Math.sin(angle)*size*.34;
  ctx.strokeStyle=elementColors[element];ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(ex,ey);ctx.stroke();
  // Each symbol keeps its readable face while the four cardinal positions orbit the center.
  drawElementalStatusIcon(element,ex,ey,size*.40);
 }
 ctx.fillStyle='#fff9df';ctx.beginPath();ctx.arc(0,0,size*.045,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawSeasonCrownFx(f,t){
 if(f.phase==='crownOrbit'){
  const age=f.max*t,x=f.x+f.dir*Math.min(f.distance,age*f.speed);
  const alpha=Math.min(1,age/.045,(f.max-age)/.07);
  drawSeasonCrownRune(x,f.y,f.size,age*Math.PI*3*f.dir,f.elements,Math.max(0,alpha));
  return true;
 }
 if(f.phase==='crownOrbitImpact'){
  for(let i=0;i<4;i++){
   const angle=-Math.PI/2+i*Math.PI/2,reach=f.size*(.12+.42*t);
   ctx.save();ctx.globalAlpha*=1-t;
   elementalArt(f.elements[i],1,f.x+Math.cos(angle)*reach,f.y+Math.sin(angle)*reach,f.size*(.45+.35*t));
   ctx.restore();
  }
  return true;
 }
 return false;
}
function drawSeasonCrystals(){
 const elements=seasonCrownElements();if(!elements.length)return;
 const remaining=seasonCrownBoostTime(),scale=fieldArtScale.player,spacing=30*scale,y=p.y-164*scale;
 for(let i=0;i<elements.length;i++){
  const x=p.x+(i-(elements.length-1)/2)*spacing;
  drawElementalStatusIcon(elements[i],x,y+Math.sin(time*3+i)*1.5,40*scale);
  if(i===0&&!remaining){
   ctx.save();ctx.strokeStyle=elementColors[elements[i]];ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(x-8*scale,y+17*scale);ctx.lineTo(x+8*scale,y+17*scale);ctx.stroke();ctx.restore();
  }
 }
 if(remaining){
  const width=116*scale,top=y+19*scale;
  ctx.save();ctx.fillStyle='#213a40';ctx.fillRect(p.x-width/2,top,width,4*scale);
  ctx.fillStyle='#ffdc88';ctx.fillRect(p.x-width/2,top,width*remaining/seasonCrownSpec.duration,3*scale);
  ctx.font='600 '+Math.max(11,Math.round(13*scale))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=3;ctx.strokeStyle='#213a40';
  const label=remaining.toFixed(1)+'s';ctx.strokeText(label,p.x,y-24*scale);ctx.fillText(label,p.x,y-24*scale);
  ctx.restore();
 }
}
