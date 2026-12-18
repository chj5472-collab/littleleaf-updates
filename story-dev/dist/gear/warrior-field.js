'use strict';
// Keep one wardrobe cache for the active first job. Never intercept projectiles or spell art.
// The equipment, animation clocks, attack trails and canvas transforms stay with the caller.
(()=>{
 if(typeof portraitLayer!=='function')return;
 const art=portraitLayer;
 const profiles={
  warrior:[window.LeafWarriorParts,/^(female|male)-(greatsword|dualBlades|swordShield|unarmed)(?:-|$)/],
  mage:[window.LeafMageParts,/^(female|male)-(staff|spellbook|distanceStaff|orb|unequipped)-/]
 };
 const idle=window.requestIdleCallback?fn=>window.requestIdleCallback(fn,{timeout:100}):fn=>setTimeout(fn,16);
 // Session-only appearance. The host supplies item ownership, never this renderer.
 let trial=null,loadSet,revision=0;
 const setsURL=typeof document!=='undefined'&&document.currentScript?.src?
  new URL('warrior-sets.js',document.currentScript.src).href:null;
 function assets(){
  if(window.LeafWarriorSets)return window.LeafWarriorSets.ready;
  return loadSet??=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src=setsURL;
   tag.onload=()=>resolve(window.LeafWarriorSets.ready);
   tag.onerror=()=>{loadSet=null;reject(Error('세트 그림 로드 실패'))};
   document.head.append(tag);
  });
 }
 const valid=actor=>actor&&actor===p&&actor.job==='warrior'&&!actor.secondJob;
 const currentSet=()=>{
  if(trial&&(!valid(trial.actor)||trial.sex!==custom.gender||
    trial.slot!==(typeof activeCharacterSlot==='number'?activeCharacterSlot:null)))trial=null;
  return trial?.look??null;
 };
 window.LeafWarriorWear=Object.freeze({
  async show(selection){
   const ticket=++revision;
   if(!selection){trial=null;release();return true}
   const actor=p,sex=custom.gender,slot=typeof activeCharacterSlot==='number'?activeCharacterSlot:null;
   if(!valid(actor))return false;
   const input=typeof selection==='string'?selection:{...selection};
   await assets();
   if(ticket!==revision||!valid(actor)||custom.gender!==sex)return false;
   const api=window.LeafWarriorSets;
   const look=typeof input==='string'?api.outfit(input):input;
   if(!look||!Object.keys(look).length||Object.entries(look).some(([part,id])=>
     !api.slots.includes(part)||!api.sets.some(row=>row[0]===id)))return false;
   trial={actor,sex,slot,look:Object.freeze(look)};release();return !!currentSet();
  },
  current:currentSet
 });
 let batch=null;
 const relevant=state=>state===batch&&p===state.actor&&p.job===state.job&&!p.secondJob&&
  custom.gender===state.gender&&p.equipment?.weapon===state.weapon&&state.look===currentSet()&&(state.look||p.equipment?.armor===false);
 function release(){
  batch?.controller.abort();
  batch=null;
 }
 function schedule(state){
  if(state.pending||!state.queue.size)return;
  state.pending=true;
  idle(()=>{
   state.pending=false;
   if(!relevant(state)){if(batch===state)release();return}
   const key=state.queue.keys().next().value;
   const job=state.queue.get(key);
   if(!job)return;
   try{
    const {image,sheet}=job;
    if(!job.canvas){
     const c=job.canvas=document.createElement('canvas');
     c.width=sheet.width;c.height=sheet.height;
     c.getContext('2d').drawImage(image,0,0);
    }
    const k=job.next++,{l,t,W,H}=sheet.frames[k];
    const f=window.LeafJobLayers.frame(sheet,k);
    const {image:piece}=state.look?window.LeafWarriorSets.render(image,sheet,k,state.look):state.parts.render(image,sheet,k,'cloth');
    const ctx=job.canvas.getContext('2d');
    if(state.look)ctx.clearRect(f.sx,f.sy,f.w,f.h);else ctx.clearRect(f.sx+l,f.sy+t,W,H);
    ctx.drawImage(piece,f.sx+(state.look?0:l),f.sy+(state.look?0:t));
    piece.width=0;
    if(job.next===sheet.count){
     const c=job.canvas;
     Object.assign(c,{complete:true,naturalWidth:c.width,naturalHeight:c.height});
     state.queue.delete(key);
     state.cache.set(key,c);
     state.bytes+=c.width*c.height*4;
     while(state.bytes>40*1024*1024&&state.cache.size>1){
      const first=state.cache.keys().next().value,old=state.cache.get(first);
      state.bytes-=old.width*old.height*4;
      state.cache.delete(first);
     }
    }
   }catch{
    state.queue.delete(key);state.failed.add(key);
   }
   schedule(state);
  });
 }
 portraitLayer=function(id,folder){
  const image=art.apply(this,arguments);
  if(batch&&!relevant(batch))release();
  if(!Object.hasOwn(profiles,folder)||p?.job!==folder||p.secondJob||(!currentSet()&&p.equipment?.armor!==false)||
     !image?.complete||!image.naturalWidth)return image;
  const [parts,pattern]=profiles[folder],file=pattern.exec(id);
  if(!parts||!file||file[1]!==custom.gender)return image;
  const kit=file[2]==='unequipped'?'unarmed':file[2];
  if(kit!==(p.equipment.weapon||'unarmed'))return image;
  if(!batch){
   const state=batch={actor:p,look:currentSet(),job:folder,parts,gender:custom.gender,weapon:p.equipment.weapon,controller:new AbortController(),
    cache:new Map(),queue:new Map(),bytes:0,failed:new Set()};
   parts.load(file[1],kit,state.controller.signal).then(index=>{
    if(relevant(state))state.index=index;
   }).catch(()=>{ /* Keep the native image if a pack is missing or the player changes. */ });
  }
  const sheet=batch.index?.get('assets/'+folder+'/'+id+'.webp');
  if(!sheet||sheet.width!==image.naturalWidth||sheet.height!==image.naturalHeight)return image;
  if(batch.cache.has(id)){
   const surface=batch.cache.get(id);
   batch.cache.delete(id);batch.cache.set(id,surface);
   return surface;
  }
  if(!batch.queue.has(id)&&!batch.failed.has(id)){
   batch.queue.set(id,{image,sheet,next:0});
   schedule(batch);
  }
  return image;
 };
})();
