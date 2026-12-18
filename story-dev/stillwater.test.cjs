'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const c={started:true,activeCharacterSlot:1,GROUND:574,ROUTES:{mage:0,warrior:99},ROUTE_FIELDS:{mage:[98]},MAPS:[{room:true}],mobs:[],
  menuOpen:null,Story:{paused:false},nearbyMentor:()=>'mage',save(){},hud(){},
  p:{job:'mage',level:10,xp:0,hp:100,map:0,y:574,coins:0,potions:0,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},rewards:{}},
  gainXP(x){const p=c.p;p.xp+=x;while(p.level<15&&p.xp>=750+100*(p.level-10))p.xp-=750+100*(p.level++-10)}
 };
 c.window=c;
 for(const file of ['job-chapters','stonewind','stillwater','wordfall'])vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c);
 c.Story.ids={ridge:c.MAPS.push({leonX:350})-1};
 const api=c.LeafStillwater,plan=api.plan(),locations={mentor_mage:0};
 for(const storyId of Object.keys(plan.places).slice(1))locations[storyId]=c.MAPS.push({storyId})-1;
 const adapter={index:id=>locations[id],near:(map,id)=>c.near===id};
 return {c,api,plan,locations,adapter};
}
test('only a correct observation completes the lesson and unbuilt exits stay hidden',()=>{
 const {c,api,adapter}=setup();
 const id=api.current().id;
 for(const choice of [0,2,5,undefined])assert(!api.finish(1,id,choice));
 assert(!c.p.story.stillwater);assert(api.finish(1,id,1));c.p.level=11;
 assert(!api.bind({...adapter,index:()=>1}));assert(!api.current());
 assert(api.bind(adapter));assert(!api.current());c.p.rewards[98]=true;
 assert.equal(api.current().id,'stillwater:02');assert(!c.LeafStonewind.current());
 c.p.job='warrior';assert(!api.current());assert.equal(c.LeafStonewind.current().id,'stonewind:01');
 c.p.job='mage';assert.equal(api.current().id,'stillwater:02');
});
test('26 mage scenes, ordered puzzles after reload, combat sources, exact XP and receipts',()=>{
 const {c,api,plan,locations,adapter}=setup();assert(api.bind(adapter));
 assert.equal(plan.rows.length,26);
 for(const q of plan.rows){
  if(q.id==='stillwater:02'){c.p.rewards[98]=true;c.gainXP(750)}
  assert.equal(c.LeafJobChapters.active(),api);assert.equal(api.current()?.id,q.id,q.title);assert(q.lines.every(([speaker,line])=>speaker&&line));
  const p=c.p;p.map=locations[q.map];c.near=q.target;
  assert(!api.finish(0,q.id,1));
  if(q.kind!=='talk'){
   assert(!api.finish(1,q.id));
   for(let n=1;n<=q.total;n++){
    const mob={source:'stonewind',monsterId:q.target,alive:false};
    c.mobs=[mob];const event={kind:q.kind,mob,key:q.order?.[n-1]||q.target+'_'+n};
    if(q.order&&n<q.total){
     c.near=q.order[n];assert(!api.record(1,q.id,{kind:q.kind,key:c.near}));
    }
    c.near=null;assert(!api.record(1,q.id,event));
    c.near=event.key;mob.source='stillwater';assert(!api.record(2,q.id,event));assert(api.record(1,q.id,event));
    if(q.kind==='kill')c.gainXP(q.target==='nere'?100:20);
    c.p.story=JSON.parse(JSON.stringify(c.p.story));assert(!api.record(1,q.id,event));
    assert.equal(api.log().at(-1).objectives[0].count,n);
   }
  }
  assert(api.finish(1,q.id,1));c.p=JSON.parse(JSON.stringify(p));assert(!api.finish(1,q.id,1));
 }
 assert.deepEqual([c.p.level,c.p.xp,c.p.coins,c.p.potions],[15,0,293,9]);
 assert.equal(api.log().filter(q=>q.claimed).length,26);assert(!api.current());
 assert.deepEqual(Object.keys(c.p.story.stillwater.items),['dated_notice','lens','night_glass']);
 c.p.map=c.Story.ids.ridge;c.p.x=350;
 const next=c.LeafJobChapters.active();
 assert.equal(next,c.LeafWordfall);assert.equal(next.current().id,'wordfall:01');
 assert.equal(next.log().length,27);assert(next.finish(1,'wordfall:01',1));
 assert(!next.current());assert.equal(c.p.story.stillwater.index,26);
});
