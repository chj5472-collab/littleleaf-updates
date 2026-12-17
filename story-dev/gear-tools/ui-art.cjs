// Optional rebuild of the menu atlas. Preserve source art and keep full posters out of live menus.
'use strict';
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../prototypes');
const out=path.resolve(__dirname,'../dist/gear');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
async function run(){
 const source=read('starter-wardrobe/gear.js');
 const items=vm.runInNewContext(source.slice(source.indexOf('const slots='),source.indexOf('const motions='))+';items');
 const panels=['shop.webp','camp-atlas.webp'].map(file=>path.join(root,'starter-wardrobe',file));
 const symbols=Object.fromEntries([...read('LittleLeaf-UI.html').matchAll(/"g(\d+)":"data:image\/webp;base64,([^"]+)"/g)]
  .map(([,i,b])=>[i,Buffer.from(b,'base64')]));
 const layers=[];
 async function tile(image){
  const i=layers.length;
  const input=await image.resize(96,96,{fit:'contain',background:'#0000'}).png().toBuffer();
  layers.push({input,left:i%7*96,top:Math.floor(i/7)*96});
 }
 for(const {icon:[left,top,width,height],camp} of items.filter(item=>!item.hunt))
  await tile(sharp(panels[+!!camp]).extract({left,top,width,height}));
 for(const n of [12,13,5,8,1,14,15])await tile(sharp(symbols[n]));
 if(layers.length!==21)throw Error('Check the icon layout');
 await sharp({create:{width:672,height:288,channels:4,background:'#0000'}})
   .composite(layers).webp({lossless:true}).toFile(path.join(out,'icons.webp'));
 await sharp(path.join(root,'starter-wardrobe/veranda.webp')).resize(640,454,{position:'centre'})
   .webp({quality:88}).toFile(path.join(out,'vista.webp'));
}
run().catch(e=>{console.error(e);process.exitCode=1});
