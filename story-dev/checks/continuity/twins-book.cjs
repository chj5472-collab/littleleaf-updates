'use strict';
// UI-only test with staged visits and receipts. No player profile is opened.
const assert=require('node:assert/strict');
const output=process.env.OUTPUT||'twin-book';require('node:fs').mkdirSync(output,{recursive:true});
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const {prep,plans}=require('./journal-play.cjs');
const c=5,job='archer',[second,weapon,skills]=plans[job];
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--allow-file-access-from-files','--disable-accelerated-2d-canvas']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(13000);
const wait=n=>page.waitForTimeout(n),read=(fn,arg)=>page.evaluate(fn,arg),press=async key=>{await page.keyboard.press(key,{delay:30});await wait(320)};
const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
const snap=async tag=>{await wait(200);await page.screenshot({path:path.join(output,tag+'.jpg'),quality:84});console.log(tag,await read(()=>[MAPS[p.map].storyId,menuOpen,Story.paused,[...document.querySelectorAll('dialog[open],.la-here, .jrsection,.lc-life,.speech')].filter(e=>e.getClientRects().length).map(e=>e.innerText.slice(0,180))]))};
const move=async id=>{await read(id=>{loadMap(Story.ids[id]);LeafAtlasData.visit()},id);await ready()};
const data=async()=>console.log('quest',await read(()=>[LeafTwins.log().at(-1),LeafFinale.log().at(-1),LeafAtlasData.pages().find(q=>q.nodes.some(n=>n.current))]));
try{
 await page.goto(process.env.LEAF_TEST_URL||pathToFileURL(path.resolve(process.env.GAME,'index.html')).href,{waitUntil:'domcontentloaded'});
 await read(prep,{job,second,weapon,skills,c,level:60});await ready();
 await read(()=>{
  const a=p.story.journal.finale.books[5];a.passage={v:1,room:3,wave:3,status:'done',seen:true};
  a.twins={v:1,n:1,on:true,blue:[],gold:0};
  for(const id of ['windhaven','village','camp','finale_5_0','finale_5_1','finale_5_3','finale_5_4','memory_grove_5','passage_5']){
   const from=p.map;try{p.map=Story.ids[id];LeafAtlasData.visit()}finally{p.map=from}
  }
 });
 await move('finale_5_2');
 await read(()=>{p.story.history['windhaven:four-statues']={coins:0,xp:0,items:[],itemLabel:'솔바람 초소행 승선권 × 1'}});
 await read(()=>save());await page.reload({waitUntil:"domcontentloaded"});await page.click("#titleStart");await page.click(".save-slot:not(.empty-slot)");await page.click("#enterSlot");await ready();await wait(620);await move("finale_5_2");
 await read(()=>{const g=MAPS[p.map].finale.twinsGate;Object.assign(p,{x:g.x,y:GROUND,vx:0,vy:0});immune=10;cam=cameraForPlayer();save();hud()});
 await snap('host');await press('ArrowDown');await ready();
 await page.waitForFunction(()=>MAPS[p.map].storyId==='twins_5');
 await snap('side');await data();
 await press('KeyM');await snap('map');
 console.log('pins',await page.locator('.la-pin:visible').evaluateAll(xs=>xs.map(el=>{const r=el.querySelector('span').getBoundingClientRect();return [el.innerText,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})));
 for(const [label,expected,tag] of [['검이 멎은 자리','검흔을 삼킨 기록벌레','map-dungeon'],['마지막 샘','리안 교관','map-mentor']]){
  await page.locator('.la-pin:visible').filter({hasText:label}).first().click({timeout:3000});
  const dd=await page.locator('dd:visible').allInnerTexts();console.log('M',label,dd);
  assert(dd.join(' ').includes(expected));await snap(tag);
 }
 await page.locator('.la-pin:visible').filter({hasText:'거꾸로 흐르는 밤'}).first().click({timeout:3000});await snap('map-host');
 await press('KeyM');await snap('M-close');await press('KeyM');await snap('M-reopen');await press('Escape');
 await press('KeyQ');await snap('quests');
 const choose=async id=>{
  const b=page.locator('#journal .jrlist [data-id="'+id+'"]');
  await b.scrollIntoViewIfNeeded();await b.click();await wait(180);
  return await page.locator('#journal article').innerText();
 };
 const ticket=await choose('windhaven:four-statues');
 assert.match(ticket,/솔바람 초소행 승선권 × 1/);assert.doesNotMatch(ticket,/별도 보상 없음/);await snap('ticket');
 const offer=await choose('twins:0');
 console.log('offer',offer.slice(0,110),errors);
 const activeText=await choose('twins:5');
 console.log('active label',activeText.slice(-145),errors);await snap('sidequest');
 assert.deepEqual(errors,[]);
 assert.match(offer,/세 장면 복원 시 바로 지급/);
 assert.doesNotMatch(activeText,/에게 보고/);
 assert.match(activeText,/세 장면 복원 시 바로 지급/);
 assert.equal(await page.locator('#journal .jrpin').count(),1);
 await press('KeyQ');await snap('Q-close');await press('KeyQ');await snap('Q-reopen');await press('Escape');
 await press('KeyP');await page.locator('[data-mode="explore"]:visible').first().click({timeout:3000});await snap('codex');
 const ui=page.locator('.lc-life:visible').first(),explore=await ui.innerText();
 assert.match(explore,/우두머리 · 검흔을 삼킨 기록벌레/);assert.match(explore,/리안 교관/);
 assert.match(explore,/Lv.57 · 탐험/);assert.match(explore,/기억 복원 1\/3/);
 assert.match(explore,/Lv.7~10 · 야영지/);assert(!explore.includes('개발 ·'));
 const reader=page.locator('[data-read="twins_5"]:visible');
 await reader.click();
 assert.equal(await ui.locator('.life-controls [aria-label]').count(),1);
 assert(!(await ui.innerText()).includes('마중꾼의 자리'));
 await snap('read1');await ui.getByText('목록으로',{exact:true}).click();
 assert(await reader.isVisible());
 await press('KeyP');await snap('P-close');await press('KeyP');await snap('P-reopen');await press('Escape');
 await read(()=>{p.story.journal.finale.books[5].twins={v:1,n:3,on:false,blue:[],gold:0};save()});await move('twins_5');
 await snap('complete');await press('KeyP');await page.locator('[data-mode="explore"]:visible').first().click({timeout:3000});await snap('codex-done');
 assert((await ui.innerText()).includes('마중실 한 타래 · 수호자전 회복'));
 const before=await read(()=>JSON.stringify([p.story.journal.finale,p.hp,p.coins,p.level,p.xp]));
 await reader.click();assert.equal(await ui.locator('.life-controls [aria-label]').count(),3);
 await ui.getByText('2번째',{exact:true}).click();await snap('read2');
 assert.match(await ui.innerText(),/리안 교관님/);
 await ui.getByText('3번째',{exact:true}).click();await snap('read3');
 assert.match(await ui.innerText(),/마중꾼의 자리/);
 await ui.getByText('목록으로',{exact:true}).click();
 assert.equal(await read(()=>JSON.stringify([p.story.journal.finale,p.hp,p.coins,p.level,p.xp])),before);
 await press('Escape');
 await read(()=>{p.x=MAPS[p.map].width-150;p.y=GROUND;cam=cameraForPlayer()});await press('ArrowDown');await ready();await snap('back');
 assert.deepEqual(errors,[]);assert.equal(await read(()=>MAPS[p.map].storyId),'finale_5_2');
 const [ws,ww,wk]=plans.warrior;
 await page.reload({waitUntil:'domcontentloaded'});
 await read(prep,{job:'warrior',second:ws,weapon:ww,skills:wk,c,level:60});await ready();
 await page.reload({waitUntil:"domcontentloaded"});await page.click("#titleStart");await page.click(".save-slot:not(.empty-slot)");await page.click("#enterSlot");await ready();
 assert.equal(await read(()=>p.job),'warrior');
 await press('KeyQ');
 const badge=await choose('harvest:11');
 assert.match(badge,/보리 기사단의 훈장/);assert.doesNotMatch(badge,/수락할 때 지급/);await snap('badge');
 assert.deepEqual(errors,[]);console.log('PASS M Q P and journal');
} catch(e){console.error('FAILED',e);process.exitCode=1;await page.screenshot({path:path.join(output,'failed.jpg')})}
finally{await browser.close()}
})()
