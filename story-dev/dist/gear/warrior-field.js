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
  if(window.LeafFieldOutfit?.painting)return image;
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

// Equipped first-job outfits use the exact cell selected by hero(). Draw only
// that cell (not an entire action sheet), so even a one-shot skill is dressed
// on its first use. Preview outfits continue to use their own renderer above.
window.LeafFieldOutfit=(()=>{
 const Math=window.Math;
 const parts={warrior:window.LeafWarriorParts,mage:window.LeafMageParts,
  fighter:window.LeafFighterParts,archer:window.LeafArcherParts};
 const views=new WeakMap(),paths=new WeakMap();
 const limit=24*1024*1024;
 let pack,frames,painting=false;
 // Atlas anchors are in a right-facing, unmirrored cell. The actor
 // transform handles left-facing poses. Rear views have their own row.
 const hats=['rabbit','fairy','rage','moon'];
 const hatIndex=item=>item?.warriorBasic?item.tier:item?.set&&hats.includes(item.set)?5+hats.indexOf(item.set):-1;
 let profiles,loading;
 function loadProfiles(){
  if(!loading){
   const img=new Image();img.src='gear/field-profiles.webp';
   loading=img.decode().then(()=>{profiles=img;return img},error=>{loading=null;throw error});
  }
  return loading;
 }
 function tile(g,i,x,y,w,h){
  g.drawImage(profiles,i%5*192,Math.floor(i/5)*192,192,192,x,y,w,h);
 }
 let lionRear;
 function rearHat(g,item,x,y){
  const lion=item?.set==='lion',i=lion?4:hatIndex(item);
  if(i<0)return false;
  if(!profiles)return false;
  if(!lion)tile(g,9+i,x-48,y-59.5,96,96);
  else{
   // Recolour the steel shell only, keeping its red plume and dark outline.
   if(!lionRear){
    lionRear=surface(96,96);
    const c=lionRear.getContext('2d');tile(c,13,0,0,96,96);
    const pixels=c.getImageData(0,0,96,96),d=pixels.data;
    for(let a=0;a<d.length;a+=4){
     if(!d[a+3]||d[a]>d[a+1]*1.52)continue;
     const value=d[a+1];
     d[a]=value*1.37+18;d[a+1]=value*1.05;d[a+2]=value*.48+Math.max(0,value-184);
    }
    c.putImageData(pixels,0,0);
   }
   g.drawImage(lionRear,x-48,y-59.5);
  }
  return true;
 }
 const cloth=[
  ['894727','d1af82','805233','955730'],
  ['c48438','613e58','dfbf9b','62361e'],
  ['6c789f','534954','8f7566','a18c78'],
  ['375644','483934','79625a','756960'],
  ['b8b9ca','a1a2b4','9b9cb2','afb2c5']
 ].map(row=>row.map(hex=>hex.match(/../g).map(n=>parseInt(n,16))));
 const metals=['a69993','d6a249','7eaeed','97a995','c3c7da'].map(hex=>hex.match(/../g).map(n=>parseInt(n,16)));
 const tint=(item,col)=>item?.warriorBasic?cloth[item.tier][col]:item?.rgb;
 const surface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 // Local angles before the whole actor is mirrored by the field renderer.
 // A spin has several back, front and opposite-facing drawings in one sheet.
 function facing(s,k){
  if(s.job!=='warrior')return 'side';
  if(s.move==='front')return 'front';
  if(s.move==='twinMoon'){
   if(s.kit==='greatsword'){
    if([3,4,5,10,11].includes(k))return 'back';
    if(k===6||k===12)return 'left';
    if(k===7||k===13||k===14)return 'front';
   }else{
    if(k===4||k===9)return 'back';
    if(k===2||k===8)return 'front';
   }
  }
  if(s.kit==='dualBlades'&&(
     s.move==='ironGuard'&&k>=1&&k<=3||
     s.move==='mega'&&k>=2&&k<=5||
     s.move==='thrust'&&(k===0||k===6)))return 'front';
  return 'side';
 }
 // Work poses use a separate, weapon-free sheet. Accept its owner and
 // attachments explicitly so the equipped combat pack never gets replaced.
 function template(s,k,gear,atlas,image,actor=frames.actor,attachments=pack){
  const f=window.LeafJobLayers.frame(s,k),cell=s.frames[k],r=cell.rig,R=s.ref;
  const {hat,cape,shirt,pants,gloves,boots,weapon}=gear;
  const {l,t,W,H,mask}=cell;
  // Leave air outside the original cell for feathers, ears and cape hems.
  const lifting=s.job==='warrior'&&s.kit==='greatsword'&&s.sex==='female'&&s.move==='down'&&k===2&&!r.guard;
  const stowed=s.job==='warrior'&&['swordShield','dualBlades'].includes(s.kit)&&
   (s.move==='punch'||s.move==='rock');
  const overlap=s.job==='warrior'&&s.kit==='dualBlades'&&s.move==='twinMoon'&&k===0&&!r.offhand?.guard;
  const extra=stowed||cape||hatIndex(hat)>=0;
  const margin=lifting ? .78 : extra ? .49 : .36;
  const scale=Math.min(1,246/R),pad=Math.ceil(R*margin*scale);
  const w=Math.ceil(W*scale),h=Math.ceil(H*scale),out=surface(w+2*pad,h+2*pad);
  const g=out.getContext('2d',{willReadFrequently:true}),sx=w/W,sy=h/H;
  g.drawImage(image,f.sx+l,f.sy+t,W,H,pad,pad,w,h);
  const px=g.getImageData(pad,pad,w,h),d=px.data;
  const bare=!shirt&&actor.equipment?.armor===false;
  if(bare){
   const reduced=new Uint8Array(w*h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)
    reduced[y*w+x]=mask[Math.floor((y+.5)/sy)*W+Math.floor((x+.5)/sx)];
   d.set(parts[s.job].paint({mask:reduced},d,'cloth'));
  }
  const metal=weapon?.set==="lion"?[255,157,60]:weapon&&metals[weapon.tier];
  const palettes=[null,null,tint(shirt,0),tint(pants,1),tint(boots,3),tint(gloves,2),
   metal,s.job==='warrior'?metal:cape?.rgb];
  let head=hat&&(!hat.starter||attachments.hatArt?.naturalWidth)&&window.LeafHatFit.job(s,k);
  const profile=hatIndex(hat),direction=facing(s,k);
  const banded=hat?.roadBasic&&(s.job==='fighter'||s.job==='mage'&&hat.index===6);
  // The brow joint sits toward the leading temple on a turn. Centre
  // the skull before mirroring and keep a rear band level with the nape.
  if(head&&profile>=0&&direction!=='side'){
   const left=direction==='left',back=direction==='back';
   const shift=left ? (s.sex==='male' ? .29 : .22) :
    back&&s.kit==='greatsword'&&k===5 ? .24 : back ? .075 : .025;
   head={...head,x:head.x+head.width*shift,y:head.y-head.width*(back ? .085 : 0),
    angle:head.angle*(left ? .78 : back ? .25 : .33)};
  }
  // The desert turban has a wide wrapped crown. Keep its band steady across
  // poses, but follow the brow pivot and the angle of each individual frame.
  const wrap=head&&profile===1&&(direction==='side'||direction==='left');
  if(wrap&&direction==='side'&&head.angle<-.1)head={...head,angle:-.1+(head.angle+.1)*.35};
  const cs=head&&Math.cos(head.angle),sn=head&&Math.sin(head.angle);
  function stamp(it,x,y,width,height,cut=96){
   if(it.kit&&(it.roadBasic||it.set==="lion")){window.LeafFirstJob.draw(g,it,x,y,width);return}
   if(it.warriorBasic){
    const [a,b]=it.rect;g.drawImage(atlas,a,b,96,cut,x,y,width,height);
   }else window.LeafSharedArmor.stamp(g,it,x,y,width,height,cut);
  }
  // Sample the real chest, glove cuffs and boot panels in local coordinates.
  // The source labels clip them to the moving garment, never the face or hands.
  g.save();g.clearRect(0,0,out.width,out.height);
  g.translate(pad-l*sx,pad-t*sy);g.scale(sx,sy);
  if(shirt){
   g.save();g.translate(...r.shirtCenter);g.rotate(r.shoulderRad);
   // The flank follows the shoulder, with the central fastening toward the chest.
   g.beginPath();g.rect(-R*.16,-R*.129,R*.30,R*.275);g.clip();
   stamp(shirt,-R*.17,-R*.128,R*.47,R*.275);g.restore();
  }
  // Sample one boot or cuff per limb. Never compress a pair onto one foot.
  function cuff(it,x,y,w,h){
   const u=w/2;
   g.save();g.beginPath();g.rect(x,y,u,h);g.clip();
   stamp(it,x,y,w,h);g.restore();
  }
  if(boots)for(const [x,y] of r.bootTops)cuff(boots,x-R*.07,y-R*.02,R*.28,R*.19);
  if(gloves)for(const pt of [r.gripZone,r.freeHandZone])if(pt)cuff(gloves,pt[0]-R*.054,pt[1]-R*.07,R*.22,R*.13);
  if(weapon&&!weapon.starter){
   const off=r.offhand;
   if(off?.center){
    const [x,y]=off.center,[a,b]=off.radii;
    const u=weapon.tier<3?61:46;
    stamp(weapon,x-u*a/30,y-54*b/36,96*a/30,96*b/36);
   }
   if(weapon.kit==='greatsword'&&r.guard&&r.bladeLength>0){
    g.save();g.translate(...r.guard);g.rotate(r.bladeRad-2.35619);
    const unit=r.bladeLength/94;
    stamp(weapon,-72*unit,-24*unit,96*unit,96*unit);g.restore();
   }
  }
  g.restore();
  const texture=g.getImageData(pad,pad,w,h).data;
  g.clearRect(0,0,out.width,out.height);
  const front=hat?g.createImageData(w,h):null;
  const paired=overlap?g.createImageData(w,h):null;
  const off=r.offhand,steel=weapon?.tier;
  const axis=a=>a?.guard&&a.bladeLength>0?{guard:a.guard,co:Math.cos(a.bladeRad)/a.bladeLength,si:Math.sin(a.bladeRad)/a.bladeLength}:null;
  const main=axis(r),other=axis(off)??main;
  for(let y=0;y<h;y++){
   const row=Math.floor((y+.5)/sy)*W;
   for(let x=0;x<w;x++){
    const i=4*(y*w+x);if(!d[i+3])continue;
    const id=mask[row+Math.floor((x+.5)/sx)],rgb=palettes[id];
    const ax=l+x/sx,ay=t+y/sy;
    if(head&&!banded&&profile!==8&&(id===1||s.job==='warrior'&&id===0&&d[i+3]<170)){
     const dx=ax-head.x,dy=ay-head.y;
     const across=dx*cs+dy*sn,down=dy*cs-dx*sn;
     if(wrap){
      // Include the translucent edge of the hair, leaving the nape and bangs intact.
      const forward=direction==='left'?-across:across;
      // The raised sword grip crosses the leading temple on the follow-through.
      const grip=s.kit==='greatsword'&&s.move==='up'&&k===5;
      const curl=!grip&&head.width<.39*R&&(
       (forward>.415*head.width&&down<-.065*head.width)||
       (forward>.485*head.width&&down<.17*head.width));
      if(Math.abs(across)<.68*head.width&&(down<-.215*head.width||curl))d[i+3]=0;
     }else if(down<-.18*head.width&&Math.abs(across)<(s.job==='warrior' ? .65 : .56)*head.width)d[i+3]=0;
    }
    if(rgb){
     const v=(3*d[i]+5*d[i+1]+2*d[i+2])*.1;
     if(v>24){
      const blade=weapon&&!weapon.starter&&(id===6||id===7),shield=blade&&id===7&&off?.center;
      const weight=id===3||!blade&&id===7?0:texture[i+3]/255*(shield?.93:blade?.8:.68);
      const light=Math.min(1,v/(blade?172:139)),shine=Math.max(0,(v-144)/120);
      let line=false;
      if(blade&&!shield){
       const a=id===7?other:main;
       if(a){
        const dx=ax-a.guard[0],dy=ay-a.guard[1],co=a.co,si=a.si;
        const u=dx*co+dy*si,b=Math.abs(dy*co-dx*si);
        line=u>.09&&u<.83&&(steel===2?Math.abs(Math.abs(u*5%1-.5)*.16+b-.065)<.016:
         steel===4?b<.015||Math.abs(u-.21)<.018:b<.014);
       }
      }
      for(let j=0;j<3;j++){
       const color=rgb[j]*light+(255-rgb[j])*shine;
       const sample=texture[i+j]*(.55+.45*light);
       d[i+j]=line?(.4*color+.6*255):color*(1-weight)+sample*weight;
      }
     }
    }
    if(paired&&id===6)for(let n=0;n<4;n++)paired.data[i+n]=d[i+n];
    if(front&&(id===6||id===7&&s.job==='warrior'||id>=10||id===8)){
     for(let n=0;n<4;n++)front.data[i+n]=d[i+n];
    }
   }
  }
  g.putImageData(px,pad,pad);
  g.save();g.translate(pad-l*sx,pad-t*sy);g.scale(sx,sy);
  // The short-weapon throw/punch sheets leave a hand empty. Keep the
  // other blade behind the belt and in front of the trailing cape.
  if(stowed||overlap){
   g.save();g.globalCompositeOperation='destination-over';
   const tier=weapon?.warriorBasic?weapon.tier:0;
   const [x,y]=overlap?r.guard:r.hip;
   g.translate(x-R*(overlap ? .012 : .105),y-R*(overlap ? .012 : .015));
   if(overlap){
    // Both hands overlap as the spin starts. Separate the far blade just
    // enough to keep the two tips readable at field scale.
    const blade=surface(w,h);
    blade.getContext('2d').putImageData(paired,0,0);
    g.rotate(.36);
    g.drawImage(blade,l-x,t-y,W,H);blade.width=0;
   }else{
    const trim=['#b8a7a2','#f0bf69','#9fccff','#94bda3','#d6d8ef'][tier];
    const scabbard=['#654335','#7a3430','#344c76','#344536','#6e283c'][tier];
    const length=s.kit==='swordShield'?42:33;
    g.rotate(-.4);g.scale(R/100,R/100);
    const bar=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
    // destination-over paints highlights first, then the backing.
    bar(-length+1,-2,3,4,trim);bar(-length+3,-2,length-6,1,trim);
    bar(-7,-2,2,4,trim);bar(1,-6,1,12,trim);bar(10,-2,2,4,trim);
    bar(-length+1,-2,length-1,4,scabbard);bar(3,-1,7,2,scabbard);
    bar(0,-7,3,14,'#2b1e22');bar(-length,-3,length+12,6,'#2b1e22');
   }
   g.restore();
  }
  if(cape){
   g.save();g.globalCompositeOperation='destination-over';
   const mantle=cape.warriorBasic?cape.tier:cape.set==='vampire'?5:cape.set==='storm'?6:cape.set==='lion'?4:-1;
   const frontal=s.move==='front'||direction==='front'||direction==='back';
   const walk=s.move.includes('walk'),jump=s.move.includes('jump');
   const sign=direction==='left'?-1:1;
   // Bring the top edge inside the shoulder silhouette, even on lean frames.
   const neck=r.shirtCenter[0];
   g.translate(frontal?neck:r.cape[0]*.55+neck*.45,r.cape[1]-.018*R);
   if(frontal){
    stamp(cape,-R*.265,-R*.035,R*.53,R*.565);
   }else if(cape.starter&&window.PrologueParts?.cloak){
    const cloth=surface(160,110),unit=R/154;
    const m=walk?'walk':jump?'jump':s.move==='basic'?'punch':'idle';
    window.PrologueParts.cloak(cloth.getContext('2d'),{ax:112,ay:8,u:1,m,
     k:Math.min(k,5),phase:2*Math.PI*k/s.count},cape.stage===1,cape.stage===2);
    g.scale(sign*unit,unit);g.drawImage(cloth,-112,-8);
   }else if(mantle>=0){
    g.scale(sign,1);
    const tilt=Math.atan2(sign*(r.cape[0]-r.hip[0]),r.hip[1]-r.cape[1]);
    // Keep the clasp fixed, swing the hem in phase with the stride.
    const swing=Math.sin(2*Math.PI*k/s.count);
    // The trailing greatsword covers the default hem in a running stance.
    // Lift the cloth behind the guard without rotating the weapon or its hand.
    const lift=s.kit==='greatsword'&&(walk||jump)?.37:0;
    const drift=walk?.48+.085*swing:jump?.64+.12*swing:.31+.06*swing;
    g.rotate(Math.max(-.53,Math.min(.42+lift,drift-.60+tilt*.41+lift)));
    tile(g,18+mantle,-R*.435,-R*.083,R*.51,R*.61);
   }else{
    // The road cloaks use a straight silhouette. Pivot at the clasp and
    // let the hem trail the gait, then fall back against the body on landing.
    if(cape.roadBasic&&(walk||jump)){
     const phase=k/s.count;
     g.rotate(walk?.28+.10*Math.sin(2*Math.PI*phase):.12+.40*Math.sin(Math.PI*phase));
    }
    stamp(cape,-R*.27,-R*.04,R*.39,R*.48);
   }
   g.restore();
  }
  if(weapon?.starter&&r.gripZone){
   // The near fist switches from trailing to leading halfway through a stride.
   const [x,y]=r.gripZone,size=R*.30;
   const reach=Math.max(0,Math.min(1,.5+(x-r.shirtCenter[0])/(.31*R)));
   const angle=s.move==='basic'?[-1.94,-1.84,-2.07,-2.36,-2.12,-1.94][k]??-2.2:
    s.move==='walk'?-.14-1.34*reach:s.move==='jump'?-.2-.84*reach:0;
   g.save();g.translate(x,y);g.rotate(angle);g.scale(size/84,size/84);
   // Put only the grip behind the knuckles. Keep the guard outside the fist.
   g.beginPath();g.rect(-84,-84,168,168);g.moveTo(8,0);g.arc(0,0,8,0,Math.PI*2);g.clip('evenodd');
   const stage=weapon.stage;
   if(attachments.bladeArt&&stage===2){
    g.drawImage(attachments.bladeArt,0,0,128,128,-66,-28,86,86);
   }else if(attachments.bladeArt){
    const crop=stage===0?[55,745,170,170]:[251,8,165,172];
    const outline=stage===0?'M27 160L39 119L80 76L69 68L78 58L93 60L119 26L129 16L144 19L152 32L148 43L116 74L125 87L119 101L106 95L74 132Z':
     'M9 165L31 109L77 69L62 63L68 52L90 53L121 20L132 7L148 9L161 23L159 36L145 45L114 77L130 95L121 106L104 98L73 133L28 164Z';
    g.scale(.48,.48);g.translate(stage===0?-118:-120,stage===0?-44:-43);
    g.clip(new Path2D(outline));g.drawImage(attachments.bladeArt,...crop,0,0,170,170);
   }else stamp(weapon,-59,-20,84,84);
   g.restore();
  }
  // Fit the crown independently of the original hair mask. The brow stays
  // fixed while brims, horns and plumes extend beyond the fitted band.
  if(head&&s.job==='warrior'&&!wrap){
   const straight=direction==='front',rear=direction==='back';
   const ratio=hat.starter?(straight?[.92,.90,.89]:[.82,.82,.84])[hat.stage]:
    hat.warriorBasic?(straight?[.91,.92,.91,.88,.93]:[.84,.90,.86,.82,.85])[profile]:
    hat.set==='lion' ? .92 : profile===8 ? 1 : .88;
   const lift=hat.starter&&!straight&&hat.stage===1 ? .105 : 0;
   const dx=straight||rear?0:(direction==='left'?1:-1)*.025;
   // The hit/fall and story renderers reuse the same cached cells.
   // Limit extra hair width in a long stride so the band stays close
   // to its resting width when switching between standing and walking.
   const stance=['idle','side','walk','front'].includes(s.move);
   const cap=R*(s.sex==='female' ? .319 : .33);
   const width=stance?Math.max(head.width*.92,Math.min(head.width,cap)):head.width;
   head={...head,width:Math.max(head.width*.805,width*ratio),x:head.x+head.width*dx,y:head.y-head.width*lift};
  }
  if(head&&hat.roadBasic){
   // Headbands follow the brow and leave the hair above them intact.
   const width=head.width*1.26;
   g.save();g.translate(head.x,head.y-.035*width);g.rotate(head.angle);
   if(banded){
    g.beginPath();g.rect(-width*.49,-width*.26,width,width*.29);g.clip();
    stamp(hat,-width*.49,-width*(.26+.29*10/42),width,width*.29*52/42,52);
   }else{
    if((s.job==='archer'&&hat.index===0)!==(direction==='left'))g.scale(-1,1);
    const height=width*hat.cut/113;
    stamp(hat,-width*.5,-height,width,height,hat.cut);
   }
   g.restore();
  }else if(head&&hat.starter&&direction!=='front'&&s.move!=='front'){
   g.save();
   if(direction==='left'){g.translate(head.x*2,0);g.scale(-1,1)}
   g.globalCompositeOperation='destination-over';window.LeafHatFit.draw(g,head,hat.id,true,attachments.hatArt);
   g.globalCompositeOperation='source-over';window.LeafHatFit.draw(g,head,hat.id,false,attachments.hatArt);g.restore();
  }else if(head&&direction==='front'&&hat.warriorBasic&&window.LeafFrontHat){
   g.save();g.translate(head.x,head.y);g.rotate(head.angle);
   const unit=head.width/112;
   g.scale(unit,unit);g.translate(0,-45);
   window.LeafFrontHat(g,hat,(it,x,y,w,h,clip)=>{
    g.save();g.clip(new Path2D(clip));stamp(it,x,y,w,h);g.restore();
   },(d,fill,edge='#311e21',width=1.6)=>{
    const path=new Path2D(d);g.fillStyle=fill;g.fill(path);g.strokeStyle=edge;g.lineWidth=width;g.stroke(path);
   },fn=>{g.save();fn();g.scale(-1,1);fn();g.restore()});
   g.restore();
  }else if(head&&profile>=0&&direction!=='front'){
   g.save();g.translate(head.x,head.y);g.rotate(head.angle);
   if(direction==='left')g.scale(-1,1);
   if(wrap){
    // The band spans 88 atlas pixels. Allow a wider fit in close-up jumps.
    const band=Math.max(head.width*.80,Math.min(R*.28,head.width*.93));
    const unit=band/88,forward=Math.max(0,head.width-.365*R)*.4;
    g.translate(forward-.03*head.width,.008*head.width);
    g.scale(unit,unit*1.04);
   }else g.scale(head.width/88,head.width/88);
   if(direction==='back')tile(g,profile+9,-96,-119,192,192);
   else tile(g,profile,-96,-126,192,192);
   g.restore();
  }else if(head){
   const tier=hat.tier,wide=tier===2||tier===3||hat.set==='rage';
   const width=head.width*(wide?1.53:1.24);
   const cut=hat.warriorBasic?[52,57,65,50,61][tier]:hat.set==='rabbit'?78:83;
   const height=width*(hat.starter?(hat.stage===2?.97:.80):hat.set==='rabbit'?1.03:hat.set==='fairy'?.94:tier===4?.93:.58);
   g.save();g.translate(head.x,head.y);g.rotate(head.angle);
   if(tier===4||tier===1||hat.set==="lion"&&direction!=="left")g.scale(-1,1);
   stamp(hat,-width*.5,-height+width*(hat.starter?.067:tier===4?-.065:-.045),width,height,cut);g.restore();
  }
  // The female overhead wind-up sheet contains only the hilt. The
  // knuckles define the grip; leave the original fingers in front.
  if(lifting){
   const tier=weapon?.warriorBasic?weapon.tier:0;
   const [x,y]=r.freeHandZone;
   g.save();g.translate(x-12,y-23);g.rotate(1.92);
   g.scale(R*.00625,R*.00625);
   g.beginPath();g.rect(-78,-8,94,87);g.clip();
   g.drawImage(atlas,0,tier*96,96,96,-70,-24,96,96);
   g.restore();
  }
  g.restore();
  if(front){
   const overlay=surface(w,h);overlay.getContext('2d').putImageData(front,0,0);
   g.drawImage(overlay,pad,pad);overlay.width=0;
  }
  return {image:out,x:l-pad/sx,y:t-pad/sy,w:out.width/sx,h:out.height/sy};
 }
 function prepare(actor,sex,items){
  const job=actor.job,kit=job==='fighter'?'unarmed':actor.equipment?.weapon||'unarmed';
  const stages=Object.values(items).filter(it=>it.starter).map(it=>it.stage);
  const key=job+'/'+sex+'/'+kit+'/'+[...new Set(stages)].sort().join('')+'/'+(items.hat?.starter?items.hat.id:'')+'/'+(items.weapon?.starter||items.weapon?.roadBasic||items.weapon?.set==='lion'?items.weapon.id:'')+'/'+Number(Object.values(items).some(it=>it.job&&!it.warriorBasic&&!it.kit));
  if(pack?.key!==key){
   pack?.controller.abort();
   const profile=parts[job],controller=new AbortController();
   const next=pack={key,controller};
   // The field draws the native sheet while the layers are being decoded. A
   // transient failed image used to leave the same kit undressed until a swap.
   // Retry only the failed source, once, while this outfit still owns the pack.
   const recover=async request=>{
    try{return await request()}
    catch(error){
     if(controller.signal.aborted||pack!==next)throw error;
     if(window.setTimeout)await new Promise(resolve=>window.setTimeout(resolve,180));
     if(controller.signal.aborted||pack!==next)throw error;
     return request();
    }
   };
   next.ready=Promise.all([
    recover(()=>(profile.loadPack??profile.load)(sex,kit,controller.signal)),
    job==='warrior'?recover(()=>window.LeafFirstJob.basicIcons()):null,
    window.LeafSharedArmor.ready,recover(loadProfiles),
    recover(()=>window.LeafFirstJob.starterReady?.(items)),
    items.weapon?.roadBasic||items.weapon?.set==='lion'?recover(()=>window.LeafFirstJob.weaponIcons()):null,
    Object.values(items).some(it=>it.job&&!it.warriorBasic&&!it.kit)?recover(()=>window.LeafSharedArmor.prepare(job)):null])
    .then(([index,atlas,,,art])=>{if(pack===next)Object.assign(next,{index,atlas,...art})})
    .catch(e=>{if(!controller.signal.aborted)console.warn('필드 장비 원본 로드 실패',key,e)});
  }
  if(frames?.items!==items||frames.pack!==pack||frames.actor!==actor||frames.uniform!==actor.equipment?.armor)
   frames={actor,pack,items,uniform:actor.equipment?.armor,cache:new Map(),bytes:0};
  return pack.ready;
 }
 function obtain(s,k,image){
  const key=s.frames[k],cache=frames.cache;
  let piece=cache.get(key);
  if(piece===undefined){
   try{piece=template(s,k,frames.items,pack.atlas,image)}
   catch(e){console.warn('필드 장비 합성 실패',s.path,k,e);piece=null}
   if(piece){
    frames.bytes+=piece.image.width*piece.image.height*4;
    while(cache.size&&frames.bytes>limit){
     const oldest=cache.keys().next().value,old=cache.get(oldest);
     if(old){frames.bytes-=old.image.width*old.image.height*4;old.image.width=0}
     cache.delete(oldest);
    }
   }
  }
  cache.delete(key);cache.set(key,piece);
  return piece;
 }
 function draw(g,image,args){
  if(!pack?.index||!image||args.length!==8&&args.length!==4)return g.drawImage(image,...args);
  let path=paths.get(image);
  if(path===undefined){
   path=(image.src||'').match(/assets\/(?:warrior|mage|fighter|archer)\/[\w/-]+\.webp/)?.[0]||'';
   paths.set(image,path);
  }
  const s=pack.index.get(path);
  if(!s||image.naturalWidth!==s.width||image.naturalHeight!==s.height)return g.drawImage(image,...args);
  const [sx,sy,w,h,x,y,dw,dh]=args.length===8?args:[0,0,s.width,s.height,...args];
  const k=Math.round(sy/h)*s.cols+Math.round(sx/w)-s.first;
  if(!s.frames[k]||Math.abs(w-s.width/s.cols)>.01||Math.abs(h-s.height/s.rows)>.01||
   Math.abs(sx-Math.round(sx/w)*w)>.01||Math.abs(sy-Math.round(sy/h)*h)>.01)return g.drawImage(image,...args);
  const piece=obtain(s,k,image);
  // Prepare a single upcoming pose only when the renderer has spare time.
  const owner=frames,next=k+1;
  if(window.requestIdleCallback&&s.frames[next]&&!owner.pending&&!owner.cache.has(s.frames[next])){
   owner.pending=true;
   window.requestIdleCallback(deadline=>{
    owner.pending=false;
    if(owner===frames&&owner.pack===pack&&owner.actor===p&&deadline.timeRemaining()>6&&!owner.cache.has(s.frames[next]))
     obtain(s,next,image);
   });
  }
  if(!piece)return g.drawImage(image,...args);
  return g.drawImage(piece.image,x+piece.x*dw/w,y+piece.y*dh/h,piece.w*dw/w,piece.h*dh/h);
 }
 function view(g){
  if(!views.has(g)){
   const methods=new Map([['drawImage',(image,...args)=>draw(g,image,args)]]);
   views.set(g,new Proxy(g,{get(target,key){
    if(methods.has(key))return methods.get(key);
    const value=target[key];if(typeof value!=='function')return value;
    const fn=value.bind(target);methods.set(key,fn);return fn;
   },set(target,key,value){target[key]=value;return true}}));
  }
  return views.get(g);
 }
 // Story time continues while combat is paused. Reuse each field cell's
 // equipment, padded bounds and foot anchor without touching the combat clock.
 function scene(signal){
  const actor=p;
  if(!actor?.job||actor.secondJob||!parts[actor.job])return null;
  const items=window.LeafFirstJob.load(actor).visible;
  if(!Object.keys(items).length)return null;
  const sex=custom.gender==='female'?'female':'male',slot=activeCharacterSlot;
  const ready=prepare(actor,sex,items);
  let owner=frames;
  // Decoding a job atlas may invalidate the inventory cache once. Accept
  // the refreshed frame owner only if every equipped piece is unchanged.
  const valid=()=>{
   if(signal?.aborted||actor!==p||slot!==activeCharacterSlot||p.secondJob||
      sex!==(custom.gender==='female'?'female':'male'))return false;
   const current=window.LeafFirstJob.load(actor).visible;
   if(owner===frames&&current===items)return true;
   if(frames?.pack!==owner.pack||frames.actor!==actor||frames.uniform!==owner.uniform||
      frames.items!==current||Object.keys(current).length!==Object.keys(items).length||
      !Object.keys(items).every(key=>items[key]===current[key]))return false;
   owner=frames;return true;
  };
  const record={clips:{},failed:false};
  async function clip(s){
   const image=portraitLayer(s.path.split('/').pop().slice(0,-5),s.job);
   if(image.decode)await image.decode();
   if(image.naturalWidth!==s.width||image.naturalHeight!==s.height)throw Error(s.path);
   return {s,image};
  }
  record.ready=ready.then(async()=>{
   if(!valid()||!owner.pack.index)return;
   const list=[...owner.pack.index.values()];
   const walk=list.find(s=>s.move==='walk'||s.move==='field-walk');
   const idle=list.find(s=>s.move==='idle')||list.find(s=>s.move==='side');
   if(!walk)return;
   let requests;
   painting=true;
   try{requests=[clip(walk),idle?clip(idle):null]}finally{painting=false}
   const [moving,standing]=await Promise.all(requests);
   if(!valid())return;
   record.clips={walk:moving,idle:standing||moving};
   record.draw=(g,motion,x=0,y=0,scale=.85*.85,dir=1)=>{
    if(!valid()||!motion||!record.clips[motion.state])return false;
    const {s,image}=record.clips[motion.state];
    const phase=motion.cycle??motion.index/6;
    const k=motion.state==='idle'&&!standing?0:Math.floor(phase*s.count)%s.count;
    const piece=obtain(s,k,image);
    if(!piece)return false;
    const [rx,ry]=s.frames[k].rig.root||s.root,u=124*scale/(.85*s.ref);
    g.save();
    try{
     g.translate(x,y);g.scale(dir,1);g.imageSmoothingEnabled=false;
     g.drawImage(piece.image,(piece.x-rx)*u,(piece.y-ry)*u,piece.w*u,piece.h*u);
    }finally{g.restore()}
    return true;
   };
  }).catch(err=>{
   if(valid())console.warn('컷신 장비 불러오기 실패',err);
  }).finally(()=>{record.failed=!record.draw});
  return record;
 }
 const native=window.hero;
 if(typeof native==='function')window.hero=function(g,x,y,scale,walk,pose,npc,front){
  if(!npc&&!front&&pack&&(frames?.actor!==p||!p?.job||p.secondJob)){
   pack.controller.abort();pack=frames=null;
  }
  if(!npc&&!front&&!pose&&!painting&&p?.job&&!p.secondJob&&typeof StoryEvents!=='undefined'&&
     StoryEvents.drawOutfit?.(g,x,y,scale))return;
  if(npc||front||painting||!p?.job||p.secondJob||!parts[p.job]||window.LeafSharedWear.preview()||window.LeafWeaponWear?.preview())
   return native.apply(this,arguments);
  const items=window.LeafFirstJob.load(p).visible;
  if(!Object.keys(items).length){pack?.controller.abort();pack=frames=null;return native.apply(this,arguments)}
  prepare(p,custom.gender==='female'?'female':'male',items);
  painting=true;
  try{return native.call(this,view(g),x,y,scale,walk,pose,npc,front)}
  finally{painting=false}
 };
 return Object.freeze({prepare,scene,loadProfiles,rearHat,workFrame:template,get painting(){return painting}});
})();
