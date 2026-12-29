'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm'),fs=require('node:fs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const read=f=>fs.readFileSync(root+'/'+f+'.js','utf8');
const optional={skip:!fs.existsSync(root+'/game.js')||!fs.existsSync(root+'/yokai.js')};
function setup(cape='mantle_unbound',mp=10000,level=50){
 let src=read('game');
 for(const [file,from,to] of require('./rules.json'))if(file==='game.js'){
  assert.equal(src.split(from).length,2,from);
  src=src.replace(from,()=>to);
 }
 const hit=src.slice(src.indexOf('function damageMob('),src.indexOf('function launchRock('));
 const tick=src.match(/if\(typeof updateYokaiEffects==='function'\)[^;]+;/)[0];
 const parade=src.match(/if\(action.kind==='nightParade'\)[^;]+;/)[0];
 const sounds=[];
 const p={job:'mage',secondJob:'yokai',hp:500,mp,level,dir:1,x:100,y:574,map:0,coins:0,story:{},
  equipment:{weapon:'orb',armor:false},jobSkills:{foxSummon:1,goblinSummon:1,kamaitachi:1,crowSummon:1,samgwi:1,nightParade:1,inkScroll:1}};
 const target={alive:true,hp:100000,maxHP:100000,x:165,y:574};
 const c={p,mobs:[target],target,custom:{gender:'female'},floats:[],started:true,menuOpen:'inventory',activeCharacterSlot:0,
  WORLD:1500,GROUND:574,platforms:[],action:null,jobCooldowns:{},leafSound:{play:x=>sounds.push(x)},vortexScale:1,isBreaker:()=>false,
  segmentCrossesMonster:()=>true,monsterHitHeight:()=>80,maxMP:()=>10000,maxHP:()=>500,basicPower:()=>100,
  playUltimateCutin(){},hud(){},save(){return true},refreshMenus(){},Image:class{async decode(){}},performance};
 c.window=c;vm.createContext(c);
 const run=code=>vm.runInContext(code,c);
 for(const file of ['jobs-data','yokai-art','yokai'])run(read(file));
 run('maxHP=()=>500;basicPower=()=>100;Math.random=()=>.99;');
 for(const file of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options'])
  run(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'));
 const row=run('StoryLedger').session(p,0).model.receive(cape);
 assert.ok(c.LeafFirstJob.equip(p,0,'cape',row.uid));c.menuOpen=null;
 run(hit+';function step(dt){'+tick+'} function night(previousElapsed){'+parade+'}');
 const loss=code=>{const hp=target.hp;run(code);return +(hp-target.hp).toFixed(6)};
 return {run,loss,p,sounds,c,target};
}
const orb="hitYokaiTarget({amount:100,vx:1,group:{members:new Set()}},target)";
test('Lv.34 kamaitachi · all 15 strikes receive skill bonus. Orb projectiles during the cast do not.',optional,()=>{
 for(const [cape,mp,scale] of [['mantle_unbound',10000,1.07],['mantle_vowelspring',7030,1.12],['mantle_vowelspring',7029,1]]){
  const {run,loss,p,sounds,c}=setup(cape,mp,34);
  assert.ok(run('castKamaitachi()'));
  assert.equal(p.mp,mp-30);
  const ticks=loss('for(let i=0;i<130;i++)step(.016);');
  assert.equal(loss(orb),100);
  const tail=loss('for(let i=0;i<270;i++)step(.016);');
  assert.ok(Math.abs(ticks+tail-15*50*scale)<.0001);
  assert.equal(c.floats.length,16);
  assert.ok(sounds.includes('weaselCut'));
  assert.equal(sounds.filter(k=>k==='hit').length,1);
  assert.equal(sounds.filter(k=>k==='yokaiImpact').length,1);
 }
});
test('Autonomous fox, goblin and crow attacks · skill gear applies, original sound cues stay intact',optional,()=>{
 for(const [cast,cue] of [["castFoxCommand('foxSummon')",'foxScratchA'],['castGoblin()','gobThump'],['castCrow()','crowPin']]){
  const {run,loss,sounds,c}=setup();
  const control=setup('mantle_vowelspring',6500);
  assert.ok(run(cast));assert.ok(control.run(cast));
  const advance='for(let i=0;i<250;i++)step(.016);';
  const unboosted=control.loss(advance);
  assert.ok(unboosted>0);
  assert.ok(Math.abs(loss(advance)-unboosted*1.07)<.0001,cast);
  assert.deepEqual(sounds,control.sounds);
  assert.ok(sounds.includes(cue),cast+' '+sounds);
  assert.ok(!sounds.includes('hit'));
  assert.ok(c.floats.length>0);
  assert.equal(loss(orb),100);
 }
});
test('Samgwi, night parade, ink and nested error recovery keep the orb separate',optional,()=>{
 const {run,loss,sounds}=setup('mantle_vowelspring');
 assert.ok(run("castFoxCommand('foxSummon')&&castGoblin()&&castCrow()&&startSamgwi()"));
 assert.equal(loss('for(let i=0;i<10;i++)step(.1);'),336);
 assert.ok(sounds.includes('yokaiLaunch'));
 assert.ok(run('startNightParade()'));
 assert.equal(loss('action.elapsed=1.86;night(1.83)'),168);
 assert.equal(loss('action.elapsed=7.66;night(7.64)'),2016);
 assert.ok(sounds.includes('gobCrash'));
 const ink=setup('mantle_vowelspring');
 assert.ok(ink.run('castInkScroll()'));
 assert.equal(ink.loss('for(let i=0;i<120;i++)step(.016)'),56);
 assert.equal(ink.sounds.filter(k=>k==='inkPulse').length,1);
 assert.equal(ink.sounds.filter(k=>k==='hit').length,0);
 assert.throws(()=>run("runYokaiSkill(()=>runYokaiSkill(()=>{throw Error('stop')}))"),/stop/);
 assert.equal(loss(orb),100);
});

