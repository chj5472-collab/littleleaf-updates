'use strict';
// GAME=<assembled> CHROME=<chromium> OUTPUT=<proof> node checks/continuity/fresh-ultimate.cjs
// Fresh profile. Use the normal UI including F8, with no direct save or position writes.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;
async function play(browser,url){
 const second=process.argv[2]||'darkKnight',errors=[];
 const skill={darkKnight:'abyssJudgment',druid:'druidWorldTree',heavyArcher:'siegeMarch',shadowArcher:'shadowLegion'}[second];
 assert(skill,'Pick a quest ultimate class');
 const t=await browser.newPage({viewport:{width:960,height:540}});
 t.on('pageerror',e=>errors.push(e.stack.slice(0,450)));t.setDefaultTimeout(36000);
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
 await t.click('#titleStart');await t.click('text=새로 만들기');await t.fill('#newCharacterName','전직가');await t.click('text=여성 모험가');await t.click('#createCharacter');
 await t.waitForFunction(()=>started||Array.from(document.querySelectorAll('dialog[open] video')).some(v=>v.currentTime>=10.1),null,{timeout:90000});
 await t.keyboard.press('Enter');
 await t.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:55000});
 for(let n=0;n<30;n++){
  const v=await t.evaluate(()=>[started,!!window.leafLoading,menuOpen,Story.paused,StoryEvents.active(),StoryDialogue.active(),p.story?.id]);
  if(!v[1]&&!v[2]&&!v[3]&&!v[4]&&!v[5])break;
  if(n===0||n%6===0)console.log('START',v);
  await t.keyboard.press(v[5]?'Space':'Escape',{delay:30});await t.waitForTimeout(330);
 }
 await idle();

  const grant=()=>t.evaluate(skill=>{
   const control=keyboardControl(skill);
   return [p.level,p.job,p.secondJob,p.jobSkills?.[skill]||0,p.directKeys,
    Object.values(bindings).find(code=>code&&controlOnKey(code)===control),p.mp,jobCooldowns[skill]||0,p.coins];
  },skill);
  const original=await grant();assert.equal(original[0],1);
  await f8();assert(await t.isDisabled('#lab-ultimate'));
  await t.selectOption('#lab-career',second);await t.click('#lab-promote');
  await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0');
  const who=/신호수 린 만나기/,hunt=/나루토끼 토벌/;
  const first=await check('arrive','right',who);assert.equal(first.step,0);
  assert.equal(first.level,30);
  await f8();assert(await t.isEnabled('#lab-ultimate'));await shot('grant');await t.click('#lab-ultimate');
  await idle();const given=await grant();console.log('Grant',JSON.stringify(given));
  assert.equal(given[0],50);assert.equal(given[3],1);assert(given[6]>=await t.evaluate(id=>JOB_SKILLS[id].mp,skill));
  await check('learned','right',who);
  await f8();assert(await t.isDisabled('#lab-ultimate'));await shot('key');await t.click('#lab-coins');
  await key('F8');await idle();
  const shop=async(x,label)=>{
   await move(x);await t.waitForTimeout(210);await key('Space');
   await t.waitForTimeout(250);
   for(let i=0;i<6&&await t.evaluate(()=>StoryDialogue.active());i++)await key('Space');
   const frame=t.locator('dialog.ll-shop[open]');await frame.waitFor();
   await frame.locator('.lm-market').waitFor();
   assert.deepEqual(await frame.locator('.lm-tab').allInnerTexts(),['구매','판매','재구매']);
   const coins=(await grant()).at(-1);await shot(label);
   await frame.locator('.lm-buy').first().click();
   await frame.getByRole('button',{name:'5개',exact:true}).first().click();
   await frame.locator('.lm-confirm').click();
   assert.equal((await grant()).at(-1),coins-25);
   await key('Escape');await frame.waitFor({state:'hidden'});await idle();
   console.log('SHOP',label,coins-25);
  };
  await shop(409,'blacksmith');
  await move(513);await t.waitForTimeout(210);
  await rejoin();await check('rejoin','right',who);await move(610);
  await check('speak','talk',who);await key('Space');await t.waitForFunction(()=>StoryEvents.active());
  await t.waitForFunction(()=>StoryDialogue.active());
  const speech=[];
  for(let n=0;n<55;n++){
   await t.waitForTimeout(155);
   const row=await t.evaluate(()=>StoryDialogue.active()?[$('ld-name').textContent,$('ld-line').textContent,document.querySelector('#leaf-dialogue .ld-next span').textContent]:null);
   if(!row)break;
   if(row[2]!=='바로 보기'&&speech.at(-1)?.[1]!==row[1]){
    speech.push(row.slice(0,2));
    if(row[1].includes('종이 세 번'))await shot('bell');
    if(row[1].includes('오른쪽 샘'))await shot('spring');
   }
   await key('Space');
  }
  const bell=speech.findIndex(row=>row[1].includes('강바닥에서 종이'));
  console.log('LIN_SCRIPT',second,JSON.stringify(speech));
  assert(bell>=0);assert.match(speech[bell+2][1],/종이 세 번.*파도/);assert.match(speech[bell+3][1],/오른쪽 샘/);
  const next=await check('accept','right',hunt);assert.equal(next.step,1);assert.match(next.main,/95점/);
  assert.match(next.main,/오른쪽 → 포탈 · 물잠긴 이정표/);
  await shop(1510,'vendor');await move(next.hint[2]-46);
  await t.waitForFunction(()=>Number(getComputedStyle($('questPanel')).opacity)<.3);
  await check('portal','dropThrough',hunt);await key('ArrowDown');
  await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');
  await t.waitForFunction(()=>Number(getComputedStyle($('questPanel')).opacity)>.8);
  const field=await check('hunt',null,hunt);assert.deepEqual(field.hint,[]);
  const before=await grant();assert(before[5],'No key for ultimate in fresh slot');
  await key(before[5]);await t.waitForFunction(id=>jobCooldowns[id]>0,skill);
  console.log('CAST',JSON.stringify(await grant()));await t.waitForTimeout(550);await shot('cast');
  await t.waitForFunction(()=>!action&&!Story.paused&&p.hp>0,null,{timeout:28000});
  await t.waitForTimeout(1650);await shot('action-end');
  // Summons keep attacking after the player can move again. Wait for the
  // actual last hit before walking back through the portal on slow machines.
  if(second==='druid'){
   await t.waitForFunction(()=>worldTree===null&&jobCooldowns.druidWorldTree<62&&p.hp>0,null,{timeout:85000});
   await shot('tree-finished');
  }
  if(second==='shadowArcher'){
   await t.waitForFunction(()=>jobCooldowns.shadowLegion<58&&p.hp>0,null,{timeout:48000});
   await shot('legion-return');
  }
  console.log('AFTER',JSON.stringify(await grant()),JSON.stringify(await read()));
  await move(217);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0');
  const result=await check('return','right',hunt);
  const score=await t.evaluate(()=>p.story.journal.finale.books[0].first);
  console.log('SCORE',score);assert(score>0,'no hunt credit after the attack');assert(result.main.includes(score+' / 95점'));
  await rejoin();assert.equal(await t.evaluate(()=>p.story.journal.finale.books[0].first),score);
  assert.equal((await grant())[3],1);assert.equal((await read()).step,1);
  await f8();t.once('dialog',d=>d.accept());await t.click('#lab-undo');await idle();
  await rejoin();assert.deepEqual(await grant(),original);assert.deepEqual(errors,[]);console.log('RESTORED',JSON.stringify(original));
 }catch(e){await shot('fail');console.log('FAIL',await read().catch(()=>{}),errors);throw e}
 finally{await t.close()}
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 try{await play(b,s.url)}
 finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
