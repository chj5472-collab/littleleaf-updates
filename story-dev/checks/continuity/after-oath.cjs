'use strict';
// Continue a private, disposable level 30 save (never a player profile).
// GAME, OUTPUT, CHROME and the input JSON path are supplied by the caller.
// All gameplay assists are in finale-play.cjs. The original file is read-only.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {continueFinale,selectSlot}=require('./finale-play.cjs'),serve=require('./serve-game.cjs'),{chromium}=require('playwright');
(async()=>{
 const src=process.argv[2],output=path.resolve(process.env.OUTPUT);
 fs.mkdirSync(output,{recursive:true});
 const snapshot=JSON.parse(fs.readFileSync(src,'utf8'));
 const {p:hero}=snapshot;
 assert.equal(hero.level,30);
 assert(hero.secondJob&&hero.story.journal.finale&&!hero.story.journal.finale.ended);
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--disable-gpu']});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
 try{
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await page.evaluate(s=>{activeCharacterSlot=null;localStorage.setItem(characterSlotKey(0),JSON.stringify(s))},snapshot);
  await page.reload({waitUntil:'domcontentloaded'});
  await selectSlot(page,0,snapshot.custom.name);
  assert.deepEqual(await page.evaluate(()=>[p.job,p.secondJob,p.xp,p.coins,p.story.springs?.last]),[hero.job,hero.secondJob,hero.xp,hero.coins,hero.story.springs?.last]);
  const result=await continueFinale(page,hero.job,{output});
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,'end-result.json'),JSON.stringify(result,null,2));
  fs.writeFileSync(path.join(output,'private-lv60.json'),await page.evaluate(()=>localStorage.getItem(characterSlotKey(0))));
 }catch(e){
  await page.screenshot({path:path.join(output,'failure.jpg')}).catch(()=>{});
  console.error('Browser errors',errors.slice(-3));throw e;
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
