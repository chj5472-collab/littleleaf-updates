'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname;
const tags=require(path.join(root,'rules.json')).find(r=>r[2].includes('events/job-chapters.js'))[2];
const events=Array.from(tags.slice(tags.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
const scripts=[...new Set([...events,'gear/materials.js','events/life.js','maps/roads30.js'])].map(f=>{
 const filename=path.join(root,'dist',f);
 return new vm.Script(fs.readFileSync(filename,'utf8'),{filename});
});
function setup(job){
 const journal={windhaven:{arrivedJob:job},harvest:{i:22},pilgrimage:{},surveys:{}};
 const p={job,level:29,xp:0,hp:100,x:0,y:574,story:{chapter:1,journal}};
 const c={p,MAPS:[],GROUND:574,W:1280,cam:0,time:0,mobs:[],started:true,menuOpen:false,activeCharacterSlot:0,
  keys:new Set(),bindings:{},action:null,performance,ROUTE_FIELDS:{[job]:[-1]},Image:class{},
  Story:{ids:{},paused:false,control:()=> 'SPACE',scatter(){}},Windhaven:{data:{springs:{}}},
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true,seed:1,hurt:0,knock:0}),save:()=>true,hud(){},msg(){},
  xpToNextLevel:lv=>lv*100,gainXP(n){p.xp+=n}};
 c.window=c;vm.createContext(c);
 for(const script of scripts)script.runInContext(c);
 const f=c.LeafRoads,j=c.LeafJobChapters;f.install();
 function go(map){
  p.map=c.Story.ids[map];p.y=574;p.x=32;c.mobs=[];f.enter();return c.MAPS[p.map];
 }
 return {c,p,f,j,journal,go};
}
const jobs=['archer','fighter','mage','warrior'];
test('first class · wood and other samples count once per hunting ground, including saved cooldowns',()=>{
 for(const job of jobs){
  const {p,j,f,journal,go}=setup(job);
  for(const key of j.paths[job]){
   const progress=journal.pilgrimage[key]={step:0,count:0,seen:[]};
   journal.surveys[key]={paid:{}};
   const hunts=j.active().plan().rows.filter(q=>q.kind==='kill'&&q.total>1);
   const sample=()=>j.log().find(q=>q.id==='survey:'+key+':1');
   function gather(i,n){
    const map=go(hunts[i].map),node=f.gatherNodes(map)[n];
    p.x=node.x;assert.equal(f.talk(),true);
    for(let t=0;t<node.seconds+.25;t+=.25)f.tick(.25);
    assert(p.story.materials[node.itemId]);assert(p.story.gathering.cooldowns[node.id]);
   }
   gather(0,3);
   assert.equal(sample().objectives[0].count,1,key+' wood');
   assert.equal(sample().region,go(hunts[1].map).name);
   gather(0,0);
   assert.equal(sample().objectives[0].count,1,key+' same map');
   gather(1,3);
   p.story.gathering=JSON.parse(JSON.stringify(p.story.gathering));
   for(const id of Object.keys(p.story.gathering.cooldowns))p.story.gathering.cooldowns[id]=1;
   assert.equal(sample().status,'ready',key+' old cooldown');
   assert.equal(sample().map,sample().requestMap);
   journal.surveys[key].paid[1]=sample().reward.xp;
   assert.equal(sample().status,'completed');
   progress.step=13;
  }
 }
});
function scan(job,check){
 const w=setup(job),{c,p,j,f,journal,go}=w;
 for(const key of j.paths[job]){
  const progress=journal.pilgrimage[key]={step:0,count:0,seen:[]};
  journal.surveys[key]={paid:{}};
  const rows=j.active().plan().rows;
  for(const [i,q] of rows.entries()){
   if(q.kind!=='kill')continue;
   progress.step=i;progress.count=0;p.level=q.level;
   const m=go(q.map),lanes=m.journey.hunt?.slots.length||1;
   for(let k=0;k<lanes+4;k++)f.tick(.2);
   assert.equal(c.mobs.length,lanes,m.storyId);
   check(w,m,q,progress);
  }
  progress.step=13;
 }
}
test('first class · live spawns, atlas, portal labels and distribution bands agree',()=>{
 let fields=0,bosses=0;
 const issues=[];
 for(const job of jobs)scan(job,({c,f},m,q)=>{
  const levels=c.mobs.map(v=>v.level),lo=Math.min(...levels),hi=Math.max(...levels);
  const expected=String(lo)+(hi>lo?'~'+hi:'');
  const info=f.info(m);
  if(info.level!==expected)issues.push(m.storyId+' '+info.level+' → '+expected);
  const distribution=f.catalog().find(row=>row.mapId===m.storyId);
  assert.equal(distribution.min,m.min);
  if(m.journey.hunt){
   fields++;
   assert.equal(distribution.max,m.min+2);
   if(m.range!=='Lv.'+expected)issues.push(m.storyId+' '+m.range);
   const names=[...new Set(c.mobs.map(v=>v.name))].join(' · ');
   assert.equal(info.monster,names);
   assert.equal(q.label,names+' 토벌');
  }else bosses++;
  for(const v of c.mobs){
   assert.equal(v.level,v.roadBoss?q.level:m.min+v.species%3,v.name);
   const entry=f.monsterBook().find(row=>row.key===v.source&&row.monsterId===v.monsterId);
   assert.equal(entry.sources.find(s=>s.id===m.storyId)?.level,v.level,v.name);
  }
 });
 assert.equal(fields,52);assert.equal(bosses,13);assert.deepEqual(issues,[]);
});
test('first class · mixed packs use one kill objective and count distinct species for the survey',()=>{
 for(const job of ['archer','fighter'])scan(job,({c,p,j,f,journal},m,q,progress)=>{
  if(!m.journey.hunt)return;
  const key=m.journey.key;
  const survey=()=>j.log().find(z=>z.id==='survey:'+key+':0');
  const species=new Set();
  delete p.story.monsterBook;
  for(const v of c.mobs){
   if(species.has(v.monsterId))continue;
   species.add(v.monsterId);
   const n=Math.min(29,v.level,p.level),ratio=150+80*Math.floor((n-10)/5);
   const amount=c.xpToNextLevel(n)/ratio;
   const before=p.xp+(journal.routeCarry||0);
   v.alive=false;f.killed(v);f.killed(v);
   assert.equal(progress.count,species.size,v.name);
   assert.equal(survey().objectives[0].count,Math.min(4,species.size));
   assert(Math.abs(p.xp+(journal.routeCarry||0)-before-amount)<1e-6,v.name);
  }
 });
});
test('first class · the field guide describes observed fleeing, not aerial attacks',()=>{
 const names=new Set();
 for(const job of jobs){
  const fleeing=new Set();
  let world;
  scan(job,({c,p,f},m)=>{
   world={c,f};
   if(!m.journey.hunt)return;
   for(const v of c.mobs){
    const x=v.x;v.hp=v.maxHP-1;p.x=x+90;p.y=v.base;
    f.patrol(v,.1);
    if(v.brain.kind!=='F')continue;
    assert(v.x<x);assert.equal(v.y,v.base);
    fleeing.add(v.name);names.add(v.name);
   }
  });
  if(!fleeing.size)continue;
  class Node{
   constructor(tag){Object.assign(this,{tag,style:{},children:[],attrs:{},value:'',textContent:''})}
   append(...nodes){this.children.push(...nodes)}
   replaceChildren(...nodes){this.children=nodes}
   setAttribute(k,v){this.attrs[k]=v}
   addEventListener(){} showModal(){} close(){} getContext(){return {drawImage(){}}}
  }
  const {c,f}=world,body=new Node('body');
  c.document={body,createElement:tag=>new Node(tag)};
  c.clearHeldInputs=()=>{};
  assert(f.openFieldBook());
  const text=n=>[n.textContent,...n.children.map(text)].join(' ');
  const find=(n,fn)=>fn(n)?n:n.children.map(x=>find(x,fn)).find(Boolean);
  const search=find(body,n=>n.attrs['aria-label']==='몬스터 검색');
  for(const name of fleeing){
   search.value=name;search.oninput();
   const notes=text(find(body,n=>n.tag==='section'));
   assert(notes.includes(name));assert.match(notes,/물러나|도망|달아나/);
   assert.doesNotMatch(notes,/날아가는 높이/);
  }
 }
 assert.equal(names.size,9);
});
