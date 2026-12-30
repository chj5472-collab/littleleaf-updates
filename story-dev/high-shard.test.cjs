'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const recipe='forgeHigh',name='고급 강화석';
const needs=i=>({['gather_'+i+'_crystal']:2,['gather_'+i+'_ore']:1,gather_wood:1});
const copy=x=>JSON.parse(JSON.stringify(x));
function world(){
 const p={job:'warrior',secondJob:'paladin',level:30,hp:90,xp:77,coins:540,gear:{version:1,inventory:[],collection:[],forgeShards:12},
  story:{life:{version:1,xp:5,made:{forge:1},guild:{tools:{mine:2},wear:{mine:15},crystals:2,jobs:{mine:{paid:true}}}},materials:needs(4)}};
 const c={p,performance,Story:{control:()=> 'Space'},started:true,activeCharacterSlot:0,MAPS:[],hud(){},msg(t){c.last=t},writes:0,
  save(){c.writes++;c.saved=JSON.stringify(c.p);return true},
  Image:class{async decode(){}cloneNode(){return new this.constructor()}}};
 c.window=c;vm.createContext(c);
 const run=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'dist',file+'.js'),'utf8'),c,{filename:file});
 for(const file of ['gear/materials','gear/model','gear/forge','events/guild','events/life'])run(file);
 return {c,p,life:c.LeafLife,run};
}

test('2차 전직 후 원정 여섯 권역의 재료를 섞지 않고 같은 제작법으로 가공한다',()=>{
 const {c,p,life}=world(),exists=i=>life.recipes(p,i).some(r=>r.key===recipe);
 for(const [job,secondJob] of [['warrior','paladin'],['mage','scholar'],['archer','heavyArcher'],['fighter','breaker']]){
  Object.assign(p,{job,secondJob,level:60});
  for(const i of [0,1,2,3,10])assert(!exists(i));
  for(let i=4;i<=9;i++){
   p.level=10+5*i-1;p.story.materials=needs(i);
   assert(!exists(i));assert(!life.craft(p,0,i,recipe));
   p.level++;assert(exists(i));
   const rows=life.recipes(p,i).filter(r=>r.key===recipe);
   assert.equal(rows.length,1);assert.equal(rows[0].amount,1);assert.equal(rows[0].name,name);
   assert.deepEqual(Object.fromEntries(rows[0].cost),needs(i));
   for(const id of Object.keys(needs(i)))assert(life.materialInfo(p,id).uses.includes(name));
   p.story.materials=needs(i===4?5:4);assert(!life.craft(p,0,i,recipe));
   p.story.materials=needs(i);assert(life.craft(p,0,i,recipe));
   assert(!life.craft(p,0,i,recipe));assert.equal(Object.values(p.story.materials).reduce((n,v)=>n+v,0),0);
  }
 }
 assert.equal(c.writes,24);assert.equal(p.gear.forgeHighShards,24);
 assert.equal(p.gear.forgeShards,12);assert.equal(p.coins,540);assert.equal(p.xp,77);
 assert.equal(p.story.life.xp,53);assert.deepEqual(copy(p.story.life.made),{forge:1,forgeHigh:24});
 const guild=p.story.life.guild;
 assert.equal(guild.crystals,2);assert.equal(guild.wear.mine,15);
 // The fixture replaces each region's bag directly. Spending it never creates a discovery.
 assert.equal(p.story.life.counts.gather_wood,1);assert.equal(p.story.life.counts.gather_9_crystal,2);
});

test('잘못된 수량과 슬롯, 재료 부족, 레벨 미달, 보관 한도에서 소모도 지급도 없다',()=>{
 const {c,p,life}=world();
 function fail(){
  const before=JSON.stringify(p);assert(!life.craft(p,0,4,recipe));assert.equal(JSON.stringify(p),before);
  assert.equal(c.writes,0);
 }
 p.secondJob=null;fail();p.secondJob='paladin';
 p.job=null;fail();p.job='warrior';p.hp=0;fail();p.hp=80;
 c.activeCharacterSlot=1;fail();c.activeCharacterSlot=0;
 c.p=copy(p);fail();c.p=p;
 const gear=p.gear;delete p.gear;fail();p.gear=gear;
 p.gear.version=2;fail();p.gear.version=1;
 for(const n of [-1,0.5,null,'1',NaN,Infinity,999999,1000000,Number.MAX_SAFE_INTEGER+1]){
  p.gear.forgeHighShards=n;fail();assert(Object.is(p.gear.forgeHighShards,n));
 }
 p.gear.forgeHighShards=999998;
 for(const id of Object.keys(needs(4))){
  for(const n of [-2,null,NaN,2.5,'2',1000000,needs(4)[id]-1]){
   p.story.materials[id]=n;fail();
  }
  p.story.materials=needs(4);
 }
 assert(life.craft(p,0,4,recipe));assert.equal(p.gear.forgeHighShards,999999);
});

test('저장 실패와 예외는 구버전 장비 및 재료·채광 누적을 원복하고 재접속 뒤 +9 강화에 한 번만 쓰인다',()=>{
 const {c,p,life,run}=world();
 for(const file of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job'])run('gear/'+file);
 p.level=31;
 const item=c.LeafFirstJob.craftPool(p,31).find(it=>it.slot==='weapon');
 assert(item);
 p.gear.inventory.push({uid:'probe',itemId:item.id,enhance:8,options:[]});
 const {save}=c,{gear}=p,bag=p.story.materials,prior=p.story.life,before=JSON.stringify(p);
 for(const bad of [()=>false,()=>{throw Error('quota')}]){
  c.save=bad;assert(!life.craft(p,0,4,recipe));
  assert.equal(JSON.stringify(p),before);assert.equal(p.gear,gear);assert.equal(p.story.materials,bag);assert.equal(p.story.life,prior);
  assert(!Object.hasOwn(gear,'forgeHighShards'));
 }
 c.save=save;assert(life.craft(p,0,4,recipe));assert.equal(c.writes,1);
 const hero=c.p=JSON.parse(c.saved);hero.gear=c.LeafEquipment.restoreGear(hero.gear);
 assert.equal(hero.gear.forgeHighShards,1);assert.equal(hero.story.life.guild.crystals,2);
 assert(!life.craft(hero,0,4,recipe));assert(!life.craft(p,0,4,recipe));
 const forge=c.LeafForge.session({player:hero,slot:0,current:(a,i)=>a===c.p&&i===0,first:true,random:()=>0,persist:c.save});
 const q=forge.quote('probe');assert.equal(q.high,1);assert.equal(q.basic,5);
 assert(forge.attempt(q).success);assert.equal(forge.attempt(q),null);
 assert.equal(hero.gear.forgeHighShards,0);assert.equal(hero.gear.forgeShards,7);
 assert.equal(hero.coins,540-q.cost);assert.equal(JSON.parse(c.saved).gear.inventory[0].enhance,9);
});

test('제작과 채집 도감에 소모 재료·강화 단계·잔량을 표시하고 재료 소진 시 버튼을 비활성화한다',()=>{
 const {c,p,life}=world(),nodes=[];
 c.document={createElement(tag){
  const node={tag,dataset:{},isConnected:true,children:[],append(...parts){this.children.push(...parts)},setAttribute(){},classList:{add(){}}};
  nodes.push(node);return node;
 }};
 const view={player:p,slot:0,lifeBand:4};
 const render=mode=>{
  nodes.length=0;life.mount(c.document.createElement('div'),mode,view,()=>true,()=>{});
  return nodes.map(n=>n.textContent||'').join(' ');
 };
 assert.match(render('gather'),/같은 원정지의 수정 2개와 광석 1개/);
 const actions=()=>{
  const row=nodes.find(n=>n.tag==='article'&&n.children.some(el=>el.children?.some(t=>t.textContent===name+' × 1')));
  assert(row,'고급 강화석 제작 카드');
  return row.children.find(n=>n.tag==='aside').children;
 };
 const button=()=>actions().find(n=>n.tag==='button'&&n.textContent==='제작');
 assert.match(render('craft'),/바람 수정 2\/2.*녹휘석 1\/1.*마른 가지 1\/1\n\+9 강화부터 사용 · 보유 0개/);
 const track=actions().find(n=>n.dataset.track===recipe);
 assert.equal(track.textContent,'재료 추적');track.onclick();
 assert.equal(life.blueprint(p).recipe.key,recipe);
 assert.deepEqual(copy(p.story.materials),needs(4));assert.equal(p.gear.forgeHighShards||0,0);
 render('craft');assert.equal(actions().find(n=>n.dataset.track===recipe).textContent,'추적 해제');
 assert(!button().disabled);button().onclick();assert(!life.blueprint(p));
 assert.match(render('craft'),/고급 강화석 제작 완료 · 보유 1개/);assert(button().disabled);
 p.story.materials=needs(4);p.gear.forgeHighShards=999999;
 assert.match(render('craft'),/보관 한도/);assert(button().disabled);
});

test('원정지 채광과 가공은 별도 지급이고 가공으로 채광 보너스나 내구도를 소모하지 않는다',()=>{
 const {p,c,life,run}=world();run('maps/roads30');
 Object.assign(c,{GROUND:574,Math:Object.assign(Object.create(Math),{random:()=>.8})});
 p.story.materials={};p.story.life.guild.crystals=0;
 const gather=(stage,kind)=>{
  const map=c.MAPS[stage]??={storyId:'finale_0_'+stage,min:30,width:3200,finale:{chapter:0,stage}};
  const node=c.LeafRoads.gatherNodes(map).find(n=>n.kind===kind);
  Object.assign(p,{map:stage,x:node.x,y:node.y});
  assert(life.collect({hero:p,slot:0,map,node},c.LeafMaterials.get(node.itemId),Date.now()+45000));
 };
 gather(1,1);gather(1,3);gather(1,2);gather(2,2);
 assert.equal(p.story.life.guild.crystals,2);
 const old=JSON.stringify(p.story.life.guild);
 assert(life.craft(p,0,4,recipe));assert.equal(p.gear.forgeHighShards,1);
 assert.equal(JSON.stringify(p.story.life.guild),old);
 gather(3,2);
 assert.equal(p.story.life.guild.crystals,0);assert.equal(p.gear.forgeHighShards,2);
 assert.equal(p.story.life.guild.wear.mine,19);assert.equal(p.gear.forgeShards,20);
 assert.equal(p.story.materials.gather_4_crystal,1);assert.equal(p.coins,540);
});
