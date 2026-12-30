'use strict';
// Real purchase UI in Caldeon. The user can still buy a weapon for the
// collection even when the specialization prevents wearing it.
const {stage}=require('./loadout-play.cjs'),serve=require('./serve-game.cjs'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const server=await serve(),errors=[];
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const shot=async name=>{
  if(!process.env.PATROL_OUT)return;
  fs.mkdirSync(process.env.PATROL_OUT,{recursive:true});
  await page.screenshot({path:path.join(process.env.PATROL_OUT,'weapon-'+name+'.png')});
 };
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
 const current=()=>page.evaluate(()=>{
  const id='warrior_basic_10_dualBlades';
  const entry=a=>[a.coins,a.gear.inventory.filter(r=>r.itemId===id).length,a.gear.collection.includes(id),a.equipment.weapon];
  return {live:entry(p),saved:entry(JSON.parse(localStorage.getItem(characterSlotKey(0))).p),usable:LeafFirstJob.usable(p,LeafFirstJob.get(id,p))};
 });
 try{
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.evaluate(stage,{job:'warrior',second:'darkKnight'});
  await page.evaluate(()=>{
   p.coins=10000;p.map=Story.ids.caldeonCity;p.story.place=MAPS[p.map].storyId;p.x=3900;p.y=GROUND;
   if(!save())throw Error('fixture save failed');
  });
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&p.hp>0);
  await page.evaluate(()=>{if(p.map!==Story.ids.caldeonCity)throw Error('city not saved');p.x=3900;p.y=GROUND});
  const shop=page.locator('dialog.ll-shop[open]'),row=shop.locator('button.lm-buy'),confirm=page.locator('.lm-quantity[open]');
  for(let n=0;n<8&&!await shop.isVisible();n++){await page.keyboard.press('Space',{delay:45});await page.waitForTimeout(300)}
  await shop.waitFor();await row.first().waitFor();
  assert.equal(await row.count(),15);
  assert.equal(await row.locator('.lm-kit-warning').count(),10);
  const allowed=row.filter({hasText:'민병대의 철 대검'}),other=row.filter({hasText:'민병대의 쌍검'});
  const before=await current();assert.deepEqual(before.live,[10000,0,false,'greatsword']);assert.deepEqual(before.live,before.saved);
  assert.equal(await allowed.locator('.lm-kit-warning').count(),0);
  await allowed.click();await confirm.waitFor();
  assert.match(await confirm.innerText(),/착용 가능/);await confirm.getByText('취소').click();
  await other.hover();await page.waitForTimeout(220);await shot('stock');
  assert.match(await other.innerText(),/착용 불가/);
  await other.click();await confirm.waitFor();
  assert.match(await confirm.innerText(),/블레이드 댄서.*착용 불가/);assert.match(await confirm.innerText(),/수집용/);
  await shot('confirm');
  await confirm.getByText('취소').click();assert.deepEqual(await current(),before);
  await other.click();await confirm.locator('.lm-confirm').click();
  const after=await current();
  assert.deepEqual(after.live,[8500,1,true,'greatsword']);assert.deepEqual(after.live,after.saved);assert.equal(after.usable,false);
  assert.deepEqual(errors,[]);console.log('SPECIALIST_MARKET_OK',after);
 }catch(e){
  console.error(errors,await page.evaluate(()=>[p.map,p.x,p.y,menuOpen,$('toast')?.textContent]).catch(String));
  await shot('failure').catch(()=>{});throw e;
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
