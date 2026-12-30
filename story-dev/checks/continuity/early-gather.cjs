'use strict';
// GAME=... CHROME=... OUTPUT=... node early-gather.cjs [male|female] [farm|fruit|flower]
// Every player has isolated localStorage.
// Stage quests and walk positions. The only harvesting operation is a real Space press.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;
if(!out||!process.env.GAME)throw Error('Set GAME and OUTPUT');
fs.mkdirSync(out,{recursive:true});
const args=process.argv.slice(2);
function pick(options){const list=options.filter(x=>args.includes(x));return list.length?list:options}
function begin(sex){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.gender=sex;custom.style=sex==='female'?2:0;custom.name=sex==='male'?'단비':'윤슬';
 p.level=1;p.job=null;p.secondJob=null;p.xp=0;p.story={id:'farm',status:'ready',count:0,place:'farm',version:1,leonVersion:1,items:[],history:{},journal:{entries:{},pins:[],muted:[]}};
 StoryLedger.session(p,0);
}
function state(){
 const saved=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot)));
 const compact=a=>({id:a.story?.id,map:MAPS[a.map]?.storyId,level:a.level,job:a.job||null,count:a.story?.count,status:a.story?.status,
  hoe:!!a.story?.hoe,blade:a.gear?.inventory?.find(r=>r.uid===a.gear.equipped?.blade)?.itemId||null,uid:a.gear?.equipped?.blade||null,flowers:a.story?.flowers||[]});
 return {sex:custom.gender,name:custom.name,slot:activeCharacterSlot,now:compact(p),saved:compact(saved.p),x:p.x,y:p.y,
  marker:Story.target(),dir:p.dir,preview:typeof window.LeafFieldPreview?.harvest==='function'};
}
function record(){
 const src=document.getElementById('world'),count=24,cols=6,w=270,h=238;
 const scale=src.width/1280,pt=Story.camera.screen(p.x,p.y),x=Math.round(pt.x-w/2),y=Math.round(pt.y-h+41);
 const cv=document.createElement('canvas');cv.width=w*cols;cv.height=h*4;
 const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 const times=[],counts=[];let at;
 const stamps=[0,0,24,48,72,96,120,145,170,195,220,245,270,300,330,360,395,430,470,510,570,650,810,1060];
 function sample(ts){
  const k=times.length;
  g.drawImage(src,Math.round(x*scale),Math.round(y*scale),Math.round(w*scale),Math.round(h*scale),(k%cols)*w,Math.floor(k/cols)*h,w,h);
  times.push(ts);counts.push(p.story.count);
 }
 function frame(){
  const dt=Math.round(performance.now()-at);
  if(dt>=stamps[times.length])sample(dt);
  if(times.length<count)requestAnimationFrame(frame);
  else window.earlyResult={times,counts,view:[x,y,w,h],data:cv.toDataURL('image/png').split(',')[1]};
 }
 window.earlyResult=null;
 window.addEventListener('keydown',function tap(e){
  if(e.code!=='Space')return;
  window.removeEventListener('keydown',tap,true);
  at=performance.now();sample(-1);requestAnimationFrame(frame);
 },true);
}
async function check(browser,url,sex){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],logs=[];
 const read=(f,v)=>page.evaluate(f,v),wait=ms=>page.waitForTimeout(ms);
 page.on('pageerror',e=>errors.push(e.stack||String(e)));page.setDefaultTimeout(20000);
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());await wait(170)};
 const step=async id=>{await read(id=>Story.jump(id),id);await idle();await read(()=>Story.accept(true));await idle()};
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');
  await page.click('#enterSlot');await idle();await page.waitForSelector('#titleScreen',{state:'hidden'});
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await read(begin,sex);
  for(const id of pick(['farm','fruit','flower'])){
   const base=path.join(out,sex+'-'+id);
   if(id==='flower'){
    await step('knife');
    await read(()=>{if(!Story.wearKnife(p.story.knifeUid))throw Error('Dagger equip failed')});await idle();
   }
   await step(id);
   if(id==='farm')await read(()=>Story.practice('farm'));
   await read(({id,sex})=>{
    const [x,y]=id==='flower'?Story.flowerPath[0]:Story.target(),dir=sex==='female'?-1:1;
    Object.assign(p,{x:x-dir*(id==='fruit'?29:45),y,dir,vx:0,vy:0,onGround:true});
    cam=cameraForPlayer();immune=0;hud();
   },{id,sex});
   await wait(890);
   const before=await read(state);
   console.log('START',sex,id,JSON.stringify(before));
   assert(before.preview);assert.equal(before.now.id,id);assert.equal(before.now.count,0);assert.equal(before.now.status,'active');assert(before.marker);
   assert.equal(before.now.level,id==='flower'?4:1);assert.equal(before.now.hoe,id==='farm');assert.equal(before.now.blade,id==='flower'?'iron_dagger':null);
   assert(Math.abs(before.marker[0]-before.x)<95&&Math.abs(before.marker[1]-before.y)<64);
   await page.screenshot({path:base+'-before.jpg',quality:91});
   await read(record);await page.keyboard.press('Space',{delay:40});await page.waitForFunction(()=>window.earlyResult!==null);
   const {data,...timeline}=await read(()=>window.earlyResult);fs.writeFileSync(base+'-frames.png',Buffer.from(data,'base64'));
   await page.screenshot({path:base+'-after.jpg',quality:91});
   const after=await read(state);
   assert.equal(after.now.count,1);assert.deepEqual(after.now,after.saved,'post-Space autosave');
   if(id==='flower')assert.deepEqual(after.now.flowers,[0]);
   assert.equal(after.now.uid,before.now.uid);
   await reload();
   const restored=await read(state);
   assert.deepEqual(restored.now,after.now,'title reload');assert.deepEqual(restored.saved,after.now);assert.equal(restored.slot,0);
   assert.equal(restored.sex,sex);assert.equal(restored.name,before.name);
   logs.push({id,before,timeline,after,restored});
   console.log('PASS',sex,id,'Space',after.now.count,'reloaded',restored.now.count,'blade',restored.now.blade,'frames',timeline.times.join(','));
  }
  assert.deepEqual(errors,[]);
 }catch(e){
  await page.screenshot({path:path.join(out,sex+'-error.jpg'),quality:90}).catch(()=>{});
  console.error('FAIL',sex,e.stack,await read(state).catch(String),errors);process.exitCode=1;
 }finally{fs.writeFileSync(path.join(out,sex+'.json'),JSON.stringify({logs,errors},null,2));await page.close()}
}
(async()=>{const srv=await serve(),b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--disable-accelerated-2d-canvas','--disable-gpu','--disable-dev-shm-usage']});
 try{for(const sex of pick(['male','female']))await check(b,srv.url,sex)}finally{await b.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
