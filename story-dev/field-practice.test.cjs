'use strict';
const vm=require('node:vm'),fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict');
const code=new vm.Script(fs.readFileSync(__dirname+'/dist/events/practice.js','utf8'));
const starters=[["darkKnight","crossfire"],["bladeDancer","bladeFlurry"],["paladin","holySword"],["elementalMaster","emberBloom"],["druid","druidLinkBeam"],["scholar","constellation"],["yokai","foxSummon"],["shadowArcher","shadowEnchant"],["heavyArcher","siegeMode"],["mechanic","laserArm"],["qigong","qiWave"],["wildcard","cardSnap"],["breaker","deadBolt"]];
function start(secondJob='darkKnight',id='crossfire'){
 const entry={step:1},finale={chapter:0,books:[entry]},p={level:30,secondJob,map:0,jobSkills:{[id]:1},story:{journal:{finale}},hp:200,mp:80,potions:5};
 const c={p,started:true,activeCharacterSlot:0,menuOpen:false,Story:{paused:false},jobCooldowns:{},action:null,
  advancementSkills:()=>[id],keyboardControl:()=> 'job5',bindings:{job5:'KeyV'},keyName:k=>k.slice(-1),controlOnKey:k=>Object.keys(c.bindings).find(i=>c.bindings[i]===k),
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
