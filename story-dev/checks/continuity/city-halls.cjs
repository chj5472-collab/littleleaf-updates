'use strict';
// Enters each school from a normal saved slot, then uses keyboard controls.
// Grade and route flags belong only to slot preparation, never to the drill.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const output=path.resolve(process.env.PATROL_OUT||'school-qa');
const phase='hall';
const jobs=[['mage','stillwater','staff'],['archer','pinewatch','shortbow'],['fighter','emberstep','handWrap']];
fs.mkdirSync(output,{recursive:true});
function prep({job,town,weapon}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='은솔';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=12;p.secondJob=null;
 const j=p.story.journal;j.windhaven.arrivedJob=job;
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon,armor:false};initJobState();initializeStats();
 p.stats[mainStat()]=(p.stats[mainStat()]||0)+Math.floor(availableStats()*.75);p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.hp=maxHP();p.mp=maxMP();p.potions=0;p.coins=90000;
 j.pilgrimage={[town]:{step:1,count:0,seen:[]}};
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{hp_potion:0,mp_potion:0},visited:{windhaven:true},until:{}};
 p.map=Story.ids[town];p.story.place=town;loadMap(p.map);
 StoryLedger.session(p,0);if(!save())throw Error('Failed to stage a fresh slot');
}
function inspect(){
 const rack=document.getElementById('quickRack'),badge=document.getElementById('lab-badge').getBoundingClientRect(),nav=document.querySelector('#game .topnav').getBoundingClientRect(),mini=document.querySelector('#game .location').getBoundingClientRect();
 const m=MAPS[p.map],archive=LeafJobChapters.archive?.(),resident=LeafJobChapters.resident?.(),first=LeafFirstJob;
 const items=first.rows(p).map(r=>{
  const it=first.get(r.itemId);
  return {uid:r.uid,id:r.itemId,name:it.name,job:it.job,slot:it.slot,grade:LeafEquipment.gradeOf(r),enhance:r.enhance,usable:first.usable(p,it)};
 });
 return {area:m.storyId,name:m.name,index:m.journey?.i,x:p.x,y:p.y,width:WORLD,camera:cam,level:p.level,hp:p.hp,job:p.job,
  menu:menuOpen,dialog:StoryDialogue.active(),coins:p.coins,pots:p.potions,
  count:p.story.consumables.counts,spring:m.spring,last:p.story.springs.last,task:p.story.journal.pilgrimage?.[m.journey?.key]?.step,
  items,archive:archive&&{name:archive.name,x:archive.x,mark:archive.mark},resident:resident&&{name:resident.name,x:m.width/2},
  survey:!!p.story.journal.surveys?.[m.journey?.key],
  district:m.cityDistrict,shop:Story.shopAt()?.target,
  gates:LeafRoads.gates().map(({x,to})=>({x,id:MAPS[to]?.storyId,district:MAPS[to]?.cityDistrict,i:MAPS[to]?.journey?.i})),
  visible:[...document.querySelectorAll('dialog[open]')].map(d=>[d.className,d.getAttribute('aria-label'),d.innerText.slice(0,400)]),
  shops:(m.shops||[]).map(({x,y,name,kind,target,scene,rangeX,rangeY,cityMarket})=>({x,y,name,kind,target,scene,rangeX,rangeY,cityMarket})),
  badgeClear:[nav,mini].every(r=>r.right<badge.left||r.left>badge.right||r.top>badge.bottom||r.bottom<badge.top),rack:parseFloat(getComputedStyle(rack).opacity),rackHint:{box:LeafCityDrills.bounds?.(0,0),overlap:rack.getAttribute('data-leaf-overlap'),mask:rack.getAttribute('data-leaf-mask'),hover:rack.matches(':hover'),focus:rack.matches(':has(:focus-visible)'),active:document.activeElement.id,outer:rack.parentElement.id},
  targets:mobs.filter(m=>m.cityTarget).map(m=>m.x),action:action?.kind,face:p.dir,story:StoryEvents.active(),keys:{basic:bindings.basic,talk:bindings.talk,left:bindings.left,right:bindings.right,portal:bindings.dropThrough}};
}
async function visit(browser,[job,town,weapon]){
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 const events=[],errors=[],trades=[],base=path.join(output,phase+'-'+town);
 page.setDefaultTimeout(20800);page.on('pageerror',e=>{errors.push(e.stack);console.error(job,'ERROR',e.stack.slice(0,398))});
 const read=()=>page.evaluate(inspect),wait=ms=>page.waitForTimeout(ms),kb=page.keyboard;
 const tap=(key,delay=52)=>kb.press(key,{delay});
 const load=area=>page.waitForFunction(area=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
  !StoryEvents.active()&&MAPS[p.map].storyId===area&&!document.getElementById('titleStart').getClientRects().length,area);
 const reopen=async(area=town)=>{
  await page.reload({waitUntil:'domcontentloaded'});await wait(540);await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load(area);await wait(310);
 };
 const snap=async label=>{
  const s=await read();events.push({label,...s});
  await page.screenshot({path:base+'-'+label+'.jpg',quality:90});
  console.log(phase,town,label,Math.round(s.x),s.menu,s.coins,s.shops.map(v=>v.kind));return s;
 };
 async function go(x){
  for(let i=0;i<4;i++){
   const s=await read(),d=Math.sign(x-s.x);
   if(Math.abs(s.x-x)<20)return;
   const code=d>0?s.keys.right:s.keys.left;
   await kb.down(code);
   try{await page.waitForFunction(([x,d])=>d*(p.x-x)>=-5,[x,d])}finally{await kb.up(code)}
   await wait(150);
  }
  assert(Math.abs((await read()).x-x)<24,'Could not walk to '+x);
 }
 async function panorama(prefix=''){
  const {width}=await read();
  for(const [label,x] of [['west',510],['center',width/2-168],['east',width-360]]){
   await go(x);await wait(290);await snap(prefix+label);
  }
 }
 async function portal(pred,label){
  const origin=await read(),gate=origin.gates.find(pred);
  assert(gate,'Gate '+label+' missing '+JSON.stringify(origin.gates));assert(gate.id);
  await go(gate.x);await snap(label+'-door');await tap(origin.keys.portal);await load(gate.id);await wait(180);
  const arrived=await snap(label+'-arrive');assert.equal(arrived.area,gate.id);return arrived;
 }

 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await wait(510);
  await page.evaluate(prep,{job,town,weapon});await reopen();
  const start=await read();assert.equal(start.index,0);
  await go(1300);assert((await snap('square')).badgeClear);
  for(const [width,height] of [[960,540],[1366,768],[1280,720]]){
   await page.setViewportSize({width,height});await page.mouse.move(335,170);await wait(467);const screen=await snap('width'+width);
   assert(screen.badgeClear,'developer badge covers menu at '+width);
   if(width===960)assert(screen.rack<.2,'town UI obscures a resident');
  }
  await portal(d=>d.district==='hall','visit');
  await go(535);await snap('teacher');await tap(start.keys.talk);await wait(730);
  await snap('choose');await tap(start.keys.talk);await wait(720);
  await page.mouse.move(945,534);await wait(276);
  let state=await snap('begin');assert.equal(state.targets.length,1,'one practice target '+JSON.stringify([state.targets,state.story]));
  const lines={mage:[[740,1],[1120,1],[1120,-1],[1120,1]],archer:[[980,1],[1310,1],[1145,1]],fighter:[[874,1],[994,-1],[1450,-1],[1330,1]]};
  for(const [n,[x,d]] of lines[job].entries()){
   await go(x);const a=await read();if(a.face!==d)await tap(d===1?a.keys.right:a.keys.left,41);
   await wait(290);let b=await snap('aim'+n);assert(b.rack<=.18,'HUD should fade during aim, opacity '+b.rack+JSON.stringify(b.rackHint));console.log('target',job,n,b.x,b.face,b.targets,b.keys.basic);
   await kb.down(b.keys.basic);
   try{await page.waitForFunction(()=>!mobs.some(m=>m.cityTarget),undefined,{timeout:4400})}finally{await kb.up(b.keys.basic)}
   await wait(535);b=await snap('hit'+n);assert.equal(b.targets.length,n<lines[job].length-1?1:0);
  }
  await go(535);await tap(start.keys.talk);await wait(700);await snap('replay');await tap(start.keys.talk);await wait(700);state=await read();assert.equal(state.targets.length,1);
  await page.mouse.move(335,170);const street=await portal(d=>d.district==='market','market');assert.equal(street.targets.length,0);
  await go(1600);assert((await snap('shops')).rack>.8,'HUD not restored');
  await tap(await page.evaluate(()=>bindings.worldMap));await page.waitForSelector('#leaf-atlas[open]');
  await wait(500);await snap('atlas');
  const pins=await page.locator('#leaf-atlas .la-pin').allTextContents();
  for(const key of [start.name,state.name,street.name])assert(pins.some(t=>t.includes(key)),key+' missing '+pins);
  await tap('Escape');await wait(308);
  await portal(d=>d.district==='hall','back');
  await reopen(town+'_hall');state=await snap('reopen');assert.equal(state.targets.length,0);
  await portal(d=>d.id===town,'home');assert.equal((await read()).coins,start.coins);
  assert.deepEqual(errors,[]);console.log('PASS',phase,town);
 }catch(e){
  console.error('FAIL',town,e.stack.slice(0,378),errors.slice(0,2));await snap('stop').catch(()=>{});process.exitCode=1;
 }finally{fs.writeFileSync(base+'.json',JSON.stringify({events,errors},null,2));await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 const names=process.argv.slice(2),selected=jobs.filter(([job,town])=>!names.length||names.includes(job)||names.includes(town));
 try{assert(selected.length);await Promise.all(selected.map(cfg=>visit(b,cfg)))}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
