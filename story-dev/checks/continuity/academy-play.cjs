'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {prep}=require('./village-offers.cjs');
const serve=require('./serve-game.cjs');
async function run(){
 const s=await serve(),errors=[],out=process.env.OUTPUT||'./academy-play';
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
 const page=await b.newPage({viewport:{width:960,height:540}});page.setDefaultTimeout(20000);
 page.on('pageerror',e=>{console.log('PAGE',e.stack.slice(0,530));errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,290))});
 page.on('dialog',d=>d.accept());
 const ev=(fn,a)=>page.evaluate(fn,a),key=k=>page.keyboard.press(k,{delay:38}),wait=n=>page.waitForTimeout(n);
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(155)};
 const shot=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:92});
 const status=()=>ev(()=>[p.level,p.job,p.secondJob,p.equipment?.weapon,MAPS[p.map]?.storyId,p.coins,p.xp,p.story?.journal?.labGuild]);
 const f8=async()=>{await idle();await key('F8');await page.locator('#lab-box[open]').waitFor()};
 const click=async id=>{await page.click('#lab-'+id);await wait(150);await page.waitForFunction(()=>!window.leafLoading)};
 const rejoin=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle()};
 try{
  await page.goto(s.url,{waitUntil:'domcontentloaded'});
  await ev(prep,{job:'warrior',id:'doubleAttack',weapon:'greatsword',c:0});

  await rejoin();
  const jump=async id=>{
   await f8();
   await page.selectOption('#lab-job','warrior');
   const pair=await ev(id=>{
    const el=k=>document.getElementById('lab-'+k);
    for(const o of [...el('section').options]){
     el('section').value=o.value;el('section').dispatchEvent(new Event('change'));
     if([...el('stage').options].some(q=>q.value===id))return o.value;
    }
   },id);
   assert(pair,id);await page.selectOption('#lab-stage',id);await click('jump');await wait(300);
   if(await ev(()=>StoryDialogue.active()))await key('Escape');
   await idle();
  };
  const signature=()=>ev(()=>{
   const a=p.story,j=a.journal;
   return JSON.stringify([p.level,p.xp,p.coins,a.springs,j.pins,j.entries,a.fieldXPRemainder,a.barleyXPRemainder,a.ashgateXPRemainder]);
  });
  for(const [id,target] of [['caldeon:patrolLevel',13],['caldeon:training15',15],['harvest:12',20],['harvest:20',25]]){
   await jump(id);
   console.log('JUMP',id,JSON.stringify(await status()));
   const data=await ev(({id,target})=>{
    p.level=target-1;p.xp=17.5;p.hp=maxHP();p.mp=maxMP();hud();
    const v=LeafQuestLog.snapshot(),q=v.quests.find(r=>r.id===id);
    return {main:v.quests.filter(r=>r.type==='main'&&['ready','active'].includes(r.status)).map(r=>r.id),
     status:q?.status,level:q?.level,map:MAPS[q?.map]?.storyId,tracked:v.tracked,last:p.story.springs.last,
     amount:xpToNextLevel(p.level)-p.xp};
   },{id,target});
   console.log('DATA',JSON.stringify(data));
   assert.deepEqual(data.main,[id]);assert.equal(data.tracked[0],id);assert.equal(data.last,'spring_windhaven');
   assert.equal(data.map,({13:'dandelionWay',15:'barleyFields',20:'brookwoodTrail',25:'ag_span'})[target]);
   const before=await signature(),hunt=await ev(({id,target})=>{
    const q=LeafQuestLog.snapshot().quests.find(q=>q.id===id);
    return LeafRoads.academyHunt(q.map,target);
   },{id,target});
   assert.deepEqual(hunt,({13:{mob:'솜털토끼',kills:148},15:{mob:'보리깃꿩',kills:148},20:{mob:'밤송이고슴도치',kills:228},25:{mob:'사슬기병',kills:308}})[target]);
   await wait(725);console.log('HUD',await page.locator('#jrhud').innerText().then(t=>t.replaceAll('\n',' ')));
   const hint=page.locator('#jrhud .jrmain');
   assert.match(await hint.innerText(),/EXP 남음/);assert.equal(await hint.count(),1);
   await key('KeyQ');await page.waitForSelector('#jrwin .speech:visible');
   await page.locator('#jrwin button[data-id="'+id+'"]').first().click();
   await wait(190);await shot('academy-'+target);
   const article=page.locator('#jrwin article:visible').first();console.log('DETAIL',(await article.innerText()).replaceAll('\n',' ').slice(0,309));
   const text=await article.innerText();
   assert(text.includes(hunt.mob)&&text.includes('약 '+hunt.kills+'마리'));
   assert(text.includes(data.amount.toLocaleString('ko-KR')+' EXP 남음'));
   if(target===25){
    assert(text.includes('추가 사냥 없이 달성'));
    assert.equal(await article.locator('[data-prep-map]').count(),6);
   }else{
    const side=({13:'side:milly-bracelet',15:'side:rose-barley',20:'side:albert-1'})[target];
    await article.locator('[data-offer="'+side+'"]').first().click();
    await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,side);
   }
   assert.equal(await signature(),before,'Preview, map links and opening a quest cannot spend carry, claim rewards, accept or pin.');
   await key('Escape');await idle();
   const after=await ev(({id,n})=>{
    gainXP(n);hud();
    const q=LeafQuestLog.snapshot().quests.find(r=>r.id===id);
    return {status:q?.status,map:MAPS[q?.map]?.storyId,kind:q?.objectives[0]?.kind,level:p.level,last:p.story.springs.last};
   },{id,n:data.amount});
   assert.equal(after.level,target);assert.notEqual(after.kind,'level');assert.equal(after.last,data.last);
   if(target<=15){assert.equal(after.status,'ready');assert.equal(after.map,'caldeonAcademy')}
   await wait(575);assert.doesNotMatch(await hint.innerText(),/EXP 남음/);
   console.log('REACHED',target,JSON.stringify(after));
  }
  assert.deepEqual(errors,[]);
 }catch(e){await shot('failure').catch(()=>{});console.log('FAIL_STATE',JSON.stringify(await status().catch(()=>null)));throw e}
 finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
