'use strict';
// GAME points to the assembled development runtime. CHROME may override Playwright's browser.
// Only the initial character and the completed hunt are staged. Both attempts use the teacher.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const serve=require('./serve-game.cjs');
const cases=[
 {id:'darkKnight',skill:'abyssJudgment',level:50,chapter:4,report:false},
 {id:'druid',skill:'druidWorldTree',level:60,chapter:5,report:true}
];
function seed({id,skill,level,chapter,report}){
 started=characterCreated=true;activeCharacterSlot=0;custom.name='수련검수';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,level))throw Error('Cannot stage '+id);
 const j=p.story.journal;
 j.finale={version:1,chapter,ended:false,books:Array.from({length:chapter+1},(_,i)=>({
  step:i===chapter?1:6,boss:i===chapter?0:1,first:i===chapter?0:300,last:i===chapter?0:315,
  clues:[0,1,2],patrols:true,response:i%2,posted:true
 }))};
 if(report)j.mastery={[skill]:20};
 loadMap(Story.ids['finale_'+chapter+'_0']);StoryLedger.session(p,0);
 if(!save())throw Error('Fixture save failed');
}
function inspect(skill){
 const row=LeafJobChapters.log().find(q=>q.id==='mastery:'+skill);
 const control=keyboardControl(skill),stored=readCharacterSlot(0,true).p;
 const snapshot=(hero,keys,bar)=>({
  job:hero.secondJob,level:hero.level,map:hero.map,
  count:hero.story.journal.mastery?.[skill]??null,rank:hero.jobSkills[skill]||0,
  key:keys[control]??null,learned:(bar?.learned||[]).filter(id=>id===skill).length,
  slots:(bar?.slots||[]).filter(id=>id===skill||id===control).length
 });
 return {live:snapshot(p,bindings,quickConfig),disk:snapshot(stored,stored.bindings,stored.desktopQuickbar),
  status:row?.status,claimed:!!row?.claimed,pin:LeafJobChapters.mentorPin()?.name,
  sp:advancementPoints(),bindings:{...bindings},bar:quickConfig,
  warning:!!$('leaf-save-warning'),toast:$('toast').textContent};
}
function blockSlot(){
 const put=Storage.prototype.setItem,slot=characterSlotKey(0);
 let attempts=0;
 Storage.prototype.setItem=function(key,value){
  if(this===localStorage&&key===slot){
   attempts++;
   throw new DOMException('Injected slot write failure','QuotaExceededError');
  }
  return put.call(this,key,value);
 };
 window.releaseMentorFault=()=>{Storage.prototype.setItem=put;return attempts};
}
async function run(browser,url,test){
 const page=await browser.newPage({viewport:{width:960,height:540}});
 const errors=[],{id,skill,level,report}=test;
 page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(String(e)));
 const read=()=>page.evaluate(inspect,skill);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
  !StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 async function rejoin(){
  await page.reload({waitUntil:'domcontentloaded'});
  for(const selector of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(selector);
  await idle();
 }
 async function talk(){
  await page.evaluate(()=>{
   TerrainTraversal.detach();Object.assign(p,{x:1190,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();
  });
  await page.keyboard.press('Space',{delay:45});
  await page.waitForFunction(()=>StoryEvents.active());
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape',{delay:45});await idle();
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,test);await idle();await rejoin();
  const before=await read();
  assert.equal(before.live.job,id);assert.equal(before.live.level,level);
  assert.equal(before.status,report?'ready':'available');assert.equal(before.claimed,false);
  assert.equal(before.live.count,report?20:null);assert.equal(before.live.rank,0);
  assert.equal(before.live.key,null);assert.equal(before.live.learned,0);
  assert.equal(before.warning,false);assert.match(before.pin,report?/보고/:/수련 시작/);
  await page.evaluate(blockSlot);await talk();
  const failed=await read(),attempts=await page.evaluate(()=>window.releaseMentorFault());
  assert(attempts>0,'No write attempted');assert(failed.warning,'No slot warning');
  for(const key of ['disk','live','bindings','bar','status','claimed','pin','sp']){
   assert.deepEqual(failed[key],before[key],id+' changed '+key+' on failed write');
  }
  assert.doesNotMatch(failed.toast,/습득 완료|수련 시작 ·/);
  // Retry on the same running character. Reloading first would conceal a stale in-memory grant.
  await talk();
  const retry=await read();await rejoin();const reload=await read();
  for(const state of [retry,reload]){
   assert.equal(state.warning,false);assert.equal(state.status,report?'completed':'active');
   assert.equal(state.claimed,report);assert.equal(state.sp,before.sp);
   assert.equal(state.live.job,id);assert.equal(state.live.level,level);
   assert.equal(state.live.map,before.live.map);assert.equal(state.live.count,report?20:0);
   assert.equal(state.live.rank,Number(report));assert.equal(state.live.learned,Number(report));
   assert.equal(state.live.slots,Number(report));assert.equal(state.live.key,report?'KeyH':null);
   assert.deepEqual(state.disk,state.live,'Slot does not match live character');
  }
  assert.deepEqual(errors,[]);console.log('MENTOR_SAVE_PASS',id,report?'report':'accept',attempts);
 }finally{await page.close()}
}
(async()=>{
 const server=await serve(),failures=[];
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
  for(const test of cases){
   try{await run(browser,server.url,test)}catch(error){failures.push(test.id);console.error(test.id,error)}
  }
  if(failures.length)throw Error('Mentor save failures: '+failures.join(', '));
 }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
