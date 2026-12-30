'use strict';
// Keyboard, mouse and a held pointer on real floating panels in a clean slot.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.OUTPUT||'bag-inputs';fs.mkdirSync(out,{recursive:true});
function seed(id){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='여름';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second('shadowArcher',60))throw Error('setup');
}
function gear(){
 const m=LeafEquipment.create({player:p,slot:0}),knife=m.receive('iron_dagger');
 if(!knife.uid)throw Error('missing gear');
 if(!p.job)m.equip(knife.uid);
 StoryLedger.session(p,0);if(!save())throw Error('save');
}
async function check(browser,url,id){
 const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(7000);
 const press=k=>page.keyboard.press(k,{delay:45}),wait=n=>page.waitForTimeout(n);
 const shot=n=>page.screenshot({path:path.join(out,id+'-'+n+'.jpg'),quality:68});
 const tip=page.locator('.ll-gear-tip[data-pinned="true"]'),menu=page.locator('.lb-edit:popover-open');
 const cell=page.locator('#inventoryDetails .ll-bag .ll-cell[data-selected]').first();
 const now=()=>page.evaluate(()=>JSON.stringify([p.coins,p.gear.equipped,p.gear.firstEquipped,p.gear.inventory.map(r=>r.uid)]));
 const pen={pointerType:'pen',pointerId:42,button:0,isPrimary:true,clientX:240,clientY:250};
 const hold=async c=>{
  await c.scrollIntoViewIfNeeded();await c.dispatchEvent('pointerdown',pen);
  await wait(555);await c.dispatchEvent('pointerup',pen);await tip.waitFor();
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,id);
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
  if(id==='adventurer'){
   assert(await page.evaluate(()=>LeafCareerLab.level(20)));
   await page.waitForFunction(()=>!window.leafLoading&&!Story.paused&&!menuOpen);
   assert(await page.evaluate(()=>LeafCareerLab.level(9)));
   await page.waitForFunction(()=>!window.leafLoading&&!Story.paused&&!menuOpen&&!p.job);
  }
  await page.evaluate(gear);
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
  await page.locator('#titleScreen').waitFor({state:'hidden'});await wait(250);
  await press('KeyI');await cell.waitFor();await wait(190);
  const state=await now();
  await cell.focus();await press('Shift+F10');await menu.waitFor();
  assert(await menu.locator('.lb-star').evaluate(n=>n===document.activeElement));
  await shot('keyboard');await press('Escape');await menu.waitFor({state:'hidden'});
  await cell.waitFor();await hold(cell);await shot('pin');
  await tip.getByRole('button',{name:'장비 관리'}).click();await menu.waitFor();
  await menu.locator('.lb-star').click();await menu.waitFor({state:'hidden'});
  // A stored adventurer weapon may be unavailable for equipping. Its
  // context menu still supports favourite and protection edits.
  const rect=await cell.boundingBox();assert(rect);
  await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2,{button:'right'});await menu.waitFor();
  assert.equal(await menu.locator('.lb-star').getAttribute('aria-pressed'),'true');
  await menu.locator('.lb-star').click();await menu.waitFor({state:'hidden'});
  assert.equal(await now(),state);
  await cell.dispatchEvent('pointerdown',pen);await press('KeyI');await wait(580);
  assert.equal(await tip.count(),0);assert(!await cell.isVisible());
  if(id==='adventurer'){
   await press('KeyO');const worn=page.locator('#characterDetails [data-item-info]').first();
   await worn.waitFor();await hold(worn);await shot('worn');await press('Escape');assert.equal(await now(),state);
  }
  assert.deepEqual(errors,[]);console.log('BAG_PASS',id,'F10 held-pen menu toggle right-click close');
 }catch(e){
  console.error('BAG_FAIL',id,e,errors,await page.evaluate(()=>[menuOpen,inventoryTab,p.job,document.querySelectorAll('[data-item-info]').length,document.querySelectorAll('[data-selected]').length]).catch(String));
  await shot('failure');throw e;
 }finally{await page.close()}
}
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu']});
 try{for(const id of ['adventurer','shadowArcher'])try{await check(b,s.url,id)}catch{process.exitCode=1}}
 finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
