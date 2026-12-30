'use strict';
// Regression for the promotion return: an unpinned old notebook appeared in
// the expedition HUD as soon as the player reloaded at the first camp.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {world}=require('./second-sim.cjs');

const careers={mage:'elementalMaster',archer:'heavyArcher',fighter:'qigong',warrior:'paladin'};
function setup(job,kind,ready=false){
 const c=world(job),p=c.p,j=p.story.journal;
 const route=c.LeafJobChapters.paths[job],town=kind==='survey'?route[0]:route.at(-1);
 Object.assign(p,{job,level:30,secondJob:careers[job],xp:88.5});
 Object.assign(j,{entries:{},pins:[],muted:[],pilgrimage:{}});
 for(const k of route)j.pilgrimage[k]={step:13,count:0,seen:[]};
 Object.assign(c.Story,{current:()=>null,stages:[]});
 c.LeafChapter={log:()=>[]};c.LeafEpisodes={};
 for(const file of ['dispatch','dispatch-mage','dispatch-archer','dispatch-fighter','wayboard','quest-log'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c,{filename:file+'.js'});
 // Use real task emitters. Only one signed item is still missing a receipt.
 let index=0;
 if(kind==='survey'){
  index=2;j.surveys={[town]:{paid:{0:150,1:170,3:230},copy:ready}};
 }else if(kind==='dispatch'){
  const [first,...others]=c.LeafDispatch.client(town).pack.fields;
  index=first.i;
  j.dispatch={[town]:{version:1,marks:{[index]:{version:1,read:true,won:ready}},
   paid:Object.fromEntries(others.map(f=>[f.i,1]))}};
 }else j.wayboard={[town]:{0:{version:1,won:ready}}};
 const id=kind+':'+town+':'+index,main='lastleaf:0',local='lastleaf:post:0';
 const camp=c.MAPS.length,field=camp+1;
 for(const stage of [0,1]){
  const storyId='finale_0_'+stage;c.Story.ids[storyId]=c.MAPS.length;
  c.MAPS.push({storyId,finale:{stage,chapter:0}});
 }
 p.map=camp;
 const task=(id,type)=>({id,type,map:camp,status:'active',objectives:[{label:'진행',count:0,total:1}]});
 const story=[task(main,'main')];c.LeafFinale={log:()=>story};
 const log=c.LeafQuestLog;
 return {c,j,p,camp,field,home:c.Story.ids[town],id,main,local,log,view:()=>log.snapshot(),addLocal:()=>story.push(task(local,'side'))};
}
for(const job of Object.keys(careers))for(const kind of job==='warrior'?['survey','wayboard']:['survey','dispatch','wayboard']){
 test(job+' '+kind+' · keep old entries in Q, suppress automatic expedition tracking, restore in the original region',()=>{
  for(const ready of [false,true]){
   const {p,j,view,id,main,camp,field,home}=setup(job,kind,ready);
   for(const map of [camp,field,home,camp]){
    p.map=map;
    const before=JSON.stringify(p),v=view(),entries=v.quests.filter(q=>q.id===id);
    assert.equal(v.split,true);assert.equal(entries.length,1);
    assert.equal(entries[0].status,ready?'ready':'active');
    assert.equal(entries[0].requestMap,home);
    assert.deepEqual(Array.from(v.tracked),map===home?[main,id]:[main]);
    assert.equal(JSON.stringify(p),before);
    assert.equal(j.pins.length,0);assert.equal(j.muted.length,0);
   }
  }
 });
 test(job+' '+kind+' · an explicit pin overrides the local suggestion but never claims the quest',()=>{
  const {p,j,id,main,local,log,view,addLocal,field}=setup(job,kind);
  addLocal();assert.deepEqual(Array.from(view().tracked),[main,local]);
  const old=JSON.stringify(view().quests.find(q=>q.id===id));
  assert.equal(log.track(id,true,1),false);
  assert.equal(log.track(id,true,0),true);assert.equal(j.pins[0],id);
  assert.deepEqual(Array.from(view().tracked),[main,id]);
  p.map=field;assert.deepEqual(Array.from(view().tracked),[main,id]);
  assert.equal(log.track(id,false,0),true);assert(!view().tracked.includes(id));
  assert.equal(JSON.stringify(view().quests.find(q=>q.id===id)),old);
  assert.equal(p.xp,88.5);
 });
}

