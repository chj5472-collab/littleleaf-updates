'use strict';
// Slot-local discovery journal for the HUD only. Keys are stable story IDs
// or legacy map indices. Neither a level nor a quest destination is a visit.
const LeafAtlasData=(()=>{
 const places={

  landing_mage:[400,80,'house','landings/mage'],
  landing_archer:[160,205,'house','landings/archer'],landing_fighter:[640,300,'house','landings/fighter'],
  leafHarbor:[319,310,'house','world-atlas/views/leafHarbor'],
  trial:[163,75,'peak'],homeYard:[91,249,'tree','yard/valley'],home:[149,175,'house','home/morning','homeYard'],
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
  if(quest?.id==='meal'&&a.status==='active'&&MAPS[p.map].storyId==='farm')events.add('farm');
  Object.assign(book,{owner:p,map:p.map,event:a?.id,history:a?.history});
  if(prior!==maps.size+events.size){
   try{window.localStorage.setItem(key(slot),JSON.stringify({maps:[...maps],events:[...events]}))}catch{}
  }
  return book;
 }
 function area(map,i){
  if(map.finale)return map.finale.region;
  if(map.harvest&&map.journey)return '보리여울 너머';
  if(map.storyId==='boriyeoul'||map.caldeon||map.landingJob==='warrior')return '수도 칼데온';
  if(map.landingJob)return '대륙의 항구';
  if(map.journey)return (map.journey.region||MAPS.find(m=>m.storyId===map.journey.key)?.name||map.name)+' 일대';
  if(map.storyId)return '햇살잎 일대';
  if(map.job)return (JOBS[map.job]?.name||'직업')+' 수련길';
  if(map.capitalStage!=null||i===KING_WELCOME||i===GIYU_TRAINING)return '왕도 가는 길';
  if(i===KING_COURT||i===KING_LOBBY)return '원정지';
  return '갈림길 일대';
 }
 // Expedition partners and instructors are drawn by their scenes, not by
 // the static town NPC loop. Derive these labels per hero, never edit the map.
 function expeditionInfo(map,hero){
  const f=map.finale,people=new Set((map.npcs||[]).map(n=>n.npcName||n.name).filter(Boolean));
  let monster=f.stage?map.mob:'';
  if(f.passage){
   monster=window.LeafPassageStory?.chapters?.[f.chapter]?.enemy||monster;
   const partner=window.LastLeaf?.rows?.[f.chapter]?.speaker?.[1];
   if(partner)people.add(partner);
  }else if(f.stage===0&&f.chapter>=4&&hero?.level>=50&&window.LeafFirstJob?.advanced?.(hero)){
   const mentor=window.LeafJobChapters?.teachers?.[hero.job];
   if(mentor)people.add(mentor+' 교관');
  }
  return {monster,level:map.min,npcs:[...people]};
 }
 function inhabitants(i,events){
  const map=MAPS[i],id=map.storyId,npcs=new Set();
  if(map.finale)return expeditionInfo(map,p);
  if(map.landingJob)return {monster:'',npcs:[]};
  if(map.journey)return LeafRoads.info(map);
  for(const n of map.harvest?.people||[])npcs.add(n.npcName);
  if(map.harvest?.forge)npcs.add(map.harvest.forge.npcName);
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
    monster=map.mob||['이슬꼬리 수달','단풍뿔 사슴','가시등 멧돼지','침식된 석상병'][map.ascent];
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
    if(id==='mushroom'&&p.story?.id==='watch')level=Story.current()?.lv??level??map.min;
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
 // Only real visits enter pages(). Build the schematic separately so preview
 // landmarks never unlock a destination or count toward exploration.
 function warriorView(page,detail){
  if(!page.warrior)return page;
  const rooms=['caldeonCommander','caldeonBarracks','caldeonYard'];
  // Moving left from the city follows the actual field exits. The gate is
  // shared by both detail maps but belongs to one overview marker.
  const roadFields=[
   ['caldeonEastGate','동쪽 성벽 입구',710,265,'wall','gate','70%'],
   ['eastCaravan','교역마차 야영지',623,133,'camp','camp','32%'],
   ['cloverMeadow','네잎풀 초원',531,264,'tree','clover','80%'],
   ['dandelionWay','민들레 바람길',441,133,'tree','dandelion','20%'],
   ['dewbrookMeadow','이슬내 초원',351,265,'tree','dewbrook','37%'],
   ['poppyHill','꽃바람 언덕',260,133,'tree','poppy','19%'],
   ['barleyFields','황금보리 들녘',170,265,'farm','barley','27%']
  ];
  const district=id=>id==='landing_warrior'?'port':
   id==='boriyeoul'||roadFields.some(([key])=>key===id)?'barley':'castle';
  const pin=(id,name,x,y,kind,art,zoom)=>{
   const members=page.nodes.filter(n=>zoom?district(n.id)===zoom:
    n.id===id||(id==='caldeonAcademy'&&rooms.includes(n.id)));
   const source=members.find(n=>n.current)||members.find(n=>n.id===id)||members[0];
   return {npcs:[],...source,id,place:id,name,x,y,kind,art,zoom,preview:!source,
    ids:members.map(n=>n.id),currentId:source?.current?source.id:null,caption:source?.current&&source.id!==id?source.name:''};
  };
  if(detail==='castle')return {title:'칼데온',nodes:[
   pin('caldeonCity','시가지',400,267,'house','caldeon/avenue/valley'),
   pin('caldeonGate','서쪽 성벽',130,267,'wall','roads30/caldeon-gate'),
   pin('caldeonEastGate','동쪽 성벽',670,267,'wall','world-atlas/views/east-gate'),
   pin('caldeonGateSouth','남쪽 성벽',400,392,'wall'),
   pin('caldeonPalace','왕궁 입구',400,155,'wall','roads30/caldeon-palace'),
   pin('caldeonRoyalHall','왕궁',400,49,'castle'),
   pin('caldeonAcademy','기사단 훈련소',610,142,'flag','caldeon/academy')
  ],road:['caldeonGate','caldeonEastGate','caldeonGateSouth','caldeonPalace','caldeonAcademy']
   .map(id=>['caldeonCity',id]).concat([['caldeonPalace','caldeonRoyalHall']])};
  if(detail==='barley'){
   const nodes=roadFields.map(([id,name,x,y,kind,key,position])=>{
    const map=MAPS.find(m=>m.storyId===id);
    const n=pin(id,name,x,y,kind,'world-atlas/views/east-'+key);
    n.landscapePosition=position;
    if(map?.rabbit||map?.prairie){
     n.monster=map.mob;
     n.level=n.level??map.min;
    }
    return n;
   });
   nodes.push(pin('boriyeoul','보리여울 마을',84,133,'farm','harvest/boriyeoul'));
   const road=nodes.slice(1).map((n,i)=>[nodes[i].id,n.id]);
   return {title:'보리여울 일대',nodes,road};
  }
  return {title:'칼데온 일대',nodes:[
   pin('barley','보리여울',130,222,'farm',null,'barley'),
   pin('castle','칼데온',400,222,'castle','roads30/caldeon-palace','castle'),
   pin('landing_warrior','항구',670,222,'anchor','landings/warrior')
  ],road:[['barley','castle'],['castle','landing_warrior']]};
 }
 // Gates between regions cannot be drawn across separate atlas pages.
 // Show their destinations on the selected pin only after both ends were visited.
 function exits(node,ids,maps){
  const known=[...new Set([...(node.exitIds||[]),...ids])].filter(id=>id&&id!==node.id&&maps.has(id)&&MAPS[Story.ids?.[id]]?.name);
  if(known.length){
   node.exitIds=known;
   node.exits=known.map(id=>MAPS[Story.ids[id]].name);
  }
 }
 function districtPage(title,nodes,maps){
  const road=[],byStop=new Map(nodes.map(n=>[n.journey.i,n]));
  const town=byStop.get(0),boss=byStop.get(6);
  // The next field is always the left gate. The arena returns below this row.
  for(const [i,node] of byStop){
   if(node.journey.district){
    Object.assign(node,{x:i===7?468:670,y:358,kind:'house'});
    if(town)road.push([town.place,node.place]);
    if(i===8&&byStop.has(7))road.push([byStop.get(7).place,node.place]);
    continue;
   }
   const x=712-104*i,y=i%2?122:234;
   Object.assign(node,{x,y,kind:i===0?'house':node.monster?'peak':'tree'});
   const prev=byStop.get(i-1);
   if(prev)road.push([prev.place,node.place]);
  }
  const page={title,nodes,road};
  if(town){
   const {key,job,part}=town.journey,route=window.LeafJobChapters?.paths?.[job]||[];
   const volume=window['Leaf'+key[0].toUpperCase()+key.slice(1)];
   const index=route.indexOf(key),finished=job===p.job&&!!volume?.completed();
   const destinations=[index>0?route[index-1]:job==='warrior'?'caldeonAcademy':'landing_'+job];
   if(index>=0&&finished)destinations.push(route[index+1]);
   const chapter=p.story?.journal?.finale?.chapter;
   if(p.secondJob&&Number.isInteger(chapter))destinations.push('finale_'+chapter+'_0');
   exits(town,destinations,maps);
   // A first visit allows leaving the arena only. The reverse portal needs
   // the town report and the boss level, exactly as for roadGates/rematch.
   if(boss)page.shortcut={from:boss.place,to:town.place,both:finished&&p.level>=14+part*5,arc:true};
  }
  return page;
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
   if(m.retiredFirstJob||id==='training'||!maps.has(id)||(['village','fire','ruins'].includes(id)&&townId!==id))return;
   const place=town[id]?'village':id;
   const region=area(m,i);
   if(!groups.has(region))groups.set(region,[]);
   const node={id,place,journey:m.journey,name:m.name,current:p.map===i,...inhabitants(i,events)};
   // These links cross atlas pages. Keep the real outgoing direction and
   // require the same visit record as ordinary pins (never a preview).
   const outside=(m.harvest?.links||m.localLinks||[]).map(link=>link.to).filter(to=>{
    const index=Story.ids?.[to],other=MAPS[index];
    return other&&area(other,index)!==region;
   });
   const origin=id==='caldeonAcademy'?'warrior':m.landingJob==='warrior'?null:m.landingJob;
   if(origin&&(p.job===origin||!p.job&&origin!=='warrior'&&p.story?.journal?.windhaven?.arrivedJob===origin))outside.push(window.LeafJobChapters?.paths?.[origin]?.[0]);
   const chapter=p.story?.journal?.finale?.chapter;
   if(node.current&&!m.finale&&p.secondJob&&Number.isInteger(chapter)&&window.LeafFinale?.returnGate?.()!=null)
    outside.push('finale_'+chapter+'_0');
   exits(node,outside,maps);
   groups.get(region).push(node);
  });
  const result=[];
  for(const [title,list] of groups){
   if(list[0].journey&&title!=='보리여울 너머'){
    result.push(districtPage(title,list,maps));continue;
   }
   if(MAPS[Story.ids?.[list[0].id]]?.finale){
    const road=[],keys=new Set(list.map(n=>n.id));
    for(const node of list){
     const f=MAPS[Story.ids[node.id]].finale;
     if(f.twins){
      if(keys.has(f.host))road.push([f.host,node.id]);
      Object.assign(node,{x:398,y:84,kind:'tree'});
      continue;
     }
     if(f.passage){
      const next='finale_'+f.chapter+'_2',prev='finale_'+f.chapter+'_1';
      if(keys.has(prev))road.push([prev,node.id]);
      if(keys.has(next))road.push([node.id,next]);
      Object.assign(node,{x:330,y:367,kind:'peak'});
      continue;
     }
     if(f.grove){
      // The secret waypoint has one trail to its actual host, even on a partially visited page.
      const parent=MAPS[Story.ids[f.host]].finale;
      if(list.some(n=>n.id===f.host))road.push([f.host,node.id]);
      Object.assign(node,{x:90+154*parent.stage,y:84,kind:'tree'});
      continue;
     }
     const i=f.stage,links=MAPS[Story.ids[node.id]].localLinks;
     const cross=[];
     for(const link of links){
      if(keys.has(link.to)){
       if(link.dir===-1)road.push([link.to,node.id]);
      }else cross.push(link.to);
     }
     const chapter=p.story?.journal?.finale?.chapter;
     if(!i&&Number.isInteger(chapter)&&(chapter>0||f.chapter>chapter))cross.push('finale_'+(f.chapter===chapter?0:chapter)+'_0');
     if(!f.chapter&&!i)cross.push(window.LeafJobChapters?.paths?.[p.job]?.at(-1));
     exits(node,cross,maps);
     Object.assign(node,{x:90+154*i,y:208+(i%2)*65,kind:i?'peak':'house'});
    }
    const page={title,nodes:list,road};
    if(keys.has('finale_5_4')&&keys.has('finale_5_0'))
     page.shortcut={from:'finale_5_4',to:'finale_5_0',both:false,arc:true};
    result.push(page);continue;
   }
   if(title==='보리여울 너머'){
    const route=LeafHarvestMaps.route.slice(2),keys=new Set(list.map(n=>n.id)),road=[];
    for(const node of list){
     const i=route.indexOf(node.id),row=Math.floor(i/5),col=row%2?i%5:4-i%5;
     if(keys.has(route[i-1]))road.push([route[i-1],node.id]);
     delete node.journey;
     Object.assign(node,{x:88+156*col,y:116+112*row,kind:node.monster?'peak':'house',
      art:'harvest/'+node.id,landscapePosition:'50%'});
    }
    result.push({title,nodes:list,road});continue;
   }
   if(title==='수도 칼데온'){
    result.push({title:'칼데온 일대',warrior:true,nodes:list,road:[]});
    continue;
   }
   const local=title==='햇살잎 일대';
   if(local)list.sort((a,b)=>Object.keys(places).indexOf(a.place)-Object.keys(places).indexOf(b.place));
   // Keep all hand-placed landmarks on one continuous chart, including
   // the prologue yard and the cave. Grid pages have four columns by three rows.
   const size=local?list.length:12;
   for(let n=0;n<list.length;n+=size){
    const nodes=list.slice(n,n+size),keys=new Set(nodes.map(row=>row.place));
    const network=paths;
    const road=local?network.filter(pair=>pair.every(x=>keys.has(x))):[];
    const rows=Math.ceil(nodes.length/4);
    nodes.forEach((node,k)=>{
     const row=Math.floor(k/4),cols=Math.min(4,nodes.length-row*4);
     const fallback=[400+((row%2?cols-1-k%4:k%4)-(cols-1)/2)*182,204+(row-(rows-1)/2)*137,node.monster?'peak':'house'];
     const [x,y,kind,art,parent]=places[node.place]||fallback;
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
 return Object.freeze({visit,pages,reset,warriorView,expeditionInfo});
})();
