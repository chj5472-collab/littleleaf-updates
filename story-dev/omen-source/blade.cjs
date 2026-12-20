'use strict';
// Material atlas for the forked leaf. The last channel is a time of arrival,
// not a cross-fade: poison travels faster down ribs than across the lamina.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const {sin,cos,pow,min,max,abs,exp,sqrt,floor}=Math;
const sat=x=>min(1,max(0,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
function random(seed){
 return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
const rand=random(5823),noise=Float32Array.from({length:65536},()=>rand()-.5);
function fog(x,y){
 const u=floor(x),v=floor(y),a=smooth(x-u),b=smooth(y-v),i=(v&255)*256;
 const j=((v+1)&255)*256,k=u&255,l=(u+1)&255;
 return ((1-a)*noise[i+k]+a*noise[i+l])*(1-b)+((1-a)*noise[j+k]+a*noise[j+l])*b;
}
function material(){
 const w=1200,h=600,n=w*h,c=createCanvas(w,h),g=c.getContext('2d');
 g.scale(1.2,1.2);g.fillStyle=g.strokeStyle='#fff';g.lineJoin=g.lineCap='round';
 const line=(d,r,a=1)=>{g.lineWidth=r;g.globalAlpha=a;g.stroke(new Path2D(d));g.globalAlpha=1};
 const alpha=()=>{const d=g.getImageData(0,0,w,h).data;return Uint8Array.from({length:n},(_,i)=>d[4*i+3])};
 const clear=()=>g.clearRect(0,0,1000,500);
 const outline=new Path2D('M146 265 C148 211 173 178 208 146 Q200 165 202 177 Q254 99 326 83 L309 113 Q371 59 456 49 L438 71 Q480 48 563 44 Q633 43 687 22 Q682 31 660 48 C748 24 854 59 969 33 Q932 83 861 124 L885 118 Q821 174 750 203 L802 200 Q781 214 764 219 Q867 222 981 179 Q949 243 860 287 L889 286 Q833 331 735 346 L763 351 Q681 388 590 388 L615 403 Q537 422 451 407 L475 424 Q376 429 311 391 L328 412 Q257 387 223 353 L233 377 Q167 336 146 265 Z');
 const stem='M20 335 Q79 279 158 263';
 const rib='M128 273 C301 210 510 257 754 201';
 g.fill(outline);line(stem,15);
 const cover=alpha();
 clear();line(stem,4,.6);g.lineWidth=5;g.stroke(outline);const edge=alpha();
 // Construct tapering main and secondary veins in local texture coordinates.
 clear();
 const veins=[
  [188,256,212,201,261,152,319,91],[278,240,320,157,401,120,448,56],
  [389,236,462,159,554,122,671,35],[513,232,609,169,709,126,793,65],
  [626,220,724,186,817,146,892,95],[691,213,774,239,863,263,978,182],
  [180,259,218,288,246,346,317,402],[242,247,314,265,333,365,453,418],
  [344,237,435,245,462,365,601,401],[466,234,574,260,622,341,747,351],
  [575,226,688,237,750,308,871,288],[681,215,760,217,828,268,919,237]
 ];
 function point(a,t){
  const s=1-t;
  return [0,1].map(i=>a[i]*s*s*s+3*a[i+2]*s*s*t+3*a[i+4]*s*t*t+a[i+6]*t*t*t);
 }
 function branch(a,width,opacity){
  let [x,y]=point(a,0);
  for(let i=1;i<=24;i++){
   let [u,v]=point(a,i/24);g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
   g.lineWidth=width*(1.03-.85*i/24);g.globalAlpha=opacity;g.stroke();
   x=u;y=v;
  }
  g.globalAlpha=1;
 }
 for(let k=0;k<veins.length;k++){
  const v=veins[k],side=k>=6?1:-1;
  for(let j=1;j<=13;j++){
   const t=j/15,[x,y]=point(v,t),dir=j%2?1:-1;
   const len=(28+rand()*53)*(1-t*.46),dx=(.46+.56*dir)*len,dy=side*(.56-.60*dir)*len;
   const a=[x,y,x+dx*.14+9,y+dy*.1+side*4,x+dx*.64+6,y+dy*.73,x+dx,y+dy];
   branch(a,2.1,.48);
   for(let k=1;k<6;k++){
    const [xx,yy]=point(a,k/7),r=rand()*13+6;
    line('M'+xx+' '+yy+'l'+r+' '+(side*r*.8),.93,.26);
   }
  }
 }
 const tiny=alpha();clear();
 veins.forEach((a,i)=>branch(a,i===5?10:8,1));
 branch([128,273,301,210,510,257,754,201],13,1);
 branch([670,216,752,193,865,120,964,38],6,1);
 line(stem,7);
 const vein=alpha();
 // Separable blur of the silhouettes, for the rolled edge and sunken veins.
 const blur=(d,r)=>{
  const b=new Float32Array(n),out=new Float32Array(n);
  for(let y=0;y<h;y++){
   let sum=0;
   for(let x=-r;x<w;x++){
    if(x+r<w)sum+=d[y*w+x+r];
    if(x>r)sum-=d[y*w+x-r-1];
    if(x>=0)b[y*w+x]=sum/(2*r+1);
   }
  }
  for(let x=0;x<w;x++){
   let sum=0;
   for(let y=-r;y<h;y++){
    if(y+r<h)sum+=b[(y+r)*w+x];
    if(y>r)sum-=b[(y-r-1)*w+x];
    if(y>=0)out[y*w+x]=sum/(2*r+1);
   }
  }
  return out;
 };
 const rim=blur(cover,15),broad=blur(vein,24),thin=blur(vein,7),fine=blur(tiny,4);
 const day=new Uint8ClampedArray(4*n),night=new Uint8ClampedArray(4*n),arrival=new Float32Array(n);
 for(let i=0;i<n;i++){
  if(!cover[i])continue;
  const x=i%w/w,y=(floor(i/w)-h/2)/w;
  const spine=.022-.065*x+.009*sin(10*x),height=y-spine;
  const a=fog(x*9,y*11),b=fog(x*29,y*30),d=fog(x*86,y*91),e=fog(x*167,y*156);
  const speck=noise[i&65535];
  const v=vein[i]/255,v2=thin[i]/255,f=fine[i]/255,f2=tiny[i]/255;
  const line=v+.42*f2,fold=smooth((.009-height)/.02);
  const bevel=min(1,2.1*(1-rim[i]/255)),border=edge[i]/255;
  const shine=exp(-((x-.60)**2/.044+(y+.103)**2/.006));
  const grooves=(broad[i+8]||0)-(broad[i-8]||0);
  const light=.12+.3*fold+.19*x+.12*cos(13*x+height*22)+.38*shine
    +.32*a+.21*b+.15*d+.074*e+.045*speck+.42*bevel-.84*v2-.32*f+.004*grooves;
  const m=i*4;
  const glitter=pow(sat((d+.3*e+.18*b-.29)*4),2)*54;
  day[m]=22+126*light+49*x+116*line+glitter+67*border;
  day[m+1]=91+119*light+25*x+87*line+glitter+58*border;
  day[m+2]=41+10*light-18*fold+18*b+9*d+37*line+glitter+46*border;
  if(x<.15&&height>0){
   day[m]=97+x*260+v*70+50*b;day[m+1]=76+x*350+83*v+53*b;day[m+2]=19+20*v;
  }
  // The corrupted leaf still reflects sky on the raised side of each rib.
  const gl=sat(.50*light+.13*shine+.04*b+.06*e-.10);
  const lilac=border*.74+v*.36+v2*.18+f2*.19;
  night[m]=5+gl*44+130*lilac+bevel*18;
  night[m+1]=5+gl*41+81*lilac+bevel*13;
  night[m+2]=14+gl*72+172*lilac+bevel*28;
  night[m+3]=day[m+3]=cover[i];
  const branches=.12*v+.22*sqrt(v2)+.10*f2+.13*f+.12*broad[i]/255;
  const spread=.06+.61*x+.24*abs(height)/.237+.095*a+.096*b+.071*d+.028*e+.012*speck
    +.053*sin(x*18+height*24)+.015*cos(height*100+x*58)-branches*smooth((x-.10)*4)-.13*exp(-abs(height)*36);
  arrival[i]=max(.05+.31*x+.22*abs(height),spread-.23*(1-smooth((x-.14)*8)));
 }
 return {day,night,arrival,w,h};
}
module.exports={material,random,sat,smooth};
