'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {setup}=require('./harvest-maps.test.cjs'),{dimensions}=require('./check-map.cjs');
const flush=()=>new Promise(r=>setImmediate(r));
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
 talk(620);c.go('boarGlen');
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
 frames(400);assert(sounds.some(n=>n.includes('drain')));assert(texts.includes('아직, 이름을 잊지 않았어.'));
 assert.equal(sounds.filter(n=>n.includes('humanity')).length,1);sounds.length=0;tap();hold('KeyX');walk(25);frames(600);
 assert(j['side:albert-6'].receipt);assert.equal(sounds.filter(n=>n.includes('humanity')).length,2);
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
