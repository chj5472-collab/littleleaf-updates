'use strict';
// Hold the main script while the title is already visible. Send trusted input,
// then release the script or fail it once and use the on-screen retry button.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
async function check(browser,fail){
 const t=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 t.setDefaultTimeout(19000);
 t.on('pageerror',e=>errors.push(e.message));
 let release;
 const gate=new Promise(r=>{release=r});
 try{
  await t.route(/\/game\.js(?:\?.*)?$/,async route=>{
   await gate;
   if(fail)await route.abort();else await route.continue();
  },{times:1});
  const load=t.goto(url,{waitUntil:'domcontentloaded',timeout:42000});
  await t.waitForFunction(()=>typeof leafSound!=='undefined'&&typeof started==='undefined');
  const start=t.locator('#titleStart');
  const box=await start.boundingBox();
  await t.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await t.keyboard.press('Enter');await t.keyboard.press('Space');
  await t.waitForTimeout(1250);
  console.log('EARLY',fail,await start.innerText(),errors.slice(0,2));
  assert(await start.isDisabled());assert(await t.locator('#characterSlot').isHidden());
  assert.deepEqual(errors,[]);release();await load;
  if(fail){
   await t.locator('#retryLoading:visible').waitFor();
   assert((await t.locator('#loadingMessage').innerText()).includes('게임을 시작하지 못했어요'));
   // Scripts depending on the deliberately blocked engine cannot run on
   // this failed page. Check the fresh document independently after retry.
   console.log('induced script failure',errors.length);
   assert(!errors.some(m=>m.includes('started is not defined')));
   errors.length=0;
   await Promise.all([t.waitForEvent('domcontentloaded'),t.click('#retryLoading')]);
  }
  await t.waitForFunction(()=>!document.getElementById('titleStart').disabled&&typeof started==='boolean');
  await start.waitFor();
  assert.equal(await t.locator('#titleStartLabel').textContent(),'게임 시작');
  await start.focus();await t.keyboard.press('Enter');await t.locator('.save-slot:visible').first().waitFor();
  await t.click('#slotBack');await start.click();await t.locator('.save-slot:visible').first().waitFor();
  assert.deepEqual(errors,[]);console.log('TITLE65',fail?'retry':'late','slot, back, slot OK');
 }finally{release();await t.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--allow-file-access-from-files']});
 try{for(const fail of [false,true])await check(b,fail)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
