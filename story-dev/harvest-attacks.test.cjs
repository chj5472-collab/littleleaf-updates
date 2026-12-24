'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {setup}=require('./harvest-maps.test.cjs'),{dimensions}=require('./check-map.cjs');
const hunts=['barleyWaves','windmillHill','brookwoodTrail','ag_road','ag_wall','ag_lock','ag_span'];
const dist=__dirname+'/dist/';
const load=(c,f)=>vm.runInContext(fs.readFileSync(dist+f+'.js','utf8'),c);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function field(c,id){
 const map=c.go(id);
 for(let n=0;n<9;n++)c.LeafRoads.tick(.16);
 assert.equal(c.mobs.length,8);
 return map;
}
function loot(){
 const c=setup({Image:class{async decode(){}}});
 for(const file of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','materials'])load(c,'gear/'+file);
 load(c,'events/harvest-errands');
 c.document={createElement:()=>({getContext:()=>({translate(){},rotate(){},clearRect(){},fillRect(){},beginPath(){},arc(){},fill(){}})})};
 const src=fs.readFileSync(__dirname+'/story.js','utf8');
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 vm.runInContext(`const pickups=[],get=()=>p.story,questArt={ash_shadow:{},hoist_cog:{}};
  ${slice('function itemNotice(','const nearDrop=')}
  ${slice('function credit(','// Both renderers')}
  window.drops=pickups;Math.random=()=>0;`,c);
 return c;
}
test('12 distinct materials follow the native 40% roll, inventory, source, price and codex',()=>{
 const c=loot(),api=c.LeafMaterials,ids=new Set();
 for(const f of hunts){
  field(c,f);
  for(const m of c.mobs.slice(0,2)){
   const item=api.forMonster(m.monsterId);
   assert.equal(item.source,m.name);assert.equal(item.price,m.level-2);
   assert.deepEqual(dimensions(dist+item.image.src),[96,96]);
   assert(c.LeafRoads.getFieldDrops(c.LeafRoads.monsterBook().find(r=>r.id===m.source+'/'+m.monsterId)).some(d=>d.id===item.id));
   c.drops.length=0;
   vm.runInContext('Math.random=()=>.4',c);c.scatter(m,{});assert(!c.drops.length);
   vm.runInContext('Math.random=()=>.39999',c);c.scatter(m,{});assert.equal(c.drops[0].type,'misc');
   assert(c.credit(c.drops[0]).includes(item.name));ids.add(item.id);
  }
 }
 assert.equal(ids.size,12);assert.equal(api.entries(JSON.parse(JSON.stringify(c.p))).length,12);
 assert(!api.forMonster('arden'));assert.equal(api.forMonster('barleyPheasant').image.src,'gear/material-12.webp');
});
test('Ag_lock has distinct pickup slots for the two quest items, regular loot, coin and both equipment drops',()=>{
 const c=loot();field(c,'ag_lock');
 const j=c.p.story.journal;
 j.harvest={i:15,kills:0,items:0,accepted:true,sites:[],paid:[]};
 j.entries={'side:shadow-cloak':{counts:[0]}};
 const m=c.mobs.find(v=>v.monsterId==='coil');
 m.paid=true;m.alive=false;
 c.LeafFirstJob={get:()=>({})};
 c.scatter(m,{coins:1,first:[{itemId:'shared_vampire_shirt',lines:1},{itemId:'shared_vampire_pants',lines:1}]});
 assert.deepEqual(Array.from(c.drops.slice(0,4),d=>d.value),['ash_shadow','hoist_cog',1,'brass_centipede_shell']);
 assert.equal(new Set(c.drops.map(d=>d.offset)).size,6);
 for(const d of c.drops.slice(0,4))c.credit(d);
 assert.equal(j.entries['side:shadow-cloak'].counts[0],1);assert.equal(j.harvest.items,1);
 assert.equal(c.p.story.materials.brass_centipede_shell,1);
});
function audioWorld(){
 const calls=[],loads=[],stops=[];
 const node=()=>({connect(){},disconnect(){}});
 const ac={state:'running',currentTime:1,decodeAudioData:async f=>f,
  createBufferSource:()=>({...node(),start(...args){calls.push([this.buffer,...args])},stop(){stops.push(this)}}),
  createGain:()=>({...node(),gain:{value:1}}),createStereoPanner:()=>({...node(),pan:{value:0}})};
 const c=setup({document:{hidden:false},leafSound:{storyBus:()=>({ac,out:{gain:{value:1}}})},
  fetch:async name=>{loads.push(name);return {ok:true,arrayBuffer:async()=>name}}});
 return {c,ac,calls,loads,stops};
}
test('Two species per field, one cue per action, both directions, matching texture cells and landing timing',async()=>{
 const {c,ac,calls,loads}=audioWorld(),fx=c.LeafHarvestAttacks,ai=c.LeafHarvestCombat;
 const ctx=new Proxy({globalAlpha:1,drawImage(im,sx,sy,w,h){
  assert.equal(w,208);assert.equal(h,208);assert(sx>=0&&sy>=0&&sx+w<=832&&sy+h<=832);
  this.count++;
 },count:0},{get:(o,k)=>o[k]??(()=>{})});
 for(const id of hunts){
  const map=field(c,id);
  loads.length=0;fx.enter(map);await flush();assert.equal(loads.length,2);
  for(const file of loads)assert.equal(fs.readFileSync(dist+file).toString('ascii',0,4),'OggS');
  for(const m of c.mobs.slice(0,2)){
   const [im]=fx.images([m.monsterId]);im.naturalWidth=832;
   assert.deepEqual(dimensions(dist+im.src),[832,832]);
   for(const special of [false,true])for(const dir of [-1,1]){
    const count=calls.length,drawn=ctx.count;
    m.x=m.home;m.y=m.base;c.p.x=m.x+dir*30;
    m.harvest.cool=0;m.harvest.turn=+special;ai.patrol(m,.01);
    for(let i=0;i<85;i++){
     ac.currentTime+=.016;ai.strike(m,.016);fx.draw(ctx,m);
     if(special&&m.monsterId==='stoneGoat'&&i<63)assert.equal(calls.length,count);
    }
    assert.equal(calls.length,count+1,m.monsterId);assert(ctx.count>drawn);
    assert(calls.at(-1)[0].endsWith('/'+m.monsterId+'.ogg'));
    assert.equal(calls.at(-1)[2],special?1.2:0);
   }
  }
 }
});
test('Cancel during windup, deduplicate, mute and disconnect voices on travel',async()=>{
 const {c,ac,calls,stops}=audioWorld(),fx=c.LeafHarvestAttacks,ai=c.LeafHarvestCombat;
 fx.enter(field(c,'barleyWaves'));await flush();
 const m=c.mobs[0];c.p.x=m.x+20;m.harvest.cool=0;ai.patrol(m,.01);m.hurt=.1;
 assert(!ai.strike(m,.4));assert.equal(calls.length,0);assert(!m.harvest.cast);
 for(let i=0;i<7;i++)fx.trigger(m,{special:true},.9);
 assert.equal(calls.length,1);
 ac.currentTime+=1;c.document.hidden=true;fx.trigger(m,{special:false},.5);
 assert.equal(calls.length,1);c.document.hidden=false;
 fx.enter(c.go('ag_keep'));assert.equal(stops.length,1);
 fx.trigger(m,{special:false},.5);assert.equal(calls.length,1);
});
