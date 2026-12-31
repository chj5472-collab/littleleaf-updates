'use strict';
// Stage an isolated, completed chapter, then resolve the last optional walk with arrows.
// Only the starting ledger and the two approaches below are staged.
const {plans,prep}=require('./journal-play.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const serve=require('./serve-game.cjs'),out=path.resolve(process.env.OUTPUT||'last-walk');
fs.mkdirSync(out,{recursive:true});
const route='←↓←←←↑→↑→↑→→↓→→↑↑↑←←↓→↓←←←↑→',keys={'←':'ArrowLeft','→':'ArrowRight','↑':'ArrowUp','↓':'ArrowDown'};
async function check(browser,url,width){
 const job='archer',[second,weapon,skills]=plans[job],errors=[];
 const page=await browser.newPage({viewport:{width,height:width*9/16}});page.setDefaultTimeout(14000);
 page.on('pageerror',e=>errors.push(e.message));
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n),until=fn=>page.waitForFunction(fn);
 const idle=()=>until(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
 const key=(code='Space')=>page.keyboard.press(code,{delay:42});
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();await wait(280);
 }
 const capture=name=>page.screenshot({path:path.join(out,width+'-'+name+'.jpg'),quality:76});
 async function approach(stage){
  await read(n=>{const k=Story.ids['finale_5_'+n];if(p.map!==k)loadMap(k)},stage);
  await idle();
  await read(n=>{
   const field=MAPS[p.map],x=n?LeafEscort.marker(field).x-36:650;
   TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});
   cam=cameraForPlayer();save();hud();
  },stage);
  await wait(200);
 }
 const pins=()=>read(()=>LeafFinale.miniMarkers().map(q=>[q.x,q.name]));
 const panel=page.locator('#leaf-expedition-routes[open]'),row=panel.locator('section > div').last();
 async function directory(done){
  await approach(0);
  const town=await pins();
  assert.equal(town.filter(([x])=>x===650).length,1);
  assert(town.some(([x,name])=>x===650&&name.includes('거점·심층 안내')));
  assert(town.some(([x,name])=>x===265&&name==='에필로그 다시 보기'));
  await key();await panel.waitFor();await row.scrollIntoViewIfNeeded();await wait(270);
  const all=await panel.innerText(),text=await row.innerText(),pending=await panel.locator('section small').filter({hasText:'기록 속 아이'}).allTextContents();
  const place=await read(()=>LastLeaf.rows[5].places[3]);
  console.log('INDEX',width,done,pending,JSON.stringify(text));
  assert(all.includes(done?'18/18':'17/18'));
  assert.equal(pending.length,done?0:1);
  if(!done)assert(text.includes(place+' 입구 쪽 지상 · 기록 속 아이 · 두 길, 한 걸음 3/3'));
  await capture(done?'complete':'unfinished');
 }
 async function dialogue(toBoard){
  for(let i=0;i<95;i++){
   const [talk,board,busy]=await read(()=>[StoryDialogue.active(),!!document.querySelector('#ll-episode[open]'),Story.paused||StoryEvents.active()]);
   if(toBoard?board:!talk&&!board&&!busy)return;
   if(talk)await key();await wait(120);
  }
  throw Error('No walk or closing scene');
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,level:60,c:5,field:0});await idle();
  assert(!(await pins()).some(([,s])=>/에필로그|거점·심층 안내/.test(s)));
  await read(()=>{
   const s=p.story.journal.finale;s.ended=true;
   s.books.forEach((b,i)=>{
    const n=i===5?2:3;
    Object.assign(b,{step:6,boss:1,posted:true,escort:{v:1,i:n,paid:Array(n).fill(0)}});
   });save();
  });
  await reload();await directory(false);await key('Escape');await idle();
  await approach(3);assert((await pins()).some(([,s])=>s.includes('두 길, 한 걸음 3/3')));
  await key();await wait(160);await dialogue(true);await wait(250);await capture('walk');
  for(const v of route)await key(keys[v]);
  await until(()=>p.story.journal.finale.books[5].escort.episode.won);
  await key();await wait(200);await dialogue(false);await idle();
  await reload();
  const review=await read(()=>[p.level,p.xp,p.story.journal.finale.books[5].escort,LeafEscort.finished(p.story.journal.finale.books[5])]);
  assert.deepEqual(review,[60,0,{v:1,i:3,paid:[0,0,0]},true]);
  assert(!(await pins()).some(([,s])=>s.includes('두 길, 한 걸음')));
  await directory(true);await row.getByRole('button',{name:/심층 입구 이동/}).click();await idle();await wait(180);
  const end=await pins();
  assert(end.some(([x,s])=>x===1270&&s==='심층 도전'));assert(end.some(([x,s])=>x===1010&&s==='수호자 재도전'));
  await key();await until(()=>mobs.some(m=>m.deep&&m.alive));
  assert(!(await pins()).some(([,s])=>/심층 도전|수호자 재도전|귀환 ·/.test(s)));
  assert.deepEqual(errors,[]);console.log('LAST_WALK_PASS',width,JSON.stringify(review),JSON.stringify(end));
 }catch(e){
  console.log('WALK_FAIL',width,e.stack.slice(0,310),errors);await capture('fail').catch(()=>{});process.exitCode=1;
 }finally{await page.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const width of [960,1280])await check(browser,server.url,width)}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
