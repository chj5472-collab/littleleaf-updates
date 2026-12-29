'use strict';
// Stage an ordinary second job, spent stats, class weapon and earlier chapters.
// Once the player enters, use game keys only. No HP changes or clock control.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const output=path.resolve(process.env.BATTLE_OUT||path.join(__dirname,'proof'));fs.mkdirSync(output,{recursive:true});
const plans={
 darkKnight:['warrior','greatsword',['crossfire','shadowBlade','deathRoar','abyssGrasp','ironGuard','doubleAttack','vitality','earthQuake']],
 druid:['mage','staff',['lightningChain','druidLinkBeam','druidThorn','druidSun','druidRain','druidBond','fireball','wisdom','magicBolt']],
 shadowArcher:['archer','shortbow',['fanShot','shadowEnchant','spiralVolley','crowStrike','moonHunt','piercingShot','keenEye','twinShot']],
 qigong:['fighter','handWrap',['energyPalm','qiWave','qiVolley','qiVortex','innerQi','fistChain','solidBody','skybreaker']],
 "paladin": [
  "warrior",
  "swordShield",
  [
   "holySword",
   "holyShard",
   "holyShield",
   "holyOrb",
   "gungnir",
   "holyRevelation",
   "doubleAttack",
   "ironGuard",
   "vitality",
   "earthQuake"
  ]
 ],
 "bladeDancer": [
  "warrior",
  "dualBlades",
  [
   "bladeFlurry",
   "bladeRhythm",
   "bladeRing",
   "bladeStep",
   "moonGlaive",
   "spiralDash",
   "doubleAttack",
   "ironGuard",
   "vitality",
   "earthQuake"
  ]
 ],
 "elementalMaster": [
  "mage",
  "distanceStaff",
  [
   "lightningChain",
   "elementBurst",
   "seasonCrown",
   "emberBloom",
   "glacierRain",
   "earthBarrage",
   "lightningJudgment",
   "wisdom",
   "fireball",
   "magicBolt"
  ]
 ],
 "scholar": [
  "mage",
  "broom",
  [
   "lightningChain",
   "constellation",
   "scholarFairy",
   "meteorChalk",
   "giantStar",
   "tailStar",
   "starWhale",
   "wisdom",
   "fireball",
   "magicBolt"
  ]
 ],
 "yokai": [
  "mage",
  "orb",
  [
   "lightningChain",
   "foxSummon",
   "yokaiBond",
   "goblinSummon",
   "inkScroll",
   "kamaitachi",
   "crowSummon",
   "samgwi",
   "wisdom",
   "fireball",
   "magicBolt"
  ]
 ],
 "heavyArcher": [
  "archer",
  "longbow",
  [
   "fanShot",
   "fiveVolley",
   "bombArrow",
   "lockOn",
   "skyBomb",
   "fragmentBloom",
   "chargeShot",
   "piercingShot",
   "keenEye",
   "twinShot"
  ]
 ],
 "mechanic": [
  "archer",
  "crossbow",
  [
   "fanShot",
   "machineMastery",
   "laserArm",
   "clockNest",
   "steamWalker",
   "airship",
   "royalTitan",
   "piercingShot",
   "keenEye",
   "twinShot"
  ]
 ],
 "wildcard": [
  "fighter",
  "leatherFist",
  [
   "cardTempo",
   "cardOrbit",
   "cardSnap",
   "cardSpin",
   "cardCyclone",
   "hiddenHand",
   "deadHand",
   "fistChain",
   "solidBody",
   "skybreaker"
  ]
 ],
 "breaker": [
  "fighter",
  "ironFist",
  [
   "deadBolt",
   "pistonDrive",
   "groundUpper",
   "homingMissile",
   "impactLoad",
   "redline",
   "ironGrab",
   "fistChain",
   "solidBody",
   "skybreaker"
  ]
 ]
};
function prep({job,second,weapon,level,c,skills,moving}){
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
 initJobState();initializeStats();p.hp=maxHP();p.mp=maxMP();p.potions=0;p.coins=700;
 p.map=Story.ids.windhaven;p.story.place='windhaven';
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,hp_potion:22,mp_potion:30},visited:{windhaven:true},until:{}};
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?(moving?3:4):6,boss:i===c?0:1,first:300,last:moving&&i===c?0:315,clues:[0,1,2],patrols:true,response:i%2,posted:true}));
 j.finale={version:1,chapter:c,books,ended:false};
 loadMap(Story.ids['finale_'+c+(moving?'_3':'_4')]);
 StoryLedger.session(p,0);
 const keys=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyL','KeyU','KeyV'];
 const ids=activeJobSkills(),hot={};
 let n=0;
 for(const id of skills){
  const i=ids.indexOf(id);if(!(i>=0&&p.jobSkills[id]>0)||n>=keys.length)continue;
  if(moving){const k=bindings['job'+(i+1)];if(k)hot[id]=k;continue}
  const key=keys[n++];placeOnKeyboard('job'+(i+1),key);hot[id]=key;
 }
 for(const [id,k] of [['basic','KeyX'],['jump','ArrowUp'],['potion','Digit1'],['supply_hp_potion','Digit2'],['supply_mp_potion','Digit3'],['talk','Space'],['pickup','KeyZ']])if(controlOnKey(k)!==id)placeOnKeyboard(id,k);
 save();return {hot,keys:Object.entries(hot).map(([id,k])=>[id,k,controlOnKey(k),p.jobSkills[id]]),stats:p.stats,power:basicPower(),maxHP:maxHP(),maxMP:maxMP(),second:p.secondJob,sp:jobPoints(),sp2:advancementPoints()};
}

function view({c,hot}){
 const a=p.story.journal.finale.books[c],m=mobs.find(v=>v.finaleBoss&&v.alive);
 return {hpLeft:p.story.consumables.counts.hp_potion,mpLeft:p.story.consumables.counts.mp_potion,x:p.x,y:p.y,dir:p.dir,ground:GROUND,hp:p.hp,mp:p.mp,pots:p.potions,step:a.step,boss:a.boss,area:MAPS[p.map].storyId,
  skill:action?.kind,cool,paused:Story.paused,loading:window.leafLoading,seconds:time,
  m:m&&{x:m.x,hp:Math.ceil(m.hp),max:m.maxHP,phase:m.phase||0,avoid:m.warn&&m.warn.t<=.55&&m.warn.t>.07&&m.warn.zones.some(([x,r])=>Math.abs(x-p.x)<r+6),cue:m.warn?.k},
  actions:Object.keys(hot).filter(id=>p.jobSkills[id]>0&&!(jobCooldowns[id]>0)&&p.mp>=(JOB_SKILLS[id]?.mp||0)&&controlOnKey(hot[id])==='job'+(activeJobSkills().indexOf(id)+1))};
}
async function fieldTest(page,second,build,shot,errors){
 const id=plans[second][0]==='archer'?'fanShot':'lightningChain',key=build.hot[id];
 const now=()=>page.evaluate(()=>({x:p.x,y:p.y,ground:GROUND,t:time,hp:p.hp,mp:p.mp}));
 await page.waitForFunction(()=>mobs.filter(m=>m.alive&&m.finale).length>=5&&!Story.paused&&!action);
 const about=await page.evaluate(({id,key})=>{
   const f=MAPS[p.map];
   const obs=window.__moved={casts:[]},ids=new Map();
   const dmg=damageMob,skill=castJobSkill;
   const frame=()=>({x:Math.round(p.x),y:Math.round(p.y),ms:Math.round(time*1000)});
   damageMob=function(m,kind,...rest){
    const hp=m.hp,alive=m.alive;
    const r=dmg.call(this,m,kind,...rest);
    if(kind===id&&alive&&hp>m.hp){
     if(!ids.has(m))ids.set(m,ids.size);
     const hits=obs.casts.at(-1).hits;
     hits.push({...frame(),target:ids.get(m),before:hp,after:m.hp,at:[Math.round(m.x),Math.round(m.y)]});
    }
    return r;
   };
   castJobSkill=function(k,...args){
    const pos=frame(),mp=p.mp,out=skill.call(this,k,...args);
    if(k===id&&mp>p.mp)obs.casts.push({...pos,cost:mp-p.mp,hits:[]});
    return out;
   };
   return {level:p.level,map:f.storyId,area:f.name,second:p.secondJob,weapon:p.equipment.weapon,id,rank:p.jobSkills[id],key,ctrl:controlOnKey(key),mobCount:mobs.filter(m=>m.alive&&m.finale).length};
 },{id,key});
 assert.equal(key,about.id==='fanShot'?'KeyR':'KeyG');assert.equal(about.level,59);assert.equal(about.rank,5);
 const initial=await now();
 const all=[];
 for(let i=0;i<3;i++){
  await page.waitForFunction(id=>!(jobCooldowns[id]>0)&&!action&&!Story.paused,id,{timeout:22000});
  const start=await now(),arrow=start.x>2350?'ArrowLeft':'ArrowRight';
  await page.keyboard.down(arrow);
  await page.waitForFunction(x=>Math.abs(p.x-x)>90,start.x,{timeout:6000});
  await page.keyboard.press('ArrowUp',{delay:30});
  await page.waitForFunction(y=>p.y<y-26,start.y,{timeout:3000});
  const mid=await now();
  await page.keyboard.press(key,{delay:36});
  await page.waitForFunction(i=>window.__moved.casts.length>i,i,{timeout:4000});
  await page.waitForFunction(i=>time*1000-__moved.casts[i].ms>390,i);
  await shot('air'+i);await page.keyboard.up(arrow);
  await page.waitForFunction(i=>time*1000-__moved.casts[i].ms>1450,i);
  const cast=await page.evaluate(i=>__moved.casts[i],i);
  all.push({start,mid,cast});console.log('SHOT',second,JSON.stringify(cast));
  assert(cast.y<start.y-15);assert(Math.abs(cast.x-start.x)>75);
  assert(cast.cost>0&&cast.cost<=18);
  assert.equal(new Set(cast.hits.map(h=>h.target)).size,cast.hits.length);
  assert(cast.hits.length<=(id==='fanShot'?5:6));
  if(cast.hits.length>=2)break;
 }
 fs.writeFileSync(path.join(output,second+'-moving.json'),JSON.stringify({about,initial,all,errors},null,1));
 assert(all.some(s=>s.cast.hits.length>=2),'No multi hit');
 assert.deepEqual(errors,[]);
 console.log('PASS',second,about.area,about.weapon,id,all.at(-1).cast.hits.length);
}

async function duel(browser,second,c){
 const moving=process.env.MOVING==='1';
 const [job,weapon,skills]=plans[second],level=moving?59:35+5*c,prefix=second+'-'+level,errors=[],shots=new Set(),events=[],uses={},signals=new Set();
 const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.stack.slice(0,600)));
 const pause=ms=>page.waitForTimeout(ms),press=(k,d=38)=>page.keyboard.press(k,{delay:d});
 const shot=async k=>{if(shots.has(k))return;shots.add(k);await page.screenshot({path:path.join(output,prefix+'-'+k+'.jpg'),quality:77})};
 const load=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen,null,{timeout:40000});
 let state,last,build,startedAt,begin;
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:50000});await pause(580);
  build=await page.evaluate(prep,{job,second,weapon,c,skills,level,moving});const {hot}=build;
  await load();const kit=await page.evaluate(()=>{
   const F=LeafFirstJob,set=F.craftPool(p,55),items=[];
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
   if(!items.length)throw Error('No level 55 recipes');
   p.hp=maxHP();p.mp=maxMP();save();hud();return {items,power:basicPower(),maxHP:maxHP(),maxMP:maxMP()}
  });
  Object.assign(build,kit);console.log('GEAR',prefix,JSON.stringify(kit));console.log('PLAN',prefix,JSON.stringify(build));
  // Leave the setup screen the same way a player does. Verify the
  // real slot brought the gear and shortcuts back before combat.
  await page.reload({waitUntil:'domcontentloaded'});await pause(650);
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
  await page.waitForFunction(()=>!document.getElementById('titleStart').getClientRects().length);
  const restored=await page.evaluate(()=>({second:p.secondJob,area:MAPS[p.map].storyId,count:Object.keys(LeafFirstJob.load(p).items).length}));
  assert.equal(restored.second,second);assert.equal(restored.count,7);
  assert.equal(restored.area,'finale_'+c+(moving?'_3':'_4'));
  if(moving){await fieldTest(page,second,build,shot,errors);return}
  const read=()=>page.evaluate(view,{c,hot});
  state=await read();assert.equal(build.second,second);assert.equal(kit.items.length,7);assert.equal(state.m.max,[21000,33000,50000,71000,98000,152000][c]);
  assert(state.actions.length>0);begin=state.seconds;startedAt=Date.now();
  let potion=-5,attack=-5,jump=-5;
  await shot('entry');
  const misses={},blocked={};let prefer=0,reported=0;
  while(state.step===4){
   state=await read();if(state.step===5)break;
   if(state.hp<=0||!state.m||state.seconds-begin>245||Date.now()-startedAt>545000)throw Error('Fight interrupted '+JSON.stringify(state));
   if(state.paused||state.loading){await pause(75);continue}
   const m=state.m,dx=m.x-state.x,dir=dx>0?'ArrowRight':'ArrowLeft',ranged=job==='mage'||job==='archer',dist=Math.abs(dx);
   if(state.skill&&state.skill!==last?.skill)uses[state.skill]=(uses[state.skill]||0)+1;
   if(!last||m.phase!==last.m.phase||events.length===0||state.seconds-events.at(-1).seconds>=3){events.push(state);if(m.phase)await shot('phase'+m.phase)}
   last=state;
   if(m.cue!=null)signals.add(m.cue);
   if(state.seconds-potion>.48){
    const key=state.hp<build.maxHP*.68&&state.hpLeft?'Digit2':state.mp<build.maxMP*.35&&state.mpLeft?'Digit3':null;
    if(key){await press(key);potion=state.seconds}
   }
   if(m.avoid&&state.y===state.ground&&state.seconds-jump>.62){await press('ArrowUp');jump=state.seconds}
   if(dist>(ranged?202:66)){
    await press(dir,Math.round(Math.min(245,Math.max(48,(dist-(ranged?154:41))*3))));continue
   }
   if(dx*state.dir<0&&!state.skill&&dist>8){await press(dir,60);continue}
   if(state.seconds-reported>18){console.log('CHECK',Math.round(state.seconds),state.m.hp,state.mp,JSON.stringify(uses),JSON.stringify(misses));reported=state.seconds}
   // Do not hold basic during a skill's recovery. Rotate ready skills to
   // avoid waiting on a special resource not reflected in cooldowns.
   if(state.skill||state.cool>0){await pause(40);continue}
   const list=Object.keys(hot).filter(k=>second!=='heavyArcher'||process.env.ARCHERY!=='economy'||!['skyBomb','lockOn','chargeShot'].includes(k));
   const id=[...list.slice(prefer),...list.slice(0,prefer)].find(x=>state.actions.includes(x)&&!(blocked[x]>state.seconds));
   if(id&&state.seconds-attack>.18){
    prefer=(list.indexOf(id)+1)%list.length;
    if(id==='chargeShot'&&process.env.ARCHERY==='steady'){
     await page.keyboard.down(hot[id]);
     try{await page.waitForFunction(()=>!action||action.kind!=='chargeShot'||action.elapsed>1.55,null,{timeout:6000})}
     finally{await page.keyboard.up(hot[id])}
    }else await press(hot[id]);
    attack=state.seconds;await pause(85);
    const after=await read();
    if(!after.skill&&after.mp>=state.mp&&after.actions.includes(id)){
     misses[id]=(misses[id]||0)+1;blocked[id]=state.seconds+2.2;
    }
   }else await press('KeyX',55);
   await pause(45);
  }
  assert(Number.isInteger(state.hpLeft)&&Number.isInteger(state.mpLeft));assert.equal(state.step,5);assert.equal(state.boss,1);
  console.log('WIN',prefix,JSON.stringify({seconds:Math.round(state.seconds-begin),usedHP:22-state.hpLeft,usedMP:30-state.mpLeft,price:(52-state.hpLeft-state.mpLeft)*10,mp:state.mp,hp:state.hp,abilities:uses,signals:[...signals]}));
  await shot('reward');await pause(450);await press('KeyZ');
  const move=async x=>{
   for(let n=0;n<55;n++){
    let s=await read();if(s.paused){await press('Escape');await pause(310);continue}
    // Meteor Chalk leaves the player riding the broom, 14px above
    // ground. Follow the interaction range, and descend from higher up.
    if(second==='scholar'&&s.y<s.ground-19){await press('ArrowDown',160);continue}
    if(Math.abs(s.x-x)<48&&Math.abs(s.y-s.ground)<20)return;
    await press(s.x<x?'ArrowRight':'ArrowLeft',Math.round(Math.min(360,Math.max(65,Math.abs(s.x-x)*2.6))));await pause(50)
   }
   throw Error('Travel to '+x);
  };
  await move(760);await press('Space');await page.waitForFunction(c=>MAPS[p.map]?.storyId==='finale_'+c+'_0',c,{timeout:18000});await load();
  await move(650);await press('Space');await pause(550);
  for(let n=0;n<420;n++){
   if((await read()).step===6)break;
   if(await page.evaluate(()=>StoryDialogue.active()))await press('Space');
   await pause(120);
  }
  await load();assert.equal((await read()).step,6);
  await page.reload({waitUntil:'domcontentloaded'});await pause(650);await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
  const end=await read();assert.equal(end.hpLeft,state.hpLeft);assert.equal(end.mpLeft,state.mpLeft);assert.equal(end.step,6);assert.equal(end.boss,1);assert.equal(await page.evaluate(()=>!!p.story.journal.finale.ended),c===5);
  assert.deepEqual(errors,[]);await shot('rejoined');console.log('PASS',prefix,end.area);
 }catch(e){console.error('FAIL',prefix,e.stack,JSON.stringify(errors),JSON.stringify(state));await shot('stop').catch(()=>{});process.exitCode=1}
 finally{if(!moving)fs.writeFileSync(path.join(output,prefix+'.json'),JSON.stringify({job,level,c,build,state,events,errors,uses,signals:[...signals]},null,1));await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'],headless:true});
 try{for(const item of process.argv.slice(2)){const [job,n]=item.split('-');await duel(browser,job,+n);}}
 finally{await browser.close()}
})();
