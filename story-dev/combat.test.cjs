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
  xpToNextLevel:level=>level*50,attackPowerMultiplier:()=>1,maxMP:()=>100,gainXP(){},save(){},hud(){},msg(){}});
 c.window=c;
 const run=src=>vm.runInContext(src,c);
 run([jobs.match(/function trainingStats\(\)\{[^]*?\n\}/)[0],line(game,'spawn'),line(jobs,'basicPower'),line(game,'damage')].join('\n'));
 for(const name of ['gear/model','gear/ledger','gear/host','maps/story-field','maps/elina-yard'])
  run(read('dist/'+name+'.js'));
 const s=run(read('story.js')+'\n;Story');
 s.register(c.MAPS);
 Object.assign(c,{Image:class{},WindForest:{},TerrainTraversal:{install(map,cfg){map.traversal=cfg}},
  Windhaven:{arrive(){},indexOf:id=>s.ids[id],data:{springs:{},links:[]},linksFrom(from){return this.data.links.filter(v=>v.from===from)}}});
 s.ids.windhaven=c.MAPS.push({storyId:'windhaven',name:'바람결 마을',width:1500,min:5})-1;
 run(read('dist/maps/ascent.js')+'\nAscentFields.install(MAPS,Story.ids)');
 for(const file of ['maps/ascent-hunt','events/windhaven-quests','events/chapter','events/crystal'])run(read('dist/'+file+'.js'));
 const E=c.LeafEquipment;
 if(grade){
  c.p.level=10;
  const m=E.create({slot:0,player:c.p,trial:false});
  for(const id of E.itemIds.slice(0,grade))assert(m.equip(m.receive(id).uid));
 }
 function start(id){
  const q=s.stages.find(q=>q.id===id);
  const place=q?.place??id;
  c.p.level=q?.lv??c.MAPS[s.ids[place]].min;c.p.map=s.ids[place];c.WORLD=c.MAPS[c.p.map].width;
  c.mobs=[];
  c.p.story={id:q?id:'patrol',place,status:q?'active':'done',items:[],count:q?0:30,history:{}};
  if(!q||id==='patrol')c.LeafChapter.restore();
  s.arrive();return c.mobs[0];
 }
 return {c,s,start,run};
}
const table=[
 // Field, level, HP, contact, hits with no gear / general set / advanced set with full collection
 ['grass',1,28,3,3,2,3],['stone',2,26,4,2,2,2],['patrol',5,54,5,4,3,3],
 ['mushroom',5,60,6,4,3,3],['crystal',6,72,7,4,4,3],['mistVale',7,76,6,4,4,3],['mapleDusk',8,88,7,4,4,4],
 ['whisperWood',9,102,8,5,4,4],['darkSanctum',10,120,9,5,5,4],['cave',10,1000,12,41,36,32]
];
test('production spawn, gear and attack formulas match all ten encounters and saved re-entry',()=>{
 for(const [i,grade] of [0,7,14].entries()){
  for(const [id,level,hp,touch,...expected] of table){
   // Under-level loads correctly unequip advanced gear. Use an independent save per encounter.
   const {c,s,start}=setup(grade);
   const mob=start(id);
   assert.equal(c.MAPS[c.p.map].min,['grass','stone','patrol'].includes(id)?1:level);
   const capacity=c.mobs.length;
   const verify=m=>assert.deepEqual([m.level,m.hp,m.maxHP,m.touch,m.xp],[level,hp,hp,touch,0]);
   verify(mob);
   const dmg=c.damage('basic');
   let n=0;while(mob.hp>0&&n<100){mob.hp-=dmg;n++}
   assert.equal(n,expected[i],id+' grade '+grade);
   if(id==='stone'||id==='mushroom'){
    const rocks=Math.ceil(hp/c.damage('rock'));
    assert(rocks*15<=50+(level-1)*10);
    if(id==='stone')assert.equal(rocks,2);
   }
   mob.alive=false;s.killed(mob,id==='mushroom'||id==='stone'?'rock':'basic');
   const left={grass:4,stone:4,patrol:5,mushroom:23,crystal:23,cave:0};
   assert.equal(c.mobs.length,left[id]??capacity,id);
   if(mob.site||mob.mossback)assert(mob.paid);
   for(const m of c.mobs.filter(m=>m.alive))verify(m);
   c.p=JSON.parse(JSON.stringify(c.p));c.mobs=[];s.arrive();
   assert.equal(c.mobs.length,id==='grass'||id==='stone'?capacity-1:capacity,id);
   for(const m of c.mobs)verify(m);
  }
 }
});
test('F8 shows full-health counts using current equipment and ignores debug summons',()=>{
 const {c,s,start,run}=setup(14),output={};
 Object.assign(c,{s,el:()=>output});
 const lab=read('lab.js');
 const refresh=()=>run('(()=>{'+lab.slice(lab.indexOf('  const mob=mobs.find'),lab.indexOf('  walletSlot=activeCharacterSlot;'))+'})()');
 const boss=start('cave');boss.hp=1;refresh();
 assert.match(output.textContent,/잠식된 이끼거북 Lv.10.*체력 1000.*기본 공격 32회/);
 c.mobs=[];s.summon(700);assert.equal(c.mobs[0].source,'debug');
 const [practice]=c.mobs;
 assert(!practice.storyBoss&&!practice.mossback);
 assert.deepEqual([practice.monsterId,practice.level,practice.hp,practice.maxHP,practice.touch,practice.xp],
  ['crystal_slime',6,72,72,7,0]);
 refresh();assert(output.hidden);
});

test('Leon progression through the level ten cave keeps expected damage across loadouts',()=>{
 for(const [i,grade] of [0,7,14].entries()){
  const {c,start}=setup(grade);
  for(const [id,level,hits] of [
   ['patrol',5,[4,3,3]],['mushroom',5,[4,3,3]],['crystal',6,[4,4,3]],['mistVale',7,[4,4,3]],
   ['mapleDusk',8,[4,4,4]],['whisperWood',9,[5,4,4]],['darkSanctum',10,[5,5,4]],['cave',10,[41,36,32]]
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
  line(skills,'incomingDamage'),
  part('function starterSlimeFrame(','// The approved oni'),
  part('const fieldArtScale=','function drawPlayerArt('),
  part('function damageMob(','function monsterHitHeight('),
  'function combatStep(dt){'+part('const mobArt=MAPS[p.map].monsterArt,oni=', 'updateWeaponIdle(dt);')+'}'
 ].join('\n'));
 return {c,s,start,frames,run};
}
test('contact respects distance, stun, immunity, invincibility and simultaneous attackers',()=>{
 const {c,s,start}=engine();
 for(const [id,,hp,touch] of table){
  const m=start(id);c.p.hp=c.maxHP();c.platforms=c.MAPS[c.p.map].platforms;
  if(!['grass','stone'].includes(id))c.MAPS[c.p.map].leafField={enter(){}};
  assert.equal(m.maxHP,hp);c.immune=0;c.mobs=[m];
  const hit=(dx,dy)=>{c.p.x=m.x+dx;c.p.y=m.y+dy;c.combatStep(0)};
  const reach=m.mossback?108:32;
  hit(reach,0);hit(0,42);hit(0,m.mossback?-142:-42);m.hurt=.2;hit(0,0);m.hurt=0;m.stun=.2;hit(0,0);m.stun=0;
  s.god=true;hit(0,0);s.god=false;
  assert.equal(c.p.hp,100,id);
  c.mobs.push({...m});hit(reach-1,41);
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
