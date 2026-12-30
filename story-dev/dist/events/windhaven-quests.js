'use strict';
// Chapter data and transitions. Field triggers and payouts belong to the story controller.
window.LeafWindhaven=(()=>{
 const town='windhaven',train='training',camp='camp',forest='mushroom',rock='crystal';
 const names={mushroom_cap:'버섯갓',corrupted_mushroom_cap:'오염된 버섯갓',
  crystal_fragment:'수정 파편',corrupted_leaf:'검게 물든 잎새',corrupted_leaf_core:'잠식된 이끼거북의 잎새'};
 const at=(mapId,npcId='leon')=>({mapId,npcId});
 const self=m=>at(m,'player'),v=at(town),t=at(train),l=at(camp),merchant=at(camp,'camp'),shop=at(town,'windhaven_general');
 const goal=(mapId,kind,key,label,total=1)=>({mapId,targetMapId:mapId,kind,key,label,total,
  targetNpcId:kind==='talk'?key:kind==='deliver'?'leon':null,monsterId:kind==='kill'?key:null,
  itemId:kind==='collect'||kind==='deliver'?key:null});
 const talk=(a,name)=>goal(a.mapId,'talk',a.npcId,name+' 대화');
 const rows=[];
 function add(level,title,request,groups,report=request,customId){
  const number=rows.length+1;
  const id=customId||(number<=3?'windhaven:':'windhaven:training-')+String(number).padStart(2,'0');
  const objectives=groups.flatMap((group,phase)=>[group].flat().map(o=>({...o,phase})));
  rows.push({id,type:'main',level,title,requires:rows.at(-1)?.id||'ash',
   npcId:request.npcId,giverMapId:request.mapId,requestRegionId:request.mapId,
   reportNpcId:report.npcId,reportMapId:report.mapId,objectives});
 }
 add(5,'끝없는 분노',self('wind'),[goal('wind','scene','rage','숲에서 마음 추스르기')]);
 add(5,'검은 잎새를 아는 남자',at('wind'),[talk(at('wind'),'레온')]);
 add(5,'레온의 첫 수련',at('wind'),[goal('wind','kill','grass_slime','풀방울 처치',30)]);
 add(5,'새로운 귀환지',v,[goal(town,'spring','spring_windhaven','바람결 마을 생명의 샘 등록')]);
 add(5,'숲길을 지키는 법',v,[goal(forest,'kill','mushroom_slime','버섯방울 처치',30)]);
 add(6,'또 하나의 습격',v,[goal(rock,'kill','crystal_slime','수정방울 처치',35)]);
 add(7,'계곡 너머의 약속',v,[goal('mistVale','kill','dewOtter','이슬꼬리 수달 처치',40)],l);
 add(7,'불길 너머의 사람들',merchant,[talk(merchant,'타라'),talk(l,'레온'),
  goal(town,'scroll','return_windhaven','주문서로 바람결 마을 귀환')],v);
 const forgeId='windhaven:blade-lesson';
 add(7,'칼날에 담긴 가능성',v,[talk(v,'레온')],v,forgeId);
 const smithId='windhaven:first-forge';
 add(7,'첫 망치질',v,[{...goal(town,'enhance','steel_hunting_knife','보든에게서 레온의 강철 사냥칼 +1 강화'),
  targetNpcId:'windhaven_smith',itemId:'steel_hunting_knife'}],v,smithId);
 const optionId='windhaven:first-option';
 add(7,'칼날에 새긴 선택',v,[{...goal(town,'option','steel_hunting_knife','보든에게서 강화한 강철 사냥칼의 새 추가 옵션 적용'),
  targetNpcId:'windhaven_smith',itemId:'steel_hunting_knife'}],v,optionId);
 const backId='windhaven:back-to-camp';
 add(7,'다시 모닥불 곁으로',v,[talk(l,'레온')],l,backId);
 add(8,'거꾸로 난 발자국',l,[goal('mapleDusk','kill','mapleFawn','단풍뿔 사슴 처치',45)]);
 add(9,'나무가 속삭인 이름',l,[goal('whisperWood','kill','thornBoar','가시등 멧돼지 처치',50)]);
 add(10,'문을 등진 파수꾼',l,[goal('darkSanctum','kill','blightGuard','침식된 석상병 처치',55)]);
 const levelId='windhaven:level-ten',bossId='windhaven:sealed-guardian';
 add(9,'문을 열기 전에',l,[goal('darkSanctum','level','ten','10레벨 달성')],l,levelId);
 add(10,'문 너머의 발톱 소리',l,[goal('cave','kill','corrupted_crystal_slime','잠식된 이끼거북 처치')],v,bossId);
 const trialId='windhaven:four-statues';
 const paths=Object.freeze({
  warrior:{name:'전사',town:'수도 칼데온',style:'대검으로 여러 적을 한꺼번에 베어 내는 길'},
  mage:{name:'마법사',town:'마법도시 아르카나',style:'마력을 모아 적들 사이에 폭발을 일으키는 길'},
  archer:{name:'궁수',town:'솔바람 초소',style:'먼 거리에서 화살로 적의 대열을 꿰뚫는 길'},
  fighter:{name:'격투가',town:'청운도',style:'순식간에 파고들어 주먹과 발로 연타하는 길'}
 });
 for(const [key,path] of Object.entries(paths)){
  path.ticket='pass_'+key;names[path.ticket]=path.town+'행 승선권';Object.freeze(path);
 }
 add(10,'네 석상 앞에서',v,[Object.entries(paths).map(([key,path])=>
  goal('hall','trial',key,path.name+' 체험 · 수련 상대 맞히기'))],v,trialId);
 const balanced=()=>true,contract=q=>q;
 const copy=o=>JSON.parse(JSON.stringify(o));
 const owner=()=>typeof p!=='undefined'&&p?.story&&typeof activeCharacterSlot==='number'&&
  Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&typeof started!=='undefined'&&started&&
  !window.leafLoading&&!(typeof StoryTrial!=='undefined'&&StoryTrial.active());
 function location(){
  const m=MAPS[p.map];
  if(m?.pathHall)return 'hall';
  return m?.storyId==='windvale'?town:m?.storyId;
 }
 const cursors=new Map(rows.map((q,i)=>[i,q]));
 const atCursor=i=>cursors.get(i);
 function skipRetired(s){
  if(s?.version!==1||!Array.isArray(s.history))return;
  // Keep the original journal slots. The forest monologue now leads straight to Leon.
  const counts=s.active?.counts;
  // Earlier saves kept Leon at camp after the guardian fell.
  if(s.history.at(-1)===bossId||(atCursor(s.index)?.id===bossId&&counts?.[0]===1))s.atCamp=false;
  if(s.index===0&&Array.isArray(counts)&&!s.forestIntro){
   s.introKills=Math.min(10,Math.max(0,counts[0]||0));
   s.forestIntro=true;
   s.active.counts=[1];
  }
  if(s.index===2){
   s.history=rows.slice(0,2).map(q=>q.id);
   if(counts)s.active={counts:[Math.min(30,Math.max(0,counts[0]||0))],seen:[]};
  }
  if(s.index>=3&&!s.route){s.index=3;s.history=rows.slice(0,3).map(q=>q.id);s.active=null}
 }
 function state(){
  const a=p.story,s=a.journal?.windhaven;
  if(!s)return a.history?.ash||a.items?.includes('검은 잎')
   ?{version:1,pace:2,index:0,items:{corrupted_leaf:1},history:[],active:null}:null;
  if(s.version!==1||!Number.isInteger(s.index)||s.index<0||s.index>rows.length||
     !Array.isArray(s.history)||!s.items)return null;
  if(s.history.length!==s.index)return null;
  const result=copy(s);skipRetired(result);
  const row=atCursor(result.index),q=row&&contract(row),a1=result.active;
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
  const q=s.index<3||s.route?atCursor(s.index):null;
  return {slot:activeCharacterSlot,current:q?view(q,s):null,history:s.history,
   items:Object.entries(names).map(([id,name])=>({id,name,count:s.items[id]||0,sellable:false,usable:false}))};
 }
 function change(slot,id,action,e={}){
  if(!owner()||slot!==activeCharacterSlot||!(p.hp>0)||!e)return false;
  const s=state(),q=s&&(s.index<3||s.route)&&atCursor(s.index),map=location();
  if(!q||id!==q.id||!map)return false;
  const a=s.active,cur=view(q,s);
  if(action==='accept'){
   if(a||map!==q.giverMapId||e.npcId!==q.npcId)return false;
   if(id===levelId||id===bossId||id===trialId){
    const x=window.LeafChapter.marker();
    if(x==null||Math.abs(p.x-x)>134||Math.abs(p.y-GROUND)>20||id!==levelId&&p.level<10)return false;
   }
   if(id===smithId||id===optionId){
    const x=window.LeafChapter.marker();
    if(x==null||Math.abs(p.x-x)>110||Math.abs(p.y-GROUND)>20)return false;
    const row=StoryLedger.lessonBlade(p,slot,true,id===optionId);
    if(!row)return false;
    // A player may already have enhanced the gift before this quest existed.
    e.alreadyForged=!row.pending&&row.enhance>=1;
   }
   if(id===backId){
    const x=window.LeafChapter.marker();
    if(x==null||Math.abs(p.x-x)>110||Math.abs(p.y-GROUND)>20)return false;
    s.atCamp=true;
   }
   if(id==='windhaven:01')s.forestIntro=true;
   s.active={counts:q.objectives.map(o=>Number(o.kind==='enhance'&&e.alreadyForged||o.kind==='level'&&p.level>=10||
    o.kind==='spring'&&p.story.springs?.active?.[o.key]===true)),seen:[]};
   const goal=q.objectives[0];
   if(goal.kind==='kill'&&s.pendingKills?.[goal.key]){
    s.active.counts[0]=Math.min(goal.total,s.pendingKills[goal.key]);
    delete s.pendingKills[goal.key];
   }
  }else if(action==='record'){
   if(cur.status!=='active')return false;
   if(e.kind==='spring'&&!p.story.springs?.active?.[e.key])return false;
   if(e.kind==='level'&&p.level<10)return false;
   if(e.kind==='kill'){
    const m=e.mob;
    if(!m?.storyMob||m.source!=='story'||m.alive!==false||m.monsterId!==e.key||!mobs.includes(m))return false;
    if(id===bossId?!(m.storyBoss&&m.mossback&&m.paid&&p.level>=10):m.storyBoss)return false;
   }
   const i=cur.objectives.findIndex(o=>o.phase===cur.phase&&o.count<o.total&&
    (o.kind==='level'||!o.mapId||o.mapId===map)&&o.kind===e.kind&&o.key===e.key);
   if(i<0)return false;
   if(e.kind==='talk'&&e.key==='camp'&&Story.shopAt()?.target!=='camp')return false;
   if(e.kind==='talk'&&e.key==='leon'&&map===camp){
    const x=window.LeafChapter.marker();
    if(x==null||Math.abs(p.x-x)>134||Math.abs(p.y-GROUND)>20)return false;
    if(id==='windhaven:training-08'){
     if(!window.LeafConsumables.giveWindhavenScroll())return false;
     a.scrollUsed=false;
    }
   }
   if(e.kind==='option'){
    const row=p.gear?.inventory.find(r=>r.uid===p.story.forgeBladeUid);
    if(!row||row.uid!==e.uid||row.itemId!==e.key||row.pending||!(row.enhance>=1)||
       Story.shopAt()?.target!=='windhaven_smith'||e.phase!=='replace'||!e.before||e.before===e.after||
       window.LeafOptions.describe(row.options).text!==e.after)return false;
   }
   if(e.kind==='enhance'){
    const row=p.gear?.inventory.find(r=>r.uid===p.story.forgeBladeUid);
    if(!row||row.uid!==e.uid||row.itemId!==e.key||row.pending||row.enhance!==1||
       Story.shopAt()?.target!=='windhaven_smith')return false;
   }
   if(e.kind==='scroll')delete a.scrollUsed;
   if(e.kind==='scroll'||id===bossId)s.atCamp=false;
   a.counts[i]++;
  }else if(action==='report'){
   if((id===levelId||id===bossId)&&p.level<10)return false;
   if(s.index>=3){
    const x=window.LeafChapter.marker();
    if(x==null||Math.abs(p.x-x)>134||Math.abs(p.y-GROUND)>20)return false;
   }
   if(id==='windhaven:03'&&(Math.abs(p.x-(p.story.actorX??480))>134||Math.abs(p.y-GROUND)>20))return false;
   if(cur.status!=='ready'||map!==q.reportMapId||e.npcId!==q.reportNpcId)return false;
   if(id===forgeId&&!p.story.history?.[id]){
    const blade=StoryLedger.grantLeonBlade(p,slot);
    if(!blade)return false;
    e.pending=!!blade.pending;
   }
   if(id===trialId){
    if(!Object.hasOwn(paths,e.path)||p.level<10)return false;
    const path=paths[e.path];
    s.destinationJob=e.path;
    for(const other of Object.values(paths))delete s.items[other.ticket];
    s.items[path.ticket]=1;
   }
   if(id===optionId)delete p.story.forgeBladeUid;
   s.history.push(id);s.index++;s.active=null;skipRetired(s);
   // Advance past previously rewarded hunts only after the spring report.
   while(s.legacyTraining&&[4,5].includes(s.index)&&p.story.history?.[rows[s.index].id]){
    s.history.push(rows[s.index++].id);
   }
  }else return false;
  const j=p.story.journal??={version:1,entries:{},pins:[],muted:[]};
  if(action==='record'&&(id===smithId||id===optionId)){
   // The workshop has already staged the new rank/option and wallet.
   // Commit them with Leon's objective. state() gave us a detached journal.
   const before=j.windhaven,story=p.story,{id:oldId,status,count}=story;
   j.windhaven=s;
   let saved=false;
   try{window.LeafChapter?.changed(action,q,e);saved=save()!==false}catch{}
   if(!saved){
    j.windhaven=before;Object.assign(story,{id:oldId,status,count});return false;
   }
   hud();return true;
  }
  j.windhaven=s;window.LeafChapter?.changed(action,q,e);save();hud();return true;
 }
 function readCurrent(){
  const s=state(),q=s&&(s.index<3||s.route)&&atCursor(s.index);
  return q?view(q,s):null;
 }
 return Object.freeze({trialId,paths,forgeId,smithId,optionId,backId,levelId,bossId,itemName:id=>names[id],readCurrent,balanced,skipRetired,list:(modern=balanced())=>copy(rows.map(q=>contract(q,modern))),snapshot,
  accept:(slot,id,npcId)=>change(slot,id,'accept',{npcId}),
  record:(slot,id,event)=>change(slot,id,'record',event),
  report:(slot,id,npcId,path)=>change(slot,id,'report',{npcId,path})});
})();
window.LeafQuestItems=Object.freeze({nameOf:key=>window.LeafHarvestErrands?.nameOf(key)||window.LeafHarvest?.nameOf(key)||window.LeafErrands?.nameOf(key)||window.LeafMilly?.nameOf(key)||window.LeafWindhaven.itemName(key),
 snapshot:()=>[...(window.LeafWindhaven.snapshot()?.items??[]),...(window.LeafErrands?.items()??[]),...(window.LeafMilly?.items()??[]),...(window.LeafHarvest?.bag()??[]),...(window.LeafHarvestErrands?.items()??[])]});
