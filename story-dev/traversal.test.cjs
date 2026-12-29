'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const source=read('dist/maps/terrain-traversal.js');
const rules=JSON.parse(read('rules.json'));
function setup(){
 const document={createElement(){
  const calls=[];
  const g=new Proxy({getImageData:()=>({data:new Uint8ClampedArray(80*144*4)})},{get:(o,k)=>o[k]??((...a)=>calls.push([k,...a]))});
  return {calls,getContext:()=>g};
 }};
 const T=vm.runInNewContext(source+'\nTerrainTraversal',{document,Image:class { naturalWidth=640 }});
 const staticDecks=[{x:1335,y:457,w:260},{x:2486,y:470,w:272},{x:1887,y:366,w:820},{x:1826,y:262,w:292},{x:2047,y:158,w:520},{x:2485,y:54,w:273}];
 const map={storyId:'training',width:3000,platforms:staticDecks};
 const before=JSON.stringify(staticDecks);
 T.install(map);const decks=T.enter(map),movers=decks.filter(b=>b.movingTerrain);
 return {T,map,decks,movers,before};
}
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
function gravity(T,decks,p,dt){
 const old=p.y;p.vy+=1550*dt;p.y+=p.vy*dt;
 let floor=574;
 for(const b of decks){
  if(b.movingTerrain?T.landed(b,p.x,old,p.y,p.vy):p.x>b.x-12&&p.x<b.x+b.w+12&&old<=b.y+1&&p.y>=b.y&&p.vy>=0)
   floor=Math.min(floor,b.y);
 }
 if(p.y>=floor){p.y=floor;p.vy=0}
}
test('only opted-in maps gain collision decks; fixed terrain and old map list remain intact',()=>{
 const {T,map,decks,movers,before}=setup();
 assert.equal(movers.length,2);assert.equal(decks.length,map.platforms.length+2);
 assert.equal(JSON.stringify(map.platforms),before);
 const other={storyId:'flowers',platforms:[{x:1,y:2,w:3}]};
 T.install(other);assert.equal(other.traversal,undefined);
 assert.equal(T.enter(other),other.platforms);
 const p={x:2600,y:574,vx:0,vy:0};assert.equal(T.attach(other,p,-1),false);
 assert.equal(JSON.stringify(map.platforms),before);
});
for(const hz of [30,60,120]){
 test(`ladder and rope: climb both ways, stop, detach and respect combat locks at ${hz}Hz`,()=>{
  const {T,map}=setup(),dt=1/hz;
  const p={x:2602,y:574,vx:0,vy:0};
  assert.equal(T.attach(map,p,-1),true);
  for(let i=0;i<Math.ceil(.45*hz);i++)assert.equal(T.stepClimb(map,p,dt,{up:true}),true);
  assert.ok(p.y<574&&p.y>366);near(p.x,2600);
  const y=p.y;
  for(let i=0;i<hz;i++)assert.equal(T.stepClimb(map,p,dt,{}),true);
  near(p.y,y);near(p.vy,0);
  for(let i=0;i<Math.ceil(2*hz);i++)T.stepClimb(map,p,dt,{up:true});
  near(p.y,366);assert.equal(T.climbing(map),null);
  for(let i=0;i<Math.ceil(2*hz);i++)T.stepClimb(map,p,dt,{down:true});
  near(p.y,574);assert.equal(T.climbing(map),null);
  Object.assign(p,{x:2085,y:366,vx:0,vy:0});
  for(let i=0;i<Math.ceil(2*hz);i++)T.stepClimb(map,p,dt,{up:true});
  near(p.y,158);assert.equal(T.climbing(map),null);
  for(let i=0;i<hz/2;i++)T.stepClimb(map,p,dt,{down:true});
  assert.ok(T.climbing(map));assert.equal(T.stepClimb(map,p,dt,{horizontal:1}),false);assert.equal(T.climbing(map),null);
  assert.equal(T.attach(map,p,1),true);
  assert.equal(T.stepClimb(map,p,dt,{up:true,blocked:true}),false);assert.equal(T.climbing(map),null);
  p.x=2185;assert.equal(T.attach(map,p,1),false);
 });
 test(`moving decks carry hero without drift, permit jumps and drop-through at ${hz}Hz`,()=>{
  const {T,map,decks,movers,before}=setup(),dt=1/hz,[ferry,lift]=movers;
  let p={x:ferry.x+80,y:ferry.y,vx:0,vy:0};
  for(let i=0;i<hz*9;i++){T.advance(map,p,dt);gravity(T,decks,p,dt);near(p.x-ferry.x,80);near(p.y,ferry.y)}
  assert.ok(ferry.x>ferry.startX);
  // Re-enter resets the mechanism deterministically, then test the vertical lift.
  const again=T.enter(map),b=again.filter(b=>b.movingTerrain)[1];
  p={x:b.x+80,y:b.y,vx:0,vy:0};
  let reachedTop=false;
  for(let i=0;i<hz*7;i++){
   T.advance(map,p,dt);gravity(T,again,p,dt);near(p.x-b.x,80);near(p.y,b.y);
   if(b.y<55)reachedTop=true;
  }
  assert.ok(reachedTop);
  p.vy=-650;const beforeJump=p.y;T.advance(map,p,dt);gravity(T,again,p,dt);assert.ok(p.y<beforeJump);
  // Down-jump begins below the top and must not be immediately re-caught.
  p.y=b.y+2;p.vy=110;T.advance(map,p,dt);gravity(T,again,p,dt);assert.ok(p.y>b.y+1);
  assert.equal(JSON.stringify(map.platforms),before);
 });
}
test('one-way lift catches a falling hero from above but never from underneath',()=>{
 const {T,movers}=setup(),b=movers[1];
 b.prevY=300;b.y=295;
 assert.equal(T.landed(b,b.x+20,298,302,140),true);
 assert.equal(T.landed(b,b.x+20,304,312,140),false);
 assert.equal(T.landed(b,b.x+20,298,302,-120),false);
 assert.equal(T.landed(b,b.x-40,298,302,140),false);
});
test('traversal art and minimap use the current physical deck positions and same coordinate plane',()=>{
 const {T,map,movers}=setup(),records=[];
 const g=new Proxy({fillRect(...a){records.push([this.fillStyle,...a])},measureText(){return {width:100}}},{get:(o,k)=>o[k]??(()=>{})});
 const p={x:1600,y:457,vx:0,vy:0};
 T.advance(map,p,2); // advances one capped frame, then sample several normal ticks
 for(let i=0;i<120;i++)T.advance(map,p,1/60);
 T.draw(g,map,p,1300,1280,0,'↑ / ↓');
 assert.ok(records.some(r=>r[1]===Math.round(movers[0].x)&&r[2]===Math.round(movers[0].y)&&r[3]===220));
 records.length=0;T.minimap(g,map,x=>x/10,y=>y/10);
 assert.ok(records.some(r=>r[0]==='#71d8d1'&&r[1]===movers[0].x/10&&r[2]===movers[0].y/10));
 records.length=0;T.draw(g,map,p,0,500,0,'↑ / ↓');assert.equal(records.length,0);
});
test('runtime patches share collision data, existing remapped controls, draw and minimap hooks',()=>{
 const output=rules.map(r=>r[2]).join('\n');
 for(const part of ['maps/terrain-traversal.js','TerrainTraversal.install(MAPS[Story.ids.training])','TerrainTraversal.enter(MAPS[index])','TerrainTraversal.attach(MAPS[p.map],p,-1','TerrainTraversal.attach(MAPS[p.map],p,1','terrainTraversal?.advance','terrainTraversal?.stepClimb','terrainTraversal?.landed','TerrainTraversal.draw','TerrainTraversal.minimap'])
  assert.ok(output.includes(part),part);
 assert.match(read('lab.js'),/id="lab-map"[^]*function go\(i\)[^]*loadMap\(i\)/);
});
for(const hz of [30,60,120])test(`training decks clear the portal and adjacent landing margins at ${hz} Hz`,()=>{
 const {T,map,movers,decks}=setup();
 const p={x:2850,y:574,vy:0};
 assert.equal(T.surfaces(map.platforms),decks);
 assert.ok(574-movers[1].y<120);
 for(let i=0;i<16*hz;i++){
  T.advance(map,p,1/hz);
  for(const b of movers){
   assert.ok(574-b.y>20);
   for(const a of map.platforms)if(Math.abs(a.y-b.y)<20)
    assert.ok(a.x+a.w+24<=b.x||b.x+b.w+24<=a.x);
  }
 }
 T.enter({platforms:[]});
 assert.equal(T.surfaces(map.platforms),map.platforms);
});
test('descending lift distinguishes riders from a deliberate two-pixel drop at 40 Hz',()=>{
 for(const hz of [30,40,60,90,120]){
  const {T,map,decks,movers}=setup(),dt=1/hz,b=movers[1],p={x:b.x+80,y:b.y,vy:0};
  for(let i=0;i<hz*9;i++){
   T.advance(map,p,dt);gravity(T,decks,p,dt);near(p.y,b.y);
  }
  assert.ok(b.y>b.prevY);
  p.y+=2;p.vy=110;
  for(let i=0;i<5;i++){
   T.advance(map,p,dt);gravity(T,decks,p,dt);
   assert.ok(p.y>b.y+1&&p.vy>0,'down-jump caught at '+hz+' Hz');
  }
 }
});

test('ropes have no label, and ladders still show their controls',()=>{
 const {T,map}=setup(),labels=[];
 const g=new Proxy({fillText(s){labels.push(s)},measureText(){return {width:100}}},{get:(o,k)=>o[k]??(()=>{})});
 T.draw(g,map,{x:2085,y:245},1900,500,0,'↑ / ↓');
 assert.deepEqual(labels,[]);
 T.draw(g,map,{x:2600,y:415},2400,500,0,'↑ / ↓');
 assert.deepEqual(labels,['사다리 · ↑ / ↓']);
});
test('the top rung hint stays clear of boots, torso and nameplate',()=>{
 const {T,map}=setup(),points=[];
 const g=new Proxy({fillText(s,x,y){if(s.startsWith('사다리'))points.push(y)},measureText(){return {width:100}}},{get:(o,k)=>o[k]??(()=>{})});
 for(const y of [366,574])T.draw(g,map,{x:2600,y},2400,500,0,'↑ / ↓');
 assert.equal(points.length,2);
 assert.ok(points[0]>366+36&&points[0]<574-24);
 assert.ok(points[1]<574-125);
});
for(const hz of [30,60,120])test('airborne rope grabs, diagonal carry, high jump and release at '+hz+' Hz',()=>{
 const {T,map}=setup(),dt=1/hz;
 for(const vy of [-1000,-450,0,365]){
  T.enter(map);
  const p={x:2062,y:267,vx:260,vy,dir:1};
  assert.equal(T.stepClimb(map,p,dt,{horizontal:1}),false);
  assert(T.stepClimb(map,p,dt,{up:true,horizontal:1}));
  near(p.x,2085);near(p.vx,0);near(p.vy,0);near(p.y,267-145*dt);
  p.x+=260*dt;
  assert(T.stepClimb(map,p,dt,{up:true,horizontal:1}));
  const y=p.y;
  assert(T.stepClimb(map,p,dt,{}));near(p.y,y);
  assert(!T.stepClimb(map,p,dt,{up:true,horizontal:-1}));
  assert(!T.stepClimb(map,p,dt,{up:true,horizontal:-1}));
  assert(!T.climbing(map));
  assert(T.attach(map,p,-1));assert(T.climbing(map));
  assert(!T.stepClimb(map,p,dt,{up:true,blocked:true}));
 }
});
test('climb pose moves arms and boots with distance and freezes on a stationary hold',()=>{
 const {T,map}=setup(),p={x:2085,y:300,vy:100,dir:1};
 const frame={surface:{},unit:1.92,x:280,y:472,mask:127};
 function draw(){
  const calls=[];
  const g=new Proxy({},{get:(o,k)=>o[k]??((...a)=>calls.push([k,...a]))});
  assert(T.climber(g,map,p,frame));return calls;
 }
 assert(T.attach(map,p,-1));const first=draw();
 T.stepClimb(map,p,.05,{});assert.deepEqual(draw(),first);
 T.stepClimb(map,p,.1,{up:true});
 const second=draw();
 const poses=calls=>calls.find(x=>x[0]==='drawImage')[1].calls.filter(x=>x[0]==='drawImage');
 assert(poses(first).length>1);assert.notDeepEqual(poses(first),poses(second));
 T.stepClimb(map,p,.1,{down:true});assert.deepEqual(draw(),first);
 T.enter(map);assert(!T.climber({},map,p,frame));
});

// Run the actual patched jump handler and movement tick together. Jump and
// climb share one binding, and the key events may straddle a physics tick.
function movementScript(){
 let game=read('../overlay/dist/game.js');
 for(const [file,match,replacement] of rules)if(file==='game.js'){
  assert.equal(game.split(match).length,2,match.slice(0,65));
  game=game.replace(match,()=>replacement);
 }
 function part(start,end){
  const i=game.indexOf(start),j=game.indexOf(end,i);
  assert(i>=0&&j>i,start);return game.slice(i,j);
 }
 return new vm.Script(part('function ropeJumpFX(', 'function dropThrough(')+
  'function tick(dt){'+part('let d=((keys.has(bindings.right)', 'if(ranActive()){')+'}');
}
const movement=movementScript();
function hanging(){
 const {T,map,decks}=setup(),sounds=[];
 const p={map:0,x:2085,y:302,vx:0,vy:0,dir:1,directKeys:true};
 const c={p,T,map,sounds,MAPS:[map],TerrainTraversal:T,platforms:decks,WORLD:map.width,GROUND:574,playerWalkSpeed:260,
  keys:new Set(),bindings:{left:'KeyA',right:'KeyD',jump:'KeyJ',dropThrough:'KeyS'},touchActions:new Map(),
  started:true,menuOpen:false,action:null,scholarFlight:false,kingFight:null,movementLocked:false,stuckX:null,
  skillLocksMovement:()=>false,isShadowArcher:()=>false,isDarkKnight:()=>false,ranActive:()=>false,
  StoryLedger:{bonus:()=>({walkPct:0})},activeCharacterSlot:0,leafSound:{play:(id,cue)=>sounds.push([id,cue.kind])},
  fighterHighJump:false,diagonalJumpDirection:0,shadowPad:null,shadowStepReady:false,jumpFX:0,adventurerLandingTime:0};
 c.window=c;vm.runInNewContext(read('dist/maps/footsteps.js'),c);movement.runInNewContext(c);
 assert(T.attach(map,p,-1));c.tick(1/60);
 return c;
}
for(const hz of [30,60,120])test('rope jumps work in either input order and do not re-grab at '+hz+' Hz',()=>{
 const dt=1/hz;
 for(const side of [-1,1])for(const order of ['together','side-first','up-first']){
  const c=hanging(),{p,keys,T,map}=c,key=side<0?'KeyA':'KeyD';
  if(order==='up-first'){keys.add('KeyJ');c.jump();c.tick(dt);assert(T.climbing(map))}
  keys.add(key);
  if(order==='side-first')for(let i=0;i<.1*hz;i++)c.tick(dt);
  const x=p.x,y=p.y;
  if(order!=='up-first'){keys.add('KeyJ');assert(c.jump())}
  c.tick(dt);
  assert.equal(T.climbing(map),null);near(p.vy,-650+1550*dt);assert.equal(p.dir,side);
  for(let i=1;i<Math.round(.3*hz);i++)c.tick(dt);
  assert.ok((p.x-x)*side>70&&p.y<y-100);assert.deepEqual(c.sounds,[['fieldMovement','rope']]);
  assert(!T.jumpOff(map,p,side));
 }
});
test('carried direction on a midair grab does not launch until a new jump press',()=>{
 const c=hanging(),{p,keys,T,map}=c;
 T.detach();Object.assign(p,{x:2100,vy:220});
 keys.add('KeyA');keys.add('KeyJ');c.jump();
 for(let i=0;i<5;i++)c.tick(1/60);
 assert(T.climbing(map));near(p.x,2085);assert.deepEqual(c.sounds,[]);
 keys.delete('KeyJ');c.tick(1/60);keys.add('KeyJ');assert(c.jump());c.tick(1/60);
 assert.ok(p.x<2085&&p.vy<0);assert.equal(T.climbing(map),null);
 keys.clear();c.tick(1/60);keys.add('KeyJ');c.jump();assert(T.climbing(map));
});
test('touch, one-tap diagonal jump, grounded jumps and expired side release',()=>{
 for(const side of [-1,1]){
  const c=hanging();c.touchActions.set(side<0?'left':'right',1);c.touchActions.set('jump',2);
  assert(c.jump());c.tick(1/60);assert.equal(c.p.dir,side);assert.ok(c.p.vy<0);
  const tap=hanging();tap.diagonalJump(side);tap.tick(1/60);
  assert.ok((tap.p.x-2085)*side>0&&tap.p.vy<0);assert.deepEqual(tap.sounds,[['fieldMovement','rope']]);
 }
 const c=hanging();c.keys.add('KeyA');
 for(let i=0;i<14;i++)c.tick(1/60);
 assert.ok(c.p.vy>0);assert(!c.jump());assert.deepEqual(c.sounds,[]);
 c.p.y=574;c.p.vy=0;assert(c.jump());near(c.p.vy,-650);
});
test('a platform crossing the rope between key presses does not cause a re-grab',()=>{
 const c=hanging(),{T,map,p,keys}=c;
 p.y=261;keys.add('KeyA');
 for(let i=0;i<12;i++)c.tick(1/120);
 near(p.y,262);near(p.vy,0);
 keys.add('KeyJ');assert(c.jump());c.tick(1/120);
 assert.equal(T.climbing(map),null);assert.ok(p.vy<0&&p.x<2085);
});
test('rope jump is unavailable on ladders, during movement locks and after changing maps',()=>{
 const {T,map,p}=hanging();
 assert(!T.stepClimb(map,p,1/60,{blocked:true,up:true,horizontal:1}));assert(!T.jumpOff(map,p,1));
 Object.assign(p,{x:2600,y:420});assert(T.attach(map,p,-1));assert(!T.jumpOff(map,p,-1));
 T.detach();Object.assign(p,{x:2085,y:280});assert(T.attach(map,p,-1));
 assert(!T.stepClimb(map,p,1/60,{horizontal:-1}));T.enter(map);assert(!T.jumpOff(map,p,-1));
});
