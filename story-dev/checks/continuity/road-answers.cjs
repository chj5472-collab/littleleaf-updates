'use strict';
// Isolated save at boss defeat. Only the fight, travel to the speaking spot
// and the jump to a later expedition book are staged. Space and arrow keys
// go through the real story UI including the in-game assist and town choice.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),serve=require('./serve-game.cjs');
const {prep,skills}=require('./village-offers.cjs');
const out=path.resolve(process.env.OUTPUT||'answer-proof');
fs.mkdirSync(out,{recursive:true});
const cases=[
 ['mage','vowelspring',3,0,'druid',4],
 ['archer','nightpine',3,1,'shadowArcher',1],
 ['fighter','cinderpit',2,1,'qigong',3],
 ['warrior','dawnwall',0,0,'darkKnight',3]
];
function position(x){
 TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true,dir:1});
 immune=90;cam=cameraForPlayer();
}
function line(){
 const e=document.querySelector('#ld-line'),name=document.querySelector('#ld-name'),face=document.querySelector('.ld-portrait');
 if(!StoryDialogue.active()||!e?.getClientRects().length)return;
 return {speaker:name.innerText,hero:!!name.closest('.ld-right'),text:e.innerText,portrait:face.dataset.face,
  art:face.style.backgroundImage!=='none',expression:face.dataset.expression,
  overflow:e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2,
  full:document.querySelector('.ld-next span')?.textContent!=='바로 보기'};
}

function stage({key,c}){
 const j=p.story.journal;
 j.pilgrimage[key]={step:11,count:1,seen:[]};
 p.level=p.job==='warrior'?29:14+5*c;p.xp=0;
 p.hp=maxHP();p.mp=maxMP();
 const q=LeafJobChapters.active().current();
 if(q.id!=='vow:'+key+':11')throw Error(q.id);
 loadMap(Story.ids[q.map]);StoryLedger.session(p,0);immune=90;
 if(!save())throw Error('temporary slot save failed');
}
function later({second,n}){
 if(!LeafCareerLab.second(second,35+5*n))throw Error('second job');
 const books=Array.from({length:n+1},(_,i)=>({step:i===n?5:6,boss:1,first:300,last:315,clues:[0,1,2],patrols:true,response:i%2,posted:true}));
 p.story.journal.finale={version:1,chapter:n,books,ended:false};
 loadMap(Story.ids['finale_'+n+'_0']);p.x=650;p.y=GROUND;
 StoryLedger.session(p,0);if(!save())throw Error('failed to save');
}
function state(key){
 const j=p.story.journal,v=j.pilgrimage?.[key],scene=document.querySelector('.ls-crossroads');
 return {slot:activeCharacterSlot,map:MAPS[p.map].storyId,hero:custom.name,job:p.job,second:p.secondJob,
  step:v?.step,pick:v?.reunion?.pick,answer:j.roadAnswers?.[key],phase:LeafReunion.field()?.phase,
  x:p.x,level:p.level,xp:p.xp,chapter:j.finale?.chapter,late:j.finale?.books?.[j.finale.chapter]?.step,
  playing:StoryEvents.active(),choice:scene?.innerText?.slice(-120),text:document.querySelector('#ld-line')?.innerText};
}
async function run(browser,url,[job,key,c,pick,second,n]){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],keys=[],speech=[];
 page.setDefaultTimeout(22000);
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n),snap=()=>read(state,key);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&!LeafEpisodes.active());
 const press=(k='Space')=>{keys.push(k);return page.keyboard.press(k,{delay:40})};
 const shot=id=>page.screenshot({path:path.join(out,job+'-'+id+'.jpg'),quality:88});
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();await wait(340);
  assert.equal((await snap()).slot,0);
 };
 async function visit(id,select,expect=[]){
  await idle();await wait(240);await press();
  await page.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());
  const lines=[];let chosen=false;
  for(let i=0;i<550;i++){
   await wait(110);
   const [talk,open,active]=await read(()=>[StoryDialogue.active(),!!document.querySelector('.ls-crossroads button')?.getClientRects().length,StoryEvents.active()]);
   if(open){
    assert(!chosen&&select!=null,'unexpected choice during '+id);
    // sequence.js ignores confirmations in the 350 ms after opening.
    await wait(470);
    if(select)await press('ArrowDown');
    assert.equal(await read(()=>[...document.querySelectorAll('.ls-crossroads button')].indexOf(document.activeElement)),select);
    await wait(130);await press();chosen=true;await wait(260);continue;
   }
   if(talk){
    const v=await read(line);
    if(v?.full&&v.text){
     lines.push(v.text);speech.push({id,...v});
     if(expect.includes(v.text)){
      if(n===4&&id==='late'){
       const visit=await read(()=>({hero:p.x,leon:StoryActors.minimapEntries().filter(e=>e.name==='레온')}));
       assert.equal(visit.leon.length,1,JSON.stringify(visit));
       assert((visit.hero-650)*(visit.leon[0].x-650)<0,JSON.stringify(visit));
       console.log('LEON_REPORT',JSON.stringify(visit));
      }
      await shot(id+'-'+expect.indexOf(v.text));
      assert(v.art&&!v.overflow,JSON.stringify(v));
      console.log('ANSWER_LINE',job,id,v.speaker,v.text);
     }
    }
    await press();
    // Wait for the line to change or the typewriter to finish before reading again.
    if(v?.full)await wait(85);
   }else if(!active){
    await wait(230);
    if(await read(()=>!StoryEvents.active()&&!StoryDialogue.active()))break;
   }
  }
  await idle();
  if(select!=null)assert(chosen,id+' missing choice');
  for(const text of expect)assert(lines.includes(text),JSON.stringify({job,id,text,lines}));
 }
 try{
  const [weapon,id]=skills[job];
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,weapon,id,c});await idle();await read(stage,{key,c});await idle();
  await read(position,965);await wait(300);
  assert.equal((await snap()).phase,'intro');
  await visit('choice',pick);
  assert.equal((await snap()).pick,pick);
  await read(position,965);await visit('assist',1);
  assert.equal((await snap()).step,12);
  assert.equal((await snap()).answer,pick);
  await reload();
  const before=await snap();assert.equal(before.answer,pick);
  const [x,down]=await read(()=>[LeafRoads.guidance()[2],bindings.dropThrough]);
  assert(Number.isFinite(x));await read(position,x);await wait(210);await press(down||'ArrowDown');
  await page.waitForFunction(k=>MAPS[p.map].storyId===k&&!window.leafLoading,key);await idle();
  const center=await read(()=>MAPS[p.map].width/2);await read(position,center-74);
  const home=await read(key=>LeafRoadVoices[key].close.map((_,i)=>LeafRoadAnswers.report(p.story.journal,key,i)).filter(Boolean),key);
  // The east gate report has no village work prompt. The other three
  // leads offer a separate optional activity after the main dialogue.
  assert.equal(home.length,1);await visit('home',job==='warrior'?null:1,home);
  assert.equal((await snap()).step,13);
  await read(later,{second,n});await idle();await reload();
  const after=await snap();assert.equal(after.answer,pick);assert.equal(after.second,second);
  assert.equal(after.late,5);
  const echo=await read(n=>LastLeaf.lines(LeafRoadAnswers.expedition(p.story.journal,p.job,n)).map(v=>v.line),n);
  assert.equal(echo.length,2);
  const countLeon=()=>read(()=>StoryActors.minimapEntries().filter(e=>e.name==='레온').length);
  if(n===4)assert.equal(await countLeon(),0);
  await read(position,660);await visit('late',null,echo);
  if(n===4){await wait(240);assert.equal(await countLeon(),0)}
  assert.equal(await read(n=>p.story.journal.finale.books[n].step,n),6);
  assert.deepEqual(errors,[]);
  console.log('ANSWER_PASS',job,key,pick,before.map,after.map,second,keys.length,speech.length);
 }catch(e){
  console.error('ANSWER_FAIL',job,String(e).slice(0,1100),JSON.stringify(await snap().catch(()=>null)),JSON.stringify(errors).slice(0,420));
  await shot('problem').catch(()=>{});throw e;
 }finally{
  fs.writeFileSync(path.join(out,job+'.json'),JSON.stringify({job,key,pick,second,n,speech,keys,errors},null,2)+'\n');
  await page.close();
 }
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const queue=cases.slice(),failed=[];
  await Promise.all([0,1].map(async()=>{while(queue.length){
   const row=queue.shift();
   try{await run(browser,host.url,row)}catch(e){failed.push(e)}
  }}));
  if(failed.length)throw failed[0];
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
