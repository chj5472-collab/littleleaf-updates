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

test('expedition workshops use the same carried inventory, sale review and buyback as job towns',()=>{
 const {c,p,m,review,click,body}=setup('archer');
 Object.assign(p,{map:c.MAPS.push({finale:{stage:0,chapter:5}})-1,x:400,level:60,secondJob:'shadowArcher'});
 const keep=m.receive('straw_hat'),sold=m.receive('straw_hat');
 c.LeafFirstWorkshop.open(400);
 assert.ok(body.all().some(n=>n.textContent.includes('모험가 장비 2개 보관')));
 const stale=review();
 p.x=520;stale.onclick({detail:1});assert.equal(c.saves,0);
 p.x=400;click('닫기');c.LeafFirstWorkshop.open(400);
 review().onclick({detail:1});assert.equal(p.coins,643);assert.equal(m.bag().length,1);
 assert.equal(m.bag()[0],keep);
 click('재구매');click('밀짚모자');assert.equal(p.coins,640);
 assert.equal(m.bag().length,2);assert.equal(m.bag()[1].uid,sold.uid);
 assert.equal(JSON.parse(c.saved).gear.inventory.length,2);
 click('닫기');
});
test('job workshop grade sorting uses each copy’s rolled grade, including duplicates of one design',()=>{
 const {c,p,m}=setup('warrior');
 const low=m.receive('warrior_basic_15_hat'),high=m.receive(low.itemId),mid=m.receive(low.itemId);
 low.options=[{walkPct:1}];mid.options=[{walkPct:1},{maxHp:5}];high.options=[...mid.options,{maxMp:5}];
 c.LeafBag.start(p,1).sort='grade';
 const list=c.LeafBag.workshopOrder(p,1,[low,high,mid]);
 assert.deepEqual(Array.from(list,r=>r.uid),[high.uid,mid.uid,low.uid]);
 assert.equal(m.bag()[0],low);
});
test('an expedition sale cannot outlive the job or the promotion that opened the desk',()=>{
 const {c,p,m}=setup('mage');
 Object.assign(p,{map:c.MAPS.push({finale:{stage:0}})-1,x:400,level:60,secondJob:'druid'});
 const row=m.receive('shared_rabbit_hat'),visit=c.LeafFirstWorkshop.visit(400);
 assert(visit.current());
 p.secondJob='scholar';assert(!visit.current());assert(!visit.sell(row));
 p.secondJob=null;assert(!visit.current());assert(!visit.sell(row));assert.equal(c.saves,0);
 assert.equal(m.bag()[0],row);
});

test('merchant and workshop quotes agree for road and expedition gear, including buyback fees',()=>{
 for(const [job,second] of Object.entries({warrior:'paladin',mage:'druid',archer:'shadowArcher',fighter:'qigong'})){
  const {c,p,m}=setup(job),api=c.LeafFirstJob;
  for(const advanced of [false,true]){
   if(advanced)Object.assign(p,{map:c.MAPS.push({finale:{stage:0}})-1,x:400,level:60,secondJob:second});
   const v=c.LeafFirstWorkshop.visit(p.x);
   const pool=api.tradeStock.filter(item=>item.job===job&&!!item.late===advanced&&(item.warriorBasic||item.roadBasic||item.late));
   assert(pool.length>0);
   for(const item of pool){
    const value=api.offer(item.id).sell;
    assert.equal(v.counter.price('sell','workshop',item.id),value);
    assert.equal(v.counter.price('sell','adventurer',item.id),null);
   }
   const sample=pool.find(item=>item.slot==='hat'),before=p.coins,price=api.offer(sample.id).sell;
   const row=m.receive(sample.id);
   assert(v.sell(row));assert.equal(p.coins,before+price);
   let ticket;
   c.LeafBuyback.draw({replaceChildren(){}},v.current,()=>{},'',()=>true,(_,r)=>ticket=r);
   assert.equal(ticket.cost,price+Math.ceil(price/10));
   assert.match(c.LeafBuyback.redeem(p,1,ticket,v.current),/완료/);
   assert.equal(p.coins,before-Math.ceil(price/10));assert.equal(m.bag().at(-1).uid,row.uid);
   v.close();
  }
 }
});

test('single trades preserve presets, unclaimed drops, an exact receipt and the wallet during failed buyback',()=>{
 const {c,p,m}=setup('warrior'),id='warrior_basic_15_hat',v=c.LeafFirstWorkshop.visit(330);
 const rows=Array.from({length:m.capacity},()=>m.receive(id)),row=rows[0],next=m.receive(id,true);
 assert(next.pending);
 p.gear.firstPresets=[{pieces:[{uid:row.uid}]}];assert(!v.canSell(row));assert(!v.sell(row));
 assert(c.LeafBag.protectedItem(p,1,row));p.gear.firstPresets=[];
 assert(v.canSell(row));assert(v.sell(row));assert(!v.sell(row));assert(!next.pending);
 const balance=p.coins,price=c.LeafFirstJob.offer(id).sell;assert.equal(balance,641+price);
 let receipt;
 c.LeafBuyback.draw({replaceChildren(){}},v.current,()=>{},'',()=>true,(_,r)=>receipt=r);
 const undo=()=>c.LeafBuyback.redeem(p,1,receipt,v.current);
 assert.equal(receipt.cost,price+Math.ceil(price/10));
 assert.match(undo(),/가방/);assert.equal(p.coins,balance);assert.equal(m.bag().length,50);
 assert(m.sell(rows[1].uid,0));const before=JSON.stringify(p),save=c.save;
 c.save=()=>false;assert.match(undo(),/저장/);assert.equal(JSON.stringify(p),before);
 c.save=save;assert.match(undo(),/완료/);assert.equal(m.bag().length,50);
 assert.equal(p.coins,641-Math.ceil(price/10));assert.match(undo(),/다시/);
 assert.equal(m.bag().filter(r=>r.uid===row.uid).length,1);
 assert.equal(p.coins,641-Math.ceil(price/10));
});

test('returning visitors cannot use a buyback receipt to overfill the separate adventurer store',()=>{
 const {c,p,m,open,review,click}=setup('fighter');
 const add=()=>m.receive('straw_hat');
 for(let i=0;i<m.capacity;i++)add();
 open();review().onclick({detail:1});
 assert.equal(c.LeafEquipment.bagUsage(p).stored,1);
 const replacements=Array.from({length:m.capacity-1},add);click('재구매');
 const before=p.coins;click('밀짚모자');
 assert.equal(p.coins,before);assert.equal(c.LeafEquipment.bagUsage(p).stored,50);
 assert(m.sell(replacements[0].uid,0));click('밀짚모자');
 assert.equal(p.coins,before-3);assert.equal(c.LeafEquipment.bagUsage(p).stored,50);
});

for(const batch of [false,true])for(const fail of ['return','throw']){
 test((batch?'batch':'single')+' sale rolls back pending drops and receipts on save '+fail,()=>{
  const {p,c,m}=setup('warrior'),g=p.gear,desk=c.LeafFirstWorkshop.visit(330);
  const item='warrior_basic_10_hat',bag=Array.from({length:m.capacity},()=>m.receive(item));
  const waiting=m.receive('warrior_basic_15_shirt',true);waiting.options=[{walkPct:1},{attackPct:1}];
  assert(waiting.pending);const selected=batch?[bag[2],bag[4]]:[bag[3]],price=id=>desk.counter.price('sell','workshop',id);
  let quote;
  if(batch){
   const host={price:desk.counter.price,batchSale(shop,ticket){quote=ticket;return true}};
   const btn=(text,fn)=>Object.assign(new Element('button'),{onclick:fn,textContent:text});
   const pop=c.LeafBag.sellButton({player:p,slot:1,shop:'workshop',host,first:true,btn,current:desk.current,done:()=>{}});
   const body=c.document.body;
   body.append(pop);pop.onclick();
   const tap=cls=>body.all().find(b=>b.matches(cls)).onclick({detail:1});
   for(const ix of [2,4])body.all().filter(b=>b.matches('.lb-sale-row'))[ix].onclick({detail:1});
   tap('.lb-sale-ok');tap('.lb-sale-ok');assert(quote);
  }
  const refs=g.inventory.slice(),before=JSON.stringify(p);
  const commit=()=>batch?desk.counter.batchSale('workshop',quote,selected.map(r=>r.uid)):desk.sell(selected[0]);
  const receipts=[],sounds=[];c.LeafBuyback={record:(...args)=>receipts.push(args)};
  c.LeafGearFeedback={trade:(...args)=>sounds.push(args)};
  let ok=false,attempts=0;
  c.save=()=>{attempts++;if(!ok&&fail==='throw')throw Error('storage full');return ok};
  assert(!commit());assert.equal(attempts,1);assert.match(desk.counter.saleError,/저장 실패/);
  assert.equal(JSON.stringify(p),before);refs.forEach((r,i)=>assert.equal(g.inventory[i],r));
  assert(waiting.pending);assert.equal(receipts.length,0);assert.equal(sounds.length,0);
  ok=true;assert(commit());assert.equal(attempts,2);assert(!waiting.pending);
  assert.equal(g.bestGrades[waiting.itemId],2);assert(g.collection.includes(waiting.itemId));
  assert.equal(receipts.length,selected.length);assert.equal(sounds.length,1);
  assert.equal(p.coins,641+price(item)*selected.length);
  assert(!commit());assert.equal(attempts,2);assert.equal(receipts.length,selected.length);
 });
}
