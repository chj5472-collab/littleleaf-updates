'use strict';
// Seed four prior receipts, including a partial award. Reposition only for
// interactions and map changes. Play two scenes via H and the displayed keys,
// on either side of the final report. Reload from the title at each boundary.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {prep,plans}=require('./journal-play.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
function inspect(){
 const m=MAPS[p.map],arc=p.story.journal.finale,b=arc.books[5],mark=window.LeafDusk?.marker(m);
 const {dusk,...story}=b;
 return {level:p.level,xp:p.xp,mark:mark?{x:mark.x,y:mark.y,label:mark.label}:null,
  pins:LeafFinale.miniMarkers(m)||[],dusk:dusk||null,stable:{
   map:m.storyId,slot:activeCharacterSlot,job:p.job,second:p.secondJob,chapter:arc.chapter,ended:arc.ended,
   earlier:arc.books.slice(0,5).map(q=>[q.step,q.boss]),story,
   equipment:p.equipment,bag:p.gear?.inventory?.map(it=>it.uid),tools:p.story.life?.guild?.tools||{},coins:p.coins
  }};
}
async function review(browser,url,out){
 const t=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],history=[],hints=[],pixels=[];
 t.setDefaultTimeout(30000);
 t.on('pageerror',e=>{errors.push(e.stack||String(e));console.error('pageerror',e.message)});
 const read=(f,a)=>t.evaluate(f,a),wait=ms=>t.waitForTimeout(ms),state=()=>read(inspect);
 const key=async(k='Space')=>{await t.keyboard.press(k,{delay:32});await wait(80)};
 const idle=async()=>{
  await t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
  await wait(200);
 };
 const shot=async name=>{
  await t.locator('#titleScreen').waitFor({state:'hidden'});
  await t.mouse.move(5,5);await t.screenshot({path:path.join(out,name+'.jpg'),quality:90,timeout:5500});
 };
 const record=async tag=>{
  const s=await state();history.push({tag,...s});console.log('DUSK',tag,'Lv.'+s.level,s.xp,s.dusk?.paid);return s;
 };
 const reopen=async tag=>{
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
  await t.locator('#titleScreen').waitFor({state:'hidden'});await t.locator('#world').waitFor();
  await read(()=>{if(document.querySelector('#game').inert||bindings.talk!=='Space')throw Error('Not in play');immune=120});
  const s=await record(tag);assert.equal(s.stable.map,'finale_5_3');assert.equal(s.stable.slot,0);return s;
 };
 async function approach(){
  await read(()=>{
   const pin=LeafDusk.marker(MAPS[p.map]);if(!pin)throw Error('Practice marker unavailable');
   TerrainTraversal.detach();Object.assign(p,{x:pin.x,y:pin.y,vx:0,vy:0,onGround:true,dir:1});
   immune=120;cam=cameraForPlayer();hud();
  });await wait(320);
 }
 const board=t.locator('#ll-episode[open]'),note=board.locator('.ep-details [role=status]');
 async function advance(tag,opening,allowDirect=false){
  let spoke=false;
  for(let n=0;n<74;n++){
   const a=await read(()=>({board:!!document.querySelector('#ll-episode[open]'),talk:StoryDialogue.active(),
    busy:StoryEvents.active()||Story.paused||menuOpen||window.leafLoading}));
   if(opening&&a.board||!opening&&!a.board&&!a.talk&&!a.busy){
    assert(spoke||allowDirect,'No dialogue '+tag);return;
   }
   if(a.talk){
    if(!spoke){await wait(190);await shot(tag+'-dialogue');spoke=true}
    await key();
   }
   await wait(a.talk?74:95);
  }
  throw Error('Unfinished dialogue '+tag);
 }
 async function start(tag,resume=false){
  await approach();await key();await advance(tag+'-in',true,resume);await board.waitFor();
  assert.equal(await board.getAttribute('data-chapter'),'5');assert.equal(await board.getAttribute('data-won'),'false');
  await wait(335);await shot(tag+'-open');
  // The keyboard and DOM can work even when a bad canvas argument hides all
  // the sprites and labels. Check the bright instruction on the dark top bar.
  const textPixels=await board.locator('canvas[width="960"]').evaluate(el=>{
   const a=el.getContext('2d').getImageData(236,5,480,40).data;
   let n=0;
   for(let i=0;i<a.length;i+=4)if(a[i]>180&&a[i+1]>170&&a[i+2]>115)n++;
   return n;
  });
  pixels.push({tag,textPixels});assert(textPixels>55,'Missing canvas directions on '+tag);
 }
 async function hint(){
  await key('KeyH');await board.locator('.ep-details [data-kind=hint]').waitFor();
  const text=(await note.innerText()).trim();
  const lateral=text.match(/(왼쪽|오른쪽)\s*(\d+)\s*칸/);
  assert(lateral||text.includes('제자리'),text);
  assert(/뛰기|걷기/.test(text),text);
  return {text,arrow:lateral?.[1]==='왼쪽'?'ArrowLeft':'ArrowRight',steps:lateral?Number(lateral[2]):0,jump:text.includes('뛰기')};
 }
 async function solve(i){
  const tag='practice-'+(i+1);await start(tag);
  for(let n=0;n<14;n++){
   if(await board.getAttribute('data-won')==='true')break;
   const step=await board.getAttribute('data-step'),move=await hint();
   hints.push({tag,step,...move});assert(move.steps<=20,move.text);
   if(n===0){await wait(200);await shot(tag+'-hint')}
   for(let j=0;j<move.steps;j++)await key(move.arrow);
   if(move.jump){
    if(i===5&&n===1){
     await t.keyboard.press('ArrowUp',{delay:32});await wait(350);await shot(tag+'-air');
     assert.equal((await state()).dusk.episode.state.jump,true,'Expected a raised jump pose');
    }else await key('ArrowUp');
   }
   await key();await wait(120);
   assert(await board.getAttribute('data-won')==='true'||await board.getAttribute('data-step')!==step,
    tag+' '+step+' '+move.text+' → '+await note.innerText());
  }
  await t.locator('#ll-episode[open][data-won="true"]').waitFor({timeout:2000});await wait(370);await shot(tag+'-won');
  const won=await state();assert(won.dusk.episode.won);assert.equal(won.level,60);
  await key();await advance(tag+'-out',false);await idle();
  const paid=await record(tag);assert.equal(paid.dusk.i,i+1);
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  const [second,weapon,skills]=plans.warrior;

  await read(prep,{job:'warrior',second,weapon,skills,c:5,level:60,field:3});await idle();
  await read(()=>{
   const b=p.story.journal.finale.books[5];
   Object.assign(b,{step:5,last:190,boss:1,dusk:{v:1,i:4,paid:[1655,1655,1655,.5]}});
   immune=120;hud();save();
  });
  const initial=await reopen('step5');assert.match(initial.mark.label,/회상.*5\/6/);await solve(4);
  await read(()=>loadMap(Story.ids.finale_5_0));await idle();
  await read(()=>{
   TerrainTraversal.detach();Object.assign(p,{x:650,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
  });
  await key();const credits=t.locator('#lastleaf-credits');await credits.waitFor({state:'attached'});
  await key('Escape');await credits.waitFor({state:'detached'});await idle();
  await read(()=>{p.x=650;cam=cameraForPlayer()});await key();
  const box=t.locator('#leaf-expedition-routes[open]');await box.waitFor();
  const memory=box.locator('small').filter({hasText:'해가 지는 쪽'});await memory.scrollIntoViewIfNeeded();
  assert.match(await memory.innerText(),/첫 잎의 다리.*6\/6/);
  await shot('route');await key('Escape');await idle();
  await read(()=>loadMap(Story.ids.finale_5_3));await idle();await read(()=>{immune=120;save()});
  const ready=await reopen('step6');assert.match(ready.mark.label,/회상.*6\/6/);await solve(5);
  const final=await reopen('complete');assert.equal(final.mark,null);
  assert.deepEqual(final.dusk.paid,[1655,1655,1655,.5,0,0]);
  assert.equal(final.xp,0);assert.equal(final.level,60);
  assert(!final.pins.some(m=>m.name?.includes('해가 지는 쪽')));
  assert.equal(final.stable.coins,2300);assert.equal(final.stable.ended,true);assert.equal(final.stable.story.step,6);
  assert.deepEqual(errors,[]);console.log('MEMORY PASS',final.dusk);
 }catch(e){
  console.error('DUSK FAIL',await state().catch(()=>null),await board.innerText({timeout:550}).catch(()=>''));
  await t.screenshot({path:path.join(out,'failure.jpg'),quality:88,timeout:3500}).catch(()=>{});throw e;
 }finally{
  fs.writeFileSync(path.join(out,'dusk-memory-log.json'),JSON.stringify({history,hints,pixels,errors},null,2));await t.close();
 }
}
async function main(){
 const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-dusk-memory-'));
 fs.mkdirSync(out,{recursive:true});console.log('Output',out);
 const server=await serve();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
  await review(browser,server.url,out);
 }finally{await browser?.close();server.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
