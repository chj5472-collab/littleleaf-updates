'use strict';

// Run the real assembled game without touching a player's save.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),overlay=path.join(root,'overlay','dist');
const explicit=process.argv[2]||process.env.LITTLELEAF_BASE_DIST;
const candidates=explicit?[path.resolve(explicit),path.resolve(explicit,'dist')]:
 [path.join(root,'game','dist'),path.join(root,'dist'),path.resolve(root,'..','littleleaf-playtest','dist')];
const base=candidates.find(dir=>fs.existsSync(path.join(dir,'game.js')));
assert.ok(base,'Pass an assembled dist directory or set LITTLELEAF_BASE_DIST');
const sourcePath=file=>fs.existsSync(path.join(overlay,file))?path.join(overlay,file):path.join(base,file);
const scripts=['jobs-data.js','gear-look.js','audio.js','toolbox.js', 'archer.js','mage.js','druid.js','druid-garden-art.js','druid-garden.js', 'druid-link-art.js', 'druid-link.js',
 'elemental-status.js','season-crown.js','earth-barrage.js','lightning-judgment.js','elemental-vortex.js',
 'stats.js','loot.js','king-slime.js','fighter-hand-frames.js','fighter.js','adventurer.js','game.js','warrior-fx.js','jobs.js','water.js'];
const sources=scripts.map(file=>[file,fs.readFileSync(sourcePath(file),'utf8')]);
const manifest=JSON.parse(fs.readFileSync(sourcePath('assets/druid/garden/manifest.json'),'utf8'));

for(const texture of Object.values(manifest.textures)){
 const file=sourcePath(texture.src);
 assert.ok(fs.existsSync(file),'Packaged garden texture: '+texture.src);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),texture.sha256,
  'Texture hash is tied to the approved sprite: '+texture.src);
}
for(const id of ['seed','fertilizer','growth','idle','attack']){
 const sequence=manifest.sequences[id],texture=manifest.textures[sequence.imageId];
 assert.equal(sequence.frames.length,8,id+' has all eight approved frames');
 for(const frame of sequence.frames){
  const r=frame.sourceRect;
  assert.ok(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=texture.width&&r.y+r.h<=texture.height,id+' crop lies inside sheet');
  assert.ok(frame.durationMs>0,id+' frame has positive timing');
  const anchor=frame.anchor||frame.footAnchor;
  assert.ok(Number.isFinite(anchor.x)&&Number.isFinite(anchor.y),id+' has a stable finite root anchor');
 }
}
console.log('PASS garden five approved sheets, forty frame crops, root anchors and package hashes');

function boot(){
 const elements=new Map(),storage=new Map();
 const graphics=new Proxy({globalAlpha:1},{get:(target,key)=>key in target?target[key]:()=>{}});
 const element=()=>{
  const children=new Map();
  return {style:{},dataset:{},children:[],hidden:false,ended:false,paused:true,currentTime:0,duration:3,
   classList:{add(){},remove(){},toggle(){}},getContext:()=>graphics,append(){},focus(){},addEventListener(){},
   querySelectorAll:()=>[],querySelector(key){if(!children.has(key))children.set(key,element());return children.get(key);},
   getAttribute(key){return this[key]??null;},setAttribute(key,value){this[key]=value;},
   play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;}};
 };
 const byId=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);};
 const seededMath=Object.create(Math);let randomState=0x1f123bb5;
 seededMath.random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296;};
 const context=vm.createContext({document:{getElementById:byId,createElement:element,querySelectorAll:()=>[],querySelector:byId},
  window:{addEventListener(){},navigator:{maxTouchPoints:0}},
  localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)},
  performance:{now:()=>0},requestAnimationFrame(){},refreshMenus(){},refreshCharacter(){},updateQuickbar(){},assert,console,Math:seededMath});
 for(const [file,source]of sources)vm.runInContext(source,context,{filename:file});
 const run=(body,name='druid-garden-regression')=>vm.runInContext(typeof body==='function'?'('+body.toString()+')()':body,context,{filename:name});
 run(function(){
  started=true;menuOpen=null;characterCreated=true;custom.gender='male';
  p.job='mage';p.secondJob='druid';p.level=60;p.equipment={weapon:'staff',armor:true};p.jobSkills={};
  initJobState();loadMap(2);restoreCharacterQuickbar();
  p.x=1000;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.hp=maxHP();p.mp=maxMP();immune=9999;
  action=null;cool=0;jobCooldowns={};mobs=[];projectiles=[];resetDruidGarden();
  globalThis.gardenTestCues=[];leafSound.play=name=>gardenTestCues.push({name,at:time});
  globalThis.gardenTestHits=[];const originalDamage=damageMob;
  damageMob=function(m,kind,dir,amount,...rest){
   const before=m.hp,result=originalDamage(m,kind,dir,amount,...rest);
   if(m.testTarget&&before>0&&m.hp<before){gardenTestHits.push({m,kind,dir,amount,before,after:m.hp,hurt:m.hurt,at:time});m.knock=0;m.recoil=0;}
   return result;
  };
  globalThis.advanceGardenGame=function(seconds){while(seconds>1e-9){const dt=Math.min(.02,seconds);update(dt);seconds-=dt;}};
  globalThis.advanceGardenOnly=function(seconds){while(seconds>1e-9){const dt=Math.min(.02,seconds);time+=dt;updateDruidGarden(dt);seconds-=dt;}};
  globalThis.testGardenMonster=function(x,y=GROUND){return {...spawn(x),x,home:x,y,base:y,hp:1e7,maxHP:1e7,alive:true,stun:9999,knock:0,testTarget:true};};
  globalThis.learnGarden=function(rank=JOB_SKILLS.druidGarden.max){while((p.jobSkills.druidGarden||0)<rank)assert.equal(learnJobSkill('druidGarden'),true);};
  globalThis.firstGardenSeed=function(){learnGarden();advanceGardenOnly(5.7);assert.equal(druidGardenPlants.length,2);return druidGardenPlants[0];};
  globalThis.feedGardenSeed=function(seed){
   const meal=testGardenMonster(seed.x+55,seed.y);meal.hp=1;mobs=[meal];
   damageMob(meal,'basic',1,2);assert.equal(meal.alive,false);mobs=[];
   advanceGardenOnly(4);assert.equal(seed.state,'flower','A genuine death drop grows the waiting seed');return seed;
  };
 });
 return {run};
}
function check(name,body){boot().run(typeof body==='string'?'('+body+')()':body,name);console.log('PASS '+name);}

check('garden is a fifteen-rank advancement passive with independent SP and persistent learning',function(){
 assert.equal(JOB_SKILLS.druidGarden.type,'passive');assert.equal(JOB_SKILLS.druidGarden.max,15);
 assert.equal(JOB_SKILLS.druidGarden.min,32);assert.ok(advancementSkills().includes('druidGarden'));
 assert.ok(!activeJobSkills().includes('druidGarden'));
 const points=advancementPoints(),firstPoints=jobPoints(),mp=p.mp;
 for(let rank=1;rank<=15;rank++){
  assert.equal(learnJobSkill('druidGarden'),true);assert.equal(druidGardenRank(),rank);
  assert.equal(advancementPoints(),points-rank);assert.equal(jobPoints(),firstPoints);assert.equal(p.mp,mp+druidGardenMP(rank));
 }
 assert.equal(learnJobSkill('druidGarden'),false);assert.equal(castJobSkill('druidGarden'),false);
 assert.ok(!p.desktopQuickbar?.slots?.includes('druidGarden'));assert.ok(!p.mobileQuickbar?.slots?.includes('druidGarden'));
 save();const slot=activeCharacterSlot;assert.equal(readCharacterSlot(slot,true).p.jobSkills.druidGarden,15);
 p.jobSkills.druidGarden=0;restoreCharacterSlot(slot,true);initializeCharacterState();assert.equal(druidGardenRank(),15);
});

for(const rank of [1,15])check('garden sowing cadence, rank cap and valid distributed surfaces at rank '+rank,function(){
 learnGarden(RANK);
 advanceGardenGame(4.99);assert.equal(druidGardenPlants.length,0,'No seed before six seconds');
 const first=RANK===15?2:1,cap=RANK===15?8:5;
 advanceGardenGame(.02);assert.equal(druidGardenPlants.length,first,'The first seed batch matches the learned rank');
 advanceGardenGame(6*8);assert.equal(druidGardenPlants.length,cap,'Seeds and flowers share the rank cap');
 for(const plant of druidGardenPlants){
  assert.ok(plant.x>0&&plant.x<WORLD,'Seed lies within the current map');
  assert.ok(Math.abs(plant.y-GROUND)<.01||platforms.some(b=>plant.x>=b.x&&plant.x<=b.x+b.w&&Math.abs(plant.y-b.y)<.01),'Seed sits on real ground or a platform');
  assert.ok(plant.state!=='flower'&&plant.state!=='growing','Unfed seeds cannot bloom by time alone');
 }
 const places=druidGardenPlants.map(plant=>plant.x.toFixed(1)+','+plant.y.toFixed(1));
 assert.equal(new Set(places).size,places.length,'Sowing cannot pile seeds on one spot');
 if(RANK===15)assert.ok(Math.max(...druidGardenPlants.map(p=>p.x))-Math.min(...druidGardenPlants.map(p=>p.x))>WORLD*.45,'Mastered seeds cover the map rather than following the player');
 advanceGardenGame(70);assert.equal(druidGardenPlants.length,cap,'A full garden cannot overfill');
}.toString().replace(/RANK/g,String(rank)));

check('garden death drops occur once, remain local, and feed one waiting seed',function(){
 const seed=firstGardenSeed(),victim=testGardenMonster(seed.x+80,seed.y);victim.hp=1;mobs=[victim];
 damageMob(victim,'basic',1,2);assert.equal(druidFertilizers.length,1);const fertilizer=druidFertilizers[0];
 damageMob(victim,'basic',1,2);assert.equal(druidFertilizers.length,1,'A corpse never drops twice');
 assert.ok(Math.abs(fertilizer.x-victim.x)<10&&Math.abs(fertilizer.y-victim.y)<100,'Fertilizer appears at the defeated enemy');
 mobs=[];advanceGardenOnly(4);
 assert.equal(seed.state,'flower');assert.equal(druidFertilizers.length,0,'The consumed fertilizer is removed');
 assert.equal(druidGardenPlants.filter(p=>p.state==='flower').length,1);
 assert.ok(gardenTestCues.some(c=>c.name==='gardenAbsorb'));assert.ok(gardenTestCues.some(c=>c.name==='gardenBloom'));
});

check('garden attraction cannot consume a distant fertilizer and expires abandoned drops',function(){
 const seed=firstGardenSeed(),far=testGardenMonster(seed.x<WORLD/2?WORLD-55:55,seed.y);far.hp=1;
 damageMob(far,'basic',1,2);assert.equal(druidFertilizers.length,1);
 advanceGardenOnly(3);assert.ok(seed.state!=='flower'&&seed.state!=='growing','A remote death is outside seed attraction');
 druidGardenPlants.length=0;advanceGardenOnly(31);
 assert.equal(druidFertilizers.length,0,'Unused fertilizer has a bounded lifetime');
});

check('garden a respawned monster can drop fertilizer on its next actual death',function(){
 learnGarden(1);const victim=testGardenMonster(1000);victim.hp=1;mobs=[victim];
 damageMob(victim,'basic',1,2);assert.equal(druidFertilizers.length,1);victim.t=.02;
 advanceGardenGame(.03);assert.equal(victim.alive,true,'The existing monster respawn path runs');
 victim.hp=1;damageMob(victim,'basic',1,2);
 assert.equal(druidFertilizers.length,2,'Deduplication resets for the next life of the same monster');
});

check('garden one fertilizer is reserved by one seed and a lost reservation can retarget',function(){
 learnGarden();advanceGardenOnly(5.7);assert.equal(druidGardenPlants.length,2);
 const [first,second]=druidGardenPlants;second.x=first.x+100;second.y=first.y;
 const meal=testGardenMonster(first.x-200,first.y);meal.hp=1;damageMob(meal,'basic',1,2);mobs=[];
 for(let i=0;i<100&&druidFertilizers[0]?.state!=='pulling';i++)advanceGardenOnly(.01);
 const drop=druidFertilizers[0];assert.ok(drop,'The attraction remains visible before consumption');
 assert.equal(drop.targetId,first.id,'The nearer waiting seed reserves the fertilizer');
 // Remove the nearer candidate while it is attracting the drop; the remaining seed must recover it.
 druidGardenPlants.splice(druidGardenPlants.indexOf(first),1);
 advanceGardenOnly(4);assert.equal(second.state,'flower');assert.equal(druidFertilizers.length,0);
 assert.equal(druidGardenPlants.filter(p=>p.state==='flower').length,1,'One fertilizer cannot bloom two plants');
});

for(const direction of [-1,1])check('garden flower attacks both directions, retargets after death and preserves damage feedback '+direction,function(){
 const flower=feedGardenSeed(firstGardenSeed());flower.x=WORLD/2;flower.y=GROUND;p.dir=-(DIRECTION);
 const first=testGardenMonster(flower.x+DIRECTION*110),second=testGardenMonster(flower.x+DIRECTION*210);
 const far=testGardenMonster(flower.x+DIRECTION*950),high=testGardenMonster(flower.x+DIRECTION*150,GROUND-400);
 first.hp=1;mobs=[far,high,second,first];gardenTestHits.length=0;
 advanceGardenOnly(.8);const hits=gardenTestHits.filter(h=>h.kind==='druidGarden');
 assert.ok(hits.length>=1,'An idle flower automatically fires');assert.equal(hits[0].m,first);assert.equal(first.alive,false);
 assert.ok(druidFertilizers.length>=1,'Flower kills recycle through the real death-drop path');
 advanceGardenOnly(2.1);const all=gardenTestHits.filter(h=>h.kind==='druidGarden');
 assert.ok(all.some(h=>h.m===second),'Next shot finds another living target');
 assert.ok(all.every(h=>h.m===first||h.m===second),'Flower excludes far or vertically unrelated enemies');
 assert.ok(all.every(h=>h.dir===DIRECTION&&h.hurt>0),'Direction and normal hit flash are retained');
 assert.ok(Math.abs(all[0].amount-basicPower()*1.5)<1e-6,'Mastered garden deals the displayed 150% attack power');
 assert.ok(gardenTestCues.some(c=>c.name==='gardenShot'));
}.toString().replace(/DIRECTION/g,String(direction)));

check('garden pauses with menus and clears on map, death, class and character reset',function(){
 const flower=feedGardenSeed(firstGardenSeed());flower.x=WORLD/2;flower.y=GROUND;
 const target=testGardenMonster(flower.x+100);mobs=[target];const hp=target.hp;
 menuOpen='skills';advanceGardenGame(10);assert.equal(target.hp,hp,'Menus pause autonomous damage');menuOpen=null;
 loadMap(2);assert.equal(druidGardenPlants.length,0);assert.equal(druidFertilizers.length,0);assert.equal(druidGardenBeams.length,0);
 mobs=[];advanceGardenOnly(5.7);assert.equal(druidGardenPlants.length,2);p.hp=0;updateDruidGarden(.01);assert.equal(druidGardenPlants.length,0);
 p.hp=maxHP();advanceGardenOnly(5.7);assert.equal(druidGardenPlants.length,2);p.secondJob='elementalMaster';updateDruidGarden(.01);assert.equal(druidGardenPlants.length,0);
 p.secondJob='druid';p.jobSkills.druidGarden=15;advanceGardenOnly(5.7);assert.equal(druidGardenPlants.length,2);
 initializeCharacterState();assert.equal(druidGardenPlants.length,0,'Character initialization cannot inherit the previous garden');
 for(const index of [JOB_GATE,KING_WELCOME]){loadMap(index);mobs=[];advanceGardenOnly(20);assert.equal(druidGardenPlants.length,0,'Safe maps never grow a combat garden');}
});

check('garden invalid deltas and large updates cannot exceed plant, fertilizer or hit limits',function(){
 learnGarden();updateDruidGarden(NaN);updateDruidGarden(-2);updateDruidGarden(Infinity);
 assert.equal(druidGardenPlants.length,0,'Invalid elapsed time cannot create plants');
 updateDruidGarden(120);assert.ok(druidGardenPlants.length<=8);
 for(let i=0;i<60;i++){const victim=testGardenMonster(200+i*8);victim.hp=1;damageMob(victim,'basic',1,2);}
 assert.ok(druidFertilizers.length<=36,'Uncollected death drops are bounded');
 for(const plant of druidGardenPlants)assert.ok(Number.isFinite(plant.x)&&Number.isFinite(plant.y));
});

check('the living boss drops three fertilizers every five active seconds',function(){
 learnGarden(); p.map=KING_COURT;
 kingFight={king:testGardenMonster(900)};
 advanceGardenOnly(4.99); assert.equal(druidGardenNextFertilizer,1);
 menuOpen='skills'; advanceGardenOnly(10); menuOpen=null;
 advanceGardenOnly(.01); assert.equal(druidGardenNextFertilizer,4);
 assert.equal(druidFertilizers.length,3);
 advanceGardenOnly(5); assert.equal(druidGardenNextFertilizer,7);
 kingFight.king.alive=false; advanceGardenOnly(5); assert.equal(druidFertilizers.length,0);
});

console.log('All druid garden integration regressions passed.');
