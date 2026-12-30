'use strict';
// Positive lift moves the world down. Coordinates are in unscaled canvas pixels.
const StoryCamera=(()=>{
 let scene,velocity=0,jumpRoom=0,limit=0,offset=0,goal=0,last=null,focusY=null;
 function enter(map){
  scene=map;last=focusY=null;velocity=offset=goal=0;
  const field=map?.groveArt||map?.leafField||map?.farmArt||map?.hillArt||map?.villageArt;
  jumpRoom=field?.jumpRoom??0;
  const top=map?.cameraTop??field?.cameraTop;
  const peak=Math.min(0,...(map?.platforms||[]).map(b=>b.y));
  limit=Number.isFinite(top)?Math.max(0,-top):peak<0?390-peak:0;
 }
 // Critically damped follow, integrated along the segment between physics samples.
 // Following the same target in flight and on landing avoids recentering in a single frame.
 function tick(map,t){
  if(scene!==map)enter(map);
  // The short hill needs overscan only above the apex of a regular jump.
  const ceiling=focusY==null?(jumpRoom||limit+(map?.cameraOverscan||0)):limit;
  if(!ceiling)return;
  const dt=last==null?0:Math.min(.08,Math.max(0,t-last));
  const target=jumpRoom?220-p.y:390-p.y;
  const next=Math.min(ceiling,Math.max(0,focusY==null?target:360-focusY));
  if(focusY!=null||last==null){
   offset=goal=next;velocity=0;
  }else if(dt>0){
   const rate=18,drift=(next-goal)/dt,decay=Math.exp(-rate*dt);
   const error=offset-goal+2*drift/rate,b=velocity-drift+rate*error;
   offset=next-2*drift/rate+(error+b*dt)*decay;
   velocity=drift+(velocity-drift-rate*b*dt)*decay;
   goal=next;
   // Protect the viewport on very long falls or a warp. Regular jumps stay inside.
   const safe=Math.min(ceiling,Math.max(0,(jumpRoom?128:184)-p.y,Math.min(596-p.y,offset)));
   if(safe!==offset){velocity=0;offset=safe}
  }
  last=t;
 }
 function pan(target,dt){
  if(!scene?.highlands||focusY!=null||Math.abs(target-cam)>160)return target;
  const gap=target-cam;
  return Math.abs(gap)<.25?target:cam+gap*(1-Math.exp(-15*dt));
 }
 const lift=()=>Math.round(offset),left=()=>scene?.highlands?Math.round(cam):Math.floor(cam/2)*2;
 const screen=(x,y)=>({x:x-left(),y:y+lift()});
 const world=(x,y)=>({x:x+left(),y:y-lift()});
 function focus(y){
  focusY=y;velocity=0;
  if(y!=null)offset=goal=Math.min(limit,Math.max(0,360-y));
 }
 return {enter,tick,pan,left,lift,screen,world,focus};
})();
const Story=(()=>{
 const scenes=[
 ['home','엘리나의 집',0,1280],['village','햇살잎 마을',0,3075],['farm','베론의 농장',0,1810],
 ['hill','작은 언덕',0,1760],['flowers','별꽃이 피는 숲',0,1930],['fire','불타는 햇살잎 마을',1,3075],
 ['ruins','폐허가 된 마을',2,3075],['wind','바람이 머무는 숲',0,2320],['training','레온의 수련장',0,1710],
 ['mushroom','햇살 버섯숲',1,2370],['camp','모닥불 야영지',1,1380],['trial','환영의 수련장',2,1650],
 ['crystal','별빛 수정숲',2,1950],['cave','암흑잎의 봉인전',2,1650]];
 const stages=[
 ['dream','home',1,'이상한 꿈','엘리나','많이 뒤척이던데, 무서운 꿈을 꿨니? 아침은 먹고 가렴.'],
 ['meal','village',1,'아주머니의 심부름','엘리나','베론 아저씨께 도시락을 전해 주겠니?','도시락',1],
 ['farm','farm',1,'농장 일손 돕기','베론','도시락 고맙구나. 저쪽 밭에서 당근 다섯 뿌리만 뽑아 주렴.','당근',5],
 ['grass','farm',1,'말썽꾸러기 풀방울','베론','풀방울이 당근을 노리는구나. 다섯 마리만 쫓아 주렴.','처치',5],
 ['fruit','hill',1,'높은 곳의 열매','루미','저 위에 빨간 열매 보이지? 하나만 따 줘.','열매',1],
 ['stone','hill',2,'겁쟁이 사냥꾼','로빈','멀리 있는 적에게는 돌을 던져 봐. 이번 수련을 위해 돌 던지기를 알려 줄게.','돌',5],
 ['heal','village',3,'다친 상처','미아','상처가 났구나. 물약을 마셔 보렴.','물약',1],
 ['miaMana','village',3,'마나를 채우는 한 모금','미아','미아의 잡화상점에서 마나 물약 한 병을 사고 직접 마셔 보자.','마나 물약 구매와 사용',2],
 ['knife','village',3,'나만의 작은 검','던컨','네 손에 맞는 단검을 준비했단다.','단검 착용',1],
 ['veronTrade','village',3,'장비 구매 및 판매','던컨','던컨에게 언덕에서 얻은 바지 한 벌을 팔고 밀짚모자를 사서 써 보자.','바지 판매와 밀짚모자 구매·장착',3],
 ['flower','flowers',4,'아주머니가 좋아하는 꽃','엘리나','저녁 먹기 전에 하얀 별꽃을 조금만 꺾어다 줄래?','별꽃',5],
 ['alarm','flowers',4,'다급한 외침','로빈','어서 돌아가! 마을이 불타고 있어. 엘리나가 위험해!'],
 ['farewell','fire',4,'지키지 못한 약속','엘리나','우리 착한 아이… 넌 무엇이든 해낼 수 있단다. 그 따뜻한 마음을 잃지 말아 주렴.'],
 ['ash','ruins',4,'검게 물든 잎새','모험가','꿈에 나온 잎과 모양이 같아. 이걸 남긴 녀석들을 반드시 찾아내겠어.','검은 잎',1],
 ['rage','wind',5,'끝없는 분노','모험가','내가 조금만 더 강했더라면…'],
 ['rescue','wind',5,'검은 잎새를 아는 남자','레온','무작정 검만 휘둘러서야 되겠나? 잠깐, 그 검은 잎은 어디서 났지?'],
 ['patrol','wind',5,'레온의 첫 수련','레온','풀방울 30마리를 잡고 내게 돌아오렴.','처치',30],
 ].map(([id,place,lv,title,npc,line,goal='',total=0])=>({id,place,lv,title,npc,line,goal,total}));
 // XP from ordinary kills is independent of the one-time report.
 const trainingXP={patrol:2,drill:4,hunt:4,watch:4,test:4};
 // Land 70 px inside the matching gate. Story goals select a guide, never a gate.
 const sunleafLinks=Object.freeze({
  village:Object.freeze([{to:'hill',x:650,arrival:1540,dir:-1},{to:'flowers',x:1870,arrival:220,dir:1},{to:'farm',x:2925,arrival:220,dir:1}]),
  hill:Object.freeze([{to:'farm',x:150,arrival:1590,dir:-1},{to:'village',x:1610,arrival:720,dir:1}]),
  flowers:Object.freeze([{to:'village',x:150,arrival:1940,dir:1}]),
  farm:Object.freeze([{to:'village',x:150,arrival:2855,dir:-1},{to:'hill',x:1660,arrival:220,dir:1}])
 });
 const ids={},get=()=>p.story,here=()=>!!MAPS[p.map]?.storyId,current=()=>stages.find(q=>q.id===get()?.id);
 const locations=()=>MAPS[p.map].storyId;
 const chapter=()=>window.LeafChapter?.on();
 const travel=()=>window.LeafChapter?.travel?.()&&!!MAPS[p.map]?.fieldLinks?.length;
 // The quest keeps its issuer and stage identity. Only travel, the field
 // actor and the delivery conversation switch to the recipient on acceptance.
 const delivering=()=>get()?.id==='meal'&&get().status==='active';
 const questPlace=()=>delivering()?'farm':current()?.place;
 const match=()=>here()&&(chapter()?LeafChapter.destination()===p.map:questPlace()===locations());
 // Access is independent of encounter level. Keep low-level F8 visits loadable.
 const encounters={
  grass:{hp:28,touch:3},stone:{hp:26,touch:4},
  rage:{hp:54,touch:5},drill:{hp:60,touch:5},
  hunt:{hp:68,touch:6},test:{hp:98,touch:8},boss:{hp:1000,touch:12}
 };
 const hunts=new Map(stages.filter(q=>encounters[q.id]).map(q=>[q.place,q]));
 function tuneMob(m,boss){
  if(boss&&locations()==='cave'){
   Object.assign(m,{level:10,...encounters.boss,maxHP:encounters.boss.hp,xp:0,mossback:true});
   return;
  }
  // F8 summons a practice crystal slime here, independent of the boss map's base stats.
  const practice=!boss&&m.source==='debug'&&locations()==='cave';
  const fieldLevel=practice?(MAPS[ids.crystal]?.huntLevel??6):MAPS[p.map]?.huntLevel;
  if(fieldLevel&&!boss&&(practice||m.source==='story')){
   const hp=60+12*(fieldLevel-5);
   Object.assign(m,{level:fieldLevel,hp,maxHP:hp,touch:fieldLevel+1,xp:0});
   return;
  }
  const hereOnQuest=match();
  const q=hereOnQuest&&current().id==='watch'?current():hunts.get(locations());
  if(!q||boss!==(q.id==='boss'))return;
  const {hp,touch}=q.id==='watch'?{hp:80,touch:7}:encounters[q.id];
  // The chapter journal supplies the encounter level. Legacy reward keys stay unchanged.
  const level=hereOnQuest&&m.source==='story'&&chapter()?(LeafChapter.current()?.level??q.lv):q.lv;
  Object.assign(m,{level,hp,maxHP:hp,touch,xp:0});
 }
 const flowerPath=(typeof StarflowerGrove!=='undefined'&&StarflowerGrove.flowerPath)||[[390,574],[650,474],[1375,274],[1750,174],[1040,-26]];
 // Old saves stored the first N flowers. New saves keep their pickup order.
 function blooms(a){
  return a.flowers??Array.from({length:a.count},(_,i)=>i)
 }
 function closestBloom(a){
  const cut=blooms(a);
  let nearest=-1,best=Infinity;
  flowerPath.forEach(([x,y],i)=>{
   if(cut.includes(i))return;
   const d=(p.x-x)**2+4*(p.y-y)**2;
   if(d<best){best=d;nearest=i}
  });
  return nearest
 };
 const ledges=rows=>rows.map(([x,y,w])=>({x,y,w}));
 function terrainFor(id,width){
  // Three connected climbs. Leave the portal and weaving spot clear.
  if(id==='flowers')return ledges([
   [480,474,310],[1180,474,270],[1550,474,300],
   [170,374,250],[850,374,310],[1900,374,250],
   [470,274,310],[1220,274,310],[1800,274,260],
   [130,174,280],[830,174,320],[1590,174,310],
   [460,74,300],[1250,74,280],[1960,74,240],
   [160,-26,245],[890,-26,300],[1590,-26,310]
  ]);
  if(id==='hill')return ledges([[631,457,285],[965,363,270]]);
  if(!['wind','training','mushroom','crystal'].includes(id))return [];
  const rows=[[631,457,285],[965,363,270],[353,359,240],[645,260,245],[944,164,270],
   [width-375,457,260],[width-390,260,260]];
  if(width>=1900)rows.push([1270,457,245],[1260,263,245]);
  if(width>=2250)rows.push([1585,361,260],[1560,165,275]);
  return ledges(rows);
 }
 // Append the yard after all numbered areas so existing saves keep their indices.
 const register=maps=>[...scenes,ElinaYard.scene].forEach(([storyId,name,skin,width])=>{
  ids[storyId]=maps.length;
  maps.push({storyId,name,skin,width,min:1,range:storyId==='camp'?'Lv.7~10 · 야영지':'Lv.'+({training:5,trial:10}[storyId]||stages.find(a=>a.place===storyId)?.lv||1),hp:[28,51,74][skin],touch:3,xp:0,goal:0,mob:['풀방울','버섯방울','수정방울'][skin],
   platforms:terrainFor(storyId,width)});
  if(['village','fire','ruins'].includes(storyId))maps[ids[storyId]].spring={
   id:'spring_sunleaf',x:2156,y:GROUND,rangeX:105,rangeY:40,dry:storyId!=='village'};
  if(sunleafLinks[storyId])maps[ids[storyId]].returnLinks=sunleafLinks[storyId].map(e=>e.to);
  if(['village','farm','hill'].includes(storyId))maps[ids[storyId]].music='sunleafMorning';
  if(storyId==='fire')maps[ids.fire].music='burningVillage';
  if(storyId==='ruins')maps[ids.ruins].music='villageAftermath';
  if(storyId==='fire'&&typeof BurningSunleaf!=='undefined')maps[ids.fire].villageArt=BurningSunleaf;
  else if(storyId==='ruins'&&typeof RuinedSunleaf!=='undefined')maps[ids.ruins].villageArt=RuinedSunleaf;
  else if(['village','fire','ruins'].includes(storyId)&&typeof SunleafVillage!=='undefined')maps[ids[storyId]].villageArt=SunleafVillage;
  if(storyId==='wind'&&typeof WindForest!=='undefined')Object.assign(maps[ids.wind],{windArt:WindForest,leafField:WindForest,platforms:WindForest.platforms,music:'windForest'});
  if(storyId==='training'&&typeof LeonTraining!=='undefined')Object.assign(maps[ids.training],{leafField:LeonTraining.forMap(maps[ids.training].platforms),music:'leonTraining'});
  if(storyId==='mushroom'&&typeof SunMushroom!=='undefined')Object.assign(maps[ids.mushroom],{leafField:SunMushroom.forMap(maps[ids.mushroom].platforms),music:'sunMushroom'});
  if(storyId==='farm'&&typeof VeronFarm!=='undefined')maps[ids.farm].farmArt=VeronFarm;
  if(storyId==='hill'&&typeof LittleHill!=='undefined')maps[ids.hill].hillArt=LittleHill;
  if(storyId==='flowers'&&typeof StarflowerGrove!=='undefined')Object.assign(maps[ids.flowers],{groveArt:StarflowerGrove,music:'starflower'});
  if(storyId==='home')Object.assign(maps[ids.home],{interior:ElinaHome,music:'elinaHome'});
  if(storyId===ElinaYard.id)Object.assign(maps[ids[storyId]],{yard:ElinaYard,music:'elinaHome'});
  const shop=StoryField.shopFor(storyId,GROUND);
  if(shop)maps[ids[storyId]].shop=shop;
  if(storyId==='camp'&&typeof Campfire!=='undefined')Object.assign(maps[ids.camp],{leafField:Campfire.forShop(shop,()=>p),music:'campfire'});
  if(storyId==='trial'&&typeof SkyTrial!=='undefined')Object.assign(maps[ids.trial],{leafField:SkyTrial,music:'skyTrial'});
  if(storyId==='crystal'&&typeof StarCrystal!=='undefined')Object.assign(maps[ids.crystal],{leafField:StarCrystal.forMap(maps[ids.crystal].platforms),music:'starCrystal'});
  if(typeof Highlands!=='undefined')Highlands.install(maps[ids[storyId]]);
 });
 let npcX=null,showNpc=true;
 // Elina waits at home until Robin's report, then joins Mia for treatment.
 const sunleafResidents=Object.freeze([
  Object.freeze({npcName:'베론',x:1060}),
  Object.freeze({npcName:'던컨',x:1682,target:'duncan',role:'장비 상점',name:'던컨의 장비 상점'}),
  Object.freeze({npcName:'미아',x:2573,target:'mia',role:'잡화상점',name:'미아의 잡화상점'}),
  Object.freeze({npcName:'엘리나',x:320})
 ]);
 const sunleafDuringFarm=Object.freeze(sunleafResidents.filter(r=>r.npcName!=='베론'));
 const farmEndStage=stages.findIndex(q=>q.id==='grass');
 function veronInVillage(){
  const stage=stages.indexOf(current());
  return stage<0?!!get()?.history?.grass:stage>farmEndStage;
 }
 const sunleafAfterTreatment=Object.freeze(sunleafResidents.filter(r=>r.npcName!=='엘리나'));
 const elinaByMia=Object.freeze({npcName:'엘리나',x:sunleafResidents.find(r=>r.target==='mia').x+112});
 const sunleafTreatment=Object.freeze([...sunleafAfterTreatment,elinaByMia]);
 const treatmentStage=stages.findIndex(q=>q.id==='heal');
 function villageResidents(){
  if(locations()!=='village')return [];
  // Use the active stage rather than the reward receipt: F8 can revisit treatment
  // after a prior completion, and reloading a later stage must not resurrect Elina.
  if(!veronInVillage())return sunleafDuringFarm;
  const stage=stages.indexOf(current());
  if(stage===treatmentStage)return sunleafTreatment;
  return stage>treatmentStage?sunleafAfterTreatment:sunleafResidents;
 }
 function shopAt(x=p.x,y=p.y){
  if(locations()==='village'){
   if(Math.abs(y-GROUND)>20)return null;
   const range=v=>(v.target==='duncan'&&get()?.id==='veronTrade'||v.target==='mia'&&get()?.id==='miaMana')?134:80;
   const r=sunleafResidents.find(v=>v.target&&Math.abs(x-v.x)<=range(v));
   return r?{...r,scene:'village',y:GROUND,rangeX:range(r),rangeY:20}:null;
  }
  const map=MAPS[p.map];
  if(Array.isArray(map?.shops)&&map.shops.length){
   let best=null,distance=Infinity;
   for(const s of map.shops){
    if(!s||s.scene!==map.storyId||!StoryField.shopAt(s,x,y))continue;
    const d=(s.x-x)**2+(s.y-y)**2;
    if(d<distance){best=s;distance=d}
   }
   return best;
  }
  return StoryField.shopAt(map?.shop,x,y);
 }
 const state=(q,items=[])=>({version:1,leonVersion:1,id:q.id,status:'ready',count:0,items,place:q.place,history:{},materials:p.story?.materials,pickupTaught:p.story?.pickupTaught,journal:p.story?.journal,consumables:p.story?.consumables,springs:p.story?.springs,hotbar:p.story?.hotbar,
  monsterBook:p.story?.monsterBook,life:p.story?.life,gathering:p.story?.gathering,roadRespawns:p.story?.roadRespawns,
  saleIds:['stone','heal','miaMana','knife','veronTrade'].includes(q.id)?p.story?.saleIds:undefined,paidKills:p.story?.paidKills??{},xpKills:p.story?.xpKills??{}});
 function restore(){
  if(MAPS[p.map]?.retiredFirstJob){
   p.map=retiredDestination();
   if(p.story)p.story.place=MAPS[p.map].storyId;
  }
  if(!get())return;
  const hunt=get().huntTrip,field=get().place;
  const migrated=window.LeafRoads?.migrateLegacy?.();
  window.LeafChapter?.restore();
  if(hunt&&window.LeafEquipment?.huntDrops().some(r=>r.itemId===hunt&&r.scene===field)){
   Object.assign(get(),{huntTrip:hunt,place:field});
  }
  if(get().chapter){
   if(typeof LeafRoads!=='undefined')LeafRoads.restore(migrated);
   if(ids[get().place]!=null&&!p.job)p.map=ids[get().place];
   return;
  }
  if(get().id==='skill')Object.assign(get(),{id:'drill',status:'ready',count:0});
  if(get().afterTraining==='skill')get().afterTraining='drill';
  if(get().id==='avoid'||get().id==='drill'&&get().status==='training'){
   Object.assign(get(),{id:'hunt',status:'ready',count:0,returnToTown:true});
   delete get().afterTraining;
  }
  if(get().id==='drill'&&get().count>20)get().count=20;
  if(!current())p.story=state(stages[0]);
  const a=get();
  // Keep the report available for old saves that had already met the old target.
  if(a.status==='active'&&['farm','stone'].includes(a.id)&&!a.fiveTargets){
   if(a.count===3)a.count=current().total;
   a.fiveTargets=true;
  }
  if(a.status==='active'&&!a.leonVersion&&a.id==='hunt'&&a.count===15)a.count=current().total;
  if(a.id==='test'){
   // Legacy saves stored kills in count. Keep the XP receipt independent of the level goal.
   if(a.status==='active'){
    if(!a.levelGoal){
     const kills=!a.leonVersion&&a.count===3?70:a.count;
     (a.xpKills??={}).test=Math.max(a.xpKills.test||0,kills||0);
    }
    a.levelGoal=true;a.count=Number(p.level>=10);
   }else if(a.status==='training')a.count=1;
  }
  if(a.actorCue==='elinaExit')a.actorFrom=elinaByMia.x;
  a.leonVersion=1;
  if(a.place==='windvale'&&ids.windhaven!==undefined)a.place='windhaven';
  if(ids[get().place]!==undefined)p.map=ids[get().place];
 }
 let newDream=false;
 function start(){p.story=state(stages[0]);window.LeafHotbar?.begin();newDream=true;loadMap(StoryPrologue.begin(p.story))}
 function greet(){
  // The title loader releases its input lock after startAdventure returns.
  if(p.job&&window.LeafRoads?.recoverHuntXP){
   const hero=p,slot=activeCharacterSlot;
   Promise.resolve().then(()=>{if(p===hero&&activeCharacterSlot===slot){LeafRoads.beginJob?.();LeafRoads.recoverHuntXP()}});
  }
  if(!newDream)return;
  newDream=false;
  requestAnimationFrame(()=>{if(started&&match()&&current().id==='dream'&&get().status==='ready'&&!menuOpen)converse()})
 }
 function destination(){
  if(forestEnd())return;
  if(chapter()){return LeafChapter.destination()}
  const a=get(),q=current();
  if(!q)return;
  if(a.returnToTown&&ids.windhaven!=null)return ids.windhaven;
  if(a.status==='done')return window.LeafRoads?.resumeTown?.()??JOB_GATE;
  if(q.id==='dream'&&['wake','walk'].includes(a.prologue))return ids[ElinaYard.id];
  return ids[questPlace()];
 }
 function trip(){
  const a=get();
  return a?.huntTrip&&StoryLedger.missing(p,a.huntTrip);
 }
 function canHunt(id){
  const a=get(),row=StoryLedger.missing(p,id);
  return !!(row&&!a.huntTrip&&locations()==='camp'&&(a.history?.[row.quest]||finished())&&
   !Story.paused&&!window.leafLoading);
 }
 function revisit(id){
  if(!canHunt(id))return;
  const row=StoryLedger.missing(p,id);
  closeMenu();
  get().huntTrip=id;loadMap(ids[row.scene]);save();hud();
 }
 function localPortals(){
  const scene=MAPS[p.map]?.storyId,links=MAPS[p.map]?.localLinks??sunleafLinks[scene]??[];
  // The original farm/hill exits and the chapter portals stay usable. Keep
  // the codex return separate from the left gate's interaction radius.
  if(get()?.huntTrip&&scene!=='camp')return [...links,{to:'camp',x:450,arrival:650,dir:1,codex:true}];
  // The established alarm event changes the destination to the burning version
  // of the same village. The physical portal remains in the same place.
  if(scene==='flowers'&&current()?.id==='farewell')
   return [{...links[0],to:'fire',dir:-1}];
  return links;
 }
 function localGuide(){
  const edges=localPortals(),goal=questPlace();
  if(get()?.huntTrip)return edges.find(e=>e.codex);
  if(!edges.length||!goal||match())return;
  return edges.find(e=>e.to===goal)||edges.find(e=>e.to==='village'&&sunleafLinks.village.some(v=>v.to===goal));
 }
 function useLocalPortal(){
  if(!started||Story.paused||menuOpen||window.leafLoading||StoryTrial.active()||StoryEvents.active()||StoryDialogue.active())return false;
  if(Math.abs(p.y-GROUND)>20)return false;
  const edge=localPortals().filter(e=>Math.abs(p.x-e.x)<140).sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x))[0];
  if(!edge&&get()?.huntTrip&&window.LeafChapter?.handlesPortal())return LeafChapter.portal();
  if(!edge||ids[edge.to]==null)return false;
  if(typeof RabbitStory!=='undefined'&&RabbitStory.block())return true;
  loadMap(ids[edge.to],edge.dir<0);
  if(p.map!==ids[edge.to])return false;
  Object.assign(p,{x:edge.arrival,y:GROUND,dir:edge.dir,vx:0,vy:0});
  cam=cameraForPlayer();save();hud();return true;
 }
 function portalX(){
  if(localPortals().length)return localGuide()?.x??-1000;
  if(travel()&&here()){return LeafChapter.route()?.x??-1000}
  if(locations()==='windhaven'&&typeof Windhaven!=='undefined')return Windhaven.returnX(exit());
  const back=here()&&(get()?.huntTrip||get()?.returnToTown&&locations()==='training'||
   (locations()==='flowers'&&current()?.id==='farewell')||(locations()==='cave'&&current()?.id==='gate'));
  return back?150:WORLD-150;
 }
 function forestEnd(){return get()?.id==='patrol'&&get().status==='done'}
 function exit(){
  if(get()?.huntTrip)return ids.camp;
  if(MAPS[p.map]?.journey||MAPS[p.map]?.localLinks)return;
  if(localPortals().length){const e=localGuide();return e?ids[e.to]:undefined}
  if(travel()){const e=LeafChapter.route();return e?Windhaven.indexOf(e.to):undefined}
  if(forestEnd()||get()?.raidEnd==='farewell')return;
  // The yard has a physical house door, not a right-edge quest portal.
  if(MAPS[p.map]?.yard)return StoryPrologue.outside()?ids[ElinaYard.door.to]:undefined;
  if(!current())return;
  if(get().status==='done')return JOB_GATE;
  if(!match())return destination();
 }
 function hint(str){msg(str)}
 function soloLabel(){
  if(chapter()){return ''}
  const q=current(),a=get();
  if(!match()||!q)return '';
  if(q.id==='flower'&&a.status==='active')return '1층 냇가에서 별꽃 엮기';
  if(q.id==='ash')return '검은 잎 살피기';
  return ''
 }
 function marker(){
  if(chapter()||travel()){return showNpc?LeafChapter.marker():null}
  if((typeof StoryTrial!=='undefined'&&StoryTrial.active())||!showNpc||!match()||get().status==='done')return null;
  if(current().id==='rage')return null;
  if(npcX==null&&current().id==='ash')return 690;
  if(locations()==='village'){const resident=villageResidents().find(v=>v.npcName===current().npc);if(resident)return resident.x}
  const shop=MAPS[p.map].shop;
  if(npcX==null&&soloLabel()&&current().id==='flower')return 1000;
  if(npcX==null&&Number.isFinite(get().actorX))return get().actorX;
  if(npcX==null&&current().id==='alarm')return 1510;
  return npcX??(current().npc==='던컨'&&shop?.target==='duncan'?shop.x-230:480)
 }
 function population(id){
  const patrol=MAPS[p.map].highlands?.patrol;
  if(patrol&&(trainingXP[id]||id==='rage'))return patrol.capacity;
  return ({patrol:8,drill:9,hunt:10,watch:11,test:12})[id]??5;
 }
 function spacedHome(){
  const post=MAPS[p.map].highlands?.patrol?.(p,mobs);
  if(post)return post;
  const candidates=MAPS[p.map].platforms.map(b=>[b.x+b.w/2,b.y]);
  for(let x=600;x<=WORLD-150;x+=190)candidates.push([x,GROUND]);
  let best,score=-Infinity;
  for(const [x,y] of candidates){
   let gap=Infinity;
   for(const m of mobs)if(m.alive&&Math.abs((m.base??GROUND)-y)<78)
    gap=Math.min(gap,Math.abs(x-m.x),Math.abs(x-(m.home??m.x)));
   const distance=Math.hypot(x-p.x,y-p.y);
   const value=Math.min(260,gap)+Math.min(distance,450)*.08-(distance<135?130:0);
   if(value>score){best=[x,y];score=value}
  }
  return best;
 }
 // Keep the original tutorial lanes unless retries or a reload would stack targets.
 function groundHome(preferred){
  let best,score=-Infinity;
  function consider(x){
   let gap=150;
   for(const m of mobs)if(m.alive)gap=Math.min(gap,Math.abs(x-m.x),Math.abs(x-(m.home??m.x)));
   const value=gap-(Math.abs(x-p.x)<165?50:0);
   if(value>score){score=value;best=x}
  }
  consider(preferred);
  for(let x=600;score<150&&x<=WORLD-210;x+=5)consider(x);
  return [best,GROUND];
 }
 function summon(x,boss=false,source='debug'){
  const field=MAPS[p.map]?.leafField;
  const spread=trainingXP[current()?.id]||(current()?.id==='rage'&&MAPS[p.map].highlands?.patrol)||source==='revisit'&&MAPS[p.map].platforms.length>3;
  const spot=boss||source==='debug'?null:spread?spacedHome():
   ['farm','hill'].includes(locations())?groundHome(x):field?.place(x,mobs,p.x);
  const m=spot?spawn(...spot):spawn(Math.min(WORLD-160,x));m.storyMob=true;
  m.monsterId=StoryField.monsterId(MAPS[p.map],boss,source);
  m.source=source;
  if(m.monsterId&&source!=='debug')prepareDropArt();
  tuneMob(m,boss);
  if(boss)m.storyBoss=true;
  mobs.push(m);
  if(boss)window.LeafPerfect?.start(m);
 }
 function trainingHint(){return (current().lv+1)+'레벨 달성하기'}
 function syncLevelGoal(){
  const a=get();
  a.count=Number(p.level>=10);
  if(a.count)mobs=mobs.filter(m=>!m.storyMob);
  return !!a.count;
 }
 function finishTraining(){
  const a=get(),q=current();
  if(a?.status!=='training'||p.level<=q.lv)return false;
  const next=stages.find(t=>t.id===a.afterTraining);
  if(!next)return false;
  p.story={...state(next,a.items),history:a.history,place:a.place,loss:a.loss};
  mobs=mobs.filter(m=>!m.storyMob);
  save();hud();
  return true;
 }
 function populate(){
  if(get()?.huntTrip){
   mobs=mobs.filter(m=>!m.storyMob);
   const row=trip();
   const count=row?.boss?1:(MAPS[p.map].highlands?.patrol?.capacity??4);
   if(row&&row.scene===locations())for(let i=0;i<count;i++)summon(750+190*i,row.boss,'revisit');
   return;
  }
  if(locations()==='cave'&&get()?.chapter&&!p.job){
   const quest=window.LeafChapter?.current?.();
   if(quest&&quest.id===window.LeafWindhaven?.bossId&&quest.status==='ready')return;
   if(!mobs.some(m=>m.mossback))summon(Math.round(WORLD*.49),true,'story');
   return;
  }
  if(MAPS[p.map]?.ascent!=null){prepareDropArt();return AscentHunt.populate(MAPS[p.map]);}
  if(chapter()||forestEnd()&&travel()){mobs=mobs.filter(m=>!m.storyMob);
   if(['caldeonBarracks','caldeonAcademy'].includes(locations()))return LeafChapter.populateDust();
   const plan=LeafChapter.spawnInfo();
   if(plan)for(let i=0;i<plan.cap;i++)summon(725+i*207,plan.boss,'story');
   return}
  const q=current(),a=get();mobs=mobs.filter(m=>!m.storyMob);
  if(!match())return;
  if(a.status==='training'){
   if(!finishTraining())for(let i=0;i<population(q.id);i++)summon(725+i*207,false,'story');
   return;
  }
  if(a.status!=='active')return;
  if(q.id==='test'){
   if(!syncLevelGoal())for(let i=0;i<population(q.id);i++)summon(725+i*207,false,'story');
   return;
  }
  if(['처치','돌'].includes(q.goal)){
   if(a.count>=q.total)return;
   const full=MAPS[p.map].highlands?.patrol&&trainingXP[q.id];
   const n=full?population(q.id):Math.min(population(q.id),q.total-a.count);
   for(let i=0;i<n;i++)summon(725+i*207,q.id==='boss','story');
  }
 }
 function arrive(){
  window.LeafLife?.stopFishing?.();
  window.LeafPerfect?.arrive();
  StoryCamera.enter(MAPS[p.map]);
  if(typeof Windhaven!=='undefined')Windhaven.arrive(MAPS[p.map]);
  // Direct stage starts in the forest use the same gates as a regular save.
  if(locations()==='wind'&&p.story&&!p.story.chapter)window.LeafChapter?.restore();
  // loadMap saves immediately after arrive. Complete only the previous owner's
  // requested expedition pickups, even if travel interrupted their toss or flight.
  for(const d of pickups){
   if(d.expeditionOwner!==p||d.slot!==activeCharacterSlot||!(d.requested||d.flight))continue;
   const notice=credit(d);
   if(notice)window.LeafHuntLog?.push(notice);
  }
  pickups=[];pickupQueued=false;reach=0;
  if(MAPS[p.map]?.albertArena)return LeafFather.combat.enter();
  window.LeafHuntLog?.sync();
  if(get()){
   get().place=MAPS[window.LeafPerfect?.home()]?.storyId||locations()||null;
   window.LeafChapter?.arrive?.();
   window.LeafConsumables?.arrive();
   window.LeafSprings?.arrive();
   if(locations()==='ruins'&&get().raidEnd==='farewell')delete get().raidEnd;
   if(get().huntTrip&&!window.LeafEquipment?.huntDrops().some(r=>r.scene===locations()&&r.itemId===get().huntTrip))delete get().huntTrip;
   if(locations()==='windhaven')delete get().returnToTown;
   if(get().id==='farm'&&get().status==='active')get().hoeIssued=true;
   const error=StoryLedger.resume(p,activeCharacterSlot);
   if(error)hint(error);
  }
  npcX=null;showNpc=true;
  if(match()&&get().id==='heal'&&get().status==='active'&&!get().count){
   // A full recovery makes the use button unavailable. Keep the action manual.
   if(p.hp>=maxHP()&&p.mp>=maxMP())p.hp=Math.max(1,p.hp-1);
  }
  if(MAPS[p.map].finale){
   const {stage,chapter:c}=MAPS[p.map].finale;
   if(stage===4){
    const drop=StoryLedger.restoreTrophy?.(p,activeCharacterSlot,c);
    if(drop){
     // Recreate only the physical reward, never coins, other rolls or kill credit.
     const x=1120,y=GROUND;
     pickups.push({type:'gear',value:drop,offset:0,tile:7*(drop.lines-1),x,y:y-15,
      ox:x,oy:y,age:0,flight:0,slot:activeCharacterSlot,map:p.map,expeditionOwner:p,bossGear:true});
    }
   }
   return LeafFinale.enter();
  }
  if(MAPS[p.map].journey)return LeafRoads.enter();
  if(here()){
   MAPS[p.map].groveArt?.enter();
   MAPS[p.map].villageArt?.enter?.();
   MAPS[p.map].leafField?.enter();
   if(window.LeafPerfect?.home()!=null){summon(725,true,'echo');return}
   populate();StoryPrologue.arrive();
   const a=get();
   if(a?.actorPlace===locations()&&Number.isFinite(a.actorPlayerX)){
    p.x=Math.min(WORLD-32,Math.max(32,a.actorPlayerX));p.y=GROUND;
    if(Number.isFinite(a.actorX))p.dir=a.actorX<p.x?-1:1;
    cam=cameraForPlayer()
   }
  }
 }
 // Robin's demonstration awards the remaining Lv.1 XP once, even if the offer is declined.
 function robinLesson(){
  if(get()?.id!=='stone'||get().status!=='ready'||!match()||p.level!==1)return;
  gainXP(xpToNextLevel(1)-(p.xp||0));
  hud();
 }
 function accept(quiet=false){
  if(chapter()){return}
  if(!match()||get().status!=='ready')return;
  const q=current();
  if(q.id==='gear'){
   const error=StoryLedger.beginComparison(p,activeCharacterSlot);
   if(error)return hint(error);
  }
  if(q.id==='stone')robinLesson();
  if(q.id==='farm'||q.id==='stone')get().fiveTargets=true;
  if(q.id==='test')get().levelGoal=true;
  if(q.id==='farm')get().hoeIssued=true;
  if(q.id==='fruit'||q.id==='flower')harvestSound(q.id,0);
  if(q.id==='grass')window.LeafHotbar?.learn('basic');
  if(q.id==='heal')window.LeafHotbar?.learn('potion');
  if(q.id==='knife'){
   if(quiet!==true)return hint('던컨과 대화해 무쇠 단검을 받으세요.');
   const error=StoryLedger.beginKnife(p,activeCharacterSlot);
   if(error)return hint(error);
  }
  if(q.id==='veronTrade')StoryLedger.prepareSale(p,activeCharacterSlot);
  if(quiet&&q.id==='flower')Object.assign(get(),{actorCue:'home',actorFrom:marker(),actorPlace:locations(),actorPlayerX:p.x});
  get().status='active';
  if(q.goal==='돌')p.mp=maxMP();
  if(q.goal==='물약'){p.potions=Math.max(1,p.potions);p.hp=Math.max(1,Math.min(p.hp,maxHP()-20))}
  // Dialogue and trial callers immediately complete zero-objective stages.
  if(quiet===true&&!q.total)return;
  populate();save();hud();
 }
 // Split each level's XP budget across its quests, including integer remainders.
 function reward(q=current()){
  if(!q)return null;
  if(q.id==='patrol'&&window.LeafChapter)return get().history?.['windhaven:03']||LeafChapter.reward(2);
  if(q.lv>=5){
   if(q.id==='drill'&&p.level===6){
    const remaining=Math.max(0,20-(get()?.xpKills?.drill??get()?.count??0));
    // Preserve the old level-up total, including the last kill's XP remainder.
    const base=Math.round(xpToNextLevel(6)*.30),rate=trainingXP.drill;
    const xp=base+rate*Math.max(0,Math.ceil((xpToNextLevel(6)-p.xp-base)/rate)-remaining);
    return {xp,coins:5*q.lv,item:null};
   }
   const xp=q.id==='test'?0:trainingXP[q.id]?Math.round(xpToNextLevel(q.lv)*.30):
    q.id==='rage'?Math.floor(xpToNextLevel(5)/3):0;
   return {xp,coins:5*q.lv,item:null};
  }
  // Preserve the original first three rewards and all coin amounts.
  if(q.id==='grass'||q.id==='fruit'){
   const fruit=q.id==='fruit',old=fruit&&p.level>=2;
   const xp=old?Math.floor(xpToNextLevel(2)/2):Math.min(Math.floor(xpToNextLevel(1)/10),Math.max(0,xpToNextLevel(1)-1-(p.xp||0)));
   return {xp,coins:fruit?10:5,item:null};
  }
  if(q.id==='stone'){
   const total=xpToNextLevel(2),legacy=get()?.history?.fruit?.xp===Math.floor(total/2);
   return {xp:legacy?Math.ceil(total/2):total,coins:10,item:null};
  }
  const group=stages.filter(t=>t.lv===q.lv&&t.id!=='fruit'),i=group.findIndex(t=>t.id===q.id);
  const portion=n=>Math.floor(xpToNextLevel(q.lv)*n/group.length);
  return {xp:q.id==='gate'?0:portion(i+1)-portion(i),coins:5*q.lv,
   item:q.id==='knife'?'story.knife':null}
 }
 function complete(force=false){
  if(chapter()){
   if(force===true&&match()&&LeafChapter.debugSkip()){
    save();hud();hint('강제 완료 · 보상 없음');
   }
   return;
  }
  const a=get(),q=current();
  if(!match()||!q||a.status==='done'||(!force&&(a.status!=='active'||a.count<q.total)))return;
  if(!force&&q.id==='test'&&p.level<10)return;
  const history=a.history??{},next=stages[stages.indexOf(q)+1];
  const grant=!force&&!history[q.id]?reward(q):null;
  if(grant)history[q.id]={xp:grant.xp,coins:grant.coins};
  if(q.goal==='별꽃'||q.goal==='검은 잎')a.items=[...new Set([...a.items,q.goal])];
  // Report immediately. Only actual combat can fill the remaining XP bar.
  if(!force&&next&&q.id!=='drill'&&trainingXP[q.id]&&p.level<=q.lv&&grant){
   Object.assign(a,{status:'training',afterTraining:next.id,history});
   p.coins=(p.coins??0)+grant.coins;
   gainXP(grant.xp);
   if(!finishTraining()){populate();save();hud()}
   StoryRewards.show(q,grant);
   return;
  }
  const from=marker();
  if(next)p.story={...state(next,a.items),place:locations(),history};
  else {a.status='done';a.history=history}
  if(!force&&next){
   if(q.id==='veronTrade'&&next.id==='flower')p.story.codexPending=true;
   if(q.id==='drill'&&ids.windhaven!=null)p.story.returnToTown=true;
   if(q.id==='farewell'||q.id==='ash')p.story.raidEnd=q.id;
   if(q.id==='flower'||q.id==='rage')p.story.actorCue=next.id;
   if(q.id==='alarm')Object.assign(p.story,{actorCue:'leave',actorFrom:from});
   if(q.id==='heal')Object.assign(p.story,{actorCue:'elinaExit',actorFrom:elinaByMia.x});
  }
  if(p.story.actorCue)Object.assign(p.story,{actorPlace:locations(),actorPlayerX:p.x});
  if(q.id==='ash'&&!force)window.LeafChapter?.restore();
  if(a.loss||q.id==='farewell')p.story.loss=true;
  mobs=mobs.filter(m=>!m.storyMob);
  // gainXP saves, so advance the quest and post the coin receipt first.
  if(grant){
   p.coins=(p.coins??0)+grant.coins;
   if(grant.xp)gainXP(grant.xp);
  }
  // Only the opening tutorial may repair a missing pre-Leon milestone.
  if(q.lv<5&&next&&next.id!=='stone'&&p.level<next.lv){p.level=next.lv;p.xp=0;p.hp=maxHP();p.mp=maxMP()}
  save();hud();
  if(grant){if(!['heal','flower','alarm','farewell','ash','rage'].includes(q.id))StoryRewards.show(q,grant)}
  else hint(force?'강제 완료 · 보상 없음':'이미 받은 보상입니다.')
 }
 function restart(){
  const a=get(),q=current();
  if(!q||p.job||a.status==='done'||a.status==='training')return;
  if(chapter()){loadMap(destination());save();hud();return}
  const yard=!!a.prologue&&q.id==='dream';
  p.story={...state(q,a.items),knifeUid:a.knifeUid,history:a.history??{},loss:!!a.loss};
  if(q.id==='miaMana'||q.id==='knife')p.story.count=a.count;
  if(q.id==='veronTrade'&&a.saleIds)Object.assign(p.story,{singleSale:a.singleSale,count:a.count,hatUid:a.hatUid,hatExplained:a.hatExplained});
  if(q.id==='test'&&a.crystalBonus)p.story.crystalBonus=true;
  loadMap(yard?StoryPrologue.begin(p.story):ids[q.place]);save();hud()
 }
 function lesson(){
  const a=get(),q=current();
  if(!q||!match()||a.status!=='active'||a.count>=q.total)return;
  if(q.goal==='돌'&&!p.skills.rock)return ['skills','스킬창 → 돌 던지기 → 1 SP 투자'];
  if(q.goal==='돌'&&window.LeafHotbar?.needsSlot('rock'))return ['skills','퀵슬롯 배치 → 빈 키를 선택하세요'];
  if(q.id==='farm'&&!a.hoe)return ['inventory','인벤토리 → 장비 → 호미 더블 클릭'];
  if(q.id==='veronTrade'&&a.count===2)return ['inventory','장비 탭 → 방금 산 밀짚모자 더블 클릭'];
  if(q.id==='knife')return ['inventory','장비 탭 → 무쇠 단검 더블 클릭'];
  if(q.id==='gear')return ['inventory','무기에 마우스를 올려 비교 → 공격력이 높은 쪽 더블 클릭'];
  if(q.id==='stat')return ['equipment','장비 · 스탯 창 열고 닫기'];
  if(q.id==='miaMana'&&a.count===1)return ['inventory','소비 탭 → 마나 물약 더블 클릭'];
  if(q.id==='heal')return ['inventory','가방 → 소비 → 물약 사용'];
 }
 function wearKnife(uid){
  const a=get(),training=a?.id==='knife'&&a.status==='active'&&!a.count;
  if(training&&(!match()||uid!==a.knifeUid))return false;
  if(!StoryLedger.wear(p,activeCharacterSlot,uid,training))return false;
  if(training)progress();else{save();hud()}
  return true;
 }
 function practice(id,uid){
  if(chapter()){
   if(id==='stat'&&get().id==='stat'&&lesson())LeafChapter.record('stats','close');
   if(id==='gear'&&get().id==='gear'&&uid&&get().blades?.[1]===uid&&p.gear.equipped.blade===uid){
    LeafChapter.record('gear','equip');
   }
   return;
  }
  if(!lesson()||get().id!==id)return;
  if(id==='farm'){get().hoe=true;save();hud();harvestSound('farm',0)}
  else if(id==='stat')progress()
  else if(id==='gear'){
   const a=get();
   if(!uid||p.gear?.equipped?.blade!==uid||!a.blades?.includes(uid))return;
   if(uid!==a.blades[1])return hint('다른 무기의 공격력도 확인해 보세요.');
   if(p.gear.inventory.some(r=>r.uid===uid&&!r.pending&&r.itemId==='steel_hunting_knife'))progress();
  }
 }
 function target(){
  if(forestEnd())return null;
  if(chapter())return null;
  let a=get(),q=current();
  if(!match()||a.status!=='active'||a.count>=q.total||q.id==='meal'||q.id==='veronTrade'||q.id==='miaMana'||lesson()||['처치','돌','물약','레벨'].includes(q.goal))return null;
  if(q.id==='flower')return flowerPath[closestBloom(a)]?.slice()??null;
  return q.goal==='열매'?[758,457]:[690+a.count*90,GROUND]
 }
 // Use field coordinates and save IDs directly so pickups never leave stale pins.
 function minimapCollectibles(){
  const points=window.LeafErrands?.letters()||[];
  for(const d of pickups)if(d.type==='quest'&&!d.flight&&d.map===p.map&&d.slot===activeCharacterSlot){
   points.push([d.x,d.y,d.value,window.LeafHarvest?.nameOf(d.value)||window.LeafHarvestErrands?.nameOf(d.value)||window.LeafQuestItems?.nameOf?.(d.value)||'퀘스트 아이템',questArt[d.value]]);
  }
  const hint=window.LeafHarvest?.guidance?.();
  if(hint){
   if(hint.length&&hint[0]!=='pickup')points.push([hint[2],GROUND,null,hint[1]]);
   return points;
  }
  if(chapter()){
   const [x,y,key,label,portal]=LeafChapter.focus();
   if(!portal&&Number.isFinite(x)&&Number.isFinite(y))points.push([x,y,null,label]);
   return points;
  }
  const a=get(),q=current();
  if(!q||!match()||a.huntTrip||a.status!=='active'||a.count>=q.total)return points;
  const add=(x,y)=>points.push([x,y,q.itemId||q.id,q.goal,q.image]);
  if(q.id==='flower'){
   const cut=blooms(a);
   flowerPath.forEach(([x,y],i)=>{if(!cut.includes(i))add(x,y)});
  }else if(q.id==='farm'){
   for(let i=a.count;i<q.total;i++)add(690+i*90,GROUND);
  }else{
   const pt=target();
   if(pt)add(pt[0],pt[1]);
  }
  return points;
 }
 // Warm each mono sample silently on first use, then reuse it for that context.
 const harvestSound=(()=>{
  let context;
  const buffers=new Map();
  const rates={farm:[1,.96,1.04,.985,1.09],fruit:[1],flower:[1,1.122462,1.259921,1.498307,1.681793]};
  function pick(ac,fruit){
   const {sin,exp,PI,imul,min}=Math,tau=2*PI,rate=24000;
   const b=ac.createBuffer(1,fruit?7680:17280,rate),data=b.getChannelData(0);
   let seed=fruit?721:487,low=0,mid=0;
   for(let i=0;i<data.length;i++){
    const t=i/rate;
    seed=(imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    low+=.14*(noise-low);mid+=.69*(noise-mid);
    const rustle=(mid-low)*sin(PI*min(1,t/(fruit ? .16 : .22)))**2;
    let v;
    if(fruit){
     // Two tiny stem cracks followed by the rounded pluck of the berry.
     v=.071*rustle+.14*noise*exp(-155*t);
     const u=t-.026;
     if(u>0){
      const a=1-exp(-1200*u);
      v+=a*(.16*noise*exp(-228*u)+.235*exp(-30*u)*sin(tau*(332*u+5*(1-exp(-90*u)))));
      v+=a*.113*exp(-19*u)*sin(tau*493.88*u);
     }
    }else{
     // Petal swish and three staggered bell partials. The five flowers form a pentatonic phrase.
     v=.067*rustle*(1+.32*sin(tau*21*t));
     const u=t-.036,w=t-.128;
     if(u>0)v+=(1-exp(-175*u))*(.116*sin(tau*783.99*u)*exp(-6.8*u)+.043*sin(tau*1582*u)*exp(-14*u));
     if(w>0)v+=.071*(1-exp(-118*w))*sin(tau*1174.66*w)*exp(-9*w);
    }
    data[i]=v*min(1,i/12,(data.length-1-i)/540);
   }
   return b;
  }
  function build(ac){
   const {sin,cos,exp,min,imul}=Math;
   const rate=24000,b=ac.createBuffer(1,rate*.38,rate),data=b.getChannelData(0);
   let seed=3917,low=0,mid=0,phase=0;
   const tau=2*Math.PI;
   for(let i=0;i<data.length;i++){
    const t=i/rate;
    seed=(imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    low+=.09*(noise-low);mid+=.58*(noise-mid);
    // A short soil scrape, then the root releases and its leaves flutter.
    const dirt=sin(Math.PI*min(1,t/.128))**2;
    let v=(mid-low)*dirt*(.13+.042*sin(tau*47*t)+.03*sin(tau*89*t));
    v+=.10*sin(tau*157*t)*exp(-48*t);
    const u=t-.083;
    if(u>=0){
     phase+=tau*(285+420*(1-exp(-54*u)))/rate;
     const attack=1-exp(-700*u);
     v+=attack*(.25*sin(phase)+.055*sin(2*phase))*exp(-32*u);
     v+=attack*.16*sin(tau*178*u)*exp(-42*u);
     v+=(noise-mid)*(.045+.027*cos(tau*23*u))*sin(Math.PI*min(1,u/.245))**2;
    }
    data[i]=v*min(1,(data.length-1-i)/320);
   }
   return b;
  }
  return function harvest(id,count){
   try{
    const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
    if(!bus?.ac||!bus.out)return;
    const ac=bus.ac;
    if(ac!==context){buffers.clear();context=ac}
    if(!buffers.has(id))buffers.set(id,id==='farm'?build(ac):pick(ac,id==='fruit'));
    if(!count||ac.state!=='running'||globalThis.document?.hidden||bus.out.gain?.value===0)return;
    const source=ac.createBufferSource();
    source.buffer=buffers.get(id);
    source.playbackRate.value=rates[id][count-1]??1;
    source.connect(bus.out);source.onended=()=>source.disconnect();source.start();
   }catch{ /* Audio availability must never block quest progress. */ }
  };
 })();
 function progress(xp=0){
  if(!match()||get().status!=='active'||get().count>=current().total)return;
  const a=get();
  a.count++;if(xp)gainXP(xp);else save();hud();
  if((a.id==='farm'&&a.hoe)||a.id==='fruit'||a.id==='flower')harvestSound(a.id,a.count);
 }
 function lootName(item){
  const first=window.LeafFirstJob?.get(item.itemId);
  if(first)return first.name;
  const i=window.LeafEquipment.allIds.indexOf(item.itemId),parts=window.PrologueParts;
  return [parts?.slots,parts?.campSlots,parts?.huntSlots][Math.floor(i/7)]?.[i%7]?.name??'장비';
 }
 // Ground rewards belong to one map and character. Flying icons are not
 // eligible for a second pickup, even when the key stays down.
 let pickups=[],pickupQueued=false,reach=0;
 const tossTime=.45,flightTime=.23;
 // One gesture for a whole handful. Keep the feet anchored and leave combat poses alone.
 function pickupPose(g){
  if(!reach||p.vx||p.vy||p.hp<=0||(typeof StoryEvents!=='undefined'&&StoryEvents.art()))return;
  const bend=Math.sin(Math.PI*reach/flightTime);
  g.translate(p.x,p.y);g.rotate((p.dir||1)*bend*.14);g.scale(1,1-.09*bend);g.translate(-p.x,-p.y);
 }
 // Preload the shared cutouts before the first kill. No frame-time masking.
 const questArt={};
 let dropArt;
 function prepareDropArt(){
  if(dropArt||typeof Image==='undefined')return;
  const img=dropArt=new Image();
  img.onerror=()=>{if(dropArt===img)dropArt=null};
  img.src='gear/drops.webp';
 }
 function announceXP(xp){
  if(xp>0)window.LeafHuntLog?.push('경험치 '+xp+([2,4,5,9].includes(xp%10)?'를':'을')+' 획득하였습니다.');
 }
 function itemNotice(name){
  const last=name.charCodeAt(name.length-1)-0xac00;
  return name+(last>=0&&last<11172&&last%28?'을':'를')+' 획득하였습니다.';
 }
 function scatter(m,loot){
  if(!loot)return;
  const firstDrop=pickups.length;
  if(m.finaleBoss&&!m.finaleRematch&&!m.deep&&loot.first?.length){
   const chapter=MAPS[p.map]?.finale?.chapter;
   if(chapter===p.story?.journal?.finale?.chapter)StoryLedger.keepTrophy?.(p,activeCharacterSlot,chapter,loot.first[0]);
  }
  const add=(type,value,offset,tile)=>{
   const x=m.x,y=m.base??m.y??GROUND;
   const expeditionOwner=(m.finaleBoss||m.finale&&MAPS[p.map]?.finale)&&(type==='gear'||type==='coin')?p:null;
   pickups.push({type,value,offset,tile,x,y:y-15,ox:x,oy:y,age:0,flight:0,slot:activeCharacterSlot,map:p.map,expeditionOwner,bossGear:!!m.finaleBoss&&type==='gear'});
  };
  // The gate material has its own roll, including on a main quest cog drop.
  const shadow=window.LeafHarvestErrands?.roll(m);
  if(shadow){
   questArt[shadow]??=LeafHarvestErrands.art(shadow);
   add('quest',shadow,-84);
  }
  const sideItem=window.LeafHarvest?.roll(m)||window.LeafMilly?.roll(m)||window.LeafErrands?.roll(m);
  if(sideItem)loot={...loot,quest:sideItem};
  const questDrop=loot.quest&&pickups.filter(d=>d.type==='quest'&&d.value===loot.quest).length<(sideItem?5:10);
  if(questDrop){
   add('quest',loot.quest,80);
   if(window.LeafHarvest?.nameOf(loot.quest))questArt[loot.quest]=LeafHarvest.art(loot.quest);
   else if(!questArt[loot.quest]&&typeof Image!=='undefined'){
    const img=questArt[loot.quest]=new Image();img.src='gear/quest/'+loot.quest+'.webp';
   }
  }
  if(loot.coins)add('coin',loot.coins,-42);
  const material=window.LeafMaterials?.forMonster(m.monsterId);
  const hasMaterial=!loot.pantsOnly&&material&&Math.random()<(loot.miscChance??.4);
  if(hasMaterial)add('misc',material.id,40);
  // Reserve space for coins and materials when multiple pieces drop together.
  let left=shadow?3:loot.coins?2:1,right=sideItem&&questDrop?3:hasMaterial?2:1;
  for(const [i,item] of (loot.first||[]).entries()){
   const def=window.LeafFirstJob.get(item.itemId);
   const offset=!i?0:left<=right?-42*left++:42*right++;
   add('gear',item,offset,7*((item.lines||window.LeafFirstJob.plan(def).rank)-1));
  }
  if(loot.item){
   prepareDropArt();
   add('gear',loot.item,0,window.LeafEquipment.allIds.indexOf(loot.item.itemId));
  }
  if(loot.extra){
   prepareDropArt();
   add('gear',loot.extra,loot.item?(loot.coins?84:42):0,window.LeafEquipment.allIds.indexOf(loot.extra.itemId));
  }
  window.LeafRoads?.noteSpoils?.(m,pickups,firstDrop);
  // Move the whole group inland at either edge. Clamping each icon
  // independently piles the coin, quest item and equipment on one pixel.
  if(firstDrop===pickups.length||m.base==null||m.base===GROUND)return;
  const map=MAPS[p.map];
  if(!map?.finale&&!map?.journey?.hunt&&!map?.harvest)return;
  const home=m.home??m.x;
  const ledge=map.platforms.find(b=>b.y===m.base&&b.x<=home&&home<=b.x+b.w);
  if(!ledge)return;
  const leftEdge=ledge.x+18-m.x,rightEdge=ledge.x+ledge.w-18-m.x;
  let lo=Infinity,hi=-Infinity;
  for(let i=firstDrop;i<pickups.length;i++){
   lo=Math.min(lo,pickups[i].offset);hi=Math.max(hi,pickups[i].offset);
  }
  if(lo>=leftEdge&&hi<=rightEdge)return;
  const width=Math.min(hi-lo,rightEdge-leftEdge);
  const start=Math.max(leftEdge,Math.min(lo,rightEdge-width));
  for(let i=firstDrop;i<pickups.length;i++){
   const d=pickups[i];
   d.offset=start+(hi===lo?0:(d.offset-lo)*width/(hi-lo));
  }
 }
 const nearDrop=(d,floor=d.oy)=>Math.abs(p.x-d.x)<=112+(window.LeafFirstJob?.stat(p,"radius")||0)&&Math.abs(p.y-floor)<=58;
 function pickup(){
  pickupQueued=true;
  // Two inputs (pickup, then return) can arrive before the next simulation frame.
  for(const d of pickups){
   if(d.expeditionOwner===p&&d.slot===activeCharacterSlot&&d.map===p.map&&!d.flight&&nearDrop(d))d.requested=true;
  }
 }
 function keeperLoot(){
  const gear=pickups.find(d=>d.bossGear&&d.expeditionOwner===p&&d.slot===activeCharacterSlot&&
   d.map===p.map&&!d.requested&&!d.flight);
  if(!gear)return;
  const key=control('pickup'),reach=nearDrop(gear);
  const label=key==='미지정'?'설정에서 줍기 키 지정':reach?'수호자 장비 줍기':'수호자 장비 가까이 이동';
  return [reach?'pickup':gear.x<p.x?'left':'right',label,gear.x,gear.oy-135,'',true];
 }
 function firstPickup(){
  const a=get();
  if(a?.id!=='grass'||a.pickupTaught)return;
  const first=pickups.find(v=>v.slot===activeCharacterSlot&&v.map===p.map);
  if(!first)return;
  // Coins are added first. Prefer an item from that same drop, never a later kill.
  return pickups.find(v=>v.type!=='coin'&&v.age===first.age&&v.ox===first.ox&&v.oy===first.oy)??first;
 }
 function pickupGuide(){
  const first=firstPickup();
  if(first){
   if(first.flight)return;
   const key=control('pickup');
   const label=key==='미지정'?'키 설정에서 줍기를 등록하세요':
    (nearDrop(first)?'':'가까이 가서 ')+key+'키로 주워 보세요';
   return ['pickup',label,first.x,first.y-(first.type==='gear'?24:18),'',true,'hand'];
  }
  if(get()?.id==='grass'&&get().pickupTaught)return;
  const d=pickups.find(v=>!v.flight&&nearDrop(v));
  if(d&&bindings.pickup)return ['pickup','주변 전리품 줍기'];
  const gear=pickups.find(v=>!v.flight&&v.type==='gear');
  if(gear&&(get()?.huntTrip||['grass','stone','boss'].includes(current()?.id)))
   return [gear.x<p.x?'left':'right','떨어진 장비 가까이 이동',gear.x,gear.oy-45];
 }
 function credit(d){
  if(d.type==='quest'){
   if(window.LeafHarvestErrands?.nameOf(d.value))return LeafHarvestErrands.collect(d.value)?itemNotice(LeafHarvestErrands.nameOf(d.value)):'';
   if(window.LeafHarvest?.nameOf(d.value))return LeafHarvest.collect(d.value)?itemNotice(LeafHarvest.nameOf(d.value)):'';
   if(window.LeafErrands?.nameOf(d.value))return LeafErrands.collect(d.value)?itemNotice(LeafErrands.nameOf(d.value)):'';
   if(window.LeafMilly?.nameOf(d.value))return LeafMilly.collect(d.value)?itemNotice(LeafMilly.nameOf(d.value)):'';
   if(chapter()&&LeafChapter.record('collect',d.value)){
    if(!LeafChapter.spawnInfo())mobs=mobs.filter(m=>m.source!=='story');
    return itemNotice(d.value==='mushroom_cap'?'버섯갓':'수정 파편');
   }
   return '';
  }
  if(d.type==='coin'){
   p.coins=(p.coins??0)+d.value;
   return '코인 '+d.value+'원을 획득하였습니다.';
  }
  if(d.type==='misc'){
   const item=window.LeafMaterials?.get(d.value);
   if(!item)return;
   const bag=get().materials??={};
   bag[item.id]=(bag[item.id]??0)+1;
   return itemNotice(item.name);
  }
  const known=p.gear?.collection?.includes(d.value.itemId)===true;
  const item=StoryLedger.collectGear(p,activeCharacterSlot,d.value);
  if(!item)return;
  const name=(d.value.lines?'['+window.LeafEquipment.gradeNames[d.value.lines-1]+'] ':'')+lootName(item);
  d.soundTile=d.value.lines?(d.value.lines-1)*7:d.tile;
  if(item.pending)return name+' · 가방이 가득 차 수령 대기 중입니다.';
  d.unique=!!window.LeafFirstJob?.get(item.itemId)?.chapter;
  if(d.unique)return (known?'✦ 보스 고유 장비 · ':'✦ NEW · 고유 장비 등록 · ')+name;
  return window.LeafLootFX?.notice(name,!known)??itemNotice(name);
 }
 // Both renderers use the same tap/hold rules. Only time after landing counts as flight.
 function fly(d,pressed,dt,native=false){
  const landing=native ? .28 : tossTime;
  let travel=dt;
  if(!d.flight){
   if(pressed&&nearDrop(d,native?d.y:d.oy))d.requested=true;
   if(!d.requested||d.age<=landing)return false;
   travel=Math.min(dt,d.age-landing);
   d.requested=false;d.fromX=d.x;d.fromY=native?d.y-8:d.y;
   reach=Math.max(0,flightTime-travel);
  }
  d.flight=Math.min(1,(d.flight||0)+travel/flightTime);
  const t=d.flight*d.flight;
  const handX=native?p.x:p.x+12*(p.dir||1),handY=native?37:52;
  d.x=d.fromX+(handX-d.fromX)*t;
  d.y=d.fromY+(p.y-handY-d.fromY)*t-22*Math.sin(Math.PI*d.flight);
  return d.flight===1;
 }
 // The original training fields combine aging with automatic collection in collectDrops.
 // Advance their sprites every frame but let that routine settle only manual arrivals.
 function tickDrops(dt,pressed){
  let arrived=false;
  for(const d of drops){
   d.age+=dt;
   if(fly(d,pressed,dt,true))arrived=true;
   if(d.flight)d.homing=true;
  }
  if(!arrived)return false;
  const waiting=drops.filter(d=>d.flight!==1);
  drops=drops.filter(d=>d.flight===1);
  const count=drops.length;
  try{collectDrops(0);return drops.length<count}finally{drops=waiting.concat(drops)}
 }
 function collectField(dt){
  if(MAPS[p.map]?.spring)window.LeafSprings?.tick();
  const pressed=pickupQueued||(typeof keys!=='undefined'&&keys.has(bindings.pickup));
  pickupQueued=false;
  reach=Math.max(0,reach-dt);
  const nativePickup=typeof drops!=='undefined'&&drops.length&&tickDrops(dt,pressed);
  if(!pickups.length&&!nativePickup)return;
  let dirty=false,bestGear;
  pickups=pickups.filter(d=>{
   if(d.map!==p.map||d.slot!==activeCharacterSlot)return false;
   if(d.type==='quest'&&window.LeafHarvestErrands?.nameOf(d.value)&&!LeafHarvestErrands.needed(d.value))return false;
   if(d.type==='quest'&&window.LeafHarvest?.nameOf(d.value)&&!LeafHarvest.needed(d.value))return false;
   if(d.type==='quest'&&window.LeafErrands?.nameOf(d.value)&&!LeafErrands.needed(d.value))return false;
   if(d.type==='quest'&&window.LeafMilly?.nameOf(d.value)&&!LeafMilly.needed(d.value))return false;
   d.age+=dt;
   if(!d.flight){
    const gear=d.type==='gear',u=Math.min(1,d.age/tossTime);
    d.x=d.ox+u*d.offset;
    d.y=d.oy-(gear?27:15)-Math.sin(u*Math.PI)*(gear?66:41)+Math.sin(d.age*5)*2;
   }
   if(!fly(d,pressed,dt))return true;
   const notice=credit(d);
   if(notice==='')return false;
   if(!notice){d.flight=0;return true}
   if(get()?.id==='grass')get().pickupTaught=true;
   // Only settled equipment gets a tier chime. Unique drops take priority.
   if(d.unique!==undefined&&(!bestGear||d.unique||!bestGear.unique&&d.soundTile>bestGear.soundTile))bestGear=d;
   dirty=true;window.LeafHuntLog?.push(notice);
   return false;
  });
  if(dirty){save();hud()}
  if(dirty||nativePickup)window.LeafLootFX?.pickup?.(bestGear?.soundTile,bestGear?.unique);
 }
 function drawField(){
  for(const d of pickups){
   const {x,y,type,tile,age,flight}=d;
   if(x<cam-100||x>cam+W+100)continue;
   if(flight){
    ctx.save();ctx.translate(x,y);
    const k=1-flight*flight;ctx.scale(k,k);ctx.translate(-x,-y);
   }
   if(type==='coin')drawDroppedCoin(x,y,age,!!flight);
   else if(type==='quest'){
    const img=questArt[d.value];
    if(img?.naturalWidth||img?.getContext)ctx.drawImage(img,x-17,y-17,34,34);
    else text(ctx,'◆',x,y,21,'#afeaff');
   }else if(type==='misc'){
    const img=window.LeafMaterials?.get(d.value)?.image;
    if(img?.naturalWidth)ctx.drawImage(img,Math.round(x)-15,Math.round(y)-15,30,30);
    else if(typeof text==='function')text(ctx,'◆',x,y,18,'#94ebbf');
   }else if(type==='gear'){
    window.LeafLootFX?.draw(ctx,d,typeof text==='function'?text:null);
    const design=window.LeafFirstJob?.get(d.value.itemId);
    if(design)window.LeafFirstJob.draw(ctx,design,Math.round(x)-21,Math.round(y)-21,42);
    else if(dropArt?.naturalWidth&&tile>=0&&tile<21)
     ctx.drawImage(dropArt,tile%7*84,Math.floor(tile/7)*84,84,84,Math.round(x)-21,Math.round(y)-21,42,42);
   }
   if(flight)ctx.restore();
  }
 }
 function killed(m,kind){
  if(m.site&&MAPS[p.map]?.ascent!=null)return AscentHunt.defeat(m);
  if(window.LeafPerfect?.resolveEcho(m))return;
  if(m.mossback&&m.source==='story'&&locations()==='cave'&&get()?.chapter)return StoryCrystal.finish(m);
  if(!get()?.huntTrip&&(chapter()||forestEnd()&&travel()))return LeafChapter.kill(m,kind);
  if(get()?.huntTrip){
   const row=trip();
   if(!row||locations()!==row.scene||!m.storyMob||m.source!=='revisit'||m.alive!==false||!mobs.includes(m))return;
   mobs=mobs.filter(x=>x!==m);
   if(row.boss)window.LeafPerfect?.finish(m);
   const item=StoryLedger.recover(p,activeCharacterSlot,m);
   if(item){
    scatter(m,{item});
    mobs=mobs.filter(x=>x.source!=='revisit');save();hud();
   }else summon(p.x<WORLD/2?WORLD-300:640,row.boss,'revisit');
   return;
  }
  if(!match()||!m.storyMob||m.source!=='story'||!mobs.includes(m))return;
  const q=current(),a=get(),rate=trainingXP[q.id];
  if(a.status==='training'&&rate){
   if(m.alive!==false||finishTraining())return;
   mobs=mobs.filter(x=>x!==m);
   announceXP(rate);
   scatter(m,StoryLedger.defeat(p,activeCharacterSlot,m,q,kind));
   gainXP(rate);
   if(!finishTraining()){
    summon(p.x<WORLD/2?WORLD-300:640,false,'story');hud();
   }
   return;
  }
  if(a.status!=='active'||(rate&&m.alive!==false))return;
  if(q.id==='test'){
   if(syncLevelGoal())return;
   // F8 retains quest receipts but resets level. Normal kills still earn XP.
   mobs=mobs.filter(x=>x!==m);
   const loot=StoryLedger.defeat(p,activeCharacterSlot,m,q,kind);
   const kills=a.xpKills??={};
   kills.test=(kills.test||0)+1;
   // Preserve the old 30% training reward without a second report or a kill gate.
   let xp=rate;
   if(kills.test>=70&&!a.crystalBonus&&!a.history?.test){
    a.crystalBonus=true;xp+=Math.round(xpToNextLevel(q.lv)*.30);
   }
   announceXP(xp);scatter(m,loot);gainXP(xp);
   if(!syncLevelGoal())summon(p.x<WORLD/2?WORLD-300:640,false,'story');
   save();hud();return;
  }
  if(q.id==='boss'&&m.storyBoss&&m.source==='story'&&get().count===0){window.LeafPerfect?.finish(m);get().crystalX=m.x;}
  if((q.goal==='처치'&&(q.id!=='grass'||kind==='basic'))||(q.goal==='돌'&&kind==='rock'&&p.skills.rock)){
   const loot=StoryLedger.defeat(p,activeCharacterSlot,m,q,kind);
   const xp=rate&&!a.history?.[q.id]&&a.count<q.total&&a.count>=(a.xpKills?.[q.id]??0)?rate:0;
   if(xp)(a.xpKills??={})[q.id]=a.count+1;
   announceXP(xp);
   scatter(m,loot);
   progress(xp);
  }
  else if(get().count<q.total){
   if((q.id==='grass'||q.id==='stone')&&m.source==='story'&&m.storyMob&&!p.job)
    scatter(m,{pantsOnly:true,item:StoryLedger.fieldGear(p,activeCharacterSlot,q.place)});
   if(q.id==='grass')hint('기본 공격으로 마지막 타격을 해야 해요.');
   if(q.goal==='돌')hint(p.skills.rock?'돌 던지기로 마지막 타격을 해야 해요.':'스킬창에서 돌 던지기를 먼저 배워 주세요.');
  }
  if(q.goal==='돌')p.mp=maxMP();
  mobs=mobs.filter(x=>x!==m);
  // A counter with one kill left must not strand the last target across the map.
  if(rate&&MAPS[p.map].highlands?.patrol){
   if(a.count>=q.total)mobs=mobs.filter(x=>x.source!=='story');
   else summon(p.x,false,'story');
  }else if(get().count+mobs.filter(x=>x.storyMob&&x.source==='story'&&x.alive).length<q.total)
   summon(p.x<WORLD/2?WORLD-300:640,q.id==='boss','story');
  save()
 }
 // Use the actual quick-slot assignment in saves that predate direct bindings.
 function control(id){
  let code=bindings[id];
  if(typeof controlOnKey==='function'&&(!code||controlOnKey(code)!==id))
   code=Object.values(bindings).find(k=>k&&controlOnKey(k)===id);
  return keyName(code)||({inventory:'인벤토리',pickup:'미지정',talk:'대화',dropThrough:'↓',left:'←',right:'→',jump:'점프'}[id]||'퀵슬롯');
 }
 const goals={meal:'베론에게 도시락 전하기',farm:'호미를 들고 당근 뽑기',grass:'기본 공격으로 풀방울 처치',
  fruit:'발판 위 빨간 열매 따기',stone:'돌 던지기로 풀방울 처치',heal:'가방에서 물약 사용',knife:'무쇠 단검 착용',
  flower:'하얀 별꽃 모으기',ash:'검은 잎 살피기',rage:'풀방울 처치',
  gear:'더 강한 무기 착용',boss:'잠식된 이끼거북 처치'};
 function objective(q=current()){
  if(q.id==='test')return '10레벨 달성하기';
  if(trainingXP[q.id])return (q.place==='mushroom'?'버섯방울':q.place==='crystal'?'수정방울':'풀방울')+' 처치';
  return goals[q.id]||q.goal||q.title;
 }
 function brief(q,mode){
  if(q.id.startsWith('windhaven:')){
   if(q.id===window.LeafWindhaven?.trialId)return q.status==='ready'?'원하는 직업을 고르면 해당 마을행 승선권을 받습니다.':'네 영웅의 전당 · 네 직업으로 한 번씩 적중한 뒤 레온에게 보고';
   if(q.id===window.LeafWindhaven?.levelId)return '10레벨 달성 → 모닥불 야영지의 레온에게 보고';
   if(q.id===window.LeafWindhaven?.backId)return '모닥불 야영지에서 레온과 대화';
   if(q.id!==window.LeafWindhaven?.bossId&&q.objectives?.[0]?.kind==='kill'){
    const o=q.objectives[0],where=q.reportMapId==='camp'?'야영지':'바람결 마을';
    const report=q.reportMapId==='wind'?'레온':where+' 레온';
    return o.label+' × '+o.total+' → '+report+'에게 보고　·　Lv.'+q.level+' 기준 사냥 45% + 보고 30%';
   }
   if(q.giverMapId==='camp'&&q.objectives?.[0]?.kind==='kill'){
    const o=q.objectives[0];
    const report=q.reportMapId==='windhaven'?'바람결 마을':'야영지';
    return o.label+' × '+o.total+' → '+report+' 레온에게 보고　·　'+LeafChapter.reward(LeafChapter.number()-1).xp+' EXP';
   }
   if(q.id===window.LeafWindhaven?.optionId)return '보든에게서 강철 사냥칼 새 옵션 적용 (뽑기 6코인) → 레온에게 보고';
   if(q.id===window.LeafWindhaven?.smithId)return '보든에게서 강철 사냥칼 +1 강화 (6코인) → 레온에게 보고';
   if(q.id===window.LeafWindhaven?.forgeId)return 'Lv.5 강철 사냥칼 × 1　·　일반 등급　·　고유 공격력 +8';
   if(q.id==='windhaven:training-04')return q.objectives[0].label+' 후 레온과 대화';
   const r=LeafChapter.reward(LeafChapter.number()-1);
   return q.objectives.map(o=>o.label+(o.total>1?' × '+o.total:'')).join(' · ')+'　'+r.xp+' EXP · '+r.coins+' 코인';
  }
  if(q.id==='miaMana'&&mode==='offer')return '미아에게 마나 물약 1병 구매 (10코인) → 직접 마시기';
  if(q.id==='veronTrade'&&mode==='offer')return '바지 한 벌 판매 → 밀짚모자 구매 → 장착';
  if(q.id==='grass'&&mode==='offer')return '기본 공격 '+(bindings.basic?control('basic'):'X')+' · 퀵슬롯 확인 · 풀방울 5마리';
  if(mode==='guide')return instruction();
  if(q.id==='test'&&mode==='offer')return objective(q);
  if(q.id==='try'&&mode==='offer')return '1~4 직업 변경 · X 기본 공격 · A/S 기술 · Enter 직업 비교';
  if(!['offer','report'].includes(mode)||(!q.total&&q.id!=='meal')||(q.id==='flower'&&mode==='report'))return '';
  if(['ash','rage'].includes(q.id))return '';
  const prize=reward(q),paid=get()?.history?.[q.id];
  const goal=mode==='report'?'목표 달성':objective(q)+(q.total>1?' × '+q.total:'');
  return goal+(paid?' · 보상 수령 완료':(prize.xp?'  ·  '+prize.xp+' EXP':'')+'  ·  '+prize.coins+' 코인');
 }
 function npcHelp(q,a){
  const left=q.total-a.count;
  if(a.status==='training')return '이곳에서 조금 더 수련하렴.\n준비가 되면 바로 길을 떠나도 좋다.';
  if(q.id==='test')return '수정방울이 튀어 오를 때 발밑을 잘 보렴.\n움직임이 눈에 익으면 내게 돌아오거라.';
  if(trainingXP[q.id])return '이제 '+left+'마리 남았구나. 검을 써도, 돌을 던져도 좋아.\n다 잡고 나면 내게 돌아오렴.';
  if(q.id==='farm')return !a.hoe?'가방 안을 잘 보렴. 짧은 나무 손잡이가 달린 게 호미란다.':
   '당근이 '+left+'뿌리 더 필요하단다.\n잎이 나온 곳 옆에 호미를 넣고 살살 들어 올리렴.';
  if(q.goal==='돌'){
   if(window.LeafHotbar?.needsSlot('rock'))return '퀵슬롯 배치 → 빈 키를 선택하세요';
   if(!p.skills.rock)return '먼저 돌 던지는 법부터 익혀야지.\n팔에 힘을 빼고 손목으로 던져 봐.';
   return (q.id==='stone'?'돌로 마지막 한 방을 맞혀야 해!':'마지막 한 방은 돌로 맞혀라.')+'\n이제 '+left+'마리 남았어.';
  }
  switch(q.id){
   case 'grass':return '풀방울이 '+left+'마리 더 남았구나.\n마지막엔 주먹으로 톡 쳐 주렴.';
   case 'fruit':return '열매 바로 밑에서 폴짝 뛰어 봐!\n가지에 올라서면 손이 닿을 거야.';
   case 'miaMana':return a.count?'인벤토리의 소비 탭에서 마나 물약을 두 번 눌러 보렴.':'내 상점에서 마나 물약을 한 병 사 보렴. 파란 병에 든 거야.';
   case 'heal':return '물약이 조금 쓰지? 한 모금에 넘겨 보렴.\n다 마시면 상처를 다시 봐 줄게.';
   case 'veronTrade':return a.count===2?'인벤토리의 장비 탭에서 방금 산 밀짚모자를 두 번 눌러 보렴.':a.count===1?'구매 탭에서 밀짚모자를 골라 구매하기를 누르렴.':'판매 탭에 언덕에서 얻은 바지 한 벌을 넣고 판매를 누르렴.';
   case 'knife':return '가방에 넣어 준 무쇠 단검을 쥐어 봐라.\n다른 단검 말고 방금 내가 준 거다.';
   case 'gear':return '두 자루를 빛에 비춰 보렴. 어느 쪽 날이 더 곱게 섰지?\n그걸 손에 쥐고 내게 보여 다오.';
   case 'stat':return '숨이 차면 칼끝이 흔들린단다.\n지금 얼마나 더 휘두를 수 있을지 가늠해 봐라.';
   case 'flower':return '@이제 '+left+'송이 남았네. 나뭇가지 위에도 피어 있을까?';
   case 'rage':return '@아직 '+left+'마리나 남았어…';
   case 'ash':return '@저 검은 잎… 조금 더 가까이 가 보자.';
   default:return instruction();
  }
 }
 function talk(){
  if(!started||menuOpen||Story.paused)return;
  if((locations()==='caldeonCity'||locations()==='boriyeoul')&&window.LeafSprings?.interact())return true;
  if(MAPS[p.map]?.caldeon||MAPS[p.map]?.landingJob==='warrior')return LeafHarbor.residentTalk();
  if(MAPS[p.map]?.landingJob)return false;
  if(StoryPrologue.outside())return;
  if(window.LeafSprings?.interact())return;
  if(locations()==='camp'&&window.LeafLife?.fish?.())return true;
  if(chapter()&&LeafChapter.talk())return true;
  if(chapter())return Windhaven.talk();
  if(travel()&&locations()==='windhaven'&&marker()!=null&&Math.abs(marker()-p.x)<=134&&Math.abs(p.y-GROUND)<=20){
   const route=LeafWindhaven.paths?.[get().journal?.windhaven?.destinationJob];
   if(route){
    StoryDialogue.open({id:'harbor-reminder',npc:'레온',npcId:'leon',fieldLines:[
     route.town+'행 승선권은 잘 챙겼니? 성소 바로 왼쪽 길로 가렴. 바람잎 항구에서 만나자.']},'field',()=>{});
    return true;
   }
   const cleared=get().journal?.windhaven?.history?.at(-1)===LeafWindhaven.bossId;
   if(!cleared&&!get().history?.['windhaven:training-08'])return false;
   const line=cleared?LeafChapter.bossGreeting:'천천히 준비하렴. 난 여기서 기다리마.';
   StoryDialogue.open({id:'windhaven-reunion',npc:'레온',npcId:'leon',fieldLines:[line]},'field',()=>{});
   return true;
  }
  if(travel()&&locations()==='camp'&&marker()!=null&&Math.abs(marker()-p.x)<=134&&Math.abs(p.y-GROUND)<=20){
   StoryDialogue.open({id:'camp-leon',npc:'레온',npcId:'leon',fieldLines:['이제 좀 쉬어 두렴. 오늘은 여기까지다.']},'field',()=>{});
   return true;
  }
  if(typeof Windhaven!=='undefined'&&Windhaven.talk())return;
  if(!match()||get().status==='done')return;
  const pt=target();
  if(pt&&Math.abs(p.x-pt[0])<95&&Math.abs(p.y-pt[1])<64){
   if(get().id==='flower'&&(Math.abs(p.y-pt[1])>1||Math.abs(p.vy||0)>1))return hint('발판에 내려선 뒤 별꽃을 따세요.');
   if(get().id==='flower')get().flowers=[...blooms(get()),closestBloom(get())];
   if(['farm','fruit','flower'].includes(get().id))window.LeafFieldPreview?.harvest?.(get().id,pt);
   progress();return
  }
  const npc=marker();
  if(npc==null||Math.abs(p.x-npc)>134||Math.abs(p.y-GROUND)>20)return;
  if(!soloLabel()&&npc!==p.x)p.dir=Math.sign(npc-p.x);
  converse()
 }
 // Wait for the field loader to release input. No interaction marker or accept prompt.
 function autoRage(){
  const a=get(),hero=p,slot=activeCharacterSlot;
  if(a?.id!=='rage'||!match()||Story.paused||window.leafLoading||menuOpen)return;
  if(a.status==='active'){
   if(!chapter()&&a.count>=current().total)complete();
   return;
  }
  if(a.status!=='ready')return;
  StoryDialogue.open(current(),'auto',()=>{
   if(p!==hero||slot!==activeCharacterSlot||get()!==a||!match()||a.status!=='ready')return;
   if(chapter()){
    if(LeafWindhaven.accept(slot,'windhaven:01','player'))LeafChapter.tick();
   }else{accept(true);a.count=current().total;complete()}
  });
 }
 function converse(replay=false){
  if(chapter()){return replay?LeafChapter.replay():LeafChapter.talk()}
  const a=get(),q=current();
  if(!match()||a.status==='done')return;
  const hero=p,slot=activeCharacterSlot;
  const handoff=delivering()&&!replay;
  const mode=replay?'replay':a.status==='training'?'guide':a.status==='ready'?'offer':handoff||a.count>=q.total?'report':'guide';
  const card=handoff?{...q,npc:'베론'}:q.id==='stone'&&mode==='offer'?{...q,onDemonstration(){
   if(p===hero&&activeCharacterSlot===slot&&get()===a)robinLesson();
  }}:q;
  StoryDialogue.open(card,mode,()=>{
   if(replay||mode==='guide'||p!==hero||activeCharacterSlot!==slot||get()!==a||!match())return;
   if(mode==='offer'){
    if(q.id==='try'&&!p.job)return StoryTrial.open();
    accept(true);
    if(a.status!=='active')return;
    if(q.total===0)complete();
   }else if(mode==='report'){
    if(handoff)a.count=q.total;
    complete();
   }
   if(p.story?.raidEnd)StoryRaid.tick();
   if(p.story?.actorCue)StoryActors.tick();
  },mode==='guide'?npcHelp(q,a):instruction())
 }
 // Optional, per-character follow-up while still in Duncan's village.
 function codexLesson(){
  const a=get();
  return !!a?.codexPending&&a.id==='flower'&&a.status==='ready'&&p.map===ids.village;
 }
 function viewedCodex(){
  if(!codexLesson())return;
  delete p.story.codexPending;
  save();hud();
 }
 function instruction(){
  const harvest=window.LeafHarvest?.instruction?.();
  if(harvest!=null)return harvest;
  if(MAPS[p.map]?.localLinks){
   const edge=localPortals()[0];
   return edge?MAPS[ids[edge.to]].name+' · '+(edge.dir<0?'왼쪽':'오른쪽')+' 포탈에서 '+control('dropThrough'):'';
  }
  if(codexLesson())return (bindings.codex?keyName(bindings.codex)+' 키로 도감 열기':'도감 버튼 누르기')+' → 장비 도감 선택';
  if(forestEnd())return travel()?LeafChapter.instruction():'';
  if(chapter()){return LeafChapter.instruction()}
  const a=get(),q=current();
  if(StoryPrologue.outside())return '엘리나의 집에 들어가기';
  if(MAPS[p.map]?.yard)return '목적지 · '+MAPS[ids[ElinaYard.door.to]].name;
  if(a.huntTrip)return (trip()?'도감 사냥':'사냥 종료')+' · 왼쪽 포탈로 야영지 복귀';
  if(a.raidEnd==='farewell'&&locations()==='fire')return '잠시 후 이야기가 이어집니다.';
  if(a.status==='done'||!match()){
   const dest=MAPS[exit()]?.name||MAPS[destination()]?.name||'네 영웅의 전당';
   // The two-exit fields have one gate at each end. Keep the village and grove hints by name.
   const links=localPortals();
   if(links.length&&links.length!==2)return dest+' 포탈에서 '+control('dropThrough');
   return dest+' · '+(MAPS[p.map]?.interior?'오른쪽 문':portalX()<WORLD/2?'왼쪽 포탈':'오른쪽 포탈')+'에서 '+control('dropThrough');
  }
  if(delivering())return objective(q)+' · '+control('talk');
  if(q.id==='rage'&&(a.status==='ready'||a.count>=q.total))return '';
  if(a.status==='training')return trainingHint();
  const step=lesson();if(step)return control(step[0])+' · '+step[1];
  const point=q.id==='flower'?null:target();
  if(point&&point[1]-p.y>=64)return control('dropThrough')+' · '+q.goal+' 위치로 내려가기';
  if(a.status==='ready'||a.count>=q.total){
   const action=soloLabel()||q.npc+(a.status==='ready'?' 만나기':'에게 보고');
   return action+' · '+control('talk');
  }
  if(q.id==='test')return objective(q);
  if(q.id==='miaMana')return '미아의 잡화상점 · '+control('talk')+' → 마나 물약 1병 구매';
  if(q.id==='veronTrade')return '던컨 상점 · '+control('talk')+(a.count===1?' → 구매 탭 → 밀짚모자 구매':' → 판매 탭 → 바지 판매');
  if(q.id==='flower')return '숲과 나무 위에서 별꽃 따기 · '+control('talk')+'  '+a.count+' / '+q.total;
  const key=q.goal==='돌'?'rock':q.goal==='처치'?'basic':'talk';
  return (q.id==='farm'?'당근 뽑기':objective(q))+' · '+control(key)+'  '+a.count+' / '+q.total;
 }
 function finished(){return !!p.job&&forestEnd()}
 // Never reuse a retired map number. Later maps and character saves depend on it.
 function retiredDestination(){
  return window.LeafRoads?.resumeTown?.()??(p.job==='warrior'&&p.story?.journal?.windhaven?.palaceStep>=17?
   ids.caldeonCity:undefined)??ids.windhaven??JOB_GATE;
 }
 function installPaths(maps){
  const base={min:10,range:'Lv.10',skin:2,platforms:[],hp:100,xp:0,touch:0,music:'skyTrial'};
  Object.assign(maps[JOB_GATE],base,{name:'네 영웅의 전당',width:1510,pathHall:true,leafField:SkyTrial.hall});
  const reserved=()=>({retiredFirstJob:true,name:'',min:0,platforms:[]});
  for(let i=0;i<maps.length;i++){
   const m=maps[i];
   if(m?.room&&['warrior','mage','archer','fighter'].includes(m.job)){
    if(typeof ROUTES!=='undefined'&&ROUTES[m.job]===i)delete ROUTES[m.job];
    maps[i]=reserved();
   }
  }
  maps.push(reserved());
  if(typeof Windhaven!=='undefined'){Windhaven.install(maps,ids,JOB_GATE);window.LeafChapter?.bind()}
 }
 function routeBoard(map){
  if(!map.pathHall)return false;
  const down=keyName(bindings.dropThrough)||'↓',talk=keyName(bindings.talk)||'대화';
  const title=map.name,step=1,trial=window.LeafChapter?.current();
  const count=trial?.id===window.LeafWindhaven?.trialId&&trial?trial.objectives.filter(o=>o.count).length:0;
  const guide=(p.job?'':'석상 앞에서 '+talk+' · 직업 체험 '+count+'/4\n')+'오른쪽 출구에서 '+down+' · 바람결 마을로';
  const b=$('questPanel'),mode='route-'+step;
  b.hidden=false;
  if(b.dataset.ready!==mode){b.dataset.ready=mode;b.open=true}
  $('questTitle').textContent=title;$('count').textContent=count+' / 4';
  $('questText').textContent=guide;
  $('questProgress').max=4;$('questProgress').value=count;
  return true;
 }
 function board(){
  if(window.LeafHarvest?.board?.())return;
  if(forestEnd()){
   const b=$('questPanel'),q=window.LeafChapter?.capitalTask?.();
   b.hidden=q?.status!=='active'&&q?.status!=='ready';
   if(!b.hidden){
    if(b.dataset.ready!=='story')b.open=true;
    b.dataset.ready='story';const goal=q.objectives.length===1?q.objectives[0]:{
     label:q.objectives.map(o=>o.label+' '+o.count+'/'+o.total).join(' · '),
     count:q.objectives.reduce((v,o)=>v+o.count,0),total:q.objectives.reduce((v,o)=>v+o.total,0)
    };
    $('questTitle').textContent=q.title;$('count').textContent=goal.count+' / '+goal.total;
    $('questText').textContent=q.status==='ready'?q.npc+'에게 보고하기':goal.label;$('questProgress').max=goal.total;$('questProgress').value=goal.count;
   }
   return;
  }
  if(chapter()){const b=$('questPanel'),q=LeafChapter.current();
   b.hidden=false;b.dataset.ready='story';$('questTitle').textContent=q.title;$('count').textContent=LeafChapter.number()+' / '+LeafChapter.total;
   $('questText').textContent=instruction();$('questProgress').max=LeafChapter.total;$('questProgress').value=LeafChapter.number()-1;return}
  const b=$('questPanel'),q=current();b.hidden=!q;if(!q)return;
  if(b.dataset.ready!=='story'){b.open=true;b.dataset.ready='story'}
  $('questTitle').textContent=get().huntTrip?'장비 도감 사냥':get().status==='training'?'레온의 자유 수련':q.title;$('count').textContent=get().status==='done'?'완료':(stages.indexOf(q)+1)+' / '+stages.length;
  $('questText').textContent=instruction();
  $('questProgress').max=stages.length;
  $('questProgress').value=finished()?stages.length:stages.indexOf(q)+Number(get().status==='training')
 }
 // Stage "ready" is an offer, whereas journal "ready" is a completed objective.
 function npcQuestState(x){
  if(x==null||x!==marker()||soloLabel())return null;
  if(chapter()){
   const quest=LeafChapter.current(),status=quest?.status;
   if(['camp','windhaven_smith'].includes(quest?.targetNpcId))return null;
   if(status==='ready'&&quest.reportMapId&&quest.reportMapId!==locations())return null;
   return status==='available'?'offer':status==='ready'?'report':status==='active'?'active':null;
  }
  const a=get(),q=current();
  if(!q||q.npc==='모험가')return null;
  if(a.status==='ready')return 'offer';
  if(a.status==='active')return delivering()||a.count>=q.total?'report':'active';
  return null;
 }
 // Build the outlined glyphs once. Their position follows the nameplate, not the player.
 const questBadges=new Map();
 const stillBadges=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 function questBadge(state){
  if(questBadges.has(state))return questBadges.get(state);
  const tile=document.createElement('canvas');tile.width=tile.height=112;
  const g=tile.getContext('2d');
  g.scale(2,2);g.translate(28,28);g.lineJoin='round';
  const active=state==='active',done=state==='report',side=state==='sideOffer';
  const paint=g.createLinearGradient(0,active?-5:-17,0,active?6:18);
  paint.addColorStop(0,'#ffffee');
  paint.addColorStop(.24,done?'#c7ff8a':active?'#edfbff':side?'#97edff':'#fff570');
  paint.addColorStop(.64,done?'#49ed86':active?'#a9d9ff':side?'#299bff':'#ffce16');
  paint.addColorStop(1,done?'#0a9c59':active?'#6493cd':side?'#1053cf':'#ff8908');
  g.beginPath();
  if(active){
   for(const x of [-13,0,13]){g.moveTo(x+4.5,0);g.arc(x,0,4.5,0,2*Math.PI)}
  }else if(done){
   g.moveTo(-17,0);for(const [x,y] of [[-11,-6],[-4,1],[11,-15],[17,-9],[-4,14]])g.lineTo(x,y);
   g.closePath();
  }else{
   g.moveTo(-6,-17);g.lineTo(6,-17);g.lineTo(4,5);g.lineTo(-4,5);g.closePath();
   g.moveTo(4,14);g.arc(0,14,4,0,2*Math.PI);
  }
  g.shadowColor=done?'#5cff90':active?'#84dfff':side?'#39caff':'#ffbe16';g.shadowBlur=12;
  g.strokeStyle='#351608';g.lineWidth=6;g.stroke();g.shadowBlur=0;
  g.strokeStyle=side?'#65dfff':'#ffb632';g.lineWidth=2;g.stroke();
  g.fillStyle=paint;g.fill();
  g.fillStyle='#fffde2';
  if(active){for(const x of [-13,0,13])g.fillRect(x-2,-3,3,2)}
  else if(done)g.fillRect(9,-11,3,2);
  else{g.fillRect(-4,-15,2,7);g.fillRect(-2,11,3,2)}
  questBadges.set(state,tile);
  return tile;
 }
 function npcQuestMark(g,x,y,state){
  if(!state||StoryDialogue.active()||StoryEvents.active()||window.leafLoading)return;
  const t=stillBadges?.matches?0:performance.now()*.003;
  g.save();g.translate(Math.round(x),Math.round(y-39+2*Math.sin(t)));
  g.drawImage(questBadge(state),-28,-28,56,56);
  for(const side of [-1,1]){
   const size=(state==='active'?3:5)+side*Math.sin(1.7*t);
   g.save();g.translate(side*(state==='offer'?17:20),side*10);
   g.fillStyle=state==='sideOffer'?'#92edff':'#ffea83';g.beginPath();
   g.moveTo(0,-size*1.45);g.lineTo(size*.31,-1);g.lineTo(size,0);g.lineTo(1,1);
   g.lineTo(0,size*1.45);g.lineTo(-1,1);g.lineTo(-size,0);g.lineTo(-1,-1);g.closePath();g.fill();
   g.fillStyle='#fff';g.fillRect(-1,-2,2,4);g.restore();
  }
  g.restore();
 }
 // NPC identity is permanent plain text. Proximity must not create a panel or change the label.
 function npcName(g,label,x,y,color='#fff3c8',quest=null){
  if(quest)npcQuestMark(g,x,y,quest);
  g.save();g.font='600 16px system-ui';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=3;g.lineJoin='round';g.strokeStyle='#182522';g.strokeText?.(label,x,y);
  g.fillStyle=color;g.fillText(label,x,y);g.restore();
 }
 let npcLabel=null;
 // Keep the cave warning away from the name text, in world coordinates.
 function crystalWarningTop(cx,top){
  const box=npcLabel;
  return box&&cx+116>box.left&&cx-116<box.right&&top+36>box.top&&top<box.bottom?top-60:top;
 }
 function scenery(){
  npcLabel=null;
  if(MAPS[p.map].finale)return;
  if(MAPS[p.map].albertArena){
   drawTravelPortal(75,'보리여울 마을','전투 이탈');
   return;
  }
  if(MAPS[p.map].journey)return;
  if(MAPS[p.map].yard){
   const view=StoryCamera.left();
   ElinaYard.garden(ctx,performance.now()*.001,p,view);
   MAPS[p.map].highlands?.garden(ctx,view,W);return;
  }
  const place=locations(),skin=MAPS[p.map].skin,fire=place==='fire',ruin=place==='ruins';
  const {interior,shop,farmArt,hillArt,groveArt,leafField}=MAPS[p.map],field=farmArt||hillArt||groveArt||leafField;
  const ruinsArt=ruin&&MAPS[p.map].villageArt?.clues?MAPS[p.map].villageArt:null;
  if(MAPS[p.map].villageArt){
   // The painted forge and houses are part of the same plate.
   const surface=MAPS[p.map].highlands?.floor(p)??GROUND;
   if(place==='village')MAPS[p.map].villageArt.shadows(ctx,p,marker(),surface);
   else ellipse(ctx,p.x,surface,22,4,'#46281259');
  }else if(farmArt&&MAPS[p.map].highlands)farmArt.shadow(ctx,p,MAPS[p.map].highlands.floor(p));
  else if(place==='cave'&&MAPS[p.map].highlands)WindForest.shadow(ctx,p,GROUND,MAPS[p.map].platforms);
  else if(field)field.shadow(ctx,p,GROUND,MAPS[p.map].platforms);
  else if(interior)interior.shadows(ctx,p,marker(),GROUND);
  else if(place==='camp'&&shop)StoryField.drawShop(ctx,shop,p,cam,W,time);
  else if(['village','farm','fire','ruins'].includes(place)){
   if(shop)StoryField.drawShop(ctx,shop,p,cam,W,time);
   for(let x of shop?[330,1530]:[330,922,1530]){
    const h=ruin?76:177;
    block(ctx,x-155,GROUND-h,310,h,ruin?'#503d40':'#dcb584');
    for(let i=-2;i<=2;i++)block(ctx,x+68*i,GROUND-h,11,h,'#684342');
    if(!ruin)for(let j=0;j<13;j++)block(ctx,x-175+9*j,GROUND-h-8*j,350-18*j,9,j%2?'#9e4941':'#bd6241');
    block(ctx,x-30,GROUND-96,60,96,'#482938');
    for(let a of [-102,62])block(ctx,x+a,GROUND-h+24,43,39,ruin?'#271c24':'#ffdd77');
    if(fire||ruin)StoryRaid.house(x,ruin);
    if(fire)StoryRaid.flames(x);
   }
   if(fire||ruin)block(ctx,cam,0,W,H,fire?'#9b190d47':'#12102369')
  }
  if(ruinsArt){
   ruinsArt.clues(ctx,cam,W,performance.now()*.001,get(),p,GROUND);
  }else if(ruin){
   const leafHere=match()&&current().id==='ash';
   for(const x of [301,446,690,907,1122,1493,1680]){
    if(x===690&&!leafHere)continue;
    if(x===690){
     const t=performance.now()*.002;
     ellipse(ctx,x,GROUND-4,28+3*Math.sin(t),6,'#cf97ff66');
     for(let i=0;i<6;i++){
      const u=(t*.36+i/6)%1;
      ellipse(ctx,x+Math.sin(i*4+u*2)*15,GROUND-8-u*43,1.6,2,'#ffe3ff');
     }
    }
    ctx.save();ctx.translate(x,GROUND-8);ctx.rotate(Math.sin(x)*.6);
    ctx.beginPath();ctx.moveTo(-15,4);ctx.quadraticCurveTo(-7,-11,10,-8);
    ctx.lineTo(7,-3);ctx.lineTo(16,-4);ctx.quadraticCurveTo(5,11,-15,4);
    ctx.fillStyle='#1d112c';ctx.fill();ctx.strokeStyle='#9862af';ctx.lineWidth=1.5;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-18,6);ctx.lineTo(7,-3);ctx.stroke();ctx.restore()
   }
  }
  if(typeof Windhaven!=='undefined'&&(place==='windhaven'||place==='crystal'||MAPS[p.map].spring))
   Windhaven.foreground(ctx,place,StoryCamera.left(),W,performance.now()*.001,exit());
  if(MAPS[p.map].spring&&(typeof Windhaven==='undefined'||Windhaven.canPrompt()))window.LeafSprings?.draw(ctx);
  if(place==='camp')window.LeafLife?.drawFishing?.(ctx);
  if(place==='village'){
   const view=StoryCamera.left();
   for(const resident of villageResidents()){
    const {npcName:name,role,x}=resident;
    StoryActors.sprite(name,x,p.x<x?-1:1);
    if(x>=view-100&&x<=view+W+100)npcName(ctx,name+(role?' · '+role:''),x,GROUND-146,undefined,npcQuestState(x));
   }
  }else if(place==='camp'&&MAPS[p.map].campMerchant&&typeof Windhaven!=='undefined'){
   Windhaven.merchantTag(ctx,MAPS[p.map].campMerchant,StoryCamera.left(),W);
  }
  if(travel()){
   if(!StoryActors.draw()&&marker()!=null){
    const x=marker();
    StoryActors.sprite('레온',x,p.x<x?-1:1);
    npcName(ctx,'레온',x,GROUND-148,undefined,npcQuestState(x));
   }
   if(place!=='windhaven')for(const e of Windhaven.linksFrom(place)){
    if(e.x<cam-100||e.x>cam+W+100||place==='crystal'&&e.to==='cave'&&exit()!==ids.cave)continue;
    if(e.kind==='cityGate'&&StoryDialogue.active())continue;
    if(e.kind==='cityGate'||LeafChapter.open(e)){
     const name=MAPS[Windhaven.indexOf(e.to)].name;
     if(e.bossGate)drawTravelPortal(e.x,'[보스] '+name,'보스방 입장',168,true);
     else drawTravelPortal(e.x,name,'이동',140);
    }
    else if(e.kind!=='cityGate')Windhaven.lockedPortal(ctx,e);
   }
  }else if(place==='village'){
   // Keep Elina beside Mia while waiting for the walk to start, including on reload.
   if(get()?.actorCue==='elinaExit'&&!StoryActors.draw()){
    const x=elinaByMia.x;
    StoryActors.sprite('엘리나',x,-1);
    if(x>=StoryCamera.left()-100&&x<=StoryCamera.left()+W+100)npcName(ctx,'엘리나',x,GROUND-146);
   }
  }else if(StoryActors.draw()){
   // The moving actor replaces the standing quest sprite for this shot.
  }else if(marker()!=null&&soloLabel()){
   if(!StoryDialogue.active()&&(get().status==='ready'||get().count>=current().total)){
    const x=marker(),base=GROUND-(ruinsArt||leafField?86:groveArt?23:0);
    const width=groveArt?286:182;
    round(ctx,x-width/2,base-155,width,33,9,'#182e31ec');
    text(ctx,soloLabel()+' · '+(keyName(bindings.talk)||'대화'),x,base-133,16,'#ffecaa')
   }
  }else if(marker()!=null){
   const npc=delivering()?'베론':current().npc,x=marker();
   StoryActors.sprite(npc,x,p.x<x?-1:1);
   const view=StoryCamera.left();
   if(x>=view&&x<=view+W&&!StoryDialogue.active()&&!StoryEvents.active()){
   ctx.save();
   ctx.translate(0,fire?55:-Math.round(122*((interior?.actorScale??1)-1)));
   const label=npc+(npc==='던컨'&&shop?.target==='duncan'?' · 장비 상점':'');
   const width=Math.max(36,16+label.length*16);
   if(place==='cave')npcLabel={left:x-width/2,right:x+width/2,top:GROUND-158,bottom:GROUND-134};
   npcName(ctx,label,Math.min(view+W-width/2,Math.max(view+width/2,x)),GROUND-146,undefined,npcQuestState(x));ctx.restore()}
  }
  let pt=target();
  if(pt&&groveArt){
   const cut=blooms(get());
   flowerPath.forEach(([x,y],i)=>{
    if(!cut.includes(i)&&x>cam-40&&x<cam+W+40&&(Math.abs(p.x-x)>56||Math.abs(p.y-y)>128))groveArt.mark(ctx,x,y,time)
   });
  }else if(pt&&ruinsArt)ruinsArt.mark(ctx,pt[0],pt[1]);
  else if(pt&&field)field.mark(ctx,pt[0],pt[1],time);
  else if(pt){let [x,y]=pt;if(current().id==='flower'){
   const cy=y-27+Math.sin(time*4)*3;
   for(let k=0;k<5;k++)ellipse(ctx,x+9*Math.sin(k*1.257),cy-9*Math.cos(k*1.257),6,6,'#fffdf3');
   ellipse(ctx,x,cy,5,5,'#ffbf45')
  }else if(current().id!=='ash')ellipse(ctx,x,y-29+Math.sin(time*4)*4,12,14,'#ffcc5d');text(ctx,current().goal,x,y-61,17,'#fffce5')}
  if(localPortals().length){
   for(const e of localPortals()){
    if(e.x<cam-160||e.x>cam+W+160)continue;
    drawTravelPortal(e.x,MAPS[ids[e.to]].name,e.to==='village'?'마을로 돌아가기':'이동',140);
   }
   return;
  }
  if(travel())return;
  const next=exit();
  if(next!=null&&!StoryPrologue.outside()){
   if(place==='windhaven'&&typeof Windhaven!=='undefined'){
    if(!MAPS[p.map].portals.some(e=>Windhaven.indexOf(e.to)===next))
     drawTravelPortal(portalX(),MAPS[next].name,'목표로 복귀',140);
    return;
   }
   if((place==='village'||fire||ruin)&&MAPS[p.map].villageArt&&cam+W>WORLD-226)MAPS[p.map].villageArt.sign(ctx,WORLD-150,p.x);
   if(field&&portalX()>cam-90&&portalX()<cam+W+90)field.sign(ctx,portalX(),p.x);
   if(interior)interior.door(ctx,WORLD-150,MAPS[next].name);
   else drawTravelPortal(portalX(),MAPS[next].name,portalX()<WORLD/2?'돌아가기':'다음 지역',ruinsArt?.portalHeight??leafField?.portalHeight)
  }
 }
 function debug(){
  if(!Story.lines)return;
  ctx.save();ctx.translate(-StoryCamera.left(),StoryCamera.lift());ctx.strokeStyle='#64ffce';ctx.lineWidth=3;
  for(let b of [...platforms,{x:0,y:GROUND,w:WORLD}])ctx.strokeRect(b.x,b.y,b.w,4);
  ctx.strokeStyle='#ffed78';ctx.strokeRect(p.x-18,p.y-100,36,100);
  if(marker()!=null)ctx.strokeRect(marker()-134,GROUND-110,268,110);
  if(MAPS[p.map].yard){
   const {rest,door}=ElinaYard;
   ctx.strokeStyle='#b2ff9e';ctx.strokeRect(rest.left,rest.top,rest.right-rest.left,rest.bottom-rest.top);
   ctx.strokeStyle=door.contains(p)?'#fff1a6':'#7cdfff';
   ctx.strokeRect(door.x-door.rangeX,door.y-door.rangeY,door.rangeX*2,door.rangeY*2);
  }
  for(let m of mobs)if(m.alive)ctx.strokeRect(m.x-26,m.y-65,52,65);
  const shop=MAPS[p.map].shop;
  if(shop){
   ctx.strokeStyle=shopAt()?'#fff6ac':'#78e4ff';
   ctx.strokeRect(shop.x-shop.rangeX,shop.y-shop.rangeY,2*shop.rangeX,2*shop.rangeY);
   text(ctx,shop.name,shop.x,shop.y-235,18,ctx.strokeStyle);
  }
  ctx.restore()
 }
 function jump(id,fromYard=false){
  const stage=window.LeafChapter?.debugStages?.().find(a=>a.id===id);
  const q=stages.find(a=>a.id===id)??stage;
  if(!q||p.job||ids[q.place]==null)return;
  p.story={...state(q),knifeUid:get()?.knifeUid,history:get()?.history??{}};p.level=q.lv;p.xp=0;
  if(p.story.journal)delete p.story.journal.windhaven;
  window.LeafChapter?.debugStart?.(q.id);
  
  p.skills={punch:0,rock:q.lv>=3?1:0,highJump:0};p.stats={};initializeStats();p.hp=maxHP();p.mp=maxMP();
  restoreCharacterQuickbar();
  if(p.story.hotbar){
   if(stage||stages.indexOf(q)>stages.findIndex(x=>x.id==='grass'))window.LeafHotbar?.learn('basic');
   if(p.skills.rock)window.LeafHotbar?.learn('rock');
   if(q.lv>=3)window.LeafHotbar?.learn('potion');
  }
  loadMap(fromYard&&q.id==='dream'?StoryPrologue.begin(p.story):ids[q.place]);
  if(stage&&LeafChapter.number()>3)LeafChapter.debugNear();
  save();hud()
 }
 return {codexLesson,viewedCodex,npcName,npcQuestMark,npcQuestState,autoRage,refreshChapter:populate,scatter,questDrop:key=>pickups.find(d=>d.type==='quest'&&d.value===key&&!d.flight),crystalWarningTop,installPaths,retiredDestination,camera:StoryCamera,flowerPath,minimapCollectibles,drawField,collectField,pickup,pickupPose,pickupGuide,keeperLoot,localPortals,useLocalPortal,portalX,instruction,control,objective,brief,canHunt,revisit,finished,routeBoard,lesson,practice,wearKnife,register,restore,arrive,here,current,match,marker,board,target,start,converse,greet,scenery,debug,destination,exit,talk,accept,complete,killed,summon,stages,scenes,ids,jump,
  trainingHint,soloLabel,restart,reward,shopAt,villageResidents,veronInVillage,monsters:StoryField.monsters,
  healed(){if(match()&&current().goal==='물약')progress()},
  moveNpc(x){npcX=Math.max(135,Math.min(WORLD-165,x));showNpc=true},toggle(){showNpc=!showNpc},
  replay(){converse(true)},paused:false,lines:false,god:false}
})();

// Optional exterior. Registration alone never moves a pre-existing character.
const StoryPrologue=(()=>{
 let site=null;
 function connect({mapId,spawn,door,tree}){
  const map=MAPS[Story.ids[mapId]];
  if(!map||map.storyId!==mapId||mapId==='home')throw Error('외부 맵 ID 확인 필요');
  for(const point of [spawn,door,tree]){
   if(!point||!Number.isFinite(point.x)||point.x<0||point.x>map.width||
      !Number.isFinite(point.y)||point.y<0||point.y>H)throw Error('프롤로그 좌표 확인 필요');
  }
  if(spawn.y!==GROUND||door.y!==GROUND)throw Error('시작점과 문은 평지의 발 좌표로 지정하세요.');
  site={mapId,spawn:{...spawn},door:{...door},tree:{...tree}};
 }
 function begin(a){
  if(!site)return Story.ids.home;
  a.prologue='wake';a.place=site.mapId;
  return Story.ids[site.mapId];
 }
 function outside(){
  return !!site&&p.story?.id==='dream'&&['wake','walk'].includes(p.story.prologue)&&p.map===Story.ids[site.mapId];
 }
 function arrive(){
  if(!outside())return;
  p.x=site.spawn.x;p.y=site.spawn.y;p.dir=site.door.x>=p.x?1:-1;cam=cameraForPlayer();
 }
 function tick(){
  if(!started||window.leafLoading||menuOpen||Story.paused||p.story?.id!=='dream')return;
  const a=p.story;
  if(a.prologue==='inside'&&p.map===Story.ids.home){
   Story.converse();
   if(StoryDialogue.active()){a.prologue='entered';save()}
   return;
  }
  if(!outside()||a.prologue!=='wake'||action||p.vy)return;
  const {spawn,door}=site;
  StoryEvents.play([
   {type:'fade',art:'sleep',opacity:1,ms:1},{type:'focus',x:spawn.x,y:H,zoom:1.38,ms:50},
   {type:'fade',opacity:0,ms:900},{type:'wait',art:'sleep',ms:3600},
   {type:'say',art:'wake',minMs:2400,who:'player',expression:'startled',line:'…꿈이었나?'},
   {type:'say',art:'palm',minMs:1100,who:'player',expression:'awkward',line:'분명 여기, 손바닥에 잎이 하나 떨어졌는데…'},
   {type:'say',art:'rise',minMs:900,who:'???',line:custom.name+'! 거기서 또 잠든 거니? 아침 먹으러 들어오렴!'},
   {type:'face',dir:door.x>=spawn.x?1:-1},
   {type:'focus',x:door.x,y:door.y-110,zoom:1.1,ms:900},
   {type:'say',who:'player',expression:'happy',line:'아주머니가 부르시네. 얼른 들어가야겠다.'},
   {type:'focus',x:spawn.x,zoom:1,ms:750}
  ]).then(result=>{
   if((result==='complete'||result==='skip')&&p.story===a&&outside()){
    a.prologue='walk';save();hud();
   }
  });
 }
 function enter(){
  if(!outside())return false;
  const a=p.story,{door,tree}=site;
  if(a.prologue!=='walk'||Story.paused||Math.abs(p.x-door.x)>=140||Math.abs(p.y-door.y)>20)return true;
  // Match the first frame at the hanging bough. The shot includes its own fade out.
  StoryEvents.play([{type:'focus',x:tree.x+220,y:tree.y-246,zoom:1.45,ms:1000},
    {type:'leaf',x:tree.x,y:tree.y,ms:10750}]).then(result=>{
   if((result==='complete'||result==='skip')&&p.story===a&&outside()){
    a.prologue='inside';loadMap(Story.ids.home);hud();
   }
  });
  return true;
 }
 return {connect,begin,arrive,tick,enter,outside,doorX:()=>outside()?site.door.x:Story.portalX()};
})();


