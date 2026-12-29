'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');

// Exercise the installed review dialog and receipt handlers against a real story ledger.
class Element {
 constructor(tag){
  this.tag=tag;this.children=[];this.className='';this.textContent='';
  this.classList={add:s=>{this.className+=' '+s}};
 }
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}
 prepend(node){node.parent=this;this.children.unshift(node)}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes)}
 setAttribute(k,v){this[k]=v}
 showModal(){this.open=true}
 close(){this.open=false}
 remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null}
 get isConnected(){return this.tag==='body'||!!this.parent?.isConnected}
 closest(){return this.tag==='dialog'&&this.open?this:this.parent?.closest()}
 all(){return this.children.flatMap(n=>[n,...n.all()])}
 matches(s){return this.className.split(' ').includes(s.slice(1))}
 querySelector(s){return this.all().find(n=>n.matches(s))}
}
function setup(job='fighter'){
 const body=new Element('body'),c={
  started:true,activeCharacterSlot:1,GROUND:574,menuOpen:null,Story:{paused:false},window:null,
  document:{body,createElement:t=>new Element(t)},Image:class{async decode(){}},
  MAPS:[{journey:{job,i:0}}],p:{map:0,job,x:330,y:574,level:11,hp:135,mp:155,coins:641,story:{},equipment:{}},
  clearHeldInputs(){},maxHP:()=>135,maxMP:()=>155,hud(){},saves:0,save(){c.saves++;c.saved=JSON.stringify(c.p)}
 };
 c.window=c;vm.createContext(c);
 for(const id of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor',
  'first-job','options','forge','buyback','bag','first-workshop']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+id+'.js','utf8'),c,{filename:id+'.js'});
 }
 c.LeafGearUI={rewardItem:id=>c.LeafFirstJob.piece(id)};
 const L=vm.runInContext('StoryLedger',c),m=L.session(c.p,1).model;
 const find=text=>{
  const node=body.all().find(n=>n.tag==='button'&&n.textContent.startsWith(text));
  assert.ok(node,text);return node;
 };
 function click(text){const n=find(text);assert.ok(!n.disabled,text);n.onclick({detail:1})}
 const open=()=>c.LeafFirstWorkshop.open(330);
 const select=()=>click('모험가 장비 판매');
 const review=()=>{select();click('중복만 선택');click('판매 검토');return find('일괄 판매 확정')};
 return {c,L,m,body,p:c.p,find,click,open,select,review};
}

for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · archived adventurer sale uses the original 21 prices and never enters job services',()=>{
  const {c,p,L,m,open,select,body,click}=setup(job);
  const v=c.LeafFirstWorkshop.visit(330),ids=c.LeafEquipment.allIds;
  const prices=[6,2,4,4,3,3,4,24,5,8,8,12,12,9,24,2,4,3,5,6,9];
  for(const [i,id] of ids.entries()){
   const r=m.receive(id);
   assert.equal(v.counter.price('sell','adventurer',id),prices[i]);
   assert.equal(v.counter.price('sell','workshop',id),null);
   assert.equal(v.sell(r),false);assert.equal(v.batchQuote([r]),null);
   assert.ok(v.salvageQuote(r).reason);
  }
  assert.equal(L.adventurerSale('shared_rabbit_hat'),null);
  assert.equal(v.counter.price('buy','adventurer',ids[0]),null);
  assert.equal(c.LeafFirstJob.rows(p).length,0);v.close();
  const before=JSON.stringify(p);
  open();select();
  assert.equal(body.all().filter(n=>n.matches('.lb-sale-row')).length,21);
  assert.ok(body.all().some(n=>n.textContent.includes('모험가 장비 21개 보관')));
  assert.ok(!body.all().some(n=>n.textContent.includes('사냥터에서 장비를')));
  click('취소');click('닫기');assert.equal(JSON.stringify(p),before);
 });
}

test('carried gear excludes both loadouts, presets, favorites, locks, quest gear, rare rolls and pending rows',()=>{
 const {c,p,m,body,open,find,select}=setup(),add=()=>m.receive('straw_hat');
 const [worn,old,preset,star,locked,enhanced,rare,quest,forge,pending,rolled,compound,normal]=Array.from({length:13},add);
 p.gear.firstEquipped={hat:worn.uid};p.gear.equipped.hat=old.uid;
 p.gear.firstPresets=[{pieces:[{uid:preset.uid}]}];
 const marks=c.LeafBag.start(p,1);
 marks.stars.add(star.itemId+':'+star.uid);marks.locks.add(locked.itemId+':'+locked.uid);
 enhanced.enhance=1;rare.options=[{walkPct:2}];compound.options=[{walkPct:1},{attackPct:1}];
 p.story.saleIds=[quest.uid];p.story.forgeBladeUid=forge.uid;pending.pending=true;
 c.LeafEquipment.rollBase(rolled,2,()=>0);normal.options=[{walkPct:1}];
 open();assert.ok(find('모험가 장비 판매 · 1개'));select();
 const rows=body.all().filter(n=>n.matches('.lb-sale-row'));
 assert.equal(rows.length,1);assert.match(rows[0].children[0].textContent,/보행 속도/);
 assert.equal(c.saves,0);
});

test('a locked low roll cannot mark a higher base roll as a spare when neither has options',()=>{
 const {c,p,m,open,review}=setup(),add=n=>{
  const row=m.receive('iron_dagger');row.baseRoll=n;row.rollVersion=2;return row;
 };
 const locked=add(1),better=add(3),extra=add(3);
 c.LeafBag.start(p,1).locks.add(locked.itemId+':'+locked.uid);
 open();review().onclick({detail:1});
 assert.equal(p.coins,647);assert.ok(m.bag().includes(locked));assert.ok(m.bag().includes(better));
 assert.ok(!m.bag().includes(extra));
});

test('cancel, commit once, pay the original buyback fee and preserve the exact UID, options and codex',()=>{
 const {c,p,m,body,open,review,click,find}=setup();
 const add=()=>{const r=m.receive('worn_cotton_shirt');r.options=[{walkPct:1}];c.LeafEquipment.rollBase(r,0);return r};
 const kept=add(),sold=add(),expected=JSON.stringify(sold);
 p.gear.bestGrades={[sold.itemId]:3};
 const collection=JSON.stringify(p.gear.collection),before=JSON.stringify(p);
 open();const stale=review();click('취소');stale.onclick({detail:1});
 assert.equal(JSON.stringify(p),before);assert.equal(c.saves,0);
 const ok=review();ok.onclick({detail:2});assert.equal(c.saves,0);
 ok.onclick({detail:1});ok.onclick({detail:1});assert.equal(c.saves,1);
 assert.equal(p.coins,645);assert.equal(p.gear.inventory.length,1);assert.equal(m.bag()[0],kept);
 assert.equal(JSON.stringify(p.gear.collection),collection);assert.equal(c.LeafEquipment.bestGrade(p.gear,sold.itemId),3);
 assert.equal(c.saved,JSON.stringify(p));click('재구매');const receipt=find('낡은 면 셔츠');
 assert.equal(receipt.children[0].textContent,'5 코인');
 c.activeCharacterSlot=2;receipt.onclick({detail:1});assert.equal(p.coins,645);c.activeCharacterSlot=1;
 receipt.onclick({detail:1});const saves=c.saves;receipt.onclick({detail:1});
 assert.equal(c.saves,saves);assert.equal(p.coins,640);assert.equal(JSON.stringify(p.gear.inventory[1]),expected);
 assert.equal(c.saved,JSON.stringify(p));
 assert.equal(JSON.stringify(p.gear.collection),collection);assert.equal(body.querySelector('.lb-sale'),undefined);
});

test('revalidate character, slot, price, base roll, lock and unique identity before removing anything',()=>{
 const {c,p,m,open,review,click}=setup(),r=m.receive('iron_dagger'),other=m.receive('iron_dagger');
 const view=c.LeafBag.start(p,1),key=other.itemId+':'+other.uid;
 for(const mutate of [
  ()=>{p.coins++;return ()=>p.coins--},
  ()=>{other.baseRoll=1;return ()=>delete other.baseRoll},
  ()=>{other.uid=r.uid;return ()=>other.uid='g2'},
  ()=>{view.locks.add(key);return ()=>view.locks.delete(key)},
  ()=>{c.activeCharacterSlot=0;return ()=>c.activeCharacterSlot=1},
  ()=>{p.x=900;return ()=>p.x=330},
  ()=>{c.p={...p};return ()=>c.p=p}
 ]){
  open();const confirm=review(),restore=mutate();confirm.onclick({detail:1});restore();click('닫기');
  assert.equal(p.gear.inventory.length,2);assert.equal(c.saves,0);
 }
});

test('an adventurer sale does not free job slots or release a pending job drop, receipts expire on close',()=>{
 const {c,p,m,open,review,click,body}=setup();
 m.receive('straw_hat');m.receive('straw_hat');
 open();const ok=review();
 for(let i=0;i<m.capacity;i++)assert.ok(m.receive('shared_rabbit_hat'));
 const waiting=m.receive('shared_rabbit_hat',true);
 assert.equal(waiting.pending,true);ok.onclick({detail:1});
 assert.equal(p.coins,643);assert.equal(waiting.pending,true);
 assert.equal(c.LeafEquipment.bagUsage(p).used,50);click('재구매');click('밀짚모자');
 assert.equal(c.LeafEquipment.bagUsage(p).stored,2);assert.equal(waiting.pending,true);
 click('돌아가기');review().onclick({detail:1});click('닫기');open();click('재구매');
 assert.ok(body.all().some(n=>n.textContent.includes('판매한 물건이 없어요')));
});
