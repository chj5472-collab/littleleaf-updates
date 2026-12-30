'use strict';
// One independent encounter after entering via the gate on a staged Lv31 save.
// Normal combat, clock and gathering, no damage protection or character writes after reloading.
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
  await page.waitForFunction(()=>!!LeafLife.workTarget(MAPS[p.map]));
  const target=await read(()=>LeafLife.workTarget(MAPS[p.map]));
  const scan=()=>read(()=>{
   const close=mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<80&&Math.abs(m.x-p.x)<500).map(m=>[Math.round(m.x-p.x),m.hp]);
   const skills=jobSkillIds().filter(id=>JOB_SKILLS[id].type==='active'&&p.jobSkills[id]>0)
    .map(id=>[id,bindings[keyboardControl(id)]]);
   return {x:p.x,y:p.y,hp:p.hp,mp:p.mp,close,skills,job:p.job,defend:immune,face:p.dir,action:!!action};
  });
  const start=await scan();console.log('ENCOUNTER',job,target.itemId,target.x,JSON.stringify(start));
  await walk(target.x-153,20);
  await shot('incoming');
  const keys=start.skills.filter(([id,k])=>k&&!['ironGuard','wisdom','shadowEnchant'].includes(id)).map(v=>v[1]);
  const basic=await read(()=>bindings.basic);
  for(let shotNo=0;shotNo<28;shotNo++){
   const s=await scan();
   const threats=s.close.map(([d,h])=>({x:s.x+d,d,h})).filter(m=>Math.abs(m.x-target.x)<204||Math.abs(m.d)<110).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d));
   if(!threats.length)break;
   const m=threats[0];
   if(s.action){await wait(140);continue}
   if(m.d*s.face<0)await key(m.d>0?'ArrowRight':'ArrowLeft');
   if(shotNo%5===0)console.log('ENCOUNTER_ACTION',job,shotNo,JSON.stringify(s));
   await key(keys[shotNo%Math.max(1,keys.length)]||basic);
   await wait(125);
   if(!await read(()=>!!action)){await key(basic);await wait(170)}
   if(!await read(()=>p.hp>0))throw Error('Defeated at first node');
  }
  await page.waitForFunction(()=>!action);
  await walk(target.x-35,19);await wait(160);await record('fought');await shot('cleared');
  await key();await wait(740);await shot('gathering');
  await page.waitForFunction(id=>p.story.materials?.[id]>=1,target.itemId,{timeout:5100});
  const got=await record('gathered');assert(got.first>0);assert.equal(got.pin,r.key);assert.equal(got.slot,0);
  const kept=await resume('harvest-saved');assert.equal(kept.materials[target.itemId],1);assert.equal(kept.first,got.first);
  assert.deepEqual(errors,[]);
  console.log('ENCOUNTER_PASS',job,target.itemId,got.hp,got.first,got.chip);
 }catch(e){
  await shot('failure').catch(()=>{});
  console.error('ENCOUNTER_FAIL',job,JSON.stringify(await state().catch(()=>null)),errors);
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
