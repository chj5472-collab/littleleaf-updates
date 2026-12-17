'use strict';
// Elina's house is a one-screen interior. Coordinates below are for the
// 1280 x 720 art plate. The entrance and feet still use the game's world units.
const ElinaHome=(()=>{
 const {sin,cos,PI,round:pixel}=Math;
 const actorScale=1.75; // Visual only, anchored at the feet.
 let plate,light,flame;
 function images(){
  if(!plate){
   plate=new Image();
   plate.src='assets/story/home/morning.webp';
  }
  return [plate,StoryField.elina()];
 }
 function canvas(w,h){
  const out=document.createElement('canvas');
  out.width=w;out.height=h;
  return out;
 }
 function prepare(){
  light=canvas(128,128);
  const g=light.getContext('2d');
  const halo=g.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,'#ffb64b');halo.addColorStop(.42,'#ff9d304d');halo.addColorStop(1,'#ff831000');
  g.fillStyle=halo;g.fillRect(0,0,128,128);
  flame=canvas(32,18);
 }
 function glow(g,x,y,w,h,alpha){
  g.save();
  g.globalCompositeOperation='screen';g.globalAlpha=alpha;
  g.drawImage(light,x-w,y-h,2*w,2*h);
  g.restore();
 }

 // The ties hold the cloth still at the top. A gust flexes the hanging
 // folds and lifts the free lace hem. Each joint lags the one above it.
 function drape(g,t,side){
  const left=side<0;
  const gust=.58+.28*sin(t*.81)+.14*sin(t*1.41);
  const top=left?305:306;
  const x=left?318:607;
  const end=left?401:405;
  let dx=0,dy=0;
  g.save();
  g.beginPath();
  if(left){
   g.moveTo(306,304);g.lineTo(337,305);g.lineTo(360,403);
   g.lineTo(324,407);g.lineTo(270,385);
  }else{
   g.moveTo(592,304);g.lineTo(621,304);g.lineTo(643,400);
   g.lineTo(596,410);g.lineTo(568,397);
  }
  g.closePath();g.clip();
  for(let y=top;y<end;y+=3){
   const u=(y-top)/(end-top),a=gust*u*(.26*sin(2.35*t-3*u+side)+.09*sin(4.16*t-4*u));
   dx+=3*sin(a);dy+=3*(1-cos(a));
   const w=left?13+30*u:13+21*u;
   const start=pixel(x-w),width=pixel(w*2);
   const h=Math.min(end-y,3);
   g.drawImage(plate,start,y,width,h,start+pixel(dx),y-pixel(dy),width,h);
  }
  g.restore();
 }
 function fire(g,t){
  // Draw the changing cores at pixel scale, behind the andirons and kettle.
  const f=flame.getContext('2d');
  f.clearRect(0,0,32,18);
  const flicker=.5+.23*sin(t*8.2)+.17*sin(t*15.7)+.1*sin(t*27.8);
  for(let i=0;i<7;i++){
   const x=4+i*4;
   const height=(7+7*sin(PI*i/6))*(.78+.18*sin(9*t+i*1.8)+.07*sin(17*t-i));
   for(let row=0;row<height;row++){
    const v=row/height;
    const center=pixel(x+v*2.3*sin(8*t+i+v*4));
    const w=pixel((1-v)*3.5);
    f.fillStyle=v>.58?'#ff6209':'#ffa00a';f.fillRect(center-w,17-row,2*w+1,1);
    if(w>0){f.fillStyle=v<.37?'#fffbd0':'#ffed52';f.fillRect(center-w+1,17-row,2*w-1,1)}
   }
  }
  g.drawImage(flame,881,460,64,36);
  glow(g,912,487,116,121,.36+.32*flicker);
  glow(g,913,558,124,26,.14+.14*flicker);
  for(let i=0;i<9;i++){
   const u=(t*(.52+.14*(i%4))+i*.39)%1;
   const x=911+(i%2?-1:1)*(16+(i*7%12)+u*7)+sin(10*u+i)*3;
   g.globalAlpha=.85*sin(PI*u);g.fillStyle=i%2?'#ffb43b':'#ffea96';
   g.fillRect(pixel(x),pixel(493-u*63),1+i%2,2);
  }
  g.globalAlpha=1;
 }
 function steam(g,t,x,y,size,phase){
  g.fillStyle='#fff6e0';
  for(let i=0;i<3;i++){
   const age=(t*.48+phase+i/3)%1;
   for(let j=0;j<12;j++){
    const u=age-j*.015;
    if(u<=0)break;
    const drift=sin(11*u-2.7*t+phase+i)*(2+u*6)+u*4;
    g.globalAlpha=.32*sin(PI*u)*(1-j/12);
    g.fillRect(pixel(x+size*drift),pixel(y-size*u*63),pixel(size*(3+u*4)),2);
   }
  }
  g.globalAlpha=1;
 }
 function morning(g,t){
  const breeze=sin(t*.87)+.47*sin(t*1.6);
  glow(g,438,311,236,231,.23+.046*breeze);
  glow(g,703,204,73,77,.25+.035*sin(3*t));
  glow(g,355,565,288,85,.17+.05*breeze);
  // Dappled flecks in the patch of light, drifting diagonally from the window.
  for(let i=0;i<47;i++){
   const phase=t*(.042+.004*(i%6))+i*.618034;
   const u=phase%1;
   const y=235+327*u+13*sin(t*.84+i);
   const x=348+(i*113%256)-206*u+9*cos(i+t*.65)+breeze*3;
   const size=i%7===0?3:i%3===0?2:1;
   g.globalAlpha=sin(PI*u)*(.58+.34*sin(i+t*1.7));
   g.fillStyle=i%3?'#fff8cf':'#fffef9';g.fillRect(pixel(x),pixel(y),size,size);
  }
  g.globalAlpha=1;
 }
 function draw(g){
  if(!light)prepare();
  // Keep the house alive while the opening conversation pauses the simulation.
  const t=performance.now()*.001;
  g.save();
  g.drawImage(plate,0,0);
  drape(g,t,-1);drape(g,t,1);
  morning(g,t);fire(g,t);
  steam(g,t,645,440,1,.41);steam(g,t,598,443,.53,.94);
  steam(g,t,939,433,.7,1.22);
  g.restore();
  return true;
 }
 // StoryActors.sprite draws its own contact shadow, including the indoor scale.
 function shadows(g,hero,_npcX,ground){
  g.save();
  const falloff=Math.max(0,1-(ground-hero.y)/210);
  g.globalAlpha=falloff;
  ellipse(g,hero.x,ground,(14+falloff*8)*actorScale,4.5,'#421a0a75');
  g.restore();
 }
 // The actual exit is still gated by Story.exit() and travelPortal().
 function door(g,x,destination){
  const t=performance.now()*.001;
  const near=Math.abs(p.x-x)<140&&Math.abs(p.y-GROUND)<=20;
  g.save();
  glow(g,x,552,118,36,.46+.14*sin(t*2.7));
  glow(g,x,337,57,57,.46+.25*sin(t*2.7));
  for(let i=0;i<10;i++){
   const u=(t*.33+i*.51+i*.073)%1;
   g.globalAlpha=sin(PI*u)*.89;g.fillStyle='#fff1a6';
   g.fillRect(pixel(x-63+i*14+sin(5*u+i)*5),pixel(554-u*85),2,3);
  }
  g.globalAlpha=1;
  const caption=near?(keyName(bindings.dropThrough)||'↓')+'  ·  '+destination:destination;
  g.font='600 16px system-ui';
  const width=Math.max(128,2*pixel(g.measureText(caption).width/2)+32);
  const y=near?290:292+pixel(2*sin(t*2.7));
  round(g,x-width/2,y,width,33,10,'#f9d086');
  round(g,x-width/2+1,y+1,width-2,31,9,near?'#164536fa':'#192f27f2');
  text(g,caption,x,y+22,16,'#fff2bf');
  g.restore();
 }

 // Separate effects bus, so muting music keeps the birds and fire audible.
 let buffer,loading,retryAt=0,source;
 function ambience(audio,effects,wanted){
  if(!wanted){
   if(source){source.stop();source.disconnect();source=null}
   return;
  }
  if(source||loading||audio.currentTime<retryAt)return;
  if(!buffer){
   loading=fetch('assets/story/home/hearth.ogg')
    .then(res=>{if(!res.ok)throw Error('Home ambience unavailable');return res.arrayBuffer()})
    .then(bytes=>audio.decodeAudioData(bytes))
    .then(decoded=>{buffer=decoded})
    .catch(()=>{retryAt=audio.currentTime+8})
    .finally(()=>{loading=null});
   // Let the next audio tick recheck the current map before starting playback.
   return;
  }
  source=audio.createBufferSource();source.buffer=buffer;source.loop=true;
  source.connect(effects);source.start();
 }
 return {actorScale,images,draw,shadows,door,ambience};
})();
