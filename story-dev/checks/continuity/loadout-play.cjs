'use strict';
// GAME is an assembled story-dev runtime. Each promotion gets a fresh browser
// context. Only stage the inventory and character. Everything after the slot
// opens goes through real keyboard, dialog, save and reload paths.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const jobs={
 warrior:['darkKnight','bladeDancer','paladin'],archer:['mechanic','heavyArcher','shadowArcher'],
 fighter:['qigong','breaker','wildcard'],mage:['scholar','druid','elementalMaster','yokai']
};
function stage({job,second}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='등불';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=35;p.secondJob=second;
 const j=p.story.journal;
 Object.assign(j.windhaven,{arrivedJob:job,palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 j.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};
 j.pilgrimage=Object.fromEntries(LeafJobChapters.paths[job].map(key=>[key,{step:13,count:0,seen:[]}]));
 j.finale={version:1,chapter:0,books:[{step:0,first:0,boss:0,last:0,clues:[]}],ended:false};
 const api=LeafFirstJob,kit=api.kitFor(p),first=JOBS[job].skills[0];
 // Include an old save with an empty native weapon slot.
 p.equipment={weapon:second==='qigong'?null:kit,armor:false};
 p.jobSkills={[first]:1};initJobState();initializeStats();
 p.directKeys=true;bindings.job1='KeyA';
 p.hp=maxHP();p.mp=maxMP();p.coins=2000;
 p.map=Story.ids.finale_0_0;p.story.place=MAPS[p.map].storyId;
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0},visited:{windhaven:true},until:{}};
 const {model}=StoryLedger.session(p,0),basic=(job==='warrior'?api.stock:api.roadStock).find(i=>i.level===30&&i.job===job&&i.slot==='hat');
 const hat=model.receive(basic.id);
 if(!LeafOptions.acquired(hat,'drop',()=>.1,1))throw Error('failed to prepare hat');
 const weapon=api.craftPool(p,35).find(it=>it.kit===kit),made=api.craft(p,0,weapon.id);
 if(!made)throw Error('failed to prepare weapon');
 made.enhance=2;
 if(!save())throw Error('fixture save failed');
 return {kit,first,head:hat.uid,blade:made.uid,weaponName:weapon.name,hatName:basic.name,native:currentWeapons()[kit].name};
}
async function check(browser,url,job,second){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(String(e)));
 const read=(f,v)=>page.evaluate(f,v),press=key=>page.keyboard.press(key,{delay:36});
 const slot=part=>page.locator('.ljb-slot[data-slot="'+part+'"]');
 const modal=page.locator('.ljb-dialog[open]');
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&p.hp>0);
 };
 const snapshot=()=>read(()=>({job:p.job,second:p.secondJob,hat:p.gear.firstEquipped?.hat,blade:p.gear.firstEquipped?.weapon,
  kit:p.equipment.weapon,skills:p.jobSkills,slots:quickConfig.slots,bindings:{...bindings},rows:p.gear.inventory}));
 const gear=async(part,name,uid)=>{
  await slot(part).click();await modal.locator('.ljb-choice').filter({hasText:name}).first().click();
  await modal.locator('.ljb-confirm').click();
  await modal.waitFor({state:'hidden'});
  assert.deepEqual(await read(k=>[p.gear.firstEquipped?.[k]??null,document.activeElement?.dataset?.slot,menuOpen,
   JSON.parse(localStorage.getItem(characterSlotKey(0))).p.gear.firstEquipped?.[k]??null],part),
   [uid,part,null,uid],second+' · '+part+' · '+name);
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const a=await read(stage,{job,second});await reload();
  const before=await snapshot();assert.equal(before.second,second);
  await press('KeyO');await slot('hat').waitFor();
  await slot('hat').click();await modal.locator('.ljb-choice').first().click();await press('Escape');
  await modal.waitFor({state:'hidden'});assert.deepEqual(await snapshot(),before);
  if(second==='qigong'&&!before.kit){
   await gear('weapon',a.native,null);assert.equal((await snapshot()).kit,a.kit);
  }
  await gear('hat',a.hatName,a.head);await gear('weapon',a.weaponName,a.blade);
  const equipped=await snapshot();
  assert.equal(equipped.kit,a.kit);
  for(const key of ['slots','skills','bindings','rows'])assert.deepEqual(equipped[key],before[key],key);
  assert.equal(await read(()=>LeafFirstJob.load(p).weaponLevel),2);
  await page.locator('.ljb-status .ljb-reset').click();
  await modal.locator('.ljb-reset').click();await modal.locator('.ljb-cancel').first().click();
  await gear('weapon','무기 해제',null);assert.equal((await snapshot()).kit,a.kit);
  await page.locator('.ljb-status .ljb-reset').click();await modal.locator('.ljb-confirm').click();
  await modal.waitFor({state:'hidden'});assert.deepEqual(await snapshot(),equipped);
  await press('Escape');await slot('hat').waitFor({state:'hidden'});
  await reload();assert.deepEqual(await snapshot(),equipped);
  const mp=await read(()=>p.mp);await press('KeyA');
  await page.waitForFunction(n=>p.mp<n,mp,{timeout:2400});
  assert.deepEqual(errors,[]);
  console.log('LOADOUT_OK',job,second,a.kit,a.first,a.head,a.blade);
 }catch(e){
  console.error('LOADOUT_FAIL',job,second,String(e.stack).slice(0,850),errors,await read(()=>[menuOpen,p.equipment,p.gear?.firstEquipped,$('toast')?.textContent]).catch(String));
  if(process.env.PATROL_OUT)await page.screenshot({path:path.join(process.env.PATROL_OUT,second+'-error.png')}).catch(()=>{});
  process.exitCode=1;
 }finally{await page.close()}
}
module.exports={stage};
if(require.main===module)(async()=>{
 if(process.env.PATROL_OUT)fs.mkdirSync(process.env.PATROL_OUT,{recursive:true});
 const cases=Object.entries(jobs).flatMap(([job,list])=>list.map(id=>[job,id])).filter(([,id])=>!process.argv[2]||process.argv.slice(2).includes(id));
 assert.ok(cases.length,'pass a second job ID or no arguments for all 13');
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const [job,id] of cases)await check(browser,server.url,job,id)}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
