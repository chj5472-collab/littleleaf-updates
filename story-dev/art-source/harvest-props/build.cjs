'use strict';
const {read,write,blank,crop,put,bounds,rig}=require('../adult-npcs/rig.cjs');
const sharp=require('sharp'),path=require('path');
const root=path.resolve(__dirname,'../../dist/assets/story');
(async()=>{
 const out=blank(128*5,144*4);
 for(let k=0;k<2;k++){
  const src=await read(path.join(__dirname,k?'props.webp':'cast.webp'));
  const a=src.data;
  for(let p=0;p<a.length;p+=4){
   const cyan=Math.min(a[p+1],a[p+2])-a[p];
   if(cyan>80)a.fill(0,p,p+4);
   else if(cyan>4){a[p+1]-=cyan;a[p+2]-=cyan}
  }
  const rows=k?[0,416,830,src.h]:[0,402,798,src.h];
  for(let i=0;i<9;i++){
   const j=i%3,r=Math.floor(i/3),x=Math.floor(src.w*j/3);
   const tile=crop(src,x,rows[r],Math.floor(src.w/3),rows[r+1]-rows[r]);
   const [l,t,u,b]=bounds(tile),s=crop(tile,l,t,u-l,b-t);
   let image;
   if(!k){
    const crown=[10,41,0,8,15,8,30,6,10][i],chin=[109,137,104,102,116,110,109,93,95][i];
    const dip=[34,29,39,31,60,0,0,30,0][i];
    const width=[.266,.28,.272,.27,.228,.295,.30,.275,.30][i];
    image=rig(s,{w:128,h:144,x:64,y:136,crown,chin,sole:s.h,bodyWidth:width,headWidth:width,dip}).image;
   }else{
    const w=[41,62,30,46,46,69,75,96,37][i],h=Math.round(i===7?23:w*s.h/s.w);
    const data=await sharp(s.data,{raw:{width:s.w,height:s.h,channels:4}}).resize(w,h,{fit:'fill'}).raw().toBuffer();
    image=blank(128,144);put(image,{w,h,data},64-Math.floor(w/2),136-h);
   }
   const n=k*9+i;
   console.log(n,s.w,s.h,bounds(image));put(out,image,n%5*128,Math.floor(n/5)*144);
  }
 }
 put(out,crop(await read(root+'/ruined-village/ashes.webp'),70,196,96,62),400,506);
 await write(out,root+'/harvest-props/scene.webp',true);
})();
