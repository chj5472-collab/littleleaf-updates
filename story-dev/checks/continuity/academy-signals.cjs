'use strict';
// Prepare an isolated warrior with all pre-Arden hunting receipts.
// Move across long stretches of ground within the same map in the test.
// Every map change, climb, ledge walk, signal and turn is in-game keyboard input.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {prep}=require('./village-offers.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
function stage(){
 const j=p.story.journal;
 p.level=23;p.xp=1071.5;p.hp=maxHP();p.mp=maxMP();
 j.windhaven.patrol={stage:9,count:0,paid:{}};
 const paid=[];
 for(const q of LeafHarvest.debugStages()){
  if(q.i===19)break;
  paid[q.i]=Math.round(xpToNextLevel(q.level)*.2);
 }
 j.harvest={i:19,items:0,kills:0,sites:[],paid,accepted:false};
 delete j.ashgateSignals;delete j.pilgrimage.dawnwall;
 loadMap(Story.ids.ashgate);StoryLedger.session(p,0);if(!save())throw Error('Could not seed test');
}
function state(){
 const q=LeafHarvest.log().at(-1),b=LeafHarvest.signal(),j=p.story.journal;
 return {map:MAPS[p.map].storyId,level:p.level,xp:p.xp,hp:p.hp,x:p.x,y:p.y,dir:p.dir,step:j.harvest.i,key:q.id,
   destination:MAPS[q.map]?.storyId,area:q.fieldPlan?.tasks[0]?.area,remaining:q.fieldPlan?.beacons?.total,
   signal:b,book:j.ashgateSignals||{},hud:document.querySelector('#jrhud .jrmain')?.innerText};
}
async function check(){
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas']});
 const page=await b.newPage({viewport:{width:1280,height:720}}),log=[],errors=[];
 page.setDefaultTimeout(40000);page.on('pageerror',e=>errors.push(e.stack.slice(0,260)));
 const read=()=>page.evaluate(state),wait=n=>page.waitForTimeout(n);
 const shot=k=>page.screenshot({path:path.join(out,k+'.jpg'),quality:84});
 const record=async tag=>{const v=await read();log.push({tag,...v});console.log('LAMP',tag,v.map,v.level,v.xp,v.remaining,v.area);return v};
 const press=k=>page.keyboard.press(k,{delay:56});
 const stable=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());await wait(360)};
 const rejoin=async()=>{await page.reload({waitUntil:'domcontentloaded'});await require('./finale-play.cjs').selectSlot(page,0);await stable();await page.evaluate(()=>{Story.god=true})};
 const ground=async x=>{await page.evaluate(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()},x);await wait(250)};
 async function approach(goal){
  for(let i=0;i<4;i++){
   const v=await read();if(Math.abs(v.x-goal)<23)return;
   const right=v.x<goal,code=right?'ArrowRight':'ArrowLeft';await page.keyboard.down(code);
   try{await page.waitForFunction(({goal,right})=>right?p.x>=goal-16:p.x<=goal+16,{goal,right},{timeout:8000})}
   finally{await page.keyboard.up(code)}
   await wait(150);
  }
 }
 const enter=async id=>{
  const x=await page.evaluate(id=>MAPS[p.map].harvest.links.find(t=>t.to===id)?.x,id);
  assert(Number.isFinite(x));await ground(x);await press('ArrowDown');
  await page.waitForFunction(id=>MAPS[p.map].storyId===id,id);await stable();
 };
 try{
  await page.goto(s.url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job:'warrior',id:'doubleAttack',weapon:'greatsword',c:0});await stable();
  await page.evaluate(stage);await stable();await rejoin();await ground(1350);
  const init=await record('village');assert.equal(init.remaining,2556);assert.match(init.hud,/2,556 EXP/);assert.match(init.hud,/수레바퀴 고개/);
  await shot('village');await press('Space');
  const lines=[];
  for(let i=0;i<15;i++){
   await wait(310);const line=await page.evaluate(()=>StoryDialogue.active()?document.querySelector('#ld-line')?.textContent:null);
   if(!line&&lines.length>=3)break;
   if(line&&line!==lines.at(-1)){lines.push(line);await shot('edda-'+lines.length)}
   if(line)await press('Space');
  }
  await stable();console.log('EDDA',JSON.stringify(lines));
  assert.match(lines.join(' '),/25레벨.*수레바퀴 고개.*금빛.*등불은 6곳.*사슬기병 136마리/s);
  await press('KeyQ');await page.locator('#jrwin button[data-id="harvest:20"]').first().click();
  const article=page.locator('#jrwin article:visible').first();assert.match(await article.innerText(),/460마리.*136마리/s);
  await shot('guide');await press('Escape');await stable();
  const route=['ag_road','ag_roost','ag_wall','ag_lock','ag_under','ag_kennel','ag_span'];
  let total=2556;
  for(const id of route){
   await enter(id);const a=await record('enter-'+id);assert.equal(a.destination,'ag_span');
   if(id==='ag_under')continue;
   const mark=a.signal;assert(mark?.ready&&!mark.done,id);assert.equal(a.remaining,total);
   await ground(mark.rope);await page.keyboard.down('ArrowUp');
   try{await page.waitForFunction(top=>p.y<=top&&Math.abs(p.vy)<.1,mark.y,{timeout:16000})}
   finally{await page.keyboard.up('ArrowUp')}
   await wait(230);
   for(let n=0;n<2;n++){
    const v=await read();if(v.signal.done)break;
    await approach(v.signal.x);
    const next=await read();
    if(next.signal.dir&&next.signal.dir!==next.dir)await press(next.signal.dir===1?'ArrowRight':'ArrowLeft');
    const t=await read();assert(t.signal.near&&(!t.signal.dir||t.dir===t.signal.dir),'Cannot reach '+id);
    await shot(id+'-action-'+n);await press('Space');await wait(480);
   }
   total-=mark.award;
   const end=await record('lit-'+id);assert.equal(end.book[id].paid,mark.award);
   assert.equal(end.remaining||0,total);assert.equal(end.step,19);
   if(id==='ag_wall'||id==='ag_span'){
    await rejoin();const back=await record('reload-'+id);
    assert.deepEqual(back.book,end.book);assert.equal(back.xp,end.xp);assert.equal(back.level,end.level);
    if(back.map!==id)throw Error('Unexpected hunt map '+back.map);
   }
  }
  const end=await read();assert.equal(total,0);assert.equal(end.level,24);assert.equal(end.xp,1357.5);
  assert.doesNotMatch(end.hud,/선택 · 등불/);assert.deepEqual(errors,[]);await shot('last');
  // Shorten only the remaining level gap. Return by the seven live portals.
  await page.evaluate(()=>gainXP(xpToNextLevel(p.level)-p.xp));await stable();
  for(const id of route.slice(0,-1).reverse().concat('ashgate'))await enter(id);
  await ground(1270);await press('Space');
  const spoken=[];
  for(let n=0;n<21;n++){
   await wait(220);
   if(await page.evaluate(()=>p.story.journal.harvest.accepted))break;
   if(!await page.evaluate(()=>StoryDialogue.active()))continue;
   await page.waitForFunction(()=>document.querySelector('.ld-next span')?.textContent==='다음'||!StoryDialogue.active(),null,{timeout:6000}).catch(()=>{});
   const text=await page.locator('#ld-line').textContent();spoken.push(text);
   if(text.includes('돌아오셔야죠'))await shot('promise');
   await press('Space');
  }
  await stable();
  assert.match(spoken.join(' '),/구조대가 전부 돌아왔다.*아르덴 경도 돌아오셔야죠.*문지기의 심장/s);
  log.push({tag:'offer',spoken});await rejoin();
  const accepted=await record('accepted');assert.equal(accepted.destination,'ag_keep');assert.equal(accepted.level,25);
  assert.deepEqual(accepted.book,end.book);assert.deepEqual(errors,[]);
  console.log('SIGNALS_PASS',Object.keys(end.book).length,end.xp);
 }catch(e){await shot('failure').catch(()=>{});console.log('STATE',JSON.stringify(await read().catch(()=>null)),errors);throw e}
 finally{fs.writeFileSync(path.join(out,'lamps.json'),JSON.stringify({log,errors},null,2));await b.close();s.close()}
}
check().catch(e=>{console.error(e.stack);process.exitCode=1});
