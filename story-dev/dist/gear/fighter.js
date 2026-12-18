'use strict';
((root,make)=>{
 if(typeof module==='object'&&module.exports)module.exports=make(require('./job-parts.js'));
 else root.LeafFighterParts=make(root.LeafJobParts);
})(globalThis,create=>{
 // Only dye the orange uniform. Preserve the ink, skin and dark piping.
 function undress(bytes,p,id){
  if(id!==2&&id!==3)return;
  const r=bytes[p],g=bytes[p+1],b=bytes[p+2];
  if(r<45||r-g<20||g-b<9||b>104||b>.68*g)return;
  const y=(r*3+g*4+b)/8;
  if(id===2){
   bytes[p]=y*1.24+21;bytes[p+1]=y*1.17+15;bytes[p+2]=y*.98+10;
  }else{
   bytes[p]=y*.42+8;bytes[p+1]=y*.61+10;bytes[p+2]=y*.80+16;
  }
 }
 const P=create({job:'fighter',kits:['unarmed','handWrap','leatherFist','ironFist'],undress,
  names:['body','hair','shirt','pants','boots','gloves','weapon','cape','fingers','belt','effect'],
  keys:['body','hair','shirt','pants','boots','glove','handGear','backCape','fingers','capeClasp','effect'],
  swatches:[[249,200,140],[159,89,52],[65,212,135],[86,146,246],[193,94,234],[246,177,44],
   [255,59,53],[48,228,247],[255,162,182],[240,222,97],[201,216,235]]
 });
 // The F8 viewer uses the same 76 motion cells with all three hand atlases.
 // Only the front portrait is a separate, already equipped source.
 async function load(sex,kit,signal){
  if(kit==='unarmed')return P.load(sex,kit,signal);
  const [body,front]=await Promise.all([P.load(sex,'unarmed',signal),P.load(sex,kit,signal)]);
  for(const [name,sheet] of front)body.set(name,sheet);
  return body;
 }
 function handLayer(atlas,rect,mode){
  if(!atlas||!rect||!['original','joined','parts','joints','cloth','weapon'].includes(mode))return null;
  if(mode!=='parts')return {image:atlas,rect};
  const [sx,sy,w,h,x,y]=rect;
  const image=document.createElement('canvas');
  image.width=w;image.height=h;
  const g=image.getContext('2d');
  g.drawImage(atlas,sx,sy,w,h,0,0,w,h);
  g.globalCompositeOperation='source-atop';
  g.fillStyle='rgba(255,59,53,.75)';g.fillRect(0,0,w,h);
  return {image,rect:[0,0,w,h,x,y]};
 }
 return Object.freeze({...P,load,loadPack:P.load,handLayer});
});
