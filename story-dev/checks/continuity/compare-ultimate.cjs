'use strict';
// Run from story-dev. Compare mentor quest and F8 skill data after a JSON round trip.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {world,flush}=require(process.cwd()+'/second-sim.cjs');
const jobs=fs.readFileSync('dist/jobs-data.js','utf8'),lab=fs.readFileSync('lab.js','utf8').split('// Development journal')[0];
const fighters=fs.readFileSync('dist/fighter.js','utf8').match(/^function is(?:QiMaster|Wildcard|Breaker)\(\).*$/gm).join('\n');
function setup(job,secondJob,level){
 const c=world(job);const noop=()=>{};
 Object.assign(c,{StoryTrial:{active:()=>false},learnedQuickSkill:noop,initializeStats:noop,initializeSeasonCrownState:noop,restoreCharacterQuickbar:noop,SKILLS:{},skillBudget:()=>0});
 for(const chapter of [4,5])for(const stage of [0,1]){
 const key='finale_'+chapter+'_'+stage;
 c.Story.ids[key]=c.MAPS.push({storyId:key,finale:{chapter,stage}})-1;
 }
 Object.assign(c.p,{job,secondJob,level,map:c.Story.ids.finale_4_0,x:1190,equipment:{},jobSkills:{}});
 vm.runInContext(jobs+'\n'+fighters+'\nthis.defs={JOBS,JOB_SKILLS}',c);
 c.maxHP=()=>300;
 vm.runInContext(lab,c);
 return c;
}
(async()=>{
const ca=setup('mage','druid',50);
let n=0,k=0;
for(const job of ['warrior','mage','archer','fighter']){
 for(const second of Object.keys(ca.defs.JOBS[job].advancements)){
  n++;
  const c=setup(job,second,30),lab=c.LeafCareerLab,sk=c.advancementSkills().filter(id=>c.defs.JOB_SKILLS[id]?.questOnly);
  const q=lab.ultimate();
  assert.deepEqual([...sk],q?[q.skill]:[]);
  console.log(job,second,q?.skill||'-');
  if(!q)continue;
  k++;
  const id=q.skill;
  c.initJobState();
  assert(lab.grantUltimate(id));assert.equal(c.p.level,50);
  const a=setup(job,second,50),j=a.LeafJobChapters;
  a.initJobState();const before=a.advancementPoints();
  assert(j.speak());await flush();a.p.map=a.Story.ids.finale_4_1;
  for (let i=0;i<20;i++){a.mobs=[{alive:false,finale:true,paid:true}];assert(j.masteryKill(a.mobs[0]))}
  a.p.map=a.Story.ids.finale_5_0;assert(j.speak());await flush();
  for (const route of [a,c]){
   route.p=JSON.parse(JSON.stringify(route.p));route.initJobState();
   assert.equal(route.p.jobSkills[id],1);assert.equal(route.p.story.journal.mastery[id],20);
   assert.equal(route.p[q.legacy],null);assert.equal(route.advancementPoints(),before);
   assert.equal(route.LeafCareerLab.ultimate().learned,true);
   assert.equal(route.LeafJobChapters.log().find(row=>row.id==='mastery:'+id).status,'completed');
  }
  console.log('  F8 and mentor: rank, journal, SP, normalized state pass');
 }
}
assert.equal(n,13);assert.equal(k,4);
})();
