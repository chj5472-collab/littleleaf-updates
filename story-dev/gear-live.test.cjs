'use strict';
// Execute the installed menu functions, ①'s lesson wrappers and ③'s live UI without a browser or save file.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const gear=name=>read('dist/gear/'+name+'.js');
class Node {
 constructor(tag){
  this.tag=tag;this.children=[];this.className='';this.style={};this.dataset={};
  this.classList={add:name=>this.className+=' '+name,toggle:(name,on)=>{if(on)this.classList.add(name)}};
 }
 append(...nodes){for(const n of nodes){n.parentNode=this;this.children.push(n)}}
 prepend(n){n.parentNode=this;this.children.unshift(n)}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 replaceWith(n){const list=this.parentNode.children;list[list.indexOf(this)]=n;n.parentNode=this.parentNode}
 setAttribute(k,v){this[k]=v}
 getContext(){return {clearRect(){},drawImage(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}}}
 focus(){}
 get isConnected(){return this.tag==='body'||!!this.parentNode?.isConnected}
 remove(){const a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null}
 close(){this.open=false}
 showModal(){this.open=true}
 all(){return this.children.flatMap(c=>[c,...c.all()])}
 matches(sel){
  if(sel.includes(':not(.equipped)')&&this.className.includes('equipped'))return false;
  if(sel.includes('[aria-pressed="true"]')&&this['aria-pressed']!=='true')return false;
  const [tag,...classes]=sel.split(':')[0].replace('[aria-pressed="true"]','').split('.');
  return (!tag||tag===this.tag)&&classes.every(k=>this.className.split(' ').includes(k));
 }
 querySelectorAll(sel){
  const [first,rest]=sel.split(' '),list=this.all().filter(n=>n.matches(first));
  return rest?list.flatMap(n=>n.querySelectorAll(rest)):list;
 }
 querySelector(s){return this.querySelectorAll(s)[0]}
}
function setup(integrated=false){
 const body=new Node('body'),nodes={},keys={};
 const $=id=>{if(!nodes[id])body.append(nodes[id]=new Node('div'));return nodes[id]};
 const footer=new Node('footer');footer.className='inventory-footer';
 $('inventoryPanel').append(footer);
 const no=()=>false,noop=()=>{};
 const c=vm.createContext({$,document:{body,getElementById:$,createElement:t=>new Node(t),
   querySelectorAll:sel=>body.querySelectorAll(sel)},addEventListener:(e,fn)=>keys[e]=fn,AbortController,atob,Path2D:class{},
   started:true,menuOpen:null,characterTab:'Equipment',inventoryTab:'장비',activeCharacterSlot:0,
   custom:{name:'잎새',gender:'female'},p:{level:5,job:null,coins:123,x:922,y:574,story:{},equipment:{},loot:{}},
   JOBS:{},JOB_ITEMS:{warrior:{},mage:{},archer:{},fighter:{}},equippedWeapon:()=>null,characterFrontImages:()=>[],drawCharacterFront:noop,ellipse:noop,
   clearHeldInputs:noop,maxHP:()=>100,maxMP:()=>100,StoryTrial:{active:no},StoryDialogue:{active:no},StoryEvents:{active:no},
   bindings:{talk:'KeyE'},keyName:k=>k,confirm:()=>true,closeMenu(){c.menuOpen=null},
   ACTIONS:{talk(){return 'original'}},Story:{here:()=>true,paused:false,target:()=>null,marker:()=>null,
    match:()=>true,lesson:()=>true,practice:id=>c.practice=id},save:()=>assert.fail('preview tried to save')});
 c.window=c;
 Object.assign(c,{currentJobName:()=>c.p.job||'모험가',basicPower:()=>18.25,attackPowerMultiplier:()=>1,fighterConditioning:()=>0,defense:()=>0,
  attackInterval:()=>.42,isDarkKnight:no,skillPoints:()=>3,jobPoints:()=>0});
 c.p.hp=86;c.p.mp=45;c.p.stats={};
 const run=code=>vm.runInContext(code,c);
 const field=run(read('dist/maps/story-field.js')+'\n;StoryField');
 c.scene='village';
 c.Story.shopAt=()=>field.shopAt(field.shopFor(c.scene,574),c.p.x,c.p.y);
 c.LeafFieldPreview={eligible:()=>!c.p.job,snapshot:()=>({mask:c.mask||0,preview:!!c.mask}),sync:noop,
  reset:()=>c.mask=0,preview:async mask=>{c.mask=mask;return true}};
 const slice=(file,a,b)=>{
  const src=read(file),i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);return src.slice(i,j);
 };
 run(slice('../overlay/dist/ui.js','function gearStats(item)','for(const job of Object.keys(JOBS)){'));
 run('(()=>{'+slice('dist/events/lessons.js','function button(label,run)','const open=openMenu;')+'})();');
 run(read('../overlay/dist/stats.js'));
 run(gear('model'));run(gear('prologue-data'));
 if(integrated){
  c.save=()=>c.saved=JSON.stringify(c.p);c.hud=noop;
  run(gear('ledger'));run(gear('host'));
 }
 c.setTimeout=fn=>{c.finishHit=fn;return 1};
 c.clearTimeout=()=>{c.finishHit=null};
 for(const name of ['forge','forge-art','forge-ui','live'])run(gear(name));
 const dialog=body.querySelector('.ll-shop');
 const click=(root,title)=>{
  const button=root.all().find(n=>n.tag==='button'&&n.textContent===title);
  assert(button&&!button.disabled,title);return button.onclick();
 };
 return {c,run,click,body,keys,dialog,footer,details:$('characterDetails'),bag:$('inventoryDetails')};
}
test('O shows the live stats and seven slots alongside the native practice buttons and never advances a quest while fitting',async()=>{
 const {c,details,click}=setup();
 c.menuOpen='character';
 for(const id of ['farm','gear']){
  c.p.story={id,status:'active',count:0};const before=JSON.stringify(c.p);
  c.refreshCharacter();assert.equal(details.querySelectorAll('.ll-spot').length,7);
  click(details,'사냥');await click(details,'모두 입기');
  assert.equal(c.mask,127*16385);
  click(details,'고급');await details.querySelector('.ll-spot').onclick();
  assert.equal(c.mask,127*16385-16384+128);
  click(details,'고급');await click(details,'모두 입기');
  assert.equal(c.mask,16383);assert.equal(details.querySelectorAll('.ll-piece').length,0);
  assert.equal(details.querySelectorAll('.ll-value').length,10);
  assert.ok(details.querySelector('.ll-stats .stat-board'));
  assert.equal(details.querySelectorAll('.ll-value')[2].querySelector('dd').textContent,'86 / 100');
  click(details,'일반');await details.querySelector('.ll-spot').onclick();
  assert.equal(c.mask,16383-128);await click(details,'모두 벗기');assert.equal(c.mask,0);
  assert.equal(JSON.stringify(c.p),before);assert.equal(c.practice,undefined);
  if(id==='farm'){assert(!details.querySelector('.leaf-practice'));continue}
  click(details.querySelector('.leaf-practice'),'무쇠 단검 +4');
  assert.equal(c.practice,id);delete c.practice;c.menuOpen='character';
 }
 c.p.story={id:'farm',status:'active',hoe:true};c.refreshCharacter();
 assert.match(details.querySelector('.ll-training').textContent,/호미/);
 c.p.job='warrior';c.refreshCharacter();assert.ok(details.querySelector('.paper-doll'));
 assert.ok(details.querySelector('.ll-stats .stat-board'));
});
test('only the existing Duncan lesson button equips the granted UID, the seven appearance controls do not',async()=>{
 const {c,run,details,bag,click}=setup(),ledger=run(gear('ledger')+'\n;StoryLedger');
 c.menuOpen='character';
 c.p.story={id:'knife',status:'active',count:0};
 assert.equal(ledger.beginKnife(c.p,0),undefined);
 const uid=c.p.story.knifeUid,before=JSON.stringify(c.p);
 c.Story.wearKnife=id=>{
  const training=!c.p.story.count;
  assert.equal(id,uid);
  if(!ledger.wear(c.p,0,id,training))return false;
  if(training)c.p.story.count++;
  return true;
 };
 c.refreshCharacter();await details.querySelector('.ll-spot').onclick();
 assert.equal(JSON.stringify(c.p),before);
 click(details.querySelector('.leaf-practice'),'착용');
 assert.equal(c.p.story.count,1);assert.equal(c.p.gear.equipped.blade,uid);
 c.menuOpen='inventory';c.refreshInventory();
 assert.equal(bag.querySelectorAll('.ll-cell').length,1);
 assert.match(bag.querySelector('.ll-cell')['aria-label'],/착용 중/);
 assert.equal(bag.querySelector('.ll-cell').children.length,1);
 assert.ok(bag.querySelector('.ll-cell .ll-icon'));
 assert.equal(bag.querySelectorAll('.ll-free').length,49);
 assert.equal(bag.querySelectorAll('.ll-item').length,0);
 c.menuOpen='character';c.refreshCharacter();assert.equal(details.querySelector('.ll-training'),undefined);
 click(details.querySelector('.leaf-practice'),'해제');
 assert.equal(c.p.gear.equipped.blade,null);assert.equal(c.p.gear.inventory.length,1);
 assert.equal(c.p.gear.claimed['story.knife'],true);
});
test('I shows real inventory and collection without claiming pending items or changing the potion lesson',async()=>{
 const {c,bag,footer,click}=setup();c.menuOpen='inventory';c.refreshInventory();
 assert.equal(bag.querySelectorAll('.ll-free').length,50);
 assert.equal(bag.querySelectorAll('.ll-cell').length,0);
 click(footer,'장비 도감');assert.equal(bag.querySelectorAll('.ll-cell').length,21);
 assert.equal(bag.querySelectorAll('.ll-book-group').length,3);
 const fang=bag.querySelectorAll('.ll-cell')[14];assert.equal(fang.title,'자수정 송곳니');
 fang.onclick();assert.match(bag.querySelector('.ll-source').textContent,/타락한 수정방울.*100%/);
 await click(bag,'입어보기');assert.equal(c.mask,16385);assert.equal(c.p.gear,undefined);
 bag.querySelectorAll('.ll-cell')[0].onclick();
 await click(bag,'입어보기');assert.equal(c.p.gear,undefined);assert.equal(c.mask,1);
 c.p.gear={version:1,inventory:[{uid:'a',itemId:'farm_pants',enhance:2},
  {uid:'b',itemId:'forest_cloak',pending:true},{uid:'a',itemId:'farm_pants'}],
  equipped:{pants:'a'},collection:['cotton_gloves']};
 const before=JSON.stringify(c.p);
 click(bag,'장비');assert.equal(bag.querySelectorAll('.ll-cell').length,1);
 assert.match(bag.querySelector('.ll-cell')['aria-label'],/착용 중/);
 assert.equal(bag.querySelector('.ll-cell').children.length,1);
 assert.ok(bag.querySelector('.ll-cell .ll-icon'));
 assert.equal(bag.querySelectorAll('.ll-free').length,49);
 assert.equal(bag.querySelectorAll('.ll-item').length,0);
 click(footer,'장비 도감');assert.equal(bag.querySelectorAll('.ll-locked').length,19);
 assert.equal(JSON.stringify(c.p),before);
 c.p.story={id:'heal'};c.p.potions=1;
 click(bag,'장비');assert.ok(bag.querySelector('.leaf-focus'));
 click(bag,'소비');assert.match(bag.querySelector('.ll-cell').title,/사용/);
 assert.equal(bag.querySelectorAll('.ll-free').length,49);
 click(bag,'기타');assert.equal(bag.querySelectorAll('.ll-free').length,50);
 assert.equal(bag.querySelectorAll('.skill-tab').length,3);
 assert.equal(footer.querySelectorAll('.ll-book-button').length,1);
 click(footer,'장비 도감');click(footer,'가방으로');assert.equal(c.inventoryTab,'기타');
});
test('both real shop zones, remapped talk, quest priority, pause and touch prompt stay read-only',async()=>{
 const {c,dialog,body,keys,click}=setup(),prompt=body.querySelector('.ll-shop-prompt');
 const original=JSON.stringify(c.p);
 for(const scene of ['village','camp']){
  c.scene=scene;
  c.LeafGearUI.near();assert.equal(prompt.hidden,false);assert.match(prompt.textContent,/KeyE/);
  if(scene==='village')c.ACTIONS.talk();else prompt.onclick();
  assert.ok(dialog.open&&c.Story.paused);
  assert.equal(dialog.querySelectorAll('.ll-cell').length,7);
  assert.match(dialog.querySelector('.ll-cell').title,scene==='village'?/무쇠/:/강철/);
  assert.ok(!dialog.all().some(b=>['구매','판매','착용'].includes(b.textContent)));
  dialog.querySelectorAll('.ll-cell')[6].onclick();await click(dialog,'입어보기');
  assert.equal(c.mask,scene==='village'?64:8256);
  if(scene==='camp')click(dialog,'닫기');
  else keys.keydown({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});
  assert.equal(c.Story.paused,false);assert.equal(dialog.open,false);
 }
 assert.equal(JSON.stringify(c.p),original);
 const fallback=()=>assert.equal(c.ACTIONS.talk(),'original');
 c.Story.target=()=>[900,574];fallback();c.Story.target=()=>null;
 c.Story.marker=()=>840;fallback();c.Story.marker=()=>null;
 c.p.x=840;fallback();c.p.x=922;
 for(const k of ['StoryDialogue','StoryTrial','StoryEvents']){
  c[k].active=()=>true;fallback();c[k].active=()=>false;
 }
 c.menuOpen='inventory';fallback();c.menuOpen=null;
 c.scene='farm';fallback();c.scene='village';c.p.job='mage';fallback();
});
test('only an explicitly mounted adapter accesses the caller model, quotes and manual UID event',()=>{
 const {c,run,click,dialog,bag}=setup();
 assert.equal(c.attachLeafGearHost,undefined);
 run(gear('host'));
 const model=c.LeafEquipment.create({slot:0,player:c.p,trial:false,drops:[]}),link=c.createStoryEquipmentLink(model);
 const calls=[],manual=[],closes=[];
 link.onWindowClosed(e=>closes.push(e.kind));
 let amount=12;
 const detach=c.attachLeafGearHost({ui:c.LeafGearUI,model,link,
  quote:({kind})=>kind==='sell'?5:amount,changed:e=>calls.push(e.kind),manualEquip:e=>manual.push(e)});
 assert.throws(()=>c.LeafGearUI.bind({player:c.p,slot:1}));
 c.ACTIONS.talk();amount=18;click(dialog,'구매');assert.equal(c.p.coins,123);
 click(dialog,'구매');assert.equal(c.p.coins,105);click(dialog,'닫기');
 assert.deepEqual(closes,['shop']);
 c.p.story={id:'knife',status:'active',count:0};
 c.menuOpen='inventory';c.refreshInventory();
 assert.ok(!bag.all().some(b=>b.textContent==='착용'));
 c.p.story={};c.refreshInventory();bag.querySelector('.ll-cell').onclick();
 assert.equal(manual[0].uid,c.p.gear.equipped.blade);assert.equal(manual[0].source,'manual');
 bag.querySelector('.ll-cell').onclick();assert.equal(c.p.gear.equipped.blade,null);
 c.menuOpen=null;c.ACTIONS.talk();click(dialog,'판매 +0 · 5 코인');
 assert.equal(c.p.coins,110);assert.deepEqual(calls,['buy','equip','unequip','sell']);
 assert.equal(c.p.gear.inventory.length,0);assert.equal(c.p.gear.collection.length,1);
 assert.equal(c.p.gear.claimed['story.knife'],undefined);
 detach();assert.equal(dialog.open,false);assert.equal(closes.length,2);
 c.ACTIONS.talk();assert.ok(!dialog.all().some(b=>b.textContent==='구매'));
});
test('development host buys, equips, resells across counters, and isolates a second slot',()=>{
 const {c,run,click,dialog,bag}=setup(true);
 c.ACTIONS.talk();click(dialog,'구매');click(dialog,'닫기');
 assert.equal(c.p.coins,111);assert.equal(JSON.parse(c.saved).gear.inventory.length,1);
 assert(!c.p.gear.claimed['story.knife']);
 c.menuOpen='inventory';c.refreshInventory();bag.querySelector('.ll-cell').onclick();
 assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),4);
 bag.querySelector('.ll-cell').onclick();assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),0);
 c.menuOpen=null;c.scene='camp';c.ACTIONS.talk();
 dialog.querySelectorAll('.ll-cell')[7].onclick();click(dialog,'판매 +0 · 6 코인');
 assert.equal(c.p.coins,117);assert.equal(c.p.gear.inventory.length,0);
 dialog.querySelectorAll('.ll-cell')[0].onclick();click(dialog,'구매');click(dialog,'닫기');
 assert.equal(c.p.coins,69);assert.equal(c.p.gear.inventory[0].itemId,'steel_hunting_knife');
 const first=c.p;c.activeCharacterSlot=1;c.p={...first,gear:undefined,coins:50};
 c.ACTIONS.talk();click(dialog,'구매');click(dialog,'닫기');
 assert.equal(first.coins,69);assert.equal(c.p.coins,2);
 assert.equal(first.gear.inventory.length,1);assert.equal(JSON.parse(c.saved).coins,2);
});
test('selling frees a full bag for a queued drop and preserves the catalog',()=>{
 const {c,click,dialog}=setup(true);
 const m=c.LeafEquipment.create({slot:0,player:c.p,capacity:50});
 for(let i=0;i<50;i++)m.receive('straw_hat');
 m.receive('forest_cloak',true);c.ACTIONS.talk();
 dialog.querySelectorAll('.ll-cell')[1].onclick();click(dialog,'판매 +0 · 2 코인');
 assert.equal(c.p.coins,125);assert.equal(c.p.gear.inventory.length,50);
 assert(c.p.gear.collection.includes('forest_cloak'));assert(!c.p.gear.inventory.some(i=>i.pending));
});
test('bag keeps duplicate UIDs separate, rejects old buttons and never shows waiting or sold gear',()=>{
 const {c,bag}=setup(true);
 const m=c.LeafEquipment.create({slot:0,player:c.p,capacity:2});
 m.receive('straw_hat');const second=m.receive('straw_hat');m.receive('forest_cloak',true);
 c.menuOpen='inventory';c.refreshInventory();
 const cells=bag.querySelectorAll('.ll-cell');assert.equal(cells.length,2);
 cells[1].onclick();assert.equal(c.p.gear.equipped.hat,second.uid);
 assert.equal(bag.querySelectorAll('.ll-cell')[1]['aria-pressed'],'true');
 const stale=bag.querySelector('.ll-cell');
 c.activeCharacterSlot=1;stale.onclick();assert.equal(c.p.gear.equipped.hat,second.uid);
 assert.equal(bag.querySelectorAll('.ll-free').length,48);
});
test('job gear uses granted weapon and armor icons with native equipment changes',()=>{
 const {c,bag}=setup(),calls=[];
 c.p.job='warrior';c.JOBS.warrior={};c.p.equipment={weapon:'sword',armor:false};
 c.currentWeapons=()=>({sword:{name:'검',atk:1,interval:.5,range:105}});
 c.currentArmor=()=>'갑옷';c.changeEquipment=(...a)=>calls.push(a);
 c.menuOpen='inventory';c.refreshInventory();
 const cells=bag.querySelectorAll('.ll-cell');assert.equal(cells.length,2);
 assert.equal(bag.querySelectorAll('.gear-icon').length,2);
 cells[0].onclick();cells[1].onclick();
 assert.deepEqual(calls,[['weapon',null],['armor',true]]);
});
test('50th purchase persists, 51st is blocked and last-slot wear preserves scroll',()=>{
 const {c,dialog,click,bag}=setup(true);
 const m=c.LeafEquipment.create({slot:0,player:c.p,capacity:50});
 for(let i=0;i<49;i++)m.receive('straw_hat');
 c.ACTIONS.talk();click(dialog,'구매');
 assert.equal(JSON.parse(c.saved).gear.inventory.length,50);
 const buy=dialog.all().find(b=>b.textContent==='구매');
 assert(buy.disabled);buy.onclick();assert.equal(c.p.coins,111);
 click(dialog,'닫기');c.menuOpen='inventory';c.refreshInventory();
 assert.equal(bag.querySelectorAll('.ll-free').length,0);
 bag.querySelector('.ll-bag').scrollTop=122;
 bag.querySelectorAll('.ll-cell')[49].onclick();
 assert.equal(c.p.gear.equipped.blade,c.p.gear.inventory[49].uid);
 assert.equal(bag.querySelector('.ll-bag').scrollTop,122);
 click(bag,'기타');assert.equal(bag.querySelector('.ll-bag').scrollTop,0);
});
test('consumable and misc stacks keep counts and the native potion command',()=>{
 const {c,bag,click}=setup(true);
 c.KING_TOKEN_NAME='왕관';c.LOOT_ITEMS={gem:{name:'보석'}};
 c.p.kingTokens=4;c.p.loot={gem:17};c.p.potions=3;c.potion=()=>c.p.potions--;
 c.menuOpen='inventory';c.refreshInventory();click(bag,'기타');
 assert.equal(bag.querySelectorAll('.ll-free').length,48);
 assert.deepEqual(bag.querySelectorAll('.ll-quantity').map(x=>x.textContent),['4','17']);
 click(bag,'소비');assert.equal(bag.querySelector('.ll-quantity').textContent,'3');
 bag.querySelector('.ll-cell').onclick();assert.equal(c.p.potions,2);assert.equal(c.menuOpen,null);
 c.menuOpen='inventory';c.p.hp=c.p.mp=100;c.refreshInventory();
 bag.querySelector('.ll-cell').onclick();assert.equal(c.p.potions,2);
 c.p.potions=0;c.refreshInventory();assert.equal(bag.querySelectorAll('.ll-free').length,50);
});
test('Duncan saves the 50th UID once, ignores stale clicks and refreshes worn stats',()=>{
 const {c,run,dialog,click,keys}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0,capacity:50});
 for(let i=0;i<50;i++)m.receive('iron_dagger');
 m.equip(m.bag()[0].uid);m.receive('traveler_boots',true);
 c.ACTIONS.talk();
 const before=JSON.stringify(c.p),stats=JSON.stringify(run('StoryLedger.bonus(p,0)'));
 click(dialog,'장비 강화');
 assert.equal(dialog.querySelectorAll('.lf-piece').length,50);
 const grid=dialog.querySelector('.lf-grid');
 grid.scrollTop=188;grid.children[49].onclick();
 click(dialog,'+1 강화하기');
 const runButton=dialog.querySelector('.lf-run');
 assert.equal(runButton.disabled,true);
 runButton.onclick();assert.equal(grid.scrollTop,188);
 assert.equal(grid.children[49]['aria-pressed'],'true');
 assert.equal(grid.children[0].querySelector('.lf-mark'),undefined);
 assert.equal(grid.children[49].querySelector('.lf-mark').textContent,'+1');
 assert.equal(dialog.querySelector('.lf-balance').textContent,'잔액 119 코인');
 assert.match(dialog.querySelector('.lf-result').textContent,/성공/);
 c.finishHit();assert.equal(runButton.disabled,false);
 assert.equal(dialog.querySelector('.lf-chance').textContent,'성공 확률  85%');
 click(dialog,'거래로');runButton.onclick();
 assert.notEqual(JSON.stringify(c.p),before);assert.equal(c.saved,JSON.stringify(c.p));
 assert.equal(c.p.coins,119);assert.equal(c.p.gear.inventory[49].enhance,1);
 assert.equal(JSON.stringify(run('StoryLedger.bonus(p,0)')),stats);
 click(dialog,'장비 강화');assert.equal(dialog.querySelectorAll('.lf-mark').length,1);
 click(dialog,'+1 강화하기');
 keys.keydown({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});
 assert.equal(dialog.open,false);assert.equal(c.finishHit,null);
 assert.equal(c.Story.paused,false);assert.equal(JSON.stringify(c.p),c.saved);
 assert.equal(c.p.coins,115);assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),5);
 assert.equal(c.p.gear.inventory[0].enhance,1);assert(c.p.gear.inventory[50].pending);
 c.scene='camp';c.ACTIONS.talk();assert.equal(dialog.querySelector('.lf-toggle'),undefined);
 click(dialog,'닫기');
});
test('empty bag, live buy, cancellation and slot change cannot spend extra coins',()=>{
 const {c,dialog,click}=setup(true);
 c.ACTIONS.talk();
 const staleBuy=dialog.all().find(button=>button.textContent==='구매');
 click(dialog,'장비 강화');staleBuy.onclick();
 assert.equal(c.saved,undefined);assert.equal(c.p.coins,123);
 assert.ok(dialog.querySelector('.lf-empty'));assert.equal(dialog.querySelector('.lf-run').disabled,true);
 click(dialog,'거래로');click(dialog,'구매');
 const saved=c.saved,original=JSON.stringify(c.p);
 click(dialog,'장비 강화');assert.equal(dialog.querySelectorAll('.lf-free').length,49);
 assert(!dialog.querySelector('.lf-reset'));
 c.confirm=()=>false;click(dialog,'+1 강화하기');
 assert.equal(c.saved,saved);assert.equal(JSON.stringify(c.p),original);
 assert.equal(dialog.querySelector('.lf-balance').textContent,'잔액 111 코인');
 c.confirm=()=>{c.activeCharacterSlot=1;return true};click(dialog,'+1 강화하기');
 assert.equal(dialog.querySelector('.lf-name').textContent,'무쇠 단검 +0');
 assert.equal(c.saved,saved);assert.equal(JSON.stringify(c.p),original);
 click(dialog,'닫기');
});
test('F8 workshop uses its own 21 items, lab wallet and reset, with failure and max-rank feedback',()=>{
 const {c,run,click,body}=setup(true),before=JSON.stringify(c.p);
 const root=new Node('div');body.append(root);
 const html=read('dist/gear/forge.html');
 assert.deepEqual(Array.from(html.matchAll(/src="(.*?)\.js"/g),m=>m[1]),['model','prologue-data','forge','forge-art','forge-ui']);
 run('Math.random=()=>.99');
 const panel=c.LeafForgeScreen.lab(root);
 const label=cls=>root.querySelector('.lf-'+cls).textContent;
 for(const [i,grade] of ['일반','고급','사냥'].entries()){
  click(root,grade);assert.equal(root.querySelectorAll('.lf-piece').length,7);
  assert.equal(label('name'),['무쇠 단검 +0','강철 사냥칼 +0','자수정 송곳니 +0'][i]);
  root.querySelectorAll('.lf-piece')[1].onclick();assert.equal(label('run'),'강화 불가');
 }
 root.querySelectorAll('.lf-piece')[5].onclick();assert.match(label('power'),/보행 속도/);
 click(root,'+1 강화 연습');c.finishHit();
 click(root,'+2 강화 연습');c.finishHit();
 assert.match(label('result'),/실패.*유지/);
 assert.equal(label('balance'),'연습 잔액 182 코인');
 run('Math.random=()=>0');click(root,'연습 초기화');
 for(const n of [1,2,3]){click(root,'+'+n+' 강화 연습');c.finishHit()}
 assert.equal(label('run'),'최고 단계');assert.equal(label('balance'),'연습 잔액 164 코인');
 click(root,'일반');click(root,'사냥');assert.equal(label('name'),'자수정 송곳니 +3');
 panel.close();assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,undefined);
});
test('opt-in adapter on a separate fixture confirms first and reports both paid outcomes once',()=>{
 const {c,body,click}=setup(true),results=[];
 const player={coins:12},model=c.LeafEquipment.create({player,slot:0});
 const knife=model.receive('iron_dagger'),root=new Node('div');body.append(root);
 const current=()=>true,start=()=>c.LeafForge.session({player,slot:0,current,random:()=>.99});
 const view=c.LeafForgeScreen.mount(root,{start,current,settled:r=>results.push(r)});
 assert.equal(root.querySelector('.lf-reset'),undefined);
 c.confirm=()=>false;click(root,'+1 강화하기');
 assert.equal(player.coins,12);assert.equal(results.length,0);
 c.confirm=()=>true;click(root,'+1 강화하기');c.finishHit();
 click(root,'+2 강화하기');c.finishHit();
 assert.equal(player.coins,0);assert.equal(knife.enhance,1);
 assert.deepEqual(results.map(r=>r.success),[true,false]);
 assert.equal(root.querySelector('.lf-run').disabled,true);
 assert.equal(c.p.coins,123);assert.equal(c.saved,undefined);
 view.close();
});

test('inventory hoe ignores single clicks and equips on double click',()=>{
 const {c,bag}=setup();c.menuOpen='inventory';c.p.story={id:'farm',status:'active',hoeIssued:true};
 c.refreshInventory();const cell=bag.querySelector('.ll-cell');
 assert.match(cell['aria-label'],/호미/);cell.onclick({detail:1});assert(!c.practice);
 cell.ondblclick();assert.equal(c.practice,'farm');
});
test('hunt equipment can be sold at the counter but never bought',()=>{
 const {c,dialog,click}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});m.receive('amethyst_fang');
 c.ACTIONS.talk();dialog.querySelectorAll('.ll-cell').at(-1).onclick();
 assert(!dialog.all().some(n=>n.textContent==='구매'));click(dialog,'판매 +0 · 24 코인');
 assert.equal(c.p.coins,147);assert.equal(c.p.gear.inventory.length,0);
 assert(c.p.gear.collection.includes('amethyst_fang'));
});
test('the camp book routes the selected missing item to its own hunt',()=>{
 const {c,bag,click,footer}=setup(true);
 c.Story.canHunt=id=>id==='amethyst_fang';c.Story.revisit=id=>c.trip=id;
 c.menuOpen='inventory';c.refreshInventory();click(footer,'장비 도감');
 bag.querySelectorAll('.ll-cell')[14].onclick();click(bag,'다시 사냥');assert.equal(c.trip,'amethyst_fang');
});
test('the quest marker follows only the granted knife among identical items',()=>{
 const {c,bag}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});m.receive('iron_dagger');
 const uid=m.receive('iron_dagger').uid;
 c.p.story={id:'knife',status:'active',count:0,knifeUid:uid};
 c.menuOpen='inventory';c.refreshInventory();
 const cells=bag.querySelectorAll('.ll-cell');
 assert.equal(bag.querySelectorAll('.ll-objective').length,1);assert.equal(cells[1],bag.querySelector('.ll-objective'));
 assert(!cells[0].ondblclick);c.Story.wearKnife=x=>{assert.equal(x,uid);return true};
 cells[1].ondblclick();assert.equal(c.menuOpen,null);
});
test('Duncan confirms live costs, persists failures, and keeps equipped bonuses consistent after reload',()=>{
 const {c,run,dialog,click,bag}=setup(true),saved=[];
 c.save=()=>saved.push(JSON.stringify(c.p));run('Math.random=()=>.99');
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 for(const id of ['amethyst_fang','cotton_gloves','traveler_boots'])m.equip(m.receive(id).uid);
 c.ACTIONS.talk();click(dialog,'장비 강화');
 const stats=()=>({...run('StoryLedger.bonus(p,0)')});
 assert.deepEqual(stats(),{attackFlat:6,attackPct:1,walkPct:2});
 const confirmations=[];c.confirm=message=>{confirmations.push(message);return true};
 click(dialog,'+1 강화하기');c.finishHit();assert.equal(stats().attackFlat,7);
 assert.match(confirmations[0],/123 → 117/);
 click(dialog,'+2 강화하기');c.finishHit();assert.match(dialog.querySelector('.lf-result').textContent,/실패/);
 assert.equal(c.p.coins,105);assert.equal(stats().attackFlat,7);
 assert.equal(saved.length,2);assert.equal(JSON.parse(saved[1]).coins,105);
 for(const i of [1,2]){
  dialog.querySelectorAll('.lf-piece')[i].onclick();click(dialog,'+1 강화하기');c.finishHit();
 }
 assert.equal(saved.length,4);assert.equal(c.p.coins,95);
 const expected={attackFlat:7,attackPct:2,walkPct:3};assert.deepEqual(stats(),expected);
 click(dialog,'닫기');c.p=JSON.parse(saved.at(-1));run('StoryLedger.restore(p)');
 assert.deepEqual(stats(),expected);assert.equal(run('StoryLedger.inspect(p,0).attackFlat'),7);
 c.menuOpen='inventory';c.refreshInventory();
 assert.match(bag.querySelector('.ll-cell')['aria-label'],/송곳니 \+1 · 공격력 \+7/);
 bag.querySelector('.ll-cell').ondblclick();assert.equal(stats().attackFlat,0);
 c.p.job='mage';assert.deepEqual(stats(),{attackFlat:0,attackPct:0,walkPct:0});
});
