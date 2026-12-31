'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const source=name=>fs.readFileSync(root+'/'+name+'.js','utf8');
const rules=require('./rules.json');
function engine(){
 const c={pistonRank:()=>0,cardTempoRank:()=>0,seasonCrownAttackBonus:()=>0,cardTempoSpeed:()=>1,
  sharpEyesTime:0,isQiMaster:()=>false,isWildcard:()=>false,isBreaker:()=>false,isTanjiro:()=>false,
  Image:class{decode(){return Promise.resolve()}},performance,activeCharacterSlot:0,started:true,menuOpen:'inventory',
  p:{},save(){},hud(){},refreshMenus(){},maxMP:()=>120,incomingDamage:n=>n,castJobSkill(){},summonIceShield(){},changeEquipment(){}};
 c.window=c;vm.createContext(c);
 const run=s=>vm.runInContext(s,c);
 for(const file of ['jobs-data','stats'])run(source(file));
 for(const file of ['maps/roads30',...'model ledger weapon-catalog first-job-data first-job-drops shared-armor first-job options forge host'.split(' ').map(n=>'gear/'+n)])
  run(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'));
 return Object.assign(c,{run,L:run('StoryLedger'),F:c.LeafFirstJob,roads:c.LeafRoads});
}
const optional={skip:!fs.existsSync(root+'/game.js')};
test('real development patches: one match per rule, combat and first lesson use the same helpers',optional,()=>{
 let game=source('game');
 for(const [file,from,to] of rules)if(file==='game.js'){
  assert.equal(game.split(from).length,2,from);game=game.replace(from,()=>to);
 }
 new vm.Script(game);
 assert.match(game,/gainXP\(window.LeafRoads\?\.trainingXP/);
 assert.match(game,/if\(m.road\)amount=LeafRoads.damage/);
 const c=engine();
 const chunk=game.slice(game.indexOf('function damageMob('),game.indexOf('function launchRock('));
 const before=chunk.slice(chunk.indexOf('const hitKind='),chunk.indexOf('const critical='));
 const attack=c.run('(m,kind,amount,twin=false,rescueSkill=null,rescueArrow=null)=>{'+before+'return amount}');
 c.p={job:'archer',level:18,equipment:{weapon:'crossbow'},jobSkills:{}};
 const m={road:true,armorPct:3};
 assert.ok(attack(m,'arrow',100)>100);
 assert.equal(attack(m,'arrow',100,true),97);
 assert.equal(attack(m,'arrow',100,false,'siegeMode'),97);
 assert.equal(attack(m,'arrow',100,false,null,'shadowLegion'),97);
 assert.equal(attack(m,'piercing',100),97);
 assert.equal(attack({},'basic',100),100);
});
test('13 first-job weapon families · steady single-target attacks, fixed stats, no crits, skills or travel',optional,t=>{
 const c=engine(),kits=c.run('JOB_ITEMS'),r=c.roads;
 let count=0,maxSpread=0,oldSpread=0;
 for(let level=10;level<=30;level++){
  const part=Math.min(3,Math.floor((level-10)/5));
  const raw=[],adjusted=[];
  for(const job of c.LeafFirstJobDrops.jobs)for(const [weapon,item] of Object.entries(kits[job])){
   c.p={level,job,jobSkills:{},equipment:{weapon,armor:true},stats:{}};
   const power=c.run('basicPower()'),interval=c.run('attackInterval()');
   const normal={road:true,...r.encounter(level,false,part)},boss={road:true,...r.encounter(level,true,part)};
   const hit=r.damage(normal,power,true,item.interval),heavy=r.damage(boss,power,true,item.interval);
   const time=Math.ceil(normal.hp/hit)*interval,bossTime=Math.ceil(boss.hp/heavy)*interval;
   assert.ok(time>=.8&&time<5.5,[level,job,weapon,time]);
   assert.ok(bossTime>time*6&&bossTime<55,[level,job,weapon,bossTime]);
   assert.ok(c.run('maxHP()')/(boss.touch-c.run('defense()'))>3);
   raw.push(power/interval);adjusted.push(hit/interval);count++;
  }
  const spread=a=>Math.max(...a)/Math.min(...a);
  assert.ok(spread(adjusted)<spread(raw));maxSpread=Math.max(maxSpread,spread(adjusted));oldSpread=Math.max(oldSpread,spread(raw));
 }
 assert.equal(count,273);assert.ok(maxSpread<1.5);
 t.diagnostic('max DPS ratio, same level '+oldSpread.toFixed(2)+' -> '+maxSpread.toFixed(2));
});
test('all 65 current road weapons equip on native kits and improve damage with no options or upgrades',optional,()=>{
 const c=engine();
 const list=[...c.F.stock,...c.F.roadStock].filter(w=>w.kit);
 assert.equal(list.length,65);
 assert.equal(new Set(list.map(w=>w.job+' '+w.kit)).size,13);
 assert.equal(new Set(list.map(w=>w.id)).size,65);
 for(const lv of [10,15,20,25,30])assert.equal(list.filter(w=>w.level===lv).length,13);
 for(const item of list){
  const a=c.p={level:item.level,job:item.job,hp:80,mp:80,jobSkills:{},equipment:{weapon:item.kit,armor:true},stats:{}};
  const native=c.run('basicPower()'),row=c.L.session(a,0).model.receive(item.id);
  assert.ok(c.F.equip(a,0,'weapon',row.uid),item.id);
  assert.ok(c.run('basicPower()')>native,item.id);
  assert.ok(c.F.equip(a,0,'weapon',null));
 }
});
