'use strict';
// GAME=shortqa/game CHROME=/path/to/chromium node play.cjs [from=0] [toExclusive=6] [--skip-only | --clear-only] [--read] [--lean]
// Unshared browser profile. Accept each chapter at its guide, stage the
// completed patrol and approach positions, reduce each marked enemy to 1 HP.
// Only game keyboard actions decide kills, travel, story and checkpointing.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME||'shortqa/game','index.html')).href;
const opts=process.argv.slice(2),[from=0,to=6]=opts.filter(a=>!a.startsWith('--')).map(Number);
const team=opts.includes('--team');
const skipOnly=opts.includes('--skip-only'),clearOnly=opts.includes('--clear-only'),read=opts.includes('--read'),lean=opts.includes('--lean');
assert(Number.isInteger(from)&&Number.isInteger(to)&&0<=from&&from<to&&to<=6&&!(skipOnly&&clearOnly));
const D=path.resolve(process.env.PASSAGE_OUT||path.join(__dirname,'proof')),run=from+'-'+to+'-'+(skipOnly?'skip':clearOnly?'clear':'both');
fs.mkdirSync(D,{recursive:true});
const args=['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage'];
function prep(){
 if(!window.LeafPassage||!window.LeafPassageStory||Story.ids.passage_0==null)throw Error('GAME must include passage-story.js, passage.js and the integration hooks');
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='원정검수';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job:'warrior',map:Story.ids.landing_warrior});
 setFirstJob('warrior');p.level=31;p.secondJob='paladin';
 const j=p.story.journal;
 Object.assign(j.windhaven,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
 j.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};
 j.pilgrimage={};for(const k of LeafJobChapters.paths.warrior)j.pilgrimage[k]={step:13,count:0,seen:[]};
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon:'swordShield',armor:false};
 for(const id of jobSkillIds())p.jobSkills[id]=1;
 initJobState();initializeStats();p.hp=maxHP();p.mp=maxMP();p.potions=65;p.coins=700;
 p.map=Story.ids.windhaven;p.story.place='windhaven';
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0},visited:{windhaven:true},until:{}};
 loadMap(p.map);StoryLedger.session(p,0);save();
}
function setup(c){
 for(const [id,key] of [['basic','KeyX'],['talk','Space'],['dropThrough','ArrowDown'],['right','ArrowRight']]){
  if(controlOnKey(key)!==id)placeOnKeyboard(id,key);
  if(controlOnKey(key)!==id)throw Error('test binding unavailable '+key);
 }
 const books=Array.from({length:c},(_,i)=>({step:6,boss:1,first:290,last:310,clues:[0,1,2],patrols:true,response:i%2}));
 books.push({step:0,first:0,last:0,clues:[],boss:0});
 p.story.journal.finale={version:1,chapter:c,books,ended:false};
 p.level=31+5*c;p.xp=0;initializeStats();p.hp=maxHP();p.mp=maxMP();
 loadMap(Story.ids['finale_'+c+'_0']);
}
function patrol(c){
 const a=p.story.journal.finale.books[c];
 if(a.step!==1||!a.patrols||a.passage?.status!=='new')throw Error('guide did not offer the route');
 a.first=LeafFinale.goal(c,1);a.step=2;
 loadMap(Story.ids['finale_'+c+'_1']);save();hud();
}
function state(){
 const m=MAPS[p.map],s=p.story.journal?.finale,c=s?.chapter,a=s?.books?.[c];
 const q=window.LeafFinale?.log?.().at(-1),o=q?.objectives?.[0];
 return {c,map:m.storyId,place:p.story.place,level:p.level,x:p.x,y:p.y,hp:p.hp,
  progress:{xp:p.xp,kills:p.kills||0,coins:p.coins,step:a?.step,first:a?.first,last:a?.last,clues:a?.clues,boss:a?.boss,trail:a?.trail},
  a:a?.passage,r:window.LeafPassage?.state(),goal:{map:MAPS[q?.map]?.storyId,label:o?.label,n:o?.count,total:o?.total},
  action:action?.kind,paused:Story.paused,menu:menuOpen,active:StoryEvents.active(),dialogue:StoryDialogue.active(),loading:window.leafLoading,
  enemy:mobs.filter(e=>e.alive&&e.passage).map(e=>[e.name,e.x,e.y,e.hp,e.chief]),
  toast:document.getElementById('toast')?.textContent};
}
function place(point){
 const m=MAPS[p.map],r=LeafPassage.state();
 let dir=1,x=point,y=GROUND;
 if(point==='right')x=m.width-150;
 if(point==='left'){x=150;dir=-1}
 if(point==='barrier')x=r.room*2400-199;
 if(point==='pad'){x=r.pad.x;y=r.pad.y}
 if(point==='extra'){x=r.secondPad.x;y=r.secondPad.y}
 if(point==='chief'){
  const f=mobs.find(e=>e.alive&&e.chief&&e.passage);
  if(!f||!r.target||f.hp!==r.target.hp)throw Error('no live marked enemy');
  const b=f.base===GROUND?null:m.platforms.find(z=>z.y===f.base&&z.x<=f.home&&z.x+z.w>=f.home);
  if(f.base!==GROUND&&!b)throw Error('floating target');
  if(b&&f.x-b.x<78)dir=-1;
  x=f.x-dir*58;y=f.base;
  if(b&&(x>b.x+b.w-5||x<b.x+5))throw Error('no safe attack approach');
  f.hp=1;
 }
 TerrainTraversal.detach();
 Object.assign(p,{x,y,dir,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),args});
 const t=await b.newPage({viewport:{width:1280,height:720}});t.setDefaultTimeout(12000);
 const errors=[],missing=[],events=[];let tag='boot';
 t.on('pageerror',e=>{errors.push(e.stack);console.error('pageerror',e.message.slice(0,180))});
 t.on('requestfailed',r=>{if(/\.(?:webp|png|js|ogg|mp3|wav)(?:$|\?)/.test(r.url())&&!/ABORTED/.test(r.failure()?.errorText||''))missing.push(r.url().split('/').slice(-3).join('/'))});
 const wait=n=>t.waitForTimeout(n),press=(key,delay=50)=>t.keyboard.press(key,{delay});
 const file=s=>path.join(D,run+'-'+s),record=()=>fs.writeFileSync(file('log.json'),JSON.stringify({from,to,skipOnly,clearOnly,read,events,errors,missing},null,1));
 const snap=async(name,urgent=false)=>{if(!lean||urgent)await t.screenshot({path:file(tag+'-'+name+'.jpg'),quality:80})};
 const observe=async name=>{
  const s=await t.evaluate(state);events.push({tag,name,...s});
  console.log(tag,name,s.map,s.a?.room,s.a?.wave,s.a?.status,s.r?.phase||'-',s.goal.label);
  assert(s.hp>0);return s;
 };
 const ready=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active());
 const idle=()=>t.waitForFunction(()=>!action&&!menuOpen&&!Story.paused&&!window.leafLoading&&Math.abs(p.vy)<.01&&!TerrainTraversal.climbing(MAPS[p.map]));
 const locate=async point=>{await idle();await t.evaluate(place,point);await wait(80)};
 async function rejoin(){
  await t.reload({waitUntil:'domcontentloaded'});await wait(500);
  await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
  await ready();
 }
 async function cinema(name){
  // An empty stage script in a draft can advance during a map fade.
  // Its receipt is checked again after this helper, never written here.
  await t.waitForFunction(name=>{
   if(StoryEvents.active())return true;
   const r=LeafPassage.state();
   if(name==='finish')return r?.phase==='done';
   return name.startsWith('room')&&r?.room===Number(name.slice(-1))&&['next','battle'].includes(r.phase);
  },name);
  if(!await t.evaluate(()=>StoryEvents.active()))return ready();
  await wait(130);
  if(name==='room1'||name==='finish')await snap(name+'-scene');
  if(read){
   for(let i=0;i<360&&await t.evaluate(()=>StoryEvents.active());i++){
    await press('Space',35);await wait(120);
   }
  }else{
   for(let i=0;i<4&&await t.evaluate(()=>StoryEvents.active());i++){
    await press('Escape');await wait(160);
   }
  }
  await ready();
 }
 async function portal(point,target){
  await locate(point);await press('ArrowDown',62);
  await t.waitForFunction(id=>MAPS[p.map].storyId===id&&!window.leafLoading,target);
 }
 async function battle(n,k){
  await t.waitForFunction(([n,k])=>{
   const r=LeafPassage.state();
   return !window.leafLoading&&!Story.paused&&r?.room===n&&r.wave===k&&r.phase==='battle'&&!r.locked&&r.target;
  },[n,k]);
  const s=await observe('wave-'+n+'-'+k);
  assert.equal(s.a.status,'open');assert(s.a.seen);
  assert.equal(s.goal.map,s.map);assert.equal(s.goal.n,(n-1)*3+k);assert.equal(s.goal.total,9);
  assert.equal(s.enemy.filter(e=>e[4]).length,1);
  if(k===0)await snap('room'+n+'-battle');
  return s;
 }
 async function choose(which){
  await idle();await press('Space');
  const panel=t.locator('.ls-crossroads');await panel.waitFor({state:'visible'});await wait(395);
  assert.equal(await panel.locator('button').count(),which==='retry'?3:2);assert.match(await panel.locator('button').nth(which==='retry'?2:1).innerText(),/건너뛰기/);
  await snap(which,team&&from===0&&tag==='0-clear'&&which==='retry');
  if(which==='cancel')await press('Escape');
  else{
   if(which==='skip')await press('ArrowDown');
   if(which==='retry'){
    assert.match(await panel.locator('button').nth(1).innerText(),/전투로/);
    await press('ArrowDown');
   }
   await press('Space');
  }
  await panel.waitFor({state:'detached'});await ready();
 }
 async function enter(c,skip){
  tag=c+'-'+(skip?'skip':'clear');
  await t.evaluate(setup,c);await ready();
  await locate(600);await press('Space');await cinema('guide');
  await t.evaluate(patrol,c);await ready();
  await locate('right');const f=await observe('first-cleared');await snap('first-gate');
  assert.equal(f.goal.map,'passage_'+c);assert.equal(f.a.status,'new');
  await portal('right','passage_'+c);await cinema('room1');const s=await battle(1,0);
  assert.deepEqual(s.progress,f.progress);return f.progress;
 }
 async function skipped(c,baseline){
  // Leaving and then coming back through the original portal must resume.
  await portal('left','finale_'+c+'_1');await ready();
  const out=await observe('walk-back');assert.equal(out.a.status,'open');
  await portal('right','passage_'+c);await battle(1,0);
  await choose('cancel');const stay=await observe('cancelled');
  assert.equal(stay.r.phase,'battle');assert.equal(stay.a.status,'open');
  await choose('skip');const s=await observe('skipped');
  assert.equal(s.map,'finale_'+c+'_2');assert.equal(s.a.status,'skip');assert(!s.r);
  assert.deepEqual(s.progress,baseline);
  await portal('left','finale_'+c+'_1');await ready();
  await portal('right','finale_'+c+'_2');await ready();
 }
 async function defeat(n,k,baseline){
  await t.waitForFunction(()=>!action&&cool<=0&&!Story.paused);
  await t.evaluate(place,'chief');
  await press('KeyX',62);
  await t.waitForFunction(([n,k])=>{
   const r=LeafPassage.state();
   return r?.room===n&&r.wave===k+1;
  },[n,k],{timeout:5200});
  if(team&&n===3&&k===2){
   await press('Space',45);assert.equal(await t.locator('.ls-crossroads').count(),0);
  }
  const s=await observe('kill-'+n+'-'+k);
  assert.equal(s.a.wave,k+1);assert.deepEqual(s.progress,baseline);
  if(k===2&&n<3)assert.equal(s.r.phase,'clear');
  record();
 }
 async function advance(n){
  await locate('barrier');await snap('room'+n+'-open');
  await t.keyboard.down('ArrowRight');
  try{await t.waitForFunction(n=>LeafPassage.state()?.room===n+1,n,{timeout:5200})}
  finally{await t.keyboard.up('ArrowRight')}
  await cinema('room'+(n+1));
 }
 // No coordinate changes between guide markers in walking mode.
 async function walkTo(x){
  await idle();
  const delta=x-await t.evaluate(()=>p.x);
  if(Math.abs(delta)<=23)return;
  const key=delta>0?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(key);
  try{
   await t.waitForFunction(([x,d])=>d*(x-p.x)<17,[x,Math.sign(delta)],{timeout:18000});
  }finally{await t.keyboard.up(key)}
  await idle();
  const a=await t.evaluate(()=>[p.x,p.y]);
  assert(Math.abs(a[0]-x)<45,'walking to '+x+' stopped at '+a.join(','));
 }
 async function trail(c,n,baseline){
  await locate((n-1)*2400+1060);
  await press('Space');
  await t.waitForFunction(()=>LeafPassage.state()?.phase==='guide');
  if(n===1){
   await walkTo(920);await choose('retry');
   const battleAgain=await battle(n,1);
   assert.deepEqual(battleAgain.progress,baseline);assert.equal(battleAgain.a.guiding,undefined);
   await walkTo(1060);await press('Space');
   await t.waitForFunction(()=>LeafPassage.state()?.phase==='guide');
   await observe('reopened');
  }
  const start=await observe('guide-'+n);assert.equal(start.enemy.length,0);
  for(let i=0;i<=n;i++){
   if(n===2&&i===1){
    const current=await observe('partial');
    await rejoin();const saved=await observe('resume-partial');
    assert.deepEqual(saved.a,current.a);assert.equal(saved.r.guide.i,i);
   }
   const q=await t.evaluate(()=>LeafPassage.state()?.guide);
   assert.equal(q.i,i);
   const below=await t.evaluate(()=>GROUND);
   const needJump=c===0||q.y!==below;
   if(opts.includes('--walk-trail')){
    await walkTo(q.x);
    if(await t.evaluate(y=>p.y<y-20,q.y)){await press('ArrowDown',76);await idle()}
   }else await locate(q.x);
   if(needJump&&await t.evaluate(i=>LeafPassage.state()?.guide?.i===i,i)){
    const jump=await t.evaluate(()=>Object.values(bindings).find(key=>key&&controlOnKey(key)==='jump')||bindings.jump||'AltLeft');
    console.log('jump',c,n,i,jump,q.x,q.y);
    await press(jump,78);
    await t.waitForFunction(()=>p.vy!==0||p.y<GROUND);
   }
   if(c!==0){
    await idle();
    if(c===2||c===3)await press(q.dir===1?'ArrowRight':'ArrowLeft',66);
    if(c===1||c===2)await press('Space');
    if(c===5){
     await t.waitForFunction(()=>LeafPassage.state()?.guide?.echo);
     await t.keyboard.down('ArrowRight');
    }
   }
   try{
    await t.waitForFunction(i=>{const r=LeafPassage.state();return r?.wave===2||r?.guide?.i===i+1},i,{timeout:3600});
   }finally{if(c===5)await t.keyboard.up('ArrowRight')}
   if(process.env.TEAM_SNAP&&n===2&&i===0){
    const toast=await t.evaluate(()=>{
     const a=document.getElementById('toast'),b=a.getBoundingClientRect();
     const cv=document.getElementById('world').getBoundingClientRect(),s=Math.min(cv.width/W,cv.height/H);
     const y=cv.top+(cv.height-H*s)/2,shelf=LeafQuestOverlap.passageY;
     return {top:(b.top-y)/s,bottom:(b.bottom-y)/s,shelf,caption:a.style.opacity==='1'?a.textContent:''};
    });
    console.log('TRAIL_NOTICE',c,JSON.stringify(toast));
    if(toast.caption)assert(toast.top>=toast.shelf+62||toast.bottom<=toast.shelf-2);
    const pic=await t.screenshot({type:'jpeg',quality:74}),s=pic.toString('base64');
    for(let j=0;j<s.length;j+=3400)console.log('TEAMDRAW'+c+' '+j+' '+s.slice(j,j+3400));
   }
  }
  const last=await observe('cooperated-'+n);
  assert.equal(last.a.teamwork,(1<<n)-1);assert.equal(last.a.wave,2);
  assert.equal(last.a.guiding,undefined);assert.deepEqual(last.progress,baseline);
 }
 async function checkRack(){
  const inspect=()=>t.evaluate(()=>{
   const rack=document.getElementById('quickRack'),cs=getComputedStyle(rack),b=rack.getBoundingClientRect();
   const cv=document.getElementById('world').getBoundingClientRect(),s=Math.min(cv.width/W,cv.height/H);
   const gap=cv.top+(cv.height-H*s)/2+(LeafQuestOverlap.passageY-1)*s-document.querySelector('.topnav').getBoundingClientRect().bottom;
   return {gap,cues:rack.hasAttribute('data-leaf-combat'),hero:rack.hasAttribute('data-leaf-mask'),
    images:(cs.maskImage.match(/radial-gradient/g)||[]).length,blend:cs.maskComposite,
    alpha:cs.opacity,box:[b.x,b.y,b.width,b.height],keys:JSON.stringify(bindings),slots:rack.querySelectorAll('.slot').length};
  });
  const initial=await inspect();assert(initial.slots);
  for(const width of [960,1920,1280]){
   await t.setViewportSize({width,height:width*9/16});await wait(370);
   await t.mouse.move(8,8);await wait(120);
   const before=await inspect();
   console.log('HUD_CHECK',width,JSON.stringify({...before,keys:undefined}));
   assert(before.gap>=4,'Menu overlaps the passage header');
   assert(before.cues&&before.images>=2);assert.match(before.blend,/intersect/);
   assert.equal(before.alpha,'1');
   if(width===960)await snap('small',true);
   const [x,y,w,h]=before.box;
   await t.mouse.move(x+w*.6,y+h*.42);await wait(175);
   const over=await inspect();assert.equal(over.images,0);assert.deepEqual(over.box,before.box);
   await t.mouse.move(8,8);await wait(190);
   const after=await inspect();
   assert(after.images>=2);assert.equal(after.keys,initial.keys);assert.deepEqual(after.box,before.box);
   assert.equal(after.slots,initial.slots);
  }
  await press('KeyK');await t.waitForFunction(()=>LeafWindows.has('skills'));await wait(190);
  const menu=await inspect();assert(!menu.cues);assert.equal(menu.images,0);
  await press('Escape');await idle();await wait(280);assert((await inspect()).images>=2);
  console.log('HUD_EDIT_PASS',initial.slots);
 }
 async function complete(c,baseline){
  const home='finale_'+c+'_0',next='finale_'+c+'_2';
  for(let n=1;n<=3;n++){
   for(let k=0;k<3;k++){
    if(n!==1||k!==0)await battle(n,k);
    if(n===1&&k===0){
     await locate('pad');await t.waitForFunction(()=>LeafPassage.state()?.surge>0);
     const boost=await observe('cooperation');assert(!boost.r.pad);await snap('surge');
    }
    if(n===1&&k===1){
     await locate(540);await choose('town');
     const stopping=await observe('town');assert.equal(stopping.map,home);assert(!stopping.r);
     assert.equal(stopping.a.wave,1);assert.equal(stopping.goal.map,home);
     await locate(600);await choose('resume');
     const back=await battle(1,1);assert.deepEqual(back.a,stopping.a);assert.deepEqual(back.progress,baseline);
    }
    if(n===2&&k===1){
     const before=await observe('save');
     await rejoin();const loaded=await observe('reload');
     assert.equal(loaded.map,before.map);assert.deepEqual(loaded.a,before.a);assert.deepEqual(loaded.progress,baseline);
     await battle(n,k);
    }
    if(team&&k===1){
     assert.match((await t.evaluate(state)).goal.label,/전투 또는/);
     if(n===1&&(c===0||c===4)){await locate(944);await wait(180);await snap('choice',true)}
     await trail(c,n,baseline);
    }
    else{
     if(team&&k===2){
      const s=await observe('support-'+n);
      assert(s.r.secondPad&&s.r.pad);assert.notEqual(s.r.pad.y,s.r.secondPad.y);
      if(n===1&&(c===0||c===4)){await locate(2400*(n-1)+1560);await wait(160);if(c===0&&opts.includes('--hud'))await checkRack();await snap('support',true)}
      await locate('extra');await t.waitForFunction(()=>LeafPassage.state()?.surge>0);
      const after=await t.evaluate(state);assert(!after.r.pad&&!after.r.secondPad);
     }
     await defeat(n,k,baseline);
    }
   }
   if(n!==3)await advance(n);
  }
  await cinema('finish');
  await t.waitForFunction(()=>LeafPassage.state()?.phase==='done');
  const last=await observe('finished');await snap('done');
  assert.equal(last.a.status,'done');assert.equal(last.a.room,3);assert.equal(last.a.wave,3);
  assert.deepEqual(last.progress,baseline);assert.equal(last.enemy.length,0);
  if(c%2){
   await portal('right',next);
  }else{
   await idle();await press('Space');await t.waitForFunction(id=>MAPS[p.map].storyId===id,next);
  }
  await ready();
 }
 async function onward(c,skip,baseline){
  const expected='finale_'+c+'_2',status=skip?'skip':'done';
  const s=await observe('onward');assert.equal(s.map,expected);assert(!s.r);assert.equal(s.a.status,status);
  assert.equal(s.goal.map,expected);assert.equal(s.goal.total,3);assert.deepEqual(s.progress,baseline);
  await snap('next');
  // Verify normal investigation starts here, without an extra patrol or return.
  await locate(740);await press('Space');await cinema('clue');
  const q=await observe('clue');assert.deepEqual(q.progress.clues,[0]);assert.equal(q.goal.n,1);
  assert.equal(q.a.status,status);assert.equal(q.progress.step,2);assert(q.progress.xp>baseline.xp);
  record();
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await wait(550);
  await t.evaluate(prep);await ready();await rejoin();
  for(let c=from;c<to;c++){
   for(const skip of (skipOnly?[true]:clearOnly?[false]:[true,false])){
    const baseline=await enter(c,skip);
    if(skip)await skipped(c,baseline);else await complete(c,baseline);
    await onward(c,skip,baseline);
    console.log('PASS',tag);
   }
  }
  const count=name=>events.filter(e=>e.name.startsWith(name)).length;
  assert.equal(count('kill-'),skipOnly?0:(team?6:9)*(to-from));
  assert.equal(count('clue'),(skipOnly||clearOnly?1:2)*(to-from));
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log('PASS',run,'hits',count('kill-'),'reloads',count('reload'),'clues',count('clue'));
 }catch(e){
  const info=await t.evaluate(state).catch(()=>null);events.push({tag,name:'failure',...info,error:e.stack});
  console.error('FAIL',tag,e.stack,info);await snap('failure',true).catch(()=>{});process.exitCode=1;
 }finally{record();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

