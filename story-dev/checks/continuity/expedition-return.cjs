'use strict';
// GAME is the assembled development runtime. Each browser context starts
// from an isolated first-job save. Stage one patrol and the walking distance,
// then press the actual travel key and compare the next map with the HUD.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {prep,skills}=require('./village-offers.cjs'),serve=require('./serve-game.cjs');
const visits={
 warrior:['caldeonGate','caldeonAcademy','dandelionWay','goatRidge','ag_wall','dawnwall_1','caldeonCity'],
 mage:['landing_mage','stillwater_market','unbound_1','unbound_6'],
 archer:['landing_archer','pinewatch_market','reedveil_1','reedveil_6'],
 fighter:['landing_fighter','emberstep_market','tidebreak_1','tidebreak_6']
};
function allRoads({job,second}){
 const j=p.story.journal;
 const expected=(v,why)=>{if(!v)throw Error(job+' '+why)};
 const before=LeafRoads.guidance();
 expected(before?.[0]==='left'&&before[2]===150,'missing first-job hunt guide');
 expected(!LeafFinale.guidance(),'first job guidance unexpectedly replaced');
 const keys=LeafJobChapters.paths[job];
 for(const key of keys)j.pilgrimage[key]={step:13,count:0,seen:[]};
 Object.assign(j.windhaven,{gatePermit:true,index:25,arrivedJob:job,destinationJob:job,passageJob:job,farewellJob:job});
 p.story.history['windhaven:24']=true;
 p.level=40;p.secondJob=second;p.hp=maxHP();p.mp=maxMP();
 j.finale={chapter:2,books:Array.from({length:3},(_,i)=>({step:i<2?6:1,boss:i<2?1:0,patrols:true,first:3,last:0,clues:[],response:0})),ended:false};
 const target=MAPS[Story.ids.finale_2_1];
 const roads=[],boundary=[],travel=[],missing=[];
 const orig=p.map;
 // The same door is exposed by two APIs on some harvest maps.
 // Travel uses the career gate before local links, then chapter links.
 for(const [i,m] of MAPS.entries()){
  if(!m.storyId||m.finale||!(m.journey?.job===job||m.landingJob===job||job==='warrior'&&(m.caldeon||m.harvest||m.rabbit||m.prairie)))continue;
  p.map=i;p.story.place=m.storyId;p.x=m.width*.29;p.y=GROUND;
  const via=LeafFinale.nextStop(target),hint=LeafFinale.guidance(),marker=LeafFinale.travelMarker(),gate=LeafFinale.nextGate(via);
  const why=m.storyId+' / '+via+' / '+JSON.stringify(hint);
  if(!via||!hint?.length){missing.push(why);continue}
  const road=LeafRoads.gates().find(d=>MAPS[d.to]?.name===via);
  const local=Story.localPortals().find(e=>MAPS[Story.ids[e.to]]?.name===via);
  const field=m.fieldLinks?.find(e=>LeafChapter.open(e)&&MAPS[Story.ids[e.to]]?.name===via);
  const live=marker||road||local||field;
  expected(live&&hint[2]===live.x&&hint[1]===via+' 이동'&&(marker||live.x===gate?.x),why+' wrong door');
  if(!marker)expected(gate.dir===(live.dir??(live.x<m.width/2?-1:1)),why+' wrong crafting direction');
  expected(Math.abs(live.x-p.x)<140||hint[0]===(live.x<p.x?'left':'right'),why+' wrong direction');
  p.x=live.x;
  expected(LeafFinale.guidance()[0]==='dropThrough',why+' door disabled at exact x');
  const max=marker?139.5:road?103:local?139.5:field.rangeX;
  p.x=live.x+max;
  expected(LeafFinale.guidance()[0]==='dropThrough',why+' unready at '+max);
  p.x+=0.5;
  expected(LeafFinale.guidance()[0]==='left',why+' too early at '+(max+.5));
  j.muted=['lastleaf:2'];expected(!LeafFinale.guidance()?.length,why+' ignored muted');j.muted=[];
  if(!marker)roads.push(m.storyId);else travel.push(m.storyId);
  boundary.push([m.storyId,via,live.x,max]);
 }
 // Ensure the existing mainland and finale arrows remain independent.
 p.map=Story.ids.finale_2_0;p.story.place='finale_2_0';p.x=220;
 expected(LeafFinale.guidance()[2]===MAPS[p.map].width-150,'main district gate');
 p.map=orig;p.story.place=MAPS[p.map].storyId;
 return {roads:roads.length,travel:travel.length,missing,before:before?.slice(0,3),boundary};
}
async function run(browser,url,job,second){
 const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(16000);
 const test=async fn=>page.evaluate(fn);
 const stable=async()=>page.waitForFunction(()=>started&&!Story.paused&&!window.leafLoading&&!menuOpen&&!StoryDialogue.active());
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,weapon:skills[job][0],id:skills[job][1],c:0});await stable();
  await page.reload({waitUntil:'domcontentloaded'});
  for (const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(sel);await stable();
  const {boundary,...stats}=await page.evaluate(allRoads,{job,second});
  console.log(job,JSON.stringify(stats));
  assert.deepEqual(stats.missing,[]);
  assert(stats.roads>0&&stats.travel>0);
  for(const id of visits[job]){
   const door=boundary.find(([k])=>k===id);assert(door,'No test door at '+id);
   const [,via,x]=door;
   await page.evaluate(id=>loadMap(Story.ids[id]),id);await stable();
   await page.evaluate(x=>{TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud()},x);
   await page.waitForFunction(name=>document.querySelector('#jrhud [data-id="lastleaf:2"]')?.innerText.includes(name),via);
   const [from,hint,tracker]=await test(()=>[MAPS[p.map].storyId,LeafFinale.guidance()?.slice(0,3),document.querySelector('#jrhud [data-id="lastleaf:2"]')?.innerText]);
   assert.equal(from,id);assert.deepEqual(hint,['dropThrough',via+' 이동',x]);
   assert(tracker?.includes(via),id+' missing: '+via+' / '+tracker);
   await page.keyboard.press('ArrowDown',{delay:35});await stable();
   const to=await test(()=>MAPS[p.map].name);
   console.log(job,id,'→',to,tracker.split('\n').slice(2,4).join(' / '));
   assert.equal(to,via);
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
}
(async()=>{
 const server=await serve();
 try{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu']});
  try{
   for(const [job,second] of Object.entries({warrior:'darkKnight',mage:'druid',archer:'heavyArcher',fighter:'breaker'}))
    await run(browser,server.url,job,second);
  }finally{await browser.close()}
 }finally{server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
