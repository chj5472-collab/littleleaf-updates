'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {world,flush}=require('./second-sim.cjs');
function scripts(c,job){
 for(const file of ['road-voices','road-cases',job+'-puzzle']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c,{filename:file});
 }
}
for(const job of ['warrior','mage','archer','fighter'])test(job+' · 목격자 대사, 세 단서와 별개인 추가 조사, 보스 약점',async()=>{
 const c=world(job);scripts(c,job);
 const {p,LeafRoadCases:cases,LeafRoads:r,LeafJobChapters:chap}=c;
 Object.assign(p,{job,level:30});
 const J=p.story.journal;J.pilgrimage={};J.roadCases={};
 const keys=chap.paths[job];
 for(const key of keys){
  const api=chap.active(),plan=api.plan(),q=plan.rows.find(v=>v.total===3);
  assert.equal(api.key,key);
  const voices=c.LeafRoadVoices[key];assert.deepEqual(Object.keys(voices).sort(),['bridge','close','middle','open']);
  for(const part of Object.values(voices)){
   assert(part.length>=4&&part.length%2===0);
   assert(part.every(l=>l.length<=65&&!l.includes('undefined')));
  }
  const map=c.MAPS[p.map=c.Story.ids[q.map]],idx=plan.rows.indexOf(q);
  assert(map.journey.story);const step=J.pilgrimage[key]={step:idx,count:3,seen:[]};
  assert(!cases.spot());let offered=0,dialogue;
  c.StoryEvents.play=async steps=>{dialogue=steps.at(-1).lines;return 'complete'};
  c.LeafEpisodes={active:()=>false,open:async (name,a,valid,b,f)=>{
   offered++;assert.equal(name,key);assert.equal(f.area.includes(map.name),true);assert.equal(a.episode,J.roadCases[key]);assert(valid());
  }};
  assert(chap.conclude());await flush();
  assert.equal(offered,1);assert.equal(J.pilgrimage[key].step,idx+1);
  assert.equal(dialogue.length,1);assert(cases.spot().x<map.width-200);
  p.x=0;assert(!cases.talk());p.x=cases.spot().x;assert(cases.talk());await flush();
  assert.equal(offered,2);assert.equal(J.pilgrimage[key].step,idx+1);
  const boss={road:true,roadBoss:true,source:key};
  assert.equal(r.damage(boss,1000,false,0),1000);
  J.roadCases[key].won=true;assert(!cases.spot());assert(!cases.talk());
  assert.equal(r.damage(boss,1000,false,0),1150);
  assert.equal(r.damage({...boss,roadBoss:false},1000,false,0),1000);
  for(const i of [0,6,12]){
   const row=plan.rows[i];J.pilgrimage[key]={step:i,count:row.total,seen:[]};
   p.map=c.Story.ids[row.map];p.x=c.MAPS[p.map].width/2;
   assert(chap.conclude());await flush();
   assert.equal(dialogue.length,i===6?voices.middle.length+1:i===0?voices.open.length+3:voices.close.length+voices.bridge.length+2);
   if(key==='dawnwall'&&i===6){
    assert(dialogue.every(v=>v.speaker==='모험가'));
    assert.equal(dialogue[1].line,'「'+voices.middle[0]+'」');
   }else assert.equal(dialogue[i===6?1:0].speaker,plan.people[row.who]);
   assert(dialogue.every(v=>v.speaker&&v.line&&['neutral','serious','happy'].includes(v.expression)));
  }
  assert.equal(J.pilgrimage[key].step,13);
 }
});
test('동문 · 잘못 고른 행렬을 취소하고 재접속 후 네 사람을 15박 안에 인도',()=>{
 const c=world('warrior');let scene;c.LeafRoadCases={register(k,s){scene=s}};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/warrior-puzzle.js','utf8'),c);
 let s=scene.initial();
 const use=keys=>{let res;for(const k of keys.split(' ')){res=scene.act(s,k);s=JSON.parse(JSON.stringify(s))}return res};
 assert.equal(use('toggle0 toggle3 up').fx,'bad');assert.equal(s.used,0);
 use('down use right use up');assert.equal(s.used,2);assert.match(scene.hint(s),/전령|정찰병/);
 const last=use('use up right right use right use up use up use right use up');
 assert(last.won);assert.equal(s.used,15);assert.equal(s.safe,15);
});
