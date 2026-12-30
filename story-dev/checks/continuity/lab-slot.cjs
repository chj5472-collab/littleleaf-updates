'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
// Actual creation, promotion and repeated title joins in an isolated browser.
const serve=require('./serve-game.cjs');
async function run(){
 const s=await serve(),errors=[],out=process.env.OUTPUT||'./lab-journey';
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
 const page=await b.newPage({viewport:{width:960,height:540}});page.setDefaultTimeout(40000);
 page.on('pageerror',e=>{console.log('PAGE',e.stack.slice(0,530));errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,290))});
 page.on('dialog',d=>d.accept());
 const ev=(fn,a)=>page.evaluate(fn,a),key=k=>page.keyboard.press(k,{delay:38}),wait=n=>page.waitForTimeout(n);
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(155)};
 const shot=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:92});
 const status=()=>ev(()=>[p.level,p.job,p.secondJob,p.equipment?.weapon,MAPS[p.map]?.storyId,p.coins,p.xp,p.story?.journal?.labGuild]);
 const f8=async()=>{await idle();await key('F8');await page.locator('#lab-box[open]').waitFor()};
 const click=async id=>{await page.click('#lab-'+id);await wait(150);await page.waitForFunction(()=>!window.leafLoading)};
 const rejoin=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle()};
 try{
  await page.goto(s.url,{waitUntil:'domcontentloaded'});
 await page.click('#titleStart');await page.click('text=새로 만들기');await page.fill('#newCharacterName','전직가');await page.click('text=여성 모험가');await page.click('#createCharacter');
 await page.waitForFunction(()=>started||Array.from(document.querySelectorAll('dialog[open] video')).some(v=>v.currentTime>=10.1),null,{timeout:90000});
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:55000});
 for(let n=0;n<30;n++){
  const v=await page.evaluate(()=>[started,!!window.leafLoading,menuOpen,Story.paused,StoryEvents.active(),StoryDialogue.active(),p.story?.id]);
  if(!v[1]&&!v[2]&&!v[3]&&!v[4]&&!v[5])break;
  if(n===0||n%6===0)console.log('START',v);
  await page.keyboard.press(v[5]?'Space':'Escape',{delay:30});await page.waitForTimeout(330);
 }
 await idle();
 const snapshot=()=>ev(()=>[activeCharacterSlot,custom.name,p.level,p.job,p.secondJob,p.story?.id,MAPS[p.map]?.storyId,p.story?.journal?.windhaven?.index,p.coins,p.xp]);
 const baseline=await snapshot();console.log('CREATED',JSON.stringify(baseline));
 assert.equal(baseline[2],1);
 const setLevel=async n=>{
  await f8();await page.fill('#lab-level',String(n));await click('apply');await idle();
  const a=await snapshot();assert.equal(a[2],n);await rejoin();assert.deepEqual(await snapshot(),a);
  console.log('LEVEL_OK',JSON.stringify(a));
 };
 await f8();assert(await page.isDisabled('#lab-undo'));
 await page.fill('#lab-level','61');await page.click('#lab-apply');
 assert(await page.locator('#lab-box[open]').isVisible());assert(await page.isDisabled('#lab-undo'));
 await page.fill('#lab-level','1');
 await page.selectOption('#lab-career','yokai');await click('promote');await idle();
 const first=await snapshot();assert.equal(first[2],30);assert.equal(first[4],'yokai');await rejoin();assert.deepEqual(first,await snapshot());
 console.log('FRESH_PROMOTION',JSON.stringify(first));
 await setLevel(60);await setLevel(30);await setLevel(29);assert.equal((await snapshot())[3],'mage');assert.equal((await snapshot())[4],null);
 await setLevel(10);await setLevel(9);assert.equal((await snapshot())[3],null);
 await setLevel(5);assert.equal((await snapshot())[6],'windhaven');
 await setLevel(4);assert.equal((await snapshot())[6],'wind');
 await setLevel(1);
 await f8();await click('undo');await idle();console.log('RESTORED',JSON.stringify(await snapshot()));
 assert.deepEqual(await snapshot(),baseline);await rejoin();assert.deepEqual(await snapshot(),baseline);
 await f8();assert(await page.isDisabled('#lab-undo'));await key('F8');
 assert.deepEqual(errors,[]);console.log('FRESH_PASS');
 }catch(e){await shot('failure-slot').catch(()=>{});console.log('FAIL_STATE',JSON.stringify(await status().catch(()=>null)));throw e}
 finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
