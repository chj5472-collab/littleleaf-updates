'use strict';
// Stage an ordinary second job, spent stats, class weapon and earlier chapters.
// Once the player enters, use game keys only. No HP changes or clock control.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const output=path.resolve(__dirname,'proof');fs.mkdirSync(output,{recursive:true});
const plans={
 mage:['druid','staff',['lightningChain','druidLinkBeam','druidThorn','druidSun','druidRain','druidBond','fireball','wisdom','magicBolt']],
 archer:['shadowArcher','shortbow',['fanShot','shadowEnchant','spiralVolley','crowStrike','moonHunt','piercingShot','keenEye','twinShot']],
 warrior:['darkKnight','greatsword',['crossfire','shadowBlade','deathRoar','abyssGrasp','ironGuard','doubleAttack','vitality','earthQuake']],
 fighter:['qigong','handWrap',['energyPalm','qiWave','qiVolley','qiVortex','innerQi','fistChain','solidBody','skybreaker']]
};
function prep({job,second,weapon,level,c,skills}){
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
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?1:6,boss:i===c?0:1,first:i===c?0:300,last:i===c?0:315,clues:i===c?[]:[0,1,2],patrols:true,response:i%2,posted:true}));
 j.finale={version:1,chapter:c,books,ended:false};
 loadMap(Story.ids['finale_'+c+'_0']);p.x=400;p.y=GROUND;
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


async function counter(browser,job,c,width,height) {
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,360)));
 try{
  const [second,weapon,skills]=plans[job],level=30+c*5;
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:50000});
  await page.waitForTimeout(560);
  await page.evaluate(prep,{job,second,weapon,c,level,skills});
  await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
  const shop=page.locator('dialog.lfw[open]'),find=label=>shop.getByRole('button',{name:label,exact:true});
  const wallet=()=>page.evaluate(()=>[p.coins,...['mp_potion','hp_potion'].map(k=>LeafConsumables.snapshot().counts[k])]);
  const sizes=async()=>shop.evaluate(d=>{
   const bad=[...d.querySelectorAll('.lfw-amounts button,.lfw-amounts,.lfw-recipe,.lfw-line')].filter(n=>n.scrollWidth>n.clientWidth+2);
   return bad.map(n=>n.className+' '+n.textContent+' '+n.scrollWidth+'/'+n.clientWidth);
  });
  await page.keyboard.press('Space',{delay:65});
  await find('보급품').click({timeout:6000});
  assert.deepEqual(await wallet(),[700,30,30]);assert.equal(await shop.locator('.lfw-recipe').count(),2);
  const recipes=await shop.locator('.lfw-recipe').allTextContents();
  assert(recipes.every(s=>s.endsWith((4+Math.floor(c/2))+'개')));
  const overflow=await sizes();console.log('SHOP',job,c,width,height,JSON.stringify(recipes),JSON.stringify(overflow));
  await page.screenshot({path:path.join(output,'counter-'+job+c+'.jpg'),quality:84});
  assert.deepEqual(overflow,[]);
  const buy=find('마나 물약 50개 · 500 코인');
  await buy.click({timeout:4500});
  await find('취소').click({timeout:4500});
  assert.deepEqual(await wallet(),[700,30,30]);
  await buy.click({timeout:4500});await find('구매 확정').click({timeout:4500});
  assert.deepEqual(await wallet(),[200,80,30]);
  assert(await buy.isDisabled());
  await find('체력 물약 20개 · 200 코인').click({timeout:4500});
  await find('구매 확정').click({timeout:4500});
  assert.deepEqual(await wallet(),[0,80,50]);
  assert(await find('체력 물약 1개 · 10 코인').isDisabled());
  await find('닫기').click();await page.waitForTimeout(200);
  assert.equal(await shop.count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',job,c,width,height,JSON.stringify(await wallet()));
 }catch(e){console.error('FAIL',job,c,e.stack.slice(0,1250),JSON.stringify(errors),await page.evaluate(()=>[p.x,p.y,MAPS[p.map].storyId,Story.paused,menuOpen,document.querySelector('.lfw')?.innerText?.slice(0,200)]).catch(()=>''));process.exitCode=1}
 finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'],headless:true});
 try{
  const dimensions=[[1280,720],[1024,640],[1366,768],[960,540],[1600,900],[1920,1080]];
  for(const [c,[w,h]] of dimensions.entries())await counter(browser,['warrior','archer','mage','fighter'][c%4],c,w,h);
 }finally{await browser.close()}
})();