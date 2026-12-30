'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const jobs=fs.readFileSync(__dirname+'/dist/jobs-data.js','utf8');
const lab=fs.readFileSync(__dirname+'/lab.js','utf8').split('// Development journal')[0];

// Exercise the same loader that restores old level-40 unlocks before F8 opens.
function replay(job,secondJob,id,level,rank,target){
 const p={job,secondJob,level,xp:57,story:{journal:{}},equipment:{},jobSkills:{[id]:rank}};
 const noop=()=>{},off=()=>false;
 const c={p,started:true,activeCharacterSlot:0,SKILLS:{},skillBudget:()=>0,StoryTrial:{active:off},
  isQiMaster:off,isWildcard:off,isBreaker:off,initializeStats:noop,initializeSeasonCrownState:noop,
  maxMP:()=>260,restoreCharacterQuickbar:noop,prepareChangedPlayerArt:noop,refreshMenus:noop};
 c.window=c;
 vm.runInNewContext(jobs,c);
 c.maxHP=()=>210;
 vm.runInNewContext(lab,c);
 c.initJobState();
 const before=p.jobSkills[id];
 assert(c.LeafCareerLab.level(target));
 const after=p.jobSkills[id];
 c.initJobState();
 return [before,after,p.jobSkills[id],p.xp];
}
for(const row of [['archer','heavyArcher','siegeMarch'],['archer','shadowArcher','shadowLegion'],['mage','yokai','nightParade']]){
 test('F8 retains a legacy '+row[2]+' without granting it to new saves',()=>{
  for(const lv of [40,45,49]){
   assert.deepEqual(replay(...row,lv,1,lv),[1,1,1,57]);
   assert.deepEqual(replay(...row,lv,0,lv),[0,0,0,57]);
  }
  assert.deepEqual(replay(...row,45,1,49),[1,1,1,0]);
  assert.deepEqual(replay(...row,45,1,39),[1,0,0,0]);
 });
}
test('F8 still clips ranks gated by the new level and keeps current quest minimums',()=>{
 for(const [n,r] of [[47,0],[48,1],[49,1],[50,2],[52,3]]){
  assert.deepEqual(replay('mage','druid','druidSun',60,5,n),[5,r,r,0]);
 }
 assert.deepEqual(replay('mage','druid','druidWorldTree',50,1,49),[1,0,0,0]);
 assert.deepEqual(replay('warrior','darkKnight','abyssJudgment',50,1,49),[1,0,0,0]);
});
