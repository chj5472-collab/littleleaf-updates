'use strict';
// Stage an ordinary second job, spent stats, class weapon and earlier chapters.
// Once the player enters, use game keys only. No HP changes or clock control.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const output=path.resolve(__dirname,'proof');fs.mkdirSync(output,{recursive:true});
const plans={
 mage:['druid','staff',['lightningChain','druidLinkBeam','druidThorn','druidSun','druidRain','druidBond','fireball','wisdom','magicBolt']],
 archer:['shadowArcher','shortbow',['fanShot','shadowEnchant','spiralVolley','crowStrike','moonHunt','piercingShot','keenEye','twinShot']],
 warrior:['darkKnight','greatsword',['crossfire','shadowBlade','deathRoar','abyssGrasp','ironGuard','doubleAttack','vitality','earthQuake']],
 fighter:['qigong','handWrap',['energyPalm','qiWave','qiVolley','qiVortex','innerQi','fistChain','solidBody','skybreaker']]
};
function prep({job,second,weapon,level,c,skills}){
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
 initJobState();initializeStats();p.hp=maxHP();p.mp=maxMP();p.potions=15;p.coins=700;
 p.map=Story.ids.windhaven;p.story.place='windhaven';
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,hp_potion:30,mp_potion:30},visited:{windhaven:true},until:{}};
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?1:6,boss:i===c?0:1,first:i===c?0:300,last:i===c?0:315,clues:i===c?[]:[0,1,2],patrols:true,response:i%2,posted:true}));
 j.finale={version:1,chapter:c,books,ended:false};
 loadMap(Story.ids['finale_'+c+'_1']);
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

function view({c,hot}){
 const a=p.story.journal.finale.books[c],m=mobs.filter(v=>v.alive&&v.finale&&v.base===GROUND).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 let total=p.xp;for(let i=30+5*c;i<p.level;i++)total+=xpToNextLevel(i);
 const kills=a.trail?.[1]||0,earned=Math.round(xpToNextLevel(MAPS[p.map].min)*.2)*(Number(kills>=20)+Number(kills>=40)+Number(a.step>1));
 return {hpLeft:p.story.consumables.counts.hp_potion,mpLeft:p.story.consumables.counts.mp_potion,coins:p.coins,total,earned,kills,score:a.first,level:p.level,x:p.x,y:p.y,dir:p.dir,ground:GROUND,hp:p.hp,mp:p.mp,pots:p.potions,step:a.step,boss:a.boss,area:MAPS[p.map].storyId,
  skill:action?.kind,cool,paused:Story.paused,loading:window.leafLoading,seconds:time,
  m:m&&{x:m.x,hp:Math.ceil(m.hp),max:m.maxHP,phase:m.phase||0,avoid:m.warn&&m.warn.t<=.55&&m.warn.t>.07&&m.warn.zones.some(([x,r])=>Math.abs(x-p.x)<r+6),cue:m.warn?.k},
  actions:Object.keys(hot).filter(id=>p.jobSkills[id]>0&&!(jobCooldowns[id]>0)&&p.mp>=(JOB_SKILLS[id]?.mp||0)&&controlOnKey(hot[id])==='job'+(activeJobSkills().indexOf(id)+1))};
}
async function duel(browser,job,c){
 const [second,weapon,skills]=plans[job],level=30+5*c,prefix=job+'-'+level,errors=[],shots=new Set(),events=[],uses={},signals=new Set();
 const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.stack.slice(0,600)));
 const pause=ms=>page.waitForTimeout(ms),press=(k,d=38)=>page.keyboard.press(k,{delay:d});
 const shot=async k=>{if(shots.has(k))return;shots.add(k);await page.screenshot({path:path.join(output,prefix+'-'+k+'.jpg'),quality:77})};
 const load=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen,null,{timeout:40000});
 let state,last,build,startedAt,begin;
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:50000});await pause(580);
  build=await page.evaluate(prep,{job,second,weapon,c,skills,level});const {hot}=build;
  await load();const kit=await page.evaluate(()=>{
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
  await load();const read=()=>page.evaluate(view,{c,hot});
  state=await read();assert(state.m.max>0);
  assert(state.actions.length>0);begin=state.seconds;startedAt=Date.now();
  let potion=-5,attack=-5,jump=-5,hpLost=0,mpLost=0,cost=0;
  await page.keyboard.down('KeyZ');
  await shot('entry');
  while(state.step===1&&state.seconds-begin<29){
   state=await read();if(state.step!==1)break;if(!state.m&&state.hp>0&&state.area==="finale_"+c+"_1"){await pause(135);continue}
   if(state.hp<=0||!state.m||state.seconds-begin>245||Date.now()-startedAt>365000)throw Error('Fight interrupted '+JSON.stringify(state));
   if(state.paused||state.loading){await pause(75);continue}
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
   if(m.avoid&&state.y===state.ground&&state.seconds-jump>.62){await press('ArrowUp');jump=state.seconds}
   if(dist>(ranged?202:66)){
    await press(dir,Math.round(Math.min(245,Math.max(48,(dist-(ranged?154:41))*3))));continue
   }
   if(dx*state.dir<0&&!state.skill&&dist>8){await press(dir,60);continue}
   const id=state.actions[0];
   if(!state.skill&&state.cool<=0&&id&&state.seconds-attack>.36){await press(hot[id]);attack=state.seconds;await pause(70)}
   else await press('KeyX',122);
   await pause(45);
  }
  state=await read();await page.keyboard.up('KeyZ');assert.equal(state.area,'finale_'+c+'_1');assert.equal(errors.length,0);
  assert(state.kills>0&&state.total>state.earned);
  cost=(15-state.pots)*8+(60-state.hpLeft-state.mpLeft)*10;
  console.log('SAMPLE',job,JSON.stringify({start:level,hpLost,mpLost,hp:30-state.hpLeft,mp:30-state.mpLeft,coins:state.coins-700,cost,net:state.coins-700-cost,finalHP:state.hp,finalMP:state.mp,maxHP:build.maxHP,maxMP:build.maxMP,seconds:state.seconds-begin,wall:(Date.now()-startedAt)/1000,xp:state.total-state.earned,bonus:state.earned,kills:state.kills,points:state.score,level:state.level,mixed:15-state.pots,uses}));
  await shot('end');
 }catch(e){console.error('FAIL',prefix,e.stack,JSON.stringify(errors),JSON.stringify(state));await shot('stop').catch(()=>{});process.exitCode=1}
 finally{fs.writeFileSync(path.join(output,prefix+'.json'),JSON.stringify({job,level,c,build,state,events,errors,uses,signals:[...signals]},null,1));await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required'],headless:true});
 try{for(const item of process.argv.slice(2)){const [job,n]=item.split('-');await duel(browser,job,+n);if(process.exitCode)break}}
 finally{await browser.close()}
})();