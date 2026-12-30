'use strict';
// The demo is a copy of v1.0.675 with the active game overlay. Only disposable
// profiles are used. Story position, intervening walks and enemy proximity are
// staged. All dialogue, choices, collection and reports use the real Space key.
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const out=process.env.PATROL_OUT||'guild-play';fs.mkdirSync(out,{recursive:true});
let file;
const areas={
 warrior:['caldeonAcademy',788,'caldeonCity','cloverMeadow','dandelionWay'],
 mage:['stillwater_hall',535,'stillwater_market','stillwater_1','stillwater_2'],
 archer:['pinewatch_hall',535,'pinewatch_market','pinewatch_1','pinewatch_2'],
 fighter:['emberstep_hall',535,'emberstep_market','emberstep_1','emberstep_2']
};
const kinds=['mine','gather','explore'];
function info(){
 const m=MAPS[p.map];
 return {map:m.storyId,x:p.x,lv:p.level,me:p.job,coins:p.coins,gear:[p.gear?.forgeShards||0,p.gear?.forgeHighShards||0],
  life:p.story.life?.guild,act:LeafGuild.motion()?.kind,ui:[menuOpen,Story.paused,StoryEvents.active(),StoryDialogue.active()],
  line:document.querySelector('#ld-line')?.textContent,quests:LeafGuild.log().map(q=>q.status)};
}
async function review(b,job){
 const [school,teacher,market]=areas[job],small=job==='mage'||job==='fighter';
 const t=await b.newPage({viewport:small?{width:960,height:540}:{width:1280,height:720}}),errors=[];
 t.setDefaultTimeout(22000);t.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack.slice(0,450))});
 t.on('console',m=>{if(m.type()==='warning'&&m.text().includes('일손 모션'))errors.push(m.text())});
 const read=(f,v)=>t.evaluate(f,v),wait=n=>t.waitForTimeout(n),key=(k='Space')=>t.keyboard.press(k,{delay:36});
 const still=async()=>{await t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(220)};
 const shot=k=>t.screenshot({path:path.join(out,job+'-'+k+'.jpg'),quality:90});
 const go=async id=>{await read(id=>loadMap(Story.ids[id]),id);await still();assert.equal((await read(info)).map,id)};
 const place=async x=>{
  await read(x=>{Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:1});immune=20;cam=cameraForPlayer();hud()},x);await wait(295);
 };
 const reload=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await still()
 };
 const conversation=async(name,accept=false)=>{
  await key();await t.waitForFunction(()=>StoryDialogue.active());
  await wait(210);await shot(name);
  for(let i=0;i<15;i++){
   if(await t.locator('.ls-crossroads').count()){
    assert(accept);await wait(420);await shot(name+'-choice');await key();await still();return;
   }
   const s=await read(info);if(!s.ui[2]&&!s.ui[3]&&!accept)return;
   if(s.ui[3])await key();
   await wait(165);
  }
  throw Error('unfinished '+name);
 };
 const people=()=>read(()=>LeafGuild.people(MAPS[p.map]).map(n=>n.x));
 try{
  await t.goto(file,{waitUntil:'domcontentloaded'});await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await still();
  const before=await read(()=>{
   p.level=14;const q=LeafGuild.log().length;p.level=15;
   if(p.job==='warrior')p.story.journal.windhaven.patrol={stage:9,count:0,paid:{}};
   return q;
  });
  assert.equal(before,0);await go(school);assert(await read(()=>save()));await reload();await place(teacher-52);
  assert.deepEqual((await read(info)).quests,['active']);await conversation('teacher');await still();
  assert((await read(info)).life?.introduced);await go(market);
  const xs=await people();assert.equal(xs.length,3);
  for(let i=0;i<3;i++){
   await place(xs[i]-55);if(i===1)await shot('street');
   await conversation('learn-'+kinds[i],true);assert.equal((await read(info)).life.tools[kinds[i]],1);
  }
  console.log('GUILD',job,'accepted',JSON.stringify(await read(info)));
  await reload();assert.deepEqual((await read(info)).quests,['completed','active','active','active']);
  // Count real render passes, not just the state timer or a static pose.
  await read(()=>{
   const work=LeafWorkMotion;
   window.workFrames=[];
   window.LeafWorkMotion={...work,draw(...args){
    const result=work.draw(...args),state=LeafGuild.motion();
    if(state&&result){
     if(args[0].globalAlpha!==1&&playerHitFlashUntil<=time)throw Error('dimmed tool during work');
     workFrames.push(state.progress);
    }
    return result;
   }};
  });
  const first=await read(info);
  const [a,z]=job==='warrior'?areas.warrior.slice(-2):await read(()=>MAPS.filter(m=>m?.journey?.key===LeafJobChapters.paths[p.job][0]&&m.journey.hunt).slice(0,2).map(m=>m.storyId));
  assert(a&&z);
  for(const id of [a,z]){
   await go(id);
   // Isolate the input, not the reward and wear transaction.
   await read(()=>{for(const m of mobs){m.x=80;m.vx=0;m.alive=false;m.respawn=999}immune=90;p.hp=maxHP()});
   const nodes=await read(()=>{const m=MAPS[p.map];return [...LeafRoads.gatherNodes(m),LeafGuild.monument(m)]});
   if(!nodes[4])throw Error('No stele '+JSON.stringify(nodes));
   for(const kind of id===a?[1,2,0,3,4]:[4]){
    const node=kind===4?nodes[4]:nodes.find(n=>n.kind===kind);await place(node.x-42);
    if(kind===1){
     await key();await t.waitForFunction(()=>!!LeafGuild.motion());await t.keyboard.down('ArrowLeft');await wait(180);await t.keyboard.up('ArrowLeft');
     assert(!await read(()=>LeafGuild.motion()));assert.equal(await read(()=>LeafLife.condition('mine').left),30);await place(node.x-42);
    }
    const role=kind===4?'explore':kind===1||kind===2?'mine':'gather';
    await read(()=>{workFrames.length=0});
    await key();await t.waitForFunction(k=>LeafGuild.motion()?.kind===k,role);await wait(450);await shot('work-'+kind);
    await t.waitForFunction(()=>!LeafGuild.motion());await wait(160);
    const frames=await read(()=>workFrames);
    assert(frames.length>=3&&frames[0]<.52&&frames.at(-1)>.60,job+' '+kind+' '+JSON.stringify(frames));
    console.log('MOTION',job,kind,frames.length,frames[0],frames.at(-1));
    const left=await read(role=>LeafLife.condition(role).left,role);
    const reward=await read(()=>document.getElementById('toast').textContent);
    assert(reward.includes('내구도 '+left+'/30'),reward);
    if(id===a&&kind===4)assert.notEqual(await read(()=>LeafGuild.log().at(-1).map===p.map),true,'길돌이 남은 다른 사냥터로 안내');
    console.log('FIELD',job,id,kind,JSON.stringify((await read(info)).life.wear),reward);
   }
  }
  const got=await read(info);assert.deepEqual(got.life.wear,{mine:2,gather:2,explore:2});
  assert.deepEqual(got.quests,['completed','ready','ready','ready']);assert.equal(got.gear[0],first.gear[0]+2);
  assert.equal(got.coins,first.coins+60);await go(market);
  for(let i=0;i<3;i++){await place(xs[i]-54);await conversation('finish-'+kinds[i]);await still()}
  const result=await read(info);assert.equal(result.coins,first.coins+660);
  assert.deepEqual(result.quests,['completed','completed','completed','completed']);await reload();
  const after=await read(info);assert.deepEqual(result.life,after.life);assert.equal(result.coins,after.coins);assert.deepEqual(result.gear,after.gear);
  assert.deepEqual(errors,[]);console.log('GUILD_PASS',job,JSON.stringify(after));
 }catch(e){console.error('GUILD_FAILURE',job,JSON.stringify(await read(info).catch(()=>null)));await shot('problem');throw e}
 finally{await t.close()}
}
(async()=>{
 const game=await require('./serve-game.cjs')();file=game.url;
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const job of process.argv.length>2?process.argv.slice(2):Object.keys(areas))await review(b,job)}
 finally{await b.close();game.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
