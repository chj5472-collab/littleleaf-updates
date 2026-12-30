'use strict';
// GAME=/assembled CHROME=/chromium OUTPUT=/scratch node checks/continuity/field-choice.cjs
// Isolated saves. Stage an ordinary guardian gate. Inspect only rendered text and
// saved state after that, with actual Q/Escape keys and a title-screen reload.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
assert(process.env.GAME&&process.env.OUTPUT,'Set GAME and OUTPUT');
const {plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=path.resolve(process.env.OUTPUT);fs.mkdirSync(out,{recursive:true});
const cases=[
 {job:'mage',level:33,xp:704.5,left:7270.5,c:0,hunt:270,steps:['기록 속 아이 3구간'],local:183,all:93,study:40},
 {job:'fighter',level:34,xp:3575,left:500,c:0,hunt:19,steps:['기록 속 아이 1구간'],local:0,all:0},
 {job:'archer',level:58,xp:5175.5,left:11549.5,c:5,hunt:297,steps:['검은 잎 6장면','기록 속 아이 1구간'],local:0,all:34,study:20}
];
const number=n=>n.toLocaleString('ko-KR');
const flat=t=>t.replace(/\s+/g,'');
function has(text,part){assert(flat(text).includes(flat(part)),JSON.stringify({missing:part,text}))}
function check(s,v){
 const {hud,local,hunt,extra,buttons,overflow}=v;
 has(hud,number(s.left)+' EXP');has(hud,'수호자 준비');
 has(v.header,number(s.left)+' EXP');
 has(hunt,number(s.hunt)+'마리');
 for(const label of s.steps)has(local,label);
 if(s.local)has(local,number(s.local)+'마리');else has(local,'Lv. '+(35+5*s.c));
 if(s.all)has(extra,number(s.all)+'마리');
 if(s.study)has(extra,number(s.study)+'마리');
 if(s.level===58){
  for(const label of s.steps)has(hud,label);
  has(extra,'42마리');
 }
 assert.equal(buttons.length,s.c===5?4:3);
 const rewards=s.c===5?[[1655,9930],[1215,5265],[1655,4965],[1620,3240]]:[[559,2422],[780,2340],[745,1490]];
 for(const [i,[next,total]] of rewards.entries()){
  const nums=buttons[i].value.match(/[\d,.]+(?=\s*EXP)/g)?.map(x=>Number(x.replaceAll(',','')));
  assert.deepEqual(nums,[next,total],JSON.stringify(buttons[i]));
 }
 assert.deepEqual(overflow,[]);
}
// Include the whole live journal while opening, scrolling and closing Q.
// The persisted receipt is checked independently across a reload.
function snapshot(){
 const disk=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot)));
 const state=v=>({level:v.level,xp:v.xp,journal:v.story.journal});
 return {slot:activeCharacterSlot,name:custom.name,job:p.job,second:p.secondJob,map:MAPS[p.map].storyId,
  live:state(p),stored:state(disk.p)};
}
function readPanel(el){
 const text=s=>el.querySelector(s).innerText;
 const over=[el.closest('article'),el,...el.querySelectorAll('button,button span,button strong,.jrnear,.jrplain,.jrplan')];
 return {header:text('div:first-child'),local:text('.jrnear'),hunt:text('.jrplain'),
  extra:Array.from(el.querySelectorAll('.jrplan'),t=>t.innerText).join('\n'),
  buttons:Array.from(el.querySelectorAll('button'),t=>({task:t.querySelector('span').innerText,value:t.querySelector('.jrstep').innerText})),
  overflow:over.filter(t=>t.scrollWidth>t.clientWidth+2).map(t=>[t.className,t.clientWidth,t.scrollWidth])};
}
async function visit(browser,s){
 const {job,level,xp,c}=s,[second,weapon,skills]=plans[job],id=job+'-'+level;
 const t=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 t.setDefaultTimeout(30000);t.on('pageerror',e=>errors.push(e.message));
 const shot=key=>t.screenshot({path:path.join(out,id+'-'+key+'.jpg'),quality:86});
 const key=code=>t.keyboard.press(code,{delay:44});
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 const main=t.locator('#jrhud [data-id="lastleaf:'+c+'"]:visible').first();
 const enter=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});
  await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
  await idle();await t.evaluate(()=>{immune=150});await main.waitFor();
  await main.filter({hasText:'수호자 준비'}).waitFor();
 };
 const rows=[];
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  await t.evaluate(prep,{job,second,weapon,skills,c,level,field:3});await idle();
  await t.evaluate(({c,xp})=>{
   const a=p.story.journal.finale.books[c];
   Object.assign(a,{first:95+10*c,last:115+15*c,posted:false,trail:[0,113,0,176]});
   delete a.seals;p.xp=xp;save();
  },{c,xp});
  const initial=await t.evaluate(snapshot);
  await enter();const before=await t.evaluate(snapshot);
  assert.deepEqual([before.job,before.second,before.map,before.live.level,before.live.xp],
   [job,second,'finale_'+c+'_3',level,xp]);
  assert.deepEqual(before.live.journal.finale,initial.live.journal.finale);
  for(const width of [1280,960]){
   await t.setViewportSize({width,height:width*9/16});
   await t.waitForTimeout(300);
   const hud=await main.innerText();await shot(width+'-hud');
   await key('KeyQ');
   const panel=t.locator('#journal[open] .jrprep:visible');await panel.waitFor();
   await panel.locator('.jrnear').waitFor();await t.waitForTimeout(180);
   const v={width,hud,...await panel.evaluate(readPanel)};
   const scrollTop=await panel.evaluate(el=>el.closest('article').scrollTop);
   assert.equal(scrollTop,0,'Reopening the journal hid the quest title at '+width);
   await shot(width+'-question');
   assert.deepEqual(await t.evaluate(snapshot),before,'Opening Q changed XP or journal');
   await panel.locator('.jrplan').last().scrollIntoViewIfNeeded();
   await t.waitForTimeout(150);await shot(width+'-comparison');
   await panel.evaluate(el=>{const article=el.closest('article');article.scrollTop=article.scrollHeight});
   await key('Escape');await idle();
   assert.deepEqual(await t.evaluate(snapshot),before,'Closing Q changed XP or journal');
   rows.push(v);check(s,v);
  }
  await enter();assert.deepEqual(await t.evaluate(snapshot),before,'Rejoining changed XP or journal');
  await shot('rejoined');assert.deepEqual(errors,[]);
  const result={job,second,level,xp,slot:before.slot,area:before.map,rows,rejoined:true,unchanged:true,errors};
  fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log('PASS',id);return result;
 }catch(err){
  await shot('failure').catch(()=>{});console.error(id,errors,rows.at(-1));throw err;
 }finally{await t.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-accelerated-2d-canvas','--disable-gpu']});
 try{
  const results=[];for(const s of cases)results.push(await visit(b,s));
  fs.writeFileSync(path.join(out,'field-choice.json'),JSON.stringify(results,null,2)+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
