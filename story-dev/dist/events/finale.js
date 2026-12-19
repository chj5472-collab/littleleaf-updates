'use strict';
// One character closes one route. The other three accounts arrive as letters.
window.LeafFinale=(()=>{
 const id='main:leaf-veins',title='네 갈래의 잎맥';
 const routes={
  dawnwall:{job:'warrior',clue:'watch_badge',name:'전사',item:'동문의 당번표',
   ending:'스물다섯 번째 침상',color:'#ffbc72',
   a:'렌이 빈 수레를 끌고 돌아왔다. 마지막 한 사람까지 건넜다는 뜻이다. 나는 그 소리를 자장가 삼아 잠들었다.',
   b:'로하가 내 등을 두 번 두드렸다. 이번엔 나도 두 번 두드려 주었다. 우리 둘 다 돌아왔다.',
   line:'다음 날 아침, 브란의 당번표가 베개 밑에 찍혀 있었다. 뒤집힌 글씨 사이로 작은 문 하나가 보였다.',
   report:'동문의 빗장에서 낸 탁본이다. 이 문양이 새겨지던 밤, 성문이 안에서 잠겼다. 구조대가 한 발도 나가지 못했지.',
   answer:'한쪽 손잡이는 제가 잡을게요. 레온, 이번엔 같이 열어요.'},
  vowelspring:{job:'mage',clue:'signed_letter',name:'마법사',item:'서명한 편지',
   ending:'답장이 도착한 아침',color:'#94d9ff',
   a:'묵이 내게도 봉투를 두 겹 씌워 주었다. 겉봉엔 내가 고른 이름이, 안쪽엔 레온의 삐뚤빼뚤한 글씨가 있었다.',
   b:'내가 남긴 빈 종이 위에 레온이 답장을 써 왔다. 「좋은 아침이다.」 짧은 주문인데도 한참 웃음이 났다.',
   line:'편지를 빛에 비추자 낯선 필체가 떠올랐다. 누군가 오래전에 지워 버린 마을 이름이었다.',
   report:'첫숨의 샘에 맡긴 편지엔 지워진 이름도 남는다. 불이 나기 전날, 왕도 명부에서 햇살잎 마을이 통째로 지워졌다.',
   answer:'없어진 이름을 제가 다시 쓸게요. 첫 줄은 엘리나 아주머니의 이름으로요.'},
  nightpine:{job:'archer',clue:'plain_feather',name:'궁수',item:'무늬 없는 깃',
   ending:'지도 밖의 저녁',color:'#97ebbc',
   a:'파도가 끊기는 작은 물가에 배를 매었다. 저녁을 먹는 동안 해솔이 망을 봐 주겠다고 했다. 그 애 몫도 한 그릇 덜어 두었다.',
   b:'솔향이 옷깃에 남아 있었다. 레온이 섬의 위치를 묻는 대신 내 그릇에 수프를 한 국자 더 떠 주었다.',
   line:'리안의 깃을 식탁 위에 내려놓았다. 무늬가 없던 깃에 까만 선이 번지더니, 내 손으로 그린 집 앞에서 멎었다.',
   report:'칼루의 항로도에 깃을 대자 숨겨 둔 항로가 나타났다. 불씨를 실은 배가 향한 곳은 햇살잎 마을의 나루였다.',
   answer:'그 사람을 찾을 수 있어요. 저들이 지운 길을 저는 아직 기억하니까요.'},
  openhand:{job:'fighter',clue:'clay_pair',name:'격투가',item:'한 쌍의 흙단추',
   ending:'첫 수업',color:'#ffa49a',
   a:'아루가 내 무릎을 두 번 두드렸다. 교대 신호다. 이번엔 아루가 흙을 빚고 내가 옆에 앉아 쉬었다.',
   b:'내가 손을 펴자 아루도 흙을 내려놓았다. 잠시 후 두 손바닥에 똑같이 생긴 작은 꽃이 하나씩 피었다.',
   line:'단추 두 개를 포개자 손바닥이 울렸다. 지하의 큰북이 멎고도 남아 있던 장단이었다.',
   report:'수련원에서 보내온 장단을 들어 봐라. 그날 마을의 경종도 이 박자로 세 번 울리고 멎었다. 누가 멀리서 종을 멈춘 거야.',
   answer:'다시 경종이 멎으면 제가 집집마다 문을 두드릴게요. 다들 나올 때까지요.'}
 };
 const keys=Object.keys(routes);
 const award=()=>({coins:100,xp:0,items:[]});
 function route(api=window.LeafJobChapters?.active()){
  const r=routes[api?.key];
  if(!r||p.job!==r.job||p.secondJob||p.level<30||!p.story?.[api.key]?.items?.[r.clue]||!api.completed())return;
  return api.key;
 }
 function objective(api){
  const key=route(api);
  if(!key||p.story.history?.[id])return;
  return {id,title,kind:'talk',map:key,who:'leon',target:'leon',total:1,label:'마을 중앙에서 레온과 검은 잎 살펴보기'};
 }
 function log(api){
  const key=route(api);if(!key)return;
  const map=MAPS.findIndex(m=>m.storyId===key),receipt=p.story.history[id];
  if(map<0)return;
  const done=!!receipt;
  return {id,title,type:'main',level:30,npc:'레온',npcId:'leon',targetNpcId:'leon',map,region:MAPS[map].name,
   description:done?'검은 잎에 남은 명령을 확인했다. 다음 목적지는 왕도 지하 서고다.':'레온이 세 통의 전갈을 가져왔다. '+routes[key].item+'에 남은 흔적과 대조하자.',
   objectives:[{label:'레온과 함께 검은 잎의 기억 읽기',count:done?1:0,total:1}],
   reward:receipt||award(),claimed:done,status:done?'completed':'active'};
 }
 function pages(key,decision){
  const r=routes[key];
  return [
   ['dusk',r.ending,r[decision==='b'?'b':'a']],
   ['seal','모험가',r.line],
   ['seal','레온','네가 가진 '+r.item+'… 이 무늬를 봐라. 오늘 다른 세 곳에서 전갈이 왔다. 봉인에 전부 같은 자국이 있어.'],
   ['trace','레온','햇살잎 마을에서 주운 검은 잎을 펼쳐 보렴. 네 단서와 세 통의 전갈을 잎맥에 하나씩 맞춰 보자.'],
   ['fire','모험가','잎맥이 이어졌어요. 이건 우리 마을 지도예요. 저기 별꽃이 핀 언덕, 저 골목 끝에… 아주머니 집이 있어요.'],
   ['fire','레온','이 잎에선 누구든 가장 그리운 곳으로 돌아가는 길을 볼 수 있다. 그런데 누군가 잎을 검게 물들여, 그 길을 통째로 빼내고 있어.'],
   ['shade','잎에 남은 목소리','동문을 걸어라. 명부에서 이름을 지우고, 세 번째 종이 울리면 배에서 불씨를 내려라.'],
   ['shade','왕실 기록관 모르반','햇살잎 마을을 태워라. 집으로 달려가는 사람들이 마지막 샛길까지 잎에 새길 것이다. 잎은 내 서고로 가져와라.'],
   ['shade','레온','모르반… 저 인장을 내가 직접 건네줬다. 전쟁 때 흩어진 가족들을 찾아 주겠다고 했었지.'],
   ['star','모험가','그날 제가 달려간 길도 여기 있네요. 그런데 집에서 언덕으로 올라오는 길이 또 하나 있어요.'],
   ['star','엘리나의 기억','얘야, 별꽃은 그만 꺾어도 돼. 어두워지잖니. 거기서 기다리렴. 내가 데리러 갈게.'],
   ['star','모험가','아주머니도 저를 찾아오고 계셨구나. 그날 우리, 서로를 향해 뛰고 있었어요.'],
   ['dawn','레온','다음 장부에 적힌 곳은 바람결 마을이다. 왕도 지하 서고에 원본이 있어. 그걸 찾아야 다음 불을 막을 수 있다.'],
   ['dawn','모험가',r.answer],
   ['end','제3장　·　불이 닿기 전에','왕도 지하 서고의 문양을 수첩에 옮겼다. 그 옆에, 집으로 돌아오는 길도 그렸다.']
  ];
 }
 let session;
 function replayHere(){
  return !!p.story?.history?.[id]&&MAPS[p.map]?.journey?.i===0&&MAPS[p.map].storyId===route();
 }
 function open(){
  if(session||!started||window.leafLoading||Story.paused||menuOpen||!(p.hp>0))return false;
  const key=route(),map=MAPS[p.map];
  if(!key||map?.storyId!==key||Math.abs(p.x-map.width/2)>150||Math.abs(p.y-GROUND)>=20)return false;
  const actor=p,slot=activeCharacterSlot,replay=!!p.story.history[id],r=routes[key];
  const scenes=pages(key,p.story[key].decision),last=scenes.length-1;
  const old=p.story.finale30;
  let page=0,mask=0,detail=-1;
  if(!replay&&old?.key===key&&Number.isInteger(old.page)&&old.page>=0&&old.page<=last){
   mask=old.mask&15;page=mask===15?old.page:Math.min(3,old.page);
  }
  const valid=()=>session===view&&p===actor&&activeCharacterSlot===slot&&MAPS[p.map]===map&&
   p.hp>0&&started&&!menuOpen&&!window.leafLoading&&p.job===r.job&&!p.secondJob&&!!p.story?.history?.[id]===replay;
  function close(){
   if(session!==view)return;
   session=null;view.close();Story.paused=false;clearHeldInputs();$('world').focus();hud();
  }
  function paint(){
   const [art,who,line]=scenes[page];
   view.show({page,last,art,who,line,detail,mask,r,replay,key,keys,routes});
  }
  function act(action){
   if(session!==view)return;
   if(action==='exit'||!valid()||route()!==key)return close();
   if(action==='back'&&page>0){page--;detail=-1}
   else if(page===3&&Number.isInteger(action)&&action>=0&&action<4){detail=action;mask|=1<<action}
   else if(action==='next'&&(page!==3||mask===15)){
    if(page===last){
     if(replay)return close();
     const reward=award();
     p.story.history[id]=reward;
     p.story.finale30={key,chapter:3,destination:'royal_archive',villain:'morvan'};
     p.coins=(p.coins||0)+reward.coins;save();close();leafSound.play('questDone');
     msg('네 갈래의 잎맥 완료 · 코인 +'+reward.coins);return;
    }
    page++;detail=-1;
   }else return;
   if(!replay){p.story.finale30={key,page,mask};save()}
   paint();
  }
  const view=LeafFinaleView.create(act,valid);
  session=view;Story.paused=true;clearHeldInputs();paint();return true;
 }
 return Object.freeze({objective,log,open,replayHere});
})();
