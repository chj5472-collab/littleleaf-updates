// Keep the transparent source in art-source. The eight cells share one texture.
'use strict';
const sharp=require('sharp'),path=require('node:path'),assert=require('node:assert/strict');
async function build(){
 const src=path.resolve(__dirname,'../../art-source/story/gear/hunt.png');
 const {width,height,hasAlpha}=await sharp(src).metadata();
 assert.ok(width===1774&&height===887&&hasAlpha);
 const layers=[];
 // Separators are in transparent gutters, including the wider cloak cell.
 for(const [j,cols] of [[0,[0,435,877,1340,width]],[1,[0,435,878,1350,width]]]){
  const top=j?448:0,bottom=j?height:448;
  for(let i=0;i<4;i++){
   const [x,end]=cols.slice(i,i+2);
   const buf=await sharp(src).extract({left:x,top,width:end-x,height:bottom-top}).png().toBuffer();
   const trimmed=await sharp(buf).trim({threshold:10}).png().toBuffer();
   const input=await sharp(trimmed).resize(124,124,{fit:'contain',background:'#0000'}).png().toBuffer();
   layers.push({input,left:i*128+2,top:j*128+2});
  }
 }
 await sharp({create:{width:512,height:256,channels:4,background:'#0000'}}).composite(layers)
  .webp({lossless:true}).toFile(path.join(__dirname,'hunt.webp'));
}
build().catch(err=>{console.error(err);process.exitCode=1});
