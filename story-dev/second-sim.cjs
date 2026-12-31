'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const flush=()=>new Promise(r=>setImmediate(r));
function world(job,{installCities=true}={}){
 const c={window:null,p:{job:job==='warrior'?job:null,level:job==='warrior'?25:10,hp:150,x:360,y:574,story:{chapter:1,history:{},journal:{windhaven:{destinationJob:job,farewellJob:job,passageJob:job,arrivedJob:job},harvest:{i:job==='warrior'?22:0}}}},
 MAPS:[],GROUND:574,started:true,activeCharacterSlot:0,menuOpen:null,leafSound:{play(){}},Story:{here:()=>false,ids:{},paused:false,control:()=>'',scatter(){}},mobs:[],
 JOBS:{[job]:{name:job}},ROUTE_FIELDS:{[job]:[]},Windhaven:{data:{springs:{}}},save(){return true},hud(){},msg(){},
 maxHP:()=>100,maxMP:()=>100,prepareChangedPlayerArt(){},refreshMenus(){},advancementStarted:null,
 openMenu(id){c.menuOpen=id},setFirstJob(id){c.p.job=id;c.p.equipment={}},gainXP(v){c.xp+=v},xp:0,xpToNextLevel:l=>100*l,
 LeafSprings:{interact:()=>false},StoryEvents:{active:()=>false,play:()=>Promise.resolve('complete')},Image:class{},loadMap(i){c.p.map=i;c.p.story.place=c.MAPS[i].storyId;c.mobs=[];c.LeafRoads.enter()},
 W:1280,cam:0,cameraForPlayer(){return 0},spawn:(x,y)=>({x,y,alive:true}),performance};
 c.window=c;vm.createContext(c);
 const run=file=>vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c,{filename:file});
 for(const file of 'job-chapters stonewind ashgate frostkeep dawnwall stillwater wordfall unbound vowelspring pinewatch reedveil saltflight nightpine emberstep tidebreak cinderpit openhand expeditions'.split(' '))run('events/'+file);
 for(const file of ['maps/roads30','maps/capital-wards','maps/city-drills','maps/oath-trials','events/first-oath'])run(file);
 c.LeafRoads.install();
 const start=job==='warrior'?'caldeonAcademy':'landing_'+job;
 c.p.story.place=start;
 c.p.map=c.Story.ids[start]=c.MAPS.push({storyId:start,width:1980,landingJob:job})-1;
 if(installCities)c.LeafRoads.installCities();
 return c;
}

// Come back through the same doors after the ceremony. The existing road
// simulations begin at the dock and verify the first regular mission there.
async function completeFirstOath(c,ops={}){
 const {LeafRoads:r,LeafJobChapters:j,LeafFirstOath:o,MAPS}=c;
 const job=c.p.story.journal.windhaven.arrivedJob,key=j.paths[job][0];
 const dock='landing_'+job,hall=key+'_hall',room=()=>MAPS[c.p.map].storyId;
 // Relative to each station. A second contact on the same spot is
 // intentional for the fighter's open palm and breathing exercises.
 const offsets={
  mage:[[-60,60],[0],[0]],
  archer:[[0],[60],[-60]],
  fighter:[[0,0],[0,0],[-60,60]]
 }[job];
 const say=ops.say||(()=>j.speak()||r.talk());
 const walk=to=>{
  const d=r.gates().find(x=>MAPS[x.to].storyId===to);
  assert(d,room()+' → '+to);
  c.p.x=d.x;c.p.y=c.GROUND;
  assert((ops.travel||r.portal)());assert.equal(room(),to);
  if(d.arrival!=null)assert.equal(c.p.x,d.arrival);
 };
 assert(!c.p.job&&offsets);
 const xp=c.p.xp;
 for(let stage=0;stage<=6;stage++){
  const area=[dock,key,hall][Math.min(stage,2)];
  if(room()!==area){
   const next=r.gates().find(d=>MAPS[d.to].storyId===area);
   assert(next);assert.equal(r.guidance()?.[2],next.x);
   walk(area);
  }
  await ops.reloadOath?.(stage,walk);
  assert.equal(room(),area);
  const plan=o.plan();
  assert.equal(plan?.stage,stage,job+' oath at '+area);
  assert.equal(plan.map,area);
  assert.equal(plan.x,[350,1440,535,935,1260,1580,535][stage]);
  for(const offset of offsets[stage-3]||[0]){
   const x=plan.x+offset;
   assert.equal(o.plan()?.stage,stage);assert.equal(c.p.job,null);
   assert.equal(r.guidance()?.[2],x);
   Object.assign(c.p,{x,y:c.GROUND});
   assert.equal(r.guidance()?.[0],'talk');
   assert(say(),job+' oath stage '+stage+' x='+x);
   await flush();
   assert.equal(room(),area);assert.equal(c.p.xp,xp);
  }
 }
 assert.equal(c.p.job,job);assert.equal(c.p.equipment.weapon,({mage:'staff',fighter:'handWrap',archer:'shortbow'})[job]);
 assert(!o.plan());assert.equal(j.active().current().map,key);
 walk(key);walk(dock);assert(!j.speak());
}

function nativeXP(c){
 const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
 let source=fs.readFileSync(root+'/game.js','utf8');
 for(const [file,a,b] of require('./rules.json'))if(file==='game.js'){
  assert.equal(source.split(a).length,2,a.slice(0,45));source=source.replace(a,()=>b);
 }
 Object.assign(c,{skillBudget:()=>0,jobBudget:()=>0,advancementPoints:()=>0,levelUpPending:false});
 Object.assign(c.p,{xp:0,kills:0});
 const a=source.indexOf('const jobLevelXp ='),b=source.indexOf('const advancementArt=',a);
 assert(a>0&&b>a);vm.runInContext(source.slice(a,b)+'\n'+source.split('\n').find(l=>l.startsWith('function gainXP(')),c);
}
module.exports={world,flush,nativeXP,completeFirstOath};
async function journey(c,branch=0,ops={}){
 const {LeafRoads:r,LeafJobChapters:j}=c,hero=()=>c.p,room=()=>c.MAPS[c.p.map];
 const visited=new Set(),history=new Set(),levels=[],extra=[],beforeTraining=[];
 const say=ops.say||(()=>c.MAPS[c.p.map].journey?r.talk():j.speak());
 const walk=to=>{
  const d=r.gates().find(x=>c.MAPS[x.to].storyId===to);
  assert(d,room().storyId+' → '+to);
  c.p.x=d.x;assert((ops.travel||r.portal)());assert.equal(room().storyId,to);
 };
 if(!c.p.job)await completeFirstOath(c,ops);
 const job=c.p.job,route=j.paths[job];let kills=0;
 for(const [part,key] of route.entries()){
  if(room().storyId!==key)walk(key);
  if(ops.survey){
   c.p.x=j.archive().x;assert(j.speak());await flush();
   assert.equal(j.archive().rows.filter(row=>row.status==='active').length,4);
  }
  const api=j.active(),plan=api.plan(),old=JSON.stringify(c.p.story.journal.pilgrimage?.[route[part-1]]);
  assert.equal(api.key,key);assert.equal(plan.rows.length,13);
  if(route[part+1])assert(!j.eligible(route[part+1]));
  for(const q of plan.rows){
   assert.equal(api.current().id,q.id);
   assert(!history.has(q.id));history.add(q.id);
   assert(plan.people[q.who]&&plan.places[q.map]);assert(q.line&&!q.line.includes('undefined'));
   if(room().storyId!==q.map)walk(q.map);
   visited.add(q.map);c.p.x=room().width/2;
   const marker=()=>j.log().find(row=>row.id===q.id);
   const xp=Math.round(c.xpToNextLevel(q.level)*.2);assert.equal(marker().reward.xp,xp);
   if(ops.survey&&room().journey.story&&q.total===3){
    c.p.x=j.archive().x;assert(j.speak());assert(!j.archive());c.p.x=room().width/2;
   }
   if(ops.survey&&room().journey.hunt&&q.kind==='kill'){
    const [node]=r.gatherNodes(room());c.p.x=node.x;
    c.LeafMaterials??={get:id=>({id,gathered:true,name:id})};
    assert(r.beginGather(q));for(let i=0;i<24;i++)r.tick(.25);
    assert(c.p.story.gathering.cooldowns[node.id]);c.p.x=room().width/2;
   }
   await ops.start?.(q);
   if(q.kind==='kill'){
    assert(!r.ready());assert(!j.conclude());
    for(let n=0;n<q.total;n++){
     if(!n)for(let tick=0;tick<(room().journey.hunt?.slots.length||1)+1;tick++)r.tick(.2);else r.tick(4);
     const candidates=c.mobs.filter(m=>m.alive);
     const fresh=ops.survey&&candidates.find(m=>!c.p.story.monsterBook?.entries?.[key+'/'+m.monsterId]?.kills);
     const m=fresh||(branch&1?candidates.at(-1):candidates[0]);
     assert(m,q.id);assert(m.hp>0&&m.level>=10);
     if(!n)assert.equal(candidates.length,q.total===1?1:room().journey.hunt.slots.length);
     assert(!api.record(c.activeCharacterSlot,q.id,{kind:'kill',mob:m}));
     if(ops.hit)ops.hit(m,n,q);
     else{m.alive=false;m.death=0;r.killed(m)}
     assert(m.paid);const before=c.p.xp;
     r.killed(m);assert.equal(c.p.xp,before);kills++;
     assert.equal(j.tally(key),n+1);
     if(!n)await ops.reload?.(q);
    }
    r.tick(.1);assert(!c.mobs.some(m=>m.alive));await ops.victory?.(q);
   }
   if(q.kind==='inspect'){
    assert(!r.ready());assert(!j.conclude());
    for(let n=1;n<=q.total;n++){
     const i=branch&2?q.total-n+1:n;
     c.p.x=520+(room().width-1040)*i/(q.total+1);
     if(n<q.total){say();assert.equal(j.tally(key),n);say();assert.equal(j.tally(key),n);await ops.reload?.(q)}
    }
   }
   if(q.kind!=='inspect')assert(r.ready(),q.id);
   const before=c.p.xp,cost=c.xpToNextLevel(c.p.level);
   say();assert(!j.conclude());await flush();
   assert(marker().claimed,q.id);assert.equal(c.p.xp,(before+xp)%cost,q.id);
   assert.equal(JSON.stringify(c.p.story.journal.pilgrimage?.[route[part-1]]),old);
   if(branch&4)await ops.reload?.(q);
  }
  assert(api.completed());
  if(ops.survey){
   const a=j.archive();assert.equal(a.rows.filter(v=>v.status==='ready').length,4);
   c.p.x=a.x;assert(j.speak());await flush();assert.equal(j.archive().mark,null);
   const afterPaid=JSON.stringify(c.p);assert(j.speak());await flush();assert.equal(JSON.stringify(c.p),afterPaid);
  }
  beforeTraining.push([hero().level,hero().xp]);
  const goal=plan.rows[0].level+5;
  let free=0;
  if(ops.train&&c.p.level<goal){
   const ids=Object.keys(plan.places).slice(2,7);
   for(const id of ids)walk(id);
   while(!room().journey.hunt)walk(ids[ids.indexOf(room().storyId)-1]);
   const lanes=room().journey.hunt.slots;
   const forecast=ops.circuit&&goal===30?r.trainingKills(c.p.map):null;
   while(c.p.level<goal){
    assert(free<(ops.trainingCap??700),key);r.tick(5);
    // Play through the spawn mix used by the on-screen estimate. Always
    // choosing the first monster can turn an entire field into a single level.
    const pick=()=>c.mobs.find(m=>m.alive&&(!ops.circuit||m.lane===free%lanes.length));
    for(let i=0;i<lanes.length+4&&!pick();i++)r.tick(1);
    const m=pick();assert(m,key+' lane '+free%lanes.length);
    if(ops.hit)ops.hit(m,free,plan.rows.at(-1));
    else{m.alive=false;m.death=0;r.killed(m)}
    assert(m.paid);free++;kills++;
   }
   if(forecast!=null)assert.equal(free,forecast,'Lv.30 preview vs actual XP '+key);
   for(let i=ids.indexOf(room().storyId)-1;i>=0;i--)walk(ids[i]);
   walk(key);
  }
  extra.push(free);levels.push([hero().level,hero().xp]);
  assert.equal(api.log().length,13);
 }
 assert.equal(visited.size,7*route.length);assert.equal(history.size,13*route.length);
 assert(j.active().current().promotion);
 return {levels,kills,walk,extra,beforeTraining};
}
module.exports.journey=journey;
function region(name,job,part){
 const test=require('node:test');
 const api=c=>c['Leaf'+name[0].toUpperCase()+name.slice(1)];
 test(name+' · no early entry, retired mentors or receipts from another job',async()=>{
  const c=world(job),p=c.p,j=c.LeafJobChapters;
  p.job=job==='mage'?'fighter':'mage';
  assert(!api(c).current());assert(!api(c).canEnter());assert(!j.speak());
  p.job=job;p.level=30;
  if(part>0){
   assert(!api(c).current());assert(!api(c).canEnter());
   assert(!c.LeafRoads.gates().some(d=>c.MAPS[d.to].storyId===name));
  }else{
   p.job=null;
   c.StoryEvents.play=async()=>'interrupt';assert(j.speak());await flush();assert(!p.job);
   c.StoryEvents.play=async()=>'complete';await completeFirstOath(c);
   assert.equal(p.job,job);assert.equal(p.equipment.weapon,({mage:'staff',fighter:'handWrap',archer:'shortbow'})[job]);
   assert(!j.speak());assert.equal(c.xp,0);
  }
 });
 test(name+' · stable reports, stale saves and checks on every objective',async()=>{
  const c=world(job),j=c.LeafJobChapters,p=c.p;let here=0;nativeXP(c);
  await journey(c,7,{survey:true,start(q){
   if(j.active()!==api(c))return;
   here++;assert.equal(api(c).current().id,q.id);assert(!api(c).atMentor());assert(!api(c).atLeon());
   assert.equal(j.tally(name),0);
   const wrong={kind:q.kind,key:q.target+'_99',mob:{alive:false,source:name,roadMap:q.map,monsterId:q.target}};
   assert(!api(c).record(0,q.id,wrong));assert(!api(c).record(1,q.id,wrong));
   assert.equal(j.tally(name),0);
  },reload(){
   p.story=JSON.parse(JSON.stringify(p.story));
  }});
  assert.equal(here,13);
  const saved=JSON.stringify(p.story);assert.equal(api(c).log().length,13);
  assert(api(c).completed());assert(!j.eligible('stonewind'));
  assert.equal(JSON.stringify(p.story),saved);
 });
}
module.exports.region=region;
