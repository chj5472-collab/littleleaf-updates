'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const base=f=>read('../overlay/dist/'+f);
let game=base('game.js');
for(const [file,from,to] of require('./rules.json')){
 if(file==='game.js')game=game.replace(from,()=>to);
}
const table=[
 ['warrior','darkKnight','crossfire','흑염십자참'],
 ['warrior','bladeDancer','bladeFlurry','섬광 연참'],
 ['warrior','paladin','holySword','홀리 소드'],
 ['mage','elementalMaster','emberBloom','익스플로젼'],
 ['mage','druid','druidLinkBeam','태양꽃 광선'],
 ['mage','scholar','constellation','별자리 잇기'],
 ['mage','yokai','foxSummon','구미호 소환'],
 ['archer','shadowArcher','shadowEnchant','그림자 화살'],
 ['archer','heavyArcher','fiveVolley','오연사'],
 ['archer','mechanic','laserArm','자동조준 레이저 암'],
 ['fighter','qigong','qiWave','기공파'],
 ['fighter','wildcard','cardSnap','카드 스냅'],
 ['fighter','breaker','deadBolt','데드 볼트']
];
const make=(secondJob,...names)=>{
 const [job]=table.find(r=>r[1]===secondJob);
 return {job,secondJob,level:60,hp:100,jobSkills:Object.fromEntries(names.map(id=>[id,1]))};
};
const c=vm.createContext({
 floats:[],holyState:{casts:new Map()},StoryLedger:{criticalHit:()=>false},isBreaker:()=>c.p.secondJob==='breaker',
 LeafFinale:{absorb:(m,n)=>m.protected?0:n,killed(m){m.paid=true}},
 leafSound:{play(){}},clearElementalStatuses(){},offerSoul(){},invalidateDruidLinkMonster(){},offerDruidFertilizer(){},
 monsterDeathDuration(){return 1},LeafFieldRescue:{contact(m,k,twin,summon){
  m.calls++;m.mark=c.LeafRescueSkills.match(c.p,k,twin,summon);
  assert.ok(m.hp<m.before);
  assert.ok(!m.paid);
 }}
});
c.window=c;
for(const f of [base('jobs-data.js'),read('dist/gear/volley.js'),read('dist/gear/crescent.js'),
 read('dist/events/rescue-skills.js'),'this.def=JOB_SKILLS;this.careers=JOBS;',
 game.slice(game.indexOf('function damageMob('),game.indexOf('function launchRock('))])vm.runInContext(f,c);
const {match,hint}=c.LeafRescueSkills;
const hit=(p,k,{origin=null,twin=false,summon=false,scope,damage=2,extra={}}={})=>{
 c.p=p;
 const m={alive:true,before:10,hp:10,finale:true,x:0,y:0,calls:0,...extra};
 const apply=()=>c.damageMob(m,k,1,damage,0,false,0,twin,origin);
 if(summon)c.runYokaiSkill(apply);
 else if(scope)c.scopedArrow(scope,apply);
 else apply();
 return m;
};

for(const [job,second,id,label] of table)test(second+' · learned skill, actual HP loss, siblings excluded',()=>{
 const p=make(second,id);
 assert.ok(c.careers[job].advancements[second]);
 assert.equal(c.def[id].min,30);
 assert.equal(c.def[id].name,label);
 assert.ok(hint(p).includes(label)&&hint(p).includes('별표'));
 let m;
 if(second==='yokai')m=hit(p,'basic',{summon:true});
 else if(second==='shadowArcher')m=hit(p,'arrow',{scope:'shadeSeeker'});
 else if(second==='heavyArcher')m=hit(p,'arrow',{origin:id});
 else m=hit(p,id);
 assert.equal(m.calls,1);
 assert.equal(m.mark,label);
 assert.equal(m.hp,8);
 for(const source of ['basic','punch','bolt','arrow','piercing','burn','lightning','rock','twinShot','fireball','earthQuake','arrowRain'])
  assert.equal(match(p,source),'',source);
 for(const [,other] of table){
  if(other===second)continue;
  assert.equal(match(make(other,id),id),'');
 }
 p.jobSkills[id]=0;
 assert.equal(hint(p),'');
 assert.equal(match(p,id),'');
});
test('Lv.22 attacks follow the base job and require an invested point',()=>{
 const shared={warrior:'crescentSlash',mage:'lightningChain',archer:'fanShot'};
 for(const [job,second] of table){
  for(const [baseJob,id] of Object.entries(shared)){
   const p=make(second,id);
   const expected=baseJob===job?c.def[id].name:'';
   assert.equal(c.def[id].min,22);
   assert.equal(match(p,id),expected);
   assert.equal(hint(p).length>0,!!expected);
   p.jobSkills[id]=0;
   assert.equal(match(p,id),'');
  }
 }
});
test('damage owners survive the delay until the projectile lands and never leak into ordinary shots',()=>{
 const heavy=make('heavyArcher','fiveVolley','lockOn','chargeShot','siegeMode','bombArrow','twinShot');
 const shadow=make('shadowArcher','spiralVolley','shadowEnchant','moonHunt','abyssPiercer','crowStrike','shadowLegion','piercingShot');
 for(const id of ['fiveVolley','lockOn','chargeShot','siegeMode']){
  assert.ok(game.includes("rescueSkill:'"+id+"'"));
  assert.equal(hit(heavy,'arrow',{origin:id}).mark,c.def[id].name);
 }
 assert.ok(game.includes('!!r.twin,r.rescueSkill)'));
 assert.ok(game.includes('scopedArrow(r.kind,advanceShadeSeeker,r,dt)'));
 for(const [scope,id] of [['spinArrow','spiralVolley'],['shadeSeeker','shadowEnchant']]){
  assert.equal(hit(shadow,'arrow',{scope}).mark,c.def[id].name);
 }
 for(const scope of ['moonHunt','abyssPiercer','crowStrike','shadowLegion']){
  assert.ok(game.includes("scopedArrow('"+scope+"'"));
  assert.equal(hit(shadow,'piercing',{scope}).mark,c.def[scope].name);
 }
 assert.equal(hit(shadow,'piercing').mark,'');
 assert.equal(hit(shadow,'arrow').mark,'');
 assert.equal(hit(heavy,'arrow',{twin:true}).mark,'');
 assert.equal(hit(heavy,'arrow').mark,'');
 assert.equal(hit(heavy,'bombArrow').mark,'폭탄 화살');
});
test('summons and persistent attacks use their own sources, not the last key pressed',()=>{
 const p=make('yokai','foxSummon','foxGather','inkScroll');
 assert.equal(hit(p,'basic',{summon:true}).mark,'구미호 소환');
 assert.equal(hit(p,'basic').mark,'');
 assert.equal(hit(p,'burn',{summon:true}).mark,'');
 p.jobSkills.goblinSummon=1;
 assert.equal(hit(p,'basic',{summon:true}).mark,'요괴술');
 assert.equal(match(make('yokai','foxGather'),'basic',false,true),'');
 assert.equal(hit(make('mechanic','laserArm'),'basic',{summon:true}).mark,'');
 for(const [job,id,k] of [
  ['paladin','holyShard','holyShardBurst'],['paladin','archangel','celestialWave'],['paladin','archangel','archJudgment'],
  ['druid','druidRafflesia','rafflesiaPoison'],['druid','druidGarden','druidGarden'],
  ['scholar','giantStar','giantMeteor'],['wildcard','hiddenHand','ricochetCard'],
  ['mechanic','royalTitan','royalTitan'],['mechanic','clockNest','clockNest'],['breaker','homingMissile','homingMissile']
 ]){
  assert.equal(match(make(job,id),k),c.def[id].name);
  assert.equal(match(make(job),k),'');
 }
});
test('only actual living patrol damage is credited, including the final blow',()=>{
 const p=make('darkKnight','crossfire');
 for(const extra of [{alive:false},{protected:true},{boss:true},{finale:false}])
  assert.equal(hit(p,'crossfire',{extra}).calls,0);
 assert.equal(hit(p,'crossfire',{damage:0}).calls,0);
 const dead=hit(p,'crossfire',{damage:50});
 assert.equal(dead.calls,1);
 assert.ok(dead.paid);
 assert.equal(dead.mark,'흑염십자참');
});
test('safety against incomplete slots, malformed skill ids, and controls that never deal damage',()=>{
 for(const a of [undefined,{}, {job:'fighter',secondJob:'breaker'},make('yokai','foxGather','inkScroll'),
  make('scholar','broomFlight','scholarFairy'),make('druid','druidRain'),{...make('darkKnight','crossfire'),job:'mage'}]){
  assert.equal(hint(a),'');
  for(const id of [null,'__proto__','constructor','toString','crossfire','foxGather','broomFlight','druidRain'])
   assert.equal(match(a,id),'');
 }
});


 // Execute the original attack handlers with graphics / sound stubbed out.
 // Position the fox at its first claw frame, and the laser exactly when due.
 const section=(file,first,after)=>{
  const src=base(file),i=src.indexOf(first),j=src.indexOf(after,i+1);
  assert.ok(i>=0&&j>i,file);
  return src.slice(i,j);
 };
 const target=x=>({x,y:550,alive:true,hp:100,before:100,calls:0,finale:true});
test('native fox scratch, stationary laser, and a split arrow actually arrive through the patrol hook',()=>{
 const marked=target(220);
 Object.assign(c,{mobs:[marked],activeCharacterSlot:0,monsterHitHeight:()=>86,
  updateFoxShots(){},yokaiSummonPower:()=>10,yokaiLiveTarget:m=>m.alive,yokaiFactor:()=>1,
  segmentCrossesMonster:()=>true,fx(){},addPlayerProjectile(r){c.shot=r}});
 vm.runInContext(section('yokai.js','function updateFox(dt)','function drawFox()')+
  section('archer.js','function updateLaserArm(dt)','function drawLaserArm()')+
  section('jobs.js','function shadeTargets(','function volleyTurns(')+
  section('jobs.js','function advanceShadeSeeker(','function advanceApparition('),c);
 c.p={...make('yokai','foxSummon'),x:208,map:2};
 c.fox={target:marked,slot:0,map:2,owner:c.p,x:203,y:550,age:1,wait:0,swing:.12,dir:1};
 assert.ok(game.includes('runYokaiSkill(updateYokaiEffects,dt)'));
 c.runYokaiSkill(c.updateFox,.02);
 assert.equal(marked.mark,'구미호 소환');
 assert.equal(marked.calls,1);
 assert.equal(hit(c.p,'basic').mark,'');
 c.p=make('mechanic','laserArm');
 c.laserArm={x:60,y:550,dir:1,age:.79,next:.8,lifetime:5,power:10};
 vm.runInContext('const laserInterval=.8,laserRange=480;',c);
 c.updateLaserArm(.02);
 assert.equal(marked.mark,'자동조준 레이저 암');
 assert.equal(marked.calls,2);
 c.p=make('shadowArcher','shadowEnchant');
 const original=target(190);
 c.mobs=[original,marked];
 c.splitShadowArrow({amount:10,dir:1},original);
 assert.equal(c.shot.target,marked);
 c.scopedArrow(c.shot.kind,c.advanceShadeSeeker,c.shot,.05);
 assert.equal(marked.mark,'그림자 화살');
 assert.equal(marked.calls,3);
 assert.equal(original.calls,0);
 assert.equal(hit(c.p,'arrow').mark,'');
});

test('native hit handlers for the other ten starters, including a stored volley and a delayed tether',()=>{
 // The test supplies collision geometry, timing and targets, not the damage
 // type. Run the original handler for each class through the patched damageMob.
 const rays=[];
 Object.assign(c,{crossfireHitScale:1.5,fieldArtScale:{player:.85},holyAttackScale:2,holyBurst(){},
  monsterHitHalfWidth:()=>24,monsterHitHeight:()=>86,segmentCrossesMonster:()=>true,
  emberSeekSpeed:400,elementAimY:m=>m.y-43,queueElementFx(){},applyElementalStatus(){},
  druidLinkLastTickSound:0,druidLinkEndpointsValid:()=>true,druidLinkTargetPoint:m=>m,growthRain:0,druidLinkCue(){},
  tickStarWhales(){},tickFairy(){},tickScholarSpells(){},tickTailStars(){},tailFollowers:[],gatherTailStars(){},
  siegeAim:()=>({angle:0,level:true}),shoot(kind,dir,amount,info){rays.push({kind,dir,amount,...info})},
  qiWaveGrowth:()=>1,jobFX:[],fx(){},fighterTargets:()=>c.mobs,basicPower:()=>4});
 vm.runInContext(section('jobs.js','function advanceCrossfire(','function tickBombArrow(')+
  base('blade-flurry.js')+
  section('paladin.js','function advanceHoly(','function tickHoly(')+
  section('mage.js','function advanceEmberSeeker(','function drawEmberBloomFrame(')+
  section('druid-link.js','function advanceDruidLinkTether(','function updateDruidLink(')+
  section('mage.js','function tickConstellation(','function drawScholarSkillPose(')+
  section('fighter.js','function updateQiWave(','function updateQiOrb(')+
  section('jobs.js','function applyJobSkill(','function moveBackstep(')+
  section('fighter.js','function advanceBreakerSkill(','function drawIronGrab(')+
  game.slice(game.indexOf('function applyHit('),game.indexOf('function skillLocksMovement(')),c);
 const handle={
  darkKnight:()=>c.advanceCrossfire({x:168,y:505,dir:1,life:1,targets:new Set(),amount:1},.05),
  bladeDancer:()=>c.advanceBladeFlurry({dir:1,elapsed:.96,power:1},0),
  paladin:()=>c.advanceHoly({kind:'holySword',ticks:0,elapsed:.61,struck:new Set(),dir:1,power:1},0),
  elementalMaster:m=>c.advanceEmberSeeker({target:m,x:m.x,y:m.y-43,angle:0,travel:.2,life:1,trailTime:0,trail:[],amount:1,index:0},.01),
  druid:m=>c.advanceDruidLinkTether({a:m,b:target(400),ticks:0,nextTick:.4,bornAt:0,dir:1,power:1,settings:{tetherDuration:3,tickInterval:.4}},.41),
  scholar:m=>{c.constellationTrails=[{age:0,dir:1,amount:1,points:[{m}]}];c.tickConstellation(.19)},
  heavyArcher:m=>{
   c.applyHit({kind:'fiveVolley',dir:1,rank:1});
   assert.equal(rays.length,5);
   for(const r of rays)c.damageMob(m,r.kind,r.dir,r.amount,0,false,0,!!r.twin,r.rescueSkill);
  },
  qigong:()=>c.updateQiWave({startLife:1,life:1,hits:new Set(),x:160,y:510,vx:400,dir:1,amount:1},.2),
  wildcard:m=>{m.cardStacks=1;c.applyJobSkill({kind:'cardSnap',dir:1})},
  breaker:()=>c.advanceBreakerSkill({kind:'deadBolt',dir:1,rank:1,power:1,elapsed:.28},0)
 };
 for(const [,second,id,label] of table){
  if(!handle[second])continue;
  c.p={...make(second,id),x:160,y:550};
  const m=target(221);
  c.mobs=[m];
  handle[second](m);
  assert.ok(m.hp<100,second);
  assert.equal(m.mark,label,second);
 }
});

test('피난길 안내는 단축키를 지정한 스킬을 우선하고, 바꾼 키를 다시 읽는다',()=>{
 const p=make('heavyArcher','fiveVolley','fanShot');
 const ctx={JOB_SKILLS:c.def,activeJobSkills:()=>['fiveVolley','fanShot'],
  bindings:{job1:null,job2:'KeyB'},keyName:k=>k.slice(3)};
 ctx.window=ctx;
 ctx.controlOnKey=k=>Object.keys(ctx.bindings).find(id=>ctx.bindings[id]===k);
 vm.runInNewContext(read('dist/events/rescue-skills.js'),ctx);
 const suggestion=ctx.LeafRescueSkills.hint;
 assert(suggestion(p).startsWith('[B] 부채살 사격'));
 ctx.bindings.job1='KeyJ';
 assert(suggestion(p).startsWith('[J] 오연사'));
 assert.equal(match(p,'fanShot'),'부채살 사격');
});
