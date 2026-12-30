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
  for(const [id,sid] of [['harvest:4','side:lost-sheep'],['harvest:10','side:mill-repair']]){
   await jump(id);
   const before=await signature();
   const hint=page.locator('#jrhud .jrmain [data-offer="'+sid+'"]');
   await wait(540);
   console.log(id,await status(),await page.locator('#jrhud').innerText());
   await hint.waitFor({timeout:6500});await shot(sid.slice(5));
   await hint.click();await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,sid);
   await shot(sid.slice(5)+'-details');
   await key('Escape');await idle();assert.equal(await signature(),before);
  }
  assert.deepEqual(errors,[]);console.log('PASS barley notices');
 }catch(e){await shot('failure');throw e}finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
