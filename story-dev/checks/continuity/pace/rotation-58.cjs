'use strict';
// No farming or DPS inference. Run one real key sequence at Lv.58 on each
// branch with a full SP allocation and mixed tiers. GAME, CHROME required.
// Career lab stages level and instructor reward. All paid points go through
// the K panel. No edits to cooldowns, time, damage, level-up or monster HP.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const serve=require('../serve-game.cjs');
const plans={
 druid:[{druidLinkBeam:17,druidGarden:15,druidThorn:15,druidBond:15,druidRafflesia:9,druidRain:10,druidSun:5},
  ['druidThorn','druidRafflesia','druidRain','druidSun','druidLinkBeam','druidWorldTree']],
 qigong:[{qiWave:15,qiVolley:15,innerQi:10,qiVortex:12,qiCycle:10,energyPalm:15,qiDragon:9,spiritBomb:1},
  ['qiVortex','qiVolley','qiWave','qiDragon','energyPalm','spiritBomb']],
 darkKnight:[{crossfire:17,soulHarvest:15,abyssGrasp:9,shadowBlade:15,deathRoar:15,spectralCavalry:15},
  ['abyssGrasp','shadowBlade','crossfire','spectralCavalry','deathRoar','abyssJudgment']],
 shadowArcher:[{shadowEnchant:17,blackShade:15,spiralVolley:15,abyssPiercer:9,crowStrike:15,moonHunt:15},
  ['shadowEnchant','spiralVolley','moonHunt','crowStrike','abyssPiercer','shadowLegion']]
};
function seed(id){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='늦봄';
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,58))throw Error('second '+id);
 const free=availableStats(),main=mainStat();
 p.stats[main]=(p.stats[main]||0)+Math.floor(free*.72);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.story.consumables={counts:{return_windhaven:0,hp_potion:30,mp_potion:30},visited:{windhaven:true},until:{}};
 const j=p.story.journal;
 j.finale={version:1,chapter:5,ended:false,books:Array.from({length:6},(_,i)=>({
  step:i===5?3:6,boss:i===5?0:1,first:LeafFinale.goal(i,1),last:i===5?0:315,
  clues:[0,1,2],patrols:true,response:i%2,posted:true}))};
 loadMap(Story.ids.finale_5_0);StoryLedger.session(p,0);save();
}
function invest({tab,plan}){
 if(!LeafWindows.has('skills')||skillTab!==tab)throw Error('no tab '+tab);
 const first=tab==='job',pool=first?jobPoints:advancementPoints;
 const before=pool(),ids=first?JOBS[p.job].skills:Object.keys(plan),points={};
 for(const id of ids){
  const d=JOB_SKILLS[id],target=first?d.max:plan[id];
  if(!d||d.questOnly||target>d.max)throw Error('invalid target '+id);
  while((p.jobSkills[id]||0)<target){
   const b=document.querySelector('#jobcard-'+id+' button.invest-button');
   if(!b||b.disabled||!b.getClientRects().length)throw Error('cannot invest '+id+' '+pool());
   const n=p.jobSkills[id]||0,sp=pool();
   b.click();
   if(p.jobSkills[id]!==n+1||pool()!==sp-+!d.freeSP)throw Error('point mismatch '+id+' '+sp);
  }
  points[id]=p.jobSkills[id];
 }
 return {before,points,left:pool()};
}
function outfit(order){
 // Reproducible base rolls, NOT the time or price of acquiring these items.
 const F=LeafFirstJob,prior=menuOpen,rng=Math.random,items=[],auto={};
 for(const id of order)auto[id]=bindings[keyboardControl(id)]||null;
 try{
  let seed=890675;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [part,lv] of Object.entries({weapon:55,shirt:55,pants:55,hat:55,boots:50,gloves:50,cape:45})){
   const item=F.craftPool(p,lv).find(r=>r.slot===part&&r.level===lv);
   if(!item)throw Error('missing '+lv+' '+part);
   const row=F.craft(p,activeCharacterSlot,item.id);
   menuOpen='inventory';
   if(!row||!F.equip(p,activeCharacterSlot,part,row.uid))throw Error('equip '+part);
   menuOpen=prior;items.push([part,lv,LeafEquipment.gradeOf(row)]);
  }
 }finally{Math.random=rng;menuOpen=prior}
 const keys=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH'];
 order.forEach((id,i)=>placeOnKeyboard(keyboardControl(id),keys[i]));
 placeOnKeyboard(LeafConsumables.controlKey('mp_potion'),'Digit3');
 p.hp=maxHP();p.mp=maxMP();hud();if(!save())throw Error('save');
 return {items,keys,auto};
}
function snapshot(order){
 const bound=order.map(id=>Object.values(bindings).find(k=>k&&controlOnKey(k)===keyboardControl(id)));
 return {job:p.job,career:p.secondJob,level:p.level,spent:[jobPoints(),advancementPoints(),availableStats()],
  skills:p.jobSkills,bound,power:basicPower(),hp:maxHP(),mp:maxMP(),
  gear:p.gear.firstEquipped,cd:LeafFirstJob.stat(p,'cooldown')||0};
}
function live(id){
 const d=JOB_SKILLS[id];
 return {at:time,skill:action?.kind,mp:p.mp,hp:p.hp,x:p.x,y:p.y,facing:p.dir,
  cost:d.mp,left:jobCooldowns[id]||0,base:id==='druidRain'?d.cd-p.jobSkills[id]:d.cd,
  need:id==='abyssGrasp'?!selectGraspTargets().length:id==='shadowBlade'?!mobs.some(m=>m.alive&&Math.hypot((m.x-p.x)/420,(m.y-p.y)/170)<=1):id==='moonHunt'?!huntTargets(p).length:false,
  nearest:mobs.filter(m=>m.alive&&Math.abs(m.y-p.y)<140).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]?.x};
}
async function run(browser,url,career){
 const [plan,order]=plans[career],page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,300)));page.on('dialog',d=>d.accept());
 page.setDefaultTimeout(17500);
 const key=(k,delay=42)=>page.keyboard.press(k,{delay}),idle=()=>page.waitForFunction(()=>started&&!menuOpen&&!window.leafLoading&&!Story.paused&&!StoryEvents.active()&&p.hp>0);
 const reload=async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle()};
 const casts=[];
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,career);await idle();
  await reload();
  const pools=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#characterPanel .ll-value')).at(-1)?.innerText.replace(/\s+/g,' ').trim());
  await key('KeyO');await page.waitForFunction(()=>LeafWindows.has('character'));
  assert.match(await pools(),/1차 \/ 2차 SP\s*60 \/ 85$/);
  await key('KeyK');
  await page.click('#tabJob');
  const first=await page.evaluate(invest,{tab:'job'});assert.equal(first.left,0);
  assert.match(await pools(),/0 \/ 85$/);
  await page.click('#tabQigong');
  const second=await page.evaluate(invest,{tab:'advancement',plan});
  assert.equal(second.before,85);assert.equal(second.left,0);
  assert.match(await pools(),/0 \/ 0$/);
  await key('Escape');await page.waitForFunction(()=>!LeafWindows.has('skills'));
  await key('Escape');await idle();
  if(career!=='qigong'){await key('F8');await page.click('#lab-ultimate');await idle()}
  const kit=await page.evaluate(outfit,order);
  const build=await page.evaluate(snapshot,order);
  console.log('BUILD_58',JSON.stringify({career,first,second,kit,build}));
  assert.deepEqual(build.spent,[0,0,0]);assert.deepEqual(build.bound,kit.keys);
  assert.equal(build.level,58);assert.equal(build.career,career);
  for(const id of order)assert(build.skills[id]>0,id);
  await reload();assert.deepEqual(await page.evaluate(snapshot,order),build);
  if(career==='druid'&&process.env.OUTPUT){
   await key('KeyO');await page.waitForFunction(()=>LeafWindows.has('character'));
   await page.screenshot({path:require('node:path').join(process.env.OUTPUT,'druid-stats.jpg'),quality:80});
   await key('Escape');await idle();
  }
  await key('KeyK');await page.click('#tabQigong');
  const gear=await page.evaluate(()=>{
   const {weapon,shirt}=LeafFirstJob.load(p).items;
   return {name:weapon.name,shirt:shirt.name,label:$('equipmentInfo').textContent};
  });
  assert.equal(gear.label,'무기 · '+gear.name+' / 상의 · '+gear.shirt);
  console.log('PANELS_58',career,gear.label);
  if(career==='druid'&&process.env.OUTPUT){
   await page.click('#jobcard-druidRain h3');
   await page.screenshot({path:require('node:path').join(process.env.OUTPUT,'druid-kit.jpg'),quality:80});
  }
  await key('Escape');await idle();
  await page.evaluate(()=>{if(Story.god)throw Error('god mode');loadMap(Story.ids.finale_5_3)});await idle();
  const begin=await page.evaluate(()=>time);
  for(const [i,id] of order.entries()){
   let used=false;
   for(let n=0;n<14&&!used;n++){
    await page.waitForFunction(()=>!action&&p.vy===0&&cool<=0&&!Story.paused&&p.hp>0);
    const pre=await page.evaluate(live,id);
    if(pre.mp<pre.cost){await key('Digit3');await page.waitForTimeout(240);continue}
    if(pre.need){
     const dx=(pre.nearest??(pre.x+200))-pre.x;
     await key(dx<0?'ArrowLeft':'ArrowRight',Math.min(210,Math.max(55,Math.abs(dx)*1.2)));continue;
    }
    assert.equal(pre.left,0);
    await key(kit.keys[i]);
    const post=await page.evaluate(live,id);
    if(post.left>0){
     const expected=pre.base*(1-build.cd/100);
     casts.push({id,key:kit.keys[i],at:+(pre.at-begin).toFixed(2),used:pre.mp-post.mp,cost:pre.cost,expected,observed:+post.left.toFixed(3)});
     if(Math.abs(post.left-expected)>.45+post.at-pre.at)throw Error('wrong cooldown '+id);
     used=true;
    }else await page.waitForTimeout(100);
   }
   if(!used)throw Error('skill did not trigger '+id+' '+JSON.stringify(await page.evaluate(live,id)));
  }
  assert.deepEqual(errors,[]);
  assert.equal(new Set(casts.map(r=>r.id)).size,order.length);
  console.log('CAST_58',JSON.stringify({career,casts}));
 }catch(e){
  console.error('FAIL_58',career,e.stack,JSON.stringify({casts,errors}),await page.evaluate(()=>[menuOpen,Story.paused,p?.level,p?.secondJob,p?.hp,p?.mp,action?.kind,p?.map]).catch(()=>[]));
  process.exitCode=1;
 }finally{await page.close()}
}
module.exports={seed};
if(require.main===module)(async()=>{
 const game=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-accelerated-2d-canvas','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
 const keys=process.argv.slice(2);
 try{for(const id of keys.length?keys:Object.keys(plans)){assert(Object.hasOwn(plans,id));await run(browser,game.url,id)}}
 finally{await browser.close();game.close()}
})();
