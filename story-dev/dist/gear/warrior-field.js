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
 // Share IDs only. The host actor and its equipment record remain untouched.
 let common=null,loadingCommon;
 const baseURL=typeof document!=='undefined'?document.currentScript?.src:null;
 const slotNow=()=>typeof activeCharacterSlot==='number'?activeCharacterSlot:null;
 const same=t=>!!t&&t.actor===p&&p?.job===t.job&&!p.secondJob&&custom.gender===t.sex&&slotNow()===t.slot;
 function current(){
  if(!same(common))common=null;
  return common?.look??(trial?null:window.LeafFirstJob?.load(p).look)??null;
 }
 function script(name){
  return new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src=new URL(name,baseURL).href;tag.onload=resolve;tag.onerror=reject;document.head.append(tag);
  });
 }
 window.LeafSharedWear=Object.freeze({current,preview:()=>same(common)||!!trial,async showSet(id,job){
  if(job&&p?.job!==job)return false;
  if(id===null)return window.LeafSharedWear.show([]);
  const ticket=++revision;
  if(!p||p.secondJob||!['warrior','mage','archer','fighter'].includes(p.job))return false;
  const owner={actor:p,job:p.job,sex:custom.gender,slot:slotNow()};
  await assets();
  const set=window.LeafWarriorSets.armor(id);
  if(!set||!same(owner)||ticket!==revision)return false;
  trial=null;common={...owner,look:Object.freeze({set})};release();return true;
 },async show(ids){
  const ticket=++revision;
  if(ids===null||Array.isArray(ids)&&!ids.length){common=null;trial=null;release();return true}
  if(!Array.isArray(ids)||!p||p.secondJob||!['warrior','mage','archer','fighter'].includes(p.job))return false;
  const owner={actor:p,job:p.job,sex:custom.gender,slot:slotNow()},input=ids.slice();
  try{
   loadingCommon??=Promise.all([window.LeafHatFit||script('hat-fit.js'),window.LeafSharedArmor||script('shared-armor.js')]);
   await loadingCommon;await window.LeafSharedArmor.ready;
  }catch{loadingCommon=null;return false}
  const api=window.LeafSharedArmor,look=api.outfit(input,owner.job);
  if(look&&Object.values(look).some(it=>it.job)){
   try{await api.prepare(owner.job)}catch{return false}
  }
  if(!look||!same(owner)||ticket!==revision)return false;
  trial=null;common={...owner,look};release();return true;
 }});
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
   common=null;trial={actor,sex,slot,look:Object.freeze(look)};release();return !!currentSet();
  },
  current:currentSet
 });
 const activeLook=()=>current()||currentSet();
 const weaponLook=()=>window.LeafWeaponWear?.current()??null;
 let batch=null;
 const relevant=state=>state===batch&&p===state.actor&&p.job===state.job&&!p.secondJob&&
  custom.gender===state.gender&&p.equipment?.weapon===state.weapon&&state.look===activeLook()&&state.weaponLook===weaponLook()&&(state.look||state.weaponLook||p.equipment?.armor===false);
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
    let piece=state.look?(current()&&!state.look.set?window.LeafSharedArmor:window.LeafWarriorSets).render(image,sheet,k,state.look.set||state.look):p.equipment?.armor===false?state.parts.render(image,sheet,k,'cloth'):null;
    if(state.weaponLook){const original=piece;piece=window.LeafWeaponArt.render(image,sheet,k,state.weaponLook,piece);if(original&&original!==piece)original.image.width=0}
    if(piece){const [sx,sy,w,h,x,y]=piece.rect,ctx=job.canvas.getContext('2d');ctx.clearRect(f.sx+x,f.sy+y,w,h);ctx.drawImage(piece.image,sx,sy,w,h,f.sx+x,f.sy+y,w,h);piece.image.width=0}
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
  if(!Object.hasOwn(profiles,folder)||p?.job!==folder||p.secondJob||(!activeLook()&&!weaponLook()&&p.equipment?.armor!==false)||
     !image?.complete||!image.naturalWidth)return image;
  const [parts,pattern]=profiles[folder],file=pattern.exec(id);
  if(!parts||!file||file[1]!==custom.gender)return image;
  const kit=file[2]==='unequipped'?'unarmed':file[2];
  if(kit!==(p.equipment.weapon||'unarmed'))return image;
  if(!batch){
   const state=batch={actor:p,look:activeLook(),weaponLook:weaponLook(),job:folder,parts,gender:custom.gender,weapon:p.equipment.weapon,controller:new AbortController(),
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
