'use strict';
// Read-only equipment appearance. The existing source motion supplies its own weapon geometry,
// occlusion and handedness. No animation clocks or game state are changed.
((root,make)=>{
 const api=make(typeof module==='object'&&module.exports?require('./weapon-catalog.js'):root.LeafFirstWeapons);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LeafWeaponArt=api;
})(globalThis,catalog=>{
 const colors={
  lion:['8f2630','e9b44b','fff0b2','f16a36'],
  citadel:['325d83','85c9ec','e8fbff','48e4fa'],
  stars:['452572','b381e6','f2e1ff','b6eaff'],
  sun:['718b62','dfc278','fff9dc','9bedc7'],
  grove:['4b4128','9cb44b','e4de99','76d153'],
  falcon:['315583','84b8ee','eef8ff','e6bc70'],
  tiger:['70412b','ed9432','ffe3a1','fc5d27'],
  dragon:['352839','a33c58','e3b9cf','f74963']
 };
 const rgb=h=>h.match(/../g).map(c=>parseInt(c,16));
 const palettes=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,v.map(rgb)]));
 const originals=new WeakMap(),variants=new WeakMap();
 const valid=(item,job,kit)=>!!item&&catalog.get(item.id,job)===(originals.get(item)||item)&&item.kit===kit;
 // Stable identity per appearance and level invalidates only the affected field frames.
 function enhanced(item,level){
  if(!item||!Number.isInteger(level)||level<1||level>(globalThis.LeafForge?.limit??10))return item;
  // Higher ranks retain the gold tint. Reuse its cached frames.
  level=Math.min(3,level);
  const base=originals.get(item)||item;
  if(!valid(base,base.job,base.kit))return item;
  if(!variants.has(base))variants.set(base,[]);
  const list=variants.get(base);
  if(!list[level]){
   list[level]=Object.freeze({...base,glow:level});
   originals.set(list[level],base);
  }
  return list[level];
 }
 const light=[null,[120,241,255],[202,151,255],[255,222,112]];
 function illuminate(bytes,p,level,accent){
  const tint=light[level];if(!tint)return;
  const strength=(accent ? .76 : .16)+level*.07;
  for(let i=0;i<3;i++)bytes[p+i]+=(255-bytes[p+i])*tint[i]/255*strength;
 }
 const isWeapon=(job,id)=>id===6||job==='warrior'&&id===7;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
 const mix=(a,b,t,c)=>a[c]+(b[c]-a[c])*clamp(t);
 // All visible pixels stay in the native alpha silhouette. Fingers, body, projectiles,
 // archer string/arrows, effects and uncovered regions are deliberately untouched.
 function tone(bytes,p,palette,motif,accent){
  const r=bytes[p],g=bytes[p+1],b=bytes[p+2],v=(3*r+5*g+2*b)/10;
  if(!bytes[p+3]||v<27)return;
  const [dark,metal,light,gem]=palette;
  for(let c=0;c<3;c++){
   let x=v<120?dark[c]*(.34+.66*clamp((v-27)/93)):
     v<200?mix(dark,metal,(v-120)/80,c):mix(metal,light,(v-200)/55,c);
   // Keep original specular texture and a small amount of local color contrast.
   x=x*.84+v*.16+((c===0?r:c===1?g:b)-v)*.08;
   if(motif&&v>85)x+=(gem[c]-x)*accent;
   bytes[p+c]=Math.round(clamp(x,0,255));
  }
 }
 function axis(cell,id,item){
  const r=cell.rig||{},off=id===7?r.offhand:null;
  if(off?.center){
   const c=off.center,span=Math.max(3,cell.span*.16);
   return {origin:c,dx:1,dy:0,length:span,radial:true};
  }
  if(item.kit==='orb'||item.kit==='spellbook'){
   const origin=r.focus||r.guard||r.gripZone;
   return origin?{origin,dx:1,dy:0,length:Math.max(4,cell.span*.22),radial:true}:null;
  }
  if(r.bow?.tips?.length===2&&r.bow.tips.every(Boolean)){
   const [a,b]=r.bow.tips,dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
   if(length>0)return {origin:a,dx:dx/length,dy:dy/length,length,radial:false};
  }
  const g=off?.guard||r.guard,ang=off?.bladeRad??r.bladeRad,len=off?.bladeLength??r.bladeLength;
  if(g&&Number.isFinite(ang)&&len>0)return {origin:g,dx:Math.cos(ang),dy:Math.sin(ang),length:len,radial:false};
  return null;
 }
 // Engraving travels with the measured weapon axis instead of screen coordinates.
 // Lion/dragon flames, ice/star diamonds, prayer/leaf emblems and falcon/tiger stripes.
 function engraving(item,u,v,radial){
  const a=Math.abs(v),q=Math.abs(u);
  if(radial){
   if(item.set==='citadel'||item.set==='stars')return Math.abs(q+a-.34)<.035||q<.035&&a<.28||a<.035&&q<.28;
   if(item.set==='sun'||item.set==='grove')return Math.abs(Math.hypot(u,v)-.29)<.04||Math.abs(v-u*.55)<.04&&q<.26;
   return Math.abs(a-(.17+q*.44))<.04&&q<.3||a<.04&&q<.22;
  }
  if(u<.06||u>.92)return false;
  if(item.set==='citadel'||item.set==='stars')return Math.abs(a+Math.abs((u*4%1)-.5)*.17-.058)<.014;
  if(item.set==='sun'||item.set==='grove')return a<.022+.015*Math.sin(u*25)||Math.abs(a-.05)<.009&&u*6%1<.23;
  if(item.set==='falcon'||item.set==='tiger')return a<.11&&(u*8+v*5+10)%1<.14;
  return Math.abs(v-.035*Math.sin(u*38))<.016;
 }
 function paint(bytes,cell,item,job,kit){
  if(!valid(item,job,kit)||!cell||bytes.length!==cell.W*cell.H*4||cell.mask.length!==cell.W*cell.H)return 0;
  const palette=palettes[item.set],axes={6:axis(cell,6,item),7:axis(cell,7,item)};
  let n=0;
  for(let i=0;i<cell.mask.length;i++){
   const id=cell.mask[i],p=i*4;
   if(!isWeapon(job,id)||!bytes[p+3])continue;
   const a=axes[id];let motif=false;
   if(a){
    const x=cell.l+i%cell.W-a.origin[0],y=cell.t+Math.floor(i/cell.W)-a.origin[1];
    const u=(x*a.dx+y*a.dy)/a.length,v=(-x*a.dy+y*a.dx)/a.length;
    motif=engraving(item,u,v,a.radial);
   }
   tone(bytes,p,palette,motif,.53);
   if(item.glow)illuminate(bytes,p,item.glow,motif||bytes[p+1]>185);
   n++;
  }
  return n;
 }
 function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 // Optional piece is an already composited armor/cloth frame. Its rectangle is
 // normalized to a full cell before dyeing only the weapon mask.
 function render(image,s,k,item,piece=null){
  const f=globalThis.LeafJobLayers.frame(s,k),cell=s.frames[k],{l,t,W,H}=cell;
  if(!valid(item,s.job,s.kit))return piece;
  const canvas=surface(f.w,f.h),g=canvas.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,f.sx,f.sy,f.w,f.h,0,0,f.w,f.h);
  if(piece){
   const [sx,sy,w,h,x,y]=piece.rect;
   g.clearRect(x,y,w,h);g.drawImage(piece.image,sx,sy,w,h,x,y,w,h);
  }
  const px=g.getImageData(l,t,W,H);
  // Copy ink and alpha from the original weapon pixels, including edges. An
  // armor overlay can graze a raised weapon; it must not overwrite that weapon.
  if(piece){
   const native=surface(W,H),ng=native.getContext('2d',{willReadFrequently:true});
   ng.drawImage(image,f.sx+l,f.sy+t,W,H,0,0,W,H);
   const src=ng.getImageData(0,0,W,H).data;
   for(let i=0;i<cell.mask.length;i++)if(isWeapon(s.job,cell.mask[i])&&src[i*4+3])px.data.set(src.subarray(i*4,i*4+4),i*4);
   native.width=0;
  }
  paint(px.data,cell,item,s.job,s.kit);g.putImageData(px,l,t);
  return {image:canvas,rect:[0,0,f.w,f.h,0,0]};
 }
 // Fighter gloves are an existing transparent atlas without body pixels.
 // Its separate front portrait is handled by render() like other professions.
 function handAtlas(image,item){
  if(!valid(item,'fighter',item?.kit)||!image?.width||!image.height)return image;
  const c=surface(image.width,image.height),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,0,0);const px=g.getImageData(0,0,c.width,c.height),p=palettes[item.set];
  for(let i=0;i<px.data.length;i+=4)if(px.data[i+3]){
   tone(px.data,i,p,false,0);
   if(item.glow)illuminate(px.data,i,item.glow,px.data[i+1]>165);
  }
  g.putImageData(px,0,0);
  return Object.assign(c,{complete:true,naturalWidth:c.width,naturalHeight:c.height});
 }
 // Scope the trial to exactly one actor/slot/sex/job/native weapon type.
 function trial(context){
  let selected=null;
  function current(){
   const now=context();
   if(selected&&(!now||now.actor!==selected.actor||now.slot!==selected.slot||
      now.sex!==selected.sex||now.job!==selected.job||now.kit!==selected.kit||now.secondJob))selected=null;
   return selected?.item??null;
  }
  function show(id){
   if(id==null||id===''){selected=null;return true}
   const now=context(),item=now&&catalog.get(id,now.job);
   if(!now||now.secondJob||!valid(item,now.job,now.kit))return false;
   selected={...now,item};return true;
  }
  return Object.freeze({current,show});
 }
 return Object.freeze({enhanced,valid,isWeapon,paint,render,handAtlas,trial});
});
