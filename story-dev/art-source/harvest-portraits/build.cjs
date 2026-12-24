'use strict';
// Run with Node and sharp. Sources stay outside dist. The in-game loader only needs the current sheet.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const {inspectPortrait}=require('../../check-portrait.cjs');
const out=path.join(__dirname,'../../dist/dialogue/harvest'),size=512;

async function build(sheet,span){
 const src=path.join(__dirname,sheet+'.png');
 const {width,height}=await sharp(src).metadata();
 if(width!==height||width%span)throw Error(sheet+' invalid cells');
 const w=width/span,side=size*span,layers=[];
 for(let i=0;i<span*span;i++){
  const col=i%span,row=Math.floor(i/span);
  const rgba=await sharp(src).extract({left:col*w,top:row*w,width:w,height:w}).ensureAlpha().raw().toBuffer();
  let x0=w,y0=w,x1=-1,y1=-1;
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   if(rgba[4*(y*w+x)+3]<12)continue;
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  if(x0<=0||x1>=w-1||y0<=0||y1<0)throw Error(sheet+' invalid silhouette '+i);
  const {data,info}=await sharp(rgba,{raw:{width:w,height:w,channels:4}})
   .extract({left:x0-1,top:y0-1,width:x1-x0+3,height:Math.min(w,y1+2)-y0+1})
   .resize(468,489,{fit:'inside'}).png().toBuffer({resolveWithObject:true});
  layers.push({input:data,left:col*size+Math.floor((size-info.width)/2),top:(row+1)*size-info.height});
 }
 const bytes=await sharp({create:{width:side,height:side,channels:4,background:'#00000000'}})
  .composite(layers).webp({quality:91,alphaQuality:100,effort:5}).toBuffer();
 const alpha=await sharp(bytes).extractChannel(3).raw().toBuffer();
 const {frames,errors}=inspectPortrait(alpha,side,side,span,span);
 if(errors.length||frames.length!==span*span)throw Error(sheet+' '+errors.join(', '));
 fs.writeFileSync(path.join(out,sheet+'.webp'),bytes);
 console.log(sheet,frames.length,bytes.length);
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 for(const sheet of ['village','festival','gate','workshop'])await build(sheet,2);
 await build('black-cloak',1);
}
main().catch(e=>{console.error(e);process.exitCode=1});
