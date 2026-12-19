'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function fixture(){
 const c={started:true,activeCharacterSlot:1,GROUND:574,ROUTES:{warrior:0},ROUTE_FIELDS:{warrior:[98]},MAPS:[{room:true}],mobs:[],
  menuOpen:null,Story:{paused:false},nearbyMentor:()=>'warrior',save(){},hud(){},
  p:{job:'warrior',level:10,xp:0,hp:100,map:0,y:574,coins:0,potions:0,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},rewards:{}},
  gainXP(x){const p=c.p;p.xp+=x;while(p.level<15&&p.xp>=750+100*(p.level-10))p.xp-=750+100*(p.level++-10)}
 };
 c.window=c;vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/job-chapters.js','utf8'),c);
 vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/stonewind.js','utf8'),c);
 const api=c.LeafStonewind,plan=api.plan(),locations={mentor_warrior:0};
 for(const storyId of Object.keys(plan.places).slice(1))locations[storyId]=c.MAPS.push({storyId})-1;
 const adapter={index:id=>locations[id],near:(map,id)=>c.near===id};
 return {c,api,plan,locations,adapter};
}
test('new maps remain gated until all seven exist and the first field reward has been earned',()=>{
 const {c,api,adapter}=fixture();
 assert(!api.bind({...adapter,index:()=>1}));
 assert(api.finish(1,'stonewind:01'));c.p.level=11;
 assert(!api.current());assert(api.bind(adapter));assert(!api.current());
 c.p.rewards[98]=true;assert.equal(api.current().id,'stonewind:02');
 c.p.job='mage';assert(!api.current());c.p.job='warrior';c.p.secondJob='later';assert(!api.current());
});
test('all 26 scenes survive saves, old callbacks, repeated inspections and duplicate monster events',()=>{
 const {c,api,plan,locations,adapter}=fixture();assert(api.bind(adapter));
 c.Story.ids={ridge:c.MAPS.push({leonX:350})-1};
 vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/ashgate.js','utf8'),c);
 assert.equal(plan.rows.length,26);assert.equal(new Set(plan.rows.map(q=>q.id)).size,26);
 for(const q of plan.rows){
  if(q.id==='stonewind:02'){c.p.rewards[98]=true;c.gainXP(750)}
  assert.equal(c.LeafJobChapters.active(),api);assert.equal(api.current()?.id,q.id,q.title);assert(q.lines.every(([speaker,line])=>speaker&&line));
  const p=c.p;p.map=locations[q.map];c.near=q.target;
  assert(!api.finish(0,q.id));c.menuOpen='inventory';assert(!api.finish(1,q.id));c.menuOpen=null;
  if(q.kind!=='talk'){
   assert(!api.finish(1,q.id));
   for(let n=1;n<=q.total;n++){
    const mob={source:'stonewind',monsterId:q.target,alive:false};
    c.mobs=[mob];const event={kind:q.kind,mob,key:q.target+'_'+n};
    c.near=null;if(q.kind==='inspect')assert(!api.record(1,q.id,event));
    c.near=event.key;assert(!api.record(2,q.id,event));assert(api.record(1,q.id,event));
    if(q.kind==='kill')c.gainXP(q.target==='gramor'?100:20);
    p.story=JSON.parse(JSON.stringify(p.story));assert(!api.record(1,q.id,event));
    assert.equal(api.log().at(-1).objectives[0].count,n);
   }
  }
  assert(api.finish(1,q.id));c.p=JSON.parse(JSON.stringify(p));assert(!api.finish(1,q.id));
 }
 assert.equal(c.p.level,15);assert.equal(c.p.xp,0);assert.equal(c.p.potions,9);
 assert.equal(api.log().filter(q=>q.claimed).length,26);assert(!api.current());
 assert.deepEqual(Object.keys(c.p.story.stonewind.items),['old_plan','clasp','heart_shard']);
 assert.equal(c.p.coins,plan.rows.reduce((n,q)=>n+q.reward.coins,0));
 c.p.map=c.Story.ids.ridge;c.p.x=350;
 const next=c.LeafJobChapters.active();
 assert.equal(next,c.LeafAshgate);assert.equal(next.current().id,'ashgate:01');
 assert.equal(next.log().length,27);assert(next.finish(1,'ashgate:01',0));
 assert(!next.current());assert.equal(c.p.story.stonewind.index,26);
});
test('unknown save version and inconsistent receipts are not overwritten',()=>{
 const {c,api}=fixture();
 for(const data of [{version:2},{version:1,index:1,count:0,seen:[],items:{},receipts:{}}]){
  c.p.story.stonewind=data;assert(!api.current());assert(!api.finish(1,'stonewind:01'));assert.equal(c.p.story.stonewind,data);
 }
});
test('legacy hunts retain their count, payout and ready status through reload',()=>{
 const {c,api,plan,locations,adapter}=fixture();assert(api.bind(adapter));
 const i=plan.rows.findIndex(q=>q.kind==='kill'),q=plan.rows[i];
 assert.equal(q.total,10);c.p.level=11;c.p.map=locations[q.map];c.p.rewards[98]=true;
 c.p.story.stonewind={index:i,version:1,count:11,seen:[],items:{},receipts:Object.fromEntries(plan.rows.slice(0,i).map(r=>[r.id,r.reward]))};
 assert.equal(api.current().total,12);assert.equal(api.log().at(-1).objectives[0].count,11);
 const mob={source:'stonewind',monsterId:q.target,alive:false};c.mobs=[mob];
 assert(api.record(1,q.id,{kind:'kill',mob}));c.p=JSON.parse(JSON.stringify(c.p));
 assert.equal(api.log().at(-1).status,'ready');assert(api.finish(1,q.id));assert(!api.finish(1,q.id));
 assert.equal(c.p.xp,q.reward.xp-40);assert.equal(api.log()[i].objectives[0].total,12);
});
