'use strict';

// Release gate: run the installed Electron app against a disposable save profile.
// Combat is stepped synchronously through the real update loop, so wall-clock
// scheduling and random enemy movement cannot change the expected contacts.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

async function exerciseYokaiRuntime(){
 const expect=(ok,message)=>{if(!ok)throw Error(message);};
 const near=(actual,expected,message)=>expect(Math.abs(actual-expected)<.01,message+' ('+actual+' vs '+expected+')');
 const gender=custom.gender,summary={gender,assets:0,rendered:[],combat:[],spells:[]};
 expect(isYokai()&&p.equipment.weapon==='orb','Native advancement selects the orb class');
 expect(currentJobName(p)==='요괴술사','The class name reaches the actual character state');
 expect(activeJobSkills().join(',')==='magicBolt,fireball,frostNova,meteor,foxSummon,foxGather,kamaitachi,goblinSummon,inkScroll,crowSummon,samgwi,nightParade','The four mage spells remain available');
 expect(yokaiClip('basic').frames.length===12,'The approved twelve-frame basic motion is packaged');
 expect(yokaiClip('idle')?.frames.length===8,'The approved eight-frame fox greeting is packaged');
 for(const motion of ['forward','ice','meteor'])expect(yokaiClip(motion)?.frames.length===6,'The dedicated '+motion+' motion has six frames');
 menuOpen='yokai-native-art';
 const images=yokaiEntryImages();
 await Promise.all(images.map(image=>image.decode()));
 expect(images.length>0&&images.every(image=>image.naturalWidth>0&&image.naturalHeight>0),'Every packaged yokai image decodes');
 summary.assets=images.length;

 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=480;
 const g=canvas.getContext('2d',{willReadFrequently:true}),originalDraw=g.drawImage;
 let imageCalls=[],drawnOrb=null;
 g.drawImage=function(image,...args){imageCalls.push({src:image?.src||'',args,transform:g.getTransform()});return originalDraw.call(this,image,...args);};
 function paint(motion,front=false,expectedFrame=null){
  imageCalls=[];g.clearRect(0,0,480,480);
  if(front)drawCharacterFront(g,240,400,.85);
  else hero(g,240,400,.85,p.vx?time*12:0,action);
  const pixels=g.getImageData(0,0,480,480).data;let visible=0,hash=2166136261;
  for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]>24)visible++;hash=Math.imul(hash^pixels[i],16777619);hash=Math.imul(hash^pixels[i+3],16777619);}
  expect(visible>100,gender+' '+motion+' renders a visible character');
  const body=imageCalls.find(call=>call.src.endsWith('/assets/yokai/'+gender+'-'+motion+'.webp'));
  expect(body,gender+' '+motion+' reaches the real character renderer');
  if(expectedFrame!==null){
   const frame=YOKAI_ART.clips[gender+'-'+motion].frames[expectedFrame],rect=frame.sourceRect;
   const [sx,sy,sw,sh,dx,dy,dw,dh]=body.args;
   expect(sx===rect.x&&sy===rect.y&&sw===rect.w&&sh===rect.h,motion+' renders frame '+expectedFrame+' at its actual cast time');
   // Derive the visible orb from the draw call, independently of the origin helpers.
   if(frame.orbAnchor){
    const ox=dx+frame.orbAnchor.x*dw/sw,oy=dy+frame.orbAnchor.y*dh/sh,t=body.transform;
    const x=t.a*ox+t.c*oy+t.e-240,y=t.b*ox+t.d*oy+t.f-400;
    drawnOrb={local:{x:p.x+x,y:p.y+y},world:{x:p.x+x*fieldArtScale.player,y:p.y+y*fieldArtScale.player}};
   }else drawnOrb=null;
  }
  summary.rendered.push(motion);return hash>>>0;
 }
 function paintAdventureFX(effect,count){
  const sequence=YOKAI_ART.effects[effect],texture=YOKAI_ART.textures[sequence.imageId],calls=[];
  const original=ctx.drawImage;
  ctx.drawImage=function(image,...args){
   if(image?.src?.endsWith('/'+texture.src))calls.push({args,width:image.naturalWidth,height:image.naturalHeight});
   return original.call(this,image,...args);
  };
  try{drawAdventureObjects();}finally{ctx.drawImage=original;}
  expect(calls.length===count,'The actual adventure renderer draws '+count+' '+effect+' sprites');
  for(const {args,width,height} of calls){
   const [sx,sy,sw,sh,,,dw,dh]=args;
   expect(args.length===8&&args.every(Number.isFinite)&&sw>0&&sh>0&&dw>0&&dh>0&&sx>=0&&sy>=0&&sx+sw<=width&&sy+sh<=height,effect+' uses a valid decoded-image crop');
   expect(sequence.frames.some(({sourceRect:r})=>r.x===sx&&r.y===sy&&r.w===sw&&r.h===sh),effect+' draws a packaged animation frame');
  }
  (summary.fx??={})[effect]=calls.length;
 }
 const damage=damageMob,originalShoot=shoot,originalApply=applyJobSkill;
 const originalSpellArt=drawMageSpellArt,originalMeteorArt=drawMeteorArt;
 const originalAdvanceYokai=advanceYokaiAttack,originalSound=leafSound.play;
 const hits=[],seen=new Set(),shots=[],releases=[],effects=[],births=[],sounds=[];
 damageMob=function(monster,kind,...args){
  const before=monster.hp,result=damage(monster,kind,...args);
  if(monster.yokaiTestId&&monster.hp<before){
   hits.push({target:monster.yokaiTestId,kind,loss:before-monster.hp});
   monster.knock=0;monster.recoil=0;
  }
  return result;
 };
 shoot=function(kind,dir,amount,extra={}){
  shots.push({kind,dir,x:extra.x,y:extra.y,elapsed:action?.elapsed});
  return originalShoot(kind,dir,amount,extra);
 };
 applyJobSkill=function(cast){
  releases.push({kind:cast.kind,elapsed:cast.elapsed});return originalApply(cast);
 };
 drawMageSpellArt=function(asset,frame,x,y,...args){
  effects.push({asset,frame,x,y});return originalSpellArt(asset,frame,x,y,...args);
 };
 drawMeteorArt=function(row,frame,x,y,...args){
  effects.push({asset:'meteor-'+row,frame,x,y});return originalMeteorArt(row,frame,x,y,...args);
 };
 advanceYokaiAttack=function(cast){
  const before=projectiles.length,result=originalAdvanceYokai(cast);
  for(const flame of projectiles.slice(before))births.push({flame,x:flame.x,y:flame.y,elapsed:cast.elapsed});
  return result;
 };
 leafSound.play=function(name,...args){sounds.push(name);return originalSound.call(this,name,...args);};
 function aliveFlames(){return projectiles.filter(r=>r.kind==='yokaiFlame'&&r.life>0&&!r.finished);}
 function advance(seconds){
  while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;for(const r of projectiles)if(r.life>0)seen.add(r);}
 }
 function until(condition,message,maxSeconds=3){
  for(let elapsed=0;elapsed<maxSeconds&&!condition();elapsed+=.01)advance(.01);
  expect(condition(),message);
 }
 function fixture(){
  resetYokaiState();
  action=null;cool=0;skillCool=0;rockCool=0;jobCooldowns={};jobEvents=[];jobFX=[];projectiles=[];iceShield=null;meteorFires=[];
  keys.clear();touchActions.clear();hits.length=0;seen.clear();shots.length=0;releases.length=0;effects.length=0;births.length=0;sounds.length=0;mobs=[];
  p.x=WORLD/2;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.hp=maxHP();p.mp=maxMP();immune=9999;
  adventurerLandingTime=0;adventurerHitTime=0;playerHitFlashUntil=0;cam=cameraForPlayer();menuOpen=null;
 }
 function monster(id,offset,boss=false){
  const x=p.x+offset;
  // This supported boss marker keeps a field hitbox and avoids unrelated king encounter AI.
  return {...spawn(x),x,home:x,y:GROUND,base:GROUND,hp:1e8,maxHP:1e8,alive:true,stun:9999,knock:0,boss,yokaiTestId:id};
 }
 function beginVolley(){
  beginAttack('basic');
  expect(action?.yokaiBasic,'The actual basic control starts the yokai attack');
  const cast=action;
  expect(cast.emissionAt>.2&&cast.emissionAt<cast.duration,'The orb animation delays projectile release');
  advance(cast.emissionAt-.001);
  expect(projectiles.length===0&&births.length===0&&hits.length===0,'The windup has no projectile or premature damage');
  paint('basic',false,7);
  expect(imageCalls.some(call=>call.src.endsWith('/'+YOKAI_ART.textures[YOKAI_ART.effects.orbCharge.imageId].src)),'The delayed orb charge reaches the actual renderer');
  advance(.002);paint('basic',false,8);
  const volley=aliveFlames();
  expect(volley.length===3&&projectiles.length===3&&births.length===3&&shots.length===0,'One release emits exactly three ghostflames');
  expect(new Set(volley.map(r=>r.group)).size===1,'All three flames share one targeting decision');
  for(const birth of births){
   near(birth.x,drawnOrb.world.x,'The ghostflame starts at the visible orb x');
   near(birth.y,drawnOrb.world.y,'The ghostflame starts at the visible orb y');
   expect(birth.elapsed>=cast.emissionAt&&birth.elapsed<=cast.emissionAt+.002,'The ghostflame launches at the ninth animation frame');
  }
  return {cast,volley};
 }
 try{
  fixture();summary.frontHash=paint('front',true);paint('side');
  p.dir=-1;paint('side');p.dir=1;
  keys.add(bindings.right);advance(.04);keys.clear();paint('walk');
  fixture();expect(jump(),'Native jump starts');advance(.08);paint('jump');
  p.skills.punch=4;p.skills.rock=4;p.skills.highJump=1;
  for(const motion of ['punch','rock']){
   fixture();beginAttack(motion);expect(action?.kind===motion,'The '+motion+' control starts');
   advance(.1);paint(motion);expect(p.equipment.weapon==='orb',motion+' preserves the orb');
  }

  fixture();const ordinary=monster('ordinary',190),boss=monster('boss',440,true),another=monster('another',570);
  mobs=[ordinary,another,boss];
  const prioritized=beginVolley();
  expect(prioritized.volley.every(r=>r.target===boss&&r.group.target===boss),'Every flame prioritizes the same farther boss');
  const samples=prioritized.volley.map(r=>[{x:r.x,y:r.y}]);
  for(let sample=0;sample<2;sample++){
   advance(.08);
   prioritized.volley.forEach((r,index)=>samples[index].push({x:r.x,y:r.y}));
  }
  expect(hits.length===0,'The three flames travel before contacting their target');
  paintAdventureFX('ghostflame',3);
  for(const [a,b,c] of samples){
   const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y;
   expect(Math.hypot(ux,uy)>1&&Math.hypot(vx,vy)>1,'Each ghostflame visibly travels');
   expect(Math.abs(ux*vy-uy*vx)/Math.hypot(ux,uy)/Math.hypot(vx,vy)>.005,'Each ghostflame changes direction along a curve');
  }
  until(()=>hits.length===3,'All three travelling flames contact the boss');
  paintAdventureFX('impact',3);advance(.9);
  expect(hits.length===3&&seen.size===3&&births.length===3,'One basic attack creates exactly three individual hits');
  expect(hits.every(hit=>hit.target==='boss'&&hit.kind==='basic'&&hit.loss>0),'Only the selected boss takes the three hits');
  expect(ordinary.hp===ordinary.maxHP&&another.hp===another.maxHP,'Other monsters cannot intercept the shared-target volley');
  summary.combat.push({case:'curved-boss-volley',projectiles:seen.size,hits:hits.length});

  fixture();const first=monster('first',350),survivor=monster('survivor',550);first.hp=1;mobs=[survivor,first];
  const retargeted=beginVolley();
  expect(retargeted.volley.every(r=>r.target===first),'Without a boss, every flame selects the nearest living enemy');
  until(()=>!first.alive,'The first actual flame defeats the initial target');
  const remaining=retargeted.volley.filter(r=>!r.finished);
  expect(remaining.length===2&&remaining.every(r=>r.target===survivor&&r.group.target===survivor),'The two surviving flames retarget together after the actual kill');
  until(()=>hits.length===3,'The retargeted volley completes all three contacts');advance(.9);
  expect(hits.length===3&&seen.size===3&&births.length===3&&hits.filter(hit=>hit.target==='first').length===1&&hits.filter(hit=>hit.target==='survivor').length===2,'Retargeting neither loses nor duplicates a flame');
  summary.combat.push({case:'retarget-after-kill',projectiles:seen.size,hits:hits.length});

  fixture();advance(4.99);
  expect(!yokaiPose().idle&&!sounds.includes('yokaiFox'),'The fox waits for the five-second idle delay');
  advance(.02);expect(yokaiPose().idle,'The fox greeting begins after standing still');
  const greeting=yokaiClip('idle'),greetingSeconds=yokaiSequenceDuration(greeting)/1000;
  let frameStart=0;
  for(let frame=0;frame<8;frame++){
   advance(5+(frameStart+greeting.frames[frame].durationMs/2)/1000-yokaiIdleTime);
   expect(yokaiPose().idle,'The greeting remains active through its complete sequence');paint('idle',false,frame);
   frameStart+=greeting.frames[frame].durationMs;
  }
  advance(5+greetingSeconds+.01-yokaiIdleTime);
  expect(!yokaiPose().idle&&yokaiIdleTime<.1&&sounds.filter(name=>name==='yokaiFox').length===1,'The fox greeting completes once and disappears');paint('side');
  advance(4.8);expect(!yokaiPose().idle&&sounds.filter(name=>name==='yokaiFox').length===1,'A completed greeting waits before appearing again');
  advance(.3);expect(yokaiPose().idle&&sounds.filter(name=>name==='yokaiFox').length===2,'A later idle period starts a new greeting once');
  keys.add(bindings.right);advance(.04);keys.clear();
  expect(!yokaiPose(p.vx?1:0).idle&&yokaiIdleTime===0,'Moving immediately cancels the fox greeting');paint('walk');
  fixture();advance(5.1);expect(yokaiPose().idle,'The fox can appear after another quiet period');
  beginAttack('basic');advance(.01);
  expect(action?.yokaiBasic&&!yokaiPose(0,action).idle&&yokaiIdleTime===0,'Attacking immediately dismisses the fox');paint('basic');
  summary.idle='eight rendered frames, delayed, completed once, cancelled on movement and attack';

  for(const [skill,motion,releaseFrame,shotKind,dir] of [
   ['magicBolt','forward',4,'lightning',1],['fireball','forward',4,'fireball',-1],
   ['frostNova','ice',4,null,1],['meteor','meteor',5,null,-1]
  ]){
   fixture();p.dir=dir;mobs=[monster('spell-target',420*dir)];
   const before=p.mp;
   expect(castJobSkill(skill),'The learned '+skill+' spell starts');
   const cast=action,releaseAt=cast.duration*releaseFrame/6;
   expect(cast.kind===skill&&p.mp===before-JOB_SKILLS[skill].mp&&jobCooldowns[skill]===JOB_SKILLS[skill].cd,skill+' keeps real cost and cooldown');
   near(cast.impactAt,releaseAt,skill+' retains its original orb release timing');
   for(let frame=0;frame<6;frame++){
    advance(cast.duration*(frame+.5)/6-cast.elapsed);
    expect(action===cast,skill+' remains in its native casting animation');paint(motion,false,frame);
    effects.length=0;drawJobCombat();
    const asset=motion==='meteor'?'meteor-sigil':skill==='fireball'?'fireball-portal':'magic-bolt-portal';
    if(motion==='meteor'||motion==='forward'&&!cast.hit){
     const effect=effects.find(entry=>entry.asset===asset),origin=motion==='meteor'?drawnOrb.local:drawnOrb.world;
     expect(effect,skill+' renders its existing casting effect');
     near(effect.x,origin.x,skill+' effect x follows the visible orb at frame '+frame);
     near(effect.y,origin.y,skill+' effect y follows the visible orb at frame '+frame);
    }
    if(frame===releaseFrame-1){
     advance(releaseAt-.001-cast.elapsed);
     expect(releases.length===0&&shots.length===0&&!iceShield&&!jobEvents.some(event=>event.kind==='meteorHit'),skill+' does not release before its casting frame');
     advance(.002);paint(motion,false,releaseFrame);
     expect(releases.length===1&&releases[0].kind===skill,skill+' releases exactly once at its casting frame');
     expect(releases[0].elapsed>=releaseAt&&releases[0].elapsed<=releaseAt+.002,skill+' releases at the expected animation boundary');
     if(shotKind){
      expect(shots.length===1&&shots[0].kind===shotKind,skill+' releases the existing projectile');
      near(shots[0].x,drawnOrb.world.x,skill+' projectile launches from the visible orb x');
      near(shots[0].y,drawnOrb.world.y,skill+' projectile launches from the visible orb y');
     }else if(skill==='frostNova')expect(iceShield?.capacity>0,'The ice shield activates on the fifth frame');
     else expect(jobEvents.some(event=>event.kind==='meteorHit'),'The meteor fall starts on the sixth frame');
    }
   }
   expect(releases.length===1,skill+' keeps a single release through its complete motion');
   expect(p.equipment.weapon==='orb',skill+' preserves the orb');summary.spells.push({skill,motion,frames:6,releaseFrame});
  }
  fixture();save();menuOpen='yokai-native-complete';return summary;
 }finally{
  damageMob=damage;shoot=originalShoot;applyJobSkill=originalApply;
  drawMageSpellArt=originalSpellArt;drawMeteorArt=originalMeteorArt;
  advanceYokaiAttack=originalAdvanceYokai;leafSound.play=originalSound;g.drawImage=originalDraw;
 }
}

async function verify(executablePath){
 const {_electron:electron}=require('playwright-core');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'littleleaf-yokai-test-')),errors=[];
 let app;
 async function launch(){
  app=await electron.launch({executablePath,env:{...process.env,LITTLELEAF_TEST_PROFILE:profile}});
  const page=await app.firstWindow();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.locator('#titleStart').waitFor();assert.equal(page.url(),'leaf://game/index.html');return page;
 }
 try{
  let page=await launch();
  await page.locator('#titleStart').click();await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="male"]').click();await page.locator('#newCharacterName').fill('요괴술사검증');
  await page.locator('#createCharacter').click();
  await require('./test-opening.cjs')(page,'male',false);
  await page.waitForFunction(()=>started&&characterCreated&&!window.leafLoading);
  const results=[];
  for(const gender of ['male','female']){
   await page.evaluate(gender=>{
    if(menuOpen)closeMenu();custom.gender=gender;p.job='mage';p.secondJob=null;p.level=60;
    p.map=KING_WELCOME;p.kingTokens=KING_TOKEN_GOAL;p.equipment={weapon:'staff',armor:true};
    p.jobSkills={magicBolt:5,wisdom:4,fireball:4,frostNova:4,meteor:4};initializeCharacterState();openMenu('secondJob');
   },gender);
   const card=page.locator('#chooseYokai');
   assert.equal(await card.isVisible(),true);assert.equal(await card.isEnabled(),true);
   await card.locator('img').evaluate(image=>image.decode());
   assert.ok((await card.locator('img').getAttribute('src')).endsWith('assets/yokai/'+gender+'-card.webp'));
   await card.locator('img').click();
   await page.waitForFunction(()=>isYokai()&&p.equipment.weapon==='orb'&&!menuOpen&&!window.leafLoading);
   await page.evaluate(()=>loadMap(2));await page.waitForFunction(()=>!window.leafLoading);
   results.push(await page.evaluate(exerciseYokaiRuntime));
  }
  assert.notEqual(results[0].frontHash,results[1].frontHash,'The two genders render distinct approved characters');
  console.log('PASS installed yokai cards, curved triple flames, shared boss/retarget decisions, fox greeting, dedicated mage casts and visible-orb release origins:',JSON.stringify(results));

  const switched=await page.evaluate(()=>{
   const expect=(ok,message)=>{if(!ok)throw Error(message);};
   const originalSlot=activeCharacterSlot,otherSlot=originalSlot===0?1:0;
   menuOpen=null;action=null;cool=0;save();
   const second=JSON.parse(JSON.stringify(readCharacterSlot(originalSlot,true)));
   second.custom.name='전환검증';second.custom.gender='male';second.p.secondJob=null;
   localStorage.setItem(characterSlotKey(otherSlot),JSON.stringify(second));
   resetYokaiState();mobs=[];projectiles=[];beginAttack('basic');
   for(let i=0;i<80&&!projectiles.length;i++)update(.01);
   const departing=projectiles.filter(r=>r.kind==='yokaiFlame'&&r.life>0);
   expect(departing.length===3,'The source character has a live volley before switching');
   activateCharacterSlot(otherSlot);
   expect(!isYokai()&&p.secondJob==null,'The second saved character is restored');
   expect(projectiles.length===0&&yokaiVolleys.size===0&&yokaiImpacts.length===0&&yokaiIdleTime===0,'Character switching clears the volley, effects and fox state');
   expect(departing.every(r=>r.finished&&r.life===0),'Previously travelling flames are invalidated');
   activateCharacterSlot(originalSlot);
   expect(isYokai()&&p.equipment.weapon==='orb'&&custom.gender==='female','Returning restores the saved female orb class');
   expect(projectiles.length===0,'Returning does not revive the previous attack');
   save();menuOpen='yokai-restart';return {job:p.secondJob,gender:custom.gender,cleared:departing.length};
  });
  console.log('PASS installed yokai actual character-slot switching and in-flight cleanup:',JSON.stringify(switched));
  await app.close();app=null;page=await launch();
  await page.locator('#titleStart').click();await page.locator('#slotList button').filter({hasText:'요괴술사검증'}).click();
  await page.locator('#enterSlot').click();
  await page.waitForFunction(()=>started&&isYokai()&&custom.gender==='female'&&!window.leafLoading);
  const resumed=await page.evaluate(async()=>{
   await Promise.all(yokaiEntryImages().map(image=>image.decode()));
   return {job:p.secondJob,name:currentJobName(p),gender:custom.gender,weapon:p.equipment.weapon,skills:activeJobSkills(),projectiles:projectiles.length,volleys:yokaiVolleys.size,impacts:yokaiImpacts.length};
  });
  assert.deepEqual(resumed,{job:'yokai',name:'요괴술사',gender:'female',weapon:'orb',skills:['magicBolt','fireball','frostNova','meteor','foxSummon','foxGather','kamaitachi','goblinSummon','inkScroll','crowSummon','samgwi','nightParade'],projectiles:0,volleys:0,impacts:0});
  assert.deepEqual(errors,[],'The installed yokai class must not emit runtime or resource errors');
  console.log('PASS installed yokai full restart, saved class/gender/orb, retained mage spells and clean transient state:',JSON.stringify(resumed));
 }finally{
  if(app)await app.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}

module.exports={exerciseYokaiRuntime,verify};
if(require.main===module)verify(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
