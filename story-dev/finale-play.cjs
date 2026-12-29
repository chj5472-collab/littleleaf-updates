'use strict';
// Attach to a real save after second promotion. No fixture, game-state writes, virtual clock,
// developer menu or scripted game API calls. Only the browser keyboard and pointer drive play.
// require('./finale-play.cjs').continueFinale(page, 'archer', {output:'reports/archer'})
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');

function observe(){
 const m=MAPS[p.map],f=m?.finale,j=p.story?.journal?.finale,c=j?.chapter,b=j?.books?.[c];
 const bindingsBySkill={},hotkeys={};
 for(const code of Object.values(bindings)){
  if(!code)continue;
  const control=controlOnKey(code);
  if(control)hotkeys[control]=code;
 }
 for(const [i,id] of activeJobSkills().entries()){
  const def=JOB_SKILLS[id];
  if(p.jobSkills?.[id]&&hotkeys['job'+(i+1)]&&!(jobCooldowns[id]>0)&&p.mp>=(def.mp||0))
   bindingsBySkill[id]=hotkeys['job'+(i+1)];
 }
 return {
  name:custom.name,slot:activeCharacterSlot,job:p.job,second:p.secondJob,level:p.level,xp:p.xp,
  hp:p.hp,mp:p.mp,max:maxHP(),maxMP:maxMP(),potions:p.potions,coins:p.coins,kills:p.kills||0,
  area:m?.storyId,region:f?.chapter,stage:f?.stage,width:m?.width,ground:GROUND,x:p.x,y:p.y,vy:p.vy,dir:p.dir,
  action:action?.kind,cool,chapter:c,step:b?.step,first:b?.first,last:b?.last,boss:b?.boss,
  seals:b?.seals,posted:b?.posted,clues:b?.clues,trail:b?.trail,response:b?.response,ended:!!j?.ended,
  books:j?.books?.map(a=>({step:a.step,boss:a.boss,posted:!!a.posted,response:a.response})),
  spring:p.story?.springs?.last,stats:availableStats(),sp:advancementPoints(),basicSP:jobPoints(),
  loaded:started&&!window.leafLoading,paused:Story.paused,menu:menuOpen||['skills','inventory','equipment','codex'].find(t=>window.LeafWindows?.has(t)),
  investigation:!!document.querySelector('#ll-episode[open]'),dialog:StoryDialogue.active(),scene:StoryEvents.active(),choice:!!document.querySelector('.ls-crossroads button'),
  credits:!!document.querySelector('#lastleaf-credits')&&Number(document.querySelector('#lastleaf-credits').style.opacity)>.7,
  shop:!!document.querySelector('.lm-market')?.getClientRects().length,
  hotkeys,bindingsBySkill,
  ledges:m?.platforms?.filter(a=>a.y>GROUND-140).slice(0,3).map(a=>[a.x+a.w/2,a.y]),
  enemies:mobs.filter(a=>a.finale&&a.alive&&a.hp>0&&a.base===GROUND).map(a=>({
   x:a.x,hp:Math.ceil(a.hp),boss:!!a.finaleBoss,warning:a.warn&&{t:a.warn.t,zones:a.warn.zones}
  })),
  textbox:document.querySelector('#toast')?.textContent
 };
}
const compact=s=>{
 const {hotkeys,bindingsBySkill,enemies,ledges,...rest}=s;
 return {...rest,x:Math.round(s.x),y:Math.round(s.y),bossHP:enemies.find(m=>m.boss)?.hp};
};
const priorities={
 warrior:['crossfire','soulHarvest','shadowBlade','abyssGrasp','deathRoar','spectralCavalry','abyssJudgment','doubleAttack','ironGuard','earthQuake'],
 archer:['shadowEnchant','blackShade','spiralVolley','abyssPiercer','crowStrike','moonHunt','twinShot','piercingShot','arrowRain','keenEye'],
 mage:['druidLinkBeam','druidThorn','druidBond','druidRain','druidSun','magicBolt','wisdom','fireball','frostNova'],
 fighter:['qiWave','innerQi','qiVolley','energyPalm','qiVortex','qiCycle','qiDragon','spiritBomb','fistChain','solidBody','galeKick','skybreaker']
};
const attacks={
 warrior:['ironGuard','crossfire','abyssJudgment','deathRoar','spectralCavalry','shadowBlade','earthQuake','doubleAttack'],
 archer:['shadowEnchant','keenEye','moonHunt','crowStrike','arrowRain','piercingShot','spiralVolley','twinShot'],
 mage:['druidSun','druidRain','druidLinkBeam','druidThorn','fireball','frostNova','magicBolt'],
 fighter:['qiDragon','energyPalm','qiWave','qiVolley','qiVortex','skybreaker','fistChain']
};
async function selectSlot(page,index,expected){
 assert(Number.isInteger(index)&&index>=0,'A real save slot index is required');
 await page.locator('#titleStart').click({timeout:30000});
 const card=page.locator('#slotList .save-slot').nth(index);
 await card.waitFor({state:'visible',timeout:30000});
 const strong=card.locator('strong');
 assert(await strong.count(),'Requested slot is empty');
 if(expected)assert.equal((await strong.innerText()).trim(),expected,'Character name changed');
 await card.click();await page.locator('#enterSlot').click();
 await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:60000});
}

async function continueFinale(page,job,options={}){
 const output=path.resolve(options.output||process.env.OUTPUT||'finale-run');
 const timeout=Number(options.timeoutMs??process.env.FINALE_TIMEOUT_MS??0);
 const start=Date.now(),elapsed=()=>Date.now()-start;
 fs.mkdirSync(output,{recursive:true});
 const errors=[],pictures=new Set();
 const wait=ms=>page.waitForTimeout(ms),press=code=>page.keyboard.press(code);
 const log=(event,data={})=>{
  const line=JSON.stringify({at:elapsed(),event,...data});
  fs.appendFileSync(path.join(output,'finale.jsonl'),line+'\n');
  if(event!=='sample')console.log(line);
 };
 const failure=e=>{errors.push(e.message);log('pageerror',{message:e.stack?.slice(0,950)||e.message})};
 page.on('pageerror',failure);
 const photo=async tag=>{
  if(pictures.has(tag))return;
  await page.screenshot({path:path.join(output,tag+'.jpg'),type:'jpeg',quality:78,timeout:15000});pictures.add(tag);
 };
 const read=()=>page.evaluate(observe);
 const hold=async(code,ms)=>{
  await page.keyboard.down(code);
  try{await wait(ms)}finally{await page.keyboard.up(code)}
 };
 const tap=async(code,ms=160)=>{await press(code);await wait(ms)};
 const visible=sel=>page.locator(sel+':visible').first();
 const click=async sel=>{await visible(sel).click({timeout:4500});await wait(160)};
 let lastPotion=-Infinity,lastAttack=-Infinity,lastJump=-Infinity,lastMark='',changed=0,stageName='',stageTime=0;
 let lastBuy=-9000,stockRequested=false,lastStockKills=0,stockAttempted='',upgraded='',sampleAt=-1e4,character,lastSeen,creditsSeen=false;
 let lastSavedStage='',lastLevel=0,unstick=0;
 const act=async(s,x,code='Space',radius=32)=>{
  if(Math.abs(s.vy)>.01)return wait(100);
  if(Math.abs(s.y-s.ground)>2)return tap('ArrowDown',270);
  const dx=x-s.x;
  if(Math.abs(dx)>radius){
   if(s.stage>0&&s.stage<4&&Math.abs(dx)>290&&s.enemies.some(e=>Math.sign(dx)*(e.x-s.x)>10&&Math.sign(dx)*(e.x-s.x)<170)){
    const dir=dx>0?'ArrowRight':'ArrowLeft';
    await page.keyboard.down(dir);try{await press('ArrowUp');await wait(740)}finally{await page.keyboard.up(dir)}
    return;
   }
   const dir=dx>0?'ArrowRight':'ArrowLeft';
   return hold(dir,Math.min(580,Math.max(50,Math.abs(dx)*3.1)));
  }
  if(code)return tap(code,240);
 };
 async function invest(s){
  const label=s.job+'-'+s.level;
  if(upgraded===label)return;
  if(s.stats>0){
   await tap(s.hotkeys.equipment||'KeyO',320);
   const all=visible('.stat-board-header .invest-button:enabled');
   if(await all.count()){await all.click({timeout:3000});await wait(170)}
   await tap('Escape',260);
  }
  if(s.sp>0||s.basicSP>0){
   await tap(s.hotkeys.skills||'KeyK',330);
   for(const [selector,points] of [['#tabJob',s.basicSP],['#tabQigong',s.sp]]){
    if(!points||!await visible(selector).count())continue;
    await click(selector);
    for(let n=0;n<points;n++){
     const names=await page.locator('#jobCards [id^="jobcard-"]:visible:has(.invest-button:enabled)').evaluateAll(nodes=>nodes.map(node=>node.id.slice(8)));
     const id=priorities[s.job].find(key=>names.includes(key))||names[0];
     if(!id)break;
     await click('#jobcard-'+id+' .invest-button:enabled');
    }
   }
   await tap('Escape',260);
  }
  upgraded=label;
  const after=await read();
  log('investment',{level:s.level,stats:s.stats-after.stats,sp:s.sp+s.basicSP-after.sp-after.basicSP,available:Object.keys(after.bindingsBySkill)});
 }
 async function shopping(s){
  if(!stockRequested||s.potions>=160||s.coins<8){
   stockRequested=false;
   if(await visible('.ll-shop-head button:last-child').count())return click('.ll-shop-head button:last-child');
   return tap('Escape');
  }
  const input=visible('.lm-count');
  if(await input.count()){
   const max=Number(await input.getAttribute('max'));
   const n=Math.min(max,160-s.potions,Math.floor(s.coins/8));
   if(!(n>0)){stockRequested=false;return tap('Escape')}
   await input.click();await press('Control+a');await page.keyboard.type(String(n));
   await click('.lm-confirm');stockRequested=false;log('purchase',{amount:n});return;
  }
  const buy=page.locator('.lm-buy:visible').filter({hasText:'혼합 물약'}).first();
  if(!await buy.count()){stockRequested=false;return tap('Escape')}
  await buy.click();await wait(220);
 }
 async function fight(s){
  const target=s.enemies.sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
  if(!target)return wait(240);
  const dx=target.x-s.x,dist=Math.abs(dx),ranged=s.job==='archer'||s.job==='mage';
  const dir=dx>0?'ArrowRight':'ArrowLeft';
  // Normal jumps clear the height test on all seven telegraphed attacks.
  const imminent=s.enemies.some(m=>m.warning&&m.warning.t>.10&&m.warning.t<.59&&
   m.warning.zones.some(([x,r])=>Math.abs(x-s.x)<r+8));
  if(imminent&&s.y===s.ground&&Math.abs(s.vy)<.01&&elapsed()-lastJump>620){
   await press('ArrowUp');lastJump=elapsed();return wait(80);
  }
  if(s.y!==s.ground&&Math.abs(s.vy)<.01)return tap('ArrowDown',230);
  if(dist>(ranged?(s.coins<400&&s.potions<15?72:247):64)){
   await page.keyboard.down('KeyZ');
   try{await hold(dir,Math.min(target.boss?255:455,Math.max(55,(dist-(ranged&&s.coins>=400?205:45))*3.2)))}
   finally{await page.keyboard.up('KeyZ')}
   return;
  }
  if(dx*s.dir<0&&!s.action)return hold(dir,60);
  const ability=attacks[s.job].find(id=>s.bindingsBySkill[id]);
  if(!s.action&&s.cool<=0&&ability&&elapsed()-lastAttack>360){
   await press(s.bindingsBySkill[ability]);lastAttack=elapsed();await wait(60);
  }
  await press('KeyZ');
  await hold(s.hotkeys.basic||'KeyX',target.boss?102:178);
 }
 function checkpoint(s){
  const b=s.enemies.find(m=>m.boss);
  const tag=[s.area,s.level,s.chapter,s.step].join('/');
  if(stageName!==tag){
   log('stage',{stage:tag,previousMs:elapsed()-stageTime,xp:s.xp,kills:s.kills,hp:s.hp,potions:s.potions});
   stageName=tag;stageTime=elapsed();
  }
  const signature=[s.chapter,s.step,s.first,s.last,s.level,s.xp,s.seals?.length,s.clues?.length,s.kills,s.posted,s.ended].join('/');
  if(signature!==lastMark){
   lastMark=signature;changed=elapsed();unstick=0;
  }
  if(b&&(!lastSeen?.enemies?.[0]?.boss||lastSeen.enemies[0].hp>b.hp))changed=elapsed();
  if(elapsed()-sampleAt>30000){
   log('sample',compact(s));sampleAt=elapsed();
  }
  if(elapsed()-changed>180000)throw Error('No quest, level or combat progress for 180 seconds at '+tag);
  if(lastLevel>s.level)throw Error('Unexpected level loss');
  lastLevel=s.level;
  lastSeen=s;
 }
 async function navigate(s){
  if(s.investigation){await require('./episode-play.cjs').play(page,s.chapter,s.books?.[3]?.response);log('investigation',{chapter:s.chapter});return wait(250)}
  if(s.choice){
   const decision=s.chapter%2;
   await wait(370);
   await page.locator('.ls-crossroads button').nth(decision).click({timeout:5000});
   log('choice',{chapter:s.chapter,decision});return wait(330);
  }
  if(s.credits){creditsSeen=true;await photo('ending-credits')}
  if(s.dialog)return tap('Space',165);
  if(s.shop){log('shop',{requested:stockRequested,stock:s.potions,money:s.coins});return shopping(s)}
  if(s.scene||s.paused)return wait(140);
  if(s.menu)return tap('Escape',260);
  if(s.stage==null||s.chapter==null)return wait(200);
  if(elapsed()-changed>75000&&unstick===0){
   unstick++;await photo('slow-'+s.chapter+'-'+s.step);log('slow',compact(s));
  }
  if((s.hp<s.max*.82||s.mp<Math.min(68,s.maxMP*.35))&&s.potions>0&&elapsed()-lastPotion>390){
   await press(s.hotkeys.potion||'Digit1');lastPotion=elapsed();
  }
  if(!s.stage){
   if(s.region!==s.chapter)return act(s,1340);
   if(!s.step)return act(s,650);
   if(s.step<5&&!s.posted&&s.seals?.length===3)return act(s,850);
   if(s.step===5){
    if(!s.posted&&s.seals?.length===3)return act(s,850);
    return act(s,650);
   }
   if(s.step===1&&!s.seals)return act(s,850);
   if(s.spring!=='spring_'+s.area||s.hp<s.max*.9)return act(s,1040);
   if(upgraded!==s.job+'-'+s.level)return invest(s);
   if(s.potions<20&&s.coins>=8&&stockAttempted===s.area&&(s.kills>lastStockKills||s.potions===0&&elapsed()-lastBuy>8000))stockAttempted='';
   if(s.potions<105&&s.coins>=8&&stockAttempted!==s.area){
    if(Math.abs(s.x-1530)<=32&&Math.abs(s.y-s.ground)<=2&&Math.abs(s.vy)<=.01){lastBuy=elapsed();log('visit',{x:s.x,hp:s.hp,level:s.level,coins:s.coins});stockRequested=true;stockAttempted=s.area;lastStockKills=s.kills}
    return act(s,1530);
   }
   return act(s,s.width-150,'ArrowDown');
  }
  if(s.stage===4){
   if(s.step===5&&s.boss)return act(s,760);
   if(!s.enemies.length)return act(s,150,'ArrowDown');
   await photo('keeper-'+(s.chapter+1));
   return fight(s);
  }
  if(s.stage===1&&s.step>1&&s.potions<12){
   if(s.coins>=320||s.hp<s.max*.32&&s.coins>=48)return act(s,150,'ArrowDown');
   return fight(s);
  }
  if(s.stage===1&&s.step===1)return fight(s);
  if(s.stage===2&&s.step===2){
   if(s.seals&&s.seals.length<3){
    const idx=[0,1,2].find(i=>!s.seals.includes(i)),[x,y]=s.ledges[idx];
    if(Math.abs(s.vy)>.01)return wait(85);
    if(Math.abs(s.x-x)<65&&Math.abs(s.y-y)<16)return tap('Space',215);
    if(Math.abs(s.y-s.ground)>2)return tap('ArrowDown',260);
    if(Math.abs(s.x-x)>30)return act(s,x,null,30);
    return tap('ArrowUp',400);
   }
   if((s.trail?.[2]||0)<40)return fight(s);
   const clue=[0,1,2].find(i=>!s.clues.includes(i));
   if(clue!=null)return act(s,[740,1590,2430][clue]);
  }
  if(s.stage===3&&(s.step===3||s.step===4&&s.level<35+5*s.chapter))return fight(s);
  return act(s,s.width-150,'ArrowDown');
 }
 try{
  await page.waitForFunction(()=>started&&p.level>=30&&p.secondJob&&p.story?.journal?.finale&&!window.leafLoading,null,{timeout:60000});
  character=await read();
  assert.equal(character.job,job);assert(priorities[job]);assert(character.slot!=null&&character.second);
  assert(!character.ended,'This slot already completed the ending');
  log('start',{startedAt:new Date(start).toISOString(),...compact(character)});
  while(true){
   if(timeout>0&&elapsed()>timeout)throw Error('Finale play time limit reached');
   if(errors.length)throw Error(errors[0]);
   const s=await read();
   assert.equal(s.slot,character.slot);assert.equal(s.job,job);assert.equal(s.second,character.second);
   checkpoint(s);
   if(!s.loaded){await wait(120);continue}
   if(s.ended&&!s.paused&&!s.scene&&!s.dialog)break;
   if(s.stage===0&&!s.paused&&lastSavedStage!==s.area){
    await photo('town-'+(s.region+1));lastSavedStage=s.area;
   }
   await navigate(s);await wait(48);
  }
  const before=await read();
  await photo('ending-complete');
  assert.equal(before.level,60);assert.equal(before.books.length,6);
  for(const [i,b] of before.books.entries()){
   assert.equal(b.step,6);assert(b.boss>0);assert.equal(b.response,character.books[i]?.response??i%2);assert.equal(b.posted,true);
  }
  assert(creditsSeen,'Ending credits did not appear');
  await wait(800);await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  await selectSlot(page,before.slot,before.name);
  await page.waitForFunction(()=>p.story?.journal?.finale?.ended&&!window.leafLoading,null,{timeout:30000});
  const after=await read();
  for(const property of ['slot','name','level','job','second','area','chapter','ended','books','xp','coins','kills'])
   assert.deepEqual(after[property],before[property],'Reload mismatch for '+property);
  await photo('ending-reloaded');
  assert.equal(errors.length,0,errors[0]);
  const result={elapsedMs:elapsed(),level:after.level,job,second:after.second,creditsSeen,ended:after.ended,reloaded:true,books:after.books};
  log('complete',result);return result;
 }catch(e){
  log('failed',{message:e.message,last:lastSeen&&compact(lastSeen)});
  await photo('failure').catch(()=>{});throw e;
 }finally{page.off('pageerror',failure)}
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
