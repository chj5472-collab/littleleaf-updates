'use strict';
const {read,write,blank,put,crop,rig,bounds}=require('../adult-npcs/rig.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const out=blank(1280,800),frames=[];
const axis=[158,478,789,1097,157,475,790,1098,157,480,797,1110,159,479,793,1106,
 164,477,790,1104,164,477,790,1104,142,454,783,1105,165,467,786,1090];
const grip={16:[148,189],17:[544,161],18:[859,126],19:[1174,89],20:[232,393],21:[558,404]};
const dips=[0,1,0,1,2,0,1,0];
const dist=path.join(__dirname,'../../dist/assets/story');
function add(f){
 const n=frames.length,[l,t,r,b]=bounds(f);
 assert(l>1&&t>1&&r<159&&b<=148&& (n===31||b===148),n+' '+[l,t,r,b]);
 put(out,f,n%8*160,Math.floor(n/8)*160);frames.push(f);
}
// Move the loose hem independently, preserving the inner boots and the face shadow.
function wind(src,amount,breath){
 const dst=blank(160,160);
 for(let y=0;y<159;y++)for(let x=0;x<160;x++){
  const k=Math.min(1,Math.max(0,(y-58)/76));
  const edge=Math.min(1,Math.max(0,(Math.abs(x-80)-17)/12));
  const sx=x-Math.round(amount*k*edge*Math.sin((y-45)/44));
  const sy=y+(breath&&y<80?1:0);
  if(sx<0||sx>=160)continue;
  const j=4*(160*sy+sx);
  dst.data.set(src.data.subarray(j,j+4),4*(160*y+x));
 }
 return dst;
}
(async()=>{
 for(let r=0;r<8;r++){
  const row=await read(path.join(__dirname,r+'.webp'));
  for(let c=0;c<4;c++){
   const i=r*4+c,left=Math.round(c*313.5);
   const src=crop(row,left,0,Math.round((c+1)*313.5)-left,row.h);
   const [,top,,sole]=bounds(src);
   const dip=i>=24?[17,19,21,4,3,3,5,18][i-24]:i>=8&&i<16?dips[i-8]:0;
   const {image,locate}=rig(src,{w:160,h:160,x:80,y:148,crown:top+10,chin:top+76,sole,axis:axis[i]-left,
    bodyWidth:.46,headWidth:.47,dip,blend:10});
   if(grip[i]){
    const [u,v]=grip[i];
    console.log(i,locate(u-left,v-Math.round((r%4)*313.5)).map(Math.round));
   }
   for(let k=3;k<image.data.length;k+=4)image.data[k]=image.data[k]>=100?255:0;
   add(image);
  }
 }
 for(const i of [0,2])for(const [a,b] of [[2,true],[4,true],[-2,false]])add(wind(frames[i],a,b));
 add(wind(frames[19],3,false));
 // Use the actual opening collectible at original resolution in the last cell.
 const leaf=crop(await read(path.join(dist,'ruined-village/ashes.webp')),70,196,96,62);
 put(out,leaf,1120,640);
 await write(out,path.join(dist,'black-cloak/black_cloak.webp'),true);
})()
