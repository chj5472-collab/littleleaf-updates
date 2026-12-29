'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function launch(){
 const books=Array.from({length:6},(_,i)=>({step:5,boss:1,response:i%2,posted:true}));
 const arc={chapter:5,books},p={hp:90,level:60,story:{journal:{finale:arc}},x:1800,y:574,coins:30,xp:2,map:12};
 const w={p,Story:{paused:false},GROUND:574,started:true,menuOpen:false,activeCharacterSlot:0};
 w.window=w;
 const context=vm.createContext(w);
 for(const file of ['last-leaf','episodes','town-days','town-river','town-pass','town-hearth']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/events/'+file+'.js'),'utf8'),context,{filename:file});
 }
 const api=w.LeafTownDays,calls=[];
 let onOpen=null;
 w.LeafEpisodes={dialogue:w.LeafEpisodes.dialogue,async open(c,a,guard,bg,field){
  assert(guard());assert.equal(field.response,books[c].response);
  const d=field.scene;
  if(onOpen)return onOpen(c,a.episode,d,guard);
  let state=a.episode.state||d.initial({chapter:c,response:books[c].response});
  for(let n=1;n<=90;n++){
   const cmd=d.advice(state),result=d.act(state,cmd,{key:'Space',chapter:c,response:books[c].response});
   assert(d.valid(state));
   a.episode.state=JSON.parse(JSON.stringify(state));
   if(result?.won){a.episode.won=true;return true}
  }
  assert.fail('No finish '+d.title);
 }};
 const play=async([dialog],commit)=>{calls.push(dialog.lines);commit();return true};
 const use=c=>api.talk(c,books[c],play,null);
 return {w,arc,api,p,books,use,calls,setOpen:f=>onOpen=f};
}
test('마을 일손은 수호자를 만난 뒤에만 등장하고 대장간, 전갈, 주인공 보고와 겹치지 않는다',()=>{
 const {api,books,use,p,w}=launch();
 for(const [c,a] of books.entries()){
  assert(!api.info(c,{...a,boss:0}));assert(!api.info(c,{...a,step:4}));assert(!api.info(c,null));
  assert.equal(api.info(c,a).x,1800);
  for(const x of [150,265,400,520,650,850,1040,1190,1340,1530,1610,2070]){
   p.x=x;assert.equal(use(c),false);
  }
  assert.equal(a.homeShift,undefined);
 }
 w.LeafAfterword={pending:c=>c<4,help:c=>c===4,info:c=>c===5};books[5].openedRoad=true;
 for(const [c,a] of books.entries()){
  if(c===5){assert.equal(api.info(c,a).x,1800);continue}
  assert.equal(api.info(c,a).x,275);
  for(const x of [150,248,302,400,650,1680,1800,1920]){
   p.x=x;assert(!use(c));
  }
 }
});
test('여섯 장에 남는 기념품과 회상은 완료한 의뢰, 경험치, 돈과 독립적이다',async()=>{
 const {books,api,p,use,calls}=launch();
 for(const [c,a] of books.entries()){
  a.step=c%2?5:6;
  const before=JSON.stringify(a);
  assert(use(c));await tick();
  assert(a.homeShift.finished&&a.homeShift.won);
  const name=api.scene(c).keepsake(a.homeShift.state);
  assert(name.length>1&&api.journal(c,a).includes(name));
  const {homeShift,...old}=a;assert.equal(JSON.stringify(old),before);
  assert(calls.at(-2).every(r=>['neutral','happy','serious'].includes(r.expression)&&!r.line.includes('@')));
  assert(calls.at(-1).some(r=>r.npcId==='player'));
  const saved=JSON.stringify(a);
  assert(use(c));await tick();assert.equal(JSON.stringify(a),saved);
  assert.deepEqual(calls.at(-2),calls.at(-1));
 }
 assert.equal(p.coins,30);assert.equal(p.xp,2);assert.equal(calls.length,18);
});
test('미완료 기록은 다시 열고 깨진 선택 장면만 복구하고, 이탈한 슬롯의 뒷이야기는 시작하지 않는다',async()=>{
 const {books,use,calls,w,api,setOpen}=launch(),a=books[1];
 a.homeShift={version:1,discovered:true,finished:true,won:true,state:{step:2,prints:['bad']}};
 a.episode={version:1,won:true,state:{extra:true}};
 assert(!api.info(1,a).finished);
 setOpen((c,m,d,guard)=>{m.state=d.initial({chapter:c});w.activeCharacterSlot=2;assert.equal(guard(),false);return true});
 assert(use(1));await tick();
 assert.equal(calls.length,1);assert(!a.homeShift.won);assert(!a.homeShift.finished);
 assert.equal(a.episode.state.extra,true);
 w.activeCharacterSlot=0;setOpen(null);assert(use(1));await tick();
 assert.equal(calls.length,2);assert(a.homeShift.finished);
});
test('완료 화면에서 종료해도 재접속하면 결과 대화만 열린다',async()=>{
 const {books,api,use,calls,setOpen}=launch(),a=books[0];
 setOpen((c,m,d)=>{
  const s=m.state=d.initial({chapter:c});
  for(let i=0;i<80;i++)if(d.act(s,d.advice(s),{key:'Space'})?.won){m.won=true;break}
  return false;
 });
 assert(use(0));await tick();assert(!a.homeShift.finished);assert(a.homeShift.won);
 assert.match(api.journal(0,a),/마무리/);
 setOpen(()=>assert.fail('board replayed'));
 assert(use(0));await tick();assert(a.homeShift.finished);assert.equal(calls.length,2);
});
