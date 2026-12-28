'use strict';
// Scripted save setup for a focused cutscene test. No skips or teleports after entering the slot.
const path=require('node:path'),{pathToFileURL}=require('node:url'),os=require('node:os');
const {chromium}=require('playwright');const assert=require('node:assert/strict');
async function checkpoint(job,segment){
if(!['mage','archer','fighter','warrior'].includes(job)||!['dock','10','15','20','25','promote'].includes(segment))throw Error('Invalid checkpoint');

const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files']});
try{
 const t=await b.newPage({viewport:{width:1280,height:720}}),wait=x=>t.waitForTimeout(x),key=x=>t.keyboard.press(x),click=x=>t.click(x,{timeout:4000});
 const errors=[];t.on('response',r=>{if(r.status()>=400)console.warn('asset',r.status(),r.url().split('assets/').at(-1))});t.on('pageerror',err=>{if(!errors.length)console.log(err.stack.slice(0,350));errors.push(err.message)});
 await t.goto(pathToFileURL(path.resolve(process.env.GAME||'.','index.html')).href);await wait(900);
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
    else p.story.journal.harvest.i=10;p.potions=90;
    id='boriyeoul';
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

 const info=()=>t.evaluate(()=>({map:MAPS[p.map].storyId,level:p.level,x:Math.round(p.x),y:p.y,hp:p.hp,heal:p.potions,q:p.story.journal.harvest.i,award:p.story.journal.harvest.paid[10],paused:Story.paused,scene:StoryEvents.active(),reading:StoryDialogue.active(),shot:document.querySelector('#leaf-scene canvas')?.dataset.cut,guide:LeafHarvest.guidance(),loading:!!window.leafLoading}));
 const waitFor=async (pred,deadline=42000)=>{
  const start=Date.now();
  while(Date.now()-start<deadline){
   const s=await info();if(await pred(s))return s;await wait(120);
  }
  throw Error('Timeout '+JSON.stringify(await info()));
 };
 async function walk(x){
  const start=await info(),dir=start.x<x?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(dir);
  try{await waitFor(async s=>{
   if(!s.hp)throw Error('Fell '+JSON.stringify(s));
   if(s.hp<115&&s.heal)await key('Digit1');
   return dir==='ArrowLeft'?s.x<x+23:s.x>x-23
  },90000)}finally{await t.keyboard.up(dir)}
  await wait(230)
 }
 const seen=new Set;
 async function report(q){
  let start=await info();assert.equal(start.q,q);assert.ok(start.guide?.[2]);
  await walk(start.guide[2]);await key('Space');await wait(200);
  await waitFor(async s=>{
   if(s.shot&&!seen.has(s.shot)){seen.add(s.shot);console.log('cue',s.shot)}
   if(s.reading){await key('Space');await wait(260)}
   return s.q!==q&&!s.paused&&!s.scene;
  },270000);
  console.log('report',JSON.stringify(await info()));
 }
 console.log('loaded',JSON.stringify(await info()));
 await t.evaluate(()=>{
  const open=window.LeafFeastStage.open;
  window.LeafFeastStage.open=function(...args){
   const stage=open.apply(this,args),frame=stage.frame;
   stage.frame=function(...params){
    const result=frame.apply(this,params);
    const canvas=document.querySelector('#leaf-scene canvas');
    if(canvas?.isConnected&&canvas.width&&canvas.height)canvas.dataset.cut=params[0];
    return result;
   };
   return stage;
  };
 });
 await report(10);
 const award=(await info()).award;assert.ok(award>0);
 const ids=await t.evaluate(()=>LeafFeast.cuts.map(row=>row[0]));
 assert.deepEqual(ids.filter(id=>!seen.has(id)),[]);
 await report(11);
 for(const id of ['barleyWaves','sparrowField','windmillHill','goatRidge','brookwoodTrail','boarGlen','ashgate','ag_road']){
  const before=await info();assert.ok(before.guide?.[2]);
  await walk(before.guide[2]);await key('ArrowDown');
  await waitFor(s=>!s.loading&&s.map===id);await wait(950);console.log('portal',JSON.stringify(await info()));
 }
 assert.equal((await info()).award,award);assert.deepEqual(errors,[]);
 console.log('FESTIVAL PASSED',seen.size);
}finally{await b.close()}
}
checkpoint('warrior','20').catch(e=>{console.error(e);process.exitCode=1})

