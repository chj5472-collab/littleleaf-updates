'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function street(reduced=false){
 const urls=[],hits=[],stops=[],frames=[];
 const ac={
  state:'running',sampleRate:8000,
  createBuffer:(_,n,rate)=>({sampleRate:rate,getChannelData:()=>new Float32Array(n)}),
  createBufferSource:()=>({connect(){},disconnect(){},start(){hits.push(world.phase)},stop(){stops.push(world.phase)}})
 };
 const world=vm.createContext({
  MAPS:[],GROUND:574,WORLD:3075,ElinaHome:{},SunleafVillage:{},mobs:[],started:true,menuOpen:false,activeCharacterSlot:0,
  p:{level:4,x:220,y:574,story:{id:'farewell',place:'fire',status:'ready',count:0,items:[]}},
  Image:class{set src(url){urls.push(url)}},document:{hidden:false},matchMedia:()=>({matches:reduced}),
  phase:'fire',StoryRaid:{phase:()=>world.phase,village:()=>assert.fail('double fire pass')},
  leafSound:{storyBus:()=>({ac,out:{}})}
 });
 world.window=world;
 for(const file of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard',
    'dist/maps/burning-sunleaf','story'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file+'.js'),'utf8'),world,{filename:file});
 const story=vm.runInContext('Story',world);
 story.register(world.MAPS);
 const map=world.MAPS[world.p.map=story.ids.fire];
 story.arrive();
 const art=map.villageArt;
 const roofs=new Map();
 let pos;
 const ctx=new Proxy({
  translate(x,y){pos={x,y}},
  createRadialGradient:()=>({addColorStop(){}}),
  drawImage(img,...args){if(args[1]===1235&&args[6]>100)roofs.set(args[6],pos.y);if(args[2]===80&&args[3]===96)frames.push(args)}
 },{get:(obj,key)=>obj[key]??(()=>{})});
 let tick=0;
 function run(view,n){
  for(let i=0;i<n;i++){
   frames.length=0;roofs.clear();
   assert.equal(art.draw(ctx,view,tick++/20,'fire'),true);
  }
  return frames.slice();
 }
 function ready(){art.images().forEach((img,i)=>{Object.assign(img,{naturalWidth:i?640:3075,naturalHeight:i?1320:720})})}
 return {world,story,urls,map,art,ready,run,hits,stops,roofs};
}

test('the dedicated fire street preserves the farewell route, shops and other village scenes',()=>{
 const {world,story,map,art}=street();
 assert.equal(art,vm.runInContext('BurningSunleaf',world));
 for(const id of ['village','ruins'])assert.equal(world.MAPS[story.ids[id]].villageArt,world.SunleafVillage);
 assert.equal(map.width,3075);assert.equal(map.platforms.length,0);
 assert.equal(story.marker(),480);assert.equal(story.shopAt(950,574),null);
 assert.equal(story.exit(),undefined);
 world.p.story.id='ash';
 assert.equal(story.exit(),story.ids.ruins);
});

test('both WebPs load once on demand and the packed fire and debris atlas retains alpha',()=>{
 const {art,urls,ready}=street();
 assert.equal(art.draw(null,0,0,'ruins'),false);assert.equal(urls.length,0);
 assert.equal(art.draw(null,0,0,'fire'),false);
 assert.equal(art.images(),art.images());ready();art.enter();
 assert.deepEqual(urls,['assets/story/burning-panorama.webp','assets/story/burning-village/combustion.webp']);
 const [road,atlas]=urls.map(url=>fs.readFileSync(path.join(__dirname,'dist',url)));
 assert.equal(road.toString('ascii',12,16),'VP8L');
 const size=road.readUInt32LE(21);
 assert.deepEqual([(size&16383)+1,((size>>>14)&16383)+1],[3075,720]);
 assert.equal(atlas.toString('ascii',12,16),'VP8L');
 const v=atlas.readUInt32LE(21);
 assert.deepEqual([(v&16383)+1,((v>>>14)&16383)+1],[640,1320]);assert.ok(v&(1<<28));
});

test('only visible eaves drop once per visit and heartbeat cuts off the crash',()=>{
 const {world,story,ready,run,hits,stops}=street();
 ready();
 const saved=JSON.stringify(world.p);
 const first=run(0,1);assert.ok(first.length);assert.notDeepEqual(first,run(0,80));
 assert.deepEqual(hits,['fire']);
 run(898,80);run(0,40);assert.deepEqual(hits,['fire','fire']);
 world.phase='heart';run(0,3);assert.equal(stops.at(-1),'heart');
 world.phase='silence';run(898,25);
 assert.equal(JSON.stringify(world.p),saved);
 story.arrive();run(0,40);assert.equal(hits.length,2);
 world.phase='fire';story.arrive();run(0,45);assert.equal(hits.length,3);
});

test('reduced motion holds fire frames steady and suppresses impact audio',()=>{
 const {ready,run,hits}=street(true);ready();
 const first=run(0,1);assert.ok(first.length);assert.deepEqual(run(0,52),first);
 run(898,55);assert.deepEqual(hits,[]);
});

test('each roof starts attached, falls in shot and remains down even with reduced motion',()=>{
 for(const reduced of [false,true]){
  const {art,ready,run,roofs,hits}=street(reduced);ready();
  run(1794,60);art.beginPan();
  for(const [view,size] of [[1794,108],[1150,129],[896,121]]){
   run(view,1);assert.ok(roofs.get(size)<320);
   let falling=false;
   for(let i=0;i<32;i++){
    run(view,1);
    if(roofs.get(size)>350&&roofs.get(size)<505)falling=true;
   }
   assert.ok(falling);assert.ok(roofs.get(size)>510);
  }
  run(1794,30);assert.ok(roofs.get(108)>510);
  assert.equal(hits.length,reduced?0:4);
 }
});
