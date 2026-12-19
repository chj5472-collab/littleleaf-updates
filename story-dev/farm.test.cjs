'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function setup(){
 const loaded=[];
 const world=vm.createContext({
  MAPS:[],WORLD:1810,GROUND:574,mobs:[],ElinaHome:{},started:true,menuOpen:false,
  p:{x:220,y:574,story:{id:'farm',status:'ready',count:0}},
  Image:class{set src(url){loaded.push(url)}},
  bindings:{},keyName(){},msg(){},save(){},hud(){},spawn:x=>({x,alive:true})
 });
 world.window=world;world.activeCharacterSlot=0;
 for(const file of ['dist/gear/model.js','dist/gear/ledger.js','dist/maps/story-field.js','dist/maps/elina-yard.js','dist/maps/veron-farm.js','story.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),world,{filename:file});
 const story=vm.runInContext('Story',world);
 story.register(world.MAPS);
 world.p.map=story.ids.farm;
 story.arrive();
 return {world,story,loaded,art:world.MAPS[world.p.map].farmArt};
}

test('only the farm uses this renderer and loads each texture once on demand',()=>{
 const {world,art,loaded}=setup();
 assert.deepEqual(world.MAPS.filter(m=>m.farmArt).map(m=>m.storyId),['farm']);
 assert.equal(loaded.length,0);
 const slime={};
 assert.equal(art.actor(null,0,574,1),false);
 assert.deepEqual(loaded,['assets/story/npcs/veron.webp']);
 assert.equal(art.draw(null,0,1280,0,world.p.story),false);
 assert.equal(art.images(slime),art.images(slime));
 assert.equal(art.images().length,3);
 assert.equal(art.images()[2],slime);
 assert.deepEqual(loaded,['assets/story/npcs/veron.webp','assets/story/veron-farm.webp']);
 for(const url of loaded)assert.ok(fs.existsSync(path.join(__dirname,'dist',url)));
});

test('hoe, harvest targets, map re-entry and the following hunt agree with the visible beds',()=>{
 const {world,art,story}=setup(),{p}=world;
 assert.equal(story.marker(),480);
 story.accept(true);
 assert.equal(story.target(),null);
 assert.equal(art.picked(p.story),0);
 story.practice('farm');
 for(const [n,x] of [690,780,870,960,1050].entries()){
  assert.deepEqual([...story.target()],[x,574]);
  p.x=x;story.talk();
  p.map=story.ids.village;story.arrive();
  p.map=story.ids.farm;story.arrive();
  assert.equal(p.story.count,n+1);
  assert.equal(art.picked(p.story),n+1);
 }
 assert.equal(story.target(),null);
 p.story={id:'grass',status:'ready',count:0};
 story.accept(true);
 assert.equal(art.picked(p.story),5);
 assert.equal(world.mobs.length,5);
 assert.ok(world.mobs.every(m=>m.monsterId==='grass_slime'));
 assert.equal(art.picked({id:'fruit',history:{farm:true}}),5);
 assert.equal(art.picked({id:'farm',count:0,history:{farm:true}}),0);
 assert.equal(art.picked({id:'meal',count:3}),0);
});

test('a fresh village preloads Veron once and reuses his sprite without loading the farm',()=>{
 const {world,art,loaded,story}=setup();
 const map=world.MAPS[story.ids.village];
 const images=vm.runInContext('StoryField',world).images(map);
 const farmer=art.farmerImage();
 assert(images.includes(farmer));
 farmer.naturalWidth=188;
 let painted;
 assert(art.actor({save(){},translate(){},scale(){},drawImage(img){painted=img},restore(){}},448,574,1));
 assert.equal(painted,farmer);
 assert(!loaded.includes('assets/story/veron-farm.webp'));
 assert.equal(art.images()[1],farmer);
 assert.equal(loaded.filter(x=>x.endsWith('/veron.webp')).length,1);
});
