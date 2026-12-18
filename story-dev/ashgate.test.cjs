'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const c={started:true,activeCharacterSlot:1,GROUND:574,ROUTES:{warrior:0},ROUTE_FIELDS:{warrior:[98]},
  MAPS:[{room:true},{leonX:350}],mobs:[],menuOpen:null,Story:{paused:false,ids:{ridge:1}},save(){},hud(){},
  p:{job:'warrior',level:15,xp:0,hp:100,map:1,x:350,y:574,coins:0,potions:0,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},rewards:{98:true}},
  gainXP(x){const p=c.p;p.xp+=x;while(p.level<20&&p.xp>=1250+120*(p.level-15))p.xp-=1250+120*(p.level++-15)}
 };
 c.window=c;
 for(const file of ['job-chapters','stonewind','stillwater','pinewatch','emberstep','ashgate'])
  vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c);
 const api=c.LeafAshgate,plan=api.plan(),locations={ridge:1};
 for(const storyId of Object.keys(plan.places).slice(1))locations[storyId]=c.MAPS.push({storyId})-1;
 const adapter={index:id=>locations[id],near:(map,id)=>c.near===id};
 const rows=c.LeafStonewind.plan().rows;
 c.p.story.stonewind={version:1,index:rows.length,count:0,seen:[],items:{clasp:1},receipts:Object.fromEntries(rows.map(q=>[q.id,q.reward]))};
 return {c,api,plan,locations,adapter};
}
test('only a completed warrior route hands the clasp to Leon, never another job or a level skip',()=>{
 const {c,api,adapter}=setup(),p=c.p,old=p.story.stonewind;
 for(const job of ['mage','archer','fighter']){
  p.job=job;assert(!api.current());assert.notEqual(c.LeafJobChapters.active(),api);
 }
 p.job='warrior';p.level=14;assert(!api.current());p.level=15;
 delete old.items.clasp;assert(!api.current());old.items.clasp=1;
 delete old.receipts['stonewind:26'];assert(!api.current());old.receipts['stonewind:26']={};
 assert.equal(c.LeafJobChapters.active(),api);assert.equal(api.log().length,27);
 const id=api.current().id;
 p.x=506;assert(!api.finish(1,id,0));p.x=350;
 for(const v of [-1,undefined,2])assert(!api.finish(1,id,v));
 assert(api.finish(1,id,0));assert(!api.current());assert(!api.bind({...adapter,index:()=>1}));
 assert(!api.current());assert(api.bind(adapter));assert.equal(api.current().id,'ashgate:02');
});
for(const choice of [0,1])test('warrior II through both Leon reports, combat, save and choice '+choice,()=>{
 const {c,api,plan,locations,adapter}=setup();assert(api.bind(adapter));
 const old=JSON.stringify(c.p.story.stonewind);
 assert.equal(plan.rows.length,26);
 for(const q of plan.rows){
  assert.equal(c.p.level,q.level,q.title);assert.equal(api.current()?.id,q.id,q.title);
  assert(q.lines.every(([speaker,line])=>speaker&&line));
  const p=c.p;p.map=locations[q.map];c.near=q.target;
  assert(!api.finish(0,q.id,choice));
  if(q.kind!=='talk'){
   assert(!api.finish(1,q.id));
   for(let n=1;n<=q.total;n++){
    const mob={source:'stonewind',monsterId:q.target,alive:false};
    c.mobs=[mob];const event={kind:q.kind,mob,key:q.order?.[n-1]||q.target+'_'+n};
    if(q.order&&n<q.total){
     c.near=q.order[n];assert(!api.record(1,q.id,{kind:q.kind,key:c.near}));
    }
    c.near=null;assert(!api.record(1,q.id,event));
    c.near=event.key;mob.source='ashgate';assert(!api.record(2,q.id,event));assert(api.record(1,q.id,event));
    if(q.kind==='kill')c.gainXP(q.target==='arden'?150:25);
    c.p.story=JSON.parse(JSON.stringify(c.p.story));assert(!api.record(1,q.id,event));
    assert.equal(api.log().at(-1).objectives[0].count,n);
   }
  }
  if(q.id==='ashgate:26')assert.match(api.current().lines[1][1],choice?/명령서/:/이름/);
  assert(api.finish(1,q.id,choice));c.p=JSON.parse(JSON.stringify(p));assert(!api.finish(1,q.id,choice));
 }
 assert.deepEqual([c.p.level,c.p.xp,c.p.potions],[20,0,10]);
 assert.equal(c.p.coins,plan.rows.reduce((sum,q)=>sum+q.reward.coins,0));
 assert.equal(api.log().filter(q=>q.claimed).length,52);assert(api.completed());assert(!api.current());
 assert.equal(JSON.stringify(c.p.story.stonewind),old);assert.equal(c.p.story.ashgate.items.north_writ,1);
});
