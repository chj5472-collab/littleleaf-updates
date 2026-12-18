'use strict';
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const ids=["mushroom_cap","corrupted_mushroom_cap","crystal_fragment","corrupted_leaf","corrupted_leaf_core","chapter_sprout"];
(async()=>{
 const sheet=sharp(path.resolve(__dirname,'../../art-source/story/gear/quest/chapter-one.png'));
 const meta=await sheet.metadata();
 if(meta.width!==1536||meta.height!==1024||!meta.hasAlpha)throw Error('Invalid sheet');
 for(const [index,id] of ids.entries()){
  const bytes=await sheet.clone().extract({left:(index%3)*512,top:Math.floor(index/3)*512,width:512,height:512})
   .resize(112,112).webp({lossless:true}).toBuffer();
  const file=path.resolve(__dirname,id+'.webp');
  if(process.argv.includes('--check'))require('node:assert/strict').deepEqual(bytes,fs.readFileSync(file));
  else fs.writeFileSync(file,bytes);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
