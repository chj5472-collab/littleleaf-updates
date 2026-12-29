'use strict';
// Prepare a save beside a route. Portals, conversations, the HUD and Q use
// their normal keyboard handlers. Do not call the quest or portal handlers.
const {prep,plans}=require('./journal-play.cjs'),{chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function route(b,c){
 const job=c===0?'mage':'archer',[second,weapon,skills]=plans[job];
 const page=await b.newPage({viewport:c?{width:1280,height:720}:{width:960,height:540}}),errors=[];
 const read=(f,a)=>page.evaluate(f,a),wait=n=>page.waitForTimeout(n);
 const press=async key=>{await page.keyboard.press(key,{delay:48});await wait(165)};
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 const asAt=async id=>{await page.waitForFunction(id=>MAPS[p.map]?.storyId===id,id);await ready();await wait(340)};
 const at=async x=>{
  await read(x=>{
   TerrainTraversal.detach();Object.assign(p,{x:x==='gate'?MAPS[p.map].width-150:x,y:GROUND,vx:0,vy:0,dir:1,onGround:true});
   immune=18;cam=cameraForPlayer();hud();
  },x);await wait(160);
 };
 const saveState=()=>read(()=>[p.xp,p.coins,p.story.journal.finale.chapter,p.story.journal.finale.books.map(a=>a.step)]);
 page.setDefaultTimeout(9500);page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,c,level:34+c*5,field:3});await ready();
  await read(()=>{
   const w=p.story.journal.windhaven;w.arrivedJob=p.job;delete w.cityIntro;
   p.xp=xpToNextLevel(p.level)-.5;save();
  });
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();await wait(440);
  const before=await saveState();
  const next=c+1;
  for(const id of ['finale_'+c+'_4','finale_'+next+'_0']){
   await at('gate');await press(await read(()=>bindings.dropThrough||'ArrowDown'));await asAt(id);
   assert.equal(await read(()=>mobs.filter(m=>m.alive).length),0);
  }
  const markers=await read(()=>LeafFinale.miniMarkers().filter(m=>m.x===1340||m.x===650));
  assert(markers.some(m=>m.x===650&&m.kind==='npc'));assert(markers.some(m=>m.x===1340&&m.name.includes('기억의 길')));
  await at(650);await press('Space');await ready();
  const tracking=await page.locator('[data-id="lastleaf:'+c+'"]:visible').first().innerText();
  console.log('AHEAD',job,JSON.stringify({markers,tracking}));assert.match(tracking,/기억의 길/);
  await press('KeyQ');const hint=await page.locator('#jrwin .speech:visible').first().innerText();assert(hint.includes('레벨까지 0.5 EXP 남음'),hint);
  await wait(260);
  if(process.env.ROAD_PICTURES){
   const jpg=(await page.screenshot({type:'jpeg',quality:64})).toString('base64');
   for(let j=0;j<jpg.length;j+=3400)console.log('ROADSHOT'+job+' '+j+' '+jpg.slice(j,j+3400));
  }
  await press('Escape');await ready();
  await at(1340);await press('Space');await asAt('finale_'+c+'_0');
  const after=await saveState();assert.deepEqual(after.slice(0,3),before.slice(0,3));assert.equal(after[3][c],4);assert.equal(after[3][next],0);
  if(!c)assert(!await read(()=>LeafFinale.miniMarkers().some(m=>m.x===1340)));
  for(let i=0;i<c;i++){
   await read(i=>loadMap(Story.ids['finale_'+i+'_0']),i);await ready();await at(650);
   await press('Space');await page.waitForFunction(()=>StoryDialogue.active());await wait(450);
   const first=await page.locator('#ld-line').textContent();
   assert(first.trim().length>0);console.log('VISIT',i,first);
   await press('Escape');await ready();await wait(210);
  }
  assert.deepEqual(await saveState(),after);assert.deepEqual(errors,[]);
  console.log('ROADPASS',job,JSON.stringify(after));
 }catch(e){
  console.error('ROADFAIL',job,e.stack,errors,await read(()=>[p.level,p.x,p.y,MAPS[p.map]?.storyId,Story.paused,StoryDialogue.active(),menuOpen,document.querySelector('#jrhud')?.innerText]).catch(String));throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const r of await Promise.allSettled([route(b,0),route(b,4)]))if(r.status==='rejected')process.exitCode=1}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
