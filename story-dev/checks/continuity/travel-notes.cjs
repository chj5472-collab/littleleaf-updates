'use strict';
// Start at the first closing report, then use real portal, notebook and dialogue controls.
// Main progress, the first rubbing and the approach coordinates are fixtures.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {prep,skills}=require('./village-offers.cjs');
const out=process.env.OUTPUT;
if(!out||!process.env.GAME)throw Error('Set GAME and OUTPUT');
fs.mkdirSync(out,{recursive:true});
async function visit(browser,url,job){
 const page=await browser.newPage({viewport:job==='archer'?{width:960,height:540}:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(18000);
 const read=(f,a)=>page.evaluate(f,a);
 const key=(name='Space')=>page.keyboard.press(name,{delay:40});
 const stable=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&p.hp>0);
 const snap=()=>read(()=>{
  const v=LeafQuestLog.snapshot(),j=p.story.journal;
  let earned=p.xp;for(let l=10;l<p.level;l++)earned+=xpToNextLevel(l);
  return {map:MAPS[p.map].storyId,earned,mark:LeafJobChapters.archive()?.mark,books:Object.keys(j.surveys||{}),
   paid:Object.fromEntries(Object.entries(j.surveys||{}).map(([k,s])=>[k,Object.keys(s.paid||{})])),
   pins:j.pins,step:LeafJobChapters.active().current().id,
   ready:v.quests.filter(q=>q.id.startsWith('survey:')&&q.status==='ready').map(q=>q.id),hud:document.querySelector('#jrhud').innerText};
 });
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});
  for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(sel);
  await stable();await page.waitForTimeout(270);
 };
 const go=async place=>{
  await read(place=>{
   const x=place==='desk'?LeafJobChapters.archive().x:LeafRoads.gates().find(g=>MAPS[g.to].storyId===place).x;
   TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,dir:1,vx:0,vy:0,onGround:true});cam=cameraForPlayer();
  },place);
  await page.waitForTimeout(160);
 };
 const speak=async()=>{
  await go('desk');await key();
  await page.waitForFunction(()=>StoryDialogue.active()||StoryEvents.active());
  for(let i=0;i<45;i++){
   if(await read(()=>!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()))break;
   if(await read(()=>StoryDialogue.active()))await key();
   await page.waitForTimeout(136);
  }
  await stable();await page.waitForTimeout(200);
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,weapon:skills[job][0],id:skills[job][1],c:0});await stable();
  const spec=await read(()=>{
   const [a,b]=LeafJobChapters.paths[p.job],j=p.story.journal;
   Object.assign(j.pilgrimage[a],{step:13,count:0,seen:[]});j.rubbings={[a]:true};
   p.level=14;p.xp=0;p.hp=maxHP();p.mp=maxMP();
   const ready=LeafJobChapters.archive().rows.filter(r=>r.objectives[0].total===r.objectives[0].count);
   hud();save();return {a,b,amount:ready.reduce((n,r)=>n+r.reward.xp,0)};
  });
  await reload();assert.equal((await snap()).map,spec.a);
  await go(spec.b);await key(await read(()=>bindings.dropThrough||'ArrowDown'));
  await page.waitForFunction(b=>MAPS[p.map].storyId===b&&!window.leafLoading,spec.b);await stable();
  const old='survey:'+spec.a+':';
  const offer=page.locator('#jrhud [data-offer^="'+old+'"]').first();
  await offer.waitFor();const before=await snap();assert.equal(before.mark,'sideOffer');assert.equal(before.books.length,0);
  assert(before.hud.includes('2건')&&before.hud.replaceAll(',','').includes('+'+spec.amount+' EXP'),before.hud);
  await offer.click();
  const panel=page.locator('#jrwin .jrnotes:visible');await panel.waitFor();
  const labels=await panel.innerText();assert(labels.includes('기록 있음')&&labels.includes('푸른 탁본'),labels);
  assert.equal(await panel.locator('button').count(),6);
  assert(await panel.evaluate(el=>[el,...el.querySelectorAll('button')].every(el=>el.scrollWidth<=el.clientWidth+1)));
  const other=panel.locator('button[data-offer="'+old+'3"]');
  await other.scrollIntoViewIfNeeded();await page.waitForTimeout(140);
  assert(await page.locator('#jrwin .rewards img').first().evaluate(el=>el.naturalWidth>0));
  await page.screenshot({path:path.join(out,job+'-notebook.jpg'),type:'jpeg',quality:88});
  await other.click();
  await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,old+'3');
  await key('Escape');await stable();
  assert.deepEqual((await snap()).pins,before.pins);assert.equal((await snap()).earned,before.earned);
  await speak();const accepted=await snap();
  assert.equal(accepted.mark,'report');assert.equal(accepted.earned,before.earned);
  assert.deepEqual(accepted.ready,[old+'2',old+'3']);await reload();assert.deepEqual((await snap()).ready,accepted.ready);
  await speak();const paid=await snap();assert.equal(paid.earned,before.earned+spec.amount);
  assert.deepEqual(paid.paid[spec.a],['2','3']);assert.deepEqual(paid.paid[spec.b],[]);
  assert.equal(before.step,paid.step);assert.deepEqual(before.pins,paid.pins);
  await reload();const saved=await snap();assert.equal(saved.map,spec.b);assert.deepEqual(saved.paid,paid.paid);
  await go('desk');await key();await page.waitForTimeout(300);
  assert.equal((await snap()).earned,paid.earned);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({job,...spec,labels,earned:paid.earned-before.earned,receipts:saved.paid,main:saved.step}));
 }catch(e){console.error(job,await snap().catch(String),errors);throw e}
 finally{await page.close()}
}
(async()=>{
 const server=await require('./serve-game.cjs')(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const job of process.argv.length>2?process.argv.slice(2):['mage','archer','fighter'])await visit(browser,server.url,job)}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
