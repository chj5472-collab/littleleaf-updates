'use strict';
// Run node art-source/story/wind-forest/pack.cjs with sharp 0.35.6.
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs');
const output=path.resolve(__dirname,'../../../story-dev/dist/assets/story/wind-forest');
const png=file=>sharp(path.join(__dirname,file+'.png'));
const blank=(width,height,channels=4)=>sharp({create:{width,height,channels,background:'#00000000'}});
const cut=(file,x,y,w,h,width,height)=>png(file).extract({left:x,top:y,width:w,height:h})
 .resize(width,height,{fit:'fill'}).png().toBuffer();
async function pack(){
 fs.mkdirSync(output,{recursive:true});
 // Far scenery travels 672 px. The separate ground strip travels 1040 px
 // with the player, so the worn path at source Y 589 meets GROUND 574.
 await blank(2320,720,3).composite([
  {input:await cut('pass',0,0,2054,560,1952,550),left:0,top:0},
  {input:await cut('pass',0,560,2054,206,2320,170),left:0,top:550}
 ]).webp({quality:94,smartSubsample:true,effort:6}).toFile(path.join(output,'pass.webp'));
 const parts=[];
 // Top surfaces on the two tiles are 18 and 13 pixels below their crop.
 for(const [x,y,w,h,left,top,dw,dh] of [
  [11,77,1226,252,2,2,308,63],[11,350,1228,214,318,2,308,54],
  [0,565,1254,306,2,69,624,152],
  [20,872,581,352,2,225,171,104],[650,884,528,343,178,225,160,104]
 ])parts.push({input:await cut('woodland',x,y,w,h,dw,dh),left,top});
 await blank(628,332).composite(parts).webp({lossless:true,effort:6}).toFile(path.join(output,'boughs.webp'));
 // Record the base of the jelly body separately from the trailing leaves.
 // Each output cell is 128², local foot (64,114). Keep the box constant
 // through the blink, jump, hit and disintegration frames.
 const feet=[[169,264],[481,263],[796,264],[1109,264],
  [167,587],[484,568],[802,527],[1109,587],
  [173,892],[480,897],[800,893],[1109,893],
  [170,1222],[484,1222],[782,1215],[1094,1204]];
 const frames=[];
 for(const [i,[cx,cy]] of feet.entries()){
  const left=i%4*314,top=Math.floor(i/4)*314;
  const width=Math.min(314,1254-left),height=Math.min(314,1254-top);
  const input=await cut('windleaf',left,top,width,height,104,104);
  frames.push({input,left:(i%4)*128+64-Math.round((cx-left)*104/width),
   top:Math.floor(i/4)*128+114-Math.round((cy-top)*104/height)});
 }
 await blank(512,512).composite(frames).webp({lossless:true,effort:6}).toFile(path.join(output,'windleaf.webp'));
}
pack().catch(e=>{console.error(e);process.exitCode=1});
