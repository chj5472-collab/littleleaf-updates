'use strict';
// From story-dev: GAME=/assembled CHROME=/chromium OUTPUT=/empty/folder node checks/continuity/pace/crossing-screen.cjs
// Stages the second job, field, levels and ecology counters. Real title,
// slot reload, Q/Esc, Space hand-in and rendered progress, no manual XP grant.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
let url;
assert(process.env.OUTPUT&&process.env.GAME&&process.env.CHROME);
const output=path.resolve(process.env.OUTPUT);fs.mkdirSync(output,{recursive:true});
const plans={
 mage:['druid','staff',['lightningChain','druidLinkBeam','druidThorn','druidSun','druidRain','druidBond','fireball','wisdom','magicBolt']],
 archer:['shadowArcher','shortbow',['fanShot','shadowEnchant','spiralVolley','crowStrike','moonHunt','piercingShot','keenEye','twinShot']],
 warrior:['darkKnight','greatsword',['crossfire','shadowBlade','deathRoar','abyssGrasp','ironGuard','doubleAttack','vitality','earthQuake']],
 fighter:['qigong','handWrap',['energyPalm','qiWave','qiVolley','qiVortex','innerQi','fistChain','solidBody','skybreaker']]
};
function prep({job,second,weapon,level,c,skills,stage}){
 if(!window.LeafPassage||!window.LeafPassageStory||Story.ids.passage_0==null)throw Error('GAME must include passage-story.js, passage.js and the integration hooks');
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='원정검수';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job:job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=level;p.secondJob=second;
 const j=p.story.journal;
 Object.assign(j.windhaven,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
 j.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};
 j.pilgrimage={};for(const k of LeafJobChapters.paths[job])j.pilgrimage[k]={step:13,count:0,seen:[]};
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon,armor:false};
 p.jobSkills={};
 initJobState();initializeStats();
 const spare=availableStats();
 p.stats[mainStat()]=(p.stats[mainStat()]||0)+Math.floor(spare*.72);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();

 const first=JOBS[p.job].skills;
 if(first.length!==6||jobBudget()!==60||first.some(id=>JOB_SKILLS[id].max!==10))throw Error('check rank caps '+JSON.stringify(first));
 for(const id of first)p.jobSkills[id]=10;
 for(const id of skills){
  const def=JOB_SKILLS[id];if(!jobSkillIds().includes(id)||!def||def.min>level)continue;
  if(def.questOnly)continue;
  while((p.jobSkills[id]||0)<def.max){
   const next=(p.jobSkills[id]||0)+1;
   if(qiRequiredLevel(id,next)>p.level)break;
   const pts=advancementSkills().includes(id)?advancementPoints():jobPoints();
   if(!def.freeSP&&pts<1)break;
   p.jobSkills[id]=next;
  }
 }
 initJobState();initializeStats();p.hp=maxHP();p.mp=maxMP();p.potions=15;p.coins=700;
 p.map=Story.ids.windhaven;p.story.place='windhaven';
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,hp_potion:30,mp_potion:30},visited:{windhaven:true},until:{}};
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?stage:6,boss:i===c?0:1,first:i===c?0:300,last:i===c?0:315,clues:i===c&&stage!==3?[]:[0,1,2],patrols:true,response:i%2,posted:true}));
 j.finale={version:1,chapter:c,books,ended:false};
 books[c].first=LeafFinale.goal(c,1);
 loadMap(Story.ids['finale_'+c+'_0']);
 StoryLedger.session(p,0);
 const keys=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyL','KeyU','KeyV'];
 const ids=activeJobSkills(),hot={};
 let n=0;
 for(const id of skills){
  const i=ids.indexOf(id);if(!(i>=0&&p.jobSkills[id]>0)||n>=keys.length)continue;
  const key=keys[n++];placeOnKeyboard('job'+(i+1),key);hot[id]=key;
 }
 for(const [id,k] of [['basic','KeyX'],['jump','ArrowUp'],['potion','Digit1'],['supply_hp_potion','Digit2'],['supply_mp_potion','Digit3'],['talk','Space'],['pickup','KeyZ']])if(controlOnKey(k)!==id)placeOnKeyboard(id,k);
 for(const [key,id] of [['Digit2','hp_potion'],['Digit3','mp_potion']])assertKey(key,id);
 function assertKey(key,id){ if(controlOnKey(key)!==LeafConsumables.controlKey(id))throw Error('Cannot map '+id+' to '+key) }
 save();return {hot,ranks:{...p.jobSkills},keys:Object.entries(hot).map(([id,k])=>[id,k,controlOnKey(k),p.jobSkills[id]]),stats:p.stats,power:basicPower(),maxHP:maxHP(),maxMP:maxMP(),second:p.secondJob,sp:jobPoints(),sp2:advancementPoints()};
}

async function run(browser,job,c){
 const [second,weapon,skills]=plans[job],level=31+5*c,stage=3,errors=[],shots=[],rows=[];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>errors.push(e.stack.slice(0,550)));page.setDefaultTimeout(10000);
 const pause=ms=>page.waitForTimeout(ms),press=(k,d=38)=>page.keyboard.press(k,{delay:d});
 const shot=async k=>{shots.push(k);await page.screenshot({path:path.join(output,job+'-'+k+'.jpg'),quality:83})};
 const load=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen,null,{timeout:18000});
 const panel=async n=>{
  await page.evaluate(({n,c})=>{
   const a=p.story.journal.finale.books[c];if(n!=null)a.trail[2]=n;
   hud(); LeafQuestUI.refresh(true);
  },{n,c});
  await pause(110);
  const state=await page.evaluate(c=>{
   const row=document.querySelector('#jrhud .jrmain'),q=LeafFinale.log().at(-1);
   return {map:MAPS[p.map].storyId,goal:MAPS[q.map].storyId,level:p.level,xp:p.xp,recommend:q.surveyTip?.recommend||null,
    survey:q.survey,posted:p.story.journal.finale.books[c].posted,hud:row?.innerText,all:document.querySelector('#jrhud').innerText,
    over:[...row.querySelectorAll('.jrguide')].map(t=>[t.offsetWidth,t.scrollWidth,t.offsetHeight])}
  },c);rows.push(state);console.log('STATE',job,JSON.stringify(state));
  assert.equal(state.goal,'finale_'+c+'_3');assert(state.over.every(([w,s])=>w>=s&&w>0));
  return state;
 };
 const enter=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
  await page.waitForFunction(()=>document.getElementById('titleStart').offsetParent===null&&!document.getElementById('game').inert);
 };
 const checkQ=async (key,needle)=>{
  await press('KeyQ');await page.waitForSelector('#journal[open]');
  const item=page.locator('#journal .jrlist [data-id="lastleaf:'+c+'"]');
  if(await item.count())await item.click();
  await pause(155);const text=await page.locator('#journal article').innerText();
  console.log('Q',key,JSON.stringify(text.slice(0,550)));await shot(key);
  assert(text.includes(needle));
  await press('Escape');await load();
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:40000});await pause(460);
  await page.evaluate(prep,{job,second,weapon,c,skills,level,stage});await load();await enter();
  await page.evaluate(c=>{
   const a=p.story.journal.finale.books[c];a.posted=false;a.seals=[0,1,2];a.trail=[0,78,0,0];a.clues=[0,1,2];a.last=0;
   loadMap(Story.ids['finale_'+c+'_2']);save();
  },c);await load();await pause(200);
  const a=await panel(12);assert.equal(a.recommend,c<2?40:c<5?20:null);
  if(c<5)assert(a.hud.includes(a.recommend+'마리 추천'));
  assert.equal((a.all.match(/생태 조사/g)||[]).length,1);
  await shot('12');if(c===0)await checkQ('q12','누적 40마리 추천');
  const b=await panel(20);assert.equal(b.recommend,c<2?40:null);assert(b.hud.includes('20/40마리'));
  const end=await panel(40);await shot('40');
  if(!c){
   assert(end.hud.includes('베티에게 먼저 보고'));assert(end.hud.includes('+745 EXP'));
   await checkQ('q40','베티에게 먼저 보고');
   await page.evaluate(()=>save());await enter();
   assert((await panel()).hud.includes('베티에게 먼저 보고'));
   await page.evaluate(()=>loadMap(Story.ids.finale_0_0));await load();
   await page.evaluate(()=>{p.x=850;p.y=GROUND;p.vx=p.vy=0});await press('Space');
   for(let i=0;i<13;i++){await pause(160);if(await page.evaluate(()=>p.story.journal.finale.books[0].posted))break;await press('Space')}
   await load();const paid=await panel();
   assert(paid.posted);assert.equal(paid.xp-end.xp,745);
   await page.evaluate(()=>loadMap(Story.ids.finale_0_2));await load();
   assert(!(await panel()).hud.includes('먼저 보고'));await shot('after');
  }else assert(!end.hud.includes('먼저 보고'));
  await page.evaluate(c=>{p.level=35+c*5;p.xp=0},c);
  assert(!/마리 추천|생태 조사|먼저 보고/.test((await panel(12)).hud));
  assert.deepEqual(errors,[]);console.log('PASS',job);
 }catch(e){console.log('FAIL',job,e.stack,errors);await shot('stop').catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(output,job+'.json'),JSON.stringify({rows,errors,shots},null,2));await page.close()}
}
(async()=>{
 const game=await require('../serve-game.cjs')();url=game.url;
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disk-cache-size=1048576','--media-cache-size=1048576','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-accelerated-2d-canvas','--disable-gpu','--autoplay-policy=no-user-gesture-required'],headless:true});
 try{for(const [job,c] of [['mage',0],['warrior',1],['archer',3],['fighter',5]])await run(browser,job,c)}finally{await browser.close();game.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
