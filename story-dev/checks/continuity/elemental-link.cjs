'use strict';
// Enter a cleared Lv.25 arena through its rematch system. Stage a firing
// distance and one full charge. Jump, release and damage use normal play.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function check(browser,job){
 const mage=job==='mage',second=mage?'elementalMaster':'heavyArcher',weapon=mage?'distanceStaff':'longbow',id=mage?'lightningChain':'fanShot';
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,level:34,c:0,field:0,skills:mage?[id,'elementBurst']:[id]});
  const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
  await ready();
  const map=await page.evaluate(({job,mage,id})=>{
   const key=LeafJobChapters.paths[job][2],arena=MAPS.find(m=>m.journey?.key===key&&m.journey.i===6);
   if(!mage)p.jobSkills.bombArrow=1;
   p.story.journal.windhaven.arrivedJob=job;
   loadMap(Story.ids[arena.storyId]);return arena.storyId;
  },{job,mage,id});
  await ready();
  await page.waitForFunction(()=>mobs.some(m=>m.alive&&m.roadBoss));
  const state=await page.evaluate(({mage,id})=>{
   const boss=mobs.find(m=>m.alive&&m.roadBoss);
   TerrainTraversal.detach();Object.assign(p,{x:boss.x-180,y:GROUND,vx:0,vy:0,dir:1,onGround:true});
   immune=5;cam=cameraForPlayer();hud();
   const ctrl=keyboardControl(id);
   enableDirectKeys();
   const code=Object.values(bindings).find(k=>k&&controlOnKey(k)===ctrl)||['KeyJ','KeyU','KeyH','Digit9'].find(k=>!controlOnKey(k));
   if(!code)throw Error('no free key');
   bindings[ctrl]=code;
   if(!mage){bombChargeTime=heavyBombSeconds();bombReady=true}
   let detonate;
   if(mage){
    detonate=code==='KeyA'?'KeyS':'KeyA';
    if(selectElementBurstTargets().length)throw Error('Unexpected element before the first cast');
    placeOnKeyboard(keyboardControl('elementBurst'),detonate);
    if(controlOnKey(detonate)!==keyboardControl('elementBurst'))throw Error('Missing burst key');
   }
   window.events47=[];
   const raw=damageMob;
   damageMob=function(m,kind,...args){
    const old=m.hp,r=raw.call(this,m,kind,...args);
    if(m===boss)window.events47.push({kind,delta:old-m.hp,x:Math.round(m.x-p.x),height:Math.round(GROUND-p.y),charged:bombReady});
    return r;
   };
   return {name:boss.name,h:monsterHitHeight(boss),w:monsterHitHalfWidth(boss,monsterHitHeight(boss)),rank:p.jobSkills[id],code,detonate,up:bindings.jump,mp:p.mp};
  },{mage,id});
  console.log('ARENA',map,JSON.stringify(state));
  assert.equal(state.h,128);assert.equal(state.w,59);
  if(!mage)await page.keyboard.press(state.up,{delay:32});
  await page.keyboard.press(state.code,{delay:38});await page.waitForTimeout(1260);
  const hits=await page.evaluate(id=>({volt:elementalStatusRemaining(mobs.find(m=>m.alive&&m.roadBoss),"volt"),events:events47,mp:p.mp,cd:jobCooldowns[id],ready:bombReady}),id);
  console.log('VOLLEYBOSS',job,map,JSON.stringify(hits));
  assert(hits.mp<state.mp&&hits.cd>0);assert.equal(hits.volt>0,mage);
  assert.deepEqual(hits.events.map(x=>x.kind),mage?[id]:[id,'bombArrow']);
  assert(hits.events.every(x=>x.delta>0));
  if(!mage){assert(hits.events[0].height>50);assert(!hits.ready)}
  if(mage){
   const before=await page.evaluate(()=>({target:selectElementBurstTargets().length,skill:p.jobSkills.elementBurst,power:basicPower(),remaining:elementalStatusRemaining(mobs.find(m=>m.alive&&m.roadBoss),'volt')}));
   assert.equal(before.target,1);assert.equal(before.skill,1);
   await page.keyboard.press(state.detonate,{delay:40});
   await page.waitForFunction(()=>events47.some(e=>e.kind==='elementBurst'),null,{timeout:2700});
   const result=await page.evaluate(()=>({events:events47,mp:p.mp}));
   assert.deepEqual(result.events.map(e=>e.kind),[id,'elementBurst']);
   assert(result.events[1].delta>0);
   await page.waitForFunction(()=>!mobs.some(m=>m.alive&&elementalStatusRemaining(m,'volt')>0),null,{timeout:11000});
   const expired=await page.evaluate(()=>selectElementBurstTargets().length);
   assert.equal(expired,0);console.log('ARCRESULT',JSON.stringify({before,result,expired}));
  }
  assert.deepEqual(errors,[]);
 }catch(e){
  console.error('VOLLEYFAIL',job,e.stack,errors,await page.evaluate(()=>[MAPS[p.map]?.storyId,p.job,p.secondJob,p.x,p.y,p.mp,p.jobSkills,window.events47,mobs.length,menuOpen,Story.paused]).catch(String));throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const r of await Promise.allSettled([check(b,'archer'),check(b,'mage')]))if(r.status==='rejected')process.exitCode=1}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
