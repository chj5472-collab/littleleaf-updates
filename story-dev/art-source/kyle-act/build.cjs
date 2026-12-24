'use strict';
const {read,write,crop,blank,rig,put,bounds}=require('../adult-npcs/rig.cjs');
const path=require('node:path'),assert=require('node:assert/strict');
const dist=path.join(__dirname,'../../dist/assets/story');
const sheet=blank(1280,1280),frames=[];
const axis=[180,173,154,157,161,152,161,162,149,143,127,121,170,166,160,154,164,152,143,168,163,156,147,164,139,143,147,152,145,145,148,163];
const dips=[0,0,2,0,1,0,2,0,0,8,22,0,0,0,0,0,9,10,6,13,3,5,4,10,32,29,27,25,34,20,10,5];
const lift=[0,0,0,9,0,0,0,6];
function add(frame,air=0){
 const n=frames.length;
 for(let a=3;a<frame.data.length;a+=4)frame.data[a]=frame.data[a]<92?0:255;
 const [l,t,r,b]=bounds(frame);
 assert(l>0&&t>0&&r<160&&Math.abs(b-148+air)<=1,n+' '+[l,t,r,b]);
 put(sheet,frame,n%8*160,Math.floor(n/8)*160);frames.push(frame);
}
function breathe(n,offset){
 const src=frames[n],dst=blank(160,160);
 for(let y=0;y<159;y++){
  const sy=y+(y<94?offset:0);
  if(sy>=0)src.data.copy(dst.data,y*640,sy*640,(sy+1)*640);
 }
 return dst;
}
// Blade endpoints in the original sword drill at its 152px display size.
const blade=[[70,109,109,147],[85,85,128,74],[99,57,98,12],[86,26,42,8],
 [83,22,41,11],[76,34,32,44],[69,53,28,62],[63,61,23,73],
 [98,32,56,17],[108,50,132,17],[108,85,148,81],[101,108,141,146],
 [98,112,133,147],[92,107,129,140],[86,103,121,134],[70,110,109,145]];
async function drill(){
 const atlas=await read(path.join(dist,'caldeon/kyle.webp'));
 for(const [n,[a,b,c,d]] of blade.entries()){
  const s=crop(atlas,n%4*304,Math.floor(n/4)*304,304,304);
  const length=Math.hypot(c-a,d-b);
  for(let v=0;v<304;v++)for(let u=0;u<304;u++){
   const x=u/2-a,y=v/2-b,along=(x*(c-a)+y*(d-b))/length,across=(x*(d-b)-y*(c-a))/length;
   if(along< -2||along>length+2||Math.abs(across)>6)continue;
   const j=(v*304+u)*4,h=s.data[j+1];
   if(h<65||Math.abs(s.data[j]-s.data[j+2])>45)continue;
   const grain=Math.floor(across*1.5+Math.sin(along*.23))%3===0?14:0;
   s.data.set([Math.min(232,h*.84+28)-grain,h*.62+9-grain,h*.32+5],j);
  }
  const scaled=await require('sharp')(s.data,{raw:{width:304,height:304,channels:4}}).resize(152).raw().toBuffer();
  const frame=blank(160,160);
  put(frame,{w:152,h:152,data:scaled},4,0);
  add(frame,-2);
 }
}
(async()=>{
 for(let r=0;r<8;r++){
  const row=await read(path.join(__dirname,r+'.webp'));
  for(let c=0;c<4;c++){
   const i=r*4+c,left=Math.round(c*311.75),s=crop(row,left,0,Math.round((c+1)*311.75)-left,row.h);
   const [,top,,sole]=bounds(s),crown=top+(i>=28?[14,18,28,22][c]:15);
   const air=i>=16&&i<24?lift[i-16]:0;
   const {image}=rig(s,{w:160,h:160,x:80,y:148,crown,chin:crown+63,axis:axis[i],sole,dip:dips[i],lift:air,bodyWidth:.476,headWidth:.48});
   add(image,air);
  }
 }
 await drill();
 for(const n of [1,14,15,26,27,12,31,11])add(breathe(n,1));
 for(let row=0;row<2;row++){
  const src=await read(path.join(__dirname,(8+row)+'.webp'));
  for(let c=0;c<4;c++){
   const l=Math.round(c*443.5),cell=crop(src,l,0,Math.round((c+1)*443.5)-l,src.h);
   const [,t,,sole]=bounds(cell);
   const {image}=rig(cell,{w:160,h:160,x:80,y:148,crown:t+21,chin:t+109,sole,axis:row?[238,241,226,237][c]:240,bodyWidth:.34,headWidth:.345,dip:row&&c===2?2:0});
   add(image);
  }
 }
 await write(sheet,path.join(dist,'kyle-act/kyle.webp'),true);
})();
