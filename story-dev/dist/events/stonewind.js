'use strict';
// The room is already playable. The expedition is opt-in after the field team binds all locations.
window.LeafStonewind=(()=>{
 const room='mentor_warrior',town='stonewind',pass='sw_pass',gate='sw_gate',drift='sw_drift',
  vein='sw_vein',fork='sw_fork',core='sw_core';
 const places={[room]:'전사 교관실',[town]:'돌바람 마을',[pass]:'바람고개',[gate]:'운반차 선로',
  [drift]:'메아리 갱도',[vein]:'검은 광맥',[fork]:'갈림갱',[core]:'수호자의 심장부'};
 const people={bran:'브란',lia:'리아',hagen:'경비대장 하겐',nora:'의무관 노라',otto:'기관사 오토',
  finn:'광부 핀',maren:'기록관 마렌',tomas:'토마스',hero:'모험가'};
 const enemies={boar:'바위멧돼지',mite:'철니진드기',bat:'메아리박쥐',mole:'굴착두더지',
  shard:'검은수정게',guard:'고장 난 파수병',gramor:'그라모르'};
 const rows=[];
 function add(level,title,map,who,kind,target,total,label,xp,coins,text,item='',potions=0){
  const id='stonewind:'+String(rows.length+1).padStart(2,'0');
  rows.push({id,level,title,map,who,kind,target,total,label,reward:{xp,coins,potions,items:item?[item]:[]},
   lines:text.split('|').map(line=>{const [speaker,...rest]=line.split('>');return [people[speaker]||speaker,rest.join('>')]})});
 }
 add(10,'검을 드는 이유',room,'bran','talk','bran',1,'브란과 검을 드는 이유에 대해 이야기하기',0,0,
 'bran>네가 검을 드는 이유는 뭐냐?|hero>복수하려고요. 엘리나 아주머니를 죽인 놈들을 찾을 거예요.|bran>…그래. 나도 한때 그 대답밖에 몰랐다.|bran>이 칼등의 흠집이 보이냐? 무너지는 갱목을 받쳤을 때 생긴 거다. 그날 광부 여섯이 내 등 뒤로 기어 나왔지.|hero>검이 부러질 수도 있었잖아요.|bran>그래서 두 손으로 잡았다. 너라면 어쩔지, 돌아오면 들려다오.');
 add(11,'한 짝 남은 장갑',town,'lia','talk','lia',1,'우편함 옆 리아에게 말 걸기',35,6,
 'lia>모험가님, 손 좀 펴 보세요. …아빠 손이 훨씬 크네.|hero>그 장갑, 한 짝뿐이니?|lia>나머지는 아빠가 끼고 있어요. 저녁에 기워 준다고 했는데, 벌써 아침이에요.','left_glove');
 add(11,'빈칸 셋',town,'hagen','talk','hagen',1,'경비대장과 야간 근무표 확인하기',35,6,
 'hagen>핀, 토마스, 그리고 교대조 한 명. 셋 다 퇴근 도장이 비었어.|hero>토마스가 리아의 아버지죠? 제가 가 볼게요.|hagen>바람고개부터 뚫어 줘. 구조대 수레가 거기 묶였거든.');
 add(11,'길을 비켜 줘',pass,'hagen','kill','boar',12,'바위멧돼지 처치',75,12,
 'hagen>멧돼지들이 산에서 내려왔다. 죄다 뭔가에 쫓기는 눈이야.|hero>등에 묻은 이 가루… 잿빛이 아니야. 새까매.');
 add(11,'돌아오는 길',pass,'hero','inspect','ribbon',3,'갈림길 세 곳에 구조대 리본 묶기',60,10,
 'hero>내가 찾을 때는 쉬웠는데, 반대로 보니 길이 다 똑같네.|hero>이쪽에서도 보이게 한 번 더 묶자.');
 add(11,'멈춘 바퀴',gate,'otto','kill','mite',13,'운반차에 달라붙은 철니진드기 처치',80,13,
 'otto>바퀴에 붙은 놈들 좀 떼 주겠나? 손잡이를 놓으면 수레가 뒤로 밀려!|otto>됐다. 자, 바퀴 밑에 뭔가 끼어 있어.');
 add(11,'세 번의 짧은 소리',gate,'otto','inspect','pick',1,'부러진 곡괭이 손잡이 조사하기',65,10,
 'otto>손잡이에 금이 세 줄이지? 토마스 물건이야. 길을 잃으면 쇠관을 세 번 치라고 늘 말했지.|hero>잠깐만요. 방금… 세 번 들렸어요.','pick_handle',2);
 add(12,'소리를 삼키는 날개',drift,'hero','kill','bat',14,'메아리박쥐 처치',75,13,
 'hero>날갯소리에 묻혀 버렸어. 잠깐만 조용해지면 방향을 알 수 있을 텐데.|핀의 목소리>이쪽… 여기야!');
 add(12,'벽 너머의 대답',drift,'hero','inspect','pipe',3,'서로 다른 쇠관 세 곳을 두드리기',55,9,
 'hero>하나, 둘, 셋. …아래쪽 관에서만 대답이 돌아왔어.');
 add(12,'살아 있는 사람',drift,'finn','talk','finn',1,'아래쪽 발판에서 핀 구조하기',45,8,
 'finn>먼저 나간 친구가 있어. 위쪽 비상구로 보냈어.|hero>토마스 씨는요?|finn>안쪽 문을 받치고 계셔. 저 안개를 마시더니 수호자가 우리를 공격했어!');
 add(12,'들것이 지나갈 자리',drift,'nora','kill','mole',16,'구조로에 나타난 굴착두더지 처치',80,14,
 'nora>발밑이 자꾸 꺼져. 저 굴착두더지들을 멀리 몰아 줘.|nora>이제 들것을 옮길 수 있겠어. 핀은 내게 맡겨.', '',2);
 add(12,'두 사람의 귀환',town,'nora','talk','nora',1,'의무소에서 생존자 확인하기',40,8,
 'nora>핀도, 비상구로 나온 교대조원도 무사해. 이제 한 사람 남았어.|lia>아빠가 제일 늦게 나오는 날은 꼭 누가 다친 날이에요.');
 add(12,'지워진 갱도',town,'maren','inspect','plan',1,'기록관의 옛 도면을 빛에 비추기',55,10,
 'maren>종이 두 장을 겹쳐 붙였네. 등잔에 비춰 볼까?|hero>선로 밑에 길이 하나 더 있어요.|maren>광맥으로 내려가는 정비로야. 이 손잡이가 전환기에 맞을 거야.','old_plan');
 add(13,'광차 아래로',gate,'otto','inspect','lever',1,'부러진 손잡이로 정비로 열기',45,8,
 'otto>자네가 찾은 손잡이, 여기 끼워 봐. 힘껏 젖혀!|hero>찬 바람이 올라와요. 안쪽에 불빛도 보여요.');
 add(13,'빛을 갉는 것들',vein,'hero','kill','shard',17,'검은수정게 처치',80,14,
 'hero>수정을 먹는 건가? …아니, 등껍질 안쪽에서 자라고 있어.');
 add(13,'잎맥의 방향',vein,'hero','inspect','sample',3,'검은 결정 세 곳의 잎맥 비교하기',55,10,
 'hero>전부 같은 쪽으로 뻗었어. 뿌리가 저 벽 너머에 있는 것처럼.|hero>주머니가 뜨거워. 검은 잎새가…!');
 add(13,'불길 속의 뒷모습',vein,'hero','inspect','vision',1,'검은 잎새를 광맥에 가까이 대기',50,9,
 'hero>저 지붕… 우리 집이잖아.|엘리나의 기억>어디 있니? 대답해 줘!|hero>그만… 잠깐, 저 망토. 저 사람이 들고 있는 건 뭐지?|hero>…환영이 사라졌는데 발소리는 계속 들려.');
 add(13,'뒤집힌 명령',fork,'hero','kill','guard',18,'고장 난 파수병 처치',80,15,
 '파수병>침입자… 광부… 제거…|hero>광부를 지키던 것들이 왜…? 저 가슴에도 검은 수정이 박혀 있어.');
 add(13,'아직 따뜻한 단추',fork,'hero','inspect','clasp',1,'북쪽 출구에서 망토 고리 줍기',40,8,
 'hero>새로 뜯긴 자국이야. 저 사람, 멀리 못 갔어.|토마스의 목소리>거기… 누구 없습니까!','clasp',2);
 add(14,'발을 돌리다',fork,'hero','inspect','brace',1,'무너지는 갱목에 검을 받치기',55,10,
 'hero>지금 놓치면 다시는 못 찾을지도 몰라.|엘리나의 기억>우리 착한 아이… 그 따뜻한 마음을 잃지 말아 주렴.|hero>…거기 계세요! 지금 갑니다!');
 add(14,'검 대신 버팀목',fork,'tomas','inspect','strut',3,'버팀목 세 곳 고정하고 검 회수하기',60,10,
 'tomas>왼쪽부터 박아 줘요. 내가 셋을 세면 칼을 빼고!|hero>하나, 둘… 셋!|tomas>살았네. 이 손을 또 쓸 수 있겠어.');
 add(14,'마지막 방어선',fork,'tomas','kill','guard',30,'토마스가 출구를 여는 동안 파수병 처치',95,16,
 'tomas>문을 올리려면 손이 둘 다 필요해요. 뒤를 부탁합니다!|hero>천천히 하세요. 제가 여기 있을게요.', '',3);
 add(14,'수호자의 이름',core,'tomas','inspect','seal',1,'수호자의 가슴과 연결된 봉인석 조사하기',60,12,
 'tomas>이 녀석 이름은 그라모르예요. 갱도가 무너지면 저 큰 손으로 천장을 받쳤죠.|hero>가슴의 검은 수정만 깨 볼게요. 저 문 뒤로 물러나세요.');
 add(14,'타락한 광산의 수호자',core,'hero','kill','gramor',1,'그라모르의 검은 수정 파괴',120,25,
 'hero>금이 갔어! 한 번만 더…!|tomas>엎드려요! 천장이…!|hero>…우릴 감싸고 있어요. 이 손으로.','heart_shard');
 add(14,'장갑 한 켤레',town,'lia','talk','lia',1,'우편함 앞에서 리아에게 장갑 돌려주기',60,12,
 'lia>아빠! 바늘에 실 다 꿰어 놨어. 손 줘 봐.|tomas>우리 리아, 아빠 손이 떨려서 그런데… 네가 좀 기워 줄래?|hero>…다행이다. 이번에는 지킬 수 있었어.');
 add(15,'칼등에 남은 흠집',room,'bran','talk','bran',1,'브란에게 돌아가 검을 보여 주기',0,25,
 'bran>칼등에 흠집이 하나 늘었군. 이제 대답할 수 있겠느냐?|hero>아직도 그 사람을 용서할 수 없어요. 그래도… 저처럼 누군가를 잃는 사람이 또 생기는 건 싫어요.|bran>그 흠집은 갈아내지 마라. 네가 검을 들어 올릴 때마다 보일 테니.|hero>선생님, 이 망토 고리의 문양을 아세요?|bran>…이건 레온에게 직접 보여 줘라. 그 녀석도 한때 이걸 달고 다녔다.');
 const copy=x=>JSON.parse(JSON.stringify(x));
 const seen=new WeakSet();
 let world=null;
 function bind(adapter){
  if(!adapter||typeof adapter.index!=='function'||typeof adapter.near!=='function')return false;
  const ids=Object.keys(places).filter(k=>k!==room).map(k=>adapter.index(k));
  if(new Set(ids).size!==ids.length||ids.some((v,i)=>!Number.isInteger(v)||!MAPS[v]||MAPS[v].storyId!==Object.keys(places)[i+1]))return false;
  world=adapter;return true;
 }
 const index=key=>key===room?ROUTES.warrior:world?.index(key);
 function eligible(){
  return typeof started!=='undefined'&&started&&p?.job==='warrior'&&!p.secondJob&&p.level>=10&&
   p.story?.chapter&&p.story.status==='done'&&p.story.history?.['windhaven:24']&&
   Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&!window.leafLoading&&
   !(typeof StoryTrial!=='undefined'&&StoryTrial.active());
 }
 function state(){
  if(!eligible())return;
  const s=p.story.stonewind??{version:1,index:0,count:0,seen:[],items:{},receipts:{}};
  if(s.version!==1||!Number.isInteger(s.index)||s.index<0||s.index>rows.length||
     !Number.isInteger(s.count)||s.count<0||s.count>(rows[s.index]?.total||0)||
     !Array.isArray(s.seen)||!s.items||!s.receipts||rows.some((q,i)=>!!s.receipts[q.id] !== (i<s.index)))return;
  return s;
 }
 function current(s=state()){
  const q=rows[s?.index];
  if(!q||p.level<q.level)return;
  if(s.index&&(!world||!p.rewards?.[ROUTE_FIELDS.warrior[0]]))return;
  return q;
 }
 function near(q,target){
  return q.map===room?nearbyMentor()==='warrior'&&Math.abs(p.y-GROUND)<20:world.near(q.map,target);
 }
 function action(slot,id){
  const s=state(),q=current(s);
  if(!q||slot!==activeCharacterSlot||id!==q.id||p.map!==index(q.map)||menuOpen||Story.paused||!(p.hp>0))return;
  return {s:copy(s),q};
 }
 function store(s){p.story.stonewind=s;save();hud();return true}
 function record(slot,id,event){
  const ctx=action(slot,id);
  if(!ctx||!event)return false;
  const {q,s}=ctx;
  if(q.kind==='talk'||q.kind!==event.kind||s.count>=q.total)return false;
  if(q.kind==='kill'){
   const m=event.mob;
   if(!m||m.source!=='stonewind'||m.monsterId!==q.target||m.alive!==false||!mobs.includes(m)||seen.has(m))return false;
   seen.add(m);
  }else{
   const keys=Array.from({length:q.total},(_,i)=>q.target+'_'+(i+1));
   if(!keys.includes(event.key)||s.seen.includes(event.key)||!near(q,event.key))return false;
   s.seen.push(event.key);
  }
  s.count++;return store(s);
 }
 // Each report closes a single scene. No auto-claim from a kill, preview or load.
 function finish(slot,id){
  const ctx=action(slot,id);
  if(!ctx)return false;
  const {q,s}=ctx;
  if(q.kind==='talk'?!near(q,q.target):s.count!==q.total)return false;
  const r=q.reward;
  s.receipts[id]=copy(r);
  for(const key of r.items)s.items[key]=1;
  if(q.target==='lever')delete s.items.pick_handle;
  if(q.id==='stonewind:25')delete s.items.left_glove;
  s.count=0;s.seen=[];s.index++;
  p.story.stonewind=s;
  p.coins=(p.coins||0)+r.coins;
  if(r.potions)p.potions=(p.potions||0)+r.potions;
  if(r.xp)gainXP(r.xp);
  return store(s);
 }
 function log(){
  const s=state();if(!s)return [];
  const live=current(s);
  return rows.slice(0,s.index+Number(!!live)).map((q,i)=>{
   const done=i<s.index,count=done?q.total:s.count,map=index(q.map);
   return {id:q.id,type:'job',level:q.level,title:q.title,npc:people[q.who],npcId:q.who,
    description:q.label,map,region:places[q.map],claimed:done,reward:copy(q.reward),
    targetNpcId:q.kind==='talk'?q.target:null,monsterId:q.kind==='kill'?q.target:null,
    objectives:[{label:q.label,count,total:q.total}],status:done?'completed':count===q.total?'ready':'active'};
  });
 }
 return Object.freeze({bind,record,finish,log,atBran:()=>p?.job==='warrior'&&p.map===ROUTES.warrior&&current()?.target==='bran',current:()=>copy(current()||null),
  plan:()=>copy({places,people,enemies,rows})});
})();
