'use strict';
// Recover a level 15 story save at Kyle with the life invitation pending.
// Stage the prologue receipt only. Real inputs start the second conversation.
// Accelerated combat and harvest objectives are handled by warrior-play.
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {continueWarrior}=require('./warrior-play.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{
  const t=await b.newPage({viewport:{width:1280,height:720}});
  const out=process.env.PATROL_OUT;
  fs.mkdirSync(out,{recursive:true});
  await t.goto(require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href);
  await t.evaluate(prep,{job:'warrior',weapon:skills.warrior[0],id:skills.warrior[1],c:0});
  const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&!menuOpen);
  await idle();
  await t.evaluate(()=>{
   p.level=15;p.xp=250;const j=p.story.journal;j.windhaven.patrol={stage:9,count:0,paid:[]};
   j.harvest={i:1,kills:0,items:0,sites:[],accepted:false,paid:[250]};
   j.pilgrimage={};p.hp=maxHP();p.mp=maxMP();loadMap(Story.ids.boriyeoul);
  });
  await idle();assert(await t.evaluate(()=>{p.x=1590;p.y=GROUND;cam=cameraForPlayer();hud();return save()}));
  await t.reload();await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
  await t.evaluate(()=>{p.x=1590;p.y=GROUND;cam=cameraForPlayer();hud()});
  await t.waitForTimeout(400);
  await t.screenshot({path:path.join(out,'kyle-square.jpg'),quality:89});
  const s=await continueWarrior(t,{output:out,until:25});
  assert.equal(s.harvest,22);assert(s.award>0);
  assert(await t.evaluate(()=>!p.story.life?.guild?.introduced));
  console.log('KYLE_PASS',s.level,s.harvest,s.award);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
