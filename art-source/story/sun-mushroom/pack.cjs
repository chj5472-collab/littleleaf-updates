'use strict';
// Node + sharp 0.35.6. Only the three packed WebPs go to the updater.
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs');
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/sun-mushroom');
const blank=(width,height,channels=4)=>sharp({create:{width,height,channels,background:'#00000000'}});
async function clip(name,left,top,width,height,w,h){
 const image=sharp(path.join(__dirname,name+'.png')).extract({left,top,width,height}).resize(w,h,{fit:'fill'});
 if(name==='wood')return image.png().toBuffer();
 // Strip stray low-alpha pixels from the clear space around each cel.
 const data=await image.ensureAlpha().raw().toBuffer();
 for(let k=3;k<data.length;k+=4)if(data[k]<45)data[k]=0;
 return sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer();
}
async function pack(){
 fs.mkdirSync(out,{recursive:true});
 // Scroll 704 px of forest against 1090 px of ground. The path is at 574.
 await blank(2370,720,3).composite([
  {input:await clip('wood',0,0,2172,548,1984,550),left:0,top:0},
  {input:await clip('wood',0,548,2172,176,2370,170),left:0,top:550}
 ]).webp({quality:94,smartSubsample:true,effort:6}).toFile(path.join(out,'glade.webp'));
 const caps=[];
 for(const [i,y] of [130,522,914].entries()){
  caps.push({input:await clip('caps',26,y,1200,264,320,70),left:0,top:i*72});
 }
 await blank(320,216).composite(caps).webp({lossless:true,effort:6}).toFile(path.join(out,'caps.webp'));
 // Align the amber body's contact patch, excluding accent lines and spores.
 // For airborne cels motion is applied separately in the renderer.
 const origin=[[158,272],[468,272],[780,272],[1096,271],
  [164,602],[474,597],[794,558],[1093,576],
  [158,900],[468,887],[782,893],[1092,896],
  [155,1212],[470,1219],[779,1186],[1090,1197]];
 const cels=[];
 for(const [i,[x,y]] of origin.entries()){
  const col=i%4,row=Math.floor(i/4),l=col*314,t=row*314,w=Math.min(314,1254-l),h=Math.min(314,1254-t,y+25-t);
  const size=Math.round(108*h/314),left=col*128+64-Math.round((x-l)*108/w),top=row*128+114-Math.round((y-t)*size/h);
  if(left<col*128||left+108>(col+1)*128||top<row*128||top+size>(row+1)*128)throw Error('overflow at '+i);
  cels.push({left,top,input:await clip('slime',l,t,w,h,108,size)});
 }
 await blank(512,512).composite(cels).webp({lossless:true,effort:6}).toFile(path.join(out,'redcap.webp'));
}
pack().catch(e=>{console.error(e);process.exitCode=1});
