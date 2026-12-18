'use strict';
// Run node pack.cjs with sharp 0.35.6. No multi-screen level-sized textures.
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/highlands');
const art=k=>sharp(path.join(__dirname,k+'.png'));
const save=(im,name,alpha=false)=>im.webp(alpha?{lossless:true,effort:6}:{quality:93,effort:6}).toFile(path.join(out,name+'.webp'));
async function build(){
 fs.mkdirSync(out,{recursive:true});
 for(const k of ['aurora','mushroom','heart','well'])await save(art(k),k);
 for(const [i,name] of ['smoke','dawn','vault'].entries())await save(art('vaults').extract({left:0,top:418*i+2,width:1254,height:412}),name);
 for(const [k,name,top,width,height] of [['ash','embers',0,1254,625],['ash','silence',629,1254,625],
    ['lakewood','lookout',0,1774,441],['lakewood','jetty',445,1774,442]]){
  await save(art(k).extract({left:0,top,width,height}),name);
 }
 // Same contact plane, separate silhouettes and alpha padding.
 const parts=[];
 for(const [i,lip] of [181,448,694,984].entries()){
  const input=await art('ledges').extract({left:34,top:lip-9,width:1186,height:[164,161,188,210][i]})
   .resize(320,[44,44,51,57][i],{fit:'fill'}).png().toBuffer();
  parts.push({left:0,top:i*64,input});
 }
 await save(sharp({create:{width:320,height:256,channels:4,background:'#00000000'}}).composite(parts),'walkways',true);
}
build().catch(e=>{console.error(e);process.exitCode=1});
