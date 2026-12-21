'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const world=vm.createContext({Image:class{},WindForest:{},window:null,WindhavenArt:{},Story:{ids:{}},MAPS:[],p:{story:{chapter:1,journal:{windhaven:{index:3}}}},
 LeafWindhaven:{list:()=>[1,2,3]},StoryTrial:{active:()=>false},menuOpen:false,cam:0,cameraForPlayer:()=>0,save(){}});
world.window=world;
for(const name of ['maps/windhaven-data','maps/windhaven','maps/terrain-traversal','maps/highland-routes','maps/ascent','events/chapter'])
 vm.runInContext(fs.readFileSync(__dirname+'/dist/'+name+'.js','utf8'),world,{filename:name});
const {Story:{ids},MAPS:maps,p,LeafChapter:chapter}=world;
const [ascent,rope,routes,town]=vm.runInContext('[AscentFields,TerrainTraversal,HighlandRoutes,Windhaven]',world);
for(const storyId of ['wind','crystal','mushroom']){
 const [width,height]=routes.sizes[storyId];
 ids[storyId]=maps.push({storyId,width,height})-1;
}
ids.camp=maps.push({storyId:'camp',name:'모닥불 야영지',width:1800})-1;
ids.cave=maps.push({storyId:'cave',name:'암흑잎의 봉인전',width:2000})-1;
town.install(maps,ids,-1);
ascent.install(maps,ids);
world.loadMap=i=>{p.map=i};
const chain=['windhaven','mushroom','crystal','mistVale','camp','mapleDusk','whisperWood','darkSanctum','cave'];
test('all eight passages have reciprocal entries clear of the activation zone',()=>{
 p.map=ids.windhaven;
 for(const id of [...chain.slice(1),...chain.slice(0,-1).reverse()]){
  const from=maps[p.map],edge=from.fieldLinks.find(e=>e.to===id);
  p.x=edge.x;p.y=edge.y-edge.rangeY-1;assert(!chapter.portal());
  p.y=edge.y;assert(chapter.portal());assert.equal(p.map,ids[id]);assert.equal(p.x,edge.arrival.x);
  const back=maps[p.map].fieldLinks.find(e=>e.to===from.storyId);
  assert(back&&chapter.open(back)&&Math.abs(back.x-p.x)>back.rangeX&&Math.abs(back.x-p.x)<=155);
 }
});
for(const id of chain.slice(3).filter(id=>id!=='camp'&&id!=='cave'))test(id+' – all ledges reachable, upper bands require climbing',()=>{
 const map=maps[ids[id]],{width,height,platforms,traversal:{climbs}}=map;
 assert.deepEqual([width,height],Array.from(routes.sizes.wind));
 const all=[{x:0,w:width,y:574},...platforms];rope.enter(map);
 const floor=(x,y)=>all.find(b=>b.y===y&&x>=b.x&&x<=b.x+b.w);
 for(const r of climbs){
  assert(floor(r.x,r.top)&&floor(r.x,r.bottom));
  const actor={x:r.x,y:r.bottom};
  for(const up of [true,false]){
   let steps=0;
   do{assert(rope.stepClimb(map,actor,1/60,{up,down:!up}));assert(++steps<600)}while(rope.climbing(map));
   assert.equal(actor.y,up?r.top:r.bottom);
  }
 }
 function reach(velocity,withRopes){
  const seen=new Set([all[0]]);
  for(const a of seen)for(const b of all){
   const gap=Math.max(a.x-b.x-b.w,b.x-a.x-a.w,0),disc=velocity**2-3100*(a.y-b.y);
   if(disc>=0&&(Math.sqrt(disc)+velocity)*260/1550>gap+20||
    withRopes&&climbs.some(r=>floor(r.x,r.bottom)===a&&floor(r.x,r.top)===b))seen.add(b);
  }
  return seen.size;
 }
 assert.equal(reach(650,true),all.length);
 assert(reach(1000,false)<all.length);
});

test('field backgrounds keep native pixels and cover the view through camera limits',()=>{
 const context=vm.createContext({Image:class{naturalWidth=1774;naturalHeight=887},HighlandRoutes:routes});
 const high=vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/highlands.js','utf8')+';Highlands',context);
 let crop;
 const g=new Proxy({globalAlpha:1,createLinearGradient:()=>({addColorStop(){}}),
  drawImage(img,...args){crop??=args}}, {get:(obj,key)=>obj[key]??(()=>{})});
 function check(bg,minHeight){
  const [sx,sy,w,h,x,y,dw,dh]=crop;
  assert.deepEqual([w,h,x],[1280,dh,0]);
  assert.equal(dw,w);
  assert.ok(crop.every(Number.isInteger)&&sx>=0&&sy>=0&&sx+w<=bg.naturalWidth&&sy+h<=bg.naturalHeight&&h>=minHeight);
 }
 for(const map of maps.filter(m=>m.ascent!=null)){
  const [bg,art]=map.leafField.images();
  Object.assign(bg,{naturalWidth:1817,naturalHeight:866});art.naturalWidth=1800;
  for(const x of [0,1610,map.width-1280])for(const lift of [0,1,100,128,146,720,-map.cameraTop]){
   crop=null;
   assert.ok(map.leafField.draw(g,x,1280,1,{},lift));
   check(bg,Math.min(720,588+lift));
  }
 }
 for(const storyId of ['wind','mushroom','crystal']){
  const map={storyId,width:routes.sizes[storyId][0],platforms:[],leafField:{}};
  high.install(map);
  for(const x of [0,map.width-1280]){
   context.StoryCamera={lift:()=>-map.cameraTop};
   crop=null;
   map.highlands.upper(g,x,1280,0);
   check(new context.Image(),720);
  }
 }
});

test('only the sanctum entrance is red, with a clear floor for boss attacks',()=>{
 const entrance=maps[ids.darkSanctum].fieldLinks.find(e=>e.to==='cave');
 const back=maps[ids.cave].fieldLinks.find(e=>e.to==='darkSanctum');
 assert.deepEqual([entrance.x,entrance.arrival.x,back.x,back.arrival.x],[4350,300,150,4200]);
 assert(entrance.bossGate&&!back.bossGate);
 assert.equal(town.data.links.filter(e=>e.bossGate).length,1);
 const scene=routes.build({storyId:'cave',platforms:[]});
 assert.deepEqual([scene.width,scene.height,scene.spans.length],[2000,720,0]);
});
