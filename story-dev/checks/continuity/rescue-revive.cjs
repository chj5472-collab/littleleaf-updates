'use strict';
// Fresh context only. After preparing a one-HP save all game input is keyboard
// or the title slot UI. In particular there is no forced death or scene change.
const {prep}=require('./journal-play.cjs');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const game=pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||'rescue-revive');
fs.mkdirSync(out,{recursive:true});
function stage(){
 const b=p.story.journal.finale.books[0],spring=MAPS[Story.ids.finale_0_0].spring;
 b.step=1;b.clues=[];delete b.response;
 p.story.springs.active[spring.id]=true;p.story.springs.last=spring.id;
 const control=keyboardControl('lightningChain'),key=bindings[control]||'KeyJ';
 placeOnKeyboard(control,key);p.hp=1;
 if(!save())throw Error('Cannot prepare a new slot');
 return {key,spring:spring.id,x:spring.x,job:p.secondJob};
}
function inspect(){
 const map=MAPS[p.map],b=p.story.journal.finale.books[0];
 const closest=mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<42).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 return {area:map.storyId,x:p.x,y:p.y,time,hp:p.hp,max:maxHP(),mp:p.mp,level:p.level,
  last:p.story.springs.last,spring:LeafSprings.snapshot(),god:!!Story.god,
  receipt:b.rescue?.[1],marker:LeafFieldRescue.marker(map),points:b.first,dialogue:StoryDialogue.active(),
  near:closest&&{name:closest.name,x:closest.x,y:closest.y,delta:Math.abs(closest.x-p.x),touch:closest.touch}};
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),events=[],errors=[],approach=[];
 page.setDefaultTimeout(16000);page.on('pageerror',err=>errors.push(String(err)));
 const read=()=>page.evaluate(inspect),hold=ms=>page.waitForTimeout(ms),tap=k=>page.keyboard.press(k,{delay:62});
 const note=async(label,picture=true)=>{
  const s=await read();events.push({label,...s});console.log(label,JSON.stringify(s));
  if(picture)await page.screenshot({path:path.join(out,label+'.jpg'),quality:85});return s;
 };
 const waitArea=area=>page.waitForFunction(area=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
  !StoryEvents.active()&&MAPS[p.map].storyId===area&&!document.getElementById('titleStart').getClientRects().length,area);
 const reopen=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await hold(560);await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await waitArea('finale_0_1');
 };
 try{
  await page.goto(game,{waitUntil:'domcontentloaded'});await hold(500);
  await page.evaluate(prep,{job:'mage',second:'druid',weapon:'staff',level:34,c:0,skills:['lightningChain'],field:1});
  const cfg=await page.evaluate(stage);await reopen();
  const keys=await page.evaluate(()=>({right:bindings.right,left:bindings.left,talk:bindings.talk,
   portal:bindings.dropThrough,jump:bindings.jump,ladder:MAPS[p.map].traversal.climbs[0]}));
  const walk=async x=>{
   const s=await read(),d=Math.sign(x-s.x),key=d>0?keys.right:keys.left;
   if(Math.abs(x-s.x)<18)return;
   await page.keyboard.down(key);
   try{await page.waitForFunction(([x,d,area])=>d*(p.x-x)>=-6||MAPS[p.map].storyId!==area,[x,d,s.area])}
   finally{await page.keyboard.up(key)}
   await hold(70);
  };
  let s=await note('01-slot',false);
  assert.equal(s.hp,1);assert(!s.god);assert.equal(s.last,cfg.spring);assert.equal(s.marker.kind,'questNpc');
  await walk(335);await tap(keys.talk);await hold(345);
  for(let i=0;i<35;i++){
   s=await read();if(s.receipt)break;
   if(s.dialogue)await tap(keys.talk);await hold(175);
  }
  await waitArea('finale_0_1');s=await note('02-accepted');
  assert.equal(s.receipt.step,0);assert.equal(s.receipt.points,0);
  await tap(cfg.key);await hold(1180);
  const before=await note('03-before');assert.equal(before.hp,1);assert.equal(before.area,'finale_0_1');
  assert.equal(before.marker.kind,'quest');assert(!before.receipt.done);
  // A second job revives within the damage frame. Observe the approach,
  // the area transition and restored HP instead of waiting for a KO overlay.
  await page.keyboard.down(keys.right);
  try{
   const limit=Date.now()+13500;
   while(Date.now()<limit){
    const v=await read();if(v.area!=='finale_0_1')break;
    approach.push({time:v.time,hp:v.hp,x:v.x,y:v.y,near:v.near});await hold(10);
   }
  }finally{await page.keyboard.up(keys.right)}
  await waitArea('finale_0_0');const revived=await note('04-spring');
  assert(approach.some(r=>r.hp===1&&r.near?.touch>0&&r.near.delta<70),'No sign of approaching a live enemy');
  assert.equal(revived.hp,revived.max);assert.equal(revived.last,cfg.spring);
  assert(Math.abs(revived.x-cfg.x)<18);assert.deepEqual(revived.receipt,before.receipt);
  const gate=await page.evaluate(()=>MAPS[p.map].localLinks.find(e=>e.dir===1).x);
  await walk(gate);await note('05-gate');await tap(keys.portal);
  await waitArea('finale_0_1');
  for(const label of ['06-return','07-rejoined']){
   if(label==='07-rejoined')await reopen();
   const back=await note(label);
   assert.deepEqual(back.receipt,before.receipt);assert.deepEqual(back.marker,before.marker);
   assert.equal(back.points,before.points);
  }
  assert.deepEqual(errors,[]);console.log('PASS rescue revive, spring, portal and reload',cfg);
 }catch(e){
  console.error(e.stack,errors);await note('error').catch(()=>{});process.exitCode=1;
 }finally{
  fs.writeFileSync(path.join(out,'revive.json'),JSON.stringify({events,approach,errors},null,2));await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
