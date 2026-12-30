'use strict';
// Fail just the first mining-tool request in an isolated profile.
// Loading a different tool should still work, then the blocked tool retries.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
async function run(){
 const game=await require('./serve-game.cjs')();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(game.url,{waitUntil:'domcontentloaded'});
  let count=0;
  await page.route('**/guild/mine3.webp',route=>++count===1?route.abort('failed'):route.continue());
  const result=await page.evaluate(async()=>{
   const a={job:'mage',hp:120,level:30,x:600,y:GROUND,equipment:{armor:true}};
   const b={...a,job:'archer'};
   custom.gender='female';
   const read=async(actor,kind,tier)=>{
    const state={};let status;
    for(let i=0;i<160;i++){
     status=LeafWorkMotion.fieldStatus(state,actor,kind,tier);
     if(status!=='loading')return status;
     await new Promise(r=>setTimeout(r,25));
    }
    return 'timeout';
   };
   const states=[await read(a,'mine',3),await read(a,'mine',3),await read(b,'explore',2)];
   await new Promise(r=>setTimeout(r,4200));
   states.push(await read(a,'mine',3));
   return states;
  });
  console.log('TOOL_RETRY',count,result);
  assert.deepEqual(errors,[]);assert.equal(count,2);
  assert.deepEqual(result,['failed','failed','ready','ready']);
 }finally{await browser?.close();game.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
