'use strict';
// Begin on the 19th kill of a mastery lesson in a disposable Lv60 slot.
// Only the initial setup, positions and HP of the final target are staged.
const {chromium}=require('playwright'),{prep}=require('./journal-play.cjs'),serve=require('./serve-game.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const output=process.env.OUTPUT||'mastery-replay';fs.mkdirSync(output,{recursive:true});
const careers={
 darkKnight:['warrior','greatsword','abyssJudgment'],
 druid:['mage','staff','druidWorldTree'],
 heavyArcher:['archer','longbow','siegeMarch'],
 shadowArcher:['archer','shortbow','shadowLegion']
};
async function run(browser,url,second){
 const [job,weapon,skill]=careers[second],t=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 t.setDefaultTimeout(25000);t.on('pageerror',e=>errors.push(e.stack.slice(0,280)));t.on('dialog',d=>d.accept());
 t.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
 const shot=key=>t.screenshot({path:path.join(output,second+'-'+key+'.jpg'),quality:78});
 const key=k=>t.keyboard.press(k,{delay:55});
 const ready=async()=>{await t.waitForFunction(()=>started&&!menuOpen&&!Story.paused&&!window.leafLoading&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);await t.waitForTimeout(200)};
 const reload=async()=>{await t.reload({waitUntil:'domcontentloaded'});for(const s of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(s);await ready()};
 const lab=async()=>{await key('F8');await t.locator('#lab-box[open]').waitFor()};
 const snapshot=()=>t.evaluate(skill=>{
  const m=LeafQuestLog.snapshot().quests.find(q=>q.id==='mastery:'+skill);
  const id=keyboardControl(skill),code=Object.values(bindings).find(k=>k&&controlOnKey(k)===id);
  return {level:p.level,second:p.secondJob,xp:p.xp,sp:advancementPoints(),map:MAPS[p.map].storyId,coins:p.coins,
   count:p.story.journal.mastery?.[skill],status:m?.status,rank:p.jobSkills[skill]||0,key:code||null,owned:quickConfig.learned.filter(k=>k===skill).length};
 },skill);
 let step='start';
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  await t.evaluate(prep,{job,second,weapon,skills:[],level:60,c:5,field:0});await ready();
  await t.evaluate(skill=>{
   p.directKeys=true;p.story.hotbar={basic:true,potion:true};p.story.journal.mastery={[skill]:19};
   if(controlOnKey('KeyX')!=='basic')placeOnKeyboard('basic','KeyX');
   if(!save())throw Error('sample save');
  },skill);await reload();
  const pre=await snapshot();assert.equal(pre.count,19);assert.equal(pre.status,'active');assert.equal(pre.rank,0);
  step='grant';await lab();await t.click('#lab-ultimate');await ready();const grant=await snapshot();
  assert.equal(grant.rank,1);assert.equal(grant.count,20);assert.equal(grant.sp,pre.sp);assert.equal(grant.owned,1);
  await reload();assert.deepEqual(await snapshot(),grant);
  step='restore';await lab();await t.click('#lab-undo');await ready();await reload();assert.deepEqual(await snapshot(),pre);
  step='field';
  const travel=async to=>{
   await t.evaluate(to=>{
    const x=MAPS[p.map].localLinks.find(l=>l.to===to)?.x;if(!Number.isFinite(x))throw Error(to);
    TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
   },to);await t.waitForTimeout(300);await key('ArrowDown');
   await t.waitForFunction(to=>MAPS[p.map].storyId===to,to);await ready();
  };
  await travel('finale_5_1');
  const attack=await t.evaluate(()=>{
   const m=mobs.find(m=>m.alive&&m.finale&&!m.elite&&m.base===GROUND&&m.x>220);
   if(!m)throw Error('target');m.hp=1;m.stun=4;
   TerrainTraversal.detach();Object.assign(p,{x:m.x-(p.job==='warrior'?52:190),y:GROUND,vx:0,vy:0,dir:1,onGround:true});cam=cameraForPlayer();hud();
   return [m.name,m.x,p.x,controlOnKey('KeyX')];
  });
  step='20th';console.log('TARGET',second,attack);await t.waitForTimeout(170);await key('KeyX');
  await t.waitForFunction(skill=>p.story.journal.mastery[skill]===20,skill,{timeout:5000});
  const readyRow=await snapshot();assert.equal(readyRow.status,'ready');assert.equal(readyRow.rank,0);
  await t.waitForFunction(()=>!action&&p.hp>0);await shot('20');await travel('finale_5_0');await reload();
  assert.equal((await snapshot()).status,'ready');
  step='report';const talkAt=process.env.LEAF_HALF_STEP==='1'?1115.25:1127;await t.evaluate(x=>{
   TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:1,onGround:true});cam=cameraForPlayer();hud();
  },talkAt);await t.waitForTimeout(230);assert.equal(await t.evaluate(()=>p.x),talkAt);await key('Space');await t.waitForFunction(()=>StoryDialogue.active());
  await t.waitForTimeout(350);await shot('report');
  for(let i=0;i<8&&await t.evaluate(()=>StoryDialogue.active()||StoryEvents.active());i++){
   await key('Space');await t.waitForTimeout(290);
  }
  await ready();const earned=await snapshot();
  for(const k of ['level','second','xp','sp','count','status','rank','key','owned'])assert.deepEqual(earned[k],grant[k],k);
  await reload();assert.deepEqual(await snapshot(),earned);await lab();assert(await t.isDisabled('#lab-ultimate'));
  await shot('mentor');await key('F8');await ready();
  step='cast';assert(earned.key);await travel('finale_5_1');
  const before=await t.evaluate(()=>p.mp);await key(earned.key);await t.waitForFunction(skill=>jobCooldowns[skill]>0,skill);
  const cast=await t.evaluate(skill=>({mp:p.mp,cd:jobCooldowns[skill],cost:JOB_SKILLS[skill].mp}),skill);
  assert.equal(before-cast.mp,cast.cost);assert.deepEqual(errors,[]);await t.waitForTimeout(455);await shot('cast');
  console.log('MENTOR_PASS',JSON.stringify({pre,grant,readyRow,earned,before,cast,skill,talkAt}));
 }catch(e){
  console.error('FAILED',second,step,JSON.stringify(await snapshot().catch(()=>null)),JSON.stringify(errors),e);
  await shot('fail').catch(()=>{});process.exitCode=1;
 }finally{await t.close()}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const second of process.argv.length>2?process.argv.slice(2):Object.keys(careers))await run(b,game.url,second)}
 finally{await b.close();game.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
