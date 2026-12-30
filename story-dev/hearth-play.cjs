'use strict';
// Isolated story-dev client. Seed only the bosses and position, then use real
// dialogue keys, decisions, the investigation keyboard, save UI and portals.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [job,partArg='0',mode='full',screen='1280']=process.argv.slice(2);
const part=Number(partArg),i=0;
const weapons={mage:'staff',archer:'shortbow',fighter:'handWrap'};
const base=path.resolve(process.env.GAME||'shortqa/game'),D=process.env.PATROL_OUT||path.join(__dirname,'recheck');
const label=[job,part,mode,screen].join('-');
const chrome=process.env.CHROME||chromium.executablePath(),url=require('node:url').pathToFileURL(path.join(base,'index.html')).href;
const args=['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox',
 '--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage'];
fs.mkdirSync(D,{recursive:true});
assert(fs.existsSync(path.join(base,'index.html')),'Missing game in '+base);
function prep({job,weapon}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='현장검수';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=10;p.secondJob=null;
 const j=p.story.journal;
 j.pilgrimage={};j.windhaven.arrivedJob=job;
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon,armor:false};
 for(const id of jobSkillIds())p.jobSkills[id]=1;
 initJobState();initializeStats();p.hp=maxHP();p.mp=maxMP();p.potions=65;
 const id=LeafJobChapters.paths[job][0];p.map=Story.ids[id];p.story.place=id;
 p.coins=700;p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0},visited:{windhaven:true},until:{}};
 loadMap(p.map);save();
}

function stage({part,mode}){
 const keys=LeafJobChapters.paths[p.job],key=keys[part],j=p.story.journal,old=mode==='old';
 for(const k of keys.slice(0,part))j.pilgrimage[k]={step:13,count:0,seen:[]};
 j.pilgrimage[key]={step:old?13:12,count:0,seen:[]};
 const q=LeafJobChapters.active().current();
 if(!old&&q.id!=='vow:'+key+':12')throw Error('Wrong report '+q.id);
 p.level=14+part*5;p.xp=0;initializeStats();p.hp=maxHP();p.mp=maxMP();immune=90;
 loadMap(Story.ids[key]);
 return {key,id:'vow:'+key+':12',after:part===3?'vow:'+key:'vow:'+keys[part+1]+':0',next:keys[part+1],level:p.level,xp:Math.round(xpToNextLevel(p.level)*.2)};
}
function observe({key,id}){
 const j=p.story.journal,site=LeafHearth.spot(),r=LeafJobChapters.log().find(o=>o.id===id);
 return {x:Math.round(p.x),y:p.y,dir:p.dir,job:p.job,level:p.level,xp:p.xp,map:MAPS[p.map].storyId,mark:j.hearth?.[key],q:LeafJobChapters.active()?.current()?.id,
    event:StoryEvents.active(),lines:StoryDialogue.active(),choice:!!document.querySelector('.ls-crossroads'),
    puzzle:LeafEpisodes.active(),step:j.pilgrimage[key].step,site:site&&{ready:site.ready,done:site.done,name:site.name,x:site.x},
    completed:r?.status,quest:r?.objectives?.[0].label,paused:Story.paused,menu:menuOpen};
}
(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args,headless:true});
 let t,expected;
 const errors=[],misses=[],record=[];
 const state=()=>t.evaluate(observe,expected);
 const snap=async name=>{await t.screenshot({path:path.join(D,label+'-'+name+'.jpg'),quality:83,timeout:11500});record.push([name,await state()])};
 const wait=ms=>t.waitForTimeout(ms),press=(code,d=36)=>t.keyboard.press(code,{delay:d});
 const ready=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
 const play=async()=>{
  await t.waitForFunction(()=>!action&&Math.abs(p.vy)<.01&&!Story.paused);
  await press('Space');await t.waitForFunction(()=>StoryEvents.active(),null,{timeout:11500});
 };
 const jumpTo=async x=>{await t.evaluate(x=>{Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true,dir:1});cam=cameraForPlayer();hud()},x);await wait(140)};
 async function rejoin(){
  await t.reload({waitUntil:'domcontentloaded'});await wait(560);
  await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
  await ready();await wait(250);assert(!await t.locator('#titleStart').isVisible());
 }
 async function walk(x){
  const sx=(await state()).x,dir=sx<x?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(dir);
  try{await t.waitForFunction(([x,sx])=>sx<x?p.x>=x:p.x<=x,[x,sx],{timeout:24500})}
  finally{await t.keyboard.up(dir)}
  await wait(160);
 }
 async function seek(goal){
  for(let n=0;n<210;n++){
   const active=await t.evaluate(()=>({
    playing:StoryEvents.active()||LeafEpisodes.active()||Story.paused,choice:!!document.querySelector('#leaf-scene .ls-crossroads'),
    talk:StoryDialogue.active(),board:LeafEpisodes.active()}));
   if(active[goal]||goal==='end'&&!active.playing)return;
   if(active.talk)await press('Space',28);
   await wait(43);
  }
  throw Error('Timed out finding '+goal)
 }
 async function select(which,key){
  await seek('choice');await wait(410);
  if(which)await press('ArrowDown');
  await snap(key);
  await press('Space');await t.locator('.ls-crossroads').waitFor({state:'hidden',timeout:5500});
 }
 async function solve(partial){
  const actions=JSON.parse(fs.readFileSync(process.env.ROUTE||path.join(__dirname,'hearth-routes.json'),'utf8'))[expected.key];
  const keys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',use:'Space'};
  assert(actions?.length>0);
  const canvas=t.locator('#ll-episode');
  let step=-1;
  for(let n=0;n<actions.length;n++){
   const s=Number(await canvas.getAttribute('data-step'));
   if(s!==step){step=s;await wait(185);await snap('step'+s)}
   if(partial&&n===Math.ceil(actions.length/2)){
    const before=await state();
    await press('KeyH');await wait(120);await snap('hint');
    await press('Escape');await ready();
    assert.equal((await state()).xp,0);await rejoin();
    const after=await state();assert.deepEqual(after.mark,before.mark);assert.equal(after.step,12);
    assert(after.quest.includes('이어'));await snap('resume');
    assert.equal(after.x,1335,'Host restore position');
    await play();await select(0,'again');await seek('board');
   }
   const code=keys[actions[n]];assert(code,'No keyboard mapping '+actions[n]);
   await press(code,45);await wait(58);
  }
  const s=await state();assert(s.mark?.won);assert.equal(s.xp,0);await wait(350);await snap('solved');
  await press('Space');await seek('talk');await snap('ending');await seek('end');
 }
 try{
  t=await browser.newPage({viewport:{width:+screen,height:Math.round(+screen*9/16)}});t.setDefaultTimeout(44000);
  t.on('pageerror',e=>errors.push(e.stack));
  t.on('requestfailed',req=>{if(req.url().startsWith('file:')&&req.failure()?.errorText!=='net::ERR_ABORTED')misses.push(req.url().split('dist/').at(-1))});
  await t.goto(url,{waitUntil:'domcontentloaded',timeout:65000});await wait(450);
  await t.evaluate(prep,{job,weapon:weapons[job]});await ready();
  await t.evaluate(()=>{StoryLedger.session(p,0);save()});
  await rejoin();expected=await t.evaluate(stage,{part,mode});await ready();
  await jumpTo(mode==='old'?(part===3?800:1700):part===1?1490:1340);await t.evaluate(()=>save());await snap('start');
  await play();
  if(mode==='skip') {await press('Escape');await ready()}
  else{
   const hand=mode==='hand';
   await select(hand?1:0,'offer');
   if(hand)await seek('end');
   else {await seek('board');await solve(mode==='full')}
  }
  await ready();const after=await state();
  assert.equal(after.q,expected.after);assert.equal(after.step,13);assert.equal(after.completed,'completed');
  assert.equal(after.xp,mode==='old'?0:expected.xp);assert(after.site?.done);
  if(mode!=='skip'&&mode!=='hand')assert(after.site?.ready&&after.mark?.read);
  await snap('claimed');
  if(mode==='full'){
   if(part===3){
    // A second talk must still go to the mentor. The keepsake must
    // never cover the courier, the spring or the archive.
    assert.equal(after.site.x,856);
    assert(Math.abs(after.x-1440)<=150);
    await play();await seek('talk');await snap('teacher');await seek('end');await ready();
    assert.equal((await state()).xp,after.xp);
    await walk(872);await snap('overlap');
    assert(Math.abs((await state()).x-856)<=60);
   }else{await jumpTo(1784);await snap('overlap');await jumpTo(1682)}
   await t.evaluate(()=>save());
  }
  if(mode!=='skip'&&mode!=='hand'){
   await rejoin();const reopened=await state();
   assert.deepEqual(reopened.mark,after.mark);assert.equal(reopened.xp,after.xp);
   assert.equal(reopened.x,part===3?800:1682,'Table restore position');
   await play();await seek('talk');await snap('visit');await seek('end');
   assert.equal((await state()).xp,after.xp);
  }
  if(part===3){
   await walk(1760);await snap('courier');
   await play();await select(0,'receive');await seek('end');await ready();
   assert.equal((await state()).xp,after.xp);assert.equal((await state()).q,expected.after);
   assert.equal(await t.evaluate(()=>LeafDispatch.log().filter(o=>o.status==='active').length),4);
   await snap('contracts');
   console.log('FAREWELL HANDOFF',label,after.xp,after.q);
  }else if(mode!=='old'){
   await walk(2010);await snap('portal');
   await press('ArrowDown',90);await t.waitForFunction(key=>MAPS[p.map].storyId===key,expected.next,{timeout:14000});await ready();
   assert.equal((await state()).xp,after.xp);
   await snap('arrival');
   if(mode==='full'){
    await rejoin();const arrived=await state();assert.equal(arrived.map,expected.next);
    assert.equal(arrived.q,expected.after);assert.equal(arrived.xp,after.xp);
    await snap('arrived-back');
    if(part===2){
     assert.equal(arrived.level,24);
     const errands=()=>t.evaluate(()=>LeafDispatch.log().map(q=>q.status));
     assert.deepEqual(await errands(),Array(4).fill('available'));
     await walk(1768);await play();await select(0,'four-requests');await seek('end');await ready();
     assert.deepEqual(await errands(),Array(4).fill('active'));
     assert.equal((await state()).xp,after.xp);await rejoin();assert.deepEqual(await errands(),Array(4).fill('active'));
     await snap('saved-four');console.log('REQUESTS',job,arrived.level);
    }
   }
  }
  if(mode==='hand'&&part!==3){
   await t.evaluate(({key})=>{
    const j=p.story.journal;j.pilgrimage[key]={step:11,count:1,seen:[]};
    loadMap(Story.ids[key]);save();hud()
   },expected);await ready();await jumpTo(2130);await walk(2200);await snap('unfinished');
   await press('ArrowDown',90);
   await t.waitForFunction(()=>MAPS[p.map]?.journey?.i===6,null,{timeout:12500});await ready();await wait(850);
   assert.equal((await state()).step,11);assert.equal((await state()).xp,after.xp);
   assert(!await t.evaluate(()=>mobs.some(m=>m.roadBoss&&m.alive)));
   await snap('unfinished-arena');await rejoin();assert.equal((await state()).step,11);
   assert.equal(await t.evaluate(()=>MAPS[p.map].journey?.i),6);
   assert(!await t.evaluate(()=>mobs.some(m=>m.roadBoss&&m.alive)));
   console.log('FAREWELL',job,part);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(misses,[]);
  console.log('PASS',label,after.site.name,after.xp,after.q);
 }catch(e){
  console.error('FAIL',label,e.stack,expected,await state().catch(()=>null),errors,misses);
  await snap('error').catch(()=>{});process.exitCode=1
 }finally{
  fs.writeFileSync(path.join(D,label+'.json'),JSON.stringify({label,expected,errors,misses,record},null,1));
  await browser.close()
 }
})();
