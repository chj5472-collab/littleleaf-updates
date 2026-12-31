'use strict';
// Prepared chapter and staged first kill. The rematch hit, revival and pickup use game input.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'guardian-receipt';
require('node:fs').mkdirSync(out,{recursive:true});
function equip(role){
 if(!LeafCareerLab.level(60))throw Error('level');
 if(role==='shadowArcher'){
  while((p.jobSkills.abyssPiercer||0)<15)if(!learnJobSkill('abyssPiercer'))throw Error('learn');
  placeOnKeyboard(keyboardControl('abyssPiercer'),'KeyD');
 }else{
  if(!p.jobSkills.siegeMarch&&!LeafCareerLab.grantUltimate('siegeMarch'))throw Error('quest grant');
  placeOnKeyboard(keyboardControl('siegeMode'),'KeyD');
  placeOnKeyboard(keyboardControl('siegeMarch'),'KeyF');
 }
 const b=p.story.journal.finale.books[5];
 Object.assign(b,{step:4,boss:0,first:LeafFinale.goal(5,1),last:LeafFinale.goal(5,3)});
 p.hp=maxHP();p.mp=maxMP();
 const spring=MAPS[Story.ids.finale_5_0].spring;
 p.story.springs={active:{[spring.id]:true},last:spring.id};
 if(Story.god||!save())throw Error('unsaved setup');
 loadMap(Story.ids.finale_5_4);
}
function status(){
 const b=p.story.journal.finale.books[5];
 return {map:MAPS[p.map].storyId,job:p.secondJob,place:p.story.place,hp:p.hp,mp:p.mp,x:p.x,dx:mobs[0]?.x-p.x,weapon:p.equipment.weapon,
  boss:b.boss,step:b.step,guardian:mobs.filter(m=>m.alive&&m.finaleBoss).length,
  trophy:b.keeperDrop,info:Story.keeperLoot(),size:p.gear.inventory.length,kills:p.kills,
  spring:LeafSprings.snapshot(),max:maxHP(),last:p.story.springs?.last,worn:p.gear.firstEquipped,cd:{...jobCooldowns},action:action?.kind};
}
async function run(browser,url,role,dir,mode=false){
 const t=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 t.on('pageerror',e=>errors.push(e.stack.slice(0,270)));
 t.setDefaultTimeout(20000);
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0);
 const key=s=>t.keyboard.press(s,{delay:35});
 const shot=n=>t.screenshot({path:require('node:path').join(out,n+'.jpg'),quality:80});
 const rejoin=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
 };
 const archer=role==='shadowArcher',distance=archer?24:340;
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,role);await idle();
  await t.evaluate(equip,role);await idle();await rejoin();
  await t.locator('#titleScreen').waitFor({state:'hidden'});
  const read=()=>t.evaluate(status),move=async x=>{
   const right=await t.evaluate(x=>p.x<x,x),k=right?'ArrowRight':'ArrowLeft';
   await t.keyboard.down(k);
   try{await t.waitForFunction(([x,r])=>r?p.x>=x:p.x<=x,[x,right])}finally{await t.keyboard.up(k)}
   await t.waitForTimeout(140);
  };
  const row=await t.evaluate(()=>{
    if(Story.god)throw Error("god");
    damageMob(mobs.find(m=>m.finaleBoss&&m.alive),'basic',1,1e8,0,false);
    return p.story.journal.finale.books[5].keeperDrop;
  });
  const checkHint=async phase=>{
   await t.waitForFunction(phase=>{
    const hud=document.querySelector('#jrhud [data-id="lastleaf:5"]')?.innerText;
    if(!hud)return false;
    const q=LeafQuestLog.snapshot().quests.find(o=>o.id==='lastleaf:5');
    if(phase==='home')return !q.keeperHint&&q.description.includes('첫 처치 장비가 남아')&&hud.includes('보고');
    if(phase==='taken')return !q.keeperHint&&!q.description.includes('첫 처치 장비가 남아')&&hud.includes('중앙 금빛 표식')&&hud.includes('보고');
    return q.keeperHint&&hud.includes(q.keeperHint)&&!hud.includes('귀환')&&!hud.includes('보고')&&
     (phase!=='within'||q.keeperHint===Story.control('pickup')+' · 수호자 장비 줍기');
   },phase,{timeout:6000});
   const info=await t.evaluate(()=>{
    const q=LeafQuestLog.snapshot().quests.find(o=>o.id==='lastleaf:5');
    return {status:q.status,dest:MAPS[q.map].storyId,arrow:Story.keeperLoot()?.slice(0,2),
     cue:q.keeperHint,hud:document.querySelector('#jrhud [data-id="lastleaf:5"]').innerText};
   });
   assert.equal(info.status,'ready');assert.equal(info.dest,'finale_5_0');
   if(info.cue)assert(info.cue.includes(info.arrow[1]));
   console.log('TROPHY_HINT',phase,JSON.stringify(info));await shot('keeper-'+phase);
  };
  assert(row?.itemId);await checkHint('fallen');await rejoin();await move(988);
  const ready=await read();console.log('BEFORE_RETRY',JSON.stringify(ready));
  assert.deepEqual(ready.trophy,row);assert.equal(ready.boss,1);assert.equal(ready.kills,1);
  await t.evaluate(()=>{p.hp=1;hud()});
  await key('Space');await t.waitForFunction(()=>mobs.some(m=>m.alive&&m.finaleRematch));
  await shot('rematch');
  await t.keyboard.down('ArrowRight');
  try{await t.waitForFunction(()=>p.hp<=0||MAPS[p.map].storyId==='finale_5_0')}finally{await t.keyboard.up('ArrowRight')}
  await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_5_0'&&p.hp===maxHP());await idle();const spring=await read();
  console.log('REVIVED',JSON.stringify(spring));await shot('revived');
  assert.equal(spring.last,spring.spring.id);assert(spring.spring.near);assert.equal(spring.kills,1);assert.deepEqual(spring.trophy,row);
  await rejoin();let again=await read();assert.equal(again.map,spring.map);assert.equal(again.boss,1);assert.deepEqual(again.trophy,row);
  await checkHint('home');
  // Skip the already traversed fields. No equipment or claim is given here.
  await t.evaluate(()=>loadMap(Story.ids.finale_5_4));await idle();await t.waitForFunction(()=>Story.keeperLoot());
  await move((await read()).info[2]-45);await checkHint('within');await key('KeyZ');
  await t.waitForFunction(()=>!p.story.journal.finale.books[5].keeperDrop);await t.waitForTimeout(350);
  await checkHint('taken');
  const claimed=await read(),item=await t.evaluate(()=>p.gear.inventory.at(-1));
  assert.equal(item.itemId,row.itemId);assert.equal(item.options.length,row.lines);assert.equal(claimed.size,1);
  console.log("AFTER_RETRY",JSON.stringify({claimed,item}));
  await key('KeyI');const title=await t.evaluate(id=>LeafFirstJob.get(id).name,item.itemId);
  const bag=t.locator('.ll-bag[data-tab="장비"] .ll-cell[aria-label^="'+title+' ·"]');
  await bag.waitFor({state:'visible'});await bag.dblclick({delay:60});
  await t.waitForFunction(uid=>Object.values(p.gear.firstEquipped||{}).includes(uid),item.uid);
  await t.waitForTimeout(320);await bag.hover();await t.waitForTimeout(180);await shot('earned-gear');await key('Escape');await idle();
  await rejoin();let kept=await read();
  assert.equal(kept.kills,1);assert(!kept.trophy);assert.equal(kept.size,1);assert(Object.values(kept.worn).includes(item.uid));
  assert.deepEqual(errors,[]);console.log('RETRY_PASS',JSON.stringify(kept));
 }catch(e){await shot('retry-issue');console.error('RETRY_HUD',await t.evaluate(()=>JSON.stringify({text:document.getElementById('jrhud')?.innerText,current:LeafFinale.log()?.at(-1)?.keeperHint,guide:Story.keeperLoot()})).catch(String));console.error('RETRY_FAIL',e.stack,JSON.stringify({errors,values:await t.evaluate(status).catch(String)}));process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const game=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu']});
 try{await run(browser,game.url,'shadowArcher',1)}finally{await browser.close();game.close()}
})();
