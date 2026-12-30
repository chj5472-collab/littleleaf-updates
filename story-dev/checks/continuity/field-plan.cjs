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
 t.setDefaultTimeout(12500);
 const fs=require('node:fs'),path=require('node:path'),out=process.env.PATROL_OUT;
 const shot=async id=>{
  if(!out)return;
  fs.mkdirSync(out,{recursive:true});
  await t.screenshot({path:path.join(out,'journey-'+c+'-'+id+'.jpg'),quality:86});
 };
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  const job=['mage','archer','fighter','warrior'][c%4],[second,weapon,skills]=plans[job];
  await read(prep,{job,second,weapon,skills,c,level:31+c*5,field:0});await stable();
  await read(c=>{
   const b=p.story.journal.finale.books[c];
   Object.assign(b,{step:1,first:0,last:0,posted:false,clues:[],trail:[0,0,0,0]});
   p.x=710;save();hud();
  },c);
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await stable();await wait(420);
  const hud=t.locator('#jrhud [data-id="lastleaf:'+c+'"]:visible').first();
  const box=t.locator('#jrwin .jrfield:visible');
  const record=()=>read(()=>JSON.stringify([p.story.journal.finale,p.story.journal.pins,p.story.journal.muted,p.coins,p.xp]));
  const open=async (id,label)=>{
   await hud.waitFor();await key('KeyQ');await box.waitFor();
   const msg=await box.innerText();
   assert(msg.includes(label),msg);
   assert(await box.evaluate(el=>[el,...el.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+2)));
   if(c===0||c===5)await shot(id);
  };
  const before=await record();await open('town','부탁 받기');
  const who=await box.locator('[data-offer]').getAttribute('data-offer');
  assert.equal(who,'lastleaf:post:'+c);
  const title=await box.locator('button b').first().innerText();
  await box.locator('[data-offer]').first().click();
  await t.waitForFunction(title=>document.querySelector('#jrwin .jrhero h1')?.textContent===title,title);
  await key('Escape');await stable();assert.equal(await record(),before);
  for(const k of [1,2,3]){
   const here=await read(({c,k})=>{
    const b=p.story.journal.finale.books[c];
    Object.assign(b,{step:k,seals:k===1?[]:k===2?[1]:[0,1,2],posted:k===3,trail:[0,0,22,0]});
    loadMap(Story.ids['finale_'+c+'_'+k]);p.x=410;p.y=GROUND;hud();
    return MAPS[p.map].name;
   },{c,k});
   await stable();await wait(330);const saved=await record();
   if(k!==2)assert((await hud.innerText()).includes('피난길'),await hud.innerText());
   await open('field'+k,['','토벌 최대 20점','22/40마리','토벌 최대 30점'][k]);
   assert.equal(await box.locator('button').count(),2);
   if(k===3)assert((await box.innerText()).includes('기록 속 아이'));
   await box.locator('[data-prep-map]').last().click();
   const atlas=t.locator('#leaf-atlas:visible');await atlas.waitFor();
   assert((await atlas.innerText()).includes(here),here);
   await atlas.locator('.la-close').click();await stable();assert.equal(await record(),saved);
  }
  console.log('ROUTE65',c,job,title,'resident + 3 fields, atlas, tracking and rewards OK');assert.deepEqual(errors,[]);
 }catch(e){
  console.error('FAIL65',c,e.stack?.slice(0,700),await read(()=>[p.map,p.level,document.querySelector('#jrwin')?.innerText.slice(0,290),document.querySelector('#jrhud')?.innerText.slice(0,200)]).catch(String));
  await shot('failure');throw e;
 }finally{await t.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox','--allow-file-access-from-files']});
 try{for(let c=0;c<6;c++)await test(b,c)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
