'use strict';
// Isolated slots. Stand each avatar at a host gate, then move through the
// grove solely with the default jump, drop, movement, and interaction keys.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const {plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
async function run(browser,c){
 const job=['mage','archer','warrior','fighter'][c%4],[second,weapon,skills]=plans[job];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],k=page.keyboard;
 page.on('pageerror',e=>errors.push(String(e)));
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n);
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
 const tap=async(code='Space',ms=138)=>{await k.press(code,{delay:28});await wait(ms)};
 const state=()=>read(c=>({id:MAPS[p.map].storyId,x:Math.round(p.x),h:Math.round(GROUND-p.y),vy:p.vy,step:p.story.journal.finale.groves?.[c]?.step||0,done:p.story.journal.finale.groves?.[c]?.claimed===true}),c);
 const settle=async()=>{await page.waitForFunction(()=>Math.abs(p.vy)<.01,null,{timeout:2900});await wait(80)};
 const walk=async x=>{
  for(let i=0;i<3;i++){
   const a=await state(),d=Math.sign(x-a.x);if(Math.abs(x-a.x)<14)break;
   const dir=d>0?'ArrowRight':'ArrowLeft';await k.down(dir);
   try{await page.waitForFunction(({x,d})=>(p.x-x)*d>=-7,{x,d},{timeout:2800+Math.abs(x-a.x)*12})}
   finally{await k.up(dir)}
   await wait(90);
  }
  await settle();const a=await state();assert(Math.abs(x-a.x)<40,'Missed x '+x+' '+JSON.stringify(a));
 };
 const rise=async(x,h)=>{
  await walk(x);
  for(let i=0;i<5;i++){
   const a=await state();if(Math.abs(a.h-h)<3)return;
   await tap(a.h<h?'ArrowUp':'ArrowDown',160);await settle();
  }
  throw Error('Expected height '+h+' at '+x+' '+JSON.stringify(await state()));
 };
 const cross=async(from,to,h)=>{
  await walk(from);const d=to>from?'ArrowRight':'ArrowLeft';
  await k.down(d);try{
   await k.press('ArrowUp',{delay:42});
   await page.waitForFunction(({x,dir})=>(p.x-x)*dir>=-7,{x:to,dir:Math.sign(to-from)},{timeout:4500});
  }finally{await k.up(d)}
  await settle();await rise(to,h);
 };
 const image=async()=>{
  if(!process.env.SHOW_GROVES)return;
  const jpg=(await page.screenshot({type:'jpeg',quality:40})).toString('base64');
  for(let j=0;j<jpg.length;j+=3500)console.log('PREVIEW'+c+' '+j+' '+jpg.slice(j,j+3500));
 };
 let step=0;
 const flower=async(x,h)=>{
  await rise(x,h);
  if(step===1)await image();
  await tap();const v=await state();
  assert.equal(v.step,++step,JSON.stringify(v));
 };
 const enter=async id=>{
  await tap('ArrowDown');
  await page.waitForFunction(id=>!window.leafLoading&&MAPS[p.map]?.storyId===id,id,{timeout:18000});await ready();await wait(340);
 };
 page.setDefaultTimeout(18000);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const field=c%2?3:1;
  await read(prep,{job,second,weapon,skills,level:60,c,field});await ready();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();await wait(400);
  const host='finale_'+c+'_'+field;
  await read(id=>loadMap(Story.ids[id]),host);await ready();await wait(260);
  await read(()=>{const g=MAPS[p.map].finale.trail;TerrainTraversal.detach();Object.assign(p,{x:g.x,y:g.y,vx:0,vy:0,onGround:true});
   immune=10;cam=cameraForPlayer();LeafAtlasData.visit();save();hud()});
  await tap('KeyM',360);
  const hint=await page.locator('#leaf-atlas .la-art').getAttribute('data-trail');
  assert.match(hint||'',/꽃/);await tap('Escape');await ready();
  const stamps=[Date.now()];
  const stamp=()=>stamps.push(Date.now());
  await enter('memory_grove_'+c);stamp();
  switch(c){
   case 0:await flower(1490,93);await flower(465,90);await cross(570,972,190);await flower(972,190);break;
   case 1:await rise(441,98);await cross(518,800,198);await flower(960,310);await flower(790,198);await flower(1580,104);break;
   case 2:await flower(1240,100);await cross(1541,1780,203);await flower(1780,203);
    await rise(386,99);await cross(477,725,207);await flower(725,207);break;
   case 3:await flower(524,104);await rise(950,213);await cross(1037,1320,321);
    await flower(1320,321);await flower(950,213);break;
   case 4:await flower(1950,112);await rise(1850,205);await cross(1716,1450,305);
    await flower(1450,305);await flower(630,92);break;
   case 5:await rise(516,308);await flower(630,308);await rise(668,205);await cross(898,1270,205);
    await flower(1270,205);await flower(2120,94);break;
  }
  const tree=await read(c=>LeafGroves.treeX(c),c);
  await rise(tree,0);await tap();assert((await state()).done);
  stamp();const before=await read(()=>JSON.stringify(p.story.materials));await tap();
  for(let j=0;j<45;j++){
   const stage=await read(()=>[StoryDialogue.active(),!!document.querySelector('.ls-crossroads'),StoryEvents.active()]);
   if(stage[1]){
    await wait(400);if(c%2)await tap('ArrowDown');await tap();
    await page.locator('.ls-crossroads').waitFor({state:'detached',timeout:4500});
   }else if(stage[0])await tap('Space',175);
   else if(stage[2])await wait(100);
   else break;
  }
  stamp();
  assert.equal(await read(c=>p.story.journal.finale.groves[c].reply,c),c%2);
  assert.equal(await read(()=>JSON.stringify(p.story.materials)),before);
  await tap('KeyP',330);await page.locator('[data-mode="explore"]:visible').first().click();
  await page.locator('[data-read="memory_grove_'+c+'"]:visible').first().click();
  assert.match(await page.locator('.lc-life:visible').first().innerText(),/지금의 내가 쓴 한 줄/);
  await tap('Escape');await ready();
  stamp();await walk(150);await enter(host);stamp();
  const elapsed=stamps.slice(1).map((t,i)=>t-stamps[i]);
  console.log('DURATION',JSON.stringify({c,job,enterMs:elapsed[0],gatherMs:elapsed[1],dialogMs:elapsed[2],codexMs:elapsed[3],backMs:elapsed[4]}));
  assert.deepEqual(errors,[]);console.log('PASS grove',c,job,hint,await state());
 }catch(e){console.error('GROVE',c,errors,await state().catch(String));throw e}
 finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const chapters=(process.env.GROVES||'0,1,2,3,4,5').split(',').map(Number);
  for(let i=0;i<chapters.length;i+=2){
   const rows=await Promise.allSettled(chapters.slice(i,i+2).map(c=>run(browser,c)));
   for(const r of rows)if(r.status==='rejected'){process.exitCode=1;console.error(r.reason)}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
