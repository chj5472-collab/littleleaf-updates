'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {setup}=require('./harvest-maps.test.cjs'),{dimensions}=require('./check-map.cjs');
const flush=()=>new Promise(r=>setImmediate(r));
function field(c){
 const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
 let game=read('../overlay/dist/game.js');
 for(const [file,a,b] of JSON.parse(read('rules.json')))if(file==='game.js'){
  assert.equal(game.split(a).length,2,a.slice(0,60));game=game.replace(a,()=>b)
 }
 new vm.Script(game);
 function part(a,b){const start=game.indexOf(a),end=game.indexOf(b,start);assert(start>=0&&end>start,a);return game.slice(start,end)}
 const noop=()=>{};
 Object.assign(c,{custom:{},MAP_LAYOUT_VERSION:1,kingFight:null,characterSlotKey:i=>'slot'+i,localStorage:{setItem:(k,v)=>{c.stored=JSON.parse(v).p}}});
 vm.runInContext(part('function save(){','function round(').replace('function save(){','function saveSlot(){'),c);
 Object.assign(c,{atob,time:0,immune:0,action:null,floats:[],cam:0,leafSound:{play:noop},isPaladin:()=>false,isBreaker:()=>false,
  tickBurn:noop,showPlayerDamage:noop,recordAdventurerHit:noop,absorbIceDamage:n=>n,LeafFieldReaction:{active:()=>false,begin:cb=>cb()},
  JOB_SKILLS:{doubleAttack:{}},JOBS:{warrior:{skills:[]}},basicPower:()=>100});
 c.Story.healed=noop;
 c.loadMap=i=>{
  if(c.MAPS[c.p.map]?.albertArena&&c.p.map!==i)c.LeafFather.combat.release();
  c.p.map=i;c.mobs=[];c.immune=1;
  if(c.MAPS[i].albertArena)c.LeafFather.combat.enter()
 };
 vm.runInContext(part('function damageMob(','function launchRock(')+part('function monsterHitHeight(','function segmentCrossesMonster(')+
  part('function potion(){','function travelPortal()')+
  'function fieldTick(dt){immune=Math.max(0,immune-dt);time+=dt;const oni=false,mobArt=null;'+part('for(const m of mobs){\nif(m.albert){','updateWeaponIdle(dt);')+'}',c);
 for(const file of ['gear/golden-cross','gear/crescent','events/consumables'])vm.runInContext(read('dist/'+file+'.js'),c);
 c.p.jobSkills={doubleAttack:1,crescentSlash:1};c.p.mp=17;c.p.potions=3;
 return n=>{for(let i=0;i<n;i++)c.fieldTick(.05)}
}

function world(){
 const c=setup(),p=c.p,keys={},texts=[],sounds=[];
 let now=0,callback,clock=0;
 const noop=()=>{},g=new Proxy({createRadialGradient:()=>({addColorStop:noop}),fillText:v=>texts.push(v)},{get:(o,k)=>o[k]??noop});
 Object.assign(c,{performance:{now:()=>now},Image:class{async decode(){}},Audio:class{constructor(url){sounds.push(url)}async play(){} pause(){}},
  addEventListener:(k,v)=>keys[k]=v,removeEventListener:k=>delete keys[k],requestAnimationFrame:f=>callback=f,
  clearHeldInputs:noop,bindings:{talk:'KeyV',basic:'KeyX'},document:{getElementById:()=>null,body:{appendChild:noop},createElement:()=>({getContext:()=>g,style:{},remove:noop})},
  hero:noop,SproutPortal:{draw:noop},damage:()=>10000,incomingDamage:n=>n,console:{error:e=>{throw e}},maxHP:()=>200,
  activeCharacterSlot:0});
 c.StoryEvents.travelPose=()=>({cycle:0});
 p.equipment={weapon:'greatsword'};p.level=18;p.coins=0;Object.assign(p.story.journal,{entries:{},pins:[],muted:[]});
 for(const f of ['gear/model','gear/ledger','gear/weapon-catalog','gear/first-job-data','gear/first-job-drops','gear/shared-armor','gear/first-job','gear/options','assets/story/albert/albert','events/albert-story','events/harvest-errands'])
 vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c,{filename:f});
 c.StoryDialogue.open=(q,m,cb)=>{assert(q.fieldLines.length);cb()};
 const a=c.LeafHarvestErrands;
 function tap(k='Space'){hold(k);up(k)}
 function hold(code){keys.keydown?.({type:'keydown',code,preventDefault:noop,stopImmediatePropagation:noop})}
 function up(code){keys.keyup?.({type:'keyup',code,preventDefault:noop,stopImmediatePropagation:noop})}
 function frames(n){for(let i=0;i<n;i++){now+=50;const fn=callback;callback=null;fn?.(now);clock++}}
 function walk(n){const k=n>0?'ArrowRight':'ArrowLeft';hold(k);frames(Math.abs(n));up(k)}
 function talk(x){p.x=x;assert(a.talk(),'talk '+x)}
 c.go('boriyeoul');
 return {c,a,talk,walk,tap,hold,up,frames,p,texts,sounds,j:p.story.journal.entries};
}
test('Night farm and forest native dimensions and illustration panels',()=>{
 for(const k of ['night','forest','memory'])assert.deepEqual(dimensions(__dirname+'/dist/assets/story/albert/'+k+'.webp'),k==='memory'?[1536,1024]:[1672,941]);
});
test('Fence to epilogue, investigation resume, two-way travel, battle and one gift',async()=>{
 const {c,a,p,j,talk,tap,frames,walk,hold,texts,sounds}=world();
 assert(!a.quests().some(q=>['side:shadow-cloak','side:boar-glen'].includes(q.id)));
 const tick=field(c);talk(620);c.go('boarGlen');
 for(let i=0;i<30;i++){
  const m={road:true,source:'ashgate',roadMap:'boarGlen',monsterId:'maneBoar',paid:true,alive:false,roadSlot:0};
  const drop=a.roll(m,()=>0);assert(!a.roll(m,()=>0));if(drop)assert(a.collect(drop));
 }
 assert.equal(a.quests().at(-1).status,'ready');
 c.go('boriyeoul');talk(620);for(const x of [493,1330,205])talk(x);
 talk(620);await flush();frames(500);assert(!c.Story.paused);
 talk(1840);await flush();frames(800);talk(805);talk(620);await flush();frames(620);
 walk(20);tap();tap();assert.equal(j['side:albert-5'].counts[0],1);
 tap('Escape');assert(!c.Story.paused);talk(620);await flush();walk(64);tap();tap();
 walk(23);tap();frames(1);assert(texts.includes('달빛이 머무는 숲'));
 walk(-8);tap();frames(1);assert(texts.includes('보리여울 농장 · 밤'));
 walk(9);tap();walk(8);tap();tap();walk(20);tap();tap();walk(22);tap();for(let i=0;i<7;i++){frames(1);tap()}
 assert(j['side:albert-5'].receipt);walk(24);tap();frames(360);
 assert(!c.Story.paused);assert(c.MAPS[p.map].albertArena);assert.equal(p.hp,100);assert.equal(p.mp,17);
 c.potion();assert.equal(p.hp,150);assert.equal(p.mp,40);assert.equal(p.potions,2);
 assert(c.saveSlot());assert.equal(c.stored.map,c.Story.ids.boriyeoul);assert.equal(c.stored.potions,2);assert.equal(c.stored.hp,150);
 const initial=c.mobs[0];for(let i=0;i<400&&c.mobs[0]===initial;i++)tick(1);assert(sounds.some(n=>n.includes('drain')));
 assert.notEqual(initial,c.mobs[0]);assert.equal(p.hp,200);assert.equal(p.potions,2);
 const boss=c.mobs[0];sounds.length=0;p.x=boss.x-120;
 c.action={kind:'doubleAttack',dir:1,elapsed:.46,duration:.5,impactAt:.15};
 c.LeafGoldenCross.step(c.action);assert.equal(c.floats.length,2);assert(boss.hp<boss.maxHP);
 c.damageMob(boss,'megaSlash',1,1e6);const half=boss.hp;
 c.damageMob(boss,'burn',1,1e6);assert.equal(boss.hp,half);assert.equal(half,Math.ceil(boss.maxHP*.5));tick(61);
 c.damageMob(boss,'earthQuake',1,1e6);assert.equal(boss.hp,Math.ceil(boss.maxHP*.2));tick(61);
 c.damageMob(boss,'basic',1,1e6);assert.equal(boss.hp,Math.ceil(boss.maxHP*.05));assert(boss.alive);tick(24);await flush();
 assert(j['side:albert-6'].receipt);assert.equal(sounds.filter(n=>n.includes('humanity')).length,2);
 assert.equal(c.MAPS[p.map].storyId,'boriyeoul');
 frames(2900);assert(!c.Story.paused);talk(620);
 assert(j['side:albert-7'].receipt);assert(p.story.history.albert);assert(p.gear.claimed['side:albert-7']);
 assert.equal(p.coins,900);talk(620);assert.equal(p.coins,900);
 assert.equal(a.quests().filter(q=>q.id.startsWith('side:albert-')&&q.claimed).length,7);
});
test('Legacy cloak receipt prevents an extra grant',()=>{
 const {p,j,talk}=world();j['side:shadow-cloak']={receipt:{xp:123}};
 for(let i=1;i<=6;i++)j['side:albert-'+i]={receipt:{},counts:[1]};
 j['side:albert-7']={counts:[1]};talk(620);
 assert.equal(p.coins,500);assert.equal(j['side:albert-7'].receipt.items.length,0);
});
test('Full pack preserves the reunion and retries after a save round trip',()=>{
 const {c,p,j,talk}=world(),ledger=vm.runInContext('StoryLedger',c);
 const live=ledger.session(p,0);
 for(let i=1;i<=6;i++)j['side:albert-'+i]={receipt:{},counts:[1]};
 j['side:albert-7']={counts:[1]};
 while(live.model.receive('shared_rabbit_hat')){}
 talk(620);assert(!j['side:albert-7'].receipt);assert.equal(p.coins,0);
 p.story.journal=JSON.parse(JSON.stringify(p.story.journal));
 p.gear.inventory.pop();talk(620);talk(620);
 assert.equal(p.coins,500);assert.equal(p.gear.inventory.filter(x=>x.itemId==='shared_vampire_cape').length,1);
});
test('Existing hunts and paid-only shadow exchange remain accessible',()=>{
 const {c,j,p,a,talk}=world();
 j['side:boar-glen']={counts:[49],found:[]};
 c.go('boarGlen');a.roll({road:true,source:'ashgate',roadMap:'boarGlen',monsterId:'maneBoar',paid:true,alive:false,roadSlot:0});
 c.go('boriyeoul');talk(620);assert(j['side:boar-glen'].receipt);
 talk(620);assert(j['side:albert-1']);
 j['side:shadow-cloak']={counts:[30],found:[]};j['side:albert-7']={counts:[1],receipt:{items:['shared_vampire_cape']}};
 c.go('ashgate');const before=p.coins;talk(2030);assert.equal(p.coins-before,500);assert(j['side:shadow-cloak'].receipt);
});
test('Resume after interruption between battle and sunrise, and skip without a duplicate reward',async()=>{
 const {c,j,p,talk,tap,frames}=world();
 for(let i=1;i<=6;i++)j['side:albert-'+i]={receipt:{},counts:[1]};
 j['side:albert-7']={counts:[0]};talk(620);await flush();frames(45);tap('Escape');
 assert(!c.Story.paused);assert(!j['side:albert-7'].counts[0]);
 talk(620);await flush();tap('Enter');assert(!c.Story.paused);talk(620);talk(620);assert.equal(p.coins,500);
});
test('All three weapon kits can use a piercing crescent, potions and the usual mana pool',async()=>{
 for(const kit of ['greatsword','dualBlades','swordShield']){
  const {c,p,j,talk,tap}=world(),tick=field(c);
  for(let i=1;i<=5;i++)j['side:albert-'+i]={receipt:{},counts:[1]};
  j['side:albert-6']={counts:[0]};p.equipment.weapon=kit;p.level=22;
  talk(620);await flush();tap('Enter');
  const b=c.mobs[0];assert(b.albert&&!c.Story.paused);
  assert(c.LeafConsumables.use('mixed_potion',0).ok);
  const a=c.action={kind:'crescentSlash',dir:1,elapsed:.32};
  c.LeafCrescent.step(a);c.LeafCrescent.tick(1.1);assert(b.hp<b.maxHP,kit);
  p.story.consumables.counts.small_mp_potion=1;p.mp=2;c.menuOpen='inventory';
  assert(c.LeafConsumables.use('small_mp_potion',0).ok);
  assert.equal(p.mp,40);c.menuOpen=null;
  tick(24);assert.equal(b.action,'claw');tick(25);
  tick(24);assert.equal(b.action,'bats');tick(12);
  const hp=b.hp;c.damageMob(b,'basic',1,9999);assert.equal(b.hp,hp);
  c.loadMap(c.MAPS[p.map].albertHome);assert.equal(c.MAPS[p.map].storyId,'boriyeoul');
  assert(!j['side:albert-6'].receipt);
 }
});

test('Scene loading verifies loaded WebP pixels after decode rejection and still rejects broken assets',async()=>{
 const rule=require('./rules.json').find(([file,needle])=>file==='title-screen.js'&&needle.includes('decodedImages.has'));
 let closed=0;
 const verify=vm.runInNewContext('(async image=>{'+rule[2]+'})',{
  decodedImages:new WeakSet(),
  createImageBitmap:async image=>{
   if(image.corrupt)throw Error('broken bitmap');
   return {close(){closed++}};
  }
 });
 const image={complete:true,naturalWidth:1672,async decode(){throw Error('decode failed')}};
 await verify(image);
 assert.equal(closed,1);
 await assert.rejects(verify({...image,naturalWidth:0}),/decode failed/);
 await assert.rejects(verify({...image,corrupt:true}),/broken bitmap/);
 await verify({complete:true,naturalWidth:200});
 assert.equal(closed,1);
});
for(const second of ['darkKnight','bladeDancer','paladin']){
 test(second+' · 동문을 지난 뒤 보리여울의 남은 의뢰를 시작해도 수확제와 지급 기록은 그대로다',()=>{
  const {c,a,p,talk}=world(),book=p.story.journal;
  p.level=60;p.secondJob=second;
  assert(!c.LeafHarvest.unlocked());
  book.harvest={i:21,items:0,kills:0,sites:[],paid:[],accepted:false};
  assert(!c.LeafHarvest.unlocked());assert(!a.quests().some(q=>q.id==='side:albert-1'));
  book.harvest.i=22;book.harvest.paid[21]=510;
  const previous=JSON.stringify(book.harvest);
  assert(c.LeafHarvest.unlocked());
  for(const id of ['side:lost-sheep','side:albert-1'])assert.equal(a.quests().find(q=>q.id===id)?.status,'available',id);
  assert(c.LeafHarvest.log().every(q=>q.claimed));
  assert.equal(c.LeafHarvest.board(),false);assert(!c.LeafHarvest.guidance());
  talk(620);
  assert.equal(a.quests().find(q=>q.id==='side:albert-1')?.status,'active');
  assert.equal(JSON.stringify(book.harvest),previous);
  p.job='archer';assert(!c.LeafHarvest.unlocked());
 });
}
