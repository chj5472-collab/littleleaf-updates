'use strict';
// The native shortbow looks up eight sheets every tick. Track the image that
// actually reaches drawImage, without duplicating the game's pose selection.
(()=>{
 const P=window.LeafArcherParts,art=window.portraitLayer;
 if(!P||typeof art!=='function')return;
 const idle=window.requestIdleCallback?fn=>window.requestIdleCallback(fn,{timeout:120}):fn=>setTimeout(fn,20);
 const pattern=/^(male|female)-(shortbow|longbow|crossbow|unarmed|arrow-rain|backstep)(?:-|$)/;
 function costume(image,sheet,k,look){
  return look.set?window.LeafWarriorSets.render(image,sheet,k,look.set):window.LeafSharedArmor.render(image,sheet,k,look);
 }
 const shared=()=>window.LeafSharedWear?.current()??null;
 const weaponLook=()=>window.LeafWeaponWear?.current()??null;
 const active=()=>!window.LeafFieldOutfit?.painting&&p?.job==='archer'&&!p.secondJob&&(shared()||weaponLook()||p.equipment?.armor===false);
 const current=s=>batch===s&&active()&&s.look===shared()&&s.weaponLook===weaponLook()&&p===s.actor&&p.equipment.weapon===s.weapon&&custom.gender===s.sex;
 const contexts=new WeakMap();
 let batch=null;
 function release(){
  batch.controller.abort();
  batch=null;
 }
 function start(sex,kit){
  const s=batch={actor:p,look:shared(),weaponLook:weaponLook(),weapon:p.equipment.weapon,sex,controller:new AbortController(),
   sheets:new WeakMap(),frames:new Map(),queue:new Map(),pending:false};
  P.load(sex,kit,s.controller.signal).then(index=>{
   if(current(s))s.index=index;
  }).catch(()=>{ /* Native sheets remain usable if loading fails or a kit changes. */ });
  return s;
 }
 // One sex and one kit at a time. Cache only trimmed frames, including the
 // transparent edge, and prepare the remaining cells one per idle callback.
 function frame(s,image,sheet,k){
  const cell=sheet.frames[k];
  if(!s.frames.has(cell)){
   let piece=null;
   try{piece=s.look?costume(image,sheet,k,s.look):p.equipment?.armor===false?P.render(image,sheet,k,'cloth'):null;if(s.weaponLook){const old=piece;piece=window.LeafWeaponArt.render(image,sheet,k,s.weaponLook,piece);if(old&&old!==piece)old.image.width=0}}catch{ /* Original fallback. */ }
   if((s.look||s.weaponLook)&&s.frames.size>=24)s.frames.delete(s.frames.keys().next().value);
   s.frames.set(cell,piece);
   s.queue.delete(cell);
  }
  return s.frames.get(cell);
 }
 function prepare(s){
  if(s.pending||!s.queue.size)return;
  s.pending=true;
  idle(()=>{
   s.pending=false;
   if(!current(s)){if(batch===s)release();return}
   const task=s.queue.values().next().value;
   if(task)frame(s,...task);
   prepare(s);
  });
 }
 function draw(ctx,image,args){
  const s=batch,sheet=s?.sheets.get(image);
  if(sheet&&args.length===8&&current(s)){
   const [sx,sy,w,h,x,y,dw,dh]=args;
   if(w===sheet.width/sheet.cols&&h===sheet.height/sheet.rows&&sx>=0&&sy>=0&&
      sx+w<=sheet.width&&sy+h<=sheet.height&&sx%w===0&&sy%h===0){
    const k=sy/h*sheet.cols+sx/w-sheet.first;
    if(k>=0&&k<sheet.count){
     const piece=frame(s,image,sheet,k);
     if(piece){
      if(s.look||s.weaponLook)return ctx.drawImage(piece.image,x,y,dw,dh);
     const {l,t,W,H}=sheet.frames[k];
      return ctx.drawImage(piece.image,0,0,W,H,x+l*dw/w,y+t*dh/h,W*dw/w,H*dh/h);
     }
    }
   }
  }
  return ctx.drawImage(image,...args);
 }
 // Limit interception to the six player body routines. Do not replace
 // CanvasRenderingContext2D methods on the game canvas or on its prototype.
 function view(g){
  if(!contexts.has(g)){
   const methods=new Map([['drawImage',(image,...args)=>draw(g,image,args)]]);
   contexts.set(g,new Proxy(g,{
    get(target,key){
     if(methods.has(key))return methods.get(key);
     const value=target[key];
     if(typeof value!=='function')return value;
     const fn=value.bind(target);methods.set(key,fn);return fn;
    },
    set(target,key,value){target[key]=value;return true}
   }));
  }
  return contexts.get(g);
 }
 for(const name of ['drawShortbowArcher','drawLongbowArcher','drawCrossbowArcher',
                    'drawUnarmedArcher','drawArcherBackstep','drawRainArcher']){
  const native=window[name];
  if(typeof native!=='function')continue;
  window[name]=function(g,...args){return native.call(this,active()?view(g):g,...args)};
 }
 window.portraitLayer=function(id,folder){
  const image=art.apply(this,arguments);
  if(batch&&!current(batch))release();
  if(folder!=='archer'||!active()||!image?.complete||!image.naturalWidth)return image;
  const file=pattern.exec(id);
  if(!file||file[1]!==custom.gender)return image;
  const kit=['arrow-rain','backstep'].includes(file[2])?'shortbow':file[2];
  if(kit!==(p.equipment.weapon||'unarmed'))return image;
  const s=batch||start(file[1],kit);
  const sheet=s.index?.get('assets/archer/'+id+'.webp');
  if(!sheet||sheet.width!==image.naturalWidth||sheet.height!==image.naturalHeight)return image;
  if(!s.sheets.has(image)){
   s.sheets.set(image,sheet);
   sheet.frames.forEach((cell,k)=>{if(!s.frames.has(cell))s.queue.set(cell,[image,sheet,k])});
   prepare(s);
  }
  if(sheet.move!=='front')return image;
  if(!s.front){
   const piece=frame(s,image,sheet,0);
   if(!piece)return image;
   const c=document.createElement('canvas');
   c.width=sheet.width;c.height=sheet.height;
   c.getContext('2d').drawImage(piece.image,s.look||s.weaponLook?0:sheet.frames[0].l,s.look||s.weaponLook?0:sheet.frames[0].t);
   s.front=Object.assign(c,{complete:true,naturalWidth:c.width,naturalHeight:c.height});
  }
  return s.front;
 };
})();
