'use strict';
// The journal owns objectives. The legacy stage key only adapts combat, gear and cutscenes.
window.LeafChapter=(()=>{
 const api=window.LeafWindhaven,rows=api.list(true),legacy=api.list(false),town='windhaven';
 // Field gates, reports and old saves use the original quest numbers.
 for(const list of [rows,legacy]){list.splice(8,0,null);list.splice(10,0,null)}
 const keys='rage rescue patrol patrol patrol patrol stat gear - drill - drill hunt hunt paths watch test test test boss paths paths try gate'.split(' ');
 const lines=[
 '…저 녀석들도 마을을 덮친 놈들과 똑같아. 이번엔 도망치지 않겠어.',
 '그 잎새를 어디서 얻었지? 검은 기운이 손끝까지 번졌구나. 우선 숨부터 골라라.',
 '이 숲에서 풀방울 30마리를 잡고 내게 돌아오렴. 그다음에 바람결 마을로 가자꾸나.',
 '광장 한가운데 샘에 손을 대 봐라. 지쳤을 때 돌아올 곳이 생길 거다.',
 '혼자서 모든 걸 해결할 수는 없단다. 네 명의 상인에게 인사를 건네 보렴.',
 '강해지고 싶다고? 그럼 서쪽 수련장으로 오렴. 내가 먼저 가 있으마.',
 '자기 몸을 알아야 오래 싸울 수 있다. 스탯창을 열어 네 상태를 살펴보고 닫아 보렴.',
 '같은 단검이라도 날이 다르면 위력이 달라진다. 두 자루를 비교하고 더 강한 쪽을 쥐어 봐라.',
 null,
 '자세를 유지하면서 풀방울 20마리를 잡고 돌아오렴.',
 null,
 '바람결 마을로 돌아가 레온을 만나자.',
 '요즘 버섯방울이 유난히 사나워졌어요. 버섯갓 열 개만 가져다줄래요? 숲길도 좀 정리해 주세요.',
 '버섯갓 안쪽이 시커멓다. 그 잎새와 같은 기운이야. 레온에게 보여 드리자.',
 '타라가 보낸 전갈에도 같은 이야기가 있었다. 야영지로 가서 직접 들어 보렴.',
 '보급품을 실은 수레가 숲을 지나지 못해요. 길을 막고 있는 버섯방울을 쫓아 주세요.',
 '수정숲까지 오염이 번졌구나. 수정방울을 쓰러뜨리고 파편 열 개를 모아 오렴.',
 '파편이 숲 안쪽을 향해 떨린다. 오염된 수정 세 곳을 조사하고 동굴 입구를 찾아보자.',
 '저 안에는 지금껏 본 것보다 강한 녀석이 있다. 수정을 지키는 방울들과 싸워 10레벨까지 준비하자.',
 '동굴 깊은 곳의 타락한 수정방울을 쓰러뜨려라. 놈이 품고 있는 것이 있을 거다.',
 '또 검은 잎새다. 마을로 돌아가 레온에게 보여 드리자.',
 '두 잎새에 같은 무늬가 있구나. 그 근원을 찾으려면 이제 네 길을 정해야 한다.',
 '환영의 수련장에서 원하는 직업을 직접 체험하고 돌아오렴.',
 '네 영웅의 전당을 지나 전망대에서 만나자. 전직을 확정하면 스승과 함께 새 마을로 떠나게 될 거야.'
 ];
 const state=()=>p.story?.journal?.windhaven;
 const on=()=>!!p?.story?.chapter&&(!state()||state().index<24)&&!p.story.huntTrip;
 // Reporting the last quest stops quest events, not access to unlocked roads.
 const travel=()=>on()||!!(p?.story?.chapter&&!p.story.huntTrip&&state()?.index===rows.length&&p.story.status==='done');
 const number=()=>(state()?.index||0)+1;
 const place=()=>MAPS[p.map]?.pathHall?'hall':MAPS[p.map]?.leonX?'ridge':MAPS[p.map]?.room?'mentor':MAPS[p.map]?.storyId;
 let last,cache;
 function current(){
  const s=state();
  if(!cache||s!==last){last=s;cache=api.readCurrent()}
  return cache;
 }
 const next=q=>q.objectives.find(o=>o.count<o.total);
 const who=id=>id==='player'?'모험가':Windhaven.npc(id)?.npcName||'레온';
 const index=id=>id==='mentor'?Story.ids.ridge:Windhaven.indexOf(id||'crystal');
 // Indexed by quest number. A full level includes the hunt and its reports.
 // Lv.9 leaves exactly 100 XP for the final training, before the Lv.10 cap.
 const huntXP={3:2,10:3,13:3,16:4,17:4};
 const reports=[25,20,75,10,15,10,15,60,60,75,40,40,100,50,80,140,90,60,0];
 function reward(i){
  if(!rows[i])return null;
  const level=rows[i].level,group=rows.filter(q=>q?.level===level);
  const k=group.indexOf(rows[i]),budget=level<10?xpToNextLevel(level):0;
  let xp=api.balanced()?(reports[i]??0):Math.floor(budget*(k+1)/group.length)-Math.floor(budget*k/group.length);
  // Preserve the original forest XP without paying again for old kills.
  if(i===0&&api.balanced())xp+=2*(10-(state()?.introKills||0));
  // Keep level 6 on pace without paying the removed lesson twice on upgraded saves.
  if(level===6){
   const received=p.story.history?.['windhaven:09']||state()?.history?.includes('windhaven:09');
   if(api.balanced()){
    // Move the XP from the shortened hunt into the report. Count paid kills only once.
    if(i===9)xp+=(received?0:reports[8])+(15-(state()?.extraDrillKills||0))*huntXP[10];
   }
   else xp=i===7?Math.floor(budget/3):budget-Math.floor(budget*(received?2:1)/3);
  }
  if(level===7){
   const paid=p.story.history?.['windhaven:11']||state()?.history?.includes('windhaven:11');
   if(api.balanced()){if(i===11&&!paid)xp+=reports[10]}
   else if(paid)xp=Math.floor(budget*(k+2)/4)-Math.floor(budget*(k+1)/4);
  }
  return {coins:5+level,xp,
   items:i===7?['iron_dagger','steel_hunting_knife']:i===11?['return_windhaven']:[]};
 }
 function sync(){
  const a=p.story,q=current();
  if(!q){Object.assign(a,{id:'gate',status:'done',count:0});return}
  const n=number(),o=next(q);
  a.id=keys[n-1];a.status=q.status==='available'?'ready':'active';
  a.count=q.status==='ready'?1:o?.kind==='kill'?o.count:0;
  if(n===23)a.status='ready';
 }
 // Older characters used a separate patrol and an extra level gate. Join the
 // journal at the matching step without replaying paid quests or losing kills.
 function joinForest(a){
  const paid=a.id==='patrol'&&a.status==='training'||a.id==='stat'&&a.place==='wind'&&a.history?.patrol;
  const index=paid?3:['rage','rescue','patrol'].indexOf(a.id);
  if(index<0||p.job||a.huntTrip)return;
  const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
  const active=!paid&&a.status==='active';
  const count=index===2?Math.min(30,a.count||0):index===0?Math.min(10,a.count||0):0;
  const history=rows.slice(0,index).map(q=>q.id);
  j.windhaven={version:1,pace:2,index,history,items:{corrupted_leaf:1},
   active:active?{counts:[count],seen:[]}:null};
  a.chapter=1;
  delete a.afterTraining;
  if(paid){delete a.actorX;delete a.actorPlayerX;delete a.actorPlace}
 }
 function restore(){
  const a=p.story;
  if(!a||!window.LeafWindhaven)return;
  if(!a.chapter)joinForest(a);
  if(a.chapter&&a.place==='windvale')a.place=town;
  if(a.chapter){api.skipRetired(state());sync()}
 }
 function changed(action,q,event){
  if(!p.story.chapter)return;
  const n=rows.findIndex(r=>r?.id===q.id)+1,a=p.story;
  sync();
  // Only a journal-confirmed kill earns experience, never a second pickup or a replay.
  if(action==='record'&&event?.kind==='kill'&&api.balanced()&&huntXP[n])gainXP(huntXP[n]);
  if(action==='accept'&&n===7)a.trainingPoint=true;
  if(action==='report'){
   if(n===10&&!a.history?.[q.id]){
    const d=a.consumables??={version:1,counts:{},until:{},visited:{}};
    d.counts.return_windhaven=Math.min(99,(d.counts.return_windhaven||0)+1);
   }
   // The next offer is part of the same conversation in the forest.
   if(n!==2)delete a.actorX;
   delete a.actorPlace;delete a.actorPlayerX;
   if(n===1)Object.assign(a,{actorCue:'rescue',actorPlace:'wind',actorPlayerX:p.x});
   const book=a.history??={};
   if(!book[q.id]){
    const r=book[q.id]=reward(n-1);
    p.coins=(p.coins||0)+r.coins;
    if(r.xp)gainXP(r.xp);
    if(n!==1)StoryRewards.show(q,r);
   }
  }
  if(action!=='record')Story.refreshChapter();
 }
 function record(kind,key,extra={}){
  if(!on())return false;
  return api.record(activeCharacterSlot,current().id,{kind,key,...extra});
 }
 function targetMap(){
  const q=current();
  return q.targetMapId||'crystal';
 }
 function open(e){
  const n=number(),active=current()?.status!=='available';
  const unlocked=k=>n>k||n===k&&active;
  switch(e.to){
   case 'ruins':return false;
   case 'wind':return true;
   case town:return n>3;
   case 'training':return unlocked(6);
   case 'mushroom':return unlocked(13)&&p.level>=7;
   case 'camp':return unlocked(15)&&p.level>=8;
   case 'crystal':return unlocked(17)&&p.level>=9;
   case 'cave':return (n===20&&active||n===21&&!active)&&p.level>=10;
   case 'trial':return unlocked(23)&&p.level>=10;
   case 'ridge':case 'hall':return unlocked(24)&&p.level>=10;
   default:return false;
  }
 }
 function route(){
  if(!on())return;
  const target=targetMap(),goal=target==='mentor'?'ridge':target,from=place();
  if(goal===from||!Story.here())return;
  const queue=[[from,null]],seen=new Set([from]);
  for(const [id,first] of queue)for(const e of Windhaven.linksFrom(id)){
   if(seen.has(e.to)||!open(e))continue;
   if(e.to===goal)return first||e;
   seen.add(e.to);queue.push([e.to,first||e]);
  }
 }
 function handlesPortal(){
  const map=MAPS[p.map];
  if(!travel()||!map?.fieldLinks?.length)return false;
  // A mentor room's right exit belongs to the job fields after the final report.
  return !map.room||p.x<170||number()===24;
 }
 function portal(){
  if(!handlesPortal()||StoryTrial.active()||window.leafLoading||Story.paused||menuOpen)return false;
  if(number()===24&&p.job&&place()==='mentor'&&p.x>WORLD-310){
   msg('왼쪽 출구를 통해 전망대의 레온에게 보고하세요.');return true;
  }
  const e=MAPS[p.map].fieldLinks.find(e=>!e.requiresJobSelection&&
   Math.abs(p.x-e.x)<=e.rangeX&&Math.abs(p.y-e.y)<=e.rangeY);
  if(!e)return false;
  if(!open(e)){msg('아직 열리지 않은 길이에요. '+instruction());return true}
  if(e.from==='ruins'&&p.story.raidEnd||e.from==='wind'&&p.story.actorCue||
     e.from==='cave'&&p.story.crystalX!=null)return true;
  return cross(e.from,e.to);
 }
 function cross(from,to){
  const edge=MAPS[p.map].fieldLinks?.find(e=>e.from===from&&e.to===to);
  if(!travel()||!edge||edge.requiresJobSelection||!open(edge)||StoryTrial.active())return false;
  const dest=Windhaven.arrival(from,to,to===town&&number()===4&&!p.story.consumables?.visited?.windhaven);
  loadMap(index(to),dest.dir===-1);
  p.x=dest.x;p.y=dest.y;p.dir=dest.dir||1;
  // loadMap populated around the default entry before the reverse portal moved us.
  if(MAPS[p.map].highlands?.patrol&&mobs.some(m=>m.source==='story'&&Math.abs(m.x-p.x)<165&&Math.abs(m.base-p.y)<95))
   Story.refreshChapter();
  cam=cameraForPlayer();save();return true;
 }
 function spawnInfo(){
  const q=current(),o=next(q);
  if(q.status!=='active'||place()!==targetMap()||!['kill','collect','level'].includes(o?.kind))return;
  const boss=number()===20;
  return {boss,cap:boss?1:(MAPS[p.map].highlands?.patrol?.capacity??6)};
 }
 function kill(m,kind){
  const info=spawnInfo();
  if(!info||m.alive!==false||m.source!=='story'||!m.storyMob||!mobs.includes(m)||!!m.storyBoss!==info.boss)return;
  if(info.boss)window.LeafPerfect?.finish(m);
  mobs=mobs.filter(x=>x!==m);
  const q=current(),o=next(q);
  {
   const loot=StoryLedger.defeat(p,activeCharacterSlot,m,Story.current(),kind)||{};
   const item=q.objectives.find(v=>v.kind==='collect'&&v.count<v.total);
   if(item)loot.quest=item.key;
   Story.scatter(m,loot);
   if(info.boss)p.story.crystalX=m.x;
   if(o.kind==='level'){gainXP(4);if(p.level>=10)record('level','10')}
   else if(o.kind!=='collect')record(o.kind,m.monsterId);
  }
  if(!spawnInfo())mobs=mobs.filter(x=>x.source!=='story');
  else Story.summon(p.x<WORLD/2?WORLD-300:640,false,'story');
  save();hud();
 }
 function focus(){
  const q=current(),o=next(q),id=q.targetNpcId,here=place(),edge=route();
  if(edge)return [edge.x,edge.y,'dropThrough',MAPS[index(edge.to)].name+' 입장',true];
  if(number()===24&&here==='hall')return [1360,574,'dropThrough','오른쪽 전망대로 이동',true];
  if(number()===24&&here==='mentor')return p.job?[90,574,'dropThrough','전망대로 돌아가 레온에게 보고',true]:[MENTORS[MAPS[p.map].job].x,574,'talk','스승과 대화해 전직하기'];
  if(here==='ridge')return [350,574,'talk',p.job?'레온에게 보고':'레온에게 직업 선택'];
  if(here!==targetMap())return [];
  if(number()===1)return [];
  if(id==='player')return [p.x,p.y,'talk',q.status==='ready'?'마음 정리하기':q.title];
  if(id==='leon'&&here!==town||here==='trial'&&o?.kind==='trial')return [p.story.actorX??480,GROUND,'talk','레온과 대화'];
  if(id){const n=Windhaven.npc(id);if(n)return [n.x,n.y,'talk',n.npcName+' 대화']}
  if(!o)return [];
  let point;
  if(o.kind==='spring')point=MAPS[p.map].spring;
  if(o.kind==='inspect')point=Windhaven.data.crystals.find(x=>!state().active.seen.includes(x.objectId));
  if(o.kind==='discover')point=Windhaven.data.discovery;
  if(point)return [point.x,point.y,'talk',o.label];
  if(['stats','gear'].includes(o.kind))return [null,null,o.kind==='stats'?'equipment':'inventory',o.label];
  if(o.kind==='collect'){
   const drop=Story.questDrop(o.key);
   if(drop)return [drop.x,drop.oy,'pickup',o.label];
  }
  const label=o.kind==='level'?o.label+' · EXP '+p.xp+' / '+xpToNextLevel(p.level):o.label;
  return [null,null,'move',label];
 }
 function instruction(){
  const q=current();
  if(!q)return '전직 완료';
  const o=next(q);
  return (focus()[3]||q.title)+(q.status==='active'&&o?.total>1?' · '+o.count+' / '+o.total:'');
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
  if(key==='talk'&&Number.isFinite(x)&&Math.abs(x-p.x)>100)return [x<p.x?'left':'right',label,x,y-160];
  return [portal&&Math.abs(x-p.x)>62?(x<p.x?'left':'right'):key,label,x,y-160,'',portal];
 }
 function marker(){
  if(!['wind','training','trial','camp'].includes(place()))return null;
  if(place()==='camp'&&(number()<17||number()>20)||place()==='wind'&&number()!==2&&number()!==3)return null;
  return p.story.actorX??480;
 }
 function talk(id){
  if(!on()||StoryTrial.active()||p.story.actorCue||p.story.crystalX!=null)return false;
  const q=current(),n=number(),o=next(q),a=p.story,slot=activeCharacterSlot,map=p.map;
  if(n===1)return false;
  if(id&&q.targetNpcId==='player'&&place()===targetMap())id='player';
  if(!id){
   if(q.targetNpcId!=='player'&&place()===town&&Windhaven.talk())return true;
   if(place()==='camp'&&Story.shopAt())id='camp';
   else if(q.targetNpcId==='player'&&place()===targetMap())id='player';
   else if(marker()!=null&&Math.abs(p.x-marker())<=134&&Math.abs(p.y-GROUND)<=20)id='leon';
   else{
    if(place()===targetMap()&&q.status==='active'){
     const [x,y]=focus();
     if(o.kind==='discover'&&Math.abs(p.x-x)<=90&&Math.abs(p.y-y)<=30)record(o.kind,o.key);
     if(o.kind==='inspect'){
      const pt=Windhaven.data.crystals.find(v=>Math.abs(p.x-v.x)<=v.rangeX&&Math.abs(p.y-v.y)<=v.rangeY);
      if(pt&&record(o.kind,o.key,pt))Windhaven.inspectSample(Windhaven.data.crystals.indexOf(pt));
     }
    }
    return true;
   }
  }
  if(n===23&&q.status==='active'&&place()==='trial'&&id==='leon'){StoryTrial.open();return true}
  const visit=q.status==='active'&&q.objectives.some(v=>v.kind==='talk'&&v.phase===q.phase&&v.key===id&&v.mapId===place()&&v.count<v.total);
  if(!visit&&(q.targetNpcId!==id||targetMap()!==place()))return false;
  const ready=q.status==='ready',person=Windhaven.npc(id);
  const reports={
   3:'잘했다. 이걸로 첫 수련은 끝이다.\n오른쪽 숲길을 따라 바람결 마을로 오렴. 마을에서 다시 만나자.',
   4:'이제 길을 잃더라도 샘을 기억하면 된다.',
   5:'이제 필요한 게 생기면 누구를 찾아갈지 알겠구나.',
   6:'잘 찾아왔다. 이곳에선 네가 직접 해 보는 게 중요하다.',
   7:'좋다. 싸울 때도 네 몸 상태를 잊지 마라.',
   8:'날이 더 단단한 쪽을 골랐구나. 이제 그 칼은 네 것이다.',
   10:'좋아, 자세가 한결 안정됐구나. 수련은 여기까지다.\n이제 바람결 마을로 돌아오렴.',
   12:'무사히 돌아왔구나. 마침 잡화 상인이 널 찾더라.',
   13:'잠깐만요. 이 버섯갓 하나만 안쪽이 새까매요. 레온에게 꼭 보여 주세요.',
   16:'이제 보급 수레가 지나갈 수 있겠어요. 레온이 저쪽 모닥불 곁에서 기다려요.',
   17:'이 파편을 보렴. 검은 무늬가 꼭 뿌리처럼 안쪽을 향하고 있구나.',
   18:'동굴을 찾았구나. 서둘러 들어가기 전에 준비를 마치자.',
   19:'이제 가도 좋다. 혼자 감당하기 어렵다면 주저하지 말고 돌아오렴.',
   20:'마을에서 주운 것과 똑같은 잎새다. 조심히 챙겨 두자.',
   21:'수정 안에 이 잎새가 있었다고? 네 마을에 일어난 일이 우연은 아니었구나.',
   23:'직접 싸워 보니 어떠냐? 네 손에 가장 잘 맞는 길을 생각해 보렴.',
   24:'이제 너도 어엿한 모험가구나. 네가 택한 길에서 그 잎새의 비밀을 밝혀내길 바란다.'
  };
  const line=ready?(reports[n]||'고생했어. 이제 다음 길로 가자.'):
   visit?person?.lines?.[0]||'반갑구나.':o?.kind==='deliver'?'버섯갓의 무늬가 잎새와 같구나.':lines[n-1];
  const forest=n===2||n===3;
  StoryDialogue.open({...q,alwaysShow:forest||n===10&&ready,npc:who(id),npcId:id,
   dialogueKey:forest&&!ready?keys[n-1]:null,fieldLines:[line],total:id==='player'||n===2?0:1},
   !ready&&!visit&&q.status==='available'?'offer':'field',()=>{
    if(slot!==activeCharacterSlot||a!==p.story||p.map!==map||current()?.id!==q.id||current().status!==q.status)return;
    if(q.status==='available'){
     if(n===8){const error=StoryLedger.beginComparison(p,slot);if(error)return msg(error)}
     if(!api.accept(slot,q.id,id))return;
    }
    const step=next(current());
    if(step?.kind==='talk')record('talk',id);
    if(step?.kind==='deliver')record('deliver',step.key,{npcId:id});
    if(current().status==='ready'&&q.reportNpcId===id&&q.reportMapId===place()){
     if(api.report(slot,q.id,id)&&n===2)talk('leon');
    }
   });
  return true;
 }
 function tick(){
  if(!started||!p.story||window.leafLoading||Story.paused||menuOpen||p.hp<=0||StoryTrial.active())return;
  if(p.story.id==='rage'&&place()==='wind'&&Story.match()){
   if(!on()||current().status==='available')return Story.autoRage();
   if(current().status==='active')record('scene','rage');
   if(current().status==='ready')return api.report(activeCharacterSlot,current().id,'player');
  }
  if(!on())return;
  const q=current(),o=next(q),here=place();
  if(q.status!=='active')return;
  if(o.kind==='enter'&&here===o.key)record('enter',here);
  else if(o.kind==='job'&&p.job&&here==='mentor')record('job','first');
  else if(o.kind==='spring'&&p.story.springs?.active?.[o.key])record('spring',o.key);
  else if(o.kind==='level'&&p.level>=10)record('level','10');
 }
 function log(){
  const q=current();
  const contracts=api.balanced()?rows:legacy;
  return rows.slice(0,(state()?.index||0)+Number(!!q)).map((r,i)=>{
   if(!r)return null;
   const done=r.id!==q?.id,w=done?r:q,map=index(done?r.reportMapId:targetMap());
   return {...w,npc:who(r.npcId),description:lines[i],status:done?'completed':q.status,
    objectives:done?contracts[i].objectives.map(o=>({...o,count:o.total})):q.objectives,claimed:done,
    reward:p.story.history[r.id]||reward(i),map,requestMap:index(r.giverMapId),region:MAPS[map]?.name||''};
  }).filter(Boolean);
 }
 return {on,travel,handlesPortal,cross,number,current,restore,changed,record,route,portal,open,spawnInfo,kill,focus,instruction,guide,marker,talk,tick,log,reward,
  destination:()=>index(targetMap()),bind:()=>Windhaven.bind({talk:id=>on()&&talk(id),isOpen:e=>travel()?open(e):Story.exit()===index(e.to)})};
})();
