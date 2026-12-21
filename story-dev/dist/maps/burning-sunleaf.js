'use strict';
// A separate plate for 'fire'. StoryRaid still directs the camera, overall
// exposure, airborne ash, heartbeat and silence. All coordinates are world px.
const BurningSunleaf=(()=>{
 const {sin,cos,abs,max,min,round,floor,PI}=Math;
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const clip=n=>max(0,min(1,n)),phase=n=>n-floor(n);
 let plate,textures,seconds=0,previous,sound,crash;
 function images(){
  if(!textures)textures=['street','combustion'].map(name=>{
   const img=new Image();
   img.src=name==='street'?'assets/story/burning-panorama.webp':'assets/story/burning-village/'+name+'.webp';
   return img;
  });
  return textures;
 }
 // x, base y, width, height. Keep the doorway and lane around Elina clear.
 const fires=[
  [56,303,83,126],[157,185,99,86],[263,155,81,102],[378,215,111,123],
  [437,268,85,109],[98,490,56,78],[23,540,54,59],
  [466,91,113,89],[612,87,100,80],[734,161,91,85],
  [755,310,92,105],[857,215,96,100],[974,166,70,84],[1094,250,96,133],
  [1158,320,76,103],[816,492,53,62],[1097,498,62,84],
  [1287,210,95,108],[1348,134,87,112],[1447,198,99,93],
  [1612,183,97,113],[1711,230,88,99],[1776,294,72,126],
  [1489,468,74,75],[1789,528,54,64],
  [2381,282,83,92],[2461,215,102,121],[2609,189,90,110],
  [2708,200,97,130],[2806,254,79,89],[2751,129,88,103],
  [2430,493,46,67],[2740,506,68,83],[2885,528,52,48]
 ];
 const vents=[[82,151,87],[367,212,94],[725,140,104],[864,210,91],[1078,171,97],
  [1347,137,96],[1660,189,121],[2450,214,93],[2748,150,121],[2820,248,76]];
 const panes=[[136,422,68],[279,246,76],[409,419,53],[953,246,76],
  [838,463,68],[1088,464,78],[1483,462,92],[1579,259,72],[2560,246,68],[2721,449,74]];
 const debris=[[2,1235,176,74],[182,1235,160,80],[346,1235,184,42],[534,1235,104,59]];
 // Trigger from the actual roof position in the viewport, not time since loading.
 // The east roof is already framed. The other two enter from the left.
 const drops=[
  {kind:1,x:2750,y:287,size:108,angle:.42,drift:-62,frame:.40,delay:.32},
  {kind:0,x:1740,y:297,size:129,angle:.48,drift:-68,frame:.39,delay:.04},
  {kind:1,x:1109,y:289,size:121,angle:.52,drift:96,frame:.16,delay:.26}
 ];
 function stopImpact(){
  if(crash){crash.stop();crash=null}
 }
 function enter(){
  seconds=0;beginPan();
 }
 function beginPan(){
  previous=undefined;
  for(const drop of drops)drop.time=null;
  stopImpact();
 }
 function impact(){
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus();
  if(!bus||bus.ac.state!=='running'||document.hidden)return;
  const {ac,out}=bus;
  if(!sound||sound.sampleRate!==ac.sampleRate){
   // A short wooden thud followed by slate striking stone. The decoded
   // sample is shared across roofs, never synthesized per frame or tile.
   sound=ac.createBuffer(1,round(ac.sampleRate*.61),ac.sampleRate);
   const values=sound.getChannelData(0);
   const hits=[[.0,84,.19,10],[.031,139,.11,14],[.08,503,.066,26],[.144,736,.045,30],
    [.206,431,.046,30],[.235,927,.033,31],[.343,676,.019,32]];
   for(const [start,hz,level,decay] of hits){
    let low=0;
    for(let j=round(start*ac.sampleRate);j<values.length;j++){
     const t=max(0,j/ac.sampleRate-start);
     low+=(Math.random()*2-1-low)*min(.73,hz/1100);
     values[j]+=level*(sin(2*PI*hz*t*(1-.28*t))+low*3.1)*Math.exp(-decay*t)*min(1,500*t);
    }
   }
  }
  stopImpact();
  const src=ac.createBufferSource();src.buffer=sound;src.connect(out);
  src.onended=()=>{src.disconnect();if(crash===src)crash=null};
  src.start();crash=src;
 }
 function glow(g,x,y,r,alpha,lit){
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,lit?'#ffb239':'#fc5e14');light.addColorStop(.46,'#ff5c0988');
  light.addColorStop(1,'#ff4a0000');g.fillStyle=light;g.globalAlpha=clip(alpha);
  g.fillRect(x-r,y-r,r*2,r*2);
 }
 function flame(g,x,y,w,h,t,seed,bank){
  const k=floor(phase(t*(.45+.029*(seed%6))+seed*.618)*48);
  const width=round(w*(1+.07*sin(4.7*t+seed)));
  const height=round(h*(1+.09*cos(5.4*t+seed)+.064*sin(8.2*t+seed)));
  g.drawImage(textures[1],(k%8)*80,bank*576+floor(k/8)*96,80,96,
    round(x-width*.5),y-height,width,height);
 }
 function plume(g,t,x,y,size){
  for(let i=0;i<10;i++){
   const u=phase(i*.1+t*(.19+.003*(i%3))+x*.008);
   const r=round(size*(.52+u*1.39));
   const dx=x+u*(140+u*58)+.24*size*sin(u*11+t*1.7+i);
   const dy=y-u*(216+size)+sin(i*7+u*9)*9;
   if(dy+r<0)continue;
   g.globalAlpha=.72*sin(PI*u)**.64;
   g.drawImage(textures[1],80*(i%8),1152,80,80,round(dx-r*.52),round(dy-r*.55),r,r);
  }
 }
 function sparks(g,t,x,y,count,height){
  for(let i=0;i<count;i++){
   const u=phase(i*.519+t*(.37+.039*(i%7))+x);
   const px=round(x+sin(71*i)*47+u*83+u*18*sin(i+u*11+t*2)),py=round(y-height*u);
   if(py<0)continue;
   g.globalAlpha=sin(u*PI)*.92;
   g.fillStyle=i%4?'#ff6415':'#fff5a6';
   g.fillRect(px,py,i%2+1,2+i%4);
   if(i%3===0){g.fillStyle='#ff962b75';g.fillRect(px-2,py-2,5,7)}
  }
 }
 function fragment(g,kind,x,y,width,angle){
  const [sx,sy,w,h]=debris[kind];
  g.save();g.translate(round(x),round(y));g.rotate(angle);
  g.drawImage(textures[1],sx,sy,w,h,-width/2,-width*h/(2*w),width,width*h/w);
  g.restore();
 }
 // Only the visible, already fractured eaves break away. The roof pivots
 // around a surviving peg, drops under gravity, then bounces on the verge.
 function collapse(g,d,view,end,step,loud,still,quiet){
  const {kind,x,y,size,angle,drift,delay}=d;
  // A static flame frame must not fast-forward the one-off story event.
  // Only the silent aftermath starts with the roof on the ground.
  const framed=x-view>=(end-view)*d.frame&&end-x>=size;
  const visible=min(x,x+drift)-size/2>=view&&max(x,x+drift)+size/2+12<=end;
  const last=d.time??-delay,release=.31,hit=release+.54;
  if(quiet)d.time=3;
  else if(d.time==null){
   if(loud&&framed&&visible)d.time=-delay;
  }else if(last>=hit||loud&&visible)d.time=min(3,last+step);
  if(max(x,x+drift)+165<view||min(x,x+drift)-165>end)return;
  const elapsed=d.time??-delay;
  const swing=clip(elapsed/release)**2,tilt=angle+swing*.46;
  const px=x+size*.5*(cos(tilt)-cos(angle)),py=y+size*.5*(sin(tilt)-sin(angle));
  const u=clip((elapsed-release)/(hit-release)),rest=elapsed-hit;
  const bounce=still?0:clip(rest/.24),bank=544-size*.18;
  const cx=px+(x+drift-px)*u+12*bounce;
  const cy=py+(bank-py)*u*u-42*bounce*(1-bounce);
  const a=tilt-u*1.11+.17*sin(bounce*PI);
  if(last<hit&&elapsed>=hit&&loud&&!still&&cx>view&&cx<end)impact();
  g.globalAlpha=1;
  if(u>.5){
   g.fillStyle='#200f1caa';g.beginPath();g.ellipse(cx,544,62,6,0,0,PI*2);g.fill();
  }
  fragment(g,kind,cx,cy,size,a);
  if(rest<0||still)return;
  for(let j=0;j<9;j++){
   const f=clip(rest/(.29+(j%4)*.064));
   const dx=sin(j*7+1)*(26+58*f);
   fragment(g,j%4?3:2,x+drift+dx,539-4*f*(1-f)*(24+j*5)-j%6,j%4?12+j:39,(j-4)*f*.81);
  }
  if(rest>1.16)return;
  const v=rest/1.16;
  for(let j=0;j<6;j++){
   const r=round(31+72*v);
   g.globalAlpha=.53*(1-v);
   const dx=x+drift+cos(j*4)*64*(v+.3)+v*21;
   g.drawImage(textures[1],j*80,1152,80,80,round(dx-r/2),round(542-r-31*v),r,r);
  }
  for(let j=0;j<27;j++){
   const f=clip(rest/(.34+j%8*.067));
   g.globalAlpha=1-f;g.fillStyle=j%2?'#fff0a6':'#ff6612';
   g.fillRect(round(x+drift+sin(j*7)*129*f),round(531-4*f*(1-f)*(26+j%7*16)),3,4);
  }
  g.globalAlpha=1;
 }
 function draw(g,view,now,scene,width=1280){
  if(scene!=='fire'||images().some(img=>!img.naturalWidth))return false;
  const state=StoryRaid.phase(),still=!!reduce.matches;
  const loud=state==='fire',quiet=state==='silence';
  if(!loud||still)stopImpact();
  const dt=previous==null||document.hidden||window.leafLoading?0:min(.09,max(0,now-previous));
  previous=now;
  if(!still)seconds+=dt*(quiet?.25:loud?1:.64);
  const t=still?0:seconds,end=view+width;
  g.save();g.imageSmoothingEnabled=false;
  // Native plates already include the alignment offsets. Only resample legacy art.
  if(!plate&&textures[0].naturalWidth===3075&&textures[0].naturalHeight===720)plate=textures[0];
  if(!plate){
   plate=document.createElement('canvas');plate.width=3075;plate.height=720;
   const base=plate.getContext('2d');
   base.imageSmoothingEnabled=true;base.imageSmoothingQuality='high';
   // Correct the painted offsets at roof peaks, doorsteps and eaves once.
   // Each pair is [world pixel, source offset in scaled pixels]. Adjacent
   // spans share their endpoints. The walkable lane and camera stay fixed.
   const xs=[[0,0],[46,-1],[1485,-1],[2010,0],[3075,0]];
   const ys=[[0,1],[155,1],[262,0],[409,0],[470,-1],[540,-1],[574,0],[720,0]];
   const image=textures[0],sx=(image.naturalWidth||2172)/3075,sy=(image.naturalHeight||724)/815;
   for(let i=1;i<xs.length;i++){
    const [x,dx]=xs[i-1],[right,dr]=xs[i],w=right-x;
    for(let j=1;j<ys.length;j++){
     const [y,dy]=ys[j-1],[bottom,db]=ys[j],h=bottom-y;
     base.drawImage(image,(x+dx)*sx,(y+dy)*sy,(w+dr-dx)*sx,(h+db-dy)*sy,x,y,w,h);
    }
   }
  }
  g.drawImage(plate,view,0,width,720,0,0,width,720);
  g.translate(-view,0);
  for(const [x,y,r] of vents)if(x+r+210>view&&x-r<end)plume(g,t,x,y,r);
  g.globalAlpha=1;
  g.globalCompositeOperation='screen';
  for(const [x,y,r] of panes)if(x+r>view&&x-r<end)
   glow(g,x,y,r,(quiet?.11:.27)+.08*sin(8.3*t+x)+.05*cos(14*t-x),true);
  for(const [x,y,w,h] of fires)if(h>=76&&x+w>view&&x-w<end)
   glow(g,x,y-h*.32,w*1.12,(quiet?.16:.29)+.08*sin(6*t+x),false);
  g.globalCompositeOperation='source-over';
  for(let i=0;i<fires.length;i++){
   const [x,y,w,h]=fires[i];
   if(x+w*.6<view||x-w*.6>end)continue;
   g.globalAlpha=quiet?.72:1;
   flame(g,x,y,w,h,t,i,0);
   if(w>61)flame(g,x-round(w*.22),y+2,w*.76,h*.72,t,i+21,1);
   if(w>85)flame(g,x+round(w*.23),y,w*.73,h*.83,t,i+13,1);
   if(h>90&&!quiet)sparks(g,t,x,y-26,12,h+68);
  }
  g.globalAlpha=1;
  for(const d of drops)collapse(g,d,view,end,dt,loud,still,quiet);
  g.restore();return true;
 }
 function sign(g,x,playerX){
  const near=abs(playerX-x)<140;
  g.save();g.fillStyle='#221626e8';g.beginPath();
  g.roundRect(x-83,near?399:421,166,near?54:32,8);g.fill();g.restore();
 }
 enter();
 return Object.freeze({images,enter,beginPan,draw,sign});
})();
