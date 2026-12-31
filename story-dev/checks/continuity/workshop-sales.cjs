'use strict';
// Run with GAME set to an assembled runtime and optional CHROME. --control omits
// injected failures for a baseline of the same real sale and buyback controls.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const serve=require(require('node:path').join(process.env.CHECKS||__dirname,'serve-game.cjs'));
const control=process.argv.includes('--control');

function seed(){
 started=characterCreated=true;activeCharacterSlot=0;custom.name='가방검수';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second('darkKnight',60))throw Error('Cannot stage level 60');
 p.story.journal.finale={version:1,chapter:5,ended:false,books:Array.from({length:6},(_,i)=>({
  step:i===5?4:6,boss:i===5?0:1,first:i===5?0:300,last:i===5?0:315,
  clues:[0,1,2],patrols:true,response:i%2,posted:true
 }))};
 loadMap(Story.ids.finale_5_0);
 const f=LeafFirstJob,gear=f.craftPool(p,60),hat=gear.find(g=>g.slot==='hat'),next=gear.find(g=>g.slot!=='hat');
 const model=StoryLedger.session(p,0).model,rows=Array.from({length:model.capacity},()=>model.receive(hat.id));
 const drop=model.receive(next.id,true);
 if(!drop.pending||!rows.every(Boolean)||p.gear.collection.includes(next.id))throw Error('Expected a new pending item');
 p.coins=9000;
 if(!save())throw Error('Cannot save fixture');
 return {price:f.offer(hat.id).sell,first:rows[0].uid,second:rows[1].uid,waiting:drop.uid,known:next.id};
}
function snapshot(){
 const view=h=>({coins:h.coins,items:h.gear.inventory.map(r=>[r.uid,r.itemId,!!r.pending,r.enhance,r.options]),
  known:h.gear.collection,grades:h.gear.bestGrades||{}});
 return {live:view(p),disk:view(readCharacterSlot(0,true).p),alert:!!$('leaf-save-warning')};
}
function fault(){
 const slot=characterSlotKey(0),put=Storage.prototype.setItem;
 let attempts=0;
 Storage.prototype.setItem=function(key,value){
  if(this===localStorage&&key===slot){attempts++;throw new DOMException('Blocked slot write','QuotaExceededError')}
  return put.call(this,key,value);
 };
 window.endSaleFault=()=>{Storage.prototype.setItem=put;return attempts};
}
async function run(browser,url,mode){
 const t=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(30000);
 const stable=()=>t.waitForFunction(()=>started&&!Story.paused&&!window.leafLoading&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
 const read=()=>t.evaluate(snapshot),press=k=>t.keyboard.press(k,{delay:45});
 const frame=t.locator('dialog.ll-shop[open]'),forge=frame.locator('dialog.lfw[open]'),receipts=frame.locator('.leaf-buyback button');
 const click=label=>frame.getByRole('button',{name:label,exact:true}).first().click();
 async function rejoin(){
  await t.reload({waitUntil:'domcontentloaded'});
  for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(sel);
  await stable();
 }
 async function shop(){
  await t.evaluate(()=>{TerrainTraversal.detach();Object.assign(p,{x:400,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()});
  await t.waitForTimeout(170);await press('Space');await t.waitForTimeout(200);
  for(let n=0;n<6&&await t.evaluate(()=>StoryDialogue.active());n++)await press('Space');
  await frame.locator('.lm-market').waitFor();
 }
 async function sell(kind){
  await click('장비 관리');await forge.waitFor();
  if(kind==='single'){
   await forge.getByRole('button',{name:/^판매 ·/}).first().click();await click('이 장비 판매 확정');
  }else{
   await forge.locator('.lb-bulk').first().click();
   const list=t.locator('dialog.lb-sale[open]');
   for(const i of [0,1])await list.locator('.lb-sale-row').nth(i).click();
   await list.locator('.lb-sale-ok').click();await list.getByRole('button',{name:'일괄 판매 확정'}).click();
  }
  const state=await read();
  await click('상점');await click('재구매');
  return state;
 }
 async function released(){
  assert(await t.evaluate(()=>window.endSaleFault())>0,'Expected a write to the real save slot');
 }
 function unchanged(before,after){
  assert.deepEqual(after.disk,before.disk,'persistent inventory changed');
  assert.deepEqual(after.live,before.live,'in-memory inventory changed');
 }
 function saved(state){
  assert.equal(state.alert,false);assert.deepEqual(state.live,state.disk);
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});const info=await t.evaluate(seed);await stable();await rejoin();await shop();
  const before=await read();saved(before);
  const {first,second,price,waiting,known}=info,base=before.live.coins;
  const count=state=>state.live.items.length,has=(state,uid)=>state.live.items.some(r=>r[0]===uid);
  const pending=state=>state.live.items.filter(r=>r[2]).map(r=>r[0]);
  assert.equal(count(before),51);assert.deepEqual(pending(before),[waiting]);assert(!before.live.known.includes(known));
  if(!control){
   await t.evaluate(fault);const failed=await sell(mode);
   const n=await receipts.count();await released();
   console.log('SALE_BLOCKED',mode,{coins:failed.live.coins,rows:count(failed),waiting:pending(failed),receipts:n});
   assert(failed.alert);unchanged(before,failed);assert.equal(n,0,'Failed sale issued a receipt');
  }
  // Do not reload before retrying. The same model and row references must remain usable.
  let paid=await sell(mode);saved(paid);
  const qty=mode==='batch'?2:1;
  assert.equal(paid.live.coins,base+qty*price);assert.equal(count(paid),51-qty);
  assert(!has(paid,first));assert.equal(has(paid,second),qty===1);
  assert.deepEqual(pending(paid),[]);assert(has(paid,waiting));assert(paid.live.known.includes(known));
  assert.equal(await receipts.count(),qty);
  if(!control){
   await frame.locator('.lfw-craft').click();
   await t.locator('[data-leaf-panel="inventory"] .life-list:visible').waitFor({timeout:4200});
   assert.equal(await receipts.count(),qty);
   await t.keyboard.press('Escape',{delay:50});
   await t.locator('[data-leaf-panel="inventory"] .life-list:visible').waitFor({state:'hidden'});
   await frame.waitFor({state:'visible',timeout:2600});assert.equal(await receipts.count(),qty);
   unchanged(paid,await read());console.log('WORK_COUNTER',mode,qty);
  }
  if(mode==='single'){
   // The pending item immediately took the free slot. Buying back must cost nothing until a slot opens.
   await receipts.first().click();unchanged(paid,await read());assert.equal(await receipts.count(),1);
   paid=await sell('single');saved(paid);
  }
  assert.equal(await receipts.count(),2);assert.equal(paid.live.coins,base+2*price);
  assert.equal(count(paid),49);assert(!has(paid,first)&&!has(paid,second));
  if(!control){
   await t.evaluate(fault);await receipts.last().click();
   const blocked=await read();await released();assert(blocked.alert);
   unchanged(paid,blocked);assert.equal(await receipts.count(),2,'Failed buyback lost a receipt');
  }
  await receipts.last().click();const bought=await read();saved(bought);
  assert.equal(await receipts.count(),1);assert.equal(bought.live.coins,base+price-Math.ceil(price/10));
  assert.equal(count(bought),50);assert(has(bought,first)&&!has(bought,second)&&has(bought,waiting));
  assert.equal(new Set(bought.live.items.map(r=>r[0])).size,50);
  await receipts.first().click();unchanged(bought,await read());assert.equal(await receipts.count(),1);
  await press('Escape');await frame.waitFor({state:'hidden'});await stable();await rejoin();
  const after=await read();saved(after);unchanged(bought,after);
  await shop();await click('재구매');assert.equal(await receipts.count(),0,'Receipt survived shop close');
  assert.deepEqual(errors,[]);console.log(control?'WORKSHOP_CONTROL_PASS':'WORKSHOP_SAVE_PASS',mode,after.live.coins);
 }finally{await t.close()}
}
(async()=>{
 const server=await serve(),failures=[];let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox']});
  for(const mode of ['single','batch']){
   try{await run(browser,server.url,mode)}catch(e){failures.push(mode);console.error(mode,e)}
  }
  if(failures.length)throw Error('Workshop failures: '+failures.join(', '));
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
