'use strict';
// Prepare a character with two completed reports. Buy from both counters,
// use the actual equipment and inventory UI and compare with the applied HP.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'glass-seal';
require('node:fs').mkdirSync(out,{recursive:true});
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 const t=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));
 t.setDefaultTimeout(9000);
 const wait=n=>t.waitForTimeout(n);
 const key=async s=>{await t.keyboard.press(s,{delay:42});await wait(180)};
 const shot=n=>t.screenshot({path:path.join(out,n+'.jpg'),quality:80});
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
 const tooltip=async(cell,value)=>{
  await cell.hover();await wait(360);
  const detail=await t.locator('#ll-item-tooltip:visible .ll-tip-effect').innerText();
  assert.equal(detail,'HP +'+value);
 };
 const read=()=>t.evaluate(()=>({map:MAPS[p.map].storyId,x:p.x,hp:p.hp,coins:p.coins,seal:LeafFirstJob.wornKeepsake(p)?.id,n:LeafConsumables.snapshot().counts.hp_potion,menu:menuOpen}));
 const counter=async (x,value,name)=>{
  await t.evaluate(x=>{p.x=x;cam=cameraForPlayer()},x);
  await wait(220);await key('Space');
  for(let i=0;i<6&&await t.evaluate(()=>StoryDialogue.active());i++)await key('Space');
  const frame=t.locator('dialog.ll-shop[open]');await frame.waitFor();
  const slot=frame.locator('.lm-buy[aria-label^="체력 물약 ·"]');
  const before=await read();await tooltip(slot,value);await shot(name);
  await slot.click();await frame.getByRole('button',{name:'5개',exact:true}).first().click();
  await frame.locator('.lm-confirm').click();await wait(150);
  const paid=await read();assert.equal(paid.coins,before.coins-50);assert.equal(paid.n,before.n+5);
  await key('Escape');await frame.waitFor({state:'hidden'});await idle();
  console.log('POTION_BUY',name,value,JSON.stringify(paid));
 };
 try{
  await t.goto(game.url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,'druid');await idle();
  await t.evaluate(()=>{p.coins=500;const f=p.story.journal.finale;f.chapter=2;f.books=f.books.slice(0,3);
   f.books[2].step=1;loadMap(Story.ids.finale_2_0)});
  await idle();await t.evaluate(()=>{if(!save())throw Error('cannot save')});
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
  await counter(410,150,'smith');
  await key('KeyO');await t.click('.ljb-keepsake');await t.click('[data-keepsake="seal"]');await wait(180);
  assert.equal((await read()).seal,'seal');await key('Escape');await idle();
  await counter(1520,162,'vendor');
  await key('KeyI');await t.getByRole('button',{name:'소비',exact:true}).last().click();
  const cell=t.locator('[data-supply="hp_potion"]');await tooltip(cell,162);await shot('bag');
  const before=await t.evaluate(()=>{p.hp=21;hud();return p.hp});
  await cell.dblclick();await wait(180);
  const after=await read();
  assert.equal(after.hp-before,162);assert.equal(after.n,39);
  console.log('POTION_USE',JSON.stringify({before,after}));assert.deepEqual(errors,[]);
 }catch(e){await shot('issue');console.error(e.stack,JSON.stringify({errors,state:await read().catch(String)}));process.exitCode=1}
 finally{await b.close();game.close()}
})();