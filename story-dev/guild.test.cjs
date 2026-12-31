'use strict';
// Real road work, guild interactions, material ledger and save transaction.
// Only the clock, keyboard, slots, dialogue choices and shop entry are simulated.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const copy=x=>JSON.parse(JSON.stringify(x));
const jobs={
 warrior:['caldeonAcademy','caldeonCity',788],mage:['stillwater_hall','stillwater_market',535],
 archer:['pinewatch_hall','pinewatch_market',535],fighter:['emberstep_hall','emberstep_market',535]
};
function world(job='warrior'){
 let now=1_000_000;
 const [hall,town,mentorX]=jobs[job],messages=[],dialogs=[],opened=[],sounds=[];
 const maps=[hall,town,'windhaven'].map(storyId=>({storyId,name:storyId,width:10800}));
 for(const [storyId,prairie] of [['dewbrookMeadow','dewFrog'],['poppyHill','poppyFox'],['barleyRoad','barleyPheasant']])
  maps.push({storyId,prairie,name:storyId,width:4500,min:13});
 const c={
  started:true,activeCharacterSlot:0,menuOpen:null,GROUND:574,MAPS:maps,keys:new Set(),action:null,
  bindings:{left:'ArrowLeft',right:'ArrowRight',jump:'KeyA',basic:'KeyS',job1:'KeyQ'},
  Math:Object.assign(Object.create(Math),{random:()=>.5}),Date:class extends Date{static now(){return now}},
  Image:class{async decode(){}},performance,
  p:{x:mentorX,y:574,dir:1,hp:93,mp:71,level:15,map:0,job,coins:8000,xp:321,
   gear:{version:1,inventory:[],collection:[]},story:{id:'patrol',journal:{pins:['old']}}},
  Story:{paused:false,ids:Object.fromEntries(maps.map((v,i)=>[v.storyId,i])),control:()=> 'Space'},
  StoryDialogue:{active:()=>false},StoryEvents:{active:()=>false,async play(parts){
   dialogs.push(...parts);
   const choice=parts.find(row=>row.type==='choice');
   if(choice)choice.select(c.answer??0);
   c.during?.(choice);
   return choice?(c.choiceResult??'complete'):(c.dialogResult??'complete');
  }},
  LeafToolShop:{open(kind,name){opened.push({kind,name});return true}},
  msg:t=>messages.push(t),hud(){},leafSound:{play:v=>sounds.push(v)},
  writes:0,save(){
   if(c.fail==='throw')throw Error('Storage unavailable');
   if(c.fail)return false;
   c.saved=copy(c.p);c.writes++;return true;
  }
 };
 c.window=c;vm.createContext(c);
 for(const f of ['gear/materials','maps/roads30','events/life','events/guild']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist',f+'.js'),'utf8'),c,{filename:f});
 }
 const {LeafGuild:G,LeafRoads:R,LeafLife:L}=c;
 const guild=()=>c.p.story.life?.guild;
 const row=k=>G.log().find(q=>q.id==='guild:'+k);
 function give(k,tier=1,wear=0,paid=true){
  const life=c.p.story.life??={};
  const g=life.guild??={introduced:true,jobs:{},tools:{},wear:{}};
  g.jobs[k]={from:town,paid};g.tools[k]=tier;g.wear[k]=wear;
 }
 function stand(i,x){Object.assign(c.p,{map:i,x,y:c.GROUND})}
 function at(k,area=1){stand(area,G.people(maps[area]).find(n=>n.kind===k).x)}
 async function talk(){
  assert.equal(G.talk(),true);
  await new Promise(resolve=>setImmediate(resolve));
 }
 function node(kind,area=3){
  const found=R.gatherNodes(maps[area]).find(n=>n.kind===kind);
  assert(found);stand(area,found.x-25);return found;
 }
 function begin(kind,area){
  const n=node(kind,area);assert(R.beginGather());return n;
 }
 function tick(n=22){for(let i=0;i<n;i++){R.tick(.1);G.advance(.1)}}
 function collect(kind,area){
  const n=begin(kind,area);tick();return n;
 }
 function stone(area=3){
  const mark=G.monument(maps[area]);assert(mark);stand(area,mark.x-40);
  assert(G.talk());return mark;
 }
 return {c,G,L,R,maps,guild,give,at,talk,row,node,begin,tick,collect,stone,opened,dialogs,sounds,
  reload(){c.p=copy(c.saved)},last:()=>messages.at(-1),messages,respawn(){now+=60_000}};
}

for(const job of Object.keys(jobs))test(job+' · 14레벨은 기존 진행 유지, 15레벨 전갈과 초급 도구 세 종류 안내',async()=>{
 const {c,G,L,at,talk,dialogs,last,messages,opened,row,guild}=world(job);
 const p=c.p;p.level=14;const initial=copy(p);
 G.tick();assert(!G.talk());assert.equal(G.log().length,0);assert.equal(messages.length,0);
 assert.deepEqual(copy(p),initial);at('mine');assert(!G.talk());assert(!L.atTool('mine'));
 assert.equal(G.markers().length,0);assert.equal(c.writes,0);
 Object.assign(p,{map:0,x:jobs[job][2],level:15});G.tick();G.tick();
 assert.equal(messages.length,1);assert.match(last(),/전갈/);assert.equal(G.log().length,1);
 await talk();assert(guild().introduced);assert.equal(row('letter').status,'completed');
 assert.equal(p.coins,8000);assert.equal(p.xp,321);
 for(const [k,name] of [['mine','곡괭이'],['gather','채집낫'],['explore','탐사경']]){
  assert.equal(row(k).status,'available');assert.equal(row(k).requestMap,1);
  at(k);await talk();
  assert(dialogs.at(-1).prompt.includes('초급 '+name+'을 장착')||dialogs.at(-1).prompt.includes('초급 '+name+'를 장착'));
  assert(last().includes('초급 '+name+' 장착'));assert.equal(row(k).status,'active');
  assert.match(row(k).description,/지급 완료/);assert.equal(L.tool(k),1);
  assert.deepEqual(copy(L.condition(k)),{left:30,max:30,cost:0});
  assert(!L.buyTool(k,2).ok);await talk();assert.match(last(),/0\/2/);
 }
 assert.equal(opened.length,0);assert.equal(p.coins,8000);assert.equal(c.writes,4);
 assert.deepEqual(p.story.journal,initial.story.journal);
});
test('받지 않은 전갈은 마을에서도 읽고, 대화 취소·거절·슬롯 또는 위치 변경·저장 실패로는 도구를 받지 않는다',async()=>{
 const {c,at,talk,guild,G,L,dialogs}=world('archer');
 at('gather');c.dialogResult='cancel';await talk();assert(!guild());
 c.dialogResult='skip';await talk();assert(guild().introduced);
 assert(dialogs.some(d=>d.lines.some(l=>l.speaker==='리안')));
 c.dialogResult='complete';const before=copy(c.p);
 c.answer=1;await talk();c.answer=0;c.choiceResult='skip';await talk();c.choiceResult='complete';
 c.during=choice=>{if(choice)c.activeCharacterSlot=1};await talk();c.activeCharacterSlot=0;
 c.during=choice=>{if(choice)c.p.x+=100};await talk();at('gather');c.during=null;
 c.fail=true;await talk();assert.deepEqual(copy(c.p),before);
 c.fail=false;assert(G.talk());assert(!G.talk());
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(L.tool('gather'),1);assert.equal(c.writes,2);
});
test('생활 도구 이전 저장 · 14레벨에도 기본 채집은 가능하고 도구·강화석은 만들지 않는다',()=>{
 const {c,G,collect}=world();c.p.level=14;
 const ore=collect(1);assert.equal(c.p.story.materials[ore.itemId],1);
 assert.equal(c.p.story.life.xp,1);assert(!c.p.story.life.guild);
 assert.equal(c.p.gear.forgeShards,undefined);assert.equal(G.monument(c.MAPS[3]),undefined);
});
for(const [tier,max,rate,limit] of [[1,30,0,3],[2,60,2,3],[3,100,3,2]]){
 test(tier+'단계 · 광석은 수정 횟수에 포함하지 않고 재접속 뒤 고급 강화석을 한 번씩 지급한다',()=>{
  const {c,L,give,guild,collect,respawn,reload,last}=world();c.p.level=30;give('mine',tier);
  const pick=L.tools('mine')[tier-1];
  assert.equal(pick.max,max);assert.equal(pick.perWear,rate);
  const crystal=collect(2);assert.equal(guild().crystals,1);
  assert.equal(c.p.gear.forgeShards,tier);assert.equal(L.condition('mine').left,max-1);
  assert(last().includes('내구도 '+(max-1)+'/'+max),last());
  reload();collect(2);assert.match(last(),/다시 자라는 중/);
  assert.equal(c.p.story.materials[crystal.itemId],1);assert.equal(c.writes,1);
  collect(1);assert.equal(guild().crystals,1);assert.equal(c.p.gear.forgeShards,2*tier);
  for(let i=2;i<=limit*2;i++){
   respawn();collect(2);
   assert.equal(guild().crystals,i%limit);
   assert.equal(c.p.gear.forgeShards,(i+1)*tier);
   assert.equal(c.p.gear.forgeHighShards,Math.floor(i/limit));
   if(!(i%limit))assert.match(last(),/고급 강화석 × 1/);
  }
  const n=2*limit+1;assert.deepEqual(copy(L.condition('mine')),{left:max-n,max,cost:n*rate});
  assert.equal(c.p.story.life.xp,n);
 });
 test(tier+'단계 · 채집낫의 속도·수확량·마지막 1회와 완전 파손 후 수리 비용',()=>{
  const {c,G,L,R,give,at,node,begin,collect,tick,last}=world();c.p.level=30;
  give('gather',tier,max-2);give('mine',1,4);
  assert.equal(G.speed(node(1)),1);assert.equal(G.speed(node(0)),[0,1.2,1.4,1.65][tier]);
  const herb=begin(0);assert.equal(G.motion().kind,'gather');assert.equal(G.motion().tier,tier);
  tick(1);assert(Math.abs(R.work().progress-.1*G.speed(herb)/herb.seconds)<1e-6);
  tick();assert.equal(c.p.story.materials[herb.itemId],tier);assert(last().includes('내구도 1/'+max),last());
  const wood=collect(3);assert.equal(c.p.story.materials[wood.itemId],tier);
  assert.match(last(),/내구도 0.*수리/);assert.equal(L.condition('mine').left,26);
  const before=copy(c.p.story);begin(0,4);assert(!R.work());tick();assert.match(last(),/수리/);
  assert.deepEqual(copy(c.p.story),before);assert(!L.repair('gather').ok);
  at('gather');const cost=max*rate;
  if(cost){c.p.coins=cost-1;assert(!L.repair('gather').ok);assert.equal(L.condition('gather').left,0)}
  c.p.coins=cost;assert(L.repair('gather').ok);assert(!L.repair('gather').ok);
  assert.equal(c.p.coins,0);assert.deepEqual(copy(L.condition('gather')),{left:max,max,cost:0});
 });
}
test('실습 중 파손 · 보고 전 무료 복구와 타 마을 보고, 상점은 보상 수령 뒤에만 열린다',async()=>{
 const {c,L,give,collect,at,talk,row,opened,last,guild}=world();
 give('mine',1,29,false);collect(1);assert.equal(row('mine').status,'active');
 assert.equal(L.condition('mine').left,0);at('mine',2);c.fail=true;await talk();
 assert.equal(L.condition('mine').left,0);assert.match(last(),/저장/);
 c.fail=false;await talk();assert.equal(L.condition('mine').left,30);
 assert.equal(c.p.coins,8000);assert.equal(guild().jobs.mine.a,true);assert.equal(opened.length,0);
 collect(2);assert.equal(row('mine').status,'ready');at('mine',2);
 assert.equal(row('mine').requestMap,2);
 c.dialogResult='cancel';await talk();assert(!guild().jobs.mine.paid);
 c.dialogResult='complete';c.fail=true;await talk();
 assert.equal(row('mine').status,'ready');assert.equal(c.p.coins,8000);
 c.fail=false;await talk();assert.equal(row('mine').status,'completed');assert.equal(c.p.coins,8200);
 assert.equal(c.p.xp,321);assert.equal(c.p.story.life.xp,2);
 await talk();assert.equal(opened.length,1);assert.equal(opened[0].kind,'mine');assert.equal(c.p.coins,8200);
});
test('숙련·명인 도구는 레벨, 위치, 전직, 의뢰 완료, 보유 코인을 확인하고 기존 단계로 되돌리지 않는다',()=>{
 const {c,L,at,give,guild}=world();
 give('mine',1,6,false);c.p.level=30;at('mine');
 const buy=t=>L.buyTool('mine',t).ok;
 assert(!buy(3));guild().jobs.mine.paid=true;
 c.p.level=19;assert(!buy(2));c.p.level=20;at('gather');assert(!buy(2));
 at('mine');c.p.coins=799;assert(!buy(2));c.p.coins=9000;
 c.p.job=null;assert(!buy(2));c.p.job='warrior';
 assert(buy(2));assert.equal(c.p.coins,8200);assert.equal(L.condition('mine').left,60);
 assert(!buy(2));assert(!buy(1));c.p.level=29;assert(!buy(3));c.p.level=30;
 assert(buy(3));assert.equal(c.p.coins,5800);assert(!buy(2));assert(!buy(3));assert(!buy(4));
 assert.equal(c.writes,2);
});
test('저장 실패 · 수정, 기본·고급 강화석, 내구도, 실습, 채집물 재생 시각까지 한 번에 원복한다',()=>{
 const {c,L,give,guild,node,collect,respawn}=world();
 c.p.level=30;give('mine',3);collect(2);respawn();
 const crystal=node(2),gear=c.p.gear,bag=gear.inventory,life=c.p.story.life;
 assert.equal(guild().crystals,1);const before=copy(c.p);
 for(const fail of [true,'throw']){
  c.fail=fail;collect(2);assert.deepEqual(copy(c.p),before);
  assert.equal(c.p.gear,gear);assert.equal(c.p.gear.inventory,bag);
  assert.equal(c.p.story.life,life);assert.equal(c.writes,1);
 }
 c.fail=false;collect(2);
 assert.equal(guild().crystals,0);assert.equal(L.condition('mine').left,98);
 assert.equal(gear.forgeShards,6);assert.equal(gear.forgeHighShards,1);
 assert.equal(c.p.story.materials[crystal.itemId],2);assert.equal(c.writes,2);
});
test('강화석·재료 보관 한도에서는 용량 초과와 내구도·수정 횟수 소실이 없다',()=>{
 const {c,give,guild,node,collect}=world();give('mine');guild().crystals=2;
 const ore=node(2);c.p.gear.forgeHighShards=999999;
 const a=copy(c.p);collect(2);assert.deepEqual(copy(c.p),a);
 c.p.gear.forgeHighShards=0;c.p.gear.forgeShards=999999;
 const b=copy(c.p);collect(2);assert.deepEqual(copy(c.p),b);
 c.p.gear.forgeShards=0;c.p.story.materials={[ore.itemId]:999999};
 const d=copy(c.p);collect(2);assert.deepEqual(copy(c.p),d);assert.equal(c.writes,0);
});
for(const mode of ['채광','길돌'])test(mode+' 중단 · 이동·피해·공격·스킬·슬롯·지도 변경 시 작업과 지급을 취소한다',()=>{
 const interrupts={
  물약후피격:c=>{c.p.hp+=50;c.p.hp-=20;c.LeafGuild.interruptOnHit()},
  이동:c=>c.p.x+=18,피격:c=>c.p.hp--,공격:c=>c.action='attack',기본기:c=>c.keys.add(c.bindings.basic),
  직업기:c=>c.keys.add(c.bindings.job1),이동키:c=>c.keys.add(c.bindings.left),점프:c=>c.keys.add(c.bindings.jump),
  슬롯:c=>c.activeCharacterSlot++,교체:c=>c.p=copy(c.p),맵:c=>c.p.map++,일시정지:c=>c.Story.paused=true,
  로딩:c=>c.leafLoading=true,메뉴:c=>c.menuOpen='inventory'
 };
 for(const [label,interrupt] of Object.entries(interrupts)){
  const {c,G,give,begin,stone,tick}=world();
  give('mine');give('explore');
  if(mode==='채광')begin(2);else stone();
  tick(4);assert(G.motion().progress>0);const owner=c.p,before=copy(owner.story);
  interrupt(c);tick();
  assert(!G.motion(),label);assert.equal(c.writes,0,label);
  for(const who of [owner,c.p]){
   assert.deepEqual(copy(who.story),before,label);assert.equal(who.coins,8000);
   assert.equal(who.gear.forgeShards,undefined);
  }
 }
});
for(const [tier,payout] of [[1,30],[2,60],[3,100]])test('탐사경 '+tier+'단계 · 길돌은 지도당 한 번, 재접속·연타·이전 방문 중복 방지',()=>{
 const {c,G,L,give,guild,stone,tick,reload,last,maps,R}=world();
 c.p.level=30;give('explore',tier);
 const mark=stone();assert.equal(mark.id,maps[3].storyId);assert.equal(mark.y,574);
 assert(R.gatherNodes(maps[3]).every(n=>Math.abs(n.x-mark.x)>=175));
 assert(G.markers().some(n=>n.x===mark.x&&n.kind==='gather'));
 const initial=L.condition('explore').left;
 tick(5);assert.equal(G.motion().kind,'explore');const t=G.motion().progress;
 assert(G.talk());assert.equal(G.motion().progress,t);tick(12);
 assert.equal(c.p.coins,8000+payout);assert.equal(c.p.story.life.xp,1);
 assert.equal(L.condition('explore').left,initial-1);assert(guild().jobs.explore.sites[mark.id]);
 assert(!G.markers().some(n=>n.x===mark.x));assert.equal(c.writes,1);
 reload();stone();tick();assert.match(last(),/이미 기록/);assert.equal(c.writes,1);
 stone(4);tick();assert.equal(c.p.coins,8000+2*payout);assert.equal(c.p.story.life.xp,2);
 assert.equal(L.condition('explore').left,initial-2);assert.equal(Object.keys(guild().jobs.explore.sites).length,2);
});
test('길돌 기록 저장 실패와 파손 · 보상 없이 취소한 뒤 복구·재조사, 두 곳을 채우면 보고 한 번',async()=>{
 const {c,G,L,at,talk,row,give,stone,tick,opened,last}=world();
 give('explore',1,29,false);stone();c.fail=true;const before=copy(c.p);
 tick();assert.deepEqual(copy(c.p),before);assert.match(last(),/저장/);assert(!G.motion());
 c.fail=false;stone();tick();assert.equal(L.condition('explore').left,0);
 assert.equal(row('explore').objectives[0].count,1);assert.equal(c.p.coins,8030);
 stone(4);tick();assert(!G.motion());assert.match(last(),/수리/);assert.equal(c.writes,1);
 at('explore');await talk();assert.equal(L.condition('explore').left,30);
 stone(4);tick();assert.equal(row('explore').status,'ready');assert.equal(c.p.coins,8060);
 at('explore');await talk();assert.equal(row('explore').status,'completed');assert.equal(c.p.coins,8260);
 await talk();assert.equal(opened[0].kind,'explore');assert.equal(c.p.coins,8260);
});

test('원정 마을 여섯 곳 · 원정 대장간에서 같은 수리 요금과 저장 규칙 적용',()=>{
 const {c,G,maps,give,guild}=world();
 c.p.secondJob='paladin';c.p.level=60;
 for(let chapter=0;chapter<6;chapter++){
  c.p.map=maps.push({storyId:'finale_'+chapter+'_0',finale:{stage:0,chapter}})-1;
  give('mine',3,100);const before=c.p.coins;
  c.p.x=650;
  assert(!G.repair('mine').ok);
  c.p.x=400;c.fail=true;
  assert(!G.repair('mine').ok);assert.equal(guild().wear.mine,100);
  assert.equal(c.p.coins,before);c.fail=false;
  assert(G.repair('mine').ok);
  assert.equal(c.p.coins,before-300);assert.equal(guild().wear.mine,0);
  assert(!G.repair('mine').ok);
  c.p.map=maps.push({storyId:'finale_'+chapter+'_1',finale:{stage:1,chapter}})-1;
  give('mine',2,1);assert(!G.repair('mine').ok);
 }
});

test('도구 작업음 · 빠른 도구도 접촉 시점에만 재생하며 취소 후에는 다음 소리가 나지 않는다',()=>{
 const {c,give,sounds,stone,tick,begin,collect}=world();
 give('mine',2);give('gather',3);give('explore',1);
 begin(1);tick(6);assert.deepEqual(sounds,['mechanicBoltClack']);
 c.keys.add('ArrowLeft');tick(1);c.keys.clear();tick();
 assert.deepEqual(sounds,['mechanicBoltClack']);
 sounds.length=0;collect(1);
 assert.deepEqual(sounds.slice(0,2),['mechanicBoltClack','wrenchBounce']);
 sounds.length=0;collect(0);assert.deepEqual(sounds.slice(0,2),['crowWing','crowPin']);
 sounds.length=0;collect(3);assert.deepEqual(sounds.slice(0,2),['crowPin','crowWing']);
 sounds.length=0;stone();tick();assert.deepEqual(sounds,['leafText','questDone']);
});

test('샘·마을 배경 → 생활 NPC → 플레이어 순서와 바람결 두 포탈의 여백',()=>{
 const literal=fs.readFileSync(path.join(__dirname,'rules.json'),'utf8');
 const applied=literal.split('\n').find(x=>x.includes('LeafGuild?.draw(ctx)'));
 assert(applied&&applied.includes('drawMapDecorations();StoryField.drawFalls(time,cam,W);window.LeafGuild?.draw(ctx);'));
 const {G,maps}=world();
 const team=G.people(maps[2]);
 assert.equal(team.length,3);
 for(const {x} of team)for(const gate of [4310,4790])assert(Math.abs(x-gate)>160);
 for(const storyId of ['dawnwall','vowelspring','nightpine','openhand','wordfall','unbound','reedveil','saltflight','tidebreak','cinderpit']){
  const last=['dawnwall','vowelspring','nightpine','openhand'].includes(storyId);
  const staff=G.people({storyId});
  assert.equal(staff.length,3);
  for(const {x} of staff)for(const other of [330,690,last?850:920,1070,1440,1784,1830,2225,2730,last?2480:2040])assert(Math.abs(x-other)>156,storyId);
  assert(staff[2].x-1830>144+79,storyId);
 }
});

test('보리여울 카일, 보물, 알베르트의 울타리와 묘비, 이동한 촌장, 샘까지 각각 독립',()=>{
 const {G,c,maps,give,opened}=world();
 const m={storyId:'boriyeoul',platforms:[{x:1254,y:245,w:171}]};
 c.p.map=maps.push(m)-1;
 const team=G.people(m);
 assert.equal(team.length,3);
 for(const n of team)give(n.kind);
 for(const center of [225,380,493,620,805,1000,1140,1180,1330,1470,1590,1840,1870,2180,2490,2700,2870]){
  for(let dx=-100;dx<=100;dx++){
   c.p.x=center+dx;
   assert(!G.talk(),String(c.p.x));
  }
 }
 assert.equal(opened.length,0);
 for(const n of team){
  Object.assign(c.p,{x:n.x,y:n.y});
  assert(G.talk());assert.equal(opened.at(-1).kind,n.kind);
 }
 Object.assign(c.p,{x:1300,y:245});
 assert(G.atTool('mine'));
});

test('기사단장의 침묵이 active 상태여도 15레벨 생활 편지보다 먼저 보고한다',async()=>{
 const {c,G,guild,talk,dialogs}=world();
 c.p.level=25;
 c.LeafHarvest={owns:id=>id==='knightCommander'};
 assert.equal(G.talk(),false);assert.equal(dialogs.length,0);assert(!guild()?.introduced);
 c.LeafHarvest.owns=()=>false;
 await talk();assert.equal(guild().introduced,true);
});

// No temporary guild actor is put on the field. Travel, purchases and
// reports use the original forge bounds and the same three saved jobs.
function trip(job,chapter){
 const t=world(job),{c,maps}=t;
 function put(stage){
  const storyId='finale_'+chapter+'_'+stage;
  return c.Story.ids[storyId]=maps.push({storyId,name:'원정 '+chapter+'-'+stage,width:3200,min:30,platforms:[],finale:{chapter,stage}})-1;
 }
 const town=put(0),road=put(1);
 Object.assign(c.p,{level:60,x:400,secondJob:({warrior:'darkKnight',mage:'druid',archer:'shadowArcher',fighter:'qigong'})[job],map:town});
 const visit=async kind=>{assert.equal(t.G.visit(kind),true);await new Promise(r=>setImmediate(r))};
 return {...t,visit,town,road};
}
for(const job of Object.keys(jobs))test(job+' · 여섯 원정 대장간의 소개, 초급 실습 수락과 이동 안내',async()=>{
 for(let chapter=0;chapter<6;chapter++){
  const {c,G,town,road,messages,visit,guild,row,reload,dialogs}=trip(job,chapter);
  const log=[];c.LeafHuntLog={push:s=>log.push(s)};
  c.p.map=road;G.tick();assert.equal(messages.length,0);assert.equal(log.length,0);
  assert.equal(row('letter').map,town);assert.equal(row('letter').targetNpcId,'otto');
  assert.equal(G.visitors().length,0);assert(!G.visit('mine'));
  c.p.map=town;G.tick();G.tick();assert.equal(messages.length,0);assert.equal(log.length,1);assert.match(log[0],/보급품/);
  assert.equal(G.people(c.MAPS[town]).length,0);assert.equal(G.visitors().length,3);
  assert(G.visitors().every(r=>r.stage==='letter'));assert(!G.visit('wood'));
  await visit('gather');assert(guild().introduced);
  assert.equal(dialogs[0].lines[0].guildArt,G.visitors()[1].id);
  assert(G.visitors().every(r=>r.stage==='available'));
  for(const k of ['mine','gather','explore']){
   assert.equal(row(k).requestMap,town);assert.match(row(k).description,/원정 대장간/);
   await visit(k);
   assert.equal(guild().jobs[k].from,'finale_'+chapter+'_0');
   assert.equal(G.tool(k),1);assert.equal(G.condition(k).left,30);
   assert.equal(row(k).map,road);assert(!G.buyTool(k,2).ok);
  }
  assert(G.visitors().every(r=>r.stage==='active'&&r.label==='실습 0/2'));
  reload();assert.equal(row('letter').status,'completed');assert.equal(c.p.coins,8000);
 }
});
test('원정지와 마을에서 같은 초급 실습을 이어서 마치고 명인 도구 구매와 수리를 저장한다',async()=>{
 const {c,G,at,talk,visit,town,road,guild,opened,row,collect,reload}=trip('mage',2);
 at('mine');await talk();await talk();assert.equal(G.tool('mine'),1);
 collect(1,road);collect(2,road);
 assert.equal(row('mine').map,town);assert.equal(row('mine').status,'ready');
 Object.assign(c.p,{x:400,map:town});
 assert.equal(G.visitors()[0].stage,'ready');c.fail=true;await visit('mine');assert(!guild().jobs.mine.paid);
 assert.equal(c.p.coins,8000);c.fail=false;await visit('mine');assert.equal(c.p.coins,8200);
 await visit('mine');assert.equal(opened[0].kind,'mine');assert.equal(G.visitors()[0].stage,'paid');
 assert.equal(c.p.coins,8200);assert(G.buyTool('mine',3).ok);assert.equal(c.p.coins,5800);
 reload();assert.equal(G.tool('mine'),3);assert.equal(G.condition('mine').left,100);
 await visit('gather');collect(0,road);collect(3,road);at('gather');
 assert.equal(row('gather').requestMap,1);await talk();reload();
 assert.equal(c.p.coins,6000);assert(guild().jobs.gather.paid);
});
test('원정 수업은 거리·생존·지도·전직·슬롯 및 저장 성공 여부를 다시 검사한다',async()=>{
 const {c,town,G,visit,guild,road}=trip('archer',5),p=c.p;
 for(const patch of [{hp:0},{x:499},{x:301},{y:594},{map:road},{secondJob:null},{level:29}]){
  const before=copy(p);Object.assign(p,patch);assert(!G.visit('mine'));assert.equal(G.visitors().length,0);Object.assign(p,before);
 }
 p.x=498;
 for(const change of [()=>p.x++,()=>p.map=road,()=>p.hp=0,()=>c.activeCharacterSlot++,()=>p.secondJob='heavyArcher',()=>c.fail=true]){
  const before=copy(p);c.during=change;await visit('mine');assert(!guild()?.introduced);
  Object.assign(p,before);c.activeCharacterSlot=0;c.fail=false;
 }
 c.during=null;await visit('mine');assert(guild().introduced);
 c.answer=1;await visit('mine');assert.equal(G.tool('mine'),0);
 c.answer=0;assert(G.visit('mine'));assert(!G.visit('mine'));await new Promise(r=>setImmediate(r));
 assert.equal(G.condition('mine').left,30);assert.equal(c.p.coins,8000);
});

test('초급 실습 전에도 원재료를 얻고 착용 전후 필요한 안내만 표시한다',()=>{
 const {c,G,give,begin,tick,last}=world('warrior');
 c.p.level=14;const ore=begin(1);assert.match(last(),/Lv\.15.*광부.*곡괭이.*강화석/);tick();
 assert.equal(c.p.story.materials[ore.itemId],1);assert.equal(c.p.gear.forgeShards??0,0);
 assert.equal(G.tool('mine'),0);assert.equal(G.log().length,0);
 c.p.level=15;const herb=begin(0);assert.match(last(),/채집가.*낫/);assert.doesNotMatch(last(),/Lv\.15/);tick();
 assert.equal(c.p.story.materials[herb.itemId],1);
 give('mine');begin(2);assert.doesNotMatch(last(),/광부|곡괭이/);tick();
 assert.equal(c.p.gear.forgeShards,1);assert.equal(G.condition('mine').left,29);
});
test('보리여울과 잿빛 관문은 지도 추가 순서 대신 실제 연결된 사냥터와 보고 장소를 안내한다',()=>{
 const {c,maps,give,row,guild,G}=world();
 const id=k=>c.Story.ids[k];
 c.LeafHarvest={unlocked:()=>true};
 function add(storyId,field,prev,next,level){
  const links=[{x:3600,to:prev},{x:150,to:next}].filter(e=>e.to);
  const journey=field?{job:'warrior',key:'ashgate',i:1,part:1,hunt:{}}:null;
  c.Story.ids[storyId]=maps.push({storyId,journey,min:level,name:storyId,width:3800,harvest:{links}})-1;
 }
 add('ag_road',true,'ashgate',null,20);
 add('ashgate',false,'boarGlen','ag_road',20);
 add('boarGlen',true,'barleyWaves','ashgate',20);
 add('barleyWaves',true,'boriyeoul','boarGlen',15);
 add('boriyeoul',false,'barleyFields','barleyWaves',15);
 c.p.map=id('boriyeoul');
 assert.equal(row('letter').map,c.p.map);
 assert.match(row('letter').objectives[0].label,/채집가.*전갈 받기/);
 give('mine',1,0,false);give('explore',1,0,false);
 assert.equal(row('mine').map,id('barleyWaves'));
 assert.equal(row('explore').map,id('barleyWaves'));
 guild().wear.mine=30;
 assert.match(row('mine').fieldNote,/큰 참나무.*수리/);
 guild().wear.mine=0;
 c.p.level=20;c.p.map=id('ashgate');
 assert.equal(row('mine').map,id('ag_road'));
 c.p.map=id('ag_road');guild().jobs.explore.sites={ag_road:true};
 assert.equal(row('explore').map,id('boarGlen'));
 guild().wear.mine=30;
 assert.equal(row('mine').map,id('ashgate'));
 assert.match(row('mine').fieldNote,/무료 수리/);
 assert.equal(G.condition('mine').left,0);
 guild().jobs.mine.a=guild().jobs.mine.b=true;
 assert.equal(row('mine').map,id('ashgate'));assert.equal(row('mine').status,'ready');
});

test('작업할 때만 대상과 겹친 일반 몬스터가 흐려지고 피격되면 원래대로 돌아온다',()=>{
 for(const kind of [0,1,2,3,4]){
  const {c,G,give,begin,stone}=world();
  give(kind===4?'explore':kind===1||kind===2?'mine':'gather');
  const n=kind===4?stone():begin(kind),m={x:n.x,y:n.y,alive:true};
  assert.equal(G.workAlpha(m,34),.38);
  assert.equal(G.workAlpha({...m,roadBoss:true},34),1);
  assert.equal(G.workAlpha({...m,y:n.y-104},34),1);
  assert.equal(G.workAlpha({...m,x:n.x+80},34),1);
  assert.equal(G.workAlpha({...m,x:n.x-56},34),.69);
  G.interruptOnHit();assert.equal(G.workAlpha(m,34),1);
 }
});

for(const kind of ['mine','gather','explore'])test(kind+' · 마지막 사용으로 실습을 마치면 보고와 무료 수리가 한 번에 저장된다',async()=>{
 const {c,G,give,guild,collect,stone,tick,at,talk,last,row,reload,opened}=world();
 give(kind,1,29,false);
 const log=[];c.LeafHuntLog={push:s=>log.push(s)};
 if(kind==='explore'){guild().jobs.explore.sites={previous:true};stone();tick()}
 else{guild().jobs[kind].b=true;collect(kind==='mine'?1:0)}
 assert.equal(row(kind).status,'ready');assert.equal(G.condition(kind).left,0);
 assert.match(last(),/내구도 0/);assert.deepEqual(log,[]);
 at(kind);
 c.dialogResult='cancel';await talk();assert.equal(G.condition(kind).left,0);assert.equal(c.p.coins,kind==='explore'?8030:8000);
 c.dialogResult='complete';c.fail=true;await talk();
 assert.equal(row(kind).status,'ready');assert.equal(G.condition(kind).left,0);
 const before=c.p.coins;c.fail=false;await talk();assert.match(last(),/200코인.*무료 수리 완료/);
 assert.equal(row(kind).status,'completed');assert.equal(G.condition(kind).left,30);assert.equal(c.p.coins,before+200);
 reload();at(kind);await talk();assert.equal(opened.length,1);assert.equal(G.condition(kind).left,30);assert.equal(c.p.coins,before+200);
});
test('원정 사냥터의 수리 안내는 원정 대장간 보급품으로 연결된다',()=>{
 const {c,G,road,give,last}=trip('warrior',0);
 c.p.map=road;
 for(const kind of ['mine','gather','explore']){
  give(kind,3,100);
  assert(!G.canUse(kind));assert.match(last(),/내구도 0.*원정 대장간.*보급품.*수리/);
 }
});

for(const [role,node] of [['mine',1],['gather',0],['gather',3],['explore',null]]){
 test('도구와 복장 로딩 중에는 보상·효과음·내구도 차감 없음 · '+role+' '+node,()=>{
  let time=0;
  const {c,give,tick,stone,begin,G,sounds,last}=world();
  Object.assign(c,{custom:{gender:'female'},AbortController,performance:{now:()=>time},
   LeafWarriorParts:{loadPack:()=>new Promise(()=>{})},LeafFirstJob:{load:()=>({visible:{}}),starterReady(){}},
   LeafFieldOutfit:{loadProfiles(){}},LeafSharedArmor:{}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/events/work-motion.js'),'utf8'),c);
  give(role,3,99);
  const start=()=>node==null?stone():begin(node);
  start();const held=copy(c.p),audio=sounds.length;
  for(let i=0;i<24;i++){tick(1);time+=100}
  assert.equal(G.motion().progress,0);assert.equal(c.writes,0);assert.equal(sounds.length,audio);
  assert.equal(G.condition(role).left,1);assert.deepEqual(copy(c.p),held);
  c.keys.add('ArrowLeft');tick(1);c.keys.clear();assert(!G.motion());
  start();tick(1);time+=8100;tick(1);
  assert(!G.motion());assert.match(last(),/다시 시도/);assert.equal(c.writes,0);
  assert.equal(G.condition(role).left,1);assert.deepEqual(copy(c.p),held);
 });
}
test('길돌 한 곳당 한 번의 수입을 기준으로 산정한 탐사경 가격',()=>{
 const {G}=world();
 for(const role of ['mine','gather','explore'])
  assert.deepEqual(copy(G.tools(role).map(t=>t.price)),role==='explore'?[0,240,480]:[0,800,2400]);
});

for(const job of Object.keys(jobs))test(job+' · 원정 채광 실습은 위층, 지상 경계, 몬스터와 작업 중을 구분한다',async()=>{
 const {c,visit,road,row}=trip(job,0);
 await visit('mine');await visit('mine');c.p.map=road;
 const nodes=c.LeafRoads.gatherNodes(c.MAPS[road]),node=nodes.find(n=>n.kind===2);
 Object.assign(c.p,{x:node.x,y:c.GROUND-111});
 const text=()=>row('mine').fieldNote;
 assert.match(text(),/지상으로 내려가기/);
 c.p.x=node.x+67;c.p.y=c.GROUND-20;assert.match(text(),/지상으로 내려가기/);
 c.p.y=c.GROUND-19;assert.match(text(),/Space/);
 c.mobs=[{alive:true,finale:true,x:node.x,y:c.GROUND}];assert.match(text(),/몬스터 먼저/);
 c.mobs[0].alive=false;assert.match(text(),/Space/);
 c.p.y=c.GROUND;c.p.x=node.x;
 assert(c.LeafRoads.beginGather());assert.match(text(),/채광 중/);
});
