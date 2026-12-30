'use strict';
// GAME and CHROME point to the assembled game and Chromium. Optional OUTPUT for JPEGs.
// Start from an isolated pre-report save. Stage approach coordinates and 1 HP chiefs.
// Keys and board clicks handle the report, every kill, travel, recovery and saves.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {prep}=require('./journal-play.cjs'),path=require('node:path'),fs=require('node:fs');
const {GAME,CHROME,OUTPUT}=process.env,url=require('node:url').pathToFileURL(path.resolve(GAME,'index.html')).href;
function approach(x){
 let y=GROUND,dir=1;
 if(x==='chief'){
  const foe=mobs.find(f=>f.alive&&f.passage&&f.chief);
  if(!foe)throw Error('Missing marked target');
  const ledge=foe.base!==GROUND&&MAPS[p.map].platforms.find(b=>b.y===foe.base&&b.x<=foe.home&&b.x+b.w>=foe.home);
  if(ledge&&foe.x-ledge.x<78)dir=-1;
  x=foe.x-dir*58;y=foe.base;foe.hp=1;
 }
 TerrainTraversal.detach();Object.assign(p,{x,y,dir,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
}
async function test(page){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 const until=(fn,arg)=>page.waitForFunction(fn,arg),read=(fn,arg)=>page.evaluate(fn,arg);
 const key=(k='Space')=>page.keyboard.press(k,{delay:55}),wait=n=>page.waitForTimeout(n);
 const ready=()=>until(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
 const place=async x=>{await ready();await until(()=>!action&&cool<=0);await read(approach,x);await wait(85)};
 const snap=async name=>{if(OUTPUT)await page.screenshot({path:path.join(OUTPUT,name+'.jpg'),quality:72})};
 async function rejoin(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();await wait(240);
 }
 const snapshot=()=>read(()=>{
  const a=p.story.journal.finale;
  return {ended:a.ended,chapter:a.chapter,books:a.books.map(({passage,...rest})=>rest),
   coins:p.coins,xp:p.xp,kills:p.kills||0,level:p.level,second:p.secondJob};
 });
 const board=async label=>{
  await ready();await wait(260);await key();
  const btn=page.locator('#leaf-expedition-routes[open] button[aria-label="마지막 샘 '+label+'"]');
  await btn.waitFor({state:'visible'});return btn;
 };
 async function scene(){
  await until(()=>StoryEvents.active()||['next','battle','done'].includes(LeafPassage.state()?.phase));
  await wait(150);
  for(let i=0;i<5&&await read(()=>StoryEvents.active());i++){await key('Escape');await wait(195)}
  await ready();
 }
 const wave=(n,k)=>until(([n,k])=>{
  const r=LeafPassage.state();
  return MAPS[p.map].storyId==='passage_5'&&r?.room===n&&r.wave===k&&r.phase==='battle'&&r.target&&!r.locked;
 },[n,k]);
 const receipt=()=>read(()=>p.story.journal.finale.books[5].passage);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job:'warrior',second:'paladin',weapon:'swordShield',skills:[],c:5,level:60,field:0});await ready();
  await read(()=>{
   if(controlOnKey('KeyX')!=='basic')placeOnKeyboard('basic','KeyX');
   Object.assign(p.story.journal.finale.books[5],{step:5,boss:1,first:300,last:315,
    passage:{v:1,room:1,wave:0,status:'skip',seen:true}});
   if(!save())throw Error('Could not persist fixture');
  });
  await rejoin();await place(650);await key();await page.waitForSelector('#lastleaf-credits',{state:'attached'});
  await wait(230);await key('Escape');await page.waitForSelector('#lastleaf-credits',{state:'detached'});await ready();
  const base=await snapshot();assert(base.ended);assert.equal(base.coins,2300);assert.equal(base.books[5].step,6);
  await place(650);await (await board('놓친 기억')).click();await scene();await wave(1,0);
  assert.equal((await receipt()).returned,true);console.log('Recovered from skipped chapter',await receipt());
  for(let n=1;n<=3;n++){
   for(let k=0;k<3;k++){
    await wave(n,k);
    if(n===1&&k===1){
     const first=await receipt();await place(530);await key();
     await until(()=>MAPS[p.map].storyId==='finale_5_0'&&!window.leafLoading);await ready();
     const resume=await board('이어서 탐험');await resume.scrollIntoViewIfNeeded();await snap('resume');await resume.click();
     await wave(n,k);await rejoin();await wave(n,k);
     assert.deepEqual(await receipt(),first);assert.deepEqual(await snapshot(),base);console.log('Wave restored after town and reload',first);
    }
    await place('chief');await key('KeyX');
    await until(([n,k])=>{const r=LeafPassage.state();return r?.room===n&&r.wave===k+1},[n,k]);
    assert.deepEqual(await snapshot(),base);console.log('Defeated',n,k+1);
   }
   if(n<3){
    await place(n*2400-199);await page.keyboard.down('ArrowRight');
    try{await until(n=>LeafPassage.state()?.room===n+1,n)}finally{await page.keyboard.up('ArrowRight')}
    await scene();
   }
  }
  await scene();await until(()=>LeafPassage.state()?.phase==='done');await snap('complete');await rejoin();
  assert.equal((await receipt()).status,'done');assert.equal(await read(()=>LeafPassage.state()?.phase),'done');
  await place(7050);await key('ArrowDown');await until(()=>MAPS[p.map].storyId==='finale_5_0'&&!window.leafLoading);
  const done=await board('기억 복원');await done.scrollIntoViewIfNeeded();assert(await done.isDisabled());await snap('restored');
  assert.deepEqual(await snapshot(),base);assert.deepEqual(errors,[]);console.log('PASS restored memory, unchanged progress, coins, XP and kills',await receipt());
 }catch(e){
  console.error('FAIL',e.message,errors,await read(()=>[MAPS[p.map]?.storyId,p.x,p.y,LeafPassage.state(),Story.paused,controlOnKey('KeyX')]).catch(String));
  await snap('failed').catch(()=>{});throw e;
 }
}
(async()=>{
 if(OUTPUT)fs.mkdirSync(OUTPUT,{recursive:true});
 const browser=await chromium.launch({executablePath:CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--allow-file-access-from-files','--no-sandbox']});
 try{await test(await browser.newPage({viewport:{width:1280,height:720}}))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
