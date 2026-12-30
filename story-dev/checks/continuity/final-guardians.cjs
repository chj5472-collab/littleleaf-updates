'use strict';
// Stage an ordinary second job, spent stats, class weapon and earlier chapters.
// Once the player enters, use game keys only. No HP changes or clock control.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
let url,game;
const output=path.resolve(process.env.OUTPUT||path.join(__dirname,'proof'));fs.mkdirSync(output,{recursive:true});
const plans={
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
 ],
 "druid": [
  "mage",
  "staff",
  [
   "lightningChain",
   "druidLinkBeam",
   "druidThorn",
   "druidSun",
   "druidRain",
   "druidBond",
   "fireball",
   "wisdom",
   "magicBolt"
  ]
 ],
 "shadowArcher": [
  "archer",
  "shortbow",
  [
   "fanShot",
   "shadowEnchant",
   "spiralVolley",
   "crowStrike",
   "moonHunt",
   "piercingShot",
   "keenEye",
   "twinShot"
  ]
 ],
 "darkKnight": [
  "warrior",
  "greatsword",
  [
   "crossfire",
   "shadowBlade",
   "deathRoar",
   "abyssGrasp",
   "ironGuard",
   "doubleAttack",
   "vitality",
   "earthQuake"
  ]
 ],
 "qigong": [
  "fighter",
  "handWrap",
  [
   "energyPalm",
   "qiWave",
   "qiVolley",
   "qiVortex",
   "innerQi",
   "fistChain",
   "solidBody",
   "skybreaker"
  ]
 ]
};
function prep({job,second,weapon,level,c,skills,hpStock,mpStock}){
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
 p.story.consumables={counts:{return_windhaven:0,hp_potion:hpStock,mp_potion:mpStock},visited:{windhaven:true},until:{}};
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?4:6,boss:i===c?0:1,first:300,last:315,clues:[0,1,2],patrols:true,response:i%2,posted:true}));
 j.finale={version:1,chapter:c,books,ended:false};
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
 save();return {hot,keys:Object.entries(hot).map(([id,k])=>[id,k,controlOnKey(k),p.jobSkills[id]]),stats:p.stats,power:basicPower(),maxHP:maxHP(),maxMP:maxMP(),second:p.secondJob,sp:jobPoints(),sp2:advancementPoints()};
}

function view({c,hot}){
 const a=p.story.journal.finale.books[c],m=mobs.find(v=>v.finaleBoss&&v.alive);
 return {hpLeft:p.story.consumables.counts.hp_potion,mpLeft:p.story.consumables.counts.mp_potion,x:p.x,y:p.y,dir:p.dir,ground:GROUND,hp:p.hp,mp:p.mp,pots:p.potions,step:a.step,boss:a.boss,area:MAPS[p.map].storyId,
  skill:action?.kind,elapsed:action?.elapsed,cool,paused:Story.paused,loading:window.leafLoading,seconds:time,
  m:m&&{x:m.x,hp:Math.ceil(m.hp),max:m.maxHP,phase:m.phase||0,avoid:m.warn&&m.warn.t<=.55&&m.warn.t>.07&&m.warn.zones.some(([x,r])=>Math.abs(x-p.x)<r+6),cue:m.warn?.k},
  actions:Object.keys(hot).filter(id=>
    (id!=='elementBurst'||selectElementBurstTargets().length>0)&&
    (id!=='earthBarrage'||p.y===GROUND)&&p.jobSkills[id]>0&&!(jobCooldowns[id]>0)&&p.mp>=(JOB_SKILLS[id]?.mp||0)&&controlOnKey(hot[id])==='job'+(activeJobSkills().indexOf(id)+1))};
}
async function duel(browser,second,c){
 const bridge=process.env.DUSK_PORTAL==='1'&&c===5;
 const [job,weapon,skills]=plans[second],level=35+5*c,prefix=second+'-'+level,errors=[],shots=new Set(),events=[],uses={},signals=new Set();
 const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.stack.slice(0,600)));
 const pause=ms=>page.waitForTimeout(ms),press=(k,d=38)=>page.keyboard.press(k,{delay:d});
 const shot=async k=>{if(shots.has(k))return;shots.add(k);await page.screenshot({path:path.join(output,prefix+'-'+k+'.jpg'),quality:77})};
 const load=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen,null,{timeout:40000});
 let state,last,build,startedAt,begin;
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:50000});await pause(580);
  const learn=process.env.LEARN_BEFORE_DUEL==='1';
  const hpStock=learn?44:22,mpStock=learn?50:30;
  build=await page.evaluate(prep,{job,second,weapon,c,skills,level:bridge?59:level,hpStock,mpStock});let {hot}=build;
  await load();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
  await page.waitForFunction(()=>document.getElementById('titleStart').offsetParent===null&&!document.getElementById('game').inert);
  assert.deepEqual(await page.evaluate(()=>[p.job,p.secondJob,p.level,!!Story.god,MAPS[p.map].storyId]),[job,second,bridge?59:level,false,'finale_'+c+'_0']);
  if(learn){
   assert(level>=50&&!bridge);
   await press('F8');await page.locator('#lab-box[open]').waitFor();
   assert(await page.isEnabled('#lab-ultimate'));await page.click('#lab-ultimate');await load();
   const [id,key]=await page.evaluate(()=>{
    const id=activeJobSkills().find(k=>JOB_SKILLS[k]?.questOnly&&p.jobSkills[k]);
    return [id,Object.values(bindings).find(k=>k&&controlOnKey(k)===keyboardControl(id))];
   });
   assert(id&&key&&!Object.values(hot).includes(key));
   hot={[id]:key,...hot};console.log('LEARNED',id,key);
  }
  const kit=await page.evaluate(()=>{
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
  const deep=process.env.DEEP_LAST==='1'&&c===5&&!bridge?require('./deep-reward.cjs'):null;
  const read=()=>page.evaluate(view,{c,hot});
  const move=async x=>{
   for(let n=0;n<55;n++){
    let s=await read();if(s.paused){await press('Escape');await pause(310);continue}
    // Meteor Chalk leaves us flying. Land with the ordinary down key
    // before lining up with the town beacon or talking to Leon.
    if(second==='scholar'&&s.y<s.ground&&await page.evaluate(()=>scholarFlight)){
     console.log('DESCEND',Math.round(s.x),s.y,s.ground);
     await press('ArrowDown',Math.min(950,Math.ceil((s.ground-s.y)/.24)+140));
     await pause(100);continue;
    }
    if(Math.abs(s.x-x)<48&&s.y===s.ground)return;
    await press(s.x<x?'ArrowRight':'ArrowLeft',Math.round(Math.min(360,Math.max(65,Math.abs(s.x-x)*2.6))));await pause(50)
   }
   throw Error('Travel to '+x+' '+JSON.stringify(await read()));
  };
  if(deep)await deep.stage(page,press,load,move);
  else if(bridge)await require("./dusk-portal.cjs")(page,shot);
  else await page.evaluate(({c,stage})=>{
   loadMap(Story.ids['finale_'+c+'_'+stage]);
  },{c,stage:4});
  await load();
  state=await read();assert.equal(build.second,second);assert.equal(kit.items.length,7);assert.equal(state.m.max,deep?220400:[21000,33000,50000,71000,98000,152000][c]);
  assert(state.actions.length>0);begin=state.seconds;startedAt=Date.now();
  let potion=-5,attack=-5,jump=-5,nextReport=0,cast=0;
  const presses={},spellCycle=second==='scholar'&&process.env.SCHOLAR_ROTATE!=='0'?
   ['lightningChain','giantStar','meteorChalk','starWhale','constellation','scholarFairy','fireball','magicBolt']:null;
  await shot('entry');
  while(deep?state.boss===1:state.step===4){
   state=await read();if(deep?state.boss===2:state.step===5)break;
   if(state.hp<=0||!state.m||state.seconds-begin>245||Date.now()-startedAt>365000)throw Error('Fight interrupted '+JSON.stringify(state));
   if(state.paused||state.loading){await pause(75);continue}
   const m=state.m,dx=m.x-state.x,dir=dx>0?'ArrowRight':'ArrowLeft',ranged=job==='mage'||job==='archer',dist=Math.abs(dx);
   if(state.skill&&(state.skill!==last?.skill||state.elapsed<last?.elapsed))uses[state.skill]=(uses[state.skill]||0)+1;
   if(!last||m.phase!==last.m.phase||events.length===0||state.seconds-events.at(-1).seconds>=3){events.push(state);if(m.phase)await shot('phase'+m.phase)}
   last=state;
   if(m.cue!=null)signals.add(m.cue);
   if((learn||second==='scholar')&&state.seconds>=nextReport){
    console.log('DUEL',second,Math.round(state.seconds-begin),JSON.stringify({x:Math.round(state.x),foe:Math.round(m.x),hp:state.hp,left:m.hp,pots:state.hpLeft,mp:Math.round(state.mp),phase:m.phase,uses,presses}));
    nextReport=state.seconds+12;
   }
   if(state.seconds-potion>.48){
    const key=state.hp<build.maxHP*.68&&state.hpLeft?'Digit2':state.mp<build.maxMP*.35&&state.mpLeft?'Digit3':null;
    if(key){await press(key);potion=state.seconds}
   }
   if(m.avoid&&state.y===state.ground&&state.seconds-jump>.62){await press('ArrowUp');jump=state.seconds}
   if(dist>(ranged?202:66)){
    await press(dir,Math.round(Math.min(245,Math.max(48,(dist-(ranged?154:41))*3))));continue
   }
   if(dx*state.dir<0&&!state.skill&&dist>8){await press(dir,60);continue}
   if(state.skill||state.cool>0||state.seconds-attack<=.36){await pause(42);continue}
   let id=second==='elementalMaster'?['glacierRain','emberBloom','earthBarrage','lightningJudgment','lightningChain','elementBurst','seasonCrown','fireball','magicBolt'].find(id=>state.actions.includes(id)):state.actions[0];
   if(spellCycle){
    id=undefined;
    for(let j=0;j<spellCycle.length;j++){
     const at=(cast+j)%spellCycle.length;
     if(state.actions.includes(spellCycle[at])){id=spellCycle[at];cast=(at+1)%spellCycle.length;break}
    }
   }
   if(id){presses[id]=(presses[id]||0)+1;await press(hot[id]);attack=state.seconds;await pause(70)}
   else await press('KeyX',44);
   await pause(45);
  }
  assert(Number.isInteger(state.hpLeft)&&Number.isInteger(state.mpLeft));assert.equal(state.step,deep?6:5);assert.equal(state.boss,deep?2:1);
  console.log('WIN',prefix,JSON.stringify({seconds:Math.round(state.seconds-begin),usedHP:hpStock-state.hpLeft,usedMP:mpStock-state.mpLeft,price:(hpStock+mpStock-state.hpLeft-state.mpLeft)*10,mp:state.mp,hp:state.hp,abilities:uses,signals:[...signals]}));
  if(learn)assert(presses[Object.keys(hot)[0]]>0);
  await shot('reward');await pause(450);await press('KeyZ');
  if(deep){
   await deep.finish(page,press,load,shot,read);assert.deepEqual(errors,[]);return;
  }
  await move(760);await press('Space');await page.waitForFunction(c=>MAPS[p.map]?.storyId==='finale_'+c+'_0',c,{timeout:18000});await load();
  await move(650);await press('Space');await pause(550);
  for(let n=0;n<430;n++){
   if((await read()).step===6)break;
   if(await page.evaluate(()=>StoryDialogue.active()))await press('Space');
   await pause(116);
  }
  await load();assert.equal((await read()).step,6);
  await page.reload({waitUntil:'domcontentloaded'});await pause(650);await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
  const end=await read();assert.equal(end.hpLeft,state.hpLeft);assert.equal(end.mpLeft,state.mpLeft);assert.equal(end.step,6);assert.equal(end.boss,1);assert.equal(await page.evaluate(()=>!!p.story.journal.finale.ended),c===5);
  if(bridge)assert.deepEqual(await page.evaluate(()=>p.story.journal.finale.books[5].dusk.paid),[1655,1655,1655,1655,1655,.5]);
  assert.deepEqual(errors,[]);await shot('rejoined');console.log('PASS',prefix,end.area);
 }catch(e){console.error('FAIL',prefix,e.stack,JSON.stringify(errors),JSON.stringify(state));await shot('stop').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(path.join(output,prefix+'.json'),JSON.stringify({job,level,c,build,state,events,errors,uses,signals:[...signals]},null,1));await page.close()}
}
(async()=>{
 game=await require('./serve-game.cjs')();url=game.url;
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'],headless:true});
 try{for(const item of process.argv.slice(2)){const [job,n]=item.split('-');await duel(browser,job,+n);}}
 finally{await browser.close();game.close()}
})();