'use strict';
const {plans,prep}=require('./journal-play.cjs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function check(browser,c,ready){
 const job=c%2?'archer':'mage',[second,weapon,skills]=plans[job],field=ready?3:0;
 const page=await browser.newPage({viewport:{width:c%2?1024:1280,height:c%2?640:720}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills,c,level:34+5*c,field});
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
  const result=await page.evaluate(({ready,c})=>{
   const book=p.story.journal.finale.books[c];
   book.posted=false;
   if(ready)book.seals=[0,1,2];else{delete book.seals;book.step=1}
   immune=15;
   const town=LeafFinale.extras().find(r=>r.id==='lastleaf:post:'+c);
   const pins=LeafFinale.miniMarkers();
   save();hud();
   return {title:town.title,name:town.npc,id:town.id,reward:town.reward.xp,
    markers:pins.map(r=>r.name),gates:pins.filter(r=>r.kind==='portal').length};
  },{ready,c});
  assert(result.gates>=1);
  if(!ready)assert(result.markers.some(n=>n.includes(result.name)));
  else assert(result.markers.some(n=>n.includes('두 길, 한 걸음')));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
  await page.evaluate(()=>{immune=15});await page.waitForTimeout(520);
  await page.keyboard.press('KeyQ');
  const q=page.locator('.jroffer[data-offer="'+result.id+'"]:visible').first();
  await q.waitFor({timeout:4800});
  const text=await q.innerText();
  assert(text.includes(result.name)&&text.includes(ready?'보고':'부탁 받기'),text);
  assert(text.replaceAll(',','').includes(result.reward+' EXP'));
  assert(!await q.evaluate(d=>d.scrollWidth>d.clientWidth+2));
  await q.click();
  const title=page.locator('.jrhero:visible h1').first();
  assert.equal(await title.innerText(),result.title);
  const desc=await page.locator('.speech:visible').first().innerText();
  assert(desc.includes(ready?'돌아가 보고':'낮은 발판'),desc);
  if(c===5)assert(desc.includes('60레벨 전에 보고'));
  assert.deepEqual(errors,[]);
  console.log('RESIDENT',c,job,field,ready,text,result.title);
 }catch(e){
  console.log('resident diagnostic',c,ready,(await page.locator('body').innerText()).slice(-500));throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const c of [0,1,2,3,4,5])for(const ready of [false,true])await check(browser,c,ready)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
