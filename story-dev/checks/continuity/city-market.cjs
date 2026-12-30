'use strict';
// Three temporary character slots, each in a separate incognito context.
// PREVIOUS_GAME=/previous/patched/dist tests actual slot migration and Lv.15 gear.
// BEFORE=1 takes comparable panoramas on a build without the new counters.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const oldUrl=process.env.PREVIOUS_GAME&&pathToFileURL(path.resolve(process.env.PREVIOUS_GAME,'index.html')).href;
const output=path.resolve(process.env.PATROL_OUT||'city-market-qa');
const before=process.env.BEFORE==='1',phase=oldUrl?'upgrade':before?'before':'after';
const jobs=[['mage','stillwater','staff'],['archer','pinewatch','shortbow'],['fighter','emberstep','handWrap']];
fs.mkdirSync(output,{recursive:true});
function prep({job,town,weapon,level}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='은솔';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=level;p.secondJob=null;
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
 const m=MAPS[p.map],archive=LeafJobChapters.archive?.(),resident=LeafJobChapters.resident?.(),first=LeafFirstJob;
 const items=first.rows(p).map(r=>{
  const it=first.get(r.itemId);
  return {uid:r.uid,required:first.plan(it).level,worn:first.equipped(p,r),id:r.itemId,name:it.name,job:it.job,slot:it.slot,grade:LeafEquipment.gradeOf(r),enhance:r.enhance,usable:first.usable(p,it)};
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
  keys:{talk:bindings.talk,left:bindings.left,right:bindings.right,portal:bindings.dropThrough}};
}
async function visit(browser,[job,town,weapon]){
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 const events=[],errors=[],trades=[],base=path.join(output,phase+'-'+town);
 page.setDefaultTimeout(20800);page.on('pageerror',e=>errors.push(String(e)));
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
 const pauseShop=()=>page.waitForFunction(()=>!document.querySelector('dialog.lfw[open],dialog.ll-shop[open],dialog.lm-quantity[open]'));
 async function meet(point){
  await go(point.x-43);await wait(100);
  const at=await snap(point.kind+'-npc');
  assert.equal(at.shop,point.target,'Wrong merchant at '+point.kind);
  assert.equal(at.keys.talk,'Space');await tap(at.keys.talk);
  const root=page.locator(point.kind==='smith'?'dialog.lfw[open]':'dialog.ll-shop[open]');
  await root.waitFor({timeout:5700});await wait(165);
  const v=await snap(point.kind+'-open');assert((await root.innerText()).includes(point.name));
  assert.equal(v.visible.length,1);assert(!v.dialog);
  return root;
 }
 async function close(){
  await page.mouse.move(12,44);await tap('Escape');await pauseShop();await wait(100);
 }
 async function buy(root,kind,supply){
  const n=supply?2:1,old=await read();
  const product=supply?root.locator('.lm-buy[aria-label^="'+supply.name+' ·"]').first():root.locator('.lm-buy').nth(oldUrl?(kind==='armor'?6:job==='mage'?4:3):0);
  await product.waitFor({timeout:3700});
  const title=(await product.getAttribute('aria-label')).split(' · ')[0];
  const price=Number((await product.locator('.lm-price').innerText()).replace(/\D/g,''));assert(price>0);
  await product.click();
  const confirm=root.locator('dialog.lm-quantity[open]');
  await confirm.waitFor({timeout:3500});
  if(supply)await confirm.locator('.lm-count').fill(String(n));
  const text=await confirm.innerText();assert(text.includes(title),text);
  assert(!text.includes('전사 Lv.'),text);
  await snap((supply?supply.id:kind)+'-confirm');
  await confirm.locator('.lm-confirm').click();
  await confirm.waitFor({state:'detached',timeout:3500});await wait(195);
  const next=await read(),total=n*price;
  assert.equal(old.coins-next.coins,total,title+' charge');
  const receipt={title,kind,n,price,coins:next.coins};trades.push(receipt);
  if(supply){
   assert.equal(next.count[supply.id],(old.count[supply.id]||0)+n,title+' quantity');
   assert.deepEqual(next.items,old.items);
  }else{
   assert.equal(next.items.length,old.items.length+1,'Missing purchase '+title);
   const item=next.items.find(r=>!old.items.some(q=>q.uid===r.uid));assert(item);
   assert.equal(item.name,title);assert.equal(item.job,job);assert(item.usable,'Item not usable '+title);
   assert.equal(item.slot==='weapon',kind==='weapon');
   receipt.item=item;
   const cells=root.locator('.lm-grid.ll-bag .ll-cell');
   receipt.inventory=await cells.evaluateAll(rows=>rows.slice(0,5).map(row=>[row.getAttribute('aria-label'),row.dataset.quality,row.style.getPropertyValue('--rim')]));
  }
  await snap((supply?supply.id:kind)+'-bought');
 }
 async function forge(root){
  const before=await read(),weapon=trades.find(t=>t.kind==='weapon').item;
  assert((await root.innerText()).includes('일괄 분해'));
  await root.locator('.lfw-list button').filter({hasText:weapon.name}).first().click();
  const controls=root.locator('.lfw-actions');
  const start=controls.locator('button').filter({hasText:/^강화 ·/}).first();
  const cost=Number((await start.innerText()).match(/([\d,]+) 코인/)[1].replaceAll(',',''));
  assert(cost>0);await start.click();await snap('smith-confirm');
  await controls.getByText('취소',{exact:true}).click();assert.equal((await read()).coins,before.coins);
  await start.click();await controls.getByText('강화 확정',{exact:true}).click();await wait(235);
  const after=await snap('smith-result'),item=after.items.find(it=>it.uid===weapon.uid);
  assert.equal(before.coins-after.coins,cost);
  assert.equal(after.items.length,before.items.length);
  const result=await root.locator('.lfw-outcome').innerText();
  assert.match(result,/강화 (성공|실패)/);
  assert.equal(item.enhance,weapon.enhance+Number(result.includes('성공')));
  trades.push({kind:'smith',cost,result,uid:item.uid});
 }
 function ledger(s){return {coins:s.coins,items:s.items,potions:s.count,pots:s.pots,task:s.task}}
 async function testMarket(){
  const market=await portal(d=>d.district==='market','to-market');
  assert.equal(market.index,7);assert.equal(market.district,'market');assert.equal(market.area,town+'_market');
  assert(!market.archive&&!market.resident);
  assert.deepEqual(market.shops.map(s=>s.kind).sort(),['armor','general','smith','weapon']);
  for(const a of market.shops){
   assert(a.cityMarket&&a.scene===market.area&&a.target===market.area+'_'+a.kind);
   assert.equal(a.y,574);
   for(const b of market.shops)if(a!==b)assert(Math.abs(a.x-b.x)>a.rangeX+b.rangeX);
   if(market.spring)assert(Math.abs(a.x-market.spring.x)>a.rangeX+market.spring.rangeX);
  }
  await panorama('market-');
  const patrons=market.shops.filter(a=>a.kind!=='smith').sort((a,b)=>b.x-a.x);
  patrons.push(market.shops.find(a=>a.kind==='smith'));
  for(const a of patrons){
   const root=await meet(a);
   if(a.kind==='smith')await forge(root);
   else if(a.kind==='general'){
    await buy(root,a.kind,{id:'hp_potion',name:'체력 물약'});
    await buy(root,a.kind,{id:'mp_potion',name:'마나 물약'});
   }else await buy(root,a.kind);
   await close();
  }
  const saved=ledger(await read());await reopen(market.area);
  assert.deepEqual(ledger(await snap('market-rejoin')),saved);
  const home=await portal(d=>d.id===town,'from-market');assert.equal(home.index,0);
  assert.equal(home.shops.length,0);
  for(const kind of ['resident','archive']){
   const npc=home[kind];if(!npc)continue;
   await go(npc.x-70);assert(!(await read()).shop);await tap(home.keys.talk);
   await page.waitForFunction(()=>StoryDialogue.active());await snap(kind);
   for(let i=0;i<38;i++){
    const ongoing=await page.evaluate(()=>StoryEvents.active()||StoryDialogue.active());if(!ongoing)break;
    await tap(home.keys.talk);await wait(185);
   }
   await load(town);
   if(kind==='archive'&&npc.mark==='sideOffer')assert((await read()).survey);
  }
  assert(home.spring);await go(home.spring.x+45);assert(!(await read()).shop);await tap(home.keys.talk);
  await page.waitForFunction(()=>p.story.springs.last===MAPS[p.map].spring.id);
  await snap('spring');
  const hunt=await portal(d=>d.i===1,'to-field');assert.equal(hunt.index,1);
  const end=await portal(d=>d.id===town,'from-field');assert.equal(end.index,0);
  assert.deepEqual(ledger(end),saved);assert.equal(end.last,home.spring.id);
  await reopen();const restored=await snap('saved');assert.deepEqual(ledger(restored),saved);
  assert.equal(restored.last,home.spring.id);
  assert.equal(restored.survey,end.survey);
 }
 async function tryOldSlot(start){
  assert.equal(start.level,15);assert.equal(start.coins,90000);assert.equal(start.district,'square');
  await snap('migrated');
  const market=await portal(d=>d.district==='market','to-market');
  for(const a of market.shops.filter(v=>v.kind==='weapon'||v.kind==='armor')){
   const root=await meet(a);await buy(root,a.kind);await close();
  }
  await tap('KeyI');await wait(550);
  for(const {item} of trades){
   assert.equal(item.required,15);assert(!item.worn);
   let piece=page.locator('#inventoryDetails .ll-cell[aria-label*="'+item.name+'"]:visible').first();
   if(!await piece.count())await page.locator('#inventoryDetails .skill-tab:has-text("장비")').click();
   await piece.dblclick();await wait(410);
   assert((await read()).items.find(r=>r.uid===item.uid).worn,item.name);
  }
  await snap('worn');await tap('Escape');await wait(230);
  const home=await portal(d=>d.id===town,'from-market');
  await go(1240);await snap('wardrobe');await reopen();
  const end=await snap('saved');assert(end.items.length===2&&end.items.every(it=>it.worn));
  assert.deepEqual(ledger(end),ledger(home));assert.equal(end.level,start.level);assert.equal(end.task,start.task);
 }
 try{
  const level=oldUrl?15:12;
  await page.goto(oldUrl||url,{waitUntil:'domcontentloaded'});await wait(510);
  await page.evaluate(prep,{job,town,weapon,level});
  if(oldUrl){
   await reopen();const prev=await snap('previous');assert(!prev.district);
   assert.equal(prev.level,15);assert.equal(prev.index,0);assert.equal(prev.job,job);
   await page.goto(url,{waitUntil:'domcontentloaded'});await wait(620);
  }
  await reopen();
  const start=await read();
  assert.equal(start.job,job);assert.equal(start.index,0);assert.equal(start.level,level);assert.equal(start.task,1);
  if(oldUrl)await tryOldSlot(start);
  else{await panorama();if(!before)await testMarket()}
  assert.deepEqual(errors,[]);
  console.log('PASS',phase,town);
 }catch(e){
  console.error('FAIL',town,e.stack,errors);await snap('stop').catch(()=>{});process.exitCode=1;
 }finally{fs.writeFileSync(base+'.json',JSON.stringify({events,trades,errors},null,2));await page.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 const names=process.argv.slice(2),selected=jobs.filter(([job,town])=>!names.length||names.includes(job)||names.includes(town));
 try{assert(selected.length);if(before||oldUrl)await Promise.all(selected.map(cfg=>visit(b,cfg)));else for(const cfg of selected)await visit(b,cfg)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
