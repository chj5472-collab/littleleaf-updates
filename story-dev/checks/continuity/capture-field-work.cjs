'use strict';
// Render a 512 x 288 region of the live field, recording only the actual
// effect bus. Use disposable saves, a fresh gathering site and staged positions.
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
 const ratio=field.width/1280,x=Math.round(Math.min(768,Math.max(0,p.x-cam+p.dir*16-256)));
 const stream=canvas.captureStream(30);
 out.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
 const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:6200000,audioBitsPerSecond:160000});
 const packets=[];rec.ondataavailable=e=>packets.push(e.data);
 let raf=0,frames=0;
 const frame=()=>{g.drawImage(field,x*ratio,319*ratio,512*ratio,288*ratio,0,0,1024,576);frames++;raf=requestAnimationFrame(frame)};
 window.doneRecording=()=>new Promise((resolve,reject)=>{
  cancelAnimationFrame(raf);
  rec.onstop=async()=>{
   fx.disconnect(out);stream.getTracks().forEach(t=>t.stop());
   const file=new FileReader();file.onload=()=>resolve({frames,data:file.result.split(',')[1]});file.onerror=reject;
   file.readAsDataURL(new Blob(packets,{type:'video/webm'}));
  };rec.stop();
 });
 frame();rec.start();
 return {x,ratio,audio:ac.state,angle:p.dir};
}
async function shoot(b,url,job,field,entries){
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const read=(f,v)=>page.evaluate(f,v),wait=ms=>page.waitForTimeout(ms);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 page.setDefaultTimeout(10000);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await idle();
  if(job!=='warrior')field=await read(()=>MAPS.find(m=>m?.journey?.key===LeafJobChapters.paths[p.job][0]&&m.journey.hunt).storyId);
  await read(field=>{
   p.level=p.job==='warrior'?18:15;p.hp=maxHP();p.mp=maxMP();
   if(p.job==='warrior'){
    p.story.journal.windhaven.patrol={stage:9,count:0,paid:{}};
    p.story.journal.harvest={i:3,kills:1,items:0,accepted:true,sites:[],paid:[]};
   }
   p.story.life={guild:{introduced:true,tools:{mine:1,gather:1,explore:1},jobs:{mine:{paid:true},gather:{paid:true},explore:{paid:true}},wear:{}}};
   p.story.place=field;loadMap(Story.ids[field]);
   if(!save())throw Error('fixture save');
  },field);await idle();
  await page.reload();await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await idle();await page.locator('#titleStart').waitFor({state:'hidden'});
  await read(field=>{if(MAPS[p.map].storyId!==field)loadMap(Story.ids[field]);leafSound.setMusic(false);leafSound.start()},field);await idle();
  for(const [n,kind,dir] of entries){
   const role=kind===4?'explore':kind===1||kind===2?'mine':'gather';
   const here=await read(({kind,dir,role,n})=>{
    const m=MAPS[p.map],node=kind===4?LeafGuild.monument(m):LeafRoads.gatherNodes(m).find(n=>n.kind===kind);
    if(!node||!LeafRoads.fieldEligible(m))throw Error('Missing or ineligible '+kind+' on '+m.storyId+' at level '+p.level);
    for(const x of mobs){x.alive=false;x.respawn=999;x.death=99;x.x=44}
    Object.assign(p,{x:node.x-52*dir,y:GROUND,vx:0,vy:0,dir});immune=50;cam=cameraForPlayer();hud();
    return {map:m.storyId,area:m.name,dir,job:p.job,kind,n,x:p.x,target:node.x,left:LeafGuild.condition(role).left};
   },{kind,dir,role,n});
   await wait(1100);await read(()=>{for(const m of mobs){m.alive=false;m.death=99;m.respawn=999;m.x=44}});const rec=await read(install);
   assert.equal(rec.audio,'running');await wait(330);
   await page.keyboard.press('Space',{delay:50});await page.waitForFunction(r=>LeafGuild.motion()?.kind===r,role);
   await page.waitForFunction(()=>!LeafGuild.motion());await wait(610);
   const {frames,data}=await read(()=>window.doneRecording());
   const after=await read(r=>LeafGuild.condition(r).left,role);
   assert.equal(after,here.left-1);assert.deepEqual(errors,[]);
   console.log('CAPTURE',JSON.stringify({...here,rec,frames,after,bytes:data.length}));
   fs.writeFileSync(path.join(root,'work'+n+'.webm'),Buffer.from(data,'base64'));
  }
 }finally{await page.close()}
}
(async()=>{
 const game=await require('./serve-game.cjs')();
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
  for(const run of [['warrior','windmillHill',[[1,1,1],[5,4,-1]]],['mage','st_shore',[[2,2,-1]]],['archer','pw_fern',[[3,0,1]]],['fighter','es_hill',[[4,3,-1]]]]){
   if(!process.argv[2]||process.argv.includes(run[0]))await shoot(b,game.url,...run);
  }
 }finally{await b.close();game.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
