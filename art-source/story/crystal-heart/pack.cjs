'use strict';
// Node + sharp 0.35.6. Original handpicked cells, including the separate shards.
// Both 4x4 sources feed one atlas. The fixed foot is (72,128), even in a squash.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/crystal-heart');
const body=[
 [46,32,233,248],[361,24,233,256],[672,14,228,265],[980,40,238,240],
 [31,417,271,185],[381,325,189,265],[676,330,219,233],[950,404,282,198],
 [46,670,234,236],[333,688,265,218],[656,639,253,266],[967,631,257,275],
 [48,981,243,236],[349,974,244,243],[641,1028,273,189],[979,981,239,236],
 [40,76,245,207],[358,26,235,256],[651,108,265,177],[981,41,236,241],
 [30,419,268,184],[366,335,221,261],[674,326,222,270],[956,412,283,191],
 [36,711,254,195],[356,678,237,231],[672,669,229,240],[983,660,234,247],
 [38,993,239,228],[349,972,246,255],[676,1004,208,199],[1007,1044,175,143]
];
const spells=[
 [51,245,276,84],[400,136,288,193],[757,20,294,310],[1114,81,296,251],
 [23,543,303,121],[379,485,313,179],[741,435,314,229],[1102,413,322,251],
 [135,754,96,301],[444,829,198,181],[828,787,155,240],[1150,793,234,231]
];
async function atlas(name,rects){
 const layers=[];
 for(const [i,[left,top,width,height]] of rects.entries()){
  const unit=name==='boss'?.357:i<4?.37:i<8?.275:.19;
  const w=Math.round(width*unit),h=Math.round(height*unit);
  const src=name==='boss'?(i>=16?'cast':'body'):'spells';
  const pixels=await sharp(path.join(__dirname,src+'.png')).extract({left,top,width,height})
   .resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer();
  for(let n=3;n<pixels.length;n+=4){
   if(pixels[n]<40)pixels[n]=0;
   if(pixels[n]>229)pixels[n]=255;
  }
  const y=name==='boss'?(i>=30?87-Math.round(h/2):128-h):i>=8?72-Math.round(h/2):128-h;
  layers.push({input:pixels,raw:{width:w,height:h,channels:4},left:i%4*144+72-Math.round(w/2),top:Math.floor(i/4)*144+y});
 }
 await sharp({create:{width:576,height:144*rects.length/4,channels:4,background:'#00000000'}})
  .composite(layers).webp({lossless:true,effort:6}).toFile(path.join(out,name+'.webp'));
}
fs.mkdirSync(out,{recursive:true});
Promise.all([atlas('boss',body),atlas('spells',spells)]).catch(e=>{console.error(e);process.exitCode=1});
