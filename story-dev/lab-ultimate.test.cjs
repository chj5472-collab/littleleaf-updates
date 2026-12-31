'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/lab.js','utf8').split('// Development journal')[0];
const cases=[
 ['warrior','darkKnight','abyssJudgment','abyssJudgmentQuest'],
 ['mage','druid','druidWorldTree','worldTreeQuest'],
 ['archer','heavyArcher','siegeMarch','siegeMarchQuest'],
 ['archer','shadowArcher','shadowLegion','shadowLegionQuest']
];
function run([job,secondJob,skill,legacy]=cases[0],level=53){
 const j={finale:{chapter:0,books:[{step:1,first:7}]},mastery:{[skill]:13,other:4},labFirstId:'mastery:'+skill};
 const p={level,job,secondJob,xp:83,map:73,coins:211,story:{journal:j},jobSkills:{[skill]:0,old:2},[legacy]:13,directKeys:true};
 const noop=()=>{},calls=[];
 const c={p,started:true,activeCharacterSlot:1,StoryTrial:{active:()=>false},
  LeafJobChapters:{debugPlans:()=>({mastery:[{secondJob,skill,legacy}]})},advancementSkills:()=>[skill],
  JOBS:{[job]:{advancements:{[secondJob]:{}}}},JOB_SKILLS:{[skill]:{questOnly:true,max:1,min:50}},
  SKILLS:{},skillBudget:()=>0,initJobState:noop,jobSkillIds:()=>[],isBreaker:()=>false,initializeStats:noop,
  initializeSeasonCrownState:noop,maxHP:()=>500,maxMP:()=>350,restoreCharacterQuickbar:noop,
  prepareChangedPlayerArt:noop,refreshMenus:noop,learnedQuickSkill:key=>calls.push(key),worldTreeAssets:()=>calls.push('tree'),
  bindings:{job6:'KeyH',job10:null},DEFAULT_BINDINGS:{job10:null},validKey:()=>true,keyboardControl:()=> 'job10'};
 c.window=c;
 const plans=c.LeafJobChapters;
 vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/job-chapters.js','utf8'),c);
 c.LeafJobChapters={...plans,bindMastery:c.LeafJobChapters.bindMastery};
 vm.runInNewContext(source,c);
 return {j,p,c,calls,grant:()=>c.LeafCareerLab.grantUltimate(skill)};
}
for(const row of cases)test(row[1]+' F8 learns only the active quest ultimate once without moving or paying rewards',()=>{
 const {p,c,j,grant,calls}=run(row),[,,skill,legacy]=row;
 const prior=JSON.stringify(j.finale);
 assert.equal(c.LeafCareerLab.ultimate().learned,false);
 assert(grant());assert.equal(p[legacy],null);assert.equal(p.jobSkills[skill],1);
 assert.deepEqual([p.jobSkills.old,p.level,p.xp,p.map,p.coins],[2,53,83,73,211]);
 assert.equal(JSON.stringify(j.finale),prior);assert.equal(j.labFirstId,undefined);
 assert.deepEqual(j.mastery,{[skill]:20,other:4});
 assert.equal(c.LeafCareerLab.ultimate().learned,true);
 assert.equal(grant(),false);
 assert.deepEqual(calls,skill==='druidWorldTree'?[skill,'tree']:[skill]);
 assert.deepEqual(c.bindings,{job6:'KeyH',job10:'KeyE'});
});
test('F8 applies the skill minimum only to a lower level, preserving unrelated pins and assigned keys',()=>{
 for(const n of [30,49,50,60]){
  const {j,p,c,grant}=run(cases[1],n);j.labFirstId='another';c.bindings.job10='KeyY';
  assert(grant());assert.equal(p.level,Math.max(50,n));assert.equal(p.xp,n<50?0:83);
  assert.equal(j.labFirstId,'another');assert.equal(c.bindings.job10,'KeyY');
 }
});
test('F8 does not replace occupied keys or migrate a legacy quick bar',()=>{
 for(const direct of [true,false]){
  const {c,grant,p}=run();p.directKeys=direct;
  if(direct)Object.assign(c.bindings,{job7:'KeyE',job8:'KeyW',job9:'KeyC'});
  const before=JSON.stringify(c.bindings);assert(grant());assert.equal(JSON.stringify(c.bindings),before);
 }
});
test('F8 refuses non-quest, stale picker, other career, trial, no save and loading before changing level',()=>{
 for(const edit of [c=>c.p.secondJob=null,c=>c.p.job='other',c=>c.p.secondJob='paladin',
  c=>c.StoryTrial.active=()=>true,c=>c.activeCharacterSlot=null,c=>c.leafLoading=true,
  c=>c.JOB_SKILLS.abyssJudgment.questOnly=false,c=>c.advancementSkills=()=>[],c=>c.p.level=29,
  c=>c.p.story.journal=null]){
  const {p,c,calls,grant}=run(cases[0],30);edit(c);const before=JSON.stringify(p);
  assert.equal(grant(),false);assert.equal(JSON.stringify(p),before);assert.deepEqual(calls,[]);
 }
 const {p,c}=run(cases[0],30);assert.equal(c.LeafCareerLab.grantUltimate('shadowLegion'),false);assert.equal(p.level,30);
});

test('F8 궁극기 습득 뒤 지정된 키가 없으면 현재 스킬창 열기 방법을 표시',()=>{
 const lab=fs.readFileSync(__dirname+'/lab.js','utf8');
 const fn=lab.slice(lab.indexOf(' function ultimateKey('),lab.indexOf(' function prepareCareer('));
 const bindings={job10:null,skills:'KeyK'};
 const help=vm.runInNewContext('(()=>{'+fn+';return ultimateKey})()',{
  bindings,keyboardControl:()=> 'job10',controlOnKey:k=>Object.keys(bindings).find(i=>bindings[i]===k),
  keyName:code=>code.slice(3)
 });
 assert.equal(help(),'K → 퀵슬롯 배치');
 bindings.skills='KeyJ';assert.equal(help(),'J → 퀵슬롯 배치');
 bindings.skills=null;assert.equal(help(),'스킬창 → 퀵슬롯 배치');
 bindings.job10='KeyH';assert.equal(help(),'단축키 H');
});

test('F8 keeps the original slot and a separate pre-ultimate snapshot through cancellation, rollback and save errors',()=>{
 const file=fs.readFileSync(__dirname+'/lab.js','utf8');
 const methods=file.slice(file.indexOf(' const pointKey='),file.indexOf(' function ultimateKey('));
 const slot='char0',backup=slot+'-f8-restore',skill='siegeMarch';
 const mem=new Map(),status={};let limited=false,allow=true,n=0,refuse=false,denied=0;
 const g={p:{level:12,story:{},job:'archer',coins:700,jobSkills:{}},custom:{name:'하늘'},
  localStorage:{
   getItem:key=>mem.get(key)??null,
   setItem(key,val){if(refuse){denied++;throw Error('full')}if(limited&&key===backup)throw Error('storage full');mem.set(key,val)},
   removeItem:key=>mem.delete(key)
  },
  full:()=>true,canEdit:()=>true,activeCharacterSlot:0,characterSlotKey:i=>'char'+i,
  panel:{open:true},close(){},el:()=>status,confirm:()=>allow,
  crypto:{randomUUID:()=>'token-'+(++n)},console:{error(){}},
  save(){try{g.localStorage.setItem(slot,JSON.stringify({p:g.p,custom:g.custom}));return true}catch{return false}},
  readCharacterSlot:()=>JSON.parse(mem.get(slot)),
  activateCharacterSlot(){Object.assign(g,g.readCharacterSlot())},
  LeafCareerLab:{ultimate:()=>({skill,name:'공성 행진',learned:!!g.p.jobSkills[skill]})},
  msg(){},prepareChangedPlayerArt(){},refreshMenus(){},hud(){}
 };
 const {change,undo,checkpoint}=vm.runInNewContext('(()=>{'+methods+';return {change,undo,checkpoint}})()',g);
 change(()=>{g.p.level=30;g.p.secondJob='heavyArcher';return true});
 g.p.coins-=50;g.p.potions=10;
 const original=mem.get(backup);
 const grant=()=>{g.p.level=50;g.p.jobSkills[skill]=1;return true};
 limited=true;change(grant,skill);limited=false;
 assert.match(status.textContent,/저장 공간/);assert.equal(g.p.level,30);assert.equal(mem.get(backup),original);
 change(()=>{grant();return false},skill);assert.equal(g.p.level,30);assert.equal(mem.get(backup),original);
 // Both the post-change save and the old checkpoint write are rejected.
 // The main slot still contains the exact pre-grant state.
 change(()=>{refuse=true;return grant()},skill);refuse=false;
 assert.equal(denied,2);assert.equal(g.p.level,30);assert(!g.p.jobSkills[skill]);
 assert.equal(checkpoint().p.level,12);assert.equal(checkpoint(skill),undefined);
 assert(g.save());assert(!g.readCharacterSlot().p.jobSkills[skill]);
 change(grant,skill);
 assert.equal(checkpoint().p.level,12);assert.equal(checkpoint(skill).p.level,30);assert.equal(g.p.level,50);
 assert.equal(checkpoint('shadowLegion'),undefined);
 g.activeCharacterSlot=1;assert.equal(checkpoint(skill),undefined);g.activeCharacterSlot=0;
 g.custom.name='다른 캐릭터';assert.equal(checkpoint(skill),undefined);g.custom.name='하늘';
 g.p.secondJob='shadowArcher';assert.equal(checkpoint(skill),undefined);g.p.secondJob='heavyArcher';
 allow=false;undo(true);assert.equal(g.p.level,50);allow=true;
 undo(true);assert.equal(g.p.level,30);assert.equal(g.p.potions,10);assert.equal(g.p.coins,650);
 assert.equal(checkpoint(skill),undefined);assert.equal(checkpoint().p.level,12);
 undo();assert.equal(g.p.level,12);assert.equal(g.p.coins,700);assert.equal(checkpoint(),undefined);
});
