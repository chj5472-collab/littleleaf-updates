'use strict';

// Exercise the real skill entry point and game updates with a disposable in-memory save.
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
const scripts=['jobs-data.js','gear-look.js','audio.js','archer.js','mage.js','druid.js','druid-garden-art.js','druid-garden.js',
 'druid-link-art.js','druid-link.js','elemental-status.js','season-crown.js','earth-barrage.js','lightning-judgment.js','elemental-vortex.js',
 'stats.js','loot.js','king-slime.js','fighter-hand-frames.js','fighter.js','adventurer.js','game.js','warrior-fx.js','jobs.js','water.js'];
const sources=scripts.map(file=>[file,fs.readFileSync(sourcePath(file),'utf8')]);
const manifest=JSON.parse(fs.readFileSync(sourcePath('assets/druid/link-beam/manifest.json'),'utf8'));
for(const [id,texture] of Object.entries(manifest.textures)){
 const bytes=fs.readFileSync(sourcePath(texture.src)),sha=crypto.createHash('sha256').update(bytes).digest('hex');
 assert.equal(sha,texture.sha256,id+' retains its approved PNG bytes');
 assert.equal(sha,manifest.meta.sourcePngSha256[id],id+' is tied to its approved source');
}
let packagedFrames=0;
for(const [id,clip] of Object.entries(manifest.clips)){
 const texture=manifest.textures[clip.imageId];assert.ok(texture,id+' resolves a texture');
 assert.equal(clip.durationMs,clip.frames.reduce((n,f)=>n+f.durationMs,0));
 for(const frame of clip.frames){
  const r=frame.sourceRect,a=frame.anchor;
  assert.ok(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=texture.width&&r.y+r.h<=texture.height,id+' crop is inside its atlas');
  assert.ok(a.x>=0&&a.y>=0&&a.x<=r.w&&a.y<=r.h&&frame.durationMs>0,id+' has a valid fixed anchor and time');
  packagedFrames++;
 }
}
assert.equal(packagedFrames,48);assert.equal(manifest.skillVisuals.projectileCount,3);
assert.equal(manifest.skillVisuals.tetherActivatesOn,'second-target-hit');
console.log('PASS link four approved transparent PNGs, forty-eight crops, anchors and source hashes');

function boot(){
 const elements=new Map(),storage=new Map();
 const graphics=new Proxy({globalAlpha:1},{get:(target,key)=>key in target?target[key]:()=>{}});
 const element=()=>{
  const children=new Map();
  return {style:{},dataset:{},children:[],hidden:false,ended:false,paused:true,currentTime:0,duration:3,
   classList:{add(){},remove(){},toggle(){},contains(){return false;}},getContext:()=>graphics,
   toDataURL:()=> 'data:image/png;base64,',append(){},focus(){},addEventListener(){},querySelectorAll:()=>[],
   querySelector(key){if(!children.has(key))children.set(key,element());return children.get(key);},
   getAttribute(key){return this[key]??null;},setAttribute(key,value){this[key]=value;},
   play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;}};
 };
 const byId=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);};
 const seededMath=Object.create(Math);let seed=0x27af138b;
 seededMath.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const context=vm.createContext({document:{getElementById:byId,createElement:element,querySelectorAll:()=>[],querySelector:byId},
  window:{addEventListener(){},navigator:{maxTouchPoints:0}},
  localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)},
  performance:{now:()=>0},requestAnimationFrame(){},refreshMenus(){},refreshCharacter(){},updateQuickbar(){},assert,console,Math:seededMath});
 for(const [file,source] of sources)vm.runInContext(source,context,{filename:file});
 const run=(body,name='druid-link-regression')=>vm.runInContext(typeof body==='function'?'('+body.toString()+')()':body,context,{filename:name});
 run(function(){
  started=true;menuOpen=null;characterCreated=true;custom.gender='male';
  p.job='mage';p.secondJob='druid';p.level=60;p.equipment={weapon:'staff',armor:true};p.jobSkills={};
  initJobState();loadMap(2);restoreCharacterQuickbar();
  p.x=WORLD/2;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.hp=maxHP();p.mp=maxMP();immune=9999;
  action=null;cool=0;jobCooldowns={};mobs=[];projectiles=[];resetDruidGarden();resetDruidLink();
  globalThis.linkHits=[];globalThis.linkCues=[];globalThis.linkSeenBolts=new Set();globalThis.linkMaxFlowers=0;
  leafSound.play=name=>linkCues.push({name,at:time});
  const originalDamage=damageMob;
  damageMob=function(m,kind,dir,amount,...rest){
   const before=m.hp,result=originalDamage(m,kind,dir,amount,...rest);
   if(m.linkTestTarget&&before>0&&m.hp<before){linkHits.push({m,kind,dir,amount,before,after:m.hp,at:time,hurt:m.hurt});m.knock=0;m.recoil=0;}
   return result;
  };
  globalThis.linkMonster=function(x,y=GROUND){return {...spawn(x),x,home:x,y,base:y,hp:1e8,maxHP:1e8,alive:true,stun:9999,knock:0,linkTestTarget:true};};
  globalThis.learnLink=function(rank=5){while((p.jobSkills.druidLinkBeam||0)<rank)assert.equal(learnJobSkill('druidLinkBeam'),true);};
  globalThis.linkObserve=function(){for(const bolt of druidLinkBolts)linkSeenBolts.add(bolt);linkMaxFlowers=Math.max(linkMaxFlowers,druidLinkFlowers.length);};
  globalThis.advanceLinkGame=function(seconds,step=.01){while(seconds>1e-9){const dt=Math.min(step,seconds);update(dt);linkObserve();seconds-=dt;}};
  globalThis.linkUntil=function(predicate,limit=5){for(let elapsed=0;elapsed<limit&&!predicate();elapsed+=.005)advanceLinkGame(.005);assert.ok(predicate(),'Expected link condition within '+limit+' seconds');};
  globalThis.linkImpactHits=function(){const amount=basicPower()*(60+12*p.jobSkills.druidLinkBeam)/100;return linkHits.filter(h=>String(h.kind).startsWith('druidLink')&&Math.abs(h.amount-amount)<1e-6);};
  globalThis.linkTickHits=function(){const amount=basicPower()*(12+3*p.jobSkills.druidLinkBeam)/100;return linkHits.filter(h=>String(h.kind).startsWith('druidLink')&&Math.abs(h.amount-amount)<1e-6);};
  globalThis.prepareLinkCast=function(direction=1,rank=5){
   learnLink(rank);resetDruidLink();action=null;cool=0;jobCooldowns={};jobEvents=[];jobFX=[];projectiles=[];keys.clear();
   p.x=WORLD/2;p.y=GROUND;p.vx=p.vy=0;p.dir=direction;p.hp=maxHP();p.mp=maxMP();
   linkHits.length=0;linkCues.length=0;linkSeenBolts.clear();linkMaxFlowers=0;
  };
 });
 return {run};
}
function check(name,body){boot().run(typeof body==='string'?'('+body+')()':body,name);console.log('PASS '+name);}

check('link learning uses advancement SP, caps at five, preserves mage skills and survives save initialization',function(){
 const def=JOB_SKILLS.druidLinkBeam;
 assert.equal(def.type,'active');assert.equal(def.max,5);assert.equal(def.min,30);assert.equal(def.cd,8);assert.equal(def.mp,20);
 assert.ok(advancementSkills().includes('druidLinkBeam'));assert.ok(activeJobSkills().includes('druidLinkBeam'));
 for(const id of ['magicBolt','fireball','frostNova','meteor'])assert.ok(activeJobSkills().includes(id),'Inherited mage skill '+id);
 const firstPoints=jobPoints(),secondPoints=advancementPoints(),mp=p.mp;
 for(let rank=1;rank<=5;rank++){assert.equal(learnJobSkill('druidLinkBeam'),true);assert.equal(p.jobSkills.druidLinkBeam,rank);assert.equal(advancementPoints(),secondPoints-rank);}
 assert.equal(learnJobSkill('druidLinkBeam'),false);assert.equal(jobPoints(),firstPoints);assert.equal(p.mp,mp);
 save();const slot=activeCharacterSlot;assert.equal(readCharacterSlot(slot,true).p.jobSkills.druidLinkBeam,5);
 p.jobSkills.druidLinkBeam=0;restoreCharacterSlot(slot,true);initializeCharacterState();assert.equal(p.jobSkills.druidLinkBeam,5);
});

check('link real cast consumes MP once, respects cooldown and locks movement during summoning',function(){
 prepareLinkCast();mobs=[];const x=p.x,mp=p.mp;
 assert.equal(castJobSkill('druidLinkBeam'),true);assert.equal(action.kind,'druidLinkBeam');assert.equal(action.duration,1.8);
 assert.equal(p.mp,mp-20);assert.equal(jobCooldowns.druidLinkBeam,8);
 assert.equal(castJobSkill('druidLinkBeam'),false);assert.equal(p.mp,mp-20);
 keys.add(bindings.right);advanceLinkGame(.9);assert.equal(p.x,x);assert.equal(linkSeenBolts.size,0);keys.clear();
 advanceLinkGame(1);assert.equal(action,null);assert.ok(jobCooldowns.druidLinkBeam>0);assert.equal(castJobSkill('druidLinkBeam'),false);
 action=null;cool=0;jobCooldowns={};p.mp=19;assert.equal(castJobSkill('druidLinkBeam'),false);assert.equal(p.mp,19);
});

for(const direction of [-1,1])check('link three travelling heads pierce then tether only the first pair, facing '+direction,function(){
 prepareLinkCast(DIRECTION);const origin=p.x;
 const a=linkMonster(origin+DIRECTION*260),b=linkMonster(origin+DIRECTION*460),third=linkMonster(origin+DIRECTION*650);
 const behind=linkMonster(origin-DIRECTION*180),high=linkMonster(origin+DIRECTION*210,GROUND-350);
 mobs=[third,b,high,behind,a];assert.equal(castJobSkill('druidLinkBeam'),true);p.dir=-DIRECTION;
 advanceLinkGame(.95);assert.equal(linkHits.length,0,'No instant cast damage');assert.equal(druidLinkTethers.length,0);
 linkUntil(()=>linkImpactHits().some(h=>h.m===a));
 assert.equal(linkImpactHits().filter(h=>h.m===b).length,0,'First enemy is contacted before second');
 assert.equal(druidLinkTethers.length,0,'First contact does not establish a tether');assert.equal(linkTickHits().length,0);
 linkUntil(()=>druidLinkBolts.some(bolt=>(bolt.x-a.x)*DIRECTION>40));
 assert.equal(linkImpactHits().filter(h=>h.m===b).length,0,'The visible tip continues beyond the first target before reaching the second');
 linkUntil(()=>linkImpactHits().some(h=>h.m===b));
 assert.ok(druidLinkTethers.length>0,'Second contact locks the pair');assert.equal(linkTickHits().length,0,'Locking is not an immediate damage tick');
 advanceLinkGame(.38);assert.equal(linkTickHits().length,0,'Damage ticks wait the advertised interval after connection');
 advanceLinkGame(.04);assert.ok(linkTickHits().some(h=>h.m===a)&&linkTickHits().some(h=>h.m===b));
 advanceLinkGame(5);
 const impacts=linkImpactHits(),ticks=linkTickHits();
 assert.equal(linkMaxFlowers,1,'A cast summons exactly one flower');assert.equal(linkSeenBolts.size,3,'One flower emits exactly three distinct travelling heads');
 assert.equal(impacts.filter(h=>h.m===a).length,3);assert.equal(impacts.filter(h=>h.m===b).length,3);
 assert.equal(ticks.filter(h=>h.m===a).length,21,'Three links each make seven periodic ticks');
 assert.equal(ticks.filter(h=>h.m===b).length,21);
 assert.equal(linkHits.length,48,'The pair has no additional hidden damage events');
 for(const target of [a,b])assert.ok(Math.abs(target.maxHP-target.hp-basicPower()*(3*1.2+21*.27))<1e-5,'HP loss matches the advertised impacts and connection ticks');
 assert.ok([...impacts,...ticks].every(h=>h.m===a||h.m===b),'No hidden damage to a third, behind or unrelated-height enemy');
 assert.ok([...impacts,...ticks].every(h=>h.dir===DIRECTION&&h.hurt>0),'Original cast direction and normal hit flash remain');
 assert.equal(third.hp,third.maxHP);assert.equal(behind.hp,behind.maxHP);assert.equal(high.hp,high.maxHP);
 assert.equal(druidLinkTethers.length,0,'Finite tethers expire');
}.toString().replace(/DIRECTION/g,'('+direction+')'));

check('link empty and single-target casts cannot manufacture a connection or extra damage',function(){
 for(const solo of [false,true]){
  prepareLinkCast(1,1);const target=linkMonster(p.x+260);mobs=solo?[target]:[];
  assert.equal(castJobSkill('druidLinkBeam'),true);advanceLinkGame(7);
  assert.equal(linkSeenBolts.size,3);assert.equal(linkMaxFlowers,1);assert.equal(druidLinkTethers.length,0);
  assert.equal(linkTickHits().length,0,'One endpoint cannot receive connection damage');
  assert.equal(linkImpactHits().length,solo?3:0);
  assert.equal(linkHits.length,solo?3:0,'An unpaired head has no hidden damage');
  if(solo)assert.ok(Math.abs(target.maxHP-target.hp-basicPower()*.72*3)<1e-5,'Rank-one impact uses the displayed 72% per shot');
  assert.equal(druidLinkBolts.length,0,'Unpaired rays finish rather than accumulating');
 }
});

check('link first or second lethal contact cannot turn one head into a third-target chain',function(){
 for(const lethalFirst of [true,false]){
  prepareLinkCast();const a=linkMonster(p.x+80),b=linkMonster(p.x+140),third=linkMonster(p.x+200);
  (lethalFirst?a:b).hp=1;mobs=[third,b,a];assert.equal(castJobSkill('druidLinkBeam'),true);
  advanceLinkGame(1.21);
  assert.equal(druidLinkFlowers[0].shots,1,'This observation finishes before the second scheduled head');
  const hits=linkImpactHits();assert.equal(hits.length,2,'A head always ends after its second distinct contact');
  assert.equal(hits[0].m,a);assert.equal(hits[1].m,b);assert.equal(third.hp,third.maxHP);
  assert.equal(druidLinkTethers.length,0,'A dead endpoint cannot be replaced by a third target');
 }
});

check('link swept collision orders contacts geometrically through a large frame',function(){
 prepareLinkCast();const a=linkMonster(p.x+260),b=linkMonster(p.x+460),third=linkMonster(p.x+650);
 mobs=[third,b,a];assert.equal(castJobSkill('druidLinkBeam'),true);
 update(2.2);
 const impacts=linkImpactHits();assert.equal(impacts.length,6,'A large update neither loses nor duplicates the three two-target impacts');
 for(let i=0;i<impacts.length;i+=2){assert.equal(impacts[i].m,a,'First geometric contact');assert.equal(impacts[i+1].m,b,'Second geometric contact');}
 assert.equal(third.hp,third.maxHP);assert.ok(druidLinkTethers.length<=3);
 for(const value of [NaN,Infinity,-1])updateDruidLink(value);
 assert.ok(druidLinkBolts.every(bolt=>Number.isFinite(bolt.x)&&Number.isFinite(bolt.y)),'Invalid elapsed time cannot corrupt a head');
});

check('link endpoints follow moving enemies and disconnect when a target leaves, dies or respawns',function(){
 prepareLinkCast();const a=linkMonster(p.x+260),b=linkMonster(p.x+460);mobs=[a,b];
 assert.equal(castJobSkill('druidLinkBeam'),true);advanceLinkGame(2.4);
 assert.equal(druidLinkTethers.length,3);a.x+=60;b.x+=85;advanceLinkGame(.05);
 assert.ok(druidLinkTethers.every(t=>t.a===a&&t.b===b),'Each link retains its two original enemy references');
 mobs=[b];const aHP=a.hp,bHP=b.hp;advanceLinkGame(1);
 assert.equal(druidLinkTethers.length,0);assert.equal(a.hp,aHP);assert.equal(b.hp,bHP,'An absent endpoint cannot keep damaging its partner');
 prepareLinkCast();const revived=linkMonster(p.x+260),partner=linkMonster(p.x+460);mobs=[revived,partner];
 assert.equal(castJobSkill('druidLinkBeam'),true);advanceLinkGame(2.4);assert.equal(druidLinkTethers.length,3);
 revived.hp=1;damageMob(revived,'basic',1,2);revived.t=.001;advanceLinkGame(.02);
 assert.equal(revived.alive,true,'The real monster respawn path reuses the object');
 const afterRespawn=partner.hp;advanceLinkGame(1);
 assert.equal(druidLinkTethers.length,0,'Old-life links cannot attach to the respawned object');assert.equal(partner.hp,afterRespawn);
});

check('link pauses with menus and clears across map, death, class and character changes',function(){
 function start(){prepareLinkCast();mobs=[linkMonster(p.x+260),linkMonster(p.x+460)];assert.equal(castJobSkill('druidLinkBeam'),true);advanceLinkGame(2.4);assert.equal(druidLinkTethers.length,3);}
 function empty(){assert.equal(druidLinkFlowers.length,0);assert.equal(druidLinkBolts.length,0);assert.equal(druidLinkTethers.length,0);}
 start();const hp=mobs.map(m=>m.hp),ages=druidLinkTethers.map(t=>t.age);menuOpen='skills';advanceLinkGame(2);
 assert.deepEqual(mobs.map(m=>m.hp),hp);assert.deepEqual(druidLinkTethers.map(t=>t.age),ages);menuOpen=null;
 loadMap(2);empty();
 start();p.hp=0;updateDruidLink(.01);empty();p.hp=maxHP();
 start();p.secondJob='elementalMaster';updateDruidLink(.01);empty();p.secondJob='druid';
 start();initializeCharacterState();empty();
});

console.log('All druid linked-beam integration regressions passed.');
