'use strict';
// Two blocked writes in a disposable slot. No runtime files are changed.
// GAME, CHROME, PATROL_OUT as in forge-play.cjs. Pass 'bori' for the village desk.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||'forge-qa');
const jobs=['warrior','mage','archer','fighter'];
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
async function check(browser,role){
 const town=role==='bori',job=town?'warrior':role,city=role==='warrior';
 const page=await browser.newPage({viewport:view(960),deviceScaleFactor:1});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));page.setDefaultTimeout(11000);
 const key=k=>page.keyboard.press(k,{delay:48}),read=(fn,arg)=>page.evaluate(fn,arg);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&p.hp>0);
 const root=page.locator(city?'dialog.ll-shop[open]':'dialog.lfw[open]');
 const click=async b=>{await b.click();await page.mouse.move(15,15)};
 const snap=async label=>{await page.waitForTimeout(165);await page.screenshot({path:path.join(out,role+'-'+label+'.jpg'),quality:88,type:'jpeg'})};
 const text=async t=>assert((await root.innerText()).includes(t),t+' missing '+(await root.innerText()).slice(-275));
 const block=flag=>read(f=>{
  if(f&&!window.__restoreSlot){const ok=save;window.__restoreSlot=()=>{save=ok;delete window.__restoreSlot};save=()=>false}
  if(!f)window.__restoreSlot?.();
 },flag);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await idle();
  await read(place);await idle();
  if(town){
   await read(()=>{
    p.level=15;p.xp=250;const j=p.story.journal;j.windhaven.patrol={stage:9,count:0,paid:[]};
    j.harvest={i:1,kills:0,items:0,sites:[],accepted:false,paid:[250]};
    j.pilgrimage={};p.hp=maxHP();p.mp=maxMP();loadMap(Story.ids.boriyeoul);
    p.story.life={guild:{introduced:true,tools:{mine:1,gather:2,explore:3},wear:{mine:30,gather:6,explore:2},jobs:{mine:{paid:true},gather:{paid:true},explore:{paid:true}}}};
   });
   await idle();
  }
  const item=await read(setup);assert.equal(item.price,4);
  const choice=()=>read(uid=>p.gear.inventory.find(r=>r.uid===uid)?.options,item.uid);
  const now=()=>read(wallet,item.uid);
  assert(await read(uid=>{p.gear.inventory.find(r=>r.uid===uid).options=[{attackPct:1}];return save()},item.uid));
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  await page.waitForFunction(()=>!document.querySelector('#titleStart').getClientRects().length);
  const before=await choice();const counter=await read(town=>{
   const at=town?MAPS[p.map].harvest.forge:MAPS[p.map].shops.find(n=>n.kind==='smith'||n.target==='windhaven_smith');
   Object.assign(p,{x:at.x,y:at.y,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
   if(town?!LeafHarvestMaps.atForge():Story.shopAt()!==at)throw Error('wrong counter');
   const original=Math.random,staged=()=>Math.random===staged?original():.75;
   Math.random=staged;window.__restoreRoll=()=>{Math.random=original;delete window.__restoreRoll};
   return bindings.talk;
  },town);
  if(town)await snap('square');
  await key(counter);
  if(city){
   await page.waitForFunction(()=>StoryDialogue.active());
   for(let n=0;n<7&&await read(()=>StoryDialogue.active());n++){await page.waitForTimeout(175);await key(counter)}
  }
  await root.waitFor();await read(()=>window.__restoreRoll());
  if(city){
   await click(root.locator('.lo-toggle').first());
   await click(root.locator('.lo-piece[aria-label*="'+item.name+'"]').first());
  }else await click(root.locator('.lfw-list button').filter({hasText:item.name}).first());
  const draw=async()=>{
   await click(city?root.locator('.lo-draw'):root.getByRole('button',{name:/^옵션 재설정 ·/}).first());
   await click(page.locator('dialog.lo-confirm[open] .lf-yes'));
   await page.waitForTimeout(250);
  };
  const take=async()=>{await click(root.getByRole('button',{name:'새 옵션 적용',exact:true}));await page.waitForTimeout(210)};
  await block(true);await draw();await text('코인을 돌려드렸어요');
  assert.equal((await now()).coins,1000);assert.deepEqual(await choice(),before);
  await block(false);await draw();assert.equal((await now()).coins,996);
  await block(true);await take();await text('추가 비용 없이');await snap('retry');
  if(!city)assert(await root.locator('section>.lfw-result[role=alert]').evaluate(el=>{
   const box=el.parentElement.getBoundingClientRect(),r=el.getBoundingClientRect();
   return r.top>=box.top&&r.bottom<=box.bottom;
  }));
  assert.equal((await now()).coins,996);assert.deepEqual(await choice(),before);
  await block(false);await take();await text(city?'새 옵션을 적용했어요':'새 옵션 적용 완료');
  const after=await choice();assert.notDeepEqual(after,before);assert.equal((await now()).coins,996);
  if(town){
   await text('보리여울 대장간');
   await click(root.getByRole('button',{name:'보급품',exact:true}));await snap('supplies');
   for(const [kind,cost,wear] of [['mine',0,30],['gather',12,6],['explore',6,2]]){
    const cond=()=>read(k=>LeafGuild.condition(k),kind),b=root.locator('[data-repair="'+kind+'"]');
    const {left,max}=await cond(),coins=(await now()).coins;assert.equal(max-left,wear);
    if(kind==='gather'){
     await block(true);await click(b);await click(root.getByRole('button',{name:'수리 확정'}));
     await text('저장하지 못했어요');assert.equal((await now()).coins,coins);assert.equal((await cond()).left,left);
     await block(false);
    }
    await click(b);await click(root.getByRole('button',{name:'수리 확정'}));
    assert.equal((await cond()).left,max);assert.equal((await now()).coins,coins-cost);
   }
  }
  const expected=await now();assert.equal(expected.coins,town?978:996);
  await key('Escape');await root.waitFor({state:'hidden'});await idle();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  assert.deepEqual(await choice(),after);assert.deepEqual(await now(),expected);
  if(town)assert.deepEqual(await read(()=>[MAPS[p.map].storyId,p.story.journal.harvest.i,...['mine','gather','explore'].map(k=>LeafGuild.condition(k).left)]),['boriyeoul',1,30,60,100]);
  assert.deepEqual(errors,[]);console.log('RETRY',role,JSON.stringify({before,after,expected}));
 }catch(e){
  await snap('fail').catch(()=>{});console.error('BLOCK',role,errors,(await root.count()?await root.innerText():await read(()=>[MAPS[p.map]?.storyId,p.x,menuOpen,Story.paused])).toString().slice(-340));throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const list=process.argv.slice(2);for(const job of list.length?list:jobs){
   assert(jobs.includes(job)||job==='bori');
   try{await check(browser,job)}catch(e){console.error(e.stack?.slice(0,880));process.exitCode=1}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
