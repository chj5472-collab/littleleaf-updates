'use strict';
// GAME=/assembled/dist CHROME=/path/to/chromium node checks/continuity/camp-repair.cjs [0 1 2 3 4 5]
// Only the starting character and position are staged. Every purchase and
// repair is made by clicking the actual blacksmith's supplies menu.
const {chromium}=require('playwright');
const {prep,plans}=require('./journal-play.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const output=fs.mkdtempSync(path.join(os.tmpdir(),'leaf-camp-repair-'));
const kinds=['mine','gather','explore'];
const wear={mine:2,gather:4,explore:5},tools={mine:1,gather:2,explore:3},costs={mine:0,gather:8,explore:15};
function inspect(){
 const kinds=['mine','gather','explore'],life=p.story.life;
 return {map:MAPS[p.map].storyId,job:p.job,second:p.secondJob,slot:activeCharacterSlot,coins:p.coins,xp:p.xp,
  hp:p.hp,tools:life.guild.tools,wear:life.guild.wear,jobs:life.guild.jobs,bag:p.gear?.inventory?.map(r=>r.uid),
  condition:Object.fromEntries(kinds.map(k=>[k,LeafLife.condition(k)]))};
}
async function check(browser,c){
 const job=['mage','archer','warrior','fighter'][c%4],[second,weapon,skills]=plans[job];
 const page=await browser.newPage({viewport:c%2?{width:960,height:540}:{width:1280,height:720}}),errors=[];
 page.setDefaultTimeout(12500);
 page.on('pageerror',e=>errors.push(String(e)));
 const state=()=>page.evaluate(inspect),shot=key=>page.screenshot({path:path.join(output,c+'-'+key+'.jpg'),quality:87});
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());
 async function resume(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
 }
 const forge=page.locator('dialog.lfw[open]'),list=forge.locator('.lfw-list');
 const repair=k=>list.locator('button[data-repair="'+k+'"]');
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills,c,level:35+c*5,field:0});await ready();
  await page.evaluate(({tools,wear})=>{
   p.coins=1000;p.story.life={...p.story.life,guild:{introduced:true,tools,wear,
    jobs:{mine:{paid:true},gather:{paid:true},explore:{paid:true}}}};
   if(!save())throw Error('Temporary slot could not be saved');
  },{tools,wear});
  await resume();
  await page.evaluate(()=>{Object.assign(p,{x:400,y:GROUND,vx:0,vy:0});hud()});
  const initial=await state();
  assert.equal(initial.map,'finale_'+c+'_0');assert.equal(initial.second,second);
  assert.equal(initial.coins,1000);assert.deepEqual(initial.tools,tools);assert.deepEqual(initial.wear,wear);
  assert.equal(await page.evaluate(()=>bindings.talk),'Space');
  await page.keyboard.press('Space',{delay:45});await forge.waitFor({timeout:4700});
  await forge.getByRole('button',{name:'보급품',exact:true}).click();
  await repair('mine').waitFor({timeout:3800});
  await shot('supplies');
  let coins=1000;const left={...wear};
  for(const kind of kinds){
   const before=await state(),btn=repair(kind);
   assert.equal(before.condition[kind].cost,costs[kind]);
   assert.equal(before.condition[kind].max-before.condition[kind].left,wear[kind]);
   assert(await btn.isEnabled());
   await btn.click();await list.getByRole('button',{name:'취소',exact:true}).click();
   assert.deepEqual(await state(),before,kind+' cancel');
   await btn.click();
   if(kind==='explore')await shot('confirm');
   await list.getByRole('button',{name:'수리 확정',exact:true}).click();
   coins-=costs[kind];left[kind]=0;
   const after=await state();assert.equal(after.coins,coins);
   assert.deepEqual(after.wear,left);assert.deepEqual(after.tools,tools);
   assert.equal(after.condition[kind].left,after.condition[kind].max);
   assert.equal(after.condition[kind].cost,0);
   assert(!await btn.count()||await btn.isDisabled());
   assert((await forge.locator('.lf-stones').innerText()).replaceAll(',','').includes(coins+' 코인'));
   for(const key of ['job','second','xp','jobs','bag','slot'])assert.deepEqual(after[key],initial[key],key);
  }
  const expected=await state();assert.equal(expected.coins,977);await shot('repaired');
  await forge.getByRole('button',{name:'닫기',exact:true}).click();await forge.waitFor({state:'detached'});
  // No helper save after the UI transaction.
  await resume();const restored=await state();
  for(const key of ['map','job','second','slot','coins','xp','tools','wear','jobs','condition','bag'])
   assert.deepEqual(restored[key],expected[key],key);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,c+'.json'),JSON.stringify({initial,restored,errors},null,2));
  console.log('CAMP',c,job,restored.map,restored.coins,'OK');
 }catch(e){
  await shot('blocked').catch(()=>{});
  console.error('BLOCK',c,JSON.stringify(await state().catch(String)),await list.textContent({timeout:300}).catch(String),errors);
  throw e;
 }finally{await page.close()}
}
(async()=>{
 const args=process.argv.slice(2),chapters=args.length?args.map(Number):[0,1,2,3,4,5];
 assert(chapters.every(c=>Number.isInteger(c)&&c>=0&&c<=5));
 console.log('CAPTURES',output);
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const c of chapters)await check(browser,c)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
