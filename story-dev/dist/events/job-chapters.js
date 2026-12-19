'use strict';
// Keep field geometry, NPC names and monster catalogs available to existing characters.
window.LeafJobChapters=Object.freeze({
 active:()=>null,
 field(key,data){
  const plan={...data,rows:[]};
  return Object.freeze({key,plan:()=>plan,bind:()=>true,current:()=>null,log:()=>[],
   canEnter:()=>!!p?.story?.[key],completed:()=>false});
 }
});
