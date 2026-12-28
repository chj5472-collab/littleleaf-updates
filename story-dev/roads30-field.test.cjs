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
test('ladders reach solid ledges, travel both ways and detach on map exit',()=>{
 const {MAPS,climb}=fixture(),ids=new Set();
 for(const map of MAPS){
  const t=map.traversal;
  if(!map.journey.hunt||!map.platforms.length){assert(!t);continue}
  assert(t.climbs.length);assert.equal(t.movers.length,0);
  for(const a of t.climbs){
   assert.equal(a.type,'ladder');assert(!ids.has(a.id));ids.add(a.id);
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
 assert.equal(ids.size,108);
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
