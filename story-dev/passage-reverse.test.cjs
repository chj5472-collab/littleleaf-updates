'use strict';
// A traveler can revive at a later town's spring and arrive at the second
// field from the right, without walking past the passage on the first field.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const scripts=['passage','finale'].map(name=>new vm.Script(
 readFileSync(join(__dirname,'dist','events',name+'.js'),'utf8'),{filename:name+'.js'}));
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(c=0){
 const book={step:2,clues:[],boss:0,patrols:true},arc={chapter:c,books:[],ended:false};
 arc.books[c]=book;
 const p={job:'mage',secondJob:'druid',level:30+5*c,xp:0,x:740,y:574,vy:0,hp:200,story:{journal:{finale:arc}}};
 const ids={},MAPS=[],rows=[],traces=[],chapters=[],steps=[],saved=[];
 for(let i=0;i<=4;i++){
  const id='finale_'+c+'_'+i;ids[id]=MAPS.length;
  MAPS.push({storyId:id,name:'길'+i,finale:{chapter:c,stage:i}});
 }
 const passage={storyId:'passage_'+c,name:'동행',finale:{chapter:c,stage:6,passage:true}};
 ids[passage.storyId]=MAPS.push(passage)-1;p.map=2;
 rows[c]={places:MAPS.map(m=>m.name),speaker:['id','안내인']};traces[c]=['첫 조사','둘째 조사','셋째 조사'];
 chapters[c]={title:'동행',rooms:['첫 방','둘째 방','셋째 방']};
 const ctx=vm.createContext({
  p,MAPS,LastLeaf:{rows,traces,lines:s=>[s]},LeafPassageStory:{chapters},
  Story:{ids,paused:false},StoryEvents:{active:()=>false,play:async list=>{
   steps.push(list[0]);
   if(list[0].type==='choice'){
    if(ctx.pick===undefined)return 'skip'; // Esc closes the window without choosing either option.
    list[0].select(ctx.pick);
   }
   return 'complete';
  }},
  started:true,activeCharacterSlot:0,menuOpen:false,GROUND:574,mobs:[],immune:0,cam:0,
  loadMap:i=>{p.map=i;ctx.LeafPassage.enter(MAPS[i])},cameraForPlayer:()=>0,
  xpToNextLevel:()=>1000,gainXP:n=>{p.xp+=n},msg(){},hud(){},
  save(){saved.push(JSON.parse(JSON.stringify(book)));return true}
 });
 ctx.window=ctx;for(const script of scripts)script.runInContext(ctx);
 book.passage=ctx.LeafPassage.fresh();
 async function clue(pick){ctx.pick=pick;assert.equal(ctx.LeafFinale.talk(),true);await settle()}
 return {ctx,p,book,clue,steps,passage,saved};
}
test('역방향 진입 · 여섯 장 모두 다음 포탈은 왼쪽의 입구 방향, 첫 표식에서 협력 던전 선택',async()=>{
 for(let c=0;c<6;c++){
  const {ctx,p,book,clue,steps,passage,saved}=fixture(c);
  for(const i of [4,3,2,1]){
   p.map=i;
   assert.equal(ctx.LeafFinale.nextStop(passage),i===1?passage.name:ctx.MAPS[i-1].name);
  }
  p.map=2;p.x=[740,1590,2430][c%3];
  await clue(0);
  assert.equal(steps[0].type,'choice');assert.match(steps[0].options[0],/함께/);
  assert.equal(ctx.MAPS[p.map],passage);assert.equal(book.passage.status,'open');
  assert.equal(saved.at(-1).passage.status,'open');assert.equal(book.clues.length,0);assert.equal(p.xp,0);
 }
});
test('취소하면 미수령 유지, 진행 중인 방과 전투 차수 그대로 재입장',async()=>{
 const {book,steps,clue,p,ctx,passage}=fixture(3);
 Object.assign(book.passage,{status:'open',seen:true,room:2,wave:1});
 const copy=JSON.stringify(book);
 await clue();assert.equal(JSON.stringify(book),copy);assert.equal(p.map,2);
 await clue(0);assert.match(steps[1].options[0],/2번째/);
 assert.equal(ctx.MAPS[p.map],passage);assert.equal(JSON.stringify(book),copy);assert.equal(p.xp,0);
});
test('직접 생략은 현재 위치에 저장하고 다음 조사에서만 경험치를 받는다',async()=>{
 const {book,saved,p,clue,steps,ctx}=fixture();
 await clue(1);
 assert.equal(saved.at(-1).passage.status,'skip');assert.equal(p.map,2);assert.equal(p.x,740);
 assert.equal(book.clues.length,0);assert.equal(p.xp,0);
 book.passage=saved.at(-1).passage;
 await clue();assert.equal(steps[1].type,'dialogue');assert.deepEqual(book.clues,[0]);assert.equal(p.xp,120);
 assert.equal(ctx.LeafFinale.talk(),false);assert.equal(p.xp,120);
});
test('구저장, 완료, 생략, 이미 일부 조사한 기록은 기존 조사 진행을 유지',async()=>{
 for(const mode of ['legacy','done','skip','partial']){
  const {book,steps,p,clue}=fixture();
  if(mode==='legacy')delete book.passage;
  if(mode==='done')Object.assign(book.passage,{status:'done',seen:true,room:3,wave:3});
  if(mode==='skip')book.passage.status='skip';
  if(mode==='partial')book.clues=[1];
  const before=JSON.stringify(book.passage);
  await clue();
  assert.equal(steps[0].type,'dialogue');assert.equal(p.xp,120);
  assert.deepEqual(book.clues,mode==='partial'?[1,0]:[0]);assert.equal(JSON.stringify(book.passage),before);
 }
});
