'use strict';
// Offline build only. Run with Node and sharp (0.35). No dependency in the client.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const root=path.resolve(__dirname,'../../../story-dev/dist/assets/story');
const out=path.join(root,'world-atlas');
const field=name=>sharp(path.join(root,name+'.webp'));
const png=pic=>pic.png().toBuffer();
const plate=(input,left,top)=>({input,left,top});
const cut=(left,top,width,height)=>({left,top,width,height});

// Frame the two main yard landmarks together on a camera-independent postcard.
// The game also draws clouds, falling leaves and the player's shadow separately.
async function yard(){
 const [lawn,oak,house]=await Promise.all([
  png(field('yard/lawn').resize(1620,312,{fit:'fill'})),
  png(field('yard/oak').resize(1090,660)),
  png(field('yard/cottage').resize(664,458))
 ]);
 return png(field('yard/valley').resize(1620,810,{fit:'fill'}).composite([
  plate(lawn,0,498),plate(oak,-86,-58),plate(house,868,189)
 ]));
}
// Use the same logs and two flame frames as the campsite. No merchant or HUD.
async function camp(){
 const fire=(k,w,h)=>png(field('campfire/flame').extract(cut(k%8*80,Math.floor(k/8)*80,80,80)).resize(w,h,{fit:'fill'}));
 const logs=await png(field('campfire/provisions').extract(cut(2,2,216,102)).resize(188,89));
 return png(field('campfire/lake').composite([
  plate(logs,516,466),plate(await fire(28,128,117),524,390),plate(await fire(9,180,180),520,345)
 ]));
}
// Row-major order of the original plate. Keep in sync with world-illustrations.js.
// The crop excludes utility strips and repeated right edges on parallax plates.
const scenes=[
 ['homeYard',yard,0,0,1620],['home','home/morning',0,15,1280],
 ['village','village',476,0,1472],['farm','veron-farm',108,0,1584],
 ['hill','little-hill',158,4,1512],['flowers','starflower/grove',248,0,1400],
 ['fire','burning-village/street',207,0,1420],['ruins','ruined-village/dawn',237,0,1420],
 ['wind','wind-forest/pass',403,0,1400],['training','leon-training/terrace',30,0,1432],
 ['mushroom','sun-mushroom/glade',38,0,1416],['camp',camp,0,0,1300],
 ['trial','sky-trial/terrace',24,0,1380],['crystal','star-crystal/lake',36,0,1412],
 ['cave','highlands/heart',0,0,1774]
];
async function build(){
 fs.mkdirSync(path.join(out,'views'),{recursive:true});
 await sharp(path.join(__dirname,'sunleaf.png')).resize(1600,920,{fit:'fill'}).webp({quality:91,effort:6,smartSubsample:true}).toFile(path.join(out,'sunleaf.webp'));
 const tiles=[];
 for(const [i,[id,source,x,y,w]] of scenes.entries()){
  const bg=typeof source==='function'?sharp(await source()):field(source);
  await bg.extract(cut(x,y,w,w/2)).resize(448,224).webp({quality:87,effort:5,smartSubsample:true})
   .toFile(path.join(out,'views',id+'.webp'));
  const col=i%5,row=Math.floor(i/5);
  const tile=sharp(path.join(__dirname,'landmarks.png')).extract(cut(col*324+3,row*324+3,317,317));
  if(process.argv[2])await tile.clone().png().toFile(path.join(process.argv[2],id+'.png'));
  tiles.push(plate(await png(tile.resize(96,96)),col*96,row*96));
 }
 await sharp({create:{width:480,height:288,channels:3,background:'#194838'}}).composite(tiles)
  .webp({lossless:true,effort:6}).toFile(path.join(out,'landmarks.webp'));
}
build().catch(error=>{console.error(error);process.exitCode=1});
