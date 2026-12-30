'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {world}=require('./second-sim.cjs');
const careers={warrior:'paladin',mage:'druid',archer:'shadowArcher',fighter:'qigong'};
function expedition(job){
 const c=world(job),{p,MAPS,Story}=c;
 for(const file of ['gear/materials','gear/expedition-shop','events/life','events/guild','events/last-leaf',
  'events/passage-story','events/passage','events/finale']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c,{filename:file});
 }
 const f=c.LeafFinale,g=c.LeafGuild,j=p.story.journal;
 f.install(MAPS,Story.ids);
 Object.assign(p,{job,secondJob:careers[job],x:400,hp:200});
 // Older accessible job fields must be installed before these roads. Without
 // them the previous global first-match fallback could not be reproduced.
 j.pilgrimage=Object.fromEntries(c.LeafJobChapters.paths[job].map(key=>[key,{step:13,count:0,seen:[]}]));
 function start(chapter){
  const at=i=>Story.ids['finale_'+chapter+'_'+i],town=at(0),first=at(1),second=at(2);
  p.level=MAPS[first].min;p.map=town;
  j.finale={chapter,books:Array.from({length:6},(_,i)=>({step:i<chapter?6:1,first:0,last:0,boss:0,clues:[]}))};
  const guild={introduced:true,tools:{explore:1},jobs:{explore:{from:MAPS[town].storyId,sites:{}}},wear:{}};
  p.story.life={guild};
  const row=()=>g.log().find(q=>q.id==='guild:explore');
  return {town,first,second,guild,row,book:j.finale.books[chapter]};
 }
 return {c,p,MAPS,f,g,start};
}
for(const job of Object.keys(careers))test(job+' · 첫 길돌 다음에는 같은 원정지의 두 번째 길돌과 실제 요구 레벨을 안내한다',()=>{
 const {c,p,MAPS,f,g,start}=expedition(job);
 for(let chapter=0;chapter<6;chapter++){
  const {town,first,second,guild,row,book}=start(chapter);
  const target=MAPS[second],lv=target.min;
  assert.equal(row().map,first);assert(g.monument(MAPS[first]));
  guild.jobs.explore.sites[MAPS[first].storyId]=true;
  for(p.level=lv-2;p.level<lv;p.level++){
   for(const at of [town,first,second]){
    p.map=at;
    const old=JSON.stringify(p),q=row();
    assert.equal(q.map,second);assert.equal(q.requestMap,town);
    assert.equal(q.region,target.name);assert.equal(q.objectives[0].count,1);
    assert(q.fieldNote.includes('Lv. '+lv+'부터'));assert(q.description.includes(q.fieldNote));
    assert(!c.LeafRoads.fieldEligible(target));assert(!g.monument(target));
    assert(!g.markers().some(m=>m.name==='잎맥 길돌'));
    assert.equal(JSON.stringify(p),old);
   }
  }
  assert.equal(p.level,lv);assert(c.LeafRoads.fieldEligible(target));
  assert.equal(row().map,second);assert(!row().fieldNote);assert(g.monument(target));
  assert(g.markers().some(m=>m.name==='잎맥 길돌'));
  p.map=first;
  assert.equal(f.nextStop(target),target.name);
  Object.assign(book,{step:2,patrols:true,passage:c.LeafPassage.fresh()});
  assert.equal(f.nextStop(target),MAPS[c.Story.ids['passage_'+chapter]].name);
  guild.wear.explore=30;
  assert.equal(row().map,town);assert.match(row().fieldNote,/무료 수리/);
  guild.jobs.explore.sites[target.storyId]=true;
  assert.equal(row().map,town);assert.equal(row().status,'ready');assert.match(row().fieldNote,/보급품/);
 }
});
test('원정 대장간 한 곳에 보고를 우선 표시하고 완료 후 일반 상인으로 돌아간다',()=>{
 const {p,f,g,start}=expedition('mage');
 for(let chapter=0;chapter<6;chapter++){
  const {guild}=start(chapter);
  const pin=()=>{
   const pins=f.miniMarkers(),smith=pins.filter(n=>n.x===400);
   assert.equal(smith.length,1);assert.equal(pins.find(n=>n.x===1530).kind,'npc');
   return smith[0];
  };
  guild.introduced=false;
  assert.equal(g.smithMark(),'sideOffer');assert.match(pin().name,/일반 의뢰/);
  guild.introduced=true;assert.equal(g.smithMark(),'sideOffer');
  guild.jobs.mine={a:true,b:true}; // gather is still unsigned
  const before=JSON.stringify(guild);
  for(const x of [400,1040,1530,2070]){
   p.x=x;
   assert.equal(g.smithMark(),'report');assert.equal(pin().kind,'questNpc');assert.match(pin().name,/보고/);
  }
  assert.equal(JSON.stringify(guild),before);
  guild.jobs.mine.paid=true;assert.equal(g.smithMark(),'sideOffer');
  guild.jobs.gather={};assert.equal(g.smithMark(),null);assert.equal(pin().kind,'npc');
  guild.jobs.gather.paid=guild.jobs.explore.paid=true;
  assert.equal(pin().kind,'npc');assert.equal(pin().name,'원정 대장간');
  p.secondJob=null;assert.equal(g.smithMark(),null);p.secondJob=careers.mage;
 }
});
test('원정 편지와 생활 의뢰는 바로 옆 포탈과 한 칸 건너는 포탈을 구분한다',()=>{
 const {c,p,MAPS,f,start}=expedition('mage');
 const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
 const draw=vm.runInContext(`(()=>{
  const hud={},summary={},ico=()=>'',symbol=()=>'',escape=String,number=String;
  const academyGoal=()=>null,returnScroll=()=>null;
  ${js.slice(js.indexOf(' function splitHud('),js.indexOf(' function returnScroll('))}
  return quest=>{splitHud([quest],'Q');return hud.innerHTML};
 })()`,c);
 for(let chapter=0;chapter<6;chapter++){
  const {town,first,second,guild,row,book}=start(chapter);
  book.seals=[];p.level=MAPS[second].min;guild.jobs.explore.sites[MAPS[first].storyId]=true;
  const letter=f.extras().find(q=>q.id==='lastleaf:post:'+chapter);
  assert.equal(letter.map,second);
  for(const q of [letter,row()]){
   assert.equal(q.map,second);
   p.map=town;let card=draw(q);
   assert(card.includes('오른쪽 → 포탈 · '+MAPS[first].name),card);
   assert(card.includes(MAPS[second].name));
   p.map=first;card=draw(q);
   assert(card.includes('오른쪽 → 포탈 · '+MAPS[second].name),card);
   p.map=second;assert(!draw(q).includes('포탈 · '));
   p.map=c.Story.ids['finale_'+chapter+'_3'];card=draw(q);
   assert(card.includes('← 왼쪽 포탈 · '+MAPS[second].name),card);
  }
 }
});
