const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function game(){
 const c={keyName:x=>x,bindings:{},p:{skills:{rock:1},coins:0,level:1,x:400,y:574,potions:0},MAPS:[],GROUND:574,WORLD:2000,H:720,JOB_GATE:100,ElinaHome:{},ElinaYard:{scene:['homeYard','yard',0,2000],id:'homeYard',door:{to:'home',x:1756}},
 StoryField:{shopFor(){},monsterId(){}},mobs:[],spawn:x=>({x,alive:true}),msg(){},hud(){},save(){},maxMP:()=>100,maxHP:()=>100,xpToNextLevel:()=>101,gainXP(n){c.xp+=n},xp:0,StoryRewards:{show(){}},initializeStats(){},restoreCharacterQuickbar(){},cameraForPlayer:()=>0,cam:0,started:true,menuOpen:false};
 c.window=c;c.activeCharacterSlot=0;
 const gearCode=['model','ledger'].map(n=>fs.readFileSync(__dirname+'/dist/gear/'+n+'.js','utf8')).join('\n');
 const [s,pro]=vm.runInNewContext(gearCode+'\n'+fs.readFileSync(__dirname+'/story.js','utf8')+';[Story,StoryPrologue]',c);
 s.register(c.MAPS);pro.connect({mapId:'homeYard',spawn:{x:456,y:574},door:{x:1756,y:574},tree:{x:470,y:430}});
 c.loadMap=i=>{c.p.map=i;c.WORLD=c.MAPS[i].width;s.arrive()};
 c.reload=()=>{c.p=JSON.parse(JSON.stringify(c.p));s.restore();vm.runInContext('StoryLedger.restore(p)',c);s.arrive()};
 return Object.assign(c,{s,pro});
}
test('reset and return respect the yard until entry',()=>{
 const c=game(),s=c.s;s.jump('dream',true);c.reload();assert(c.pro.outside());assert.equal(c.p.story.prologue,'wake');
 c.p.story.prologue='walk';c.loadMap(s.ids.village);assert.equal(s.destination(),s.ids.homeYard);
 c.loadMap(s.destination());assert(c.pro.outside());assert.equal(s.exit(),s.ids.home);c.p.story.prologue='inside';assert.equal(s.destination(),s.ids.home);
 s.jump('dream');assert.equal(c.p.map,s.ids.home);
});
test('debug mobs cannot consume the final story spawn',()=>{
 const c=game(),s=c.s;s.jump('grass');s.accept();s.summon(1100);
 const mob=c.mobs[0];mob.alive=false;s.killed(mob,'rock');
 assert.equal(c.mobs.filter(m=>m.source==='story'&&m.alive).length,5);
 assert.equal(c.p.story.count,0);
});
test('25 quests with reloads, one reward per quest, no replay or forced grants',()=>{
 const c=game(),s=c.s;s.jump('dream');let coins=0;
 c.xpToNextLevel=l=>50*l;
 c.gainXP=n=>{c.xp+=n;c.p.xp+=n;if(c.p.xp>=50*c.p.level)c.p.xp-=50*c.p.level++};
 for(const q of s.stages){
  assert.equal(s.current().id,q.id);c.loadMap(s.ids[q.place]);s.accept(true);c.reload();
  if(q.id==='farm')s.practice('farm');
  if(q.id==='stone'){assert.equal(s.lesson()[0],'skills');c.p.skills.rock=1}
  for(let i=0;i<q.total;i++){
   if(q.id==='test'){
    let n=0;
    while(c.p.level<10){
     assert(++n<120);const m=c.mobs[0];m.alive=false;s.killed(m,'basic');
     if(n===70)c.reload();
    }
    assert.equal(n,79);
   }else if(['처치','돌'].includes(q.goal)){
    const m=c.mobs.find(x=>x.alive);assert(m);m.alive=false;s.killed(m,q.goal==='돌'?'rock':'basic');
   }else if(q.goal==='물약')s.healed();
   else if(q.id==='knife')assert(s.wearKnife(c.p.story.knifeUid));
   else if(q.id==='stat')s.practice(q.id);
   else if(q.id==='gear'){
    const uid=c.p.story.blades[1];
    c.p.gear.equipped.blade=uid;s.practice('gear',uid);
   }
   else {[c.p.x,c.p.y]=s.target();s.talk()}
   assert.equal(c.p.story.count,i+1,q.id);
   if(i===0)c.reload();
  }
  s.complete();c.reload();
  for(let i=0;c.p.story.status==='training';i++){
   assert(i<200);const m=c.mobs[0];m.alive=false;s.killed(m,'basic');
   if(i===0)c.reload();
  }
  coins+=5*q.lv;assert.equal(c.p.coins,coins);assert(c.p.story.history[q.id]);
 }
 assert.equal(s.stages.length,25);assert.equal(c.p.level,10);assert.equal(s.exit(),c.JOB_GATE);assert.equal(c.xp,2252);assert.equal(c.p.gear.inventory.length,3);assert(c.p.gear.claimed['story.knife']);assert(c.p.gear.claimed['story.leonBlades']);
 s.jump('dream');s.accept();s.complete();assert.equal(c.p.coins,coins);assert.equal(c.xp,2252);
 const fresh=game();fresh.s.jump('knife');fresh.s.complete(true);assert.equal(fresh.p.coins,0);assert(!fresh.p.story.history.knife);assert.equal(fresh.p.gear,undefined);
});

function tutorial(c){
 const make=()=>({style:{top:''},setAttribute(){},children:[{},{},{},{}]});
 const guide=make();
 Object.assign(c,{Story:c.s,StoryPrologue:c.pro,window:{},document:{createElement:()=>make(),body:{append(el){if(el.id==='leaf-guide')guide.panel=el}}},
  bindings:{talk:'Space',dropThrough:'Down',basic:'X',rock:'Z'},controlOnKey:k=>Object.keys(c.bindings).find(id=>c.bindings[id]===k),
  W:1280,fieldArtScale:{player:.85},time:0,ctx:new Proxy({translate:(x,y)=>{guide.anchor=[x,y]},rotate:r=>{guide.angle=r}},{get:(o,k)=>o[k]??(()=>{})})});
 c.guide=guide;
 const t=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/tutorial.js','utf8')+';StoryTutorial',c);
 return ()=>{t.frame();return guide.panel.hidden?null:guide.panel.children.slice(1,3).map(x=>x.textContent)};
}
test('guide distinguishes a house door from the F8 return point',()=>{
 const c=game(),frame=tutorial(c);c.s.jump('dream',true);c.p.story.prologue='walk';c.p.x=456;assert.equal(frame()[1],'방향키로 움직이세요.');c.p.x=1756;
 assert.deepEqual(frame(),['Down','엘리나의 집 입장']);
 c.p.x-=140;assert.deepEqual(frame(),['→','엘리나의 집 입구로 이동']);
 c.loadMap(c.s.ids.home);c.p.x=c.s.marker();assert.deepEqual(frame(),['Space','엘리나와 대화']);
});
test('hunting guide stops after learning rock while wrong attacks retain their feedback',()=>{
 const c=game(),frame=tutorial(c);c.s.jump('stone');c.s.accept();c.p.skills.rock=1;
 c.s.summon(c.p.x+1);c.mobs=c.mobs.filter(m=>m.source==='debug');assert.equal(frame(),null);
 c.s.summon(725,false,'story');assert.equal(frame(),null);
 c.p.skills.rock=0;assert.match(frame()[1],/돌 던지기/);c.p.skills.rock=1;
 const hints=[];c.msg=x=>hints.push(x);c.s.killed(c.mobs.at(-1),'basic');
 assert.equal(c.p.story.count,0);assert.match(hints.at(-1),/돌 던지기/);
 c.s.jump('grass');c.s.accept();c.s.killed(c.mobs[0],'rock');assert.match(hints.at(-1),/기본 공격/);
});
test('the black leaf stays at one interaction point across saves',()=>{
 const c=game(),s=c.s;s.jump('ash');const x=s.marker();s.accept();
 assert.equal(x,s.target()[0]);c.p.x=x;s.talk();c.reload();
 assert.equal(c.p.story.count,1);assert.equal(s.marker(),x);s.complete();c.reload();
 assert.equal(c.p.story.raidEnd,'ash');assert.equal(s.current().id,'rage');
 assert.equal(c.p.story.items.filter(item=>item==='검은 잎').length,1);
});
test('raid maps use the village backdrop without replacing the normal shop',()=>{
 const c=game();c.SunleafVillage={};const maps=[];c.StoryField.shopFor=id=>id==='village'?{target:'duncan'}:null;
 c.s.register(maps);
 for(const id of ['village','fire','ruins'])assert.equal(maps[c.s.ids[id]].villageArt,c.SunleafVillage);
 assert.equal(maps[c.s.ids.village].shop.target,'duncan');assert.equal(maps[c.s.ids.fire].shop,undefined);
 assert.equal(maps[c.s.ids.camp].villageArt,undefined);
});
test('farewell camera, dialogue cancellation and report survive reload',async()=>{
 const c=game();c.s.jump('farewell');let steps,report;
 const node={append(){},style:{}};
 Object.assign(c,{Story:c.s,window:{},document:{getElementById:()=>node,createElement:()=>node,addEventListener(){}},
  matchMedia:()=>({matches:true}),leafSound:{storyBus:()=>null},performance:{now:()=>200},
  action:null,StoryEvents:{play:list=>{steps=list;return Promise.resolve('complete')}},
  StoryDialogue:{open:(q,mode,done)=>{report=done}}});
 const raid=c.StoryRaid=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/raid.js','utf8')+';StoryRaid',c);
 raid.tick();await new Promise(resolve=>setImmediate(resolve));
 assert(steps.some(s=>s.type==='focus'&&s.x===c.s.marker()));assert(c.p.story.seenFire);
 c.reload();c.s.converse();raid.line(1);assert.equal(raid.phase(),'heart');
 raid.line(-1);assert.equal(raid.phase(),'fire');assert.equal(c.s.current().id,'farewell');
 c.s.converse();report();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(c.s.current().id,'ash');assert.equal(c.p.map,c.s.ids.ruins);assert.equal(c.s.exit(),undefined);
 assert(steps.some(s=>s.type==='fade'&&s.opacity===1));assert.equal(c.p.story.raidEnd,undefined);
});
test('crystal reveal survives reload, skips safely and cannot pay twice',async()=>{
 for(const ending of ['complete','skip','cancel','switched']){
  const c=game(),s=c.s;let result,report,plays=0,sounds=0;
  Object.assign(c,{Story:s,action:null,window:{},leafSound:{play(){sounds++}},
   ctx:new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(obj,k)=>obj[k]??(()=>{})}),
   StoryEvents:{play(steps){
    plays++;const cue=steps.find(step=>step.type==='actor');
    assert.equal(steps[1].x,725);
    for(const u of [0,.1,.21,.29,.8,1]){cue.update(u);fx.draw()}
    return new Promise(resolve=>result=resolve);
   }},StoryDialogue:{open(q,mode,done){assert.equal(mode,'report');report=done}}});
  const fx=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/crystal.js','utf8')+';StoryCrystal',c);
  s.jump('boss');c.p.level=10;s.accept();s.killed(c.mobs[0],'basic');c.reload();
  assert.equal(c.p.story.crystalX,725);
  c.action={};fx.aftermath();assert.equal(plays,0);c.action=null;
  fx.aftermath();fx.aftermath();assert.equal(plays,1);assert.equal(sounds,1);
  if(ending==='switched')c.reload();
  result(ending==='switched'?'complete':ending);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(c.p.coins,0);assert.equal(c.xp,0);
  if(['cancel','switched'].includes(ending)){
   assert.equal(report,undefined);assert.equal(c.p.story.crystalX,725);continue;
  }
  assert.equal(c.p.story.crystalX,undefined);assert.equal(typeof report,'function');
  c.reload();fx.aftermath();assert.equal(plays,1);report();assert.equal(c.p.coins,0);
  s.converse();report();report();assert.equal(c.p.coins,45);assert.equal(c.xp,0);
  assert.equal(s.current().id,'gate');assert.equal(s.exit(),s.ids.camp);
 }
});
test('completed camp links to the crossroads and the original mentor rooms across reloads',()=>{
 const c=game(),s=c.s,ui={};
 Object.assign(c,{Story:s,ROUTES:{},ROUTE_FIELDS:{},MENTORS:{},bindings:{talk:'E',dropThrough:'S'},
  $:id=>ui[id]??={dataset:{}},inAdvancementRoom:()=>false,KING_COURT:201,KING_LOBBY:202,
  kingFight:null,PORTAL_X:430,closeMenu(){c.menuOpen=false},openMenu(name){c.menuOpen=name},fighterImage(){}});
 c.MAPS[c.JOB_GATE]={name:'갈림길',width:1400,min:10};
 for(const job of ['warrior','mage','archer','fighter']){
  c.MENTORS[job]={name:job+'교관'};
  c.ROUTES[job]=c.MAPS.push({room:true,job,name:job,width:2450,min:10})-1;
  c.ROUTE_FIELDS[job]=[c.MAPS.push({job,name:job+'수련장',min:10,width:4000})-1];
 }
 s.jump('gate');assert(!s.finished());assert(!s.routeBoard(c.MAPS[c.JOB_GATE]));
 s.accept();s.complete();const receipt=JSON.stringify(c.p.story.history);
 assert(s.finished());s.board();assert.equal(ui.questProgress.value,s.stages.length);assert.equal(s.exit(),c.JOB_GATE);
 c.loadMap(c.JOB_GATE);c.reload();assert.equal(c.p.map,c.JOB_GATE);
 assert(s.routeBoard(c.MAPS[c.p.map]));assert.match(ui.questText.textContent,/S/);
 for(const job of Object.keys(c.ROUTES)){
  c.p.job=null;c.loadMap(c.ROUTES[job]);c.reload();
  assert.equal(c.p.map,c.ROUTES[job]);assert(s.routeBoard(c.MAPS[c.p.map]));
  assert.equal(ui.questTitle.textContent,'1차 전직 상담');
  assert.match(ui.questText.textContent,/교관 가까이에서 E/);
  c.p.job=job;c.reload();assert(s.routeBoard(c.MAPS[c.p.map]));
  assert(ui.questText.textContent.includes(job+'수련장'));
  c.loadMap(c.ROUTE_FIELDS[job][0]);c.reload();
  assert(!s.routeBoard(c.MAPS[c.p.map]));assert.equal(c.p.map,c.ROUTE_FIELDS[job][0]);
  assert.equal(JSON.stringify(c.p.story.history),receipt);assert.equal(c.p.coins,50);
 }
});
const gameRoot=process.env.LEAF_TEST_DIST;
test('patched portal functions support the round trip and keep the old route for other saves',{skip:!gameRoot},()=>{
 const c=game(),s=c.s;
 const path=require('node:path');
 let src=fs.readFileSync(path.join(gameRoot,'game.js'),'utf8');
 for(const [file,from,to] of require('./rules.json'))if(file==='game.js'){
  assert.equal(src.split(from).length,2,from);src=src.replace(from,()=>to);
 }
 const functions=['previousMapIndex','nextMapIndex','interactPortal','travelPortal','enterJobRoute'].map(name=>{
  const i=src.indexOf('function '+name+'(');assert(i>=0);return src.slice(i,src.indexOf('\n}',i)+2)
 });
 Object.assign(c,{Story:s,StoryPrologue:c.pro,ROUTES:{},ROUTE_FIELDS:{},inAdvancementRoom:()=>false,
  KING_COURT:201,KING_LOBBY:202,kingFight:null,PORTAL_X:430,
  closeMenu(){c.menuOpen=false},openMenu(name){c.menuOpen=name},fighterImage(){}});
 vm.runInNewContext(functions.join('\n'),c);
 c.MAPS[c.JOB_GATE]={name:'갈림길',width:1400,min:10};
 c.SkyTrial={hall:{},ridge:{}};s.installPaths(c.MAPS);
 c.p.map=c.JOB_GATE;assert.equal(c.previousMapIndex(),2);
 s.jump('gate');s.accept();s.complete();
 for(const job of ['warrior','mage','archer','fighter']){
  c.ROUTES[job]=c.MAPS.push({room:true,job,name:job,width:2450,min:10})-1;
  c.p.x=c.WORLD-150;assert(c.travelPortal());assert.equal(c.p.map,c.JOB_GATE);
  c.p.x=430;assert.equal(c.travelPortal(),false);assert(!c.menuOpen);
  c.p.x=1060;assert.equal(c.travelPortal(),false);
  c.p.x=c.WORLD-150;assert(c.travelPortal());assert.equal(c.p.map,s.ids.ridge);
  c.reload();assert.equal(c.p.map,s.ids.ridge);assert(!c.enterJobRoute(job));c.menuOpen='leon';
  assert(c.enterJobRoute(job));assert.equal(c.p.map,c.ROUTES[job]);assert(!c.p.job);
  c.p.x=90;assert(c.travelPortal());assert.equal(c.p.map,s.ids.ridge);
  c.p.x=90;assert(c.travelPortal());assert.equal(c.p.map,c.JOB_GATE);
  c.p.x=90;assert(c.travelPortal());assert.equal(c.p.map,s.ids.camp);
  c.reload();assert.equal(c.p.map,s.ids.camp);assert.equal(c.p.coins,50);
 }
});

test('Duncan grants a distinct UID once, replay and practice cannot finish it',()=>{
 const c=game(),s=c.s;s.jump('knife');
 c.StoryDialogue={open(q,mode,finish){finish()}};
 s.converse(true);s.accept();assert.equal(c.p.gear,undefined);
 c.p.gear={version:1,inventory:[{itemId:'iron_dagger',uid:'old'}]};
 s.converse();const uid=c.p.story.knifeUid;assert(uid&&uid!=='old');
 assert.equal(c.p.gear.equipped.blade,null);
 s.practice('knife');assert(!s.wearKnife('old'));assert.equal(c.p.story.count,0);
 s.restart();s.converse();c.reload();s.converse(true);
 assert.equal(c.p.gear.inventory.length,2);assert.equal(c.p.story.knifeUid,uid);
 assert(s.wearKnife(uid));c.reload();assert.equal(c.p.story.count,1);
 assert.equal(c.p.gear.equipped.blade,uid);
 s.converse();assert.equal(c.p.coins,15);assert.equal(c.p.gear.inventory.length,2);
 assert(s.wearKnife(uid));assert.equal(c.p.gear.equipped.blade,null);
});
test('legacy practice needs manual equip, receipts only backfill once',()=>{
 const c=game();c.s.jump('knife');Object.assign(c.p.story,{status:'active',count:1});
 c.reload();assert.equal(c.p.story.count,0);assert(c.p.story.knifeUid);
 const old=game();old.s.jump('flower');old.p.story.history.knife={xp:30,coins:15};
 old.reload();old.reload();assert.equal(old.p.gear.inventory.length,1);
 assert.equal(old.p.gear.equipped.blade,null);assert.equal(old.p.coins,0);assert.equal(old.xp,0);
 old.p.gear.inventory=[];old.reload();assert.equal(old.p.gear.inventory.length,0);
});
test('full bag retries and unsupported gear is preserved',()=>{
 const c=game();c.s.jump('knife');c.p.gear={version:2,inventory:[]};
 c.s.accept(true);assert.equal(c.p.gear.version,2);assert.equal(c.p.story.status,'ready');
 c.p.gear={version:1,inventory:Array.from({length:50},(_,i)=>({uid:String(i),itemId:'cotton_gloves'}))};
 c.s.accept(true);assert.equal(c.p.story.status,'ready');assert(!c.p.gear.claimed['story.knife']);
 c.p.gear.inventory.pop();c.s.accept(true);assert.equal(c.p.story.status,'active');assert(c.p.story.knifeUid);
});
test('equipment button rejects stale slots, closes on manual wear and shows saved blade',()=>{
 const c=game();c.s.jump('knife');c.s.accept(true);
 const noop=()=>{},node=()=>({children:[],append(...xs){this.children.push(...xs)},classList:{add:noop},querySelector:()=>({remove:noop})});
 let panel,closed=false,row;
 const tileName={},tile={querySelector:()=>tileName,classList:{add:noop}};
 const details={querySelector:sel=>sel==='.equip-tile.weapon'?tile:node(),prepend(x){panel=x;x.isConnected=true}};
 Object.assign(c,{keyboardRows:[],renderExtraSlots:noop,quickButtons:[{cloneNode:()=>({...node(),dataset:{}})}],
  document:{createElement:node},$:id=>id==='extraQuickbar'?node():details,updateExtraSlots:noop,
  characterTab:'Equipment',inventoryTab:'장비',refreshCharacter:noop,refreshInventory:noop,
  renderInventoryItem(...args){row=args},openMenu:noop,refreshMenus:noop,closeMenu(){closed=true;panel.isConnected=false}});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/lessons.js','utf8'),c);
 c.refreshCharacter();assert.equal(panel.children.length,1);
 const click=panel.children[0].onclick;
 c.activeCharacterSlot=1;click();assert.equal(c.p.story.count,0);assert(!closed);
 c.activeCharacterSlot=0;click();assert(closed);click();assert.equal(c.p.story.count,1);
 c.reload();c.refreshCharacter();c.refreshInventory();
 assert.equal(tileName.textContent,'무쇠 단검');assert.equal(row[2],'착용 중');
 assert.equal(panel.children[0].textContent,'해제');panel.children[0].onclick();
 assert.equal(c.p.gear.equipped.blade,null);
});
function take(c,m){
 c.p.x=m.x;c.p.y=m.base??m.y??574;
 c.s.pickup();c.s.collectField(.7);
}
test('only eligible field kills pay once per objective across reset, reload and replay',()=>{
 const c=game(),s=c.s;
 c.StoryField.monsterId=()=> 'grass_slime';
 vm.runInContext('Math.random=()=>0',c);
 s.jump('grass');s.accept();
 const kill=kind=>{const m=c.mobs.find(m=>m.alive);m.alive=false;s.killed(m,kind);take(c,m);return m};
 kill('rock');assert.equal(c.p.coins,0);
 const dead=kill('basic');assert.equal(c.p.coins,1);assert.equal(c.p.gear.inventory[0].itemId,'sprout_slime_cap');
 s.killed(dead,'basic');assert.equal(c.p.coins,1);
 s.restart();s.accept();c.reload();kill('basic');assert.equal(c.p.coins,1);
 for(let i=0;i<4;i++)kill('basic');
 assert.equal(c.p.coins,5);s.complete();assert.equal(c.p.coins,10);
 s.jump('grass');s.accept();kill('basic');assert.equal(c.p.coins,10);
});
test('real boss guarantees amethyst fang, debug boss pays nothing',()=>{
 const c=game(),s=c.s;c.StoryField.monsterId=()=> 'corrupted_crystal_slime';
 s.jump('boss');s.accept();s.summon(900,true);
 const debug=c.mobs.at(-1);debug.alive=false;s.killed(debug,'basic');assert.equal(c.p.coins,0);
 const boss=c.mobs[0];boss.alive=false;s.killed(boss,'basic');take(c,boss);
 assert(c.p.coins>=15&&c.p.coins<=25);assert.equal(c.p.gear.inventory[0].itemId,'amethyst_fang');
});
test('all seven live species and quest routes pay the configured drops on a winning roll',()=>{
 const c=game(),s=c.s;
 const field=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/maps/story-field.js','utf8')+';StoryField',{});
 c.StoryField.monsterId=field.monsterId;
 vm.runInContext('Math.random=()=>0',c);
 const expected=['sprout_slime_cap','farm_pants','windleaf_tunic','jade_training_gloves','redcap_boots','starlight_cape','amethyst_fang'];
 const ids=['grass','stone','rage','skill','hunt','test','boss'];
 for(const [i,id] of ids.entries()){
  s.jump(id);s.accept();c.p.skills.rock=1;
  const m=c.mobs[0];m.alive=false;s.killed(m,s.current().goal==='돌'?'rock':'basic');
  take(c,m);c.reload();assert.equal(c.p.gear.inventory[i].itemId,expected[i]);
 }
 assert.equal(c.p.coins,28);assert.equal(c.p.gear.collection.length,7);
});

test('Leon hunts retain XP across restarts and honor already completed legacy objectives',()=>{
 const c=game(),s=c.s;s.jump('patrol');s.accept(true);
 const kill=()=>{const m=c.mobs[0];m.alive=false;s.killed(m,'basic');s.killed(m,'basic')};
 kill();assert.equal(c.xp,2);c.reload();s.restart();s.accept(true);kill();assert.equal(c.xp,2);
 kill();assert.equal(c.xp,4);
 for(const [id,count,total] of [['hunt',15,50],['test',3,0],['hunt',12,12]]){
  s.jump(id);Object.assign(c.p.story,{status:'active',count});delete c.p.story.leonVersion;
  c.reload();assert.equal(c.p.story.count,total);
 }
 s.jump('gate');c.p.level=9;c.reload();assert.equal(c.p.story.status,'training');assert.equal(c.p.story.afterTraining,'gate');
});

test('camp re-hunts survive reload, award only missing gear, and return to camp',()=>{
 const c=game(),s=c.s;c.closeMenu=()=>{};
 c.StoryField.monsterId=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/maps/story-field.js','utf8')+';StoryField',{}).monsterId;
 s.jump('gate');s.accept();s.complete();
 const before=c.p.coins;
 for(const row of c.LeafEquipment.huntDrops()){
  assert(s.canHunt(row.itemId));s.revisit(row.itemId);c.reload();
  assert.equal(c.p.map,s.ids[row.scene]);assert.equal(s.exit(),s.ids.camp);
  const kill=()=>{const m=c.mobs[0];m.alive=false;s.killed(m,'basic');s.killed(m,'basic');take(c,m)};
  if(!row.boss){vm.runInContext('Math.random=()=>.99',c);kill();assert(c.mobs.length)}
  vm.runInContext('Math.random=()=>0',c);kill();c.reload();assert.equal(c.mobs.length,0);
  assert(c.p.gear.collection.includes(row.itemId));c.loadMap(s.exit());assert(!s.canHunt(row.itemId));
  assert.equal(c.p.coins,before);assert(s.finished());assert.equal(s.exit(),c.JOB_GATE);
 }
 assert.equal(c.p.gear.inventory.length,7);
});
test('farm loan appears once after dialogue and survives reload until report',()=>{
 const c=game(),s=c.s;s.jump('farm');assert(!c.p.story.hoeIssued);
 c.StoryDialogue={open(q,mode,done){assert.equal(mode,'offer');done()}};
 s.converse();c.reload();assert(c.p.story.hoeIssued);assert.equal(s.lesson()[0],'inventory');
 s.practice('farm');c.reload();assert(c.p.story.hoe);c.p.story.count=5;s.complete();
 assert(!c.p.story.hoeIssued);assert(!c.p.story.hoe);
});
test('guidance tracks movement, remapped actions, harvest steps and reporting across reloads',()=>{
 const c=game(),s=c.s,frame=tutorial(c);
 Object.assign(c.bindings,{talk:'E',inventory:'I',left:'A',right:'D',jump:'W'});
 s.jump('farm');c.p.x=200;assert.deepEqual(frame(),['D','베론과 대화']);
 s.accept(true);assert.deepEqual(frame(),['I','인벤토리 → 장비 → 호미 더블 클릭']);
 s.practice('farm');c.reload();assert.deepEqual(frame(),['D','당근 근처로 이동']);
 for(let n=0;n<5;n++){
  [c.p.x,c.p.y]=s.target();assert.deepEqual(frame(),['E','당근 뽑기']);s.talk();
 }
 c.reload();assert.deepEqual(frame(),['A','베론에게 보고']);
 c.p.x=s.marker();assert.deepEqual(frame(),['E','베론에게 보고']);
 s.jump('fruit');s.accept();c.p.x=758;c.p.y=574;assert.equal(frame()[0],'W');
 c.p.y=457;assert.deepEqual(frame(),['E','열매 따기']);
});
test('NPC guidance gives contextual advice without advancing quests or paying twice',()=>{
 const c=game(),s=c.s;let tip;
 c.StoryDialogue={open(q,mode,finish,guide){assert.equal(mode,'guide');tip=guide;finish()}};
 s.jump('stone');s.accept();c.p.skills.rock=0;s.converse();assert.match(tip,/돌 던지는 법/);assert.match(s.brief(s.current(),'guide'),/스킬창/);
 c.bindings.rock='R';c.p.skills.rock=1;c.p.story.count=1;s.converse();assert.match(tip,/4마리/);assert.doesNotMatch(tip,/키로/);assert.match(s.brief(s.current(),'guide'),/R.*1 \/ 5/);
 s.jump('patrol');c.xpToNextLevel=l=>l*50;s.accept();
 assert.match(s.brief(s.current(),'offer'),/30.*75 EXP.*25 코인/);
 c.p.story.count=24;s.converse();assert.match(tip,/6마리/);
 c.p.story.count=30;s.complete();c.p.xp=218;c.reload();const before=JSON.stringify(c.p);
 s.converse();assert.doesNotMatch(tip,/마리|레벨/);assert.equal(s.instruction(),'6레벨 달성하기');
 assert.equal(JSON.stringify(c.p),before);
});

test('all five flowers are supported, final weave requires the bank, Robin calls before the rise',async()=>{
 const c=game(),s=c.s;s.jump('flower');s.accept();
 const ledges=c.MAPS[c.p.map].platforms;
 let steps,met=false;
 Object.assign(c,{W:1280,action:null,StoryDialogue:{open(q,mode,done){
  if(q.id==='flower'){assert.equal(mode,'report');done()}else met=q.id==='alarm'
 }},StoryEvents:{play(list){steps=list;return Promise.resolve('complete')}}});
 c.StoryActors=vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8')+';StoryActors',c);
 for(let i=0;i<5;i++){
  const [x,y]=s.flowerPath[i];
  if(i)assert(ledges.some(b=>b.y===y&&x>b.x&&x<b.x+b.w));
  c.p.x=x;c.p.y=y;s.talk();c.reload();
 }
 c.p.x=s.marker();c.p.y=174;s.talk();assert.equal(s.current().id,'flower');
 c.p.y=574;c.p.vy=0;s.talk();
 assert.equal(c.p.story.actorCue,'alarm');
 const order=steps.map(r=>r.art||r.who).filter(Boolean);
 assert.deepEqual([...order],['sleep','sleep','로빈','wake','rise','standing']);
 await new Promise(resolve=>setImmediate(resolve));assert(met);
 s.accept();s.complete();assert.equal(s.portalX(),150);assert.equal(s.exit(),s.ids.fire);
});
test('field pickups show all three rewards and never double-credit on collection',()=>{
 const c=game(),s=c.s;
 c.StoryField.monsterId=()=> 'grass_slime';
 let coins=0,labels=0;
 const log=[];c.LeafHuntLog={push:t=>log.push(t),sync(){}};
 c.PrologueParts={huntSlots:[{}, {name:'풀방울 새싹모자'}]};
 c.Image=class{naturalWidth=30};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/materials.js','utf8'),c);
 Object.assign(c,{W:1280,floats:[],ctx:new Proxy({},{get:()=>()=>{}}),
  drawDroppedCoin(){coins++},round(){},text(){labels++}});
 vm.runInContext('Math.random=()=>0',c);s.jump('grass');s.accept();
 const m=c.mobs[0];m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
 c.p.x=m.x;c.p.y=574;
 s.collectField(.4);s.drawField();assert.equal(coins,1);assert.equal(labels,0);
 for(let i=0;i<300;i++)s.collectField(1/60);
 assert.equal(c.p.coins,0);assert.equal(c.p.gear.inventory.length,0);assert(!c.p.loot);assert.deepEqual(log,[]);
 c.p.y=457;s.pickup();s.collectField(.25);assert.equal(c.p.coins,0);
 c.p.y=574;s.pickup();s.collectField(.1);assert.deepEqual(log,[]);
 assert.equal(c.p.coins,0);s.collectField(.14);
 assert.equal(c.p.story.materials.dew_jelly,1);assert(!c.p.loot);assert.equal(c.p.coins,1);assert.equal(c.p.gear.inventory.length,1);
 const before=JSON.stringify(c.p);take(c,m);
 assert.equal(c.floats.length,0);
 assert.deepEqual(log,['코인 1원을 획득하였습니다.','새잎 젤리를 획득하였습니다.','풀방울 새싹모자를 획득하였습니다.']);
 assert.equal(JSON.stringify(c.p),before);
 s.drawField();assert.equal(coins,1);
});
test('Leon hunts distribute each replacement over separate reachable homes',()=>{
 const c=game(),s=c.s;
 c.spawn=(x,y=c.GROUND)=>({x,y,base:y,home:x,alive:true});
 for(const [id,n] of Object.entries({patrol:8,drill:9,hunt:10,watch:11,test:12})){
  s.jump(id);s.accept();
  for(let i=0;i<20;i++){
   const left=id==='drill'?20-i:n;
   assert.equal(c.mobs.length,Math.min(n,left));
   if(left>=n)assert(new Set(c.mobs.map(m=>m.base)).size>=4);
   for(const m of c.mobs)for(const b of c.mobs)if(m!==b&&m.base===b.base)assert(Math.abs(m.home-b.home)>=145);
   const m=c.mobs[0];c.p.x=m.x;c.p.y=m.y;m.alive=false;s.killed(m,'basic');
  }
 }
});
test('after reporting a hunt, further training still drops loot once per actual kill',()=>{
 const c=game(),s=c.s;c.StoryField.monsterId=()=> 'grass_slime';
 vm.runInContext('Math.random=()=>0',c);s.jump('patrol');s.accept();c.p.story.count=30;s.complete();
 const m=c.mobs[0],before=c.p.coins;m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
 take(c,m);assert.equal(c.p.coins,before+2);assert.equal(c.p.gear.inventory.length,1);
});

test('grove accepts any flower without prescribing a route, even after reloading',()=>{
 const c=game(),s=c.s,frame=tutorial(c),p=c.p;
 Object.assign(c.bindings,{jump:'W',left:'A',right:'D',dropThrough:'S',talk:'E'});
 s.jump('flower');s.accept();p.x=800;p.y=574;p.vy=0;
 assert.deepEqual(frame(),['E','별꽃 가까이에서 따기']);
 for(const i of [2,0,4,1,3]){
  [p.x,p.y]=s.flowerPath[i];
  assert.deepEqual(frame(),['E','별꽃 따기']);s.talk();
  p.story=JSON.parse(JSON.stringify(p.story));s.restore();s.arrive();
 }
 assert.equal(p.story.count,5,JSON.stringify([p.x,p.y,frame()]));
 assert.deepEqual(frame(),['S','1층 냇가로 내려가기']);
});
test('route stops on arrival, even for the last monster overhead, then resumes for the report',()=>{
 const c=game(),s=c.s,frame=tutorial(c);
 s.jump('drill');c.loadMap(s.ids.wind);
 assert.match(frame()[1],/레온의 수련장 입구/);
 c.loadMap(s.ids.training);assert.match(frame()[1],/레온과 대화/);s.accept(true);
 c.mobs=[{source:'story',storyMob:true,alive:true,x:1080,y:164,base:164}];
 c.p.story.count=19;c.guide.anchor=null;
 for(const x of [220,790,1080]){c.p.x=x;assert.equal(frame(),null)}
 c.p.y=164;assert.equal(frame(),null);assert.equal(c.guide.anchor,null);
 c.reload();assert.equal(frame(),null);
 c.p.y=574;c.p.story.count=20;assert.match(frame()[1],/레온에게 보고/);
});

test('hunt receipts follow the actual kill and omit the old central reward toast',()=>{
 const c=game(),s=c.s,lines=[],toasts=[];
 c.msg=t=>toasts.push(t);c.LeafHuntLog={sync(){},push:t=>lines.push(t)};
 c.StoryField.monsterId=()=> 'grass_slime';
 c.PrologueParts={slots:[{},{},{},{name:'농부의 바지'}]};
 vm.runInContext('Math.random=()=>0',c);s.jump('patrol');s.accept(true);
 const m=c.mobs[0];m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
 assert.deepEqual(lines,['경험치 2를 획득하였습니다.']);take(c,m);
 assert.deepEqual(lines,['경험치 2를 획득하였습니다.','코인 2원을 획득하였습니다.','농부의 바지를 획득하였습니다.']);
 assert(!toasts.some(t=>/코인|EXP|획득/.test(t)));
});
test('quickbar log keeps three newest lines, independent timers and character isolation',()=>{
 const c=game(),timers=[];
 tutorial(c);
 let feed;
 c.setTimeout=(fn,ms)=>{assert.equal(ms,200);timers.push(fn);return 1};
 c.clearTimeout=()=>{timers.length=0};
 c.matchMedia=()=>({matches:false,addEventListener(){}});
 c.document.getElementById=()=>({prepend(node){feed=node}});
 c.document.createElement=()=>({
  list:[],setAttribute(){},append(row){this.list.push(row)},replaceChildren(){this.list=[]},
  get childElementCount(){return this.list.length},get firstElementChild(){return this.list[0]},
  remove(){feed.list=feed.list.filter(row=>row!==this)},
  animate(_,opts){assert.equal(opts.delay,3000);assert.equal(opts.duration,850);return this.fade={}}
 });
 const log=c.window.LeafHuntLog;
 log.push('XP');const first=feed.list[0];
 log.push('coin');log.push('gear');
 assert.equal(feed.list.length,1);
 timers.shift()();timers.shift()();
 assert.deepEqual(feed.list.map(r=>r.textContent),['XP','coin','gear']);
 log.push('seed');timers.shift()();
 first.fade.onfinish();
 assert.deepEqual(feed.list.map(r=>r.textContent),['coin','gear','seed']);
 feed.list[0].fade.onfinish();
 assert.deepEqual(feed.list.map(r=>r.textContent),['gear','seed']);
 log.push('pending');c.activeCharacterSlot++;log.sync();
 assert.equal(feed.list.length,0);assert.equal(timers.length,0);
});

test('Robin gives only one farm pair across five kills, reload, restart and the Duncan lesson',()=>{
 for(const roll of [0,.99]){
  const c=game(),s=c.s;
  c.StoryField.monsterId=()=> 'grass_slime';
  vm.runInContext('Math.random=()=>'+roll,c);
  s.jump('stone');s.accept(true);c.p.skills.rock=1;
  const kill=kind=>{
   const m=c.mobs.find(m=>m.alive);
   m.alive=false;s.killed(m,kind);s.killed(m,kind);take(c,m);
  };
  kill('basic');assert.equal(c.p.story.count,0);assert(!c.p.gear?.inventory?.length);
  kill('rock');
  const uid=c.p.gear.inventory[0].uid;
  c.reload();s.restart();s.accept(true);
  for(let i=0;i<5;i++){
   kill('rock');assert.equal(c.p.story.count,i+1);
   assert.equal(c.p.gear.inventory.length,1);assert.equal(c.p.gear.inventory[0].itemId,'farm_pants');
   if(i===1)c.reload();
  }
  s.complete();assert.equal(s.current().id,'heal');
  c.loadMap(s.ids.village);s.accept(true);s.healed();s.complete();c.reload();
  assert.equal(s.current().id,'miaMana');c.p.x=s.marker();s.accept(true);
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
  assert(c.LeafConsumables.buy('mp_potion',1,0).ok);
  assert(c.LeafConsumables.use('mp_potion',0).ok);s.complete();
  assert.equal(s.current().id,'knife');s.accept(true);assert(s.wearKnife(c.p.story.knifeUid));s.complete();
  assert.equal(s.current().id,'veronTrade');assert.equal(s.current().total,3);
  s.accept(true);c.reload();s.restart();s.accept(true);
  assert.deepEqual([...c.p.story.saleIds],[uid]);
  assert.equal(c.p.gear.inventory.filter(r=>r.itemId==='farm_pants').length,1);
  assert(c.p.coins>=1);
  c.Story=s;vm.runInContext(fs.readFileSync(__dirname+'/dist/events/quest-log.js','utf8'),c);
  for(let n=0;n<=3;n++){
   c.p.story.count=n;
   const trade=c.LeafQuestLog.snapshot().quests.find(q=>q.id==='veronTrade');
   assert.deepEqual(Array.from(trade.objectives,o=>o.total),[1,1,1]);
   assert.deepEqual(Array.from(trade.objectives,o=>o.count),[+(n>0),+(n>1),+(n>2)]);
  }
 }
});
test('Mia teaches mana after healing and explains the spring before Duncan',()=>{
 const c=game(),s=c.s,modes=[];
 c.StoryActors={tick(){}};
 c.StoryDialogue={active:()=>false,open(q,mode,finish){modes.push(q.id+'-'+mode);finish()}};
 s.jump('heal');s.accept(true);s.healed();s.converse();
 assert.equal(s.current().id,'miaMana');s.converse();c.p.x=s.marker();
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
 assert(c.LeafConsumables.buy('mp_potion',1,0).ok);
 s.converse();assert.equal(s.current().id,'miaMana');
 c.p.mp=10;assert(c.LeafConsumables.use('mp_potion',0).ok);assert.equal(c.p.mp,100);
 s.converse();assert.equal(s.current().id,'knife');
 assert.deepEqual(modes,['heal-report','miaMana-offer','miaMana-guide','miaMana-report']);
});
test('new adventurer begins empty, discovers attacks on learning, and keeps customized keys',()=>{
 const c=game(),s=c.s;
 const source=fs.readFileSync(__dirname+'/dist/events/lessons.js','utf8');
 Object.assign(c,{quickConfig:{slots:['basic']},quickButtons:[],bindings:{talk:'Space',basic:'KeyX',rock:'KeyZ',potion:'KeyH'},
  controlOnKey:code=>Object.keys(c.bindings).find(x=>c.bindings[x]===code),swapBinding:(id,k)=>c.bindings[id]=k,
  updateExtraSlots(){},renderExtraSlots(){}});
 vm.runInContext(source.slice(source.indexOf('window.LeafHotbar=')),c);
 s.start();assert.equal(c.quickConfig.slots.length,0);assert.equal(c.bindings.talk,'Space');
 for(const key of ['basic','punch','rock','highJump','potion'])assert.equal(c.bindings[key],null);
 s.jump('grass');s.accept(true);assert.equal(c.bindings.basic,'KeyX');assert.equal(c.bindings.rock,null);
 c.bindings.basic='KeyB';c.LeafHotbar.learn('basic');assert.equal(c.bindings.basic,'KeyB');
 c.LeafHotbar.learn('rock');assert.equal(c.bindings.rock,null);
 assert.equal(c.bindings.pickup,'KeyZ');assert.equal(c.LeafHotbar.assigned('rock'),false);
 c.bindings.rock='KeyR';c.LeafHotbar.learn('rock');
 assert.equal(c.bindings.rock,'KeyR');assert.equal(c.LeafHotbar.assigned('rock'),true);
 assert.equal(c.bindings.pickup,'KeyZ');
});

test('hunt, training and codex visits never track an individual enemy or a jump',()=>{
 for(const id of ['grass','rage','patrol','skill','drill','hunt','watch','test','boss']){
  const c=game(),s=c.s,frame=tutorial(c);
  s.jump(id);s.accept(true);c.p.skills.rock=1;
  for(const y of [574,164,260,319,320,574]){
   c.p.y=y;c.mobs=[{source:'story',storyMob:true,alive:true,x:c.p.x,y,base:y}];
   assert.equal(frame(),null,id);assert.equal(c.guide.anchor,undefined);
  }
  c.p.story.status='training';c.p.story.count=s.current().total;assert.equal(frame(),null);
  c.p.story.huntTrip='trip';c.mobs[0].source='revisit';assert.equal(frame(),null);
  c.mobs=[];assert.match(frame()[1],/야영지/);
 }
});

test('crystal and training guide use screen height, with no hunting markers',()=>{
 const c=game(),frame=tutorial(c),s=c.s;
 for(const stage of ['test','drill','hunt']){
  delete c.p.helpSeen; // independently check the first prompt at each camera height
  s.jump(stage);c.p.y=164;frame();assert.equal(c.guide.panel.style.top,'64%');
  c.p.y=295;frame();assert.equal(c.guide.panel.style.top,'64%');
  c.p.y=370;frame();assert.equal(c.guide.panel.style.top,'');
  const map=c.MAPS[c.p.map];map.cameraTop=-800;s.camera.enter(map);
  c.p.y=-230;s.camera.tick(map,0);frame();assert.equal(c.guide.panel.style.top,'');
  s.accept();assert.equal(frame(),null);
 }
});

test('farm directions stay on the guide and never duplicate into the bottom toast',()=>{
 const c=game(),s=c.s,frame=tutorial(c),messages=[];
 c.msg=t=>messages.push(t);
 c.bindings.inventory='I';s.jump('farm');c.p.x=s.marker();
 c.StoryDialogue={open(q,mode,accept){assert.equal(mode,'offer');accept()}};
 s.talk();assert.deepEqual(frame(),['I','인벤토리 → 장비 → 호미 더블 클릭']);
 c.p.x=55;s.talk();s.practice('farm');
 for(let i=0;i<3;i++){[c.p.x,c.p.y]=s.target();s.talk()}
 assert.equal(c.p.story.count,3);assert.deepEqual(messages,[]);
});

test('expanded farm moves the guide before camera lift and restores it after tracking',()=>{
 const c=game(),frame=tutorial(c),s=c.s;
 s.jump('farm');const map=c.MAPS[c.p.map];map.highlands={};map.cameraTop=-720;
 s.camera.enter(map);c.p.y=205;frame();assert.equal(c.guide.panel.style.top,'64%');
 s.camera.tick(map,0);frame();assert.equal(c.guide.panel.style.top,'');
});

test('tall ledges give the bound down key and a downward arrow before lateral movement',()=>{
 const c=game(),s=c.s,frame=tutorial(c);
 Object.assign(c.bindings,{dropThrough:'V',talk:'E',jump:'J'});
 for(const id of ['farm','fruit']){
  s.jump(id);s.accept();if(id==='farm')s.practice('farm');
  const [x,y]=s.target();c.p.x=x+220;c.p.y=y-120;
  const label=s.current().goal+' 위치로 내려가기';
  assert.deepEqual(frame(),['V',label]);assert.equal(c.guide.angle,0);
  assert.equal(s.instruction(),'V · '+label);
  c.p.x=x;c.p.y=y;s.talk();
  c.p.y=150;c.p.x=1200;assert.equal(frame()[0],'V');assert.equal(c.guide.angle,0);
 }
 s.jump('heal');c.loadMap(s.ids.hill);
 c.p.x=900;c.p.y=160;assert.equal(frame()[0],'V');assert.equal(c.guide.angle,0);
 c.p.y=574;assert.match(frame()[1],/입구로 이동/);assert.match(s.instruction(),/오른쪽 포탈/);
});
test('Veron and Robin reports guide to the right gate, then hand off to Lumi and Mia',()=>{
 for(const [quest,next,gate,to,npc] of [
  ['grass','fruit',1660,'hill','루미'],['stone','heal',1610,'village','미아']
 ]){
  const c=game(),s=c.s;
  c.StoryTrial=c.StoryEvents={active:()=>false};
  c.StoryDialogue={active:()=>false,open(q,mode,done){assert.equal(mode,'report');done()}};
  s.jump(quest);s.accept(true);c.p.story.count=s.current().total;c.p.x=s.marker();
  assert.equal(s.exit(),undefined);
  s.converse();
  assert.equal(s.current().id,next);
  c.reload();
  const frame=tutorial(c),name=c.MAPS[s.ids[to]].name;
  c.bindings.dropThrough='V';
  assert.equal(s.exit(),s.ids[to]);assert.equal(s.portalX(),gate);
  assert.equal(s.instruction(),name+' · 오른쪽 포탈에서 V');
  assert.deepEqual(frame(),['→',name+' 입구로 이동']);assert.equal(c.guide.angle,-Math.PI/2);
  c.cam=c.WORLD-c.W;c.p.x=gate;
  assert.deepEqual(frame(),['V',name+' 입장']);assert.equal(c.guide.anchor[0],gate-c.cam);
  assert(s.useLocalPortal());assert.equal(c.p.map,s.ids[to]);
  assert.equal(s.exit(),undefined);assert.equal(s.current().npc,npc);
  assert.match(s.instruction(),new RegExp(npc+' 만나기'));
 }
});
test('fire fade waits for automatic arrival without advertising a phantom crossroads portal',()=>{
 const c=game(),s=c.s;s.jump('farewell');s.accept();s.complete();c.reload();
 assert.equal(s.exit(),undefined);assert.doesNotMatch(s.instruction(),/포탈|갈림길/);
 c.loadMap(s.ids.ruins);assert.match(s.instruction(),/검은 잎/);
});

test('Leon checks level, not kills, including immediate turn-in, reload and the old paid training state',()=>{
 const c=game(),s=c.s;
 let message;
 c.StoryDialogue={open(q,mode,done,guide){if(mode==='guide')message=guide;else done()}};
 s.jump('test');c.p.level=9;c.p.xp=449;
 c.gainXP=n=>{c.p.xp+=n;if(c.p.xp>=450){c.p.level++;c.p.xp-=450}};
 assert.equal(s.brief(s.current(),'offer'),'10레벨 달성하기');
 s.accept(true);c.reload();s.converse();
 assert.doesNotMatch(message,/마리|레벨|EXP/);
 assert.equal(s.instruction(),'10레벨 달성하기');assert.equal(c.mobs.length,12);
 s.complete();assert.equal(s.current().id,'test');
 const m=c.mobs[0];m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
 assert.equal(c.p.xp,3);assert.equal(c.p.level,10);assert.equal(c.mobs.length,0);
 c.reload();assert.match(s.instruction(),/레온에게 보고/);s.converse();
 assert.equal(s.current().id,'boss');assert.equal(c.p.coins,45);
 s.jump('test');c.p.level=10;s.accept();assert.equal(c.mobs.length,0);
 assert.match(s.instruction(),/레온에게 보고/);
 s.jump('test');Object.assign(c.p.story,{status:'training',count:70,afterTraining:'boss'});
 c.p.xp=449;c.reload();assert.equal(s.instruction(),'10레벨 달성하기');
 const last=c.mobs[0];last.alive=false;s.killed(last,'basic');
 assert.equal(s.current().id,'boss');assert.equal(c.p.coins,45);
});
test('crystal training grants its former report XP once across reloads and restarts',()=>{
 const c=game(),s=c.s;s.jump('test');c.xpToNextLevel=l=>50*l;
 Object.assign(c.p.story,{status:'active',count:69,xpKills:{test:69}});
 const kill=()=>{const m=c.mobs[0];m.alive=false;s.killed(m,'rock')};
 c.reload();kill();assert.equal(c.xp,139);assert.equal(c.mobs.length,12);
 s.restart();s.accept();c.reload();kill();assert.equal(c.xp,143);
 assert.equal(s.instruction(),'10레벨 달성하기');
});

test('the hero faces the speaker and inventory controls stay outside the spoken advice',()=>{
 const c=game(),s=c.s;let line;
 c.StoryDialogue={open(q,mode,done,tip){line=tip}};
 s.jump('gear');s.accept(true);
 for(const sign of [-1,1]){
  c.p.x=s.marker()+90*sign;c.p.dir=sign;s.talk();
  assert.equal(c.p.dir,-sign);assert.doesNotMatch(line,/마우스|클릭|공격력/);
  assert.match(s.brief(s.current(),'guide'),/마우스.*공격력.*더블 클릭/);
 }
 assert.match(s.brief({id:'veronTrade'},'offer'),/바지 한 벌 판매.*밀짚모자 구매.*장착/);
});
test('1280x720 crystal warnings lift 60px only over the visible Leon prompt',()=>{
 const c=game(),s=c.s,rects=[],lines=[],noop=()=>{};
 let hidden=false;
 Object.assign(c,{W:1280,bindings:{talk:'SPACE',jump:'↑'},StoryActors:{draw:()=>false,sprite:noop},
  StoryDialogue:{active:()=>hidden},StoryEvents:{active:()=>false},round:noop,ellipse:noop,
  text:(g,label,x,y)=>lines.push([x,y]),ctx:{save:noop,restore:noop,translate:noop,fillRect:(...r)=>rects.push(r)}});
 s.jump('boss');s.accept();
 const boss=vm.runInContext(fs.readFileSync(__dirname+'/dist/events/crystal.js','utf8')+';StoryCrystal',c);
 const m=c.mobs[0];
 for(const wave of [false,true]){
  function check(x,top){
   m.crystal={phase:'warn',wave,x,left:.5,duration:1};
   const before=JSON.stringify(m);
   s.scenery();rects.length=0;boss.draw();
   const cx=Math.max(c.cam+128,Math.min(c.cam+1152,x));
   assert.deepEqual(rects.slice(-2),[[cx-116,top,232,36],[cx-116,top+33,116,3]]);
   assert.deepEqual(lines.at(-1),[cx,top+23]);
   assert.equal(JSON.stringify(m),before);
  }
  c.cam=0;hidden=false;c.p.x=480;check(480,322);
  const half=(32+'레온 · 도움말  SPACE'.length*14)/2,left=480-half,right=480+half;
  assert.equal(s.crystalWarningTop(480,274),274);
  assert.equal(s.crystalWarningTop(480,376),376);
  assert.equal(s.crystalWarningTop(480,377),317);
  check(right+115,322);check(right+116,382);check(left-115,322);check(left-116,382);
  c.p.x=850;check(right+115,382);
  c.cam=350;check(180,322);
  hidden=true;check(480,382);assert.equal(s.crystalWarningTop(480,382),382);
 }
});

test('F8 replay of a paid crystal quest still levels through real kills without another report or bonus',()=>{
 const c=game(),s=c.s;
 s.jump('test');c.p.level=10;s.accept();s.complete();
 const receipt=JSON.stringify(c.p.story.history.test),coins=c.p.coins;
 s.jump('test');s.accept();c.p.story.xpKills.test=69;c.p.xp=442;
 c.xpToNextLevel=l=>50*l;
 c.gainXP=n=>{c.p.xp+=n;if(c.p.xp>=450){c.p.level++;c.p.xp-=450}};
 for(let i=0;i<2;i++){
  c.reload();const m=c.mobs[0];m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
  assert.equal(c.p.xp,i?0:446);
 }
 c.reload();assert.equal(c.p.level,10);s.complete();assert.equal(s.current().id,'boss');
 assert.equal(c.p.coins,coins);assert.equal(JSON.stringify(c.p.story.history.test),receipt);
});

test('full bars on return do not block the manual potion lesson',()=>{
 const c=game(),s=c.s;s.jump('heal');s.accept();
 c.p.hp=c.p.mp=100;c.reload();
 assert(c.p.hp<100);assert.equal(c.p.story.count,0);assert.equal(c.p.potions,1);
 c.p.potions--;c.p.hp=100;s.healed();c.reload();
 assert.equal(c.p.hp,100);assert.equal(c.p.potions,0);assert.equal(c.p.story.count,1);
});

test('dialogue cancellation, slot changes and immediate farewell saves never strand the story',()=>{
 const c=game(),s=c.s;s.jump('farewell');let finish;
 c.StoryDialogue={open(q,mode,done){finish=done}};c.StoryRaid={tick(){}};
 s.converse();assert.equal(c.p.story.status,'ready');
 c.activeCharacterSlot=1;finish();assert.equal(c.p.story.status,'ready');
 c.activeCharacterSlot=0;const writes=[];c.save=()=>writes.push(JSON.parse(JSON.stringify(c.p.story)));
 s.converse();finish();finish();assert(writes.length);
 assert(writes.every(a=>a.id==='ash'&&a.raidEnd==='farewell'&&a.history.farewell));
 assert.equal(c.p.coins,20);
});

test('death reloads the current hunt without a phantom rescuer, lost credit or duplicate XP',()=>{
 const c=game(),s=c.s;s.jump('patrol');s.accept();
 const m=c.mobs[0];m.alive=false;s.killed(m,'basic');
 const original=fs.readFileSync(__dirname+'/../overlay/dist/game.js','utf8');
 const [,from,to]=require('./rules.json').find(([file,key])=>file==='game.js'&&key.includes('msg(fieldNpcName()'));
 assert.equal(original.split(from).length,2);
 const code=original.replace(from,to).match(/if\(p.hp<=0\)\{p.hp=maxHP\(\);p.mp=maxMP\(\);if\(kingFight\).*?break;\}/)[0];
 let message;
 Object.assign(c,{kingFight:null,Story:s,msg:t=>message=t,fieldNpcName:()=>'숲지기 루미'});
 c.p.hp=0;c.p.mp=0;
 vm.runInContext('do{'+code+'}while(false)',c);
 assert.match(message,/체력과 마나/);assert.doesNotMatch(message,/루미/);
 assert.equal(c.p.hp,100);assert.equal(c.p.mp,100);assert.equal(c.p.story.count,1);
 assert(c.mobs.some(x=>x.alive));s.killed(m,'basic');c.reload();
 assert.equal(c.xp,2);assert.equal(c.p.story.count,1);assert.equal(c.p.map,s.ids.wind);
});
test('repeat off-objective kills on the farm and hill avoid occupied homes and the player',()=>{
 for(const [id,wrong,count] of [['grass','rock',5],['stone','basic',5]]){
  const c=game(),s=c.s;s.jump(id);s.accept();
  for(const x of [640,1400,725,1300,770,930,1150,980,690,1180]){
   c.p.x=x;const m=c.mobs[0];m.alive=false;s.killed(m,wrong);
   assert.equal(c.p.story.count,0);assert.equal(c.mobs.length,count);
   const fresh=c.mobs.at(-1);
   assert.ok(Math.abs(fresh.x-x)>=165,id);
   assert.ok(c.mobs.slice(0,-1).every(other=>Math.abs(other.x-fresh.x)>=120),id);
  }
 }
});
test('completed three-target saves stay reportable, new five-target saves resume at three',()=>{
 for(const id of ['farm','stone']){
  const c=game(),s=c.s;s.jump(id);s.accept(true);
  assert.equal(s.current().total,5);
  c.p.story.count=3;c.reload();assert.equal(c.p.story.count,3);
  delete c.p.story.fiveTargets;c.reload();assert.equal(c.p.story.count,5);
  c.reload();assert.equal(c.p.story.count,5);
 }
});

test('a hint expires while its arrow remains, stays learned on reload and resets by character',()=>{
 const c=game(),s=c.s,frame=tutorial(c);
 let now=1000;c.Date={now:()=>now};s.jump('farm');c.p.x=200;
 assert(frame());now+=3501;c.guide.anchor=null;assert.equal(frame(),null);assert(c.guide.anchor);
 c.reload();assert.equal(frame(),null);c.p={...c.p,helpSeen:undefined};assert(frame());
});
