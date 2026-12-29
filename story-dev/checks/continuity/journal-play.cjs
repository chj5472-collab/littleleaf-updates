'use strict';
// Stage an ordinary second job, spent stats, class weapon and earlier chapters.
// Press Q and read the visible panel without invoking the quest-window implementation.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const url=process.env.LEAF_TEST_URL||require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const output=path.resolve(__dirname,'proof');fs.mkdirSync(output,{recursive:true});
const plans={
 mage:['druid','staff',['lightningChain','druidLinkBeam','druidThorn','druidSun','druidRain','druidBond','fireball','wisdom','magicBolt']],
 archer:['shadowArcher','shortbow',['fanShot','shadowEnchant','spiralVolley','crowStrike','moonHunt','piercingShot','keenEye','twinShot']],
 warrior:['darkKnight','greatsword',['crossfire','shadowBlade','deathRoar','abyssGrasp','ironGuard','doubleAttack','vitality','earthQuake']],
 fighter:['qigong','handWrap',['energyPalm','qiWave','qiVolley','qiVortex','innerQi','fistChain','solidBody','skybreaker']]
};
function prep({job,second,weapon,level,c,skills,field=3}){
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
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?4:6,boss:i===c?0:1,first:i===c?0:300,last:i===c?0:315,clues:[0,1,2],patrols:true,response:i%2,posted:true}));
 j.finale={version:1,chapter:c,books,ended:false};
 loadMap(Story.ids['finale_'+c+'_'+field]);p.x=315;p.y=GROUND;
 StoryLedger.session(p,0);save();
}
async function check(){
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 const names=['종을 삼킨 고목','활자지기','산길의 문지기','왕관의 잔향','겨울의 정원사','기록관 이안'];
 try{for(const [c,name] of names.entries()){
  const job=['mage','archer','warrior','fighter'][c%4];
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  try{
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const [second,weapon,skills]=plans[job];
   await page.evaluate(prep,{job,second,weapon,skills,c,level:35+5*c});
   await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
   await page.reload({waitUntil:'domcontentloaded'}); await page.click('#titleStart'); await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot'); await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);await page.waitForTimeout(580);
   const tracking=page.locator('[data-id="lastleaf:'+c+'"]:visible').first();
   await tracking.waitFor({timeout:4700});
   const short=await tracking.innerText();
   assert(short.includes(name+' 저지')&&!short.includes('1.5초'),short);
   await page.keyboard.press('KeyQ');
   const hints=page.locator('.speech:visible').first();
   await hints.waitFor({timeout:4500});
   const full=await hints.innerText();
   assert(!short.includes('1마리'));
   assert((await page.locator('.jrhero:visible .place').first().innerText()).includes('Lv. '+(35+c*5)));
   assert(full.includes(name+' 저지')&&full.includes('1.5초'),full);
   assert.equal(await hints.evaluate(d=>d.scrollWidth>d.clientWidth+2),false);
   await page.waitForTimeout(220);
   await page.screenshot({path:path.join(output,'boss-'+c+'.png')});
   assert.deepEqual(errors,[]);
   console.log('Journal',job,name,c+1,'OK');
  }catch(e){
   await page.screenshot({path:path.join(output,'bad-'+c+'.png')});throw e;
  }finally{await page.close()}
 }}finally{await browser.close()}
}
module.exports={plans,prep};
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1});
