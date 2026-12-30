'use strict';
// Test the workshop shortcut, optional navigation and collection with a
// private prepared character. No special grants after the material setup.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const output=path.resolve(process.env.OUTPUT||'craft-test');fs.mkdirSync(output,{recursive:true});
async function run(b,url,id,w){
 const t=await b.newPage({viewport:{width:w,height:w*9/16}}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(17000);
 const wait=n=>t.waitForTimeout(n),key=async k=>{await t.keyboard.press(k,{delay:40});await wait(200)};
 const shot=tag=>t.screenshot({path:path.join(output,id+'-'+tag+'.jpg'),quality:82});
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle()};
 const read=()=>t.evaluate(()=>{
  const plan=LeafLife.blueprint(p),b=LeafLife.smithPlan(p,5);
  return {x:p.x,map:MAPS[p.map].storyId,stage:b?.part,pick:b?.pick?.key,recipe:b?.recipe?.key,pin:plan?.recipe?.key,
   materials:p.story.materials,bag:p.gear.inventory.map(r=>r.itemId),power:basicPower(),kit:p.equipment.weapon,
   paid:p.story.life?.made,first:LeafLife.recipes(p,5).filter(r=>r.first).length,panel:$('questPanel').innerText.slice(0,190)};
 });
 const travel=async x=>{
  const d=await t.evaluate(x=>x-p.x,x);if(Math.abs(d)<15)return;
  const k=d>0?'ArrowRight':'ArrowLeft';await t.keyboard.down(k);
  try{await t.waitForFunction(([x,d])=>d*(p.x-x)>=0,[x,d])}finally{await t.keyboard.up(k)}
  await wait(140);
 };
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,id);await idle();
  await t.evaluate(()=>{
   if(!LeafCareerLab.level(35))throw Error('level');
   const f=p.story.journal.finale;f.chapter=1;f.books.length=2;
   Object.assign(f.books[1],{step:1,boss:0,first:0,last:0,clues:[]});
   loadMap(Story.ids.finale_1_0);p.hp=maxHP();p.mp=maxMP();
   p.story.materials={gather_5_ore:1,gather_5_crystal:1,gather_wood:1};
   if(!save())throw Error('save');
  });await idle();await rejoin();const start=await read();console.log('BEGIN',id,JSON.stringify(start));
  assert(start.pick.endsWith('_'+start.kit));assert(!start.pin);assert.equal(start.first,7);
  await travel(419);await key('Space');
  for(let i=0;i<6&&await t.evaluate(()=>StoryDialogue.active());i++)await key('Space');
  const shop=t.locator('dialog.ll-shop[open]');await shop.waitFor();
  const smith=shop.locator('.lfw-craft');await smith.waitFor();await wait(220);await shot('craft-shop');
  assert((await smith.getAttribute('title')).includes('첫 제작 추천'));
  assert.match(await shop.locator('.lb-empty').innerText(),/장비 제작/);await smith.click();
  const pick=t.locator('.life-suggestion');await pick.waitFor({state:'visible'});await wait(230);
  const btn=pick.locator('[data-track]');assert.equal(await btn.getAttribute('data-track'),start.pick);
  assert((await pick.innerText()).includes('추천 · 공격력'));assert.equal(await shop.count(),0);
  const layout=await pick.evaluate(p=>{
   const q=p.closest('.life-list'),r=p.getBoundingClientRect(),a=q.getBoundingClientRect();
   return {visible:r.top>=a.top-1&&r.bottom<=a.bottom+1,width:q.scrollWidth<=q.clientWidth+1,selected:document.querySelector('[aria-label="채집 지역 레벨"]').value};
  });
  await shot('first-fit');console.log('DESK',id,JSON.stringify(layout));assert(layout.visible&&layout.width);assert.equal(layout.selected,'5');
  await btn.click();await wait(320);assert.equal((await read()).pin,start.pick);await key('Escape');await idle();await rejoin();
  const chip=t.locator('.jrblueprint');await chip.waitFor({state:'visible'});
  assert.equal(await chip.getAttribute('data-blueprint'),start.pick);await shot('pinned');
  await chip.click();await t.locator('.life-pinned').waitFor({state:'visible'});
  await t.locator('.life-pinned').getByRole('button',{name:'제작',exact:true}).click();await wait(480);
  const made=await read();assert.equal(made.bag.length,1);
  assert.match(await t.locator('.life-list article').first().innerText(),/Lv\.35/);assert.equal('gear/'+made.bag[0],start.pick);
  assert(!made.pick&&!made.pin&&made.first===0);assert.equal(made.paid[start.pick],1);
  assert(!Object.values(made.materials).some(n=>n));await shot('made');await key('Escape');await idle();
  await key('KeyI');const name=await t.evaluate(()=>LeafFirstJob.get(p.gear.inventory[0].itemId).name);
  const cell=t.locator('.ll-bag[data-tab="장비"] .ll-cell[aria-label^="'+name+' ·"]');
  await cell.dblclick({delay:55});await t.waitForFunction(()=>LeafFirstJob.equipped(p,p.gear.inventory[0]));
  await key('Escape');await idle();await rejoin();
  const end=await read();
  assert.deepEqual(end.bag,made.bag);assert(!end.pick&&!end.pin);assert.equal(end.kit,start.kit);assert(end.power>start.power);
  assert.equal(end.paid[start.pick],1);assert(!Object.values(end.materials).some(n=>n));assert.deepEqual(errors,[]);
  console.log('CRAFT_PASS',id,JSON.stringify({powerBefore:start.power,...end,layout}));
 }catch(e){await shot('craft-fault');console.error('CRAFT_FAIL',id,e.stack,JSON.stringify({errors,current:await read().catch(String)}));process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const id of process.argv.slice(2).length?process.argv.slice(2):['scholar','qigong'])await run(b,game.url,id,id==='scholar'?960:1280)}
 finally{game.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
