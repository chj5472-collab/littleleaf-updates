'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const rules=JSON.parse(read('rules.json'));
let html=read('../overlay/dist/index.html');
for(const [key,from,to] of rules)if(key==='index.html')html=html.replace(from,()=>to);
const files=Array.from(html.matchAll(/src="(maps\/[-a-z]+\.js)"/g),x=>x[1]);
const expected={
 home:[1280,720],village:[3075,720],farm:[1810,720],hill:[1760,720],
 flowers:[2250,1080],fire:[3075,720],ruins:[3075,720],wind:[4500,2160],
 training:[3000,1440],mushroom:[6000,2880],camp:[1800,720],trial:[1650,720],
 crystal:[4500,2160],cave:[2000,720],homeYard:[2172,720]
};
function setup(){
 const p={level:4,x:400,y:574,vy:0,skills:{rock:1},story:{id:'flower',place:'flowers',status:'ready',count:0,items:[]}};
 const urls=[],w=vm.createContext({p,MAPS:[],GROUND:574,W:1280,H:720,WORLD:4500,cam:0,
  activeCharacterSlot:0,started:true,menuOpen:false,mobs:[],bindings:{},keyName:k=>k,save(){},hud(){},msg(){},gainXP(){},
  maxHP:()=>120,maxMP:()=>70,xpToNextLevel:()=>200,matchMedia:()=>({matches:false}),
  spawn:(x,y=574)=>({x,home:x,y,base:y,alive:true,seed:0}),
  Image:class{set src(url){this.url=url;urls.push(url);this.naturalWidth=1774;this.naturalHeight=887}}
 });
 w.window=w;
 for(const file of ['gear/model.js','gear/ledger.js',...files])vm.runInContext(read('dist/'+file),w,{filename:file});
 vm.runInContext(read('story.js'),w);
 const s=vm.runInContext('Story',w);s.register(w.MAPS);
 function enter(id){
  const map=w.MAPS[p.map=s.ids[id]];w.WORLD=map.width;w.platforms=map.platforms;
  s.arrive();return map;
 }
 return {w,p,s,enter,urls};
}
test('development script order installs all fifteen map sizes, leaving the original shops and prologue intact',()=>{
 const {w,s,urls}=setup();
 assert.deepEqual(urls,['assets/story/portal-flow72.webp']);
 for(const [id,size] of Object.entries(expected)){
  const m=w.MAPS[s.ids[id]];
  assert.deepEqual([m.width,m.height],size,id);
  assert.equal(m.cameraTop,720-m.height);
  if(m.height===720&&id!=='camp'){assert.equal(m.highlands,undefined);continue}
  assert.equal(m.highlands.images(),m.highlands.images());
  for(const a of m.highlands.images())assert.ok(fs.existsSync(path.join(__dirname,'dist',a.url)),a.url);
 }
 for(const [id,x] of [['village',1682],['camp',922]])assert.equal(w.MAPS[s.ids[id]].shop.x,x);
 const yard=w.MAPS[s.ids.homeYard].yard;
 assert.deepEqual([yard.spawn.x,yard.spawn.y,yard.door.x],[456,574,1756]);
 assert.equal(w.MAPS[s.ids.fire].platforms.length,w.MAPS[s.ids.ruins].platforms.length);
 assert.deepEqual(w.MAPS[s.ids.fire].platforms,w.MAPS[s.ids.ruins].platforms);
 for(const id of ['village','farm'])assert.equal(w.MAPS[s.ids[id]].platforms.length,0);
 assert.equal(w.MAPS[s.ids.hill].platforms.length,2);
});
// Simulate an ordinary running jump or dropping through an overlapping
// platform, including interception by a third ledge. No gear or job bonuses.
function reachable(map,hz){
 const ground={x:0,y:574,w:map.width},done=new Set([ground]);
 for(const a of done)for(const b of map.platforms){
  if(done.has(b)||Math.abs(a.y-b.y)>119)continue;
  const lo=Math.max(a.x,b.x),hi=Math.min(a.x+a.w,b.x+b.w);
  if(lo-hi>116)continue;
  const shared=hi-lo>52,right=b.x>a.x,drop=shared&&a.y<b.y;
  let x=shared?(lo+hi)/2:right?a.x+a.w-11:a.x+11,y=a.y+(drop?2:0),v=drop?110:-650;
  const dest=shared?x:right?b.x+36:b.x+b.w-36;
  for(let i=0;i<hz*1.25;i++){
   const before=y;v+=1550/hz;y+=v/hz;
   x+=Math.sign(dest-x)*Math.min(260/hz,Math.abs(dest-x));
   if(v<0)continue;
   let hit=ground;
   for(const f of map.platforms)if(x>f.x-12&&x<f.x+f.w+12&&before<=f.y+1&&y>=f.y&&f.y<hit.y)hit=f;
   if(y<hit.y)continue;
   if(hit===b&&x>=b.x+3&&x<=b.x+b.w-3)done.add(b);
   break;
  }
 }
 return done;
}
test('all platforms reachable with normal jumps, movement and drop-through at 30, 60 and 120 Hz',()=>{
 const {w}=setup();
 for(const m of w.MAPS)for(const hz of [30,60,120]){
  const reached=reachable(m,hz);
  for(const b of m.platforms){
   const info=[m.name,hz,b.x,b.y].join(' ');
   assert.ok(b.x>=0&&b.x+b.w<=m.width&&b.y<574,info);
   assert.ok(reached.has(b),info);
   // Even a -1000 high jump needs a full body of space at the apex.
   if(m.height>720)assert.ok(b.y-m.cameraTop+(m.cameraOverscan||0)-1000**2/(2*1550)>120,info);
  }
 }
});
test('camera projects the hero, art and world targets once and resets after the summit',()=>{
 const {w,p,s}=setup(),c=s.camera;
 for(const m of w.MAPS){
  w.cam=m.width-1280;p.x=m.width-160;p.y=574;c.enter(m);c.tick(m,0);
  assert.equal(c.lift(),0);
  c.focus(m.cameraTop);c.tick(m,1);assert.equal(c.lift(),m.height-720);
  const screen=c.screen(p.x,m.cameraTop+200);
  assert.deepEqual([screen.x,screen.y],[1120+(m.highlands?0:w.cam%2),200]);
  const world=c.world(screen.x,screen.y);assert.deepEqual([world.x,world.y],[p.x,m.cameraTop+200]);
  c.focus(null);c.enter(m);assert.equal(c.lift(),0);
 }
 const patch=rules.map(a=>a[2]).filter(v=>v.includes('function drawStarterBackdrop(){')).at(-1);
 assert.ok(patch.indexOf('highlands.draw(')>0&&patch.indexOf('highlands.draw(')<patch.indexOf('field.draw('));
});
test('compact grove flower sites accept an arbitrary order and survive reload, then return to the stream',()=>{
 const {w,p,s,enter}=setup(),m=enter('flowers');s.accept(true);
 for(const k of ['actorCue','actorPlace','actorPlayerX','actorFrom'])delete p.story[k];
 assert.deepEqual(JSON.parse(JSON.stringify(s.flowerPath)),[[390,574],[650,474],[1375,274],[1750,174],[1040,-26]]);
 for(const index of [3,0,4,2,1]){
  [p.x,p.y]=s.flowerPath[index];
  assert.ok(p.y===574||m.platforms.some(b=>p.y===b.y&&b.x<=p.x&&b.x+b.w>=p.x));
  s.talk();p.story=JSON.parse(JSON.stringify(p.story));s.restore();s.arrive();
  assert.equal(p.story.flowers.at(-1),index);
 }
 assert.equal(s.marker(),1000);assert.equal(s.target(),null);
});
test('known hunting IDs have distinct grounded homes in both axes with populations scaled to field size',()=>{
 for(const [id,q,n,species] of [['wind','patrol',25,'grass_slime'],['training','drill',14,'grass_slime'],
   ['mushroom','watch',40,'mushroom_slime'],['mushroom','hunt',40,'mushroom_slime'],['crystal','test',25,'crystal_slime'],['cave','boss',1,'corrupted_crystal_slime']]){
  const {p,w,s,enter}=setup();
  p.story={id:q==='patrol'?q:'patrol',place:id,status:'active',count:0,items:[]};
  if(q!=='patrol'){
   const row=w.LeafEquipment.huntDrops().find(r=>r.scene===id);
   p.story.huntTrip=row.itemId;
   vm.runInContext('Math.random=()=>.95',w);
  }
  const m=enter(id);assert.equal(w.mobs.length,n,id);
  assert.equal(new Set(w.mobs.map(m=>m.x+'/'+m.y)).size,n);
  for(const actor of w.mobs){
   assert.equal(actor.monsterId,species);
   assert.ok(actor.y===574||m.platforms.some(b=>actor.y===b.y&&actor.x>b.x&&actor.x<b.x+b.w));
  }
  if(id==='cave')continue;
  assert.ok(w.mobs.some(a=>a.x>m.width*.6)&&w.mobs.some(a=>a.y<0),id);
 }
});
test('last ledges render on the real camera plane, including maps that bind their original terrain early',()=>{
 const {p,s,w,enter}=setup();
 const ink={addColorStop(){}};
 let x=0,y=0,stack=[],draws=[];
 const g=new Proxy({
  save(){stack.push([x,y])},restore(){[x,y]=stack.pop()},
  translate(a,b){x+=a;y+=b},createRadialGradient:()=>ink,createLinearGradient:()=>ink,
  drawImage(img,...r){
   if(r.length===8&&/(boughs|equipment|quartz|caps|walkways)\.webp/.test(img.url))
    draws.push([x+r[4],y+r[5],r[6]]);
  }
 },{get:(o,k)=>o[k]??(()=>{})});
 for(const id of ['wind','training','flowers','mushroom','crystal']){
  const m=enter(id),b=m.platforms.reduce((a,c)=>a.y<c.y?a:c);
  p.x=b.x+100;p.y=b.y;w.cam=Math.floor(Math.min(m.width-1280,Math.max(0,p.x-512))/2)*2;
  s.camera.tick(m,1);draws=[];
  assert.equal(m.highlands.floor(p),p.y);
  assert.equal(m.highlands.draw(g,w.cam,1280,1,p.story,s.camera.lift()),true);
  const screen=s.camera.screen(b.x,b.y);
  assert.ok(draws.some(([u,v,width])=>Math.abs(u-screen.x)<=21&&Math.abs(v-screen.y)<=19&&width>=b.w),id);
  assert.deepEqual([x,y,stack.length],[0,0,0]);
 }
});

test('17 opening stages on expanded maps use playable portals, supported targets and persisted reports',
 {skip:!process.env.LEAF_TEST_DIST},async()=>{
 const {w,p,s}=setup();
 let src=fs.readFileSync(path.join(process.env.LEAF_TEST_DIST,'game.js'),'utf8');
 for(const [file,a,b] of rules)if(file==='game.js')src=src.replace(a,()=>b);
 for(const name of ['previousMapIndex','nextMapIndex','travelPortal','xpToNextLevel']){
  const i=src.indexOf('function '+name+'(');assert(i>=0);
  vm.runInContext(src.slice(i,src.indexOf('\n}',i)+2),w);
 }
 const pro=vm.runInContext('StoryPrologue',w);
 pro.connect(vm.runInContext('ElinaYard.site',w));
 Object.assign(p,{level:1,xp:0,coins:0,potions:0,hp:120,mp:70,skills:{rock:0},story:null});
 vm.runInContext(src.slice(src.indexOf('const jobLevelXp ='),src.indexOf('function characterLevelCap(')),w);
 vm.runInContext(['characterLevelCap','gainXP'].map(name=>src.split('\n').find(l=>l.startsWith('function '+name+'('))).join('\n'),w);
 Object.assign(w,{skillBudget:()=>0,jobBudget:()=>0,advancementPoints:()=>0,levelUpPending:false,JOB_GATE:100,KING_COURT:201,KING_LOBBY:202,kingFight:null,action:null,
  StoryRewards:{show(){}},cameraForPlayer:()=>0,StoryEvents:{active:()=>false,play:async()=>'skip'},
  StoryDialogue:{active:()=>false,open(q,mode,done){assert.ok(['offer','report','auto'].includes(mode),q.id);done()}},
  StoryActors:{tick(){}},StoryRaid:{tick(){}},
  StoryTrial:{active:()=>false,open(){s.accept(true);s.complete()}},
  loadMap(index,right=false){
   const m=w.MAPS[index];w.WORLD=m.width;w.platforms=m.platforms;w.mobs=[];
   Object.assign(p,{map:index,x:right?m.width-210:220,y:574,vy:0});s.arrive();
  }});
 w.MAPS[w.JOB_GATE]={name:'네 영웅의 전당',min:10,width:1510};
 for(const file of ['events/consumables','gear/host'])vm.runInContext(read('dist/'+file+'.js'),w);
 vm.runInContext('Math.random=()=>.98',w);
 const trade=()=>{
  let api;
  const close=w.attachLeafGearHost({...vm.runInContext('StoryLedger.session(p,0)',w),
   ui:{bind:host=>{api=host;return ()=>{}}},quote:()=>5,changed(){},manualEquip(){}});
  p.x=s.marker();p.y=574;
  assert(api.open(s.shopAt()));
  assert(api.perform('sell',{uid:p.story.saleIds[0],quoted:5,shop:'duncan'}));
  assert.equal(p.story.count,1);assert(api.perform('buy',{itemId:'straw_hat',quoted:5,shop:'duncan'}));
  assert.equal(p.story.count,2);api.close();assert(api.perform('equip',{uid:p.story.hatUid}));close();
 };
 function reload(){
  p.story=JSON.parse(JSON.stringify(p.story));s.restore();vm.runInContext('StoryLedger.restore(p)',w);
  w.loadMap(p.map);
 }
 function travel(to,left=false){
  assert.equal(s.exit(),to,s.current().id);
  const edge=s.localPortals().find(e=>s.ids[e.to]===to);
  const goal=edge?.x??(left?150:w.WORLD-150);
  assert.equal(s.portalX(),goal);
  if(edge)assert(s.instruction().includes(w.MAPS[to].name),s.instruction());
  else assert.match(s.instruction(),left?/왼쪽 포탈/:/오른쪽/);
  p.x=goal;p.y=457;assert.equal(w.travelPortal(),false);
  p.y=574;assert(w.travelPortal());assert.equal(p.map,to);
  assert.equal(p.x,edge?.arrival??(left?w.WORLD-210:220));
 }
 function interact(){
  const x=s.marker();assert.ok(x>0&&x<w.WORLD,s.current().id);
  p.x=x;p.y=574;s.talk();
 }
 function hit(q){
  const m=w.mobs.find(m=>m.alive&&m.source==='story');assert.ok(m,q.id);
  p.x=m.x;p.y=m.y;m.alive=false;s.killed(m,q.goal==='돌'?'rock':'basic');
 }
 s.start();p.story.prologue='walk';reload();assert.equal(p.map,s.ids.homeYard);
 p.x=pro.doorX();assert(w.travelPortal());await Promise.resolve();assert.equal(p.map,s.ids.home);
 for(const q of s.stages){
  assert.equal(s.current().id,q.id);reload();
  if(p.story.raidEnd==='farewell'){
   assert.equal(s.exit(),undefined);w.loadMap(s.ids.ruins);
  }
  if(s.codexLesson())s.viewedCodex();
  if(!s.match())travel(s.ids[q.place],['heal','farewell','gate'].includes(q.id));
  assert.equal(p.map,s.ids[q.place]);assert.equal(p.story.status,'ready');
  if(q.id==='rage')s.autoRage();else interact();
  if(q.id==='meal'){
   assert.equal(p.story.status,'active');assert(!p.story.history.meal);reload();
   travel(s.ids.farm);assert.equal(p.map,s.ids.farm);interact();assert(p.story.history.meal);continue;
  }
  if(q.total){
   assert.equal(p.story.status,'active',q.id);reload();
   if(q.id==='farm')s.practice('farm');
   if(q.id==='stone')p.skills.rock=1;
   for(let k=0;k<q.total;k++){
    if(['처치','돌'].includes(q.goal))hit(q);
    else if(q.id==='heal')s.healed();
    else if(q.id==='miaMana'){
     if(k===0)assert(w.LeafConsumables.buy('mp_potion',1,0).ok);
     else {p.mp=10;assert(w.LeafConsumables.use('mp_potion',0).ok)}
    }else if(q.id==='knife')assert(s.wearKnife(p.story.knifeUid));
    else if(q.id==='veronTrade'){trade();k=2}
    else {
     const [x,y]=s.target();assert(x>=0&&x<w.WORLD);
     assert(y===574||w.platforms.some(b=>b.y===y&&b.x<=x&&x<=b.x+b.w),q.id);
     p.x=x;p.y=y;s.talk();
    }
    assert.equal(p.story.count,k+1,q.id);
   }
   reload();interact();
   for(let n=0;p.story.status==='training';n++){
    assert(n<200,q.id);hit(q);if(!n)reload();
   }
  }
  assert(p.story.history[q.id],q.id);
 }
 assert.equal(Object.keys(p.story.history).length,17);assert.equal(p.level,5);
 reload();assert.equal(s.exit(),undefined);assert.equal(p.story.status,'done');
});

test('highland jumps track continuously through landing at 30, 60 and 120 Hz',()=>{
 function trace(hz){
  const {s,p,enter}=setup(),m=enter('wind'),c=s.camera,track=[];
  for(let i=0;i<=2*hz;i++){
   const t=i/hz;
   p.y=t<.6?-200-650*t+775*t*t:-311;
   p.grounded=t>=.6;
   c.tick(m,t);
   if(i%(hz/30)===0)track.push(c.lift());
  }
  assert.ok(track[4]>605);
  assert.ok(Math.abs(track[19]-track[18])<11);
  assert.equal(track.at(-1),701);
  return track;
 }
 const base=trace(120);
 for(const hz of [30,60,120])trace(hz).forEach((y,i)=>assert.ok(Math.abs(y-base[i])<=2));
});
test('fast falls stay on screen and horizontal follow settles without projection drift',()=>{
 const {w,p,s,enter}=setup(),m=enter('wind'),c=s.camera;
 p.y=-950;c.tick(m,0);
 for(let i=1;i<=120;i++){
  p.y=Math.min(574,p.y+35);
  c.tick(m,i/60);
  assert.ok(c.screen(p.x,p.y).y<=596);
  const before=w.cam;w.cam=c.pan(100,1/60);
  assert.ok(w.cam>=before&&w.cam<=100&&w.cam-before<24);
  const {x,y}=c.screen(523,574);
  assert.equal(c.world(x,y).x,523);
 }
 assert.equal(c.lift(),0);assert.equal(w.cam,100);
 c.focus(-300);assert.equal(c.lift(),660);
 c.focus(null);enter('home');assert.equal(c.lift(),0);
});
test('extended training field draws one solid path with a clipped edge and continuous ground',()=>{
 const {enter}=setup(),m=enter('training'),draws=[];
 const g=new Proxy({globalAlpha:1,drawImage(a,...r){draws.push([a.url,this.globalAlpha,...r])}},
  {get:(o,k)=>o[k]??(()=>{})});
 m.highlands.extend(g,1100,1280,0);
 const edge=draws.filter(([url])=>url.endsWith('lookout.webp'));
 assert.equal(edge.length,2);
 assert.ok(edge.every(r=>r[1]===1));
 assert.equal(edge[0][9],574);assert.equal(edge[1][7],574);
 assert.ok(draws.some(r=>r[7]===556&&r[9]===164));
 assert.ok(draws.some(([url])=>url.endsWith('yard/oak.webp')));
});

test('the crystal cavern uses its full panorama without a second wing or outdoor trees',()=>{
 const {enter}=setup(),m=enter('cave');
 assert.equal(m.highlands,undefined);assert.equal(m.platforms.length,0);
 const calls=[],g=new Proxy({drawImage:(img,...args)=>calls.push([img.url,...args]),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 m.leafField.draw(g,720,1280,0);
 assert.deepEqual(calls.map(c=>c[0]),['assets/story/crystal-heart/seal.webp','assets/story/crystal-heart/seal.webp']);
 assert.deepEqual(calls[1].slice(-4),[-720,574,2000,146]);
});

test('open hunting maps mix short stepping ledges and wide combat decks',()=>{
 const {w,s}=setup();
 for(const id of ['wind','training','mushroom','crystal']){
  const m=w.MAPS[s.ids[id]];
  assert.ok(m.platforms.some(b=>b.w>=800),id);
  assert.ok(m.platforms.some(b=>b.w>=500&&b.w<=680),id);
  assert.ok(m.platforms.some(b=>b.w<=350),id);
 }
 for(const id of ['home','homeYard','village','farm','hill','flowers','fire','ruins','camp','trial','cave']){
  assert.ok(w.MAPS[s.ids[id]].platforms.every(b=>b.w<500),id);
 }
 for(const id of ['hill','training']){
  assert.ok(w.MAPS[s.ids[id]].platforms.some(b=>b.y===457&&b.x<=758&&b.x+b.w>=758),id);
 }
});

test('minimap returns only remaining fixed quest collection positions',()=>{
 const {w,p,s}=setup();
 const set=(id,place,count=0,status='active',extra={})=>{
  p.map=s.ids[place];p.story={id,place,count,status,items:[],...extra};
  const pins=JSON.parse(JSON.stringify(s.minimapCollectibles()));
  for(const [, ,key,label] of pins){ assert.equal(key,id);assert.equal(label,s.current().goal) }
  return pins.map(pt=>pt.slice(0,2));
 };
 const flowers=JSON.parse(JSON.stringify(s.flowerPath));
 assert.deepEqual(set('flower','flowers'),flowers);
 assert.deepEqual(set('flower','flowers',2,'active',{flowers:[3,0]}),flowers.filter((_,i)=>i!==0&&i!==3));
 assert.deepEqual(set('flower','flowers',2),flowers.slice(2)); // older saves
 assert.deepEqual(set('flower','flowers',5,'active',{flowers:[0,1,2,3,4]}),[]);
 assert.deepEqual(set('flower','flowers',0,'ready'),[]);
 assert.deepEqual(set('flower','village'),[]);
 assert.deepEqual(set('farm','farm',1),[[780,574],[870,574],[960,574],[1050,574]]);
 assert.deepEqual(set('fruit','hill'),[[758,457]]);
 assert.deepEqual(set('avoid','training'),[]);
 assert.deepEqual(set('ash','ruins'),[[690,574]]);
 for(const [id,place] of [['grass','farm'],['stone','hill'],['patrol','wind'],['knife','village'],['test','crystal']])
  assert.deepEqual(set(id,place),[]);
 assert.deepEqual(set('flower','flowers',0,'active',{huntTrip:'grass_slime'}),[]);
 const rule=rules.find(r=>r[2].includes('LeafMinimap.render'));
 assert.ok(rule&&rule[2].includes('collectibles:Story.minimapCollectibles()')&&rule[2].includes('LeafMinimap.render'));
});
test('expanded terrain stays populated through the penultimate kill, then clears',()=>{
 for(const [id,q] of [['wind','patrol'],['training','drill'],['mushroom','hunt'],['crystal','test']]){
  const {w,p,s,enter}=setup();
  p.story={id:q==='patrol'?q:'patrol',place:id,status:'active',count:0,items:[]};
  if(q!=='patrol'){
   const row=w.LeafEquipment.huntDrops().find(r=>r.scene===id);
   p.story.huntTrip=row.itemId;
   vm.runInContext('Math.random=()=>.95',w);
  }
  const map=enter(id),size=w.mobs.length;
  for(const b of map.platforms)assert.ok(w.mobs.some(m=>Math.abs(m.x-b.x-b.w/2)<594&&Math.abs(m.base-b.y)<270),id+' '+b.x+'/'+b.y);
  const top=map.platforms.reduce((a,b)=>a.y<b.y?a:b);
  p.x=top.x+top.w/2;p.y=top.y;
  const kill=()=>{
   const mob=w.mobs.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
   mob.alive=false;s.killed(mob,'basic');
  };
  for(let i=0;i<5;i++){
   kill();assert.equal(w.mobs.length,size);
   const m=w.mobs.at(-1);
   assert.ok(Math.abs(m.x-p.x)>=165||Math.abs(m.base-p.y)>=95);
   assert.ok(w.mobs.slice(0,-1).every(a=>Math.abs(m.x-a.x)>=150||Math.abs(m.base-a.base)>=80));
   assert.ok(w.mobs.some(a=>Math.abs(a.x-p.x)<615&&Math.abs(a.y-p.y)<303),id);
  }
  if(q==='patrol'){
   p.story.count=28;kill();assert.equal(w.mobs.length,size);
   kill();assert.equal(w.mobs.length,0);
  }
 }
});
test('village scores resolve from the patched player and loop at the end of each Ogg',()=>{
 const {enter}=setup();
 let audio=read('../overlay/dist/audio.js');
 for(const [key,from,to] of rules)if(key==='audio.js')audio=audio.replace(from,()=>to);
 const tracks=vm.runInNewContext(audio.slice(audio.indexOf(' const fieldTracks='),audio.indexOf(' let fieldSource'))+';fieldTracks');
 for(const [id,seconds] of [['fire',120],['ruins',144]]){
  const track=tracks[enter(id).music];
  const data=fs.readFileSync(path.join(__dirname,'dist/assets/music',track.file));
  assert.equal(data.toString('ascii',0,4),'OggS');
  assert.equal(track.loopEnd,seconds);
  assert.equal(data.readBigUInt64LE(data.lastIndexOf('OggS')+6),BigInt(seconds*data.readUInt32LE(data.indexOf('vorbis')+11)));
 }
});
test('raid score ducks on farewell, pauses and returns in the ruins',()=>{
 const levels=[],param={setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};
 const node=()=>({frequency:param,Q:{},gain:param,start(){},stop(){},connect(){}});
 const ac={state:'running',currentTime:0,sampleRate:32,createGain:node,createBufferSource:node,createOscillator:node,createBiquadFilter:node,
  createBuffer:()=>({sampleRate:32,getChannelData:()=>new Float32Array(96)})};
 const p={map:0,story:{id:'farewell'}};
 const ctx={p,started:true,MAPS:[{storyId:'fire'},{storyId:'ruins'}],window:{},matchMedia:()=>({matches:true}),
  document:{getElementById:()=>({append(){}}),createElement:()=>({}),addEventListener(){}},
  leafSound:{storyBus:()=>({ac,music:{gain:{setTargetAtTime(v){levels.push(v)}}},fx:node(),out:node()})}};
 const code=read('dist/events/raid.js');
 const raid=vm.runInNewContext(code.slice(0,code.indexOf(' function arrival()'))+' return {sync,line};})();StoryRaid',ctx);
 raid.sync();raid.line(2);raid.line(11);p.map=1;raid.line(-1);
 assert.deepEqual(levels,[.82,.45,0,.94]);
});
test('training shadow follows both live platforms in the registered map',()=>{
 const {w,s}=setup(),map=w.MAPS[s.ids.training],T=vm.runInContext('TerrainTraversal',w);
 T.install(map);
 const decks=T.enter(map);
 const hero={x:100,y:574,vy:0};
 for(let frame=0;frame<960;frame++){
  T.advance(map,hero,1/60);
  for(const b of decks.filter(b=>b.movingTerrain)){
   for(const a of map.platforms)if(Math.abs(a.y-b.y)<20)
    assert.ok(a.x+a.w+24<=b.x||b.x+b.w+24<=a.x,JSON.stringify([a,b]));
   const contacts=[];
   const g=new Proxy({ellipse(x,y){contacts.push(y)}},{get:(o,k)=>o[k]??(()=>{})});
   map.leafField.shadow(g,{x:b.x+b.w/2,y:b.y},574,map.platforms);
   assert.ok(contacts.some(y=>Math.abs(y-b.y)<=2),JSON.stringify([contacts,b]));
  }
 }
});

test('compact maps have no upper collisions, preserve arrivals, and keep the camp pier covered',()=>{
 const {w,p,s,enter}=setup();
 for(const [id,edge,arrival] of [['homeYard',2022,1962],['fire',2925,2865],['ruins',2925,2865],['cave',1850,1790],['camp',1650,1590],['trial',1500,1440]]){
  const m=enter(id);
  assert.deepEqual([m.platforms.length,m.height,m.cameraTop],[0,720,0],id);
  assert.deepEqual([m.width-150,m.width-210],[edge,arrival],id);
  for(const x of [220,arrival,edge]){
   p.x=x;p.y=574;w.cam=Math.min(x-220,m.width-1280);
   s.camera.enter(m);s.camera.focus(-350);s.camera.tick(m,1);
   assert.equal(s.camera.lift(),0);
   const at=s.camera.screen(x,574);assert.equal(s.camera.world(at.x,at.y).x,x);
  }
 }
 const camp=enter('camp');
 assert.equal(camp.shop.x-66,856);assert.equal(s.shopAt(922,574).target,'camp');
 assert.deepEqual(Array.from(camp.highlands.images(),a=>a.url),['assets/story/highlands/jetty.webp','assets/story/yard/oak.webp']);
 const jetty=camp.highlands.images()[0],file=fs.readFileSync(path.join(__dirname,"dist",jetty.url));
 assert.equal(file.toString('ascii',12,16),'VP8L');
 jetty.naturalWidth=1+(file.readUInt32LE(21)&16383);jetty.naturalHeight=1+((file.readUInt32LE(21)>>>14)&16383);
 assert.deepEqual([jetty.naturalWidth,jetty.naturalHeight],[1774,442]);
 const draws=[],ink={addColorStop(){}};
 const ctx=new Proxy({createLinearGradient:()=>ink,createRadialGradient:()=>ink,
  drawImage(img,...args){if(img.url?.endsWith('jetty.webp'))draws.push(args)}
 },{get:(o,k)=>o[k]??(()=>{})});
 w.ellipse=()=>{};
 for(const x of [0,260,520]){
  draws.length=0;
  assert.ok(camp.highlands.draw(ctx,x,1280,1,p.story,0));
  assert.equal(draws.length,2);
  for(const [sx,sy,sw,sh,dx,dy,dw] of draws){
   assert.ok(sx>=0&&sx+sw<=1774&&sy>=0&&sy+sh<=442);
   assert.equal(dx+dw,1280);
  }
 }
});
test('highest ledge jumps retain headroom, then settle without moving the hill on normal jumps',()=>{
 const {w,p,s,enter}=setup(),c=s.camera;
 for(const id of ['hill','flowers','wind','training','mushroom','crystal'])
 for(const hz of [30,40,60,120])for(const initial of [-650,-1000]){
  const m=enter(id),dt=Math.min(.033,1/hz);
  const deck=m.platforms.reduce((a,b)=>a.y<b.y?a:b);
  p.x=deck.x+deck.w/2;p.y=deck.y;let v=initial;
  c.tick(m,0);const rest=c.lift();
  for(let i=1;i<=3*hz;i++){
   v+=1550*dt;p.y=Math.min(deck.y,p.y+v*dt);
   if(p.y===deck.y)v=0;
   const before=c.lift();c.tick(m,i/hz);
   const pos=c.screen(p.x,p.y);
   assert.ok(pos.y>=120&&pos.y<=596,[id,hz,initial,pos.y].join('/'));
   assert.ok(Math.abs(c.lift()-before)<=Math.ceil(1000*dt)+1,id);
   assert.ok(Math.abs(c.world(pos.x,pos.y).y-p.y)<1e-6);
   if(id==='hill'&&initial===-650)assert.equal(c.lift(),0);
  }
  assert.equal(c.lift(),rest,id);
 }
});
test('vertical scrolling reuses the same canopy paths on repeated frames',()=>{
 const {w,s,enter}=setup();let builds=0;
 w.Path2D=class{constructor(){builds++}moveTo(){}lineTo(){}closePath(){}};
 const map=enter('mushroom'),g=new Proxy({},{get:()=>()=>{}});
 const frame=y=>{s.camera.focus(y);map.highlands.upper(g,630,1280,0)};
 frame(0);const first=builds;assert.ok(first>0);
 for(let i=0;i<120;i++)frame(250-i*5);
 assert.equal(builds,first);
 s.camera.focus(null);
});
test('patched engine honors both foot margins, ascent and drop-through on every fixed ledge',
 {skip:!process.env.LEAF_TEST_DIST},()=>{
 let game=fs.readFileSync(path.join(process.env.LEAF_TEST_DIST,'game.js'),'utf8');
 for(const [file,a,b] of rules)if(file==='game.js')game=game.replace(a,()=>b);
 const start=game.indexOf('let floor=terrainMap.harborFloor');
 const stop=game.indexOf('if(p.y>=floor)',start);
 assert.ok(start>=0&&stop>start);
 const floor=vm.runInNewContext('(platforms,p,old)=>{'+game.slice(start,stop)+'return floor}',{GROUND:574,terrainMap:{}});
 const {w}=setup();
 for(const m of w.MAPS)for(const b of m.platforms){
  const label=[m.name,b.x,b.y].join('/');
  for(const [x,inside] of [[b.x-12,false],[b.x-11,true],[b.x+b.w+11,true],[b.x+b.w+12,false]]){
   assert.equal(floor([b],{x,y:b.y+1,vy:100},b.y-2),inside?b.y:574,label);
   if(!inside)continue;
   assert.equal(floor(m.platforms,{x,y:b.y+1,vy:100},b.y-2),b.y,label);
   assert.equal(floor([b],{x,y:b.y+1,vy:-100},b.y+3),574,label);
   assert.equal(floor([b],{x,y:b.y+5,vy:110},b.y+2),574,label);
  }
 }
});
