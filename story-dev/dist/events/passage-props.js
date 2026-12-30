'use strict';
// Passage memories use original client sprites. Additions are painted into
// the same 128px static tile in both the field and the close-up.
window.LeafPassageProps=(()=>{
 const ashSheet='assets/story/ranges/clues4.webp',sprout='gear/quest/chapter_sprout.webp';
 const sources=[
  [ashSheet,sprout],
  ['assets/story/ranges/clues0.webp','gear/supplies/small_hp_potion.webp','gear/supplies/small_mp_potion.webp'],
  [ashSheet],
  ['gear/icons.webp'],
  ['assets/story/starflower/botany.webp',sprout],
  [ashSheet]
 ];
 const cache=new Map(),art=[];
 function load(url){
  if(!cache.has(url)){
   const a=new Image();a.src=url;cache.set(url,a);
  }
  return cache.get(url);
 }
 function images(c){return sources[c]?.map(load)??[]}
 function tile(g,a,i,x,y,w,h=w){g.drawImage(a,(i%4)*104,(i>>2)*104,104,104,x,y,w,h)}
 function box(g,color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function cut(g,p){
  g.beginPath();g.moveTo(p[0],p[1]);
  for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);
  g.closePath();g.clip();
 }
 // Fill an irregular outline one pixel row at a time. No antialiased edges.
 function patch(g,color,p){
  g.fillStyle=color;
  const ys=p.filter((_,k)=>k%2),top=Math.min(...ys),bottom=Math.max(...ys);
  for(let y=top;y<bottom;y++){
   const xx=[];
   for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if((p[i+1]>y)===(p[j+1]>y))continue;
    xx.push(Math.round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])));
   }
   xx.sort((a,b)=>a-b);
   for(let i=0;i+1<xx.length;i+=2)g.fillRect(xx[i],y,Math.max(1,xx[i+1]-xx[i]),1);
  }
 }
 function lunch(g,[a,leaf]){
  tile(g,a,5,-10,-14,148);
  // Replace the tools in the open kit with a bare, inlaid wooden floor.
  patch(g,'#351913',[26,82,103,45,125,75,45,107]);
  patch(g,'#542b1b',[31,82,102,49,119,74,45,103]);
  patch(g,'#8a502b',[36,89,102,60,117,75,46,102]);
  patch(g,'#b9723c',[37,89,102,60,104,62,38,91]);
  patch(g,'#60371f',[40,94,106,66,107,68,41,96]);
  patch(g,'#cf8d50',[42,96,107,68,108,69,42,97]);
  patch(g,'#723c21',[44,99,112,71,113,73,45,101]);
  patch(g,'#bb7541',[59,90,95,76,87,81]);
  patch(g,'#2b1710',[25,79,102,44,104,47,26,83]);
  patch(g,'#f9c789',[42,105,123,73,121,77,43,109]);
  patch(g,'#b37642',[44,109,121,77,120,79,44,111]);
  // Steel hasp, rivets and leaf inlay.
  patch(g,'#281a14',[70,93,93,84,93,100,73,109]);
  patch(g,'#78808a',[72,94,91,87,91,99,74,106]);
  patch(g,'#ffedc7',[72,94,91,87,91,90,73,97]);
  patch(g,'#d0b590',[74,102,91,95,91,98,74,105]);
  box(g,'#342b29',79,94,6,6);box(g,'#ffd764',80,94,4,3);
  box(g,'#f5ffff',75,99,2,2);box(g,'#211818',87,94,2,2);
  g.drawImage(leaf,29,26,61,61,39,18,45,42);
 }
 function ledger(g,[a,red,blue]){
  tile(g,a,12,-7,-7,143,142);
  // Torn account slip, ruled paper, two product sketches and ink tallies.
  patch(g,'#754629',[26,27,110,27,106,90,101,96,25,89]);
  patch(g,'#efc68c',[25,25,109,25,104,91,99,94,23,88]);
  patch(g,'#ffedc2',[27,27,107,27,102,89,96,91,25,86]);
  box(g,'#b88c63',64,28,1,60);box(g,'#b7865c',26,72,77,1);
  g.drawImage(red,21,14,70,90,28,29,32,41);
  g.drawImage(blue,21,14,70,90,68,29,32,41);
  // One notch for red, two for blue, matching Mia's tactile labels.
  for(const x of [41,77,86]){
   patch(g,'#fff9d8',[x+3,75,x+6,76,x+1,87,x-2,86]);
   patch(g,'#713824',[x+2,74,x+5,75,x,86,x-3,85]);
   box(g,'#c98b51',x,79,1,3);
  }
  box(g,'#813b2b',37,19,38,2);box(g,'#fff0ce',36,21,38,1);
 }
 function stone(g,[a]){
  tile(g,a,6,-8,-20,139,140);
  // Chipped hollow, loose gravel and a single pebble on the lower lip.
  patch(g,'#b1a39a',[12,66,36,57,32,46,52,49,61,32,68,47,92,41,82,55,113,61,84,65,97,83,69,71,58,88,49,72,25,79,38,66]);
  patch(g,'#302933',[10,63,42,56,28,43,52,51,63,30,64,49,97,37,79,55,114,58,82,63,104,84,71,68,55,86,52,68,23,78,43,64]);
  patch(g,'#141420',[36,60,49,52,69,47,83,55,79,64,67,70,50,68,41,65]);
  patch(g,'#5d4b46',[41,63,58,57,71,56,78,62,66,69,52,68]);
  patch(g,'#f7d3a1',[38,61,50,68,69,69,79,64,72,72,52,73]);
  for(const [x,y] of [[40,39],[22,58],[90,32],[96,70],[106,48],[35,83]]){
   box(g,'#201b25',x,y,6,5);box(g,'#c5b5ab',x,y,4,3);box(g,'#fff4dc',x,y,2,1);
  }
  g.save();g.translate(5,49);g.scale(1.36,1.36);
  cut(g,[37,35,41,30,52,22,62,20,68,21,75,28,75,36,69,38,55,40,53,44,41,42]);
  tile(g,a,8,0,0,104);g.restore();
 }
 function dagger(g,[a]){
  // iron_dagger is the first icon. Mask off its inventory parchment.
  g.save();g.translate(-5,-6);g.scale(1.38,1.38);
  cut(g,[15,90,15,85,19,75,23,66,28,59,41,44,39,41,39,36,43,32,48,33,52,35,
   66,18,66,15,69,11,73,9,79,9,86,16,86,23,82,27,77,30,66,44,71,50,71,54,
   67,59,62,59,58,56,41,76,36,81,19,91]);
  g.drawImage(a,0,0,96,96,0,0,96,96);g.restore();
 }
 function flowers(g,[a,leaf]){
  // Five cut heads beneath their stalks. The new shoot is still attached.
  g.drawImage(a,104,2,112,78,5,33,78,60);
  for(const [x,y,b] of [[14,42,31],[28,28,39],[43,21,45],[57,34,51],[73,40,57]]){
   patch(g,'#142515',[x-4,y,x+4,y,b+3,86,b-3,86]);
   patch(g,'#5f9624',[x-2,y,x+2,y,b+2,84,b-2,84]);
   patch(g,'#b6d83a',[x-2,y,x,y,b,81,b-2,81]);
   box(g,'#352515',x-5,y-3,10,6);box(g,'#bf6628',x-4,y-2,8,4);
   box(g,'#fff8ae',x-4,y-2,7,2);box(g,'#ffe399',x-3,y,5,1);
  }
  g.drawImage(leaf,29,26,61,61,72,39,53,51);
  for(const [x,y,d] of [[27,72,25],[56,74,23],[7,82,28],[39,88,27],[72,86,25]])
   g.drawImage(a,2,2,96,94,x,y,d,d);
 }
 function ash(g,[a]){
  tile(g,a,6,-1,-14,130,143);tile(g,a,6,-9,31,102,91);tile(g,a,2,41,17,93,96);
  // Three staggered sword cuts through pale ash.
  for(const [x,y,d] of [[9,72,28],[17,87,34],[32,94,28]]){
   g.save();g.translate(x,y);
   patch(g,'#ffedca',[-3,4,3,-11,d-1,-46,d,-39,10,-5,3,3]);
   patch(g,'#50465a',[1,3,7,-13,d+6,-48,d+5,-35,12,-4,4,3]);
   patch(g,'#19151f',[0,3,5,-11,d+5,-47,d,-30,10,-5]);
   patch(g,'#7a5244',[0,3,6,-9,d,-38,8,-8]);
   box(g,'#100f14',5,-4,3,2);box(g,'#dcc7bc',2,5,3,2);g.restore();
  }
 }
 const paint=[lunch,ledger,stone,dagger,flowers,ash];
 const light=[[88,89],[77,39],[80,82],[39,84],[107,51],[42,53]];
 function draw(g,c,x,y,size=130,t=0){
  if(!paint[c]||!(size>0))return;
  if(!art[c]){
   const list=images(c);
   if(!list.every(a=>a.naturalWidth>0))return;
   if(typeof document!=='undefined'&&document.createElement){
    const layer=document.createElement('canvas');layer.width=layer.height=128;
    const ctx=layer.getContext?.('2d');
    if(ctx){
     ctx.imageSmoothingEnabled=false;
     paint[c](ctx,list);
     art[c]=layer;
    }
   }
  }
  g.save();
  g.translate(Math.round(x-size/2),Math.round(y-size/2));g.scale(size/128,size/128);
  g.imageSmoothingEnabled=false;
  if(art[c])g.drawImage(art[c],0,0);else paint[c](g,images(c));
  const phase=Math.round(3*Math.sin(t*3+c));
  if(phase>0){
   const [u,v]=light[c];
   box(g,'#fffbd8',u-1,v-1-phase,2,2+phase*2);
   box(g,'#ffffff',u-1-phase,v-1,2+phase*2,2);
  }
  g.restore();
 }
 return Object.freeze({images,draw});
})();
