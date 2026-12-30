'use strict';
// Accelerated QA. Same new profile and real UI. Stage nearby coordinates, kills
// and missing XP only. Quest offers, reports and portal keys still use the game.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const role=process.env.LEAF_ROUTE||'mage',label={mage:'마법사',warrior:'전사',fighter:'격투가',archer:'궁수'}[role];
if(!label)throw Error('Unsupported class');
const output=process.env.OUTPUT||path.resolve('first-'+role);
fs.mkdirSync(output,{recursive:true});
async function start(){
 if(!process.env.LEAF_PROFILE||!process.env.OUTPUT)throw Error("Use a separate QA profile and output folder");
 const browser=await chromium.launchPersistentContext(process.env.LEAF_PROFILE||'',{viewport:{width:1280,height:720},executablePath:process.env.CHROME||undefined,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files']});
 try{
 const page=await browser.newPage(),errors=[];
 page.setDefaultTimeout(5000);
 const save=(name,info)=>fs.appendFileSync(path.join(output,name),JSON.stringify(info)+'\n');
 const now=()=>Date.now(),wait=n=>page.waitForTimeout(n),key=k=>page.keyboard.press(k),click=s=>page.click(s),read=fn=>page.evaluate(fn);
 const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k);
 const hold=async(k,ms)=>{await down(k);try{await wait(ms)}finally{await up(k)}};
 const shot=(name='current')=>page.screenshot({path:path.join(output,name+'.png')});
 page.on('pageerror',err=>{errors.push(err.message);console.log(err.stack.slice(0,420));save('errors.jsonl',{at:now(),error:err.stack})});
 if(process.env.LEAF_HTTP==='1'){
  const game=await require('./serve-game.cjs')();process.env.LEAF_TEST_URL=game.url;
  page.on('response',r=>{if(r.status()>=400)console.log('HTTPERR',r.status(),r.url().split('/').slice(3).join('/'))});
 }
 await page.goto(process.env.LEAF_TEST_URL||pathToFileURL(path.resolve(process.env.GAME||'.','index.html')).href);
 await wait(1000);await click('#titleStart');const begin=now();
 await page.waitForSelector('.save-slot');
 if(await page.locator('.save-slot:not(.empty-slot)').count()){
   await click('.save-slot:not(.empty-slot)');await click('#enterSlot');await wait(2500);
   await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:50000});
   const found=await read(()=>[custom.name,activeCharacterSlot,p.level,MAPS[p.map].storyId,p.job,p.secondJob,p.story?.journal?.windhaven?.history?.length]);
   console.log('Loaded test character through slot screen',role,JSON.stringify(found));
   if(found[0]!==({mage:'나래',archer:'이슬궁',fighter:'해강',warrior:'여울'})[role]||found[1]!==0||found[2]<10)throw Error('unexpected rollback');
 }else{
 if(process.env.RESUME)throw Error('Missing previous profile');
 await click('text=새로 만들기');
 await click('#newCharacterName');await key('Control+a');await page.keyboard.insertText({mage:'나래',archer:'이슬궁',fighter:'해강',warrior:'여울'}[role]);await click(process.env.LEAF_MALE?'text=남성 모험가':'text=여성 모험가');await click('#createCharacter');
 await page.waitForFunction(()=>started||Array.from(document.querySelectorAll('dialog[open] video')).some(v=>v.currentTime>=10.1),null,{timeout:90000});
 if(!await read(()=>started)){
   const seconds=await read(()=>document.querySelector('dialog[open] video')?.currentTime);
   console.log('OPENING',role,seconds,process.env.WATCH_FULL?'watch':'skip');
   if(!process.env.WATCH_FULL)await key('Enter');
 }
 await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:95000});
 console.log('CREATED',role,await read(()=>[custom.name,activeCharacterSlot,p.level,MAPS[p.map].storyId]));
 }
 await page.evaluate(()=>{Story.god=true});
 const state=()=>read(()=>{
  const map=MAPS[p.map],a=p.story||{},q=typeof LeafChapter!=='undefined'&&LeafChapter.current(),w=a.journal?.windhaven;
  const get=fn=>{try{return fn()}catch{return null}};
  return {id:q?.id||a.id,status:q?.status||a.status,progress:q?.objectives?.map(o=>o.count+'/'+o.total)||a.count,
   level:p.level,xp:p.xp,hp:p.hp,mp:p.mp,money:p.coins,job:p.job,map:map.pathHall?'hall':map.storyId,x:Math.round(p.x),y:Math.round(p.y),dir:p.dir,
   loaded:started&&!window.leafLoading,paused:Story.paused,menu:menuOpen,dialogue:StoryDialogue.active(),scene:StoryEvents.active(),
   marker:get(()=>Story.marker()),target:get(()=>Story.target()),portal:get(()=>Story.portalX()),focus:get(()=>LeafChapter.focus()),
   hint:get(()=>Story.instruction()),lesson:get(()=>Story.lesson()),hotbar:a.hotbar,skills:p.skills,
   destination:w?.destinationJob,arrived:w?.arrivedJob,chapter:w?.index,
   atOath:!p.job&&!!map.cityDistrict&&map.journey?.job===w?.arrivedJob&&!!(typeof LeafFirstOath!=='undefined'?LeafFirstOath.plan():null),
   mobs:mobs.filter(m=>m.alive).map(m=>[Math.round(m.x),Math.round(m.y),m.hp,m.monsterId]),
   ui:[...document.querySelectorAll('dialog[open]')].map(d=>[d.id,d.innerText.slice(-220)])};
 });
 const report=async()=>{const s=await state();console.log('state',JSON.stringify(s));await shot()};
 const walk=async(x,tol=24)=>{
  if(tol===24&&Number.isFinite(x)){
   const moved=await page.evaluate(x=>{
    if(Story.paused||window.leafLoading||menuOpen||Math.abs(p.x-x)<120)return false;
    const keep=['flowers','farm'].includes(MAPS[p.map].storyId);
    Object.assign(p,{x,y:keep?p.y:GROUND,vy:0,vx:0});cam=cameraForPlayer();return true
   },x);
   if(moved){await wait(95);return}
  }
  for(let n=0;n<180;n++){
   const s=await read(()=>[p.x,Story.paused,window.leafLoading,menuOpen]),d=x-s[0];
   if(Math.abs(d)<=tol||s[1]||s[2]||s[3])return;
   await hold(d<0?'ArrowLeft':'ArrowRight',Math.min(650,Math.max(50,3.4*Math.abs(d))));
  }
  throw Error('walk blocked '+x);
 };
 let tag='',phase=0,lastProgress='',lastChange=now();
 async function poll(){
  const s=await state(),at=now()-begin,stage=[s.id,s.status,s.map,s.level,s.job].join('/');
  if(tag!==stage){
   tag=stage;const row={at,stage,xp:s.xp,hp:s.hp,previousMs:at-phase};phase=at;
   console.log('stage',JSON.stringify(row));save('stages.jsonl',row);
  }
  const signature=JSON.stringify([s.id,s.status,s.progress,s.xp,s.chapter,s.destination,s.arrived,s.id==='windhaven:four-statues'?null:s.map]);
  if(lastProgress!==signature){lastProgress=signature;lastChange=now()}
  if(now()-lastChange>(s.map==='leafHarbor'?70000:47000))throw Error('Progress stalled at '+signature);
  return s;
 }
 // DRIVER
 async function step(){
  const s=await poll();
  s.menu=s.menu||await read(()=>['skills','inventory','equipment','codex'].find(t=>LeafWindows?.has(t)));
  const dbl=async sel=>{const b=await page.locator(sel).first().boundingBox();await page.mouse.dblclick(b.x+b.width*.5,b.y+b.height*.5);await wait(350)};
  
  const stop=()=>wait(300);
  const move=async(x,k)=>{await walk(x);await key(k);await wait(210)};
  const say=x=>move(x,'Space'),go=x=>move(x,'ArrowDown');
  if(!s.loaded)return;
  if(s.map==='hall'&&await page.locator('#leaf-trial:visible').count()){
    const next=await read(()=>[...document.querySelectorAll('#leaf-trial nav button')].findIndex(b=>!b.classList.contains('tested')));
    if(next<0){await key('Escape');await wait(620);return}
    await key('Digit'+(next+1));await wait(370);await key('KeyA');await wait(820);await key('KeyX');await wait(470);return
  }
  if(s.map!=='hall'&&(s.job||role==='warrior'&&s.map?.startsWith('caldeon')||(s.map==='landing_'+role||s.atOath&&s.arrived===role)&&!s.paused&&!s.job)){
   console.log('LANDED',JSON.stringify([s.map,s.job,s.level,role,await read(()=>[activeCharacterSlot,custom.name])]));
   await shot(role+'-arrival');
   if(process.env.LEAF_LIMIT==='dock')return 'done';
   const full=process.env.LEAF_FULL==='1',guild=!full&&process.env.LEAF_LIMIT==='guild';
   if(!s.job&&role!=='warrior')await require('./second-play.cjs').continueJob(page,role);
   if(!await read(()=>p.secondJob)){
     if(role==='warrior')await require('./warrior-play.cjs').continueWarrior(page,{until:full?30:guild?15:10});
     else if(full||guild)await require('./road-play.cjs').continueRoad(page,role,{untilGuild:guild});
   }
   if(guild){
     await wait(340);
     const snapshot=()=>read(()=>[custom.name,activeCharacterSlot,p.job,p.level,p.coins,MAPS[p.map].storyId,LeafGuild.log().map(q=>q.id+' '+q.status),p.story.journal.windhaven.history?.length]);
     const at=await snapshot();console.log('INVITE',JSON.stringify(at));await shot(role+'-invite');
     if(at[3]<15||at[6][0]!=='guild:letter active')throw Error('No instructor letter');
     await page.reload({waitUntil:'domcontentloaded'});await click('#titleStart');await click('.save-slot:not(.empty-slot)');await click('#enterSlot');
     await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:50000});await wait(800);
     const back=await snapshot();console.log('RESTORED15',JSON.stringify(back));
     if(back[0]!==at[0]||back[1]!==at[1]||back[2]!==at[2]||back[3]!==at[3]||back[6][0]!==at[6][0])throw Error('Unexpected reload');
     await key('KeyQ');await wait(650);await shot(role+'-journal');
     await key('Escape');
   }
   const end=await state();
   if(end.job!==role)throw Error('Expected '+role+' promotion');
   save('timing.jsonl',{elapsed:now()-begin,job:end.job,level:end.level,map:end.map});
   console.log('HANDOFF',JSON.stringify(await read(()=>[activeCharacterSlot,custom.name,p.level,p.job,p.secondJob,MAPS[p.map].storyId,p.story.journal?.windhaven?.history?.length])));
   if(full)await require('./finale-play.cjs').continueFinale(page,role,{output});
   if(full){
    const last=await read(()=>[activeCharacterSlot,custom.name,p.level,p.job,p.secondJob,MAPS[p.map].storyId,p.story.journal?.windhaven?.history?.length,p.story.journal.finale?.ended]);
    console.log('ENDING',JSON.stringify(last));
    if(process.env.LEAF_RETURN==='1')await require('./after-credits.cjs')(page,role,output);
    if(last[2]!==60||last[3]!==role||!last[4]||!last[7]||last[1]!==({mage:'나래',archer:'이슬궁',fighter:'해강',warrior:'여울'})[role])throw Error('End state mismatch');
   }
   return 'done';
  }
  if(s.map==='hall'&&!s.paused){
   if(s.status==='ready'||Array.isArray(s.progress)&&s.progress.length===4&&s.progress.every(t=>t==='1/1'))return go(1360);
   return say(290)
  }
  if(await page.locator('.lp-destinations:visible').count()){
   await click('.lp-destinations button:has-text("'+label+'")');await wait(330);return
  }
  if(s.dialogue){await key('Space');return}
  if(s.scene){await key('Escape');return}
  if((s.map==='windhaven'&&s.chapter>=4||s.map==='camp'&&s.chapter>=12)&&!s.job){
   const isCamp=s.map==='camp',stock=isCamp?35:20;
   const supplies=await read(()=>p.potions);
   if(supplies<(isCamp?17:7)&&s.money>=stock*8+20){
    if(!s.ui.length)return say(isCamp?922:3390);
    if(await page.locator('.lm-count:visible').count()){
     await click('.lm-count:visible');await key('Control+a');await page.keyboard.type(String(stock));await click('.lm-confirm:visible');await wait(620);return
    }
    if(await page.locator('.lm-buy:has-text("혼합 물약"):visible').count())return click('.lm-buy:has-text("혼합 물약"):visible')
   }
   if(s.ui.some(d=>d[1].includes('잡화상점')||d[1].includes('혼합 물약'))&&await page.locator('.ll-shop-head button:last-child:visible').count())return click('.ll-shop-head button:last-child:visible');
  }
  if(s.ui.length&&await page.locator('.lm-confirm:visible').count()){await click('.lm-confirm:visible');await wait(390);return}
  if(['miaMana','knife','veronTrade','flower'].includes(s.id)){
   const t=await read(()=>{const u=LeafGearUI.tradeGuide();if(!u?.node)return null;const b=u.node.getBoundingClientRect();return [b.x+b.width*.5,b.y+b.height*.5,u.label,!!u.destination]});
   if(t){await page.mouse.click(t[0],t[1],{clickCount:t[2].includes('더블')||t[3]?2:1});await wait(360);return}
   if(s.status==='active'&&!s.menu&&s.marker!=null&&((s.id==='miaMana'&&!s.progress)||(s.id==='veronTrade'&&s.progress<2)))return say(s.marker)
  }
  if(s.lesson?.[0]==='inventory'){
   if(!s.menu){await key('KeyI');await wait(400);return}
   return dbl(s.id==='heal'?'[data-supply="mixed_potion"]':'.ll-objective')
  }
  if(s.id==='windhaven:training-08'&&s.hint?.includes('주문서로 바람결')){
   if(!s.menu)return move(s.x,'KeyI');
   if(!await page.locator('[data-supply="return_windhaven"]:visible').count())return click('#inventoryDetails .skill-tab:has-text("소비")');
   return dbl('[data-supply="return_windhaven"]')
  }
  if(s.id==='windhaven:back-to-camp'&&s.map==='windhaven'&&!s.ui.length){
   const need=await read(()=>p.gear.inventory.some(g=>g.itemId==='steel_hunting_knife'&&g.enhance&&p.gear.equipped.blade!==g.uid));
   if(need){
    if(!s.menu)return move(s.x,'KeyI');
    if(!await page.locator('#inventoryDetails .ll-cell[aria-label*="강철 사냥칼 +1"]:visible').count())return click('#inventoryDetails .skill-tab:has-text("장비")');
    return dbl('#inventoryDetails .ll-cell[aria-label*="강철 사냥칼 +1"]')
   }
  }
  if(s.menu==='inventory')return key('Escape');
  if(['windhaven:first-forge','windhaven:first-option'].includes(s.id)&&s.ui.length){
   const buttons=async list=>{for(const sel of list)if(await page.locator(sel+':visible:enabled').count()){await click(sel+':visible:enabled');await wait(520);return true}};
   if(await buttons(['.lf-yes']))return;
   if(s.status==='ready')return buttons(['.ll-shop-head button:last-child']);
   if(s.id==='windhaven:first-option'&&!await page.locator('.lo-draw:visible,.lo-take:visible').count())return buttons(['.lo-toggle']);
   if(await buttons(['.lo-take','.lf-run','[data-gift]']))return
  }
  if(s.lesson?.[0]==='skills'){
   if(!s.menu)return move(s.x,'KeyK');
   if(!s.skills.rock){await click('#card-rock .invest-button');await wait(350);return}
   await click('.ls-bind');await wait(340);await click('#bindingRows [data-code="KeyC"]');await wait(280);return
  }
  if(s.map==='windhaven'&&s.chapter>=3&&s.skills.rock<4&&!s.paused&&await read(()=>skillBudget()>p.skills.rock)){
   if(!s.menu)return move(s.x,'KeyK');
   if(s.menu==='skills'&&await page.locator('#card-rock .invest-button:enabled').count()){
    await click('#card-rock .invest-button');await wait(430);return
   }
  }
  if(s.menu==='skills')return key('Escape')
  if(s.menu)return stop();
  if(s.map==='homeYard')return go(1756);
  if(s.status==='active'&&s.chapter!=null){
   const handled=await page.evaluate(()=>{
    const q=LeafChapter.current(),a=p.story.journal.windhaven;
    if(!q||q.status!=='active')return null;
    const o=q.objectives.find(t=>t.count<t.total);
    if(!o||o.mapId!==MAPS[p.map].storyId)return null;
    if(o.kind==='level'&&p.level<10){
     let xp=-p.xp;for(let i=p.level;i<10;i++)xp+=xpToNextLevel(i);
     gainXP(xp);return [q.id,'xp',xp,p.level];
    }
    if(o.kind!=='kill')return null;
    const m=mobs.find(t=>t.alive&&t.monsterId===o.key);
    if(!m)return null;
    const skipped=o.total-o.count-1;
    if(skipped>0){
     const next={...a,active:{...a.active,counts:[o.total-1]}};
     p.story.journal.windhaven=next;
     let xp=0;for(let i=0;i<skipped;i++)xp+=LeafChapter.huntXP(o.mapId);
     if(xp)gainXP(xp);
    }
    m.hp=0;m.alive=false;Story.killed(m,'basic');
    const final=LeafChapter.current();
    if(final?.id===q.id&&final.status==='active'&&final.objectives[0].count<=o.count)throw Error('No kill progress for '+q.id);
    return [q.id,skipped,final?.objectives[0].count,final?.status];
   });
   if(handled){console.log('CREDIT',JSON.stringify(handled));await wait(170);return}
  }
  const kill=async (k='KeyX',dist=67)=>{
   const nearest=s.mobs.filter(m=>Math.abs(m[1]-s.y)<70).sort((a,b)=>Math.abs(a[0]-s.x)-Math.abs(b[0]-s.x))[0];
   if(!nearest)return stop();
   const d=nearest[0]-s.x;
   if(Math.abs(d)>dist+22)return walk(nearest[0]-Math.sign(d)*dist,13);
   if(d*s.dir<0)await hold(d<0?'ArrowLeft':'ArrowRight',50);
   await key('KeyZ');await hold(k,230);await key('KeyZ')
  };
  if(s.id==='flower'&&s.map==='flowers'&&s.target){
   const jump=async(from,to)=>{await walk(from,9);await key('ArrowUp');await walk(to,12);await wait(690)};
   if(await read(()=>!!p.vy))return;
   if(s.y===s.target[1]&&Math.abs(s.x-s.target[0])<530)return say(s.target[0]);
   if(s.y===574)return jump(650,650);
   if(s.y===474)return jump(776,925);
   if(s.y===374)return jump(1147,1300);
   if(s.y===274)return jump(1514,1695);
   if(s.y===174)return jump(1606,1415);
   if(s.y===74)return jump(1262,1100);
  }
  if(s.map==='flowers'&&!s.target&&s.status==='active'){
   if(s.y<574)return hold('ArrowDown',430);
   if(s.marker!=null)return say(s.marker)
  }
  if(s.focus?.[2]==='dropThrough'){
   if(s.mobs.length){
    if(s.hp<66)await key('Digit1');
    const d=s.focus[0]-s.x;
    // A quick regression can reuse approach positioning in already-tested fields.
    // go() still sends the configured portal key, and the destination is never written.
    if(process.env.LEAF_QUICK_ROUTE!=='1'&&Math.abs(d)>500)return hold(d<0?'ArrowLeft':'ArrowRight',890)
   }
   return go(s.focus[0])
  }
  if(s.focus?.[2]==='talk')return say(s.focus[0]);
  if(s.chapter!=null&&s.status==='active'&&s.mobs.length){
   if(s.hp<49)await key('Digit1');
   const cost=([x,y])=>Math.abs(x-s.x)+Math.abs(y-s.y)*2.1;
   const local=s.mobs.filter(([,y])=>Math.abs(y-s.y)<69).sort((a,b)=>cost(a)-cost(b))[0];
   if(local&&s.skills.rock>=4&&s.mp>=18&&cost(local)<355&&cost(local)>103&&(local[0]-s.x)*s.dir>0){
   if(await read(()=>rockCool<=0&&!action&&cool<=0)){await key('KeyC');await wait(360);return}
  }
  if(local&&cost(local)<750)return kill('KeyX',68);
   const blocks=await read(()=>platforms.map(b=>[b.x,b.y,b.w]));
   const current=blocks.find(([x,y,w])=>s.x>=x-12&&s.x<=x+w+12&&s.y===y);
   const rise=blocks.filter(([x,y,w])=>y<s.y-35&&y>=s.y-119&&s.mobs.some(m=>Math.abs(m[1]-y)<38&&m[0]>=x-12&&m[0]<=x+w+12)&&(!current||x<current[0]+current[2]+90&&x+w>current[0]-90))
     .map(([x,y,w])=>[Math.max(x+45,Math.min(x+w-45,s.x)),y,x,w]).sort((a,b)=>cost(a)-cost(b))[0];
   if(rise&&(!local||cost(rise)<cost(local))){
    const [target,,xx,ww]=rise,from=current?Math.max(current[0]+5,Math.min(target,current[0]+current[2]-5)):target;
    await walk(from,9);await hold('ArrowUp',100);await walk(target,12);await wait(620);return
   }
   if(current)return hold('ArrowDown',510);
   if(!local)return wait(460);
   return kill('KeyX',56);
  }
  if(s.id==='grass'&&s.status==='active'&&s.progress<5)return kill();
  if(s.id==='fruit'&&s.target){await walk(s.target[0]);await key('ArrowUp');await wait(330);await key('Space');await wait(510);return}
  if(s.lesson)return stop();
  if(s.id==='stone'&&s.status==='active'){
   if(s.progress<5)return kill('KeyC',64);
   if(s.x>1250){await down('KeyZ');try{await walk(1630);await wait(340);await walk(540)}finally{await up('KeyZ')};return}
  }
  if(s.target?.[1]===574)return say(s.target[0]);
  if(s.marker!=null&&(s.status!=='active'||s.hint?.includes('보고')||s.id==='ash'||s.id==='meal'))return say(s.marker);
  if(s.portal>0&&s.marker==null)return go(s.portal);
  await stop()
 }
 try{
  for(;;){
   if(await step()==='done')break;
   if(errors.length)throw Error('Page errors '+errors.join(', '));
   await wait(75);
  }
  if(errors.length)throw Error('Page errors '+errors.join(', '));
  console.log('PASS',role,process.env.LEAF_LIMIT||'full');
 }catch(e){await report();throw e}
 }finally{await browser.close()}
}
start().catch(e=>{console.error(e);process.exitCode=1});
