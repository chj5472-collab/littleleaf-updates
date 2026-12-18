'use strict';
((root,make)=>{
 if(typeof module==='object'&&module.exports)module.exports=make(require('./job-parts.js'));
 else root.LeafWarriorParts=make(root.LeafJobParts);
})(globalThis,create=>{
 // A dark moss cloth under the training plate. Retain the belt, outlines and skin.
 const cloth=[[47,37,26],[60,53,31],[74,72,39],[91,91,49],[114,111,57],[142,135,75],[171,157,93]];
 function undress(bytes,p,id){
  if(id!==2)return;
  const r=bytes[p],g=bytes[p+1],b=bytes[p+2];
  if(r<55||b<g-12&&g-b>28||r-b>68)return;
  const c=cloth[Math.min(6,Math.floor(g/37))];
  bytes[p]=c[0];bytes[p+1]=c[1];bytes[p+2]=c[2];
 }
 return create({job:'warrior',kits:['greatsword','swordShield','dualBlades','unarmed'],undress,
  names:['body','hair','shirt','pants','boots','gloves','weapon','offhand'],
  keys:['body','hair','shirt','pants','boots','glove','weapon','offhand'],
  swatches:[[251,204,151],[159,90,56],[68,214,145],[89,153,246],[190,103,215],[255,180,47],[255,74,62],[47,225,247]]
 });
});
