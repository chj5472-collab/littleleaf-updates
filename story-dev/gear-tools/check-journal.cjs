const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const dist=path.resolve(process.env.LEAF_TEST_DIST),source=path.resolve(__dirname,'..');
const patch=require(source+'/patch.cjs')(dist);
const server=http.createServer((req,res)=>{
 const file=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1))||'index.html';
 if(file.includes('..')||file.includes('\\'))return res.writeHead(400).end();
 const r=path.join(source,'dist',file);
 try{
 const data=Object.hasOwn(patch,file)?Buffer.from(patch[file]):fs.readFileSync(fs.existsSync(r)?r:path.join(dist,file));
 res.setHeader('Content-Type',({svg:'image/svg+xml',js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png',ogg:'audio/ogg',mp3:'audio/mpeg',mp4:'video/mp4'})[file.split('.').at(-1)]||'application/octet-stream');res.end(data)
 }catch(e){res.writeHead(404).end()}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',err=>{console.log('error',err.message.slice(0,156));errors.push(err)});
 page.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,96))});
 page.on('response',r=>{if(r.status()>=400) console.log('HTTP',r.status(),r.url().slice(-90))});page.setDefaultTimeout(4000);
 await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForSelector('#lab-badge',{state:'attached'});

 await page.evaluate(()=>{
  started=true;window.leafLoading=false;characterCreated=true;Story.paused=false;
  $('titleScreen').hidden=true;$('game').inert=false;$('loadingScreen').hidden=true;
  window.stage=(id='paths',lv=8)=>{
    const q=Story.stages.find(q=>q.id===id),idx=MAPS.findIndex(m=>m.storyId===q.place);
    p.map=idx;p.level=lv;p.story={id,version:1,status:'ready',place:q.place,count:0,history:{},items:[],paidKills:{},xpKills:{}};
    p.x=MAPS[idx].shop?.x||400;p.y=GROUND;p.vy=0;
  };stage();
  custom.name='모험가1';p.coins=250;p.loot={};p.hp=23;p.mp=42;p.xp=15;
  const E=LeafEquipment,m=E.create({player:p,slot:0,trial:false});
  for(const [i,id] of E.allIds.entries()){
   const row=m.receive(id);row.options=[i%2?{critChancePct:10}:{attackPct:2}];if(i<7)m.equip(row.uid);
  }
  inventoryTab='장비';characterTab='Equipment';hud();save();
 });
 const run=(fn,...args)=>page.evaluate(fn,...args),click=sel=>page.locator(sel).first().click();
 const sleep=n=>page.waitForTimeout(n);
 const q=[];page.on('dialog',async d=>{q.push(d.message().slice(0,28));await d.accept()});
await run(()=>{stage('patrol',5);p.story.status='active';p.story.count=7; p.gear.equipped={};p.hp=93;p.mp=72; p.x=630;hud();console.log(Story.current())});
const key=async k=>{await page.keyboard.press(k);await sleep(75)};
await page.waitForFunction(()=>window.LeafSupplyUI&&window.LeafQuestUI);
await run(()=>{for(const q of Story.stages.slice(0,14))p.story.history[q.id]=Story.reward(q);hud()});
console.log('key',await run(()=>[bindings.questLog,controlOnKey('KeyQ'),typeof LeafSupplyUI]));
await key('q');assert(await run(()=>$('journal').open));await key('q');assert(!await run(()=>$('journal').open));
await click('#jrhud .jrcard');await click('.jrpin');assert.deepEqual(await run(()=>readCharacterSlot(0).p.story.journal.muted),['patrol']);
await click('.jrpin');await click('#jrwin nav [data-type=side]');assert(await page.locator('.blank').isVisible());
await click('#jrwin nav [data-type=main]');await click('#jrwin [data-id=knife]');console.log('knife',await run(()=>document.querySelector('#jrwin article').innerText));assert(await run(()=>document.querySelector('#jrwin article').innerText.includes('수령 완료')));
await click('#jrwin [data-id=patrol]');await click('.jrwhere');assert(await run(()=>$('leaf-atlas').open));await key('Escape');
await run(()=>{placeOnKeyboard('questLog','KeyJ');hud()});await key('q');assert(!await run(()=>$('journal').open));await key('j');assert(await run(()=>$('journal').open));await key('Escape');
console.log('menu',await run(()=>[menuOpen,$('journal').open]));
// Use identical labels to verify that only the objective IDs choose the sprite.
await run(()=>{
 const L=LeafQuestLog,objectives=['grass_slime','mushroom_slime','crystal_slime','corrupted_crystal_slime','unknown'].map(monsterId=>({label:'풀방울',total:1,monsterId}));
 objectives.push({label:'전달',targetNpcId:'veron',total:1});
 if(!L.register({id:'side:icons',type:'side',title:'icons',level:1,map:p.map,npc:'엘리나',description:'test',objectives,reward:{coins:1}}))throw Error('register');
 LeafQuestUI.open('side:icons');
});
const sprites=await run(async()=>Promise.all(Array.from(document.querySelectorAll('#jrwin article .slm'),async el=>{
 const css=getComputedStyle(el),img=new Image();img.src=css.backgroundImage.split('"')[1];await img.decode();
 return [img.src.split('/').pop(),img.naturalWidth,img.naturalHeight,css.backgroundSize];
})));
assert.deepEqual(sprites.slice(0,4),['windleaf','redcap','stardrop','boss'].map((name,i)=>[name+'.webp',i===3?896:512,i===3?1792:512,'400%']));
assert.equal(sprites.length,5);assert.equal(sprites[4][0],'villagers.webp');await key('Escape');
const triple=await run(()=>{
 const L=LeafQuestLog;
 for(const [id,type] of [['side:a','side'],['job:b','job'],['side:c','side']]){
  const objectives=id==='job:b'?['첫 대화','다음 대화','수집','보고'].map((label,i)=>({label,total:i===2?10:1})):[{label:'test',total:2}];
  if(!L.register({id,type,title:id,level:1,map:p.map,npc:'레온',description:'test',objectives,reward:{coins:1}})||!L.accept(id,0))throw Error(id);
  L.track(id,true,0);
 }
 L.progress('job:b',0,1,0);L.progress('job:b',2,4,0);L.progress('side:a',0,2,0);LeafQuestUI.refresh(true);
 return [L.snapshot().tracked,$('jrhud').innerText];
});console.log('tracking',triple);assert.equal(triple[0].length,3);assert(triple[1].includes('완료 가능'));
const multi='#jrhud [data-id="job:b"]';
assert.equal(await page.locator(multi+' .target').count(),1);
assert.match(await page.innerText(multi+' .target'),/수집/);
assert.match(await page.innerText(multi+' .jr-multi'),/1 \/ 4/);
await click(multi);assert.equal(await page.locator('#jrwin article .target').count(),4);
assert.equal(await page.locator('#jrwin article .achieved').count(),1);
await run(()=>{LeafQuestLog.progress('job:b',2,10,0);LeafQuestUI.refresh(true)});
assert.equal(await page.locator('#jrwin article .achieved').count(),2);
await key('Escape');assert.match(await page.innerText(multi+' .target'),/다음 대화/);
await run(()=>{LeafQuestLog.progress('job:b',1,1,0);LeafQuestLog.progress('job:b',3,1,0);LeafQuestUI.refresh(true)});
assert.match(await page.innerText(multi),/완료 가능/);assert.match(await page.innerText(multi),/4 \/ 4/);
// Render all new definitions against an isolated copy of the presentation code.
const checkProjection=await run(source=>{
 const start=source.indexOf(' const doneGoal='),end=source.indexOf(' function fillReward(');
 const a=source.indexOf(' function renderHud('),b=source.indexOf(' function clear(',a);
 const render=new Function('hud','summary','board','ico','symbol','escape','number','current','targetIcon',
  'let previous=new Set();'+source.slice(start,end)+source.slice(a,b)+';return renderHud');
 const node=document.createElement('div'),stub=()=>'',show=render(node,document.createElement('div'),$('questPanel'),stub,stub,String,String,()=>false,stub);
 const rows=LeafWindhaven.list();
 for(const q of rows){
  const run=()=>show({quests:[q],tracked:[q.id]},'Q');
  q.status='active';q.objectives.forEach(o=>o.count=0);run();
  const phase=Math.min(...q.objectives.map(o=>o.phase));
  if(node.querySelectorAll('.target').length!==Math.min(2,q.objectives.filter(o=>o.phase===phase).length))throw Error(q.title);
  if(q.id==='windhaven:18'){
   if(node.textContent.includes('동굴 입구'))throw Error('early cave');
   q.objectives[0].count=3;run();if(!node.textContent.includes('동굴 입구'))throw Error('missing cave');
  }
  q.status='ready';q.objectives.forEach(o=>o.count=o.total);run();
  if(q.id==='windhaven:13'&&!node.textContent.includes('잡화 상인에게 보고'))throw Error('missing report');
 }
 return rows.length;
},fs.readFileSync(path.join(source,'dist/gear/journal.js'),'utf8'));
assert.equal(checkProjection,24);
await run(()=>{stage('paths',8);p.coins=250;hud()});await sleep(140);console.log('shop',await run(()=>[LeafConsumables.snapshot(),LeafGearUI.openShop()]));
await click('.lsu-toggle');await click('.lsu-stock [data-item=small_hp_potion]');await page.fill('.lsu-cart input','3');await click('.lsu-cart>.ll-button');console.log('bought',await run(()=>[p.coins,p.story.consumables]));assert.equal(await run(()=>p.coins),235);
await click('.lsu-switch button:nth-child(2)');await click('.lsu-stock [data-item=small_hp_potion]');await click('.lsu-cart>.ll-button');assert.equal(await run(()=>p.coins),236);await key('Escape');
await run(()=>{p.hp=10;p.potions=3;inventoryTab='소비';openMenu('inventory')});await sleep(180);
const cell='.ll-bag [data-supply=small_hp_potion]';
await click(cell);assert.equal(await run(()=>LeafConsumables.snapshot().counts.small_hp_potion),2);
await click('.lsu-tools>.ll-button');await page.locator('.lsu-keys button:enabled').first().click();let kb=await run(()=>bindings.supply_small_hp_potion);console.log('bound',kb);assert(kb);
await page.locator(cell).dblclick();await sleep(180);console.log('used',await run(()=>[p.hp,LeafConsumables.snapshot().counts,menuOpen,readCharacterSlot(0).p.bindings.supply_small_hp_potion]));
assert.equal(await run(()=>LeafConsumables.snapshot().counts.small_hp_potion),1);await key('Escape');await key(kb);assert.equal(await run(()=>LeafConsumables.snapshot().counts.small_hp_potion),1);
await page.setViewportSize({width:568,height:320});await sleep(2100);await page.tap('#quickRack [data-supply=small_hp_potion]');await page.setViewportSize({width:1280,height:720});assert.equal(await run(()=>LeafConsumables.snapshot().counts.small_hp_potion),0);
await run(()=>{stage('knife',3);p.story.history.heal={coins:15};p.x=448;p.y=GROUND;hud()});console.log('farmer',await run(()=>[Story.shopAt(),LeafConsumables.snapshot().stock,LeafGearUI.openShop()]));await click('.lsu-toggle');await click('[data-item=return_sunleaf]');await click('.lsu-cart>.ll-button');await key('Escape');assert.equal(await run(()=>LeafConsumables.snapshot().counts.return_sunleaf),1);

// The shop data is confined to this disposable browser context.
await run(()=>{
 stage('paths',8);p.coins=500;p.hp=10;p.mp=1;
 const map=MAPS[p.map];map.returnLinks=['village'];
 p.story.consumables={version:1,counts:{small_mp_potion:2,return_nearest:1,return_windhaven:1},visited:{sunleaf:true},until:{}};
 inventoryTab='소비';openMenu('inventory');
});
const tapItem=id=>page.tap('.ll-bag [data-supply='+id+']');
await page.setViewportSize({width:390,height:844});
await tapItem('return_windhaven');assert(await page.isDisabled('.lsu-use'));
await tapItem('return_nearest');
console.log('route',await page.innerText('.lsu-status'));
assert((await page.innerText('.lsu-status')).includes('햇살잎'));
await tapItem('small_mp_potion');await page.tap('.lsu-use');
assert.equal(await run(()=>LeafConsumables.snapshot().counts.small_mp_potion),1);
assert(await page.isDisabled('.lsu-use'));assert.equal(await run(()=>document.querySelector('.lsu-tools').dataset.item),'small_mp_potion');
await tapItem('return_nearest');assert(!await page.isDisabled('.lsu-use'));
await tapItem('small_mp_potion');await page.waitForSelector('.lsu-use:enabled');await page.tap('.lsu-use');
assert.equal(await run(()=>LeafConsumables.snapshot().counts.small_mp_potion),0);
assert(await page.isDisabled('.lsu-use'));assert.equal(await run(()=>LeafConsumables.snapshot().counts.return_nearest),1);
await key('Escape');await page.setViewportSize({width:1280,height:720});
await run(()=>{const m=MAPS[p.map];window.shopFixture={map:m,id:m.storyId,shops:m.shops}});
for(const [role,n] of [['weapon',1],['armor',6],['smith',0],['general',7]]){
 const ok=await run(role=>{
  const map=MAPS[p.map];map.storyId='windhaven';
  p.x=650;p.y=GROUND;
  map.shops=[{scene:'windhaven',target:'windhaven_'+role,name:role,x:p.x,y:p.y,rangeX:80,rangeY:20}];
  return LeafGearUI.openShop();
 },role);
 assert(ok,role);
 console.log('open',role);
 if(role==='smith'){
  assert(await page.isVisible('.lf-projection'));
  const before=await run(()=>JSON.stringify([p.gear,p.coins]));
  for(const [width,height] of [[1280,720],[390,844],[568,320],[320,568]]){
   await page.setViewportSize({width,height});
   await page.locator('.lf-projection').scrollIntoViewIfNeeded();
   assert(await run(()=>['.lf-projection','.lf-quote','.lf-power'].every(sel=>{
    const el=document.querySelector(sel),r=el.getBoundingClientRect();
    return el.scrollWidth<=el.clientWidth+1&&r.left>=0&&r.right<=innerWidth+1;
   })),String(width));
  }
  await page.setViewportSize({width:1280,height:720});
  assert.equal(await run(()=>JSON.stringify([p.gear,p.coins])),before);
 }
 else if(role==='general'){
  assert.equal(await page.locator('.lsu-stock [data-item]').count(),n);
  await click('[data-item=return_windhaven]');await click('.lsu-cart>.ll-button');
  assert.equal(await run(()=>LeafConsumables.snapshot().counts.return_windhaven),2);
 }else{
  assert.equal(await page.locator('.lm-buy').count(),n);
  const before=await run(()=>p.coins);await click('.lm-buy');await click('.lm-trade .lm-confirm');assert(await run(()=>p.coins)<before);
 }
 await key('Escape');
}
await run(()=>{const {map,id,shops}=window.shopFixture;map.storyId=id;map.shops=shops;delete window.shopFixture});
await page.waitForFunction(()=>window.LeafChapterUI&&$('lq-lab'));
await run(()=>{stage('knife',3);p.story.history={};inventoryTab='장비';openMenu('inventory')});
await click('#ll-quest-tab');
assert(await page.isVisible('.lq-empty'));
await run(()=>{p.story.items=['검은 잎'];refreshInventory()});
assert.equal(await page.locator('.lq-item').count(),1);
await run(()=>{
 p.story.journal={version:1,entries:{},pins:[],muted:[],windhaven:{version:1,index:0,active:null,history:[],
 items:{mushroom_cap:4,corrupted_mushroom_cap:1,crystal_fragment:3,corrupted_leaf:1,corrupted_leaf_core:1}}};
 refreshInventory()
});
const beforeItems=await run(()=>JSON.stringify([p.story.journal,p.gear,p.coins]));
assert.equal(await page.locator('.lq-item').count(),5);
for(const [width,height] of [[1280,720],[390,844],[320,568],[568,320]]){
 await page.setViewportSize({width,height});await sleep(150);
 await page.locator('.lq-item').last().dblclick();
 assert.match(await page.innerText('.lq-detail'),/타락한 수정방울의 잎새/);

 assert(await run(()=>Array.from(document.querySelectorAll('.lq-bag,.lq-detail,.lq-rows,#inventoryDetails .skill-tabs')).every(el=>el.scrollWidth<=el.clientWidth+1)),String(width));
}
assert.equal(beforeItems,await run(()=>JSON.stringify([p.story.journal,p.gear,p.coins])));
await page.setViewportSize({width:1280,height:720});await key('Escape');
await key('F8');
for(let i=0;i<7;i++){
 await page.locator('#lq-lab button').nth(i).click();
 await page.waitForSelector('dialog.lq-show[open]');
 await click('.lq-show');assert.equal(await page.locator('.lq-show').count(),0);
}
await key('F8');
assert.equal(await run(()=>LeafChapterUI.region()),'complete');
assert.deepEqual(await run(()=>{const a=LeafChapterUI.chapter(),b=LeafChapterUI.chapter({end:true});LeafChapterUI.stop();return Promise.all([a,b])}),['replaced','cancelled']);

await run(()=>{const s=MAPS[p.map].spring;p.x=s.x;p.y=s.y;p.hp=10;LeafSprings.arrive();LeafSprings.interact()});
console.log('spring',await run(()=>[$('toast').innerText,getComputedStyle($('toast')).display]));
assert.equal(await page.locator('#toast .lq-toast').count(),1);
await sleep(520);
await run(()=>{p.mp=1;LeafSprings.interact()});
assert.match(await page.innerText('#toast'),/모두 회복/);
assert(await run(()=>LeafSprings.revive()));assert.match(await page.innerText('#toast'),/햇살잎 마을에서 부활/);
await run(()=>{
 stage('paths',8);
 MAPS[p.map].returnLinks=['village'];
 p.story.consumables={version:1,counts:{return_nearest:1},until:{},visited:{sunleaf:true}};
 inventoryTab='소비';openMenu('inventory');
});
await click('.ll-bag [data-supply=return_nearest]');await click('.lsu-use');
assert.match(await page.innerText('#toast .lq-toast'),/햇살잎 마을 귀환/);
await run(()=>msg('other'));assert.equal(await page.locator('.lq-toast').count(),0);
console.log('errors',errors);assert(!errors.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
