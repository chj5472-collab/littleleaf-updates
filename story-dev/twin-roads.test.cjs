'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {dimensions,check}=require('./check-map.cjs');
const raw=f=>fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8');
function setup(){
 const ids={},maps=[],calls=[],saves=[];
 const p={x:0,y:574,level:32,job:'mage',secondJob:'druid',hp:10,story:{journal:{finale:{chapter:0,books:[]}}}};
 const c=vm.createContext({GROUND:574,MAPS:maps,p,Story:{ids},Windhaven:{data:{springs:{}}},
  started:true,menuOpen:null,cam:0,immune:0,cameraForPlayer:()=>Math.max(0,p.x-640),
  drawTravelPortal(...args){calls.push(args)},loadMap(i){p.map=i;p.x=220;p.y=574},
  save(){saves.push([p.map,p.x,p.y]);return true},hud(){},W:1280,H:720});
 c.window=c;
 for(const f of ['maps/terrain-traversal','events/last-leaf','events/twin-roads','events/finale'])vm.runInContext(raw(f),c);
 // Capture the actual native field renderer through its existing extension point.
 let render;c.LeafGroves={install(m,i,r){render=r}};
 c.LeafFinale.install(maps,ids);
 const roads=c.LeafTwinRoads;
 roads.install(maps,ids,render);
 roads.install(maps,ids,render);
 return {c,p,maps,ids,roads,render,calls,saves,climb:vm.runInContext('TerrainTraversal',c)};
}
test('동행로 여섯 곳은 주 경로 양끝을 보존하고 양쪽 모두 같은 입구로 복귀한다',()=>{
 const {c,p,maps,ids,roads,calls,saves}=setup();
 assert.equal(maps.filter(m=>m.finale.twins).length,6);
 for(let i=0;i<6;i++){
  const h=maps[ids['finale_'+i+'_2']],m=maps[ids['twins_'+i]],gate=h.finale.twinsGate;
  assert.deepEqual(Array.from(h.localLinks,e=>e.to),['finale_'+i+'_1','finale_'+i+'_3',m.storyId]);
  assert.equal(h.localLinks[2],gate);assert.equal(m.localLinks.length,2);
  assert.equal(m.finale.stage,7);assert.equal(m.finale.chapter,i);assert.equal(m.finale.host,h.storyId);
  assert.deepEqual(m.finale.field,h.finale.field);assert.equal(m.music,h.music);
  for(const x of [740,1590,2430,...h.traversal.climbs.filter(k=>k.bottom===574).map(k=>k.x),...h.localLinks.slice(0,2).map(k=>k.x)])
   assert(Math.abs(x-gate.x)>140);
  for(const [x,y] of h.finale.slots)if(y===574)assert(Math.abs(x-gate.x)>=76);
  for(const [j,e] of m.localLinks.entries()){
   p.map=ids[h.storyId];p.y=574;p.x=gate.x+140;
   assert.equal(roads.draw(),false);assert.equal(roads.portal(),false);
   p.x=gate.x;p.y=553;assert.equal(roads.portal(),false);
   p.y=574;c.Story.paused=true;assert.equal(roads.portal(),false);c.Story.paused=false;
   p.x+=j?139.5:-139.5;assert(roads.portal());assert.equal(p.map,ids[m.storyId]);
   assert.deepEqual(saves.at(-1),[p.map,roads.layout(i).rooms[0].start,574]);
   assert.equal(roads.portal(),false);
   calls.length=0;assert(roads.draw());
   assert.deepEqual(calls.map(a=>a.slice(0,2)),[[150,h.name],[m.width-150,h.name]]);
   assert.equal(e.to,h.storyId);p.x=e.x;assert(roads.portal());
   assert.deepEqual(saves.at(-1),[ids[h.storyId],gate.x,574]);assert(c.immune>=1);
   p.story.journal.finale.ended=true;
  }
 }
});
test('지상 시작점, 각 발자국 간격, 발판 착지와 등반 왕복',()=>{
 const {maps,roads,climb}=setup(),unique=new Set();
 for(const m of maps.filter(m=>m.finale.twins)){
  const {rooms,platforms,traversal,width}=roads.layout(m.finale.chapter);
  assert.equal(rooms.length,3);assert.equal(width,m.width);
  assert.deepEqual(platforms,m.platforms);assert.deepEqual(traversal,m.traversal);
  unique.add(JSON.stringify(rooms));
  const all=[{x:0,w:m.width,y:574},...climb.enter(m)],seen=[];
  rooms.forEach(({start,blue,gold},j)=>{
   const n=j===2?3:2;assert.equal(blue.length,n);assert.equal(gold.length,n);
   seen.push({x:start,y:574});
   for(const {x,y} of [...blue,...gold]){
    assert(x-start>=190&&x<1800*(j+1));
    assert(platforms.some(b=>b.y===y&&x>=b.x+50&&x<=b.x+b.w-50));
    seen.push({x,y});
   }
  });
  for(const [j,a] of seen.entries()){
   for(const b of seen.slice(j+1))assert(Math.abs(a.x-b.x)>=130||Math.abs(a.y-b.y)>=100);
   assert(m.localLinks.every(g=>Math.abs(a.x-g.x)>140));
  }
  assert.equal(new Set(traversal.climbs.map(a=>a.id)).size,6);
  for(const a of traversal.climbs){
   const p={x:a.x,y:a.bottom,vy:0};
   for(const up of [true,false]){
    const target=up?a.top:a.bottom;
    assert(all.some(b=>b.y===target&&p.x>=b.x+55&&p.x<=b.x+b.w-55));
    assert(climb.attach(m,p,up?-1:1));
    for(let i=0;i<180&&climb.climbing(m);i++)climb.stepClimb(m,p,1/60,{up,down:!up});
    assert.equal(p.y,target);assert(!climb.climbing(m));
   }
  }
  for(const ledge of m.platforms){
   const base=all.find(b=>b.y>ledge.y&&b.y-ledge.y<=110&&Math.min(b.x+b.w,ledge.x+ledge.w)-Math.max(b.x,ledge.x)>=180);
   assert(base,m.storyId+' inaccessible '+JSON.stringify(ledge));
   let x=Math.max(base.x,ledge.x)+38;
   while(traversal.climbs.some(a=>Math.abs(x-a.x)<35))x+=6;
   assert(x<Math.min(base.x+base.w,ledge.x+ledge.w)-32);
   for(const fps of [30,60,120])for(const up of [true,false]){
    let y=up?base.y:ledge.y+2,v=up?-650:110,hit;
    for(let i=0;i<fps&&!hit;i++){
     const old=y;v+=1550/fps;y+=v/fps;
     hit=all.find(b=>climb.landed(b,x,old,y,v));
    }
    assert.equal(hit,up?ledge:base);
   }
  }
 }
 assert.equal(unique.size,6);
});
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
test('각 장의 원경·바닥·발판 원본 해상도와 양끝 및 방별 카메라 범위',
 {skip:!fs.existsSync(root+'/assets/archer-fields/moss/floor.webp')},()=>{
 const {c,maps}=setup(),cache=new Map();
 function img(src){
  if(!cache.has(src)){
   const [naturalWidth,naturalHeight]=dimensions(src);
   cache.set(src,{src,naturalWidth,naturalHeight});
  }
  return cache.get(src);
 }
 c.Image=class{set src(s){const {naturalWidth,naturalHeight}=img(__dirname+'/dist/'+s);Object.assign(this,{file:s,naturalWidth,naturalHeight})}};
 c.trainingFieldImage=(f,k)=>img(root+'/assets/'+f.job+'-fields/'+f.art+'/'+k+'.webp');
 c.fieldLedgePart=(f,w)=>f.job==='mage'||w<360?'ledge1':'ledge2';
 for(const m of maps.filter(m=>m.finale.twins))for(const view of [0,420,1690,2520,3375,m.width-1280]){
  let bg=0,tiles=0,shelves=0;
  const g={save(){},restore(){},translate(){},scale(){},fillRect(){},createLinearGradient:()=>({addColorStop(){}}),
   drawImage(a,sx,sy,sw,sh,x,y,w,h){
    if(a.file){
     assert.equal(a.file,'assets/story/finale/horizon-'+m.finale.chapter+'.webp');
     assert.equal(w,1280);bg++;
    }else if(a.src.endsWith('floor.webp'))tiles++;else shelves++;
    assert(sw>=w&&sh>=h&&Math.abs(sw*h-sh*w)<1e-5);
    assert(sx>=0&&sy>=0&&sx+sw<=a.naturalWidth+1e-6&&sy+sh<=a.naturalHeight+1e-6);
    if(a.file)check([a.naturalWidth,a.naturalHeight],w,h,[sx,sy,sw,sh]);
   }};
  assert(m.leafField.draw(g,view,1280,0));assert.equal(bg,1);assert(tiles>0&&shelves>0);
 }
});

test('발자국 입구 여섯 곳의 방향·높이·설정 키가 실제 포탈 판정과 맞아요',()=>{
 const {c,p,ids,roads,maps}=setup();c.Story.control=action=>action==='dropThrough'?'V':'E';
 for(let i=0;i<6;i++){
  const host=ids['finale_'+i+'_2'],gate=maps[host].finale.twinsGate;
  for(const [dx,dy,expect] of [[-140,0,'오른쪽 →'],[140,0,'← 왼쪽'],[0,-21,'지상으로'],[0,20,'V'],[-139,0,'V'],[139,0,'V']]){
   Object.assign(p,{x:gate.x+dx,y:c.GROUND+dy,map:host});
   assert.equal(roads.entryCue((i+1)%6),'');assert.equal(roads.entryCue(i),expect);
   assert.equal(roads.portal(),expect==='V');
   assert.equal(p.map,expect==='V'?ids['twins_'+i]:host);
   if(p.map!==host)assert.equal(roads.entryCue(i),'');
  }
 }
});
