'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function game(){
 const p={map:0,job:'warrior',secondJob:'paladin',level:60,hp:300,story:{history:{},journal:{finale:{chapter:5,books:[]}}}};
 const c=vm.createContext({p,GROUND:574,MAPS:[],Windhaven:{data:{springs:{}}},started:true,characterCreated:true,
  activeCharacterSlot:0,secondJobTestVisit:null,StoryTrial:{active:()=>false},Story:{ids:{},stages:[],current:()=>null},
  Image:class{async decode(){}cloneNode(){return new this.constructor()}},
  document:{createElement(){return {children:[],append(...els){this.children.push(...els)},setAttribute(){},classList:{add(){}}}}}});
 c.window=c;
 const load=f=>vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c,{filename:f});
 for(const f of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','materials','expedition-shop'])load('gear/'+f);
 for(const f of ['job-chapters','life','last-leaf','memory-groves','passage-story','passage','twin-roads','finale'])load('events/'+f);
 load('gear/world-data');
 const atlas=vm.runInContext('LeafAtlasData',c);
 c.LeafFinale.install(c.MAPS,c.Story.ids);
 const map=id=>c.MAPS[c.Story.ids[id]];
 const visit=id=>{p.map=c.Story.ids[id];assert.ok(c.MAPS[p.map]);atlas.visit()};
 const nodes=()=>atlas.pages().flatMap(page=>page.nodes);
 function card(id){
  const root=c.document.createElement();
  c.LeafLife.mount(root,'explore',{player:p,slot:c.activeCharacterSlot},()=>true,()=>{});
  const row=root.children[2].children.find(r=>r.children[0]?.children[0]?.textContent===map(id).name);
  return row?.children[0].children[1].textContent;
 }
 return {c,p,visit,nodes,map,card};
}
test('여섯 협력 던전의 실제 동료와 우두머리가 방문 후에만 지도와 탐험 도감에 뜬다',()=>{
 const {c,visit,nodes,map,card}=game();
 for(const [i,d] of c.LeafPassageStory.chapters.entries()){
  const id='passage_'+i,who=c.LastLeaf.rows[i].speaker[1];
  assert.equal(nodes().find(n=>n.id===id),undefined);
  visit(id);
  const row=nodes().find(n=>n.id===id);
  assert.equal(row.monster,d.enemy);assert.equal(row.level,c.LastLeaf.rows[i].level);
  assert.deepEqual([...row.npcs],[who]);
  assert.ok(card(id).includes(d.enemy)&&card(id).includes(who));
  assert.equal(map(id).npcs.length,0);
 }
 for(const id of ['twins_2','memory_grove_2']){
  visit(id);
  assert.ok(!nodes().find(n=>n.id===id).monster);
  assert.ok(!card(id).includes('우두머리'));
 }
 visit('finale_2_1');
 assert.equal(nodes().find(n=>n.id==='finale_2_1').monster,map('finale_2_1').mob);
});
test('원정 교관은 50레벨 이후 두 거점에만 표시되고 다른 등급 및 직업에 남지 않는다',()=>{
 const {p,c,visit,nodes,map,card}=game();
 const towns=[3,4,5].map(i=>'finale_'+i+'_0');
 for(const id of towns)visit(id);
 const before=towns.map(id=>JSON.stringify(map(id).npcs));
 const paths={warrior:['paladin','darkKnight','bladeDancer'],mage:['scholar','druid','elementalMaster','yokai'],
  archer:['shadowArcher','heavyArcher','mechanic'],fighter:['wildcard','breaker','qigong']};
 for(const [job,jobs] of Object.entries(paths))for(const secondJob of [...jobs,null])for(const level of [49,50,60]){
  Object.assign(p,{job,secondJob,level});
  for(const [index,id] of towns.entries()){
   const expected=map(id).npcs.map(n=>n.npcName);
   if(index&&secondJob&&level>=50)expected.push(c.LeafJobChapters.teachers[job]+' 교관');
   assert.deepEqual([...nodes().find(n=>n.id===id).npcs],[...expected]);
   assert.equal(card(id).split('\n')[1],expected.join(' · '));
   assert.equal(JSON.stringify(map(id).npcs),before[index]);
  }
 }
});
