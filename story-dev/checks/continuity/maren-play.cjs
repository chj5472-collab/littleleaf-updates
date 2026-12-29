'use strict';
// Start just before promotion, in the fifth field of the route's final chapter.
// Prior chapter and codex entries are fixtures. The trip home, rubbings,
// acceptance, report, Q buttons and slot reloads are ordinary game input.
const {prep,skills}=require('./village-offers.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function test(browser,job){
 const page=await browser.newPage({viewport:job==='archer'?{width:960,height:540}:{width:1280,height:720}}),errors=[];
 const read=(f,v)=>page.evaluate(f,v),press=(key='Space')=>page.keyboard.press(key,{delay:36}),wait=n=>page.waitForTimeout(n);
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>{if(!errors.length)console.log('MERROR',e.stack);errors.push(String(e))});
 const stable=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&p.hp>0);
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await stable();await wait(430);
 }
 const state=()=>read(()=>{
  const j=p.story.journal,m=MAPS[p.map],rows=LeafQuestLog.snapshot().quests.filter(r=>r.id.startsWith('survey:'));
  const teacher=LeafJobChapters.teachers[p.job],target=LeafJobChapters.paths[p.job].at(-1);
  const markers=LeafRoads.miniMarkers();
  let xp=p.xp;for(let i=10;i<p.level;i++)xp+=xpToNextLevel(i);
  return {map:m.storyId,field:m.journey?.i,x:Math.round(p.x),hp:p.hp,level:p.level,xp,slot:activeCharacterSlot,teacher,target,
   npc:markers.some(r=>r.name===teacher),atlas:LeafRoads.info(MAPS[Story.ids[target]]).npcs,
   tag:LeafJobChapters.archive()?.mark,books:Object.keys(j.surveys||{}).length,paid:rows.filter(q=>q.claimed).length,
   ready:rows.filter(q=>q.status==='ready').length,offered:rows.filter(q=>q.status==='available').length,
   hud:document.querySelector('#jrhud')?.innerText?.slice(0,280),menu:menuOpen||false};
 });
 async function at(where){
  await read(where=>{
   const m=MAPS[p.map],x=where==='archive'?1070:where==='copy'?310:where==='teacher'?m.width/2:m.width-150;
   TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,dir:-1,vx:0,vy:0,onGround:true});
   cam=cameraForPlayer();immune=8;
  },where);await wait(180);
 }
 async function interact(){
  await press();await wait(160);
  if(!await read(()=>StoryEvents.active()||StoryDialogue.active()))throw Error('No dialogue '+JSON.stringify(await state()));
  for(let n=0;n<36;n++){
   if(await read(()=>!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()))break;
   if(await read(()=>StoryDialogue.active()))await press();
   await wait(153);
  }
  await stable();await wait(240);
 }
 async function inspect(part){
  await press('KeyQ');const btn=page.locator('#jrwin .jroffer[data-offer^="survey:"]:visible').first();
  await btn.waitFor({timeout:6300});
  const line=await btn.innerText();
  assert(line.includes('마렌')&&line.includes('EXP'),line);
  assert(!(await btn.evaluate(b=>b.scrollWidth>b.clientWidth+2)),line);
  const first=await btn.getAttribute('data-offer');
  await btn.click();
  await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,first);
  const face=await page.locator('#jrwin .leon:visible').first().evaluate(el=>el.style.backgroundImage);
  assert(face.includes('people-'),face);
  await press('Escape');await stable();
  console.log('JOURNAL',job,part,line);
 }
 async function shot(id){
  if(!process.env.MAREN_PICTURES)return;
  const b=(await page.screenshot({type:'jpeg',quality:62})).toString('base64');
  for(let i=0;i<b.length;i+=3400)console.log('MARENSHOT'+id+' '+i+' '+b.slice(i,i+3400));
 }
 try{
  const count=job==='warrior'?1:4,c=count-1;
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c,weapon:skills[job][0],id:skills[job][1]});await stable();
  const spec=await read(job=>{
   const j=p.story.journal,keys=LeafJobChapters.paths[job],last=keys.at(-1),plan=LeafJobChapters.active().plan();
   p.level=job==='warrior'?29:27;p.xp=0;p.hp=maxHP();p.mp=maxMP();
   j.pilgrimage[last]={step:13,count:0,seen:[]};
   delete j.surveys;delete j.rubbings;
   const entries={};let xp=0;
   const rows=LeafRoads.monsterBook();
   for(const k of keys){
    const r=rows.filter(v=>v.key===k&&v.kind==='field');
    if(r.length<4)throw Error('Missing species '+k);
    for(const v of [...r.slice(0,4),rows.find(v=>v.key===k&&v.kind==='boss')])entries[v.id]={kills:1,seen:true};
   }
   p.story.monsterBook={version:1,entries};p.story.gathering={version:1,cooldowns:{}};
   const rowsDue=LeafJobChapters.log().filter(q=>q.id.startsWith('survey:')&&q.objectives[0].count===q.objectives[0].total);
   xp=rowsDue.reduce((n,q)=>n+q.reward.xp,0);
   const rubbing=plan.rows.find(q=>q.kind==='inspect'&&q.total===3);
   loadMap(Story.ids[plan.rows[9].map]);save();
   return {id:last,field:plan.rows[9].map,clue:rubbing.map,earned:xp,extra:Math.round(xpToNextLevel(plan.rows[0].level+2)*.2),n:rowsDue.length};
  },job);
  assert.equal(spec.n,count*2);await stable();await reload();
  const begin=await state();console.log('START',job,JSON.stringify(begin));
  assert.equal(begin.map,spec.field);assert.equal(begin.offered,count*4);assert.equal(begin.books,0);
  assert(begin.hud.includes('마렌'));assert(begin.atlas.some(name=>name.includes(begin.teacher)));
  await inspect('before');assert.equal((await state()).books,0);
  let copy=0;
  for(let step=5;step>0;step--){
   const before=await state();assert.equal(before.field,step);
   if(before.map===spec.clue){
    await at('copy');await press();await wait(240);
    assert(await read(id=>!!p.story.journal.rubbings?.[id],spec.id));
    assert.equal((await state()).books,0);copy++;
   }
   await at('portal');
   const code=await read(()=>bindings.dropThrough||'ArrowDown');await press(code);
   await page.waitForFunction(id=>MAPS[p.map].storyId!==id&&!window.leafLoading,before.map,{timeout:8500});
   await stable();await wait(180);
  }
  assert.equal(copy,1);const home=await state();
  assert.equal(home.map,spec.id);assert.equal(home.tag,'sideOffer');assert(home.npc);assert.equal(home.xp,begin.xp);
  await at('teacher');await interact();assert.equal((await state()).books,0);
  // Include one older signed request. It must not pay before we can sign the other three.
  if(job==='mage'){
   await read(()=>{
    p.level=29;p.xp=xpToNextLevel(29)-1;
    p.story.journal.surveys={unbound:{paid:{}}};hud();save();
   });await reload();
   const mixed=await state();assert.equal(mixed.books,1);assert.equal(mixed.ready,2);
   assert.equal(mixed.tag,'sideOffer');assert(mixed.hud.includes('9건'),mixed.hud);
   await inspect('mixed');
  }
  const billing=await state();
  await at('archive');await interact();
  const signed=await state();assert.equal(signed.books,count);assert.equal(signed.ready,count*2+1);
  assert.equal(signed.xp,billing.xp);assert.equal(signed.tag,'report');await reload();
  const restored=await state();assert.equal(restored.ready,signed.ready);assert(restored.atlas.some(n=>n.includes('[보고]')));
  await inspect('after');await at('archive');
  await wait(375);
  const layout=await read(()=>{
   const board=document.querySelector('#questPanel'),hud=document.querySelector('#jrhud'),rack=document.querySelector('#quickRack');
   const b=board.getBoundingClientRect(),r=rack.getBoundingClientRect(),gap=r.top-b.bottom;
   const items=hud.querySelectorAll('.jrsection');
   const view=()=>hud.getBoundingClientRect();
   hud.scrollTop=hud.scrollHeight;
   const side=items[1].getBoundingClientRect();
   const visible=side.bottom<=view().bottom+2&&side.bottom>view().top;
   hud.scrollTop=0;
   return {width:innerWidth,gap,visible,items:items.length,rack:r.height,board:b.height,room:hud.style.getPropertyValue('--jr-room')};
  });
  console.log('QUESTSPACE',job,JSON.stringify(layout));
  if(job==='mage'||job==='archer')await shot(job);
  assert(layout.board>50&&layout.rack>50&&layout.gap>=3&&layout.items===2&&layout.visible,JSON.stringify(layout));
  await interact();const paid=await state();assert.equal(paid.paid,signed.ready);
  if(job==='mage'){
   // 1 EXP to Lv.30 plus the next bar. The ninth record is the rubbing.
   const needed=await read(()=>1+xpToNextLevel(30));
   assert(spec.earned<needed&&spec.earned+spec.extra>=needed);
   assert.equal(paid.level,31);assert(paid.hud.includes('2차 전직 선택'));
   assert.equal(await read(()=>p.xp),spec.earned+spec.extra-needed);
  }
  assert.equal(paid.xp-billing.xp,spec.earned+spec.extra);assert.equal(paid.ready,0);
  await press();await wait(220);await stable();assert.equal((await state()).xp,paid.xp);
  await reload();const final=await state();assert.equal(final.xp,paid.xp);assert.equal(final.paid,paid.paid);
  if(job==='mage'){
   await at('teacher');assert(await read(()=>LeafJobChapters.promotionReady()));
   await press();
   for(let n=0;n<36;n++){
    if(await read(()=>menuOpen==='secondJob'))break;
    if(await read(()=>StoryDialogue.active()))await press();
    await wait(160);
   }
   assert.equal(await read(()=>menuOpen),'secondJob');
  }
  assert.deepEqual(errors,[]);console.log('MAREN',job,JSON.stringify({town:final.map,teacher:home.teacher,portals:5,xp:paid.xp-billing.xp,from:billing.level,to:final.level,paid:paid.paid}));
 }catch(e){
  console.log('STOP',job,JSON.stringify(await state().catch(()=>null)),JSON.stringify(errors));await shot('bad'+job);throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const job of ['mage','archer','fighter','warrior'])try{await test(browser,job)}catch(e){console.error(e);process.exitCode=1}}
 finally{await browser.close()}
})();
