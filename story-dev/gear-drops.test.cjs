'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');

function field(){
 const images=[],draws=[],coins=[],messages=[];
 const c=vm.createContext({
  p:{skills:{rock:1},level:1,coins:0,x:400,y:574},activeCharacterSlot:0,
  MAPS:[],mobs:[],W:1280,H:720,GROUND:574,WORLD:2000,JOB_GATE:100,ElinaHome:{},
  started:true,cam:0,menuOpen:false,cameraForPlayer:()=>0,bindings:{},keyName:k=>k,
  spawn:(x,y=574)=>({x,y,base:y,home:x,alive:true}),maxHP:()=>100,maxMP:()=>100,
  msg(){},hud(){},save(){},closeMenu(){},xpToNextLevel:()=>101,gainXP(){},
  initializeStats(){},restoreCharacterQuickbar(){},StoryRewards:{show(){}},
  Image:class{set src(url){this.url=url;images.push(this)}},
  LeafHuntLog:{push:t=>messages.push(t),sync(){}},
  drawDroppedCoin(...args){coins.push(args)},
  // Any attempt to draw a frame, backplate or temporary canvas must fail.
  ctx:{save(){},restore(){},translate(){},scale(){},drawImage(...args){draws.push(args)}}
 });
 c.window=c;
 for(const file of ['dist/gear/model','dist/gear/ledger','dist/gear/loot-fx','dist/maps/story-field','dist/maps/elina-yard','story'])
  vm.runInContext(read(file+'.js'),c,{filename:file+'.js'});
 const s=vm.runInContext('Math.random=()=>0;Story',c);
 s.register(c.MAPS);
 c.loadMap=i=>{c.p.map=i;c.WORLD=c.MAPS[i].width;s.arrive()};
 function kill(){
  const m=c.mobs[0];c.cam=m.x-500;m.alive=false;
  const kind=s.current().goal==='돌'?'rock':'basic';
  s.killed(m,kind);s.killed(m,kind);return m;
 }
 return {c,s,images,coins,draws,kill,messages};
}
test('the drop sheet has a lossless alpha channel and 21 double-resolution cells',()=>{
 const b=fs.readFileSync(path.join(__dirname,'dist/gear/drops.webp'));
 assert.equal(b.toString('ascii',8,16),'WEBPVP8L');assert.equal(b[20],0x2f);
 const bits=b.readUInt32LE(21);
 assert.equal((bits&0x3fff)+1,7*84);assert.equal(((bits>>>14)&0x3fff)+1,3*84);
 assert.equal((bits>>>28)&1,1);
});
test('farm drop draws and credits its own sprite',()=>checkSprites({grass:0}));
test('Wind forest patrol uses the common equipment sheet',()=>checkSprites({patrol:0}));
test('Robin drops guaranteed pants and random gear without coins',()=>{
 const {s,c,images,kill,draws,coins}=field();
 s.jump('stone');s.accept(true);c.p.skills.rock=1;images[0].naturalWidth=588;
 const m=kill();c.p.x=m.x;c.p.y=m.base;
 s.collectField(.35);s.drawField();
 assert.equal(coins.length,0);assert.deepEqual(draws.map(d=>d[1]),[252,0]);
 s.pickup();s.collectField(.7);
 assert.deepEqual([...c.p.gear.inventory.map(r=>r.itemId)],['farm_pants','iron_dagger']);
});
function checkSprites(cases){
 const {c,s,images,coins,draws,kill}=field();

 for(const [quest,index] of Object.entries(cases)){
  s.jump(quest);s.accept(true);c.p.skills.rock=1;
  assert.equal(images.length,1);assert.equal(images[0].url,'gear/drops.webp');
  images[0].naturalWidth=588;
  const m=kill();c.p.x=m.x-350;
  const before=JSON.stringify(c.p);
  const n=c.p.gear.inventory.length;
  s.collectField(.23);s.drawField();
  assert.equal(coins.length,1);coins.length=0;
  assert.equal(draws.length,1);
  const [img,x,y,w,h,dx,dy,dw,dh]=draws.pop();
  assert.equal(img,images[0]);assert.deepEqual([x,y,w,h],[index%7*84,Math.floor(index/7)*84,84,84]);
  assert.deepEqual([dx,dw,dh],[Math.round(m.x)-21,42,42]);assert(dy<m.base-80);
  s.collectField(.35);s.drawField();assert(draws.pop()[6]>dy);
  s.pickup();s.collectField(6);
  s.drawField();assert.equal(draws.length,1);assert.equal(draws.pop()[5],dx);
  assert.equal(JSON.stringify(c.p),before);
  c.p.x=m.x;c.p.y=m.base;
  s.pickup();s.collectField(.24);s.pickup();s.collectField(.24);
  assert.equal(c.p.gear.inventory.length,n+1);
  assert.equal(c.p.gear.inventory.at(-1).itemId,c.LeafEquipment.allIds[index]);
  coins.length=0;s.drawField();assert.equal(draws.length,0);assert.equal(coins.length,0);
 }
}
test('pending art, failed loads and offscreen sprites never paint a box or affect receipt',()=>{
 const {s,c,images,draws,kill,coins}=field();
 s.jump('grass');s.accept();kill();s.drawField();
 assert.equal(draws.length,0);assert.equal(coins.length,1);
 images[0].onerror();kill();assert.equal(images.length,2);images[1].naturalWidth=588;
 const save=JSON.stringify(c.p),camera=c.cam;
 c.cam=10000;s.drawField();assert.equal(draws.length,0);
 c.cam=camera;s.drawField();assert(draws.length>0);assert(draws.every(d=>d[0]===images[1]));
 assert.equal(JSON.stringify(c.p),save);
});
test('a full bag keeps the same cutout, notice and pending item without crediting it twice',()=>{
 const {s,c,draws,kill,images,messages}=field();
 s.jump('grass');s.accept();
 const model=c.LeafEquipment.create({player:c.p,slot:0,capacity:50});
 for(let i=0;i<50;i++)model.receive('straw_hat');
 images[0].naturalWidth=588;const m=kill();s.drawField();
 assert.deepEqual(draws.pop().slice(1,5),[0,0,84,84]);
 assert.equal(messages.length,0);c.p.x=m.x;c.p.y=m.base;s.pickup();s.collectField(.7);
 assert.match(messages.at(-1),/수령 대기/);
 for(let i=0;i<360;i++)s.collectField(1/60);
 const waiting=c.p.gear.inventory.filter(i=>i.pending);
 assert.equal(waiting.length,1);assert.equal(waiting[0].itemId,'iron_dagger');
 assert(!c.p.gear.collection.includes('iron_dagger'));
});
test('revisiting from camp uses the same outline and clears it on map change',()=>{
 const {s,c,images,draws,kill,coins}=field();
 s.jump('patrol');c.p.story.history.hunt=true;
 c.loadMap(s.ids.camp);
 const before=c.p.coins;
 s.revisit('redcap_boots');images[0].naturalWidth=588;const m=kill();s.drawField();
 assert.equal(coins.length,0);assert.equal(c.p.coins,before);assert.equal(draws.length,1);
 assert.deepEqual(draws.pop().slice(1,5),[420,168,84,84]);
 c.p.x=m.x;c.p.y=m.base;s.pickup();s.collectField(.7);
 c.loadMap(s.exit());s.drawField();assert.equal(draws.length,0);
 assert.equal(c.p.gear.inventory.filter(i=>i.itemId==='redcap_boots').length,1);
});

test('a remapped held pickup draws a shrinking sprite and pays only on arrival, once',()=>{
 const {s,c,kill,images,messages,draws}=field();
 s.jump('grass');s.accept();images[0].naturalWidth=588;
 const m=kill();c.p.x=m.x;c.p.y=m.base;
 c.keys=new Set(['KeyE']);c.bindings.pickup='KeyJ';
 s.collectField(.6);assert.equal(c.p.coins,0);assert.equal(s.pickupGuide()[0],'pickup');
 const scales=[];c.ctx.scale=(x,y)=>{assert.equal(x,y);scales.push(x)};
 c.keys.add('KeyJ');s.collectField(.07);s.drawField();
 c.p.x+=60;s.collectField(.1);s.drawField();
 assert.equal(messages.length,0);assert.equal(c.p.gear.inventory.length,0);
 assert(scales[0]>scales[2]&&scales[2]>0);
 assert(draws[1][5]>draws[0][5]);
 s.collectField(.07);s.collectField(.5);
 assert.equal(c.p.coins,1);assert.equal(messages.length,2);assert.equal(c.p.gear.inventory.length,1);
});
test('a map change abandons unclaimed items and clears a queued pickup',()=>{
 const {s,c,kill,messages}=field();
 s.jump('grass');s.accept();const m=kill();c.p.x=m.x;c.p.y=m.base;
 s.pickup();c.loadMap(s.ids.hill);s.collectField(1);
 assert.equal(c.p.coins,0);assert.equal(c.p.gear.inventory.length,0);assert.equal(messages.length,0);
});
test('desktop Z tap runs the patched action, ignores menus, and survives keyup before a frame',
 {skip:!process.env.LEAF_TEST_DIST},()=>{
 let src=fs.readFileSync(path.join(process.env.LEAF_TEST_DIST,'game.js'),'utf8');
 for(const [file,a,b] of JSON.parse(read('rules.json')))if(file==='game.js')src=src.replace(a,()=>b);
 const {s,c,kill}=field();
 s.jump('grass');s.accept();const m=kill();c.p.x=m.x;c.p.y=m.base;
 const code=src.match(/\.\.\.quickDefaults,pickup:'(\w+)'/)[1];
 assert.equal(code,'KeyZ');
 Object.assign(c,{keys:new Set(),action:null,capturing:null,MENU_ACTIONS:new Set(),
  controlOnKey:key=>key===code?'pickup':null,withScholarInput:(_,fn)=>fn()});
 c.bindings.pickup=code;
 const fn=src.slice(src.indexOf('function handleKeyDown('),src.indexOf("window.addEventListener('keydown',handleKeyDown)"));
 const invoke=src.match(/const ACTIONS=\{(pickup:[^,]+),/)[1];
 vm.runInContext('const ACTIONS={'+invoke+'};'+fn,c);
 function tap(){c.handleKeyDown({code,preventDefault(){}});c.keys.clear();s.collectField(.7)}
 c.menuOpen='inventory';tap();assert.equal(c.p.coins,0);
 c.menuOpen=null;tap();assert.equal(c.p.coins,1);assert.equal(c.p.gear.inventory.length,1);
});
test('first post-carrot drop points at the coin, follows rebinding and retires on collection',()=>{
 const {c,s,kill}=field();
 vm.runInContext(read('dist/gear/materials.js'),c);
 c.bindings.pickup='KeyZ';s.jump('grass');s.accept();
 const m=kill();c.p.x=m.x-350;c.p.y=m.base;
 const hint=s.pickupGuide();
 assert.equal(hint[0],'pickup');assert.equal(hint[2],m.x);assert.equal(hint[5],true);
 assert.equal(c.p.story.pickupTaught,undefined);
 c.bindings.pickup='KeyJ';assert.equal(s.control('pickup'),'KeyJ');
 c.p.x=m.x;s.pickup();s.collectField(.7);
 assert.equal(c.p.story.pickupTaught,true);assert.equal(c.p.story.materials.dew_jelly,1);
 const saved=JSON.parse(JSON.stringify(c.p));c.p=saved;
 s.jump('stone');assert.equal(c.p.story.materials.dew_jelly,1);assert(c.p.story.pickupTaught);
});
test('early monster materials have distinct stacks, no double pickup, independent quest items',()=>{
 for(const [monsterId,material] of Object.entries({grass_slime:'dew_jelly',mushroom_slime:'spotted_mushroom',crystal_slime:'azure_cluster',corrupted_crystal_slime:'dark_geode',dewOtter:'dew_fur',mapleFawn:'maple_antler',thornBoar:'vine_thorn',blightGuard:'blighted_stone'})){
  const {c,s,kill}=field();vm.runInContext(read('dist/gear/materials.js'),c);
  s.jump('grass');s.accept(true);s.scatter({monsterId,x:c.p.x,y:c.p.y},{});
  assert.equal(c.p.story.materials,undefined);
  s.pickup();s.collectField(.7);s.pickup();s.collectField(.26);
  assert.equal(c.p.story.materials[material],1);
  assert.equal(c.LeafMaterials.entries(c.p).length,1);
  assert.equal(c.p.loot,undefined);
 }
});

test('gear rarity glow is presentation-only and new collection notices are explicit',()=>{
 const c=vm.createContext({window:{}});c.window=c;
 vm.runInContext(read('dist/gear/loot-fx.js'),c);
 const fills=[],labels=[],stops=[];
 const g={globalAlpha:1,save(){},restore(){},fillRect(...a){fills.push(a)},
  createRadialGradient(){return {addColorStop:(...a)=>stops.push(a)}},
  createLinearGradient(){return {addColorStop:(...a)=>stops.push(a)}}};
 const drop={type:'gear',tile:14,x:100,y:200,age:.4,flight:0};
 assert(c.LeafLootFX.draw(g,drop,(_,name,x,y,size,color)=>labels.push({name,x,y,size,color})));
 assert.equal(c.LeafLootFX.tier(0).name,'일반');assert.equal(c.LeafLootFX.tier(7).name,'희귀');assert.equal(c.LeafLootFX.tier(14).name,'영웅');
 assert.equal(labels[0].name,'영웅');
 for(const [lines,name] of [[1,'일반'],[2,'희귀'],[3,'영웅']]){
  c.LeafLootFX.draw(g,{...drop,tile:lines===1?14:0,value:{lines}},(_,label)=>assert.equal(label,name));
 }
 assert.ok(fills.length>=2);assert.ok(stops.length>=4);
 assert.match(c.LeafLootFX.notice('별빛 수정 망토',true),/^NEW · 장비도감 등록/);
 assert.match(c.LeafLootFX.notice('별빛 수정 망토',false),/^장비 획득/);
 const snapshot=JSON.stringify(drop);c.LeafLootFX.draw(g,{...drop,flight:.5});assert.equal(JSON.stringify(drop),snapshot);
});

test('a tap or a held key during a kill preserves the full toss, landing and pickup',()=>{
 for(const hz of [30,60,120])for(const held of [false,true]){
  const {s,c,kill,images,coins,draws,messages}=field();
  s.jump('grass');s.accept();images[0].naturalWidth=588;
  const m=kill();c.p.x=m.x;c.p.y=m.base;c.bindings.pickup='KeyZ';
  c.keys=new Set(held?['KeyZ']:[]);if(!held)s.pickup();
  const frames=[];
  for(let i=0;i<hz;i++){
   s.collectField(1/hz);s.drawField();
   assert.equal(coins.length,draws.length);
   if(coins.length)frames.push([coins.pop(),draws.pop()]);
   if(i<hz*.6)assert.equal(c.p.coins,0);
  }
  const air=frames.filter(([[,,,fly]])=>!fly),flight=frames.slice(air.length);
  assert(air.length>=Math.floor(hz*.44));assert(flight.length>=Math.floor(hz*.20));
  assert(Math.min(...air.map(([[,y]])=>y))<m.base-52);
  assert(Math.min(...air.map(([,item])=>item[6]))<m.base-100);
  assert(air.at(-1)[0][1]>m.base-25);
  assert(flight.at(-1)[0][1]<m.base-40);
  assert.equal(c.p.coins,1);assert.equal(c.p.gear.inventory.length,1);assert.equal(messages.length,2);
 }
});
test('only nearby drops remember an early tap, and changing maps cancels the request',()=>{
 const {s,c,kill}=field();s.jump('grass');s.accept();
 const m=kill();c.p.x=m.x;c.p.y=m.base;
 s.scatter({x:m.x+400,base:m.base},{coins:8});
 s.pickup();s.collectField(.1);c.p.x+=400;s.collectField(.7);
 assert.equal(c.p.coins,1);
 s.scatter({x:c.p.x,base:c.p.y},{coins:5});s.pickup();s.collectField(.2);
 c.loadMap(s.ids.hill);s.collectField(1);
 assert.equal(c.p.coins,1);
});
test('the pickup pose follows facing, keeps the feet anchored and clears after flight',()=>{
 const {s,c,kill}=field();s.jump('grass');s.accept();
 const m=kill();Object.assign(c.p,{x:m.x,y:m.base,dir:-1,hp:10});
 const ops=[],g={translate:(x,y)=>ops.push([x,y]),rotate:a=>ops.push(a),scale:(x,y)=>ops.push([x,y])};
 s.pickup();s.collectField(.22);s.pickupPose(g);assert.equal(ops.length,0);
 s.collectField(.34);s.pickupPose(g);
 assert.deepEqual(ops[0],[m.x,m.base]);assert(ops[1]<0);assert(ops[2][1]<1);
 assert.deepEqual(ops[3],[-m.x,-m.base]);
 c.p.vy=-30;s.pickupPose(g);assert.equal(ops.length,4);
 c.p.vy=0;s.collectField(.13);s.pickupPose(g);assert.equal(ops.length,4);
});
test('first-job equipment fans out beside the coin on a raised platform',()=>{
 const {s,c,coins}=field();s.jump('grass');s.accept();
 const x=600,y=320,centers=[];
 c.LeafFirstJob={get:id=>({id}),plan:()=>({rank:2}),stat:()=>0,draw:(_g,_i,left)=>centers.push(left+21)};
 s.scatter({x,base:y},{coins:5,first:[1,2,3,4].map(n=>({itemId:'gear'+n}))});
 c.p.x=x;c.p.y=574;s.pickup();s.collectField(.8);s.drawField();
 assert.equal(c.p.coins,0);assert.equal(centers.length,4);
 centers.push(coins[0][0]);centers.sort((a,b)=>a-b);
 assert(centers.every((v,i)=>Math.abs(v-x)<=112&&(!i||v-centers[i-1]>=40)));
});

test('cliff-edge coins and gear land on the correct shelf after recoil without stacking',()=>{
 for(const kind of [{journey:{hunt:{}}},{finale:{stage:2}}])for(const side of [-1,1]){
  const {s,c,coins}=field();s.jump('grass');s.accept();
  const b={x:510,y:344,w:348},centers=[];
  Object.assign(c.MAPS[c.p.map],kind,{platforms:[{x:85,y:b.y,w:360},b]});
  c.LeafFirstJob={get:id=>({id}),plan:()=>({rank:2}),stat:()=>0,draw:(_g,_i,left)=>centers.push(left+21)};
  const x=side===1?b.x+b.w-12:b.x+12;
  s.scatter({x,home:b.x+b.w/2,base:b.y},{coins:5,first:[1,2,3,4].map(n=>({itemId:'gear'+n}))});
  c.p.x=x;c.p.y=574;s.pickup();s.collectField(.8);s.drawField();
  assert.equal(c.p.coins,0);assert.equal(centers.length,4);
  centers.push(coins[0][0]);centers.sort((a,b)=>a-b);
  assert(centers.every((v,i)=>v>=b.x+18&&v<=b.x+b.w-18&&(!i||v-centers[i-1]>=40)));
  c.p.x=coins[0][0];c.p.y=b.y;s.pickup();s.collectField(.8);
  assert.equal(c.p.coins,5);
 }
});

const lootScript=path.join(process.env.LEAF_TEST_DIST||path.join(__dirname,'../overlay/dist'),'loot.js');
test('training loot animates without input, and only requested arrivals enter the original ledger',
 {skip:!fs.existsSync(lootScript)},()=>{
 const {s,c}=field();s.jump('grass');s.accept();
 Object.assign(c,{floats:[],ellipse(){},block(){},KING_TOKEN_GOAL:10,KING_TOKEN_NAME:'증표'});
 Object.assign(c.p,{x:550,y:574,loot:{},kingTokens:0});
 const run=code=>vm.runInContext(code,c);
 run(fs.readFileSync(lootScript,'utf8'));
 Object.assign(c.MAPS[c.p.map],{job:'warrior',stage:0});
 run('dropRewards({x:550,base:574,level:10});drops.push({x:970,y:574,amount:500,age:0},{x:990,y:574,id:"kingToken",age:0})');
 for(let i=0;i<180;i++){s.collectField(1/60);run('drawDrops()')}
 assert(run('drops.every(d=>d.age>2.9&&!d.homing)'));
 assert.equal(c.p.coins,0);assert.equal(c.floats.length,0);
 s.pickup();s.collectField(.07);assert(run('drops[0].homing&&drops[1].homing'));
 assert.equal(c.p.coins,0);s.collectField(.18);
 assert.equal(c.p.coins,5);assert.equal(c.p.loot.warrior0,1);assert.equal(run('drops.length'),2);
 c.p.x=980;s.collectField(3);assert.equal(c.p.coins,5);assert.equal(c.p.kingTokens,0);
 s.pickup();s.collectField(.24);assert.equal(c.p.coins,505);assert.equal(c.p.kingTokens,1);
 run('dropRewards({x:980,base:574,level:10})');
 s.pickup();s.collectField(.1);assert(run('drops[0].age===.1&&!drops[0].homing'));
 s.collectField(.25);assert(run('drops[0].homing'));assert.equal(c.p.coins,505);
 s.collectField(.2);s.collectField(5);assert.equal(run('drops.length'),0);
 assert.equal(c.p.coins,510);assert.equal(c.p.loot.warrior0,2);assert.equal(c.floats.length,6);
});
