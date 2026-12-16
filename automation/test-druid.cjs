'use strict';

// Exercise the assembled game and its real advancement UI functions without a player save.
// node automation/test-druid.cjs /path/to/assembled/dist
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), overlay = path.join(root, 'overlay', 'dist');
const explicit = process.argv[2] || process.env.LITTLELEAF_BASE_DIST;
const candidates = explicit ? [path.resolve(explicit), path.resolve(explicit, 'dist')] :
 [path.join(root, 'game', 'dist'), path.join(root, 'dist'), path.resolve(root, '..', 'littleleaf-playtest', 'dist')];
const base = candidates.find(dir => fs.existsSync(path.join(dir, 'game.js')));
assert.ok(base, 'Pass an assembled dist directory or set LITTLELEAF_BASE_DIST');
const sourcePath = file => fs.existsSync(path.join(overlay, file)) ? path.join(overlay, file) : path.join(base, file);
const scripts = ['jobs-data.js', 'gear-look.js', 'audio.js', 'toolbox.js', 'archer.js', 'mage.js', 'druid.js', 'druid-garden-art.js', 'druid-garden.js', 'druid-link-art.js', 'druid-link.js',
 'elemental-status.js', 'season-crown.js', 'earth-barrage.js', 'lightning-judgment.js', 'elemental-vortex.js',
 'stats.js', 'loot.js', 'king-slime.js', 'fighter-hand-frames.js', 'fighter.js', 'adventurer.js',
 'game.js', 'warrior-fx.js', 'jobs.js', 'water.js'];
const sources = scripts.map(file => [file, fs.readFileSync(sourcePath(file), 'utf8')]);
const ui = fs.readFileSync(sourcePath('ui.js'), 'utf8');
// Keep actual openMenu/choice/click handlers/closeMenu; skip unrelated UI construction.
const advancementUI = ui.slice(ui.indexOf('function openMenu('), ui.indexOf('\nfunction refreshMenus('));
assert.ok(advancementUI.includes('function chooseAdvancement('));
const manifest = JSON.parse(fs.readFileSync(sourcePath('assets/druid/manifest.json'), 'utf8'));

for (const texture of Object.values(manifest.textures)) {
 const file = sourcePath(texture.src);
 assert.ok(fs.existsSync(file), 'A referenced sprite is packaged: ' + texture.src);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), texture.sha256,
  'The packaged texture matches the approved motion data: ' + texture.src);
}
for (const portrait of Object.values(manifest.portraits)) assert.ok(fs.existsSync(sourcePath(portrait.src)));
for (const sequence of [...Object.values(manifest.clips), ...Object.values(manifest.overlays), ...Object.values(manifest.assets)]) {
 const texture = manifest.textures[sequence.imageId];
 assert.ok(texture, sequence.id + ' resolves its texture');
 for (const frame of sequence.frames) {
  const r = frame.sourceRect;
  assert.ok(r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0 &&
   r.x + r.w <= texture.width && r.y + r.h <= texture.height, sequence.id + ' frame lies inside its sheet');
  assert.ok(frame.durationMs > 0);
 }
}
console.log('PASS druid packaged sheets, portraits, transparency-source hashes and frame bounds');

function boot() {
 const elements = new Map(), storage = new Map();
 const graphics = new Proxy({globalAlpha: 1}, {get: (target, key) => key in target ? target[key] : () => {}});
 const element = () => {
  const children = new Map();
  return {style: {}, dataset: {}, children: [], hidden: false, ended: false, paused: true,
   currentTime: 0, duration: 3, classList: {add() {}, remove() {}, toggle() {}},
   getContext: () => graphics, append() {}, focus() {}, addEventListener() {}, querySelectorAll: () => [],
   querySelector(key) { if (!children.has(key)) children.set(key, element()); return children.get(key); },
   getAttribute(key) { return this[key] ?? null; }, setAttribute(key, value) { this[key] = value; },
   play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; }};
 };
 const byId = id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); };
 const context = vm.createContext({document: {getElementById: byId, createElement: element,
  querySelectorAll: () => [], querySelector: byId}, window: {addEventListener() {}, navigator: {maxTouchPoints: 0}},
  localStorage: {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)),
   removeItem: key => storage.delete(key)}, performance: {now: () => 0}, requestAnimationFrame() {},
  refreshMenus() {}, refreshCharacter() {}, updateQuickbar() {}, assert, console, Math,
  expectedManifest: manifest});
 for (const [file, source] of sources) vm.runInContext(source, context, {filename: file});
 const run = (source, name = 'druid-regression') => vm.runInContext(source, context, {filename: name});
 run('let previousFocus = null;\n' + advancementUI, 'actual-advancement-ui');
 run(`
  started=true;menuOpen=null;characterCreated=true;custom.gender='male';
  p.job='mage';p.secondJob='druid';p.level=60;p.equipment={weapon:'staff',armor:true};p.jobSkills={};
  initJobState();loadMap(2);restoreCharacterQuickbar();
  p.x=1000;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.mp=maxMP();p.hp=maxHP();cam=cameraForPlayer();immune=999;
  action=null;cool=0;jobCooldowns={};mobs=[];projectiles=[];resetDruidState();
  const cues=[];leafSound.play=name=>cues.push({name,at:time});
  const hits=[],realDamageMob=damageMob;
  damageMob=function(m,kind,dir,amount,...rest){
   const before=m.hp,result=realDamageMob(m,kind,dir,amount,...rest);
   if(m.testTarget&&before>0){hits.push({m,kind,dir,amount,before,after:m.hp,hurt:m.hurt,elapsed:action?.elapsed});m.knock=0;m.recoil=0;}
   return result;
  };
  function advance(seconds){while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
  function testMonster(x,y=GROUND){return {...spawn(x),x,home:x,y,base:y,hp:1000000,maxHP:1000000,alive:true,stun:100,knock:0,testTarget:true};}
  function close(a,b,label,tolerance=1e-6){assert.ok(Math.abs(a-b)<=tolerance,label+' ('+a+' vs '+b+')');}
  function cue(name){return cues.filter(c=>c.name===name).length;}
  function resetCast(){action=null;cool=0;jobCooldowns={};p.mp=maxMP();projectiles=[];jobEvents=[];jobFX=[];iceShield=null;p.vx=p.vy=0;p.y=GROUND;keys.clear();resetDruidState();}
  function enableImages(){
   globalThis.Image=class{
    constructor(){this.complete=true;this.naturalWidth=1;this.naturalHeight=1;}
    set src(value){this._src=value;const d=[...Object.values(DRUID_DATA.textures),...Object.values(DRUID_DATA.portraits)].find(t=>t.src===value);if(d){this.naturalWidth=d.width;this.naturalHeight=d.height;}}
    get src(){return this._src;}
    decode(){return Promise.resolve();}
   };
  }
 `);
 return {run};
}
function check(name, source) { boot().run(source, name); console.log('PASS ' + name); }

check('druid choice card selects the correct advancement and survives save initialization', `
 for(const gender of ['male','female']){
  custom.gender=gender;p.secondJob=null;p.equipment.weapon='orb';p.map=KING_WELCOME;p.kingTokens=KING_TOKEN_GOAL;menuOpen=null;
  openMenu('secondJob');assert.equal($('chooseDruid').hidden,false);assert.equal($('chooseDruid').disabled,false);
  assert.ok($('chooseDruid').querySelector('img').src.endsWith('assets/job-cards/druid-'+gender+'.jpg'));
  assert.equal($('chooseElemental').hidden,false);assert.equal($('chooseDarkKnight').hidden,true);
  $('chooseDruid').onclick();assert.equal(isDruid(),true);assert.equal(p.equipment.weapon,'staff');
  assert.equal(currentJobName(p),'드루이드');assert.equal(menuOpen,null);initJobState();save();
  assert.equal(readCharacterSlot(activeCharacterSlot,true).p.secondJob,'druid');
  restoreCharacterSlot(activeCharacterSlot,true);initializeCharacterState();assert.equal(isDruid(),true);
  assert.equal(p.equipment.weapon,'staff');assert.deepEqual(activeJobSkills(),['magicBolt','fireball','frostNova','meteor','druidLinkBeam','druidThorn','druidRafflesia','druidRain','druidSun','druidWorldTree']);
 }
 p.secondJob=null;p.kingTokens=0;p.map=KING_WELCOME;menuOpen='secondJob';chooseAdvancement('druid');assert.equal(p.secondJob,null,'Normal advancement requirements still apply');
`);

check('druid four separated basic impacts replace the legacy bolt and preserve basic damage rate', `
 const target=testMonster(p.x+200);mobs=[target];const power=damage('basic'),interval=attackInterval();hit();
 assert.equal(action.kind,'basic');assert.equal(action.druidSeed,true);assert.equal(action.duration,1.2);assert.equal(skillLocksMovement(),true);
 const cast=action;advance(.359);assert.equal(hits.length,0);
 for(const [i,at]of [.36,.56,.76,.96].entries()){
  advance(at+.001-action.elapsed);assert.equal(hits.length,i+1);close(hits[i].elapsed,at+.001,'Scheduled hit '+i,.011);
  assert.ok(hits[i].hurt>0,'Normal hit feedback is retained');close(hits[i].before-hits[i].after,hits[i].amount,'Real target HP');
  if(i<3){advance(.198);assert.equal(hits.length,i+1,'No contact between seeds');}
 }
 assert.equal(projectiles.length,0,'The old mage bolt is not fired in addition to the four seeds');
 close(hits.reduce((n,h)=>n+h.amount,0)/Math.max(interval,1.2),power/interval,'Original basic damage per second');
 assert.equal(cue('druidSeedCast'),1);assert.equal(cue('druidSeedShot'),4);assert.equal(cue('druidSeedImpact'),4);
 advance(.3);assert.equal(action,null);advanceDruidAttack(cast);assert.equal(hits.length,4);
`);

for (const dir of [-1, 1]) check('druid targets only ahead and retargets each seed after death, facing ' + dir, `
 p.dir=${dir};const first=testMonster(p.x+p.dir*110),second=testMonster(p.x+p.dir*210);
 const behind=testMonster(p.x-p.dir*30),far=testMonster(p.x+p.dir*1000),high=testMonster(p.x+p.dir*60,GROUND-240);
 first.hp=1;mobs=[behind,far,high,second,first];hit();advance(.37);
 assert.equal(hits.length,1);assert.equal(hits[0].m,first);assert.equal(first.alive,false);
 advance(.8);assert.equal(hits.length,4);assert.ok(hits.slice(1).every(h=>h.m===second));assert.ok(hits.every(h=>h.dir===${dir}));
 for(const target of [behind,far,high])assert.equal(target.hp,1000000);
`);

check('druid large updates drain each seed once, and empty casts finish without damage', `
 const target=testMonster(p.x+180);mobs=[target,target];hit();const cast=action;update(1.1);
 assert.equal(hits.length,4);assert.equal(cast.seedTicks,4);advanceDruidAttack(cast);advanceDruidAttack(cast);assert.equal(hits.length,4);
 advance(.2);assert.equal(action,null);resetCast();mobs=[];hits.length=0;cues.length=0;hit();advance(1.3);
 assert.equal(action,null);assert.equal(hits.length,0);assert.equal(cue('druidSeedShot'),4);assert.equal(cue('druidSeedImpact'),0);
`);

check('druid basic movement lock and map transition clear pending hits', `
 const target=testMonster(p.x+180);mobs=[target];const startX=p.x;hit();keys.add(bindings.right);jump();advance(.4);
 assert.equal(p.x,startX);assert.equal(p.y,GROUND);assert.equal(p.vy,0);assert.equal(hits.length,1);
 loadMap(2);keys.clear();mobs=[];hits.length=0;cues.length=0;advance(1.3);assert.equal(action,null);assert.equal(hits.length,0);
 assert.equal(cue('druidSeedShot'),0,'Map travel does not replay queued seeds');keys.add(bindings.right);advance(.1);assert.ok(p.x>35,'Ordinary movement resumes');
`);

for (const interruption of ['walk', 'jump', 'attack', 'map']) check('druid flower idle starts after five seconds and resets on ' + interruption, `
 advance(4.99);assert.equal(cue('druidFlowerWind'),0);assert.equal(druidPose(0,null).idle,false);
 advance(.02);assert.equal(cue('druidFlowerWind'),1);assert.equal(druidPose(0,null).idle,true);
 if('${interruption}'==='walk'){keys.add(bindings.right);advance(.1);keys.clear();advance(.01);}
 if('${interruption}'==='jump'){jump();advance(.95);advance(.15);}
 if('${interruption}'==='attack'){hit();advance(1.21);}
 if('${interruption}'==='map'){loadMap(2);mobs=[];advance(.01);}
 assert.equal(druidPose(0,null).idle,false);const count=cue('druidFlowerWind');
 advance(4.7);assert.equal(cue('druidFlowerWind'),count,'A new full idle delay is required after interruption');
 advance(.4);assert.equal(cue('druidFlowerWind'),count+1);
`);

check('druid both genders and facings render every original character frame at its own foot anchor', `
 enableImages();const draws=[],scales=[],g={globalAlpha:1,save(){},restore(){},translate(){},scale(x,y){scales.push([x,y]);},drawImage(...args){draws.push(args);}};
 const preload=druidEntryImages();assert.equal(preload.length,16);assert.ok(preload.every(im=>im.src.startsWith('assets/druid/')));
 for(const gender of ['male','female'])for(const direction of [-1,1]){
  custom.gender=gender;p.dir=direction;
  for(const original of Object.values(expectedManifest.clips).filter(c=>c.gender===gender)){
   let elapsed=0;
   for(const frame of original.frames){
    const pose={kind:original.id.slice(gender.length+1),dir:direction,elapsed:(elapsed+frame.durationMs*.4)/1000,duration:original.durationMs/1000};
    if(original.id.endsWith('seed-laser')){pose.kind='basic';pose.druidSeed=true;}
    const before=draws.length;drawFieldMage(g,100,300,.85,0,pose);assert.equal(draws.length,before+1);
    const call=draws.at(-1),r=frame.sourceRect,anchor=frame.footAnchor||frame.anchor;
    assert.equal(call[0].src,expectedManifest.textures[original.imageId].src);
    assert.deepEqual(call.slice(1,5),[r.x,r.y,r.w,r.h]);
    close(call[5]/call[7],-anchor.x/r.w,'Original horizontal anchor');close(call[6]/call[8],-anchor.y/r.h,'Original foot anchor');
    assert.deepEqual(scales.at(-1),[direction,1]);elapsed+=frame.durationMs;
   }
  }
 }
 assert.equal(draws.length,248,'All 124 character frame records render for two facings');
`);

check('druid seed beams join flower origins to the captured impact point for both genders and facings', `
 enableImages();const calls=[],transforms=[];ctx.drawImage=(...args)=>calls.push(args);ctx.transform=(...args)=>transforms.push(args);
 for(const gender of ['male','female'])for(const dir of [-1,1]){
  resetCast();custom.gender=gender;p.dir=dir;const target=testMonster(p.x+dir*160);target.hp=1;mobs=[target];hit();advance(.37);
  const cast=action,shot=cast.seedShots[0];assert.equal(target.alive,false);assert.equal(shot.hit,true);
  const originalEnd={...shot.end};target.x+=500;mobs=[];
  let elapsed=0;
  for(const frame of expectedManifest.assets.beam.frames){
   cast.elapsed=shot.at+(elapsed+frame.durationMs*.4)/1000;calls.length=0;transforms.length=0;drawDruidAttack(cast);
   assert.equal(transforms.length,1,'Exactly one active beam after the first seed');
   const [a,b,c,d,e,f]=transforms[0],start=frame.startAnchor,end=frame.endAnchor;
   close(a*start.x+c*start.y+e,shot.origin.x,'Beam begins at flower x');close(b*start.x+d*start.y+f,shot.origin.y,'Beam begins at flower y');
   close(a*end.x+c*end.y+e,originalEnd.x,'Beam ends at impact x');close(b*end.x+d*end.y+f,originalEnd.y,'Beam ends at impact y');
   const r=frame.sourceRect;assert.ok(calls.some(call=>call[0].src.endsWith('seed-beam-impact.webp')&&call[1]===r.x&&call[2]===r.y&&call[3]===r.w&&call[4]===r.h));
   assert.ok(calls.some(call=>call[0].src.endsWith('seed-bloom.webp')),'The recovered bloom sprites accompany the shot');
   assert.ok(calls.some(call=>call[0].src.endsWith('seed-beam-impact.webp')&&call[2]>600),'A lethal shot keeps its visible impact');
   elapsed+=frame.durationMs;
  }
 }
`);

for (const id of ['magicBolt', 'fireball', 'frostNova', 'meteor']) check('druid retains learned mage skill behavior and its approved pose: ' + id, `
 p.jobSkills.${id}=1;const target=testMonster(p.x+200);mobs=[target];const mp=p.mp;
 assert.equal(castJobSkill('${id}'),true);assert.equal(action.kind,'${id}');assert.equal(skillLocksMovement(),true);
 assert.equal(druidPose(0,action).clip.id,'male-${id}');assert.equal(p.mp,mp-JOB_SKILLS.${id}.mp);
 advance(.7);
 if('${id}'==='frostNova'){assert.ok(iceShield&&iceShield.capacity>0);}
 else{advance(1.2);assert.ok(hits.some(h=>h.m===target),'The original spell still affects its target');}
`);

console.log('All druid integration regressions passed.');

check('world tree unlocks only through the level 50 quest; legacy Sunflower is now a normal skill', `
 p.jobSkills.druidSun=5;p.level=60;initJobState();assert.equal(p.jobSkills.druidSun,5);
 assert.equal(JOB_SKILLS.druidSun.min,48);assert.equal(JOB_SKILLS.druidSun.cd,25);
 assert.equal(JOB_SKILLS.druidWorldTree.min,50);assert.equal(JOB_SKILLS.druidWorldTree.max,1);
 assert.equal(JOB_SKILLS.druidWorldTree.questOnly,true);assert.equal(learnJobSkill('druidWorldTree'),false);
 p.level=49;p.map=KING_WELCOME;p.x=WELCOME_MENTOR_X;assert.equal(talkWorldTreeQuest(),false);
 p.level=50;const before=advancementPoints();assert.equal(talkWorldTreeQuest(),true);assert.equal(p.worldTreeQuest,0);
 p.map=2;recordWorldTreeQuestKill();assert.equal(p.worldTreeQuest,0);
 p.map=CAPITAL_ROAD;for(let i=0;i<20;i++)recordWorldTreeQuestKill();assert.equal(p.worldTreeQuest,20);
 p.map=KING_WELCOME;p.x=WELCOME_MENTOR_X;assert.equal(talkWorldTreeQuest(),true);
 assert.equal(p.jobSkills.druidWorldTree,1);assert.equal(p.worldTreeQuest,null);assert.equal(advancementPoints(),before);
 save();assert.equal(readCharacterSlot(activeCharacterSlot,true).p.jobSkills.druidWorldTree,1);
`);
check('world tree emits roots and flowers, eight alternating hits and one final hit, then clears; no extra damage after map change', `
 p.jobSkills.druidWorldTree=1;p.x=1000;p.dir=1;p.mp=1000;const mp=p.mp;const power=druidSummonPower();
 const target=testMonster(p.x+145);mobs=[target];assert.equal(castJobSkill('druidWorldTree'),true);
 assert.equal(p.mp,mp-250);assert.equal(jobCooldowns.druidWorldTree,75);assert.equal(worldTree.x,1145);
 assert.equal(action.cutin,true);assert.ok($('spiritCutin').src.endsWith('/druid/awakening/male.mp4'));
 assert.ok(Math.abs(worldTreeGroundRatio-1900/2048)<1e-9);closeSpiritCutin();action.cutin=false;
 const tree=worldTree;advance(1.3);assert.equal(action,null);assert.equal(worldTree,tree);assert.equal(tree.flowers.length,6,'The first one-second wave contains six flower bombs');
 advance(8.6);assert.equal(tree.quickHits,0);assert.ok(hits.some(h=>h.kind==='druidWorldTree'&&Math.abs(h.amount-power*2)<1e-6));
 advance(2.8);assert.equal(tree.quickHits,8);assert.equal(hits.filter(h=>h.kind==='druidWorldTree'&&Math.abs(h.amount-power*3.5)<1e-6).length,8);
 assert.equal(cue('worldTreeRootSlam'),8);assert.equal(cue('worldTreeFinal'),0);
 advance(.65);assert.equal(tree.finalHit,true);assert.equal(cue('worldTreeFinal'),1);assert.equal(hits.filter(h=>h.kind==='druidWorldTree'&&Math.abs(h.amount-power*25)<1e-6).length,1);
 advance(1.2);assert.equal(worldTree,null);
 p.x=1000;action=null;jobCooldowns={};p.mp=maxMP()+250;p.vx=p.vy=0;p.y=GROUND;assert.equal(castJobSkill('druidWorldTree'),true);
 loadMap(2);assert.equal(worldTree,null);
`);

check('druid advancement ranks, merged forest bond and level 60 SP total stay aligned', `
 const maxima=druidPaidSkills.reduce((sum,id)=>sum+JOB_SKILLS[id].max,0);
 assert.equal(maxima,92);assert.equal(p.jobSkills.druidLinkBeam,1);assert.equal(advancementPoints(),91);
 assert.equal(JOB_SKILLS.druidGarden.min,32);assert.equal(JOB_SKILLS.druidThorn.min,35);
 assert.equal(JOB_SKILLS.druidBond.min,38);assert.equal(JOB_SKILLS.druidRafflesia.min,40);
 assert.equal(JOB_SKILLS.druidRain.min,44);assert.equal(JOB_SKILLS.druidSun.min,48);
 assert.ok(!druidSkills.includes('druidDew'));assert.equal(druidBondPercent(JOB_SKILLS.druidBond.max),30);
 assert.equal(druidBondHP(JOB_SKILLS.druidBond.max),500);assert.equal(druidBondHealPercent(JOB_SKILLS.druidBond.max),10);
 assert.equal(druidGardenMP(JOB_SKILLS.druidGarden.max),500);
 const old=p.jobSkills;p.jobSkills={...old,druidBond:4,druidDew:5};initJobState();assert.equal(p.jobSkills.druidBond,9);
 assert.equal(p.jobSkills.druidDew,undefined,'Old blue-dew rank is merged into forest bond and removed');
`);

check('druid requested balance endpoints and mana costs are exact', `
 for(const [id,first,last] of [['druidLinkBeam',100,200],['druidLinkTick',25,50],['druidGarden',80,150],['druidThorn',70,120],['druidRafflesia',100,200],['druidSun',85,150]]){
  const skill=id==='druidLinkTick'?'druidLinkBeam':id;
  assert.equal(druidPercent(id,1),first,id+' first rank');assert.equal(druidPercent(id,JOB_SKILLS[skill].max),last,id+' mastered rank');
 }
 assert.equal(JOB_SKILLS.druidLinkBeam.mp,25);assert.equal(JOB_SKILLS.druidLinkBeam.cd,5);
 assert.equal(JOB_SKILLS.druidThorn.mp,50);assert.equal(JOB_SKILLS.druidRafflesia.mp,80);
 assert.equal(JOB_SKILLS.druidRain.mp,120);assert.equal(JOB_SKILLS.druidSun.mp,150);assert.equal(JOB_SKILLS.druidWorldTree.mp,250);
 assert.deepEqual(druidGardenSettings(1),{rank:1,capacity:5,sowInterval:5,seedCount:1,fertilizerRange:600,fertilizerVerticalRange:300,fertilizerLife:15,maxFertilizers:36,attackRange:720,attackVerticalRange:270,attackInterval:1,damageMultiplier:.8});
 const garden=druidGardenSettings(15);assert.equal(garden.capacity,8);assert.equal(garden.seedCount,2);assert.equal(garden.damageMultiplier,1.5);
`);
