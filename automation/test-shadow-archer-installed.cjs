'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright-core');

async function verify(executablePath) {
 const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'littleleaf-shadow-'));
 let app;
 try {
  app = await _electron.launch({executablePath, env:{...process.env, LITTLELEAF_TEST_PROFILE:profile}});
  const page = await app.firstWindow();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="male"]').click();
  await page.locator('#newCharacterName').fill('단궁검증');
  await page.locator('#createCharacter').click();
  await require('./test-opening.cjs')(page,'male',false);
  await page.waitForFunction(() => started && characterCreated && !window.leafLoading);
  for (const gender of ['male', 'female']) {
   await page.evaluate(gender => {
    if (menuOpen) closeMenu();
    custom.gender = gender;
    p.job = 'archer';
    p.secondJob = null;
    p.level = 60;
    p.map = KING_WELCOME;
    p.kingTokens = KING_TOKEN_GOAL;
    p.equipment = {weapon:'shortbow', armor:true};
    initializeCharacterState();
    openMenu('secondJob');
   }, gender);
   const card = page.locator('#chooseShadowArcher');
   assert.equal(await card.isEnabled(), true);
   assert.equal(await card.locator('img').getAttribute('src'), 'assets/job-cards/shadowArcher-'+gender+'.webp');
   await card.locator('img').evaluate(image => image.decode());
   // Exactly the same filled-art frame used by Paladin and Blade Dancer.
   const frame = await card.locator('img').evaluate(image => {
    const art = image.parentElement, box = art.getBoundingClientRect(), img = image.getBoundingClientRect();
    const backdrop = getComputedStyle(art,'::before').backgroundImage;
    return {className:art.className, backdrop, fit:getComputedStyle(image).objectFit,
     frameWidth:box.width, frameHeight:box.height, imgWidth:img.width, imgHeight:img.height,
     imagePath:image.getAttribute('src')};
   });
   assert.equal(frame.className,'warrior-card-art');
   assert(frame.backdrop.includes(frame.imagePath),'Portrait extension uses the same gender-specific artwork');
   assert(frame.frameWidth>0&&frame.frameHeight>0);
   assert(Math.abs(frame.frameWidth-frame.imgWidth)<1&&Math.abs(frame.frameHeight-frame.imgHeight)<1,'Image fills the complete card art frame');
   assert.equal(frame.fit,frame.frameWidth/frame.frameHeight>=.75?'contain':'cover');
   await card.click();
   await page.waitForFunction(() => isShadowArcher() && p.equipment.weapon === 'shortbow' && !menuOpen && !window.leafLoading);
   await page.evaluate(async () => {
    const views=shadowViews;
    await Promise.all(views.map(v=>shadowArcherImage(v).decode()));
    const drawn=[];
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    const draw=g.drawImage.bind(g);
    g.drawImage=(image,...args)=>{drawn.push([image.src,args[0]]);draw(image,...args);};
    for(const kind of ['rock','punch']){
     for(let i=0;i<8;i++)hero(g,100,160,.85,0,{kind,dir:1,elapsed:(i+.1)/8,duration:1},false,false);
     const frames=drawn.slice(-8);
     if(!frames.every(([src,x],i)=>src.endsWith('-'+kind+'.webp')&&x===i*256))throw Error('Incorrect '+kind+' frames');
    }
    p.vy=0;adventurerLandingTime=0;weaponIdleTime=0;
    hero(g,100,160,.85,0,null,false,true);
    hero(g,100,160,.85,0,null,false,false);
    hero(g,100,160,.85,11,null,false,false);
    p.vy=-300;hero(g,100,160,.85,0,null,false,false);p.vy=0;
    if(!['front','side','walk','jump'].every((v,i)=>drawn.slice(-4)[i][0].endsWith('-'+v+'.webp')))throw Error('Wrong shadow archer views');
    for(const air of [false,true]){
     p.vy=air?-300:0;action=null;cool=0;hit();
     if(action?.airVolley!==air||action.shadowShots!==0||!action.hit)throw Error('Shadow volley setup');
     const before=projectiles.length;
     for(let i=0;i<8;i++){
      action.elapsed=action.duration*(i+.01)/8;
      advanceShadowVolley(action);hero(g,100,160,.85,0,action,false,false);
      if(action.shadowShots!==Math.min(3,Math.floor(i/2)))throw Error('Volley timing');
      if(!drawn.at(-1)[0].endsWith(air?'-air-triple.webp':'-triple.webp'))throw Error('Volley sheet');
     }
     if(projectiles.length!==before+3||!projectiles.slice(-3).every(r=>r.shadowArrow))throw Error('Volley projectile count');
    }
    action=null;p.vy=0;idleWeapon='shortbow';weaponIdleTime=idleStillDuration+1.3;
    hero(g,100,160,.85,0,null,false,false);
    if(!drawn.at(-1)[0].endsWith('-crow.webp'))throw Error('Crow idle');
    action=null;p.y=GROUND;p.vy=0;
    if(p.jobSkills.shadowStep!==1||!jump()||!shadowStepReady)throw Error('First shadow jump');
    update(.016);
    if(!jump()||!shadowPad||jump())throw Error('Double jump allowance');
    const contact=shadowPad.y;
    update(.03);if(p.y!==contact)throw Error('Shadow step contact');
    for(let i=0;i<8;i++)update(.02);
    if(p.y>=contact||jump())throw Error('Shadow step ascent');
    for(let i=0;i<120&&p.vy!==0;i++)update(.016);
    if(shadowPad||!jump()||!shadowStepReady)throw Error('Shadow step landing reset');
    shadowStepReady=false;p.y=GROUND;p.vy=0;
    if(p.jobSkills.shadowEnchant!==1||advancementPoints()!==91)throw Error('Free enchant and 91 SP');
    p.jobSkills.blackShade=0;
    if(learnJobSkill('shadowLegion'))throw Error('Ultimate must be quest-only');
    for(let i=1;i<17;i++)if(!learnJobSkill('shadowEnchant'))throw Error('Enchant learn');
    for(let i=0;i<14;i++)if(!learnJobSkill('blackShade'))throw Error('Shade learn');
    const base=basicPower();
    if(!learnJobSkill('blackShade')||Math.abs(basicPower()/base-1.1)>1e-7)throw Error('Master attack bonus');
    action=null;cool=0;p.mp=maxMP();jobCooldowns.shadowEnchant=0;
    if(!castJobSkill('shadowEnchant')||shadowEnchantTime!==10||p.mp!==maxMP()-30)throw Error('Enchant cast');
    hero(g,100,160,.85,0,action,false,false);
    if(!drawn.at(-1)[0].endsWith('-enchant.webp'))throw Error('Enchant artwork');
    const oldMobs=mobs;
    mobs=[0,130,240].map(n=>Object.assign(spawn(1000+n),{hp:100000,maxHP:100000}));
    const [original,left,right]=mobs;
    action=null;cool=0;projectiles=[];p.dir=1;p.x=925;hit();
    action.elapsed=action.duration;advanceShadowVolley(action);
    if(projectiles.length!==3||!projectiles.every(r=>r.enchanted))throw Error('Three enchanted shots');
    for(let i=0;i<80;i++)update(.01);
    if(![original,left,right].every(m=>m.darkMarks===3))throw Error('Primary and homing hit stacks '+mobs.map(m=>m.darkMarks));
    markDarkTarget(left,1);markDarkTarget(left,1);
    const phantom=jobFX.find(f=>f.kind==='blackShade'&&f.target===left);
    if(!phantom||left.darkMarks!==0||phantom.gender!==custom.gender)throw Error('Five-stack shade');
    const before=left.hp;updateJobCombat(.28);updateJobCombat(.04);
    if(Math.abs(before-left.hp-basicPower()*2.5)>.001)throw Error('Single shade strike');
    for(let i=0;i<11;i++)updateJobCombat(1);
    if(shadowEnchantTime!==0)throw Error('Buff expiry');
    p.jobSkills.abyssPiercer=1;p.mp=maxMP();action=null;cool=0;jobCooldowns.abyssPiercer=0;
    if(!castJobSkill('abyssPiercer')||action.impactAt!==.6)throw Error('Greatbow cast');
    hero(g,100,160,.85,0,action,false,false);
    if(!drawn.at(-1)[0].endsWith('-greatbow.webp'))throw Error('Greatbow pose');
    for(const dir of [-1,1]){
     p.x=1400;p.y=GROUND;projectiles=[];
     mobs=Array.from({length:10},(_,i)=>Object.assign(spawn(p.x+dir*(60+90*i)),{hp:100000,maxHP:100000})).reverse();
     const hp=100000,damage=basicPower()*6.5;
     applyHit({...action,dir});const arrow=projectiles[0];
     if(projectiles.length!==1||arrow.kind!=='greatArrow')throw Error('Greatbow release');
     for(let i=0;i<20&&arrow.life>0;i++)advanceGreatArrow(arrow,.025);
     if(arrow.hits.size!==8||mobs.some((m,i)=>Math.abs(m.hp-(i<2?hp:hp-damage))>.001))throw Error('Greatbow piercing limit');
    }
    mobs=oldMobs;action=null;cool=0;
    const spBeforeQuest=advancementPoints();
    p.map=KING_WELCOME;p.x=WELCOME_MENTOR_X;
    if(!talkShadowLegionQuest()||p.shadowLegionQuest!==0||p.jobSkills.shadowLegion)throw Error('Quest acceptance');
    p.map=CAPITAL_ROAD;
    for(let i=0;i<shadowLegionQuestGoal;i++)recordShadowLegionQuestKill();
    p.map=KING_WELCOME;
    if(!talkShadowLegionQuest()||p.jobSkills.shadowLegion!==1||advancementPoints()!==spBeforeQuest)throw Error('Quest reward or SP');
    p.mp=249;jobCooldowns.shadowLegion=0;
    if(castJobSkill('shadowLegion')||p.mp!==249)throw Error('Ultimate MP gate');
    if(JOB_SKILLS.shadowLegion.mp!==250)throw Error('Ultimate cost');
    save();
    const saved=readCharacterSlot(activeCharacterSlot,true);
    if(saved.p.secondJob!=='shadowArcher'||saved.p.equipment.weapon!=='shortbow')throw Error('Shadow archer save');
   });
   console.log('PASS installed shadow archer',gender);
  }
  for(const gender of ['male','female']){
   await page.evaluate(gender=>{
    custom.gender=gender;p.job='archer';p.secondJob=null;p.level=60;
    loadMap(KING_WELCOME);p.kingTokens=KING_TOKEN_GOAL;openMenu('secondJob');
   },gender);
   const card=page.locator('#chooseHeavyArcher');
   await card.locator('img').evaluate(img=>img.decode());
   await card.click();
   await page.waitForFunction(()=>isHeavyArcher()&&p.equipment.weapon==='longbow'&&!menuOpen&&!window.leafLoading);
   await page.evaluate(async()=>{
    if(p.jobSkills.siegeMode!==1||p.jobSkills.fiveVolley!==1||p.jobSkills.heavyPierce!==undefined||p.jobSkills.bombArrow||p.jobSkills.fragmentBloom||p.jobSkills.lockOn||p.jobSkills.chargeShot||p.jobSkills.skyBomb||p.jobSkills.siegeMarch||advancementPoints()!==91)throw Error('Heavy archer free skills and SP');
    for(const id of ['fragmentBloom','lockOn','chargeShot','skyBomb'])if(!learnJobSkill(id))throw Error('Learn Heavy archer '+id);
    const views=['front','side','walk','jump','rock','punch'];
    await Promise.all(heavyViews.map(view=>heavyArcherImage(view).decode()));
    const g=document.createElement('canvas').getContext('2d'),frames=[];
    g.drawImage=(image,...args)=>frames.push([image.src,args[0]]);
    p.vy=0;adventurerLandingTime=0;weaponIdleTime=0;
    for(const view of views){
     const animated=view==='punch'||view==='rock';
     for(let i=0;i<(animated?8:1);i++){
      p.vy=view==='jump'?-300:0;
      const pose=animated?{kind:view,dir:1,elapsed:(i+.1)/8,duration:1}:null;
      hero(g,100,160,.85,view==='walk'?1:0,pose,false,view==='front');
      const [src,sx]=frames.at(-1);
      if(!src.endsWith(custom.gender+'-'+view+'.webp')||(animated&&sx!==256*i))throw Error('Heavy archer '+view+' '+i);
     }
    }
    for(const view of heavySkillViews){
     hero(g,100,160,.85,0,{kind:view,elapsed:.5,duration:1,dir:1},false,false);
     if(!frames.at(-1)[0].endsWith('-'+view+'.webp'))throw Error('Heavy skill '+view);
    }
    idleWeapon='longbow';weaponIdleTime=idleStillDuration+1.5;p.vy=0;
    hero(g,100,160,.85,0,null,false,false);
    if(!frames.at(-1)[0].endsWith('-rest.webp'))throw Error('Heavy rest');
    heavyBasicIndex=0;
    for(const step of [0,1,2,0]){
     action=null;cool=0;hit();
     if(action?.heavyShot!==step||action.duration<.65)throw Error('Heavy shot sequence');
     action.elapsed=action.impactAt;
     hero(g,100,160,.85,0,action,false,false);
     if(!frames.at(-1)[0].endsWith(step===2?'-finish.webp':'-basic.webp'))throw Error('Heavy shot art');
     const count=projectiles.length;applyHit(action);
     if(projectiles.length!==count+1||projectiles.at(-1).heavyArt!==(step===2?'heavy-arrow':'arrow'))throw Error('Heavy projectile');
    }
    if(projectiles.at(-1).pierce!==Infinity)throw Error('Basic arrow piercing');
    action=null;cool=0;p.y=GROUND;p.vy=0;p.hp=maxHP();
    if(p.jobSkills.siegeMode!==1||!castJobSkill('siegeMode'))throw Error('Siege advancement');
    const siegeCount=()=>projectiles.filter(r=>r.heavyArt==='siege-arrow').length;
    const siegeX=p.x;
    for(let i=0;i<110;i++)update(.02);
    if(!action?.waiting||siegeCount())throw Error('Siege fired without attack input');
    hit();
    for(let i=0;i<74;i++)update(.02);
    if(siegeCount()||p.x!==siegeX||!skillLocksMovement())throw Error('Early siege release');
    update(.021);
    if(siegeCount()!==1||projectiles.find(r=>r.heavyArt==='siege-arrow').pierce!==Infinity)throw Error('Siege release');
    hero(g,100,160,.85,0,action,false,false);
    if(!frames.at(-1)[0].endsWith('-siege.webp')||frames.at(-1)[1]!==1152)throw Error('Siege release frame');
    for(let i=0;i<87;i++)update(.02);
    if(!action?.waiting||action.elapsed!==0)throw Error('Siege auto reload');
    hit();if(action.waiting)throw Error('Second manual siege attack '+JSON.stringify({hp:p.hp,vy:p.vy,menuOpen,loading:window.leafLoading,started}));
    if(!castJobSkill('siegeMode')||skillLocksMovement())throw Error('Siege cancel');
    // Charge shot remains usable from the existing siege stance with the 50% arrow bonus.
    action=null;cool=0;jobCooldowns.chargeShot=0;p.mp=maxMP();
    if(!castJobSkill('siegeMode'))throw Error('Siege before charge');
    const siegeStance=action,projectileCount=projectiles.length;
    if(!withScholarInput('KeyZ',()=>castJobSkill('chargeShot'))||action.resumeSiege!==siegeStance)throw Error('Charge in siege');
    action.elapsed=3;releaseScholarInput('KeyZ');
    if(projectiles.length!==projectileCount+1||Math.abs(projectiles.at(-1).amount-basicPower()*8*1.5)>.001)throw Error('Siege charge damage');
    if(!castJobSkill('siegeMode'))throw Error('Cancel siege charge');
    for(const [held,stage,multiplier] of [[0,1,1.5],[1.499,1,1.5],[1.5,2,5],[2.999,2,5],[3,3,8]]){
     action=null;cool=0;jobCooldowns.chargeShot=0;p.mp=maxMP();
     const source=stage===2?7:'KeyZ',count=projectiles.length;
     if(!withScholarInput(source,()=>castJobSkill('chargeShot')))throw Error('Charge start');
     action.elapsed=held;
     hero(g,100,160,.85,0,action,false,false);
     for(let i=0;i<8;i++){
      const elapsed=(stage-1)*1.5+(i+.5)*1.5/8;
      hero(g,100,160,.85,0,{...action,elapsed,startedAt:performance.now()},false,false);
      const [src,sx]=frames.at(-1);
      if(!src.endsWith(custom.gender+'-charge-hold-'+stage+'.webp')||sx!==256*i)throw Error('Charge hold frame '+stage+'/'+i);
     }

     releaseScholarInput('KeyX');
     if(projectiles.length!==count||!skillLocksMovement())throw Error('Charge hold');
     releaseScholarInput(source);releaseScholarInput(source);
     const arrow=projectiles.at(-1);
     if(projectiles.length!==count+1||arrow.chargeStage!==stage||arrow.vx!==2520*arrow.dir||Math.abs(arrow.amount-basicPower()*multiplier)>.001||arrow.pierce!==Infinity)throw Error('Charge release '+held);
    }
    action=null;
    const skyOrigin=p.x,skySlot=keyboardControl('skyBomb');
    p.mp=maxMP();cool=0;jobCooldowns.skyBomb=0;projectiles=[];
    withScholarInput('KeyB',()=>ACTIONS[skySlot]());
    if(action?.kind!=='skyBomb')throw Error('Sky bomb slot');
    const initialX=action.targetX;
    keys.add('ArrowRight');update(.12);keys.delete('ArrowRight');
    if(action.targetX<=initialX||p.x!==skyOrigin)throw Error('Mobile aim or movement lock');
    const targetX=action.targetX;
    releaseScholarInput('KeyX');if(projectiles.length)throw Error('Foreign release');
    releaseScholarInput('KeyB');releaseScholarInput('KeyB');
    const shell=projectiles[0];
    if(projectiles.length!==1||!shell.skyBomb||shell.targetX!==targetX)throw Error('Sky bomb release');
    const oldTargets=mobs;
    const victim=Object.assign(spawn(targetX,shell.targetY),{hp:100000,maxHP:100000});
    mobs=[victim];
    advanceSkyBomb(shell,.99);if(victim.hp!==100000)throw Error('Early sky impact');
    advanceSkyBomb(shell,.011);const remaining=victim.hp;
    advanceSkyBomb(shell,.1);if(Math.abs(remaining-(100000-basicPower()*10))>.001||victim.hp!==remaining)throw Error('Sky impact count or damage');
    mobs=oldTargets;projectiles=[];action=null;
    const oldPower=basicPower();
    for(let level=1;level<=14;level++)if(!learnJobSkill('bombArrow'))throw Error('Learn bomb arrow');
    if(Math.abs(basicPower()/oldPower-1)>1e-7||!learnJobSkill('bombArrow'))throw Error('Bomb mastery only at max');
    if(Math.abs(basicPower()/oldPower-1.1)>1e-7)throw Error('Bomb mastery attack');
    bombChargeTime=0;bombReady=false;tickBombArrow(2.99);
    if(bombReady)throw Error('Bomb early');
    tickBombArrow(.01);
    if(!bombReady)throw Error('Bomb missing');
    applyHit({kind:'fiveVolley',dir:1});
    if(projectiles.slice(-5).filter(r=>r.bombPower).length!==1||bombReady||Math.abs(projectiles.slice(-5).find(r=>r.bombPower).bombPower-basicPower()*3.5)>.001)throw Error('Bomb volley charge');
    for(const id of heavyPaidSkills)while(p.jobSkills[id]<JOB_SKILLS[id].max)if(!learnJobSkill(id))throw Error('Max Heavy skill '+id);
    if(advancementPoints()!==0||heavySpent()!==91||learnJobSkill('siegeMarch'))throw Error('Heavy archer max SP or quest gate');
    p.map=KING_WELCOME;p.x=WELCOME_MENTOR_X;
    if(!talkSiegeMarchQuest()||p.siegeMarchQuest!==0||p.jobSkills.siegeMarch)throw Error('March quest acceptance');
    p.map=CAPITAL_ROAD;
    for(let i=0;i<siegeMarchQuestGoal;i++)recordSiegeMarchQuestKill();
    p.map=KING_WELCOME;
    if(!talkSiegeMarchQuest()||p.jobSkills.siegeMarch!==1||advancementPoints()!==0)throw Error('March quest reward/SP');
    save();const slot=readCharacterSlot(activeCharacterSlot,true);
    if(slot.p.secondJob!=='heavyArcher'||slot.p.equipment.weapon!=='longbow')throw Error('Heavy archer save');
   });
   console.log('PASS installed heavy archer',gender);
  }
 } finally {
  if (app) await app.close();
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}
verify(process.argv[2]).catch(error => {console.error(error);process.exitCode=1;});
