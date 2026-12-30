'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {prep}=require('./village-offers.cjs');
const serve=require('./serve-game.cjs');
async function run(){
 const s=await serve(),errors=[],out=process.env.OUTPUT||'./lab-journey';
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
  await idle();const before=await status();console.log('SLOT',JSON.stringify(before));
  await f8();await shot('review-f8');
  const result=await ev(()=>{
   const el=k=>document.getElementById('lab-'+k),rows=[],jobs={};
   const sel=(k,v)=>{el(k).value=v;el(k).dispatchEvent(new Event('change'))};
   for(const j of [...el('job').options]){
    sel('job',j.value);let n=0;
    for(const group of [...el('section').options]){
     sel('section',group.value);
     for(const stage of [...el('stage').options]){
      rows.push([j.value,group.value,stage.value,stage.text]);n++;
     }
    }
    jobs[j.value]=n;
   }
   return {jobs,rows,careers:[...el('career').options].map(o=>o.value),levels:el('preset').options.length-1};
  });
  fs.writeFileSync(out+'/quests-f8.json',JSON.stringify(result,null,1));
  console.log('LAB',result.rows.length,JSON.stringify(result.jobs),result.levels,result.careers.length);
  assert.equal(result.levels,60);assert.equal(result.careers.length,13);
  const ids=result.rows.map(x=>x[2]);
  console.log('BAD_IDS',ids.filter((x,i)=>x==='undefined'||!x||ids.indexOf(x)!==i).slice(0,10));
  assert.equal(ids.length,new Set(ids).size);
  assert(result.rows.every(x=>x[2]&&x[3]&&!x[3].includes('undefined')));
  await page.fill('#lab-lookup','수확제의 마지막 손님');await wait(150);await shot('search-f8');assert.equal(await page.inputValue('#lab-stage'),'harvest:24');
  await page.fill('#lab-lookup','');
  assert.deepEqual(await status(),before);
  assert.deepEqual(result.jobs,{common:32,warrior:94,mage:90,archer:91,fighter:89,guild:12,finale:105});
  await page.selectOption('#lab-preset','60');await click('apply');
  console.log('LEVEL',JSON.stringify(await status()));assert.equal((await status())[0],60);
  if(!process.env.SKIP_ROLE){for(const id of process.env.ALL_ROLES?result.careers:['druid','mechanic','qigong','paladin']){
   await f8();await page.selectOption('#lab-career',id);await page.fill('#lab-level','27');await click('promote');await idle();
   const a=await status();console.log('PROMOTION',JSON.stringify(a));assert.equal(a[0],30);assert.equal(a[2],id);
   if(id==='druid'||id==='paladin'||process.env.RELOAD_ROLES){await rejoin();assert.deepEqual(await status(),a)}
  }
  }await f8();await click('undo');await idle();assert.deepEqual(await status(),before);
  await rejoin();assert.deepEqual(await status(),before);console.log('UNDO_OK');
  for(const q of result.rows.filter(r=>r[2].startsWith('life:'))){
   await f8();for(const [i,k] of ['job','section','stage'].entries())if(await page.inputValue('#lab-'+k)!==q[i])await page.selectOption('#lab-'+k,q[i]);
   await click('jump');
   const card=page.locator('.life-task').filter({hasText:q[3]}).first();
   await card.waitFor({timeout:5000});
   console.log('LIFE',q[2],await card.isVisible());
   await key('Escape');await idle();
   assert.deepEqual(await status(),before);
  }
  for(const id of (process.env.STAGES||'guild:mine,first,guild:gather,late,guild:explore,harvest:24,grass').split(',')){
   const q=id==='first'?result.rows.find(x=>x[0]==='mage'&&x[1].startsWith('pilgrim-')):id==='late'?result.rows.find(x=>x[0]==='finale'):result.rows.find(x=>x[2]===id);
   assert(q,id);
   await f8();for(const [i,k] of ['job','section','stage'].entries())if(await page.inputValue('#lab-'+k)!==q[i])await page.selectOption('#lab-'+k,q[i]);
   if(id==='first')await shot('first-f8');
   const life=()=>ev(()=>[p.story.life?.guild,p.story.gathering]);
   const keep=id==='grass'?await life():null;
   await click(id.startsWith('guild:')?'objective':'jump');console.log('STAGE',q[2],JSON.stringify(await status()));await wait(420);
   if(await ev(()=>StoryDialogue.active()||StoryEvents.active())){await key('Escape');await wait(280)}
   if(id==='first')assert.equal((await status())[1],'mage');
   if(id==='late')assert.equal((await status())[4],'finale_0_0');
   if(id==='harvest:24')assert.equal((await status())[4],'boriyeoul');
   if(id==='guild:explore'&&!process.env.STAGES)assert.equal((await status())[2],'elementalMaster');
   if(id==='grass'){
    assert(keep[0]?.tools?.mine);
    assert.deepEqual(await life(),keep);await rejoin();assert.deepEqual(await life(),keep);
    console.log('LIFE_SAVE_OK');
   }
   if(id.startsWith('guild:')){
    assert.equal((await status())[7],id);
    assert(await ev(()=>!!LeafRoads.fieldEligible(MAPS[p.map])),'field '+id);
    await f8();await click('finish');await idle();
    const state=await ev(id=>LeafGuild.log().find(q=>q.id===id)?.status,id);
    assert.equal(state,'ready');console.log('GUILD',id,state);
   }
  }
  assert.deepEqual(errors,[]);console.log('LAB_PASS');
 }catch(e){await shot('failure-f8').catch(()=>{});console.log('FAIL_STATE',JSON.stringify(await status().catch(()=>null)));throw e}
 finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
