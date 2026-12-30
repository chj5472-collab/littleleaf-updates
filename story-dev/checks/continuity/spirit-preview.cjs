'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const serve=require('./serve-game.cjs');
// Disposable Lv.35 slot with four fixed items. No claim rate or farming-time assertions.
const path=require('node:path'),out=process.env.OUTPUT||'spirit';
require('node:fs').mkdirSync(out,{recursive:true});
function stage(id){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='별';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,35))throw Error('second '+id);
 p.stats.spirit=1;
 const model=StoryLedger.session(p,0).model;
 const first=LeafFirstJob,pool=first.craftPool(p,35);
 for(const it of pool.filter(it=>['weapon','pants','gloves','boots'].includes(it.slot))){
  const row=model.receive(it.id);
  if(!row)throw Error('no received');
  (p.gear.firstEquipped??={})[it.slot]=row.uid;
 }
 first.changed(p);
 if(!save())throw Error('save');
}
function stats(){
 const row=[...document.querySelectorAll('.stat-allocation')].find(el=>el.textContent.includes('정신'));
 return {job:p.secondJob,mp:maxMP(),preview:row?.querySelector('small').textContent,spirit:p.stats.spirit,attack:basicPower(),set:LeafFirstJob.load(p).counts,
  weapon:p.equipment.weapon,book:document.querySelector('.ll-effects .ll-effect-number')?.textContent,bonus:StoryLedger.inspect(p,0),level:p.level}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  for(const id of ['druid','scholar','yokai','elementalMaster']){
   const t=await b.newPage({viewport:{width:1280,height:720}}),errs=[];
   t.setDefaultTimeout(13000);
   t.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
   try{
    await t.goto(game.url,{waitUntil:'domcontentloaded'});await t.evaluate(stage,id);await t.waitForFunction(()=>started&&!window.leafLoading);
    await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
    await t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0);
    await t.keyboard.press('KeyO',{delay:55});await t.waitForSelector('.ll-effects');
    const before=await t.evaluate(stats);
    await t.locator('button[aria-label="정신 1포인트 투자"]').scrollIntoViewIfNeeded();
    await t.screenshot({path:path.join(out,id+'.jpg'),quality:80});
    await t.locator('button[aria-label="정신 1포인트 투자"]').click();
    await t.waitForTimeout(150);const after=await t.evaluate(stats);
    console.log('RESULT',id,JSON.stringify(before),JSON.stringify(after),errs);
    {
     assert.deepEqual(errs,[]);assert.equal(before.book,'+'+before.bonus.book+'%');assert.equal(before.preview,'최대 MP '+before.mp+' → '+after.mp);
    }
   }catch(e){await t.screenshot({path:path.join(out,id+'-error.jpg'),quality:80});throw e}finally{await t.close()}
  }
 }finally{game.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
