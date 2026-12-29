'use strict';
// Inspect damage entering and leaving the gear modifier in an isolated
// real battle. Leave HP, cooldowns, combat timing and damage unmodified.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function fight(browser,cape,bonus){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.setDefaultTimeout(14500);
 page.on('pageerror',e=>errors.push(e.stack.slice(0,315)));
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
 const keys=k=>page.keyboard.press(k,{delay:38});
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job:'mage',second:'yokai',weapon:'orb',level:35,c:0,field:0,skills:['kamaitachi','foxSummon','wisdom']});
  await ready();
  const setup=await page.evaluate(cape=>{
   const f=LeafFirstJob,d=StoryLedger.groundGear(p,0,cape),row=d&&StoryLedger.collectGear(p,0,d);
   if(!row)throw Error('missing '+cape);
   menuOpen='inventory';
   try{if(!f.equip(p,0,'cape',row.uid))throw Error('equip '+cape)}finally{menuOpen=null}
   const id=activeJobSkills().indexOf('kamaitachi');
   placeOnKeyboard('job'+(id+1),'KeyA');
   if(controlOnKey('KeyX')!=='basic')placeOnKeyboard('basic','KeyX');
   save();return [p.jobSkills.kamaitachi,f.load(p).items.cape.id,controlOnKey('KeyA')];
  },cape);
  assert(setup[0]>0);assert.equal(setup[1],cape);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(510);
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
  const id=await page.evaluate(()=>{
   const f=LeafFirstJob,log=window.combatAudit=[];
   window.LeafFirstJob={...f,hit(a,m,kind,amount,basic){
    const out=f.hit(a,m,kind,amount,basic);
    if(amount>0)log.push({kind,basic,ratio:Math.round(out/amount*100),mp:Math.floor(a.mp*100/maxMP())});
    return out;
   }};
   loadMap(Story.ids.finale_0_4);
   return f.load(p).items.cape.id;
  });
  assert.equal(id,cape);await ready();
  await page.keyboard.down('ArrowRight');
  try{await page.waitForFunction(()=>p.x>832)}finally{await page.keyboard.up('ArrowRight')}
  await keys('KeyA');
  await page.waitForFunction(()=>window.combatAudit.length>0);
  await page.waitForTimeout(900);
  const skills=await page.evaluate(()=>window.combatAudit.slice());
  assert(skills.length>0);assert(skills.every(x=>x.ratio===bonus&&x.mp>=70&&!x.basic),JSON.stringify(skills.slice(0,6)));
  await page.waitForFunction(()=>!action&&cool<=0);
  await keys('KeyX');
  await page.waitForFunction(()=>window.combatAudit.some(x=>x.basic&&x.ratio===100));
  assert.deepEqual(errors,[]);
  console.log('MANTLE PASS',id,'kamaitachi',skills[0].ratio,'basic',100);
 }catch(e){
  console.error('MANTLE FAIL',cape,e.stack?.slice(0,440),errors,await page.evaluate(()=>[p.job,p.secondJob,p.x,p.hp,action?.kind,controlOnKey('KeyA'),window.combatAudit?.slice(0,5)]).catch(()=>null));throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox','--allow-file-access-from-files']});
 try{await fight(b,'mantle_unbound',107);await fight(b,'mantle_vowelspring',112)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
