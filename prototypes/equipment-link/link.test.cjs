const test=require('node:test'),assert=require('node:assert/strict');
const link=require('./story-equipment.js');
test('knife routes to a persistent once-per-character grant, no replay or force',()=>{
 const grants=new Set(),api={grantOnce:({slot,rewardKey,quantity})=>{
  assert.equal(quantity,1);assert.equal(rewardKey,'story.knife');
  if(slot===4)return 'full';
  if(grants.has(slot)) return 'alreadyGranted';
  grants.add(slot);return 'granted';
 }};
 const run=options=>link(api).beforeComplete({quest:'knife',slot:0,...options});
 run({replay:true});run({force:true});assert.equal(grants.size,0);
 assert.equal(run({}),'pass');assert.equal(run({}),'pass');run({slot:1});
 assert.equal(run({slot:4}),'retry');assert.deepEqual([...grants],[0,1]);
});
test('one defeat event per real story enemy',()=>{
 const events=[],l=link({onDefeat:e=>events.push(e)});
 const m={storyMob:true,source:'story',alive:false,base:574,x:720,level:1};
 const c={slot:0,scene:'farm',quest:'grass',dropLevel:1,monsterId:'sample',source:'story',kind:'basic'};
 l.defeated({...m},{...c,source:'debug'});l.defeated({...m,alive:true},c);
 assert(!l.defeated(m,{...c,dropLevel:undefined}));assert(!l.defeated({...m,source:'debug'},c));
 l.defeated(m,c);l.defeated(m,c);assert.equal(events.length,1);assert.equal(events[0].y,574);assert.equal(events[0].source,'story');assert.equal(events[0].dropLevel,1);
});
test('shops only open from corresponding locations',()=>{
 const l=link({openShop:()=>true});
 for(const [scene,target,ok] of [['village','duncan',true],['camp','camp',true],['fire','duncan',false],['camp','duncan',false]])
  assert.equal(l.interact({scene,target}),ok);
});
test('comparison needs confirmation, opening alone never completes',()=>{
 const l=link({openCompare:()=>true});
 const args={quest:'gear',target:'leon',scene:'training'};
 assert(l.interact(args));assert.equal(l.beforeComplete(args),'compare');
 assert.equal(l.beforeComplete({...args,compared:true}),'pass');
});
test('bonuses use percentage points, no duplicate application',()=>{
 const l=link({getBonuses:()=>({attackFlat:0,attackPct:5,walkPct:2})});
 assert.deepEqual(l.bonus(0),{attackFlat:0,attackPct:5,walkPct:2});assert.deepEqual(l.bonus(0),l.bonus(0));
 assert.deepEqual(link().bonus(0),{attackFlat:0,attackPct:0,walkPct:0});
 assert.equal(link().beforeComplete({quest:'knife'}),'unavailable');
});
test('fixed weapon attack belongs only to the adventurer and percentages are bounded',()=>{
 const l=link({getBonuses:()=>({attackFlat:4,attackPct:32,walkPct:15})});
 assert.equal(l.bonus(0,null).attackFlat,4);assert.equal(l.bonus(0,'warrior').attackFlat,0);
 assert.equal(link().bonus(0,null).attackFlat,0);
 assert.deepEqual(l.bonus(0),{attackFlat:4,attackPct:19,walkPct:10});
});
test('backfill eligibility needs a receipt and is independent of purchase or sale',()=>{
 const l=link(),p={story:{id:'gate'},gear:{collection:['iron_dagger'],claimed:{}}};
 assert.equal(l.knifeBackfill(p),false);
 p.story.history={knife:{xp:75,coins:15}};
 assert.equal(l.knifeBackfill(p),true);
 p.gear.claimed['story.knife']=true;
 assert.equal(l.knifeBackfill(p),false);
});
test('close events preserve cancellation and teardown unsubscribes once',()=>{
 let notify,removed=0;
 const l=link({onWindowClosed:f=>{notify=f;return ()=>removed++}});
 const out=[],stop=l.onWindowClosed(e=>out.push(e));
 const e={kind:'compare',quest:'gear',slot:0,compared:false};
 notify(e);stop();stop();notify({...e,compared:true});
 assert.deepEqual(out,[e]);assert.equal(removed,1);
});
