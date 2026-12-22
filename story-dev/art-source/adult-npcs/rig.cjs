'use strict';
// Offline sprite rig. Coordinates run down the source frame. Crown excludes props.
// All lengths in the output are world px, before scene, camera or device scaling.
const path=require('node:path'),fs=require('node:fs');
const ADULT=Object.freeze({height:120,head:31}),PLAYER=Object.freeze({height:105,head:33});
const read=async file=>{
 const {data,info}=await require('sharp')(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 return {w:info.width,h:info.height,data};
};
const blank=(w,h)=>({w,h,data:Buffer.alloc(w*h*4)});
const crop=(src,x,y,w,h)=>{
 if(x<0||y<0||x+w>src.w||y+h>src.h)throw Error('Frame outside sheet');
 const dst=blank(w,h);
 for(let j=0;j<h;j++)src.data.copy(dst.data,4*j*w,4*((j+y)*src.w+x),4*((j+y)*src.w+x+w));
 return dst;
};
const put=(dst,src,x,y)=>{
 if(x<0||y<0||src.w+x>dst.w||src.h+y>dst.h)throw Error('Tile overflow');
 for(let j=0;j<src.h;j++)src.data.copy(dst.data,4*((j+y)*dst.w+x),4*j*src.w,4*(j+1)*src.w);
};
async function write(src,file,lossless=false){
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const img=require('sharp')(src.data,{raw:{width:src.w,height:src.h,channels:4}});
 if(file.endsWith('.png'))return img.png().toFile(file);
 return img.webp(lossless?{lossless:true,effort:4}:{quality:94,alphaQuality:100,smartSubsample:true,effort:5}).toFile(file);
}
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
function bounds(src,threshold=100){
 let l=src.w,t=src.h,r=0,b=0;
 for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++)if(src.data[(y*src.w+x)*4+3]>=threshold){
  l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);
 }
 return [l,t,r,b];
}
// Two linked segments. Keep the skull round and smoothly join the jaw to the
// collar. Props on an outstretched hand can stay on the body's horizontal scale.
function rig(src,config){
 const {crown,chin,sole,axis=src.w/2,pivot=axis,unit=1,w,h,x=w/2,y=h,
  dip=0,lift=0,spread=1,limit,headWidth,bodyWidth,blend=12,sourceX=0}=config;
 if(!(crown<chin&&chin<sole&&unit>0&&dip<ADULT.height-ADULT.head))throw Error('Invalid head anchors');
 const hs=ADULT.head/(chin-crown);
 const bs=(ADULT.height-ADULT.head-dip)/(sole-chin);
 const sy=y-unit*lift,cy=sy-unit*(ADULT.height-ADULT.head-dip);
 const ws=bodyWidth??Math.min(bs,(ADULT.height-dip)/(sole-crown)*1.08)*spread;
 const hw=headWidth??hs;
 const line=v=>v<=chin?cy+unit*hs*(v-chin):sy+unit*bs*(v-sole);
 const sx=v=>ws+(hw-ws)*(1-ease((line(v)-cy)/unit/blend));
 const locate=(u,v)=>[x+((pivot-axis)*ws+(u-pivot)*sx(v))*unit,line(v)];
 const dst=blank(w,h),buf=dst.data,raw=src.data;
 const aa=unit>=1.8?1:2;
 for(let j=0;j<h;j++)for(let k=0;k<aa;k++){
  const yy=j+(k+.5)/aa,srcY=(yy<cy?chin+(yy-cy)/unit/hs:sole+(yy-sy)/unit/bs)-.5;
  if(srcY<=-1||srcY>=src.h)continue;
  const v=Math.floor(srcY),dy=srcY-v,scale=sx(srcY+.5);
  for(let i=0;i<w;i++){
   const target=(j*w+i)*4;
   for(let a=0;a<aa;a++){
    const z=(i+(a+.5)/aa-x)/unit-(pivot-axis)*ws;
    let q=z/scale;
    if(limit&&Math.abs(z)>limit[0]){
     const t=ease((Math.abs(z)-limit[0])/(limit[1]-limit[0]));
     q+=(z/ws-q)*t;
    }
    const u=q+pivot+sourceX-.5;if(u<=-1||u>=src.w)continue;
    const left=Math.floor(u),dx=u-left;
    let r=0,g=0,b=0,alpha=0;
    for(let ty=0;ty<2;ty++)for(let tx=0;tx<2;tx++){
     if(v+ty<0||v+ty>=src.h||left+tx<0||left+tx>=src.w)continue;
     const ptr=((v+ty)*src.w+left+tx)*4;
     const weight=(tx?dx:1-dx)*(ty?dy:1-dy)*raw[ptr+3]/(aa*aa);
     alpha+=weight;r+=raw[ptr]*weight;g+=raw[ptr+1]*weight;b+=raw[ptr+2]*weight;
    }
    if(alpha<.5)continue;
    const old=buf[target+3],total=old+alpha;
    buf[target]=Math.round((r+buf[target]*old)/total);
    buf[target+1]=Math.round((g+buf[target+1]*old)/total);
    buf[target+2]=Math.round((b+buf[target+2]*old)/total);
    buf[target+3]=Math.min(255,Math.round(total));
   }
  }
 }
 return {image:dst,locate,ws,hs,bs,cy,sy};
}
module.exports={ADULT,PLAYER,read,blank,write,crop,put,bounds,rig};
