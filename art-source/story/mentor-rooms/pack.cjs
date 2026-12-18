'use strict';
// Rebuild with Node and sharp 0.35.6. Map each original walkway lip to Y=574.
// Each level comes from a single panorama, with no mirrored or blended ends.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const output=path.resolve(__dirname,'../../../story-dev/dist/assets/story/mentor-rooms');
const rooms={warrior:[2167,725,582],mage:[2172,724,543],archer:[2172,724,571],fighter:[2172,724,585]};
async function pack(job,[width,height,edge]){
 const src=path.join(__dirname,job+'.png'),meta=await sharp(src).metadata();
 if(meta.width!==width||meta.height!==height)throw Error('Check source '+job);
 const bands=[];
 for(const [from,h,top,target] of [[0,edge,0,574],[edge,height-edge,574,146]]){
  const input=await sharp(src).extract({left:0,top:from,width,height:h})
   .resize(2450,target,{fit:'fill',kernel:'lanczos3'}).removeAlpha().raw().toBuffer();
  bands.push({input,left:0,top,raw:{width:2450,height:target,channels:3}});
 }
 await sharp({create:{width:2450,height:720,channels:3,background:'#12112a'}})
  .composite(bands).webp({quality:94,effort:6,smartSubsample:true}).toFile(path.join(output,job+'.webp'));
}
fs.mkdirSync(output,{recursive:true});
Promise.all(Object.entries(rooms).map(([job,spec])=>pack(job,spec))).catch(e=>{console.error(e);process.exitCode=1});
