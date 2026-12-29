'use strict';
// Attach to a real save after second promotion. No fixture, game-state writes, virtual clock,
// developer menu or scripted game API calls. Only the browser keyboard and pointer drive play.
// require('./finale-play.cjs').continueFinale(page, 'archer', {output:'reports/archer'})
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');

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

if(require.main===module)(async()=>{
 const profile=process.env.LEAF_PROFILE;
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
  await check(page);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

async function check(t){
 const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
 const pause=n=>t.waitForTimeout(n),tap=k=>t.keyboard.press(k);
 const photo=k=>t.screenshot({path:path.join(out,k+'.jpg')});
 const read=()=>t.evaluate(()=>{
  const m=MAPS[p.map],b=p.story.journal.finale;
  return {id:m.storyId,ended:b?.ended,x:Math.round(p.x),y:Math.round(p.y),hp:p.hp,max:maxHP(),pots:p.potions,w:m.width,
   slots:activeCharacterSlot,level:p.level,job:p.secondJob,menu:menuOpen,paused:Story.paused,loading:window.leafLoading,
   xp:p.story.life?.xp||0,herb:p.story.materials?.gather_4_herb||0,amber:p.story.materials?.gather_amber||0,
   trail:m.finale?.trail,grove:b.groves?.[0],materials:LeafRoads.gatherNodes(m).map(n=>[n.itemId,n.x])}
 });
 const hold=async(k,ms)=>{await t.keyboard.down(k);try{await pause(ms)}finally{await t.keyboard.up(k)}};
 const walk=async(x,y=574)=>{
  for(let n=0;n<110;n++){
   const a=await read();if(a.loading){await pause(150);continue}
   if(a.hp<a.max*.78&&a.pots)await tap('Digit1');
   if(a.y<y-10){if(a.trail&&Math.abs(a.x-a.trail.x)<95&&Math.abs(a.y-a.trail.y)<22)await hold('ArrowLeft',530);else await hold('ArrowDown',370);continue}
   const d=x-a.x;
   if(Math.abs(d)>19){await hold(d<0?'ArrowLeft':'ArrowRight',Math.min(520,Math.max(50,Math.abs(d)*3.15)));continue}
   if(a.y>y+10){await tap('ArrowUp');await pause(870);continue}
   return;
  }
  throw Error('walk '+x+'/'+y+' '+JSON.stringify(await read()))
 };
 const go=async(x,id,y=574,k='ArrowDown')=>{
  await walk(x,y);await tap(k);await t.waitForFunction(id=>!window.leafLoading&&MAPS[p.map].storyId===id,id,{timeout:14000});await pause(650);console.log('arrive',JSON.stringify(await read()))
 };
 try{
 await pause(1100);const init=await read();console.log('loaded',JSON.stringify(init));assert(init.ended&&init.level===60);
 if(init.id==='finale_5_0')await go(1340,'finale_0_0',574,'Space');
 await go((await read()).w-150,'finale_0_1');
 let a=await read();const herb=a.materials.find(m=>m[0]==='gather_4_herb');assert(herb);
 for(let n=0;n<8&&(await read()).herb===init.herb;n++){
  await walk(herb[1]);await tap('Space');await pause(2100);
 }
 console.log('gathered',JSON.stringify(await read()));assert((await read()).herb>init.herb);
 const tr=a.trail;
 await go(tr.x,tr.to,tr.y);
 await photo('garden');
 for(let i=0;i<3;i++){if(i>0){await walk(551+285*(i-1),470-104*(i-1));await t.keyboard.down('ArrowRight');await tap('ArrowUp');await pause(600);await t.keyboard.up('ArrowRight');await pause(360)}await walk(456+285*i,470-104*i);if(i===2){await tap('Space');await pause(320)}}
 assert.equal((await read()).grove.step,1);
 await walk(456,470);await tap('Space');await pause(300);
 assert.equal((await read()).grove.step,2);
 await walk(551,470);await t.keyboard.down('ArrowRight');await tap('ArrowUp');await pause(600);await t.keyboard.up('ArrowRight');await pause(360);await walk(741,366);await tap('Space');await pause(300);
 assert.equal((await read()).grove.step,3);
 await walk(1450);await tap('Space');await pause(300);
 let g=await read();console.log('garden',JSON.stringify(g));assert(g.grove.claimed&&g.amber===init.amber+1);
 await tap('Space');await pause(350);assert.equal((await read()).amber,g.amber);
 await tap('KeyP');await pause(550);
 const button=k=>t.getByRole('button',{name:k,exact:true}).first().click({timeout:4000});
 await button('채집 도감');await pause(350);await photo('guide');await button('제작하기');
 await t.locator('select[aria-label="채집 지역 레벨"]').selectOption('4',{timeout:4500});await pause(450);
 await photo('recipe');await t.locator('.life-card button:enabled').first().click({timeout:4000});
 await pause(420);const after=await read();console.log('crafted',JSON.stringify(after));assert.equal(after.herb,g.herb-1);
 await tap('Escape');await pause(400);await go(150,'finale_0_1');
 await hold('ArrowLeft',1430);await go(150,'finale_0_0');await pause(650);await t.reload();await selectSlot(t,0);await pause(650);
 const back=await read();assert(back.ended&&back.grove.claimed);assert.equal(back.herb,after.herb);assert.equal(back.amber,g.amber);
 console.log('AFTER_OK',JSON.stringify(back));
 }catch(e){console.log('at',JSON.stringify(await read()),(await t.locator('body').innerText()).slice(-450));await photo('failure');throw e}
}
