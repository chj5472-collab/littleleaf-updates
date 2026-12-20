'use strict';
// Source coordinates stay in the original atlas grid, including for cached 1x art.
function drawFieldAtlas(g,img,baseWidth,sx,sy,sw,sh,x,y,w,h){
 const scale=(img.naturalWidth||img.width)===2*baseWidth?2:1;
 const smooth=scale===2&&!g.imageSmoothingEnabled&&(w<sw*scale||h<sh*scale);
 if(smooth)g.imageSmoothingEnabled=true;
 try{g.drawImage(img,sx*scale,sy*scale,sw*scale,sh*scale,x,y,w,h)}
 finally{if(smooth)g.imageSmoothingEnabled=false}
}
// Logical pixels. Preserve the original ground and left-hand landmarks. A
// negative Y is above the starting camera, including on first-chapter saves.
const HighlandRoutes=(()=>{
 const sunleaf=Object.freeze([3075,720]);
 const sizes=Object.freeze({
  home:[1280,720],homeYard:[2172,720],village:sunleaf,
  farm:[1810,720],hill:[1760,720],flowers:[2250,1080],
  fire:sunleaf,ruins:sunleaf,wind:[4500,2160],
  training:[3000,1440],mushroom:[6000,2880],camp:[1800,720],
  trial:[1650,720],crystal:[4500,2160],cave:[2000,1080]
 });
 // Only open hunting fields receive combat decks. Match the original
 // world coordinates, not array indices, so quest footholds stay unchanged.
 const combatDecks=Object.freeze({
  wind:[[626,60,515,520],[1285,-150,1164,520],[954,-675,689,820],[973,-885,698,820],[2566,366,2392,620],[3186,158,3022,620],[2254,-362,1976,820],[2234,-570,1966,820],[4200,471,3855,620],[3540,265,3377,620],[3888,-250,3761,520]],
  training:[[993,-256,818,620],[2156,366,1887,820],[2175,158,2047,520],[2155,-50,1987,620],[2174,-258,1896,820]],
  mushroom:[[678,60,406,820],[987,-460,870,520],[656,-980,495,620],[364,-1500,89,820],[2023,-147,1911,520],[1731,-667,1555,620],[2040,-1187,1769,820],[2349,-1707,2234,520],[4025,54,3857,620],[3694,-466,3431,820],[3402,-986,3275,520],[3382,-1194,3215,620],[4351,-1506,4020,620],[3691,-1714,3430,820],[5060,262,4789,820],[5040,54,4929,520],[5369,-258,5254,520],[4748,-466,4573,620],[5387,-882,5213,620],[5386,-1298,5212,620],[4726,-1506,4702,500],[2300,158,2024,820],[2510,460,2390,520]],
  crystal:[[663,-151,390,820],[992,-466,864,520],[661,-991,539,520],[2526,262,2347,620],[2176,-50,2062,520],[2195,-258,2022,620],[2524,-570,2246,820],[2174,-882,2011,620],[3252,158,3215,520],[3561,-362,3300,820],[3890,-674,3724,620],[3579,-986,3309,820]],
 });
 // Existing post-advancement fields have their own art and ground coordinates.
 // Extend selected footholds without moving their old support area or closing
 // a neighbouring platform's horizontal passage.
 function widenLegacy(maps,defaultWidth){
  for(const map of maps){
   if(map.room&&typeof MentorRooms!=='undefined'&&MentorRooms.get(map.job)){
    map.width=MentorRooms.width;
    continue;
   }
   if(!map.mob||map.room||map.storyId||!map.platforms?.length)continue;
   const width=map.width??defaultWidth,spans=map.platforms;
   for(let i=0;i<spans.length;i+=3){
    const b=spans[i],goal=i%2?620:800;
    const center=b.x+b.w/2;
    let left=Math.max(30,center-goal/2),right=Math.min(width-30,center+goal/2);
    for(const a of spans){
     if(a===b||Math.abs(a.y-b.y)>=65)continue;
     if(a.x+a.w<=b.x)left=Math.max(left,a.x+a.w+36);
     if(a.x>=b.x+b.w)right=Math.min(right,a.x-36);
    }
    if(left<=b.x&&right>=b.x+b.w&&right-left>=500&&right-left>b.w)
     Object.assign(b,{x:Math.round(left),w:Math.round(right)-Math.round(left)});
   }
  }
 }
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
   case 'cave':
    path(1337,574,'10101',96);add(1034,188,264);add(746,94,254);break;
  }
  for(const [oldX,y,x,w] of combatDecks[id]??[]){
   const b=spans.find(b=>b.x===oldX&&b.y===y);
   // New decks are extensions only. Never remove an old landing pixel.
   if(b&&x<=oldX&&x+w>=oldX+b.w)Object.assign(b,{x,w});
  }
  // Keep the legacy terrain arrays private to their original renderers.
  return {width,height,original,spans};
 }
 // Distributed hunting posts. A clearing retains a local population as
 // the player climbs, even at the very top of the large mushroom canopy.
 function patrol(map){
  if(!['training','wind','mushroom','crystal'].includes(map.storyId))return;
  const spots=map.platforms.flatMap(b=>{
   const fractions=b.w>=760?[.2,.5,.8]:b.w>=500?[.25,.75]:[.5];
   return fractions.map(f=>[Math.round(b.x+b.w*f),b.y,b.w]);
  });
  for(let x=665;x<=map.width-175;x+=325)spots.push([x,574,360]);
  // Width supplies a ground population. Each extra screen of height adds
  // another row per 1000px. Keep enough empty homes for safe replacements.
  const capacity=Math.min(42,Math.floor(spots.length*.75),Math.round(map.width/1000*(2.5+map.height/720)+Math.max(0,map.height/720-3)));
  const summit=Math.min(...spots.map(s=>s[1]));
  function choose(player,living){
   let best,rank=-Infinity,near=0,high=0;
   for(const m of living)if(m.alive){
    if(Math.abs(m.x-player.x)<615&&Math.abs(m.base-player.y)<303)near++;
    if(m.base<=summit+115)high++;
   }
   const local=near<4;
   // Prefer an empty stretch of terrain over adding another visible neighbour.
   const empty=map.platforms.filter(b=>!living.some(m=>m.alive&&
    Math.abs(m.x-b.x-b.w/2)<560&&Math.abs(m.base-b.y)<255));
   for(const [x,y,w] of spots){
    const dx=Math.abs(player.x-x),dy=Math.abs(player.y-y);
    if(dx<165&&dy<95)continue;
    let gap=Infinity;
    for(const m of living)if(m.alive){
     const v=Math.abs(y-m.base),h=Math.min(Math.abs(m.x-x),Math.abs(m.home-x));
     if(v<80&&h<150){gap=-1;break}
     gap=Math.min(gap,Math.hypot(h,v*1.55));
    }
    if(gap<0)continue;
    const nearby=dx<615&&dy<303;
    const covers=empty.some(b=>Math.abs(x-b.x-b.w/2)<560&&Math.abs(y-b.y)<255);
    const score=(covers?1800:0)+(local&&nearby?3000:0)+(high<2&&y<=summit+115?2400:0)
     +Math.min(gap,local&&nearby?430:1500)+(w>=500?130:0)
     -(local&&nearby?Math.abs(Math.hypot(dx,dy)-370)*.6:0);
    if(score>rank){best=[x,y];rank=score}
   }
   return best;
  }
  choose.capacity=capacity;
  return choose;
 }
 return Object.freeze({sizes,build,patrol,widenLegacy});
})();
