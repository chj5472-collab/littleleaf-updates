'use strict';
// F8 only. Keep map inspection, starting a stage and moving to a live
// objective separate. Resolve map numbers after all field packs install.
window.LeafWarriorLab=(()=>{
 const road=['caldeonEastGate','eastCaravan','cloverMeadow','dandelionWay','dewbrookMeadow','poppyHill','barleyFields',
  'boriyeoul','barleyWaves','sparrowField','windmillHill','goatRidge','brookwoodTrail','boarGlen','ashgate','ag_road','ag_roost','ag_wall','ag_lock','ag_under','ag_kennel','ag_span','ag_keep'];
 const index=id=>Story.ids[id],map=id=>MAPS[index(id)];
 const order=id=>road.indexOf(id);
 const journal=()=>p.story?.journal;
 const supported=()=>!!p.story&&(!p.job||p.job==='warrior')&&!p.secondJob&&Number.isInteger(activeCharacterSlot)&&!StoryTrial.active();
 function rows(){
  if(!window.LeafHarvest?.debugStages||!window.LeafChapter?.debugPatrols||!road.every(map))return [];
  const milly=window.LeafMilly;
  const sides=[{id:milly.id,title:milly.title,level:10,npcId:'caldeonMilly',home:'caldeonCity'},
   ...LeafErrands.defs.map(d=>({id:d.id,title:d.title,npcId:d.npcId,level:13,home:d.home,field:d.target})),
   ...LeafHarvestErrands.debugStages()];
  return [...LeafChapter.debugPatrols().map(q=>({...q,kind:'patrol'})),
   ...LeafHarvest.debugStages().map(q=>({...q,kind:'harvest'})),...sides.map(q=>({...q,kind:'side'}))];
 }
 function current(list=rows()){
  const j=journal(),w=j?.windhaven;
  if(p.job!=='warrior'||p.secondJob||w?.palaceStep!==17||w.arrivedJob!=='warrior')return;
  const side=list.find(q=>q.id===j.labSide);
  if(side&&p.level>=side.level&&!paid(side))return side;
  const b=w.patrol,stage=b?.stage??0;
  if(stage<9)return list.find(q=>q.stage===stage&&(stage!==8||!!q.visit===!b.training15));
  if(p.level>=15)return list.find(q=>q.kind==='harvest'&&q.i===(j.harvest?.i??0));
 }
 function paid(q){
  return !!(journal()?.entries?.[q.id]?.receipt||p.gear?.claimed?.[q.id]);
 }
 function info(q){
  if(q.kind==='harvest')return LeafHarvest.log().find(t=>t.id===q.id);
  if(q.kind==='patrol')return LeafChapter.log().find(t=>t.id===q.id);
  return [LeafMilly.quest(),...LeafErrands.quests(),...LeafHarvestErrands.quests()].find(t=>t?.id===q.id);
 }
 function status(q){
  const log=info(q);
  const goal=log?.objectives?.find(o=>o.count<o.total);
  if(log?.status==='ready')return '완료 보고 · '+map(q.home).name;
  if(q.need&&p.level>=q.need)return '기사단장에게 보고';
  return (log?.region||map(q.home).name)+' · '+(goal?goal.label+(goal.total>1?' '+goal.count+' / '+goal.total:''):'의뢰인과 대화');
 }
 function npc(q){
  return map(q.home)?.npcs?.find(n=>(n.npcId||n.id)===q.npcId);
 }
 function position(id,x,dir=-1){
  const where=map(id);
  if(!where)return;
  const target=Number.isFinite(x)?x:where.labSpawn??where.width-320;
  Object.assign(p,{x:Math.round(Math.min(where.width-70,Math.max(70,target))),y:GROUND,vx:0,vy:0,dir});
  p.story.place=id;
  cam=cameraForPlayer();
 }
 function travel(id,x,dir,reload){
  if(!map(id))return;
  if(reload||p.map!==index(id))loadMap(index(id));
  if(p.map===index(id))position(id,x,dir);
 }
 function near(q,reload=false){
  // The academy and caravan populate their NPC lists during field entry.
  travel(q.home,undefined,1,reload);
  const x=npc(q)?.x??q.x;
  if(p.map===index(q.home)&&Number.isFinite(x))position(q.home,x-48,1);
 }
 function target(q,reload=false){
  if(q.kind==='patrol'){
   const task=LeafChapter.patrol();
   if(q.visit)return travel('boriyeoul',undefined,-1,true);
   if(task?.ready||!q.field)return near(q,reload);
   return travel(q.field,undefined,-1,reload);
  }
  if(q.kind==='harvest'){
   const s=journal().harvest;
   if(q.auto)return travel(q.home,undefined,-1,reload);
   if(q.order&&!s.accepted)return near(q,reload);
   const site=q.sites?.find((_,n)=>!s.sites.includes(n));
   if(site!=null)return travel(q.field||q.home,site-32,1,reload);
   if(!q.field||info(q)?.status==='ready')return near(q,reload);
   return travel(q.field,undefined,-1,reload);
  }
  const log=info(q);
  if(!log||log.status!=='active')return near(q,reload);
  const id=MAPS[log.map].storyId,entry=journal().entries[q.id];
  // Old windmill repairs may be out of order. The trail uses the number completed.
  const site=q.ordered?q.sites[log.objectives[0].count]:
   q.sites?.find(([place],i)=>place===id&&!entry.found.includes(i));
  travel(id,site?site[1]-32:undefined,site?1:-1,reload);
  if(q.id==='side:tomas-letters'){
   const point=LeafErrands.letters()[0];
   if(point)position(id,point[0]-25,1);
  }
 }
 function level(n){
  p.level=n;p.xp=0;
  initializeStats();
  if(p.job==='warrior'&&!p.secondJob&&typeof jobPoints==='function'&&jobPoints()<0){
   for(const id of JOBS.warrior.skills)p.jobSkills[id]=0;
  }
  p.hp=maxHP();p.mp=maxMP();restoreCharacterQuickbar();
 }
 function promote(){
  if(!p.job){
   const sword=LeafChapter.debugRoutes().find(q=>q.id==='caldeon:firstSword');
   if(!sword||!LeafChapter.debugRouteStart(sword))return false;
   setFirstJob('warrior');p.equipment.weapon='greatsword';
   if(p.story.hotbar){
    window.LeafHotbar?.learn('basic');
    window.LeafHotbar?.learn('potion');
    if(p.skills.rock)window.LeafHotbar?.learn('rock');
   }
   jobCooldowns={};jobEvents=[];jobFX=[];guardTime=0;selectedJob=null;skillTab='job';
   prepareChangedPlayerArt();
  }
  const a=p.story,j=a.journal??={version:1},w=j.windhaven??={version:1,pace:2,history:[],items:{},huntReports:{}};
  j.entries??={};j.pins??=[];j.muted??=[];
  Object.assign(a,{chapter:1,id:'patrol',status:'done',count:30});
  Object.assign(w,{index:LeafChapter.total,destinationJob:'warrior',arrivedJob:'warrior',passageJob:'warrior',
   farewellJob:'warrior',gatePermit:true,cityIntro:true,palaceStep:17,broomEquipped:false});
  delete a.raidEnd;delete w.debugReplay;
  return true;
 }
 function resetHarvest(j,i,accepted){
  j.harvest={i,transferred:j.harvest?.transferred,kills:0,items:0,sites:[],accepted,paid:j.harvest?.paid||[]};
 }
 function start(q,objective=false){
  if(!supported())return msg('모험가 또는 1차 전사 슬롯에서 사용할 수 있습니다.');
  if(q.kind==='side'&&paid(q))return msg('이미 보상을 받은 의뢰입니다. 지급 기록은 유지됩니다.');
  if(!promote())return;
  const j=journal(),w=j.windhaven,old=w.patrol;
  delete j.labSide;
  const receipts=old?.paid||j.labPatrolPaid||{};
  delete j.labPatrolPaid;
  if(q.kind!=='side'||p.level<q.level)level(q.level);
  else{p.hp=maxHP();p.mp=maxMP();restoreCharacterQuickbar()}
  if(q.kind==='patrol'){
   w.patrol={stage:q.stage,count:0,paid:receipts,training15:q.need===15,levelOrder:q.need===13};
  }else if(q.kind==='harvest'){
   w.patrol={stage:9,count:0,paid:receipts};
   resetHarvest(j,q.i,!!(q.order&&objective));
  }else{
   if(q.level>=15&&old?.stage!==9)w.patrol={stage:9,count:0,paid:receipts};
   else if(!old)w.patrol={stage:0,count:0,paid:receipts};
   // Arriving in town for a side quest must not launch the opening cutscene.
   if(w.patrol?.stage===9&&!j.harvest?.i)resetHarvest(j,1,false);
   j.labSide=q.id;
   if(objective){
    j.entries[q.id]??={counts:q.id===LeafMilly.id?[0,0]:[0],found:[],mask:0};
    j.pins=[q.id,...j.pins.filter(k=>k!==q.id)].slice(0,3);
   }
  }
  if(q.visit)travel('barleyFields',222,-1,true);
  else if(q.kind==='side'&&!objective)near(q,true);
  else target(q,true);
  refreshMenus();
  msg('Lv.'+p.level+' · '+q.title);
 }
 function talk(q){
  if(q.auto)return LeafHarvest.tick();
  if(q.kind==='harvest')return LeafHarvest.talk();
  if(q.kind==='patrol')return LeafHarbor.residentTalk();
  if(!npc(q))return msg('의뢰인이 있는 지역에서 다시 시도하세요.');
  if(q.id===LeafMilly.id)return LeafMilly.talk(npc(q));
  if(LeafErrands.defs.some(t=>t.id===q.id))return LeafErrands.talk(npc(q));
  return LeafHarvestErrands.speakAt(q.npcId);
 }
 function advance(q){
  const j=journal();
  if(q.kind==='side'){
   if(paid(q))return;
   const log=info(q);
   if(!log||log.status!=='active')return;
   const e=j.entries[q.id];
   e.counts=log.objectives.map(o=>o.total);
   if(q.sites)e.found=q.sites.map((_,i)=>i);
   if(q.id==='side:tomas-letters')e.mask=(1<<e.counts[0])-1;
   near(q,true);
   return msg('보고 준비 완료 · 의뢰인에게 직접 보고하세요.');
  }
  if(q.kind==='harvest'){
   const s=j.harvest;
   if(s.i!==q.i)return;
   resetHarvest(j,q.next,false);
   const next=current();
   if(next){
    if(p.level<next.level)level(next.level);
    target(next,true);
   }else near(q,true);
  }else{
   const book=j.windhaven.patrol;
   if(q.visit)return target(q,true);
   if(q.need&&p.level<q.need)level(q.need);
   book.count=0;
   if(q.need===15){book.reported15=true;book.training15=false}
   else if((q.stage===2&&p.level>=13)||q.stage===3||q.stage===4)book.stage=5;
   else{
    book.stage++;
    if(book.stage===3)book.levelOrder=true;
    if(book.stage===8&&p.level<15)book.training15=true;
   }
   const next=current();
   if(next?.visit)travel('barleyFields',222,-1,true);
   else if(next)target(next,true);
  }
  msg(q.title+' · 강제 완료 (보상 없음)');
 }
 // Only an explicit return to a pre-promotion stage can undo a first job.
 function adventurer(){
  if(!p.job)return true;
  if(!supported()||!confirm('이 슬롯을 전직 전 모험가로 되돌릴까요? 전사 스킬과 스탯 배분, 퀘스트 단계가 초기화됩니다. 가방과 보상 수령 기록은 유지됩니다.'))return false;
  const j=journal();
  if(j){
   delete j.labSide;
   if(j.windhaven?.patrol)j.labPatrolPaid=j.windhaven.patrol.paid;
  }
  p.job=null;p.jobSkills={};p.equipment=null;p.stats={};
  jobCooldowns={};jobEvents=[];jobFX=[];guardTime=0;selectedJob=null;skillTab='adventurer';
  p.level=10;p.xp=0;initializeStats();restoreCharacterQuickbar();
  return true;
 }
 return {rows,current,supported,adventurer,level,info,status,start,advance,talk,near,target,paid,order};
})();
