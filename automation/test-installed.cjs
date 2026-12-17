const { _electron: electron } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { verifyElementalVortex } = require('./test-vortex-installed.cjs');

function verifyAssets(source, installed) {
  let count = 0;
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(installed, entry.name);
    if (entry.isDirectory()) count += verifyAssets(from, to);
    else {
      const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
      assert.equal(digest(to), digest(from), from);
      count++;
    }
  }
  return count;
}

async function verifySkillDragWheel(page) {
  const before = await page.evaluate(() => ({
    key: characterSlotKey(activeCharacterSlot),
    saved: localStorage.getItem(characterSlotKey(activeCharacterSlot)),
    skillTab
  }));
  try {
    await page.evaluate(() => {
      if(menuOpen)closeMenu();
      p.job='mage';p.secondJob='elementalMaster';p.level=60;
      p.equipment={weapon:'distanceStaff',armor:true};p.jobSkills={lightningJudgment:1};
      initializeCharacterState();openMenu('skills');showSkillTab('advancement');
    });
    const icon = page.locator('#jobcard-lightningJudgment img');
    await icon.scrollIntoViewIfNeeded();
    const start = await page.locator('#skillsPanel').evaluate(panel => panel.scrollTop);
    assert.ok(start > 120, 'The lower skill must require scrolling to reach the keyboard');
    const point = await icon.boundingBox();
    assert.ok(point, 'The learned lightning skill icon must be visible');
    await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
    await page.mouse.down();
    await page.mouse.move(point.x + point.width / 2 + 8, point.y + point.height / 2);
    assert.equal(await page.locator('.binding-ghost').count(), 1);
    await page.mouse.wheel(0, -120);
    await page.waitForFunction(top => $('skillsPanel').scrollTop < top - 1, start);
    const up = await page.locator('#skillsPanel').evaluate(panel => panel.scrollTop);
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(top => $('skillsPanel').scrollTop > top + 1, up);
    assert.equal(await page.locator('.binding-ghost').count(), 1, 'Wheel input must preserve the held icon');
    assert.equal(await page.locator('.game-window').evaluate(panel => panel.scrollTop), 0, 'The outer window must remain fixed');
    await page.mouse.wheel(0, -10000);
    await page.waitForFunction(() => $('skillsPanel').scrollTop === 0);
    const key = await page.locator('#bindingRows [data-code="KeyJ"]').boundingBox();
    assert.ok(key, 'The keyboard must be visible after scrolling up');
    await page.mouse.move(key.x + key.width / 2, key.y + key.height / 2, { steps: 4 });
    assert.equal(await page.locator('#bindingRows [data-code="KeyJ"].binding-hover').count(), 1);
    await page.mouse.up();
    await page.waitForFunction(() => controlOnKey('KeyJ') === keyboardControl('lightningJudgment'));
    assert.equal(await page.locator('.binding-ghost, .binding-hover').count(), 0, 'Drop must clean up the drag');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot))).p.bindings[keyboardControl('lightningJudgment')]), 'KeyJ');

    const panel = await page.locator('#skillsPanel').boundingBox();
    await page.mouse.move(panel.x + panel.width * .75, panel.y + panel.height - 24);
    await page.mouse.wheel(0, 240);
    await page.waitForFunction(() => $('skillsPanel').scrollTop > 0);
    assert.equal(await page.locator('.binding-ghost').count(), 0, 'Ordinary wheel input after release must not start another drag');
    await icon.click();
    await page.locator('#bindingRows [data-code="KeyL"]').click();
    assert.equal(await page.evaluate(() => controlOnKey('KeyL') === keyboardControl('lightningJudgment')), true, 'Click-to-bind must still work');
    console.log('PASS installed skill drag: native wheel up/down, fixed outer window, lower skill drop, saved key, normal scrolling and click assignment.');
  } finally {
    await page.mouse.up();
    await page.evaluate(before => {
      if(menuOpen)closeMenu();
      localStorage.setItem(before.key,before.saved);
      restoreCharacterSlot(activeCharacterSlot);initializeCharacterState();restoreCharacterQuickbar();
      skillTab=before.skillTab;loadMap(p.map);hud();
    }, before);
  }
  await page.waitForFunction(() => !window.leafLoading);
}

async function verifyElementalReactions(page) {
  const result = await page.evaluate(async () => {
    const slot=characterSlotKey(activeCharacterSlot),saved=localStorage.getItem(slot);
    try {
      if(menuOpen)closeMenu();
      p.job='mage';p.secondJob='elementalMaster';p.level=60;
      p.equipment={weapon:'distanceStaff',armor:true};p.jobSkills={elementBurst:1,seasonCrown:18};
      initializeCharacterState();loadMap(2);
      await Promise.all(playerEntryImages().map(image=>image.decode()));
      const deadline=performance.now()+20000;
      while(window.leafLoading){
        if(performance.now()>deadline)throw Error('Elemental reaction scene did not finish loading');
        await new Promise(resolve=>setTimeout(resolve,25));
      }
      p.x=400;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.mp=maxMP();p.hp=maxHP();
      cam=cameraForPlayer();menuOpen=null;action=null;cool=0;jobCooldowns={};immune=9999;
      p.crownMask=0;p.crownOrder=[];p.crownBoostRemaining=0;
      const target=x=>({...spawn(x),x,home:x,y:GROUND,base:GROUND,hp:1e8,maxHP:1e8,alive:true,stun:100,knock:0});
      const dual=target(580),volt=target(760),clean=target(920);mobs=[dual,volt,clean];
      applyElementalStatus(dual,'fire');applyElementalStatus(dual,'ice');applyElementalStatus(volt,'volt');
      if(!castJobSkill('elementBurst'))throw Error('Native elemental burst rejected');
      function advance(seconds){while(seconds>1e-8){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
      advance(.46);
      const bursts=jobFX.filter(f=>f.phase==='burst');
      const own=m=>bursts.filter(f=>f.target===m).map(f=>f.element).sort().join(',');
      if(own(dual)!=='fire,ice'||own(volt)!=='volt'||own(clean)!=='')throw Error('Native per-monster explosion mismatch');
      if(seasonCrownElements().length!==3)throw Error('Native elemental charges missing');
      action=null;cool=0;jobFX=[];mobs=[target(580),target(760)];hit();advance(.13);
      if(seasonCrownElements().join(',')!=='ice,volt')throw Error('Native basic did not consume its leftmost fire charge');
      advance(.74);
      if(!activeElementalElements(mobs[1]).includes('fire')||seasonCrownElements().length!==2)throw Error('Consumed fire was lost before refraction or spent more than once');
      chargeSeasonCrown('fire');chargeSeasonCrown('earth');
      if(Math.abs(seasonCrownBoostTime()-10)>.00001)throw Error('Native fourth charge did not start ten seconds');
      const elements=seasonCrownElements();
      const atlas=portraitLayer('status-elements','elemental-master');await atlas.decode();
      if(!atlas.naturalWidth||!atlas.naturalHeight)throw Error('Elemental status atlas failed to decode');
      const iconPixels=[],iconFingerprints=[];
      for(const element of ['fire','ice','earth','volt']){
        ctx.save();ctx.resetTransform();ctx.globalAlpha=1;ctx.clearRect(0,0,W,H);
        drawElementalStatusIcon(element,64,64,32);
        const pixels=ctx.getImageData(48,48,32,32).data;ctx.restore();
        let count=0,hash=2166136261;
        for(let i=0;i<pixels.length;i++){hash=Math.imul(hash^pixels[i],16777619);if(i%4===3&&pixels[i]>32)count++;}
        if(count<80)throw Error('Blank or unreadable elemental status icon: '+element);
        iconPixels.push(count);iconFingerprints.push(hash>>>0);
      }
      if(new Set(iconFingerprints).size!==4)throw Error('Status icons are not distinct');
      const frame=angle=>{
        ctx.save();ctx.resetTransform();ctx.globalAlpha=1;ctx.clearRect(0,0,W,H);
        drawSeasonCrownRune(200,200,160,angle,elements);
        const pixels=ctx.getImageData(100,100,200,200).data;ctx.restore();return pixels;
      };
      const first=frame(0),second=frame(Math.PI/4);
      let visible=0,different=0;
      for(let i=3;i<first.length;i+=4){if(first[i]>32)visible++;if(first[i]!==second[i])different++;}
      if(visible<1500||different<300)throw Error('Four-element crown circle is blank or not rotating');
      action=null;cool=0;jobFX=[];mobs=[target(720)];hit();advance(.13);
      if(!jobFX.some(f=>f.phase==='crownOrbit')||mobs[0].hp!==1e8)throw Error('Native crown did not launch a travelling projectile');
      advance(.55);
      if(mobs[0].hp===1e8||activeElementalElements(mobs[0]).length!==4)throw Error('Native crown contact missing damage or four statuses');
      const contactElements=activeElementalElements(mobs[0]).length;
      draw();
      advance(seasonCrownBoostTime()-.01);
      if(!(seasonCrownBoostTime()>0)||p.crownMask!==15)throw Error('Native crown expired before its ten-second duration');
      advance(.02);
      if(seasonCrownBoostTime()!==0||p.crownMask!==0||seasonCrownElements().length)throw Error('Native crown did not clear after ten seconds');
      action=null;cool=0;jobFX=[];hit();advance(.13);
      if(action?.crownOrbit||jobFX.some(f=>f.phase==='crownOrbit'))throw Error('Native basic stayed transformed after expiry');
      return {explosions:bursts.length,chargedElements:elements.length,visiblePixels:visible,rotatedPixels:different,contactElements,iconPixels,expired:true};
    } finally {
      if(menuOpen)closeMenu();
      localStorage.setItem(slot,saved);restoreCharacterSlot(activeCharacterSlot);
      initializeCharacterState();restoreCharacterQuickbar();loadMap(p.map);hud();
    }
  });
  assert.equal(result.explosions,3);assert.equal(result.chargedElements,4);assert.equal(result.contactElements,4);assert.equal(result.expired,true);assert.equal(result.iconPixels.length,4);
  console.log('PASS installed elemental explosions, charge consumption, ten-second crown expiry, four status icons, rotation and projectile collision:',JSON.stringify(result));
  await page.waitForFunction(() => !window.leafLoading);
}

async function verify(executablePath) {
  const source = path.join(__dirname, '..', 'dist');
  console.log('Verified installed game files:', verifyAssets(source, path.join(path.dirname(executablePath), 'resources', 'dist')));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'littleleaf-test-'));
  let app;
  async function launch() {
    app = await electron.launch({ executablePath, env: { ...process.env, LITTLELEAF_TEST_PROFILE: profile } });
    const page = await app.firstWindow();
    await page.locator('#titleStart').waitFor();
    assert.equal(page.url(), 'leaf://game/index.html');
    return page;
  }
  try {
    let page = await launch();
    for (const expected of [true, false]) {
      // Hosted Windows has no interactive desktop. Deliver the Electron input
      // event to the installed handler and check the actual BrowserWindow state.
      const consumed = await app.evaluate(({ BrowserWindow }) => {
        const contents = BrowserWindow.getAllWindows()[0].webContents;
        let consumed = false;
        const event = { preventDefault() { consumed = true; } };
        contents.emit('before-input-event', event, { key: 'F11', type: 'keyDown', isAutoRepeat: false });
        return consumed;
      });
      assert.equal(consumed, true);
      const deadline = Date.now() + 8000;
      while (await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen()) !== expected) {
        assert.ok(Date.now() < deadline, 'Native F11 should set fullscreen to ' + expected);
        await page.waitForTimeout(100);
      }
    }
    // Render the shipped synthesis functions in Chromium without a speaker device.
    const audioSource = fs.readFileSync(path.join(source, 'audio.js'), 'utf8');
    const marker = ' return {enableCutinAudio,start,play,';
    assert.ok(audioSource.includes(marker));
    const offlineSource = audioSource.replace(marker, `
      async function measureCue(cue) {
        const offline = new OfflineAudioContext(1, 24000, 48000);
        ctx = new Proxy(offline, { get(obj, key) {
          if (key === 'state') return 'running';
          const value = obj[key];
          return typeof value === 'function' ? value.bind(obj) : value;
        }});
        effects = offline.createGain();
        effects.connect(offline.destination);
        play(cue);
        const pcm = (await offline.startRendering()).getChannelData(0);
        return pcm.reduce((sum, value) => sum + value * value, 0);
      }
      return {measureCue,enableCutinAudio,start,play,`);
    const cues = ['judgmentPortal','judgmentSweep','judgmentReturn','judgmentFracture','cavalryPortal','cavalryHooves','cavalrySmoke','groundScrape','groundBurst','breakerClang','breakerClangHeavy','breakerDrive','breakerJab','breakerDetonate','cardSnap','cardSpinSweep','cardOrbitDeal','cardWhistle','cardSalvo',
      'cardBurst','cardTempoReady','cardRicochet','cardCycloneThrow','cardCycloneWind','glacierWind','glacierFall','glacierBreak','earthGate','earthLaunch','earthImpact'];
    const energies = await page.evaluate(`(async () => { ${offlineSource}
      const results = [];
      for (const cue of ${JSON.stringify(cues)}) results.push(await leafSound.measureCue(cue));
      return results;
    })()`);
    for (const [index, energy] of energies.entries()) {
      assert.ok(Number.isFinite(energy) && energy > .001, 'Audible cue: ' + cues[index]);
    }
    console.log('PASS installed wildcard effects: ' + cues.join(', '));
    const earthAudio = require('./test-earth-audio.cjs');
    const earthMetrics = await page.evaluate(earthAudio.browserExpression());
    console.log('PASS installed earth audio PCM, dense barrage peak, onset, tail, and mute:', JSON.stringify(earthMetrics));
    const lightningAudio = require('./test-lightning-audio.cjs');
    const lightningMetrics = await page.evaluate(lightningAudio.browserExpression());
    console.log('PASS installed lightning audio PCM, eight-target volume, onset, tails and mute:', JSON.stringify(lightningMetrics));
    const vortexAudio = require('./test-vortex-audio.cjs');
    let vortexAudioError;
    try {
      const vortexMetrics = await page.evaluate(vortexAudio.browserExpression());
      console.log('PASS installed elemental vortex audio PCM, complete cast, onset, tails and mute:', JSON.stringify(vortexMetrics));
    } catch (error) {
      // Retain the release gate while also exercising the native cinematic and combat path.
      vortexAudioError=error;
      console.error('Elemental vortex audio verification failed:',error.message);
    }
    const duration = await page.evaluate(async () => {
      const bytes = await (await fetch('assets/music/fern-and-feather.mp3')).arrayBuffer();
      const ctx = new AudioContext();
      try { return (await ctx.decodeAudioData(bytes)).duration; }
      finally { await ctx.close(); }
    });
    assert.ok(duration > 0);
    await page.locator('#titleStart').click();
    await page.locator('#slotList button').first().click();
    await page.locator('[data-gender="female"]').click();
    await page.locator('#newCharacterName').fill('설치확인');
    await page.locator('#createCharacter').click();
  await require('./test-opening.cjs')(page,'female',false);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('little-leaf-v1'))?.characterCreated);
    await app.close();
    app = null;
    page = await launch();
    await page.locator('#titleStart').click();
    await page.locator('#slotList button').filter({ hasText: '설치확인' }).click();
    await page.locator('#enterSlot').click();
    await page.waitForFunction(() => started && custom.name === '설치확인' && custom.gender === 'female');
    // Exercise the entire portrait button, including artwork loading and the existing eligibility gate.
    await page.evaluate(async()=>{
      const ids=[...JOBS.water.skills,...waterAdvanced];
      if(new Set(ids.map(jobSkillIcon)).size!==12)throw Error('Water icon count');
      await Promise.all(ids.map(id=>{const im=new Image();im.src=jobSkillIcon(id);return im.decode()}));
      const old={job:p.job,secondJob:p.secondJob,level:p.level,jobSkills:p.jobSkills,equipment:p.equipment};
      try{
        Object.assign(p,{job:'water',secondJob:'tanjiro',level:60,equipment:{weapon:null,armor:false},jobSkills:{waterWhirlpool:1}});
        const mp=maxMP();
        if(advancementPoints()!==91||!JOB_SKILLS.hinokamiEnbu.freeSP)throw Error('Free water ranks');
        for(const id of waterAdvanced)p.jobSkills[id]=JOB_SKILLS[id].max;
        initJobState();
        if(waterSpent()!==91||advancementPoints()!==0||maxMP()!==mp+300||waterAdvanced.some(id=>p.jobSkills[id]!==JOB_SKILLS[id].max))throw Error('Water mastery or MP');
      }finally{Object.assign(p,old)}
    });
    console.log('PASS: 12 water icons, SP, mastery loading and MP.');
    const breakerCard = await page.evaluate(async () => {
      const slot = characterSlotKey(activeCharacterSlot);
      const before = localStorage.getItem(slot);
      try {
        p.job='fighter';p.secondJob=null;p.level=30;p.map=KING_WELCOME;p.kingTokens=KING_TOKEN_GOAL;
        initializeCharacterState();openMenu('secondJob');
        const cards = Array.from(document.querySelectorAll('#advancementCards button.character-card:not([hidden])'));
        await Promise.all(cards.map(card=>card.querySelector('img').decode()));
        if(cards.length!==3||cards.some(card=>card.hidden||card.disabled))return false;
        document.querySelector('#chooseBreaker img').click();
        if(p.secondJob!=='breaker'||p.equipment.weapon!=='ironFist'||p.jobSkills.deadBolt!==1||advancementPoints()!==1)return false;
        p.job='mage';p.secondJob=null;initializeCharacterState();openMenu('secondJob');
        const mageCards=document.querySelectorAll('#advancementCards button.character-card:not([hidden])');
        if(mageCards.length!==4)return false;
        if(mageCards[0].id!=='chooseElemental'||mageCards[1].id!=='chooseDruid'||mageCards[2].id!=='chooseScholar'||mageCards[3].id!=='chooseYokai')return false;
        const originalMageGender=custom.gender;
        for(const gender of ['male','female']){
          closeMenu();custom.gender=gender;openMenu('secondJob');
          const expected=[`assets/job-cards/elementalMaster-${gender}.webp`,`assets/job-cards/druid-${gender}.jpg`,`assets/job-cards/scholar-${gender}.webp`,`assets/yokai/${gender}-card.webp`];
          for(let i=0;i<mageCards.length;i++){
            const image=mageCards[i].querySelector('img');
            await image.decode();
            if(image.getAttribute('src')!==expected[i])return false;
            const card=mageCards[i],box=card.getBoundingClientRect(),imgBox=image.getBoundingClientRect(),style=getComputedStyle(image);
            const baseline=mageCards[0].querySelector('img').getBoundingClientRect(),area=document.querySelector('#advancementCards').getBoundingClientRect();
            if(image.parentElement!==card||card.querySelector('.warrior-card-art'))return false;
            if(image.naturalWidth*3!==image.naturalHeight*2||style.objectFit!=='contain')return false;
            if(imgBox.width<=0||imgBox.height<=0||Math.abs(imgBox.width*1.5-imgBox.height)>1)return false;
            if(Math.abs(baseline.width-imgBox.width)>1||Math.abs(baseline.height-imgBox.height)>1)return false;
            if(box.top<area.top-1||box.bottom>area.bottom+1||box.left<area.left-1||box.right>area.right+1)return false;
          }
        }
        closeMenu();custom.gender=originalMageGender;openMenu('secondJob');
        await mageCards[2].querySelector('img').decode();
        mageCards[2].click();
        if(!isScholar()||p.equipment.weapon!=='broom')return false;
        for(const gender of ['male','female']){
          const sheets=Object.entries(scholarFrames).map(([motion,count])=>[portraitLayer(gender+'-'+motion,'scholar'),count]);
          for(const [sheet,count] of sheets){await sheet.decode();if(sheet.naturalWidth!==256*count||sheet.naturalHeight!==256)return false;}
        }
        await portraitLayer('star','scholar').decode();
        const wishMeteors=portraitLayer('wish-meteors-v2','scholar'),wishExplosion=portraitLayer('wish-explosion-v2','scholar');
        await Promise.all([wishMeteors.decode(),wishExplosion.decode()]);
        if(wishMeteors.naturalWidth!==1448||wishMeteors.naturalHeight!==1086)throw Error('Scholar wish meteor atlas must contain twelve optimized source frames');
        if(wishExplosion.naturalWidth!==1254||wishExplosion.naturalHeight!==1254)throw Error('Scholar wish explosion atlas must contain thirty-six optimized source frames');
        await Promise.all(['front','side'].map(view=>mageAppearanceImage(view).decode()));
        p.secondJob=null;initializeCharacterState();openMenu('secondJob');
        await mageCards[0].querySelector('img').decode();
        mageCards[0].click();
        if(!isElementalMaster()||p.equipment.weapon!=='distanceStaff')return false;
        if(p.jobSkills.elementBurst!==1||!activeJobSkills().includes('elementBurst'))return false;
        if(p.jobSkills.emberBloom!==1||!activeJobSkills().includes('emberBloom'))return false;
        p.level=47;
        if(!learnJobSkill('glacierRain')||!activeJobSkills().includes('glacierRain'))return false;
        if(!learnJobSkill('earthBarrage')||!activeJobSkills().includes('earthBarrage'))return false;
        if(!learnJobSkill('lightningJudgment')||!activeJobSkills().includes('lightningJudgment'))return false;
        const elementalIcons={elementBurst:'icon-fire',emberBloom:'icon-bloom',seasonCrown:'icon-crown',glacierRain:'icon-glacier',earthBarrage:'icon-earth-barrage',lightningJudgment:'icon-lightning-judgment',elementalVortex:'icon-vortex'};
        if(advancementSkills().join(',')!==Object.keys(elementalIcons).join(','))throw Error('Elemental skill unlock order');
        for(const [id,name] of Object.entries(elementalIcons)){
          const src=jobSkillIcon(id);
          if(src!=='assets/elemental-master/'+name+'.webp')throw Error('Elemental skill icon mapping: '+id);
          const icon=new Image();icon.src=src;await icon.decode();
          if(icon.naturalWidth!==240||icon.naturalHeight!==240)throw Error('Elemental skill icon size: '+id);
        }
        const previousGender=custom.gender;
        for(const gender of ['male','female']){
          custom.gender=gender;
          await Promise.all(playerEntryImages().map(image=>image.decode()));
          const context=document.createElement('canvas').getContext('2d');
          for(const kind of ['basic','punch','rock','magicBolt','fireball','frostNova','meteor','elementBurst','emberBloom','glacierRain','earthBarrage','lightningJudgment']){
            for(let phase=0;phase<12;phase++){
              const duration=kind==='earthBarrage'?3.35:kind==='lightningJudgment'?2.08:1;
              for(const dir of [-1,1])if(!drawMageMotion(context,100,100,.85,0,{kind,elapsed:phase/12*duration,duration,dir}))return false;
            }
          }
        }
        custom.gender=previousGender;
        p.job='warrior';p.secondJob=null;initializeCharacterState();openMenu('secondJob');
        const warriorCards=document.querySelectorAll('#advancementCards button.character-card:not([hidden])');
        if(Array.from(warriorCards,card=>card.id).join(',')!=='chooseDarkKnight,choosePaladin,chooseBladeDancer')return false;
        await Promise.all(Array.from(warriorCards,card=>card.querySelector('img').decode()));
        warriorCards[0].click();
        await Promise.all(playerEntryImages().map(image=>image.decode()));
        return isDarkKnight()&&p.equipment.weapon==='greatsword';
      } finally {
        if(menuOpen)closeMenu();
        localStorage.setItem(slot,before);
        restoreCharacterSlot(activeCharacterSlot);initializeCharacterState();
      }
    });
    assert.equal(breakerCard,true);
    const lightning = await page.evaluate(async () => {
      const key=characterSlotKey(activeCharacterSlot),saved=localStorage.getItem(key),gender=custom.gender;
      const sound=leafSound.play;
      try {
        p.job='mage';p.secondJob='elementalMaster';p.level=60;p.equipment={weapon:'distanceStaff',armor:true};
        p.jobSkills={lightningJudgment:5};initializeCharacterState();loadMap(2);
        const poses=[0,.18,.34,.52,.76,1.15,1.43,1.75];let rendered=0;
        for(const sex of ['male','female']){
          custom.gender=sex;await Promise.all(playerEntryImages().map(image=>image.decode()));
          const canvas=document.createElement('canvas');canvas.width=360;canvas.height=360;
          const g=canvas.getContext('2d');
          for(const dir of [-1,1])for(const elapsed of poses){
            g.clearRect(0,0,360,360);
            if(!drawMageMotion(g,180,320,.85,0,{kind:'lightningJudgment',elapsed,duration:2.08,dir}))throw Error('Lightning motion missing');
            const rgba=g.getImageData(0,0,360,360).data;
            let visible=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]>32)visible++;
            if(visible<600)throw Error('Blank lightning frame');rendered++;
          }
        }
        const icon=new Image();icon.src=jobSkillIcon('lightningJudgment');await icon.decode();
        if(icon.naturalWidth!==240||icon.naturalHeight!==240)throw Error('Lightning icon size');
        const dimensions={'lightning-circle':[1254,1254],'fx-lightning-strike':[3392,552],'fx-lightning-shock':[3552,444]};
        for(const [name,size] of Object.entries(dimensions)){
          const image=portraitLayer(name,'elemental-master');
          if(image.naturalWidth!==size[0]||image.naturalHeight!==size[1])throw Error('Lightning texture dimensions: '+name);
        }
        // Image decoding can finish before the scene loader's minimum display time.
        // Wait for the real loading gate instead of advancing a paused game.
        const readyDeadline=performance.now()+20000;
        while(window.leafLoading){
          if(performance.now()>readyDeadline)throw Error('Lightning scene did not finish loading');
          await new Promise(resolve=>setTimeout(resolve,25));
        }
        custom.gender='male';p.x=400;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.mp=maxMP();p.hp=maxHP();
        cam=cameraForPlayer();menuOpen=null;action=null;cool=0;jobCooldowns={};immune=9999;
        mobs=Array.from({length:10},(_,i)=>({...spawn(590+i*55),x:590+i*55,home:590+i*55,y:GROUND,base:GROUND,hp:1e8,maxHP:1e8,alive:true,stun:20,knock:0}));
        const cues=[];leafSound.play=name=>cues.push(name);
        if(!castJobSkill('lightningJudgment'))throw Error('Lightning cast rejected');
        function advance(seconds){while(seconds>1e-8){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
        advance(1.28);
        if(!action||Math.abs(action.elapsed-1.28)>.00001)throw Error('Lightning timeline did not advance: '+JSON.stringify({loading:window.leafLoading,elapsed:action?.elapsed,menu:menuOpen}));
        if(mobs.some(m=>m.hp!==1e8))throw Error('Lightning damage before contact');
        advance(.04);
        const struck=mobs.filter(m=>m.hp<1e8);
        if(struck.length!==8||struck.some(m=>m.elementalShock?.element!=='volt'))throw Error('Lightning target cap or shock state: '+JSON.stringify({hitCount:struck.length,selected:action?.lightningJudgment?.victims.length,elapsed:action?.elapsed,loading:window.leafLoading}));
        if(cues.filter(name=>name==='lightningStrike').length!==1||cues.filter(name=>name==='hit').length!==1)throw Error('Lightning sound multiplied by targets');
        draw();
        advance(4.1);
        if(mobs.some(m=>m.elementalShock)||jobFX.some(f=>f.phase==='lightningTarget'))throw Error('Lightning cleanup');
        return {rendered,targets:struck.length,icon:'240x240',expired:true};
      } finally {
        leafSound.play=sound;custom.gender=gender;
        localStorage.setItem(key,saved);restoreCharacterSlot(activeCharacterSlot);initializeCharacterState();loadMap(p.map);
      }
    });
    assert.equal(lightning.rendered,32);
    console.log('PASS installed lightning images, 32 native motion frames, icon, eight-target combat and shock expiry:',JSON.stringify(lightning));
    await page.waitForFunction(()=>!window.leafLoading);
    const mechanicCounts = await page.evaluate(async () => {
      const key=characterSlotKey(activeCharacterSlot), saved=localStorage.getItem(key);
      const counts=[];
      try {
        p.job='archer';p.secondJob='mechanic';p.equipment={weapon:'crossbow',armor:true};
        const mechanicLevel=p.level, mechanicSkills=p.jobSkills;
        p.level=30;p.jobSkills={};initJobState();
        if(p.jobSkills.laserArm!==1||advancementPoints()!==1||p.jobSkills.clockNest||p.jobSkills.machineMastery)throw Error('Mechanic initial free skill/SP');
        if(learnJobSkill('clockNest')||!learnJobSkill('machineMastery')||advancementPoints()!==0)throw Error('Mechanic skill unlock/investment');
        p.level=60;Object.assign(p.jobSkills,{laserArm:16,machineMastery:15,clockNest:15,steamWalker:15,airship:15,royalTitan:15,ragnarok:0});
        if(advancementPoints()!==1||!learnJobSkill('ragnarok')||advancementPoints()!==0||mechanicSpent()!==91)throw Error('Mechanic full 91 SP including ultimate');
        if(mechanicInstallSeconds('laserArm')!==15||mechanicInstallSeconds('royalTitan')!==15||mechanicMobileBonus()!==20)throw Error('Mechanic mastery');
        const mechanicIcons={laserArm:'laser-arm-skill-icon',machineMastery:'machine-mastery-skill-icon',clockNest:'clock-nest-skill-icon',steamWalker:'steam-walker-skill-icon',airship:'airship-skill-icon',royalTitan:'royal-titan-skill-icon',ragnarok:'ragnarok-skill-icon'};
        await Promise.all(Object.entries(mechanicIcons).map(async ([id,name])=>{
          const src=jobSkillIcon(id);
          if(src!=='assets/mechanic/'+name+'.webp')throw Error('Mechanic icon mapping '+id);
          const img=new Image();img.src=src;await img.decode();
          if(img.naturalWidth!==128||img.naturalHeight!==128)throw Error('Mechanic icon size '+id);
        }));
        // Return to the original basic-attack fixture without normalizing a pre-advancement test character.
        p.level=mechanicLevel;p.jobSkills=mechanicSkills;
        const atlas=portraitLayer('toolbox','mechanic');
        await Promise.all([atlas.decode(),portraitLayer('toolbox-wrench','mechanic').decode()]);
        if(atlas.naturalWidth!==768||atlas.naturalHeight!==384)throw Error('Toolbox sprite dimensions');
        for(const gender of ['female','male']){
          custom.gender=gender;p.dir=1;p.vx=0;p.vy=0;action=null;
          idleWeapon='crossbow';weaponIdleTime=0;toolbox=null;
          updateToolbox(.016);
          const origin=toolbox.x;
          for(let tick=0;tick<30;tick++){p.x+=2;updateToolbox(.016);}
          if(toolbox.row!==0||toolbox.x<=origin)throw Error('Toolbox walk');
          for(let tick=0;tick<20;tick++){p.y-=2;p.vy=-200;updateToolbox(.016);}
          if(toolbox.row!==1||toolbox.y>=p.y+40)throw Error('Toolbox jump');
          p.vy=0;
          for(const [elapsed,frame] of [[1.49,1],[1.55,2],[1.70,3],[1.83,4],[2.02,5]]){
            weaponIdleTime=idleStillDuration+elapsed;updateToolbox(.016);drawToolbox();
            if(toolbox.row!==2||toolbox.frame!==frame)throw Error('Toolbox catch frame '+frame);
          }
        }
        p.y=GROUND;weaponIdleTime=0;
        mechanicVolleyStep=0;mobs=[];action=null;cool=0;projectiles=[];
        for(let i=0;i<4;i++){
          hit();
          if(!action?.crossbow)throw Error('Mechanic basic attack did not start');
          for(let tick=0;tick<180&&!action?.hit;tick++)update(1/120);
          const arrows=projectiles.filter(shot=>shot.kind==='arrow');
          counts.push(arrows.length);
          if(new Set(arrows.map(shot=>shot.y)).size!==arrows.length)throw Error('Overlapping mechanic bolts');
          projectiles=[];
          for(let tick=0;tick<480&&(action||cool>0);tick++)update(1/120);
        }
      } finally {
        localStorage.setItem(key,saved);restoreCharacterSlot(activeCharacterSlot);initializeCharacterState();loadMap(p.map);
      }
      return counts;
    });
    assert.deepEqual(mechanicCounts,[1,2,4,1]);
    console.log('PASS installed Mechanic skill icons, SP and basic attacks:',mechanicCounts);
    await page.waitForFunction(()=>!window.leafLoading);
    await verifySkillDragWheel(page);
    await verifyElementalReactions(page);
    await verifyElementalVortex(page);
    if(vortexAudioError)throw vortexAudioError;
    const ultimate = await page.evaluate(async () => {
      for (const gender of ['female','male']) {
        const audio = new AudioContext();
        try {
          const bytes = await (await fetch('assets/fighter/wildcard-'+gender+'-fan.mp4')).arrayBuffer();
          const clip=document.createElement('video');
          clip.id='spiritCutin';clip.src='assets/fighter/wildcard-'+gender+'-fan.mp4';
          clip.preload='none';document.body.append(clip);
          try {
            if(gender==='male'&&getComputedStyle(clip).objectFit!=='contain')throw Error('Male cut-in must show the entire frame');
            if(gender==='female'&&getComputedStyle(clip).objectPosition!=='50% 52%')throw Error('Female portrait framing changed');
          } finally {clip.remove();}
          const track = await audio.decodeAudioData(bytes);
          if (track.duration < 1.9 || !track.getChannelData(0).some(v=>Math.abs(v)>.005)) throw Error('Missing cut-in audio '+gender);
        } finally { await audio.close(); }
      }
      p.job='fighter';p.secondJob='wildcard';p.level=60;
      p.equipment={weapon:'leatherFist',armor:false};
      for(const id of wildcardSkills)p.jobSkills[id]=0;
      p.jobSkills.cardSnap=1;
      if(advancementPoints()!==91)throw Error('Wildcard starting rank must be free');
      for(const id of wildcardSkills)p.jobSkills[id]=JOB_SKILLS[id].max;
      if(advancementPoints()!==0||!JOB_SKILLS.cardBarrage.freeSP||JOB_SKILLS.cardBarrage.max!==1)throw Error('Wildcard mastery budget');
      for(const id of wildcardSkills)p.jobSkills[id]=0;
      p.jobSkills.cardSnap=1;p.jobSkills.cardBarrage=1;p.jobSkills.hiddenHand=5;p.mp=300;
      if(advancementPoints()!==86)throw Error('Barrage spent SP');
      action=null;cool=0;menuOpen=null;jobCooldowns={};
      openMenu('skills');showSkillTab('advancement');
      await Promise.all(wildcardSkills.map(async id=>{
        const image=document.querySelector('#jobcard-'+id+' img');
        await image.decode();
        if(image.naturalWidth!==128||image.naturalHeight!==128||image.getAttribute('src')!=='assets/'+id+'.webp')throw Error('Wildcard icon '+id);
      }));
      document.querySelector('#jobcard-cardBarrage img').click();
      document.querySelector('#bindingRows [data-code="KeyJ"]').click();
      const control=keyboardControl('cardBarrage');
      if(controlOnKey('KeyJ')!==control||typeof ACTIONS[control]!=='function')throw Error('Skill menu assignment');
      restoreCharacterSlot(activeCharacterSlot);
      initializeCharacterState();
      if(controlOnKey('KeyJ')!==control)throw Error('Saved ultimate key');
      closeMenu();
      const weak={alive:true,hp:20000,x:p.x+15,y:p.y};
      const strong={alive:true,hp:1e9,x:p.x+140,y:p.y,cardStacks:0};
      const far={alive:true,hp:2e9,x:p.x+620,y:p.y};
      const dead={alive:false,hp:3e9,x:p.x,y:p.y};
      mobs=[far,dead];
      if(castJobSkill('cardBarrage')||p.mp!==300||jobCooldowns.cardBarrage)throw Error('Range gate');
      mobs=[weak,strong,far,dead,{...weak,king:true}];
      if(selectCardBarrageTarget()!==strong)throw Error('Highest current HP regardless of boss flag');
      mobs=[weak,strong,far];
      ACTIONS[controlOnKey('KeyJ')]();
      if(!action?.cutin||action.target!==strong||!$('spiritCutin').src.includes('wildcard-female-fan'))throw Error('Bound key cast on ordinary monster');
      closeSpiritCutin();action.cutin=false;
      if(Math.abs(barrageLaunches[51]-barrageLaunches[0]-5)>1e-8)throw Error('Five-second firing window');
      for(let frame=0;frame<=360;frame++){
        action.elapsed=frame/60;updateCardBarrage(action);
        if(strong.cardStacks!==action.pulses)throw Error('Stack timing');
      }
      const result=[action.pulses,strong.cardStacks,weak.hp,projectiles.some(r=>r.kind==='ricochetCard')];
      const trial={...action,elapsed:0,pulses:0,hits:0,target:strong};
      const fullDuration=trial.duration;
      strong.alive=false;strong.king=true;
      weak.hp=1e8;weak.cardStacks=0;
      trial.elapsed=.6;updateCardBarrage(trial);
      if(trial.target!==weak||weak.cardStacks!==1)throw Error('Boss to ordinary retarget');
      weak.alive=false;
      trial.elapsed=2;updateCardBarrage(trial);
      const missed=trial.pulses-trial.hits;
      if(trial.target||missed<1||trial.duration!==fullDuration)throw Error('Empty field interrupted barrage');
      strong.alive=true;strong.cardStacks=0;
      trial.elapsed=6;updateCardBarrage(trial);
      if(trial.target!==strong||trial.pulses!==52||trial.hits!==52-missed||strong.cardStacks!==trial.hits-1)throw Error('Barrage reacquisition');
      strong.king=false;action=null;projectiles=[];
      mobs=[strong];strong.cardStacks=0;
      p.jobSkills.hiddenHand=0;
      const hp=strong.hp;
      const storm={x:strong.x-450,y:strong.y,dir:-1,age:0,pulses:0,life:1,amount:1};
      for(let tick=1;tick<=20;tick++){
        updateCardCyclone(storm,tick===1?.4:.2);
        if(projectiles.length!==(tick%2===0?4:0)||storm.pulses!==tick)throw Error('Four cards per cyclone tick');
        for(const card of projectiles){
          if(card.target!==strong)throw Error('Wrong cyclone target');
          updateOrbitShot(card,3);
        }
        if(strong.cardStacks!==Math.floor(tick/2)*4||strong.hp!==hp-Math.floor(tick/2)*4*storm.amount||projectiles.some(c=>c.life!==0))throw Error('Cyclone card damage and stacks');
        projectiles=[];
      }
      if(storm.life!==0)throw Error('Cyclone did not finish');
      p.jobSkills.hiddenHand=5;
      weak.alive=true;weak.cardStacks=0;strong.cardStacks=4;mobs=[strong,weak];
      const originalRandom=Math.random;
      try {
        Math.random=()=>0;
        fireCycloneCards(storm);
        const shots=projectiles.splice(0);
        updateOrbitShot(shots[0],3);
        if(strong.cardStacks!==5||projectiles.length)throw Error('Premature Hidden Hand');
        updateOrbitShot(shots[1],3);
        if(strong.cardStacks!==6||projectiles.length!==1||projectiles[0].kind!=='ricochetCard'||projectiles[0].target!==weak)throw Error('Cyclone Hidden Hand target');
        const bounce=projectiles.pop(),before=weak.hp;
        updateRicochet(bounce,3);
        if(weak.cardStacks!==1||weak.hp!==before-bounce.amount||projectiles.length)throw Error('Cyclone Hidden Hand impact');
      } finally {Math.random=originalRandom;}
      resetCardTempo();p.jobSkills.cardTempo=0;hud();
      const badge=$('cardTempoBadge'),count=$('cardTempoStacks'),seconds=$('cardTempoSeconds');
      if(!badge.hidden||badge.parentElement!==$('quickBuffs'))throw Error('Tempo visibility or location');
      p.jobSkills.cardTempo=5;
      for(let i=0;i<=10;i++){
        if(i)advanceCardTempo();
        hud();
        if(badge.hidden||count.textContent!==String(i)||seconds.hidden!==(i<10))throw Error('Tempo stack '+i);
      }
      if($('cardTempoIcon').getAttribute('src')!==jobSkillIcon('cardTempo')||!badge.title.includes('200%'))throw Error('Tempo icon or speed');
      tickCardTempo(4);hud();if(seconds.textContent!=='6초')throw Error('Tempo countdown');
      advanceCardTempo();hud();if(seconds.textContent!=='10초')throw Error('Tempo refresh');
      tickCardTempo(10);hud();if(count.textContent!=='0'||!seconds.hidden)throw Error('Tempo expiration');
      return result;
    });
    assert.deepEqual(ultimate,[52,52,20000,false]);
    console.log('PASS: both cut-in audio tracks, skill-menu binding, highest-HP target, range gate and 52 hits / 52 stacks, target reacquisition and 0.4-second cyclone volleys.');
    await page.evaluate(() => {
      p.job='fighter';p.secondJob='breaker';p.level=45;p.equipment={weapon:'ironFist',armor:true};
      p.jobSkills.redline=1;p.mp=300;action=null;cool=0;jobCooldowns={};jobEvents=[];jobFX=[];mobs=[];
      openMenu('skills');showSkillTab('advancement');
      const card=document.querySelector('#jobcard-redline');
      if(!card||!card.textContent.includes('레드라인'))throw Error('Redline missing in skill window');
      closeMenu();
      p.jobSkills.impactLoad=1;ironRounds=10;ironRoundsArmed=false;hud();
      const mag=$('ironRoundBadge');
      if(mag.hidden||mag.querySelectorAll('i.loaded').length!==10||mag.children.length!==10)throw Error('Full magazine HUD');
      if(!castJobSkill('impactLoad')||p.mp!==250)throw Error('Magazine arming');
      hud();if(mag.querySelectorAll('i.loaded').length!==0||!mag.classList.contains('armed'))throw Error('Magazine consumption HUD');
      ironRoundsArmed=false;p.dir=1;p.x=750;p.y=GROUND;
      mobs=Array.from({length:14},(_,i)=>Object.assign(spawn(p.x+100+i),{hp:1e8,maxHP:1e8}));
      if(!castJobSkill('redline'))throw Error('Redline cast failed');
      action.elapsed=1.12;advanceBreakerSkill(action,0);
      if(action.pins!==3||!castJobSkill('redline')||!action.perfect)throw Error('Redline perfect timing');
      const counts=mobs.map(()=>0);
      for(let i=0;i<26;i++){
        const hp=mobs.map(m=>m.hp);
        if(i===0){action.elapsed+=.10;advanceBreakerSkill(action,1.12);}
        updateJobCombat(1/60);
        mobs.forEach((m,j)=>{if(m.hp<hp[j])counts[j]++;});
      }
      if(!jobFX.some(f=>f.kind==='redlineWave'&&f.perfect)||counts.some((v,i)=>v!==(i<8?3:0)))throw Error('Redline 8 x 3: '+counts);

    });
    console.log('PASS: installed Redline skill window, three pins, perfect recast and eruption.');
    await page.evaluate(async () => {
      for(const name of ['fighter/female-breaker-twinImpact','fighter/male-breaker-twinImpact',...Array.from({length:4},(_,i)=>'projectiles/twin-punch-hd-'+i),...Array.from({length:10},(_,i)=>'projectiles/twin-eruption-hd-'+i),'twinImpact']){
        const img=new Image();img.src='assets/'+name+'.webp';await img.decode();
      }
      p.level=60;p.jobSkills.twinImpact=6;p.mp=300;p.x=750;p.y=GROUND;p.vy=0;p.dir=1;
      action=null;cool=0;jobCooldowns={};jobEvents=[];jobFX=[];ironRoundsArmed=false;
      openMenu('skills');showSkillTab('advancement');
      document.querySelector('#jobcard-twinImpact img').click();
      document.querySelector('#bindingRows [data-code="KeyJ"]').click();
      closeMenu();
      mobs=Array.from({length:14},(_,i)=>Object.assign(spawn(p.x+200+i),{hp:1e8,maxHP:1e8}));
      ACTIONS[controlOnKey('KeyJ')]();
      if(action?.kind!=='twinImpact')throw Error('Twin Impact shortcut');
      const clip=$('spiritCutin');
      if(action.cutin||p.mp!==150||JOB_SKILLS.twinImpact.min!==45)throw Error('Twin Impact regular skill');
      closeSpiritCutin();action.cutin=false;
      const punches=mobs.map(()=>0),final=mobs.map(()=>0);
      let eruptions=0;
      for(let i=1;i<=205;i++){
        const hp=mobs.map(m=>m.hp),previous=action.elapsed;action.elapsed=i/60;advanceBreakerSkill(action,previous);
        if(!eruptions&&jobFX.some(f=>f.kind==='twinEruption'))eruptions++;
        updateJobCombat(1/60);
        mobs.forEach((m,j)=>{if(m.hp<hp[j])(i<156?punches:final)[j]++;});
      }
      if(action.punches!==4||eruptions!==1||punches.some((v,i)=>v!==(i<5?8:0))||final.some((v,i)=>v!==(i<12?8:0)))throw Error('Twin Impact hits: '+punches+' / '+final);

      action=null;cool=0;jobCooldowns={};jobEvents=[];jobFX=[];p.mp=300;p.x=750;p.y=GROUND;p.vy=0;p.dir=1;
      delete p.jobSkills.zeroImpact;
      const beforeSP=advancementPoints();
      initJobState();
      if(p.jobSkills.zeroImpact!==1||p.jobSkills.twinImpact!==6||advancementPoints()!==beforeSP||!JOB_SKILLS.zeroImpact.freeSP||!TEST_ULTIMATE_SKILLS.has('zeroImpact')||TEST_ULTIMATE_SKILLS.has('twinImpact'))throw Error('Zero Impact migration');
      if(breakerSkills.reduce((n,id)=>n+(JOB_SKILLS[id].freeSP?0:JOB_SKILLS[id].max),0)!==92)throw Error('Breaker SP');
      await Promise.all(breakerSkills.map(id=>{const im=new Image();im.src=jobSkillIcon(id);return im.decode()}));
      const icon=new Image();icon.src=jobSkillIcon('zeroImpact');await Promise.all([...zeroImpactFX.prepare(),icon].map(im=>im.decode()));
      mobs=Array.from({length:14},(_,i)=>Object.assign(spawn(p.x+200+i),{hp:1e8,maxHP:1e8}));
      p.mp=300;
      if(!castJobSkill('zeroImpact')||action?.kind!=='zeroImpact'||p.mp!==50)throw Error('Zero Impact cast');
      const za=action;
      for(const t of [.82,2.8,3.4,3.75,3.95,4.31,5.3,6.2]){
        const last=za.elapsed;za.elapsed=t;advanceBreakerSkill(za,last);
        if(t<3.88&&za.pulses)throw Error('Zero Impact hit during freeze');
        draw();zeroImpactFX.draw(ctx,za,p.x-Math.floor(cam/2)*2,p.y);
      }
      if(za.pulses!==7||!za.captured||mobs.filter(m=>m.hp<1e8).length!==12)throw Error('Zero Impact hit count or capture');
      action=null;immune=0;

    });
    console.log('PASS: Twin Impact shortcut and hits, Zero Impact migration, capture and seven hits.');
    await page.evaluate(async () => {
      for(const id of ['male-roar','female-roar','roar-cast-12','roar-range-12','roar-icon']){
        const img=new Image();img.src='assets/dark-knight/'+id+'.webp';await img.decode();
      }
      p.job='warrior';p.secondJob='darkKnight';p.equipment.weapon='greatsword';
      for(const id of ['crossfire','soulHarvest','abyssGrasp','shadowBlade','deathRoar','spectralCavalry','abyssJudgment']){
        const img=new Image();img.src=jobSkillIcon(id);await img.decode();
        if(img.naturalWidth!==128||img.naturalHeight!==128)throw Error('Dark Knight skill icon: '+id);
      }
      p.jobSkills={deathRoar:5};p.mp=300;p.x=750;p.y=GROUND;
      for(const [id,cost] of Object.entries({crossfire:25,abyssGrasp:40,shadowBlade:80,deathRoar:150,spectralCavalry:120,abyssJudgment:200})){
        if(JOB_SKILLS[id].mp!==cost)throw Error('Dark Knight MP cost: '+id);
      }
      const hpLimit=maxHP();p.hp=hpLimit*.5;soulDrops=[];
      action=null;cool=0;jobCooldowns={};soulTimers=[];roarBuffTime=0;
      const offsets=[[406,0],[-402,0],[0,399],[0,-395],[280,280],[-277,-277],[370,0],[-403,0]];
      mobs=offsets.map(([dx,dy])=>Object.assign(spawn(p.x+dx),{x:p.x+dx,y:p.y+dy,hp:100000,maxHP:100000,alive:true}));
      const base=basicPower();
      p.mp=149;if(castJobSkill('deathRoar')||p.mp!==149)throw Error('Roar insufficient MP');
      p.mp=150;if(!castJobSkill('deathRoar')||p.mp!==0)throw Error('Roar cast or MP cost');
      function checkRoarHits(n){
        for(let i=0;i<mobs.length;i++){
          const expected=100000-(i>=1&&i<=6?n*base*3.21:0);
          if(Math.abs(mobs[i].hp-expected)>.00001)throw Error('Roar targets or hit count '+n+' / '+i);
        }
      }
      checkRoarHits(1);
      for(const [t,n] of [[.19,1],[.20,2],[.39,2],[.40,3],[.55,3]]){
        action.elapsed=roarOnset+t;advanceRoar(action);checkRoarHits(n);
      }
      if(soulTimers.length!==20||Math.abs(basicPower()/base-1.308)>.00001)throw Error('Roar full souls and attack buff');
      if(p.hp!==hpLimit*.5)throw Error('Roar soul charge must not heal');
      updateSouls(10);
      if(soulTimers.length!==20||Math.abs(basicPower()/base-1.2)>.00001)throw Error('Roar buff expiry');
      p.jobSkills.soulHarvest=1;
      const drop=()=>({x:p.x,y:p.y-45,age:0});
      soulDrops=[drop()];updateSouls(.5);
      if(p.hp!==hpLimit*.5||soulDrops.length!==1)throw Error('Unabsorbed soul must not heal');
      updateSouls(.84);
      if(Math.abs(p.hp-hpLimit*.53)>.00001||soulTimers.length!==20||soulDrops.length)throw Error('Soul absorption heal at full stacks');
      soulDrops=[drop(),drop()];updateSouls(1.34);
      if(Math.abs(p.hp-hpLimit*.59)>.00001||soulDrops.length)throw Error('Per-soul heal');
      updateSouls(1.34);
      if(Math.abs(p.hp-hpLimit*.59)>.00001)throw Error('Soul cannot heal twice');
      p.hp=hpLimit*.98;soulDrops=[drop()];updateSouls(1.34);
      if(p.hp!==hpLimit)throw Error('Soul heal HP cap');
    });
    console.log('PASS: installed roar sprites, cast, MP cost, 20 souls, timed buff and 3% absorption healing.');
    await page.evaluate(() => {
      p.dir=1;p.x=750;p.y=GROUND;p.vy=0;
      for(const [id,cost] of Object.entries({crossfire:25,abyssGrasp:40,shadowBlade:80})){
        p.jobSkills[id]=1;action=null;cool=0;jobCooldowns={};soulTimers=[];roarBuffTime=0;
        mobs=[Object.assign(spawn(p.x+120),{x:p.x+120,y:p.y,base:p.y,hp:100000,maxHP:100000,alive:true})];
        p.mp=cost-1;if(castJobSkill(id)||p.mp!==cost-1)throw Error('Insufficient MP: '+id);
        p.mp=cost;if(!castJobSkill(id)||p.mp!==0)throw Error('Cast MP cost: '+id);
      }
      action=null;cool=0;jobCooldowns={};
    });
    console.log('PASS: Dark Knight crossfire, grasp and shadow blade MP costs.');
    await page.evaluate(async () => {
      for(const [name,w,h] of [['male-cavalry',1024,224],['female-cavalry',1024,224],
        ...[0,1,2].map(i=>['cavalry-'+i,1280,576]),['cavalry-icon',128,128]]){
        const img=new Image();img.src='assets/dark-knight/'+name+'.webp';await img.decode();
        if(img.naturalWidth!==w||img.naturalHeight!==h)throw Error('Cavalry sheet: '+name);
      }
      for(const dir of [-1,1]){
        p.dir=dir;p.x=800;p.y=GROUND;p.mp=300;p.jobSkills.spectralCavalry=1;
        action=null;cool=0;jobCooldowns={};jobEvents=[];jobFX=[];soulTimers=[];roarBuffTime=0;
        mobs=[120,440,-360,950].map(dx=>Object.assign(spawn(p.x+dx*dir),{x:p.x+dx*dir,y:p.y,alive:true,hp:100000,maxHP:100000}));
        mobs[1].base=mobs[1].y=p.y-180;
        const amount=basicPower()*2;
        p.mp=119;if(castJobSkill('spectralCavalry')||p.mp!==119)throw Error('Cavalry insufficient MP');
        p.mp=120;if(!castJobSkill('spectralCavalry')||p.mp!==0)throw Error('Cavalry cast or MP cost');
        action.elapsed=action.impactAt;applyHit(action);
        if(jobFX.length!==3||jobFX.some((f,i)=>f.age!==-i*.32||(f.x-p.x)*dir>=0))throw Error('Cavalry portal or stagger');
        for(let i=0;i<180;i++)updateJobCombat(1/60);
        if(jobFX.some(f=>f.kind==='spectralCavalry')||mobs.some((m,i)=>Math.abs(m.hp-(100000-(i<2?3*amount:0)))>.001))throw Error('Cavalry charge damage or expiry');
      }
    });
    console.log('PASS: installed cavalry sprites, stagger, both directions, three piercing hits and smoke expiry.');
    await page.evaluate(async () => {
      const folder='assets/dark-knight/';
      for(const page of ['knight-0','knight-1','knight-2','knight-3','sweep-0','reverse-0','slam-0','slam-1']){
        const img=new Image();img.src=folder+'judgment2-'+page+'.webp';await img.decode();
        if(img.naturalWidth!==3200||img.naturalHeight!==2400)throw Error('Judgment atlas dimensions: '+page);
      }
      for(const gender of ['male','female']){
        const audio=new AudioContext(),url=folder+gender+'-judgment.mp4';
        try{
          const track=await audio.decodeAudioData(await (await fetch(url)).arrayBuffer());
          if(track.duration<2.9||!track.getChannelData(0).some(v=>Math.abs(v)>.01))throw Error('Judgment cut-in audio');
        }finally{await audio.close();}
        custom.gender=gender;p.dir=gender==='male'?1:-1;p.x=800;p.y=GROUND;p.vy=0;
        p.mp=300;p.jobSkills.abyssJudgment=1;action=null;cool=0;jobCooldowns={};soulTimers=[];
        mobs=[170,-350,700].map(dx=>Object.assign(spawn(p.x+dx*p.dir),{x:p.x+dx*p.dir,y:p.y,hp:100000,maxHP:100000,alive:true,king:false}));
        p.mp=199;if(castJobSkill('abyssJudgment')||p.mp!==199)throw Error('Judgment insufficient MP');
        p.mp=200;if(!castJobSkill('abyssJudgment')||p.mp!==0)throw Error('Judgment cast or MP cost');
        const a=action,clip=$('spiritCutin');
        if(!a.cutin||clip.hidden||!clip.src.endsWith(url)||getComputedStyle(c).visibility!=='visible')throw Error('Judgment overlay or gender');
        a.elapsed=2.5;advanceJudgment(a,0);
        if(mobs[0].hp!==100000)throw Error('Early judgment impact');
        closeSpiritCutin();a.cutin=false;a.elapsed=0;
        const hits=[];
        for(let i=1;i<=180;i++){
          const before=mobs[0].hp,previous=a.elapsed;a.elapsed=i/60;advanceJudgment(a,previous);
          if(mobs[0].hp<before)hits.push(before-mobs[0].hp);
        }
        if(hits.length!==3||Math.abs(hits[0]-hits[1])>.001||hits[2]<=hits[1]||mobs.slice(1).some(m=>m.hp!==100000))throw Error('Judgment three frontal hits: '+hits);
      }
    });
    console.log('PASS: 48 knight frames and 12/12/24 impact frames, both cut-ins and audio, two sword hits and stronger ground slam.');
    await page.evaluate(() => {
      p.job='warrior';p.secondJob='paladin';p.equipment.weapon='swordShield';p.level=60;
      p.jobSkills={holySword:1,archangel:1};
      if(advancementPoints()!==91||!JOB_SKILLS.archangel.freeSP)throw Error('Paladin free skill SP');
      const caps={holySword:17,holyShard:15,holyShield:15,holyOrb:15,gungnir:15,holyRevelation:15,archangel:1};
      for(const [id,max] of Object.entries(caps))if(JOB_SKILLS[id].max!==max)throw Error('Paladin skill cap: '+id);
      const ranges={holySword:[80,120],holyShard:[80,150],holyShield:[250,350],holyOrb:[40,70],orbBuff:[3,15],gungnir:[400,550],gungnirPulse:[150,250],gungnirBuff:[10,20],holyRevelation:[25,45],revelationFinal:[1000,1500]};
      for(const [id,[lo,hi]] of Object.entries(ranges)){
        const skill=id==='orbBuff'?'holyOrb':id==='gungnirPulse'||id==='gungnirBuff'?'gungnir':id==='revelationFinal'?'holyRevelation':id;
        if(paladinPercent(id,1)!==lo||paladinPercent(id,JOB_SKILLS[skill].max)!==hi)throw Error('Paladin skill growth: '+id);
      }
      const baseHP=maxHP();
      for(const id of paladinPaidSkills)p.jobSkills[id]=JOB_SKILLS[id].max;
      if(advancementPoints()!==0||maxHP()-baseHP!==500)throw Error('Paladin max SP or HP');
      for(const [id,mp] of Object.entries({holySword:20,holyShield:45,holyOrb:80,gungnir:120,holyRevelation:160,archangel:250})){
        if(JOB_SKILLS[id].mp!==mp)throw Error('Paladin MP: '+id);
      }
      if(JOB_SKILLS.holySword.cd!==2)throw Error('Holy Sword CD');
      resetHoly();p.x=750;p.y=GROUND;p.vy=0;p.dir=1;p.hp=maxHP()*.5;p.mp=500;
      action=null;cool=0;jobCooldowns={};mobs=[];
      holyState.ticks=10;holyState.clock=.25;hud();
      const badge=$('holyShieldBuffBadge');
      if(badge.hidden||badge.querySelector('b').textContent!=='10'||badge.style.getPropertyValue('--elapsed')!=='9deg')throw Error('Holy Shield buff timer');
      holyState.ticks=0;hud();if(!badge.hidden)throw Error('Holy Shield timer expiry');
      if(!castJobSkill('holyRevelation')||p.mp!==340||action?.kind!=='holyRevelation')throw Error('Revelation initial cast');
      if(!castJobSkill('holyRevelation')||p.mp!==340||!holyState.revelation.requested)throw Error('Revelation free recast');
      resetHoly();action=null;p.mp=500;jobCooldowns={};
      arch.remaining=15;
      for(const id of ['holySword','holyShield','holyOrb','gungnir','holyRevelation','doubleAttack'])if(castJobSkill(id))throw Error('Archangel must block '+id);
      beginAttack('punch');beginAttack('rock');highJump();
      if(p.mp!==500||action||p.vy!==0)throw Error('Archangel adventurer skill blocked');
      const power=basicPower();releaseCelestialWave({dir:1});
      if(Math.abs(arch.waves.at(-1).power-power*2.5)>.00001)throw Error('Celestial Wave damage');
      finishArchangel();
      if(arch.remaining||Math.abs(arch.rain.power-power*.9)>.00001)throw Error('Judgment Light damage');
      resetHoly();
    });
    console.log('PASS: Paladin 91 paid SP, free ultimate, growth endpoints, MP, HP, shield buff timer and Archangel skill restriction.');
    await page.evaluate(async () => {
      for(const id of ['holySword','holyShard','holyShield','holyOrb','gungnir','archangel']){
        const icon=new Image();icon.src=jobSkillIcon(id);await icon.decode();
        if(icon.naturalWidth!==128||icon.naturalHeight!==128)throw Error('Paladin skill icon: '+id);
      }
      for(const id of ['orb-gold-loop','orb-gold-beam','orb-support-beam']){
        const image=new Image();image.src='assets/paladin/'+id+'.webp';await image.decode();
        if(!image.naturalWidth||!image.naturalHeight)throw Error('Holy Orb art: '+id);
        if(id==='orb-gold-loop'&&(image.naturalWidth!==1024||image.naturalHeight!==768))throw Error('Holy Orb 12-frame atlas dimensions');
      }
      if(!holyOrbImages.includes('orb-gold-loop')||!holyOrbImages.includes('orb-gold-beam')||!holyOrbImages.includes('orb-support-beam'))throw Error('Holy Orb preload list');
    });
    console.log('PASS: Six Paladin 128x128 skill icons and Holy Orb gold atlas plus attack/support beams.');
    await page.evaluate(async () => {
      const sprite=new Image();sprite.src='assets/paladin/male-hover.webp';await sprite.decode();
      if(sprite.naturalWidth!==1280||sprite.naturalHeight!==640)throw Error('Male Archangel hover atlas dimensions');
      const canvas=document.createElement('canvas');canvas.width=canvas.height=320;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      for(let i=0;i<8;i++){
        ctx.clearRect(0,0,320,320);
        ctx.drawImage(sprite,(i%4)*320,(i>>2)*320,320,320,0,0,320,320);
        const pixels=ctx.getImageData(0,0,320,320).data;
        let opaque=0;
        for(let y=0;y<320;y++)for(let x=0;x<320;x++){
          const alpha=pixels[(y*320+x)*4+3];
          if(alpha>=245)opaque++;
          if(alpha&&(x===0||x===319||y===0||y===319))throw Error('Male Archangel hover frame clipping: '+i);
        }
        if(opaque<24000)throw Error('Male Archangel hover missing opaque wing pixels: '+i);
      }
    });
    console.log('PASS: Male Archangel eight restored hover frames with opaque wings and transparent frame edges.');
    await page.evaluate(async()=>{
      const images=azureImages();await Promise.all(images.map(im=>im.decode()));
      if(images.length!==6||images.slice(3).some(im=>im.naturalWidth!==960)||images[0].naturalWidth!==1536||images[0].naturalHeight!==1024||images[1].naturalWidth!==640)throw Error('Dragon textures');
      const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      for(const gender of ['male','female']){
        custom.gender=gender;
        const a={dir:gender==='male'?1:-1,ox:gender==='male'?260:1020,oy:550,height:290,reach:560};
        for(let i=0;i<24;i++){
          g.clearRect(0,0,1280,720);a.elapsed=(i+.5)/15;
          drawAzurePose(g,640,550,.85,a);
          if(!g.getImageData(560,390,160,170).data.some((c,j)=>j%4===3&&c>150))throw Error('Dragon pose '+i);
        }
        for(let i=0;i<48;i++)azureFlight(g,a,i);
        for(let i=0;i<36;i++)azureBlast(g,i,false);
        for(let i=0;i<24;i++)azureBlast(g,i,true);
      }
    });
    console.log('PASS installed Azure Dragon: both genders, all cast frames, charge, flight and explosion textures');
    await page.evaluate(async()=>{
      const sheets=vortexNovaImages();
      await Promise.all(sheets.map(im=>im.decode()));
      if(sheets.length!==6||sheets.some(im=>im.naturalWidth!==2192||im.naturalHeight!==1096))throw Error('Qi Vortex sheets');
      const prev=ctx.drawImage,seen=new Set();
      try{
        ctx.drawImage=function(im,...args){
          if(sheets.includes(im))seen.add([sheets.indexOf(im),args[0],args[1]].join(','));
          return prev.call(this,im,...args);
        };
        for(let i=0;i<48;i++){
          const frame=vortexFrame(vortexBlast+(i+.5)*(vortexLife-vortexBlast)/48);
          if(frame!==27+i)throw Error('Vortex frame '+i);
          drawVortex(frame,cam+W/2,H/2,1,330);
        }
        if(seen.size!==48)throw Error('Vortex atlas coordinates');
      }finally{ctx.drawImage=prev;}
    });
    console.log('PASS installed Qi Vortex 48 explosion frames');
    await page.evaluate(async()=>{
      const pages=[0,1].map(i=>portraitLayer('deadbolt-24-'+i,'projectiles'));
      await Promise.all(pages.map(im=>im.decode()));
      if(pages.some(im=>im.naturalWidth!==1836||im.naturalHeight!==1936))throw Error('Dead Bolt sheet size');
      const orig=ctx.drawImage, seen=new Set();
      let calls=0;
      try{
        ctx.drawImage=function(im,...args){
          if(pages.includes(im)){
            calls++;
            seen.add([pages.indexOf(im),args[0],args[1]].join(','));
          }
          return orig.call(this,im,...args);
        };
        for(let i=0;i<24;i++){
          const t=(i+.5)/24;
          for(const dir of [1,-1])drawDeadBoltBlast(cam+W/2,H/2,dir,t);
          drawDeadBoltBlast(cam+W/2+20,H/2,1,t);
          drawDeadBoltBlast(cam-1200,H/2,1,t);
        }
        if(seen.size!==24||calls!==72)throw Error('Dead Bolt frame mapping');
      }finally{ctx.drawImage=orig;}
    });
    console.log('PASS installed Dead Bolt 24 frames, both directions, overlap and culling');
    console.log('PASS: title, fullscreen toggle, music decode, create, save, restart and resume.');
  } finally {
    if (app) await app.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
  }
}
verify(process.argv[2]).catch(error => { console.error(error); process.exitCode = 1; });
