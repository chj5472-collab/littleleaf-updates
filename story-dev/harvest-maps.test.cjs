'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {dimensions}=require('./check-map.cjs');
function setup(overrides={}){
 const ids={windhaven:0,caldeonCity:1},links=[],events=[];
 const c={window:null,MAPS:[{storyId:'windhaven'},{storyId:'caldeonCity'}],GROUND:574,W:1280,WORLD:4500,
  started:true,characterCreated:true,menuOpen:false,secondJobTestVisit:false,StoryField:{monsterId(){}},StoryTrial:{active:()=>false},
  activeCharacterSlot:0,cam:0,immune:0,time:0,mobs:[],Image:class{},queueMicrotask,performance,
  CustomEvent:class{constructor(type,{detail}){Object.assign(this,{type,detail})}},dispatchEvent:e=>events.push(e),events,
  Windhaven:{data:{springs:{},links},linksFrom:id=>links.filter(l=>l.from===id),springImage:()=>({})},
  Story:{ids,paused:false,current(){},stages:[],control:()=>'',scatter:m=>c.LeafHarvest.roll(m)},
  ROUTE_FIELDS:{warrior:[-1]},hud(){},save(){},msg(){},gainXP(){},xpToNextLevel:n=>n*100,
  maxHP:()=>100,maxMP:()=>40,cameraForPlayer:()=>0,StoryDialogue:{active:()=>false},StoryEvents:{active:()=>false},
  p:{job:'warrior',hp:100,level:20,x:3100,y:574,story:{journal:{windhaven:{arrivedJob:'warrior',palaceStep:17,patrol:{stage:9}}}}},
  spawn:(x,y)=>({alive:true,x,y,home:x,base:y,stun:0,hurt:0,seed:2,knock:0}),...overrides};
 c.window=c;vm.createContext(c);
 const run=f=>vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c,{filename:f});
 run('events/job-chapters');
 for(const id of 'stonewind ashgate frostkeep dawnwall stillwater wordfall unbound vowelspring pinewatch reedveil saltflight nightpine emberstep tidebreak cinderpit openhand expeditions springs warrior-harvest'.split(' '))run('events/'+id);
 for(const id of ['terrain-traversal','gate-cast','roads30','east-road','harvest-attacks','arden-fx','harvest-combat','harvest'])run('maps/'+id);
 run('gear/world-data');
 vm.runInContext('LeafRoads.install();EastRoad.install(MAPS,Story.ids);LeafHarvestMaps.install(MAPS,Story.ids);LeafHarvest.link();window.atlas=LeafAtlasData;window.terrain=TerrainTraversal;',c);
 c.go=id=>{
  const map=c.MAPS[ids[id]];assert(map,id);
  c.p.map=ids[id];c.mobs=[];c.p.x=map.width-320;c.p.y=574;c.WORLD=map.width;
  if(map.journey)c.LeafRoads.enter();
  return map;
 };
 c.loadMap=i=>c.go(c.MAPS[i].storyId);
 return c;
}
module.exports={setup};
if(require.main===module){
test('보리여울 낮과 수확제에 샘을 한 번만 그리고 주민과 카일을 앞에 표시한다',async()=>{
 const calls=[],noop=()=>{};
 const g=new Proxy({drawImage(img){calls.push(img.src)},createRadialGradient:()=>({addColorStop:noop}),
  createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 const c=setup({Image:class{naturalWidth=1800;naturalHeight=900;complete=true},addEventListener:noop,
  document:{createElement:()=>({src:'spring',getContext:()=>({drawImage:noop})})}});
 const map=c.go('boriyeoul'),view=c.cam=1760;
 for(const file of ['windhaven-data','windhaven-art','windhaven','harvest-props','kyle-act'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
 const town=c.LeafWindhavenField;
 Object.assign(town.data.springs,c.Windhaven.data.springs);
 c.Story.npcName=(_,name)=>calls.push(name);
 c.p.story.journal.harvest={i:10,kills:0,items:0,sites:[],accepted:false,paid:[]};
 c.p.x=map.spring.x;c.LeafSprings.arrive();
 function frame(night){
  calls.length=0;
  assert(map.leafField.draw(g,view,c.W,1));
  if(night)c.LeafHarvest.draw(g);
  town.foreground(g,map.storyId,view,c.W,1);
  const index=calls.indexOf('spring');
  assert.equal(calls.filter(v=>v==='spring').length,1);
  const backdrop=calls.indexOf('assets/story/harvest/'+(night?'festival':'boriyeoul')+'.webp');
  assert(backdrop>=0&&backdrop<index);
  const front=['assets/story/gate-cast/barley_howard.webp','촌장 하워드'];
  if(night)front.push('assets/story/harvest-props/scene.webp','assets/story/caldeon/kyle.webp');
  for(const id of front)assert(calls.indexOf(id)>index,id+' must be in front of the spring');
 }
 frame(false);
 assert(c.LeafSprings.interact());assert.equal(c.p.story.springs.last,map.spring.id);
 frame(false);
 c.p.x=2416;
 c.StoryEvents.play=steps=>{steps.find(step=>step.type==='actor').update(1);return 'complete'};
 assert(c.LeafHarvest.talk());assert(c.LeafHarvest.festival());
 frame(true);
 await Promise.resolve();assert(!c.LeafHarvest.festival());
 frame(false);
 const gate=c.go('ashgate');
 c.LeafSprings.arrive();calls.length=0;
 assert(gate.leafField.draw(g,0,c.W,1));
 town.foreground(g,gate.storyId,0,c.W,1);
 assert.equal(calls.filter(v=>v==='spring').length,1);
 assert(calls.indexOf('spring')<calls.indexOf('assets/story/gate-cast/otto.webp'));
 c.go('boriyeoul');c.LeafSprings.arrive();frame(false);
});
test('Stable round trips, sanctuary registration points, no hidden fields and non-overlapping destinations',async()=>{
 const c=setup(),r=c.LeafHarvestMaps.route,ids=c.Story.ids;
 assert(!c.MAPS.some(m=>m.storyId?.endsWith('_hollow')));
 for(const [i,id] of r.entries()){
  const m=c.go(id);
  const links=m.harvest?.links||m.localLinks;
  if(i>0){
   const adjacent=[r[i-1],r[i+1]].filter(Boolean);
   assert.deepEqual(Array.from(links,e=>e.to),adjacent,id);
   assert.deepEqual(Array.from(m.returnLinks),adjacent,id);
   if(m.journey){
    assert.deepEqual(Array.from(c.LeafRoads.gates(),e=>c.MAPS[e.to].storyId),adjacent,id);
    assert.equal(c.LeafRoads.miniMarkers().filter(e=>e.kind==='portal').length,adjacent.length);
   }
  }
  for(const to of [r[i-1],r[i+1]].filter(Boolean)){
   const e=links.find(d=>d.to===to);
   assert(e,id+' to '+to);
   const forward=to===r[i+1];
   assert.equal(e.x,forward?150:m.width-150);
   assert.equal(e.arrival,forward?c.MAPS[ids[to]].width-320:320);
   assert(e.arrival>0&&e.arrival<c.MAPS[ids[to]].width);
   if(m.journey){
    c.go(id);c.p.x=e.x;
    assert(c.LeafRoads.miniMarkers().some(d=>d.kind==='portal'&&d.x===e.x&&d.bossGate===(to==='ag_keep')));
    assert(c.LeafRoads.portal());assert.equal(c.p.map,ids[to]);assert.equal(c.p.x,e.arrival);
   }
  }
  if(m.spring)assert.equal(c.Windhaven.data.springs[m.spring.id],m.spring);
  c.go(id);c.atlas.visit();
 }
 const page=c.atlas.pages().find(p=>p.title==='보리여울 너머');
 assert.equal(page.nodes.length,15);assert.equal(page.road.length,14);
 const m=c.go('boriyeoul'),x=m.spring.x,hero=c.p;
 await c.LeafHarvestMaps.setFestival(true);assert(c.LeafHarvestMaps.evening());
 c.p={};assert(!c.LeafHarvestMaps.evening());c.p=hero;
 await c.LeafHarvestMaps.setFestival(false);assert.equal(m.spring.x,x);
});
test('Ashgate stone road tracks the camera at full speed with no seam gaps',()=>{
 const c=setup(),m=c.go('ashgate'),bg=c.LeafHarvestMaps.image('ashgate');
 [bg.naturalWidth,bg.naturalHeight]=dimensions(__dirname+'/dist/'+bg.src);
 const w=1280,top=m.groundY-6,world=new Map(),noop=()=>{};
 for(let view=0;view<=m.width-w;view++){
  let covered=0;
  const g={save:noop,restore:noop,translate:noop,drawImage(im,sx,sy,sw,sh,x,y,dw,dh){
   assert.equal(sw,dw);assert.equal(sh,dh);
   assert(sx>=0&&sx+sw<=im.naturalWidth&&sy>=0&&sy+sh<=im.naturalHeight);
   if(!y){assert.equal(dh,top);assert.equal(sx,Math.round(view*392/1600));return}
   assert.equal(y,top);assert.equal(y+dh,720);assert.equal(x,covered);
   for(const u of [0,sw-1]){
    const pos=view+x+u;
    if(world.has(pos))assert.equal(sx+u,world.get(pos));
    world.set(pos,sx+u);
   }
   covered+=dw;
  }};
  assert(m.leafField.draw(g,view,w,0));assert.equal(covered,w);
 }
 assert.equal(world.size,m.width);
});
test('Every hunting ledge is reachable from the ground and layouts survive a reload',()=>{
 const c=setup(),reload=setup(),roster=new Set(),full=[],sizes=new Set();
 for(const id of c.LeafHarvestMaps.route.slice(1)){
  const m=c.go(id);
  for(const im of m.leafField.images()){
   if(!im.src)continue;
   const [w,h]=dimensions(__dirname+'/dist/'+im.src);
   if(im.src.endsWith('/'+id+'.webp'))assert(w>=1280&&h>=720);
  }
  const floor=(x,y)=>y===574||m.platforms.some(b=>b.y===y&&b.x<=x&&b.x+b.w>=x);
  for(const rope of m.traversal?.climbs||[]){
   assert(floor(rope.x,rope.top)&&floor(rope.x,rope.bottom),id+' '+JSON.stringify(rope));
  }
  if(!m.journey?.hunt)continue;
  const other=reload.go(id),ropes=m.traversal.climbs;
  assert.equal(JSON.stringify([m.platforms,ropes,m.journey.hunt.slots]),
   JSON.stringify([other.platforms,other.traversal.climbs,other.journey.hunt.slots]));
  sizes.add(m.platforms.length);
  const reached=[];
  for(const b of [...m.platforms].sort((a,b)=>b.y-a.y)){
   assert(b.x>=0&&b.x+b.w<=m.width&&b.w>=280,id);
   for(const a of reached)if(a.x<b.x+b.w&&b.x<a.x+a.w)assert(a.y-b.y>=210,id);
   const access=ropes.filter(r=>r.top===b.y&&r.x>=b.x+60&&r.x<=b.x+b.w-60&&
    (r.bottom===574||reached.some(a=>a.y===r.bottom&&r.x>=a.x+60&&r.x<=a.x+a.w-60)));
   assert(access.length>0,id+' '+JSON.stringify(b));
   if(b.w===m.width){assert(access.length>=4);full.push(id)}
   reached.push(b);
  }
  for(let i=0;i<9;i++)c.LeafRoads.tick(.16);
  assert.equal(c.mobs.length,44,id);
  assert.equal(new Set(c.mobs.map(m=>m.x+','+m.y)).size,44,id);
  for(const mob of c.mobs){
   assert(floor(mob.x,mob.y));assert.equal(mob.harvest.def.level,mob.level);
   assert(ropes.every(r=>r.top!==mob.base&&r.bottom!==mob.base||Math.abs(mob.home-r.x)>=80),id);
   assert(!c.mobs.some(a=>a!==mob&&a.base===mob.base&&Math.abs(a.home-mob.home)<200),id);
   roster.add(mob.monsterId);
  }
 }
 assert(sizes.size>=5);
 assert.deepEqual(full,['windmillHill','boarGlen','ag_wall','ag_span']);
 assert.equal(roster.size,12);
 assert.equal(c.LeafRoads.catalog().length,80);
 for(const id of roster)assert(c.LeafRoads.monsterBook().some(row=>row.id==='ashgate/'+id));
});
test('Long ledges tile without stretching, holes or overlaps as the camera pans',()=>{
 const c=setup();
 for(const id of c.LeafHarvestMaps.hunts){
  const m=c.go(id);
  for(const im of m.leafField.images())if(im.src)
   [im.naturalWidth,im.naturalHeight]=dimensions(__dirname+'/dist/'+im.src);
  for(const b of m.platforms.filter(b=>b.w>944)){
   const lift=480-b.y;
   for(const at of [b.x,b.x+b.w/2,b.x+b.w]){
    const view=Math.round(Math.max(0,Math.min(m.width-1280,at-640)));
    const start=Math.max(0,b.x-view),end=Math.min(1280,b.x+b.w-view);
    const stack=[];
    let tx=0,ty=0,scale=1,cursor=start;
    const g={
     save(){stack.push([tx,ty,scale])},restore(){[tx,ty,scale]=stack.pop()},
     translate(x,y){tx+=x*scale;ty+=y},scale(x){scale*=x},
     drawImage(im,sx,sy,sw,sh,x,y,w,h){
      if(!im.src.endsWith('/platforms.webp')||Math.abs(ty+y-480)>24)return;
      const left=tx+scale*x+(scale<0?-w:0),right=left+w;
      if(right<=start||left>=end)return;
      assert(w<=sw+1&&h<=sh,id);
      assert.equal(Math.max(0,left),cursor,id);
      cursor=Math.min(1280,right);
     }
    };
    assert(m.leafField.draw(g,view,1280,0,{},lift));
    assert.equal(cursor,end,id);
    assert.equal(stack.length,0);
   }
  }
 }
});
test('Twelve species, six motion states, telegraph, attack, contact, invulnerability, death',()=>{
 const c=setup(),a=c.LeafHarvestCombat;
 for(const id of c.LeafHarvestMaps.route.slice(2)){
  const map=c.go(id);if(!map.journey.hunt)continue;
  c.LeafRoads.tick(.16);c.LeafRoads.tick(.16);
  for(const m of c.mobs){
   const {def}=m.harvest;
   c.p.y=m.base;c.p.x=m.x;c.immune=0;assert(a.contact(m));c.immune=1;assert(!a.contact(m));c.immune=0;
   assert(a.pose(m,0)<4);m.walking=true;assert(a.pose(m,0)>=4);m.walking=false;
   for(const special of [false,true]){
    c.p.x=m.x+30;m.harvest.cool=0;m.harvest.turn=+special;
    a.patrol(m,.01);assert.equal(a.pose(m,0),special?10:8);
    assert(!a.strike(m,.1));let hit=false;
    for(let i=0;i<90;i++){
     if(special&&def.distance)c.p.x=m.x+21;
     if(a.strike(m,.016))hit=true;
    }
    assert(hit,id+' '+m.name+' '+special);
   }
   m.hurt=.3;assert.equal(a.pose(m,0),12);
   m.alive=false;c.LeafRoads.killed(m);assert(m.paid);
   assert.equal(a.pose(m,0),13);m.death=.02;assert.equal(a.pose(m,0),15);
  }
 }
});
test('Every rope can be attached, climbed and descended through the shared controller',()=>{
 const c=setup(),ctrl=c.terrain;
 let count=0;
 for(const id of c.LeafHarvestMaps.route.slice(1)){
  const map=c.go(id);ctrl.enter(map);
  for(const rope of map.traversal?.climbs||[]){
   count++;
   for(const up of [true,false]){
    Object.assign(c.p,{x:rope.x,y:up?rope.bottom:rope.top,vy:0});
    ctrl.detach();assert(ctrl.attach(map,c.p,up?-1:1));
    for(let i=0;i<60&&ctrl.climbing(map);i++)ctrl.stepClimb(map,c.p,.08,{up,down:!up});
    assert.equal(c.p.y,up?rope.top:rope.bottom,rope.id);
   }
  }
 }
 assert.equal(count,228);
});
test('Camera follows every harvest rope both ways and returns to ground level on exit',()=>{
 const c=setup(),ctrl=c.terrain;
 const camera=vm.runInNewContext(fs.readFileSync(__dirname+'/story.js','utf8')+';StoryCamera',
  {p:c.p,cam:0,window:{},StoryField:{}});
 let count=0;
 for(const id of c.LeafHarvestMaps.route.slice(1)){
  const map=c.go(id);
  if(!map.journey?.hunt)continue;
  ctrl.enter(map);
  for(const rope of map.traversal.climbs){
   count++;
   Object.assign(c.p,{x:rope.x,y:rope.bottom,vy:0});
   let t=0;
   camera.enter(map);camera.tick(map,t);
   for(const up of [true,false]){
    assert(ctrl.attach(map,c.p,up?-1:1),rope.id);
    for(let n=0;n<240&&ctrl.climbing(map);n++){
     ctrl.stepClimb(map,c.p,1/60,{up,down:!up});
     camera.tick(map,t+=1/60);
     const point=camera.screen(c.p.x,c.p.y);
     assert(point.y>=180&&point.y<=600,rope.id+' screen y='+point.y);
     assert(camera.lift()>=0&&camera.lift()<=-map.cameraTop,rope.id);
    }
    assert.equal(c.p.y,up?rope.top:rope.bottom,rope.id);
    for(let n=0;n<45;n++)camera.tick(map,t+=1/60);
    assert.equal(camera.screen(rope.x,c.p.y).y,Math.max(390,c.p.y),rope.id);
   }
  }
  const exit=c.go('boriyeoul');
  camera.tick(exit,0);
  assert.equal(camera.lift(),0);
 }
 assert.equal(count,227);
});
test('Harvest quest sites emit their stable ids exactly once per collection',()=>{
 const c=setup();
 c.go('ag_road');c.p.story.journal.harvest={i:12,accepted:false,kills:0,sites:[],paid:[]};
 for(const x of [600,910,1190]){
  c.p.x=x;assert(c.LeafHarvest.talk());
 }
 assert.deepEqual(c.events.filter(e=>e.type==='leaf:harvest-inspect').map(e=>e.detail.key),['ag_wreck','ag_cargo','ag_tracks']);
});
test('Native spring registration and cross-region revival',()=>{
 const c=setup();
 for(const id of ['boriyeoul','ashgate']){
  const m=c.go(id);c.p.x=m.spring.x;
  c.LeafSprings.arrive();assert(c.LeafSprings.interact());
  c.go('ag_wall');c.p.hp=1;assert(c.LeafSprings.revive());
  assert.equal(c.MAPS[c.p.map],m);assert.equal(c.p.x,m.spring.x);assert.equal(c.p.hp,100);
 }
});
test('Arden is story-controlled. Phase 2 is stronger. Clear does not auto-advance, respawn or double pay',async()=>{
 const c=setup(),roads=c.LeafRoads;
 c.go('ag_keep');await Promise.resolve();
 roads.tick(.2);assert.equal(c.mobs.length,0);
 c.p.level=25;c.p.story.journal.harvest={i:19,accepted:true,kills:0,sites:[],paid:[]};
 roads.tick(.2);const b=c.mobs[0];assert(b.roadBoss&&b.level===25);
 b.hp=b.maxHP/2;
 const moves=new Set();
 for(let i=0;i<3100;i++){
  roads.strike(b,.016);
  if(b.duel){assert(b.duel.late);moves.add(b.duel.title)}
 }
 assert.equal(moves.size,3);
 b.alive=false;roads.killed(b);roads.killed(b);
 assert.equal(c.p.story.journal.harvest.i,19);assert.equal(c.p.story.journal.harvest.kills,1);
 assert.equal(c.events.filter(e=>e.type==='leaf:arden-clear').length,1);
 b.death=0;roads.tick(6);assert.equal(c.mobs.length,0);
});
test('12 single-species fields each replenish all 44 distinct positions in 18 seconds without lane aliases',()=>{
 const c=setup(),roads=c.LeafRoads,seen=new Set();
 for(const id of c.LeafHarvestMaps.hunts){
  const map=c.go(id);
  c.p.x=180;roads.tick(1/60);
  const wave=()=>c.mobs.map(m=>[m.lane,m.monsterId,m.home,m.base]);
  const original=wave();
  assert.equal(original.length,44,id);
  assert.equal(new Set(c.mobs.map(m=>m.monsterId)).size,1);
  assert.equal(c.mobs.filter(m=>m.base===574).length,6);
  seen.add(c.mobs[0].monsterId);
  const packs=new Set();
  for(const b of map.platforms){
   const n=c.mobs.filter(m=>m.base===b.y&&m.home>b.x&&m.home<b.x+b.w).length;
   assert(n>=1&&n<=(b.w===map.width?12:5),id);packs.add(n);
  }
  for(const n of [1,2,3,5])assert(packs.has(n),id+' missing pack of '+n);
  const kill=m=>{m.alive=false;m.hp=0;roads.killed(m);assert(m.paid);m.death=0};
  for(const m of c.mobs)kill(m);
  for(let i=0;i<179;i++)roads.tick(.1);
  assert.equal(c.mobs.length,0,id);
  roads.tick(.1);assert.deepEqual(wave(),original);
  // Positions 0 and 32 used to share a bit. Keep 0 alive while 32 respawns.
  const target=c.mobs[32];
  kill(target);c.p.x=target.home;c.p.y=target.base;
  roads.tick(18);assert.equal(c.mobs.length,43);
  c.p.x=180;c.p.y=574;roads.tick(.5);
  assert.equal(c.mobs.length,44);assert.equal(c.mobs.at(-1).lane,32);
  assert.equal(c.mobs.filter(m=>m.lane===0).length,1);
 }
 assert.equal(seen.size,12);
});
}
