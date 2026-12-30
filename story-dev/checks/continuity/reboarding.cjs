'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const serve=require('./serve-game.cjs');
// Isolated pre-promotion slot. Use inventory, restart, cross the portal, speak and board.
// Skip the walk between destinations and the long voyage movie.
function prepare({job,first}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='해솔';custom.gender='female';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;p.coins=30;const dock=first?'leafHarbor':'landing_'+job;
 LeafChapter.debugRouteStart({job,map:Story.ids[dock]});const w=p.story.journal.windhaven;
 delete w.debugReplay;delete w.gatePermit;delete w.cityIntro;delete w.palaceStep;
 p.story.consumables={version:1,counts:{return_windhaven:1},visited:{windhaven:true},until:{}};
 p.map=Story.ids[dock];p.story.place=dock;
 initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);StoryLedger.session(p,0);
 if(!save())throw Error('Cannot create test slot');
}
function inspect(){
 const v=LeafQuestLog.snapshot(),q=v.quests.find(q=>q.type==='main'&&['active','ready'].includes(q.status)),w=p.story.journal.windhaven;
 return {map:MAPS[p.map].storyId,x:Math.round(p.x),slot:activeCharacterSlot,job:p.job,hero:custom.name,level:p.level,coins:p.coins,xp:p.xp,
  id:q?.id,target:q?.region,task:q?.objectives[0]?.label,tracked:v.tracked,passage:LeafChapter.passageHint(),focus:LeafChapter.focus(),
  harbor:MAPS[p.map].storyId==='leafHarbor'?LeafHarbor.focus():null,
  arrived:w.arrivedJob,route:w.passageJob,scroll:p.story.consumables.counts.return_windhaven||0,
  tickets:Object.entries(w.items).filter(([id,n])=>id.startsWith('pass_')&&n>0),
  hud:document.querySelector('#jrhud')?.innerText?.slice(0,129),menu:menuOpen};
}
async function run(browser,url,job){
 const pg=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 const wait=ms=>pg.waitForTimeout(ms),key=async(k='Space')=>{await pg.keyboard.press(k,{delay:38});await wait(115)};
 const ready=async map=>{await pg.waitForFunction(map=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&
  !StoryEvents.active()&&!StoryDialogue.active()&&MAPS[p.map]?.storyId===map,map);await wait(230)};
 pg.setDefaultTimeout(35000);pg.on('pageerror',e=>errors.push(e.message));
 const report=async name=>{const data=await pg.evaluate(inspect);console.log(name,JSON.stringify(data));return data};
 const reopen=async map=>{await pg.reload({waitUntil:'domcontentloaded'});await pg.click('#titleStart');await pg.click('.save-slot:not(.empty-slot)');await pg.click('#enterSlot');await ready(map)};
 const place=async x=>{await pg.evaluate(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()},x);await wait(160)};
 const dock='landing_'+job,demote=process.env.DEMOTE==='1';
 try{
  await pg.goto(url,{waitUntil:'domcontentloaded'});await pg.evaluate(prepare,{job,first:!!process.env.FIRST});
  if(process.env.FIRST){
   await ready('leafHarbor');await reopen('leafHarbor');
   const a=await report('ticket');
   assert.equal(a.focus[0],248);assert.equal(a.tickets.length,1);
   await wait(640);
   await key();await pg.waitForFunction(()=>StoryDialogue.active(),null,{timeout:4500});
   for(let n=0;n<30&&await pg.evaluate(()=>StoryDialogue.active());n++)await key();
   await ready('leafHarbor');await wait(320);
   const b=await report('farewell');assert.equal(b.focus[0],445);assert.equal(b.tickets.length,1);
  }else{
  await ready(dock);
  await reopen(dock);await report('initial');
  if(demote){
   const id=({warrior:'darkKnight',mage:'scholar',archer:'mechanic',fighter:'breaker'})[job];
   const f8=async (button,n)=>{
    await key('F8');await pg.waitForSelector('#lab-box[open]');
    await pg.fill('#lab-level',String(n));
    if(button==='promote')await pg.selectOption('#lab-career',id);
    await pg.click('#lab-'+button);await wait(310);
   };
   await f8('promote',30);await ready('finale_0_0');assert.equal(await pg.evaluate(()=>p.secondJob),id);
   await f8('apply',9);await ready('windhaven');await reopen('windhaven');
   assert.deepEqual(await pg.evaluate(()=>[p.level,p.job,p.secondJob]),[9,null,null]);
   await f8('apply',10);await ready('windhaven');await reopen('windhaven');await report('again');
  }else{
  await key('KeyI');await wait(320);
  const scroll=pg.locator('#inventoryDetails [data-supply="return_windhaven"]:visible').first();
  if(!await scroll.count())await pg.locator('#inventoryDetails .skill-tab:has-text("소비")').click();
  await scroll.dblclick();await ready('windhaven');await report('scroll');
  await reopen('windhaven');await report('reopen');
  }
  await place(4310);await key('ArrowDown');await ready('leafHarbor');const harbor=await report('harbor');
  await wait(540);
  if(job==='warrior'){
   assert.equal(harbor.id,'departure:warrior:return');
   assert.match(harbor.hud,/미라에게 다시 출항/);
  }
  }
  const harbor=await pg.evaluate(inspect);await place(530);await key();await pg.waitForFunction(()=>StoryDialogue.active(),null,{timeout:5000});
  for(let n=0;n<12&&await pg.evaluate(()=>StoryDialogue.active());n++)await key();
  const ship=pg.locator('dialog[aria-label="바람잎호 출항"]');
  await ship.waitFor({state:'attached',timeout:7500});await key('Escape');await ready(dock);const after=await report('back');
  assert.deepEqual([after.map,after.job??null,after.arrived,after.route,after.level,after.xp,after.coins,after.scroll,after.tickets],[dock,null,job,job,10,0,30,demote||process.env.FIRST?1:0,[]]);
  if(job==='warrior'){
   assert.equal(after.id,'caldeon:gate');
   assert.match(after.hud,/성벽 입구/);
  }
  if(demote){
   if(job!=='warrior')assert.equal(await pg.evaluate(()=>LeafFirstOath.plan().stage),0);
   assert.equal(await pg.evaluate(()=>!!p.story.journal.finale?.ended),false);
  }
  if(process.env.RETRAIN==='1'&&demote&&job==='warrior'){
   await require('./warrior-play.cjs').continueWarrior(pg,{until:10,timeoutMs:305000});
   const joined=await report('trained');assert.equal(joined.job,'warrior');
   await reopen(joined.map);const final=await report('return');
   assert.equal(final.job,'warrior');assert.equal(final.coins,joined.coins);
  }
  assert.deepEqual(errors,[]);
  assert.equal(harbor.harbor[0],445);
  console.log('PASS',job);
 }catch(e){console.log('ERR',e.stack,errors,await pg.evaluate(inspect).catch(()=>null));process.exitCode=1}
 finally{await pg.close()}
}
(async()=>{
 const server=await serve();
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{for(const job of process.argv.length>2?process.argv.slice(2):['warrior','mage','archer','fighter'])await run(browser,server.url,job)}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
