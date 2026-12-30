'use strict';
// Start each run from its own first-job save. Use the F8 modal to advance.
// Stage the walking distance to the merchants, but leave the actual shop,
// HUD, quest journal and game save code intact.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {prep,skills}=require('./village-offers.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'arrival';fs.mkdirSync(out,{recursive:true});
const paths={
 warrior:['darkKnight','bladeDancer','paladin'],
 mage:['elementalMaster','druid','scholar','yokai'],
 archer:['shadowArcher','heavyArcher','mechanic'],
 fighter:['qigong','wildcard','breaker']
};
function place(x){
 TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});
 cam=cameraForPlayer();hud();
}
function state(){
 return {job:p.job,id:p.secondJob,lv:p.level,slot:activeCharacterSlot,map:MAPS[p.map].storyId,coins:p.coins,
  qty:LeafConsumables.snapshot().counts.small_hp_potion||0,step:p.story.journal?.finale?.books?.[0]?.step,
  hint:LeafFinale.guidance()?.slice(0,3)};
}
async function run(browser,url,[job,id,index]){
 const width=index%2?960:1280;
 const page=await browser.newPage({viewport:{width,height:width*9/16}}),errors=[];
 page.setDefaultTimeout(16000);page.on('pageerror',e=>errors.push(e.message));let cancel=false;page.on('dialog',d=>cancel?d.dismiss():d.accept());
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n),press=(k='Space')=>page.keyboard.press(k,{delay:42});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});
  for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(sel);
  await idle();await wait(310);
 };
 const shop=page.locator('dialog.ll-shop[open]'),hud=page.locator('[data-id="lastleaf:0"]:visible').first();
 const shot=name=>page.screenshot({path:path.join(out,id+'-'+name+'.jpg'),quality:74});
 async function verify(where){
  await idle();await hud.waitFor();await wait(200);
  const v=await read(state),text=await hud.innerText();
  assert.equal(v.id,id);assert.equal(v.job,job);assert.equal(v.lv,30);assert.equal(v.slot,0);
  assert.equal(v.map,'finale_0_0');assert.equal(v.step,0);
  assert(text.includes('린'),where+' '+text);
  assert.equal(v.hint[2],650);assert(v.hint[1].includes('린'),JSON.stringify(v));
  return v;
 }
 try{
  const [weapon,first]=skills[job];await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,weapon,id:first,c:0});await idle();await reload();
  const origin=await read(state);
  await press('F8');await page.locator('#lab-box[open]').waitFor();
  const list=await page.locator('#lab-career option').evaluateAll(os=>os.map(v=>v.value).filter(Boolean));
  assert.deepEqual([...new Set(list)].sort(),Object.values(paths).flat().sort());
  await page.selectOption('#lab-career',id);await page.fill('#lab-level','30');await page.click('#lab-promote');
  const initial=await verify('after promotion');
  const receipts=[];
  for(const x of [400,1530]){
   await read(place,x);await wait(230);await press();await wait(210);
   for(let i=0;i<10&&await read(()=>StoryDialogue.active());i++){await press();await wait(140)}
   await shop.waitFor();await shop.locator('.lm-market').waitFor();
   assert.deepEqual(await shop.locator('.lm-tab').allInnerTexts(),['구매','판매','재구매']);
   assert.deepEqual(await shop.locator('.lm-inventory>.ll-controls button').allInnerTexts(),['장비','소비','기타']);
   const before=await read(state);
   await shop.locator('.lm-buy').first().click();
   await shop.getByRole('button',{name:'5개',exact:true}).first().click();
   await shop.locator('.lm-confirm').click();
   await press('Escape');await shop.waitFor({state:'hidden'});
   const paid=await verify('after '+x);
   assert.equal(paid.coins,before.coins-25);assert.equal(paid.qty,before.qty+5);
   receipts.push([x,paid.hint[0]]);
  }
  await reload();const end=await verify('reload');
  assert.equal(end.coins,initial.coins-50);assert.equal(end.qty,initial.qty+10);
  await press('KeyQ');const info=page.locator('.speech:visible').first();await info.waitFor();
  const text=await info.innerText(),journal=await page.locator('.jrhero:visible').first().innerText();
  assert((text+journal).includes('린'),text+' / '+journal);
  assert.equal(await info.evaluate(d=>d.scrollWidth>d.clientWidth+2),false);
  await press('Escape');await idle();await read(place,650);await wait(220);
  const near=await verify('at Lin');assert.equal(near.hint[0],'talk');
  // Use the actual promoted slot, then restore the point after both purchases.
  const expected=({darkKnight:'abyssJudgment',druid:'druidWorldTree',heavyArcher:'siegeMarch',shadowArcher:'shadowLegion'})[id];
  const modal=async()=>{await press('F8');await page.locator('#lab-box[open]').waitFor()};
  await modal();
  assert.equal(await page.isDisabled('#lab-ultimate'),!expected);
  assert.equal(await page.getAttribute('#lab-ultimate','data-skill'),expected||'');
  if(expected){
   assert.match(await page.innerText('#lab-ultimate-note'),/50.*EXP.*0/);
   await page.click('#lab-ultimate');await idle();await reload();await hud.waitFor();
   const boosted=await read(state);
   assert.equal(boosted.lv,50);assert.equal(boosted.id,id);
   for(const k of ['map','step','slot','coins','qty'])assert.equal(boosted[k],near[k],k);
   assert.equal(await read(k=>p.jobSkills[k],expected),1);
   await modal();assert(await page.isDisabled('#lab-ultimate'));assert.match(await page.innerText('#lab-ultimate'),/완료/);
   await page.locator('#lab-ultimate-undo:visible').waitFor();
   assert.match(await page.innerText('#lab-ultimate-undo'),/궁극기 습득 전 복원 · Lv.30/);
   assert.equal(await page.innerText('#lab-undo'),'첫 변경 전 복원 · Lv.'+origin.lv);
   if(id==='druid'||id==='shadowArcher')await shot('undo');
   cancel=true;await page.click('#lab-ultimate-undo');await wait(170);cancel=false;
   assert.equal(await read(k=>p.jobSkills[k],expected),1);
   await page.click('#lab-ultimate-undo');await idle();await reload();
   const restored=await verify('restore after ultimate');
   assert.equal(restored.qty,end.qty);assert.equal(restored.coins,end.coins);
   assert.equal(await read(k=>p.jobSkills[k]||0,expected),0);
   await modal();assert(!(await page.isVisible('#lab-ultimate-undo')));
   assert(!(await page.isDisabled('#lab-ultimate')));
   await page.click('#lab-undo');await idle();await reload();
   const firstState=await read(state);
   assert.equal(firstState.lv,origin.lv);assert(!firstState.id);assert.equal(firstState.job,job);
   assert.equal(firstState.qty,origin.qty);assert.equal(firstState.coins,origin.coins);assert.equal(firstState.map,origin.map);
  }else{
   assert.match(await page.innerText('#lab-ultimate-note'),/퀘스트로 배우는 궁극기가 없어요/);
   await press('F8');await idle();
  }
  console.log('ARRIVAL_ULTIMATE',id,expected||'disabled');
  assert.deepEqual(errors,[]);
  console.log('ARRIVAL_PASS',JSON.stringify({job,id,width,receipts,coins:end.coins-initial.coins,qty:end.qty-initial.qty,near:near.hint}));
 }catch(e){
  console.error('ARRIVAL_FAIL',id,String(e).slice(0,650),JSON.stringify(await read(state).catch(()=>null)),JSON.stringify(errors).slice(0,310));
  await shot('fail').catch(()=>{});throw e;
 }finally{await page.close()}
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-accelerated-2d-canvas']});
 const queue=Object.entries(paths).flatMap(([job,ids])=>ids.map(id=>[job,id])).map((row,i)=>[...row,i]);
 const failed=[];
 try{
  await Promise.all([0,1].map(async()=>{while(queue.length&&failed.length<3){
   const row=queue.shift();try{await run(browser,host.url,row)}catch(e){failed.push(e)}
  }}));
  if(failed.length)throw failed[0];
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
