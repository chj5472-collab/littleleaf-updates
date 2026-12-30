'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');

// Load the inventory fixture, including the real save and merchant bindings,
// without registering its other tests. Every camp gets a fresh character.
const helpers=fs.readFileSync(path.join(__dirname,'gear-live.test.cjs'),'utf8').split('\ntest(')[0];
const {setup,Node,read,gear}=vm.runInNewContext(helpers+'\n;({setup,Node,read,gear})',
 {__dirname,require,AbortController,atob,queueMicrotask});
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const names=['mine','gather','explore'];
const text=node=>[node,...node.all()].map(n=>n.textContent||'').join(' ');
const by=(node,key,value)=>node.querySelectorAll('button').find(b=>b.dataset[key]===value);
function camp(chapter=0){
 const {c,body,run,click}=setup(true);
 const [job,secondJob]=[['warrior','paladin'],['mage','scholar'],['archer','heavyArcher'],['fighter','breaker']][chapter%4];
 const events=[],notes=[],allShops=[];
 Object.assign(c,{GROUND:574,MAPS:[{storyId:'finale_'+chapter+'_0',finale:{chapter,stage:0}}],
  DEFAULT_BINDINGS:{},validKey:()=>true,ACTION_NAMES:{},controlArt:()=>({}),setInterval:()=>{},quickButtons:[],
  controlOnKey:()=>null,queueMicrotask:()=>{},msg:t=>notes.push(t),leafSound:{play(){}},save:()=>true});
 c.Image=class extends Node{constructor(){super('img')}async decode(){}};
 Object.assign(c.p,{job,secondJob,level:30+chapter*5,x:400,y:574,map:0,coins:5000,potions:0});
 c.Story.ids={};c.Story.control=()=> 'Space';
 for(const name of ['market','supplies','materials','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','first-workshop'])run(gear(name));
 run(read('dist/events/life.js'));run(read('dist/events/guild.js'));
 // The next modal must not overlap the originating workshop.
 const closed=()=>{assert(!body.querySelector('.lfw'));assert.equal(c.Story.paused,false)};
 c.StoryEvents.play=async parts=>{
  closed();events.push(parts);
  for(const row of parts)if(row.type==='choice')row.select(0);
  return 'complete';
 };
 c.LeafToolShop={open(kind,who){closed();allShops.push({kind,who});return true}};
 const open=()=>{
  assert(c.LeafFirstWorkshop.open(c.p.secondJob?400:330));
  const shop=body.querySelector('.lfw');assert(shop?.open);
  click(shop,'보급품');return shop;
 };
 const meet=async(kind,stage,label)=>{
  const shop=open(),row=by(shop,'instructor',kind);
  assert(row);assert.equal(row.dataset.stage,stage);
  const {who}=c.LeafGuild.visitors().find(r=>r.kind===kind);
  const line=text(row);
  assert(line.includes(who)&&line.includes(label),line);
  if(stage!=='paid')assert(line.includes('대화하기'));
  row.onclick();closed();row.onclick();await settle();
  return who;
 };
 return {c,p:c.p,click,meet,open,closed,events,notes,allShops};
}
test('여섯 원정 마을에서 전갈부터 초급 실습, 보고, 도구 상점까지 같은 창에서 연결한다',async()=>{
 for(let chapter=0;chapter<6;chapter++){
  const {meet,events,p,notes,allShops}=camp(chapter);
  const state=()=>p.story.life.guild;
  const first=await meet(names[chapter%3],'letter','전갈 읽기');
  assert.equal(events[0][0].lines[0].speaker,first);
  assert.equal(events.length,1);assert.equal(state().introduced,true);
  for(const kind of names){
   await meet(kind,'available','초급 실습');
   assert.equal(state().tools[kind],1);
   const job=state().jobs[kind];
   assert.equal(job.from,'finale_'+chapter+'_0');
   if(kind==='explore')job.sites={one:true};else job.a=true;
   await meet(kind,'active','실습 1/2');assert.match(notes.at(-1),/1\/2/);
   if(kind==='explore')job.sites.two=true;else job.b=true;
   const coins=p.coins;
   await meet(kind,'ready','보고하기');
   assert.equal(state().jobs[kind].paid,true);assert.equal(p.coins,coins+200);
   const who=await meet(kind,'paid','도구 상점');
   assert.deepEqual(allShops.at(-1),{kind,who});assert.equal(p.coins,coins+200);
  }
  assert.equal(allShops.length,3);
 }
});
test('대화 직전 거리, 층, 직업, 슬롯, 맵 또는 장비 원장이 달라지면 대화를 시작하지 않는다',async()=>{
 for(const change of [c=>c.p.x=499,c=>c.p.y-=20,c=>c.p.secondJob='darkKnight',c=>c.activeCharacterSlot=1,
  c=>c.MAPS[0]={...c.MAPS[0]},c=>c.p.gear={...c.p.gear},c=>c.p.hp=0,c=>c.leafLoading=true]){
  const {c,open,events,closed}=camp(),row=by(open(),'instructor','gather');
  change(c);row.onclick();await settle();closed();assert.equal(events.length,0);
 }
 const {c,meet}=camp();c.p.x=302;c.p.y+=19;
 await meet('mine','letter','전갈 읽기');assert(c.p.story.life.guild.introduced);
});
test('진행 상태가 바뀌면 본래 버튼으로 다른 처리를 실행하지 않고 안내와 목록을 갱신한다',()=>{
 const {open,p,events,click,closed}=camp();
 const shop=open(),old=by(shop,'instructor','mine');
 p.story.life={guild:{introduced:true}};
 old.onclick();
 assert(shop.open);assert.equal(by(shop,'instructor','mine').dataset.stage,'available');
 assert.match(text(shop),/다시 확인/);assert(!p.story.life.guild.jobs);
 const current=by(shop,'instructor','mine');click(shop,'닫기');current.onclick();
 closed();assert.equal(events.length,0);
});
test('실습과 수리, 대량 구매가 공존하고 취소 시 두 목록을 원래 위치로 돌린다',()=>{
 const {open,c,p,click,allShops}=camp(3);
 p.story.life={guild:{introduced:true,jobs:{gather:{paid:true}},tools:{gather:2},wear:{gather:4}}};
 c.LeafWindows={show:node=>node.showModal(),refresh(){}};
 const shop=open(),list=shop.querySelector('.lfw-list'),detail=shop.querySelector('section');
 assert(text(list).includes('생활 기술'));assert(text(list).includes('도구 수리'));
 list.scrollTop=37;detail.scrollTop=81;
 const repair=()=>by(shop,'repair','gather'),stale=by(shop,'instructor','gather');
 repair().onclick();stale.onclick();assert.equal(allShops.length,0);
 assert.equal(list.scrollTop,0);click(shop,'취소');
 assert.equal(list.scrollTop,37);assert.equal(detail.scrollTop,81);
 assert.equal(p.coins,5000);assert.equal(c.LeafGuild.condition('gather').left,56);
 const potion=()=>detail.querySelector('.lfw-line');
 click(potion(),'50개');click(shop,'취소');
 assert.equal(list.scrollTop,37);assert.equal(detail.scrollTop,81);assert.equal(p.coins,5000);
 repair().onclick();click(shop,'수리 확정');
 assert.equal(c.LeafGuild.condition('gather').left,60);assert.equal(p.coins,4992);
 assert(repair().disabled);assert.equal(detail.scrollTop,81);
 click(potion(),'5개');click(shop,'구매 확정');
 assert.equal(c.LeafConsumables.snapshot().counts.small_hp_potion,5);assert.equal(p.coins,4967);
 by(shop,'instructor','gather').onclick();assert.equal(allShops.length,1);
});
test('원정 이외의 대장간과 교관 연결이 없는 구 버전도 보급품과 기존 수리를 유지한다',()=>{
 for(const legacy of [true,false]){
  const {open,c,p,click}=camp();
  p.story.life={guild:{introduced:true,jobs:{mine:{paid:true}},tools:{mine:1},wear:{mine:2}}};
  if(legacy)c.LeafGuild={...c.LeafGuild,visitors:undefined,visit:undefined};
  else{
   p.secondJob=null;p.x=330;
   c.MAPS[0]={storyId:'dawnwall',journey:{job:p.job,i:0}};c.LeafRoads={atSmith:()=>true};
  }
  const shop=open();
  assert(!by(shop,'instructor','mine'));assert(by(shop,'repair','mine'));
  assert(shop.querySelector('.lfw-line'));assert(shop.querySelector('.lfw-tip'));
  assert.equal(c.LeafGuild.condition('mine').left,28);
  if(!legacy)assert(!c.LeafGuild.atTool('mine'),'repairs do not unlock instruction or purchases');
  by(shop,'repair','mine').onclick();click(shop,'수리 확정');
  assert.equal(c.LeafGuild.condition('mine').left,30);assert.equal(p.coins,5000);
  assert(by(shop,'repair','mine').disabled);
  assert(c.Story.paused);click(shop,'닫기');assert(!c.Story.paused);
 }
});
