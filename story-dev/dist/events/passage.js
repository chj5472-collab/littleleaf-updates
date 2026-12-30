'use strict';
// Cooperating with a witness on the outward road. Only the chapter's small
// receipt persists; attacks, actors, enemy references and timers never do.
window.LeafPassage=(()=>{
 const span=2400,grounds=[860,1410,1940];
 const roomNames=['물안개 징검돌','뒤집힌 골목','돌바람 고개','교대 훈련장','서리 온상','남겨진 검흔'];

 const colors=['#7ee8fb','#e5b8ff','#ffe496','#ffaf76','#c2f5cf','#dcadff'];
 const sounds=['paradeBell','inkSplash','crowWing','breakerClang','gardenBloom','linkBeamFade'];
 const actions=['물결이 닿기 전에 점프','먹물이 번질 자리에서 벗어나기','돌풍 너머로 뛰기','두 창 사이로 파고들기','서리가 맺힌 자리에서 비키기','지난 발자국에서 한 걸음 옆으로'];
 const cues=['린이 얕은 돌을 밝혔어요','피오가 먹물을 닦아 냈어요','렌이 바람막이를 펼쳤어요','에다가 빈틈을 짚어 줬어요','가람이 온상에 햇살을 들였어요','레온이 옛 검흔을 지웠어요'];
 const current=()=>MAPS[p.map],arc=()=>p.story?.journal?.finale,book=c=>arc()?.books?.[c];
 const source=()=>window.LeafPassageStory,row=c=>source()?.chapters?.[c];
 const datum=c=>LastLeaf.rows[c],key=c=>'passage_'+c,road=(c,i)=>'finale_'+c+'_'+i;
 const index=id=>Story.ids[id],byId=id=>MAPS[index(id)];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const at=(x,reach=110)=>Math.abs(p.x-x)<=reach&&Math.abs(p.y-GROUND)<=18;
 const ctrl=()=>Story.control?.('talk')||'SPACE';
 const noise=id=>{if(typeof leafSound!=='undefined')leafSound.play(id)};
 const ready=()=>started&&!!p.secondJob&&p.level>=30&&p.hp>0&&Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&
  !window.leafLoading&&!menuOpen&&!Story.paused&&!window.LeafFieldReaction?.active?.()&&
  !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit)&&!StoryEvents.active()&&
  !(typeof StoryDialogue!=='undefined'&&StoryDialogue.active?.());
 const still=()=>!(typeof action!=='undefined'&&action)&&Math.abs(p.vy||0)<.01&&Math.abs(p.y-GROUND)<1;
 const fresh=()=>({v:1,room:1,wave:0,seen:false,status:'new'});
 const good=a=>a?.v===1&&Number.isInteger(a.room)&&a.room>=1&&a.room<=3&&Number.isInteger(a.wave)&&a.wave>=0&&a.wave<=3&&
  typeof a.seen==='boolean'&&['new','open','done','skip'].includes(a.status)&&
  (a.wave===0||a.seen)&&(a.status!=='new'||a.room===1&&!a.seen)&&(a.status!=='done'||a.room===3&&a.wave===3);
 function receipt(c){
  const b=book(c),a=b?.passage;
  if(!row(c)||!p.secondJob||p.level<30||!b?.patrols||b.step!==2||b.boss||b.clues?.length!==0||
   arc().ended||arc().chapter!==c||!good(a)||!['new','open'].includes(a.status))return;
  return a;
 }
 // Old saves and skipped chapters can recover a missing keepsake after
 // the ending. This uses no main-quest state transition or combat reward.
 function eligible(c){
  return Number.isInteger(c)&&c>=0&&c<6&&!!row(c)&&arc()?.ended===true&&book(c)?.step===6&&!!byId(key(c));
 }
 function recovered(c){
  const a=book(c)?.passage;
  return eligible(c)&&good(a)&&a.returned===true&&(a.status==='open'||a.status==='done');
 }
 function recover(c){
  if(!ready()||!eligible(c)||current()?.finale?.stage!==0)return false;
  const b=book(c),a=b.passage;
  if(a!=null&&(!good(a)||a.status==='done'))return false;
  const next=good(a)?{...a}:{...fresh()};
  next.status='open';next.returned=true;b.passage=next;
  if(jump(key(c)))return true;
  if(a===undefined)delete b.passage;else b.passage=a;
  return false;
 }
 function scene(c,name){
  const page=book(c)?.passage;
  if(!row(c)||!byId(key(c))||name==='report'&&(!good(page)||page.status!=='done'))return;
  const owner=p,group=source();
  const steps=group.steps?.(c,name,owner)||[];
  const echo=group.echo?.(c,name,page?.teamwork);
  if(echo)steps.unshift({type:'dialogue',lines:LastLeaf.lines(echo)});
  if(name==='finish'&&page?.teamwork===7)steps.push({type:'dialogue',lines:LastLeaf.lines(notes[c])});
  return {steps,leave:()=>group.leave?.(c,name,owner)};
 }
 // Left, right and upper shelves share actual terrain textures. Every low
 // ledge fits a normal jump, and the high ones overlap at least 100 pixels.
 const plans=[
  [[-205,395],[-145,360],[-205,374],0],
  [[-143,350],[-212,445],[-134,340],1],
  [[-228,406],[-110,316],[-169,370],2],
  [[-208,384],[-196,336],[-228,410],1],
  [[-108,316],[-185,383],[-168,379],0],
  [[-200,388],[-217,445],[-175,361],2]
 ];
 function shelves(c,n,climbs){
  const offsets=plans[(c+n*2)%plans.length],start=n*span;
  const low=grounds.map((x,i)=>{
   const [dx,w]=offsets[i];
   return {x:start+x+dx,y:GROUND-104-(c+n+i)%4*3,w};
  });
  const a=low[offsets[3]],west=offsets[3]===2||offsets[3]===1&&(c+n)%2;
  const x=west?a.x-159:a.x+a.w-173;
  const high={x,w:332,y:a.y-105},side=west?low[0]:low[2];
  const link=(b,bottom,at,type)=>climbs.push({id:key(c)+'_'+n+'_'+type,type,x:at,top:b.y,bottom});
  link(side,GROUND,side.x+(west?62:side.w-62),'ladder');
  link(high,a.y,x+(west?224:103),'rope');
  return [...low,high];
 }
 function install(maps,ids,renderer,artFor){
  for(const r of LastLeaf.rows){
   const c=r.chapter,d=row(c),id=key(c);
   if(!d||ids[id]!=null||!Array.isArray(d.rooms)||d.rooms.length!==3)continue;
   const host=maps[ids[road(c,1)]],next=maps[ids[road(c,2)]],climbs=[];
   const m={storyId:id,name:d.title||roomNames[c],min:r.level,range:'Lv.'+r.level+' · 협력',width:3*span,skin:0,
    music:d.music||host.music,groundY:GROUND,npcs:[],platforms:[0,1,2].flatMap(n=>shelves(c,n,climbs)),traversal:{climbs,movers:[]},
    localLinks:[{x:150,to:host.storyId,dir:-1,arrival:host.width-310},{x:3*span-150,to:next.storyId,dir:1,arrival:310}],
    finale:{stage:6,chapter:c,passage:true,region:r.places[0],field:{...next.finale.field}}};
   const native=renderer(m);
   m.leafField={...native,images:()=>native.images().concat(
    [0,1,2].map(i=>artFor(3*c+i,'foe')),window.LeafGateCast?.image(r.speaker[0]),source()?.images?.(c)||[]).filter(Boolean)};
   ids[id]=maps.push(m)-1;
  }
 }
 let room;
 const active=r=>!!r&&r===room&&r.owner===p&&r.slot===activeCharacterSlot&&r.map===current()&&r.b===book(r.c)&&
  r.a===r.b?.passage&&r.arc===arc()&&(r.back?recovered(r.c):r.arc.chapter===r.c&&r.b.step===2&&!r.arc.ended)&&p.hp>0&&
  good(r.a)&&r.a.status!=='skip'&&r.a.room===r.n&&r.group===mobs;
 function checkpoint(){
  const failed=save()===false;
  if(active(room))room.saveFailed=failed;
  if(failed)msg('저장 공간을 확인해 주세요. 현재 방은 계속 진행할 수 있어요.');
  hud();
 }
 function jump(id,x,dir=1){
  const i=index(id);
  if(!MAPS[i])return false;
  loadMap(i,dir<0);
  if(p.map!==i)return false;
  if(x!=null)Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir});
  cam=cameraForPlayer();checkpoint();return true;
 }
 function moveIn(r){
  const {a,c}=r;
  r.n=a.room;r.left=(a.room-1)*span;
  r.phase=a.status==='done'?'done':!a.seen?'intro':a.wave===3?a.room===3?'finish':'clear':'next';
  if(restoring(r))r.phase='guide';
  r.air=false;r.echo=null;r.flight=null;r.targetX=r.left+1860;
  r.elapsed=0;r.chief=null;r.locked=false;r.last=null;r.message='';r.partner=r.left+432;
  r.pad=null;r.hold=0;r.surge=0;r.grace=0;r.shots=[];r.history=[];
  mobs.length=0;
  Object.assign(p,{x:r.left+310,y:GROUND,vx:0,vy:0,dir:1});
  if(typeof cam!=='undefined')cam=cameraForPlayer();
  if(typeof immune==='number')immune=Math.max(immune,1.2);
 }
 function enter(m){
  room=null;
  if(!m.finale?.passage)return false;
  const c=m.finale.chapter,b=book(c),s=arc(),a=b?.passage;
  const back=recovered(c);
  if(!back&&!receipt(c)&&!(good(a)&&a.status==='done'&&s?.chapter===c&&b.step===2&&!s.ended))return true;
  if(a.status==='new')a.status='open';
  room={owner:p,slot:activeCharacterSlot,map:m,c,b,a,back,arc:s,group:mobs};
  moveIn(room);
  return true;
 }
 function gateName(e){
  const f=current()?.finale;
  if(f?.stage===1&&e.dir===1&&receipt(f.chapter))return byId(key(f.chapter))?.name;
 }
 function safeTown(){
  const c=arc()?.chapter;
  return road(Number.isInteger(c)?clamp(c,0,5):0,0);
 }
 function portal(){
  const m=current(),f=m?.finale,c=f?.chapter;
  if(!f||!ready())return !!f?.passage;
  // Use exactly the bounds of Story.useLocalPortal, including fractional walk positions.
  if(f.stage===1&&receipt(c)&&Math.abs(p.x-(m.width-150))<140&&Math.abs(p.y-GROUND)<=20){
   jump(key(c));return true;
  }
  if(!f.passage)return false;
  // Always consume travel inside a passage. A generic local link must never
  // let a dash cross a sealed room or send a damaged save to another chapter.
  if(!active(room)){
   jump(safeTown(),520);return true;
  }
  if(room.back&&(at(150,139)||room.phase==='done'&&at(m.width-150,139))){jump(road(c,0),520);return true}
  if(at(150,139)){jump(road(c,1),byId(road(c,1)).width-310,-1);return true}
  if(room.phase==='done'&&at(m.width-150,139))jump(road(c,2),310);
  else if(at(room.left+span-145,139)&&room.phase==='battle')msg('금빛 표식이 있는 적부터 막아 주세요.');
  return true;
 }
 // The town shortcut uses conversation. Only point at a usable door.
 function passageExit(forward){
  const [left,right]=current().localLinks||[];
  if(!active(room))return {...left,x:150,dir:-1,to:safeTown()};
  const done=room.phase==='done';
  if(room.back)return {...(done?right:left),to:road(room.c,0)};
  if(!forward)return left;
  if(done)return right;
 }
 function nextGate(via){
  const f=current()?.finale;
  if(!f?.passage||!via)return;
  const exit=passageExit(via===byId(road(f.chapter,2))?.name);
  if(exit&&byId(exit.to)?.name===via)return exit;
 }
 function nextStop(target){
  const f=current()?.finale,c=f?.chapter;
  if(!f||current()===target)return;
  if(f.passage){
   const goal=target?.finale,d=goal?.host?byId(goal.host)?.finale:goal;
   if(!d)return;
   const exit=passageExit(d.chapter>c||d.chapter===c&&d.stage>=2);
   return exit&&byId(exit.to)?.name;
  }
  // A spring in a later town can put the traveler beyond the entrance.
  // The passage's stage (6) is not its position along the main road.
  if(f.stage>=2&&f.stage<=4&&target===byId(key(c))&&receipt(c))return byId(road(c,f.stage-1))?.name;
  if(f.stage===1&&receipt(c)&&(target===byId(key(c))||
   target?.finale?.chapter===c&&target.finale.stage>=2))return byId(key(c))?.name;
 }
 const canResume=c=>receipt(c)?.status==='open';
 function hint(c){
  const a=receipt(c);
  if(!a)return;
  return row(c).rooms[a.room-1];
 }
 function log(c){
  const a=receipt(c),m=byId(key(c));
  if(!a||!m)return;
  const n=a.room,b=datum(c),field=current(),inRoom=field===m&&active(room);
  const town=field===byId(road(c,0))&&a.status==='open',who=b.speaker[1];
  const what=town?who+'에게 이어가기 요청':!inRoom?m.name+' 진입':room.phase==='clear'?'오른쪽 다음 방으로':
   room.phase==='finish'?'지상으로 내려오기':fork(room)?'전투 또는 '+trails[c]:
   room.phase==='guide'?trails[c]+' · '+guideHint(room,guideSpot(room)):row(c).rooms[n-1];
  const txt=inRoom&&room.phase==='clear'?'이 방의 전투가 끝났어요. 지상으로 내려와 오른쪽 끝으로 걸어가세요.':
   inRoom&&room.phase==='finish'?'전투가 끝났어요. 지상에서 멈추면 이야기가 이어져요.':
   inRoom&&room.phase==='guide'?trails[c]+' · '+guideHint(room,guideSpot(room)):
   inRoom&&fork(room)?'금빛 표식의 적을 쓰러뜨리거나 지상의 ‘'+trails[c]+'’ 앞에서 '+ctrl()+' 키를 누르세요.':
   inRoom&&room.pad?.other&&!room.exposed?'두 빛자리 중 한 곳에 서면 8초 동안 피해가 42% 증가해요.':
   inRoom?'금빛 표식의 적을 저지하세요. 빛나는 발판은 동료의 도움을 받을 수 있는 곳이에요.':
   town?who+'에게 말하면 전투를 이어갈 수 있어요.':b.places[1]+' 오른쪽 포탈에서 '+who+' 만나기.';
  return {map:town?p.map:index(key(c)),region:town?field.name:m.name,survey:'',surveyTip:undefined,
   description:txt+'\n'+(inRoom?(fork(room)||room.phase==='guide'?'표식에서 떨어진 지상에서 ':'지상에서 ')+ctrl()+
    (room.phase==='guide'?' · 정비 / 전투 복귀':room.back?' · 거점 귀환':' · 거점 귀환 / 건너뛰기'):'마지막으로 통과한 곳까지 기록돼요.'),
   objectives:[{kind:'inspect',label:what,count:(n-1)*3+a.wave,total:9}]};
 }
 // Optional field route past the second formation. A save contains the
 // last completed landmark only. Space, jump and facing use normal bindings.
 const trails=['물꼬 돌리기','장부 복원','바퀴 고정','교대 훈련','온상 열기','검흔 지우기'];
 const notes=[
  '린 저기 보이세요? 물이 빠지니까 징검돌마다 발자국이 두 개씩 있어요.|나 돌아올 때도 그 돌로 건너자고요.',
  '피 옆 장을 들춰 봤더니 우리 둘 다 외상이 꽤 많던데?|나 그쪽은 한 번 더 덮어 주시면 안 될까요?',
  '렌 마지막 돌은 저도 못 봤어요. 바퀴 밑에 쏙 들어가더라고요.|나 렌 씨가 바람 막아 준 그 순간을 기다렸거든요.',
  '에 아까 내가 구령을 한 번 빼먹었다. 알고 있었니?|나 네. 옆에서 발소리가 멎는 게 들렸어요.',
  '가 유리에 자네 손바닥만큼 성에가 남아 있더군.|나 거긴 가람 씨 손자국이에요. 전 반대편을 잡았어요.',
  '레 네 뒤를 쫓던 발소리가 멎었구나.|나 네. 지금 들리는 건 옆에서 걷는 레온 발소리예요.'
 ];
 const fork=r=>r.phase==='battle'&&r.a.wave===1&&r.chief?.alive;
 const marker=r=>r.left+1060;
 function offer(r){
  const dx=marker(r)-p.x;
  const aim=Math.abs(dx)>82?(dx>0?'→ ':'← '):Math.abs(p.y-GROUND)>18?'↓ ':'';
  return '전투 또는 '+aim+'지상 '+trails[r.c]+' · '+ctrl();
 }
 const restoring=r=>{
  const u=r.a.guiding;
  return r.a.status==='open'&&r.a.wave===1&&u?.v===1&&u.c===r.c&&u.n===r.n&&
   Number.isInteger(u.i)&&u.i>=0&&u.i<r.n+1;
 };
 function guideSpot(r){
  const {n,c,left}=r,i=r.a.guiding.i,shelves=r.map.platforms,offset=(n-1)*4;
  // Index by progress, not x, so the third room can turn back once.
  const routes=[[[0,1],[0,1,2],[0,1,3,2]],[[1,0],[1,0,3],[1,0,2,3]]];
  const pos=routes[c===0?0:(c+n)%2][n-1][i];
  const upper=pos%2===0;
  const ledge=shelves[offset+(pos===0?1:2)];
  const x=upper?Math.round(ledge.x+ledge.w*.5):left+(pos===1?1136:1680);
  const dir=(n+i+(c===3?1:0))%2?1:-1;
  return {x,y:upper?ledge.y:GROUND,dir,i,total:n+1};
 }
 function guideHint(r,q){
  const arrow=Math.abs(p.x-q.x)>73?p.x<q.x?'→ ':'← ':'';
  const height=q.y===GROUND?'지상':'발판',face=q.dir===1?'오른쪽':'왼쪽';
  const task=[
   '점프해서 '+height+'의 물결 위에 착지',
   ['남빛','자주','금빛','초록'][q.i]+' 인장 찍기 · '+ctrl(),
   face+'을 보고 돌 던지기 · '+ctrl(),
   face+'을 보고 잠깐 멈추기',
   '햇살 속에서 걸쇠를 꾹 밟기',
   r.echo?'빛나는 발자국에서 멀어지기':'검흔을 밟고 옆으로 빠지기'
  ][r.c];
  return (r.echo?'':arrow+(r.c===0?'':height+' · '))+task;
 }
 function escort(r){
  for(const m of mobs){
   m.alive=false;m.paid=true;m.warn=null;
   if(typeof invalidateDruidLinkMonster==='function')invalidateDruidLinkMonster(m);
  }
  mobs.length=0;r.phase='guide';r.chief=null;r.pad=null;r.hold=0;r.surge=0;r.shots=[];
  r.air=false;r.echo=null;r.flight=null;r.history=[];r.targetX=r.left+1860;
  r.a.guiding={v:1,c:r.c,n:r.n,i:0};noise('skill');checkpoint();
 }
 function returnToFight(r){
  delete r.a.guiding;r.phase='next';r.grace=.45;r.hold=0;r.echo=null;r.flight=null;
  checkpoint();
 }
 function marked(r){
  const u=r.a.guiding;
  r.echo=null;r.hold=0;r.flight=null;noise(sounds[r.c]);
  if(++u.i===r.n+1){
   r.a.teamwork=(r.a.teamwork&7)|(1<<(r.n-1));r.a.wave=2;
   returnToFight(r);
  }else checkpoint();
 }
 const planted=q=>Math.abs(p.x-q.x)<=73&&Math.abs(p.y-q.y)<3&&Math.abs(p.vy||0)<1;
 function guideInput(r){
  const q=guideSpot(r);
  if(r.flight)return true;
  if(!planted(q))return false;
  if(r.c===1)marked(r);
  else if(r.c===2){
   if(p.dir!==q.dir)msg(guideHint(r,q));
   else{r.flight={...q,t:0};noise('skill')}
  }else msg(guideHint(r,q));
  return true;
 }
 function guidance(r,dt){
  const q=guideSpot(r),near=planted(q);
  if(r.flight){if((r.flight.t+=dt)>=.42)marked(r);return}
  if(r.c===0){
   if(p.y<q.y-9&&Math.abs(p.x-q.x)<168)r.air=true;
   if(near&&r.air){r.air=false;marked(r)}
   else if(!near&&Math.abs(p.vy||0)<1&&p.y>=q.y-1)r.air=false;
  }else if(r.c===3||r.c===4){
   const hold=near&&(r.c===4||p.dir===q.dir&&Math.abs(p.vx||0)<1);
   r.hold=hold?Math.min(1,r.hold+dt/(r.c===3 ? .36 : .74)):0;
   if(r.hold>=1)marked(r);
  }else if(r.c===5){
   if(!r.echo&&near){r.echo={x:p.x,y:p.y};noise('skill')}
   if(r.echo&&Math.abs(p.x-r.echo.x)>=104)marked(r);
  }
 }
 const finishing=a=>a?.status==='open'&&a.room===3&&a.wave===3;
 // Investigating from the far side must not silently invalidate the receipt.
 // Only a live, unclaimed passage participates. Older and finished saves
 // with existing clues continue through the usual investigation.
 function beforeClue(c,play){
  if(current()!==byId(road(c,2))||!receipt(c))return false;
  talk(play,true);
  return true;
 }
 function talk(play,fromClue=false){
  const f=current()?.finale,c=f?.chapter;
  if(!f||!ready())return false;
  const a=receipt(c),inRoom=f.passage;
  if(!inRoom&&!fromClue&&!(f.stage===0&&at(650,98)&&a?.status==='open'))return false;
  if(inRoom&&!active(room)){jump(safeTown(),520);return true}
  if(inRoom&&room.locked)return true;
  // A confirmed final takedown is irrevocable, including the interval
  // between the last hit and the player coming to rest for the closing scene.
  if(finishing(inRoom?room.a:a)){
   if(!inRoom)jump(key(c));
   else if(!still())msg('지상에 내려오면 이야기가 이어져요.');
   return true;
  }
  if(inRoom&&room.phase==='guide'&&guideInput(room))return true;
  if(inRoom&&room.phase==='next'&&room.a.wave===1&&Math.abs(p.x-marker(room))<=82){
   msg('잠시 후 '+trails[c]+' 선택 · '+ctrl());return true;
  }
  if(inRoom&&fork(room)&&Math.abs(p.x-marker(room))<=82){
   if(still())escort(room);else msg('두 발을 땅에 디디고 다시 시도하세요.');
   return true;
  }
  if(!still()){msg('바닥에 서서 동작이 끝나면 다시 말을 걸어 주세요.');return true}
  if(inRoom&&room.back){
   if(room.phase!=='guide'){jump(road(c,0),520);return true}
   const r=room;
   let choice;
   void play([{type:'choice',title:row(c).title,image:'assets/story/finale/horizon-'+c+'.webp',
    prompt:(r.saveFailed?'저장 실패 · 저장 공간을 확인하세요. ':'')+'동료와 계속하려면 창을 닫으세요.',
    options:['거점에서 정비하기','전투로 돌아가기'],select:i=>{choice=i}}],()=>{
    if(active(r)&&r.phase==='guide'){
     if(choice===0)jump(road(c,0),520);
     else if(choice===1)returnToFight(r);
    }
   });
   return true;
  }
  if(inRoom&&room.phase==='done'){jump(road(c,2),310);return true}
  if(!a)return false;
  let decision;
  const before=room;
  const step={type:'choice',title:row(c).title,image:'assets/story/finale/horizon-'+c+'.webp',
   prompt:inRoom?'건너뛴 던전은 엔딩 후 다시 열려요. 계속 싸우려면 창을 닫으세요.':'멈춰 둔 곳부터 이어 갈까요? 건너뛰면 엔딩 후에 다시 열려요.',
   options:[inRoom?'거점에서 정비하기':a.room+'번째 방으로 돌아가기','협력 던전 건너뛰기'],select:i=>{decision=i}};
  if(fromClue){
   step.prompt='조사에 앞서 동료와 함께 갈까요? 건너뛴 던전은 엔딩 후 다시 열려요.';
   step.options[0]=a.status==='new'?'함께 출발하기':a.room+'번째 방부터 이어 가기';
  }
  const guiding=inRoom&&before.phase==='guide';
  if(guiding){
   step.prompt='건너뛰면 엔딩 후에 다시 열려요. 동료와 계속하려면 창을 닫으세요.';
   step.options.splice(1,0,'전투로 돌아가기');
  }
  if(inRoom&&before.saveFailed)step.prompt='저장 실패 · 저장 공간을 확인하세요. '+step.prompt;
  void play([step],()=>{
   if(a!==receipt(c)||finishing(a)||inRoom&&!active(before)||p.hp<=0)return;
   if(fromClue&&typeof immune==='number')immune=Math.max(immune,1.2);
   if(decision===0){
    if(inRoom)jump(road(c,0),520);else jump(key(c));
   }else if(decision===1&&guiding&&before.phase==='guide'){
    returnToFight(before);
   }else if(decision===(guiding?2:1)){
    a.status='skip';
    if(fromClue){msg('협력 던전을 건너뛰었어요. 표식을 한 번 더 살펴보세요.');return}
    if(!jump(road(c,2),310))a.status='open';
   }
  });
  return true;
 }
 // Each room faces three formations. Only the marked foe binds the path.
 // Auxiliary enemies are real targeting candidates but retreat with the seal.
 const formation=[
  [0,1,1,0,2,1,2,0,1], [3,4,3,4,5,3,3,5,4], [6,7,6,8,7,8,6,7,8],
  [9,9,10,11,10,9,10,11,11], [12,13,12,14,12,13,14,12,13], [15,16,15,17,15,16,17,16,15]
 ];
 const motifs=['rush','guard','ambush','ink','fly','light','archer','guard','fly','close','rush','archer','ambush','light','guard','close','ink','fly'];
 // Keep the real damage pipeline. There is no minimum level check, skill
 // assignment, per-hit limit, special finishing input or timed invulnerability.
 function enemy(r,foe,x,y,main,k){
  const level=datum(r.c).level,l=level-30;
  const strength=(390+l*25+l*l*.95)*(2.3+.22*r.c);
  const coef=main?[4.1,5.7,7.1,4.5,6.2,8.3,5.9,7.4,15.6][r.index]:.91+.24*(k%2);
  const hp=Math.round(strength*coef);
  const name=r.index===8&&main?row(r.c).enemy:datum(r.c).monsters[foe-3*r.c];
  return {...spawn(x,y),level,hp,maxHP:hp,name,home:x,base:y,x,y,foe,role:motifs[foe],elite:main,finale:true,
   passage:true,chief:main,monsterId:key(r.c)+'_'+r.index+'_'+k,alive:true,paid:false,xp:0,cd:main?2:3+k,cycle:0,
   facing:-1,touch:Math.round((main?16:11)+l*(main?.96:.69))};
 }
 function signal(r,text,secs=2.4){
  r.message=text;r.until=r.elapsed+secs;
 }
 function beginFight(r){
  const {a,c,n}=r,i=a.wave,x=r.left+grounds[i],shelf=r.map.platforms[(n-1)*4+i];
  r.tip=skillTip();r.index=(n-1)*3+i;r.phase='battle';r.shots=[];r.history=[];r.pad=null;
  r.last=null;r.stamp=0;r.surge=0;r.guardFacing=0;r.hold=0;r.exposed=false;
  const elevated=(r.index+c)%4===1&&r.index!==8;
  const form=formation[c][r.index],main=enemy(r,form,x,elevated?shelf.y:GROUND,true,0);
  r.chief=main;r.anchor=x;r.grace=0;
  const high=n>=2&&(i+c)%2===1;
  const lane=(n+i+c)%3;
  const flank=lane===2?1:-1;
  const support=c===4&&form!==13?13:c*3+(form+1)%3;
  mobs.length=0;mobs.push(main);
  mobs.push(enemy(r,support,x+flank*139,GROUND,false,1));
  if(n!==1||i!==0){
   const sx=clamp(x-flank*128,shelf.x+48,shelf.x+shelf.w-48);
   mobs.push(enemy(r,c*3+(form+2)%3,high&&!elevated?sx:x-flank*135,high&&!elevated?shelf.y:GROUND,false,2));
  }
  // Occupying the lit footing is an advantage, never a prerequisite.
  // The lane captain is explicitly assigned to either the ground or a real shelf.
  const left=clamp(x-116,shelf.x+66,shelf.x+shelf.w-66);
  r.pad={x:elevated?x-100:left,y:elevated?GROUND:shelf.y};
  // The solved route opens the same one-shot support on both levels.
  const mask=a.teamwork;
  if(i===2&&Number.isInteger(mask)&&mask>=1&&mask<=7&&(mask&(1<<(n-1)))){
   r.pad.other=elevated?{x:clamp(x-100,shelf.x+66,shelf.x+shelf.w-66),y:shelf.y}:{x:x-210,y:GROUND};
  }
  r.targetX=x-430;
  signal(r,fork(r)?offer(r):elevated?'금빛 표식이 있는 위층으로':'금빛 표식의 적을 먼저 노리세요',2.2);
 }
 function absorb(m,amount){
  const r=room;if(!active(r)||r.phase!=='battle'||!r.group.includes(m)||!m.alive)return amount;
  // The player can earn the opening by taking high ground or by using
  // a suitable angle of attack. Distance builds, summons and melee all work.
  const bonus=r.surge>0?1.42:1;
  const face=m.warn?.dir||(r.surge>0&&r.guardFacing);
  if(m.chief&&r.c===3&&face&&Math.sign(p.x-m.x)===-face)return amount*1.35*bonus;
  return amount*bonus;
 }
 function killed(m){
  const r=room;
  if(!active(r)||r.phase!=='battle'||!m.passage||m.alive||m.paid||!mobs.includes(m))return;
  m.paid=true;m.death=.87;m.t=Infinity;m.warn=null;
  if(m!==r.chief)return;
  for(const f of mobs)if(f.alive){
   f.alive=false;f.death=.52;f.t=Infinity;f.paid=true;f.warn=null;
   if(typeof invalidateDruidLinkMonster==='function')invalidateDruidLinkMonster(f);
  }
  r.pad=null;r.surge=0;r.last=null;r.a.wave++;
  r.phase=r.a.wave<3?'next':r.n<3?'clear':'finish';
  r.grace=.86;r.chief=null;
  signal(r,r.phase==='clear'?'다음 방으로 가는 길이 열렸어요':r.phase==='next'?'앞길이 열렸어요':'함께 걸어온 길을 돌아보세요');
  // No patrol points, farming rolls, mastery kills, quest XP or codex entries.
  checkpoint();
 }
 function markZone(x,y,rise,half){
  return {x:Math.round(x),y:Math.round(y),h:rise,r:half};
 }
 function traceAt(r,age){
  const point=r.history.find(q=>q.at>=r.elapsed-age)||r.history[0];
  return point||{x:p.x,y:p.y};
 }
 function warn(r,m){
  const turn=m.cycle++,i=r.a.wave,n=r.n,c=r.c,dir=p.x<m.x?-1:1;
  const x=m.x,y=m.base,foot=GROUND;
  const z=markZone;
  const on=p.y<foot-58?r.map.platforms.find(b=>b.x-14<=p.x&&b.x+b.w+14>=p.x&&Math.abs(p.y-b.y)<45)?.y||foot:foot;
  const point=traceAt(r,.85),late=traceAt(r,1.65);
  const ranges=[],boost=n===3&&i===2;
  const size=boost?1.16:1;
  if(!m.chief){
   ranges.push(z(x+dir*70,y,51,72));
  }else if(c===0){
   // Narrow ripples are jumpable, and a high rock is always dry.
   const start=x+(turn%2?0:dir*119);
   ranges.push(z(start,y,32,Math.round((227+21*n)*size)));
   if(boost&&turn%2)ranges.push(z(x+dir*440,y,32,91));
  }else if(c===1){
   // A second, older imprint only matters if the player stood elsewhere.
   ranges.push(z(p.x,on,75,78+n*7));
   if((n>1||i===2)&&Math.abs(p.x-point.x)>121)ranges.push(z(point.x,foot,68,81));
   if(boost)ranges.push(z(x-dir*147,y,68,70));
  }else if(c===2){
   // A visibly aimed dive lands on its original ledge, not on a
   // later location of the hero. Ground combatants can hit the landing.
   const stop=clamp(p.x,r.anchor-234,r.anchor+234);
   ranges.push(z((x+stop)/2,y,46,Math.round(Math.abs(x-stop)/2+68)));
   if(n===3&&turn%2)ranges.push(z(x-228*dir,y,44,66));
  }else if(c===3){
   const step=turn%2===0;
   if(step){
    ranges.push(z(x-205,y,66,117),z(x+205,y,66,117));
   }else{
    ranges.push(z(x+dir*166,y,71,162));
    if(boost)ranges.push(z(x-dir*245,y,71,65));
   }
  }else if(c===4){
   ranges.push(z(p.x,on,85,95));
   if(n>1)ranges.push(z(x+dir*275,y,82,65));
   if(boost)ranges.push(z(x-dir*236,y,82,75));
  }else{
   // Follow real footsteps once; do not replay any class's casts,
   // summons or movement locks on a phantom copy of the player.
   const points=n===1?[point]:n===2?[late,point]:[late,point,{x:p.x,y:p.y}];
   for(const a of points)if(!ranges.some(v=>Math.abs(v.x-a.x)<55))
    ranges.push(z(a.x,Math.abs(a.y-y)<72?y:a.y,64,72));
  }
  const delay=m.chief?(n===1?1.9:n===2?1.72:1.56):1.2;
  m.facing=m.strikeFacing=dir;
  m.warn={delay,t:delay,zones:ranges,origin:x,dir,step:turn,
   stop:m.chief&&c===2?clamp(p.x,r.anchor-234,r.anchor+234):undefined};
 }
 function strike(m,dt){
  const r=room;
  if(!active(r)||r.phase!=='battle'||!m.alive||!mobs.includes(m)||m.paid||!ready())return false;
  if(m.stun>0){m.warn=null;return false}
  if(!m.warn){
   m.cd=Math.max(0,m.cd-dt);
   if(m.cd>0||Math.abs(p.x-m.x)>(m.chief?514:182)||!m.chief&&Math.abs(p.y-m.y)>85)return false;
   warn(r,m);return false;
  }
  const w=m.warn;
  if((w.t-=dt)>0)return false;
  m.warn=null;m.cd=m.chief?(r.n===3?2.45:3.1):5.3;m.strikeEnd=time+.41;
  if(w.stop!=null){
   const block=m.base===GROUND?null:r.map.platforms.find(v=>v.y===m.base&&v.x<=m.home&&v.x+v.w>=m.home);
   m.x=block?clamp(w.stop,block.x+22,block.x+block.w-22):w.stop;
  }
  if(r.c===4&&m.chief&&r.surge<=0&&w.step<2&&m.hp<m.maxHP*.94){
   const helper=mobs.find(f=>f.alive&&f!==m&&f.foe===13);
   if(helper){
    m.hp=Math.min(m.maxHP,m.hp+Math.round(.035*m.maxHP));m.mend=time+1.15;
    signal(r,'별빛방울이 뿌리를 회복시켜요',1.6);
   }
  }
  r.shots.push({zones:w.zones,until:r.elapsed+.34,dir:w.dir,main:m.chief});
  if(m.chief)noise(sounds[r.c]);
  // Match the red floor strip in both axes. Native incomingDamage,
  // immunity, potions, armor, reactions and spring revival stay in charge.
  return immune<=0&&w.zones.some(v=>Math.abs(p.x-v.x)<=v.r&&p.y<=v.y&&p.y>v.y-v.h);
 }
 function ally(r,dt){
  const pad=r.pad;if(!pad)return;
  if(r.surge>0)r.surge=Math.max(0,r.surge-dt);
  if(r.surge>0||r.exposed)return;
  const on=q=>Math.abs(p.x-q.x)<66&&Math.abs(p.y-q.y)<13;
  const found=on(pad)||(pad.other&&on(pad.other));
  r.hold=found?r.hold+dt:0;
  if(r.hold<.14)return;
  r.exposed=true;r.surge=8;
  if(r.c===3)r.guardFacing=r.chief.warn?.dir||Math.sign(p.x-r.chief.x)||r.chief.facing;
  // Different partners open different windows, but none deals damage,
  // decides who to attack, replaces a skill, or changes a player's keys.
  for(const f of mobs){
   if(f.alive&&f.warn)f.warn=null;
   if(!f.alive)continue;
   f.cd=Math.max(f.cd,[4,3,4.5,3,3.5,4][r.c]);
  }
  const m=r.chief;
  if(r.c===0)m.cd+=1.2;
  if(r.c===1)r.shots=[];
  if(r.c===2)m.home=clamp(m.x,r.anchor-165,r.anchor+165);
  if(r.c===3)m.facing=r.guardFacing;
  if(r.c===4)m.mend=0;
  if(r.c===5)r.history=[];
  signal(r,cues[r.c],2.45);noise('skill');
 }
 function cinematic(r,play,name){
  if(r.locked||!active(r)||!still())return;
  const shot=scene(r.c,name);
  if(r.back&&shot&&name==='room1'){
   const intro=scene(r.c,'brief');
   if(intro)shot.steps=[...intro.steps,...shot.steps];
  }
  const commit=()=>{
   if(!active(r)||!ready())return;
   if(name==='finish'){
    r.a.status='done';r.phase='done';noise('questDone');
   }else{
    r.a.seen=true;r.phase='next';
   }
   checkpoint();
  };
  if(!shot?.steps.length){shot?.leave();commit();return}
  r.locked=true;
  void play(shot.steps,commit).finally(()=>{shot.leave();r.locked=false});
 }
 function tick(dt,play){
  const r=room;if(!active(r)||!ready()||r.locked||!Number.isFinite(dt)||dt<=0)return;
  r.elapsed+=dt;r.grace=Math.max(0,r.grace-dt);
  if(r.shots.length)r.shots=r.shots.filter(v=>v.until>r.elapsed);
  if(r.phase==='intro'){
   cinematic(r,play,'room'+r.n);return;
  }
  if(r.phase==='done')return;
  if(r.phase!=='clear'&&r.phase!=='finish'&&p.x>r.left+span-138){
   p.x=r.left+span-138;p.vx=Math.min(0,p.vx||0);
  }
  if(r.phase==='finish'){
   if(r.grace<=0)cinematic(r,play,'finish');
   return;
  }
  if(r.phase==='clear'){
   if(p.x>=r.left+span-128&&still()){
    r.a.room++;r.a.wave=0;r.a.seen=false;
    moveIn(r);checkpoint();
   }
   return;
  }
  if(r.phase==='next'){
   if(r.grace<=0)beginFight(r);
   return;
  }
  if(r.phase==='guide'){
   follow(r,dt);guidance(r,dt);return;
  }
  if(r.phase!=='battle')return;
  r.history.push({x:p.x,y:p.y,at:r.elapsed});
  while(r.history.length>2&&r.history[1].at<r.elapsed-1.85)r.history.shift();
  follow(r,dt);ally(r,dt);
 }
 function follow(r,dt){
  // Walk behind, never join combat or block navigation. Animation uses
  // cumulative distance, including pauses between encounters.
  const to=Math.min(r.targetX,Math.max(r.left+432,p.x-178));
  const dx=clamp(to-r.partner,-dt*199,dt*199);
  r.partner+=dx;r.stride=(r.stride||0)+Math.abs(dx);r.walk=dx;
 }
 // One suggestion for the player's *actual* loadout. The encounter does not
 // grant a missing skill, assign a key or require the suggested technique.
 const tactics={
  darkKnight:['crossfire','나란히 선 적을 꿰뚫어요'],
  bladeDancer:['bladeFlurry','표식 앞에 붙어서 베어요'],
  paladin:['holySword','정면의 적에게 세 번 적중'],
  elementalMaster:['elementBurst','원소가 묻은 적 앞에서 폭발'],
  druid:['druidLinkBeam','한 줄로 선 두 적을 이어요'],
  scholar:['constellation','꾹 눌러 적을 여럿 이어요'],
  yokai:['foxGather','소환수를 표식 앞으로 모아요'],
  shadowArcher:['abyssPiercer','앞줄 너머까지 관통해요'],
  heavyArcher:['fiveVolley','지상에 활을 고정하면 더 강해요'],
  mechanic:['laserArm','평지에서 전열을 따라 쏘세요'],
  qigong:['qiWave','지상에서 세 적을 한 줄로'],
  wildcard:['cardSnap','기본 공격으로 카드부터 심어요'],
  breaker:['deadBolt','붙어서 직격과 폭발을 함께']
 };
 function skillTip(){
  if(typeof advancementSkills!=='function'||typeof bindings==='undefined'||typeof keyboardControl!=='function'||
   typeof controlOnKey!=='function'||typeof keyName!=='function'||typeof JOB_SKILLS==='undefined')return '';
  const learned=advancementSkills();
  const ready=id=>p.jobSkills?.[id]>0&&learned.includes(id)&&Object.values(bindings).some(k=>k&&controlOnKey(k)===keyboardControl(id));
  const [id,tip]=p.secondJob==='shadowArcher'&&!ready('abyssPiercer')?
   ['shadowEnchant','그림자 화살을 켠 뒤 기본 공격을 해요']:tactics[p.secondJob]||[];
  if(!id||p.jobSkills?.[id]<=0||!p.jobSkills?.[id]||!learned.includes(id)||JOB_SKILLS[id]?.type!=='active')return '';
  const a=keyboardControl(id),key=a&&Object.values(bindings).find(k=>k&&controlOnKey(k)===a);
  return key?keyName(key)+' · '+tip:'';
 }
 const dark='#13182d',gold='#ffde8c',white='#fff8dd',sea='#8df4df';
 function block(g,x,y,w,h,color){
  g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 }
 function label(g,str,x,y,size,color,width){
  g.font='bold '+size+'px "Malgun Gothic","Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=color;g.fillText(str,x,y,width);
 }
 function jewel(g,x,y,d,shade){
  for(let i=-4;i<=4;i++){
   const n=4-Math.abs(i);
   block(g,x-d*n,y+d*i,d*(2*n+1),d,dark);
   if(n)block(g,x-d*(n-1),y+d*i,d*(2*n-1),d,i<0?white:shade);
   if(n>1)block(g,x-d*(n-2),y+d*i,d*(2*n-3),d,i<0?shade:'#814e46');
  }
 }
 function trailArt(g,r,t){
  const active=r.phase==='guide',q=active?guideSpot(r):{x:marker(r),y:GROUND};
  const {x,y}=q,c=r.c,s=colors[c],h=Math.round(Math.sin(4*t)*3);
  if(!active){
   // Keep the prompt at eye level outside the enemy health bars.
   const near=at(x,82),w=near?194:102;
   block(g,x-48,y-5,96,5,dark);block(g,x-45,y-4,90,3,s);
   window.LeafPassageProps?.draw(g,c,x,y-38+h,62,t);
   jewel(g,x,y-85+h,2,s);
   block(g,x-w/2,y-131,w,25,dark);
   label(g,near?ctrl()+' · '+trails[c]:trails[c],x,y-118,14,near?white:s,w-9);
   return;
  }
  const color=c===1?['#82caff','#ff99f2','#ffdf80','#92ffc6'][q.i]:s;
  const filled=planted(q),dx=q.dir;
  for(const side of [-1,1]){
   block(g,x+side*71-5,y-9,10,10,dark);block(g,x+side*71-3,y-7,6,6,white);
   jewel(g,x+side*70,y-24+h,2,color);
  }
  block(g,x-67,y-5,134,6,dark);block(g,x-66,y-4,132,3,color);
  if(c===0){
   for(let k=-60;k<60;k+=5){
    const wave=Math.round(Math.cos(k/12+t*5)*4);
    block(g,x+k,y-15+wave,5,8,'#3681a6');block(g,x+k,y-16+wave,5,3,s);
   }
  }else if(c===1){
   for(let j=0;j<q.i+1;j++)jewel(g,x-10*q.i+j*20,y-25+h,2,color);
  }else if(c===2||c===3){
   for(let k=-4;k<=4;k++){
    const d=dx*(12-3*Math.abs(k));
    block(g,x+dx*102+d,y-46+k*3,6,3,color);
   }
   if(c===2){
    const a=r.flight?r.flight.t/.42:0;
    jewel(g,x+dx*(40+122*a),y-39-Math.round(60*Math.sin(a*Math.PI)),2,white);
    block(g,x+dx*162-16,y-22,32,14,dark);block(g,x+dx*162-12,y-21,24,5,s);
   }
  }else if(c===4){
   for(let j=0;j<7;j++){
    const top=(t*65+j*29)%124;
    block(g,x-51+j*17,y-135+top,3,9,white);
   }
  }else if(r.echo){
   for(const k of [-1,1]){
    block(g,r.echo.x+8*k-5,y-23+5*k,10,11,s);
    block(g,r.echo.x+8*k-4,y-10+5*k,8,5,white);
   }
  }
  if(!filled&&!r.echo)window.LeafPassageProps?.draw(g,c,x,y-62+h,58,t);
  if(r.hold>0){
   block(g,x-44,y-128,88,9,dark);block(g,x-42,y-126,Math.floor(84*r.hold),5,color);
  }
 }
 function heading(g,r){
  const c=r.c,m=r.chief,warn=m?.warn,dir=m&&Math.abs(m.x-p.x)>169?(m.x>p.x?'→ ':'← '):'';
  let a=row(c).rooms[r.n-1],b=ctrl()+' · 거점 귀환 또는 건너뛰기',hue=colors[c];
  if(r.back)b=ctrl()+' · 거점으로 귀환';
  const goGround=!still()?'지상에 내려와 동작을 마치세요':'오른쪽으로 이동하세요';
  if(r.phase==='battle'){
   a=dir+(m.base<p.y-65?'↑ ':m.base>p.y+65?'↓ ':'')+m.name+'  '+Math.max(1,Math.ceil(100*m.hp/m.maxHP))+'%';
   if(warn){
    b=m.chief&&c===3&&warn.step%2?'창이 뻗는 쪽을 피하세요':actions[c];hue='#ffad86';
   }else if(fork(r))b=offer(r);
   else if(r.pad?.other&&!r.exposed)b='두 빛자리 중 한 곳에 서면 피해 +42%';
   else if(r.until>r.elapsed)b=r.message;
   else if(r.surge>0)b='동료와 협력 · 피해 +42%  '+Math.ceil(r.surge)+'초';
   else if(!r.exposed&&r.elapsed%12<5)b='빛나는 발판에서 동료의 도움 받기';
   else if(r.tip&&r.elapsed%12<9)b=r.tip;
  }else if(r.phase==='guide'){
   const q=guideSpot(r);
   a=trails[c]+'  '+(q.i+1)+' / '+q.total;
   b=r.flight?'바퀴 밑으로 돌을 굴려요':guideHint(r,q);
  }else if(r.phase==='next'&&r.a.wave===1)b='다음 무리 · 전투 또는 '+trails[c];
  else if(r.phase==='clear')b=goGround;
  else if(r.phase==='finish'||r.phase==='intro')b=still()?'잠시 후 이야기가 이어져요':goGround;
  else if(r.phase==='done')b=ctrl()+(r.back?' · 거점 귀환  |  업적에서 다시 보기':' · '+datum(c).places[2]+'으로 이동');
  const w=Math.min(420,Math.max(290,W-614)),x=Math.round((W-w)/2),y=window.LeafQuestOverlap?.passageY??82;
  block(g,x-2,y+3,w+4,53,dark);block(g,x+2,y-1,w-4,61,dark);
  block(g,x,y+3,w,52,hue);block(g,x+3,y+1,w-6,56,hue);
  block(g,x+2,y+5,w-4,48,'#182535');block(g,x+5,y+3,w-10,52,'#182535');
  label(g,r.n+'실 · '+a,W/2,y+17,16,gold,w-22);
  label(g,b,W/2,y+39,15,hue,w-24);
  const ratio=r.phase==='guide'?r.a.guiding.i/(r.n+1):warn?1-warn.t/warn.delay:m?.alive?m.hp/m.maxHP:1;
  block(g,x+6,y+54,(w-12)*clamp(ratio,0,1),3,hue);
 }
 function danger(g,v,t,wind,facing,after,small){
  const {x,y,r,h}=v,l=x-r,w=r*2;
  if(l>StoryCamera.left()+W||x+r<StoryCamera.left())return;
  const ink=after?'#ffdf94':'#ff884a',hot=after?'#fff6c4':'#ffcf7a';
  block(g,l,y-h,w,h,after?'#ed4a284a':'#95182b6b');
  block(g,l,y-8,w,7,'#5e1528');block(g,l,y-6,w,4,'#d74334');
  block(g,x-r*t,y-6,2*r*t,4,hot);
  for(const a of [-1,1]){
   const b=x+a*(r-2);
   block(g,b,y-h,3,h,ink);block(g,b-(a===1?11:0),y-h,14,3,hot);
  }
  if(small)return;
  const n=Math.max(1,Math.floor(w/56));
  for(let i=0;i<n;i++){
   const u=l+w*(i+.5)/n,b=y-16;
   if(after){
    const k=12+Math.round((Math.sin(u)+1)*h*.34);
    for(let j=-1;j<=1;j++)block(g,u+j*7-2,b-k/(1+Math.abs(j)),5,k/(1+Math.abs(j)),j?ink:hot);
   }else if(wind){
    for(let j=-2;j<=2;j++)block(g,u-4*Math.abs(j)*facing,b-9+j*4,5,4,hot);
   }else for(let j=-2;j<=2;j++)block(g,u+4*j,b-Math.abs(j)*3,5,4,hot);
  }
 }
 function warning(g,r){
  for(const m of mobs)if(m.warn&&m.alive){
   const w=m.warn,progress=clamp(1-w.t/w.delay,0,1);
   for(const z of w.zones)danger(g,z,progress,r.c===2||r.c===3&&w.step%2,w.dir,false,!m.chief);
  }
  for(const blast of r.shots)for(const z of blast.zones)danger(g,z,1,false,blast.dir,true,!blast.main);
 }
 function footing(g,r,t){
  const pad=r.pad;if(!pad||r.exposed)return;
  drawPad(g,pad,t,colors[r.c]);
  if(pad.other)drawPad(g,pad.other,t,colors[r.c]);
 }
 function drawPad(g,pad,t,color){
  const {x,y}=pad;
  block(g,x-61,y-6,122,9,dark);block(g,x-59,y-5,118,4,color);
  for(let s=-1;s<=1;s+=2){
   block(g,x+58*s-2,y-16,4,16,gold);
   for(let j=0;j<3;j++)block(g,x+(48-j*12)*s,y-14-(Math.floor(t*22+j*11)%30),3,4,color);
  }
  jewel(g,x,y-27+Math.sin(t*3)*4,2,color);
 }
 function barrier(g,x,t,open,color){
  if(x<StoryCamera.left()-70||x>StoryCamera.left()+W+70)return;
  for(const side of [-1,1]){
   const u=x+side*35;
   block(g,u-8,GROUND-38,16,38,dark);block(g,u-5,GROUND-37,10,32,'#997344');block(g,u-3,GROUND-36,4,34,'#f2c975');
   jewel(g,u,GROUND-46,2,open?sea:gold);
  }
  if(open){
   for(let i=-4;i<=4;i++)block(g,x+10-4*Math.abs(i)+Math.sin(t*4)*4,GROUND-90+i*4,8,5,sea);
   return;
  }
  for(let y=0;y<196;y+=7){
   const dx=9+Math.sin(t*2.7+y*.065)*8;
   block(g,x-dx,GROUND-y,3,6,color);block(g,x+dx,GROUND-y,3,6,color);
  }
  jewel(g,x,GROUND-109,4,gold);
 }
 function draw(g,t){
  const r=room;
  if(!active(r)){
   if(typeof drawTravelPortal==='function')drawTravelPortal(160,'거점으로 돌아가기','이동',125);
   return;
  }
  const {c,n,left}=r,[id,who]=datum(c).speaker,phase=r.phase==='done'?'finish':r.phase==='next'?'battle':r.phase;
  g.save();g.imageSmoothingEnabled=false;
  if(source()?.draw){
   g.save();source().draw(g,{c,room:n,x:left,y:GROUND,w:span,partnerX:r.partner,time:t,phase});g.restore();
  }
  if(typeof drawTravelPortal==='function'){
   if(p.x<W+320)drawTravelPortal(150,datum(c).places[r.back?0:1],'이동',120);
   if(r.phase==='done')drawTravelPortal(3*span-150,datum(c).places[r.back?0:2],'이동',135);
  }
  if(r.phase!=='done')barrier(g,left+span-83,t,r.phase==='clear',colors[c]);
  if(r.partner>StoryCamera.left()-160&&r.partner<StoryCamera.left()+W+160){
   const dir=p.x<r.partner?-1:1;
   if(id==='leon'){if(typeof StoryActors!=='undefined')StoryActors.sprite('레온',r.partner,dir)}
   else window.LeafGateCast?.draw(g,id,r.partner,GROUND,t,dir,Math.abs(r.walk)>.01&&['battle','guide'].includes(r.phase)?'walk':'idle',r.stride);
   if(typeof Story.npcName==='function')Story.npcName(g,who,r.partner,GROUND-148);
  }
  if(fork(r)||r.phase==='guide')trailArt(g,r,t);
  if(r.phase==='battle'&&r.chief?.alive){
   warning(g,r);footing(g,r,t);
   jewel(g,r.chief.x,r.chief.y-191+Math.round(Math.sin(t*4)*3),2,gold);
  }
  g.restore();
  if(!r.locked&&!StoryEvents.active()){
   g.save();g.translate(StoryCamera.left(),-(window.LeafQuestOverlap?.passageViewY||0));heading(g,r);g.restore();
  }
 }
 // Report only painted shapes. The overlay uses world coordinates and never
 // owns a reference to mobs, a saved room, or the player's slot layout.
 function combatCues(emit){
  const r=room;
  if(!active(r)||r.locked)return;
  if(r.phase==='guide'){
   const q=guideSpot(r);
   emit(q.x,q.y,78,131);
   if(r.c===2||r.c===3)emit(q.x+q.dir*(r.c===2?128:94),q.y,53,70);
   return;
  }
  if(r.phase!=='battle'||!r.chief?.alive)return;
  for(const m of mobs)if(m.alive&&m.warn)
   for(const z of m.warn.zones)emit(z.x,z.y,z.r,Math.min(60,z.h));
  for(const shot of r.shots)for(const z of shot.zones)emit(z.x,z.y,z.r,Math.min(60,z.h));
  if(fork(r))emit(marker(r),GROUND,at(marker(r),82)?97:54,132);
  if(r.pad&&!r.exposed){
   emit(r.pad.x,r.pad.y,62,46);
   if(r.pad.other)emit(r.pad.other.x,r.pad.other.y,62,46);
  }
  for(const m of mobs)if(m.alive&&m.passage)emit(m.x,m.y,m.chief?65:49,m.chief?146:105);
 }
 function state(){
  const r=room;if(!active(r))return;
  const m=r.chief;
  return {chapter:r.c,room:r.n,wave:r.a.wave,phase:r.phase,partner:r.partner,anchor:r.anchor,
   target:m?.alive?{name:m.name,x:m.x,y:m.y,hp:m.hp,maxHP:m.maxHP}:null,pad:r.pad&&!r.exposed?{x:r.pad.x,y:r.pad.y}:null,
   secondPad:r.pad?.other&&!r.exposed?{...r.pad.other}:null,
   guide:r.phase==='guide'?{...guideSpot(r),echo:!!r.echo}:null,
   surge:r.surge,locked:r.locked};
 }
 return Object.freeze({recover,install,enter,portal,gateName,talk,beforeClue,scene,fresh,nextStop,nextGate,canResume,hint,log,tick,killed,absorb,strike,draw,state,combatCues});
})();
