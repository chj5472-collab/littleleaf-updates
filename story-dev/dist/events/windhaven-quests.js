'use strict';
// Chapter data and transitions. Field triggers and payouts belong to the story controller.
window.LeafWindhaven=(()=>{
 const town='windhaven',train='training',camp='camp',forest='mushroom',rock='crystal';
 const names={mushroom_cap:'버섯갓',corrupted_mushroom_cap:'오염된 버섯갓',
  crystal_fragment:'수정 파편',corrupted_leaf:'검게 물든 잎새',corrupted_leaf_core:'타락한 수정방울의 잎새'};
 const at=(mapId,npcId='leon')=>({mapId,npcId});
 const self=m=>at(m,'player'),v=at(town),t=at(train),l=at(camp),merchant=at(camp,'camp'),shop=at(town,'windhaven_general');
 const goal=(mapId,kind,key,label,total=1)=>({mapId,targetMapId:mapId,kind,key,label,total,
  targetNpcId:kind==='talk'?key:kind==='deliver'?'leon':null,monsterId:kind==='kill'?key:null,
  itemId:kind==='collect'||kind==='deliver'?key:null});
 const kill=(m,id,label,n)=>goal(m,'kill',id,label+' 처치',n);
 const grass=(m,n)=>kill(m,'grass_slime','풀방울',n);
 const mushrooms=n=>kill(forest,'mushroom_slime','버섯방울',n);
 const talk=(a,name)=>goal(a.mapId,'talk',a.npcId,name+' 대화');
 const enter=(m,name)=>goal(m,'enter',m,name+' 도착');
 const collect=(m,id)=>goal(m,'collect',id,names[id]+' 수집',10);
 const rows=[];
 function add(level,title,request,groups,report=request){
  // Keep saved IDs stable across the two retired lessons.
  let number=rows.length+1;
  if(number>=9)number++;
  if(number>=11)number++;
  const id='windhaven:'+String(number).padStart(2,'0');
  const objectives=groups.flatMap((group,phase)=>[group].flat().map(o=>({...o,phase})));
  rows.push({id,type:'main',level,title,requires:rows.at(-1)?.id||'ash',
   npcId:request.npcId,giverMapId:request.mapId,requestRegionId:request.mapId,
   reportNpcId:report.npcId,reportMapId:report.mapId,objectives});
 }
 add(5,'끝없는 분노',self('wind'),[goal('wind','scene','rage','숲에서 마음 추스르기')]);
 add(5,'검은 잎새를 아는 남자',at('wind'),[talk(at('wind'),'레온')]);
 add(5,'레온의 첫 수련',at('wind'),[grass('wind',30)]);
 add(5,'잠시 쉬어 가도 괜찮아',v,[goal(town,'spring','spring_windhaven','생명의 샘 활성화')]);
 add(5,'새로운 마을, 새로운 사람들',v,[[talk(at(town,'windhaven_weapon'),'무기 상인'),
  talk(at(town,'windhaven_armor'),'방어구 상인'),talk(shop,'잡화 상인'),talk(at(town,'windhaven_smith'),'대장장이')]]);
 add(5,'강해지고 싶어요',v,[talk(v,'레온'),enter(train,'레온의 수련장')],t);
 add(5,'힘만으로는 부족하다',t,[goal(train,'stats','close','스탯창 열고 닫기')]);
 add(6,'무기를 다루는 법',t,[goal(train,'gear','compare','두 무기 비교'),goal(train,'gear','equip','더 강한 무기 착용')]);
 add(6,'흔들리지 않는 자세',t,[grass(train,20)]);
 add(7,'첫 번째 수련을 마치고',t,[enter(town,'바람결 마을')],v);
 add(7,'숲으로 향한 의뢰',shop,[[mushrooms(30),collect(forest,'mushroom_cap')]]);
 add(7,'익숙한 검은 기운',self(town),[goal(town,'deliver','corrupted_mushroom_cap','레온에게 오염된 버섯갓 전달')],v);
 add(8,'야영지에서 온 전갈',v,[talk(merchant,'야영지 상인')],merchant);
 add(8,'숲의 길을 열어라',merchant,[mushrooms(40)]);
 add(9,'빛을 잃은 수정',l,[[kill(rock,'crystal_slime','수정방울',40),collect(rock,'crystal_fragment')]]);
 add(9,'더 깊은 곳으로',self(rock),[goal(rock,'inspect','corruption','서로 다른 오염된 수정 조사',3),
  goal(rock,'discover','cave','동굴 입구 발견')],l);
 add(9,'마지막 준비',l,[goal(null,'level','10','10레벨 달성')]);
 add(10,'타락한 수정방울',l,[kill('cave','corrupted_crystal_slime','타락한 수정방울',1)],self('cave'));
 add(10,'마지막 잎새',self('cave'),[enter(town,'바람결 마을')],v);
 add(10,'세상에는 수많은 길이 있다',v,[talk(v,'레온')]);
 add(10,'너에게 어울리는 길',v,[goal('trial','trial','finish','직업 한 가지 이상 체험')]);
 add(10,'새로운 시작',v,[enter('hall','네 영웅의 전당'),goal('mentor','job','first','1차 전직')],at('ridge'));
 // Keep a journal started on the old schedule intact, including its active hunt.
 const targets={13:40,16:45,17:50};
 function balanced(){
  const journal=typeof p!=='undefined'&&p?.story?.journal?.windhaven;
  return !journal||journal.pace===2;
 }
 function contract(q,modern=balanced()){
  const total=targets[Number(q.id.split(':')[1])];
  return !total||!modern?q:{...q,objectives:q.objectives.map(o=>o.kind==='kill'?{...o,total}:o)};
 }
 const copy=o=>JSON.parse(JSON.stringify(o));
 const owner=()=>typeof p!=='undefined'&&p?.story&&typeof activeCharacterSlot==='number'&&
  Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&typeof started!=='undefined'&&started&&
  !window.leafLoading&&!(typeof StoryTrial!=='undefined'&&StoryTrial.active());
 function location(){
  const m=MAPS[p.map];
  if(m?.pathHall)return 'hall';
  if(m?.leonX&&p.map===Story.ids.ridge)return 'ridge';
  if(m?.room&&m.job)return 'mentor';
  return m?.storyId==='windvale'?town:m?.storyId;
 }
 const cursors=new Map(rows.map(q=>[Number(q.id.split(':')[1])-1,q]));
 const atCursor=i=>cursors.get(i);
 function skipRetired(s){
  if(s?.version!==1||!Array.isArray(s.history))return;
  // Keep the original journal slots. The forest monologue now leads straight to Leon.
  const counts=s.active?.counts;
  if(s.index===0&&Array.isArray(counts)&&!s.forestIntro){
   s.introKills=Math.min(10,Math.max(0,counts[0]||0));
   s.forestIntro=true;
   s.active.counts=[1];
  }
  if(s.index===2&&Array.isArray(counts)&&counts.length===2){
   // The old second counter tracked arrival in town, not an additional kill.
   s.active.counts=[counts[0]];
  }
  if(s.index===8){s.index=9;s.active=null}
  if(s.index===9&&s.active?.counts?.[0]>20&&Number.isInteger(s.active.counts[0])){
   s.extraDrillKills=Math.min(15,s.active.counts[0]-20);
   s.active.counts[0]=20;
  }
  if(s.index===10){s.index=11;s.active=null}
  // The return trip starts with Leon's report, including on old flag saves.
  if(s.index===11&&!s.active)s.active={counts:[0],seen:[]};
 }
 function state(){
  const a=p.story,s=a.journal?.windhaven;
  if(!s)return a.history?.ash||a.items?.includes('검은 잎')
   ?{version:1,pace:2,index:0,items:{corrupted_leaf:1},history:[],active:null}:null;
  if(s.version!==1||!Number.isInteger(s.index)||s.index<0||s.index>24||
     !Array.isArray(s.history)||!s.items)return null;
  // Previous journals may contain either or both of the retired reports.
  const retired=Number(s.index>8)+Number(s.index>10);
  if(s.history.length>s.index||s.history.length<s.index-retired)return null;
  const result=copy(s);skipRetired(result);
  const row=atCursor(result.index),q=row&&contract(row),a1=result.active;
  // Old saves tracked viewing and spending separately. Preserve ready reports.
  const counts=result.active?.counts;
  if(q?.id==='windhaven:07'&&Array.isArray(counts)&&counts.length===2&&counts.every(n=>n===0||n===1)){
   result.active.counts=[Math.min(...counts)];
  }
  if(a1&&(!q||!Array.isArray(a1.counts)||a1.counts.length!==q.objectives.length||
    !a1.counts.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=q.objectives[i].total)||!Array.isArray(a1.seen)))return null;
  return result;
 }
 function view(q,s){
  const objectives=contract(q).objectives.map((o,i)=>({...o,count:s.active?.counts[i]||0}));
  const next=objectives.find(o=>o.count<o.total);
  const status=!s.active?'available':next?'active':'ready';
  const map=status==='available'?q.giverMapId:next?next.mapId:q.reportMapId;
  const npc=status==='available'?q.npcId:next?next.targetNpcId:q.reportNpcId;
  return copy({...q,status,objectives,targetMapId:map,targetRegionId:map,targetNpcId:npc,
   monsterId:next?.monsterId??null,phase:next?.phase??null});
 }
 function snapshot(){
  if(!owner())return null;
  const s=state();
  if(!s)return null;
  const q=atCursor(s.index);
  return {slot:activeCharacterSlot,current:q?view(q,s):null,history:s.history,
   items:Object.entries(names).map(([id,name])=>({id,name,count:s.items[id]||0,sellable:false,usable:false}))};
 }
 function change(slot,id,action,e={}){
  if(!owner()||slot!==activeCharacterSlot||!(p.hp>0)||!e)return false;
  const s=state(),q=s&&atCursor(s.index),map=location();
  if(!q||id!==q.id||!map)return false;
  const a=s.active,cur=view(q,s);
  if(action==='accept'){
   if(a||map!==q.giverMapId||e.npcId!==q.npcId)return false;
   if(id==='windhaven:01')s.forestIntro=true;
   s.active={counts:q.objectives.map(o=>Number(o.kind==='level'&&p.level>=10||
    o.kind==='spring'&&p.story.springs?.active?.[o.key]===true)),seen:[]};
  }else if(action==='record'){
   if(cur.status!=='active')return false;
   const i=cur.objectives.findIndex(o=>o.phase===cur.phase&&o.count<o.total&&
    (!o.mapId||o.mapId===map)&&o.kind===e.kind&&o.key===e.key);
   if(i<0)return false;
   const o=q.objectives[i];
   if(o.kind==='inspect'){
    if(typeof e.objectId!=='string'||!e.objectId.trim()||a.seen.includes(e.objectId))return false;
    a.seen.push(e.objectId);
   }
   if(o.kind==='level'&&!(p.level>=10)||o.kind==='job'&&!p.job||
      o.kind==='spring'&&!p.story.springs?.active?.[o.key])return false;
   if(o.kind==='deliver'&&(e.npcId!==q.reportNpcId||!s.items[o.key]))return false;
   if(o.kind==='collect')s.items[o.key]=(s.items[o.key]||0)+1;
   a.counts[i]++;
  }else if(action==='report'){
   const transfer=id==='windhaven:24'&&map==='mentor'&&MAPS[p.map].job===p.job&&
    window.LeafRoads?.firstTown?.()!=null&&p.map===ROUTES[p.job];
   if(cur.status!=='ready'||(!transfer&&map!==q.reportMapId)||e.npcId!==q.reportNpcId)return false;
   for(const o of q.objectives)if(o.itemId){
    if(s.items[o.itemId]!==o.total)return false;
    delete s.items[o.itemId];
   }
   if(id==='windhaven:13')s.items.corrupted_mushroom_cap=1;
   if(id==='windhaven:20')s.items.corrupted_leaf_core=1;
   s.history.push(id);s.index++;s.active=null;skipRetired(s);
  }else return false;
  const j=p.story.journal??={version:1,entries:{},pins:[],muted:[]};
  j.windhaven=s;window.LeafChapter?.changed(action,q,e);save();hud();return true;
 }
 function readCurrent(){
  const s=state(),q=s&&atCursor(s.index);
  return q?view(q,s):null;
 }
 return Object.freeze({readCurrent,balanced,skipRetired,list:(modern=balanced())=>copy(rows.map(q=>contract(q,modern))),snapshot,
  accept:(slot,id,npcId)=>change(slot,id,'accept',{npcId}),
  record:(slot,id,event)=>change(slot,id,'record',event),
  report:(slot,id,npcId)=>change(slot,id,'report',{npcId})});
})();
window.LeafQuestItems=Object.freeze({snapshot:()=>window.LeafWindhaven.snapshot()?.items??[]});
