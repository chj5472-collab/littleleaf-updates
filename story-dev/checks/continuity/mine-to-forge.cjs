'use strict';
// Start with a worn apprentice pick, an equipped +8 weapon and no stones.
// The map, coordinates and enemy proximity are staged. The stones, repairs,
// expenditure and result are native transactions. Accept either natural roll.
const {chromium,_electron}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(process.env.PATROL_OUT||'.');
const job=process.argv[2]||'archer',warrior=job==='warrior',desktop=process.env.LEAF_TEST_EXE;
const market={warrior:'caldeonCity',mage:'stillwater_market',archer:'pinewatch_market',fighter:'emberstep_market'}[job];
assert(market&&skills[job]);
function state(){
 const {left}=LeafGuild.condition('mine'),g=p.gear;
 return {left,basic:g.forgeShards||0,high:g.forgeHighShards||0,coins:p.coins,
  rank:g.inventory.find(row=>LeafFirstJob.equipped(p,row)&&row.enhance>=8)?.enhance};
}
async function run(){
 if(desktop){
  assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
  assert(!require('node:fs').existsSync(path.join(process.env.APPDATA,'LittleLeaf-StoryDev-v2')));
 }
 const b=desktop?await _electron.launch({executablePath:path.resolve(desktop),args:['--disable-gpu'],
  timeout:45000,env:{...process.env,LITTLELEAF_OFFLINE:'1'}}):await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 const t=desktop?await b.firstWindow({timeout:45000}):await b.newPage({viewport:{width:960,height:540}}),errors=[];
 const read=(fn,v)=>t.evaluate(fn,v),key=(k='Space')=>t.keyboard.press(k,{delay:42});
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!StoryEvents.active()&&!menuOpen);
 const shot=name=>t.screenshot({path:path.join(out,'chain-'+name+'.jpg'),quality:90});
 const go=async id=>{await read(k=>loadMap(Story.ids[k]),id);await idle();assert.equal(await read(()=>MAPS[p.map].storyId),id)};
 const beside=async x=>{await read(x=>{
  Object.assign(p,{x:x-42,y:GROUND,dir:1,vx:0,vy:0});cam=cameraForPlayer();immune=20;
  for(const m of mobs)Object.assign(m,{alive:false,respawn:999,x:40});hud();
 },x);await t.waitForTimeout(240)};
 async function rejoin(){
  const s=await read(state);await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
  await t.locator('#titleStart').waitFor({state:'hidden'});
  assert.deepEqual(await read(state),s);console.log('REJOIN',JSON.stringify(s));
 }
 t.setDefaultTimeout(10500);t.on('pageerror',e=>errors.push(String(e)));
 try{
  if(desktop){
   await t.waitForURL('leaf://game/index.html',{timeout:46000});await t.waitForFunction(()=>typeof Story!=='undefined'&&!!document.querySelector('#lab-badge'));
  const full=()=>b.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen());
  const initial=await full();
  for(const state of [!initial,initial]){
   await t.keyboard.press('F11');
   for(let i=0;i<18&&await full()!==state;i++)await t.waitForTimeout(150);
   assert.equal(await full(),state);await t.waitForTimeout(340);
  }
  console.log('NATIVE_WINDOW',t.url(),await t.title(),initial,await full());
  }else await t.goto(pathToFileURL(path.resolve(process.env.GAME,'index.html')).href,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await idle();
  const {name,areas}=await read(()=>{
   if(p.job==='warrior'){p.story.journal.windhaven.cityIntro=true;p.story.springs.active.spring_caldeon=true}
   p.level=15;p.hp=maxHP();p.coins=1000;
   const it=LeafFirstJob.tradeStock.find(r=>r.job===p.job&&r.level===10&&r.kit===p.equipment.weapon);
   const row=StoryLedger.session(p,0).model.receive(it.id);row.enhance=8;
   menuOpen='inventory';try{if(!LeafFirstJob.equip(p,0,'weapon',row.uid))throw Error('equip')}finally{menuOpen=null}
   p.story.life={guild:{introduced:true,tools:{mine:1},wear:{mine:25},jobs:{mine:{paid:true,a:true,b:true,from:p.job==='warrior'?'caldeonCity':LeafJobChapters.paths[p.job][0]+'_market'}}}};
   p.gear.forgeShards=p.gear.forgeHighShards=0;
   if(!save())throw Error('slot');
   return {name:it.name,areas:MAPS.filter(m=>p.job==='warrior'?m?.rabbit||m?.prairie:m?.journey?.key===LeafJobChapters.paths[p.job][0]&&m.journey.hunt).slice(0,3).map(m=>m.storyId)};
  });
  await rejoin();assert.equal(areas.length,3);
  const trace=[];
  for(const area of areas){
   await go(area);
   for(const k of [2,1]){
    const x=await read(k=>LeafRoads.gatherNodes(MAPS[p.map]).find(z=>z.kind===k).x,k);
    await beside(x);await key();
    if(trace.length===5){
     await t.waitForTimeout(370);assert(!await read(()=>LeafGuild.motion()));
     assert((await t.innerText('#toast')).includes('내구도 0'));await shot('worn');break;
    }
    await t.waitForFunction(()=>LeafGuild.motion()?.kind==='mine');
    await t.waitForFunction(()=>!LeafGuild.motion());
    const s=await read(state);trace.push(s);console.log('MINE',area,k,JSON.stringify(s));
    assert.equal(s.left,5-trace.length);assert.equal(s.basic,trace.length);assert.equal(s.high,Number(trace.length===5));
   }
  }
  await go(market);await rejoin();
  await beside(await read(()=>LeafGuild.people(MAPS[p.map])[0].x));await key();
  await t.click('dialog.ll-shop .lm-repair');await t.click('.lm-quantity .lm-confirm');
  await t.waitForFunction(()=>LeafGuild.condition('mine').left===30);await key('Escape');await idle();
  assert.deepEqual(await read(state),{left:30,basic:5,high:1,rank:8,coins:1000});
  await beside(await read(()=>MAPS[p.map].shops.find(row=>row.kind==='smith'||row.target==='windhaven_smith').x));await key();
  if(warrior){
   await t.waitForFunction(()=>StoryDialogue.active());
   for(let n=0;n<6&&await read(()=>StoryDialogue.active());n++){await t.waitForTimeout(175);await key()}
  }
  const root=t.locator(warrior?'dialog.ll-shop[open]':'dialog.lfw[open]');await root.waitFor();
  const before=await read(()=>LeafFirstJob.stat(p,'attackFlat'));
  if(warrior){
   await root.locator('.lf-piece[aria-label*="'+name+'"]').first().click();
   await root.locator('.lf-run').click();
  }else{
  await root.locator('.lfw-list button').filter({hasText:name}).first().click();
  await root.locator('.lfw-actions button').first().click();
  }
  const confirm=root.locator(warrior?'.lf-confirm[open]':'.lfw-actions');const terms=await confirm.innerText();
  for(const word of ['기본 강화석 5개','고급 강화석 1개','35%'])assert(terms.includes(word),terms);
  await shot('confirm');await (warrior?confirm.locator('.lf-yes'):confirm.getByText('강화 확정',{exact:true})).click();
  const result=await read(state);console.log('ROLL',JSON.stringify(result));assert([8,9].includes(result.rank));
  assert.deepEqual(result,{left:30,basic:0,high:0,coins:964,rank:result.rank});
  await t.waitForTimeout(1200);await shot('result');await key('Escape');await idle();await rejoin();assert.deepEqual(errors,[]);
  const attack=await read(()=>LeafFirstJob.stat(p,'attackFlat'));
  assert.equal(attack,before+result.rank-8);
  console.log('CHAIN_PASS',job,name,result.rank,before,attack);
 }catch(e){console.error(await read(state).catch(()=>null),errors);await shot('failed');throw e}
 finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
