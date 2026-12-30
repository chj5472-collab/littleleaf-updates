'use strict';
// Input only. Use an isolated copy of a completed continuity slot. No mutation of gameplay state.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {LEAF_ROUTE:job,CHROME,GAME,LEAF_PROFILE,OUTPUT}=process.env;
const [,career]=require('./promotion.cjs')(job);
const [priorName,skill]=({mage:['나래','lightningChain'],archer:['이슬궁','fanShot'],warrior:['여울'],fighter:['해강']})[job];
const name=process.env.LEAF_NAME||priorName;
function state(skill){
 const j=p.story.journal.finale,b=mobs.find(m=>m.alive&&m.deep);
 return {job:p.job,slot:activeCharacterSlot,name:custom.name,career:p.secondJob,level:p.level,area:MAPS[p.map].storyId,x:p.x,y:p.y,dir:p.dir,
  ended:j.ended,books:j.books.map(b=>[b.step,b.posted,b.boss,b.response]),skill,rank:p.jobSkills[skill],key:controlOnKey('KeyJ'),
  target:skill?keyboardControl(skill):null,weapon:p.equipment?.weapon,hp:p.hp,mp:p.mp,god:!!Story.god,bossHP:b?.hp,bossX:b?.x,
  cd:jobCooldowns[skill]||0,active:action?.kind,paused:Story.paused};
}
async function main(){
 assert(LEAF_PROFILE&&GAME&&CHROME&&OUTPUT);
 fs.mkdirSync(OUTPUT,{recursive:true});
 const b=await chromium.launchPersistentContext(LEAF_PROFILE,{executablePath:CHROME,viewport:{width:1280,height:720},args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox','--allow-file-access-from-files']});
 try{
  const t=await b.newPage(),errors=[];
  t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(10000);
  const get=()=>t.evaluate(state,skill),press=k=>t.keyboard.press(k),wait=n=>t.waitForTimeout(n);
  const hold=async(k,n)=>{await t.keyboard.down(k);try{await wait(n)}finally{await t.keyboard.up(k)}};
  const snap=k=>t.screenshot({path:path.join(OUTPUT,job+'-'+k+'.png')});
  const until=(cb,a)=>t.waitForFunction(cb,a,{polling:20,timeout:18000});
  const log=(key,s)=>console.log('after',key,JSON.stringify(s));
  async function go(x){
   for(let i=0;i<45;i++){
    const a=await get(),d=x-a.x;
    if(Math.abs(d)<32)return;
    await hold(d>0?'ArrowRight':'ArrowLeft',Math.min(560,Math.max(65,Math.abs(d)*3.45)));
    await wait(75);
   }
   throw Error('Could not reach '+x);
  }
  async function routes(){
   await until(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
   await go(650);await press('Space');
   await t.waitForSelector('#leaf-expedition-routes[open]');
   const btn=what=>t.locator('#leaf-expedition-routes section button[aria-label$="'+what+'"]');
   const counts=await Promise.all(['거점 이동','심층 입구 이동','놓친 기억'].map(s=>btn(s).count()));
   assert.deepEqual(counts,[6,6,6]);return btn;
  }
  await t.goto(process.env.LEAF_TEST_URL||pathToFileURL(path.join(GAME,'index.html')).href);await t.click('#titleStart',{timeout:45000});
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await until(()=>started&&!window.leafLoading&&p.story?.journal?.finale?.ended);
  let a=await get();log('loaded',a);
  if(process.env.LEAF_TRAIN==='1'&&skill&&(!a.rank||a.key!==a.target)){
   const title=await t.evaluate(skill=>JOB_SKILLS[skill].name,skill);
   await press('KeyK');await wait(470);
   if(!await t.locator('#jobCards').isVisible())await t.click('#tabJob');
   await t.locator('#jobCards h3:visible').filter({hasText:title}).first().click();
   await wait(350);
   if(!a.rank){await t.click('.ls-learn:visible');await wait(450)}
   await t.locator('.ls-bind:visible').first().click();await wait(440);
   await t.click('#bindingRows [data-code="KeyJ"]');await wait(520);
   for(let i=0;i<3&&await t.evaluate(()=>!!menuOpen);i++){await press('Escape');await wait(360)}
   await until(()=>!Story.paused&&!menuOpen);
   a=await get();log('trained',a);
  }
  assert.deepEqual([a.slot,a.name,a.job,a.career,a.level,a.ended,a.god],[0,name,job,career,60,true,false]);
  assert.equal(a.books.filter(b=>b[0]===6&&b[1]&&b[2]===1).length,6);
  if(skill){assert.equal(a.rank,1);assert(a.key&&a.key===a.target)}
  const order=[0,1,2,3,4,5],passed=[];
  for(const i of order){
   const btn=await routes();
   if(!i)await snap('routes');
   await btn('거점 이동').nth(i).click();
   await until(i=>!window.leafLoading&&MAPS[p.map].storyId==='finale_'+i+'_0',i);
   const s=await get();assert.deepEqual(s.books,a.books);passed.push(s.area);
  }
  log('towns',passed);
  const btn=await routes();await btn('심층 입구 이동').nth(5).click();
  await until(()=>!window.leafLoading&&MAPS[p.map].storyId==='finale_5_4'&&!Story.paused);
  await go(1270);await press('Space');await until(()=>mobs.some(m=>m.deep&&m.alive));
  await hold('ArrowLeft',58);
  const before=await get();log('deep',before);
  if(skill){
   await press('KeyJ');
   await until(k=>jobCooldowns[k]>0,skill);
   await until(hp=>mobs.some(m=>m.deep&&m.alive&&m.hp<hp),before.bossHP);
  }else{
   for(let k=0;k<6;k++){
    const s=await get();if(s.bossHP<before.bossHP)break;
    const d=s.bossX-s.x; if(Math.abs(d)>75||d*s.dir<0)await hold(d>0?'ArrowRight':'ArrowLeft',Math.max(45,Math.min(380,Math.abs(d)*3)));
    await press('KeyX');await wait(500);
   }
  }
  const end=await get();log('hit',end);await snap('attack');
  assert(end.bossHP<before.bossHP&&end.hp>0);
  if(skill)assert(end.cd>0&&end.mp<before.mp);
  assert.deepEqual(end.books,a.books);assert.deepEqual(errors,[]);
  log('passed',{job,career,skill,delta:before.bossHP-end.bossHP,errors});
 }catch(e){
  const t=b.pages().at(-1);console.log('after failure',JSON.stringify(await t.evaluate(state,skill).catch(()=>null)));
  await t.screenshot({path:path.join(OUTPUT,'failure.png')}).catch(()=>{});throw e
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
