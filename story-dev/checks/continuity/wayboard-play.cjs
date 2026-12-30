'use strict';
// Isolated character per browser context. Stage the last chapter, then use ordinary
// inputs from the town. A solution never changes the player's ledger directly.
const {prep,skills}=require('./village-offers.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function test(browser,job){
 const page=await browser.newPage({viewport:job==='archer'?{width:960,height:540}:{width:1280,height:720}}),errors=[];
 const read=(f,v)=>page.evaluate(f,v),press=(key='Space')=>page.keyboard.press(key,{delay:36}),wait=n=>page.waitForTimeout(n);
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>{if(!errors.length)console.log('MERROR',e.stack);errors.push(String(e))});
 const stable=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&p.hp>0);
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await stable();await wait(430);
 }

 const state=()=>read(()=>{
  const key=LeafJobChapters.paths[p.job].at(-1),book=p.story.journal.wayboard?.[key]||{},rows=LeafWayboard.log();
  let xp=p.xp;for(let i=10;i<p.level;i++)xp+=xpToNextLevel(i);
  return {xp,l:p.level,key,book,ready:rows.filter(r=>r.status==='ready').length,paid:rows.filter(r=>r.claimed).length,
   x:p.x,place:MAPS[p.map].storyId,mark:LeafWayboard.spot()?.mark,modal:!!document.querySelector('#ll-episode'),dialogue:StoryDialogue.active(),paused:Story.paused,
   hud:document.querySelector('#jrhud')?.innerText.slice(0,320),map:LeafRoads.info(MAPS[p.map]).npcs};
 });
 async function at(){
  await read(()=>{TerrainTraversal.detach();Object.assign(p,{x:2480,y:GROUND,dir:-1,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()});await wait(210);
 }
 async function talk(report=false){
  await press();await wait(140);
  for(let n=0;n<28;n++){
   if(await read(()=>!!document.querySelector('#ll-episode')||!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()))break;
   if(await read(()=>StoryDialogue.active()))await press();
   await wait(135);
  }
  if(report)await stable();else await page.locator('#ll-episode').waitFor({timeout:2600});
  await wait(100);
 }
 async function shot(id){
  if(!process.env.BOARD_PICTURES)return;
  const b=(await page.screenshot({type:'jpeg',quality:65})).toString('base64');
  for(let i=0;i<b.length;i+=3400)console.log('BOARDSHOT'+id+' '+i+' '+b.slice(i,i+3400));
 }
 try{
  const n=job==='warrior'?2:4,c=job==='warrior'?0:3;
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c,weapon:skills[job][0],id:skills[job][1]});await stable();
  const spec=await read(job=>{
   const j=p.story.journal,keys=LeafJobChapters.paths[job],key=keys.at(-1);
   if(LeafWayboard.spot())throw Error('Offered before the chapter report');
   p.level=29;p.xp=xpToNextLevel(29)-1;p.hp=maxHP();p.mp=maxMP();
   j.pilgrimage[key]={step:13,count:0,seen:[]};delete p.story.monsterBook;
   const missing=LeafJobChapters.log().filter(q=>q.id.startsWith('survey:')&&q.id.endsWith(':3')&&q.objectives[0].count===1);
   loadMap(Story.ids[key]);save();
   return {key,oldGuardian:missing.length,count:keys.length,total:LeafWayboard.estimate(),rate:[26,27,28,29].map(n=>Math.round(.2*xpToNextLevel(n)))};
  },job);
  assert.equal(spec.oldGuardian,spec.count);await stable();await reload();await at();
  const first=await state();
  assert.equal(first.mark,'sideOffer');assert(first.map.some(n=>n.includes('[수락] 교관의 작전판')));
  if(job!=='warrior')assert(first.map.some(n=>/토리|해솔|아루/.test(n)));
  assert(await read(()=>LeafRoads.miniMarkers().some(r=>r.name==='교관의 작전판')));
  if(job==='mage'){
   await page.mouse.move(12,100);await wait(760);await shot('town');
   assert.deepEqual(await read(()=>LeafRoads.guidance()),[]);
  }
  await press('KeyQ');const offer=page.locator('#jrwin .jroffer[data-offer^="wayboard:"]:visible').first();
  await offer.waitFor({timeout:4000});await offer.click();
  await page.waitForFunction(()=>document.querySelector('#jrwin button.current')?.dataset.id?.startsWith('wayboard:'));
  await press('Escape');await stable();await wait(190);
  assert.equal((await state()).xp,first.xp);
  let total=0,moves=0;
  for(let i=0;i<n;i++){
   await at();await talk();
   const keys=await read(i=>{
    const scene=LeafWayboard.sceneFor(p.job,i),s=scene.initial(),out=[];
    for(let n=0;n<80;n++){
     const cmd=scene.advice(s);out.push({up:'ArrowUp',down:'ArrowDown',right:'ArrowRight',left:'ArrowLeft',use:'Space'}[cmd]);
     if(scene.act(s,cmd).won)return out;
    }
    throw Error('No solution');
   },i);
   if(!i){
    await press('KeyH');await wait(260);
    if(['mage','archer'].includes(job))await shot(job);
    await press(keys[0]);await press('Backspace');
    await press(keys[0]);await press('Escape');await stable();await wait(150);
    const checkpoint=(await state()).book[0].state;assert(checkpoint);await reload();await at();
    assert.deepEqual((await state()).book[0].state,checkpoint);await talk();keys.shift();
   }
   for(const k of keys){await press(k);moves++}
   await page.locator('#ll-episode[data-won="true"]').waitFor({timeout:2500});
   await press();await stable();await wait(230);
   const ready=await state();
   assert.equal(ready.ready,1);assert.equal(ready.xp,first.xp+total);
   assert(ready.map.includes('[보고] 교관의 작전판'));
   if(!i){await reload();await at();assert.equal((await state()).ready,1)}
   await talk(true);await wait(250);total+=spec.rate[4-n+i];
   const paid=await state();assert.equal(paid.paid,i+1);assert.equal(paid.xp,first.xp+total);
   assert(paid.l>=30);
   if(!i){
    const target=await read(()=>({q:LeafJobChapters.active().current(),arrow:LeafRoads.guidance(),x:MAPS[p.map].width/2}));
    assert(target.q.promotion&&!target.q.training);
    assert.equal(target.arrow[2],target.x);assert.equal(target.arrow[1],'2차 전직 선택');
   }
  }
  await reload();await at();await press();await wait(280);
  const end=await state();
  assert.equal(end.xp,first.xp+spec.total);assert.equal(end.paid,n);assert(!end.map.some(n=>n.includes('작전판')));
  assert.deepEqual(errors,[]);
  console.log('WAYBOARD',job,JSON.stringify({n,moves,xp:total,level:end.l,oldGuardian:spec.oldGuardian,paid:end.paid,receipt:true,resume:true}));
 }catch(e){
  console.log('BOARDFAIL',job,JSON.stringify(await state().catch(()=>null)).slice(0,1450),JSON.stringify(errors).slice(0,900));await shot('bad'+job);throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  for(const jobs of [['mage','archer'],['warrior','fighter']]){
   const done=await Promise.allSettled(jobs.map(job=>test(browser,job)));
   for(let d of done)if(d.status==='rejected'){console.error(d.reason);process.exitCode=1}
   if(process.exitCode)break;
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
