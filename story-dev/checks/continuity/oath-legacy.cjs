'use strict';
// Recreate the two legacy voyages that could lose a receipt on a map save.
// Every fixture is local to a new incognito context. Do not use a user profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const url=dir=>pathToFileURL(path.resolve(dir,'index.html')).href;
const previous=url(process.env.PREVIOUS_GAME),current=url(process.env.GAME);
const output=path.resolve(process.env.PATROL_OUT||'oath-legacy');
assert.notEqual(previous,current);
fs.mkdirSync(output,{recursive:true});
const jobs=[['mage','stillwater','staff'],['archer','pinewatch','shortbow'],['fighter','emberstep','handWrap']];
function seed({job,town,weapon,changed}){
 if(window.LeafFirstOath)throw Error('Must start on the previous build');
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='해솔';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;p.coins=142;
 const dock='landing_'+job;
 LeafChapter.debugRouteStart({job,map:Story.ids[dock]});
 const book=p.story.journal,w=book.windhaven;
 delete w.debugReplay;
 if(changed){
  setFirstJob(job);p.equipment={weapon,armor:false};initJobState();
  p.level=15;book.pilgrimage={[town]:{step:1,count:7,seen:[]}};
 }
 const place=changed?town:dock;
 p.map=Story.ids[place];p.story.place=place;
 initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);StoryLedger.session(p,0);
 const omitted=changed?'passageJob':'arrivedJob';
 delete w[omitted];
 if(!save()||w[omitted])throw Error('Could not create an incomplete receipt');
 return {place,omitted,coins:p.coins,level:p.level};
}
function read(){
 const w=p.story.journal.windhaven;
 return {job:p.job,weapon:p.equipment.weapon,slot:activeCharacterSlot,place:MAPS[p.map].storyId,
  name:custom.name,level:p.level,coins:p.coins,receipts:[w.destinationJob,w.farewellJob,w.passageJob,w.arrivedJob],
  oath:LeafFirstOath.plan()?.stage??null,task:LeafJobChapters.active()?.current()?.id,
  progress:p.story.journal.pilgrimage?.[MAPS[p.map].storyId]?.count};
}
async function verify(browser,[job,town,weapon],changed){
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const wait=ms=>page.waitForTimeout(ms);
 const key=code=>page.keyboard.press(code,{delay:64});
 const ready=async place=>{await page.waitForFunction(id=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&MAPS[p.map].storyId===id&&!StoryEvents.active(),place);await wait(245)};
 const open=async id=>{await wait(620);await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready(id)};
 const id=path.join(output,job+(changed?'-changed':'-dock'));
 try{
  await page.goto(previous,{waitUntil:'domcontentloaded'});await wait(760);
  const legacy=await page.evaluate(seed,{job,town,weapon,changed});
  await page.goto(current,{waitUntil:'domcontentloaded'});await open(legacy.place);
  const loaded=await page.evaluate(read);
  assert.equal(loaded.slot,0);assert.equal(loaded.name,'해솔');assert.equal(loaded.level,legacy.level);
  assert.deepEqual(loaded.receipts,Array(4).fill(job));assert.equal(loaded.coins,legacy.coins);
  if(changed){
   assert.equal(loaded.oath,null);assert.equal(loaded.job,job);assert.equal(loaded.weapon,weapon);
   assert.equal(loaded.task,'vow:'+town+':1');assert.equal(loaded.progress,7);
   assert.equal(await page.evaluate(()=>!!p.story.journal.firstOath),false);
   await key('KeyY');const button=page.locator('#leaf-medals .lpg-oath');
   await button.click();
   const captions=[];
   for(let index=0;index<4;index++){
    await page.locator('.lpg-select').selectOption({index});
    const place=await page.locator('.lpg-place').innerText();
    assert.equal(await page.locator('.lpg-lines p').count(),5);
    captions.push(place);
   }
   assert.equal(new Set(captions).size,4);assert.equal(captions.at(-1),'첫 맹세');
   await page.screenshot({path:id+'-book.jpg',quality:89});
   await key('Escape');await page.waitForFunction(()=>!document.querySelector('#leaf-medals[open]'));
   assert.deepEqual(await page.evaluate(read),loaded);
   assert.equal(await page.evaluate(()=>!!p.story.journal.firstOath),false);
   console.log('READER',job,captions.join(' → '));
  }else{
   assert(!loaded.job);assert.equal(loaded.oath,0);
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>p.x>=321)}finally{await page.keyboard.up('ArrowRight')}
   await wait(210);await key('Space');await page.waitForFunction(()=>StoryDialogue.active());
   await wait(190);await key('Escape');await ready(legacy.place);
   await page.waitForFunction(()=>LeafFirstOath.plan()?.stage===1);
   await page.keyboard.down('ArrowLeft');
   try{await page.waitForFunction(()=>p.x<=154)}finally{await page.keyboard.up('ArrowLeft')}
   await wait(210);await key('ArrowDown');await ready(town);
   assert.equal((await page.evaluate(read)).oath,1);
  }
  await page.reload({waitUntil:'domcontentloaded'});await open(town);
  const again=await page.evaluate(read);
  if(changed)assert.deepEqual(again,loaded);
  else{assert(!again.job);assert.equal(again.oath,1);assert.equal(again.coins,legacy.coins)}
  assert.deepEqual(again.receipts,Array(4).fill(job));assert.deepEqual(errors,[]);
  await page.screenshot({path:id+'.jpg',quality:88});
  fs.writeFileSync(id+'.json',JSON.stringify({legacy,loaded,again,errors},null,2)+'\n');
  console.log('PASS',job,legacy.omitted,again.place,again.job,again.oath,again.progress);
 }catch(e){console.error(job,changed,await page.evaluate(read).catch(()=>null),errors);await page.screenshot({path:id+'-failure.jpg'}).catch(()=>{});throw e}
 finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 try{
  const selected=jobs.filter(([job])=>process.argv.length===2||process.argv.includes(job));assert(selected.length);
  for(const row of selected)for(const changed of [true,false])await verify(b,row,changed);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
