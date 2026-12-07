'use strict';

const elementalStatusSpec={
 fire:{duration:3,label:'불',color:'#ff9b58'},
 earth:{duration:4,label:'돌',color:'#e0b477'},
 ice:{duration:4,label:'얼음',color:'#a7f1ff'},
 volt:{duration:4,label:'감전',color:'#ffe78a'}
};

const elementalStatusIconCells={fire:[0,0],ice:[1,0],earth:[0,1],volt:[1,1]};
function drawElementalStatusIcon(element,x,y,size,remaining=null){
 const cell=elementalStatusIconCells[element];if(!cell||typeof Image==='undefined')return;
 const atlas=portraitLayer('status-elements','elemental-master');
 if(!atlas?.complete||!atlas.naturalWidth){elementalArt(element,0,x,y,size);return;}
 const width=atlas.naturalWidth/2,height=atlas.naturalHeight/2;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(atlas,cell[0]*width,cell[1]*height,width,height,x-size/2,y-size/2,size,size);
 if(Number.isFinite(remaining)){
  const fraction=Math.max(0,Math.min(1,remaining/elementalStatusSpec[element].duration));
  ctx.strokeStyle=elementalStatusSpec[element].color;ctx.lineWidth=1.5;ctx.globalAlpha*=.85;
  ctx.beginPath();ctx.arc(x,y,size*.46,-Math.PI/2,-Math.PI/2+Math.PI*2*fraction);ctx.stroke();
 }
 ctx.restore();
}

function elementalStatusRemaining(m,element){
 if(m.elementalStates?.[element]?.remaining>0)return m.elementalStates[element].remaining;
 if(element==='fire')return Math.max(0,m.burn?.time||0);
 if(element==='ice')return Math.max(0,(m.frostUntil||0)-time);
 if(element==='volt')return Math.max(0,m.elementalShock?.remaining||0);
 return 0;
}

function applyElementalStatus(m,element,amount=0){
 if(!m?.alive||!Object.hasOwn(elementalStatusSpec,element))return false;
 const state={element,remaining:elementalStatusSpec[element].duration,elapsed:0};
 (m.elementalStates??={})[element]=state;
 if(element==='fire'&&amount>0)m.burn={time:3,ticks:3,amount:Math.max(1,amount*.12),fireball:true};
 if(element==='ice')m.frostUntil=Math.max(m.frostUntil||0,time+state.remaining);
 if(element==='volt'){
  state.nextSound=.16;
  // Keep the established lightning animation/sound state as the same object.
  m.elementalShock=state;
 }
 return true;
}

function activeElementalElements(m){
 if(!m?.alive)return [];
 return burstElements.filter(element=>{
  if(m.elementalStates?.[element]?.remaining>0)return true;
  // Existing first-job ailments also count; the short magic-bolt flash does not.
  if(element==='fire')return m.burn?.time>0&&m.burn.ticks>0;
  if(element==='ice')return m.frostUntil>time;
  if(element==='volt')return m.elementalShock?.remaining>0;
  return false;
 });
}

function clearElementalStatuses(m){
 const targets=m?[m]:mobs;
 for(const target of targets){
  target.burn=null;target.frostUntil=0;
  delete target.elementalStates;
  delete target.elementalShock;
 }
}

function tickElementalStatuses(dt){
 let crackle=false;
 for(const m of mobs){
  if(!m.alive){clearElementalStatuses(m);continue;}
  // Adopt a live shock from the previous lightning API without a second timer.
  if(m.elementalShock)(m.elementalStates??={}).volt=m.elementalShock;
  const states=m.elementalStates;if(!states)continue;
  for(const [element,state] of Object.entries(states)){
   state.elapsed+=dt;state.remaining=Math.max(0,state.remaining-dt);
   if(state.remaining<=0){
    delete states[element];
    if(element==='volt')delete m.elementalShock;
    continue;
   }
   if(element==='volt'&&state.elapsed>=state.nextSound){
    state.nextSound=state.elapsed+.5;
    if(glacierVisible(m))crackle=true;
   }
  }
  if(!Object.keys(states).length)delete m.elementalStates;
 }
 // A shared crackle avoids multiplying the sound by the number of shocked enemies.
 if(crackle)leafSound.play('lightningShock');
}

function drawElementalStatuses(){
 drawElementalShocks();
 for(const m of mobs){
  if(!glacierVisible(m))continue;
  const elements=activeElementalElements(m);if(!elements.length)continue;
  const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
  ctx.save();
  if(elements.includes('ice')){
   const width=Math.max(24,halfWidth);
   ctx.fillStyle='#a7edff';ctx.strokeStyle='#498db5';ctx.lineWidth=1;
   for(let i=0;i<3;i++){
    const x=m.x+(i-1)*width,y=m.y-6-(i%2)*5;
    ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x-3,y-17);ctx.lineTo(x+2,y-25);
    ctx.lineTo(x+6,y-4);ctx.closePath();ctx.fill();ctx.stroke();
   }
  }
  if(elements.includes('earth')){
   ctx.fillStyle='#bf985f';ctx.strokeStyle='#745237';ctx.lineWidth=1;
   for(let i=0;i<3;i++){
    const angle=time*1.6+i*Math.PI*2/3,x=m.x+Math.cos(angle)*(halfWidth+9),y=m.y-12+Math.sin(angle)*5;
    ctx.beginPath();ctx.moveTo(x-5,y-3);ctx.lineTo(x,y-6);ctx.lineTo(x+5,y-1);
    ctx.lineTo(x+2,y+4);ctx.lineTo(x-4,y+3);ctx.closePath();ctx.fill();ctx.stroke();
   }
  }
  for(let i=0;i<elements.length;i++){
   const element=elements[i],x=m.x+(i-(elements.length-1)/2)*32,y=m.y-height-23;
   drawElementalStatusIcon(element,x,y,38,elementalStatusRemaining(m,element));
  }
  ctx.restore();
 }
}
