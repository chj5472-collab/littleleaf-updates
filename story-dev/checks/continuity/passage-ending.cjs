'use strict';
// Use an isolated post-boss checkpoint. Advance the actual dialogue, credit
// sequence and replay with the keyboard. Do not grant any report reward here.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function exercise(browser,job,kept){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 page.on('pageerror',err=>errors.push(String(err)));
 page.setDefaultTimeout(9000);
 const rejoin=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(510);
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
  await page.waitForFunction(()=>!document.getElementById('titleStart').getClientRects().length);
 };
 const key=()=>page.keyboard.press('Space',{delay:38});
 const balance=()=>page.evaluate(()=>({gold:p.coins,xp:p.xp,done:p.story.journal.finale.ended,step:p.story.journal.finale.books[5].step}));
 async function listen(x){
  await page.evaluate(x=>{
   TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,dir:1,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
  },x);
  await page.waitForTimeout(230);await key();await page.waitForFunction(()=>StoryEvents.active());
  const heard=new Set();let shot=false,credits=false,room=false;
  for(let i=0;i<640;i++){
   const f=await page.evaluate(()=>({
    active:StoryEvents.active(),talking:StoryDialogue.active(),line:document.getElementById('ld-line')?.textContent,
    room:!!document.getElementById('lastleaf-supper'),credit:parseFloat(document.getElementById('lastleaf-credits')?.style.opacity)>0
   }));
   if(!f.active)break;
   if(f.credit){credits=true;assert(!f.room)}
   if(f.talking&&f.line?.includes('집에 가고 싶었어요'))room=f.room;
   if(f.talking){
    if(f.line)heard.add(f.line);
    if(process.env.ENDING_SHOT&&kept&&!shot&&x===600&&f.line?.endsWith('누가 오기로 했니?')){
     shot=true;
     const data=(await page.screenshot({type:'jpeg',quality:72})).toString('base64');
     for(let j=0;j<data.length;j+=3400)console.log('TEAMDRAWtea '+j+' '+data.slice(j,j+3400));
    }
    await key();
   }
   await page.waitForTimeout(133);
  }
  await ready();
  const words=[...heard].join('\n');
  console.log('LISTEN',job,x,credits,words.includes('기억한다고요'),words.includes('작은 잔'),words.includes('다녀왔습니다'));
  assert(credits);assert(room,'No kitchen behind Elina');assert.equal(await page.locator('#lastleaf-supper').count(),0);assert(words.includes('다녀왔습니다'));
  assert.equal(words.includes('작은 잔'),kept);
  if(x===600){
   assert.equal(words.includes('기억한다고요'),kept);
   assert(words.includes('제가 기억할게요.'));
  }
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const [second,weapon,skills]=plans[job];
  await page.evaluate(prep,{job,second,weapon,skills,level:60,c:5,field:0});await ready();
  await page.evaluate(kept=>{
   const {books}=p.story.journal.finale,b=books[5];
   Object.assign(b,{boss:1,step:5,first:300,last:315});
   if(kept){
    books[4].episode={version:1,discovered:true,won:true,state:{extra:true}};
    b.passage={v:1,seen:true,room:3,wave:3,teamwork:7,status:'done'};
   }
   save();hud();
  },kept);
  await rejoin();
  const before=await balance();
  await listen(600);
  const after=await balance();
  assert.equal(after.gold,before.gold+1600);assert.equal(after.step,6);assert(after.done);
  await rejoin();
  assert.deepEqual(await balance(),after);
  if(kept){await listen(265);assert.deepEqual(await balance(),after)}
  assert.deepEqual(errors,[]);console.log('ENDING51 PASS',job,kept);
 }catch(e){
  console.error('ENDING51 FAIL',job,errors,e.stack.slice(0,800));throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox','--allow-file-access-from-files']});
 try{await exercise(b,'mage',true);await exercise(b,'archer',false)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
