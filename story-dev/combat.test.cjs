'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const game=read('../overlay/dist/game.js'),jobs=read('../overlay/dist/jobs-data.js');
const line=(src,name)=>src.split('\n').find(s=>s.startsWith('function '+name+'('));
function setup(grade){
 const c=vm.createContext({p:{level:1,coins:0,x:450,y:574,skills:{rock:1,punch:1}},
  activeCharacterSlot:0,MAPS:[],mobs:[],GROUND:574,WORLD:2000,ElinaHome:{},
  statValue:()=>0,mainStat:()=>null,equippedWeapon:()=>null,fighterConditioning:()=>0,
  attackPowerMultiplier:()=>1,maxMP:()=>100,gainXP(){},save(){},hud(){},msg(){}});
 c.window=c;
 const run=src=>vm.runInContext(src,c);
 run([jobs.match(/function trainingStats\(\)\{[^]*?\n\}/)[0],line(game,'spawn'),line(jobs,'basicPower'),line(game,'damage')].join('\n'));
 for(const name of ['gear/model','gear/ledger','gear/host','maps/story-field','maps/elina-yard'])
  run(read('dist/'+name+'.js'));
 const s=run(read('story.js')+'\n;Story');
 s.register(c.MAPS);
 const E=c.LeafEquipment;
 if(grade){
  const m=E.create({slot:0,player:c.p,trial:false});
  for(const id of E.itemIds.slice(0,grade))assert(m.equip(m.receive(id).uid));
 }
 function start(id){
  const q=s.stages.find(q=>q.id===id);
  c.p.level=q.lv;c.p.map=s.ids[q.place];c.WORLD=c.MAPS[c.p.map].width;
  c.p.story={id,place:q.place,status:'ready',items:[],count:0,history:{}};
  s.arrive();s.accept(true);return c.mobs[0];
 }
 return {c,s,start,run};
}
const table=[
 // quest, level, HP, contact, hits with no gear / general set / advanced set with full collection
 ['grass',1,28,3,3,2,2],['stone',2,26,4,2,2,2],['rage',5,54,5,4,3,3],
 ['skill',6,60,5,4,3,3],['hunt',7,68,6,4,3,3],['test',9,98,8,5,4,4],['boss',9,396,12,17,15,13]
];
test('production spawn, gear and attack formulas match all seven encounters and saved re-entry',()=>{
 for(const [i,grade] of [0,7,14].entries()){
  const {c,s,start}=setup(grade);
  for(const [id,level,hp,touch,...expected] of table){
   const mob=start(id);
   assert.equal(c.MAPS[c.p.map].min,1);
   const verify=m=>assert.deepEqual([m.level,m.hp,m.maxHP,m.touch,m.xp],[level,hp,hp,touch,0]);
   verify(mob);
   const dmg=c.damage('basic');
   let n=0;while(mob.hp>0&&n<100){mob.hp-=dmg;n++}
   assert.equal(n,expected[i],id+' grade '+grade);
   if(id==='stone'||id==='skill'){
    const rocks=Math.ceil(hp/c.damage('rock'));
    assert(rocks*15<=50+(level-1)*10);
    if(id==='stone')assert.equal(rocks,2);
   }
   mob.alive=false;s.killed(mob,id==='skill'||id==='stone'?'rock':'basic');
   if(id==='hunt'||id==='rage')assert.equal(c.mobs.length,id==='hunt'?10:5);
   for(const m of c.mobs)verify(m);
   c.p=JSON.parse(JSON.stringify(c.p));s.arrive();
   for(const m of c.mobs)verify(m);
  }
 }
});
test('F8 shows full-health counts using current equipment and ignores debug summons',()=>{
 const {c,s,start,run}=setup(14),output={};
 Object.assign(c,{s,el:()=>output});
 const lab=read('lab.js');
 const refresh=()=>run('(()=>{'+lab.slice(lab.indexOf('  const mob=mobs.find'),lab.indexOf('  panel.showModal()'))+'})()');
 const boss=start('boss');boss.hp=1;refresh();
 assert.match(output.textContent,/타락한 수정방울 Lv.9.*체력 396.*기본 공격 13회/);
 c.mobs=[];s.summon(700);assert.equal(c.mobs[0].source,'debug');
 assert(!c.mobs[0].storyBoss);assert.notEqual(c.mobs[0].hp,396);
 refresh();assert(output.hidden);
});

test('Leon progression through the level ten cave keeps expected damage across loadouts',()=>{
 for(const [i,grade] of [0,7,14].entries()){
  const {c,start}=setup(grade);
  for(const [id,level,hits] of [
   ['patrol',5,[4,3,3]],['drill',6,[4,3,3]],['hunt',7,[4,3,3]],
   ['watch',8,[4,4,3]],['test',9,[5,4,4]],['boss',10,[16,14,13]]
  ]){
   const m=start(id);c.p.level=level;
   assert.equal(Math.ceil(m.hp/c.damage('basic')),hits[i],id+' grade '+grade);
  }
 }
});

// Exercise the development engine's collision and rendering branches, not just its formula.
function engine(grade=0){
 const {c,s,start,run}=setup(grade),frames=[],noop=()=>{};
 const skills=read('../overlay/dist/jobs.js');
 let src=game;
 for(const [file,from,to] of JSON.parse(read('rules.json')))if(file==='game.js'){
  assert.equal(src.split(from).length,2,from.slice(0,80));src=src.replace(from,()=>to);
 }
 const part=(a,b)=>{
  const i=src.indexOf(a),j=src.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);
  return src.slice(i,j);
 };
 Object.assign(c,{time:1,cam:0,W:1280,immune:0,action:null,guardTime:0,performance,
  isPaladin:()=>false,isBreaker:()=>false,druidDewRank:()=>0,rainHolds:()=>false,graspHolds:()=>false,
  tickBurn:noop,absorbIceDamage:n=>n,recordAdventurerHit:noop,showPlayerDamage:noop,
  clearElementalStatuses:noop,invalidateDruidLinkMonster:noop,offerSoul:noop,offerDruidFertilizer:noop,
  leafSound:{play:noop},floats:[],STARTER_SLIMES:[{naturalWidth:3120,complete:true}],
  ctx:{save:noop,restore:noop,translate:noop,scale:noop,drawImage:(...args)=>frames.push(args)}});
 run([jobs.split('\n').find(l=>l.startsWith('const defense=')),line(jobs,'maxHP'),
  line(skills,'incomingDamage'),read('dist/events/crystal.js'),
  part('function starterSlimeFrame(','// The approved oni'),
  part('const fieldArtScale=','function drawPlayerArt('),
  part('function damageMob(','function monsterHitHeight('),
  'function combatStep(dt){'+part('const mobArt=MAPS[p.map].monsterArt,oni=', 'updateWeaponIdle(dt);')+'}'
 ].join('\n'));
 return {c,s,start,frames,run};
}
test('contact respects distance, stun, immunity, invincibility and simultaneous attackers',()=>{
 const {c,s,start}=engine();
 for(const [id,,hp,touch] of [...table,['watch',8,80,7]]){
  const m=start(id);c.p.hp=c.maxHP();c.platforms=c.MAPS[c.p.map].platforms;
  if(!['grass','stone'].includes(id))c.MAPS[c.p.map].leafField={enter(){}};
  assert.equal(m.maxHP,hp);c.immune=0;c.mobs=[m];
  const hit=(dx,dy)=>{c.p.x=m.x+dx;c.p.y=m.y+dy;c.combatStep(0)};
  hit(32,0);hit(0,42);m.hurt=.2;hit(0,0);m.hurt=0;m.stun=.2;hit(0,0);m.stun=0;
  s.god=true;hit(0,0);s.god=false;
  assert.equal(c.p.hp,100,id);
  c.mobs.push({...m});hit(31,41);
  assert.equal(c.p.hp,100-touch,id);assert.equal(m.strikeEnd,1.4,id);
  assert.equal(c.immune,1.2);hit(0,0);assert.equal(c.p.hp,100-touch);
  c.immune=0;hit(0,0);assert.equal(c.p.hp,100-touch*2);
 }
});
test('starter contact hops, hurt takes priority and all six defeat frames are visual only',()=>{
 const {c,start,frames,run}=engine();
 for(const id of ['grass','stone']){
  const m=start(id);c.platforms=c.MAPS[c.p.map].platforms;
  Object.assign(c.p,{x:m.x,y:m.y,hp:100});c.time=1;c.immune=0;c.combatStep(0);
  c.time=1.2;c.drawStarterSlime(m);assert.equal(frames.at(-1)[6],m.y-82-11);
  const kind=id==='stone'?'rock':'basic';
  c.damageMob(m,kind,1);c.drawStarterSlime(m);
  assert.equal(frames.at(-1)[6],m.y-82);assert.equal(frames.at(-1)[1],780);
  while(m.alive)c.damageMob(m,kind,1);
  assert.equal(c.mobs.includes(m),false);assert.equal(c.p.story.count,1);
  c.damageMob(m,kind,1);assert.equal(c.p.story.count,1);
  frames.length=0;
  for(const elapsed of [0,.12,.23,.36,.51,.69,.91])run('StoryField.drawFalls(time+'+elapsed+',0,1280)');
  assert.deepEqual(frames.map(f=>f[1]/780+4*f[2]/650),[4,5,6,7,8,9]);
  assert.equal(c.p.story.count,1);
  const other=c.mobs[0];c.damageMob(other,kind,1,999);
  run('StoryField.clearFalls();StoryField.drawFalls(time,0,1280)');
  assert.equal(frames.length,6);
 }
});
