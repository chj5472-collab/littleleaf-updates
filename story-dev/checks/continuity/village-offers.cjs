'use strict';
// Isolated first-job village saves. Follow optional links without accepting, pinning or paying.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const file=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
function prep({job,weapon,id,c}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='새잎';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=[10,16,22,25][c];p.secondJob=null;
 const j=p.story.journal;
 j.pilgrimage={};j.windhaven.arrivedJob=job;
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon,armor:false};
 for(const [i,k] of JOBS[job].skills.entries())p.jobSkills[k]=k===id?1:0;
 initJobState();initializeStats();
 p.stats[mainStat()]=(p.stats[mainStat()]||0)+Math.floor(availableStats()*.75);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.hp=maxHP();p.mp=maxMP();p.potions=65;
 const keys=LeafJobChapters.paths[job];
 for(const key of keys.slice(0,c))j.pilgrimage[key]={step:13,count:0,seen:[]};
 j.pilgrimage[keys[c]]={step:1,count:0,seen:[]};
 if(job==='warrior'){j.harvest={i:22,items:0,kills:0,sites:[],accepted:false,paid:[]};j.windhaven.palaceStep=17;p.level=25}
 p.map=Story.ids[keys[c]];p.story.place=MAPS[p.map].storyId;
 p.coins=700;p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,mixed_potion:65},visited:{windhaven:true},until:{}};
 loadMap(p.map);StoryLedger.session(p,0);save();
 return {level:p.level,skills:jobSkillIds(),name:JOB_SKILLS[id]?.name};
}

const skills={
 mage:['staff','magicBolt','fireball','lightningChain','meteor'],
 archer:['shortbow','twinShot','piercingShot','fanShot','arrowRain'],
 warrior:['swordShield','doubleAttack'],fighter:['handWrap','fistChain','galeKick','flashStep','skybreaker']
};
async function village(browser,job,c,width,height){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.setDefaultTimeout(7400);
 const key=k=>page.keyboard.press(k);
 const stable=async()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
 const inspect=()=>page.evaluate(()=>({key:MAPS[p.map].storyId,story:!!p.story.journal.surveys,offers:document.querySelectorAll('#jrwin [data-offer]').length,tracked:LeafQuestLog.snapshot().tracked,active:LeafJobChapters.active()?.current()?.id,pins:[...p.story.journal.pins],xp:p.xp}));
 try{
  await page.goto(file,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,c,weapon:skills[job][0],id:skills[job][1]});
  await stable();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await stable();
  const hint=page.locator('#jrhud [data-offer]').first();
  await hint.waitFor();const before=await inspect();
  const offered=await hint.getAttribute('data-offer');
  assert(offered.startsWith(c===3?'dispatch:':'survey:'));
  assert((await hint.innerText()).includes(c===3?'부탁':'마렌'));
  await key('KeyQ');const buttons=page.locator('#jrwin .jroffer:visible');
  await buttons.first().waitFor();
  const labels=await buttons.allInnerTexts();
  assert(labels.every(t=>t.includes('EXP'))&&labels.some(t=>t.includes('마렌')));
  assert.equal(labels.length,c===3?2:1);
  assert(await buttons.evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)));
  const last=buttons.last(),id=await last.getAttribute('data-offer');
  await last.click();
  await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,id);
  await key('Escape');await stable();await hint.click();
  await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,offered);
  await key('Escape');await stable();
  const after=await inspect();for(const k of ['story','pins','xp','tracked','active'])assert.deepEqual(after[k],before[k],k);
  // Two findings can be reported together. Another unfinished survey stays pinned.
  const expected=await page.evaluate(()=>{
   const k=MAPS[p.map].storyId,j=p.story.journal; j.surveys={[k]:{paid:{},copy:true}};
   const id=Object.keys(LeafJobChapters.active().plan().enemies).at(-1);
   p.story.monsterBook={entries:{[k+'/'+id]:{kills:1}}};
   j.pins=['survey:'+k+':1'];hud();
   const rows=LeafQuestLog.snapshot().quests.filter(q=>q.id.startsWith('survey:')&&q.status==='ready');
   return rows.reduce((total,q)=>total+q.reward.xp,0);
  });
  await page.waitForFunction(()=>document.querySelector('#jrhud [data-offer]')?.innerText.includes('2건 보고'));
  await key('KeyQ');await buttons.first().waitFor();
  const payout=await buttons.first().innerText();
  assert(payout.replaceAll(',','').includes('+'+expected+' EXP'),payout);
  await key('Escape');await stable();const pinned=await inspect();assert.deepEqual(pinned.pins,['survey:'+before.key+':1']);assert.equal(pinned.xp,before.xp);
  await page.evaluate(()=>{p.level=30;hud()});
  await hint.waitFor({state:'detached'});assert.deepEqual(errors,[]);
  console.log('VILLAGE',job,c,width,JSON.stringify({before,id,labels,payout}));
 }catch(e){
   console.error('BLOCK',job,c,JSON.stringify(await inspect().catch(String)),JSON.stringify(errors),await page.locator('#jrhud').textContent().catch(String));
   throw e;
 }finally{await page.close()}
}
module.exports={prep,skills};
if(require.main===module)(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  for(const job of ['mage','archer','fighter','warrior']){
   for(const c of (job==='warrior'?[0]:[0,1,2,3])){
    try{await village(browser,job,c,...([[960,540],[1024,640],[1600,900],[1280,720]][c]))}
    catch(e){process.exitCode=1;console.error(e)}
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
