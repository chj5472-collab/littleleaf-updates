'use strict';
// Prepare a completed hunt in a disposable slot. Walk every route and
// confirm that the third clue and the carried item both survive reload.
const path=require("node:path"),out=process.env.OUTPUT||"turns";
require("node:fs").mkdirSync(out,{recursive:true});
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const file=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
// LAST_FIELDS=1 covers the next hunt in all three final districts.
const last=process.env.LAST_FIELDS==='1';
function prep({job,weapon,id,c,active,step}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='새잎';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=10+5*c+(step-1)/2;p.secondJob=null;
 const j=p.story.journal;
 j.pilgrimage={};j.windhaven.arrivedJob=job;
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon,armor:false};
 for(const [i,k] of JOBS[job].skills.entries())p.jobSkills[k]=k===id?1:0;
 initJobState();initializeStats();
 p.stats[mainStat()]=(p.stats[mainStat()]||0)+Math.floor(availableStats()*.75);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.hp=maxHP();p.mp=maxMP();p.potions=65;
 const keys=LeafJobChapters.paths[job];
 for(const key of keys.slice(0,c))j.pilgrimage[key]={step:13,count:0,seen:[]};
 const key=keys[c];
 j.pilgrimage[key]={step,count:0,seen:[]};
 j.witnesses={['vow:'+key+':'+(step-1)]:{pick:Number(active),hits:step===9?3:2}};
 const q=LeafJobChapters.active().current();
 if(q.id!=='vow:'+key+':'+step||q.kind!=='kill')throw Error('Fixture '+q.id);
 j.pilgrimage[key].count=q.total;p.xp=0;
 p.map=Story.ids[LeafJobChapters.active().current().map];p.story.place=MAPS[p.map].storyId;
 p.coins=700;p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,mixed_potion:65},visited:{windhaven:true},until:{}};
 loadMap(p.map);StoryLedger.session(p,0);save();
 return {key,expected:Math.round(xpToNextLevel(q.level)*.2),level:p.level,basic:bindings.basic};
}

const skills={
 mage:['staff','magicBolt','fireball','lightningChain','meteor'],
 archer:['shortbow','twinShot','piercingShot','fanShot','arrowRain'],
 fighter:['handWrap','fistChain','galeKick','flashStep','skybreaker']
};
async function field(browser,job,c,active,walk){
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(14500);
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n),k=page.keyboard;
 const tap=async(code='Space',n=155)=>{await k.press(code,{delay:32});await wait(n)};
 const until=(fn,arg,timeout=11000)=>page.waitForFunction(fn,arg,{timeout});
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await until(()=>started&&!menuOpen&&!Story.paused&&!window.leafLoading&&!StoryEvents.active());
  await page.locator('#titleScreen').waitFor({state:'hidden'});await wait(300);
 };
 const state=()=>read(()=>{
  const key=MAPS[p.map].journey?.key,b=p.story.journal.pilgrimage[key],f=LeafTrek.field();
  return {key,x:p.x,y:p.y,dir:p.dir,v:p.vy,hp:p.hp,mp:p.mp,action:action?.kind,scene:StoryEvents.active(),dialog:StoryDialogue.active(),
   name:MAPS[p.map].name,choice:!!document.querySelector('.ls-crossroads'),xp:p.xp,level:p.level,step:b?.step,count:b?.count,skill:b?.trailSkill,f};
 });
 const play=async accept=>{
  for(let n=0;n<55;n++){
   const s=await state();
   if(s.choice){
    if(!accept)throw Error('Unexpected assistance prompt');
    await wait(420);await tap();await until(()=>!document.querySelector('.ls-crossroads'));
   }else if(s.dialog)await tap('Space',148);
   else if(s.scene||s.action||s.f?.phase==='reply'||s.v)await wait(130);
   else return;
  }
  throw Error('Dialogue did not finish');
 };
 const at=async(x,y,dir=1)=>{
  await read(({x,y,dir})=>{
   TerrainTraversal.detach();Object.assign(p,{x,y,dir,vy:0,vx:0,onGround:true});cam=cameraForPlayer();
  },{x,y,dir});await wait(120);
 };
 const go=async x=>{
  for(let i=0;i<4;i++){
   const d=Math.sign(x-(await state()).x);
   if(Math.abs(x-(await state()).x)<12)break;
   const dir=d===1?'ArrowRight':'ArrowLeft';
   await k.down(dir);
   try{await until(a=>(p.x-a.x)*a.d>=-6,{d,x},28000)}
   finally{await k.up(dir)}
   await wait(120);
  }
  assert(Math.abs((await state()).x-x)<28);
 };
 const approach=async f=>{
  const side=f.action==='cross'?1:f.action==='back'?-1:f.action==='strike'?(f.climb&&f.climb.x>f.x?-1:1):0;
  const x=f.x-side*(f.action==='strike'?68:64);
  if(!walk){await at(x,f.y,side||1);return}
  for(let n=0;n<7&&(await state()).y<574;n++){
   await tap('ArrowDown',280);await until(()=>!p.vy);
  }
  if(f.climb){
   await go(f.climb.x);await k.down('ArrowUp');
   try{await until(y=>Math.abs(p.y-y)<1&&!p.vy,f.y,7500)}
   finally{await k.up('ArrowUp')}
   await wait(150);
  }
  await go(x);
  if(side&&(await state()).dir!==side)await tap(side>0?'ArrowRight':'ArrowLeft',80);
  assert(Math.abs((await state()).y-f.y)<3);
 };
 const label=(last?job:c===2?'cinderpit':'openhand')+'-'+Number(active)+'-';
 const img=n=>page.screenshot({path:path.join(out,label+n+'.jpg'),quality:68});
 const id=skills[job][c+1],weapon=skills[job][0],begin=Date.now();
 try{
  await page.goto(file,{waitUntil:'domcontentloaded'});await wait(340);
  const step=last?9:7;
  const input=await read(prep,{job,c,id,weapon,active,step});await until(()=>started&&!window.leafLoading);await reload();
  await until(()=>LeafTrek.field()&&!mobs.some(m=>m.road&&m.alive));
  const start=await state();assert.equal(start.key,input.key);assert.equal(start.xp,0);assert.equal(start.f.pick,Number(active));
  await tap();await play(true);
  const moments=[];
  for(let i=0;i<3;i++){
   const f=(await state()).f;
   assert.equal(f.phase,'action');assert.equal(f.step,i);
   await approach(f);
   await wait(190);await img(i);
   if(last&&job==='archer'&&active&&i===0){
    const card=await page.evaluate(()=>{
     const el=document.getElementById('leaf-guide');
     return {hidden:el.hidden,top:el.style.top,label:el.querySelector('strong').textContent,key:el.querySelector('kbd').textContent,y:p.y};
    });
    assert(card.y<315);assert(!card.hidden);assert.equal(card.top,'64%');
    assert.equal(card.label,'빛날 때 기본 공격');assert.equal(card.key,'X');
    console.log('CARD_PASS',JSON.stringify(card));
   }
   const before=Date.now();
   if(f.action==='strike'){
    for(let j=0;j<4;j++){
     if(f.pulse)await until(()=>LeafTrek.field()?.open&&!action&&cool<=0);
     await tap(input.basic,720);
     const r=await state();if(r.f?.phase!=='action'||r.f?.step!==i)break;
     await wait(350);
    }
   }else if(['back','cross'].includes(f.action)){
    // The guide starts speaking at the line and stops further movement.
    const dir=f.action==='back'?'ArrowLeft':'ArrowRight';
    await k.down(dir);
    try{await until(()=>LeafTrek.field()?.phase==='reply'||StoryDialogue.active(),undefined,4200)}
    finally{await k.up(dir)}
   }
   else if(f.action==='jump'||f.action==='down')await tap(f.action==='jump'?'ArrowUp':'ArrowDown',420);
   else await tap();
   await play(false);
   const after=await state();assert.equal(after.f.step,i+1,f.object+' '+f.action);
   moments.push([f.object,f.action,Date.now()-before]);
   if(f.action==='lift'){
    assert(after.f.carry);await reload();
    const loaded=await state();assert.equal(loaded.f.pick,Number(active));
    assert.equal(loaded.f.carry,after.f.carry);assert.equal(loaded.f.step,i+1);assert.equal(loaded.xp,0);
   }
  }
  assert.equal((await state()).f.phase,'finish');
  if(last&&!active){
   // Fail just the final hand-in in an isolated slot. Keep the solved route.
   await read(step=>{
    const put=Storage.prototype.setItem,id=characterSlotKey(activeCharacterSlot),town=MAPS[p.map].journey.key;
    let refused=0;
    Storage.prototype.setItem=function(k,v){
     if(k===id&&JSON.parse(v).p.story.journal.pilgrimage[town]?.step===step+1){
      refused++;throw new DOMException('test quota','QuotaExceededError');
     }
     return put.apply(this,arguments);
    };
    window.restoreStore=()=>{Storage.prototype.setItem=put;return refused};
   },step);
   await tap();await play(false);await wait(200);
   assert((await read(()=>restoreStore()))>0);
   const failed=await state();assert.equal(failed.step,step);assert.equal(failed.xp,0);assert.equal(failed.f.phase,'finish');
   await reload();const resumed=await state();assert.equal(resumed.f.phase,'finish');assert.equal(resumed.xp,0);
   console.log('RETRY_PASS',job,resumed.f.title);
  }
  await tap();await play(false);const done=await state();
  assert.equal(done.step,step+1);assert.equal(done.xp,input.expected);assert.equal(done.level,input.level);
  await reload();const saved=await state();
  assert.equal(saved.step,step+1);assert.equal(saved.xp,input.expected);assert.deepEqual(errors,[]);
  console.log('TURN_PASS',JSON.stringify({job,c,active,walk,id,level:input.level,name:start.name,title:start.f.title,key:start.key,moments,ms:Date.now()-begin}));
  }catch(e){await img('failure').catch(()=>{});console.error('BLOCK',job,c,active,errors,JSON.stringify(await state().catch(String)).slice(0,740));throw e}
 finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const cases=last?(process.env.MODES||'0,1').split(',').flatMap(n=>(process.env.ROUTES||'mage,archer,fighter').split(',').map(j=>[j,3,!!Number(n),true])):[2,3].flatMap(c=>[0,1].map(n=>['fighter',c,!!n,true]));
  for(let i=0;i<cases.length;i+=2){
   const results=await Promise.allSettled(cases.slice(i,i+2).map(a=>field(browser,...a)));
   for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
