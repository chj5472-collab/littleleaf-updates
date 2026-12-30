'use strict';
// Stage only the profile and starting position. Use the real keyboard clock and save.
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
let game;
async function run(b,job){
 const errors=[],t=await b.newPage({viewport:job==='fighter'?{width:960,height:540}:{width:1280,height:720}});
 t.setDefaultTimeout(12500);
 t.on('pageerror',e=>{console.log(e.message);errors.push(e.stack)});
 t.on('console',m=>{if(m.type()==='warning'&&m.text().includes('일손'))errors.push(m.text())});
 const read=(f,v)=>t.evaluate(f,v),wait=ms=>t.waitForTimeout(ms),key=()=>t.keyboard.press('Space',{delay:35});
 const ready=async()=>{await t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(200)};
 const shot=(x,clip)=>t.screenshot({path:path.join(out,job+'-'+x+'.jpg'),clip,quality:91});
 const status=()=>read(()=>({x:p.x,y:p.y,cam,job:p.job,name:MAPS[p.map].name,msg:document.getElementById('message')?.textContent,qty:p.story.materials?.gather_trout||0,phase:LeafLife.fishing?.()?.phase}));
 try{
  await t.goto(game.url,{waitUntil:'domcontentloaded'});
  const first=job==='starter'?'warrior':job;
  await read(v=>custom.gender=v,['mage','fighter'].includes(job)?'female':'male');
  await read(prep,{job:first,c:0,weapon:skills[first][0],id:skills[first][1]});await ready();
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await ready();
  await read(starter=>{
   if(starter){p.level=8;p.job=null;p.equipment={weapon:null,armor:false};p.jobSkills={};}
   loadMap(Story.ids.camp)
  },job==='starter');
  await ready();
  await read(()=>{
   const src=LeafWorkMotion;
   window.castProbe=[];
   window.LeafWorkMotion={...src,draw(...args){
    const state=LeafLife.fishing(),drawn=src.draw(...args);
    if(state&&window.castProbe.length<200)window.castProbe.push([state.phase,Math.floor(state.ms),!!drawn]);
    return drawn;
   }};
   Object.assign(p,{x:1220,y:GROUND,vx:0,vy:0,dir:1});cam=cameraForPlayer();hud();
  });
  await t.keyboard.down('ArrowRight');
  await t.waitForFunction(()=>p.x>=1335);await t.keyboard.up('ArrowRight');await key();
  await t.waitForFunction(()=>LeafLife.fishing()?.phase==='wait');await wait(100);
  const result=await read(()=>({x:p.x,frames:window.castProbe}));
  const cast=result.frames.filter(x=>x[0]==='throw');
  assert(cast.length>0&&cast.every(x=>x[2]),job+' missing rod during cast');
  assert(result.frames.some(x=>x[0]==='wait'&&x[2]));
  console.log('CAST',job,JSON.stringify(result),errors);await shot('float');
  await t.waitForFunction(()=>LeafLife.fishing()?.phase==='bite');await key();
  assert.equal((await status()).qty,1);assert.deepEqual(errors,[]);
 }finally{await t.close()}
}
(async()=>{
 game=await require('./serve-game.cjs')();
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage'],headless:true});
 try{for(const job of process.argv.length>2?process.argv.slice(2):['starter','warrior','archer','mage','fighter'])await run(browser,job)}
 finally{await browser.close();game.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
