'use strict';
// The original story and job scripts remain the sole owners of their payouts.
window.LeafQuestLog=(()=>{
 const definitions=new Map();
 const npcIds={'엘리나':'elina','베론':'veron','루미':'lumi','로빈':'robin','미아':'mia','던컨':'duncan','레온':'leon','모험가':'player'};
 const monsters={grass:'grass_slime',stone:'grass_slime',rage:'grass_slime',patrol:'grass_slime',
  skill:'grass_slime',drill:'grass_slime',hunt:'mushroom_slime',watch:'mushroom_slime',
  test:'crystal_slime',boss:'corrupted_crystal_slime'};
 const regionId=index=>MAPS[index]?.storyId==='windvale'?'windhaven':MAPS[index]?.storyId??(Number.isInteger(index)?'map:'+index:null);
 const day=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
 const entry=(d,j,today)=>{const e=j.entries[d.id];return d.type==='daily'&&e?.day!==today?undefined:e};
 function describe(q){
  const origin=q.requestMap??q.map,target=q.targetMap??q.map;
  const targetNpcId=q.targetNpcId??null,monsterId=q.monsterId??null;
  return {...q,targetNpcId,monsterId,objectives:q.objectives.map(o=>({...o,
   targetNpcId:o.targetNpcId??targetNpcId,monsterId:o.monsterId??monsterId})),npcId:q.npcId??npcIds[q.npc]??null,npcName:q.npc??'',
   requestRegionId:q.requestRegionId??regionId(origin),targetRegionId:q.targetRegionId??regionId(target),
   requestMap:origin,targetMap:target};
 }
 const copy=value=>JSON.parse(JSON.stringify(value));
 const amount=n=>Number.isSafeInteger(n)&&n>=0;
 const usable=()=>typeof started!=='undefined'&&started&&typeof p!=='undefined'&&p?.story&&
  Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&!window.leafLoading&&
  !(typeof StoryTrial!=='undefined'&&StoryTrial.active());
 const journal=()=>p.story.journal||{version:1,entries:{},pins:[],muted:[]};
 const commit=j=>{p.story.journal=j;save();hud();return true};
 const objective=(label,count,total)=>({label,count:Math.max(0,Math.min(total,count||0)),total});
 const status=(accepted,ready,paid)=>paid?'completed':!accepted?'available':ready?'ready':'active';
 function main(q,current,replay=false){
  const a=p.story,receipt=a.history?.[q.id],done=!replay&&(!!receipt||current&&a.status==='done');
  const accepted=done||a.status==='active',total=q.total||1;
  const count=done?total:!accepted?0:q.id==='test'?Number(p.level>=10):q.total?a.count:1;
  const map=current&&!done?Story.destination():Story.ids[q.place];
  const reward=receipt||Story.reward(q),items=[];
  if(q.id==='knife')items.push('iron_dagger');
  if(q.id==='gear')items.push('iron_dagger','steel_hunting_knife');
  return {id:replay?'replay:'+q.id:q.id,type:'main',title:q.title,level:q.lv,npc:q.npc,description:q.line,
   targetNpcId:q.id==='meal'?'veron':npcIds[q.npc]??null,monsterId:monsters[q.id]??null,
   requestMap:Story.ids[q.place],map,region:MAPS[map]?.name||q.place,status:status(accepted,count>=total,done),
   objectives:[objective(Story.objective(q),count,total)],
   reward:replay?null:{xp:reward.xp,coins:reward.coins,items},claimed:!!receipt};
 }
 function firstJob(){
  if(window.LeafRoads?.firstTown?.()!=null)return;
  if(!p.job||window.LeafChapter?.on()||!Story.finished()||typeof ROUTE_FIELDS==='undefined'||typeof StoryTrial==='undefined')return;
  const lesson=StoryTrial.firstLesson?.(p.job),map=ROUTE_FIELDS[p.job]?.[0],field=MAPS[map];
  if(!lesson||!field)return;
  const claimed=!!p.rewards?.[map],accepted=!!p.questAccepted?.[map],total=field.goal;
  if(p.secondJob&&!claimed&&!accepted)return;
  const count=claimed?total:accepted?p.mapKills?.[map]||0:0;
  return {id:'first:'+p.job,type:'job',title:lesson[0],description:lesson[1],level:field.min||10,
   npcId:'trainer:'+p.job,npc:field.scenery?.name||'훈련관',map,region:field.name,status:status(accepted,count>=total,claimed),
   objectives:[objective(lesson[2],count,total)],reward:{xp:field.reward,coins:0,items:[],potions:5},claimed};
 }
 function extra(d,j,today){
  const e=entry(d,j,today);
  if(!e&&(p.level<d.level||d.job&&d.job!==p.job||d.requires?.some(id=>!p.story.history?.[id]&&!j.entries[id]?.receipt&&!j.dailyHistory?.[id]?.length)))return;
  const objectives=d.objectives.map(({label,total,targetNpcId,monsterId},i)=>({
   ...objective(label,e?.counts[i],total),targetNpcId,monsterId}));
  const ready=objectives.every(o=>o.count===o.total),map=e&&!ready?(d.targetMap??d.map):d.map;
  return {...d,requestMap:d.map,targetMap:d.targetMap??d.map,map,objectives,region:MAPS[map]?.name||'',claimed:!!e?.receipt,reward:e?.receipt||d.reward,
   status:status(!!e,ready,!!e?.receipt)};
 }
 function snapshot(){
  if(!usable())return {slot:null,completedIds:[],dailyHistory:{},quests:[],tracked:[],guidance:null};
  const a=p.story,j=journal(),today=day(),quests=[],current=Story.current();
  if(a.chapter&&window.LeafChapter){
   for(const q of Story.stages){if(a.history?.[q.id])quests.push(main(q,false));if(q.id==='ash')break}
   quests.push(...LeafChapter.log());
  }else for(const q of Story.stages){
   if(q!==current&&!a.history?.[q.id])continue;
   if(q===current&&a.status==='training'){
    if(a.history?.[q.id])quests.push(main(q,false));
    quests.push({id:'training:'+q.id,type:'main',title:'레온의 자유 수련',level:q.lv,npc:'레온',
     map:Story.destination(),region:MAPS[Story.destination()]?.name,description:Story.trainingHint(),
     status:'active',objectives:[objective(Story.trainingHint(),p.level,q.lv+1)],reward:null,claimed:false});
   }else if(q===current&&a.history?.[q.id]&&a.status!=='done'){
    quests.push(main(q,false),main(q,true,true));
   }else quests.push(main(q,q===current));
  }
  const chapter=window.LeafJobChapters?.active(),expedition=chapter?.log()||[];
  // At the lookout the mentor scene precedes the first field lesson, just as on the portal HUD.
  const storyFirst=expedition.some(q=>!q.claimed);
  const job=firstJob();
  if(storyFirst)quests.push(...expedition);
  if(job)quests.push(job);
  if(!storyFirst)quests.push(...expedition);
  const ending=window.LeafFinale?.log(chapter);
  if(ending)quests.push(ending);
  for(const d of definitions.values()){const row=extra(d,j,today);if(row)quests.push(row)}
  const live=quests.filter(q=>q.status!=='completed');
  const focus=live.find(q=>q.type==='main'||q===job||expedition.includes(q));
  const tracked=[...new Set(j.pins.filter(id=>live.some(q=>q.id===id)))].slice(0,3);
  if(focus&&tracked.length<3&&!tracked.includes(focus.id)&&!j.muted.includes(focus.id))tracked.unshift(focus.id);
  const dailyHistory=j.dailyHistory||{};
  const completedIds=[...new Set([...quests.filter(q=>q.status==='completed').map(q=>q.id),...Object.keys(dailyHistory)])];
  return copy({slot:activeCharacterSlot,quests:quests.map(describe),completedIds,dailyHistory,tracked,guidance:current&&(window.LeafChapter?.on()||!Story.finished())?Story.instruction():null});
 }
 function track(id,on,slot){
  const view=snapshot();
  if(view.slot===null||slot!==view.slot||typeof on!=='boolean'||!view.quests.some(q=>q.id===id&&q.status!=='completed'))return false;
  if(view.tracked.includes(id)===on)return true;
  if(on&&view.tracked.length>=3)return false;
  const j=journal();
  j.pins=j.pins.filter(k=>k!==id&&view.tracked.includes(k));
  j.muted=j.muted.filter(k=>k!==id);
  (on?j.pins:j.muted).push(id);
  return commit(j);
 }
 // Only content scripts register quests. A UI cannot claim a built-in quest here.
 function register(d){
  if(!d||!['side','job','daily'].includes(d.type)||typeof d.id!=='string'||!new RegExp('^'+d.type+':[a-z0-9_-]+$').test(d.id)||
   definitions.has(d.id)||!d.title||!amount(d.level)||!amount(d.map)||d.targetMap!==undefined&&!amount(d.targetMap)||!Array.isArray(d.objectives)||!d.objectives.length||
   ![d,...d.objectives].every(o=>[o?.targetNpcId,o?.monsterId].every(id=>id==null||typeof id==='string'&&id.trim()))||
   !d.objectives.every(o=>o?.label&&amount(o.total)&&o.total>0)||
   d.requires!==undefined&&(!Array.isArray(d.requires)||!d.requires.every(id=>typeof id==='string'&&id!==d.id)))return false;
  const reward={xp:0,coins:0,potions:0,...d.reward};
  if(!Object.keys(reward).every(k=>['xp','coins','potions'].includes(k)&&amount(reward[k])))return false;
  definitions.set(d.id,copy({...d,reward}));return true;
 }
 function change(action,id,slot,index,count){
  if(!usable()||activeCharacterSlot!==slot||!definitions.has(id))return false;
  const j=journal(),d=definitions.get(id),today=day(),q=extra(d,j,today),e=entry(d,j,today);
  if(!q||q.claimed)return false;
  if(action==='accept'){
   if(e||p.map!==d.map)return false;
   j.entries[id]={day:today,counts:d.objectives.map(()=>0)};
  }else if(action==='progress'){
   if(!e||d.targetMap!==undefined&&p.map!==d.targetMap||!amount(index)||index>=e.counts.length||!amount(count)||count<=e.counts[index]||e.counts[index]>=d.objectives[index].total)return false;
   e.counts[index]=Math.min(count,d.objectives[index].total);
  }else{
   if(q.status!=='ready'||p.map!==d.map)return false;
   const r=e.receipt=copy(d.reward);
   if(d.type==='daily')((j.dailyHistory??={})[id]??=[]).push(today);
   p.coins+=r.coins;p.potions+=r.potions;
   if(r.xp)gainXP(r.xp);
  }
  return commit(j);
 }
 return Object.freeze({snapshot,track,register,accept:(id,slot)=>change('accept',id,slot),
  progress:(id,index,count,slot)=>change('progress',id,slot,index,count),report:(id,slot)=>change('report',id,slot)});
})();
