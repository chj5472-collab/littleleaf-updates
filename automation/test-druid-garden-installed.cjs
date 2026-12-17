'use strict';

// Windows release gate: a real installed Electron app and disposable save profile.
const {_electron:electron}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

async function verify(executablePath){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'littleleaf-garden-test-')),errors=[];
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
  await page.locator('#titleStart').waitFor();assert.equal(page.url(),'leaf://game/index.html');
  return page;
 }
 try{
  let page=await launch();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="female"]').click();
  await page.locator('#newCharacterName').fill('정원패시브검증');
  await page.locator('#createCharacter').click();
  await require('./test-opening.cjs')(page,'female',false);
  await page.waitForFunction(()=>started&&characterCreated&&!window.leafLoading);
  await page.evaluate(()=>{
   p.job='mage';p.secondJob='druid';p.level=60;p.equipment={weapon:'staff',armor:true};p.jobSkills={};
   initializeCharacterState();loadMap(2);p.hp=maxHP();p.mp=maxMP();immune=9999;mobs=[];
  });
  await page.waitForFunction(()=>!window.leafLoading);
  await page.evaluate(()=>{openMenu('skills');showSkillTab('advancement');});
  const card=page.locator('#jobcard-druidGarden'),learn=card.locator('button');
  await card.waitFor();assert.ok((await card.textContent()).includes('생명의 정원'));
  assert.ok((await card.locator('.skill-meta').textContent()).includes('패시브'));
  await card.locator('img').evaluate(image=>image.decode());
  const points=await page.evaluate(()=>advancementPoints());
  for(let rank=1;rank<=15;rank++){
   await learn.click();
   assert.equal(await page.evaluate(()=>druidGardenRank()),rank);
   assert.equal(await card.locator('.rank-label').textContent(),rank+' / 15');
  }
  assert.equal(await learn.isDisabled(),true);
  assert.equal(await page.evaluate(()=>advancementPoints()),points-15);
  assert.equal(await page.evaluate(()=>activeJobSkills().includes('druidGarden')||
   Boolean(p.desktopQuickbar?.slots?.includes('druidGarden'))||Boolean(p.mobileQuickbar?.slots?.includes('druidGarden'))),false);
  await page.evaluate(()=>closeMenu());

  const native=await page.evaluate(async()=>{
   const expect=(ok,message)=>{if(!ok)throw Error(message);};
   const images=druidGardenImages();await Promise.all(images.map(image=>image.decode()));
   expect(images.length>=5&&images.every(image=>image.naturalWidth>0),'All garden sheets decode in the installed app');
   const byUrl=new Map(images.map(image=>[image.src,image]));
   const url=src=>new URL(src,location.href).href;
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=320;
   const g=canvas.getContext('2d',{willReadFrequently:true});
   const summary={decoded:images.length,frames:0,minimumVisiblePixels:Infinity,worldImages:{},hits:[],rank:druidGardenRank()};
   for(const id of ['seed','fertilizer','growth','idle','attack']){
    const sequence=DRUID_GARDEN_ART.sequences[id],texture=DRUID_GARDEN_ART.textures[sequence.imageId],image=byUrl.get(url(texture.src));
    expect(image&&sequence.frames.length===8,id+' has eight decoded frames');
    const hashes=new Set();
    for(const frame of sequence.frames){
     const r=frame.sourceRect,scale=250/Math.max(r.w,r.h);
     g.clearRect(0,0,320,320);g.imageSmoothingEnabled=false;
     g.drawImage(image,r.x,r.y,r.w,r.h,(320-r.w*scale)/2,(320-r.h*scale)/2,r.w*scale,r.h*scale);
     const pixels=g.getImageData(0,0,320,320).data;let visible=0,hash=2166136261;
     for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]>32)visible++;hash=Math.imul(hash^pixels[i],16777619);hash=Math.imul(hash^pixels[i+3],16777619);}
     expect(visible>50,id+' has a blank sprite crop');hashes.add(hash>>>0);
     summary.frames++;summary.minimumVisiblePixels=Math.min(summary.minimumVisiblePixels,visible);
    }
    expect(hashes.size>1,id+' contains a changing animation');
   }
   expect(summary.frames===40,'All five recovered eight-frame sequences are packaged');
   function advance(seconds){while(seconds>1e-9){const dt=Math.min(.02,seconds);update(dt);seconds-=dt;}}
   function monster(x,y=GROUND){return {...spawn(x),x,home:x,y,base:y,hp:1e7,maxHP:1e7,alive:true,stun:9999,knock:0};}
   function checkWorld(name,paths){
    const original=ctx.drawImage,seen=[];ctx.drawImage=function(image,...args){if(image?.src)seen.push(image.src);return original.call(this,image,...args);};
    try{draw();}finally{ctx.drawImage=original;}
    for(const src of paths)expect(seen.includes(url(src)),'World renderer omitted '+name+': '+src);
    summary.worldImages[name]=[...new Set(seen.filter(src=>src.includes('/assets/druid/garden/')).map(src=>src.split('/').pop()))];
   }
   function framePath(id){return DRUID_GARDEN_ART.textures[DRUID_GARDEN_ART.sequences[id].imageId].src;}
   resetDruidGarden();menuOpen=null;mobs=[];projectiles=[];jobEvents=[];jobFX=[];action=null;cool=0;keys.clear();
   p.x=1000;p.y=GROUND;p.vx=p.vy=0;p.hp=maxHP();p.mp=maxMP();immune=9999;
   advance(4.99);expect(druidGardenPlants.length===0,'No premature native seed');
   advance(.03);expect(druidGardenPlants.length===2,'Native update sows its first seed');
   const seed=druidGardenPlants[0];p.x=seed.x;p.y=seed.y;p.vx=p.vy=0;cam=cameraForPlayer();
   checkWorld('seed',[framePath('seed')]);advance(.7);
   expect(seed.state==='waiting','Unfed seed remains waiting');
   const meal=monster(seed.x+65,seed.y);meal.hp=1;mobs=[meal];damageMob(meal,'basic',1,2);
   expect(druidFertilizers.length===1&&meal.alive===false,'Real monster death drops fertilizer');
   damageMob(meal,'basic',1,2);expect(druidFertilizers.length===1,'Corpse cannot drop again');mobs=[];
   checkWorld('fertilizer',[framePath('fertilizer')]);
   for(let i=0;i<250&&seed.state!=='growing';i++)advance(.01);
   expect(seed.state==='growing','Nearby fertilizer is attracted and absorbed');checkWorld('growth',[framePath('growth')]);
   for(let i=0;i<250&&seed.state!=='flower';i++)advance(.01);
   expect(seed.state==='flower','The fed seed completes its yellow bloom');
   advance(.25);expect(druidFertilizers.length===0,'Absorbed fertilizer is removed');
   checkWorld('idle',[framePath('idle')]);
   seed.x=WORLD/2;seed.y=GROUND;p.x=seed.x;p.y=GROUND;p.vx=p.vy=0;p.dir=1;cam=cameraForPlayer();
   const left=monster(seed.x-110),right=monster(seed.x+210),far=monster(seed.x+950);left.hp=1;
   mobs=[far,right,left];const originalDamage=damageMob,hits=[];
   damageMob=function(monster,kind,dir,amount,...args){
    const before=monster.hp,result=originalDamage(monster,kind,dir,amount,...args);
    if(kind==='druidGarden'&&monster.hp<before){hits.push({monster,dir,amount,at:time,hurt:monster.hurt});monster.knock=0;monster.recoil=0;}
    return result;
   };
   try{
    for(let i=0;i<300&&hits.length<1;i++)advance(.01);
    expect(hits.length===1&&hits[0].monster===left&&!left.alive,'Flower independently attacks the nearer enemy behind the player');
    expect(hits[0].dir===-1&&hits[0].hurt>0,'Left shot retains damage direction and hit feedback');
    checkWorld('attack',[framePath('attack'),DRUID_DATA.textures[DRUID_DATA.assets.beam.imageId].src]);
    expect(druidFertilizers.length>=1,'A flower kill creates the next fertilizer');
    for(let i=0;i<300&&hits.length<2;i++)advance(.01);
    expect(hits.length===2&&hits[1].monster===right&&hits[1].dir===1,'The next flower shot retargets the living enemy to the right');
    expect(Math.abs(hits[1].at-hits[0].at-1)<.04,'Native flower shots keep their one-second cadence');
    expect(far.hp===far.maxHP,'Out-of-range enemy remains untouched');
    expect(Math.abs(hits[0].amount-basicPower()*1.5)<1e-6,'Mastered passive uses its displayed 150% damage');
    summary.hits=hits.map(hit=>({direction:hit.dir,at:hit.at,amount:hit.amount}));
   }finally{damageMob=originalDamage;}
   mobs=[];advance(40);expect(druidGardenPlants.length===8,'Mastered native garden stops at six total plants');
   expect(!druidGardenPlants.includes(seed),'The mature flower expires');
   hud();expect(!$('druidGardenBadge').hidden&&$('druidGardenCount').textContent.includes('/ 8'),'HUD shows the current six-plant capacity');
   summary.count=druidGardenPlants.length;summary.hud=$('druidGardenCount').textContent;
   save();expect(readCharacterSlot(activeCharacterSlot,true).p.jobSkills.druidGarden===15,'Rank is present in the actual save');
   menuOpen='garden-native-test';return summary;
  });
  assert.equal(native.frames,40);assert.equal(native.hits.length,2);
  console.log('PASS installed garden learning UI, native sprite crops, death fertilizer, growth, two-direction combat, six-plant cap and HUD:',JSON.stringify(native));
  await app.close();app=null;page=await launch();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').filter({hasText:'정원패시브검증'}).click();
  await page.locator('#enterSlot').click();
  await page.waitForFunction(()=>started&&isDruid()&&druidGardenRank()===15&&!window.leafLoading);
  const resumed=await page.evaluate(async()=>{
   await Promise.all(druidGardenImages().map(image=>image.decode()));
   return {rank:druidGardenRank(),job:p.secondJob,gender:custom.gender,passive:JOB_SKILLS.druidGarden.type,capacity:druidGardenSettings().capacity};
  });
  assert.deepEqual(resumed,{rank:15,job:'druid',gender:'female',passive:'passive',capacity:8});
  assert.deepEqual(errors,[],'Installed garden runtime must not emit script or resource errors');
  console.log('PASS installed garden save, complete application restart and mastered passive restoration:',JSON.stringify(resumed));
 }finally{
  if(app)await app.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}
verify(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
