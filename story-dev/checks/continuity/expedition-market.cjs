'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {prep,plans}=require(__dirname+'/journal-play.cjs');
const out=process.env.OUTPUT;
if(out)require('node:fs').mkdirSync(out,{recursive:true});
const serve=require(__dirname+'/serve-game.cjs');
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox']});
 const t=await browser.newPage({viewport:{width:1280,height:720}}),err=[];
 t.on('pageerror',e=>{console.log('JS_ERROR',e.stack);err.push(e.message)});
 t.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))err.push(r.status()+' '+r.url())});
 t.setDefaultTimeout(14500);
 const read=(fn,v)=>t.evaluate(fn,v),press=(code='Space')=>t.keyboard.press(code,{delay:45}),wait=n=>t.waitForTimeout(n);
 const stable=()=>t.waitForFunction(()=>started&&!Story.paused&&!window.leafLoading&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
 const reload=async()=>{await t.reload({waitUntil:'domcontentloaded'});for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(sel);await stable()};
 const frame=t.locator('dialog.ll-shop[open]'),shot=async n=>{if(!out)return;await t.mouse.move(20,20);await t.screenshot({path:path.join(out,n+'.jpg'),quality:74})};
 const click=label=>frame.getByRole('button',{name:label,exact:true}).first().click();
 const state=()=>read(()=>[p.coins,p.gear.inventory.map(r=>r.uid),p.story.materials.azure_cluster,LeafConsumables.snapshot().counts.small_hp_potion]);
 try{
  await t.goto(server.url,{waitUntil:'domcontentloaded'});const [second,weapon,skills]=plans.warrior;
  await read(prep,{job:'warrior',second,weapon,skills,level:60,c:5,field:0});await stable();
  const offer=await read(()=>{
   const f=LeafFirstJob,gear=f.craftPool(p,60)[0],r=StoryLedger.session(p,0).model.receive(gear.id);
   r.enhance=0; p.coins=9000;p.story.materials={azure_cluster:1};p.story.consumables.counts.small_hp_potion=1;save();
   return [r.uid,gear.name,f.offer(gear.id).sell];
  });
  console.log('Fixture',offer);await reload();await wait(280);
  for(let c=5;c>=0;c--){
   if(c===3)await t.setViewportSize({width:960,height:540});
   await read(c=>loadMap(Story.ids['finale_'+c+'_0']),c);await stable();
   for(const x of [400,1530]){
    await read(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()},x);await wait(170);
    await press();await wait(200);
    for(let n=0;n<6&&await read(()=>StoryDialogue.active());n++)await press();
    await frame.waitFor(); await frame.locator('.lm-market').waitFor();
    const tabs=await frame.locator('.lm-inventory>.ll-controls button').allInnerTexts(); assert.deepEqual(tabs,['장비','소비','기타']);
    assert.deepEqual(await frame.locator('.lm-tab').allInnerTexts(),['구매','판매','재구매']);
    assert.equal(await frame.locator('.lm-buy').count(),7);
    const before=await state();
    if(c===5&&x===400){
     await shot('forge');
     await click('판매');await frame.locator('.lm-grid .ll-cell').first().dblclick();await click('기타');
     await frame.locator('.lm-misc').first().dblclick();await click('소비');
     await frame.locator('.lm-grid button[aria-label^="작은 체력 물약"]').first().dblclick();
     assert.equal(await frame.locator('.lm-staged').count(),3);
     await shot('cart');await frame.locator('.lm-checkout').click();await click('재구매');await shot('buyback');
     assert.deepEqual(await state(),[9000+offer[2]+3+1,[],undefined,0]);
     await click('보급품');await click('상점');await click('장비 관리');await click('상점');
     assert.equal(await frame.locator('.leaf-buyback button').count(),3);
     for(let i=0;i<3;i++)await frame.locator('.leaf-buyback button').first().click();
     assert.deepEqual(await state(),[9000-Math.ceil(offer[2]/10)-2,[offer[0]],1,1]);
     await click('장비 관리'); await shot('gear');await click('상점'); await click('구매');
    }
    if(c===3||c===5)await shot(c+'-'+x);
    const old=await state(); await frame.locator('.lm-buy').first().click();
    await click('5개');await frame.locator('.lm-confirm').click();
    const after=await state();assert.equal(after[0],old[0]-25);assert.equal(after[3],old[3]+5);
    await press('Escape');await frame.waitFor({state:'hidden'});await stable();
    console.log('SHOP',c,x,before,after);
   }
  }
  const end=await state();await reload();assert.deepEqual(await state(),end);assert.deepEqual(err,[]);console.log('RELOAD_OK',end);
 }catch(e){await shot('failed');console.log(await state(),err);throw e}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
