'use strict';
// Stage only pre-report state and interaction positions. Use the real Space,
// cinematic skip, route selector and title screen. One clean context per job.
// Set LEAF_AFTER_WORK=1 to carry three tools through the ending and repair them.
const {prep}=require('./journal-play.cjs'),{chromium}=require('playwright'),serve=require('./serve-game.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const plans={
 warrior:{darkKnight:'greatsword',bladeDancer:'dualBlades',paladin:'swordShield'},
 mage:{druid:'staff',elementalMaster:'distanceStaff',scholar:'broom',yokai:'orb'},
 archer:{shadowArcher:'shortbow',heavyArcher:'longbow',mechanic:'crossbow'},
 fighter:{qigong:'handWrap',wildcard:'leatherFist',breaker:'ironFist'}
};

// Optional pass after credits. Stage positions and temporary damage protection
// only. No tool, reward or save writes after the pre-report setup.
async function workAfterEnding(page,place,key,reload,state,back,out){
 const kinds=['mine','gather','explore'];
 const snapshot=()=>page.evaluate(()=>{
  const g=p.story.life.guild;
  return {left:['mine','gather','explore'].map(k=>LeafLife.condition(k).left),
   tools:g.tools,site:!!g.jobs.explore.sites?.finale_0_1,stones:p.gear.forgeShards||0,
   held:!!LeafGuild.motion(),xp:p.xp};
 });
 const start=await snapshot();
 assert.deepEqual(start.left,[1,1,1]);assert(!start.site);assert(!start.held);
 const travel=async to=>{
  const x=await page.evaluate(to=>MAPS[p.map].localLinks.find(l=>l.to===to)?.x,to);
  assert(Number.isFinite(x));await place(x);await page.waitForTimeout(240);await key('ArrowDown');
  await page.waitForFunction(to=>MAPS[p.map].storyId===to&&!window.leafLoading&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active(),to);
  await page.waitForTimeout(245);
 };
 await travel('finale_0_1');
 await page.evaluate(()=>{immune=90});
 const points=await page.evaluate(()=>{
  const m=MAPS[p.map],nodes=LeafRoads.gatherNodes(m);
  return [nodes.find(n=>n.kind===1).x,nodes.find(n=>n.kind===0).x,LeafGuild.monument(m).x];
 });
 for(const [i,kind] of kinds.entries()){
  await place(points[i]+[50,-50,0][i]);await page.waitForTimeout(155);await key();
  await page.waitForFunction(kind=>LeafGuild.motion()?.kind===kind,kind,{timeout:4200});
  const pose=await page.evaluate(()=>{const m=LeafGuild.motion();return [m.kind,m.tier,m.dir]});
  assert.deepEqual(pose,[kind,i+1,i?1:-1]);
  await page.waitForTimeout(i===2?796:336);
  await page.screenshot({path:path.join(out,back.second+'-'+kind+'.jpg'),quality:86});
  await page.waitForFunction(()=>!LeafGuild.motion());
  const s=await snapshot();assert.deepEqual(s.left,kinds.map((_,j)=>Number(j>i)));
 }
 const used=await snapshot();
 assert(used.site);assert.equal(used.stones,start.stones+1);
 await travel('finale_0_0');await reload();
 assert.deepEqual(await snapshot(),used,'last uses survive credits and reload');
 assert.deepEqual(await state(),{...back,coins:back.coins+100});
 await place(400);await page.waitForTimeout(200);await key();
 const forge=page.locator('dialog.lfw[open]'),list=forge.locator('.lfw-list');
 await page.locator('dialog.ll-shop[open] .ll-shop-head').getByRole('button',{name:'보급품',exact:true}).click();
 for(const kind of kinds){
  await list.locator('button[data-repair="'+kind+'"]').click();
  await list.getByRole('button',{name:'수리 확정',exact:true}).click();
 }
 await forge.getByRole('button',{name:'닫기',exact:true}).click();await forge.waitFor({state:'hidden'});
 await reload();
 const repaired=await snapshot();assert.deepEqual(repaired,{...used,left:[30,60,100]});
 const final=await state();assert.deepEqual(final,{...back,coins:back.coins+100-120-300});
 return {start,used,repaired,final};
}
async function run(browser,url,out,job,second,weapon){
 const testWork=process.env.LEAF_AFTER_WORK==='1';
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 let phase='entry';
 page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('일손 모션'))errors.push(m.text())});
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
 page.setDefaultTimeout(30000);
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 const key=(code='Space')=>page.keyboard.press(code,{delay:35});
 const state=()=>page.evaluate(()=>{
  const f=p.story.journal.finale,b=f.books[5];
  return {job:p.job,second:p.secondJob,weapon:p.equipment?.weapon,level:p.level,coins:p.coins,
   ended:f.ended,step:b.step,boss:b.boss,atCap:b.reportAtCap,map:MAPS[p.map].storyId,response:b.response,slot:activeCharacterSlot};
 });
 const place=x=>page.evaluate(x=>{
  TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();
 },x);
 async function ending(){
  await key();await page.waitForSelector('#lastleaf-credits',{state:'attached'});
  await page.waitForTimeout(120);await key('Escape');
  await page.waitForSelector('#lastleaf-credits',{state:'detached'});await ready();
 }
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills:[],c:5,level:60,field:0});await ready();
  await page.evaluate(testWork=>{
   if(testWork)p.story.life={...p.story.life,guild:{introduced:true,tools:{mine:1,gather:2,explore:3},
    wear:{mine:29,gather:59,explore:99},jobs:{mine:{paid:true},gather:{paid:true},explore:{paid:true}}}};
   Object.assign(p.story.journal.finale.books[5],{step:5,boss:1,last:190});
   if(!save())throw Error('Cannot save pre-report state');
  },testWork);
  await place(650);phase='report';await ending();
  const first=await state();
  assert.deepEqual(first,{job,second,weapon,level:60,coins:2300,ended:true,step:6,boss:1,atCap:true,map:'finale_5_0',response:1,slot:0});
  phase='replay';await place(265);await ending();assert.deepEqual(await state(),first);
  phase='reload';await reload();assert.deepEqual(await state(),first);
  phase='routes';await place(650);await key();
  const box=page.locator('#leaf-expedition-routes[open]');await box.waitFor({state:'visible'});
  for(const label of ['거점 이동','심층 입구 이동','놓친 기억']){
   assert.equal(await box.locator('button[aria-label$="'+label+'"]').count(),6,label);
  }
  await box.locator('button[aria-label$="거점 이동"]').first().click();
  await page.waitForFunction(()=>!window.leafLoading&&MAPS[p.map].storyId==='finale_0_0');
  phase='town-reload';await reload();
  const back=await state();assert.deepEqual(back,{...first,map:'finale_0_0'});assert.deepEqual(errors,[]);
  phase='fieldwork';
  const work=testWork?await workAfterEnding(page,place,key,reload,state,back,out):undefined;
  assert.deepEqual(errors,[]);
  console.log('PASS',second,weapon,first.coins,back.map,work?.final.coins);return {first,back,work};
 }catch(e){
  console.error('FAIL',second,phase,await state().catch(()=>null),errors);
  await page.screenshot({path:path.join(out,second+'-'+phase+'.jpg')}).catch(()=>{});
  throw e;
 }finally{await page.close()}
}
async function main(){
 const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-ending-'));
 fs.mkdirSync(out,{recursive:true});console.log('Output',out);
 const server=await serve(),results=[];
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
  for(const [job,list] of Object.entries(plans))for(const [second,weapon] of Object.entries(list)){
   if(!process.env.LEAF_SECOND||process.env.LEAF_SECOND===second)results.push(await run(browser,server.url,out,job,second,weapon));
  }
  assert.equal(results.length,process.env.LEAF_SECOND?1:13,'Unknown or missing career');
 }finally{
  await browser?.close();server.close();
  fs.writeFileSync(path.join(out,'ending-jobs.json'),JSON.stringify(results,null,2));
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
