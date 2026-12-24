'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),test=require('node:test'),zlib=require('node:zlib');
const base=f=>fs.readFileSync(__dirname+'/../overlay/dist/'+f,'utf8'),gear=f=>fs.readFileSync(__dirname+'/dist/gear/'+f);
const jobs=base('jobs.js'),id='crescentSlash';
function patched(file){
 let src=base(file);
 for(const [n,a,b] of require('./rules.json'))if(file===n){
  assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b);
 }
 return src;
}
const game=patched('game.js');
function boot(weapon='greatsword',dir=1,gender='male'){
 const p={job:'warrior',equipment:{weapon,armor:true},map:3,level:22,x:900,y:500,hp:100,mp:100,dir,jobSkills:{[id]:5}};
 const noop=()=>{},sounds=[],c=vm.createContext({p,custom:{gender},mobs:[],atob,Image:class{naturalWidth=1920},
  started:true,menuOpen:false,cool:0,action:null,save:noop,hud:noop,refreshMenus:noop,learnedQuickSkill:noop,msg:noop,
  FIGHTER_TIMINGS:{},gainBladeRhythm:noop,buildPistonStack:noop,gainInnerQi:noop,empowerWithSouls:noop,
  gainSlayerPride:noop,refreshRan:noop,leafSound:{play:k=>sounds.push(k)},monsterHitHeight:m=>m.h,monsterHitHalfWidth:m=>m.w,
  damageMob:(m,key,d,amount)=>m.hits.push([key,d,amount]),moveFighterAttack:noop,applyHit:()=>assert.fail('duplicate native hit')});
 c.window=c;
 vm.runInContext(base('jobs-data.js')+';this.def=JOB_SKILLS;this.cds=jobCooldowns;this.activeJobSkills=activeJobSkills;this.old=activeJobSkills();',c);
 vm.runInContext(String(gear('crescent.js')),c);
 vm.runInContext(jobs.split('\n').find(l=>l.startsWith('function learnJobSkill('))+'\n'+jobs.slice(jobs.indexOf('function castJobSkill('),jobs.indexOf('function addPlayerProjectile('))+
  '\nthis.step=dt=>{LeafCrescent.tick(dt);if(action){action.elapsed+=dt;'+game.split('\n').find(l=>l.includes('LeafCrescent?.step(action)'))+';if(action.elapsed>=action.duration)action=null}}',c);
 c.isQiMaster=c.isWildcard=c.isBreaker=()=>false;c.basicPower=c.maxHP=c.maxMP=()=>100;c.equippedWeapon=()=>weapon;
 c.add=(x,y=0,h=68,w=26)=>{const m={x:900+dir*x,y:500+y,h,w,alive:true,hits:[]};c.mobs.push(m);return m};
 c.sounds=sounds;
 return c;
}
test('registration, SP, hotbar order, audio, actual cast cost and prerequisite levels',()=>{
 assert.equal(patched('index.html').split('gear/crescent.js').length,2);
 new vm.Script(patched('audio.js'));new vm.Script(game);
 const c=boot();assert.deepEqual([...c.activeJobSkills()],[...c.old,id]);
 c.p.jobSkills={};c.p.level=21;assert.equal(c.learnJobSkill(id),false);
 c.p.level=22;for(let i=0;i<5;i++)assert.ok(c.learnJobSkill(id));
 assert.equal(c.learnJobSkill(id),false);
 c.p.level=24;assert.equal(c.learnJobSkill('earthQuake'),false);c.p.level=25;assert.ok(c.learnJobSkill('earthQuake'));
 assert.ok(c.castJobSkill(id));assert.equal(c.p.mp,82);assert.equal(c.cds[id],5);
 c.step(.5);assert.equal(c.castJobSkill(id),false);
});
for(const kit of ['greatsword','dualBlades','swordShield'])for(const gender of ['male','female'])test(kit+' '+gender+' grip, feet, direction, piercing at multiple frame rates',()=>{
 const buf=zlib.gunzipSync(gear('warrior/'+gender+'-'+kit+'.bin'));
 const pack=JSON.parse(buf.subarray(0,buf.indexOf(10))).sheets;
 for(const dir of [-1,1])for(const hz of [15,60,144]){
  const c=boot(kit,dir,gender),drawn=new Set(),fx=c.LeafCrescent;
  let sheet;
  c.portraitLayer=name=>{sheet=pack.find(v=>v.path==='assets/warrior/'+name+'.webp');return {naturalWidth:sheet.width,naturalHeight:sheet.height}};
  const g={save(){},restore(){},translate(){},scale(d){assert.equal(d,dir)},drawImage(src,x,y,w,h,l,t,W,H){
   const k=x/w+y/h*sheet.cols;drawn.add(k);const frame=sheet.frames[k];
   assert.deepEqual([-l*w/W,-t*h/H].map(Math.round),frame.rig.root);assert.ok(frame.rig.weaponVisible)
  }};
  assert.ok(c.castJobSkill(id));
  const targets=[c.add(100),c.add(310),c.add(620)],miss=[c.add(-90),c.add(310,-175),c.add(855)];
  for(let i=0;i<2*hz;i++){
   if(c.action)assert.ok(fx.pose(g,0,0,.85,c.action));
   c.step(1/hz);
  }
  if(hz>=60)assert.equal(drawn.size,6);
  for(const m of targets)assert.deepEqual(m.hits,[[id,dir,350]]);
  for(const m of miss)assert.equal(m.hits.length,0);
  assert.equal(c.sounds.filter(x=>x==='crescentCast').length,1);
  assert.equal(c.sounds.filter(x=>x==='crescentHit').length,3);
 }
});
test('transparent center, limit of eight, missed frames and map reset',()=>{
 const c=boot();c.castJobSkill(id);const center=c.add(64,-65,2,1);
 c.step(.27);assert.equal(center.hits.length,0);
 const all=Array.from({length:10},()=>c.add(420));c.step(1.4);
 assert.equal(all.filter(m=>m.hits.length).length+center.hits.length,8);
 const d=boot();d.castJobSkill(id);d.step(.3);d.p.map++;const far=d.add(480);d.step(1);assert.equal(far.hits.length,0);
});
test('real sample headers, decoded sound reuse and impact throttling on effects bus',async()=>{
 const fx=boot().LeafCrescent,bus={},voices=[];
 const ctx={state:'running',currentTime:1,decodeAudioData:async bytes=>{
  assert.equal(Buffer.from(bytes).subarray(0,4).toString(),'OggS');return {bytes}
 },createBufferSource(){return {connect(){},start(){voices.push(this.buffer)}}},
 createGain(){return {gain:{},connect(b){assert.equal(b,bus)}}}};
 fx.prepareSound(ctx);fx.sound(ctx,bus,false);fx.sound(ctx,bus,true);fx.sound(ctx,bus,true);
 await new Promise(setImmediate);assert.equal(voices.length,2);assert.notEqual(voices[0],voices[1]);
 ctx.currentTime+=.1;fx.sound(ctx,bus,true);await new Promise(setImmediate);assert.equal(voices[2],voices[1]);
});
test('offscreen projectile still strikes, left and right share one cached atlas',()=>{
 for(const dir of [1,-1]){
  const c=boot('swordShield',dir),fx=c.LeafCrescent,draws=[];
  assert.equal(fx.preload(),fx.preload());
  const g={save(){},restore(){},translate(){},scale(d){assert.equal(d,dir)},drawImage(...args){draws.push(args)}};
  const target=c.add(310);c.castJobSkill(id);c.step(.22);fx.draw(g);
  assert.equal(draws.at(-1)[7],480);assert.equal(draws.at(-1)[8],320);
  c.cam=4000;c.W=900;draws.length=0;c.step(.7);fx.draw(g);
  assert.equal(draws.length,0);assert.equal(target.hits.length,1);
 }
});
