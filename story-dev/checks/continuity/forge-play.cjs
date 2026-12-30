'use strict';
// Disposable Chromium contexts. Seed the equipped +3 weapon, resources and counter
// coordinates. Talk, select, confirm, retry, close and rejoin via actual controls.
// GAME=/path/to/demo60 CHROME=/path/to/chromium PATROL_OUT=/tmp/forge node forge-play.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||'forge-qa');
const jobs=['warrior','mage','archer','fighter'];
const chances=[100,85,65,60,55,50,45,40,35,30];
const view=width=>({width,height:width*9/16});
fs.mkdirSync(out,{recursive:true});

function place(){
 const area=p.job==='warrior'?'caldeonCity':LeafJobChapters.paths[p.job][0]+'_market';
 if(!Number.isInteger(Story.ids[area]))throw Error('No map '+area);
 if(p.job==='warrior'){
  // Caldeon's original arrival and registration precede knighthood.
  p.story.journal.windhaven.cityIntro=true;
  p.story.springs.active.spring_caldeon=true;
 }
 p.story.place=area;loadMap(Story.ids[area]);return area;
}
function setup(){
 const f=LeafFirstJob,it=f.tradeStock.find(it=>it.job===p.job&&it.level===10&&it.kit===p.equipment.weapon);
 if(!it)throw Error('No weapon for '+p.job+' / '+p.equipment.weapon);
 const row=StoryLedger.session(p,0).model.receive(it.id);
 if(!row)throw Error('Could not give weapon '+it.id);
 row.enhance=3;p.coins=1000;
 Object.assign(p.gear,{forgeShards:26,forgeHighShards:p.job==='archer'?0:4});
 const before=menuOpen;menuOpen='inventory';
 try{if(!f.equip(p,0,'weapon',row.uid))throw Error('Cannot equip '+it.id)}finally{menuOpen=before}
 if(!save())throw Error('No slot');
 return {uid:row.uid,id:it.id,name:it.name,price:f.price(it,row),attack:f.stat(p,'attackFlat'),job:p.job};
}
function wallet(uid){
 const r=p.gear.inventory.find(r=>r.uid===uid);
 return {slot:activeCharacterSlot,job:p.job,uid:r?.uid,id:r?.itemId,rank:r?.enhance,worn:r&&LeafFirstJob.equipped(p,r),
  coins:p.coins,basic:p.gear.forgeShards,high:p.gear.forgeHighShards,attack:LeafFirstJob.stat(p,'attackFlat')};
}
async function check(browser,job){
 const city=job==='warrior',width=city||job==='archer'?960:1280;
 const page=await browser.newPage({viewport:view(width),deviceScaleFactor:1});
 const errors=[],trace=[],shots=[];
 page.on('pageerror',err=>errors.push(String(err)));page.setDefaultTimeout(14000);
 const key=k=>page.keyboard.press(k,{delay:38}),read=(fn,arg)=>page.evaluate(fn,arg);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&p.hp>0);
 const root=page.locator(city?'dialog.ll-shop[open]':'dialog.lfw[open]');
 const clicked=async (locator)=>{await locator.click();await page.mouse.move(15,15)};
 const snap=async label=>{
  await page.waitForTimeout(140);
  const filename=job+'-'+page.viewportSize().width+'-'+label+'.jpg';
  await page.screenshot({path:path.join(out,filename),quality:90,type:'jpeg'});shots.push(filename);
 };
 let item,expected,area;
 const current=()=>read(wallet,item.uid);
 const verify=async stage=>{
  const now=await current();assert.deepEqual(now,expected,job+' '+stage+' '+JSON.stringify(now));
  assert.deepEqual(errors,[]);trace.push({stage,...now});
 };
 async function rejoin(stage){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  await page.waitForFunction(()=>!document.querySelector('#titleStart').getClientRects().length);
  assert.equal(await read(()=>MAPS[p.map].storyId),area);
  await verify('reload-'+stage);
 }
 async function visit(){
  const counter=await read(()=>{
   const at=MAPS[p.map].shops?.find(n=>n.kind==='smith'||n.target==='windhaven_smith');
   if(!at)throw Error('Missing counter');
   Object.assign(p,{x:at.x-40,y:at.y,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
   if(Story.shopAt()!==at)throw Error('Wrong counter');
   // Capture the deterministic roll only for the workshop session created on open.
   // Ambient random calls retain their normal source as soon as the menu opens.
   const original=Math.random;
   window.__forgeRoll=.999;
   const staged=()=>Math.random===staged?original():window.__forgeRoll;
   Math.random=staged;
   window.__restoreRoll=()=>{Math.random=original;delete window.__restoreRoll};
   return {key:bindings.talk,name:at.name};
  });
  await key(counter.key);
  if(city){
   await page.waitForFunction(()=>StoryDialogue.active());
   for(let n=0;n<6&&await read(()=>StoryDialogue.active());n++){
    await page.waitForTimeout(175);await key(counter.key);
   }
  }
  await root.waitFor();await read(()=>window.__restoreRoll());
  assert((await root.innerText()).includes(counter.name));
  if(city)await clicked(root.locator('.lf-piece[aria-label*="'+item.name+'"]').first());
  else await clicked(root.locator('.lfw-list button').filter({hasText:item.name}).first());
  await verify('open-'+expected.rank);
 }
 async function close(){
  await key('Escape');await root.waitFor({state:'hidden'});await idle();
 }
 const start=()=>city?root.locator('.lf-run'):root.locator('.lfw-actions button').first();
 async function attempt(success,opts={}){
  const rank=expected.rank+1,basic=Math.max(0,rank-4),high=Math.max(0,rank-8),cost=rank*item.price;
  const text=(await root.innerText()).replaceAll(',','');
  const terms=[cost+' 코인',basic&&'기본 강화석 '+basic+'개',high&&'고급 강화석 '+high+'개'].filter(Boolean).join(' · ');
  assert(text.includes(terms),job+' +'+rank+' missing '+terms+' in '+text);
  assert(text.includes('성공 확률 '+chances[rank-1]+'%'),text);
  if(opts.short){
   assert(await start().isDisabled());assert(text.includes('고급 강화석 1개 부족'));
   await verify('insufficient-high');await snap('short');return;
  }
  assert((await start().innerText()).includes('+'+rank));
  await read(v=>window.__forgeRoll=v,success?0.005:0.999);
  await clicked(start());
  const confirm=city?root.locator('.lf-confirm[open]'):root.locator('.lfw-actions');
  const yes=city?confirm.locator('.lf-yes'):confirm.getByRole('button',{name:'강화 확정',exact:true});
  await yes.waitFor();
  const inView=await yes.evaluate(b=>{
   const r=b.getBoundingClientRect(),frame=b.closest('dialog.lf-confirm,dialog.lfw>section')?.getBoundingClientRect();
   return !!frame&&r.top>=Math.max(0,frame.top)&&r.bottom<=Math.min(innerHeight,frame.bottom)
    &&r.left>=Math.max(0,frame.left)&&r.right<=Math.min(innerWidth,frame.right);
  });
  assert(inView,'Confirmation must fit without scrolling '+job+' +'+rank+' '+page.viewportSize().width);
  const shown=(await root.innerText()).replaceAll(',','');
  assert(shown.includes('실패')&&shown.includes('단계는 유지'),shown);
  const quote=(await confirm.innerText()).replaceAll(',','');
  if(!city){
   assert(!shown.includes('옵션 재설정 확률')&&!shown.includes('강화 성공 ·'));
   assert(quote.includes('성공 확률 '+chances[rank-1]+'%'),quote);
  }
  for(const t of terms.split(' · '))assert(quote.includes(t),quote+' missing '+t);
  if(opts.photo)await snap('confirm-'+rank);
  if(opts.cancel){
   await clicked(confirm.getByRole('button',{name:'취소',exact:true}));
   await verify('cancel-'+rank);return;
  }
  await clicked(yes);
  expected.coins-=cost;expected.basic-=basic;expected.high-=high;
  if(success){expected.rank++;expected.attack++}
  const state=success?'success':'failed';
  await verify(state+'-'+rank);
  const message=await root.locator(city?'.lf-result':'.lfw-outcome').innerText();
  assert(message.includes(success?rank===10?'최대 강화':'성공':'실패'),message);
  if(!success||rank===10)await snap(state+'-'+rank);
  if(city&&rank<10)await page.waitForFunction(()=>!document.querySelector('.lf-run')?.disabled);
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await idle();
  area=await read(place);await idle();item=await read(setup);
  assert.equal(item.price,4);
  expected={slot:0,job,uid:item.uid,id:item.id,rank:3,worn:true,coins:1000,basic:26,high:job==='archer'?0:4,attack:item.attack};
  await rejoin('fixture');await visit();
  for(let target=4;target<=8;target++)await attempt(true,{photo:target===5});
  if(job==='archer'){
   await attempt(false,{short:true});await close();
   assert(await read(()=>{p.gear.forgeHighShards=4;return save()}));expected.high=4;await visit();
  }
  await attempt(false,{cancel:true,photo:true});await attempt(false);
  await close();await rejoin('failed-9');
  await page.setViewportSize(view(width===960?1280:960));await visit();
  await attempt(true);await attempt(true,{photo:true});
  assert(await start().isDisabled());await close();await rejoin('max');
  assert.deepEqual([expected.rank,expected.coins,expected.basic,expected.high],[10,768,0,0]);
  console.log('FORGE',job,area,item.name,JSON.stringify({rank:expected.rank,coins:expected.coins,basic:expected.basic,high:expected.high,shots}));
 }catch(e){
  await snap('error').catch(()=>{});
  console.error('BLOCK',job,String(e).slice(0,520),await read(()=>({map:MAPS[p.map]?.storyId,x:p.x,hp:p.hp,dialog:StoryDialogue.active(),menuOpen,shop:Story.shopAt()?.name,visible:[...document.querySelectorAll('dialog[open]')].map(d=>d.className)})).catch(String),errors);
  throw e;
 }finally{
  fs.writeFileSync(path.join(out,job+'.json'),JSON.stringify({job,area,item,trace,shots,errors},null,2));
  await page.close();
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const list=process.argv.slice(2);for(const job of list.length?list:jobs){
   assert(jobs.includes(job));
   try{await check(browser,job)}catch(e){console.error(e.stack?.slice(0,880));process.exitCode=1}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
