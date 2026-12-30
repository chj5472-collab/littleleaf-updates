'use strict';
// Staged Lv.30 town, one occupied preferred key, and an empty weapon on fighters.
// Use the teacher, choose a card and re-enter. Only keys, clicks and reads after setup.
const {checkpoint,promotions}=require('../../second-play.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=path.resolve(process.env.OUTPUT);
fs.mkdirSync(output,{recursive:true});
async function check(page,[job,second,level,map,weapon]){
 const press=code=>page.keyboard.press(code,{delay:45});
 const read=()=>page.evaluate(()=>{
  const ids=activeJobSkills(),skills=ids.filter(id=>advancementSkills().includes(id)&&p.jobSkills[id]>0);
  return {level:p.level,second:p.secondJob,weapon:p.equipment.weapon,first:bindings.job1,
   skills:skills.map(id=>({id,key:bindings[keyboardControl(id)],rank:p.jobSkills[id]})),
   capacity:jobControlCount,needed:ids.length};
 });
 const image=name=>page.screenshot({path:path.join(output,second+'-'+name+'.jpg'),quality:82});
 try{
  await page.waitForFunction(()=>!window.leafLoading&&!Story.paused&&!menuOpen);
  const start=await read();
  assert.equal(level,30);assert(weapon);assert.equal(start.first,'KeyE');
  assert(start.skills.length>0);assert(start.needed<=start.capacity,JSON.stringify(start));
  for(const {id,key} of start.skills){
   assert(key&&key!=='KeyE',JSON.stringify(start));
   assert(await page.evaluate(({key,id})=>controlOnKey(key)===keyboardControl(id),{key,id}));
  }
  const {id,key}=start.skills.at(-1);
  const card=page.locator('#jobcard-'+id);
  await press('KeyK');await page.locator('#tabQigong').click();await card.locator('h3').click();
  const dock=page.locator('#skillsPanel #bindingRows');
  const label=card.locator('.ls-kind');
  await dock.locator('[data-code="'+key+'"]').click({button:'right'});
  await page.waitForFunction(id=>!bindings[keyboardControl(id)],id,{timeout:3500});
  assert.match(await label.textContent(),/미지정/);
  await card.locator('h3').click();await image('empty');
  await page.locator('.ls-bind').click();
  const dest=await page.evaluate(old=>['KeyH','KeyC','KeyU','KeyJ'].find(k=>k!==old&&!Object.values(bindings).includes(k)),key);
  assert(dest);
  await page.keyboard.press('Shift+'+dest);assert.equal((await read()).skills.at(-1).key,null);
  await press(dest);await page.waitForFunction(({id,dest})=>bindings[keyboardControl(id)]===dest,{id,dest},{timeout:2500});
  assert((await label.textContent()).includes(dest.slice(3)));
  await card.locator('h3').click();await image('ready');await press('Escape');
  start.skills.at(-1).key=dest;
  assert.deepEqual(await read(),start);
  await page.reload();await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&Math.abs(p.vy)<1,null,{timeout:20000});
  assert.deepEqual(await read(),start);
  if(['wildcard','elementalMaster','scholar'].includes(second)){
   // Card Snap and the casters need living targets for their opening combo.
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>p.x>=MAPS[p.map].width-175,null,{timeout:22000})}
   finally{await page.keyboard.up('ArrowRight')}
   await press('ArrowDown');
   await page.waitForFunction(()=>!window.leafLoading&&MAPS[p.map].storyId==='finale_0_1',null,{timeout:12000});
   await page.keyboard.down('ArrowRight');
   if(second==='wildcard'){
    await page.keyboard.down('KeyX');
    try{await page.waitForFunction(()=>mobs.some(m=>m.alive&&m.cardStacks>0),null,{timeout:9000})}
    finally{await page.keyboard.up('KeyX');await page.keyboard.up('ArrowRight')}
    await image('cards');
   }else{
    try{await page.waitForFunction(()=>p.x>330,null,{timeout:5000})}
    finally{await page.keyboard.up('ArrowRight')}
   }
  }
  const casts=[];
  const order=second==='elementalMaster'?start.skills.slice().reverse():start.skills;
  for(const {id,key} of order){
   await page.waitForFunction(()=>cool<=0&&(!action||action.kind==='siegeMode'),null,{timeout:6500});
   if(id==='elementBurst')await page.waitForFunction(()=>selectElementBurstTargets().length>0,null,{timeout:2300});
   const mp=await page.evaluate(()=>p.mp);
   console.log('CAST',id,key);await press(key);
   await page.waitForFunction(({id,mp})=>jobCooldowns[id]>0||action?.kind===id||p.mp<mp||id==='broomFlight'&&scholarFlight,{id,mp},{timeout:2200});
   casts.push(await page.evaluate(id=>[id,jobCooldowns[id]||0,action?.kind||null,p.mp],id));
  }
  console.log('KEYS_OK',JSON.stringify({job,...start,casts}));
 }catch(e){
  await image('fail');console.error('KEYS_STATE',JSON.stringify(await read()),await page.evaluate(()=>[MAPS[p.map].storyId,p.x,p.hp,controlOnKey("KeyX"),action?.kind,p.mp,menuOpen,skillTab,selectedQuickSkill,Story.paused]));
  throw e;
 }
}
(async()=>{
 const cases=Object.entries(promotions).flatMap(([job,cards])=>Object.entries(cards).map(([card,second])=>[job,card,second]))
 .filter(([job,,id])=>!process.argv[2]||process.argv.slice(2).includes(job)||process.argv.slice(2).includes(id));
 assert(cases.length);
 for(const [job,card] of cases){
  try{await checkpoint(job,'promote',card,check,true)}
  catch(e){console.error('KEYS_FAIL',job,card,e.stack.slice(0,650));process.exitCode=1}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
