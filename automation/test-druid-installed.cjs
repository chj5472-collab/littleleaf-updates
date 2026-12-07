'use strict';

// The Windows release gate uses the installed app and a disposable save profile.
const {_electron:electron}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {browserExpression}=require('./test-druid-audio.cjs');

async function verify(executablePath){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'littleleaf-druid-test-')),errors=[];
 let app;
 async function launch(){
  app=await electron.launch({executablePath,env:{...process.env,LITTLELEAF_TEST_PROFILE:profile}});
  const page=await app.firstWindow();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
   if(message.type()!=='error')return;
   const location=message.location();
   errors.push(message.text()+(location.url?' at '+location.url+':'+(location.lineNumber+1)+':'+(location.columnNumber+1):''));
  });
  await page.locator('#titleStart').waitFor();
  assert.equal(page.url(),'leaf://game/index.html');
  return page;
 }
 try{
  let page=await launch();
  console.log('PASS installed druid audio PCM, all cues, four-shot mix, onset/tails and mute:',
   JSON.stringify(await page.evaluate(browserExpression())));
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="male"]').click();
  await page.locator('#newCharacterName').fill('드루이드검증');
  await page.locator('#createCharacter').click();
  await page.waitForFunction(()=>started&&characterCreated&&!window.leafLoading);
  const native=await page.evaluate(async()=>{
   const expect=(ok,message)=>{if(!ok)throw Error(message);};
   async function ready(){
    const deadline=performance.now()+20000;
    while(window.leafLoading){expect(performance.now()<deadline,'Druid scene loading timed out');await new Promise(r=>setTimeout(r,25));}
   }
   const canvas=document.createElement('canvas');canvas.width=500;canvas.height=500;
   const g=canvas.getContext('2d',{willReadFrequently:true}),drawImage=g.drawImage;
   let calls=[];
   g.drawImage=function(image,...args){calls.push({src:image?.src||'',rect:args.slice(0,4)});return drawImage.call(this,image,...args);};
   function url(src){return new URL(src,location.href).href;}
   function paint(walk,pose){
    calls=[];g.clearRect(0,0,500,500);g.save();
    g.translate(250,400);g.scale(fieldArtScale.player,fieldArtScale.player);g.translate(-250,-400);
    hero(g,250,400,.85,walk,pose);g.restore();
    const rgba=g.getImageData(0,0,500,500).data;let visible=0,hash=2166136261;
    for(let i=0;i<rgba.length;i+=4){if(rgba[i+3]>16)visible++;hash=Math.imul(hash^rgba[i],16777619);hash=Math.imul(hash^rgba[i+3],16777619);}
    return {visible,hash:hash>>>0,calls};
   }
   const summary={decodedAssets:0,renderedFrames:0,minimumVisiblePixels:Infinity,genderHashes:{},worldImages:{}};
   for(const gender of ['male','female']){
    if(menuOpen)closeMenu();
    custom.gender=gender;p.job='mage';p.secondJob=null;p.level=60;p.map=KING_WELCOME;p.kingTokens=KING_TOKEN_GOAL;
    initializeCharacterState();openMenu('secondJob');
    const cards=[...document.querySelectorAll('#advancementCards button.character-card:not([hidden])')];
    expect(cards.length===2&&cards.map(card=>card.id).sort().join(',')==='chooseDruid,chooseElemental','Both mage advancement choices must be visible');
    expect(cards.every(card=>!card.disabled),'Eligible mage advancement cards must be enabled');
    await Promise.all(cards.map(card=>card.querySelector('img').decode()));
    expect($('chooseDruid').querySelector('img').src.endsWith('/'+gender+'-portrait.webp'),'Druid card portrait follows gender');
    $('chooseDruid').querySelector('img').click();
    expect(isDruid()&&p.equipment.weapon==='staff','Druid portrait selects the real advancement');
    const images=druidEntryImages();
    expect(images.length===Object.keys(DRUID_DATA.textures).length+2,'Every motion, effect and portrait is preloaded');
    await Promise.all(images.map(image=>image.decode()));
    expect(images.every(image=>image.naturalWidth>0&&image.naturalHeight>0),'All druid assets decode');
    summary.decodedAssets=images.length;
    loadMap(2);await ready();menuOpen='druid-native-test';p.vx=p.vy=0;adventurerLandingTime=0;
    for(const motion of Object.keys(DRUID_DATA.motions)){
     const clip=druidClip(motion),hashes=new Set();let elapsed=0;
     for(let frame=0;frame<clip.frames.length;frame++){
      const source=clip.frames[frame],phase=elapsed+source.durationMs*.5;elapsed+=source.durationMs;
      for(const dir of [-1,1]){
       p.dir=dir;p.vy=0;adventurerLandingTime=0;druidIdleTime=0;let walk=0,pose=null;
       if(motion==='walk')walk=phase/1000*12;
       else if(motion==='jump'){p.vy=[-650,-400,-100,100,400,0][frame];adventurerLandingTime=frame===5?.05:0;}
       else if(motion==='idle')druidIdleTime=(DRUID_DATA.runtimeIdleDelayMs+phase)/1000;
       else pose={kind:motion==='seed-laser'?'basic':motion,druidSeed:motion==='seed-laser',elapsed:phase/1000,duration:clip.durationMs/1000,dir};
       const rendered=paint(walk,pose),expected=source.sourceRect;
       expect(rendered.visible>100,gender+' '+motion+' frame '+frame+' is blank');
       expect(rendered.calls.some(call=>call.src===url(DRUID_DATA.textures[clip.imageId].src)&&
        call.rect.join(',')===[expected.x,expected.y,expected.w,expected.h].join(',')),gender+' '+motion+' frame '+frame+' uses its recovered source crop');
       hashes.add(rendered.hash);summary.renderedFrames++;
       summary.minimumVisiblePixels=Math.min(summary.minimumVisiblePixels,rendered.visible);
       if(motion==='walk'&&frame===0&&dir===1)summary.genderHashes[gender]=rendered.hash;
      }
     }
     expect(hashes.size>1,gender+' '+motion+' must render changing frames');
    }
   }
   expect(summary.genderHashes.male!==summary.genderHashes.female,'Male and female render distinct characters');
   p.x=900;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.hp=maxHP();p.mp=maxMP();cam=cameraForPlayer();
   action=null;cool=0;jobCooldowns={};adventurerLandingTime=0;playerHitFlashUntil=0;immune=0;keys.clear();time=10;
   const worldDraw=ctx.drawImage;
   function checkWorld(name,expected){
    const seen=[];ctx.drawImage=function(image,...args){if(image?.src)seen.push(image.src);return worldDraw.call(this,image,...args);};
    try{draw();}finally{ctx.drawImage=worldDraw;}
    for(const src of expected)expect(seen.includes(url(src)),'World renderer missing '+name+': '+src);
    summary.worldImages[name]=[...new Set(seen.filter(src=>src.includes('/assets/druid/')).map(src=>src.split('/').pop()))];
   }
   p.vx=120;checkWorld('walk',[DRUID_DATA.textures.walk.src]);
   p.vx=0;p.vy=-400;checkWorld('jump',[DRUID_DATA.textures.jump.src]);
   p.vy=0;druidIdleTime=DRUID_DATA.runtimeIdleDelayMs/1000+.4;
   checkWorld('idle',[DRUID_DATA.textures['female-idle'].src,DRUID_DATA.textures['flower-wind'].src]);
   menuOpen=null;immune=999;druidIdleTime=0;
   const target={...spawn(p.x+240),x:p.x+240,home:p.x+240,y:GROUND,base:GROUND,hp:1e8,maxHP:1e8,alive:true,stun:100,knock:0};
   mobs=[target];const originalDamage=damageMob,hits=[];
   damageMob=function(monster,kind,...args){
    const before=monster.hp,result=originalDamage(monster,kind,...args);
    if(monster===target&&kind==='basic'&&monster.hp<before){hits.push(action.elapsed);monster.knock=0;monster.recoil=0;}
    return result;
   };
   try{
    beginAttack('basic');const cast=action;expect(cast?.druidSeed,'Basic attack creates a seed cast');
    for(let i=0;i<100;i++)update(.01);
    expect(cast.seedTicks===4&&cast.seedShots.length===4&&hits.length===4,'Four actual seed contacts occur by one second');
    for(let i=1;i<hits.length;i++)expect(Math.abs(hits[i]-hits[i-1]-.2)<.011,'Seed shots keep 0.2-second spacing');
    expect(p.x===900,'Seed cast locks character movement');
    checkWorld('seed',[DRUID_DATA.textures['female-seed-laser'].src,DRUID_DATA.textures[DRUID_DATA.assets.seedBloom.imageId].src,DRUID_DATA.textures[DRUID_DATA.assets.beam.imageId].src]);
    summary.seedHits=hits;
   }finally{damageMob=originalDamage;}
   action=null;cool=0;p.mp=maxMP();p.jobSkills.magicBolt=1;jobCooldowns={};mobs=[];p.vx=p.vy=0;
   expect(castJobSkill('magicBolt'),'Druid retains the learned mage spell');update(.15);
   expect(action?.kind==='magicBolt','Active spell is still animating');
   checkWorld('magicBolt',[DRUID_DATA.textures[druidClip('magicBolt').imageId].src]);
   action=null;cool=0;p.vx=p.vy=0;menuOpen=null;save();
   const saved=readCharacterSlot(activeCharacterSlot,true);
   expect(saved.p.secondJob==='druid'&&saved.custom.gender==='female','Druid class and appearance are saved');
   return summary;
  });
  assert.equal(native.seedHits.length,4);
  console.log('PASS installed druid cards, native frames, recovered crops, world sprites and seed combat:',JSON.stringify(native));
  await app.close();app=null;page=await launch();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').filter({hasText:'드루이드검증'}).click();
  await page.locator('#enterSlot').click();
  await page.waitForFunction(()=>started&&isDruid()&&custom.gender==='female'&&!window.leafLoading);
  const resumed=await page.evaluate(async()=>{
   await Promise.all(druidEntryImages().map(image=>image.decode()));
   const image=mageAppearanceImage('walk');
   return {job:p.secondJob,weapon:p.equipment.weapon,name:currentJobName(p),src:image.src,width:image.naturalWidth,gender:custom.gender};
  });
  assert.equal(resumed.job,'druid');assert.equal(resumed.weapon,'staff');assert.equal(resumed.name,'드루이드');
  assert.ok(resumed.src.endsWith('/assets/druid/walk.webp')&&resumed.width>0);
  assert.deepEqual(errors,[],'Installed druid runtime must not emit script or console errors');
  console.log('PASS installed druid save, full application restart, class, gender and motion restoration:',JSON.stringify(resumed));
 }finally{
  if(app)await app.close();
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}
verify(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
