'use strict';
// Trial is active only for the currently equipped native weapon family, never persisted.
(()=>{
 const art=window.LeafWeaponArt;
 if(!art)return;
 const state=art.trial(()=>typeof p==='undefined'||!p?null:{
  actor:p,slot:typeof activeCharacterSlot==='number'?activeCharacterSlot:null,
  sex:custom.gender,job:p.job,kit:p.equipment?.weapon,secondJob:p.secondJob
 });
 function current(){
  const trial=state.current();if(trial)return trial;
  const look=window.LeafFirstJob?.load(p);
  if(look?.visible?.weapon?.starter||look?.visible?.weapon?.warriorBasic)return null;
  const weapon=look?.visible?.weapon;
  return art.enhanced(weapon?.artId?window.LeafFirstWeapons.get(weapon.artId,p.job):weapon??null,look?.weaponLevel);
 }
 let cached=null,revision=0;
 const idle=window.requestIdleCallback?fn=>window.requestIdleCallback(fn,{timeout:160}):fn=>setTimeout(fn,20);
 function hands(image){
  const item=current();
  if(!item||item.job!=='fighter'||!image?.complete||!image.naturalWidth){cached=null;return image}
  if(cached?.source===image&&cached?.item===item)return cached.result||image;
  const ticket=++revision,record=cached={source:image,item,result:null};
  idle(()=>{
   if(ticket!==revision||current()!==item||cached!==record)return;
   try{record.result=art.handAtlas(image,item)}catch{ /* Original gloves stay available. */ }
  });
  return image;
 }
 window.LeafWeaponWear=Object.freeze({
  current,preview:state.current,
  show(id){
   if(!state.show(id))return false;
   cached=null;revision++;
   // Begin preparing the existing glove atlas before the first attack.
   if(state.current()?.job==='fighter'&&typeof fighterEquipmentArt==='function')hands(fighterEquipmentArt());
   return true;
  },hands
 });
})();
