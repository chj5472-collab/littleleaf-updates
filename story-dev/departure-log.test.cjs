'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const program=new vm.Script(['windhaven-quests','chapter','quest-log'].map(id=>readFileSync(join(__dirname,'dist','events',id+'.js'),'utf8')).join('\n'));
function fixture(job){
 const w={version:1,route:1,items:{},history:[],active:null,pace:2},journal={windhaven:w,entries:{},muted:[],pins:['side:check']};
 const p={job:null,level:11,map:0,story:{id:'patrol',status:'done',chapter:1,journal,history:{}}};
 const side={id:'side:check',title:'기존 의뢰',status:'active',type:'side',objectives:[]};
 const g={p,started:true,activeCharacterSlot:0,MAPS:[{storyId:'windhaven',name:'바람결 마을'},{storyId:'leafHarbor',name:'바람잎 항구'}],
  Story:{ids:{windhaven:0,leafHarbor:1},current:()=>null,stages:[]},
  Windhaven:{npc:()=>null,indexOf:()=>0},xpToNextLevel:()=>1000,LeafGuild:{log:()=>[side]}};
 g.window=g;program.runInNewContext(g);
 const api=g.LeafWindhaven;
 w.history=api.list().map(q=>q.id);w.index=w.history.length;
 w.destinationJob=job;w.items[api.paths[job].ticket]=1;
 return {g,p,w};
}
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · 승선권부터 첫 하선까지 일반 의뢰와 항구 안내 유지',()=>{
  const {g,p,w}=fixture(job),id='departure:'+job;
  const snapshot=()=>g.LeafQuestLog.snapshot();
  const ticket=g.LeafWindhaven.paths[job].ticket;
  const before=JSON.stringify(p.story);
  assert.equal(snapshot().split,false);
  assert.deepEqual([...snapshot().tracked],[id,'side:check']);
  assert.equal(g.LeafChapter.capitalTask().targetNpcId,'leon');
  assert.match(g.LeafChapter.capitalTask().objectives[0].label,/바람잎 항구/);
  assert.equal(JSON.stringify(p.story),before);
  p.map=1;w.farewellJob=job;
  const q=()=>snapshot().quests.find(q=>q.id===id);
  assert.equal(q().targetNpcId,'miraHarbor');
  assert.equal(q().map,1);assert.match(q().objectives[0].label,/승선권/);
  delete w.items[ticket];assert.equal(q(),undefined);
  w.passageJob=job;
  p.story=JSON.parse(JSON.stringify(p.story));
  assert.match(q().objectives[0].label,/다시/);assert.equal(q().reward,null);
  p.story.journal.windhaven.arrivedJob=job;
  assert.equal(q(),undefined);assert.equal(g.LeafChapter.capitalTask(),null);
  if(job==='warrior'){
   g.Story.ids.caldeonCity=2;g.MAPS.push({storyId:'caldeonCity',name:'칼데온 시가지'});
   p.story.journal.windhaven.cityIntro=true;
   assert.deepEqual([...snapshot().tracked],['caldeon:spring','side:check']);
   return;
  }
  g.LeafFirstOath={plan:()=>({job})};
  g.LeafJobChapters={log:()=>[{id:'oath:'+job,type:'main',status:'active',objectives:[]}]};
  assert.equal(snapshot().split,true);
  assert.deepEqual([...snapshot().tracked],['oath:'+job,'side:check']);
  assert.deepEqual([...p.story.journal.pins],['side:check']);
  assert.equal(snapshot().completedIds.includes(id),false);
 });
}

test('검문 전 귀환한 전사는 승선권을 다시 받지 않고 미라와 성문으로 안내된다',()=>{
 const {g,p,w}=fixture('warrior'),L=g.LeafChapter;
 g.Story.ids={...g.Story.ids,landing_warrior:2,caldeonGate:3,caldeonCity:4};
 for(const id of ['landing_warrior','caldeonGate','caldeonCity'])g.MAPS.push({storyId:id,name:id});
 const main=()=>g.LeafQuestLog.snapshot().quests.filter(q=>q.status==='active'&&q.type==='main');
 w.items={};w.arrivedJob=w.farewellJob='warrior';assert.equal(main().length,0);
 w.passageJob='warrior';const before=JSON.stringify(p.story);
 assert.match(L.passageHint(),/오른쪽 포탈/);
 const [ticket]=main();assert.equal(ticket.id,'departure:warrior:return');
 assert.equal(ticket.reward,null);assert.equal(ticket.targetNpcId,'miraHarbor');
 p.map=1;assert.match(main()[0].objectives[0].label,/미라에게 다시/);
 p.map=2;assert.equal(main()[0].id,'caldeon:gate');assert.equal(main()[0].map,3);
 p.map=3;assert.match(main()[0].objectives[0].label,/검문/);
 assert.equal(JSON.stringify(p.story),before);
 w.gatePermit=true;assert.equal(main()[0].id,'caldeon:arrival');assert.equal(main()[0].map,4);
 p.map=4;w.cityIntro=true;assert.deepEqual([...main()].map(q=>q.id),['caldeon:spring']);
});
