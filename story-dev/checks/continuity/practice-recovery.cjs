'use strict';
// The two fixture types are disposable. The storage case only intercepts writes to the practice record.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {promotions}=require('../../second-play.cjs'),serve=require('./serve-game.cjs'),{fixture}=require('./second-oath.cjs');
const out=path.resolve(process.env.OUTPUT||'opening-moves');fs.mkdirSync(out,{recursive:true});
function inspect(){
 const book=p.story.journal.finale?.books[0],offer=LeafPractice.hint();
 const actions=advancementSkills().filter(id=>JOB_SKILLS[id]?.type==='active'&&p.jobSkills[id]>0).map(id=>{
  const ctrl=keyboardControl(id),key=Object.values(bindings).find(k=>k&&controlOnKey(k)===ctrl);
  return [id,JOB_SKILLS[id].name,key,key&&keyName(key),jobCooldowns[id]||0];
 });
 return {id:p.secondJob,area:MAPS[p.map].storyId,pots:p.potions,hp:p.hp,mp:p.mp,x:Math.round(p.x),
  practice:book?.practice,step:book?.step,actions,offer,main:document.querySelector('#jrhud .jrmain')?.innerText,
  attack:controlOnKey('KeyX'),basic:bindings.basic,toast:$('toast').textContent.slice(0,85)};
}
// Deliberately exercise an empty binding, or start at a specific quest step.
// All skill/keyboard changes and dialogue after slot load use on-screen controls.
function readyStage(step){
 started=characterCreated=true;activeCharacterSlot=0;custom.name='별바다';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second('paladin',step===5?35:30))throw Error('Class setup');
 const b=p.story.journal.finale.books[0];
 Object.assign(b,{step,patrols:true,first:step>1?95:0,last:step===5?95:0,boss:step===5?1:0,clues:step===5?[0,1,2]:[],
  passage:{v:1,room:1,wave:0,status:step===5?'skipped':'new',seen:false}});
 p.map=Story.ids.finale_0_1;p.story.place='finale_0_1';p.potions=5;loadMap(p.map);
 StoryLedger.session(p,0);if(!save())throw Error('Seed slot');
}
async function test(browser,url,id){
 const info={yokai:['mage','Yokai','foxSummon','KeyR','구미호 소환'],elementalMaster:['mage','Elemental','emberBloom','KeyE','익스플로젼'],wildcard:['fighter','Wildcard','basic','KeyX','기본 공격']}[id];
 const [job,card,missing,code,name]=info||[];
 const t=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
  t.setDefaultTimeout(23000);t.on('pageerror',e=>errors.push(e.stack.slice(0,280)));
 const wait=n=>t.waitForTimeout(n);
 const key=async(k='Space',delay=45)=>{await t.keyboard.press(k,{delay});await wait(110)};
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);
 const shot=tag=>t.screenshot({path:path.join(out,id+'-'+tag+'.jpg'),quality:76});
 async function rejoin(){
  await t.reload({waitUntil:'domcontentloaded'});
  for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(sel);await idle();await wait(220);
 }
 async function travel(x){
  const d=await t.evaluate(x=>x-p.x,x);if(Math.abs(d)<13)return;
  const dir=d>0?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(dir);try{await t.waitForFunction(([x,d])=>d*(p.x-x)>=0,[x,d])}finally{await t.keyboard.up(dir)}
  await wait(205);
 }


 async function keys(){
  await key('Escape');await t.click('#settingsTab-options');await t.click('#settingsTab-keys');
  await t.locator('#resetBindings').waitFor();
 }
 const cap=k=>t.locator('#bindingRows .key-cap[data-code="'+k+'"]');
 async function change(control,k){
  await t.click('#bindingRows .key-palette [data-control="'+control+'"]');await cap(k).click();
  await t.waitForFunction(([k,c])=>controlOnKey(k)===c,[k,control],{timeout:3000});
 }
 async function log(){
  await key('KeyQ');const j=t.locator('#journal[open]');await j.waitFor();
  await j.locator('.jrlist button[data-id="lastleaf:0"]').click();await wait(180);
  const text=await j.locator('article').innerText();console.log('JOURNAL',id,JSON.stringify(text.slice(0,520)));
  await shot('journal');await key('Escape');await idle();return text;
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  if(info){
   await t.evaluate(fixture,{job,answer:null});await rejoin();
  await travel(await t.evaluate(()=>MAPS[p.map].width/2));await t.waitForFunction(()=>LeafJobChapters.promotionReady()&&!p.vx&&!p.vy);
  await key();await t.waitForFunction(()=>StoryDialogue.active());await key('Escape');
  await t.waitForFunction(()=>menuOpen==='secondJob');await t.click('#choose'+card);
  await t.waitForFunction(()=>p.secondJob&&MAPS[p.map].storyId==='finale_0_0');await idle();await wait(330);
  const start=await t.evaluate(inspect);assert.equal(start.id,id);assert.equal(start.step,0);
  console.log('PROMOTED',id,JSON.stringify(start));assert.match(start.main,/린 만나기/);
  await travel(620);await key();await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());
  await wait(405);await key('Escape');await idle();
  await travel(2040);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');await idle();await wait(470);

   await keys();await cap(code).click({button:'right'});
   await change('skills','KeyJ');await key('Escape');await idle();await rejoin();
   const blank=await t.evaluate(inspect);console.log('UNBOUND',id,JSON.stringify(blank));
   await shot('empty');const text=await log();
   assert.equal(await t.evaluate(k=>controlOnKey(k),code),null);
   assert(blank.offer.heading.includes(name)&&blank.offer.heading.includes('키 배정'));
   assert(blank.main.includes(blank.offer.heading)&&text.includes(blank.offer.heading));
   const newKey='KeyU';
   if(missing==='basic'){
    assert.equal(blank.offer.detail,'Esc → 설정 → 단축키 → 기본 공격');
    await keys();await change('basic',newKey);
   }else{
    assert(blank.offer.detail.includes('J'));
    await key('KeyJ');await t.click('#tabQigong');await t.locator('#jobcard-'+missing+' h3').click();
    await t.click('.ls-bind');await key(newKey);
   }
   await key('Escape');await idle();await wait(460);
   const rebound=await t.evaluate(inspect);console.log('REBOUND',id,JSON.stringify(rebound));
   assert.equal(await t.evaluate(([k,m])=>controlOnKey(k)===keyboardControl(m),[newKey,missing]),true);
   assert(rebound.main.includes('U'));assert(!rebound.main.includes('키 배정'));
   await shot('ready');
   if(missing==='basic'){
    await t.keyboard.down('ArrowRight');await t.keyboard.down(newKey);
    try{await t.waitForFunction(()=>mobs.some(m=>m.alive&&m.cardStacks>0),null,{timeout:8500})}
    finally{await t.keyboard.up(newKey);await t.keyboard.up('ArrowRight')}
   }else await travel(370);
   await t.waitForFunction(()=>cool<=0&&!action&&p.vy===0);
   await key(missing==='basic'?'KeyR':newKey);await wait(480);await rejoin();
   const end=await t.evaluate(inspect);
   assert.equal(end.practice?.skill,missing==='basic'?'cardSnap':missing);
   assert.equal(end.pots,blank.pots+8);assert.equal(await t.evaluate(k=>controlOnKey(k),code),null);
  }else{
   const step=Number(id);await t.evaluate(readyStage,step);await rejoin();
   const state=await t.evaluate(inspect);assert.equal(state.step,step);console.log('STAGE',id,JSON.stringify(state));
   const text=await log();
   if(step===2)assert.match(text,/마지막으로 통과한 곳/);
   assert.match(text,/첫 실전/);assert(state.offer&&state.main.includes(state.offer.heading));
   const k=state.actions.find(a=>a[0]==='holySword')[2];assert(k);
   if(step===1){
    await t.evaluate(()=>{
     const fn=Storage.prototype.setItem,slot=characterSlotKey(activeCharacterSlot);
     let blocked=0;
     Storage.prototype.setItem=function(key,data){
      if(key===slot&&JSON.parse(data)?.p?.story?.journal?.finale?.books?.[0]?.practice){
       blocked++;throw new DOMException('Simulated lack of space','QuotaExceededError');
      }
      return fn.call(this,key,data);
     };
     window.allowSave=()=>{Storage.prototype.setItem=fn;return blocked};
    });
    await key(k);await wait(260);const denied=await t.evaluate(inspect);
    const blocked=await t.evaluate(()=>window.allowSave());
    console.log('SAVE_BLOCK',blocked,JSON.stringify(denied));await shot('denied');
    assert(blocked>0);assert(!denied.practice);assert.equal(denied.pots,state.pots);
    assert(denied.mp<state.mp&&denied.offer);assert.match(denied.toast,/저장/);
    await t.waitForFunction(()=>cool<=0&&!action&&!(jobCooldowns.holySword>0));
   }
   await key(k);await wait(420);const won=await t.evaluate(inspect);
   assert.equal(won.pots,state.pots+8);assert.equal(won.practice?.skill,'holySword');
   await rejoin();const saved=await t.evaluate(inspect);
   assert.equal(saved.pots,won.pots);assert.deepEqual(saved.practice,won.practice);
   assert(!saved.offer);assert.equal(saved.step,step);
  }
  assert.deepEqual(errors,[]);console.log('RECOVERY_OK',id);
 }catch(e){console.log('RECOVERY_FAIL',id,String(e.stack).split('\n').slice(0,5).join(' ').slice(0,330),errors);await shot('fail').catch(()=>{});process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{for(const id of process.argv.slice(2))await test(browser,server.url,id)}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})