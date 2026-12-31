'use strict';
const vm=require('node:vm'),fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
const code=new vm.Script(fs.readFileSync(__dirname+'/dist/events/practice.js','utf8'));
const starters=[["darkKnight","crossfire"],["bladeDancer","bladeFlurry"],["paladin","holySword"],["elementalMaster","emberBloom"],["druid","druidLinkBeam"],["scholar","constellation"],["yokai","foxSummon"],["shadowArcher","shadowEnchant"],["heavyArcher","siegeMode"],["mechanic","laserArm"],["qigong","qiWave"],["wildcard","cardSnap"],["breaker","deadBolt"]];
function start(secondJob='darkKnight',id='crossfire'){
 const entry={step:1},finale={chapter:0,books:[entry]},p={level:30,secondJob,map:0,jobSkills:{[id]:1},story:{journal:{finale}},hp:200,mp:80,potions:5};
 const c={p,started:true,activeCharacterSlot:0,menuOpen:false,Story:{paused:false},jobCooldowns:{},action:null,
  advancementSkills:()=>[id],keyboardControl:()=> 'job5',bindings:{job5:'KeyV',basic:'KeyX',skills:'KeyK'},keyName:k=>k.slice(-1),controlOnKey:k=>Object.keys(c.bindings).find(i=>c.bindings[i]===k),
  MAPS:[{finale:{chapter:0,stage:1}},{finale:{chapter:0,stage:0}}],JOB_SKILLS:{[id]:{name:'기술',type:'active'}},
  n:0,save(){c.receipt=JSON.parse(JSON.stringify(c.p));c.n++},hud(){},msg(x){c.message=x},
  use:()=>{c.p.mp--;return true},castJobSkill(id){return c.use(id)}};
 c.window=c;vm.createContext(c);code.runInContext(c);return {c,p,entry,finale};
}
for(const [job,id] of starters)test(job+' first field · rebound key, award once on success and persist',()=>{
 const {c,p,entry}=start(job,id);const hint=c.LeafPractice.hint;
 assert.match(hint().heading,/^V ·/);assert(hint().detail.length>0);
 c.bindings.job5='KeyH';assert.match(hint().heading,/^H ·/);
 c.bindings.job5=null;assert.match(hint().heading,/키 배정/);
 p.jobSkills[id]=0;assert.match(hint().heading,/배우기/);p.jobSkills[id]=1;
 c.bindings.job5='KeyJ';assert(c.castJobSkill(id));
 assert.equal(entry.practice.skill,id);assert.equal(p.potions,13);assert.equal(c.n,1);assert(!hint());
 c.p=JSON.parse(JSON.stringify(c.receipt));assert(!hint());assert(c.castJobSkill(id));assert.equal(c.p.potions,13);assert.equal(c.n,1);
});
test('first field · no award from preview, failed, unlearned, stale or full-bag casts',()=>{
 for(const before of [c=>c.secondJobTestVisit={},c=>c.MAPS[0].finale.grove=true,c=>c.p.map=1,
   c=>c.p.story.journal.finale.chapter=1,c=>c.p.story.journal.finale.books[0].step=0,
   c=>c.p.story.journal.finale.ended=true,c=>c.p.hp=0,c=>c.p.level=29,c=>c.p.jobSkills={},
   c=>c.Story.paused=true,c=>c.menuOpen=true,c=>c.jobCooldowns.crossfire=1,c=>c.advancementSkills=()=>[],
   c=>c.use=()=>false,c=>c.use=()=>true,c=>c.use=()=>{c.activeCharacterSlot++;c.p.mp--;return true},
   c=>c.use=()=>{c.p.map++;c.p.mp--;return true},c=>c.use=()=>{c.p=JSON.parse(JSON.stringify(c.p));c.p.mp--;return true},
   c=>c.p.potions=992]){
  const {c,entry}=start();before(c);const n=c.p.potions;c.castJobSkill('crossfire');
  assert.equal(entry.practice,undefined,String(before));assert.equal(c.p.potions,n);assert.equal(c.n,0);
 }
 const {c,p}=start();p.potions=991;assert(c.castJobSkill('crossfire'));assert.equal(p.potions,999);
});
test('first field · flight start and free modes count once, releasing them does not',()=>{
 for(const [job,id] of [['scholar','broomFlight'],['scholar','scholarFairy'],['heavyArcher','siegeMode']]){
  const {c,p}=start(job,id);
  c.use=()=>{c.action=null;c.scholarFlight=false;return true};c.castJobSkill(id);assert.equal(p.potions,5);
  c.use=()=>{c.action={kind:id};c.scholarFlight=true;return true};c.castJobSkill(id);assert.equal(p.potions,13);
 }
});

test('binding hints follow the actual opener and never fill an empty key',()=>{
 for(const [job,first,follow] of [['yokai','foxSummon','foxGather'],['elementalMaster','emberBloom','elementBurst']]){
  const {c,p}=start(job,first),hint=c.LeafPractice.hint;
  c.JOB_SKILLS[follow]={name:'연계',type:'active'};p.jobSkills[follow]=1;
  c.advancementSkills=()=>[follow,first];c.keyboardControl=id=>id===first?'job7':id===follow?'job5':'job3';
  const before=c.bindings={basic:'KeyX',skills:'KeyJ',job5:'KeyE',job7:null};
  assert.match(hint().heading,/기술 키 배정/);assert.match(hint().detail,/^J .*퀵슬롯 배치/);
  assert.equal(before.job7,null);
  c.bindings.job7='KeyU';assert.match(hint().heading,/^U ·/);
  c.bindings.job7=null;c.bindings.skills=null;assert.match(hint().detail,/스킬 창/);
  if(job==='elementalMaster'){
   c.JOB_SKILLS.fireball={name:'파이어볼',type:'active'};p.jobSkills.fireball=1;c.bindings.job3='KeyD';
   assert.match(hint().heading,/^E ·/);assert.match(hint().detail,/파이어볼\(D\)/);
  }else{
   c.fox={};assert.match(hint().heading,/^E ·/);
  }
 }
});
test('card snap first points to the bound basic attack and respects alternate sources',()=>{
 const {c,p}=start('wildcard','cardSnap'),hint=c.LeafPractice.hint;
 assert.match(hint().detail,/기본 공격\(X\)/);
 c.bindings.basic=null;assert.equal(hint().heading,'기본 공격 키 배정');
 c.mobs=[{alive:true,cardStacks:2}];assert.match(hint().heading,/^V ·/);
 assert.match(hint().detail,/카드가 꽂힌 적/);
 c.mobs[0].alive=false;
 c.JOB_SKILLS.cardSpin={type:'active',name:'스핀'};p.jobSkills.cardSpin=1;
 c.advancementSkills=()=>['cardSnap','cardSpin'];c.bindings.job6='KeyJ';c.keyboardControl=id=>id==='cardSpin'?'job6':'job5';
 assert.match(hint().heading,/^J · 스핀/);
});
test('the optional first-use exercise stays open until the report and is closed after it',()=>{
 const {entry,c}=start();
 for(const step of [undefined,NaN,1.5,0,6]){
  entry.step=step;assert(!c.LeafPractice.hint());assert(c.castJobSkill('crossfire'));assert(!entry.practice);
 }
 entry.step=5;assert(c.LeafPractice.hint());assert(c.castJobSkill('crossfire'));assert.equal(entry.practice.amount,8);
});
test('failed storage undoes only the 8 bottles and permits one retry',()=>{
 const {entry,c,p}=start(),save=c.save;
 c.save=()=>false;c.use=()=>{p.mp-=20;c.jobCooldowns.crossfire=2;return true};
 assert(c.castJobSkill('crossfire'));assert.equal(p.mp,60);assert.equal(c.jobCooldowns.crossfire,2);
 assert.equal(p.potions,5);assert(!Object.hasOwn(entry,'practice'));assert.match(c.message,/저장 실패/);
 assert(c.LeafPractice.hint());c.save=save;c.jobCooldowns.crossfire=0;
 assert(c.castJobSkill('crossfire'));assert.equal(p.potions,13);assert.equal(entry.practice.amount,8);
 assert.equal(c.receipt.potions,13);assert.equal(c.n,1);assert(!c.LeafPractice.hint());
});
