'use strict';
// The original story and job scripts remain the sole owners of their payouts.
window.LeafQuestLog=(()=>{
 const definitions=new Map();
 const npcIds={'엘리나':'elina','베론':'veron','루미':'lumi','로빈':'robin','미아':'mia','던컨':'duncan','레온':'leon','모험가':'player'};
 const monsters={grass:'grass_slime',stone:'grass_slime',rage:'grass_slime',patrol:'grass_slime',
  drill:'grass_slime',hunt:'mushroom_slime',watch:'mushroom_slime',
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
   objectives:q.id==='miaMana'?[
    objective('미아에게 마나 물약 구매',count,1),
    objective('마나 물약 마시기',count-1,1)
   ]:q.id==='veronTrade'?[
    objective('언덕에서 얻은 바지 판매',count,1),
    objective('던컨에게 밀짚모자 구매',count-1,1),
    objective('구매한 밀짚모자 장착',count-2,1)
   ]:[objective(Story.objective(q),count,total)],
   reward:replay?null:{xp:reward.xp,coins:reward.coins,items},claimed:!!receipt};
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
  const bracelet=window.LeafMilly.quest();if(bracelet)quests.push(bracelet);
  for(const d of definitions.values()){const row=extra(d,j,today);if(row)quests.push(row)}
  const live=quests.filter(q=>q.status!=='completed');
  const focus=live.find(q=>q.type==='main');
  const tracked=[...new Set(j.pins.filter(id=>live.some(q=>q.id===id)))].slice(0,3);
  if(focus&&tracked.length<3&&!tracked.includes(focus.id)&&!j.muted.includes(focus.id))tracked.unshift(focus.id);
  const dailyHistory=j.dailyHistory||{};
  const completedIds=[...new Set([...quests.filter(q=>q.status==='completed').map(q=>q.id),...Object.keys(dailyHistory)])];
  return copy({slot:activeCharacterSlot,quests:quests.map(describe),completedIds,dailyHistory,tracked,guidance:current&&a.status!=='done'&&(window.LeafChapter?.on()||!Story.finished())?Story.instruction():null});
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
// Counts are also the quest bag. No saleable materials or separate inventory copies.
window.LeafMilly=(()=>{
 const id='side:milly-bracelet',title='아빠를 위한 클로버솜털 팔찌',gloves='shared_rabbit_gloves';
 const needs=[
  ['milly_clover','팔찌용 클로버','cloverRabbit','클로버 토끼','cloverMeadow'],
  ['milly_fluff','팔찌용 솜털','puffRabbit','솜털 토끼','dandelionWay']
 ];
 const entry=()=>p.story?.journal?.entries?.[id];
 const paid=()=>!!entry()?.receipt||!!p.gear?.claimed?.[id];
 const count=i=>Math.min(5,Math.max(0,entry()?.counts?.[i]||0));
 // The chosen destination precedes actual promotion. Keep old progress dormant until a job is assigned.
 const unlocked=()=>typeof p!=='undefined'&&!!p?.job;
 const badge=()=>!unlocked()||paid()?null:!entry()?'offer':count(0)===5&&count(1)===5?'report':'active';
 const nameOf=key=>needs.find(r=>r[0]===key)?.[1];
 function items(){
  if(!unlocked()||!entry()||paid())return [];
  return needs.map(([id,name],i)=>({id,name,count:count(i),sellable:false,usable:false})).filter(r=>r.count);
 }
 function quest(){
  const city=Story.ids?.caldeonCity;
  if(!unlocked()||city==null||!entry()&&!p.story.journal?.windhaven?.cityIntro&&p.map!==city)return;
  const status=({offer:'available',active:'active',report:'ready'})[badge()]||'completed';
  const objectives=needs.map(([itemId,label,monsterId,mob,place],i)=>({
   itemId,kind:'collect',label:label+' · '+mob,monsterId,map:Story.ids[place],count:paid()?5:count(i),total:5
  }));
  const pending=objectives.filter(o=>o.count<5);
  const map=status==='active'?((pending.find(o=>o.map===p.map)||pending[0])?.map??city):city;
  return {id,title,type:'side',level:10,status,npc:'밀리',npcId:'caldeonMilly',reportNpcId:'caldeonMilly',
   description:'곧 아빠 생신이에요. 어릴 때 엄마가 제 손목에 매 주던 팔찌를 이번엔 제가 아빠한테 만들어 드리고 싶어요!',
   map,requestMap:city,targetMap:map,region:MAPS[map]?.name,objectives,claimed:paid(),
   reward:{items:[paid()?gloves:'토끼 분장 소품']}};
 }
 function roll(m,random=Math.random){
  const i=needs.findIndex(r=>r[2]===m.monsterId&&r[4]===MAPS[p.map]?.storyId);
  if(i>=0&&needed(needs[i][0])&&random()<.10)return needs[i][0];
 }
 function needed(key){const i=needs.findIndex(r=>r[0]===key);return unlocked()&&i>=0&&!!entry()&&!paid()&&count(i)<5}
 function collect(key){
  const i=needs.findIndex(r=>r[0]===key&&r[4]===MAPS[p.map]?.storyId);
  if(i<0||!needed(key))return false;
  entry().counts[i]=count(i)+1;return true;
 }
 function talk(n){
  const actor=p,slot=activeCharacterSlot,story=p.story,phase=badge();
  const show=(lines,label,finish=()=>{})=>StoryDialogue.open({id,npc:n.npcName,npcId:n.npcId,
   alwaysShow:true,fieldLines:lines,confirmLabel:label},'field',()=>{
    if(p===actor&&p.story===story&&activeCharacterSlot===slot&&phase===badge()&&MAPS[p.map]?.storyId===n.map&&
       Math.abs(p.x-n.x)<=83&&Math.abs(p.y-n.y)<=20&&p.hp>0)finish();
   });
  if(!unlocked())show([n.line]);
  else if(phase==='offer')show([
   '있잖아요, 곧 우리 아빠 생신이에요. 이번엔 제가 직접 선물을 만들 거예요!',
   '제가 더 어릴 때 엄마가 클로버 줄기에 보드라운 솜털을 감아서 팔찌를 만들어 주셨거든요.',
   '엄마가 매듭을 묶어 줄 때마다 손목이 간질간질해서 웃음이 막 났어요. 아빠도 그럴까요?',
   '네잎풀 초원의 클로버 토끼한테서 팔찌용 클로버 다섯 개랑, 민들레 바람길의 솜털 토끼한테서 팔찌용 솜털 다섯 개를 구해 주실래요?',
   '도와주시면 어릴 때 아빠 방에서 찾은 걸 드릴게요. 토끼 분장할 때 쓰는 건가 봐요. 저도 어디에 쓰는지는 잘 몰라요!'
  ],'도와줄게',()=>{
   const j=story.journal??={version:1,entries:{},pins:[],muted:[]};
   (j.entries??={})[id]={counts:[0,0]};
   const log=LeafQuestLog.snapshot();
   if(log.tracked.length<3&&!j.pins.includes(id))j.pins.push(id);
   save();hud();
  });
  else if(phase==='active')show(['아빠 손목은 제 손목보다 이만큼이나 커요! 그래서 조금 넉넉하게 만들려고요.',
   '팔찌용 클로버 '+count(0)+'/5개, 팔찌용 솜털 '+count(1)+'/5개를 모았네요. 노란 리본이 달린 걸로 부탁해요!']);
  else if(phase==='report')show(['와, 줄기도 길고 솜털도 폭신해요! 엄마가 가르쳐 준 대로 하나씩 감으면 돼요.',
   '여기, 약속한 토끼 분장 소품이에요. 끼면 진짜 토끼처럼 높이 뛸 수 있을까요?'], '재료 건네기',()=>{
   const live=StoryLedger.session(p,slot);
   if(!live||!window.LeafFirstJob?.get(gloves))return msg('장비 정보를 확인한 뒤 다시 말을 걸어 주세요.');
   const known=live.gear.collection.includes(gloves),row=live.model.receive(gloves);
   if(!row)return msg('장비 가방에 한 칸을 비우고 밀리에게 다시 말을 걸어 주세요.');
   window.LeafOptions?.acquired(row,'quest');
   live.gear.claimed[id]=true;
   entry().receipt={items:[gloves]};entry().counts=[0,0];
   const j=story.journal;j.pins=j.pins.filter(k=>k!==id);
   save();hud();
   const notice=window.LeafLootFX?.notice('달토끼 장갑',!known)||'달토끼 장갑을 획득하였습니다.';
   if(window.LeafHuntLog)LeafHuntLog.push(notice);else msg(notice);
  });
  else show(['매듭이 풀리지 않게 두 번이나 묶었어요. 아빠가 좋아하시겠죠?']);
  return true;
 }
 return Object.freeze({id,title,badge,nameOf,items,quest,roll,needed,collect,talk});
})();
