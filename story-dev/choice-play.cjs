'use strict';
// Isolated field fixtures for interaction verification only.
const path=require('node:path'),{pathToFileURL}=require('node:url'),os=require('node:os');
const {chromium}=require('playwright');const assert=require('node:assert/strict');
async function checkpoint(job,segment){
if(!['mage','archer','fighter','warrior'].includes(job)||!['dock','10','15','20','25','promote'].includes(segment))throw Error('Invalid checkpoint');

const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files']});
try{
 const t=await b.newPage({viewport:{width:1280,height:720}}),wait=x=>t.waitForTimeout(x),key=x=>t.keyboard.press(x),click=x=>t.click(x,{timeout:4000});
 const errors=[];t.on('response',r=>{if(r.status()>=400)console.warn('asset',r.status(),r.url().split('assets/').at(-1))});t.on('pageerror',err=>{if(!errors.length)console.log(err.stack.slice(0,350));errors.push(err.message)});
 await t.goto(pathToFileURL(path.resolve(process.env.GAME||'.','index.html')).href);await wait(900);
 const tracks=await t.evaluate(async()=>{
   const audio=new AudioContext(),durations=[];
   try{
    const names=Array.from({length:7},(_,i)=>'memory-'+i).concat(Array.from({length:6},(_,i)=>'rest-'+i),'tomorrow');
    for(const id of names){
     const data=await fetch('assets/music/'+id+'.ogg').then(r=>r.arrayBuffer());
     const clip=await audio.decodeAudioData(data);
     if(clip.duration<50||!clip.getChannelData(0).some(v=>Math.abs(v)>.01))throw Error(id+' audio');
     durations.push([id,Math.round(clip.duration)]);
    }
    return durations;
   }finally{await audio.close()}
 });
 assert.equal(tracks.length,14);console.log('Decoded 14 tracks',JSON.stringify(tracks));
 // Only the start fixture writes state. The rest of this test uses read-only observations and physical inputs.
 await t.evaluate(({job,segment})=>{
  started=true;characterCreated=true;activeCharacterSlot=0;custom.name='여정확인';
  p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
  p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
  let id='landing_'+job;
  if(!['dock','10'].includes(segment)||job==='warrior'){
   setFirstJob(job);p.equipment.weapon=({mage:'staff',archer:'shortbow',fighter:'handWrap',warrior:'greatsword'})[job];
   const w=p.story.journal.windhaven;
   if(job==='warrior'){
    p.story.springs={active:{spring_caldeon:true},last:'spring_caldeon'};
    Object.assign(w,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
    p.story.journal.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};
    p.level=25;id='caldeonAcademy';
   }
   if(job==='warrior'&&['10','15','20'].includes(segment)){
    p.level=Number(segment);w.patrol.stage=p.level===10?0:9;
    if(p.level===10)delete p.story.journal.harvest;
    else p.story.journal.harvest.i=22;p.potions=90;p.level=60;p.secondJob='darkKnight';
    p.story.journal.finale={chapter:0,version:1,books:[{step:2,first:60,last:0,clues:[0,1],boss:0}]};
    id='finale_0_2';
   }else if(['15','20','25'].includes(segment)){
    p.level=Number(segment);p.story.journal.pilgrimage={};
    const order=LeafJobChapters.paths[job],i=job==='warrior'?0:(p.level-10)/5;
    for(const k of order.slice(0,i))p.story.journal.pilgrimage[k]={step:13,count:0,seen:[]};
    id=order[i];
   }
   if(segment==='promote'){
    p.level=30;p.story.journal.pilgrimage={};
    for(let k of LeafJobChapters.paths[job])p.story.journal.pilgrimage[k]={step:13,count:0,seen:[]};
    id=LeafJobChapters.paths[job].at(-1);
   }
  }
  delete p.story.journal.windhaven.debugReplay; p.map=Story.ids[id];p.story.place=id;initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);save();
 },{job,segment});await wait(650);await t.reload();await wait(900);
 await click('#titleStart');await wait(400);
 await t.waitForFunction(()=>!window.leafLoading);await click('.save-slot:not(.empty-slot)');await click('#enterSlot');await wait(1300);


 for(let i=0;i<6;i++){
  await t.evaluate(i=>{
    Story.god=true;
    const s=p.story.journal.finale;
    s.chapter=i;s.books[i]={step:2,first:60,last:0,clues:[0,1],boss:0};
    loadMap(Story.ids['finale_'+i+'_2']);
  },i);
  await t.waitForFunction(()=>!window.leafLoading&&!Story.paused);await wait(800);
  await t.evaluate(()=>{p.x=2430;p.y=GROUND;p.vy=0;cam=cameraForPlayer()});await wait(200);
  await key('Space');await wait(380);
  for(let n=0;n<40&&!await t.locator('.ls-crossroads').count();n++){
   if(await t.evaluate(()=>StoryDialogue.active()))await key('Space');
   await wait(230)
  }
  await t.waitForFunction(()=>document.querySelector('.ls-crossroads img')?.naturalWidth>300,null,{timeout:7000});
  await wait(480);
  const buttons=t.locator('.ls-crossroads button');
  assert.equal(await buttons.count(),2);
  if(i<3){if(i%2)await key('ArrowDown');await key('Space')}else await buttons.nth(i%2).click();
  await wait(400);
  let result=await t.evaluate(i=>[p.story.journal.finale.books[i].response,p.story.journal.finale.books[i].step,Story.paused],i);
  console.log('decision',i,result);assert.deepEqual(result,[i%2,3,false]);
 }
 // Separate endgame fixture. Play both the first report and the optional replay with ordinary controls.
 await t.evaluate(()=>{
  const s=p.story.journal.finale;
  for(const a of s.books){a.boss=1;a.step=6;a.posted=true}
  s.books[5].step=5;
  loadMap(Story.ids.finale_5_0);
 });
 await t.waitForFunction(()=>!window.leafLoading&&!Story.paused);
 for(const [n,x] of [650,265].entries()){
  await t.evaluate(x=>{p.x=x;p.y=GROUND;p.vy=0;cam=cameraForPlayer()},x);
  await wait(400);await key('Space');
  let art=false,roll=false,lines=0;
  for(let i=0;i<260;i++){
   const info=await t.evaluate(()=>[StoryDialogue.active(),Number(document.querySelector('.ls-still')?.style.opacity),Number(document.querySelector('#lastleaf-credits')?.style.opacity),Story.paused,p.story.journal.finale.ended]);
   if(info[0]){await key('Space');lines++}
   if(info[1]>.6)art=true;
   if(info[2]>.6)roll=true;
   if(!info[3]&&info[4]&&roll)break;
   await wait(210);
  }
  const result=await t.evaluate(()=>[p.story.journal.finale.ended,Story.paused,p.coins]);
  console.log('CREDITS',n,art,roll,lines,result);
  assert(art&&roll&&lines>=9&&result[0]&&!result[1]);
  if(!n)checkpoint.coins=result[2];else assert.equal(result[2],checkpoint.coins);
 }
 await click('.topnav button:has-text("몬스터 도감")');
 const input=t.locator('input[aria-label="몬스터 검색"]:visible');
 await input.fill('세계수의 심장');await wait(600);
 const detail=await t.locator('dialog[aria-label="몬스터 도감"] section').innerText();
 console.log('BESTIARY',detail.slice(0,240));
 assert(detail.includes('이안')&&detail.includes('35%'));
 await key('Escape');await wait(300);
 await t.reload();await wait(750);await click('#titleStart');await click('.save-slot:not(.empty-slot)');await click('#enterSlot');
 await t.waitForFunction(()=>started&&!window.leafLoading);
 assert.deepEqual(await t.evaluate(()=>[p.level,p.story.journal.finale.ended,p.coins]),[60,true,checkpoint.coins]);
 console.log('POSTGAME SAVE PASSED');
 assert.deepEqual(errors,[]);
 console.log('ALL SIX STORY DECISIONS PASSED');
}finally{await b.close()}
}
checkpoint('warrior','20').catch(e=>{console.error(e);process.exitCode=1})

