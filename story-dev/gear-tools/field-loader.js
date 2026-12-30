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
 async function bake(sex,mask,copy,signal,portraitOnly=false,loan=false,select=null){
  if(!['male','female'].includes(sex))throw Error('잘못된 모험가');
  const packs=new Map();
  const check=()=>signal?.throwIfAborted();
  async function fetchPack(name){
   const response=await fetch('gear/'+name,{signal});
   if(!response.ok)throw Error(name+' '+response.status);
   return response.blob();
  }
  // The studio expects four equal-size inputs. Use the actual body for
  // unused inputs instead of decoding hidden layers. Only the loan with
  // a visible grip reads the original sword sheet.
  const bodies=new Map();
  function load(path){
   if(!path.startsWith('../wardrobe/kit/'))return decode(path);
   if((mask&4)&&path.endsWith('-cloth.webp'))return decode(path);
   if((mask&56)&&path.endsWith('-zones.png'))return decode(path);
   const body=path.replace(/(?:-base|-zones|-cloth)?\.(?:webp|png)$/,loan&&(mask&1)?'.webp':'-base.webp');
   if(!bodies.has(body))bodies.set(body,decode(body));
   return bodies.get(body);
  }
  async function decode(path){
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
    try{img.src=url;await img.decode();check();return img}
    finally{URL.revokeObjectURL(url)}
   }
   await img.decode();check();
   return img;
  }
  try{
   const kit=renderer(load);
   await kit.ready();
   for(const m of kit.motions){
    if(select&&!Array.from({length:m.n},(_,k)=>select(m.id,k)).some(Boolean))continue;
    check();await kit.prepare(sex,m.id);
    for(let k=0;k<m.n;k++){
     if(select&&!select(m.id,k))continue;
     check();
     // The basic blade is already painted on the original body sheet.
     const bodyMask=loan?mask&~1:mask;
     const c=kit.sprite(sex,m.id,k,bodyMask,{weaponVisible:!!(mask&1)});
     const [x,y,angle,length]=kit.infoFor(sex,m.id,k).guard;
     const [cx,cy]=m.id==='walk'?[160,350]:m.id==='hit'?[150,290]:[200,380];
     copy(m.id,k,m[sex],c,280,472,{x:x-cx,y:y-cy,angle,length});
     if(portraitOnly)return;
     await rest();
    }
    kit.discard();bodies.clear();
   }
  }finally{
   bodies.clear();
   packs.clear();
  }
 }
 return Object.freeze({bake});
})();
