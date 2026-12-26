'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
function game(){
 const c={started:true,activeCharacterSlot:0,menuOpen:null,now:1000,Date:{now:()=>c.now},
  p:{hp:12,mp:90,map:0,potions:5,story:{id:'grass',history:{}},coins:5000},
  MAPS:['village','farm','hill','windvale','cave'].map(storyId=>({name:storyId,storyId})),
  maxHP:()=>200,maxMP:()=>100,loadMap(i){c.p.map=i;c.api.arrive()},save(){c.saved=JSON.stringify(c.p)},hud(){},hits:0,
  Story:{ids:{village:0,farm:1,hill:2,windvale:3,cave:4},shopAt:()=>({target:c.p.map===0?'mia':'windvale'}),
   here:()=>true,healed(){c.hits++},exit:()=>c.exit}};
 c.window=c;vm.runInNewContext(read('dist/events/consumables.js'),c);c.api=c.LeafConsumables;c.api.arrive();return c;
}
const mixed='mixed_potion',small='small_hp_potion',scroll='return_nearest';
test('inventory uses the original counter, actual healing, no double credit, ignore legacy potion timer after reload',()=>{
 const c=game(),a=c.api;assert.equal(Object.keys(a.catalog()).length,10);
 assert(a.buy(small,2,0).ok);assert(a.use(mixed,0).ok);assert.equal(c.p.hp,62);assert.equal(c.p.mp,100);
 assert.equal(c.hits,1);c.p=JSON.parse(c.saved);assert.equal(a.snapshot().counts[mixed],4);
 c.p.story.consumables.until.potion=c.now+2000;
 assert.equal(a.snapshot().remainingMs.potion,0);
 assert(a.use(small,0).ok);assert(a.use(small,0).ok);
 assert.equal(c.p.hp,162);assert.equal(a.snapshot().counts[small],0);
 c.p.potions+=5;assert.equal(a.snapshot().counts[mixed],9);assert(!Object.hasOwn(c.p.story.consumables.counts,mixed));
 c.now+=2000;c.p.hp=200;assert.equal(a.use(mixed,0).code,'full');assert.equal(c.p.potions,9);
});
test('all potion types work twice at the same timestamp, even during scroll cooldown',()=>{
 const c=game(),a=c.api,d=c.p.story.consumables;
 d.until.scroll=c.now+10000;
 for(const i of Object.values(a.catalog())){
  if(i.town){assert.equal(i.cooldownMs,10000);continue}
  assert.equal(i.cooldownMs,0);
  if(i.id!==mixed)d.counts[i.id]=2;
  for(let k=0;k<2;k++){
   c.p.hp=c.p.mp=1;
   assert(a.use(i.id,0).ok);
   assert.equal(a.snapshot().remainingMs.potion,0);
   assert.equal(a.snapshot().remainingMs.scroll,10000);
  }
 }
});
test('shop checks stock, counts, price, character, distance, cap and malformed requests',()=>{
 const c=game(),a=c.api;
 for(const n of [-1,0,1.5,NaN,Infinity,'1',1000])assert(!a.buy(small,n,0).ok);
 assert(!a.buy('toString',1,0).ok);assert(!a.buy(small,1,1).ok);assert(!a.buy('return_windvale',1,0).ok);
 assert(!a.buy(scroll,100,0).ok);assert(!a.buy(mixed,995,0).ok);assert.equal(c.p.coins,5000);
 assert(a.buy(small,999,0).ok);assert.equal(c.p.coins,5);assert(!a.buy(mixed,1,0).ok);
 assert(!a.sell(small,1000,0).ok);assert(a.sell(small,12,0).ok);assert.equal(c.p.coins,17);
 c.loadMap(1);assert(!a.sell(small,1,0).ok);assert(!a.buy(small,1,0).ok);
 c.activeCharacterSlot=1;assert(!a.use(mixed,0).ok);c.StoryTrial={active:()=>true};assert(!a.use(mixed,1).ok);
});
test('nearest directed route, visited towns only, closed maps and independent timers',()=>{
 const c=game(),a=c.api;assert(a.buy(scroll,4,0).ok);assert(a.buy('return_sunleaf',1,0).ok);
 assert(!a.use(scroll,0).ok);c.MAPS[1].returnLinks=['hill','windvale'];c.MAPS[2].returnLinks=['farm','village'];
 c.loadMap(1);assert(a.use(mixed,0).ok);assert(a.use(scroll,0).ok);assert.equal(c.p.map,0);
 c.loadMap(3);assert(a.buy('return_windvale',1,0).ok);c.loadMap(1);assert(!a.use('return_sunleaf',0).ok);
 c.now+=10000;assert(a.use(scroll,0).ok);assert.equal(c.p.map,3);
 c.now+=10000;c.loadMap(1);c.MAPS[3].closed=true;c.p.story.history.alarm={};assert(!a.use(scroll,0).ok);
 assert.equal(a.snapshot().counts[scroll],2);assert.equal(a.snapshot().remainingMs.scroll,0);
});
test('blocked states, failed move, and a real story exit',()=>{
 const c=game(),a=c.api;assert(a.buy(scroll,2,0).ok);c.exit=0;
 c.loadMap(4);assert(!a.use(scroll,0).ok);c.loadMap(1);
 c.leafLoading=true;assert(!a.use(scroll,0).ok);c.leafLoading=false;
 c.Story.paused=true;assert(!a.use(scroll,0).ok);c.Story.paused=false;
 c.p.hp=0;assert(!a.use(scroll,0).ok);c.p.hp=1;
 const move=c.loadMap;c.loadMap=()=>{};assert(!a.use(scroll,0).ok);assert.equal(a.snapshot().counts[scroll],2);
 c.loadMap=move;assert(a.use(scroll,0).ok);assert.equal(c.p.map,0);
});
test('patched game respects existing Q, rebind, repeat and deliberate unbind', {skip:!process.env.LEAF_TEST_DIST},()=>{
 let src=fs.readFileSync(process.env.LEAF_TEST_DIST+'/game.js','utf8');
 for(const [file,a,b] of JSON.parse(read('rules.json')))if(file==='game.js'){
  assert.equal(src.split(a).length,2,a.slice(0,60));src=src.replace(a,()=>b);
 }
 const part=(a,b)=>{const start=src.indexOf(a);assert(start>=0,a);const end=src.indexOf(b,start);assert(end>start,b);return src.slice(start,end)};
 const events=[],c={p:{directKeys:true,skills:{},bindingVersion:4},jobControls:[],action:null,SKILLS:{},Story:{},started:true,
  save(){},clearHeldInputs(){},activeCharacterSlot:0,dispatchEvent:e=>events.push(e),CustomEvent:class{constructor(type,{detail}){Object.assign(this,{type,detail})}}};
 c.window=c;
 vm.runInNewContext(
  part('const FIXED_BINDINGS=','const quickDefaults=')+src.match(/const quickDefaults=.*;/)[0]+
  part('const DEFAULT_BINDINGS=','const needsRock=')+src.match(/const validKey=.*;/)[0]+
  'let bindings,menuOpen=null,capturing=null;function restore(){'+part(' bindings={...DEFAULT_BINDINGS};\n if(p.bindings)','initializeCharacterState();\nrestoreCharacterQuickbar();')+
  part('function controlOnKey(','const keys=new Set()')+
  part('const ACTIONS={pickup:',',jump,jumpLeft:')+'};'+part('function handleKeyDown(',"window.addEventListener('keydown',handleKeyDown)")+
  'this.get=()=>bindings;',c);
 const key=(code,repeat=false)=>c.handleKeyDown({code,repeat,preventDefault(){}});
 c.restore();assert.equal(c.get().questLog,'KeyQ');key('KeyQ');key('KeyQ',true);
 assert.equal(events.length,1);assert.equal(events[0].type,'leaf:quest-toggle');
 c.p.bindings={inventory:'KeyQ'};c.restore();assert.equal(c.get().inventory,'KeyQ');assert.notEqual(c.get().questLog,'KeyQ');
 assert(c.assignKey('questLog','KeyU'));key('KeyU');assert.equal(events.length,2);
 assert(c.clearKeyboardKey('KeyU'));c.p.bindings={...c.get()};c.restore();assert.equal(c.get().questLog,null);
});
test('unassigned journal control is available in the settings palette',()=>{
 const buttons=[],palette={append:b=>buttons.push(b)};
 const c={ACTION_NAMES:{},bindings:{questLog:null},menuOpen:'settings',renderKeyboard(){buttons.length=0},
  $:()=>({querySelector:()=>palette}),document:{createElement:()=>({})},dragControl:(b,id)=>b.action=id,selectedQuickSkill:null};
 vm.runInNewContext(read('dist/events/quest-key.js'),c);c.renderKeyboard();
 assert.equal(buttons[0].action,'questLog');buttons[0].onclick();assert.equal(c.selectedQuickSkill,'questLog');
 c.bindings.questLog='KeyU';c.renderKeyboard();assert.equal(buttons.length,0);
});

test('new Windhaven item retains old icon and saved binding, general merchant only',()=>{
 const c=game(),id='return_windhaven';
 const ui=read('dist/gear/supplies.js');
 vm.runInNewContext(ui.slice(ui.indexOf(' const api='),ui.indexOf(' function node('))+
  ui.slice(ui.indexOf(' const url='),ui.indexOf(' function icon('))+
  'this.item=byControl.get("supply_return_windvale");this.icon=url(item.id)',c);
 assert.equal(c.item.id,id);assert.equal(c.icon,'gear/supplies/return_windvale.webp');
 const live=read('dist/gear/live.js');
 vm.runInNewContext(live.slice(live.indexOf(' const windShop='),live.indexOf(' function available('))+'this.check=windShop;',c);
 assert(c.check('windhaven_general'));assert(!c.check('windhaven_weapon'));
});

test('preview is read-only and the actual scroll rechecks live routes',()=>{
 const c=game(),a=c.api;
 assert(a.buy(scroll,2,0).ok);c.MAPS[3].storyId='windhaven';c.MAPS[3].name='바람결 마을';
 c.Story.ids.windhaven=3;c.loadMap(1);c.MAPS[1].returnLinks=['windhaven','village'];
 const d=c.p.story.consumables;d.visited.windvale=true;d.counts.return_windvale=1;
 const before=JSON.stringify(c.p),saved=c.saved;
 assert.equal(a.previewReturn(scroll,0).name,'바람결 마을');
 assert.equal(a.previewReturn('return_windhaven',0).map,3);
 assert.equal(a.previewReturn(scroll,1).code,'unavailable');
 assert.equal(a.previewReturn(mixed,0).code,'unknown');
 assert.equal(JSON.stringify(c.p),before);assert.equal(c.saved,saved);
 c.MAPS[3].closed=true;assert.equal(a.previewReturn(scroll,0).mapId,'village');
 c.MAPS[0].returnBlocked=true;assert.equal(a.previewReturn(scroll,0).code,'route');
 assert.equal(a.use(scroll,0).code,'route');assert.equal(a.snapshot().counts[scroll],2);
 c.MAPS[3].closed=false;const dest=a.previewReturn(scroll,0);
 assert(a.use(scroll,0).ok);assert.equal(c.p.map,dest.map);
 assert.equal(a.previewReturn(scroll,0).code,'cooldown');
});

test('Windhaven gear host rechecks category, merchant and character for actual purchases',()=>{
 const c={activeCharacterSlot:0,p:{coins:100},Story:{shopAt:()=>c.at}};
 c.window=c;
 vm.runInNewContext(read('dist/gear/model.js')+'\n'+read('dist/gear/host.js'),c);
 const model=c.LeafEquipment.create({player:c.p,catalogIds:c.LeafEquipment.allIds});
 let h;
 c.attachLeafGearHost({model,link:c.createStoryEquipmentLink(model),ui:{bind(host){h=host;return ()=>{}}},
  quote:()=>10,changed(){},manualEquip(){}});
 const visit=target=>(c.at={scene:'windhaven',target});
 const weapon='windhaven_weapon',armor='windhaven_armor',smith='windhaven_smith';
 const itemId='steel_hunting_knife',hat='traveler_leather_hat';
 assert(h.open(visit(weapon)));assert.equal(h.price('buy',weapon,hat),null);
 assert.equal(h.price('buy',weapon,'amethyst_fang'),null);
 assert(h.perform('buy',{itemId,shop:weapon,quoted:10}));
 const uid=model.bag()[0].uid;
 visit(armor);assert(!h.perform('sell',{uid,shop:weapon,quoted:10}));h.close();
 assert(h.open(c.at));assert(!h.perform('sell',{uid,shop:armor,quoted:10}));
 c.activeCharacterSlot=1;assert.equal(h.price('buy',armor,hat),null);
 c.activeCharacterSlot=0;assert(h.perform('buy',{itemId:hat,shop:armor,quoted:10}));h.close();
 assert(h.open(visit(smith)));assert.equal(h.price('sell',smith,hat),null);
 assert.equal(h.price('buy',smith,itemId),null);assert.equal(c.p.coins,80);h.close();
 assert(!h.open(visit('windhaven_general')));
});

test('potion healing plays once without a popup and a failed repurchase rolls back',()=>{
 const c=game(),a=c.api;
 let drinks=0;c.LeafLootFX={drink(){drinks++}};
 vm.runInNewContext(read('dist/gear/buyback.js'),c);
 c.p.mp=87.7465;assert(a.buy('small_mp_potion',4,0).ok);
 assert.equal(a.use('small_mp_potion',0).message,'');assert.equal(c.p.mp,100);
 assert.equal(a.use('small_mp_potion',0).code,'full');assert.equal(drinks,1);
 const balance=c.p.coins;assert(a.sell('small_mp_potion',3,0).ok);
 // Buyback receipts belong to the open shop and are never saved with the character.
 assert.equal(JSON.parse(c.saved).buyback,undefined);
 const saved=c.save,cost=4;let button,message;
 c.document={createElement(tag){
  const node={isConnected:true,append(){},setAttribute(){}};
  if(tag==='button')button=node;
  return node;
 }};
 function undo(){
  c.LeafBuyback.draw({replaceChildren(){}},()=>true,m=>message=m);
  button.onclick({detail:1});return message;
 }
 c.p.coins=0;assert.match(undo(),/부족/);c.p.coins=balance+cost;
 c.save=()=>false;assert.match(undo(),/저장/);assert.equal(a.snapshot().counts.small_mp_potion,0);
 assert.equal(c.p.coins,balance+cost);
 c.save=saved;assert.match(undo(),/완료/);assert.equal(c.p.coins,balance);
 assert.equal(a.snapshot().counts.small_mp_potion,3);assert.equal(drinks,1);
 button.onclick({detail:1});assert.match(message,/다시 확인/);
});

test('named returns ignore connectivity but recheck restrictions and never spend on failure',()=>{
 const c=game(),a=c.api,id='return_windhaven',d=c.p.story.consumables;
 d.counts[id]=2;d.counts.return_sunleaf=1;
 c.MAPS.push({storyId:'island',returnLinks:[]});c.loadMap(5);
 assert.equal(a.previewReturn(id,0).code,'route');
 c.p.story.springs={active:{spring_windhaven:true}};
 c.MAPS[3].spring={id:'spring_windhaven'};
 assert.equal(a.previewReturn(id,0).map,3);
 for(const key of ['closed','returnBlocked']){
  c.MAPS[3][key]=true;assert(!a.use(id,0).ok);delete c.MAPS[3][key];
 }
 c.MAPS[5].returnBlocked=true;assert.equal(a.use(id,0).code,'blocked');delete c.MAPS[5].returnBlocked;
 c.mobs=[{storyBoss:true,alive:true}];assert.equal(a.use(id,0).code,'blocked');c.mobs=[];
 assert.equal(a.previewReturn('return_sunleaf',0).map,0);
 c.p.story.history.alarm={};assert(!a.use('return_sunleaf',0).ok);
 assert.equal(d.counts[id],2);assert.equal(a.snapshot().remainingMs.scroll,0);
 c.Story.here=()=>false;assert(a.use(id,0).ok);assert.equal(c.p.map,3);
 c.now+=10000;assert(!a.use(id,0).ok);assert.equal(d.counts[id],1);
});

test('nearest on an isolated island uses the last registered valid spring',()=>{
 const c=game(),a=c.api,d=c.p.story.consumables;
 c.MAPS[3].spring={id:'spring_windhaven'};c.MAPS.push({storyId:'landing_mage'});
 c.p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 c.loadMap(5);d.counts[scroll]=1;
 assert.equal(a.previewReturn(scroll,0).map,3);assert(a.use(scroll,0).ok);assert.equal(c.p.map,3);
});

test('Caldeon sells two return scrolls and honors their destinations',()=>{
 const c=game(),a=c.api,id='return_caldeon';
 c.MAPS.push({storyId:'caldeonCity',name:'칼데온 시가지'},{storyId:'caldeonPalace',returnLinks:['caldeonCity']});
 c.Story.ids.caldeonCity=5;c.Story.shopAt=()=>({target:'caldeon_potion'});c.loadMap(5);
 assert.equal(a.snapshot().stock.filter(x=>a.catalog()[x].town).join(','),id+',return_nearest');
 assert(!a.buy('return_windhaven',1,0).ok);assert(a.buy(id,1,0).ok);assert(a.buy(scroll,1,0).ok);
 assert(!a.use(id,0).ok);c.loadMap(6);assert(a.use(scroll,0).ok);assert.equal(c.p.map,5);
 c.now+=11000;c.loadMap(3);assert.equal(a.previewReturn(id,0).map,5);assert(a.use(id,0).ok);
 assert.equal(c.p.map,5);assert.equal(a.snapshot().counts[id],0);
});
test('Caldeon post-10 basic gear and resale, independent of Windhaven',()=>{
 const c={activeCharacterSlot:0,started:true,p:{hp:10,story:{},level:10,coins:40000},Story:{shopAt:()=>c.at},Image:class{decode(){return Promise.resolve()}}};
 c.window=c;
 for(const file of ['model','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','host','buyback'])
  vm.runInNewContext(read('dist/gear/'+file+'.js'),c,{filename:file});
 const E=c.LeafEquipment,F=c.LeafFirstJob,model=E.create({player:c.p,capacity:50});
 let h;c.attachLeafGearHost({model,link:c.createStoryEquipmentLink(model),ui:{bind(host){h=host;return ()=>{}}},quote:()=>10,changed(){},manualEquip(){}});
 const weapon='windhaven_weapon',armor='windhaven_armor';
 for(const shop of [weapon,armor]){
  c.at={scene:'caldeonCity',target:shop};assert(h.open(c.at));
  for(const id of E.allIds)assert.equal(h.price('buy',shop,id),null);
  const rows=F.stock.filter(x=>h.price('buy',shop,x.id));
  assert.equal(rows.length,shop===weapon?3:17);
  for(const item of rows){
   const itemId=item.id,quoted=h.price('buy',shop,itemId),coins=c.p.coins;
   assert(!item.set&&F.plan(item).level>10&&F.plan(item).rarity==='common');
   assert.equal(item.slot==='weapon',shop===weapon);
   assert(quoted>=1000&&quoted<2000);
   c.p.coins=quoted-1;assert(!h.perform('buy',{shop,itemId,quoted}));
   assert.equal(c.p.coins,quoted-1);assert.equal(model.bag().length,0);c.p.coins=coins;
   assert(!h.perform('buy',{shop,itemId,quoted:1}));
   assert(h.perform('buy',{shop,itemId,quoted}));
   const source=model.bag()[0],sell=h.price('sell',shop,itemId);
   assert.equal(sell,quoted*.15);assert.equal(c.p.coins,coins-quoted);
   assert(h.checkout(shop,[{kind:'sell',source,uid:source.uid,itemId,quantity:1,quoted:sell,signature:JSON.stringify([source.options,source.enhance])}]));
   assert.equal(c.p.coins,coins-quoted+sell);assert(c.p.gear.collection.includes(itemId));
  }
  c.at.scene='windhaven';assert.equal(h.price('buy',shop,rows[0].id),null);h.close();
  assert(h.open(c.at));assert.equal(h.price('buy',shop,rows[0].id),null);
  assert(h.price('buy',shop,shop===weapon?'iron_dagger':'straw_hat'));h.close();
 }
 assert.equal(E.restoreGear(JSON.parse(JSON.stringify(c.p.gear)),E.allIds,10).collection.length,20);
});

test('Boriyeoul gift survives reload, Rosie sells refills, named scroll returns once',()=>{
 const c=game(),a=c.api,id='return_boriyeoul',desk={scene:'boriyeoul',generalStore:true};
 assert(!a.snapshot().stock.includes(id));
 c.MAPS.push({storyId:'boriyeoul',shops:[desk],name:'보리여울 마을'});
 c.Story.ids.boriyeoul=5;c.Story.shopAt=()=>desk;
 c.p.story.consumables.visited.boriyeoul=true;
 c.loadMap(5);assert.equal(a.snapshot().counts[id],1);
 assert(!a.use(id,0).ok);assert(a.buy(id,1,0).ok);assert.equal(c.p.coins,4985);
 c.p=JSON.parse(c.saved);c.loadMap(1);assert.equal(a.previewReturn(id,0).map,5);
 assert(a.use(id,0).ok);assert.equal(c.p.map,5);assert.equal(a.snapshot().counts[id],1);
 c.loadMap(1);c.now+=10000;assert(a.use(id,0).ok);assert.equal(a.snapshot().counts[id],0);
});
