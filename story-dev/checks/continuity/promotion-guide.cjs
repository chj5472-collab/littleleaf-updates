'use strict';
// GAME=<assembled> CHROME=<chromium> OUTPUT=<proof> node checks/continuity/promotion-guide.cjs
// Two isolated saves. Only the starting checkpoints write game state directly.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const serve=require('./serve-game.cjs'),{prep}=require('./village-offers.cjs');
const out=process.env.OUTPUT;
async function play(browser,url,lab){
 const job=lab?'mage':'warrior',second=lab?'druid':'darkKnight',errors=[];
 const t=await browser.newPage({viewport:lab?{width:960,height:540}:{width:1280,height:720}});
 t.on('pageerror',e=>errors.push(e.stack.slice(0,450)));t.setDefaultTimeout(20000);
 const shot=async tag=>{if(out)await t.screenshot({path:path.join(out,second+'-'+tag+'.jpg'),quality:83})};
 const key=k=>t.keyboard.press(k,{delay:42}),idle=async()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle()};
 const move=async x=>{
  const right=await t.evaluate(x=>p.x<x,x),k=right?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(k);
  try{await t.waitForFunction(({right,x})=>right?p.x>=x:p.x<=x,{right,x})}finally{await t.keyboard.up(k)}
 };
 const read=()=>t.evaluate(()=>{
  const hint=LeafFinale.guidance?.(),b=$('questPanel'),u=LeafQuestLog.snapshot(),guide=$('leaf-guide');
  return {name:MAPS[p.map].storyId,x:p.x,y:p.y,level:p.level,second:p.secondJob,step:p.story.journal.finale?.books?.[0]?.step,
   pinned:u.tracked[0],panel:b.open&&!b.hidden&&b.offsetHeight>0,main:b.querySelector('.jrmain')?.innerText,
   hint,card:guide.offsetWidth>0?guide.innerText:'',key:hint?.length?Story.control(hint[0]):null};
 });
 const check=async(tag,action,pattern)=>{
  await idle();
  await t.waitForFunction(action=>document.querySelector('#jrhud .jrmain[data-id="lastleaf:0"]')&&
   (action?LeafFinale.guidance?.()?.[0]===action&&$('leaf-guide').offsetWidth>0:$('leaf-guide').hidden),action,{timeout:3900});
  const s=await read();assert(s.panel);assert.equal(s.pinned,'lastleaf:0');assert.equal(s.second,second);
  assert.match(s.main,pattern);
  if(action){assert(s.card.includes(s.hint[1]));assert(s.card.includes(s.key))}
  console.log(second,tag,JSON.stringify(s));await shot(tag);return s;
 };
 const f8=async()=>{await key('F8');await t.locator('#lab-box[open]').waitFor()};
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  await t.evaluate(prep,{job,id:lab?'magicBolt':'doubleAttack',weapon:lab?'staff':'greatsword',c:0});await idle();
  await t.evaluate(lab=>{
   p.helpSeen={hints:{portal:true,'report-talk':true}};
   if(!lab){
    p.level=30;const key=LeafJobChapters.paths.warrior.at(-1);
    p.story.journal.pilgrimage[key]={step:13,count:0,seen:[]};
    p.story.place=key;p.map=Story.ids[key];initializeStats();p.hp=maxHP();p.mp=maxMP();
   }
   save();
  },lab);
  await rejoin();
  if(lab){
   await f8();await t.selectOption('#lab-career',second);await t.click('#lab-promote');
  }else{
   await move(1415);await key('Space');await t.waitForFunction(()=>StoryEvents.active());await key('Escape');
   await t.click('#chooseDarkKnight');
  }
  await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0');
  const who=/신호수 린 만나기/,hunt=/나루토끼 토벌/;
  const first=await check('arrive','right',who);assert.equal(first.step,0);
  if(lab){
   await f8();await t.click('#lab-guide');await t.waitForFunction(()=>$('leaf-guide').hidden);
   assert((await read()).panel);await f8();await t.click('#lab-guide');
  }
  await rejoin();await check('rejoin','right',who);await move(610);
  await check('speak','talk',who);await key('Space');await t.waitForFunction(()=>StoryEvents.active());
  await t.waitForTimeout(350);await key('Escape');
  const next=await check('accept','right',hunt);assert.equal(next.step,1);assert.match(next.main,/95점/);
  assert.match(next.main,/오른쪽 → 포탈 · 물잠긴 이정표/);
  await move(next.hint[2]-46);
  if(lab)await t.waitForFunction(()=>Number(getComputedStyle($('questPanel')).opacity)<.3);
  await check('portal','dropThrough',hunt);await key('ArrowDown');
  await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');
  await t.waitForFunction(()=>Number(getComputedStyle($('questPanel')).opacity)>.8);
  const field=await check('hunt',null,hunt);assert.deepEqual(field.hint,[]);
  await move(217);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0');
  await check('return','right',hunt);assert.deepEqual(errors,[]);
 }catch(e){await shot('fail');console.log('FAIL',await read().catch(()=>{}),errors);throw e}
 finally{await t.close()}
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 try{for(const lab of [true,false])if(!process.argv[2]||process.argv[2]===(lab?'lab':'normal'))await play(b,s.url,lab)}
 finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
