'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const files=['last-leaf','springs','memory-groves','passage-story','passage','job-chapters','finale'];
const scripts=files.map(name=>{
 const file=path.join(__dirname,'dist','events',name+'.js');
 return new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
});
function expedition(chapter,job='warrior',secondJob='darkKnight'){
 const ids={dawnwall:0},events=[],saves=[];
 const books=Array.from({length:chapter+1},(_,i)=>({step:i===chapter?2:6,first:0,last:0,clues:[],patrols:true,boss:i===chapter?0:1}));
 const journal={finale:{chapter,books,ended:false}},book=books[chapter];
 const p={map:0,x:850,y:574,vx:0,vy:0,hp:250,mp:80,level:30+chapter*5,xp:0,kills:0,
  job,secondJob,story:{journal,id:'patrol',status:'done'}};
 const maps=[{storyId:'dawnwall',width:2880,journey:{i:0,key:'dawnwall'}}];
 const g={p,MAPS:maps,GROUND:574,started:true,activeCharacterSlot:0,menuOpen:null,cam:0,mobs:[],
  Windhaven:{data:{springs:{}}},cameraForPlayer:()=>0,CustomEvent:class{},dispatchEvent(){},performance,
  maxHP:()=>310,maxMP:()=>230,hud(){},msg(){},xpToNextLevel:()=>5000,gainXP(n){p.xp+=n;g.save()},
  save(){saves.push(JSON.parse(JSON.stringify(p)));return true},
  StoryEvents:{active:()=>false,async play(steps){events.push(steps);return 'complete'}},
  Story:{ids,paused:false,scatter(){},useLocalPortal(){
   // The ordinary door still accepts partial pixels (story.js). A missed
   // passage override would silently send the hero straight to field two.
   const e=maps[p.map].localLinks.find(d=>Math.abs(p.x-d.x)<140&&Math.abs(p.y-g.GROUND)<=20);
   if(!e)return false;
   g.loadMap(ids[e.to]);p.x=e.arrival;return true;
  }},
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),
  loadMap(index){
   assert.ok(maps[index]);Object.assign(p,{map:index,x:220,y:g.GROUND,vx:0,vy:0});
   p.story.place=maps[index].storyId;g.mobs=[];
   if(maps[index].finale)g.LeafFinale.enter();
  }
 };
 g.window=g;vm.createContext(g);
 for(const script of scripts)script.runInContext(g);
 g.LeafFinale.install(maps,ids);
 book.passage=g.LeafPassage.fresh();
 return {g,p,ids,maps,journal,book,events,saves,go:id=>g.loadMap(ids[id]),f:g.LeafFinale};
}
const bounds=[[139.5,0,true],[-139.5,-20,true],[139.5,20,true],[0,-20,true],[140,0,false],[-140,0,false],[0,21,false],[0,-21,false]];
function checkGate(w,from,x,to){
 for(const [dx,dy,inside] of bounds){
  w.go(from);
  Object.assign(w.p,{x:x+dx,y:w.g.GROUND+dy});
  const label=from+' → '+to+' at ('+dx+', '+dy+')';
  assert.equal(w.f.portal(),inside,label);
  assert.equal(w.maps[w.p.map].storyId,inside?to:from,label);
 }
}
for(const c of [0,1,2,3,4,5])test('chapter '+(c+1)+' · first field gate precedence at fractional and vertical edges',()=>{
 const w=expedition(c),from='finale_'+c+'_1',x=w.maps[w.ids[from]].width-150;
 checkGate(w,from,x,'passage_'+c);
 assert.equal(w.book.step,2);assert.equal(w.book.passage.status,'open');
 w.book.passage.status='skip';
 checkGate(w,from,x,'finale_'+c+'_2');
 assert.equal(w.book.passage.status,'skip');
});
test('chapter 1 · both the expedition exit and the gate back use travel range',()=>{
 const w=expedition(0);
 checkGate(w,'finale_0_0',150,'dawnwall');
 checkGate(w,'dawnwall',850,'finale_0_0');
});
test('chapter 6 · sanctuary exit keeps the ordinary travel range',()=>{
 const w=expedition(5),id='finale_5_4';
 w.p.level=60;Object.assign(w.book,{step:5,boss:1});
 checkGate(w,id,w.maps[w.ids[id]].width-150,'finale_5_0');
 assert.equal(w.book.step,5);assert.equal(w.book.boss,1);
});
test('chapter 5 · the spring wins the midpoint tie and remains the revive point after a chapter 6 lesson',async()=>{
 const w=expedition(5),{p,g,journal,go,f,events}=w;
 go('finale_4_0');p.x=1115;
 assert.equal(f.talk(),true);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(events.length,0);assert.equal(journal.mastery,undefined);
 assert.equal(p.story.springs.last,'spring_finale_4_0');
 assert.equal(p.hp,g.maxHP());assert.equal(p.mp,g.maxMP());
 go('finale_5_0');p.x=1190;
 assert.equal(f.talk(),true);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(events.length,1);assert.equal(journal.mastery.abyssJudgment,0);
 assert.equal(p.story.springs.last,'spring_finale_4_0');
 go('passage_5');p.hp=0;assert.equal(g.LeafSprings.revive(),true);
 assert.equal(p.map,w.ids.finale_4_0);assert.equal(p.x,1040);
 assert.equal(journal.mastery.abyssJudgment,0);
});
test('mentor side of the spring boundary includes fractional player positions in both towns',async()=>{
 for(const chapter of [4,5])for(const x of [1115.01,1115.5,1116,1120,1127,1130,1190,1264.99]){
  const w=expedition(chapter);
  w.go('finale_'+chapter+'_0');w.p.x=x;
  assert.equal(w.f.talk(),true,String(x));await new Promise(resolve=>setImmediate(resolve));
  assert.equal(w.events.length,1,String(x));
  assert.equal(w.journal.mastery.abyssJudgment,0);
  assert.equal(w.p.story.springs?.last,undefined);
  assert.equal(w.p.hp,250);
 }
});
for(const [job,second,id] of [['warrior','darkKnight','abyssJudgment'],['mage','druid','druidWorldTree'],
 ['archer','heavyArcher','siegeMarch'],['archer','shadowArcher','shadowLegion']]){
 test(second+' · only patrol fields can be the local mastery target',()=>{
  for(const c of [4,5]){
   const w=expedition(c,job,second),base='finale_'+c+'_';
   w.journal.mastery={[id]:5};
   const quest=()=>w.g.LeafJobChapters.log().find(q=>q.id==='mastery:'+id);
   for(const from of [base+0,base+1,base+2,base+3,base+4,'memory_grove_'+c,'passage_'+c]){
    w.go(from);
    const stage=w.maps[w.p.map].finale.stage,target=[1,2,3].includes(stage)?from:base+1;
    const q=quest();assert.equal(q.status,'active');assert.equal(q.map,w.ids[target],from);
    assert.equal(q.region,w.maps[w.ids[target]].name);
   }
   w.journal.mastery[id]=20;
   assert.equal(quest().status,'ready');assert.equal(quest().map,w.ids[base+0]);
  }
 });
}
test('one kill crossing both thresholds never saves partial mastery or patrol progress',()=>{
 const w=expedition(4),{journal,book,f,g,saves}=w;
 journal.mastery={abyssJudgment:19};book.step=1;book.first=f.goal(4,1)-1;
 w.go('finale_4_1');saves.length=0;
 const enemy=g.mobs[0];enemy.alive=false;
 f.killed(enemy);f.killed(enemy);
 assert.ok(saves.length);
 for(const saved of saves){
  const j=saved.story.journal;
  assert.equal(j.mastery.abyssJudgment,20);assert.equal(j.finale.books[4].step,2);
  assert.equal(j.finale.books[4].first,f.goal(4,1));assert.equal(saved.kills,1);
  assert.equal(saved.xp,w.p.xp);
 }
});
test('underleveled patrols can visit the next town and return from there without advancing the campaign',()=>{
 const w=expedition(0),{g,f,p,book,maps,ids,journal}=w,notes=[];
 g.msg=t=>notes.push(t);
 Object.assign(book,{step:3,patrols:true,last:f.goal(0,3)-1});
 w.go('finale_0_3');const target=g.mobs[0];target.alive=false;f.killed(target);
 assert.equal(book.step,4);assert.match(notes.at(-1),/35레벨까지 .*EXP/);
 const objectives=JSON.stringify(book);
 for(const id of ['finale_0_4','finale_1_0']){
  p.x=maps[p.map].width-150;assert(f.portal());assert.equal(p.map,ids[id]);
  assert.equal(g.mobs.length,0);
 }
 const pins=f.miniMarkers();
 assert.equal(pins.find(m=>m.x===650).kind,'npc');
 assert(pins.some(m=>m.x===1340&&m.name.includes(maps[ids.finale_0_0].name)));
 assert.equal(f.nextStop(maps[ids.finale_0_3]),'기억의 길');
 p.x=650;assert(f.talk());assert.match(notes.at(-1),/기억의 길/);
 assert.equal(journal.finale.chapter,0);assert.equal(journal.finale.books[1].step,0);
 p.x=1340;assert(f.talk());assert.equal(p.map,ids.finale_0_0);
 assert(!f.miniMarkers().some(m=>m.x===1340));
 assert.equal(JSON.stringify(book),objectives);
});
test('residents recall both choices and have a separate greeting for older accounts',async()=>{
 const w=expedition(5),{f,p,g,events,journal}=w;
 for(let i=0;i<5;i++){
  const replies=new Set();w.go('finale_'+i+'_0');
  for(const choice of [0,1,undefined]){
   const a=journal.finale.books[i];a.response=choice;
   const before=JSON.stringify(a);p.x=650;assert(f.talk());await new Promise(setImmediate);
   const lines=events.at(-1).find(x=>x.type==='dialogue').lines;
   assert.equal(lines[0].npcId,g.LastLeaf.rows[i].speaker[0]);
   assert(lines.every(v=>v.line.length&&v.speaker));replies.add(lines[0].line);
   assert.equal(JSON.stringify(a),before);assert.equal(p.xp,0);
  }
  assert.equal(replies.size,3);
 }
});

test('2차 전직 후 여는 원정문은 잿빛 관문과 보리여울의 생활 상점 앞을 비운다',()=>{
 const w=expedition(1),{g,maps,p,f}=w;
 for(const [storyId,width,x,locals,counters] of [
  ['ashgate',2880,542,[990,1350,1660,2030,2360],[765,1845,2560]],
  ['boriyeoul',3152,2180,[380,620,805,1000,1140,1840,2700,2870],[1370,2025,2335]]
 ]){
  const m={storyId,width,spring:{x},npcs:locals.map(x=>({x})),localLinks:[{x:150},{x:width-150}]};
  g.LeafGuild={people:()=>counters.map(x=>({x}))};
  p.map=maps.push(m)-1;
  const gate=f.travelMarker();
  assert(gate,storyId);
  for(const pos of [...locals,...counters,x,150,width-150])assert(Math.abs(pos-gate.x)>150,storyId);
  for(const exit of m.localLinks)assert(Math.abs(exit.x-gate.x)>=280,storyId);
  p.x=gate.x;
  assert(f.portal());assert.equal(maps[p.map].storyId,'finale_1_0');
 }
});
