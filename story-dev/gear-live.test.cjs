'use strict';
// Execute the installed menu functions, ①'s lesson wrappers and ③'s live UI without a browser or save file.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const gear=name=>read('dist/gear/'+name+'.js');
class Node {
 after(node){if(this.parentNode){const siblings=this.parentNode.children;siblings.splice(siblings.indexOf(this)+1,0,node);node.parentNode=this.parentNode}}
 constructor(tag){
  this.tag=tag;this.children=[];this.className='';this.style={setProperty(k,v){this[k]=v}};this.dataset={};
  this.classList={remove:name=>this.className=this.className.split(' ').filter(x=>x!==name).join(' '),add:name=>this.className+=' '+name,toggle:(name,on)=>{if(on)this.classList.add(name)}};
 }
 append(...nodes){for(const n of nodes){n.parentNode=this;this.children.push(n)}}
 prepend(n){n.parentNode=this;this.children.unshift(n)}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 replaceWith(n){const list=this.parentNode.children;list[list.indexOf(this)]=n;n.parentNode=this.parentNode}
 setAttribute(k,v){this[k]=v}
 getAttribute(k){return this[k]??null}
 removeAttribute(k){delete this[k]}
 closest(sel){
  for(let n=this;n;n=n.parentNode)if(sel==='dialog[open]'&&n.tag==='dialog'&&n.open)return n;
  return null;
 }
 cloneNode(deep){
  const node=new Node(this.tag);
  for(const key of ['className','textContent','src','innerHTML'])node[key]=this[key];
  if(deep)node.append(...this.children.map(child=>child.cloneNode(true)));
  return node;
 }
 getBoundingClientRect(){return this.rect||{left:32,top:30,right:72,bottom:70}}
 get offsetWidth(){return 296}
 get offsetHeight(){return 210}
 getContext(){return {save(){},restore(){},clearRect(){},drawImage(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}}}
 focus(){}
 contains(node){return this===node||this.all().includes(node)}
 addEventListener(type,fn){this['listen'+type]=fn}
 setPointerCapture(){}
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
function openCollection(c,click){
 c.openMenu('character');
 const title=c.$('characterDetails').querySelector('.ll-effect-title');
 assert(title.querySelector('.ll-book-open'));click(title,'장비 도감');
}
function setup(integrated=false){
 const body=new Node('body'),nodes={},keys={};
 const $=id=>{if(!nodes[id])body.append(nodes[id]=new Node('div'));return nodes[id]};
 const footer=new Node('footer');footer.className='inventory-footer';
 $('inventoryPanel').append(footer);
 const no=()=>false,noop=()=>{};
 const c=vm.createContext({$,document:{body,addEventListener:noop,removeEventListener:noop,getElementById:$,createElement:t=>new Node(t),
   querySelectorAll:sel=>body.querySelectorAll(sel)},addEventListener:(e,fn)=>keys[e]=fn,AbortController,atob,Path2D:class{},
   MAPS:[],innerWidth:1280,innerHeight:720,started:true,menuOpen:null,characterTab:'Equipment',inventoryTab:'장비',activeCharacterSlot:0,
   custom:{name:'잎새',gender:'female'},p:{level:5,job:null,coins:123,x:922,y:574,story:{},equipment:{},loot:{}},
   JOBS:{},JOB_ITEMS:{warrior:{},mage:{},archer:{},fighter:{}},equippedWeapon:()=>null,characterFrontImages:()=>[],drawCharacterFront:noop,ellipse:noop,
   clearHeldInputs:noop,maxHP:()=>100,maxMP:()=>100,StoryTrial:{active:no},StoryDialogue:{active:no},StoryEvents:{active:no},
   bindings:{talk:'KeyE'},keyName:k=>k,confirm:()=>true,openMenu(type){c.menuOpen=type;if(type==='character')c.refreshCharacter();if(type==='inventory')c.refreshInventory()},closeMenu(){c.menuOpen=null},
   ACTIONS:{talk(){return 'original'}},Story:{here:()=>true,paused:false,target:()=>null,marker:()=>null,
    match:()=>true,lesson:()=>true,practice:id=>c.practice=id},save:()=>assert.fail('preview tried to save')});
 c.window=c;
 Object.assign(c,{currentJobName:()=>c.p.job||'모험가',basicPower:()=>18.25,attackPowerMultiplier:()=>1,fighterConditioning:()=>0,defense:()=>0,
  attackInterval:()=>.42,isDarkKnight:no,skillPoints:()=>3,jobPoints:()=>0});
 c.p.hp=86;c.p.mp=45;c.p.stats={};
 const run=code=>vm.runInContext(code,c);
 const field=run(read('dist/maps/story-field.js')+'\n;StoryField');
 // Place the test player at each map's own counter.
 let sceneId;
 Object.defineProperty(c,'scene',{get:()=>sceneId,set(scene){
  sceneId=scene;const shop=field.shopFor(scene,574);if(shop)c.p.x=shop.x;
 }});
 c.scene='village';
 c.Story.shopAt=()=>field.shopAt(field.shopFor(c.scene,574),c.p.x,c.p.y);
 c.LeafFieldPreview={eligible:()=>!c.p.job,snapshot:()=>({mask:c.mask||0,preview:!!c.mask}),sync:actual=>{c.actual=actual},
  hoe:()=>!c.p.job&&c.p.story?.id==='farm'&&c.p.story.status==='active'&&!!c.p.story.hoe,
  reset:()=>c.mask=0,preview:async mask=>{c.mask=mask;return true}};
 const slice=(file,a,b)=>{
  const src=read(file),i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);return src.slice(i,j);
 };
 run(slice('../overlay/dist/ui.js','function gearStats(item)','for(const job of Object.keys(JOBS)){'));
 run('(()=>{'+slice('dist/events/lessons.js','function button(label,run)','const open=openMenu;')+'})();');
 run(read('../overlay/dist/stats.js'));
 run(gear('model'));run(gear('prologue-data'));run(read('dist/events/consumables.js'));
 if(integrated){
  c.save=()=>c.saved=JSON.stringify(c.p);c.hud=noop;
  run(gear('ledger'));run(gear('host'));
 }
 c.setTimeout=fn=>{c.finishHit=fn;return 1};
 c.clearTimeout=()=>{c.finishHit=null};
 for(const name of ['forge','forge-art','forge-ui','options','options-ui','details','bag','swap','codex','live'])run(gear(name));
 const dialog=body.querySelector('.ll-shop');
 const click=(root,title)=>{
  const button=root.all().find(n=>n.tag==='button'&&n.textContent===title);
  assert(button&&!button.disabled,title);return button.onclick();
 };
 return {c,run,click,body,keys,dialog,footer,details:$('characterDetails'),bag:$('inventoryDetails')};
}
test('O shows real equipment, the farm tool and stats without fitting controls or quest changes',()=>{
 const {c,details}=setup();
 c.menuOpen='character';
 for(const id of ['farm','gear']){
  c.p.story={id,status:'active',count:0};const before=JSON.stringify(c.p);
  c.refreshCharacter();
  const slots=details.querySelectorAll('.ll-spot');
  assert.equal(slots.length,7);
  assert(slots.every(n=>n.disabled&&!n.onclick&&!n.onmouseenter));
  assert.equal(slots[0].querySelector('small').textContent,'빈손');
  for(const cls of ['ll-controls','ll-training','ll-notice','ll-check-effects','ll-effect-window','ll-fitting'])
   assert(!details.querySelector('.'+cls),cls);
  assert.equal(details.querySelectorAll('.ll-value').length,12);
  assert.ok(details.querySelector('.ll-stats .stat-board'));
  assert.equal(details.querySelectorAll('.ll-value')[2].querySelector('dd').textContent,'86 / 100');
  assert.equal(JSON.stringify(c.p),before);assert.equal(c.practice,undefined);
  assert(!details.querySelector('.leaf-practice'));
  assert.equal(details.querySelector('.ll-stat-title span').textContent,'남은 포인트 0');
 }
 c.p.story={id:'farm',status:'active',hoe:true};c.refreshCharacter();
 assert.ok(details.querySelector('.ll-spot .ll-hoe'));
 assert.match(details.querySelector('.ll-spot')['aria-label'],/베론의 호미/);
 assert.equal(details.querySelector('.ll-book-count').textContent,'도감 0 / 21');
 assert.equal(c.p.gear,undefined);
 c.p.job='warrior';c.refreshCharacter();assert.ok(details.querySelector('.paper-doll'));
 assert.ok(details.querySelector('.ll-stats .stat-board'));
});
test('both shortcuts show inline actual bonuses after caps and never count a fitting or the catalog twice',()=>{
 const {c,details,run}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 for(const id of c.LeafEquipment.allIds){
  const row=m.receive(id);
  if(c.LeafEquipment.huntIds.includes(id)){
   if(id==='amethyst_fang')row.enhance=2;
   if(id==='redcap_boots')row.enhance=3;
   if(id==='jade_training_gloves')row.options=[{attackPct:18,walkPct:9}];
   m.equip(row.uid);
  }
 }
 c.menuOpen='character';c.p.story={id:'stat',status:'active',count:0};
 const before=JSON.stringify(c.p);
 const numbers=()=>details.querySelectorAll('.ll-effects .ll-effect-number').map(n=>n.textContent);
 c.refreshCharacter();
 assert.deepEqual(numbers(),['+8','+18%','+10%']);
 const profile=details.querySelector('.ll-profile');
 assert.equal(profile.children.at(-1),details.querySelector('.ll-effects'));
 assert.equal(profile.children.at(-2),details.querySelector('.ll-vista'));
 assert.equal(details.querySelectorAll('.ll-spot .ll-icon').length,7);
 assert(!details.querySelector('dialog'));
 assert.equal(details.querySelector('.ll-book-count').textContent,'도감 21 / 21');
 assert.match(details.querySelector('.ll-effect-split').textContent,/장비 \+15% · 도감 \+3%/);
 c.mask=127;c.actual=false;c.refreshCharacter();
 assert.equal(c.actual,true);assert.equal(c.mask,127);
 assert.match(details.querySelector('.ll-spot')['aria-label'],/자수정 송곳니/);
 assert(details.querySelectorAll('.ll-spot').every(n=>n.onclick&&n.onmouseenter&&n['aria-haspopup']==='dialog'));
 assert.deepEqual(numbers(),['+8','+18%','+10%']);
 c.characterTab='Stats';c.refreshCharacter();c.refreshCharacter();
 assert.equal(details.querySelectorAll('.ll-effects').length,1);
 assert.deepEqual(numbers(),['+8','+18%','+10%']);
 assert.equal(run('StoryLedger.bonus(p,0).attackPct'),18);
 assert(details.querySelector('.stat-board'));assert(details.querySelector('.leaf-practice'));
 assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,undefined);assert.equal(c.practice,undefined);
 c.p.job='mage';c.refreshCharacter();
 assert.deepEqual(numbers(),['+3%']);assert(!details.querySelector('.ll-effect-split'));
});
test('the effects strip stays outside the native two-column stat styles, even at zero',()=>{
 const {c,details}=setup(true);
 c.menuOpen='character';c.refreshCharacter();
 const strip=details.querySelector('.ll-effect-list');
 assert.equal(strip.tag,'div');assert.equal(strip.getAttribute('role'),'list');
 assert.ok(details.querySelector('.ll-stats dl'));
 assert.ok(!details.querySelector('.ll-effects dl'));
 assert.deepEqual(strip.children.map(cell=>[
  cell.getAttribute('role'),cell.querySelector('.ll-effect-label').textContent,cell.querySelector('.ll-effect-number').textContent
 ]),[['listitem','고정 공격력','+0'],['listitem','공격력 증가','+0%'],['listitem','보행 속도','+0%']]);
});
test('the stats panel follows actual equipment, skips unknown saves, and does not create a ledger',()=>{
 const {c,details,bag}=setup(true);
 c.menuOpen='character';c.characterTab='Stats';c.refreshCharacter();
 assert.deepEqual(details.querySelectorAll('.ll-effects .ll-effect-number').map(n=>n.textContent),['+0','+0%','+0%']);
 assert.equal(details.querySelector('.ll-book-count').textContent,'도감 0 / 21');
 assert.equal(c.p.gear,undefined);assert.equal(c.saved,undefined);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const blade=m.receive('iron_dagger'),boots=m.receive('redcap_boots');m.equip(blade.uid);m.equip(boots.uid);
 const numbers=()=>details.querySelectorAll('.ll-effects .ll-effect-number').map(n=>n.textContent);
 c.refreshCharacter();assert.deepEqual(numbers(),['+4','+0%','+1%']);
 c.menuOpen='inventory';c.refreshInventory();
 bag.querySelectorAll('.ll-cell').find(cell=>cell['aria-label']?.includes('무쇠 단검')).ondblclick();
 c.menuOpen='character';c.refreshCharacter();assert.deepEqual(numbers(),['+0','+0%','+1%']);
 c.p.gear={version:12,inventory:[]};c.activeCharacterSlot=1;
 c.refreshCharacter();assert(!details.querySelector('.ll-effects'));assert.equal(c.p.gear.version,12);
 assert.match(details.querySelector('.ll-profile .ll-empty').textContent,/확인할 수 없어요/);
});
test('only the existing Duncan lesson button equips the granted UID during the lesson',()=>{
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
 c.refreshCharacter();assert(details.querySelector('.ll-spot').disabled);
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
 c.menuOpen='character';c.refreshCharacter();assert.match(details.querySelector('.ll-spot')['aria-label'],/무쇠 단검/);
 click(details.querySelector('.leaf-practice'),'해제');
 assert.equal(c.p.gear.equipped.blade,null);assert.equal(c.p.gear.inventory.length,1);
 assert.equal(c.p.gear.claimed['story.knife'],true);
});
test('O filters all seven parts, equips and removes through the host, and refreshes effects and field once',()=>{
 const {c,details,run,click}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const owned=c.LeafEquipment.allIds.map(id=>m.receive(id));
 const original=JSON.stringify(c.p.gear.collection),coins=c.p.coins;
 let saves=0,resets=0;
 c.save=()=>{saves++;c.saved=JSON.stringify(c.p)};
 c.LeafFieldPreview.reset=()=>{resets++;c.mask=0};
 c.menuOpen='character';c.mask=127;c.refreshCharacter();
 const slots=()=>details.querySelectorAll('.ll-spot');
 for(let j=0;j<7;j++){
  const part=c.LeafEquipment.slots[j];
  const slot=slots()[j];
  assert.equal(slot.getAttribute('aria-haspopup'),'dialog');
  assert.ok(slot.querySelector('.ll-swap-plus'));
  slot.onclick();
  const picker=details.querySelector('.ll-swap');
  assert(picker.open);
  const choices=picker.querySelectorAll('.lsw-item');
  assert.equal(choices.length,3);
  choices[2].onclick();
  assert.equal(saves,j*2);assert.equal(resets,j*2);
  const stale=picker.querySelector('.lsw-action');
  click(picker,'착용');stale.onclick();
  assert.equal(picker.open,false);assert(!details.querySelector('.ll-swap'));
  assert.equal(JSON.parse(c.saved).gear.equipped[part],owned[j+14].uid);
  assert.equal(c.mask,0);assert.equal(c.menuOpen,'character');
  assert.ok(slots()[j].querySelector('.ll-hunt-icon'));
  if(!j){
   assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),6);
   assert.equal(details.querySelector('.ll-effect-number').textContent,'+6');
  }
  slots()[j].onclick();
  const again=details.querySelector('.ll-swap');
  assert.ok(again.querySelector('.lsw-item .lsw-worn'));
  if(!j)assert.equal(again.querySelector('.ll-down').textContent,'공격력 −6');
  click(again,'해제');
  assert.equal(JSON.parse(c.saved).gear.equipped[part],null);
  assert(!slots()[j].querySelector('.ll-icon'));
  assert.equal(saves,(j+1)*2);assert.equal(resets,saves);
 }
 assert.equal(c.p.coins,coins);assert.equal(c.p.gear.inventory.length,21);
 assert.equal(JSON.stringify(c.p.gear.collection),original);
 assert.equal(details.querySelector('.ll-effect-number').textContent,'+0');
});
test('O compares exact duplicate UIDs, levels and options, and excludes waiting and catalog-only items',()=>{
 const {c,details,click}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0,capacity:3});
 const a=m.receive('iron_dagger');m.receive('straw_hat');
 const b=m.receive('iron_dagger');m.receive('amethyst_fang',true);
 a.options=[{walkPct:2}];b.options=[{attackPct:3}];b.enhance=2;m.equip(a.uid);
 c.p.gear.collection.push('steel_hunting_knife');
 c.menuOpen='character';c.refreshCharacter();
 const original=JSON.stringify(c.p);
 const slot=details.querySelector('.ll-spot');
 slot.onclick();const picker=details.querySelector('.ll-swap');
 const choices=picker.querySelectorAll('.lsw-item');
 assert.equal(choices.length,2);
 assert.match(choices[1].querySelector('strong').textContent,/3번 · 무쇠 단검 \+2/);
 choices[1].onclick();
 assert.match(picker.querySelector('.lsw-option').textContent,/영웅.*공격력 \+3%/);
 assert.equal(picker.querySelector('.lsw-title span').textContent,'강화 +2');
 assert.deepEqual(picker.querySelectorAll('.ll-up').map(x=>x.textContent),['공격력 +2','공격력 +3%p']);
 assert.equal(picker.querySelector('.ll-down').textContent,'보행 속도 −2%p');
 assert.equal(JSON.stringify(c.p),original);assert.equal(c.saved,undefined);
 click(picker,'착용');
 assert.equal(c.p.gear.equipped.blade,b.uid);
 assert.equal(c.p.gear.inventory.filter(x=>x.pending).length,1);
 assert.equal(details.querySelector('.ll-effect-number').textContent,'+6');
});
test('O rejects stale confirmations, backing out and interrupted comparison lessons without saves',()=>{
 for(const change of ['cancel','escape','player','slot','ledger','pending','worn','option','job','refresh','knife','gear','farm']){
  const {c,details,click}=setup(true);
  const m=c.LeafEquipment.create({player:c.p,slot:0});
  const blade=m.receive('iron_dagger'),other=m.receive('amethyst_fang');
  const player=c.p;c.menuOpen='character';c.mask=129;c.refreshCharacter();
  details.querySelector('.ll-spot').onclick();
  const picker=details.querySelector('.ll-swap'),action=picker.querySelector('.lsw-action');
  if(change==='cancel')click(picker,'취소');
  if(change==='escape')picker.onkeydown({key:'Escape',preventDefault(){},stopPropagation(){}});
  if(change==='player')c.p={...player};
  if(change==='slot')c.activeCharacterSlot=1;
  if(change==='ledger')c.p.gear=structuredClone(c.p.gear);
  if(change==='pending')c.p.gear.inventory[0].pending=true;
  if(change==='worn')c.p.gear.equipped.blade=other.uid;
  if(change==='option')c.p.gear.inventory[0].options=[{walkPct:1}];
  if(change==='job')c.p.job='mage';
  if(change==='refresh')c.refreshCharacter();
  if(['gear','knife','farm'].includes(change)){
   c.p.story={id:change,count:0,status:'active',hoeIssued:true,knifeUid:blade.uid,blades:[blade.uid,other.uid]};
  }
  const before=JSON.stringify(player);
  action.onclick();
  assert.equal(JSON.stringify(player),before,change);
  assert.equal(c.saved,undefined,change);assert.equal(c.practice,undefined,change);assert.equal(c.mask,129,change);
  if(['gear','knife','farm'].includes(change)){
   c.refreshCharacter();assert(!details.querySelector('.ll-spot').onclick);
  }
 }
});
test('I shows real inventory and collection without claiming pending items or changing the potion lesson',async()=>{
 const {c,bag,footer,click}=setup();c.menuOpen='inventory';c.refreshInventory();
 assert.equal(bag.querySelectorAll('.ll-free').length,50);
 assert.equal(bag.querySelectorAll('.ll-cell').length,0);
 openCollection(c,click);assert.equal(bag.querySelectorAll('.ll-cell').length,21);
 assert.equal(bag.querySelectorAll('.ll-book-group').length,3);
 const fang=bag.querySelectorAll('.ll-cell')[14];assert.equal(fang.title,'자수정 송곳니');
 fang.onclick();assert.match(bag.querySelector('.ll-source').textContent,/타락한 수정방울$/);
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
 openCollection(c,click);assert.equal(bag.querySelectorAll('.ll-locked').length,19);
 assert.equal(JSON.stringify(c.p),before);
 c.p.story={id:'heal'};c.p.potions=1;
 click(bag,'장비');assert.ok(bag.querySelector('.leaf-focus'));
 click(bag,'소비');assert.match(bag.querySelector('.ll-cell').title,/사용/);
 assert.equal(bag.querySelectorAll('.ll-free').length,49);
 click(bag,'기타');assert.equal(bag.querySelectorAll('.ll-free').length,50);
 assert.equal(bag.querySelectorAll('.skill-tab').length,3);
 assert.equal(footer.querySelectorAll('.ll-book-button').length,0);
 openCollection(c,click);click(footer,'장비창으로');assert.equal(c.menuOpen,'character');assert.equal(c.inventoryTab,'기타');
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
 c.p.x=840;fallback();c.p.x=field.shopFor('village',574).x;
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
 assert.deepEqual(Array.from(html.matchAll(/src="(.*?)\.js"/g),m=>m[1]),['model','prologue-data','forge','forge-art','gear-feedback','forge-ui']);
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
test('the live codex shows cumulative attack thresholds from zero to the last available piece',()=>{
 const {c,bag,footer,click}=setup(true);
 const model=c.LeafEquipment.create({player:c.p,slot:0}),ids=c.LeafEquipment.allIds;
 c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();openCollection(c,click);
 for(let n=0;n<=ids.length;n++){
  if(n)c.LeafEquipment.create({player:c.p,slot:0}).receive(ids[n-1]);
  const before=JSON.stringify(c.p);
  c.refreshInventory();
  const level=Math.floor(n/7);
  assert.equal(bag.querySelector('.lc-count strong').textContent,n+' / 21종');
  assert.equal(bag.querySelector('.lc-attack').textContent,'도감 공격력 +'+level+'%');
  assert.equal(bag.querySelector('.lc-bar')['aria-valuenow'],String(n));
  assert.equal(bag.querySelector('.lc-bar')['aria-valuemax'],'21');
  assert.equal(bag.querySelector('.lc-fill').style.width,n/21*100+'%');
  assert.deepEqual(bag.querySelectorAll('.lc-step').map(x=>x.textContent),['7종 +1%','14종 +2%','21종 +3%']);
  assert.equal(bag.querySelectorAll('.lc-earned').length,level);
  const hint=n===21?'모든 장비 등록 완료':(7-n%7)+'종 더 모으면 공격력 +'+(level+1)+'%';
  assert.equal(bag.querySelector('.lc-next').textContent,hint);
  assert.equal(bag.querySelectorAll('.lc-filter')[1].disabled,n===21);
  assert.equal(bag.querySelectorAll('.lc-filter')[2].disabled,n===0);
  assert.equal(bag.querySelectorAll('.ll-locked').length,21-n);
  assert.equal(JSON.stringify(c.p),before);
 }
 assert.equal(c.saved,undefined);
});
test('registration survives sale, duplicates count once, and pending gear never prompts another hunt',()=>{
 const {c,bag,footer,click}=setup(true);
 const ids=c.LeafEquipment.allIds;
 c.p.gear={version:1,collection:[ids[0],ids[0],ids[8],'future_item'],equipped:{blade:'b'},inventory:[
  {uid:'a',itemId:ids[0]},{uid:'b',itemId:ids[0]},{uid:'c',itemId:ids[14],pending:true}
 ]};
 const before=JSON.stringify(c.p);
 c.Story.canHunt=id=>id===ids[14];
 c.menuOpen='inventory';c.inventoryTab='소비';c.refreshInventory();openCollection(c,click);
 assert.equal(bag.querySelector('.lc-status').textContent,'등록 · 보유 2개 · 착용 중');
 click(bag,'등록 2');
 assert.deepEqual(bag.querySelectorAll('.ll-book-group span').map(n=>n.textContent),['등록 1 / 7','등록 1 / 7']);
 const registered=bag.querySelectorAll('.ll-cell');
 assert.equal(registered.length,2);registered[1].onclick();
 assert.equal(bag.querySelector('.lc-status').textContent,'등록 · 미보유');
 assert.match(bag.querySelector('.ll-source').textContent,/모닥불 야영지/);
 click(bag,'미등록 19');
 assert.equal(bag.querySelectorAll('.ll-cell').length,19);
 assert.equal(bag.querySelectorAll('.ll-locked').length,19);
 assert.equal(bag.querySelector('[aria-pressed="true"].ll-cell').title,'밀짚모자');
 registered[1].onclick();
 assert.equal(bag.querySelector('.lc-status').textContent,'미등록');
 bag.querySelectorAll('.ll-cell').find(b=>b.title==='자수정 송곳니').onclick();
 assert.match(bag.querySelector('.lc-status').textContent,/수령 대기/);
 assert.ok(!bag.all().some(n=>n.textContent==='다시 사냥'));
 click(bag,'전체 21');assert.equal(bag.querySelector('[aria-pressed="true"].ll-cell').title,'자수정 송곳니');
 click(footer,'장비창으로');assert.equal(c.menuOpen,'character');assert.equal(c.inventoryTab,'소비');
 assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,undefined);
});
test('filtered previews retain the selected item and scroll, invalidate stale actions and reset per character',async()=>{
 const {c,bag,footer,click}=setup(true);
 const model=c.LeafEquipment.create({player:c.p,slot:0});model.receive('iron_dagger');
 c.Story.canHunt=id=>id==='amethyst_fang';c.Story.revisit=id=>c.trip=id;
 c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();openCollection(c,click);
 const before=JSON.stringify(c.p);
 click(bag,'미등록 20');
 const cells=bag.querySelectorAll('.ll-cell');
 cells.find(b=>b.title==='자수정 송곳니').onclick();
 const oldHunt=bag.all().find(b=>b.textContent==='다시 사냥');
 cells[0].onclick();oldHunt.onclick();assert.equal(c.trip,undefined);
 cells.find(b=>b.title==='자수정 송곳니').onclick();
 bag.querySelector('.ll-list').scrollTop=132;
 await click(bag,'입어보기');
 assert.equal(c.mask,16385);
 assert.match(bag.querySelector('.ll-notice').textContent,/미리보기 · 자수정 송곳니/);
 assert.equal(bag.querySelector('.ll-list').scrollTop,132);
 assert.equal(bag.querySelector('[aria-pressed="true"].lc-filter').textContent,'미등록 20');
 assert.equal(bag.querySelector('[aria-pressed="true"].ll-cell').title,'자수정 송곳니');
 click(bag,'원래 모습');assert.equal(c.mask,0);
 assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,undefined);
 const stale=bag.querySelector('.ll-controls');
 c.activeCharacterSlot=1;c.p={...c.p,gear:undefined};c.custom.gender='male';c.refreshInventory();
 await click(stale,'입어보기');click(stale,'다시 사냥');
 assert.equal(c.trip,undefined);assert.equal(c.mask,0);assert.equal(c.p.gear,undefined);
 assert.equal(bag.querySelector('[aria-pressed="true"].lc-filter').textContent,'전체 21');
 assert.equal(bag.querySelector('[aria-pressed="true"].ll-cell').title,'무쇠 단검');
 assert.equal(bag.querySelector('.ll-list').scrollTop,0);
 assert.equal(bag.querySelector('.lc-count strong').textContent,'0 / 21종');
});
test('codex compares base gear against worn critical options without changing them or the collection',()=>{
 const {c,bag,footer,click}=setup(true);
 const model=c.LeafEquipment.create({player:c.p,slot:0});
 const knife=model.receive('iron_dagger');
 knife.options=[{critChancePct:5}];model.equip(knife.uid);
 c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();
 const before=JSON.stringify(c.p);
 openCollection(c,click);click(bag,'미등록 20');
 bag.querySelectorAll('.ll-cell').find(b=>b.title==='강철 사냥칼').onclick();
 const changes=bag.querySelector('.ll-deltas');
 assert.equal(changes.querySelector('.ll-up').textContent,'공격력 +2');
 assert.deepEqual(changes.querySelectorAll('.ll-down').map(b=>b.textContent),['치명타 확률 −5%p','치명타 데미지 −20%p']);
 assert.equal(bag.querySelector('.lc-count strong').textContent,'1 / 21종');
 assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,undefined);
});
test('last registration switches an empty missing-only list back to the full codex',()=>{
 const {c,bag,footer,click}=setup(true);
 const model=c.LeafEquipment.create({player:c.p,slot:0}),ids=c.LeafEquipment.allIds;
 for(const id of ids.slice(0,20))model.receive(id);
 c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();openCollection(c,click);
 click(bag,'미등록 1');
 assert.equal(bag.querySelectorAll('.ll-cell').length,1);
 assert.equal(bag.querySelector('.ll-cell').title,'별빛 수정 망토');
 c.LeafEquipment.create({player:c.p,slot:0}).receive(ids[20]);c.refreshInventory();
 assert.equal(bag.querySelectorAll('.ll-cell').length,21);
 assert.equal(bag.querySelector('[aria-pressed="true"].lc-filter').textContent,'전체 21');
 assert.equal(bag.querySelector('[aria-pressed="true"].ll-cell').title,'별빛 수정 망토');
 assert.equal(bag.querySelector('.lc-attack').textContent,'도감 공격력 +3%');
});
test('the camp book routes the selected missing item to its own hunt',()=>{
 const {c,bag,click,footer}=setup(true);
 c.Story.canHunt=id=>id==='amethyst_fang';c.Story.revisit=id=>c.trip=id;
 c.menuOpen='inventory';c.refreshInventory();openCollection(c,click);
 bag.querySelectorAll('.ll-cell')[14].onclick();click(bag,'다시 사냥');assert.equal(c.trip,'amethyst_fang');
});
test('the quest marker follows only the granted knife among identical items',()=>{
 const {c,bag}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});m.receive('iron_dagger');
 const uid=m.receive('iron_dagger').uid;
 const step=()=>c.LeafGearUI.tradeGuide();
 c.p.story={id:'knife',status:'ready',count:0,knifeUid:uid};
 assert(!step());c.p.story.status='active';
 assert.equal(step().node,c.$('openInventory'));
 c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();
 assert.equal(step().node.textContent,'장비');
 c.inventoryTab='장비';c.refreshInventory();
 assert.equal(step().label,'무쇠단검을 더블 클릭해 장착하세요');
 c.closeMenu();assert.equal(step().node,c.$('openInventory'));
 c.menuOpen='inventory';c.refreshInventory();
 const cells=bag.querySelectorAll('.ll-cell');
 assert.equal(bag.querySelectorAll('.ll-objective').length,1);assert.equal(cells[1],bag.querySelector('.ll-objective'));
 assert.equal(step().node,cells[1]);assert(!cells[0].ondblclick);
 c.Story.wearKnife=x=>{assert.equal(x,uid);c.p.story.count=1;return true};
 cells[1].onclick({detail:1});assert.equal(step().node,cells[1]);
 cells[1].ondblclick();assert.equal(c.menuOpen,null);assert(!step());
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

const popup=root=>root.querySelector('.ll-gear-tip');
const touch=(timeStamp=0)=>({pointerId:4,pointerType:'touch',button:0,clientX:70,clientY:30,timeStamp});
function hold(c,cell){
 cell.onpointerdown(touch());c.finishHit();cell.onpointerup(touch(510));
 cell.onclick?.({detail:1});cell.ondblclick?.({detail:2});
}
function release(root){
 root.querySelector('.ll-tip-shield').onclick({preventDefault(){},stopPropagation(){}});
 assert(!popup(root));assert(!root.querySelector('.ll-tip-shield'));
}
test('hover and focus compare two owned copies by UID, independent of field fitting and without a save',()=>{
 const {c,bag,body,run}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const worn=m.receive('iron_dagger'),other=m.receive('iron_dagger');
 worn.options=[{attackFlat:1,walkPct:2}];other.enhance=2;other.options=[{attackFlat:3}];
 m.equip(worn.uid);c.mask=16385;c.menuOpen='inventory';c.refreshInventory();
 const original=JSON.stringify(c.p),bonus=run('StoryLedger.bonus(p,0)');
 const [a,b]=bag.querySelectorAll('.ll-cell');
 a.onmouseenter();assert.equal(popup(body).querySelector('.ll-current').textContent,'현재 착용 중');
 assert.equal(a['aria-describedby'],popup(body).id);a.onmouseleave();assert(!popup(body));
 assert(!a['aria-describedby']);b.onfocus();
 const tip=popup(body);
 assert.equal(tip.querySelector('.ll-tip-name').textContent,'무쇠 단검');
 assert.deepEqual(tip.querySelectorAll('.ll-fact-label').map(n=>n.textContent),['착용 직업','장착 부위','분류','획득 레벨']);
 assert.deepEqual(tip.querySelectorAll('.ll-fact-value').map(n=>n.textContent),['모험가','무기','일반','Lv. 3']);
 assert.match(tip.querySelector('.ll-tip-type').textContent,/강화 \+2/);
 assert.match(tip.querySelector('.ll-tip-meta').textContent,/보유 2개/);
 assert.equal(tip.querySelector('.ll-tip-effect').textContent,'공격력 +9');
 assert.match(tip.querySelector('.ll-current').textContent,/무쇠 단검/);
 assert.deepEqual(tip.querySelectorAll('.ll-range').map(n=>n.textContent),['5 → 9','2% → 0%']);
 assert.equal(tip.querySelector('.ll-up').textContent,'공격력 +4');
 assert.equal(tip.querySelector('.ll-down').textContent,'보행 속도 −2%p');
 b.onblur();assert(!popup(body));assert.equal(c.mask,16385);
 assert.equal(run('StoryLedger.bonus(p,0)'),bonus);assert.equal(JSON.stringify(c.p),original);
 assert.equal(c.saved,undefined);c.activeCharacterSlot=1;b.onmouseenter();assert(!popup(body));
});
test('book inspects all three tiers without adding a milestone or exceeding effective slot caps',()=>{
 const {c,click,footer,bag,body}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 for(const id of c.LeafEquipment.allIds.slice(0,6)){
  const r=m.receive(id);if(id==='iron_dagger')r.options=[{attackPct:14,walkPct:9}];m.equip(r.uid);
 }
 c.menuOpen='inventory';c.refreshInventory();openCollection(c,click);
 const original=JSON.stringify(c.p),icons=bag.querySelectorAll('.ll-cell');
 assert.equal(icons.length,21);
 for(const [i,b] of icons.entries()){
  b.onmouseenter();const tip=popup(body);
  assert.equal(tip.dataset.tier,String(Math.floor(i/7)));
  assert.match(tip.querySelector('.ll-tip-source').textContent,i===14?/타락한 수정방울$/:
    i>=14?/방울$/:i<7?/던컨의 대장간/:/모닥불 야영지/);
  if([6,11,12].includes(i))assert.match(tip.querySelector('.ll-equal').textContent,/변화 없음/);
  if(i===3)assert.match(tip.querySelector('.ll-tip-source').textContent,/레온의 첫 수련$/);
  b.onmouseleave();
 }
 assert.equal(JSON.stringify(c.p),original);assert.equal(c.saved,undefined);
});
test('touch hold, cancelled swipe, and two quick taps are distinct and never double-equip',()=>{
 const {c,bag,body}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0}),knife=m.receive('iron_dagger');
 c.menuOpen='inventory';c.refreshInventory();
 const cell=bag.querySelector('.ll-cell');c.innerWidth=320;c.innerHeight=240;
 cell.rect={left:270,right:312,top:180,bottom:222};
 hold(c,cell);
 const tip=popup(body);assert.equal(tip.dataset.pinned,'true');
 assert.equal(tip.style.left,'12px');assert.equal(tip.style.top,'8px');
 assert.equal(c.p.gear.equipped.blade,null);assert.equal(c.saved,undefined);
 release(body);
 cell.onpointerdown(touch());cell.onpointermove({...touch(),clientY:48});
 assert.equal(c.finishHit,null);cell.onpointerup(touch(50));cell.onclick({detail:1});
 cell.onpointerdown(touch());cell.onpointercancel(touch());cell.ondblclick();
 assert(!popup(body));assert.equal(c.saved,undefined);
 for(const t of [800,940]){
  cell.onpointerdown(touch(t));cell.onpointerup(touch(t+30));cell.onclick({detail:1});
  if(t===800)assert.equal(c.saved,undefined);
 }
 cell.ondblclick();assert.equal(c.p.gear.equipped.blade,knife.uid);
 assert.equal(JSON.parse(c.saved).gear.equipped.blade,knife.uid);
});
test('holding a lesson tool, potion or material never consumes it or advances the lesson',()=>{
 const {c,bag,body,click}=setup(true);
 c.menuOpen='inventory';c.p.story={id:'farm',status:'active',hoeIssued:true};
 c.KING_TOKEN_NAME='왕관';c.p.kingTokens=2;c.p.potions=2;c.potion=()=>c.p.potions--;
 c.refreshInventory();hold(c,bag.querySelector('.ll-cell'));
 assert.equal(c.practice,undefined);assert.match(popup(body).querySelector('.ll-tip-type').textContent,/퀘스트/);
 release(body);click(bag,'기타');hold(c,bag.querySelector('.ll-cell'));
 assert.equal(popup(body).querySelector('.ll-tip-effect').textContent,'2차 전직 재료');
 release(body);click(bag,'소비');const cell=bag.querySelector('.ll-cell');hold(c,cell);
 assert.match(popup(body).querySelector('.ll-tip-effect').textContent,/HP \+50 · MP \+50/);
 assert.equal(c.p.potions,2);assert.equal(c.menuOpen,'inventory');release(body);
 cell.onpointerdown(touch());cell.onpointerup(touch(47));cell.onclick({detail:1});
 assert.equal(c.p.potions,1);assert.equal(c.menuOpen,null);
});
test('equipment slots, both counters and individual sell buttons use the same read-only projection',()=>{
 const {c,body,details,dialog,click}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const knife=m.receive('iron_dagger');m.equip(knife.uid);
 const spare=m.receive('iron_dagger');spare.options=[{attackFlat:3}];
 c.mask=129;c.menuOpen='character';c.refreshCharacter();
 hold(c,details.querySelector('.ll-spot'));
 assert.equal(popup(body).querySelector('.ll-current').textContent,'현재 착용 중');
 assert.equal(popup(body).querySelector('.ll-tip-effect').textContent,'공격력 +4');
 assert(!popup(body).querySelector('.ll-up'));
 release(body);assert.equal(c.mask,129);c.menuOpen=null;
 for(const scene of ['village','camp']){
  c.scene=scene;c.ACTIONS.talk();const before=JSON.stringify(c.p);
  const first=dialog.querySelector('.ll-cell');first.onmouseenter();
  assert.equal(popup(dialog).parentNode,dialog);
  assert.match(popup(dialog).querySelector('.ll-current').textContent,/무쇠 단검/);
  if(scene==='camp'){
   assert.equal(dialog.querySelector('.ll-compare .ll-up').textContent,'공격력 +2');
   assert.equal(popup(dialog).querySelector('.ll-up').textContent,'공격력 +2');
  }else{
   const sell=dialog.all().find(n=>n.textContent==='판매 +0 · 6 코인');
   c.confirm=()=>assert.fail('hold attempted to sell');hold(c,sell);
   assert.equal(popup(dialog).querySelector('.ll-up').textContent,'공격력 +3');release(dialog);
  }
  click(dialog,'닫기');assert(!popup(body));assert.equal(JSON.stringify(c.p),before);
 }
 assert.equal(c.saved,undefined);
});
test('job weapon speed is better when its interval decreases and no adventurer gear is created',()=>{
 const {c,bag,body}=setup(true);
 c.p.job='warrior';c.JOBS.warrior={};c.p.equipment={weapon:'a',armor:false};
 c.currentWeapons=()=>({a:{name:'검',atk:4,interval:.5,range:105},b:{name:'단검',atk:3,interval:.4,range:105}});
 c.currentArmor=()=>'갑옷';c.menuOpen='inventory';c.refreshInventory();
 const icons=bag.querySelectorAll('.ll-cell');icons[1].onmouseenter();
 assert.equal(popup(body).querySelector('.ll-up').textContent,'기본 간격 −0.1초');
 assert.equal(popup(body).querySelector('.ll-down').textContent,'공격력 −1');
 icons[2].onmouseenter();assert.equal(popup(body).querySelector('.ll-up').textContent,'방어력 +2');
 assert.equal(c.p.gear,undefined);assert.equal(c.saved,undefined);
});
test('Duncan upgrades update comparisons once, including after reloading, without a further transaction',()=>{
 const {c,dialog,body,bag,click,run}=setup(true),saves=[];
 run('StoryLedger.restore(p)');
 const model=c.LeafEquipment.create({player:c.p,slot:0});
 for(const id of ['iron_dagger','cotton_gloves','worn_leather_shoes'])model.equip(model.receive(id).uid);
 c.save=()=>saves.push(JSON.stringify(c.p));
 c.ACTIONS.talk();click(dialog,'장비 강화');
 for(const i of [0,1,2]){
  dialog.querySelectorAll('.lf-piece')[i].onclick();click(dialog,'+1 강화하기');c.finishHit();
 }
 assert.equal(saves.length,3);click(dialog,'거래로');
 assert.match(dialog.querySelector('.ll-current').textContent,/무쇠 단검 \+1 · 공격력 \+5/);
 assert.equal(dialog.querySelector('.ll-down').textContent,'공격력 −1');
 click(dialog,'닫기');c.p=JSON.parse(saves.at(-1));run('StoryLedger.restore(p)');
 c.menuOpen='inventory';c.refreshInventory();
 const stats=['공격력 +5','공격력 +2%','보행 속도 +2%'];
 for(const [i,cell] of bag.querySelectorAll('.ll-cell').entries()){
  cell.onmouseenter();assert.equal(popup(body).querySelector('.ll-tip-effect').textContent,stats[i]);
  cell.onmouseleave();
 }
 c.menuOpen=null;c.scene='camp';c.ACTIONS.talk();
 assert.equal(dialog.querySelector('.ll-up').textContent,'공격력 +1');
 for(const i of [4,5]){
  dialog.querySelectorAll('.ll-cell')[i].onmouseenter();
  assert.equal(popup(dialog).querySelector('.ll-equal').textContent,'교체 시 능력치 변화 없음');
 }
 click(dialog,'닫기');c.scene='village';assert.equal(saves.length,3);assert.equal(JSON.stringify(c.p),saves.at(-1));
});

function bagStorage(c,store=new Map()){
 c.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 return store;
}
const bagCells=bag=>bag.querySelectorAll('.ll-cell');
test('bag shows only all, favorites and lock in acquisition order, preserving equipped UID and capacity',()=>{
 const {c,bag,click}=setup(true);bagStorage(c);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const a=m.receive('straw_hat'),b=m.receive('steel_hunting_knife'),d=m.receive('iron_dagger');
 m.receive('amethyst_fang');d.enhance=2;m.equip(a.uid);
 c.menuOpen='inventory';c.refreshInventory();const original=JSON.stringify(c.p);
 assert(bag.querySelector('.lb-search'));assert(bag.querySelector('.lb-sort'));
 assert.deepEqual(bag.querySelectorAll('.lb-tab').map(n=>n.textContent),['전체','★ 즐겨찾기','잠금']);
 assert.match(bagCells(bag)[0]['aria-label'],/밀짚모자/);
 assert.match(bagCells(bag)[1]['aria-label'],/강철 사냥칼/);
 assert.equal(bag.querySelector('.lb-count strong').textContent,'가방 4 / 50');
 click(bag,'잠금');assert.equal(bagCells(bag).length,0);assert(bag.querySelector('.lb-empty'));
 click(bag,'전체');assert.equal(bagCells(bag).length,4);assert.equal(bag.querySelectorAll('.ll-free').length,46);
 assert.equal(JSON.stringify(c.p),original);assert.equal(c.saved,undefined);
 bagCells(bag)[1].ondblclick();
 assert.equal(c.p.gear.equipped.blade,b.uid);assert.equal(c.p.gear.equipped.hat,a.uid);
});
test('single tap selects the exact duplicate, long press only inspects, both markers survive reload and isolate slots',()=>{
 const {c,body,bag,click}=setup(true),store=bagStorage(c);
 const m=c.LeafEquipment.create({player:c.p,slot:0});m.receive('straw_hat');m.receive('straw_hat');
 c.menuOpen='inventory';c.refreshInventory();const original=JSON.stringify(c.p);
 const [a,b]=bagCells(bag);b.onpointerdown(touch());b.onpointerup(touch(40));b.onclick({detail:1});
 assert.equal(b.dataset.selected,'true');hold(c,a);release(body);assert.equal(b.dataset.selected,'true');
 click(bag,'☆ 즐겨찾기');assert(!bagCells(bag)[0].querySelector('.lb-fav'));
 assert(bagCells(bag)[1].querySelector('.lb-fav'));click(bag,'판매 잠금');
 assert(bagCells(bag)[1].querySelector('.lb-padlock'));click(bag,'★ 즐겨찾기');
 assert.equal(bagCells(bag).length,1);click(bag,'잠금');assert.equal(bagCells(bag).length,1);
 assert.equal(c.p.gear.equipped.hat,null);assert.equal(c.saved,undefined);assert.equal(JSON.stringify(c.p),original);
 const again=setup(true);bagStorage(again.c,store);again.c.p=JSON.parse(original);again.c.menuOpen='inventory';again.c.refreshInventory();
 assert(bagCells(again.bag)[1].querySelector('.lb-padlock'));assert(bagCells(again.bag)[1].querySelector('.lb-fav'));
 again.c.activeCharacterSlot=1;again.c.p=JSON.parse(original);again.c.refreshInventory();
 assert(!again.bag.querySelector('.lb-padlock'));assert(!again.bag.querySelector('.lb-fav'));
 again.c.LeafBag.reset(0);again.c.activeCharacterSlot=0;again.c.p=JSON.parse(original);again.c.refreshInventory();
 assert(!again.bag.querySelector('.lb-padlock'));assert(!again.bag.querySelector('.lb-fav'));
});
test('NEW starts after migration, covers purchases and collected drops, and only acknowledges visible rows',()=>{
 const {c,bag,click,dialog}=setup(true),store=bagStorage(c);
 const m=c.LeafEquipment.create({player:c.p,slot:0,capacity:2});
 m.receive('straw_hat');c.LeafGearUI.near();m.receive('forest_cloak');m.receive('redcap_boots',true);
 c.menuOpen='inventory';c.refreshInventory();assert.equal(bag.querySelectorAll('.lb-new').length,1);
 assert(!bagCells(bag)[0].querySelector('.lb-new'));assert.match(bagCells(bag)[1]['aria-label'],/신규/);
 c.menuOpen=null;c.ACTIONS.talk();click(dialog,'구매');dialog.querySelectorAll('.ll-cell')[1].onclick();
 click(dialog,'판매 +0 · 2 코인');click(dialog,'닫기');
 c.menuOpen='inventory';c.refreshInventory();assert.equal(bag.querySelectorAll('.lb-new').length,3);
 assert(!bag.all().some(b=>b.textContent==='NEW 확인'||b.tag==='button'&&b.textContent==='NEW'));
 bagCells(bag)[0].onmouseenter();
 assert.equal(bag.querySelectorAll('.lb-new').length,2);click(bag,'전체');assert.equal(bag.querySelectorAll('.lb-new').length,2);
 for(const cell of bagCells(bag))cell.onmouseenter();assert(!bag.querySelector('.lb-new'));
 const again=setup(true);bagStorage(again.c,store);again.c.p=JSON.parse(c.saved);again.c.menuOpen='inventory';again.c.refreshInventory();
 assert(!again.bag.querySelector('.lb-new'));
});
test('filters never conceal the borrowed hoe or the required knife, even with another identical knife',()=>{
 const {c,bag,click}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});m.receive('iron_dagger');const grant=m.receive('iron_dagger');
 c.p.story={id:'knife',status:'active',count:0,knifeUid:grant.uid};c.menuOpen='inventory';c.refreshInventory();
 click(bag,'잠금');assert.equal(bagCells(bag).length,1);
 assert.equal(bag.querySelector('.ll-objective'),bagCells(bag)[0]);
 c.p.story={id:'farm',status:'active',hoeIssued:true};c.refreshInventory();
 assert.match(bag.querySelector('.ll-objective')['aria-label'],/베론의 호미/);
});
function reviewSale(parent){
 const d=parent.querySelector('.lb-sale');
 assert.ok(d?.open);
 const pick=d.querySelectorAll('button').find(b=>b.textContent?.startsWith('중복만 선택'));
 pick.onclick();
 const review=d.querySelectorAll('button').find(b=>b.textContent==='판매 검토');
 assert.ok(!review.disabled);review.onclick();
 return d.querySelector('.lb-sale-ok');
}
test('both shops confirm duplicate sales, keep a copy and never sell protected, equipped, enhanced or optioned items',()=>{
 for(const scene of ['village','camp']){
  const {c,bag,click,dialog}=setup(true);bagStorage(c);
  const m=c.LeafEquipment.create({player:c.p,slot:0});
  for(let j=0;j<4;j++)m.receive('straw_hat');
  const grant=m.receive('iron_dagger');m.receive('iron_dagger');
  const weapon=m.receive('amethyst_fang');m.equip(weapon.uid);
  m.receive('amethyst_fang').enhance=1;m.receive('amethyst_fang').options=[{attackFlat:3}];
  m.receive('amethyst_fang');const cape=m.receive('forest_cloak');m.receive('forest_cloak');
  c.p.story={id:'knife',status:'active',count:0,knifeUid:grant.uid};
  c.menuOpen='inventory';c.refreshInventory();bagCells(bag)[0].onclick({detail:1});click(bag,'☆ 즐겨찾기');
  bagCells(bag)[1].onclick({detail:1});click(bag,'판매 잠금');click(bag,'잠금');
  c.menuOpen=null;c.scene=scene;c.ACTIONS.talk();
  const original=JSON.stringify(c.p),stale=dialog.querySelector('.lb-bulk');
  stale.onclick();const abort=reviewSale(dialog),review=dialog.querySelector('.lb-sale');
  assert.match(review.querySelector('.lb-sale-sum').textContent,/5개 · [＋+]43 코인/);
  assert.equal(review.querySelectorAll('.lb-sale-row').filter(n=>n.children[0].textContent.includes('밀짚모자')).length,2);
  click(review,'취소');abort.onclick();assert.equal(JSON.stringify(c.p),original);assert.equal(c.saved,undefined);
  stale.onclick();const confirm=reviewSale(dialog);confirm.onclick();confirm.onclick();stale.onclick();
  assert.equal(c.p.coins,166);assert.equal(c.p.gear.inventory.length,7);
  assert.equal(dialog.querySelector('.lb-sale'),undefined);
  assert.deepEqual(Array.from(c.p.gear.inventory,r=>r.uid),['g1','g2',grant.uid,weapon.uid,'g8','g9',cape.uid]);
  assert.equal(c.p.gear.equipped.blade,weapon.uid);assert.equal(c.p.gear.collection.length,4);
  assert.equal(JSON.stringify(c.p),c.saved);
  const tile=dialog.querySelectorAll('.ll-cell').find(b=>b.title==='밀짚모자');
  tile.onclick();assert.equal(dialog.querySelectorAll('.lb-protected').length,2);
  c.confirm=()=>assert.fail('protected sale');dialog.querySelector('.lb-protected').onclick();assert.equal(c.p.coins,166);
 }
});
test('duplicate sale ignores stale price, slot, closed counter, and newly released pending gear',()=>{
 const {c,dialog,click}=setup(true);const m=c.LeafEquipment.create({player:c.p,slot:0,capacity:2});
 const keep=m.receive('straw_hat');m.receive('straw_hat');const pending=m.receive('straw_hat',true);
 c.ACTIONS.talk();const stale=dialog.querySelector('.lb-bulk');
 stale.onclick();const priceCheck=reviewSale(dialog);c.p.coins++;priceCheck.onclick();assert.equal(c.p.gear.inventory.length,3);
 assert.equal(c.saved,undefined);const old=dialog.querySelector('.lb-bulk');
 click(dialog,'닫기');c.ACTIONS.talk();old.onclick();assert.equal(c.p.coins,124);
 dialog.querySelector('.lb-bulk').onclick();const slotCheck=reviewSale(dialog);c.activeCharacterSlot=1;slotCheck.onclick();
 assert.equal(c.saved,undefined);c.activeCharacterSlot=0;click(dialog,'닫기');
 c.ACTIONS.talk();dialog.querySelector('.lb-bulk').onclick();reviewSale(dialog).onclick();
 assert.equal(c.p.coins,126);assert.deepEqual(Array.from(c.p.gear.inventory,r=>r.uid),[keep.uid,pending.uid]);
 assert(!c.p.gear.inventory[1].pending);
});
test('full 50-slot sale uses a single confirmation, keeps the earliest copy and never replays a ticket',()=>{
 const {c,dialog}=setup(true);bagStorage(c);
 const m=c.LeafEquipment.create({player:c.p,slot:0,capacity:50});
 for(let j=0;j<50;j++)m.receive('straw_hat');
 c.ACTIONS.talk();let saves=0;c.save=()=>{saves++;c.saved=JSON.stringify(c.p)};
 const sale=dialog.querySelector('.lb-bulk');sale.onclick();sale.onclick();
 assert.equal(dialog.querySelectorAll('.lb-sale').length,1);
 const confirm=reviewSale(dialog);assert.match(dialog.querySelector('.lb-sale-sum').textContent,/49개.*123 → 221/);
 confirm.onclick();confirm.onclick();assert.equal(saves,1);assert.equal(c.p.coins,221);assert.equal(c.p.gear.inventory.length,1);
 assert.equal(c.p.gear.inventory[0].uid,'g1');assert.equal(c.p.gear.collection.length,1);
 assert.equal(c.saved,JSON.stringify(c.p));
});
test('changed quotes invalidate the whole preview and the existing counter adapter enforces locks itself',()=>{
 const {c,run,bag,dialog,click}=setup();run(gear('host'));
 const model=c.LeafEquipment.create({player:c.p,slot:0}),link=c.createStoryEquipmentLink(model);
 const first=model.receive('straw_hat');model.receive('straw_hat');
 let host,price=2,count=0;
 const ui={bind:handle=>{host=handle;return c.LeafGearUI.bind(handle)}};
 c.attachLeafGearHost({ui,model,link,quote:()=>price,changed:()=>count++,manualEquip(){}});
 c.menuOpen='inventory';c.refreshInventory();
 assert(bag.querySelector('.lb-warning'));click(bag,'판매 잠금');
 c.menuOpen=null;c.ACTIONS.talk();
 assert.equal(host.perform('sell',{uid:first.uid,shop:'duncan',quoted:2}),false);
 dialog.querySelector('.lb-bulk').onclick();const confirm=reviewSale(dialog);price=3;confirm.onclick();
 assert.equal(c.p.coins,123);assert.equal(count,0);assert.equal(c.p.gear.inventory.length,2);
 assert.match(dialog.querySelector('.ll-notice').textContent,/가격이 바뀌어/);
 click(dialog,'닫기');c.menuOpen='inventory';c.refreshInventory();click(bag,'잠금 해제');
 c.menuOpen=null;c.ACTIONS.talk();assert(host.perform('sell',{uid:first.uid,shop:'duncan',quoted:3}));
 assert.equal(c.p.coins,126);assert.equal(count,1);
});
test('F8 starts and resets 21 samples and never touches a real character or accepts a double click',()=>{
 const {c,body,run}=setup(true),root=new Node('div');body.append(root);
 const previous=JSON.stringify(c.p);
 run('let probability=.99;Math.random=()=>probability');
 const panel=c.LeafOptionScreen.lab(root),find=cls=>root.querySelector('.lo-'+cls);
 assert.equal(root.querySelectorAll('.lo-piece').length,21);assert.equal(find('piece').dataset.rank,'3');
 run('probability=0');find('draw').onclick();
 const take=find('take');take.onclick({detail:2});assert.equal(find('take'),take);
 c.confirm=()=>false;take.onclick();assert.equal(find('take'),take);
 c.confirm=()=>true;take.onclick();assert.equal(find('piece').dataset.rank,'1');
 assert.equal(root.querySelector('.lf-balance').textContent,'연습 잔액 196 코인');
 find('reset').onclick();assert.equal(root.querySelector('.lf-balance').textContent,'연습 잔액 200 코인');
 assert(root.querySelectorAll('.lo-piece').every(b=>b.dataset.rank==='1'));
 panel.close();find('draw').onclick();assert(!find('take'));
 assert.equal(JSON.stringify(c.p),previous);assert.equal(c.saved,undefined);
});
test('real counters roll once, save the fee before replacement, invalidate worn stats and discard unfinished results',()=>{
 for(const scene of ['village','camp']){
  const {c,dialog,click,run}=setup(true);
  run(gear('market'));c.scene=scene;
  const model=c.LeafEquipment.create({player:c.p,slot:0});
  const old=model.receive('straw_hat');
  run('Math.random=()=>0');c.ACTIONS.talk();
  dialog.querySelector('.lm-buy').onclick();dialog.querySelector('.lm-confirm').onclick();
  const row=c.p.gear.inventory[1],fee=scene==='camp'?6:4;
  assert.equal(row.options[0].attackPct,1);assert.equal(old.options.length,0);
  assert.equal(c.saved,JSON.stringify(c.p));click(dialog,'닫기');
  c.menuOpen='inventory';c.refreshInventory();
  bagCells(c.$('inventoryDetails'))[1].ondblclick();c.menuOpen=null;
  const stats=()=>run('StoryLedger.bonus(p,0)');
  assert.equal(stats().attackPct,1);
  run('Math.random=()=>.99');c.ACTIONS.talk();
  click(dialog,'옵션 재설정');assert(!dialog.querySelector('.lo-reset'));
  dialog.querySelectorAll('.lo-piece').find(x=>x.dataset.rank==='1').onclick();
  const before=c.p.coins,draw=dialog.querySelector('.lo-draw');
  draw.onclick();draw.onclick();assert.equal(c.p.coins,before-fee);
  assert.equal(JSON.parse(c.saved).gear.inventory[1].options[0].attackPct,1);
  assert.equal(JSON.parse(c.saved).coins,before-fee);
  click(dialog,'새 옵션 적용');assert.equal(stats().attackPct,0);assert.equal(stats().walkPct,3);
  assert.equal(c.p.coins,before-fee);assert.equal(c.saved,JSON.stringify(c.p));
  dialog.querySelector('.lo-draw').onclick();const stale=dialog.querySelector('.lo-take');
  click(dialog,'닫기');stale.onclick();assert.equal(c.p.coins,before-fee*2);
  c.p=JSON.parse(c.saved);run('StoryLedger.restore(p)');
  assert.equal(stats().walkPct,3);assert.equal(c.p.gear.inventory[0].options.length,0);
 }
});
test('live bag describes options without a filter, and each protected sale needs two fresh confirmations',()=>{
 for(const scene of ['village','camp']){
  const {c,dialog,click,bag,body}=setup(true);bagStorage(c);
  const m=c.LeafEquipment.create({player:c.p,slot:0});
  const r=m.receive('iron_dagger');r.options=[{attackPct:2}];m.receive('straw_hat');
  c.menuOpen='inventory';c.refreshInventory();assert(!bag.all().some(b=>b.tag==='button'&&b.textContent==='옵션'));
  assert.equal(bagCells(bag).length,2);const first=bagCells(bag)[0];
  assert.match(first['aria-label'],/희귀 옵션 공격력 \+2%/);assert.equal(first.dataset.rank,'2');
  assert.match(bag.querySelector('.lo-selected').textContent,/자동 판매 보호/);
  first.onmouseenter();assert.match(popup(body).querySelector('.lo-detail').textContent,/희귀 옵션 포함 · 공격력 \+2%/);
  assert.doesNotMatch(popup(body).querySelector('.ll-tip-meta').textContent,/희귀 옵션/);
  c.menuOpen=null;c.scene=scene;c.ACTIONS.talk();
  dialog.querySelectorAll('.ll-cell').find(cell=>cell.title==='무쇠 단검').onclick();
  const sell=dialog.all().find(n=>n.dataset.option==='희귀 · 보호');
  assert(sell);const prompts=[],before=JSON.stringify(c.p);
  c.confirm=text=>{prompts.push(text);return false};sell.onclick();
  assert.match(prompts[0],/이번에만/);assert.equal(prompts.length,1);
  c.confirm=text=>{prompts.push(text);return prompts.length===2};sell.onclick();
  assert.match(prompts[2],/판매할까요/);assert.equal(JSON.stringify(c.p),before);
  assert(!c.LeafOptions.maySell(r));assert.equal(c.saved,undefined);
  let approvals=0;c.confirm=()=>{approvals++;return true};sell.onclick();sell.onclick();
  assert.equal(approvals,2);assert.equal(c.p.gear.inventory.length,1);assert(!c.LeafOptions.maySell(r));
  assert.equal(JSON.stringify(c.p),c.saved);
 }
});
test('explicit ledger opt-in rolls a purchase and debits only on draw, preserving the old option on close',()=>{
 const {c,run,dialog,click}=setup();run(gear('host'));
 const model=c.LeafEquipment.create({player:c.p,slot:0}),link=c.createStoryEquipmentLink(model),changes=[];
 let host;
 const ui={bind:h=>{host=h;return c.LeafGearUI.bind(h)}};
 c.attachLeafGearHost({ui,model,link,optionPolicy:c.LeafOptions,quote:({kind})=>kind==='buy'?12:6,
  changed:e=>changes.push([e.kind,e.phase,c.p.coins,model.bag()[0].options[0]]),manualEquip(){}});
 run('Math.random=()=>.99');c.ACTIONS.talk();click(dialog,'구매');
 const item=model.bag()[0];assert.equal(item.options[0].walkPct,3);
 assert.equal(changes[0][3].walkPct,3);assert.equal(c.p.coins,111);
 assert(!host.perform('sell',{shop:'duncan',uid:item.uid,quoted:6}));
 run('Math.random=()=>0');click(dialog,'옵션 재설정');assert(!dialog.querySelector('.lo-reset'));
 const draw=dialog.querySelector('.lo-draw');c.confirm=()=>false;draw.onclick();assert.equal(c.p.coins,111);
 c.confirm=()=>true;draw.onclick();draw.onclick();assert.equal(c.p.coins,107);
 assert.equal(item.options[0].walkPct,3);click(dialog,'새 옵션 적용');
 assert.equal(item.options[0].attackPct,1);assert.equal(c.p.coins,107);
 assert.deepEqual(changes.map(e=>e.slice(0,3)),[['buy',undefined,111],['options','draw',107],['options','replace',107]]);
 run('Math.random=()=>.99');dialog.querySelector('.lo-draw').onclick();const stale=dialog.querySelector('.lo-take');
 click(dialog,'닫기');stale.onclick();assert.equal(item.options[0].attackPct,1);
 assert.equal(c.p.coins,103);assert.equal(changes.length,4);
});

test('Duncan accepts only one training pair, stages sales and forgets receipts on close',()=>{
 const {c,dialog,run,click}=setup(true);
 run(gear('market'));run(gear('buyback'));
 const lines=[];
 c.LeafWindows={show:node=>node.showModal(),refresh(){}};
 c.StoryDialogue.open=(q,mode,finish)=>{lines.push([q.id,mode]);finish()};
 c.p.story={id:'veronTrade',status:'active',count:0};
 c.Story.marker=()=>c.p.x;
 run('StoryLedger.prepareSale(p,0)');
 const pair=c.p.gear.inventory.slice();
 assert.equal(pair.length,1);assert.equal(pair[0].itemId,'farm_pants');
 c.ACTIONS.talk();assert(dialog.open);
 const step=()=>c.LeafGearUI.tradeGuide();
 assert.equal(step().node.textContent,'판매');click(dialog,'판매');
 assert(step().destination.matches('.lm-cart'));
 const add=()=>{
  const cell=dialog.querySelector('.lm-grid').querySelectorAll('button').find(n=>!n.matches('.lm-queued'));
  const e={isPrimary:true,pointerId:1,button:0,clientX:500,clientY:200};
  c.document.elementFromPoint=()=>dialog.querySelector('.lm-cart');
  cell.listenpointerdown(e);e.clientX=20;cell.listenpointermove(e);cell.listenpointerup(e);
 };
 assert.match(step().node['aria-label'],/농부의 작업 바지/);
 assert.doesNotMatch(step().label,/남은/);
 add();assert.equal(dialog.querySelectorAll('.lm-staged').length,1);
 assert(step().node.matches('.lm-checkout'));
 assert.equal(c.p.coins,123);assert.equal(c.p.story.count,0);
 dialog.querySelector('.lm-staged').onclick();assert(step().destination);assert.equal(dialog.querySelector('.lm-proceeds').querySelector('strong').textContent,'0 코인');
 add();assert.equal(dialog.querySelector('.lm-proceeds').querySelector('strong').textContent,'4 코인');
 const sell=dialog.querySelector('.lm-checkout');sell.onclick();sell.onclick();
 assert.equal(c.p.coins,127);assert.equal(c.p.story.count,1);assert.equal(c.p.gear.inventory.length,0);
 assert.deepEqual(lines,[['duncanHat','field']]);
 assert.equal(step().node.textContent,'구매');click(dialog,'구매');
 assert(step().node.matches('.lm-buy.ll-objective'));
 assert(!JSON.parse(c.saved).buyback);
 click(dialog,'재구매');
 const list=dialog.querySelector('.leaf-buyback');
 assert.equal(list.querySelectorAll('button').length,1);
 const b=list.querySelector('button');assert.equal(b.querySelector('b').textContent,'5 코인');
 b.onclick({detail:1});b.onclick({detail:1});
 assert.equal(c.p.coins,122);assert.equal(c.p.gear.inventory.length,1);
 assert.deepEqual(JSON.stringify(c.p.gear.inventory[0]),JSON.stringify(pair[0]));
 click(dialog,'닫기');c.Story.marker=()=>null;c.ACTIONS.talk();click(dialog,'재구매');
 assert.equal(dialog.querySelector('.leaf-buyback').querySelectorAll('button').length,0);
});

test('Duncan requires a confirmed purchase after sale and equipping that exact hat',()=>{
 const {c,dialog,run,click,bag}=setup(true);
 run(gear('market'));
 c.p.story={id:'veronTrade',status:'active',saleIds:[],singleSale:true,count:1};
 c.p.coins=6;c.Story.marker=()=>c.p.x;
 const old=run("StoryLedger.session(p,0).model.receive('straw_hat')");
 c.ACTIONS.talk();
 const hat=()=>dialog.querySelector('.lm-buy.ll-objective');
 const step=()=>c.LeafGearUI.tradeGuide();
 assert.equal(step().node,hat());
 c.LeafTutorialHand=id=>({overlay:new Node('div'),hand:new Node('svg')});
 hat().onclick();assert(!step());assert(dialog.querySelector('.lt-confirm'));
 click(dialog,'취소');assert.equal(step().node,hat());
 assert.equal(c.p.story.count,1);assert.equal(c.p.coins,6);
 hat().onclick();click(dialog,'구매하기');
 const a=c.p.story;
 assert.equal(step().node.textContent,'닫기');assert.equal(c.p.coins,1);assert.equal(a.count,2);assert.notEqual(a.hatUid,old.uid);
 assert.equal(JSON.parse(c.saved).story.hatUid,a.hatUid);
 assert(c.p.gear.collection.includes('straw_hat'));
 assert(c.LeafBag.protectedItem(c.p,0,c.p.gear.inventory.find(r=>r.uid===a.hatUid)));
 click(dialog,'닫기');
 assert.equal(step().node,c.$('openInventory'));
 c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();
 assert.equal(step().node.textContent,'장비');
 c.inventoryTab='장비';c.refreshInventory();
 assert.equal(step().node,bag.querySelector('.ll-objective'));
 bagCells(bag).find(n=>!n.matches('.ll-objective')).ondblclick();
 assert.equal(c.p.gear.equipped.hat,old.uid);assert.equal(a.count,2);
 bag.querySelector('.ll-objective').ondblclick();
 assert.equal(c.p.gear.equipped.hat,a.hatUid);assert(!step());
 assert.equal(JSON.parse(c.saved).story.count,3);
});

test('all NPCs open stock and bag together, with icon, name, price and three trade tabs',()=>{
 for(const target of ['duncan','camp']){
  const {c,dialog,run,click}=setup(true);
  run(gear('market'));run('Math.random=()=>0');
  c.Story.shopAt=()=>({target,scene:target==='camp'?'camp':'village',name:target});
  const price=target==='camp'?48:12;
  c.p.coins=price;c.ACTIONS.talk();
  const market=dialog.querySelector('.lm-market'),[counter,bag]=market.children;
  assert(counter.matches('.lm-counter')&&bag.matches('.lm-inventory'));
  assert(!market.querySelector('.lm-tabs'));assert.equal(bag.querySelector('select'),bag.querySelector('.lb-sort'));assert.ok(bag.querySelector('.lb-sort'));
  assert.deepEqual(bag.querySelectorAll('.lb-tab').map(n=>n.textContent),['전체','★ 즐겨찾기','잠금']);
  const stock=counter.querySelector('.lm-stock'),grid=bag.querySelector('.lm-grid');
  assert.equal(stock.children.length,7);assert(grid);
  assert(counter.children.at(-1).matches('.lm-stock'));assert.deepEqual(counter.querySelectorAll('.lm-tab').map(n=>n.textContent),['구매','판매','재구매']);
  const items=target==='camp'?c.PrologueParts.campSlots:c.PrologueParts.slots;
  for(const [i,row] of stock.children.entries()){
   assert.equal(row.children.length,3);
   assert(row.children[0].matches('.ll-icon'));
   assert(row.children[1].matches('.lm-name'));
   assert.equal(row.children[1].querySelector('.lm-name-text').textContent,items[i].name);
   assert(row.children[2].matches('.lm-price'));
   assert.equal(row['aria-label'],items[i].name+' · '+row.children[2].textContent);
  }
  assert.equal(stock.querySelector('.lm-price').dataset.short,'false');
  stock.scrollTop=87;
  stock.children[0].onclick();assert.equal(c.p.coins,price);dialog.querySelector('.lm-confirm').onclick();
  assert.equal(c.p.coins,0);
  assert.equal(dialog.querySelector('.lm-stock').scrollTop,87);
  assert(dialog.querySelectorAll('.lm-price').every(n=>n.dataset.short==='true'));
  assert.equal(dialog.querySelector('.lm-grid').querySelectorAll('button').length,1);
  assert.equal(dialog.querySelector('.lm-wallet').textContent,'보유 0 코인');
  click(dialog,'기타');assert.equal(dialog.querySelectorAll('.lm-buy').length,7);
  click(dialog,'장비');assert(dialog.querySelector('.lm-grid').querySelector('button'));
  click(dialog,'닫기');
 }
});

test('long stock names move only by their overflow, pause at both ends and reset on resize or reentry',()=>{
 const {c,run,body}=setup();
 let resize,intersect,animation,stopped=0,disconnected=0;
 c.ResizeObserver=class{constructor(fn){resize=fn}observe(){}disconnect(){disconnected++}};
 c.IntersectionObserver=class{constructor(fn){intersect=fn}observe(){}disconnect(){disconnected++}};
 const create=c.document.createElement;
 c.document.createElement=tag=>{
  const n=create(tag);
  n.animate=(frames,settings)=>{animation={frames,settings};return {cancel(){stopped++}}};
  return n;
 };
 run(gear('market'));
 const clip=c.LeafMarket.itemName('바람결 마을 귀환 주문서'),text=clip.children[0];
 body.append(clip);
 const size=(target,width)=>({target,contentRect:{width}});
 resize([size(clip,180),size(text,180)]);
 intersect([{isIntersecting:true}]);assert(!animation);
 resize([size(clip,100)]);
 const {frames,settings}=animation;
 assert.equal(settings.iterations,Infinity);
 assert.equal(frames[0].transform,frames[1].transform);
 assert.equal(frames[1].transform,'translateX(0)');
 assert.equal(frames[2].transform,'translateX(-80px)');
 assert.equal(frames[2].transform,frames[3].transform);
 assert.equal(Math.round(frames[1].offset*settings.duration),1500);
 assert.equal(Math.round((1-frames[2].offset)*settings.duration),1000);
 intersect([{isIntersecting:false}]);assert.equal(stopped,1);
 animation=null;resize([size(text,204)]);assert(!animation);
 intersect([{isIntersecting:true}]);assert.equal(animation.frames[2].transform,'translateX(-104px)');
 animation=null;resize([size(clip,230)]);assert(!animation);
 clip.remove();resize([size(clip,0)]);assert.equal(disconnected,2);
});

test('floating shop hover tracks the pointer across wide rows without inheriting dialog offsets',()=>{
 const {c,dialog,run,body,click}=setup(true);
 run(gear('market'));
 c.Story.shopAt=()=>({target:'duncan',scene:'village',name:'던컨'});
 c.ACTIONS.talk();
 dialog.dataset.leafFloat='ll-shop';dialog.style.translate='140px 80px';dialog.style.zoom='1.2';
 const [row,next]=dialog.querySelector('.lm-stock').children;
 row.rect={left:160,top:120,right:510,bottom:180};
 row.onmouseenter({clientX:185,clientY:144});
 const tip=popup(body);
 assert.equal(tip.parentNode,body);assert.equal(tip.style.left,'195px');assert.equal(tip.style.top,'144px');
 const content=tip.children[0];
 row.onpointermove({pointerType:'mouse',clientX:425,clientY:170});
 assert.equal(tip.children[0],content);assert.equal(tip.style.left,'435px');assert.equal(tip.style.top,'170px');
 row.onmouseleave();assert.ok(!popup(body));
 next.onmouseenter({clientX:1270,clientY:710});
 assert.equal(parseInt(tip.style.left)+tip.offsetWidth,1260);
 assert.equal(parseInt(tip.style.top)+tip.offsetHeight,712);
 next.onmouseleave();
 row.onfocus();assert.equal(tip.style.left,'520px');
 click(dialog,'닫기');assert.ok(!popup(body));
});

test('shop check follows the worn UID among identical weapons and clears on unequip',()=>{
 const {c,run,dialog,click}=setup(true);
 run(gear('market'));
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 m.receive('iron_dagger');const second=m.receive('iron_dagger');
 assert(m.equip(second.uid));
 c.ACTIONS.talk();
 const cells=()=>dialog.querySelector('.lm-grid').querySelectorAll('button');
 assert.deepEqual(cells().map(b=>b.dataset.worn),['false','true']);
 assert.match(cells()[1]['aria-label'],/착용 중/);
 assert(!dialog.querySelector('.lm-worn'));
 assert(!dialog.querySelector('.lm-buy').dataset.worn);
 click(dialog,'닫기');
 c.menuOpen='inventory';c.refreshInventory();bagCells(c.$('inventoryDetails'))[1].ondblclick();
 c.menuOpen=null;c.ACTIONS.talk();
 assert.deepEqual(cells().map(b=>b.dataset.worn),['false','false']);
 assert(!cells().some(b=>b['aria-label'].includes('착용 중')));
});

test('stack sales use the requested controls, validate input, cancel and settle only once',()=>{
 for(const potion of [false,true]){
  const {c,dialog,run,click}=setup(true);run(gear('market'));
  c.p.potions=6;c.p.loot={gem:6};c.LOOT_ITEMS={gem:{name:'보석',price:8}};
  const unit=potion?1:8,amount=()=>potion?c.p.potions:c.p.loot.gem;
  let saves=0;c.save=()=>{saves++;c.saved=JSON.stringify(c.p)};
  c.ACTIONS.talk();click(dialog,'판매');click(dialog,potion?'소비':'기타');
  function drop(){
   const cells=dialog.querySelectorAll('.lm-misc');assert.equal(cells.length,1);
   const event={isPrimary:true,pointerId:1,button:0,clientX:520,clientY:200};
   c.document.elementFromPoint=()=>dialog.querySelector('.lm-cart');
   cells[0].listenpointerdown(event);event.clientX=82;
   cells[0].listenpointermove(event);cells[0].listenpointerup(event);
   return dialog.querySelector('.lm-quantity');
  }
  let q=drop();assert(q.open);
  assert.deepEqual(q.querySelector('.lm-stepper').children.map(n=>n.tag==='input'?'input':n.textContent),['최저','−1','input','+1','최대']);
  const input=q.querySelector('input');
  assert.equal(input.value,'1');click(q,'최대');assert.equal(input.value,'6');
  click(q,'−1');assert.equal(input.value,'5');click(q,'최저');click(q,'+1');assert.equal(input.value,'2');
  for(const v of ['0','-1','','1.5','7','1e2']){
   input.value=v;input.oninput();const button=q.querySelector('.lm-confirm');
   assert(button.disabled);button.onclick();assert.equal(amount(),6);
  }
  click(q,'취소');assert(dialog.open);assert.equal(saves,0);
  q=drop();q.oncancel({preventDefault(){}});assert(dialog.open);assert.equal(saves,0);
  q=drop();const typed=q.querySelector('input');typed.value='5';typed.oninput();
  assert(q.querySelector('.lm-total').textContent.includes(5*unit+' 코인'));
  const sell=q.querySelector('.lm-confirm');sell.onclick();sell.onclick();
  assert.equal(amount(),6);dialog.querySelector('.lm-checkout').onclick();assert.equal(amount(),1);assert.equal(saves,1);assert.equal(c.p.coins,123+5*unit);
  assert(!drop());dialog.querySelector('.lm-checkout').onclick();assert.equal(saves,2);assert.equal(c.p.coins,123+6*unit);
  assert.equal(amount(),potion?0:undefined);assert.equal(c.saved,JSON.stringify(c.p));
  assert.equal(potion?c.p.loot.gem:c.p.potions,6);
 }
});
test('maximum stack sale rechecks the quote and available count',()=>{
 const {c,dialog,run,click}=setup(true);run(gear('market'));
 c.LOOT_ITEMS={gem:{name:'보석',price:3}};c.p.loot={gem:7};
 c.ACTIONS.talk();click(dialog,'판매');click(dialog,'기타');
 for(const change of ['price','count','none']){
  const cell=dialog.querySelector('.lm-misc');
  const e={isPrimary:true,pointerId:2,button:0,clientX:500,clientY:400};
  c.document.elementFromPoint=()=>dialog.querySelector('.lm-cart');
  cell.listenpointerdown(e);e.clientX=70;cell.listenpointermove(e);cell.listenpointerup(e);
  const q=dialog.querySelector('.lm-quantity');click(q,'최대');
  if(change==='price')c.LOOT_ITEMS.gem.price=4;
  if(change==='count')c.p.loot.gem=5;
  click(q,'담기');if(change==='none')dialog.querySelector('.lm-checkout').onclick();
  if(change!=='none'){assert.equal(c.p.coins,123);assert.equal(c.saved,undefined)}
 }
 assert.equal(c.p.coins,143);assert(!Object.hasOwn(c.p.loot,'gem'));
});

test('Leon checks the actual inventory double click, not a preview, duplicate dagger or stale tile',()=>{
 const {c,run,bag}=setup(true);
 Object.assign(c,{MAPS:[],WORLD:2400,GROUND:574,ElinaHome:{},ElinaYard:{id:'homeYard',scene:['homeYard','앞뜰',0,2172]},
  mobs:[],msg:text=>c.hint=text,StoryRewards:{show(){}},xpToNextLevel:()=>200,gainXP(){}});
 const s=run(read('story.js')+'\nStory');
 s.register(c.MAPS);c.p.map=s.ids.training;
 c.p.story={id:'gear',status:'ready',count:0,place:'training',items:[],history:{}};
 const old=c.LeafEquipment.create({player:c.p,slot:0}).receive('iron_dagger');s.arrive();s.accept(true);
 assert.equal(s.lesson()[0],'inventory');
 const [weak,strong]=c.p.story.blades;
 assert.notEqual(weak,old.uid);assert.equal(c.p.gear.inventory.length,3);
 c.menuOpen='inventory';c.refreshInventory();
 const tiles=()=>bag.querySelectorAll('.ll-cell'),stale=tiles()[1];
 assert.equal(bag.querySelectorAll('.ll-objective').length,2);
 assert.match(tiles()[0]['aria-label'],/무쇠 단검/);assert.match(tiles()[1]['aria-label'],/강철 사냥칼/);
 tiles()[0].ondblclick();assert.equal(c.p.gear.equipped.blade,weak);assert.equal(c.p.story.count,0);
 c.p=JSON.parse(c.saved);s.restore();s.arrive();c.refreshInventory();
 assert.equal(c.p.gear.inventory.length,3);assert.equal(c.p.story.count,0);
 stale.ondblclick();assert.equal(c.p.story.count,0);
 tiles()[1].onclick({detail:1});assert.equal(c.p.story.count,0);
 tiles()[1].ondblclick();assert.equal(c.p.gear.equipped.blade,strong);
 assert.equal(c.p.story.count,1);assert.equal(JSON.parse(c.saved).story.count,1);
 assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),6);
});

test('combined equipment panel retains +1 and bulk investment and updates remaining points',()=>{
 const {c,run,details}=setup(true);
 c.p.job='warrior';c.p.level=11;c.menuOpen='character';c.characterTab='Stats';
 run('initializeStats()');c.refreshCharacter();
 const points=()=>details.querySelector('.ll-stat-title span').textContent;
 assert.equal(c.characterTab,'Equipment');assert.equal(points(),'남은 포인트 3');
 assert(!details.querySelector('.stat-board-header h3'));
 details.querySelector('.primary-stat button').onclick();
 assert.equal(points(),'남은 포인트 2');
 details.querySelector('.stat-board-header button').onclick();
 assert.equal(points(),'남은 포인트 0');assert.equal(JSON.parse(c.saved).stats.strength,3);
});

test('combined panel displays independent critical chance and bonus damage percentages',()=>{
 const {c,details}=setup(true);
 c.menuOpen='character';
 function values(){
  c.refreshCharacter();
  return Object.fromEntries(details.querySelectorAll('.ll-value').map(n=>[n.querySelector('dt').textContent,n.querySelector('dd').textContent]));
 }
 assert.equal(values()['치명타 확률'],'0%');assert.equal(values()['치명타 데미지'],'0%');
 c.p.critChancePct=12.5;c.p.critDamagePct=50;
 assert.equal(values()['치명타 확률'],'12.5%');assert.equal(values()['치명타 데미지'],'50%');
});

test('a real shop crit roll appears in the bag, comparison, character stats, and after reload',()=>{
 const {c,dialog,click,run,body,bag,details}=setup(true);
 run(gear('market'));c.scene='village';run('Math.random=()=>.35');
 c.ACTIONS.talk();dialog.querySelector('.lm-buy').onclick();dialog.querySelector('.lm-confirm').onclick();click(dialog,'닫기');
 assert.equal(c.p.gear.inventory[0].options[0].critChancePct,5);
 c.menuOpen='inventory';c.refreshInventory();
 const cell=bagCells(bag)[0];cell.onmouseenter();
 const up=popup(body).querySelectorAll('.ll-up').map(n=>n.textContent);
 assert.deepEqual(up,['공격력 +4','치명타 확률 +5%p','치명타 데미지 +20%p']);
 cell.onmouseleave();cell.ondblclick();
 c.p=JSON.parse(c.saved);run('StoryLedger.restore(p)');
 c.menuOpen='character';c.refreshCharacter();
 const values=Object.fromEntries(details.querySelectorAll('.ll-value').map(n=>[n.querySelector('dt').textContent,n.querySelector('dd').textContent]));
 assert.equal(values['치명타 확률'],'5%');assert.equal(values['치명타 데미지'],'20%');
});

test('a held item ignores its trailing click and a deliberate next tap dismisses the card',()=>{
 const {c,dialog,run}=setup(true);run(gear('market'));
 const m=c.LeafEquipment.create({player:c.p,slot:0});m.receive('iron_dagger');
 c.ACTIONS.talk();
 const cell=dialog.querySelector('.lm-grid').querySelector('button');
 hold(c,cell);
 const cover=dialog.querySelector('.ll-tip-shield'),sell=popup(dialog).querySelector('.lm-sell');
 const event={detail:1,preventDefault(){},stopPropagation(){}};
 cover.onclick(event);sell.onclick(event);
 assert(popup(dialog));assert.equal(c.p.coins,123);
 cover.onpointerdown();cover.onclick(event);
 assert(!popup(dialog));assert.equal(c.p.gear.inventory.length,1);
});

test('shop touch scroll, held drag and worn gear cannot settle a sale, confirmed tap settles once',()=>{
 const {c,dialog,run}=setup(true);run(gear('market'));
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const item=m.receive('iron_dagger');m.equip(item.uid);m.receive('iron_dagger');
 c.ACTIONS.talk();
 const [worn,other]=dialog.querySelector('.lm-grid').querySelectorAll('button');
 hold(c,worn);assert(popup(dialog).querySelector('.lm-sell').disabled);release(dialog);
 c.document.elementFromPoint=()=>dialog.querySelector('.lm-cart');
 const e={...touch(),isPrimary:true};
 other.listenpointerdown(e);
 other.listenpointermove({...e,clientY:90});other.listenpointerup(e);
 assert.equal(c.p.coins,123);
 other.listenpointerdown(e);hold(c,other);
 other.listenpointermove({...e,clientX:2});other.listenpointerup(e);
 assert.equal(c.p.coins,123);assert(popup(dialog));
 popup(dialog).querySelector('.lm-sell').onclick();dialog.querySelector('.lm-staged').onclick();
 assert.equal(c.p.coins,123);hold(c,dialog.querySelector('.lm-grid').querySelectorAll('button')[1]);
 const sell=popup(dialog).querySelector('.lm-sell');sell.onclick();sell.onclick();
 const ok=dialog.querySelector('.lm-checkout');ok.onclick();ok.onclick();
 assert.equal(c.p.coins,129);assert.equal(c.p.gear.inventory.length,1);
 assert.equal(JSON.parse(c.saved).gear.equipped.blade,item.uid);
});

test('live NPC prices match all 14 item descriptions and exclude hunt gear',()=>{
 for(const [target,prices] of [['duncan',[12,5,8,8,6,6,9]],['camp',[48,10,16,16,24,24,18]]]){
  const {c,dialog,run}=setup(true);run(gear('market'));
  c.Story.shopAt=()=>({target,scene:target==='camp'?'camp':'village',name:target});
  c.ACTIONS.talk();
  const stock=dialog.querySelectorAll('.lm-buy');
  assert.equal(stock.length,7);
  for(const [i,cell] of stock.entries()){
   assert.equal(cell.querySelector('.lm-price').textContent,prices[i]+' 코인');
   cell.onmouseenter();
   assert(popup(dialog).querySelector('.ll-tip-source').textContent.includes(' · '+prices[i]+' 코인'));
   cell.onmouseleave();
  }
 }
});

test('Windhaven counters require host approval and keep their stock and forge separate',()=>{
 for(const target of ['windhaven_weapon','windhaven_armor','windhaven_smith']){
  const {c,run,dialog,click}=setup();
  run(gear('market'));c.LeafEquipment.create({player:c.p,slot:0,trial:false});
  const quotes=[];let approved=false,forging=false,closed=0;
  c.Story.shopAt=()=>({scene:'windhaven',target,name:target});
  c.LeafGearUI.bind({player:c.p,slot:0,open:s=>approved&&s.target===target,
   price(kind,shop,id){assert.equal(shop,target);quotes.push(id);return c.LeafEquipment.itemIds.includes(id)?1:0},
   perform(){assert.fail('unexpected trade')},close(){closed++},
   forge(root,valid){assert(valid());forging=true;return {close(){forging=false}}}});
  assert.equal(c.LeafGearUI.openShop(),false);
  approved=true;assert(c.LeafGearUI.openShop());
  assert.equal(forging,target==='windhaven_smith');
  assert.equal(dialog.querySelectorAll('.lm-buy').length,forging?0:target==='windhaven_weapon'?2:12);
  const ids=c.LeafEquipment.allIds;
  assert(offersMatch());
  const catalog=[...c.PrologueParts.slots,...c.PrologueParts.campSlots];
  for(const [i,row] of dialog.querySelectorAll('.lm-buy').entries())
   assert.equal(row.querySelector('.lm-name-text').textContent,catalog[ids.indexOf(quotes[i])].name);
  function offersMatch(){return forging?!quotes.length:quotes.every(id=>(ids.indexOf(id)%7===0)===(target==='windhaven_weapon'))}
  click(dialog,'닫기');assert(!forging);assert.equal(closed,1);
 }
});

test('forge preview respects caps, alternate equipment, saved options and the open ticket',()=>{
 const {c,dialog,click,run}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const a=m.receive('traveler_boots'),b=m.receive('iron_dagger');
 a.options=[{walkPct:9}];b.options=[{attackFlat:2}];m.equip(a.uid);
 const original=JSON.stringify(c.p);
 c.ACTIONS.talk();click(dialog,'장비 강화');
 assert.equal(dialog.querySelector('.lf-range').textContent,'+10% → +10%');
 assert.match(dialog.querySelector('.lf-gain').textContent,/상한/);
 assert.match(dialog.querySelector('.lf-after').textContent,/117/);
 let warning='';c.confirm=s=>{warning=s;return false};click(dialog,'+1 강화하기');
 assert.match(warning,/상한/);
 dialog.querySelectorAll('.lf-piece')[1].onclick();
 assert.match(dialog.querySelector('.lf-scope').textContent,/가정/);
 assert.equal(dialog.querySelector('.lf-range').textContent,'+6 → +7');
 assert.equal(JSON.stringify(c.p),original);
 c.confirm=()=>true;click(dialog,'+1 강화하기');c.finishHit();
 assert.equal(c.p.coins,119);assert.equal(run('StoryLedger.inspect(p,0).attackFlat'),0);
 assert.equal(dialog.querySelector('.lf-range').textContent,'+7 → +8');
});
test('ordinary monster materials stack in 기타 and sell without touching chapter items',()=>{
 const {c,run,bag,dialog,click}=setup(true);
 c.Image=class extends Node{constructor(){super('img')}};
 run(gear('market'));run(gear('materials'));
 c.p.story.materials={azure_cluster:2};c.p.story.items=['검은 잎'];
 c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();
 assert.match(bag.querySelector('.ll-cell').title,/푸른 수정송이 · 2개/);
 c.closeMenu();c.ACTIONS.talk();click(dialog,'판매');click(dialog,'기타');
 const cell=dialog.querySelector('.lm-misc'),evt={isPrimary:true,pointerId:1,button:0,clientX:100,clientY:100};
 const before=c.p.coins;
 c.document.elementFromPoint=()=>dialog.querySelector('.lm-cart');
 cell.listenpointerdown(evt);evt.clientX=570;cell.listenpointermove(evt);cell.listenpointerup(evt);
 click(dialog.querySelector('.lm-quantity'),'담기');dialog.querySelector('.lm-checkout').onclick();
 assert.equal(c.p.coins,before+3);assert.equal(JSON.parse(c.saved).story.materials.azure_cluster,1);
 assert.equal(c.p.story.items[0],'검은 잎');
});

test('collection UI suppresses acquisition odds and claims a reward only once',async()=>{
 const {c,run,bag,click}=setup(true);
 c.Image=class{decode(){return Promise.resolve()}};
 for(const name of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','job-board'])run(gear(name));
 const armor=c.LeafSharedArmor;
 c.LeafJobBoard={...c.LeafJobBoard,armorAPI:async()=>({...armor,prepare:async()=>{}}),artIcon:()=>new Node('canvas')};
 c.LeafRoads={catalog:()=>[{kind:'field',part:0,job:'warrior',mapId:'field',mapName:'바람고개',monsters:[{id:'boar',name:'바위멧돼지'}]}]};
 c.p.job='warrior';c.p.level=30;
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 for(const item of armor.items.slice(18,27))m.receive(item.id);
 const hat=m.receive(armor.items[0].id);
 c.p.gear.firstEquipped={hat:hat.uid};
 c.menuOpen='inventory';c.inventoryTab='도감';c.refreshInventory();
 click(bag,'1차 직업 장비 125종');await new Promise(resolve=>setImmediate(resolve));
 const marked=bag.querySelectorAll('.lc-set-member').find(b=>b.dataset.worn==='true');
 assert.ok(marked?.textContent.includes('착용'));
 const source=bag.querySelector('.ll-detail-source').textContent;
 assert.match(source,/바람고개.*바위멧돼지/);assert.doesNotMatch(source,/%|Lv\./);
 assert.ok(!bag.querySelectorAll('.ll-fact-label').some(n=>/강화|옵션|드롭/.test(n.textContent)));
 click(bag,'보스 고유 16종');
 assert.equal(bag.querySelectorAll('.lc-trophy').length,16);
 assert.ok(bag.querySelectorAll('.lc-boss-source').every(x=>!x.textContent.includes('%')));
 click(bag,'수집 보상 (1)');
 const take=bag.querySelector('.lc-prize button');take.onclick();take.onclick();
 assert.equal(c.p.gear.forgeShards,2);
 assert.equal(bag.querySelector('.lc-prize button').textContent,'수령 완료');
});
test('expanded codex browses every design, preserves real milestones and never writes collection',async()=>{
 const {c,bag,click,footer}=setup(true);
 const board=require('./dist/gear/job-board.js'),weapons=require('./dist/gear/weapon-catalog.js');
 const scope={window:{},Image:class{decode(){return Promise.resolve()}}};
 vm.runInNewContext(gear('shared-armor'),scope);
 const armor=scope.window.LeafSharedArmor,prepared=[];
 c.LeafJobBoard={...board,armorAPI:async()=>({...armor,prepare:async job=>prepared.push(job)}),artIcon:()=>new Node('canvas')};
 c.LeafFirstWeapons=weapons;
 const model=c.LeafEquipment.create({player:c.p,slot:0});
 for(const id of c.LeafEquipment.allIds.slice(0,7))model.receive(id);
 const before=JSON.stringify(c.p);
 openCollection(c,click);
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 const list=()=>bag.querySelectorAll('.lc-design-cell');
 const select=(label,value)=>{const s=bag.querySelectorAll('.lc-design-select').find(x=>x['aria-label']===label);s.value=value;s.onchange()};
 click(bag,'1차 직업 장비 125종');await tick();
 assert.equal(list().length,24);assert.equal(prepared.length,0);
 assert.equal(bag.querySelector('.lc-count strong').textContent,'7 / 21종');
 assert.equal(bag.querySelector('.lc-attack').textContent,'도감 공격력 +1%');
 const names=new Set();
 for(let page=0;page<6;page++){
  for(const tile of list())names.add(tile.title);
  if(page<5){click(bag,'다음');await tick()}
 }
 assert.equal(names.size,125);
 for(const [label,n] of [['공용',51],['전사',18],['마법사',20],['궁수',18],['격투가',18]]){
  click(bag,label+' '+n);await tick();assert.equal(bag.querySelector('.lc-design-count').textContent,n+'종 · 수집 등록 대기');
 }
 click(bag,'전사 18');await tick();
 select('장착 부위','weapon');await tick();assert.equal(list().length,6);
 select('세트 및 분류','warrior/lion');await tick();assert.equal(list().length,3);
 list()[0].onclick();
 assert.equal(bag.querySelector('.ll-detail-tag').textContent,'수집 연동 대기');
 assert.match(bag.querySelectorAll('.ll-fact-value').map(x=>x.textContent).join(' '),/7부위 \/ 9종/);
 const setMember=bag.querySelectorAll('.lc-set-member').find(x=>x.textContent.includes('투구'));
 setMember.onclick();await tick();assert.equal(list().length,9);
 assert.match(bag.querySelector('.ll-detail-title').textContent,/투구/);
 const search=bag.querySelector('.lc-design-search');search.value='존재하지 않는 이름';search.oninput();await tick();assert.equal(list().length,0);
 click(bag,'수집 도감 21종');assert.equal(bag.querySelectorAll('.ll-cell').length,21);
 assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,undefined);
 click(footer,'장비창으로');
});
test('closing or changing slot before design decoding finishes cannot render stale catalogue',async()=>{
 const {c,bag,click,footer}=setup(true);
 const board=require('./dist/gear/job-board.js'),weapons=require('./dist/gear/weapon-catalog.js');
 const scope={window:{},Image:class{decode(){return Promise.resolve()}}};
 vm.runInNewContext(gear('shared-armor'),scope);let ready;
 c.LeafJobBoard={...board,armorAPI:()=>new Promise(resolve=>ready=resolve),artIcon:()=>new Node('canvas')};
 c.LeafFirstWeapons=weapons;
 openCollection(c,click);click(bag,'1차 직업 장비 125종');
 click(footer,'장비창으로');ready(scope.window.LeafSharedArmor);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(c.menuOpen,'character');assert.equal(bag.querySelectorAll('.lc-design-cell').length,0);assert.equal(c.p.gear,undefined);
});

test('real Windhaven NPC upgrades the selected owned UID, persists it and rejects a departing NPC',()=>{
 const {c,dialog,click,run,body}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 const knife=m.receive('iron_dagger'),hat=m.receive('straw_hat'),other=m.receive('iron_dagger');
 m.equip(knife.uid);
 const npc={scene:'windhaven',target:'windhaven_smith',name:'바람결 대장간'};
 let present=true;
 c.Story.shopAt=()=>present?npc:null;
 c.LeafGearUI.near();assert.match(body.querySelector('.ll-shop-prompt').textContent,/장비 강화/);
 c.ACTIONS.talk();
 assert.equal(dialog.querySelectorAll('.lf-piece').length,3);
 assert.match(dialog.querySelector('.lf-note').textContent,/바람결 마을 대장장이/);
 click(dialog,'강화 대상만');
 assert.equal(dialog.querySelectorAll('.lf-piece').length,2);
 assert.match(dialog.querySelector('.lf-target-count').textContent,/2 \/ 3/);
 const before=JSON.stringify(c.p);
 c.confirm=()=>{present=false;return true};
 click(dialog,'+1 강화하기');
 assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,undefined);
 c.LeafGearUI.near();assert.equal(dialog.open,false);
 assert.equal(c.LeafGearUI.openShop(),false);
 present=true;c.confirm=()=>true;c.ACTIONS.talk();
 click(dialog,'강화 대상만');dialog.querySelectorAll('.lf-piece')[1].onclick();
 click(dialog,'+1 강화하기');c.finishHit();
 assert.equal(dialog.querySelectorAll('.lf-history-row').length,1);
 assert.equal(dialog.querySelector('.lf-history-row').querySelector('small').textContent,'−4 코인');
 const rank=uid=>c.p.gear.inventory.find(row=>row.uid===uid).enhance??0;
 assert.equal(rank(other.uid),1);assert.equal(rank(knife.uid),0);assert.equal(rank(hat.uid),0);
 assert.equal(c.p.coins,119);assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),4);
 assert.equal(JSON.parse(c.saved).gear.inventory.find(row=>row.uid===other.uid).enhance,1);
 click(dialog,'닫기');
 c.ACTIONS.talk();click(dialog,'+1 강화하기');c.finishHit();
 assert.equal(rank(knife.uid),1);assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),5);
 assert.equal(c.p.coins,115);
 click(dialog,'닫기');
 c.p=JSON.parse(c.saved);run('StoryLedger.restore(p)');
 assert.equal(run('StoryLedger.bonus(p,0).attackFlat'),5);
});

test('Windhaven blacksmith offers randomized option reroll, records one fee, and preserves choice on NPC departure',()=>{
 const {c,dialog,click,run}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0}),gear=m.receive('iron_dagger');
 m.equip(gear.uid);
 const npc={scene:'windhaven',target:'windhaven_smith',name:'바람결 대장간'};
 let nearby=true;c.Story.shopAt=()=>nearby?npc:null;
 run('let optionType=.99,optionRank=.99,optionRoll=0;Math.random=()=>optionRoll++%2===0?optionType:optionRank');
 c.ACTIONS.talk();assert(dialog.querySelector('.lf-run'));
 click(dialog,'옵션 재설정');
 assert.equal(dialog.querySelectorAll('.lo-outcome').length,9);
 assert.deepEqual(dialog.querySelectorAll('.lo-outcome strong').map(n=>n.textContent),
  ['21%','7.5%','1.5%','35%','12.5%','2.5%','14%','5%','1%']);
 const draw=()=>dialog.querySelector('.lo-draw').onclick();
 const row=()=>c.p.gear.inventory.find(r=>r.uid===gear.uid);
 draw();assert.equal(c.p.coins,119);assert.equal(row().options.length,0);
 assert.equal(dialog.querySelectorAll('.lo-history-row').length,1);assert.equal(dialog.querySelector('.lo-history-row').querySelector('small').textContent,'−4 코인');
 assert.match(dialog.querySelectorAll('.lo-face')[1].querySelector('strong').textContent,/보행 속도 \+3%/);
 click(dialog,'기존 유지');assert.equal(c.p.coins,119);assert.equal(row().options.length,0);
 run('optionType=.4;optionRank=.99;optionRoll=0');
 draw();assert.equal(c.p.coins,115);click(dialog,'새 옵션 적용');
 assert.equal(row().options[0].critChancePct,10);assert.equal(c.p.coins,115);
 assert.equal(JSON.parse(c.saved).gear.inventory.find(r=>r.uid===gear.uid).options[0].critChancePct,10);
 run('optionType=.1;optionRank=.1;optionRoll=0');
 draw();assert.equal(c.p.coins,111);
 const stale=dialog.querySelector('.lo-take');nearby=false;c.LeafGearUI.near();assert(!dialog.open);
 stale.onclick();assert.equal(row().options[0].critChancePct,10);assert.equal(c.p.coins,111);
 nearby=true;c.ACTIONS.talk();click(dialog,'옵션 재설정');
 c.confirm=()=>{nearby=false;return true};draw();assert.equal(c.p.coins,111);
 c.LeafGearUI.near();assert(!dialog.open);
});

test('equipment search and sort are view-only and keep favorites and locks attached to exact UIDs',()=>{
 const {c}=setup(true),items=[...c.PrologueParts.slots,...c.PrologueParts.campSlots,...c.PrologueParts.huntSlots];
 const bag=[
  {i:8,uid:'hat-b',level:0,option:{rank:1}},{i:0,uid:'blade-a',level:2,option:{rank:0}},
  {i:12,uid:'boots-c',level:1,option:{rank:3}},{i:1,uid:'hat-a',level:0,option:{rank:2}}
 ];
 const snapshot=JSON.stringify(bag),view=c.LeafBag.start(c.p,0);
 view.query='모자';view.sort='name';
 let rows=c.LeafBag.arrange(view,bag,null,items);
 assert.deepEqual(rows.map(r=>r.uid),['hat-a','hat-b']);
 view.query='';view.sort='part';rows=c.LeafBag.arrange(view,bag,null,items);
 assert.deepEqual(rows.map(r=>r.i%7),[0,1,1,5]);
 view.sort='level';assert.deepEqual(c.LeafBag.arrange(view,bag,null,items).map(r=>r.uid),['blade-a','boots-c','hat-a','hat-b']);
 view.sort='option';assert.deepEqual(c.LeafBag.arrange(view,bag,null,items).map(r=>r.uid),['boots-c','hat-a','hat-b','blade-a']);
 assert.equal(JSON.stringify(bag),snapshot);
});
test('first job inventory carries over badges, locks, sorting, level gates and milestone notices',()=>{
 const {c,run,bag,click}=setup(true);bagStorage(c);
 c.Image=class{decode(){return Promise.resolve()}};
 for(const name of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job'])run(gear(name));
 c.p.job='warrior';c.p.level=10;c.p.equipment={};c.currentArmor=()=>null;c.currentWeapons=()=>({});
 const lines=[];c.LeafHuntLog={push:t=>lines.push(t)};
 const m=c.LeafEquipment.create({player:c.p,slot:0});
 c.LeafFirstJob.tick(c.p,.016);
 const items=c.LeafSharedArmor.items;
 for(const item of items.slice(0,10))m.receive(item.id);
 c.LeafFirstJob.tick(c.p,.016);c.LeafFirstJob.tick(c.p,.016);
 assert.equal(lines.filter(s=>s.includes('수령 가능')).length,1);
 assert.ok(lines.some(s=>s.includes('세트 수집 완료')));
 c.menuOpen='inventory';c.inventoryTab='장비';c.refreshInventory();
 assert.equal(bag.querySelectorAll('.lb-new').length,10);
 assert.ok(bag.querySelector('.lb-level'));assert.ok(bag.querySelector('.lb-up'));
 const sort=bag.querySelector('.lb-sort');sort.value='auto';sort.onchange();
 assert.equal(bag.querySelector('.lb-sort').value,'auto');
 const cell=bagCells(bag)[0];cell.oncontextmenu({preventDefault(){},stopPropagation(){},clientX:11,clientY:12});
 click(bag,'판매 잠금');assert.ok(bag.querySelector('.lb-padlock'));
 assert.ok(m.bag().some(r=>c.LeafBag.protectedItem(c.p,0,r)));
 for(let i=10;i<45;i++)m.receive(items[0].id);
 c.LeafFirstJob.tick(c.p,.016);assert.ok(lines.some(s=>s.includes('5칸 남음')));
});
test('equipment tooltip placement inside all corners at seven viewport sizes',()=>{
 const {c,bag,body}=setup(true);
 const m=c.LeafEquipment.create({player:c.p,slot:0});m.receive('iron_dagger');
 c.menuOpen='inventory';c.refreshInventory();const cell=bagCells(bag)[0];
 for(const [w,h] of [[1920,1080],[1280,720],[1024,576],[800,450],[390,844],[360,640],[667,375]]){
  c.innerWidth=w;c.innerHeight=h;
  for(const left of [0,w-44])for(const top of [0,h-44]){
   cell.rect={left,top,right:left+44,bottom:top+44};cell.onmouseenter();
   const tip=popup(body),x=parseInt(tip.style.left),y=parseInt(tip.style.top);
   assert(x>=8&&x+tip.offsetWidth<=w-8&&y>=8&&y+tip.offsetHeight<=h-8);
   cell.onmouseleave();assert.ok(!popup(body));
  }
 }
});
test('workshop grade selection, review, cancel and commit keep enhanced copies and restore input',()=>{
 const {c,run,click,body}=setup(true);bagStorage(c);
 c.Image=class{decode(){return Promise.resolve()}};
 for(const name of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','first-workshop'])run(gear(name));
 Object.assign(c.p,{job:'warrior',level:30,x:330,y:574,map:0});
 c.GROUND=574;c.MAPS=[{journey:{job:'warrior',i:0}}];c.menuOpen=null;
 const m=run('StoryLedger.session(p,0).model');
 const keep=m.receive('shared_rabbit_hat');keep.enhance=1;
 m.receive(keep.itemId);m.receive(keep.itemId);
 c.LeafFirstWorkshop.open(330);
 const dialog=body.querySelector('.lfw');assert(dialog.open);click(dialog,'일괄 분해');
 click(dialog,'희귀 2개 선택');click(dialog,'분해 검토 · 강화석 +4');click(dialog,'취소');
 assert.equal(m.bag().length,3);
 click(dialog,'분해 검토 · 강화석 +4');click(dialog,'일괄 분해 확정');
 assert.equal(m.bag().length,1);assert.equal(m.bag()[0],keep);assert.equal(c.p.gear.forgeShards,4);
 dialog.oncancel({preventDefault(){}});assert.equal(c.Story.paused,false);assert.equal(dialog.open,false);
});
test('display preferences: clamped position, bindings, notices and damage toggles persist independently',()=>{
 const storage=new Map(),events={};
 function boot(){
  const main=new Node('section'),options=new Node('nav'),body=new Node('body'),key=new Node('kbd');
  key.dataset.bind='inventory';body.append(main,options);
  main.getClientRects=()=>[{}];
  const c={window:null,menuOpen:'inventory',inventoryTab:'장비',innerWidth:800,innerHeight:450,
   keyName:k=>k,bindings:{inventory:'KeyI'},Option:class{},requestAnimationFrame:f=>f(),MutationObserver:class{observe(){}},
   localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener(k,f){events[k]=f},
   document:{body,documentElement:body,addEventListener(k,f){events[k]=f},querySelector:s=>s.includes('.game-window')?main:null,
    querySelectorAll:s=>s==='[data-bind]'?[key]:[],getElementById:()=>options,createElement(t){const n=new Node(t);n.add=()=>{};return n}}};
  c.window=c;vm.runInNewContext(gear('display'),c);
  return {c,main,key,dialog:body.querySelector('dialog'),api:c.LeafDisplay};
 }
 const {c,key,main,dialog,api}=boot();
 for(const [w,h] of [[360,640],[800,450],[1280,720],[1920,1080]]){
  const r={left:20,top:15,width:303,height:355};
  for(const n of [-5000,5000]){
   const [x,y]=api.position(r,w,h,n,n);
   assert.ok(r.left+x>=0&&r.top+y>=0&&r.left+x+r.width<=w&&r.top+y+r.height<=h);
  }
 }
 const size=dialog.querySelector('select');size.value='110';size.onchange();assert.equal(main.style.zoom,'1.1');
 const [damage,notices]=dialog.querySelectorAll('input');
 damage.checked=false;damage.onchange();assert.equal(api.damage,false);assert.equal(api.notices,true);
 notices.checked=false;notices.onchange();assert.equal(api.notices,false);
 c.bindings.inventory='KeyB';api.refresh();assert.equal(key.textContent,'KeyB');
 const handle={closest:()=>main,setPointerCapture(){}};
 events.pointerdown({target:{closest:s=>s.startsWith('button')?null:handle},button:0,isPrimary:true,pointerId:2,clientX:30,clientY:40});
 handle.onpointermove({pointerId:2,clientX:70,clientY:80});handle.onlostpointercapture();
 assert.equal(boot().main.style.translate,main.style.translate);
 const current=boot();current.c.Event=class{};current.dialog.showModal();
 current.dialog.matches=()=>true;current.dialog.dispatchEvent=()=>true;
 current.c.document.querySelectorAll=()=>[current.dialog];
 let stopped=false;
 events.keydown({code:'Escape',stopImmediatePropagation(){stopped=true},preventDefault(){}});
 assert.ok(stopped);assert.equal(current.dialog.open,false);assert.equal(current.c.menuOpen,'inventory');
});
test('duplicate selection retains each option and rechecks the spare before commit',()=>{
 const {c,run,click,body}=setup(true);bagStorage(c);
 c.Image=class{decode(){return Promise.resolve()}};
 for(const name of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','first-workshop'])run(gear(name));
 Object.assign(c.p,{job:'warrior',level:30,x:330,y:574,map:0});
 c.GROUND=574;c.MAPS=[{journey:{job:'warrior',i:0}}];c.menuOpen=null;
 const m=run('StoryLedger.session(p,0).model');
 const add=()=>m.receive('shared_rabbit_hat');
 const first=add(),second=add(),different=add(),enhanced=add();
 different.options=[{walkPct:1}];enhanced.enhance=1;
 const v=c.LeafFirstWorkshop.visit(330);
 const ticket=v.batchQuote([second],true);
 first.enhance=1;
 assert.equal(v.dismantle(ticket,true),false);
 assert.equal(m.bag().length,4);first.enhance=0;v.close();
 c.LeafFirstWorkshop.open(330);
 const dialog=body.querySelector('.lfw');click(dialog,'일괄 분해');
 click(dialog,'중복만 선택 · 1개');click(dialog,'분해 검토 · 강화석 +2');
 click(dialog,'일괄 분해 확정');
 assert.equal(m.bag().length,3);assert.equal(c.p.gear.forgeShards,2);
 for(const row of [first,different,enhanced])assert(m.bag().includes(row));
 dialog.oncancel({preventDefault(){}});
});
test('forge feedback aims at the item, separates outcomes and releases frames on replay and close',()=>{
 const queue=new Map(),notes=[],pixels=[],animations=[];
 let id=0,reduced=false,layer;
 const target={offsetLeft:50,offsetTop:12,offsetWidth:68,offsetHeight:68,isConnected:true,
  animate(frames){animations.push(frames);return {cancel(){}}}};
 const panel={style:{},querySelector:s=>s==='.lf-center'?target:null,append(n){layer=n;n.isConnected=true}};
 const ac={currentTime:0,createOscillator(){return {frequency:{},connect:g=>g,start(t){notes.push([this.frequency.value,t])},stop(){}}},
  createGain:()=>({connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}})};
 const c={window:{matchMedia:()=>({matches:reduced})},leafSound:{storyBus:()=>({ac,out:{}})},
  performance:{now:()=>0},getComputedStyle:()=>({position:'relative'}),
  requestAnimationFrame:f=>{queue.set(++id,f);return id},cancelAnimationFrame:k=>queue.delete(k),
  document:{createElement:()=>({style:{},setAttribute(){},remove(){this.isConnected=false},
   getContext:()=>({clearRect(){},fillRect(x,y){assert(Number.isFinite(x+y));pixels.push(this.fillStyle)}})})}};
 vm.runInNewContext(gear('gear-feedback'),c);
 const fire=(success,level)=>c.window.LeafGearFeedback.forge(panel,{success,level});
 function tick(ms){assert.equal(queue.size,1);const f=[...queue.values()][0];queue.clear();f(ms)}
 for(const [success,level,color,hz] of [[true,1,'#41f6bb',784],[false,1,'#ff8053',147],[true,3,'#ffcb48',1319]]){
  pixels.length=notes.length=0;fire(success,level);
  assert.equal(notes.at(-1)[0],hz);assert.equal(notes[0][1],.16);
  tick(50);tick(240);assert.ok(pixels.includes(color));tick(1100);
  assert.equal(layer.isConnected,false);assert.equal(queue.size,0);
 }
 assert.equal(animations.length,3);
 for(let i=0;i<12;i++)fire(true,3);
 target.isConnected=false;tick(40);assert.equal(queue.size,0);assert.equal(layer.isConnected,false);
 target.isConnected=true;reduced=true;fire(true,1);assert.equal(queue.size,0);
});

test('automatic sort persists through shops, newly received gear and reload without moving save rows',()=>{
 const {c,bag,run,dialog}=setup(true),storage=bagStorage(c);
 run(gear('market'));
 const model=run('StoryLedger.session(p,0).model');
 const hat=model.receive('straw_hat'),dagger=model.receive('iron_dagger'),boots=model.receive('traveler_boots');
 const view=c.LeafBag.start(c.p,0);
 view.stars.add(dagger.itemId+':'+dagger.uid);view.locks.add(hat.itemId+':'+hat.uid);
 c.menuOpen='inventory';c.refreshInventory();
 const picker=bag.querySelector('.lb-sort');picker.value='auto';picker.onchange();
 const blade=model.receive('amethyst_fang');model.equip(blade.uid);
 const before=JSON.stringify(c.p);c.refreshInventory();
 const labels=bagCells(bag).map(r=>r['aria-label']);
 assert.match(labels[0],/자수정/);assert.match(labels[1],/무쇠/);assert.match(labels[2],/밀짚/);
 assert.equal(c.LeafBag.start(JSON.parse(before),0).sort,'auto');
 assert.equal(c.LeafBag.start(JSON.parse(before),1).sort,'acquired');
 assert.equal(storage.size,2);assert.equal(JSON.stringify(c.p),before);
 c.menuOpen=null;c.ACTIONS.talk();
 assert.equal(dialog.querySelector('.lb-sort').value,'auto');
 assert.match(dialog.querySelector('.lm-grid .ll-cell')['aria-label'],/자수정/);
 assert.equal(JSON.stringify(c.p.gear.inventory),JSON.stringify([hat,dagger,boots,blade]));
});
test('job workshop sale excludes worn, preset, trophy, enhanced, protected options and favorites, then settles once',()=>{
 const {c,run,click,body}=setup(true);bagStorage(c);
 c.Image=class{decode(){return Promise.resolve()}};
 for(const name of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','first-workshop'])run(gear(name));
 Object.assign(c.p,{job:'warrior',level:30,x:330,y:574,map:0});
 c.GROUND=574;c.MAPS=[{journey:{job:'warrior',i:0}}];c.menuOpen=null;
 const m=run('StoryLedger.session(p,0).model'),add=()=>m.receive('shared_rabbit_hat');
 const worn=add(),preset=add(),enhanced=add(),rare=add(),favorite=add(),normal=add(),extra=add(),other=add();
 const trophy=m.receive('mantle_stonewind');
 c.p.gear.firstEquipped={hat:worn.uid};c.p.gear.firstPresets=[{pieces:[{uid:preset.uid}]}];
 enhanced.enhance=1;rare.options=[{walkPct:2}];normal.options=[{walkPct:1}];extra.options=[{walkPct:1}];other.options=[{attackPct:1}];
 const view=c.LeafBag.start(c.p,0);view.stars.add(favorite.itemId+':'+favorite.uid);view.sort='auto';
 const coins=c.p.coins;let saves=0;c.save=()=>saves++;
 c.LeafFirstWorkshop.open(330);
 const dialog=body.querySelector('.lfw');
 click(dialog,'일괄 판매');assert.equal(dialog.querySelectorAll('.lb-sale-row').length,3);
 const stale=reviewSale(dialog);view.locks.add(extra.itemId+':'+extra.uid);stale.onclick();
 assert.equal(saves,0);assert.equal(m.bag().length,9);view.locks.clear();
 click(dialog,'일괄 판매');const ok=reviewSale(dialog);
 assert.equal(dialog.querySelectorAll('.lb-sale-row').length,1);
 ok.onclick();ok.onclick();assert.equal(saves,1);assert.equal(c.p.coins,coins+10);
 assert.equal(m.bag().length,8);for(const row of [worn,preset,enhanced,rare,favorite,normal,other,trophy])assert.ok(m.bag().includes(row));
 assert.ok(!m.bag().includes(extra));assert.ok(c.p.gear.collection.includes(extra.itemId));
});
test('staged sale cancels safely on departure and rejects a changed stack atomically',()=>{
 const {c,run,click,dialog}=setup(true);run(gear('market'));
 const m=run('StoryLedger.session(p,0).model');
 const a=m.receive('straw_hat'),b=m.receive('iron_dagger');
 c.p.loot={gem:1};c.LOOT_ITEMS={gem:{name:'보석',price:8}};
 c.ACTIONS.talk();click(dialog,'판매');
 const add=()=>dialog.querySelector('.lm-grid').querySelector('button').ondblclick();
 add();click(dialog,'기타');add();
 c.p.loot.gem=2;dialog.querySelector('.lm-checkout').onclick();
 assert.equal(c.saved,undefined);assert.equal(c.p.coins,123);assert.ok(m.bag().includes(a));
 click(dialog,'장비');add();c.Story.shopAt=()=>null;
 dialog.querySelector('.lm-checkout').onclick();
 assert.equal(c.saved,undefined);assert.equal(c.p.coins,123);assert.ok(m.bag().includes(a)&&m.bag().includes(b));
});
test('batch buyback restores each ordinary option and UID exactly once with a rounded fee',()=>{
 const {c,run,dialog,click}=setup(true);run(gear('market'));run(gear('buyback'));
 const m=run('StoryLedger.session(p,0).model'),coins=c.p.coins;
 const hat=m.receive('straw_hat'),blade=m.receive('iron_dagger');
 hat.options=[{walkPct:1}];blade.options=[{attackPct:1}];
 c.ACTIONS.talk();click(dialog,'판매');
 for(const i of [0,1])dialog.querySelector('.lm-grid').querySelectorAll('button')[i].ondblclick();
 dialog.querySelector('.lm-checkout').onclick();
 assert.equal(c.p.coins,coins+8);assert.equal(m.bag().length,0);
 click(dialog,'재구매');
 for(const row of [blade,hat]){
  const button=dialog.querySelector('.leaf-buyback').querySelector('button');
  assert.equal(button.querySelector('b').textContent,row===hat?'3 코인':'7 코인');
  button.onclick({detail:1});button.onclick({detail:1});
  assert.equal(JSON.stringify(c.p.gear.inventory.at(-1)),JSON.stringify(row));
 }
 assert.equal(c.p.coins,coins-2);assert(!c.p.buyback);
});
test('shop checkout reports one total to the field log, plays distinct cues and keeps purchase on the left',()=>{
 const {c,dialog,run,click}=setup(true);
 const lines=[],notes=[],out={};
 c.LeafHuntLog={push:message=>lines.push(message)};
 const ac={currentTime:0,createOscillator(){return {frequency:{},connect:g=>g,start(){notes.push(this.frequency.value)},stop(){}}},
  createGain:()=>({connect(dest){assert.equal(dest,out)},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}})};
 c.leafSound={storyBus:()=>({ac,out})};
 run(gear('market'));run(gear('buyback'));run(gear('gear-feedback'));
 c.p.loot={gem:1};c.LOOT_ITEMS={gem:{name:'보석',price:123456}};
 c.ACTIONS.talk();
 dialog.querySelector('.lm-buy').onclick();
 assert.deepEqual(dialog.querySelector('.lm-choice').children.map(b=>b.textContent),['구매하기','취소']);
 click(dialog,'취소');assert.deepEqual(notes,[]);
 dialog.querySelector('.lm-buy').onclick();click(dialog,'구매하기');
 assert.deepEqual(notes,[1047,784]);notes.length=0;
 click(dialog,'판매');click(dialog,'기타');
 dialog.querySelector('.lm-misc').ondblclick();
 const foot=dialog.querySelector('.lm-payment');
 assert(foot.children[0].matches('.lm-proceeds'));
 assert.equal(foot.querySelector('strong').textContent,'123,456 코인');
 assert.deepEqual(lines,[]);assert.deepEqual(notes,[]);
 const commit=foot.children[1];assert.equal(commit.textContent,'판매');commit.onclick();commit.onclick();
 assert.deepEqual(lines,['코인 123,456원을 획득하였습니다.']);assert(!dialog.querySelector('.lm-notice'));
 assert.deepEqual(notes,[784,1175,1568]);notes.length=0;
 click(dialog,'재구매');
 dialog.querySelector('.leaf-buyback').querySelector('button').onclick({detail:1});
 assert.deepEqual(notes,[]);assert.equal(lines.length,1);
 c.p.coins+=20000;
 dialog.querySelector('.leaf-buyback').querySelector('button').onclick({detail:1});
 assert.deepEqual(notes,[1047,784]);assert.equal(lines.length,1);
});
test('consumable counters put the catalog name between each icon and its quoted price',()=>{
 for(const [target,scene] of [['mia','village'],['camp','camp'],['windhaven_general','windhaven']]){
  const {c,run,dialog,click}=setup(true);
  Object.assign(c,{DEFAULT_BINDINGS:{},validKey:()=>true,ACTION_NAMES:{},controlArt:()=>({}),setInterval:()=>{},quickButtons:[],controlOnKey:()=>null,queueMicrotask:()=>{},msg(){}});
  c.Story.shopAt=()=>({target,scene,name:target});
  c.MAPS=[{storyId:scene}];c.p.map=0;
  run(gear('market'));run(gear('supplies'));c.ACTIONS.talk();
  if(target==='camp')click(dialog,'잡화');
  const ids=c.LeafConsumables.snapshot().stock,rows=dialog.querySelectorAll('.lm-buy');
  assert(ids.length>0);assert.equal(rows.length,ids.length);
  for(const [index,row] of rows.entries()){
   const item=c.LeafConsumables.catalog()[ids[index]];
   assert(row.children[0].matches('.lm-supply-icon'));
   assert.equal(row.children[1].querySelector('.lm-name-text').textContent,item.name);
   assert.equal(row.children[2].textContent,item.buy+' 코인');
   assert.equal(row['aria-label'],item.name+' · '+item.buy+' 코인');
  }
 }
});
test('travel supplies show each icon, name and unit price and retain their 1/5 purchase choices',()=>{
 const {c,run,body,click}=setup(true);
 c.Image=class{decode(){return Promise.resolve()}};
 Object.assign(c,{GROUND:574,MAPS:[{journey:{job:'warrior',i:0}}],LeafRoads:{atSmith:()=>true},
  DEFAULT_BINDINGS:{},validKey:()=>true,ACTION_NAMES:{},controlArt:()=>({}),setInterval:()=>{},quickButtons:[],controlOnKey:()=>null,queueMicrotask:()=>{},msg(){}});
 Object.assign(c.p,{job:'warrior',level:15,x:330,y:574,map:0});
 for(const name of ['market','supplies','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','first-workshop'])run(gear(name));
 c.LeafFirstWorkshop.open(330);
 const shop=body.querySelector('.lfw');click(shop,'보급품');
 const rows=shop.querySelectorAll('.lfw-line'),ids=c.LeafConsumables.snapshot().stock;
 assert(ids.length>0);assert.equal(rows.length,ids.length);
 for(const [i,row] of rows.entries()){
  const item=c.LeafConsumables.catalog()[ids[i]],product=row.querySelector('.lfw-product');
  assert(product.children[0].matches('.lsu-icon'));
  assert.equal(product.querySelector('.lm-name-text').textContent,item.name);
  assert.equal(product.children[2].textContent,item.buy+' 코인');
  assert.equal(row.querySelectorAll('button').length,2);
 }
 const balance=c.p.coins;
 rows[0].querySelectorAll('button')[1].onclick();click(shop,'구매 확정');
 assert.equal(c.p.coins,balance-5*c.LeafConsumables.catalog()[ids[0]].buy);
});
test('Mia hand follows shop purchase, inventory, and mana potion use',()=>{
 const {c,run,dialog,click}=setup(true);
 Object.assign(c,{DEFAULT_BINDINGS:{},validKey:()=>true,ACTION_NAMES:{},controlArt:()=>({}),setInterval:()=>{},quickButtons:[],controlOnKey:()=>null,queueMicrotask:()=>{},msg(){}});
 c.Story.shopAt=()=>({target:'mia',scene:'village',name:'미아'});c.Story.marker=()=>c.p.x;
 c.MAPS=[{storyId:'village'}];c.p.map=0;c.p.story={id:'miaMana',status:'active',count:0};
 run(gear('market'));run(gear('supplies'));
 const step=()=>c.LeafGearUI.tradeGuide();
 c.ACTIONS.talk();assert(dialog.open);step().node.onclick();click(dialog,'취소');
 assert.equal(c.p.story.count,0);step().node.onclick();click(dialog,'구매하기');
 assert.equal(c.p.story.count,1);assert.equal(step().node.textContent,'닫기');click(dialog,'닫기');
 assert.equal(step().node,c.$('openInventory'));c.inventoryTab='소비';c.openMenu('inventory');
 assert.equal(step().node.dataset.supply,'mp_potion');step().node.ondblclick();
 assert.equal(c.p.story.count,2);assert(!step());
});

test('barracks broom swaps with a real blade without selling, duplicating or deleting it',()=>{
 const {c,run,bag,details}=setup(true);
 c.LeafWindhaven={list:()=>[]};run(read('dist/events/chapter.js'));
 const book={palaceStep:4};c.p.story={id:'patrol',journal:{windhaven:book}};
 c.p.map=0;c.MAPS[0]={storyId:'caldeonBarracks'};
 const model=c.LeafEquipment.create({player:c.p,slot:0});
 const blade=model.receive('iron_dagger');model.equip(blade.uid);
 c.menuOpen='inventory';c.refreshInventory();
 const cell=name=>bag.querySelectorAll('.ll-cell').find(n=>n['aria-label']?.includes(name));
 cell('기사단 빗자루').ondblclick();
 assert(c.LeafChapter.broomWorn());assert.equal(c.p.gear.equipped.blade,null);
 c.menuOpen='character';c.refreshCharacter();
 assert.match(details.querySelector('.ll-spot')['aria-label'],/빗자루/);
 c.menuOpen='inventory';c.refreshInventory();cell('무쇠 단검').ondblclick();
 assert(!book.broomEquipped);assert.equal(c.p.gear.equipped.blade,blade.uid);
 assert.equal(c.p.gear.inventory.length,1);
});
test('each east-road rabbit rolls its own ordinary material once and requires a field pickup',()=>{
 const {c,run}=setup(true);
 c.Image=class extends Node{constructor(){super('img');this.naturalWidth=48}};
 const notices=[],kills=[],icons=[];
 Object.assign(c,{GROUND:574,W:1280,cam:0,drawDroppedCoin(){},mobs:[],
  spawn:(x,y)=>({x,y,base:y,alive:true}),gainXP(){},xpToNextLevel:()=>1100,
  LeafChapter:{record:(kind,id)=>kills.push([kind,id])},LeafHuntLog:{push:t=>notices.push(t)},
  ctx:{drawImage:(img,x,y,w,h)=>icons.push([img.src,w,h])}});
 run(gear('materials'));
 const {Story,AscentHunt}=run('(()=>{'+read('story.js')+'\n'+read('dist/maps/ascent-hunt.js')+'\nreturn {Story,AscentHunt}})()');
 const p=c.p;p.map=0;p.story.items=['검은 잎'];
 for(const [k,field,species,id,rate,index] of [
  [4,'cloverMeadow','cloverRabbit','rabbit_clover',.48,8],
  [5,'dandelionWay','puffRabbit','dandelion_fluff',.50,9]
 ]){
  c.MAPS[0]={storyId:field,ascent:k};
  const material=c.LeafMaterials.forMonster(species);
  assert.equal(material?.id,id);
  const url='gear/material-'+index+'.webp';
  assert.equal(material.image.src,url);
  assert.deepEqual(require('./check-map.cjs').dimensions(path.join(__dirname,'dist',url)),[48,48]);
  for(const roll of [rate,rate-.0001,0]){
   run('Math.random=()=>'+roll);
   const mob=AscentHunt.create({x:550,y:574,k});
   c.mobs=[mob];mob.alive=false;
   const before=kills.length;
   Story.killed(mob,'basic');Story.killed(mob,'basic');
   assert.equal(kills.length,before+1);assert.deepEqual(kills.at(-1),['kill',species]);
   p.x=100;Story.pickup();Story.collectField(1);
   icons.length=0;Story.drawField();
   assert.deepEqual(icons,roll<rate?[[url,30,30]]:[]);
   p.x=550;Story.collectField(.3);
   const count=p.story.materials?.[id]||0;
   Story.pickup();Story.collectField(.25);
   assert.equal(p.story.materials?.[id]||0,count+Number(roll<rate));
  }
  assert.equal(JSON.parse(c.saved).story.materials[id],2);
  assert.equal(notices.filter(s=>s.includes(material.name)).length,2);
 }
 assert.deepEqual(p.story.items,['검은 잎']);
});
test('Caldeon weapon and armor shops can sell and buy back both rabbit stacks',()=>{
 for(const target of ['windhaven_weapon','windhaven_armor']){
  const {c,run,dialog,click,bag}=setup(true);
  c.Image=class extends Node{constructor(){super('img')}};
  for(const module of ['market','materials','buyback'])run(gear(module));
  c.p.story.materials={rabbit_clover:2,dandelion_fluff:1};
  c.p.story.items=['검은 잎'];
  c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();
  const cells=bag.querySelectorAll('.ll-cell');
  assert.match(cells[0].title,/토끼의 네잎클로버 · 2개/);
  assert.match(cells[1].title,/민들레꽃이 붙은 솜털 · 1개/);
  c.closeMenu();c.Story.shopAt=()=>({scene:'caldeonCity',target,name:target});
  const before=c.p.coins;
  assert(c.LeafGearUI.openShop());click(dialog,'판매');click(dialog,'기타');
  assert.equal(dialog.querySelectorAll('.lm-misc').length,2);
  dialog.querySelector('.lm-misc').ondblclick();
  click(dialog.querySelector('.lm-quantity'),'담기');
  dialog.querySelectorAll('.lm-misc')[1].ondblclick();
  dialog.querySelector('.lm-checkout').onclick();
  assert.equal(c.p.coins,before+8+9);
  assert.deepEqual(JSON.parse(c.saved).story.materials,{rabbit_clover:1});
  click(dialog,'재구매');
  for(let i=0;i<2;i++)dialog.querySelector('.leaf-buyback').querySelector('button').onclick({detail:1});
  assert.equal(c.p.coins,before-2);
  assert.deepEqual(JSON.parse(c.saved).story.materials,{rabbit_clover:2,dandelion_fluff:1});
  assert.deepEqual(c.p.story.items,['검은 잎']);
 }
});
test('promoted acquisition order appends militia pickups after all visible gear without shifting older cells',()=>{
 const {c,run,bag}=setup(true);bagStorage(c);
 c.Image=class{async decode(){}};
 for(const name of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job'])run(gear(name));
 const ledger=run('StoryLedger'),starter=ledger.session(c.p,0).model;
 for(let i=0;i<30;i++)starter.receive(c.LeafEquipment.allIds[i%7]);
 c.p.job='warrior';c.p.level=12;
 c.currentWeapons=()=>Object.fromEntries(['greatsword','dualBlades','swordShield'].map(name=>[name,{name,atk:1,interval:1,range:80}]));
 c.currentArmor=()=>'전사 갑옷';c.gearIcon=()=>new Node('i');
 const model=ledger.session(c.p,0).model;
 for(const i of [4,3,4,3,1])model.receive(c.LeafFirstJob.stock[i].id);
 c.LeafBag.sync(c.p,0);
 const labels=()=>bagCells(bag).map(cell=>cell['aria-label'].split(' · ')[0]);
 const fresh=()=>bagCells(bag).flatMap((cell,i)=>cell.querySelector('.lb-new')?[i+1]:[]);
 c.openMenu('inventory');
 const previous=labels();assert.equal(previous.length,39);
 for(const roll of [.06,.01]){
  const drop=ledger.militiaGear(c.p,0,'cloverRabbit',roll);
  assert.ok(ledger.collectGear(c.p,0,drop));
 }
 const saved=JSON.stringify(c.p);
 c.refreshInventory();
 assert.deepEqual(fresh(),[40,41]);
 assert.deepEqual(labels(),[...previous,'민병대의 쌍검','민병대의 철 대검']);
 assert.equal(bag.querySelector('.lb-count strong').textContent,'모험가 30개 · 가방 7 / 50');
 assert.equal(bag.querySelectorAll('.ll-free').length,43);
 const select=value=>{const sort=bag.querySelector('.lb-sort');sort.value=value;sort.onchange()};
 const acquired=labels();
 select('name');assert.notDeepEqual(labels(),acquired);
 select('acquired');assert.deepEqual(labels(),acquired);
 assert.equal(JSON.stringify(c.p),saved);
 c.p=JSON.parse(saved);ledger.restore(c.p);c.refreshInventory();
 assert.deepEqual(labels(),acquired);
 assert.deepEqual(fresh(),[40,41]);
 const full=ledger.session(c.p,0).model;
 for(let i=0;i<43;i++)assert.ok(full.receive(c.LeafFirstJob.stock[3].id));
 const waiting=full.receive(c.LeafFirstJob.stock[2].id,true);
 assert.ok(waiting.pending);c.refreshInventory();
 assert.equal(bag.querySelectorAll('.ll-free').length,0);
 const packed=labels();assert.equal(packed.length,84);
 assert.ok(full.sell(c.p.gear.inventory[30].uid,1));
 assert.equal(full.collectPending()[0].uid,waiting.uid);
 packed.splice(34,1);c.refreshInventory();
 assert.deepEqual(labels(),[...packed,'민병대의 원형 방패검']);
});
test('acquisition order respects interleaved catalog entries before and after promotion',()=>{
 const {c,run,bag}=setup(true);
 c.Image=class{async decode(){}};
 for(const name of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job'])run(gear(name));
 const m=run('StoryLedger.session(p,0).model');
 m.receive('iron_dagger');m.receive(c.LeafFirstJob.stock[3].id);m.receive('straw_hat');
 c.currentArmor=()=>null;c.currentWeapons=()=>({});
 for(const job of [null,'warrior']){
  c.p.job=job;c.openMenu('inventory');
  const cells=bagCells(bag);assert.equal(cells.length,3);
  assert.match(cells[0]['aria-label'],/무쇠 단검/);
  assert.match(cells[1]['aria-label'],/민병대의 가죽모/);
  assert.match(cells[2]['aria-label'],/밀짚모자/);
 }
});
