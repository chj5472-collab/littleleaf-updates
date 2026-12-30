'use strict';
// The numeric save slots of earlier fields are fixed. Append fields after EastRoad.
window.LeafHarvestMaps=(()=>{
 const route=['barleyFields','boriyeoul','barleyWaves','sparrowField','windmillHill','goatRidge','brookwoodTrail','boarGlen','ashgate','ag_road','ag_roost','ag_wall','ag_lock','ag_under','ag_kennel','ag_span','ag_keep'];
 const hub=route.indexOf('ashgate');
 const fields={
  barleyWaves:['황금물결 보리밭',0,'waves-path',4500,'barleyMouse'],
  sparrowField:['참새 둥지 들판',0,'waves-path',4640,'plumpSparrow'],
  windmillHill:['풍차 언덕',1,'hill-path',4720,'strawRaccoon'],
  goatRidge:['돌뿔 능선',1,'hill-path',4820,'stoneGoat'],
  brookwoodTrail:['여울목 숲길',2,'brook-path',4380,'chestnutHedgehog'],
  boarGlen:['늙은 참나무 골짜기',2,'brook-path',4680,'maneBoar'],
  ag_road:['수레바퀴 고개',3,null,4560,'ram'],
  ag_roost:['까마귀 망루',3,'ag_wall',4760,'beak'],
  ag_wall:['비탈 성벽',3,null,4820,'rust'],
  ag_lock:['옛 권양소',4,null,4480,'coil'],
  ag_kennel:['잿불 마구간',4,'ag_lock',4560,'hound'],
  ag_span:['마지막 구름다리',5,null,4640,'pike']
 };
 const hunts=Object.keys(fields);
 const gateFields=hunts.filter(id=>id.startsWith('ag_'));
 // World coordinates, not screen pixels. Story owns progress and cinematic actors.
 const anchors={
  boriyeoul:[ [380,620,805,1000,1140,1590,1840,2490,2700,2870], [2330,2780] ],
  barleyWaves:[[395,4090],[1970,2490]],windmillHill:[[410,4320],[2000,2650]],
  brookwoodTrail:[[408,3980],[1740,2390]],ashgate:[[450,990,1350,1660],[1060,1720]],
  ag_road:[[415,1240],[476,1290]],ag_wall:[[460,4330],[1940,2630]],
  ag_lock:[[395,1450],[660,1330]],ag_under:[[414,810,1020,1284],[660,1320]],
  ag_span:[[412,4200],[1940,2700]],ag_keep:[[365,1350],[420,1220]]
 };
 const points={
  boriyeoul:[['bori_treasure_1',225,'보물'],['bori_treasure_2',1180,'보물'],['bori_treasure_3',1870,'보물']],
  ag_road:[['ag_wreck',600,'부서진 마차'],['ag_cargo',910,'흩어진 짐더미'],['ag_tracks',1190,'수레바퀴 자국']],
  ag_wall:[['ag_post',2670,'무너진 경비 초소']],
  ag_lock:[['ag_winch',580,'멈춘 권양기']],
  ag_under:[['ag_rescue_1',410,'무너진 집'],['ag_rescue_2',905,'잔해'],['ag_rescue_3',1450,'구호 천막']],
  ag_span:[['ag_chain',550,'끊어진 사슬']]
 };
 const floor={ashgate:720,ag_road:750,ag_wall:740,ag_lock:716,ag_under:717,ag_span:738,ag_keep:707};
 const cache=new Map(),night=new WeakMap(),requests=new WeakMap();
 function image(id){
  if(!cache.has(id)){
   // Retain only a small working set when crossing the entire road.
   if(cache.size>=10)cache.delete(cache.keys().next().value);
   const im=new Image();im.src='assets/story/harvest/'+id+'.webp';cache.set(id,im);
  }
  const im=cache.get(id);
  cache.delete(id);cache.set(id,im);return im;
 }
 // The oak's foot is occupied by Albert's fence and memorial. The counter
 // stands east of Kyle and west of Howard, not on the miner's platform.
 const forgeX=1715;
 function atForge(x=forgeX){
  if(!started||menuOpen||window.leafLoading||!p?.story||p.job!=='warrior'||!(p.level>=15)||!(p.hp>0))return false;
  const map=MAPS[p.map],desk=map?.harvest?.forge;
  if(x!==forgeX||map?.storyId!=='boriyeoul'||desk?.x!==x||!map.npcs?.includes(desk)||
     !(Math.abs(p.y-GROUND)<20&&Math.abs(p.x-x)<=82))return false;
  // Give both quest conversations their complete 100px ranges. Once Kyle
  // leaves, the full western approach opens up. Howard moves at the feast.
  const step=p.story.journal?.harvest?.i;
  if((step===0||step===1||step===7)&&Math.abs(p.x-map.harvest.hosts.kyle)<=100)return false;
  const chief=map.npcs.find(n=>n.npcId==='barley_howard');
  return Math.abs(p.x-(chief?.x??1840))>100;
 }
 function talkForge(){
  if(!atForge()||Story.paused||window.LeafHarvest?.festival?.()||
     (typeof StoryEvents!=='undefined'&&StoryEvents.active?.())||
     (typeof StoryDialogue!=='undefined'&&StoryDialogue.active?.()))return false;
  return !!window.LeafFirstWorkshop?.open(forgeX);
 }
 function smithArt(){
  const page=window.LeafRoads?.smithImage?.();
  return page?[page]:[];
 }
 const evening=()=>typeof p!=='undefined'&&(!!night.get(p)||!!window.LeafHarvest?.festival?.());
 const plates=on=>[image(on?'evening':'farm'),image(on?'festival':'boriyeoul'),image('oak')];
 async function setFestival(on,hero=p){
  const key={};requests.set(hero,key);
  await Promise.all(plates(on).map(im=>im.decode?.()));
  if(requests.get(hero)!==key)return false;
  night.set(hero,!!on);return true;
 }
 function village(map){
  const images=()=>[...(map.harvest?.people||[]).map(n=>LeafGateCast.image(n.npcId)),...smithArt(),...plates(false),image('evening'),image('festival'),Windhaven.springImage()];
  function draw(g,view,w,t){
   const [farm,square,oak]=plates(evening());
   if(!farm.naturalWidth||!square.naturalWidth||!oak.naturalWidth)return false;
   g.save();g.imageSmoothingEnabled=false;g.translate(-Math.round(view),0);
   g.drawImage(farm,0,-169);g.drawImage(square,1480,-169);
   const h=Math.min(902,oak.naturalHeight),width=Math.round(h*oak.naturalWidth/oak.naturalHeight);
   if(evening())g.filter='brightness(52%)';
   g.drawImage(oak,1480-Math.round(width/2),596-h,width,h);
   g.filter='none';
   for(let n=0;n<34;n++){
    const x=(n*337+t*15)%map.width,y=365+n*73%194+Math.sin(n+t)*16;
    g.fillStyle=evening()?'#fff583b4':'#fff5bfa1';g.fillRect(Math.round(x),Math.round(y),3,2);
   }
   actors(g,map,view,w,t);
   g.restore();return true;
  }
  return {...map.leafField,draw,images,drawsSpring:true,enter(){
   if(typeof p!=='undefined'&&MAPS[p.map]===map)entered(map);
   return images();
  }};
 }
 // Each row runs left to right, starting at the bottom. Values are pack sizes.
 // A single entry spans the entire field. Keep the same seed on return and reload.
 const formations={
  barleyWaves:    [36543, [3,1,5,2],[2,4,1,2],[1,3,3,1,2],[5,2,1]],
  sparrowField:   [77286, [1,3,1,2,1],[5,2],[1,2,2,3],[2,1,4],[3,1,1,2,1]],
  windmillHill:   [38832, [2,5,1,2],[12],[1,3,4,1],[5,2]],
  goatRidge:      [84788, [5,2,3,1],[1,1,3,5],[3,5,1],[2,1,2,2,1]],
  brookwoodTrail: [69585, [1,2,4,2],[2,1,1,3],[2,5],[1,3,1,2,1],[4,1,2]],
  boarGlen:       [94778, [11],[5,1,3],[1,2,4,2,1],[3,5]],
  ag_road:        [64487, [3,4,2],[1,2,5,1],[5,3,1,2],[2,1,4,2]],
  ag_roost:       [28310, [2,2,1,3],[1,5,2],[2,3,1,1],[2,1,2,2],[3,5]],
  ag_wall:        [69232, [1,3,1,4],[2,5,1],[12],[4,2,3]],
  ag_lock:        [76856, [2,3,1,4],[3,1,5],[2,1,2,1,2],[5,1,2,3]],
  ag_kennel:      [ 7919, [4,1,3,2],[5,4],[1,2,1,3,2],[3,1,5,1]],
  ag_span:        [29669, [3,2,5],[2,1,1,2,3],[5,3],[11]]
 };
 function terrain(map,id){
  const [seed,...rows]=formations[id],width=map.width,climbs=[],ledges=[];
  let state=seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const sum=a=>a.reduce((s,v)=>s+v,0);
  const groundClear=map.harvest.objects.map(o=>o.x);
  if(id==='ag_road')groundClear.push(1240);
  const errands={barleyWaves:[.24,.72],windmillHill:[.12,.215,.33,.5,.65,.755,.89],brookwoodTrail:[.55]};
  for(const f of errands[id]||[])groundClear.push(Math.round(f*width));
  let below=[{x:0,y:574,w:width}];
  // Keep the ends on solid ground, away from portals, objectives and the next rope.
  function connect(b,level,ropes){
   const count=Math.max(1,Math.round(b.w/870));
   for(let i=0;i<count;i++){
    const target=b.x+b.w*(i+.25+.5*random())/count;
    let best=null,score=Infinity;
    for(const a of below){
     const left=Math.max(b.x,a.x)+65,right=Math.min(b.x+b.w,a.x+a.w)-65;
     for(let x=left;x<=right;x+=8){
      if(!level&&(x<360||x>width-360||groundClear.some(v=>Math.abs(v-x)<105)))continue;
      if(ropes.some(c=>Math.abs(c.x-x)<180)||
         climbs.some(c=>c.top===a.y&&Math.abs(c.x-x)<100))continue;
      const distance=Math.abs(target-x);
      if(distance<score){score=distance;best={type:'rope',x,top:b.y,bottom:a.y}}
     }
    }
    if(best)ropes.push(best);
   }
  }
  for(const [r,packs] of rows.entries()){
   const step=1300/rows.length;
   const weights=packs.map(n=>(n+.28)*(.84+random()*.32)),total=sum(weights);
   const gaps=packs.map(()=>.08+random()**2);
   gaps.push(.08+random()**2);
   const room=width-packs.length*140,span=Math.min(room,sum(packs)*(285+random()*80)+packs.length*55);
   const extra=(room-span)/sum(gaps),row=[],ropes=[];
   let cursor=0;
   for(const [i,n] of packs.entries()){
    const x=packs.length===1?0:Math.round(cursor+(i?140:70)+gaps[i]*extra);
    const w=packs.length===1?width:Math.round(span*weights[i]/total);
    const y=Math.round(574-(r+1)*step+(random()-.5)*step*.66);
    const ceiling=Math.min(...below.filter(a=>a.x<x+w&&a.x+a.w>x).map(a=>a.y-215));
    row.push({x,w,y:Math.min(y,ceiling),population:n});
    cursor=x+w;
   }
   for(const b of row)connect(b,r,ropes);
   for(const rope of ropes){
    rope.id=id+'-rope-'+climbs.length;
    climbs.push(rope);
   }
   ledges.push(...row);below=row;
  }
  map.platforms=ledges;
  TerrainTraversal.install(map,{climbs,movers:[]});
  const monsterId=fields[id][4],{name,level,index:species}=LeafHarvestCombat.spec[monsterId],slots=[];
  function populate({x,y,w,population}){
   const avoid=climbs.filter(r=>r.top===y||r.bottom===y).map(r=>r.x);
   if(y===574)avoid.push(...groundClear);
   const stride=w/population;
   for(let i=0;i<population;i++){
    const left=x+i*stride,right=left+stride,target=left+stride*(.30+.40*random());
    let best=-Infinity,home=0;
    for(let u=Math.ceil(left+68);u<=right-68;u+=4){
     const score=Math.min(125,...avoid.map(a=>Math.abs(u-a)))-Math.abs(u-target)*.30;
     if(score>best){best=score;home=u}
    }
    slots.push({monsterId,name,level,species,x:home,y});
   }
  }
  populate({x:400,y:574,w:width-800,population:6});
  for(const b of ledges)populate(b);
  return slots;
 }
 // Join the atlas at matching beams/roots, keeping the original end caps only once.
 const joins=[[236,706],[236,706],[205,739],[205,737],[194,756],[195,750]];
 function paintLedge(g,sheet,row,b,view,width){
  const [left,right]=joins[row],span=right-left;
  const extra=Math.max(0,2*Math.ceil((b.w-944)/(span*2)));
  const scale=b.w/(944+extra*span),height=Math.round(128*scale);
  const top=b.y-Math.round([16,4,22,22,4,5][row]*scale);
  let x=b.x;
  for(let i=0;i<=extra;i++){
   const from=i?left:0,to=i===extra?944:right;
   const end=i===extra?b.x+b.w:b.x+Math.round((right+i*span)*scale);
   if(x<view+width&&end>view){
    if(i%2){
     g.save();g.translate(end,0);g.scale(-1,1);
     g.drawImage(sheet,from,row*128,to-from,128,0,top,end-x,height);
     g.restore();
    }else g.drawImage(sheet,from,row*128,to-from,128,x,top,end-x,height);
   }
   x=end;
  }
 }
 function renderer(map,base){
  const id=map.storyId,config=fields[id],boss=id==='ag_keep';
  const images=()=>[image(id),...(map.harvest?.people||[]).map(n=>LeafGateCast.image(n.npcId)),...(config?[image('platforms'),...config.slice(4).map(image),...LeafHarvestAttacks.images(config.slice(4)),...(config[2]?[image(config[2])]:[])]:[]),
   ...(map.spring?[Windhaven.springImage(),...smithArt()]:[]),...(boss?[image('arden'),...(window.LeafArdenFX?.images()||[])]:[])];
  function draw(g,view,w,t,state,lift=0){
   const bg=image(id);if(!bg.naturalWidth)return false;
   const fy=floor[id],u=Math.max(0,Math.min(1,view/Math.max(1,map.width-w)));
   const v=Math.max(0,Math.min(1,lift/1440));
   const sx=Math.round((bg.naturalWidth-w)*u),sy=fy?Math.round((fy-574)*(1-v)):Math.round(221*(1-v));
   g.save();g.imageSmoothingEnabled=false;
   if(!config){
    if(id==='ashgate'){
     // The distant keep scrolls slowly. The pavement starts six pixels
     // above foot level and must follow the same camera as the actors.
     const top=map.groundY-6,h=720-top,left=Math.round(view);
     g.drawImage(bg,sx,sy,w,top,0,0,w,top);
     // Match two stone joints in the original strip at native scale.
     const seam=1661,restart=88,first=Math.max(0,Math.min(w,seam-left));
     if(first)g.drawImage(bg,left,fy-6,first,h,0,top,first,h);
     if(first<w)g.drawImage(bg,restart+left+first-seam,fy-6,w-first,h,first,top,w-first,h);
    }else g.drawImage(bg,sx,sy,w,720,0,0,w,720);
    g.translate(-Math.round(view),0);actors(g,map,view,w,t);
   }
   else{
    const path=config[2]?image(config[2]):bg,pl=image('platforms');
    if(!path.naturalWidth||!pl.naturalWidth){g.restore();return false}
    // In cliff areas the road is painted into the base plate. Keep its edge at ground height.
    if(fy){
     const h=Math.min(720,574+Math.round(lift)),top=Math.max(0,fy-h);
     g.drawImage(bg,sx,top,w,h,0,0,w,h);
    }else g.drawImage(bg,sx,sy,w,720,0,0,w,720);
    g.translate(-Math.round(view),Math.round(lift));
    if(lift<146){
     const size=path.naturalWidth,srcY=floor[config[2]]??fy??0;
     for(let k=Math.floor(view/size);k*size<view+w;k++){
      g.save();g.translate((k+k%2)*size,574);if(k%2)g.scale(-1,1);
      g.drawImage(path,0,srcY,size,146,0,0,size,146);g.restore();
     }
    }
    const row=config[1];
    for(const b of map.platforms){
     if(b.x+b.w<view||b.x>view+w||b.y+lift>840||b.y+lift<-140)continue;
     paintLedge(g,pl,row,b,view,w);
    }
   }
   g.restore();return true;
  }
  // Clear the short-road jump cap inherited from base. StoryCamera follows map.cameraTop.
  return {...base,images,enter:images,draw,drawsSpring:!!map.spring,jumpRoom:0};
 }
 // Draw only the slots installed here. Dialogue markers, injured Ren and scene actors
 // remain under the quest director. The sheets belong to GateCast, never to the plate.
 function place(map,slots){
  map.harvest.people=[];
  if(!window.LeafGateCast)return;
  for(const [npcId,npcName,home] of slots){
   if(map.npcs.some(n=>(n.npcId||n.id)===npcId))continue;
   const n={npcId,npcName,y:574,get x(){
    return npcId==='barley_howard'&&typeof p!=='undefined'&&p?.story?.journal?.harvest?.i===10?2490:home;
   }};
   map.npcs.push(n);map.harvest.people.push(n);
  }
 }
 function actors(g,map,view,w,t){
  // Paint the basin and all water effects before residents, nameplates and festival guests.
  if(map.spring&&MAPS[p.map]===map)Windhaven.fieldSpring?.(g,view,w);
  for(const n of map.harvest.people||[]){
   if(n.x<view-100||n.x>view+w+100)continue;
   if(LeafGateCast.draw(g,n.npcId,n.x,n.y,t,p.x<n.x?-1:1,Math.abs(p.x-n.x)>320?'front':'idle'))
    Story.npcName?.(g,n.role?n.npcName+' · '+n.role:n.npcName,n.x,n.y-(n.role?146:122));
  }
 }
 function install(maps,ids){
  if(ids.barleyWaves!=null||ids.boriyeoul==null)return;
  for(const id of ['ashgate','ag_road','ag_wall','ag_lock','ag_under','ag_span','ag_keep']){
   const i=maps.findIndex(m=>m.storyId===id);
   if(i<0)return;
   ids[id]=i;
  }
  const get=id=>maps[ids[id]],base=get('ag_road').leafField;
  for(const [k,id] of ['barleyWaves','windmillHill','brookwoodTrail','sparrowField','goatRidge','boarGlen','ag_roost','ag_kennel'].entries()){
   const journey={key:'ashgate',i:[1,2,3,1,2,3,1,5][k],style:0,part:1,job:'warrior',region:gateFields.includes(id)?'잿빛 관문':'보리여울',story:false};
   ids[id]=maps.push({storyId:id,name:fields[id][0],journey,skin:0,xp:0,goal:0,music:gateFields.includes(id)?get('ag_road').music:'cloverCaravan'})-1;
  }
  const town=get('boriyeoul');
  Object.assign(town,{range:'Lv.15~20',width:3152,labSpawn:2832,platforms:[{x:1254,y:245,w:171}]});
  town.spring.x=2180;
  TerrainTraversal.install(town,{movers:[],climbs:[{type:'rope',id:'bori-hill',x:1300,top:245,bottom:574}]});
  town.leafField=village(town);
  for(const id of route.slice(1)){
   const m=get(id),cfg=fields[id],j=m.journey;
   const [npc,stage]=anchors[id]||[[],[]];
   m.harvest={links:[],npc,stage,objects:(points[id]||[]).map(([key,x,label])=>({key,x,y:574,label}))};
   if(!j){
    m.harvest.hosts={barley_howard:1840,barley_bruno:620,barley_emil:380,barley_betty:805,
     barley_lucy:1000,barley_theo:1140,barley_marta:2700,kyle:1590};
    continue;
   }
   Object.assign(m,{width:cfg?cfg[3]:id==='ashgate'?2880:1672,height:cfg?2160:720,cameraTop:cfg?-1440:0,groundY:574,labSpawn:(cfg?cfg[3]:1672)-320});
   m.npcs??=[];m.leafField=renderer(m,base);
   if(cfg){
    const slots=terrain(m,id),min=slots[0].level,max=min;
    m.min=min;m.range='Lv.'+min+(max===min?'':'~'+max);
    j.hunt=Object.assign(j.hunt||{},{id,min,max,width:m.width,platforms:m.platforms,slots});
   }else{
    m.platforms=[];delete m.traversal;
    if(m.spring){m.spring.x=542;m.min=20;m.range='Lv.20~25'}
    if(id==='ag_under'){m.min=23;m.range='스토리 전용'}
    if(id==='ag_keep'){m.min=25;m.range='Lv.25 · 보스'}
   }
  }
  place(town,[
   ['barley_emil','풍차지기 에밀',380],['barley_bruno','농장주 브루노',620],['barley_betty','목동 베티',805],
   ['barley_lucy','루시',1000],['barley_theo','테오',1140],['barley_howard','촌장 하워드',1840],
   ['barley_marta','요리사 마르타',2700],['barley_rosie','로지',2870]
  ]);
  // The map owns the interaction. LeafRoads.sign paints the same smith
  // sheet as Ashgate, so it does not go through the gate-cast roster.
  town.harvest.forge={npcId:'barley_smith',npcName:'대장장이 · 보급품',x:forgeX,y:574};
  town.npcs.push(town.harvest.forge);
  const rosie=town.npcs.find(n=>n.npcId==='barley_rosie');
  if(rosie){
   rosie.role='잡화상점';
   rosie.line={line:'어서 오세요! 들녘에 나가시나요?\n물약이랑 귀환 주문서를 챙겨 가세요.',expression:'happy'};
   (town.shops??=[]).push({scene:town.storyId,target:'boriyeoul_general',generalStore:true,
    npc:rosie,name:rosie.npcName+' · '+rosie.role,x:rosie.x,y:rosie.y,rangeX:80,rangeY:20});
  }
  place(get('ashgate'),[['otto','기관사 오토',990],['edda','성문대장 에다',1350],['lin','신호수 린',1660],['gara','퇴역병 가람',2030],['pio','종이장이 피오',2360]]);
  for(let i=1;i<route.length;i++){
   const here=get(route[i]),back=get(route[i-1]),next=get(route[i+1]);
   const links=here.harvest.links;
   links.push({to:back.storyId,x:here.width-150,arrival:320,dir:1});
   if(next)links.push({to:next.storyId,x:150,arrival:next.width-320,dir:-1});
   here.returnLinks=links.map(e=>e.to);
   if(i<hub)here.localLinks=links;
  }
  get('barleyFields').localLinks.find(e=>e.to==='boriyeoul').arrival=town.width-320;
 }
 function emit(type,data={}){
  if(typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('leaf:'+type,
   {detail:{mapId:MAPS[p.map].storyId,slot:activeCharacterSlot,...data}}));
 }
 function inspect(){
  const obj=MAPS[p.map]?.harvest?.objects.find(o=>Math.abs(p.x-o.x)<=92&&Math.abs(p.y-o.y)<20);
  if(!obj||['boriyeoul','ag_under','ag_road'].includes(MAPS[p.map].storyId))return false;
  emit('harvest-inspect',obj);return true;
 }
 function entered(map){
  emit('harvest-enter');if(map.storyId==='ag_keep')emit('arden-enter');
 }
 function defeated(m){
  emit('harvest-kill',{monsterId:m.monsterId,level:m.level});
  if(m.roadBoss)emit('arden-clear',{monsterId:m.monsterId,rematch:!!m.roadRematch});
 }
 function site(mapId,x){
  const obj=MAPS[p.map]?.harvest?.objects.find(o=>o.x===x);
  if(obj&&MAPS[p.map].storyId===mapId)emit('harvest-inspect',obj);
 }
 return {install,route,hunts,gateFields,image,site,setFestival,evening,entered,inspect,defeated,atForge,talkForge};
})();
