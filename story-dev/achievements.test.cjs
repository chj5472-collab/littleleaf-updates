'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const read=file=>fs.readFileSync(file,'utf8');
function patched(file){
 let text=read(root+'/'+file);
 for(const [name,a,b] of require('./rules.json'))if(file===name){
  assert.equal(text.split(a).length,2,a);text=text.replace(a,()=>b);
 }
 return text;
}
class Element{
 children=[];nodes={};dataset={};classList={toggle(){}};
 querySelector(selector){return this.nodes[selector]??=new Element()}
 setAttribute(k,v){this[k]=v}
 before(node){this.inserted=node}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
 showModal(){this.open=true}
 close(){this.open=false}
 focus(){}
}
const hero=()=>({story:{history:{}},gear:{collection:[]},hp:90,level:1,kills:0,coins:11,map:0});
function fixture(late=false){
 const noop=()=>{},no=()=>false,nodes={},body=new Element(),store=new Map();
 const c={p:hero(),started:true,activeCharacterSlot:0,characterCreated:true,secondJobTestVisit:null,
  MAPS:[{storyId:'home'}],Story:{paused:false,stages:[],current:noop},StoryTrial:{active:no},StoryEvents:{active:no},StoryDialogue:{active:no},
  LeafQuestLog:{snapshot:()=>({slot:c.activeCharacterSlot,quests:c.quests})},quests:[],
  LeafEquipment:{allIds:['a','b']},LeafFirstJob:{get:id=>id==='staff'?{job:'mage'}:null},
  LeafQuestUI:{isOpen:()=>c.menuOpen==='questLog',close(){c.menuOpen=null},open(){c.menuOpen='questLog'}},
  document:{body,createElement:()=>new Element(),querySelector:noop},$:k=>late&&k==='jrwin'?null:(nodes[k]??=new Element()),
  clearHeldInputs:noop,capturing:false,menuOpen:null,controlOnKey:noop,clearTimeout:noop,setTimeout:noop,
  addEventListener:(key,f)=>{c[key]=f},hud:noop,leafSound:{play:noop},kingFight:null,keyName:k=>k,bindings:{medals:'KeyY'},custom:{},MAP_LAYOUT_VERSION:1,
  characterSlotKey:n=>'slot'+n,localStorage:{getItem:k=>store.get(k),setItem(k,v){if(c.full)throw Error('quota');store.set(k,v)}},
  save(){if(c.full)return false;store.set('slot'+c.activeCharacterSlot,JSON.stringify({p:c.p}));return true}};
 c.window=c;vm.createContext(c);
 for(const file of ['gear/world-data','events/achievements','events/medals'])
  vm.runInContext(read(__dirname+'/dist/'+file+'.js'),c,{filename:file});
 const model=c.LeafAchievements;
 const key=(code='KeyY')=>code===c.bindings.medals&&!c.controlOnKey(code)?c.LeafMedals.toggle():c.keydown({code,stopImmediatePropagation:noop,preventDefault:noop});
 if(late){late=false;c.LeafMedals.attach()}
 const entry=c.$('jrwin').querySelector('.closejr').inserted;
 const observe=()=>model.observe(c.LeafQuestLog.snapshot()),rows=()=>model.read(c.p,c.activeCharacterSlot);
 const saved=()=>JSON.parse(store.get('slot'+c.activeCharacterSlot)).p;
 const book=body.children[0],get=s=>book.querySelector(s);
 return {c,key,entry,model,book,get,observe,rows,saved,store};
}
test('five groups, no free rewards, old receipts and distinct real registrations only',()=>{
 const {c,model,observe,rows,saved}=fixture();
 assert.equal(new Set(model.defs.map(d=>d.id)).size,28);
 for(const category of ['성장','이야기','전투','탐험','수집'])assert.equal(rows().filter(d=>d.category===category).length,category==='탐험'?4:6);
 assert(!rows().some(d=>d.earned));observe();assert(!c.p.achievements);
 Object.assign(c.p,{level:20,job:'archer',kills:256});
 c.p.gear.collection=['a','a','unknown','staff','b'];
 c.p.story.history.knife={};observe();
 assert.equal(rows().find(d=>d.id==='gear-5').n,2);
 assert(rows().find(d=>d.id==='story-knife').earned);
 assert(!rows().find(d=>d.id==='boss-1').earned);
 assert.equal(saved().coins,11);
 c.p=saved();c.p.gear.collection=[];c.p.level=1;
 assert(rows().find(d=>d.id==='gear-1').earned);
 assert(rows().find(d=>d.id==='level-20').earned);
});
test('Y, filter, individual and bulk payouts, reload and repeated clicks',()=>{
 const {c,book,get,key,observe,rows,saved}=fixture();c.p.level=10;
 observe();key();assert(book.open&&c.Story.paused);
 const list=get('section'),filter=get('select');
 filter.selectedIndex=1;filter.onchange();assert.equal(list.children.length,2);
 const first=list.children[0].querySelector('button').onclick;
 first();first();assert.equal(c.p.coins,13);
 assert.equal(list.children.length,1);
 const all=get('footer button').onclick;all();all();assert.equal(c.p.coins,16);
 assert(get('footer button').disabled);key('Escape');assert(!c.Story.paused);
 c.p=saved();observe();key();assert.equal(rows().filter(d=>d.claimed).length,2);
 assert(get('footer button').disabled);key();assert(!book.open);
});
test('another character, stale click, preview and trial sessions cannot pay',()=>{
 const {c,book,key,get,model,observe}=fixture();
 c.p.level=30;c.StoryTrial.active=()=>true;observe();key();assert(!book.open&&!c.p.achievements);
 c.StoryTrial.active=()=>false;c.secondJobTestVisit={};observe();key();assert(!book.open&&!c.p.achievements);
 c.secondJobTestVisit=null;observe();key();const late=get('footer button').onclick;
 const old=c.p;c.activeCharacterSlot=1;late();assert.equal(c.p.coins,11);c.LeafMedals.check();assert(!book.open);
 c.p=hero();c.p.level=5;observe();key();late();
 assert(!model.claim(old,0,'all'));assert(!model.claim(c.p,1,'level-30'));assert(!model.claim(c.p,1,'bad'));
 assert.equal(c.p.coins,11);assert.equal(old.coins,11);
});
test('shortcut respects custom assignments and quest journal remains accessible',()=>{
 const {c,entry,key,book,observe}=fixture(true);
 c.controlOnKey=()=> 'custom';observe();key();assert(!book.open);
 c.menuOpen='questLog';entry.onclick();assert(book.open);assert(!c.menuOpen);
 key('Escape');assert.equal(c.menuOpen,'questLog');
});
test('visits are per slot, discovered once and scoped to own job',()=>{
 const {c,rows}=fixture();c.p.job='archer';
 for(const job of ['archer','mage']){
  c.p.map=c.MAPS.push({storyId:job+'-field',journey:{job,i:1,hunt:{}}})-1;
  for(let i=0;i<2;i++)assert.equal(rows().find(d=>d.id==='hunts').n,1);
 }
 c.activeCharacterSlot=1;c.p=hero();c.p.job='archer';
 assert.equal(rows().find(d=>d.id==='hunts').n,0);
});
test('actual patched save writes a single receipt and rolls back on quota failure',{skip:!fs.existsSync(root+'/game.js')},()=>{
 const {c,key,observe,get,saved}=fixture();
 const js=patched('game.js');new vm.Script(js);
 vm.runInContext(js.split('\n').find(l=>l.startsWith('function save(){')),c);
 c.p.level=5;observe();key();c.full=true;get('footer button').onclick();
 assert.equal(c.p.coins,11);assert.equal(c.p.achievements.records['level-5'],1);
 assert.equal(saved().coins,11);c.full=false;get('footer button').onclick();
 assert.equal(saved().coins,13);assert.equal(saved().achievements.records['level-5'],2);
});
test('build injects the book once, after the atlas with asynchronous journal support',{skip:!fs.existsSync(root+'/index.html')},()=>{
 const html=patched('index.html');
 let previous=-1;
 for(const path of ['gear/world-data.js','gear/world-map.js','events/medals.css','events/achievements.js','events/perfect.js','events/medals.js']){
  assert.equal(html.split(path).length,2,path);assert(html.indexOf(path)>previous);previous=html.indexOf(path);
 }
});
test('a single character can complete all 28 and cash out once even with a filter',()=>{
 const {c,key,observe,rows,saved,get}=fixture();
 Object.assign(c.p,{level:30,job:'mage',kills:1000});
 for(const id of ['knife','flower','ash','windhaven:20','windhaven:24','main:leaf-veins'])c.p.story.history[id]={};
 c.LeafEquipment.allIds=c.p.gear.collection=Array.from({length:50},(_,i)=>'item-'+i);
 for(let part=0;part<4;part++){
  for(const i of [0,1,2,3,5,6]){
   const journey={i,key:'district'+part,job:'mage',hunt:i>0&&i<6};
   c.p.map=c.MAPS.push({storyId:journey.key+'_'+i,journey})-1;
   if(i===6)c.quests.push({type:'job',map:c.p.map,monsterId:'boss',claimed:true});
   observe();
  }
 }
 assert(rows().every(d=>d.earned&&!d.claimed));
 const sum=rows().reduce((n,d)=>n+d.coins,0);
 key();get('nav').children[1].onclick();assert.equal(get('section').children.length,6);
 get('footer button').onclick();assert.equal(saved().coins,11+sum);
 assert(rows().every(d=>d.claimed));get('footer button').onclick();assert.equal(saved().coins,11+sum);
});
function fightFixture(){
 const f=fixture(),{c}=f;
 c.Story.ids={cave:0};c.MAPS[0].storyId='cave';c.Story.control=()=>'↓';
 vm.runInContext(read(__dirname+'/dist/events/perfect.js'),c);
 const api=c.LeafPerfect;
 function start(){
  const m={storyMob:true,storyBoss:true,alive:true,source:'story',monsterId:'corrupted_crystal_slime',touch:5,x:30,y:574,hurt:0,stun:0};
  c.mobs=[m];api.start(m);return m;
 }
 const kill=m=>{m.alive=false;return api.finish(m)};
 return {...f,api,start,kill};
}
test('no retroactive credit, debug and interrupted attempts excluded, new boss starts clean',()=>{
 const {c,api,start,kill,rows,observe}=fightFixture();
 const done=()=>rows().find(d=>d.id===api.common.id).earned;
 c.p.story.history['windhaven:20']={};observe();assert(!done());
 const debug={...start(),source:'debug'};api.arrive();api.start(debug);assert(!kill(debug));
 const old=start();api.arrive();assert(!kill(old));
 const first=start(),other=start();assert(!kill(first));
 c.activeCharacterSlot=1;assert(!kill(other));c.activeCharacterSlot=0;
 const interrupted=start();c.p=JSON.parse(JSON.stringify(c.p));assert(!kill(interrupted));
 c.Story.god=true;const god=start();c.Story.god=false;assert(!kill(god));
 assert(!done());const m=start();assert(kill(m));assert(!kill(m));assert(done());
});
test('perfect medal can be redeemed once, including after a repeated clear and reload',()=>{
 const {c,api,start,kill,key,model,rows,saved}=fightFixture();
 assert(kill(start()));key();const id=api.common.id;
 assert.equal(model.claim(c.p,0,id),10);assert(!model.claim(c.p,0,id));key();
 c.p=saved();assert(kill(start()));key();
 assert(rows().find(d=>d.id===id).claimed);
 assert(!model.claim(c.p,0,id));assert.equal(c.p.coins,21);
});
test('contact, skill and shield hits fail even after healing, dodging succeeds',{skip:!fs.existsSync(root+'/game.js')},()=>{
 const js=patched('game.js'),startAt=js.indexOf('const attackHit=oni');
 assert(startAt>=0);
 const code=js.slice(startAt,js.indexOf('if(p.hp<=0)',startAt))+'}';
 for(const [x,skill,absorb,immune,success] of [[30,false,false,0,false],[200,true,false,0,false],[200,true,true,0,false],[30,false,false,1,true],[200,false,false,0,true]]){
  const {c,start,kill}=fightFixture();
  Object.assign(c,{m:start(),oni:false,action:null,StoryCrystal:{tick:()=>skill},immune,dt:.02,mobArt:true,time:1,
   incomingDamage:n=>n,absorbIceDamage:n=>absorb?0:n,recordAdventurerHit(){},showPlayerDamage(){}});
  Object.assign(c.p,{x,y:574});
  vm.runInContext('(function(){'+code+'})()',c);
  c.p.hp=90;assert.equal(kill(c.m),success);
 }
});
test('only my four bosses and the crystal are visible, shortcut starts the crystal rematch from town',()=>{
 const {c,api,rows,key,get,book}=fightFixture();
 c.LeafRoads={catalog:()=>['archer','mage'].flatMap(job=>[0,1,2,3].map(i=>({
  kind:'boss',key:job+i,job,mapName:'cave '+i,monsters:[{id:'boss'+i,name:job+i}]
 })))};
 assert.equal(rows().length,29);
 c.p.job='archer';c.p.level=10;c.p.story.status='done';c.p.story.history['windhaven:24']={};
 c.p.map=c.MAPS.push({storyId:'pinewatch',journey:{job:c.p.job,i:0}})-1;
 c.loadMap=i=>{c.p.map=i;api.arrive()};
 assert.equal(rows().length,33);
 assert.equal(rows().reduce((n,d)=>n+d.coins,0),220);
 assert(!rows().some(d=>d.id.startsWith('perfect:mage')));
 key();get('nav').children.at(-1).onclick();
 const list=get('section');assert.equal(list.children.length,5);
 const retry=list.children[0].querySelector('button');assert.equal(retry.textContent,'재도전');
 retry.onclick();assert(!book.open);assert.equal(c.p.map,0);assert.equal(api.home(),1);
 assert(api.retreat());assert.equal(c.p.map,1);
});
test('claimed title survives new rewards, rejects foreign ownership and rolls back on full storage',()=>{
 const {c,model,key,observe,saved}=fixture();
 c.p.level=10;observe();key();
 assert(!model.choose(c.p,0,'level-5'));
 assert(model.claim(c.p,0,'level-5'));
 assert(model.choose(c.p,0,'level-5'));
 assert(model.claim(c.p,0,'level-10'));
 assert.equal(saved().achievements.title.id,'level-5');
 assert(!model.choose(c.p,1,'level-10'));
 c.full=true;assert(!model.choose(c.p,0,'level-10'));
 assert.equal(c.p.achievements.title.id,'level-5');
 c.full=false;assert(model.choose(c.p,0,'level-5'));assert.equal(saved().achievements.title,null);
});

test('six recorded memories grant a single reward, including on a reopened save',()=>{
 const {c,model,rows,saved,key}=fixture(),id='pressed-leaves';
 const groves=Array.from({length:6},(_,i)=>({claimed:true,reply:i%2}));
 c.p.story.journal={finale:{books:[],groves}};
 delete groves[4].reply;key();
 assert(!rows().find(r=>r.id===id).earned);
 assert(!model.claim(c.p,0,id));
 groves[4].reply=0;
 assert(rows().find(r=>r.id===id).earned);
 assert.equal(model.claim(c.p,0,id),1200);
 key();c.p=saved();key();assert(rows().find(r=>r.id===id).claimed);
 assert(!model.claim(c.p,0,id));assert.equal(c.p.coins,1211);
});
