'use strict';
// GAME=/path/to/dist CHROME=/path/to/chromium node checks/continuity/hall-resume.cjs
// One isolated browser context. Stage a Lv11 adventurer, then use the real
// sanctuary gate, practice attacks and reload through the slot picker.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const game=pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas']});
 const page=await b.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,260))});
 page.setDefaultTimeout(24000);
 const wait=n=>page.waitForTimeout(n),key=k=>page.keyboard.press(k,{delay:65});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 async function slot(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();await wait(300);
 }
 async function show(name){
  const s=await page.evaluate(()=>{
   const q=LeafChapter.current(),j=p.story.journal.windhaven;
   return {name:custom.name,slot:activeCharacterSlot,level:p.level,xp:p.xp,job:p.job||null,map:MAPS[p.map].pathHall?'hall':MAPS[p.map].storyId,
    q:q?.id,status:q?.status,counts:q?.objectives.map(o=>o.count),active:j.active?.counts??null,preview:StoryTrial.active(),
    toast:$('toast').textContent,bar:document.querySelector('#leaf-trial output')?.textContent};
  });
  console.log(name,JSON.stringify(s));return s
 }
 const at=async x=>{await page.evaluate(x=>{Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:1});cam=cameraForPlayer();hud()},x);await wait(140)};
 async function gate(){
  if(!await page.evaluate(()=>MAPS[p.map].pathHall)){
   await at(4790);await key('ArrowDown');
   await page.waitForFunction(()=>MAPS[p.map].pathHall);await idle();
  }
  await at(290);await key('Space');await page.locator('#leaf-trial:visible').waitFor();await wait(500)
 }
 async function hit(i){
  await key('Digit'+i);await wait(250);
  await key('KeyA');await wait(700);
  if(!await page.locator('#leaf-trial nav button').nth(i-1).evaluate(n=>n.classList.contains('tested'))){
   await key('KeyX');await wait(880);
  }
  await page.waitForFunction(i=>document.querySelectorAll('#leaf-trial nav button')[i-1].classList.contains('tested'),i,{timeout:3100});
 }
 function real(s,counts){
  assert.equal(s.slot,0);assert.equal(s.job,null);assert.equal(s.name,'여울');assert.equal(s.level,11);assert.equal(s.xp,71);
  assert.equal(s.preview,false);assert.deepEqual(s.active,counts);
 }
 try{
  await page.goto(game,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   started=true;characterCreated=true;activeCharacterSlot=0;custom.name='여울';
   p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
   p.level=11;p.xp=71;p.job=null;p.secondJob=null;p.hp=maxHP();
   LeafChapter.debugStart(LeafWindhaven.trialId);delete p.story.journal.windhaven.debugReplay;
   loadMap(Story.ids.windhaven);StoryLedger.session(p,0);save();hud();
  });
  await idle();await slot();real(await show('unaccepted'),null);
  await gate();await hit(1);
  assert.match((await show('practice')).bar,/연습 1\/4/);
  await key('Escape');await wait(220);
  const practice=await show('practice-exit');real(practice,null);assert.match(practice.toast,/자유 연습/);
  await at(1360);await key('ArrowDown');await page.waitForFunction(()=>MAPS[p.map].storyId==='windhaven');await idle();
  await at(3000);
  assert.ok(await page.evaluate(()=>LeafWindhaven.accept(activeCharacterSlot,LeafWindhaven.trialId,'leon')));
  real(await show('accepted'),[0,0,0,0]);
  await gate();await hit(1);await hit(2);const preview=await show('before-reload');
  assert.equal(preview.slot,null);assert.equal(preview.level,16);assert.match(preview.bar,/체험 2\/4/);
  await slot();const resumed=await show('resumed');real(resumed,[1,1,0,0]);
  await gate();await hit(3);await hit(4);await show('all-hits');
  await key('Escape');await wait(200);
  const done=await show('escape');real(done,[1,1,1,1]);assert.equal(done.status,'ready');
  await slot();real(await show('final'),[1,1,1,1]);
  assert.deepEqual(errors,[]);console.log('PASS hall resume');
 }catch(e){await show('failure').catch(()=>{});throw e}finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

