'use strict';
const {createCanvas,ImageData}=require('@napi-rs/canvas');
const {material,sat,smooth}=require('./blade.cjs');
const {sin,cos,min,max,abs,exp,floor,ceil}=Math;

// Software rasterizer for a corrugated and twisting leaf. Pitched, rolled,
// and yawed vertices share one depth buffer even when a tip folds over.
function mesh(){
 const {day,night,w,h,arrival}=material();
 const nx=56,ny=26;
 return function project({width,heading,roll,pitch,flex,ink,time}){
  const ss=width<260?3:1.5;
  const size=ceil(width*ss*1.35/2)*2,half=size/2;
  const verts=[],zbuf=new Float32Array(size*size).fill(-10);
  const pixels=new Uint8ClampedArray(4*size*size);
  const c1=cos(heading),s1=sin(heading),c2=cos(pitch),s2=sin(pitch);
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,x=u-.50,y=.5*v-.25;
   const twist=roll+x*flex*.87,upright=cos(twist),tilt=sin(twist);
   const curl=.031*cos(x*7)+.22*abs(y)+.008*cos(y*28+u*15)
     +.012*sin(u*21)*y+.065*flex*sin(5*x+.4);
   const b=upright*y-tilt*curl,c=tilt*y+upright*curl;
   const a=c2*x-s2*c,z=s2*x+c2*c;
   const k=width*ss*2.65/(2.65-z);
   verts.push([half+k*(c1*a-s1*b),half+k*(s1*a+c1*b),z,u*w,v*h]);
  }
  const gleam=1+.09*cos(roll*2)-.06*abs(flex);
  const pulse=.55*exp(-(((time-9.18)*3.3)**2));
  function tri(a,b,c){
   const dx=b[0]-a[0],dy=b[1]-a[1],sx=c[0]-a[0],sy=c[1]-a[1],det=dx*sy-dy*sx;
   if(abs(det)<1e-6)return;
   const l=max(0,ceil(min(a[0],b[0],c[0]))),r=min(size-1,floor(max(a[0],b[0],c[0])));
   const top=max(0,ceil(min(a[1],b[1],c[1]))),bottom=min(size-1,floor(max(a[1],b[1],c[1])));
   const face=det<0?.78:1,light=face*gleam;
   for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++){
    const px=x-a[0],py=y-a[1],j=(sy*px-sx*py)/det,k=(dx*py-dy*px)/det;
    if(j<-.0001||k<-.0001||j+k>1.0001)continue;
    const i=1-j-k,depth=a[2]*i+b[2]*j+c[2]*k,p=y*size+x;
    if(depth<zbuf[p])continue;
    const u=floor(a[3]*i+b[3]*j+c[3]*k),v=floor(a[4]*i+b[4]*j+c[4]*k);
    const tex=u+v*w,q=4*tex;
    if(!day[q+3])continue;
    zbuf[p]=depth;
    const e=ink-arrival[tex],dark=smooth((e+.06)*9),edge=max(0,1-abs(e-.023)*12);
    const a1=(1-dark)*light,a2=dark*(1+pulse),bloom=edge*edge;
    const off=p*4;
    pixels[off]=day[q]*a1+night[q]*a2+82*bloom;
    pixels[off+1]=day[q+1]*a1+night[q+1]*a2+16*bloom;
    pixels[off+2]=day[q+2]*a1+night[q+2]*a2+146*bloom;
    pixels[off+3]=day[q+3];
   }
  }
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const i=y*(nx+1)+x,a=verts[i],b=verts[i+1],c=verts[i+nx+1],d=verts[i+nx+2];
   tri(a,b,d);tri(a,d,c)
  }
  const canvas=createCanvas(size,size);
  canvas.getContext('2d').putImageData(new ImageData(pixels,size,size),0,0);
  return {canvas,size:size/ss}
 }
}
module.exports=mesh;
