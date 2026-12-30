'use strict';
// Re-enter a saved co-op passage with class training at 19 or 20 of 20.
// The game creates both gates. Approach the entrance via a staged position,
// then use actual Down input and walk to the return exit. No live saves.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'training-path';fs.mkdirSync(out,{recursive:true});
function prepare({c,count}){
 const j=p.story.journal;
 j.finale.chapter=c;j.finale.books.length=c+1;
 const a=j.finale.books[c];
 Object.assign(a,{first:LeafFinale.goal(c,1),step:2,patrols:true,boss:0,last:0,clues:[],
  passage:{...LeafPassage.fresh(),status:'open',seen:true}});
 j.mastery={druidWorldTree:count};
 if(controlOnKey('ArrowDown')!=='dropThrough')placeOnKeyboard('dropThrough','ArrowDown');
 loadMap(Story.ids['finale_'+c+'_1']);
}
function read(){
 const log=LeafQuestLog.snapshot(),id='mastery:druidWorldTree',m=log.quests.find(q=>q.id===id);
 return {map:MAPS[p.map].storyId,x:p.x,y:p.y,count:p.story.journal.mastery.druidWorldTree,
  state:m?.status,track:log.tracked,side:$('questPanel').querySelector('.jrside')?.innerText,
  visible:$('questPanel').open&&!$('questPanel').hidden,stage:LeafPassage.state()?.phase};
}
async function run(b,url,c,count){
 const width=c===4?960:1280,tag=c+'-'+count;
 const page=await b.newPage({viewport:{width,height:width*9/16}}),errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,250)));page.setDefaultTimeout(13000);
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0);await page.waitForTimeout(230)};
 const key=()=>page.keyboard.press('ArrowDown',{delay:60});
 const shot=key=>page.screenshot({path:path.join(out,'path-'+tag+'-'+key+'.jpg'),quality:83});
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,'druid');await idle();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  await page.waitForFunction(()=>$('titleStart').offsetParent===null&&!$('game').inert);
  await page.evaluate(prepare,{c,count});await idle();
  const target=await page.evaluate(()=>{
   const id='mastery:druidWorldTree',snap=LeafQuestLog.snapshot();
   if(!snap.tracked.includes(id))LeafQuestLog.track(id,true,snap.slot);
   const m=MAPS[p.map];TerrainTraversal.detach();
   Object.assign(p,{x:m.width-150,y:GROUND,vx:0,vy:0,dir:1,onGround:true});cam=cameraForPlayer();save();hud();return m.name;
  });
  await key();
  await page.waitForFunction(c=>!window.leafLoading&&MAPS[p.map].storyId==='passage_'+c&&LeafPassage.state()?.phase==='battle',c);
  await idle();const inside=await page.evaluate(read);
  assert.equal(inside.count,count);assert(inside.visible);
  assert.equal(inside.state,count===19?'active':'ready');
  assert(inside.side?.includes('왼쪽 포탈')&&inside.side.includes(target),JSON.stringify(inside));
  assert.equal(inside.side.includes('협력 던전'),count===19);
  assert(inside.side.includes(count===19?'19 / 20':'보고'));
  const rendered=await page.evaluate(()=>{
   const node=$('questPanel').querySelector('.jrside');
   const r=node.getBoundingClientRect();
   const line=node.querySelector('.jrline').getBoundingClientRect(),panel=$('questPanel').getBoundingClientRect();
   const log=$('leaf-hunt-log')?.getBoundingClientRect();
   return {top:r.top,bottom:r.bottom,height:r.height,title:$('titleStart').offsetParent!=null,client:innerHeight,
    countBottom:line.bottom,panelBottom:panel.bottom,logTop:log?.height?log.top:null};
  });
  assert(!rendered.title&&rendered.height>0&&rendered.top>=0&&rendered.top<rendered.client);
  assert(rendered.countBottom<=rendered.panelBottom+1,JSON.stringify(rendered));
  assert(!rendered.logTop||rendered.panelBottom<=rendered.logTop,JSON.stringify(rendered));
  await shot('direction');
  if(inside.x>212){
   await page.keyboard.down('ArrowLeft');try{await page.waitForFunction(()=>p.x<=212)}finally{await page.keyboard.up('ArrowLeft')}
  }
  await key();await page.waitForFunction(c=>!window.leafLoading&&MAPS[p.map].storyId==='finale_'+c+'_1',c);
  await idle();const after=await page.evaluate(read);
  assert.equal(after.count,count);assert(!after.side?.includes('협력 던전'));assert.deepEqual(errors,[]);
  console.log('PATH_PASS',tag,JSON.stringify({inside,rendered,after}));
 }catch(e){
  console.error('PATH_FAIL',tag,e.stack,JSON.stringify(await page.evaluate(read).catch(String)),errors);
  await shot('failure').catch(()=>{});process.exitCode=1;
 }finally{await page.close()}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const c of [4,5])for(const count of [19,20])await run(b,game.url,c,count)}
 finally{await b.close();game.close()}
})();
