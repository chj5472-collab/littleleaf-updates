'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const rules=require('./rules.json'),tag=rules.find(r=>r[2].includes('events/job-chapters.js'))[2];
const events=Array.from(tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
function fixture(){
 const ROUTE_FIELDS={warrior:[0],mage:[1],archer:[2],fighter:[3]},p={job:'warrior',level:30,map:0,hp:100,x:0,y:574,story:{chapter:1},rewards:[true,true,true,true]};
 let now=1700000000000;
 class Clock extends Date{static now(){return now}}
 const c={p,Date:Clock,MAPS:[],GROUND:574,ROUTE_FIELDS,ROUTES:{},Story:{ids:{},paused:false,control:()=> 'SPACE',scatter(){}},
  Windhaven:{data:{springs:{}}},W:1280,cam:0,started:true,menuOpen:null,activeCharacterSlot:1,mobs:[],keys:new Set(),
  bindings:{left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',basic:'KeyX',job1:'KeyA'},action:null,performance,
  Image:class{naturalWidth=20;decode(){return Promise.resolve()} cloneNode(){return new this.constructor()}},
  save(){c.saved=JSON.stringify(c.p)},hud(){},msg(v){c.lastMessage=v},leafSound:{play(){}},gainXP(){},
  spawn(x,y){return {x,y,base:y,home:x,alive:true,seed:1}}};
 c.window=c;vm.createContext(c);
 for(const f of [...events,'gear/materials.js','gear/weapon-catalog.js','gear/shared-armor.js','gear/first-job-data.js','gear/first-job-drops.js','maps/roads30.js'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f,'utf8'),c);
 const f=c.LeafRoads;f.install();f.installSecrets();
 c.LeafJobChapters={active:()=>({current:()=>null,key:c.MAPS[c.p.map].journey.key})};
 const pick=(map)=>{c.p.map=c.MAPS.indexOf(map);c.p.story[map.journey.key]??={index:1};c.p.job=map.journey.job;c.mobs=[];f.enter()};
 const map=c.MAPS.find(m=>m.journey.hunt&&m.journey.job==='warrior');pick(map);
 return {c,f,p,map,pick,advance(ms){now+=ms},step(n=120){for(let i=0;i<n;i++)f.tick(1/60)}};
}
test('240 gather points across 64 hunting maps and 16 hidden maps; all twelve icons and stacks',()=>{
 const {c,f}=fixture(),ids=new Set(),materials=new Set();
 for(const map of c.MAPS){
  const nodes=f.gatherNodes(map);
  if(!map.journey.hunt){assert.equal(nodes.length,0);continue}
  assert.equal(nodes.length,3);assert.equal(new Set(nodes.map(n=>n.kind)).size,3);
  for(const node of nodes){
   assert(!ids.has(node.id));ids.add(node.id);materials.add(node.itemId);
   assert(node.x>300&&node.x<map.width-300);
   assert(node.y===574);
   assert(Math.abs(node.x-(map.journey.hollow?.x??-1000))>=125);
   assert(!map.traversal?.climbs?.some(a=>Math.abs(a.x-node.x)<85));
   assert(c.LeafMaterials.get(node.itemId).image.src.startsWith('data:image/png;base64,'));
  }
  assert.equal(new Set(nodes.map(n=>n.x)).size,3);
 }
 assert.equal(ids.size,240);assert.equal(materials.size,12);
});
test('collect, stack, persist, cooldown across travel/reload, and separate character slots',()=>{
 const {c,f,p,map,pick,advance,step}=fixture(),node=f.gatherNodes(map)[0];
 const stand=()=>{c.p.x=node.x;c.p.y=574};
 stand();assert(f.talk());step();assert.equal(p.story.materials[node.itemId],1);
 assert.equal(c.LeafMaterials.entries(p)[0][0],node.itemId);
 assert.equal(JSON.parse(c.saved).story.materials[node.itemId],1);
 f.talk();step();assert.equal(p.story.materials[node.itemId],1);
 const saved=JSON.parse(JSON.stringify(p.story));p.story=saved;pick(map);stand();f.talk();step();assert.equal(p.story.materials[node.itemId],1);
 advance(51000);f.talk();step();assert.equal(p.story.materials[node.itemId],2);
 const prior=c.p;c.p={...prior,story:{chapter:1,[map.journey.key]:{index:1}}};c.activeCharacterSlot=2;pick(map);stand();f.talk();step();
 assert.equal(c.p.story.materials[node.itemId],1);assert.equal(prior.story.materials[node.itemId],2);
});
test('movement, damage, attack, menu, map transition and slot switch cancel gathering',()=>{
 const {c,f,p,map,pick,step}=fixture(),node=f.gatherNodes(map)[0];
 const start=()=>{p.x=node.x;p.y=574;p.hp=100;c.action=null;c.menuOpen=null;c.keys.clear();assert(f.talk());step(10)};
 const empty=()=>assert.equal(p.story.materials?.[node.itemId]||0,0);
 start();p.x+=20;step();empty();
 start();p.hp--;step();empty();
 start();c.keys.add('KeyA');step();empty();
 start();c.menuOpen='inventory';step();empty();
 start();c.action={kind:'attack'};step();empty();
 start();pick(c.MAPS.find(v=>v!==map&&v.journey.hunt&&v.journey.job==='warrior'));step();empty();
 pick(map);start();c.activeCharacterSlot=2;step();empty();
});
test('monster catalog includes all 96 normal, 16 bosses, 16 rares with valid sources and actual gear/drop names',()=>{
 const {c,f}=fixture(),rows=f.monsterBook();
 assert.equal(rows.length,128);
 assert.equal(new Set(rows.map(r=>r.id)).size,128);
 assert.equal(rows.filter(r=>r.kind==='field').length,96);
 assert.equal(rows.filter(r=>r.kind==='boss').length,16);
 assert.equal(rows.filter(r=>r.kind==='rare').length,16);
 assert.equal(f.catalog().length,80);
 const gathered=new Set();
 for(const row of rows){
  assert(row.sources.length);
  for(const s of row.sources){const map=c.MAPS.find(m=>m.storyId===s.id);assert(map);assert.equal(map.journey.job,row.job);assert(s.level>=map.min)}
  const drops=f.getFieldDrops(row);
  assert(drops.every(d=>d.id&&d.name&&!Object.hasOwn(d,'chance')));
  for(const item of drops)gathered.add(item.id);
 }
 assert(gathered.size>=125);
});
test('discovery and paid kills record independently, no repeat payment or cross-job record',()=>{
 const {c,f,p,map,step}=fixture();
 const slot=map.journey.hunt.slots[0];p.x=slot.x;p.y=slot.y;
 step(60);const m=c.mobs.find(v=>v.monsterId===slot.monsterId);assert(m);
 const row=f.monsterBook().find(r=>r.key===map.journey.key&&r.monsterId===m.monsterId);
 assert(f.knowledge(p,row.id).seen);assert.equal(f.knowledge(p,row.id).kills,0);
 m.alive=false;m.death=0;f.killed(m);f.killed(m);
 assert.equal(f.knowledge(p,row.id).kills,1);
 p.story=JSON.parse(JSON.stringify(p.story));assert.equal(f.knowledge(p,row.id).kills,1);
 const fresh={story:{chapter:1}};assert(!f.knowledge(fresh,row.id).seen);
});
test('book screen filters, searches, draws selected portrait and releases paused gameplay',()=>{
 const {c,f,p}=fixture();
 class Node{
  constructor(tag){this.tag=tag;this.style={cssText:''};this.children=[];this.listeners={};this.attrs={};this.value='';this.textContent='';this.open=false}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,v){this.listeners[k]=v}
  showModal(){this.open=true}
  close(){this.open=false;this.listeners.close?.()}
  getContext(){return {drawImage(){c.portraits=(c.portraits||0)+1}}}
 }
 const body=new Node('body');
 c.document={body,createElement:t=>new Node(t)};c.clearHeldInputs=()=>c.keys.clear();
 c.Image=class{set src(s){this.url=s;this.onload?.()}};
 const all=f.monsterBook();p.story.monsterBook={version:1,entries:{[all[0].id]:{seen:true,kills:12}}};
 assert(f.openFieldBook());assert(c.Story.paused);
 const dialog=body.children[0];assert(dialog.open);
 const text=n=>[n.textContent,...n.children.map(text)].join(' ');
 const find=(n,fn)=>fn(n)?n:n.children.map(x=>find(x,fn)).find(Boolean);
 assert(text(dialog).includes('발견 1 / 32종'));assert(text(dialog).includes('누적 처치 12마리'));assert(c.portraits>0);
 const job=find(dialog,n=>n.attrs['aria-label']==='직업');job.value='all';job.onchange();
 assert(text(dialog).includes('발견 1 / 128종'));
 const kind=find(dialog,n=>n.attrs['aria-label']==='몬스터 종류');kind.value='boss';kind.onchange();
 assert(text(dialog).includes('발견 0 / 16종'));
 const search=find(dialog,n=>n.tag==='input');search.value='없는몬스터123';search.oninput();assert(text(dialog).includes('검색 결과가 없어요.'));
 const close=find(dialog,n=>n.tag==='button'&&n.textContent==='닫기');close.onclick();assert(!dialog.open&&!c.Story.paused);
 assert(f.openFieldBook());dialog.listeners.cancel({preventDefault(){}});assert(!dialog.open&&!c.Story.paused);
});

test('rare respawn deadline survives reload, travel and expires independently of character slot',()=>{
 const {c,f,p,pick,advance,step}=fixture(),secret=c.MAPS.find(m=>m.journey.secret&&m.journey.job==='warrior');
 pick(secret);step(180);const rare=c.mobs.find(m=>m.rare);assert(rare);
 rare.alive=false;rare.death=0;f.killed(rare);assert(p.story.roadRespawns[secret.storyId]>0);
 const saved=JSON.parse(JSON.stringify(p.story));p.story=saved;
 pick(secret);step(180);assert(!c.mobs.some(m=>m.rare));
 advance(40001);step(180);assert(c.mobs.some(m=>m.rare));
 advance(1000);p.story=saved;const prior=c.p;
 c.p={...p,story:{chapter:1,[secret.journey.key]:{index:1}}};c.activeCharacterSlot=2;
 pick(secret);step(180);assert(c.mobs.some(m=>m.rare));assert.notEqual(c.p.story,prior.story);
});
test('stale map and slot entities cannot pay or record kills',()=>{
 const {c,f,p,map,pick,step}=fixture();step(180);
 const m=c.mobs[0];assert(m);
 const row=f.monsterBook().find(r=>r.key===map.journey.key&&r.monsterId===m.monsterId);
 const prior=f.knowledge(p,row.id).kills;
 m.alive=false;m.death=0;c.activeCharacterSlot++;f.killed(m);assert.equal(f.knowledge(p,row.id).kills,prior);
 c.activeCharacterSlot--;m.roadMap='wrong_map';f.killed(m);assert.equal(f.knowledge(p,row.id).kills,prior);
 m.roadMap=map.storyId;f.killed(m);assert.equal(f.knowledge(p,row.id).kills,prior+1);
});
test('boss generation respects job, training and minimum level even with kill objective',()=>{
 const {c,f,p,pick,step}=fixture(),boss=c.MAPS.find(m=>m.journey.i===6&&m.journey.job==='warrior');
 pick(boss);const target=f.monsterBook().find(r=>r.kind==='boss'&&r.key===boss.journey.key);
 const api={key:boss.journey.key,current:()=>({map:boss.storyId,kind:'kill',total:1,target:target.monsterId,level:boss.min})};
 c.LeafJobChapters={active:()=>api};
 p.job='mage';step(90);assert.equal(c.mobs.length,0);
 p.job='warrior';p.level=boss.min-1;step(90);assert.equal(c.mobs.length,0);
 p.level=boss.min;p.rewards[0]=false;step(90);assert.equal(c.mobs.length,0);
 p.rewards[0]=true;step(90);assert.equal(c.mobs.filter(m=>m.roadBoss).length,1);
});
test('cached ground reduces repeated paint calls and is bounded to one active strip',()=>{
 const {c,f,p,map,pick}=fixture();
 const mock=()=>{const calls={fillRect:0,drawImage:0};const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:50})},{get:(o,k)=>o[k]??(()=>{if(k in calls)calls[k]++})});return {g,calls}};
 const plain=mock();map.leafField.draw(plain.g,0,1280,1,{},0);
 let strips=0,paint=0;
 c.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;strips++}getContext(){return {fillRect(){paint++}}}};
 // Changing to a different terrain width/style invalidates the remembered unsupported strip.
 const other=c.MAPS.find(v=>v.journey.hunt&&v.width!==map.width);pick(other);
 other.leafField.draw(mock().g,0,1280,1,{},0);pick(map);
 const cached=mock();map.leafField.draw(cached.g,0,1280,1,{},0);
 assert(cached.calls.fillRect<plain.calls.fillRect-200);assert.equal(strips,2);
 const before=paint;map.leafField.draw(mock().g,900,1280,2,{},0);assert.equal(paint,before);assert.equal(strips,2);
 console.log('terrain fillRect calls per frame:',plain.calls.fillRect,'→',cached.calls.fillRect);
});
