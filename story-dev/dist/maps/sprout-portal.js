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
 function fallback(g){
  g.beginPath();g.ellipse(0,-70,48,65,0,0,Math.PI*2);
  g.fillStyle='#00a69566';g.fill();
  g.strokeStyle='#095849';g.lineWidth=9;g.stroke();
  g.strokeStyle='#b1ffe0';g.lineWidth=5;g.stroke();
  for(const side of [-1,1]){
   g.beginPath();g.ellipse(13*side,-145,16,7,-side*.5,0,Math.PI*2);
   g.fillStyle='#b8e537';g.fill();g.strokeStyle='#235b21';g.lineWidth=2;g.stroke();
  }
 }
 function draw(g,x,ground,size=height,seconds=0){
  const n=reduced.matches?0:((Math.floor(seconds*fps)%frames)+frames)%frames;
  const scale=size/height;
  g.save();
  if(image?.complete&&image.naturalWidth===w*columns&&image.naturalHeight===h*frames/columns){
   g.imageSmoothingEnabled=scale<1;
   g.drawImage(image,n%columns*w,Math.floor(n/columns)*h,w,h,
    Math.round(x-w*scale/2),Math.round(ground-foot*scale),Math.round(w*scale),Math.round(h*scale));
  }else{
   g.translate(x,ground);g.scale(scale,scale);fallback(g);
  }
  g.restore();
 }
 return Object.freeze({height,draw});
})();
