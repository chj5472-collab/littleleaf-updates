'use strict';
// The story module owns both ledges, the pickup and the hunt. This module
// only aligns the illustration with their existing world coordinates.
const LittleHill=(()=>{
 const {sin,cos,round,abs,max,min}=Math;
 let assets,landscape,apple,previous,wasPicked,pickedAt=-1;
 const phase=t=>t-Math.floor(t);
 const xStops=[[0,0],[645,631],[804,758],[1024,916],[1106,965],[1417,1235],[1966,1760]];
 const yStops=[[0,0],[338,363],[427,457],[615,574],[800,720]];
 function images(slime){
  if(!assets){
   const art=new Image(),lumi=new Image();
   assets=[art,lumi];
   art.onload=()=>{if(!landscape)prepare(art)};
   art.src='assets/story/little-hill.webp';lumi.src='assets/story/npcs/lumi.webp';
  }
  if(slime&&assets.length===2)assets.push(slime);
  return assets;
 }
 function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
 }
 function cut(g,xy){
  g.beginPath();g.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
  g.closePath();g.clip();
 }
 function prepare(art){
  const plate=canvas(1760,720),g=plate.getContext('2d');
  g.imageSmoothingQuality='high';
  for(let i=1;i<xStops.length;i++)for(let j=1;j<yStops.length;j++){
   const [left,x]=xStops[i-1],[right,u]=xStops[i],[top,y]=yStops[j-1],[bottom,v]=yStops[j];
   g.drawImage(art,left,top,right-left,bottom-top,x,y,u-x,v-y);
  }
  // Extract the fruit once, pivoting around its stem. Restore a small
  // patch of the far ridge so the cleared branch stays empty after pickup.
  apple=canvas(86,103);
  const a=apple.getContext('2d');
  a.translate(-761,-312);
  cut(a,[801,313,807,313,808,335,816,326,828,322,844,322,838,334,
   827,346,814,347,808,345,808,351,824,348,835,356,841,371,839,390,829,404,
   817,414,806,412,792,414,780,406,769,392,766,376,769,361,783,349,800,350,
   800,345,790,347,777,343,764,324,774,321,788,324,801,334]);
  a.drawImage(art,761,312,86,103,761,312,86,103);
  const ridge=canvas(118,136),b=ridge.getContext('2d');
  b.save();b.translate(-700,-330);
  b.shadowColor='#fff';b.shadowBlur=12;b.fillStyle='#fff';
  b.beginPath();
  for(const [x,y] of [[755,337],[762,337],[766,345],[785,345],[792,350],
   [788,375],[794,391],[802,403],[814,414],[801,436],[777,446],
   [739,446],[717,439],[702,427],[709,402],[726,383],[731,373],
   [725,350],[728,344],[750,345]])b.lineTo(x,y);
  b.closePath();b.fill();b.restore();
  b.globalCompositeOperation='source-in';
  const mist=b.createLinearGradient(0,6,0,122);
  for(const [at,color] of [[0,'#6ec3fa'],[.29,'#82ccfc'],[.55,'#72c5f9'],
   [.83,'#91d5fa'],[1,'#c4e7ea']])mist.addColorStop(at,color);
  b.fillStyle=mist;b.fillRect(0,0,118,136);
  b.globalCompositeOperation='source-atop';b.globalAlpha=.11;
  b.drawImage(art,456,270,136,108,0,0,118,136);
  b.globalAlpha=.5;
  b.drawImage(art,700,379,34,19,0,77,118,22);
  g.drawImage(ridge,700,330);
  g.drawImage(art,850,419,66,13,728,449,60,13);
  landscape=plate;
 }
 function picked(state){
  if(state?.id==='fruit')return state.count>0;
  return !!state?.history?.fruit||state?.id==='stone';
 }
 function box(g,x,y,w,h,color){
  g.fillStyle=color;g.fillRect(round(x),round(y),w,h);
 }
 function star(g,x,y,r){
  if(r<1)return;
  const s=round(r);
  box(g,x-s,y-1,s*2+1,2,'#fff2aa');
  box(g,x-1,y-s,2,s*2+1,'#fffacf');
  box(g,x-2,y-2,5,5,'#fff');
 }
 function fruit(g,t,state){
  const gone=picked(state);
  if(previous!==state||!gone)pickedAt=-1;
  else if(!wasPicked&&state.id==='fruit')pickedAt=t+.13;
  previous=state;wasPicked=gone;
  const u=pickedAt<0?1:min(1,max(0,(t-pickedAt)/.58));
  if(gone&&u>=1)return;
  g.save();g.translate(758,336);
  g.rotate(.035*sin(t*2.6)+.023*sin(t*1.35));
  if(gone){
   g.translate(0,-42*u+27*u*u);g.globalAlpha=1-u*u;
   g.translate(0,75);g.scale(1-u*.68,1-u*.68);g.translate(0,-75);
  }
  const glow=g.createRadialGradient(0,72,12,0,72,52);
  glow.addColorStop(0,'#ffe442ae');glow.addColorStop(1,'#ffba2700');
  g.fillStyle=glow;g.fillRect(-54,20,108,106);
  g.drawImage(apple,-37,-1,74,100);
  star(g,-26,72,9*max(0,sin(3.5*t))**4);
  star(g,16,56,5*max(0,cos(4.1*t))**3);g.restore();
  if(!gone)return;
  for(let i=0;i<9;i++){
   const th=i*2.399,r=14+49*u;
   star(g,758+cos(th)*r,411-58*u+sin(th)*r,6*(1-u));
  }
 }
 function atmosphere(g,t,view,end){
  // A sliver of the river winds between the distant fields.
  if(view<535){
   for(let i=0;i<20;i++){
    const u=phase(t*.1+.618*i),x=212+252*u;
    if(x<view-8)continue;
    const y=470-21*u-24*u*u+3*sin(i*15)-3*sin(u*5);
    g.globalAlpha=.25+.72*sin(2.1*t+i*9)**2;
    box(g,x,y,3+i%6,2,'#feffed');
   }
   g.globalAlpha=1;
  }
  // A drifting leaf turns edge-on as it catches a different current.
  for(let i=0;i<27;i++){
   const u=phase(t/(6+i%5)+i*.617);
   const x=535+(i*233)%1200+122*u+32*sin(u*12+i);
   if(x<view-8||x>end+8)continue;
   const y=36+i%6*25+350*u+15*sin(u*17+i);
   g.globalAlpha=sin(u*Math.PI)*.92;
   g.save();g.translate(round(x),round(y));g.rotate(.55+sin(u*17+i));
   g.scale(1,.2+.8*abs(cos(u*16+i)));
   box(g,-4,-1,9,4,'#4c8419');box(g,-3,-3,6,3,'#abd825');
   box(g,-5,-1,6,1,'#f4f58d');g.restore();
  }
  if(end>1210){
   for(let i=0;i<32;i++){
    const u=phase(t/(3+i%5)+i*.381),x=1234+(137*i)%516+12*sin(u*7+i);
    if(x>end+5||x<view-5)continue;
    const y=517-((i*31)%148)-90*u;
    g.globalAlpha=.76*sin(u*Math.PI);
    box(g,x-2,y-2,5,5,'#a6fbff77');box(g,x,y,2,2,'#f0ffff');
   }
   g.globalAlpha=.9;
   for(const [x,y] of [[1384,460],[1420,440],[1451,403],[1553,487],[1629,395],[1698,404]])
    star(g,x,y,6*max(0,sin(x+2*t))**6);
  }
  g.globalAlpha=1;
 }
 function draw(g,view,width,t,state,lift=0){
  const [art]=images();
  if(!art.naturalWidth)return false;
  if(!landscape)prepare(art);
  g.save();
  if(lift){
   // Only extend the sky. The fruit, both ledges and ground stay on the world grid.
   g.drawImage(landscape,view,0,width,240,0,0,width,240+lift);
   g.translate(0,lift);
   g.drawImage(landscape,view,240,width,480,0,240,width,480);
  }else g.drawImage(landscape,view,0,width,720,0,0,width,720);
  g.translate(-view,0);atmosphere(g,t,view,view+width);fruit(g,t,state);g.restore();
  return true;
 }
 function actor(g,x,y,dir){
  const lumi=images()[1];if(!lumi.naturalWidth)return false;
  g.save();g.translate(round(x),y);g.scale(dir<0?-1:1,1);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(lumi,-26,-128,52,128);g.restore();return true;
 }
 function shadow(g,p,ground,ledges){
  let y=ground;
  for(const b of ledges)if(p.x>b.x-12&&p.x<b.x+b.w+12&&p.y<=b.y+.1)y=min(y,b.y);
  g.save();g.globalAlpha=1/(1+max(0,y-p.y)/56);
  g.beginPath();g.ellipse(p.x,y,23,4,0,0,Math.PI*2);
  g.fillStyle='#40250d77';g.fill();g.restore();
 }
 function mark(g,x,y,t){
  g.save();g.translate(x,y-163+3*sin(t*3.6));
  g.beginPath();g.roundRect(-32,-15,64,27,8);g.fillStyle='#23312bea';g.fill();
  g.fillStyle='#fff1b3';g.font='bold 16px system-ui';g.textAlign='center';g.fillText('열매',0,4);
  for(let i=0;i<5;i++)box(g,-10+i*2,14+i*2,20-i*4,2,'#ffe455');
  g.restore();
 }
 function sign(g,x,playerX){
  const near=abs(playerX-x)<140;
  g.save();g.beginPath();g.roundRect(x-78,near?399:422,156,near?53:30,8);
  g.fillStyle='#142e27e8';g.fill();g.restore();
 }
 return Object.freeze({jumpRoom:112,images,draw,actor,shadow,mark,sign,picked});
})();
