'use strict';
// Run with Node and sharp 0.35.6. Only the two WebPs ship to the test client.
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs');
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/leon-training');
async function pack(){
 fs.mkdirSync(out,{recursive:true});
 const part=async(file,x,y,w,h,width,height,left,top)=>({left,top,input:await sharp(path.join(__dirname,file+'.png'))
  .extract({left:x,top:y,width:w,height:h}).resize(width,height,{fit:'fill'}).png().toBuffer()});
 // The background pans 360 px. Terrain stays in the 1710 px collision space.
 // Place the path center (source 633) at the player's foot contact line of 574.
 // Align the gate center at x=1560 when view=430. Cover the bleed with the foreground oak.
 const terrace=await part('yard',0,0,1942,607,1576,550,0,0);
 terrace.input=await sharp(terrace.input).extend({right:64,extendWith:'mirror'}).png().toBuffer();
 await sharp({create:{width:1710,height:720,channels:3,background:'#183c3f'}}).composite([
  terrace,
  await part('yard',0,607,1942,202,1710,170,0,550)
 ]).webp({quality:94,smartSubsample:true,effort:6}).toFile(path.join(out,'terrace.webp'));
 // Uniform gutters keep the beam, dummy, pole and banner from bleeding into each other.
 await sharp({create:{width:552,height:572,channels:4,background:'#00000000'}}).composite([
  await part('kit',14,45,1508,142,300,42,4,2),
  await part('kit',22,210,570,788,152,212,2,62),
  await part('kit',634,197,94,799,26,224,158,60),
  await part('kit',826,470,688,276,256,104,2,294),
  await part('oak',0,0,793,1983,240,568,310,2)
 ]).webp({lossless:true,effort:6}).toFile(path.join(out,'equipment.webp'));
}
pack().catch(e=>{console.error(e);process.exitCode=1});
