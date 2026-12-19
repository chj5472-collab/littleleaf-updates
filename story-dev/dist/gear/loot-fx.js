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
   if(d.tile>=14&&g.createLinearGradient){
    const relic=d.tile>=21,h=relic?184:138,age=d.age||0;
    const column=g.createLinearGradient(d.x,d.y-h,d.x,d.y);
    column.addColorStop(0,t.beam+'00');column.addColorStop(.76,t.beam+'ab');column.addColorStop(1,t.color);
    g.fillStyle=column;
    g.fillRect(d.x-3,d.y-h,6,h);
    if(relic)for(const dir of [-1,1])g.fillRect(d.x+dir*15-1,d.y-h*.72,2,h*.72);
    const count=relic?14:8;
    for(let i=0;i<count;i++){
     const progress=(age*.55+i/count)%1;
     const x=Math.round(d.x+Math.sin(i*13+age*2)*(relic?26:19)),y=Math.round(d.y-8-progress*h);
     g.globalAlpha=Math.sin(progress*Math.PI);
     g.fillStyle=i%3?t.color:'#fffbe6';
     g.fillRect(x-1,y-2,2,5);
     if(relic||i%2===0)g.fillRect(x-2,y-1,5,2);
    }
   }
   g.restore?.();
  }
  const trophy=d.value?.itemId&&window.LeafFirstJob?.get(d.value.itemId);
  if(trophy?.chapter&&g.fillRect){
   g.save?.();g.fillStyle=trophy.trim;
   for(let i=0;i<6;i++){
    const angle=(d.age||0)*1.7+i*Math.PI/3,x=Math.round(d.x+Math.cos(angle)*27),y=Math.round(d.y+Math.sin(angle)*20);
    g.fillRect(x-2,y,5,1);g.fillRect(x,y-2,1,5);
   }
   g.restore?.();
  }
  if(typeof label==='function'&&(d.age||0)<2.4)label(g,trophy?.chapter?'✦ 보스 고유':t.name,d.x,d.y-52,12,trophy?.trim||t.color);
  return true;
 }
 let last=-Infinity,lastRank=0;
 function pickup(tile,unique=false){
  if((!unique&&!(tile>=14))||typeof leafSound==='undefined')return;
  try{
   const bus=leafSound.storyBus?.(),ac=bus?.ac;
   if(!bus?.out||ac?.state!=='running')return;
   const now=ac.currentTime,rank=unique?5:tile>=21?4:3;
   if(now>=last&&now-last<.32&&rank<=lastRank)return;
   last=now;lastRank=rank;
   const tones=unique?[494,740,988,1245,1480,1976]:rank===4?[659,988,1319,1661,1976]:[523,784,1047];
   tones.forEach((hz,i)=>{
    const start=now+i*.064,o=ac.createOscillator(),amp=ac.createGain();
    o.frequency.value=hz;
    amp.gain.setValueAtTime(.0001,start);
    amp.gain.exponentialRampToValueAtTime(.046,start+.009);
    amp.gain.exponentialRampToValueAtTime(.0001,start+.34);
    o.connect(amp);amp.connect(bus.out);o.start(start);o.stop(start+.35);
   });
  }catch{/* Audio availability must never affect item settlement. */}
 }
 function notice(name,fresh){
  return (fresh?'NEW · 장비도감 등록 · ':'장비 획득 · ')+name;
 }
 return Object.freeze({tiers,tier,draw,notice,pickup});
})();
