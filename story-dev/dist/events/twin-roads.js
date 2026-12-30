'use strict';
// A fork off the investigation field. Both exits retrace the same path.
// The native localLinks also supply minimap pins and the host's portal label.
window.LeafTwinRoads=(()=>{
 const title='두 사람의 발자국',id=c=>'twins_'+c;
 const gates=[1110,1080,1090,1110,2130,1090];
 const starts=[330,2070,3870],width=5400;
 // Shelves are [left,right], footsteps [x,tier], climbs [x,base,tier].
 // Every upper deck has room for an ordinary vertical jump from below.
 const shapes=[
  {
   shelves:[[[412,945],[985,1555]],[[605,1335]],[[865,1360]]],
   prints:[[570,1],[782,2],[1135,1],[1250,3],[885,1],[986,3]],
   climbs:[[680,0,2],[1060,1,3]]
  },{
   shelves:[[[406,1550]],[[431,864],[1020,1595]]],
   prints:[[604,2],[895,1],[1150,2],[1420,1],[754,2],[1250,1]],
   climbs:[[510,0,2],[1335,0,2]]
  },{
   shelves:[[[449,1160],[1270,1555]],[[515,980],[1040,1460]],[[650,1028]]],
   prints:[[610,1],[824,3],[1165,2],[1420,1],[735,2],[1006,1]],
   climbs:[[905,1,3],[1335,0,2]]
  },{
   shelves:[[[393,820],[936,1552]],[[510,1115],[1232,1528]],[[772,1078]]],
   prints:[[564,1],[846,3],[1132,1],[1402,2],[707,2],[1014,3]],
   climbs:[[610,0,2],[961,0,3]]
  },{
   shelves:[[[442,1278],[1345,1576]],[[698,1496]],[[935,1430]]],
   prints:[[578,1],[820,2],[1038,3],[1420,1],[944,1],[1214,2]],
   climbs:[[764,0,2],[1126,1,3]]
  },{
   shelves:[[[398,872],[981,1572]],[[492,1208]],[[515,832]]],
   prints:[[566,3],[858,2],[1092,2],[1420,1],[653,1],[1210,1]],
   climbs:[[755,0,3],[1020,0,2]]
  }
 ];
 function layout(c){
  if(!Number.isInteger(c)||c<0||c>=gates.length)throw RangeError('Unknown expedition '+c);
  const platforms=[],climbs=[];
  const rooms=starts.map((start,i)=>{
   const plan=shapes[(c+[1,5,2][i])%6],mirror=(c+i)%2;
   const x=v=>1800*i+(mirror?2000-v:v);
   const y=n=>GROUND-n*(106+(c*3+i)%5);
   plan.shelves.forEach((row,h)=>{
    for(const [a,b] of row)platforms.push({x:x(mirror?b:a),w:b-a,y:y(h+1)});
   });
   plan.climbs.forEach(([u,b,t],j)=>{
    const type=(j+c+i)%2?'rope':'ladder';
    climbs.push({id:id(c)+'-'+type+'-'+i,type,x:x(u),bottom:y(b),top:y(t)});
   });
   const spot=k=>{const [u,t]=plan.prints[k];return {x:x(u),y:y(t)}};
   // Both colours are interleaved. Leave their visiting order to the player.
   const blue=(i===2?[0,2,5]:[0,2]).map(spot),gold=(i===2?[1,3,4]:[1,3]).map(spot);
   return {start,blue,gold};
  });
  return {width,platforms,traversal:{climbs,movers:[]},rooms};
 }
 function install(maps,ids,renderer){
  gates.forEach((x,c)=>{
   if(ids[id(c)]!=null)return;
   const host=maps[ids['finale_'+c+'_2']];
   if(!host?.finale)return;
   const {platforms,traversal,rooms}=layout(c);
   const gate={x,y:GROUND,to:id(c),dir:1,arrival:rooms[0].start};
   const m={storyId:id(c),name:title,min:host.min,range:'Lv.'+host.min+' · 탐험',width,
    groundY:GROUND,skin:host.skin,music:host.music,npcs:[],platforms,traversal,
    localLinks:[{x:150,y:GROUND,to:host.storyId,dir:-1,arrival:x},
                {x:width-150,y:GROUND,to:host.storyId,dir:1,arrival:x}],
    finale:{stage:7,chapter:c,twins:true,host:host.storyId,region:host.finale.region,field:{...host.finale.field}}};
   m.leafField=renderer(m);
   host.finale.twinsGate=gate;
   host.localLinks.push(gate); // append, preserving the left/right main-route links
   ids[m.storyId]=maps.push(m)-1;
  });
 }
 // Share the exact open interval and ground tolerance with portal input.
 const near=g=>!!g&&Math.abs(p.x-g.x)<140;
 const onGround=()=>Math.abs(p.y-GROUND)<=20;
 function entryCue(c){
  const m=MAPS[p.map],g=m?.finale?.twinsGate;
  if(m?.storyId!=='finale_'+c+'_2'||!g||g.to!==id(c)||!Number.isFinite(g.x)||!MAPS[Story.ids[g.to]])return '';
  if(!near(g))return p.x<g.x?'오른쪽 →':'← 왼쪽';
  if(!onGround())return '지상으로';
  return Story.control?.('dropThrough')||'↓';
 }
 function portal(){
  const m=MAPS[p.map],f=m?.finale;
  if(!f||!started||!p.secondJob||!p.story?.journal?.finale||!(p.hp>0)||menuOpen||
   Story.paused||window.leafLoading||window.StoryEvents?.active?.()||window.StoryDialogue?.active?.()||
   !onGround())return false;
  const gate=f.twins?m.localLinks.find(near):f.twinsGate;
  if(!near(gate))return false;
  const dest=Story.ids[gate.to];
  if(!MAPS[dest])return false;
  loadMap(dest);
  if(p.map!==dest)return true;
  Object.assign(p,{x:gate.arrival,y:GROUND,vx:0,vy:0,dir:gate.dir});
  // A returning player can touch a patrolling enemy during the camera fade.
  if(f.twins&&typeof immune==='number')immune=Math.max(immune,2);
  cam=cameraForPlayer();save();hud();return true;
 }
 function draw(){
  const m=MAPS[p.map];
  // On the host, finale.draw already draws every local link exactly once.
  if(!m?.finale?.twins)return false;
  for(const e of m.localLinks)drawTravelPortal(e.x,MAPS[Story.ids[e.to]].name,'귀환',140);
  return true;
 }
 return Object.freeze({install,portal,draw,layout,entryCue});
})();
