'use strict';
// GAME=/assembled/dist CHROME=/path/to/chromium PATROL_OUT=/tmp/dusk node checks/continuity/dusk-play.cjs
// A fresh browser stages an older final-bridge save. All progression from
// the title onwards uses normal keyboard inputs and the displayed hints.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {prep,plans}=require('./journal-play.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const title='해가 지는 쪽',pay=1655;
function stage(){
 const arc=p.story.journal.finale,b=arc.books[5];
 Object.assign(b,{step:4,first:145,last:190,clues:[0,1,2],response:0,patrols:true,trail:[0,130,0,178]});
 for(const r of arc.books.slice(0,5))Object.assign(r,{step:6,boss:1});
 delete b.dusk;p.xp=0;immune=120;hud();
 if(!save())throw Error('Could not write test slot');
}
function inspect(){
 const m=MAPS[p.map],arc=p.story.journal.finale,b=arc.books[5],mark=window.LeafDusk?.marker(m);
 const {dusk,...story}=b;
 const gained=p.xp+Array.from({length:p.level-58},(_,n)=>xpToNextLevel(58+n)).reduce((a,b)=>a+b,0);
 return {level:p.level,xp:p.xp,gained,pay:Math.round(xpToNextLevel(58)*.2),
  left:xpToNextLevel(58)+xpToNextLevel(59)-gained,mark:mark?{x:mark.x,y:mark.y,label:mark.label}:null,
  pins:LeafFinale.miniMarkers(m)||[],dusk:dusk||null,stable:{
   map:m.storyId,slot:activeCharacterSlot,job:p.job,second:p.secondJob,chapter:arc.chapter,ended:arc.ended,
   earlier:arc.books.slice(0,5).map(q=>[q.step,q.boss]),story,
   equipment:p.equipment,bag:p.gear?.inventory?.map(it=>it.uid),tools:p.story.life?.guild?.tools||{},coins:p.coins
  }};
}
async function review(browser,url,out){
 const t=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],history=[],hints=[],guide=[],pixels=[];
 t.setDefaultTimeout(15000);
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
  const s=await state();history.push({tag,...s});console.log('DUSK',tag,'Lv.'+s.level,s.xp,s.gained);return s;
 };
 const reopen=async tag=>{
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
  await t.locator('#titleScreen').waitFor({state:'hidden'});await t.locator('#world').waitFor();
  await read(()=>{if(document.querySelector('#game').inert||bindings.talk!=='Space')throw Error('Not in play');immune=120});
  const s=await record(tag);assert.equal(s.stable.map,'finale_5_3');assert.equal(s.stable.slot,0);return s;
 };
 let initial;
 function receipt(s,i){
  assert.deepEqual(s.stable,initial.stable,'Older story, inventory and equipment must remain intact');
  assert.equal(s.gained,pay*i);assert.equal(s.pay,pay);
  if(i||s.dusk){
   assert.equal(s.dusk.v,1);assert.equal(s.dusk.i,i);assert.deepEqual(s.dusk.paid,Array(i).fill(pay));
  }
  const pin=s.pins.find(m=>m.name?.includes(title));
  if(i<6){
   assert(s.mark&&pin,'Missing marker or mini-map pin');
   assert.deepEqual([pin.x,pin.y],[s.mark.x,s.mark.y]);
  }else{assert.equal(s.mark,null);assert(!pin,'Completed practice still pinned')}
 }
 async function approach(){
  await read(()=>{
   const pin=LeafDusk.marker(MAPS[p.map]);if(!pin)throw Error('Practice marker unavailable');
   TerrainTraversal.detach();Object.assign(p,{x:pin.x,y:pin.y,vx:0,vy:0,onGround:true,dir:1});
   immune=120;cam=cameraForPlayer();hud();
  });await wait(320);
 }
 async function journal(tag,done=false){
  const before=await state();
  const hud=t.locator('#jrhud [data-id="lastleaf:5"]:visible').first();
  await hud.waitFor();const short=await hud.innerText();await shot(tag+'-hud');
  await key('KeyQ');const box=t.locator('#jrwin .jrprep:visible').first();await box.waitFor();
  const full=await box.innerText();guide.push({tag,short,full});
  const row=box.locator('button').filter({hasText:title});
  if(!done&&await row.count())await row.first().scrollIntoViewIfNeeded();
  await shot(tag+'-journal');
  for(const txt of [short,full]){
   assert.equal(txt.includes(title),!done,txt);
   assert(txt.replaceAll(',','').includes(before.left+' EXP'),txt);
  }
  assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Preparation overflow');
  await key('Escape');await idle();assert.deepEqual(await state(),before,'Q must be read-only');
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
 async function interrupt(){
  // On the first board the actor starts in cell 2. Compare the head and
  // torso above the red floor before and after the first one-cell move.
  const crop=()=>board.locator('canvas[width="960"]').evaluate(el=>
   Array.from(el.getContext('2d').getImageData(244,174,72,68).data));
  const move=await hint(),beforePixels=await crop();await key(move.arrow);
  await wait(355);
  const afterPixels=await crop();let changed=0;
  for(let j=0;j<beforePixels.length;j+=4){
   const diff=k=>Math.abs(beforePixels[j+k]-afterPixels[j+k]);
   if(diff(0)+diff(1)+diff(2)>100)changed++;
  }
  pixels.push({tag:'actor-movement',changed});assert(changed>90,'Missing player sprite: '+changed+' pixels changed');
  if(!(await state()).dusk?.episode?.state)await key('ArrowLeft');
  const before=await record('in-progress');assert(before.dusk?.episode?.state);assert(!before.dusk.episode.won);receipt(before,0);
  await shot('interrupted');await key('Escape');await idle();
  assert.deepEqual((await state()).dusk,before.dusk);
  const saved=await reopen('resume');receipt(saved,0);assert.deepEqual(saved.dusk,before.dusk);
  await start('continued',true);assert.deepEqual((await state()).dusk,before.dusk);
  assert((await note.innerText()).includes('이어갑니다'),'Practice did not resume');
 }
 async function solve(i){
  const tag='practice-'+(i+1);await start(tag);if(!i)await interrupt();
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
  const won=await state();assert(won.dusk.episode.won);assert.equal(won.gained,i*pay);
  await key();await advance(tag+'-out',false);await idle();
  const paid=await record(tag);receipt(paid,i+1);
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  const [second,weapon,skills]=plans.warrior;
  await read(prep,{job:'warrior',second,weapon,skills,c:5,level:58,field:3});await idle();
  await read(stage);initial=await reopen('old-slot');assert.equal(initial.dusk,null);receipt(initial,0);
  assert.equal(initial.level,58);assert.equal(initial.xp,0);assert.equal(initial.stable.second,'darkKnight');
  assert.deepEqual(initial.stable.earlier,Array(5).fill([6,1]));
  await approach();await journal('start');
  for(let i=0;i<6;i++)await solve(i);
  await shot('bridge-final');
  const restored=await reopen('finished');receipt(restored,6);
  assert.equal(restored.level,59);assert.equal(restored.xp,1655);assert.equal(restored.gained,9930);
  await journal('finished',true);assert.deepEqual(errors,[]);
  console.log('DUSK PASS',hints.length,'steps, restored +'+restored.gained+' EXP',out);
 }catch(e){
  console.error('DUSK FAIL',await state().catch(()=>null),await board.innerText({timeout:550}).catch(()=>''));
  await t.screenshot({path:path.join(out,'failure.jpg'),quality:88,timeout:3500}).catch(()=>{});throw e;
 }finally{
  fs.writeFileSync(path.join(out,'dusk-log.json'),JSON.stringify({history,hints,guide,pixels,errors},null,2));await t.close();
 }
}
async function main(){
 const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-dusk-'));
 fs.mkdirSync(out,{recursive:true});console.log('Output',out);
 const server=await serve();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
  await review(browser,server.url,out);
 }finally{await browser?.close();server.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
