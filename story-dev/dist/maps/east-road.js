'use strict';
// The east road runs left from the city gate toward the caravan.
const EastRoad=(()=>{
 const fields=[
  ['caldeonEastGate','칼데온 성벽 입구 (동쪽)','gate',25],
  ['eastCaravan','교역마차 야영지','camp',21],
  ['cloverMeadow','네잎풀 초원','clover'],
  ['dandelionWay','민들레 바람길','dandelion'],
  ['dewbrookMeadow','이슬내 초원','dewbrook',null,6,'이슬방울개구리','dewFrog'],
  ['poppyHill','꽃바람 언덕','poppy',null,7,'꽃꼬리여우','poppyFox'],
  ['barleyFields','황금보리 들녘','barley',null,8,'보리깃꿩','barleyPheasant']
 ];
 const cache=new Map();
 function image(key){
  if(!cache.has(key)){
   const img=new Image();img.decoding='async';img.src='assets/story/'+key+'.webp';cache.set(key,img);
  }
  return cache.get(key);
 }
 // Each band is a walkable chain of broad shelves, with ascent at alternating ends.
 // Each crossing has its own slope, jump rhythm and rope positions.
 const grasslands={
  dewbrook:{
   widths:[610,750,520,620,735,645],
   rows:[[1,0,0,1,2,1],[2,1,0,0,1,2],[0,1,2,1,0,1],[0,0,1,1,0,0]],
   ropes:[[1,4],[0,3,5],[1,4],[0,2,5]]
  },
  poppy:{
   widths:[560,490,580,460,580,490,640],
   rows:[[0,1,2,1,0,1,0],[1,2,1,0,1,2,1],[0,1,0,1,2,1,0],[1,0,1,0,1,0,1]],
   ropes:[[0,3,6],[1,4],[0,2,5],[1,3,6]]
  },
  barley:{
   widths:[820,750,880,690,820],
   rows:[[0,0,1,2,2],[2,1,1,0,0],[0,1,1,2,1],[1,1,0,0,1]],
   ropes:[[1,3],[0,2,4],[1,3],[0,2,4]]
  }
 };
 function terrain(map,wind,layout){
  const widths=layout?.widths||(wind?[520,790,590,740,490,760]:[760,560,680,520,810,570]);
  const offsets=layout?.rows||(wind?[[2,1,0,1,2,1],[0,1,2,1,0,1],[2,1,0,1,2,1],[0,0,1,1,0,0]]:
   [[0,1,2,1,1,0],[1,2,1,0,1,2],[0,1,2,2,1,0],[0,0,1,0,0,1]]);
  const climbs=[],bands=[];
  for(const [r,row] of offsets.entries()){
   const sizes=r%2?[...widths].reverse():widths;
   const gap=Math.floor((map.width-220-sizes.reduce((a,b)=>a+b,0))/(sizes.length-1));
   let x=110;
   const band=row.map((rise,i)=>{
    const y=layout?[410,-34,-490,-942][r]-rise*90:[474,-26,-526,-926][r]-rise*100;
    const b={x,w:sizes[i],y};
    x+=b.w+gap;
    // Clear the portal, its label and the arrival point at both ends of the road.
    if(!r&&i===0){b.x+=240;b.w-=240}
    if(!r&&i===sizes.length-1)b.w-=240;
    map.platforms.push(b);return b;
   });
   bands.push(band);
   const columns=layout?.ropes||(wind?[[0,4],[1,4,5],[0,2,4],[1,3,5]]:[[2,4],[0,3,5],[1,2,4],[0,3,5]]);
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
   return art??=[image('east/'+key),...(hunt?[image('ascent/decks'),image('east/turf'),...(map.prairie?[AscentHunt.image(map.ascent)]:[])]:[image('caldeon/kyle'),image('caldeon/kyle-walk'),LeafHarbor.actors()])];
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
    if(map.prairie){
     // Preserve the bridge, hilltop and mill above the player on the lowest tier.
     const sw=Math.min(bg.naturalWidth,Math.max(span,1504)),sh=Math.round(sw*720/span);
     g.imageSmoothingEnabled=true;
     g.drawImage(bg,Math.round((bg.naturalWidth-sw)*u),Math.round((bg.naturalHeight-sh)*(1-v)),sw,sh,0,0,span,720);
     g.imageSmoothingEnabled=false;
    }else g.drawImage(bg,Math.round((bg.naturalWidth-span)*u),Math.round((bg.naturalHeight-720)*(1-v)),span,720,0,0,span,720);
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
   RabbitStory.draw(g,map,view);
   g.restore();return true;
  }
  return {images,enter(){if(!hunt)LeafHarbor.eastCast(map);return images()},draw,shadow:(...args)=>WindForest.shadow(...args),slime:()=>false,burst(){},sign(){}};
 }
 // The mill remains visible between the two clusters of houses as the camera pans.
 function village(){
  let art;
  const images=()=>art??=[image('east/barley'),image('east/turf'),image('caldeon/avenue/park'),
   ...[1,0,2,3].map(i=>image('caldeon/avenue/cottage'+i)),Windhaven.springImage()];
  function draw(g,view,span,t){
   const [sky,turf,park,...houses]=images();
   if(art.some(a=>!a.naturalWidth))return false;
   g.save();g.imageSmoothingEnabled=false;
   g.drawImage(sky,Math.round(view*.22),0,span,720,0,0,span,720);
   g.translate(-view,0);
   for(const x of [8,1350])g.drawImage(park,x,350,774,224);
   for(const [i,x] of [90,455,1315,1650].entries()){
    const h=houses[i],height=Math.round(336*h.naturalHeight/h.naturalWidth);
    g.drawImage(h,x,577-height,336,height);
   }
   g.drawImage(turf,0,574);
   // Drifting chaff over the harvest road.
   for(let i=0;i<26;i++){
    const x=(i*317+t*18)%2320,y=416+Math.sin(i*7+t*.83)*58+(i*47)%121;
    g.fillStyle=i%2?'#ffe99aa6':'#fffcd694';g.fillRect(Math.round(x),Math.round(y),4,2);
   }
   g.restore();return true;
  }
  return {images,enter:images,draw,shadow:(...args)=>WindForest.shadow(...args),slime:()=>false,burst(){},sign(){}};
 }
 function install(maps,ids){
  if(ids.caldeonEastGate!=null)return;
  for(const [storyId,name,key,crop,ascent,mob,prairie] of fields){
   const hunt=crop==null;
   const map={storyId,name,caldeon:true,music:key==='gate'?'caldeon':'cloverCaravan',width:hunt?4500:1962,
    height:hunt?2160:720,cameraTop:hunt?-1440:0,groundY:574,platforms:[],localLinks:[],npcs:[],
    labSpawn:hunt?4180:key==='gate'?1640:1710,range:'칼데온 동쪽',min:10,skin:0,hp:1,xp:0,touch:0,goal:0};
   map.leafField=field(map,key,crop);
   if(prairie){
    Object.assign(map,{ascent,mob,prairie,min:7+ascent,range:'Lv.'+(7+ascent)});
    terrain(map,false,grasslands[key]);
   }else if(hunt){
    const wind=key==='dandelion';
    Object.assign(map,{ascent:wind?5:4,rabbit:wind?'puffRabbit':'cloverRabbit',
     mob:wind?'솜털토끼':'클로버토끼',min:wind?12:11,range:wind?'Lv.12':'Lv.11'});
    terrain(map,wind);
   }
   ids[storyId]=maps.push(map)-1;
  }
  const road=fields.slice(2).map(([id])=>maps[ids[id]]),clover=road[0];
  for(let i=1;i<road.length;i++){
   const prev=road[i-1],next=road[i];
   prev.localLinks.push({to:next.storyId,x:150,arrival:next.width-320,dir:-1});
   next.localLinks.push({to:prev.storyId,x:prev.width-150,arrival:320,dir:1});
  }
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
  const spring={id:'spring_boriyeoul',regionId:'boriyeoul',x:1050,y:574,rangeX:100,rangeY:20,
   baseY:552,art:'roots',soundRangeX:740};
  Windhaven.data.springs[spring.id]=spring;
  const town={storyId:'boriyeoul',name:'보리여울 마을',caldeon:true,music:'cloverCaravan',width:2320,
   height:720,cameraTop:0,groundY:574,platforms:[],npcs:[],spring,labSpawn:2000,min:15,range:'Lv.15',
   skin:0,hp:1,xp:0,touch:0,goal:0,leafField:village(),
   localLinks:[{to:'barleyFields',x:2170,arrival:320,dir:1}]};
  ids.boriyeoul=maps.push(town)-1;
  maps[ids.barleyFields].localLinks.push({to:'boriyeoul',x:150,arrival:2000,dir:-1});
  for(const m of [...road,town])m.returnLinks=m.localLinks.map(e=>e.to);
 }
 return Object.freeze({install});
})();

// Checkpoints live in the character journal. Never carry a cutscene lock over
// a map load: wait for the destination and its sprites to be ready first.
const RabbitStory=(()=>{
 const path='assets/story/remorse/',art=new Map(),sounds=new Map();
 const refusal='안 돼. 토끼를 다 잡기 전까진 갈 수 없어.';
 const book=()=>p.story?.journal?.windhaven;
 const total=j=>(j?.rabbitKills?.clover||0)+(j?.rabbitKills?.fluff||0);
 let pose,live,scene,voice,bed,busy=false;
 function sprite(key){
  if(!art.has(key)){
   const im=new Image();
   im.src=key.startsWith('kyle')?'assets/story/caldeon/'+key+'.webp':path+key+'.webp';
   art.set(key,im);
  }
  return art.get(key);
 }
 // Source crown, jaw and sole. Retain the bent knee and the seated pose.
 const marks={rowen:[43,104,377,89],marien:[11,98,360,89],theo:[20,109,316,65],hurt:[28,194,840,86]};
 function person(g,key,x){
  const a=sprite(key);
  if(!a.naturalWidth)return;
  const [crown,chin,sole,body]=marks[key],unit=31/(chin-crown);
  const w=a.naturalWidth*120/(sole-crown),top=chin*unit,ground=574;
  g.drawImage(a,0,0,a.naturalWidth,chin,x-w/2,ground-body-top,w,top);
  g.drawImage(a,0,chin,a.naturalWidth,sole-chin,x-w/2,ground-body,w,body);
 }
 function draw(g,map,view){
  if(!pose||pose.map!==map.storyId)return;
  const {x,y,move,left,exit}=pose;
  g.save();
  if(!map.rabbit)g.translate(-view,0);
  if(exit!=null){
   for(const [key,start,offset] of [['Rowen-Marien',1050,0],['Kyle-Theo',1260,11]]){
    const a=sprite(key),i=(Math.floor(exit*20)+offset)%32;
    if(a.naturalWidth)g.drawImage(a,i%8*320,Math.floor(i/8)*288,320,288,start+exit*pose.pace-80,439,160,144);
   }
  }else{
   if(!map.rabbit){
    person(g,'rowen',878);person(g,'hurt',1028);person(g,'theo',1315);
   }
   const a=sprite(move?'kyle-walk':'kyle');
   g.translate(x,y);if(left)g.scale(-1,1);
   if(a.naturalWidth){
    if(move){
     const i=Math.floor(move/12)%8;
     g.drawImage(a,i%4*280,Math.floor(i/4)*280,280,280,-79,-148,158,158);
    }else g.drawImage(a,0,0,304,304,-76,-150,152,152);
   }
  }
  if(!map.rabbit&&exit==null&&sprite('kyle').naturalWidth){
   // Scraped sleeve on the original left-facing idle frame.
   g.fillStyle='#772631';g.fillRect(-17,-71,9,2);g.fillRect(-14,-69,3,4);
   g.fillStyle='#d75242';g.fillRect(-13,-70,6,1);
  }
  g.restore();
 }
 function audio(key){
  if(typeof Audio==='undefined')return;
  if(!sounds.has(key))sounds.set(key,new Audio(path+key+'.ogg'));
  return sounds.get(key);
 }
 function cue(key,rate=1){
  const a=audio(key);if(!a)return;
  if(key==='regret'){
   const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
   if(bus){
    const gain=bus.music.gain,now=bus.ac.currentTime;
    bed={gain,level:gain.value,ac:bus.ac};
    gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now);gain.linearRampToValueAtTime(0,now+.45);
   }
   a.volume=Math.min(1,(typeof leafSound!=='undefined'?leafSound.sceneVolume?.():0)??.35);
  }else{
   const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
   if(bus?.out&&!a.routed){
    try{bus.ac.createMediaElementSource(a).connect(bus.out);a.routed=true}catch{}
   }
   a.volume=a.routed?1:.55;
  }
  a.preservesPitch=true;a.playbackRate=rate;
  a.currentTime=0;a.play().catch(()=>{});
 }
 function restore(){
  for(const a of sounds.values())a.pause();
  if(bed){
   const {gain,level,ac}=bed;bed=null;
   gain.cancelScheduledValues(ac.currentTime);gain.setValueAtTime(gain.value,ac.currentTime);
   gain.linearRampToValueAtTime(level,ac.currentTime+.8);
  }
 }
 function label(){
  const el=document.createElement('div');
  el.style.cssText='position:absolute;left:4%;width:92%;bottom:8.5%;pointer-events:none;text-align:center;z-index:9999;white-space:pre-line;word-break:keep-all;font:bold clamp(18px,2.1vw,36px)/1.6 sans-serif;color:#fff9e9;text-shadow:0 2px 3px #000,0 0 12px #100900,0 0 24px #000';
  el.hidden=true;return el;
 }
 const fade=(opacity,ms)=>({type:'fade',opacity,ms});
 const wait=ms=>({type:'wait',ms});
 const actor=(ms,update)=>({type:'actor',ms,update});
 function once(fn){
  let done=false;
  return ()=>{if(!done){done=true;fn()}};
 }
 const lineOpacity=t=>Math.min(1,t*9,(1-t)*7);
 function line(who,text,ms=2300,update){
  scene??=label();
  return {...actor(ms,t=>{
   scene.textContent=(who?who+'\n':'')+text;
   scene.style.opacity=lineOpacity(t);
   update?.(t);
  }),subtitle:scene};
 }
 function block(){
  const j=book();
  if(j?.palaceStep!==11||total(j)<25||!MAPS[p.map]?.rabbit)return false;
  if(live){
   const now=performance.now();
   live.start+=Math.min(1900,Math.max(0,now+1900-live.warn));
   live.warn=now+1900;
   voice.hidden=false;voice.textContent=refusal;voice.style.opacity=1;
  }
  return true;
 }
 const words=['카일을 쫓아가야 할까?','아니야.','카일이라면 충분히 해결할 수 있을 거야.','난 이 몬스터들을 잡아야만 해…','꼭…','몬스터들을 잡아서…','옐레나 아주머니를…','옐레나…','아줌마…','아…'];
 const meetingX=2730;
 function thoughts(j){
  const now=performance.now();
  if(live?.j!==j||!mobs.some(m=>m.site?.last)){
   // The two patrols converge on one stretch of road, even for a 12/13 split.
   const kinds=[...Array(15-j.rabbitKills.clover).fill(4),...Array(15-j.rabbitKills.fluff).fill(5)];
   mobs=kinds.map((k,i)=>{
    const x=2500-i*300;
    AscentHunt.image(k);
    return AscentHunt.create({k,x,y:574,l:x-115,h:x+115,last:true});
   });
   TerrainTraversal.detach();
   Story.camera.enter(MAPS[p.map]);
   Object.assign(p,{x:meetingX,y:GROUND,vx:0,vy:0,dir:-1});cam=cameraForPlayer();
   if(typeof projectiles!=='undefined')projectiles.length=0;
   voice??=label();
   voice.style.bottom='69%';
   document.getElementById('game').append(voice);
   live={j,start:now,warn:0};
  }
  const ms=now-live.start,i=Math.floor(ms/1650),t=ms%1650;
  voice.hidden=now>=live.warn&&!words[i];
  voice.textContent=now<live.warn?refusal:words[i]||'';
  voice.style.opacity=now<live.warn?1:Math.min(1,t/180,(1650-t)/320);
 }
 const kyle=(line,expression)=>({speaker:'카일',npcId:'kyle',line,expression});
 const heroLine=(line,expression)=>({speaker:'모험가',line,expression});
 const talk=(...lines)=>({type:'dialogue',lines});
 function encounter(){
  const stop=meetingX+132,world=document.getElementById('world');
  // Reframe under black so a kill on a high shelf never leaves Kyle in midair.
  const assemble=once(()=>{
   Story.camera.enter(MAPS[p.map]);
   move(MAPS[p.map].storyId,meetingX);
   pose={map:MAPS[p.map].storyId,x:stop+300,y:GROUND,left:true};
  });
  let framing;
  const scream=once(()=>{
   framing=world.style.transform;
   pose.left=false;
   cue('cry',.6);
  });
  return [fade(1,360),actor(1,assemble),wait(350),
   {type:'focus',x:meetingX+66,y:GROUND-90,zoom:1.18,ms:1},fade(0,450),
   actor(1450,t=>{
    pose.x=stop+300*(1-t);pose.move=t===1?0:300*t;
   }),
   talk(kyle('대단한데? 이러다간 내가 나설 필요도 없겠어.','sarcastic'),
    heroLine('거봐, 내가 뭐랬어! 이제 다섯 마리만 더 잡으면…','happy')),
   actor(820,t=>{
    scream();
    const d=10*(1-t)*(1-t);
    world.style.transform=t===1?framing:
     'translate('+d*Math.sin(48*t)+'px,'+d*Math.cos(64*t)+'px) '+framing;
   }),wait(300),
   talk(kyle('무슨 일이지?','startled'),kyle('야영지 쪽이야! 먼저 가 볼게!','worried')),
   wait(240),actor(1550,t=>{
    const distance=(W/2+80)*t*(.76+.24*t);
    pose.move=distance;pose.x=stop+distance;
   }),wait(520),{type:'face',dir:-1},fade(1,320)];
 }
 function runBack(){
  const end=Math.min(p.x+760,WORLD-55);
  return [{type:'face',dir:1},actor(470,once(()=>cue('cry'))),
   line('','…!',650),{type:'walk',x:end,ms:Math.max(160,(end-p.x)*2.2),follow:true},fade(1,360)];
 }
 function camp(){
  const seriousKyle=line=>kyle(line,'camp-serious');
  pose={map:'eastCaravan',x:1170,y:574,left:true,pace:(W/2/1.38+36)/7.95};
  const film=path+'LittleLeaf-Tears-'+(custom.gender==='female'?'Female':'Male')+'.mp4';
  let level=0;
  const startMusic=once(()=>{
   cue('regret');
   level=sounds.get('regret')?.volume??0;
  });
  // The original film contains both the score and the impact at 1.6 seconds.
  // Fade the field prelude before handing the clock and audio to the MP4.
  const handoff={...fade(1,950),update(t){
   const a=sounds.get('regret');
   if(!a)return;
   a.volume=level*(1-t);
   if(t===1)a.pause();
  }};
  return [fade(0,430),{type:'walk',x:682,ms:980,follow:true},
   {type:'focus',x:986,y:487,zoom:1.38,ms:820},
   talk(
    {speaker:'로웬',npcId:'caravanDriver',expression:'angry',line:'도대체 어디 있다 지금 오는 거요!'},
    heroLine('저, 저는……','apologetic'),
    seriousKyle('무리에서 떨어져 나온 놈들이 야영지를 덮쳤어.'),
    seriousKyle('어떻게든 쫓아내긴 했는데… 마리엔 씨 상처가 깊어.'),
    heroLine('카일, 너도 팔에 피가…','apologetic'),
    seriousKyle('난 살짝 긁혔을 뿐이야.'),
    seriousKyle('어르신, 이번 교역은 여기까지예요.'),
    seriousKyle('이 상태로는 반나절도 못 갈 거예요.'),
    seriousKyle('제가 부축할 테니 일단 칼데온으로 돌아가시죠.')
   ),
   fade(1,460),actor(250,()=>{pose.exit=0}),fade(0,500),
   actor(7950,t=>{pose.exit=t*7.95}),
   actor(280,startMusic),{type:'focus',x:682,y:481,zoom:1.85,ms:1900},wait(700),handoff,
   {type:'leaf',src:film,ms:9000,x:682},wait(1350)];
 }
 function move(id,x){
  if(MAPS[p.map].storyId!==id)loadMap(Story.ids[id]);
  Object.assign(p,{x,y:574,vx:0,vy:0,dir:1});cam=cameraForPlayer();
 }
 function tick(j){
  if(!j||j.palaceStep!==11||total(j)<25){
   if(live&&voice)voice.hidden=true;
   live=null;return false;
  }
  if(busy)return true;
  const here=MAPS[p.map].storyId;
  const stage=j.rabbitScene??(total(j)===30?'run':'cry');
  if(stage==='camp'||stage==='city'){
   const dest=stage==='camp'?'eastCaravan':'caldeonCity';
   if(here!==dest){move(dest,stage==='camp'?266:5210);return true}
  }else if(!MAPS[p.map].rabbit){
   if(total(j)===30){j.rabbitScene='camp';save();return true}
   return false;
  }
  if(stage==='last'){thoughts(j);return true}
  if(voice)voice.hidden=true;
  live=null;
  if(Math.abs(p.vy)>.01||StoryEvents.active()||StoryDialogue.active())return true;
  if(stage==='cry'||stage==='run'){
   // Hit timers stop while the scene owns the field. Clear transient poses
   // before the first fade frame, keeping HP, loot and quest progress intact.
   TerrainTraversal.detach();
   action=null;
   mobs=[];
   if(typeof playerHitFlashUntil!=='undefined')playerHitFlashUntil=0;
   if(typeof adventurerHitTime!=='undefined')adventurerHitTime=0;
   if(typeof adventurerLandingTime!=='undefined')adventurerLandingTime=0;
   if(typeof floats!=='undefined')floats.length=0;
   if(typeof projectiles!=='undefined')projectiles.length=0;
   if(stage==='run'&&(p.y!==574||p.x>WORLD-220))move(here,2360);
  }
  if(stage==='cry'){
   sprite('kyle');sprite('kyle-walk');audio('cry');
   AscentHunt.image(4);AscentHunt.image(5);
  }
  if(stage==='run'||stage==='camp'){
   for(const key of ['kyle','hurt','theo','rowen','rowen-angry-face','Rowen-Marien','Kyle-Theo'])sprite(key);
   for(const name of ['regret','cry'])audio(name);
  }
  if(stage==='camp'){move(here,266);MAPS[p.map].npcs.length=0}
  if(stage==='city')move(here,5210);
  const hero=p,slot=activeCharacterSlot;
  const script=stage==='cry'?encounter():stage==='run'?runBack():stage==='camp'?camp():
   [fade(0,1350),wait(580),talk(heroLine('…기사단 훈련소로 가야 해.','neutral'))];
  if(stage==='camp'||stage==='city')script.unshift(fade(1,1));
  busy=true;
  StoryEvents.play(script).then(result=>{
   pose=null;busy=false;restore();
   if(!started||hero!==p||slot!==activeCharacterSlot||j!==book()||!['skip','complete'].includes(result))return;
   if(stage==='cry'){j.rabbitScene='last';thoughts(j)}
   else if(stage==='run'){j.rabbitScene='camp';move('eastCaravan',266)}
   else if(stage==='camp'){
    j.rabbitScene='city';art.clear();move('caldeonCity',5210);
   }
   else{j.palaceStep=12;delete j.rabbitScene}
   save();hud();
  });
  return true;
 }
 return {draw,person,block,refusal,tick};
})();
