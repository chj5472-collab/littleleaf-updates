'use strict';
// A private test character at a town report. Reject one slot write as the
// quest completes. After staging, all progress and movement use controls.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=process.env.OUTPUT||'road-return';fs.mkdirSync(output,{recursive:true});
function stage(job){
 started=characterCreated=true;activeCharacterSlot=0;custom.name='여울';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.first(job,14))throw Error('F8 first job');
 const [town]=LeafJobChapters.paths[job],j=p.story.journal;
 j.pilgrimage={[town]:{step:12,count:0,seen:[]}};
 p.xp=xpToNextLevel(14)-1;
 loadMap(Story.ids[town]);StoryLedger.session(p,0);if(!save())throw Error('save');
}
function probe(){
 const [key,next]=LeafJobChapters.paths[p.job],j=p.story.journal;
 const saved=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot))).p;
 const goal=LeafJobChapters.active().current(),q=LeafQuestLog.snapshot().quests.find(q=>q.id===goal.id);
 const g=LeafRoads.guidance(),dest=MAPS[Story.ids[next]].name,door=LeafRoads.routeGate(MAPS[Story.ids[next]]);
 return {key,next,here:MAPS[p.map].storyId,x:Math.round(p.x),level:p.level,exp:p.xp,step:j.pilgrimage[key].step,
  stored:[saved.level,saved.xp,saved.story.journal.pilgrimage[key].step],dest,q:q.id,g:g?.slice(0,3),cue:door&&LeafRoads.gateCue(door),
  award:q.reward?.xp,board:document.querySelector('#jrhud .jrmain')?.innerText,down:Story.control('dropThrough')};
}
async function run(b,url,job){
 const t=await b.newPage({viewport:{width:1152,height:648}}),err=[],rows=[];
 t.on('pageerror',e=>err.push(e.message));t.setDefaultTimeout(24000);
 const read=()=>t.evaluate(probe),key=k=>t.keyboard.press(k,{delay:44}),sleep=n=>t.waitForTimeout(n);
 const idle=async()=>{await t.waitForFunction(()=>started&&!Story.paused&&!menuOpen&&!window.leafLoading&&!StoryEvents.active()&&!StoryDialogue.active());await sleep(260)};
 const shot=name=>t.screenshot({path:path.join(output,job+'-'+name+'.jpg'),quality:82});
 const mark=async tag=>{const s=await read();rows.push({tag,...s});console.log('ROAD',job,tag,s.here,s.step,s.level,s.g?.[0],s.board?.split('\n')[2]);return s};
 const join=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle()};
 const walk=async target=>{
  const x=await t.evaluate(()=>p.x),k=x>target?'ArrowLeft':'ArrowRight';
  if(Math.abs(x-target)<14)return;
  await t.keyboard.down(k);
  try{await t.waitForFunction(([left,goal])=>left?p.x<=goal:p.x>=goal,[x>target,target])}finally{await t.keyboard.up(k)}
  await sleep(290);
 };
 async function talk(){
  await key('Space');await t.waitForFunction(()=>StoryDialogue.active()||StoryEvents.active());
  for(let i=0;i<42;i++){
   const [text,scene]=await t.evaluate(()=>[StoryDialogue.active(),StoryEvents.active()]);
   if(text)await key('Space');else if(!scene)break;else await key('Escape');
   await sleep(100);
  }
  await idle();
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(stage,job);await idle();await join();
  const before=await mark('before');assert.equal(before.step,12);assert(before.award>0);
  await walk(1410);
  await t.evaluate(()=>{
   const write=Storage.prototype.setItem,slot=characterSlotKey(activeCharacterSlot),town=LeafJobChapters.paths[p.job][0];
   let blocked=0;
   Storage.prototype.setItem=function(k,v){
    if(k===slot&&JSON.parse(v).p.story.journal.pilgrimage[town]?.step===13){
     blocked++;throw new DOMException('isolated test slot','QuotaExceededError');
    }
    return write.apply(this,arguments);
   };
   window.finishTestWrite=()=>{Storage.prototype.setItem=write;return blocked};
  });
  await talk();const fail=await mark('retry');
  assert((await t.evaluate(()=>finishTestWrite()))>0);await shot('retry');
  assert.deepEqual([fail.level,fail.exp,fail.step],before.stored);assert.deepEqual(fail.stored,before.stored);
  await talk();const ok=await mark('posted');assert.equal(ok.step,13);assert.equal(ok.level,15);
  assert.deepEqual(ok.stored,[15,before.award-1,13]);assert.equal(ok.q,'vow:'+ok.next+':0');
  assert(ok.board.includes('오른쪽 → 포탈 · '+ok.dest));assert.equal(ok.g[0],'right');await shot('posted');
  await join();const loaded=await mark('rejoined');assert.deepEqual(loaded.stored,ok.stored);
  assert.equal(loaded.q,ok.q);
  await walk(loaded.g[2]-35);await sleep(520);
  const door=await mark('portal');assert.equal(door.g[0],'dropThrough');assert(door.board.includes(door.down+' 포탈 · '+door.dest));await shot('portal');
  await key('ArrowDown');await t.waitForFunction(n=>MAPS[p.map].storyId===n,ok.next);await idle();
  const arrival=await mark('arrival');assert.equal(arrival.q,ok.q);assert.equal(arrival.g[0],'talk');
  await walk(1475);await talk();const accept=await mark('accepted');assert.equal(accept.q,'vow:'+ok.next+':1');
  await join();const saved=await mark('resume');assert.equal(saved.q,accept.q);assert.deepEqual(saved.stored,accept.stored);
  assert.deepEqual(err,[]);console.log('HANDOFF_PASS',job,JSON.stringify({from:ok.key,to:ok.next,paid:before.award,target:accept.g?.[1]}));
  fs.writeFileSync(path.join(output,job+'-journey.json'),JSON.stringify({job,rows},null,2)+'\n');
 }catch(e){console.error('HANDOFF_FAIL',job,e.stack,JSON.stringify(await read().catch(String)),err);await shot('fault').catch(()=>{});process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const job of process.argv.slice(2).length?process.argv.slice(2):['mage','archer','fighter'])await run(b,game.url,job)}
 finally{game.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
