'use strict';
// GAME=/path/to/assembled/dist CHROME=/path/to/chromium node checks/continuity/tool-play.cjs [warrior mage archer fighter]
// Each role has a new temporary browser context. Stage the completed starter
// commissions once, then rely on the NPC's Space interaction and normal UI.
const {chromium}=require('playwright');
const {prep,skills}=require('./village-offers.cjs');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const file=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const out=fs.mkdtempSync(path.join(os.tmpdir(),'leaf-tool-counters-'));
const routes={
 warrior:['caldeonCity',1280,720],mage:['stillwater_market',960,540],
 archer:['pinewatch_market',1280,720],fighter:['emberstep_market',960,540]
};
const kinds=['mine','gather','explore'];
function state(){
 const life=window.LeafLife;
 return {job:p.job,level:p.level,area:MAPS[p.map]?.storyId,x:p.x,y:p.y,slot:activeCharacterSlot,
  coins:p.coins,xp:p.xp,bag:p.gear?.inventory?.map(r=>r.uid),
  tools:Object.fromEntries(['mine','gather','explore'].map(k=>[k,life?.tool?.(k)])),
  condition:Object.fromEntries(['mine','gather','explore'].map(k=>[k,life?.condition?.(k)])),
  paid:Object.keys(p.story?.life?.guild?.jobs||{}).filter(k=>p.story.life.guild.jobs[k].paid).sort(),
  near:['mine','gather','explore'].filter(k=>life?.atTool?.(k)),
  visible:[...document.querySelectorAll('dialog[open]')].map(d=>d.getAttribute('aria-label')||d.className),
  talk:bindings.talk,paused:Story.paused,npc:StoryDialogue.active(),loaded:!window.leafLoading,menu:menuOpen};
}
async function visit(browser,job){
 const [area,width,height]=routes[job],positions=job==='warrior'?[6940,7310,7710]:[780,1290,1800];
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[],trades=[];
 page.setDefaultTimeout(8100);
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 page.on('requestfailed',r=>{if(/\.(webp|png|jpe?g)(\?|$)/i.test(r.url())&&r.failure()?.errorText!=='net::ERR_ABORTED')
  errors.push(r.url()+' '+r.failure()?.errorText)});
 const read=()=>page.evaluate(state);
 const tap=key=>page.keyboard.press(key,{delay:40});
 const root=page.locator('dialog.ll-shop[open]'),confirm=root.locator('.lm-quantity[open]');
 const button=tier=>root.locator('.lm-tool[data-tier="'+tier+'"]');
 const ready=async id=>page.waitForFunction(id=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
  !StoryEvents.active()&&!StoryDialogue.active()&&(!id||MAPS[p.map].storyId===id),id);
 const rejoin=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
  await page.locator('#titleStart').waitFor({state:'hidden'});
 };
 const capture=async name=>{
  await page.mouse.move(8,8);
  await page.screenshot({path:path.join(out,job+'-'+name+'.jpg'),quality:89,timeout:4500});
 };
 async function checkIcons(){
  const missing=await root.locator('.lm-tool-icon').evaluateAll(async icons=>{
   await Promise.allSettled(icons.map(el=>el.decode()));
   return icons.filter(el=>!el.complete||!el.naturalWidth).map(el=>el.src);
  });
  assert.deepEqual(missing,[],'Missing art '+missing);
 }
 const checkMoney=async balance=>{
  assert.equal(Number((await root.locator('.lm-wallet').innerText()).replace(/\D/g,'')),balance);
  assert.equal((await read()).coins,balance);
 };
 async function mend(kind){
  const before=await read(),tier=before.tools[kind],{left,max,cost}=before.condition[kind];
  assert(max>0&&left>=0&&left<max,JSON.stringify(before.condition[kind]));
  assert.equal(cost,tier===1?0:(max-left)*tier);
  const button=root.locator('.lm-repair'),status=root.locator('.lm-tool-condition');
  assert.equal(await status.innerText(),'내구도 '+left+' / '+max);
  assert.equal(await button.innerText(),'수리 · '+(cost?cost.toLocaleString('ko-KR')+' 코인':'무료'));
  await button.click();await confirm.waitFor();
  if(kind==='mine'&&tier===1){
   await confirm.getByText('취소',{exact:true}).click();await confirm.waitFor({state:'detached'});
   await checkMoney(before.coins);assert.deepEqual((await read()).condition,before.condition);
   await button.click();await confirm.waitFor();
  }
  assert.equal(await confirm.locator('.lm-confirm').innerText(),'수리하기');
  assert((await confirm.innerText()).includes('내구도 '+left+' / '+max+' → '+max+' / '+max));
  if(kind==='mine'||tier===3)await capture(kind+'-repair-'+tier);
  await confirm.locator('.lm-confirm').click();await confirm.waitFor({state:'detached'});
  assert(await button.isDisabled());assert.equal(await status.innerText(),'내구도 '+max+' / '+max);
  const after=await read();assert.equal(after.condition[kind].cost,0);assert.equal(after.condition[kind].left,max);
  for(const k of ['bag','job','xp','paid','slot','tools'])assert.deepEqual(after[k],before[k],k);
  for(const k of kinds)if(k!==kind)assert.deepEqual(after.condition[k],before.condition[k]);
  await checkMoney(before.coins-cost);
  trades.push({kind,tier,left,max,repair:true,price:cost,coins:after.coins});
 }
 async function wearAndMend(kind,count){
  await page.mouse.move(8,8);await tap('Escape');await root.waitFor({state:'hidden'});await ready(area);
  await page.evaluate(([k,n])=>{(p.story.life.guild.wear??={})[k]=Math.min(LeafLife.condition(k).max,n)},[kind,count]);
  await tap('Space');await root.waitFor();await mend(kind);
 }
 async function upgrade(kind,tier,catalog,cancel){
  const {price,name}=catalog.find(row=>row.tier===tier),before=await read(),card=button(tier);
  assert(price>0&&price<=before.coins,'unaffordable '+kind+' '+price+' / '+before.coins);
  assert.equal(await card.getAttribute('aria-disabled'),'false');
  assert.equal(Number((await card.locator('.lm-price').innerText()).replace(/\D/g,'')),price);
  assert((await card.innerText()).includes(name));
  async function prompt(){
   await card.click();await confirm.waitFor();await checkIcons();
   const text=await confirm.innerText();
   assert(text.includes(name)&&text.includes(before.tools[kind]+'단계 → '+tier+'단계'),text);
   assert(text.includes((before.coins-price).toLocaleString('ko-KR')+' 코인'),text);
  }
  await prompt();
  if(cancel){
   if(kind==='mine')await capture(kind+'-prompt');
   await confirm.getByText('취소',{exact:true}).click();await confirm.waitFor({state:'detached'});
   await checkMoney(before.coins);assert.deepEqual((await read()).tools,before.tools);
   await prompt();
  }
  await confirm.locator('.lm-confirm').click();await confirm.waitFor({state:'detached'});
  await root.locator('.lm-tool[data-tier="'+tier+'"][data-worn=true]').waitFor();
  const after=await read();assert.deepEqual(after.tools,{...before.tools,[kind]:tier});
  for(const k of ['bag','job','xp','paid','slot'])assert.deepEqual(after[k],before[k],k);
  await checkMoney(before.coins-price);
  assert((await root.locator('.lm-tool-slot').innerText()).includes(name));
  assert((await root.locator('.lm-notice').innerText()).includes('장착 완료'));
  trades.push({kind,tier,name,price,coins:after.coins});
 }
 try{
  await page.goto(file,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});
  await ready();
  await page.evaluate(area=>{
   if(!window.LeafToolShop||!window.LeafLife?.atTool||!LeafLife.condition||!LeafLife.repair)throw Error('Missing tool shop modules');
   p.story.life={...p.story.life,guild:{introduced:true,tools:{mine:1,gather:1,explore:1},
    jobs:{mine:{paid:true},gather:{paid:true},explore:{paid:true}},wear:{mine:10,gather:9,explore:10}}};
   p.level=30;p.coins=50000;
   if(!Number.isInteger(Story.ids[area]))throw Error('Missing map '+area);
   loadMap(Story.ids[area]);
  },area);
  await ready(area);
  await page.evaluate(()=>{if(!save())throw Error('Could not save staged character')});
  await rejoin();await ready(area);
  const initial=await read();
  assert.equal(initial.job,job);assert.equal(initial.talk,'Space');
  assert.deepEqual(initial.tools,{mine:1,gather:1,explore:1});
  assert.deepEqual(initial.paid,['explore','gather','mine']);
  for(const [i,kind] of kinds.entries()){
   await page.evaluate(x=>{Object.assign(p,{x:x-34,y:GROUND,vx:0,vy:0,dir:1});hud()},positions[i]);
   await page.waitForFunction(k=>LeafLife.atTool(k),kind);
   await page.waitForTimeout(245);
   assert.deepEqual((await read()).near,[kind]);
   await capture(kind+'-npc');await tap('Space');await root.waitFor();
   const catalog=await page.evaluate(k=>LeafLife.tools(k),kind);
   assert.equal(await root.locator('.lm-buy').count(),2);
   for(const row of catalog.filter(t=>t.tier>1&&t.max!=null&&t.perWear!=null)){
    const terms=await button(row.tier).locator('.lm-tool-terms').innerText();
    assert(terms.includes(String(row.max))&&terms.includes(row.perWear+'코인'),terms);
   }
   assert.deepEqual(await root.locator('.lm-tab').allInnerTexts(),['구매','판매','재구매']);
   assert.equal(await root.locator('.lm-grid').count(),1);
   assert.equal(await root.locator('.lsu-toggle,.lf-toggle').count(),0);
   assert((await root.locator('.lm-tool-slot').innerText()).includes(catalog.find(t=>t.tier===1).name));
   await checkIcons();await capture(kind+'-shop');
   await mend(kind);
   // Visit every counter. Test the intermediate rank and direct 1→3.
   await upgrade(kind,2,catalog,true);
   await wearAndMend(kind,10);await wearAndMend(kind,60);
   await upgrade(kind,3,catalog,i!==0);
   await wearAndMend(kind,10);await wearAndMend(kind,100);
   await capture(kind+'-equipped');
   const equipped=await read();
   for(const tier of [3,2]){
    const card=button(tier);assert.equal(await card.getAttribute('aria-disabled'),'true');
    // Physical click also checks that an unavailable card never opens a bill.
    await card.scrollIntoViewIfNeeded();const r=await card.boundingBox();
    await page.mouse.click(r.x+r.width/2,r.y+r.height/2);
    assert.equal(await confirm.count(),0);await checkMoney(equipped.coins);
    assert.deepEqual((await read()).tools,equipped.tools);
   }
   await page.mouse.move(8,8);await tap('Escape');await root.waitFor({state:'hidden'});await ready(area);
   console.log('COUNTER',job,kind,equipped.coins);
  }
  // No extra save() here. The final instructor's payment must survive reload.
  const before=await read();
  assert.equal(before.coins,50000-trades.reduce((n,t)=>n+t.price,0));
  await rejoin();
  const restored=await read();
  for(const k of ['job','level','coins','slot','tools','condition','xp','bag','paid'])assert.deepEqual(restored[k],before[k],k);
  assert.deepEqual(restored.tools,{mine:3,gather:3,explore:3});
  await capture('restored');assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,job+'.json'),JSON.stringify({job,width,height,initial,trades,restored,errors},null,2));
  assert.equal(restored.coins,38990);
  console.log('RESTORED',job,restored.area,restored.coins,JSON.stringify(trades.filter(t=>t.repair).map(t=>t.price)));
 }catch(error){
  await capture('blocked').catch(()=>{});
  console.error('BLOCK',job,JSON.stringify({state:await read().catch(String),trades,errors}));
  throw error;
 }finally{await page.close()}
}
(async()=>{
 const jobs=process.argv.slice(2);if(!jobs.length)jobs.push(...Object.keys(routes));
 assert(jobs.every(job=>Object.hasOwn(routes,job)));
 console.log('CAPTURES',out);
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  for(const job of jobs){
   try{await visit(browser,job)}catch(e){process.exitCode=1;console.error(e)}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
