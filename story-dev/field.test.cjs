'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function field(){
 const world=vm.createContext({MAPS:[],GROUND:574,WORLD:2000,p:{skills:{rock:1},x:220,y:574},
  spawn:x=>({x,alive:true}),mobs:[],ElinaHome:{},maxMP:()=>100,save(){},hud(){},msg(){}});
 for(const file of ['dist/maps/story-field.js','dist/maps/elina-yard.js','story.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),world,{filename:file});
 const story=vm.runInContext('Story',world);
 story.register(world.MAPS);
 function enter(place,id){
  world.p.map=story.ids[place];
  world.p.story={place,id,status:'ready',count:0};
  world.WORLD=world.MAPS[world.p.map].width;
  story.arrive();
 }
 return {world,story,enter};
}

test('only the two counters resolve, clear of quest speakers and portals',()=>{
 const {world,story,enter}=field();
 for(const [place] of story.scenes){
  enter(place,story.stages.find(q=>q.place===place).id);
  const shop=story.shopAt(922,574);
  if(!['camp','village'].includes(place)){assert.equal(shop,null);continue}
  assert.equal(shop.scene,place);
  assert.equal(shop.target,place==='camp'?'camp':'duncan');
  for(const dx of [-80,80])for(const dy of [-20,20])
   assert.equal(story.shopAt(shop.x+dx,shop.y+dy),shop);
  assert.equal(story.shopAt(841,574),null);
  assert.equal(story.shopAt(1003,574),null);
  assert.equal(story.shopAt(922,553),null);
  assert.ok(shop.x+shop.rangeX<world.WORLD-150-140);
  for(const q of story.stages.filter(q=>q.place===place)){
   world.p.story.id=q.id;
   assert.ok(story.marker()+134<shop.x-shop.rangeX);
  }
  world.p.x=shop.x;assert.equal(story.shopAt(),shop);
 }
});
test('each hunt uses a stable species, including reinforcements and the boss',()=>{
 const {story,world,enter}=field();
 const expected={grass:'grass_slime',stone:'grass_slime',rage:'grass_slime',skill:'grass_slime',
  hunt:'mushroom_slime',test:'crystal_slime',boss:'corrupted_crystal_slime'};
 for(const q of story.stages.filter(q=>['돌','처치'].includes(q.goal))){
  enter(q.place,q.id);story.accept(true);
  const first=world.mobs[0];
  assert.ok(first&&story.monsters[first.monsterId]);
  assert.equal(first.monsterId,expected[q.id]);assert.equal(!!first.storyBoss,q.id==='boss');
  first.alive=false;story.killed(first,q.goal==='돌'?'rock':'basic');
  assert.equal(world.p.story.count,1);
  assert.equal(world.mobs.length,Math.min(5,q.total-1));
  for(const m of [first,...world.mobs]){
   assert.equal(m.monsterId,expected[q.id]);assert.equal(m.source,'story');
  }
 }
});
test('manual summons never inherit story drop eligibility',()=>{
 const {story,world,enter}=field();
 for(const [place] of story.scenes){
  enter(place,story.stages.find(q=>q.place===place).id);
  story.summon(600);
  const mob=world.mobs.at(-1);
  assert.equal(mob.source,'debug');assert.ok(story.monsters[mob.monsterId]);
 }
});
test('homeYard is a separate flat map and the real entrance follows the prologue bounds',()=>{
 const {world,story,enter}=field();
 const {spawn,door,tree,rest,width}=world.MAPS[story.ids.homeYard].yard;
 assert.equal(story.ids.homeYard,story.ids.cave+1);
 assert.equal(story.stages.length,24);
 assert.equal(story.stages.find(s=>s.id==='dream').place,'home');
 assert.equal(world.MAPS[story.ids.homeYard].platforms.length,0);
 assert.ok(tree.x<spawn.x&&rest.left<=spawn.x-110&&rest.right>=spawn.x+110);
 assert.equal(door.x-spawn.x,1300);
 assert.equal(spawn.y,world.GROUND);assert.equal(door.y,world.GROUND);
 assert.ok(door.x+door.rangeX<width);
 assert.equal(door.to,'home');
 for(const sign of [-1,1]){
  assert.equal(door.contains({x:door.x+139*sign,y:door.y+20*sign}),true);
  assert.equal(door.contains({x:door.x+140*sign,y:door.y}),false);
  assert.equal(door.contains({x:door.x,y:door.y+21*sign}),false);
 }
 enter('homeYard','meal');
 assert.equal(story.marker(),null);assert.equal(story.exit(),undefined);
 assert.equal(story.shopAt(922,574),null);assert.equal(world.mobs.length,0);
});
test('director can opt into the yard without changing a saved character',()=>{
 const {world,story,enter}=field();
 world.H=720;world.cam=0;world.cameraForPlayer=()=>0;
 const director=vm.runInContext('StoryPrologue',world);
 enter('home','dream');
 const site=world.MAPS[story.ids.homeYard].yard.site;
 const before=JSON.stringify(world.p.story);
 director.connect(site);assert.equal(JSON.stringify(world.p.story),before);
 assert.equal(director.outside(),false);
 world.p.map=director.begin(world.p.story);story.arrive();
 assert.equal(world.p.story.id,'dream');assert.equal(director.outside(),true);
 assert.equal(world.p.x,site.spawn.x);assert.equal(world.p.y,site.spawn.y);
 assert.equal(director.doorX(),site.door.x);assert.equal(story.exit(),story.ids.home);
 assert.equal(story.marker(),null);
});

test('the peaceful street loads one panorama and does not also load the separate smithy',()=>{
 const requested=[];
 class Image{
  set src(path){requested.push(path)}
 }
 const w=vm.createContext({Image});
 for(const name of ['story-field','sunleaf'])vm.runInContext(
  fs.readFileSync(path.join(__dirname,'dist/maps',name+'.js'),'utf8'),w);
 const {village,field}=vm.runInContext('({village:SunleafVillage,field:StoryField})',w);
 assert.equal(requested.length,0);
 const map={storyId:'village',shop:field.shopFor('village',574),villageArt:village};
 const bundle=village.images();
 assert.equal(bundle.length,1);
 assert.equal(village.images()[0],bundle[0]);
 assert.equal(village.draw(null,0,0),false); // Still decoding.
 field.images(map);
 assert.deepEqual(requested,['assets/story/village.webp','assets/story/npcs/elina.webp']);
 field.images({storyId:'camp',shop:field.shopFor('camp',574)});
 assert.equal(requested.at(-1),'assets/story/shops/camp.webp');
 const data=fs.readFileSync(path.join(__dirname,'dist',requested[0]));
 // The windmill hub, water outlets and roof flues use source pixel positions.
 assert.equal(data.toString('ascii',12,16),'VP8 ');
 assert.equal(data.readUInt16LE(26)&16383,2115);
 assert.equal(data.readUInt16LE(28)&16383,744);
});

test('raid and ruins still use the original plate and StoryRaid roof coordinates',()=>{
 const frames=[],calls=[];
 const art=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/maps/sunleaf.js'),'utf8')+'\nSunleafVillage',{
  Image:class{naturalWidth=2115},StoryRaid:{village:(g,...args)=>calls.push(args)}
 });
 const ctx={save(){},restore(){},translate(){},drawImage(img,...args){frames.push(args)}};
 for(const id of ['fire','ruins'])assert.equal(art.draw(ctx,770,4,id),true);
 assert.deepEqual(calls,[[770,4,false],[770,4,true]]);
 assert.deepEqual(frames,[[0,0,2050,722],[0,0,2050,722]]);
});
