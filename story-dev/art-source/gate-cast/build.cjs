'use strict';
const {read,write,crop,put,blank,rig,bounds}=require('../adult-npcs/rig.cjs');
const ids=require('./ids.json'),path=require('node:path'),assert=require('node:assert/strict');
const w=128,h=152,y=144,x=64;
const clamp=(k,a=0,b=1)=>Math.max(a,Math.min(b,k));
// Measured source landmarks. X values use sheet coordinates. Rows correspond to ids.json.
// crown Y, chin Y, front and side axes, stride axes, front eyes X X Y, profile eye X Y, hip height
const anchors=[
 [21,101,160,468,782,1093,154,179,64,492,61,46],
 [342,411,158,467,775,1093,146,172,382,493,381,47],
 [651,723,161,465,777,1091,152,175,697,489,695,45],
 [962,1041,164,469,778,1090,153,178,1013,491,1008,23],
 [41,119,168,475,783,1096,157,182,90,496,90,19],
 [344,422,161,465,777,1092,148,176,397,485,396,35],
 [650,724,165,460,776,1090,158,182,697,484,697,20],
 [966,1039,163,467,774,1090,154,180,1011,482,1009,16],
 [43,109,165,473,792,1103,156,181,90,493,89,41],
 [342,412,158,457,773,1087,147,172,383,481,381,45],
 [656,726,158,457,773,1087,147,172,697,481,694,45],
 [969,1040,150,457,773,1086,144,168,1013,474,1013,38],
 [32,99,163,475,789,1100,155,180,71,498,70,42],
 [341,406,163,475,789,1102,154,179,378,497,378,42],
 [652,719,164,476,788,1100,155,180,692,494,691,22],
 [969,1043,162,468,785,1099,155,180,999,487,998,40]
];
const pixel=(a,u,v)=>4*(v*a.w+u);
function copy(dst,u,v,src,a,b,shade=1){
 if(a<0||a>=src.w||b<0||b>=src.h)return;
 const i=pixel(src,a,b),j=pixel(dst,u,v);
 if(src.data[i+3]<80)return;
 for(let k=0;k<3;k++)dst.data[j+k]=Math.round(src.data[i+k]*shade);
 dst.data[j+3]=255;
}
function blink(src,eyes,id){
 const out=crop(src,0,0,w,h);
 for(const [u,v] of eyes){
  const ex=Math.round(u-.5),ey=Math.round(v-.5);
  const radius=id===2?1:2;
  for(let a=-radius;a<=radius;a++){
   for(let b=-2;b<=2;b++){
    const j=pixel(out,ex+a,ey+b);
    if(!out.data[j+3])continue;
    const lid=b===(Math.abs(a)===2?0:1);
    out.data.set(lid?[65,34,26]:b===-2?[219,146,100]:[247,186,130],j);
   }
  }
 }
 return out;
}
function breathe(src){
 const out=blank(w,h);
 for(let v=0;v<h;v++)for(let u=0;u<w;u++)copy(out,u,v,src,u,v+(v<86?1:0));
 return out;
}
// Replant the supporting sole and lift the passing boot independently.
// Use each stride drawing for half the loop and shade the far leg.
function step(src,id,n,side){
 const out=blank(w,h),phase=n%4,near=n<4,hip=y-anchors[id][11];
 const raised=phase===2?7:phase?4:0,amount=[1,.67,.28,.66][phase];
 // Standing torso is the passing pose. On the return swing the
 // free elbow travels behind the waist rather than repeating the forward swing.
 const free=id<3, reverse=free&&n>=3&&n<=5;
 // At mid-stance the weight goes over one foot. Show the lifted heel
 // behind the resting shin, not two outstretched legs sliding together.
 if(phase===2){
  const base=crop(side,0,0,w,h);
  for(let v=y-17;v<y-5;v++)for(let u=34;u<70;u++){
   if(!base.data[pixel(base,u,v)+3]&&u<62)
    copy(base,u,v,side,u+Math.round(8+(v-y+17)*.48),v+5,near?.68:.88);
  }
  return base;
 }
 const split=x+(id===8?6:0);
 for(let v=0;v<h;v++)for(let u=0;u<w;u++){
  const back=u<split,passing=phase<3?back:!back;
  const k=clamp((v-hip)/(y-hip));
  const shift=(1-amount)*k*(back?-1:1)*(id===10?14:18);
  const lift=passing?raised:0;
  let a=u+Math.round(shift*clamp(Math.abs(u-split)/9)),b=v+Math.round(lift*k*clamp(Math.abs(u-split)/9));
  if(v<hip)b=v;
  // Keep a planted crook and cane visually connected to the hand.
  if((id===15||id===6)&&u>split&&v<hip+5){a=u;b=v}
  if(free&&reverse&&v<hip+17){
   const sway=reverse?[.55,1,.55][n-3]:0;
   const shift=Math.round(11*sway*clamp((v-61)/30)*clamp((79-u)/20));
   const end=[110,113,117][id];
   if((v>=hip+6&&u>39) || (v>=hip+2&&u>44&&u<78))copy(out,u,v,src,a,b);
   if(v<end)copy(out,u,v,side,u+shift,v-2+(phase===2?2:0));
   continue;
  }
  copy(out,u,v,src,a,b,(near===back&&k>.2)?1-.24*clamp(k*2):1);
 }
 // Align the planted boot to the ground without shifting the head.
 const gap=y-bounds(out)[3];
 if(gap>0){
  const row=w*4;
  for(let v=y-1;v>=y-15;v--){
   const from=v-Math.round(gap*(v-y+15)/14);
   out.data.copy(out.data,v*row,from*row,(from+1)*row);
  }
 }
 return out;
}
(async()=>{
 const review=blank(8*w,16*h);
 for(const [id,name] of ids.entries()){
  const sheet=await read(path.join(__dirname,id+'.webp'));
  let [cr,ch,...cols]=anchors[id],top=Math.round(313.5*(id%4));
  let frames=[];
  for(let c=0;c<4;c++){
   const l=Math.round(313.5*c),src=crop(sheet,l,0,Math.round(313.5*(c+1))-l,sheet.h);
   const sole=bounds(src)[3],axis=cols[c]-l;
   const kid=id===4||id===5;
   const lift=c>=2?Math.max(-5,Math.min(6,bounds(src)[1]-bounds(crop(sheet,314,0,313,sheet.h))[1])):0;
   const crown=cr-top+lift,chin=ch-top+lift;
   const body=kid?(id===4?55:60):89;
   const {image,locate}=rig(src,{crown,chin,sole,axis,x,y,w,h,dip:89-body+(c>=2?2:0),
    bodyWidth:Math.min(.46,body/(sole-chin)),headWidth:kid?.39:Math.min(.445,31/(chin-crown)*1.04)});
   for(let j=3;j<image.data.length;j+=4)image.data[j]=image.data[j]<105?0:255;
   if(c<2){
    const eyes=c?[locate(cols[7]-l,cols[8]-top)]:[cols[4],cols[5]].map(e=>locate(e,cols[6]-top));
    frames.push(image,breathe(image),blink(image,eyes,id));
   }else{
    // The sling holds the injured arm. Suppress the stray far glove.
    if(id===10&&c===2)for(let v=62;v<94;v++)for(let u=83;u<w;u++)image.data[pixel(image,u,v)+3]=0;
    for(let n=0;n<4;n++)frames.push(step(image,id,(c-2)*4+n,frames[3]));
   }
  }
  const atlas=blank(7*w,2*h);
  frames.forEach((f,i)=>{
   const [a,b,r,d]=bounds(f);
   assert(a>0&&b>0&&r<w&&d===y,name+" frame "+i);
   put(atlas,f,i%7*w,Math.floor(i/7)*h);
  });
  [0,2,3,5,6,7,8,10].forEach((f,i)=>put(review,frames[f],i*w,id*h));
  await write(atlas,path.join(__dirname,'../../dist/assets/story/gate-cast',name+'.webp'),true);
 }
 if(process.argv[2])await write(review,process.argv[2]);
})()
