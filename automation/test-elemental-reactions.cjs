'use strict';

// Exercise the shipped combat and character-rendering paths against an assembled game.
// node automation/test-elemental-reactions.cjs /path/to/assembled/dist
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
  const run = (source, filename = 'elemental-reaction-regression') => vm.runInContext(source, context, { filename });
  run(`
    started=true;menuOpen=null;characterCreated=true;
    p.job='mage';p.secondJob='elementalMaster';p.level=60;
    p.equipment={weapon:'distanceStaff',armor:true};p.jobSkills={};
    initJobState();loadMap(2);restoreCharacterQuickbar();
    p.x=1000;p.y=GROUND;p.vx=0;p.vy=0;p.dir=1;p.mp=maxMP();p.hp=maxHP();
    cam=cameraForPlayer();immune=999;action=null;cool=0;jobCooldowns={};mobs=[];p.crownMask=0;p.crownOrder=[];p.crownBoostRemaining=0;p.burstIndex=0;
    const cues=[];leafSound.play=name=>cues.push({name,at:time});
    const hits=[];const realDamageMob=damageMob;
    damageMob=function(m,kind,dir,amount,...rest){
      const before=m.hp;
      const result=realDamageMob(m,kind,dir,amount,...rest);
      if(m.alive||before>0){
        hits.push({m,kind,dir,at:time,amount,before,after:m.hp,hurt:m.hurt,knock:m.knock,stun:m.stun});
        // Preserve the real HP, hurt, death, and reward path; only keep selected fixtures stationary.
        if(m.testStationary){m.knock=0;m.recoil=0;}
      }
      return result;
    };
    const effects=[],realQueueElementFx=queueElementFx;
    queueElementFx=function(data,duration){effects.push({...data,at:time});return realQueueElementFx(data,duration);};
    function advance(seconds){while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
    function learn(id,rank=JOB_SKILLS[id].max){for(let i=p.jobSkills[id]||0;i<rank;i++)assert.equal(learnJobSkill(id),true,'Learn '+id);}
    function testMonster(x,y=GROUND){return {...spawn(x),x,home:x,y,base:y,hp:1000000,maxHP:1000000,alive:true,stun:100,knock:0,testStationary:true};}
    function close(actual,expected,message,tolerance=1e-7){assert.ok(Math.abs(actual-expected)<=tolerance,message+' ('+actual+' vs '+expected+')');}
    function actualHits(kind){return hits.filter(h=>h.kind===kind);}
    function statuses(m){return [...activeElementalElements(m)].sort();}
    function resetCast(){action=null;cool=0;jobCooldowns={};p.mp=maxMP();}
  `, 'elemental-reaction-fixture');
  return { run };
}

function check(label, source) { boot().run(source, label); console.log('PASS ' + label); }

check('element burst rejects unmarked, expired, dead and out-of-range monsters without spending resources', `
  learn('elementBurst');
  const clean=testMonster(p.x+140);mobs=[clean];
  const before=p.mp;
  assert.equal(castJobSkill('elementBurst'),false);
  assert.equal(action,null);assert.equal(p.mp,before);assert.ok(!jobCooldowns.elementBurst);
  assert.equal(effects.length,0);assert.equal(hits.length,0);
  applyElementalStatus(clean,'ice');advance(4.1);
  assert.equal(castJobSkill('elementBurst'),false,'Expired elements cannot be detonated');
  const outside=testMonster(cam+W+100),behind=testMonster(p.x-100),dead={...testMonster(p.x+200),alive:false};
  for(const m of [outside,behind,dead])applyElementalStatus(m,'earth');mobs=[clean,outside,behind,dead];
  const later=p.mp;
  assert.equal(castJobSkill('elementBurst'),false);
  assert.equal(p.mp,later);assert.equal(action,null);assert.ok(!jobCooldowns.elementBurst);
  assert.equal(p.crownMask,0,'Rejected bursts cannot charge the crown');
`);

check('element burst detonates every status on each monster and never invents another monster’s element', `
  learn('elementBurst');learn('seasonCrown');
  const dual=testMonster(p.x+150),fire=testMonster(p.x+250),volt=testMonster(p.x+350),clean=testMonster(p.x+450);
  mobs=[dual,fire,volt,clean];
  applyElementalStatus(dual,'fire');applyElementalStatus(dual,'ice');
  applyElementalStatus(fire,'fire');applyElementalStatus(volt,'volt');
  const power=basicPower()*2.5,beforeMP=p.mp;
  assert.equal(castJobSkill('elementBurst'),true);
  assert.equal(p.mp,beforeMP-JOB_SKILLS.elementBurst.mp);assert.equal(jobCooldowns.elementBurst,JOB_SKILLS.elementBurst.cd);
  advance(.44);assert.equal(actualHits('elementBurst').length,0,'Statuses wait for the explosion contact frame');
  advance(.03);
  const detonations=effects.filter(f=>f.phase==='burst');
  const at=m=>detonations.filter(f=>f.target===m).map(f=>f.element).sort();
  assert.deepEqual(at(dual),['fire','ice'],'Fire plus ice on one monster produces both explosions');
  assert.deepEqual(at(fire),['fire'],'A fire-only monster cannot explode with ice or lightning');
  assert.deepEqual(at(volt),['volt'],'A lightning-only monster keeps its own explosion element');
  assert.deepEqual(at(clean),[],'An unmarked monster does not create an explosion');
  const contacts=actualHits('elementBurst');
  assert.equal(contacts.filter(h=>h.m===dual).length,2);
  assert.equal(contacts.filter(h=>h.m===fire).length,1);
  assert.equal(contacts.filter(h=>h.m===volt).length,1);
  assert.equal(contacts.filter(h=>h.m===clean).length,0);
  assert.ok(contacts.every(h=>Math.abs(h.before-h.after-power)<1e-7),'Each owned elemental explosion deals the real configured damage');
  assert.deepEqual([...seasonCrownElements()].sort(),['fire','ice','volt']);
  assert.equal(seasonCrownElements().length,3,'Repeated fire explosions add one fire charge, not duplicate charges');
  assert.equal(p.burstIndex,0,'Explosion elements are not advanced through a random or fixed rotation');
  assert.deepEqual(statuses(dual),['fire','ice']);assert.deepEqual(statuses(fire),['fire']);assert.deepEqual(statuses(volt),['volt']);
`);

check('element burst reads live statuses at contact and does not spread elements to unmarked neighbours', `
  learn('elementBurst');learn('seasonCrown');
  const target=testMonster(p.x+200),clean=testMonster(p.x+240);mobs=[target,clean];
  applyElementalStatus(target,'earth');assert.equal(castJobSkill('elementBurst'),true);advance(.2);
  clearElementalStatuses(target);applyElementalStatus(target,'ice');advance(.7);
  const detonations=effects.filter(f=>f.phase==='burst');
  assert.deepEqual(detonations.map(f=>f.element),['ice'],'The status present on the actual contact frame is detonated');
  assert.equal(actualHits('elementBurst').filter(h=>h.m===clean).length,0);
  assert.deepEqual(statuses(clean),[],'Other targets cannot inherit the primary monster’s element');
  assert.deepEqual([...seasonCrownElements()],['ice'],'Only a real explosion charges an element');

  resetCast();effects.length=0;hits.length=0;
  assert.equal(castJobSkill('elementBurst'),true);clearElementalStatuses(target);advance(1);
  assert.equal(effects.filter(f=>f.phase==='burst').length,0,'A removed status cannot explode later');
  assert.equal(actualHits('elementBurst').length,0);
`);

check('fire, ice, earth and lightning skill contacts apply independent coexisting elemental statuses', `
  for(const id of ['emberBloom','glacierRain','earthBarrage','lightningJudgment'])learn(id);
  const target=testMonster(p.x+260);mobs=[target];
  for(const [id,element,wait] of [['emberBloom','fire',1.2],['glacierRain','ice',1.05],['earthBarrage','earth',1.0],['lightningJudgment','volt',1.31]]){
    resetCast();jobFX=[];clearElementalStatuses(target);target.burn=null;target.hp=target.maxHP;hits.length=0;
    assert.equal(castJobSkill(id),true);advance(wait);
    assert.ok(actualHits(id).some(h=>h.before>h.after),id+' deals real collision damage');
    assert.ok(activeElementalElements(target).includes(element),id+' applies its elemental state through its real hit path');
  }
  clearElementalStatuses(target);
  for(const element of ['fire','ice','earth','volt'])applyElementalStatus(target,element);
  assert.deepEqual(statuses(target),['earth','fire','ice','volt']);
  assert.equal(target.elementalShock?.element,'volt','The existing shock renderer and sound state stay connected');
  resetCast();jobFX=[];advance(1);
  applyElementalStatus(target,'ice');
  advance(2.1);assert.ok(!activeElementalElements(target).includes('fire'),'Fire expires independently');
  assert.ok(activeElementalElements(target).includes('ice'),'Refreshing ice keeps that status active');
  advance(1.1);assert.deepEqual(statuses(target),['ice'],'Other elements expire without deleting refreshed ice');
  advance(1);assert.deepEqual(statuses(target),[]);
`);

check('partial crown consumes the leftmost charge once per basic and keeps that element through refraction', `
  learn('seasonCrown');
  for(const element of ['fire','ice','earth'])chargeSeasonCrown(element);
  chargeSeasonCrown('fire');
  assert.deepEqual([...seasonCrownElements()],['fire','ice','earth']);
  const primary=testMonster(p.x+150),secondary=testMonster(p.x+310);mobs=[primary,secondary];
  hit();assert.equal(action?.prism,true);advance(.11);
  assert.deepEqual([...seasonCrownElements()],['fire','ice','earth'],'Windup does not spend a charge before launch');
  advance(.02);
  assert.deepEqual([...seasonCrownElements()],['ice','earth'],'The first basic spends only the leftmost fire charge');
  advance(.8);
  assert.ok(actualHits('basic').filter(h=>h.m===primary).length>0);
  assert.ok(actualHits('seasonCrown').some(h=>h.m===secondary),'A partial crown splits the basic attack');
  assert.deepEqual(statuses(secondary),['fire'],'Later refraction keeps fire after the displayed fire charge is consumed');
  assert.ok(effects.filter(f=>f.phase==='crownRay').every(f=>f.element==='fire'));
  assert.deepEqual([...seasonCrownElements()],['ice','earth'],'Three beam ticks do not spend three charges');

  for(const [element,remaining] of [['ice',['earth']],['earth',[]]]){
    resetCast();jobFX=[];hits.length=0;effects.length=0;
    clearElementalStatuses(primary);clearElementalStatuses(secondary);
    hit();advance(.9);
    assert.deepEqual(statuses(secondary),[element],'The next basic uses the next leftmost charge');
    assert.ok(effects.filter(f=>f.phase==='crownRay').every(f=>f.element===element));
    assert.deepEqual([...seasonCrownElements()],remaining);
  }
  resetCast();jobFX=[];hits.length=0;effects.length=0;clearElementalStatuses(primary);clearElementalStatuses(secondary);
  hit();advance(.9);
  assert.equal(actualHits('seasonCrown').length,0,'An empty crown adds no elemental refraction');
  assert.deepEqual(statuses(secondary),[]);
`);

check('a missed basic consumes one charge at launch and saves the shortened queue', `
  learn('seasonCrown');chargeSeasonCrown('ice');chargeSeasonCrown('fire');mobs=[];
  hit();advance(.13);
  assert.deepEqual([...seasonCrownElements()],['fire'],'A missed basic still spends the launched ice charge');
  advance(1);
  assert.deepEqual([...seasonCrownElements()],['fire']);
  assert.equal(actualHits('seasonCrown').length,0);
  const saved=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot)));
  assert.deepEqual(saved.p.crownOrder,['fire'],'A reload must not restore the spent charge');
`);

check('four real elemental explosions activate one ten-second crown window', `
  learn('elementBurst');learn('seasonCrown');
  const target=testMonster(p.x+200);mobs=[target];
  for(const element of ['fire','earth','ice','volt'])applyElementalStatus(target,element);
  assert.equal(castJobSkill('elementBurst'),true);advance(.46);
  assert.equal(effects.filter(f=>f.phase==='burst').length,4);
  assert.equal(p.crownMask,15);assert.equal(seasonCrownElements().length,4);
  assert.ok(seasonCrownBoostTime()>9.9&&seasonCrownBoostTime()<=10,'The fourth actual explosion starts a ten-second boost');
`);

for(const facing of [-1,1])check('full crown rotates forward and collides once per target facing '+facing, `
  learn('seasonCrown');p.dir=${facing};
  for(const element of ['fire','ice','earth','volt'])chargeSeasonCrown(element);
  const ahead=Array.from({length:6},(_,i)=>testMonster(p.x+p.dir*(200+i*80)));
  const behind=testMonster(p.x-p.dir*200),above=testMonster(p.x+p.dir*240,GROUND-260);
  mobs=[...ahead,behind,above];
  const expected=damage('basic');hit();
  assert.equal(action?.crownOrbit,true,'Four charges replace the beam with the moving circle');
  advance(.13);
  const rings=jobFX.filter(f=>f.phase==='crownOrbit');
  assert.equal(rings.length,1,'One rotating magic circle is emitted per basic attack');
  assert.equal(actualHits('basic').length+actualHits('seasonCrown').length,0,'The projectile cannot deal instant beam damage before reaching an enemy');
  const ring=rings[0];
  assert.equal(ring.dir,${facing});
  advance(1.2);
  const contactHits=hits.filter(h=>h.kind!=='burn');
  assert.equal(new Set(contactHits.map(h=>h.m)).size,4,'The crown projectile keeps the four-target cap');
  for(const m of ahead.slice(0,4)){
    const contacts=contactHits.filter(h=>h.m===m);
    assert.equal(contacts.length,1,'A circle crossing the monster hits once, not once per frame or symbol');
    close(contacts[0].before-contacts[0].after,expected,'The projectile preserves total basic damage');
    assert.deepEqual(statuses(m),['earth','fire','ice','volt'],'Each circle contact applies all four elements');
  }
  for(const m of [...ahead.slice(4),behind,above])assert.equal(m.hp,1000000,'The projectile cannot hit behind, outside its lane, or beyond its cap');
  advance(ring.life+.02);
  assert.ok(!jobFX.some(f=>f.phase==='crownOrbit'),'Travelling circles expire at their range');
  assert.equal(p.crownMask,15,'Basic attacks do not spend individual charges during the timed boost');
  assert.ok(seasonCrownBoostTime()>0&&seasonCrownBoostTime()<10,'The boost timer continues to elapse after firing');
`);

check('the crown lasts exactly ten gameplay seconds without refresh and already launched circles finish', `
  learn('elementBurst');learn('seasonCrown');
  for(const element of ['fire','ice','earth','volt'])chargeSeasonCrown(element);
  close(seasonCrownBoostTime(),10,'Four unique charges activate ten seconds');
  advance(4);close(seasonCrownBoostTime(),6,'The timer counts down during gameplay');
  const target=testMonster(p.x+200);mobs=[target];applyElementalStatus(target,'fire');
  assert.equal(castJobSkill('elementBurst'),true);advance(.46);
  assert.ok(effects.some(f=>f.phase==='burst'&&f.element==='fire'));
  close(seasonCrownBoostTime(),5.54,'Another real explosion during the boost does not refresh its duration');
  resetCast();mobs=[];jobFX=[];effects.length=0;
  advance(seasonCrownBoostTime()-.15);hit();advance(.13);
  const launched=jobFX.find(f=>f.phase==='crownOrbit');assert.ok(launched,'A circle can still launch just before expiry');
  assert.ok(seasonCrownBoostTime()>0&&seasonCrownBoostTime()<.03);
  advance(.04);
  assert.equal(seasonCrownBoostTime(),0);assert.equal(p.crownMask,0);
  assert.deepEqual([...seasonCrownElements()],[],'All four displayed charges clear when the boost ends');
  assert.ok(jobFX.includes(launched)&&launched.life>0,'An emitted projectile finishes its own flight after buff expiry');
  const emitted=effects.filter(f=>f.phase==='crownOrbit').length;
  resetCast();hit();advance(.13);
  assert.equal(action?.crownOrbit,false,'An attack after expiry uses the ordinary basic beam');
  assert.equal(effects.filter(f=>f.phase==='crownOrbit').length,emitted,'Expired boosts cannot emit a new circle');
  assert.equal(chargeSeasonCrown('earth'),true);
  assert.deepEqual([...seasonCrownElements()],['earth'],'A new charge cycle can begin after expiry');
`);

check('a boost expiring during windup cannot launch another circle', `
  learn('seasonCrown');for(const element of ['fire','ice','earth','volt'])chargeSeasonCrown(element);
  const target=testMonster(p.x+230);mobs=[target];
  advance(9.95);hit();assert.equal(action?.crownOrbit,true);
  advance(.13);
  assert.equal(seasonCrownBoostTime(),0);assert.equal(action?.crownOrbit,false);
  assert.equal(effects.filter(f=>f.phase==='crownOrbit').length,0,'The actual launch frame checks whether the timed boost is still live');
  assert.ok(actualHits('basic').some(h=>h.m===target),'The attack falls back to a normal basic hit');
  assert.deepEqual(statuses(target),[],'An expired boost does not give the ordinary attack four statuses');
`);

check('crown order and remaining boost time survive saves without restarting the ten seconds', `
  learn('seasonCrown');chargeSeasonCrown('ice');chargeSeasonCrown('fire');chargeSeasonCrown('earth');
  save();const partial=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot)));
  assert.deepEqual(partial.p.crownOrder,['ice','fire','earth']);
  p.crownOrder=[];p.crownMask=0;restoreCharacterSlot(activeCharacterSlot);initializeCharacterState();
  assert.deepEqual([...seasonCrownElements()],['ice','fire','earth'],'Reloaded charges retain their visible leftmost element');
  chargeSeasonCrown('volt');advance(3.25);save();
  const saved=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot)));
  close(saved.p.crownBoostRemaining,6.75,'The save records the remaining boost time');
  p.crownOrder=[];p.crownMask=0;p.crownBoostRemaining=0;
  restoreCharacterSlot(activeCharacterSlot);initializeCharacterState();
  close(seasonCrownBoostTime(),6.75,'Reloading does not grant a fresh ten seconds');
  advance(6.74);assert.ok(seasonCrownBoostTime()>0&&seasonCrownBoostTime()<.02);
  advance(.02);assert.equal(seasonCrownBoostTime(),0);assert.equal(p.crownMask,0);
  assert.deepEqual([...seasonCrownElements()],[]);
`);

check('legacy full crowns migrate once and expired saved full crowns cannot restart', `
  learn('seasonCrown');delete p.crownOrder;delete p.crownBoostRemaining;p.crownMask=15;
  initializeSeasonCrownState();
  assert.equal(new Set(seasonCrownElements()).size,4);assert.equal(seasonCrownElements().length,4);
  close(seasonCrownBoostTime(),10,'A v453 full crown gains one bounded migration window');
  advance(2);initializeSeasonCrownState();
  close(seasonCrownBoostTime(),8,'Repeated initialization does not restart the timer');
  p.crownBoostRemaining=0;initializeSeasonCrownState();
  assert.equal(p.crownMask,0);assert.deepEqual([...seasonCrownElements()],[]);
  assert.equal(seasonCrownBoostTime(),0,'An explicitly expired saved boost remains expired');
`);

check('elemental statuses and pending crown projectiles clear on death, map changes and character reset', `
  learn('seasonCrown');for(const element of ['fire','ice','earth','volt'])chargeSeasonCrown(element);
  const target=testMonster(p.x+300);mobs=[target];
  for(const element of ['fire','ice','earth','volt'])applyElementalStatus(target,element);
  realDamageMob(target,'basic',1,target.hp+1,0,false);
  assert.deepEqual(statuses(target),[]);assert.ok(!target.elementalStates);assert.ok(!target.elementalShock);
  target.t=.001;advance(.02);assert.equal(target.alive,true);assert.deepEqual(statuses(target),[],'Respawn never restores expired elemental marks');
  const living=testMonster(p.x+450);mobs=[living];applyElementalStatus(living,'earth');
  resetCast();hit();advance(.13);assert.ok(jobFX.some(f=>f.phase==='crownOrbit'));
  loadMap(2);hits.length=0;immune=999;
  assert.equal(jobFX.length,0);assert.deepEqual(statuses(living),[]);
  advance(2);assert.equal(hits.length,0,'A previous-map magic circle cannot hit new monsters');
  const resetTarget=testMonster(p.x+300);mobs=[resetTarget];
  for(const element of ['fire','ice','earth','volt'])applyElementalStatus(resetTarget,element);
  resetCast();hit();advance(.13);assert.ok(jobFX.some(f=>f.phase==='crownOrbit'));
  resetCharacter();assert.equal(action,null);assert.equal(jobFX.length,0);
  assert.deepEqual(statuses(resetTarget),[]);assert.deepEqual([...seasonCrownElements()],[]);
  assert.ok(!resetTarget.elementalShock);
`);

check('element burst uses 1.5x range and 255 vertical reach without spreading to unmarked enemies', `
 learn('elementBurst');p.x=cam+50;p.dir=1;
 const oldRange=equippedWeapon().range;
 close(elementBurstRange(),oldRange*1.5,'Expanded radius');
 const elevated=testMonster(p.x+130,p.y-225),tooHigh=testMonster(p.x+130,p.y-260),clean=testMonster(p.x+130);
 const extended=testMonster(p.x+Math.min(oldRange*1.2,W-150));
 const behind=testMonster(p.x-30);
 for(const m of [elevated,tooHigh,extended,behind])applyElementalStatus(m,'fire');
 mobs=[elevated,tooHigh,clean,extended,behind];
 assert.equal(elementBurstTargetPresent(elevated),true);
 assert.equal(elementBurstTargetPresent(tooHigh),false);
 assert.equal(elementBurstTargetPresent(clean),false);
 assert.equal(elementBurstTargetPresent(behind),false);
 assert.equal(elementBurstTargetPresent(extended),true);
 assert.ok(selectElementBurstTargets().includes(elevated));
`);

check('elemental promotion ranks, exact shared budget, staged unlocks and legacy migration', `
  p.level=30;p.jobSkills={};initJobState();
  assert.equal(p.jobSkills.elementBurst,1);assert.equal(p.jobSkills.emberBloom,1);
  assert.equal(advancementPoints(),1);assert.equal(learnJobSkill('elementBurst'),false);
  for(const id of elementalPaidSkills.slice(1))assert.equal(learnJobSkill(id),false);
  assert.equal(learnJobSkill('emberBloom'),true);assert.equal(advancementPoints(),0);
  assert.equal(learnJobSkill('emberBloom'),false);
  assert.deepEqual([...advancementSkills()],['elementBurst','emberBloom','seasonCrown','glacierRain','earthBarrage','lightningJudgment','elementalVortex']);
  for(const [id,level] of [['seasonCrown',33],['glacierRain',37],['earthBarrage',42],['lightningJudgment',47],['elementalVortex',50]]){
    p.level=level-1;assert.equal(learnJobSkill(id),false);
    p.level=level;const before=advancementPoints();assert.equal(learnJobSkill(id),true);
    assert.equal(advancementPoints(),before-(id==='elementalVortex'?0:1));
  }
  p.level=60;for(const id of elementalPaidSkills)learn(id);
  assert.equal(advancementPoints(),0);assert.equal(elementalSpent(),91);
  assert.deepEqual(elementalPaidSkills.map(id=>p.jobSkills[id]).join(','),'20,18,18,18,18');
  assert.equal(learnJobSkill('elementalVortex'),false);
  p.jobSkills={elementBurst:5,emberBloom:5,seasonCrown:5,glacierRain:5,earthBarrage:5,lightningJudgment:5,elementalVortex:6};
  initJobState();
  assert.equal(p.jobSkills.elementBurst,1);assert.equal(p.jobSkills.elementalVortex,1);assert.equal(p.jobSkills.emberBloom,5);
  assert.equal(advancementPoints(),67);
`);
check('crown gives actual per-element attack and full-set bonus, only master grants MP', `
  const baseline=basicPower(),baseMP=maxMP();
  learn('seasonCrown',1);assert.equal(maxMP(),baseMP);
  for(const [i,el] of ['fire','ice','earth','volt'].entries()){
    chargeSeasonCrown(el);
    close(basicPower(),baseline*(1+(i===3?5:i+1)/100),'Rank-one charge bonus');
  }
  tickSeasonCrown(10);close(basicPower(),baseline,'Expiry loses the entire charge bonus');
  learn('seasonCrown',17);assert.equal(maxMP(),baseMP);
  learn('seasonCrown',18);assert.equal(maxMP(),baseMP+500);
  close(basicPower(),baseline,'No permanent attack bonus without charges');
  for(const [i,el] of ['fire','ice','earth','volt'].entries()){
    chargeSeasonCrown(el);
    close(basicPower(),baseline*(1+(i+1)*.05),'Master charge bonus');
  }
  tickSeasonCrown(10);close(basicPower(),baseline,'Master expiry');
  chargeSeasonCrown('ice');chargeSeasonCrown('fire');mobs=[];
  hit();advance(.13);close(basicPower(),baseline*1.05,'Consumption immediately reduces live bonus');
  resetCast();resetSeasonCrown();chargeSeasonCrown('ice');
  const primary=testMonster(p.x+150),secondary=testMonster(p.x+250);mobs=[primary,secondary];
  hits.length=0;hit();advance(1.03);
  assert.ok(actualHits('seasonCrown').some(h=>h.m===secondary&&Math.abs(h.amount-baseline*2.5)<1e-7),'Master split uses 250% actual damage');
`);
