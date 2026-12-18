'use strict';
// Repack the original transparent sheet for 32–54px inventory and HUD slots.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const input=path.resolve(__dirname,'../../art-source/story/gear/consumables/items.png');
const dir=path.resolve(__dirname,'../dist/gear/supplies');
const ids=['small_hp_potion','small_mp_potion','hp_potion','mp_potion','mixed_potion','return_sunleaf','return_windvale','return_nearest'];
(async()=>{
 const {width,height,hasAlpha}=await sharp(input).metadata();
 if(width!==height*2||!hasAlpha)throw Error('Expected a transparent 4 x 2 sheet');
 fs.mkdirSync(dir,{recursive:true});
 for(const [i,id] of ids.entries()){
  const x=i%4,y=i>>2,at=n=>Math.round(n*width/4);
  const box={left:at(x),top:at(y),width:at(x+1)-at(x),height:at(y+1)-at(y)};
  const out=path.join(dir,id+'.webp');
  const bytes=await sharp(input).extract(box).resize(112,112,{fit:'fill'}).webp({lossless:true}).toBuffer();
  if(process.argv.includes('--check'))require('node:assert/strict').deepEqual(bytes,fs.readFileSync(out));
  else fs.writeFileSync(out,bytes);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
