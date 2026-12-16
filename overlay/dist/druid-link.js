'use strict';

// A cast owns one rooted flower. Each travelling head owns its hit set, and a
// completed link owns exactly two living monster references (never the flower).
let druidLinkFlowers = [], druidLinkBolts = [], druidLinkTethers = [];
let druidLinkImpacts = [], druidLinkFades = [];
let druidLinkMap = null, druidLinkOwner = null, druidLinkSlot = null;
let druidLinkClock = 0, druidLinkNextId = 1, druidLinkLastTickSound = -Infinity;
let druidLinkMonsterLives = new WeakMap();
const druidLinkImageCache = new Map();
const DRUID_LINK_SHOT_TIMES = Object.freeze([.96, 1.22, 1.48]);

function druidLinkRank() {
 return typeof isDruid === 'function' && isDruid() ?
  Math.max(0, Math.min(5, Math.floor(Number(p.jobSkills?.druidLinkBeam) || 0))) : 0;
}

function druidLinkSettings(rank = druidLinkRank()) {
 rank = Math.max(0, Math.min(5, Math.floor(Number(rank) || 0)));
 return {rank, duration: 1.8, shotTimes: DRUID_LINK_SHOT_TIMES, flowerHeight: 178,
  flowerLife: 2.7, flowerFade: .28, speed: 1100, range: 950, chainRange: 480,
  verticalRange: 180, hitPadding: 6, tickInterval: .4, tetherDuration: 3,
  impactMultiplier: (60 + 12 * rank) / 100, tickMultiplier: (12 + 3 * rank) / 100};
}

function druidLinkImage(id) {
 const definition = DRUID_LINK_ART.textures[id];
 if (!definition || typeof Image === 'undefined') return null;
 if (!druidLinkImageCache.has(id)) {
  const image = new Image();
  image.src = definition.src;
  druidLinkImageCache.set(id, image);
 }
 return druidLinkImageCache.get(id);
}

function druidLinkImages() {
 return [...Object.keys(DRUID_LINK_ART.textures).map(druidLinkImage).filter(Boolean),...solarVfxImages()];
}

function druidLinkFrame(name, seconds, loop = false) {
 const clip = DRUID_LINK_ART.clips[name];
 let elapsed = Math.max(0, Number(seconds) || 0) * 1000;
 if (loop && clip.durationMs > 0) elapsed %= clip.durationMs;
 for (let index = 0; index < clip.frames.length; index++) {
  elapsed -= clip.frames[index].durationMs;
  if (elapsed < -1e-6) return index;
 }
 return clip.frames.length - 1;
}

function druidLinkCue(name) {
 if (typeof leafSound !== 'undefined' && typeof leafSound.play === 'function') leafSound.play(name);
}

function resetDruidLink(clearSummons = true) {
 if(clearSummons)resetAwakening();
 if (clearSummons && typeof clearThorns === 'function') clearThorns();
 druidLinkFlowers.length = druidLinkBolts.length = druidLinkTethers.length = 0;
 druidLinkImpacts.length = druidLinkFades.length = 0;
 druidLinkClock = 0; druidLinkNextId = 1; druidLinkLastTickSound = -Infinity;
 druidLinkMap = p?.map ?? null;
 druidLinkOwner = p;
 druidLinkSlot = activeCharacterSlot;
}

function druidLinkContext() {
 if (druidLinkMap !== p.map || druidLinkOwner !== p || druidLinkSlot !== activeCharacterSlot) {
  resetDruidLink();
 }
}

function druidLinkLiving(monster) {
 return !!monster && monster.alive && monster.hp > 0 && mobs.includes(monster);
}

function druidLinkMonsterLife(monster) { return druidLinkMonsterLives.get(monster) || 0; }

// damageMob calls this on death before a pooled monster can respawn in the same
// outer update. Position, HP and object identity cannot safely identify a life.
function invalidateDruidLinkMonster(monster) {
 if (monster) druidLinkMonsterLives.set(monster, druidLinkMonsterLife(monster) + 1);
}

function druidLinkTargetPoint(monster) {
 return {x: monster.x, y: monster.y - monsterHitHeight(monster) * .5};
}

function druidLinkGround() {
 if (Math.abs(Number(p.vy) || 0) > .01) return null;
 if (Math.abs(p.y - GROUND) <= 1) return {x: 0, y: GROUND, w: WORLD, ground: true};
 return platforms.find(ledge => Number.isFinite(ledge.x) && Number.isFinite(ledge.y) &&
  ledge.w > 0 && Math.abs(p.y - ledge.y) <= 1 && p.x > ledge.x - 12 && p.x < ledge.x + ledge.w + 12) || null;
}

function canStartDruidLinkSkill() {
 return !!(started && !menuOpen && p.hp > 0 && druidLinkRank() && druidLinkGround());
}

function druidLinkPlacement(dir, settings) {
 const ground = druidLinkGround();
 if (!ground) return null;
 let distance = 76;
 // A close frontal monster must not be skipped just because this flower is large.
 // The blossom core protrudes about 18 pixels beyond its root at this scale.
 for (const monster of mobs) {
  if (!druidLinkLiving(monster) || Math.abs(monster.y - p.y) > settings.verticalRange) continue;
  const forward = (monster.x - p.x) * dir;
  if (forward <= 0) continue;
  const half = monsterHitHalfWidth(monster, monsterHitHeight(monster));
  distance = Math.min(distance, Math.max(4, forward - half - 26));
 }
 let x = Math.max(1, Math.min(WORLD - 1, p.x + dir * distance));
 let y = ground.y;
 if (!ground.ground) {
  const inset = Math.min(2, ground.w / 4);
  const onLedge = Math.max(ground.x + inset, Math.min(ground.x + ground.w - inset, x));
  if ((onLedge - p.x) * dir >= -1e-6) x = Math.max(1, Math.min(WORLD - 1, onLedge));
  else y = GROUND;
 }
 return {x, y};
}

function startDruidLinkSkill(cast) {
 if (cast?.kind !== 'druidLinkBeam' || !canStartDruidLinkSkill()) return false;
 druidLinkContext();
 const settings = druidLinkSettings(), dir = cast.dir < 0 ? -1 : 1;
 const point = druidLinkPlacement(dir, settings);
 if (!point) return false;
 const gender = custom.gender === 'female' ? 'female' : 'male';
 const power = Math.max(0, Number(druidSummonPower()) || 0);
 const flower = {id: druidLinkNextId++, map: p.map, owner: p, slot: activeCharacterSlot,
  ...point, dir, gender, power, settings, casterX: p.x, casterY: p.y,
  primaryTargets: new Set(), bornAt: druidLinkClock, age: 0, nextShot: 0, shots: 0};
 // The cooldown normally outlasts every flower; this also enforces the visual
 // count when a developer or a future cooldown-reset effect starts another cast.
 for(const old of druidLinkFlowers)leaveDew(old);
 druidLinkFlowers.length = 0;
 druidLinkFlowers.push(flower);
 Object.assign(cast, {hit: true, duration: settings.duration, druidLink: true,
  linkGender: gender, linkFlowerId: flower.id, linkPower: power,
  linkMap: p.map, linkOwner: p, linkSlot: activeCharacterSlot});
 if (typeof resetDruidState === 'function') resetDruidState();
 druidLinkCue('linkFlowerSummon');
 return true;
}

function druidLinkFlowerVisual(flower, age = flower.age) {
 // The first 80 ms of the firing clip is anticipation. Its second frame is the
 // actual flash, exactly when the independently timed moving head is released.
 for (let shot = flower.settings.shotTimes.length - 1; shot >= 0; shot--) {
  const begin = flower.settings.shotTimes[shot] - .08;
  if (age >= begin - 1e-8) return {name: 'flowerFire', index: druidLinkFrame('flowerFire', age - begin)};
 }
 return {name: 'flowerGrow', index: druidLinkFrame('flowerGrow', age)};
}

function druidLinkFlowerPoint(flower, age = flower.age) {
 const visual = druidLinkFlowerVisual(flower, age);
 const clip = DRUID_LINK_ART.clips[visual.name], frame = clip.frames[visual.index];
 const unit = flower.settings.flowerHeight / clip.referenceHeight;
 const muzzle = frame.muzzleAnchor || frame.anchor;
 return {x: flower.x + flower.dir * (muzzle.x - frame.anchor.x) * unit,
  y: flower.y + (muzzle.y - frame.anchor.y) * unit};
}

function druidLinkTargetAllowed(bolt, monster) {
 if (!druidLinkLiving(monster) || bolt.hitSet.has(monster) ||
  (monster.x - bolt.casterX) * bolt.dir <= 0 ||
  Math.abs(monster.y - bolt.flower.y) > bolt.settings.verticalRange) return false;
 const half = monsterHitHalfWidth(monster, monsterHitHeight(monster));
 // A very close enemy may overlap the core; allow its body in front of the head
 // while keeping the flight itself forward, even when aiming steeply downward.
 if (!bolt.first && (monster.x - bolt.x) * bolt.dir + half + bolt.settings.hitPadding < -1e-6) return false;
 if (bolt.first) {
  if (Math.abs(monster.y - bolt.first.y) > bolt.settings.verticalRange) return false;
  const a = druidLinkTargetPoint(bolt.first), b = druidLinkTargetPoint(monster);
  if (Math.hypot(a.x - b.x, a.y - b.y) > bolt.settings.chainRange) return false;
 }
 return true;
}

function druidLinkAcquireTarget(bolt) {
 let best = null, bestDistance = Infinity;
 for (const monster of mobs) {
  if (!druidLinkTargetAllowed(bolt, monster)) continue;
  const point = druidLinkTargetPoint(monster);
  const distance = Math.hypot(point.x - bolt.x, point.y - bolt.y);
  const preference = !bolt.contacts && bolt.flower.primaryTargets.has(monster) ? 10000 : 0;
  if (distance + bolt.travelled > bolt.settings.range + 1e-6 || distance + preference >= bestDistance) continue;
  best = monster; bestDistance = distance + preference;
 }
 return best;
}

function druidLinkAim(bolt) {
 if (!druidLinkTargetAllowed(bolt, bolt.target)) bolt.target = druidLinkAcquireTarget(bolt);
 if (bolt.target) {
  const point = druidLinkTargetPoint(bolt.target);
  const dx = bolt.first ? point.x - bolt.x : bolt.dir * Math.max(.5, (point.x - bolt.x) * bolt.dir);
  const dy = point.y - bolt.y, length = Math.hypot(dx, dy);
  bolt.vx = dx / length * bolt.settings.speed;
  bolt.vy = dy / length * bolt.settings.speed;
 } else if (!Number.isFinite(bolt.vx) || !Number.isFinite(bolt.vy)) {
  bolt.vx = bolt.dir * bolt.settings.speed; bolt.vy = 0;
 }
 bolt.angle = Math.atan2(bolt.vy, bolt.vx);
}

function releaseDruidLinkBolt(flower, shot) {
 const origin = druidLinkFlowerPoint(flower, flower.settings.shotTimes[shot]);
 const bolt = {id: druidLinkNextId++, flowerId: flower.id, flower,
  map: flower.map, dir: flower.dir, settings: flower.settings,
  casterX: flower.casterX, casterY: flower.casterY,
  x: origin.x, y: origin.y, originX: origin.x, originY: origin.y,
  power: flower.power, impactPower: flower.power * flower.settings.impactMultiplier,
  tickPower: flower.power * flower.settings.tickMultiplier,
  bornAt: flower.bornAt + flower.settings.shotTimes[shot], age: 0, shot,
  first: null, firstLife: null, contacts: 0, hitSet: new Set(), target: null, travelled: 0};
 druidLinkAim(bolt);
 if (bolt.target) flower.primaryTargets.add(bolt.target);
 druidLinkBolts.push(bolt);
 flower.shots++;
 druidLinkCue('linkBeamFire');
 return bolt;
}

// Slab intersection returns the chronological contact fraction, so a fast head
// cannot skip a narrow enemy or hit a farther enemy first because of array order.
function druidLinkSegmentContact(monster, x0, y0, x1, y1, padding) {
 const height = monsterHitHeight(monster), half = monsterHitHalfWidth(monster, height);
 const low = [monster.x - half - padding, monster.y - height - padding];
 const high = [monster.x + half + padding, monster.y + padding];
 const from = [x0, y0], delta = [x1 - x0, y1 - y0];
 let enter = 0, leave = 1;
 for (let axis = 0; axis < 2; axis++) {
  if (Math.abs(delta[axis]) < 1e-10) {
   if (from[axis] < low[axis] || from[axis] > high[axis]) return null;
  } else {
   let a = (low[axis] - from[axis]) / delta[axis];
   let b = (high[axis] - from[axis]) / delta[axis];
   if (a > b) [a, b] = [b, a];
   enter = Math.max(enter, a); leave = Math.min(leave, b);
   if (enter > leave + 1e-9) return null;
  }
 }
 return enter >= 0 && enter <= 1 ? enter : null;
}

function druidLinkFirstStillValid(bolt) {
 if (!bolt.first) return false;
 if (!druidLinkLiving(bolt.first) || druidLinkMonsterLife(bolt.first) !== bolt.firstLife) {
  bolt.first = null; bolt.firstLife = null; bolt.target = null;
  return false;
 }
 return true;
}

function lockDruidLinkBolt(bolt, second, at) {
 const a = bolt.first, b = second;
 if (!druidLinkFirstStillValid(bolt) || !druidLinkLiving(b) || a === b) return false;
 const tether = {id: druidLinkNextId++, boltId: bolt.id, flowerId: bolt.flowerId,
  a, b, aLife: druidLinkMonsterLife(a), bLife: druidLinkMonsterLife(b), dir: bolt.dir, power: bolt.tickPower,
  settings: bolt.settings, bornAt: at, age: 0, ticks: 0,
  nextTick: bolt.settings.tickInterval,
  lastA: druidLinkTargetPoint(a), lastB: druidLinkTargetPoint(b)};
 druidLinkTethers.push(tether);
 druidLinkCue('linkBeamLock');
 return true;
}

function advanceDruidLinkBolt(bolt, dt, at) {
 druidLinkFirstStillValid(bolt);
 let remaining = dt, elapsed = 0, contacts = 0;
 while (remaining > 1e-9 && contacts <= mobs.length) {
  druidLinkAim(bolt);
  const distance = Math.min(bolt.settings.speed * remaining, bolt.settings.range - bolt.travelled);
  if (distance <= 1e-6) return false;
  const travelTime = distance / bolt.settings.speed;
  const x1 = bolt.x + bolt.vx * travelTime, y1 = bolt.y + bolt.vy * travelTime;
  let closest = null, fraction = Infinity;
  for (const monster of mobs) {
   if (bolt.target && monster !== bolt.target) continue;
   if (!druidLinkTargetAllowed(bolt, monster)) continue;
   const contact = druidLinkSegmentContact(monster, bolt.x, bolt.y, x1, y1, bolt.settings.hitPadding);
   if (contact !== null && contact < fraction) { closest = monster; fraction = contact; }
  }
  if (!closest) {
   bolt.x = x1; bolt.y = y1; bolt.travelled += distance;
   elapsed += travelTime; remaining -= travelTime;
   break;
  }
  const used = travelTime * fraction;
  bolt.x += bolt.vx * used; bolt.y += bolt.vy * used;
  bolt.travelled += distance * fraction;
  elapsed += used; remaining = Math.max(0, remaining - used);
  const hitAt = at + elapsed;
  bolt.hitSet.add(closest); bolt.contacts++; contacts++;
  druidLinkImpacts.push({x: bolt.x, y: bolt.y, angle: bolt.angle, bornAt: hitAt, age: 0});
  const hadFirst = druidLinkFirstStillValid(bolt);
  damageMob(closest, 'druidLinkBeam', bolt.dir, bolt.impactPower*(growthRain>0?1.3:1), 0, false);
  druidLinkCue('linkBeamPierce');
  if (bolt.contacts >= 2) {
   // Count contacts separately from living endpoints. The second contact ends
   // this head even if its first target died; it can never rebase into B -> C.
   if (hadFirst && druidLinkFirstStillValid(bolt) && druidLinkLiving(closest)) {
    lockDruidLinkBolt(bolt, closest, hitAt);
   }
   return false;
  } else if (druidLinkLiving(closest)) {
   bolt.first = closest; bolt.firstLife = druidLinkMonsterLife(closest);
  }
  bolt.target = null;
  // A contact may happen at t=0 inside overlapping bodies. hitSet guarantees
  // progress without a spatial jump that could otherwise skip the next body.
 }
 bolt.age = at + dt - bolt.bornAt;
 return bolt.travelled < bolt.settings.range - 1e-6 && bolt.age < 2;
}

function druidLinkEndpointsValid(tether) {
 if (!druidLinkLiving(tether.a) || !druidLinkLiving(tether.b) || tether.a === tether.b ||
  druidLinkMonsterLife(tether.a) !== tether.aLife || druidLinkMonsterLife(tether.b) !== tether.bLife) return false;
 return true;
}

function endDruidLinkTether(tether, at) {
 druidLinkFades.push({a: {...tether.lastA}, b: {...tether.lastB}, bornAt: at, age: 0});
 druidLinkCue('linkBeamFade');
}

function advanceDruidLinkTether(tether, until) {
 if (!druidLinkEndpointsValid(tether)) { endDruidLinkTether(tether, until); return false; }
 tether.lastA = druidLinkTargetPoint(tether.a); tether.lastB = druidLinkTargetPoint(tether.b);
 tether.age = until - tether.bornAt;
 const through = Math.min(tether.age, tether.settings.tetherDuration);
 while (tether.nextTick <= through + 1e-8) {
  if (!druidLinkEndpointsValid(tether)) { endDruidLinkTether(tether, until); return false; }
  const tickAt = tether.bornAt + tether.nextTick;
  // Keep normal hit flash / reward / boss handling without perpetual knockback.
  for (const monster of [tether.a, tether.b]) {
   const knock = monster.knock, stun = monster.stun, strike = monster.oniStrike;
   damageMob(monster, 'druidLinkBeam', tether.dir, tether.power*(growthRain>0?1.3:1), 0, false);
   if (monster.alive) {
    monster.knock = knock; monster.stun = stun; monster.oniStrike = strike;
   }
  }
  tether.ticks++;
  tether.nextTick = (tether.ticks + 1) * tether.settings.tickInterval;
  if (tickAt - druidLinkLastTickSound >= .08 - 1e-8) {
   druidLinkLastTickSound = tickAt; druidLinkCue('linkBeamTick');
  }
  if (!druidLinkEndpointsValid(tether)) { endDruidLinkTether(tether, tickAt); return false; }
 }
 if (tether.age >= tether.settings.tetherDuration - 1e-8) {
  endDruidLinkTether(tether, tether.bornAt + tether.settings.tetherDuration); return false;
 }
 return true;
}

function updateDruidLink(dt) {
 updateAwakening(dt);
 if (typeof updateThorn === 'function') updateThorn(dt);
 druidLinkContext();
 if (!started || !druidLinkRank() || p.hp <= 0) { resetDruidLink(false); return; }
 if (menuOpen || (typeof window !== 'undefined' && window.leafLoading) || action?.cutin) return;
 if (!(dt > 0) || !Number.isFinite(dt)) return;
 let remaining = Math.min(dt, 60);
 while (remaining > 1e-8) {
  if (!druidLinkFlowers.length && !druidLinkBolts.length && !druidLinkTethers.length &&
   !druidLinkImpacts.length && !druidLinkFades.length) { druidLinkClock += remaining; break; }
  let step = Math.min(.025, remaining);
  for (const flower of druidLinkFlowers) {
   const event = flower.settings.shotTimes[flower.nextShot];
   if (event !== undefined) {
    const gap = flower.bornAt + event - druidLinkClock;
    if (gap > 1e-8) step = Math.min(step, gap);
   }
  }
  const end = druidLinkClock + step;
  druidLinkBolts = druidLinkBolts.filter(bolt => advanceDruidLinkBolt(bolt, step, druidLinkClock));
  druidLinkTethers = druidLinkTethers.filter(tether => advanceDruidLinkTether(tether, end));
  druidLinkClock = end; remaining -= step;
  for (const flower of druidLinkFlowers) {
   flower.age = end - flower.bornAt;
   while (flower.nextShot < flower.settings.shotTimes.length &&
    flower.age >= flower.settings.shotTimes[flower.nextShot] - 1e-8) {
    releaseDruidLinkBolt(flower, flower.nextShot++);
   }
  }
  for(const old of druidLinkFlowers)if(old.age>=old.settings.flowerLife)leaveDew(old);
  druidLinkFlowers = druidLinkFlowers.filter(flower => flower.age < flower.settings.flowerLife);
  for (const impact of druidLinkImpacts) impact.age = end - impact.bornAt;
  for (const fade of druidLinkFades) fade.age = end - fade.bornAt;
  druidLinkImpacts = druidLinkImpacts.filter(impact => impact.age < .24 - 1e-8);
  druidLinkFades = druidLinkFades.filter(fade => fade.age < .4 - 1e-8);
 }
}

function paintDruidLinkFrame(g, name, index, x, y, height, dir = 1, angle = 0, opacity = 1) {
 const clip = DRUID_LINK_ART.clips[name], frame = clip?.frames[index];
 const image = clip && druidLinkImage(clip.imageId);
 if (!frame || !image?.complete || !image.naturalWidth) return false;
 const rect = frame.sourceRect, unit = height / clip.referenceHeight;
 g.save(); if(growthRain>0&&name.startsWith("flower")){g.shadowColor="#bbff80";g.shadowBlur=4;} g.translate(x, y); g.rotate(angle); g.scale(dir, 1);
 g.globalAlpha *= Math.max(0, Math.min(1, opacity));
 g.imageSmoothingEnabled = false;
 g.drawImage(image, rect.x, rect.y, rect.w, rect.h,
  -frame.anchor.x * unit, -frame.anchor.y * unit, rect.w * unit, rect.h * unit);
 g.restore();
 return true;
}

function paintDruidLinkSegment(g, name, seconds, a, b, height, opacity = 1) {
 const clip = DRUID_LINK_ART.clips[name];
 const frame = clip.frames[druidLinkFrame(name, seconds, clip.loop)];
 const image = druidLinkImage(clip.imageId), length = Math.hypot(b.x - a.x, b.y - a.y);
 if (!image?.complete || !image.naturalWidth || length < .1) return false;
 const rect = frame.sourceRect;
 const reference = frame.referenceLength || clip.referenceWidth || rect.w;
 const start = frame.startAnchor || {x: frame.anchor.x - reference / 2, y: frame.anchor.y};
 g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x));
 g.scale(length / reference, height / clip.referenceHeight);
 g.globalAlpha *= Math.max(0, Math.min(1, opacity));
 g.imageSmoothingEnabled = false;
 g.drawImage(image, rect.x, rect.y, rect.w, rect.h, -start.x, -start.y, rect.w, rect.h);
 g.restore();
 return true;
}

function drawDruidLinkCast(g, x, y, scale, walk, pose) {
 if (pose?.kind !== 'druidLinkBeam' || !isDruid()) return false;
 const name = (pose.linkGender || (custom.gender === 'female' ? 'female' : 'male')) + 'Cast';
 const clip = DRUID_LINK_ART.clips[name];
 const elapsed = Math.max(0, Number(pose.elapsed) || 0) * clip.durationMs / 1000 /
  Math.max(.001, Number(pose.duration) || 1.8);
 paintDruidLinkFrame(g, name, druidLinkFrame(name, elapsed), x, y,
  124 * scale / .85, pose.dir < 0 ? -1 : 1);
 // Preload owns readiness; never substitute another class's sprite during a cast.
 return true;
}

function drawDruidLink() {
 drawAwakening();
 if (typeof drawThorn === 'function') drawThorn();
 druidLinkContext();
 for (const flower of druidLinkFlowers) {
  const visual = druidLinkFlowerVisual(flower);
  const opacity = Math.min(1, (flower.settings.flowerLife - flower.age) / flower.settings.flowerFade);
  paintDruidLinkFrame(ctx, visual.name, visual.index, flower.x, flower.y,
   flower.settings.flowerHeight, flower.dir, 0, opacity);
 }
 for (const fade of druidLinkFades) {
  paintDruidLinkSegment(ctx, 'dissolve', fade.age, fade.a, fade.b, 28, Math.min(1, (1 - fade.age / .4) * 1.6));
 }
 for (const bolt of druidLinkBolts) {
  const origin = druidLinkFlowerPoint(bolt.flower);
  paintDruidLinkSegment(ctx, 'tether', bolt.age, origin, bolt, 14, .9);
  paintDruidLinkFrame(ctx, 'beamHead', druidLinkFrame('beamHead', bolt.age, true),
   bolt.x, bolt.y, 44, 1, bolt.angle);
 }
 for (const tether of druidLinkTethers) {
  if (!druidLinkEndpointsValid(tether)) continue;
  const a = druidLinkTargetPoint(tether.a), b = druidLinkTargetPoint(tether.b);
  const phase = tether.age + (tether.id % 3) * .09;
  const thickness = 28 * (1 + .055 * Math.sin(phase * 22));
  paintDruidLinkSegment(ctx, 'tether', phase, a, b, thickness);
  const frame = druidLinkFrame('endpoint', phase, true);
  paintDruidLinkFrame(ctx, 'endpoint', frame, a.x, a.y, 52);
  paintDruidLinkFrame(ctx, 'endpoint', frame, b.x, b.y, 52);
 }
 for (const impact of druidLinkImpacts) {
  paintDruidLinkFrame(ctx, 'pierce', druidLinkFrame('pierce', impact.age),
   impact.x, impact.y, 65, 1, impact.angle);
 }
}

const dewDrops = [];
const awakeningSheets = new Map();
let growthRain = 0, dewBarrier = 0;
function resetAwakening(){
 dewDrops.length=0; growthRain=0; dewBarrier=0;
}
function leaveDew(plant){
 if(!plant || !druidDewRank() || p.hp<=0)return;
 dewDrops.push({x:plant.x,y:plant.y-14,age:0});
 leafSound.play('dewLand');
}
function collectDew(){
 const max=maxHP(),amount=max*.02*druidDewRank(),overflow=Math.max(0,p.hp+amount-max);
 p.hp=Math.min(max,p.hp+amount);
 dewBarrier=Math.min(max*.2,dewBarrier+overflow);
 leafSound.play(overflow>0?'dewBarrier':'dewHeal');
}
function updateAwakening(dt){
 if(!started||p.hp<=0||!isDruid()){resetAwakening();if(!isDruid())solarVfxCache.clear();return;}
 if(menuOpen||action?.cutin||window.leafLoading||!Number.isFinite(dt)||dt<=0)return;
 growthRain=Math.max(0,growthRain-dt);
 for(let i=dewDrops.length-1;i>=0;i--){
  const drop=dewDrops[i];drop.age+=dt;
  if(drop.age<=1)continue;
  const dx=p.x-drop.x,dy=p.y-48-drop.y,d=Math.hypot(dx,dy);
  const step=Math.min(dt,drop.age-1)*Math.min(1500,450+(drop.age-1)*600);
  if(d<=step+3){collectDew();dewDrops.splice(i,1);}
  else{drop.x+=dx*step/d;drop.y+=dy*step/d;}
 }
}
function rainFactor(){return growthRain>0?.7:1;}
function startGrowthRain(cast){
 growthRain=6; Object.assign(cast,{duration:1.1,hit:true});
 leafSound.play('growthShower');
}
function awakeningSheet(g,id,frame,x,y,w,h,dir=1,alpha=1){
 if(!awakeningSheets.has(id)){const im=new Image();im.src='assets/druid/awakening/'+id+'.webp';awakeningSheets.set(id,im);}
 const im=awakeningSheets.get(id);if(!im.complete||!im.naturalWidth)return;
 const cw=im.naturalWidth/4,ch=im.naturalHeight/2;
 g.save();g.globalAlpha*=alpha;g.translate(x,y);g.scale(dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(im,(frame%4)*cw,Math.floor(frame/4)*ch,cw,ch,-w/2,-h,w,h);g.restore();
}
function drawAwakeningPose(g,x,y,scale,pose){
 const sun=pose.kind==='druidSun',t=pose.elapsed;
 const frame=sun?(t<1?Math.min(3,Math.floor(t*4)):t<6?4+Math.floor(t*6)%2:t<6.55?6:7):Math.min(7,Math.floor(t*8/1.1));
 const gender=custom.gender==='female'?'female':'male';
 awakeningSheet(g,(sun?'sun-':'rain-')+gender,frame,x,y+17*scale,117*scale,156*scale,pose.dir);return true;
}
// 36 native-resolution frames per effect, cropped and split into smaller sheets.
const solarVfxInfo={"beam":{"sheets":["sun-beam-1024-00","sun-beam-1024-01","sun-beam-1024-02"],"frames":[[0,2,2,993,153,15,52],[0,999,2,993,160,14,47],[0,1996,2,993,168,13,42],[0,2,174,994,177,12,37],[0,1000,174,994,186,12,32],[0,1998,174,995,192,12,29],[0,2,370,995,196,13,27],[0,1001,370,996,196,13,27],[0,2001,370,996,194,14,29],[0,2,570,996,190,15,31],[0,1002,570,995,184,16,35],[0,2001,570,1000,178,11,38],[1,2,2,994,172,17,42],[1,1000,2,994,166,17,45],[1,1998,2,994,163,16,47],[1,2,178,994,162,16,47],[1,1000,178,1000,163,10,46],[1,2004,178,995,167,15,44],[1,2,349,994,173,15,41],[1,1000,349,995,181,14,37],[1,1999,349,995,188,14,33],[1,2,541,994,195,14,30],[1,1000,541,994,201,14,27],[1,1998,541,994,203,13,26],[2,2,2,995,204,13,26],[2,1001,2,994,201,13,28],[2,1999,2,995,196,13,31],[2,2,210,996,190,13,35],[2,1002,210,996,181,14,40],[2,2002,210,1000,173,11,44],[2,2,404,998,164,13,49],[2,1004,404,995,155,17,54],[2,2003,404,994,150,18,56],[2,2,572,994,147,18,57],[2,1000,572,1001,146,10,57],[2,2005,572,993,148,17,55]]},"explosion":{"sheets":["sun-explosion-1024-00","sun-explosion-1024-01","sun-explosion-1024-02","sun-explosion-1024-03","sun-explosion-1024-04","sun-explosion-1024-05","sun-explosion-1024-06","sun-explosion-1024-07","sun-explosion-1024-08"],"frames":[[0,2,2,139,131,443,447],[0,145,2,324,322,349,351],[0,2,328,469,470,277,277],[0,475,328,581,580,221,222],[1,2,2,664,662,180,181],[1,670,2,727,723,150,151],[1,2,729,774,771,127,127],[1,780,729,811,806,108,109],[2,2,2,839,832,94,96],[2,845,2,860,850,83,87],[2,2,856,877,865,75,80],[2,883,856,891,876,67,74],[3,2,2,900,883,62,70],[3,906,2,908,886,58,69],[3,2,892,915,892,54,66],[3,921,892,919,894,52,65],[4,2,2,923,897,50,64],[4,929,2,927,899,47,63],[4,2,905,931,901,45,63],[4,937,905,933,903,43,62],[5,2,2,935,903,43,63],[5,941,2,937,905,42,63],[5,2,911,939,906,40,63],[5,945,911,941,906,39,64],[6,2,2,943,906,38,65],[6,949,2,942,905,38,66],[6,2,912,944,905,37,67],[6,950,912,945,906,35,66],[7,2,2,947,906,35,67],[7,953,2,949,907,34,67],[7,2,913,950,907,33,68],[7,956,913,951,906,33,69],[8,2,2,953,907,32,69],[8,959,2,954,908,32,68],[8,2,914,955,907,31,69],null]}};
const solarVfxCache=new Map();
function solarVfxImage(id){
 if(typeof Image==='undefined')return null;
 if(!solarVfxCache.has(id)){
  const im=new Image();
  im.src='assets/druid/awakening/'+id+'.webp';
  solarVfxCache.set(id,im);
 }
 return solarVfxCache.get(id);
}
function solarVfxImages(){
 return Object.values(solarVfxInfo).flatMap(effect=>effect.sheets.map(solarVfxImage)).filter(Boolean);
}
function solarVfxFrame(g,kind,index,x,y,w,h){
 const effect=solarVfxInfo[kind],frame=effect.frames[index];
 // The intentional terminal transparent frame must not trigger the legacy fallback.
 if(!frame)return true;
 const [sheet,sx,sy,sw,sh,ox,oy]=frame,im=solarVfxImage(effect.sheets[sheet]);
 if(!im?.complete||!im.naturalWidth)return false;
 const scaleX=w/1024,scaleY=h/(kind==='beam'?256:1024);
 g.drawImage(im,sx,sy,sw,sh,x+ox*scaleX,y+oy*scaleY,sw*scaleX,sh*scaleY);
 return true;
}
function solarVfxVisible(left,right){
 return typeof cam!=='number'||typeof W!=='number'||right>=cam&&left<=cam+W;
}
function drawSolarBeam(g,t,ax,ay,dx,dy){
 const length=Math.min(1,(t-1)*8),range=Math.hypot(dx,dy)*length;
 if(range<=0)return true;
 if(!solarVfxVisible(Math.min(ax,ax+dx*length)-80,Math.max(ax,ax+dx*length)+80))return true;
 const index=Math.floor((t-1)*24)%36,fade=Math.min(1,(6.32-t)/.32);
 const width=range*1024/994,height=88;
 g.save();g.translate(ax,ay);g.rotate(Math.atan2(dy,dx));
 g.globalAlpha*=fade;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const drawn=solarVfxFrame(g,'beam',index,-15*width/1024,-height/2,width,height);
 g.restore();return drawn;
}
function drawSolarExplosion(g,t,bx,by){
 if(!solarVfxVisible(bx-144,bx+144))return true;
 const index=Math.min(35,Math.floor(Math.max(0,t-5.85)*36/1.15));
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const drawn=solarVfxFrame(g,'explosion',index,bx-144,by-144,288,288);
 g.restore();return drawn;
}
function solarGeometry(cast){
 const ax=cast.originX-82*cast.dir,ay=cast.originY-225;
 const bx=cast.originX+650*cast.dir,by=cast.originY-26;
 return {ax,ay,bx,by,dx:bx-ax,dy:by-ay};
}
function startSunflower(cast,rank){
 Object.assign(cast,{duration:7,hit:true,cutin:true,wait:0,originX:p.x,originY:p.y,nextPulse:0,rank,power:druidSummonPower(),exploded:false});
 p.vx=p.vy=0;leafSound.play('sunAwaken');
 playUltimateCutin(cast,'assets/druid/awakening/'+(custom.gender==='female'?'female':'male')+'.mp4');
}
function hitSunflower(a,explosion){
 const {ax,ay,bx,by,dx,dy}=solarGeometry(a);
 const power=a.power*(explosion?5+a.rank:0.55+.1*a.rank)*(growthRain>0?1.3:1);
 for(const m of mobs){
  if(!druidLinkLiving(m))continue;
  const point=druidLinkTargetPoint(m);
  const t=explosion?1:Math.max(0,Math.min(1,((point.x-ax)*dx+(point.y-ay)*dy)/(dx*dx+dy*dy)));
  const h=monsterHitHeight(m),hw=monsterHitHalfWidth(m,h);
  const gapX=Math.max(0,Math.abs(point.x-(ax+t*dx))-hw),gapY=Math.max(0,Math.abs(point.y-(ay+t*dy))-h*.5);
  if(Math.hypot(gapX,gapY)<=(explosion?135:25))damageMob(m,'druidSun',a.dir,power,0,false);
 }
}
function advanceSunflower(a){
 while(a.nextPulse<10&&a.elapsed>=1+a.nextPulse*.5){
  hitSunflower(a,false);leafSound.play('sunStream');a.nextPulse++;
 }
 if(!a.exploded&&a.elapsed>=6){a.exploded=true;hitSunflower(a,true);leafSound.play('sunBurst');}
 if(!a.dewLeft&&a.elapsed>=a.duration){a.dewLeft=true;leaveDew({x:a.originX-91*a.dir,y:a.originY});}
}
function drawSunflower(a){
 const t=a.elapsed,{ax,ay,bx,by,dx,dy}=solarGeometry(a);
 awakeningSheet(ctx,'sun-flower',t<1?Math.min(7,Math.floor(t*8)):6+Math.floor(t*7)%2,a.originX-93*a.dir,a.originY+10,310,310,a.dir,Math.min(1,(7-t)*2));
 if(t>=1&&t<6.32&&!drawSolarBeam(ctx,t,ax,ay,dx,dy)){
  const length=Math.min(1,(t-1)*8),fade=Math.min(1,(6.32-t)/.32);
  ctx.save();ctx.globalAlpha*=fade;
  for(const [width,color] of [[26,'#e89a22'],[18,'#ffce46'],[10,'#ffe981'],[4,'#fffdeb']]){
   ctx.beginPath();
   for(const sign of [1,-1])for(let j=0;j<=20;j++){
    const u=(sign===1?j:20-j)/20,w=width*fade*Math.min(1,Math.sqrt((1-u)*7))*(1+.07*Math.sin(18*t+u*8));
    const x=ax+dx*u*length-sign*w*dy/Math.hypot(dx,dy),y=ay+dy*u*length+sign*w*dx/Math.hypot(dx,dy);
    if(sign===1&&j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }
   ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  const x=ax+dx*length,y=ay+dy*length,r=23+4*Math.sin(t*12)+24*Math.min(1,Math.max(0,(t-5.7)/.3));
  const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'#fffbe4');glow.addColorStop(.35,'#ffd154');glow.addColorStop(1,'rgba(255,170,35,0)');ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
 }
 if(t>=5.85&&!drawSolarExplosion(ctx,t,bx,by)){
  const index=Math.min(7,(t-5.85)*7),f=Math.floor(index),mix=index-f,alpha=Math.min(1,(t-5.85)*5);
  awakeningSheet(ctx,'sun-impact',f,bx,by+128,256,256,1,alpha*(1-mix));
  if(mix)awakeningSheet(ctx,'sun-impact',Math.min(7,f+1),bx,by+128,256,256,1,alpha*mix);
 }
}
function rainBadge(x,y,height){
 ctx.save();ctx.translate(x,y);ctx.strokeStyle='#ffe272';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-2,25,6,0,0,Math.PI*2);ctx.stroke();
 ctx.translate(0,-height);ctx.fillStyle='#ffdd53';ctx.strokeStyle='#463a19';ctx.beginPath();
 ctx.moveTo(0,6);ctx.lineTo(-2,0);ctx.quadraticCurveTo(-12,0,-11,-9);ctx.quadraticCurveTo(-3,-9,0,-3);ctx.quadraticCurveTo(5,-10,12,-9);ctx.quadraticCurveTo(12,0,2,1);ctx.lineTo(2,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function drawAwakening(){
 if(!isDruid())return;
 if(action?.kind==='druidSun'&&!action.cutin)drawSunflower(action);
 if(growthRain>0){
  const mark=(plant,h)=>{rainBadge(plant.x,plant.y,h);};
  for(const plant of druidGardenPlants)if(plant.state==='flower')mark(plant,64);
  if(typeof thornPlants!=='undefined')for(const plant of thornPlants)mark(plant,105);
  if(typeof raffFlower!=='undefined'&&raffFlower)mark(raffFlower,130);
  for(const plant of druidLinkFlowers)mark(plant,165);
  if(action?.kind==='druidSun')rainBadge(action.originX-93*action.dir,action.originY,310);
  const elapsed=6-growthRain,frame=Math.min(7,Math.floor(elapsed*8));
  if(elapsed<1)for(let i=0;i<4;i++)awakeningSheet(ctx,'rain',frame,cam+(i+.5)*W/4,GROUND+4,W/4,330,1,.66);
 }
 ctx.save();
 for(const d of dewDrops){
  const y=d.y-3*Math.sin(d.age*5);ctx.fillStyle='#59cfff';ctx.beginPath();ctx.moveTo(d.x,y-8);ctx.quadraticCurveTo(d.x+12,y+8,d.x,y+8);ctx.quadraticCurveTo(d.x-11,y+7,d.x,y-8);ctx.fill();ctx.fillStyle='#edffff';ctx.fillRect(d.x+1,y,3,3);
 }
 if(dewBarrier>0){ctx.strokeStyle='#8adff6';ctx.globalAlpha=.55;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y-49,39,55,0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
