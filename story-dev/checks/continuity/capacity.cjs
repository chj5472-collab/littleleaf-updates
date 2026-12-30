'use strict';
// Run beside first-fit.cjs. Seed a private save and use the level lab once
// after inspecting the Lv.30 counter. All sales, pinning and crafts use UI.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const output=path.resolve(process.env.OUTPUT||'capacity-test');
fs.mkdirSync(output,{recursive:true});
async function run(browser,url){
 const t=await browser.newPage({viewport:{width:1152,height:648}}),errors=[],history=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(18000);
 const wait=n=>t.waitForTimeout(n),key=async k=>{await t.keyboard.press(k,{delay:45});await wait(190)};
 const shot=async tag=>{await t.mouse.move(14,14);await wait(160);await t.screenshot({path:path.join(output,'scholar-capacity-'+tag+'.jpg'),quality:88})};
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());
 const resume=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});
  for(const selector of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(selector);
  await idle();await t.locator('#titleScreen').waitFor({state:'hidden'});
 };
 const read=async tag=>{
  const r=await t.evaluate(()=>{
   const pin=LeafLife.blueprint(p),pick=LeafLife.smithPlan(p,4)?.pick,bag=p.gear.inventory;
   return {map:MAPS[p.map].storyId,job:p.secondJob,level:p.level,used:LeafEquipment.bagUsage(p).used,
    pending:bag.filter(r=>r.pending).length,materials:p.story.materials,pin:pin?.recipe?.key,pick:pick?.key,
    made:p.story.life?.made,potions:p.story.consumables?.counts?.hp_potion||0,coins:p.coins,
    weapons:bag.filter(r=>LeafFirstJob.get(r.itemId)?.slot==='weapon').map(r=>[r.itemId,r.uid])};
  });
  history.push({tag,...r});console.log('CAPACITY',tag,JSON.stringify(r));return r;
 };
 const shop=t.locator('dialog.ll-shop[open]'),smith=shop.locator('.lfw-craft'),chip=t.locator('#jrhud .jrblueprint');
 const cards=t.locator('.life-list .life-card'),pinned=t.locator('.life-list .life-pinned');
 const button=(row,name)=>row.getByRole('button',{name,exact:true});
 async function counter(){
  await idle();
  const d=await t.evaluate(()=>419-p.x);
  if(Math.abs(d)>15){
   const k=d>0?'ArrowRight':'ArrowLeft';await t.keyboard.down(k);
   try{await t.waitForFunction(d=>d*(p.x-419)>=0,d)}finally{await t.keyboard.up(k)}
  }
  await wait(220);await key('Space');
  for(let i=0;i<6&&await t.evaluate(()=>StoryDialogue.active());i++)await key('Space');
  await smith.waitFor({state:'visible'});
 }
 const close=async()=>{await key('Escape');await idle()};
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,'scholar');await idle();
  const staged=await t.evaluate(()=>{
   if(!LeafCareerLab.level(30))throw Error('stage level');
   const f=p.story.journal.finale;f.chapter=0;f.books.length=1;
   Object.assign(f.books[0],{step:1,boss:0,first:0,last:0,clues:[]});
   loadMap(Story.ids.finale_0_0);p.hp=maxHP();p.mp=maxMP();
   const model=StoryLedger.session(p,0).model,id='mage_basic_15_pants',offer=LeafFirstJob.offer(id);
   if(!offer||p.gear.inventory.length)throw Error('expected a clean character and sellable equipment');
   for(let n=0;n<model.capacity+2;n++)if(!model.receive(id,true))throw Error('seed item '+n);
   const heal=LeafLife.recipes(p,4).find(r=>r.key==='heal'),herb=heal.cost[0][0];
   p.story.materials={gather_4_ore:1,gather_4_crystal:1,gather_wood:1,[herb]:1};
   if(!save())throw Error('save setup');
   return {name:offer.item.name,amount:heal.amount,herb};
  });
  await idle();await resume();
  const start=await read('lv30');assert.deepEqual([start.map,start.job,start.level,start.used,start.pending],['finale_0_0','scholar',30,50,2]);
  await counter();assert.equal(await smith.innerText(),'장비 제작 · Lv.31');assert(await smith.isDisabled());
  await shot('30');await close();
  await t.evaluate(()=>{if(!LeafCareerLab.level(31)||!save())throw Error('level 31')});await idle();
  const at31=await read('lv31');assert.equal(at31.level,31);assert(at31.pick.endsWith('_broom'));
  await counter();assert(await smith.isEnabled());assert.equal(await smith.innerText(),'장비 제작');await smith.click();
  const pick=t.locator('.life-suggestion');await pick.waitFor({state:'visible'});
  const blocked=button(cards,'가방 가득');assert.equal(await blocked.count(),7);
  assert(await blocked.evaluateAll(list=>list.every(b=>b.disabled&&b.title.includes('대기 2개'))));
  assert.match(await t.locator('.life-notice').innerText(),/직업 장비 3개 정리 · 대기 2개/);
  await shot('full');await button(pick,'재료 추적').click();await pinned.waitFor({state:'visible'});
  const tracked=await read('track');assert.equal(tracked.pin,at31.pick);assert.deepEqual(tracked.materials,start.materials);
  assert(await button(pinned,'가방 가득').isDisabled());
  const potion=button(cards.filter({hasText:'체력 물약 ×'}),'제작');
  await potion.click();await t.waitForFunction(n=>p.story.consumables.counts.hp_potion===n,start.potions+staged.amount);
  const heal=await read('heal');assert.equal(heal.materials[staged.herb]||0,0);assert.equal(heal.pin,at31.pick);
  for(const k of ['gather_4_ore','gather_4_crystal','gather_wood'])assert.equal(heal.materials[k],1);
  await close();await resume();await chip.waitFor({state:'visible'});
  assert.equal(await chip.getAttribute('data-ready'),'false');assert.match(await chip.innerText(),/직업 장비 3개 정리 · 대기 2개/);
  await shot('blocked-pin');await counter();assert.match(await smith.getAttribute('title'),/추적 중/);
  await button(shop,'판매').first().click();
  const sellable=shop.locator('.lm-grid .ll-cell[aria-label^="'+staged.name+'"]').first();
  for(let i=1;i<=3;i++){
   await sellable.dblclick({delay:45});await shop.locator('.lm-staged').waitFor({state:'visible'});
   await shop.locator('.lm-checkout').click();await shop.locator('.lm-staged').waitFor({state:'detached'});
   const sold=await read('sale-'+i);
   assert.equal(sold.pending,Math.max(0,2-i));assert.equal(sold.used,i===3?49:50);
   assert.equal(sold.pin,at31.pick);assert.deepEqual(sold.materials,heal.materials);assert(sold.coins>heal.coins);
  }
  await close();await t.waitForFunction(()=>document.querySelector('#jrhud .jrblueprint')?.dataset.ready==='true');
  await shot('ready');await chip.click();await pinned.waitFor({state:'visible'});
  await button(pinned,'제작').click();await t.waitForFunction(key=>p.story.life?.made?.[key]===1,at31.pick);
  const made=await read('made');assert.equal(made.used,50);assert.equal(made.pending,0);
  assert.equal(made.weapons.length,1);assert.equal('gear/'+made.weapons[0][0],at31.pick);
  assert(!made.pin&&!made.pick);assert(!Object.values(made.materials).some(Boolean));
  await shot('crafted');await close();await resume();
  const end=await read('reloaded');assert.deepEqual(end.weapons,made.weapons);assert.equal(end.made[at31.pick],1);
  assert(!end.pin&&!end.pick);assert.equal(end.potions,heal.potions);assert.equal(end.used,50);assert(!end.pending);
  assert(!Object.values(end.materials).some(Boolean));assert.deepEqual(errors,[]);
  console.log('CAPACITY_PASS',JSON.stringify(end));
 }catch(e){await shot('fault').catch(()=>{});console.error('CAPACITY_FAIL',e.stack,errors);process.exitCode=1}
 finally{fs.writeFileSync(path.join(output,'scholar-capacity.json'),JSON.stringify({history,errors},null,2));await t.close()}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{await run(b,game.url)}finally{game.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
