'use strict';

// Run against an assembled game while keeping this checkout's overlay authoritative:
//   node automation/test-earth-barrage.cjs /path/to/assembled/dist
// LITTLELEAF_BASE_DIST is also accepted. No browser, network, or saved user data is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const overlay = path.join(root, 'overlay', 'dist');
const explicitBase = process.argv[2] || process.env.LITTLELEAF_BASE_DIST;
const candidates = explicitBase ? [path.resolve(explicitBase)] : [
  path.join(root, 'game', 'dist'), path.join(root, 'dist'),
];
const base = candidates.find(dir => fs.existsSync(path.join(dir, 'game.js')));
assert.ok(base, 'Pass an assembled dist directory or set LITTLELEAF_BASE_DIST');
const scripts = [
  'jobs-data.js', 'gear-look.js', 'audio.js', 'toolbox.js', 'archer.js', 'mage.js', 'druid.js', 'druid-garden-art.js', 'druid-garden.js', 'druid-link-art.js', 'druid-link.js', 'elemental-status.js', 'season-crown.js', 'earth-barrage.js', 'lightning-judgment.js', 'elemental-vortex.js',
  'stats.js', 'loot.js', 'king-slime.js', 'fighter-hand-frames.js',
  'fighter.js', 'adventurer.js', 'game.js', 'warrior-fx.js', 'jobs.js', 'water.js',
];
const sources = scripts.map(file => {
  const edited = path.join(overlay, file);
  return [file, fs.readFileSync(fs.existsSync(edited) ? edited : path.join(base, file), 'utf8')];
});

function boot() {
  const elements = new Map();
  const storage = new Map();
  const graphics = new Proxy({}, { get: (target, key) => key in target ? target[key] : () => {} });
  const element = () => ({
    style: {}, dataset: {}, hidden: false,
    classList: { add() {}, remove() {}, toggle() {} },
    getContext: () => graphics, append() {}, setAttribute() {}, focus() {},
    querySelectorAll: () => [],
  });
  const context = vm.createContext({
    document: {
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, element());
        return elements.get(id);
      },
      createElement: element, querySelectorAll: () => [],
    },
    window: { addEventListener() {}, navigator: { maxTouchPoints: 0 } },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key),
    },
    performance: { now: () => 0 }, requestAnimationFrame() {},
    refreshMenus() {}, refreshCharacter() {}, updateQuickbar() {},
    assert, console, Math,
  });
  for (const [file, source] of sources) vm.runInContext(source, context, { filename: file });
  const run = (source, filename = 'earth-barrage-regression') => vm.runInContext(source, context, { filename });
  run(`
    started=true;menuOpen=null;characterCreated=true;
    p.job='mage';p.secondJob='elementalMaster';p.level=60;
    p.equipment={weapon:'distanceStaff',armor:true};p.jobSkills={};
    initJobState();loadMap(2);restoreCharacterQuickbar();
    p.x=1000;p.y=GROUND;p.vx=0;p.vy=0;p.dir=1;p.mp=maxMP();p.hp=maxHP();
    cam=cameraForPlayer();immune=999;action=null;cool=0;jobCooldowns={};mobs=[];
    const cues=[];leafSound.play=name=>cues.push({name,at:time});
    const hits=[];const realDamageMob=damageMob;
    damageMob=function(m,kind,dir,amount,...rest){
      const before=m.hp;
      const result=realDamageMob(m,kind,dir,amount,...rest);
      if(kind==='earthBarrage'){
        hits.push({m,dir,at:time,amount,before,after:m.hp});
        // Keep the stationary fixture stationary; real HP, hurt, death, and rewards run normally.
        if(m.testStationary){m.knock=0;m.recoil=0;}
      }
      return result;
    };
    function advance(seconds){
      while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}
    }
    function learnEarth(rank=18){
      for(let i=0;i<rank;i++)assert.equal(learnJobSkill('earthBarrage'),true);
    }
    function testMonster(x,y=GROUND){
      return {...spawn(x),x,home:x,y,base:y,hp:1000000,maxHP:1000000,
        alive:true,stun:100,knock:0,testStationary:true};
    }
    function countCue(name){return cues.filter(c=>c.name===name).length;}
    function earthEffects(){return jobFX.filter(f=>f.phase==='earthRock'||f.phase==='earthImpact');}
    function close(actual,expected,message){assert.ok(Math.abs(actual-expected)<1e-7,message+' ('+actual+' vs '+expected+')');}
  `, 'earth-barrage-fixture');
  return { run };
}

function check(label, source) {
  boot().run(source, label);
  console.log('PASS ' + label);
}

check('earth barrage learning, keyboard quickslot, costs, movement lock, physical damage, caps, and cleanup', `
  const initialMP=p.mp;
  assert.equal(castJobSkill('earthBarrage'),false,'An unlearned skill cannot cast');
  assert.equal(p.mp,initialMP);
  learnEarth();
  assert.equal(activeJobSkills().filter(id=>['elementBurst','emberBloom','glacierRain','earthBarrage'].includes(id)).join(','),
    'elementBurst,emberBloom,glacierRain,earthBarrage','Existing elemental skills keep their order');
  const slot=quickConfig.slots.indexOf('earthBarrage');
  assert.ok(slot>=0&&slot<quickConfig.rows*6,'Learning exposes a visible quickslot');
  p.directKeys=false;
  assert.equal(controlOnKey(bindings[quickKeys[slot]]),keyboardControl('earthBarrage'));
  const key='Digit4';
  assert.equal(placeOnKeyboard(keyboardControl('earthBarrage'),key),true);
  p.mp=99;
  assert.equal(castJobSkill('earthBarrage'),false,'Insufficient MP does not start a cast');
  assert.equal(action,null);assert.equal(p.mp,99);

  const front=Array.from({length:9},(_,i)=>testMonster(p.x+400+i*45));
  const excluded=[testMonster(p.x-100),testMonster(p.x-350),testMonster(p.x+1000),testMonster(p.x+500,GROUND-350)];
  mobs=[...front,...excluded];p.mp=maxMP();
  const beforeMP=p.mp,expected=basicPower()*1.5,startX=p.x;
  handleKeyDown({code:key,repeat:false,preventDefault(){},stopPropagation(){}});keys.clear();
  assert.equal(action?.kind,'earthBarrage','The assigned key reaches the real cast path');
  assert.equal(p.mp,beforeMP-100,'MP is paid exactly once');
  assert.equal(jobCooldowns.earthBarrage,12,'Cooldown begins at twelve seconds');
  close(action.duration,3.35,'The pose lasts 3.35 seconds');
  assert.equal(skillLocksMovement(),true);
  assert.equal(castJobSkill('earthBarrage'),false,'An active cast cannot be recast');
  assert.equal(p.mp,beforeMP-100);
  keys.add(bindings.right);jump();advance(.61);
  assert.equal(p.x,startX,'Windup locks horizontal movement');
  assert.equal(p.y,GROUND,'Windup locks jumping');
  assert.equal(hits.length,0);assert.equal(countCue('earthLaunch'),0);
  advance(.02);
  const rocks=jobFX.filter(f=>f.phase==='earthRock');
  assert.equal(rocks.length,64,'The cast releases 64 visual rocks');
  const waves=new Set(rocks.map(f=>f.wave));
  assert.equal(waves.size,8,'There are eight damage waves');
  for(const wave of waves)assert.equal(rocks.filter(f=>f.wave===wave).length,8,'Each wave has eight visual rocks');
  advance(.14);
  assert.equal(hits.length,0,'Distant monsters cannot take damage before the rocks arrive');
  advance(2.57);
  assert.equal(action?.kind,'earthBarrage','The cast is still active at 3.34 seconds');
  assert.equal(skillLocksMovement(),true);
  assert.equal(p.x,startX,'The full channel locks horizontal movement');
  jump();assert.equal(p.vy,0,'The full channel locks jumping');
  advance(.04);
  assert.equal(action,null);assert.equal(skillLocksMovement(),false);
  assert.ok(p.x>startX,'Movement resumes after the channel');keys.clear();
  const cooldownMP=p.mp;
  assert.equal(castJobSkill('earthBarrage'),false,'Cooldown also blocks after the pose ends');
  assert.equal(p.mp,cooldownMP);
  advance(1.2);

  const victims=new Set(hits.map(hit=>hit.m));
  assert.equal(victims.size,6,'A cast can damage at most six unique enemies');
  assert.equal(hits.length,48,'Six stationary enemies receive eight waves each');
  for(const m of victims){
    assert.ok(front.includes(m),'Every victim is physically in front of the original caster');
    assert.equal(hits.filter(hit=>hit.m===m).length,8,'Visual rocks cannot multiply per-enemy wave damage');
    close(1000000-m.hp,expected*8,'Master rank deals 150% per wave');
  }
  for(const m of mobs.filter(m=>!victims.has(m)))assert.equal(m.hp,1000000,'Extra, rear, high, and out-of-range enemies remain unharmed');
  for(const hit of hits)close(hit.before-hit.after,expected,'The real damage function receives the advertised amount');
  assert.equal(countCue('earthGate'),1);
  assert.equal(countCue('earthLaunch'),64,'Each physical rock requests its launch cue exactly once');
  assert.equal(countCue('earthImpact'),hits.length,'Impact audio corresponds to actual collisions only');
  assert.equal(earthEffects().length,0,'Rocks and impact animations fully expire');
`);

check('earth barrage requires actual ground support and accepts platforms', `
  learnEarth(1);const beforeMP=p.mp;
  for(const vy of [-120,0,120]){
    p.y=GROUND-90;p.vy=vy;
    assert.equal(castJobSkill('earthBarrage'),false,'Airborne casts are rejected, including a zero-velocity apex');
    assert.equal(action,null);assert.equal(p.mp,beforeMP);
    assert.ok(!jobCooldowns.earthBarrage,'A rejected cast does not start cooldown');
  }
  platforms=[{x:900,y:GROUND-150,w:400}];p.x=1100;p.y=GROUND-150;p.vy=0;
  assert.equal(castJobSkill('earthBarrage'),true,'A supported platform is valid ground');
  advance(.05);assert.equal(p.y,GROUND-150,'The channel stays on its platform');
`);

for (const direction of [1, -1]) {
  check('earth barrage ' + (direction > 0 ? 'right' : 'left') + ' direction, no homing, and enemies entering its path', `
    learnEarth();p.x=1800;p.dir=${direction};cam=cameraForPlayer();
    const castX=p.x,dir=p.dir;
    const evader=testMonster(castX+dir*350);
    const behind=testMonster(castX-dir*220);
    const tooFar=testMonster(castX+dir*1000);
    mobs=[evader,behind,tooFar];
    const expected=basicPower()*1.5;
    assert.equal(castJobSkill('earthBarrage'),true);advance(.63);
    assert.equal(hits.length,0);
    const rocks=jobFX.filter(f=>f.phase==='earthRock');
    assert.ok(rocks.every(f=>f.dir===dir),'All stones retain the original facing direction');
    const tracks=rocks.map(f=>({f,y:f.y}));
    evader.y=GROUND-350;evader.base=evader.y;
    const entrant=testMonster(castX+dir*550);mobs.push(entrant);
    p.dir=-dir; // Turning the player does not steer already-released stones.
    advance(4.1);
    assert.equal(evader.hp,1000000,'The barrage never homes upward after an escaping enemy');
    assert.equal(behind.hp,1000000,'An enemy behind the original caster is never hit');
    assert.equal(tooFar.hp,1000000,'The original directional range is respected');
    assert.equal(hits.length,8);
    assert.ok(hits.every(hit=>hit.m===entrant&&hit.dir===dir),'An enemy entering the fixed path is hit from the original direction');
    close(1000000-entrant.hp,expected*8,'Eight physical waves hit the entrant');
    assert.ok(tracks.every(({f,y})=>f.y===y),'All flight tracks stay at their original height');
  `);
}

check('earth barrage delayed rock sound starts once at launch and once at real impact', `
  learnEarth();const target=testMonster(p.x+400);mobs=[target];
  castJobSkill('earthBarrage');advance(.63);
  const delayed=jobFX.find(f=>f.phase==='earthRock'&&f.delay>1.7&&f.y>GROUND-50);
  assert.ok(delayed,'A late low-lane rock crosses the ground target');
  jobFX=[delayed];cues.length=0;hits.length=0;
  const wait=delayed.delay-(delayed.max-delayed.life);
  advance(wait-.02);
  assert.equal(countCue('earthLaunch'),0,'No launch sound during a rock delay');
  assert.equal(hits.length,0);assert.equal(countCue('earthImpact'),0);
  advance(.03);
  assert.equal(countCue('earthLaunch'),1,'The launch cue begins when this rock moves');
  assert.equal(countCue('earthImpact'),0,'Launching is not a collision');
  advance(2.5);
  assert.equal(countCue('earthLaunch'),1,'Later frames never retrigger the launch cue');
  assert.equal(hits.length,1);assert.equal(countCue('earthImpact'),1);
  assert.equal(earthEffects().length,0);
`);

check('earth barrage rank-one damage uses real HP loss', `
  learnEarth(1);const target=testMonster(p.x+400);mobs=[target];
  const expected=basicPower()*.5;
  castJobSkill('earthBarrage');advance(4.5);
  assert.equal(hits.length,8);
  for(const hit of hits)close(hit.before-hit.after,expected,'Rank one deals 50% per wave');
  close(1000000-target.hp,expected*8,'Eight rank-one waves total 400%');
`);

check('earth barrage swept collisions survive large update steps', `
  learnEarth();const target=testMonster(p.x+450);mobs=[target];
  const expected=basicPower()*1.5;
  castJobSkill('earthBarrage');update(.63);
  assert.equal(hits.length,0,'Releasing effects does not apply damage immediately');
  update(.42);
  assert.ok(hits.length>0,'A rock crossing the entire monster between updates still hits');
  update(3.5);advance(.6);
  assert.equal(hits.length,8,'Large steps preserve the per-wave hit cap');
  close(1000000-target.hp,expected*8,'Swept collisions preserve total damage');
  assert.equal(countCue('earthLaunch'),64);
  assert.equal(countCue('earthImpact'),8);
  assert.equal(earthEffects().length,0);
`);

check('earth barrage save restoration and map changes discard transient combat state', `
  learnEarth();mobs=[testMonster(p.x+500)];
  castJobSkill('earthBarrage');advance(.70);save();
  assert.ok(earthEffects().length>0);
  const saved=readCharacterSlot(activeCharacterSlot,true);
  assert.equal(saved.p.jobSkills.earthBarrage,18,'The learned rank is persisted');
  assert.ok(saved.p.desktopQuickbar.slots.includes('earthBarrage'),'The quickslot is persisted');
  assert.equal(Object.hasOwn(saved,'action'),false,'Active casts are not save data');
  assert.equal(Object.hasOwn(saved,'jobFX'),false,'Live projectile objects are not save data');
  restoreCharacterSlot(activeCharacterSlot,true);initJobState();restoreCharacterQuickbar();loadMap(3);
  assert.equal(p.jobSkills.earthBarrage,18);
  assert.ok(quickConfig.slots.includes('earthBarrage'));
  assert.equal(action,null);assert.equal(earthEffects().length,0);
  hits.length=0;cues.length=0;immune=999;advance(4.5);
  assert.equal(hits.length,0,'Previous-map rocks cannot damage new monsters');
  assert.equal(cues.filter(c=>c.name.startsWith('earth')).length,0,'No orphaned earth sounds after restoration');
`);

check('earth barrage character reset discards all pending rocks', `
  learnEarth();mobs=[testMonster(p.x+500)];castJobSkill('earthBarrage');advance(.70);
  assert.ok(earthEffects().length>0);resetCharacter();
  assert.equal(action,null);assert.equal(earthEffects().length,0);
  hits.length=0;cues.length=0;started=true;immune=999;mobs=[];advance(4.5);
  assert.equal(hits.length,0);
  assert.equal(cues.filter(c=>c.name.startsWith('earth')).length,0);
`);
