'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const routes={
 warrior:['stonewind','ashgate','frostkeep','dawnwall'],
 mage:['stillwater','wordfall','unbound','vowelspring'],
 archer:['pinewatch','reedveil','saltflight','nightpine'],
 fighter:['emberstep','tidebreak','cinderpit','openhand']
};
const order=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const scripts=[...order.slice(order.indexOf('events/job-chapters.js')).matchAll(/events\/([\w-]+)\.js/g)]
 .map(([,name])=>new vm.Script(fs.readFileSync(__dirname+'/dist/events/'+name+'.js','utf8'),{filename:name}));
const game=fs.existsSync(root+"/game.js")?fs.readFileSync(root+"/game.js","utf8"):null;
const xp=game&&vm.runInNewContext(game.match(/const jobLevelXp = (\[[^\]]+\])/)[1]);
const apiFor=(c,key)=>c['Leaf'+key[0].toUpperCase()+key.slice(1)];
function setup(job){
 const c={started:true,activeCharacterSlot:1,GROUND:574,ROUTES:{[job]:0},ROUTE_FIELDS:{[job]:[98]},
  MAPS:[{room:true},{leonX:350}],mobs:[],menuOpen:null,Story:{paused:false,ids:{ridge:1}},save(){},hud(){},nearbyMentor:()=>job,
  p:{job,level:10,xp:0,hp:100,map:0,x:350,y:574,coins:0,potions:0,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},rewards:{}},
  gainXP(x){const p=c.p;p.xp+=x;while(p.xp>=xp[p.level-10])p.xp-=xp[p.level++-10]}
 };
 c.window=c;vm.createContext(c);for(const script of scripts)script.runInContext(c);
 return c;
}
for(const [job,keys] of Object.entries(routes))for(const route of [0,1,2,3,4,5,6,7]){
 test(job+' 10→30 decisions '+route,{skip:!game&&"Set LEAF_TEST_DIST"},()=>{
  const c=setup(job),locations={ridge:1,['mentor_'+job]:0},seen=new Set();
  for(const [part,key] of keys.entries()){
   const api=apiFor(c,key),plan=api.plan(),choice=part?(route>>(part-1))&1:({mage:1,archer:[1,2,0],fighter:[0,1,0,2]})[job];
   assert.equal(plan.rows.length,26);assert.equal(c.LeafJobChapters.active(),api);
   const coins=c.p.coins;
   assert.equal(c.p.level,10+part*5);assert.equal(c.p.xp,0);
   const old=keys.slice(0,part).map(k=>JSON.stringify(c.p.story[k]));
   for(const id of Object.keys(plan.places).slice(1))locations[id]=c.MAPS.push({storyId:id})-1;
   for(const [i,row] of plan.rows.entries()){
    if(i===1){
     if(!part){c.p.rewards[98]=true;c.gainXP(750)}
     assert(!api.current());assert(!api.bind({index:()=>1,near:()=>true}));
     assert(api.bind({index:id=>locations[id],near:(map,id)=>id===c.near}));
    }
    const q=api.current();assert.equal(q?.id,row.id);assert(!seen.has(q.id));seen.add(q.id);
    assert.equal(q.level,c.p.level,q.id);assert(q.lines.every(([a,b])=>a&&b));
    assert(plan.places[q.map]&&plan.people[q.who]);
    const p=c.p;p.map=locations[q.map];c.near=q.target;
    if(q.decision)assert(!api.finish(1,q.id,-1));
    if(row.variants)assert.equal(q.label,row.variants[c.p.story[key].decision]?.label||row.label);
    if(q.kind==="kill"&&q.total>1)assert.equal(q.total%5,0,q.id);
    if(q.kind==='kill')assert(plan.enemies[q.target]);
    if(q.kind!=='talk')for(let j=0;j<q.total;j++){
     const mob={source:key,monsterId:q.target,alive:false};c.mobs=[mob];
     const event={kind:q.kind,mob,key:q.order?.[j]||q.target+'_'+(j+1)};
     c.near=event.key;
     if(!j){assert(!api.record(0,q.id,event));assert(!api.finish(1,q.id))}
     assert(api.record(1,q.id,event),q.id);if(!j)assert(!api.record(1,q.id,event));
     if(q.kind==="kill"&&part)assert.equal(c.LeafExpeditions.killXP(10+part*5,q.total===1),(q.total===1?[100,150,180,210]:[20,25,30,35])[part]);
     if(q.kind==='kill')c.gainXP((q.total===1?[100,150,180,210]:[20,25,30,35])[part]);
    }
    if(part&&i===25)assert.equal(q.lines[1][1],row.replies[p.story[key].decision][1]);
    assert(api.finish(1,q.id,choice),q.id);c.p=JSON.parse(JSON.stringify(p));assert(!api.finish(1,q.id,choice));
   }
   assert.equal(c.p.coins-coins,[293,501,601,701][part],key);
   assert(api.completed());assert.equal(api.log().length,26*(part+1));
   assert.deepEqual(keys.slice(0,part).map(k=>JSON.stringify(c.p.story[k])),old);
   if(part<3){
    const next=apiFor(c,keys[part+1]),items=c.p.story[key].items;
    c.p.story[key].items={};assert(!next.current());c.p.story[key].items=items;
    c.p.level--;assert(!next.current());c.p.level++;
   }
  }
  assert.deepEqual([c.p.level,c.p.xp,seen.size],[30,0,104]);
  assert(!c.LeafJobChapters.active().current());
  for(const k of Object.values(routes).flat())if(!keys.includes(k))assert(!c.p.story[k]);
 });
}
test('F8 reader previews 16 volumes, both paths, and never writes the player',()=>{
 const c=setup('archer'),before=JSON.stringify(c.p),ids=new Map();
 class Element{
  constructor(){this.children=[];this.selectedIndex=-1}
  set innerHTML(html){for(const [,id] of html.matchAll(/id="([^"]+)"/g))ids.set(id,new Element())}
  add(x){this.children.push(x);if(this.selectedIndex===-1)this.selectedIndex=0}
  get value(){return this.children[this.selectedIndex]?.value||''}
  replaceChildren(){this.children=[];this.selectedIndex=-1}
  prepend(){} after(){} setAttribute(){}
  append(x){this.children.push(x)}
 }
 const el=id=>ids.get('lab-'+id);
 Object.assign(c,{$:id=>ids.get(id),document:{getElementById:id=>ids.get(id),head:new Element(),body:new Element(),createElement:()=>new Element()},
  addEventListener(){},Option:class{constructor(text,value){this.value=value;this.text=text}},save(){assert.fail('save in reader')}});
 ids.set('settings-test',new Element());c.Story.stages=[];
 vm.runInContext(fs.readFileSync(__dirname+'/lab.js','utf8'),c);
 el('book').onclick();
 const set=(id,i)=>{el(id).selectedIndex=i;el(id).onchange()};
 let total=0;
 for(let j=0;j<4;j++){
  set('path',j);
  for(let v=0;v<4;v++){
   set('volume',v);
   const plan=apiFor(c,Object.values(routes)[j][v]).plan();
   for(let i=0;i<(v?2:1);i++){
    if(v)set('branch',i);set('scene-index',0);
    for(const row of plan.rows){
     const text=el('script').children.map(x=>x.textContent).join(' ');
     assert(text.includes(row.id));assert(!text.includes('undefined'));total++;
     if(row.replies)assert(text.includes(row.replies[el('branch').value][1]));
     if(row.variants)assert(text.includes(row.variants[el('branch').value]?.label||row.label));
     if(!el('next').disabled)el('next').onclick();
    }
    assert(el('next').disabled);el('prev').onclick();assert.equal(el('scene-index').selectedIndex,24);
   }
  }
 }
 assert.equal(total,728);assert.equal(JSON.stringify(c.p),before);
});
