'use strict';
// Three fresh slots with unspent SP. Learn using only the real skills panel.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function check(browser,job,id){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),err=[];
 page.on('pageerror',e=>err.push(e.message));page.setDefaultTimeout(13000);
 const openSlot=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active());
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForTimeout(500);
  const cfg=await page.evaluate(({job,id})=>{
   started=true;characterCreated=true;activeCharacterSlot=0;custom.name='새잎';
   p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
   p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});setFirstJob(job);
   p.level=22;p.secondJob=null;p.jobSkills={};initJobState();initializeStats();
   const j=p.story.journal;
   Object.assign(j.windhaven,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
   j.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};j.pilgrimage={};
   delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
   p.hp=maxHP();p.mp=maxMP();p.map=Story.ids.windhaven;p.story.place='windhaven';
   loadMap(Story.ids.windhaven);StoryLedger.session(p,0);save();
   const s=JOB_SKILLS[id];
   return {job,id,name:s.name,rank:p.jobSkills[id]||0,min:s.min,max:s.max,mp:s.mp,cd:s.cd,sp:jobPoints()};
  },{job,id});
  await openSlot();assert.deepEqual([cfg.min,cfg.max,cfg.mp,cfg.cd,cfg.rank],[22,5,18,5,0]);
  await page.keyboard.press('KeyK');await page.waitForTimeout(360);
  if(!await page.locator('#jobCards').isVisible())await page.click('#tabJob');
  await page.locator('#jobCards h3:visible').filter({hasText:cfg.name}).first().click();
  const learn=page.locator('#skillsPanel .ls-learn:visible');
  const read=()=>page.evaluate(id=>[p.level,p.jobSkills[id]||0,jobPoints(),controlOnKey(bindings[keyboardControl(id)])],id);
  const rows=[await read()];
  for(let r=1;r<=5;r++){
   await learn.click({timeout:3500});await page.waitForTimeout(240);
   const res=await read();console.log('ADD',job,...res);rows.push(res);
   assert.deepEqual(res.slice(0,3),[22,r,cfg.sp-r]);
  }
  assert(await learn.count()===0||await learn.isDisabled());
  await page.keyboard.press('Escape');await page.waitForTimeout(650);
  await openSlot();assert.deepEqual(await read(),rows.at(-1));assert.deepEqual(err,[]);
  console.log('RANK',JSON.stringify({cfg,rows,after:await read(),errors:err}));
 }catch(e){console.error('FAIL',job,e.message,err);process.exitCode=1}
 finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-gpu','--disable-accelerated-2d-canvas','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
 try{await Promise.all([check(b,'warrior','crescentSlash'),check(b,'mage','lightningChain'),check(b,'archer','fanShot')])}finally{await b.close()}
})();
