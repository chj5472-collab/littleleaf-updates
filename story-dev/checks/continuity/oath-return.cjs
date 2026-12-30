'use strict';
// Seed an unpromoted save with one return scroll, then use the actual bag,
// HUD, quest window, voyage dialogue and portal controls. No scripted travel.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),serve=require('./serve-game.cjs');
const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-oath-return-'));
const jobs=[['mage','stillwater'],['archer','pinewatch'],['fighter','emberstep']];
fs.mkdirSync(out,{recursive:true});
function prepare({job,hall}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='은솔';custom.gender='female';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;p.coins=30;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 delete p.story.journal.windhaven.debugReplay;
 p.story.journal.firstOath={job,stage:4};
 p.story.consumables={version:1,counts:{return_windhaven:1},visited:{windhaven:true},until:{}};
 p.map=Story.ids[hall];p.story.place=hall;
 initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);StoryLedger.session(p,0);
 if(!save())throw Error('Cannot create test slot');
}
function inspect(){
 const v=LeafQuestLog.snapshot(),q=v.quests.find(q=>q.type==='main'&&q.status==='active');
 return {map:MAPS[p.map].storyId,x:Math.round(p.x),slot:activeCharacterSlot,job:p.job,hero:custom.name,level:p.level,
   id:q?.id,target:q?.region,text:q?.description,task:q?.objectives[0],tracked:v.tracked,
   oath:p.story.journal.firstOath,scroll:p.story.consumables.counts.return_windhaven||0,
   tickets:Object.entries(p.story.journal.windhaven.items).filter(([id,n])=>id.startsWith('pass_')&&n>0),
   hint:document.getElementById('toast')?.innerText,menu:menuOpen};
}
async function run(browser,url,[job,town]){
 const t=await browser.newPage({viewport:{width:1280,height:720}}),events=[],errors=[];
 const hall=town+'_hall',dock='landing_'+job,uid='oath:'+job;
 const wait=ms=>t.waitForTimeout(ms),key=async(k='Space')=>{await t.keyboard.press(k,{delay:38});await wait(95)};
 const snap=async tag=>t.screenshot({path:path.join(out,job+'-'+tag+'.jpg'),quality:86});
 const ready=async map=>{await t.waitForFunction(map=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&
  !StoryEvents.active()&&!StoryDialogue.active()&&MAPS[p.map]?.storyId===map,map);await wait(190)};
 const read=()=>t.evaluate(inspect);t.setDefaultTimeout(22000);t.on('pageerror',e=>errors.push(String(e)));
 const reopen=async map=>{
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await ready(map);
 };
 const place=async x=>{await t.evaluate(x=>{
  TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
 },x);await wait(160)};
 const move=async(x,map)=>{await place(x);await key('ArrowDown');await ready(map)};
 async function verify(tag,checkQ=false){
  const s={tag,...await read()};events.push(s);console.log(job,tag,s.map,s.id,s.task?.label,s.task?.count,s.scroll);
  assert.deepEqual([s.id,s.level,s.slot,s.hero,s.oath.stage,s.task?.count,s.task?.total],[uid,10,0,'은솔',4,4,7]);
  assert(!s.job&&s.tracked.includes(uid));assert.equal(s.scroll,tag==='initial'?1:0);assert.deepEqual(s.tickets,[]);
  if(await t.locator('#questPanel:not([open]) summary:visible').count()){s.folded=true;console.log(job,tag,'folded');await snap(tag+'-folded');assert(process.env.OATH_AUTO_HUD!=='1','HUD unexpectedly collapsed at '+tag);await t.click('#questPanel summary')}
  const b=t.locator('#jrhud [data-id="'+uid+'"]:visible').first();await b.waitFor();
  s.hud=await b.innerText();assert.match(s.hud,/4\s*\/\s*7/);assert(s.hud.includes(s.task.label),s.hud);
  if(s.map==='windhaven')assert.match(s.hud,/오른쪽.*항구/);
  if(s.map==='leafHarbor')assert.match(s.hud,/미라.*출항/);
  if(checkQ){
   await snap(tag+'-hud');await key('KeyQ');
   const detail=t.locator('#jrwin article:visible');await detail.waitFor();s.q=await detail.innerText();
   assert(s.q.includes(s.task.label),s.q);
   if(s.map==='windhaven'||s.map==='leafHarbor')assert.match(s.q,/승선권.*다시/,s.q);
   await snap(tag+'-q');await key('Escape');await ready(s.map);
  }
  return s;
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(prepare,{job,hall});await ready(hall);
  await reopen(hall);
  const orig=await verify('initial');
  await key('KeyI');await wait(350);
  const scroll=t.locator('#inventoryDetails [data-supply="return_windhaven"]:visible').first();
  if(!await scroll.count())await t.locator('#inventoryDetails .skill-tab:has-text("소비")').click();
  await scroll.dblclick();await ready('windhaven');await verify('scroll',true);
  await reopen('windhaven');await verify('reopened',true);
  await move(4310,'leafHarbor');await verify('harbor',true);
  await place(530);await key();
  await t.waitForFunction(()=>StoryDialogue.active(),null,{timeout:5000});
  for(let n=0;n<12&&await t.evaluate(()=>StoryDialogue.active());n++)await key();
  const ship=t.locator('dialog[aria-label="바람잎호 출항"]');
  await ship.waitFor({state:'attached',timeout:7000});await key('Escape');await ready(dock);await verify('landed');
  await move(126,town);await verify('square');
  await move(2475,hall);const back=await verify('back',true);
  assert.deepEqual(back.task,orig.task);
  for(let i=0;i<2&&(await read()).oath.stage===4;i++){
   await place(await t.evaluate(()=>LeafRoads.guidance()[2]));await key();await ready(hall);
  }
  const resumed=await read();assert.equal(resumed.oath.stage,5);assert(!resumed.job);assert.deepEqual(errors,[]);
  events.push({tag:'resumed',...resumed});console.log('PASS',job,resumed.task.label);
 }catch(e){
  console.error('FAIL',job,e.stack,await read().catch(()=>null),errors);await snap('failure').catch(()=>{});process.exitCode=1;
 }finally{fs.writeFileSync(path.join(out,job+'.json'),JSON.stringify({events,errors},null,2));await t.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-accelerated-2d-canvas','--disable-gpu']});
 const chosen=jobs.filter(([job])=>process.argv.length===2||process.argv.slice(2).includes(job));assert(chosen.length);
 try{for(const pair of chosen)await run(browser,server.url,pair)}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
