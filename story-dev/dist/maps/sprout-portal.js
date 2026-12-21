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
 function fallback(g,red){
  g.beginPath();g.ellipse(0,-70,48,65,0,0,Math.PI*2);
  g.fillStyle=red?'#dc102578':'#00a69566';g.fill();
  g.strokeStyle=red?'#86001c':'#095849';g.lineWidth=9;g.stroke();
  g.strokeStyle=red?'#ff6254':'#b1ffe0';g.lineWidth=5;g.stroke();
  for(const side of [-1,1]){
   g.beginPath();g.ellipse(13*side,-145,16,7,-side*.5,0,Math.PI*2);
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
 function draw(g,x,ground,size=height,seconds=0,red=false){
  const n=reduced.matches?0:((Math.floor(seconds*fps)%frames)+frames)%frames;
  const scale=size/height;
  g.save();
  if(image?.complete&&image.naturalWidth===w*columns&&image.naturalHeight===h*frames/columns){
   g.imageSmoothingEnabled=scale<1;
   const source=red?crimson(n):image;
   if(!source){g.translate(x,ground);g.scale(scale,scale);fallback(g,true);g.restore();return}
   g.drawImage(source,red?0:n%columns*w,red?0:Math.floor(n/columns)*h,w,h,
    Math.round(x-w*scale/2),Math.round(ground-foot*scale),Math.round(w*scale),Math.round(h*scale));
  }else{
   g.translate(x,ground);g.scale(scale,scale);fallback(g,red);
  }
  g.restore();
 }
 return Object.freeze({height,draw});
})();
