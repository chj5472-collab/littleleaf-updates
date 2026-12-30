'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {prep,plans}=require('./journal-play.cjs'),serve=require('./serve-game.cjs');
async function visit(browser,url,job,cs){
 const t=await browser.newPage({viewport:{width:1152,height:648}});
 const errors=[];
 t.on('pageerror',e=>{console.log('JS_ERROR',e.stack);errors.push(e.message)});
 t.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.status()+' '+r.url())});
 t.setDefaultTimeout(25000);
 const read=(fn,v)=>t.evaluate(fn,v),press=(code='Space')=>t.keyboard.press(code,{delay:40}),wait=n=>t.waitForTimeout(n);
 const stable=()=>t.waitForFunction(()=>started&&!Story.paused&&!window.leafLoading&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
 const reload=async()=>{await t.reload({waitUntil:'domcontentloaded'});for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(sel);await stable()};
 const frame=t.locator('dialog.ll-shop[open]'),managed=frame.locator('dialog.lfw[open]'),shot=async n=>{await t.mouse.move(20,20);await t.screenshot({path:require('node:path').join(process.env.OUTPUT||'.',job)+'-'+n+'.jpg',quality:66})};
 const click=label=>frame.getByRole('button',{name:label,exact:true}).first().click();
 const open=async x=>{
  await read(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()},x);await wait(140);
  await press();await wait(220);
  for(let i=0;i<6&&await read(()=>StoryDialogue.active());i++)await press();
  await frame.waitFor();await frame.locator('.lm-market').waitFor();
 };
 const close=async()=>{await press('Escape');await frame.waitFor({state:'hidden'});await stable()};
 const state=()=>read(()=>[p.coins,p.gear.inventory.map(({uid,enhance,options})=>[uid,enhance,options]).sort(),p.gear.firstEquipped,p.gear.forgeShards]);
 const items=()=>frame.locator('.lm-grid .ll-cell').evaluateAll(c=>c.map(n=>[n.getAttribute('aria-label'),n.dataset.worn]));
 const cell=name=>frame.locator('.lm-grid .ll-cell[aria-label^="'+name+'"]').first();
 const inv=name=>t.locator('#inventoryPanel .ll-cell[aria-label^="'+name+'"]').first();
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});const [second,weapon,skills]=plans[job];
  await read(prep,{job,second,weapon,skills,level:60,c:5,field:0});await stable();
  const pieces=await read(()=>{
   const f=LeafFirstJob,pool=f.craftPool(p,60),model=StoryLedger.session(p,0).model;
   p.coins=35000;
   const pieces=['hat','weapon','boots','boots','pants'].map(part=>pool.find(i=>i.slot===part));
   pieces.push(f.get('shared_vampire_cape'),f.trophies.find(i=>i.job===p.job));
   const info=pieces.map(item=>{const r=model.receive(item.id);return {uid:r.uid,id:item.id,name:item.name,sell:f.offer(item.id)?.sell}});
   p.gear.forgeShards=100;save();return info;
  });
  const [hat,weaponItem,boots,duplicate,pants,cape,trophy]=pieces;
  await reload();await wait(180);
  await press('KeyI');await inv(hat.name).dblclick();await wait(80);await inv(weaponItem.name).dblclick();await press('KeyI');await wait(130);
  let old=await state();assert.equal(old[2].hat,hat.uid);assert.equal(old[2].weapon,weaponItem.uid);
  console.log('EQUIP',job,old[2]);
  for(const chapter of cs){
   if(cs[0]!==chapter||chapter!==5){await read(c=>loadMap(Story.ids['finale_'+c+'_0']),chapter);await stable()}
   await open(400); const initial=await items();
   console.log('ITEMS',job,chapter,initial.length,pieces.length,'missing',pieces.filter(q=>!initial.find(r=>r[0].startsWith(q.name))).map(q=>q.name));
   assert.equal(initial.length,(await state())[1].length);assert.equal(await cell(hat.name).getAttribute('data-worn'),'true');assert.equal(await cell(weaponItem.name).getAttribute('data-worn'),'true');
   await click('판매');await cell(hat.name).dblclick();assert.equal(await frame.locator('.lm-staged').count(),0);
   await cell(cape.name).dblclick();assert.equal(await frame.locator('.lm-staged').count(),0);assert.match(await frame.locator('.lm-notice').innerText(),/장비 관리/);
   const selling=cell(pants.name);
   await selling.click({button:'right'});await frame.locator('.lb-lock').click();
   assert.equal(await selling.locator('.lb-padlock').count(),1);
   await selling.dblclick();assert.equal(await frame.locator('.lm-staged').count(),0);
   assert.match(await frame.locator('.lm-notice').innerText(),/판매 잠금/);
   if(chapter===0)await shot('protected');
   await selling.click({button:'right'});await frame.locator('.lb-lock').click();
   assert.equal(await selling.locator('.lb-padlock').count(),0);
   console.log('LOCK',job,chapter);
   if(chapter===cs[0]){
    await cell(boots.name).dblclick(); assert.equal(await frame.locator('.lm-staged').count(),1);
    await click('장비 관리');await managed.locator('.lfw-list button').filter({hasText:boots.name}).first().click();
    await managed.locator('.lfw-actions button').first().click();await click('강화 확정');
    await managed.locator('.lfw-outcome').waitFor();
    await click('상점');const afterUpgrade=await state();
    console.log('CART_AFTER_UPGRADE',job,await frame.locator('.lm-staged').count(),await frame.locator('.lm-checkout').isEnabled());
    assert.equal(await frame.locator('.lm-staged').count(),0);if(await frame.locator('.lm-staged').count()){
     await frame.locator('.lm-checkout').click(); console.log('BAD_SALE',await frame.locator('.lm-notice').innerText());assert.deepEqual(await state(),afterUpgrade);
    }
    await click('장비 관리');await managed.locator('.lfw-list button').filter({hasText:hat.name}).first().click();
    await managed.locator('.lfw-actions button').nth(1).click();await managed.locator('.lo-confirm .lf-yes').click();
    await click('새 옵션 적용');await click('상점');
    assert.equal((await state())[1][0][2].length>0,true);
    await click('장비 관리');await managed.locator('.lfw-list button').filter({hasText:boots.name}).last().click();
    await managed.locator('.lfw-salvage').click();await managed.locator('.lfw-actions button').last().click();
    if(await managed.locator('.lfw-actions button').filter({hasText:'최종 분해'}).count())await managed.locator('.lfw-actions button').last().click();
    await click('상점');assert.equal((await state())[1].length,6);
   }
   await click('장비 관리');await managed.locator('.lfw-list button').filter({hasText:pants.name}).first().click();
   await managed.locator('.lfw-actions button').nth(2).click();await click('이 장비 판매 확정');
   await click('상점');await click('재구매');await frame.locator('.leaf-buyback button').first().click();assert.equal((await state())[1].length,6);
   await click('보급품');assert.equal(await managed.locator('[data-instructor]').count(),3);await click('상점');
   await close();await open(1530);await click('장비');
   const before=await state();
   await click('판매');await cell(pants.name).dblclick();await frame.locator('.lm-checkout').click();await click('재구매');await frame.locator('.leaf-buyback button').first().click();
   const after=await state();
   assert.equal(after[0],before[0]-Math.ceil(pants.sell/10));assert.deepEqual(after.slice(1),before.slice(1));
   await close();console.log('OK',job,chapter,after[0]);
  }
  // Keep the merchant open while the player equips a staged item in I.
  await open(400);await click('판매');await cell(pants.name).dblclick();
  assert.equal(await frame.locator('.lm-staged').count(),1);
  await press('KeyI');await inv(pants.name).dblclick();await wait(300);await press('KeyI');
  await frame.locator('.lm-staged').waitFor({state:'detached'});
  assert.equal(await cell(pants.name).getAttribute('data-worn'),'true');
  await close();
  const last=await state();await reload();assert.deepEqual(await state(),last);
  assert.deepEqual(errors,[]);console.log('RELOADED',job);
 }catch(e){console.log(await state(),errors);await shot('fail');throw e}
 finally{await t.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox']});
 try{for(const [job,chapters] of Object.entries({warrior:[5,0],mage:[4,1],archer:[3],fighter:[2]})){
  if(!process.argv[2]||job===process.argv[2])await visit(browser,server.url,job,chapters);
 }}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
