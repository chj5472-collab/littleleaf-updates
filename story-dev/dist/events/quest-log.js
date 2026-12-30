'use strict';
// The original story and job scripts remain the sole owners of their payouts.
window.LeafQuestLog=(()=>{
 const definitions=new Map();
 // A routing preference belongs to the current character session, not a quest receipt.
 const hunt=new WeakMap();
 function prefersHunt(map){
  if(!usable()||p.level>=30||p.secondJob)return false;
  const route=hunt.get(p);
  return !!route&&route.slot===activeCharacterSlot&&route.map===map;
 }
 function prioritizeHunt(id,map,on,slot){
  if(!usable()||slot!==activeCharacterSlot||!Number.isInteger(map)||typeof on!=='boolean')return false;
  const plan=snapshot().quests.find(q=>q.id===id&&q.status==='active')?.oathPlan;
  if(plan?.fieldMap!==map||on&&!plan.suggestion)return false;
  if(on)hunt.set(p,{slot,map});else hunt.delete(p);
  return true;
 }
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
  const map=current&&!done?Story.destination():Story.ids[q.id==='meal'?'farm':q.place];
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
 function splitTracking(){
  return !!window.LeafFirstOath?.plan()||!!window.LeafFirstOath?.returnTrip?.()||!!(p.job&&(p.secondJob||p.story?.journal?.windhaven?.palaceStep>=17||window.LeafJobChapters?.active?.()));
 }
 // Maren opens several towns' notebooks at once during the second oath.
 // Keep the next local errand in view without persisting an automatic pin.
 function oathSide(rows){
  const region=MAPS[p.map]?.journey?.key;
  if(!region)return;
  const here=rows.filter(q=>q.map===p.map);
  const nearby=rows.filter(q=>MAPS[q.map]?.journey?.key===region);
  const ready=q=>q.status==='ready';
  return here.find(ready)??here.find(q=>q.id.startsWith('dispatch:'))??
   here.find(q=>q.fieldNote)??here[0]??nearby.find(ready)??nearby[0]??rows.find(ready);
 }
 function snapshot(){
  if(!usable())return {slot:null,completedIds:[],dailyHistory:{},quests:[],tracked:[],guidance:null};
  const a=p.story,j=journal(),today=day(),quests=[],current=Story.current();
  if(a.chapter&&window.LeafChapter){
   for(const q of Story.stages){if(a.history?.[q.id])quests.push(main(q,false));if(q.id==='ash')break}
   const late=window.LeafFinale?.log?.()||[];
   const jobs=window.LeafJobChapters?.log?.()||[];
   quests.push(...LeafChapter.log().filter(q=>q.status==='completed'||!late.length&&!jobs.some(j=>j.status!=='completed')),...jobs,...late,...(window.LeafFinale?.extras?.()||[]));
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
  quests.push(...window.LeafErrands.quests(),...(window.LeafHarvestErrands?.quests()||[]));
  for(const d of definitions.values()){const row=extra(d,j,today);if(row)quests.push(row)}
  quests.push(...(window.LeafGuild?.log?.()||[]));
  const live=quests.filter(q=>q.status!=='completed');
  const focus=live.find(q=>q.type==='main');
  const tracked=[...new Set(j.pins.filter(id=>live.some(q=>q.id===id)))].slice(0,3);
  if(focus&&tracked.length<3&&!tracked.includes(focus.id)&&!j.muted.includes(focus.id))tracked.unshift(focus.id);
  const split=splitTracking();
  if(split){
   const running=live.filter(q=>q.status==='active'||q.status==='ready');
   const training=running.some(q=>q.type==='main'&&q.oathPlan);
   const picked=['main','side'].map(type=>{
    const rows=running.filter(q=>q.type===type&&!j.muted.includes(q.id));
    if(type==='main')return rows.at(-1);
    const chosen=j.pins.map(id=>rows.find(q=>q.id===id)).find(Boolean);
    if(chosen)return chosen;
    // The travelling archive can open several early notebooks at once.
    // Leave them in Q, but do not send the player back on entering an expedition.
    const expedition=p.secondJob&&MAPS[p.map]?.finale;
    return (training?oathSide(rows):undefined)??
     rows.find(q=>q.id.startsWith('dispatch:')&&q.map===p.map)??
     rows.find(q=>q.status==='active'&&q.fieldNote&&q.map===p.map)??
     rows.find(q=>q.status==='ready'&&q.map===p.map)??
     rows.find(q=>q.id.startsWith('lastleaf:post:')&&q.map===p.map)??
     rows.find(q=>!expedition||!/^(survey|dispatch|wayboard):/.test(q.id));
   });
   tracked.splice(0,tracked.length,...picked.filter(Boolean).map(q=>q.id));
  }
  const dailyHistory=j.dailyHistory||{};
  const completedIds=[...new Set([...quests.filter(q=>q.status==='completed').map(q=>q.id),...Object.keys(dailyHistory)])];
  return copy({slot:activeCharacterSlot,split,quests:quests.map(describe),completedIds,dailyHistory,tracked,guidance:current&&a.status!=='done'&&(window.LeafChapter?.on()||!Story.finished())?Story.instruction():null});
 }
 function track(id,on,slot){
  const view=snapshot();
  if(view.slot===null||slot!==view.slot||typeof on!=='boolean'||!view.quests.some(q=>q.id===id&&q.status!=='completed'))return false;
  const target=view.quests.find(q=>q.id===id);
  if(view.split&&on&&(!['active','ready'].includes(target.status)||!['main','side'].includes(target.type)))return false;
  if(view.tracked.includes(id)===on)return true;
  if(on&&view.tracked.length>=3)return false;
  const j=journal();
  j.pins=j.pins.filter(k=>k!==id&&view.tracked.includes(k));
  j.muted=j.muted.filter(k=>k!==id);
  if(on&&view.split)j.pins.unshift(id);
  else (on?j.pins:j.muted).push(id);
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
 return Object.freeze({snapshot,splitTracking,track,register,prefersHunt,prioritizeHunt,accept:(id,slot)=>change('accept',id,slot),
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
window.LeafErrands=(()=>{
 const city='caldeonCity',positions=[785,2350,4850,7550,9850];
 const defs=[
  {id:'side:rowen-lunch',title:'개구리가 훔친 점심',npcId:'caravanDriver',npc:'로웬',home:'eastCaravan',
   target:'dewbrookMeadow',monsterId:'dewFrog',mob:'이슬방울개구리',itemId:'rowen_lunch',name:'도시락',
   detail:'마차 일꾼들의 점심. 파란 보자기 매듭에 물방울이 맺혀 있다.',
   offer:['잠깐 물을 뜨러 간 사이에 개구리들이 도시락을 하나씩 물고 달아났어. 파란 보자기가 팔짝팔짝 뛰길래 내 눈을 의심했다니까.',
    '일꾼들이 아침부터 짐을 날랐는데 곧 점심때야. 이슬내 초원의 이슬방울개구리한테서 도시락 다섯 개만 찾아다 주겠어?'],
   thanks:'다행이다! 보자기 안은 멀쩡하네. 자, 얘들아! 이제 밥 먹자!',reward:{xp:70,hpPotions:5}},
  {id:'side:tomas-letters',title:'바람에 날린 편지',npcId:'tomas',npc:'토마스',home:city,target:city,
   itemId:'tomas_letter',name:'바람에 날린 편지',detail:'빨간 밀랍으로 봉한 편지. 토마스가 배달해야 한다.',
   offer:['가방을 열자마자 돌풍이 불어서 편지가 다 날아가 버렸어요! 지붕 위로 넘어가더니 시가지 여기저기에 떨어지던데……',
    '칼데온 시가지에 흩어진 편지 다섯 통을 찾아 주시겠어요? 빨간 밀랍으로 봉해 둔 편지예요. 가까이 가서 대화 키로 주우시면 돼요.'],
   thanks:'하나, 둘…… 다섯! 봉인도 전부 그대로네요. 아직 첫 배가 떠나기 전이니 얼른 다녀올게요!',reward:{xp:100,coins:50}},
  {id:'side:rose-barley',title:'남편을 위한 보리죽',npcId:'gatherer',npc:'로제',home:city,
   target:'barleyFields',monsterId:'barleyPheasant',mob:'보리깃꿩',itemId:'rose_barley',name:'보리 1단',
   detail:'잘 익은 보리 이삭을 한데 묶은 한 단. 낟알이 통통하게 여물었다.',
   offer:['요 며칠 남편이 입맛이 없다더니, 오늘은 문득 고향에서 먹던 보리죽 이야기를 하더라고요.',
    '저녁에 푹 끓여 주고 싶은데 장에 나온 보리가 다 팔렸지 뭐예요. 황금보리 들녘의 보리깃꿩이 물고 다니는 보리를 다섯 단만 구해 주실래요?'],
   thanks:'어머, 알이 참 실하네요. 남편은 마지막에 들기름을 한 방울 떨궈야 꼭 한 그릇을 다 비우더라고요. 고마워요!',reward:{xp:65,coins:80}}
 ];
 const entry=d=>p.story?.journal?.entries?.[d.id];
 const count=d=>entry(d)?.counts[0]||0;
 const phase=d=>!d||!(p.level>=13)||entry(d)?.receipt?null:!entry(d)?'sideOffer':count(d)>=5?'report':'active';
 const giver=n=>defs.find(d=>d.npcId===n.npcId&&d.home===n.map);
 const badge=n=>phase(giver(n));
 const item=k=>defs.find(d=>d.itemId===k);
 const needed=k=>phase(item(k))==='active';
 const nameOf=k=>item(k)?.name;
 function quests(){
  const known=p.job==='warrior'||!!p.story?.journal?.windhaven?.cityIntro||p.story?.springs?.active?.spring_caldeon||
   p.story?.consumables?.visited?.[city]||MAPS[p.map]?.storyId===city||MAPS[p.map]?.storyId==='eastCaravan';
  return defs.filter(d=>p.level>=13&&(known||entry(d))&&Story.ids[d.home]!=null&&Story.ids[d.target]!=null).map(d=>{
   const status=({sideOffer:'available',active:'active',report:'ready'})[phase(d)]||'completed';
   const map=Story.ids[status==='active'?d.target:d.home],claimed=status==='completed';
   return {id:d.id,title:d.title,type:'side',level:13,status,npc:d.npc,npcId:d.npcId,reportNpcId:d.npcId,
    description:d.offer.join(' '),map,requestMap:Story.ids[d.home],targetMap:map,region:MAPS[map]?.name,
    objectives:[{itemId:d.itemId,kind:'collect',label:(d.mob||'칼데온 시가지')+' · '+d.name,
     monsterId:d.monsterId,map:Story.ids[d.target],count:claimed?5:count(d),total:5}],claimed,reward:d.reward};
  });
 }
 function items(){
  if(typeof p==='undefined'||!p?.story)return [];
  return defs.filter(d=>phase(d)&&count(d)).map(d=>({id:d.itemId,name:d.name,count:count(d),sellable:false,usable:false}));
 }
 function roll(m,random=Math.random){
  const d=defs.find(d=>d.monsterId&&d.monsterId===m.monsterId&&d.target===MAPS[p.map]?.storyId);
  if(phase(d)==='active'&&random()<.1)return d.itemId;
 }
 function collect(k){
  const d=item(k);
  if(!d?.monsterId||!needed(k)||MAPS[p.map]?.storyId!==d.target)return false;
  entry(d).counts[0]++;return true;
 }
 const letter=defs[1];
 let art;
 function letters(){
  if(MAPS[p.map]?.storyId!==city||phase(letter)!=='active')return [];
  if(!art&&typeof Image!=='undefined'){art=new Image();art.src='gear/quest/tomas_letter.webp'}
  return positions.filter((x,i)=>!(entry(letter).mask&(1<<i))).map(x=>[x,545,letter.itemId,letter.name,art]);
 }
 const near=x=>Math.abs(p.x-x)<=70&&Math.abs(p.y-574)<=20;
 function takeLetter(){
  const hit=letters().find(([x])=>near(x));
  if(!hit)return false;
  const e=entry(letter);e.mask|=1<<positions.indexOf(hit[0]);e.counts[0]++;
  save();hud();msg('편지를 주웠습니다. ('+count(letter)+'/5)');return true;
 }
 function draw(g,view,span,t){
  for(const [x] of letters()){
   if(x<view-60||x>view+span+60)continue;
   g.save();g.shadowColor='#ffda72';g.shadowBlur=10;
   if(art?.naturalWidth)g.drawImage(art,x-22,526+Math.round(3*Math.sin(t*.003+x)),44,44);
   if(near(x)&&!StoryDialogue.active()){
    g.font='bold 16px sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#3b2518';g.fillStyle='#fff6c8';
    const hint=Story.control('talk')+' · 편지 줍기';g.strokeText(hint,x,510);g.fillText(hint,x,510);
   }
   g.restore();
  }
 }
 function talk(n){
  const d=giver(n),state=phase(d);
  if(!state)return false;
  const actor=p,story=p.story,slot=activeCharacterSlot;
  const lines=state==='sideOffer'?d.offer:state==='report'?[d.thanks]:[d.offer[1],d.name+' ('+count(d)+'/5)'];
  StoryDialogue.open({id:d.id,npc:n.npcName,npcId:n.npcId,caldeonFace:n.art?undefined:n.frame,
   alwaysShow:true,fieldLines:lines.map(line=>({line,expression:'normal'})),confirmLabel:state==='sideOffer'?'맡을게요':state==='report'?'건네기':undefined},'field',()=>{
   if(p!==actor||p.story!==story||slot!==activeCharacterSlot||phase(d)!==state||p.hp<=0||
      MAPS[p.map]?.storyId!==d.home||Math.abs(p.x-n.x)>83||Math.abs(p.y-n.y)>20||state==='active')return;
   const j=story.journal??={version:1,entries:{},pins:[],muted:[]};
   if(state==='sideOffer'){
    (j.entries??={})[d.id]={counts:[0],mask:0};
    if(LeafQuestLog.snapshot().tracked.length<3&&!j.pins.includes(d.id))j.pins.push(d.id);
   }else{
    const r=d.reward;
    if(r.hpPotions){
     const bag=story.consumables??={version:1,counts:{},until:{},visited:{}};
     const total=(bag.counts.hp_potion||0)+r.hpPotions;
     if(total>999)return msg('체력 물약 5개를 받을 공간을 비운 뒤 다시 말을 걸어 주세요.');
     bag.counts.hp_potion=total;
    }
    j.entries[d.id]={counts:[0],receipt:{...r}};
    j.pins=j.pins.filter(id=>id!==d.id);
    p.coins+=r.coins||0;gainXP(r.xp);
    msg(d.title+' 완료 · 경험치 '+r.xp+(r.coins?' · '+r.coins+'코인':' · 체력 물약 5개'));
   }
   save();hud();
  });
  return true;
 }
 return Object.freeze({defs,badge,quests,items,roll,nameOf,needed,collect,letters,draw,takeLetter,talk});
})();
