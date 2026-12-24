'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=process.env.LEAF_TEST_DIST||path.join(__dirname,'../overlay/dist');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function patched(f){
 let s=read(f);
 for(const [file,a,b] of require('./rules.json'))if(file===f){
  assert.equal(s.split(a).length,2,a);
  s=s.replace(a,()=>b);
 }
 return s;
}
const game=patched('game.js'),jobs=read('jobs.js'),adv=read('adventurer.js');
const tick=game.slice(game.indexOf('const previousElapsed=action.elapsed;'),game.indexOf(" if(action.kind==='skyBomb'&&!action.released)"));
function setup(weapon,dir=1){
 const noop=()=>{},p={job:'warrior',level:16,jobSkills:{megaSlash:4},hp:100,mp:100,map:1,x:500,y:500,dir,equipment:{weapon}};
 const hits=[],sounds=[],c=vm.createContext({p,hits,sounds,started:true,action:null,menuOpen:false,cool:0,jobCooldowns:{},
  mobs:[],WORLD:1200,leafSound:{play:k=>sounds.push(k)},basicPower:()=>100,damageMob:(...args)=>hits.push(args),
  FIGHTER_TIMINGS:{},equippedWeapon:()=>p.equipment.weapon,save:noop,msg:noop,refreshRan:noop,gainSlayerPride:noop,
  gainBladeRhythm:noop,buildPistonStack:noop,gainInnerQi:noop,empowerWithSouls:noop});
 c.window=c;
 vm.runInContext(read('jobs-data.js')+';this.def=JOB_SKILLS.megaSlash;this.active=activeJobSkills;this.jobCooldowns=jobCooldowns',c);
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/rush-slash.js','utf8'),c);
 const timings=adv.split('\n').filter(x=>/^const (dualMegaFrames|shieldMegaFrames|megaSlashFrames)=/.test(x)).join('\n');
 vm.runInContext(timings+'\n'+jobs.slice(jobs.indexOf('function castJobSkill('),jobs.indexOf('function addPlayerProjectile('))+
  '\nthis.step=(dt,stuckX=null)=>{'+tick+'}',c);
 c.basicPower=()=>100;c.isQiMaster=c.isWildcard=c.isBreaker=()=>false;
 c.cast=()=>c.castJobSkill('megaSlash');
 return c;
}
test('story loads dash after definitions, with both paint layers and unchanged save key',()=>{
 const html=patched('index.html');
 assert.ok(html.indexOf('gear/rush-slash.js')>html.indexOf('jobs-data.js'));
 new vm.Script(game);
 assert.match(game,/LeafRushSlash.paint\(ctx,action,false\)/);
 assert.match(game,/rush\?\.pose\?\?action/);
 assert.match(game,/LeafRushSlash.paint\(ctx,action,true\)/);
 const c=setup('greatsword');
 assert.equal(c.active()[1],'megaSlash');assert.equal(c.def.name,'돌진 베기');
 assert.match(c.def.desc(1),/240%/);assert.match(c.def.desc(4),/360%/);
});
for(const weapon of ['greatsword','dualBlades','swordShield'])for(const dir of [-1,1]){
 test(weapon+' '+dir+' sweeps each enemy once even on a long frame',()=>{
  const c=setup(weapon,dir);
  c.mobs=[-50,0,130,259,365,366,45].map((d,i)=>({alive:true,x:500+d*dir,y:i===6?650:500}));
  assert.ok(c.cast());assert.equal(c.p.mp,76);assert.equal(c.jobCooldowns.megaSlash,3);
  c.step(.05);assert.equal(c.hits.length,0);
  c.step(.24);c.step(.17);
  assert.equal(c.p.x,500+260*dir);assert.equal(c.action.hit,true);
  assert.deepEqual(c.hits.map(h=>h[0]),c.mobs.slice(1,5));
  assert.ok(c.hits.every(h=>h[2]===dir&&h[3]===360));
  c.action=null;c.cool=0;assert.equal(c.cast(),false);
  c.jobCooldowns.megaSlash=0;assert.ok(c.cast());c.step(.35);
  assert.equal(c.p.mp,52);assert.equal(c.sounds.length,2);
 });
}
test('edges, restraint, interruption and insufficient MP',()=>{
 const c=setup('greatsword');
 c.p.mp=1;assert.equal(c.cast(),false);c.p.mp=100;c.p.x=1150;
 assert.ok(c.cast());c.step(.2);assert.equal(c.p.x,1165);
 c.p.x=800;c.step(.02,800);assert.equal(c.p.x,800);
 c.p.map++;c.step(.05);assert.equal(c.p.x,800);
});
test('both effect passes restore canvas state throughout the dash',()=>{
 const c=setup('dualBlades');c.cast();
 let depth=0,paths=0;
 const frames=new Set();
 c.Image=class{naturalWidth=1536};
 const sheet=c.LeafRushSlash.image();
 assert.equal(sheet.src,'gear/rush-slash.png');
 assert.equal(c.LeafRushSlash.image(),sheet);
 const png=fs.readFileSync(path.join(__dirname,'dist',sheet.src));
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1536,832]);
 const g=new Proxy({globalAlpha:1,save(){depth++},restore(){depth--},fillRect(){paths++},drawImage(img,x,y){
  assert.equal(img,sheet);frames.add(x+','+y);
 }},{get:(o,k)=>o[k]??(()=>{})});
 for(let i=0;i<28;i++){
  c.step(1/60);
  for(const front of [false,true])c.LeafRushSlash.paint(g,c.action,front);
  assert.equal(depth,0);
 }
 assert.equal(frames.size,24);assert.ok(paths>100);assert.ok(Math.abs(c.p.x-760)<1e-6);
});
test('a kill starting a cutscene cancels the remaining sweep',()=>{
 const c=setup('greatsword');
 c.mobs=[530,550].map(x=>({x,y:500,alive:true}));
 c.damageMob=m=>{c.hits.push(m);c.action=null};
 c.cast();c.step(.24);
 assert.equal(c.action,null);assert.equal(c.hits.length,1);
});
