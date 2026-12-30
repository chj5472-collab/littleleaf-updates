'use strict';
// Stage a Lv31 career via the lab with all first-job points spent. After entering
// the save, use game input only. No injected materials or relocated enemies.
// This is an exploratory run, not a deterministic unit test. Contact can
// interrupt a swing, and the number of attempts depends on enemy motion.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
function seed(role){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='은여울';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(role,31))throw Error('career '+role);
 const free=availableStats(),main=mainStat();
 p.stats[main]=(p.stats[main]||0)+Math.floor(free*.72);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.story.consumables={counts:{return_windhaven:0,hp_potion:30,mp_potion:30},visited:{windhaven:true},until:{}};
 const skill={warrior:'crescentSlash',mage:'lightningChain',archer:'fanShot',fighter:'thunderStomp'}[p.job];
 for(const id of JOBS[p.job].skills)while((p.jobSkills[id]||0)<JOB_SKILLS[id].max){
  if(!learnJobSkill(id))throw Error('invest '+id+' '+p.jobSkills[id]+' '+jobPoints());
 }
 placeOnKeyboard(keyboardControl(skill),'KeyD');
 p.hp=maxHP();p.mp=maxMP();StoryLedger.session(p,0);
 if(!save()||Story.god||jobPoints()!==0)throw Error('loadout');
 return skill;
}
const serve=require('./serve-game.cjs');
const output=path.resolve(process.env.OUTPUT||'craft-test');fs.mkdirSync(output,{recursive:true});
async function run(b,url,id,w){
 const t=await b.newPage({viewport:{width:w,height:w*9/16}}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(29000);
 const wait=n=>t.waitForTimeout(n),key=async k=>{await t.keyboard.press(k,{delay:40});await wait(200)};
 const shot=tag=>t.screenshot({path:path.join(output,'forage-'+id+'-'+tag+'.jpg'),quality:82});
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());
 const rejoin=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle()};
 const read=()=>t.evaluate(()=>{
  const plan=LeafLife.blueprint(p),b=LeafLife.smithPlan(p,4);
  const hint=LeafLife.planHint(),target=LeafLife.workTarget(MAPS[p.map]);return {x:p.x,hp:p.hp,kills:p.kills,score:p.story.journal.finale.books[0].first,step:p.story.journal.finale.books[0].step,hint,target,map:MAPS[p.map].storyId,stage:b?.part,pick:b?.pick?.key,recipe:b?.recipe?.key,pin:plan?.recipe?.key,
   materials:p.story.materials,bag:p.gear.inventory.map(r=>r.itemId),power:basicPower(),kit:p.equipment.weapon,
   paid:p.story.life?.made,first:LeafLife.recipes(p,4).filter(r=>r.first).length,panel:$('questPanel').innerText.slice(0,190)};
 });
 const travel=async x=>{
  const d=await t.evaluate(x=>x-p.x,x);if(Math.abs(d)<15)return;
  const k=d>0?'ArrowRight':'ArrowLeft';await t.keyboard.down(k);
  try{await t.waitForFunction(([x,d])=>d*(p.x-x)>=0,[x,d])}finally{await t.keyboard.up(k)}
  await wait(140);
 };
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,id);await idle();
  await rejoin();const start=await read();console.log('BEGIN',id,JSON.stringify(start));
  assert(start.pick.endsWith('_'+start.kit));assert(!start.pin);assert.equal(start.first,7);
  assert.equal(start.step,0);assert.equal(start.map,'finale_0_0');assert.equal(Object.values(start.materials||{}).length,0);
  await travel(625);await key('Space');await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());await wait(420);
  await key('Escape');await idle();assert.equal((await read()).step,1);
  await travel(419);await key('Space');
  for(let i=0;i<6&&await t.evaluate(()=>StoryDialogue.active());i++)await key('Space');
  const shop=t.locator('dialog.ll-shop[open]');await shop.waitFor();
  const smith=shop.locator('.lfw-craft');await smith.waitFor();await wait(220);await shot('craft-shop');
  assert((await smith.getAttribute('title')).includes('첫 제작 추천'));
  assert.match(await shop.locator('.lb-empty').innerText(),/장비 제작/);await smith.click();
  const pick=t.locator('.life-suggestion');await pick.waitFor({state:'visible'});await wait(230);
  const btn=pick.locator('[data-track]');assert.equal(await btn.getAttribute('data-track'),start.pick);
  assert((await pick.innerText()).includes('추천 · 공격력'));assert.equal(await shop.count(),0);
  const layout=await pick.evaluate(p=>{
   const q=p.closest('.life-list'),r=p.getBoundingClientRect(),a=q.getBoundingClientRect();
   return {visible:r.top>=a.top-1&&r.bottom<=a.bottom+1,width:q.scrollWidth<=q.clientWidth+1,selected:document.querySelector('[aria-label="채집 지역 레벨"]').value};
  });
  await shot('first-fit');console.log('DESK',id,JSON.stringify(layout));assert(layout.visible&&layout.width);assert.equal(layout.selected,'4');
  await btn.click();await wait(320);assert.equal((await read()).pin,start.pick);await key('Escape');await idle();await rejoin();
  const chip=t.locator('.jrblueprint');await chip.waitFor({state:'visible'});
  assert.equal(await chip.getAttribute('data-blueprint'),start.pick);await shot('pinned');
  const base=await read();console.log('TOWN',JSON.stringify(base));assert.equal(base.step,1);assert.equal(base.hint.count,'0/3');
  await travel(2035);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');await idle();
  for(let i=0;i<3;i++){
   const row=await read();console.log('PLAN',JSON.stringify(row));assert(row.target);assert.equal(row.hint.count,i+'/3');
   const x=row.target.x;
   for(let attempt=0;attempt<22;attempt++){
    const local=await read();if(local.hint.count!==row.hint.count)break;
    const enemy=await t.evaluate(x=>mobs.filter(m=>m.alive&&m.finale&&m.base===GROUND&&Math.abs(m.x-x)<125)
     .sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).map(m=>[m.x,m.hp])[0],x);
    if(local.hp<190)await key('Digit1');
    if(enemy){
     await travel(x-168);await t.keyboard.press('ArrowRight',{delay:80});
     console.log('DEFEND',i,attempt,local.hp,local.kills,enemy);
     const atk=await t.evaluate(()=>jobCooldowns.fanShot>0?jobCooldowns.piercingShot>0?'KeyX':'KeyS':'KeyD');
     await key(atk);await wait(190);
     await t.waitForFunction(()=>!action);
    }else{
     await travel(x-42);await wait(90);await key('Space');await wait(320);if(await t.evaluate(()=>!!LeafRoads.work()))await shot('work-'+i);
     await t.waitForFunction(()=>!LeafRoads.work());await wait(180);
    }
   }
   const done=await read();console.log('DONE',JSON.stringify(done));assert.equal(done.hint.count,(i+1)+'/3');
  }
  await key('Digit1');await travel(189);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0');await idle();
  await rejoin();assert((await read()).hint.ready);await shot('ready');
  await chip.click();await t.locator('.life-pinned').waitFor({state:'visible'});
  await t.locator('.life-pinned').getByRole('button',{name:'제작',exact:true}).click();await wait(480);
  const made=await read();assert.equal(made.bag.length,1);
  assert.match(await t.locator('.life-list article').first().innerText(),/Lv\.31/);assert.equal('gear/'+made.bag[0],start.pick);
  assert(!made.pick&&!made.pin&&made.first===0);assert.equal(made.paid[start.pick],1);
  assert(!['gather_4_ore','gather_4_crystal','gather_wood'].some(k=>made.materials[k]));await shot('made');await key('Escape');await idle();
  await key('KeyI');const name=await t.evaluate(()=>LeafFirstJob.get(p.gear.inventory[0].itemId).name);
  const cell=t.locator('.ll-bag[data-tab="장비"] .ll-cell[aria-label^="'+name+' ·"]');
  await cell.dblclick({delay:55});await t.waitForFunction(()=>LeafFirstJob.equipped(p,p.gear.inventory[0]));
  await key('Escape');await idle();await rejoin();
  const end=await read();
  assert.deepEqual(end.bag,made.bag);assert(!end.pick&&!end.pin);assert.equal(end.kit,start.kit);assert(end.power>start.power);
  assert.equal(end.paid[start.pick],1);assert(JSON.stringify(made.materials)===JSON.stringify(end.materials));assert.deepEqual(errors,[]);
  console.log('FORAGE_PASS',id,JSON.stringify({powerBefore:start.power,...end,layout}));
 }catch(e){await shot('craft-fault');console.error('FORAGE_FAIL',id,e.stack,JSON.stringify({errors,current:await read().catch(String)}));process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const game=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const id of ['shadowArcher'])await run(b,game.url,id,1280)}
 finally{game.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
