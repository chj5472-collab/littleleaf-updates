'use strict';
// Only the two species on the current field are decoded. Each sound is a pair of
// independent one-shots in a single Ogg, with silence up to the next 1.2s boundary.
window.LeafHarvestAttacks=(()=>{
 const order=['barleyMouse','plumpSparrow','strawRaccoon','stoneGoat',
  'chestnutHedgehog','maneBoar','ram','beak','rust','coil','hound','pike'];
 const rows=new Map(order.map((id,n)=>[id,{sheet:'attacks/sparks-'+(n>>2),row:n%4}]));
 const tones=['#ffdf83','#b5edff','#fff29c','#c6f2c0','#f5c798','#ffd5a3',
  '#bce6ff','#da9fff','#ff9a54','#ffc863','#ff7651','#d5b6ff'];
 for(const [i,id] of order.entries())rows.get(id).tone=tones[i];
 const voices=new Set(),bank=new Map();
 function fill(b){
  if(b.buffer||b.pending||performance.now()<b.retry||typeof leafSound==='undefined')return;
  const bus=leafSound.storyBus?.();
  if(!bus?.ac||typeof fetch!=='function')return;
  b.pending=fetch('assets/story/harvest/attacks/'+b.id+'.ogg').then(r=>{
   if(!r.ok)throw Error(b.id);
   return r.arrayBuffer();
  }).then(data=>bank.get(b.id)===b?bus.ac.decodeAudioData(data):null)
   .then(buf=>{if(bank.get(b.id)===b)b.buffer=buf})
   .catch(()=>{b.retry=performance.now()+3500})
   .finally(()=>{b.pending=null});
 }
 function enter(map){
  for(const s of voices){s.stop();s.onended?.()}
  bank.clear();
  if(!map?.harvest||!map.journey?.hunt)return;
  for(const {monsterId:id} of map.journey.hunt.slots){
   if(bank.has(id)||!rows.has(id))continue;
   const b={id,last:[-1,-1],retry:0};
   bank.set(id,b);fill(b);
  }
 }
 function play(m,special){
  const b=bank.get(m.monsterId);
  if(!b||typeof leafSound==='undefined'||document.hidden||window.leafLoading||Story.paused)return;
  const bus=leafSound.storyBus?.();
  if(!bus?.out?.gain.value||bus.ac.state!=='running')return;
  const {ac,out}=bus,k=Number(special),then=ac.currentTime,dx=m.x-p.x,range=Math.hypot(dx,m.y-p.y);
  if(range>825||then-b.last[k]<.092||voices.size>=8)return;
  b.last[k]=then;
  function fire(){
   if(bank.get(b.id)!==b||!b.buffer||!m.alive||document.hidden||Story.paused||window.leafLoading||
     b.last[k]!==then||ac.currentTime-then>.12||voices.size>=8||!out.gain.value||ac.state!=='running')return;
   const source=ac.createBufferSource(),gain=ac.createGain(),pan=ac.createStereoPanner?.();
   source.buffer=b.buffer;
   gain.gain.value=(special?.46:.36)*Math.min(1,215/Math.max(1,range))/Math.sqrt(1+.36*voices.size);
   source.connect(gain);
   if(pan){
    pan.pan.value=Math.max(-.7,Math.min(.7,dx/640));
    gain.connect(pan);pan.connect(out);
   }else gain.connect(out);
   source.onended=()=>{
    voices.delete(source);source.onended=null;source.disconnect();gain.disconnect();pan?.disconnect();
   };
   voices.add(source);source.start(0,k*1.2,1.15);
  }
  if(b.buffer)fire();
  else{fill(b);b.pending?.then(fire)}
 }
 function images(ids){
  return [...new Set(ids.map(id=>rows.get(id)?.sheet).filter(Boolean))].map(LeafHarvestMaps.image);
 }
 function trigger(m,c,u){
  const a=m.harvest;
  if(c.sounded)return;
  // The impact window of the stone goat starts on landing, not at take-off.
  if(c.special&&a.def.move==='slam'&&u<=.8)return;
  c.sounded=true;
  play(m,c.special);
 }
 function burst(m,x,y,dir,size){
  const a=m.harvest;
  (a.bursts??=[]).push({x,y,dir,size,age:0});
 }
 function tick(m,dt){
  const bursts=m.harvest.bursts;
  if(!bursts?.length)return;
  for(let i=bursts.length-1;i>=0;i--)if((bursts[i].age+=dt)>=.23)bursts.splice(i,1);
 }
 // Texture frames are centered in 208px cells. Placement follows the actual
 // simulation, including ledge clamping, projectile flight and contact points.
 function stamp(g,im,row,n,x,y,dir,w,h,angle=0){
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(dir,1);
  if(angle)g.rotate(angle);
  g.drawImage(im,208*n,208*row,208,208,-Math.round(w/2),-Math.round(h/2),w,h);
  g.restore();
 }
 function draw(g,m){
  const cfg=rows.get(m.monsterId);
  if(!cfg||!m.alive)return;
  const im=LeafHarvestMaps.image(cfg.sheet);
  if(!im.naturalWidth)return;
  const a=m.harvest,d=a.def,c=a.cast,x=m.x,y=m.y;
  const sprite=(...args)=>stamp(g,im,cfg.row,...args);
  const width={seed:45,fan:49,quills:48,feather:67}[d.move];
  for(const s of a.shots){
   const sign=s.vx>0?1:-1;
   const n=1+(Math.floor((1.18-s.life)*16)&1);
   sprite(n,s.x-sign*5,s.y,sign,width,width,Math.atan2(s.vy,Math.abs(s.vx)));
  }
  for(const b of a.bursts||[]){
   const phase=b.age/.23;
   g.save();g.globalAlpha*=Math.min(1,(1-phase)*2.5);
   sprite(Math.min(3,2+Math.floor(phase*2)),b.x,b.y,b.dir,b.size,b.size);
   g.restore();
  }
  if(!c)return;
  const dir=c.dir,t=(c.t-c.wind)/c.span;
  if(t<0){
   const r=Math.min(1,c.t/c.wind);
   g.save();g.globalAlpha*=r*.86;g.fillStyle=cfg.tone;
   for(let i=0;i<(c.special?7:3);i++){
    const q=(r*1.3+i*.27)%1,k=(i-3)*.61;
    g.fillRect(Math.round(x+dir*(d.half*.7+Math.cos(k)*(1-q)*32)),Math.round(y-d.height*.56+Math.sin(k)*(1-q)*45),3+Math.floor(q*3),3);
   }
   g.restore();return;
  }
  const n=Math.min(3,Math.floor(t*4));
  if(!c.special){
   const s=Math.round(d.reach*1.04);
   sprite(n,x+dir*d.reach*.64,y-d.height*.5,dir,s,s);
   return;
  }
  const cycle=(Math.floor(t*12)%3);
  switch(d.move){
   case 'seed':case 'fan':case 'quills':case 'feather':
    if(t<.3)sprite(Math.min(3,Math.floor(t*14)),x+dir*18,y-41,dir,48,48);
    break;
   case 'roll':case 'saw':{
    const size=d.move==='saw'?121:111;
    g.save();g.globalAlpha*=.84;
    sprite(cycle,x,y-d.height*.53,dir,size,size,Math.floor(t*16)*Math.PI/8);
    g.restore();break;
   }
   case 'slam':
    if(t>.8){
     const k=Math.min(3,Math.floor((t-.8)*15));
     for(const side of [-1,1])sprite(k,x+side*63,m.base-37,side,145,100);
    }
    break;
   case 'rush':case 'butt':
    sprite(1+cycle%2,x+dir*(d.half+7),y-d.height*.42,dir,d.move==='rush'?114:99,99);
    break;
   case 'lance':
    sprite(n,x+dir*85,y-42,dir,150,89);
    break;
   case 'pounce':
    sprite(Math.min(3,Math.floor(t*5)),x+dir*42,y-44,dir,109,113,t*.6-.24);
    break;
   case 'flail':
    sprite(1+cycle%2,x+dir*139,y-36,dir,65,65);
    break;
  }
 }
 return Object.freeze({enter,images,trigger,tick,burst,draw});
})();
