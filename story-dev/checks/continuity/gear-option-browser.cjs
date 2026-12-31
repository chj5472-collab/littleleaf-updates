'use strict';
// Standalone Playwright fixture. Run in a disposable context on the local
// assembled game. Select two rare option rolls, then use actual I and O panels.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const helpers=process.env.LEAF_STORY_DEV?path.join(process.env.LEAF_STORY_DEV,'checks/continuity'):__dirname;
const {prep,skills}=require(path.join(helpers,'village-offers.cjs'));
const serve=require(path.join(helpers,'serve-game.cjs'));
function loot(){
 const original=Math.random;
 try{
  Math.random=()=>.9999;
  const pool=LeafFirstJob.expeditionPool(p,5,4);
  return ['weapon','shirt'].map(slot=>{
   const item=pool.find(x=>x.slot===slot);
   const drop=StoryLedger.groundGear(p,activeCharacterSlot,item.id,false,3);
   const row=StoryLedger.collectGear(p,activeCharacterSlot,drop);
   return {slot,title:item.name,uid:row.uid,options:row.options};
  });
 }finally{Math.random=original}
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>r.request().url().startsWith(new URL(host.url).origin+'/')?r.continue():r.abort());
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(12000);
  const press=k=>page.keyboard.press(k,{delay:40});
  const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&p.hp>0);
  await page.goto(host.url,{waitUntil:'domcontentloaded'});
  const [weapon,id]=skills.warrior;
  await page.evaluate(prep,{job:'warrior',weapon,id,c:0});await idle();
  await page.reload({waitUntil:'domcontentloaded'});
  for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(sel);
  await idle();await press('F8');await page.locator('#lab-box[open]').waitFor();
  await page.selectOption('#lab-career','darkKnight');await page.fill('#lab-level','60');await page.click('#lab-promote');
  await idle();await page.waitForFunction(()=>p.secondJob==='darkKnight'&&p.level===60);
  const drops=await page.evaluate(loot);console.log('DROP',JSON.stringify(drops));
  const check=async(selector,view)=>{
   const card=page.locator(selector);await card.waitFor();
   const lines=await card.locator('.ll-stat-row').evaluateAll(nodes=>nodes.map(n=>n.innerText.replace(/\s+/g,'')));
   const last=card.locator('.ll-stat-row').last();
   if(view.startsWith('gear-')){
    await card.hover({position:{x:80,y:35}});await page.mouse.wheel(0,580);
    await page.waitForFunction(()=>{const el=document.querySelector('.ljb-dialog[open] .ljb-dialog-msg');return el.scrollTop+el.clientHeight>=el.scrollHeight-2});
   }
   assert(await last.evaluate(n=>{const clip=n.closest('.ljb-dialog-msg,#ll-item-tooltip').getBoundingClientRect(),r=n.getBoundingClientRect();return r.top>=clip.top-1&&r.bottom<=clip.bottom+1&&r.bottom<=innerHeight}),view+' last option unreadable');
   if(process.env.OUTPUT)await page.screenshot({path:path.join(process.env.OUTPUT,view+'.png')});
   console.log(view,lines);
   return lines;
  };
  const cards=[];
  await press('KeyI');
  for(const item of drops){
   const cell=page.locator('#inventoryDetails .ll-cell[aria-label^="'+item.title+'"]');
   await cell.hover();cards.push(await check('#ll-item-tooltip:visible','bag-'+item.slot));
   await cell.dblclick();await page.waitForFunction(({slot,uid})=>p.gear.firstEquipped?.[slot]===uid,item);
  }
  const worn=await page.evaluate(()=>({defense:LeafFirstJob.stat(p,'defense'),attack:LeafFirstJob.stat(p,'attackFlat')}));
  console.log('WORN',worn);assert.deepEqual(worn,{defense:28,attack:63});
  await press('Escape');await idle();await press('KeyO');
  for(const item of drops){
   const slot=page.locator('.ljb-slot[data-slot="'+item.slot+'"]:visible');
   await slot.click();
   await page.locator('.ljb-dialog[open] .ljb-choice').filter({hasText:item.title}).click();
   cards.push(await check('.ljb-dialog[open] .ll-equipment-panel','gear-'+item.slot));
   await page.locator('.ljb-dialog[open] .ljb-dialog-head .ljb-cancel').click();
  }
  assert.deepEqual(errors,[]);
  for(const lines of cards)assert(lines.some(s=>s.includes('방어력+3')),JSON.stringify(lines));
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
