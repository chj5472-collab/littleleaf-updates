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
  await f8();
  const rows=await ev(()=>{
   const el=k=>document.querySelector('#lab-'+k),all=[];
   const pick=(k,v)=>{el(k).value=v;el(k).dispatchEvent(new Event('change'))};
   for(const j of [...el('job').options]){
    pick('job',j.value);
    for(const g of [...el('section').options]){
     pick('section',g.value);
     for(const row of [...el('stage').options])all.push([j.value,g.value,row.value]);
    }
   }
   return all;
  });
  await key('F8');await idle();
  const jump=async id=>{
   const q=rows.find(x=>x[2]===id);assert(q,id);
   await f8();
   for(const [i,k] of ['job','section','stage'].entries())if(await page.inputValue('#lab-'+k)!==q[i])await page.selectOption('#lab-'+k,q[i]);
   await click('jump');await wait(280);
   const dialog=async()=>ev(()=>[StoryDialogue.active(),StoryEvents.active()]);
   for(let i=0;i<12;i++){
    const [d,s]=await dialog();if(!s&&!d)break;
    await key(d?'Space':'Escape');await wait(210);
   }
   await idle();
   const a=await status();
   const here=await ev(()=>[p.story.journal?.labLate,p.story.journal?.windhaven?.index,p.story.journal?.firstOath?.stage,MAPS[p.map]?.name]);
   await f8();
   const shown=await page.inputValue('#lab-stage');
   console.log('STAGE',id,JSON.stringify(a),JSON.stringify(here),shown);
   await shot('visit-'+id.replace(/:/g,'-'));
   await key('F8');
   assert.equal(shown,id);
   if(q[0]==='finale'){assert(a[2]);assert.equal(here[0],id)}
   else if(q[1]==='oath'){assert(!a[1]);assert(!a[2]);assert.equal(here[2],0)}
   else assert.equal(a[1],q[0]);
  };
  for(const id of ['side:milly-bracelet','caldeon:cloverPatrol','side:albert-1','oath:archer:0','vow:pinewatch:0','vow:vowelspring:7','vow:openhand','late:0:grove','late:5:main:5','late:5:routes','late:5:deep']){
   await jump(id);
  }
  await f8();await click('undo');await idle();assert.deepEqual(await status(),before);
  await rejoin();assert.deepEqual(await status(),before);
  assert.deepEqual(errors,[]);console.log('LAB_PASS');
 }catch(e){await shot('failure-branches').catch(()=>{});console.log('FAIL_STATE',JSON.stringify(await status().catch(()=>null)));throw e}
 finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
