'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const world=vm.createContext({p:{level:1,xp:0,coins:17},MAPS:[],mobs:[],GROUND:574,
  ElinaYard:{id:'homeYard',scene:['homeYard','앞뜰',0,2172]},ElinaHome:{},StoryField:{shopFor(){},monsters:{}},
  StoryRewards:{show(){}},save(){},hud(){},msg(){},maxHP:()=>90,maxMP:()=>80,
  xpToNextLevel:l=>l*50});
 world.gainXP=x=>{const p=world.p;p.xp+=x;if(p.xp>=p.level*50)p.xp-=p.level++*50};
 const s=vm.runInContext(fs.readFileSync(__dirname+'/story.js','utf8')+'\nStory',world);
 s.register(world.MAPS);
 return {s,world}
}
test('quest XP reaches each milestone and receipts survive a save round trip',()=>{
 const {s,world}=setup(),p=world.p;
 p.story={id:'dream',items:[]};
 let coins=p.coins;
 for(const q of s.stages){
  assert.equal(p.level,q.lv);assert.equal(p.story.id,q.id);
  p.map=s.ids[q.place];p.story.status='active';p.story.count=q.total;
  s.complete();coins+=5*q.lv;
  assert.equal(p.coins,coins);
  p.story=JSON.parse(JSON.stringify(p.story));
  assert.ok(p.story.history[q.id]);
 }
 s.complete();assert.equal(p.coins,coins);assert.equal(p.level,10);
 assert.equal(p.story.status,'done');assert.ok(p.story.loss)
});
test('force and replay cannot mint a second reward',()=>{
 const {s,world}=setup(),p=world.p;p.map=s.ids.home;
 const reset=()=>p.story={id:'dream',status:'active',count:0,items:[],history:p.story?.history};
 reset();s.complete(true);assert.equal(p.coins,17);assert.equal(p.xp,0);
 reset();s.complete();reset();s.complete();
 assert.equal(p.coins,22);assert.equal(p.xp,12);
});
