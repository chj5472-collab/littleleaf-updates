'use strict';
// The only fixture is a Lv.10 arrival, before the oath. Exercise the original
// route from a saved slot without calling the promotion or map entry functions.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const game=pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||'entry-qa');
const jobs=[['mage','stillwater','staff'],['archer','pinewatch','shortbow'],['fighter','emberstep','handWrap']];
fs.mkdirSync(out,{recursive:true});
function prepare(job){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='은솔';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;p.coins=30;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 delete p.story.journal.windhaven.debugReplay;
 p.map=Story.ids['landing_'+job];p.story.place='landing_'+job;
 initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);StoryLedger.session(p,0);
 if(!save())throw Error('Cannot create test slot');
}
function inspect(){
 const m=MAPS[p.map];
 return {map:m.storyId,x:Math.round(p.x),job:p.job,level:p.level,weapon:p.equipment.weapon,coins:p.coins,scrolls:p.story.consumables?.counts.return_nearest||0,task:LeafJobChapters.active()?.current()?.id,
    dialogs:[...document.querySelectorAll('dialog[open]')].map(x=>x.className),
    doors:(m.cityDoors||[]).map(({to,x})=>({to,x})),shops:(m.shops||[]).map(({kind,x,name})=>({kind,x,name}))};
}
async function run(browser,[job,town,weapon]){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),events=[],errors=[],id=path.join(out,job);
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const read=()=>page.evaluate(inspect),wait=ms=>page.waitForTimeout(ms),kb=page.keyboard,key=k=>kb.press(k,{delay:65});
 const ready=async map=>{await page.waitForFunction(map=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&MAPS[p.map].storyId===map&&!StoryEvents.active(),map);await wait(315)};
 const snap=async name=>{const s=await read();events.push({name,...s});console.log(job,name,s.map,s.x,s.job,s.task);
  await page.screenshot({path:id+'-'+name+'.jpg',quality:89});return s};
 async function walk(x){
  for(let i=0;i<5;i++){
   const d=Math.sign(x-(await read()).x);if(Math.abs(x-(await read()).x)<20)return;
   const dir=d<0?'ArrowLeft':'ArrowRight';await kb.down(dir);
   try{await page.waitForFunction(([x,d])=>d*(p.x-x)>=-9,[x,d])}finally{await kb.up(dir)}
   await wait(200);
  }
  assert(Math.abs(x-(await read()).x)<28,'Missed target at '+x);
 }
 async function enter(map,x){
  if(!x)x=(await read()).doors.find(d=>d.to===map)?.x;
  assert(x);await walk(x);await key('ArrowDown');await ready(map);return snap(map);
 }
 async function reopen(map){
  await page.reload({waitUntil:'domcontentloaded'});await wait(650);await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready(map);
 }
 try{
  const landing='landing_'+job;await page.goto(game,{waitUntil:'domcontentloaded'});await wait(700);
  await page.evaluate(prepare,job);await reopen(landing);
  const initial=await snap('arrival');assert(!initial.job);assert.equal(initial.level,10);
  await walk(350);await key('Space');await page.waitForFunction(()=>StoryDialogue.active());await snap('oath');
  for(let i=0;i<16&&await page.evaluate(()=>StoryDialogue.active());i++){await key('Space');await wait(230)}
  await ready(landing);const changed=await snap('changed');assert.equal(changed.job,job);assert.equal(changed.weapon,weapon);
  const plaza=await enter(town,126);assert.equal(plaza.doors.length,2);
  const market=await enter(town+'_market');assert.deepEqual(market.shops.map(s=>s.kind),['smith','weapon','armor','general']);
  for(const {kind,x,name} of market.shops){
   await walk(x-45);await key('Space');
   const ui=page.locator(kind==='smith'?'dialog.lfw[open]':'dialog.ll-shop[open]');
   await ui.waitFor();assert((await ui.innerText()).includes(name));await snap(kind);
   if(kind==='general'){
    const coin=(await read()).coins;
    const product=ui.locator('.lm-buy[aria-label^="가까운 마을 귀환 주문서 ·"]').first();
    await product.click();const confirm=ui.locator('dialog.lm-quantity[open]');
    await confirm.locator('.lm-count').fill('1');await confirm.locator('.lm-confirm').click();
    await confirm.waitFor({state:'detached'});await wait(195);
    const paid=await snap('scroll');assert.equal(paid.coins,coin-10);assert.equal(paid.scrolls,1);
   }
   await key('Escape');await ui.waitFor({state:'hidden'});await ready(town+'_market');
  }
  await enter(town+'_hall');await enter(town);await reopen(town);const end=await snap('saved');
  assert.equal(end.job,job);assert.equal(end.level,10);assert.equal(end.weapon,weapon);assert.equal(end.task,plaza.task);
  assert.equal(end.scrolls,1);
  await enter(town+'_market');await key('KeyI');await wait(490);
  const item=page.locator('#inventoryDetails [data-supply="return_nearest"]:visible');
  if(!await item.count())await page.locator('#inventoryDetails .skill-tab:has-text("소비")').click();
  await item.first().dblclick();await ready(town);
  const back=await snap('returned');assert.equal(back.scrolls,0);assert.equal(back.task,plaza.task);
  await reopen(town);assert.equal((await snap('resumed')).scrolls,0);
  assert.deepEqual(errors,[]);console.log('PASS',job);
 }catch(e){console.error('FAIL',job,e.stack,errors);await snap('stop').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(id+'.json',JSON.stringify({events,errors},null,2));await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 const names=process.argv.slice(2);
 try{await Promise.all(jobs.filter(([job])=>!names.length||names.includes(job)).map(row=>run(b,row)))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
