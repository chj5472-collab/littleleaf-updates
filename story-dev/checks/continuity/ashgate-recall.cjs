'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
// GAME=... CHROME=... OUTPUT=... node checks/continuity/ashgate-recall.cjs
const {prep,skills}=require('./village-offers.cjs');
const out=process.env.OUTPUT||process.env.PATROL_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
const scenarios=[
 ['ag_span',23,1068,19,0,false],
 ['boarGlen',19,83,23,16,true],
 ['ag_wall',21,1017,26,7,true],
 ['ag_span',24,83,19,0,false],
 ['boarGlen',20,87,23,32,true]
];
function inspect(){
 const save=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot))).p;
 return {map:p.map,name:MAPS[p.map]?.name,id:MAPS[p.map]?.storyId,level:p.level,xp:p.xp,place:p.story.place,saveMap:save.map,savePlace:save.story.place,
   i:p.story.journal.harvest.i,count:p.story.journal.harvest.kills,guide:LeafHarvest.guidance(),hud:document.querySelector('#jrhud')?.innerText};
}
(async()=>{
 const server=await require('./serve-game.cjs')();
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}});const errs=[],records=[];
 page.on('pageerror',e=>errs.push(String(e)));
 page.setDefaultTimeout(8500);
 const idle=async()=>{await page.waitForFunction(()=>started&&!menuOpen&&!Story.paused&&!window.leafLoading&&!StoryEvents.active()&&!StoryDialogue.active());await page.waitForTimeout(380)};
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.evaluate(prep,{job:'warrior',weapon:skills.warrior[0],id:skills.warrior[1],c:0});await idle();
 for(const s of scenarios){
  const width=s[1]===23?960:1280;await page.setViewportSize({width,height:width*9/16});
  await page.evaluate(([field,lev,xp,i,kills,accepted])=>{
   const j=p.story.journal;
   j.pilgrimage={};
   Object.assign(j.windhaven,{arrivedJob:'warrior',palaceStep:17,destinationJob:'warrior',farewellJob:'warrior',passageJob:'warrior',patrol:{stage:9,count:0,paid:{1:170,2:190,5:210,6:230,7:230}}});
   const paid=[];for(const row of LeafHarvest.debugStages()){if(row.i===i)break;paid[row.i]=Math.round(xpToNextLevel(row.level)*.2)}
   j.harvest={i,items:0,kills,sites:[],accepted,paid};
   Object.assign(p,{level:lev,xp});p.hp=maxHP();p.mp=maxMP();
   p.story.place=field;loadMap(Story.ids[field]);immune=60;hud();if(!save())throw Error('save');
  },s);
  await idle();

  const town=s[0]==='boarGlen'?'boriyeoul':'ashgate';
  const before=await page.evaluate(inspect);
  const load=async()=>{
   await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
   await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  };
  const key=k=>page.keyboard.press(k,{delay:42});
  assert(await page.evaluate(()=>LeafHarvest.returnPoint()==null));
  // Emulate a save written by the previous under-level redirect.
  await page.evaluate(()=>{
   loadMap(0);p.story.place=null;immune=30;hud();if(!save())throw Error('save');
  });
  await load();
  const lost=await page.evaluate(inspect);
  console.log('BEFORE_RECOVERY',JSON.stringify(lost));
  assert.equal(lost.map,0);assert.equal(lost.saveMap,0);
  const panel=page.locator('#jrwin .jrreturn:visible');
  await key('KeyQ');await panel.waitFor();assert.equal((await page.evaluate(inspect)).map,0);
  if(out)await page.screenshot({path:out+'/recall-'+s[1]+'.jpg',quality:82});
  await key('Escape');await idle();
  assert.equal((await page.evaluate(inspect)).map,0);
  const ledger=()=>page.evaluate(()=>JSON.stringify([p.story.journal.harvest,p.story.consumables?.counts,p.coins,p.level,p.xp]));
  const claimed=()=>page.evaluate(()=>!!p.story.consumables?.boriyeoulGift);
  const gift=town==='boriyeoul'&&s[1]===19;
  if(town==='boriyeoul'){
   assert.equal(await claimed(),!gift);
   if(!gift)await page.evaluate(()=>{
    // Returning character used their only free scroll before the old redirect.
    delete p.story.consumables.counts.return_boriyeoul;if(!save())throw Error('save');
   });
  }
  const expected=JSON.parse(await ledger());
  if(gift)expected[1].return_boriyeoul=1;
  const held=JSON.stringify(expected);
  await key('KeyQ');await panel.waitFor();await panel.click();await idle();
  const arrived=await page.evaluate(inspect);console.log('RECOVERY',JSON.stringify(arrived));
  assert.equal(arrived.id,town);assert.equal(await ledger(),held);assert.equal(arrived.count,s[4]);
  assert(await page.evaluate(()=>LeafHarvest.returnPoint()==null));
  await load();
  const after=await page.evaluate(inspect);
  if(town==='boriyeoul')assert.equal(await claimed(),true);
  assert.equal(after.id,town);assert.equal(after.savePlace,town);assert.equal(await ledger(),held);
  assert.equal(after.count,before.count);assert.equal(after.xp,before.xp);assert.equal(after.i,before.i);
  records.push({before,lost,after});
 }
 assert.deepEqual(errs,[]);
 if(out)fs.writeFileSync(out+'/ashgate-recall.json',JSON.stringify(records,null,2));
 console.log('RETURN_CHECKS',records.length);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
