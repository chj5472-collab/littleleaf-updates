'use strict';
// GAME=/assembled/dist CHROME=/path/to/chromium node checks/continuity/expedition-tools.cjs [warrior mage archer fighter]
// A disposable second-job slot and walks are staged. From the title screen onward,
// use real portals, the smith, supplies, conversations, tools and purchase dialogs.
// No guild state, wear, quest, reward or save writes after staging.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {prep,plans}=require('./journal-play.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const kinds=['mine','gather','explore'],names=['광부','채집가','탐험가'],camp='finale_0_0';
function inspect(){
 const g=p.story.life?.guild||{},rows=LeafGuild.log();
 const {chapter,books}=p.story.journal.finale,{step,boss,first,last,clues}=books[0];
 return {map:MAPS[p.map].storyId,job:p.job,second:p.secondJob,slot:activeCharacterSlot,coins:p.coins,
  level:p.level,xp:p.xp,shards:p.gear?.forgeShards||0,bag:p.gear?.inventory?.map(r=>r.uid),
  arc:{chapter,step,boss,first,last,clues},introduced:!!g.introduced,tools:g.tools||{},wear:g.wear||{},jobs:g.jobs||{},
  condition:Object.fromEntries(['mine','gather','explore'].map(k=>[k,LeafLife.condition(k)])),
  quests:rows.map(q=>q.status),destinations:rows.map(q=>MAPS[q.map]?.storyId),targets:rows.map(q=>q.targetNpcId)};
}
async function check(browser,url,job,out){
 assert(Object.hasOwn(plans,job),'Unknown job '+job);
 const [second,weapon,skills]=plans[job],errors=[],history=[];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('일손 모션'))errors.push(m.text())});
 const read=(f,a)=>page.evaluate(f,a),state=()=>read(inspect),wait=n=>page.waitForTimeout(n);
 const key=(k='Space')=>page.keyboard.press(k,{delay:42}),file=name=>path.join(out,job+'-'+name);
 const ready=async(id)=>{
  await page.waitForFunction(id=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
   !StoryDialogue.active()&&!StoryEvents.active()&&(!id||MAPS[p.map].storyId===id),id);
  await wait(190);
 };
 const visible=async()=>{
  await page.locator('#titleScreen').waitFor({state:'hidden'});
  await page.locator('#world').waitFor({state:'visible'});
  assert.equal(await read(()=>document.querySelector('#game').inert),false);
 };
 const shot=async tag=>{
  await visible();await page.mouse.move(8,8);
  await page.screenshot({path:file(tag+'.jpg'),quality:86,timeout:5500});
 };
 const record=async tag=>{
  const s=await state();history.push({tag,...s});
  console.log('EXPEDITION',job,tag,s.map,s.coins,s.quests.join('/'));return s;
 };
 const resume=async tag=>{
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await ready(camp);await visible();assert.equal(await read(()=>bindings.talk),'Space');
  const s=await record(tag);assert.equal(s.slot,0);assert.equal(s.job,job);assert.equal(s.second,second);return s;
 };
 const place=async x=>{
  assert(Number.isFinite(x));
  await read(x=>{Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:1});immune=90;cam=cameraForPlayer();hud()},x);await wait(235);
 };
 const travel=async to=>{
  await place(await read(to=>MAPS[p.map].localLinks.find(g=>g.to===to)?.x,to));
  await key('ArrowDown');await ready(to);await visible();
 };
 const forge=page.locator('dialog.lfw[open]'),list=forge.locator('.lfw-list');
 const shop=page.locator('dialog.ll-shop[open]'),confirm=shop.locator('.lm-quantity[open]');
 const instructor=k=>list.locator('[data-instructor="'+k+'"]');
 const supplies=async()=>{
  await place(await read(()=>MAPS[p.map].npcs.find(n=>n.npcId==='otto')?.x));
  await key();await page.locator('dialog.ll-shop[open] .ll-shop-head').getByRole('button',{name:'보급품',exact:true}).click();
  await instructor('mine').waitFor();
  for(const [i,k] of kinds.entries())assert((await instructor(k).innerText()).includes(names[i]),k+' missing');
 };
 const visit=async(kind,tag)=>{
  await supplies();
  if(kind==='mine')await shot(tag+'-supplies');
  await instructor(kind).click();await forge.waitFor({state:'hidden'});
 };
 const conversation=async(kind,tag,learn=false)=>{
  await visit(kind,tag);await page.waitForFunction(()=>StoryDialogue.active());
  await wait(200);await shot(tag);
  for(let i=0;i<24;i++){
   const choice=page.locator('.ls-crossroads');
   if(await choice.isVisible()){
    assert(learn);await wait(440);assert((await choice.innerText()).includes('배울게요'));
    await shot(tag+'-choice');await key();await ready(camp);return;
   }
   const [talk,busy]=await read(()=>[StoryDialogue.active(),StoryEvents.active()]);
   if(!talk&&!busy&&!learn){await ready(camp);return}
   if(talk)await key();
   await wait(155);
  }
  throw Error('Conversation did not finish '+tag);
 };
 async function work(stage,indices){
  const nodes=await read(()=>{const m=MAPS[p.map];return [...LeafRoads.gatherNodes(m),LeafGuild.monument(m)]});
  assert(nodes[4],'Missing field stele '+stage);
  for(const i of indices){
   const n=i===4?nodes[4]:nodes.find(v=>v.kind===i),kind=i===4?'explore':i===1||i===2?'mine':'gather';
   const before=await state();await place(n.x+[-42,0,53,0,stage===1?0:-59][i]);await key();
   await page.waitForFunction(k=>LeafGuild.motion()?.kind===k,kind);
   await wait(i===4?903:410);await shot('field-'+stage+'-'+i);
   await page.waitForFunction(()=>!LeafGuild.motion());await wait(170);
   const after=await record('field-'+stage+'-'+i);
   assert.equal(after.condition[kind].left,before.condition[kind].left-1);
   if(i===4){
    assert(after.jobs.explore.sites[after.map]);assert.equal(after.coins,before.coins+30);
    if(stage===1)assert.equal(after.destinations.at(-1),'finale_0_2','Second stele location');
   }
  }
 }
 async function buy(kind){
  const before=await state(),row=await read(k=>LeafLife.tools(k).find(t=>t.tier===3),kind);
  await visit(kind,'master-'+kind);await shop.waitFor();
  const card=shop.locator('.lm-tool[data-tier="3"]');await card.waitFor();
  assert.equal(row.price,kind==='explore'?480:2400);assert(row.name.includes('명인'));assert((await card.innerText()).includes(row.name));
  assert.equal(await card.getAttribute('aria-disabled'),'false');
  assert.equal(Number((await card.locator('.lm-price').innerText()).replace(/\D/g,'')),row.price);
  await card.click();await confirm.waitFor();assert((await confirm.innerText()).includes(row.name));
  if(kind==='mine'){
   await shot('master-prompt');await confirm.getByText('취소',{exact:true}).click();await confirm.waitFor({state:'hidden'});
   assert.deepEqual(await state(),before,'Cancel must not spend coins or change tools');
   await card.click();await confirm.waitFor();
  }
  await confirm.locator('.lm-confirm').click();await confirm.waitFor({state:'hidden'});
  await shop.locator('.lm-tool[data-tier="3"][data-worn="true"]').waitFor();await shot('bought-'+kind);
  await shop.locator('.ll-shop-head button').last().click();await shop.waitFor({state:'hidden'});await ready(camp);
  const after=await record('bought-'+kind);assert.equal(after.coins,before.coins-row.price);
  assert.deepEqual(after.tools,{...before.tools,[kind]:3});assert.deepEqual(after.jobs,before.jobs);
  assert.equal(after.wear[kind],0);assert.equal(after.condition[kind].left,100);
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,c:0,level:35,field:0});await ready(camp);
  await read(()=>{p.coins=12000;if(!save())throw Error('Cannot stage expedition slot')});
  const initial=await resume('start');
  assert.equal(initial.coins,12000);assert.deepEqual(initial.quests,['active']);assert.equal(initial.introduced,false);
  assert.deepEqual(initial.destinations,[camp]);assert.deepEqual(initial.targets,['otto']);
  await conversation('mine','letter');
  const invited=await record('invited');assert(invited.introduced);
  assert.deepEqual(invited.quests,['completed','available','available','available']);
  for(const k of kinds){
   await conversation(k,'learn-'+k,true);const s=await record('learn-'+k);
   assert.equal(s.tools[k],1);assert.equal(s.condition[k].left,30);assert.equal(s.jobs[k].from,camp);
  }
  const first=await state();assert.equal(first.coins,initial.coins);assert.deepEqual(first.quests,['completed','active','active','active']);
  assert.deepEqual(await resume('reload-learned'),first);
  await travel('finale_0_1');await work(1,[1,2,0,3,4]);
  await travel('finale_0_2');await work(2,[4]);
  const done=await record('ready');
  assert.deepEqual(done.wear,{mine:2,gather:2,explore:2});assert.equal(done.shards,first.shards+2);
  assert.equal(done.coins,first.coins+60);assert.deepEqual(done.quests,['completed','ready','ready','ready']);
  assert.deepEqual(done.destinations.slice(1),[camp,camp,camp]);assert.deepEqual(done.targets.slice(1),['otto','otto','otto']);
  await travel('finale_0_1');await travel(camp);
  for(const k of kinds){
   const before=await state();await conversation(k,'report-'+k);
   const after=await record('reported-'+k);assert(after.jobs[k].paid);assert.equal(after.coins,before.coins+200);
  }
  assert.deepEqual((await state()).quests,['completed','completed','completed','completed']);
  for(const k of kinds)await buy(k);
  const paid=await state();assert.equal(paid.coins,7380);assert.deepEqual(paid.tools,{mine:3,gather:3,explore:3});
  for(const k of ['job','second','level','slot','bag','xp','arc'])assert.deepEqual(paid[k],initial[k],k);
  assert.deepEqual(await resume('restored'),paid,'Workshop transactions survive without manual save');
  await supplies();await shot('restored-supplies');await forge.getByRole('button',{name:'닫기',exact:true}).click();
  await ready(camp);assert.deepEqual(await state(),paid);assert.deepEqual(errors,[]);
  console.log('EXPEDITION PASS',job,out);
 }catch(e){
  await page.screenshot({path:file('failure.jpg'),quality:86,timeout:3500}).catch(()=>{});
  console.error(job,await read(()=>({x:p.x,area:MAPS[p.map]?.storyId,loading:window.leafLoading,paused:Story.paused,
   line:document.querySelector('#ld-line')?.textContent,toast:document.querySelector('#toast')?.textContent,
   modal:document.querySelector('dialog[open]')?.className})).catch(()=>null),errors);
  throw e;
 }finally{
  fs.writeFileSync(file('log.json'),JSON.stringify({history,errors},null,2));await page.close();
 }
}
async function main(){
 const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-exp-tools-'));
 fs.mkdirSync(out,{recursive:true});console.log('Output',out);
 const game=await serve();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
  for(const job of process.argv.length>2?process.argv.slice(2):['warrior'])await check(browser,game.url,job,out);
 }finally{await browser?.close();game.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
