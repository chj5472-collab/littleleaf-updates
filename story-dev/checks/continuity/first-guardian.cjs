'use strict';
// One pre-staged guardian per second career. Leave the last hit, loot roll,
// equip, turn-in, travel, next quest and first field kill to game input.
// Set GAME, CHROME, OUTPUT. Command-line arguments may restrict careers.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const serve=require('./serve-game.cjs');
const output=path.resolve(process.env.OUTPUT||'first-guardian');
fs.mkdirSync(output,{recursive:true});
const roles=['darkKnight','druid','shadowArcher','qigong','bladeDancer','paladin','elementalMaster','scholar','yokai','heavyArcher','mechanic','wildcard','breaker'];
function seed(role){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='은여울';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(role,35))throw Error('career '+role);
 const free=availableStats(),main=mainStat();
 p.stats[main]=(p.stats[main]||0)+Math.floor(free*.72);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.story.consumables={counts:{return_windhaven:0,hp_potion:30,mp_potion:30},visited:{windhaven:true},until:{}};
 const b=p.story.journal.finale.books[0];
 Object.assign(b,{step:4,boss:0,first:LeafFinale.goal(0,1),last:LeafFinale.goal(0,3),clues:[0,1,2],patrols:true,response:0});
 const skill={warrior:'crescentSlash',mage:'lightningChain',archer:'fanShot',fighter:'thunderStomp'}[p.job];
 for(const id of JOBS[p.job].skills)while((p.jobSkills[id]||0)<JOB_SKILLS[id].max){
  if(!learnJobSkill(id))throw Error('invest '+id+' '+p.jobSkills[id]+' '+jobPoints());
 }
 placeOnKeyboard(keyboardControl(skill),'KeyD');
 p.hp=maxHP();p.mp=maxMP();loadMap(Story.ids.finale_0_4);StoryLedger.session(p,0);
 if(!save()||Story.god||jobPoints()!==0)throw Error('loadout');
 return skill;
}
function view(){
 const j=p.story.journal.finale,b=j.books[0],f=j.books[1],i=p.gear.inventory[0];
 const enemy=mobs.filter(m=>m.alive&&m.finale&&m.base===GROUND).sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x))[0];
 return {map:MAPS[p.map].storyId,x:Math.round(p.x),y:p.y,job:p.job,role:p.secondJob,weapon:p.equipment.weapon,
  hp:p.hp,max:maxHP(),mp:p.mp,atk:basicPower(),xp:p.xp,level:p.level,kills:p.kills,coins:p.coins,
  step:b.step,boss:b.boss,chapter:j.chapter,next:f?.step,score:f?.first,loot:b.keeperDrop,guide:LeafFinale.guidance?.(),
  panel:$('questPanel')?.querySelector('.jrmain')?.innerText,action:action?.kind,menu:menuOpen,
  size:p.gear.inventory.length,id:i?.itemId,uid:i?.uid,equipped:i&&LeafFirstJob.equipped(p,i),
  stats:LeafFirstJob.load(p)?.stats,enemy:enemy&&[enemy.name,Math.round(enemy.x),enemy.hp]};
}
async function run(browser,url,role){
 const t=await browser.newPage({viewport:{width:1152,height:648}}),errors=[],log=[];
 t.on('pageerror',err=>errors.push(err.message));t.setDefaultTimeout(32000);
 const shot=n=>t.screenshot({path:path.join(output,role+'-'+n+'.jpg'),quality:78});
 const key=k=>t.keyboard.press(k,{delay:50}),pause=n=>t.waitForTimeout(n);
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();await t.locator('#titleScreen').waitFor({state:'hidden'})};
 const read=()=>t.evaluate(view);
 const mark=async tag=>{const s=await read();log.push({tag,...s});console.log('STEP',role,tag,s.map,s.x,s.hp,s.step,s.next,s.score,s.id,s.guide?.slice(0,2).join(' '));return s};
 const move=async x=>{
  const d=await t.evaluate(x=>x-p.x,x);if(Math.abs(d)<18)return;
  const k=d>0?'ArrowRight':'ArrowLeft';await t.keyboard.down(k);
  try{await t.waitForFunction(([x,d])=>d*(p.x-x)>=0,[x,d])}finally{await t.keyboard.up(k)}
  await pause(100);
 };
 const waitMap=async id=>{await t.waitForFunction(id=>MAPS[p.map].storyId===id,id);await idle()};
 const scene=async()=>{await key('Space');await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());await pause(400);await key('Escape');await idle();await pause(140)};
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});const skill=await t.evaluate(seed,role);await idle();await rejoin();
  const before=await mark('start');assert.equal(before.map,'finale_0_4');assert.equal(before.size,0);
  await t.evaluate(()=>{
   const m=mobs.find(v=>v.alive&&v.finaleBoss);
   if(!m||m.finaleRematch||m.maxHP!==21000)throw Error('initial keeper');
   m.hp=1;m.stun=12;
  });
  await move(900);await key('KeyD');
  await t.waitForFunction(()=>p.story.journal.finale.books[0].step===5);
  await t.waitForFunction(()=>!action&&Story.keeperLoot()?.length);
  const win=await mark('drop');assert.equal(win.boss,1);assert(Number.isInteger(win.loot.lines)&&win.loot.lines>=3&&win.loot.lines<=5);assert.equal(win.kills,1);
  await move(win.guide[2]-28);await t.waitForFunction(()=>Story.keeperLoot()?.[0]==='pickup');await shot('drop');
  await key('KeyZ');await t.waitForFunction(()=>p.gear.inventory.length===1&&!p.story.journal.finale.books[0].keeperDrop);
  await pause(400);const got=await mark('picked');
  assert.equal(got.id,win.loot.itemId);assert.equal(got.equipped,false);
  const item=await t.evaluate(()=>{
   const r=p.gear.inventory[0],a=LeafFirstJob.get(r.itemId);
   return {name:a.name,id:a.id,slot:a.slot,level:a.level,kit:a.kit,grade:LeafEquipment.gradeOf(r),options:r.options,usable:LeafFirstJob.usable(p,a),collection:p.gear.collection.includes(r.itemId)};
  });
  assert.equal(item.level,35);assert(item.usable&&item.collection);assert.equal(item.options.length,win.loot.lines);
  await key('KeyI');const cell=t.locator('.ll-bag[data-tab="장비"] .ll-cell[aria-label^="'+item.name+' ·"]');
  await cell.waitFor({state:'visible'});await cell.dblclick({delay:65});await t.waitForFunction(()=>LeafFirstJob.equipped(p,p.gear.inventory[0]));
  await cell.hover();await pause(290);await shot('worn');await key('Escape');await idle();
  await rejoin();const worn=await mark('rejoin');
  assert(worn.equipped&&worn.id===item.id&&worn.uid===got.uid);assert.equal(worn.size,1);assert.equal(worn.weapon,before.weapon);
  assert(Object.values(worn.stats).some(n=>n>0));assert.equal(worn.guide[2],760);
  await move(735);await key('Space');await waitMap('finale_0_0');await move(625);await scene();
  const report=await mark('report');assert.equal(report.step,6);assert.equal(report.chapter,1);assert.equal(report.coins,got.coins+600);assert.equal(report.guide[2],1340);
  await move(1310);await shot('road');await key('Space');await waitMap('finale_1_0');
  await move(625);await scene();const next=await mark('accepted');assert.equal(next.next,1);assert.equal(next.guide[2],2070);
  await move(2035);await key('ArrowDown');await waitMap('finale_1_1');
  const field=await mark('field');assert.equal(field.score,0);assert(field.equipped);
  const foe=await t.evaluate(()=>mobs.filter(m=>m.alive&&m.base===GROUND&&m.x>p.x).sort((a,b)=>a.x-b.x)[0]?.x);
  if(!foe)throw Error('empty field');
  await move(Math.max(330,foe-150));await key('KeyD');
  await t.waitForFunction(id=>jobCooldowns[id]>0,skill);
  await pause(480);await shot('field');
  for(let n=0;n<50;n++){
   const s=await read();if(s.score>0)break;
   if(s.map!==field.map||!s.enemy)throw Error('lost field');
   const dx=s.enemy[1]-s.x;
   if(!s.action){
    if(Math.abs(dx)>65)await t.keyboard.press(dx>0?'ArrowRight':'ArrowLeft',{delay:Math.min(380,Math.abs(dx)*3)});
    else if(dx<0)await t.keyboard.press('ArrowLeft',{delay:25});
    else await t.keyboard.press('ArrowRight',{delay:25});
    const ready=await t.evaluate(id=>!(jobCooldowns[id]>0),skill);
    await key(ready?'KeyD':'KeyX');
   }
   await pause(160);
  }
  const kill=await mark('kill');assert(kill.score>0&&kill.kills>1&&kill.xp>field.xp);
  await move(188);await key('ArrowDown');await waitMap('finale_1_0');await rejoin();const end=await mark('saved');
  assert(end.equipped&&end.uid===worn.uid&&end.score>=kill.score&&end.boss===1&&!end.loot);assert.equal(end.size,1);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,role+'.json'),JSON.stringify({role,item,skill,log},null,2)+'\n');
  console.log('GEAR_PASS',role,skill,item.id,JSON.stringify([got.atk,worn.atk,got.max,worn.max,field.xp,kill.xp,end.score]));
 }catch(e){
  await shot('fault');console.error('GEAR_FAIL',role,e.stack,JSON.stringify({errors,current:await read().catch(String)}));process.exitCode=1;
 }finally{await t.close()}
}
(async()=>{
 const game=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 try{for(const id of process.argv.slice(2).length?process.argv.slice(2):roles)await run(browser,game.url,id)}
 finally{await browser.close();game.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
