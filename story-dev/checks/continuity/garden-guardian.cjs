'use strict';
// GAME, CHROME, OUTPUT. Disposable test saves. F8 sets the chapter and
// ranks are learned in town. Use one standard damageMob call to stage a
// field kill near a seed. Leave the battle clock and boss health alone.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'guardian-captures';fs.mkdirSync(out,{recursive:true});
function kit({role,skills}){
 if(!LeafCareerLab.level(60))throw Error('level');
 for(const [id,n] of Object.entries(skills)){
  while((p.jobSkills[id]||0)<n)if(!learnJobSkill(id))throw Error('learn '+id);
 }
 const buttons=Object.keys(skills).filter(id=>JOB_SKILLS[id].type==='active');
 const keys=['KeyD','KeyF','KeyG','KeyH'];
 buttons.forEach((id,i)=>placeOnKeyboard(keyboardControl(id),keys[i]));
 const book=p.story.journal.finale.books[5];
 Object.assign(book,{step:4,first:LeafFinale.goal(5,1),last:LeafFinale.goal(5,3)});
 p.hp=maxHP();p.mp=maxMP();
 if(Story.god||p.secondJob!==role||!save())throw Error('setup');
 return buttons.map((id,i)=>[id,keys[i],p.jobSkills[id]]);
}
const loadouts={
 darkKnight:{abyssGrasp:3},
 druid:{druidGarden:15,druidBond:7,druidRain:10,druidSun:5},
 breaker:{ironGrab:4,groundUpper:4,redline:4},
 qigong:{innerQi:1,energyPalm:5,qiVortex:6},
 bladeDancer:{moonGlaive:5},
 heavyArcher:{siegeMode:1}
};
function info(){
 return {id:p.secondJob,x:p.x,hp:p.hp,mp:p.mp,area:MAPS[p.map].storyId,action:action?.kind,
  cd:{...jobCooldowns},buttons:quickButtons.filter(b=>['KeyD','KeyF','KeyG'].includes(b.dataset.code)).map(b=>[b.dataset.code,b.querySelector('.slot-state').textContent]),
  plants:druidGardenPlants.map(s=>[s.state,s.shots]),food:druidFertilizers.length,
  guardian:mobs.filter(m=>m.finaleBoss).map(m=>[m.x,m.home,m.hp]),time};
}
async function run(b,url,role){
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[],checks=[];
 page.on('pageerror',e=>errors.push(e.stack.slice(0,250)));page.setDefaultTimeout(14500);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0);
 const ready=()=>page.waitForFunction(()=>!action&&cool<=0&&p.vy===0&&p.hp>0&&!window.leafLoading&&!Story.paused);
 const key=(s,delay=32)=>page.keyboard.press('Key'+s,{delay});
 const shot=label=>page.screenshot({path:path.join(out,role+'-'+label+'.jpg'),quality:81});
 const load=async n=>{await page.evaluate(n=>loadMap(Story.ids['finale_5_'+n]),n);await idle();await ready()};
 const cue=async (k,label,quick=false)=>{
  const s=await page.waitForFunction(([k,label])=>{
   const b=quickButtons.find(b=>b.dataset.code==='Key'+k);
   if(b?.dataset.lcState==='follow'&&b.querySelector('.slot-state').textContent===label)
    return [b.title,p.mp,time];
  },[k,label],{timeout:quick?2400:6200});
  const [title,mp,at]=await s.jsonValue();
  assert(title.includes('다시 눌러'));checks.push({label,title,mp,at});
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.evaluate(seed,role);await idle();
  const hot=await page.evaluate(kit,{role,skills:loadouts[role]});await idle();
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();
  assert(await page.evaluate(h=>h.every(([id,k,r])=>controlOnKey(k)===keyboardControl(id)&&p.jobSkills[id]===r),hot));
  if(role==='darkKnight'){
   await load(3);
   // Capture original seats first. Stage casting range on a real field,
   // use the keyboard skill and let the normal respawn clock run.
   const cohort=await page.evaluate(()=>{
    const origin=mobs.filter(m=>m.base===GROUND).sort((a,b)=>a.home-b.home)[0];
    Object.assign(p,{dir:1,x:origin.home-118,y:GROUND});cam=cameraForPlayer();
    return mobs.map(m=>[m.home,m.base]);
   });
   await key('D');await page.waitForFunction(()=>action?.kind==='abyssGrasp'&&action.ticks>0);
   await shot('pull');await ready();
   const changed=await page.evaluate(seats=>{
    const pulled=mobs.filter(m=>m.alive&&m.home!==seats[m.fieldSlot][0]);
    window.pulledOld=pulled;
    for(const m of pulled)damageMob(m,'basic',1,1e6,0,false);
    return pulled.map(m=>[m.fieldSlot,m.home,m.base,m.paid]);
   },cohort);
   assert(changed.length&&changed.every(d=>d[3]));
   await page.waitForFunction(()=>pulledOld.every(m=>mobs[m.fieldSlot]!==m),null,{timeout:33000});
   const returned=await page.evaluate(()=>mobs.map(m=>[m.home,m.base]));
   assert.deepEqual(returned,cohort);checks.push({changed,returned:changed.map(d=>returned[d[0]])});
   await load(0);await load(4);
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>mobs.some(m=>m.finaleBoss&&m.x-p.x<465))}
   finally{await page.keyboard.up('ArrowRight')}
   await ready();
   const readBoss=()=>page.evaluate(()=>{
    const m=mobs.find(m=>m.finaleBoss);return {home:m.home,base:m.base,hp:m.hp,held:graspHolds(m),cd:m.cd,warning:m.warn?.t??0};
   });
   await page.evaluate(()=>{
    const draw=ctx.fillText;
    window.bossLabels=[];
    ctx.fillText=function(text,x,y,...rest){
     if(String(text).includes(mobs.find(m=>m.finaleBoss)?.name)){
      window.bossLabels.push([String(text),y]);
     }
     return draw.call(this,text,x,y,...rest);
    };
    window.finishLabels=()=>{ctx.fillText=draw;return window.bossLabels};
   });
   const first=await readBoss();await key('D');await page.waitForFunction(()=>action?.kind==='abyssGrasp'&&action.ticks>0);
   const during=await readBoss();await shot('anchor');await ready();const end=await readBoss();
   const labels=await page.evaluate(()=>finishLabels());
   assert(labels.length&&labels.every(([t,y])=>y===56&&t.includes('Lv.60 ')&&t.includes('%')),JSON.stringify(labels.slice(0,4)));
   checks.push({first,during,end,label:labels[0][0]});
   assert(!during.held&&end.hp<first.hp);
   assert.equal(end.home,first.home);assert.equal(end.base,first.base);
   assert(during.cd<first.cd||during.warning!==first.warning);
  }else if(role==='druid'){
   await load(3);
   await page.waitForFunction(()=>druidGardenPlants.some(n=>n.state==='waiting'));
   const check=await page.evaluate(()=>{
    const seed=druidGardenPlants.find(n=>n.state==='waiting');
    const distance=m=>Math.hypot(seed.x-m.x,seed.y-m.y);
    const m=mobs.filter(m=>m.alive&&Math.abs(seed.y-m.y)<270).sort((a,b)=>distance(a)-distance(b))[0];
    const d=Math.round(distance(m));damageMob(m,'basic',1,1e6,0,false);
    return {d,defeated:!m.alive,credited:!!m.paid,food:druidFertilizers.length,repeated:offerDruidFertilizer(m)};
   });
   checks.push(check);assert(check.defeated&&check.credited&&check.food===1&&!check.repeated);
   await page.waitForFunction(()=>druidGardenPlants.some(n=>n.state==='flower'&&n.shots>0));
   checks.push(await page.evaluate(info));await shot('garden');
   await load(0);assert(await page.evaluate(()=>!druidGardenPlants.length&&!druidFertilizers.length&&!druidGardenBeams.length));
   await load(4);
   // The portal is too far from the keeper for the end of the ray. Walk
   // into range before the combo and observe real combat damage by source.
   await page.keyboard.down('ArrowRight');
   try{await page.waitForFunction(()=>mobs.some(m=>m.finaleBoss&&m.x-p.x<635))}
   finally{await page.keyboard.up('ArrowRight')}
   await ready();
   await page.evaluate(()=>{
    const damage=damageMob;
    window.sunChecks=[];
    damageMob=function(m,kind,...rest){
     const before=m.hp;
     const r=damage.call(this,m,kind,...rest);
     if(m.finaleBoss&&kind==='druidSun')sunChecks.push([action?.nextPulse,!!action?.exploded,before-m.hp]);
     return r;
    };
   });
   await key('D');await ready();
   const power=await page.evaluate(()=>{if(growthRain<=0)throw Error('no rain');return druidSummonPower()});
   await key('F');
   await page.waitForFunction(()=>action?.kind==='druidSun'&&action.exploded&&growthRain===0);
   const beam=await page.evaluate(()=>[action.power,action.nextPulse,druidGardenNextFertilizer-1,druidGardenPlants.length]);
   checks.push(beam);assert(Math.abs(beam[0]-power*1.3)<1e-5&&beam[1]===10&&beam[2]===3&&beam[3]>=2);
   const hits=await page.evaluate(()=>sunChecks);
   checks.push(hits);assert(hits.some(h=>!h[1]&&h[2]>0)&&hits.some(h=>h[1]&&h[2]>0),JSON.stringify(hits));
   await shot('sun');await ready();await load(0);
   assert(await page.evaluate(()=>!druidGardenPlants.length&&!druidFertilizers.length));
  }else if(role==='breaker'){
   await load(4);
   const before=await page.evaluate(info);await key('D');
   await page.waitForFunction(()=>action?.kind==='ironGrab'&&action.self&&action.phase==='pull');
   await key('F',20);
   await page.waitForFunction(()=>action?.kind==='groundUpper'&&action.linked);
   const upper=await page.evaluate(info);checks.push({before,upper});
   assert(upper.x>before.x+300);assert.equal(upper.guardian[0][1],before.guardian[0][1]);
   await shot('upper');await ready();
   const after=await page.evaluate(info);checks.push({after});
   assert.equal(after.guardian[0][1],before.guardian[0][1]);assert(after.guardian[0][2]<upper.guardian[0][2]);
   await key('G');
   await cue('G','발사');await cue('G','강타');await key('G',12);
   await page.waitForFunction(()=>action?.kind==='redline'&&action.perfect);
  }else if(role==='qigong'){
   await load(3);await key('D');await cue('D','방출');await ready();
   await shot('stream');await key('D');await page.waitForFunction(()=>action?.kind==='energyStream');await ready();
   await key('F');await cue('F','흡입',true);
   const previous=await page.evaluate(()=>innerQiStacks);
   await key('F',12);
   await page.waitForFunction(()=>projectiles.some(r=>r.kind==='qiVortex'&&r.pulling));
   assert(await page.evaluate(n=>jobCooldowns.qiVortex>0&&innerQiStacks===n+1,previous));
  }else if(role==='bladeDancer'){
   await load(3);await key('D');await cue('D','분열');
   await page.waitForFunction(()=>activeGlaive?.phase==='spin');await key('D');
   await page.waitForFunction(()=>!activeGlaive||activeGlaive.phase!=='spin');
  }else{
   await load(3);await key('D');await cue('D','해제');await key('D');
   await page.waitForFunction(()=>!action);
  }
  assert.deepEqual(errors,[]);
  console.log('SCENE_PASS',role,JSON.stringify(checks));
 }catch(e){
  console.error('SCENE_FAIL',role,e.stack,JSON.stringify({errors,checks,now:await page.evaluate(info).catch(String)}));
  await shot('failure').catch(()=>{});process.exitCode=1;
 }finally{await page.close()}
}
(async()=>{
 const game=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--autoplay-policy=no-user-gesture-required']});
 const jobs=process.argv.slice(2);
 try{for(const role of jobs.length?jobs:Object.keys(loadouts)){assert(Object.hasOwn(loadouts,role));await run(browser,game.url,role)}}
 finally{await browser.close();game.close()}
})();
