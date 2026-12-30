'use strict';
// Keyboard input paths for the teacher route. Start on a prepared slot, skip
// nineteen kills and lower one nearby enemy to one HP. Do not grant the skill.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'instructor';require('node:fs').mkdirSync(out,{recursive:true});
function setup(){
 if(!LeafCareerLab.level(50))throw Error('level');
 const f=p.story.journal.finale;
 f.chapter=4;f.books.length=5;
 Object.assign(f.books[4],{step:1,boss:0,first:0,last:0,clues:[]});
 p.hp=maxHP();p.mp=maxMP();
 loadMap(Story.ids.finale_4_0);
 if(!save())throw Error('save');
 return LeafJobChapters.debugPlans().mastery.find(q=>q.secondJob===p.secondJob).skill;
}
function status(id){
 const quest=LeafQuestLog.snapshot().quests.find(q=>q.id==='mastery:'+id);
 return {x:p.x,y:p.y,level:p.level,name:MAPS[p.map].storyId,hp:p.hp,skill:id,rank:p.jobSkills[id]||0,cd:jobCooldowns[id]||0,
  kills:p.kills,count:p.story.journal.mastery?.[id],key:bindings[keyboardControl(id)],sp:advancementPoints(),
  state:quest?.status,credit:quest?.claimed,guide:$('leaf-guide')?.innerText,quest:$('questPanel').innerText.slice(-130)};
}
async function run(b,url,role){
 const t=await b.newPage({viewport:{width:1152,height:648}}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(18000);
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active());
 const pause=n=>t.waitForTimeout(n),key=async k=>{await t.keyboard.press(k,{delay:50});await pause(180)};
 const shot=name=>t.screenshot({path:path.join(out,role+'-'+name+'.jpg'),quality:80});
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle()};
 const move=async x=>{
  const right=await t.evaluate(x=>p.x<x,x),k=right?'ArrowRight':'ArrowLeft';await t.keyboard.down(k);
  try{await t.waitForFunction(({right,x})=>right?p.x>=x:p.x<=x,{right,x})}finally{await t.keyboard.up(k)}
  await pause(150);
 };
 const talk=async label=>{
  await key('Space');await t.waitForFunction(()=>StoryDialogue.active());
  await pause(2600);await shot(label);
  for(let i=0;i<12&&await t.evaluate(()=>StoryDialogue.active());i++)await key('Space');
  await idle();
 };
 let skill;
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,role);await idle();
  skill=await t.evaluate(setup);await idle();await rejoin();
  const read=()=>t.evaluate(status,skill),before=await read();
  assert.equal(before.level,50);assert.equal(before.rank,0);assert.equal(before.state,'available');
  await move(1160);await talk('ask');const start=await read();assert.equal(start.count,0);assert.equal(start.state,'active');
  await move(2045);await key('ArrowDown');
  await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_4_1');await idle();
  const target=await t.evaluate(skill=>{
   p.story.journal.mastery[skill]=19;
   const enemy=mobs.filter(m=>m.alive&&m.finale&&m.base===GROUND&&m.x>p.x+70).sort((a,b)=>a.x-b.x)[0];
   if(!enemy)throw Error('no ground enemy');
   enemy.hp=1;enemy.stun=12;
   hud();save();return enemy.x;
  },skill);
  const active=await read();assert.equal(active.count,19);assert.equal(active.rank,0);
  await move(target-55);await key('KeyX');await t.waitForFunction(id=>p.story.journal.mastery[id]===20,skill);
  await t.waitForFunction(()=>!action);await pause(320);
  const ready=await read();assert.equal(ready.rank,0);assert.equal(ready.state,'ready');assert(ready.kills>start.kills);
  await t.waitForFunction(()=>immune<=0);await pause(80);await shot('ready');await move(170);await key('ArrowDown');
  await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_4_0');await idle();
  await move(1220);await talk('report');const reward=await read();assert.equal(reward.rank,1);assert.equal(reward.sp,before.sp);
  await rejoin();const saved=await read();assert.equal(saved.state,'completed');assert(saved.key);assert.equal(saved.rank,1);
  await key('F8');await t.locator('#lab-box[open]').waitFor();assert(await t.isDisabled('#lab-ultimate'));
  await shot('receipt');assert.deepEqual(errors,[]);
  console.log('TEACHER_PASS',role,JSON.stringify({start,ready,reward,saved}));
 }catch(e){await shot('fault');console.error('TEACHER_FAIL',role,e.stack,JSON.stringify({errors,now:await t.evaluate(status,skill).catch(String)}));process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const role of process.argv.slice(2).length?process.argv.slice(2):['darkKnight','shadowArcher','heavyArcher','druid'])await run(b,game.url,role)}
 finally{game.close();await b.close()}
})();