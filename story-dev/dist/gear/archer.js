'use strict';
((root,make)=>{
 if(typeof module==='object'&&module.exports)module.exports=make(require('./job-parts.js'));
 else root.LeafArcherParts=make(root.LeafJobParts);
})(globalThis,create=>{
 // The leather cuirass covers the tunic. Keep the ink, white sleeves and cape intact.
 function undress(bytes,p,id){
  if(id!==2)return;
  const r=bytes[p],g=bytes[p+1],b=bytes[p+2];
  if(r<45||r-g<9||b>g||g>158)return;
  const light=(3*r+4*g+b)/8;
  bytes[p]=light*.70+6;bytes[p+1]=light*1.28+14;bytes[p+2]=light*1.15+10;
 }
 return create({job:'archer',kits:['shortbow','longbow','crossbow','unarmed'],undress,
  names:['body','hair','shirt','pants','boots','gloves','weapon','cape','fingers','belt','quiver','bowstring','arrow','effect'],
  keys:['body','hair','shirt','pants','boots','glove','weapon','backCape','fingers','capeClasp','quiver','bowstring','arrow','effect'],
  swatches:[[251,204,151],[160,88,49],[66,214,145],[88,149,246],[181,99,227],[255,180,47],[255,74,62],
   [47,225,247],[255,165,182],[226,208,97],[200,85,218],[255,255,252],[255,237,0],[126,194,255]]
 });
});
