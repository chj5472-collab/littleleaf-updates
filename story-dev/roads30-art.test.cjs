'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const tag=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const events=Array.from(tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
test('91 new vistas at native size, 21 archive routes, 112 sprites and bounded texture cache',()=>{
 let loaded=0;
 const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist',
       terrain=new Set(),active=new Set(), backgroundExtents=new Map();
 class Texture {
  set src(path){
   this.path=path;loaded++;
   const local=__dirname+'/dist/'+path;
   if(!path.startsWith('assets/story/')&&!fs.existsSync(root+'/'+path)){
    // Patch-only checkouts don't include the base installation.
    this.naturalWidth=832;this.naturalHeight=142;return;
   }
   const file=fs.readFileSync(fs.existsSync(local)?local:root+'/'+path);
   assert.equal(file.toString('ascii',8,12),'WEBP');
   const kind=file.toString('ascii',12,16);
   if(kind==='VP8 '){
    this.naturalWidth=file.readUInt16LE(26);this.naturalHeight=file.readUInt16LE(28);
   }else if(kind==='VP8L'){
    assert.equal(file[20],0x2f);
    const dims=file.readUInt32LE(21);
    this.naturalWidth=(dims&16383)+1;this.naturalHeight=((dims>>>14)&16383)+1;
   }else{
    assert.equal(kind,'VP8X');
    this.naturalWidth=file.readUIntLE(24,3)+1;this.naturalHeight=file.readUIntLE(27,3)+1;
   }
  }
 }
 const c={GROUND:574,MAPS:[],Story:{ids:{}},cam:0,W:1280,p:{map:0,x:100,y:574},Windhaven:{data:{springs:{}},springImage(){}},Image:Texture};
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
   if(img.path.includes('cast-')){
    assert(img.path.endsWith(''+j.style+j.part+'.webp'));sprites.add(img.path+'-'+x);return;
   }
   const [dx,dy,dw,dh]=dest;
   assert(w>0&&h>0&&dw>0&&dh>0&&dw<=w&&dh<=h,img.path+' '+[w,h,dw,dh]);
   if(img.path.includes('-fields/')){terrain.add(img.path);return}
   if(img.path.includes('/banks'))return;
   if(dw!==1280||dh!==491)return;
   assert.deepEqual([w,h,dx,dy],[1280,491,0,0]); // No scaling, not even on a high platform
   const key=j.key+'-'+j.i;
   crops.add(key);
   if(img.path.includes('/ranges/')){
    assert.equal(img.naturalWidth,1536);assert.equal(img.naturalHeight,1024);
    assert(y+h<508||y>516);
    active.add(img.path+'-'+(y>512));
    const extremes=backgroundExtents.get(key)||new Set();
    extremes.add(x);backgroundExtents.set(key,extremes);
   }else assert(img.path.includes('/harvest/'));
  }},{get:(obj,key)=>obj[key]??(()=>{})});
 for(const [i,map] of c.MAPS.entries()){
  c.p.map=i;
  const j=map.journey,art=map.leafField;
  const imgs=art.images();const at=loaded;
  assert.equal(imgs[0],art.images()[0]);assert.equal(at,loaded);
  const archived=['stonewind','ashgate','frostkeep'].includes(j.key);
  const ranges=imgs.filter(img=>img?.path.includes('/ranges/'));
  assert.equal(ranges.filter(img=>img.path.endsWith('/residents.webp')).length,!archived&&!j.i?1:0);
  assert.equal(ranges.filter(img=>!/(banks|clues|residents)/.test(img.path)).length,archived?0:1);
  if(!j.i||j.story)assert(!imgs.some(v=>v?.path.includes('cast-')));
  for(const left of [0,Math.floor(map.width/2)-640,map.width-1280])for(const lift of [0,219])art.draw(g,left,1280,8,null,lift);
  assert.equal(loaded,at,'scrolling must not request any more scenery');
  if(!j.hunt&&j.i!==6)continue;
  for(const species of j.hunt?[0,1,2,3,4,5]:[6]){
   const m={road:true,roadBoss:species===6,species,name:'적',alive:true,seed:1,x:700,y:574};
   for(const facing of [-1,1])art.slime(g,{...m,facing},2);
   art.slime(g,{...m,hurt:.25},2);art.slime(g,{...m,alive:false,death:.16},2);
   const before=calls;art.slime(g,{...m,x:3000},2);assert.equal(calls,before);
  }
 }
 assert.equal(crops.size,112);assert.equal(sprites.size,112);assert.equal(active.size,91);
 assert.equal(backgroundExtents.size,91);
 for(const xs of backgroundExtents.values())assert.deepEqual([...xs],[0,128,256]);
 assert(terrain.size>=20);
 const before=loaded;c.MAPS[0].leafField.images();assert(loaded>before,'old scene was evicted');
});
