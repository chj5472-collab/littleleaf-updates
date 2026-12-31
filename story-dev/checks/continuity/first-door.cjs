'use strict';
// Start with an empty browser profile. All movement, skips and character
// creation go through the normal controls. The cursor stays on Start.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const serve=require('./serve-game.cjs'),fs=require('node:fs'),path=require('node:path');
async function walk(browser,url,width){
 const height=width*9/16,page=await browser.newPage({viewport:{width,height},locale:'ko-KR'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const out=process.env.OUTPUT,shot=label=>page.screenshot({path:path.join(out,'first-door-'+width+'-'+label+'.jpg'),quality:80});
 const read=()=>page.evaluate(()=>{
  const rack=document.getElementById('quickRack'),css=getComputedStyle(rack);
  return {map:MAPS[p.map].storyId,x:Math.round(p.x),overlap:rack.hasAttribute('data-leaf-overlap'),
   hover:rack.matches(':hover'),moving:rack.hasAttribute('data-rack-hover'),masked:css.maskImage!=='none',
   guide:document.getElementById('leaf-guide').textContent};
 });
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.locator('.save-slot.empty-slot').first().click();
  await page.click('[data-gender="female"].character-card');await page.click('#createCharacter');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('dialog video')).some(v=>v.currentTime>=10)||started&&StoryEvents.active(),null,{timeout:90000});
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>started&&StoryEvents.active()&&p.story?.prologue==='wake');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>p.story?.prologue==='walk'&&!Story.paused);
  await page.keyboard.down('ArrowRight');
  try{await page.waitForFunction(()=>p.x>=StoryPrologue.doorX()-28)}
  finally{await page.keyboard.up('ArrowRight')}
  await page.waitForTimeout(360);const still=await read();await shot('still');
  assert.equal(still.map,'homeYard');assert(still.overlap&&still.masked&&!still.moving,JSON.stringify(still));
  if(width===960)assert(still.hover,JSON.stringify(still));
  const box=await page.locator('#quickRack').boundingBox();
  await page.mouse.move(box.x+20,box.y+20);await page.waitForTimeout(190);
  const hover=await read();assert(hover.moving&&hover.hover&&!hover.masked,JSON.stringify(hover));
  await page.mouse.move(width*.4,height*.4);await page.waitForTimeout(190);
  const left=await read();assert(!left.moving&&left.masked);
  await page.keyboard.press('ArrowDown');await page.waitForFunction(()=>StoryEvents.active());
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>MAPS[p.map].storyId==='home'&&StoryDialogue.active());
  await page.waitForTimeout(650);await shot('inside');
  assert.deepEqual(errors,[]);console.log('DOOR_PASS',JSON.stringify({width,still,hover,left,inside:(await read()).map}));
 }catch(e){await shot('error').catch(()=>{});console.error('DOOR_FAIL',width,await read().catch(String),errors);throw e}
 finally{await page.close()}
}
(async()=>{
 fs.mkdirSync(process.env.OUTPUT,{recursive:true});
 const s=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{for(const w of [960,1280])await walk(browser,s.url,w)}finally{await browser.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
