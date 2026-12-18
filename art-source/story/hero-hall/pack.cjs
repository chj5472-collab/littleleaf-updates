'use strict';
// Run with Node and sharp 0.35.6. Cut on the outer window mullions, not
// through the four lit bays. Put the front gold lip just below the feet.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const dest=path.resolve(__dirname,'../../../story-dev/dist/assets/story/sky-trial');
async function pack(name,xs,ys){
 const source=path.join(__dirname,name+'.png'),w=xs.at(-1)[1],h=ys.at(-1)[1];
 const meta=await sharp(source).metadata();
 if(meta.width!==xs.at(-1)[0]||meta.height!==ys.at(-1)[0])throw Error('Unexpected source size');
 const layers=[];
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const [x,left]=xs[i-1],[y,top]=ys[j-1];
  const width=xs[i][1]-left,height=ys[j][1]-top;
  const input=await sharp(source).extract({left:x,top:y,width:xs[i][0]-x,height:ys[j][0]-y})
   .resize(width,height,{fit:'fill',kernel:'lanczos3'}).removeAlpha().raw().toBuffer();
  layers.push({input,left,top,raw:{width,height,channels:3}});
 }
 await sharp({create:{width:w,height:h,channels:3,background:'#111635'}}).composite(layers)
  .webp({quality:94,effort:6,smartSubsample:true}).toFile(path.join(dest,name+'.webp'));
}
fs.mkdirSync(dest,{recursive:true});
Promise.all([
 pack('hall',[[0,0],[332,290],[1485,1160],[1817,1510]],[[0,0],[612,488],[692,574],[866,720]]),
 pack('ridge',[[0,0],[1672,1280]],[[0,0],[751,574],[941,720]])
]).catch(err=>{console.error(err);process.exitCode=1});
