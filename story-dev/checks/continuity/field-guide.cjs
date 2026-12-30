'use strict';
// Private save. Stage battle setup, then use inputs to attack, inspect and walk.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const output=path.resolve(process.env.OUTPUT||'field-guide');fs.mkdirSync(output,{recursive:true});
async function run(b,url,id,w){
 const t=await b.newPage({viewport:{width:w,height:w*9/16}}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(17000);
 const wait=n=>t.waitForTimeout(n),key=async k=>{await t.keyboard.press(k,{delay:40});await wait(200)};
 const shot=tag=>t.screenshot({path:path.join(output,id+'-'+tag+'.jpg'),quality:82});
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle()};

 const check=()=>t.evaluate(()=>({field:MAPS[p.map].storyId,level:p.level,
   book:p.story.monsterBook?.entries?.['finale/finale_0_1_mob'],trace:LeafQuestLog.snapshot().tracked,
   here:[p.x,p.y],hud:$('jrhud')?.innerText?.slice(0,280)}));
 const enter=t.locator('#jrhud [data-offer="twins:5"]');
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,id);await idle();await rejoin();await t.locator('#titleScreen').waitFor({state:'hidden'});
  const stage=await t.evaluate(()=>{
   Story.god=true;loadMap(Story.ids.finale_0_1);
   const lead=mobs.find(m=>m.echo&&m.base===GROUND);
   if(!lead)throw Error('no leader on cleared map');
   Object.assign(p,{x:lead.x-87,y:GROUND,vx:0,vy:0,dir:1,facing:1});cam=cameraForPlayer();
   for(const m of mobs)m.stun=15;
   lead.hp=1;hud();save();return lead.name;
  });
  await idle();await wait(415);await shot('leader');
  for(let i=0;i<3;i++){
   await key('KeyX');await wait(800);
   if((await check()).book?.leaders)break;
  }
  const before=await check();assert.equal(before.book?.leaders,1);assert.equal(before.book.kills,1);
  await t.evaluate(()=>save());await rejoin();
  const after=await check();assert.deepEqual(after.book,before.book);
  assert(!await t.evaluate(()=>mobs.some(m=>m.echo)));
  await t.locator('.topnav button:has-text("몬스터 도감")').click();
  await t.locator('.mc-window select[aria-label="몬스터 종류"]').selectOption('leader');
  const cards=t.locator('.mc-window .mc-card');
  assert.equal(await cards.count(),18);
  const summary=await t.locator('.mc-window .mc-summary').innerText();
  assert.match(summary,/1 \/ 18/);
  await t.locator('.mc-window input.mc-query').fill(stage);assert.equal(await cards.count(),1);
  const desc=await t.locator('.mc-window .mc-profile').innerText();assert(desc.includes(stage));assert(desc.includes('건너편'));
  await t.locator('.mc-window input.mc-query').fill('');
  const active=t.locator('.mc-window .mc-card[data-id="finale/finale_0_1_mob"]');
  await active.click();await t.locator('.mc-window .mc-profile').evaluate(node=>{node.scrollTop=96});
  await wait(430);await shot('note');await key('Escape');await idle();
  console.log('LEADER_PASS',JSON.stringify({id,stage,summary,entry:after.book}));
  const x=await t.evaluate(()=>{
   Story.god=true;const f=p.story.journal.finale.books[5];Object.assign(f,{step:2,clues:[],posted:true});
   loadMap(Story.ids.finale_5_2);const x=MAPS[p.map].finale.twinsGate.x;
   Object.assign(p,{x:x-375,y:GROUND,vx:0,vy:0,dir:1});cam=cameraForPlayer();save();hud();return x;
  });
  await idle();await wait(580);
  const layout=await t.evaluate(()=>{
   const ledge=mobs.find(m=>m.base===GROUND&&!m.elite);
   if(!ledge)throw Error('missing ledge');
   for(const m of mobs)m.stun=14;
   ledge.x=1590;ledge.stun=16;ledge.hp=ledge.maxHP;ledge.y=GROUND;
   return {name:ledge.name,base:ledge.y-LeafFinale.enemyBarHeight(ledge)};
  });
  await wait(350);await shot('clue');console.log('LABEL',JSON.stringify(layout));
  const start=await check();
  assert.match(await enter.innerText(),/오른쪽/);
  await enter.click();await t.locator('#jrwin article:visible').waitFor({state:'visible'});
  const detail=await t.locator('#jrwin article:visible').first().innerText();assert.match(detail,/체력의 25%/);
  await key('Escape');await idle();assert.deepEqual((await check()).trace,start.trace);
  await t.keyboard.down('ArrowRight');
  try{await t.waitForFunction(x=>p.x>x-65,x)}finally{await t.keyboard.up('ArrowRight')}
  await wait(400);const label=await enter.innerText();
  assert(label.includes(await t.evaluate(()=>Story.control('dropThrough'))));await shot('entrance');
  await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='twins_5');await idle();
  await wait(355);assert.equal(await enter.count(),0);assert.deepEqual(errors,[]);
  console.log('ENTRY_PASS',JSON.stringify({id,from:start.field,label,landing:(await check()).field}));
 }catch(e){console.error('GUIDE_FAIL',e.stack,JSON.stringify(errors),JSON.stringify(await check().catch(String)));await shot('fault').catch(()=>{});process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const game=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{await run(browser,game.url,'darkKnight',1152)}
 finally{game.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
