'use strict';

// The garden belongs to one active character and one map. Only the learned rank is saved.
let druidGardenPlants = [], druidFertilizers = [], druidGardenBeams = [];
let druidGardenSowElapsed = 0, druidGardenNextPlant = 1, druidGardenNextFertilizer = 1;
let gardenBoss = null, gardenBossElapsed = 0;
let druidGardenMap = null, druidGardenOwner = null, druidGardenSlot = null, druidGardenSown = 0;
const druidGardenImageCache = new Map();

function druidGardenRank() {
 return typeof isDruid === 'function' && isDruid() ?
  Math.max(0, Math.min(JOB_SKILLS.druidGarden.max, Math.floor(Number(p.jobSkills?.druidGarden) || 0))) : 0;
}

function druidGardenSettings(rank = druidGardenRank()) {
 rank = Math.max(0, Math.min(JOB_SKILLS.druidGarden.max, Math.floor(Number(rank) || 0)));
 return {rank, capacity: druidGardenCapacity(rank), sowInterval: 5, seedCount: druidGardenSeedCount(rank),
  fertilizerRange: 600, fertilizerVerticalRange: 300, fertilizerLife: 15, maxFertilizers: 36,
  attackRange: 720, attackVerticalRange: 270, attackInterval: 1,
  damageMultiplier: druidPercent('druidGarden', rank) / 100};
}

function druidGardenCombatMap(includeDefeatedKing = false) {
 if (!MAPS[p.map]) return false;
 // KING_COURT is safe only for the ordinary monster-spawn path; the boss is a battle.
 if (p.map === KING_COURT) return !!kingFight?.king && (includeDefeatedKing || kingFight.king.alive);
 // Story maps suppress the old automatic spawner, even in open combat.
 // Retain the garden through field respawns but never on an empty town,
 // a dummy, a cleaning task or a cleared guardian room.
 if (MAPS[p.map].storyId) return mobs.some(m => gardenEnemy(m) &&
  (m.alive || includeDefeatedKing || !gardenGuardian(m)));
 return !isSafeMap();
}

function gardenEnemy(m) {
 return !m.trialTarget && !m.dust && (m.finale || m.road || m.storyMob);
}

function gardenGuardian(m) {
 return m.finaleBoss || m.storyBoss || m.boss;
}

function resetDruidGarden() {
 druidGardenPlants.length = 0;
 druidFertilizers.length = 0;
 druidGardenBeams.length = 0;
 druidGardenSowElapsed = 0;
 gardenBoss = null; gardenBossElapsed = 0;
 druidGardenNextPlant = druidGardenNextFertilizer = 1;
 druidGardenSown = 0;
 druidGardenMap = p?.map ?? null;
 druidGardenOwner = p;
 druidGardenSlot = activeCharacterSlot;
}

function druidGardenContext() {
 if (druidGardenMap !== p.map || druidGardenOwner !== p || druidGardenSlot !== activeCharacterSlot) {
  resetDruidGarden();
 }
}

function druidGardenImage(id) {
 const definition = DRUID_GARDEN_ART.textures[id];
 if (!definition || typeof Image === 'undefined') return null;
 if (!druidGardenImageCache.has(id)) {
  const image = new Image();
  image.src = definition.src;
  druidGardenImageCache.set(id, image);
 }
 return druidGardenImageCache.get(id);
}

function druidGardenImages() {
 return Object.keys(DRUID_GARDEN_ART.textures).map(druidGardenImage).filter(Boolean);
}

function druidGardenSequence(name) { return DRUID_GARDEN_ART.sequences[name]; }

function druidGardenDuration(name, start = 0, end = Infinity) {
 const sequence = druidGardenSequence(name);
 return sequence.frames.slice(start, end).reduce((sum, frame) => sum + frame.durationMs, 0) / 1000;
}

function druidGardenFrame(name, seconds, start = 0, end = Infinity, loop = false) {
 const frames = druidGardenSequence(name).frames;
 end = Math.min(end, frames.length);
 const duration = druidGardenDuration(name, start, end);
 let elapsed = Math.max(0, seconds);
 if (loop && duration > 0) elapsed %= duration;
 for (let index = start; index < end; index++) {
  elapsed -= frames[index].durationMs / 1000;
  if (elapsed < -1e-8) return index;
 }
 return end - 1;
}

function druidGardenFlowerPoint(plant, frameIndex = null) {
 const name = plant.attack ? 'attack' : 'idle';
 const sequence = druidGardenSequence(name);
 if (frameIndex === null) frameIndex = plant.attack ? druidGardenFrame(name, plant.attack.age) :
  druidGardenFrame(name, plant.stateAge, 0, Infinity, true);
 const frame = sequence.frames[frameIndex];
 const anchor = frame.anchor || frame.footAnchor;
 const core = frame.flowerAnchor || {x: anchor.x + 60, y: anchor.y - sequence.referenceHeight * .73};
 const unit = 52 / (frame.referenceHeight || sequence.referenceHeight);
 return {x: plant.x + plant.dir * (core.x - anchor.x) * unit,
  y: plant.y + (core.y - anchor.y) * unit};
}

function druidGardenTarget(plant, settings) {
 const candidates = [];
 for (const monster of mobs) {
  if (!monster.alive || monster.hp <= 0 || Math.abs(monster.y - plant.y) > settings.attackVerticalRange) continue;
  // Measure reach after facing this enemy, rather than biasing the range toward the last target.
  const facing = monster.x < plant.x ? -1 : 1;
  const origin = druidGardenFlowerPoint({...plant, dir: facing});
  const distance = Math.hypot(monster.x - origin.x, monster.y - monsterHitHeight(monster) * .5 - origin.y);
  if (distance <= settings.attackRange) candidates.push({monster, distance});
 }
 candidates.sort((left, right) => left.distance - right.distance);
 return candidates[0]?.monster || null;
}

function druidGardenSpawnPoint() {
 const margin = Math.min(140, WORLD * .12), left = margin, right = WORLD - margin;
 const candidates = [];
 for (let index = 0; index < 10; index++) {
  const center = left + (right - left) * (index + .5) / 10;
  const jitter = (Math.random() - .5) * Math.min(90, (right - left) / 15);
  candidates.push({x: Math.max(left, Math.min(right, center + jitter)), y: GROUND, ledge: false});
 }
 for (const ledge of platforms) {
  if (!Number.isFinite(ledge.x) || !Number.isFinite(ledge.y) || !(ledge.w >= 64)) continue;
  const inset = Math.min(28, ledge.w / 4), lo = Math.max(left, ledge.x + inset);
  const hi = Math.min(right, ledge.x + ledge.w - inset);
  if (hi < lo) continue;
  candidates.push({x: lo + (hi - lo) * (.25 + Math.random() * .5), y: ledge.y, ledge: true});
 }
 const preferLedge = druidGardenSown % 2 === 1 && candidates.some(point => point.ledge);
 const preferred = candidates.filter(point => point.ledge === preferLedge);
 const distance = point => druidGardenPlants.length ? Math.min(...druidGardenPlants.map(plant =>
  Math.hypot(point.x - plant.x, (point.y - plant.y) * .8))) : Infinity;
 const choose = pool => {
  const valid = pool.filter(point => distance(point) >= 96);
  if (!valid.length) return null;
  if (!druidGardenPlants.length) return valid[Math.min(valid.length - 1, Math.floor(Math.random() * valid.length))];
  return valid.map(point => ({point, score: distance(point) + Math.random() * 32}))
   .sort((a, b) => b.score - a.score)[0].point;
 };
 return choose(preferred) || choose(candidates);
}

function sowDruidGardenSeed() {
 const point = druidGardenSpawnPoint();
 if (!point) return false;
 druidGardenPlants.push({id: druidGardenNextPlant++, map: p.map, x: point.x, y: point.y,
  state: 'landing', age: 0, stateAge: 0, dir: 1, fertilizerId: null,
  cooldown: 0, attack: null, shots: 0});
 druidGardenSown++;
 leafSound.play('gardenSow');
 return true;
}

function releaseDruidFertilizer(fertilizer) {
 const plant = druidGardenPlants.find(item => item.id === fertilizer.targetId);
 if (plant?.fertilizerId === fertilizer.id) plant.fertilizerId = null;
 fertilizer.targetId = null;
}

function offerDruidFertilizer(monster) {
 if (!monster || monster.alive || monster.hp > 0 || monster.gardenFertilizerDropped ||
  (MAPS[p.map]?.storyId && (!gardenEnemy(monster) || !mobs.includes(monster))) ||
  !started || !druidGardenRank() || p.hp <= 0 || !druidGardenCombatMap(true)) return false;
 druidGardenContext();
 monster.gardenFertilizerDropped = true;
 dropGardenFertilizer(monster, druidGardenSettings());
 return true;
}

function dropGardenFertilizer(monster, settings, offset = 0) {
 while (druidFertilizers.length >= settings.maxFertilizers) releaseDruidFertilizer(druidFertilizers.shift());
 const x = Math.max(24, Math.min(WORLD - 24, (Number(monster.x) || 24) + offset));
 const groundY = Number.isFinite(monster.base) ? monster.base : Number.isFinite(monster.y) ? monster.y : GROUND;
 const startY = Math.min(Number.isFinite(monster.y) ? monster.y - 24 : groundY - 24, groundY - 7);
 druidFertilizers.push({id: druidGardenNextFertilizer++, map: p.map, x, y: startY,
  groundY, startY, age: 0, stateAge: 0, state: 'dropping', targetId: null, dir: 1});
}

function advanceGardenBossDrops(dt, settings) {
 const boss = p.map === KING_COURT && kingFight?.king?.alive ? kingFight.king :
  (MAPS[p.map]?.storyId && mobs.find(m => m.alive && gardenEnemy(m) && gardenGuardian(m))) || null;
 if (boss !== gardenBoss) { gardenBoss = boss; gardenBossElapsed = 0; }
 if (!boss) return;
 gardenBossElapsed += dt;
 if (gardenBossElapsed < 5 - 1e-8) return;
 gardenBossElapsed = Math.max(0, gardenBossElapsed - 5);
 for (const offset of [-48, 0, 48]) dropGardenFertilizer(boss, settings, offset);
}

function druidGardenReserveFertilizer(fertilizer, settings) {
 const seed = druidGardenPlants.filter(plant => plant.state === 'waiting' && plant.fertilizerId === null &&
  Math.abs(plant.y - 7 - fertilizer.y) <= settings.fertilizerVerticalRange &&
  Math.hypot(plant.x - fertilizer.x, plant.y - 7 - fertilizer.y) <= settings.fertilizerRange)
  .sort((left, right) => Math.hypot(left.x - fertilizer.x, left.y - 7 - fertilizer.y) -
   Math.hypot(right.x - fertilizer.x, right.y - 7 - fertilizer.y))[0];
 if (!seed) return false;
 seed.fertilizerId = fertilizer.id;
 fertilizer.targetId = seed.id;
 fertilizer.state = 'pulling';
 fertilizer.stateAge = 0;
 fertilizer.dir = seed.x < fertilizer.x ? -1 : 1;
 return true;
}

function advanceDruidFertilizer(fertilizer, dt, settings) {
 fertilizer.age += dt;
 fertilizer.stateAge += dt;
 if (fertilizer.state === 'absorbed') return fertilizer.stateAge < druidGardenDuration('fertilizer', 7);
 if (fertilizer.age >= settings.fertilizerLife) { releaseDruidFertilizer(fertilizer); return false; }
 if (fertilizer.state === 'dropping') {
  const duration = druidGardenDuration('fertilizer', 0, 4), t = Math.min(1, fertilizer.stateAge / duration);
  fertilizer.y = fertilizer.startY + (fertilizer.groundY - 7 - fertilizer.startY) * t * t;
  if (t < 1) return true;
  fertilizer.state = 'waiting'; fertilizer.stateAge = 0; fertilizer.y = fertilizer.groundY - 7;
 }
 if (fertilizer.state === 'waiting') druidGardenReserveFertilizer(fertilizer, settings);
 if (fertilizer.state !== 'pulling') return true;
 const seed = druidGardenPlants.find(plant => plant.id === fertilizer.targetId &&
  plant.state === 'waiting' && plant.fertilizerId === fertilizer.id);
 if (!seed) {
  releaseDruidFertilizer(fertilizer);
  fertilizer.state = 'waiting'; fertilizer.stateAge = 0;
  return true;
 }
 const targetY = seed.y - 7, dx = seed.x - fertilizer.x, dy = targetY - fertilizer.y;
 const distance = Math.hypot(dx, dy), step = Math.min(1100, 280 + fertilizer.stateAge * 500) * dt;
 fertilizer.dir = dx < 0 ? -1 : 1;
 if (distance <= Math.max(3, step)) {
  fertilizer.x = seed.x; fertilizer.y = targetY;
  fertilizer.state = 'absorbed'; fertilizer.stateAge = 0;
  releaseDruidFertilizer(fertilizer);
  seed.state = 'growing'; seed.stateAge = 0; seed.attack = null;
  leafSound.play('gardenAbsorb');
 } else {
  fertilizer.x += dx / distance * step;
  fertilizer.y += dy / distance * step;
 }
 return true;
}

function fireDruidGardenFlower(plant, settings) {
 const target = druidGardenTarget(plant, settings);
 if (!target) return false;
 plant.dir = target.x < plant.x ? -1 : 1;
 const origin = druidGardenFlowerPoint(plant, 4);
 const end = {x: target.x, y: target.y - monsterHitHeight(target) * .5};
 druidGardenBeams.push({origin, end, age: 0, hit: true, dir: plant.dir, plantId: plant.id});
 const knock = target.knock, stun = target.stun, recoil = target.recoil, strike = target.oniStrike;
 // Use ordinary combat rewards, damage numbers and hurt flash without juggling enemies indefinitely.
 damageMob(target, 'druidGarden', plant.dir, druidSummonPower() * settings.damageMultiplier, 0, false);
 target.knock = knock; target.stun = stun; target.recoil = recoil;
 if (target.alive) target.oniStrike = strike;
 plant.shots++;
 leafSound.play('gardenShot');
 return true;
}

function advanceDruidGardenPlant(plant, dt, settings) {
 plant.age += dt; plant.stateAge += dt;
 if (plant.state === 'landing') {
  if (plant.stateAge >= druidGardenDuration('seed', 0, 4) - 1e-8) {
   plant.state = 'waiting'; plant.stateAge = 0;
  }
  return;
 }
 if (plant.state === 'growing') {
  if (plant.stateAge >= druidGardenDuration('growth') - 1e-8) {
   plant.state = 'flower'; plant.stateAge = 0; plant.cooldown = 0;
   leafSound.play('gardenBloom');
  }
  return;
 }
 if (plant.state !== 'flower') return;
 // The 0.8 s animation used to hold the next shot past the 0.7 s rain
 // interval. Only the attack cycle speeds up, never the plant's lifetime.
 const attackDt = dt / (typeof rainFactor === 'function' ? rainFactor() : 1);
 if (!plant.attack && plant.cooldown <= 1e-8) {
  const target = druidGardenTarget(plant, settings);
  if (target) {
   plant.dir = target.x < plant.x ? -1 : 1;
   plant.attack = {age: 0, fired: false};
   plant.cooldown = settings.attackInterval;
  }
 }
 if (plant.attack) {
  plant.attack.age += attackDt;
  if (!plant.attack.fired && plant.attack.age >= druidGardenDuration('attack', 0, 4) - 1e-8) {
   plant.attack.fired = true;
   fireDruidGardenFlower(plant, settings);
  }
  if (plant.attack.age >= druidGardenDuration('attack') - 1e-8) plant.attack = null;
 }
 plant.cooldown = Math.max(0, plant.cooldown - attackDt);
}

function updateDruidGarden(dt) {
 druidGardenContext();
 const settings = druidGardenSettings();
 if (!started || !settings.rank || p.hp <= 0 || !druidGardenCombatMap()) {
  resetDruidGarden();
  return;
 }
 if (menuOpen || window.leafLoading || action?.cutin) return;
 if (!(dt > 0) || !Number.isFinite(dt)) return;
 while (druidGardenPlants.length > settings.capacity) {
  const plant = druidGardenPlants.pop();
  for (const fertilizer of druidFertilizers) if (fertilizer.targetId === plant.id) {
   releaseDruidFertilizer(fertilizer); fertilizer.state = 'waiting'; fertilizer.stateAge = 0;
  }
 }
 // The ordinary loop caps frame delta. Substeps also keep deliberate large test/recovery steps chronological.
 let remaining = Math.min(dt, 60);
 while (remaining > 1e-8) {
  const step = Math.min(.05, remaining); remaining -= step;
  for (const beam of druidGardenBeams) beam.age += step;
  druidGardenBeams = druidGardenBeams.filter(beam => beam.age < .16 - 1e-8);
  druidGardenPlants = druidGardenPlants.filter(plant => {
   if(plant.state !== "flower" || plant.stateAge+step < 15-1e-8)return true;
   leaveDew(plant);return false;
  });
  for (const plant of druidGardenPlants) advanceDruidGardenPlant(plant, step, settings);
  druidFertilizers = druidFertilizers.filter(fertilizer => advanceDruidFertilizer(fertilizer, step, settings));
  advanceGardenBossDrops(step, settings);
  if (druidGardenPlants.length >= settings.capacity) { druidGardenSowElapsed = 0; continue; }
  druidGardenSowElapsed += step;
  if (druidGardenSowElapsed >= settings.sowInterval - 1e-8) {
   druidGardenSowElapsed = Math.max(0, druidGardenSowElapsed - settings.sowInterval);
   for (let i=0; i<settings.seedCount && druidGardenPlants.length<settings.capacity; i++) sowDruidGardenSeed();
  }
 }
}

function paintDruidGardenFrame(g, name, frameIndex, x, y, height, dir = 1, opacity = 1) {
 const sequence = druidGardenSequence(name), frame = sequence.frames[frameIndex];
 const image = druidGardenImage(sequence.imageId);
 if (!image?.complete || !image.naturalWidth || !frame) return false;
 const rect = frame.sourceRect, anchor = frame.anchor || frame.footAnchor;
 const unit = height / (frame.referenceHeight || sequence.referenceHeight);
 g.save(); if(typeof growthRain!=="undefined"&&growthRain>0&&(name==="attack"||name==="idle")){g.shadowColor="#bbff80";g.shadowBlur=4;} g.translate(x, y); g.scale(dir, 1); g.globalAlpha *= Math.max(0, Math.min(1, opacity));
 g.imageSmoothingEnabled = false;
 g.drawImage(image, rect.x, rect.y, rect.w, rect.h,
  -anchor.x * unit, -anchor.y * unit, rect.w * unit, rect.h * unit);
 g.restore();
 return true;
}

function drawDruidGarden() {
 if (!started || !druidGardenRank() || p.hp <= 0 || druidGardenMap !== p.map || !druidGardenCombatMap()) return;
 for (const plant of druidGardenPlants) {
  if (plant.state === 'landing') paintDruidGardenFrame(ctx, 'seed',
   druidGardenFrame('seed', plant.stateAge, 0, 4), plant.x, plant.y, 20);
  else if (plant.state === 'waiting') paintDruidGardenFrame(ctx, 'seed',
   druidGardenFrame('seed', plant.stateAge, 4, 8, true), plant.x, plant.y, 20);
  else if (plant.state === 'growing') paintDruidGardenFrame(ctx, 'growth',
   druidGardenFrame('growth', plant.stateAge), plant.x, plant.y, 52, plant.dir);
  else paintDruidGardenFrame(ctx, plant.attack ? 'attack' : 'idle', plant.attack ?
   druidGardenFrame('attack', plant.attack.age) : druidGardenFrame('idle', plant.stateAge, 0, Infinity, true),
   plant.x, plant.y, 52, plant.dir);
 }
 for (const fertilizer of druidFertilizers) {
  const frame = fertilizer.state === 'dropping' ? druidGardenFrame('fertilizer', fertilizer.stateAge, 0, 4) :
   fertilizer.state === 'pulling' ? druidGardenFrame('fertilizer', fertilizer.stateAge, 4, 7, true) :
   fertilizer.state === 'absorbed' ? 7 : 3;
  const opacity = fertilizer.state === 'absorbed' ?
   Math.max(0, 1 - fertilizer.stateAge / druidGardenDuration('fertilizer', 7)) :
   Math.min(1, Math.max(0, (30 - fertilizer.age) / 2));
  paintDruidGardenFrame(ctx, 'fertilizer', frame, fertilizer.x, fertilizer.y, 13, fertilizer.dir, opacity);
 }
 for (const beam of druidGardenBeams) {
  // Use the original druid ray/impact artwork and its measured endpoints at any target angle.
  drawDruidBeam(ctx, beam, Math.min(79.999, beam.age * 500), .8);
  const impact = DRUID_DATA.assets.impact;
  ctx.save(); ctx.translate(beam.end.x, beam.end.y); ctx.scale(beam.dir, 1);
  paintDruidSequence(ctx, impact, druidFrameAt(impact, Math.min(139.999, beam.age * 875)), 20);
  ctx.restore();
 }
}
