'use strict';
// Empty browser profile per chapter. Stage its map and ledge, use actual
// key events to accept, undo, checkpoint, resume, report and reread the mail.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {prep,plans}=require('./journal-play.cjs'),{route,keys,play}=require('./letters-keys.cjs');
const url=process.env.LEAF_TEST_URL||require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
async function check(browser,c){
 const job=['mage','archer','warrior','fighter'][c%4],[second,weapon,skills]=plans[job];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 page.setDefaultTimeout(12500);
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n);
 const press=async key=>{await page.keyboard.press(key,{delay:40});await wait(110)};
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
 const book=()=>read(c=>p.story.journal.finale.books[c],c);
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();await wait(440);
 };
 const move=async field=>{
  await read(id=>{loadMap(Story.ids[id]);LeafAtlasData.visit()},'finale_'+c+'_'+field);await ready();await wait(240);
 };
 const at=async k=>{
  await read(k=>{
   const b=k===-1?{x:850,y:GROUND,w:0}:MAPS[p.map].platforms.filter(b=>b.y>GROUND-140)[k];
   TerrainTraversal.detach();
   Object.assign(p,{x:b.x+b.w/2,y:b.y,vx:0,vy:0,dir:1,onGround:true});
   immune=30;cam=cameraForPlayer();save();hud();
  },k);await wait(120);await press('Space');
 };
 const talk=async()=>{
  await at(-1);await page.waitForFunction(()=>StoryDialogue.active());await press('Escape');await ready();await wait(150);
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,c,level:60,field:0});await ready();
  await read(c=>{
   const b=p.story.journal.finale.books[c];
   Object.assign(b,{step:2,posted:false,clues:[]});delete b.seals;delete b.desks;save();
  },c);
  await reload();await move(0);await talk();assert.deepEqual((await book()).seals,[]);
  await move(2);
  const desk=page.locator('#ll-episode[open]'),order=[0,2,1],marks=[];
  for(const k of order){
   await at(k);await desk.waitFor();await wait(180);
   assert.equal(await desk.getAttribute('data-won'),'false');
   if(!k){
    if(process.env.SHOW_LETTERS){
     const jpg=(await desk.screenshot({type:'jpeg',quality:48})).toString('base64');
     for(let j=0;j<jpg.length;j+=3500)console.log('PREVIEW'+c+' '+j+' '+jpg.slice(j,j+3500));
    }
    await press('KeyH');assert.equal(await desk.locator('[data-kind="hint"]').count(),1);
    const key=keys[route(c,k)[0]];
    await press(key);
    const saved=(await book()).desks.spots[k].state;
    await press('Backspace');assert.notDeepEqual((await book()).desks.spots[k].state,saved);
    await press(key);await press('Escape');await ready();await reload();
    assert.deepEqual((await book()).desks.spots[k].state,saved);
    await move(2);await at(k);await desk.waitFor();
   }
   await play(page,c,k,k===0?1:0);await ready();marks.push(k);
   assert.deepEqual((await book()).seals,marks);
  }
  assert.equal((await book()).posted,false);
  await move(0);const before=await read(()=>p.coins);
  await talk();assert.equal((await book()).posted,true);
  await talk();assert.equal(await read(()=>p.coins),before+400+100*c);
  await press('KeyP');await page.locator('[data-mode="explore"]:visible').first().click();
  const btn=page.locator('[data-read="finale_'+c+'_0"]:visible');
  await btn.click();assert.match(await page.locator('.lc-life:visible').first().innerText(),/모험가에게/);
  assert.deepEqual(errors,[]);console.log('PASS letters',c,job,marks,'save and reread');
 }catch(e){
  console.error('Letters chapter',c,errors,await read(()=>[MAPS[p.map]?.storyId,p.x,p.y,Story.paused,StoryDialogue.active(),menuOpen,document.querySelector('dialog[open]')?.innerText]).catch(String),await book().catch(String));throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(let c=5;c<6;c++)await check(browser,c)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
