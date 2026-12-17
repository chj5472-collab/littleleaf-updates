// Losslessly pack only the wearable details and icon cells from the approved shop panel.
'use strict';
const sharp=require('sharp'),path=require('node:path');
const source=path.join(__dirname,'camp.png');
(async()=>{
 const pieces=[];
 async function part(left,top,width,height,x,y){
  const input=await sharp(source).extract({left,top,width,height}).png().toBuffer();
  pieces.push({input,left:x,top:y});
 }
 await part(460,110,246,280,0,0);
 for(let i=0;i<7;i++)await part(54+206*i,736,206,189,246+i%4*206,Math.floor(i/4)*189);
 await sharp({create:{width:1070,height:378,channels:4,background:'#0000'}})
  .composite(pieces).webp({lossless:true}).toFile(path.join(__dirname,'camp-atlas.webp'));
})().catch(err=>{console.error(err);process.exitCode=1});
