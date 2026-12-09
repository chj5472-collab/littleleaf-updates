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
  basic:12, forward:6, ice:6, meteor:6})) {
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
  const cues=[],hits=[],shots=[],releases=[];leafSound.play=name=>cues.push({name,at:time});
  const originalDamageMob=damageMob;
  damageMob=function(m,kind,dir,amount,...rest){
   const before=m.hp,wasAlive=m.alive,result=originalDamageMob(m,kind,dir,amount,...rest);
   if(m.testTarget){hits.push({m,kind,amount,before,wasAlive,after:m.hp,hurt:m.hurt});m.knock=0;m.recoil=0;}
   return result;
  };
  const originalShoot=shoot;
  shoot=function(kind,dir,amount,extra={}){shots.push({kind,dir,amount,...extra});return originalShoot(kind,dir,amount,extra);};
  const originalApplyJobSkill=applyJobSkill;
  applyJobSkill=function(a){releases.push({kind:a.kind,elapsed:a.elapsed});return originalApplyJobSkill(a);};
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
  function drawingRecorder(){
   const calls=[],stack=[];let matrix=[1,0,0,1,0,0];
   const g=new Proxy({globalAlpha:1,
    save(){stack.push([...matrix]);},restore(){matrix=stack.pop();},
    translate(x,y){matrix[4]+=matrix[0]*x+matrix[2]*y;matrix[5]+=matrix[1]*x+matrix[3]*y;},
    scale(x,y){matrix[0]*=x;matrix[1]*=x;matrix[2]*=y;matrix[3]*=y;},
    drawImage(...args){calls.push({args,matrix:[...matrix]});}
   },{get:(target,key)=>key in target?target[key]:()=>{}});
   return {g,calls};
  }
  function spritePoint(call,point){
   const d=call.args,m=call.matrix,x=d[5]+point.x*d[7]/d[3],y=d[6]+point.y*d[8]/d[4];
   return {x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]};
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

for (const gender of ['male', 'female']) for (const direction of [-1, 1])
 for (const [id, motion] of Object.entries({magicBolt:'forward',fireball:'forward',frostNova:'ice',meteor:'meteor'}))
  check('yokai dedicated skill pose, release, cost, and behavior: ' + [gender, direction, id].join(' '), `
 enableImages();custom.gender='${gender}';p.dir=${direction};
 p.jobSkills.${id}=1;const target=monster(p.x+p.dir*260);mobs=[target];const mp=p.mp;
 assert.equal(castJobSkill('${id}'),true);assert.equal(action.kind,'${id}');assert.equal(skillLocksMovement(),true);
 const cast=action,expected=YOKAI_ART.clips['${gender}-${motion}'];
 assert.equal(yokaiPose(0,cast).clip,expected);
 assert.notEqual(expected.imageId,YOKAI_ART.clips['${gender}-basic'].imageId,'The old basic-pose substitute is gone');
 assert.equal(p.mp,mp-JOB_SKILLS.${id}.mp);assert.equal(jobCooldowns.${id},JOB_SKILLS.${id}.cd);
 const expectedRelease=action.duration*('${id}'==='meteor'?5/6:4/6);
 close(action.impactAt,expectedRelease,'The original orb skill release timing remains');
 advance(expectedRelease-.001);assert.equal(releases.length,0,'The spell does not release early');
 advance(.002);assert.equal(releases.length,1);assert.equal(releases[0].kind,'${id}');
 close(releases[0].elapsed,expectedRelease+.001,'The dedicated pose follows the real release event');
 assert.equal(yokaiPose(0,cast).frame,'${id}'==='meteor'?5:4);
 const drawing=drawingRecorder();drawFieldMage(drawing.g,p.x,p.y,.85,0,cast);
 assert.ok(drawing.calls.some(call=>call.args[0].src===YOKAI_ART.textures[expected.imageId].src),'The actual mage renderer uses the dedicated sheet');
 assert.ok(!drawing.calls.some(call=>call.args[0].src===YOKAI_ART.textures[YOKAI_ART.clips['${gender}-basic'].imageId].src));
 if('${motion}'==='forward'){
  assert.equal(shots.length,1);const source=expected.frames[4],unit=124*fieldArtScale.player/source.referenceHeight;
  close(shots[0].x,p.x+p.dir*(source.orbAnchor.x-source.footAnchor.x)*unit,'The released spell starts at the dedicated orb');
  close(shots[0].y,p.y+(source.orbAnchor.y-source.footAnchor.y)*unit,'The release height matches the dedicated orb');
 }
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

check('yokai both genders retain every basic motion and show all six dedicated skill frames', `
 enableImages();assert.ok(yokaiEntryImages().length>=20);
 for(const gender of ['male','female']){
  custom.gender=gender;const drawCalls=[],scales=[];
  const g=new Proxy({globalAlpha:1,drawImage:(...args)=>drawCalls.push(args),scale:(...args)=>scales.push(args)},
   {get:(target,key)=>key in target?target[key]:()=>{}});
  for(const [kind,motion] of Object.entries({punch:'punch',rock:'rock',basic:'basic',magicBolt:'forward',fireball:'forward',frostNova:'ice',meteor:'meteor'})){
   const pose={kind,dir:-1,elapsed:.25,duration:.5,staffBolt:kind==='basic'};
   const state=yokaiPose(0,pose);assert.equal(state.clip,yokaiClip(motion));
   assert.equal(state.frame,Math.floor(state.clip.frames.length/2));
   const before=drawCalls.length;drawFieldYokai(g,100,200,.85,0,pose);
   assert.ok(drawCalls.slice(before).some(call=>call[0].src===YOKAI_ART.textures[yokaiClip(motion).imageId].src),kind+' retains the selected character');
  }
  for(const [kind,motion] of Object.entries({magicBolt:'forward',fireball:'forward',frostNova:'ice',meteor:'meteor'})){
   const expected=YOKAI_ART.clips[gender+'-'+motion];
   assert.equal(yokaiAppearanceImage(kind).src,YOKAI_ART.textures[expected.imageId].src);
   for(let frame=0;frame<6;frame++){
    const pose={kind,dir:1,elapsed:(frame+.5)/6*.65,duration:.65},before=drawCalls.length;
    drawFieldMage(g,100,200,.85,0,pose);
    const draw=drawCalls.slice(before).find(call=>call[0].src===YOKAI_ART.textures[expected.imageId].src);
    assert.ok(draw,kind+' frame '+frame+' uses its dedicated image');
    const rect=expected.frames[frame].sourceRect;
    assert.deepEqual(draw.slice(1,5),[rect.x,rect.y,rect.w,rect.h],'The intended frame is visible throughout the spell');
   }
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

check('yokai basic glints retain their twelve-frame anchors and thrown rocks retain their release point', `
 for(const gender of ['male','female']){
  custom.gender=gender;
  for(const frame of [0,1,2,3,4,5]){
   const source=yokaiClip('basic').frames[frame*2],unit=124/source.referenceHeight;
   const x=(source.orbAnchor.x-source.footAnchor.x)*unit,y=(source.orbAnchor.y-source.footAnchor.y)*unit;
   const gem=basicCastGem(frame,gender==='female');close(gem[0],x,'Legacy glint x follows the new orb');close(gem[1],-y,'Legacy glint height follows the new orb');
  }
  const rock=yokaiClip('rock').frames[4],rockUnit=124*fieldArtScale.player/rock.referenceHeight,origin=yokaiRockOrigin(-1);
  close(origin.x,p.x-(rock.projectileAnchor.x-rock.footAnchor.x)*rockUnit,'Thrown rock leaves the visible stone');
  close(origin.y,p.y+(rock.projectileAnchor.y-rock.footAnchor.y)*rockUnit,'Thrown rock uses its sprite height');
 }
`);

check('yokai dedicated cast feet, portal origins, and raised meteor orb match both genders and directions', `
 enableImages();
 for(const gender of ['male','female'])for(const direction of [-1,1]){
  custom.gender=gender;p.dir=direction;
  for(const [kind,motion] of Object.entries({magicBolt:'forward',fireball:'forward',frostNova:'ice',meteor:'meteor'})){
   const clip=YOKAI_ART.clips[gender+'-'+motion];
   for(let index=0;index<6;index++){
    const pose={kind,dir:direction,elapsed:(index+.5)/6*.65,duration:.65},frame=clip.frames[index];
    const drawing=drawingRecorder(),g=drawing.g;
    g.translate(p.x,p.y);g.scale(fieldArtScale.player,fieldArtScale.player);g.translate(-p.x,-p.y);
    drawFieldMage(g,p.x,p.y,.85,0,pose);
    const body=drawing.calls.find(call=>call.args[0].src===YOKAI_ART.textures[clip.imageId].src);
    assert.ok(body);const feet=spritePoint(body,frame.footAnchor),orb=spritePoint(body,frame.orbAnchor);
    close(feet.x,p.x,'Dedicated stance keeps its ground x');close(feet.y,p.y,'Dedicated stance keeps its ground y');
    if(motion==='forward'){
     const origin=boltCastOrigin(direction,index);
     close(origin.x,orb.x,'The portal follows the rendered orb horizontally');close(origin.y,orb.y,'The portal follows the rendered orb vertically');
    }
    if(motion==='meteor'){
     const origin=yokaiMeteorOrigin(pose);
     close(p.x+(origin.x-p.x)*fieldArtScale.player,orb.x,'The meteor sigil uses the raised orb and one outer scale');
     close(p.y+(origin.y-p.y)*fieldArtScale.player,orb.y,'The meteor sigil follows every raised-orb frame');
    }
   }
  }
 }
`);

console.log('All yokai dedicated-skill regression checks passed.');
