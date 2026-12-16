'use strict';

// Exercise the shipped combat and character-rendering paths against an assembled game.
// node automation/test-lightning-judgment.cjs /path/to/assembled/dist
// This checkout's overlay is authoritative. No browser or user save data is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const overlay = path.join(root, 'overlay', 'dist');
const explicitBase = process.argv[2] || process.env.LITTLELEAF_BASE_DIST;
const candidates = explicitBase ? [path.resolve(explicitBase)] : [path.join(root, 'game', 'dist'), path.join(root, 'dist')];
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
  const elements = new Map(), storage = new Map();
  const graphics = new Proxy({}, { get: (target, key) => key in target ? target[key] : () => {} });
  const element = () => ({
    style: {}, dataset: {}, hidden: false,
    classList: { add() {}, remove() {}, toggle() {} },
    getContext: () => graphics, append() {}, setAttribute() {}, focus() {}, querySelectorAll: () => [],
  });
  const context = vm.createContext({
    document: {
      getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
      createElement: element, querySelectorAll: () => [],
    },
    window: { addEventListener() {}, navigator: { maxTouchPoints: 0 } },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key),
    },
    performance: { now: () => 0 }, requestAnimationFrame() {},
    refreshMenus() {}, refreshCharacter() {}, updateQuickbar() {}, assert, console, Math,
  });
  for (const [file, source] of sources) vm.runInContext(source, context, { filename: file });
  const run = (source, filename = 'lightning-regression') => vm.runInContext(source, context, { filename });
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
      if(kind==='lightningJudgment'){
        hits.push({m,dir,at:time,amount,before,after:m.hp,hurt:m.hurt,knock:m.knock,stun:m.stun});
        // Preserve the real HP, hurt, death, and reward path; only keep selected fixtures stationary.
        if(m.testStationary){m.knock=0;m.recoil=0;}
      }
      return result;
    };
    function advance(seconds){while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
    function learnLightning(rank=18){for(let i=0;i<rank;i++)assert.equal(learnJobSkill('lightningJudgment'),true);}
    function testMonster(x,y=GROUND){return {...spawn(x),x,home:x,y,base:y,hp:1000000,maxHP:1000000,alive:true,stun:100,knock:0,testStationary:true};}
    function populate(){
      const visible=Array.from({length:12},(_,i)=>testMonster(cam+70+i*95,i%2?GROUND:260));
      const outside=[testMonster(cam-80),testMonster(cam+W+80),testMonster(p.x,-100),testMonster(p.x,H+200)];
      const dead={...testMonster(p.x+10),alive:false,t:100,death:0};
      mobs=[...visible,...outside,dead];return {visible,outside,dead};
    }
    function countCue(name){return cues.filter(c=>c.name===name).length;}
    function close(actual,expected,message,tolerance=1e-7){assert.ok(Math.abs(actual-expected)<=tolerance,message+' ('+actual+' vs '+expected+')');}
    function lightningEffects(){return jobFX.filter(f=>typeof f.phase==='string'&&f.phase.startsWith('lightning'));}
  `, 'lightning-fixture');
  return { run };
}

function check(label, source) { boot().run(source, label); console.log('PASS ' + label); }

check('lightning learning, quickslot, direct key, MP, cooldown, movement lock, eight targets, and impact timing', `
  const fixture=populate(),initialMP=p.mp;
  assert.equal(castJobSkill('lightningJudgment'),false,'An unlearned skill cannot cast');
  assert.equal(p.mp,initialMP);learnLightning();
  assert.equal(activeJobSkills().filter(id=>elementalCasts.includes(id)).join(','),
    'elementBurst,emberBloom,glacierRain,earthBarrage,lightningJudgment,elementalVortex','Lightning keeps its position before the ultimate');
  const slot=quickConfig.slots.indexOf('lightningJudgment');
  assert.ok(slot>=0&&slot<quickConfig.rows*6,'Learning exposes a visible quickslot');
  p.directKeys=false;
  assert.equal(controlOnKey(bindings[quickKeys[slot]]),keyboardControl('lightningJudgment'));
  const key='Digit5';assert.equal(placeOnKeyboard(keyboardControl('lightningJudgment'),key),true);
  p.mp=119;assert.equal(castJobSkill('lightningJudgment'),false);assert.equal(action,null);assert.equal(p.mp,119);
  assert.ok(!jobCooldowns.lightningJudgment);
  assert.equal(learnJobSkill('seasonCrown'),true,'Learn the passive before checking its retained charges');
  p.mp=maxMP();p.crownMask=5;
  const selected=selectLightningTargets(),expected=basicPower()*6.5,beforeMP=p.mp,startX=p.x;
  assert.equal(selected.length,8);assert.equal(new Set(selected).size,8);
  assert.ok(selected.every(m=>fixture.visible.includes(m)));
  const nearest=fixture.visible.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,8);
  assert.deepEqual(selected,nearest,'Visible targets are chosen nearest first');
  handleKeyDown({code:key,repeat:false,preventDefault(){},stopPropagation(){}});keys.clear();
  assert.equal(action?.kind,'lightningJudgment','Assigned direct key reaches the real cast path');
  assert.equal(p.mp,beforeMP-120);assert.equal(jobCooldowns.lightningJudgment,14);
  close(action.duration,2.08,'The complete casting motion lasts 2.08 seconds');
  close(action.impactAt,1.29,'Damage begins at the full lightning contact');
  assert.equal(skillLocksMovement(),true);
  assert.equal(castJobSkill('lightningJudgment'),false);assert.equal(p.mp,beforeMP-120);
  keys.add(bindings.right);jump();advance(.37);
  assert.equal(p.x,startX);assert.equal(p.y,GROUND);assert.equal(hits.length,0);
  assert.equal(countCue('lightningCharge'),0,'No charge cue before the overhead-circle onset');
  advance(.02);assert.equal(countCue('lightningCharge'),1);
  advance(.89);assert.equal(hits.length,0,'The leader bolt causes no premature damage');
  assert.equal(countCue('lightningStrike'),0);assert.equal(countCue('hit'),0);
  advance(.02);
  assert.equal(hits.length,8);assert.equal(new Set(hits.map(h=>h.m)).size,8);
  assert.ok(hits.every(h=>selected.includes(h.m)));
  assert.ok(hits.every(h=>h.at>=1.29-1e-7&&h.at<=1.30+1e-7));
  assert.equal(countCue('lightningStrike'),1,'One strike cue serves all simultaneous targets');
  assert.equal(countCue('hit'),1,'Existing hit sound is preserved without an eightfold stack');
  for(const hit of hits){
    close(hit.before-hit.after,expected,'Master rank deals 650% once per target');
    assert.ok(hit.hurt>0,'Normal monster hurt flash is retained');
    assert.ok(Math.abs(hit.knock)>0,'Normal hit knockback is retained');
  }
  for(const m of selected){assert.equal(m.elementalShock?.element,'volt');assert.ok(m.elementalShock.remaining>3.97&&m.elementalShock.remaining<=4);}
  for(const m of mobs.filter(m=>!selected.includes(m)))assert.equal(m.hp,1000000,'Unselected and outside monsters are unharmed');
  assert.equal(p.crownMask,5,'The new skill does not consume or increment the original four-element passive');
  advance(.77);assert.equal(action?.kind,'lightningJudgment');assert.equal(p.x,startX);
  advance(.03);assert.equal(action,null);assert.equal(skillLocksMovement(),false);assert.ok(p.x>startX);keys.clear();
  const cooldownMP=p.mp;assert.equal(castJobSkill('lightningJudgment'),false);assert.equal(p.mp,cooldownMP);
  advance(3.3);
  assert.equal(hits.length,8,'Lingering visuals never deal extra hits');
  assert.ok(selected.every(m=>!m.elementalShock),'All four-second shock states expire');
  assert.equal(lightningEffects().length,0,'All strike and circle effects expire');
  const shockCues=cues.filter(c=>c.name==='lightningShock');
  assert.ok(shockCues.length>0,'Live shock states request their residual electrical sound');
  assert.equal(new Set(shockCues.map(c=>c.at.toFixed(7))).size,shockCues.length,'Eight targets do not stack the residual cue');
`);

check('lightning no-target, dead-only, and outside-only attempts spend no resources', `
  learnLightning();
  const fixtures=[[],[{...testMonster(p.x+40),alive:false,t:100,death:0}],
    [testMonster(cam-80),testMonster(cam+W+80),testMonster(p.x,-100),testMonster(p.x,H+200)]];
  for(const fixture of fixtures){
    mobs=fixture;const before=p.mp;
    assert.equal(selectLightningTargets().length,0);
    assert.equal(castJobSkill('lightningJudgment'),false);
    assert.equal(action,null);assert.equal(p.mp,before);assert.ok(!jobCooldowns.lightningJudgment);
  }
  assert.equal(cues.length,0,'Rejected casts produce no spell audio');
`);

check('lightning selected targets are fixed and invalid targets are not replaced', `
  learnLightning();const fixture=populate(),selected=selectLightningTargets();
  castJobSkill('lightningJudgment');advance(.7);
  const dead=selected[0],escaped=selected[1],lethalBefore=dead.hp;
  realDamageMob(dead,'basic',1,lethalBefore+1,0,false);
  escaped.x=cam+W+200;escaped.home=escaped.x;
  const reserve=fixture.visible.filter(m=>!selected.includes(m));
  advance(1.7);
  assert.equal(hits.length,6,'Only the six surviving on-screen marked targets are hit');
  assert.ok(hits.every(h=>selected.includes(h.m)&&h.m!==dead&&h.m!==escaped));
  assert.equal(escaped.hp,1000000);assert.ok(!escaped.elementalShock);
  assert.ok(!dead.elementalShock);
  for(const m of reserve){assert.equal(m.hp,1000000);assert.ok(!m.elementalShock,'Unmarked reserve targets are not substituted');}
`);

check('lightning empty impact produces no contact or shock cue', `
  learnLightning();const target=testMonster(p.x+200);mobs=[target];
  castJobSkill('lightningJudgment');advance(.7);target.x=cam+W+200;target.home=target.x;
  advance(1.6);
  assert.equal(hits.length,0);assert.equal(target.hp,1000000);
  assert.equal(countCue('hit'),0,'No physical contact sound without a valid hit');
  assert.equal(countCue('lightningShock'),0,'No shock state or shock sound without a hit');
`);

check('lightning rank one and season-crown attack bonus preserve real HP damage without consuming the crown', `
  learnLightning(1);const unbuffed=basicPower();
  for(let i=0;i<18;i++)assert.equal(learnJobSkill('seasonCrown'),true);
  close(basicPower(),unbuffed,'Mastered crown has no attack bonus without charges');
  for(const el of ['fire','ice','earth','volt'])chargeSeasonCrown(el);const target=testMonster(p.x+200);mobs=[target];
  castJobSkill('lightningJudgment');advance(2.2);
  assert.equal(hits.length,1);close(1000000-target.hp,unbuffed*1.20*4,'Rank one deals 400%, including the full 20% charge bonus');
  assert.equal(p.crownMask,15,'A fully charged crown remains ready for the prism beam');
`);

check('lightning shock refreshes one state and adds neither damage ticks nor stun', `
  learnLightning();const target=testMonster(p.x+200);target.stun=0;mobs=[target];
  castJobSkill('lightningJudgment');advance(2.1);
  assert.equal(hits.length,1);assert.equal(target.stun,0,'Shock does not silently add stun');
  assert.ok(target.elementalShock?.remaining>3&&target.elementalShock.remaining<3.3);
  // Re-enable the cast only to exercise refreshing a still-live status via the actual hit path.
  jobCooldowns.lightningJudgment=0;p.mp=maxMP();
  castJobSkill('lightningJudgment');advance(1.3);
  assert.equal(hits.length,2);assert.equal(target.elementalShock.element,'volt');
  assert.equal(Array.isArray(target.elementalShock),false);
  assert.ok(target.elementalShock.remaining>3.97&&target.elementalShock.remaining<=4,'Reapplication refreshes to four seconds, not an additive duration');
  const hp=target.hp;advance(4.1);
  assert.equal(target.hp,hp,'Shock adds no unadvertised damage-over-time');
  assert.equal(target.stun,0);assert.ok(!target.elementalShock);
  assert.equal(hits.length,2);
`);

check('lightning shock expires on the real king-slime update path', `
  learnLightning();loadMap(KING_COURT);
  const boss=kingFight.king;boss.hp=boss.maxHP=1000000;kingFight.timer=100;
  p.x=boss.x-250;p.y=GROUND;p.vy=0;p.mp=maxMP();cam=cameraForPlayer();immune=999;
  action=null;cool=0;jobCooldowns={};cues.length=0;hits.length=0;
  assert.ok(selectLightningTargets().includes(boss));
  castJobSkill('lightningJudgment');advance(1.3);
  assert.equal(hits.length,1);assert.equal(hits[0].m,boss);assert.equal(boss.elementalShock?.element,'volt');
  advance(1);assert.ok(boss.elementalShock.remaining>2.9&&boss.elementalShock.remaining<3.1);
  advance(3.1);assert.ok(!boss.elementalShock,'The boss early-continue cannot leave the status permanent');
  assert.equal(hits.length,1);
`);

check('lightning shock clears immediately on death and does not return on respawn', `
  learnLightning();const target=testMonster(p.x+200);mobs=[target];
  castJobSkill('lightningJudgment');advance(1.3);assert.ok(target.elementalShock);
  realDamageMob(target,'basic',1,target.hp+1,0,false);
  assert.equal(target.alive,false);assert.ok(!target.elementalShock,'Death clears the state in the damage path');
  advance(7.1);assert.equal(target.alive,true);assert.ok(!target.elementalShock,'Respawn begins without stale shock');
`);

check('lightning large updates preserve one release and one hit per target', `
  learnLightning();mobs=Array.from({length:8},(_,i)=>testMonster(p.x-280+i*80));
  const expected=basicPower()*6.5;
  castJobSkill('lightningJudgment');update(1.31);update(1.0);
  assert.equal(hits.length,8);assert.equal(new Set(hits.map(h=>h.m)).size,8);
  assert.equal(countCue('lightningCharge'),1);assert.equal(countCue('lightningStrike'),1);assert.equal(countCue('hit'),1);
  for(const hit of hits)close(hit.before-hit.after,expected,'A large timestep cannot multiply or omit damage');
  advance(4.1);assert.equal(hits.length,8);assert.ok(mobs.every(m=>!m.elementalShock));
`);

check('lightning learned rank, quickslots, and assigned key survive save restoration while combat state is discarded', `
  learnLightning();const key='Digit5';placeOnKeyboard(keyboardControl('lightningJudgment'),key);
  const target=testMonster(p.x+200);mobs=[target];castJobSkill('lightningJudgment');advance(1.3);save();
  assert.ok(target.elementalShock);
  const saved=readCharacterSlot(activeCharacterSlot,true);
  assert.equal(saved.p.jobSkills.lightningJudgment,18);
  assert.ok(saved.p.desktopQuickbar.slots.includes('lightningJudgment'));
  assert.equal(Object.hasOwn(saved,'action'),false);assert.equal(Object.hasOwn(saved,'jobFX'),false);assert.equal(Object.hasOwn(saved,'mobs'),false);
  restoreCharacterSlot(activeCharacterSlot,true);initJobState();restoreCharacterQuickbar();loadMap(3);
  assert.equal(p.jobSkills.lightningJudgment,18);assert.ok(quickConfig.slots.includes('lightningJudgment'));
  assert.equal(controlOnKey(key),keyboardControl('lightningJudgment'));
  assert.equal(action,null);assert.equal(lightningEffects().length,0);assert.ok(!target.elementalShock);
  assert.ok(mobs.every(m=>!m.elementalShock));hits.length=0;cues.length=0;immune=999;advance(4.5);
  assert.equal(hits.length,0);assert.equal(cues.filter(c=>c.name.startsWith('lightning')).length,0);
`);

check('lightning map travel cancels a pending cast before it can strike another map', `
  learnLightning();mobs=[testMonster(p.x+200)];castJobSkill('lightningJudgment');advance(.8);
  loadMap(3);assert.equal(action,null);assert.equal(lightningEffects().length,0);
  cues.length=0;hits.length=0;immune=999;advance(3);
  assert.equal(hits.length,0);assert.equal(cues.filter(c=>c.name.startsWith('lightning')).length,0);
`);

check('lightning character reset clears live shocks and all pending effects', `
  learnLightning();const target=testMonster(p.x+200);mobs=[target];
  castJobSkill('lightningJudgment');advance(1.3);assert.ok(target.elementalShock);
  resetCharacter();assert.equal(action,null);assert.equal(lightningEffects().length,0);assert.ok(!target.elementalShock);
  hits.length=0;cues.length=0;started=true;immune=999;mobs=[];advance(4.5);
  assert.equal(hits.length,0);assert.equal(cues.filter(c=>c.name.startsWith('lightning')).length,0);
`);

check('lightning uses every native character frame for both genders and both facings with a stable foot anchor', `
  const captures=[],requested=[],scales=[];
  const g={save(){},restore(){},translate(){},scale(x,y){scales.push([x,y]);},drawImage(...args){captures.push(args);}};
  const sheets={male:{complete:true,naturalWidth:2560,naturalHeight:320},female:{complete:true,naturalWidth:2560,naturalHeight:320}};
  mageAppearanceImage=function(view){requested.push({view,gender:custom.gender});return sheets[custom.gender];};
  const times=[.09,.26,.42,.63,.92,1.28,1.58,1.92];
  for(const gender of ['male','female'])for(const dir of [-1,1]){
    custom.gender=gender;p.dir=dir;
    for(let frame=0;frame<8;frame++){
      const pose={kind:'lightningJudgment',elapsed:times[frame],duration:2.08,impactAt:1.29,dir};
      assert.equal(drawMageMotion(g,100,300,.85,0,pose),true);
      const call=captures.at(-1);assert.equal(call[0],sheets[gender]);
      assert.equal(call[1],frame*320,'Each of eight source cells is reached');assert.equal(call[2],0);
      assert.equal(call[3],320);assert.equal(call[4],320);
      close(call[5]/call[7],-136/320,'All horizontal feet anchors stay fixed');
      close(call[6]/call[8],-312/320,'All vertical feet anchors stay fixed');
      assert.equal(scales.at(-1)[0],dir,'Mirroring follows the cast direction');
      assert.equal(requested.at(-1).view,'lightningJudgment','The new casting sheet is selected');
    }
  }
  assert.equal(captures.length,32);
`);

check('lightning draws eight overhead circles, anchored rectangular bolts, and body-centered shock loops', `
  learnLightning();mobs=Array.from({length:8},(_,i)=>testMonster(cam+160+i*130,i%2?GROUND:260));
  const selected=selectLightningTargets();assert.equal(selected.length,8);
  const calls=[],transforms=[],rotations=[];
  const art={
    'lightning-circle':{name:'circle',complete:true,naturalWidth:1254,naturalHeight:1254},
    'fx-lightning-strike':{name:'strike',complete:true,naturalWidth:3392,naturalHeight:552},
    'fx-lightning-shock':{name:'shock',complete:true,naturalWidth:3552,naturalHeight:444},
  };
  portraitLayer=name=>art[name];
  ctx.globalAlpha=1;ctx.translate=(x,y)=>transforms.push([x,y]);ctx.rotate=angle=>rotations.push(angle);
  ctx.drawImage=(...args)=>calls.push({args,translation:transforms.at(-1)});
  castJobSkill('lightningJudgment');advance(.70);
  for(const f of lightningEffects())drawLightningJudgmentFx(f,1-f.life/f.max);
  assert.equal(calls.length,8,'Eight targets get eight separate overhead circles');
  assert.ok(calls.every(call=>call.args[0]===art['lightning-circle']));
  assert.equal(rotations.length,8,'Each circle rotates independently');
  for(let i=0;i<8;i++){
    close(calls[i].translation[0],selected[i].x,'Circle is horizontally centered on its target');
    assert.ok(calls[i].translation[1]<selected[i].y-monsterHitHeight(selected[i]),'Circle is above the target head');
  }
  advance(.74);calls.length=0;transforms.length=0;rotations.length=0;
  const effects=lightningEffects();for(const f of effects)drawLightningJudgmentFx(f,1-f.life/f.max);
  const circles=calls.filter(call=>call.args[0]===art['lightning-circle']);
  const bolts=calls.filter(call=>call.args[0]===art['fx-lightning-strike']);
  assert.equal(circles.length,8);assert.equal(bolts.length,8);
  for(let i=0;i<8;i++){
    const a=bolts[i].args,v=effects[i].victim,s=a[7]/424;
    assert.equal(a[3],424);assert.equal(a[4],552,'The bolt uses its actual non-square source cell');
    close(a[8]/552,s,'Bolt source pixels are scaled uniformly');
    close(a[5]+212*s,circles[i].translation[0],'Bolt emission shares the magic-circle center X');
    close(a[6]+105*s,circles[i].translation[1],'Bolt emission shares the magic-circle center Y');
    close(a[6]+475*s,v.y,'Bolt impact is anchored to the target ground');
    assert.ok(a[1]>=0&&a[1]+424<=3392,'The selected source frame remains within the eight-frame strip');
  }
  calls.length=0;drawElementalShocks();
  assert.equal(calls.length,8,'Every struck monster receives a separate shock-loop sprite');
  for(let i=0;i<8;i++){
    const a=calls[i].args,m=mobs[i];assert.equal(a[0],art['fx-lightning-shock']);
    assert.equal(a[3],444);assert.equal(a[4],444);
    close(a[5]+a[7]/2,m.x,'Shock remains centered horizontally on the moving target');
    close(a[6]+a[8]/2,elementAimY(m),'Shock remains centered on the target body');
  }
`);
