'use strict';
// Walk the first expedition rescue on a fresh level-34 save. Once loaded,
// browser observation is read only and all interactions are real key events.
const {prep}=require('./journal-play.cjs'),{chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const game=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const plans={warrior:['darkKnight','greatsword','crescentSlash'],mage:['druid','staff','lightningChain'],archer:['heavyArcher','longbow','fanShot'],fighter:['qigong','handWrap','qiWave']};
const output=path.resolve(process.env.PATROL_OUT||'crossing');
fs.mkdirSync(output,{recursive:true});
function prepare(id){
 p.story.journal.finale.books[0].step=1;
 loadMap(Story.ids.finale_0_1);
 const code=bindings[keyboardControl(id)]||'KeyJ';
 placeOnKeyboard(keyboardControl(id),code);
 save();
 return {id,code,rank:p.jobSkills[id],second:p.secondJob,level:p.level};
}
function inspect(){
 const map=MAPS[p.map],arc=p.story.journal.finale,b=arc.books[0],r=LeafFieldRescue.marker(map);
 return {time:time,x:p.x,y:p.y,vy:p.vy,dir:p.dir,hp:p.hp,mp:p.mp,kills:p.kills||0,pots:p.potions,xp:p.xp,points:b.first,
  area:map.storyId,post:b.rescue?.[1],target:r&&{x:r.x,y:r.y,label:r.name,type:r.kind},
  scene:StoryEvents.active(),talk:StoryDialogue.active(),busy:!!action,key:action?.kind,active:menuOpen,loading:window.leafLoading};
}
async function walk(browser,job){
 const [second,weapon,id]=plans[job],events=[],errors=[],shots=[];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 const k=page.keyboard,read=()=>page.evaluate(inspect),wait=ms=>page.waitForTimeout(ms);
 const log=async label=>{
  const s=await read();events.push({label,...s});
  console.log(job,label,Math.round(s.time),Math.round(s.x),Math.round(s.y),Math.round(s.hp),s.pots,s.points,s.post?.step,s.target?.label);
  return s;
 };
 const snap=async key=>{await page.screenshot({path:path.join(output,job+'-'+key+'.jpg'),quality:80});shots.push(key)};
 const tap=(key,delay=55)=>k.press(key,{delay});
 const load=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!document.getElementById('titleStart').getClientRects().length);
 const reopen=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await wait(560);
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load()
 };
 const rest=async()=>{await page.waitForFunction(()=>p.vy===0&&!action&&!Story.paused&&cool<=0);await wait(50)};
 const cfgId={job,second,weapon,c:0,skills:[id],level:34,field:1};
 let cfg,keys;
 const drink=async()=>{
  const s=await read();assert(s.hp>0,job+' fell');
  if((s.hp<keys.hp*.68||s.mp<28)&&s.pots>0){await tap(keys.potion);await wait(50)}
 };
 const go=async(x,tolerance=16)=>{
  for(let n=0;n<10;n++){
   const s=await read(),d=Math.sign(x-s.x);
   if(Math.abs(s.x-x)<tolerance)return;
   const dir=d===1?keys.right:keys.left;
   await k.down(dir);
   try{
    const deadline=Date.now()+27000;
    for(;;){
     const v=await read();
     if((v.x-x)*d>=-6)break;
     if(Date.now()>deadline)throw Error('walk timed out '+x);
     if(v.hp<keys.hp*.6)await drink();
     await wait(23);
    }
   }finally{await k.up(dir)}
   await wait(70)
  }
  assert(Math.abs((await read()).x-x)<tolerance,'walk '+x)
 };
 const meet=async()=>{
  await tap(keys.talk);await wait(340);
  for(let n=0;n<42;n++){
   const s=await read();
   if(!s.scene&&!s.talk&&(s.post||n>2))return;
   if(s.talk)await tap(keys.talk);
   await wait(182);
  }
  throw Error('resident dialog');
 };
 const jump=async()=>{
  await rest();const y=(await read()).y;
  await tap(keys.jump,100);await page.waitForFunction(y=>p.y<y-50,y,{timeout:3500});await rest();
  return (await read()).y
 };
 async function ascend(goal){
  for(let n=0;n<7;n++){
   await rest();const s=await read();
   if(Math.abs(s.y-goal.y)<3&&Math.abs(s.x-goal.x)<64)return;
   if(s.y<goal.y-5){await tap(keys.down,160);await wait(650);continue}
   if(s.y===574&&goal.y<574&&Math.abs(goal.x-keys.ladder.x)<230){
    await go(keys.ladder.x);await k.down(keys.jump);
    try{await page.waitForFunction(y=>Math.abs(p.y-y)<.01&&!p.vy,keys.ladder.top,{timeout:5500})}finally{await k.up(keys.jump)}
    await log('climb');await wait(130);continue
   }
   await go(goal.x,25);await rest();const at=await read();
   if(at.y>goal.y+5){
    const lower=keys.platforms.find(b=>b.y===at.y-111&&goal.x>b.x+20&&goal.x<b.x+b.w-20);
    if(!lower){
     const first=keys.platforms.find(b=>b.y===at.y-111&&b.x<goal.x&&b.x+b.w>goal.x-215);
     if(first){await go(first.x+first.w-44);await jump();continue}
    }
    await jump();await log('jump');
   }
  }
  throw Error('climb to '+JSON.stringify(goal))
 }
 try{
  await page.goto(game,{waitUntil:'domcontentloaded'});await wait(450);
  await page.evaluate(prep,cfgId);cfg=await page.evaluate(prepare,id);
  await reopen();
  keys=await page.evaluate(()=>({left:bindings.left,right:bindings.right,jump:bindings.jump,down:bindings.dropThrough,talk:bindings.talk,potion:bindings.potion,hp:maxHP(),width:WORLD,ladder:MAPS[p.map].traversal.climbs[0],platforms:platforms.map(b=>({x:b.x,y:b.y,w:b.w}))}));
  console.log(job,'keys',JSON.stringify({cfg,keys}));
  let s=await log('slot');assert.equal(s.area,'finale_0_1');assert.equal(s.target.type,'questNpc');
  await go(338);await meet();s=await log('accepted');assert.equal(s.post.step,0);
  for(let i=0;i<4;i++){
   await drink();s=await read();const goal=s.target;
   const fight=goal.label.includes('★');
   await ascend({...goal,x:goal.x-(fight?94:0)});
   await log('reach'+i);await drink();
   if(fight){
    if((await read()).dir<0)await tap(keys.right,66);
    for(let n=0;n<4;n++){
     await page.waitForFunction(id=>!action&&cool<=0&&!(jobCooldowns[id]>0),id);await drink();
     await tap(cfg.code,97);
     for(let a=0;a<22;a++){await wait(95);if((await read()).post.ready)break}
     s=await log('attack'+i);if(s.post.ready)break;
     await go(goal.x-154);await tap(keys.right,66);
    }
    assert(s.post.ready,'no opening');
    if(i===0)assert(s.post.breakthrough);
   }
   await rest();await go(goal.x,32);await wait(100);await snap('post'+i);
   await tap(keys.talk);await wait(272);s=await log('passed'+i);
   assert.equal(s.post.step,i+1);
  }
  await drink();s=await read();assert.equal(s.target.type,'questNpc');
  // The resident is below the last shelf. Walk off its end before talking.
  await go(s.target.x+100);await rest();await go(s.target.x-16);await rest();
  assert.equal((await log('right-edge')).y,s.target.y);
  const before=await read();await meet();s=await log('report');assert.equal(s.post.points,20);assert.equal(s.points-before.points,20);
  await go(keys.width-150);await rest();await tap(keys.down);await wait(650);
  await page.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_2');await load();
  await log('forward');await snap('forward');
  await go(150);await rest();await tap(keys.down);await wait(650);
  await page.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');await load();
  const back=await log('back');assert.equal(back.target,undefined);
  await reopen();const end=await log('rejoined');assert.equal(end.post.points,20);assert.equal(end.points,s.points);assert.equal(end.target,undefined);
  assert.deepEqual(errors,[]);console.log('CROSSING PASS',job,Math.round(s.time-events[0].time),s.points,s.kills,s.pots);
 }catch(e){console.error('FAIL',job,e.stack.slice(0,600),errors,JSON.stringify(await read().catch(()=>null)));await snap('stop').catch(()=>{});process.exitCode=1}
 finally{await page.close();fs.writeFileSync(path.join(output,job+'.json'),JSON.stringify({cfg,events,errors,shots},null,1))}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required']});
 try{for(const job of process.argv.slice(2))await walk(b,job)}finally{await b.close()}
})();
