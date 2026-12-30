'use strict';
// Set GAME, OUTPUT and CHROME. Optionally pass a career ID to test one path.
// Uses a local dev runtime and one disposable profile per case. F8 grants are
// exercised via the real modal, never by assigning a rank to the test skill.
const path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const serve=require('./serve-game.cjs');
const output=process.env.OUTPUT||'./ultimate-check';
require('node:fs').mkdirSync(output,{recursive:true});
const cases=[
 {id:'darkKnight',skill:'abyssJudgment',lv:30,name:'심연의 심판'},
 {id:'druid',skill:'druidWorldTree',lv:50,name:'세계수 강림'},
 {id:'heavyArcher',skill:'siegeMarch',lv:60,name:'공성 행진',count:20},
 {id:'shadowArcher',skill:'shadowLegion',lv:54,name:'그림자 군단',count:7}
];
function seed({id,lv,skill,count,keyCase}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='초목';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,lv))throw Error('Fixture promotion '+id);
 if(skill){
  if(!JOB_SKILLS[skill].questOnly)throw Error('Expected quest-only skill');
  const meta=LeafJobChapters.debugPlans().mastery.find(x=>x.secondJob===id);
  if(count!==undefined){(p.story.journal.mastery??={})[skill]=count;p[meta.legacy]=count;p.story.journal.labFirstId='mastery:'+skill}
  const first=JOBS[p.job].skills[0];
  if(!learnJobSkill(first))throw Error('Failed to seed a first-job skill');
  const paid=advancementSkills().find(k=>!JOB_SKILLS[k].questOnly&&!JOB_SKILLS[k].freeSP&&JOB_SKILLS[k].min<=30&&(p.jobSkills[k]||0)<JOB_SKILLS[k].max);
  if(!paid||!learnJobSkill(paid))throw Error('Failed to seed a second-job skill');
  if(keyCase==='full'){
   if(!assignKey('skills','KeyJ'))throw Error('Could not rebind skills');
   for(const [i,key] of ['KeyH','KeyE','KeyW','KeyC'].entries())if(!assignKey('job'+(i+1),key))throw Error('Could not occupy '+key);
  }else if(keyCase==='custom'){
   if(!assignKey(keyboardControl(skill),'KeyJ'))throw Error('Could not bind custom key');
  }
 }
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
 const page=await browser.newPage({viewport:{width:960,height:540}});
 const errors=[],id=test.id,skill=test.skill;
 const tag=id+(test.keyCase?'-'+test.keyCase:'');
 page.setDefaultTimeout(24000);
 page.on('pageerror',e=>{console.error('PAGE ERROR',id,e.message);errors.push(e.message)});
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push([r.status(),r.url()])});
 const dialogs=[];
 page.on('dialog',d=>{dialogs.push(d.message());return d.accept()});
 const read=()=>page.evaluate(inspect,skill);
 const key=k=>page.keyboard.press(k,{delay:35});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 const join=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
 };
 const f8=async()=>{
  await idle();await key('F8');await page.locator('#lab-box[open]').waitFor();
  const info=await page.evaluate(()=>{
   const button=$('lab-ultimate'),note=$('lab-ultimate-note');
   if(!button||!note)throw Error('Missing F8 ultimate controls');
   const r=button.getBoundingClientRect();
   return {text:button.textContent,note:note.textContent,disabled:button.disabled,
    fit:r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.top>=0};
  });
  assert(info.fit,'ultimate button outside panel or hidden');return info;
 };
 const close=async()=>{await key('F8');await idle()};
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,test);await idle();await join();
  if(!skill){
   // The selector is only a preview until the promotion button is used.
   const others=await page.evaluate(()=>LeafCareerLab.rows().map(x=>x.id).filter(k=>!LeafJobChapters.debugPlans().mastery.some(m=>m.secondJob===k)));
   assert.equal(others.length,9);
   for(const second of others){
    assert(await page.evaluate(k=>LeafCareerLab.second(k,55),second));await idle();
    const state=await read();assert.equal(state.id,second);
    const check=await f8();assert(check.disabled,second+' available without a quest');
    await page.selectOption('#lab-career','druid');
    assert(await page.isDisabled('#lab-ultimate'));
    await close();assert.deepEqual(await read(),state);
   }
   assert(await page.evaluate(()=>LeafCareerLab.level(20)));await idle();
   const promoted=await read();assert(!promoted.id&&promoted.job);assert((await f8()).disabled);await close();
   assert(await page.evaluate(()=>LeafCareerLab.level(9)));await idle();
   const novice=await read();assert(!novice.job&&!novice.id);assert((await f8()).disabled);await close();
   assert.deepEqual(errors,[]);console.log('PASS disabled',others.join(','),'first job + adventurer');return;
  }
  const before=await read();assert.equal(before.lv,test.lv);assert.equal(before.id,id);assert.equal(before.rank,0);
  assert.equal(before.restorable,false);assert.equal(before.first,59);
  assert.equal(before.progress,test.count??null);assert.equal(before.owned,0);
  if(test.count!==undefined){
   await key('KeyQ');
   await page.locator('#journal[open] .jrlist button[data-id="mastery:'+skill+'"]').click();
   const rewards=page.locator('#journal article .rewards');
   assert.equal((await rewards.innerText()).trim(),test.name+' 습득');
   await rewards.scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(output,tag+'-reward.jpg'),quality:86});
   await key('Escape');await idle();
  }
  const info=await f8();console.log('F8',id,JSON.stringify(info));assert(!info.disabled);
  if(test.count!==undefined){
   const before=dialogs.length;
   await page.click('#lab-rewards');
   assert.equal(dialogs.length,before+1);
   assert.equal(dialogs.at(-1).split('\n')[1],test.name+' 습득');
   console.log('REWARD_PASS',id,test.count,test.name);
   await page.locator('#lab-ultimate').scrollIntoViewIfNeeded();
  }
  assert((info.text+info.note).includes(test.name));
  if(test.lv<50)assert.match(info.note,/50.*EXP.*0/);
  await page.screenshot({path:path.join(output,tag+'-available.png')});
  const next=id==='druid'?'darkKnight':'druid';
  await page.selectOption('#lab-career',next);
  assert(!await page.isDisabled('#lab-ultimate'));
  await page.click('#lab-ultimate');await idle();
  const after=await read();
  for(const key of ['id','job','location','coins','weapon','base','first','other','finale','bindings'])assert.deepEqual(after[key],before[key],id+' '+key);
  assert.equal(after.lv,Math.max(before.lv,50));
  assert.equal(after.xp,before.lv>=50?before.xp:0);
  assert.equal(after.second,before.second+(after.lv-before.lv)*3,'2nd SP charged');
  assert.equal(after.rank,1);assert.equal(after.progress,20);assert.equal(after.status,'completed');assert(after.claimed);
  assert.equal(after.legacy,null);assert.equal(after.owned,1);assert(after.restorable);
  const repeat=await f8();assert(repeat.disabled);
  if(test.keyCase==='full'){assert.equal(after.key,null);assert.match(repeat.note,/J → 퀵슬롯/)}
  else if(test.keyCase==='custom'){assert.equal(after.key,'KeyJ');assert.match(repeat.note,/단축키 J/)}
  else if(after.key)assert.match(repeat.note,/단축키/);
  await page.screenshot({path:path.join(output,tag+'-learned.png')});
  await close();assert.deepEqual(await read(),after);
  await join();assert.deepEqual(await read(),after,'reload after grant');
  assert((await f8()).disabled);await close();
  // Confirm that the card is mastered. If no key was free, assign one in the real skills UI.
  await key(test.keyCase==='full'?'KeyJ':'KeyK');await page.waitForFunction(()=>LeafWindows.has('skills'));await page.click('#tabQigong');
  await page.click('#jobcard-'+skill+' h3');
  assert(await page.isDisabled('#jobcard-'+skill+' .invest-button'));
  assert.match(await page.locator('#jobcard-'+skill).innerText(),/1\s*\/\s*1/);
  const chips=await page.locator('#skillsPanel .ls-chips:visible').innerText();
  assert.match(chips,/습득 완료/);assert.doesNotMatch(chips,/필요 Lv/);
  const detail=page.locator('#skillsPanel .ls-now');
  assert.doesNotMatch(await detail.innerText(),/퀘스트 습득|원정 마을 교관 수련/);
  const combatHint=detail.locator('.ls-combo');
  await combatHint.waitFor();await combatHint.scrollIntoViewIfNeeded();
  assert((await combatHint.innerText()).length>12);
  await page.screenshot({path:path.join(output,tag+'-hint.jpg'),quality:86});
  let binding=after.key;
  if(!binding){
   await page.click('#skillsPanel .ls-bind:visible');
   binding=await page.evaluate(()=>['KeyH','KeyU','KeyW','KeyL','KeyC','KeyJ'].find(k=>!controlOnKey(k)));
   assert(binding);await key(binding);assert.equal((await read()).key,binding);
  }
  await key('Escape');await idle();
  await page.evaluate(()=>{
   Story.god=true;loadMap(Story.ids.finale_0_1);
   const cast=castJobSkill;
   castJobSkill=function(k,...rest){
    const mp=p.mp,ok=cast(k,...rest);
    window.lastCast={k,ok,spent:mp-p.mp,cost:JOB_SKILLS[k].mp,cd:jobCooldowns[k],action:action?.kind};return ok;
   };
  });
  await idle();await page.waitForFunction(()=>!action&&p.vy===0&&cool<=0);
  await key(binding);
  await page.waitForFunction(k=>window.lastCast?.k===k,skill,{timeout:3500});
  const cast=await page.evaluate(()=>window.lastCast);
  assert(cast.ok,JSON.stringify(cast));assert(cast.cd>0);assert.equal(cast.spent,cast.cost);
  // Restart during the cut-in rather than waiting for a whole battle animation.
  await join();const saved=await read();assert.equal(saved.rank,1);assert.equal(saved.status,'completed');
  await f8();assert(!await page.isDisabled('#lab-undo'));await page.click('#lab-undo');await idle();
  assert.deepEqual(await read(),before,'restore pre-grant build');
  await join();assert.deepEqual(await read(),before,'restore on disk');
  assert(!(await f8()).disabled);await close();
  assert.deepEqual(errors,[]);
  console.log('PASS',tag,JSON.stringify({lv:[before.lv,after.lv],sp:[before.second,after.second],progress:[before.progress,after.progress],binding,cast,restored:true}));
 }catch(e){
  console.error('FAIL',id,JSON.stringify(errors),JSON.stringify(await read().catch(()=>null)),
   await page.evaluate(()=>[menuOpen,Story.paused,window.leafLoading,$('toast').textContent,window.lastCast,$('lab-ultimate')?.disabled,$('lab-ultimate-note')?.textContent]).catch(()=>null));throw e;
 }finally{await page.close()}
}
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  const rows=[...cases,{id:'qigong',lv:55},{...cases[1],keyCase:'full'},{...cases[0],lv:49,keyCase:'custom'}]
    .filter(c=>process.argv.length<=2||process.argv.slice(2).includes(c.keyCase||c.id));
  assert(rows.length,'unknown class');const workers=Math.min(2,Number(process.env.WORKERS)||1);
  await Promise.all(Array.from({length:workers},async()=>{while(rows.length){
   try{await run(b,s.url,rows.shift())}catch(e){console.error(e);process.exitCode=1;if(process.env.STOP)break}
  }}));
 }finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
