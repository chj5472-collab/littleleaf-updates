'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const world=vm.createContext({p:{level:1,xp:0,coins:17},MAPS:[],WORLD:2000,spawn:x=>({x,alive:true}),mobs:[],GROUND:574,
  ElinaYard:{id:'homeYard',scene:['homeYard','앞뜰',0,2172]},ElinaHome:{},StoryField:{shopFor(){},monsterId(){},monsters:{}},
  StoryRewards:{show(){}},keyName:x=>x,bindings:{talk:'Space'},save(){},hud(){},msg(){},maxHP:()=>90,maxMP:()=>80,
  xpToNextLevel:l=>l*50});
 world.gainXP=x=>{const p=world.p;p.xp+=x;if(p.xp>=p.level*50)p.xp-=p.level++*50};
 world.window=world;world.activeCharacterSlot=0;
 for(const file of ['model','ledger'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),world);
 const s=vm.runInContext(fs.readFileSync(__dirname+'/story.js','utf8')+'\nStory',world);
 s.register(world.MAPS);
 return {s,world}
}
test('quest XP reaches each milestone and receipts survive a save round trip',()=>{
 const {s,world}=setup(),p=world.p;
 p.story={id:'dream',items:[]};
 let coins=p.coins;
 for(const q of s.stages){
  assert.ok(p.level>=q.lv,q.id);assert.equal(p.story.id,q.id);
  p.map=s.ids[q.place];p.story.status='active';p.story.count=q.total;
  if(q.id==='test'){
   p.story.count=0;s.arrive();
   for(let i=0;i<79;i++){
    const m=world.mobs[0];m.alive=false;s.killed(m,'basic');
   }
   assert.equal(p.level,10);assert.equal(p.story.count,1);
  }
  const rate={patrol:2,drill:4,hunt:4,watch:4}[q.id];
  if(rate)world.gainXP(rate*q.total);
  const before=p.level;
  s.complete();coins+=5*(['fruit','stone'].includes(q.id)?2:q.lv);
  if(q.id==='drill'){
   assert.equal(p.level,7);assert.equal(p.story.id,'hunt');
  }else if(q.lv>=5)assert.equal(p.level,before);
  if(rate&&q.id!=='drill'){
   assert.equal(p.story.history[q.id].xp,15*q.lv);
   assert.equal(p.story.status,'training');
   if(q.id==='patrol')assert.equal(p.xp,218);
   s.complete();
   let extra=0;
   while(p.story.status==='training'){
    assert(++extra<200);
    const m=world.mobs[0];m.alive=false;s.killed(m,'basic');
   }
   assert.equal(extra,[16,13,11,10][q.lv-5]);
  }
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
test('practice actions gate harvest and NPC reports across saves',()=>{
 const {s,world}=setup(),p=world.p;
 for(const id of ['farm','stat']){
  if(id==='stat')s.stages.push({id,place:'training',total:1}); // Archived lesson contract.
  const q=s.stages.find(x=>x.id===id);
  p.map=s.ids[q.place];p.story={id,status:'active',count:0,items:[]};
  assert.ok(s.lesson());assert.equal(s.target(),null);
  s.complete();s.practice('other');assert.equal(p.story.id,id);assert.ok(s.lesson());
  s.practice(id);p.story=JSON.parse(JSON.stringify(p.story));s.practice(id);
  assert.equal(s.lesson(),undefined);
  if(id==='farm')assert.ok(s.target());else assert.equal(p.story.count,1);
  assert.equal(p.gear,undefined);
 }
});

test('the dagger lesson waits for manual equip after re-entry',()=>{
 const {s,world}=setup(),p=world.p;
 p.map=s.ids.village;p.story={id:'knife',status:'ready',count:0,items:[]};
 s.accept(true);
 const uid=p.story.knifeUid;
 assert.ok(uid);assert.equal(p.gear.inventory.length,1);
 s.practice('knife');
 world.p=JSON.parse(JSON.stringify(p));s.arrive();
 assert.ok(s.lesson());assert.equal(world.p.story.count,0);
 assert.equal(world.p.story.knifeUid,uid);assert.equal(world.p.gear.inventory.length,1);
 assert.ok(s.wearKnife(uid));
 assert.equal(s.lesson(),undefined);
 assert.equal(world.p.story.count,1);assert.equal(world.p.gear.equipped.blade,uid);
});

test('old active comparison is repaired once, including with a full bag and no nearby shop',()=>{
 const {s,world}=setup(),p=world.p;
 p.map=s.ids.training;p.story={id:'gear',status:'active',count:0,items:[]};
 const m=world.LeafEquipment.create({player:p,slot:0});
 for(let i=0;i<50;i++)m.receive('iron_dagger');
 s.arrive();s.arrive();s.practice('gear');
 assert.equal(p.story.count,0);assert.equal(p.gear.inventory.length,52);
 assert.deepEqual([...p.gear.inventory.slice(-2)].map(r=>r.itemId),['iron_dagger','steel_hunting_knife']);
 assert(p.gear.inventory.slice(-2).every(r=>!r.pending&&!r.options.length));
 assert.equal(p.coins,17);
});
