'use strict';
// Real follow-up keys and K panel after career lab setup. No live saves are used.
// From story-dev, set CHROME, GAME and OUTPUT. Optionally pass career IDs.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'skill-notes';
fs.mkdirSync(out,{recursive:true});
const cases={shadowArcher:['shadowLegion','일제'],paladin:['archangel','심판'],druid:['druidRain']};
function seed(id){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='우림';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,60))throw Error('setup '+id);
 if(id==='druid'&&!learnJobSkill('druidRain'))throw Error('Rain');
 StoryLedger.session(p,0);if(!save())throw Error('save');
}
async function run(b,url,id,width){
 const [skill,word]=cases[id],height=width*9/16,errors=[];
 const page=await b.newPage({viewport:{width,height}});
 page.setDefaultTimeout(17500);page.on('pageerror',e=>errors.push(String(e)));
 page.on('dialog',d=>d.accept());
 const press=k=>page.keyboard.press(k,{delay:45});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 const snap=label=>page.screenshot({path:path.join(out,id+'-'+width+'-'+label+'.jpg'),quality:88});
 const open=async()=>{
  await press('KeyK');await page.click('#tabQigong');
  await page.click('#jobcard-'+skill+' h3');
 };
 const close=async()=>{await press('Escape');await idle()};
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,id);await idle();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  if(id==='druid'){
   const stats=()=>page.evaluate(()=>JSON.stringify([p.jobSkills,advancementPoints(),bindings]));
   const before=await stats();
   await open();const panel=page.locator('#skillsPanel');
   await panel.locator('.ls-cap summary').click();
   // <details> dispatches toggle after click. Wait for the lazy comparison.
   const cap=panel.locator('.ls-final p');await cap.waitFor();await cap.scrollIntoViewIfNeeded();
   const details=await panel.locator('.ls-effect p').allTextContents();
   assert.equal(details.length,3);
   for(const [i,n] of [17,16,8].entries())assert(details[i].includes('재사용 '+n+'초'),details[i]);
   assert.equal((await panel.locator('.ls-next mark').innerText()).trim(),'16');
   assert.doesNotMatch(await panel.locator('.ls-now .ls-combo').innerText(),/선플라워/);
   assert(await cap.evaluate(n=>n.scrollWidth<=n.clientWidth+2&&n.getBoundingClientRect().bottom<=innerHeight+1));
   await snap('ranks');await close();assert.equal(await stats(),before);
   await page.evaluate(()=>{
    if(!learnJobSkill('druidSun')||!assignKey(keyboardControl('druidSun'),'KeyJ'))throw Error('Pair');
   });
   await open();const pair=panel.locator('.ls-now .ls-combo');
   assert.match(await pair.innerText(),/선플라워\(J\)/);
   await pair.scrollIntoViewIfNeeded();await snap('pair');assert.deepEqual(errors,[]);
   console.log('CUE_PASS',id,width,'17 16 8',await pair.innerText());return;
  }
  if(id==='shadowArcher'){
   await press('F8');await page.locator('#lab-box[open]').waitFor();
   await page.click('#lab-ultimate');await idle();
  }
  await open();
  if(id==='paladin'&&!await page.evaluate(()=>p.jobSkills.archangel))
   await page.click('#jobcard-archangel .invest-button');
  assert.equal(await page.evaluate(k=>p.jobSkills[k],skill),1);
  const bound=()=>page.evaluate(k=>{
   const id=keyboardControl(k);return Object.values(bindings).find(c=>c&&controlOnKey(c)===id);
  },skill);
  const original=await bound();
  if(!original||width===1280){
   await page.click('#skillsPanel .ls-bind:visible');
   const code=await page.evaluate(()=>['KeyH','KeyE','KeyW','KeyC','KeyG','KeyR','KeyT','KeyY'].find(k=>!controlOnKey(k)&&quickButtons.some(b=>b.dataset.code===k)));
   assert(code,'No free field key');await press(code);assert.equal(await bound(),code);
  }
  const key=await bound();assert(key);await close();
  await page.evaluate(()=>{Story.god=true;loadMap(Story.ids.finale_0_1)});
  await idle();await page.waitForFunction(()=>!action&&p.vy===0&&cool<=0);
  const slot=page.locator('#quickStack #extraQuickbar .slot[data-code="'+key+'"]');
  await slot.waitFor();await press(key);
  await page.waitForFunction(({skill,key,word})=>{
   const b=quickButtons.find(b=>b.dataset.code===key);
   const ready=skill==='shadowLegion'?projectiles.some(r=>r.kind===skill&&r.phase==='hunt'):arch.remaining>0;
   return ready&&!action&&jobCooldowns[skill]>0&&b?.dataset.lcState==='follow'&&b.querySelector('.slot-state').textContent===word;
  },{skill,key,word});
  const cue=await slot.evaluate(b=>{
   const r=b.querySelector('.slot-state').getBoundingClientRect(),s=b.getBoundingClientRect();
   return {label:b.getAttribute('aria-label'),visible:r.width>0&&r.height>0&&r.left>=s.left-2&&r.right<=s.right+2&&s.bottom<=innerHeight+1};
  });
  assert(cue.visible,JSON.stringify(cue));assert(cue.label.includes('다시 눌러'));
  await snap('ready');
  const cd=()=>page.evaluate(k=>jobCooldowns[k],skill),start=await cd();
  await press(key);
  await page.waitForFunction(({skill,key})=>{
   const b=quickButtons.find(b=>b.dataset.code===key);
   const ended=skill==='shadowLegion'?!projectiles.some(r=>r.kind===skill&&r.phase==='hunt'):arch.remaining<=0&&arch.rain!=null;
   return ended&&b?.dataset.lcState==='cooldown'&&Number(b.querySelector('.slot-state').textContent)>0;
  },{skill,key},{timeout:2300});
  const end=await cd();assert(end<=start&&end>start-4);assert.deepEqual(errors,[]);
  await snap('spent');console.log('CUE_PASS',id,width,original,key,cue.label,start,end);
 }catch(e){
  console.error('CUE_FAIL',id,width,e,errors,await page.evaluate(k=>[menuOpen,action?.kind,p.jobSkills[k],jobCooldowns[k],bindings[keyboardControl(k)],quickButtons.map(b=>[b.dataset.code,b.dataset.lcState,b.querySelector('.slot-state').textContent]).filter(a=>a[2])],skill).catch(String));
  await snap('failure').catch(()=>{});throw e;
 }finally{await page.close()}
}
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const id of (process.argv.length>2?process.argv.slice(2):Object.keys(cases))){
   assert(Object.hasOwn(cases,id));
   for(const width of [960,1280])try{await run(b,s.url,id,width)}catch{process.exitCode=1}
  }
 }finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
