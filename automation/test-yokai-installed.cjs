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
 const gender=custom.gender,summary={gender,assets:0,rendered:[],combat:[],spells:[]};
 expect(isYokai()&&p.equipment.weapon==='orb','Native advancement selects the orb class');
 expect(currentJobName(p)==='요괴술사','The class name reaches the actual character state');
 expect(activeJobSkills().join(',')==='magicBolt,fireball,frostNova,meteor','The four mage spells remain available');
 expect(yokaiClip('basic').frames.length===12,'The approved twelve-frame basic motion is packaged');
 menuOpen='yokai-native-art';
 const images=yokaiEntryImages();
 await Promise.all(images.map(image=>image.decode()));
 expect(images.length>0&&images.every(image=>image.naturalWidth>0&&image.naturalHeight>0),'Every packaged yokai image decodes');
 summary.assets=images.length;

 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=480;
 const g=canvas.getContext('2d',{willReadFrequently:true}),originalDraw=g.drawImage;
 let imageCalls=[];
 g.drawImage=function(image,...args){imageCalls.push(image?.src||'');return originalDraw.call(this,image,...args);};
 function paint(motion,front=false){
  imageCalls=[];g.clearRect(0,0,480,480);
  if(front)drawCharacterFront(g,240,400,.85);
  else hero(g,240,400,.85,p.vx?time*12:0,action);
  const pixels=g.getImageData(0,0,480,480).data;let visible=0,hash=2166136261;
  for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]>24)visible++;hash=Math.imul(hash^pixels[i],16777619);hash=Math.imul(hash^pixels[i+3],16777619);}
  expect(visible>100,gender+' '+motion+' renders a visible character');
  expect(imageCalls.some(src=>src.endsWith('/assets/yokai/'+gender+'-'+motion+'.webp')),gender+' '+motion+' reaches the real character renderer');
  summary.rendered.push(motion);return hash>>>0;
 }
 const damage=damageMob,hits=[],seen=new Set();
 damageMob=function(monster,kind,...args){
  const before=monster.hp,result=damage(monster,kind,...args);
  if(monster.yokaiTestId&&monster.hp<before){
   hits.push({target:monster.yokaiTestId,kind,loss:before-monster.hp});
   monster.knock=0;monster.recoil=0;
  }
  return result;
 };
 function advance(seconds){
  while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;for(const r of projectiles)if(r.life>0)seen.add(r);}
 }
 function until(condition,message,maxSeconds=2){
  for(let elapsed=0;elapsed<maxSeconds&&!condition();elapsed+=.01)advance(.01);
  expect(condition(),message);
 }
 function fixture(){
  action=null;cool=0;skillCool=0;rockCool=0;jobCooldowns={};jobEvents=[];jobFX=[];projectiles=[];iceShield=null;meteorFires=[];
  keys.clear();touchActions.clear();hits.length=0;seen.clear();mobs=[];
  p.x=WORLD/2;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.hp=maxHP();p.mp=maxMP();immune=9999;
  adventurerLandingTime=0;adventurerHitTime=0;playerHitFlashUntil=0;cam=cameraForPlayer();menuOpen=null;
 }
 function monster(id,offset){
  const x=p.x+offset;
  return {...spawn(x),x,home:x,y:GROUND,base:GROUND,hp:1e8,maxHP:1e8,alive:true,stun:9999,knock:0,yokaiTestId:id};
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

  fixture();const target=monster('ordinary',420);mobs=[target];
  beginAttack('basic');
  expect(action?.kind==='basic'&&action.staffBolt,'Basic attack uses the existing orb firing logic');
  advance(.1);expect(projectiles.length===0&&hits.length===0,'The orb fires after its normal windup');paint('basic');
  until(()=>seen.size===1,'The basic attack releases its ordinary orb bolt');
  const bolt=[...seen][0];
  expect(bolt.kind==='bolt'&&bolt.staffBolt&&bolt.purple,'The existing purple orb projectile is used');
  until(()=>hits.length===1,'The ordinary orb bolt actually hits its target');advance(.8);
  expect(seen.size===1&&hits.length===1&&hits[0].target==='ordinary'&&hits[0].kind==='bolt'&&hits[0].loss>0,'One basic attack produces exactly one ordinary orb hit');
  summary.combat.push({case:'ordinary-orb',projectiles:seen.size,hits:hits.length});

  for(const skill of ['magicBolt','fireball','frostNova','meteor']){
   fixture();mobs=[monster('spell-target',420)];
   const before=p.mp;
   expect(castJobSkill(skill),'The learned '+skill+' spell starts');
   expect(action?.kind===skill&&p.mp<before&&jobCooldowns[skill]>0,skill+' keeps real cost and cooldown');
   advance(.1);expect(action?.kind===skill,skill+' remains in its native casting animation');paint('basic');
   expect(p.equipment.weapon==='orb',skill+' preserves the orb');summary.spells.push(skill);
  }
  fixture();save();menuOpen='yokai-native-complete';return summary;
 }finally{damageMob=damage;g.drawImage=originalDraw;}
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
  console.log('PASS installed yokai cards, basic body motions, one ordinary orb hit and retained mage spells:',JSON.stringify(results));

  const switched=await page.evaluate(()=>{
   const expect=(ok,message)=>{if(!ok)throw Error(message);};
   const originalSlot=activeCharacterSlot,otherSlot=originalSlot===0?1:0;
   menuOpen=null;action=null;cool=0;save();
   const second=JSON.parse(JSON.stringify(readCharacterSlot(originalSlot,true)));
   second.custom.name='전환검증';second.custom.gender='male';second.p.secondJob=null;
   localStorage.setItem(characterSlotKey(otherSlot),JSON.stringify(second));
   mobs=[];projectiles=[];beginAttack('basic');
   for(let i=0;i<80&&!projectiles.length;i++)update(.01);
   expect(projectiles.length===1&&projectiles[0].kind==='bolt','The source character has one ordinary bolt before switching');
   activateCharacterSlot(otherSlot);
   expect(!isYokai()&&p.secondJob==null,'The second saved character is restored');
   expect(projectiles.length===0,'The existing character-switch cleanup clears the projectile');
   activateCharacterSlot(originalSlot);
   expect(isYokai()&&p.equipment.weapon==='orb'&&custom.gender==='female','Returning restores the saved female orb class');
   expect(projectiles.length===0,'Returning does not revive the previous attack');
   save();menuOpen='yokai-restart';return {job:p.secondJob,gender:custom.gender,cleared:1};
  });
  console.log('PASS installed yokai actual character-slot switching and in-flight cleanup:',JSON.stringify(switched));
  await app.close();app=null;page=await launch();
  await page.locator('#titleStart').click();await page.locator('#slotList button').filter({hasText:'요괴술사검증'}).click();
  await page.locator('#enterSlot').click();
  await page.waitForFunction(()=>started&&isYokai()&&custom.gender==='female'&&!window.leafLoading);
  const resumed=await page.evaluate(async()=>{
   await Promise.all(yokaiEntryImages().map(image=>image.decode()));
   return {job:p.secondJob,name:currentJobName(p),gender:custom.gender,weapon:p.equipment.weapon,skills:activeJobSkills(),projectiles:projectiles.length};
  });
  assert.deepEqual(resumed,{job:'yokai',name:'요괴술사',gender:'female',weapon:'orb',skills:['magicBolt','fireball','frostNova','meteor'],projectiles:0});
  assert.deepEqual(errors,[],'The installed yokai class must not emit runtime or resource errors');
  console.log('PASS installed yokai full restart, saved class/gender/orb, retained mage spells and clean transient state:',JSON.stringify(resumed));
 }finally{
  if(app)await app.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}

module.exports={exerciseYokaiRuntime,verify};
if(require.main===module)verify(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
