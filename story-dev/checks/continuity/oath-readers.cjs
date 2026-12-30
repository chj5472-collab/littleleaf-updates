'use strict';
// Isolated test profiles. A previous second-job slot predating firstOath
// should still be able to open a transcript without gaining anything.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||'oath-readers');
fs.mkdirSync(out,{recursive:true});
function read(){
 const j=p.story.journal;
 return {level:p.level,job:p.job,second:p.secondJob,weapon:p.equipment.weapon,xp:p.xp,
  coins:p.coins,slot:activeCharacterSlot,place:MAPS[p.map].storyId,history:j.pilgrimage,
  medals:p.achievements,receipt:j.firstOath??null};
}
async function inspect(b,job,width){
 const [second,weapon,skills]=plans[job],height=Math.round(width*9/16);
 const page=await b.newPage({viewport:{width,height}}),errors=[];
 const base=path.join(out,job+'-'+width+'-');
 const shot=key=>page.screenshot({path:base+key+'.jpg',quality:89});
 const click=selector=>page.locator('#leaf-medals '+selector).click();
 page.setDefaultTimeout(14000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('requestfailed',req=>{if(/\.webp$/.test(req.url()))errors.push(req.url())});
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills,level:36,c:0,field:0});
  await page.waitForFunction(()=>started&&!Story.paused&&!window.leafLoading&&!menuOpen&&!StoryEvents.active());
  await page.waitForTimeout(300);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(590);
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!Story.paused&&!window.leafLoading&&!menuOpen&&!StoryEvents.active());
  await page.waitForTimeout(390);
  await page.keyboard.press('KeyY',{delay:65});
  await page.locator('#leaf-medals[open]').waitFor();
  const state=await page.evaluate(read);assert.equal(state.receipt,null);assert.equal(state.second,second);
  const button=page.locator('#leaf-medals .lpg-oath');
  if(job==='warrior'){assert.equal(await button.count(),0);console.log('PASS unchanged',job);return}
  await button.waitFor();await shot('index');await button.click();
  for(let i=0;i<4;i++){
   await page.locator('.lpg-oath-art[data-page="'+i+'"]').waitFor();
   if(job==='mage'&&i===1)assert.match(await page.locator('.lpg-caption').innerText(),/젖은 명부/);
   const data=await page.evaluate(async i=>{
    const view=document.querySelector('.lpg-pages'),art=view.querySelector('.lpg-oath-art');
    const ref=LeafFirstOath.memory(p).pages[i],paragraphs=[...view.querySelectorAll('.lpg-lines p')].map(a=>a.textContent);
    const urls=[...art.querySelectorAll('.lpg-frame,.lpg-civic,.lpg-face')].map(node=>getComputedStyle(node).backgroundImage.match(/url\("(.*?)"\)/)?.[1]);
    for(const src of urls){const img=new Image();img.src=src;await img.decode()}
    const inside=node=>{const b=node.getBoundingClientRect();return b.width>0&&b.height>0&&b.top>=-1&&b.left>=-1&&b.bottom<=innerHeight+1&&b.right<=innerWidth+1};
    return {place:ref.place,ok:paragraphs.length===5&&paragraphs.every((p,n)=>p===ref.lines[n].line),art:urls.length,
     visible:[...view.querySelectorAll('button,select,.lpg-note,.lpg-frame,.lpg-face')].every(inside),
     vertical:view.querySelector('.lpg-lines').scrollHeight-view.querySelector('.lpg-lines').clientHeight,
     horizontal:view.scrollWidth-view.clientWidth,caption:art.querySelector('.lpg-caption').textContent===ref.caption};
   },i);
   console.log(job,width,i,JSON.stringify(data));
   assert(data.ok&&data.caption&&data.visible&&data.horizontal<3);assert.equal(data.art,i===1?3:2);
   await page.waitForTimeout(140);await shot(i);
   await click('.lpg-turn button:last-child');
  }
  await button.waitFor();await button.click();
  await page.locator('.lpg-select').selectOption({index:3});await click('.lpg-turn button:first-child');
  assert.equal(await page.locator('.lpg-select').evaluate(e=>e.selectedIndex),2);
  await click('.lpg-return');await button.waitFor();assert.deepEqual(await page.evaluate(read),state);
  await page.keyboard.press('Escape',{delay:50});await page.locator('#leaf-medals').waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(read),state);assert.deepEqual(errors,[]);
  console.log('PASS reader',job,width);
 }catch(e){await shot('error').catch(()=>{});console.log(job,errors);throw e}
 finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 try{for(const job of process.argv.length>2?process.argv.slice(2):Object.keys(plans)){
  for(const w of job==='warrior'?[960]:[1280,960])await inspect(b,job,w);
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
