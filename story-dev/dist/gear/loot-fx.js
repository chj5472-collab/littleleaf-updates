'use strict';
// Item visuals and sound only. No reward, inventory or save writes.
window.LeafLootFX=(()=>{
 const tiers=Object.freeze([
  Object.freeze({name:'일반',color:'#ffffff',beam:'#e7efff'}),
  Object.freeze({name:'희귀',color:'#9ee2ff',beam:'#469fe8'}),
  Object.freeze({name:'영웅',color:'#e8b4ff',beam:'#a855d6'}),
  Object.freeze({name:'유니크',color:'#ffda50',beam:'#efbc25'}),
  Object.freeze({name:'전설',color:'#ff963f',beam:'#ff7e23'}),
  Object.freeze({name:'신화',color:'#ff6464',beam:'#f13535'})
 ]);
 const tier=tile=>tiers[Math.max(0,Math.min(5,Math.floor(tile/7)||0))];
 function draw(g,d,label){
  if(!g||d?.type!=='gear'||d.flight||!Number.isFinite(d.x)||!Number.isFinite(d.y))return false;
  const tile=d.value?.lines?(d.value.lines-1)*7:d.tile;
  const t=tier(tile),pulse=.72+.18*Math.sin((d.age||0)*6);
  if(typeof g.createRadialGradient==='function'&&typeof g.fillRect==='function'){
   g.save?.();g.globalAlpha=pulse;
   const glow=g.createRadialGradient(d.x,d.y,2,d.x,d.y,34);
   glow.addColorStop(0,t.color+'cc');glow.addColorStop(1,t.color+'00');
   g.fillStyle=glow;g.fillRect(d.x-36,d.y-36,72,72);
   if(tile>=7){
    const beam=g.createLinearGradient?.(d.x,d.y-105,d.x,d.y+8);
    if(beam){beam.addColorStop(0,t.beam+'00');beam.addColorStop(.72,t.beam+'80');beam.addColorStop(1,t.color+'00');g.fillStyle=beam;g.fillRect(d.x-10,d.y-105,20,112)}
   }
   if(tile>=14&&g.createLinearGradient){
    const relic=tile>=21,h=relic?184:138,age=d.age||0;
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
 let last=-Infinity,lastRank=0,context;
 function play(kind,rank=0){
  try{
   if(typeof leafSound==='undefined'||globalThis.document?.hidden)return;
   const bus=leafSound.storyBus?.(),ac=bus?.ac;
   if(!bus?.out||ac?.state!=='running'||bus.out.gain?.value===0)return;
   if(context!==ac){context=ac;last=-Infinity;lastRank=0}
   const now=ac.currentTime;
   function tone(delay,hz,length,level,attack,endHz,glide){
    const start=now+delay,o=ac.createOscillator(),amp=ac.createGain();
    o.frequency.setValueAtTime(hz,start);
    if(endHz)o.frequency.exponentialRampToValueAtTime(endHz,start+glide);
    amp.gain.setValueAtTime(.0001,start);
    amp.gain.exponentialRampToValueAtTime(level,start+attack);
    amp.gain.exponentialRampToValueAtTime(.0001,start+length);
    o.connect(amp);amp.connect(bus.out);
    o.onended=()=>{o.disconnect();amp.disconnect()};
    o.start(start);o.stop(start+length+.01);
   }
   if(kind==='drink'){
    // A light bottle tap, two liquid glides and a quiet, rising glass tail.
    tone(0,1320,.068,.036,.003);
    tone(.018,428,.125,.094,.006,210,.045);
    tone(.102,246,.154,.086,.009,586,.06);
    tone(.175,784,.235,.046,.014);
    tone(.22,1175,.21,.035,.016);
    return;
   }
   // Group near-simultaneous arrivals. A higher tier may still take priority.
   if(now-last<(lastRank ? .32 : .105)&&rank<=lastRank)return;
   last=now;lastRank=rank;
   if(!rank){
    tone(0,554,.105,.071,.004,784,.032);
    tone(.034,1175,.154,.054,.005);
    tone(.035,2357,.074,.014,.004);
    return;
   }
   const tones=rank===5?[494,740,988,1245,1480,1976]:rank===4?[659,988,1319,1661,1976]:[523,784,1047];
   tones.forEach((hz,i)=>tone(i*.064,hz,.34,.046,.009));
  }catch{/* Audio availability must never affect item settlement. */}
 }
 function pickup(tile,unique=false){
  play('loot',unique?5:tile>=21?4:tile>=14?3:0);
 }
 function notice(name,fresh){
  return (fresh?'NEW · 장비도감 등록 · ':'장비 획득 · ')+name;
 }
 return Object.freeze({tiers,tier,draw,notice,pickup,drink:()=>play('drink')});
})();
