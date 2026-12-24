'use strict';
// Arden's three visual beats are observers. No cast retiming, HP edits, quest
// transitions or deferred loot. Age and death are the simulation's own clocks.
window.LeafArdenFX=(()=>{
 const sheets=['arrival','rupture','release'];
 const images=()=>sheets.map(id=>LeafHarvestMaps.image('arden-fx/'+id));
 const clips=[[0,1.6,.67],[1.6,1.4,.63],[3,2.2,.70]];
 let bank=null,voice=null;
 function soundBus(){return typeof leafSound!=='undefined'&&leafSound.storyBus?.()}
 function prepare(b){
  if(b.buffer||b.loading||typeof fetch!=='function'||performance.now()<b.retry)return;
  const {ac}=soundBus()||{};
  if(!ac)return;
  b.loading=fetch('assets/story/harvest/arden-fx/cues.ogg').then(r=>{
   if(!r.ok)throw Error('Arden cue bank');
   return r.arrayBuffer();
  }).then(data=>b===bank?ac.decodeAudioData(data):null)
   .then(buffer=>{if(b===bank)b.buffer=buffer})
   .catch(()=>{b.retry=performance.now()+2500})
   .finally(()=>{b.loading=null});
 }
 function silence(){
  if(!voice)return;
  const {source,gain,ac}=voice;
  voice=null;
  gain.gain.setTargetAtTime?.(0,ac.currentTime,.006);
  source.stop(ac.currentTime+.03);
 }
 function enter(map){
  silence();
  bank=map?.storyId==='ag_keep'?{retry:0}:null;
  if(bank)prepare(bank);
 }
 function play(m,i){
  const b=bank;
  if(!b)return;
  silence();
  const ticket=b.ticket={},bus=soundBus();
  if(!bus?.out)return;
  const {ac,out}=bus,then=ac.currentTime;
  const audible=()=>!document.hidden&&!Story.paused&&!window.leafLoading&&ac.state==='running'&&out.gain.value>0;
  if(!audible())return;
  function fire(){
   const delay=Math.max(0,ac.currentTime-then);
   if(b!==bank||b.ticket!==ticket||!b.buffer||!audible()||delay>.32||m.alive!==(i!==2))return;
   const [offset,duration,level]=clips[i],source=ac.createBufferSource(),gain=ac.createGain();
   gain.gain.value=level;
   source.buffer=b.buffer;source.connect(gain);gain.connect(out);
   voice={source,gain,ac};
   source.onended=()=>{
    if(voice?.source===source)voice=null;
    source.disconnect();gain.disconnect();
   };
   // Catch up with the animation if the first decode completes during spawn.
   source.start(0,offset+delay,duration-delay);
  }
  if(b.buffer)fire();
  else{prepare(b);b.loading?.then(fire)}
 }
 function start(m){
  if(m.ardenFX||!m.roadBoss||m.monsterId!=='arden'||m.roadMap!=='ag_keep')return;
  m.ardenFX={lateAt:null,face:0};
  play(m,0);
 }
 function phase(m){
  if(!m.alive||m.ardenFX.lateAt!==null)return;
  m.ardenFX.lateAt=m.age||0;
  play(m,1);
 }
 function fall(m){
  // Lock facing before the player can walk over the fallen shield.
  m.ardenFX.face=Math.sign(p.x-m.x)||-1;
  m.fallTime=m.death=2;
  play(m,2);
 }
 function beat(m){
  if(!m.alive)return 2;
  return m.ardenFX.lateAt===null?0:1;
 }
 function clock(m){
  return m.alive?(m.age||0)-(m.ardenFX.lateAt??0):m.fallTime-m.death;
 }
 function pose(m){
  const t=clock(m);
  if(!m.alive)return t<.39?13:t<.875?14:15;
  if(m.hurt>.14)return 12;
  if(beat(m)===0&&t<.69)return t<.22?10:t<.38?8:t<.54?9:8;
  if(beat(m)===1&&t<.72)return t<.21?8:t<.56?10:11;
 }
 const round=n=>Math.round(n/2)*2,unit=n=>Math.min(1,Math.max(0,n));
 function sheet(g,k,u,x,y,w,h,alpha=1){
  if(u<0||u>=1||alpha<=0)return;
  const im=LeafHarvestMaps.image('arden-fx/'+sheets[k]);
  if(!im.naturalWidth)return;
  const n=Math.floor(u*16),height=k===0?160:208;
  g.save();g.globalAlpha*=alpha*unit((1-u)*6);
  g.drawImage(im,(n%4)*208,(n>>2)*height,208,height,x-w/2,y-h+8,w,h);
  g.restore();
 }
 function flare(g,x,y,a,ink){
  const r=round(a);
  if(r<=0)return;
  g.fillStyle=ink;g.fillRect(x-r,y-2,2*r,4);g.fillRect(x-2,y-r,4,2*r);
  if(r<8)return;
  g.fillRect(x-6,y-6,12,12);
  g.fillStyle='#fffce2';g.fillRect(x-r/2,y-1,r,2);g.fillRect(x-1,y-r/2,2,r);
  g.fillRect(x-3,y-3,6,6);
 }
 // Pixel links alternate edge-on and open views. The break travels out from
 // the middle link. Each separated end continues ballistically.
 function chains(g,k,t){
  if(k===2||t>(k===0?1.12:1.24))return;
  const snap=k===1,run=unit((t-(snap ? .56 : .405))/(snap ? .65 : .7)),pull=unit(t/(snap ? .56 : .405));
  const glow=snap?'#efb7ff':'#ffd08b';
  g.save();g.globalAlpha*=unit(t*8)*unit(2.4*(1-run));
  for(const side of [-1,1]){
   const x0=side*88,y0=-121,dx=side*(154+32*pull),dy=-147-34*pull;
   for(let i=0;i<17;i++){
    const u=i/16,away=i<8?-1:1;
    const slack=(1-pull)*Math.sin(Math.PI*u)*25;
    const x=round(x0+dx*u+(snap?side*(away*run*91+run*31):side*run*44));
    const y=round(y0+dy*u+slack+run*run*245-(snap?(away*109+62)*run:0));
    g.save();g.translate(x,y);g.scale(side,1);
    // Three nested stair-step rims, with every other link turned edge on.
    const narrow=i%2!==0;
    for(let j=0;j<3;j++){
     const r=(narrow?5:8)-j*2;
     g.fillStyle=j===0?'#180f21':j===1?(snap?'#a769b5':'#b49079'):(narrow?glow:'#2b1e33');
     for(let a=-6;a<=6;a+=3)g.fillRect(a-r,-a-r,2*r,2*r);
     if(narrow&&j===1){g.fillStyle=glow;g.fillRect(-4,-2,4,4)}
    }
    g.fillStyle=glow;g.fillRect(1,-10,6,3);g.fillRect(-9,1,3,5);
    g.restore();
    if(i===8)flare(g,x,y,32*unit(1-Math.abs(t-(snap ? .56 : .405))*6),glow);
   }
  }
  g.restore();
 }
 // Keep the light away from the HUD and floor warning line.
 function leaves(g,k,t,age){
  const split=k===1,dead=k===2,rush=split?unit((t-.54)*1.55):0;
  const gold=dead&&t>.56;
  g.save();g.globalAlpha*=dead?unit(2.55-1.3*t):split ? .96 : .76;
  for(let n=0;n<(k===0?11:23);n++){
   const a=n*2.39996,v=(n*.137+(dead?t*.47:age*.43))%1;
   const drift=split?Math.sin(Math.PI*rush):0;
   const x=round(Math.cos(a+v*1.8)*(103+44*v+112*drift));
   const y=round(-10-v*(dead?356:269)-drift*77);
   if(gold){flare(g,x,y,3+4*Math.sin(t*6+a),'#a5fbe6');continue}
   const d=Math.sin(a+(dead?t:age)*4)<0?-1:1;
   g.fillStyle='#180e26';g.fillRect(x-4,y-5,8,10);g.fillRect(x+d*3-2,y-9,4,7);
   g.fillRect(x-d*3-2,y+2,4,6);
   g.fillStyle=split?'#ea84ff':'#b672dc';g.fillRect(x-1,y-4,3,6);g.fillRect(x+d*3-1,y-6,2,3);
  }
  g.restore();
 }
 function behind(g,m){
  const k=beat(m),t=clock(m);
  g.save();g.translate(Math.round(m.x),Math.round(m.y));
  if(k===0)sheet(g,0,(t-.075)/.96,0,1,504,312);
  if(k===1)sheet(g,1,t/1.31,0,-12,482,360);
  if(k===2)sheet(g,2,(t-.11)/1.85,0,-53-round(49*unit(t-1.16)),340,321);
  chains(g,k,t);
  leaves(g,k,t,m.age||0);
  g.restore();
 }
 function front(g,m,dir){
  const k=beat(m),t=clock(m);
  if(t>2)return;
  g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(m.x),Math.round(m.y));
  if(k===0){
   sheet(g,0,(t-.18)/.72,dir*71,4,308,106,.97);
   const a=unit(1-Math.abs(t-.90)*4.8);
   flare(g,dir*17,-195,32*a,'#ffba52');
  }else if(k===1){
   for(const d of [-1,1]){
    const u=unit((t-.56)*1.92);
    flare(g,d*(104+round(u*84)),-132-round(u*99),27*Math.sin(u*Math.PI),'#f97bff');
   }
  }else{
   sheet(g,0,(t-.73)/.61,dir*68,3,245,68,.79);
   for(let n=0;n<9;n++){
    const u=unit((t-.38-n*.051)*1.3),light=Math.sin(Math.PI*u);
    flare(g,round(Math.sin(1.93*n+u)*73),-66-round(151*u),light*(6+n%4),u<.39?'#db94ff':'#ffdb77');
   }
  }
  g.restore();
 }
 return {images,enter,start,phase,fall,pose,behind,front};
})();
