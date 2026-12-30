'use strict';
// Isolated promotion fixture. Unbind with the mouse, then use the settings
// button and reopen the same save. No direct binding changes from the test.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const serve=require('./serve-game.cjs'),{promotions}=require('../../second-play.cjs');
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
async function check(b,url,id){
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
 const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k,{delay:55});
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());await wait(200)};
 const reload=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle()};
 const keys=async()=>{await key('Escape');for(const k of ['#settingsTab-options','#settingsTab-keys'])await page.locator(k).click();await page.locator('#resetBindings').waitFor({state:'visible'})};
 const snapshot=tag=>page.screenshot({path:path.join(out,id+'-'+tag+'.jpg'),quality:83});
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,id);await idle();await reload();
  const start=await page.evaluate(state);
  if(start.ultimate){await key('F8');await page.locator('#lab-ultimate').click();await idle()}
  const before=await page.evaluate(state);
  assert.equal(before.second,id);
  if(start.ultimate)assert.equal(before.keys[start.ultimate],'KeyH');
  const resettable=Object.entries(before.keys).filter(([,code])=>code);
  assert(resettable.length,id+' has no initial key');
  await keys();
  // Remove each visible starter and the mastery key through the actual dialog.
  for(const [,code] of resettable){
   await page.locator('#bindingRows .key-cap[data-code="'+code+'"]').click({button:'right'});
  }
  const removed=await page.evaluate(state);
  for(const [skill] of resettable)assert.equal(removed.keys[skill],null,id+' '+skill);
  await reload();
  assert.deepEqual(await page.evaluate(state),removed,'manual unbind lost on reload');
  await keys();await page.click('#resetBindings');await wait(220);
  const restored=await page.evaluate(state);
  await snapshot('reset');assert.deepEqual(restored,before,'default hotkeys differ');
  await reload();assert.deepEqual(await page.evaluate(state),before,'defaults lost on reload');
  assert.deepEqual(errors,[]);
  const receipt={id,keys:restored.keys,sp:restored.sp,ultimate:restored.ultimate,cleared:resettable.length,reloaded:true};
  console.log('KEYS',JSON.stringify(receipt));return receipt;
 }catch(e){await snapshot('fail').catch(()=>{});console.log('FAIL',id,await page.evaluate(state).catch(()=>null),errors);throw e}
 finally{await page.close()}
}
(async()=>{
 const s=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 const targets=Object.values(promotions).flatMap(Object.values).filter(id=>process.argv.length===2||process.argv.slice(2).includes(id)),results=[];
 assert(targets.length);
 try{
  await Promise.all(Array.from({length:Math.min(3,Number(process.env.WORKERS)||1)},async()=>{while(targets.length){
   try{results.push(await check(browser,s.url,targets.shift()))}catch(e){console.error(e.stack.slice(0,620));process.exitCode=1}
  }}));
 }finally{fs.writeFileSync(path.join(out,'bindings.json'),JSON.stringify(results,null,2));await browser.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
