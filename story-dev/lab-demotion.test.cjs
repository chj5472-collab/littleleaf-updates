'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/lab.js','utf8').split('// Development journal')[0];
function play({job='warrior',arrived=job,step=17,registered=false}={}){
 const noop=()=>{},w={arrivedJob:arrived,destinationJob:arrived,passageJob:arrived,farewellJob:arrived,
  palaceStep:step,cityIntro:true,gatePermit:true,broomEquipped:false,academyDust:31,rabbitKills:{clover:15,fluff:15},
  patrol:{stage:9,count:0,paid:{clover:true}}};
 const springs={active:registered?{spring_caldeon:true}:{},last:registered?'spring_caldeon':'spring_windhaven'};
 const j={windhaven:w},p={map:0,story:{chapter:1,journal:j,springs},job,secondJob:job?'darkKnight':null,level:job?30:9,xp:0,coins:800,skills:{}};
 const c={p,started:true,activeCharacterSlot:0,StoryTrial:{active:()=>false},Story:{ids:{windhaven:1,wind:2}},MAPS:[{min:30},{min:5},{min:1}],
  SKILLS:{},skillBudget:()=>0,initJobState:noop,jobSkillIds:()=>[],isBreaker:()=>false,initializeStats:noop,initializeSeasonCrownState:noop,
  maxHP:()=>90,maxMP:()=>30,restoreCharacterQuickbar:noop,prepareChangedPlayerArt:noop,refreshMenus:noop,resetCardTempo:noop,
  loadMap:id=>p.map=id,jobCooldowns:{},jobEvents:[],jobFX:[],guardTime:0,selectedJob:null,skillTab:null};
 c.window=c;vm.runInNewContext(src,c);
 return {w,j,p,level:c.LeafCareerLab.level};
}
for(const n of [1,9])for(const registered of [false,true])test('Lv.'+n+' F8 demotion reopens the academy route with registered spring '+registered,()=>{
 const {w,p,j,level}=play({registered}),springs=JSON.stringify(p.story.springs);
 assert(level(n));assert.equal(p.job,null);assert.equal(p.secondJob,null);
 assert.equal(p.map,n===1?2:1);assert.equal(w.palaceStep,0);assert.equal(w.cityIntro,false);assert.equal(w.gatePermit,false);
 assert.equal(w.academyDust,undefined);assert.equal(w.rabbitKills,undefined);assert.equal(w.passageJob,'warrior');
 assert.equal(j.labPatrolPaid.clover,true);assert.equal(p.coins,800);assert.equal(JSON.stringify(p.story.springs),springs);
});
test('Already demoted F8 save can reboard at ten',()=>{
 const {w,p,level}=play({job:null,arrived:'warrior'});p.map=1;assert(level(10));assert.equal(w.palaceStep,0);assert.equal(w.passageJob,'warrior');
});
test('F8 changes leave real trainees, other ships and invalid requests alone',()=>{
 for(const [opts,n] of [[{job:null,arrived:'warrior',step:16},10],[{job:null,arrived:'mage'},10],[{},61],[{},0],[{},30]]){
  const {w,level}=play(opts),before=JSON.stringify(w);level(n);assert.equal(JSON.stringify(w),before);
 }
});
