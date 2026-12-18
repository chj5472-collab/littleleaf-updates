'use strict';
// From the repository root: node art-source/story/ruined-village/pack.cjs
// Uses sharp 0.35.6. Run only when the PNGs or atlas recipe change.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const output=path.resolve(__dirname,'../../../story-dev/dist/assets/story/ruined-village');
const {floor,round,min,max,exp}=Math;
const mix=(a,b,u)=>a+(b-a)*u,ease=u=>u*u*(3-2*u),clamp=u=>min(1,max(0,u));
const W=512,H=288,atlas=Buffer.alloc(W*H*4);
const pixel=(x,y,r,g,b,a)=>{
 const i=(x+y*W)*4;
 atlas[i]=r;atlas[i+1]=g;atlas[i+2]=b;atlas[i+3]=round(clamp(a)*255);
};
let seed=19271;
const values=Float32Array.from({length:128*128},()=>{
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return seed/2147483648-1;
});
const at=(i,j)=>values[(i&127)+128*(j&127)];
function noise(x,y){
 const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j);
 return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v);
}
function weather(){
 // Four smoke tufts, two long low banks of ash, one amber and one violet halo.
 for(let k=0;k<6;k++){
  const bank=k>3,w=bank?256:128,h=bank?64:128,ox=bank?(k-4)*256:128*k,oy=bank?128:0;
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const x=2*i/w-1,y=2*j/h-1,a=i/23+13*k,b=j/28+9*k;
   const bend=noise(a,b),curl=noise(2*a+bend*2,2*b+bend),detail=noise(6*a+curl,5*b+bend);
   const body=clamp((1-x*x-y*y)*2.6);
   const d=clamp(.69-x*x-.73*y*y+.47*bend+.32*curl+.13*detail);
   const shade=round(clamp(.65+.33*bend+.21*curl-.35*y)*7)/7;
   if(bank)pixel(ox+i,oy+j,192,197,231,body*d*.87);
   else pixel(ox+i,oy+j,41+93*shade,39+95*shade,61+104*shade,body*d);
  }
 }
 for(let y=0;y<88;y++)for(let x=0;x<88;x++){
  const r=((x-44)**2+(y-44)**2)/1936;
  const light=max(0,1-r)**2*exp(-3*r);
  pixel(176+x,196+y,255,86+104*light,31,light);
  pixel(268+x,196+y,168+80*light,93+130*light,255,light);
 }
 // Irregular coal beds. Layers pulse separately over the hearth and timbers.
 for(let k=0;k<2;k++)for(let x=0;x<72;x++)for(let y=0;y<24;y++){
  const r=((x-36)/36)**2+((y-12)/12)**2;
  const c=noise(x*.34+40*k,y*.41)+noise(x/6,y/8+k)*.44-.64*r;
  if(r<.96&&c>.16)pixel(364+x,198+y+30*k,255,55+166*clamp(c),16+68*clamp(c),clamp(c*2.1));
 }
}
async function pack(){
 fs.mkdirSync(output,{recursive:true});
 const {data,info}=await sharp(path.join(__dirname,'after.png')).removeAlpha().raw().toBuffer({resolveWithObject:true});
 if(info.width!==2115||info.height!==743)throw Error('Check street anchors before packing');
 // Isolate the brass bakery sign against the blue mist, keeping both anchors.
 const index=(x,y)=>(x+info.width*y)*3;
 for(let y=398;y<453;y++)for(let x=504;x<564;x++){
  const i=index(x,y),a=index(y<414?510:503,y),b=index(565,y);
  if(x<507||(y<405&&x<523)||(y<411&&x<511))continue;
  if(y<400&&x>548)continue;
  const alpha=clamp((69-(data[i+2]-data[i]))/30);
  if(alpha<.02)continue;
  pixel(x-504,196+y-398,data[i],data[i+1],data[i+2],alpha);
  for(let j=0;j<3;j++)data[i+j]=round(mix(data[a+j],data[b+j],(x-503)/62));
 }
 // The same landmarks and street baseline as the other two Sunleaf scenes.
 const bands=[];
 for(const [x,width,left,w] of [[0,780,0,660],[780,490,660,490],[1270,845,1150,900]]){
  const input=await sharp(data,{raw:info}).extract({left:x,top:0,width,height:713})
   .resize(w,713,{fit:'fill'}).extend({top:7,extendWith:'copy'}).png().toBuffer();
  bands.push({input,left,top:0});
 }
 await sharp({create:{width:2050,height:720,channels:3,background:'#353047'}}).composite(bands)
  .webp({quality:94,smartSubsample:true,effort:6}).toFile(path.join(output,'dawn.webp'));
 weather();
 const input=await sharp(path.join(__dirname,'forked-leaf.png')).resize(96,62,{fit:'fill'}).png().toBuffer();
 await sharp(atlas,{raw:{width:W,height:H,channels:4}}).composite([{input,left:70,top:196}])
  .webp({lossless:true,effort:6}).toFile(path.join(output,'ashes.webp'));
}
pack().catch(e=>{console.error(e);process.exitCode=1});
