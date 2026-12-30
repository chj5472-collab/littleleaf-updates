'use strict';
// Browser QA on a private disposable F8 fixture. Run in a scratch output directory:
// GAME=/path/to/game CHROME=/path/to/chromium [LIB=/path/to/checks/continuity] node /path/to/checks/continuity/route-to-oath.cjs fighter
// Repeat for mage and archer. FAST=1 samples fewer reload points. RESUME=1 restarts
// from the last scratch slot after a failure. Never use an actual user profile.
// Accelerated flow test: stand at the destination, simulate repeated normal kills
// with the same fractional EXP calculation, set the last enemy and bosses to 1 HP.
// All portals, clues, dialogue and actual kill triggers run via normal controls.
// Skip optional scenes, accept Maren's prior survey reports, fill the remaining
// EXP at promotion. This does not measure combat difficulty, drops or playtime.
const lib=process.env.LIB||__dirname;
const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright'),
 serve=require(lib+'/serve-game.cjs'),promotion=require(lib+'/promotion.cjs');
const job=process.argv[2]||'fighter',[card,second]=promotion(job),start=Date.now();
const out=job+'-',local=out+'save.json';
function setup(job){
 started=characterCreated=true;activeCharacterSlot=0;custom.name='새싹';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.first(job,10))throw Error('F8 first job failed');
 const town=LeafJobChapters.paths[job][0];
 p.map=Story.ids[town];p.story.place=town;loadMap(p.map);
 StoryLedger.session(p,0);if(!save())throw Error('slot creation');
}
function state(){
 const m=MAPS[p.map],a=LeafJobChapters.active(),q=a?.current(),r=LeafJobChapters.paths[p.job],journal=p.story.journal;
 const prog=r.map(k=>journal?.pilgrimage?.[k]?.step||0);
 const count=a?LeafJobChapters.tally(a.key):0;
 const pick=Array.from(document.querySelectorAll('.ls-crossroads button'),e=>e.textContent);
 const info={oath:journal?.secondOath?.[p.job],job:p.job,second:p.secondJob||null,map:m.storyId,q:q?.id,title:q?.title,kind:q?.kind,level:p.level,xp:p.xp,kills:p.kills||0,count,
  goal:q?.total,prog,k:a?.key,step:a&&prog[r.indexOf(a.key)],target:q?.map,scene:!!StoryEvents.active(),dialogue:!!StoryDialogue.active(),pick,
  pause:!!Story.paused,loading:!!window.leafLoading,busy:!!action,menu:menuOpen,episode:!!window.LeafEpisodes?.active(),hp:p.hp};
 if(!info.loading&&!info.pause&&!info.menu&&!info.second&&a){
  info.guide=LeafRoads.guidance();
  const rows=LeafJobChapters.log();
  info.log=rows.find(row=>row.id===q?.id);
  if(q?.training){
   const surveys=rows.filter(r=>r.id.startsWith('survey:'));
   info.offered=surveys.filter(r=>r.status==='available').length;
   info.paid=surveys.filter(r=>r.claimed).length;
   info.ready=surveys.filter(r=>r.status==='ready').length;
   info.balance=-p.xp;
   for(let i=p.level;i<30;i++)info.balance+=xpToNextLevel(i);
  }
  info.hud=document.querySelector('#jrhud')?.innerText?.slice(0,220);
 }
 return info;
}
function prepare(){
 const m=MAPS[p.map],a=LeafJobChapters.active(),q=a?.current(),book=p.story.journal.pilgrimage?.[a.key],guide=LeafRoads.guidance();
 function stand(x,dir=1,y=GROUND){
  TerrainTraversal.detach();Object.assign(p,{x,y,dir,vx:0,vy:0,onGround:true});cam=cameraForPlayer();
 }
 if(q.training){
  const active=LeafJobChapters.log().find(row=>row.id===q.id)?.oathPlan;
  if(active?.next?.id?.startsWith('survey:')&&active?.immediate>0){
   const tip=active.next;
   if(tip.map!==p.map||tip.x!==guide?.[2])throw Error('Unexpected report '+JSON.stringify(tip));
   stand(tip.x);return {input:bindings.talk||'Space',archive:tip.label,near:LeafRoads.guidance()};
  }
  let gap=-p.xp;for(let n=p.level;n<30;n++)gap+=xpToNextLevel(n);
  const tip=LeafJobChapters.trainingAdvice?.(),remaining=LeafRoads.trainingKills(Story.ids[q.training]);
  gainXP(gap);return {boost:gap,remaining,tip};
 }
 if(q.map!==m.storyId){
  const doors=LeafRoads.gates(),d=doors.find(d=>d.x===guide?.[2])||doors.find(d=>d.to===Story.ids[q.map]);
  if(!d)throw Error('No route from '+m.storyId+' to '+q.map+' '+JSON.stringify({guide,doors}));
  stand(d.x);return {input:bindings.dropThrough||'ArrowDown',to:MAPS[d.to].storyId,near:LeafRoads.guidance()};
 }
 if(q.kind==='kill'&&book.count<q.total){
  const candidates=mobs.filter(m=>m.alive&&m.road&&!m.roadRematch&&(q.target==='*'||m.monsterId===q.target));
  const mob=candidates.find(m=>m.y===GROUND)||candidates[0];if(!mob)return {absent:true};
  if(cool>0)return {cool:true};
  // Simulate only the repeated part of a pack. Use roadAmount and its fractional ledger.
  // Require the last enemy AND every boss to die on a real basic attack.
  const added=q.total-1-book.count;
  let xp=0;
  for(let i=0;i<added;i++){
   const level=candidates[i%candidates.length].level,n=Math.min(29,level,p.level);
   const journal=p.story.journal,paid=(journal.routeCarry||0)+xpToNextLevel(n)/(150+80*Math.max(0,Math.floor((n-10)/5)))*(p.level>level+4?.1:1);
   const delta=Math.floor(paid+1e-8);journal.routeCarry=Math.max(0,paid-delta);xp+=delta;gainXP(delta);book.count++;
  }
  const dir=mob.x<180?-1:1;
  Object.assign(mob,{hp:1,stun:10,knock:0});stand(mob.x-dir*64,dir,mob.y);
  return {input:bindings.basic||'KeyX',attack:mob.name,boss:!!mob.roadBoss,added,xp,weapon:p.equipment?.weapon};
 }
 const inspect=q.kind==='inspect'&&book.count<q.total;
 let x=inspect||q.kind==='talk'?guide?.[2]:null;
 if(!Number.isFinite(x))x=Math.round(m.width/2);
 stand(x);
 return {input:bindings.talk||'Space',x,inspect,near:LeafRoads.guidance()};
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-accelerated-2d-canvas']});
 const page=await browser.newPage({viewport:{width:1138,height:640}});page.setDefaultTimeout(12000);
 const stats={portals:0,rejoins:0,quests:0,actualAttacks:0,bosses:0,hidden:0,simulated:0,boost:0};
 const errors=[],bad=[];page.on('pageerror',e=>{errors.push(e.stack||e.message);console.error('ERROR',e.message)});
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))bad.push(r.url())});
 const sleep=n=>page.waitForTimeout(n),read=()=>page.evaluate(state),press=k=>page.keyboard.press(k);
 const shot=n=>page.screenshot({path:out+n+'.jpg',quality:82,timeout:7000});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0,null,{timeout:20000});
 const log=(...vals)=>{const t=((Date.now()-start)/1000).toFixed(1);console.log(t,...vals);};
 const trace=(...vals)=>fs.appendFileSync(out+'trace.jsonl',JSON.stringify(vals)+'\n');
 const snapshot=async()=>{const raw=await page.evaluate(()=>localStorage.getItem(characterSlotKey(0)));if(raw)fs.writeFileSync(local,raw);return raw&&JSON.parse(raw).p};
 const join=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();await page.evaluate(()=>{Story.god=true});return read()};
 const sig=s=>[s.job,s.second,s.map,s.q,s.count,s.prog,s.level,s.xp,s.kills,s.oath];
 const rejoin=async(s,name)=>{
  const saved=await snapshot();trace('beforeReload',name,s,saved?.story?.place);
  const now=await join();log('RELOAD',name,JSON.stringify(sig(now)));trace('reloaded',name,now);
  assert.deepEqual(sig(now),sig(s),'progress lost on rejoin '+name);stats.rejoins++;
  if(name.endsWith('boss')){
   const duplicates=await page.evaluate(()=>mobs.filter(m=>m.alive&&m.roadBoss&&!m.roadRematch).length);
   assert.equal(duplicates,0,'boss reappeared after credited kill');
  }
 };
 try{
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  if(process.env.RESUME&&fs.existsSync(local))await page.evaluate(raw=>localStorage.setItem(characterSlotKey(0),raw),fs.readFileSync(local,'utf8'));
  else {await page.evaluate(setup,job);await idle()}
  const initial=await join();log('START',JSON.stringify(initial));let prev=initial,stamp,changed=start,selected=false,pending=null;
  let archive=null;const done=new Set(),seen=new Set();
  for(;;){
   const s=await read();
   if(errors.length)throw Error(errors[0]);
   if(s.loading){await sleep(65);continue}
   const token=JSON.stringify([s.map,s.q,s.count,s.prog,s.level,s.second,s.pick]);
   if(token!==stamp){stamp=token;changed=Date.now();trace('state',s)}
   if(Date.now()-changed>19500)throw Error('stuck '+JSON.stringify(s));
   if(s.job!==job||s.hp<=0)throw Error('invalid character');
   if(s.q&&s.q!==prev.q&&!s.second){
    const delta=s.prog.map((v,i)=>v-prev.prog[i]);assert.equal(delta.filter(n=>n===1).length,1);assert(delta.every(n=>n===0||n===1));
    stats.quests++;prev=s;
   }
   if(s.second){
    assert(selected);assert.equal(s.second,second);assert.equal(s.oath,job==='mage'?0:1);assert(s.prog.every(n=>n===13));
    if(s.map!=='finale_0_0'||s.pause||s.menu){await sleep(80);continue}
    await rejoin(s,'promotion');await shot('promoted');assert.equal(errors.length,0);
    assert.deepEqual(bad,[]);assert.equal(stats.hidden,0);
    if(!process.env.RESUME){
     assert.equal(stats.quests,52);assert.equal(stats.portals,31);
     assert.equal(stats.simulated,1184);assert.equal(stats.actualAttacks,20);
     assert.equal(stats.bosses,4);assert(archive?.paid>0);
    }
    log('PASS',job,stats,bad);return;
   }
   if(s.menu==='secondJob'){
    if(selected){await sleep(80);continue}
    assert(s.level>=30&&s.prog.every(n=>n===13));await shot('options');selected=true;await page.click('#choose'+card);continue;
   }
   if(s.episode){await press('Escape');await sleep(95);continue}
   if(s.dialogue||s.scene){
    if(s.step===13&&s.level>=30&&s.pick.length){
     await press('ArrowDown');if(job==='mage')await press('ArrowUp');
     await sleep(375);await press('Enter');
    }else if(s.pick.length&&s.pick.at(-1)?.includes('도움 요청')){await sleep(320);await page.locator('.ls-crossroads button').nth(1).click({timeout:2400})}
    else if(s.kind==='talk'&&!s.pick.length){if(s.dialogue)await press('Space')}
    else await press('Escape');
    await sleep(70);continue;
   }
   if(s.pause||s.busy||selected){await sleep(72);continue}
   if(s.menu)throw Error('Unexpected menu '+s.menu);
   assert(s.q&&s.q.startsWith('vow:'));
   if(!seen.has(s.q)){
    seen.add(s.q);log(s.q,s.title,'Lv'+s.level,s.map,'→',s.target,s.guide?.slice(0,3));
    assert(s.log?.title,'missing journal '+s.q);assert(s.hud?.includes(s.log.title),'missing HUD title '+s.q);
    await snapshot();
   }
   const name=s.step===1&&s.map===s.k&&s.prog[0]===1?'accepted':
    s.step===1&&s.map===s.target&&s.prog[0]===1?'arrival':
    s.step===11&&s.count===1?s.k+'-boss':
    s.step===0&&s.map!==s.k&&s.prog[0]===13?s.k+'-report':null;
   if(name&&!done.has(name)&&(!process.env.FAST||!name.endsWith('boss')||s.prog[2]===13)&&(!process.env.FAST||!name.endsWith('report')||s.prog[1]===0)){done.add(name);await rejoin(s,name);continue}
   if(s.step===13&&s.level<30){
    if(!archive){
     log('TRAINING',JSON.stringify(s));await shot('training');
     archive={balance:s.balance,payout:s.log.oathPlan.immediate};
    }else if(s.ready&&!archive.ready){
     log('SURVEYS ACCEPTED',s.ready,s.offered,s.guide);assert.equal(s.balance,archive.balance);archive.ready=s.ready;
    }else if(s.paid&&!archive.paid){
     archive.paid=s.paid;log('SURVEYS PAID',s.paid,s.balance,s.guide);
     assert.equal(archive.paid,archive.ready);assert.equal(s.balance,archive.balance-archive.payout);
     await rejoin(s,'maren');continue;
    }
   }
   const act=await page.evaluate(prepare);trace('input',s.q,s.map,s.guide,act);
   if(act.archive)log('VISIT',act);
   if(act.boost){stats.boost+=act.boost;log('XP top-up',act);continue}
   if(act.absent||act.cool){await sleep(90);continue}
   if(act.to){
    if(!s.guide?.length||act.near?.[0]!=='dropThrough'){stats.hidden++;log('GUIDE?',s.map,s.q,act)}
    await press(act.input);await page.waitForFunction(before=>MAPS[p.map].storyId!==before,s.map,{timeout:8300});
    const next=await page.evaluate(()=>MAPS[p.map].storyId);assert.equal(next,act.to);stats.portals++;
   }else if(act.attack){
    stats.actualAttacks++;stats.simulated+=act.added;if(act.boss)stats.bosses++;
    log('ATTACK',s.q,act.input,act.attack,act.added,act.xp,act.weapon);await press(act.input);
    await page.waitForFunction(({goal,key,kills})=>LeafJobChapters.tally(key)===goal&&p.kills>kills,{goal:s.goal,key:s.k,kills:s.kills},{timeout:3600});
   }else await press(act.input);
   await sleep(78);
  }
 }catch(e){
  const s=await read().catch(()=>{});console.error('FAIL',e,JSON.stringify({s,stats,errors,bad}));
  await shot('failure').catch(()=>{});console.error(await page.evaluate(()=>({text:document.body.innerText.slice(-470),p:[p.x,p.y,p.dir],mobs:mobs.filter(m=>m.alive&&m.road).slice(0,3).map(m=>[m.x,m.y,m.hp,m.name]),weapon:p.equipment?.weapon,bindings:bindings.basic})).catch(()=>{}));process.exitCode=1;
 }finally{await browser.close();server.close()}
})();
