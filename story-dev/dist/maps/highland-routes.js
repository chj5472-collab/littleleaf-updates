'use strict';
// Logical pixels. Preserve the original ground and left-hand landmarks. A
// negative Y is above the starting camera, including on first-chapter saves.
const HighlandRoutes=(()=>{
 const sizes=Object.freeze({
  home:[1280,720],homeYard:[3500,1080],village:[3500,1080],
  farm:[3000,1440],hill:[3000,1440],flowers:[4500,2160],
  fire:[3500,1080],ruins:[3500,1080],wind:[4500,2160],
  training:[3000,1440],mushroom:[6000,2880],camp:[3500,1080],
  trial:[2000,1080],crystal:[4500,2160],cave:[2000,1080]
 });
 function build(map){
  const id=map.storyId,[width,height]=sizes[id],original=map.platforms.length;
  const spans=map.platforms.slice();
  const add=(x,y,w)=>spans.push({x,y,w});
  // Each digit is a foothold in a 320px lane. Adjacent lanes leave room
  // for a standing character and can be crossed with an ordinary running jump.
  function path(start,base,lanes,step=102){
   for(let i=0;i<lanes.length;i++){
    const variation=(i*29+start)%39;
    add(start+320*Number(lanes[i])+variation,base-(i+1)*step,298-variation);
   }
  }
  // Leave the original camera tracks, shop prompts and dialogue staging clear.
  switch(id){
   case 'village':case 'fire':case 'ruins':
    path(2110,574,'01232',96);
    add(2450,184,246);add(1860,165,243);add(2180,94,291);add(1527,94,277);break;
   case 'homeYard':
    path(2130,574,'32101',96);break;
   case 'camp':
    path(1415,574,'01232',96);path(2520,574,'21210',96);add(1440,268,256);break;
   case 'farm':
    path(1325,574,'01234321',102);add(2290,471,272);add(2596,368,280);
    add(1060,375,247);add(771,276,259);add(455,175,278);break;
   case 'hill':
    path(1260,363,'012343',101);add(1954,467,277);add(2270,365,251);
    path(310,457,'0101010');break;
   case 'flowers':
    path(660,-546,'10121',88);
    path(1940,574,'012321012343210',104);
    path(3222,574,'210123210121012',104);
    add(1750,175,197);add(1680,-239,219);break;
   case 'training':
    path(644,164,'0101',105);path(1820,574,'21012101',104);
    add(1560,-125,230);break;
   case 'wind':
    path(625,165,'01232101012',105);path(2220,574,'012343210101234',104);
    path(3535,574,'210121012',103);break;
   case 'mushroom':
    path(335,164,'101232101012321012',104);
    path(1700,165,'101232101232101232',104);
    path(3370,574,'0123210121232101012321',104);
    path(4720,574,'3210123210123210121012',104);
    add(2300,158,268);add(2320,357,266);add(2510,460,280);add(2820,360,267);add(3110,260,270);break;
   case 'crystal':
    path(318,164,'10123210101',105);
    path(1850,574,'012321012321012',104);path(3240,574,'321012321012321',104);
    add(1545,-156,281);break;
   // Keep the centre clear for the temporary trial avatars and boss telegraphs.
   case 'trial':case 'cave':
    path(1337,574,'10101',96);add(1034,188,264);add(746,94,254);break;
  }
  // Keep the legacy terrain arrays private to their original renderers.
  return {width,height,original,spans};
 }
 // Distributed hunting posts. A clearing retains a local population as
 // the player climbs, even at the very top of the large mushroom canopy.
 function patrol(map){
  if(!['training','wind','mushroom','crystal'].includes(map.storyId))return;
  const spots=map.platforms.map(b=>[Math.round(b.x+b.w/2),b.y]);
  for(let x=640;x<=map.width-175;x+=355)spots.push([x,574]);
  let turn=0;
  return (player,living)=>{
   const n=living.length;
   if(!n)turn=0;
   const station=turn%8;
   const local=station<3||station%2===0;
   const sector=station===3?[.29,.78]:station===5?[.84,.16]:[.74,.86];
   const west=map.width*sector[0],level=574-(map.height-574)*sector[1];
   let best,rank=-Infinity;
   for(const spot of spots){
    const [x,y]=spot,dx=Math.abs(player.x-x),dy=Math.abs(player.y-y);
    let gap=Infinity;
    for(const m of living)if(m.alive){
     const v=Math.abs(y-m.base),h=Math.min(Math.abs(m.x-x),Math.abs(m.home-x));
     if(v<80&&h<148){gap=-1;break}
     gap=Math.min(gap,Math.hypot(h,1.5*v));
    }
    if(gap<0)continue;
    const distance=Math.hypot(dx,1.35*dy);
    const score=Math.min(gap,local?470:610)-(distance<185?2000:0)-
     (local?Math.abs(distance-440)*.47:Math.hypot(x-west,y-level)*.68)+Math.cos(x*.11+turn*2.4)*31;
    if(score>rank){best=spot;rank=score}
   }
   turn++;
   return best;
  };
 }
 return Object.freeze({sizes,build,patrol});
})();
