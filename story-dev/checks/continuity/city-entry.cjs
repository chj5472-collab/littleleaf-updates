'use strict';
// The only fixture is a Lv.10 arrival, before the oath. Exercise the original
// route from a saved slot without calling the promotion or map entry functions.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {arrival,firstOffer}=require('./arrival-keys.cjs');
const game=pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||'entry-qa');
const jobs=[['mage','stillwater','staff'],['archer','pinewatch','shortbow'],['fighter','emberstep','handWrap']];
fs.mkdirSync(out,{recursive:true});
function prepare({job,female}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='은솔';custom.gender=female?'female':'male';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;p.coins=30;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 delete p.story.journal.windhaven.debugReplay;
 p.map=Story.ids['landing_'+job];p.story.place='landing_'+job;
 initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);StoryLedger.session(p,0);
 if(!save())throw Error('Cannot create test slot');
}
function inspect(){
 const m=MAPS[p.map];
 const plan=(typeof LeafFirstOath!=='undefined'?LeafFirstOath.plan():null);
 return {oath:plan&&{id:plan.id,stage:plan.stage,map:plan.map,x:plan.x,label:plan.label,detail:plan.detail},
    hero:custom.name,gender:custom.gender,slot:activeCharacterSlot,map:m.storyId,x:Math.round(p.x),job:p.job,level:p.level,weapon:p.equipment.weapon,coins:p.coins,scrolls:p.story.consumables?.counts?.return_nearest||0,task:LeafJobChapters.active()?.current()?.id,
    dialogs:[...document.querySelectorAll('dialog[open]')].map(x=>x.className),
    doors:(m.cityDoors||[]).map(({to,x})=>({to,x})),shops:(m.shops||[]).map(({kind,x,name})=>({kind,x,name}))};
}
async function run(browser,[job,town,weapon]){
 const page=await browser.newPage({viewport:process.env.COMPACT?{width:960,height:540}:{width:1280,height:720}}),events=[],errors=[],id=path.join(out,job);
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 // Optional audio probe. Observe the real destination and scheduled voices
 // without creating an audio context or altering the volume or sounds.
 const audio=[],probe=process.env.OATH_AUDIO==='1';
 if(probe)await page.addInitScript(()=>{
  window.oathAudioProbe=[];
  const play=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(...args){
   const value=play.apply(this,args);
   if(new Error().stack?.includes('oath-trials.js')){
    const bus=leafSound.storyBus();
    window.oathAudioProbe.push([this.context===bus?.ac,this.context.state,Math.round((args[0]-this.context.currentTime)*1000)]);
   }
   return value;
  };
 });
 const detour=process.env.OATH_DETOUR==='1';
 if(detour)await page.emulateMedia({reducedMotion:'reduce'});
 const read=()=>page.evaluate(inspect),wait=ms=>page.waitForTimeout(ms),kb=page.keyboard,key=k=>kb.press(k,{delay:65});
 const ready=async map=>{await page.waitForFunction(map=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&MAPS[p.map].storyId===map&&!StoryEvents.active(),map);await wait(315)};
 const snap=async name=>{const s=await read();events.push({name,...s});console.log(job,name,s.map,s.x,s.job,s.task);
  await page.screenshot({path:id+'-'+name+'.jpg',quality:89});return s};
 async function walk(x,merchant){
  // A slow renderer may miss a precise frame while already in shop range.
  const arrived=()=>page.evaluate(([x,merchant])=>merchant?Story.shopAt()?.name===merchant:Math.abs(x-p.x)<20,[x,merchant]);
  for(let i=0;i<5;i++){
   if(await arrived())return;
   const d=Math.sign(x-(await read()).x);
   const dir=d<0?'ArrowLeft':'ArrowRight';await kb.down(dir);
   try{await page.waitForFunction(([x,d])=>d*(p.x-x)>=-9,[x,d])}finally{await kb.up(dir)}
   await wait(200);
  }
  assert(merchant?await arrived():Math.abs(x-(await read()).x)<28,'Missed target at '+x);
 }
 async function enter(map,x){
  if(!x)x=(await read()).doors.find(d=>d.to===map)?.x;
  assert(x);await walk(x);await key('ArrowDown');await ready(map);return snap(map);
 }
 async function reopen(map){
  await page.reload({waitUntil:'domcontentloaded'});await wait(650);await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready(map);
 }
 try{
  const landing='landing_'+job;await page.goto(game,{waitUntil:'domcontentloaded'});await wait(700);
  const female=process.env.FEMALE==='1';await page.evaluate(prepare,{job,female});await reopen(landing);
  const initial=await snap('arrival');assert(!initial.job);assert.equal(initial.level,10);
  assert.equal(initial.oath?.stage,0);assert.equal(initial.gender,female?'female':'male');
  const capture=async label=>{
   if(['oath','welcome','teacher','pledge'].includes(label))
    await page.waitForFunction(()=>document.querySelector('.ld-next span')?.textContent==='다음'&&!document.querySelector('.ld-next')?.hidden);
   if(probe&&label.startsWith('mark-')){
    const voices=await page.evaluate(()=>window.oathAudioProbe.splice(0));
    audio.push({label,voices});
    const count=job==='archer'?(label.startsWith('mark-1')?6:1):job==='fighter'&&label.startsWith('mark-2')?1:2;
    assert.equal(voices.length,count,'Wrong number of voices at '+label);
    assert(voices.every(([same,state])=>same&&state==='running'));
   }
   if(label.startsWith('mark-3-')){
    await page.waitForFunction(()=>parseFloat(getComputedStyle(document.getElementById('quickRack')).opacity)<.2);
   }
   if(label==='changed'){
    await page.waitForFunction(()=>{
     const banner=document.getElementById('medals-toast'),toast=document.getElementById('toast');
     if(!banner||banner.hidden||!toast?.textContent.includes('전직 완료'))return false;
     const a=banner.getBoundingClientRect(),b=toast.getBoundingClientRect();
     return b.height>0&&a.height>0&&b.bottom<innerHeight*.44&&(b.top>=a.bottom+6||a.top>=b.bottom+6);
    },null,{timeout:6500});
   }
   if(label==='trial-guide'){
    const info=await page.evaluate(()=>LeafQuestLog.snapshot().quests.filter(x=>x.type==='main'&&x.status==='active'));
    assert.equal(info.length,1);assert.equal(info[0].id,'oath:'+job);
   }
   if(detour&&label==='arrived-square'){
    // Deliberately miss the resident, pass through the hall and reload in
    // the market. Only the player at the square may complete stage one.
    await snap(label);
    const hall=await enter(town+'_hall');
    assert.equal(hall.oath?.stage,1);assert.equal(hall.oath.map,town);
    await walk(535);await key('Space');await ready(town+'_hall');
    assert.equal((await read()).oath?.stage,1);
    const market=await enter(town+'_market');
    await walk(market.shops.at(-1).x);await key('Space');await ready(town+'_market');
    const locked=await snap('before-promotion');assert(!locked.job);assert(!locked.dialogs.length);
    assert.equal(locked.oath?.stage,1);assert.equal(locked.coins,initial.coins);
    await reopen(town+'_market');
    const continued=await snap('continued-market');
    assert.equal(continued.oath?.stage,1);assert.equal(continued.oath.map,town);
    const guidance=await page.evaluate(()=>LeafFirstOath.guidance(LeafFirstOath.plan()));
    assert.equal(guidance[2],150);
    await enter(town);console.log('DETOUR',job,'resident',guidance[1]);
    return;
   }
   if(detour&&label.startsWith('mark-3-')&&(await read()).oath?.stage===6){
    await snap(label);await reopen(town+'_hall');
    const waiting=await snap('awaiting-pledge');
    assert.equal(waiting.oath?.stage,6);assert(!waiting.job);
    assert.equal(waiting.oath.x,535);assert.equal(waiting.slot,initial.slot);
    console.log('DETOUR',job,'before-pledge',waiting.oath.label);return;
   }
   return snap(label);
  };
  const changed=await arrival(page,job,{capture,reopen});
  assert.equal(changed.map,town);assert.equal(changed.job,job);assert.equal(changed.weapon,weapon);
  await firstOffer(page,job,async label=>{
   if(label==='first-offer'){
    await page.waitForFunction(()=>document.querySelector('.ld-next span')?.textContent==='다음');
    const greeting=await page.locator('#ld-line').innerText();
    assert(greeting.includes({mage:'이름은요',archer:'피리는',fighter:'수련당에 간 아이'}[job]),greeting);
    console.log('REUNION',job,greeting);
   }
   return snap(label);
  });
  const plaza=await snap(town);assert.equal(plaza.doors.length,2);assert.equal(plaza.task,'vow:'+town+':1');
  const market=await enter(town+'_market');assert.deepEqual(market.shops.map(s=>s.kind),['smith','weapon','armor','general']);
  for(const {kind,x,name} of market.shops){
   await walk(x-45,name);await key('Space');
   const ui=page.locator(kind==='smith'?'dialog.lfw[open]':'dialog.ll-shop[open]');
   await ui.waitFor();assert((await ui.innerText()).includes(name));await snap(kind);
   if(kind==='general'){
    const coin=(await read()).coins;
    const product=ui.locator('.lm-buy[aria-label^="가까운 마을 귀환 주문서 ·"]').first();
    await product.click();const confirm=ui.locator('dialog.lm-quantity[open]');
    await confirm.locator('.lm-count').fill('1');await confirm.locator('.lm-confirm').click();
    await confirm.waitFor({state:'detached'});await wait(195);
    const paid=await snap('scroll');assert.equal(paid.coins,coin-10);assert.equal(paid.scrolls,1);
   }
   await key('Escape');await ui.waitFor({state:'hidden'});await ready(town+'_market');
  }
  await enter(town+'_hall');await enter(town);await reopen(town);const end=await snap('saved');
  assert.equal(end.job,job);assert.equal(end.level,10);assert.equal(end.weapon,weapon);assert.equal(end.task,plaza.task);
  assert.equal(end.scrolls,1);
  await enter(town+'_market');await key('KeyI');await wait(490);
  const item=page.locator('#inventoryDetails [data-supply="return_nearest"]:visible');
  if(!await item.count())await page.locator('#inventoryDetails .skill-tab:has-text("소비")').click();
  await item.first().dblclick();await ready(town);
  const back=await snap('returned');assert.equal(back.scrolls,0);assert.equal(back.task,plaza.task);
  await reopen(town);const resumed=await snap('resumed');assert.equal(resumed.scrolls,0);
  assert.equal(resumed.task,plaza.task);assert.equal(resumed.job,job);assert.equal(resumed.weapon,weapon);
  assert.equal(resumed.slot,initial.slot);assert.equal(resumed.hero,initial.hero);assert.equal(resumed.gender,initial.gender);
  assert.deepEqual(errors,[]);console.log('PASS',job);
 }catch(e){console.error('FAIL',job,e.stack,errors);await snap('stop').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(id+'.json',JSON.stringify({events,errors,audio},null,2));await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 const names=process.argv.slice(2),selected=jobs.filter(([job])=>!names.length||names.includes(job));
 try{assert(selected.length);await Promise.all(selected.map(row=>run(b,row)))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
