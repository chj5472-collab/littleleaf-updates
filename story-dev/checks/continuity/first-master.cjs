'use strict';
// GAME=<assembled dev runtime> CHROME=<Chromium> OUTPUT=<scratch> node first-master.cjs
// Private browser contexts only. F8 sets up each first job. XP grants replace hunting.
// All investments and refunds use the live skill buttons; no rank edits except during
// construction of a pre-upgrade save. Combat targets are immobilized for range checks.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),serve=require('./serve-game.cjs');
const out=path.resolve(process.env.OUTPUT||'/tmp/master81');
fs.mkdirSync(out,{recursive:true});
const jobs={fighter:'thunderStomp',warrior:'crescentSlash',mage:'lightningChain',archer:'fanShot'};
function setup(job){
 started=characterCreated=true;activeCharacterSlot=0;custom.name='새싹';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.first(job,10))throw Error('F8 first job failed');
 const town=job==='warrior'?'caldeonCity':LeafJobChapters.paths[job][0];
 p.map=Story.ids[town];p.story.place=town;loadMap(p.map);
 StoryLedger.session(p,0);
 if(!save())throw Error('slot creation');
}
function snapshot(){
 const ids=JOBS[p.job].skills,active=activeJobSkills(),rank=id=>p.jobSkills[id]||0;
 return {job:p.job,second:p.secondJob||null,level:p.level,budget:jobBudget(),points:jobPoints(),version:p.story.journal?.firstSkillVersion,
  ids,active,ranks:ids.map(rank),caps:ids.map(id=>JOB_SKILLS[id].max),coins:p.coins,
  cards:Array.from(document.querySelectorAll('#jobCards [id^=jobcard-]'),e=>e.id.slice(8)),
  fit:active.every(id=>Object.hasOwn(DEFAULT_BINDINGS,keyboardControl(id))),
  key:bindings[keyboardControl('thunderStomp')]||null};
}
function prepareField(){
 Story.god=true;
 const keys=LeafJobChapters.paths.fighter;
 for(const k of keys.slice(0,2))p.story.journal.pilgrimage[k]={step:13,count:0,seen:[]};
 p.story.journal.pilgrimage.cinderpit={step:1,count:0,seen:[]};
 loadMap(Story.ids.cinderpit_1);
}
function place(dir){
 TerrainTraversal.detach();
 Object.assign(p,{x:Math.round(WORLD/2),y:GROUND,vx:0,vy:0,dir,onGround:true});
 cam=cameraForPlayer();
 const foes=mobs.filter(m=>m.alive&&m.road&&m.y===GROUND);
 if(foes.length<5)throw Error('not enough field targets: '+foes.length);
 const offsets=[-255,-115,115,255,480];
 window.waveSpec={dir,hits:[],offsets,targets:foes.slice(0,5)};
 for(const [i,m] of foes.entries()){
  const x=p.x+(offsets[i]??(-900-(i-5)*58));
  Object.assign(m,{x,home:x,stun:55,hurt:0,knock:0,hp:50000,maxHP:50000});
 }
 // Record the damage actually applied to field mobs, including possible duplicate hits.
 if(!window.waveTrace){
  window.waveTrace=true;
  const original=damageMob;
  damageMob=function(m,...args){
   const before=m.hp,result=original(m,...args),s=window.waveSpec;
   const i=s.targets.indexOf(m);
   if(i!==-1&&before>m.hp)s.hits.push({dx:s.offsets[i],kind:args[0],damage:before-m.hp});
   return result;
  };
 }
 function capture(){
  const s=window.waveSpec;
  if(s.dir!==dir||s.png)return;
  if(action?.kind==='thunderStomp'&&action.elapsed>=.405){
   s.elapsed=action.elapsed;s.png=$('world').toDataURL('image/png');return;
  }
  requestAnimationFrame(capture);
 }
 requestAnimationFrame(capture);
}
async function combat(page,key){
 await page.evaluate(prepareField);
 await page.waitForFunction(()=>!window.leafLoading&&mobs.filter(m=>m.road&&m.y===GROUND).length>=5);
 const samples=[];
 for(const dir of [1,-1]){
  // Do not reset the cooldown. A second cast must work naturally.
  await page.waitForFunction(()=>!action&&cool<=0&&!(jobCooldowns.thunderStomp>0));
  await page.evaluate(place,dir);
  await page.keyboard.press(key,{delay:40});
  await page.waitForFunction(()=>window.waveSpec?.png&&!action,null,{timeout:5500});
  const {png,...s}=await page.evaluate(()=>{
   const {hits,elapsed,png}=window.waveSpec;
   return {dir:p.dir,elapsed,hits,png,remaining:jobCooldowns.thunderStomp};
  });
  fs.writeFileSync(path.join(out,dir===1?'stomp-right.png':'stomp-left.png'),Buffer.from(png.split(',')[1],'base64'));
  console.log('STOMP',s);
  assert.equal(s.dir,dir);assert(s.remaining>0);
  assert.deepEqual(s.hits.map(h=>h.dx).sort((x,y)=>x-y),[-255,-115,115,255]);
  samples.push(s);
 }
 return samples;
}
// Restore an old build's 21-point first tree and pre-insertion fighter key layout.
// activateCharacterSlot uses the production save loader, including migration hooks.
function migrate(){
 const id=characterSlotKey(0),old=JSON.parse(localStorage.getItem(id)),hero=old.p;
 const fighter=hero.job==='fighter',ids=JOBS[hero.job].skills;
 delete hero.story.journal.firstSkillVersion;
 const prior=fighter?[5,4,4,4,4]:[4,1,2,3,4,5];
 for(const [i,key] of ids.entries()){
  if(prior[i]===undefined)delete hero.jobSkills[key];else hero.jobSkills[key]=prior[i];
 }
 if(fighter){
  // Move an old active first advancement back to the old fifth position.
  const bindings=hero.bindings;
  for(const k of Object.keys(bindings))if(bindings[k]==='KeyJ'||/^job\d+$/.test(k)&&Number(k.slice(3))>=5)bindings[k]=null;
  bindings.job5='KeyJ';
  for(const bar of [hero.desktopQuickbar,hero.mobileQuickbar])if(bar?.slots)bar.slots[0]='job5';
 }
 localStorage.setItem(id,JSON.stringify(old));activateCharacterSlot(0);
 return {coins:hero.coins,oldRanks:prior,expected:prior.concat(fighter?[0]:[]).map((r,i)=>
  (i===0||i===5?[0,1,4,6,8,10]:[0,1,4,7,10])[r])};
}
async function exercise(browser,url,job){
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>{console.error(job,e);errors.push(e.message)});
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push([r.status(),r.url()])});
 page.setDefaultTimeout(18000);
 const press=key=>page.keyboard.press(key,{delay:20}),state=()=>page.evaluate(snapshot);
 const stable=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 const open=async()=>{await press('KeyK');await page.waitForFunction(()=>LeafWindows.has('skills'));await page.click('#tabJob')};
 const close=async()=>{await press('Escape');await page.waitForFunction(()=>!LeafWindows.has('skills'));await stable()};
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await stable();
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(setup,job);await stable();
  await reload();await open();
  const first=await state(),skill=jobs[job];
  assert.equal(first.budget,3);assert.equal(first.points,3);assert.equal(first.level,10);
  assert.deepEqual(first.caps,[10,10,10,10,10,10]);assert.equal(first.active.at(-1),skill);
  assert.equal(first.version,2);assert(first.fit);
  assert.doesNotMatch(await page.locator('#jobSpNote').textContent(),/21 SP/);
  assert.equal(first.cards.length,6);assert.equal(first.cards[4],skill);
  if(job==='fighter'){
   assert.equal(first.cards.at(-1),'skybreaker');
   assert.match(await page.locator('#jobcard-thunderStomp').innerText(),/진각파/);
  }
  const levels=[];
  for(let n=10;n<=29;n++){
   if(n>10)await page.evaluate(()=>{gainXP(xpToNextLevel(p.level)-p.xp);refreshMenus()});
   const before=await state();assert.equal(before.level,n);assert.equal(before.budget,3*(n-9));
   assert.equal(before.points,3);
   assert.equal(await page.locator('#jobcard-'+skill+' .invest-button').isDisabled(),n<22||before.ranks.at(-1)===10);
   for(let i=0;i<3;i++){
    const id=await page.evaluate(()=>JOBS[p.job].skills.filter(id=>!$('jobcard-'+id).querySelector('button.invest-button').disabled)
     .sort((a,b)=>(p.jobSkills[a]||0)-(p.jobSkills[b]||0))[0]);
    assert(id,'no valid investment at '+n);
    await page.locator('#jobcard-'+id+' .invest-button').click();
    const s=await state();assert.equal(s.points,2-i,job+' Lv.'+n+' '+id);
   }
   levels.push((await state()).ranks);
  }
  const mastered=await state();console.log('MASTER',mastered);
  assert.deepEqual(mastered.ranks,mastered.caps);assert.equal(mastered.points,0);
  await page.click('#jobcard-'+skill+' h3');
  await page.screenshot({path:path.join(out,job+'-master.png')});
  await page.click('#skillsPanel .ls-refund:visible');
  assert.equal((await state()).points,1);
  await page.click('#jobcard-'+skill+' .invest-button');assert.equal((await state()).points,0);
  let key;
  if(job==='fighter'){
   await page.click('#jobcard-thunderStomp h3');await page.click('#skillsPanel .ls-bind:visible');
   key=await page.evaluate(()=>['KeyH','KeyU','KeyW','KeyL','KeyJ'].find(k=>!controlOnKey(k)));
   assert(key);await press(key);assert.equal((await state()).key,key);
  }
  await close();await reload();
  const loaded=await state();assert.deepEqual(loaded.ranks,mastered.ranks);
  assert.equal(loaded.points,0);assert.equal(loaded.level,29);assert.equal(loaded.version,2);
  const casts=job==='fighter'?await combat(page,key):[];
  await page.evaluate(()=>gainXP(xpToNextLevel(29)-p.xp));
  const cap=await state();assert.equal(cap.level,30);assert.equal(cap.budget,60);assert.equal(cap.points,0);
  if(job==='fighter'){
   assert(await page.evaluate(()=>LeafCareerLab.second('qigong',30)));await stable();
   const p2=await state();assert.equal(p2.second,'qigong');assert.equal(p2.points,0);assert(p2.fit);
   assert.equal(await page.evaluate(()=>advancementPoints()),1);
  }
  const old=await page.evaluate(migrate);await stable();
  const converted=await state();console.log('MIGRATED',job,old.oldRanks,converted.ranks);
  assert.deepEqual(converted.ranks,old.expected);assert.equal(converted.coins,old.coins);assert.equal(converted.version,2);
  assert.equal(converted.points,60-old.expected.reduce((a,b)=>a+b,0));
  await reload();const persisted=await state();
  assert.deepEqual(persisted.ranks,converted.ranks);assert.equal(persisted.points,converted.points);assert.equal(persisted.version,2);
  if(job==='fighter'){
   const moved=await page.evaluate(()=>[bindings.job5,bindings.job6]);
   assert.deepEqual(moved,[null,'KeyJ']);
  }
  // A developer downgrade must not spend the same points twice. Its real restore
  // button must bring the migrated build and the advancement, if any, back.
  await press('F8');await page.fill('#lab-level','10');await page.click('#lab-apply');await stable();
  const down=await state();assert.equal(down.level,10);assert.equal(down.second,null);
  assert.equal(down.budget,3);assert(down.points>=0);assert.equal(down.points+down.ranks.reduce((a,b)=>a+b,0),3);
  await press('F8');page.once('dialog',d=>d.accept());await page.click('#lab-undo');await stable();
  const restored=await state();
  assert.equal(restored.level,30);assert.equal(restored.second,persisted.second);
  assert.deepEqual(restored.ranks,persisted.ranks);assert.equal(restored.points,persisted.points);
  assert.deepEqual(errors,[]);
  const report={job,levels,down,restored,mastered,loaded,casts,cap,old,converted,persisted,errors};
  fs.writeFileSync(path.join(out,job+'.json'),JSON.stringify(report,null,2));
  console.log('PASS',job);
 }catch(e){
  console.error('FAIL',job,errors.slice(0,5),await state().catch(()=>null),await page.evaluate(()=>[p.level,MAPS[p.map]?.storyId,menuOpen,p.hp,p.mp,action?.kind,window.leafLoading,Story.paused,window.waveSpec?.hits]).catch(()=>null));
  await page.screenshot({path:path.join(out,job+'-failed.png'),timeout:3000}).catch(()=>{});throw e;
 }finally{await page.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  for(const job of process.env.ONLY?[process.env.ONLY]:Object.keys(jobs)){
   assert(Object.hasOwn(jobs,job));
   try{await exercise(browser,server.url,job)}
   catch(err){console.error(err);process.exitCode=1;if(process.env.STOP)break}
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
