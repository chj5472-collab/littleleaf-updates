'use strict';
// Only the uniform changes. The native game selects the pose, cell, timing,
// scale and hand atlas, including the inactive leading tiles of skills/motion.
(()=>{
 const P=window.LeafFighterParts;
 if(!P||typeof drawFighterSprite!=='function')return;
 const idle=window.requestIdleCallback?fn=>window.requestIdleCallback(fn,{timeout:100}):fn=>setTimeout(fn,20);
 const contexts=new WeakMap(),paths=new WeakMap();
 function costume(image,sheet,k,look){
  return look.set?window.LeafWarriorSets.render(image,sheet,k,look.set):window.LeafSharedArmor.render(image,sheet,k,look);
 }
 const shared=()=>window.LeafSharedWear?.current()??null;
 const weaponLook=()=>window.LeafWeaponWear?.current()??null;
 const active=()=>!window.LeafFieldOutfit?.painting&&p?.job==='fighter'&&!p.secondJob&&(shared()||weaponLook()||p.equipment?.armor===false);
 const sex=()=>custom.gender==='female'?'female':'male';
 let state=null;
 const current=s=>state===s&&active()&&s.look===shared()&&s.weaponLook===weaponLook()&&s.actor===p&&s.sex===sex();
 function clear(){
  state.controller.abort();
  state.front?.controller.abort();
  state=null;
 }
 function session(){
  if(state&&!current(state))clear();
  if(!active())return null;
  if(!state){
   const s=state={actor:p,look:shared(),weaponLook:weaponLook(),sex:sex(),controller:new AbortController(),frames:new Map(),queue:new Map()};
   P.loadPack(s.sex,'unarmed',s.controller.signal).then(index=>{
    if(current(s))s.index=index;
   }).catch(()=>{ /* Keep the original art when unavailable. */ });
   // The other jobs do not call the fighter renderer after advancement.
   function expire(){
    if(state!==s)return;
    if(!current(s))clear();
    else if(performance.now()-s.used>8000)clear();
    else setTimeout(expire,5000);
   }
   setTimeout(expire,5000);
  }
  state.used=performance.now();
  if(state.front&&state.front.kit!==p.equipment.weapon){
   state.front.controller.abort();state.front=null;
  }
  return state;
 }
 function pathFor(image){
  if(!paths.has(image)){
   const match=/\bassets\/fighter\/(?:equipment\/)?(?:female|male)-[\w-]+\.webp(?:[?#]|$)/.exec(image.src||'');
   paths.set(image,match?match[0].split(/[?#]/)[0]:'');
  }
  return paths.get(image);
 }
 function lookup(index,image){
  if(!index||!image?.complete||!image.naturalWidth)return null;
  const sheet=index.get(pathFor(image));
  return sheet&&sheet.width===image.naturalWidth&&sheet.height===image.naturalHeight?sheet:null;
 }
 function cell(s,image,sheet,k){
  const entry=sheet.frames[k];
  if(!s.frames.has(entry)){
   let piece=null;
   try{piece=s.look?costume(image,sheet,k,s.look):P.render(image,sheet,k,'cloth')}catch{ /* Native fallback. */ }
   if(s.look&&s.frames.size>=24)s.frames.delete(s.frames.keys().next().value);
   s.frames.set(entry,piece);
   s.queue.delete(entry);
  }
  return s.frames.get(entry);
 }
 function prepare(s){
  if(s.pending||!s.queue.size)return;
  s.pending=true;
  idle(()=>{
   s.pending=false;
   if(!current(s)){if(state===s)clear();return}
   const task=s.queue.values().next().value;
   if(task)cell(s,...task);
   prepare(s);
  });
 }
 function draw(g,image,args){
  const s=state,sheet=lookup(s?.index,image);
  if(sheet&&sheet.move!=='front'&&current(s)&&(args.length===8||args.length===4)){
   const [sx,sy,w,h,x,y,dw,dh]=args.length===8?args:[0,0,sheet.width,sheet.height,...args];
   const k=sy/h*sheet.cols+sx/w-sheet.first;
   if(w===sheet.width/sheet.cols&&h===sheet.height/sheet.rows&&sx>=0&&sy>=0&&
      sx+w<=sheet.width&&sy+h<=sheet.height&&sx%w===0&&sy%h===0&&k>=0&&k<sheet.count){
    const ready=s.frames.has(sheet.frames[k]);
    const part=cell(s,image,sheet,k);
    if(!ready){
     sheet.frames.forEach((entry,i)=>{if(!s.frames.has(entry))s.queue.set(entry,[image,sheet,i])});
     prepare(s);
    }
    if(part){
     if(s.look)return g.drawImage(part.image,x,y,dw,dh);
     const {l,t,W,H}=sheet.frames[k];
     return g.drawImage(part.image,0,0,W,H,x+l*dw/w,y+t*dh/h,W*dw/w,H*dh/h);
    }
   }
  }
  return g.drawImage(image,...args);
 }
 // Local view of the context. The real canvas and its prototype stay unchanged.
 function view(g){
  if(!contexts.has(g)){
   const methods=new Map([['drawImage',(image,...args)=>draw(g,image,args)]]);
   const proxy=new Proxy(g,{
    get(target,key){
     if(methods.has(key))return methods.get(key);
     const value=target[key];
     if(typeof value!=='function')return value;
     const bound=value.bind(target);methods.set(key,bound);return bound;
    },
    set(target,key,value){target[key]=value;return true}
   });
   contexts.set(g,proxy);contexts.set(proxy,proxy);
  }
  return contexts.get(g);
 }
 for(const name of ['drawFighterSprite','drawFighterFieldFrame']){
  const native=window[name];
  if(typeof native!=='function')continue;
  window[name]=function(g,...args){return native.call(this,session()&&(shared()||p.equipment?.armor===false)?view(g):g,...args)};
 }
 // Front portraits already include the equipped hands. Never overlay them twice.
 const original=window.equippedFrontImage;
 if(typeof original!=='function')return;
 window.equippedFrontImage=function(){
  const image=original.apply(this,arguments),s=session();
  if(!s||!image?.complete||!image.naturalWidth)return image;
  const kit=p.equipment.weapon;
  let owner=s;
  if(kit){
   if(!['handWrap','leatherFist','ironFist'].includes(kit))return image;
   if(!s.front){
    const front=s.front={kit,controller:new AbortController()};
    P.loadPack(s.sex,kit,front.controller.signal).then(index=>{
     if(current(s)&&s.front===front&&kit===p.equipment.weapon)front.index=index;
    }).catch(()=>{ /* Keep the installed portrait. */ });
   }
   owner=s.front;
  }
  const sheet=lookup(owner.index,image);
  if(!sheet||sheet.move!=='front')return image;
  if(owner.portrait===undefined){
   owner.portrait=null;
   try{
    let piece=s.look?costume(image,sheet,0,s.look):p.equipment?.armor===false?P.render(image,sheet,0,'cloth'):null;
    if(s.weaponLook){const old=piece;piece=window.LeafWeaponArt.render(image,sheet,0,s.weaponLook,piece);if(old&&old!==piece)old.image.width=0}
    if(!piece)return image;
    const canvas=document.createElement('canvas');
    canvas.width=sheet.width;canvas.height=sheet.height;
    canvas.getContext('2d').drawImage(piece.image,s.look||s.weaponLook?0:sheet.frames[0].l,s.look||s.weaponLook?0:sheet.frames[0].t);
    piece.image.width=0;
    owner.portrait=Object.assign(canvas,{complete:true,naturalWidth:canvas.width,naturalHeight:canvas.height});
   }catch{ /* Native fallback. */ }
  }
  return owner.portrait||image;
 };
})();
