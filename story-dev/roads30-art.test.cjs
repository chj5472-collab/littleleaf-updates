'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const tag=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const events=Array.from(tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
test('112 place crops and 112 enemy sprites use in-bounds rectangles and load on demand',()=>{
 let loaded=0;
 class Texture {
  set src(path){
   this.path=path;loaded++;
   const file=fs.readFileSync(__dirname+'/dist/'+path);
   assert.equal(file.toString('ascii',8,12),'WEBP');
   const kind=file.toString('ascii',12,16);
   if(kind==='VP8 '){
    this.naturalWidth=file.readUInt16LE(26);this.naturalHeight=file.readUInt16LE(28);
   }else if(kind==='VP8L'){
    assert.equal(file[20],0x2f);
    const dims=file.readUInt32LE(21);
    this.naturalWidth=(dims&16383)+1;this.naturalHeight=((dims>>>14)&16383)+1;
   }else{
    assert.equal(kind,'VP8X');assert(file[20]&16);
    this.naturalWidth=file.readUIntLE(24,3)+1;this.naturalHeight=file.readUIntLE(27,3)+1;
   }
  }
 }
 const c={MAPS:[],Story:{ids:{}},cam:0,W:1280,p:{map:0},Windhaven:{data:{springs:{}},springImage(){}},Image:Texture};
 c.window=c;vm.createContext(c);
 for(const file of [...events,'maps/roads30.js'])vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file,'utf8'),c);
 c.LeafRoads.install();assert.equal(loaded,0);
 const crops=new Set(),sprites=new Set();
 let calls=0;
 const g=new Proxy({measureText:()=>({width:30}),createLinearGradient:()=>({addColorStop(){}}),
  drawImage(img,x,y,w,h,...dest){
   assert(x>=0&&y>=0&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight,img.path);
   assert(dest.every(Number.isFinite));calls++;
   const j=c.MAPS[c.p.map].journey;
   assert(img.path.endsWith(''+j.style+j.part+'.webp'));
   if(img.path.includes('vista-')){
    assert.equal(y,148*j.i+1);crops.add(img.path+'-'+y);
   }else sprites.add(img.path+'-'+x);
  }},{get:(obj,key)=>obj[key]??(()=>{})});
 for(const [i,map] of c.MAPS.entries()){
  c.p.map=i;
  const j=map.journey,art=map.leafField;
  const imgs=art.images();assert.equal(imgs[0],art.images()[0]);
  if(!j.i||j.story)assert(!imgs.some(v=>v?.path.includes('cast-')));
  for(const left of [0,map.width-1280])art.draw(g,left,1280,8);
  if(!j.hunt&&j.i!==6)continue;
  for(const species of j.hunt?[0,1,2,3,4,5]:[6]){
   const m={road:true,roadBoss:species===6,species,name:'적',alive:true,seed:1,x:700,y:574};
   for(const facing of [-1,1])art.slime(g,{...m,facing},2);
   art.slime(g,{...m,hurt:.25},2);art.slime(g,{...m,alive:false,death:.16},2);
   const before=calls;art.slime(g,{...m,x:3000},2);assert.equal(calls,before);
  }
 }
 assert.equal(crops.size,112);assert.equal(sprites.size,112);assert.equal(loaded,33); // 32 sheets and one shared smith sprite
 c.MAPS[0].leafField.images();assert.equal(loaded,34);
});
