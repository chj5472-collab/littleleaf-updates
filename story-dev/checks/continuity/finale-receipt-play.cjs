'use strict';
// GAME=/path/to/assembled/dist [CHROME=/path/to/chromium] node checks/continuity/finale-receipt-play.cjs
// Only the initial save and the arena transfer are staged. Use the game's
// real report, title screen, save slot, journal and active guardian.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const serve=require('./serve-game.cjs');

async function check(){
 if(!process.env.GAME)throw Error('Set GAME to the assembled development runtime');
 const {prep}=require('./journal-play.cjs');
 const server=await serve();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,
   args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
    !StoryEvents.active()&&!StoryDialogue.active());
  const read=()=>page.evaluate(()=>{
   const post=LeafFinale.extras().find(q=>q.id==='lastleaf:post:5');
   const quest=LeafFinale.log().find(q=>q.id==='lastleaf:5');
   return {level:p.level,xp:p.xp,coins:p.coins,paid:post.claimed,reportXP:post.reward.xp,
    goal:quest.objectives[0].kind,map:MAPS[p.map].storyId,
    guardians:mobs.filter(m=>m.alive&&m.finaleBoss&&!m.deep).length};
  });
  async function rejoin(){
   await page.reload({waitUntil:'domcontentloaded'});
   await page.click('#titleStart');
   await page.click('.save-slot:not(.empty-slot)');
   await page.click('#enterSlot');
   await idle();
   return read();
  }
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job:'mage',second:'druid',weapon:'staff',level:59,
   skills:['lightningChain','druidLinkBeam'],c:5,field:0});
  await idle();
  const xp=await page.evaluate(()=>{
   p.x=850;p.y=GROUND;p.xp=xpToNextLevel(59)-.5;
   Object.assign(p.story.journal.finale.books[5],{posted:false,seals:[0,1,2]});
   save();hud();return p.xp;
  });
  const before=await read();
  assert.deepEqual(before,{level:59,xp,coins:700,paid:false,reportXP:.5,goal:'level',map:'finale_5_0',guardians:0});
  await page.keyboard.press('Space',{delay:60});
  await page.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());
  await page.keyboard.press('Escape',{delay:65});
  await idle();
  const report=await read();
  assert.deepEqual(report,{...before,level:60,xp:0,coins:1600,paid:true,goal:'kill'});
  assert.deepEqual(await rejoin(),report,'Town reload changed the report receipt or level');
  await page.evaluate(()=>loadMap(Story.ids.finale_5_4));
  await idle();
  const arena=await read();
  assert.deepEqual(arena,{...report,map:'finale_5_4',guardians:1});
  assert.deepEqual(await rejoin(),arena,'Arena reload changed the receipt or guardian count');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({before,report,arena,reloads:2,errors}));
 }finally{await browser?.close();server.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
