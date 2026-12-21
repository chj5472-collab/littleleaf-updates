'use strict';
// The journal owns objectives. The legacy stage key only adapts combat, gear and cutscenes.
window.LeafChapter=(()=>{
 const api=window.LeafWindhaven,rows=api.list(),keys=['rage','rescue','patrol'];
 const lines=[
 '…저 녀석들도 마을을 덮친 놈들과 똑같아. 이번엔 도망치지 않겠어.',
 '그 잎새를 어디서 얻었지? 검은 기운이 손끝까지 번졌구나. 우선 숨부터 골라라.',
 '바람이 머무는 숲에서 풀방울 30마리를 처치하고 레온에게 돌아가자.',
 ];
 const state=()=>p.story?.journal?.windhaven;
 const on=()=>!!p?.story?.chapter&&!p.job&&(state()?.index??0)<rows.length;
 const completed=()=>!p.job&&!!p.story?.chapter&&state()?.index===3;
 const trail=id=>MAPS[Story.ids[id]]?.fieldLinks?.some(e=>e.ascent);
 const travel=()=>on()||completed()&&(['wind','windhaven'].includes(place())||trail(place()));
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
 function reward(i){
  if(i===2)return {coins:0,xp:Math.round(xpToNextLevel(p.level)*0.3),items:[]};
  return rows[i]?{coins:10,xp:i===0?45-2*(state()?.introKills||0):20,items:[]}:null;
 }
 function sync(){
  const a=p.story,q=current();
  if(!q){
   if(state()?.index===3)delete state().debugReplay;
   const leaving=a.actorCue==='leonExit'&&!p.job&&a.place==='wind';
   Object.assign(a,{id:'patrol',status:'done',count:30});
   if(!p.job&&a.place!=='windhaven'&&!trail(a.place))a.place='wind';
   for(const key of ['returnToTown','afterTraining','actorX','actorPlayerX','actorPlace','actorCue','crystalX','huntTrip'])if(!leaving||!key.startsWith('actor'))delete a[key];
   return;
  }
  Object.assign(a,{id:keys[number()-1],status:q.status==='available'?'ready':'active',count:q.objectives[0].count});
 }
 function restore(){
  const a=p.story;
  if(!a)return;
  const old=['stat','gear','skill','avoid','drill','hunt','paths','watch','test','boss','try','gate'];
  if(!a.chapter&&!keys.includes(a.id)&&!old.includes(a.id))return;
  const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
  a.history??={};
  const paid=!j.windhaven?.debugReplay&&(p.job||old.includes(a.id)||a.history['windhaven:03']||a.history.patrol||a.id==='patrol'&&['done','training'].includes(a.status));
  const index=paid?3:a.id==='rescue'&&a.status==='done'?2:Math.max(0,keys.indexOf(a.id));
  if(!j.windhaven||paid&&j.windhaven.index<3||index===2&&j.windhaven.index<2){
   const active=index===2&&a.id==='patrol'&&a.status==='active'?{counts:[a.count||0],seen:[]}:null;
   j.windhaven={version:1,pace:2,index,history:rows.slice(0,index).map(q=>q.id),items:{corrupted_leaf:1},active};
  }
  a.chapter=1;
  api.skipRetired(j.windhaven);
  if(j.windhaven.index===2)a.place='wind';
  sync();
 }
 function changed(action,q){
  if(!p.story.chapter)return;
  const n=rows.findIndex(r=>r.id===q.id)+1,a=p.story;
  const from=a.actorX??480,replaying=state()?.debugReplay;
  sync();
  if(action==='report'){
   if(n===1)Object.assign(a,{actorCue:'rescue',actorPlace:'wind',actorPlayerX:p.x});
   if(n===3)Object.assign(a,{actorCue:'leonExit',actorFrom:from,actorPlayerX:p.x,actorPlace:'wind'});
   const book=a.history??={};
   if(!book[q.id]&&!(replaying&&book[keys[n-1]])){
    const r=book[q.id]=reward(n-1);
    p.coins=(p.coins||0)+r.coins;
    if(r.xp)gainXP(r.xp);
    if(n!==1)StoryRewards.show(q,r);
   }
  }
  if(action!=='record'&&!(n===3&&action==='report'))Story.refreshChapter();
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
  if(on())return e.to==='wind'&&(e.from??place())==='ruins';
  if(!completed()||p.story.actorCue)return false;
  const from=e.from??place();
  if(e.ascent)return true;
  return from==='wind'&&e.to==='windhaven'||from==='windhaven'&&e.to==='wind';
 }
 function route(){
  if(completed())return Windhaven.linksFrom(place()).find(e=>!e.ascent&&open(e));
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
 function handlesPortal(){return travel()&&!!MAPS[p.map]?.fieldLinks?.length}
 function portal(){
  if(!handlesPortal()||StoryTrial.active()||window.leafLoading||Story.paused||menuOpen)return false;
  const e=MAPS[p.map].fieldLinks.find(e=>open(e)&&Math.abs(p.x-e.x)<=e.rangeX&&Math.abs(p.y-e.y)<=e.rangeY);
  return !!e&&!p.story.raidEnd&&cross(e.from,e.to);
 }
 function cross(from,to){
  if(!travel()||p.story.raidEnd||StoryTrial.active()||!MAPS[p.map].fieldLinks?.some(e=>e.from===from&&e.to===to&&open(e)))return false;
  const first=from==='wind'&&to==='windhaven'&&!p.story.consumables?.visited?.windhaven;
  const dest=Windhaven.arrival(from,to,first);
  loadMap(index(to),dest.dir===-1);
  p.x=dest.x;p.y=dest.y;p.dir=dest.dir||1;
  cam=cameraForPlayer();save();return true;
 }
 // Keep the forest population alive through the last kill, report and later visits.
 function spawnInfo(){
  if(place()!=='wind'||!(completed()||on()&&number()===3&&current()?.status!=='available'))return;
  return {boss:false,cap:MAPS[p.map].highlands?.patrol?.capacity??6};
 }
 function kill(m,kind){
  if(!spawnInfo()||!m.storyMob||m.source!=='story'||m.storyBoss||m.alive!==false||
     m.monsterId!=='grass_slime'||!mobs.includes(m))return;
  const loot=StoryLedger.defeat(p,activeCharacterSlot,m,Story.current(),kind);
  if(on()&&current()?.status==='active')record('kill',m.monsterId,{mob:m});
  mobs=mobs.filter(x=>x!==m);
  Story.scatter(m,loot);
  Story.summon(p.x<WORLD/2?WORLD-300:640,false,'story');
  gainXP(2);
  save();hud();
 }
 const marker=()=>on()&&number()>=2&&place()==='wind'&&!p.story.actorCue?p.story.actorX??480:null;
 function focus(){
  const edge=route();
  if(edge)return [edge.x,edge.y,'dropThrough',MAPS[index(edge.to)].name+' 입장',true];
  if(current()?.status==='active'&&number()===3)return [];
  return marker()==null?[]:[marker(),GROUND,'talk','레온과 대화'];
 }
 function instruction(){
  if(completed())return place()==='wind'?'오른쪽 포탈로 바람결 마을 이동':'';
  if(!on())return '';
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
  if(key==='talk'&&Number.isFinite(x)&&Math.abs(x-p.x)>100)return [x<p.x?'left':'right',label,x,y-160];
  return [portal&&Math.abs(x-p.x)>62?(x<p.x?'left':'right'):key,label,x,y-(portal?252:160),'',portal];
 }
 // F8 starts paid quests again without changing their payout receipts.
 function debugStart(id){
  const index=keys.indexOf(id),a=p.story;
  if(index<0||!a||p.job)return false;
  const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
  j.windhaven={version:1,pace:2,index,history:rows.slice(0,index).map(q=>q.id),items:{corrupted_leaf:1},active:null,debugReplay:true};
  a.chapter=1;sync();return true;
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
   n===2?{...q,npc:'레온',npcId:'leon',dialogueKey:'rescue',fieldLines:[lines[1]]}:
   {...q,npc:'레온',npcId:'leon',fieldLines:patrolLines(q)};
  StoryDialogue.open(card,'replay',()=>{});
  return true;
 }
 function talk(id){
  if(!on()||StoryTrial.active()||p.story.actorCue||p.story.crystalX!=null)return false;
  const q=current(),n=number(),a=p.story,slot=activeCharacterSlot,map=p.map;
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
 function tick(){
  if(!started||!p.story||window.leafLoading||Story.paused||menuOpen||p.hp<=0||StoryTrial.active())return;
  if(p.story.id==='rage'&&place()==='wind'&&Story.match()){
   if(!on()||current()?.status==='available')return Story.autoRage();
   if(current().status==='active')record('scene','rage');
   if(current().status==='ready')return api.report(activeCharacterSlot,current().id,'player');
  }
 }
 function log(){
  const q=current();
  return rows.slice(0,(state()?.index||0)+Number(!!q)).map((r,i)=>{
   if(!r)return null;
   const done=r.id!==q?.id,w=done?r:q,map=index(done?r.reportMapId:targetMap());
   return {...w,npc:who(r.npcId),description:lines[i],status:done?'completed':q.status,
    objectives:done?rows[i].objectives.map(o=>({...o,count:o.total})):q.objectives,claimed:done,
    reward:p.story.history[r.id]||reward(i),map,requestMap:index(r.giverMapId),region:MAPS[map]?.name||''};
  }).filter(Boolean);
 }
 return {on,travel,handlesPortal,cross,number,current,restore,changed,record,route,portal,open,spawnInfo,kill,focus,instruction,guide,marker,talk,replay,debugStart,debugFinishPatrol,tick,log,reward,
  destination:()=>index(current()?.targetMapId),bind:()=>Windhaven.bind({talk:id=>on()&&talk(id),isOpen:e=>travel()?open(e):Story.exit()===index(e.to)})};
})();
