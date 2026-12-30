'use strict';
// Check a real browser save in an isolated profile across two runtime folders.
// Only the origin port is remapped. Neither the game save nor its keys are rewritten.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
function seed(id){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='돌아온잎';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,50))throw Error('No career '+id);
 StoryLedger.session(p,0);if(!save())throw Error('Could not save');
}
function state(){
 const ids=advancementSkills().filter(k=>JOB_SKILLS[k].type==='active'&&p.jobSkills[k]>0),keys={};
 for(const k of ids){
  const control=keyboardControl(k),code=bindings[control];
  keys[k]=code&&controlOnKey(code)===control?code:null;
 }
 return {second:p.secondJob,level:p.level,slot:activeCharacterSlot,keys,sp:advancementPoints(),ranks:p.jobSkills,
  ultimate:advancementSkills().find(k=>JOB_SKILLS[k]?.questOnly)||null,mastery:p.story.journal.mastery||{},direct:p.directKeys};
}
async function check(browser,old,next,id){
 const context=await browser.newContext({viewport:{width:1280,height:720}}),errors=[];
 let page=await context.newPage();
 const start=async()=>{page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));await page.goto(next.url,{waitUntil:'domcontentloaded'})};
 const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k,{delay:55});
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());await wait(200)};
 const reload=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle()};
 const keys=async()=>{await key('Escape');for(const k of ['#settingsTab-options','#settingsTab-keys'])await page.locator(k).click();await page.locator('#resetBindings').waitFor({state:'visible'})};
 try{
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(old.url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,id);await idle();await reload();
  await key('F8');await page.locator('#lab-ultimate').click();await idle();
  const before=await page.evaluate(state);assert(before.ultimate);assert.equal(before.keys[before.ultimate],'KeyH');
  await keys();
  const code=Object.values(before.keys).includes('KeyE')?'KeyE':'KeyH';
  await page.locator('#bindingRows .key-cap[data-code="'+code+'"]').click({button:'right'});
  await reload();const cleared=await page.evaluate(state);
  assert(!Object.values(cleared.keys).includes(code));
  const storage=await context.storageState();
  const record=storage.origins.find(x=>x.origin===new URL(old.url).origin);
  assert(record?.localStorage?.length);
  record.origin=new URL(next.url).origin;
  await context.close();
  const after=await browser.newContext({viewport:{width:1280,height:720},storageState:storage});
  page=await after.newPage();await start();await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  assert.deepEqual(await page.evaluate(state),cleared,'changed on upgrade');
  await keys();await page.click('#resetBindings');await wait(200);
  assert.deepEqual(await page.evaluate(state),before,'wrong keys on reset');
  await reload();assert.deepEqual(await page.evaluate(state),before,'changed on rejoin');
  assert.deepEqual(errors,[]);
  return {id,ultimate:before.ultimate,removed:code,kept:true,restored:before.keys,sp:before.sp,rejoined:true};
 }finally{await page.context().close()}
}
(async()=>{
 assert(process.env.PREV_GAME);
 const old=await serve(process.env.PREV_GAME),next=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 const reports=[];
 try{
  for(const id of ['shadowArcher','darkKnight','druid','heavyArcher']){
   const result=await check(browser,old,next,id);console.log('SAVE',JSON.stringify(result));reports.push(result);
  }
 }finally{fs.writeFileSync(path.join(out,'upgrade.json'),JSON.stringify(reports,null,2));await browser.close();old.close();next.close()}
})().catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});
