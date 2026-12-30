'use strict';
// Stage only pre-report state and interaction positions. Use the real Space,
// cinematic skip, route selector and title screen. One clean context per job.
const {prep}=require('./journal-play.cjs'),{chromium}=require('playwright'),serve=require('./serve-game.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const plans={
 warrior:{darkKnight:'greatsword',bladeDancer:'dualBlades',paladin:'swordShield'},
 mage:{druid:'staff',elementalMaster:'distanceStaff',scholar:'broom',yokai:'orb'},
 archer:{shadowArcher:'shortbow',heavyArcher:'longbow',mechanic:'crossbow'},
 fighter:{qigong:'handWrap',wildcard:'leatherFist',breaker:'ironFist'}
};
async function run(browser,url,out,job,second,weapon){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 let phase='entry';
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
 page.setDefaultTimeout(30000);
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 const key=(code='Space')=>page.keyboard.press(code,{delay:35});
 const state=()=>page.evaluate(()=>{
  const f=p.story.journal.finale,b=f.books[5];
  return {job:p.job,second:p.secondJob,weapon:p.equipment?.weapon,level:p.level,coins:p.coins,
   ended:f.ended,step:b.step,boss:b.boss,atCap:b.reportAtCap,map:MAPS[p.map].storyId,response:b.response,slot:activeCharacterSlot};
 });
 const place=x=>page.evaluate(x=>{
  TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
 },x);
 async function ending(){
  await key();await page.waitForSelector('#lastleaf-credits',{state:'attached'});
  await page.waitForTimeout(120);await key('Escape');
  await page.waitForSelector('#lastleaf-credits',{state:'detached'});await ready();
 }
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills:[],c:5,level:60,field:0});await ready();
  await page.evaluate(()=>{
   Object.assign(p.story.journal.finale.books[5],{step:5,boss:1,last:190});
   if(!save())throw Error('Cannot save pre-report state');
  });
  await place(650);phase='report';await ending();
  const first=await state();
  assert.deepEqual(first,{job,second,weapon,level:60,coins:2300,ended:true,step:6,boss:1,atCap:true,map:'finale_5_0',response:1,slot:0});
  phase='replay';await place(265);await ending();assert.deepEqual(await state(),first);
  phase='reload';await reload();assert.deepEqual(await state(),first);
  phase='routes';await place(650);await key();
  const box=page.locator('#leaf-expedition-routes[open]');await box.waitFor({state:'visible'});
  for(const label of ['거점 이동','심층 입구 이동','놓친 기억']){
   assert.equal(await box.locator('button[aria-label$="'+label+'"]').count(),6,label);
  }
  await box.locator('button[aria-label$="거점 이동"]').first().click();
  await page.waitForFunction(()=>!window.leafLoading&&MAPS[p.map].storyId==='finale_0_0');
  phase='town-reload';await reload();
  const back=await state();assert.deepEqual(back,{...first,map:'finale_0_0'});assert.deepEqual(errors,[]);
  console.log('PASS',second,weapon,first.coins,back.map);return {first,back};
 }catch(e){
  console.error('FAIL',second,phase,await state().catch(()=>null),errors);
  await page.screenshot({path:path.join(out,second+'-'+phase+'.jpg')}).catch(()=>{});
  throw e;
 }finally{await page.close()}
}
async function main(){
 const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-ending-'));
 fs.mkdirSync(out,{recursive:true});console.log('Output',out);
 const server=await serve(),results=[];
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
  for(const [job,list] of Object.entries(plans))for(const [second,weapon] of Object.entries(list)){
   if(!process.env.LEAF_SECOND||process.env.LEAF_SECOND===second)results.push(await run(browser,server.url,out,job,second,weapon));
  }
  assert.equal(results.length,process.env.LEAF_SECOND?1:13,'Unknown or missing career');
 }finally{
  await browser?.close();server.close();
  fs.writeFileSync(path.join(out,'ending-jobs.json'),JSON.stringify(results,null,2));
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
