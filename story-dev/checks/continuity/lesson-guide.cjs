'use strict';
// Only the starting career, route chapter, key layout and initial level are fixtures.
// Travel, quest dialogue, reports and skill/journal UI use normal input. Repeated
// hunting is shortened with combat damage on paid, spawned patrol monsters.
const path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const serve=require('./serve-game.cjs');
const output=process.env.OUTPUT||'./ultimate-check';
require('node:fs').mkdirSync(output,{recursive:true});
const cases=[
 {id:'darkKnight',skill:'abyssJudgment',lv:49,name:'심연의 심판',c:4},
 {id:'druid',skill:'druidWorldTree',lv:50,name:'세계수 강림',c:4,keyCase:'full'},
 {id:'heavyArcher',skill:'siegeMarch',lv:58,name:'공성 행진',c:5,keyCase:'custom'},
 {id:'shadowArcher',skill:'shadowLegion',lv:55,name:'그림자 군단',c:5}
];
function seed({id,lv,skill,c,keyCase}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='초목';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,lv))throw Error('Fixture promotion '+id);
 if(skill){
  if(!JOB_SKILLS[skill].questOnly)throw Error('Expected quest-only skill');

  const first=JOBS[p.job].skills[0];
  if(!learnJobSkill(first))throw Error('Failed to seed a first-job skill');
  const paid=advancementSkills().find(k=>!JOB_SKILLS[k].questOnly&&!JOB_SKILLS[k].freeSP&&JOB_SKILLS[k].min<=30&&(p.jobSkills[k]||0)<JOB_SKILLS[k].max);
  if(!paid||!learnJobSkill(paid))throw Error('Failed to seed a second-job skill');
  if(keyCase==='full'){
   for(const [i,key] of ['KeyH','KeyE','KeyW','KeyC'].entries())if(!assignKey('job'+(i+1),key))throw Error('Could not occupy '+key);
  }else if(keyCase==='custom'){
   if(!assignKey(keyboardControl(skill),'KeyJ'))throw Error('Could not bind custom key');
  }
 }
 p.helpSeen={hints:{portal:true,'report-talk':true}};
 const f=p.story.journal.finale;
 f.chapter=c;
 while(f.books.length<=c)f.books.push({step:0,first:0,last:0,clues:[],boss:0});
 for(const b of f.books.slice(0,c))Object.assign(b,{step:6,boss:1});
 loadMap(Story.ids['finale_'+c+'_0']);
 p.coins=1777;p.xp=lv===60?0:43;
 StoryLedger.session(p,0);
 if(!save())throw Error('Fixture save failed');
}
function inspect(skill){
 const id=p.secondJob,meta=LeafJobChapters.debugPlans().mastery.find(k=>k.secondJob===id);
 const row=skill&&LeafJobChapters.log().find(r=>r.id==='mastery:'+skill);
 const control=skill?keyboardControl(skill):'';
 return {id,job:p.job,lv:p.level,xp:p.xp,coins:p.coins,weapon:p.equipment?.weapon,location:MAPS[p.map].storyId,
  base:skillPoints(),first:jobPoints(),second:advancementPoints(),rank:p.jobSkills[skill]||0,
  other:Object.fromEntries(Object.entries(p.jobSkills).filter(([k])=>k!==skill)),
  progress:p.story.journal?.mastery?.[skill]??null,legacy:meta?p[meta.legacy]??null:null,
  status:row?.status||null,claimed:!!row?.claimed,
  finale:JSON.stringify(p.story.journal?.finale),owned:quickConfig.learned.filter(k=>k===skill).length,
  key:bindings[control]??null,control,restorable:!!custom.labReturn,bindings:Object.fromEntries(Object.entries(bindings).filter(([k])=>k!==control))};
}
async function run(browser,url,test){
 const page=await browser.newPage({viewport:{width:test.c===4?960:1244,height:test.c===4?540:700}});
 const errors=[],id=test.id,skill=test.skill;
 const tag=id+(test.keyCase?'-'+test.keyCase:'');
 page.setDefaultTimeout(24000);
 page.on('pageerror',e=>{console.error('PAGE ERROR',id,e.message);errors.push(e.message)});
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push([r.status(),r.url()])});
 page.on('dialog',d=>d.accept());
 const read=()=>page.evaluate(inspect,skill);
 const key=k=>page.keyboard.press(k,{delay:35});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 const join=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
 };

 const shot=name=>page.screenshot({path:path.join(output,tag+'-'+name+'.png')});
 // On a busy Windows runner a held key can travel another frame or two
 // before keyup. Release early, wait for a stop and correct using keys only.
 const move=async x=>{
  for(let attempt=0;attempt<7;attempt++){
   const delta=await page.evaluate(x=>x-p.x,x);
   if(Math.abs(delta)<=26)return;
   const right=delta>0,k=right?'ArrowRight':'ArrowLeft';
   if(Math.abs(delta)<=100){
    await page.keyboard.press(k,{delay:Math.max(48,Math.min(155,Math.round(Math.abs(delta)*2.1)))});
   }else{
    await page.keyboard.down(k);
    try{await page.waitForFunction(({right,x})=>right?p.x>=x-42:p.x<=x+42,{right,x},{timeout:15000})}
    finally{await page.keyboard.up(k)}
   }
   await page.waitForTimeout(205);
  }
  assert(await page.evaluate(x=>Math.abs(p.x-x)<48,x),'Failed to stop within interaction range '+x);
 };
 const report=async()=>{
  await move(1190);await key('Space');await page.waitForFunction(()=>StoryEvents.active());
  await page.waitForTimeout(350);await key('Escape');await idle();
 };
 const travel=async stage=>{
  const x=await page.evaluate(stage=>MAPS[p.map].localLinks.find(e=>e.dir===(stage?1:-1)).x,stage);
  await move(x);await key('ArrowDown');
  await page.waitForFunction(stage=>MAPS[p.map].finale.stage===stage,stage);await idle();
 };
 const hud=async(direction,n)=>{
  const side=page.locator('#jrhud .jrside[data-id="mastery:'+skill+'"]');
  await side.waitFor({state:'attached',timeout:3500});
  await page.waitForFunction(({skill,direction,n})=>{
   const text=document.querySelector('#jrhud .jrside[data-id="mastery:'+skill+'"]')?.innerText;
   return text&&(!direction||text.includes(direction))&&(n==null||text.includes(n+' / 20마리'));
  },{skill,direction,n},{timeout:2500});
  const text=await side.innerText();
  if(direction)assert(text.includes(direction),text);
  if(n!=null)assert(text.includes(n+' / 20마리'),text);
  if(n===20){
   const row=side.locator('.jrline');
   assert.match(await row.innerText(),/교관에게 보고/);
   assert(await row.evaluate(el=>{
    const r=el.getBoundingClientRect(),panel=document.getElementById('questPanel').getBoundingClientRect();
    return r.top>=panel.top&&r.bottom<=panel.bottom&&el.scrollWidth<=el.clientWidth+1;
   }),'turn-in not readable');
  }
  assert((await page.locator('#jrhud .jrmain').count())===1);
  console.log(tag,'HUD',text.replaceAll('\n',' '));
 };
 const guide=async status=>{
  const old=await read();
  await key('KeyK');await page.locator('#tabQigong').click();
  await page.locator('#jobcard-'+skill+' h3').click();
  const action=page.locator('#skillsPanel .ls-training:visible');
  const hint=await page.locator('#skillsPanel .ls-hint:visible').innerText();
  assert(await page.locator('#jobcard-'+skill+' .invest-button').isDisabled());
  if(status==='locked'||status==='completed'){
   assert.equal(await action.count(),0);
   if(status==='locked')assert.match(hint,/Lv.50/);
  }else{
   assert.equal(old.status,status);
   if(status==='active')assert.match(hint,/7 \/ 20/);
   await action.scrollIntoViewIfNeeded();
   assert(await page.evaluate(()=>document.querySelector('#skillsPanel .ls-head').getBoundingClientRect().top>=$('skillsPanel').getBoundingClientRect().top),'skill name covered by header');
   await shot(status+'-skill');await action.click();
   await page.waitForFunction(()=>LeafQuestUI.isOpen()&&!LeafWindows.has('skills'),null,{timeout:2200});
   const heading=page.locator('dialog[open] .jrhero h1');
   assert.equal(await heading.innerText(),test.name+' 수련');
   if(status==='active')assert.match(await page.locator('dialog[open] .jrhero + section').innerText(),/7\s*\/\s*20/);
   await shot(status+'-journal');
  }
  await key('Escape');await idle();
  assert.equal(await page.evaluate(()=>LeafQuestUI.isOpen()||LeafWindows.has('skills')),false);
  const now=await read();
  for(const field of ['status','progress','key','xp','lv','coins','claimed','finale'])assert.equal(now[field],old[field],field);
 };
 const hunt=async n=>{
  for(let round=0;round<6;round++){
   await page.evaluate(({n,skill})=>{
    for(const m of mobs){
     if(!m.alive||!m.finale||m.finaleBoss||p.story.journal.mastery[skill]>=n)continue;
     damageMob(m,'basic',1,m.hp+99999,0,false);
    }
   },{n,skill});
   if((await read()).progress===n)return;
   await page.waitForTimeout(1300);
  }
  throw Error('patrol did not reach '+n);
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,test);await idle();await join();
  if(test.lv===49){
   await guide('locked');await page.evaluate(()=>{if(!LeafCareerLab.level(50))throw Error('setup level');save()});
  }
  const before=await read();await guide('available');await report();
  assert.equal((await read()).progress,0);await hud('오른쪽 → 포탈',0);
  await travel(1);await hunt(7);await join();assert.equal((await read()).progress,7);
  await hud(null,7);await guide('active');await hunt(20);await hud('← 왼쪽 포탈',20);
  await guide('ready');await shot('return');await travel(0);await report();
  await join();const done=await read();assert.equal(done.status,'completed');assert(done.claimed);
  assert.deepEqual(done.bindings,before.bindings);
  assert.equal(done.key,test.keyCase==='full'?null:test.keyCase==='custom'?'KeyJ':'KeyH');
  await guide('completed');assert.deepEqual(errors,[]);
  console.log(tag,'PASS',done.key,done.progress,done.location);
 }catch(e){
  await shot('fail');console.log('FAIL',tag,await page.evaluate(()=>[MAPS[p.map]?.name,p.x,p.hp,menuOpen,Story.paused,document.querySelector('#jrhud')?.textContent?.slice(0,220),p.story?.journal?.mastery]).catch(()=>{}),errors);throw e;
 }finally{await page.close()}
}
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  const rows=cases
    .filter(c=>process.argv.length<=2||process.argv.slice(2).includes(c.id));
  assert(rows.length,'unknown class');const workers=Math.min(2,Number(process.env.WORKERS)||1);
  await Promise.all(Array.from({length:workers},async()=>{while(rows.length){
   try{await run(b,s.url,rows.shift())}catch(e){console.error(e);process.exitCode=1;if(process.env.STOP)break}
  }}));
 }finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
