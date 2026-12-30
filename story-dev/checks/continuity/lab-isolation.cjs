'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {prep}=require('./village-offers.cjs');
const serve=require('./serve-game.cjs');
async function run(){
 const s=await serve(),errors=[],out=process.env.OUTPUT||'./lab-journey';
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
 const page=await b.newPage({viewport:{width:960,height:540}});page.setDefaultTimeout(20000);
 page.on('pageerror',e=>{console.log('PAGE',e.stack.slice(0,530));errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,290))});
 page.on('dialog',d=>d.accept());
 const ev=(fn,a)=>page.evaluate(fn,a),key=k=>page.keyboard.press(k,{delay:38}),wait=n=>page.waitForTimeout(n);
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(155)};
 const shot=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:92});
 const status=()=>ev(()=>[p.level,p.job,p.secondJob,p.equipment?.weapon,MAPS[p.map]?.storyId,p.coins,p.xp,p.story?.journal?.labGuild]);
 const f8=async()=>{await idle();await key('F8');await page.locator('#lab-box[open]').waitFor()};
 const click=async id=>{await page.click('#lab-'+id);await wait(150);await page.waitForFunction(()=>!window.leafLoading)};
 try{
  await page.goto(s.url,{waitUntil:'domcontentloaded'});
  await ev(prep,{job:'warrior',id:'doubleAttack',weapon:'greatsword',c:0});
  await idle();const before=await status();console.log('SLOT',JSON.stringify(before));
  // Isolated browser saves with identical display names exercise lookup by slot and token.
  await ev(()=>{const a=readCharacterSlot(0,true);a.p.coins=1901;localStorage.setItem(characterSlotKey(1),JSON.stringify(a));});
  await f8();await page.selectOption('#lab-career','druid');await click('promote');await idle();
  const sa=await status();assert.equal(sa[2],'druid');
  const join=async n=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.locator('.save-slot:not(.empty-slot)').nth(n).click();await page.click('#enterSlot');await idle()};
  await join(1);assert.equal((await status())[5],1901);await f8();assert(await page.isDisabled('#lab-undo'));
  await page.selectOption('#lab-career','mechanic');await click('promote');await idle();
  const sb=await status();assert.equal(sb[2],'mechanic');
  await join(0);assert.deepEqual(await status(),sa);
  await f8();await click('undo');await idle();assert.deepEqual(await status(),before);console.log('SLOT_0_OK');
  await join(1);assert.deepEqual(await status(),sb);
  await f8();await click('undo');await idle();assert.equal((await status())[5],1901);assert.equal((await status())[1],'warrior');console.log('SLOT_1_OK');
  await f8();await page.fill('#lab-level','60');await click('apply');await idle();
  await ev(()=>{const other=readCharacterSlot(0,true);other.p.coins=423;localStorage.setItem(characterSlotKey(1),JSON.stringify(other));activeCharacterSlot=null;});
  await join(1);await f8();assert.equal((await status())[5],423);assert(await page.isDisabled('#lab-undo'));console.log('REPLACEMENT_OK');
  assert.deepEqual(errors,[]);console.log('LAB_PASS');
 }catch(e){await shot('failure-slots').catch(()=>{});console.log('FAIL_STATE',JSON.stringify(await status().catch(()=>null)));throw e}
 finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
