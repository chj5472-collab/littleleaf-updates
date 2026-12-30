'use strict';
// Stage each investigation at the third clue and use the keyboard for the
// dialogue, both choices, assist option, report and slot restore.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),serve=require('./serve-game.cjs');
const {prep,skills}=require('./village-offers.cjs');
const out=path.resolve(process.env.OUTPUT||'answer-proof');
fs.mkdirSync(out,{recursive:true});
const cases=[['fighter','cinderpit',2],['fighter','tidebreak',1],['mage','vowelspring',3]]
 .flatMap(r=>[0,1].map(pick=>[...r,pick]));
function position(x){
 TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true,dir:1});
 immune=90;cam=cameraForPlayer();
}
function line(){
 const e=document.querySelector('#ld-line'),name=document.querySelector('#ld-name'),face=document.querySelector('.ld-portrait');
 if(!StoryDialogue.active()||!e?.getClientRects().length)return;
 return {speaker:name.innerText,hero:!!name.closest('.ld-right'),text:e.innerText,portrait:face.dataset.face,
  art:face.style.backgroundImage!=='none',expression:face.dataset.expression,
  overflow:e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2,
  full:document.querySelector('.ld-next span')?.textContent!=='바로 보기'};
}

function stage({key,c}){
 const j=p.story.journal;
 j.pilgrimage[key]={step:6,count:1,seen:[key+'_seal_1']};
 p.level=12+5*c;p.xp=0;
 p.hp=maxHP();p.mp=maxMP();
 const q=LeafJobChapters.active().current();
 if(q.id!=='vow:'+key+':6')throw Error(q.id);
 loadMap(Story.ids[q.map]);StoryLedger.session(p,0);immune=90;
 if(!save())throw Error('temporary slot save failed');
}
function state(key){
 const j=p.story.journal,v=j.pilgrimage[key],w=j.witnesses?.['vow:'+key+':6'];
 return {slot:activeCharacterSlot,map:MAPS[p.map].storyId,hero:custom.name,step:v.step,pick:w?.pick,help:w?.assisted,
    playing:StoryEvents.active(),line:document.querySelector('#ld-line')?.innerText,job:p.job,level:p.level,xp:p.xp};
}
async function run(browser,url,[job,key,c,pick]){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],keys=[],speech=[];
 page.setDefaultTimeout(22000);
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n),snap=()=>read(state,key);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&!LeafEpisodes.active());
 const press=(k='Space')=>{keys.push(k);return page.keyboard.press(k,{delay:40})};
 const shot=id=>page.screenshot({path:path.join(out,key+'-'+pick+'-'+id+'.jpg'),quality:88});
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();await wait(340);
  await page.locator('#titleScreen').waitFor({state:'hidden'});
  await page.locator('#world').waitFor({state:'visible'});
  assert.equal((await snap()).slot,0);
 };
 async function visit(id,select,expect=[]){
  await idle();await wait(240);await press();
  await page.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());
  const lines=[];let chosen=false;
  for(let i=0;i<550;i++){
   await wait(110);
   const [talk,open,active]=await read(()=>[StoryDialogue.active(),!!document.querySelector('.ls-crossroads button')?.getClientRects().length,StoryEvents.active()]);
   if(open){
    assert(!chosen&&select!=null,'unexpected choice during '+id);
    // sequence.js ignores confirmations in the 350 ms after opening.
    await wait(470);
    if(select)await press('ArrowDown');
    assert.equal(await read(()=>[...document.querySelectorAll('.ls-crossroads button')].indexOf(document.activeElement)),select);
    await wait(130);await press();chosen=true;await wait(260);continue;
   }
   if(talk){
    const v=await read(line);
    if(!v?.full||!v.text)continue;
    {
     lines.push(v.text);speech.push({id,...v});
     if(expect.includes(v.text)&&expect.indexOf(v.text)<2){
      await shot(id+'-'+expect.indexOf(v.text));
      assert(v.art&&!v.overflow,JSON.stringify(v));
      console.log('CLUE_LINE',job,id,v.speaker,v.text);
     }
    }
    await press();
    // Never send the reveal input near the final glyph of a short line.
    await wait(85);
   }else if(!active){
    await wait(230);
    if(await read(()=>!StoryEvents.active()&&!StoryDialogue.active()))break;
   }
  }
  await idle();
  if(select!=null)assert(chosen,id+' missing choice');
  for(const text of expect)assert(lines.includes(text),JSON.stringify({job,id,text,lines}));
 }
 try{
  const [weapon,id]=skills[job];
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,weapon,id,c});await idle();await read(stage,{key,c});await idle();await reload();
  const scene=await read(key=>{
   const a=LeafFieldStories.field();
   if(a?.q.id!=='vow:'+key+':6')throw Error('unexpected field '+a?.q.id);
   return {x:LeafFieldStories.speakerX()-110,q:a.q.line,xp:Math.round(xpToNextLevel(a.q.level)*.2),
    witness:LeafJobChapters.active().plan().people[a.q.who],middle:LeafRoadVoices[key].middle,
    intro:a.event.intro,choices:a.event.choices};
  },key);
  const say=words=>words.map(t=>t.replace(/^@/,''));
  await read(position,scene.x);await wait(300);
  const seq=[scene.q,...scene.middle,...say(scene.intro),...say(scene.choices[pick].start)];
  const expect=[seq[2],seq[6],...seq.filter((s,i)=>i!==2&&i!==6)];
  await visit('lead',pick,expect);
  const first=await snap();assert.equal(first.pick,pick);assert.equal(first.step,6);assert.equal(first.xp,0);
  const lead=speech.filter(t=>t.id==='lead').filter((v,i,a)=>!i||a[i-1].text!==v.text);
  assert.deepEqual(lead.map(t=>t.text),seq);
  for(let i=1;i<=scene.middle.length;i++){
   assert.equal(lead[i].speaker,i%2?scene.witness:first.hero,JSON.stringify(lead[i]));
   assert(!lead[i].overflow&&lead[i].art,JSON.stringify(lead[i]));
  }
  await reload();const kept=await snap();assert.equal(kept.pick,pick);assert.equal(kept.xp,0);
  await read(position,scene.x);await wait(280);
  await visit('reply',1,say(scene.choices[pick].end));
  const earned=await snap();assert.equal(earned.step,7);assert.equal(earned.xp,scene.xp);
  assert.equal(earned.pick,pick);assert(earned.help);await reload();
  const saved=await snap();assert.equal(saved.step,7);assert.equal(saved.xp,scene.xp);assert.equal(saved.pick,pick);
  assert.deepEqual(errors,[]);
  console.log('CLUE_PASS',key,pick,first.level,scene.xp,lead.length,speech.length);
 }catch(e){
  console.error('CLUE_FAIL',key,pick,String(e).slice(0,650),JSON.stringify(await snap().catch(()=>null)),JSON.stringify(errors).slice(0,400));
  await shot('problem').catch(()=>{});throw e;
 }finally{
  fs.writeFileSync(path.join(out,key+'-'+pick+'.json'),JSON.stringify({job,key,pick,speech,keys,errors},null,2)+'\n');
  await page.close();
 }
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const queue=cases.slice(),failed=[];
  await Promise.all([0,1].map(async()=>{while(queue.length){
   const row=queue.shift();
   try{await run(browser,host.url,row)}catch(e){failed.push(e)}
  }}));
  if(failed.length)throw failed[0];
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
