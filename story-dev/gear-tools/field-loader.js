// Inlined by pack.cjs. A field bake never opens a studio, loads its UI or creates an equipment ledger.
'use strict';
window.LeafFieldKit=(()=>{
 const index=__FIELD_INDEX__;
 function renderer(load){
  const window={LeafEquipment:globalThis.PrologueParts};
  __FIELD_SOURCE__
  return window.LeafGear;
 }
 const rest=()=>new Promise(done=>{
  if(window.requestIdleCallback)window.requestIdleCallback(()=>done(),{timeout:24});
  else setTimeout(done,0);
 });
 async function bake(sex,mask,copy,signal,portraitOnly=false){
  if(!['male','female'].includes(sex))throw Error('잘못된 모험가');
  const packs=new Map(),urls=new Set();
  const check=()=>signal?.throwIfAborted();
  async function fetchPack(name){
   const response=await fetch('gear/'+name,{signal});
   if(!response.ok)throw Error(name+' '+response.status);
   return response.blob();
  }
  async function load(path){
   check();
   const img=new Image();
   if(path==='shop.webp'||path==='camp-atlas.webp'||path==='hunt.webp'){
    const high=mask>>7,wild=mask>>14;
    const needed=path==='hunt.webp'?wild&mask&2:(path==='shop.webp'?~high:high)&~wild&mask&66;
    if(!needed)return true;
    img.src='gear/'+(path==='shop.webp'?'village.webp':path);
   }else{
    const id=path.replace('../wardrobe/kit/','');
    if(!id.startsWith(sex+'/')||!index[id])throw Error('누락된 장비 시트 '+id);
    const [name,start,size]=index[id];
    if(!packs.has(name))packs.set(name,fetchPack(name));
    const pack=await packs.get(name);
    check();
    if(start+size>pack.size)throw Error('불완전한 장비 시트 '+id);
    const url=URL.createObjectURL(pack.slice(start,start+size,id.endsWith('.png')?'image/png':'image/webp'));
    urls.add(url);img.src=url;
   }
   await img.decode();check();
   return img;
  }
  try{
   const kit=renderer(load);
   await kit.ready();
   for(const m of kit.motions){
    check();await kit.prepare(sex,m.id);
    for(let k=0;k<m.n;k++){
     check();
     const c=kit.sprite(sex,m.id,k,mask);
     copy(m.id,k,m[sex],c,280,472);
     if(portraitOnly)return;
     await rest();
    }
    kit.discard();
   }
  }finally{
   for(const url of urls)URL.revokeObjectURL(url);
   packs.clear();
  }
 }
 return Object.freeze({bake});
})();
