'use strict'
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs'),late=require('./journal-play.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
// Use only a disposable browser profile. Stage the final use of each tool.
const root=require('node:path').join(process.env.PATROL_OUT,'receipts');
fs.mkdirSync(root,{recursive:true});
const roles=['mine','gather','explore'];
function getState(){
 const life=p.story.life,quests=LeafGuild.log(),ledger=p.story.life.guild;
 return {map:MAPS[p.map].storyId,slot:activeCharacterSlot,job:p.job,coins:p.coins,second:p.secondJob,level:p.level,exercise:ledger.jobs,
  wears:['mine','gather','explore'].map(k=>LeafGuild.condition(k)),toast:document.querySelector('#toast')?.innerText,
  hud:document.querySelector('#jrhud')?.innerText,quests:quests.map(q=>[q.status,q.fieldNote,q.region]),
  shards:p.gear?.forgeShards??0,high:p.gear?.forgeHighShards??0,lifeXP:life.xp,items:life.counts}
}
async function go(b,url,mode){
 const width=mode==='ready'||mode==='master'?960:1280,t=await b.newPage({viewport:{width,height:width*9/16}}),errors=[],events=[];
 const camp=mode==='master',paid=['master','advanced'].includes(mode),tier=camp?3:paid?2:1,max=[0,30,60,100][tier];
 const field=camp?'finale_0_1':'barleyWaves',next=camp?'finale_0_2':'windmillHill',town=camp?'finale_0_0':'boriyeoul';
 t.on('pageerror',e=>errors.push(String(e)));t.setDefaultTimeout(9000);
 const read=(f,v)=>t.evaluate(f,v),wait=ms=>t.waitForTimeout(ms),key=async(k='Space')=>{await t.keyboard.press(k,{delay:45});await wait(160)};
 const shot=async tag=>t.screenshot({path:root+'/'+mode+'-'+tag+'.jpg',quality:90});
 const idle=async()=>{await t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(245)};
 const state=async tag=>{const s=await read(getState);events.push({tag,...s});console.log(mode,tag,s.map,s.wears.map(w=>w.left).join(','),s.coins,s.toast,s.quests.slice(1).map(q=>q[0]).join(','));return s};
 const reload=async()=>{await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle()};
 const travel=async id=>{if(await read(()=>MAPS[p.map].storyId)!==id){await read(id=>loadMap(Story.ids[id]),id);await idle()}};
 const place=async(kind)=>{
  await read(kind=>{const m=MAPS[p.map],n=typeof kind==='number'?(kind===4?LeafGuild.monument(m):LeafRoads.gatherNodes(m).find(n=>n.kind===kind)):
     m.finale?{x:400,y:GROUND}:LeafGuild.people(m).find(n=>n.kind===kind);
    for(const x of mobs){x.alive=false;x.respawn=999;x.death=99;x.x=44}
    Object.assign(p,{x:n.x-(typeof kind==='number'?52:17),y:n.y,vx:0,vy:0,dir:1,onGround:true});immune=45;cam=cameraForPlayer();hud()
  },kind);await wait(342);
 };
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});const job='warrior';
  if(camp){const [second,weapon,sk]=late.plans[job];await read(late.prep,{job,second,weapon,skills:sk,c:0,level:34,field:1})}
  else await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await idle();
  await read(({mode,field,paid,tier,max,camp})=>{
   if(!camp){p.level=paid?21:18; p.story.journal.windhaven.patrol={stage:9,count:0,paid:{}};p.story.journal.harvest={i:3,kills:1,items:0,accepted:true,sites:[],paid:[]}}
   p.coins=2000;p.hp=maxHP();p.mp=maxMP();const guild={introduced:true,tools:{},jobs:{},wear:{}};
   for(const k of ['mine','gather','explore']){
    guild.tools[k]=tier;guild.wear[k]=max-1;
    guild.jobs[k]={paid,from:'boriyeoul'};
    if(paid||mode==='ready')Object.assign(guild.jobs[k],k==='explore'?{sites:{goatRidge:true,...(paid?{boarGlen:true}:{})}}:{b:true,a:paid});
   }
   p.story.life={guild,xp:7};p.story.journal.pins=paid?[]:['guild:mine'];
   p.story.place=field;loadMap(Story.ids[field]);if(!save())throw Error('fixture save');
  },{mode,field,paid,tier,max,camp});await idle();await reload();await travel(field);
  const initial=await state('initial');assert(initial.wears.every(x=>x.left===1));
  for (const [i,n] of [1,0,4].entries()){
   const k=roles[i];await place(n);await shot(k+'-before');await key();await t.waitForFunction(()=>!!LeafGuild.motion());await wait(205);await shot(k+'-during');
   await t.waitForFunction(()=>!LeafGuild.motion());await wait(135);await shot(k+'-after');const after=await state('done-'+k);assert.equal(after.wears[i].left,0);assert(after.toast.includes('내구도 0'));
  }
  const before=await read(getState);await reload();const restored=await state('reopened');await shot('reopened');
  for(const k of ['exercise','wears','coins','slot','job','second','level','shards','high','lifeXP','items'])assert.deepEqual(restored[k],before[k],k);
  if(await t.locator('#questPanel:not([open]) summary:visible').count())await t.click('#questPanel summary');
  if(!paid){await key('KeyQ');await t.locator('#jrwin .jrlist [data-id="guild:mine"]').click();await wait(120);events.push({quest:await t.locator('#jrwin article').innerText()});await shot('q');await key('Escape');await idle()}
  await key('KeyP');await t.locator('.lc-library-tabs [data-mode="gather"]').click();await wait(200);await shot('codex');events.push({codex:await t.locator('.lc-life .life-card').allInnerTexts()});await key('Escape');await idle();
  const book=events.at(-1).codex;
  assert.equal(book.filter(card=>card.includes('수리 필요')).length,3);
  assert(book.some(card=>card.includes('미발견')));
  assert(!book.some(card=>card.includes('미발견')&&card.includes('최근 발견')));
  if(mode==='ready')assert.equal(book.filter(card=>card.includes('최근 발견 · 황금물결 보리밭')).length,2);
  await travel(next);
  for(const [i,n] of [2,3,4].entries()){
   const k=roles[i];await place(n);await key();await shot(k+'-refused');const stopped=await state('blocked-'+k);assert(stopped.toast.includes('내구도 0'));assert.equal(stopped.wears[i].left,0);
   assert.match(stopped.toast,camp?/원정 대장간.*보급품/:/마을의.*수리/);
  }
  await travel(town);let charged=0;
  for(const [i,k] of roles.entries()){
   await place(k);
   if(mode==='ready'){
    await read(kind=>{
     const saveKey=characterSlotKey(activeCharacterSlot),set=Storage.prototype.setItem;
     window.writes=[]; window.endWatch=()=>{Storage.prototype.setItem=set;return window.writes};
     Storage.prototype.setItem=function(key,value){
      const res=set.call(this,key,value);
      if(this===localStorage&&key===saveKey){
       const slot=JSON.parse(value).p,g=slot.story.life.guild;
       window.writes.push([slot.coins,g.wear[kind],g.jobs[kind].paid]);
      }
      return res;
     }
    },k);
    await key();await t.waitForFunction(()=>StoryDialogue.active(),undefined,{timeout:3500});await shot(k+'-report');
    const top=await state('speaking-'+k);assert.equal(top.wears[i].left,0);assert.equal(top.coins,before.coins+i*200);assert(!top.exercise[k].paid);
    for(let j=0;j<18&&await read(()=>StoryDialogue.active());j++)await key();
    await idle();await shot(k+'-paid');const writes=await read(()=>window.endWatch());events.push({k,writes});console.log('writes',k,JSON.stringify(writes));
    const repaired=await state('report-'+k);assert.equal(repaired.wears[i].left,max);assert.equal(repaired.coins,before.coins+200*(i+1));assert(repaired.exercise[k].paid);
    const changed=writes.filter(([coins,wear,paid])=>wear!==max||coins!==top.coins||paid);
    assert(changed.length);for(const w of changed)assert.deepEqual(w,[repaired.coins,0,true]);continue
   }
   await key();await wait(195);
   if(camp){
    const forge=t.locator('dialog.lfw[open]'),list=forge.locator('.lfw-list');
    await t.locator('dialog.ll-shop[open] .ll-shop-head').getByRole('button',{name:'보급품',exact:true}).click();const btn=list.locator('button[data-repair="'+k+'"]');await btn.scrollIntoViewIfNeeded();await shot(k+'-forge');
    await btn.click();await list.getByRole('button',{name:'수리 확정',exact:true}).click();await forge.getByRole('button',{name:'닫기',exact:true}).click();await idle();charged+=300
   }else if(paid){
    const root=t.locator('dialog.ll-shop[open]');await root.waitFor();await shot(k+'-shop');await root.locator('.lm-repair').click();await root.locator('.lm-confirm').click();await wait(190);await shot(k+'-shop-paid');await key('Escape');await idle();charged+=120
   }else{await shot(k+'-free')}
   const repaired=await state('repair-'+k);assert.equal(repaired.wears[i].left,max);assert.equal(repaired.coins,before.coins-charged)
  }
  const repaired=await read(getState);await reload();const final=await state('persisted');assert.deepEqual(final.wears,repaired.wears);assert.equal(final.coins,repaired.coins);assert.deepEqual(final.exercise,repaired.exercise);
  assert.deepEqual(errors,[]);console.log('PASS',mode)
 }catch(e){console.error('ERROR',mode,e.stack,errors);await shot('block').catch(()=>{});await state('block').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(root+'/'+mode+'.json',JSON.stringify({events,errors},null,2));await t.close()}
}
(async()=>{const game=await require('./serve-game.cjs')();const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});try{for(const cfg of (process.argv.length>2?process.argv.slice(2):['ready','active','advanced','master']))await go(b,game.url,cfg)}finally{await b.close();game.close()}})().catch(e=>{console.error(e);process.exitCode=1});
