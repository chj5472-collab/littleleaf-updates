'use strict';
// Stage field progress, then use actual quest and atlas controls.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function test(browser,c){
 const t=await browser.newPage({viewport:{width:c%2?1280:960,height:c%2?720:540}}),errors=[];
 const read=(fn,args)=>t.evaluate(fn,args),wait=n=>t.waitForTimeout(n),key=(k='Space')=>t.keyboard.press(k,{delay:36});
 const stable=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 t.on('pageerror',e=>{errors.push(String(e));console.error('WEBERROR',e.stack?.slice(0,780))});
 t.setDefaultTimeout(7300);
 const shot=async id=>{
  if(!process.env.PREP_PICTURES)return;
  const s=(await t.screenshot({type:'jpeg',quality:63})).toString('base64');
  for(let i=0;i<s.length;i+=3400)console.log('PREPSHOT'+id+' '+i+' '+s.slice(i,i+3400));
 };
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  const job=['mage','archer','fighter','warrior'][c%4],[second,weapon,skills]=plans[job];
  await read(prep,{job,second,weapon,skills,c,level:34+c*5,field:3});await stable();
  const data=await read(c=>{
   const f=p.story.journal.finale,b=f.books[c];
   Object.assign(b,{posted:false,seals:[0],trail:[0,121,11,138]});
   p.xp=0.5;save();hud();
   return {before:JSON.stringify(f),left:xpToNextLevel(p.level)-p.xp,area:MAPS[p.map].name};
  },c);
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await stable();await wait(420);
  const hud=t.locator('#jrhud [data-id="lastleaf:'+c+'"]:visible').first();
  await hud.waitFor();
  assert((await hud.innerText()).includes('수호자 준비'));
  await key('KeyQ');
  const box=t.locator('#jrwin .jrprep:visible');await box.waitFor();
  const expected=data.left.toLocaleString('ko-KR')+' EXP 남음';
  const msg=await box.innerText();
  assert(msg.includes(expected)&&msg.includes('기록 속 아이')&&msg.includes('11/20마리'),msg);
  assert.equal(await box.locator('button').count(),3);
  assert(await box.evaluate(el=>[el,...el.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+2)));
  if(c<2)await shot('q'+c);
  await box.locator('button').filter({hasText:'기록 속 아이'}).click();
  const map=t.locator('#leaf-atlas:visible');
  await map.waitFor();assert((await map.innerText()).includes(data.area));
  if(!c)await shot('map');
  await map.locator('.la-close').click();await stable();
  assert.equal(await read(()=>JSON.stringify(p.story.journal.finale)),data.before);
  await read(c=>{
   const b=p.story.journal.finale.books[c];b.posted=true;b.seals=[0,1,2];
   b.escort={v:1,i:3,paid:[1,1,1]};b.trail[2]=40;p.xp=xpToNextLevel(p.level)-.5;hud();
  },c);
  await key('KeyQ');await box.waitFor();assert.equal(await box.locator('button').count(),0);
  assert((await box.innerText()).includes('약 1마리'));await key('Escape');await stable();
  const receipt=await read(c=>{
   const b=p.story.journal.finale.books[c];b.step=2;b.clues=[];b.posted=false;b.seals=[];
   b.passage={v:1,status:'open',room:2,wave:1,seen:true};
   loadMap(Story.ids['finale_'+c+'_1']);
   return [LeafFinale.nextStop(MAPS[Story.ids['finale_'+c+'_2']]),MAPS[Story.ids['passage_'+c]].name];
  },c);
  assert.equal(receipt[0],receipt[1]);await stable();
  await read(c=>loadMap(Story.ids['finale_'+c+'_0']),c);await stable();
  const pin=await read(()=>LeafFinale.miniMarkers().find(o=>o.x===650));
  assert.equal(pin.kind,'questNpc');
  console.log('PREP49',c,job,expected,receipt[0]);assert.deepEqual(errors,[]);
  const returnRoute=await read(()=>{
   const goal=MAPS[Story.ids.finale_0_0],possible=[];
   for(const m of MAPS){
    if(!m.journey||m.journey.job!==p.job||!m.journey.i)continue;
    const save=p.map;
    try{
     p.map=MAPS.indexOf(m);
     const name=LeafFinale.nextStop(goal),marker=LeafFinale.travelMarker();
     const doors=LeafRoads.gates().map(o=>MAPS[o.to]?.name);
     if(!marker&&name&&!doors.includes(name))throw Error(m.storyId+' -> '+name+' via '+doors);
     if(!marker&&name)possible.push(m.storyId);
    }finally{p.map=save}
   }
   return possible;
  });
  console.log('GATES49',job,returnRoute.length);assert(returnRoute.length>0);
 }catch(e){
  console.error('FAIL49',c,e.stack?.slice(0,800),await read(()=>[p.map,p.level,p.xp,document.querySelector('#jrwin')?.innerText.slice(-290)]).catch(String));
  await shot('failure');throw e;
 }finally{await t.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox','--allow-file-access-from-files']});
 try{for(let c=0;c<6;c++)await test(b,c)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
