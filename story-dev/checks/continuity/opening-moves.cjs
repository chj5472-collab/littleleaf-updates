'use strict';
// Disposable Lv.30 pre-promotion slot. No game state writes after the initial reload.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {promotions}=require('../../second-play.cjs'),serve=require('./serve-game.cjs'),{fixture}=require('./second-oath.cjs');
const out=path.resolve(process.env.OUTPUT||'opening-moves');fs.mkdirSync(out,{recursive:true});
function inspect(){
 const book=p.story.journal.finale?.books[0],offer=LeafPractice.hint();
 const actions=advancementSkills().filter(id=>JOB_SKILLS[id]?.type==='active'&&p.jobSkills[id]>0).map(id=>{
  const ctrl=keyboardControl(id),key=Object.values(bindings).find(k=>k&&controlOnKey(k)===ctrl);
  return [id,JOB_SKILLS[id].name,key,key&&keyName(key),jobCooldowns[id]||0];
 });
 return {id:p.secondJob,area:MAPS[p.map].storyId,pots:p.potions,hp:p.hp,mp:p.mp,x:Math.round(p.x),
  practice:book?.practice,step:book?.step,actions,offer,main:document.querySelector('#jrhud .jrmain')?.innerText,
  attack:controlOnKey('KeyX'),basic:bindings.attack,toast:$('toast').textContent.slice(0,85)};
}
async function run(browser,url,job,card,id){
 const w=960,t=await browser.newPage({viewport:{width:w,height:540}}),errors=[];
 t.setDefaultTimeout(23000);t.on('pageerror',e=>errors.push(e.stack.slice(0,280)));
 const wait=n=>t.waitForTimeout(n);
 const key=async(k='Space',delay=45)=>{await t.keyboard.press(k,{delay});await wait(110)};
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);
 const shot=tag=>t.screenshot({path:path.join(out,id+'-'+tag+'.jpg'),quality:76});
 async function rejoin(){
  await t.reload({waitUntil:'domcontentloaded'});
  for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(sel);await idle();await wait(220);
 }
 async function travel(x){
  const d=await t.evaluate(x=>x-p.x,x);if(Math.abs(d)<13)return;
  const dir=d>0?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(dir);try{await t.waitForFunction(([x,d])=>d*(p.x-x)>=0,[x,d])}finally{await t.keyboard.up(dir)}
  await wait(205);
 }

 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(fixture,{job,answer:null});await rejoin();
  await travel(await t.evaluate(()=>MAPS[p.map].width/2));await t.waitForFunction(()=>LeafJobChapters.promotionReady()&&!p.vx&&!p.vy);
  await key();await t.waitForFunction(()=>StoryDialogue.active());await key('Escape');
  await t.waitForFunction(()=>menuOpen==='secondJob');await t.click('#choose'+card);
  await t.waitForFunction(()=>p.secondJob&&MAPS[p.map].storyId==='finale_0_0');await idle();await wait(330);
  const start=await t.evaluate(inspect);assert.equal(start.id,id);assert.equal(start.step,0);
  console.log('PROMOTED',id,JSON.stringify(start));assert.match(start.main,/린 만나기/);
  await travel(620);await key();await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());
  await wait(405);await key('Escape');await idle();
  await travel(2040);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');await idle();await wait(470);
  const first=await t.evaluate(inspect);console.log('OFFER',id,JSON.stringify(first));await shot('hint');
  const pick=first.actions.find(([skill,name,k,label])=>k&&first.offer?.heading===label+' · '+name);
  assert(pick,'no usable key in the first practice hint');assert(first.main.includes(first.offer.heading));
  assert(first.main.includes(first.offer.reward));assert(!first.practice);
  const [skill,,code]=pick;
  if(skill==='cardSnap'){
   await t.keyboard.down('ArrowRight');await t.keyboard.down('KeyX');
   try{await t.waitForFunction(()=>mobs.some(m=>m.alive&&m.cardStacks>0),null,{timeout:6500})}
   finally{await t.keyboard.up('KeyX');await t.keyboard.up('ArrowRight')}
  }else await travel(371);
  await t.waitForFunction(()=>cool<=0&&!action&&p.vy===0);
  await key(code,skill==='constellation'?330:60);await wait(550);
  const after=await t.evaluate(inspect);console.log('ATTEMPT',id,JSON.stringify(after));
  assert.equal(after.practice?.skill,skill);assert.equal(after.pots,first.pots+8);assert(!after.offer);await shot('credit');
  await rejoin();const saved=await t.evaluate(inspect);assert.deepEqual(saved.practice,after.practice);assert.equal(saved.pots,after.pots);assert(!saved.offer);
  assert.deepEqual(saved.actions.map(a=>a.slice(0,4)),first.actions.map(a=>a.slice(0,4)));
  assert.deepEqual(errors,[]);console.log('PRACTICE_OK',id,skill,code,first.pots,after.pots,saved.area);
 }catch(e){
  console.log('PRACTICE_FAIL',id,JSON.stringify(String(e.stack).slice(0,450)),JSON.stringify(errors));
  await shot('fail').catch(()=>{});console.log('STATE',id,JSON.stringify(await t.evaluate(inspect).catch(()=>null)));process.exitCode=1;
 }finally{await t.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const args=process.argv.slice(2);let n=0;
  for(const [job,cards] of Object.entries(promotions))for(const [card,id] of Object.entries(cards)){
   if(!args.length||args.includes(job)||args.includes(id)){n++;await run(browser,server.url,job,card,id)}
  }
  assert(n);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});