'use strict';
// Canvas coordinates belong to the source cell. Only the outer transform mirrors them.
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LeafJobLayers=api;
})(globalThis,()=>{
 // Render bindings only. The native equipment record owns both switches.
 const profiles={
  warrior:['전사',['greatsword','dualBlades','swordShield'],['shirt']],
  mage:['마법사',['staff','spellbook','distanceStaff','orb'],['shirt','pants','glove','backCape']],
  archer:['궁수',['shortbow','longbow','crossbow'],['shirt']],
  fighter:['격투가',['handWrap','leatherFist','ironFist'],['shirt','pants']]
 };
 function firstJob(actor,kit=actor?.equipment?.weapon){
  if(!actor||actor.secondJob||!Object.hasOwn(profiles,actor.job))return null;
  const [name,kits,armorLayers]=profiles[actor.job];
  if(kit!=null&&!kits.includes(kit))return null;
  const paired=kit==='dualBlades'||kit==='swordShield';
  const weaponLayers=kit==null?[]:paired?['weapon','offhand']:
   actor.job==='fighter'?['handGear']:actor.job==='archer'?['weapon','bowstring','arrow']:['weapon'];
  const kind=actor.job==='fighter'?'격투 무기':'무기';
  return {job:actor.job,kit:kit??'unarmed',weaponLayers,armorLayers:[...armorLayers],
   armor:actor.equipment?.armor===true,
   weaponTag:name+' · '+(kit==null?'무기 해제':paired?'주·보조 일체형':kind),
   armorTag:name+' · 방어구'};
 }
 const slots=Object.freeze(['body','hair','hat','shirt','pants','boots','gloves','cape','weapon','offhand']);
 const order=Object.freeze(['quiver','backCape','backHair','backWeapon','backOffhand','farArm','farGlove',
  'body','pants','boots','shirt','capeClasp','hair','hat','offhand','bowstring','weapon','arrow','nearArm','glove',
  'frontWeapon','frontOffhand','fingers','handGear','effect']);
 const weapons=new Set(['handGear','bowstring','arrow','backWeapon','weapon','frontWeapon','backOffhand','offhand','frontOffhand']);
 const far=new Set(['farGlove','backOffhand','offhand','frontOffhand']);
 const points=['brow','cape','shoulder','elbow','shirtCenter','hip','pantsCenter','gripZone'];
 const finite=Number.isFinite;
 const point=p=>Array.isArray(p)&&p.length>=2&&p.every(finite);
 function frame(s,k){
  if(!Number.isInteger(k)||k<0||k>=s.count||!point(s.root)||!(s.ref>0))throw RangeError('invalid job frame');
  const tile=k+s.first,w=s.width/s.cols,h=s.height/s.rows;
  if(!Number.isInteger(w)||!Number.isInteger(h)||tile<0||tile>=s.cols*s.rows)throw RangeError('invalid source cell');
  return {k,tile,w,h,sx:(tile%s.cols)*w,sy:Math.floor(tile/s.cols)*h,root:s.root,ref:s.ref};
 }
 function template(s,k){
  const f=frame(s,k);
  return {version:1,source:s.path,sha256:s.sha256,k,tile:f.tile,root:[...f.root],
   ...Object.fromEntries(points.map(p=>[p,null])),hatRad:null,shoulderRad:null,
   knees:[null,null],bootTops:[null,null],farHandHidden:null,freeHandZone:null,
   weaponVisible:null,guard:null,bladeRad:null,bladeLength:null};
 }
 // A template is intentionally incomplete until an artist checks each joint and depth.
 function validate(s,k,a){
  const f=frame(s,k),issues=[];
  if(a?.version!==1||a.source!==s.path||a.sha256!==s.sha256||a.k!==k||a.tile!==f.tile)issues.push('source');
  if(!point(a?.root)||a.root.length!==2||a.root.some((v,i)=>v!==f.root[i]))issues.push('root');
  for(const key of points)if(!point(a?.[key]))issues.push(key);
  for(const key of ['hatRad','shoulderRad'])if(!finite(a?.[key]))issues.push(key);
  for(const key of ['knees','bootTops'])if(!Array.isArray(a?.[key])||a[key].length!==2||!a[key].every(point))issues.push(key);
  for(const key of ['farHandHidden','weaponVisible'])if(typeof a?.[key]!=='boolean')issues.push(key);
  if(!a?.farHandHidden&&!point(a?.freeHandZone))issues.push('freeHandZone');
  if(a?.weaponVisible){
   if(!point(a.guard)||!finite(a.bladeRad)||!finite(a.bladeLength)||a.bladeLength<=0)issues.push('weapon');
  }else if(a?.guard!==null||a?.bladeRad!==null||a?.bladeLength!==null)issues.push('hidden weapon');
  return issues;
 }
 function world(f,xy,x,y,unit,dir){
  return [x+dir*(xy[0]-f.root[0])*unit,y+(xy[1]-f.root[1])*unit];
 }
 function validCrop(image,sx,sy,w,h){
  return image&&image.complete!==false&&w>0&&h>0&&sx>=0&&sy>=0&&
   sx+w<=(image.naturalWidth??image.width)&&sy+h<=(image.naturalHeight??image.height);
 }
 // The installed fighter atlas stores [source X,Y,W,H, destination X,Y] for both gloves.
 function patch(g,image,rect,x=0,y=0,unit=1){
  if(!rect)return false;
  const [sx,sy,w,h,dx,dy]=rect;
  if(!validCrop(image,sx,sy,w,h)||!finite(dx)||!finite(dy))return false;
  g.drawImage(image,sx,sy,w,h,x+dx*unit,y+dy*unit,w*unit,h*unit);
  return true;
 }
 function visible(name,rig){
  if(rig?.weaponVisible===false&&weapons.has(name))return false;
  if(rig?.farHandHidden&&far.has(name))return false;
  return true;
 }
 // Layers can share the base grid, use a trimmed atlas patch, or mount on a measured joint.
 function paint(g,f,layer,rig){
  const {image,rect,mount,pivot=[0,0],angle=0}=layer;
  if(rect)return patch(g,image,rect);
  if(!mount){
   if(!validCrop(image,f.sx,f.sy,f.w,f.h))return false;
   g.drawImage(image,f.sx,f.sy,f.w,f.h,0,0,f.w,f.h);
  }else{
   const pos=rig?.[mount];
   if(!point(pos)||!point(pivot)||!finite(angle)||!image||image.complete===false)return false;
   g.save();
   try{g.translate(pos[0],pos[1]);g.rotate(angle);g.drawImage(image,-pivot[0],-pivot[1])}
   finally{g.restore()}
  }
  return true;
 }
 function draw(g,{sheet,k,x,y,unit,dir=1,layers,rig}){
  const f=frame(sheet,k);
  if(![x,y,unit].every(finite)||unit<=0||Math.abs(dir)!==1)throw RangeError('invalid job transform');
  if(rig&&validate(sheet,k,rig).length)throw Error('incomplete or mismatched job rig');
  const base=layers?.body;
  if(base?.rect){
   const [sx,sy,w,h,dx,dy]=base.rect;
   if(!validCrop(base.image,sx,sy,w,h)||![dx,dy].every(finite)||
      dx<0||dy<0||dx+w>f.w||dy+h>f.h)return false;
  }else if(!validCrop(base?.image,f.sx,f.sy,f.w,f.h))return false;
  g.save();
  try{
   g.translate(x,y);g.scale(dir*unit,unit);g.translate(-f.root[0],-f.root[1]);
   g.imageSmoothingEnabled=false;
   const fit=globalThis.LeafHatFit,hat=layers.hat;
   const pose=hat?.fitId&&fit?fit.job(hat.sheet??sheet,k):null;
   if(pose)fit.draw(g,pose,hat.fitId,true);
   for(const name of order){
    if(name==='hat'&&pose)fit.draw(g,pose,hat.fitId);
    else if(layers[name]&&visible(name,rig)){
     if(pose&&(name==='body'||name==='hair'||name==='backHair')){
      g.save();
      try{fit.clipHair(g,hat.sheet??sheet,k,hat.fitId);paint(g,f,layers[name],rig)}
      finally{g.restore()}
     }else paint(g,f,layers[name],rig);
    }
   }
   return true;
  }finally{g.restore()}
 }
 return Object.freeze({version:1,firstJob,slots,order,frame,template,validate,world,patch,draw});
});
