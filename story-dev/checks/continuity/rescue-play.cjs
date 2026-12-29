'use strict';
// Set up saves and approach coordinates only. Walk to the resident, accept with
// Space, then use bound skills on naturally spawned enemies. No damage calls,
// altered HP, quest completion flags or injected dialog transitions.
const {prep}=require('./journal-play.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=require('node:url').pathToFileURL(path.join(path.resolve(process.env.GAME),'index.html')).href;
const dir=path.resolve(process.env.PATROL_OUT||'patrol-qa');
fs.mkdirSync(dir,{recursive:true});
const routes={
 darkKnight:['warrior','greatsword','crossfire',0,1],
 paladin:['warrior','swordShield','holySword',0,3],
 bladeDancer:['warrior','dualBlades','bladeFlurry',1,1],
 elementalMaster:['mage','distanceStaff','emberBloom',1,3],
 druid:['mage','staff','druidLinkBeam',2,1],
 scholar:['mage','broom','constellation',2,3],
 yokai:['mage','orb','foxSummon',3,1],
 shadowArcher:['archer','shortbow','spiralVolley',3,3],
 heavyArcher:['archer','longbow','fiveVolley',4,1],
 mechanic:['archer','crossbow','laserArm',4,3],
 qigong:['fighter','handWrap','qiWave',5,1],
 wildcard:['fighter','leatherFist','cardSnap',5,3],
 breaker:['fighter','ironFist','deadBolt',0,1],
 warrior:['warrior','greatsword','crescentSlash',4,3,'darkKnight'],
 mage:['mage','staff','lightningChain',5,1,'druid'],
 archer:['archer','longbow','fanShot',5,3,'heavyArcher']
};
for(let i=0;i<6;i++)for(const stage of [1,3]){
 const mage=(i+(stage===1?0:1))%2===0;
 routes['field'+i+stage]=mage?['mage','staff','lightningChain',i,stage,'druid']:['archer','longbow','fanShot',i,stage,'heavyArcher'];
}
function configure({c,stage,id}){
 const field='finale_'+c+'_'+stage;
 const book=p.story.journal.finale.books[c];book.step=stage;
 loadMap(Story.ids[field]);p.x=234;p.y=GROUND;p.dir=1;
 for(const [cmd,key] of [[keyboardControl(id),'KeyJ'],['talk','Space'],['basic','KeyX'],['potion','Digit1']])placeOnKeyboard(cmd,key);
 save();
 return {id,skill:JOB_SKILLS[id].name,rank:p.jobSkills[id],key:keyboardControl(id),second:p.secondJob,level:p.level,stage,c,field};
}
function state(){
 const map=MAPS[p.map],arc=p.story.journal.finale,b=arc.books[arc.chapter],i=map.finale?.stage;
 const h=LeafFieldRescue.hint(map),m=LeafFieldRescue.marker(map);
 return {x:p.x,y:p.y,dir:p.dir,area:map.storyId,hp:p.hp,mp:p.mp,step:b.step,post:b.rescue?.[i],goal:m&&[Math.round(m.x),m.y,m.name,m.kind],text:h?.long,
  ready:!action&&cool<=0,dialog:StoryDialogue.active(),scene:StoryEvents.active(),time,stunned:mobs.filter(m=>m.stun>0&&m.alive).length,
  points:i===1?b.first:b.last,xp:p.xp,kills:p.kills||0,second:p.secondJob,ability:action?.kind};
}
function approach({attack,dist}){
 const g=LeafFieldRescue.marker(MAPS[p.map]);
 if(!attack){
  Object.assign(p,{x:g.x,y:g.y,vx:0,vy:0,onGround:true,dir:1});cam=cameraForPlayer();return;
 }
 const target=mobs.filter(m=>m.alive&&m.base===g.y).sort((a,b)=>Math.abs(a.home-g.x)-Math.abs(b.home-g.x))[0];
 if(!g||!target)throw Error('Missing target');
 const platform=platforms.find(b=>b.y===g.y&&b.x<=target.home&&target.home<=b.x+b.w);
 const d=platform&&target.x-platform.x<dist+24?-1:1;
 Object.assign(p,{x:attack?target.x-d*dist:g.x,y:g.y,vx:0,vy:0,onGround:true,dir:d});
 cam=cameraForPlayer();
 return {home:target.home,hp:target.hp,x:target.x,y:target.y,aim:p.x,dir:d,goal:g.x};
}
async function run(browser,key){
 const [job,weapon,id,c,stage,alias]=routes[key],second=alias||key,errors=[];
 const t=await browser.newPage({viewport:{width:1280,height:720}});t.setDefaultTimeout(18000);
 const wait=ms=>t.waitForTimeout(ms),press=(key,delay=53)=>t.keyboard.press(key,{delay}),read=()=>t.evaluate(state);
 const shot=label=>t.screenshot({path:path.join(dir,key+'-'+label+'.jpg'),quality:78});
 t.on('pageerror',e=>errors.push(e.message));
 const reload=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});await wait(470);await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
  await t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!document.getElementById('titleStart').getClientRects().length);
 };
 const step=async()=>{
  const s=await read();if(s.hp<200){await press('Digit1');await wait(100)}
  await t.evaluate(approach,{attack:false});await wait(65);await press('Space');await wait(230);
  assert.equal((await read()).post.step,s.post.step+1,'confirm post');
 };
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await wait(440);
  await t.evaluate(prep,{job,second,weapon,level:34+c*5,c,skills:[id],field:stage});
  const cfg=await t.evaluate(configure,{c,stage,id});assert(cfg.rank>0);
  await reload();
  const start=await read();assert.equal(start.second,second);assert.equal(start.area,cfg.field);assert.equal(start.post,undefined);
  if(start.x<306){await t.keyboard.down('ArrowRight');await t.waitForFunction(()=>p.x>319);await t.keyboard.up('ArrowRight')}
  await press('Space');await wait(320);
  for(let k=0;k<32;k++){
   const s=await read();if(s.post&&!s.dialog&&!s.scene)break;
   if(s.dialog)await press('Space');await wait(180)
  }
  let current=await read();assert.equal(current.post?.step,0,'accept '+JSON.stringify(current));
  while(!current.goal[2].includes('★')){
   await step();current=await read();assert(current.post.step<=3);
  }
  console.log('BEFORE',key,current.goal,current.text);
  const attempts=[];
  let result;
  for(let attempt=0;attempt<4;attempt++){
   await t.waitForFunction(id=>!action&&cool<=0&&!(jobCooldowns[id]>0),id,{timeout:27000});
   const near=['paladin','darkKnight','bladeDancer','breaker','qigong'].includes(key);
   const dist=(near?[65,45,84,33]:[145,94,175,62])[attempt];
   const target=await t.evaluate(approach,{attack:true,dist});
   const before=await read();if(attempt===0&&process.env.PRE_SHOT)await shot('before');
   if(key==='wildcard'){await press('KeyX',82);await wait(910)}
   await press('KeyJ',key==='scholar'?710:90);
   for(let n=0;n<20;n++){await wait(108);result=await read();if(result.post?.ready||result.post?.step!==before.post.step||result.hp<=0)break}
   attempts.push({target,hp:result.hp,mp:result.mp,post:result.post,stunned:result.stunned,kills:result.kills});
   console.log('HIT',key,JSON.stringify(attempts.at(-1)));
   if(result.post?.ready)break;
  }
  await shot('hit');assert(result.post.ready&&result.post.breakthrough,'no technique breakthrough');
  await reload();const restored=await read();
  assert.deepEqual(restored.post,result.post);
  await step();const next=await read();assert(next.post.breakthrough&&!next.post.ready);
  let receipt;
  if(process.env.FULL==='1'){
   for(let i=0;i<6;i++){
    const here=await read();
    if(here.goal?.[3]==='questNpc')break;
    if(!here.post.ready&&here.goal[2].includes('★')){
     for(let j=0;j<4;j++){
      await t.waitForFunction(id=>!action&&cool<=0&&!(jobCooldowns[id]>0),id,{timeout:28000});
      await t.evaluate(approach,{attack:true,dist:[108,82,60,158][j]});
      await press('KeyJ',115);
      for(let n=0;n<16;n++){await wait(120);if((await read()).post.ready)break}
      if((await read()).post.ready)break;
     }
     assert((await read()).post.ready,'open further spot '+i)
    }
    await step();
   }
   const before=await read();assert.equal(before.goal[3],'questNpc');
   await t.evaluate(approach,{attack:false});await wait(170);await press('Space');await wait(380);
   let heard=false;const expected=await t.evaluate(({c,stage})=>LeafRescueVoices.line(c,stage),{c,stage});
   for(let i=0;i<30;i++){
    const x=await read();if(!x.scene&&!x.dialog&&x.post.points>0)break;
    if(x.dialog){
     if(!heard&&await t.evaluate(s=>document.body.textContent.includes(s),expected)){
      heard=true;await shot('report');
     }
     await press('Space');
    }
    await wait(205)
   }
   const settled=await read();
   assert.equal(settled.post.points,stage===1?20:30);
   assert.equal(settled.points-before.points,settled.post.points);
   assert(heard,'extra line missing');
   await reload();const again=await read();assert.deepEqual(again.post,settled.post);assert.equal(again.goal,undefined);assert.equal(again.points,settled.points);
   receipt={before:before.points,after:again.points,points:again.post.points,heard,expected};
   console.log('REPORT',key,JSON.stringify(receipt))
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(dir,key+'.json'),JSON.stringify({cfg,attempts,hint:current.text,restored:restored.post,next:next.post,receipt,errors},null,1));
  console.log('PASS',key,c,stage,id,attempts.length,result.stunned);
 }catch(e){console.error('FAIL',key,e.stack.slice(0,550),errors,JSON.stringify(await read().catch(()=>null))?.slice(0,480));await shot('stop').catch(()=>{});process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-accelerated-2d-canvas','--disable-gpu']});
 try{for(const k of process.argv.slice(2))await run(b,k)}finally{await b.close()}
})();
