'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {dimensions,check}=require('./check-map.cjs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
function setup(){
 const c={MAPS:[],GROUND:574,H:720,W:1280,Story:{ids:{}},Windhaven:{data:{springs:{}}},mobs:[],
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),xpToNextLevel:()=>4000,
  Image:class{},p:{job:'archer',secondJob:'sniper',level:60,story:{journal:{finale:{chapter:5,books:[]}}}}};
 c.window=c;vm.createContext(c);
 for(const f of ['maps/terrain-traversal','events/last-leaf','events/memory-groves','events/finale'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c);
 c.LeafFinale.install(c.MAPS,c.Story.ids);
 c.climb=vm.runInContext('TerrainTraversal',c);
 c.fields=c.MAPS.filter(m=>m.finale.stage>0&&m.finale.stage<4);
 return c;
}
test('18 fields preserve encounters, portal clearance, stable respawns and raised grove arrivals',()=>{
 const c=setup();
 assert.equal(c.fields.length,18);
 assert.equal(new Set(c.fields.map(m=>JSON.stringify(m.platforms))).size,18);
 let groves=0;
 for(const map of c.fields){
  const {chapter,stage,trail}=map.finale;
  c.p.map=c.MAPS.indexOf(map);c.LeafFinale.enter();
  assert.equal(c.mobs.length,[28,31,22,33,27,29,24,32][chapter+stage-1]);
  const initial=c.mobs.map(m=>[m.x,m.y,m.elite,m.level,m.hp]);
  const lows=map.platforms.filter(b=>b.y>434);
  assert.equal(lows.length,3);
  assert(lows.every((b,i)=>i===0||lows[i-1].x+lows[i-1].w<b.x));
  if(trail){groves++;assert(trail.y<410);assert(lows.some(b=>b.x+120<trail.x&&b.x+b.w-120>trail.x))}
  const populations=map.platforms.map(b=>c.mobs.filter(m=>m.base===b.y&&m.x>b.x&&m.x<b.x+b.w).length);
  assert(Math.max(...populations)>=3&&Math.max(...populations)<=5);
  for(const m of c.mobs){
   assert(m.x>460&&m.x<map.width-460);
   if(m.y!==574)assert(map.platforms.some(b=>b.y===m.y&&m.x>=b.x+100&&m.x<=b.x+b.w-100));
   if(m.y===trail?.y)assert(Math.abs(m.x-trail.x)>=88);
   if(stage===2)for(const [x,y] of [...lows.map(b=>[b.x+b.w/2,b.y]),...[740,1590,2430].map(x=>[x,574])])
    if(m.y===y)assert(Math.abs(m.x-x)>=76);
   for(const a of map.traversal.climbs)if(a.top===m.y||a.bottom===m.y)assert(Math.abs(a.x-m.x)>=75);
   for(const n of c.mobs)if(m!==n&&m.y===n.y)assert(Math.abs(m.home-n.home)>=130);
   m.alive=false;m.x+=70;m.t=0;
  }
  c.LeafFinale.tick(.02);
  assert.deepEqual(c.mobs.map(m=>[m.x,m.y,m.elite,m.level,m.hp]),initial);
  // Both the warrior's Grasp and the breaker's carry can change home/base.
  for(const m of c.mobs)Object.assign(m,{alive:false,t:0,home:558,base:574,x:558,y:574});
  c.LeafFinale.tick(.02);
  assert.deepEqual(c.mobs.map(m=>[m.x,m.y,m.elite,m.level,m.hp]),initial);
 }
 assert.equal(groves,6);
});
test('all 108 ledges support basic jumps, drops and every ladder or rope round trip',()=>{
 const {fields,climb}=setup();
 for(const map of fields){
  const ledges=climb.enter(map),floor={x:0,y:574,w:map.width},all=[floor,...ledges];
  assert.equal(ledges.length,6);
  const {climbs}=map.traversal;
  assert.equal(climbs.length,3);
  assert.equal(new Set(climbs.map(a=>a.type)).size,2);
  for(const a of climbs){
   const p={x:a.x,y:a.bottom,vy:0};
   for(const up of [true,false]){
    const target=up?a.top:a.bottom;
    assert(all.some(b=>b.y===target&&p.x>=b.x+65&&p.x<=b.x+b.w-65));
    assert(climb.attach(map,p,up?-1:1));
    for(let n=0;n<100&&climb.climbing(map);n++)climb.stepClimb(map,p,1/60,{up,down:!up});
    assert.equal(p.y,target);assert(!climb.climbing(map));
   }
  }
  for(const b of ledges){
   const lower=all.find(l=>l.y>b.y&&l.y-b.y<=115&&Math.min(l.x+l.w,b.x+b.w)-Math.max(l.x,b.x)>=200);
   assert(lower,map.storyId);
   const x1=Math.max(lower.x,b.x)+36,x2=Math.min(lower.x+lower.w,b.x+b.w)-36;
   const x=[x1,x2,(x1+x2)/2].find(x=>climbs.every(a=>Math.abs(a.x-x)>31)&&Math.abs((map.finale.trail?.x??-1)-x)>90);
   assert(x,map.storyId);
   for(const fps of [30,60,120])for(const up of [true,false]){
    let y=up?lower.y:b.y+2,v=up?-650:110,hit;
    for(let i=0;i<fps&&!hit;i++){
     const old=y;v+=1550/fps;y+=v/fps;
     hit=all.find(d=>climb.landed(d,x,old,y,v));
    }
    assert.equal(hit,up?b:lower,map.storyId+' '+fps+'Hz');
   }
  }
 }
});
test('36 maps draw native floors and continuous proportional ledges at both ends and mid-scroll',
 {skip:!fs.existsSync(root+'/assets/archer-fields/moss/floor.webp')},()=>{
 const c=setup(),images=new Map();
 function load(src){
  if(!images.has(src)){
   const [naturalWidth,naturalHeight]=dimensions(src);
   images.set(src,{src,naturalWidth,naturalHeight});
  }
  return images.get(src);
 }
 c.Image=class{set src(file){const a=load(__dirname+'/dist/'+file);this.naturalWidth=a.naturalWidth;this.naturalHeight=a.naturalHeight;this.file=file}};
 c.trainingFieldImage=(f,k)=>load(root+'/assets/'+f.job+'-fields/'+f.art+'/'+k+'.webp');
 c.fieldLedgePart=(f,width)=>f.job==='mage'?'ledge1':width>=360?'ledge2':'ledge1';
 for(const m of c.MAPS)for(const view of [0,(m.width-1280)/2+.42,m.width-1280]){
  let dx=0,scale=1,bgs=0;
  const stack=[],floors=[],rows=new Map();
  const g={fillRect(){},createLinearGradient:()=>({addColorStop(){}}),
   save(){stack.push([dx,scale])},restore(){[dx,scale]=stack.pop()},translate(x){dx+=x*scale},scale(x){scale*=x},
   drawImage(a,sx,sy,sw,sh,x,y,w,h){
    const size=[a.naturalWidth,a.naturalHeight];
    assert(sw>=w&&sh>=h&&Math.abs(sw*h-sh*w)<1e-6);
    assert(sx>=0&&sy>=0&&sx+sw<=size[0]+1e-6&&sy+sh<=size[1]+1e-6);
    if(a.file){check(size,w,h,[sx,sy,sw,sh]);bgs++;return}
    const start=Math.round(view)+dx+scale*x-(scale<0?w:0);
    if(a.src.endsWith('floor.webp')){check(size,w,h,[sx,sy,sw,sh]);floors.push([start,start+w]);return}
    const b=m.platforms.find(b=>b.x<=start&&b.x+b.w>=start+w&&b.y>=y&&b.y-y<50);
    assert(b,m.storyId+' '+[start,y,w]);
    assert.equal(rows.get(b)??b.x,start,m.storyId+' seam');rows.set(b,start+w);
   }};
  m.leafField.draw(g,view,1280,2);
  assert.equal(bgs,1);assert.equal(stack.length,0);
  assert(floors[0][0]<=Math.round(view)&&floors.at(-1)[1]>=Math.round(view)+1280);
  floors.forEach(([x],i)=>{if(i)assert.equal(x,floors[i-1][1])});
  for(const b of m.platforms)if(b.x<Math.round(view)+1280&&b.x+b.w>Math.round(view))assert.equal(rows.get(b),b.x+b.w);
 }
});
test('dropping below a warned ledge exits the attack, floor and jump boundaries stay unchanged',()=>{
 const c=setup();
 c.WORLD=3200;c.time=1;c.immune=0;c.leafSound={play(){}};
 c.p.map=c.MAPS.indexOf(c.fields[0]);c.platforms=[];
 for(const k of [0,1,2,3,4,5,6]){
  const height=k===2?28:74;
  const strike=(x,y,immune=0)=>{
   c.p.x=x;c.p.y=y;c.immune=immune;
   const m={alive:true,role:'close',home:930,x:930,hp:100,maxHP:100,base:c.GROUND,
    warn:{k,zones:[[740,50],[1110,35]],y:420,t:.01,delay:.95}};
   return c.LeafFinale.strike(m,.02);
  };
  assert.equal(strike(740,420),true);
  assert.equal(strike(740,421),false);
  assert.equal(strike(740,420+height-1),false);
  assert.equal(strike(740,420-height),false);
  assert.equal(strike(740,421-height),true);
  assert.equal(strike(1110,416),true);
  assert.equal(strike(790,416),false);
  assert.equal(strike(740,420,1),false);
 }
});
