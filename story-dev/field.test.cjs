'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function field(){
 const world=vm.createContext({MAPS:[],GROUND:574,WORLD:2000,p:{skills:{rock:1},x:220,y:574},
  spawn:x=>({x,alive:true}),mobs:[],ElinaHome:{},maxMP:()=>100,save(){},hud(){},msg(){}});
 for(const file of ['dist/maps/story-field.js','story.js'])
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
