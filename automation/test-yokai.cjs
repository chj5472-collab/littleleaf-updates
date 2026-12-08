'use strict';

// Behavior checks against the actual game, actual artwork metadata, and actual damageMob.
// node automation/test-yokai.cjs /path/to/assembled/dist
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
const scripts = ['jobs-data.js', 'gear-look.js', 'audio.js', 'archer.js', 'mage.js', 'yokai-art.js', 'yokai.js',
 'druid.js', 'druid-garden-art.js', 'druid-garden.js', 'druid-link-art.js', 'druid-link.js',
 'elemental-status.js', 'season-crown.js', 'earth-barrage.js', 'lightning-judgment.js', 'elemental-vortex.js',
 'stats.js', 'loot.js', 'king-slime.js', 'fighter-hand-frames.js', 'fighter.js', 'adventurer.js',
 'game.js', 'warrior-fx.js', 'jobs.js', 'water.js'];
const sources = scripts.map(file => [file, fs.readFileSync(sourcePath(file), 'utf8')]);
const art = vm.runInNewContext(fs.readFileSync(sourcePath('yokai-art.js'), 'utf8') + '\nYOKAI_ART;');

for (const [id, texture] of Object.entries({...art.textures, ...art.portraits})) {
 const file = sourcePath(texture.src);
 assert.ok(fs.existsSync(file), 'Packaged texture: ' + id);
 if (texture.sha256) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), texture.sha256,
  'The packaged file matches its metadata: ' + id);
}
for (const gender of ['male', 'female']) {
 for (const [motion, count] of Object.entries({front:1, side:1, walk:8, jump:8, punch:8, rock:8,
  basic:12})) {
  const sequence = art.clips[gender + '-' + motion];
  assert.ok(sequence, gender + ' ' + motion + ' exists');
  assert.equal(sequence.frames.length, count, gender + ' ' + motion + ' is complete');
 }
}
for (const sequence of [...Object.values(art.clips), ...Object.values(art.effects || {})]) {
 const texture = art.textures[sequence.imageId];
 assert.ok(texture, 'Sequence resolves a texture: ' + sequence.imageId);
 for (const frame of sequence.frames) {
  const r = frame.sourceRect;
  assert.ok(r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0 && r.x + r.w <= texture.width &&
   r.y + r.h <= texture.height, 'Frame stays inside its sheet: ' + sequence.imageId);
  assert.ok(frame.durationMs > 0 && (frame.referenceHeight || sequence.referenceHeight) > 0);
 }
}
console.log('PASS yokai packaged appearance sprites, frame bounds, and available source hashes');

function boot() {
 const elements = new Map(), storage = new Map();
 const graphics = new Proxy({globalAlpha:1}, {get:(target, key) => key in target ? target[key] : () => {}});
 const element = () => {
  const children = new Map();
  return {style:{}, dataset:{}, children:[], hidden:false, ended:false, paused:true,
   currentTime:0, duration:3, classList:{add() {}, remove() {}, toggle() {}}, getContext:() => graphics,
   append() {}, focus() {}, addEventListener() {}, querySelectorAll:() => [],
   querySelector(key) { if (!children.has(key)) children.set(key, element()); return children.get(key); },
   getAttribute(key) { return this[key] ?? null; }, setAttribute(key, value) { this[key] = value; },
   play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; }};
 };
 const byId = id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); };
 const context = vm.createContext({document:{getElementById:byId, createElement:element,
  querySelectorAll:() => [], querySelector:byId}, window:{addEventListener() {}, navigator:{maxTouchPoints:0}},
  localStorage:{getItem:key => storage.get(key) ?? null, setItem:(key, value) => storage.set(key, String(value)),
   removeItem:key => storage.delete(key)}, performance:{now:() => 0}, requestAnimationFrame() {},
  refreshMenus() {}, refreshCharacter() {}, updateQuickbar() {}, assert, console, Math});
 for (const [file, source] of sources) vm.runInContext(source, context, {filename:file});
 const run = (source, name = 'yokai-regression') => vm.runInContext(source, context, {filename:name});
 run(`
  started=true;menuOpen=null;characterCreated=true;custom.gender='male';
  p.job='mage';p.secondJob='yokai';p.level=60;p.equipment={weapon:'orb',armor:true};p.jobSkills={};
  initJobState();loadMap(2);restoreCharacterQuickbar();
  p.x=1000;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.mp=maxMP();p.hp=maxHP();cam=cameraForPlayer();immune=999;
  action=null;cool=0;jobCooldowns={};mobs=[];projectiles=[];resetYokaiState();
  const cues=[],hits=[],shots=[];leafSound.play=name=>cues.push({name,at:time});
  const originalDamageMob=damageMob;
  damageMob=function(m,kind,dir,amount,...rest){
   const before=m.hp,wasAlive=m.alive,result=originalDamageMob(m,kind,dir,amount,...rest);
   if(m.testTarget){hits.push({m,kind,amount,before,wasAlive,after:m.hp,hurt:m.hurt});m.knock=0;m.recoil=0;}
   return result;
  };
  const originalShoot=shoot;
  shoot=function(kind,dir,amount,extra={}){shots.push({kind,dir,amount,...extra});return originalShoot(kind,dir,amount,extra);};
  function advance(seconds){while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
  function monster(x,hp=1000000){return {...spawn(x),x,home:x,y:GROUND,base:GROUND,hp,maxHP:hp,
   alive:true,stun:100,knock:0,testTarget:true};}
  function close(a,b,label,tolerance=1e-6){assert.ok(Math.abs(a-b)<=tolerance,label+' ('+a+' vs '+b+')');}
  function cue(name){return cues.filter(c=>c.name===name).length;}
  function enableImages(){
   globalThis.Image=class{
    constructor(){this.complete=true;this.naturalWidth=1;this.naturalHeight=1;}
    set src(value){this._src=value;const d=[...Object.values(YOKAI_ART.textures),...Object.values(YOKAI_ART.portraits)].find(t=>t.src===value);
     if(d){this.naturalWidth=d.width;this.naturalHeight=d.height;}}
    get src(){return this._src;}
   };
  }
 `);
 return {run};
}
function check(name, source) { boot().run(source, name); console.log('PASS ' + name); }

check('yokai keeps the existing orb attack timing, one projectile, damage, and cooldown', `
 const target=monster(p.x+360);mobs=[target];const power=damage('basic'),interval=attackInterval(),mp=p.mp;
 beginAttack('basic');const cast=action;
 assert.equal(cast.kind,'basic');assert.equal(cast.staffBolt,true);assert.equal(cast.yokaiBasic,undefined);
 close(cast.duration,interval*.81,'The original attack duration is retained');
 close(cast.impactAt,cast.duration*4/6,'The original orb release point is retained');close(cool,interval,'The original cooldown is retained');
 assert.equal(p.mp,mp,'Basic attack does not consume mana');assert.equal(skillLocksMovement(),false);
 advance(cast.impactAt-.001);assert.equal(shots.length,0);
 advance(.002);assert.equal(shots.length,1);assert.equal(projectiles.length,1);
 const shot=shots[0];assert.equal(shot.kind,'bolt');assert.equal(shot.staffBolt,true);assert.equal(shot.purple,true);
 const [orbX,height]=yokaiBasicGem(4,false);
 close(shot.x,p.x+(orbX+staffRuneOffset)*fieldArtScale.player,'The existing rune launches at the new orb');
 close(shot.y,p.y-height*fieldArtScale.player,'The existing projectile shares the visible orb height');
 advance(1);assert.equal(hits.length,1);assert.equal(hits[0].m,target);assert.ok(hits[0].hurt>0);
 close(hits[0].amount,power,'Basic damage is unchanged');assert.equal(cue('staffBoltLaunch'),1);
 assert.equal(shots.length,1);assert.ok(!cues.some(c=>c.name.startsWith('yokai')));
`);

for (const id of ['magicBolt', 'fireball', 'frostNova', 'meteor']) check('yokai retains the learned mage skill, mana, cooldown, and character: ' + id, `
 p.jobSkills.${id}=1;const target=monster(p.x+260);mobs=[target];const mp=p.mp;
 assert.equal(castJobSkill('${id}'),true);assert.equal(action.kind,'${id}');assert.equal(skillLocksMovement(),true);
 assert.equal(yokaiPose(0,action).clip.imageId,yokaiClip('basic').imageId);
 assert.equal(p.mp,mp-JOB_SKILLS.${id}.mp);assert.equal(jobCooldowns.${id},JOB_SKILLS.${id}.cd);
 const expectedRelease=action.duration*('${id}'==='meteor'?5/6:4/6);
 close(action.impactAt,expectedRelease,'The original orb skill release timing remains');
 advance(.7);
 if('${id}'==='frostNova')assert.ok(iceShield&&iceShield.capacity>0,'The original ice shield activates');
 else{advance(1.2);assert.ok(hits.some(h=>h.m===target),'The original spell affects its target');}
 assert.ok(!projectiles.some(r=>r.kind==='yokaiFlame'));
`);

check('yokai equipped orb restores and exposes the four existing mage actions', `
 assert.deepEqual(activeJobSkills(),['magicBolt','fireball','frostNova','meteor']);
 p.equipment.weapon='staff';initJobState();assert.equal(p.equipment.weapon,'orb');
 assert.equal(currentJobName(p),'요괴술사');save();
 assert.equal(readCharacterSlot(activeCharacterSlot,true).p.secondJob,'yokai');
 restoreCharacterSlot(activeCharacterSlot,true);initializeCharacterState();
 assert.equal(isYokai(),true);assert.equal(p.equipment.weapon,'orb');
`);

check('yokai both genders retain every basic motion and render first-tier skills without changing character', `
 enableImages();assert.ok(yokaiEntryImages().length>=14);
 for(const gender of ['male','female']){
  custom.gender=gender;const drawCalls=[],scales=[];
  const g=new Proxy({globalAlpha:1,drawImage:(...args)=>drawCalls.push(args),scale:(...args)=>scales.push(args)},
   {get:(target,key)=>key in target?target[key]:()=>{}});
  for(const kind of ['punch','rock','basic','magicBolt','fireball','frostNova','meteor']){
   const motion=['punch','rock'].includes(kind)?kind:'basic';
   const pose={kind,dir:-1,elapsed:.25,duration:.5,staffBolt:kind==='basic'};
   const state=yokaiPose(0,pose);assert.equal(state.clip,yokaiClip(motion));
   assert.equal(state.frame,Math.floor(state.clip.frames.length/2));
   const before=drawCalls.length;drawFieldYokai(g,100,200,.85,0,pose);
   assert.ok(drawCalls.slice(before).some(call=>call[0].src===YOKAI_ART.textures[yokaiClip(motion).imageId].src),kind+' retains the selected character');
  }
  assert.ok(scales.some(([x,y])=>x===-1&&y===1),'Left-facing motions mirror correctly');
  p.vy=-640;assert.equal(yokaiPose().motion,'jump');p.vy=0;
  adventurerLandingTime=.08;assert.equal(yokaiPose().frame,6);adventurerLandingTime=.02;assert.equal(yokaiPose().frame,7);adventurerLandingTime=0;
  assert.equal(yokaiPose(12).motion,'walk');assert.equal(yokaiPose().motion,'side');
  for(const view of ['front','side'])assert.equal(yokaiAppearanceImage(view).src,YOKAI_ART.textures[yokaiClip(view).imageId].src);
  drawCalls.length=0;drawYokaiFront(g,100,200,.85);assert.equal(drawCalls.length,1);
  const frame=yokaiClip('front').frames[0],unit=124/frame.referenceHeight,draw=drawCalls[0];
  close(draw[5]+frame.footAnchor.x*unit,0,'Front foot x anchor stays fixed');
  close(draw[6]+frame.footAnchor.y*unit,0,'Front foot y anchor stays fixed');
  drawCalls.length=0;drawFieldYokai(g,100,200,.85,0,{kind:'unrecognized',elapsed:.2,duration:.5});
  assert.equal(drawCalls.length,1,'An unrecognized action still displays the side appearance');
 }
`);

check('yokai orb glints, spell origins, meteor sigil, and thrown rock share sprite anchors', `
 for(const gender of ['male','female']){
  custom.gender=gender;
  for(const frame of [0,1,2,3,4,5]){
   const source=yokaiClip('basic').frames[frame*2],unit=124/source.referenceHeight;
   const x=(source.orbAnchor.x-source.footAnchor.x)*unit,y=(source.orbAnchor.y-source.footAnchor.y)*unit;
   const gem=basicCastGem(frame,gender==='female');close(gem[0],x,'Legacy glint x follows the new orb');close(gem[1],-y,'Legacy glint height follows the new orb');
   for(const direction of [-1,1]){
    const origin=boltCastOrigin(direction,frame);
    close(origin.x,p.x+direction*x*fieldArtScale.player,'Spell x includes field scaling once');
    close(origin.y,p.y+y*fieldArtScale.player,'Spell y includes field scaling once');
   }
  }
  const pose={kind:'meteor',dir:-1,elapsed:.4,duration:.65},state=yokaiPose(0,pose);
  const frame=state.clip.frames[state.frame],unit=124/frame.referenceHeight,meteor=yokaiMeteorOrigin(pose);
  close(meteor.x,p.x-(frame.orbAnchor.x-frame.footAnchor.x)*unit,'Meteor x stays inside the outer player scale');
  close(meteor.y,p.y+(frame.orbAnchor.y-frame.footAnchor.y)*unit,'Meteor y matches the current shared cast frame');
  const rock=yokaiClip('rock').frames[4],rockUnit=124*fieldArtScale.player/rock.referenceHeight,origin=yokaiRockOrigin(-1);
  close(origin.x,p.x-(rock.projectileAnchor.x-rock.footAnchor.x)*rockUnit,'Thrown rock leaves the visible stone');
  close(origin.y,p.y+(rock.projectileAnchor.y-rock.footAnchor.y)*rockUnit,'Thrown rock uses its sprite height');
 }
`);

console.log('All yokai appearance-release regression checks passed.');
