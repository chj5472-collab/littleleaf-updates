'use strict';
// GAME=<assembled game> OUTPUT=<evidence directory> [CHROME=...] node field-notice.cjs [mage archer fighter]
// Isolated save slots. Chapter state, prior records, travel and position are fixtures.
// Take the request, pin the survey, inspect notices and settle both receipts through the UI.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {prep,skills}=require('./village-offers.cjs');
const serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;
if(!out||!process.env.GAME)throw Error('Set OUTPUT and GAME');
const samples={
 mage:{level:23,field:1,who:'토리',object:'서리 깃털'},
 archer:{level:25,field:2,who:'해솔',object:'묶인 건조대'},
 fighter:{level:26,field:4,who:'아루',object:'찻잔 가마'}
};
const results=[];
const compact=s=>s.replace(/[,\s]/g,'');
function snapshot(){
 const j=p.story.journal,v=LeafQuestLog.snapshot();
 let xp=p.xp;for(let i=10;i<p.level;i++)xp+=xpToNextLevel(i);
 return {job:p.job,slot:activeCharacterSlot,map:MAPS[p.map].storyId,xp,coins:p.coins,
  pins:j.pins,muted:j.muted,tracked:v.tracked,main:v.quests.find(q=>q.type==='main'&&!q.claimed)?.id,
  progress:j.pilgrimage,dispatch:j.dispatch||{},surveys:j.surveys||{},rubbings:j.rubbings||{},
  desk:LeafJobChapters.archive()?.mark??null};
}
async function run(browser,url,job,part){
 const small=(job==='archer')===(part==='maren');
 const viewport=small?{width:960,height:540}:{width:1280,height:720};
 const page=await browser.newPage({viewport}),errors=[],prefix=job+'-'+part;
 page.on('pageerror',e=>errors.push(String(e.stack||e)));
 page.setDefaultTimeout(22000);
 const read=(f,arg)=>page.evaluate(f,arg),state=()=>read(snapshot);
 const wait=ms=>page.waitForTimeout(ms),press=(key='Space')=>page.keyboard.press(key,{delay:42});
 const idle=async()=>{
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
  await wait(240);
 };
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});
  for(const id of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(id);
  await idle();
 };
 const log=(event,data)=>{
  const row={job,part,viewport,event,...data};
  fs.appendFileSync(path.join(out,'field-notice.jsonl'),JSON.stringify(row)+'\n');
  console.log(prefix,event,JSON.stringify(data));
 };
 const shot=label=>page.screenshot({path:path.join(out,prefix+'-'+label+'.jpg'),quality:88});
 const close=async()=>{await press('Escape');await idle();await page.locator('#jrwin').waitFor({state:'hidden'})};
 const selected=id=>page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,id);
 const choose=async id=>{
  await press('KeyQ');
  await page.locator('#jrwin button[data-id="'+id+'"]').click();
  await selected(id);
 };
 const fits=async loc=>assert(await loc.evaluate(el=>[el,...el.querySelectorAll('button,.jrplan')].every(b=>b.scrollWidth<=b.clientWidth+2)),await loc.innerText());
 async function position(who){
  await read(who=>{
   const x=who==='maren'?LeafJobChapters.archive().x:LeafDispatch.spot().x-85;
   TerrainTraversal.detach();
   Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:1,onGround:true});cam=cameraForPlayer();immune=60;
  },who);
  await wait(190);
 }
 async function talk(who){
  await position(who);await press();
  await page.waitForFunction(()=>StoryDialogue.active()||StoryEvents.active());
  const choice=page.locator('.ls-crossroads');
  for(let i=0;i<70;i++){
   if(await choice.isVisible()){
    assert.equal(who,'client');
    assert.match(await choice.innerText(),/도울게요/);
    await wait(470);await press();await idle();return;
   }
   const info=await read(()=>[StoryDialogue.active(),StoryEvents.active(),Story.paused]);
   if(info[0])await press();
   if(!info.some(Boolean)&&who==='maren'){await idle();return}
   await wait(145);
  }
  throw Error('Conversation did not finish: '+who);
 }
 async function move(id){
  await read(id=>{loadMap(Story.ids[id]);immune=90},id);
  await idle();assert.equal((await state()).map,id);
  await read(()=>{immune=90;hud()});
 }
 async function field(){
  const sample=samples[job];
  const town=await read(({field,level})=>{
   const k=LeafJobChapters.paths[p.job].at(-1),j=p.story.journal;
   j.pilgrimage[k]={step:field*2-1,count:0,seen:[]};
   p.level=level;p.xp=0;p.hp=maxHP();p.mp=maxMP();hud();save();return k;
  },sample);
  await reload();
  const target=town+'_'+sample.field,id='dispatch:'+town+':'+sample.field,pin='survey:'+town+':3';
  const notice=page.locator('#jrhud .jrmain [data-offer^="dispatch:"]');
  async function inspect(accepted){
   await notice.waitFor({state:'visible'});
   assert.equal(await notice.count(),1);
   const before=await state(),label=await notice.innerText();
   const live=await read(id=>{
    const q=LeafQuestLog.snapshot().quests.find(q=>q.id===id);
    return {level:p.level,town:MAPS[q.requestMap].name,spot:LeafDispatch.spot()?.field?.object||null,
     npc:q.npc,title:q.title,status:q.status,main:LeafJobChapters.active().current().map};
   },id);
   log(accepted?'accepted':'available',{...live,label,tracked:before.tracked});
   assert.equal(live.level,sample.level);assert.equal(live.main,target);
   assert.equal(live.status,accepted?'active':'available');
   assert.equal(live.spot,accepted?sample.object:null);
   assert.equal(await notice.getAttribute('data-offer'),id);
   assert(!before.tracked.includes(id));assert(!before.pins.includes(id));
   if(accepted){
    assert(label.includes(sample.object)&&label.includes('오른쪽')&&label.includes('조사'),label);
    assert.deepEqual(before.pins,[pin]);assert.equal(before.tracked[1],pin);
    assert.equal(await page.locator('#jrhud .jrside').getAttribute('data-id'),pin);
   }else{
    assert(label.includes(live.town)&&label.includes(sample.who)&&label.includes('부탁'),label);assert(!before.dispatch[town]);
   }
   await fits(notice);await shot(accepted?'pinned':'offer');
   await notice.click();await selected(id);
   assert.match(await page.locator('#jrwin .jrmeta').innerText(),/일반/);
   const details=await page.locator('#jrwin .speech').innerText();
   assert(details.includes(sample.who)&&details.includes(sample.object),details);
   if(!accepted){
    assert(details.includes('마을')&&details.includes('부탁'),details);
    assert.equal(await page.locator('#jrwin .jrpin').count(),0);
    await shot('instructions');
   }
   await close();assert.deepEqual(await state(),before,'Viewing an offer changed the active save');
  }
  await move(target);await inspect(false);
  await move(town);await talk('client');
  assert((await state()).dispatch[town]);
  await talk('maren');
  assert((await state()).surveys[town]);
  await move(target);
  await page.waitForFunction(id=>document.querySelector('#jrhud .jrside')?.dataset.id===id,id);
  assert((await page.locator('#jrhud .jrside').innerText()).includes('오른쪽 · '+sample.object));
  await choose(pin);
  const button=page.locator('#jrwin .jrpin');assert.match(await button.innerText(),/퀘스트 추적/);
  await button.click();await page.waitForFunction(pin=>p.story.journal.pins[0]===pin,pin);
  await close();await inspect(true);
 }
 async function maren(){
  const spec=await read(()=>{
   const [old,town]=LeafJobChapters.paths[p.job],j=p.story.journal;
   j.surveys={[old]:{paid:{}}};j.rubbings={[town]:true};
   p.story.monsterBook={version:1,entries:{}};p.story.gathering={version:1,cooldowns:{}};
   p.xp=0;hud();save();
   return {old,town,first:Math.round(xpToNextLevel(14)*.2),later:Math.round(xpToNextLevel(17)*.2)};
  });
  await reload();
  const {old,town,first,later}=spec,guardian='survey:'+old+':3',rubbing='survey:'+town+':2';
  const before=await state();
  assert.equal(before.map,town);assert.equal(before.desk,'report');assert(!before.surveys[town]);
  assert.notEqual(first,later);
  const ready=await read(()=>LeafJobChapters.archive().rows.filter(q=>q.objectives[0].count===q.objectives[0].total)
   .map(q=>[q.id,q.status,q.reward.xp]));
  assert.deepEqual(ready.sort(),[[guardian,'ready',first],[rubbing,'available',later]].sort());
  await choose(guardian);
  const notes=page.locator('#jrwin .jrnotes');
  await notes.waitFor();await fits(notes);
  const top=notes.locator(':scope > div').first(),body=notes.locator('.jrplan');
  const header=await top.innerText(),description=await body.innerText();
  log('notebook',{...spec,header,description});
  assert(compact(header).includes('먼저보고+'+first+'EXP'),header);
  assert(compact(description).includes('보고후수락')&&compact(description).includes('+'+later+'EXP'),description);
  assert(!compact(header).includes('+'+(first+later)+'EXP'));
  await top.evaluate(el=>el.scrollIntoView({block:'start'}));await wait(200);await shot('order');
  await notes.locator('button[data-offer="'+rubbing+'"]').click();await selected(rubbing);
  assert.match(await page.locator('#jrwin .speech').innerText(),/먼저 끝낸 조사를 보고/);
  await close();assert.deepEqual(await state(),before);
  await talk('maren');const one=await state();
  assert.equal(one.xp-before.xp,first);assert.deepEqual(one.surveys[old].paid,{3:first});
  assert(!one.surveys[town]);assert.equal(one.desk,'sideOffer');
  await talk('maren');const signed=await state();
  assert.equal(signed.xp,one.xp);assert.equal(signed.desk,'report');
  assert(signed.surveys[town].copy);assert.deepEqual(signed.surveys[town].paid,{});
  await talk('maren');const paid=await state();
  assert.equal(paid.xp-signed.xp,later);assert.deepEqual(paid.surveys[old].paid,{3:first});
  assert.deepEqual(paid.surveys[town].paid,{2:later});assert.equal(paid.desk,null);
  assert.deepEqual(paid.progress,before.progress);assert.deepEqual(paid.pins,before.pins);
  await reload();const restored=await state();
  assert.equal(restored.xp,paid.xp);assert.deepEqual(restored.surveys,paid.surveys);
  await position('maren');await press();await idle();
  const again=await state();
  assert.equal(again.xp,paid.xp);assert.deepEqual(again.surveys,paid.surveys);
  log('payments',{deltas:[one.xp-before.xp,signed.xp-one.xp,paid.xp-signed.xp,again.xp-paid.xp],
   receipts:[again.surveys[old].paid,again.surveys[town].paid]});
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:part==='field'?3:1,weapon:skills[job][0],id:skills[job][1]});await idle();
  if(part==='field')await field();else await maren();
  assert.deepEqual(errors,[]);log('pass',{});results.push({job,part,viewport,pass:true});
 }catch(e){
  const detail={errors,reason:e.stack,context:await read(()=>({map:MAPS[p.map]?.storyId,hud:document.querySelector('#jrhud')?.innerText,
   selection:document.querySelector('#jrwin button.current')?.dataset.id,menu:menuOpen,level:p.level})).catch(String)};
  await shot('failed').catch(()=>{});log('fail',detail);results.push({job,part,viewport,pass:false,...detail});process.exitCode=1;
 }finally{await page.close()}
}
(async()=>{
 const jobs=process.argv.length>2?process.argv.slice(2):Object.keys(samples);
 for(const job of jobs)assert(Object.hasOwn(samples,job),'Unknown class '+job);
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'field-notice.jsonl'),'');
 const server=await serve();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas']});
  for(const job of jobs)for(const part of ['field','maren'])await run(browser,server.url,job,part);
 }finally{
  fs.writeFileSync(path.join(out,'field-notice.json'),JSON.stringify(results,null,2));
  await browser?.close();server.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
