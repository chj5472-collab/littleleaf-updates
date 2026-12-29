'use strict';
// Accelerated progression QA for an existing TEST slot. This advances and saves that slot.
// Real controls for all quest actions, portals, skip prompts, investigations and the ending.
// Test assists only: reposition within this map, protect the avatar, grant missing XP,
// prefill patrol points and settle a live enemy through the game's normal kill handler.
// Not a combat, travel-time, loot-rate or play-time measurement.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const episodes=require('./episode-play.cjs');

async function selectSlot(page,index,expected){
 assert(Number.isInteger(index)&&index>=0,'A real save slot index is required');
 await page.locator('#titleStart').click({timeout:48000});
 const card=page.locator('#slotList .save-slot').nth(index);
 await card.waitFor({state:'visible',timeout:48000});
 const strong=card.locator('strong');
 assert(await strong.count(),'Requested slot is empty');
 if(expected)assert.equal((await strong.innerText()).trim(),expected,'Character name changed');
 await card.click();await page.locator('#enterSlot').click();
 await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:60000});
}

// Keep the same promotion, story and receipts. Never install a player, alter a
// step/response or call loadMap, save or a scene's outcome callback from the driver.
function observe(){
 const map=MAPS[p.map],f=map?.finale,j=p.story?.journal,s=j?.finale,c=s?.chapter,b=s?.books?.[c];
 const room=f?.passage?window.LeafPassage?.state():null;
 const prompt=document.querySelector('.ls-crossroads'),credits=document.getElementById('lastleaf-credits');
 const labels=prompt?[...prompt.querySelectorAll('button')].map(el=>el.textContent):null;
 return {
  slot:activeCharacterSlot,name:custom.name,job:p.job,second:p.secondJob,level:p.level,xp:p.xp,
  hp:p.hp,kills:p.kills||0,coins:p.coins,area:map?.storyId,stage:f?.stage,region:f?.chapter,
  chapter:c,step:b?.step,first:b?.first,last:b?.last,boss:b?.boss,posted:!!b?.posted,
  seals:b?.seals,clues:b?.clues,response:b?.response,passage:b?.passage?.status,
  phase:room?.phase,locked:room?.locked,ended:!!s?.ended,spring:p.story?.springs?.last,
  bossAlive:mobs.some(m=>m.finaleBoss&&m.alive),loaded:started&&!window.leafLoading,
  paused:Story.paused,dialog:StoryDialogue.active(),scene:StoryEvents.active(),menu:menuOpen,
  choice:labels,episode:!!document.querySelector('#ll-episode[open]'),previous:s?.books?.[3]?.response,
  credits:!!credits&&Number(credits.style.opacity)>.7,
  toast:document.getElementById('toast')?.textContent?.slice(0,110)
 };
}
function receipts(){
 const j=p.story.journal,books=j.finale.books;
 const previous={arrived:j.windhaven?.arrivedJob,patrol:j.windhaven?.patrol?.stage,harvest:j.harvest?.i,
  roads:Object.fromEntries(Object.entries(j.pilgrimage||{}).map(([k,v])=>[k,v?.step])),
  history:Object.keys(p.story.history||{}).sort()};
 const records=books.map(b=>({step:b.step,boss:b.boss,first:b.first,last:b.last,
  clues:b.clues,seals:b.seals,posted:!!b.posted,response:b.response,passage:b.passage?.status,won:b.episode?.won}));
 const saved=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot)));
 return {previous,books:records,stored:saved?.p?.story?.journal?.finale,
  storedName:saved?.custom?.name,storedLevel:saved?.p?.level,storedSecond:saved?.p?.secondJob};
}
function locate({area,point}){
 const map=MAPS[p.map];
 if(map.storyId!==area||!started||window.leafLoading||Story.paused||menuOpen||p.hp<=0)
  throw Error('Not ready at '+area+' / '+point);
 let x=point,y=GROUND;
 if(point==='right')x=map.width-150;
 if(typeof point==='string'&&point.startsWith('seal')){
  const ledge=map.platforms.filter(a=>a.y>GROUND-140)[Number(point.slice(4))];
  if(!ledge)throw Error('Missing ledge at '+area);
  x=ledge.x+ledge.w/2;y=ledge.y;
 }
 if(!Number.isFinite(x)||x<0||x>map.width)throw Error('Bad coordinate '+point);
 if(typeof TerrainTraversal!=='undefined')TerrainTraversal.detach();
 Object.assign(p,{x,y,vx:0,vy:0,dir:1,onGround:true});
 immune=Math.max(immune,3);cam=cameraForPlayer();
}
function assist({area,stage,chapter}){
 const map=MAPS[p.map],arc=p.story.journal.finale,b=arc.books[chapter];
 if(arc.chapter!==chapter||map.storyId!==area||map.finale.chapter!==chapter||
    map.finale.stage!==stage||!started||window.leafLoading||Story.paused||menuOpen||p.hp<=0)
  throw Error('Unexpected state for assisted transition in '+area);
 const target=30+5*chapter+[0,2,3,5,5][stage];
 const from=p.level,previous=b.step;
 let amount=0,points=0;
 if((stage===1||stage===3||stage===4)&&previous===stage){
  const boss=stage===4;
  const m=mobs.find(f=>f.finale&&f.alive&&!f.paid&&!f.passage&&!f.deep&&!!f.finaleBoss===boss&&!f.echo);
  if(!m)throw Error('Missing live enemy at '+area);
  if(!boss){
   const k=stage===1?'first':'last',n=LeafFinale.goal(chapter,stage);
   if(!Number.isInteger(n)||!(b[k]>=0&&b[k]<n))throw Error('Invalid patrol at '+area);
   points=n-1-b[k];b[k]+=points;
  }
  m.hp=0;m.alive=false;LeafFinale.killed(m);
  if(!m.paid||b.step!==previous+1||boss&&b.boss<1)throw Error('Uncredited final enemy in '+area);
 }else if(!(stage===2&&previous===3||stage===3&&previous===4)){
  throw Error('Wrong step '+previous+' at '+area);
 }
 if(p.level<target){
  amount=-(p.xp||0);
  for(let level=p.level;level<target;level++)amount+=xpToNextLevel(level);
  if(!(amount>0&&Number.isFinite(amount)))throw Error('Bad level budget');
  gainXP(amount);
  if(p.level!==target)throw Error('XP grant failed in '+area);
 }
 return {area,previous,step:b.step,points,from,amount,level:p.level,boss:b.boss};
}

async function continueFinale(page,job,options={}){
 const output=path.resolve(options.output||process.env.OUTPUT||'finale-run');
 const timeout=Number(options.timeoutMs??process.env.FINALE_TIMEOUT_MS??900000);
 const start=Date.now(),elapsed=()=>Date.now()-start;
 fs.mkdirSync(output,{recursive:true});
 const errors=[],pictures=new Set(),decisions=new Map();
 const wait=n=>page.waitForTimeout(n),press=code=>page.keyboard.press(code,{delay:22});
 const read=()=>page.evaluate(observe),records=()=>page.evaluate(receipts);
 const log=(event,data={},print=false)=>{
  const line=JSON.stringify({at:elapsed(),event,...data});
  fs.appendFileSync(path.join(output,'finale.jsonl'),line+'\n');
  if(print)console.log(line);
 };
 const trap=e=>{errors.push(e.message);log('pageerror',{message:e.stack?.slice(0,700)||e.message},true)};
 page.on('pageerror',trap);
 const photo=async tag=>{
  if(pictures.has(tag))return;
  await page.screenshot({path:path.join(output,tag+'.jpg'),type:'jpeg',quality:75,timeout:15000});pictures.add(tag);
 };
 const earlier=(a,b)=>{
  for(const k of ['arrived','patrol','harvest','roads'])assert.deepEqual(b[k],a[k],'Previous job changed: '+k);
  for(const key of a.history)assert(b.history.includes(key),'Missing history: '+key);
 };
 let baseline,last,character,creditsSeen=false,portals=0,assistCount=0,choiceCount=0,inputs=0;
 let mark='',changed=0,reported=-1;
 const same=s=>{
  for(const prop of ['slot','name','job','second'])assert.equal(s[prop],character[prop],'Identity changed: '+prop);
 };
 const act=async(s,point,code='Space',to=null)=>{
  await page.evaluate(locate,{area:s.area,point});
  await press(code);inputs++;
  if(to){
   await page.waitForFunction(id=>MAPS[p.map]?.storyId===id&&!window.leafLoading,to,{timeout:48000});
   portals++;
  }else await wait(50);
  log('input',{area:s.area,point,code,to});
 };
 const road=(c,i)=>'finale_'+c+'_'+i;
 const portal=(s,to)=>act(s,'right','ArrowDown',to);
 const grant=async s=>{const a=await page.evaluate(assist,{area:s.area,stage:s.stage,chapter:s.chapter});assistCount++;log('assisted',a)};
 const choose=async s=>{
  assert.equal(s.choice.length,2);
  const skip=s.stage===6;
  if(skip)assert.match(s.choice[1],/건너뛰기/);
  else{assert.equal(s.stage,2);assert.equal(s.step,2);assert.equal(s.clues.length,2)}
  const index=skip?1:s.chapter%2;
  await wait(390); // The panel ignores input for 350 ms after opening.
  if(index)await press('ArrowDown');
  await press('Space');
  await page.locator('.ls-crossroads').waitFor({state:'detached',timeout:4500});
  if(skip){
   await page.waitForFunction(c=>MAPS[p.map].storyId==='finale_'+c+'_2'&&!window.leafLoading&&
    p.story.journal.finale.books[c]?.passage?.status==='skip',s.chapter,{timeout:48000});
  }else{
   decisions.set(s.chapter,index);
   const after=await read();assert.equal(after.response,index);assert.equal(after.step,3);
  }
  choiceCount++;log('choice',{chapter:s.chapter,skip,index});
 };
 async function markReport(c){
  const r=await records(),b=r.books[c],saved=r.stored?.books?.[c];
  assert(b&&saved,'No saved book '+c);
  assert.equal(b.step,6);assert(b.boss>=1);assert.equal(b.posted,true);
  assert.deepEqual([...b.clues].sort(),[0,1,2]);assert.deepEqual([...b.seals].sort(),[0,1,2]);
  assert.equal(b.response,decisions.get(c)??c%2,'Missing story decision');
  assert.equal(b.passage,baseline.books[c]?.passage==='done'?'done':'skip');
  assert.equal(b.won,true);
  for(const k of ['step','boss','posted','response','seals','clues','first','last'])
   assert.deepEqual(saved[k],b[k],'Stored book '+c+' / '+k);
  assert.equal(saved.passage?.status,b.passage);assert.equal(saved.episode?.won,true);
  earlier(baseline.previous,r.previous);
  reported=c;
  log('report',{chapter:c+1,job,level:r.storedLevel,posted:b.posted,choice:b.response,passage:b.passage,boss:b.boss},true);
 }
 async function navigate(s){
  const c=s.chapter;
  if(s.choice)return choose(s);
  if(s.episode){
   assert.equal(s.stage,2);
   const desk=/([첫둘셋])째 자리/.exec(await page.locator('#ll-episode-title').innerText());
   if(desk){
    const i='첫둘셋'.indexOf(desk[1]);
    await require('./letters-keys.cjs').play(page,c,i);
    return log('resident',{chapter:c,i});
   }
   assert.equal(s.step,2);
   await episodes.play(page,c,s.previous,5);
   return log('investigation',{chapter:c});
  }
  if(s.credits&&!creditsSeen){
   creditsSeen=true;await photo('ending-credits');log('credits',{job},true);
  }
  if(s.scene||s.dialog){
   if(c===5&&s.step===5&&s.stage===0){
    // A cinematic skip would settle the ending before the credit roll.
    if(s.dialog)await press('Space');
    return wait(70);
   }
   await press('Escape');return wait(50);
  }
  if(s.menu){await press('Escape');return wait(120)}
  if(s.paused)return wait(60);
  if(s.stage===0){
   if(s.region!==c){
    assert(c>0);return act(s,1340,'Space',road(c,0));
   }
   if(s.step===0)return act(s,650);
   if(!s.posted&&(!s.seals||s.seals.length===3))return act(s,850);
   if(s.step===5){assert(s.posted);return act(s,650)}
   if(s.spring!=='spring_'+s.area)return act(s,1040);
   return portal(s,road(c,1));
  }
  assert.equal(s.region,c);
  if(s.stage===1){
   if(s.step===1)return grant(s);
   const dungeon=s.step===2&&!s.clues.length&&['open','new'].includes(s.passage);
   return portal(s,dungeon?'passage_'+c:road(c,2));
  }
  if(s.stage===6){
   if(!s.phase||s.phase==='intro'||s.locked)return wait(60);
   if(s.phase==='done')return portal(s,road(c,2));
   return act(s,285);
  }
  if(s.stage===2){
   if(!s.posted&&s.seals?.length<3){
    const index=[0,1,2].find(k=>!s.seals.includes(k));
    return act(s,'seal'+index);
   }
   if(s.step===2){
    const i=[0,1,2].find(k=>!s.clues.includes(k));
    assert(i!=null,'Investigation did not advance');
    return act(s,[740,1590,2430][i]);
   }
   if(s.step===3&&s.level<33+c*5)await grant(s);
   return portal(s,road(c,3));
  }
  if(s.stage===3){
   if(s.step===3||s.step===4&&s.level<35+c*5)await grant(s);
   return portal(s,road(c,4));
  }
  if(s.stage===4){
   if(s.step===4){
    if(!s.bossAlive)return wait(70);
    await photo('keeper-'+(c+1));
    return grant(s);
   }
   assert(s.step===5&&s.boss&&!s.bossAlive,'Unexpected guardian state');
   return act(s,760,'Space',road(c,0));
  }
  throw Error('Unexpected area '+s.area);
 }
 try{
  assert(['warrior','archer','mage','fighter'].includes(job),'Unknown first job');
  await page.waitForFunction(()=>started&&p.level>=30&&p.secondJob&&p.story?.journal?.finale&&!window.leafLoading,null,{timeout:60000});
  character=await read();
  assert.equal(character.job,job);assert(Number.isInteger(character.slot)&&character.slot>=0&&character.second);
  assert(!character.ended,'This slot is already complete');
  assert.deepEqual(await page.evaluate(()=>[controlOnKey('Space'),controlOnKey('ArrowDown')]),['talk','dropThrough'],
   'Expected standard conversation and portal keys on this test slot');
  baseline=await records();reported=character.chapter-1;
  baseline.books.forEach((b,c)=>{if(b?.response!=null)decisions.set(c,b.response)});
  log('start',{mode:'accelerated',slot:character.slot,job,second:character.second,level:character.level,area:character.area},true);
  while(true){
   if(timeout>0&&elapsed()>timeout)throw Error('Finale play time limit reached');
   if(errors.length)throw Error(errors[0]);
   const s=last=await read();same(s);
   const key=[s.area,s.chapter,s.step,s.seals?.length,s.clues?.length,s.posted,s.spring,s.phase,s.episode,s.choice?.length,s.ended].join('/');
   if(key!==mark){changed=elapsed();mark=key;log('step',{key,level:s.level})}
   if(elapsed()-changed>45000)throw Error('No progress at '+key);
   if(!s.loaded){await wait(75);continue}
   assert(s.hp>0,'Defeated during assisted run');
   if(s.chapter>reported+1)await markReport(s.chapter-1);
   if(s.ended&&!s.paused&&!s.scene&&!s.dialog){await markReport(5);break}
   if(s.stage===0&&s.region===s.chapter&&!s.paused)await photo('town-'+(s.region+1));
   await navigate(s);
  }
  const before=await read(),r=await records();
  assert(creditsSeen,'Ending credits were not shown');
  assert.equal(before.level,60);assert.equal(before.area,road(5,0));assert.equal(before.chapter,5);
  assert.equal(r.books.length,6);assert(r.books.every(b=>b.step===6&&b.boss>0&&b.posted));
  assert(r.stored?.ended);assert.equal(r.storedLevel,60);
  assert.equal(r.storedName,character.name);assert.equal(r.storedSecond,character.second);
  await photo('ending-complete');
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  await selectSlot(page,before.slot,before.name);
  await page.waitForFunction(()=>p.story?.journal?.finale?.ended&&!window.leafLoading,null,{timeout:48000});
  const after=await read(),restored=await records();same(after);
  for(const k of ['level','area','chapter','ended','xp','coins','kills','spring'])
   assert.deepEqual(after[k],before[k],'Reload mismatch for '+k);
  assert.deepEqual(restored.books,r.books,'Reload mismatch in the six chapter records');
  assert.deepEqual(restored.stored,r.stored,'Stored expedition changed on reload');
  earlier(baseline.previous,restored.previous);
  await photo('ending-reloaded');
  assert.equal(errors.length,0,errors[0]);
  const result={elapsedMs:elapsed(),level:after.level,job,second:after.second,creditsSeen,ended:after.ended,
   reloaded:true,books:restored.books,mode:'accelerated',portals,assistCount,choiceCount,inputs};
  log('complete',result);
  console.log(JSON.stringify({event:'complete',mode:result.mode,slot:after.slot,job,level:60,chapters:r.books.length,
   creditsSeen,reloaded:true,portals,assistCount,choiceCount,elapsedMs:elapsed()}));
  return result;
 }catch(e){
  log('failed',{message:e.message,last:await read().catch(()=>last)},true);
  await photo('failure').catch(()=>{});throw e;
 }finally{page.off('pageerror',trap)}
}
module.exports={continueFinale,selectSlot};
if(require.main===module)(async()=>{
 const profile=process.env.PROFILE;
 if(!profile||!fs.existsSync(profile)||!process.env.GAME)throw Error('Pass GAME and PROFILE for an existing promoted character');
 const {chromium}=require('playwright');
 const browser=await chromium.launchPersistentContext(path.resolve(profile),{
  viewport:{width:1280,height:720},executablePath:process.env.CHROME||undefined,
  args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas']
 });
 try{
  const page=browser.pages()[0]||await browser.newPage();
  await page.goto(pathToFileURL(path.resolve(process.env.GAME,'index.html')).href);
  await selectSlot(page,Number(process.env.SLOT||0));
  await continueFinale(page,process.argv[2]||'warrior');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
