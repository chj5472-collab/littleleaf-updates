'use strict';
// Real K panel after career lab setup. No live saves are used.
// From story-dev, set CHROME, GAME and OUTPUT. Optionally pass career IDs.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'skill-notes';
fs.mkdirSync(out,{recursive:true});
const cases={
 bladeDancer:['bladeFlurry','bladeStep','moonGlaive','bladeRing'],mechanic:['laserArm','steamWalker','airship','royalTitan'],
 darkKnight:['crossfire'],paladin:['holySword'],elementalMaster:['emberBloom','elementBurst'],druid:['druidLinkBeam'],
 scholar:['constellation','broomFlight'],yokai:['foxSummon','foxGather'],shadowArcher:['shadowEnchant','spiralVolley'],
 heavyArcher:['siegeMode','fiveVolley'],qigong:['qiWave'],wildcard:['cardSnap'],breaker:['deadBolt']
};
function seed({id,ids}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='서리';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,60))throw Error('setup '+id);
 for(const skill of ids){
  if(!advancementSkills().includes(skill)||JOB_SKILLS[skill].questOnly)throw Error('invalid test skill '+skill);
  if(!p.jobSkills[skill]&&!learnJobSkill(skill))throw Error('cannot learn '+skill);
 }
 if(id==='bladeDancer'&&!assignKey(keyboardControl('moonGlaive'),'KeyJ'))throw Error('custom key');
 StoryLedger.session(p,0);if(!save())throw Error('save');
}
async function run(b,url,id,width){
 const ids=cases[id],height=width*9/16,errors=[];
 const page=await b.newPage({viewport:{width,height}});
 page.setDefaultTimeout(18000);page.on('pageerror',e=>errors.push(String(e)));
 const press=k=>page.keyboard.press(k,{delay:42});
 const digest=()=>page.evaluate(()=>JSON.stringify([p.jobSkills,advancementPoints(),p.potions,bindings,p.story.journal.finale]));
 const show=async skill=>{
  await page.click('#jobcard-'+skill+' h3');
  const tip=page.locator('#skillsPanel .ls-now .ls-combo');
  await tip.waitFor();await tip.scrollIntoViewIfNeeded();
  assert(await tip.evaluate(t=>t.clientWidth>80&&t.scrollWidth<=t.clientWidth+1&&t.getBoundingClientRect().bottom<=innerHeight+1),skill+' clipped');
  return await tip.innerText();
 };
 const snap=async label=>page.screenshot({path:path.join(out,id+'-'+width+'-'+label+'.jpg'),quality:89});
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,{id,ids});
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0);
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0);
  const before=await digest();
  await press('KeyK');await page.click('#tabQigong');
  const results={};
  for(const skill of ids){const note=results[skill]=await show(skill);assert(note.length>9,skill)}
  assert.equal(await digest(),before);assert.deepEqual(errors,[]);
  if(id==='bladeDancer'){
   assert.match(results.bladeRing,/월륜비검\(J\)/);assert.match(results.bladeFlurry,/한 걸음/);
   await snap('bound');await press('Escape');await page.waitForFunction(()=>!menuOpen);
   await page.evaluate(()=>{bindings[keyboardControl('moonGlaive')]=null});
   await press('KeyK');await page.click('#tabQigong');
   const unbound=await show('bladeRing');
   assert.doesNotMatch(unbound,/월륜비검|\(J\)/);assert.match(unbound,/5초/);
   await snap('cleared');
  }else if(id==='mechanic')await snap('advice');
  assert.deepEqual(errors,[]);console.log('PASS',id,width,JSON.stringify(results));
 }catch(e){console.error('FAIL',id,width,e,errors);await snap('fail').catch(()=>{});throw e}
 finally{await page.close()}
}
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const id of (process.argv.length>2?process.argv.slice(2):Object.keys(cases))){
   assert(Object.hasOwn(cases,id));
   for(const width of (id==='bladeDancer'?[960,1280]:[960]))try{await run(b,s.url,id,width)}catch{process.exitCode=1}
  }
 }finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
