'use strict';
// Slot-local discovery journal for the HUD only. Keys are stable story IDs
// or legacy map indices. Neither a level nor a quest destination is a visit.
const LeafAtlasData=(()=>{
 const places={
  caldeonCity:[175,215,'house'],caldeonGate:[400,215,'house'],
  landing_warrior:[625,215,'house','landings/warrior'],landing_mage:[400,80,'house','landings/mage'],
  landing_archer:[160,205,'house','landings/archer'],landing_fighter:[640,300,'house','landings/fighter'],
  leafHarbor:[319,310,'house','world-atlas/views/leafHarbor'],
  homeYard:[91,249,'tree','yard/valley'],home:[149,175,'house','home/morning','homeYard'],
  village:[267,249,'house','village'],farm:[158,366,'farm','veron-farm'],
  hill:[349,368,'peak','little-hill'],flowers:[331,82,'tree','starflower/grove'],
  wind:[410,182,'tree','wind-forest/pass'],windhaven:[451,264,'house','world-atlas/views/windhaven'],
  mushroom:[466,366,'cap','sun-mushroom/glade'],crystal:[595,366,'gem','star-crystal/lake'],
  mistVale:[722,366,'peak','ascent/0'],camp:[722,228,'camp','campfire/lake'],
  mapleDusk:[589,228,'tree','ascent/1'],whisperWood:[589,87,'tree','ascent/2'],
  darkSanctum:[722,87,'cave','ascent/3'],cave:[451,87,'cave','crystal-heart/seal']
 };
 const town={fire:'burning-village/street',ruins:'ruined-village/dawn'};
 const paths=[['windhaven','leafHarbor'],['homeYard','village'],['village','farm'],['farm','hill'],
  ['hill','village'],['village','flowers'],['village','wind'],['wind','windhaven'],
  ['windhaven','mushroom'],['mushroom','crystal'],['crystal','mistVale'],['mistVale','camp'],
  ['camp','mapleDusk'],['mapleDusk','whisperWood'],['whisperWood','darkSanctum'],['darkSanctum','cave']];
 const key=s=>'little-leaf-story.atlas-ui.v1.'+s;
 const code=i=>MAPS[i]?.storyId||'field-'+i;
 const known=(values,allowed)=>new Set(Array.isArray(values)?values.filter(v=>allowed.has(v)):[]);
 let book=null;
 function reset(slot){
  if(book?.slot===slot)book=null;
  try{window.localStorage.removeItem(key(slot))}catch{}
 }
 function read(slot){
  let data;
  try{data=JSON.parse(window.localStorage.getItem(key(slot)))}catch{}
  const maps=known(data?.maps,new Set(MAPS.map((_,i)=>code(i))));
  const events=known(data?.events,new Set(Story.stages.map(q=>q.id)));
  return {slot,maps,events};
 }
 function visit(){
  const slot=activeCharacterSlot;
  if(!started||!characterCreated||!Number.isInteger(slot)||slot<0||!MAPS[p.map]||
    StoryTrial.active()||secondJobTestVisit)return;
  if(book?.slot!==slot)book=read(slot);
  const a=p.story;
  if(book.owner===p&&book.map===p.map&&book.event===a?.id&&book.history===a?.history)return book;
  const {maps,events}=book,prior=maps.size+events.size;
  // Grants and field quest records are evidence of a real visit in older saves.
  // Never fill intermediate areas just because a later quest was selected.
  if(book.owner!==p||book.history!==a?.history){
   for(const q of Story.stages)if(a?.history?.[q.id]){
    maps.add(q.place);events.add(q.id);
   }
   MAPS.forEach((m,i)=>{
    if(!m.storyId&&(!a||i>=JOB_GATE)&&(p.mapKills?.[i]>0||p.rewards?.[i]||p.questAccepted?.[i]))maps.add(code(i));
   });
  }
  maps.add(code(p.map));
  const quest=Story.current();
  if(quest&&quest.place===MAPS[p.map].storyId)events.add(quest.id);
  Object.assign(book,{owner:p,map:p.map,event:a?.id,history:a?.history});
  if(prior!==maps.size+events.size){
   try{window.localStorage.setItem(key(slot),JSON.stringify({maps:[...maps],events:[...events]}))}catch{}
  }
  return book;
 }
 function area(map,i){
  if(map.caldeon||map.landingJob==='warrior')return '수도 칼데온';
  if(map.landingJob)return '대륙의 항구';
  if(map.journey)return (map.journey.region||MAPS.find(m=>m.storyId===map.journey.key)?.name||map.name)+' 일대';
  if(map.storyId)return '햇살잎 일대';
  if(map.job)return (JOBS[map.job]?.name||'직업')+' 수련길';
  if(map.capitalStage!=null||i===KING_WELCOME||i===GIYU_TRAINING)return '왕도 가는 길';
  if(i===KING_COURT||i===KING_LOBBY)return '원정지';
  return '갈림길 일대';
 }
 function inhabitants(i,events){
  const map=MAPS[i],id=map.storyId,npcs=new Set();
  if(map.landingJob)return {monster:'',npcs:[]};
  if(map.journey)return LeafRoads.info(map);
  let monster='',level;
  if(id){
   const local=Story.stages.filter(q=>q.place===id);
   if(map.caldeon||id==='windhaven'||id==='leafHarbor')for(const n of map.npcs||[])npcs.add(n.npcName);
   if(id==='camp'&&map.campMerchant)npcs.add(map.campMerchant.npcName);
   for(const q of local)if(events.has(q.id)&&q.npc!=='모험가')npcs.add(q.npc);
   const chapter=p.story?.journal?.windhaven;
   if(chapter?.index>=3){
    npcs.delete('레온');
    if(id===(chapter.atCamp?'camp':'windhaven'))npcs.add('레온');
   }
   if(map.ascent!=null){
    monster=['이슬꼬리 수달','단풍뿔 사슴','가시등 멧돼지','침식된 석상병'][map.ascent];
    level=map.min;
   }
   if(id==='village'&&events.has('heal'))npcs.add('엘리나');
   if(id==='village'&&Story.veronInVillage())npcs.add('베론');
   if(id==='farm'&&Story.veronInVillage())npcs.delete('베론');
   // Peaceful maps have a debug 'mob' too. Ask the field for the real species.
   const type=StoryField.monsterId(map,id==='cave','story');
   if(type){
    monster=Story.monsters[type];
    level=id==='cave'?10:map.huntLevel??local.find(q=>q.goal==='처치'||q.goal==='돌'||q.goal==='레벨')?.lv;
    if(id==='mushroom'&&p.story?.id==='watch')level=Story.current().lv;
   }
  }else{
   if(map.leonX)npcs.add('레온');
   else if(map.room)npcs.add(MENTORS[map.job]?.name);
   else if(i===KING_LOBBY)npcs.add('의문의 사나이');
   else if(i===KING_WELCOME)npcs.add('전직관');
   else if(i===GIYU_TRAINING)npcs.add(MENTORS.water?.name);
   else if(map.mob&&map.capitalStage==null)npcs.add(map.scenery?.name||STARTER_NPCS[i]?.name||'숲지기 루미');
   if(i===KING_COURT){monster='킹슬라임';level=map.min}
   else if(map.mob){
    monster=map.mob;
    level=map.min+(p.job&&i>=2?Math.max(0,p.level-Math.max(10,map.min)):0);
   }
  }
  if(monster&&i===p.map){
   const live=mobs.find(m=>m.alive&&m.source!=='debug'&&!m.trialTarget&&
    (id?m.storyMob:i===KING_COURT?m.king:!m.kingMinion));
   if(live?.level>0)level=live.level;
  }
  return {monster,level,npcs:[...npcs].filter(Boolean)};
 }
 function pages(){
  const journal=visit();
  if(!journal)return [];
  const groups=new Map(),{maps,events}=journal;
  // One geographical pin for the three successive village states.
  const townId=['village','fire','ruins'].includes(code(p.map))?code(p.map):
   ['ruins','fire','village'].find(id=>maps.has(id));
  MAPS.forEach((m,i)=>{
   const id=code(i);
   if(id==='training'||!maps.has(id)||(['village','fire','ruins'].includes(id)&&townId!==id))return;
   const place=town[id]?'village':id;
   const region=area(m,i);
   if(!groups.has(region))groups.set(region,[]);
   groups.get(region).push({id,place,journey:m.journey,name:m.name,current:p.map===i,...inhabitants(i,events)});
  });
  const result=[];
  for(const [title,list] of groups){
   const local=title==='햇살잎 일대';
   if(local)list.sort((a,b)=>Object.keys(places).indexOf(a.place)-Object.keys(places).indexOf(b.place));
   // Keep all hand-placed landmarks on one continuous chart, including
   // the prologue yard and the cave. Grid pages have four columns by three rows.
   const size=local?list.length:12;
   for(let n=0;n<list.length;n+=size){
    const nodes=list.slice(n,n+size),keys=new Set(nodes.map(row=>row.place));
    const network=paths;
    const road=local?network.filter(pair=>pair.every(x=>keys.has(x))):[];
    if(title==='수도 칼데온')for(const pair of [['landing_warrior','caldeonGate'],['caldeonGate','caldeonCity']])
     if(pair.every(x=>keys.has(x)))road.push(pair);
    const rows=Math.ceil(nodes.length/4);
    nodes.forEach((node,k)=>{
     const row=Math.floor(k/4),cols=Math.min(4,nodes.length-row*4);
     const fallback=[400+((row%2?cols-1-k%4:k%4)-(cols-1)/2)*182,204+(row-(rows-1)/2)*137,node.monster?'peak':'house'];
     const [x,y,kind,art,parent]=places[node.place]||fallback;
     if(node.journey){
      const j=node.journey;
      if(j.secret){
       if(keys.has(j.parent))road.push([j.parent,node.place]);
       Object.assign(node,{x:592,y:206,kind:'cave'});return;
      }
      if(j.i&&keys.has(j.key))road.push([j.key,node.place]);
      const [cx,cy]=[[400,208],[132,115],[400,65],[668,115],[132,310],[400,345],[668,310]][j.i];
      Object.assign(node,{x:cx,y:cy,kind});return;
     }
     Object.assign(node,{x,y,kind,art:town[node.id]||art});
     // Indoor rooms branch off their own entrance, never through to the next field.
     if(parent){
      node.indoor=true;
      if(keys.has(parent))road.push([parent,node.place]);
     }
    });
    result.push({title:title+(list.length>size?' '+(n/size+1):''),nodes,road});
   }
  }
  return result.sort((a,b)=>Number(b.title==='햇살잎 일대')-Number(a.title==='햇살잎 일대'));
 }
 return Object.freeze({visit,pages,reset});
})();
