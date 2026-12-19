'use strict';
// Lightweight canvas-only loot presentation. No pickup, reward, inventory or save writes.
window.LeafLootFX=(()=>{
 const tiers=Object.freeze([
  Object.freeze({name:'일반',color:'#d9f0cc',beam:'#81c98a'}),
  Object.freeze({name:'희귀',color:'#9ee2ff',beam:'#469fe8'}),
  Object.freeze({name:'영웅',color:'#e8b4ff',beam:'#a855d6'}),
  Object.freeze({name:'유물',color:'#ffe48f',beam:'#ffad26'})
 ]);
 const tier=tile=>tiers[tile>=21?3:tile>=14?2:tile>=7?1:0];
 function draw(g,d,label){
  if(!g||d?.type!=='gear'||d.flight||!Number.isFinite(d.x)||!Number.isFinite(d.y))return false;
  const t=tier(d.tile),pulse=.72+.18*Math.sin((d.age||0)*6);
  if(typeof g.createRadialGradient==='function'&&typeof g.fillRect==='function'){
   g.save?.();g.globalAlpha=pulse;
   const glow=g.createRadialGradient(d.x,d.y,2,d.x,d.y,34);
   glow.addColorStop(0,t.color+'cc');glow.addColorStop(1,t.color+'00');
   g.fillStyle=glow;g.fillRect(d.x-36,d.y-36,72,72);
   if(d.tile>=7){
    const beam=g.createLinearGradient?.(d.x,d.y-105,d.x,d.y+8);
    if(beam){beam.addColorStop(0,t.beam+'00');beam.addColorStop(.72,t.beam+'80');beam.addColorStop(1,t.color+'00');g.fillStyle=beam;g.fillRect(d.x-10,d.y-105,20,112)}
   }
   g.restore?.();
  }
  if(typeof label==='function'&&(d.age||0)<2.4)label(g,t.name,d.x,d.y-52,12,t.color);
  return true;
 }
 function notice(name,fresh){
  return (fresh?'NEW · 장비도감 등록 · ':'장비 획득 · ')+name;
 }
 return Object.freeze({tiers,tier,draw,notice});
})();
