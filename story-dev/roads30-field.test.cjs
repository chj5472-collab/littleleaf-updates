'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const rules=require('./rules.json'),tag=rules.find(r=>r[2].includes('events/job-chapters.js'))[2];
const events=Array.from(tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
function fixture(){
 const c={MAPS:[],Story:{ids:{}},p:{map:0,hp:10},Windhaven:{data:{springs:{}}},GROUND:574,
  W:1280,cam:0,immune:0,menuOpen:false,mobs:[],Image:class{naturalWidth=0}};
 c.window=c;vm.createContext(c);
 for(const f of [...events,'maps/terrain-traversal.js','maps/roads30.js'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f,'utf8'),c);
 c.LeafRoads.install();c.climb=vm.runInContext('TerrainTraversal',c);return c;
}
test('ladders and ropes reach solid ledges, travel both ways and detach on map exit',()=>{
 const {MAPS,climb}=fixture(),ids=new Set();
 for(const map of MAPS){
  const t=map.traversal;
  if(!map.journey.hunt||!map.platforms.length){assert(!t);continue}
  assert(t.climbs.length);assert.equal(t.movers.length,0);
  if(map.journey.key!=='ashgate'){
   assert.deepEqual(Array.from(t.climbs,a=>a.type).sort(),['ladder','rope']);
   assert(t.climbs[0].x<map.width/2-100&&t.climbs[1].x>map.width/2+100);
  }
  for(const a of t.climbs){
   if(map.journey.key==='ashgate')assert.equal(a.type,'ladder');
   assert(!ids.has(a.id));ids.add(a.id);
   assert(map.platforms.some(b=>b.y===a.top&&b.x+40<a.x&&b.x+b.w-40>a.x));
   assert.equal(a.bottom,574);
   assert.equal(climb.enter(map).length,map.platforms.length);
   const p={x:a.x,y:574};
   for(const up of [true,false]){
    assert(climb.attach(map,p,up?-1:1));
    for(let n=0;n<150&&climb.climbing(map);n++)climb.stepClimb(map,p,1/60,{up,down:!up});
    assert.equal(p.y,up?a.top:574);assert.equal(climb.climbing(map),null);
   }
   assert(climb.attach(map,p,-1));climb.enter(MAPS[0]);assert.equal(climb.climbing(map),null);
  }
 }
 assert.equal(ids.size,125);
});
test('every new hunting deck has a safe two-way jump path and the original eight spawns',()=>{
 const {MAPS,climb}=fixture();
 const fields=MAPS.filter(m=>m.journey.hunt&&m.journey.key!=='ashgate');
 assert.equal(fields.length,60);
 assert.equal(new Set(fields.map(m=>JSON.stringify(m.platforms))).size,60);
 const longRows=new Set();
 for(const m of fields){
  // The original eight anchors remain in their existing order. Additional
  // lanes use the density limits below, outside the archived chapters.
  const slots=m.journey.hunt.slots.slice(0,8),ledges=climb.enter(m);
  if(['stonewind','frostkeep'].includes(m.journey.key))assert.equal(m.journey.hunt.slots.length,8);
  const floor={x:0,y:574,w:m.width};
  assert.equal(slots.length,8);
  assert.equal(slots.filter(s=>s.y===574).length,2);
  assert.equal(new Set(ledges.map(b=>b.y)).size,3);
  for(const s of slots){
   assert(s.x>610&&s.x<m.width-610,m.storyId+' gate');
   assert([floor,...ledges].some(b=>b.y===s.y&&b.x+140<=s.x&&s.x<=b.x+b.w-140));
   for(const other of slots)if(other!==s&&other.y===s.y)assert(Math.abs(s.x-other.x)>=315);
  }
  const capacity=Math.max(...ledges.map(b=>slots.filter(s=>s.y===b.y&&s.x>=b.x&&s.x<=b.x+b.w).length));
  assert(capacity>=3&&capacity<=5);longRows.add(capacity);
  for(const a of m.traversal.climbs){
   assert(!ledges.some(b=>b.y>a.top&&a.x>=b.x-40&&a.x<=b.x+b.w+40));
   assert(slots.every(s=>s.y<a.top||Math.abs(s.x-a.x)>=125));
  }
  for(const b of ledges){
   assert(b.x>=440&&b.x+b.w<=m.width-440&&b.w>=320);
   const candidates=[floor,...ledges].filter(a=>a.y>b.y&&a.y-b.y<=118);
   // Ascending by one tier at a time proves a path all the way from the
   // ground. Check both sides of the landing window at native game gravity.
   const lower=candidates.find(a=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>=150);
   assert(lower,m.storyId+' missing approach');
   const mid=(Math.min(lower.x+lower.w,b.x+b.w)+Math.max(lower.x,b.x))/2;
   for(const x of [mid-28,mid,mid+28])for(const hz of [30,60,120]){
    assert(!m.traversal.climbs.some(c=>c.top<lower.y&&Math.abs(c.x-x)<=32));
    for(const up of [true,false]){
     let y=up?lower.y:b.y+2,vy=up?-650:110,landed=null;
     for(let tick=0;tick<hz*2&&!landed;tick++){
      const old=y;vy+=1550/hz;y+=vy/hz;
      landed=[floor,...ledges].filter(d=>climb.landed(d,x,old,y,vy)).sort((a,b)=>a.y-b.y)[0];
     }
     assert.equal(landed,up?b:lower,m.storyId+' '+hz+' Hz');
    }
   }
  }
 }
 assert.deepEqual([...longRows].sort(),[3,4,5]);
});
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
test('96 chapter variants use actual patched patrol, ledge limits, attack warnings and ranged hits',{skip:!fs.existsSync(root+'/game.js')},()=>{
 let game=fs.readFileSync(root+'/game.js','utf8');
 for(const [file,from,to] of rules)if(file==='game.js'){
  assert.equal(game.split(from).length,2,from.slice(0,60));game=game.replace(from,()=>to);
 }
 new vm.Script(game);assert(game.includes('LeafRoads.bossBar(ctx)'));
 const c=fixture(),{p,MAPS}=c,counts=new Set(),modes=new Set();
 const from=game.indexOf('const patrolDt='),to=game.indexOf(';',game.indexOf('const crystalHit=',from))+1;
 assert(from>0&&to>from);
 const move=vm.runInContext('(m,dt,time)=>{const mobArt=null,oni=null,WORLD=MAPS[p.map].width,platforms=MAPS[p.map].platforms;{'+game.slice(from,to)+'return crystalHit}',c);
 for(const [i,map] of MAPS.entries()){
  const j=map.journey;if(!j.hunt)continue;p.map=i;
  const names=Object.keys(c['Leaf'+j.key[0].toUpperCase()+j.key.slice(1)].plan().enemies);
  for(const [lane,slot] of j.hunt.slots.entries()){
   const {x,y}=slot,species=names.indexOf(slot.monsterId);
   const m={road:true,x,y,home:x,base:y,seed:1,lane,species,alive:true,hp:100,maxHP:100,knock:0,hurt:0,stun:0};
   p.x=x+172;p.y=y;move(m,1/60,0);assert(Number.isFinite(m.x));
   const ai=m.brain;assert.equal(ai.alert>0,!ai.passive);
   m.hp=80;let warned=false,airborne=false,hit=false;
   for(let n=1;n<=240;n++){
    m.age=n/60;if(move(m,1/60,m.age))hit=true;
    if(ai.wind>0)warned=true;if(m.y<y)airborne=true;
    if(y<574)assert(map.platforms.some(b=>b.y===y&&m.x>=b.x+12&&m.x<=b.x+b.w-12));
    assert(Math.abs(m.x-x)<=295&&m.y<=y);
   }
   if(['R','D','J'].includes(ai.kind))assert(warned,j.key+' '+slot.monsterId);
   if(ai.kind==='J')assert(airborne);
   if(ai.kind==='R')assert(hit);
   modes.add(ai.kind);counts.add(j.key+species);
  }
 }
 assert.equal(counts.size,96);assert.equal(modes.size,6);
});
test('weather is layered behind platforms, with lower opacity in boss rooms',()=>{
 const c=fixture();
 for(const [i,map] of c.MAPS.entries()){
  c.p.map=i;let max=0,depth=0,terrain=false;
  // The cave has its own nested translation. The outer translation starts the terrain pass.
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),
   save(){depth++},restore(){depth--},translate(){if(depth===1)terrain=true}},{get:(o,k)=>o[k]??(()=>{}),
   set(o,k,v){if(k==='globalAlpha'&&!terrain)max=Math.max(max,v);o[k]=v;return true}});
  map.leafField.draw(ctx,0,1280,55);
  assert(terrain&&max>0&&max<=(map.journey.i===6 ? .141 : .241));
 }
});
function rangeFields(c){
 const keys=new Set(Object.values(c.LeafJobChapters.paths).flat());
 const fields=c.MAPS.filter(m=>m.journey.hunt&&keys.has(m.journey.key));
 assert.equal(keys.size,13);assert.equal(fields.length,52);
 for(const key of keys)assert.equal(fields.filter(m=>m.journey.key===key).length,4,key);
 return fields;
}
test('52 job fields fill the ground and all three terraces with clear ladders and landing margins',()=>{
 const c=fixture();
 for(const m of rangeFields(c)){
  const id=m.storyId,slots=m.journey.hunt.slots;
  const species=new Set(slots.slice(0,8).map(s=>s.monsterId));
  const ground=slots.filter(s=>s.y===574);
  assert(slots.length>=16&&slots.length<=25,id);
  assert(ground.length>=8&&ground.length<=10,id);
  assert.equal(new Set(slots.map(s=>s.y)).size,4,id);
  const ledge=(b,s)=>s.y===b.y&&s.x>=b.x+96&&s.x<=b.x+b.w-96;
  for(const b of m.platforms)assert(slots.some(s=>ledge(b,s)),id+' empty ledge '+b.x);
  for(const s of slots){
   assert(s.monsterId&&species.has(s.monsterId),id);
   assert(s.x>=530&&s.x<=m.width-530,id+' gate');
   assert(s.y===574||m.platforms.some(b=>ledge(b,s)),id+' ledge');
   for(const t of slots)if(t!==s&&s.y===t.y)assert(Math.abs(s.x-t.x)>=214,id+' spacing');
   for(const a of m.traversal.climbs)assert(s.y<a.top||Math.abs(s.x-a.x)>=125,id+' climb');
  }
  for(const s of slots.slice(8).filter(s=>s.y===574)){
   assert(Math.abs(s.x-m.width/2)>=136,id+' investigation');
   assert(c.LeafRoads.gatherNodes(m).every(n=>Math.abs(n.x-s.x)>=116),id+' gathering');
  }
 }
});
test('all 52 active hunt objectives repopulate original and added lanes without duplicates or early credit',()=>{
 const c=fixture(),f=c.LeafRoads,chapters=c.LeafJobChapters;
 Object.assign(c,{started:true,activeCharacterSlot:1,ROUTE_FIELDS:{},save(){},hud(){},msg(){},gainXP(){},
  xpToNextLevel:()=>3000,spawn:(x,y)=>({x,y,alive:true})});
 let drops=0;c.Story.scatter=()=>drops++;
 for(const m of rangeFields(c)){
  const {job,key,hunt}=m.journey,slots=hunt.slots,id=m.storyId,pilgrimage={};
  c.p={job,map:c.MAPS.indexOf(m),level:30,hp:500,x:220,y:574,
   story:{journal:{pilgrimage,windhaven:{arrivedJob:job},harvest:{i:22}}}};
  for(const prev of chapters.paths[job]){
   if(prev===key)break;
   const book=chapters.active();assert.equal(book.key,prev);
   pilgrimage[prev]={step:book.plan().rows.length,seen:[],count:0};
  }
  const chapter=chapters.active(),step=chapter.plan().rows.findIndex(q=>q.map===id&&q.kind==='kill');
  assert(step>=0,id);pilgrimage[key]={step,count:0,seen:[]};
  assert.equal(chapter.current().map,id);c.mobs=[];f.enter();
  function full(){
   const lanes=new Set();
   for(const mob of c.mobs){
    const slot=slots[mob.lane];
    assert(slot&&mob.alive&&!mob.paid&&!lanes.has(mob.lane),id+' lane '+mob.lane);
    assert.deepEqual([mob.x,mob.y,mob.monsterId,mob.roadMap],[slot.x,slot.y,slot.monsterId,id]);
    lanes.add(mob.lane);
   }
   assert.equal(lanes.size,slots.length,id);
  }
  for(let i=0;i<slots.length+1;i++)f.tick(.15);
  full();
  // Clear all four heights together. Leave one survivor to detect a whole-field reset.
  const alive=c.mobs[1],dead=c.mobs.filter(mob=>mob!==alive);
  assert.equal(new Set(dead.map(mob=>mob.y)).size,4,id);
  const before=drops;
  for(const mob of dead){mob.alive=false;mob.death=0;f.killed(mob);f.killed(mob)}
  assert.equal(drops-before,dead.length,id);
  assert.equal(chapters.tally(key),dead.length,id);
  for(let t=0;t<32;t++)f.tick(.1);
  assert.equal(c.mobs.length,1,id+' before 3.3s');assert.equal(c.mobs[0],alive);
  for(let t=0;t<=slots.length;t++)f.tick(.15);
  full();assert(c.mobs.includes(alive));assert(!dead.some(mob=>c.mobs.includes(mob)));
  assert.equal(chapters.tally(key),dead.length,id);assert.equal(drops-before,dead.length,id);
 }
});
