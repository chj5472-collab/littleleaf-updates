'use strict';
// A disposable slot stands in for a save from the old level-40 skill rules.
// Verify the real load path, same-level edit, level change and F8 rollback.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const serve=require('./serve-game.cjs');
function seed({job,id}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='여울';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(job,45))throw Error('Failed to stage '+job);
 if(p.jobSkills[id])throw Error('Early grant on a new save');
 p.jobSkills[id]=1;
 learnedQuickSkill(id);
 if(!assignKey(keyboardControl(id),'KeyJ'))throw Error('Failed to assign hotkey');
 p.coins=1512;p.xp=47;StoryLedger.session(p,0);
 if(!save())throw Error('Failed to stage legacy save');
}
function inspect(id){
 return {job:p.secondJob,rank:p.jobSkills[id],level:p.level,xp:p.xp,coins:p.coins,
  key:bindings[keyboardControl(id)],map:MAPS[p.map].storyId,slot:activeCharacterSlot};
}
async function check(browser,url,job,id){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.setDefaultTimeout(25000);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 const join=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
 };
 const read=()=>page.evaluate(inspect,id);
 const open=async()=>{
  await idle();await page.keyboard.press('F8',{delay:35});await page.locator('#lab-box[open]').waitFor();
  assert(await page.isDisabled('#lab-ultimate'),job+' cannot receive a duplicate');
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,{job,id});await idle();await join();
  const before=await read();
  assert.deepEqual(before,{job,rank:1,level:45,xp:47,coins:1512,key:'KeyJ',map:'finale_0_0',slot:0});
  const skillWindow=async()=>{
   await page.keyboard.press('KeyK',{delay:40});await page.waitForFunction(()=>LeafWindows.has('skills'));
   await page.click('#tabQigong');await page.click('#jobcard-'+id+' h3');
   const chips=await page.locator('#skillsPanel .ls-chips:visible').innerText();
   assert.match(chips,/기존 습득 유지/);assert.doesNotMatch(chips,/필요 Lv/);
   assert.match(await page.locator('#skillsPanel .ls-hint:visible').innerText(),/지금도 쓸 수/);
   assert(await page.isDisabled('#jobcard-'+id+' .invest-button'));
   if(process.env.OUTPUT)await page.screenshot({path:require('node:path').join(process.env.OUTPUT,'kept-'+id+'.jpg'),quality:87});
   console.log('LEGACY_CARD',id,(await read()).level,JSON.stringify(chips));
   await page.keyboard.press('Escape',{delay:40});await idle();
  };
  for(const lv of [45,49]){
   await open();await page.fill('#lab-level',String(lv));await page.click('#lab-apply');await idle();
   const expected={...before,level:lv,xp:lv===45?47:0};
   assert.deepEqual(await read(),expected,'level change '+lv);
   await join();assert.deepEqual(await read(),expected,'rejoin '+lv);
   await skillWindow();assert.deepEqual(await read(),expected,'read-only skill details');
  }
  await open();await page.click('#lab-undo');await idle();await join();
  assert.deepEqual(await read(),before,'checkpoint');
  await page.evaluate(()=>{
   Story.god=true;loadMap(Story.ids.finale_0_1);
   const original=castJobSkill;
   castJobSkill=(skill,...rest)=>{
    const mp=p.mp,ok=original(skill,...rest);
    window.oldCast={skill,ok,mp:mp-p.mp,cost:JOB_SKILLS[skill].mp,cooldown:jobCooldowns[skill]};
    return ok;
   };
  });
  await idle();await page.waitForFunction(()=>!action&&p.vy===0&&cool<=0);
  await page.keyboard.press('KeyJ',{delay:50});
  await page.waitForFunction(k=>window.oldCast?.skill===k,id,{timeout:4200});
  const cast=await page.evaluate(()=>window.oldCast);assert(cast.ok,JSON.stringify(cast));
  assert.equal(cast.mp,cast.cost);assert(cast.cooldown>0);
  console.log('LEGACY_CAST',job,JSON.stringify(cast));
  assert.deepEqual(errors,[]);
  console.log('LEGACY_PASS',job,id,JSON.stringify(before),'45 49 restored');
 }catch(e){console.error('LEGACY_FAIL',job,JSON.stringify(await read().catch(()=>null)),JSON.stringify(errors));throw e}
 finally{await page.close()}
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu']});
 try{
  for(const [job,id] of [['heavyArcher','siegeMarch'],['shadowArcher','shadowLegion'],['yokai','nightParade']])
   await check(browser,host.url,job,id);
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
