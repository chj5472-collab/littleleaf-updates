'use strict';
// Prepare a slot half a point below the next threshold. Save, exit to title,
// open it via the slot buttons and inspect the real quest text and experience bar.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const first=require('./village-offers.cjs'),late=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function check(browser,target,width,height){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 const read=(fn,args)=>page.evaluate(fn,args),wait=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 page.setDefaultTimeout(9500);
 page.on('pageerror',e=>errors.push(e.message));
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await wait();await page.waitForTimeout(380);
 }
 const state=()=>read(()=>{let label=document.querySelector('#xpLabel');return {level:p.level,xp:p.xp,text:label.textContent,reader:document.querySelector('#xpTrack').getAttribute('aria-valuetext'),width:label.getBoundingClientRect().width}});
 const view=async()=>{
  await page.keyboard.press('KeyQ');let speech=page.locator('#jrwin .speech:visible').first();
  await speech.waitFor();const text=await speech.innerText(),reward=await page.locator('#jrwin .rewards').allInnerTexts().then(rows=>rows.join(' '));
  await page.keyboard.press('Escape');await wait();
  return {text,reward};
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  if(target===30)await read(first.prep,{job:'mage',weapon:'staff',id:'magicBolt',c:3});
  else {const [second,weapon,skills]=late.plans.mage;await read(late.prep,{job:'mage',second,weapon,skills,c:(target-35)/5,level:target-1,field:0})}
  await wait();
  const n=await read(target=>{
   if(target===30)p.story.journal.pilgrimage.vowelspring={step:13,count:0,seen:[]};
   p.level=target-1;const n=xpToNextLevel(p.level);p.xp=n-.5;hud();save();return n;
  },target);
  await reload();
  const before=await state(),q=await view();
  console.log('EDGE',target,JSON.stringify({before,text:q.text.slice(0,147),reward:q.reward}));
  assert(before.width>0);assert.equal(before.level,target-1);assert.equal(before.xp,n-.5);
  assert.equal(before.reader,before.text);assert(before.text.includes((n-.5)+' / '+n+' · 99.9%'));
  assert(q.text.includes(target+'레벨까지 0.5 EXP 남음'),q.text);
  if(target===30)assert.equal(q.reward,'');
  if(target===60)assert(!q.reward.includes('경험치'));
  await read(()=>{gainXP(.5);hud();save()});await reload();
  const after=await state();assert.equal(after.level,target);assert.equal(after.xp,0);assert.equal(after.text,after.reader);
  assert(after.text.endsWith(target===60?'MAX':'0.0%'),after.text);
  if(target===60){
   const end=await view();assert(!end.reward.includes('경험치')&&end.reward.includes('1,600'),end.reward);
  }
  assert.deepEqual(errors,[]);console.log('GROWTH',target,JSON.stringify({before,after}));
 }catch(e){console.error('STOPXP',target,e.stack,errors);throw e}
 finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const [level,w,h] of [[30,960,540],[35,1280,720],[60,1600,900]])try{await check(b,level,w,h)}catch{process.exitCode=1}}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
