'use strict';
// GAME=<integrated dist> CHROME=<chromium> [OUTPUT=<proof directory>] node finale-catchup-play.cjs
// An isolated save per run. Only the starting quest and experience are staged.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=process.env.OUTPUT;
if(out)fs.mkdirSync(out,{recursive:true});
async function visit(browser,c,job,width,left){
 const t=await browser.newPage({viewport:{width,height:width*9/16}}),errors=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(18000);
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 const shot=name=>out&&t.screenshot({path:path.join(out,job+'-'+name+'.jpg'),quality:85});
 const record=()=>t.evaluate(()=>JSON.stringify([p.level,p.xp,p.story.journal.finale,p.story.journal.pins,p.story.journal.muted]));
 const key=k=>t.keyboard.press(k,{delay:45});
 const guide=t.locator('#jrhud [data-id="lastleaf:'+c+'"]:visible').first();
 try{
  const [second,weapon,skills]=plans[job],level=34+c*5;
  await t.goto(url,{waitUntil:'domcontentloaded'});
  await t.evaluate(prep,{job,second,weapon,skills,c,level,field:3});await idle();
  await t.evaluate(({c,left})=>{
   Object.assign(p.story.journal.finale.books[c],{posted:false,seals:[2],trail:[0,120,11,185]});
   p.xp=xpToNextLevel(p.level)-left;save();
  },{c,left});
  const before=await record();
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
  const scripts=await t.evaluate(()=>{immune=120;return Array.from(document.scripts,s=>s.src)});
  for(const name of ['finale','escort'])assert(scripts.includes(new URL('events/'+name+'.js',url).href));
  assert.equal(await record(),before);
  assert.deepEqual(await t.evaluate(()=>[p.job,p.secondJob,MAPS[p.map].storyId]),[job,second,'finale_'+c+'_3']);
  const n=c===0?2:1,goal='이면 Lv.'+(level+1);
  await guide.filter({hasText:'기록 속 아이 · '+n+'구간'+goal}).waitFor();
  const hud=await guide.innerText();assert(hud.includes(left+' EXP 남음'));await shot('field3');
  await key('KeyQ');const panel=t.locator('#jrwin .jrprep:visible');await panel.waitFor();
  const text=await panel.innerText(),buttons=panel.locator('button');
  assert(text.includes(n+'구간'+goal));assert(text.includes(n+'곳 조사하면 Lv.'+(level+1)));
  assert(await panel.evaluate(el=>[el,...el.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+2)));
  if(c===5){assert.equal(await buttons.count(),4);for(const row of await buttons.allInnerTexts())assert(row.includes('+0.5 EXP'),row)}
  await shot('panel');
  await buttons.filter({hasText:'기록 속 아이'}).click();
  const atlas=t.locator('#leaf-atlas:visible');await atlas.waitFor();
  assert((await atlas.innerText()).includes(await t.evaluate(()=>MAPS[p.map].name)));
  await atlas.locator('.la-close').click();await idle();
  await t.keyboard.down('ArrowLeft');try{await t.waitForFunction(()=>p.x<250)}finally{await t.keyboard.up('ArrowLeft')}
  await key('ArrowDown');
  const secondArea='finale_'+c+'_2';await t.waitForFunction(id=>MAPS[p.map].storyId===id,secondArea);await idle();
  await guide.filter({hasText:'낮은 발판 '+n+'곳'+goal}).waitFor();
  const field2=await guide.innerText();await shot('field2');
  assert.equal(await record(),before);assert.deepEqual(errors,[]);
  return {job,second,width,level,left,rejoined:true,hud,preparation:text,portal:secondArea,field2,unchanged:true,errors};
 }finally{await t.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{console.log(JSON.stringify([await visit(b,0,'fighter',960,790.5),await visit(b,5,'archer',1280,.5)],null,2))}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

