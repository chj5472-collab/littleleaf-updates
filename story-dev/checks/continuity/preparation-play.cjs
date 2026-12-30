'use strict';
// Disposable checked-in fixtures for the first and final audiences of Chapter IV.
// Mount the real game. All open/close, walking, dialogue and route changes are real inputs.
// The chapter skip, codex, initial coordinates, XP and prior receipts are fixtures.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {prep,skills}=require('./village-offers.cjs');
const {chromium}=require('playwright');
const out=path.resolve(process.env.PATROL_OUT||'review-journey');
fs.mkdirSync(out,{recursive:true});
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const starts={mage:[27,860.5,1065],archer:[27,706.5,1089],fighter:[27,734.5,1082],warrior:[29,1067.5,268]};
function stage({opening,lv,xp}){
 const j=p.story.journal,keys=LeafJobChapters.paths[p.job],id=keys.at(-1);
 j.pilgrimage[id]={step:opening?0:13,count:0,seen:[]};
 delete j.surveys;delete j.rubbings;delete j.dispatch;delete j.wayboard;
 const entries={},row=LeafRoads.monsterBook();
 for(const k of keys)for(const m of row.filter(v=>v.key===k&&v.kind==='field').slice(0,4))entries[m.id]={kills:1,seen:true};
 p.story.monsterBook={version:1,entries};p.story.gathering={version:1,cooldowns:{}};
 Object.assign(p,{level:lv,xp,hp:maxHP(),mp:maxMP(),x:MAPS[p.map].width/2-90,y:GROUND,vx:0,vy:0,onGround:true,dir:1});
 cam=cameraForPlayer();hud();save();return {id,intro:LeafDispatch.invitation(id),area:MAPS[p.map].name};
}
function state(){
 const q=LeafQuestLog.snapshot().quests.find(q=>q.oathPlan),j=p.story.journal;
 return {plan:q?.oathPlan,map:q?.map,id:q?.id,here:p.map,x:p.x,guide:LeafRoads.guidance(),
  data:JSON.stringify([p.level,p.xp,j.routeCarry,j.surveys,j.dispatch,j.wayboard,j.pilgrimage,j.pins,j.muted]),
  hud:document.querySelector('#jrhud').innerText};
}
async function review(browser,job){
 const [lv,xp,expected]=starts[job],small=job==='archer'||job==='warrior';
 const page=await browser.newPage({viewport:small?{width:960,height:540}:{width:1280,height:720}}),errors=[];
 const read=(f,v)=>page.evaluate(f,v),press=k=>page.keyboard.press(k,{delay:36}),wait=n=>page.waitForTimeout(n);
 const shot=id=>page.screenshot({path:path.join(out,job+'-'+id+'.jpg'),quality:88,type:'jpeg'});
 page.setDefaultTimeout(13000);
 page.on('pageerror',e=>errors.push(String(e)));
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&p.hp>0);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:job==='warrior'?0:3,weapon:skills[job][0],id:skills[job][1]});await idle();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();await wait(350);
  if(job!=='warrior'){
   const {intro}=await read(stage,{opening:true,lv:25,xp:0});assert(intro);await wait(260);await press('Space');
   await page.waitForFunction(()=>StoryDialogue.active());
   let found=false;
   for(let n=0;n<130;n++){
    const s=await read(()=>({dialog:StoryDialogue.active(),line:document.querySelector('#ld-line').textContent,
     next:LeafJobChapters.active()?.current()?.kind!=='talk'}));
    if(s.next)break;
    if(s.dialog){
     if(s.line===intro){found=true;await shot('invitation')}
     await press('Space');
    }
    await wait(115);
   }
   await idle();assert(found,'Missing invitation '+intro);assert(await read(()=>!p.story.journal.dispatch));
  }
  const {id,area}=await read(stage,{opening:false,lv,xp});await wait(550);
  const first=await read(state),q=first.plan;
  assert.equal(first.map,first.here);assert.equal(first.guide[2],1070);
  assert.equal(q.immediate,job==='warrior'?1150:2978);assert.equal(q.kills,0);
  assert(Math.abs(q.huntOnly-expected)<=1);assert(first.hud.includes('마렌'),first.hud);
  await wait(525);await shot('town');
  const panel=page.locator('.jroath:visible'),toggle=panel.locator('button[data-hunt]');
  await press('KeyQ');await toggle.waitFor();
  assert((await panel.innerText()).includes('30레벨에 도달'));
  assert(await panel.evaluate(d=>[d,...d.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+2)));
  assert(await panel.evaluate(d=>d.getBoundingClientRect().bottom<=d.closest('article').getBoundingClientRect().bottom+1));
  await shot('ledger');
  await toggle.click();await page.waitForFunction(()=>document.querySelector('.jroath [data-hunt]')?.getAttribute('aria-pressed')==='true');
  assert((await panel.innerText()).replaceAll(',','').includes(q.huntOnly+'마리'));
  await shot('hunt');
  await press('Escape');await idle();await wait(400);
  const hunt=await read(state);
  assert.equal(hunt.data,first.data);assert.equal(hunt.map,q.fieldMap);assert.equal(hunt.guide[2],150);
  assert(!hunt.hud.includes('마렌'));await shot('outbound');
  await press('KeyQ');await toggle.click();
  await page.waitForFunction(()=>document.querySelector('.jroath [data-hunt]')?.getAttribute('aria-pressed')==='false');
  if(q.earlier){
   await panel.locator('.jrtotals button').click();
   await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,q.earlier);
   await press('Escape');await idle();await press('KeyQ');
   await page.locator('#jrwin button[data-id="'+first.id+'"]').first().click();
  }
  await panel.locator('.jroffer').last().click();
  await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,q.tasks.at(-1).id);
  await press('Escape');await idle();
  const back=await read(state);assert.equal(back.data,first.data);assert.equal(back.guide[2],1070);
  const left=await read(()=>bindings.left||'ArrowLeft');await page.keyboard.down(left);
  try{await page.waitForFunction(()=>p.x<=1155)}finally{await page.keyboard.up(left)}
  await wait(180);assert.equal((await read(state)).guide[0],'talk');await shot('archive');
  let errand;
  if(job!=='warrior'){
   // A second checkpoint, 1 XP short of promotion and with all archive
   // receipts settled. No local dispatch is accepted or solved yet.
   await read(()=>{
    const j=p.story.journal;
    j.surveys=Object.fromEntries(LeafJobChapters.paths[p.job].map(k=>[k,{paid:{0:1,1:1,2:1,3:1}}]));
    p.level=29;p.xp=xpToNextLevel(29)-1;p.hp=maxHP();p.mp=maxMP();hud();
   });
   const stand=async where=>{
    await read(where=>{
     const m=MAPS[p.map],x=where==='client'?1830:where==='in'?150:where==='out'?m.width-150:LeafDispatch.spot().x;
     TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:-1,onGround:true});cam=cameraForPlayer();immune=20;hud();
    },where);await wait(250);
   };
   const go=async where=>{
    await stand(where);
    const before=await read(()=>p.map);
    await press(await read(()=>bindings.dropThrough||'ArrowDown'));
    await page.waitForFunction(n=>p.map!==n&&!window.leafLoading,before);await idle();await wait(280);
   };
   const talk=async()=>{
    await press('Space');await wait(230);
    for(let i=0;i<62;i++){
     const mode=await read(()=>document.querySelector('#ll-episode')?'field':
      document.querySelector('.ls-crossroads button')?'choice':StoryDialogue.active()?'speak':
      StoryEvents.active()||Story.paused?'busy':'free');
     if(mode==='speak')await press('Space');
     else if(mode!=='busy')return mode;
     await wait(140);
    }
    throw Error('interrupted local request');
   };
   await stand('client');assert.equal(await talk(),'choice');
   await wait(420);await page.locator('.ls-crossroads button').first().click();
   await idle();await wait(250);assert(await read(id=>!!p.story.journal.dispatch?.[id],id));
   await go('in');
   const site=await read(()=>({x:LeafDispatch.spot()?.x,id:MAPS[p.map].storyId}));
   assert.equal(site.id,id+'_1');assert(Number.isFinite(site.x));
   const goal=await read(state);assert.equal(goal.map,goal.here);assert.equal(goal.guide[2],site.x);
   assert(goal.guide[3]+34<367&&goal.guide[5],'arrow must clear the action label');
   await stand('site');await shot('site');
   const solution=await read(()=>{
    const f=LeafDispatch.spot().field,e={key:'Space',job:p.job,time:1,elapsed:.12,prev:null,advised:true,action:''};
    const scene=f.scene,buttons=[],cmds={'←':'left','→':'right','↑':'up','↓':'down'};
    let s=scene.initial(e);
    for(let n=0;n<160;n++){
     const hint=scene.hint(s,e),cmd=hint.startsWith(e.key)?'use':cmds[hint[0]];
     buttons.push({up:'ArrowUp',down:'ArrowDown',right:'ArrowRight',left:'ArrowLeft',use:'Space'}[cmd]);
     const t=structuredClone(s);
     if(scene.act(t,cmd,e)?.won)return buttons;
     e.prev=s;e.action=cmd;s=t;
    }
    throw Error('Missing puzzle hints');
   });
   assert.equal(await talk(),'field');await wait(220);await shot('puzzle');
   for(const button of solution){await press(button);await wait(90)}
   await page.locator('#ll-episode[data-won=true]').waitFor({timeout:4800});await press('Space');await idle();await wait(280);
   const earned=await read(()=>{
    const r=LeafDispatch.log().find(q=>q.status==='ready');
    if(!r||p.level!==29||p.xp!==xpToNextLevel(29)-1)throw Error('reward before report');
    return r.reward.xp;
   });
   await go('out');await stand('client');assert.equal(await talk(),'free');await idle();await wait(360);
   const after=await read(()=>({level:p.level,xp:p.xp,map:MAPS[p.map].storyId,x:MAPS[p.map].width/2,arrow:LeafRoads.guidance()}));
   assert.equal(after.map,id);assert.equal(after.level,30);assert.equal(after.xp,earned-1);
   assert.equal(after.arrow[2],after.x);await shot('report');
   errand={site:site.id,inputs:solution.length,earned,level:after.level,target:after.arrow[1]};
  }
  assert.deepEqual(errors,[]);
  console.log('OATH_CHECK',JSON.stringify({job,id,area,errand,width:page.viewportSize().width,immediate:q.immediate,local:q.local,other:q.other,huntOnly:q.huntOnly,kills:q.kills,guide:[first.guide[2],hunt.guide[2],back.guide[2]]}));
 }catch(e){
  console.error('STOP',job,errors,await read(state).catch(String));await shot('failure');throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const job of process.argv.length>2?process.argv.slice(2):Object.keys(starts))await review(b,job)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
