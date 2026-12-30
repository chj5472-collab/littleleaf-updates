'use strict';
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
let game;
async function run(b,job){
 const t=await b.newPage({viewport:{width:1280,height:720}}),errors=[],hits=[];
 t.setDefaultTimeout(24000);
 t.on('pageerror',e=>{errors.push(String(e));console.log('error',e.message)});
 t.on('console',m=>{if(m.text().includes('출항 연출')){errors.push(m.text());console.log('WARN',m.text())}});
 t.on('response',r=>{if(r.status()===200&&r.url().endsWith('.bin'))hits.push(r.url().split('/').at(-1))});
 const key=()=>t.keyboard.press('Space',{delay:60}),wait=ms=>t.waitForTimeout(ms);
 const shot=async id=>{if(process.env.PATROL_OUT){fs.mkdirSync(process.env.PATROL_OUT,{recursive:true});await t.screenshot({path:path.join(process.env.PATROL_OUT,job+'-'+id+'.jpg'),quality:85})}};
 try{
  await t.goto(game.url,{waitUntil:'domcontentloaded'});
  await t.evaluate(job=>{
   started=true;characterCreated=true;activeCharacterSlot=0;custom.name='여울';
   p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
   p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids.leafHarbor});
   p.job=null;p.secondJob=null;p.level=10;p.hp=maxHP();
   const j=p.story.journal.windhaven;
   Object.assign(j,{destinationJob:job,farewellJob:job,items:{['pass_'+job]:1}});
   delete j.passageJob;delete j.arrivedJob;delete j.debugReplay;
   loadMap(Story.ids.leafHarbor);StoryLedger.session(p,0);
   Object.assign(p,{x:353,y:GROUND,vx:0,vy:0,dir:1});save();hud();
  },job);
  const ready=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
  await ready();await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await ready();
  await t.evaluate(()=>{Object.assign(p,{x:353,y:GROUND,vx:0,vy:0,dir:1});cam=cameraForPlayer();hud()});
  await wait(600);await key();await wait(600);
  const scene=t.locator('dialog[aria-label="바람잎호 출항"]');
  for(let i=0;i<16&&!await scene.isVisible();i++){await key();await wait(340)}
  await scene.waitFor({timeout:4000});await wait(3600);await shot('board');
  await t.locator('dialog[aria-label$="항해 및 하선"]').waitFor({timeout:55000});
  await wait(2900);await shot('sail');
  await t.waitForFunction(job=>MAPS[p.map].storyId==='landing_'+job,job,{timeout:70000});
  await t.waitForFunction(()=>!window.leafLoading);await wait(800);await shot('land');
  const state=await t.evaluate(()=>[p.story.journal.windhaven.arrivedJob,p.story.journal.windhaven.passageJob,p.level]);
  assert.deepEqual(state,[job,job,10]);assert.deepEqual(errors,[]);assert(hits.length>0);
  console.log('SAILED',JSON.stringify({job,hits,state}));
 }catch(e){await shot('error');console.error('failure',await t.evaluate(()=>[p.map,MAPS[p.map]?.storyId,p.x,Story.paused,document.body.innerText.slice(-265)]),errors);throw e}
 finally{await t.close()}
}
(async()=>{
 game=await require('./serve-game.cjs')();
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const job of process.argv.length>2?process.argv.slice(2):['warrior'])await run(b,job)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>game?.close());
