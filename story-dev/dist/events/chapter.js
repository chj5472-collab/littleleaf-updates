'use strict';
// The journal owns objectives. The legacy stage key only adapts combat, gear and cutscenes.
window.LeafChapter=(()=>{
 const api=window.LeafWindhaven,rows=api.list(),keys=['rage','rescue','patrol'];
 const bossGreeting='무사히 돌아왔구나. 정말 수고 많았다.';
 const lines=[
 '…저 녀석들도 마을을 덮친 놈들과 똑같아. 이번엔 도망치지 않겠어.',
 '그 잎새를 어디서 얻었지? 검은 기운이 손끝까지 번졌구나. 우선 숨부터 골라라.',
 '바람이 머무는 숲에서 풀방울 30마리를 처치하고 레온에게 돌아가자.',
 '마을 중앙의 생명의 샘을 등록하고 레온에게 돌아가자.',
 '햇살 버섯숲에서 버섯방울 30마리를 처치하고 바람결 마을로 돌아가자.',
 '별빛 수정숲에서 수정방울 35마리를 처치하고 바람결 마을로 돌아가자.',
 '물안개 계곡에서 이슬꼬리 수달 40마리를 처치하고 오른쪽 모닥불 야영지에서 레온을 만나자.',
 '야영지의 타라에게 다른 마을의 소식을 듣고 레온과 상의한 뒤, 귀환 주문서로 바람결 마을에 돌아가자.',
 '바람결 마을 생명의 샘 오른쪽에서 레온을 만나 장비 강화와 등급에 대해 배우자.',
 '보든의 대장간에서 레온이 준 강철 사냥칼을 +1로 강화한 뒤 레온에게 보여 주자.',
 '보든의 대장간에서 강화한 강철 사냥칼의 추가 옵션을 한 번 바꾸고 레온에게 돌아가자.',
 '물안개 계곡을 지나 모닥불 야영지에서 레온과 다시 만나자.',
 '해질녘 단풍숲에서 단풍뿔 사슴 45마리를 처치하고 야영지의 레온에게 발자국 이야기를 전하자.',
 '속삭이는 고목숲에서 가시등 멧돼지 50마리를 처치하고 야영지의 레온에게 돌아가자.',
 '검게 물든 성소에서 침식된 석상병 55기를 처치하고 야영지의 레온에게 보고하자.',
 '사냥터에서 10레벨을 달성한 뒤 모닥불 야영지의 레온에게 돌아가자.',
 '검게 물든 성소 오른쪽의 붉은 포탈로 암흑잎의 봉인전에 들어가 잠식된 이끼거북을 처치한 뒤 바람결 마을 생명의 샘 오른쪽에서 레온을 만나자.',
 '바람결 마을 동쪽 성소에 들어가 네 직업으로 한 번씩 적중한 뒤 레온에게 돌아가자.',
 ];
 const state=()=>p.story?.journal?.windhaven;
 const on=()=>!!p?.story?.chapter&&!p.job&&(state()?.index??0)<rows.length&&((state()?.index??0)<3||!!state()?.route);
 // Keep Caldeon's field links usable after the academy ceremony.
 const promoted=()=>p.job==='warrior'&&state()?.palaceStep>=17&&state().arrivedJob==='warrior';
 // A spring in Windhaven can still be the last registered one after the voyage.
 // Share passage rights with the other routes, never Caldeon's patrol state.
 function passage(){
  const w=state(),j=p.job;
  return ['mage','archer','fighter','warrior'].includes(j)&&w?.arrivedJob===j&&
   w.destinationJob===j&&w.passageJob===j&&w.farewellJob===j;
 }
 const completed=()=>(!p.job||promoted()||passage())&&!!p.story?.chapter&&state()?.index>=3;
 // Before taking up the sword, a returning passenger has no job yet.
 function paidCadet(){
  const w=state();
  return !p.job&&!p.secondJob&&p.level>=10&&p.story?.chapter&&w?.index===rows.length&&
   ['arrivedJob','destinationJob','farewellJob','passageJob'].every(k=>w[k]==='warrior');
 }
 function returningCadet(){
  return paidCadet()&&(place()==='windhaven'||place()==='leafHarbor');
 }
 function cadetArrival(){
  const w=state();
  return paidCadet()&&!w.cityIntro&&!w.palaceStep&&['landing_warrior','caldeonGate','caldeonCity'].includes(place());
 }
 function passageHint(){
  if(returningCadet())return place()==='windhaven'?'오른쪽 포탈 → 바람잎 항구':'미라와 대화 · 칼데온 재출항';
  if(p.secondJob||!passage()||!completed())return '';
  if(place()==='windhaven')return '오른쪽 포탈 → 바람잎 항구';
  if(place()==='leafHarbor')return '미라와 대화 · '+api.paths[p.job].town+' 재출항';
  return '';
 }
 const trail=id=>id==='boriyeoul'||!!MAPS[Story.ids[id]]?.prairie||!!MAPS[Story.ids[id]]?.rabbit||!!MAPS[Story.ids[id]]?.landingJob||MAPS[Story.ids[id]]?.fieldLinks?.some(e=>e.ascent);
 const travel=()=>on()||completed()&&(['wind','windhaven','hall'].includes(place())||trail(place()));
 const number=()=>(state()?.index||0)+1;
 const place=()=>MAPS[p.map]?.pathHall?'hall':MAPS[p.map]?.storyId;
 let last,cache;
 function current(){
  if(!on())return null;
  const s=state();
  if(!cache||s!==last){last=s;cache=api.readCurrent()}
  return cache;
 }
 const next=q=>q.objectives.find(o=>o.count<o.total);
 const who=id=>id==='player'?'모험가':Windhaven.npc(id)?.npcName||'레온';
 const index=id=>id==='mentor'?Story.ids.windhaven:Windhaven.indexOf(id||'crystal');
 const workshop=id=>id===api.smithId||id===api.optionId;
 // Budget each ordinary hunt by its field level, including repeat kills outside a quest.
 const hunts=new Map(rows.filter(q=>q.id!==api.bossId&&q.objectives[0].kind==='kill')
  .map(q=>[q.objectives[0].mapId,q]));
 function huntXP(mapId){
  const q=hunts.get(mapId);
  if(!q)return 0;
  const total=q.objectives[0].total,units=2*xpToNextLevel(q.level)*45/100;
  const counters=p.story.xpKills??={};
  const count=Number.isSafeInteger(counters[q.id])&&counters[q.id]>=0?counters[q.id]%total:0;
  counters[q.id]=(count+1)%total;
  // Half-XP units keep every full cycle at 45%, even across a save or level-up.
  return (Math.floor(units*(count+1)/total)-Math.floor(units*count/total))/2;
 }
 // Previewing a spawn never spends the slot's fractional XP. Each five-level
 // band stores its own fraction. Untagged saves used 150, 200 and 250 kills.
 function fieldXP(level,credit=true,hero=p){
  if(!hero.job||!hero.story||hero.level<10||hero.level>=25||level<10||level>=25)return;
  const band=Math.floor((hero.level-10)/5);
  if(band===0 ? level>15 : level!==hero.level)return;
  const kills=150+80*band;
  const key=band===0?'fieldXPRemainder':band===1?'barleyXPRemainder':'ashgateXPRemainder';
  const oldGoal=hero.story[key+'Goal']||150+50*band;
  const carry=Math.floor((hero.story[key]||0)*kills/oldGoal);
  const units=xpToNextLevel(hero.level)+carry;
  if(credit){
   hero.story[key]=units%kills;
   if(band)hero.story[key+'Goal']=kills;
  }
  return Math.floor(units/kills);
 }
 function reward(i){
  if(rows[i]?.id===api.trialId)return {coins:0,xp:0,items:[],itemLabel:'선택한 마을행 승선권 × 1'};
  if(rows[i]?.id===api.forgeId)return {coins:0,xp:0,items:['steel_hunting_knife']};
  if(i===3||i===7||rows[i]?.id===api.levelId||rows[i]?.id===api.backId||workshop(rows[i]?.id))return {coins:0,xp:0,items:[]};
  const q=rows[i];
  if(q?.id===api.bossId)return {coins:0,xp:Math.round(xpToNextLevel(p.level)*0.3),items:[]};
  if(q&&hunts.get(q.objectives[0].mapId)===q)return {coins:0,xp:xpToNextLevel(q.level)*30/100,items:[]};
  return rows[i]?{coins:10,xp:i===0?45-2*(state()?.introKills||0):20,items:[]}:null;
 }
 function sync(){
  const a=p.story,q=current();
  if(!q){
   if(state()?.index===3)delete state().debugReplay;
   const leaving=a.actorCue==='leonExit'&&!p.job&&a.place==='wind';
   Object.assign(a,{id:'patrol',status:'done',count:30});
   if(!p.job&&a.place!=='windhaven'&&!trail(a.place)&&!window.LeafFirstOath?.owns(a.place))a.place='wind';
   for(const key of ['returnToTown','afterTraining','actorX','actorPlayerX','actorPlace','actorCue','crystalX','huntTrip'])if(!leaving||!key.startsWith('actor'))delete a[key];
   return;
  }
  Object.assign(a,{id:keys[number()-1]??'patrol',status:q.status==='available'?'ready':'active',count:q.objectives[0].count});
 }
 // The discontinued training ground came AFTER the forest report. Its slime
 // kills are not mushroom kills. Retain the old ledger separately before
 // skipRetired normalizes it, and resume at a live giver in town.
 function restoreTraining(a,j,old){
  const s=j.windhaven;
  if(p.job||s?.debugReplay||s?.legacyTraining||s?.destinationJob||s?.palaceStep)return;
  const numeric=Array.isArray(s?.history)&&s.history.some(id=>/^windhaven:(0[4-9]|1\d|2[0-4])$/.test(id));
  if(s?.route)return;
  const retired=old.includes(a.id)&&!(a.id==='stat'&&a.place==='wind');
  if(!retired&&!numeric&&!(s?.index>3&&!s.route)&&!(s?.index===3&&a.place==='training'))return;
  const saved={id:a.id,place:a.place,status:a.status,count:a.count,journal:s};
  const legacyHunts={hunt:'mushroom_slime',watch:'mushroom_slime',test:'crystal_slime'};
  // Old journal slot 13 stored mushroom kills before the pickup counter.
  const key=s?.index===12&&a.place==='mushroom'?'mushroom_slime':legacyHunts[a.id];
  const count=s?.active?.counts?.[0]??a.count;
  const pending={};
  if(key&&!a.levelGoal&&(s?.active||a.status==='active')&&Number.isInteger(count)&&count>0)
   pending[key]=count;
  // Paid hunts must not pay a second time under their new IDs.
  for(const [id,monster] of Object.entries(legacyHunts)){
   const receipt=a.history[id]??(id==='hunt'?a.history['windhaven:13']:null);
   if(!receipt)continue;
   const row=rows.find(q=>q.objectives[0].monsterId===monster);
   if(row)a.history[row.id]??=receipt;
  }
  const history=rows.slice(0,3).map(q=>q.id);
  j.windhaven={version:1,pace:2,route:1,index:3,history,items:{corrupted_leaf:1,...s?.items},
   active:null,legacyTraining:saved,pendingKills:pending};
  a.place='windhaven';
  Object.assign(p,{x:2930,y:GROUND,vx:0,vy:0});
  for(const name of ['actorCue','actorX','actorPlace','actorPlayerX','crystalX','afterTraining','returnToTown','huntTrip'])delete a[name];
 }
 function restore(){
  const a=p.story;
  if(!a)return;
  const old=['stat','gear','skill','avoid','drill','hunt','paths','watch','test','boss','try','gate'];
  if(!a.chapter&&!keys.includes(a.id)&&!old.includes(a.id))return;
  const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
  j.entries??={};
  for(const key of ['pins','muted'])if(!Array.isArray(j[key]))j[key]=[];
  for(const key of ['pins','muted'])if(Array.isArray(j[key])&&j[key].includes('caldeon:bran'))
   j[key]=[...new Set(j[key].map(id=>id==='caldeon:bran'?'caldeon:armorMerchant':id))];
  a.history??={};
  restoreTraining(a,j,old);
  const paid=!j.windhaven?.debugReplay&&(p.job||old.includes(a.id)||a.history['windhaven:03']||a.history.patrol||a.id==='patrol'&&['done','training'].includes(a.status));
  const index=paid?3:a.id==='rescue'&&a.status==='done'?2:Math.max(0,keys.indexOf(a.id));
  if(!j.windhaven||paid&&j.windhaven.index<3||index===2&&j.windhaven.index<2){
   const active=index===2&&a.id==='patrol'&&a.status==='active'?{counts:[a.count||0],seen:[]}:null;
   j.windhaven={version:1,pace:2,index,history:rows.slice(0,index).map(q=>q.id),items:{corrupted_leaf:1},active};
  }
  a.chapter=1;
  api.skipRetired(j.windhaven);
  // Earlier saves can contain the arrival but not every intermediate receipt.
  // Only repair a proven voyage. Never infer a destination from level alone.
  const w=j.windhaven,journey=['destinationJob','farewellJob','passageJob','arrivedJob'];
  if(p.job&&Object.hasOwn(api.paths||{},p.job)&&p.level>=10&&!w.debugReplay&&
    (w.arrivedJob===p.job||w.destinationJob===p.job&&Array.isArray(w.history)&&w.history.includes(api.trialId))&&
    journey.every(k=>w[k]==null||w[k]===p.job)){
   for(const k of journey)w[k]??=p.job;
  }
  // The first oath can be interrupted before the player has a job. A named
  // arrival proves a return trip. Without it, require all three departure
  // receipts AND the matching dock, never a paid ticket still in the harbor.
  const route=w.arrivedJob??w.destinationJob;
  if(!p.job&&!p.secondJob&&p.level>=10&&!w.debugReplay&&w.index===rows.length&&
    ['mage','archer','fighter'].includes(route)&&journey.every(k=>w[k]==null||w[k]===route)&&
    (j.firstOath?.job==null||j.firstOath.job===route)&&
    !Object.values(api.paths).some(path=>w.items?.[path.ticket]>0)){
   const map=MAPS[Story.ids[a.place]],local=map?.landingJob??map?.journey?.job;
   const ashore=a.place==='landing_'+route&&map?.landingJob===route&&w.farewellJob===route&&w.passageJob===route;
   if((local==null||local===route)&&(w.arrivedJob===route||ashore)){
    for(const k of journey)w[k]??=route;
   }
  }
  // Older builds saved the landing and shared cooldown but could miss the quest event.
  const journal=j.windhaven;
  if(journal.patrol?.stage===8&&p.level<15)journal.patrol.training15=true;
  if(journal.index===7&&journal.active){
   if(awaitingScroll()&&journal.active.scrollUsed==null)
    journal.active.scrollUsed=a.place==='windhaven'&&a.consumables?.until?.scroll>0;
   if(current()?.status==='ready')journal.atCamp=false;
  }
  const lesson=rows[j.windhaven.index]?.id;
  if(workshop(lesson)&&!a.forgeBladeUid)StoryLedger.lessonBlade(p,activeCharacterSlot,false,lesson===api.optionId);
  if(j.windhaven.index===2)a.place='wind';
  sync();
 }
 // Only the current forest population owns these timers. Initial entry stays instant.
 const pending=[];
 function respawn(dt){
  if(!pending.length)return;
  const plan=spawnInfo();
  if(!plan){pending.length=0;return}
  for(let i=pending.length-1;i>=0;i--){
   if((pending[i]-=dt)>0)continue;
   pending.splice(i,1);
   if(mobs.filter(m=>m.source==='story'&&m.alive).length<plan.cap)
    Story.summon(p.x<WORLD/2?WORLD-300:640,false,'story');
  }
 }
 function arrive(){
  pending.length=0;
  if(!completed())return;
  const s=state(),map=place();
  if(promoted()&&map==='boriyeoul'&&s.patrol?.stage===8&&!s.patrol.training15&&p.level>=15){
   s.patrol.stage=9;
   save();hud();
  }
  if(s.palaceStep===12&&map==='caldeonAcademy')s.palaceStep=13;
  if(!s.route&&(map==='windhaven'||trail(map)&&map!=='wind')){
   p.story.journal.windhaven={...s,route:1};
   sync();
  }
  if(map==='camp'&&(s.index===6&&current()?.status==='ready'||s.index===7&&current()?.status!=='ready'))s.atCamp=true;
 }
 function changed(action,q,event){
  if(!p.story.chapter)return;
  const n=rows.findIndex(r=>r.id===q.id)+1,a=p.story;
  const from=a.actorX??480,replaying=state()?.debugReplay;
  sync();
  if(action==='report'){
   if(n===1)Object.assign(a,{actorCue:'rescue',actorPlace:'wind',actorPlayerX:p.x});
   if(n===3)Object.assign(a,{actorCue:'leonExit',actorFrom:from,actorPlayerX:p.x,actorPlace:'wind'});
   const book=a.history??={};
   const hunt=hunts.get(q.objectives[0].mapId)?.id===q.id;
   // F8 resets XP but retains the original receipts. Only an actual new
   // hunt report in this journal earns replay XP. Skips never come here.
   const paid=book[q.id]||(replaying&&keys[n-1]&&book[keys[n-1]]);
   const journal=state();
   const replayHunt=hunt&&(replaying||journal.huntReports)&&journal.history.at(-1)===q.id&&!journal.huntReports?.[q.id];
   if(!paid||replayHunt){
    const r=reward(n-1);
    if(replayHunt)(journal.huntReports??={})[q.id]=r;
    if(!paid)book[q.id]=r;
    p.coins=(p.coins||0)+r.coins;
    if(r.xp)gainXP(r.xp);
    if(q.id===api.forgeId)r.itemLabel=event?.pending?'강철 사냥칼 · 가방이 가득 차 수령 대기 중':'강철 사냥칼 × 1';
    if(q.id===api.smithId)r.bladeUid=a.forgeBladeUid;
    if(q.id===api.trialId)r.itemLabel=api.paths[event.path].town+'행 승선권 × 1';
    if(n!==1&&n!==4&&n!==8&&q.id!==api.levelId&&q.id!==api.backId&&!workshop(q.id))StoryRewards.show(q,r);
   }
  }
  if(n<=3&&action!=='record'&&!(n===3&&action==='report'))Story.refreshChapter();
 }
 // The academy patrol has its own journal. The caravan event owns rabbitKills and rabbitScene.
 const patrols=[
  ['cloverPatrol','첫 임무 · 네잎풀 초원','cloverMeadow','cloverRabbit','클로버 토끼'],
  ['puffPatrol','두 번째 임무 · 민들레 바람길','dandelionWay','puffRabbit','솜털토끼']
 ];
 // Stage 4 belongs to saves that already reported the old Lv.13 order.
 // A fixed fifth of the order's level cost, independent of the level at report time.
 const barleyOrders=[
  ['dewbrookMeadow','이슬내 징검다리','이슬내 초원의 징검다리를 건너는 짐꾼들을 위해',50,13],
  ['poppyHill','꽃바람 언덕의 수레길','꽃바람 언덕에서 수레를 뒤쫓는',55,14],
  ['barleyFields','수확을 앞둔 들녘','보리여울의 첫 수확을 지키기 위해 황금보리 들녘에서',60,14]
 ];
 function barleyOrder(i){
  const [field,title,lead,total,level]=barleyOrders[i];
  const map=Story.ids[field],m=MAPS[map];
  return {field,title,lead,total,level,map,name:m.mob,monster:m.prairie,xp:Math.round(xpToNextLevel(level)/5)};
 }
 function debugPatrols(){
  const home='caldeonAcademy',npcId='knightCommander';
  const row=(key,title,stage,level,field,extra)=>({id:'caldeon:'+key,title,stage,level,field,home,npcId,...extra});
  return [
   row('patrolOrders','전사의 첫 임무',0,10),
   ...patrols.map(([id,title,field],i)=>row(id,title,i+1,MAPS[Story.ids[field]].min,field)),
   row('patrolLevel','다음 임무를 위한 수련',3,12,'dandelionWay',{need:13}),
   row('barleyOrders','보리여울의 전갈',4,13),
   ...barleyOrders.map(([field,title,,,lv],i)=>row(field,title,i+5,lv,field)),
   row('training15','파견 전 마지막 수련',8,14,'barleyFields',{need:15}),
   row('boriyeoul','보리여울로',8,15,'barleyFields',{visit:true})
  ];
 }
 function patrol(){
  if(!promoted())return null;
  const book=state().patrol,stage=book?.stage??0;
  if(stage>=9)return null;
  if(stage===4)return {stage,ready:p.level>=13,xp:0};
  if(stage===8)return book.training15?
   {stage,training15:true,ready:p.level>=15,xp:0,field:'barleyFields'}:{stage,field:'boriyeoul'};
  if(stage>=5){
   const order=barleyOrder(stage-5);
   const qualified=p.level>=15||p.level===14&&p.xp+order.xp>=xpToNextLevel(14);
   return {stage,count:book.count,ready:book.count>=order.total,qualified,...order};
  }
  const row=patrols[stage-1],count=row?book.count:0;
  const ready=row?count>=60:stage===3&&p.level>=13;
  const xp=row?Math.round(xpToNextLevel(10+stage)*.2):0;
  const qualified=p.level>=13||p.level===12&&p.xp+xp>=xpToNextLevel(12);
  return {stage,count,ready,xp,qualified,field:row?.[2],monster:row?.[3],name:row?.[4]};
 }
 function finishPatrol(task){
  const now=patrol();
  if(place()!=='caldeonAcademy'||!now||now.stage!==task.stage||now.stage&&!now.ready)return;
  const book=state().patrol??={stage:0,count:0,paid:{}};
  const unpaid=now.xp&&!book.paid[now.stage];
  if(unpaid)book.paid[now.stage]=now.xp;
  if(now.training15){
   delete book.training15;
   book.reported15=true;
  }else book.stage++;
  book.count=0;
  if(now.stage===7&&!now.qualified)book.training15=true;
  // gainXP saves immediately, so commit the report and its follow-up first.
  if(book.stage===3&&!now.qualified)book.levelOrder=true;
  else if(now.stage>=2&&now.stage<=4)book.stage=5;
  if(unpaid)gainXP(now.xp);
  save();hud();
 }
 function patrolLog(quests){
  const j=state().patrol,stage=j?.stage??0,home=Story.ids.caldeonAcademy;
  function push(id,title,description,map,objective,done,xp=0){
   const hunt=objective.kind==='kill',report=map===home&&!done&&(hunt||id==='patrolLevel'||id==='training15');
   quests.push({id:'caldeon:'+id,title,description,map,requestMap:home,region:MAPS[map].name,
    npc:'기사단장',npcId:'knightCommander',targetNpcId:map===home?'knightCommander':undefined,
    reportNpcId:hunt?'knightCommander':undefined,monsterId:hunt&&!done&&!report?objective.monsterId:null,
    level:id==='patrolLevel'?12:id==='barleyOrders'?13:10,type:'main',status:done?'completed':report?'ready':'active',claimed:done,
    reward:xp?{xp,coins:0,items:[]}:null,objectives:[objective]});
  }
  push('patrolOrders','전사의 첫 임무','훈련소의 기사단장에게 첫 임무를 받자.',home,
   {kind:'talk',label:'기사단장과 대화',count:Number(stage>0),total:1},stage>0);
  if(!stage)return;
  for(let i=1;i<=Math.min(stage,2);i++){
   const [id,title,field,monsterId,name]=patrols[i-1],done=stage>i,count=done?60:j.count;
   const map=Story.ids[field],report=count===60;
   push(id,title,MAPS[map].name+'에서 '+name+' 60마리를 처치하고 기사단장에게 보고하자.',
    report?home:map,{kind:'kill',label:name+' 토벌',monsterId,map,count,total:60},
    done,done?j.paid[i]:patrol().xp);
   quests.at(-1).level=10+i;
  }
  if(j.levelOrder)push('patrolLevel','다음 임무를 위한 수련','13레벨을 달성하고 기사단장에게 돌아가자.',
   p.level>=13?home:Story.ids.dandelionWay,p.level>=13?{kind:'talk',label:'기사단장에게 보고하기',count:Number(stage>=4),total:1}:
    {kind:'level',label:'13레벨 달성',count:p.level,total:13},stage>=4);
  if(stage===4)push('barleyOrders','보리여울의 전갈','기사단장에게 다음 임무를 받자.',home,
   {kind:'talk',label:'기사단장과 대화',count:0,total:1},false);
  for(let i=0;i<3&&stage>=5+i;i++){
   const q=barleyOrder(i),done=stage>5+i,report=!done&&j.count>=q.total;
   push(q.field,q.title,q.lead+' '+q.name+' '+q.total+'마리를 토벌하고 칼데온 기사단 훈련소로 돌아가 기사단장에게 보고하자.',
    report?home:q.map,{kind:'kill',label:q.name+' 토벌',monsterId:q.monster,map:q.map,count:done?q.total:j.count,total:q.total},
    done,done?(j.paid?.[i+5]??q.xp):q.xp);
   quests.at(-1).level=q.level;
  }
  if(j.training15||j.reported15){
   const ready=p.level>=15;
   push('training15','파견 전 마지막 수련','15레벨을 달성한 뒤 칼데온 기사단 훈련소에서 기사단장에게 보고하자.',
    ready?home:Story.ids.barleyFields,ready?{kind:'talk',label:'기사단장에게 보고하기',count:Number(!!j.reported15),total:1}:
     {kind:'level',label:'15레벨 달성 후 기사단장에게 보고',count:p.level,total:15},!!j.reported15);
   quests.at(-1).level=14;
  }
  if(stage>=8&&!j.training15){
   const done=stage===9;
   push('boriyeoul','보리여울로','황금보리 들녘 왼쪽 포탈로 보리여울 마을에 들어가자.',Story.ids.boriyeoul,
    {kind:'visit',label:'보리여울 마을 도착',count:Number(done),total:1},done);
   quests.at(-1).level=15;
  }
 }
 function record(kind,key,extra={}){
  if(kind==='kill'&&promoted()){
   const task=patrol(),m=extra.mob;
   if(!task?.monster||task.ready||task.monster!==key||task.field!==place()||
      !m?.paid||m.alive!==false||m.monsterId!==key||!mobs.includes(m)||m.site?.last||m.patrolCounted)return false;
   m.patrolCounted=true;
   const book=state().patrol;
   book.count++;
   if(task.stage>=5&&book.count===task.total)
    msg(task.title+' · 토벌 목표 달성! 기사단장에게 보고하세요.');
   return true;
  }
  // AscentHunt only emits this event after validating the spawn and paying it once.
  if(kind==='kill'&&state()?.palaceStep===11&&MAPS[p.map]?.rabbit&&(MAPS[p.map].rabbit===key||extra.mob?.site?.last)){
   const mob=extra.mob,kills=state().rabbitKills;
   const species=key==='cloverRabbit'?'clover':key==='puffRabbit'?'fluff':null;
   if(!species||!kills||kills[species]>=15||!mob?.paid||mob.alive||mob.monsterId!==key||!mobs.includes(mob))return false;
   if(kills.clover+kills.fluff>=25&&!mob.site?.last)return false;
   kills[species]++;
   if(kills.clover+kills.fluff===25)state().rabbitScene='cry';
   if(kills.clover+kills.fluff===30)state().rabbitScene='run';
   save();return true;
  }
  if(!on())return false;
  return api.record(activeCharacterSlot,current().id,{kind,key,...extra});
 }
 function targetMap(){
  const q=current();
  return q.targetMapId||'crystal';
 }
 function open(e){
  if(!completed()&&on())return e.to==='wind'&&(e.from??place())==='ruins';
  if(!completed()||p.story.actorCue)return false;
  const from=e.from??place();
  if(e.kind==='sanctuary')return from==='hall'||p.level>=10;
  if(e.kind==='cityGate')return !!state().gatePermit;
  if(e.ascent)return true;
  return from==='wind'&&e.to==='windhaven'||from==='windhaven'&&e.to==='wind';
 }
 function route(){
  if(completed()&&!on()&&state().destinationJob&&place()==='windhaven')return Windhaven.linksFrom('windhaven').find(e=>e.to==='leafHarbor');
  if(completed()&&!on()&&!state().route)return Windhaven.linksFrom(place()).find(e=>!e.ascent&&open(e));
  if(!on())return;
  if(awaitingScroll())return;
  if(current()?.id===api.levelId&&current().status==='active'&&
    (MAPS[p.map].ascent!=null||MAPS[p.map].huntLevel||place()==='wind'))return;
  const target=targetMap(),goal=target==='mentor'?'windhaven':target,from=place();
  if(goal===from||!Story.here()&&from!=='hall')return;
  const queue=[[from,null]],seen=new Set([from]);
  for(const [id,first] of queue)for(const e of Windhaven.linksFrom(id)){
   if(seen.has(e.to)||!open(e))continue;
   if(e.to===goal)return first||e;
   seen.add(e.to);queue.push([e.to,first||e]);
  }
 }
 function handlesPortal(){return travel()&&!!MAPS[p.map]?.fieldLinks?.length}
 function portal(){
  if(!handlesPortal()||StoryTrial.active()||window.leafLoading||Story.paused||menuOpen)return false;
  const links=MAPS[p.map].fieldLinks;
  const near=e=>Math.abs(p.x-e.x)<=e.rangeX&&Math.abs(p.y-e.y)<=e.rangeY;
  if(!p.story.raidEnd&&!p.story.actorCue&&completed()&&!state().gatePermit&&
     links.some(e=>e.kind==='cityGate'&&near(e)))return LeafHarbor.guardTalk(true);
  const e=links.find(e=>open(e)&&near(e));
  return !!e&&!p.story.raidEnd&&cross(e.from,e.to);
 }
 function cross(from,to){
  if(!travel()||p.story.raidEnd||StoryTrial.active()||!MAPS[p.map].fieldLinks?.some(e=>e.from===from&&e.to===to&&open(e)))return false;
  return enterFrom(from,to);
 }
 // The palace escort is a one-time scene, never a traversable palace link.
 function escortToAcademy(){
  if(place()!=='caldeonPalace'||state()?.palaceStep!==3||!travel()||p.story.raidEnd||StoryTrial.active())return false;
  return enterFrom('caldeonCity','caldeonAcademy');
 }
 function enterFrom(from,to){
  const first=from==='wind'&&to==='windhaven'&&!p.story.consumables?.visited?.windhaven;
  const dest=Windhaven.arrival(from,to,first);
  if(!dest)return false;
  loadMap(index(to),dest.dir===-1);
  p.x=to==='caldeonCity'&&from==='caldeonGate'&&!state().cityIntro?cityStart:dest.x;
  p.y=dest.y;p.dir=dest.dir||1;
  cam=cameraForPlayer();save();return true;
 }
 // Keep the forest population alive through the last kill, report and later visits.
 // A quest tool occupies the weapon hand without adding a sellable gear roll.
 const hasBroom=()=>!p.job&&state()?.palaceStep>=4;
 const broomWorn=()=>hasBroom()&&state().broomEquipped===true&&!p.gear?.equipped?.blade;
 function toggleBroom(unequip){
  if(!hasBroom())return false;
  const book=state(),uid=p.gear?.equipped?.blade;
  if(uid&&!unequip?.(uid))return false;
  if(state()!==book||p.gear?.equipped?.blade)return false;
  book.broomEquipped=!!uid||!book.broomEquipped;
  save();hud();return true;
 }
 const dustCount=10;
 const dustKey=()=>state()?.palaceStep===14?'atonementDust':state()?.palaceStep===7?'roomDust':state()?.palaceStep>=8?'academyDust':'dustCleared';
 const cleared=()=>state()?.[dustKey()]||0;
 const dustMap=()=>state()?.palaceStep===8?'caldeonAcademy':'caldeonBarracks';
 const cleaning=()=>hasBroom()&&[4,7,8,14].includes(state().palaceStep)&&place()===dustMap();
 const swept=i=>!!(cleared()&(1<<i));
 function dustTotal(mask=cleared()){
  let count=0;
  for(let i=0;i<dustCount;i++)if(mask&(1<<i))count++;
  return count;
 }
 const quota=()=>[8,14].includes(state().palaceStep)?5:dustCount;
 const needsBroom=()=>cleaning()&&dustTotal()<quota();
 function populateDust(){
  if(!cleaning())return;
  const outside=state().palaceStep===8,width=MAPS[p.map].width;
  for(let i=0;i<quota();i++){
   if(swept(i))continue;
   const x=outside?460+i*110:Math.round(390+i*(width-560)/(quota()-1));
   mobs.push(Object.assign(spawn(x,GROUND),{storyMob:true,source:'cleaning',dust:true,dustIndex:i,
    name:'먼지구름',level:0,hp:3,maxHP:3,xp:0,touch:0}));
  }
 }
 function sweep(m,kind){
  return kind==='basic'&&broomWorn()&&cleaning()&&mobs.includes(m)&&!swept(m.dustIndex);
 }
 function spawnInfo(){
  const level=MAPS[p.map]?.huntLevel;
  if(level&&completed())return {boss:false,level,cap:MAPS[p.map].highlands?.patrol?.capacity??24};
  if(place()!=='wind'||!(completed()||on()&&number()===3&&current()?.status!=='available'))return;
  return {boss:false,cap:MAPS[p.map].highlands?.patrol?.capacity??6};
 }
 function kill(m,kind){
  if(m.dust){
   if(m.alive!==false||m.hp!==0||!sweep(m,kind))return;
   state()[dustKey()]=cleared()|(1<<m.dustIndex);
   // Leave the defeated sprite for the engine's short death animation.
   save();hud();return;
  }
  if(!spawnInfo()||!m.storyMob||m.source!=='story'||m.storyBoss||m.alive!==false||
     m.monsterId!==StoryField.monsterId(MAPS[p.map],false,'story')||!mobs.includes(m))return;
  const level=MAPS[p.map].huntLevel;
  const loot=level||completed()?{coins:2+Math.floor(Math.random()*3),item:StoryLedger.fieldGear(p,activeCharacterSlot,place())}:
   StoryLedger.defeat(p,activeCharacterSlot,m,Story.current(),kind);
  if(on()&&current()?.status==='active')record('kill',m.monsterId,{mob:m});
  mobs=mobs.filter(x=>x!==m);
  Story.scatter(m,loot);
  pending.push(m.t>0?m.t:14);
  gainXP(huntXP(place()));
  save();hud();
 }
 const marker=()=>completed()&&!on()&&state().destinationJob?null:completed()?(state().atCamp?(place()==='camp'?1160:null):(place()==='windhaven'?3050:null)):
  on()&&number()>=2&&place()==='wind'&&!p.story.actorCue?p.story.actorX??480:null;
 const awaitingScroll=()=>number()===8&&current()?.status==='active'&&next(current())?.kind==='scroll';
 function focus(){
  if(MAPS[p.map]?.caldeon||MAPS[p.map]?.landingJob)return LeafHarbor.capitalFocus(place());
  if(place()==='leafHarbor')return LeafHarbor.focus();
  if(awaitingScroll())return [];
  if(current()?.id===api.trialId&&place()==='windhaven'&&current().status==='active')
   return [Windhaven.sanctuary.x,GROUND,'dropThrough','빛이 새어 나오는 성소 입장',true];
  if(current()?.id===api.bossId&&current().status==='ready'&&place()==='windhaven')
   return [marker(),GROUND,'talk','생명의 샘 오른쪽에서 레온과 대화'];
  if(workshop(current()?.id)&&place()==='windhaven'){
   const option=current().id===api.optionId;
   if(current().status!=='active')return [marker(),GROUND,'talk',current().status==='ready'?(option?'레온에게 바꾼 옵션 보여 주기':'레온에게 강화한 칼 보여 주기'):'레온과 대화'];
   const row=p.gear.inventory.find(r=>r.uid===p.story.forgeBladeUid);
   if(row?.pending)return [];
   return [Windhaven.npc('windhaven_smith').x,GROUND,'talk',option?'보든에게서 강철 사냥칼 추가 옵션 변경':'보든에게서 강철 사냥칼 +1 강화'];
  }
  if(current()?.id===api.forgeId&&place()==='windhaven')return [marker(),GROUND,'talk','레온과 대화'];
  if(current()?.id===api.backId&&marker()!=null)return [marker(),GROUND,'talk',place()==='camp'?'야영지의 레온과 대화':'레온과 대화'];
  if(number()===8&&place()==='camp'&&current()?.targetNpcId==='camp')return [MAPS[p.map].campMerchant.counterX,GROUND,'talk','타라와 대화'];
  if(number()===8&&place()==='camp'&&current()?.targetNpcId==='leon')return [marker(),GROUND,'talk','레온과 대화'];
  const edge=route();
  if(edge)return [edge.x,edge.y,'dropThrough',MAPS[index(edge.to)].name+' 입장',true];
  if(current()?.status==='active'){
   if(number()===4&&place()==='windhaven')return [2700,GROUND,'talk','생명의 샘 등록'];
   return [];
  }
  return marker()==null?[]:[marker(),GROUND,'talk','레온과 대화'];
 }
 function instruction(){
  const resume=passageHint();
  if(resume)return resume;
  if(place()==='leafHarbor'||MAPS[p.map]?.caldeon||MAPS[p.map]?.landingJob)return focus()[3]||'';
  if(current()?.id===api.trialId){
   const q=current();
   if(q.status==='active')return '동쪽 성소에서 네 직업 체험 · '+q.objectives.filter(o=>o.count).length+'/4';
   return q.status==='ready'?'바람결 마을 레온에게 원하는 직업 말하기':'바람결 마을 레온과 대화';
  }
  if(completed()&&!on()&&state().destinationJob&&place()==='windhaven')return state().farewellJob===state().destinationJob?'바람잎 항구에서 미라와 대화':'바람잎 항구에서 레온과 만나기';
  if(completed()&&!on())return state().route?'':place()==='wind'?'오른쪽 포탈로 바람결 마을 이동':'';
  if(!on())return '';
  if(current().id===api.bossId&&current().status==='ready'){
   if(place()==='windhaven')return focus()[3];
   const path=focus()[3]||'바람결 마을로 이동';
   return '바람결 마을의 레온에게 보고 · '+path+(place()==='camp'?' 또는 타라의 바람결 마을 귀환 주문서 사용':'');
  }
  if(current().id===api.levelId&&current().status==='active')return '사냥터에서 10레벨 달성 · 현재 Lv.'+p.level;
  if(current().id===api.bossId&&current().status==='active'&&place()==='darkSanctum')return '오른쪽 붉은 포탈로 암흑잎의 봉인전 입장';
  if(awaitingScroll())return place()==='windhaven'?'마을 밖에서 주문서로 바람결 마을 귀환':'야영지나 사냥터에서 주문서로 바람결 마을 귀환';
  if(workshop(current()?.id))return focus()[3]||'장비 가방 한 칸을 비워 강철 사냥칼 받기';
  if(number()===8||current()?.id===api.forgeId||current()?.id===api.backId)return focus()[3]||current().title;
  if(number()>=5&&current().status==='active'&&place()===targetMap()){
   const o=next(current());return o.label+' · '+o.count+' / '+o.total;
  }
  if(number()===3&&current().status==='active')return '풀방울 처치 · '+current().objectives[0].count+' / 30';
  return focus()[3]||current().title;
 }
 function guide(){
  const q=current(),o=q&&next(q);
  // Only a portal may be a navigation target during a hunt.
  if(q?.status==='active'&&!q.targetNpcId&&place()===targetMap()&&
     ['kill','collect','level'].includes(o?.kind))return;
  const [x,y,key,label,portal]=focus();
  if(key==='move'&&!portal)return;
  if(!label)return;
  if(portal&&p.y<GROUND-20)return ['dropThrough','아래로 내려가 포탈 찾기',x,GROUND-35];
  const map=MAPS[p.map],reach=map?.caldeon?(map.spring?.x===x?map.spring.rangeX:83):100;
  if(key==='talk'&&Number.isFinite(x)&&Math.abs(x-p.x)>reach)return [x<p.x?'left':'right',label,x,y-160];
  return [portal&&Math.abs(x-p.x)>62?(x<p.x?'left':'right'):key,label,x,y-(portal?252:160),'',portal];
 }
 // F8 starts paid quests again without changing their payout receipts.
 // Early stages use the original story IDs. Later ones have their own journal IDs.
 function debugStages(){
  return rows.map((q,i)=>({id:keys[i]??q.id,title:q.title,place:q.giverMapId,lv:q.level}));
 }
 function debugStart(id){
  const index=debugStages().findIndex(q=>q.id===id),a=p.story;
  if(index<0||!a||p.job)return false;
  const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
  j.windhaven={version:1,pace:2,index,history:rows.slice(0,index).map(q=>q.id),items:{corrupted_leaf:1},active:null,debugReplay:true,huntReports:{}};
  a.chapter=1;
  if(index>=keys.length){
   const row=rows[index];
   Object.assign(j.windhaven,{route:1,atCamp:row.giverMapId==='camp'});
   a.place=row.giverMapId;
   if(!a.items.includes('검은 잎'))a.items.push('검은 잎');
   if(row.giverMapId==='camp'){
    // The return scroll checks the actual town visit record.
    const supplies=a.consumables??={version:1,counts:{},until:{},visited:{}};
    (supplies.visited??={}).windhaven=true;
   }
   if(workshop(row.id)){
    if(!p.gear?.claimed?.['story.leonForgeBlade'])StoryLedger.grantLeonBlade(p,activeCharacterSlot);
    const blade=StoryLedger.lessonBlade(p,activeCharacterSlot,true);
    if(row.id===api.optionId&&blade&&blade.enhance===0)blade.enhance=1;
    p.coins=Math.max(row.id===api.smithId?12:6,p.coins||0);
   }
  }
  sync();return true;
 }
 function debugNear(){
  const x=focus()[0];
  if(!Number.isFinite(x)||current()?.targetMapId!==place()||!current()?.targetNpcId)return false;
  Object.assign(p,{x:x-60,y:GROUND,vx:0,vy:0,dir:1});cam=cameraForPlayer();return true;
 }
 function debugSkip(){
  if(!on()||number()<=keys.length)return debugFinishPatrol();
  const s=state(),q=current();
  if(q.id===api.optionId)delete p.story.forgeBladeUid;
  const nextStage=debugStages()[s.index+1];
  if(nextStage){
   debugStart(nextStage.id);
   loadMap(index(nextStage.place));debugNear();
  }else{
   p.story.journal.windhaven={...s,index:s.index+1,history:[...s.history,q.id],active:null};
   if(q.id===api.bossId)p.story.journal.windhaven.atCamp=false;
   sync();
  }
  return true;
 }
 // F8 skips the field report without issuing rewards or recording fake kills.
 function debugFinishPatrol(){
  if(!on()||place()!=='wind'||current()?.id!=='windhaven:03')return false;
  const s=state();
  p.story.journal.windhaven={...s,index:s.index+1,history:[...s.history,current().id],active:null};
  sync();
  if(!mobs.some(m=>m.storyMob&&m.alive))Story.refreshChapter();
  return true;
 }
 const registered=()=>p.story.springs?.active?.spring_windhaven===true;
 const campHunts={
  mapleDusk:{
   offer:['왔구나. 이리 와서 흙바닥을 좀 보렴. 이 갈라진 자국이 단풍뿔 사슴의 발자국이란다.',
    {line:'@발자국이 전부 야영지 쪽으로 나 있어요. 숲에서 뭔가를 피해 온 걸까요?',expression:'worried'},
    '나도 그게 마음에 걸려. 어젯밤엔 사슴들이 모닥불을 보고도 멈추질 않았어. 타라가 겨우 사람들을 피신시켰지.',
    '오른쪽 해질녘 단풍숲에서 날뛰는 단풍뿔 사슴 45마리를 처치하고 돌아오렴. 녀석들이 어디서부터 달려오는지도 잘 봐 두고.'],
   report:[{line:'@사슴들이 달려 나온 곳을 찾았어요. 고목숲 어귀였어요. 그런데 거기서… 제 이름이 들렸어요.',expression:'startled'},
    '누가 널 불렀다고? 목소리를 알아듣겠더냐?',
    {line:'@엘리나 아주머니였어요. 저녁 먹기 전에 돌아오라고… 그날 저한테 하신 말씀 그대로요.',expression:'sad'}]
  },
  whisperWood:{
   offer:['잠깐, 혼자 달려갈 생각은 마라. 어제 타라도 그 숲에서 목소리를 들었단다. 오래전에 잃은 동생의 목소리를.',
    {line:'@그럼 제가 들은 건… 누군가 절 숲으로 끌어들이려고 한 걸까요?',expression:'worried'},
    '먼저 길을 열자. 속삭이는 고목숲에서 가시등 멧돼지 50마리를 처치하고 이리 돌아오렴.',
    '다시 목소리가 들리거든 대답하지 말고 발밑을 봐라. 소리가 어디서 나는지 알 수 있을 게다.'],
   report:[{line:'@발밑을 보라는 말씀이 맞았어요. 땅 위로 드러난 뿌리가 떨릴 때마다 그 목소리가 났어요.',expression:'serious'},
    {line:'@뿌리 끝엔 검은 잎이 돋아 있었어요. 우리 마을에서 주운 잎이랑 똑같았어요.',expression:'startled'},
    '이리 지도를 펼쳐 보렴. 네가 본 뿌리가 뻗어 가던 쪽이… 여기, 옛 성소로구나.']
  },
  darkSanctum:{
   offer:['그 성소에는 돌로 만든 병사들이 서 있단다. 예전엔 길을 잃은 사람도 그 곁에선 안심하고 밤을 보냈지.',
    '그런데 며칠 전부터는 사람만 보면 창을 겨눈다더구나. 검은 잎이 돌 속까지 파고든 모양이야.',
    '고목숲 너머 검게 물든 성소에서 침식된 석상병 55기를 쓰러뜨리고 돌아오렴. 성소 안쪽 문은 아직 넘지 말거라.'],
   report:[{line:'@석상병들이 전부 문을 등지고 있었어요. 마지막 한 기가 무너지자 문 안쪽에서 뭔가 바닥을 긁었어요.',expression:'worried'},
    '…그 소리를 듣고도 내 말을 기억하고 돌아왔구나.',
    {line:'@손잡이까지 잡았어요. 그런데 이번엔 저녁 먹기 전에 돌아오라는 말이 자꾸 생각나서요.',expression:'sad'},
    '잘 돌아왔다. 자, 불 가까이 앉거라. 네 몫은 따뜻하게 데워 뒀다.']
  }
 };
 function statueLines(q){
  if(q.status==='ready')return [
   '네 가지 길을 다 걸어 봤구나. 어땠니? 어느 무기를 쥐었을 때 다시 한 번 해 보고 싶었느냐?',
   {line:'@마지막엔 석상 앞에서 한참을 고민했어요. 이제 알 것 같아요.',expression:'determined'},
   '그래. 네가 고른 길을 듣고 싶구나. 어떤 직업으로 전직하고 싶니?'];
  if(q.status==='active')return ['성소는 바람잎 항구로 가는 길 바로 오른쪽에 있단다. 빛나는 문 앞에서 아래쪽 키를 눌러 보렴.',
   '네 직업으로 수련 상대를 한 번씩 맞혀 보고, 전당 오른쪽 출구로 돌아오너라.'];
  return [bossGreeting,
   '처음 숲에서 만났던 날이 떠오르는구나. 그때는 검을 쥔 네 손이 어찌나 떨리던지.',
   '그런 네가 혼자서 봉인전까지 들어가 그 녀석을 놓아주었어. 정말 잘했다. 네가 참 자랑스럽구나.',
   {line:'@거북이가 사라진 자리에 작은 초록 잎이 남았어요. 그 아이도 이제 편해졌겠죠?',expression:'relieved'},
   '그래. 그 녀석이 마지막으로 길을 하나 더 열어 주었나 보다. 이번엔 네가 갈 길을 말이야.',
   '앞으로도 지금껏 배운 걸 잊지 말거라. 적의 움직임을 읽고, 장비를 손보고, 네 힘을 어디에 쓸지 스스로 정하는 거다.',
   '이제 더 강해지는 길을 알려 주마. 네게 맞는 싸움법을 골라 그 길의 스승에게 배우는 걸 전직이라고 한단다.',
   '전사는 묵직한 대검 한 번으로 앞을 가로막은 적들을 쓸어 내지.',
   '마법사는 마력을 한곳에 모았다가 터뜨려 주변의 적까지 휩쓴단다.',
   '궁수는 멀리서 빈틈을 노려 화살 한 발로 줄지어 선 적을 꿰뚫고,',
   '격투가는 눈 깜짝할 사이에 파고들어 주먹과 발로 연달아 몰아붙이지.',
   {line:'@말로만 들어서는 제가 뭘 잘할지 모르겠어요.',expression:'awkward'},
   '그럴 줄 알았다. 마을 동쪽, 항구로 가는 길을 지나면 금빛이 새어 나오는 성소가 보일 게다.',
   '문 앞에서 아래쪽 키를 누르면 네 영웅의 전당에 들어갈 수 있어. 석상에 말을 걸어 네 직업을 직접 체험해 보렴.',
   '각 직업으로 수련 상대를 한 번씩 맞혀 보고 돌아오너라. 네가 어떤 길을 택할지 벌써 궁금하구나.'];
 }
 function statueTalk(id){
  const q=current(),hero=p,slot=activeCharacterSlot;
  const valid=()=>p===hero&&slot===activeCharacterSlot&&place()==='windhaven'&&p.hp>0&&
   current()?.id===q.id&&current().status===q.status&&marker()!=null&&Math.abs(p.x-marker())<=134&&Math.abs(p.y-GROUND)<=20;
  if(id&&id!=='leon'||!valid())return false;
  const card={...q,npc:'레온',npcId:'leon',alwaysShow:true,total:0};
  StoryDialogue.open({...card,fieldLines:statueLines(q)},'field',()=>{
   if(!valid())return;
   if(q.status==='available')return api.accept(slot,q.id,'leon');
   if(q.status!=='ready')return;
   StoryTrial.choosePath(api.paths,key=>{
    if(!valid()||!Object.hasOwn(api.paths,key))return;
    const {name,town}=api.paths[key];
    StoryDialogue.open({...card,fieldLines:[
     {line:'@저는 '+name+'의 길을 걷고 싶어요.',expression:'determined'},
     '그래, '+name+'라면 '+town+(key==='warrior'?'으로':'로')+' 가거라. 그곳에 네게 전직을 가르쳐 줄 스승이 계신다.',
     {line:'@타라가 알려 준 곳이네요. 바다 건너라던데, 어떻게 가면 돼요?',expression:'neutral'},
     '성소 바로 왼쪽 길이 바람잎 항구로 이어진단다. 거기서 '+town+'행 배를 타면 돼.',
     '자, 이건 '+town+'행 승선권 한 장이다. 잃어버리지 않게 잘 챙기렴.',
     '나도 곧 뒤따라가마. 바람잎 항구에서 만나자.']},'field',()=>{
      if(valid()&&api.report(slot,q.id,'leon',key))msg(town+'행 승선권 × 1 획득');
     });
   });
  });
  return true;
 }
 function trainingLines(q){
  if(q.id===api.trialId)return statueLines(q);
  const n=number(),o=q.objectives[0];
  if(q.id===api.levelId){
   const memory=['아까 네가 말한 그 소리 말이다. 돌바닥을 세 번 긁고, 잠시 멎었다가 또 세 번. 혹시 그랬니?',
    {line:'@네! 레온도 그 소리를 들으셨어요?',expression:'startled'},
    '오래전에 들었지. 그땐 저 문이 활짝 열려 있었단다.'];
   if(q.status==='ready')return ['약속을 지켰구나. 10레벨이 된 걸 보니 이제 그 이야기를 해 줘도 되겠어.',
    {line:'@문 너머에서 바닥을 긁던 게 대체 뭐였어요?',expression:'worried'}];
   if(q.status==='active')return ['아직 서두르지 말거라. 익숙한 사냥터에서 10레벨을 달성하고 돌아오렴.'];
   if(p.level>=10)return [...memory,
    '문을 열기 전에 적어도 10레벨은 되어야겠다고 생각했는데… 벌써 그만큼 자랐구나.',
    {line:'@그럼 이제 그 문 너머에 뭐가 있는지 알려 주실 거죠?',expression:'serious'}];
   return [...memory,'문을 열기 전에 한 가지 약속하자. 사냥터에서 10레벨을 달성하고 내게 돌아오렴. 그때 내가 아는 이야기를 다 해 주마.'];
  }
  if(q.id===api.bossId){
   if(q.status==='ready')return statueLines({status:'available'});
   if(q.status==='active')return ['검게 물든 성소 맨 오른쪽의 붉은 포탈이 봉인전으로 이어진단다.',
    '녀석이 크게 몸을 웅크리면 공격을 멈추고 바닥에 표시된 범위에서 벗어나거라.'];
   return ['문 너머에는 이끼거북 한 마리가 살고 있어. 길을 잃은 아이들을 등에 태워 숲 밖까지 데려다주던 녀석이지.',
    {line:'@혹시… 레온도 그 등에 타 보셨어요?',expression:'neutral'},
    '그래. 내가 처음으로 저 숲에서 길을 잃었을 때였단다.',
    '타라가 문틈으로 녀석을 봤대. 등껍질을 뒤덮은 검은 뿌리가 문밖으로 뻗어 고목숲까지 이어져 있더구나.',
    '검게 물든 성소 맨 오른쪽에 붉은 포탈이 있어. 그 너머가 암흑잎의 봉인전이야.',
    '부탁하마. 잠식된 이끼거북을 쓰러뜨려 주렴. 녀석의 힘이 다할 무렵엔 특히 조심해라.',
   '일이 끝나면 바람결 마을로 돌아오렴. 생명의 샘 오른쪽에서 기다리마.'];
  }
  if(q.id===api.backId)return q.status==='available'?[
   '이제 준비가 됐구나. 다시 모닥불 야영지로 가 보자.',
   '타라가 급히 기별을 보내왔어. 숲에서 짐승들이 떼지어 내려오고 있다더구나.',
   '내가 먼저 가서 사람들을 살피마. 넌 물안개 계곡을 지나 야영지로 오렴. 모닥불 옆에서 기다리마.']:
   ['모닥불 야영지에서 만나자꾸나.'];
  const hunt=campHunts[o.mapId];
  if(hunt&&o.kind==='kill'){
   if(q.status==='available')return hunt.offer;
   if(q.status==='ready')return hunt.report;
   return ['아직 '+(o.total-o.count)+(o.key==='blightGuard'?'기':'마리')+' 남았구나. 서두르지 마라. 난 여기서 기다리마.'];
  }
  if(q.id===api.optionId){
   if(q.status==='ready')return [
    '어디 보자. 아까와는 다른 힘이 깃들었구나. 칼날은 어떠냐?',
    {line:'@날은 그대로예요. 강화한 힘도 남아 있고요!',expression:'happy'},
    '그래. 다음엔 새로 뽑은 옵션이 네 싸움에 더 도움이 될지 생각해 보고 고르렴.'];
   if(q.status==='active')return ['보든에게 가서 옵션 재설정을 고르렴. 강화한 강철 사냥칼에 새 옵션을 적용하고 내게 돌아오너라.'];
   return ['칼 이름 아래를 다시 보렴. 고유 공격력 밑에 있는 한 줄, 그게 추가 옵션이야.',
    {line:'@칼은 마음에 드는데, 저 한 줄만 바꿀 수도 있나요?',expression:'neutral'},
    '물론이지. 보든에게 옵션 재설정을 부탁해 보렴. 고유 공격력과 강화 단계는 그대로 남고, 추가 옵션의 줄 수도 같단다.',
    '추가 옵션의 수치는 고유 옵션 등급까지만 나와. 이 칼은 고유 공격력이 희귀니까 추가 옵션도 희귀 수치까지 나올 수 있지.',
    '이 칼은 새 옵션을 뽑을 때마다 6코인이 들어. 마음에 안 들면 기존 옵션을 남겨도 돼. 쓴 코인은 돌아오지 않으니 잘 살펴보렴.',
    '이번엔 방금 강화한 강철 사냥칼에 새 옵션을 한 번 적용해 보렴. 어떻게 달라졌는지 내게도 보여 주겠니?'];
  }
  if(q.id===api.smithId){
   if(q.status==='ready')return [
    '어디 한번 보자. 날이 한결 반듯해졌구나. 직접 해 보니 어떤 차이가 있더냐?',
    {line:'@공격력이 8에서 9로 올랐어요. 그런데 칼 이름은 여전히 흰색이에요.',expression:'awkward'},
    '그래, 그 차이를 기억해 두렴. 이번엔 칼에 깃든 다른 힘을 살펴보자꾸나.'];
   if(q.status==='active')return ['샘 왼쪽에 보든의 대장간이 있단다. 내가 준 강철 사냥칼을 +1로 강화해서 보여 주렴.'];
   return ['자, 이번엔 네 손으로 해 볼 차례다. 내가 준 강철 사냥칼을 가지고 샘 왼쪽 대장간으로 가 보렴.',
    '보든에게 칼을 맡기면 돼. 첫 강화에는 6코인이 든단다. +1까지만 강화해서 내게 보여 주겠니?'];
  }
  if(n===4){
   if(q.status==='available'&&registered())return [
    '벌써 이 마을의 샘에 등록했구나. 생명의 샘을 쓰는 법은 어떻게 알았니?',
    {line:'@햇살잎 마을에서 미아 선생님이 가르쳐 주셨어요. 낯선 마을에 가면 꼭 샘부터 찾으라고요.',expression:'happy'},
    '좋은 가르침을 받았구나. 그럼 수련을 시작하자.'];
   if(q.status==='ready')return ['잘했다. 이젠 길을 잃어도 이 마을로 돌아올 수 있겠구나.'];
   return ['먼저 마을 한가운데 있는 생명의 샘에 등록하고 오너라. 황금빛 잎사귀가 달린 샘이다.',
    '난 샘 오른쪽에서 기다리마.'];
  }
  if(n===7&&q.status==='ready'&&place()!=='camp')return [
   '수달은 다 잡았구나. 이제 물안개 계곡 오른쪽 끝으로 가거라. 모닥불 야영지에서 만나자.'];
  if(q.status==='active')return ['아직 '+(o.total-o.count)+'마리 남았구나. '+(n===7?'다 잡으면 계곡 너머 모닥불 야영지로 오너라.':'다 잡고 이곳으로 돌아오너라.')];
  if(q.status==='available')return ({
   5:['마을 동쪽 햇살 버섯숲에 버섯방울이 몰려들어 약초꾼들이 길을 못 쓰고 있단다.',
      '버섯방울 30마리를 잡고 내게 돌아오너라. 뒤에서 다가오는 녀석도 놓치지 말고.'],
   6:['햇살 버섯숲을 지나면 별빛 수정숲이 나온다. 거기서 수정방울 35마리를 잡고 마을로 돌아오너라.',
      {line:'@…다녀올게요. 그동안 무슨 소식이 오면 꼭 알려 주세요.',expression:'serious'}],
   7:['이번엔 별빛 수정숲 너머 물안개 계곡에서 이슬꼬리 수달 40마리를 잡아 보렴.',
      '다 잡으면 마을로 돌아오지 말고 계곡 오른쪽 길로 쭉 가거라. 모닥불 야영지에서 만나자.',
      {line:'@거기서 그분을 만날 수 있는 거죠?',expression:'worried'},'그래. 나도 그쪽으로 가마.']
  })[n];
  return ({
   5:['약초꾼들이 무사히 돌아왔더구나. 그런데… 그중 한 사람이 다른 마을도 습격을 당했다는 소식을 가져왔다.',
      {line:'@어디요? 지금 가면 우리 마을을 불태운 놈들의 흔적이 남아 있을지도 몰라요!',expression:'determined'},
      '잠깐, 그 검부터 내려놔라. 어디로 갔는지도 모르는 놈들을 무작정 쫓을 셈이냐?',
      '내가 더 알아보마. 넌 그동안 다음에 놈들과 마주쳐도 버틸 힘을 길러 두렴.'],
   6:['네가 가져온 검은 잎 말이다. 다른 마을이 불타던 날에도 그걸 본 사람이 있더구나.',
      {line:'@그분은 지금 어디 계세요?',expression:'serious'},'계곡 너머 야영지에서 다친 사람들을 돌보고 있다더군. 네 얘길 전했더니 직접 만나고 싶다더구나.'],
   7:['무사히 왔구나. 수련은 여기까지다. 이리 와서 불 좀 쬐렴.',
      {line:'@…레온, 그분도 저처럼 마을을 잃으신 거죠? 뭘 먼저 여쭤봐야 할지 모르겠어요.',expression:'worried'},
      '처음부터 그날 일을 물을 필요는 없단다. 네 이름부터 말해 주렴. 나도 곁에 있으마. 저기 모닥불 옆에 있는 타라란다.']
  })[n];
 }
 function campCard(q){
  if(q.targetNpcId==='camp')return {npc:'타라',npcId:'camp',fieldLines:[
   {line:'@저는… 햇살잎 마을에서 왔어요. 그날 검은 잎을 보셨다고 들었어요.',expression:'sad'},
   '응. 불이 꺼진 뒤에도 그 잎만은 타지 않고 남아 있었어. 네 손에 들린 것처럼.',
   '다친 사람들을 데리러 내가 직접 여러 마을을 돌아봤어. 바다 건너에서도, 북쪽 산자락에서도 같은 일이 벌어졌더라.',
   {line:'@그럼… 저처럼 살아남은 사람도 있나요?',expression:'worried'},
   '많아. 여기서 어제까지 내 옆에 앉아 있던 아이도 그중 하나야. 다음엔 꼭 누군가를 지키겠다며 새벽에 길을 떠났지.',
   '너처럼 더 강해지려는 사람도 있고, 다 포기하고 하루하루 버티는 사람도 있어. 아직은 집이 있던 자리를 떠나지 못하는 사람도 있고.',
   {line:'@그 아이는 어디로 갔어요? 저도 그 사람들을 만나고 싶어요.',expression:'determined'},
   '수도 칼데온, 마법도시 아르카나, 솔바람 초소, 그리고 청운도.',
   '너처럼 더 강해지고 싶은 사람들이 그 네 곳에 모인대.',
   '그 아이가 어느 길을 골랐는지는 나도 몰라. 내가 아는 건 거기까지야.']};
  const full=LeafConsumables.snapshot().counts.return_windhaven>=99;
  return {npc:'레온',npcId:'leon',fieldLines:q.status==='ready'?['잘 왔구나. 샘 옆에서 기다리고 있었단다.']:
   awaitingScroll()?['소비 탭에서 목적지가 바람결 마을인 귀환 주문서를 쓰렴. 샘 옆에서 만나자.']:
   full?['바람결 마을 귀환 주문서를 더 넣을 자리가 없구나. 한 장 비우고 다시 오렴.']:[
   {line:'@타라가 알려 준 네 곳 중 한 곳에 가 보고 싶어요. 거기라면 저처럼 살아남은 사람들을 만날 수 있대요.',expression:'determined'},
   '흠… 그 네 곳 중 한 곳을 찾아가 보면 좋겠구나. 어느 곳을 택하든 일단 이 계곡 너머로 더 나아가야겠군.',
   '앞으로 만날 몬스터들은 지금보다 훨씬 강할 거다. 너도 마을에서 장비를 손보고 물약을 넉넉히 챙기는 게 좋겠어.',
   '자, 바람결 마을 귀환 주문서 한 장을 주마. 인벤토리의 소비 탭에서 이 주문서를 쓰면 바람결 마을의 생명의 샘으로 돌아갈 수 있단다.',
   {line:'@그럼 가까운 마을 귀환 주문서는 어디로 가는 거예요?',expression:'neutral'},
   '그건 네가 가 본 마을 중 지금 돌아갈 수 있는 가장 가까운 곳으로 보내 주지. 떠나기 전에 목적지를 확인하렴.',
   '야영지에서 바로 써도 되고, 사냥터에서 써도 된단다. 목적지가 바람결 마을이면 미리 사 둔 주문서도 괜찮아. 난 샘 옆에서 기다리마.']};
 }
 function bladeCard(q){
  return {...q,npc:'레온',npcId:'leon',alwaysShow:true,total:0,fieldLines:[
   '앞길이 막힐 땐 장비를 강화해 보렴. 레벨을 올려 스탯을 높이거나 스킬 레벨을 올리는 방법도 있지.',
   '오늘은 장비 강화부터 알려 주마. 자, 이 강철 사냥칼은 네 거다.',
   {lesson:'base',line:'칼날을 한번 살펴보렴. 파란 글씨로 적힌 공격력 +8이 보이니? 이 칼이 처음부터 지닌 힘이란다.'},
   {lesson:'base',expression:'neutral',line:'@그런데 칼 이름은 흰색이네요. 이건 일반 장비 아닌가요?'},
   {lesson:'lines',line:'눈썰미가 좋구나. 지금 등급은 추가 옵션이 몇 줄이냐에 달렸지. 이 칼은 보행 속도 한 줄이라 일반이야.'},
   {lesson:'lines',line:'두 줄이면 희귀, 세 줄이면 영웅이지. 맨 위의 고유 옵션은 세지 않는단다.'},
   {lesson:'base',line:'고유 옵션의 색은 어디까지 자랄 수 있는지를 알려 줘. 이 칼은 파란색이니, 희귀까지 자랄 소질을 타고났지.'},
   {lesson:'forge',expression:'neutral',line:'@그럼 한 번 강화하면 이름도 파란색으로 바뀌나요?'},
   {lesson:'forge',line:'그건 아니란다. 한 번 강화하면 공격력은 8에서 9로 오르지만, 추가 옵션은 여전히 한 줄이거든.'},
   {lesson:'forge',line:'보든한테 이 칼을 맡겨 보렴. 첫 강화는 꼭 성공한단다. 무기와 장갑, 신발은 +10까지 손볼 수 있지.'},
   {line:'@열 번이나요? 지금 가진 코인으로도 돼요?',expression:'neutral'},
   '+4까지는 코인만 있으면 돼. +5부터는 기본 강화석이, +9부터는 고급 강화석도 필요하단다.',
   '나중에 광부에게 곡괭이를 받아 보렴. 광석과 수정에서 강화석이 나오는데, 고급 강화석을 얻으려면 수정을 캐야 해.',
   '두 번째부터는 실패할 수도 있어. 그땐 코인과 맡긴 강화석은 사라져도 장비와 강화 단계는 그대로란다.',
   '다음에 칼을 주우면 이름 아래도 한번 보렴. 평범해 보이는 칼에 어떤 힘이 숨어 있을지 모르니까.'
  ]};
 }
 function bladeTalk(id){
  if(id&&id!=='leon'||place()!=='windhaven'||marker()==null||Math.abs(p.x-marker())>134||Math.abs(p.y-GROUND)>20)return false;
  const slot=activeCharacterSlot,hero=p,a=p.story,map=p.map;
  // A single interaction at the spring hands the scroll report over to the lesson.
  if(number()===8&&!api.report(slot,current().id,'leon'))return false;
  const q=current();
  if(q?.id!==api.forgeId)return false;
  if(p.x!==marker())p.dir=Math.sign(marker()-p.x);
  StoryDialogue.open(bladeCard(q),'field',()=>{
   if(p!==hero||activeCharacterSlot!==slot||p.story!==a||p.map!==map||current()?.id!==q.id||
      current().status!==q.status||marker()==null||Math.abs(p.x-marker())>134||Math.abs(p.y-GROUND)>20)return;
   if(q.status==='available'&&!api.accept(slot,q.id,'leon'))return;
   if(current()?.status==='active'&&!record('talk','leon'))return;
   if(!api.report(slot,q.id,'leon'))msg('장비 기록을 확인한 뒤 레온에게 다시 말을 걸어 주세요.');
  });
  return true;
 }
 function campTalk(id){
  const q=current(),slot=activeCharacterSlot,a=p.story,map=p.map;
  const tara=place()==='camp'&&Story.shopAt()?.target==='camp';
  if(tara){
   if(q.targetNpcId!=='camp'||id&&id!=='camp')return false;
  }else if(id&&id!=='leon'||marker()==null||Math.abs(p.x-marker())>134||Math.abs(p.y-GROUND)>20)return false;
  const card=!tara&&q.targetNpcId==='camp'?{npc:'레온',npcId:'leon',fieldLines:['저기 타라가 있구나. 네 이야기를 들려주렴.']}:campCard(q);
  StoryDialogue.open({...q,...card,alwaysShow:true,total:0},'field',()=>{
   if(slot!==activeCharacterSlot||a!==p.story||p.map!==map||current()?.id!==q.id||current().phase!==q.phase||current().status!==q.status)return;
   if(tara&&q.status==='available'&&!api.accept(slot,q.id,'camp'))return;
   if(q.status==='ready')api.report(slot,q.id,'leon');
   else if(q.targetNpcId===card.npcId)record('talk',card.npcId);
  });
  return true;
 }
 function trainingTalk(id,arrival=false){
  if(id&&id!=='leon'||!arrival&&(marker()==null||Math.abs(p.x-marker())>134||Math.abs(p.y-GROUND)>20))return false;
  if(!arrival&&p.x!==marker())p.dir=Math.sign(marker()-p.x);
  const slot=activeCharacterSlot,a=p.story,map=p.map,q=current();
  const offer=q.status==='available',known=offer&&(number()===4&&registered()||q.id===api.levelId&&p.level>=10);
  const choice=offer&&!known;
  StoryDialogue.open({...q,alwaysShow:true,npc:'레온',fieldLines:trainingLines(q),total:choice?q.objectives[0].total:0},choice?'offer':'field',()=>{
   if(slot!==activeCharacterSlot||a!==p.story||p.map!==map||current()?.id!==q.id||current().status!==q.status)return;
   if(offer&&!api.accept(slot,q.id,'leon')){
    if(workshop(q.id))msg('강철 사냥칼을 확인한 뒤 다시 말을 걸어 주세요.');
    return;
   }
   if(q.id===api.bossId&&q.status==='ready'){
    if(api.report(slot,q.id,'leon'))api.accept(slot,api.trialId,'leon');
    return;
   }
   if((known||q.status==='ready')&&place()===q.reportMapId&&api.report(slot,q.id,'leon')&&on())talk('leon');
  });
  return true;
 }

 function patrolLines(q){
  return q.status==='available'?[
    '내가 싸우는 법을 알려 주마. 먼저 상대를 똑바로 봐라.',
    '멀리 있을 땐 돌을 던져라. 가까이 오면 검을 한 번 휘두르고, 한 걸음 물러서서 다음 공격을 준비하는 거다.',
    '자, 이 숲에서 풀방울 30마리를 잡아 보렴. 다 잡으면 내게 돌아오너라.'
   ]:q.status==='ready'?[
    '잘했다. 이젠 상대가 움직일 때까지 기다릴 줄 아는구나.',
    '오른쪽 숲길 끝에 있는 포탈을 지나면 바람결 마을이 나온다. 내가 먼저 가 있을 테니, 거기서 보자꾸나.'
   ]:['아직 '+(30-q.objectives[0].count)+'마리 남았구나. 서두르지 말고 한 마리씩 상대해 보렴.'];
 }
 // Dialogue preview is read-only, even if the player is next to Leon.
 function replay(){
  const q=current(),n=number();
  if(!on()||!q)return false;
  const card=n===1?{...q,npc:'모험가',npcId:'player',dialogueKey:'rage',fieldLines:[lines[0]]}:
   q.id===api.forgeId?bladeCard(q):
   n===8?{...q,...campCard(q)}:
   n===2?{...q,npc:'레온',npcId:'leon',dialogueKey:'rescue',fieldLines:[lines[1]]}:
   {...q,npc:'레온',npcId:'leon',fieldLines:n>=4?trainingLines(q):patrolLines(q)};
  StoryDialogue.open(card,'replay',()=>{});
  return true;
 }
 function talk(id){
  if(!on()||StoryTrial.active()||p.story.actorCue||p.story.crystalX!=null)return false;
  const q=current(),n=number(),a=p.story,slot=activeCharacterSlot,map=p.map;
  if(q.id===api.trialId)return statueTalk(id);
  if(q.id===api.forgeId||(n===8&&q.status==='ready'))return bladeTalk(id);
  if(q.id===api.backId&&q.status!=='available'){
   if(id&&id!=='leon'||place()!=='camp'||marker()==null||Math.abs(p.x-marker())>134||Math.abs(p.y-GROUND)>20)return false;
   if(q.status==='active'&&!record('talk','leon'))return false;
   if(!api.report(slot,q.id,'leon'))return false;
   return trainingTalk('leon');
  }
  if(n===8)return campTalk(id);
  if(n>=4)return trainingTalk(id);
  if(n===1)return false;
  if(place()!=='wind'||id&&id!=='leon'||Math.abs(p.x-marker())>134||Math.abs(p.y-GROUND)>20)return false;
  if(marker()!==p.x)p.dir=Math.sign(marker()-p.x);
  if(n===3){
   const offer=q.status==='available',report=q.status==='ready';
   const fieldLines=patrolLines(q);
   StoryDialogue.open({...q,alwaysShow:true,npc:'레온',npcId:'leon',fieldLines,total:offer?30:0},offer?'offer':'field',()=>{
    if(slot!==activeCharacterSlot||a!==p.story||p.map!==map||current()?.id!==q.id||current().status!==q.status)return;
    if(offer)api.accept(slot,q.id,'leon');
    else if(report&&api.report(slot,q.id,'leon'))StoryActors.tick();
   });
   return true;
  }
  StoryDialogue.open({...q,alwaysShow:true,npc:'레온',npcId:'leon',dialogueKey:'rescue',fieldLines:[lines[1]],total:0},'offer',()=>{
   if(slot!==activeCharacterSlot||a!==p.story||p.map!==map||current()?.id!==q.id||current().status!==q.status)return;
   if(q.status==='available'&&!api.accept(slot,q.id,'leon'))return;
   if(current().status==='active')record('talk','leon');
   if(current().status==='ready'&&api.report(slot,q.id,'leon'))talk('leon');
  });
  return true;
 }
 // The spring record is the single source of truth for completion, including after a reload.
 const cityStart=10520;
 const cityRegistered=()=>p.story?.springs?.active?.spring_caldeon===true;
 function cityQuest(preview=false){
  if(preview!==true&&!state()?.cityIntro)return null;
  const map=Story.ids.caldeonCity,done=cityRegistered();
  return {id:'caldeon:spring',type:'main',level:10,title:'레온이라면',npc:'모험가',npcId:'player',
   map,requestMap:map,region:'칼데온 시가지',status:done?'completed':'active',claimed:done,reward:null,
   description:'낯선 도시에서도 돌아올 곳부터 정해 두자. 시가지 중앙의 사자 분수 앞에서 생명의 샘을 등록하자.',
   objectives:[{kind:'spring',label:'칼데온 생명의 샘 등록',count:Number(done),total:1}]};
 }
 function palaceQuests(preview=false){
  const step=preview?16:state()?.palaceStep||0;
  // Imported and lab characters can have a valid academy record without a Caldeon
  // spring. The quest log must not change their actual respawn point.
  if(!step||!preview&&!cityRegistered()&&!promoted())return [];
  const armorer=MAPS[Story.ids.caldeonCity]?.npcs?.find(n=>n.npcId==='armorMerchant')?.npcName||'방어구 상인';
  const quests=[
   ['armorMerchant','어디로 가야 하지?','caldeonCity',armorer,'생명의 샘 왼쪽 방어구 상점의 '+armorer+'에게 전사가 되는 길을 물어보자.'],
   ['royalCommander','창끝 앞에서','caldeonPalace','수호단장','샘 옆 포탈로 왕궁 입구에 가서 수호단장에게 기사단장의 행방을 묻자.'],
   ['knightCommander','다시 묻는 이유','caldeonAcademy','기사단장','기사단 훈련소에서 기사단장과 이야기를 나누자.']
  ].slice(0,step).map(([npcId,title,key,npc,description],i)=>{
   const map=Story.ids[key],done=step>i+1;
   return {id:'caldeon:'+npcId,type:'main',level:10,title,npc,npcId,description,map,targetNpcId:npcId,
    requestMap:key==='caldeonAcademy'?map:Story.ids.caldeonCity,region:MAPS[map].name,status:done?'completed':'active',claimed:done,reward:null,
    objectives:[{kind:'talk',label:MAPS[map].name+' · '+npc+'과 대화',count:Number(done),total:1}]};
  });
  if(step>=4){
   const count=step>=5?dustCount:dustTotal(state()?.dustCleared||0),done=count===dustCount,inside=place()==='caldeonBarracks';
   const label=done?'먼지구름 청소 완료':!inside?'기사단 생활관으로 이동':!broomWorn()?
    '인벤토리 장비 탭에서 빗자루 장착':'빗자루 기본 공격으로 먼지구름 제거';
   quests.push({
   id:'caldeon:cleaning',type:'main',level:10,title:'검 대신 빗자루',npc:'기사단장',npcId:'knightCommander',
   requestMap:Story.ids.caldeonAcademy,map:Story.ids.caldeonBarracks,region:'기사단 생활관',
   status:done?'completed':'active',claimed:done,reward:null,
   description:'기사단 생활관을 청소하자. 장비 탭에서 빗자루를 더블 클릭해 장착하고 기본 공격으로 먼지구름을 세 번씩 쓸어 내자.',
   objectives:[{kind:'kill',label,count,total:dustCount}]
   });
   if(done||preview){
    const add=(id,title,map,label,description,finished,targetNpcId)=>quests.push({
     id:'caldeon:'+id,type:'main',level:10,title,map,region:MAPS[map].name,npc:'기사단장',npcId:'knightCommander',
     requestMap:Story.ids.caldeonAcademy,targetNpcId,description,status:finished?'completed':'active',
     claimed:finished,reward:null,objectives:[{kind:targetNpcId?'talk':'interact',label,count:finished?1:0,total:1}]
    });
    add('cleanReport','먼지 한 톨 없이',Story.ids.caldeonAcademy,'기사단장에게 보고하기',
     '훈련소로 돌아가 기사단장에게 생활관 청소를 마쳤다고 보고하자.',step>=5,'knightCommander');
    if(step>=5)add('rest','칼데온에서의 첫날밤',Story.ids.caldeonBarracks,
     inside?'입구 쪽 첫 번째 침대에서 잠들기':'기사단 생활관으로 돌아가기',
     '기사단 생활관으로 돌아가 문에서 가장 가까운 침대에서 하룻밤 쉬자.',step>=6);
    const training=Story.ids.caldeonAcademy;
    if(step>=6)add('morning','오늘은 검을 잡을 수 있을까?',training,'기사단장 찾아가기',
     '아침이 밝았다. 훈련소로 나가 기사단장을 만나자.',step>=7,'knightCommander');
    const sweepQuest=(id,title,map,key,total,finished)=>{
     const count=finished?total:dustTotal(state()?.[key]||0);
     const label=p.map!==map?MAPS[map].name+' 이동':count===total?'먼지구름 제거 완료':
      broomWorn()?'빗자루로 먼지구름 제거':'인벤토리 장비 탭에서 빗자루 장착';
     add(id,title,map,label,'빗자루를 장착하고 '+MAPS[map].name+'의 먼지구름을 쓸어 내자.',finished);
     quests.at(-1).objectives=[{kind:'kill',label,count,total}];
    };
    const clean=step>=8||dustTotal(state()?.roomDust||0)===dustCount;
    if(step>=7)sweepQuest('roomAgain','어제 분명 다 쓸었는데',Story.ids.caldeonBarracks,'roomDust',dustCount,clean);
    if(step>=7&&(clean||preview))add('morningReport','이번에야말로',training,'기사단장에게 보고하기',
     '생활관 청소를 마쳤다. 기사단장에게 돌아가자.',step>=8,'knightCommander');
    if(step>=8)sweepQuest('drill','검 끝과 빗자루 끝',training,'academyDust',5,step>=9);
   }
  }
  const ids=Story.ids;
  if(step>=9&&ids.caldeonEastGate!=null){
   const task=(key,title,map,requestMap,npc,npcId,description,objectives,done)=>{
    quests.push({id:'caldeon:'+key,type:'main',level:10,title,map,region:MAPS[map].name,requestMap,npc,npcId,
     targetNpcId:objectives[0].kind==='talk'?npcId:undefined,description,objectives,
     status:done?'completed':'active',claimed:done,reward:null});
   };
   task('meetKyle','빗자루는 두고 와',ids.caldeonEastGate,ids.caldeonAcademy,'카일','kyle',
    '무기를 챙겨 시가지 왼쪽의 동쪽 성벽 입구에서 카일을 만나자. 항구와 이어진 성문은 반대편에 있다.',
    [{kind:'talk',label:'동쪽 성벽 입구에서 카일 만나기',count:Number(step>9),total:1}],step>9);
   if(step>=10)task('caravan','멈춰 선 교역마차',ids.eastCaravan,ids.caldeonEastGate,'마리엔','caravanMaster',
    '동쪽 성벽 왼쪽 끝 포탈을 지나 야영지에서 상단장 마리엔이나 마부 로웬에게 사정을 듣자.',
    [{kind:'talk',label:'교역마차 야영지에서 의뢰 받기',count:Number(step>10),total:1}],step>10);
   if(step>=11){
    const kills=step>11?{clover:15,fluff:15}:state()?.rabbitKills||{};
    task('rabbits','평원에 길을 열어라',state()?.rabbitScene==="last"&&MAPS[p.map]?.rabbit?p.map:kills.clover>=15?ids.dandelionWay:ids.cloverMeadow,ids.eastCaravan,'마리엔','caravanMaster',
     '보리여울로 가는 교역마차가 지나갈 수 있도록 두 평원의 토끼 몬스터를 토벌하자.',[
      {kind:'kill',label:'클로버 토끼',monsterId:'cloverRabbit',map:ids.cloverMeadow,count:kills.clover||0,total:15},
      {kind:'kill',label:'솜털토끼',monsterId:'puffRabbit',map:ids.dandelionWay,count:kills.fluff||0,total:15}
     ],step>11);
    if(step>=12)task('returnAcademy','돌아가는 길',ids.caldeonAcademy,ids.caldeonCity,'기사단장','knightCommander',
     '시가지 대장간과 무기 상점 사이의 포탈로 기사단 훈련소에 돌아가자.',[{kind:'visit',label:'기사단 훈련소로 돌아가기',count:Number(step>12),total:1}],step>12);
    if(step>=13)task('reckoning','다섯 마리',ids.caldeonAcademy,ids.caldeonAcademy,'기사단장','knightCommander',
     '야영지에서 무슨 일이 있었는지 기사단장에게 직접 보고하자.',
     [{kind:'talk',label:'기사단장에게 보고하기',count:Number(step>13),total:1}],step>13);
    if(step>=14){
     const count=dustTotal(state()?.atonementDust||0);
     const label=place()!=='caldeonBarracks'?'기사단 생활관으로 이동':count===5?'생활관 청소 완료':
      broomWorn()?'먼지구름 쓸어 내기':'인벤토리에서 빗자루 장착';
     task('atonement','다시 손에 쥔 빗자루',ids.caldeonBarracks,ids.caldeonAcademy,'기사단장','knightCommander',
      '생활관의 먼지구름 다섯 마리를 빗자루로 쓸어 내자.',
      [{kind:'kill',label,count,total:5}],step>14);
    }
    if(step>=15)task('seasons','첫눈이 녹을 때까지',ids.caldeonAcademy,ids.caldeonBarracks,'기사단장','knightCommander',
     '이른 아침, 훈련소 마당을 쓸며 어제의 대답을 떠올린다.',
     [{kind:'visit',label:'훈련소 마당에서 기사단장과 대화',count:Number(step>15),total:1}],step>15);
    if(step>=16)task('firstSword','이제 검을 잡아라',ids.caldeonAcademy,ids.caldeonAcademy,'기사단장','knightCommander',
     '일 년이 흘렀다. 훈련소 마당에서 기사단장이 건네는 검을 받아 전사가 되자.',
     [{kind:'visit',label:'기사단 훈련소에서 전사로 전직',count:Number(step>=17),total:1}],step>=17);
   }
  }
  if(!preview&&promoted())patrolLog(quests);
  return quests;
 }
 // Build the F8 menu from the real journal titles, independent of the current save.
 function debugRoutes(){
  const ids=Story.ids;
  if(!MAPS[ids.leafHarbor])return [];
  const list=[];
  for(const [job,path] of Object.entries(api.paths)){
   if(!MAPS[ids['landing_'+job]])continue;
   list.push({job,id:'departure:'+job,title:'레온과 작별 · '+path.town+'행',map:ids.leafHarbor,npcId:'leon',scene:true});
  }
  if(MAPS[ids.caldeonBarracks]){
   list.push({job:'warrior',id:'caldeon:gate',title:'성벽 입구 검문',map:ids.caldeonGate,x:212,scene:true},
    {job:'warrior',id:'caldeon:arrival',title:'시가지 첫 입장',map:ids.caldeonCity,x:cityStart,scene:true});
   [cityQuest(true),...palaceQuests(true)].forEach(({id,title,map,targetNpcId},step)=>{
    list.push({job:'warrior',id,title,map:id==='caldeon:returnAcademy'?ids.caldeonCity:map,step,npcId:targetNpcId,x:step===0?MAPS[map].spring?.x:undefined});
   });
  }
  return list;
 }
 function debugRouteId(){
  const j=state(),job=j?.destinationJob;
  if(!job||on()||p.job)return;
  if(j.arrivedJob!==job)return 'departure:'+job;
  if(job!=='warrior')return;
  if(!j.gatePermit)return 'caldeon:gate';
  if(!j.cityIntro)return 'caldeon:arrival';
  return capitalTask()?.id;
 }
 function debugRouteStart(q){
  if(!debugStart(api.trialId))return false;
  const a=p.story,j=state(),job=q.job;
  j.history.push(api.trialId);
  Object.assign(j,{index:rows.length,destinationJob:job});
  if(q.map===Story.ids.leafHarbor)j.items[api.paths[job].ticket]=1;
  else{
   Object.assign(j,{farewellJob:job,passageJob:job,arrivedJob:job,gatePermit:q.id!=='caldeon:gate',
    cityIntro:q.step!=null,palaceStep:({
     'caldeon:cleanReport':4,'caldeon:rest':5,'caldeon:morning':6,
     'caldeon:roomAgain':7,'caldeon:morningReport':7,'caldeon:drill':8,
     'caldeon:meetKyle':9,'caldeon:caravan':10,'caldeon:rabbits':11,
     'caldeon:returnAcademy':12,'caldeon:reckoning':13,'caldeon:atonement':14,'caldeon:seasons':15,'caldeon:firstSword':16
    })[q.id]??q.step??0});
   if(j.palaceStep>=9)j.academyDust=31;
   if(j.palaceStep>=12)j.rabbitKills={clover:15,fluff:15};
   if(j.palaceStep>=14)j.atonementDust=j.palaceStep===14?0:31;
   if(j.palaceStep===11)j.rabbitKills={clover:0,fluff:0};
   if(q.step>=9)j.roomDust=(1<<dustCount)-1;
   if(q.step>=5)Object.assign(j,{dustCleared:(1<<dustCount)-1,dustThought:dustCount});
   const springs=a.springs??={};
   springs.active??={};
   if(q.step>0){springs.active.spring_caldeon=true;springs.last='spring_caldeon'}
   else{
    delete springs.active.spring_caldeon;
    if(springs.last==='spring_caldeon')delete springs.last;
   }
  }
  a.place=MAPS[q.map].storyId;
  delete a.raidEnd;
  if(p.level<10){p.level=10;p.xp=0;initializeStats()}
  p.hp=maxHP();p.mp=maxMP();
  sync();
  return true;
 }
 // Bridge the time between Leon handing out a ticket and the arrival scene.
 function departureTask(returning=false){
  const s=state(),job=s?.destinationJob;
  if(p.job||p.secondJob||p.level<10||!p.story?.chapter||!job||s.index!==rows.length||
     (!returning&&s.arrivedJob)||s.palaceStep||s.cityIntro||!Object.hasOwn(api.paths||{},job))return;
  const map=Story.ids?.leafHarbor;if(!MAPS[map])return;
  const path=api.paths[job],bye=s.farewellJob===job,paid=s.passageJob===job;
  if(!(s.items?.[path.ticket]>0||paid))return;
  const npc=bye?'미라':'레온',npcId=bye?'miraHarbor':'leon';
  const action=!bye?'레온과 작별 인사하기':paid?'미라에게 다시 출항 요청하기':'미라에게 승선권 건네기';
  const label=place()==='leafHarbor'?action:'바람잎 항구 · '+action;
  return {id:'departure:'+job+(returning?':return':''),type:'main',level:10,title:returning?path.town+'으로 돌아가기':path.town+'행 배',status:'active',
   map,requestMap:Story.ids.windhaven,region:MAPS[map].name,npc,npcId,targetNpcId:npcId,
   description:'바람결 마을 오른쪽 포탈을 지나 바람잎 항구로 가자. '+(!bye?'배에 오르기 전에 입구에서 레온과 인사를 나누자.':paid?'승선권은 이미 건넸다. 미라에게 다시 출항을 부탁하자.':'선착장의 미라에게 승선권을 건네자.'),
   objectives:[{kind:'talk',label,count:0,total:1}],reward:null,claimed:false};
 }
 function arrivalTask(){
  if(!cadetArrival())return;
  const checked=!!state().gatePermit,dock=place()==='landing_warrior';
  const map=checked?Story.ids.caldeonCity:Story.ids.caldeonGate;
  if(!MAPS[map])return;
  const label=dock?'왼쪽 포탈로 성벽 입구 이동':checked?'성문을 지나 칼데온 시가지로':'성문 앞 포탈에서 검문 받기';
  return {id:checked?'caldeon:arrival':'caldeon:gate',type:'main',level:10,
   title:checked?'시가지 첫 입장':'성벽 입구 검문',map,requestMap:Story.ids.landing_warrior,
   region:MAPS[map].name,npc:'모험가',npcId:'player',status:'active',claimed:false,reward:null,
   description:checked?'검문을 마쳤다. 다시 성문 앞으로 다가가 시가지에 들어가자.':
    '선착장 왼쪽으로 나가 성벽 입구에 있는 성문 포탈을 이용하자. 수호병이 길을 막으면 검문을 받아야 한다.',
   objectives:[{kind:'visit',label,count:0,total:1}]};
 }
 function capitalTask(){
  const trip=departureTask()||arrivalTask();if(trip)return trip;
  return state()?.palaceStep?palaceQuests().find(q=>q.status==='active'||q.status==='ready'):cityQuest();
 }
 let cityScene=null;
 function enterCity(){
  const journal=state();
  if(!journal?.gatePermit||journal.cityIntro||cityScene||p.job||StoryEvents.active()||StoryDialogue.active()||
    typeof action!=='undefined'&&action||p.y!==GROUND||Math.abs(p.vy)>.01)return;
  const hero=p,slot=activeCharacterSlot,map=p.map;
  const say=(line,expression)=>({type:'say',who:'player',line,expression});
  // A save made during loading also starts at the east gate. Keep the walk inside the east promenade.
  Object.assign(p,{x:cityStart,dir:-1,vx:0,vy:0});
  cam=cameraForPlayer();
  const scene=cityScene={};
  StoryEvents.play([
   {type:'wait',ms:300},{type:'walk',x:10214,ms:2650,follow:true},
   say('여기가 칼데온……','neutral'),
   say('와…… 저 지붕들 너머로 보이는 게 다 왕궁이야?','startled'),
   {type:'walk',x:10034,ms:1660,follow:true},
   say('……손에 땀이 다 났네. 아까 그 수호병 앞에선 큰소리까지 쳐 놓고.','awkward'),
   say('그런데 이상하다. 저기서 내가 검을 배우게 된다고 생각하니까……','neutral'),
   say('자꾸 웃음이 나.','happy'),
   {type:'fade',opacity:1,ms:250},{type:'focus',x:MAPS[map].spring.x,y:380,zoom:1,ms:1},
   {type:'fade',opacity:0,ms:300},
   say('아, 저기 생명의 샘이 있네.','relieved'),
   say('“처음 온 곳에선 돌아올 자리부터 마련해 두렴.”','neutral'),
   say('……레온이라면 분명 그렇게 말했을 거야. 좋아, 일단 생명의 샘에 등록부터 하자.','determined'),
   {type:'fade',opacity:1,ms:200},{type:'focus',x:10034,y:360,zoom:1,ms:1},{type:'fade',opacity:0,ms:250}
  ]).then(result=>{
   if(scene!==cityScene||!['complete','skip'].includes(result)||hero!==p||slot!==activeCharacterSlot||
      p.map!==map||state()!==journal||!started)return;
   journal.cityIntro=true;
   save();hud();
  }).finally(()=>{if(cityScene===scene)cityScene=null});
 }
 function tick(){
  if(!started||!p.story||window.leafLoading||Story.paused||menuOpen||p.hp<=0||StoryTrial.active())return;
  if(typeof RabbitStory!=='undefined'&&RabbitStory.tick(state()))return;
  if((!p.job&&state()?.palaceStep===16&&place()==='caldeonAcademy')||state()?.palaceStep===15||(state()?.palaceStep===14&&place()==='caldeonBarracks'&&dustTotal()===5))
   return LeafHarbor.reflection();
  if(place()==='caldeonAcademy'&&state()?.palaceStep===8&&dustTotal()===5)
   return LeafHarbor.rivalScene();
  if(place()==='caldeonBarracks'&&state()?.palaceStep===4){
   const book=state(),count=dustTotal(),at=count===dustCount?dustCount:count>=5?5:0;
   if(at>(book.dustThought||0)&&!StoryDialogue.active()&&!StoryEvents.active()&&
      !(typeof action!=='undefined'&&action)&&p.y===GROUND){
    book.dustThought=at;
    save();
    StoryDialogue.open({id:'caldeon-sweeping-'+at,npc:'모험가',npcId:'player',alwaysShow:true,
     fieldLines:at===5?[{line:'@전사가 되겠다고 여기까지 왔는데…… 내가 청소 따위나 해야 하다니.',expression:'awkward'},
      {line:'@……잠깐, 저 침대 밑은 방금 쓸었잖아! 대체 어디서 또 나오는 거야?',expression:'startled'}]:
      [{line:'@후…… 다 해치웠다! 얼른 기사단장님께 가서 보고하자.',expression:'relieved'}]},'field',()=>{});
   }
   return;
  }
  if(place()==='caldeonCity'&&completed()&&!on()){
   if(state()?.cityIntro&&cityRegistered())return LeafHarbor.afterSpring();
   return enterCity();
  }
  // Retry the journal event only, never the item debit or map transition.
  if(state()?.active?.scrollUsed&&place()==='windhaven'&&awaitingScroll())
   return record('scroll','return_windhaven');
  if(on()&&current()?.id===api.levelId&&current().status==='active'&&p.level>=10)return record('level','ten');
  if(on()&&number()===4&&place()==='windhaven'){
   if(registered()&&current()?.status==='active')return record('spring','spring_windhaven');
   if(!state().greeted&&!registered()&&current()?.status==='available'&&!StoryDialogue.active()&&!StoryEvents.active()){
    state().greeted=true;
    return trainingTalk('leon',true);
   }
  }
  if(p.story.id==='rage'&&place()==='wind'&&Story.match()){
   if(!on()||current()?.status==='available')return Story.autoRage();
   if(current().status==='active')record('scene','rage');
   if(current().status==='ready')return api.report(activeCharacterSlot,current().id,'player');
  }
 }
 function log(){
  const q=current();
  const list=rows.slice(0,(state()?.index||0)+Number(!!q)).map((r,i)=>{
   if(!r)return null;
   const done=r.id!==q?.id,w=done?r:q,map=index(done?r.reportMapId:targetMap());
   return {...w,npc:who(r.npcId),description:lines[i],status:done?'completed':q.status,
    objectives:done?rows[i].objectives.map(o=>({...o,count:o.total})):q.objectives,claimed:done,
    reward:done?(state()?.huntReports?.[r.id]||p.story.history[r.id]||reward(i)):reward(i),map,requestMap:index(r.giverMapId),region:MAPS[map]?.name||''};
  }).filter(Boolean);
  const city=cityQuest(),trip=departureTask(returningCadet())||arrivalTask();
  if(trip)list.push(trip);
  else if(city){
   if(city.claimed||!promoted())list.push(city);
   list.push(...palaceQuests());
  }
  if(window.LeafHarvest)list.push(...LeafHarvest.log());
  return list;
 }
 return {fieldXP,patrol,debugPatrols,finishPatrol,debugRoutes,debugRouteId,debugRouteStart,hasBroom,needsBroom,broomWorn,toggleBroom,populateDust,sweep,dustTotal,cityQuest,capitalTask,huntXP,bossGreeting,respawn,awaitingScroll,total:rows.length,arrive,on,travel,handlesPortal,cross,escortToAcademy,number,current,restore,changed,record,route,portal,open,spawnInfo,kill,focus,instruction,guide,marker,talk,replay,debugStages,debugNear,debugStart,debugSkip,debugFinishPatrol,tick,log,reward,
  passageHint,returningCadet,cadetArrival,destination:()=>index(current()?.targetMapId),bind:()=>Windhaven.bind({talk:id=>on()&&talk(id),isOpen:e=>travel()?open(e):Story.exit()===index(e.to)})};
})();
