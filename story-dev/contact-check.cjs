'use strict';
// GAME=/path/to/patched/dist CHROME=/path/to/chromium node second-play.cjs mage dock
// Each run uses a temporary browser profile. Only setup creates a checkpoint.
// Levels 15, 20, 25 and promote are independent saves. KILLS sets a combat sample.
const path=require('node:path'),{pathToFileURL}=require('node:url'),os=require('node:os');
const {chromium}=require('playwright');
const promotions={
 warrior:{DarkKnight:'darkKnight',BladeDancer:'bladeDancer',Paladin:'paladin'},
 mage:{Druid:'druid',Elemental:'elementalMaster',Scholar:'scholar',Yokai:'yokai'},
 fighter:{Qi:'qigong',Wildcard:'wildcard',Breaker:'breaker'},
 archer:{Mechanic:'mechanic',ShadowArcher:'shadowArcher',HeavyArcher:'heavyArcher'}
};
async function checkpoint(job,segment,card){
if(!['mage','archer','fighter','warrior'].includes(job)||!['dock','10','15','20','25','promote'].includes(segment))throw Error('Invalid checkpoint');

const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files']});
try{
 const t=await b.newPage({viewport:{width:1280,height:720}}),wait=x=>t.waitForTimeout(x),key=x=>t.keyboard.press(x),click=x=>t.click(x,{timeout:4000});
 const errors=[];t.on('pageerror',err=>{if(!errors.length)console.log(err.stack.slice(0,350));errors.push(err.message)});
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
    else p.story.journal.harvest.i=p.level===15?3:24;
    id=p.level===10?'caldeonAcademy':p.level===15?'boriyeoul':'ashgate';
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
 await t.waitForFunction(()=>started&&!window.leafLoading);
 t.on('console',m=>{if(m.text().startsWith('CAST'))console.log(m.text())});const results=await t.evaluate(async()=>{
  const out=[];const check=leafMuzzleTarget;
  leafMuzzleTarget=(shot,x)=>{const hit=check(shot,x);if(shot.kind==='lightning'&&shot.trail.length<3)console.log('CAST detect',x,shot.x,shot.y,shot.trail.length,shot.dir,!!shot.target,!!hit,mobs[0].x,mobs[0].y);return hit};
  for(const dir of [-1,1])for(const offset of [0,14,95]){
   p.x=710;p.y=GROUND;p.dir=dir;
   const m=Object.assign(spawn(p.x+dir*offset,GROUND),{alive:true,hp:10000,maxHP:10000,stun:10,home:p.x+dir*offset});
   mobs=[m];launchMagicBolt(dir,120);const b=projectiles.at(-1);console.log('CAST',dir,offset,b.x,b.y,b.forwardOrigin,!!b.target,b.trail.length,m.y,p.y,p.x,!!m.alive,b.dir,b.kind);await new Promise(r=>setTimeout(r,1100));
   out.push([dir,offset,m.hp,m.x,m.y,p.x,p.y,b.x,b.y,b.trail.length,b.life]);
  }
  return out;
 });
 console.log('CONTACT',JSON.stringify(results));
 if(results.some(row=>row[2]>=10000)||errors.length)throw Error('spell misses '+errors);
 }finally{await b.close()}
}
checkpoint('mage','15').catch(e=>{console.error(e);process.exitCode=1});