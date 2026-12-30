'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
// GAME=... CHROME=... OUTPUT=... node checks/continuity/ashgate-resume.cjs
const {prep,skills}=require('./village-offers.cjs');
const out=process.env.OUTPUT||process.env.PATROL_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
const scenarios=[
 ['ag_span',23,1068,19,0,false],
 ['boarGlen',19,83,23,16,true],
 ['ag_wall',21,1017,26,7,true],
 ['ag_span',24,83,19,0,false]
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
  const before=await page.evaluate(inspect);assert.equal(before.id,s[0]);assert.equal(before.saveMap,before.map);
  const tag=s[0]+'-'+s[1];
  if(out)await page.screenshot({path:out+'/'+tag+'-before.jpg'});
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  const after=await page.evaluate(inspect);records.push({before,after});console.log(tag,JSON.stringify({before,after}));
  if(out)await page.screenshot({path:out+'/'+tag+'-after.jpg'});
  assert.equal(after.id,s[0]);assert.equal(after.saveMap,before.map);
  if(s[0]==='boarGlen')continue;
  const button=page.locator('#jrwin .jrfield [data-prep-map="'+after.map+'"]');
  await page.keyboard.press('KeyQ');await page.click('#jrwin .jrlist [data-id="harvest:'+(s[3]+1)+'"]');
  await button.waitFor();await page.waitForTimeout(200);
  const card=page.locator('#jrwin .jrfield');
  assert.equal(await card.locator('button').count(),s[0]==='ag_span'?6:1);
  assert(await card.evaluate(el=>[el,...el.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)));
  if(s[0]==='ag_span'){
   assert((await card.innerText()).includes('2,556 EXP'));assert(after.hud.includes('등불 6곳'));
   if(s[1]===23)assert((await card.innerText()).includes('3,612 EXP'));
  }
  if(out)await page.screenshot({path:out+'/'+tag+'-q.jpg'});
  await button.click();
  await page.locator('#leaf-atlas[open] h3').filter({hasText:after.name}).waitFor();
  if(out)await page.screenshot({path:out+'/'+tag+'-map.jpg'});
  await page.keyboard.press('Escape');await idle();
  const back=await page.evaluate(inspect);for(const k of ['map','xp','count','place','i','level'])assert.equal(back[k],after[k],k);
 }
 if(out)fs.writeFileSync(out+'/ashgate-resume.json',JSON.stringify({errs,records},null,2));
 assert.deepEqual(errs,[]);for(const {before,after} of records)for(const k of ['map','name','id','level','xp','place','saveMap','savePlace','i','count'])assert.equal(after[k],before[k],before.id+' / '+k);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
