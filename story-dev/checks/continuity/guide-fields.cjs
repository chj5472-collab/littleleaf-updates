'use strict';
// Disposable checkpoints. Pin each practice, inspect the actual tracker, then
// take the displayed portal without mutating the map ID. Foes may not derail the route test.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {prep,skills}=require('./village-offers.cjs');
const out=process.env.OUTPUT;
const configs=[['warrior','boriyeoul',15],['warrior','ashgate',20],['mage',null,15],['archer',null,15],['fighter',null,15]];
function checkpoint({job,area,level}){
 const j=p.story.journal;
 if(job==='warrior'){
  j.windhaven.patrol={stage:9,count:0,paid:{}};j.harvest.i=level===20?12:2;
 }else area=MAPS.find(m=>m?.journey?.job===job&&m.journey.key===LeafJobChapters.paths[job][0]&&m.journey.i===1).storyId;
 p.level=level;p.hp=maxHP();p.mp=maxMP();Story.god=true;
 p.story.life={guild:{jobs:{},tools:{},wear:{}}};loadMap(Story.ids[area]);save();return area;
}
function setup(mode){
 const g=p.story.life.guild;
 if(mode!=='letter'){
  g.introduced=true;g.jobs.mine={from:'caldeonCity',paid:false};g.tools.mine=1;
  g.wear.mine=mode==='worn'?30:0;
  if(mode==='report')Object.assign(g.jobs.mine,{a:true,b:true});
 }
 p.story.journal.pins=['guild:'+(mode==='letter'?'letter':'mine')];hud();
}
async function run(b,url,[job,area,level]){
 const t=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 const read=(f,x)=>t.evaluate(f,x),key=code=>t.keyboard.press(code,{delay:60});
 const wait=ms=>t.waitForTimeout(ms),shot=label=>t.screenshot({path:path.join(out,job+level+'-'+label+'.jpg'),quality:84});
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active(),null,{timeout:9000});
 const trace=async mode=>{
  await wait(610);
  const v=await read(()=>{
   const q=LeafQuestLog.snapshot(),s=q.quests.find(l=>l.id===q.tracked.find(k=>k.startsWith('guild:')));
   return {job:p.job,area:MAPS[p.map].storyId,level:p.level,tracked:q.tracked,goal:MAPS[s?.map]?.storyId,npc:s?.npc,
    via:document.querySelector('.jrsection.jrside')?.innerText,gate:s?LeafRoads.routeGate(MAPS[s.map]):null};
  });
  console.log('PIN',mode,JSON.stringify(v));await shot(mode);return v;
 };
 t.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,240))});
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await wait(410);
  await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await idle();
  const from=await read(checkpoint,{job,area,level});await idle();await wait(460);
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();await wait(370);
  await read(()=>{Story.god=true});
  assert.equal(await read(()=>MAPS[p.map].storyId),from);
  await read(setup,'letter');const letter=await trace('letter');
  const home=job==='warrior'?area:await read(()=>LeafJobChapters.paths[p.job][0]);
  assert.equal(letter.goal,job==='warrior'?area:home+'_hall');
  assert(letter.via?.includes('세 사람의 초대'));
  if(job!=='warrior'){
   assert(letter.via.includes('오른쪽'));assert(letter.gate?.x>600);
  }
  await read(setup,'practice');const active=await trace('practice');
  const dest=job==='warrior'?(level===20?'ag_road':'barleyWaves'):from;
  assert.equal(active.goal,dest);
  if(job==='warrior'){
    await read(dest=>{
     const m=MAPS[p.map],gate=m.harvest.links.find(e=>e.to===dest);
     Object.assign(p,{x:gate.x,y:GROUND,vx:0,vy:0});cam=cameraForPlayer();
    },dest);
    await key('ArrowDown');await wait(800);await idle();assert.equal(await read(()=>MAPS[p.map].storyId),dest);
    const pin=await trace('arrived');assert.equal(pin.goal,dest);
  }
  const market=job==='warrior'?area:home+'_market';
  await read(setup,'worn');const worn=await trace('worn');
  assert.equal(worn.goal,market);assert(worn.via?.includes('무료 수리'));
  await read(setup,'report');const ready=await trace('report');
  assert.equal(ready.goal,market);
  if(job!=='warrior')assert(ready.via.includes('오른쪽'));
  await read(()=>{
    const m=MAPS[p.map],n=LeafRoads.gatherNodes(m).find(n=>n.kind===1);
    Object.assign(p,{x:n.x-45,y:GROUND,vx:0,vy:0});cam=cameraForPlayer();
  });
  await wait(420);await shot('pick');
  await read(()=>{p.story.life.guild.wear.mine=30});
  await wait(370);await shot('zero');
  await read(()=>{p.story.life.guild.wear.mine=1});
  const gate=await read(market=>{
   const m=MAPS[p.map],door=m.harvest?.links.find(e=>e.to===market)||LeafRoads.routeGate(MAPS[Story.ids[market]]);
   Object.assign(p,{x:door.x,y:GROUND,vx:0,vy:0});cam=cameraForPlayer();
   return typeof door.to==='number'?MAPS[door.to].storyId:door.to
  },market);
  await wait(210);await key('ArrowDown');await wait(900);await idle();
  assert.equal(await read(()=>MAPS[p.map].storyId),gate);assert.equal(gate,home);
  assert.deepEqual(errors,[]);console.log('GUIDED',job,level,from,dest,gate);
 }catch(e){await shot('error').catch(()=>{});console.error('FAIL',job,level,e.stack,errors);process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 if(!out)throw Error('Set OUTPUT');fs.mkdirSync(out,{recursive:true});
 const host=await require('./serve-game.cjs')(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu']});
 try{for(const c of configs)if(process.argv.length<3||process.argv.includes(c[0]))await run(b,host.url,c)}
 finally{await b.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
