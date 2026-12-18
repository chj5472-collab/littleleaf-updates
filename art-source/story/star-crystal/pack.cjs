'use strict';
// From this directory run node pack.cjs with sharp 0.35.6. Keep every
// source PNG intact. Sizes below are per-cell, in runtime texture pixels.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/star-crystal');
const input=name=>sharp(path.join(__dirname,name+'.png'));
const sheet=(width,height)=>sharp({create:{width,height,channels:4,background:'#00000000'}});
async function crop(name,left,top,width,height,w,h,x,y){
 const data=await input(name).extract({left,top,width,height}).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer();
 for(let j=3;j<data.length;j+=4){
  if(data[j]<42)data[j]=0;
  if(data[j]>229)data[j]=255;
 }
 return {left:x,top:y,input:await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer()};
}
async function pack(){
 fs.mkdirSync(out,{recursive:true});
 // Backdrop pans 520 px. Only the trail and exposed roots pan the full 670.
 const far=await input('grove').extract({left:0,top:0,width:2061,height:546})
  .resize(1800,550,{fit:'fill'}).extend({right:150,extendWith:'copy'}).png().toBuffer();
 const path=await input('grove').extract({left:0,top:546,width:2061,height:217})
  .resize(1950,170,{fit:'fill'}).png().toBuffer();
 await sheet(1950,720).composite([{input:far,top:0,left:0},{input:path,top:550,left:0}])
  .removeAlpha().webp({quality:93,smartSubsample:true}).toFile(out+'/lake.webp');
 const ledges=[];
 for(const [i,lip] of [128,437,741].entries()){
  // Align the first bright band inside the upper bevel with the floor.
  ledges.push(await crop('shelves',51,lip-6,1430,224,320,56,0,i*64+2));
 }
 // Three free shards from the breakup cel supply the glints and landings.
 for(const [i,[x,y,w,h]] of [[741,998,87,104],[679,1063,60,60],[819,1041,67,87]].entries()){
  const size=Math.round(36*w/h);
  ledges.push(await crop('dew',x,y,w,h,size,36,i*48+Math.floor((48-size)/2),198));
 }
 await sheet(320,240).composite(ledges).webp({lossless:true,effort:6}).toFile(out+'/quartz.webp');
 // Original art bounds, excluding everything in adjacent cells. Transparent
 // margins and the same (64,114) foot keep squash and stretch grounded.
 const boxes=[
  [53,47,240,240],[366,34,226,253],[662,63,246,224],[976,54,240,233],
  [41,418,259,183],[391,340,181,246],[695,332,210,225],[963,402,269,199],
  [44,676,232,217],[332,678,285,212],[675,659,242,217],[988,669,233,221],
  [42,1005,250,196],[355,989,235,208],[687,1004,189,157],[1000,1014,184,154]
 ];
 const poses=[];
 for(const [k,[x,y,w,h]] of boxes.entries()){
  const width=Math.round((w+12)*.288),height=Math.round((h+12)*.288);
  poses.push(await crop('dew',x-6,y-6,w+12,h+12,width,height,128*(k%4)+64-Math.floor(width/2),
   128*Math.floor(k/4)+116-height));
 }
 await sheet(512,512).composite(poses).webp({lossless:true,effort:6}).toFile(out+'/stardrop.webp');
}
pack().catch(e=>{console.error(e);process.exitCode=1});
