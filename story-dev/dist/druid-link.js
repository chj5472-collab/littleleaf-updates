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
  Math.max(0, Math.min(JOB_SKILLS.druidLinkBeam.max, Math.floor(Number(p.jobSkills?.druidLinkBeam) || 0))) : 0;
}

function druidLinkSettings(rank = druidLinkRank()) {
 rank = Math.max(0, Math.min(JOB_SKILLS.druidLinkBeam.max, Math.floor(Number(rank) || 0)));
 return {rank, duration: 1.8, shotTimes: DRUID_LINK_SHOT_TIMES, flowerHeight: 178,
  flowerLife: 2.7, flowerFade: .28, speed: 1100, range: 950, chainRange: 480,
  verticalRange: 180, hitPadding: 6, tickInterval: .4, tetherDuration: 3,
  impactMultiplier: druidPercent('druidLinkBeam',rank) / 100, tickMultiplier: druidPercent('druidLinkTick',rank) / 100};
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
 return Object.keys(DRUID_LINK_ART.textures).map(druidLinkImage).filter(Boolean);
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
 const max=maxHP(),amount=max*druidBondHealPercent()/100,overflow=Math.max(0,p.hp+amount-max);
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
 // Snapshot rain once. The 7s animation can outlast the 6s garden buff.
 Object.assign(cast,{duration:7,hit:true,originX:p.x,originY:p.y,nextPulse:0,rank,power:druidSummonPower()*(growthRain>0?1.3:1),exploded:false});
 p.vx=p.vy=0;leafSound.play('sunAwaken');
 
}
function hitSunflower(a,explosion){
 const {ax,ay,bx,by,dx,dy}=solarGeometry(a);
 const power=a.power*(explosion?8.5:druidPercent('druidSun',a.rank)/100);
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
// World Tree: separate summon state, 24-frame transparent atlases with stable pivots.
const worldTreeAtlas={"spike":{"size":800,"sheets":["spike-00.webp","spike-01.webp","spike-02.webp","spike-03.webp"],"frames":[[0,2,2,399,25,201,695],[0,405,2,450,63,176,657],[0,859,2,522,131,139,589],[0,1385,2,533,295,134,425],[0,1922,2,564,420,119,300],[0,2,426,604,510,99,210],[1,2,2,648,570,77,150],[1,654,2,685,604,58,115],[1,1343,2,715,620,42,99],[1,2,626,725,623,38,96],[1,731,626,731,651,35,68],[1,1466,626,735,664,33,55],[2,2,2,729,639,36,80],[2,735,2,722,614,39,105],[2,1461,2,725,621,38,98],[2,2,645,725,628,38,91],[2,731,645,725,626,38,93],[2,1460,645,725,619,38,100],[3,2,2,703,579,48,141],[3,709,2,645,468,78,252],[3,1358,2,569,324,116,396],[3,1931,2,494,179,154,541],[3,2,585,436,67,182,653],[3,442,585,413,22,194,698]]},"flower":{"size":800,"sheets":["flower-00.webp","flower-01.webp","flower-02.webp","flower-03.webp"],"frames":[[0,2,2,612,562,95,116],[0,618,2,612,548,88,116],[0,1234,2,605,533,85,119],[0,1843,2,595,523,86,122],[0,2,568,584,520,90,125],[0,590,568,572,514,99,127],[1,2,2,558,511,108,130],[1,564,2,544,514,118,132],[1,1112,2,532,516,128,134],[1,1648,2,521,518,137,135],[1,2,524,511,522,143,134],[1,517,524,504,526,148,135],[2,2,2,502,531,150,132],[2,508,2,510,537,145,131],[2,1022,2,523,544,137,131],[2,1549,2,541,552,126,130],[2,2,558,561,560,114,130],[2,567,558,581,565,101,132],[3,2,2,599,569,90,133],[3,605,2,616,573,80,133],[3,1225,2,628,576,75,132],[3,1857,2,637,579,72,127],[3,2,585,637,578,74,123],[3,643,585,629,574,83,117]]},"aura":{"size":1024,"sheets":["aura-00.webp","aura-01.webp","aura-02.webp","aura-03.webp"],"frames":[[0,2,2,756,751,135,138],[0,762,2,766,761,129,134],[0,1532,2,775,772,125,128],[0,2,778,781,776,122,125],[0,787,778,786,786,119,120],[0,1577,778,793,795,116,116],[1,2,2,800,803,112,111],[1,806,2,805,808,111,109],[1,1615,2,803,807,113,109],[1,2,814,799,798,117,113],[1,805,814,779,766,125,130],[1,1588,814,754,749,135,138],[2,2,2,756,751,135,138],[2,762,2,760,755,133,136],[2,1526,2,768,766,129,131],[2,2,772,778,776,123,125],[2,784,772,786,786,119,120],[2,1574,772,793,795,116,116],[3,2,2,800,803,112,111],[3,806,2,805,808,111,109],[3,1615,2,803,807,113,109],[3,2,814,799,798,117,113],[3,805,814,779,761,125,133],[3,1588,814,754,749,135,138]]},"leftQuick":{"size":1024,"sheets":["leftquick-00.webp","leftquick-01.webp","leftquick-02.webp","leftquick-03.webp","leftquick-04.webp","leftquick-05.webp"],"frames":[[0,2,2,373,637,121,287],[0,379,2,360,643,119,281],[0,743,2,363,651,114,273],[0,1110,2,377,658,100,266],[1,2,2,384,661,93,263],[1,390,2,375,657,102,267],[1,769,2,378,637,118,287],[1,1151,2,462,591,118,333],[2,2,2,546,511,120,413],[2,552,2,593,445,118,478],[2,1149,2,604,399,120,524],[2,1757,2,604,409,118,514],[3,2,2,596,425,120,498],[3,602,2,592,447,118,476],[3,1198,2,582,464,120,459],[3,1784,2,564,489,120,435],[4,2,2,538,519,120,405],[4,544,2,505,543,121,381],[4,1053,2,483,573,118,351],[4,1540,2,451,599,118,325],[5,2,2,422,615,118,309],[5,428,2,399,627,118,297],[5,831,2,384,634,118,290],[5,1219,2,378,636,118,288]]},"rightQuick":{"size":1024,"sheets":["rightquick-00.webp","rightquick-01.webp","rightquick-02.webp","rightquick-03.webp","rightquick-04.webp","rightquick-05.webp"],"frames":[[0,2,2,376,658,520,265],[0,382,2,365,661,535,262],[0,751,2,380,665,535,258],[0,1135,2,396,668,535,255],[1,2,2,404,669,535,254],[1,410,2,393,668,535,255],[1,807,2,377,658,519,265],[1,1188,2,451,631,445,292],[2,2,2,568,564,328,359],[2,574,2,617,478,280,445],[2,1195,2,630,418,267,505],[2,1829,2,627,430,269,493],[3,2,2,620,451,276,472],[3,626,2,608,480,289,443],[3,1238,2,600,506,296,417],[3,1842,2,557,538,339,385],[4,2,2,561,574,335,349],[4,567,2,525,605,371,318],[4,1096,2,468,623,428,300],[4,1568,2,442,636,454,287],[5,2,2,416,646,480,277],[5,422,2,397,652,499,271],[5,823,2,383,655,513,268],[5,1210,2,378,656,518,267]]},"leftFinal":{"size":1024,"sheets":["leftfinal-00.webp","leftfinal-01.webp","leftfinal-02.webp","leftfinal-03.webp","leftfinal-04.webp","leftfinal-05.webp"],"frames":[[0,2,2,373,637,121,287],[0,379,2,358,645,119,279],[0,741,2,366,653,111,271],[0,1111,2,377,658,100,266],[1,2,2,389,663,88,261],[1,395,2,396,665,81,259],[1,795,2,394,664,83,260],[1,1193,2,386,662,91,262],[2,2,2,360,650,117,274],[2,366,2,442,604,118,320],[2,812,2,526,528,120,396],[2,1342,2,594,452,120,471],[3,2,2,593,363,120,560],[3,599,2,587,347,121,576],[3,1190,2,593,357,120,566],[3,1787,2,603,368,120,555],[4,2,2,602,382,120,541],[4,608,2,604,399,120,524],[4,1216,2,597,427,118,496],[4,1817,2,586,453,121,470],[5,2,2,575,473,122,450],[5,581,2,538,512,122,411],[5,1123,2,486,560,123,362],null]},"rightFinal":{"size":1024,"sheets":["rightfinal-00.webp","rightfinal-01.webp","rightfinal-02.webp","rightfinal-03.webp","rightfinal-04.webp","rightfinal-05.webp"],"frames":[[0,2,2,376,658,520,265],[0,382,2,369,662,535,261],[0,755,2,381,666,535,257],[0,1140,2,396,668,535,255],[1,2,2,410,669,535,254],[1,416,2,418,668,535,255],[1,838,2,415,669,535,254],[1,1257,2,407,669,535,254],[2,2,2,377,664,535,259],[2,383,2,434,640,462,283],[2,821,2,549,588,347,335],[2,1374,2,603,489,294,434],[3,2,2,638,369,258,554],[3,644,2,639,352,257,571],[3,1287,2,639,361,257,562],[3,1930,2,637,376,259,547],[4,2,2,634,398,263,525],[4,640,2,630,418,267,505],[4,1274,2,619,453,277,470],[4,1897,2,612,491,285,432],[5,2,2,572,522,324,400],[5,578,2,526,567,367,355],[5,1108,2,472,613,421,308],null]},"impact":{"size":1024,"sheets":["impact-00.webp","impact-01.webp","impact-02.webp","impact-03.webp","impact-04.webp","impact-05.webp"],"frames":[[0,2,2,189,117,418,752],[0,195,2,361,219,332,657],[0,560,2,568,390,228,493],[0,1132,2,730,539,147,349],[1,2,2,842,633,91,260],[1,848,2,859,681,83,216],[1,1711,2,872,701,77,197],[1,2,707,880,712,73,188],[2,2,2,887,715,69,185],[2,893,2,898,711,63,188],[2,2,721,903,704,61,194],[2,909,721,904,695,60,200],[3,2,2,908,694,58,197],[3,914,2,912,690,56,195],[3,2,700,918,688,53,192],[3,924,700,933,687,46,190],[4,2,2,945,691,40,187],[4,951,2,951,693,37,185],[4,2,699,950,697,38,182],[4,956,699,901,657,62,180],[5,2,2,900,661,64,176],[5,906,2,901,663,64,174],[5,2,669,903,665,61,171],null]}};
const worldTreeArt=new Map();
const worldTreeQuickStart=10.35,worldTreeFinStart=12.77,worldTreeFinalHit=13.27,worldTreeEnd=14.27;
// The source canvas has transparent padding below the visible roots. Anchor the
// last solid root row (about y=1900 of 2048) to the terrain, not the canvas edge.
const worldTreeGroundRatio=1900/2048;
let worldTree=null;
function worldTreeImage(name){
 if(typeof Image==='undefined')return null;
 if(!worldTreeArt.has(name)){const im=new Image();im.src='assets/druid/world-tree/'+name;worldTreeArt.set(name,im);}
 return worldTreeArt.get(name);
}
function worldTreeAssets(){return ['tree.webp','icon.webp',...Object.values(worldTreeAtlas).flatMap(a=>a.sheets)].map(worldTreeImage).filter(Boolean);}
function resetWorldTree(){worldTree=null;}
function worldTreeClamp(v,min,max){return Math.max(min,Math.min(max,v));}
function worldTreeSound(kind){leafSound.play(kind);}
function startWorldTree(cast){
 const ground=druidLinkGround();if(!ground)return false;
 const size=Math.min(500,Math.max(200,p.y-58)),dir=cast.dir||p.dir||1;
 const margin=Math.min(size*.56,ground.w/2);
 const x=worldTreeClamp(p.x+dir*145,ground.x+margin,ground.x+ground.w-margin);
 worldTree={map:p.map,x,y:ground.y,size,dir,age:0,power:druidSummonPower(),nextSpike:.45,nextFlower:.60,flowerSoundAt:-Infinity,spikes:[],flowers:[],bursts:[],quickHits:0,finalHit:false,rootsRisen:false,serial:0};
 Object.assign(cast,{duration:1.1,hit:true,cutin:true,wait:0});
 p.vx=0;worldTreeAssets();
 playUltimateCutin(cast,'assets/druid/awakening/'+(custom.gender==='female'?'female':'male')+'.mp4');
 worldTreeSound('worldTreeGrow');save();return true;
}
function worldTreeTargets(x,top,bottom,half,cap){
 return mobs.filter(m=>{
  if(!m.alive)return false;
  const h=monsterHitHeight(m),hw=monsterHitHalfWidth(m,h);
  return Math.abs(m.x-x)<=half+hw&&m.y>=top&&m.y-h<=bottom;
 }).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).slice(0,cap);
}
function worldTreeHit(t,x,top,bottom,half,cap,mult){
 for(const m of worldTreeTargets(x,top,bottom,half,cap))damageMob(m,'druidWorldTree',Math.sign(m.x-x)||t.dir,t.power*mult,0,false);
}
function worldTreeSpawnSpike(t){
 const targets=worldTreeTargets(t.x,t.y-t.size*.68,t.y+16,t.size*.40,20);
 const m=targets.length?targets[t.serial++%targets.length]:null;
 const x=worldTreeClamp(m?m.x:t.x+(Math.random()-.5)*t.size*.74,16,WORLD-16);
 t.spikes.push({x,y:m?m.y:t.y,age:0,hit:false});
}
function worldTreeSpawnFlower(t){
 const x=worldTreeClamp(t.x+(Math.random()-.5)*t.size*.64,22,WORLD-22);
 t.flowers.push({baseX:x,x,y:t.y-t.size*.73,startY:t.y-t.size*.73,age:0,phase:Math.random()*Math.PI*2,duration:1.65+Math.random()*.45,dead:false});
}
function worldTreeFlowerBurst(t,f){
 if(f.dead)return;f.dead=true;t.bursts.push({x:f.x,y:f.y,age:0});
 const s=t.size/500;
 worldTreeHit(t,f.x,f.y-80*s,f.y+80*s,79*s,5,1.5);
 if(t.age-t.flowerSoundAt>=.08){t.flowerSoundAt=t.age;worldTreeSound('worldTreeFlowerBurst');}
}
function updateWorldTree(dt){
 const t=worldTree;if(!t)return;
 if(p.map!==t.map||p.hp<=0||!isDruid()){resetWorldTree();return;}
 t.age+=Math.max(0,dt);
 // Advance the simulation even during long frames; emissions stop at ten seconds.
 while(t.nextSpike<=9.45&&t.nextSpike<=t.age){worldTreeSpawnSpike(t);t.nextSpike+=1;}
 while(t.nextFlower<=9.60&&t.nextFlower<=t.age){for(let i=0;i<6;i++)worldTreeSpawnFlower(t);t.nextFlower+=1;}
 const s=t.size/500;
 for(const a of t.spikes){
  a.age+=dt;
  if(!a.hit&&a.age>=.45){a.hit=true;worldTreeHit(t,a.x,a.y-150*s,a.y+10,85*s,5,2);worldTreeSound('worldTreeSpike');}
 }
 t.spikes=t.spikes.filter(a=>a.age<1.20);
 for(const f of t.flowers){
  const px=f.x,py=f.y;f.age+=dt;const u=Math.min(1,f.age/f.duration);
  f.x=worldTreeClamp(f.baseX+Math.sin(f.phase+u*2*Math.PI)*32*s*Math.sin(Math.PI*u),12,WORLD-12);
  f.y=f.startY+(t.y-f.startY)*u;
  // Swept overlap avoids tunneling through monsters or platforms.
  const hit=mobs.some(m=>{if(!m.alive)return false;const h=monsterHitHeight(m),hw=monsterHitHalfWidth(m,h),r=22*s;
   return Math.min(px,f.x)<=m.x+hw+r&&Math.max(px,f.x)>=m.x-hw-r&&Math.max(py,f.y)>=m.y-h-r&&Math.min(py,f.y)<=m.y+r;});
  const ledge=platforms.filter(b=>py<b.y&&f.y>=b.y&&f.x>=b.x&&f.x<=b.x+b.w).sort((a,b)=>a.y-b.y)[0];
  if(ledge)f.y=ledge.y;
  if(hit||ledge||u>=1)worldTreeFlowerBurst(t,f);
 }
 t.flowers=t.flowers.filter(f=>!f.dead);
 for(const b of t.bursts)b.age+=dt;
 t.bursts=t.bursts.filter(b=>b.age<.8);
 if(t.age>=10&&!t.rootsRisen){t.rootsRisen=true;worldTreeSound('worldTreeRootsRise');}
 while(t.quickHits<8&&t.age>=worldTreeQuickStart+t.quickHits*.25+10/48){
  worldTreeHit(t,t.x,t.y-t.size*.42,t.y+15,t.size*.38,12,3.5);
  t.quickHits++;worldTreeSound('worldTreeRootSlam');
 }
 if(!t.finalHit&&t.age>=worldTreeFinalHit){
  t.finalHit=true;worldTreeHit(t,t.x,t.y-t.size*.72,t.y+20,t.size*.56,12,25);worldTreeSound('worldTreeFinal');
 }
 if(t.age>=worldTreeEnd)resetWorldTree();
}
function worldTreeFrame(key,index,x,y,size,alpha=1){
 const a=worldTreeAtlas[key],f=a.frames[worldTreeClamp(Math.floor(index),0,23)];if(!f)return;
 const [sheet,sx,sy,sw,sh,ox,oy]=f,im=worldTreeImage(a.sheets[sheet]);if(!im?.complete||!im.naturalWidth)return;
 const k=size/a.size;ctx.save();ctx.globalAlpha*=worldTreeClamp(alpha,0,1);
 ctx.drawImage(im,sx,sy,sw,sh,x+ox*k,y+oy*k,sw*k,sh*k);ctx.restore();
}
function drawWorldTreeBack(){
 const t=worldTree;if(!t)return;
 const grow=1-Math.pow(1-Math.min(1,t.age/.70),3),h=t.size*grow;
 const fade=worldTreeClamp((worldTreeEnd-t.age)/.78,0,1);
 if(t.age<10){
  const z=h*1.22;
  worldTreeFrame('aura',Math.floor(t.age*12)%24,t.x-z/2,t.y-h*.5-z*.5,z,Math.min(1,t.age/.6,(10-t.age)/.4));
 }
 const im=worldTreeImage('tree.webp');
 if(im?.complete&&im.naturalWidth&&h>0){ctx.save();ctx.globalAlpha*=fade;ctx.drawImage(im,t.x-h*.5,t.y-h*worldTreeGroundRatio,h,h);ctx.restore();}
}
function drawWorldTreeFront(){
 const t=worldTree;if(!t)return;const s=t.size/500;
 for(const a of t.spikes){const z=210*s;worldTreeFrame('spike',a.age*20,a.x-z/2,a.y-z*.90,z);}
 for(const f of t.flowers){const z=69*s;worldTreeFrame('flower',Math.floor(f.age*12)%24,f.x-z/2,f.y-z/2,z);}
 for(const b of t.bursts){const z=155*s;worldTreeFrame('impact',b.age*30,b.x-z/2,b.y-z*.70,z,.92);}
 if(t.age>=10){
  const rise=worldTreeClamp((t.age-10)/.35,0,1),size=t.size*1.35*rise;
  if(size>0)for(const [side,px,sign,phase] of [['left',280,-1,0],['right',743,1,.25]]){
   const since=t.age-worldTreeQuickStart-phase,fin=t.age>=worldTreeFinStart;
   const frame=fin?(t.age-worldTreeFinStart)*24:since<0||since>=2?0:(since%.5)*48;
   const x=t.x+sign*t.size*.40-size*px/1024,y=t.y-size*970/1024;
   worldTreeFrame(side+(fin?'Final':'Quick'),frame,x,y,size);
  }
 }
 if(t.finalHit){const z=t.size*1.22;worldTreeFrame('impact',(t.age-worldTreeFinalHit)*24,t.x-z/2,t.y-z*840/1024,z);}
}
