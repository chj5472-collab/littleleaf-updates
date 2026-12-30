'use strict';
// Optional field operations on the first and third expedition patrols. The
// only persistent state is a checkpoint under the existing chapter receipt.
// Walk cycles, references to monsters, and pending dialogue stay in this room.
window.LeafFieldRescue=(()=>{
 const guard='guard',breakSeal='break',lift='lift',place='place';
 // Shelf index in the native field, action, existing prop, label, guard position.
 // 0/1/2 are the low left/middle/right shelves, 3 the short lookout,
 // 4 the long crossing and 5 the highest path. No new collision geometry.
 const routes=[
  [
   ['barley_betty','베티','나루의 빨랫줄',
    '물이 이정표를 덮어 버렸어요. 길을 아는 저도 발을 헛디딜 뻔했지 뭐예요.',
    '저 위의 빨랫줄을 건너편에 매어 주실래요? 안개가 껴도 줄을 잡고 건널 수 있게요.',
    '줄을 한 번씩 당기고 지나가라 했어요. 저기, 벌써 누가 당기네요.',
    [[0,breakSeal,'rope','엉킨 매듭'],[3,lift,'rope','마른 빨랫줄'],[4,guard,'sack','모래주머니'],[2,place,'rope','건너편 말뚝']]],
   ['lin','신호수 린','수문 아래의 발소리',
    '수문 안에 아직 사람이 있어요. 문을 한꺼번에 들면 물살에 떠내려갈 거예요.',
    '위에 걸린 나무통부터 치워 주세요. 틈이 벌어지면 제가 한 사람씩 데려올게요.',
    '다 건넜어요. 아까부터 들리던 게 종소리가 아니라 문을 두드리는 소리였네요.',
    [[0,guard,'cargo','막힌 통로'],[5,breakSeal,'wheel','잠긴 도르래'],[1,lift,'rope','구명줄'],[4,place,'rope','수문 고리',.7],[2,guard,'cargo','출구 앞 나무통']]]
  ],[
   ['mol','수리공 몰','먹물이 마르기 전에',
    '먹물에 젖은 종이는 붙였다 떼면 찢어져. 그런데 이 골목은 집까지 종이로 지었잖아.',
    '마른 천을 날라 줄 수 있어? 지붕부터 덮어야 아래 골목 사람들이 나올 수 있거든.',
    '이 얼룩은 손바닥이네. 여기서 나가려고 벽을 한참 밀었나 봐.',
    [[0,lift,'sack','천 뭉치'],[5,place,'sack','찢어진 지붕'],[4,breakSeal,'chest','먹물 밸브',.66],[2,guard,'basket','종이 골목 출구']]],
   ['pio','종이장이 피오','젖은 책을 펼치는 법',
    '책장이 죄다 붙어 버렸어. 그 사이에 갇힌 사람들은 아직 페이지가 넘어가길 기다리고 있을 텐데.',
    '잠금을 풀고 보관함에서 종이를 꺼내 주게. 책갈피처럼 끼워 두면 내가 한 장씩 펼치겠네.',
    '첫 장을 펴자마자 뛰쳐나오더군. 무슨 책이었냐고? 여행 안내서였지.',
    [[3,breakSeal,'chest','서고의 잠금쇠'],[0,lift,'chestOpen','간지 묶음'],[1,place,'chest','눌린 책등'],[5,guard,'blackLeaf','엉겨 붙은 표지'],[2,breakSeal,'rope','제본실 매듭']]]
  ],[
   ['barley_theo','테오','먼저 간 사람의 표식',
    '아버지는 늘 앞 마차가 지나간 자국을 보래요. 그런데 저 바퀴 자국, 낭떠러지로 이어져요.',
    '여분의 바퀴를 가져다 초소 아래 놓아 주세요. 다음 마차가 멈출 수 있게요.',
    '저쪽에서 고삐 당기는 소리가 나요. 이번엔 제 말을 들은 모양이에요.',
    [[0,guard,'tracks','거짓 바퀴 자국'],[3,lift,'wheel','여분의 바퀴'],[1,place,'wheel','초소 내리막'],[4,breakSeal,'rope','휘감긴 고삐',.9]]],
   ['ren','마부 렌','바람을 등진 마차',
    '바람학이 머리 위를 돌면 말들이 겁을 먹어요. 고갯길에서 한 걸음만 잘못 디뎌도 큰일인데.',
    '오른쪽 수레에 덮개가 있어요. 높은 길에 걸어 주시면 바람이 잦아든 틈에 제가 말을 끌고 갈게요.',
    '뒤에서 작은 소리가 났어요. 아이가 말한테 잘했다고 사과를 하나 줬나 봐요.',
    [[0,breakSeal,'rope','고삐 매듭'],[1,lift,'cargo','수레 덮개'],[5,place,'sack','바람막이 틀'],[4,guard,'wheel','비탈의 짐수레',.85],[2,guard,'tracks','고개 끝 발자국']]]
  ],[
   ['lin','신호수 린','연무장의 빈 들것',
    '들것을 내려놓고 물을 뜨러 간 사이에 길이 막혔어요. 환자분은 아직 저쪽에 계세요.',
    '저기 훈련용 검 두 자루를 가져와 주세요. 천에 꿰면 다시 들것을 만들 수 있어요.',
    '환자분이 그러셨어요. 훈련 때마다 이 검이 무겁다고 투덜댔는데 오늘은 참 든든하시대요.',
    [[0,lift,'woodSword','훈련용 검'],[4,place,'sack','치료소의 천',.28],[5,breakSeal,'cargo','무너진 울타리'],[2,guard,'basket','치료소 입구']]],
   ['edda','성문대장 에다','왕좌를 지나서',
    '왕이 없는 방을 지키겠다고 창병들이 문을 막았다. 저 너머엔 부상자가 있다.',
    '먼저 창끝을 빗나가게 해 다오. 내가 널 따라 부상자들을 옮기겠다.',
    '여기부터는 내가 맡으마. 저들에게는 이제 돌아갈 집이 있다.',
    [[0,breakSeal,'cargo','막힌 문짝'],[4,guard,'woodSword','창병의 초소',.24],[1,lift,'rope','들것 끈'],[3,place,'sack','부상자 쉼터'],[2,breakSeal,'chest','걸린 빗장']]]
  ],[
   ['barley_marta','요리사 마르타','얼어붙은 과수원',
    '가지가 휘도록 달렸네. 나무 밑을 지나던 일꾼들이 그대로 갇혀 버렸어.',
    '빈 바구니를 윗가지에 묶어 주겠니? 열매를 덜어 내면 나뭇가지도 고개를 들 거야.',
    '자, 이제 손을 펴 봐. 살았다고 웃던 분이 네 몫으로 남긴 열매란다.',
    [[0,guard,'blackLeaf','뒤엉킨 뿌리'],[4,lift,'basket','빈 바구니',.55],[5,place,'basket','처진 윗가지'],[3,breakSeal,'rope','언 밧줄']]],
   ['gara','퇴역병 가람','회랑의 마지막 불씨',
    '불이 꺼지고 나서도 아무도 초소를 안 떠나더군. 뒤에 남은 동료가 길을 못 찾을까 봐.',
    '바람을 막아 줄 판자를 가져다주게. 바닥의 재 속에 불씨가 남아 있을지 몰라.',
    '이리 오게. 손이 녹을 때까지 잠시만. 그 친구들도 이제 제 발로 걸어온다네.',
    [[0,lift,'cargo','나무판자'],[4,guard,'woodSword','망루의 파수꾼',.15],[1,place,'cargo','꺼진 화로'],[5,breakSeal,'blackLeaf','얼어붙은 재'],[2,guard,'rope','돌아오는 길']]]
  ],[
   ['gara','퇴역병 가람','잊혀진 이들의 몫',
    '이름을 잃어버렸다는 사람들이 모였네. 배고픈 건 기억하는지 자꾸 냄비를 들여다봐.',
    '먹을 것을 저쪽 식탁으로 옮겨 주겠나? 이름이 생각나지 않아도 자리를 내줄 수는 있지.',
    '한 양반이 국을 먹다가 자기 이름이 생각났대. 집에서 먹던 것보다 짜다면서 말일세.',
    [[0,breakSeal,'blackLeaf','식량고의 잎맥'],[1,lift,'basket','저녁 바구니'],[5,guard,'sack','정원의 파수꾼'],[3,place,'basket','빈 식탁']]],
   ['gara','퇴역병 가람','다리 건너 남은 불빛',
    '자네가 걸음을 옮길 때마다 그림자가 한 발씩 뒤처지는군. 다리 너머에 누군가 남아 있어.',
    '왼편의 밧줄을 풀고 오른편으로 옮겨 주게. 어제 걸음을 멈췄던 사람들까지 다 건널 수 있도록.',
    '마지막 한 사람은 자네였구먼. 이제 가게. 돌아올 길은 내가 잡고 있으마.',
    [[0,guard,'blackLeaf','어제의 그림자'],[4,breakSeal,'rope','왼편의 매듭',.35],[1,lift,'rope','다리 밧줄'],[5,guard,'blackLeaf','뒤따르는 그림자'],[3,place,'rope','오른편의 난간']]]
  ]
 ];
 let room;
 const key=()=>Story.control?.('talk')||'SPACE';
 const phaseKey=stage=>stage===1?'first':'last';
 const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const page=r=>r.book.rescue?.[r.stage];
 const left=r=>Math.min(r.stage===1?20:30,r.goal-r.book[phaseKey(r.stage)]);
 // Accepting the request is itself a checkpoint. A completed patrol
 // never awards additional credit, even before the first post is freed.
 const finishing=(r,a)=>r.book.step>r.stage&&r.book.step<=6&&left(r)===0&&
  !!a&&!a.done;
 const talkAt=(x,y,span=85)=>Math.abs(p.x-x)<=span&&Math.abs(p.y-y)<=14;
 // The title loads the map while the slot is being restored. Bind the
 // encounter then, but keep input, hints and hits disabled until play begins.
 function valid(r,entering=false){
  if(!r||r!==room||!started&&!entering||r.owner!==p||r.slot!==activeCharacterSlot||p.hp<=0||!p.secondJob||
    !Number.isInteger(r.slot)||r.slot<0||p.level<30||
    r.map!==MAPS[p.map]||r.mobs!==mobs||r.arc!==p.story?.journal?.finale||r.arc.chapter<r.chapter||
    r.arc.books[r.chapter]!==r.book||r.book.patrols!==true||
    !Number.isSafeInteger(r.goal)||!Number.isSafeInteger(r.book[phaseKey(r.stage)])||
    r.book[phaseKey(r.stage)]<0||
    (r.book.rescue!=null&&!object(r.book.rescue)))return false;
  const a=page(r);
  const underway=!r.arc.ended&&r.arc.chapter===r.chapter&&r.book.step===r.stage&&left(r)>0;
  if(!underway&&!finishing(r,a)||a?.done)return false;
  return a===undefined||object(a)&&a.v===1&&Number.isInteger(a.step)&&a.step>=0&&a.step<=r.posts.length&&
   typeof a.ready==='boolean'&&a.points===0;
 }
 function usable(r){
  return valid(r)&&!window.leafLoading&&!Story.paused&&!menuOpen&&
   !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit)&&!window.LeafFieldReaction?.active?.();
 }
 function post(map,[ledge,action,prop,name,ratio=.5]){
  const b=map.platforms[ledge];
  if(!b)return;
  const target=b.x+b.w*ratio,trail=map.finale.trail;
  // Every used ledge has at least one real resident. Keep its original spawn
  // coordinate even as it walks, dies, respawns or becomes a patrol captain.
  const lanes=map.finale.slots.filter(([x,y])=>y===b.y&&x>=b.x&&x<=b.x+b.w);
  const pick=lanes.sort(([x],[y])=>Math.abs(x-target)-Math.abs(y-target))[0];
  if(!pick)return;
  const [home,y]=pick;
  let x=home;
  if(trail?.y===y&&Math.abs(x-trail.x)<185)x=trail.x+(x<trail.x?-185:185);
  x=Math.max(b.x+47,Math.min(x,b.x+b.w-47));
  return {home,x,y,action,prop,name};
 }
 function shelter(r,n){
  if(!n)return 390;
  if(n===r.posts.length)return r.map.width-390;
  return 390+Math.round((r.map.width-780)*n/r.posts.length);
 }
 function enter(map,book,goal){
  room=null;
  const {stage,chapter}=map.finale;
  if(![1,3].includes(stage)||!book?.patrols||book.step!==stage&&!book.rescue?.[stage])return;
  const script=routes[chapter]?.[stage===1?0:1];
  if(!script)return;
  const [id,name,title,request,plan,thanks,list]=script,posts=list.map(v=>post(map,v));
  if(posts.some(v=>!v))return;
  const r=room={owner:p,slot:activeCharacterSlot,map,book,arc:p.story.journal.finale,mobs,
   stage,chapter,goal,id,name,title,request,plan,thanks,posts,walked:0,waiting:false};
  if(!valid(r,true)){room=null;return}
  r.x=shelter(r,page(r)?.step||0);
 }
 function point(r){return r.posts[page(r)?.step]}
 function target(r,b=point(r)){
  return b&&r.mobs.find(m=>m.base===b.y&&m.home===b.home&&m.alive);
 }
 function task(r,b=point(r)){
  const a=page(r);
  if(!a)return r.name+' · 피난길 돕기 (최대 '+left(r)+'점)';
  if(!b)return r.name+'에게 알리기';
  if(a.ready)return b.name+' 정리';
  if(b.action===lift)return b.name+' 들기';
  if(b.action===place)return b.name+'에 놓기';
  if(window.LeafRescueSkills?.hint(p))return b.action===guard?'★ 기술 명중 또는 처치':'★ 기술 명중 또는 공격 유도';
  if(b.action===guard)return '표시된 '+r.map.mob+' 저지';
  return '표식에 공격 유도 또는 적 저지';
 }
 function detail(r){
  const a=page(r),b=point(r);
  if(!a)return r.title+' · 입구에서 '+r.name+'에게 말을 걸면 토벌 일부를 대신할 수 있어요. 그냥 사냥해도 돼요.';
  if(!b&&left(r)===0)return '토벌 완료 · 오른쪽 출구에서 '+r.name+'에게 구조 소식을 전하세요.';
  if(!b)return '오른쪽 출구에서 '+r.name+'에게 말을 걸어 주세요. 남은 토벌 중 '+left(r)+'점이 인정돼요.';
  if(a.ready||![guard,breakSeal].includes(b.action))return b.name+' 앞에서 '+key()+' · '+task(r);
  const hint=window.LeafRescueSkills?.hint(p);
  const normal=b.action===guard?'푸른 별표가 붙은 적을 쓰러뜨린 뒤 '+b.name+' 앞에서 '+key():
   '표식에 적의 공격이 닿도록 유인한 뒤 피하세요. 표시된 적을 직접 쓰러뜨려도 돼요.';
  return hint?normal+'\n다른 방법 · '+hint+' 무리 대장을 맞혀도 돼요. 주변 적이 3초간 멈춰요.':normal;
 }
 function hint(map){
  const r=room;
  if(!valid(r)||r.map!==map)return;
  const a=page(r),b=point(r),x=b?.x??shelter(r,a?.step||0);
  const arrow=Math.abs(x-p.x)<88?'':p.x<x?'→ ':'← ';
  const height=b&&Math.abs(p.y-b.y)>50?(b.y<p.y?'↑ ':'↓ '):'';
  return {short:!a?'선택 · '+task(r):'피난길 '+a.step+'/'+r.posts.length+' · '+arrow+height+task(r),long:detail(r),
   active:!!a,entrance:!a&&p.x<=620,title:r.title,npc:r.name,points:left(r)};
 }
 function marker(map){
  const r=room;
  if(!valid(r)||r.map!==map)return;
  const a=page(r),b=point(r);
  if(a&&b)return {x:b.x,y:b.y,kind:'quest',name:task(r)};
  return {x:shelter(r,a?.step||0),y:GROUND,kind:'questNpc',name:task(r)};
 }
 function tick(dt){
  const r=room;
  if(!usable(r)||!page(r)||!Number.isFinite(dt)||dt<=0)return;
  if(r.gap&&(r.gap.left-=dt)<=0)r.gap=null;
  const goal=shelter(r,page(r).step);
  if(r.x>=goal)return;
  const step=Math.min(goal-r.x,Math.min(.1,dt)*270);
  r.x+=step;r.walked+=step;
 }
 function notice(text,done=false){
  msg(text);
  if(done)window.LeafHuntLog?.push?.(text);
  if(typeof leafSound!=='undefined')leafSound.play(done?'questDone':'mechanicBoltClick');
 }
 function write(r,value){
  const old=r.book.rescue;
  r.book.rescue={...old,[r.stage]:value};
  try{if(save()===true)return true}catch{}
  if(old===undefined)delete r.book.rescue;else r.book.rescue=old;
  msg('피난길 기록을 저장하지 못했어요. 다시 시도해 주세요.');
  return false;
 }
 // A successful technique makes a gap for the evacuees. It never invents
 // a kill or a drop. Mark the current post only, and let normal combat resolve.
 function contact(m,kind,twin=false,summon=false){
  const r=room;
  if(!r||!page(r)||!usable(r)||r.waiting||!m?.alive||!m.finale||m.finaleBoss||m.boss||
     m.passage||m.deep||m.paid||!r.mobs.includes(m))return;
  const a=page(r),b=point(r);
  if(!b||a.ready||(b.action!==guard&&b.action!==breakSeal))return;
  if(!m.echo&&(m.base!==b.y||m.home!==b.home))return;
  const skill=window.LeafRescueSkills?.match(p,kind,twin,summon);
  if(!skill||!write(r,{...a,ready:true,breakthrough:true}))return;
  // Keep the response on the same ledge. Lower floors must stay active.
  const affected=[];
  for(const f of r.mobs){
   if(!f.alive||f.boss||f.finaleBoss||!f.finale||f.passage||f.deep||f.paid||
      f.base!==m.base||Math.abs(f.x-m.x)>260||f.hp<=0)continue;
   f.warn=null;f.stun=Math.max(3,f.stun||0);
   affected.push(f);
  }
  r.gap={left:3,affected};
  notice(skill+' · 길을 열었어요! '+b.name+' 앞에서 '+key());
  hud();
 }
 // Only the authenticated combat callbacks can open a defended post. A
 // normal kill is still scored by the patrol, exactly once, as before.
 function hit(m,w){
  const r=room;
  if(!usable(r)||!m?.finale||m.finaleBoss||!r.mobs.includes(m))return;
  const a=page(r),b=point(r);
  if(!b||a.ready||![guard,breakSeal].includes(b.action)||m.base!==b.y)return;
  if(w){
   if(!m.alive||b.action!==breakSeal||Math.abs(p.x-b.x)>380||w.y!==b.y||
    !w.zones.some(([x,d])=>Math.abs(x-b.x)<d)||
    window.LeafFinale.warningHit(w,p.x,p.y))return;
  }else if(m.alive!==false||!m.paid||m.home!==b.home)return;
  // The host is still tallying this kill. Let its own XP save include the
  // checkpoint, instead of writing a partial kill with an old patrol count.
  const ready={...a,ready:true};
  if(!w)r.book.rescue={...r.book.rescue,[r.stage]:ready};
  if(!w||write(r,ready)){
   notice(b.name+' · 가까이 가서 '+key());hud();
  }
 }
 function speak(r,play,lines,commit){
  r.waiting=true;
  const before=page(r);
  const dialogue={type:'dialogue',lines:lines.map(line=>({speaker:r.name,npcId:r.id,expression:'neutral',line}))};
  Promise.resolve(play([dialogue],()=>{
   if(!valid(r)||!r.waiting||page(r)!==before)return;
   // Only a saved acceptance or report grants time to leave the doorway.
   if(commit()&&typeof immune==='number')immune=Math.max(immune,1.2);
  })).finally(()=>{r.waiting=false});
 }
 // Mark the credit before handing XP to the host. gainXP saves immediately,
 // so the journal receipt, patrol progress, and experience must agree already.
 function settle(r,credit){
  const a=page(r),points=left(r),stage=r.stage;
  if(a.step!==r.posts.length||a.points||a.done)return;
  if(points===0&&finishing(r,a)){
   if(!write(r,{...a,done:true}))return;
   notice(r.title+' 완료 · 구조 소식을 전했어요.',true);hud();
   return true;
  }
  if(points<=0)return;
  const old=r.book.rescue,kind=phaseKey(stage),count=r.book[kind],step=r.book.step;
  const before={level:p.level,xp:p.xp,hp:p.hp,mp:p.mp};
  const pending=typeof levelUpPending!=='undefined'&&levelUpPending;
  r.book.rescue={...old,[stage]:{...a,points}};
  try{
   credit(r.arc,r.chapter,r.book,stage,points);
   if(save()!==true)throw Error('save');
  }catch{
   r.book.rescue=old;r.book[kind]=count;r.book.step=step;Object.assign(p,before);
   if(typeof levelUpPending!=='undefined')levelUpPending=pending;
   msg('피난길 보상을 저장하지 못했어요. 다시 말을 걸어 주세요.');return;
  }
  const target=35+5*r.chapter;
  const next=r.book.step===stage?'':stage===1?' · 두 번째 사냥터로 이동':
   p.level<target?' · '+target+'레벨 필요 · Q에서 의뢰 확인':' · 수호자 입구 확인';
  notice(r.title+' 완료 · 토벌 +'+points+'점'+next,true);hud();
  return true;
 }
 function talk(play,credit){
  const r=room;
  if(!usable(r)||r.waiting)return false;
  const a=page(r),b=point(r);
  if(!a){
   if(!talkAt(390,GROUND,92))return false;
   speak(r,play,[r.request,r.plan],()=>{
    if(!write(r,{v:1,step:0,ready:false,points:0}))return;
    notice(detail(r));
    return true;
   });
  }else if(!b){
   if(!talkAt(shelter(r,a.step),GROUND,92))return false;
   const story=a.breakthrough&&window.LeafRescueVoices?.line(r.chapter,r.stage);
   speak(r,play,story?[story,r.thanks]:[r.thanks],()=>settle(r,credit));
  }else{
   if(!talkAt(b.x,b.y,82))return false;
   if(!a.ready&&[guard,breakSeal].includes(b.action)){msg(detail(r));return true}
   if(write(r,{...a,step:a.step+1,ready:false})){
    notice(detail(r));hud();
   }
  }
  return true;
 }
 function draw(g,t){
  const r=room;
  if(!valid(r)||!window.LeafGateCast||!window.LeafHarvestProps)return;
  const a=page(r),b=point(r),goal=shelter(r,a?.step||0),moving=r.x<goal;
  const left=StoryCamera.left(),right=left+W;
  const visible=x=>x>left-80&&x<right+80;
  const marker=(id,x,y)=>LeafHarvestProps.draw(g,id,Math.round(x),Math.round(y),t);
  if(visible(r.x)){
   LeafGateCast.draw(g,r.id,r.x,GROUND,t,moving||p.x>r.x?1:-1,moving?'walk':'idle',r.walked);
   if(!moving){
    const request=!a?'피난길 돕기 · '+key():!b?'피난길 보고 · '+key():r.name;
    Story.npcName(g,request,r.x,GROUND-148,'#bceeff',!a?'sideOffer':!b?'report':null);
   }
  }
  if(!b)return;
  if(visible(b.x)){
   marker(a.ready&&b.prop==='chest'?'chestOpen':b.prop,b.x,b.y);
  }
  if(b.action===place){
   g.save();g.translate(Math.round(p.x),Math.round(p.y-121));g.scale(.56,.56);
   const cargo=r.posts.slice(0,a.step).reverse().find(v=>v.action===lift);
   if(cargo)marker(cargo.prop,0,0);
   g.restore();
  }
 }
 // Foreground pass. On three-deck fields the old marker was drawn behind
 // the next floor's monsters. Put the key on the same ledge as the object.
 function focus(g){
  const r=room;
  if(!r||!page(r)||!usable(r)||r.waiting)return;
  const left=StoryCamera.left(),right=left+W;
  const a=page(r),b=point(r);
  const label=(x,y,value,fg)=>{
   g.save();g.font='bold 14px "Malgun Gothic", system-ui, sans-serif';
   const half=Math.ceil(g.measureText(value).width/2)+8;
   x=Math.round(Math.max(left+half+6,Math.min(right-half-6,x)));y=Math.round(y);
   g.fillStyle='#102920ea';g.fillRect(x-half,y-12,half*2,24);
   g.fillStyle=fg;g.fillRect(x-half+2,y-12,half*2-4,1);g.fillRect(x-half+2,y+11,half*2-4,1);
   g.fillRect(x-half,y-10,1,20);g.fillRect(x+half-1,y-10,1,20);
   g.textAlign='center';g.textBaseline='middle';g.fillText(value,x,y+1);g.restore();
  };
  if(r.gap)for(const m of r.gap.affected){
   if(!m.alive||m.stun<=0||m.x<left||m.x>right)continue;
   if(b&&a.ready&&Math.abs(m.x-b.x)<86&&m.base===b.y)continue;
   label(m.x,m.y-71,'✦ '+Math.ceil(r.gap.left),'#95eccf');
  }
  if(!b||b.x<left||b.x>right)return;
  const side=p.x<b.x?1:-1;
  if(!a.ready&&(b.action===guard||b.action===breakSeal)){
   const foe=target(r,b);
   if(foe&&foe.x>=left&&foe.x<=right){
    const bar=window.LeafFinale.enemyBarHeight(foe);
    // Match the extra name clearance above shadow marks and card stacks.
    const gap=foe.darkMarks?64:foe.cardStacks?59:33;
    Story.npcName(g,'★',Math.round(foe.x),Math.round(foe.y-bar-gap),'#87eaff');
   }
   return;
  }
  const near=talkAt(b.x,b.y,82);
  const remaining=r.gap&&a.ready&&r.gap.affected.some(m=>m.alive&&m.stun>0)?' · '+Math.ceil(r.gap.left)+'초':'';
  label(b.x+side*(near?85:57),b.y-48,near?key()+remaining:side>0?'◀ '+b.name:b.name+' ▶',near?'#ffe599':'#b4ffdb');
 }
 return Object.freeze({debugTitle:(c,i)=>routes[c]?.[i===1?0:1]?.[2],enter,hit,contact,talk,tick,hint,marker,draw,focus});
})();
