'use strict';

// Run from the release checkout:
//   node automation/test-glacier.cjs [path/to/assembled/dist]
// LITTLELEAF_BASE_DIST is also accepted. The overlay always takes precedence.
// A sibling LittleLeaf build ZIP is supported for local checks before assembly.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const overlay = path.join(root, 'overlay', 'dist');
const scripts = [
  'jobs-data.js', 'gear-look.js', 'audio.js', 'toolbox.js', 'archer.js', 'mage.js', 'druid.js', 'druid-garden-art.js', 'druid-garden.js', 'druid-link-art.js', 'druid-link.js', 'elemental-status.js', 'season-crown.js', 'earth-barrage.js', 'lightning-judgment.js', 'elemental-vortex.js',
  'stats.js', 'loot.js', 'king-slime.js', 'fighter-hand-frames.js',
  'fighter.js', 'adventurer.js', 'game.js', 'warrior-fx.js', 'jobs.js', 'water.js',
];
const explicitBase = process.argv[2] || process.env.LITTLELEAF_BASE_DIST;
const candidates = explicitBase ? [path.resolve(explicitBase)] : [
  path.join(root, 'game', 'dist'), path.join(root, 'dist'),
];
const base = candidates.find(dir => fs.existsSync(path.join(dir, 'game.js')));
if (explicitBase) assert.ok(base, 'The supplied base dist must contain game.js');

let archivedSource;
function loadArchivedBase() {
  if (archivedSource) return archivedSource;
  const archives = [root, path.dirname(root)].flatMap(dir => fs.readdirSync(dir)
    .filter(name => /^LittleLeaf.*\.zip$/i.test(name)).map(name => path.join(dir, name)))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  assert.ok(archives.length, 'Pass an assembled dist directory or set LITTLELEAF_BASE_DIST');
  const code = `import json,sys,zipfile
names=json.loads(sys.argv[2]); out={}
with zipfile.ZipFile(sys.argv[1]) as z:
 for name in names:
  matches=[p for p in z.namelist() if p.endswith('/dist/'+name) or p=='dist/'+name]
  if matches: out[name]=z.read(matches[0]).decode('utf-8-sig')
print(json.dumps(out))`;
  for (const python of ['python3', 'python']) {
    try {
      archivedSource = JSON.parse(execFileSync(python,
        ['-c', code, archives[0], JSON.stringify(scripts)],
        { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }));
      return archivedSource;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw new Error('ZIP fallback needs Python; pass an assembled dist directory instead');
}
function sourceFor(file) {
  const modified = path.join(overlay, file);
  if (fs.existsSync(modified)) return fs.readFileSync(modified, 'utf8');
  if (base) return fs.readFileSync(path.join(base, file), 'utf8');
  const text = loadArchivedBase()[file];
  assert.equal(typeof text, 'string', 'Missing base game script: ' + file);
  return text;
}
const sources = scripts.map(file => [file, sourceFor(file)]);

function boot() {
  const elements = new Map();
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
    localStorage: { getItem: () => null, setItem() {} },
    performance: { now: () => 0 }, requestAnimationFrame() {},
    refreshMenus() {}, refreshCharacter() {}, updateQuickbar() {},
    assert, console, Math,
  });
  for (const [file, text] of sources) vm.runInContext(text, context, { filename: file });
  const run = text => vm.runInContext(text, context);
  run(`
    started=true;menuOpen=null;
    p.job='mage';p.secondJob='elementalMaster';p.level=60;
    p.equipment={weapon:'distanceStaff',armor:true};p.jobSkills={};
    initJobState();loadMap(2);
    p.x=1000;p.y=GROUND;p.vx=0;p.vy=0;p.mp=maxMP();p.hp=maxHP();
    cam=cameraForPlayer();immune=999;action=null;cool=0;jobCooldowns={};
    const cues=[];leafSound.play=name=>cues.push({name,at:time});
    const hits=[];const realDamageMob=damageMob;
    damageMob=function(m,kind,...args){
      const before=m.hp;
      const result=realDamageMob(m,kind,...args);
      if(kind==='glacierRain'){
        hits.push({m,at:time,amount:args[1],before,after:m.hp});
        if(m.testStationary){m.knock=0;m.recoil=0;}
      }
      return result;
    };
    function advance(seconds){
      while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}
    }
    function learnGlacier(){
      for(let rank=0;rank<18;rank++)assert.equal(learnJobSkill('glacierRain'),true);
    }
    function testMonster(x,y=GROUND){
      return {...spawn(x),x,home:x,y,base:y,hp:100000,maxHP:100000,
        alive:true,stun:100,knock:0,testStationary:true};
    }
    function populate(){
      const visible=Array.from({length:16},(_,i)=>testMonster(cam+60+i*75,i%2?GROUND:260));
      const outside=[testMonster(cam-100),testMonster(cam+W+100),
        testMonster(p.x,-100),testMonster(p.x,H+200)];
      mobs=[...visible,...outside];return {visible,outside};
    }
  `);
  return { run };
}

// Drive the real learning, quickslot keyboard, action, effect, and damage paths.
let game = boot();
game.run(`
  const fixture=populate();const initialMP=p.mp;
  assert.equal(castJobSkill('glacierRain'),false,'Unlearned skill must not cast');
  assert.equal(p.mp,initialMP);
  learnGlacier();
  assert.equal(activeJobSkills().filter(id=>['elementBurst','emberBloom','glacierRain'].includes(id)).join(','),'elementBurst,emberBloom,glacierRain');
  const slot=quickConfig.slots.indexOf('glacierRain');
  assert.ok(slot>=0&&slot<quickConfig.rows*6,'Learning exposes the skill in a quickslot');
  const legacyKey=bindings[quickKeys[slot]];
  p.directKeys=false;
  assert.equal(controlOnKey(legacyKey),keyboardControl('glacierRain'),'Legacy quickslot maps to the new skill');
  const key='Digit3';
  assert.equal(placeOnKeyboard(keyboardControl('glacierRain'),key),true,'Direct keyboard assignment accepts the new skill');
  p.mp=JOB_SKILLS.glacierRain.mp-1;
  assert.equal(castJobSkill('glacierRain'),false,'Insufficient MP must not start an action');
  assert.equal(action,null);
  p.mp=maxMP();const beforeMP=p.mp,expected=basicPower()*4.5;
  handleKeyDown({code:key,repeat:false,preventDefault(){},stopPropagation(){}});
  keys.clear();
  assert.equal(action?.kind,'glacierRain','Assigned keyboard control reaches the new skill');
  assert.equal(p.mp,beforeMP-80,'Cast pays MP once');
  assert.equal(jobCooldowns.glacierRain,10);
  assert.equal(skillLocksMovement(),true);
  assert.equal(castJobSkill('glacierRain'),false,'Action cannot be recast while casting');
  assert.equal(p.mp,beforeMP-80);
  const startX=p.x;
  keys.add(bindings.right);jump();advance(.48);keys.clear();
  assert.equal(p.x,startX,'Horizontal movement is locked during the cast');
  assert.equal(p.y,GROUND,'Jump is locked during the cast');
  assert.equal(hits.length,0,'No damage before the falling ice arrives');
  assert.equal(jobFX.filter(f=>f.phase==='glacierFall').length,0,'Windup has no early rain');
  assert.equal(cues.filter(c=>c.name==='glacierFall').length,0,'Windup has no falling cue');
  advance(.03);
  const falls=jobFX.filter(f=>f.phase==='glacierFall');
  assert.equal(falls.length,36,'Dense screen-wide shower is spawned');
  const targets=falls.filter(f=>f.target).map(f=>f.target);
  assert.equal(targets.length,36,'Every falling ice chunk carries a target and its own damage');
  assert.equal(new Set(targets).size,10,'A cast can select only ten unique targets');
  assert.ok(targets.some(m=>m.y===GROUND)&&targets.some(m=>m.y!==GROUND),'Both elevations are covered');
  assert.ok(targets.every(m=>fixture.visible.includes(m)),'Outside monsters are never selected');
  advance(.48);
  assert.equal(action,null,'Casting pose ends independently of the shower');
  assert.equal(skillLocksMovement(),false);
  assert.equal(castJobSkill('glacierRain'),false,'Cooldown also blocks after the pose ends');
  advance(2.1);
  assert.ok(hits.length>=36,'All 36 ice chunks can deal damage, including repeated hits on one monster');
  assert.equal(new Set(hits.map(hit=>hit.m)).size,10,'Repeated chunks remain capped to ten unique targets');
  for(const m of new Set(targets)){
    const contacts=hits.filter(hit=>hit.m===m);
    assert.ok(contacts.length>=3,'Each target can take damage from later independent chunks');
    assert.ok(Math.abs(100000-m.hp-expected*contacts.length)<1e-7,'Every max-rank chunk deals 450% through real HP loss');
  }
  for(const hit of hits)assert.ok(Math.abs(hit.before-hit.after-expected)<1e-8,'Every actual collision deals the complete per-chunk damage');
  for(const m of mobs.filter(m=>!targets.includes(m)))assert.equal(m.hp,100000,'No extra or offscreen victims');
  assert.equal(jobFX.length,0,'Rain and shattering effects fully expire');
  assert.equal(cues.filter(c=>c.name==='glacierFall').length,36,'Each meteor requests its falling cue once');
  assert.equal(cues.filter(c=>c.name==='glacierBreak').length,36,'Each collision requests its shatter cue');
`);
console.log('PASS glacier cast, keyboard quickslot, MP/cooldown, movement lock, timing, ten targets, elevations, damage, and effect cleanup');

// One delayed meteor isolates the sound onset from other overlapping falls.
game = boot();
game.run(`
  learnGlacier();populate();castJobSkill('glacierRain');advance(.5);
  const delayed=jobFX.filter(f=>f.phase==='glacierFall').at(-1);
  assert.ok(delayed.delay>1,'Select a genuinely delayed meteor');
  jobFX=[delayed];cues.length=0;
  const wait=delayed.delay-(delayed.max-delayed.life);
  advance(wait-.02);
  assert.equal(cues.filter(c=>c.name==='glacierFall').length,0,'No falling audio during its launch delay');
  advance(.03);
  assert.equal(cues.filter(c=>c.name==='glacierFall').length,1,'Falling audio starts at launch');
  advance(1);
  assert.equal(cues.filter(c=>c.name==='glacierFall').length,1,'Repeated frames never retrigger falling audio');
  assert.equal(cues.filter(c=>c.name==='glacierBreak').length,1);
  assert.equal(jobFX.length,0);
`);
console.log('PASS glacier delayed launch audio and one falling cue per meteor');

game = boot();
game.run(`
  learnGlacier();populate();castJobSkill('glacierRain');advance(.5);
  const targeted=jobFX.filter(f=>f.phase==='glacierFall'&&f.target);
  const alreadyDead=targeted[0].target,fragile=targeted[1].target;
  alreadyDead.alive=false;alreadyDead.hp=0;alreadyDead.t=7;
  fragile.hp=1;
  advance(3);
  assert.equal(hits.some(hit=>hit.m===alreadyDead),false,'A dead target cannot be hit again');
  assert.equal(hits.filter(hit=>hit.m===fragile).length,1,'Lethal damage is delivered once');
  assert.equal(fragile.alive,false);
  assert.equal(new Set(hits.map(hit=>hit.m)).size,9,'A target dying before impact does not create an extra victim');
  assert.ok(hits.length>9,'Surviving targets still receive damage from later ice chunks');
  assert.equal(jobFX.length,0,'Dead targets do not keep rain alive');

  action=null;cool=0;jobCooldowns={};p.mp=maxMP();populate();
  castJobSkill('glacierRain');advance(.5);
  assert.ok(jobFX.length>0);
  loadMap(2);hits.length=0;cues.length=0;immune=999;
  assert.equal(action,null);assert.equal(jobFX.length,0);
  advance(3);
  assert.equal(hits.length,0,'A previous-map shower cannot damage the new map');
  assert.equal(cues.filter(c=>c.name==='glacierFall'||c.name==='glacierBreak').length,0,'No orphaned rain sounds after map reset');
`);
console.log('PASS glacier target death, lethal hit, and map-reset cleanup');

// A single physical chunk is not a shared once-per-cast damage gate.
game = boot();
game.run(`
  learnGlacier();const target=testMonster(p.x+250);mobs=[target];
  castJobSkill('glacierRain');advance(.51);
  const chunk=jobFX.find(f=>f.phase==='glacierFall');
  assert.ok(chunk);jobFX=[chunk];advance(3);
  assert.equal(hits.length,1,'One ice chunk cannot damage the same monster repeatedly across frames');
  assert.ok(activeElementalElements(target).includes('ice'),'A real ice collision applies the ice elemental status');

  action=null;cool=0;jobCooldowns={};p.mp=maxMP();hits.length=0;
  castJobSkill('glacierRain');advance(3.1);
  assert.equal(hits.length,36,'All 36 independently falling chunks can damage the same surviving monster');
  assert.ok(hits.every(h=>h.m===target));
  assert.equal(jobFX.length,0);
`);
console.log('PASS glacier each chunk hits once, later chunks hit again, and collisions apply ice status');

game = boot();
game.run(`
  learnGlacier();const target=testMonster(p.x+250);mobs=[target];
  castJobSkill('glacierRain');advance(.51);update(2.6);
  assert.equal(hits.length,36,'Swept ice collisions survive a frame crossing the whole falling path');
  const previousHits=hits.length;advance(.5);
  assert.equal(hits.length,previousHits,'Expired chunks cannot replay their damage');
`);
console.log('PASS glacier swept collisions preserve all independent impacts during a large update');
