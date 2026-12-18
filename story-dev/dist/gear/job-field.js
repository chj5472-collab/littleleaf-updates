'use strict';
// Stage 2 only reuses the already split hand atlas. No extra field images, frame clock or saves.
(()=>{
 if(typeof drawFighterHands!=='function'||typeof fighterHandFrames==='undefined')return;
 const original=drawFighterHands;
 drawFighterHands=function(g,view,frame,x,y,unit){
  if(p.job!=='fighter'||p.secondJob)return original(g,view,frame,x,y,unit);
  const nativeArt=fighterEquipmentArt();
  const art=window.LeafWeaponWear?.hands(nativeArt)??nativeArt;
  if(!art?.complete||!art.naturalWidth)return;
  const sex=custom.gender==='female'?'female':'male';
  window.LeafJobLayers.patch(g,art,fighterHandFrames[sex]?.[view]?.[frame],x,y,unit);
 };
})();
