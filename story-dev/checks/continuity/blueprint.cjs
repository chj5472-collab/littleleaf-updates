'use strict';
// Stage one Lv31 character. Use controls for portals, gathering, crafting and equipping.
// Isolate this test from incoming damage during the three timed work animations.
// No teleporting, material grants, time advancement or direct quest writes after staging.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {prep,plans}=require('./journal-play.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const field='finale_0_1',camp='finale_0_0';
function inspect(){
 const life=p.story.life,book=p.story.journal.finale.books[0],pin=life?.blueprint;
 return {map:MAPS[p.map].storyId,level:p.level,job:p.job,second:p.secondJob,x:Math.round(p.x),y:p.y,hp:p.hp,
  step:book.step,first:book.first,completed:life?.made,slot:activeCharacterSlot,pin:pin?.key,materials:p.story.materials,
  chip:document.querySelector('.jrblueprint')?.textContent,uid:p.gear?.firstEquipped?.weapon,
  bag:p.gear?.inventory?.map(r=>[r.itemId,r.uid]),coins:p.coins};
}
async function check(browser,url,job,out){
 const [second,weapon,skills]=plans[job],errors=[],history=[];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(13000);
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 const read=(f,a)=>page.evaluate(f,a),wait=n=>page.waitForTimeout(n),state=()=>read(inspect);
 const key=(k='Space')=>page.keyboard.press(k,{delay:53}),file=name=>path.join(out,job+'-'+name);
 const ready=async id=>{
  await page.waitForFunction(id=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&
   !StoryDialogue.active()&&!StoryEvents.active()&&(!id||MAPS[p.map].storyId===id),id);
  await wait(260);
 };
 const shot=async tag=>{
  await page.mouse.move(16,125);await wait(210);
  await page.screenshot({path:file(tag+'.jpg'),quality:81,timeout:5800});
 };
 const record=async tag=>{
  const s=await state();history.push({tag,...s});
  console.log('PATTERN',job,tag,s.map,s.x,s.hp,s.chip||'-');return s;
 };
 const resume=async tag=>{
  await page.reload({waitUntil:'domcontentloaded'});
  for(const selector of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(selector);
  await ready();await page.locator('#titleScreen').waitFor({state:'hidden'});
  const s=await record(tag);assert.equal(s.job,job);assert.equal(s.second,second);assert.equal(s.slot,0);return s;
 };
 const walk=async (x,tolerance=26)=>{
  assert(Number.isFinite(x),'bad walk target');
  for(let j=0;j<4;j++){
   const delta=await read(x=>x-p.x,x);
   if(Math.abs(delta)<=tolerance)return;
   const sign=Math.sign(delta),k=sign>0?'ArrowRight':'ArrowLeft';
   await page.keyboard.down(k);
   try{await page.waitForFunction(({x,sign,t})=>(x-p.x)*sign<=t,{x,sign,t:tolerance-4},{timeout:22000})}
   finally{await page.keyboard.up(k)}
   await wait(180);
  }
  assert(Math.abs((await state()).x-x)<tolerance+8,'missed '+x);
 };
 const chip=page.locator('#jrhud .jrblueprint'),pinned=page.locator('#inventoryDetails .life-pinned');
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,c:0,level:31,field:0});await ready(camp);
  await read(()=>{Object.assign(p.story.journal.finale.books[0],{step:1,first:0,last:0,clues:[]});
   p.story.consumables.counts.return_nearest=1;
   if(!save())throw Error('Cannot stage slot')});
  const initial=await resume('start');assert.equal(initial.map,camp);
  const r=await read(()=>{const row=LeafLife.recipes(p,4).find(v=>v.gear?.slot==='weapon'&&v.gear.kit===LeafFirstJob.kitFor(p));
   return {key:row.key,name:row.gear.name,id:row.gear.id,cost:row.cost,job:JOBS[p.job].advancements[p.secondJob].name}});
  assert.deepEqual(r.cost.map(t=>t[1]),[1,1,1]);
  await key('KeyP');await page.click('#inventoryDetails [data-mode="craft"]');
  const track=page.locator('#inventoryDetails [data-track="'+r.key+'"]');
  await track.click();await pinned.waitFor();assert.equal(await track.getAttribute('aria-pressed'),'true');
  await key('Escape');await ready(camp);await chip.waitFor();
  const active=await resume('pinned');assert.equal(active.pin,r.key);
  await chip.waitFor();assert((await chip.innerText()).includes('0/3'));
  await walk(await read(to=>MAPS[p.map].localLinks.find(g=>g.to===to)?.x,field),16);
  await key('ArrowDown');await ready(field);await record('portal');
  await shot('approach');
  await read(()=>{immune=180});
  let seen=new Set();
  for(let i=0;i<3;i++){
   await page.waitForFunction(()=>!!LeafLife.workTarget(MAPS[p.map]));
   const n=await read(()=>LeafLife.workTarget(MAPS[p.map]));
   assert(!seen.has(n.itemId));seen.add(n.itemId);assert(r.cost.some(([id])=>id===n.itemId));
   await walk(n.x,35);await wait(520);
   if(!i)await shot('field');
   await key();await page.waitForFunction(id=>p.story.materials?.[id]>=1,n.itemId,{timeout:6200});
   await page.waitForFunction(k=>document.querySelector('.jrblueprint b')?.innerText===k+'/3',i+1);
   await record('node-'+n.kind);
  }
  await page.locator('.jrblueprint[data-ready="true"]').waitFor();await shot('ready');await chip.click();
  await pinned.waitFor();assert((await pinned.innerText()).includes(r.name));await shot('craft');
  await pinned.getByRole('button',{name:'제작',exact:true}).click();
  await page.waitForFunction(k=>p.story.life?.made?.[k]===1,r.key);
  await key('Escape');await ready(field);await chip.waitFor({state:'hidden'});
  const crafted=await record('crafted'),item=crafted.bag.find(t=>t[0]===r.id);
  assert(item);assert(!crafted.pin);assert.equal(crafted.coins,initial.coins);
  for(const [id] of r.cost)assert.equal(crafted.materials[id]||0,0);
  // The travel race is independent of crafting. Stage one physical pickup on
  // the field without giving a kill, a journal entry or a bag item. Use the
  // real pickup binding and spend the character's actual nearest-town scroll.
  if(job==='fighter'){
   const drop=await read(()=>{
    const map=MAPS[p.map],m={...mobs.find(v=>v.finale&&!v.boss),alive:false,paid:true,base:GROUND,x:p.x};
    const first=LeafFirstJob.roll(p,activeCharacterSlot,map,m,()=>0);
    if(first.length!==1)throw Error('No eligible field gear');
    Story.scatter(m,{first,coins:7,miscChance:0});
    return {key:bindings.pickup,id:first[0].itemId,before:LeafConsumables.snapshot().counts.return_nearest};
   });
   assert.equal(drop.before,1);assert(drop.key);console.log('DROP_KEY',drop.key);
   await page.keyboard.down(drop.key);
   let used;
   try{used=await read(()=>LeafConsumables.use('return_nearest',activeCharacterSlot))}
   finally{await page.keyboard.up(drop.key)}
   assert(used.ok,JSON.stringify(used));await ready(camp);
   const arrival=await record('returned');
   assert.equal(arrival.bag.length,crafted.bag.length+1);
   assert(arrival.bag.some(([id,uid])=>id===drop.id&&!crafted.bag.some(x=>x[1]===uid)));
   assert.equal(arrival.coins,crafted.coins+7);
   const restored=await resume('drop-saved');
   assert.deepEqual(restored.bag,arrival.bag);assert.equal(restored.coins,arrival.coins);
   assert.equal((await read(()=>LeafConsumables.snapshot().counts.return_nearest))||0,0);
   console.log('DROP_PASS',job,drop.id,arrival.coins);
  }
  const paid=await resume('retained');assert.equal(paid.completed[r.key],1);assert(!paid.pin);
  assert.equal(paid.bag.find(t=>t[0]===r.id)[1],item[1]);
  assert.deepEqual(await read(key=>LeafLife.recipes(p,4).find(v=>v.key===key).cost.map(t=>t[1]),r.key),[2,2,1]);
  await key('KeyI');await wait(320);
  const cell=page.locator('#inventoryDetails .ll-cell[aria-label^="'+r.name+' ·"]');
  if(!await cell.count())await page.getByRole('button',{name:'장비',exact:true}).filter({visible:true}).last().click();
  await cell.dblclick();await page.waitForFunction(uid=>p.gear.firstEquipped?.weapon===uid,item[1]);
  assert.equal(await read(uid=>LeafFirstJob.detail(p,p.gear.inventory.find(row=>row.uid===uid)).facts[0][1],item[1]),r.job);
  await record('equipped');await key('Escape');await ready();
  const saved=await resume('worn');assert.equal(saved.uid,item[1]);
  assert.equal(saved.first,initial.first);assert.equal(saved.step,initial.step);assert.deepEqual(errors,[]);
  console.log('BLUEPRINT_PASS',job,r.job,r.name,seen.size,history.length);
 }catch(e){
  await shot('failure').catch(()=>{});
  console.error('BLUEPRINT_FAIL',job,JSON.stringify(await state().catch(()=>null)),errors);
  console.error(await read(()=>[menuOpen,inventoryTab,document.querySelector('#toast')?.textContent,document.querySelector('#inventoryDetails')?.innerText?.slice(0,320),document.querySelector('#jrhud')?.innerText]).catch(()=>null));
  throw e;
 }finally{
  fs.writeFileSync(file('log.json'),JSON.stringify({history,errors},null,2));await page.close();
 }
}
async function main(){
 const out=process.env.OUTPUT||process.env.PATROL_OUT||fs.mkdtempSync(path.join(os.tmpdir(),'leaf-exp-tools-'));
 fs.mkdirSync(out,{recursive:true});console.log('Output',out);
 const game=await serve();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
  for(const job of process.argv.length>2?process.argv.slice(2):Object.keys(plans))await check(browser,game.url,job,out);
 }finally{await browser?.close();game.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
