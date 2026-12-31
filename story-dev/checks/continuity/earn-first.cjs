'use strict';
// Start in the last town with native first-job equipment, 1 XP short of Lv31.
// No progression or stat edits after setup. The first trip uses ordinary controls.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const serve=require('./serve-game.cjs'),{fixture}=require('./second-oath.cjs');
const {promotions}=require('../../second-play.cjs');
const out=path.resolve(process.env.OUTPUT||'field-kit');fs.mkdirSync(out,{recursive:true});
function prepare({job}){
 p.xp=xpToNextLevel(30)-1;
 const stat=mainStat();p.stats[stat]=(p.stats[stat]||0)+Math.floor(availableStats()*.72);p.stats.vigor=(p.stats.vigor||0)+availableStats();
 for(const id of JOBS[job].skills)while((p.jobSkills[id]||0)<JOB_SKILLS[id].max){
  if(!learnJobSkill(id))throw Error('invest '+id+' '+jobPoints());
 }
 if(job==='mage')p.equipment.weapon='orb';
 const skill={warrior:'crescentSlash',mage:'lightningChain',archer:'fanShot',fighter:'thunderStomp'}[job];
 placeOnKeyboard(keyboardControl(skill),'KeyD');
 p.potions=12;p.hp=maxHP();p.mp=job==='mage'?1:maxMP();
 if(Story.god||!save())throw Error('fixture');
}
function inspect(){
 const m=MAPS[p.map],j=p.story.journal,life=p.story.life;
 const a=j.finale?.books[0],hint=LeafLife.planHint(),target=LeafLife.workTarget(m);
 return {map:m.storyId,hp:p.hp,mp:p.mp,max:maxMP(),level:p.level,x:Math.round(p.x),xp:p.xp,kit:p.equipment.weapon,
  second:p.secondJob,step:a?.step,first:a?.first,kills:p.kills,coins:p.coins,pots:p.potions,power:basicPower(),
  tools:life?.guild?.tools,materials:p.story.materials,bag:p.gear.inventory.map(r=>[r.uid,r.itemId]),
  uid:p.gear.firstEquipped?.weapon,hint:hint?.count,work:target?.x,pin:LeafLife.blueprint(p)?.recipe?.key,
  paid:life?.made,hud:$('questPanel').innerText.slice(0,135),god:Story.god};
}
async function run(browser,url,job){
 const [card,id]=Object.entries(promotions[job]).find(([,name])=>['qigong','druid','shadowArcher','darkKnight'].includes(name));
 const w=['archer','fighter'].includes(job)?960:1280;
 const t=await browser.newPage({viewport:{width:w,height:w*9/16}}),errors=[];
 t.setDefaultTimeout(14000);t.on('pageerror',e=>errors.push(e.stack.slice(0,260)));
 const wait=n=>t.waitForTimeout(n),shot=tag=>t.screenshot({path:path.join(out,job+'-'+tag+'.jpg'),quality:81});
 const key=async(k='Space',ms=43)=>{await t.keyboard.press(k,{delay:ms});await wait(110)};
 const read=()=>t.evaluate(inspect),log=async label=>{const a=await read();console.log(label,job,JSON.stringify(a));return a};
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});for(const s of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(s);await idle()};
 async function travel(x){
  const d=await t.evaluate(x=>x-p.x,x);if(Math.abs(d)<13)return;
  const dir=d>0?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(dir);
  try{await t.waitForFunction(([x,d])=>d*(p.x-x)>=0,[x,d])}finally{await t.keyboard.up(dir)}
  await wait(190);
 }
 const field=async n=>{
  await travel(n?2045:177);await key('ArrowDown');
  await t.waitForFunction(n=>MAPS[p.map].storyId==='finale_0_'+n,n);await idle();
 };
 const health=async()=>{if(await t.evaluate(()=>p.potions>0&&(p.hp<maxHP()*.68||p.mp<50)))await key('Digit1')};
 const clear=async x=>{
  await health();
  const m=await t.evaluate(x=>mobs.filter(m=>m.finale&&m.alive&&m.base===GROUND&&Math.abs(m.x-x)<142).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]?.x,x);
  if(!m)return false;
  const near=['fighter','warrior'].includes(job);
  await travel(Math.max(115,m-(near?70:168)));await key('ArrowRight',48);

  await key('KeyD');await wait(235);await key('KeyX',210);await wait(130);
  await t.waitForFunction(()=>!action);await key('KeyZ');return true;
 };
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(fixture,{job,answer:null});await idle();
  await t.evaluate(prepare,{job});await rejoin();
  if(job==='fighter'){
   await key('KeyO');await t.locator('.ljb-slot[data-slot="weapon"]:visible').click();
   const box=t.locator('.ljb-compare[open]');
   await box.locator('.ljb-choice').filter({hasText:'무기 해제'}).first().click();
   await box.locator('.ljb-confirm').click();await t.waitForFunction(()=>p.equipment.weapon==null);
   await key('Escape');await idle();
  }
  const before=await log('BEFORE');assert(!before.second&&!before.god&&before.level===30);
  const middle=await t.evaluate(()=>MAPS[p.map].width/2);
  await travel(middle);await t.waitForFunction(()=>LeafJobChapters.promotionReady()&&!p.vx&&!p.vy);
  await key();await t.waitForFunction(()=>StoryDialogue.active());await key('Escape');
  await t.waitForFunction(()=>menuOpen==='secondJob');const at=await read();
  await t.click('#choose'+card);await t.waitForFunction(()=>p.secondJob&&MAPS[p.map].storyId==='finale_0_0');
  await idle();const arrived=await log('ARRIVED');await shot('arrival');await rejoin();
  const fresh=await log('RELOADED');
  assert.equal(arrived.second,id);assert.equal(fresh.second,id);assert(!fresh.god);assert.equal(fresh.step,0);
  assert.equal(fresh.kit,({fighter:'handWrap',warrior:'greatsword',archer:'shortbow',mage:'staff'})[job]);
  assert.equal(arrived.kit,fresh.kit);assert(arrived.mp>=0&&arrived.mp<=arrived.max,'mp '+at.mp+' -> '+arrived.mp);
  await travel(628);await key();await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());await wait(390);
  await key('Escape');await idle();assert.equal((await read()).step,1);await field(1);
  const startedAt=Date.now();
  for(let i=0;i<14&&(await read()).level===30;i++){
   const enemy=await t.evaluate(()=>mobs.filter(m=>m.finale&&m.alive&&m.base===GROUND).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]?.x);
   assert(enemy);await clear(enemy);
  }
  await wait(500);const up=await log('EARN');assert(up.level===31&&up.first>0&&!up.god);
  await health();await field(0);await rejoin();await log('AFTER_TRIP');
  
  assert.deepEqual(errors,[]);
  console.log('EARNED_PASS',job,JSON.stringify({id,w,seconds:(Date.now()-startedAt)/1000}));
 }catch(e){
   console.error('EARNED_FAIL',job,String(e.stack).slice(0,360),JSON.stringify(errors.slice(-2)),JSON.stringify(await read().catch(String)));
   await shot('fault').catch(()=>{});process.exitCode=1;
 }finally{await t.close()}
}
(async()=>{
 const service=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const args=process.argv.slice(2),jobs=args.length?args:['fighter','mage','warrior','archer'];
  await Promise.all(Array.from({length:2},async()=>{while(jobs.length)await run(browser,service.url,jobs.shift())}));
 }finally{await browser.close();service.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
