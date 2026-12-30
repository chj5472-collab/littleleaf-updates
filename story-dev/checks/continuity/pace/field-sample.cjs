'use strict';
// Stage an ordinary second job, spent stats, class weapon and earlier chapters.
// Once the player enters, use game keys only. No HP changes or clock control.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
let url;
const follow=process.env.FOLLOW_LEDGE==='1';
// GEAR_PAIR=1 tests complete sets 10 levels behind and at current tier.
// Reuse the equipment roll stream only during fixture setup. Restore the
// game's own randomness before saving the fixture or entering combat.
// FULL_58=1 GEAR_PAIR=1 FOLLOW_LEDGE=1 node field-sample.cjs mage 53
// Same ranks as rotation-58.cjs. Give the ultimate early priority and open druid with rain + sun.
// Direct setup, real-time field combat. 'cast' lists skills whose cooldown was observed.
const full=process.env.FULL_58==='1';
const allocation58={
 druid:[{druidLinkBeam:17,druidGarden:15,druidThorn:15,druidBond:15,druidRafflesia:9,druidRain:10,druidSun:5},
  ['druidRain','druidSun','druidWorldTree','druidThorn','druidRafflesia','druidLinkBeam']],
 qigong:[{qiWave:15,qiVolley:15,innerQi:10,qiVortex:12,qiCycle:10,energyPalm:15,qiDragon:9,spiritBomb:1},
  ['spiritBomb','qiVortex','qiVolley','qiWave','qiDragon','energyPalm']],
 darkKnight:[{crossfire:17,soulHarvest:15,abyssGrasp:9,shadowBlade:15,deathRoar:15,spectralCavalry:15},
  ['abyssJudgment','abyssGrasp','shadowBlade','crossfire','spectralCavalry','deathRoar']],
 shadowArcher:[{shadowEnchant:17,blackShade:15,spiralVolley:15,abyssPiercer:9,crowStrike:15,moonHunt:15},
  ['shadowLegion','shadowEnchant','spiralVolley','moonHunt','crowStrike','abyssPiercer']]
};

const pair=process.env.GEAR_PAIR==='1';
const span=pair?35:25; // game seconds, checked against wall time below
const output=path.resolve(process.env.OUTPUT);fs.mkdirSync(output,{recursive:true});
const plans={
 mage:['druid','staff',['lightningChain','druidLinkBeam','druidThorn','druidSun','druidRain','druidBond','fireball','wisdom','magicBolt']],
 archer:['shadowArcher','shortbow',['fanShot','shadowEnchant','spiralVolley','crowStrike','moonHunt','piercingShot','keenEye','twinShot']],
 warrior:['darkKnight','greatsword',['crossfire','shadowBlade','deathRoar','abyssGrasp','ironGuard','doubleAttack','vitality','earthQuake']],
 fighter:['qigong','handWrap',['energyPalm','qiWave','qiVolley','qiVortex','innerQi','fistChain','solidBody','skybreaker']]
};
function prep({job,second,weapon,level,c,skills,stage,profile}){
 if(!window.LeafPassage||!window.LeafPassageStory||Story.ids.passage_0==null)throw Error('GAME must include passage-story.js, passage.js and the integration hooks');
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='원정검수';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job:job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=level;p.secondJob=second;
 const j=p.story.journal;
 Object.assign(j.windhaven,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
 j.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};
 j.pilgrimage={};for(const k of LeafJobChapters.paths[job])j.pilgrimage[k]={step:13,count:0,seen:[]};
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon,armor:false};
 p.jobSkills={};
 initJobState();initializeStats();
 const spare=availableStats();
 p.stats[mainStat()]=(p.stats[mainStat()]||0)+Math.floor(spare*.72);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 if(profile){
  p.directKeys=true;
  for(const id of JOBS[p.job].skills)p.jobSkills[id]=JOB_SKILLS[id].max;
  for(const [id,n] of Object.entries(profile[0])){
   if(n>JOB_SKILLS[id].max||!advancementSkills().includes(id))throw Error('bad allocation '+id);
   p.jobSkills[id]=n;
  }
  skills=[]; // Bind all six together after granting the instructor skill.
 }else for(const id of skills){
  const def=JOB_SKILLS[id];if(!jobSkillIds().includes(id)||!def||def.min>level)continue;
  if(def.questOnly)continue;
  while((p.jobSkills[id]||0)<def.max){
   const next=(p.jobSkills[id]||0)+1;
   if(qiRequiredLevel(id,next)>p.level)break;
   const pts=advancementSkills().includes(id)?advancementPoints():jobPoints();
   if(!def.freeSP&&pts<1)break;
   p.jobSkills[id]=next;
  }
 }
 initJobState();initializeStats();p.hp=maxHP();p.mp=maxMP();p.potions=15;p.coins=700;
 p.map=Story.ids.windhaven;p.story.place='windhaven';
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,hp_potion:30,mp_potion:30},visited:{windhaven:true},until:{}};
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?stage:6,boss:i===c?0:1,first:i===c?0:300,last:i===c?0:315,clues:i===c&&stage!==3?[]:[0,1,2],patrols:true,response:i%2,posted:true}));
 j.finale={version:1,chapter:c,books,ended:false};
 books[c].first=LeafFinale.goal(c,1);
 loadMap(Story.ids['finale_'+c+'_0']);
 StoryLedger.session(p,0);

 const keys=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyL','KeyU','KeyV'];
 const ids=activeJobSkills(),hot={};
 let n=0;
 for(const id of skills){
  const i=ids.indexOf(id);if(!(i>=0&&p.jobSkills[id]>0)||n>=keys.length)continue;
  const key=keys[n++];placeOnKeyboard('job'+(i+1),key);hot[id]=key;
 }
 for(const [id,k] of [['basic','KeyX'],['jump','ArrowUp'],['potion','Digit1'],['supply_hp_potion','Digit2'],['supply_mp_potion','Digit3'],['talk','Space'],['pickup','KeyZ']])if(controlOnKey(k)!==id)placeOnKeyboard(id,k);
 for(const [key,id] of [['Digit2','hp_potion'],['Digit3','mp_potion']])assertKey(key,id);
 function assertKey(key,id){ if(controlOnKey(key)!==LeafConsumables.controlKey(id))throw Error('Cannot map '+id+' to '+key) }
 save();return {hot,ranks:{...p.jobSkills},keys:Object.entries(hot).map(([id,k])=>[id,k,controlOnKey(k),p.jobSkills[id]]),stats:p.stats,power:basicPower(),maxHP:maxHP(),maxMP:maxMP(),second:p.secondJob,sp:jobPoints(),sp2:advancementPoints()};
}

function view({c,hot,stage,level,follow,full}){
 const a=p.story.journal.finale.books[c];
 // Do not keep firing at enemies on the floor below after a dodge.
 const enemies=mobs.filter(v=>v.alive&&v.finale).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
 const here=follow&&enemies.find(v=>Math.abs(v.base-p.y)<30&&Math.abs(v.x-p.x)<445);
 const m=here||enemies.find(v=>v.base===GROUND)||(follow&&enemies[0]);
 let total=p.xp;for(let i=level;i<p.level;i++)total+=xpToNextLevel(i);
 const kills=a.trail?.[stage]||0,earned=Math.round(xpToNextLevel(MAPS[p.map].min)*.2)*(Number(kills>=20)+Number(kills>=40)+Number(a.step>stage));
 return {...(full?{usedCD:Object.keys(hot).filter(k=>jobCooldowns[k]>0),
   rain:p.secondJob==='druid'&&growthRain>0,flowers:p.secondJob==='druid'?druidGardenPlants.filter(s=>s.state==='flower'||s.shots>0).length:0}:{}),hits:huntRows,hpLeft:p.story.consumables.counts.hp_potion,mpLeft:p.story.consumables.counts.mp_potion,coins:p.coins,total,earned,kills,score:a.last,level:p.level,x:p.x,y:p.y,dir:p.dir,ground:GROUND,hp:p.hp,mp:p.mp,pots:p.potions,step:a.step,boss:a.boss,area:MAPS[p.map].storyId,
  skill:action?.kind,cool,paused:Story.paused,loading:window.leafLoading,seconds:time,
  drop:follow&&!here&&p.y<GROUND-5&&Math.abs(p.vy)<.01,
  m:m&&{x:m.x,y:m.y,base:m.base,hp:Math.ceil(m.hp),max:m.maxHP,phase:m.phase||0,avoid:m.warn&&m.warn.t<=.55&&m.warn.t>.07&&m.warn.zones.some(([x,r])=>Math.abs(x-p.x)<r+6),cue:m.warn?.k},
  actions:Object.keys(hot).filter(id=>p.jobSkills[id]>0&&!(jobCooldowns[id]>0)&&p.mp>=(JOB_SKILLS[id]?.mp||0)&&controlOnKey(hot[id])==='job'+(activeJobSkills().indexOf(id)+1))};
}
async function hunt(browser,job,c,stage,lag=0){
 const [second,weapon,skills]=plans[job],level=30+5*c+(stage===2?2:3),prefix=job+'-'+level+(pair?'-lag'+lag:''),errors=[],shots=new Set(),events=[],uses={},signals=new Set();
 const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.stack.slice(0,600)));
 const pause=ms=>page.waitForTimeout(ms),press=(k,d=38)=>page.keyboard.press(k,{delay:d});
 const shot=async k=>{if(shots.has(k))return;shots.add(k);await page.screenshot({path:path.join(output,prefix+'-'+k+'.jpg'),quality:77})};
 const load=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen,null,{timeout:40000});
 let state,last,build,startedAt,begin;
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:50000});await pause(580);
  const profile=full?allocation58[second]:null;
  if(full)assert(pair&&follow&&level===58&&profile,'Use FULL_58=1 GEAR_PAIR=1 FOLLOW_LEDGE=1 and field 53');
  build=await page.evaluate(prep,{job,second,weapon,c,skills,level,stage,profile});
  await load();
  if(full){
   const active=await page.evaluate(({second,order})=>{
    if(second!=='qigong'){
     const q=LeafCareerLab.ultimate();
     if(!q||!LeafCareerLab.grantUltimate(q.skill))throw Error('cannot grant '+second);
    }
    const hot={},keys=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH'];
    order.forEach((id,i)=>{placeOnKeyboard(keyboardControl(id),keys[i]);hot[id]=keys[i]});
    p.hp=maxHP();p.mp=maxMP();hud();if(!save())throw Error('save');
    return {hot,keys,ranks:{...p.jobSkills},sp:jobPoints(),sp2:advancementPoints()};
   },{second,order:profile[1]});
   Object.assign(build,active);
  }
  const {hot}=build;
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
  await page.waitForFunction(()=>document.getElementById('titleStart').offsetParent===null&&!document.getElementById('game').inert);
  assert.deepEqual(await page.evaluate(()=>[p.job,p.secondJob,p.level,!!Story.god,MAPS[p.map].storyId]),[job,second,level,false,'finale_'+c+'_0']);
  if(full)await page.evaluate(({profile,hot})=>{
   if(jobPoints()||advancementPoints()||availableStats())throw Error('unspent points');
   for(const id of JOBS[p.job].skills)if(p.jobSkills[id]!==JOB_SKILLS[id].max)throw Error('first rank '+id);
   for(const [id,n] of Object.entries(profile[0]))if(p.jobSkills[id]!==n)throw Error('second rank '+id);
   for(const id of profile[1])if(!(p.jobSkills[id]>0)||controlOnKey(hot[id])!==keyboardControl(id))throw Error('binding '+id);
  },{profile,hot});
  const kit=await page.evaluate(({pair,lag})=>{
   const F=LeafFirstJob,set=F.craftPool(p,p.level-lag),items=[];
   const prior=menuOpen,random=Math.random;
   try{
    if(pair){
     let seed=890675;
     Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    }
    for(const item of set){
     if(!['weapon','shirt','pants','hat','boots','gloves','cape'].includes(item.slot)||items.some(r=>r.slot===item.slot))continue;
     const row=F.craft(p,activeCharacterSlot,item.id);if(!row)throw Error('Craft failed '+item.id);
     menuOpen='inventory';
     if(!F.equip(p,activeCharacterSlot,item.slot,row.uid))throw Error('Equip failed '+item.id);
     menuOpen=prior;items.push({slot:item.slot,level:item.level,name:item.name,grade:LeafEquipment.gradeOf(row)});
    }
   }finally{if(pair)Math.random=random;menuOpen=prior}
   if(items.length!==7)throw Error('Need seven pieces for level '+p.level);
   p.hp=maxHP();p.mp=maxMP();save();hud();return {items,power:basicPower(),maxHP:maxHP(),maxMP:maxMP()}
  },{pair,lag});
  if(pair)assert(kit.items.every(item=>item.level===Math.floor((level-lag)/5)*5));
  Object.assign(build,kit);console.log('GEAR',prefix,JSON.stringify(kit));console.log('PLAN',prefix,JSON.stringify(build));
  await page.evaluate(({c,stage})=>{
   loadMap(Story.ids['finale_'+c+'_'+stage]);
 if(Story.god||p.invincible===true)throw Error('Invalid test conditions');
 // Observe final blows. Combat, spawns, drops and character rewards remain native.
 const credit=LeafFinale.killed;
 window.huntRows=[];
 LeafFinale.killed=function(m){
  const ok=!m.alive&&!m.paid;
  const r=credit.call(this,m);
  if(ok&&m.paid)huntRows.push({xp:Math.max(1,Math.round(m.xp*(m.echo?3:m.elite?1.65:1))),max:m.maxHP,echo:!!m.echo,elite:!!m.elite,y:m.base,at:time,playerY:p.y});
  return r;
 };
  },{c,stage:stage});
  await load();const read=()=>page.evaluate(view,{c,hot,stage,level,follow,full});
  state=await read();assert(state.m.max>0);
  assert(state.actions.length>0);const region=await page.evaluate(()=>({map:MAPS[p.map].name,role:mobs[0].role,name:mobs[0].name,base:mobs[0].maxHP,slots:mobs.length,min:MAPS[p.map].min}));
  assert.equal(region.min,level);assert.equal(state.step,stage);assert.equal(state.total,0);
  const cast=new Set();let rainSun=false,flowers=0;
  let potion=-5,attack=-5,jump=-5,hpLost=0,mpLost=0,cost=0;
  await page.keyboard.down('KeyZ');
  await shot('entry');
  state=await read();begin=state.seconds;startedAt=Date.now();
  while(state.step===stage&&state.seconds-begin<span){
   if(Date.now()-startedAt>90000)throw Error('Clock stalled');
   state=await read();if(state.step!==stage)break;if(!state.m&&state.hp>0&&state.area==="finale_"+c+"_"+stage){await pause(135);continue}
   if(state.hp<=0||!state.m)throw Error('Fight interrupted '+JSON.stringify(state));
   if(state.paused||state.loading){await pause(75);continue}
   if(full){
    for(const k of state.usedCD)cast.add(k);
    if(state.rain&&state.skill==='druidSun')rainSun=true;
    flowers=Math.max(flowers,state.flowers);
   }
   const m=state.m,dx=m.x-state.x,dir=dx>0?'ArrowRight':'ArrowLeft',ranged=job==='mage'||job==='archer',dist=Math.abs(dx);
   if(state.skill&&state.skill!==last?.skill)uses[state.skill]=(uses[state.skill]||0)+1;
   if(!last||m.phase!==last.m?.phase||events.length===0||state.seconds-events.at(-1).seconds>=3){events.push(state);if(m.phase)await shot('phase'+m.phase)}
   if(last){hpLost+=Math.max(0,last.hp-state.hp);mpLost+=Math.max(0,last.mp-state.mp)}
   last=state;
   if(m.cue!=null)signals.add(m.cue);
   if(state.seconds-potion>.48){
    const needHP=state.hp<build.maxHP*.68,needMP=state.mp<build.maxMP*.35;
    const key=needHP&&needMP&&state.pots?'Digit1':needHP&&state.hpLeft?'Digit2':needMP&&state.mpLeft?'Digit3':null;
    if(key){await press(key);potion=state.seconds}
   }
   if(state.drop&&!state.skill){await press('ArrowDown',105);await pause(92);continue}
   if(m.avoid&&state.y===state.ground&&state.seconds-jump>.62){await press('ArrowUp');jump=state.seconds}
   if(dist>(ranged?202:66)){
    await press(dir,Math.round(Math.min(245,Math.max(48,(dist-(ranged?154:41))*3))));continue
   }
   if(dx*state.dir<0&&!state.skill&&dist>8){await press(dir,60);continue}
   const id=full?state.actions.find(k=>k==='abyssGrasp'||k==='shadowBlade'||k==='moonHunt'?dist<330&&Math.abs(state.y-m.y)<135:true):state.actions[0];
   if(!state.skill&&state.cool<=0&&id&&state.seconds-attack>.36){await press(hot[id]);attack=state.seconds;await pause(70)}
   else await press('KeyX',122);
   await pause(45);
  }
  state=await read();await page.keyboard.up('KeyZ');assert.equal(state.area,'finale_'+c+'_'+stage);assert.equal(errors.length,0);
  const wall=(Date.now()-startedAt)/1000,hits=state.hits;
  assert(state.kills>0&&state.total>state.earned);
  assert.equal(hits.length,state.kills);
  if(pair)assert.equal(state.total-state.earned,hits.reduce((total,m)=>total+m.xp,0));assert.equal(state.step,stage);assert.equal(state.level,level);
  const taken=hits.reduce((n,m)=>n+m.max,0);
  const extras={elite:hits.filter(m=>m.elite&&!m.echo).length,echo:hits.filter(m=>m.echo).length,upper:hits.filter(m=>m.y<state.ground).length};
  cost=(15-state.pots)*8+(60-state.hpLeft-state.mpLeft)*10;
  console.log('SAMPLE',JSON.stringify({job,c,stage,region,taken,
   ...(full?{full:true,cast:[...cast],rainSun,flowers}:{}),
   ...(pair?{lag,gear:kit.items[0].level,power:kit.power,grades:kit.items.map(row=>row.grade),sp:build.sp,sp2:build.sp2}:{}),...(follow?{follow}:{}),...extras,start:level,hpLost,mpLost,hp:30-state.hpLeft,mp:30-state.mpLeft,coins:state.coins-700,cost,net:state.coins-700-cost,finalHP:state.hp,finalMP:state.mp,maxHP:build.maxHP,maxMP:build.maxMP,seconds:state.seconds-begin,wall,xp:state.total-state.earned,bonus:state.earned,kills:state.kills,points:state.score,level:state.level,mixed:15-state.pots,uses}));
  await shot('end');
 }catch(e){console.error('FAIL',prefix,e.stack,JSON.stringify(errors),JSON.stringify(state));await shot('stop').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(path.join(output,prefix+'.json'),JSON.stringify({job,level,c,build,state,events,errors,uses,signals:[...signals]},null,1));await page.close()}
}
(async()=>{
 const game=await require('../serve-game.cjs')();url=game.url;
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'],headless:true});
 const job=process.argv[2];assert(Object.hasOwn(plans,job));
 const keys=process.argv.length>3?process.argv.slice(3):full?['53']:pair?['33','53']:['12','13','32','33','52','53'];
 try{for(const key of keys){
  assert(/^[0-5][23]$/.test(key));
  if(pair)assert(+key[0]>=3);
  for(const lag of pair?(+key[0]===3?[10,0]:[0,10]):[0])await hunt(browser,job,+key[0],+key[1],lag);
  if(process.exitCode)break;
 }}finally{await browser.close();game.close()}
})();