'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
// No changes to game state after entering the test slot. All interactions
// and motion, including the down-jumps, go through the keyboard.
const {plans,prep}=require('./journal-play.cjs');
const game=path.resolve(process.env.GAME),chrome=process.env.CHROME;
const url=process.env.LEAF_TEST_URL||require('node:url').pathToFileURL(path.join(game,'index.html')).href;
const out=path.resolve(process.env.OUTPUT||'twin-input');
fs.mkdirSync(out,{recursive:true});
async function main(){
 if(!fs.existsSync(game+'/events/twin-voices.js'))throw Error('Voices not ready');
 const browser=await chromium.launch({executablePath:chrome,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking']});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],k=page.keyboard;
 const log=(...v)=>{const line=[new Date().toISOString(),...v].map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ');console.log(line);fs.appendFileSync(path.join(out,'run.log'),line+'\n')};
 page.on('pageerror',e=>{if(errors.length<3)log('error',e.stack);errors.push(String(e))});
 page.setDefaultTimeout(10000);
 const wait=n=>page.waitForTimeout(n),tap=async(code,n=130)=>{log('key',code);await k.press(code);await wait(n)};
 const state=()=>page.evaluate(()=>({x:Math.round(p.x),y:Math.round(p.y),vy:Math.round(p.vy),id:MAPS[p.map]?.storyId,dialog:StoryEvents.active()||StoryDialogue.active(),locked:!!menuOpen||!!window.leafLoading||!!Story.paused,hp:p.hp,coins:p.coins,book:p.story.journal?.finale?.books[0]?.twins,toast:document.getElementById('toast').textContent,quest:LeafTwins.log()?.[0]?.objectives?.[0]?.label}));
 const shot=async name=>{if(/[^a-zA-Z0-9_-]/.test(name))throw Error('Bad name');await page.screenshot({path:path.join(out,name+'.png')});log(name,await state())};
 const atRest=()=>page.waitForFunction(()=>Math.abs(p.vy)<.01,null,{timeout:2400});
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
 const walk=async x=>{
  for(let n=0;n<4;n++){
   const s=await state(),d=Math.sign(x-s.x);
   if(Math.abs(s.x-x)<14)return;
   const a=d>0?'ArrowRight':'ArrowLeft';log('run',s.x,x);
   await k.down(a);
   try{await page.waitForFunction(({x,d})=>(p.x-x)*d>=-7,{x,d},{timeout:2000+Math.abs(x-s.x)*8})}finally{await k.up(a)}
   await wait(90);
  }
  const s=await state();assert(Math.abs(s.x-x)<45,'Missed '+x+': '+JSON.stringify(s));
 };
 const climb=async (x,y)=>{
  await walk(x);await atRest();
  for(let i=0;i<4;i++){
   const s=await state();
   if(Math.abs(s.y-y)<3)return;
   await tap(s.y>y?'ArrowUp':'ArrowDown',150);await atRest();await wait(45);
   if(Math.abs((await state()).y-s.y)<2)throw Error('Stuck at '+JSON.stringify(await state()));
  }
  assert(Math.abs((await state()).y-y)<3,'Can’t reach '+x+' / '+y);
 };
 const dialog=async name=>{
  await tap('Space',260);
  if(name)await shot(name);
  for(let i=0;i<24;i++){
   const s=await state();if(!s.dialog&&!s.locked)break;
   await tap('Space',185);
  }
  await ready();await wait(175);log('post dialogue',await state());
 };
 const mark=async (x,y,name,final=false)=>{
  await climb(x,y);await wait(90);await shot(name);
  const b=(await state()).book;
  if(final)await dialog(name+'-dialog');else await tap('Space',325);
  const q=await state();log('pressed',q);assert(JSON.stringify(b)!==JSON.stringify(q.book),'Stale mark '+name);
 };
 const to=async name=>{await tap('ArrowDown');await page.waitForFunction(name=>MAPS[p.map].storyId===name,name);await ready();await wait(330);log('arrival',await state())};
 const reload=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();await wait(510)};
 try{
  log('browser',browser.version());
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.LeafTwinVoices&&!!window.LeafTwins);
  const [second,weapon,skills]=plans.mage;
  await page.evaluate(prep,{job:'mage',second,weapon,skills,c:0,level:35,field:2});
  await ready();await reload();
  const r=await page.evaluate(()=>LeafTwinRoads.layout(0).rooms);
  log('layout',r);await shot('host');
  const start=async n=>{await climb(r[n].start,574);await shot('start'+n);await dialog('scene'+n);assert.equal((await state()).book.on,true);await shot('opened'+n)};
  const enter=async()=>{await walk(1110);await to('twins_0');await start(0)};
  const end=async()=>{await climb(5240,574);await shot('exit');await to('finale_0_2');await shot('returned');const s=await state();assert.equal(s.coins,1150);assert.equal(s.book.n,3);assert(!errors.length);log('PASS')};
  await enter();
  await mark(604,362,'blue1');await mark(1150,362,'blue2');
  await mark(1420,468,'gold1');await mark(895,468,'gold2',true);
  await start(1);await climb(2708,360);await climb(3040,360);
  await mark(3234,253,'blue3');await mark(2708,360,'blue4');
  await mark(2942,360,'gold3');await mark(2380,467,'gold4',true);
  await start(2);await mark(4210,466,'blue5');await mark(4765,358,'blue6');await mark(4606,466,'blue7');
  await mark(4335,358,'gold5');await mark(4424,250,'gold6');await mark(5020,466,'gold7',true);
  await end();await to('twins_0');await reload();
  const again=await state();assert.equal(again.book.n,3);assert.equal(again.coins,1150);
  await walk(150);await to('finale_0_2');
  assert.equal((await state()).x,1110);assert.deepEqual(errors,[]);
  log('PASS reload and left return',await state());
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
