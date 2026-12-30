'use strict';
// Use disposable characters to compare all six letters, before and after the
// player's town report. Simulate receipts only, then read the regular Q UI.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||'letters');
fs.mkdirSync(out,{recursive:true});
const jobs=[['mage','staff','stillwater',[[2,0]]],['archer','shortbow','pinewatch',[[8,1]]],
 ['fighter','handWrap','emberstep',[[2,0],[4,1],[6,0],[6,1]]]];
function start([job,weapon,town]){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='여울';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.equipment={weapon,armor:false};initJobState();p.level=15;p.xp=0;p.coins=500;
 const j=p.story.journal;delete j.windhaven.debugReplay;j.windhaven.arrivedJob=job;
 j.pilgrimage={[town]:{step:12,count:0,seen:[]}};j.witnesses={};
 initializeStats();p.hp=maxHP();p.mp=maxMP();
 p.map=Story.ids[town];p.story.place=town;loadMap(p.map);StoryLedger.session(p,0);save();
}
async function run(b,row){
 const page=await b.newPage({viewport:{width:1280,height:720}});
 const [job,,town,checks]=row,errors=[],key=code=>page.keyboard.press(code,{delay:54});
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(22000);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForTimeout(750);await page.evaluate(start,row);
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(650);
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(town=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&MAPS[p.map].storyId===town,town);
  await page.waitForTimeout(385);
  for(const [n,pick] of checks)for(const step of [12,13]){
   const id='vow:'+town+':'+n;
   const expected=await page.evaluate(({id,step,n,pick,town})=>{
    const j=p.story.journal;j.witnesses??={};j.pilgrimage[town].step=step;j.witnesses[id]={pick,hits:3};
    const choice=LeafWitnesses[town][n/2-1].choices[pick];
    return {before:choice.echo,after:choice.homecoming};
   },{id,n,pick,step,town});
   assert(expected.after&&expected.before);
   await key('KeyQ');await page.locator('#journal[open]').waitFor();
   const target=page.locator('#jrwin button[data-id="'+id+'"]');
   await target.waitFor({state:'attached'});
   if(!await target.isVisible())await target.locator('..').locator('summary').click();
   await target.click();
   const line=page.locator('#jrwin .speech p');await line.waitFor();
   const word=await line.innerText();
   assert(word.includes(expected.before),word);assert.equal(word.includes(expected.after),step===13,word);
   assert.equal(word.includes('다시 온 소식'),step===13);
   await page.waitForTimeout(120);await page.screenshot({path:path.join(out,[job,n,pick,step].join('-')+'.jpg'),quality:86});
   await key('Escape');await page.locator('#journal[open]').waitFor({state:'hidden'});
   assert.deepEqual(await page.evaluate(()=>[p.coins,p.xp]),[500,0]);
   console.log('PASS letter',job,n,pick,step);
  }
  assert.deepEqual(errors,[]);
 }catch(e){
  await page.screenshot({path:path.join(out,job+'-error.jpg')}).catch(()=>{});console.error(job,errors);throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 try{for(const row of jobs)await run(b,row)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
