'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

// Only the DOM and host save are simulated. Use the same physical ledger,
// inventory policies and two confirmation paths as the workshop.
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.textContent=''}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}
 prepend(n){n.parent=this;this.children.unshift(n)}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes)}
 get isConnected(){return this.tag==='body'||!!this.parent?.isConnected}
 setAttribute(k,v){this[k]=v}
 showModal(){this.open=true}
 scrollIntoView(){}
 all(){return this.children.flatMap(n=>[n,...n.all()])}
}
function setup(){
 const body=new Element('body'),p={job:'warrior',level:25,map:0,x:330,y:574,hp:180,coins:643,equipment:{},story:{}};
 const c={p,GROUND:574,started:true,menuOpen:null,activeCharacterSlot:0,Story:{paused:false},
  MAPS:[{journey:{job:p.job,i:0}}],document:{body,createElement:t=>new Element(t)},Image:class{async decode(){}},
  clearHeldInputs(){},writes:[],save(){c.writes.push(JSON.stringify(p.gear));if(c.fail==='throw')throw Error('storage full');return !c.fail},
  updates:0,hud(){c.updates++}};
 c.window=c;vm.createContext(c);
 for(const file of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','forge','first-workshop']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),c,{filename:file+'.js'});
 }
 const model=vm.runInContext('StoryLedger',c).session(p,0).model;
 return {c,p,g:p.gear,model,body,shop:c.LeafFirstWorkshop};
}

for(const batch of [false,true])for(const fail of ['false','throw']){
 test((batch?'bulk':'single')+' salvage rolls back on save '+fail+' and allows a fresh retry',()=>{
  const {c,p,g,model,shop}=setup(),desk=shop.visit(330);
  const id='warrior_basic_10_hat',other='warrior_basic_15_shirt';
  const bag=Array.from({length:model.capacity},()=>model.receive(id));
  const selected=batch?[bag[36],bag[1]]:[bag[17]];
  if(!batch)selected[0].enhance=5;
  const first=model.receive(other,true),second=model.receive(id,true);
  first.options=[{walkPct:1},{attackPct:1}];
  second.options=[{walkPct:1},{attackPct:1},{critChancePct:5}];
  if(batch){g.forgeShards=11;g.bestGrades={[id]:2};g.forgeHighShards=3}
  const {inventory,collection,bestGrades}=g,rows=inventory.slice(),before=JSON.stringify(p);
  const quote=()=>batch?desk.batchQuote(selected,true):desk.salvageQuote(selected[0]);
  const commit=q=>batch?desk.dismantle(q,true):desk.salvage(q,true);
  const t=quote();assert.ok(t&&!t.reason);
  c.fail=fail;
  assert.equal(commit(t),false);assert.equal(desk.salvageSaveFailed,true);
  assert.equal(c.writes.length,1);assert.equal(c.updates,0);
  const trial=JSON.parse(c.writes[0]);
  assert.equal(trial.forgeShards,(batch?11:0)+t.count);
  assert.ok(trial.collection.includes(other));assert.equal(trial.bestGrades[other],2);
  if(batch)assert.equal(trial.bestGrades[id],3);
  assert.equal(JSON.stringify(p),before);assert.equal(p.gear,g);assert.equal(g.inventory,inventory);
  assert.equal(g.collection,collection);assert.equal(g.bestGrades,bestGrades);
  rows.forEach((r,i)=>assert.equal(g.inventory[i],r));
  assert.equal(model.pending()[0],first);assert.equal(model.pending()[1],second);
  assert.equal(Object.hasOwn(g,'forgeShards'),batch);assert.equal(Object.hasOwn(g,'bestGrades'),batch);
  assert.equal(commit(t),false);assert.equal(desk.salvageSaveFailed,false);assert.equal(c.writes.length,1);
  c.fail=null;
  const retry=quote();assert.equal(commit(retry),true);assert.equal(commit(retry),false);
  assert.equal(c.writes.length,2);assert.equal(c.writes[1],c.writes[0]);assert.equal(c.updates,1);
  assert.equal(JSON.stringify(g),c.writes[1]);assert.equal(p.coins,643);
  assert.equal(model.bag().length,model.capacity);assert.equal(model.pending().length,batch?0:1);
  assert.equal(g.inventory,inventory);assert.equal(g.collection,collection);
  rows.filter(r=>!selected.includes(r)).forEach((r,i)=>assert.equal(g.inventory[i],r));
  assert.equal(g.collection.filter(x=>x===other).length,1);assert.equal(g.bestGrades[other],2);
 });
}

for(const batch of [false,true])test((batch?'bulk':'single')+' dismantle shows a visible alert and invalidates the failed confirmation',()=>{
 const {body,c,shop,model,g}=setup();
 const rows=Array.from({length:3},()=>model.receive('warrior_basic_10_hat'));
 c.fail='false';
 assert.ok(shop.open(330));
 const click=prefix=>{
  const b=body.all().find(n=>n.tag==='button'&&n.textContent.startsWith(prefix));
  assert.ok(b&&!b.disabled,prefix);b.onclick();return b;
 };
 if(batch){click('일괄 분해');click('중복만 선택');click('분해 검토')}
 else click('분해 · 기본 강화석');
 const stale=click(batch?'일괄 분해 확정':'분해 확정');
 const alert=body.all().find(n=>n.role==='alert');
 assert.ok(alert&&alert.parent.children[0]===alert);assert.match(alert.textContent,/저장하지 못해 분해를 취소/);
 assert.equal(alert.parent.scrollTop,0);
 stale.onclick();assert.equal(c.writes.length,1);
 assert.equal(g.inventory.length,3);rows.forEach((r,i)=>assert.equal(g.inventory[i],r));
});
