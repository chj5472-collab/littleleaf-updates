'use strict';
// Review each class's response in the first expedition and the final promise.
// The progress through the story and map position are set in a disposable slot.
// The displayed line and the nameplate are read from the interactive dialogue.
const {plans,prep}=require('./journal-play.cjs');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),path=require('node:path');
const out=process.env.PATROL_OUT||'.';
const actors={
 warrior:{darkKnight:['greatsword','대검 끝'],paladin:['swordShield','방패로'],bladeDancer:['dualBlades','두 칼끝']},
 mage:{druid:['staff','물풀'],elementalMaster:['distanceStaff','서리'],scholar:['broom','별자리'],yokai:['orb','여우']},
 archer:{shadowArcher:['shortbow','그림자를'],heavyArcher:['longbow','장궁'],mechanic:['crossbow','기계팔']},
 fighter:{qigong:['handWrap','기운을'],wildcard:['leatherFist','카드를'],breaker:['ironFist','철장갑']}
};
const endings={warrior:'수확제',mage:'아르카나 아이들',archer:'긴 피리',fighter:'다음 배'};
async function read(b,job,second,ending=false){
 const [weapon,topic]=actors[job][second],chapter=ending?5:0;
 const t=await b.newPage({viewport:{width:960,height:540}}),errors=[];
 const get=(fn,v)=>t.evaluate(fn,v),key=()=>t.keyboard.press('Space',{delay:36});
 const wait=n=>t.waitForTimeout(n);
 const idle=async()=>{await t.waitForFunction(()=>started&&!Story.paused&&!menuOpen&&!window.leafLoading&&!StoryEvents.active());await wait(175)};
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(18000);
 const label=(ending?'farewell-':'river-')+second;
 try{
  await t.goto(pathToFileURL(path.resolve(process.env.GAME,'index.html')).href,{waitUntil:'domcontentloaded'});
  await get(prep,{job,second,weapon,c:chapter,level:ending?60:30,skills:plans[job][2],field:0});await idle();
  await get(end=>{
   const f=p.story.journal.finale;
   if(end){
    f.ended=true;f.groves={};
    for(const [i,a] of f.books.entries())Object.assign(a,{boss:1,step:6,response:i%2,posted:true});
   }else f.books[0]={step:0,first:0,last:0,clues:[],boss:0};
   if(!save())throw Error('save');
  },ending);
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
  const where=await get(end=>{
   Object.assign(p,{x:end?265:593,y:GROUND,vx:0,vy:0,dir:1,onGround:true});cam=cameraForPlayer();hud();
   return [p.secondJob,MAPS[p.map].storyId];
  },ending);
  assert.deepEqual(where,[second,'finale_'+chapter+'_0']);await wait(200);await key();
  const expected=ending?endings[job]:topic;
  let seen=[],passed=false;
  for(let i=0;i<150;i++){
   await wait(180);
   const m=await get(()=>{
    const e=document.getElementById('ld-line'),n=document.getElementById('ld-name');
    if(!StoryDialogue.active()||!e?.getClientRects().length)return null;
    return {who:n.innerText,text:e.innerText,overflow:e.scrollWidth>e.clientWidth+2,
     full:document.querySelector('.ld-next span')?.textContent!=='바로 보기'};
   });
   if(!m)continue;
   if(m.full){
    seen.push(m.text);
    if(m.text.includes(expected)){
     assert.equal(m.who,'원정검수');assert(!m.overflow,m.text);
     await t.screenshot({path:path.join(out,label+'.jpg'),quality:87});
     console.log('DISPLAY',job,label,m.text);passed=true;break;
    }
   }
   await key();
  }
  assert(passed,JSON.stringify(seen));assert.deepEqual(errors,[]);
 }catch(e){console.error(label,errors);await t.screenshot({path:path.join(out,label+'-problem.jpg')});throw e}
 finally{await t.close()}
}
(async()=>{
 const job=process.argv[2],b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{
  for(const k of Object.keys(actors[job]))await read(b,job,k);
  await read(b,job,plans[job][0],true);console.log('PROMISE_PASS',job);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
