'use strict';
// Deterministic equipment fixture. No edits to the saved or live loadout after
// opening the menu. Verify two breakpoints, a failed save and a same-copy retry.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const serve=require('./serve-game.cjs');
function seed(){
 started=characterCreated=true;activeCharacterSlot=0;custom.name='하랑';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second('darkKnight',60))throw Error('second');
 const F=LeafFirstJob,random=Math.random;
 let uid;
 try{
  const get=item=>StoryLedger.collectGear(p,0,StoryLedger.groundGear(p,0,item.id,false,1));
  Math.random=()=>.01;
  StoryLedger.session(p,0);p.gear.firstEquipped={};
  for(const it of F.craftPool(p,55))p.gear.firstEquipped[it.slot]=get(it).uid;
  const next=F.craftPool(p,60).find(it=>it.slot==='weapon');
  Math.random=()=>.9999;uid=get(next).uid;
 }finally{Math.random=random}
 F.changed(p,true);p.hp=maxHP();p.mp=maxMP();
 if(!save())throw Error('prep');
 return uid;
}
function stats(){
 const hero=readCharacterSlot(0,true).p;
 return {disk:hero.gear.firstEquipped.weapon,live:p.gear.firstEquipped.weapon,
  attack:LeafFirstJob.stat(p,'attackFlat'),boss:LeafFirstJob.stat(p,'boss'),hp:p.hp,mp:p.mp,
  kit:p.equipment.weapon,stored:hero.equipment.weapon};
}
function block(){
 const name=characterSlotKey(0),old=Storage.prototype.setItem;
 Storage.prototype.setItem=function(key,item){
  if(this===localStorage&&key===name){Storage.prototype.setItem=old;window.blocked=true;throw Error('directed failure')}
  return old.call(this,key,item);
 };
}
async function run(browser,url,width){
 const page=await browser.newPage({viewport:{width,height:width*9/16}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 const key=k=>page.keyboard.press(k,{delay:40}),read=()=>page.evaluate(stats);
 const save=async label=>{if(!process.env.OUTPUT)return;fs.mkdirSync(process.env.OUTPUT,{recursive:true});
  await page.mouse.move(15,15);await page.waitForTimeout(140);await page.screenshot({path:path.join(process.env.OUTPUT,label+'-'+width+'.jpg'),quality:87})};
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);
 async function join(){
  await page.reload({waitUntil:'domcontentloaded'});
  for(const s of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(s);
  await idle();await page.waitForTimeout(290);
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});const uid=await page.evaluate(seed);
  await idle();await join();
  const before=await read();assert.equal(before.boss,10);assert.equal(before.live,before.disk);
  await key('KeyO');await page.locator('.ljb-slot[data-slot="weapon"]:visible').click();
  const box=page.locator('.ljb-compare[open]'),commit=box.locator('.ljb-actions .ljb-confirm');
  const choose=title=>box.locator('.ljb-choice').filter({hasText:title}).first().click();
  await choose('무기 해제');assert.match(await box.locator('.ljb-outcome').innerText(),/7세트.*해제/);
  await choose('마지막 잎새의 대검');const delta=await box.locator('.ljb-outcome').innerText();
  assert.match(delta,/7세트.*해제/);assert.match(delta,/보스 피해 \+10%/);assert.match(delta,/49 → 60/);
  assert.deepEqual(await read(),before);
  const layout=await box.evaluate(n=>{
   const rect=x=>n.querySelector(x).getBoundingClientRect(),l=rect('.ljb-options'),r=rect('.ljb-dialog-msg'),a=rect('.ljb-actions');
   const changed=rect('.ljb-outcome');
   return l.right<=r.left&&r.bottom<=a.top+1&&changed.bottom<=r.bottom+1&&a.bottom<=innerHeight&&n.scrollWidth<=n.clientWidth+1;
  });
  assert(layout);await save('compare');
  await page.evaluate(block);await commit.click();await page.waitForFunction(()=>window.blocked);
  assert.deepEqual(await read(),before);assert(await box.isVisible());
  await choose('마지막 잎새의 대검');await commit.click();await box.waitFor({state:'hidden'});
  const after=await read();assert.equal(after.live,uid);assert.equal(after.disk,uid);assert.equal(after.attack,60);assert.equal(after.boss,0);
  await key('Escape');await idle();await join();
  assert.deepEqual(await read(),after);
  await key('KeyO');await page.locator('.ljb-slot[data-slot="weapon"]:visible').click();
  await choose('새벽의 불꽃');
  assert.match(await box.locator('.ljb-outcome').innerText(),/7세트.*활성/);await save('restore-set');
  await commit.click();await box.waitFor({state:'hidden'});assert.deepEqual(await read(),before);
  assert.deepEqual(errors,[]);console.log('SWAP_PASS',width,JSON.stringify({delta,before,after}));
 }catch(e){await save('swap-error');throw e}finally{await page.close()}
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox']});
 try{for(const width of [960,1280])await run(browser,host.url,width)}
 finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
