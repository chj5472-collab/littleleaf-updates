'use strict';
window.LeafMaterials=(()=>{
 const items=new Map(),monsters=new Map();
 const rows=[
  ['grass_slime','dew_jelly','새잎 젤리','풀방울',1],
  ['mushroom_slime','spotted_mushroom','점박이 꼬마버섯','버섯방울',2],
  ['crystal_slime','azure_cluster','푸른 수정송이','수정방울',3],
  ['corrupted_crystal_slime','dark_geode','검은 수정 원석','타락한 수정방울',10]
 ];
 rows.forEach(([monster,id,name,source,price],i)=>{
  const image=new Image();image.src='gear/material-'+i+'.webp';
  const item=Object.freeze({id,name,source,price,image});
  items.set(id,item);monsters.set(monster,item);
 });
 function entries(player){
  return Object.entries(player.story?.materials||{}).filter(([id,n])=>items.has(id)&&Number.isSafeInteger(n)&&n>0);
 }
 function icon(id){
  const img=items.get(id).image.cloneNode();img.className='gear-icon';img.alt='';return img;
 }
 return Object.freeze({get:id=>items.get(id),forMonster:id=>monsters.get(id),entries,icon});
})();
