'use strict';
// The starting fixture is a main-only route with field activities solved but
// unpaid. After that point only walking, conversation, map and menu inputs
// change XP or start the second job. No training enemies or developer rewards.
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
  const key=LeafJobChapters.paths[p.job].at(-1),book=p.story.journal.wayboard?.[key]||{},rows=LeafWayboard.log();
  let xp=p.xp;for(let i=10;i<p.level;i++)xp+=xpToNextLevel(i);
  return {xp,l:p.level,key,book,ready:rows.filter(r=>r.status==='ready').length,paid:rows.filter(r=>r.claimed).length,
   x:p.x,place:MAPS[p.map].storyId,mark:LeafWayboard.spot()?.mark,modal:!!document.querySelector('#ll-episode'),dialogue:StoryDialogue.active(),paused:Story.paused,
   hud:document.querySelector('#jrhud')?.innerText.slice(0,320),map:MAPS[p.map].name};
 });

 async function walk(x){
  await stable();
  for(let n=0;n<36;n++){
   const dx=await read(x=>x-p.x,x);
   if(Math.abs(dx)<55){await wait(90);return}
   const dir=dx<0?'ArrowLeft':'ArrowRight';
   await page.keyboard.down(dir);await wait(Math.min(380,Math.max(55,Math.abs(dx)*3.2)));await page.keyboard.up(dir);
  }
  throw Error('Unable to approach '+x);
 }
 async function meet(x,mode){
  await walk(x);await press();await wait(175);
  for(let n=0;n<90;n++){
   const s=await read(()=>({episode:LeafEpisodes.active(),talk:StoryDialogue.active(),done:!StoryEvents.active()&&!Story.paused,menu:menuOpen}));
   if(s.episode||s.menu==='secondJob'||s.done&&!s.talk)break;
   if(s.talk)await press();
   await wait(131);
  }
  if(mode==='promote')await page.waitForFunction(()=>menuOpen==='secondJob');
  else if(mode==='exercise')await page.locator('#ll-episode').waitFor();
  else await stable();
  await wait(190);
 }
 try{
  const count=job==='warrior'?1:4;
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:count-1,weapon:skills[job][0],id:skills[job][1]});await stable();
  const expected=await read(job=>{
   const j=p.story.journal,keys=LeafJobChapters.paths[job],key=keys.at(-1);
   const [lv,exp,carry]=({mage:[27,860.5,478.5],archer:[27,706.5,357.5],fighter:[27,734.5,385.5],warrior:[29,1062.5,128.5]})[job];
   p.level=lv;p.xp=exp;p.hp=maxHP();p.mp=maxMP();
   j.pilgrimage[key]={step:13,count:0,seen:[]};
   const rows=LeafRoads.monsterBook(),entries={};
   for(const k of keys){
    for(const m of rows.filter(v=>v.key===k&&v.kind==='field').slice(0,4))entries[m.id]={seen:true,kills:1};
   }
   p.story.monsterBook={version:1,entries};
   j.rubbings={[key]:true};
   const cd={};p.story.gathering={version:1,cooldowns:cd};
   for(const m of MAPS.filter(m=>m.journey?.key===key&&m.journey?.hunt).slice(0,2)){
    const n=LeafRoads.gatherNodes(m)[0];cd[n.id]=Date.now()+120000;
   }
   if(job!=='warrior'){
    const marks={};
    for(const f of LeafDispatch.client(key).pack.fields)marks[f.i]={version:1,read:true,won:true};
    j.dispatch={[key]:{version:1,marks,paid:{}}};
   }
   loadMap(Story.ids[key]);save();return {key,lv,exp,carry};
  },job);
  await stable();await reload();const start=await state();
  assert.equal(start.l,expected.lv);assert.equal(await read(()=>p.xp),expected.exp);
  await meet(1070);assert.equal((await state()).xp,start.xp);
  await meet(1070);const archive=await state();
  const credited=job==='warrior'?2266:4094;
  assert.equal(archive.xp-start.xp,credited);
  if(job!=='warrior'){
   await meet(1830);const town=await state();assert.equal(town.xp-archive.xp,job==='mage'?2266:2299);
   await walk(2480);
   for(let i=0;i<4;i++){
    await meet(2480,'exercise');
   const keys=await read(i=>{
    const scene=LeafWayboard.sceneFor(p.job,i),s=scene.initial(),out=[];
    for(let n=0;n<80;n++){
     const cmd=scene.advice(s);out.push({up:'ArrowUp',down:'ArrowDown',right:'ArrowRight',left:'ArrowLeft',use:'Space'}[cmd]);
     if(scene.act(s,cmd).won)return out;
    }
    throw Error('No solution');
   },i);

    for(const k of keys)await press(k);
    await page.locator('#ll-episode[data-won="true"]').waitFor();await press();await stable();await wait(190);
    assert.equal((await state()).ready,1);
    await meet(2480);assert.equal((await state()).paid,i+1);
   }
  }
  const before=await state();assert.equal(before.l,30);assert.equal(await read(()=>p.xp),expected.carry);
  await reload();assert.equal((await state()).xp,before.xp);
  await meet(1440,'promote');
  const [card,second]=({warrior:['Paladin','paladin'],mage:['Elemental','elementalMaster'],archer:['HeavyArcher','heavyArcher'],fighter:['Qi','qigong']})[job];
  await page.click('#choose'+card);await page.waitForFunction(id=>p.secondJob===id&&MAPS[p.map].storyId==='finale_0_0',second,{timeout:16000});
  await stable();await wait(1150);await reload();
  const end=await state();
  assert.equal(await read(()=>p.secondJob),second);assert.equal(end.place,'finale_0_0');assert.equal(end.l,30);
  assert.equal(end.xp,before.xp);assert.equal(end.paid,job==='warrior'?0:4);assert.deepEqual(errors,[]);
  await wait(660);await press('KeyM');
  await page.locator('#leaf-atlas[open]').waitFor({state:'visible',timeout:4600});
  const atlas=await read(()=>({open:document.getElementById('leaf-atlas').open,
   pins:document.querySelectorAll('#leaf-atlas .la-pin').length,
   area:MAPS[p.map].storyId,title:MAPS[p.map].name}));
  assert(atlas.open);assert(atlas.pins>0);
  await press('Escape');await page.locator('#leaf-atlas').waitFor({state:'hidden'});
  assert.equal(atlas.area,end.place);assert.deepEqual(errors,[]);
  console.log('LATEPASS',job,JSON.stringify({atlas,start:expected.lv,xp:expected.exp,reported:end.xp-start.xp,carry:expected.carry,paid:end.paid,second,area:end.place}));
 }catch(e){
  console.log('LATEFAIL',job,JSON.stringify(await state().catch(()=>null)).slice(0,1120),JSON.stringify(errors).slice(0,420));throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  for(const jobs of [['mage','archer'],['warrior','fighter']]){
   const done=await Promise.allSettled(jobs.map(job=>test(browser,job)));
   for(let d of done)if(d.status==='rejected'){console.error(d.reason);process.exitCode=1}
   
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

