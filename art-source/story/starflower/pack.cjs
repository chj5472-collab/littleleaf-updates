'use strict';
// With sharp 0.35, run node art-source/story/starflower/pack.cjs from the repo.
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs');
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/starflower');
fs.mkdirSync(out,{recursive:true});
async function pack(){
 // The path crosses y=589 on the source plate. Preserve a 1:1 drawing cost
 // at 1930x720 with a y=574 baseline and discard only the lowest soil band.
 await sharp(path.join(__dirname,'grove.png')).resize(1930,747,{fit:'fill'})
  .extract({left:0,top:0,width:1930,height:720}).webp({quality:94,effort:6,smartSubsample:true})
  .toFile(path.join(out,'grove.webp'));
 // Leave a gutter around the four cells. The butterfly hinges are at x=48.
 const cells=[[84,70,466,460,96,94,2,2],[656,124,528,368,112,78,104,2],
  [90,794,446,300,96,65,2,100],[618,770,596,332,160,89,104,100]];
 const parts=[];
 for(const [x,y,w,h,width,height,left,top] of cells){
  const input=await sharp(path.join(__dirname,'botany.png')).extract({left:x,top:y,width:w,height:h})
   .resize(width,height,{fit:'fill'}).png().toBuffer();
  parts.push({input,left,top});
 }
 await sharp({create:{width:266,height:191,channels:4,background:'#00000000'}})
  .composite(parts).webp({lossless:true,effort:6}).toFile(path.join(out,'botany.webp'));
}
pack().catch(err=>{console.error(err);process.exitCode=1});
