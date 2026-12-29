'use strict';
// Use isolated post-boss saves. Movement, stand, follow-up, undo and report
// use real action bindings. The pilot reads advice without advancing a board.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const keys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',use:'Space'};
async function run(browser,c){
 const job=['mage','archer','fighter','warrior','mage','archer'][c];
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>{errors.push(String(e));console.error('TOWN ERROR',c,e.stack?.slice(0,330))});
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active());
 const press=(code='Space')=>page.keyboard.press(code,{delay:29});
 const state=()=>page.evaluate(c=>{
  const arc=p.story.journal.finale,book=arc.books[c];
  return {step:book.step,coins:p.coins,xp:p.xp,m:book.homeShift,x:p.x,boss:book.boss,ended:arc.ended,paused:Story.paused,level:p.level};
 },c);
 const balance=({level,xp,boss,coins,step})=>({level,xp,boss,coins,step});
 const shot=async name=>{
  if(!process.env.DAY_SHOT&&!process.env.DAY_OUT)return;
  await page.waitForTimeout(290);
  const data=await page.screenshot({type:'jpeg',quality:81});
  if(process.env.DAY_OUT)fs.writeFileSync(path.resolve(process.env.DAY_OUT,name+'.jpg'),data);
  if(process.env.DAY_SHOT&&String(c)===name){
   const pic=data.toString('base64');
   for(let j=0;j<pic.length;j+=3400)console.log('DAYSHOT'+c+' '+j+' '+pic.slice(j,j+3400));
  }
 };
 const rejoin=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(450);
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
  await page.waitForFunction(()=>!document.getElementById('titleStart').getClientRects().length);
 };
 async function visit(board=false){
  await page.waitForTimeout(190);
  await press();await page.waitForFunction(()=>StoryEvents.active()||document.querySelector('#ll-episode'));
  for(let i=0;i<480;i++){
   const [reading,talking,opened]=await page.evaluate(()=>[StoryEvents.active(),StoryDialogue.active(),!!document.querySelector('#ll-episode[open]')]);
   if(opened||!reading)break;
   if(talking)await press();
   await page.waitForTimeout(110);
  }
  if(board)await page.waitForSelector('#ll-episode[open]');
  else await ready();
 }
 const next=async()=>{
  const cmd=await page.evaluate(()=>{
   const {chapter:c,books}=p.story.journal.finale,a=books[c],d=LeafTownDays.scene(c);
   return d.advice(a.homeShift?.state||d.initial({chapter:c,response:a.response}));
  });
  assert(keys[cmd],cmd);await press(keys[cmd]);
 };
 const walk=async(x,dir)=>{
  await page.keyboard.down(dir);
  try{await page.waitForFunction(([x,dir])=>dir==='ArrowLeft'?p.x<=x:p.x>=x,[x,dir])}
  finally{await page.keyboard.up(dir)}
  await page.waitForTimeout(180);
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const [second,weapon,skills]=plans[job];
  await page.evaluate(prep,{job,second,weapon,skills,c,level:35+5*c,field:0});await ready();
  await page.evaluate(c=>{
   const a=p.story.journal.finale.books[c];Object.assign(a,{step:5,boss:1,last:310});
   TerrainTraversal.detach();Object.assign(p,{x:1640,y:GROUND,vx:0,vy:0,dir:1,onGround:true});
   cam=cameraForPlayer();hud();save();
  },c);
  await rejoin();const start=await state();
  await walk(1780,'ArrowRight');assert(Math.abs((await state()).x-1800)<=84);
  await page.waitForFunction(()=>document.querySelector('#jrhud')?.innerText.includes('마을 일손'));
  await shot('site'+c);await visit(true);await press('KeyH');
  assert((await page.innerText('#ll-episode .ep-details [data-kind=hint]')).length>1);
  await shot(String(c));
  await next();const first=(await state()).m.state;
  await next();await press('Backspace');assert.deepEqual((await state()).m.state,first);
  await press('Escape');await ready();await rejoin();assert.deepEqual((await state()).m.state,first);
  await walk(1780,'ArrowRight');await visit(true);let count=1;
  const phases=new Set([0]);
  let edited=false;
  while(count<140){
   const {m}=await state();
   if(m.won)break;
   if(!phases.has(m.state.step)){
    phases.add(m.state.step);if(process.env.DAY_OUT)await shot('stage'+c+'-'+m.state.step);
   }
   if(c<2&&!edited&&m.state.step===2&&await page.evaluate(()=>document.querySelector('#ll-episode .ep-details strong').textContent.includes('빼기')&&document.querySelector('#ll-episode .ep-details strong').textContent.includes('↓ 마지막'))){
    await press('Escape');await ready();await rejoin();await walk(1780,'ArrowRight');await visit(true);
    await press('ArrowDown');assert.notDeepEqual((await state()).m.state,m.state);edited=true;
    console.log('TOWN EDIT PASS',c);
   }
   await next();count++;
  }
  if(c<2)assert(edited);
  const mid=await state();
  assert(mid.m.won);assert(!mid.m.finished);assert.deepEqual(balance(mid),balance(start));
  if(c%2===0){
   await press('Escape');await ready();await rejoin();assert((await state()).m.won);await walk(1780,'ArrowRight');
   await visit();
  }else{
   await press();await page.waitForFunction(()=>StoryEvents.active());
   for(let i=0;i<80&&await page.evaluate(()=>StoryEvents.active());i++){
    if(await page.evaluate(()=>StoryDialogue.active()))await press();
    await page.waitForTimeout(130);
   }
   await ready();
  }
  await rejoin();
  await walk(1780,'ArrowRight');const done=await state();assert(done.m.finished);assert.deepEqual(balance(done),balance(start));await shot("done"+c);
  await visit();assert.deepEqual(await state(),done);
  await walk(677,'ArrowLeft');
  await visit();
  const after=await state();assert.equal(after.step,6);assert.equal(after.ended,c===5);
  assert.equal(after.coins,done.coins+600+200*c);assert.deepEqual(after.m,done.m);
  await rejoin();assert.deepEqual(balance(await state()),balance(after));assert.deepEqual((await state()).m,done.m);
  if(c===5){
   await press();
   const routes=page.locator('#leaf-expedition-routes[open]');
   await routes.waitFor();assert((await routes.innerText()).includes('마을에 남긴 것'));
   await shot('returns');
   const view=await routes.locator('section').evaluate(el=>[el.clientHeight,el.scrollHeight,el.children.length]);
   assert.equal(view[2],6);console.log('TOWN ROUTES',view.join(','));
   assert(view[1]-view[0]<3);
   await routes.getByRole('button',{name:'물안개 종나루 거점 이동'}).click();await ready();
   await page.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0'&&!window.leafLoading);
   assert.equal(await page.evaluate(()=>LeafTownDays.info(0,p.story.journal.finale.books[0]).x),275);
   await walk(283,'ArrowLeft');await shot('west');await visit(true);
   await next();await press('Escape');await ready();
   const older=await page.evaluate(()=>p.story.journal.finale.books[0]);
   assert.equal(older.step,6);assert(older.homeShift.state);assert.deepEqual(balance(await state()),balance(after));
   await rejoin();
   assert.deepEqual(await page.evaluate(()=>p.story.journal.finale.books[0]),older);
   console.log('TOWN RETURN PASS',c,older.homeShift.state.step);
  }
  assert.deepEqual(errors,[]);
  console.log('TOWN PASS',c,job,count,[...phases].join(','),after.coins,after.ended);
 }catch(e){
  console.error('TOWN FAIL',c,job,errors,e.stack?.slice(0,690),JSON.stringify(await state().catch(()=>null))?.slice(0,640));
  await shot('fail'+c).catch(()=>{});throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox','--allow-file-access-from-files']});
 try{for(const c of (process.env.DAY_CHAPTERS||'012345'))await run(b,+c)}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
