'use strict';
// GAME=/assembled/dist CHROME=/path/to/chromium PATROL_OUT=/proof node checks/continuity/high-shard-play.cjs
// Stage a disposable Lv.31 slot once. Both visits then start on the title
// screen. The game owns crafting, persistence and the receipt after reload.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {prep,plans}=require('./journal-play.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');

function snapshot(){
 const m=p.story.materials||{},life=p.story.life||{},g=life.guild||{};
 return {job:p.job,second:p.secondJob,level:p.level,slot:activeCharacterSlot,map:MAPS[p.map].storyId,
  xp:p.xp,coins:p.coins,wood:m.gather_wood||0,ore:m.gather_4_ore||0,crystal:m.gather_4_crystal||0,
  reserve:m.gather_5_crystal||0,basic:p.gear.forgeShards||0,high:p.gear.forgeHighShards||0,
  lifeXP:life.xp||0,crafted:life.made?.forgeHigh||0,wear:g.wear?.mine,bonus:g.crystals,
  inventory:p.gear.inventory.map(row=>row.uid)};
}
async function check(browser,url,out){
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const file=name=>path.join(out,'high-shard-'+name),errors=[],history=[];
 page.setDefaultTimeout(18000);
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
  !StoryEvents.active()&&!StoryDialogue.active()&&MAPS[p.map]?.storyId==='finale_0_0');
 const read=async tag=>{const state=await page.evaluate(snapshot);history.push({tag,state});return state};
 const resume=async tag=>{
  await page.reload({waitUntil:'domcontentloaded'});
  for(const selector of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(selector);
  await ready();await page.locator('#titleScreen').waitFor({state:'hidden'});
  return read(tag);
 };
 const tab=page.locator('.lc-library-tab[data-mode="craft"]:visible');
 const region=page.locator('.life-head select:visible');
 const row=page.locator('.life-list .life-card').filter({hasText:'고급 강화석 × 1'});
 const make=row.getByRole('button',{name:'제작',exact:true});
 const open=async()=>{
  await page.keyboard.press('KeyP',{delay:45});
  if(!await tab.isVisible()&&await page.locator('#openCodex').isVisible()){
   await page.waitForTimeout(350);
   if(!await tab.isVisible())await page.click('#openCodex');
  }
  await tab.click();await region.waitFor();
  assert.equal(await region.inputValue(),'4');
  await row.waitFor();
 };
 const proof=async tag=>{
  await row.scrollIntoViewIfNeeded();await page.mouse.move(8,8);
  await page.screenshot({path:file(tag+'.jpg'),quality:92});
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const job='mage',[second,weapon,skills]=plans[job];
  await page.evaluate(prep,{c:0,field:0,level:31,job,second,weapon,skills});await ready();
  await page.evaluate(()=>{
   p.story.materials={gather_4_ore:1,gather_4_crystal:2,gather_wood:1,gather_5_crystal:4};
   p.story.life={version:1,xp:7,made:{forge:1},guild:{introduced:true,tools:{mine:2},
    wear:{mine:9},crystals:2,jobs:{mine:{paid:true}}}};
   p.gear.forgeShards=17;p.gear.forgeHighShards=2;
   if(!save())throw Error('Could not stage the test slot');
  });
  const before=await resume('before');
  assert.equal(before.slot,0);assert.equal(before.level,31);assert.equal(before.second,second);
  assert.deepEqual([before.ore,before.crystal,before.wood,before.reserve,before.lifeXP,before.crafted],[1,2,1,4,7,0]);
  assert.equal(before.high,2);assert.equal(before.basic,17);assert.equal(before.bonus,2);assert.equal(before.wear,9);
  await open();
  await region.selectOption('3');await page.locator('.life-card:visible').first().waitFor();
  assert.equal(await row.count(),0,'The Lv.25 recipe list must not offer high stones');
  await region.selectOption('4');await make.waitFor();
  for(const t of ['바람 수정 2/2','녹휘석 1/1','마른 가지 1/1','+9 강화부터 사용','보유 2개'])assert((await row.textContent()).includes(t),t);
  assert(await make.isEnabled());await proof('before');
  await make.click();
  await page.locator('.life-notice[data-result]').filter({hasText:'고급 강화석 제작 완료'}).waitFor();
  const expected={...before,ore:0,crystal:0,wood:0,high:3,lifeXP:9,crafted:1};
  assert.deepEqual(await read('crafted'),expected);
  assert(await make.isDisabled());await proof('crafted');
  assert.deepEqual(await resume('rejoined'),expected);
  await page.setViewportSize({width:960,height:540});
  await open();assert(await make.isDisabled());assert((await row.textContent()).includes('보유 3개'));
  await proof('rejoined');assert.deepEqual(await read('reviewed'),expected);
  assert.deepEqual(errors,[]);console.log('HIGH SHARD PASS',out);
 }catch(err){
  await page.screenshot({path:file('failure.jpg'),quality:87,timeout:4000}).catch(()=>{});
  console.error(await page.evaluate(()=>document.body.innerText.slice(-1200)).catch(()=>null),errors);
  throw err;
 }finally{
  fs.writeFileSync(file('proof.json'),JSON.stringify({history,errors},null,2));await page.close();
 }
}
async function main(){
 const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-high-shard-'));
 fs.mkdirSync(out,{recursive:true});console.log('Proof',out);
 const game=await serve(process.env.GAME);let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
  await check(browser,game.url,out);
 }finally{await browser?.close();game.close()}
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1});
