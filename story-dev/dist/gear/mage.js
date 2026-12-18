'use strict';
((root,make)=>{
 if(typeof module==='object'&&module.exports)module.exports=make(require('./job-parts.js'));
 else root.LeafMageParts=make(root.LeafJobParts);
})(globalThis,create=>{
 // Cloth under the training robe. Preserve silhouette, body shading, belt and non-fabric details.
 function undress(bytes,p,id){
  if(id!==2&&id!==3&&id!==5&&id!==7)return;
  const r=bytes[p],g=bytes[p+1],b=bytes[p+2];
  if(b<36||b+57<r||b<g-4)return;
  const y=(r*3+g*4+b)/8;
  if(id===3){
   bytes[p]=y*1.03+8;bytes[p+1]=y*.78+4;bytes[p+2]=y*.61+4;
  }else{
   const lift=id===7?0:9;
   bytes[p]=y*.68+lift;bytes[p+1]=y*1.22+lift;bytes[p+2]=y*1.08+lift;
  }
 }
 return create({job:'mage',kits:['staff','spellbook','distanceStaff','orb','unarmed'],undress,
  names:['body','hair','shirt','pants','boots','gloves','weapon','cape','fingers','belt','effect'],
  keys:['body','hair','shirt','pants','boots','glove','weapon','backCape','fingers','capeClasp','effect'],
  swatches:[[251,204,151],[160,88,49],[66,214,145],[88,149,246],[181,99,227],[255,180,47],[255,74,62],
   [47,225,247],[255,165,182],[226,208,97],[250,249,244]]
 });
});
