'use strict';

// Real game-path regressions; no browser or player save is used.
// node automation/test-elemental-vortex.cjs /path/to/assembled/dist
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..'),overlay=path.join(root,'overlay','dist');
const explicit=process.argv[2]||process.env.LITTLELEAF_BASE_DIST;
const base=(explicit?[path.resolve(explicit)]:[path.join(root,'game','dist'),path.join(root,'dist')])
 .find(dir=>fs.existsSync(path.join(dir,'game.js')));
assert.ok(base,'Pass an assembled dist directory or set LITTLELEAF_BASE_DIST');
const scripts=['jobs-data.js','gear-look.js','audio.js','toolbox.js', 'archer.js','mage.js','druid.js', 'druid-garden-art.js', 'druid-garden.js', 'druid-link-art.js', 'druid-link.js','elemental-status.js','season-crown.js','earth-barrage.js','lightning-judgment.js','elemental-vortex.js','stats.js','loot.js','king-slime.js','fighter-hand-frames.js','fighter.js','adventurer.js','game.js','warrior-fx.js','jobs.js','water.js'];
const sources=scripts.map(file=>[file,fs.readFileSync(fs.existsSync(path.join(overlay,file))?path.join(overlay,file):path.join(base,file),'utf8')]);
function boot(){
 const elements=new Map(),storage=new Map();
 const graphics=new Proxy({},{get:(target,key)=>key in target?target[key]:()=>{}});
 const element=()=>({style:{},dataset:{},hidden:false,ended:false,paused:true,currentTime:0,duration:3.033333,
  classList:{add(){},remove(){},toggle(){}},getContext:()=>graphics,append(){},focus(){},querySelectorAll:()=>[],
  getAttribute(name){return this[name]??null;},setAttribute(name,value){this[name]=value;},
  play(){this.paused=false;this.ended=false;return Promise.resolve();},pause(){this.paused=true;}});
 const context=vm.createContext({document:{getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id);},createElement:element,querySelectorAll:()=>[]},
  window:{addEventListener(){},navigator:{maxTouchPoints:0}},localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,String(v)),removeItem:key=>storage.delete(key)},
  Image:class {constructor(){this.complete=true;this.naturalWidth=4096;this.naturalHeight=1024;}decode(){return Promise.resolve();}},performance:{now:()=>0},requestAnimationFrame(){},refreshMenus(){},refreshCharacter(){},updateQuickbar(){},assert,console,Math});
 for(const [file,source]of sources)vm.runInContext(source,context,{filename:file});
 const run=(source,name='vortex-regression')=>vm.runInContext(source,context,{filename:name});
 run(`
  started=true;menuOpen=null;characterCreated=true;
  p.job='mage';p.secondJob='elementalMaster';p.level=60;p.equipment={weapon:'distanceStaff',armor:true};p.jobSkills={};
  initJobState();loadMap(2);restoreCharacterQuickbar();
  p.x=1000;p.y=GROUND;p.vx=p.vy=0;p.dir=1;p.mp=maxMP();p.hp=maxHP();cam=cameraForPlayer();immune=999;
  action=null;cool=0;jobCooldowns={};mobs=[];p.crownMask=0;p.crownOrder=[];p.crownBoostRemaining=0;
  const cues=[];leafSound.play=name=>cues.push({name,at:time});
  const hits=[],realDamageMob=damageMob;
  damageMob=function(m,kind,dir,amount,...rest){
   const before=m.hp,result=realDamageMob(m,kind,dir,amount,...rest);
   if(kind==='elementalVortex'&&before>0){hits.push({m,kind,dir,amount,before,after:m.hp,hurt:m.hurt,knock:m.knock,elapsed:action?.elapsed});if(m.testStationary){m.knock=0;m.recoil=0;}}
   return result;
  };
  function advance(seconds){while(seconds>1e-9){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
  function learn(rank=1){for(let i=0;i<rank;i++)assert.equal(learnJobSkill('elementalVortex'),true);}
  function testMonster(x,y=GROUND){return {...spawn(x),x,home:x,y,base:y,hp:1000000,maxHP:1000000,alive:true,stun:100,knock:0,testStationary:true};}
  function close(a,b,label,tolerance=1e-7){assert.ok(Math.abs(a-b)<=tolerance,label+' ('+a+' vs '+b+')');}
  function statuses(m){return [...activeElementalElements(m)].sort();}
  function cue(name){return cues.filter(c=>c.name===name).length;}
  function finishCutin(){assert.ok(action?.cutin);$('spiritCutin').ended=true;update(0);assert.equal(action.cutin,false);}
  function start(){assert.equal(castJobSkill('elementalVortex'),true);const cast=action;finishCutin();return cast;}
  function resetCast(){closeSpiritCutin();action=null;cool=0;jobCooldowns={};p.mp=maxMP();}
 `);
 return {run};
}
function check(name,code){boot().run(code,name);console.log('PASS '+name);}

check('vortex level 50 free rank, quickslot and saved keyboard assignment',`
 const initial=p.mp;assert.equal(castJobSkill('elementalVortex'),false);assert.equal(p.mp,initial);
 p.level=49;assert.equal(learnJobSkill('elementalVortex'),false);
 p.level=50;const available=advancementPoints();assert.equal(learnJobSkill('elementalVortex'),true);assert.equal(advancementPoints(),available);assert.equal(learnJobSkill('elementalVortex'),false);
 p.level=51;assert.equal(learnJobSkill('elementalVortex'),false);
 p.level=52;assert.equal(learnJobSkill('elementalVortex'),false);
 p.level=60;
 assert.equal(p.jobSkills.elementalVortex,1);assert.equal(learnJobSkill('elementalVortex'),false);
 assert.equal(activeJobSkills().filter(id=>id==='elementalVortex').length,1);
 assert.ok(quickConfig.slots.includes('elementalVortex'),'The learned ultimate is in the visible quickbar');
 const control=keyboardControl('elementalVortex');assert.equal(placeOnKeyboard(control,'KeyJ'),true);save();
 const saved=readCharacterSlot(activeCharacterSlot,true);
 assert.equal(saved.p.jobSkills.elementalVortex,1);assert.ok(saved.p.desktopQuickbar.slots.includes('elementalVortex'));
 assert.equal(Object.hasOwn(saved,'action'),false);assert.equal(Object.hasOwn(saved,'mobs'),false);
 restoreCharacterSlot(activeCharacterSlot,true);initializeCharacterState();restoreCharacterQuickbar();
 assert.equal(controlOnKey('KeyJ'),control);assert.equal(p.jobSkills.elementalVortex,1);
 p.level=51;initJobState();assert.equal(p.jobSkills.elementalVortex,1,'Restoring at a lower level cannot keep an impossible rank');
`);

check('vortex MP, cooldown, grounded floor, platforms and sticky restrictions',`
 learn();p.mp=149;assert.equal(castJobSkill('elementalVortex'),false);assert.equal(p.mp,149);assert.equal(action,null);
 p.mp=maxMP();const original=p.mp;
 for(const [y,vy]of [[GROUND-100,0],[GROUND,-20]]){p.y=y;p.vy=vy;assert.equal(castJobSkill('elementalVortex'),false);assert.equal(p.mp,original);}
 p.y=GROUND;p.vy=0;kingFight={sticky:true};assert.equal(castJobSkill('elementalVortex'),false);kingFight=null;
 assert.ok(!jobCooldowns.elementalVortex);
 platforms=[{x:p.x-80,y:350,w:160}];p.y=350;
 assert.equal(castJobSkill('elementalVortex'),true,'Actual platforms count as ground support');
 assert.equal(p.mp,original-150);assert.equal(jobCooldowns.elementalVortex,60);assert.equal(action.originY,350);
 const after=p.mp;assert.equal(castJobSkill('elementalVortex'),false);assert.equal(p.mp,after);
 closeSpiritCutin();action=null;assert.equal(castJobSkill('elementalVortex'),false,'Cooldown blocks another cast');
`);

check('vortex cut-in pauses combat and movement, then resumes at the first contact frame',`
 learn();custom.gender='male';const target=testMonster(p.x+380);mobs=[target];
 const before=p.mp,startX=p.x;assert.equal(placeOnKeyboard(keyboardControl('elementalVortex'),'KeyJ'),true);
 handleKeyDown({code:'KeyJ',repeat:false,preventDefault(){},stopPropagation(){}});keys.clear();
 assert.equal(action?.kind,'elementalVortex');assert.equal(action.cutin,true);assert.equal(p.mp,before-150);
 assert.ok($('spiritCutin').src.endsWith('/male-vortex-cutin.mp4'));assert.equal($('spiritCutin').paused,false);
 assert.equal(skillLocksMovement(),true);keys.add(bindings.right);jump();advance(2.9);
 assert.equal(action.elapsed,0);assert.equal(p.x,startX);assert.equal(p.y,GROUND);assert.equal(hits.length,0);
 assert.equal(cues.filter(c=>c.name.startsWith('vortex')).length,0,'The attack sound does not start during the cinematic');
 finishCutin();assert.equal(cue('vortexGate'),1);advance(5/12-.002);assert.equal(hits.length,0);
 advance(.004);assert.equal(hits.length,1);assert.deepEqual(statuses(target),['earth','fire','ice','volt']);
 assert.equal(cue('vortexRise'),1);assert.equal(p.x,startX);keys.clear();
`);

for(const dir of [-1,1])check('vortex seven rising hits, final slam, twelve unique targets and all elements facing '+dir,`
 learn();assert.equal(learnJobSkill('seasonCrown'),true);p.dir=${dir};p.x=1750;cam=cameraForPlayer();
 const ahead=Array.from({length:15},(_,i)=>testMonster(p.x+p.dir*(100+i*22)));
 const behind=testMonster(p.x-p.dir*220),far=testMonster(p.x+p.dir*1300),high=testMonster(p.x+p.dir*380,GROUND-550);
 mobs=[...ahead,behind,far,high];const power=basicPower(),cast=start();
 advance(2.51);
 assert.equal(action,null);assert.equal(hits.length,12*8);assert.equal(new Set(hits.map(h=>h.m)).size,12);
 for(const m of new Set(hits.map(h=>h.m))){
  const contacts=hits.filter(h=>h.m===m);assert.equal(contacts.length,8);
  assert.equal(contacts.filter(h=>Math.abs(h.amount-power*3.5)<1e-7).length,7);
  assert.equal(contacts.filter(h=>Math.abs(h.amount-power*20)<1e-7).length,1);
  for(const hit of contacts){close(hit.before-hit.after,hit.amount,'Actual HP follows each individual impact');assert.ok(hit.hurt>0);assert.ok(Math.abs(hit.knock)>0);assert.equal(hit.dir,${dir});}
  assert.deepEqual(statuses(m),['earth','fire','ice','volt']);
 }
 for(const m of [behind,far,high,...ahead.filter(m=>!cast.elementalVortex.targets.has(m))])assert.equal(m.hp,1000000,'Outside the visible attack region or target limit remains unharmed');
 assert.equal(cast.elementalVortex.targets.size,12);assert.equal(p.crownMask,0,'Applying four statuses does not charge the explosion passive');
 assert.equal(cue('hit'),8,'One contact cue serves every victim of each beat');
 assert.deepEqual(cues.filter(c=>c.name.startsWith('vortex')).map(c=>c.name),['vortexGate','vortexRise','vortexGather','vortexFall','vortexImpact']);
 const total=hits.length;advance(4.1);assert.equal(hits.length,total);assert.ok(mobs.every(m=>activeElementalElements(m).length===0));
`);

check('vortex single master rank uses fixed damage and independent elemental application',`
 learn(1);const target=testMonster(p.x+380);mobs=[target];const power=basicPower();start();advance(2.51);
 assert.equal(hits.length,8);assert.equal(hits.filter(h=>Math.abs(h.amount-power*3.5)<1e-7).length,7);
 assert.equal(hits.filter(h=>Math.abs(h.amount-power*20)<1e-7).length,1);
 assert.deepEqual(statuses(target),['earth','fire','ice','volt']);
 assert.equal(target.elementalShock,target.elementalStates.volt,'Existing shock visuals use the same live status');
`);

check('vortex live area contact admits newcomers, rejects departures and follows rising height',`
 learn();const departing=testMonster(p.x+350),incoming=testMonster(p.x+1300),elevated=testMonster(p.x+420,GROUND-405);
 mobs=[departing,incoming,elevated];start();advance(.43);
 assert.equal(hits.filter(h=>h.m===departing).length,1);assert.equal(hits.filter(h=>h.m===incoming).length,0);assert.equal(hits.filter(h=>h.m===elevated).length,0,'Early ground fragments do not damage the high platform');
 departing.x=departing.home=p.x+1300;incoming.x=incoming.home=p.x+380;advance(2.1);
 assert.equal(hits.filter(h=>h.m===departing).length,1,'Leaving the area stops later contacts');
 assert.equal(hits.filter(h=>h.m===incoming).length,7,'An entering enemy receives the remaining six rises and slam');
 const highHits=hits.filter(h=>h.m===elevated);assert.ok(highHits.length>0&&highHits.length<7);assert.ok(highHits.every(h=>h.elapsed>=9/12-1e-7),'Fragments must reach the elevated monster');
 assert.ok(highHits.every(h=>h.elapsed<23/12),'The ground slam does not hit a platform above its eruption');
`);

check('vortex used target slots are not recycled after death or removal',`
 learn();const originals=Array.from({length:12},(_,i)=>testMonster(p.x+300+i*10)),reserve=testMonster(p.x+950);
 mobs=[...originals,reserve];const cast=start();advance(.43);assert.equal(hits.length,12);assert.equal(cast.elementalVortex.targets.size,12);
 const dead=originals[0],removed=originals[1];realDamageMob(dead,'basic',1,dead.hp+1,0,false);mobs=mobs.filter(m=>m!==removed);
 advance(2.1);assert.equal(hits.filter(h=>h.m===dead).length,1);assert.equal(hits.filter(h=>h.m===removed).length,1);
 assert.equal(hits.filter(h=>h.m===reserve).length,0,'The ultimate never exceeds twelve distinct victims');
 assert.equal(reserve.hp,1000000);assert.deepEqual(statuses(dead),[]);
`);

check('vortex a lethal first hit neither reapplies statuses to a corpse nor repeats damage',`
 learn();const target=testMonster(p.x+380);target.hp=1;mobs=[target];start();advance(2.51);
 assert.equal(hits.length,1);assert.equal(target.alive,false);assert.equal(target.hp,0);assert.deepEqual(statuses(target),[]);
 assert.equal(cue('hit'),1);assert.equal(cue('vortexImpact'),1,'The final visual still has its own impact sound when the target is already dead');
`);

check('vortex large updates retain all beats once and duplicate references cannot double-hit',`
 learn();const target=testMonster(p.x+380);mobs=[target,target];const cast=start();update(2);
 assert.equal(hits.length,8);assert.equal(cue('hit'),8);assert.equal(cue('vortexImpact'),1);
 advanceElementalVortex(cast);advanceElementalVortex(cast);assert.equal(hits.length,8,'Repeated processing does not replay a drained event');
 update(1);assert.equal(action,null);assert.equal(hits.length,8);assert.equal(cast.elementalVortex.targets.size,1);
`);

check('vortex missing video and playback timeout fall back to an active spell',`
 learn();const target=testMonster(p.x+380);mobs=[target];
 assert.equal(castJobSkill('elementalVortex'),true);action.clipFailed=true;update(.01);assert.equal(action.cutin,false);advance(.42);assert.equal(hits.length,1);
 resetCast();hits.length=0;cues.length=0;assert.equal(castJobSkill('elementalVortex'),true);advance(5.98);
 assert.equal(action.cutin,true);assert.equal(action.elapsed,0);assert.equal(hits.length,0);
 advance(.04);assert.equal(action.cutin,false);assert.equal(cue('vortexGate'),1);advance(.43);assert.equal(hits.length,1);
`);

check('vortex empty area still completes without inventing victims or statuses',`
 learn();mobs=[];const before=p.mp;const cast=start();assert.equal(p.mp,before-150);advance(2.51);
 assert.equal(action,null);assert.equal(hits.length,0);assert.equal(cast.elementalVortex.targets.size,0);assert.equal(cue('hit'),0);
 assert.equal(cue('vortexImpact'),1);assert.equal(p.crownMask,0);
`);

check('vortex map travel and character reset cancel pending cinematic and combat state',`
 learn();mobs=[testMonster(p.x+380)];castJobSkill('elementalVortex');advance(.2);loadMap(3);
 assert.equal(action,null);assert.equal($('spiritCutin').hidden,true);hits.length=0;cues.length=0;immune=999;advance(3);
 assert.equal(hits.length,0);assert.equal(cues.filter(c=>c.name.startsWith('vortex')).length,0);
 p.y=GROUND;p.vy=0;p.mp=maxMP();jobCooldowns={};cool=0;mobs=[testMonster(p.x+380)];start();advance(.43);assert.ok(hits.length>0);
 resetCharacter();assert.equal(action,null);hits.length=0;cues.length=0;started=true;mobs=[];immune=999;advance(3);
 assert.equal(hits.length,0);assert.equal(cues.filter(c=>c.name.startsWith('vortex')).length,0);
`);

for(const cancel of ['p.hp=0','p.secondJob=null','p.equipment.weapon=null'])check('vortex cannot continue after invalid caster state: '+cancel,`
 learn();const target=testMonster(p.x+380);mobs=[target];const cast=start();advance(.43);const before=hits.length;
 ${cancel};advanceElementalVortex(cast);assert.equal(cast.elementalVortex.cancelled,true);
 cast.elapsed=2;advanceElementalVortex(cast);assert.equal(hits.length,before);
`);

check('vortex all thirty-six atlas cells and eight native poses render for both genders and facings',`
 learn();const draws=[],scales=[],requested=[],g={save(){},restore(){},translate(){},scale(x,y){scales.push([x,y]);},drawImage(...args){draws.push(args);}};
 const sheets={male:{complete:true,naturalWidth:3072,naturalHeight:384},female:{complete:true,naturalWidth:3072,naturalHeight:384}};
 mageAppearanceImage=view=>{requested.push(view);return sheets[custom.gender];};
 const map=[0,0,1,1,2,2,2,3,3,3,3,3,4,4,4,4,4,4,4,5,5,5,6,6,6,7,7,7,0,0];
 for(const gender of ['male','female'])for(const dir of [-1,1]){
  custom.gender=gender;p.dir=dir;
  for(let frame=0;frame<30;frame++){
   const pose={kind:'elementalVortex',elapsed:(frame+.1)/12,duration:2.5,dir};
   assert.equal(drawMageMotion(g,100,300,.85,0,pose),true);
   const call=draws.at(-1);assert.equal(call[0],sheets[gender]);assert.equal(call[1],map[frame]*384);
   assert.equal(call[3],384);assert.equal(call[4],384);close(call[5]/call[7],-160/384,'Stable horizontal anchor');close(call[6]/call[8],-376/384,'Stable foot anchor');
   assert.equal(scales.at(-1)[0],dir);assert.equal(requested.at(-1),'elementalVortex');
  }
 }
 const art=Object.fromEntries(Array.from({length:9},(_,i)=>['vortex-reborn-'+i,{id:i,complete:true,naturalWidth:4096,naturalHeight:1024}]));
 portraitLayer=name=>art[name];const captures=[],transforms=[];
 ctx.drawImage=(...args)=>captures.push(args);ctx.scale=(x,y)=>transforms.push([x,y]);
 for(const dir of [-1,1]){
  resetCast();p.dir=dir;const cast=start();
  for(let frame=0;frame<36;frame++){
   cast.elapsed=elementalVortexFrameTime(frame);assert.equal(elementalVortexEffectFrame(cast),frame);assert.equal(drawElementalVortex(cast),true);
   const call=captures.at(-1),slot=frame%4;
   assert.equal(call[0],art['vortex-reborn-'+Math.floor(frame/4)]);assert.equal(call[1],slot*1024);assert.equal(call[2],0);
   assert.deepEqual(call.slice(3),[1024,1024,-300,-850/1024*580,600,580]);assert.deepEqual(transforms.at(-1),[dir*1.125,1.125]);
  }
  cast.cutin=true;assert.equal(drawElementalVortex(cast),false,'No attack effect overlays the cinematic');
 }
 assert.equal(draws.length,120);assert.equal(captures.length,72);
`);

check('vortex original size times 1.5, centered 160 ahead with actual contact across the visible circle',`
 learn();const cast=start(),scale=.75*1.5;
 close(cast.elementalVortex.centerX-p.x,160,'Center directly in front');
 for(const beat of elementalVortexBeats.filter(b=>b.phase)){
  const b=elementalVortexBounds(cast,beat),oldWidth=540*.75;
  close((b.right+b.left)/2,cast.elementalVortex.centerX,'Shared render/hit center');
  close(b.right-b.left,oldWidth*1.5,'One and a half times original width');
  const top=beat.phase==='slam'?320:elementalVortexRiseTops[beat.index];
  close(b.bottom-b.top,(725-top)*scale,'One and a half times original vertical reach');
 }
 const near=testMonster(p.x+60),rearOverlap=testMonster(p.x-90),newReach=testMonster(p.x+430),outside=testMonster(p.x+640),behind=testMonster(p.x-300);
 mobs=[near,rearOverlap,newReach,outside,behind];advance(2.51);
 for(const m of [near,rearOverlap,newReach])assert.equal(hits.filter(h=>h.m===m).length,8);
 for(const m of [outside,behind])assert.equal(hits.filter(h=>h.m===m).length,0);
`);

check('camera fits the vortex on either side, close to world borders and above platforms',`
 learn();
 for(const dir of [-1,1])for(const x of [160,WORLD/2,WORLD-160]){
  resetCast();p.x=x;p.dir=dir;p.y=GROUND;p.vy=0;
  const cast=start(),b=elementalVortexArtBounds(cast),nextCam=cameraForPlayer();
  assert.ok(b.left-nextCam>=10&&b.right-nextCam<=W-10,'Full width is visible: '+dir+' '+x);
  assert.ok(b.top>=12&&b.bottom<=H-12,'Ground cast fits vertically');
  if(x===WORLD/2)close(cast.elementalVortex.centerX,x+dir*160,'Ordinary cast center');
 }
 resetCast();p.x=WORLD/2;p.dir=1;platforms=[{x:p.x-100,y:300,w:200}];p.y=300;p.vy=0;
 const cast=start(),b=elementalVortexArtBounds(cast);cast.elapsed=1;
 const shift=elementalVortexCameraShift(cast);
 assert.ok(shift>0&&b.top+shift>=12-1e-7&&b.bottom+shift<=H-12+1e-7,'Elevated cast fits on screen');
 cast.elapsed=cast.duration;close(elementalVortexCameraShift(cast),0,'Camera returns smoothly after fade');
`);

check('continuous frame sampling crossfades atlas boundaries, impact keyframe and fade with missing-page fallback',`
 learn();const cast=start();
 const atlases=Object.fromEntries(Array.from({length:9},(_,i)=>['vortex-reborn-'+i,{id:i,complete:true,naturalWidth:4096,naturalHeight:1024}]));
 portraitLayer=name=>atlases[name];
 const blended=[],rendered=[],translations=[];
 const blend={globalAlpha:1,globalCompositeOperation:'source-over',save(){},restore(){},clearRect(){},drawImage(...args){blended.push({args,alpha:this.globalAlpha,mode:this.globalCompositeOperation});}};
 const canvas={getContext:()=>blend};
 elementalVortexBlendCanvas=canvas;ctx.drawImage=(...args)=>rendered.push(args);ctx.translate=(x,y)=>translations.push([x,y]);ctx.globalAlpha=1;
 for(let i=0;i<35;i++){
  cast.elapsed=(elementalVortexFrameTime(i)+elementalVortexFrameTime(i+1))/2;
  const sample=elementalVortexFrameSample(cast);
  assert.equal(sample.first,i);assert.equal(sample.next,i+1);close(sample.mix,.5,'Midpoint crossfade');
 }
 cast.elapsed=elementalVortexSpec.slamTime;
 assert.equal(elementalVortexEffectFrame(cast),28,'Impact frame aligns with impact beat');
 cast.elapsed=(elementalVortexFrameTime(3)+elementalVortexFrameTime(4))/2;
 assert.equal(drawElementalVortex(cast),true);assert.equal(blended.length,2);
 assert.equal(blended[0].args[0].id,0);assert.equal(blended[1].args[0].id,1);
 close(blended[0].alpha+blended[1].alpha,1,'No midframe opacity valley');assert.equal(blended[1].mode,'lighter');
 assert.equal(rendered[0][0],canvas);assert.equal(translations[0][0],cast.elementalVortex.centerX);
 atlases['vortex-reborn-1'].complete=false;cast.elapsed=elementalVortexFrameTime(4);
 assert.equal(drawElementalVortex(cast),true);assert.equal(rendered.at(-1)[0].id,0,'Late page retains nearest available art instead of going blank');
 cast.elapsed=cast.duration-.07;close(elementalVortexFrameSample(cast).opacity,.5,'Soft final fade');
 cast.elapsed=cast.duration;close(elementalVortexFrameSample(cast).opacity,0,'No residual flash at action end');
`);
