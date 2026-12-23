'use strict';
// The east road runs left from the city gate toward the caravan.
const EastRoad=(()=>{
 const fields=[
  ['caldeonEastGate','칼데온 성벽 입구 (동쪽)','gate',25],
  ['eastCaravan','교역마차 야영지','camp',21],
  ['cloverMeadow','네잎풀 초원','clover'],
  ['dandelionWay','민들레 바람길','dandelion']
 ];
 const cache=new Map();
 function image(key){
  if(!cache.has(key)){
   const img=new Image();img.decoding='async';img.src='assets/story/'+key+'.webp';cache.set(key,img);
  }
  return cache.get(key);
 }
 // Each band is a walkable chain of broad shelves, with ascent at alternating ends.
 function terrain(map,wind){
  const widths=wind?[520,790,590,740,490,760]:[760,560,680,520,810,570];
  const offsets=wind?[[2,1,0,1,2,1],[0,1,2,1,0,1],[2,1,0,1,2,1],[0,0,1,1,0,0]]:
   [[0,1,2,1,1,0],[1,2,1,0,1,2],[0,1,2,2,1,0],[0,0,1,0,0,1]];
  const climbs=[],bands=[];
  for(const [r,row] of offsets.entries()){
   const sizes=r%2?[...widths].reverse():widths;
   const gap=Math.floor((map.width-220-sizes.reduce((a,b)=>a+b,0))/5);
   let x=110;
   const band=row.map((rise,i)=>{
    const b={x,w:sizes[i],y:[474,-26,-526,-926][r]-rise*100};
    x+=b.w+gap;
    // Clear the portal, its label and the arrival point at both ends of the road.
    if(!r&&i===0){b.x+=240;b.w-=240}
    if(!r&&i===5)b.w-=240;
    map.platforms.push(b);return b;
   });
   bands.push(band);
   const columns=wind?[[0,4],[1,4,5],[0,2,4],[1,3,5]]:[[2,4],[0,3,5],[1,2,4],[0,3,5]];
   for(const i of columns[r]){
    const up=band[i],low=bands[r-1]?.[i]||{x:0,w:map.width,y:574};
    const x=Math.round((Math.max(up.x,low.x)+Math.min(up.x+up.w,low.x+low.w))/2);
    climbs.push({id:map.storyId+'-'+r+'-'+i,type:'rope',x,top:up.y,bottom:low.y});
   }
  }
  TerrainTraversal.install(map,{climbs,movers:[]});
 }
 function field(map,key,crop){
  const hunt=crop==null;
  let art;
  function images(){
   return art??=[image('east/'+key),...(hunt?[image('ascent/decks'),image('east/turf')]:[image('caldeon/kyle'),image('caldeon/kyle-walk'),LeafHarbor.actors()])];
  }
  function draw(g,view,span,time,state,lift=0){
   const [bg,rock,grass]=images();
   if(!art.every(i=>i.naturalWidth))return false;
   g.save();g.imageSmoothingEnabled=false;
   if(!hunt){
    g.drawImage(bg,view,crop,span,720,0,0,span,720);
    LeafHarbor.eastDraw(g,map,view,span,time,rock,grass);
   }else{
    const u=Math.max(0,Math.min(1,view/(map.width-span)));
    const v=Math.max(0,Math.min(1,lift/-map.cameraTop));
    g.drawImage(bg,Math.round((bg.naturalWidth-span)*u),Math.round((bg.naturalHeight-720)*(1-v)),span,720,0,0,span,720);
    g.translate(-view,lift);
    if(lift<146){
     const size=grass.naturalWidth;
     for(let n=Math.floor(view/size);n*size<view+span;n++){
      g.save();g.translate((n+n%2)*size,574);if(n%2)g.scale(-1,1);g.drawImage(grass,0,0);g.restore();
     }
    }
    for(const {x,y,w} of map.platforms){
     if(x+w<view||x>view+span||y+lift>720||y+lift< -80)continue;
     const h=Math.round(135*w/1488);
     g.imageSmoothingEnabled=true;
     g.drawImage(rock,23,96,1488,135,x,y,w,h);
    }
   }
   g.restore();return true;
  }
  return {images,enter(){if(!hunt)LeafHarbor.eastCast(map);return images()},draw,shadow:(...args)=>WindForest.shadow(...args),slime:()=>false,burst(){},sign(){}};
 }
 function install(maps,ids){
  if(ids.caldeonEastGate!=null)return;
  for(const [storyId,name,key,crop] of fields){
   const hunt=crop==null;
   const map={storyId,name,caldeon:true,music:hunt?'sunleafMorning':'caldeon',width:hunt?4500:1962,
    height:hunt?2160:720,cameraTop:hunt?-1440:0,groundY:574,platforms:[],localLinks:[],npcs:[],
    labSpawn:hunt?4180:key==='gate'?1640:1710,range:'칼데온 동쪽',min:10,skin:0,hp:1,xp:0,touch:0,goal:0};
   map.leafField=field(map,key,crop);
   if(hunt){
    const wind=key==='dandelion';
    Object.assign(map,{ascent:wind?5:4,rabbit:wind?'puffRabbit':'cloverRabbit',
     mob:wind?'솜털토끼':'클로버토끼',min:wind?12:11,range:wind?'Lv.12':'Lv.11'});
    terrain(map,wind);
   }
   ids[storyId]=maps.push(map)-1;
  }
  const clover=maps[ids.cloverMeadow],wind=maps[ids.dandelionWay];
  clover.localLinks.push({to:wind.storyId,x:150,arrival:wind.width-320,dir:-1});
  wind.localLinks.push({to:clover.storyId,x:wind.width-150,arrival:320,dir:1});
  const city=maps[ids.caldeonCity],gate=maps[ids.caldeonEastGate],camp=maps[ids.eastCaravan];
  const connect=(a,b,x,arrival,dir)=>{
   const from=a.storyId,to=b.storyId;
   Windhaven.data.links.push({id:from+'_to_'+to,from,to,x,y:574,rangeX:62,rangeY:20,
    arrival:{x:arrival,y:574,dir},kind:'caldeon',ascent:true,label:b.name});
   a.fieldLinks=Windhaven.linksFrom(from);
  };
  delete gate.localLinks;delete camp.localLinks;
  connect(city,gate,155,1490,-1);connect(gate,city,1640,320,1);
  connect(gate,camp,125,1650,-1);connect(camp,gate,1840,325,1);
  connect(camp,clover,125,4180,-1);
  clover.localLinks.push({to:camp.storyId,x:4350,arrival:320,dir:1});
  for(const m of [clover,wind])m.returnLinks=m.localLinks.map(e=>e.to);
 }
 return Object.freeze({install});
})();
