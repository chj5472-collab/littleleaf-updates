'use strict';
// node art-source/story/burning-village/pack.cjs  (sharp 0.35)
// Authoring only. Bake the turbulence and smoke shading outside the game loop.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const output=path.resolve(__dirname,'../../../story-dev/dist/assets/story/burning-village');
const {floor,round,max,min,sin,cos,PI,abs,exp}=Math;
const tau=2*PI,clamp=n=>min(1,max(0,n)),mix=(a,b,t)=>a+t*(b-a);
const ease=t=>t*t*(3-2*t),wrap=(n,m)=>(n%m+m)%m;
let seed=271828;
function rand(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return seed/4294967296;
}
function noiseField(){
 const data=Float32Array.from({length:128*128},()=>rand()*2-1);
 return (x,y,repeat=128)=>{
  const i=floor(x),j=floor(y),s=ease(x-i),t=ease(y-j);
  const a=wrap(j,repeat)*128,b=wrap(j+1,repeat)*128,l=i&127,r=(i+1)&127;
  return mix(mix(data[a+l],data[a+r],s),mix(data[b+l],data[b+r],s),t);
 };
}
const n=noiseField();
const w=640,h=1320,data=Buffer.alloc(w*h*4);
function pixel(x,y,r,g,b,a){
 const p=(y*w+x)*4;
 data[p]=r;data[p+1]=g;data[p+2]=b;data[p+3]=a;
}
// Noise ascends at three frequencies. The interval has an integer number
// of periods on each octave, so frame 47 can flow directly into frame 0.
const fuel=[[157,29,22,58],[214,43,13,143],[239,49,8,228],[253,82,7,251],
 [255,109,8,255],[255,154,17,255],[255,195,28,255],[255,225,69,255],
 [255,240,124,255],[255,250,184,255]];
function fire(k,broad){
 const step=k/48,ox=(k%8)*80,oy=floor(k/8)*96+576*broad;
 for(let j=1;j<95;j++)for(let i=1;i<79;i++){
  const x=(i-39.5)/40,y=(90-j)/88;
  const lift=y*4.7-step*8;
  const gust=n(9+2*x+18*broad,lift*.5,4);
  const dx=x-.22*y-.19*y*sin(step*tau*2+4*x-5*y)-.24*gust*(.32+y);
  const roll=n(24+dx*5.6+31*broad,lift+.5*gust,8);
  const curl=n(45+dx*10.6+roll*.9+23*broad,lift*1.6-step*3.2,16);
  const fine=n(7+dx*17+2*curl,lift*3.5-step*4,32);
  const bottom=clamp((94-j)/14+.21*fine+.18*curl);
  const r=abs(dx)/(.60+.16*broad);
  const core=1.025-(1.17+.20*broad)*y-r**1.5*(.92+.84*y);
  const hot=core+(.34*roll+.28*curl+.11*fine+.12*gust)*(.78+y*.33);
  const alpha=clamp((1-abs(x))/.19)*clamp(j/20)*bottom;
  if(hot<.12||alpha===0)continue;
  const [red,green,blue,opacity]=fuel[min(9,floor((hot-.12)*10.1))];
  pixel(ox+i,oy+j,red,green,blue,round(alpha*opacity));
 }
}
function smoke(k){
 // Soft, irregular soot lobes with warm light underneath and cool rims.
 const balls=[[0,0,.62]];
 for(let j=0;j<9;j++){
  const a=tau*(j+rand()*.65)/9;
  balls.push([cos(a)*.52,sin(a)*.47,.24+rand()*.18]);
 }
 for(let j=0;j<80;j++)for(let i=0;i<80;i++){
  const x=(i-40)/40,y=(j-40)/40;
  const curl=n(7*k+4*x,y*4),d=n(19+12*x+curl,5*k+y*12);
  let thick=0;
  for(const [u,v,r] of balls)thick=max(thick,1-((x-u)**2+(y-v)**2)/(r*r));
  const body=clamp(thick+.38*curl+.15*d);
  const opacity=clamp((.99-x*x-y*y)*3.1)*body;
  if(opacity<.04)continue;
  const shade=round(clamp(.34+y*.53+.19*curl+.1*d-.22*body)*7)/7;
  pixel(80*k+i,1152+j,round(22+133*shade),round(16+40*shade),round(36+19*shade),round(226*opacity));
 }
}
async function pack(){
 fs.mkdirSync(output,{recursive:true});
 // Same horizontal registration as SunleafVillage.prepare. Center road
 // y=567 maps to ground y=574. Keep the original soil texture at the base.
 const sections=[];
 for(const [x,width,left,dest] of [[0,780,0,660],[780,490,660,490],[1270,845,1150,900]]){
  const input=await sharp(path.join(__dirname,'fire.png')).extract({left:x,top:0,width,height:713})
   .resize(dest,713,{fit:'fill'}).extend({top:7,extendWith:'copy'}).png().toBuffer();
  sections.push({input,left,top:0});
 }
 await sharp({create:{width:2050,height:720,channels:3,background:'#301324'}})
  .composite(sections).webp({quality:94,smartSubsample:true,effort:6}).toFile(path.join(output,'street.webp'));
 for(let k=0;k<48;k++){fire(k,0);fire(k,1)}
 for(let i=0;i<8;i++)smoke(i);
 const parts=[];
 for(const [x,y,width,height,left,top,dw,dh] of [
  [26,246,586,244,2,1235,176,74],[644,214,585,292,182,1235,160,80],
  [10,875,606,139,346,1235,184,42],[754,844,370,211,534,1235,104,59]
 ]){
  const input=await sharp(path.join(__dirname,'eaves.png')).extract({left:x,top:y,width,height})
   .resize(dw,dh,{fit:'fill'}).png().toBuffer();
  parts.push({input,left,top});
 }
 await sharp(data,{raw:{width:w,height:h,channels:4}}).composite(parts)
  .webp({lossless:true,effort:6}).toFile(path.join(output,'combustion.webp'));
}
pack().catch(err=>{console.error(err);process.exitCode=1});
