'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/dist/maps/roads30.js','utf8');
// Access closure helpers only in this isolated test; no new public game APIs.
const instrumented=source.replace('return Object.freeze({resumeTown,','return Object.freeze({roles,roleOf,fieldStats,respawnDelay,rememberRespawn,respawnLeft,prepareCast,advanceCast,drawCast,detail,behavior,palette,resumeTown,');
function setup(){
 const MAPS=[{width:1980,platforms:[],journey:{key:'stonewind',style:0,part:0,i:6}}],p={map:0,x:990,y:574};
 const c={MAPS,p,GROUND:574,W:1280,cam:0,immune:0,Story:{paused:false},menuOpen:null};
 c.window=c;vm.createContext(c);vm.runInContext(instrumented,c);
 return {c,f:c.LeafRoads,map:MAPS[0],p};
}
const keys=['stonewind','ashgate','frostkeep','dawnwall','stillwater','wordfall','unbound','vowelspring','pinewatch','reedveil','saltflight','nightpine','emberstep','tidebreak','cinderpit','openhand'];
function fakeCanvas(){
 const method=(...args)=>assert(args.filter(x=>typeof x==='number').every(Number.isFinite));
 return new Proxy({globalAlpha:1,measureText:()=>({width:50}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??method});
}
test('96 species maintain encounter envelopes, quest respawn and rare/boss cooldowns',()=>{
 const {f}=setup();
 for(const [id,key] of keys.entries())for(let species=0;species<6;species++){
  const j={key,style:id>>2,part:id%4},level=10+j.part*5+species%3;
  const base=f.encounter(level,false,j.part),stats=f.fieldStats(level,j,species);
  assert(stats.hp/base.hp>=.87&&stats.hp/base.hp<=1.14);
  assert(Math.abs(stats.touch-base.touch)<=3);
  assert.equal(stats.armorPct,base.armorPct);
  assert(f.fieldStats(level,j,species,true).hp>stats.hp*1.8);
  const m={species};assert.equal(f.respawnDelay(m,j,true),3.3);
  assert.equal(f.respawnDelay(m,j,false),2*f.roles[f.roleOf(j,species)][2]);
  assert.equal(f.respawnDelay({...m,roadBoss:true},j,true),4.8);
  assert.equal(f.respawnDelay({...m,rare:true},j,true),80);
  assert.equal(f.respawnDelay({...m,roadRematch:true},j,true),24);
 }
});
test('all role patrols keep raised-platform feet inside their ledge at 30/60/120Hz',()=>{
 const {c,f,map,p}=setup();map.width=4200;map.platforms=[{x:600,y:398,w:300}];p.x=1000;p.y=398;
 for(const [id,key] of keys.entries())for(const hz of [30,60,120])for(let species=0;species<6;species++){
  map.journey={key,style:id>>2,part:id%4};const m={x:750,y:398,base:398,home:750,lane:0,species,alive:true,hp:10,maxHP:20,seed:1};
  for(let n=0;n<6*hz;n++){m.age=n/hz;f.patrol(m,1/hz);assert(m.x>=616-1e-8&&m.x<=884+1e-8);}
 }
});
test('all 16 bosses: three opening and eight enraged casts, finite and aligned telegraphs',()=>{
 const {c,f,map,p}=setup(),g=fakeCanvas();
 for(const [id,key] of keys.entries()){
  map.journey={key,style:id>>2,part:id%4,i:6};
  for(const late of [false,true])for(const x of [80,990,1900]){
   p.x=x;
   const m={hp:late?50:100,maxHP:100,roadBoss:true,species:6,alive:true,x:990,y:574};
   let cast,slots=new Set();
   for(let turn=0;turn<(late?8:3);turn++){
    cast=f.prepareCast(m,map.journey,cast);slots.add(cast.slot);
    assert.equal(cast.id,id);assert.equal(cast.late,late);assert(cast.events.length);
    for(const e of cast.events){
     assert(e.r>0&&e.lead>0&&e.at>0&&e.at+e.duration<cast.end);
     assert([e.center,e.travel,e.lock].every(Number.isFinite));
     cast.t=Math.max(0,e.at-e.lead/2);f.drawCast(g,cast);
     cast.t=e.at;f.drawCast(g,cast);
    }
   }
   assert.equal(slots.size,3);
  }
 }
});
test('actual boss strike: ground, sky, gap boundaries and moving front',()=>{
 const {c,f,p}=setup();
 const m={alive:true,roadBoss:true,pulse:10,hp:100,maxHP:100};
 function hit(kind,x,y,travel=0,duration=0){
  p.x=x;p.y=y;m.duel={t:.9,end:3,events:[{at:1,center:990,r:60,kind,lead:.8,lock:0,travel,duration}]};
  return f.strike(m,.2);
 }
 assert(hit('ground',1050,574));assert(!hit('ground',1051,574));
 assert(!hit('ground',990,518));assert(hit('ground',990,519));
 assert(hit('sky',990,518));assert(!hit('sky',990,519));
 assert(!hit('gap',1050,574));assert(hit('gap',1051,574));
 assert(hit('wave',1140,574,1000,1));assert(!hit('wave',1140,518,1000,1));
});
test('terrain decorations stay finite across maps and scroll positions',()=>{
 const {f,map}=setup();map.width=4800;
 for(const [id,key] of keys.entries())for(const i of [1,2,3,4,5]){
  map.journey={key,style:id>>2,part:id%4,i,hunt:{},hollow:{x:2000}};
  for(const view of [0,1280,3520])f.detail(fakeCanvas(),map,view,1280,1.5);
 }
});

test('saved rare and rematch timers retain the full doubled wait',()=>{
 const {f,p}=setup();p.story={};
 for(const seconds of [80,24]){
  f.rememberRespawn('field',seconds);
  const end=p.story.roadRespawns.field;
  assert.equal(f.respawnLeft('field',seconds,end-seconds*1000),seconds);
  assert.equal(f.respawnLeft('field',seconds,end-500),.5);
  assert.equal(f.respawnLeft('field',seconds,end),0);
 }
});
