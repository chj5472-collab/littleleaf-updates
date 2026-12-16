const yokaiEffectScale=2;
// 요괴술사: orb poses, the fox greeting, and three shared-target ghostflames.
// Frame metadata is packaged separately so the desktop file:// build needs no fetch.
const yokaiImages = new Map();
const yokaiVolleys = new Set();
const yokaiImpacts = [];
let yokaiIdleTime = 0;
let yokaiGeneration = 0;

function yokaiGender(gender = custom.gender) { return gender === 'female' ? 'female' : 'male'; }
function yokaiMotionName(motion) {
 return ({fireball:'forward', magicBolt:'forward', forwardCast:'forward',
  frostNova:'ice', iceShield:'ice'})[motion] || motion;
}
function yokaiClip(motion, gender = custom.gender) {
 return YOKAI_ART.clips[yokaiGender(gender) + '-' + yokaiMotionName(motion)] || null;
}
function yokaiImage(id) {
 const definition = YOKAI_ART.textures[id] || YOKAI_ART.portraits?.[id];
 if (!definition || typeof Image === 'undefined') return null;
 if (!yokaiImages.has(id)) {
  const image = new Image();
  image.src = definition.src;
  yokaiImages.set(id, image);
 }
 return yokaiImages.get(id);
}
function yokaiAppearanceImage(view, gender = custom.gender) {
 return yokaiImage(yokaiClip(view, gender)?.imageId);
}
function yokaiEntryImages() {
 return [...Object.keys(YOKAI_ART.textures), ...Object.keys(YOKAI_ART.portraits || {})]
  .map(yokaiImage).filter(Boolean);
}
function yokaiSequenceDuration(sequence) {
 return sequence?.durationMs || sequence?.frames?.reduce((sum, frame) => sum + frame.durationMs, 0) || 1;
}
function yokaiFrameAt(sequence, elapsedMs, loop = false) {
 if (!sequence?.frames?.length) return 0;
 let elapsed = Math.max(0, Number(elapsedMs) || 0);
 if (loop) elapsed %= yokaiSequenceDuration(sequence);
 let end = 0;
 for (let i = 0; i < sequence.frames.length; i++) {
  end += sequence.frames[i].durationMs;
  if (elapsed < end - 1e-7) return i;
 }
 return sequence.frames.length - 1;
}
function yokaiFrame(sequence, index) {
 return sequence?.frames[Math.min(sequence.frames.length - 1, Math.max(0, index))] || null;
}

// Foot anchors are local to each crop. The player's outer field transform applies 85% once.
function paintYokaiSequence(g, sequence, index, displayHeight, opacity = 1, useFeet = true) {
 const frame = yokaiFrame(sequence, index), image = sequence && yokaiImage(sequence.imageId);
 if (!frame || !image?.complete || !image.naturalWidth) return false;
 const rect = frame.sourceRect;
 const anchor = (useFeet && frame.footAnchor) || frame.anchor || {x:rect.w / 2, y:rect.h / 2};
 const unit = displayHeight / (frame.referenceHeight || sequence.referenceHeight || rect.h);
 g.save();
 g.imageSmoothingEnabled = false;
 g.globalAlpha *= opacity * (sequence.opacity ?? 1);
 g.drawImage(image, rect.x, rect.y, rect.w, rect.h,
  -anchor.x * unit, -anchor.y * unit, rect.w * unit, rect.h * unit);
 g.restore();
 return true;
}

function resetYokaiState() {
 samgwiCast=null;inkSpirits.length=0;crow=null;goblin=null;goblinClones.length=0;summonBursts.length=0;
 kamaitachiPack.length=0;
 if(fox){fox.cast=null;fox.shots=[];}
 yokaiIdleTime = 0;
 yokaiGeneration++;
 for (const group of yokaiVolleys) {
  group.cancelled = true;
  for (const flame of group.members) { flame.life = 0; flame.finished = true; }
  group.members.clear();
 }
 yokaiVolleys.clear();
 yokaiImpacts.length = 0;
}
function updateYokaiIdle(dt) {
 if (!isYokai() || p.hp <= 0 || action || p.vx || p.vy || adventurerLandingTime > 0 ||
  time < playerHitFlashUntil || (typeof adventurerHitTime !== 'undefined' && adventurerHitTime > 0)) {
  yokaiIdleTime = 0;
  return;
 }
 const delay = (YOKAI_ART.runtimeIdleDelayMs || 5000) / 1000;
 const length = yokaiSequenceDuration(yokaiClip('idle')) / 1000;
 const period = delay + length, before = yokaiIdleTime, next = before + Math.max(0, dt);
 // One greeting per complete idle cycle, including an update that crosses the whole greeting.
 if (Math.floor((next - delay) / period) > Math.floor((before - delay) / period)) leafSound.play('yokaiFox');
 yokaiIdleTime = next % period;
}
function yokaiPose(walk = 0, pose = null) {
 if (pose) {
  const motion = pose.yokaiBasic ? 'basic' : yokaiMotionName(pose.kind);
  const clip = yokaiClip(motion) || yokaiClip('side');
  const elapsed = Math.max(0, pose.elapsed || 0) * yokaiSequenceDuration(clip) / Math.max(.001, pose.duration || .42);
  return {clip, motion, frame:yokaiFrameAt(clip, elapsed), idle:false, elapsed};
 }
 if (p.vy || adventurerLandingTime > 0) {
  const frame = adventurerLandingTime > 0 ? (adventurerLandingTime > .05 ? 6 : 7) :
   p.vy < -610 ? 0 : p.vy < -540 ? 1 : p.vy < -300 ? 2 : p.vy < -80 ? 3 : p.vy < 160 ? 4 : 5;
  return {clip:yokaiClip('jump'), motion:'jump', frame, idle:false, elapsed:0};
 }
 if (walk) {
  const clip = yokaiClip('walk'), elapsed = Math.abs(walk) / 12 * 1000;
  return {clip, motion:'walk', frame:yokaiFrameAt(clip, elapsed, true), idle:false, elapsed};
 }
 const elapsed = yokaiIdleTime * 1000 - (YOKAI_ART.runtimeIdleDelayMs || 5000);
 if (elapsed >= 0) {
  const clip = yokaiClip('idle');
  return {clip, motion:'idle', frame:yokaiFrameAt(clip, elapsed), idle:true, elapsed};
 }
 return {clip:yokaiClip('side'), motion:'side', frame:0, idle:false, elapsed:0};
}
function yokaiLocalAnchor(sequence, index, name, displayHeight) {
 const frame = yokaiFrame(sequence, index);
 if (!frame) return {x:0, y:-displayHeight * .55};
 const foot = frame.footAnchor || frame.anchor;
 const anchor = frame[name] || frame.orbAnchor || {x:foot.x, y:foot.y - (frame.referenceHeight || sequence.referenceHeight) * .55};
 const unit = displayHeight / (frame.referenceHeight || sequence.referenceHeight);
 return {x:(anchor.x - foot.x) * unit, y:(anchor.y - foot.y) * unit};
}
function drawYokaiCharge(g, state, height) {
 if (state.motion !== 'basic' || state.frame < 6 || state.frame > 9) return;
 const sequence = YOKAI_ART.effects.orbCharge, frame = yokaiFrame(state.clip, state.frame);
 if (!sequence || !frame) return;
 const local = yokaiLocalAnchor(state.clip, state.frame, 'orbAnchor', height);
 const diameter = frame.orbDiameter ? frame.orbDiameter * height / (frame.referenceHeight || state.clip.referenceHeight) : height * .14;
 const elapsed = Math.max(0, state.elapsed - state.clip.frames.slice(0, 6).reduce((sum, f) => sum + f.durationMs, 0));
 g.save();
 // This approved effect includes an orb core: lighten the painted orb instead of covering its charged frame.
 g.globalCompositeOperation = 'screen';
 g.translate(local.x, local.y);
 paintYokaiSequence(g, sequence, yokaiFrameAt(sequence, elapsed), diameter*yokaiEffectScale, .9, false);
 g.restore();
}
function drawFieldYokai(g, x, y, scale, walk = 0, pose = null) {
 if (!isYokai()) return false;
 const state = yokaiPose(walk, pose), height = (YOKAI_ART.displayHeight || 124) * scale / .85;
 g.save();
 g.translate(x, y);
 g.scale(pose?.dir ?? p.dir, 1);
 if(pose?.inkScroll&&inkFrame(g,yokaiGender()==='female'?1:0,Math.min(7,Math.floor(pose.elapsed/.1)),-height*.50,-height*1.08,height*1.13,height*1.13)){g.restore();return true;}
 if(pose?.kind==='nightParade'){
  const sheet=paradeImage(yokaiGender());
  if(sheet.naturalWidth){const i=[.28,.55,.9,1.5,2.1,7.61,8.34].filter(t=>pose.elapsed>=t).length;
   g.drawImage(sheet,i%4*230,Math.floor(i/4)*230,230,230,-height*.5,-height,height,height);g.restore();return true;}
 }
 if(samgwiCast&&pose?.kind==='samgwi'){
  const t=samgwiCast.t,end=samgwiCast.burst;
  const clip=yokaiClip(end==null?'forward':'punch');
  const frame=end==null?Math.min(5,Math.floor(t*10)):Math.min(7,4+Math.floor((t-end)*7));
  paintYokaiSequence(g,clip,frame,height);g.restore();return true;
 }
 const casting=pose?.talismanThrow;
 const unit=height/140;
 if(!casting||!drawTalisman(g,yokaiGender()+'-throw',pose.elapsed/.06,-105*unit,-183*unit,220*unit,200*unit))
  paintYokaiSequence(g, state.clip, state.frame, height);
 drawYokaiCharge(g, state, height);
 g.restore();
 // Keep this character selected while the preload is still resolving.
 return true;
}
function drawYokaiFront(g, x, y, scale) {
 if (!isYokai()) return false;
 g.save();
 g.translate(x, y);
 paintYokaiSequence(g, yokaiClip('front'), 0, (YOKAI_ART.displayHeight || 124) * scale / .85);
 g.restore();
 return true;
}
function yokaiAnchorOrigin(motion, index, direction, world = true, gender = custom.gender, name = 'orbAnchor') {
 const height = (YOKAI_ART.displayHeight || 124) * (world ? fieldArtScale.player : 1);
 const local = yokaiLocalAnchor(yokaiClip(motion, gender), index, name, height);
 return {x:p.x + direction * local.x, y:p.y + local.y};
}
function yokaiBasicFrame(frame) { return Math.min(11, Math.max(0, Math.floor(frame * 12 / 6))); }
function yokaiBasicGem(frame, female) {
 const point = yokaiLocalAnchor(yokaiClip('basic', female ? 'female' : 'male'), yokaiBasicFrame(frame), 'orbAnchor', 124);
 return [point.x, -point.y];
}
function yokaiCastOrigin(direction, frame = 4) { return yokaiAnchorOrigin('forward', frame, direction); }
function yokaiMeteorOrigin(pose) {
 const clip = yokaiClip('meteor');
 const index = yokaiFrameAt(clip, (pose.elapsed || 0) * yokaiSequenceDuration(clip) / Math.max(.001, pose.duration));
 // Meteor sigils already render inside drawPlayerArt's scale transform.
 return yokaiAnchorOrigin('meteor', index, pose.dir, false);
}
function yokaiRockOrigin(direction) { return yokaiAnchorOrigin('rock', 4, direction, true, custom.gender, 'projectileAnchor'); }

function yokaiBasicHitPower(power, interval, duration = .72) {
 const seconds = Number.isFinite(interval) && interval > 0 ? Math.max(.05, interval) : .48;
 // The longer hand/orb animation has the same sustained damage as the equipped orb.
 return Math.max(0, Number(power) || 0) * Math.max(seconds, duration) / seconds / 3;
}
function startYokaiAttack(a) {
 if (!isYokai() || p.equipment?.weapon !== 'orb' || a?.kind !== 'basic') return false;
 const clip = yokaiClip('basic'), duration = yokaiSequenceDuration(clip) / 1000;
 const emitFrame = Math.min(clip.frames.length - 1, Math.max(0, Math.floor(clip.emitFrame ?? 8)));
 const emissionAt = clip.frames.slice(0, emitFrame).reduce((sum, frame) => sum + frame.durationMs, 0) / 1000;
 const range = equippedWeapon()?.range;
 Object.assign(a, {yokaiBasic:true, hit:true, duration, emissionAt, yokaiFired:false,
  yokaiGeneration, yokaiMap:p.map, yokaiOwner:p, yokaiGender:yokaiGender(), yokaiEmitFrame:emitFrame,
  yokaiRange:Number.isFinite(range) && range > 0 ? range : 720,
  yokaiAmount:yokaiBasicHitPower(damage('basic'), attackInterval(), duration)});
 yokaiIdleTime = 0;
 leafSound.play('yokaiCharge');
 return true;
}
function yokaiLiveTarget(target) { return !!target && target.alive && (target.hp == null || target.hp > 0); }
function yokaiBoss(target) { return !!(target.king || target.boss || target.isBoss); }
function yokaiChooseTarget(group) {
 let chosen = null, bestDistance = Infinity, boss = false;
 for (const monster of mobs) {
  if (!yokaiLiveTarget(monster)) continue;
  const distance = Math.hypot(monster.x - group.origin.x, monster.y - group.origin.y);
  if (distance > group.range) continue;
  const isBoss = yokaiBoss(monster);
  if (!chosen || (isBoss && !boss) || (isBoss === boss && distance < bestDistance)) {
   chosen = monster; bestDistance = distance; boss = isBoss;
  }
 }
 return chosen;
}
function yokaiResolveTarget(group) {
 if (group.cancelled) return null;
 if (yokaiLiveTarget(group.target) && mobs.includes(group.target)) return group.target;
 const next = yokaiChooseTarget(group);
 if (next !== group.target) {
  group.target = next;
  group.revision++;
  // Retarget the complete surviving volley together, even before each flame's next update.
  for (const flame of group.members) flame.target = next;
 }
 return next;
}
function yokaiAim(target) { return {x:target.x, y:target.y - monsterHitHeight(target) * .52}; }
function yokaiPlanCurve(flame, target) {
 const end = target ? yokaiAim(target) : {x:flame.group.origin.x + flame.dir * flame.group.range, y:flame.group.release.y};
 const dx = end.x - flame.x, dy = end.y - flame.y, distance = Math.max(1, Math.hypot(dx, dy));
 const axis = {x:dx / distance, y:dy / distance};
 const normal = {x:-axis.y * (Math.sign(axis.x) || 1), y:Math.abs(axis.x)};
 const arc = Math.min(142, Math.max(44, distance * .24));
 const firstBend = flame.lane === 0 ? -arc * .4 : arc * flame.lane;
 const secondBend = flame.lane === 0 ? arc * .4 : arc * flame.lane;
 let first = {x:flame.x + dx * .26 + normal.x * firstBend,
  y:flame.y + dy * .26 + normal.y * firstBend};
 if (flame.curve && Math.hypot(flame.vx, flame.vy) > .01) {
  const speed = Math.hypot(flame.vx, flame.vy), reach = Math.min(100, distance * .28);
  // A new curve begins at the current position and keeps the incoming tangent.
  first = {x:flame.x + flame.vx / speed * reach, y:flame.y + flame.vy / speed * reach};
 }
 flame.curve = {start:{x:flame.x, y:flame.y}, first, axis, normal, distance, secondBend,
  elapsed:0, duration:Math.max(.22, Math.min(1.25, distance / 820 + .13)), end};
 flame.revision = flame.group.revision;
}
function advanceYokaiAttack(a) {
 if (!a?.yokaiBasic || a.yokaiFired || a.yokaiGeneration !== yokaiGeneration ||
  a.yokaiMap !== p.map || a.yokaiOwner !== p || !isYokai() || p.hp <= 0 || (a.elapsed || 0) + 1e-7 < a.emissionAt) return;
 a.yokaiFired = true;
 const release = yokaiAnchorOrigin('basic', a.yokaiEmitFrame, a.dir, true, a.yokaiGender);
 const group = {origin:{x:p.x, y:p.y}, release, range:a.yokaiRange, dir:a.dir,
  map:p.map, owner:p, generation:yokaiGeneration, target:null, revision:0, cancelled:false, members:new Set()};
 group.target = yokaiChooseTarget(group);
 yokaiVolleys.add(group);
 for (const lane of [-1, 0, 1]) {
  const flame = {kind:'yokaiFlame', x:release.x, y:release.y, vx:a.dir * 820, vy:0,
   dir:a.dir, lane, amount:a.yokaiAmount, life:3, startLife:3, age:0, finished:false,
   group, target:group.target, revision:group.revision, trail:[], trailAt:0};
  group.members.add(flame);
  yokaiPlanCurve(flame, group.target);
  projectiles.push(flame);
 }
 leafSound.play('yokaiLaunch');
}
function finishYokaiProjectile(flame) {
 if (flame.finished) return;
 flame.finished = true;
 flame.life = 0;
 flame.group.members.delete(flame);
 if (!flame.group.members.size) yokaiVolleys.delete(flame.group);
}
function hitYokaiTarget(flame, target) {
 if (flame.finished || !yokaiLiveTarget(target)) return;
 const point = yokaiAim(target), group = flame.group;
 finishYokaiProjectile(flame);
 yokaiImpacts.push({x:point.x, y:point.y, age:0,
  life:yokaiSequenceDuration(YOKAI_ART.effects.impact) / 1000, map:p.map, owner:p, generation:yokaiGeneration});
 damageMob(target, 'basic', Math.sign(flame.vx) || flame.dir, flame.amount, 0, true);
 leafSound.play('yokaiImpact');
 if (!group.cancelled && group.members.size) yokaiResolveTarget(group);
}
function updateYokaiProjectile(flame, dt) {
 if (flame.finished || flame.life <= 0) { finishYokaiProjectile(flame); return; }
 const group = flame.group;
 if (!isYokai() || p.hp <= 0 || group.cancelled || group.map !== p.map || group.owner !== p || group.generation !== yokaiGeneration) {
  finishYokaiProjectile(flame); return;
 }
 let remaining = Math.min(Math.max(0, Number(dt) || 0), flame.life);
 // Follow the actual curve when a slow frame spans a large distance; never test a chord through unrelated mobs.
 do {
  const target = yokaiResolveTarget(group);
  flame.target = target;
  if (flame.revision !== group.revision) yokaiPlanCurve(flame, target);
  if (remaining <= 0) break;
  const step = Math.min(1 / 60, remaining), oldX = flame.x, oldY = flame.y, curve = flame.curve;
  flame.age += step;
  flame.life -= step;
  curve.elapsed += step;
  const t = Math.min(1, curve.elapsed / curve.duration), s = 1 - t;
  const end = target ? yokaiAim(target) : curve.end;
  const second = {x:end.x - curve.axis.x * curve.distance * .26 + curve.normal.x * curve.secondBend,
   y:end.y - curve.axis.y * curve.distance * .26 + curve.normal.y * curve.secondBend};
  flame.x = s * s * s * curve.start.x + 3 * s * s * t * curve.first.x + 3 * s * t * t * second.x + t * t * t * end.x;
  flame.y = s * s * s * curve.start.y + 3 * s * s * t * curve.first.y + 3 * s * t * t * second.y + t * t * t * end.y;
  flame.vx = (flame.x - oldX) / step;
  flame.vy = (flame.y - oldY) / step;
  if (flame.age >= flame.trailAt) {
   flame.trail.push({x:oldX, y:oldY});
   if (flame.trail.length > 7) flame.trail.shift();
   flame.trailAt = flame.age + .025;
  }
  if (target && yokaiLiveTarget(target) && segmentCrossesMonster(target, oldX, oldY, flame.x, flame.y, 5, 5)) {
   hitYokaiTarget(flame, target); return;
  }
  if (t >= 1 || flame.life <= 1e-7) { finishYokaiProjectile(flame); return; }
  remaining -= step;
 } while (remaining > 1e-9);
}
function maintainYokai(unit,id,dt){
 if(!unit||unit.owner!==p||unit.slot!==activeCharacterSlot||unit.map!==p.map||p.hp<=0)return;
 unit.upkeepTime=(unit.upkeepTime||0)+dt;
 const cost=JOB_SKILLS[id].upkeep;
 while(unit.upkeepTime>=1-1e-9){
  if(p.mp<cost){dismissYokai(id);return;}
  p.mp-=cost;unit.upkeepTime-=1;
 }
}
function updateYokaiEffects(dt) {
 if(isYokai()){
  maintainYokai(fox,'foxSummon',dt);
  maintainYokai(goblin,'goblinSummon',dt);
  maintainYokai(crow,'crowSummon',dt);
 }
 updateInk(dt);updateSamgwi(dt);
 if(!samgwiCast){updateGoblin(dt);updateCrow(dt);updateFox(dt);}
 updateKamaitachi(dt);
 if (!isYokai() || p.hp <= 0) {
  if (yokaiVolleys.size || yokaiImpacts.length || yokaiIdleTime) resetYokaiState();
  return;
 }
 for (const group of yokaiVolleys) {
  if (group.map === p.map && group.owner === p && group.generation === yokaiGeneration) continue;
  group.cancelled = true;
  for (const flame of [...group.members]) finishYokaiProjectile(flame);
 }
 for (let i = yokaiImpacts.length - 1; i >= 0; i--) {
  const effect = yokaiImpacts[i];
  effect.age += Math.max(0, dt);
  if (effect.age >= effect.life || effect.map !== p.map || effect.owner !== p || effect.generation !== yokaiGeneration) yokaiImpacts.splice(i, 1);
 }
}
function drawYokaiProjectile(flame) {
 if (flame.finished || flame.life <= 0) return;
 const sequence = YOKAI_ART.effects.ghostflame;
 ctx.save();
 if (flame.trail.length > 1) {
  ctx.strokeStyle = flame.lane === 0 ? 'rgba(184,140,255,.35)' : 'rgba(90,239,239,.32)';
  ctx.lineWidth = 2*yokaiEffectScale;
  ctx.beginPath();
  ctx.moveTo(flame.trail[0].x, flame.trail[0].y);
  for (let i = 1; i < flame.trail.length; i++) ctx.lineTo(flame.trail[i].x, flame.trail[i].y);
  ctx.lineTo(flame.x, flame.y);
  ctx.stroke();
 }
 ctx.translate(flame.x, flame.y);
 ctx.rotate(Math.atan2(flame.vy, flame.vx));
 const emptyFade = flame.target ? 1 : Math.min(1, (flame.curve.duration - flame.curve.elapsed) / .12);
 paintYokaiSequence(ctx, sequence, yokaiFrameAt(sequence, flame.age * 1000, true), (sequence?.displayHeight || 28)*yokaiEffectScale,
  Math.max(0, Math.min(1, flame.life / .12, emptyFade)), false);
 ctx.restore();
}
function drawYokaiEffects() {
 if(action?.kind==='nightParade')drawNightParade(action);
 drawSummonBursts();
 if(samgwiCast)drawSamgwi();else{drawGoblin();drawCrow();drawFox();}
 drawKamaitachi();drawInk();
 const sequence = YOKAI_ART.effects.impact;
 for (const effect of yokaiImpacts) {
  ctx.save();
  ctx.translate(effect.x, effect.y);
  paintYokaiSequence(ctx, sequence, yokaiFrameAt(sequence, effect.age * 1000), (sequence?.displayHeight || 42)*yokaiEffectScale, 1, false);
  ctx.restore();
 }
}

let fox = null;
let foxAtlas;
function gatherFox() {
 Object.assign(fox,{x:Math.max(18,Math.min(WORLD-18,p.x+p.dir*46)),y:p.y,dir:p.dir,vy:0,
  cast:null,needsBasic:true,swing:0,target:null,wait:.25,row:0,frame:3,map:p.map});
}
function castFoxCommand(id) {
 if(id==='foxGather'&&!fox&&!goblin&&!crow){msg('먼저 소환수를 불러 주세요.');return false;}
 if(id==='foxGather'&&crow)gatherCrow();
 if(id==='foxGather'&&goblin)gatherGoblin();
 if(id==='foxSummon')fox ??= {owner:p,slot:activeCharacterSlot,age:0,shots:[],nextSkill:0,ready:[0,0,0]};
 if(fox)gatherFox();
 if(id==='foxSummon')summonBurst(20,fox.x,fox.y);
 p.mp-=JOB_SKILLS[id].mp;
 jobCooldowns[id]=JOB_SKILLS[id].cd;
 leafSound.play('yokaiFox');
 return true;
}
function updateFox(dt) {
 if(fox&&(!isYokai()||p.hp<=0||fox.owner!==p||fox.slot!==activeCharacterSlot))fox=null;
 const bar=typeof document==='undefined'?null:document.getElementById?.('foxBar');
 if(bar)bar.hidden=!fox;
 if(!fox)return;
 if(fox.map!==p.map||Math.abs(fox.x-p.x)>850)gatherFox();
 fox.age+=dt;
 updateFoxShots(dt);
 if(bar?.querySelectorAll)for(const button of bar.querySelectorAll("button[data-fox]")){
  const i=Number(button.dataset.fox),left=Math.ceil(fox.ready[i]-fox.age);
  const locked=i>=yokaiMoves('foxSummon');
  button.disabled=locked||left>0||!!fox.cast||!!fox.swing||fox.needsBasic;
  button.title=foxMoves[i].name+(locked?' · 구미호 소환 '+yokaiUnlock[i]+'레벨 필요':'');
  button.textContent=locked?'🔒':left>0?String(left):'';
  button.onclick=()=>startFoxMove(i);
 }
 if(fox.cast){advanceFoxMove(dt);return;}
 fox.wait=Math.max(0,fox.wait-dt);
 if(fox.swing>0){
  const previous=fox.swing;
  fox.swing+=dt;
  for(const [at,cue] of [[.13,'foxScratchA'],[.29,'foxScratchB']]){
   if(previous>=at||fox.swing<at)continue;
   leafSound.play(cue);
   const m=fox.target;
   if(yokaiLiveTarget(m)&&Math.abs(m.x-fox.x)<70&&Math.abs(m.y-fox.y)<65)
    damageMob(m,'basic',fox.dir,Math.max(1,Math.round(yokaiSummonPower()*yokaiFactor('foxSummon',80,150))),0,false);
  }
  fox.frame=Math.min(3,Math.floor(fox.swing/.14));
  if(fox.swing>=.56){fox.needsBasic=false;fox.swing=0;fox.wait=.46;}
  return;
 }
 let target=null,nearest=460;
 for(const m of mobs){
  if(!yokaiLiveTarget(m)||Math.abs(m.y-fox.y)>145)continue;
  const distance=Math.hypot(m.x-fox.x,m.y-fox.y);
  if(distance<nearest){nearest=distance;target=m;}
 }
 const dx=(target?target.x:p.x-p.dir*44)-fox.x;
 const dy=(target?target.y:p.y)-fox.y;
 const close=Math.abs(dx)<(target?39:9);
 if(!close)fox.dir=Math.sign(dx);
 if(target&&close&&Math.abs(dy)<45&&!fox.vy&&!fox.wait){
  fox.target=target;fox.dir=Math.sign(dx)||fox.dir;
  if(!fox.needsBasic){
   for(let offset=0;offset<foxMoves.length;offset++){
    const i=(fox.nextSkill+offset)%foxMoves.length;
    if(startFoxMove(i))return;
   }
  }
  fox.swing=.001;fox.row=1;fox.frame=0;return;
 }
 if(!close)fox.x+=fox.dir*Math.min(Math.abs(dx),dt*245);
 if(dy < -35&&Math.abs(dx)<170&&!fox.vy)fox.vy=-660;
 const old=fox.y;
 fox.vy+=1500*dt;fox.y+=fox.vy*dt;
 let floor=GROUND;
 for(const b of platforms)if(fox.x>=b.x&&fox.x<=b.x+b.w&&old<=b.y+1&&fox.y>=b.y&&dy<45)floor=Math.min(floor,b.y);
 if(fox.y>=floor){fox.y=floor;fox.vy=0;}
 fox.row=fox.vy?2:0;
 fox.frame=fox.vy?(fox.vy < -220?1:fox.vy<160?2:3):close?3:Math.floor(fox.age*11)%4;
}
function drawFox(){
 if(!fox)return;
 if(!foxAtlas){foxAtlas=new Image();foxAtlas.src='assets/yokai/fox-motion.webp';}
 if(!foxAtlas.complete||!foxAtlas.naturalWidth)return;
 ctx.save();ctx.translate(fox.x,fox.y);ctx.scale(fox.dir*yokaiEffectScale,yokaiEffectScale);ctx.imageSmoothingEnabled=false;
 if(fox.cast?.i===1){
  const phase=Math.min(1,fox.cast.age/foxMoves[1].duration);
  ctx.translate(0,-24-52*Math.sin(Math.PI*phase));ctx.rotate(phase*Math.PI*2);ctx.translate(0,24);
 }
 ctx.drawImage(foxAtlas,fox.frame*160,fox.row*144,160,144,-32,-57.6,64,57.6);
 ctx.restore();
 drawFoxMagic();
}

const foxMoves=[
 {name:'여우불',icon:'🔥',duration:.82,cooldown:7.5,cues:[.18,.30,.42,.54,.66]},
 {name:'칼날꼬리',icon:'🌪',duration:.72,cooldown:10.5,cues:[.22,.36,.50]},
 {name:'구미옥',icon:'🔮',duration:1.08,cooldown:21,cues:[.88]}
];
function startFoxMove(i){
 const move=foxMoves[i];
 if(!move||i>=yokaiMoves('foxSummon')||!started||menuOpen||!isYokai()||!fox||fox.slot!==activeCharacterSlot||fox.map!==p.map||fox.cast||fox.swing||fox.needsBasic||fox.vy||fox.ready[i]>fox.age)return false;
 fox.nextSkill=(i+1)%foxMoves.length;fox.needsBasic=true;fox.cast={i,age:0};fox.ready[i]=fox.age+move.cooldown;
 fox.row=i===1?2:1;fox.frame=i===1?2:0;
 leafSound.play(i===2?'yokaiCharge':'yokaiFox');
 return true;
}
function foxShot(kind,x,y,vx,vy,power,life){
 fox.shots.push({kind,x,y,vx,vy,power,life,age:0,hits:new Set()});
}
function foxDamage(m,power,dir){
 damageMob(m,'basic',dir,Math.max(1,Math.round(power)),0,false);
}
function advanceFoxMove(dt){
 const cast=fox.cast,move=foxMoves[cast.i],before=cast.age;
 cast.age+=dt;
 for(const [k,t] of move.cues.entries()){
  if(before>=t||cast.age<t)continue;
  const dir=fox.dir,x=fox.x+dir*24,y=fox.y-31,power=yokaiSummonPower();
  if(cast.i===0){
   for(const m of mobs)if(yokaiLiveTarget(m)&&segmentCrossesMonster(m,x,y,x+155*dir,y,4,20))foxDamage(m,power*yokaiFactor('foxSummon',100,200),dir);
   if(k===0)leafSound.play('yokaiLaunch');
  }else if(cast.i===1){
   foxShot('blade',fox.x,fox.y-32-46*Math.sin(Math.PI*t/move.duration),dir*445,65+k*28,power*yokaiFactor('foxSummon',150,250,6),.92);
   leafSound.play(k%2?'foxScratchB':'foxScratchA');
  }else{
   foxShot('orb',x+20*dir,y,dir*365,0,power*yokaiFactor('foxSummon',200,300,11),1.2);leafSound.play('yokaiLaunch');
  }
 }
 if(cast.age>=move.duration){fox.cast=null;fox.wait=.15;}
}
function burstFoxOrb(s){
 leafSound.play('yokaiImpact');
 const targets=mobs.filter(yokaiLiveTarget);
 for(const m of targets)if(Math.hypot(m.x-s.x,yokaiAim(m).y-s.y)<=104)foxDamage(m,s.power,Math.sign(s.vx));
 foxShot('flash',s.x,s.y,0,0,0,.32);
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  foxShot('wisp',s.x,s.y,215*Math.cos(a),215*Math.sin(a),yokaiSummonPower()*yokaiFactor('foxSummon',80,150,11),Infinity);
  fox.shots[fox.shots.length-1].target=targets[i%targets.length];
 }
}
function updateFoxShots(dt){
 for(const s of fox.shots.slice()){
  const ox=s.x,oy=s.y;s.age+=dt;s.life-=dt;
  if(s.kind==='flash')continue;
  if(s.kind==='wisp'&&s.age>.18){
   if(!yokaiLiveTarget(s.target)||!mobs.includes(s.target)){
    s.target=null;
    let closest=Infinity;
    for(const candidate of mobs){
     if(!yokaiLiveTarget(candidate))continue;
     const aim=yokaiAim(candidate),distance=Math.hypot(aim.x-s.x,aim.y-s.y);
     if(distance<closest){closest=distance;s.target=candidate;}
    }
   }
   if(s.target){
    const aim=yokaiAim(s.target),angle=Math.atan2(aim.y-s.y,aim.x-s.x);
    s.vx=325*Math.cos(angle);s.vy=325*Math.sin(angle);
   }else{s.vx=0;s.vy=0;}
  }
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  for(const m of mobs){
   if(!yokaiLiveTarget(m)||s.hits.has(m)||(s.kind==='wisp'&&(s.age<.18||s.target!==m)))continue;
   const pad=s.kind==='orb'?20:s.kind==='blade'?12:6;
   if(!segmentCrossesMonster(m,ox,oy,s.x,s.y,pad,pad))continue;
   if(s.kind==='orb'){s.life=0;break;}
   foxDamage(m,s.power,Math.sign(s.vx)||1);s.hits.add(m);
   if(s.kind==='wisp'){s.life=0;break;}
  }
  if(s.kind==='orb'&&s.life<=0)burstFoxOrb(s);
 }
 fox.shots=fox.shots.filter(s=>s.life>0);
}
let foxMagicAtlas;
function drawFoxMagic(){
 if(!fox.cast&&!fox.shots.length)return;
 if(!foxMagicAtlas){foxMagicAtlas=new Image();foxMagicAtlas.src='assets/yokai/fox-magic.webp';}
 if(!foxMagicAtlas.complete||!foxMagicAtlas.naturalWidth)return;
 function frame(row,col,x,y,w,h,angle=0,anchor=.5){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(yokaiEffectScale,yokaiEffectScale);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(foxMagicAtlas,144*col,144*row,144,144,-w*anchor,-h/2,w,h);ctx.restore();
 }
 const cast=fox.cast,x=fox.x+24*fox.dir,y=fox.y-31;
 if(cast?.i===0&&cast.age>.10){
  const col=cast.age<.18?0:cast.age>.69?4:1+Math.floor(cast.age*16)%3;
  ctx.save();ctx.translate(x,y);ctx.scale(fox.dir,1);frame(0,col,0,0,174,80,0,.06);ctx.restore();
 }
 if(cast?.i===2&&cast.age<.88)frame(2,Math.min(4,Math.floor(cast.age/.176)),x+20*fox.dir,y,80,80,cast.age*.65);
 for(const s of fox.shots){
  const pulse=Math.floor(s.age*15)%3,angle=Math.atan2(s.vy,s.vx);
  if(s.kind==='blade')frame(1,2+pulse,s.x,s.y,68,60,angle);
  else if(s.kind==='orb')frame(2,4,s.x,s.y,78,78,s.age*2);
  else if(s.kind==='flash'){
   ctx.save();ctx.globalAlpha*=Math.min(1,s.life/.08);
   frame(3,Math.min(4,Math.floor(s.age/.064)),s.x,s.y,225,225);ctx.restore();
  }else if(s.kind==='wisp')frame(4,2+pulse,s.x,s.y,35,27,angle,.72);
 }
}

const kamaitachiPack=[];
const talismanSheets=new Map();
const talismanColors=['black','white','brown'];
function drawTalisman(g,name,frame,x,y,width,height,count=8){
 let image=talismanSheets.get(name);
 if(!image){image=new Image();image.src='assets/yokai/talismans/'+name+'.png';talismanSheets.set(name,image);}
 if(!image.naturalWidth)return false;
 const cell=image.naturalWidth/count;
 g.drawImage(image,Math.min(count-1,Math.max(0,Math.floor(frame)))*cell,0,cell,image.naturalHeight,x,y,width,height);
 return true;
}
function yokaiSummonPower(){return basicPower();}
function yokaiCompanionCount(){
 const companions=[fox,goblin,crow].filter(s=>s&&s.owner===p&&s.slot===activeCharacterSlot&&s.map===p.map);
 return companions.length;
}
function assignWeasels(){
 const living=mobs.filter(yokaiLiveTarget);
 const boss=living.filter(yokaiBoss).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 const count=new Map();
 for(const w of kamaitachiPack){
  if(w.remaining<=0)continue;
  let next=boss||w.target;
  if(!boss&&!living.includes(next)){
   next=living.slice().sort((a,b)=>(count.get(a)||0)-(count.get(b)||0)||Math.abs(a.x-w.x)-Math.abs(b.x-w.x))[0];
  }
  if(next!==w.target){w.target=next;if(next&&w.phase==='attack'&&w.remaining){w.phase='fly';w.clock=0;}}
  if(next){count.set(next,(count.get(next)||0)+1);}
 }
}
function castKamaitachi(){
 if(!mobs.some(yokaiLiveTarget)){msg('주변에 공격할 몬스터가 없어요.');return false;}
 const def=JOB_SKILLS.kamaitachi;
 p.mp-=def.mp;jobCooldowns.kamaitachi=def.cd;
 action={kind:'forwardCast',dir:p.dir,elapsed:0,duration:.48,hit:true,talismanThrow:true};
 for(let i=0;i<3;i++)kamaitachiPack.push({color:i,dir:p.dir,x:p.x+24*p.dir,y:p.y-62,phase:'hold',clock:-i*.035,remaining:5,until:0,impact:0,map:p.map,owner:p,slot:activeCharacterSlot});
 assignWeasels();leafSound.play('weaselWind');return true;
}
function updateKamaitachi(dt){
 if(!kamaitachiPack.length)return;
 const first=kamaitachiPack[0];
 if(!isYokai()||p.hp<=0||p.map!==first.map||p!==first.owner||activeCharacterSlot!==first.slot){kamaitachiPack.length=0;return;}
 assignWeasels();
 let struck=false;
 for(const w of kamaitachiPack){
  w.clock+=dt;w.impact=Math.max(0,w.impact-dt);
  if(w.phase==='hold'){if(w.clock>=.24){w.phase='paper';w.clock=0;}continue;}
  if(w.phase==='paper'){
   w.x+=w.dir*245*dt;w.y+=(w.color-1)*78*dt;
   if(w.clock>=.34){w.phase='smoke';w.clock=0;leafSound.play('talismanPop');}continue;
  }
  if(w.phase==='smoke'){if(w.clock>=.22){w.phase='emerge';w.clock=0;}continue;}
  if(w.phase==='emerge'){w.x+=w.dir*67*dt;if(w.clock>=.32){w.phase='fly';w.clock=0;}continue;}
  if(!w.target)continue;
  const dx=w.target.x-w.dir*19-w.x,dy=yokaiAim(w.target).y+(w.color-1)*10-w.y;
  const distance=Math.hypot(dx,dy),step=660*dt;
  if(distance>step){w.x+=dx*step/distance;w.y+=dy*step/distance;
   if(w.phase==='fly')w.dir=Math.sign(w.target.x-w.x)||w.dir;
   continue;
  }
  w.x+=dx;w.y+=dy;
  if(w.phase==='fly'){w.phase='attack';w.clock=0;w.until=0;}
  if(!w.remaining||!w.target)continue;
  w.until-=dt;
  while(w.until<=1e-8&&w.remaining&&w.target){
   const victim=w.target;
   w.remaining--;w.until+=.8;w.impact=.24;struck=true;
   damageMob(victim,'basic',Math.sign(victim.x-p.x)||1,Math.max(1,Math.round(basicPower()*yokaiFactor('kamaitachi',50,150))),0,false);
   if(!yokaiLiveTarget(victim))assignWeasels();
  }
 }
 if(struck)leafSound.play('weaselCut');
 for(let i=kamaitachiPack.length-1;i>=0;i--){
  const w=kamaitachiPack[i];if(!w.target||(!w.remaining&&!w.impact))kamaitachiPack.splice(i,1);
 }
}
function drawKamaitachi(){
 if(!kamaitachiPack.length)return;
 for(const w of kamaitachiPack){
  if(w.phase==='hold')continue;
  const color=talismanColors[w.color];
  ctx.save();ctx.translate(w.x,w.y);ctx.scale(w.dir*yokaiEffectScale,yokaiEffectScale);
  if(w.phase==='paper')drawTalisman(ctx,color+'-paper',Math.floor(w.clock/.045)%8,-18,-16,36,32);
  else if(w.phase==='smoke')drawTalisman(ctx,'smoke',w.clock/.028,-32,-32,64,64,9);
  else {
   const striking=w.phase==='attack'&&w.impact>0;
   const clip=striking?'hit':w.phase==='emerge'?'emerge':'fly';
   const frame=striking?(.24-w.impact)/.03:Math.floor(w.clock/.04)%8;
   drawTalisman(ctx,color+'-'+clip,frame,-46,-32,92,64);
  }
  ctx.restore();
 }
}

let goblin=null, goblinArt=null;
const summonBursts=[], goblinClones=[];
const goblinMoves=['삼연격','분신 돌진','거대 방망이'];
// Foot contact in the 120px atlas cells. Effects keep their original ground origin.
const goblinFootY=[
 [117],[107,107,106,106,107,107,105,107],null,
 [109,109,109,109,110,110,110,110],[111,112,112,112,112,112,112,112],
 [110,110,110,110,110,111,110,110],[100,100,100,100,110,110,109,110],
 [108,108,108,108,108,108,108,108],[113,113,113,113,113,113,113,113]
];
function goblinSprite(row,frame,x,y,w,h,dir=1){
 if(!goblinArt){goblinArt=new Image();goblinArt.src='assets/yokai/goblin-motions.webp';}
 if(!goblinArt.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.scale(dir*yokaiEffectScale,yokaiEffectScale);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(goblinArt,120*Math.floor(frame),120*row,120,120,-w/2,-h*(goblinFootY[row]?.[Math.floor(frame)]??120)/120,w,h);ctx.restore();
}
function summonBurst(kind,x,y){
 summonBursts.push({kind,x,y,t:0});
 leafSound.play(kind===20?'foxArrival':kind===21?'gobArrival':'gobCloud');
}
function gatherGoblin(){
 Object.assign(goblin,{x:Math.max(16,Math.min(WORLD-16,p.x+p.dir*72)),y:p.y,dir:p.dir,vy:0,cast:null,map:p.map});
 goblinClones.length=0;
}
function castGoblin(){
 goblin??={owner:p,slot:activeCharacterSlot,age:0,ready:[0,0,0],next:0,basic:0,wait:.55,special:false};
 gatherGoblin();summonBurst(21,goblin.x,goblin.y);
 p.mp-=JOB_SKILLS.goblinSummon.mp;jobCooldowns.goblinSummon=JOB_SKILLS.goblinSummon.cd;return true;
}
function goblinGravity(unit,dt,dropToY=-Infinity){
 const old=unit.y;unit.vy+=1450*dt;unit.y+=unit.vy*dt;
 let floor=GROUND;
 for(const b of platforms)if(b.y>=dropToY&&unit.x>=b.x&&unit.x<=b.x+b.w&&old<=b.y+1&&unit.y>=b.y)floor=Math.min(floor,b.y);
 if(unit.y>=floor){unit.y=floor;unit.vy=0;}
}
function goblinHit(x,y,range,height,factor,dir){
 for(const m of mobs)if(yokaiLiveTarget(m)&&Math.abs(m.x-x)<=range&&Math.abs(m.y-y)<=height)
  damageMob(m,'basic',dir,Math.max(1,Math.round(yokaiSummonPower()*factor)),0,false);
}
function startGoblinMove(i){
 const g=goblin;
 if(!g||!started||menuOpen||!isYokai()||g.cast||g.vy||i>=yokaiMoves('goblinSummon')||g.ready[i]>g.age)return false;
 g.cast={i,t:0,x:g.target&&yokaiLiveTarget(g.target)?g.target.x:g.x+g.dir*95,y:g.target&&yokaiLiveTarget(g.target)?g.target.y:g.y};
 g.ready[i]=g.age+[7.5,13.5,19.5][i];g.next=(i+1)%Math.max(1,yokaiMoves('goblinSummon'));g.special=false;
 if(i===1)for(const dir of [-1,1]){
  const clone={x:g.x+dir*24,y:g.y,dir,vy:0,t:0,hit:.28};
  goblinClones.push(clone);summonBurst(15,clone.x,clone.y);
 }
 return true;
}
function updateGoblin(dt){
 const g=goblin;
 for(let i=summonBursts.length-1;i>=0;i--)if((summonBursts[i].t+=dt)>=.56)summonBursts.splice(i,1);
 if(g&&(!isYokai()||p.hp<=0||p!==g.owner||g.slot!==activeCharacterSlot)){goblin=null;goblinClones.length=0;}
 const bar=typeof document==='undefined'?null:document.getElementById?.('goblinBar');
 if(bar)bar.hidden=!goblin;
 if(!goblin)return;
 if(g.map!==p.map||Math.abs(g.x-p.x)>900)gatherGoblin();
 g.age+=dt;
 if(bar?.querySelectorAll)for(const b of bar.querySelectorAll('[data-gob]')){
  const i=Number(b.dataset.gob),left=Math.ceil(g.ready[i]-g.age);
  b.disabled=i>=yokaiMoves('goblinSummon')||left>0||!!g.cast;
  b.textContent=i>=yokaiMoves('goblinSummon')?'🔒':left>0?String(left):'';b.onclick=()=>startGoblinMove(i);
 }
 for(let i=goblinClones.length-1;i>=0;i--){
  const c=goblinClones[i];c.t+=dt;
  const old=c.x;c.x+=c.dir*245*dt;
  if(c.x<12||c.x>WORLD-12){c.x=Math.max(12,Math.min(WORLD-12,c.x));c.dir*=-1;}
  else for(const b of platforms){
   if(c.y<=b.y+2||c.y-30>=b.y+(b.h||12))continue;
   if(old<b.x&&c.x>=b.x||old>b.x+b.w&&c.x<=b.x+b.w){c.x=old;c.dir*=-1;break;}
  }
  goblinGravity(c,dt);c.hit-=dt;
  if(c.hit<=0){c.hit+=.32;goblinHit(c.x,c.y,56,55,yokaiFactor('goblinSummon',200,400,6),c.dir);}
  if(c.t>=3){summonBurst(16,c.x,c.y);goblinClones.splice(i,1);}
 }
 if(g.cast){
  const a=g.cast,old=a.t;a.t+=dt;
  const crossed=t=>old<t&&a.t>=t;
  if(a.i<0&&crossed(.26)){leafSound.play('gobThump');goblinHit(g.x+g.dir*38,g.y,55,65,yokaiFactor('goblinSummon',100,200),g.dir);}
  if(a.i===0){
   if(crossed(.44))leafSound.play('gobCharge');
   for(const t of [.13,.36,1.02])if(crossed(t)){const last=t===1.02;leafSound.play(last?'gobCrash':'gobThump');goblinHit(g.x+g.dir*40,g.y,last?145:75,80,last?yokaiFactor('goblinSummon',150,300):yokaiFactor('goblinSummon',120,250),g.dir);}
  }
  if(a.i===2){
   if(crossed(.16)||crossed(1.29))leafSound.play('weaselWind');
   if(crossed(.99)){leafSound.play('gobCrash');goblinHit(a.x,a.y,126,170,yokaiFactor('goblinSummon',250,500,11),g.dir);}
  }
  if(a.t>=(a.i<0?.52:[1.34,.56,1.65][a.i])){g.cast=null;g.wait=.28;if(a.i<0)g.special=true;}
  return;
 }
 g.wait=Math.max(0,g.wait-dt);
 g.target=mobs.filter(m=>yokaiLiveTarget(m)&&Math.abs(m.x-g.x)<500).sort((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)-Math.hypot(b.x-g.x,b.y-g.y))[0];
 const dx=(g.target?g.target.x:p.x-p.dir*70)-g.x,dy=(g.target?g.target.y:p.y)-g.y;
 g.walk=Math.abs(dx)>(g.target?45:10);if(Math.abs(dx)>3)g.dir=Math.sign(dx);
 if(g.walk)g.x+=g.dir*Math.min(Math.abs(dx),225*dt);
 if(dy < -40&&!g.vy&&Math.abs(dx)<160)g.vy=-650;
 goblinGravity(g,dt,dy>40?(g.target?.y??p.y)-5:-Infinity);
 if(g.target&&!g.walk&&!g.vy&&Math.abs(dy)<55&&!g.wait){
  const rank=yokaiMoves('goblinSummon');
  if(g.special)for(let k=0;k<rank;k++)if(startGoblinMove((g.next+k)%rank))return;
  g.cast={i:-1,t:0,style:g.basic++%3};
 }
}
function drawSummonBursts(){
 for(const b of summonBursts){
  const large=b.kind>=20,frames=large?8:6;
  goblinSprite(b.kind,Math.min(frames-1,Math.floor(b.t/.56*frames)),b.x,b.y+4,large?174:93,large?170:88);
 }
}
function drawGoblin(){
 const g=goblin;if(!g)return;
 for(const c of goblinClones)goblinSprite(7,Math.floor(c.t*15)%8,c.x,c.y,94,94,c.dir);
 const a=g.cast,t=a?.t||0;
 let row=g.vy?2:g.walk?1:0,f=row?Math.floor(g.age*12)%8:0;
 const x=g.x+g.dir*40;
 if(a?.i===-1){row=3+a.style;f=Math.min(7,Math.floor(t/.065));}
 if(a?.i===0){row=6;f=[.1,.21,.32,.44,.59,.99,1.15].filter(v=>t>=v).length;}
 if(a?.i===2){row=8;f=t<.23?Math.min(3,Math.floor(t/.06)):t<1.32?3:Math.min(7,4+Math.floor((t-1.32)/.08));}
 goblinSprite(row,f,g.x,g.y,94,94,g.dir);
 if(a?.i===-1&&t>=.18)goblinSprite(9+a.style,Math.min(5,Math.floor((t-.18)/.055)),x,g.y+3,98,98,g.dir);
 if(a?.i===0){
  if(t>=.55&&t<1)goblinSprite(12,Math.min(5,Math.floor((t-.55)/.075)),g.x+g.dir*5,g.y-62,58,58);
  const at=t>=1.02?1.02:t>=.36?.36:.13,age=t-at;
  if(age>=0&&age<.28){const size=at===1.02?218:103;goblinSprite(at===1.02?14:13,Math.floor(age/.047),x,g.y+4,size,size);}
 }
 if(a?.i===2){
  if(t>=.18&&t<.34)goblinSprite(17,Math.min(5,Math.floor((t-.18)/.027)),g.x+g.dir*40,g.y-65-(t-.18)*440,62,62,g.dir);
  if(t>=.84&&t<1.18)goblinSprite(18,Math.min(5,Math.floor((t-.84)/.052)),a.x,a.y-Math.max(0,(.99-t)*900),198,198);
  if(t>=1.18&&t<1.48){
   const u=Math.min(1,Math.max(0,(t-1.31)/.17));
   goblinSprite(19,Math.min(5,Math.floor((t-1.18)/.05)),a.x+(g.x+g.dir*32-a.x)*u,a.y+(g.y-40-a.y)*u,198-130*u,198-130*u,g.dir);
  }
 }
}

const inkSpirits=[];
let inkArt=null;
function inkFrame(g,row,frame,x,y,w,h){
 if(!inkArt){inkArt=new Image();inkArt.src='assets/yokai/ink-motions.webp';}
 if(!inkArt.naturalWidth)return false;
 g.drawImage(inkArt,128*frame,128*row,128,128,x,y,w,h);return true;
}
function inkTarget(x,y,exclude){
 const claimed=new Set(inkSpirits.map(s=>s.target));
 return mobs.filter(m=>m!==exclude&&yokaiLiveTarget(m)&&!claimed.has(m)&&Math.hypot(m.x-x,m.y-y)<=720)
  .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
}
function castInkScroll(){
 const x=p.x+p.dir*31,y=p.y-62;
 if(!inkTarget(x,y)){msg('주변에 먹을 묻힐 몬스터가 없어요.');return false;}
 const def=JOB_SKILLS.inkScroll;
 p.mp-=def.mp;jobCooldowns.inkScroll=def.cd;
 action={kind:'forwardCast',dir:p.dir,elapsed:0,duration:.8,hit:true,inkScroll:true};
 for(let i=0;i<3;i++){
  const target=inkTarget(x,y);if(!target)break;
  inkSpirits.push({target,x,y,dir:p.dir,lane:i-1,age:0,phase:'scroll',owner:p,map:p.map,slot:activeCharacterSlot,
   power:Math.max(1,Math.round(yokaiSummonPower()*yokaiFactor('inkScroll',50,150)))});
 }
 leafSound.play('inkScroll');return true;
}
function updateInk(dt){
 for(const s of [...inkSpirits]){
  const remove=()=>{const i=inkSpirits.indexOf(s);if(i>=0)inkSpirits.splice(i,1);};
  if(!isYokai()||p.hp<=0||p!==s.owner||p.map!==s.map||activeCharacterSlot!==s.slot){remove();continue;}
  s.age+=dt;
  if(s.phase==='stain'){
   const end=Math.min(s.age,8);
   while(s.nextTick<=end+1e-8&&yokaiLiveTarget(s.target)){
    s.nextTick+=1;damageMob(s.target,'burn',s.dir,s.power,0,false);leafSound.play('inkPulse');
   }
   if(!yokaiLiveTarget(s.target)&&s.age<=8+1e-8){
    const point=yokaiAim(s.target),next=inkTarget(point.x,point.y,s.target);
    if(next){Object.assign(s,point,{target:next,phase:'transfer',age:0});leafSound.play('inkMove');continue;}
   }
   if(s.age>=8||!yokaiLiveTarget(s.target)||!mobs.includes(s.target))remove();
   continue;
  }
  if(!yokaiLiveTarget(s.target)||!mobs.includes(s.target)){
   s.target=inkTarget(s.x,s.y,s.target);if(!s.target){remove();continue;}
  }
  if(s.phase==='scroll'){
   if(s.age<.48)continue;
   s.phase='flight';s.age=0;s.y+=s.lane*12;
  }
  const point=yokaiAim(s.target),dx=point.x-s.x,dy=point.y-s.y;
  const distance=Math.hypot(dx,dy),step=dt*(s.phase==='transfer'?580:425);
  s.dir=Math.sign(dx)||s.dir;
  if(distance<=step){Object.assign(s,point,{phase:'stain',age:0,nextTick:1});leafSound.play('inkSplash');}
  else {s.x+=dx/distance*step;s.y+=dy/distance*step;}
 }
}
function drawInk(){
 let scrollDrawn=false;
 for(const s of inkSpirits){
  if(s.phase==='scroll'){
   if(!scrollDrawn&&s.age>=.31){ctx.save();ctx.translate(s.x,s.y);ctx.scale(s.dir*yokaiEffectScale,yokaiEffectScale);
    inkFrame(ctx,2,Math.min(3,Math.floor((s.age-.31)/.043)),-21,-38,52,48);ctx.restore();scrollDrawn=true;}
   continue;
  }
  const stain=s.phase==='stain',point=stain?yokaiAim(s.target):s;
  ctx.save();ctx.translate(point.x,point.y);ctx.scale(s.dir*yokaiEffectScale,yokaiEffectScale);
  if(stain){
   if(s.age<.2)inkFrame(ctx,4,Math.min(3,Math.floor(s.age/.05)),-20,-24,40,40);
   else if(s.age<.5)inkFrame(ctx,5,Math.min(3,Math.floor((s.age-.2)/.075)),-20,-22,40,40);
   else inkFrame(ctx,6,Math.min(3,Math.floor((s.age%1)/.075)),-20,-22,40,40);
  }else if(s.phase==='transfer')inkFrame(ctx,7,Math.min(2,Math.floor(s.age/.07)),-24,-20,48,40);
  else inkFrame(ctx,3,Math.floor(s.age*12)%4,-26,-26+Math.sin(s.age*9+s.lane)*3,52,52);
  ctx.restore();
 }
}

let crow=null,crowAtlas=null;
function gatherCrow(){
 Object.assign(crow,{x:p.x+p.dir*48,y:p.y-92,dir:p.dir,cast:null,map:p.map,shots:[],marks:[],effects:[]});
}
function castCrow(){
 crow??={owner:p,slot:activeCharacterSlot,age:0,ready:[0,0,0],next:0,special:false};
 gatherCrow();crow.cast={i:-2,t:0};crow.wait=.2;
 p.mp-=JOB_SKILLS.crowSummon.mp;jobCooldowns.crowSummon=JOB_SKILLS.crowSummon.cd;
 leafSound.play('crowCall');return true;
}
function crowTargets(x,y,r,exclude){
 return mobs.filter(m=>m!==exclude&&yokaiLiveTarget(m)&&Math.hypot(m.x-x,yokaiAim(m).y-y)<=r)
  .sort((a,b)=>Math.hypot(a.x-x,yokaiAim(a).y-y)-Math.hypot(b.x-x,yokaiAim(b).y-y));
}
function crowHit(m,factor){
 if(yokaiLiveTarget(m))damageMob(m,'basic',crow.dir,Math.max(1,Math.round(yokaiSummonPower()*factor)),0,false);
}
function crowEffect(row,x,y,size,end=null){
 crow.effects.push({row,x,y,size,end,t:0});
}
function startCrowMove(i){
 if(!crow||crow.cast||!started||menuOpen||!isYokai()||i>=yokaiMoves('crowSummon')||crow.ready[i]>crow.age)return false;
 const targets=crowTargets(crow.x,crow.y,600);
 if(!targets.length)return false;
 crow.dir=Math.sign(targets[0].x-crow.x)||crow.dir;
 crow.cast={i,t:0,dir:crow.dir,contacts:new Set(),target:targets[0]};
 crow.ready[i]=crow.age+[7.5,12,15][i];crow.next=(i+1)%yokaiMoves('crowSummon');crow.special=false;
 leafSound.play(i===1?'crowVortex':'crowCall');return true;
}
function launchCrowShots(mini,target){
 const n=mini?6:3,targets=crowTargets(crow.x,crow.y,650);
 if(!targets.length)return;
 if(!mini&&targets.includes(target)){targets.splice(targets.indexOf(target),1);targets.unshift(target);}
 const volley=mini?null:Symbol();
 for(let i=0;i<n;i++){
  const m=targets[i%targets.length];
  const lane=i-(n-1)/2;
  crow.shots.push({mini,volley,target:m,x:crow.x+crow.dir*20,y:crow.y+lane*4,t:0,lane,dir:crow.dir,
   vx:crow.dir*175,vy:lane*(mini?45:160),locked:false});
 }
 leafSound.play(mini?'crowVolley':'crowWing');
}
function advanceCrowShots(dt){
 const c=crow;
 for(const s of [...c.shots]){
  s.t+=dt;const oldX=s.x,oldY=s.y;
  if(!s.locked&&(!yokaiLiveTarget(s.target)||!mobs.includes(s.target))){
   const choices=crowTargets(s.x,s.y,650);
   if(!s.mini){
    const load=new Map();
    for(const other of [...c.shots,...c.marks])if(other!==s&&other.volley===s.volley){
     const m=other.target||other.m;load.set(m,(load.get(m)||0)+1);
    }
    choices.sort((a,b)=>(load.get(a)||0)-(load.get(b)||0));
   }
   s.target=choices[0];
  }
  if(!s.locked&&s.target){
   const aim=yokaiAim(s.target),dx=aim.x-s.x,dy=aim.y-s.y,d=Math.hypot(dx,dy)||1;
   if(s.mini&&s.t>=.24){s.vx=dx/d*850;s.vy=dy/d*850;s.locked=true;}
   if(!s.mini){const blend=Math.min(1,dt*5);s.vx+=(dx/d*490-s.vx)*blend;s.vy+=(dy/d*490-s.vy)*blend;}
  }
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  const dx=s.x-oldX,dy=s.y-oldY,dd=dx*dx+dy*dy||1;
  const candidates=s.mini?(s.locked?crowTargets(oldX,oldY,Math.sqrt(dd)+70):[]):[s.target];
  let hit=null,first=Infinity;
  for(const m of candidates){
   if(!yokaiLiveTarget(m))continue;
   const q=yokaiAim(m),u=Math.max(0,Math.min(1,((q.x-oldX)*dx+(q.y-oldY)*dy)/dd));
   if(u<first&&Math.hypot(q.x-oldX-u*dx,q.y-oldY-u*dy)<18){hit=m;first=u;}
  }
  if(hit){
   const q=yokaiAim(hit);
   if(s.mini){crowEffect(12,q.x,q.y,68);crowHit(hit,yokaiFactor('crowSummon',200,350,11));crowHit(hit,yokaiFactor('crowSummon',50,100,11));leafSound.play('crowZap');}
   else {crowHit(hit,yokaiFactor('crowSummon',80,120));if(yokaiLiveTarget(hit))c.marks.push({m:hit,volley:s.volley,lane:s.lane,t:0,tick:1});leafSound.play('crowPin');}
  }
  if(hit||s.t>3||(!s.locked&&!s.target))c.shots.splice(c.shots.indexOf(s),1);
 }
}
function updateCrow(dt){
 if(crow&&(!isYokai()||p.hp<=0||p!==crow.owner||crow.slot!==activeCharacterSlot))crow=null;
 const bar=typeof document==='undefined'?null:document.getElementById?.('crowBar');
 if(bar)bar.hidden=!crow;
 const c=crow;if(!c)return;
 if(c.map!==p.map||Math.abs(c.x-p.x)>1000)gatherCrow();
 c.age+=dt;
 if(bar?.querySelectorAll)for(const button of bar.querySelectorAll('[data-crow]')){
  const i=Number(button.dataset.crow),left=Math.ceil(c.ready[i]-c.age),locked=i>=yokaiMoves('crowSummon');
  button.disabled=locked||left>0||!!c.cast;button.textContent=locked?'🔒':left>0?String(left):'';button.onclick=()=>startCrowMove(i);
 }
 for(const e of c.effects)e.t+=dt;c.effects=c.effects.filter(e=>e.t<.3);
 for(const mark of [...c.marks]){
  mark.t+=dt;
  while(mark.tick<=2&&mark.t+1e-8>=mark.tick&&yokaiLiveTarget(mark.m)){
   const q=yokaiAim(mark.m),other=crowTargets(q.x,q.y,190,mark.m)[0];
   if(other){crowEffect(-1,q.x,q.y,0,yokaiAim(other));crowHit(other,yokaiFactor('crowSummon',30,80));}
   crowEffect(5,q.x,q.y,48);crowHit(mark.m,yokaiFactor('crowSummon',30,80));leafSound.play('crowZap');mark.tick++;
  }
  if(mark.tick>2||!yokaiLiveTarget(mark.m)||!mobs.includes(mark.m))c.marks.splice(c.marks.indexOf(mark),1);
 }
 advanceCrowShots(dt);
 const a=c.cast;
 if(a){
  const old=a.t;a.t+=dt;const crossed=v=>old<v&&a.t+1e-8>=v;
  if(a.i===-1&&crossed(.26))launchCrowShots(false,a.target);
  if(a.i===0&&crossed(.32))for(const m of crowTargets(c.x,c.y,600).slice(0,3)){
   const q=yokaiAim(m);crowEffect(4,q.x,q.y-55,148);crowEffect(5,q.x,q.y,72);crowHit(m,yokaiFactor('crowSummon',150,300));leafSound.play('crowThunder');
  }
  if(a.i===1){
   c.x=Math.max(12,Math.min(WORLD-12,c.x+a.dir*260*dt));
   for(const m of crowTargets(c.x,c.y,53))if(!a.contacts.has(m)){a.contacts.add(m);const q=yokaiAim(m);crowEffect(9,q.x,q.y,56);crowHit(m,.8);leafSound.play('crowPin');}
   for(const at of [.5,1,1.5,2])if(crossed(at)){
    for(const m of crowTargets(c.x,c.y,245).slice(0,4)){crowEffect(-1,c.x,c.y,0,yokaiAim(m));crowHit(m,yokaiFactor('crowSummon',120,250,6));}
    leafSound.play('crowZap');
   }
  }
  if(a.i===2&&crossed(.23))launchCrowShots(true,a.target);
  if(a.t+1e-8>=(a.i===1?2:a.i===-2?.58:.57)){c.cast=null;c.wait=.35;if(a.i===-1)c.special=true;}
  return;
 }
 const target=crowTargets(c.x,c.y,510)[0];
 const tx=target?target.x-c.dir*56:p.x-p.dir*72,ty=target?yokaiAim(target).y-22:p.y-92;
 const dx=tx-c.x,dy=ty-c.y,d=Math.hypot(dx,dy)||1,k=Math.min(1,255*dt/d);c.x+=dx*k;c.y+=dy*k;
 c.dir=Math.sign((target?target.x:p.x)-c.x)||c.dir;c.wait=Math.max(0,c.wait-dt);
 if(Math.floor((c.age-dt)/.8)!==Math.floor(c.age/.8))leafSound.play('crowFlutter');
 if(!target||d>145||c.wait)return;
 if(c.special)for(let k=0;k<yokaiMoves('crowSummon');k++)if(startCrowMove((c.next+k)%yokaiMoves('crowSummon')))return;
 c.cast={i:-1,t:0,target};
}
function crowSprite(row,frame,x,y,size,dir=1,angle=0){
 if(!crowAtlas){crowAtlas=new Image();crowAtlas.src='assets/yokai/crow-atlas.webp';}
 if(!crowAtlas.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(dir*yokaiEffectScale,yokaiEffectScale);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(crowAtlas,112*frame,112*row,112,112,-size/2,-size/2,size,size);ctx.restore();
}
function drawCrow(){
 const c=crow;if(!c)return;
 const a=c.cast,t=a?.t||0;
 let row=1,frame=Math.floor(c.age*12)%8,size=72;
 if(a?.i===-2){row=0;frame=Math.min(5,Math.floor(t*11));size=112;}
 if(a?.i===-1){row=2;frame=Math.min(7,Math.floor(t*15));}
 if(a?.i===0||a?.i===2){row=a.i===0?3:10;frame=Math.min(3,Math.floor(t*8));}
 if(a?.i===1){const f=Math.floor(t*18)%8;row=6+Math.floor(f/4);frame=f%4;crowSprite(8,f%4,c.x,c.y,110,c.dir);}
 crowSprite(row,frame,c.x,c.y,size,c.dir);
 for(const s of c.shots){
  const row=s.mini?(s.locked?12:11):13,frame=s.mini?(s.locked?Math.floor(s.t*16)%2:Math.min(3,Math.floor(s.t/.06))):Math.floor(s.t*16)%2;
  crowSprite(row,frame,s.x,s.y,s.mini?48:36,1,Math.atan2(s.vy,s.vx));
 }
 for(const m of c.marks){const q=yokaiAim(m.m);crowSprite(13,Math.floor(m.t*14)%2,q.x+m.lane*8,q.y-10,32,1,Math.PI/2+m.lane*.6);}
 for(const e of c.effects){
  if(e.end){ctx.save();ctx.beginPath();ctx.moveTo(e.x,e.y);const dx=e.end.x-e.x,dy=e.end.y-e.y;
   for(let i=1;i<6;i++){const u=i/6,v=Math.sin(i*3+e.t*55)*.045;ctx.lineTo(e.x+dx*u-dy*v,e.y+dy*u+dx*v);}
   ctx.lineTo(e.end.x,e.end.y);ctx.strokeStyle='#7dc8ff';ctx.lineWidth=3*yokaiEffectScale;ctx.globalAlpha*=1-e.t/.3;ctx.stroke();ctx.lineWidth=yokaiEffectScale;ctx.strokeStyle='white';ctx.stroke();ctx.restore();
  }else{let f=Math.min(3,Math.floor(e.t/.075));if(e.row===12)f=2+Math.min(1,Math.floor(e.t/.15));if(e.row===9)f=Math.min(1,f);crowSprite(e.row,f,e.x,e.y,e.size);}
 }
}

const samgwiSpeed=1.5,samgwiEffectSize=3;
let samgwiCast=null,samgwiArt=null,samgwiAdults=null;
function dismissYokai(id){
 let unit;
 if(id==='foxSummon'&&fox){unit=fox;fox=null;}
 else if(id==='goblinSummon'&&goblin){unit=goblin;goblin=null;goblinClones.length=0;}
 else if(id==='crowSummon'&&crow){unit=crow;crow=null;}
 else return false;
 summonBurst(16,unit.x,unit.y);
 jobCooldowns[id]=0;
 return true;
}
function startSamgwi(){
 if(!fox||!goblin||!crow){msg('구미호, 도깨비, 벼락치를 모두 소환해 주세요.');return false;}
 const dir=p.dir;
 const floor=platforms.filter(b=>p.x>=b.x-12&&p.x<=b.x+b.w+12&&b.y>=p.y-1).sort((a,b)=>a.y-b.y)[0];
 const ground=floor?.y??GROUND;
 const x=Math.max(floor?.x??0,Math.min(floor?floor.x+floor.w:WORLD,p.x+dir*260));
 action={kind:'samgwi',dir,elapsed:0,duration:6.15/samgwiSpeed,hit:true};
 samgwiCast={owner:p,map:p.map,slot:activeCharacterSlot,dir,t:0,burst:null,x,ground};
 p.mp-=JOB_SKILLS.samgwi.mp;jobCooldowns.samgwi=JOB_SKILLS.samgwi.cd;
 leafSound.play('yokaiCharge');return true;
}
function samgwiHit(s,size,factor){
 // Match the drawn rectangle (top -0.57, height 2/3), with 20% extra span.
 const center=s.ground-size*(.57-1/3);
 for(const m of mobs)if(yokaiLiveTarget(m)&&segmentCrossesMonster(m,s.x,center,s.x,center,size*.6,size*.4))
  damageMob(m,'basic',s.dir,Math.max(1,Math.round(yokaiSummonPower()*factor)),0,false);
}
function finishSamgwi(){
 const s=samgwiCast;
 s.burst=s.t;
 if(action?.kind==='samgwi')action.duration=action.elapsed+.85/samgwiSpeed;
 leafSound.play('crowThunder');leafSound.play('yokaiImpact');
 samgwiHit(s,330*vortexScale*samgwiEffectSize,3);
}
function updateSamgwi(dt){
 const s=samgwiCast;if(!s)return;
 if(!fox||!goblin||!crow||s.owner!==p||s.map!==p.map||s.slot!==activeCharacterSlot||!isYokai()||p.hp<=0){
  samgwiCast=null;if(action?.kind==='samgwi')action=null;return;
 }
 const old=s.t;s.t+=dt*samgwiSpeed;
 for(const [at,cue,factor] of [[.52,'yokaiLaunch',0],[1.2,'yokaiImpact',yokaiFactor('samgwi',300,450)],[2.36,'gobCharge',0],[3.16,'gobCrash',yokaiFactor('samgwi',400,550)],[4.15,'crowWing',0],[4.79,'crowZap',yokaiFactor('samgwi',500,650)]]){
  if(old<at&&s.t>=at){leafSound.play(cue);if(factor)samgwiHit(s,(at<2.08?238:293)*samgwiEffectSize,factor);}
 }
 if(s.burst==null&&s.t>=5.25)finishSamgwi();
 if(s.burst!=null&&s.t-s.burst>=.85)samgwiCast=null;
}
function drawSamgwi(){
 const s=samgwiCast,t=s.t;
 if(!samgwiArt){samgwiArt=Array.from({length:6},(_,i)=>{const image=new Image();image.src='assets/yokai/samgwi-effects-'+i+'.webp';return image;});}
 if(!samgwiAdults){samgwiAdults=Array.from({length:3},(_,i)=>{const image=new Image();image.src='assets/yokai/samgwi-adults-'+i+'.webp';return image;});}
 const progress=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
 const peak=330*vortexScale*samgwiEffectSize;
 const x=s.x,y=s.ground;
 function frame(sheet,cols,index,cx,cy,size,opacity=1,flip=1,height=size){
  const image=sheet[Math.floor(index/4)];
  if(!image.naturalWidth||opacity<=0)return;
  ctx.save();ctx.translate(cx,cy);ctx.scale(flip,1);ctx.globalAlpha*=opacity;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(image,index%2*768,Math.floor(index%4/2)*512,768,512,-size/2,-height/2,size,height*2/3);ctx.restore();
 }
 const side=s.dir;
 if(t<2.12)frame(samgwiAdults,4,t<.34?0:t<.72?1:t<1.5?2:3,x-side*145,y-142,362,progress(0,.18)*(1-progress(1.76,2.12)),side);
 if(t>=1.98&&t<3.88)frame(samgwiAdults,4,t<2.38?4:t<3.16?5:t<3.42?6:7,x-side*77,y-172,364+68*progress(1.98,2.5),progress(1.98,2.2)*(1-progress(3.54,3.88)),side);
 if(t>=3.66&&t<5.04){
  const drop=progress(4.37,4.79);
  frame(samgwiAdults,4,t<4.13?8:t<4.37?9:t<4.79?10:11,x,y-291+drop*drop*150,302,progress(3.66,3.86)*(1-progress(4.86,5.04)),side);
 }
 if(t<.52)return;
 // Each wisp has its own departure and an evenly spaced destination on the ground ring.
 for(let i=0;i<9;i++){
  const start=.52+i*.045,u=progress(start,start+.42);
  if(t<start||t>=start+.48)continue;
  const angle=i*Math.PI*2/9,tx=x+Math.cos(angle)*96*samgwiEffectSize,ty=y+Math.sin(angle)*24*samgwiEffectSize;
  const px=x-side*102+(tx-x+side*102)*u,py=y-86+(ty-y+86)*u-42*Math.sin(Math.PI*u);
  const flame=YOKAI_ART.effects.ghostflame;
  ctx.save();ctx.translate(px,py);ctx.scale(side,1);
  paintYokaiSequence(ctx,flame,yokaiFrameAt(flame,(t-start)*1000,true),30*samgwiEffectSize,1-progress(start+.42,start+.48),false);
  ctx.restore();
 }

 let k,size;
 if(t<2.08){k=Math.min(5,Math.floor(progress(.52,1.57)*6));size=238*samgwiEffectSize;}
 else if(t<3.68){k=6+(t<2.53?0:t<2.84?1:t<3.16?2:t<3.28?3:t<3.45?4:5);size=(238+55*progress(2.84,3.45))*samgwiEffectSize;}
 else if(s.burst==null){k=12+(t<4.0?0:t<4.24?1:t<4.5?2:t<4.79?3:t<4.92?4:5);size=293*samgwiEffectSize;}
 else {const age=t-s.burst;k=18+Math.min(5,Math.floor(age/.14));size=293*samgwiEffectSize+(peak-293*samgwiEffectSize)*Math.min(1,age/.28);}
 const height=size;
 frame(samgwiArt,6,k,x,y-height*.07,size,s.burst==null?1:1-progress(s.burst+.7,s.burst+.85),side,height);
}

const paradeSheets=new Map();
function paradeImage(key){
 if(!paradeSheets.has(key)){const image=new Image();image.src='assets/yokai/parade-'+key+'.webp';paradeSheets.set(key,image);}
 return paradeSheets.get(key);
}
function startNightParade(){
 const def=JOB_SKILLS.nightParade;
 for(let i=0;i<12;i++)paradeImage("runner-"+i);
 for(const key of ['gate-hd','hand-0','hand-1','hand-2','hand-3',yokaiGender()])paradeImage(key);
 const floor=platforms.filter(b=>p.x>=b.x&&p.x<=b.x+b.w&&b.y>=p.y-1).sort((a,b)=>a.y-b.y)[0];
 action={kind:'nightParade',cutin:true,wait:0,elapsed:0,duration:8.68,hit:true,x:p.x+p.dir*52,dir:p.dir,ground:floor?.y??GROUND,map:p.map};
 p.mp-=def.mp;jobCooldowns.nightParade=def.cd;
 playUltimateCutin(action,'assets/yokai/'+yokaiGender()+'-parade.mp4');return true;
}
const paradeScale=1.3,paradeSlamScale=1.5;
function advanceNightParade(a,old){
 if(a.map!==p.map||!isYokai()||p.hp<=0){a.duration=a.elapsed;return;}
 const cues=[[.001,'paradeGate'],[.92,'talismanPop'],[1.58,'paradeBell'],[1.97,'paradeHorde'],[2.77,'paradeHorde'],[3.57,'paradeHorde'],[4.37,'paradeHorde'],[5.17,'paradeHorde'],[5.97,'paradeHorde'],[7.65,'gobCrash'],[8.21,'paradeGate']];
 for(const [at,name] of cues)if(old<at&&a.elapsed>=at)leafSound.play(name);
 function strike(reach,factor,slam=false){
  const start=a.x-a.dir*(slam?300:240),end=a.x+a.dir*reach;
  const targets=mobs.filter(m=>yokaiLiveTarget(m)&&segmentCrossesMonster(m,start,a.ground,end,a.ground,0,slam?520:400,slam?100:60))
   .sort((l,r)=>Math.abs(l.x-a.x)-Math.abs(r.x-a.x)).slice(0,12);
  for(const m of targets)damageMob(m,'basic',a.dir,Math.max(1,Math.round(yokaiSummonPower()*factor)),0,false);
 }
 for(let tick=0;tick<17;tick++){
  const at=1.84+tick*.3;
  // Cover the open gate and the fastest lane, including the widest runner.
  const front=Math.min(1.02,tick*.3)*550-30+110*1.07*4/3;
  if(old<at&&a.elapsed>=at)strike(Math.max(240,front*paradeScale*1.2),1.5);
 }
 if(old<7.65&&a.elapsed>=7.65)strike(503*paradeScale*paradeSlamScale*1.3,18,true);
}
function drawNightParadeGate(a){
 if(a.map!==p.map)return;
 const t=a.elapsed;
 const ramp=(start,end)=>Math.max(0,Math.min(1,(t-start)/(end-start)));
 ctx.save();ctx.translate(a.x,a.ground);ctx.scale(a.dir*paradeScale,paradeScale);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const gate=paradeImage('gate-hd');
 const opening=ramp(0,.72)*(1-ramp(8.36,8.68));
 if(gate.naturalWidth&&opening>0){
  const height=278,width=height*gate.naturalWidth/gate.naturalHeight*(.25+.75*opening);
  ctx.save();ctx.globalAlpha*=opening;ctx.drawImage(gate,-width/2,-height,width,height);ctx.restore();
 }
 ctx.restore();
}
function drawNightParade(a){
 if(a.map!==p.map)return;
 const t=a.elapsed;
 const ramp=(start,end)=>Math.max(0,Math.min(1,(t-start)/(end-start)));
 ctx.save();ctx.translate(a.x,a.ground);ctx.scale(a.dir*paradeScale,paradeScale);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 for(let n=0;n<90;n++){
  const age=t-1.84-n/18;
  if(age<0||age>=1.02)continue;
  const kind=n*7%12,runner=paradeImage('runner-'+kind);
  if(!runner.naturalWidth)continue;
  const frame=Math.floor(age*12+n)%4,lane=(n*5+Math.floor(n/12))%7;
  const flying=kind===6||kind===9;
  const height=(kind===10?110:flying?73:82)*(.86+.035*lane);
  const y=-height-(flying?64:0)-lane*4;
  ctx.save();ctx.globalAlpha*=Math.min(1,age*15,(1.02-age)*9);
  ctx.drawImage(runner,frame%2*224,Math.floor(frame/2)*168,224,168,age*(472+lane*13)-30,y,height*4/3,height);ctx.restore();
 }
 ctx.scale(paradeSlamScale,paradeSlamScale);
 if(t>=6.84&&t<8.53){
  const reach=ramp(6.84,7.18)*(1-ramp(8.03,8.53));
  const fall=ramp(7.39,7.65),lift=ramp(7.06,7.39);
  const pose=t<7.12?0:t<7.65?1:t<7.84?2:3;
  const hand=paradeImage('hand-'+pose);
  if(hand.naturalWidth){
   const width=365*reach,height=width*hand.naturalHeight/hand.naturalWidth;
   const bottom=(-72-100*lift)*(1-fall*fall)-64*ramp(8.03,8.53);
   ctx.save();ctx.globalAlpha*=Math.min(1,reach*3);
   ctx.drawImage(hand,-12,bottom-height,width,height);ctx.restore();
  }
 }
 if(t>=7.65&&t<8.21){
  const u=ramp(7.65,8.21);
  ctx.save();ctx.globalAlpha*=1-u;
  ctx.beginPath();ctx.ellipse(249,-2,34+220*u,4+19*u,0,0,Math.PI*2);
  ctx.lineWidth=6*(1-u)+1;ctx.strokeStyle='#ffd475';ctx.stroke();
  for(let i=0;i<22;i++){
   const direction=i%2?1:-1,distance=25+(i*53)%182;
   const x=249+direction*distance*u,y=-4-(27+i%5*10)*4*u*(1-u);
   ctx.fillStyle=i%3?'#e8ad64':'#fff3bf';ctx.fillRect(x,y,4+i%4,3+i%3);
  }
  ctx.restore();
 }
 ctx.restore();
}
