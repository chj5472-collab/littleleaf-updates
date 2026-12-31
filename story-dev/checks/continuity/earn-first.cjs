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
function fault(){
 const slot=characterSlotKey(0),put=Storage.prototype.setItem;
 let attempts=0;
 Storage.prototype.setItem=function(key,value){
  if(this===localStorage&&key===slot){attempts++;throw new DOMException('Blocked slot write','QuotaExceededError')}
  return put.call(this,key,value);
 };
 window.endSaleFault=()=>{Storage.prototype.setItem=put;return attempts};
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
  // Long crossings can outlast a single interaction timeout if the player
  // takes contact knockback. Check progress and drink between walking legs.
  if(Math.abs(d)>950){
   const start=x-d;
   await travel(start+Math.sign(d)*810);await health();
   const left=await t.evaluate(x=>Math.abs(x-p.x),x);
   assert(left<Math.abs(d)-400,'not advancing toward '+x);
   return travel(x);
  }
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
  assert.equal(arrived.second,id);assert.equal(fresh.second,id);assert(!fresh.god);assert.equal(fresh.step,0);assert.equal(fresh.bag.length,0);
  assert.equal(fresh.kit,({fighter:'handWrap',warrior:'greatsword',archer:'shortbow',mage:'staff'})[job]);
  assert.equal(arrived.kit,fresh.kit);assert(arrived.mp>=0&&arrived.mp<=arrived.max,'mp '+at.mp+' -> '+arrived.mp);
  await key('KeyI');await wait(260);
  const info=await t.evaluate(()=>{
   const name=currentWeapons()[p.equipment.weapon].name;
   return [...document.querySelectorAll('.ll-bag[data-tab="장비"] .ll-cell')].map(e=>e.getAttribute('aria-label')||'').find(s=>s.startsWith(name+' · '));
  });
  assert(info&&!info.includes('해제')&&info.includes('착용 중'),String(info));await key('Escape');await idle();
  await travel(628);await key();await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());await wait(390);
  await key('Escape');await idle();assert.equal((await read()).step,1);await field(1);
  const startedAt=Date.now();
  for(let i=0;i<14&&(await read()).level===30;i++){
   const enemy=await t.evaluate(()=>mobs.filter(m=>m.finale&&m.alive&&m.base===GROUND).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]?.x);
   assert(enemy);await clear(enemy);
  }
  await wait(500);const up=await log('EARN');assert(up.level===31&&up.first>0&&!up.god);
  await health();await field(0);await rejoin();await log('AFTER_TRIP');
  await travel(414);await key();for(let i=0;i<6&&await t.evaluate(()=>StoryDialogue.active());i++)await key();
  const shop=t.locator('dialog.ll-shop[open]');await shop.waitFor();
  const smith=shop.locator('.lfw-craft');await smith.waitFor();await smith.click();
  const suggestion=t.locator('.life-suggestion [data-track]');await suggestion.waitFor();
  const recipe=await suggestion.getAttribute('data-track');assert(recipe.endsWith('_'+fresh.kit));
  await suggestion.click();await wait(300);await key('Escape');await idle();await rejoin();
  const task=await log('PREPARED');assert.equal(task.pin,recipe);assert.equal(task.hint,'0/3');
  const chip=t.locator('.jrblueprint');await chip.waitFor({state:'visible'});
  await field(1);const milestones=[];
  for(let i=0;i<3;i++){
   const a=await log('GATHER');assert(a.work);assert.equal(a.hint,i+'/3');
   for(let n=0;n<16;n++){
    const state=await read();if(state.hint!==a.hint)break;
    // Stay at the resource. Chasing any monster up to 142 px away can
    // leave the player outside interaction range through a whole respawn.
    await health();await travel(a.work-23);
    const danger=await t.evaluate(x=>{
     const node=LeafLife.workTarget(MAPS[p.map]);
     if(node?.x!==x||!LeafRoads.gatheringThreat(node))return null;
     return mobs.filter(m=>m.alive&&m.finale&&Math.abs(m.y-node.y)<80&&Math.abs(m.x-x)<100)
      .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]?.x<p.x?'ArrowLeft':'ArrowRight';
    },a.work);
    if(danger){
     await key(danger,45);await key('KeyD');await wait(235);await key('KeyX',210);
     await t.waitForFunction(()=>!action);await key('KeyZ');
     await travel(a.work-23);
    }
    await key();await wait(350);
    if(!i&&await t.evaluate(()=>!!LeafRoads.work()))await shot('harvest');
    await t.waitForFunction(()=>!LeafRoads.work());await wait(180);
   }
   const done=await read();milestones.push(done.hint);assert.equal(done.hint,(i+1)+'/3');
  }
  await health();await field(0);await rejoin();
  const stocked=await read();assert.equal(stocked.hint,'3/3');await chip.click();
  const make=t.locator('.life-pinned').getByRole('button',{name:'제작',exact:true});await make.waitFor();
  await t.evaluate(fault);await make.click();await wait(280);
  const blocked=await read();const attempts=await t.evaluate(()=>window.endSaleFault());
  assert(attempts>0);assert.deepEqual(blocked.materials,stocked.materials);assert.deepEqual(blocked.bag,stocked.bag);
  assert.equal(blocked.pin,recipe);assert.match(await t.locator('.life-notice').innerText(),/저장하지 못해 제작을 취소/);
  await shot('retry');await make.click();await wait(380);
  const made=await read();assert.equal(made.bag.length,stocked.bag.length+1);
  const item=made.bag.find(([uid])=>!stocked.bag.some(([id])=>id===uid));assert(item);
  assert.equal('gear/'+item[1],recipe);assert(!made.pin&&made.paid[recipe]===1);
  assert(!['gather_4_ore','gather_4_crystal','gather_wood'].some(k=>made.materials[k]));
  await key('Escape');await idle();await key('KeyI');
  const title=await t.evaluate(id=>LeafFirstJob.get(id).name,item[1]);
  const cell=t.locator('.ll-bag[data-tab="장비"] .ll-cell[aria-label^="'+title+' ·"]').last();
  await cell.dblclick({delay:60});await t.waitForFunction(uid=>p.gear.firstEquipped?.weapon===uid,item[0]);
  await shot('worn');await key('Escape');await idle();await rejoin();
  const end=await read();assert.equal(end.paid[recipe],1);assert.deepEqual(end.bag,made.bag);assert.equal(end.uid,item[0]);
  assert(end.power>stocked.power&&!end.god);assert.equal(end.kit,fresh.kit);
  console.log('POST_CRAFT',job,JSON.stringify({id,title,steps:milestones,stock:stocked.materials,paid:end.paid[recipe],uid:end.uid,before:stocked.power,after:end.power,kills:end.kills,pots:end.pots,coins:end.coins}));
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
