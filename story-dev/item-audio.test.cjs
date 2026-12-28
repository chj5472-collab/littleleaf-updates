'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const voices=[],out={gain:{value:1}};
 const param=()=>({setValueAtTime(v,t){this.value=v;this.time=t},exponentialRampToValueAtTime(v,t){this.end=v;this.until=t}});
 const node=()=>({connect(next){this.next=next},disconnect(){this.closed=true}});
 const ac={state:'running',currentTime:0,createGain:()=>({...node(),gain:param()}),
  createOscillator:()=>({...node(),frequency:param(),start(t){this.startAt=t;voices.push(this)},stop(t){this.stopAt=t}})};
 const p={map:0,x:500,y:574,hp:10,mp:10,coins:0,potions:2,story:{id:'stone',status:'active',count:0}};
 const c={p,MAPS:[{storyId:'hill'}],GROUND:574,StoryField:{},activeCharacterSlot:0,started:true,menuOpen:false,
  document:{hidden:false},leafSound:{storyBus:()=>({ac,out})},save(){},hud(){},maxHP:()=>100,maxMP:()=>100};
 c.window=c;
 const code=['story.js','dist/gear/loot-fx.js','dist/events/consumables.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n');
 const s=vm.runInNewContext(code+'\n;Story',c);
 const grab=loot=>{s.scatter({x:p.x,y:p.y},loot);s.pickup();s.collectField(.8)};
 return {c,p,s,voices,ac,out,grab};
}
test('pickup follows payment, coalesces a handful and releases the effects nodes',()=>{
 const {s,c,p,voices,out,ac,grab}=setup();
 for(let i=0;i<12;i++)s.scatter({x:500},{coins:2});
 s.collectField(.5);assert.equal(voices.length,0);
 p.y=457;s.pickup();s.collectField(.3);assert.equal(voices.length,0);
 p.y=574;s.pickup();s.collectField(.10);assert.equal(voices.length,0);
 s.collectField(.14);assert.equal(p.coins,24);assert.equal(voices.length,3);
 c.keys=new Set(['KeyZ']);c.bindings={pickup:'KeyZ'};s.collectField(.3);assert.equal(voices.length,3);
 ac.currentTime=.03;grab({coins:1});assert.equal(voices.length,3);
 ac.currentTime=.21;grab({coins:1});assert.equal(voices.length,6);assert.equal(p.coins,26);
 for(const v of voices){
  assert.equal(v.next.next,out);assert.ok(v.stopAt>v.startAt&&v.stopAt-v.startAt<.2);
  v.onended();assert.ok(v.closed&&v.next.closed);
 }
});
test('one highest-tier chime wins over coins and other gear; rejected drops stay quiet',()=>{
 const {c,s,p,voices,grab,ac}=setup();
 c.LeafEquipment={allIds:Array.from({length:22},(_,i)=>'item'+i)};
 c.StoryLedger={collectGear:()=>null};
 grab({item:{itemId:'item14'}});assert.equal(voices.length,0);
 c.StoryLedger.collectGear=(_p,_slot,item)=>item;
 c.LeafFirstJob={stat:()=>0,get:id=>id==='item0'?{chapter:1,name:'boss'}:null};
 for(const id of [21,0,14])s.scatter({x:p.x},{item:{itemId:'item'+id}});
 grab({coins:2});assert.equal(p.coins,2);
 assert.deepEqual(voices.map(v=>v.frequency.value),[494,740,988,1245,1480,1976]);
 ac.currentTime=.1;grab({coins:1});assert.equal(voices.length,6);
});
test('legacy drops play only when the native collector removes an arrival',()=>{
 const {c,s,voices}=setup();
 c.drops=[{x:500,y:574,age:1}];c.collectDrops=()=>{};
 s.pickup();s.collectField(.3);assert.equal(voices.length,0);
 c.collectDrops=()=>{c.drops=[]};s.collectField(.1);assert.equal(voices.length,3);
});
test('both inventory and quick use play a short gulp for each potion only when consumed',()=>{
 for(const id of ['small_hp_potion','small_mp_potion','hp_potion','mp_potion','mixed_potion']){
  const {c,p,voices,out}=setup();
  c.menuOpen=id==='mixed_potion'?false:'inventory';
  p.story.consumables={counts:{[id]:2},until:{},visited:{}};
  const use=()=>c.LeafConsumables.use(id,0);
  p.hp=p.mp=100;assert.equal(use().code,'full');assert.equal(voices.length,0);
  p.hp=p.mp=10;assert.ok(use().ok);assert.equal(voices.length,5);
  assert.ok(voices.every(v=>v.next.next===out&&v.stopAt<.5));
  assert.ok(voices[1].frequency.end<voices[1].frequency.value);
  assert.ok(voices[2].frequency.end>voices[2].frequency.value);
  assert.equal(c.LeafConsumables.catalog()[id].cooldownMs,0);
  p.hp=p.mp=10;assert.ok(use().ok);assert.equal(voices.length,10);
  p.hp=p.mp=10;assert.equal(use().code,'empty');assert.equal(voices.length,10);
 }
});
test('empty stacks and return scrolls are quiet; the full-MP lesson still consumes its potion',()=>{
 const {c,p,voices}=setup();
 const use=id=>c.LeafConsumables.use(id,0);
 assert.equal(use('small_hp_potion').code,'empty');
 c.MAPS.push({storyId:'village',name:'햇살잎 마을'});
 c.MAPS[0].returnLinks=[1];c.loadMap=i=>{p.map=i};
 p.story.consumables={counts:{return_nearest:1,mp_potion:1},until:{},visited:{sunleaf:true}};
 assert.ok(use('return_nearest').ok);assert.equal(voices.length,0);
 Object.assign(p.story,{id:'miaMana',status:'active',count:1});p.mp=100;
 assert.ok(use('mp_potion').ok);assert.equal(p.story.count,2);assert.equal(voices.length,5);
});
test('muted, hidden, suspended and unavailable audio never prevent item use or payment',()=>{
 for(const mode of ['muted','hidden','suspended','missing','error']){
  const {c,p,voices,ac,out,grab}=setup();
  if(mode==='muted')out.gain.value=0;
  if(mode==='hidden')c.document.hidden=true;
  if(mode==='suspended')ac.state='suspended';
  if(mode==='missing')delete c.leafSound;
  if(mode==='error')ac.createOscillator=()=>{throw Error('unavailable')};
  grab({coins:3});assert.equal(p.coins,3);
  assert.ok(c.LeafConsumables.use('mixed_potion',0).ok);
  assert.equal(p.potions,1);assert.equal(p.hp,60);assert.equal(voices.length,0);
 }
});
