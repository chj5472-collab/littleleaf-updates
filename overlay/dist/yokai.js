// 요괴술사 appearance release: the existing orb combat and mage skills keep their behavior.
// Packaged frame metadata supplies foot and orb anchors without a runtime fetch.
const yokaiImages = new Map();

function yokaiGender(gender = custom.gender) { return gender === 'female' ? 'female' : 'male'; }
function yokaiMotionName(motion) {
 return ({fireball:'basic', magicBolt:'basic', forwardCast:'basic', forward:'basic',
  frostNova:'basic', iceShield:'basic', ice:'basic', meteor:'basic'})[motion] || motion;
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

// Appearance selection is stateless; keep the map/character reset entry point.
function resetYokaiState() {}
function yokaiPose(walk = 0, pose = null) {
 if (pose) {
  const motion = yokaiMotionName(pose.kind), clip = yokaiClip(motion) || yokaiClip('side');
  const elapsed = Math.max(0, pose.elapsed || 0) * yokaiSequenceDuration(clip) / Math.max(.001, pose.duration || .42);
  return {clip, motion, frame:yokaiFrameAt(clip, elapsed), elapsed};
 }
 if (p.vy || adventurerLandingTime > 0) {
  const frame = adventurerLandingTime > 0 ? (adventurerLandingTime > .05 ? 6 : 7) :
   p.vy < -610 ? 0 : p.vy < -540 ? 1 : p.vy < -300 ? 2 : p.vy < -80 ? 3 : p.vy < 160 ? 4 : 5;
  return {clip:yokaiClip('jump'), motion:'jump', frame, elapsed:0};
 }
 if (walk) {
  const clip = yokaiClip('walk'), elapsed = Math.abs(walk) / 12 * 1000;
  return {clip, motion:'walk', frame:yokaiFrameAt(clip, elapsed, true), elapsed};
 }
 return {clip:yokaiClip('side'), motion:'side', frame:0, elapsed:0};
}
function yokaiLocalAnchor(sequence, index, name, displayHeight) {
 const frame = yokaiFrame(sequence, index);
 if (!frame) return {x:0, y:-displayHeight * .55};
 const foot = frame.footAnchor || frame.anchor;
 const anchor = frame[name] || frame.orbAnchor || {x:foot.x, y:foot.y - (frame.referenceHeight || sequence.referenceHeight) * .55};
 const unit = displayHeight / (frame.referenceHeight || sequence.referenceHeight);
 return {x:(anchor.x - foot.x) * unit, y:(anchor.y - foot.y) * unit};
}
function drawFieldYokai(g, x, y, scale, walk = 0, pose = null) {
 if (!isYokai()) return false;
 const state = yokaiPose(walk, pose), height = (YOKAI_ART.displayHeight || 124) * scale / .85;
 g.save();
 g.translate(x, y);
 g.scale(pose?.dir ?? p.dir, 1);
 paintYokaiSequence(g, state.clip, state.frame, height);
 if (pose?.kind === 'basic' && pose.staffBolt) {
  const frame = Math.min(5, Math.max(0, Math.floor(6 * (pose.elapsed || 0) / Math.max(.001, pose.duration))));
  drawStaffCast(g, frame, custom.gender === 'female', scale);
 }
 g.restore();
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
function yokaiCastOrigin(direction, frame = 4) {
 return yokaiAnchorOrigin('basic', yokaiBasicFrame(frame), direction);
}
function yokaiMeteorOrigin(pose) {
 const clip = yokaiClip('basic');
 const index = yokaiFrameAt(clip, (pose.elapsed || 0) * yokaiSequenceDuration(clip) / Math.max(.001, pose.duration));
 // Meteor sigils already render inside drawPlayerArt's scale transform.
 return yokaiAnchorOrigin('basic', index, pose.dir, false);
}
function yokaiRockOrigin(direction) {
 return yokaiAnchorOrigin('rock', 4, direction, true, custom.gender, 'projectileAnchor');
}
