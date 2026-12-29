'use strict';
// Reconstruct the serialized input layouts from before the two Lv.22 skills.
// Two slot activations must agree even though the second load uses version 4.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function check(b,job,version){
 const mage=job==='mage',second=mage?'scholar':'heavyArcher',weapon=mage?'broom':'longbow';
 const first=mage?'magicBolt':'twinShot',added=mage?'lightningChain':'fanShot',n=mage?5:6;
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 const read=(f,a)=>page.evaluate(f,a),wait=ms=>page.waitForTimeout(ms),code='Digit'+n;
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 page.setDefaultTimeout(9500);page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,level:36,c:1,field:0,skills:[first]});await ready();
  await read(({first,added,n,version,code})=>{
   save();const key=characterSlotKey(0),saveData=JSON.parse(localStorage.getItem(key)),player=saveData.p;
   delete player.jobSkills[added];
   const slots=Array(18).fill(null);slots[n+5]=first;slots[13]='job'+n;
   const layout={rows:3,slots,learned:[first]};
   player.desktopQuickbar=layout;player.mobileQuickbar=layout;player.quickbarVersion=1;
   player.bindingVersion=version;player.directKeys=version>=3;
   player.bindings={['job'+n]:code};
   // Install the old data at the next navigation, after the modern slot's pagehide save.
   sessionStorage.setItem('old-test-slot',JSON.stringify([key,saveData]));
  },{first,added,n,version,code});
  await page.addInitScript(()=>{
   const raw=sessionStorage.getItem('old-test-slot');if(!raw)return;
   const [key,data]=JSON.parse(raw);sessionStorage.removeItem('old-test-slot');
   localStorage.setItem(key,JSON.stringify(data));
  });
  for(let pass=1;pass<=2;pass++){
   await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
   await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();await wait(460);
   const state=await read(({first,added,n,code})=>{
    const key=controlOnKey(code),id=activeJobSkills()[n];
    return {key,id,expected:keyboardControl(first),first:p.jobSkills[first],added:p.jobSkills[added],
     layout:[p.desktopQuickbar,p.mobileQuickbar].map(b=>b?[b.slots[n+5],b.slots[13]]:null),level:p.level,career:p.secondJob};
   },{first,added,n,code});
   console.log('KEYSAVE',job,version,pass,JSON.stringify(state));
   assert.equal(state.level,36);assert.equal(state.career,second);assert(state.first>0);assert.equal(state.added,0);
   assert.equal(state.key,version===2?state.expected:'job'+(n+1));
   assert.deepEqual(state.layout,[[first,'job'+(n+1)],[first,'job'+(n+1)]]);
   if(pass===1)assert(await read(()=>save()));
  }
  if(version===2){
   await read(()=>{const old=castJobSkill;window.seenKey=[];
    castJobSkill=function(id,...a){seenKey.push(id);return old.call(this,id,...a)}});
   await page.keyboard.press(code,{delay:35});await wait(275);
   const calls=await read(()=>seenKey);console.log('KEYPRESS',job,code,calls);assert.equal(calls[0],first);
  }
  assert.deepEqual(errors,[]);
 }catch(e){console.error('KEYFAIL',job,version,e.stack,errors);throw e}
 finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const job of ['mage','archer'])for(const version of [2,3,4])try{await check(b,job,version)}catch{process.exitCode=1}}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
