'use strict';
// Render a 512 x 288 region of the live field, recording only the actual
// effect bus. Use disposable saves, tutorial objectives and staged positions.
// GAME, CHROME and PATROL_OUT as for guild-play.cjs. Nothing runs in a user slot.
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.PATROL_OUT;
if(!root)throw Error('Choose an output directory');
fs.mkdirSync(root,{recursive:true});
function install(){
 const {ac,fx}=leafSound.storyBus();
 const out=ac.createMediaStreamDestination();
 fx.connect(out);
 const field=document.querySelector('#world');
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576;
 const g=canvas.getContext('2d',{alpha:false});g.imageSmoothingEnabled=false;
 const pt=Story.camera.screen(p.x,p.y),ratio=field.width/1280,fish=MAPS[p.map].storyId==='camp';
 const x=Math.round(Math.min(768,Math.max(0,pt.x+(fish?62:p.dir*16)-256)));
 const top=Math.round(Math.min(432,Math.max(0,pt.y-(fish?263:230))));
 const stream=canvas.captureStream(30);
 out.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
 const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:6200000,audioBitsPerSecond:160000});
 const packets=[];rec.ondataavailable=e=>packets.push(e.data);
 let raf=0,frames=0;
 const frame=()=>{g.drawImage(field,x*ratio,top*ratio,512*ratio,288*ratio,0,0,1024,576);frames++;raf=requestAnimationFrame(frame)};
 window.doneRecording=()=>new Promise((resolve,reject)=>{
  cancelAnimationFrame(raf);
  rec.onstop=async()=>{
   fx.disconnect(out);stream.getTracks().forEach(t=>t.stop());
   const file=new FileReader();file.onload=()=>resolve({frames,data:file.result.split(',')[1]});file.onerror=reject;
   file.readAsDataURL(new Blob(packets,{type:'video/webm'}));
  };rec.stop();
 });
 frame();rec.start();
 return {x,top,ratio,audio:ac.state,angle:p.dir};
}
function begin(sex){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.gender=sex;custom.style=sex==='female'?2:0;custom.name=sex==='male'?'단비':'윤슬';
 p.level=1;p.job=null;p.secondJob=null;p.xp=0;p.story={id:'farm',status:'ready',count:0,place:'farm',version:1,leonVersion:1,items:[],history:{},journal:{entries:{},pins:[],muted:[]}};
 StoryLedger.session(p,0);
}
async function clip(b,url,id,sex){
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const read=(f,v)=>page.evaluate(f,v),wait=ms=>page.waitForTimeout(ms);
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());await wait(170)};
 const step=async id=>{await read(id=>Story.jump(id),id);await idle();await read(()=>Story.accept(true));await idle()};
 const key=()=>page.keyboard.press('Space',{delay:35});
 page.setDefaultTimeout(15000);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  if(id==='cast'){
   await read(prep,{job:'warrior',c:0,weapon:skills.warrior[0],id:skills.warrior[1]});await idle();
   await page.reload();await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
   await read(()=>{p.level=8;p.job=null;p.equipment={weapon:null,armor:false};p.jobSkills={};loadMap(Story.ids.camp)});await idle();
  }else{
   await read(begin,sex);
   if(id==='flower'){
    await step('knife');
    await read(()=>{if(!Story.wearKnife(p.story.knifeUid))throw Error('Dagger equip failed')});await idle();
   }
   await step(id);
   if(id==='farm')await read(()=>Story.practice('farm'));
  }
  await read(({id,sex})=>{
   const [x,y]=id==='cast'?[1445,GROUND]:id==='flower'?Story.flowerPath[0]:Story.target(),dir=sex==='female'?-1:1;
   Object.assign(p,{x:x-dir*(id==='fruit'?45:id==='cast'?32:51),y,dir,vx:0,vy:0,onGround:true});
   cam=cameraForPlayer();immune=0;hud();leafSound.setMusic(false);leafSound.start();
  },{id,sex});
  await wait(1770);const rec=await read(install);assert.equal(rec.audio,'running');await wait(432);await key();
  if(id==='cast'){
   await page.waitForFunction(()=>LeafLife.fishing()?.phase==='bite');await wait(330);await key();
   await page.waitForFunction(()=>LeafLife.fishing()?.phase==='reel');await wait(1190);
   assert.equal(await read(()=>p.story.materials?.gather_trout),1);
  }else{
   await wait(1210);assert.equal(await read(()=>p.story.count),1);
  }
  const {frames,data}=await read(()=>window.doneRecording());
  assert.deepEqual(errors,[]);console.log('SHOT',id,sex,JSON.stringify(rec),frames);
  fs.writeFileSync(path.join(root,id+'.webm'),Buffer.from(data,'base64'));
 }finally{await page.close()}
}
(async()=>{
 const game=await require('./serve-game.cjs')();
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
  for(const [id,sex] of [['farm','male'],['fruit','female'],['flower','male'],['cast','male']])if(!process.argv[2]||process.argv.includes(id))await clip(b,game.url,id,sex);
 }finally{await b.close();game.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
