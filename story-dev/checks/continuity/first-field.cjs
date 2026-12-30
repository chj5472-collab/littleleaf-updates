'use strict';
// Short first-field sample. Fixture before slot load. Inputs only after reload.
// No invulnerability, no staged kills, level-ups, time multipliers or free heals.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {skills}=require('./village-offers.cjs');
const job=process.argv[2],duration=150;
if(!Object.hasOwn(skills,job))throw Error('Unknown path');
function stage({job,id,weapon}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='첫걸음';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});setFirstJob(job);
 const j=p.story.journal,key=LeafJobChapters.paths[job][0],w=j.windhaven;
 w.arrivedJob=job;delete w.debugReplay;delete w.farewellJob;delete w.passageJob;
 j.pilgrimage={};
 if(job==='warrior')Object.assign(w,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:1,count:0,paid:{}}});
 else j.pilgrimage[key]={step:1,count:0,seen:[]};
 const field=job==='warrior'?MAPS[Story.ids.cloverMeadow]:MAPS.find(m=>m?.journey?.key===key&&m.journey.hunt&&m.journey.i===1);
 p.level=job==='warrior'?11:10;p.secondJob=null;
 p.equipment={weapon,armor:false};p.jobSkills={[id]:1};initJobState();initializeStats();
 p.stats[mainStat()]=(p.stats[mainStat()]||0)+Math.floor(availableStats()*.75);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.hp=maxHP();p.mp=maxMP();p.potions=0;p.coins=500;
 p.story.consumables={counts:{return_windhaven:0,hp_potion:20,mp_potion:20},visited:{windhaven:true},until:{}};
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.map=Story.ids[field.storyId];p.story.place=field.storyId;
 loadMap(p.map);StoryLedger.session(p,0);
 for(const [ctrl,k] of [[keyboardControl(id),'KeyA'],['basic','KeyX'],['supply_hp_potion','Digit2'],['supply_mp_potion','Digit3'],['pickup','KeyZ']])if(controlOnKey(k)!==ctrl)placeOnKeyboard(ctrl,k);
 if(!save())throw Error('Staging failed');
 return field.storyId;
}
function start(id){
 if(Story.god||p.jobSkills[id]!==1||controlOnKey('KeyA')!==keyboardControl(id))throw Error('Invalid control or character state');
 const log=window.firstSample={wall:performance.now(),clock:time,lvl:p.level,xp:p.xp,coins:p.coins,kills:0,hits:0,casts:0,targets:{},start:MAPS[p.map].storyId};
 const dmg=damageMob,cast=castJobSkill;
 damageMob=function(m,...rest){
  const prev=m.hp,alive=m.alive,res=dmg.call(this,m,...rest);
  if(alive&&m.hp<prev){log.hits++;
   if(!m.alive||m.hp<=0){log.kills++;const k=m.monsterId||m.name||'foe';log.targets[k]=(log.targets[k]||0)+1}
  }
  return res;
 };
 castJobSkill=function(k,...args){const mp=p.mp,out=cast.call(this,k,...args);if(k===id&&mp>p.mp)log.casts++;return out};
 return {field:log.start,name:MAPS[p.map].name,level:p.level,need:xpToNextLevel(p.level),power:basicPower(),id,rank:p.jobSkills[id],hp:maxHP(),mp:maxMP(),stats:p.stats,gear:p.equipment,counts:p.story.consumables.counts,monsters:mobs.filter(m=>m.alive).length,width:MAPS[p.map].width};
}
function read(id){
 const a=firstSample;let xp=p.xp-a.xp;
 for(let n=a.lvl;n<p.level;n++)xp+=xpToNextLevel(n);
 return {wall:+((performance.now()-a.wall)/1000).toFixed(2),elapsed:+(time-a.clock).toFixed(2),hp:p.hp,mp:p.mp,level:p.level,
  coins:p.coins-a.coins,xp,kills:a.kills,hits:a.hits,casts:a.casts,targets:a.targets,counts:p.story.consumables.counts,
  block:Story.god||Story.paused||menuOpen||StoryEvents.active()||MAPS[p.map].storyId!==a.start||p.hp<=0,
  x:p.x,dir:p.dir,act:!!action,ready:!(jobCooldowns[id]>0),foes:mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<66).map(m=>Math.round(m.x-p.x))};
}
(async()=>{
 const host=await require('./serve-game.cjs')(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu']});
 try{
 const t=await b.newPage({viewport:{width:1280,height:720}}),errors=[],history=[];
 t.on('pageerror',e=>errors.push(String(e)));const wait=n=>t.waitForTimeout(n),tap=k=>t.keyboard.press(k,{delay:25});
 const [weapon,id]=skills[job];await t.goto(host.url,{waitUntil:'domcontentloaded'});await wait(650);
 const expected=await t.evaluate(stage,{job,id,weapon});await wait(800);await t.reload({waitUntil:'domcontentloaded'});
 await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
 await t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&mobs.some(m=>m.alive));
 const init=await t.evaluate(start,id);console.log('FIELD',job,JSON.stringify(init));assert.equal(init.field,expected);
 let dir=-1,walking='',next=30,lastPickup=-1,lastPot=-1;
 const step=async key=>{if(key===walking)return;if(walking)await t.keyboard.up(walking);walking=key;if(key)await t.keyboard.down(key)};
 for(;;){
  const state=await t.evaluate(read,id),{foes,...v}=state;
  if(v.wall>=next||v.wall>=duration||v.block){
   next+=30;history.push(v);console.log('READ',job,JSON.stringify(v));
   if(v.wall>=duration||v.block)break;
   if(history.length===1)await t.screenshot({path:path.join(process.env.OUTPUT,job+'-field.jpg'),quality:85});
  }
  if(v.x<=180)dir=1;if(v.x>=init.width-180)dir=-1;
  const close=foes.some(d=>d*dir>=-17&&d*dir<(['mage','archer'].includes(job)?275:79));
  const skill=v.ready&&v.mp>=10&&foes.some(d=>d*dir>=0&&d*dir<(['mage','archer'].includes(job)?335:105));
  const aiming=v.dir===dir&&(close||skill);
  await step(aiming?'':dir>0?'ArrowRight':'ArrowLeft');
  if(v.wall-lastPot>.65&&(v.hp<init.hp*.60||v.mp<24)){
    await tap(v.hp<init.hp*.60?'Digit2':'Digit3');lastPot=v.wall;
  }
  if(aiming&&!v.act)await tap(skill?'KeyA':'KeyX');
  if(v.wall-lastPickup>.46){await tap('KeyZ');lastPickup=v.wall}
  await wait(72);
 }
 await step('');const last=history.at(-1);
 const result={job,init,history,errors,perMinute:+(last.xp*60/last.wall).toFixed(1),killsPerMinute:+(last.kills*60/last.wall).toFixed(1)};
 fs.writeFileSync(path.join(process.env.OUTPUT,'sample-'+job+'.json'),JSON.stringify(result,null,2));
 console.log('FIRSTFIELD',JSON.stringify(result));assert.deepEqual(errors,[]);assert(last.xp>0&&last.hits>0&&last.kills>0);
 }finally{await b.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
