'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function play(){
 const p={job:'warrior',secondJob:'darkKnight',level:60,story:{journal:{firstSkillVersion:2}},jobSkills:{},
  equipment:{weapon:'greatsword',armor:false},skills:{},map:0,hp:800,mp:500,coins:5000};
 const noop=()=>{},c=vm.createContext({started:true,activeCharacterSlot:0,p,
  StoryTrial:{active:()=>false},Story:{ids:{finale_0_0:0,caldeonCity:1}},
  MAPS:[{min:30,finale:{chapter:0,stage:0}},{min:10}],menuOpen:'character',
  LeafWindhaven:{list:()=>[]},LeafChapter:{total:1},LeafJobChapters:{paths:{warrior:[],mage:[]}},
  Image:class{async decode(){}},SKILLS:{},FIGHTER_TIMINGS:{},skillBudget:()=>0,
  isQiMaster:()=>false,isBreaker:()=>false,isWildcard:()=>false,initializeStats:noop,
  initializeSeasonCrownState:noop,restoreCharacterQuickbar:noop,prepareChangedPlayerArt:noop,
  save:()=>true,hud:noop,refreshMenus:noop,resetCardTempo:noop,loadMap:i=>p.map=i});
 c.window=c;
 const run=s=>vm.runInContext(s,c);
 const source=f=>fs.readFileSync(path.join(__dirname,f+'.js'),'utf8');
 run(source('dist/jobs-data'));
 run(source('dist/jobs').split('function advanceJob(')[0]);
 c.maxMP=()=>500;c.maxHP=()=>800;
 for(const f of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','stomp'])
  run(source('dist/gear/'+f));
 run(source('lab').split('// Development journal')[0]);
 const api=c.LeafFirstJob,lab=c.LeafCareerLab;
 const model=()=>run('StoryLedger.session(p,0).model');
 const wear=id=>{
  const row=model().receive(id);assert(row,id);
  assert(api.equip(p,0,api.get(id).slot,row.uid));
  return row;
 };
 return {p,c,api,lab,wear,model};
}
test('F8 직업 전환 · 직업 전용 장비를 가방으로 돌려보내고 공용 부위와 기존 조합은 보존한다',()=>{
 const {p,api,lab,wear,model}=play();
 const hat=wear('warrior_basic_30_hat'),cape=wear('shared_vampire_cape'),blade=wear('warrior_basic_30_greatsword');
 assert.equal(api.preset(p,0,0,'store','null'),'');
 const before=JSON.stringify(p.gear.firstPresets);
 assert(lab.second('druid',60,true));model();
 assert.equal(p.equipment.weapon,'staff');
 assert.equal(p.gear.firstEquipped.weapon,undefined);
 assert.equal(p.gear.firstEquipped.hat,undefined);
 assert.equal(p.gear.firstEquipped.cape,cape.uid);
 assert.equal(api.load(p).items.cape.id,cape.itemId);
 assert.equal(JSON.stringify(p.gear.firstPresets),before);
 assert.equal(api.preset(p,0,1,'store','null'),'');
 assert(lab.second('darkKnight',60,true));model();
 assert.equal(api.preset(p,0,0,'apply',JSON.stringify(p.gear.firstPresets[0])),'');
 assert.equal(p.gear.firstEquipped.hat,hat.uid);
 assert.equal(p.gear.firstEquipped.weapon,blade.uid);
});
test('F8 레벨 하향 · 사용할 수 없는 원정 장비를 착용으로 잠그지 않는다',()=>{
 const {p,api,lab,wear,model}=play();
 const pieces=api.craftPool(p,60),weapon=wear(pieces.find(i=>i.slot==='weapon').id),pants=wear(pieces.find(i=>i.slot==='pants').id);
 assert(lab.level(30));model();
 assert.equal(p.equipment.weapon,'greatsword');
 assert(!api.equipped(p,weapon));assert(!api.equipped(p,pants));
 assert.equal(p.gear.inventory.length,2);
 assert.equal(api.preset(p,0,0,'store','null'),'');
});
