'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=path=>fs.readFileSync(__dirname+'/dist/'+path,'utf8');
const scripts=require('./rules.json').find(row=>row[2].includes('events/job-chapters.js'))[2];
const files=[...scripts.slice(scripts.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g)].map(m=>m[0]);
function fixture(job){
 const p={job,level:29,hp:100,map:0,x:410,y:574,story:{chapter:1,status:'done',history:{'windhaven:24':{}},
  journal:{windhaven:{arrivedJob:job},harvest:{i:22},pilgrimage:{},pins:[],muted:[],entries:{}}}};
 const c={p,activeCharacterSlot:1,started:true,GROUND:574,MAPS:[],Story:{ids:{}},ROUTE_FIELDS:{[job]:[0]},
  Windhaven:{data:{springs:{}}},addEventListener(){},xpToNextLevel:()=>1000};
 c.window=c;vm.createContext(c);
 for(const path of [...files,'maps/roads30.js'])vm.runInContext(read(path),c,{filename:path});
 const roads=c.LeafRoads,jobs=c.LeafJobChapters;
 roads.install();
 const keys=jobs.paths[job],last=keys.at(-1);
 for(const key of keys)p.story.journal.pilgrimage[key]={step:key===last?12:13,count:0,seen:[]};
 const map=id=>c.MAPS[c.Story.ids[id]];
 const names=id=>Array.from(roads.info(map(id)).npcs);
 return {c,p,roads,jobs,keys,last,map,names};
}
for(const [job,teacher] of Object.entries({warrior:'교관 브란',mage:'교관 세라',archer:'교관 리안',fighter:'사범 단'})){
 test(job+' · the same visited town shows the right mentor at Lv.29 and 30 and restores its resident',()=>{
  const {c,p,roads,jobs,last,map,names}=fixture(job);
  const resident=jobs.townSpeaker(last),state=p.story.journal.pilgrimage[last];
  const before=names(last);
  assert.ok(before.includes(resident));assert.ok(before.includes('대장장이 · 보급품'));
  const mapBefore=JSON.stringify(map(last).journey);
  state.step=13;
  p.map=c.Story.ids[last+'_5'];
  const initial=JSON.stringify(p);
  assert.equal(jobs.active().current().training,last+'_5');
  const waiting=names(last);
  assert.equal(waiting.filter(n=>n===teacher).length,1);
  if(job==='archer')assert.ok(!waiting.includes('검은 망토 서린'));
  assert.equal(JSON.stringify(p),initial);
  assert.ok(roads.dialogueFace(teacher));assert.ok(roads.dialogueBust(teacher));
  p.level=30;
  assert.equal(jobs.active().current().promotion,true);
  assert.deepEqual(names(last),waiting);
  p.secondJob='promoted';
  assert.ok(names(last).includes(resident));
  assert.equal(JSON.stringify(map(last).journey),mapBefore);
  if(job==='archer')assert.ok(!names(last).includes(teacher));
  // An older save can reopen the same map before the last report.
  c.p=JSON.parse(initial);c.p.story.journal.pilgrimage[last].step=12;
  assert.deepEqual(names(last),before);
 });
}
test('The atlas requests marks by destination ID, never the current map, without editing quest or portrait names',()=>{
 const {c,p,jobs,roads,names,map,last}=fixture('archer');
 p.map=c.Story.ids[last+'_5'];
 p.story.journal.pilgrimage[last].step=13;
 const marks=new Map([[last,'report'],['pinewatch','sideOffer']]),calls=[];
 // This test exercises the UI contract only. The archive owns cross-town reports.
 c.LeafJobChapters={...jobs,archiveMark:key=>{calls.push(key);return marks.get(key)??null},
  archive(){throw Error('must not read a different town via player location')}};
 const initial=JSON.stringify(p),cast=JSON.stringify(jobs.active().plan().people);
 const direct=names(last);
 assert.ok(direct.includes('[보고] 기록관 마렌'));
 assert.ok(names('pinewatch').includes('[수락] 기록관 마렌'));
 assert.ok(names('reedveil').includes('기록관 마렌'));
 assert.deepEqual(calls,[last,'pinewatch','reedveil']);
 direct.length=0;
 marks.delete(last);marks.set('pinewatch','report');
 assert.ok(names(last).includes('기록관 마렌'));
 assert.ok(names('pinewatch').includes('[보고] 기록관 마렌'));
 assert.ok(roads.dialogueFace('기록관 마렌'));assert.ok(roads.dialogueBust('기록관 마렌'));
 assert.equal(JSON.stringify(jobs.active().plan().people),cast);
 const n=calls.length,field=roads.info(map(last+'_5'));
 assert.ok(field.monster);assert.deepEqual(Array.from(field.npcs),[]);
 assert.deepEqual(Array.from(roads.info({harvest:{},journey:{},range:'Lv.20',npcs:[{npcName:'린'}]}).npcs),['린']);
 assert.equal(calls.length,n);
 assert.equal(JSON.stringify(p),initial);
});
