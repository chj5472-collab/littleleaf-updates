'use strict';
// GAME is the assembled client. Only use ephemeral browser contexts and staged saves.
// Q, comparisons, the previous-region link and the hunt preference use live game interfaces.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {prep,skills}=require('./village-offers.cjs');
function setup({job,kind}){
 const keys=LeafJobChapters.paths[job],key=keys.at(-1),j=p.story.journal;
 j.pilgrimage[key]={step:kind==='guild'?1:13,count:0,seen:[]};
 p.story.gathering={version:1,cooldowns:{}};
 p.story.monsterBook={version:1,entries:{}};
 j.surveys=Object.fromEntries(keys.map(k=>[k,{paid:k===key?{0:10,1:11,2:12,3:13}:{0:10,3:13}}]));
 j.dispatch={[key]:{version:1,marks:{},paid:{1:1,2:1,3:1,4:1,5:1}}};
 j.wayboard={[key]:Object.fromEntries([0,1,2,3,4].map(i=>[i,{paid:10}]))};
 j.pins=[];j.muted=[];
 if(kind==='guild'){
  delete j.dispatch;
  p.story.life={guild:{introduced:true,tools:{mine:1},wear:{mine:30},jobs:{mine:{from:key}}}};
  // An active, pinned survey keeps a separate repair reminder out of tracking.
  j.pins=['survey:'+keys[0]+':1'];
 }else if(kind==='mixed'){
  delete j.dispatch;delete j.wayboard;
  p.story.life={};j.surveys[key]={paid:{0:10,3:13}};
 }else if(kind==='none'){
  for(const k of keys)j.surveys[k].paid={0:10,1:11,2:12,3:13};
 }else if(kind==='mute'){
  j.muted=keys.slice(0,-1).flatMap(k=>[1,2].map(i=>'survey:'+k+':'+i));
 }
 p.level=kind==='far'?28:kind==='mixed'?27:29;p.xp=kind==='far'?1100:kind==='mixed'?10:1700;
 p.hp=maxHP();p.mp=maxMP();hud();
 const snap=LeafQuestLog.snapshot(),q=snap.quests.find(q=>q.oathPlan),plan=q?.oathPlan;
 if(kind==='guild')return {tracking:snap.tracked,note:snap.quests.find(q=>q.id==='guild:mine')?.fieldNote};
 return {level:p.level,job,pin:plan.earlier,nearest:keys.at(-2),xp:plan.other,left:plan.left,solo:plan.huntOnly,local:plan.kills,
   alternative:plan.withEarlier,expected:LeafRoads.trainingKills(plan.fieldMap,plan.immediate+plan.local+plan.other),map:plan.fieldMap,
   next:plan.next?.id,arrived:p.map,id:q.id};
}
function signature(){const j=p.story.journal;return JSON.stringify([p.level,p.xp,p.coins,p.map,j.surveys,j.pilgrimage,j.dispatch,j.wayboard,j.pins,j.muted,j.routeCarry])}
async function play(browser,server,job){
 const pg=await browser.newPage({viewport:job==='mage'?{width:960,height:540}:{width:1280,height:720}}),errors=[];
 pg.setDefaultTimeout(8000);pg.on('pageerror',e=>errors.push(String(e)));
 const use=async k=>pg.keyboard.press(k,{delay:35});
 const idle=()=>pg.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&p.hp>0);
 try{
 await pg.goto(server.url,{waitUntil:'domcontentloaded'});
 await pg.evaluate(prep,{job,c:3,weapon:skills[job][0],id:skills[job][1]});await idle();
 await pg.reload({waitUntil:'domcontentloaded'});await pg.click('#titleStart');await pg.click('.save-slot:not(.empty-slot)');await pg.click('#enterSlot');await idle();
 for(const kind of ['near','far','mixed','none','mute','guild']){
  const before=await pg.evaluate(setup,{job,kind});const saved=await pg.evaluate(signature);
  console.log('PLAN',kind,JSON.stringify(before));
  if(kind==='guild'||kind==='near'||kind==='far'){
   await pg.waitForTimeout(250);await use('KeyQ');
   await pg.waitForSelector('#jrwin .speech:visible');
   if(before.id)await pg.locator('#jrwin button[data-id="'+before.id+'"]').first().click();
   if(kind==='guild'){
    await pg.waitForSelector('#jrwin .speech:visible');
    const txt=await pg.locator('#jrwin article:visible').first().innerText();
    console.log('GUILD',job,txt.includes('마렌에게 보고 시 0 EXP'),txt.slice(-105).replaceAll('\n',' '));
    assert(before.note?.includes('수리'));
    assert(!txt.includes('마렌에게 보고 시 0 EXP'));
   }else{
    const panel=pg.locator('.jroath:visible').first();await panel.waitFor();
    const txt=await panel.innerText();
    console.log('UI',job,kind,txt.replaceAll('\n',' ').slice(0,178));
    assert.equal(before.alternative,before.expected);assert(before.pin.startsWith('survey:'+before.nearest+':'));
    assert(txt.includes('이전 지역 조사까지 보고하면'));assert.equal(txt.includes('30레벨에 도달해요.'),before.expected===0);
    assert(await panel.evaluate(d=>[d,...d.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+2)));
    await panel.locator('.jrtotals button').first().click();
    await pg.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,before.pin);
   }
   await use('Escape');await idle();assert.equal(await pg.evaluate(signature),saved);
  }
  if(kind==='mixed'){
   assert.equal(before.alternative,before.expected);assert(before.alternative<before.local&&before.local<before.solo);
   const alone=await pg.evaluate(({id,map})=>{
    if(!LeafQuestLog.prioritizeHunt(id,map,true,activeCharacterSlot))throw Error('prioritizeHunt');
    const plan=LeafQuestLog.snapshot().quests.find(r=>r.oathPlan)?.oathPlan;
    LeafQuestLog.prioritizeHunt(id,map,false,activeCharacterSlot);return [plan.withEarlier,plan.next,plan.huntOnly];
   },before);
   assert.deepEqual(alone,[null,null,before.solo]); assert.equal(await pg.evaluate(signature),saved);
  }
  if(['mute','none'].includes(kind))assert.equal(before.alternative,null);
 }
 assert.deepEqual(errors,[]);
 }finally{await pg.close()}
}
(async()=>{
 const server=await require('./serve-game.cjs')();
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  for(const job of ['mage','archer','fighter'])await play(browser,server,job);
  console.log('PASS');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
