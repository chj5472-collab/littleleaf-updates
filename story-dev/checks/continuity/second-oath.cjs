'use strict';
// GAME=/path/to/dist CHROME=/path/to/chromium node second-oath.cjs [warrior|druid|...]
// Each case has a fresh profile. Only the initial Lv.30 town fixture writes game
// state. Approach the teacher, answer/skip, promote and re-enter through the UI.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {promotions}=require('../../second-play.cjs');
const out=path.resolve(process.env.OUTPUT||'/tmp/oath-qa');
const cases=Object.entries(promotions).flatMap(([job,cards])=>
 Object.entries(cards).map(([card,id],i)=>({job,card,id,answer:i<2?i:null,skip:i===3?'opening':i===2?'prompt':null})));

function fixture({job,answer}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='약속';
 const keys=LeafJobChapters.paths[job],key=keys.at(-1);
 const windhaven={version:1,pace:2,route:1,index:LeafChapter.total,history:LeafWindhaven.list(true).map(r=>r.id),
  items:{},huntReports:{},active:null,destinationJob:job,arrivedJob:job,passageJob:job,farewellJob:job,
  broomEquipped:false,gatePermit:true,cityIntro:true,palaceStep:17,patrol:{stage:9,count:0,paid:{}}};
 const journal={version:1,windhaven,pins:[],entries:{},muted:[],
  pilgrimage:Object.fromEntries(keys.map(k=>[k,{step:13,count:0,seen:[]}]))};
 if(job==='warrior')journal.harvest={i:22,items:0,kills:0,sites:[],accepted:false,paid:[]};
 else journal.firstOath={job,stage:7};
 // Deliberately choose the opposite previous route. Old saves may have no trail at all.
 if(answer!==null)journal.firstTrails={[key]:{pick:1-answer,direct:true}};
 if(answer!==null&&job!=='warrior')journal.witnesses={['vow:'+key+':6']:{pick:answer,hits:3}};
 p.story={id:'patrol',items:[],history:{},status:'done',count:30,hotbar:{basic:true,potion:true},chapter:1,journal};
 p.level=30;p.xp=0;setFirstJob(job);p.directKeys=true;
 p.equipment={weapon:({mage:'staff',archer:'shortbow',fighter:'handWrap',warrior:'greatsword'})[job],armor:false};
 initJobState();initializeStats();restoreCharacterQuickbar();p.hp=maxHP();p.mp=maxMP();
 p.map=Story.ids[key];p.story.place=key;
 loadMap(p.map);StoryLedger.session(p,0);
 if(!save())throw Error('Could not save town checkpoint');
}
function state(){
 const j=p.story.journal,key=LeafJobChapters.paths[p.job].at(-1);
 return {slot:activeCharacterSlot,job:p.job,level:p.level,xp:p.xp,map:MAPS[p.map].storyId,
  second:p.secondJob||null,weapon:p.equipment.weapon,skills:advancementSkills().filter(k=>p.jobSkills[k]>0),
  memory:j.witnesses?.['vow:'+key+':6']??null,trail:j.firstTrails?.[key]?.pick??null,step:j.pilgrimage[key].step,
  oath:Object.hasOwn(j.secondOath||{},p.job)?j.secondOath[p.job]:'absent'};
}
async function check(browser,url,c){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),log={...c,opening:[],reply:[],errors:[]};
 const {job,id,card,answer,skip}=c;
 const prefix=path.join(out,job+'-'+id),snap=part=>page.screenshot({path:prefix+'-'+part+'.jpg',quality:83});
 const read=()=>page.evaluate(state),press=code=>page.keyboard.press(code,{delay:30});
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&
  !StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0&&Math.abs(p.vy)<1);
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>log.errors.push(e.stack||e.message));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))log.errors.push(r.status()+' '+r.url())});
 async function rejoin(){
  await page.reload({waitUntil:'domcontentloaded'});
  for(const s of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(s);
  await ready();
 }
 async function approach(){
  const dir=await page.evaluate(()=>Math.sign(MAPS[p.map].width/2-p.x));
  if(dir){
   const key=dir>0?'ArrowRight':'ArrowLeft';
   await page.keyboard.down(key);
   try{await page.waitForFunction(d=>(MAPS[p.map].width/2-p.x)*d<=68,dir)}
   finally{await page.keyboard.up(key)}
  }
  await page.waitForFunction(()=>LeafJobChapters.promotionReady()&&p.y===GROUND&&!p.vx&&!p.vy);
  await press('Space');
 }
 async function lines(target){
  for(let n=0;n<30;n++){
   const mode=await page.waitForFunction(()=>StoryDialogue.active()?'line':
    document.querySelector('#leaf-scene .ls-crossroads')?'prompt':menuOpen==='secondJob'?'cards':false);
   const where=await mode.jsonValue();
   if(where!=='line')return where;
   // Reveal the full line before advancing, rather than relying on typing speed.
   if(await page.locator('.ld-next span').innerText()==='바로 보기')await press('Space');
   await page.waitForFunction(()=>StoryDialogue.active()&&document.querySelector('.ld-next span').textContent==='다음');
   const row=await page.evaluate(()=>[document.querySelector('#ld-name').innerText,document.querySelector('#ld-line').innerText]);
   assert(row[1]&&!/undefined|\[object Object\]/.test(row[1]),JSON.stringify(row));
   target.push(row);
   if(target===log.opening&&target.length===3&&!skip&&job!=='warrior')await snap('memory');
   if(target===log.reply&&target.length===1)await snap('reply');
   await press('Space');
  }
  throw Error('Oath dialogue did not finish');
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(fixture,c);await ready();await rejoin();
  log.before=await read();
  assert.equal(log.before.oath,'absent');assert.equal(log.before.trail,skip?null:1-answer);
  assert.equal(log.before.job,job);assert.equal(log.before.level,30);assert.equal(log.before.second,null);
  await approach();
  if(skip==='opening'){
   await page.waitForFunction(()=>StoryDialogue.active());await press('Escape');
  }else{
   assert.equal(await lines(log.opening),'prompt');
   const extra=!skip&&job!=='warrior';
   assert.equal(log.opening.length,extra?5:3);
   assert.deepEqual(log.before.memory,extra?{pick:answer,hits:3}:null);
   if(extra){
    const motif={mage:['손바닥','씨앗'],archer:['그릇','주먹밥'],fighter:['얼굴','출석부']}[job][answer];
    assert(log.opening[2][1].includes(motif),JSON.stringify(log.opening));
    assert.equal(log.opening[2][0],log.opening[0][0]);assert.equal(log.opening[3][0],log.opening[1][0]);
    console.log('OATH_MEMORY',job,answer,id,log.opening[2][1]);
   }
   const panel=page.locator('#leaf-scene .ls-crossroads'),buttons=panel.locator('button');
   log.question=await panel.locator('p').innerText();log.options=await buttons.allInnerTexts();
   assert(log.question&&log.options.length===2&&log.options.every(Boolean)&&log.options[0]!==log.options[1]);
   assert.equal((await read()).oath,'absent');
   await press('ArrowDown');if(answer===0)await press('ArrowUp');
   assert.equal(await buttons.evaluateAll(a=>a.indexOf(document.activeElement)),answer??1);
   await snap('prompt');
   if(skip==='prompt')await press('Escape');
   else{
    await page.waitForTimeout(365); // The scene ignores confirmations for the first 350 ms.
    await press('Enter');assert.equal(await lines(log.reply),'cards');assert(log.reply.length);
   }
  }
  await page.waitForFunction(()=>menuOpen==='secondJob'&&!Story.paused&&!StoryEvents.active());
  const visible=await page.locator('#secondJobPanel .character-card:visible').evaluateAll(a=>a.map(b=>b.id).sort());
  assert.deepEqual(visible,Object.keys(promotions[job]).map(k=>'choose'+k).sort());
  await page.click('#choose'+card);await page.waitForFunction(()=>p.secondJob&&MAPS[p.map].storyId==='finale_0_0');await ready();
  log.after=await read();
  assert.deepEqual(log.after,{...log.before,second:id,map:'finale_0_0',oath:answer??'absent',weapon:log.after.weapon,skills:log.after.skills});
  assert(log.after.weapon&&log.after.skills.length,'Missing promotion loadout');
  await snap('promoted');await rejoin();log.reloaded=await read();assert.deepEqual(log.reloaded,log.after);
  assert.deepEqual(log.errors,[]);
  console.log('SECOND_OATH_OK',job,answer??skip,id,log.reloaded.map);
  return log;
 }catch(e){
  log.failure=e.stack;
  await snap('failed').catch(()=>{});
  throw e;
 }finally{
  await page.close();
  fs.writeFileSync(prefix+'.json',JSON.stringify(log,null,2));
 }
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const filter=process.argv.slice(2),selected=cases.filter(c=>!filter.length||filter.includes(c.job)||filter.includes(c.id));
 assert(selected.length,'No matching first or second job');
 const server=await serve(),results=[];
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox']});
 try{
  for(const c of selected){
   try{results.push(await check(browser,server.url,c))}
   catch(e){console.error('SECOND_OATH_FAIL',c.id,e.stack);process.exitCode=1}
  }
  for(const job of Object.keys(promotions)){
   const answers=results.filter(r=>r.job===job&&!r.skip);
   if(answers.length===2)assert.notDeepEqual(answers[0].reply,answers[1].reply,'Identical replies for '+job);
  }
 }finally{await browser.close();server.close()}
}
module.exports={fixture};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
