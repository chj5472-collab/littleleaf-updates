'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
// Prepopulate the isolated catalogue to exercise every stage without grinding.
const output=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'leaf-bestiary-'));
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const {plans,prep}=require('./journal-play.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 const t=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 t.setDefaultTimeout(8500);
 t.on('pageerror',e=>{console.log('ERROR',String(e));errors.push(String(e))});
 const shot=async name=>{await t.waitForTimeout(400);await t.screenshot({path:path.join(output,name+'.png')})};
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  const job='mage',[second,weapon,skills]=plans[job];
  await t.evaluate(prep,{job,second,weapon,skills,c:0,level:35,field:0});
  const ready=async()=>{await t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);await t.waitForTimeout(600)};
  await ready();
  console.log('ready');
  const before=await t.evaluate(()=>{
   const all=[...LeafRoads.monsterBook()].sort((a,b)=>a.sources[0].level-b.sources[0].level);
   const rows=all.filter(r=>r.key==='opening'||r.job===p.job||r.key==='finale');
   const entries={};
   [1201,750,350,199,99,0,1000,300,99,101,0].forEach((kills,i)=>entries[rows[i].id]={kills,seen:kills>0});
   entries['frostkeep/legacy']={kills:477};
   p.story.monsterBook={version:1,entries};save();return JSON.stringify(p.story.monsterBook);
  });
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await ready();
  const book=()=>t.evaluate(()=>JSON.stringify(p.story.monsterBook));
  assert.equal(await book(),before);
  await t.locator('.topnav button:has-text("몬스터 도감")').click();
  await t.waitForSelector('.mc-window .mc-profile .mc-title');
  await shot('cards');
  console.log('opened',await t.locator('.mc-summary').innerText());
  console.log((await t.locator('.mc-card').allInnerTexts()).slice(0,10));
  const control=t.locator('.mc-window input.mc-query');
  await t.locator('select[aria-label="직업"]:visible').selectOption('all');
  assert.equal(await t.locator('.mc-window .mc-card').count(),141);
  const checked=process.env.SHORT?[]:await t.evaluate(async()=>{
   const rows=LeafRoads.monsterBook(),fail=[];
   for(const row of rows){
    const sheet=LeafRoads.portraitSheet(row);
    const img=new Image();img.src=sheet.src;await img.decode();
    const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
    c.width=sheet.w;c.height=sheet.h;
    for(let i=0;i<sheet.n;++i){
     const [x,y,w,h]=LeafMonsterCodex.imageFrame(row,sheet,i);
     if(x<0||y<0||x+w>img.naturalWidth||y+h>img.naturalHeight){fail.push(row.name+' frame');continue}
     g.clearRect(0,0,c.width,c.height);g.drawImage(img,x,y,w,h,0,0,w,h);
     if(!g.getImageData(0,0,w,h).data.some((v,index)=>index%4===3&&v>200))fail.push(row.name+' empty');
    }
   }
   return fail;
  });
  console.log(process.env.SHORT?'atlas checked in prior pass':'141 atlases verified, invalid frames',checked);assert.deepEqual(checked,[]);
  await control.fill('세계수의 심장');await shot('lastBoss');
  const detail=await t.locator('dialog[aria-label="몬스터 도감"] section').innerText();
  assert(detail.includes('이안')&&detail.includes('35%'));
  await control.fill('');await t.locator('select[aria-label="몬스터 종류"]:visible').selectOption('boss');
  await shot('bosses');
  await t.keyboard.press('Escape');await t.waitForTimeout(350);
  assert.equal(await book(),before);
  await t.locator('.topnav button:has(kbd[data-bind="codex"])').click();
  await t.locator('button[data-mode="monster"]').click();
  const painted=async()=>t.waitForFunction(()=>[...document.querySelectorAll('#inventoryDetails .mc-card canvas')].slice(0,6).concat(document.querySelector('#inventoryDetails .mc-profile canvas')).every(c=>c?.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x>0)));
  await painted();await shot('integrated');
  for(const mode of ['known','gather','explore','achievement','monster']){
   await t.locator('button[data-mode="'+mode+'"]').click();
   await t.waitForTimeout(100);
   assert.equal(await book(),before);
  }
  await t.setViewportSize({width:960,height:540});
  await shot('small');
  await t.locator('button.mc-card:visible[data-tier="0"]').first().click();
  await t.waitForSelector('#inventoryDetails .mc-profile [data-tier="0"]');await shot('smallDark');
  await t.setViewportSize({width:1280,height:720});
  const m=t.locator('#inventoryDetails .mc-profile .mc-art');
  await t.locator('#inventoryDetails input.mc-query').fill('단풍뿔');
  for(const kills of [99,100,300,500,1000]){
   await t.evaluate(n=>{p.story.monsterBook.entries['opening/mapleFawn'].kills=n},kills);
   await t.waitForFunction(n=>document.querySelector('#inventoryDetails .mc-heading')?.textContent.includes('누적 처치 '+n.toLocaleString('ko-KR')+'마리'),kills);
   await painted();await t.waitForTimeout(350);
   console.log(kills,await m.locator('canvas').evaluate(c=>getComputedStyle(c).filter));
   await t.locator('#inventoryDetails .mc-profile').screenshot({path:path.join(output,'stage-'+kills+'.png')});
  }
  const old=JSON.parse(before);await t.evaluate(old=>{p.story.monsterBook=old;save()},old);assert.equal(await book(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS',output);
 }catch(e){await shot('fail');throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
