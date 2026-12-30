'use strict';
// Prepare a cleared save with unfinished visits and all six notebook pages.
// Verify the saved choices, the medal UI and the epilogue via real key events.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {prep,plans}=require('./journal-play.cjs');
const deferred=process.env.LEAF_DEFERRED==='1';
const url=process.env.LEAF_TEST_URL||require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
async function check(browser,reply){
 const c=5;
 const job=['mage','archer'][reply],[second,weapon,skills]=plans[job];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 page.setDefaultTimeout(12500);
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n);
 const press=async key=>{await page.keyboard.press(key,{delay:40});await wait(110)};
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
 const book=()=>read(c=>p.story.journal.finale.books[c],c);
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();await wait(440);
 };

 const place=async (chapter,x)=>{
  await read(ch=>loadMap(Story.ids['finale_'+ch+'_0']),chapter);await ready();await wait(270);
  await read(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();save();hud()},x);
  await wait(150);
 };
 const post=n=>read(n=>LeafAfterword.pending(n),n);
 const xp=()=>read(()=>[p.level,p.xp,p.coins]);
 const visit=async n=>{
  const here=await post(n);assert(here?.late);const before=await xp();
  await place(n-1,here.x);
  if(deferred&&n===(reply?5:1)){
   assert.equal(here.choice,null);
   const ask=async()=>{
    await press('Space');
    await page.locator('.ls-crossroads').waitFor();
    assert((await page.locator('.ls-crossroads').innerText()).includes('미뤄 둔 답'));
    await wait(400);
   };
   await ask();await press('Escape');await ready();
   assert.equal((await post(n)).choice,null);
   await ask();
   if(reply)await press('ArrowDown');
   if(process.env.OUTPUT)await page.screenshot({path:path.join(process.env.OUTPUT,'deferred-'+n+'.jpg'),quality:80});
   await press('Space');await ready();await reload();
   assert.equal((await post(n)).choice,reply);assert.equal((await post(n)).step,0);
   assert(await read(n=>p.story.journal.finale.books[n-1].response==null,n));
   await place(n-1,(await post(n)).x);
   console.log('DEFERRED_CHOICE',n,reply);
  }
  for(let i=here.step;i<3;i++){
   const mark=await post(n);assert.equal(mark.step,i);
   const d=mark.x-await read(()=>p.x);
   if(Math.abs(d)>30){
    const dir=d>0?'ArrowRight':'ArrowLeft';await page.keyboard.down(dir);
    try{await page.waitForFunction(({x,d})=>(p.x-x)*d>=0,{x:mark.x,d},{timeout:2800})}
    finally{await page.keyboard.up(dir)}
    await wait(140);
   }
   await press('Space');await wait(130);
   if(i===1){
    if(await page.locator('.ls-crossroads').count()){
     const t=await page.locator('.ls-crossroads').innerText();
     await wait(420);if(!t.includes('물통'))await press('ArrowDown');
     await press('Space');await page.locator('.ls-crossroads').waitFor({state:'detached'});
    }
   }else{
    await page.waitForFunction(()=>StoryDialogue.active());
    for(let k=0;k<24&&await read(()=>StoryDialogue.active());k++){await press('Space');await wait(75)}
   }
   await ready();await wait(150);
   assert.equal(await read(n=>p.story.journal.finale.books[n].afterword?.step,n),i+1);
   if(i===0&&n===3){await reload();await place(n-1,(await post(n)).x)}
  }
  assert(!(await post(n)));assert.deepEqual(await xp(),before);
  console.log('VISIT',reply,n,here.title);
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,c,level:60,field:0});await ready();
  await read(({reply,deferred})=>{
   const a=p.story.journal.finale;a.ended=true;
   if(reply===1)a.books[5].escort={v:1,i:3,paid:[0,0,0]};
   a.groves=a.books.map((b,i)=>{
    Object.assign(b,{step:6,boss:1,response:reply,posted:true,clues:[0,1,2]});
    if(deferred&&i===(reply?4:0))delete b.response;
    if(i%2===0&&i>0&&reply===0)b.afterword={choice:reply,step:1};
    return {step:3,claimed:true,reply};
   });
   save();
  },{reply,deferred});
  await reload();
  if(deferred){
   const n=reply?5:1;
   await visit(n);await reload();
   const b=await read(n=>p.story.journal.finale.books[n],n);
   assert.equal(b.afterword.step,3);assert.equal(b.afterword.choice,reply);
   assert.equal(b.afterword.deferred,true);
   assert(await read(n=>p.story.journal.finale.books[n-1].response==null,n));
   assert.deepEqual(errors,[]);
   console.log('DEFERRED_PASS',job,n,JSON.stringify(b.afterword));return;
  }
  for(let n=1;n<=5;n++)await visit(n);
  await place(5,265);
  const old=await xp();
  const prize=page.locator('#leaf-medals article').filter({hasText:'봄을 간직한 사람'});
  await press('KeyY');await page.locator('#leaf-medals[open]').waitFor();
  await prize.locator('.lm-prize button').click();await wait(290);
  assert.equal((await xp())[2]-old[2],1200);
  await press('Escape');await ready();await reload();
  assert.equal((await xp())[2]-old[2],1200);
  await press('KeyY');await prize.waitFor();
  const title=prize.locator('.lm-prize button');
  assert.equal(await title.innerText(),'칭호 장착');await title.click();
  assert.equal(await title.innerText(),'칭호 해제');
  assert.equal((await xp())[2]-old[2],1200);
  await press('Escape');await ready();
  await place(5,265);
  await read(reply=>{
   window.recalled=[];window.goodbye=false;
   const line=document.querySelector('#ld-line');
   const recordScene=new MutationObserver(()=>{const t=line.textContent;
    if(t.includes('두 번씩 인사를'))window.goodbye=true;
    if(t.includes(reply?'이 빵이':'여섯 장'))window.recalled.push(t)});
   recordScene.observe(line,{subtree:true,characterData:true,childList:true});
  },reply);
  await press('Space');let credits=false,line=false;
  for(let k=0;k<250;k++){
   const v=await read(()=>({open:StoryEvents.active(),talk:StoryDialogue.active(),scene:!!document.getElementById('lastleaf-credits'),line:window.recalled.length>0,credits:Number(document.getElementById('lastleaf-credits')?.style.opacity)>.7}));
   line||=v.line;credits||=v.credits;
   if(!v.open&&!v.talk&&!v.scene)break;
   if(v.talk)await press('Space');
   await wait(120);
  }
  assert(credits,'credits');assert(line,'personalized notebook line');assert.equal(await read(()=>window.goodbye),reply===1);await ready();await reload();
  assert(await read(()=>p.story.journal.finale.books.slice(1).every(b=>b.afterword?.step===3)));
  assert.equal(await read(()=>p.achievements.title.id),'pressed-leaves');
  assert.deepEqual(errors,[]);
  console.log('PASS afterword',job,reply,'medal',1200,'credits',credits,'text',line);
 }catch(e){
  console.error('AFTERWORD',reply,errors,await read(()=>[p.map,p.x,p.y,Story.paused,StoryDialogue.active(),menuOpen,document.querySelector('.ls-crossroads')?.innerText,document.body.innerText.slice(-245)]).catch(String));throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const r of await Promise.allSettled([check(browser,0),check(browser,1)]))if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
