'use strict';
const qa=__dirname,out=process.env.OUTPUT||'check-replay';
require('node:fs').mkdirSync(out,{recursive:true});
const {seed}=require(qa+'/pace/rotation-58.cjs'),serve=require(qa+'/serve-game.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-background-networking']});
 const t=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 t.on('pageerror',err=>errors.push(err.stack?.slice(0,300)));t.setDefaultTimeout(16000);
 const wait=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await wait()};
 const stage=async(section,id)=>{
  await t.keyboard.press('F8');await t.locator('#lab-box[open]').waitFor();
  for(const [k,v] of [['job','finale'],['section',section],['stage',id]])if(await t.inputValue('#lab-'+k)!==v)await t.selectOption('#lab-'+k,v);
  await t.click('#lab-jump');await t.waitForTimeout(400);await wait();
 };
 try{
  await t.goto(s.url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,'druid');await wait();
  await t.evaluate(()=>{const a=p.story.journal.finale.books;delete a[0].response;a[1].afterword={step:2,choice:1,deferred:true};save()});
  await rejoin();await stage('lateSide1','late:1:afterword');
  const check=()=>t.evaluate(()=>{const b=p.story.journal.finale.books,v=LeafAfterword.pending(1);return [b[0].response,v?.title,v?.step,MAPS[p.map].storyId]});
  console.log('LETTER',await check());await rejoin();assert.deepEqual(await check(),[undefined,'이름을 실은 배',2,'finale_0_0']);
  await stage('road0','late:0:main:5');await t.keyboard.press('KeyQ');await t.waitForTimeout(400);
  const data=await t.evaluate(()=>{const q=LeafQuestLog.snapshot().quests.find(q=>q.id==='lastleaf:0');return [q.reward,q.description,menuOpen,document.body.innerText.includes('이미 보고한 장')]});
  console.log('REPLAY',JSON.stringify(data));assert.equal(data[0],null);assert(data[3]);assert.deepEqual(errors,[]);console.log('IN_GAME_PASS');
 }catch(e){console.log('FAIL',e.stack,errors,await t.evaluate(()=>[p.map,p.level,p.secondJob,document.body.innerText.slice(-550)]).catch(String));process.exitCode=1}
 finally{await t.screenshot({path:require('node:path').join(out,'replay.jpg'),quality:80});await b.close();s.close()}
})();
