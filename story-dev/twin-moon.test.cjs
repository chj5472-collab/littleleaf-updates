'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=process.env.LEAF_TEST_DIST||path.join(__dirname,'../overlay/dist');
const base=f=>fs.readFileSync(path.join(root,f),'utf8');
function patched(name){
 let s=base(name);
 for(const [file,old,value] of require('./rules.json'))if(file===name){
  assert.equal(s.split(old).length,2,old.slice(0,60));s=s.replace(old,()=>value);
 }
 return s;
}
function slice(s,a,b){
 const start=s.indexOf(a),end=s.indexOf(b,start+1);
 assert.ok(start>=0&&end>start,a);return s.slice(start,end);
}
const game=patched('game.js'),jobs=base('jobs.js'),hero=base('adventurer.js');
const effect=fs.readFileSync(path.join(__dirname,'dist/gear/twin-moon.js'),'utf8');
const contacts=slice(game,"if(kind==='earthQuake'&&amount>0&&window.LeafTwinMoon","if(m.trialTarget){StoryTrial.contact");
const setupCode=[
 slice(hero,'const twinMoonFrames=','function drawTwinMoon('),
 slice(jobs,'function castJobSkill(','function addPlayerProjectile('),
 slice(jobs,'function hitTwinMoon(','function moveBackstep('),
 'function damageMob(m,kind,dir,amount,stun,sound=true){',
 contacts,'m.hits.push({amount,stun,sound,dir});if(m.fragile)m.alive=false;}',
 'function step(dt){const previousElapsed=action.elapsed;action.elapsed+=dt;',
 slice(game,"if(action.spinWeapon){\n  if(previousElapsed<twinMoonFrames","if(action.kind==='ironGuard')"),
 slice(game,'if(!action.hit&&action.elapsed>=(action.impactAt??.12))','if(backstepping)moveBackstep('),'}',
 'this.frames=twinMoonFrames;this.reach=twinMoonReach;'
].join('\n');
function setup(weapon='greatsword',dir=1,rank=4){
 const p={job:'warrior',jobSkills:{earthQuake:rank},level:29,hp:100,mp:100,map:1,x:500,y:500,dir,equipment:{weapon}};
 const noop=()=>{},sounds=[],c=vm.createContext({p,sounds,started:true,action:null,menuOpen:false,cool:0,mobs:[],
  leafSound:{play:name=>sounds.push(name)},basicPower:()=>100,monsterHitHeight:()=>64,save:noop,msg:noop,
  FIGHTER_TIMINGS:{},equippedWeapon:()=>weapon,refreshRan:noop,gainSlayerPride:noop,empowerWithSouls:noop,
  gainBladeRhythm:noop,buildPistonStack:noop,gainInnerQi:noop});
 c.window=c;
 vm.runInContext(base('jobs-data.js')+';this.def=JOB_SKILLS.earthQuake;this.cds=jobCooldowns;',c);
 vm.runInContext(effect,c);vm.runInContext(setupCode,c);
 c.basicPower=()=>100;c.applyHit=c.applyJobSkill;
 c.isQiMaster=c.isWildcard=c.isBreaker=()=>false;
 c.add=(x,y)=>{const m={alive:true,x:500+x,y:500+y,hits:[]};c.mobs.push(m);return m};
 assert.ok(c.castJobSkill('earthQuake'));
 return c;
}
test('story loads both layers and leaves the advanced jobs and original save key intact',()=>{
 const html=patched('index.html'),tag='gear/twin-moon.js';
 assert.equal(html.split(tag).length,2);assert.ok(html.indexOf(tag)>html.indexOf('jobs-data.js'));
 for(const back of [true,false])assert.ok(game.includes('LeafTwinMoon.draw(ctx,p,action,'+back+',twinMoonFrames,twinMoonReach,'));
 const c=setup(),fx=c.LeafTwinMoon;
 assert.deepEqual([c.def.min,c.def.max,c.def.cd,c.def.mp],[25,4,7,35]);
 assert.match(c.def.desc(4),/푸른 달.*400%.*2초/);
 assert.ok(fx.active(c.p,c.action));assert.ok(!fx.active(c.p,null));
 assert.ok(!fx.active(c.p,{...c.action,kind:'bladeRing'}));
 assert.ok(!fx.active({...c.p,job:'mage'},c.action));
 for(const job of ['paladin','darkKnight','bladeDancer']){
  c.p.secondJob=job;assert.ok(!fx.active(c.p,c.action));assert.doesNotMatch(c.def.desc(4),/푸른 달/);
 }
});
for(const weapon of ['greatsword','dualBlades','swordShield'])for(const dir of [-1,1])
 test(weapon+' '+dir+' native costs, hit windows, area and stun at 15/60/144 Hz and after a stalled frame',()=>{
  for(const [rank,hz] of [[1,15],[2,60],[3,144],[4,0]]){
   const c=setup(weapon,dir,rank);
   assert.deepEqual([c.action.spinWeapon,c.action.dir,c.action.duration,c.action.impactAt,c.frames[14]],[weapon,dir,1.6,.66,1.06]);
   assert.equal(c.p.mp,65);assert.equal(c.cds.earthQuake,7);
   const a=c.add(-160,-240),b=c.add(160,80),outside=[c.add(161,0),c.add(0,-241),c.add(0,81),c.add(-161,0)];
   const dead=c.add(0,0);dead.fragile=true;
   if(!hz)c.step(1.25);
   else for(let i=0;i<1.45*hz;i++){
    c.step(1/hz);
    assert.equal(a.hits.length,Number(c.action.elapsed>=.66)+Number(c.action.elapsed>=1.06));
   }
   assert.deepEqual(a.hits.map(h=>h.amount),[200+50*rank,200+50*rank]);
   assert.deepEqual(b.hits.map(h=>h.stun),[.45,1+rank*.25]);
   assert.deepEqual(a.hits.map(h=>h.sound),[true,true]);
   assert.deepEqual(b.hits.map(h=>h.sound),[false,false]);
   assert.equal(dead.hits.length,1);assert.ok(outside.every(m=>!m.hits.length));
   assert.deepEqual(c.sounds.slice().sort(),['twinMoonFinishSweep','twinMoonFinishWind','twinMoonSweep','twinMoonWind']);
  }
 });
test('24 distinct indexed 400x400 cels, with empty margins and a transparent background',()=>{
 const png=fs.readFileSync(path.join(__dirname,'dist/gear/twin-moon-vortex.png'));
 const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
 assert.deepEqual([w,h,png[24],png[25]],[2400,1600,8,3]);
 assert.equal(png[png.indexOf('tRNS')+4],0);
 const off=png.indexOf('IDAT'),data=require('node:zlib').inflateSync(png.subarray(off+4,off+4+png.readUInt32BE(off-4)));
 assert.equal(data.length,(w+1)*h);
 const seen=new Set();
 for(let k=0;k<24;k++){
  const cel=Buffer.alloc(400*400);let count=0;
  for(let y=0;y<400;y++){
   const row=(Math.floor(k/6)*400+y)*(w+1);assert.equal(data[row],0);
   const start=row+1+k%6*400;
   data.copy(cel,y*400,start,start+400);
   for(let x=0;x<400;x++)if(cel[y*400+x]){
    count++;
    if(x<8||x>=392||y<8||y>=392)assert.fail('clipped frame '+k);
   }
  }
  assert.ok(count>100,'empty frame '+k);
  seen.add(cel.toString('base64'));
 }
 assert.equal(seen.size,24);
});
test('two split passes use one preloaded sheet and all 24 cels, including precisely timed impacts',()=>{
 const c=setup(),fx=c.LeafTwinMoon,points=[],draws=[],stack=[];
 let loads=0;
 c.Image=class{constructor(){loads++}naturalWidth=2400;naturalHeight=1600};
 c.group={effects:'twin-moon-gale-blue iron-guard-pulse'};c.images=[];c.portraitLayer=id=>id;
 const warm=slice(game,'if(group.effects){',"}else if(!p.job){");
 vm.runInContext(warm,c);
 assert.equal(c.images[0],fx.prepare());assert.equal(c.images[0].src,'gear/twin-moon-vortex.png');
 assert.equal(c.images[1],'iron-guard-pulse');assert.equal(c.images.length,2);
 c.p.secondJob='paladin';c.images=[];vm.runInContext(warm,c);
 assert.deepEqual(c.images,['twin-moon-gale-blue','iron-guard-pulse']);c.p.secondJob=null;
 const g={imageSmoothingEnabled:true,save(){stack.push(this.imageSmoothingEnabled)},
  restore(){assert.ok(stack.length);this.imageSmoothingEnabled=stack.pop()},
  translate(x,y){points.push([x,y])},scale(x,y){assert.deepEqual([x,y],[c.action.dir,1])},
  drawImage(img,...args){assert.equal(img,fx.prepare());assert.equal(this.imageSmoothingEnabled,false);draws.push(args)},
  fillRect(...args){assert.ok(args.every(Number.isInteger))}};
 const draw=(a,back=false,left=0)=>fx.draw(g,c.p,a,back,c.frames,c.reach,left,0,960,640);
 assert.deepEqual([.10,.66,1.06,1.55].map(t=>fx.frameAt(t,c.frames)),[-1,9,16,-1]);
 for(const dir of [-1,1]){
  c.action.dir=dir;
  for(const hz of [30,60,144]){
   const seen=new Set(),a={...c.action};
   for(let i=0;i<1.6*hz;i++){
    a.elapsed=i/hz;
    const k=fx.frameAt(a.elapsed,c.frames);
    draws.length=0;draw(a,true);draw(a);
    if(k<0){assert.equal(draws.length,0);continue}
    seen.add(k);
    const x=(k%6)*400,y=Math.floor(k/6)*400;
    assert.deepEqual(draws,[[x,y,400,282,-200,-300,400,282],[x,y+282,400,118,-200,-18,400,118]]);
    assert.equal(g.imageSmoothingEnabled,true);assert.equal(stack.length,0);
   }
   assert.equal(seen.size,24);
  }
 }
 for(let i=0;i<3;i++){
  const a={...c.action,elapsed:.67};
  points.length=0;draw(a,false,1600);assert.equal(points.length,0);
  draw(a);assert.equal(points.length,1);
  for(let j=0;j<32;j++)assert.equal(fx.contact(a,false,384+j*7,468),j===0);
  points.length=0;draw(a);assert.equal(points.length,12);
  assert.deepEqual(points[1],[384,468]);
  a.elapsed=1.07;assert.ok(fx.contact(a,true,501,468));points.length=0;draw(a);
  assert.deepEqual(points,[[500,500],[501,468]]);
 }
 assert.equal(loads,1);assert.equal(stack.length,0);
});
