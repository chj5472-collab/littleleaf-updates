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
