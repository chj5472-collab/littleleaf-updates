'use strict';
// Use the shipped reset button and class tables. In particular, job7 may
// denote either a promotion default or a later SP purchase, depending on class.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const base=process.env.LEAF_TEST_DIST||path.join(__dirname,'../overlay/dist');
const read=name=>fs.readFileSync(path.join(__dirname,'dist',name+'.js'),'utf8');
const game=require('./patch.cjs')(base)['game.js'];
const fighter=fs.readFileSync(path.join(base,'fighter.js'),'utf8');
function part(s,start,end){
 const i=s.indexOf(start),j=s.indexOf(end,i+1);
 assert(i>=0&&j>i,start);return s.slice(i,j);
}
function setup(){
 const button={},panel={classList:{contains:()=>false,add(){}}},saves=[];
 const c=vm.createContext({p:{},SKILLS:{},FIGHTER_TIMINGS:{},selectedQuickSkill:null,
  $:id=>id==='resetBindings'?button:panel,clearHeldInputs(){},refreshMenus(){},hud(){},
  save(){saves.push({...c.bindings});return true}});
 c.window=c;
 const run=src=>vm.runInContext(src,c);
 run(read('jobs-data'));
 run(fighter.split('\n').filter(s=>/^function is(Breaker|QiMaster|Wildcard)\(/.test(s)).join('\n'));
 for(const file of ['gear/crescent','gear/volley','gear/stomp','events/job-chapters'])run(read(file));
 run(part(game,'const FIXED_BINDINGS','function defaultQuickbar'));
 run(part(game,'const jobSkillSets=','const needsRock='));
 run(game.split('\n').find(s=>s.startsWith('const validKey=')));
 run(part(game,'function keyboardControl','function enableDirectKeys'));
 run(part(read('ui'),"$('resetBindings').onclick=","$('menuBackdrop').addEventListener"));
 run(read('gear/skills'));
 function promote(job,secondJob){
  c.p={job,secondJob,level:30,directKeys:true,equipment:{},skills:{},jobSkills:{},
   story:{hotbar:{basic:true,potion:true},journal:{firstSkillVersion:2}}};
  c.initJobState();
  c.bindings=run('({...DEFAULT_BINDINGS})');
  c.menuOpen='secondJob';c.LeafStarterKeys();c.menuOpen='settings';
  return c.p;
 }
 return {c,button,saves,run,promote};
}
test('explicit key reset restores the promotion layout for all thirteen classes in a single save',()=>{
 const {c,button,saves,run,promote}=setup();
 let count=0;
 for(const job of ['warrior','mage','archer','fighter']){
  for(const second of run('Object.keys(JOBS.'+job+'.advancements)')){
   const p=promote(job,second),original={...c.bindings};
   const starters=c.advancementSkills().filter(k=>p.jobSkills[k]&&run('JOB_SKILLS.'+k+'.type')==='active');
   assert(starters.length>0,second);
   for(const k of starters){
    const ctrl=c.keyboardControl(k);
    assert(original[ctrl],second+' '+k);
    c.bindings[ctrl]=null;
   }
   c.LeafStarterKeys();
   for(const k of starters)assert.equal(c.bindings[c.keyboardControl(k)],null,'manual clear '+k);
   // Additional skills bought later must not shift the reset layout.
   p.level=60;
   for(const k of c.advancementSkills())if(!run('JOB_SKILLS.'+k+'.questOnly'))p.jobSkills[k]=1;
   const before=JSON.stringify(p.jobSkills);
   button.onclick();
   assert.deepEqual({...c.bindings},original,second);
   assert.equal(saves.length,++count);assert.deepEqual(saves.at(-1),original);
   assert.equal(JSON.stringify(p.jobSkills),before);
  }
 }
 assert.equal(count,13);
});
test('explicit reset restores learned quest keys alongside starters without teaching a new skill',()=>{
 const {c,button,saves,promote}=setup();
 for(const [job,second,id] of [['warrior','darkKnight','abyssJudgment'],['mage','druid','druidWorldTree'],
  ['archer','heavyArcher','siegeMarch'],['archer','shadowArcher','shadowLegion']]){
  const p=promote(job,second),ctrl=c.keyboardControl(id);
  p.level=50;button.onclick();
  assert.equal(c.bindings[ctrl],null);assert.equal(p.jobSkills[id],0);
  p.jobSkills[id]=1;c.LeafJobChapters.bindMastery(id);
  const original={...c.bindings};
  assert.equal(original[ctrl],'KeyH');
  c.bindings[ctrl]='KeyJ';button.onclick();
  assert.deepEqual(saves.at(-1),original);
  assert.equal(p.jobSkills[id],1);
 }
});
test('loading the enhancement leaves old layouts intact and reset works before promotion',()=>{
 const {c,button,saves,promote}=setup();
 const p=promote('archer','mechanic');
 c.bindings.job7='KeyJ';p.directKeys=false;
 c.LeafStarterKeys();c.LeafResetJobKeys();
 assert.equal(c.bindings.job7,'KeyJ');assert.equal(saves.length,0);
 p.secondJob=null;button.onclick();
 assert.equal(p.directKeys,true);assert.equal(saves.length,1);
 assert.equal(c.bindings.job7,null);assert.equal(c.bindings.job6,'KeyR');
});
