const sharp=require('sharp'),fs=require('fs'),path=require('path');
const rect=(left,top,width,height)=>({left,top,width,height});
const blank=(width,height)=>sharp({create:{width,height,channels:4,background:'#00000000'}});
async function pack(){
 process.chdir(__dirname);
 const dist=path.resolve('../../../story-dev/dist');
 const out=path.join(dist,'assets/story/windhaven')+path.sep;
 fs.mkdirSync(out,{recursive:true});
 fs.mkdirSync(path.join(dist,'dialogue'),{recursive:true});
 // Each path meets the painted doors at 536 and the underground rim at 610.
 for(const [k,name] of ['west','plaza','east'].entries()){
  const a=[636,659,623][k],b=[724,745,705][k],parts=[];
  for(const [y,h,dy,dh] of [[0,a,0,536],[a,b-a,536,74],[b,887-b,610,110]]){
   const input=await sharp(name+'.png').extract(rect(0,y,1774,h)).resize(1800,dh,{fit:'fill'}).png().toBuffer();
   parts.push({input,left:0,top:dy});
  }
  await blank(1800,720).composite(parts).webp({quality:94,smartSubsample:true}).toFile(out+name+'.webp');
 }
 await sharp('merchants.png').webp({quality:96,smartSubsample:true,alphaQuality:100}).toFile(path.join(dist,'dialogue/merchants.webp'));
 await sharp('roots.png').resize(840,840).webp({quality:96,smartSubsample:true,alphaQuality:100}).toFile(out+'roots.webp');
 // Pack at fixed ground contact, one column per merchant. Pose feet at 216.
 const feet=[[410,410,410,411],[823,823,823,824],[1239,1239,1239,1240]];
 const pivot=[[191,472,774,1080],[191,472,774,1080],[191,472,774,1080]];
 const sprites=[];
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const edge=[0,312,624,915,1247],y=[3,426,831][j],h=feet[j][i]-y+1;
  const w=edge[i+1]-edge[i],d=Math.round(h*.49);
  const input=await sharp('cast.png').extract(rect(edge[i],y,w,h)).resize(Math.round(w*.49),d,{fit:'fill'}).png().toBuffer();
  sprites.push({input,left:i*224+112-Math.round((pivot[j][i]-edge[i])*.49),top:224*j+216-d});
 }
 await blank(896,672).composite(sprites).webp({lossless:true}).toFile(out+'cast.webp');
 const ore=[];
 for(let i=0;i<3;i++){
  const input=await sharp('corruption.png').extract(rect(i*718,0,718,720)).resize(192,192).png().toBuffer();
  ore.push({input,left:i*192,top:0});
 }
 await blank(576,192).composite(ore).webp({lossless:true}).toFile(out+'corruption.webp');
}
pack().catch(e=>{console.error(e);process.exitCode=1});
