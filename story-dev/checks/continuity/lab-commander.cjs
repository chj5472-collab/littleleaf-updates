'use strict';
// Run on a disposable slot: GAME=/path/to/game CHROME=/path/to/chromium node lab-commander.cjs
// Uses the ordinary F8 controls and the NPC's in-game dialogue, not the forced-completion action.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const lib=process.env.LIB||__dirname,serve=require(lib+'/serve-game.cjs'),{prep}=require(lib+'/village-offers.cjs');
function read(){
 const a=p.story,j=a.journal,w=j.windhaven;
 return {job:p.job,second:p.secondJob||null,map:MAPS[p.map].storyId,level:p.level,springs:a.springs,
  stage:w.patrol?.stage,palace:w.palaceStep,focus:LeafHarbor.capitalFocus(MAPS[p.map].storyId),pos:p.x,
  knight:MAPS[p.map].npcs?.find(n=>n.npcId==='knightCommander')?.x,
  task:LeafChapter.patrol()?.stage,dialogue:StoryDialogue.active(),npc:document.querySelector('.ld-name')?.textContent};
}
async function verify(page,url){
 page.setDefaultTimeout(26000);
 const key=k=>page.keyboard.press(k),wait=n=>page.waitForTimeout(n),status=()=>page.evaluate(read);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 const reload=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle()};
 const f8=async()=>{await idle();await key('F8');await page.waitForSelector('#lab-box[open]')};
 const fire=async id=>{await page.click('#lab-'+id);await wait(140);await idle()};
 const jump=async id=>{
  await f8();await page.selectOption('#lab-job','warrior');await page.selectOption('#lab-section','patrol');
  await page.selectOption('#lab-stage',id);await fire('jump');
 };
 const waitDialogue=async()=>{
  await page.waitForFunction(()=>StoryDialogue.active()||StoryEvents.active());
  for(let i=0;i<50;i++){
   const active=await page.evaluate(()=>StoryDialogue.active()||StoryEvents.active()||Story.paused);
   if(!active)return;
   await key('Space');await wait(90);
  }
  throw Error('Commander dialogue did not end');
 };
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(prep,{job:'mage',weapon:'staff',id:'lightningChain',c:0});await idle();
 const before=(await status()).springs;
 assert(before.active.spring_windhaven&&!before.active.spring_caldeon);
 await f8();await page.selectOption('#lab-career','darkKnight');await fire('promote');
 let s=await status();console.log('F8 second',JSON.stringify(s));assert.equal(s.second,'darkKnight');assert.equal(s.map,'finale_0_0');assert.deepEqual(s.springs,before);
 await f8();await page.selectOption('#lab-preset','12');await fire('apply');
 const back=await status();console.log('F8 demote',JSON.stringify(back));assert.equal(back.job,'warrior');assert.equal(back.map,'caldeonCity');assert.equal(back.second,null);assert.deepEqual(back.springs,before);
 await jump('caldeon:patrolOrders');s=await status();console.log('F8 orders',JSON.stringify(s));
 assert.equal(s.map,'caldeonAcademy');assert.equal(s.palace,17);assert.equal(s.task,0);
 assert(Math.abs(s.pos-s.knight)<=83,'F8 failed to move to the commander');
 await key('Space');await waitDialogue();await idle();
 let accepted=await status();console.log('NPC acceptance',JSON.stringify(accepted));assert.deepEqual(accepted.springs,before);
 if(process.env.EXPECT_BUG){
  assert.equal(accepted.stage,0);assert.equal(s.focus?.length||0,0);assert.match(back.focus?.[3]||'',/샘 등록/);return;
 }
 assert.doesNotMatch(back.focus?.[3]||'',/샘 등록/);assert.equal(s.focus[2],'talk');assert.equal(accepted.stage,1);
 async function portal(){
  const f=await status();assert.equal(f.focus[2],'dropThrough');
  await page.evaluate(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer()},f.focus[0]);
  await key('ArrowDown');await page.waitForFunction(id=>MAPS[p.map].storyId!==id,f.map);await idle();
 }
 await portal();s=await status();console.log('City route',JSON.stringify(s));assert.equal(s.map,'caldeonCity');assert.doesNotMatch(s.focus[3],/샘 등록/);assert.deepEqual(s.springs,before);
 await portal();s=await status();assert.equal(s.map,'caldeonEastGate');
 await reload();s=await status();console.log('Rejoined',JSON.stringify(s));assert.equal(s.stage,1);assert.equal(s.map,'caldeonEastGate');assert.deepEqual(s.springs,before);
 // Existing registrations and the actual last spring must not be replaced either.
 await page.evaluate(()=>{p.story.springs.active.spring_caldeon=true;save()});
 const registered=(await status()).springs;await jump('caldeon:patrolOrders');await key('Space');await waitDialogue();await idle();
 s=await status();assert.equal(s.stage,1);assert.deepEqual(s.springs,registered);
 // Fresh pre-ceremony arrivals must still be asked to register.
 const early=await page.evaluate(()=>{
  const w=p.story.journal.windhaven;w.palaceStep=0;p.job=null;delete p.story.springs.active.spring_caldeon;
  return LeafHarbor.capitalFocus('caldeonCity');
 });
 assert.match(early[3],/샘 등록/);
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-accelerated-2d-canvas']});
 const errors=[],page=await browser.newPage({viewport:{width:1138,height:640}});
 page.on('dialog',d=>d.accept());page.on('pageerror',e=>errors.push(String(e.stack||e)));
 try{
  if(process.env.OVERLAY)await page.route('**/maps/harbor.js*',route=>route.fulfill({path:process.env.OVERLAY,contentType:'text/javascript'}));
  await verify(page,server.url);assert.deepEqual(errors,[]);console.log(process.env.EXPECT_BUG?'REPRODUCED':'PASS');
 }catch(e){
  console.error(e,errors,await page.evaluate(()=>[document.body.innerText.slice(-320),[...document.querySelectorAll('#lab-section option')].map(x=>x.value)]).catch(()=>{}));process.exitCode=1;
 }finally{await browser.close();server.close()}
})();
