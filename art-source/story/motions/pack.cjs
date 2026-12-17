'use strict';
// Build the four lossless runtime atlases from independent single-row sources.
// Run with Node and sharp. No resizing or resampling. Check all alpha and visible RGBA values.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),assert=require('node:assert/strict');
const output=path.resolve(__dirname,'../../../story-dev/dist/assets/story/motions');
fs.mkdirSync(output,{recursive:true});
async function pack(name,width,height,parts){
 const raw={width,height,channels:4},out=Buffer.alloc(width*height*4);
 for(const [file,x,y] of parts){
  const {data,info}=await sharp(path.join(__dirname,'sheets',file+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.ok(info.width+x<=width&&info.height+y<=height);
  for(let j=0;j<info.height;j++)data.copy(out,((y+j)*width+x)*4,info.width*j*4,info.width*(j+1)*4);
 }
 const dst=path.join(output,name+'.webp');
 await sharp(out,{raw}).webp({lossless:true,effort:5}).toFile(dst);
 const decoded=await sharp(dst).ensureAlpha().raw().toBuffer();
 // WebP can assign arbitrary RGB to pixels whose alpha is zero.
 for(let i=0;i<out.length;i+=4){
  if(!out[i+3]&&!decoded[i+3])continue;
  if(out.readUInt32LE(i)!==decoded.readUInt32LE(i))assert.fail(name+' mismatch at pixel '+(i/4));
 }
 console.log(name,width,height,fs.statSync(dst).size);
}
(async()=>{
 for(const sex of ['male','female']){
  const base='adventurer/'+sex+'-';
  await pack(sex,9600,800,[[base+'sleep',0,0],[base+'palm',4800,0],[base+'wake',0,400]]);
 }
 for(const [name,rows] of [['flowers',['elina-walk','robin-idle','robin-run']],['village',['mia-idle','leon-idle','leon-walk']]]){
  await pack(name,3072,768,rows.map((id,k)=>['npc/'+id,0,k*256]));
 }
})().catch(error=>{console.error(error);process.exitCode=1});
