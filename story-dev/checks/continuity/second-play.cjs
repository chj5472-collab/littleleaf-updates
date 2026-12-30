'use strict';
// GAME=/path/to/patched/dist CHROME=/path/to/chromium node second-play.cjs mage dock
// Each run uses a temporary browser profile. Only setup creates a checkpoint.
// Levels 15, 20, 25 and promote are independent saves. KILLS sets a combat sample.
const path=require('node:path'),{pathToFileURL}=require('node:url'),os=require('node:os');
const {chromium}=require('playwright');
const {arrival,firstOffer}=require('./arrival-keys.cjs');
const promotions={
 warrior:{DarkKnight:'darkKnight',BladeDancer:'bladeDancer',Paladin:'paladin'},
 mage:{Druid:'druid',Elemental:'elementalMaster',Scholar:'scholar',Yokai:'yokai'},
 fighter:{Qi:'qigong',Wildcard:'wildcard',Breaker:'breaker'},
 archer:{Mechanic:'mechanic',ShadowArcher:'shadowArcher',HeavyArcher:'heavyArcher'}
};
async function checkpoint(job,segment,card){
if(!['mage','archer','fighter','warrior'].includes(job)||!['dock','10','15','20','25','promote'].includes(segment))throw Error('Invalid checkpoint');

const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files']});
try{
 const t=await b.newPage({viewport:{width:1280,height:720}}),wait=x=>t.waitForTimeout(x),key=x=>t.keyboard.press(x),click=x=>t.click(x,{timeout:4000});
 const errors=[];t.on('pageerror',err=>{if(!errors.length)console.log(err.stack.slice(0,350));errors.push(err.message)});
 await t.goto(process.env.LEAF_TEST_URL||pathToFileURL(path.resolve(process.env.GAME||'.','index.html')).href);await wait(900);
 // Only the start fixture writes state. The rest of this test uses read-only observations and physical inputs.
 await t.evaluate(({job,segment})=>{
  started=true;characterCreated=true;activeCharacterSlot=0;custom.name='여정확인';
  p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
  p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
  let id='landing_'+job;
  if(!['dock','10'].includes(segment)||job==='warrior'){
   setFirstJob(job);p.equipment.weapon=({mage:'staff',archer:'shortbow',fighter:'handWrap',warrior:'greatsword'})[job];
   const w=p.story.journal.windhaven;
   if(job==='warrior'){
    p.story.springs={active:{spring_caldeon:true},last:'spring_caldeon'};
    Object.assign(w,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
    p.story.journal.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};
    p.level=25;id='caldeonAcademy';
   }
   if(job==='warrior'&&['10','15','20'].includes(segment)){
    p.level=Number(segment);w.patrol.stage=p.level===10?0:9;
    if(p.level===10)delete p.story.journal.harvest;
    else p.story.journal.harvest.i=p.level===15?3:24;
    id=p.level===10?'caldeonAcademy':p.level===15?'boriyeoul':'ashgate';
   }else if(['15','20','25'].includes(segment)){
    p.level=Number(segment);p.story.journal.pilgrimage={};
    const order=LeafJobChapters.paths[job],i=job==='warrior'?0:(p.level-10)/5;
    for(const k of order.slice(0,i))p.story.journal.pilgrimage[k]={step:13,count:0,seen:[]};
    id=order[i];
   }
   if(segment==='promote'){
    p.level=30;p.story.journal.pilgrimage={};
    for(let k of LeafJobChapters.paths[job])p.story.journal.pilgrimage[k]={step:13,count:0,seen:[]};
    id=LeafJobChapters.paths[job].at(-1);
   }
  }
  delete p.story.journal.windhaven.debugReplay; p.map=Story.ids[id];p.story.place=id;initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);save();
 },{job,segment});await wait(650);await t.reload();await wait(900);
 await click('#titleStart');await wait(400);
 await t.waitForFunction(()=>!window.leafLoading);await click('.save-slot:not(.empty-slot)');await click('#enterSlot');await wait(1300);
 await continueJob(t,job,segment,card);
 if(process.env.OATH_TO_SECOND==='1'&&segment==='dock'&&job!=='warrior'){
  const finished=await require('./road-play.cjs').continueRoad(t,job);
  const read=()=>t.evaluate(()=>[custom.name,activeCharacterSlot,p.job,p.secondJob,p.level,MAPS[p.map].storyId,p.story.journal.firstOath?.stage]);
  const end=await read();
  if(end[2]!==job||end[3]!==finished.secondJob||end[6]!==7)throw Error('Oath lost on road '+JSON.stringify(end));
  await t.reload({waitUntil:'domcontentloaded'});await wait(780);await click('#titleStart');await wait(400);
  await click('.save-slot:not(.empty-slot)');await click('#enterSlot');
  await t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active());await wait(610);
  if(JSON.stringify(await read())!==JSON.stringify(end))throw Error('Oath lost after load');
  await t.keyboard.press('KeyY',{delay:60});await t.locator('#leaf-medals .lpg-oath').click({timeout:8500});
  await t.locator('.lpg-select').selectOption({index:3});
  const text=await t.locator('.lpg-lines').innerText();
  if(!text.includes(({mage:'아르카나의 마법사',archer:'솔바람의 궁수',fighter:'청운도의 격투가'})[job]))throw Error('Wrong oath '+text);
  console.log('AFTER_ROAD',JSON.stringify(end));
 }
 if(card){
  const read=()=>t.evaluate(()=>[p.job,p.secondJob,p.level,MAPS[p.map].storyId,p.equipment.weapon]);
  const before=await read();
  if(before[1]!==promotions[job][card]||before[3]!=='finale_0_0')throw Error('Wrong class '+JSON.stringify(before));
  await wait(800);await t.reload();await click('#titleStart');await wait(400);
  await click('.save-slot:not(.empty-slot)');await click('#enterSlot');
  await t.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:25000});await wait(700);
  const after=await read();
  if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Save mismatch '+JSON.stringify([before,after]));
  if(process.env.CHECK_OATH==='1'&&job!=='warrior'){
   await t.keyboard.press('KeyY',{delay:55});
   await t.locator('#leaf-medals .lpg-oath').click({timeout:6000});
   await t.locator('.lpg-select').selectOption({index:3});
   const words=await t.locator('.lpg-lines').innerText();
   if(!words.includes(({mage:'아르카나의 마법사',archer:'솔바람의 궁수',fighter:'청운도의 격투가'})[job]))throw Error('Incorrect oath '+words);
   await t.keyboard.press('Escape');await t.locator('#leaf-medals').waitFor({state:'hidden'});
   if(JSON.stringify(after)!==JSON.stringify(await read()))throw Error('Oath replay changed the second job');
   console.log('BOOK_OK',card);
  }
  console.log('PROMOTION_OK',JSON.stringify(after));
 }
 if(errors.length)throw Error(errors[0]);
}finally{await b.close()}
}
// Reuse the current page after first-play reaches the dock, without reloading or writing a save.
async function continueJob(t,job,segment='dock',card){
 const wait=x=>t.waitForTimeout(x),key=x=>t.keyboard.press(x),click=x=>t.click(x,{timeout:4000});
 const stage=job==='warrior'&&['10','15','20'].includes(segment);
 const state=()=>t.evaluate(()=>({started,x:Math.round(p.x),y:Math.round(p.y),job:p.job,lv:p.level,map:MAPS[p.map].storyId,loading:window.leafLoading,paused:Story.paused,menuOpen,skill:p.jobSkills?.[JOBS[p.job]?.skills[0]],task:LeafJobChapters.active()?.current()?.id,survey:!!p.story?.journal?.surveys,second:p.secondJob,hp:p.hp}));
 const show=async()=>console.log(await state());
 const ready=async()=>{await t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused,null,{timeout:48000});await wait(130)};
 const walk=async(x,tol=26)=>{
  for(let n=0;n<180;n++){
   const s=await state(),d=x-s.x;
   if(Math.abs(d)<tol&&s.y===574)return;
   const dir=d<0?'ArrowLeft':'ArrowRight';
   await t.keyboard.down(dir);await wait(Math.min(570,Math.max(55,Math.abs(d)*3.5)));await t.keyboard.up(dir);
  }
  throw Error('walk target '+x);
 };
 const speak=async x=>{
  await ready();await walk(x);await key('Space');await t.waitForFunction(()=>Story.paused,null,{timeout:5000});await wait(260);
  if(stage&&segment==='10'){
   for(let i=0;i<12&&await t.evaluate(()=>StoryDialogue.active());i++){await key('Space');await wait(170)}
  }else if(process.env.CHECK_OATH==='1'&&segment==='promote'){
   await t.waitForFunction(()=>StoryDialogue.active()&&document.querySelector('.ld-next span')?.textContent==='다음');
   const question=await t.locator('#ld-line').innerText();
   if(!question.includes(({warrior:'성문',mage:'이름',archer:'신호',fighter:'손톱'})[job]))throw Error('Unexpected question '+question);
   console.log('VOW',job,question);
   if(process.env.OUTPUT)await t.screenshot({path:path.join(process.env.OUTPUT,job+'-vow.jpg'),quality:86});
   for(let i=0;i<32&&await t.evaluate(()=>StoryEvents.active());i++){
    if(await t.evaluate(()=>!!document.querySelector('.ls-crossroads')))await wait(365);
    await key('Space');await wait(175);
   }
  }else await key('Escape');
  await wait(310);await ready();
 };
 const portal=async x=>{
  await ready();await walk(x);let old=(await state()).map;await key('ArrowDown');
  await t.waitForFunction(old=>MAPS[p.map].storyId!==old,old,{timeout:22000});await ready();
 };
 await ready();await show();
 if(stage){
  const spot=await t.evaluate(()=>p.level===10?788:LeafHarvest.debugStages().find(s=>s.i===p.story.journal.harvest.i).x);
  await speak(spot);
  const issued=await t.evaluate(()=>p.level===10?p.story.journal.windhaven.patrol.stage===1:p.story.journal.harvest.accepted);
  if(!issued)throw Error('Quest not accepted');
  console.log('quest accepted',job,segment);await show();
 }else if(segment==='promote'){
  await speak(1440);await show();await click('#choose'+(card||({warrior:'DarkKnight',archer:'ShadowArcher',mage:'Druid',fighter:'Qi'})[job]));await t.waitForFunction(()=>p.secondJob&&MAPS[p.map].storyId==='finale_0_0',{},{timeout:12000});await ready();await show();
 }else{
  const atDock=job!=='warrior'&&['dock','10'].includes(segment);
  if(atDock)await arrival(t,job);
  await show();
  await key('KeyK');await click('#tabJob');const first=await t.evaluate(()=>JOBS[p.job].skills[0]);
  await click('#jobcard-'+first+' .invest-button');await key('Escape');await ready();
  if(!(await state()).skill)throw Error('Missing skill');
  if(job==='warrior'&&segment==='dock')await portal(1200);
  await speak(1070);
  if(atDock){
   if(!(await state()).survey)throw Error('Survey not accepted at first town');
   const firstHunt=await firstOffer(t,job);await show();await portal(150);
   if((await state()).map!==firstHunt.target)throw Error('Wrong first field '+firstHunt.target);
  }else{
   await speak(1440);await show();await portal(150);
  }
  await show();
  const target=Number(process.env.KILLS||1);
  if(!Number.isSafeInteger(target)||target<1)throw Error('KILLS must be a positive integer');
  const combat=()=>t.evaluate(()=>{
   const a=LeafJobChapters.active(),q=a.current(),foes=mobs.filter(m=>m.alive&&m.road&&Math.abs(m.y-p.y)<70);
   const mob=foes.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
   return {count:a.plan().rows.find(row=>row.id===q.id)?LeafJobChapters.tally(a.key):0,target:mob?.x,dx:mob?.x-p.x,hp:p.hp,max:maxHP(),dir:p.dir,x:p.x,goal:q.total,id:q.id}
  });
  for(let i=0;i<target*400;i++){
   const s=await combat();
   if(s.count>=Math.min(target,s.goal)){console.log('combat',s);break}
   if(!s.hp||s.x<25)throw Error('combat interruption '+JSON.stringify(s));
   if(s.hp<s.max*.5)await key('Digit1');
   const dir=s.dx>0?'ArrowRight':'ArrowLeft',range=job==='warrior'||job==='fighter'?78:250;
   if(Math.abs(s.dx)<24&&s.dx*s.dir<0){
    // Walk clear and turn back. Chasing by a fixed duration overshoots a
    // monster at the player's feet, then flips facing forever without a shot.
    const away=s.dir>0?'ArrowRight':'ArrowLeft';
    await t.keyboard.press(away,{delay:195});
    await t.keyboard.press(dir,{delay:45});
   }else if(!Number.isFinite(s.dx)||Math.abs(s.dx)>range||s.dx*s.dir<0){
    await t.keyboard.down(dir);await wait(Math.abs(s.dx)>range+60?350:85);await t.keyboard.up(dir);
   }else{
    await key(i%3===0?'KeyA':'KeyX');await wait(145);await key('KeyZ');
   }
  }
  const result=await combat();if(result.count<Math.min(target,result.goal))throw Error('combat stalled '+JSON.stringify(result));
  if(result.count===result.goal)await speak(Math.round(result.x));
 }
 await t.screenshot({path:path.join(process.env.OUTPUT||os.tmpdir(),'second-'+job+'-'+(card||segment)+'.png')});
}
module.exports={continueJob};
async function verifyPromotions(){
 const failures=[];
 for(const [job,cards] of Object.entries(promotions))for(const card of Object.keys(cards)){
  if(process.argv[3]&&job!==process.argv[3])continue;
  try{await checkpoint(job,'promote',card)}
  catch(e){console.error('PROMOTION_ERROR',job,card,e.stack.slice(0,450));failures.push(card)}
 }
 if(failures.length)throw Error(failures.join(' '));
}
if(require.main===module&&process.argv[2]==='promotions')verifyPromotions().catch(e=>{console.error(e);process.exitCode=1});
else if(require.main===module)checkpoint(process.argv[2]||'mage',process.argv[3]||'dock').catch(e=>{console.error(e);process.exitCode=1});
