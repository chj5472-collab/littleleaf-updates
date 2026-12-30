'use strict';
// From story-dev: CHROME=/chromium GAME=/assembled OUTPUT=/scratch node checks/continuity/pace/centre-lane.cjs
// Optionally select JOBS=mage,archer and identify the build using SAMPLE_BUILD=buildname.
// JOBS also accepts advancement IDs. LANE_SEC is game time in seconds (30 to 116). Stage stats, crafted gear and earlier chapters.
// Once the player enters, use game keys only. No HP changes or clock control.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
let url;
// LANE_FOLLOW=1 redirects attacks to the current ledge after a dash,
// descending with the regular down key once no nearby target is left.
const follow=process.env.LANE_FOLLOW==='1';
// Optional experiment. Only the order of ready hotbar keys changes, after
// allocating the exact same SP and equipment in each profile.
const priority=process.env.LANE_ORDER?.split(',').filter(Boolean)||[];
// LANE_RING=1 compares the old ellipse to the actual contact decision
// on the very same mobs and ticks. The observer never applies damage.
const ring=process.env.LANE_RING==='1';
const audit=ring||process.env.LANE_AUDIT==='1';
const span=Number(process.env.LANE_SEC||116);
assert(Number.isFinite(span)&&span>=30&&span<=116); // game seconds, checked against wall time below
assert(process.env.OUTPUT&&process.env.CHROME&&process.env.GAME);
const output=path.resolve(process.env.OUTPUT);fs.mkdirSync(output,{recursive:true});
const chosen=(process.env.JOBS||'warrior,mage,archer,fighter').split(',');
const plans={
 mage:['druid','staff',['lightningChain','druidLinkBeam','druidThorn','druidSun','druidRain','druidBond','fireball','wisdom','magicBolt']],
 archer:['shadowArcher','shortbow',['fanShot','shadowEnchant','spiralVolley','crowStrike','moonHunt','piercingShot','keenEye','twinShot']],
 warrior:['darkKnight','greatsword',['crossfire','shadowBlade','deathRoar','abyssGrasp','ironGuard','doubleAttack','vitality','earthQuake']],
 fighter:['qigong','handWrap',['energyPalm','qiWave','qiVolley','qiVortex','innerQi','fistChain','solidBody','skybreaker']]
};
function prep({job,second,weapon,level,c,skills,stage}){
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

 const first=JOBS[p.job].skills;
 if(first.length!==6||jobBudget()!==60||first.some(id=>JOB_SKILLS[id].max!==10))throw Error('check rank caps '+JSON.stringify(first));
 for(const id of first)p.jobSkills[id]=10;
 for(const id of skills){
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

function view({c,hot,stage,level,follow,finish,audit}){
 const a=p.story.journal.finale.books[c];
 // Do not keep firing at enemies on the floor below after a dodge.
 const enemies=mobs.filter(v=>v.alive&&v.finale).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
 const here=follow&&enemies.find(v=>Math.abs(v.base-p.y)<30&&Math.abs(v.x-p.x)<445);
 const m=here||enemies.find(v=>v.base===GROUND)||(follow&&enemies[0]);
 let total=p.xp;for(let i=level;i<p.level;i++)total+=xpToNextLevel(i);
 const kills=a.trail?.[stage]||0,earned=Math.round(xpToNextLevel(MAPS[p.map].min)*.2)*(Number(kills>=20)+Number(kills>=40)+Number(a.step>stage));
 return {paid:huntRows.length,nativeXP:huntRows.reduce((n,m)=>n+m.xp,0),hits:finish?huntRows:null,profile:finish&&audit?contactLog:null,ring:finish&&window.ringReport||null,hpLeft:p.story.consumables.counts.hp_potion,mpLeft:p.story.consumables.counts.mp_potion,coins:p.coins,total,earned,kills,score:a.last,level:p.level,x:p.x,y:p.y,dir:p.dir,ground:GROUND,hp:p.hp,mp:p.mp,pots:p.potions,step:a.step,boss:a.boss,area:MAPS[p.map].storyId,
  skill:action?.kind,cool,paused:Story.paused,loading:window.leafLoading,seconds:time,
  drop:follow&&!here&&p.y<GROUND-5&&Math.abs(p.vy)<.01,
  m:m&&{x:m.x,y:m.y,base:m.base,hp:Math.ceil(m.hp),max:m.maxHP,phase:m.phase||0,avoid:m.warn&&m.warn.t<=.55&&m.warn.t>.07&&m.warn.zones.some(([x,r])=>Math.abs(x-p.x)<r+6),cue:m.warn?.k},
  actions:Object.keys(hot).filter(id=>p.jobSkills[id]>0&&!(jobCooldowns[id]>0)&&p.mp>=(JOB_SKILLS[id]?.mp||0)&&controlOnKey(hot[id])==='job'+(activeJobSkills().indexOf(id)+1))};
}
// A short matched sample for each selected career. Use the same seven-piece kit.
const careers=require('../battle-loadouts.cjs');
async function hunt(browser,role,c,stage){
 const [job,second,weapon,skills]=Object.hasOwn(careers,role)?[careers[role][0],role,...careers[role].slice(1)]:[role,...plans[role]];
 const level=30+5*c+(stage===2?2:3),prefix=role+'-'+level,errors=[],shots=new Set(),events=[],uses={},signals=new Set();
 const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.stack.slice(0,600)));
 const pause=ms=>page.waitForTimeout(ms),press=(k,d=38)=>page.keyboard.press(k,{delay:d});
 const shot=async k=>{if(shots.has(k))return;shots.add(k);await page.screenshot({path:path.join(output,prefix+'-'+k+'.jpg'),quality:77})};
 const load=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen,null,{timeout:40000});
 let state,last,build,startedAt,begin;
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:50000});await pause(580);
  build=await page.evaluate(prep,{job,second,weapon,c,skills,level,stage});const {hot}=build;
  await load();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
  await page.waitForFunction(()=>document.getElementById('titleStart').offsetParent===null&&!document.getElementById('game').inert);
  assert.deepEqual(await page.evaluate(()=>[p.job,p.secondJob,p.level,!!Story.god,MAPS[p.map].storyId]),[job,second,level,false,'finale_'+c+'_0']);
  const firstRanks=await page.evaluate(()=>JOBS[p.job].skills.map(id=>[id,p.jobSkills[id],JOB_SKILLS[id].max,firstPower(id)]));
  assert.equal(firstRanks.length,6);assert.equal(build.sp,0);
  assert(firstRanks.every(([id,r,cap])=>r===10&&cap===10),JSON.stringify(firstRanks));
  Object.assign(build,{firstRanks});
  const kit=await page.evaluate(()=>{
   const F=LeafFirstJob,set=F.craftPool(p,p.level),items=[];
   const prior=menuOpen;
   try{
    for(const item of set){
     if(!['weapon','shirt','pants','hat','boots','gloves','cape'].includes(item.slot)||items.some(r=>r.slot===item.slot))continue;
     const row=F.craft(p,activeCharacterSlot,item.id);if(!row)throw Error('Craft failed '+item.id);
     menuOpen='inventory';
     if(!F.equip(p,activeCharacterSlot,item.slot,row.uid))throw Error('Equip failed '+item.id);
     menuOpen=prior;items.push({slot:item.slot,name:item.name,grade:LeafEquipment.gradeOf(row)});
    }
   }finally{menuOpen=prior}
   if(items.length!==7)throw Error('Need seven pieces for level '+p.level);
   p.hp=maxHP();p.mp=maxMP();save();hud();return {items,power:basicPower(),maxHP:maxHP(),maxMP:maxMP()}
  });
  Object.assign(build,kit);console.log('GEAR',prefix,JSON.stringify(kit));console.log('PLAN',prefix,JSON.stringify(build));
  if(audit)await page.evaluate(()=>{
   window.contactLog={};
   const deal=damageMob,cast=castJobSkill;
   const row=id=>contactLog[id]??={attempt:0,trigger:0,hits:0,upper:0,damage:0,lastHits:0};
   castJobSkill=function(id,...args){
    row(id).attempt++;
    const result=cast.call(this,id,...args);
    if(result)row(id).trigger++;
    return result;
   };
   damageMob=function(m,id,...args){
    const before=m.hp,live=m.alive,above=m.base<GROUND;
    const result=deal.call(this,m,id,...args);
    if(live&&before>m.hp){
     const r=row(id);r.hits++;r.upper+=Number(above);
     r.damage+=before-Math.max(0,m.hp);r.lastHits+=Number(!m.alive);
    }
    return result;
   }
  });
  if(ring&&second==='bladeDancer')await page.evaluate(()=>{
   const report=window.ringReport={hits:0,shared:0,outside:0,gaps:0,upper:0,lower:0,maxPerEnemy:0,examples:[]};
   const touches=bladeRingTouches,tick=tickBladeRing;
   let active=null;
   const casts=new WeakMap();
   tickBladeRing=function(cast){
    const saved=active;active=cast;
    try{return tick.call(this,cast)}finally{active=saved}
   };
   bladeRingTouches=function(rows,m,scale){
    const now=touches.call(this,rows,m,scale);
    if(!active)return now;
    const h=monsterHitHeight(m),k=.85*fieldArtScale.player,cy=p.y+bladeRingCenterY*k;
    const u=Math.max(0,Math.abs(m.x-p.x)-monsterHitHalfWidth(m,h))/(bladeRingWidth*.5*k);
    const v=Math.max(0,m.y-h-cy,cy-m.y)/(bladeRingHeight*.27*k);
    const old=u*u+v*v<=1;
    if(now){
     if(!casts.has(active))casts.set(active,new WeakMap());
     const targets=casts.get(active);
     if(!targets.has(m))targets.set(m,new Set());
     const marks=targets.get(m);
     if(marks.has(active.ticks)||active.ticks>50||active.ticks<1)throw Error('duplicate or invalid contact');
     marks.add(active.ticks);report.maxPerEnemy=Math.max(report.maxPerEnemy,marks.size);
     report.hits++;
     if(old)report.shared++;
     else{
      report.outside++;
      const difference=m.y-p.y;
      if(difference<-100)report.upper++;
      if(difference>100)report.lower++;
      if(report.examples.length<10)report.examples.push([active.ticks,Math.round(m.x-p.x),Math.round(difference)]);
     }
    }else if(old)report.gaps++;
    return now;
   };
  });
  const order=priority.filter(id=>hot[id]);
  if(priority.length)assert(order.length,second+' no matching skill to prioritize');
  await page.evaluate(({c,stage})=>{
   loadMap(Story.ids['finale_'+c+'_'+stage]);
 if(Story.god||p.invincible===true)throw Error('Invalid test conditions');
 // Observe final blows. Combat, spawns, drops and character rewards remain native.
 const credit=LeafFinale.killed;
 window.huntRows=[];
 LeafFinale.killed=function(m){
  const ok=!m.alive&&!m.paid;
  const r=credit.call(this,m);
  if(ok&&m.paid)huntRows.push({xp:Math.round(m.xp*(m.echo?3:m.elite?1.65:1)),max:m.maxHP,echo:!!m.echo,elite:!!m.elite,y:m.base,at:time,playerY:p.y});
  return r;
 };
  },{c,stage:stage});
  await load();const read=(finish=false)=>page.evaluate(view,{c,hot,stage,level,follow,finish,audit});
  state=await read();assert(state.m.max>0);
  assert(state.actions.length>0);const region=await page.evaluate(()=>({map:MAPS[p.map].name,role:mobs[0].role,name:mobs[0].name,base:mobs[0].maxHP,slots:mobs.length,min:MAPS[p.map].min}));
  assert.equal(region.min,level);
  const thresholds=await page.evaluate(()=>[xpToNextLevel(58),xpToNextLevel(59),LeafFinale.goal(5,3)]);
  assert.deepEqual(thresholds,[8275,8450,190]);Object.assign(build,{thresholds});assert.equal(state.step,stage);assert.equal(state.total,0);
  let potion=-5,attack=-5,jump=-5,hpLost=0,mpLost=0,cost=0;
  await page.keyboard.down('KeyZ');
  await shot('entry');
  state=await read();begin=state.seconds;startedAt=Date.now();
  let interval=0;const trace=[];
  while(state.level<60&&state.seconds-begin<span){
   if(state.seconds-begin>=interval){
    console.log('TRACE',JSON.stringify({job,sec:+(state.seconds-begin).toFixed(1),wall:+((Date.now()-startedAt)/1000).toFixed(1),level:state.level,kills:state.kills,total:state.total,bonus:state.earned,xp:state.nativeXP,hp:state.hp,mp:state.mp,pot:[state.hpLeft,state.mpLeft,state.pots],x:Math.round(state.x),y:Math.round(state.y),target:Math.round(state.m?.x)}));interval+=15;
   }
   if(Date.now()-startedAt>520000)throw Error('Clock stalled');
   state=await read();if(state.level>=60||state.seconds-begin>=span)break;if(!state.m&&state.hp>0&&state.area==="finale_"+c+"_"+stage){await pause(135);continue}
   if(state.hp<=0||!state.m)throw Error('Fight interrupted '+JSON.stringify(state));
   if(state.paused||state.loading){await pause(75);continue}
   const m=state.m,dx=m.x-state.x,dir=dx>0?'ArrowRight':'ArrowLeft',ranged=job==='mage'||job==='archer',dist=Math.abs(dx);
   if(state.skill&&state.skill!==last?.skill)uses[state.skill]=(uses[state.skill]||0)+1;
   if(!last||m.phase!==last.m?.phase||events.length===0||state.seconds-events.at(-1).seconds>=3){events.push(state);if(m.phase)await shot('phase'+m.phase)}
   if(last){hpLost+=Math.max(0,last.hp-state.hp);mpLost+=Math.max(0,last.mp-state.mp)}
   last=state;
   if(ring&&state.skill==='bladeRing'&&uses.bladeRing<=3)await shot('ring'+uses.bladeRing);
   if(m.cue!=null)signals.add(m.cue);
   if(state.seconds-potion>.48){
    const needHP=state.hp<build.maxHP*.68,needMP=state.mp<build.maxMP*.35;
    const key=needHP&&needMP&&state.pots?'Digit1':needHP&&state.hpLeft?'Digit2':needMP&&state.mpLeft?'Digit3':null;
    if(key){await press(key);potion=state.seconds}
   }
   // Constant centre-lane patrol. Start at the ordinary western gate.
   // From t=8s, sweep the same 800px ground corridor every 27 seconds.
   // Steer back at 92px deviation. Do not follow a random foe onto a ledge.
   const elapsed=state.seconds-begin,u=Math.max(0,elapsed-8)%27/27;
   const desired=elapsed<8?220+elapsed*(1460-220)/8:1460+800*(1-Math.abs(2*u-1));
   const delta=desired-state.x;
   if(!trace.length||elapsed-trace.at(-1)[0]>=.5)trace.push([elapsed,state.x,state.y,desired,state.kills]);
   build.trace=trace;
   if(state.drop&&!state.skill){await press('ArrowDown',105);await pause(92);continue}
   const ledge=follow&&state.y<state.ground-5&&Math.abs(m.base-state.y)<30;
   if(Math.abs(delta)>92&&!(ledge&&dist<=165)){
    await press(delta>0?'ArrowRight':'ArrowLeft',Math.round(Math.min(248,Math.max(64,Math.abs(delta)*3.1))));continue;
   }
   if(dist>66&&(Math.abs(m.x-desired)<106||ledge&&dist>165)){
    await press(dir,Math.round(Math.min(195,Math.max(45,(dist-41)*3))));continue;
   }
   if(dist>165){await press(delta>0?'ArrowRight':'ArrowLeft',76);continue;}
   if(dx*state.dir<0&&!state.skill&&dist>8){await press(dir,60);continue}
   const id=order.find(id=>state.actions.includes(id))||state.actions[0];
   if(!state.skill&&state.cool<=0&&id&&state.seconds-attack>.36){await press(hot[id]);attack=state.seconds;await pause(70)}
   else await press('KeyX',122);
   await pause(45);
  }
  // Capture kills, XP and skill contacts in the same frame. A delayed
  // projectile can hit between a key release and a second evaluation.
  state=await read(true);await page.keyboard.up('KeyZ');assert.equal(state.area,'finale_'+c+'_'+stage);assert.equal(errors.length,0);
  const wall=(Date.now()-startedAt)/1000,hits=state.hits;
  assert(state.kills>0&&state.total>state.earned);
  assert.equal(hits.length,state.kills);assert(state.step===stage||state.step===4);assert(state.seconds-begin<=120);assert(state.level>=level&&state.level<=60);
  if(state.level<60)assert.equal(state.total-state.earned,state.nativeXP);
  assert(state.level===60||state.seconds-begin>=span);
  const taken=hits.reduce((n,m)=>n+m.max,0);
  const extras={elite:hits.filter(m=>m.elite&&!m.echo).length,echo:hits.filter(m=>m.echo).length,upper:hits.filter(m=>m.y<state.ground).length};
  cost=(15-state.pots)*8+(60-state.hpLeft-state.mpLeft)*10;
  const sample={job,second,c,stage,region,taken,...(follow?{follow}:{}),...extras,start:level,hpLost,mpLost,hp:30-state.hpLeft,mp:30-state.mpLeft,coins:state.coins-700,cost,net:state.coins-700-cost,finalHP:state.hp,finalMP:state.mp,maxHP:build.maxHP,maxMP:build.maxMP,seconds:state.seconds-begin,wall,xp:state.nativeXP,total:state.total,bonus:state.total-state.nativeXP,kills:state.kills,points:state.score,level:state.level,mixed:15-state.pots,uses};
  if(order.length)sample.order=order;
  if(audit){
   sample.power=build.power;sample.items=build.items;
   if(state.ring){
    const r=sample.ring=state.ring;
    assert.equal(r.shared+r.outside,r.hits);
    assert(r.hits>0&&r.outside>0&&r.maxPerEnemy<=50);
   }
   sample.profile=state.profile;
   for(const row of Object.values(sample.profile))row.damage=Math.round(row.damage);
  }
  fs.writeFileSync(path.join(output,prefix+'-sample.json'),JSON.stringify({...sample,build:process.env.SAMPLE_BUILD||path.basename(process.env.GAME)}));
  console.log('SAMPLE',JSON.stringify(sample));
  await shot('end');
 }catch(e){console.error('FAIL',prefix,e.stack,JSON.stringify(errors),JSON.stringify(state));await shot('stop').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(path.join(output,prefix+'.json'),JSON.stringify({job,level,c,build,state,events,errors,uses,signals:[...signals]},null,1));await page.close()}
}
(async()=>{
 const game=await require(process.cwd()+'/checks/continuity/serve-game.cjs')();url=game.url;
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disk-cache-size=1048576','--media-cache-size=1048576','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-accelerated-2d-canvas','--disable-gpu','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'],headless:true});
 try{for(const job of chosen){assert(Object.hasOwn(plans,job)||Object.hasOwn(careers,job));await hunt(browser,job,5,3)}}finally{await browser.close();game.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
