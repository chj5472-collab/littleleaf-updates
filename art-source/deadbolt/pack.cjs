// From this directory, run node motion.cjs then node pack.cjs.
const sharp=require('sharp'),fs=require('fs')
async function pack(){
 const out='../../overlay/dist/assets/projectiles/';
 fs.mkdirSync(out,{recursive:true});
 for(let i=0;i<2;i++){
  const cells=[];
  for(let j=0;j<12;j++){
   const input=await sharp('dbframes/'+String(i*12+j+1).padStart(2,'0')+'.png').resize(608,480,{fit:'fill'}).png().toBuffer();
   cells.push({input,left:2+j%3*612,top:2+Math.floor(j/3)*484});
  }
  await sharp({create:{width:1836,height:1936,channels:4,background:'#00000000'}}).composite(cells).webp({quality:94,alphaQuality:100,effort:5}).toFile(out+'deadbolt-24-'+i+'.webp');
 }
}
pack().catch(e=>{console.error(e);process.exitCode=1});
