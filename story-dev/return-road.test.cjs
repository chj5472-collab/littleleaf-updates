'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(chapter,choice){
 const c={window:null,GROUND:574,W:1280,Story:{ids:{},paused:false},started:true,menuOpen:false,
  MAPS:[],Windhaven:{data:{springs:{}}},p:{level:60,job:'mage',secondJob:'scholar',hp:60,mp:10,x:0,y:574,story:{journal:{}}},
  activeCharacterSlot:0,time:20,immune:0,cam:0,cameraForPlayer:()=>13,save(){return true},msg(s){c.last=s},hud(){},
  StoryEvents:{active:()=>false,play:async steps=>{for(const s of steps)for(const l of s.lines)assert(l.line&&l.speaker);return 'complete'}},
  maxHP:()=>180,maxMP:()=>320,spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),xpToNextLevel:()=>2600,mobs:[],
  loadMap(i){c.p.map=i;c.p.story.place=c.MAPS[i].storyId;c.LeafFinale.enter()}};
 c.window=c;vm.createContext(c);
 for(const name of ['last-leaf','afterword','return-road','finale'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+name+'.js','utf8'),c);
 c.LeafFinale.install(c.MAPS,c.Story.ids);c.LeafFinale.begin();
 const s=c.p.story.journal.finale;s.chapter=chapter;
 for(let k=0;k<=chapter;k++)s.books[k]={step:k<chapter?6:4,clues:[0,1,2],boss:k<chapter?1:0,patrols:true,response:choice};
 c.field=()=>c.loadMap(c.Story.ids['finale_'+chapter+'_3']);
 c.arena=()=>c.loadMap(c.Story.ids['finale_'+chapter+'_4']);
 c.field();c.p.x=c.MAPS[c.p.map].width-280;
 return c;
}
for(let chapter=1;chapter<=5;chapter++)for(const choice of [0,1]){
 test('기억의 길 · '+(chapter+1)+'장 선택 '+(choice+1)+' · 왕복, 일반전과 심층 분리',async()=>{
  const c=setup(chapter,choice),s=c.p.story.journal.finale,b=s.books[chapter],i=c.LeafReturnRoad.info();
  assert(i);assert.equal(c.LeafFinale.talk(),true);await flush();
  assert(c.LeafReturnRoad.arriving());assert.equal(c.p.x,i.x);assert.equal(c.MAPS[c.p.map].finale.chapter,chapter-1);
  c.p.x=1340;assert(c.LeafFinale.talk());assert.equal(c.MAPS[c.p.map].finale.stage,3);
  assert.equal(c.p.x,c.MAPS[c.p.map].width-244);assert.equal(b.step,4);assert(!b.afterword);
  c.arena();assert.equal(c.LeafFinale.talk(),false);
  b.afterword={choice,step:3};c.arena();let m=c.mobs[0];const a=c.LeafReturnRoad.gift(m);
  assert.equal(a.label,i.aid);m.warn={t:1};assert(c.LeafFinale.talk());assert(m.giftUsed);assert(!c.LeafFinale.talk());
  if(a.kind==='hush')assert.equal(m.warn,null);
  if(a.kind==='shelter')assert.equal(c.immune,4);
  if(a.kind==='seal'){
   const damage=()=>{m.budget=0;m.lastDamageTime=c.time;return c.LeafFinale.absorb(m,1000)};
   assert.equal(damage(),420);c.time+=7;assert.equal(damage(),75);
  }
  if(a.kind==='heal'||a.kind==='rest')assert(c.p.hp>60&&c.p.hp<=180);
  if(a.kind==='drink'||a.kind==='rest')assert(c.p.mp>10&&c.p.mp<=320);
  c.field();c.arena();m=c.mobs[0];assert(c.LeafReturnRoad.gift(m));m.deep=true;assert(!c.LeafFinale.talk());
  m.deep=false;m.finaleRematch=true;assert(!c.LeafFinale.talk());
  assert.equal(b.step,4);assert.equal(b.boss,0);assert.equal(b.afterword.step,3);
 });
}
test('기록이 없거나 이전 화자가 대답을 건너뛰면 전갈이 나타나지 않는다',()=>{
 for(const bad of [null,undefined,2,'0',-1]){
  const c=setup(1,bad);assert(!c.LeafReturnRoad.info());assert(!c.LeafFinale.talk());
 }
});
test('선택이 중간에 취소되거나 캐릭터가 바뀌면 기억의 길로 가지 않는다',async()=>{
 for(const skip of [false,true]){
  const c=setup(2,0),map=c.p.map;
  c.StoryEvents.play=async()=>skip?'abort':'complete';
  c.LeafFinale.talk();if(!skip)c.activeCharacterSlot=2;
  await flush();assert.equal(c.p.map,map);assert(!c.p.story.journal.finale.books[2].openedRoad);
 }
});
test('잘못 누른 회복 또는 공격 중단은 기회를 소모하지 않는다',()=>{
 for(const [chapter,choice] of [[1,0],[2,0],[2,1],[3,1]]){
  const c=setup(chapter,choice);c.p.story.journal.finale.books[chapter].afterword={choice,step:3};
  c.arena();Object.assign(c.p,{hp:c.maxHP(),mp:c.maxMP()});assert(c.LeafFinale.talk());
  assert(!c.mobs[0].giftUsed);
 }
});
