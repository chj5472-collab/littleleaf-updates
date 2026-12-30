'use strict';
// Stage the first survey and a pending smith report. Use ordinary keyboard
// input to inspect Q, return via the gate, report and reload the receipt.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {prep,plans}=require('./journal-play.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
async function check(b,url,c,job){
 const page=await b.newPage({viewport:{width:c?1280:960,height:c?720:540}});
 const [second,weapon,skills]=plans[job],level=31+5*c;
 const gate='finale_'+c+'_',errors=[],logs=[],stamp=job+'-'+level;
 page.setDefaultTimeout(28000);page.on('pageerror',e=>errors.push(String(e)));
 const wait=ms=>page.waitForTimeout(ms),read=(fn,arg)=>page.evaluate(fn,arg);
 const shot=name=>page.screenshot({path:path.join(out,stamp+'-'+name+'.jpg'),quality:86});
 const key=async(k='Space')=>{await page.keyboard.press(k,{delay:40});await wait(150)};
 const idle=async()=>{
  await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
  await wait(250);
 };
 const rejoin=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});
  for(const k of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(k);
  await idle();
 };
 const log=async tag=>{
  const s=await read(()=>{
   const v=LeafGuild.log(),e=v.find(q=>q.id==='guild:explore'),next=MAPS[e.map];
   const marker=LeafFinale.miniMarkers(MAPS[p.map]).find(r=>r.x===400);
   return {job:p.job,level:p.level,map:MAPS[p.map].storyId,coins:p.coins,xp:p.xp,marker,
    next:next.storyId,name:next.name,need:next.min,note:e.fieldNote,allowed:!!LeafGuild.monument(next),
    status:v.map(q=>q.status),wear:p.story.life.guild.wear};
  });logs.push({tag,...s});console.log(stamp,tag,s.next,s.note,s.marker?.name,s.coins);return s;
 };
 async function move(x){
  for(let i=0;i<6;i++){
   const from=await read(()=>p.x);if(Math.abs(x-from)<54)return;
   const dir=x>from?'ArrowRight':'ArrowLeft';
   await page.keyboard.down(dir);
   try{await page.waitForFunction(({x,sign})=>(p.x-x)*sign>=-23,{x,sign:Math.sign(x-from)})}
   finally{await page.keyboard.up(dir)}
   await wait(180);
  }
  throw Error('Could not walk to '+x);
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,level,c,field:1,skills});await idle();
  await read(({gate,c})=>{
   const town=gate+'0';
   p.story.life={...p.story.life,guild:{introduced:true,tools:{mine:1,gather:1,explore:1},wear:{mine:2,gather:2,explore:1},
    jobs:{mine:{a:true,b:true,from:town},gather:{paid:true,from:town},explore:{from:town,sites:{[gate+'1']:true}}}}};
   p.story.journal.pins=['guild:explore'];p.story.journal.finale.books[c].step=1;
   if(!save())throw Error('Could not stage');
  },{gate,c});
  await rejoin();
  const before=await log('first');assert.equal(before.map,gate+'1');assert.equal(before.next,gate+'2');
  assert.equal(before.need,level+1);assert(!before.allowed);
  const side=page.locator('#jrhud .jrside[data-id="guild:explore"]');await side.waitFor();
  assert((await side.innerText()).includes(before.name));assert((await side.innerText()).includes(String(level+1)));
  await shot('guide');await side.click();
  const info=await page.locator('#jrwin .speech:visible').innerText();
  assert(info.includes(before.name)&&info.includes(String(level+1)),info);
  await shot('story');await key('Escape');await idle();
  const x=await read(id=>MAPS[p.map].localLinks.find(e=>e.to===id).x,gate+'0');
  await move(x);await key('ArrowDown');
  await page.waitForFunction(id=>MAPS[p.map].storyId===id,gate+'0');await idle();
  const home=await log('home');assert.equal(home.marker.kind,'questNpc');assert.match(home.marker.name,/보고/);
  assert.equal(home.next,gate+'2');await move(400);await shot('marker');await key();
  const shop=page.locator('dialog.ll-shop[open] .ll-shop-head');
  await shop.getByRole('button',{name:'보급품',exact:true}).click();
  const btn=page.locator('dialog.lfw[open] [data-instructor="mine"]');await btn.waitFor();
  assert.match(await btn.innerText(),/보고/);await shot('supplies');await btn.click();
  await page.waitForFunction(()=>StoryDialogue.active());
  for(let i=0;i<25&&await read(()=>StoryDialogue.active()||StoryEvents.active());i++){
   if(await read(()=>StoryDialogue.active()))await key();else await wait(110);
  }
  await idle();const after=await log('paid');
  assert.equal(after.coins,before.coins+200);assert.equal(after.marker.kind,'npc');
  assert.equal(after.status[1],'completed');assert.equal(after.next,gate+'2');
  await rejoin();assert.deepEqual(await log('reloaded'),after);assert.deepEqual(errors,[]);
  console.log('PASS',stamp);
 }catch(e){await shot('failure').catch(()=>{});console.error(errors,logs.at(-1));throw e}
 finally{fs.writeFileSync(path.join(out,stamp+'.json'),JSON.stringify({logs,errors},null,2));await page.close()}
}
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  for(const c of (process.argv.length>2?process.argv.slice(2).map(Number):[0,5]))await check(b,s.url,c,c?'fighter':'mage');
 }finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
