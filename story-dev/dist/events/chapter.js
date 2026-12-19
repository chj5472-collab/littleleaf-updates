'use strict';
// The journal owns objectives. The legacy stage key only adapts combat, gear and cutscenes.
window.LeafChapter=(()=>{
 const api=window.LeafWindhaven,rows=api.list(),keys=['rage','rescue'];
 const lines=[
 '…저 녀석들도 마을을 덮친 놈들과 똑같아. 이번엔 도망치지 않겠어.',
 '그 잎새를 어디서 얻었지? 검은 기운이 손끝까지 번졌구나. 우선 숨부터 골라라.',
 ];
 const state=()=>p.story?.journal?.windhaven;
 const on=()=>!!p?.story?.chapter&&!p.job&&(state()?.index??0)<rows.length;
 const travel=on;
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
  return rows[i]?{coins:10,xp:i===0?45-2*(state()?.introKills||0):20,items:[]}:null;
 }
 function sync(){
  const a=p.story,q=current();
  if(!q){
   Object.assign(a,{id:'rescue',status:'done',count:0});
   if(!p.job)a.place='wind';
   for(const key of ['returnToTown','afterTraining','actorX','actorPlayerX','actorPlace','actorCue','crystalX','huntTrip'])delete a[key];
   return;
  }
  Object.assign(a,{id:keys[number()-1],status:q.status==='available'?'ready':'active',count:0});
 }
 function restore(){
  const a=p.story;
  if(!a)return;
  const old=['patrol','stat','gear','skill','avoid','drill','hunt','paths','watch','test','boss','try','gate'];
  if(!a.chapter&&!keys.includes(a.id)&&!old.includes(a.id))return;
  const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
  const index=p.job||old.includes(a.id)||a.status==='done'?2:Math.max(0,keys.indexOf(a.id));
  if(!j.windhaven||index===2)j.windhaven={version:1,pace:2,index,history:rows.slice(0,index).map(q=>q.id),items:{corrupted_leaf:1},active:null};
  a.chapter=1;
  a.history??={};
  api.skipRetired(j.windhaven);
  sync();
 }
 function changed(action,q){
  if(!p.story.chapter)return;
  const n=rows.findIndex(r=>r.id===q.id)+1,a=p.story;
  sync();
  if(action==='report'){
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
 function open(e){return on()&&e.to==='wind'}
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
 function handlesPortal(){return on()&&!!MAPS[p.map]?.fieldLinks?.length}
 function portal(){
  if(!handlesPortal()||StoryTrial.active()||window.leafLoading||Story.paused||menuOpen)return false;
  const e=MAPS[p.map].fieldLinks.find(e=>open(e)&&Math.abs(p.x-e.x)<=e.rangeX&&Math.abs(p.y-e.y)<=e.rangeY);
  return !!e&&!p.story.raidEnd&&cross(e.from,e.to);
 }
 function cross(from,to){
  if(!on()||StoryTrial.active()||!MAPS[p.map].fieldLinks?.some(e=>e.from===from&&e.to===to&&open(e)))return false;
  const dest=Windhaven.arrival(from,to,false);
  loadMap(index(to),dest.dir===-1);
  p.x=dest.x;p.y=dest.y;p.dir=dest.dir||1;
  cam=cameraForPlayer();save();return true;
 }
 const spawnInfo=()=>null,kill=()=>false;
 const marker=()=>on()&&number()===2&&place()==='wind'?p.story.actorX??480:null;
 function focus(){
  const edge=route();
  if(edge)return [edge.x,edge.y,'dropThrough',MAPS[index(edge.to)].name+' 입장',true];
  return marker()==null?[]:[marker(),GROUND,'talk','레온과 대화'];
 }
 function instruction(){return on()?focus()[3]||current().title:''}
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
 function talk(id){
  if(!on()||StoryTrial.active()||p.story.actorCue||p.story.crystalX!=null)return false;
  const q=current(),n=number(),a=p.story,slot=activeCharacterSlot,map=p.map;
  if(n===1)return false;
  if(place()!=='wind'||id&&id!=='leon'||Math.abs(p.x-marker())>134||Math.abs(p.y-GROUND)>20)return false;
  StoryDialogue.open({...q,alwaysShow:true,npc:'레온',npcId:'leon',dialogueKey:'rescue',fieldLines:[lines[1]],total:0},'offer',()=>{
   if(slot!==activeCharacterSlot||a!==p.story||p.map!==map||current()?.id!==q.id||current().status!==q.status)return;
   if(q.status==='available'&&!api.accept(slot,q.id,'leon'))return;
   if(current().status==='active')record('talk','leon');
   if(current().status==='ready')api.report(slot,q.id,'leon');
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
 return {on,travel,handlesPortal,cross,number,current,restore,changed,record,route,portal,open,spawnInfo,kill,focus,instruction,guide,marker,talk,tick,log,reward,
  destination:()=>index(current()?.targetMapId),bind:()=>Windhaven.bind({talk:id=>on()&&talk(id),isOpen:e=>travel()?open(e):Story.exit()===index(e.to)})};
})();
