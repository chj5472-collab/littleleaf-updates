'use strict';

// Release gate: the installed app, actual skill controls, native PNG decoding,
// the real combat loop, and a complete restart with a disposable save profile.
const {_electron:electron}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

async function verify(executablePath){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'littleleaf-link-test-')),errors=[];
 let app;
 async function launch(){
  app=await electron.launch({executablePath,env:{...process.env,LITTLELEAF_TEST_PROFILE:profile}});
  const page=await app.firstWindow();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
   if(message.type()!=='error')return;
   const at=message.location();errors.push(message.text()+(at.url?' at '+at.url+':'+(at.lineNumber+1)+':'+(at.columnNumber+1):''));
  });
  await page.locator('#titleStart').waitFor();assert.equal(page.url(),'leaf://game/index.html');
  return page;
 }
 try{
  let page=await launch();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="female"]').click();
  await page.locator('#newCharacterName').fill('연결광선검증');
  await page.locator('#createCharacter').click();
  await require('./test-opening.cjs')(page,'female',false);
  await page.waitForFunction(()=>started&&characterCreated&&!window.leafLoading);
  await page.evaluate(()=>{
   p.job='mage';p.secondJob='druid';p.level=60;p.equipment={weapon:'staff',armor:true};p.jobSkills={};
   initializeCharacterState();loadMap(2);p.hp=maxHP();p.mp=maxMP();immune=9999;mobs=[];
  });
  await page.waitForFunction(()=>!window.leafLoading);
  await page.evaluate(()=>{openMenu('skills');showSkillTab('advancement');});
  const card=page.locator('#jobcard-druidLinkBeam'),learn=card.locator('button');
  await card.waitFor();assert.ok((await card.textContent()).includes('태양꽃 광선'));
  assert.ok((await card.locator('.skill-meta').textContent()).includes('MP 25'));
  await card.locator('img').evaluate(image=>image.decode());
  assert.ok(await card.locator('img').evaluate(image=>image.naturalWidth===240&&image.src.includes('/assets/druid/skill-icons/druidLinkBeam.webp')),
   'The skill icon uses the new dedicated druid icon');
  const points=await page.evaluate(()=>advancementPoints());
  assert.equal(await page.evaluate(()=>druidLinkRank()),1,'Level 30 starter rank is already learned');
  for(let rank=2;rank<=17;rank++){
   await learn.click();
   assert.equal(await page.evaluate(()=>druidLinkRank()),rank);
   assert.equal(await card.locator('.rank-label').textContent(),rank+' / 17');
  }
  assert.equal(await learn.isDisabled(),true);assert.equal(await page.evaluate(()=>advancementPoints()),points-16);
  await card.locator('img').click();
  await page.locator('#bindingRows [data-code="KeyU"]').click();
  assert.equal(await page.evaluate(()=>controlOnKey('KeyU')===keyboardControl('druidLinkBeam')),true,
   'Native icon and keyboard clicks bind the learned skill');
  await page.evaluate(()=>{
   closeMenu();resetDruidLink();action=null;cool=0;jobCooldowns={};keys.clear();
   p.x=WORLD/2;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.hp=maxHP();p.mp=maxMP();mobs=[];
  });
  await page.keyboard.press('u');
  await page.waitForFunction(()=>action?.kind==='druidLinkBeam');
  const nativeKey=await page.evaluate(()=>({kind:action.kind,flower:druidLinkFlowers.length,spent:maxMP()-p.mp,cd:jobCooldowns.druidLinkBeam}));
  assert.equal(nativeKey.kind,'druidLinkBeam');assert.equal(nativeKey.flower,1);
  assert.ok(nativeKey.spent<=25&&nativeKey.spent>=24.5,'Bound keyboard input spends 25 MP before the next-frame mana regeneration');
  assert.ok(nativeKey.cd<=5&&nativeKey.cd>=4.9,'Bound keyboard input starts the real paid cast with a five-second cooldown before next-frame decay');

  const native=await page.evaluate(async()=>{
   const expect=(ok,message)=>{if(!ok)throw Error(message);};
   menuOpen='link-native-art';
   const images=druidLinkImages();await Promise.all(images.map(image=>image.decode()));
   expect(images.length===4&&images.every(image=>image.naturalWidth>0),'All four approved PNG atlases decode');
   const url=src=>new URL(src,location.href).href,byUrl=new Map(images.map(image=>[image.src,image]));
   const canvas=document.createElement('canvas');canvas.width=500;canvas.height=500;
   const g=canvas.getContext('2d',{willReadFrequently:true});
   const summary={decoded:images.length,frames:0,castFrames:0,minimumVisiblePixels:Infinity,genderHashes:{},worldImages:{},combat:[]};
   function pixels(){
    const rgba=g.getImageData(0,0,500,500).data;let visible=0,hash=2166136261;
    for(let i=0;i<rgba.length;i+=4){if(rgba[i+3]>32)visible++;hash=Math.imul(hash^rgba[i],16777619);hash=Math.imul(hash^rgba[i+3],16777619);}
    summary.minimumVisiblePixels=Math.min(summary.minimumVisiblePixels,visible);return {visible,hash:hash>>>0};
   }
   for(const [name,clip] of Object.entries(DRUID_LINK_ART.clips)){
    const texture=DRUID_LINK_ART.textures[clip.imageId],image=byUrl.get(url(texture.src)),hashes=new Set();
    expect(image&&image.naturalWidth===texture.width&&image.naturalHeight===texture.height,name+' atlas dimensions');
    for(const frame of clip.frames){
     const r=frame.sourceRect,scale=360/Math.max(r.w,r.h);
     g.clearRect(0,0,500,500);g.imageSmoothingEnabled=false;
     g.drawImage(image,r.x,r.y,r.w,r.h,(500-r.w*scale)/2,(500-r.h*scale)/2,r.w*scale,r.h*scale);
     const rendered=pixels();expect(rendered.visible>50,name+' contains an invisible crop');hashes.add(rendered.hash);summary.frames++;
    }
    expect(hashes.size>1,name+' animation changes between frames');
   }
   expect(summary.frames===48,'Every approved motion and effect crop is packaged');
   const originalImage=g.drawImage;let calls=[];
   g.drawImage=function(image,...args){calls.push({src:image?.src||'',rect:args.slice(0,4)});return originalImage.call(this,image,...args);};
   try{
    for(const gender of ['male','female']){
     custom.gender=gender;const clip=DRUID_LINK_ART.clips[gender+'Cast'];let elapsed=0;
     for(let index=0;index<clip.frames.length;index++){
      const frame=clip.frames[index],phase=elapsed+frame.durationMs*.5;elapsed+=frame.durationMs;
      for(const dir of [-1,1]){
       calls=[];g.clearRect(0,0,500,500);p.dir=dir;p.vy=0;
       hero(g,250,400,.85,0,{kind:'druidLinkBeam',dir,elapsed:phase/clip.durationMs*1.8,duration:1.8,linkGender:gender});
       const rendered=pixels(),r=frame.sourceRect;
       expect(rendered.visible>100,gender+' cast '+index+' is visible facing '+dir);
       expect(calls.some(call=>call.src===url(DRUID_LINK_ART.textures[clip.imageId].src)&&
        call.rect.join(',')===[r.x,r.y,r.w,r.h].join(',')),gender+' cast '+index+' reaches the real hero renderer');
       if(index===4&&dir===1)summary.genderHashes[gender]=rendered.hash;
       summary.castFrames++;
      }
     }
    }
   }finally{g.drawImage=originalImage;}
   expect(summary.genderHashes.male!==summary.genderHashes.female,'Male and female casting use distinct approved characters');
   function world(name,clipNames){
    const original=ctx.drawImage,seen=[];
    ctx.drawImage=function(image,...args){if(image?.src)seen.push({src:image.src,rect:args.slice(0,4)});return original.call(this,image,...args);};
    try{draw();}finally{ctx.drawImage=original;}
    for(const clipName of clipNames){
     const clip=DRUID_LINK_ART.clips[clipName],src=url(DRUID_LINK_ART.textures[clip.imageId].src);
     expect(seen.some(call=>call.src===src&&clip.frames.some(frame=>{
      const r=frame.sourceRect;return call.rect.join(',')===[r.x,r.y,r.w,r.h].join(',');
     })),'World renderer omitted '+name+' '+clipName);
    }
    summary.worldImages[name]=[...new Set(seen.filter(call=>call.src.includes('/assets/druid/link-beam/')).map(call=>call.src.split('/').pop()))];
   }
   const originalDamage=damageMob,hits=[],heads=new Set();let maximumFlowers=0;
   damageMob=function(monster,kind,dir,amount,...args){
    const before=monster.hp,result=originalDamage(monster,kind,dir,amount,...args);
    if(monster.linkTestTarget&&monster.hp<before){hits.push({monster,kind,dir,amount,at:time});monster.knock=0;monster.recoil=0;}
    return result;
   };
   function advance(seconds){
    while(seconds>1e-9){const dt=Math.min(.005,seconds);update(dt);seconds-=dt;
     for(const bolt of druidLinkBolts)heads.add(bolt);maximumFlowers=Math.max(maximumFlowers,druidLinkFlowers.length);}
   }
   function until(condition){for(let t=0;t<5&&!condition();t+=.005)advance(.005);expect(condition(),'Native collision condition timed out');}
   function monster(x){return {...spawn(x),x,home:x,y:GROUND,base:GROUND,hp:1e8,maxHP:1e8,alive:true,stun:9999,knock:0,linkTestTarget:true};}
   try{
    for(const dir of [-1,1]){
     custom.gender=dir<0?'male':'female';menuOpen=null;resetDruidLink();resetDruidGarden();
     action=null;cool=0;jobCooldowns={};jobEvents=[];jobFX=[];projectiles=[];keys.clear();hits.length=0;heads.clear();maximumFlowers=0;
     p.x=WORLD/2;p.y=GROUND;p.vx=p.vy=0;p.dir=dir;p.hp=maxHP();p.mp=maxMP();immune=9999;cam=cameraForPlayer();
     const a=monster(p.x+dir*260),b=monster(p.x+dir*460),third=monster(p.x+dir*650);mobs=[third,b,a];
     const power=basicPower(),impact=()=>hits.filter(h=>Math.abs(h.amount-power*2)<1e-6),ticks=()=>hits.filter(h=>Math.abs(h.amount-power*.5)<1e-6);
     expect(castJobSkill('druidLinkBeam'),'Native real skill begins');const flower=druidLinkFlowers[0];
     advance(.65);expect(hits.length===0,'Casting does not damage enemies immediately');
     world(dir+'-summon',[custom.gender+'Cast','flowerGrow']);
     advance(.32);expect(heads.size===1&&hits.length===0,'The first head travels from the flower before contact');
     world(dir+'-flight',['flowerFire','beamHead']);
     until(()=>impact().some(h=>h.monster===a));
     expect(!impact().some(h=>h.monster===b)&&druidLinkTethers.length===0&&ticks().length===0,'First contact only pierces');
     world(dir+'-pierce',['pierce']);
     until(()=>impact().some(h=>h.monster===b));
     expect(druidLinkTethers.length>0&&ticks().length===0,'Only the second distinct contact establishes the link');
     world(dir+'-connected',['tether','endpoint']);advance(.38);
     expect(ticks().length===0,'Connection damage waits its first 0.4-second interval');advance(5);
     const direct=[a,b,third].map(target=>impact().filter(h=>h.monster===target).length),periodic=[a,b,third].map(target=>ticks().filter(h=>h.monster===target).length);
     expect(maximumFlowers===1&&flower.shots===3&&heads.size===3,'One native flower emits exactly three travelling heads');
     expect(flower.primaryTargets.size===3&&direct.every(count=>count>0),'Each ray has a distinct first target');
     expect(hits.length===48&&[a,b,third].every((target,i)=>periodic[i]===7*direct[i]&&Math.abs(target.maxHP-target.hp-power*(direct[i]*2+periodic[i]*.5))<1e-5),'Impacts and ticks match actual HP loss');
     expect(druidLinkTethers.length===0,'The three-second links expire');
     summary.combat.push({direction:dir,shots:flower.shots,direct,periodic,damage:power*(3*2+21*.5)});
    }
   }finally{damageMob=originalDamage;}
   custom.gender='female';action=null;cool=0;keys.clear();save();
   const saved=readCharacterSlot(activeCharacterSlot,true);
   expect(saved.p.jobSkills.druidLinkBeam===17&&saved.p.bindings[keyboardControl('druidLinkBeam')]==='KeyU','Mastered rank and native key binding reach the actual save');
   menuOpen='link-native-test';return summary;
  });
  assert.equal(native.frames,48);assert.equal(native.castFrames,32);assert.equal(native.combat.length,2);
  console.log('PASS installed link learning, keyboard binding, native PNG crops, both casting motions and three travelling pair links:',JSON.stringify(native));

  await app.close();app=null;page=await launch();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').filter({hasText:'연결광선검증'}).click();
  await page.locator('#enterSlot').click();
  await page.waitForFunction(()=>started&&isDruid()&&druidLinkRank()===17&&!window.leafLoading);
  const resumed=await page.evaluate(async()=>{
   await Promise.all(druidLinkImages().map(image=>image.decode()));
   return {rank:druidLinkRank(),job:p.secondJob,gender:custom.gender,bound:controlOnKey('KeyU')===keyboardControl('druidLinkBeam')};
  });
  assert.deepEqual(resumed,{rank:17,job:'druid',gender:'female',bound:true});
  await page.evaluate(()=>{
   resetDruidLink();mobs=[];action=null;cool=0;jobCooldowns={};keys.clear();
   p.x=WORLD/2;p.y=GROUND;p.vx=p.vy=0;p.hp=maxHP();p.mp=maxMP();immune=9999;
  });
  await page.keyboard.press('u');await page.waitForFunction(()=>action?.kind==='druidLinkBeam'&&druidLinkFlowers.length===1);
  assert.deepEqual(errors,[],'Installed link skill must not emit script or resource errors');
  console.log('PASS installed link full application restart, mastered skill restoration and persisted native keyboard use:',JSON.stringify(resumed));
 }finally{
  if(app)await app.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}
verify(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
