'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
const logic=js.slice(js.indexOf(' function opportunities('),js.indexOf(' function showDetail('));
const MAPS=[{name:'산들 마을',journey:{key:'dawnwall',i:0}},{name:'기슭',journey:{key:'dawnwall',i:1}},{name:'지난 마을',journey:{key:'wordfall',i:0}}];
function setup(){
 const p={level:26,map:0,story:{journal:{muted:[]}}};
 const list=vm.runInNewContext('(()=>{'+logic+';return opportunities})()',{p,MAPS,number:String});
 const q={id:'vow:dawnwall:1',type:'main',status:'active',objectives:[{kind:'kill'}]};
 const r=(i,status='available',k='dawnwall',map=0)=>({id:'survey:'+k+':'+i,map,type:'side',npc:'기록관 마렌',status,reward:{xp:100+i}});
 const v={split:true,quests:[q],tracked:[q.id]};
 return {p,q,v,r,show:()=>list(q,v)};
}
test('The offer link is optional and leaves the selected requests intact',()=>{
 const {p,v,r,show}=setup();v.quests.push(r(0),r(1),r(2),r(3));
 const old=JSON.stringify({p,v});
 assert.equal(show()[0].id,r(0).id);assert.match(show()[0].detail,/4건 완료 시 406 EXP/);
 assert.equal(old,JSON.stringify({p,v}));
});
test('Group only ready XP and prioritise it ahead of available work',()=>{
 const {v,r,show}=setup();
 v.quests.push({...r(1),id:'dispatch:dawnwall:1'},r(0,'active'),r(1,'ready'),r(2,'ready'),r(3,'completed'));
 const a=show();assert.equal(a.length,2);assert.equal(a[0].id,r(1).id);
 assert.match(a[0].detail,/2건 보고.*\+203 EXP/);assert.match(a[1].line,/부탁 받기/);
});
test('Muted, closed, claimed and already tracked hints do not duplicate a card',()=>{
 const {p,v,r,show}=setup();
 v.quests.push(r(0,'ready'),r(1,'ready'),r(2,'completed'),{...r(3,'ready'),claimed:true});
 p.story.journal.muted=[r(0).id];v.tracked.push(r(1).id);
 assert.equal(show().length,1);assert.equal(show()[0].tracked,true);
 p.story.journal.muted.push(r(1).id);assert.equal(show().length,0);
});
test('Earlier reports can be found from training, not while working in another field',()=>{
 const {p,v,q,r,show}=setup();p.map=1;
 v.quests.push(r(1,'ready','wordfall',2));assert.equal(show().length,0);
 q.id='vow:dawnwall';q.objectives=[{kind:'level'}];assert.match(show()[0].line,/지난 마을 · 마렌에게 1건 보고/);
 p.level=30;assert.equal(show().length,0);
});
test('Bundled Maren records open a completed objective, never the first unfinished species survey',()=>{
 const {v,q,r,show}=setup();
 q.id='vow:dawnwall';q.objectives=[{kind:'level'}];
 const entry=(i,count,status)=>({...r(i,status,'wordfall'),reportAt:'dawnwall',objectives:[{count,total:1}]});
 v.quests.push(entry(0,0),entry(1,1,'ready'),entry(2,0),entry(3,1));
 const [offer]=show();
 assert.equal(offer.id,'survey:wordfall:3');
 assert.match(offer.detail,/2건 보고.*204 EXP/);
 v.quests.pop();
 assert.equal(show()[0].id,'survey:wordfall:1');
});
test('No stale hints after promotion or outside current job stories',()=>{
 const {p,v,q,r,show}=setup();v.quests.push(r(0));
 p.secondJob='druid';assert.equal(show().length,0);p.secondJob=null;
 v.split=false;assert.equal(show().length,0);v.split=true;
 q.id='lastleaf:0';assert.equal(show().length,0);q.id='vow:dawnwall:1';
 q.status='completed';assert.equal(show().length,0);
});

test('현장 의뢰 안내 · 수락 전과 후, 다른 추적, 끄기, 보고 대기',()=>{
 const {p,v,r,show}=setup();p.map=1;
 const request={...r(1),id:'dispatch:dawnwall:1',npc:'수련생 아루',siteHint:{town:'수련원',object:'찻잔 가마'}};
 const note={...r(2,'active'),fieldNote:'푸른 탁본 조사'};
 v.quests.push(request,note);v.tracked.push(note.id);
 assert.equal(show()[0].line,'수련원 · 아루에게 부탁 받기');
 assert.match(show()[0].detail,/찻잔 가마.*101 EXP/);
 request.status='active';assert.equal(show()[0].line,'오른쪽 · 찻잔 가마 조사');
 request.siteHint.started=true;assert.match(show()[0].line,/이어 하기/);
 v.tracked.push(request.id);assert.equal(show().length,0);
 v.tracked.pop();p.story.journal.muted=[request.id];assert.equal(show().length,0);
 p.story.journal.muted=[];request.status='ready';assert.equal(show().length,0);
 request.status='active';delete request.siteHint;assert.equal(show().length,0);
 v.tracked.pop();assert.equal(show()[0].id,note.id);
});

test('보리여울을 떠나기 전의 현장 의뢰는 마을 안에서만 추천하고 진행을 바꾸지 않는다',()=>{
 const p={job:'warrior',map:0,story:{journal:{muted:[]}}};
 const offer=vm.runInNewContext('(()=>{'+logic+';return opportunities})()',{p,MAPS:[{storyId:'boriyeoul'},{storyId:'barleyWaves'}],number:String});
 const main={type:'main',status:'active',id:'harvest:4'};
 const q=id=>({id:'side:'+id,npc:'주민',title:'보리여울 마을',status:'available',reward:{xp:130}});
 const v={split:true,tracked:[main.id],quests:[main,q('lost-sheep'),q('mill-repair')]};
 const before=JSON.stringify({p,v});
 assert.equal(offer(main,v)[0].id,'side:lost-sheep');assert.equal(JSON.stringify({p,v}),before);
 p.map=1;assert.equal(offer(main,v).length,0);
 p.map=0;main.id='harvest:10';assert.equal(offer(main,v)[0].id,'side:mill-repair');
 v.quests[2].claimed=true;p.story.journal.muted.push('side:lost-sheep');assert.equal(offer(main,v).length,0);
});

test('마을로 돌아가는 미수락 의뢰는 현장에서 바로 남길 수 있는 마렌 기록 뒤에 표시한다',()=>{
 const {v,p,r,show}=setup();p.map=1;
 const request={...r(1),id:'dispatch:dawnwall:1',npc:'수련생 아루',siteHint:{town:'수련원',object:'찻잔 가마'}};
 const note={...r(1),fieldNote:'채집하기 · 서로 다른 사냥터 1/2곳',objectives:[{count:1,total:2}]};
 v.quests.push(request,note);
 const both=show();assert.equal(both[0].id,note.id);assert.equal(both[1].id,request.id);
 assert.match(both[0].line,/채집 1\/2곳.*마렌 보고 \+101 EXP/);
 assert.equal(request.status,'available');assert.equal(note.status,'available');
 request.status='active';assert.equal(show()[0].id,request.id);
 request.status='available';p.story.journal.muted=[note.id];assert.equal(show()[0].id,request.id);
 p.story.journal.muted=[];note.fieldNote='';assert.equal(show()[0].id,request.id);
});
