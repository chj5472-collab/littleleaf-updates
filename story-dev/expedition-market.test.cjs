'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const helpers=fs.readFileSync(path.join(__dirname,'gear-live.test.cjs'),'utf8').split('\ntest(')[0];
const {setup,Node,gear}=vm.runInNewContext(helpers+'\n;({setup,Node,gear})',
 {__dirname,require,AbortController,atob,queueMicrotask});

// Use the live market, its actual shop hosts, inventory, buyback and consumable ledgers.
function camp(chapter=0){
 const {c,run,field,dialog,click}=setup(true),p=c.p;
 const [job,secondJob]=[['warrior','paladin'],['mage','scholar'],['archer','heavyArcher'],['fighter','breaker']][chapter%4];
 const map={storyId:'finale_'+chapter+'_0',finale:{stage:0,chapter},npcs:[]};
 Object.assign(c,{GROUND:574,MAPS:[map],DEFAULT_BINDINGS:{},validKey:()=>true,ACTION_NAMES:{},controlArt:()=>({}),
  setInterval:()=>{},quickButtons:[],controlOnKey:()=>null,queueMicrotask:()=>{},msg(){},leafSound:{play(){}},
  currentArmor:()=>null,currentWeapons:()=>({}),LeafWindows:{show(dlg,close,current){c.stillHere=current;dlg.showModal()},refresh(){}}});
 c.Image=class extends Node{constructor(){super('img')}async decode(){}};
 Object.assign(p,{job,secondJob,level:60,x:400,y:574,map:0,coins:5000,potions:0});
 c.Story.ids={};c.Story.control=()=> 'Space';
 for(const name of ['market','supplies','buyback','materials','weapon-catalog','first-job-data','first-job-drops',
  'shared-armor','first-job','first-workshop','expedition-shop'])run(gear(name));
 c.Story.shopAt=()=>c.MAPS[p.map]?.shops?.find(s=>field.shopAt(s,p.x,p.y))||null;
 c.LeafExpeditionShop.install(map);
 const model=run('StoryLedger.session(p,0).model'),item=c.LeafFirstJob.craftPool(p,60)[0];
 const row=model.receive(item.id),price=c.LeafFirstJob.offer(item.id).sell;
 p.story.materials={azure_cluster:1};p.story.consumables={counts:{small_hp_potion:1},visited:{},until:{}};
 const open=x=>{p.x=x;assert(c.LeafExpeditionShop.talk());assert(dialog.open&&c.stillHere())};
 const press=label=>click(dialog.querySelector('.lfw')||dialog,label);
 const basket=()=>{
  press('판매');press('장비');dialog.querySelector('.lm-grid .ll-cell').ondblclick();
  press('기타');dialog.querySelector('.lm-misc').ondblclick();
  press('소비');dialog.querySelectorAll('.lm-grid button').find(b=>b['aria-label']?.startsWith('작은 체력 물약')).ondblclick();
  assert.equal(dialog.querySelectorAll('.lm-staged').length,3);
  return ()=>dialog.querySelector('.lm-checkout').onclick({detail:1});
 };
 return {c,p,map,model,dialog,open,press,basket,row,price};
}

test('원정 마을 여섯 곳의 대장간과 잡화점이 같은 모험가 상점과 보유품 탭을 연다',()=>{
 for(let chapter=0;chapter<6;chapter++){
  const {c,map,open,press,dialog}=camp(chapter);
  c.LeafExpeditionShop.install(map);assert.equal(map.shops.length,1);
  for(const x of [400,1530]){
   open(x);
   const labels=root=>Array.from(root.querySelectorAll('button'),n=>n.textContent);
   assert.deepEqual(Array.from(dialog.querySelectorAll('.lm-tab'),n=>n.textContent),['구매','판매','재구매']);
   assert.deepEqual(labels(dialog.querySelector('.lm-inventory .ll-controls')),['장비','소비','기타']);
   assert(dialog.querySelectorAll('.lm-buy').length>=6);
   assert.equal(labels(dialog.querySelector('.ll-shop-head')).includes('장비 관리'),x===400);
   press('닫기');assert(!dialog.open);
  }
 }
});

test('첫 원정 대장간은 30레벨에 제작 해금을 예고하고 31레벨부터 직업 무기를 추천한다',()=>{
 const {c,p,dialog,open,press}=camp();c.save=()=>true;
 vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/events/life.js'),'utf8'),c);
 for(const [job,secondJob] of [['warrior','paladin'],['mage','scholar'],['archer','mechanic'],['fighter','qigong']]){
  Object.assign(p,{job,secondJob,level:30});
  p.equipment={weapon:c.LeafFirstJob.kitFor(p),armor:false};
  open(400);
  const locked=dialog.querySelector('.ll-shop-head .lfw-craft');
  assert.equal(locked.textContent,'장비 제작 · Lv.31');assert.equal(locked.disabled,true);assert(!locked.onclick);
  assert.equal(c.LeafLife.smithPlan(p,4).recipe,undefined);
  press('보급품');press('상점');assert.equal(dialog.querySelector('.lfw-craft'),locked);press('닫기');
  open(1530);assert(!dialog.querySelector('.lfw-craft'));press('닫기');
  p.level=31;open(400);
  const make=dialog.querySelector('.ll-shop-head .lfw-craft'),plan=c.LeafLife.smithPlan(p,4);
  assert.equal(make.textContent,'장비 제작');assert(!make.disabled);assert.equal(typeof make.onclick,'function');
  assert.equal(plan.pick.gear.kit,p.equipment.weapon);assert(make.title.includes(plan.pick.name));
  assert(!p.story.life?.blueprint);press('닫기');
  const shirt=c.LeafLife.recipes(p,4).find(r=>r.gear?.slot==='shirt');
  assert(c.LeafLife.track(p,0,4,shirt.key));open(400);
  assert.equal(dialog.querySelector('.lfw-craft').title,'추적 중 · '+shirt.name);press('닫기');
  assert(c.LeafLife.track(p,0,4,null));
 }
});

test('장비·재료·소비를 함께 판매하고 보급품·장비 관리에 다녀와도 모두 재구매할 수 있다',()=>{
 const {c,p,dialog,open,press,basket,row,price}=camp(5);
 const log=[];c.LeafGearFeedback={trade:(kind,n)=>log.push([kind,n])};
 open(400);basket()();press('재구매');
 assert.deepEqual(log,[['sell',price+4]]);
 assert.equal(p.coins,5000+price+4);assert.equal(p.gear.inventory.length,0);
 assert.equal(p.story.materials.azure_cluster,undefined);assert.equal(c.LeafConsumables.snapshot().counts.small_hp_potion,0);
 for(const tab of ['보급품','장비 관리']){
  press(tab);assert(dialog.querySelector('.lfw')?.open);press('상점');
 }
 assert.equal(dialog.querySelectorAll('.leaf-buyback button').length,3);
 for(let n=0;n<3;n++)dialog.querySelector('.leaf-buyback button').onclick({detail:1});
 assert.equal(p.gear.inventory[0].uid,row.uid);assert.equal(p.story.materials.azure_cluster,1);
 assert.equal(c.LeafConsumables.snapshot().counts.small_hp_potion,1);
 assert.equal(p.coins,5000-Math.ceil(price/10)-2);
});

test('보유 수량이 바뀌거나 저장하지 못하면 일괄 판매를 취소하고 기존 장비와 재료를 보존한다',()=>{
 for(const stale of [true,false]){
  const {c,p,dialog,open,press,basket,row}=camp();
  open(1530);const sell=basket();
  if(stale)p.story.consumables.counts.small_hp_potion=2;
  else c.save=()=>false;
  sell();
  assert.equal(p.coins,5000);assert.equal(p.gear.inventory[0],row);assert.equal(p.story.materials.azure_cluster,1);
  assert.equal(c.LeafConsumables.snapshot().counts.small_hp_potion,stale?2:1);
  press('재구매');assert.equal(dialog.querySelectorAll('.leaf-buyback button').length,0);
 }
});

test('다른 캐릭터·마을·위치·전직 상태에서 열린 상점으로 거래하지 못한다',()=>{
 for(const invalidate of [c=>c.activeCharacterSlot++,c=>c.p.map++,c=>c.p.x=1530,c=>c.p.secondJob=null]){
  const {c,p,open,basket,row}=camp();
  open(400);const sell=basket();invalidate(c);
  assert(!c.stillHere());sell();
  assert.equal(p.coins,5000);assert.equal(p.gear.inventory[0],row);
 }
});

test('가방이 꽉 찬 경우 판매로 들어오는 대기 장비 역시 함께 저장하거나 원복한다',()=>{
 for(const success of [false,true]){
  const {c,p,model,row,open,press,dialog}=camp();
  for(let n=1;n<model.capacity;n++)assert(model.receive(row.itemId));
  const next=c.LeafFirstJob.craftPool(p,60)[1];
  const waiting=model.receive(next.id,true);assert(waiting.pending);
  const bag=p.gear.inventory,book=p.gear.collection;
  assert(!book.includes(next.id));
  if(!success)c.save=()=>false;
  open(400);press('판매');
  dialog.querySelector('.lm-grid .ll-cell').ondblclick();
  dialog.querySelector('.lm-checkout').onclick({detail:1});
  assert.equal(p.gear.inventory,bag);assert.equal(p.gear.collection,book);
  assert.equal(!!waiting.pending,!success);assert.equal(book.includes(next.id),success);
  assert.equal(bag.length,model.capacity+(success?0:1));
  if(success)assert(!JSON.parse(c.saved).gear.inventory.find(r=>r.uid===waiting.uid).pending);
 }
});

test('원정 대장간과 잡화점에서 일반 판매가 없는 보상 장비도 가방에 보이고 판매 경로를 안내한다',()=>{
 for(let chapter=0;chapter<6;chapter++){
  const {p,model,dialog,open,press}=camp(chapter);
  assert(model.receive('shared_vampire_cape'));assert(model.receive('shared_rage_hat'));
  for(const x of [400,1530]){
   open(x);press('장비');
   const cells=dialog.querySelectorAll('.lm-grid .ll-cell');
   assert.equal(cells.length,p.gear.inventory.length);
   press('판매');
   const cape=dialog.querySelectorAll('.lm-grid .ll-cell').find(b=>b['aria-label']?.startsWith('밤의 흡혈귀 망토'));
   assert(cape);cape.ondblclick();assert.match(dialog.querySelector('.lm-notice').textContent,/장비 관리/);
   assert.equal(dialog.querySelectorAll('.lm-staged').length,0);press('닫기');
  }
 }
});

test('장비 관리에서 강화하고 돌아오면 변경된 장비만 판매 목록에서 빼고 나머지 거래를 유지한다',()=>{
 const {p,dialog,open,press,basket,row}=camp(5);
 open(400);const sell=basket();
 press('장비 관리');dialog.querySelector('.lfw-actions button').onclick();press('강화 확정');
 assert.equal(row.enhance,1);const coins=p.coins;
 press('상점');assert.equal(dialog.querySelectorAll('.lm-staged').length,2);
 assert.match(dialog.querySelector('.lm-notice').textContent,/판매 목록/);
 sell();assert.equal(p.coins,coins+4);assert.equal(p.gear.inventory[0],row);assert.equal(row.enhance,1);
});

test('상점과 인벤토리를 함께 열고 장비를 바꾸면 착용 표시와 판매 목록이 즉시 바뀐다',()=>{
 for(const x of [400,1530]){
  const {c,p,dialog,open,press,basket,row}=camp(3);
  c.queueMicrotask=callback=>callback();
  open(x);const sell=basket();
  const slot=c.LeafFirstJob.get(row.itemId).slot;
  p.gear.firstEquipped={[slot]:row.uid};c.refreshInventory();
  assert.equal(dialog.querySelectorAll('.lm-staged').length,2);
  sell();assert.equal(p.coins,5004);assert.equal(p.gear.inventory[0],row);
  press('장비');
  assert.equal(dialog.querySelector('.lm-grid .ll-cell').dataset.worn,'true');
  delete p.gear.firstEquipped[slot];c.refreshInventory();
  assert.equal(dialog.querySelector('.lm-grid .ll-cell').dataset.worn,'false');
 }
});
