'use strict';
// Stage only the profile and starting position. Use the real keyboard clock and save.
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
// The Electron shell serves packed gear over leaf://. A Chromium file:// URL
// cannot fetch the rig binaries, so serve the test copy on loopback only.
const baseDir=path.resolve(process.env.GAME);
const http=require('node:http').createServer((req,res)=>{
 const f=path.resolve(baseDir,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!f.startsWith(baseDir+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
 res.setHeader('Content-Type',({'.bin':'application/octet-stream','.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
http.listen(0,'127.0.0.1');http.unref();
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
  await t.goto('http://127.0.0.1:'+http.address().port+'/index.html',{waitUntil:'domcontentloaded'});
  const first=job==='starter'?'warrior':job;
  await read(v=>custom.gender=v,['mage','fighter'].includes(job)?'female':'male');
  await read(prep,{job:first,c:0,weapon:skills[first][0],id:skills[first][1]});await ready();
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await ready();
  await read(starter=>{
   if(starter){p.level=8;p.job=null;p.equipment={weapon:null,armor:false};p.jobSkills={};}
   loadMap(Story.ids.camp)
  },job==='starter');
  await ready();
  await read(()=>{Object.assign(p,{x:p.job==='archer'?1340:p.job==='warrior'?1480:1410,y:GROUND,dir:-1,vy:0,vx:0});cam=cameraForPlayer();hud()});
  await read(()=>LeafWorkMotion.prepare(p,custom.gender,'fish'));
  await wait(290);console.log('camp',await status());await shot('pier');
  const phase=name=>t.waitForFunction(name=>LeafLife.fishing?.()?.phase===name,name,{timeout:4400});
  const quick=()=>read(()=>({mask:document.querySelector('#quickRack')?.hasAttribute('data-leaf-work')}));
  await key();await phase('throw');await wait(120);await shot('windup');
  await phase('wait');await wait(220);assert((await quick()).mask);await shot('float');
  assert.equal((await status()).qty,0);
  await phase('bite');await wait(136);await shot('bite');await key();
  await phase('reel');await wait(185);await shot('reel');
  assert.equal((await status()).qty,1);await wait(880);
  assert.equal((await status()).phase,undefined);assert.equal((await quick()).mask,false);
  await key();await phase('throw');const away=job==='archer'?'ArrowRight':'ArrowLeft';await t.keyboard.down(away);await wait(168);await t.keyboard.up(away);
  assert.equal((await status()).phase,undefined);assert.equal((await status()).qty,1);
  await read(()=>{Object.assign(p,{x:1410,vx:0});cam=cameraForPlayer()});await wait(150);
  await key();await phase('throw');await key();assert.equal((await status()).qty,1);
  await read(()=>loadMap(Story.ids.windhaven));await ready();assert.equal((await status()).phase,undefined);
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await ready();
  const after=await status();console.log('rejoin',after,errors);
  assert.equal(after.qty,1);assert.equal(after.phase,undefined);assert.deepEqual(errors,[]);
 }finally{await t.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage'],headless:true});
 try{for(const job of process.argv.slice(2))await run(browser,job)}
 finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
