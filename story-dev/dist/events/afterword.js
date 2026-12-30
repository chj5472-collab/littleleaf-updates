'use strict';
// A visit to the previous town is optional. The next book owns the checkpoint
// and the combat team reads help() without consuming anything in the journal.
window.LeafAfterword=(()=>{
 // The shop ends at 1610. The east portal starts at 1972.
 const posts=[1680,1800,1920],reach=50;
 const stories=[
  [{
   title:'돌아오는 방울',aid:'아이가 준 방울',art:'bell',path:[0,2,1],
   request:'린 그때 이름을 불러 줬던 아이 기억나요? 오늘은 자기가 동생을 데리러 간대요. 안개가 더 짙어지기 전에 잠깐 와 줄래요?',
   open:'린 저 애가 길가에 방울을 매달았어요. 여기서 울리면 동생이 반대편에서 답할 거예요.|나 그 소리가 난 쪽으로 가서, 집까지 이어 볼게요.',
   hints:['첫 방울 울리기','빛으로 답한 방울 울리기','가운데 방울로 둘을 잇기'],
   middle:'딸랑. 안개 속에서 두 쌍의 발소리가 들려요.',
   wrong:'저 끝에서 한 번 더 울렸어요. 반짝이는 방울로 가 보세요.',
   thanks:'린 둘이 손을 잡고 왔어요. 오빠가 자꾸 뒤를 돌아보길래 물어봤더니…….|나 동생이 잘 따라오나 봤대요?|린+아뇨. 우릴 데리러 오고 있던 거래요. 이건 길을 잃으면 쓰래요.'
  },{
   title:'이름을 실은 배',aid:'이름을 실은 종이배',art:'boat',path:[0,1,2],
   request:'린 띄워 보낸 명부에 아이들이 이름을 적어서 종이배를 접었어요. 그런데 여울에 걸려 꼼짝을 안 해요.',
   open:'나 배 밑에 뭐가 닿아요. 손으로 밀면 종이가 찢어질 텐데.|린 저 작은 수문으로 물높이를 바꿀 수 있어요. 배 뒤쪽에 물이 넉넉해요.',
   hints:['종이배 밑 살피기','수문으로 여울의 수위 높이기','건너편에서 배 받기'],
   puzzle:['배 밑바닥이 모래에 닿아 있다. 위쪽에는 물이 가득하고 아래쪽은 비어 있다.','아래쪽 물을 더 빼낸다','위쪽 물을 조금씩 들인다',1,'물이 빠지면 배가 더 깊이 박혀요. 위쪽 물을 들여볼까요?'],
   middle:'종이가 젖기 전에 배가 살짝 떠올랐어요!',
   thanks:'린 새로 적힌 이름이 일곱 개예요. 그런데 한 줄이 또 비었네요.|나 그 줄은 그냥 두죠. 내일 배를 띄울 아이가 있을 테니까요.|린+연습 삼아 접은 작은 배가 하나 더 있어요. 이건 당신 거예요.'
  }],[{
   title:'지도 끝의 봄',aid:'고향의 씨앗',art:'seed',path:[0,1,2],
   request:'피 자네 약도를 따라 꽃을 놓고 오던 양반이 씨앗을 한 줌 맡겼네. 내 손은 종이밖에 몰라서 말이야.',
   open:'피 약도에 그린 지붕이랑 똑같이 생긴 화분을 찾아보게. 거기에 고향 흙을 조금 담아 왔다네.|나 뾰족한 빨간 지붕이요. 제가 어릴 적에 그리던 그대로네요.',
   hints:['약도에서 화분 모양 찾기','빨간 지붕 화분에 심기','푸른 물뿌리개 기울이기'],
   middle:'흙을 살짝 덮었어요. 이제 물을 줄 차례예요.',
   wrong:'빨간 지붕이 그려진 화분부터 찾아보세요.',
   thanks:'피 싹이 트면 자네 약도를 새로 찍어야겠는데.|나 어디가 바뀌었어요?|피+집이 있던 자리라고 적었잖나. 이젠 꽃밭이라고 적어야지. 자네도 한 알 가져가게.'
  },{
   title:'빵 냄새 나는 주소',aid:'갓 구운 빵',art:'bread',path:[0,2,0],
   request:'피 여관으로 온 답장에 빵 한 덩이가 딸려 왔어. 방 번호가 버터에 번졌는데, 자네가 좀 봐 주겠나?',
   open:'피 봉투에 그림이 있네. 창에 파란 행주를 널어 둔 방이야.|나 행주 한쪽이 타 있어요. 빵을 꺼내다가 태웠나 봐요.',
   hints:['빵 봉투에 그린 그림 보기','파란 행주가 걸린 창에 빵 놓기','피오의 빵 바구니로 돌아가기'],
   middle:'창 안쪽에서 작게 한 번 노크하더니 빵을 반으로 나눠 줬어요.',
   wrong:'이 창엔 하얀 손수건이 걸려 있어요. 파란 행주가 있는 옆방이에요.',
   thanks:'나 반쪽을 돌려주셨어요. 배달한 사람하고 나눠 먹으래요.|피 우리 둘 중에 누가 배달한 사람인가?|나+피오 씨가 한 번, 제가 한 번이죠. 반으로 한 번 더 나눌까요?'
  }],[{
   title:'창밖으로 두 번',aid:'창가의 신호 끈',art:'signal',path:[0,2,2],
   request:'렌 창틀에 묶어 둔 끈으로 아이가 신호를 만들었어요. 마차 밖에서도 보이는지 같이 확인해 주실래요?',
   open:'렌 제가 앞에서 한 번 흔들면 뒤에서 두 번 흔들어 주세요. 그게 잘 보인다는 뜻이래요.|나 뒤 창문에 달린 끈이죠? 제가 해 볼게요.',
   hints:['마차 앞 신호 확인하기','뒷창의 끈 한 번 당기기','같은 끈 한 번 더 당기기'],
   middle:'창 너머로 작은 손이 한 번 따라 움직여요.',
   wrong:'마차 맨 뒤에 매단 푸른 끈이에요. 그 자리에서 두 번 당겨 보세요.',
   thanks:'렌+방금 봤어요? 먼저 두 번 흔들었어요!|나 앞을 보고 계셨잖아요. 어떻게 보셨어요?|렌 옆에 작은 거울을 달았거든요. 이제 뒤에 누가 탔는지 잊을 일이 없어요. 여분 끈은 가져가세요.'
  },{
   title:'한 모금씩 쉬어 가요',aid:'렌의 물통',art:'water',path:[0,1,2],
   request:'렌 고삐에 묶은 끈이 또 손에 닿았어요. 먼저 물을 마시겠다는 아이들이 이젠 마차 한 대 가득이에요.',
   open:'렌 왼쪽 샘물은 얼음장이고 옆에 건 막 끓였어요. 아이가 데지 않게 좀 섞어 주실래요?|나 제가 먼저 손등에 한 방울 떨어뜨려 볼게요.',
   hints:['빈 물통에 찬물 받기','주전자에서 따뜻한 물 섞기','마차 옆 물잔 채우기'],
   puzzle:['물통이 반쯤 찼다. 옆에는 김이 나는 주전자와 아직 빈 아이들의 잔이 있다.','찬물에 더운 물을 조금씩 섞는다','뜨거운 물부터 아이들 잔에 붓는다',0,'작은 손에 닿기 전에 물통에서 먼저 식혀야 해요.'],
   middle:'미지근해졌어요. 잔을 든 아이들이 마차 옆에 줄을 섰어요.',
   thanks:'렌 마지막 잔이 남았네요. 한 명을 놓쳤나?|나 저기, 아이가 마부 아저씨 거라고 손을 흔들어요.|렌+……그러네요. 저도 목이 말랐네요. 새 물통은 당신 몫이에요.'
  }],[{
   title:'명부의 양쪽 끝',aid:'형제의 명부',art:'names',path:[0,2,1],
   request:'에 네가 베껴 준 명부에서 형제가 서로를 찾아냈다. 둘이 다른 초소에 남긴 표식도 맞춰 보자꾸나.',
   open:'에 형은 해가 뜨는 쪽 초소에 반쪽 별을 그려 놨다더군.|나 동쪽부터 확인해 볼게요. 둘이 같은 그림을 그렸다면 이어질 거예요.',
   hints:['명부 뒷면에 찍힌 반쪽 별 보기','동쪽 초소에서 별 베끼기','가운데 게시판에서 맞춰 보기'],
   middle:'종이에 별의 오른쪽 반이 찍혔어요. 왼쪽 반은 게시판에 있어요.',
   wrong:'오른쪽 끝 초소에 형이 새긴 별부터 베껴 보세요.',
   thanks:'에 별 한 개가 됐군. 이 밑의 두 줄에 형제의 이름을 적어라.|나 찾은 분들은 지워 두는 게 아니었어요?|에+찾았으니 같이 적어야지. 이 한 장은 네가 갖고 있어라.'
  },{
   title:'모서리가 깨진 명령',aid:'인장 탁본',art:'seal',path:[0,1,0],
   request:'에 철수 명령이 또 왔다. 네가 떠 준 탁본을 가지고 오겠나? 병사들이 네 판단을 직접 듣고 싶다고 한다.',
   open:'에 이게 그때 네가 남긴 탁본이다. 인장 오른쪽 위가 잘려 나갔지.|나 새로 온 명령서 위에 겹쳐 볼게요.',
   hints:['화로 옆 탁본 집기','명령서 위에 탁본 겹치기','왼쪽 화로에 경계 신호 올리기'],
   puzzle:['도장이 탁본처럼 오른쪽 위가 깨져 있다. 에다는 그 인장을 오래전에 분실했다고 했다.','철수 명령을 그대로 전달한다','병사들을 남기고 경계를 알린다',1,'잃어버린 인장을 누군가 또 쓰고 있어요. 철수하면 초소가 비어요.'],
   middle:'두 자국이 딱 맞아요. 왼쪽 화로에서 초소에 알려야 해요.',
   thanks:'나 이제 저쪽에서도 불이 올라와요. 한 곳, 두 곳…….|에 셋. 지난번엔 저 마지막 불이 오르지 않았다.|에 탁본은 자네가 맡아 다오. 난 저 녀석들한테 아침을 사러 가야겠다.'
  }],[{
   title:'한 치 더 큰 실내화',aid:'작은 실내화',art:'shoes',path:[0,2,0],
   request:'가 그날 문턱에 있던 실내화 기억하나? 곁에 한 켤레가 더 생겼네. 자네가 신어 봐야 할 것 같아.',
   open:'가 손잡이를 돌리니까 저렇게 발자국이 생겼지 뭔가.|나 제일 큰 발자국이 지금 제 발에 맞겠네요. 한번 올라서 볼게요.',
   hints:['문고리 돌려 발자국 비추기','가장 큰 발자국에 서 보기','문 앞에 작은 실내화 벗어 두기'],
   middle:'발뒤꿈치까지 꼭 맞아요. 작은 신은 이제 손바닥 위에 놓여요.',
   wrong:'한 걸음 더 커졌어요. 맨 오른쪽 발자국에 서 보세요.',
   thanks:'나 작년엔 뒤를 구겨 신으면 들어갔을 텐데.|가 내년엔 어떻게 될 것 같나?|나+그땐 제가 아주머니 신을 사 드릴래요. 이건 보여 드리게 챙겨 갈게요.'
  },{
   title:'대답이 늦어도',aid:'문틈의 메아리',art:'echo',path:[0,1,0],
   request:'가 그 문 너머에서 오늘도 자네 이름을 부르네. 이번엔 그 아이한테 자네가 먼저 대답해 줄 수 있겠나?',
   open:'나 두 번 두드리고…… 한참 뒤에 한 번. 그 목소리가 날 기다리는 걸까요?|가 귀를 가까이 대 보게. 지금은 그때와 반대편에 서 있잖나.',
   hints:['왼쪽 문을 두 번 두드리기','가운데 창에서 목소리 듣기','문으로 돌아와 대답하기'],
   middle:'문 너머에서 작은 목소리가 물어요. “나, 거기까지 갈 수 있어?”',
   thanks:'나 갈 수 있어. 천천히 와. 나는 벌써 여기 있으니까.|가 ……뭐라고 하던가?|나+이번엔 대답 대신 뛰어가는 소리가 났어요.'
  }]
 ];
 const page=()=>typeof p!=='undefined'&&p?.job&&p.secondJob&&p.level>=30?p.story?.journal?.finale:null;
 function branch(c){
  const s=page();
  if(!s||!Array.isArray(s.books)||!Number.isInteger(s.chapter)||s.chapter>5||
    !Number.isInteger(c)||c<1||c>s.chapter)return;
  const prior=s.books[c-1],a=s.books[c];
  if(!a||prior?.step!==6)return;
  const saved=a.afterword;
  // A reply here belongs to this visit. Never backfill a skipped main decision.
  if(prior.response==null&&saved==null)return {s,a,choice:null,step:0};
  const choice=prior.response??(saved?.deferred===true?saved.choice:null);
  if(choice!==0&&choice!==1)return;
  const r=stories[c-1][choice];
  const step=saved?.choice===choice&&Number.isInteger(saved.step)&&saved.step>=0&&saved.step<=3?saved.step:0;
  return {s,a,r,choice,step};
 }
 function info(c=page()?.chapter,late=false){
  const data=branch(c);if(!data)return null;
  const {s,a,r,choice,step}=data;
  if(late){
   if(!(a.boss>=1)||!(a.step===5||a.step===6)||step===3)return null;
  }else if(s.ended||s.chapter!==c||a.step!==4||a.boss)return null;
  const {guide,speaker:[npcId,npc]}=LastLeaf.rows[c-1];
  if(!r)return {chapter:c,town:c-1,late,title:'답을 기다리는 전갈',guide,npcId,npc,choice,step,total:3,done:false,
   x:posts[0],hint:'미뤄 둔 답 고르기',request:'나 그때 대답을 못 했는데…… 아직 기다리고 계셨구나. 돌아가 봐야겠어.'};
  const {title,request,thanks,aid}=r,done=step===3;
  return {chapter:c,town:c-1,late,title,guide,npcId,npc,choice,step,total:3,done,x:done?1340:posts[r.path[step]],
   hint:done?'기억의 길로 돌아가기':r.hints[step],request,thanks,aid};
 }
 // Only the town can reopen an unfinished conversation. The field shortcut
 // and the original boss aid remain limited to the first encounter.
 const pending=c=>info(c,true);
 const local=c=>info(c)||pending(c);
 function help(c){
  const data=branch(c);
  if(!data||data.step!==3||![4,5,6].includes(data.a.step))return null;
  const {r:{title,aid},choice}=data;
  return {title,aid,choice};
 }
 const here=()=>typeof MAPS!=='undefined'&&MAPS[p.map]?.finale;
 const message=text=>{if(typeof msg==='function')msg(text)};
 const sound=key=>{if(typeof leafSound!=='undefined')leafSound?.play?.(key)};
 const key=()=>typeof Story!=='undefined'&&Story.control?.('talk')||'SPACE';
 const near=(x)=>Math.abs(p.x-x)<=reach&&Math.abs(p.y-GROUND)<16;
 function talk(play){
  const f=here();
  if(f?.stage!==0||!started||p.hp<=0||window.leafLoading||Story.paused||menuOpen||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0)return false;
  const c=f.chapter+1,v=local(c);
  if(!v||v.done||(!v.late&&!page().books[c].openedRoad)||!posts.some(near))return false;
  const {s,a,r,choice,step}=branch(c),hero=p,slot=activeCharacterSlot,map=p.map;
  if(!near(v.x)){
   message((step===1&&r.wrong?r.wrong:v.hint)+' · '+(p.x<v.x?'오른쪽 →':'← 왼쪽'));return true;
  }
  const prior=s.books[c-1],response=prior.response;
  const current=()=>started&&p===hero&&p.hp>0&&activeCharacterSlot===slot&&p.map===map&&page()===s&&s.books[c]===a&&
   s.books[c-1]===prior&&prior.response===response&&(v.late||a.openedRoad)&&
   local(c)?.late===v.late&&local(c)?.step===step&&local(c)?.choice===choice;
  function commit(reply){
   if(!current()||(!r&&reply!==0&&reply!==1))return;
   const old=a.afterword,next=r?step+1:0;
   a.afterword={choice:r?choice:reply,step:next};
   if(response==null)a.afterword.deferred=true;
   let ok=false;
   try{ok=save()===true}catch{}
   if(!ok){
    if(old===undefined)delete a.afterword;else a.afterword=old;
    message('저장 공간을 확인하고 이 자리에서 다시 시도하세요.');return;
   }
   if(!r){message(local(c).hint+' · '+key());hud();return}
   sound(next===3?'questDone':'portal');
   message(next===3?(v.late?r.title+' · '+r.aid+'의 기억을 간직했어요.':r.aid+' 획득 · 왼쪽 기억의 길로 돌아가세요.'):step===0?r.hints[1]:r.middle);
   hud();
  }
  // Nothing advances while a dialogue is open. The shared scene runner
  // handles cancellation and skip. A skipped decision is never an answer.
  if(!r){
   const question=LastLeaf.choices[c-1];
   let reply;
   void play([{...question,type:'choice',title:'미뤄 둔 답 · '+question.title,select:n=>{reply=n}}],()=>commit(reply));
   return true;
  }
  if(step===1&&r.puzzle){
   const [prompt,left,right,answer,again]=r.puzzle;
   let reply;
   void play([{type:'choice',title:r.title,prompt,options:[left,right],image:LastLeaf.choices[c-1].image,select:n=>{reply=n}}],()=>{
    if(!current())return;
    if(reply===answer)commit();
    else if(reply===0||reply===1)message(again);
   });
  }else if(step===1)commit();
  else{
   const text=step===0?((v.late&&!a.openedRoad)||a.afterword?.deferred?r.request+'|':'')+r.open:r.thanks;
   void play([{type:'dialogue',lines:LastLeaf.lines(text)}],commit);
  }
  return true;
 }
 // The props stay beside the street after the visit. Draw in local pixel
 // coordinates so neither the camera nor a hero's animation moves the clues.
 const ink='#302035',timber='#855035',light='#e39751',gold='#ffc857',paper='#fff1c1',
  red='#c74739',teal='#267e81',aqua='#77f4ef',blue='#3182cc',white='#fffbe0';
 function box(g,x,y,w,h,color){
  if(w<1||h<1)return;
  g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 }
 function oval(g,x,y,w,h,color){
  for(let j=-h;j<h;j+=2){
   const r=Math.max(1,Math.round(w*Math.sqrt(Math.max(0,1-((j+1)/h)**2))));
   box(g,x-r,y+j,r*2,2,color);
  }
 }
 function plank(g,x,y,w,h){
  box(g,x,y,w,h,ink);box(g,x+2,y+2,w-4,h-4,timber);
  box(g,x+2,y+2,w-4,3,light);box(g,x+4,y+6,(w-8)/2,2,'#b66c3c');
  if(w>20)for(const u of [x+4,x+w-7])box(g,u,y+4,3,3,paper);
 }
 function glint(g,x,y,k=1,color=gold){
  box(g,x-k,y-5*k,2*k,10*k,color);box(g,x-4*k,y-k,8*k,2*k,color);
  box(g,x-k,y-k,2*k,2*k,white);
 }
 function arch(g,x,y,w,h){
  oval(g,x,y-h,w,17,ink);box(g,x-w,y-h,2*w,h,ink);
  oval(g,x,y-h,w-3,14,timber);box(g,x-w+3,y-h,2*w-6,h-3,timber);
  for(let dx=-w+7;dx<w-3;dx+=8)box(g,x+dx,y-h-5,2,h-2,'#623433');
  plank(g,x-w-3,y-8,2*w+6,8);
 }
 function pot(g,x,y,kind){
  oval(g,x,y-16,15,15,ink);oval(g,x,y-16,13,13,kind);
  box(g,x-17,y-31,34,10,ink);box(g,x-15,y-29,30,5,paper);
  box(g,x-9,y-19,4,8,'#ffc97e');box(g,x-9,y-5,18,4,ink);
 }
 function sprig(g,x,y,height){
  box(g,x-2,y-height,4,height,'#40733c');box(g,x-1,y-height,2,height,'#aeda54');
  for(const dir of [-1,1]){
   const k=y-height*.5+dir*4;
   oval(g,x+dir*6,k,7,4,'#315d31');box(g,x+dir*6-4,k-3,8,3,'#a0d94f');
  }
  for(let n=0;n<5;n++)oval(g,x+6*Math.cos(n*1.26),y-height+6*Math.sin(n*1.26),5,5,paper);
  oval(g,x,y-height,5,4,'#f69529');
 }
 function river(g,art,step,t){
  const bell=art==='bell',turn=step===3;
  // Mossy bank, wave crests and a small sluice. The boat floats only once
  // the player has opened the upstream gate.
  const level=bell?-9:step>=2?-24:-12;
  for(let k=0;k<2;k++){
   const x=k?257:-44;
   plank(g,x,-20,28,20);box(g,x,-22,28,5,'#8da54c');
  }
  box(g,-20,level,280,2-level,'#17536a');box(g,-20,level+3,280,-level-5,teal);
  for(let i=0;i<13;i++){
   const x=-20+21*i+3*Math.sin(t*2+i);
   box(g,x,level+(i%3===0?0:3),19,3,aqua);
   box(g,x+3,-4-(i%2)*2,9,2,'#57aba0');
  }
  if(bell){
   for(let i=0;i<3;i++){
    const x=i*120,ring=turn||i===[0,2,1][step];
    plank(g,x-6,-88,12,84);plank(g,x-23,-93,46,10);
    box(g,x+14,-84,2,12,paper);
    const u=x+15+(ring?Math.sin(t*6)*3:0);
    oval(g,u,-55,5,5,ink);oval(g,u,-54,3,3,gold);
    oval(g,u,-66,9,9,ink);oval(g,u,-66,7,7,ring?gold:light);
    box(g,u-11,-63,22,7,ink);box(g,u-9,-62,18,4,ring?paper:gold);box(g,u-4,-70,4,6,white);
    if(ring)glint(g,u+14,-77+Math.sin(t*4)*4,1,aqua);
   }
   if(!turn){
    g.globalAlpha=.2;for(let i=0;i<5;i++)oval(g,i*54+12*Math.sin(t+i),-26-i%2*9,46,9,'#c1fffb');
    g.globalAlpha=1;
   }
   const trail=turn?11:step===2?6:step===1?2:0;
   for(let i=0;i<trail;i++)oval(g,235-i*21,-11-i%2*5,5,3,paper);
  }else{
   for(const u of [91,138])plank(g,u,-80,11,79);
   plank(g,84,-84,73,13);plank(g,96,step>=2?-71:-40,45,22);
   box(g,117,-76,4,step>=2?5:38,ink);oval(g,119,-75,8,8,gold);box(g,116,-78,6,6,ink);
   const x=(turn?236:step>=2?193:0)+Math.sin(t*1.6)*4,y=level+Math.sin(t*3)*2;
   for(let j=0;j<8;j++){
    box(g,x-27+j*2,y-16+j*2,54-j*4,2,j<2?ink:j<5?paper:'#c99768');
    box(g,x-2*j,y-32+2*j,4*j+2,2,j<2?ink:white);
   }
   box(g,x+2,y-27,2,10,red);box(g,x-7,y-12,14,2,blue);
   if(turn)glint(g,x-25,y-30,1);
  }
 }
 function street(g,art,step,t){
  if(art==='seed'){
   plank(g,-4,-63,9,60);plank(g,-26,-74,52,40);
   box(g,-19,-67,38,25,paper);
   for(let i=0;i<5;i++)box(g,-12+5*i,-49-i%2*4,4,2,timber);
   for(let j=0;j<4;j++)box(g,8-j*3,-63+j*2,4+6*j,2,red);
   pot(g,120,0,'#ac5338');
   for(let j=0;j<3;j++)box(g,120-3*j,-21+2*j,2+6*j,2,'#fd6540');
   if(step===3)for(const x of [107,120,133])sprig(g,x,-29,26+(x===120?20:0));
   else if(step===2)oval(g,120,-30,5,4,gold);
   oval(g,255,-23,15,13,ink);oval(g,255,-23,12,10,'#ffe6a5');
   box(g,223,-35,34,32,ink);box(g,225,-31,29,25,blue);box(g,225,-26,29,3,aqua);
   for(let i=0;i<9;i++)box(g,223-i*3,-22-i*2,6,8,teal);
   if(step===3)for(let i=0;i<3;i++)box(g,193-i*6,-35+(t*24+i*7)%21,3,4,aqua);
  }else{
   for(const x of [120,240]){
    arch(g,x,0,29,69);box(g,x-20,-61,40,32,ink);box(g,x-17,-58,34,26,step>=2&&x===240?gold:'#81accb');
    box(g,x-1,-58,3,26,timber);box(g,x-17,-48,34,3,timber);
    plank(g,x-26,-35,52,8);
    box(g,x+1,-35,20,23,ink);box(g,x+3,-33,16,19,x===120?paper:blue);
    box(g,x+3,-21,16,2,x===120?light:aqua);
   }
   for(const x of step>=2?[0,240]:[0]){
    oval(g,x,-14,26,13,ink);oval(g,x,-15,24,11,timber);
    for(const dx of [-10,10]){oval(g,x+dx,-25,13,10,ink);oval(g,x+dx,-25,11,8,gold);box(g,x+dx-5,-31,3,6,paper)}
    box(g,x-26,-19,52,5,light);
    for(let j=0;j<3;j++)box(g,x-6+j*6+Math.sin(t*2+j)*2,-39-(t*12+j*6)%15,3,7,paper);
   }
  }
 }
 function cart(g,art,step,t){
  const active=art==='signal',left=active?13:134;
  arch(g,240,-22,39,68);
  plank(g,left,-41,284-left,16);plank(g,194,-101,92,12);
  box(g,217,-82,46,30,ink);box(g,220,-79,40,24,step===3?gold:'#365568');
  for(const x of [left+16,253]){
   oval(g,x,-18,19,19,ink);oval(g,x,-18,16,16,light);oval(g,x,-18,13,13,'#482430');
   box(g,x-1,-32,3,28,light);box(g,x-14,-19,28,3,light);oval(g,x,-18,6,6,gold);
  }
  if(active){
   for(const x of [0,240]){
    if(!x)plank(g,-4,-89,9,78);
    const wave=(step===3||!x&&step||x&&step===2)?4:1;
    for(let j=0;j<14;j++){
     const y=-83+wave*Math.sin(t*5-j*.4);
     box(g,x+j*3,y,4,9,ink);box(g,x+j*3,y+1,4,5,x?aqua:gold);
    }
   }
   if(step>=2)glint(g,223,-68,1);
   if(step===3)glint(g,258,-68,1);
  }else{
   for(let i=0;i<4;i++)plank(g,-27,-12-i*8,54,10);
   box(g,-22,-36,44,5,teal);box(g,-22,-36,38,2,aqua);
   for(const x of [-22,13])plank(g,x,-73,8,38);
   plank(g,-30,-80,60,10);
   box(g,-2,-70,3,17,paper);pot(g,0,-23,blue);pot(g,120,0,'#a0533a');
   for(let i=0;i<4;i++)box(g,115+i*3+Math.sin(t+i)*2,-36-(t*12+i*5)%19,2,6,white);
   if(step===3)for(let i=0;i<3;i++)pot(g,193+i*28,-38,blue);
  }
 }
 function guard(g,art,step,t){
  for(const x of [0,120,240]){
   plank(g,x-5,-72,10,72);plank(g,x-28,-80,56,48);
   box(g,x-19,-74,38,35,paper);box(g,x-14,-68,28,2,timber);box(g,x-14,-62,21,2,timber);
   if(art==='names'){
    const half=x===240?1:-1;
    box(g,x,-54,half>0?10:2,3,teal);box(g,x-1,-58,2,12,teal);
    if(half<0)box(g,x-10,-54,10,3,teal);
    if(step===3&&x===120)glint(g,x,-52,2,'#d78c14');
   }else{
    oval(g,x,-52,9,9,red);box(g,x-4,-55,8,7,paper);
    if(x!==240)for(let j=0;j<4;j++)box(g,x+6-j*2,-61+j*3,3,5,timber);
    if(step===3||x===0&&step===2){
     plank(g,x-12,-92,24,13);
     for(let j=0;j<4;j++){
      const h=8+Math.sin(t*7+x+j*2)*4+(j===2?6:0);
      box(g,x-9+j*5,-93-h,5,h+3,'#ec5629');box(g,x-9+j*5,-94-h*.65,5,h*.65+2,gold);
     }
    }
   }
  }
 }
 function door(g,art,step,t){
  arch(g,0,0,34,88);box(g,-4,-91,6,82,'#553239');
  box(g,11,-45,10,9,ink);box(g,13,-44,6,6,gold);
  if(step===3)box(g,-2,-87,5,78,paper);
  if(art==='shoes'){
   if(!step)glint(g,0,-84);
   if(step>0)for(const x of [120,240]){
    const size=x===120?6:9;
    for(const dir of [-1,1]){
     const off=x+dir*(size+1);
     oval(g,off,-14,size,size+4,'#533a47');oval(g,off,-14,size-2,size+2,x===240?gold:light);
     box(g,off-3,-18,6,7,paper);
    }
   }
   for(const x of [-11,11]){
    oval(g,x,-10,10,9,ink);oval(g,x,-11,8,7,'#db7041');box(g,x-7,-8,14,3,paper);
   }
  }else{
   arch(g,120,0,24,68);box(g,103,-68,34,43,ink);box(g,106,-65,28,37,step>=2?gold:'#32748a');
   box(g,118,-66,4,38,timber);box(g,106,-49,29,4,timber);
   if(step)for(let i=0;i<3;i++){
    const dx=(t*38+i*34)%102,x=step===1?10+dx:115-dx;
    box(g,x,-42-Math.sin(dx/33)*14,4,6+(i%2)*4,paper);
   }
   if(step===3)for(let i=0;i<6;i++)oval(g,150+i*18,-8-(i%2)*6,5,3,paper);
  }
 }
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const paint=[river,street,cart,guard,door];
 function draw(g,t,mark){
  const f=here();if(f?.stage!==0)return;
  const c=f.chapter+1,visit=local(c);
  if(visit?!visit.late&&!page().books[c].openedRoad:!help(c))return;
  const {r,step}=branch(c);
  if(reduced.matches||!Number.isFinite(t))t=0;
  g.save();g.translate(posts[0],GROUND);
  for(let i=0;i<3;i++)oval(g,i*120,-2,26,4,'#1a193547');
  if(r)paint[c-1](g,r.art,step,t);
  else{
   plank(g,-5,-74,10,74);plank(g,-29,-86,58,44);
   box(g,-22,-80,44,30,paper);
   for(let i=0;i<10;i++){box(g,-21+i*2,-79+i,3,2,light);box(g,18-i*2,-79+i,3,2,light)}
   oval(g,0,-66,6,6,red);glint(g,0,-66,1,gold);
  }
  if(visit&&!visit.done){
   const u=visit.x-posts[0];
   for(let j=0;j<3;j++)glint(g,u+(j-1)*18,-112-(j%2)*11+3*Math.sin(t*4+j),1,j%2?gold:aqua);
  }
  g.restore();
  if(!visit||visit.done||Story.paused||window.leafLoading||typeof mark!=='function')return;
  mark(visit.x,GROUND-174,(near(visit.x)?key()+' · ':'')+visit.hint+(r?'  '+(step+1)+'/3':''));
 }
 return Object.freeze({debugTitles:c=>stories[c-1]?.map(r=>r.title),info:c=>info(c),pending,help,talk,draw});
})();
