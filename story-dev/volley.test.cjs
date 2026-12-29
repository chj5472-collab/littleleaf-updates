'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const base=n=>fs.readFileSync(__dirname+'/../overlay/dist/'+n,'utf8');
const gear=n=>fs.readFileSync(__dirname+'/dist/gear/'+n,'utf8');
function boot(job,dir,weapon){
 const mage=job==='mage',id=mage?'lightningChain':'fanShot';
 const p={job,level:22,x:900,y:450,hp:160,mp:100,map:1,jobSkills:{[id]:5},equipment:{weapon},dir};
 const c=vm.createContext({p,mobs:[],action:{kind:id,elapsed:0,dir},leafSound:{play(){}},custom:{gender:'female'},
  monsterHitHeight:m=>m.h,monsterHitHalfWidth:m=>m.w,basicPower:()=>100,
  fieldArtScale:{player:.85},crossbowHeights:{piercingShot:[335,343]},
  boltCastOrigin:d=>({x:p.x+30*d,y:p.y-52}),orbCastFrame:()=>1,
  damageMob(m,k,d,n){m.hits.push([k,d,n]);m.alive=false}
 });
 c.window=c;
 const game=base('game.js');
 vm.runInContext(base('jobs-data.js')+';this.def=JOB_SKILLS;this.old=activeJobSkills();'+
  game.slice(game.indexOf('function segmentCrossesMonster('),game.indexOf('\n}',game.indexOf('function segmentCrossesMonster('))+2),c);
 vm.runInContext(gear('volley.js')+';this.active=activeJobSkills();',c);
 c.basicPower=()=>100;
 const add=(x,y=0,h=80,w=22)=>{let m={x:p.x+x*dir,y:p.y+y,h,w,hits:[],alive:true};c.mobs.push(m);return m};
 const fx=c.LeafVolley;
 const step=dt=>{fx.tick(dt);if(c.action){c.action.elapsed+=dt;fx.step(c.action);if(c.action.elapsed>=c.action.duration)c.action=null}};
 const run=hz=>{for(let i=0;i<2*hz;i++)step(1/hz)};
 return {id,c,p,add,fx,step,run};
}
for(const [job,kits] of [['mage',['staff','spellbook','orb','distanceStaff','broom']],['archer',['longbow','shortbow','crossbow']]]){
 for(const kit of kits)test(job+' '+kit+' · Lv.22, mirrored releases, frame gaps and one hit per distinct target',()=>{
  for(const dir of [-1,1])for(const hz of [10,30,144]){
   const {id,c,add,run,fx}=boot(job,dir,kit),mage=job==='mage';
   const d=c.def[id];assert.deepEqual([d.min,d.max,d.cd,d.mp],[22,5,5,18]);
   assert.deepEqual([...c.active],[...c.old,id]);
   assert.equal(fx.pose(c.action).kind,mage?'magicBolt':'piercingShot');
   const group=Array.from({length:8},(_,i)=>add(80+i*76)),back=add(-400);
   run(hz);
   for(const [i,m] of group.entries())assert.deepEqual(m.hits,i<(mage?6:5)?[[id,dir,350]]:[]);
   assert.equal(back.hits.length,0);
  }
 });
 test(job+' · no lingering damage across a new map, character, death or reset',()=>{
  for(const change of [b=>b.p.map++,b=>b.p.hp=0,b=>b.c.p={...b.p},b=>b.fx.reset()]){
   const b=boot(job,1,kits[0]),first=b.add(190),next=b.add(420);
   b.step(job==='mage'?.25:.40);change(b);b.run(60);
   assert.equal(first.hits.length,job==='mage'?1:0);
   assert.equal(next.hits.length,0);
  }
 });
}
test('chain · nearby ledges, jump range cutoff, dead and repeated targets excluded',()=>{
 const {add,run,c}=boot('mage',1,'orb');
 const line=[add(110),add(140,-180),add(345,-230)],far=add(730,-230),corpse=add(90);
 corpse.alive=false;c.damageMob=m=>m.hits.push(1);run(60);
 assert.deepEqual([...line,far,corpse].map(m=>m.hits.length),[1,1,1,0,0]);
});
test('fan · all five trajectories reach different ledges and share a target cap',()=>{
 for(const d of [-1,1]){
  const {add,run,c}=boot('archer',d,'shortbow');
  const line=[0,-.28,.28,-.56,.56].map(s=>add(540,-51+500*s+20,40,12));
  const miss=[add(540,385,30,12),add(-55,0,88,16),add(780)];
  c.damageMob=m=>m.hits.push(1);run(12);
  assert.deepEqual([...line,...miss].map(m=>m.hits.length),[1,1,1,1,1,0,0,0]);
 }
});
test('a living boss cannot take five overlapping arrows or self-chain',()=>{
 for(const [job,w] of [['mage','spellbook'],['archer','longbow']]){
  const {add,run,c}=boot(job,-1,w),boss=add(145,20,200,66);
  c.damageMob=m=>m.hits.push(1);run(30);assert.equal(boss.hits.length,1);
 }
});

test('Fan Shot uses one charge on the hand anchor, preserving the normal piercing glow',()=>{
 const {c,fx}=boot('archer',1,'crossbow');
 const points=[],green=[],g={};
 c.LeafVolleyArt={charge(...args){green.push(args)}};
 const wrapped=fx.bowCharge((...args)=>points.push(args));
 const pose={kind:'fanShot',elapsed:.1,impactAt:.2};
 wrapped(g,fx.pose(pose),.5,'blue',46,-120);
 assert.deepEqual(green,[[g,23,-60,.5,false,3]]);assert.equal(points.length,0);
 const normal={kind:'piercingShot'};
 wrapped(g,normal,.5,'blue',18,-80);
 assert.deepEqual(points,[[g,normal,.5,'blue',18,-80]]);assert.equal(green.length,1);
});

function hitModel(c){
 let game=base('game.js');
 for(const [name,a,b] of require('./rules.json'))if(name==='game.js')game=game.replace(a,()=>b);
 const start=game.indexOf('function monsterHitHeight('),end=game.indexOf('function segmentCrossesMonster(');
 assert(start>0&&end>start);
 c.MAPS=[{},{}];vm.runInContext(game.slice(start,end),c);
}
test('airborne fan crosses a road guardian torso and misses above the head in either direction',()=>{
 for(const dir of [-1,1])for(const kit of ['longbow','shortbow','crossbow'])for(const hz of [12,60,144]){
  const {p,c,run,add}=boot('archer',dir,kit);hitModel(c);
  const boss=Object.assign(add(180,124),{roadBoss:true});
  const over=Object.assign(add(180,240),{roadBoss:true}),small=add(180,124);
  assert.equal(c.monsterHitHeight(boss),128);assert.equal(c.monsterHitHalfWidth(boss,128),59);
  const other={roadBoss:true,harvest:{def:{height:123,half:44}}};
  assert.equal(c.monsterHitHeight(other),123);assert.equal(c.monsterHitHalfWidth(other,123),44);
  run(hz);
  assert.deepEqual([boss,over,small].map(m=>m.hits.length),[1,0,0],kit+' '+hz);
 }
});
test('one heavy bomb per fan, shared area damage and no second explosion on a later enemy',()=>{
 for(const dir of [-1,1])for(const miss of [false,true]){
  const {p,c,run,add}=boot('archer',dir,'longbow');hitModel(c);
  p.level=36;p.secondJob='heavyArcher';p.jobSkills.bombArrow=1;
  vm.runInContext('bombReady=true;bombChargeTime=7;',c);
  const flashes=[];c.fx=(...args)=>flashes.push(args);
  const near=add(miss?-120:110),next=add(miss?-150:175),far=add(miss?-350:355);
  c.damageMob=(m,k,d,n)=>m.hits.push([k,d,n]);run(60);
  assert.equal(vm.runInContext('bombReady||bombChargeTime',c),0);
  assert.equal(flashes.length,miss?0:1);
  const direct=['fanShot',dir,350],area=['bombArrow',dir,200];
  assert.deepEqual(near.hits,miss?[]:[direct,area]);
  assert.deepEqual(next.hits,miss?[]:[area,direct]);
  assert.deepEqual(far.hits,miss?[]:[direct]);
 }
});

test('only surviving targets hit by the lightning chain conduct for four seconds',()=>{
 for(const [job,w] of [['mage','orb'],['archer','shortbow']]){
  const {add,run,c}=boot(job,1,w),line=[add(110),add(235),add(355)],far=add(920);
  vm.runInContext(base('elemental-status.js'),c);
  c.damageMob=m=>{m.hits.push(1);if(m===line[1])m.alive=false};
  run(60);
  assert.deepEqual([...line,far].map(m=>m.elementalShock?.remaining||0),job==='mage'?[4,0,4,0]:[0,0,0,0]);
 }
});
