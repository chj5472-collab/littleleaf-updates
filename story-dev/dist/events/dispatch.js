'use strict';
// Independent of the chapter counter. Each field can be solved in any order.
// Only a return to the client turns a win into a one-time XP receipt.
window.LeafDispatch=(()=>{
 const packs=new Map(),anchors=new WeakMap(),clientX=1830;
 let busy=false;
 function register(key,pack){
  if(!key||packs.has(key)||!pack.npc||!pack.intro?.length||!pack.ending?.length||
    pack.fields?.length!==4||new Set(pack.fields.map(f=>f.i)).size!==4||
    pack.fields.some(f=>!Number.isInteger(f.i)||f.i<1||f.i>5||!f.object||!f.scene?.goals?.length||!f.done?.length||!f.lead?.length))
   throw Error('지역 의뢰 등록 오류 '+key);
  packs.set(key,pack);
 }
 const journal=()=>p.story?.journal;
 const receipt=key=>journal()?.dispatch?.[key];
 // Reaching the fourth town follows the previous report, not the level curve.
 const unlocked=key=>packs.has(key)&&LeafJobChapters.eligible(key);
 function invitation(key){
  if(!unlocked(key)||receipt(key)||p.secondJob||p.map!==Story.ids[key]||journal()?.pilgrimage?.[key]?.step>0)return '';
  switch(key){
   case 'vowelspring':return '옷깃에서 또 짹짹 소리가 나네. 떠나기 전에 오른쪽에 계신 인형사 토리 씨한테 이 새를 보여 드릴까?';
   case 'nightpine':return '오른쪽에 저 큰 가방을 멘 사람이 전령 해솔 씨구나. 갯길로 갈 짐이라면 내가 좀 나눠 들어도 되겠어.';
   case 'openhand':return '다들 쉬는 시간에도 저렇게 꼿꼿이 서 있나? 오른쪽에 있는 수련생 아루한테 슬쩍 물어봐야지.';
   default:return '';
  }
 }
 const pending=(book,f)=>book?.marks?.[f.i]?.won===true&&!book.paid?.[f.i];
 const id=(key,f)=>'dispatch:'+key+':'+f.i;
 const amount=f=>Math.round(xpToNextLevel(24+f.i)*.2);
 function log(){
  const rows=[],region=MAPS[p.map]?.journey?.key;
  for(const [key,pack] of packs){
   const book=receipt(key),town=Story.ids[key];
   // Keep the offer visible along this road. Only spot() can start a site,
   // and it still requires an accepted request in the current slot.
   if(!unlocked(key)||(!book&&town!==p.map&&region!==key&&LeafJobChapters.trainingTown?.()!==key))continue;
   const desk=MAPS[town].name+' · 마을 중앙 오른쪽의 '+pack.npc;
   for(const f of pack.fields){
    const mark=book?.marks?.[f.i],claimed=!!book?.paid?.[f.i],ready=pending(book,f);
    const waiting=ready&&p.level<25;
    const status=claimed?'completed':!book?'available':ready&&!waiting?'ready':'active';
    const field=Story.ids[key+'_'+f.i],map=status==='active'&&!ready?field:town;
    const total=f.scene.goals.length,done=ready||claimed;
    const count=done?total:Math.max(0,Math.min(total-1,Number(mark?.state?.step)||0));
    const npc=pack.npc,label=waiting?'25레벨에 '+npc+'에게 보고':ready?npc+'에게 보고':(book?'':'수락 후 ')+f.object+' 조사';
    const description=claimed?npc+'에게 보고를 마쳤어요.':ready?pack.title+'\n'+
     (waiting?'25레벨이 되면 ':'')+desk+'에게 보고하세요.':
     !book?pack.title+'\n'+desk+'에게 먼저 부탁을 받으세요.\n'+
       MAPS[field].name+' 오른쪽 입구 근처에서 '+f.object+' 조사.':
     pack.title+'\n'+MAPS[field].name+' 오른쪽 입구 근처에서 '+f.object+' 조사.\n'+
     '순서는 자유예요. 25레벨부터 마친 일들을 '+npc+'에게 보고하세요.';
    // Keep the request marker in town until accepted. The local hint is a
    // read-only link, even when the player has pinned another side quest.
    const onsite=field===p.map&&MAPS[field]?.journey?.hunt&&!done;
    const siteHint=onsite?{object:f.object,town:MAPS[town].name,started:!!mark?.read}:undefined;
    rows.push({id:id(key,f),type:'side',npc,level:24+f.i,title:f.scene.title,map,requestMap:town,region:MAPS[map].name,siteHint,
     status,claimed,description,reward:{xp:(claimed?book.atCap?.[f.i]:p.level>=60)?0:amount(f),coins:0,items:[]},objectives:[waiting?{kind:'level',label,count:p.level,total:25}:{kind:ready?'talk':'inspect',label,count,total}]});
   }
  }
  return rows;
 }
 function anchor(map){
  if(anchors.has(map))return anchors.get(map);
  const avoid=[...LeafRoads.gatherNodes(map),...(map.traversal?.climbs||[])];
  const gaps=[560,640,475,730,415];
  const score=d=>Math.min(210,...avoid.map(n=>Math.abs(map.width-d-n.x)));
  gaps.sort((a,b)=>score(b)-score(a));
  const x=map.width-gaps[0];anchors.set(map,x);return x;
 }
 function client(key){
  if(!unlocked(key))return;
  const pack=packs.get(key),book=receipt(key);
  return {key,pack,book,x:clientX,name:pack.npc,mark:!book?'sideOffer':p.level>=25&&pack.fields.some(f=>pending(book,f))?'report':null};
 }
 function spot(){
  const map=MAPS[p.map],j=map?.journey;
  if(!j||!unlocked(j.key))return;
  const {key,i}=j,pack=packs.get(key),book=receipt(key);
  if(!i)return client(key);
  if(!book||!j.hunt||book.paid?.[i]||book.marks?.[i]?.won)return;
  const field=pack.fields.find(f=>f.i===i);
  if(field)return {key,pack,book,x:anchor(map),name:field.object,field,mark:'sideOffer'};
 }
 function dialogue(pack,lines,ending=false){
  return {type:'dialogue',lines:lines.map((s,n)=>{
   const me=s.startsWith('@'),speaker=me?'모험가':pack.npc;
   return {speaker,npcId:me?'player':speaker,line:me?s.slice(1):s,roadSpeaker:!me,
    expression:ending&&!me&&n===lines.length-1?'happy':'neutral'};
  })};
 }
 const ok=result=>result==='complete'||result==='skip';
 function meet(pack,lines,ending){
  const side=p.x<clientX?-1:1,d=94-Math.abs(p.x-clientX),steps=[];
  if(d>2)steps.push({type:'walk',x:clientX+94*side,ms:Math.max(90,Math.round(d*1000/260))});
  steps.push({type:'face',dir:-side},dialogue(pack,lines,ending));
  return StoryEvents.play(steps);
 }
 async function town({key,pack,book},valid){
  if(!book){
   if(!ok(await meet(pack,pack.intro))||!valid())return;
   let pick=-1;
   const result=await StoryEvents.play([{type:'choice',title:pack.title,
    prompt:'사냥터 네 곳에서 부탁을 들어줄까요? 25레벨부터 마친 곳을 따로 보고할 수 있어요.',
    options:['도울게요','나중에 올게요'],select:n=>{pick=n},landscape:()=>LeafRoads.witnessArt(pack.npc)}]);
   if(result!=='complete'||pick!==0||!valid())return;
   const ledger={...journal().dispatch,[key]:{version:1,marks:{},paid:{}}};
   if(!LeafJobChapters.saveHandoff(journal(),'dispatch',ledger))return;
   hud();msg(pack.title+' · 네 곳 중 어디부터 가도 좋아요.');return;
  }
  const ready=pack.fields.filter(f=>pending(book,f));
  const next=pack.fields.find(f=>!book.paid[f.i]&&!ready.includes(f));
  if(!ready.length){
   msg(next?MAPS[Story.ids[key+'_'+next.i]].name+' · 오른쪽 입구 근처에서 '+next.object+' 조사':pack.title+' · 모두 마쳤어요.');return;
  }
  if(p.level<25){msg('마친 일은 기록해 뒀어요. 25레벨이 되면 '+pack.npc+'에게 보고하세요.');return}
  const lines=ready.flatMap(f=>f.done);
  if(!next)lines.push(...pack.ending);
  if(!ok(await meet(pack,lines,!next))||!valid())return;
  let xp=0,n=0;
  const receipt={...book,paid:{...book.paid}};
  if(p.level>=60)receipt.atCap={...book.atCap};
  for(const f of ready)if(pending(book,f)){
   receipt.paid[f.i]=amount(f);n++;
   if(p.level>=60)receipt.atCap[f.i]=true;else xp+=receipt.paid[f.i];
  }
  if(!n||!LeafJobChapters.saveHandoff(journal().dispatch,key,receipt,xp))return;
  hud();msg(pack.title+' · '+n+'건 보고'+(xp?'  +'+xp+' EXP':' 완료'));
 }
 async function visit({key,pack,book,field:f},valid){
  const mark=book.marks[f.i]??={version:1};
  const check=()=>valid()&&book.marks[f.i]===mark&&!book.paid[f.i];
  if(!mark.read){
   if(!ok(await StoryEvents.play([dialogue(pack,f.lead)]))||!check())return;
   mark.read=true;
  }
  const reward=(p.level<25?'25레벨이 되면 ':'')+pack.npc+'에게 돌아가 보고하세요. 다른 곳을 먼저 둘러봐도 좋아요.';
  const art={...LeafRoads.caseArt(true),scene:f.scene,area:MAPS[p.map].name+' · '+pack.title,reward};
  await LeafEpisodes.open(id(key,f),{episode:mark},check,null,art);
  if(!check())return;
  hud();msg(mark.won?reward:f.object+' · 이 자리에서 이어 할 수 있어요.');
 }
 async function play(site){
  const hero=p,slot=activeCharacterSlot,room=p.map,story=p.story,log=journal();
  const valid=()=>started&&p===hero&&p.story===story&&p.map===room&&activeCharacterSlot===slot&&p.hp>0&&
   !window.leafLoading&&journal()===log&&receipt(site.key)===site.book&&unlocked(site.key);
  busy=true;
  try{
   if(site.field)await visit(site,valid);
   else await town(site,valid);
  }finally{
   busy=false;
   if(site.field&&valid()&&typeof immune==='number')immune=Math.max(immune,1.8);
  }
 }
 function talk(){
  const site=spot();
  if(!site||Math.abs(p.y-GROUND)>=20||Math.abs(p.x-site.x)>(site.field?108:144))return false;
  if(busy||!started||Story.paused||menuOpen||window.leafLoading||p.hp<=0)return false;
  void play(site);return true;
 }
 function debugFields(key){
  return (packs.get(key)?.fields||[]).map(f=>({id:id(key,f),title:f.scene.title,level:24+f.i,i:f.i}));
 }
 return Object.freeze({register,invitation,log,spot,talk,client,debugFields});
})();
