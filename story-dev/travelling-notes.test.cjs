'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {world,flush}=require('./second-sim.cjs');
const jobs=['mage','archer','fighter'];
function route(job){
 const c=world(job),api=c.LeafJobChapters,[a,b,next]=api.paths[job],j=c.p.story.journal;
 Object.assign(c.p,{job,level:14,x:1070,hp:130});
 Object.assign(j,{muted:[],pins:[],pilgrimage:{[a]:{step:13,count:0,seen:[]}},rubbings:{[a]:true}});
 c.loadMap(c.Story.ids[b]);
 const log=()=>api.log().filter(q=>q.id.startsWith('survey:'));
 const talk=async()=>{assert(api.speak());await flush()};
 return {c,api,j,a,b,next,log,talk};
}
for(const job of jobs){
 test(job+' · 완료한 기록만 다음 기록관에게 전달하고 원래 장부에 한 번만 결제',async()=>{
  const {c,api,j,a,b,next,log,talk}=route(job);
  const old=()=>log().filter(r=>r.id.startsWith('survey:'+a+':'));
  const before=JSON.stringify(c.p);
  assert.equal(new Set(log().map(q=>q.id)).size,6);
  assert.equal(old().length,2);
  assert(old().every(q=>q.status==='available'&&q.reportAt===b&&q.map===c.Story.ids[b]&&q.requestMap===c.Story.ids[a]));
  assert.equal(api.archiveMark(next),null);assert.equal(JSON.stringify(c.p),before);
  const expected=old().reduce((n,q)=>n+q.reward.xp,0);
  await talk();assert.equal(c.xp,0);assert.equal(api.archive().mark,'report');
  const signed=old();
  assert.equal(signed.length,4);assert.equal(signed.filter(r=>r.status==='ready').length,2);
  assert(signed.filter(r=>r.status==='active').every(r=>!r.reportAt&&c.MAPS[r.map].journey.key===a));
  await talk();assert.equal(c.xp,expected);
  assert.deepEqual(Object.keys(j.surveys[a].paid),['2','3']);assert.deepEqual(Object.keys(j.surveys[b].paid),[]);
  assert.equal(api.archiveMark(a),null);
  assert.equal(api.active().current().id,'vow:'+b+':0');assert.equal(j.pins.length,0);
  c.loadMap(c.Story.ids[a]);await talk();assert.equal(c.xp,expected);
  c.loadMap(c.Story.ids[b]);await talk();assert.equal(c.xp,expected);
 });
 test(job+' · 다른 저장 슬롯으로 바뀌면 접수 중단, 보고 전 이동하면 지급 중단',async()=>{
  const {c,j,a,b,talk}=route(job);
  c.StoryEvents.play=async()=>{c.activeCharacterSlot=1;return 'complete'};
  await talk();assert(!j.surveys);
  c.activeCharacterSlot=0;c.StoryEvents.play=async()=>'skip';await talk();
  c.StoryEvents.play=async()=>{c.loadMap(c.Story.ids[a]);return 'complete'};
  await talk();assert.equal(c.xp,0);assert.equal(Object.keys(j.surveys[a].paid).length,0);
  c.loadMap(c.Story.ids[b]);c.p.level=30;
  assert(c.LeafJobChapters.archive().rows.every(r=>r.id.startsWith('survey:'+b+':')));
 });
 test(job+' · 관찰할 종과 서식지는 실제 미등록 몬스터로 갱신',async()=>{
  const {c,api,b,log,talk}=route(job);
  await talk();
  const book=c.p.story.monsterBook={entries:{}};
  const animals=()=>log().find(r=>r.id==='survey:'+b+':0');
  for(let i=0;i<4;i++){
   const q=animals(),m=c.MAPS[q.map],slot=m.journey.hunt.slots.find(s=>!book.entries[b+'/'+s.monsterId]);
   const o=q.objectives[0];assert.equal(o.count,i);assert(o.label.includes(m.name));
   assert(o.label.includes(api.active().plan().enemies[slot.monsterId]));
   book.entries[b+'/'+slot.monsterId]={kills:30};
  }
  assert.equal(animals().status,'ready');assert.equal(animals().map,c.p.map);
 });
}
test('서명한 지난 기록은 다음 마을 의뢰 수락 전에도 보고 가능',async()=>{
 const {c,api,j,a,b,talk}=route('mage');
 j.surveys={[a]:{paid:{},copy:true}};
 assert.equal(api.archiveMark(b),'report');
 await talk();assert(c.xp>0);assert(!j.surveys[b]);
 assert.equal(api.archiveMark(b),'sideOffer');
});

for(const job of [...jobs,'warrior'])test(job+' · 첫 출발 전에만 마렌을 소개하고 수첩 수락은 직접 선택',async()=>{
 for(const state of ['new','accepted','muted']){
  const c=world(job),api=c.LeafJobChapters,[key]=api.paths[job],j=c.p.story.journal;
  Object.assign(c.p,{job,level:job==='warrior'?25:10,hp:200});
  if(state==='accepted')j.surveys={[key]:{paid:{}}};
  if(state==='muted')j.muted=['survey:'+key+':1'];
  c.loadMap(c.Story.ids[key]);c.p.x=c.MAPS[c.p.map].width/2;
  let dialog;
  c.StoryEvents.play=async steps=>{dialog=steps.find(s=>s.type==='dialogue');return 'complete'};
  assert(c.LeafRoads.talk());await flush();
  assert.equal(dialog.lines.filter(l=>l.line.includes('마렌')).length,state==='new'?1:0);
  assert.equal(!!j.surveys,state==='accepted');assert.equal(api.active().current().id,'vow:'+key+':1');
 }
});
