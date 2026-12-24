'use strict';
// Visuals only. No actor registration, collision, damage, companion AI or quest writes.
window.LeafKyleAct=(()=>{
 const src='assets/story/kyle-act/kyle.webp',support='assets/story/remorse/Kyle-Theo.webp';
 const range=(first,n)=>Array.from({length:n},(_,i)=>first+i);
 const clips={
  sackIdle:[1800,true,[1,1,48,48,48,1]],
  sackWalk:[880,true,[2,3,61,4,62,63,5,4]],
  setDown:[800,false,[56,57,58,59,8,9,10,10,11]],
  fold:[760,false,[12,12,13,14,14,15]],
  spar:[1120,false,range(32,16)],
  rest:[4800,true,[24,24,25,25,26,51,26,27,52,27,27,26,26,24]],
  run:[560,true,range(16,8)],
  assist:[1600,true,range(0,32)],
  brace:[880,false,[28,28,29,29,30,30,31,31]]
 };
 for(const clip of Object.values(clips)){Object.freeze(clip[2]);Object.freeze(clip)}
 const sheets=new Map();
 function image(key){
  const url=key==='assist'?support:src;
  if(!sheets.has(url)){
   const img=new Image();img.decoding='async';img.src=url;sheets.set(url,img);
  }
  return sheets.get(url);
 }
 function pose(key,elapsed,distance){
  if(!Object.hasOwn(clips,key))return;
  const [ms,loop,indices]=clips[key],t=Math.max(0,elapsed);
  const stride=key==='run'?166:key==='sackWalk'?96:0;
  const fraction=stride&&Number.isFinite(distance)?Math.abs(distance)%stride/stride:loop?t%ms/ms:Math.min(1,t/ms);
  let n=indices[Math.min(indices.length-1,Math.floor(fraction*indices.length))];
  if(!loop&&t>ms){
   if(key==='fold'&&Math.sin((t-ms)*.003)>.55)n=50;
   if(key==='brace'&&Math.sin((t-ms)*.022)>.36)n=54;
   if(key==='setDown'&&Math.sin((t-ms)*.003)>.65)n=55;
  }
  const pair=key==='assist',spar=key==='spar';
  const x=spar?[80,65,88,89,88,90,92,80,78,66,58,63,67,72,71,79][n-32]:80;
  const beam=key==='brace'?({28:93,29:109,30:124,31:126,54:127})[n]:0;
  return {n,x,y:pair?135:spar?150:148,beam};
 }
 // The underside of the broken lintel touches both upturned palms.
 function lintel(g,y){
  const bar=(x,v,w,h,c)=>{g.fillStyle=c;g.fillRect(x,v-y,w,h)};
  bar(-174,-20,253,21,'#281e25');
  bar(-174,-18,250,15,'#724331');bar(-174,-18,249,3,'#b97b4c');
  bar(-174,-5,250,4,'#4b2d23');
  for(let i=0;i<22;i++)bar(-171+(i*43)%213,-14+(i*7)%9,8+i%6*4,1,i%2?'#512e25':'#915538');
  for(const x of [-135,-47,46]){
   bar(x,-21,11,22,'#29232b');bar(x+2,-19,7,17,'#56515a');bar(x+2,-19,2,16,'#969098');
   bar(x+5,-12,3,3,'#29232b');bar(x+5,-12,2,2,'#ded2ae');
  }
  for(let i=0;i<5;i++)bar(76,-19+i*4,[6,1,10,4,8][i],3,i%2?'#644230':'#ad744c');
 }
 function draw(g,x,y,key,ms,dir=1,distance){
  const state=pose(key,ms,distance);
  if(!state)return false;
  const img=image(key);if(!img.naturalWidth)return false;
  const {n,beam}=state;
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(dir<0?-1:1,1);g.imageSmoothingEnabled=false;
  if(key==='assist')g.drawImage(img,n%8*320,Math.floor(n/8)*288,320,288,-80,-135,160,144);
  else g.drawImage(img,n%8*160,Math.floor(n/8)*160,160,160,-state.x,-state.y,160,160);
  if(beam)lintel(g,beam);
  g.restore();return true;
 }
 function scene(g,x,y,index,r,seconds,dir){
  const t=(seconds-(r.kyleArtStart??=seconds))*1000;
  if(index===0&&r.sack!=null){
   if(r.walk)return draw(g,x,y,'sackWalk',t,1,x-1380);
   if(r.sack>=1)return draw(g,x,y,'sackIdle',t);
   const settle=r.sack===0?t-(r.kyleSettle??=t):0;
   return draw(g,x,y,'setDown',(1-r.sack)*800+settle);
  }
  if(index===1)return draw(g,x,y,'fold',t,dir);
  if(index===7)return draw(g,x,y,'spar',(r.spar??0)*1120,dir);
  if(index===20){
   const hold=r.lift===1?t-(r.kyleHold??=t):0;
   return draw(g,x,y,'brace',(r.lift??0)*880+hold,1);
  }
  return false;
 }
 return Object.freeze({id:'kyle',clips:Object.freeze(clips),image,pose,draw,scene});
})();
