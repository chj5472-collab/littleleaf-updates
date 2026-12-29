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
function setup(id='farm'){
 const c=game();c.s.jump(id);
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/quest-log.js','utf8'),c);
 c.log=c.LeafQuestLog;
 c.row=id=>c.log.snapshot().quests.find(q=>q.id===id);
 c.add=(id,opts={})=>c.log.register({id,type:id.split(':')[0],title:id,level:1,map:c.p.map,
  objectives:[{label:'a',total:2},{label:'b',total:1}],reward:{coins:4,xp:5,potions:1},...opts});
 return c;
}
test('legacy history, no mutation on read, active, ready, complete and new main',()=>{
 const c=setup(),{s,log}=c;
 c.p.story.history.dream={coins:2,xp:3};
 const before=JSON.stringify(c.p);
 assert.equal(c.row('dream').reward.xp,3);assert.equal(c.row('farm').status,'available');
 assert.equal(c.row('grass'),undefined);assert.equal(JSON.stringify(c.p),before);
 assert(!log.report('farm',0));s.accept();assert.equal(c.row('farm').status,'active');
 c.p.story.count=5;assert.equal(c.row('farm').status,'ready');s.complete();c.reload();
 assert.equal(c.row('farm').status,'completed');assert.equal(log.snapshot().tracked[0],'grass');
});
test('Elina gives the lunch, Veron receives it on the farm, and only his finished dialogue pays',()=>{
 const c=setup('meal'),{s}=c,paid=[],calls=[];
 c.xpToNextLevel=()=>50;
 c.StoryRewards.show=(q,r)=>paid.push([q.id,r.xp,r.coins]);
 c.StoryEvents=c.StoryTrial={active:()=>false};
 c.StoryDialogue={active:()=>false,open(q,mode,finish){calls.push({q,mode,finish})}};
 const gate=to=>{
  const portal=s.localPortals().find(g=>g.to===to);
  c.p.x=portal.x;c.p.y=574;assert(s.useLocalPortal());assert.equal(c.p.map,s.ids[to]);
 };
 const talk=(name,kind)=>{
  c.p.x=s.marker();s.talk();
  const call=calls.pop();assert.equal(call.q.npc,name);assert.equal(call.mode,kind);return call.finish;
 };
 talk('엘리나','offer'); // declined
 assert.equal(c.row('meal').status,'available');
 talk('엘리나','offer')();
 s.complete();c.reload();
 const q=c.row('meal');
 assert.equal(q.status,'active');assert.equal(q.npcId,'elina');assert.equal(q.targetNpcId,'veron');
 assert.equal(q.requestRegionId,'village');assert.equal(q.targetRegionId,'farm');
 assert.equal(q.objectives[0].count,0);assert.equal(q.objectives[0].total,1);
 assert.equal(s.marker(),null);assert.equal(s.exit(),s.ids.farm);assert.equal(s.portalX(),2925);
 gate('hill');assert.equal(s.exit(),s.ids.farm);assert.equal(s.portalX(),150);
 gate('farm');c.reload();
 assert.equal(s.marker(),480);assert.equal(s.target(),null);assert.match(s.instruction(),/베론에게 도시락 전하기/);
 assert.equal(s.npcQuestState(480),'report');
 c.p.x=690;s.talk();s.complete();assert(!calls.length);assert.equal(c.row('meal').status,'active');
 const stale=talk('베론','report');c.reload();stale();
 s.replay();calls.pop().finish();assert.equal(c.row('meal').status,'active');
 assert.equal(c.xp,0);assert.equal(c.p.coins,0);assert.equal(paid.length,0);
 const deliver=talk('베론','report');
 assert(!c.p.story.history.meal);deliver();deliver();c.reload();
 assert.equal(c.row('meal').status,'completed');assert.equal(c.row('meal').targetRegionId,'farm');
 assert.equal(c.row('farm').status,'available');assert.equal(s.npcQuestState(480),'offer');
 assert.equal(c.xp,13);assert.equal(c.p.coins,5);assert.deepEqual(paid,[['meal',13,5]]);
 talk('베론','offer')();assert(c.p.story.hoeIssued);c.p.story.count=2;c.reload();
 assert.equal(c.p.story.id,'farm');assert.equal(c.p.story.count,2);
 s.jump('meal');talk('엘리나','offer')();gate('farm');talk('베론','report')();
 assert.equal(c.p.story.id,'farm');assert.equal(c.p.coins,5);assert.equal(c.xp,13);assert.equal(paid.length,1);
});
test('parallel objectives, saving, prerequisites and one payout',()=>{
 const c=setup(),{s,log}=c;
 assert(c.add('side:a'));assert(c.add('job:b',{job:'mage'}));assert(c.add('side:c',{requires:['side:a']}));
 assert(!c.add('side:a'));assert(!c.add('side:d',{reward:{coins:-1}}));
 assert(!log.accept('job:b',0));assert(!log.accept('side:c',0));assert(log.accept('side:a',0));
 assert(!log.accept('side:a',0));assert(log.progress('side:a',0,1,0));assert(!log.progress('side:a',0,1,0));
 s.accept();c.p.story.count=5;s.complete();c.reload();
 assert.equal(c.row('side:a').objectives[0].count,1);
 assert(log.progress('side:a',0,9,0));assert(!log.report('side:a',0));
 assert(log.progress('side:a',1,1,0));assert.equal(c.row('side:a').status,'ready');
 const {coins,potions}=c.p,xp=c.xp;
 assert(log.report('side:a',0));c.reload();assert(!log.report('side:a',0));
 assert.equal(c.p.coins,coins+4);assert.equal(c.p.potions,potions+1);assert.equal(c.xp,xp+5);
 assert.equal(c.row('side:c').status,'available');assert.equal(c.row('side:a').status,'completed');
});
test('three pins, manual untrack, detached view, stale slot, trial',()=>{
 const c=setup(),{log}=c;
 for(const id of ['side:a','side:b','side:c'])assert(c.add(id));
 assert(log.track('side:a',true,0));assert(log.track('side:b',true,0));assert(!log.track('side:c',true,0));
 assert(log.track('farm',false,0));assert(log.track('side:c',true,0));c.reload();
 const v=log.snapshot();assert.equal(v.tracked.length,3);assert(!v.tracked.includes('farm'));
 v.quests[0].title='edited';assert.notEqual(log.snapshot().quests[0].title,'edited');
 c.activeCharacterSlot=1;assert(!log.track('farm',true,0));assert(!log.accept('side:a',0));
 c.StoryTrial={active:()=>true};assert.equal(log.snapshot().slot,null);assert(!log.accept('side:a',1));
});
// Keep the original village tests on the legacy adapter. Later quests live in
// the chapter journal and must be read through the same modules as the HUD.
function chapterLog(id,counts){
 const c=setup('ash'),{p,s}=c;
 for(const file of ['windhaven-quests','chapter'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c);
 const rows=c.LeafWindhaven.list(),index=rows.findIndex(r=>r.id===id);
 assert(index>=0,id);
 const maps=new Set(['caldeonCity','caldeonAcademy','caldeonPalace','caldeonBarracks','cloverMeadow','dandelionWay']);
 for(const q of rows)for(const m of [q.giverMapId,q.reportMapId,...q.objectives.map(o=>o.mapId)])maps.add(m);
 for(const storyId of maps)if(s.ids[storyId]==null)s.ids[storyId]=c.MAPS.push({storyId,name:storyId})-1;
 c.Windhaven={indexOf:key=>s.ids[key],npc:()=>null,linksFrom:()=>[]};
 const windhaven={version:1,pace:2,route:true,index,items:{},history:rows.slice(0,index).map(r=>r.id),
  active:{counts,seen:[]}};
 Object.assign(p,{level:rows[index].level,hp:100,x:480,y:574,map:s.ids[rows[index].objectives[0].mapId]});
 Object.assign(p.story,{id:'patrol',chapter:1,history:{ash:{}},status:'active',place:c.MAPS[p.map].storyId,
  journal:{version:1,windhaven,entries:{},pins:[],muted:[]}});
 return c;
}
test('forest report settles once and tracks the spring instead of obsolete free training',()=>{
 const id='windhaven:03',c=chapterLog(id,[30]);
 assert.equal(c.row(id).status,'ready');
 assert(c.LeafWindhaven.report(0,id,'leon'));
 const paid=c.xp;
 assert(paid>0);assert.equal(c.row(id).reward.xp,paid);assert.equal(c.row(id).status,'completed');
 assert(!c.LeafWindhaven.report(0,id,'leon'));assert.equal(c.xp,paid);
 const next='windhaven:training-04';
 assert.equal(c.log.snapshot().tracked[0],next);assert.equal(c.row(next).objectives[0].kind,'spring');
 assert.equal(c.row(next).reward.xp,0);assert.equal(c.row('training:patrol'),undefined);
});
test('promoted warrior tracks the live order and only a commander report pays',()=>{
 const c=chapterLog('windhaven:03',[30]),{p,s,log,LeafChapter:L}=c;
 const w=p.story.journal.windhaven;
 Object.assign(w,{index:3,history:['windhaven:01','windhaven:02','windhaven:03'],active:null,route:false,
  arrivedJob:'warrior',cityIntro:true,palaceStep:17,dustCleared:1023,roomDust:1023,academyDust:31,patrol:{stage:1,count:59,paid:{}}});
 Object.assign(p,{job:'warrior',level:10,map:s.ids.cloverMeadow});p.story.status='done';p.story.springs={active:{spring_caldeon:true}};
 const id='caldeon:cloverPatrol',first=c.row(id);
 assert.equal(first.status,'active');assert.equal(first.objectives[0].count,59);assert.equal(first.objectives[0].monsterId,'cloverRabbit');
 assert.equal(first.targetMap,s.ids.cloverMeadow);assert.deepEqual([...log.snapshot().tracked],[id]);
 w.patrol.count=60;
 const ready=c.row(id),task=L.patrol();
 assert.equal(ready.status,'ready');assert.equal(ready.targetNpcId,'knightCommander');
 assert.equal(ready.targetMap,s.ids.caldeonAcademy);assert.equal(ready.claimed,false);
 assert.equal(L.capitalTask().id,id);assert(!log.report(id,0));L.finishPatrol(task);assert.equal(c.xp,0);
 p.map=s.ids.caldeonAcademy;L.finishPatrol(task);L.finishPatrol(task);
 assert.equal(c.xp,ready.reward.xp);assert(c.xp>0);assert.equal(c.row(id).status,'completed');
 assert.deepEqual([...log.snapshot().tracked],['caldeon:puffPatrol']);
 assert.equal(c.row('caldeon:puffPatrol').objectives[0].count,0);
});
test('every real offer has a destination and a usable objective',()=>{
 const c=setup();
 for(const q of c.s.stages){
  c.s.jump(q.id);const row=c.row(q.id);
  assert(row.region&&row.objectives[0].label&&Number.isInteger(row.map),q.id);
 }
});
test('F8 replay keeps its original receipt and has no second reward',()=>{
 const c=setup();c.s.accept();c.p.story.count=5;c.s.complete();c.s.jump('farm');
 assert(c.row('farm').claimed);assert.equal(c.row('replay:farm').reward,null);
 assert.equal(c.log.snapshot().tracked[0],'replay:farm');
});
test('two accepted quests survive a switch to another character and back',()=>{
 const c=setup(),{log}=c,hero=c.p;
 assert(c.add('side:x'));assert(c.add('side:y'));
 assert(log.accept('side:x',0));assert(log.accept('side:y',0));assert(log.progress('side:x',0,1,0));
 c.p=setup().p;c.activeCharacterSlot=1;
 assert.equal(c.row('side:x').status,'available');assert(!log.progress('side:x',0,2,0));
 c.p=hero;c.activeCharacterSlot=0;c.reload();
 assert.equal(c.row('side:x').objectives[0].count,1);assert.equal(c.row('side:y').objectives[0].count,0);
});
test('stable requester and distinct goal IDs, returning to report',()=>{
 const c=setup(),{log}=c,origin=c.p.map;
 assert.equal(c.row('farm').npcId,'veron');
 assert(c.add('side:walk',{npc:'루미',targetMap:c.s.ids.hill}));
 assert(log.accept('side:walk',0));
 const r=c.row('side:walk');assert.equal(r.npcName,'루미');assert.equal(r.requestRegionId,'farm');
 assert.equal(r.targetRegionId,'hill');assert.equal(r.map,c.s.ids.hill);
 assert(!log.progress(r.id,0,2,0));c.loadMap(r.map);
 assert(log.progress(r.id,0,2,0));assert(log.progress(r.id,1,1,0));
 assert.equal(c.row(r.id).map,origin);assert(!log.report(r.id,0));
 c.loadMap(origin);assert(log.report(r.id,0));assert(log.snapshot().completedIds.includes(r.id));
});
test('daily resets at midnight in Korea and keeps one receipt per day',()=>{
 const c=setup(),{log}=c,id='daily:test';
 let now=Date.parse('2026-12-18T14:59:59Z');c.Date=class extends Date{static now(){return now}};
 assert(c.add(id));const claim=()=>{
  assert(log.accept(id,0));assert(log.progress(id,0,2,0));assert(log.progress(id,1,1,0));
  assert(log.report(id,0));assert(!log.report(id,0));assert(!log.accept(id,0));
 };
 claim();c.reload();assert.equal(c.row(id).status,'completed');
 now+=1000;assert.equal(c.row(id).status,'available');assert(!log.report(id,0));claim();
 assert.deepEqual([...log.snapshot().dailyHistory[id]],['2026-12-18','2026-12-19']);
});
test('Mia lesson uses one existing mixed potion and retains inventory on the next stage',()=>{
 const c=setup('heal');
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
 const a=c.LeafConsumables;
 c.p.hp=100;c.p.mp=100;c.p.coins=25;c.p.potions=2;
 c.s.accept();assert.equal(c.p.story.count,0);
 assert(a.use('mixed_potion',0).ok);assert.equal(c.p.potions,1);assert.equal(c.p.story.count,1);
 const deadline=c.p.story.consumables.until.potion;
 c.s.complete();c.reload();assert.equal(c.p.story.id,'miaMana');
 assert.equal(c.p.story.consumables.until.potion,deadline);assert.equal(a.snapshot().counts.mixed_potion,1);
});

test('target IDs match story and individual registered objectives',()=>{
 const c=setup('meal');
 assert.equal(c.row('meal').targetNpcId,'veron');
 for(const id of ['grass','stone']){
  c.s.jump(id);assert.equal(c.row(id).monsterId,'grass_slime');
 }
 for(const [id,monster] of Object.entries({'windhaven:03':'grass_slime','windhaven:training-05':'mushroom_slime',
  'windhaven:training-06':'crystal_slime','windhaven:training-07':'dewOtter','windhaven:training-13':'mapleFawn',
  'windhaven:training-14':'thornBoar','windhaven:training-15':'blightGuard','windhaven:sealed-guardian':'corrupted_crystal_slime'})){
  const active=chapterLog(id,[0]),row=active.row(id);
  assert.equal(row.status,'active');assert.equal(row.monsterId,monster);assert.equal(row.objectives[0].monsterId,monster);
  assert.equal(row.targetMap,active.p.map);
 }
 const scene=chapterLog('windhaven:01',[0]).row('windhaven:01');
 assert.equal(scene.objectives[0].kind,'scene');assert.equal(scene.monsterId,null);
 assert(c.add('side:two',{targetNpcId:'leon',objectives:[
  {label:'풀',total:2,monsterId:'grass_slime'},{label:'버섯',total:1,monsterId:'mushroom_slime',targetNpcId:'mia'}]}));
 const q=c.row('side:two');
 assert.equal(q.objectives[0].targetNpcId,'leon');assert.equal(q.objectives[1].targetNpcId,'mia');
 assert.equal(q.objectives[1].monsterId,'mushroom_slime');assert.equal(q.monsterId,null);
 assert(!c.add('side:bad',{monsterId:1}));
});
function springGame(){
 const c=setup('meal');
 Object.assign(c,{now:0,performance:{now:()=>c.now},events:[],dispatchEvent:e=>c.events.push(e.detail.state),
  CustomEvent:class{constructor(type,init){this.detail=init.detail}}});
 for(const name of ['springs','consumables'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+name+'.js','utf8'),c);
 c.loadMap(c.s.ids.village);
 return c;
}
test('spring lifecycle, lesson, save, revive and dry fallback',()=>{
 const c=springGame(),a=c.LeafSprings,p=c.p,home=c.MAPS[p.map].spring;
 assert.equal(a.snapshot().state,'idle');assert(!a.revive());
 p.x=home.x;p.y=home.y;p.hp=4;a.tick();c.s.talk();
 assert.equal(p.hp,100);assert(a.snapshot().active);c.now+=1500;a.tick();
 p.mp=4;c.s.talk();assert.equal(p.mp,100);
 assert.equal(c.events.join(','),'idle,near,activate,near,heal');
 c.s.jump('heal');p.story.status='active';p.hp=2;p.x=home.x;c.s.talk();assert.equal(p.hp,2);
 c.s.jump('grass');c.reload();c.p.hp=1;
 const rule=require('./rules.json').find(([file,,patch])=>file==='game.js'&&patch.includes('LeafSprings?.revive()'));
 assert(vm.runInContext(rule[2],c));assert.equal(c.p.x,home.x);assert.equal(c.p.hp,100);
 assert.equal(a.snapshot().state,'revive');assert.equal(c.s.exit(),c.s.ids.farm);
 c.p.story.history.alarm={};a.tick();assert.equal(a.snapshot().state,'dry');assert(!a.revive());
 c.p.story.springs=undefined;assert(!a.snapshot().active);
});
test('windhaven migration, merchant, old portal key, data-driven return and revive',()=>{
 const c=springGame(),p=c.p,a=c.LeafSprings,api=c.LeafConsumables;
 const i=c.MAPS.length;c.s.ids.windhaven=i;
 const spring={id:'spring_windhaven',x:2777,y:557,rangeX:90,rangeY:30};
 c.MAPS.push({storyId:'windhaven',width:5400,name:'바람결 마을',spring,platforms:[]});
 c.s.jump('grass');c.MAPS[p.map].returnLinks=['windvale'];
 p.story.consumables={counts:{return_windvale:3,return_windhaven:2},visited:{windvale:true},until:{}};
 p.hp=10;p.coins=200;
 c.s.shopAt=()=>({target:'windhaven_general'});
 for(let k=0;k<2;k++)assert.equal(api.snapshot().counts.return_windhaven,5);
 assert(api.use('return_windvale',0).ok);assert.equal(p.map,i);assert.equal(p.x,2777);assert.equal(p.y,557);
 assert.equal(p.hp,10);assert.equal(a.snapshot().state,'return');assert(!a.snapshot().active);
 assert(api.buy('return_windhaven',1,0).ok);assert.equal(api.snapshot().counts.return_windhaven,5);
 assert(!('return_windvale' in p.story.consumables.counts));
 c.s.talk();c.loadMap(c.s.ids.farm);spring.x=2909;assert(a.revive());assert.equal(p.x,2909);
});

test('shopAt uses map ranges, nearest overlapping counter and stable ties',()=>{
 const c=setup(),map=c.MAPS[c.p.map];
 c.StoryField.shopAt=(s,x,y)=>Math.abs(x-s.x)<=s.rangeX&&Math.abs(y-s.y)<=s.rangeY?s:null;
 map.storyId='windhaven';
 map.shops=['weapon','armor','general','smith'].map((k,i)=>({
  scene:'windhaven',target:'windhaven_'+k,x:100+i*100,y:574,rangeX:80,rangeY:20}));
 for(const s of map.shops)assert.equal(c.s.shopAt(s.x,s.y),s);
 assert.equal(c.s.shopAt(150,574),map.shops[0]);assert.equal(c.s.shopAt(151,574),map.shops[1]);
 assert.equal(c.s.shopAt(480,594),map.shops[3]);assert.equal(c.s.shopAt(481,574),null);
 assert.equal(c.s.shopAt(400,595),null);
});

test('Duncan resumes at the hat purchase after selling one pair, then requires equipping it',()=>{
 const c=setup('knife'),{p,s,row,reload}=c;
 s.accept(true);assert(s.wearKnife(p.story.knifeUid));s.complete();
 assert.equal(p.story.id,'veronTrade');assert.equal(p.story.status,'ready');
 assert.equal(row('veronTrade').title,'장비 구매 및 판매');
 s.accept(true);assert.equal(p.story.saleIds.length,1);
 const [uid]=p.story.saleIds;
 assert(p.gear.inventory.some(r=>r.uid===uid&&r.itemId==='farm_pants'));
 p.gear.inventory=p.gear.inventory.filter(r=>r.uid!==uid);
 p.story.saleIds=[];p.story.count=1;reload();s.complete();
 assert.equal(c.p.story.id,'veronTrade');assert.equal(c.p.story.count,1);
 assert.equal(c.p.story.saleIds.length,0);
 assert(!c.p.gear.inventory.some(r=>r.itemId==='farm_pants'));
 const steps=()=>Array.from(row('veronTrade').objectives,o=>o.count);
 assert.deepEqual(steps(),[1,0,0]);
 c.p.story.count=2;s.complete();assert.equal(c.p.story.id,'veronTrade');
 assert.deepEqual(steps(),[1,1,0]);
 c.p.story.count=3;s.complete();assert.equal(c.p.story.id,'flower');
});
test('Mia mana purchase persists and only the lesson permits drinking at full MP',()=>{
 const c=setup('miaMana');
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
 const a=c.LeafConsumables,counts=()=>Array.from(c.row('miaMana').objectives,o=>o.count);
 c.p.x=c.s.marker();c.p.hp=c.p.mp=100;c.p.coins=30;c.s.accept(true);
 assert(a.buy('small_mp_potion',1,0).ok);assert.deepEqual(counts(),[0,0]);
 c.save=()=>false;assert.equal(a.buy('mp_potion',1,0).code,'save');c.save=()=>true;
 assert.equal(c.p.coins,25);assert.deepEqual(counts(),[0,0]);
 assert(a.buy('mp_potion',1,0).ok);c.reload();assert.equal(c.p.coins,15);
 assert.deepEqual(counts(),[1,0]);assert.equal(a.sell('mp_potion',1,0).code,'lesson');
 assert.equal(a.use('small_mp_potion',0).code,'full');
 assert(a.use('mp_potion',0).ok);c.reload();assert.deepEqual(counts(),[1,1]);
 assert.equal(a.snapshot().counts.mp_potion,0);assert.equal(c.p.mp,100);
});
test('first forest exit shows a destination until the spring route opens without re-awarding the hunt',()=>{
 const id='windhaven:03',c=chapterLog(id,[30]);
 delete c.p.story.journal.windhaven.route;
 assert(c.LeafWindhaven.report(0,id,'leon'));
 const paid=c.xp,before=JSON.stringify(c.p.story),js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
 // Isolate this function by its closing line, independent of the next HUD helper.
 const start=js.indexOf(' function windDirection('),close=js.indexOf('\n }',start);
 assert(start>=0&&close>start);
 const direction=vm.runInContext('('+js.slice(start,close+3)+')',c);
 assert.equal(direction(),'오른쪽 포탈로 바람결 마을 이동 · ↓');
 assert.equal(JSON.stringify(c.p.story),before);
 assert.equal(c.log.snapshot().tracked.length,0);
 assert.equal(c.row(id).status,'completed');
 c.p.map=c.s.ids.windhaven;
 c.LeafChapter.arrive();
 assert.equal(direction(),'');
 assert.equal(c.log.snapshot().tracked[0],'windhaven:training-04');
 assert.equal(c.xp,paid);
 c.p.map=c.s.ids.wind;c.LeafChapter.arrive();
 assert.equal(direction(),'');
 assert(!c.LeafWindhaven.report(0,id,'leon'));assert.equal(c.xp,paid);
});
