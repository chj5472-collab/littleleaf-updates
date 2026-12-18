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
 let batch=null;
 const relevant=state=>state===batch&&p===state.actor&&p.job===state.job&&!p.secondJob&&
  custom.gender===state.gender&&p.equipment?.weapon===state.weapon&&p.equipment?.armor===false;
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
    const {image:piece}=state.parts.render(image,sheet,k,'cloth');
    const ctx=job.canvas.getContext('2d');
    ctx.clearRect(f.sx+l,f.sy+t,W,H);
    ctx.drawImage(piece,f.sx+l,f.sy+t);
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
  if(!Object.hasOwn(profiles,folder)||p?.job!==folder||p.secondJob||p.equipment?.armor!==false||
     !image?.complete||!image.naturalWidth)return image;
  const [parts,pattern]=profiles[folder],file=pattern.exec(id);
  if(!parts||!file||file[1]!==custom.gender)return image;
  const kit=file[2]==='unequipped'?'unarmed':file[2];
  if(kit!==(p.equipment.weapon||'unarmed'))return image;
  if(!batch){
   const state=batch={actor:p,job:folder,parts,gender:custom.gender,weapon:p.equipment.weapon,controller:new AbortController(),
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
