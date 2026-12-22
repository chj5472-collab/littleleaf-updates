'use strict';
// One 6×12 sheet shared by every open travel gate. Measured from the foot, not the texture edge.
const SproutPortal=(()=>{
 const height=168,w=136,h=180,foot=170,columns=6,frames=72,fps=15;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const image=typeof Image==='function'?new Image():null;
 if(image){
  image.decoding='async';
  image.src='assets/story/portal-flow72.webp';
  image.decode?.().catch(()=>{}); // An unavailable texture must not hide the entrance.
 }
 // Field simulation may be idle, paused or drawn with a fixed time. All portals
 // advance on the same monotonic clock, including maps that omit the time argument.
 function clock(){
  const ms=typeof performance==='undefined'?Date.now():performance.now();
  return ms*(reduced.matches ? .0004 : .001);
 }
 function fallback(g,red,t){
  const sway=Math.sin(t*2.6);
  g.beginPath();g.ellipse(0,-70,48,65,0,0,Math.PI*2);
  g.fillStyle=red?'#dc102578':'#00a69566';g.fill();
  g.strokeStyle=red?'#86001c':'#095849';g.lineWidth=9;g.stroke();
  g.strokeStyle=red?'#ff6254':'#b1ffe0';g.lineWidth=5;g.stroke();
  for(let k=0;k<3;k++){
   const a=t*1.35+k*Math.PI*2/3;
   g.strokeStyle=red?'#ffbe81':'#c3ffef';g.lineWidth=2;
   g.beginPath();
   for(let i=0;i<=16;i++){
    const r=6+2*i,b=a+i*.145;
    const x=Math.round(Math.cos(b)*r),y=Math.round(-70+Math.sin(b)*r*1.36);
    if(i)g.lineTo(x,y);else g.moveTo(x,y);
   }
   g.stroke();
  }
  for(const side of [-1,1]){
   g.beginPath();g.ellipse(13*side+3*sway,-145+side*2*sway,16,7,-side*.5+sway*.16,0,Math.PI*2);
   g.fillStyle=red?'#ff9e4d':'#b8e537';g.fill();g.strokeStyle=red?'#8c1017':'#235b21';g.lineWidth=2;g.stroke();
  }
 }
 // Tint only the visible frame. Keep the normal sheet untouched and retain its alpha.
 let tile,last=-1;
 function crimson(n){
  if(!tile){
   if(typeof document==='undefined')return null;
   tile=document.createElement('canvas');tile.width=w;tile.height=h;
  }
  if(last===n)return tile;
  const g=tile.getContext('2d',{willReadFrequently:true});
  if(!g)return null;
  g.clearRect(0,0,w,h);
  g.drawImage(image,n%columns*w,Math.floor(n/columns)*h,w,h,0,0,w,h);
  const pixels=g.getImageData(0,0,w,h),data=pixels.data;
  for(let j=0;j<data.length;j+=4){
   if(!data[j+3])continue;
   const v=.23*data[j]+.57*data[j+1]+.20*data[j+2];
   data[j]=v*1.52+12;data[j+1]=v*.10+Math.max(0,v-190)*1.9;data[j+2]=v*.23+Math.max(0,v-207)*1.18;
  }
  g.putImageData(pixels,0,0);last=n;
  return tile;
 }
 // Keep the old fifth parameter for maps already passing a frame time.
 function draw(g,x,ground,size=height,_legacyTime,red=false){
  const t=clock(),n=Math.floor(t*fps)%frames,scale=size/height;
  const ready=image?.complete&&image.naturalWidth===w*columns&&image.naturalHeight===h*frames/columns;
  let source=ready?image:null;
  if(ready&&red){
   // Local-file canvases may disallow pixel readback. Keep a moving red gate.
   if(!tintBlocked){
    try{source=crimson(n)}catch(err){
     if(err.name!=='SecurityError')throw err;
     tintBlocked=true;source=null;
    }
   }else source=null;
  }
  g.save();
  if(source){
   g.imageSmoothingEnabled=scale<1;
   g.drawImage(source,red?0:n%columns*w,red?0:Math.floor(n/columns)*h,w,h,
    Math.round(x-w*scale/2),Math.round(ground-foot*scale),Math.round(w*scale),Math.round(h*scale));
  }else{
   g.translate(x,ground);g.scale(scale,scale);fallback(g,red,t);
  }
  g.restore();
 }
 let tintBlocked=false;
 return Object.freeze({height,clock,draw});
})();
