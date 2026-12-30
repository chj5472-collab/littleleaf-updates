'use strict';
// Start each branch from a private, normal Lv.29 first job fixture. Skill ranks,
// SP, hotbar and promotion are managed only by the game. Use real XP awards
// in place of repeated hunting. Set the late chapter cursor for mentor visits.
// Credit each kill through damageMob on live field monsters, never by changing
// mastery, rank, point, binding or completion values. Exercise the HTML buttons,
// instructor dialogue, save persistence, mentor and rank/level restrictions.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const serve=require('./serve-game.cjs');
const weapons={warrior:'greatsword',mage:'staff',archer:'shortbow',fighter:'handWrap'};
function prep({job,weapon}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='검증';
 const keys=LeafJobChapters.paths[job],key=keys.at(-1);
 const windhaven={version:1,pace:2,route:1,index:LeafChapter.total,history:LeafWindhaven.list(true).map(row=>row.id),items:{},huntReports:{},active:null,destinationJob:job,arrivedJob:job,passageJob:job,farewellJob:job,broomEquipped:false,gatePermit:true,cityIntro:true,palaceStep:17,patrol:{stage:9,count:0,paid:{}}};
 const j={version:1,windhaven,pins:[],entries:{},muted:[],pilgrimage:Object.fromEntries(keys.map(k=>[k,{step:13,count:0,seen:[]}])),firstOath:{job,stage:7}};
 if(job==='warrior')j.harvest={i:22,items:0,kills:0,sites:[],accepted:false,paid:[]};
 p.story={id:'patrol',items:[],history:{},status:'done',count:30,hotbar:{basic:true,potion:true},chapter:1,journal:j};
 p.level=29;p.xp=xpToNextLevel(29)-1;
 setFirstJob(job);p.equipment={weapon,armor:false};p.directKeys=true;
 initJobState();initializeStats();restoreCharacterQuickbar();
 p.hp=maxHP();p.mp=maxMP();p.potions=65;
 p.map=Story.ids[key];p.story.place=key;
 p.coins=700;p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,mixed_potion:65},visited:{windhaven:true},until:{}};
 loadMap(p.map);StoryLedger.session(p,0);save();
}
function state(){
 const a=advancementSkills(),all=jobSkillIds(),id50=a.find(id=>JOB_SKILLS[id].min===50);
 const info=id=>{
  const d=JOB_SKILLS[id],key=keyboardControl(id),code=Object.values(bindings).find(k=>k&&controlOnKey(k)===key);
  return {id,r:p.jobSkills[id]||0,l:d.min,m:d.max,quest:!!d.questOnly,free:!!d.freeSP,t:d.type,key,code,bindable:Object.hasOwn(DEFAULT_BINDINGS,key)};
 };
 return {job:p.job,lv:p.level,xp:p.xp,id:p.secondJob,weapon:p.equipment?.weapon,atk:equippedWeapon()?.atk,sp:jobPoints(),sp2:advancementPoints(),max:jobControlCount,loc:MAPS[p.map].storyId,m:menuOpen,skills:all.map(info),adv:a.map(info),id50,mp:maxMP()};
}
function invest({target,limit=100,order,roundRobin=true}){
 if(!LeafWindows.has('skills')||skillTab!==target)throw Error('wrong menu '+menuOpen+' '+skillTab);
 const ids=order||(target==='advancement'?advancementSkills():JOBS[p.job].skills);
 const pool=()=>target==='advancement'?advancementPoints():jobPoints();
 const changes=[];let pass;
 do{
  pass=0;
  for(const id of ids){
   const current=p.jobSkills[id]||0,d=JOB_SKILLS[id],before=pool(),button=document.querySelector('#jobcard-'+id+' button.invest-button');
   if(!button||!button.getClientRects().length)throw Error('missing card '+id);
   const ok=!d.questOnly&&current<d.max&&p.level>=qiRequiredLevel(id,current+1)&&(before>0||d.freeSP);
   if(button.disabled===!!ok)throw Error('invest availability '+id+' '+current+' '+p.level+' '+before);
   if(ok&&changes.length<limit){
    button.click();
    if(p.jobSkills[id]!==current+1||pool()!==before-+!d.freeSP)throw Error('SP mismatch '+id+' '+current+' '+p.jobSkills[id]+' '+before+' '+pool());
    changes.push(id);pass++;
   }
  }
 }while(pass&&changes.length<limit&&roundRobin);
 return changes;
}
const xp=n=>{while(p.level<n){const old=p.level;gainXP(xpToNextLevel(p.level)-p.xp);if(old+1!==p.level)throw Error('level blocked '+old)}};
async function test(browser,url,{job,id}){
 const page=await browser.newPage({viewport:{width:1138,height:640}}),errors=[];
 page.on('pageerror',e=>{errors.push(String(e));console.error(id,'JSERROR',e.message,e.stack?.slice(0,190))});
 page.on('response',r=>{if(r.status()>399&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
 page.setDefaultTimeout(30000);
 const read=(fn,v)=>page.evaluate(fn,v),wait=n=>page.waitForTimeout(n),press=(code='Space')=>page.keyboard.press(code,{delay:23});
 const stable=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await stable();await wait(250);
 }
 async function open(target='advancement'){
  await press('KeyK');await page.waitForFunction(()=>LeafWindows.has('skills'));
  const el=target==='job'?'#tabJob':'#tabQigong';
  if(!await page.locator(el).isVisible())throw Error('tab missing '+target);
  await page.click(el);
 }
 async function close(){
  await press('Escape');await page.waitForFunction(()=>!LeafWindows.has('skills'));await stable();await wait(130);
 }
 async function interact(x){
  await read(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()},x);await wait(190);
  await press();await wait(155);
  for(let n=0;n<42;n++){
   const s=await read(()=>({talk:StoryDialogue.active()||!!document.querySelector('.ls-crossroads'),done:!StoryEvents.active()&&!Story.paused,menu:menuOpen}));
   if(s.menu==='secondJob'||s.done&&!s.talk)break;
   if(s.talk)await press();await wait(125);
  }
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await read(prep,{job,weapon:weapons[job]});await stable();await reload();
  assert.equal((await read(state)).sp,60);
  await interact(1440);await stable();
  assert(!await read(()=>LeafJobChapters.promotionReady()),'Lv29 must wait');

  const base=await read(()=>JOBS[p.job].skills);assert.equal(base.length,6);
  await open('job');assert.equal((await read(invest,{target:'job',order:base})).length,60);await close();
  await read(xp,30);assert.equal((await read(state)).sp,0);
  await open('job');assert.equal((await read(invest,{target:'job',order:base})).length,0);
  if(job==='warrior'){
   await page.click('#jobcard-vitality h3');
   const refunds=page.locator('#skillsPanel .ls-refund:visible');
   if(!await refunds.count())throw Error('no SP recovery for a Lv.30 player with 60 points spent');
   await refunds.click();
   const [rank,health,max] = await read(()=>[p.jobSkills.vitality,p.hp,maxHP()]);
   assert.equal(rank,9);assert.equal(health,max);
   assert.equal(await read(()=>jobPoints()),1);
   await page.click('#jobcard-vitality .invest-button');
   assert.equal(await read(()=>p.jobSkills.vitality),10);
   console.log('REFUND',id,rank,health,max);
  }
  await close();
  await interact(1440);
  assert.equal(await read(()=>menuOpen),'secondJob');
  await page.click('#choose'+({qigong:'Qi',elementalMaster:'Elemental'}[id]||id[0].toUpperCase()+id.slice(1)));
  await page.waitForFunction(id=>p.secondJob===id&&MAPS[p.map].storyId==='finale_0_0',id,{timeout:30000});await stable();await wait(180);
  const start=await read(state);
  assert.equal(start.lv,30);assert.equal(start.id,id);assert.equal(start.job,job);
  assert.equal(start.sp,0);assert.equal(start.sp2,1);assert(start.atk);
  assert(start.adv.every(r=>!r.r||r.t!=='active'||r.code),'Missing starter key');
  await open();assert.equal((await read(invest,{target:'advancement'})).length,1);await close();
  await read(xp,49);assert.equal((await read(state)).sp2,57);
  await open();await read(invest,{target:'advancement'});await close();
  const mid=await read(state);assert.equal(mid.sp2,0);assert.equal(mid.adv.find(s=>s.id===start.id50).r,0);
  await read(xp,50);await open();
  const high=mid.adv.find(s=>s.id===start.id50);
  const purchased=await read(invest,{target:'advancement',order:[high.id]});
  assert.equal(purchased.length,+!high.quest);await close();
  if(high.quest){
   await read(()=>{
    const j=p.story.journal,f=j.finale;
    f.chapter=4;
    while(f.books.length<5)f.books.push({step:0,first:0,last:0,clues:[],boss:0});
    for(const b of f.books.slice(0,4))Object.assign(b,{step:6,boss:1});
    loadMap(Story.ids.finale_4_0);
   });await stable();await interact(1190);await stable();
   assert.equal(await read(id=>p.story.journal.mastery?.[id],high.id),0,'mastery accepted');
   for(let attempt=0;attempt<4;attempt++){
    await read(()=>loadMap(Story.ids.finale_4_1));await stable();
    const result=await read(id=>{
     const j=p.story.journal;
     for(const m of mobs){
      if(!m.alive||!m.finale||m.finaleBoss||j.mastery[id]===20)continue;
      for(let n=0;n<70&&m.alive;n++)damageMob(m,'basic',1,damage('basic'),0,false);
     }
     return [j.mastery[id],mobs.length,p.level];
    },high.id);
    console.log('FIELD',id,result);
    if(result[0]===20)break;
   }
   assert.equal(await read(id=>p.story.journal.mastery[id],high.id),20);
   await read(()=>loadMap(Story.ids.finale_4_0));await stable();
   await interact(1190);await stable();
   assert.equal(await read(id=>p.jobSkills[id],high.id),1,'mastery learned');
  }
  await open();
  await page.click('#jobcard-'+high.id+' h3');
  await page.click('#skillsPanel .ls-bind:visible');
  const code=await read(()=>['KeyH','KeyW','KeyU','KeyL','KeyC','KeyJ'].find(k=>!controlOnKey(k)));
  assert(code);await press(code);await wait(120);
  const key=await read(id=>bindings[keyboardControl(id)],high.id);
  assert.equal(key,code,'bind '+high.id);
  const mana=await read(id=>[maxMP(),JOB_SKILLS[id].mp],high.id);
  assert(mana[0]>=mana[1],'insufficient max MP for Lv.50 skill');
  await close();
  await read(xp,60);await open();await read(invest,{target:'advancement'});await close();
  const end=await read(state);assert.equal(end.lv,60);
  assert(end.adv.every(r=>r.t!=='active'||r.bindable),'missing keyboard control');
  assert.equal(end.sp2,0);assert(end.adv.every(r=>r.r===r.m),'not maxed');
  await reload();const back=await read(state);assert.deepEqual(back,end,'save mismatch');assert.deepEqual(errors,[]);console.log('PASS',id,high.id,key,end.weapon);
 }catch(e){
  console.error('FAIL',id,e.stack.slice(0,370),JSON.stringify(await read(()=>[menuOpen,p.level,p.job,p.secondJob,p.map,MAPS[p.map]?.storyId,Story.paused,StoryEvents.active(),StoryDialogue.active(),p.x,p.story.journal?.mastery]).catch(()=>{})));
  if(e.message==='save mismatch')console.error('SAVE',id,JSON.stringify(e.actual).slice(0,1150));
  return 1;
 }finally{await page.close()}
}
async function main(){
 const server=await serve();const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--no-sandbox']});
 try{
  const page=await browser.newPage();await page.goto(server.url,{waitUntil:'domcontentloaded'});
  const all=await page.evaluate(()=>['warrior','mage','archer','fighter'].flatMap(job=>Object.keys(JOBS[job].advancements).map(id=>({job,id}))));
  await page.close();assert.equal(all.length,13);
  const list=process.argv.length>2?all.filter(q=>process.argv.slice(2).includes(q.id)):all;
  assert(list.length,'No matching second jobs');
  let fails=0;const workers=Number(process.env.WORKERS||1);
  await Promise.all(Array.from({length:workers},async()=>{while(list.length){const q=list.shift();if(await test(browser,server.url,q)){fails++;if(process.env.STOP)break}}}));
  if(fails)process.exitCode=1;
 }finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
