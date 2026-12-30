'use strict';
// CHROME=<chromium> GAME=<assembled dist> node checks/continuity/last-mile.cjs mage
// OUTPUT=/tmp/last90/<run> writes a separate folder per job. Set GUIDED=1
// to inspect the journal and follow its recommended return gates.
// Isolated main-only checkpoint, matching preparation-play.cjs. From login on,
// only field coordinates and contact immunity are assisted. Every report, gate,
// puzzle move, dialogue and promotion uses the game's ordinary UI.
const {prep,skills}=require('./village-offers.cjs');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const serve=require('./serve-game.cjs');
const cases={
 warrior:[1067.5,0,264.5,'Paladin','paladin'],
 mage:[860.5,2266,478.5,'Elemental','elementalMaster'],
 archer:[706.5,2299,357.5,'HeavyArcher','heavyArcher'],
 fighter:[734.5,2299,385.5,'Qi','qigong']
};
const job=process.argv[2]||'mage';
assert(Object.hasOwn(cases,job));
const town=job==='warrior',surveys=town?2:10,rounds=town?2:4;
const [initial,dispatchXP,carry,card,second]=cases[job];
const out=path.resolve(process.env.OUTPUT||process.env.PATROL_OUT||'/tmp/last90',job);
const guided=process.env.GUIDED==='1';
fs.mkdirSync(out,{recursive:true});

function stage(xp){
 const j=p.story.journal,keys=LeafJobChapters.paths[p.job],id=keys.at(-1);
 j.pilgrimage[id]={step:13,count:0,seen:[]};
 delete j.surveys;delete j.rubbings;delete j.dispatch;delete j.wayboard;
 const entries={},row=LeafRoads.monsterBook();
 for(const k of keys)for(const m of row.filter(v=>v.key===k&&v.kind==='field').slice(0,4))entries[m.id]={kills:1,seen:true};
 p.story.monsterBook={version:1,entries};p.story.gathering={version:1,cooldowns:{}};
 Object.assign(p,{level:p.job==='warrior'?29:27,xp,hp:maxHP(),mp:maxMP(),x:MAPS[p.map].width/2-90,y:GROUND,vx:0,vy:0,onGround:true,dir:1});
 cam=cameraForPlayer();hud();save();return id;
}
function status(){
 const map=MAPS[p.map],book=p.story.journal,key=LeafJobChapters.paths[p.job].at(-1);
 const rows=LeafQuestLog.snapshot().quests;
 const count=(kind,state)=>rows.filter(q=>q.id.startsWith(kind+':')&&q.status===state).length;
 let total=p.xp;for(let n=p.job==='warrior'?29:27;n<p.level;n++)total+=xpToNextLevel(n);
 const ready=rows.filter(q=>q.status==='ready'&&/^(survey|dispatch|wayboard):/.test(q.id));
 return {place:map.storyId,x:Math.round(p.x),y:p.y,level:p.level,xp:p.xp,total,second:p.secondJob,oath:book.secondOath?.[p.job],
  kills:p.kills||0,codex:Object.values(p.story.monsterBook?.entries||{}).reduce((n,m)=>n+(m.kills||0),0),
  gather:Object.keys(p.story.gathering?.cooldowns||{}),copy:!!book.surveys?.[key]?.copy,
  signed:Object.keys(book.surveys||{}).length,dispatch:!!book.dispatch?.[key],ready:ready.map(r=>r.id),
  awards:ready.reduce((n,r)=>n+r.reward.xp,0),paid:['survey','dispatch','wayboard'].map(k=>count(k,'completed')),
  offer:LeafJobChapters.trainingAdvice?.()?.label,guide:LeafRoads.guidance()?.slice(0,3),
  hud:document.querySelector('#jrhud')?.innerText?.slice(0,400),menu:menuOpen,
  line:StoryDialogue.active()?document.querySelector('#ld-line')?.innerText:undefined,
  episode:document.querySelector('#ll-episode')?.innerText?.slice(0,350),toast:document.querySelector('#toast')?.textContent};
}
// Compute moves on a detached puzzle state, never on journal marks. The
// game itself processes each key, persists it and decides whether it won.
function solve(board){
 const e={key:'Space',job:p.job,time:1,elapsed:.12,prev:null,advised:true,action:''};
 const scene=board===null?LeafDispatch.spot().field.scene:LeafWayboard.sceneFor(p.job,board);
 const arrows={'←':'left','→':'right','↑':'up','↓':'down'};
 const keys={up:'ArrowUp',down:'ArrowDown',right:'ArrowRight',left:'ArrowLeft',use:'Space'};
 const moves=[];let s=scene.initial(e);
 for(let i=0;i<160;i++){
  const hint=scene.advice?null:scene.hint(s,e);
  const cmd=scene.advice?scene.advice(s):hint.startsWith(e.key)?'use':arrows[hint[0]];
  if(!keys[cmd])throw Error('Puzzle hint '+hint);
  moves.push(keys[cmd]);const next=structuredClone(s);
  if(scene.act(next,cmd,e)?.won)return moves;
  e.prev=s;e.action=cmd;s=next;
 }
 throw Error('Puzzle did not terminate');
}
async function run(browser,url){
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const trace=[],errors=[],puzzles=[],doors=[];
 const read=(f,v)=>page.evaluate(f,v),wait=n=>page.waitForTimeout(n);
 const press=(k='Space')=>page.keyboard.press(k,{delay:38});
 const shot=id=>page.screenshot({path:path.join(out,id+'.jpg'),type:'jpeg',quality:82});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&!LeafEpisodes.active()&&p.hp>0);
 const write=(file,value)=>fs.writeFileSync(path.join(out,file+'.json'),JSON.stringify(value,null,2)+'\n');
 page.on('console',e=>{if(e.type()==='warning'&&e.text().includes('일손'))console.log(e.text())});
 page.on('pageerror',e=>errors.push(String(e.stack||e)));
 page.setDefaultTimeout(17000);
 let base,expected=initial;
 async function step(name,delta=0){
  await idle();await wait(245);const s=await read(status);
  trace.push({name,...s});write('trace',trace);expected+=delta;
  console.log(name,s.place,s.level,s.xp,'+',delta,JSON.stringify(s.guide));
  assert.equal(s.total,expected,name+' EXP');
  if(!base)base=s;
  assert.equal(s.kills,base.kills);assert.equal(s.codex,base.codex);
  assert.deepEqual(errors,[]);return s;
 }
 async function login(){
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await idle();await wait(550);
 }
 async function stand(x){
  await idle();assert(Number.isFinite(x));
  const field=await read(()=>MAPS[p.map].journey?.i>0);
  if(field){
   await read(x=>{
    if(!MAPS[p.map].journey?.i)throw Error('Unexpected town');
    TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true,dir:-1});
    cam=cameraForPlayer();immune=90;
   },x);
   await wait(140);return;
  }
  for(let n=0;n<45;n++){
   const dx=await read(x=>x-p.x,x);
   if(Math.abs(dx)<47){await wait(95);return}
   const dir=dx<0?'ArrowLeft':'ArrowRight';
   await page.keyboard.down(dir);
   try{await wait(Math.min(550,Math.max(80,Math.abs(dx)*3)))}finally{await page.keyboard.up(dir)}
  }
  throw Error('Could not walk to '+x);
 }
 async function portal(dest){
  const door=await read(id=>LeafRoads.gates().find(g=>MAPS[g.to]?.storyId===id),dest);
  assert(door,'missing portal '+dest);await stand(door.x);
  const before=await read(()=>MAPS[p.map].storyId);
  await press(await read(()=>bindings.dropThrough||'ArrowDown'));
  await page.waitForFunction(to=>p.map===to&&!window.leafLoading,door.to);
  await idle();doors.push([before,dest]);await step('gate-'+doors.length);
 }
 async function talk(mode='normal'){
  await press();await wait(210);
  for(let i=0;i<160;i++){
   const s=await read(()=>({dialog:StoryDialogue.active(),scene:StoryEvents.active(),paused:Story.paused,
    choice:!!document.querySelector('.ls-crossroads button'),board:LeafEpisodes.active(),menu:menuOpen}));
   if(s.board||s.menu==='secondJob')break;
   if(s.choice){
    await wait(380);await page.locator('.ls-crossroads button').first().click();await wait(200);
   }else if(s.dialog)await press();
   else if(!s.scene&&!s.paused)break;
   await wait(107);
  }
  if(mode==='exercise')await page.locator('#ll-episode').waitFor({timeout:4200});
  else if(mode==='promote')await page.waitForFunction(()=>menuOpen==='secondJob');
  else await idle();
  await wait(150);
 }
 async function puzzle(board,label){
  const keys=await read(solve,board);
  await talk('exercise');await shot(label);
  for(const key of keys)await press(key);
  await page.locator('#ll-episode[data-won="true"]').waitFor({timeout:4000});
  await press();await idle();puzzles.push({label,keys});return step(label+'-won');
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:town?0:3,weapon:skills[job][0],id:skills[job][1]});await idle();
  const home=await read(stage,initial);
  await login();const start=await step('login');
  assert.equal(start.place,home);assert.equal(start.level,town?29:27);assert.equal(start.signed,0);
  assert.equal(start.guide[2],1070);assert.equal(start.dispatch,false);assert.equal(start.gather.length,0);
  await shot('town');
  if(guided||town){
   await press('KeyQ');
   const panel=page.locator('.jroath:visible').first();
   await panel.waitFor();const text=await panel.innerText();
   await shot('plan');write('plan',{text});
   assert(text.includes(town?'작전판 실습 2건':'추가 토벌 없이'),text);
   await press('Escape');await idle();
   const unchanged=await step('after-plan');assert.equal(unchanged.signed,0);
   assert.equal(unchanged.dispatch,false);
  }
  await stand(1070);await talk();const signed=await step('signed');
  const awards=town?1150:2978;
  assert.equal(signed.signed,town?1:4);assert.equal(signed.ready.length,town?2:8);assert.equal(signed.awards,awards);
  await shot('signed');await stand(1070);await talk();
  const first=await step('archive',awards);assert.deepEqual(first.paid,[town?2:8,0,0]);
  let gathered=[],rejected=0;
  if(town)assert.equal(first.guide[2],2480);
  else{
   await stand(1830);await talk();assert((await step('dispatch')).dispatch);
   let fields=0,found=0;
   for(let i=1;i<=5;i++){
    await portal(home+'_'+i);
    const action=await read(()=>{
     const m=MAPS[p.map];
     return {site:LeafDispatch.spot()?.x,clue:LeafJobChapters.archive()?.x,
      node:LeafRoads.gatherNodes(m).at(-1),story:!!m.journey.story};
    });
    if(action.story){
     assert.equal(action.clue,310);await stand(action.clue);await shot('rubbing');
     await talk();assert((await step('rubbing')).copy);
    }else{
     await stand(action.site);await puzzle(null,'request-'+i);fields++;
     if(found<2){
      const node=action.node;assert(node);await stand(node.x);await press();
      await page.waitForFunction(id=>!!p.story.gathering?.cooldowns?.[id],node.id,{timeout:12000});
      const result=await step('gather-'+i);assert.equal(result.gather.length,++found);
      await shot('gather-'+i);
     }
    }
   }
   assert.equal(fields,4);assert.equal(found,2);
   if(guided){
    for(let i=0;i<6;i++){
     const next=await read(home=>{
      if(MAPS[p.map].storyId===home)return null;
      const x=LeafRoads.guidance()?.[2],door=LeafRoads.gates().find(d=>d.x===x);
      if(!door)throw Error('No return portal at '+x);
      return MAPS[door.to].storyId;
     },home);
     if(!next)break;
     await portal(next);
    }
   }else for(let i=4;i>=0;i--)await portal(i?home+'_'+i:home);
   const atHome=await step('home');assert.equal(atHome.place,home);assert.equal(atHome.ready.length,6);assert.equal(atHome.awards,1116+dispatchXP);
   await stand(1070);await talk();assert.deepEqual((await step('local-archive',1116)).paid,[10,0,0]);
   await stand(1830);await talk();assert.deepEqual((await step('resident',dispatchXP)).paid,[10,4,0]);
   gathered=atHome.gather;
  }
  await shot('reported');
  for(let i=0;i<rounds;i++){
   await stand(2480);const r=await puzzle(i,'board-'+i);
   assert.equal(r.ready.length,1);assert.equal(r.ready[0],'wayboard:'+home+':'+i);
   assert.equal(r.awards,await read(i=>Math.round(.2*xpToNextLevel((p.job==='warrior'?28:26)+i)),i));
   await stand(2480);
   if(town&&i===rounds-1){
    // Fail precisely the level-up commit. Background saves never get
    // blocked. This storage shim exists only on the isolated test page.
    const snapshot=()=>[p.level,p.xp,p.hp,p.mp,JSON.stringify(p.story.journal.wayboard),levelUpPending];
    const before=await read(snapshot);
    await read(()=>{
     const write=Storage.prototype.setItem,slot=characterSlotKey(activeCharacterSlot);
     window.rejectedWrites=0;
     Storage.prototype.setItem=function(key,value){
      if(key===slot&&JSON.parse(value).p.level>=30){
       window.rejectedWrites++;
       throw new DOMException('Fixture storage limit','QuotaExceededError');
      }
      return write.apply(this,arguments);
     };
     window.restoreStore=()=>{Storage.prototype.setItem=write;return window.rejectedWrites};
    });
    await talk();const failed=await step('storage-full');
    await shot('storage-full');
    rejected=await read(()=>window.restoreStore());
    assert.equal(rejected,1);assert.deepEqual(await read(snapshot),before);
    assert.deepEqual(failed.ready,r.ready);assert.deepEqual(failed.paid,r.paid);
    assert.equal(await read(()=>JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot))).p.level),29);
    await stand(2480);
   }
   await talk();const paid=await step('report-'+i,r.awards);
   assert.deepEqual(paid.paid,[surveys,town?0:4,i+1]);
  }
  const before=await step('promotion');assert.equal(before.level,30);assert.equal(before.xp,carry);
  assert.equal(before.guide[1],'2차 전직 선택');await shot('promotion-ready');
  await stand(before.guide[2]);await talk('promote');await shot('second-choice');
  await page.click('#choose'+card);
  await page.waitForFunction(id=>p.secondJob===id&&MAPS[p.map].storyId==='finale_0_0',second);
  await idle();await wait(620);const promoted=await step('promoted');
  assert.equal(promoted.oath,0);await login();
  const end=await step('reloaded');assert.equal(end.second,second);assert.equal(end.place,'finale_0_0');
  assert.equal(end.level,30);assert.equal(end.xp,carry);assert.equal(end.oath,0);
  const tracking=await read(()=>{
   const v=LeafQuestLog.snapshot();
   return {ids:v.tracked,open:v.quests.filter(q=>q.status==='active'&&q.id.startsWith('survey:')).length};
  });
  assert(tracking.ids.length>0);assert(!tracking.ids.some(id=>/^(survey|dispatch|wayboard):/.test(id)));
  assert(tracking.open>0);
  assert.deepEqual(end.paid,[surveys,town?0:4,rounds]);assert.deepEqual(end.gather,gathered);
  await shot('reloaded');
  const result={job,home,initial,second,carry,guided,rejected,assists:town?['main-only checkpoint','quota failure']:['main-only checkpoint','field position','immunity'],extraKills:end.kills-start.kills,
   gained:end.total-start.total,tracking,start,end,doors,puzzles,errors};
  write('result',result);console.log('LAST_MILE_PASS',job,second,end.level,end.xp,result.gained);
 }catch(error){
  const report={job,error:String(error.stack),state:await read(status).catch(String),errors};
  write('failure',report);console.error('LAST_MILE_FAIL',report);await shot('failure').catch(()=>{});throw error;
 }finally{await page.close()}
}
(async()=>{
 const host=await serve();
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{await run(browser,host.url)}finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

