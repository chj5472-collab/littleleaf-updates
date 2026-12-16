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
const scripts = ['jobs-data.js', 'gear-look.js', 'audio.js', 'toolbox.js', 'archer.js', 'mage.js', 'yokai-art.js', 'yokai.js',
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
  basic:12, forward:6, ice:6, meteor:6, idle:8})) {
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
for (const gender of ['male','female']) {
 assert.equal(art.clips[gender+'-idle'].petCount,1,'The fox animation contains one continuous pet');
 assert.equal(art.clips[gender+'-basic'].emitFrame,8,'The orb follows the hand before the ninth-frame release');
}
for (const effect of ['orbCharge','ghostflame','impact']) assert.equal(art.effects[effect].frames.length,6);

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
  function advanceFlames(seconds,moving=null){
   while(seconds>1e-9){const dt=Math.min(.01,seconds);time+=dt;if(moving)moving(dt);
    for(const flame of [...projectiles])if(flame.kind==='yokaiFlame')updateYokaiProjectile(flame,dt);
    projectiles=projectiles.filter(r=>r.life>0);updateYokaiEffects(dt);seconds-=dt;}
  }
  function launch(){const a={kind:'basic',dir:p.dir,elapsed:0,duration:.1,hit:false};
   assert.equal(startYokaiAttack(a),true);a.elapsed=a.emissionAt;advanceYokaiAttack(a);return a;}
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
    drawImage(...args){calls.push({args,matrix:[...matrix],composite:g.globalCompositeOperation});}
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

check('Yokai free ranks, SP cap, move thresholds, bond and sustain', `
 p.level=30;p.jobSkills={};initJobState();
 assert.equal(p.jobSkills.foxGather,1);assert.equal(p.jobSkills.foxSummon,1);
 assert.equal(advancementPoints(),1);
 p.level=60;initJobState();
 for(const id of ['foxSummon','goblinSummon','crowSummon']){
  for(const [rank,count] of [[1,1],[5,1],[6,2],[10,2],[11,3],[15,3]]){
   p.jobSkills[id]=rank;assert.equal(yokaiMoves(id),count);
   assert.ok(!JOB_SKILLS[id].desc(rank).includes('NaN'));
  }
 }
 const mp=maxMP(),power=basicPower();
 for(const id of yokaiPaid)p.jobSkills[id]=JOB_SKILLS[id].max;
 initJobState();assert.equal(advancementPoints(),0);
 assert.ok(JOB_SKILLS.nightParade.freeSP);
 p.jobSkills.nightParade=1;initJobState();assert.equal(advancementPoints(),0);
 assert.equal(maxMP(),mp+500);
 p.mp=120;castFoxCommand('foxSummon');castGoblin();castCrow();
 close(basicPower(),power*1.1*1.3,'bond applied once');
 for(let i=0;i<60;i++)updateYokaiEffects(1/60);
 assert.equal(p.mp,60);castFoxCommand('foxGather');
 for(let i=0;i<60;i++)updateYokaiEffects(1/60);
 assert.equal(p.mp,0);
 for(let i=0;i<60;i++)updateYokaiEffects(1/60);
 assert.equal(yokaiCompanionCount(),0);
`);
check('Night parade 17 ticks and finisher', `
 const m=monster(p.x+100);mobs=[m];
 advanceNightParade({map:p.map,x:p.x,ground:GROUND,dir:1,elapsed:8},0);
 assert.equal(hits.length,18);
 assert.ok(hits.slice(0,17).every(h=>h.amount===Math.round(basicPower()*1.5)));
 assert.equal(hits[17].amount,Math.round(basicPower()*18));
`);

check('yokai actual basic releases three delayed flames; boss priority, no interception, and no legacy bolt', `
 const ordinary=monster(p.x+160),boss=monster(p.x+540);boss.boss=true;
 mobs=[ordinary,boss];const normalPower=damage('basic'),interval=attackInterval();
 beginAttack('basic');assert.ok(action.yokaiBasic);assert.equal(action.hit,true);
 close(action.duration,.72,'The complete twelve-frame orb motion runs');
 close(cool,Math.max(interval,.72),'The next attack waits for the full motion');
 advance(.479);assert.equal(projectiles.length,0,'The hand leads and the orb has not released yet');
 advance(.002);assert.equal(projectiles.length,3,'One simultaneous three-flame volley');
 const group=projectiles[0].group;assert.ok(projectiles.every(r=>r.kind==='yokaiFlame'&&r.group===group&&r.target===boss));
 advance(1.6);assert.equal(hits.length,3);assert.ok(hits.every(h=>h.m===boss&&h.wasAlive&&h.hurt>0));
 close(hits.reduce((sum,h)=>sum+h.amount,0),normalPower*Math.max(interval,.72)/interval,'The orb keeps its sustained base DPS');
 assert.equal(ordinary.hp,ordinary.maxHP);assert.equal(cue('yokaiLaunch'),1);assert.equal(cue('yokaiImpact'),3);
 assert.equal(projectiles.length,0);assert.equal(yokaiVolleys.size,0);
`);

check('yokai curves separate into three arcs and follow a moving target after grouped death retarget', `
 const first=monster(p.x+460),backup=monster(p.x+500),boss=monster(p.x+630);boss.boss=true;boss.alive=false;
 mobs=[first,backup,boss];launch();const flames=[...projectiles],release={x:flames[0].x,y:flames[0].y};
 advanceFlames(.17);assert.equal(hits.length,0);
 const aim=yokaiAim(first),dx=aim.x-release.x,dy=aim.y-release.y,length=Math.hypot(dx,dy);
 const bends=flames.map(r=>((r.y-release.y)*dx-(r.x-release.x)*dy)/length);
 assert.ok(bends[0]<-15&&bends[2]>15&&Math.abs(bends[1])>2,'All three paths visibly curve, including the middle S curve');
 const before=flames.map(r=>({x:r.x,y:r.y}));first.alive=false;first.hp=0;boss.alive=true;
 updateYokaiProjectile(flames[0],0);
 assert.ok(flames.every(r=>r.target===boss),'Every surviving flame switches to the same priority boss');
 flames.forEach((r,i)=>{close(r.x,before[i].x,'Retarget never teleports x');close(r.y,before[i].y,'Retarget never teleports y');});
 advanceFlames(1.8,dt=>{boss.x+=28*dt;boss.y=GROUND+Math.sin(time*2)*8;});
 assert.equal(hits.length,3);assert.ok(hits.every(h=>h.m===boss&&h.wasAlive));assert.equal(backup.hp,backup.maxHP);
`);

check('yokai killing blow redirects only the remaining flames and never damages a corpse twice', `
 const first=monster(p.x+330,1),backup=monster(p.x+510);mobs=[first,backup];launch();
 advanceFlames(2.4);
 assert.equal(hits.filter(h=>h.m===first).length,1,'The first monster receives only its killing flame');
 assert.equal(hits.filter(h=>h.m===backup).length,2,'The other two flames finish on the new target');
 assert.ok(hits.every(h=>h.wasAlive&&h.before>0));assert.equal(projectiles.length,0);
`);

check('yokai a slow update emits exactly three once; range, expiry, and stale actions stay bounded', `
 const outside=monster(p.x+721);mobs=[outside];
 const a={kind:'basic',dir:1,elapsed:0};startYokaiAttack(a);a.elapsed=4;
 advanceYokaiAttack(a);advanceYokaiAttack(a);advanceYokaiAttack(a);
 assert.equal(projectiles.length,3);assert.ok(projectiles.every(r=>r.target===null));
 advanceFlames(5);assert.equal(hits.length,0);assert.equal(projectiles.length,0);assert.equal(yokaiVolleys.size,0);
 const stale={kind:'basic',dir:1,elapsed:0};startYokaiAttack(stale);resetYokaiState();stale.elapsed=1;
 advanceYokaiAttack(stale);assert.equal(projectiles.length,0,'A reset cannot later emit an abandoned cast');
`);

check('yokai map change, class change, death, and explicit reset remove in-flight state', `
 for(const mode of ['map','class','death','reset']){
  p.secondJob='yokai';p.hp=maxHP();mobs=[monster(p.x+600)];projectiles=[];resetYokaiState();launch();
  const flames=[...projectiles];advanceFlames(.05);
  if(mode==='map')p.map=3;
  if(mode==='class')p.secondJob='druid';
  if(mode==='death')p.hp=0;
  if(mode==='reset')resetYokaiState();
  for(const flame of flames)updateYokaiProjectile(flame,.02);updateYokaiEffects(.02);
  assert.ok(flames.every(r=>r.life===0&&r.finished),mode+' cleans every flame');
  assert.equal(yokaiVolleys.size,0);assert.equal(yokaiImpacts.length,0);assert.equal(hits.length,0);p.map=2;
 }
`);

check('yokai fox greets once after five still seconds and cancels for movement, air, action, and hit', `
 updateYokaiIdle(4.999);assert.equal(yokaiPose().motion,'side');assert.equal(cue('yokaiFox'),0);
 updateYokaiIdle(.002);assert.equal(yokaiPose().motion,'idle');assert.equal(yokaiPose().idle,true);assert.equal(cue('yokaiFox'),1);
 const length=yokaiSequenceDuration(yokaiClip('idle'))/1000;
 updateYokaiIdle(length-.002);assert.equal(yokaiPose().frame,7,'The last fox frame is reached once');
 updateYokaiIdle(.002);assert.equal(yokaiPose().motion,'side');assert.equal(cue('yokaiFox'),1);
 updateYokaiIdle(4.99);assert.equal(yokaiPose().motion,'side');updateYokaiIdle(.02);assert.equal(cue('yokaiFox'),2);
 for(const reason of ['walk','air','action','hit']){
  p.vx=p.vy=0;action=null;playerHitFlashUntil=0;resetYokaiState();updateYokaiIdle(5.01);
  if(reason==='walk')p.vx=100;if(reason==='air')p.vy=-100;if(reason==='action')action={kind:'punch'};
  if(reason==='hit')playerHitFlashUntil=time+1;
  updateYokaiIdle(.01);assert.equal(yokaiIdleTime,0,reason+' dismisses the fox immediately');
 }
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
 const paradeControl=keyboardControl('nightParade');
 assert.ok(jobControls.includes(paradeControl),'Night Parade has a bindable keyboard control');
 assert.equal(typeof ACTIONS[paradeControl],'function','Night Parade binding dispatches to a job slot');
 assert.deepEqual(activeJobSkills(),['magicBolt','fireball','frostNova','meteor','foxSummon','foxGather','kamaitachi','goblinSummon','inkScroll','crowSummon','samgwi','nightParade']);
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

check('yokai basic-orb helper retains its twelve-frame anchors and thrown rocks retain their release point', `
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

check('yokai flames prioritize and damage the actual king in KING_COURT using its real hitbox', `
 loadMap(KING_COURT);const king=kingFight.king;king.testTarget=true;
 p.x=king.x-600;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.hp=maxHP();p.mp=maxMP();immune=999;
 const ordinary=monster(p.x+180);ordinary.kingMinion=true;mobs.push(ordinary);
 const before=king.hp;beginAttack('basic');advance(.481);
 assert.equal(projectiles.length,3);assert.ok(projectiles.every(r=>r.target===king));
 assert.ok(monsterHitHeight(king)>68,'The unmodified boss hitbox is used');
 advance(1.1);assert.equal(hits.filter(h=>h.m===king).length,3);assert.ok(king.hp<before);
 assert.equal(ordinary.hp,ordinary.maxHP);assert.ok(king.alive&&kingFight);
`);

check('yokai removal of a still-alive target retargets the surviving group without a position jump', `
 const removed=monster(p.x+430),next=monster(p.x-550);mobs=[removed,next];launch();advanceFlames(.12);
 const flames=[...projectiles],positions=flames.map(r=>({x:r.x,y:r.y}));mobs=[next];
 updateYokaiProjectile(flames[0],0);assert.ok(flames.every(r=>r.target===next));
 flames.forEach((r,i)=>{close(r.x,positions[i].x,'Removal preserves x');close(r.y,positions[i].y,'Removal preserves y');});
 advanceFlames(2);assert.equal(hits.length,3);assert.ok(hits.every(h=>h.m===next));assert.equal(removed.hp,removed.maxHP);
`);

check('yokai repeated attacks keep separate volleys and allow the next learned skill normally', `
 const target=monster(p.x+700);mobs=[target];p.jobSkills.magicBolt=1;
 beginAttack('basic');const first=action;advance(.2);beginAttack('basic');assert.equal(action,first,'The active motion cannot be restarted');
 advance(.521);assert.equal(action,null);assert.equal(projectiles.length,3);
 beginAttack('basic');const second=action;assert.notEqual(second,first);advance(.481);
 assert.equal(new Set(projectiles.map(r=>r.group)).size,2,'Both attacks may travel concurrently without sharing state');
 assert.equal(cue('yokaiLaunch'),2);advance(.241);assert.equal(action,null);
 const mp=p.mp;assert.equal(castJobSkill('magicBolt'),true);assert.equal(p.mp,mp-JOB_SKILLS.magicBolt.mp);
 advance(1.7);assert.equal(hits.filter(h=>h.kind==='basic').length,6);
 assert.ok(hits.some(h=>h.kind==='lightning'&&h.m===target),'The following dedicated mage skill still hits');
 assert.equal(cue('yokaiLaunch'),2);assert.equal(yokaiVolleys.size,0);
`);

check('yokai saved character switching clears live flames and the pending next attack', `
 mobs=[monster(p.x+700)];beginAttack('basic');advance(.721);const flames=[...projectiles];
 beginAttack('basic');advance(.1);const pending=action;assert.ok(!pending.yokaiFired);
 save();const saved=readCharacterSlot(0,true);assert.equal(saved.p.secondJob,'yokai');
 saved.custom.gender='female';localStorage.setItem(characterSlotKey(1),JSON.stringify(saved));
 activateCharacterSlot(1);assert.equal(isYokai(),true);assert.equal(custom.gender,'female');
 assert.ok(flames.every(r=>r.finished&&r.life===0));assert.equal(projectiles.length,0);
 assert.equal(yokaiVolleys.size,0);assert.equal(yokaiImpacts.length,0);assert.equal(yokaiIdleTime,0);
 pending.elapsed=1;advanceYokaiAttack(pending);assert.equal(projectiles.length,0,'The previous character cannot release a delayed attack');
 advance(.4);assert.equal(hits.length,0);save();assert.equal(readCharacterSlot(1,true).p.equipment.weapon,'orb');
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

console.log('All yokai combat, fox-idle, and dedicated-skill regression checks passed.');
