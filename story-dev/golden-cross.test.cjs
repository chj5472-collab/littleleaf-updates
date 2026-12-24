'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
const read=n=>fs.readFileSync(__dirname+'/dist/gear/'+n);
const kits=['greatsword','swordShield','dualBlades'];
function boot(kit,dir=1,gender='male'){
 const p={job:'warrior',equipment:{weapon:kit},map:2,hp:100,x:400,y:410,jobSkills:{doubleAttack:5}};
 const a={kind:'doubleAttack',hit:false,elapsed:0,dir,impactAt:kit==='greatsword'?.30:.12,duration:kit==='greatsword'?.64:.45};
 const draws=[],sounds=[],g={save(){},restore(){},translate(x,y){this.loc=[x,y]},scale(x,y){this.scaleXY=[x,y]},drawImage(...args){draws.push(args)}};
 const c=vm.createContext({p,action:a,custom:{gender},mobs:[],leafSound:{play(s){sounds.push(s)}},
  Image:class{complete=true;naturalWidth=2048;naturalHeight=1024},
  monsterHitHeight:m=>m.h,monsterHitHalfWidth:m=>m.w,basicPower:()=>100,
  damageMob(m,kind,d,v){assert.equal(kind,a.kind);assert.equal(d,dir);assert.ok(Math.abs(v-140)<.001);m.times.push(a.elapsed)},
  portraitLayer(id){const sheet=c.LeafJobSheets.sheets.find(s=>s.path==='assets/warrior/'+id+'.webp');return {naturalWidth:sheet.width,naturalHeight:sheet.height}}});
 c.window=c;c.JOB_SKILLS={doubleAttack:{cd:1.1}};for(const path of ['job-sheets.js','golden-cross.js'])vm.runInContext(String(read(path)),c);
 function mob(x,y,h=48,w=12){
  const m={x:p.x+x*dir,y:p.y+y,h,w,times:[],alive:true};c.mobs.push(m);return m;
 }
 return {a,p,c,mob,fx:c.LeafGoldenCross,g,draws,sounds};
}
for(const kit of kits)for(const gender of ['male','female'])test(gender+' '+kit+' eight geared poses, both facings and two contacts',()=>{
 const pack=zlib.gunzipSync(read('warrior/'+gender+'-'+kit+'.bin'));
 const sheet=JSON.parse(pack.subarray(0,pack.indexOf(10))).sheets.find(s=>s.move.startsWith('double'));
 for(const dir of [-1,1]){
  const {fx,a,mob,g,draws,sounds}=boot(kit,dir,gender),frames=new Set();
  const center=mob(116,-40),behind=mob(-50,0),corner=mob(205,-136,6,3),front=mob(45,-12),upper=mob(181,-131,13,7);
  for(let i=0;i<a.duration*100;i++){
   a.elapsed=i/100;fx.tick(.01);fx.step(a);assert.ok(a.hit);
   assert.ok(fx.pose(g,0,0,.85,a));assert.equal(g.scaleXY[0],dir);
   const [,x,y,w,h,l,t,W,H]=draws.pop(),k=x/w+y/h*4;
   assert.equal(w,sheet.width/sheet.cols);assert.equal(h,sheet.height/sheet.rows);
   assert.deepEqual([-l*w/W,-t*h/H].map(Math.round),sheet.frames[k].rig.root);
   assert.ok(sheet.frames[k].rig.weaponVisible);frames.add(k);
   fx.draw(g);if(draws.length){assert.deepEqual(g.scaleXY,[1.3*dir,1.3]);assert.deepEqual(g.loc,[400+116*dir,344]);draws.pop()}
  }
  assert.equal(frames.size,8);assert.equal(center.times.length,2);assert.equal(front.times.length,2);
  assert.equal(behind.times.length+corner.times.length,0);assert.equal(upper.times.length,2);
  assert.deepEqual(sounds,['greatswordSwing','heavySlash']);
 }
});
test('dropped frames, cancellation, map switch, repeated casts and fallback',()=>{
 const {a,c,p,fx,g,draws,mob}=boot('greatsword'),m=mob(116,-40);
 p.secondJob='darkKnight';fx.step(a);assert.equal(a.hit,false);p.secondJob=null;
 fx.image().complete=false;fx.step(a);assert.equal(a.hit,true);fx.image().complete=true;
 a.elapsed=.48;fx.step(a);fx.step(a);assert.equal(m.times.length,2);
 c.action=null;fx.tick(.01);fx.draw(g);assert.equal(draws.length,0);
 c.action={...a,elapsed:.26,cross:null,hit:false};fx.step(c.action);assert.equal(m.times.length,3);
 p.map++;fx.tick(.01);c.action.elapsed=.6;fx.step(c.action);fx.draw(g);assert.equal(draws.length,0);assert.equal(m.times.length,3);
});
test('normal field hitboxes and single-frame skips give the same two hits at 15–144 Hz',()=>{
 for(const hz of [15,30,60,144]){
  const {fx,a,c,mob,g,draws}=boot('dualBlades');
  for(let cast=0;cast<12;cast++){
   const target=mob(116,0,68,26);
   c.action={...a};
   for(let i=1;i<=Math.ceil(a.duration*hz);i++){
    c.action.elapsed=i/hz;fx.tick(1/hz);fx.step(c.action);
   }
   assert.equal(target.times.length,2);c.mobs.length=0;
   c.action=null;fx.tick(.7);fx.draw(g);assert.equal(draws.length,0);
  }
 }
});
test('all three weapons permit a second double attack at 500 ms, not before',()=>{
 const base=f=>fs.readFileSync(__dirname+'/../overlay/dist/'+f,'utf8');
 const jobs=base('jobs.js'),adv=base('adventurer.js'),noop=()=>{};
 for(const kit of kits){
  const {c,p}=boot(kit);
  Object.assign(p,{level:16,mp:100,dir:1});
  Object.assign(c,{portraitLayer:noop,started:true,menuOpen:false,action:null,cool:0,FIGHTER_TIMINGS:{},
   save:noop,msg:noop,refreshRan:noop,gainSlayerPride:noop,gainBladeRhythm:noop,buildPistonStack:noop,
   gainInnerQi:noop,empowerWithSouls:noop,isQiMaster:()=>false,isWildcard:()=>false,isBreaker:()=>false});
  vm.runInContext(base('jobs-data.js')+';this.def=JOB_SKILLS.doubleAttack;this.cds=jobCooldowns;',c);
  vm.runInContext(String(read('golden-cross.js')),c);
  vm.runInContext(adv.split('\n').filter(l=>/^const (greatsword|shield|dual)DoubleFrames=/.test(l)).join('\n')+'\n'+
   jobs.slice(jobs.indexOf('function castJobSkill('),jobs.indexOf('function addPlayerProjectile(')),c);
  assert.equal(c.def.cd,.5);assert.ok(c.castJobSkill('doubleAttack'));
  assert.equal(c.cds.doubleAttack,.5);
  const a=c.action;
  a.elapsed=.01;c.LeafGoldenCross.step(a);
  assert.ok(a.duration<=.5);
  c.action=null;c.cool=0;c.cds.doubleAttack-=.499;
  assert.equal(c.castJobSkill('doubleAttack'),false);
  c.cds.doubleAttack=0;assert.ok(c.castJobSkill('doubleAttack'));
  assert.equal(p.mp,76);
 }
});
for(const kit of kits)test(kit+' both slashes start a pair and follow through knockback',()=>{
 const {a,c,fx,mob}=boot(kit);
 const moved=mob(116,0),dead=mob(116,0),removed=mob(116,0);
 fx.step(a);
 const step=f=>{a.elapsed=a.cross.start+f/50;fx.step(a)};
 step(5);
 assert.equal(moved.times.length,1);
 moved.x+=400;dead.alive=false;c.mobs.pop();
 const late=mob(116,0);
 step(11);assert.equal(moved.times.length,1);
 step(12);step(17);step(17);
 assert.deepEqual([moved,dead,removed,late].map(m=>m.times.length),[2,1,1,2]);
});
for(const kit of kits)for(const dir of [-1,1])test(kit+' '+dir+' either blade gives two hits total, including second-only tip',()=>{
 for(const hz of [15,30,60,144]){
  const {a,fx,mob}=boot(kit,dir);
  const lower=mob(151,0,7,3),upper=mob(181,-131,13,7),both=mob(116,0,68,26),outside=mob(280,0);
  for(let i=1;i<=Math.ceil(a.duration*hz);i++){
   a.elapsed=i/hz;fx.step(a);
   if(lower.times.length===1)lower.x+=dir*400;
  }
  assert.deepEqual([lower,upper,both,outside].map(m=>m.times.length),[2,2,2,0]);
  assert.ok(lower.times[0]>=a.cross.start+10/50-1e-7);
 }
});
