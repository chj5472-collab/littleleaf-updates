'use strict';
// Post-promotion visits expose a return portal that is absent from a first-job save.
const {chromium}=require('playwright'),{prep,plans}=require('./journal-play.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{
  const out=process.env.PATROL_OUT;fs.mkdirSync(out,{recursive:true});
  const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);
  const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
  const [second,weapon,skills]=plans.warrior;
  await page.evaluate(prep,{job:'warrior',second,weapon,level:35,c:1,field:0,skills});
  await idle();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  await page.locator('#titleStart').waitFor({state:'hidden'});
  const failures=[];
  for(const name of ['ashgate','boriyeoul','dawnwall','windhaven','caldeonCity']){
   await page.evaluate(k=>loadMap(Story.ids[k]),name);await idle();
   const point=await page.evaluate(()=>{
    const {x}=LeafFinale.travelMarker(),m=MAPS[p.map];
    Object.assign(p,{x:x-95,y:GROUND,vx:0,vy:0});cam=cameraForPlayer();hud();
    const gap=Math.min(...LeafGuild.people(m).filter(n=>n.y===GROUND).map(n=>Math.abs(x-n.x)));
    return {x,gap};
   });
   await page.waitForTimeout(440);await page.screenshot({path:path.join(out,name+'-return.jpg'),quality:87});
   if(point.gap<=150)failures.push(name);
   await page.keyboard.press('ArrowDown',{delay:40});
   await page.waitForFunction(()=>MAPS[p.map].storyId==='finale_1_0',null,{timeout:5000});await idle();
   console.log('RETURN',name,point.x,point.gap);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
