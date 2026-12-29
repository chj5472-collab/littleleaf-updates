'use strict';
// Late-game fixtures stay in their own browser context. Test the range at both
// edges of the forge and reopen the ending without a second quest payment.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {plans,prep}=require('./journal-play.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
async function test(browser){
 const t=await browser.newPage({viewport:{width:1060,height:620}}),errors=[];
 const read=(fn,args)=>t.evaluate(fn,args),wait=n=>t.waitForTimeout(n),key=(k='Space')=>t.keyboard.press(k,{delay:36});
 const stable=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 t.on('pageerror',e=>{errors.push(String(e));console.error('WEBERROR',e.stack?.slice(0,780))});
 t.setDefaultTimeout(7300);
 const shot=async id=>{
  if(!process.env.KEEPER_PICTURES)return;
  const s=(await t.screenshot({type:'jpeg',quality:63})).toString('base64');
  for(let i=0;i<s.length;i+=3400)console.log('KEEPERSHOT'+id+' '+i+' '+s.slice(i,i+3400));
 };
 async function pose(c,x){
  await read(({c,x})=>{
   if(MAPS[p.map].storyId!=='finale_'+c+'_0')loadMap(Story.ids['finale_'+c+'_0']);
   TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,dir:1,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
  },{c,x});
  await stable();await wait(185);
 }
 async function forge(c,x){
  await pose(c,x);await key();
  const panel=t.locator('dialog.lfw[open]');await panel.waitFor();
  await panel.getByText('보급품',{exact:true}).click();
  const btn=panel.locator('.lfw-amounts button').filter({hasText:/^5개$/}).first();
  await btn.waitFor();assert(await btn.isEnabled());
  const coins=await read(()=>p.coins);
  await btn.click();await panel.getByText('구매 확정',{exact:true}).click();
  assert((await read(()=>p.coins))<coins);
  await key('Escape');await panel.waitFor({state:'hidden'});await stable();
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  const [second,weapon,skills]=plans.mage;
  await read(prep,{job:'mage',second,weapon,skills,c:5,level:60,field:0});await stable();
  await read(()=>{
   p.coins=50000;delete p.jobSkills.druidWorldTree;
   p.story.journal.mastery={druidWorldTree:20};
   const f=p.story.journal.finale;
   f.books[5].posted=true;
   if(LeafFieldLetters.read(p,5)[0].lines[0].some(w=>w.line.includes('살아 돌아왔다')))throw Error('Ending was visible before victory');
  });
  for(let c=0;c<6;c++){
   await forge(c,310);await forge(c,498);
   const mentor=await read(()=>LeafFinale.miniMarkers().find(m=>m.x===1190));
   if(c>=4){assert.equal(mentor.kind,'questNpc');assert(mentor.name.includes('보고'))}else assert(!mentor);
   console.log('FORGE49',c,mentor?.name||'earlier');
  }
  await read(()=>{
   const f=p.story.journal.finale;f.ended=true;f.groves={};
   for(const [c,a] of f.books.entries()){
    a.boss=1;a.step=6;a.response=c%2;a.posted=true;
    if(c) a.afterword={step:3,choice:(c-1)%2};
    if(c===0)a.rescue={1:{v:1,points:0,step:1,done:false,ready:false}};
    if(c<2)f.groves[c]={step:3,claimed:true,...(c?{reply:0}:{})};
   }
   if(!LeafFieldLetters.read(p,5)[0].lines[0].some(w=>w.line.includes('살아 돌아왔다')))throw Error('Missing epilogue');
   save();
  });
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await stable();await wait(300);
  const state=()=>read(()=>JSON.stringify([p.coins,p.xp,p.level,p.story.journal.finale]));
  const first=await state();
  for(let c=5;c>=0;c--){
   await pose(c,650);await key();
   const route=t.locator('#leaf-expedition-routes[open]');await route.waitFor();
   const txt=await route.innerText();
   assert(txt.includes('엘리나에게 답한 기억 1/6'),txt);
   assert(txt.includes('피난길')&&txt.includes('큰 꽃에서 엘리나'),txt);
   assert.equal(await route.locator('section>div').count(),6);
   assert(await route.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   if(c===4)await t.setViewportSize({width:960,height:540});
   const visible=await route.locator('[data-reunion]').evaluate(el=>{
    const r=el.getBoundingClientRect(),parent=el.closest('dialog').getBoundingClientRect();
    return r.top>=parent.top&&r.bottom<=parent.bottom&&r.bottom<=innerHeight;
   });
   assert(visible);
   if(c===5||c===4)await shot(c===5?'paths':'small');
   await route.locator('[data-reunion="'+c+'"]').click();
   await t.waitForFunction(()=>StoryDialogue.active());await wait(580);
   if(c===5)await shot('leon');
   for(let i=0;i<20&&await read(()=>StoryDialogue.active());i++){await key();await wait(175)}
   await stable();assert.equal(await state(),first);
   console.log('REUNION49',c);
  }
  assert.deepEqual(errors,[]);console.log('ENDING49 ok');
 }catch(e){
  console.error('ENDINGFAIL',e.stack?.slice(0,1024),await read(()=>[p.level,p.x,p.map,Story.paused,menuOpen,document.querySelector('dialog[open]')?.innerText.slice(-280)]).catch(String));
  await shot('bad');throw e;
 }finally{await t.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox','--allow-file-access-from-files']});
 try{await test(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
