'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=new vm.Script(fs.readFileSync(__dirname+'/dist/maps/roads30.js','utf8'));
function arena(id,x=900){
 const p={map:1,x,y:574,hp:1},m={x:800,alive:true,roadBoss:true,hp:100,maxHP:100,pulse:2.5};
 const journey={i:6,style:id>>2,part:id%4,key:'arena'};
 const labels=[],noop=()=>{};
 const ctx=new Proxy({measureText:()=>({width:60}),fillText(v){labels.push(v)},
  fillRect(...args){assert(args.every(Number.isFinite))}},{get:(o,k)=>o[k]??noop});
 const c={started:true,performance,ctx,p,GROUND:574,cam:0,W:1280,immune:0,mobs:[m],Story:{control:()=>''},
  MAPS:[{name:'home'},{storyId:'boss',width:1980,journey}],LeafJobChapters:{active:()=>null}};
 c.window=c;source.runInNewContext(c);
 const step=dt=>c.LeafRoads.strike(m,dt);
 step(1.6);step(.91);
 return {c,p,m,step,labels};
}
test('16 bosses, 48 distinct skills, phase transitions, fair warnings and clean restarts',()=>{
 const titles=new Set(),scores=new Set(),cycles=new Set();
 for(let id=0;id<16;id++){
  const {c,m,step,labels}=arena(id);
  for(let n=0;n<3;n++){
   const cast=m.duel;
   assert.equal(cast.slot,n);titles.add(cast.title);
   scores.add(JSON.stringify(cast.events));
   for(const e of cast.events)assert(e.at>=.9&&e.lead>=.9&&e.at-e.lock>=.75);
   while(m.duel===cast){step(.033);c.LeafRoads.sign()}
   assert(labels.some(l=>l.includes(cast.title)));assert.equal(m.last,null);
  }
  const before=m.duel;m.hp=50;
  c.Story.paused=true;step(1);assert.equal(before.t,0);c.Story.paused=false;
  step(.2);assert.equal(m.duel,before);step(before.end);assert(m.duel.late);
  assert.equal(m.duel.slot,2);
  const slots=new Set();let cycle="";
  for(let i=0;i<8;i++){cycle+=m.duel.slot;slots.add(m.duel.slot);step(m.duel.end)}
  cycles.add(cycle);assert.equal(m.duel.slot,2);
  assert.equal(slots.size,3);
  m.alive=false;const t=m.duel.t;assert(!step(.33));assert.equal(m.duel.t,t);
  assert(!arena(id).m.duel.late);
 }
 assert.equal(cycles.size,16);assert.equal(titles.size,48);assert.equal(scores.size,48);
});
test('ground, high, full-height, tracking, immunity, gap and swept wave collisions',()=>{
 const skill=(id,n)=>{const a=arena(id);while(n--)a.step(a.m.duel.end);return a};
 for(const [id,n,alt,dx,hit] of [[7,0,56,0,true],[7,0,55,0,false],[4,0,300,0,true],[4,0,0,106,false],
   [1,0,0,0,false],[1,0,0,250,true],[12,0,55,0,true],[12,0,56,0,false],[3,0,0,0,true]]){
  const {p,step,m}=skill(id,n);p.y-=alt;p.x+=dx;
  assert.equal(step(id===3?2.5:m.duel.events[0].at+.01),hit);
 }
 const {m,p,step}=skill(0,1);p.x=750;step(.5);p.x=630;step(.2);
 assert.equal(m.duel.events[0].center,750);assert(!step(.51));
 const a=arena(4);a.c.immune=1;assert(!a.step(1.2));a.c.immune=0;assert(!a.step(.01));
});
// Replay a possible dodge for every score, including both arena walls.
// Coordinates are relative to the starting position, positive towards the interior.
// Each walk command is [start time, destination]. Jumps use base game gravity.
const paths=[
 [[[.92,2.32]], [[],[[.5,460]]], [[1.96],[[.1,158]]]],
 [[[],[[0,0]]],[[1.03,2.18]],[[],[[0,130],[1.45,-55]]]],
 [[[],[[0,785]]],[[1.75]],[[],[[0,150],[1.3,0],[2.55,150]]]],
 [[[1.24]],[[],[[0,-48],[1.14,32],[1.99,174]]],[[1.19],[[1.98,205]]]],
 [[[],[[0,180]]],[[1.25]],[[.61]]],
 [[[],[[0,294]]],[[],[[0,173],[1.3,0]]],[[],[[0,164],[1.62,360]]]],
 [[[1.2]],[[],[[0,150],[1.15,250],[2.02,350],[2.87,450]]],[[1.92],[[0,164]]]],
 [[[1.35]],[[.72,2.07]],[[1.84],[[0,142]]]],
 [[[.65]], [[],[[.58,160],[1.32,0]]],[[],[[0,0],[1.1,256]]]],
 [[[],[[.75,228]]],[[1.57],[[0,0]]],[[],[[0,174],[1.6,0]]]],
 [[[],[[0,85]]],[[],[[.6,780]]],[[1.22,3.98],[[2.12,158]]]],
 [[[],[[0,164],[1.22,0]]],[[],[[.76,630]]],[[1.09,2.53]]],
 [[[.6,1.76]],[[1.08],[[2,182]]],[[1.46],[[2.36,174]]]],
 [[[1.18,2.46]],[[.63,2.27]],[[2.94],[[0,-65],[1.26,76]]]],
 [[[],[[0,920]]],[[.81,1.98]],[[],[[0,235],[1.53,0]]]],
 [[[],[[0,-65],[1.4,130],[2.76,-65]]],[[.6,2.46]],[[1.22,3.75],[[2.24,172]]]]
];
test('basic-movement dodge replays at both walls and mid-arena',()=>{
 const failures=[];
 for(const start of [35,900,1945])for(const hz of [30,60])for(let id=0;id<16;id++)for(let i=0;i<3;i++){
  const {p,m,step}=arena(id,start);
  for(let k=0;k<i;k++)step(m.duel.end);
  const cast=m.duel,[jumps,walk=[]]=paths[id][i],dir=start<990?1:-1;
  let vy=0,next=0;
  while(m.duel===cast){
   const t=cast.t;
   if(t>=jumps[next]&&p.y===574){vy=-650;next++}
   vy+=1550/hz;p.y=Math.min(574,p.y+vy/hz);if(p.y===574)vy=0;
   const target=walk.findLast(([at])=>t>=at);
   if(target){
    const offset=cast.events.some(e=>e.kind==='gap')&&start!==900?150:0;
    p.x+=Math.max(-260/hz,Math.min(260/hz,start+dir*(target[1]+offset)-p.x));
   }
   assert(p.x>=35&&p.x<=1945);
   if(step(1/hz)){failures.push([start,hz,cast.title,t.toFixed(2),Math.round(p.x)]);break}
  }
 }
 assert.equal(failures.length,0,JSON.stringify(failures));
});

test('combat UI mirrors road boss cast footprints, including the clear center of split strikes',()=>{
 for(let i=0;i<16;i++){
  const {c,m}=arena(i);m.y=574;
  const rows=[];const get=()=>{rows.length=0;c.LeafRoads.combatCues((...v)=>rows.push(v))};
  m.duel={t:1.25,events:[{at:1,lead:.9,duration:1,travel:200,center:700,r:120,kind:'gap'}]};
  get();assert.deepEqual(rows,[[315,574,315,56],[1425,574,555,56],[800,574,98,182]]);
  m.duel.events[0].kind='sky';get();assert.deepEqual(rows[0],[750,518,120,56]);
  m.duel.t=4;get();assert.equal(rows.length,1);m.alive=false;get();assert.equal(rows.length,0);
 }
});
