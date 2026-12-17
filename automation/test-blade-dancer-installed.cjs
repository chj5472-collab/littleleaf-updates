'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright-core');

async function verify(executablePath) {
 const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'littleleaf-blade-'));
 let app;
 try {
  app = await _electron.launch({executablePath, env:{...process.env, LITTLELEAF_TEST_PROFILE:profile}});
  const page = await app.firstWindow();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="male"]').click();
  await page.locator('#newCharacterName').fill('쌍검검증');
  await page.locator('#createCharacter').click();
  await require('./test-opening.cjs')(page,'male',false);
  await page.waitForFunction(() => started && characterCreated && !window.leafLoading);
  for (const gender of ['male', 'female']) {
   await page.evaluate(gender => {
    if (menuOpen) closeMenu();
    custom.gender = gender;
    p.job = 'warrior';
    p.secondJob = null;
    p.level = 60;
    p.map = KING_WELCOME;
    p.kingTokens = KING_TOKEN_GOAL;
    p.equipment = {weapon:'dualBlades', armor:true};
    initializeCharacterState();
    openMenu('secondJob');
   }, gender);
   const card = page.locator('#chooseBladeDancer');
   assert.equal(await card.isEnabled(), true);
   assert.equal(await card.locator('img').getAttribute('src'), 'assets/job-cards/bladeDancer-'+gender+'.webp');
   await card.locator('img').evaluate(image => image.decode());
   await card.click();
   await page.waitForFunction(() => isBladeDancer() && p.equipment.weapon === 'dualBlades' && !menuOpen && !window.leafLoading);
   await page.evaluate(async () => {
    const caps={bladeFlurry:17,bladeRhythm:15,spiralDash:15,bladeRing:15,bladeStep:15,moonGlaive:15,hundredFlash:1};
    for(const [id,max] of Object.entries(caps))if(JOB_SKILLS[id].max!==max)throw Error('Blade skill cap '+id);
    if(p.jobSkills.bladeFlurry!==1||advancementPoints()!==91||!JOB_SKILLS.hundredFlash.freeSP)throw Error('Blade promotion SP');
    const startingSkills={...p.jobSkills};
    if(!learnJobSkill('bladeFlurry')||p.jobSkills.bladeFlurry!==2||advancementPoints()!==90)throw Error('Flurry must consume one SP after free rank');
    for(const id of bladePaidSkills)p.jobSkills[id]=JOB_SKILLS[id].max;
    if(advancementPoints()!==0||bladeSpent()!==91||!learnJobSkill('hundredFlash')||advancementPoints()!==0)throw Error('Blade mastery SP and free ultimate');
    p.jobSkills={...startingSkills};
    for(const [rank,percent] of [[1,80],[17,150]]){
     p.jobSkills.bladeFlurry=rank;action=null;cool=0;jobCooldowns={};p.mp=maxMP();p.vy=0;
     const mp=p.mp,power=basicPower();
     if(!castJobSkill('bladeFlurry')||action.duration!==1||jobCooldowns.bladeFlurry!==2||p.mp!==mp-20||Math.abs(action.power-power*percent/100)>1e-6)throw Error('Flurry rank damage duration cooldown MP');
    }
    action=null;cool=0;jobCooldowns={};p.jobSkills={...startingSkills};
    await Promise.all(['front','side','walk','slash','thrust'].map(v => bladeDancerImage(v).decode()));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 240;
    const g = canvas.getContext('2d', {willReadFrequently:true});
    function render(walk, front, pose=null) {
     g.clearRect(0,0,240,240);
     hero(g,120,200,.85,walk,pose,false,front);
     if (!g.getImageData(0,0,240,240).data.some((v,i) => i%4===3 && v>128)) throw Error('Empty blade dancer');
     return canvas.toDataURL();
    }
    p.vy = 0;
    const frames = new Set([render(0,true), render(0,false)]);
    for (const dir of [-1,1]) {
     p.dir = dir;
     for (let i=0;i<8;i++) frames.add(render(8+i,false));
    }
    if (frames.size !== 18) throw Error('Expected distinct front, side and 16 walk views');
    const variants = ['leftSlash','rightSlash','leftThrust','rightThrust'];
    for (const dir of [-1,1]) {
     p.dir = dir;
     for (const variant of variants) {
      const sample = Math.random;
      try {
       Math.random = () => (variants.indexOf(variant)+0.5)/4;
       action = null;
       cool = 0;
       hit();
      } finally { Math.random = sample; }
      if (action?.dualBladeAttack !== variant || action.impactAt !== action.duration*3/6) throw Error('Unexpected basic attack or contact time');
      const sheet = bladeDancerImage(variant.endsWith('Slash')?'slash':'thrust');
      const row = variant.startsWith('right')?512:0;
      const draws = [];
      const draw = g.drawImage;
      g.drawImage = function(image,...args) {
       if (image === sheet) draws.push(args.slice(0,4).join(','));
       return draw.call(this,image,...args);
      };
      try {
       for (let i=0;i<6;i++) {
        action.elapsed = action.duration*(i+.01)/6;
        render(0,false,action);
        if (draws[i] !== [512*i,row,512,512].join(',')) throw Error('Wrong Blade Dancer frame '+variant+' '+i);
       }
      } finally { g.drawImage = draw; action = null; }
     }
    }
    await Promise.all(['spiral-body','spiral-effect'].map(id=>portraitLayer(id,'blade-dancer').decode()));
    p.jobSkills.bladeRhythm=0;p.jobSkills.spiralDash=0;p.bladeStacks=0;
    for(let i=0;i<15;i++)if(!learnJobSkill('bladeRhythm'))throw Error('Rhythm rank');
    if(!learnJobSkill('spiralDash')||rhythmBonus()!==10)throw Error('Dash unlock or mastery');
    for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
     if(!dx&&!dy)continue;
     keys.clear();if(dx)keys.add(dx>0?'ArrowRight':'ArrowLeft');if(dy)keys.add(dy>0?'ArrowDown':'ArrowUp');
     action=null;cool=0;p.mp=maxMP();p.spiralDebt=0;
     if(!castJobSkill('spiralDash')||Math.sign(action.dx)!==dx||Math.sign(action.dy)!==dy||p.mp!==maxMP()-15||Math.abs(action.power-basicPower()*1.2)>1e-6)throw Error('Dash direction damage MP');
     action.elapsed=.14;render(0,false,action);
    }
    if(p.bladeStacks!==8)throw Error('One rhythm stack per cast');
    keys.clear();p.spiralDebt=0;
    for(let i=0;i<4;i++){
     action=null;cool=0;p.mp=maxMP();
     if(Boolean(castJobSkill('spiralDash'))!==(i<3))throw Error('Dash charges');
    }
    if(spiralCharges()!==0)throw Error('Charge depletion');
    updateJobCombat(5);if(spiralCharges()!==1||rhythmBonus()!==10)throw Error('Rank 1 charge recovery or rhythm expiry');
    p.jobSkills.spiralDash=15;p.spiralDebt=3;updateJobCombat(2.99);if(spiralCharges()!==0)throw Error('Early charge recovery');
    updateJobCombat(.01);if(spiralCharges()!==1)throw Error('Max rank 3s recovery');
    p.spiralDebt=0;p.jobSkills.spiralDash=1;
    for(let i=0;i<25;i++)gainBladeRhythm();
    await Promise.all(['ring-male','ring-female','ring-fx'].map(id=>portraitLayer(id,'blade-dancer').decode()));
    p.jobSkills.bladeRing=0;jobCooldowns.bladeRing=0;
    action=null;cool=0;p.mp=maxMP();p.vy=0;
    if(!learnJobSkill('bladeRing')||!castJobSkill('bladeRing')||skillLocksMovement()||p.mp!==maxMP()-50||Math.abs(action.power-basicPower()*.25)>1e-6)throw Error('Moving ring cast damage MP');
    const ring=action,ringFrames=new Set();
    for(let i=0;i<16;i++){
     ring.elapsed=(i+.1)/32;
     ringFrames.add(render(0,false,ring));
    }
    if(ringFrames.size!==16)throw Error('Ring animation frames');
    const trailSamples=new Set();
    for(let step=0;step<96;step++){
     ring.elapsed=(step+.5)*5/96;
     const previousRows=ring.ringRows;
     g.clearRect(0,0,240,240);g.save();g.translate(120,145);g.scale(.30,.30);
     drawBladeRingTrails(g,ring,false);
     const rows=ring.ringRows;
     if(rows.length!==5||new Set(rows).size!==5||rows.some(row=>row<0||row>7))throw Error("Invalid simultaneous slashes");
     if(step%6!==0&&rows!==previousRows)throw Error("Slash selection changed mid-animation");
     drawBladeRingTrails(g,ring,true);
     if(ring.ringRows!==rows)throw Error("Front and back selection mismatch");g.restore();
     const pixels=g.getImageData(0,0,240,240).data;
     if(!pixels.some((v,i)=>i%4===3&&v>20))throw Error('Empty ring frame '+step);
     trailSamples.add(canvas.toDataURL());
    }
    if(trailSamples.size<6)throw Error('Missing distinct ring animation frames');
    ring.elapsed=ring.duration;
    tickBladeRing(ring);
    if(ring.ticks!==50)throw Error('Ring tick count');
    p.jobSkills.bladeRing=15;action=null;cool=0;p.mp=maxMP();jobCooldowns.bladeRing=0;
    if(!castJobSkill('bladeRing')||Math.abs(action.power-basicPower()*.5)>1e-6)throw Error('Max-rank ring damage');
    p.jobSkills.bladeRing=1;
    const stepSheet=portraitLayer('step-marks','blade-dancer');
    await stepSheet.decode();
    if(stepSheet.naturalWidth!==1776||stepSheet.naturalHeight!==888)throw Error('Blade Step effect sheet');
    const origin={x:p.x,y:p.y,dir:p.dir,vy:p.vy};
    const target={x:p.x+120,y:p.y,alive:true};
    const stepCast={kind:'bladeStep',elapsed:0,dir:p.dir};
    startBladeStep(stepCast,[target],1);
    const readyFrames=new Set();
    for(let i=0;i<8;i++){
     stepCast.elapsed=(i+.2)*.5/8;
     advanceBladeStep(stepCast);
     readyFrames.add(render(0,false,stepCast));
     if(p.x!==origin.x||p.y!==origin.y||stepCast.trail.length)throw Error('Dash launched during preparation');
    }
    if(readyFrames.size!==8)throw Error('Missing preparation poses');
    stepCast.elapsed=.586;
    advanceBladeStep(stepCast);
    if(!stepCast.marks.includes(target)||stepCast.trail.length<3||stepCast.burst)throw Error('Missing dash marks or echoes');
    Object.assign(p,origin);
    await Promise.all(['glaive-body','glaive-fx','glaive-icon'].map(id=>portraitLayer(id,'blade-dancer').decode()));
    action=null;cool=0;p.mp=maxMP();jobCooldowns.moonGlaive=0;
    if(!learnJobSkill('moonGlaive')||!castJobSkill('moonGlaive')||p.mp!==maxMP()-100||activeGlaive.spinMultiplier!==.25||activeGlaive.shardMultiplier!==1)throw Error('Glaive unlock, MP and cast damage');
    render(0,false,action);
    const afterThrow=p.mp;
    updateMainGlaive(activeGlaive,.15);updateMainGlaive(activeGlaive,.5);
    if(activeGlaive.phase!=='spin'||!castJobSkill('moonGlaive')||p.mp!==afterThrow)throw Error('Glaive reactivation');
    if(activeGlaive.phase!=='burst'||glaiveShards.length!==4)throw Error('Glaive split');
    castJobSkill('moonGlaive');
    if(glaiveShards.length!==4)throw Error('Duplicate glaive split');
    resetGlaive();
    if(rhythmBonus()!==30)throw Error('Rhythm cap');
    action=null;
    save();
    const saved = readCharacterSlot(activeCharacterSlot,true);
    if (saved.p.secondJob !== 'bladeDancer' || saved.p.equipment.weapon !== 'dualBlades') throw Error('Blade dancer save failed');
   });
   console.log('PASS installed blade dancer 91 SP, growth, 5s rhythm, 3s charge, MP, card, save, animations',gender);
  }
 } finally {
  if (app) await app.close();
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}
verify(process.argv[2]).catch(error => {console.error(error);process.exitCode=1;});
