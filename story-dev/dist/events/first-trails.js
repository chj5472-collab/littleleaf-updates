'use strict';
// First hunt of each district. The hunt receipt, XP, traversal and saved
// dialogue cursor continue to belong to JobChapters and Trek.
window.LeafFirstTrails=(()=>{
 const scenes=new Map();
 const actions={take:'lift',put:'place',look:'talk',aid:'rescue',leap:'jump',drop:'down',east:'cross',west:'back',hit:'strike',beat:'strike'};
 function scene(key,npc,title,hint,intro,...routes){
  const icons=new Map();
  const branches=routes.map(([arrival,lead,recall,ending,...rows])=>{
   const steps=rows.map(([at,verb,object,code,label,...lines])=>{
    if(icons.has(object)&&icons.get(object)!==code)throw Error('다른 소품 그림 '+object);
    icons.set(object,code);
    return {at,object,label,lines,action:actions[verb],pulse:verb==='beat',carry:verb==='take'?object:undefined};
   });
   return {arrival,lead:[lead],recall,brief:'@'+recall,ending:[ending],steps};
  });
  scenes.set(key,{key,npc,title,hint,icons,branches});
  LeafTrek.register(key,1,{trail:true,npc,title,intro,legacy:[routes[0][1]],routes:branches});
 }
 const jobFor=key=>Object.keys(LeafJobChapters.paths).find(job=>LeafJobChapters.paths[job].includes(key));
 function signal(key,book){
  const id=book?.trailSkill;
  if(!scenes.has(key)||typeof id!=='string'||typeof JOBS==='undefined'||!JOBS[jobFor(key)]?.skills?.includes(id)||JOB_SKILLS[id]?.type!=='active')return;
  return id;
 }
 function start(id){
  if(!started||p.hp<=0||p.secondJob||menuOpen||Story.paused||window.leafLoading||
     !Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0||!p.jobSkills?.[id]||
     JOB_SKILLS[id]?.type!=='active'||!JOBS[p.job]?.skills?.includes(id)||jobCooldowns[id]>0)return;
  const map=MAPS[p.map],j=map?.journey;
  if(!j?.hunt||j.i!==1||j.job!==p.job||!scenes.has(j.key))return;
  const journal=p.story?.journal,book=journal?.pilgrimage?.[j.key];
  if(book?.step!==1||book.trek||signal(j.key,book))return;
  const q=LeafJobChapters.active()?.current();
  if(q?.id!=='vow:'+j.key+':1'||q.map!==map.storyId||q.kind!=='kill'||!(book.count<q.total))return;
  if(!mobs.some(m=>m.alive&&m.road&&!m.roadBoss&&m.roadSlot===activeCharacterSlot&&m.roadMap===map.storyId&&m.source===j.key&&
   Math.abs(p.x-m.x)<650&&Math.abs(p.y-m.y)<260))return;
  return {key:j.key,actor:p,slot:activeCharacterSlot,map,book,journal,id,roster:mobs};
 }
 function found(e){
  const {actor,id,slot,map,book,journal,key,roster}=e;
  if(p!==actor||p.hp<=0||p.secondJob||activeCharacterSlot!==slot||MAPS[p.map]!==map||roster!==mobs||
     p.story?.journal!==journal||journal.pilgrimage?.[key]!==book||book.step!==1||book.trek||signal(key,book)||
     !started||window.leafLoading||menuOpen||Story.paused||!p.jobSkills[id])return;
  const old=book.trailSkill;
  book.trailSkill=id;
  let ok=false;
  try{ok=save()===true}catch{}
  if(!ok){
   if(old===undefined)delete book.trailSkill;else book.trailSkill=old;
   msg('기술로 찾은 흔적을 저장하지 못했어요. 다시 시도해 주세요.');return;
  }
  leafSound.play('portal');hud();msg(scenes.get(key).title+' · '+JOB_SKILLS[id].name+'에 숨은 흔적이 드러났어요.');
 }
 function record(key,book){
  const r=book?.trek;
  if(!scenes.has(key)||book?.step!==1||!r||r.v!==1||!(r.pick===0||r.pick===1)||r.reply||
     !(r.short||r.help||r.step===scenes.get(key).branches[r.pick].steps.length))return;
  const j=p.story.journal;
  if(j.firstTrails?.[key])return;
  const skill=signal(key,book);
  j.firstTrails={...j.firstTrails,[key]:{pick:r.pick,...(skill?{skill}:{}),direct:!r.short&&!r.help}};
 }
 function recall(key,hero=p){
  const pick=hero.story?.journal?.firstTrails?.[key]?.pick;
  if(pick===0||pick===1)return scenes.get(key)?.branches[pick].recall;
 }
 function describe(q,done,row){
  if(!q?.id?.startsWith('vow:')||!q.id.endsWith(':1'))return;
  const key=q.id.split(':')[1],scene=scenes.get(key);if(!scene)return;
  if(done){
   const echo=recall(key);if(echo)row.description+='\n'+scene.title+' · '+echo;
   return;
  }
  const skill=signal(key,p.story?.journal?.pilgrimage?.[key]);
  if(skill)row.description+='\n'+JOB_SKILLS[skill].name+' · 흔적 발견. 토벌을 마치고 '+scene.npc+' 만나기';
  else if(row.status==='active')row.description+='\n가까운 적이 있을 때 직업 액티브를 쓰면 다른 단서가 드러나요. 기본 공격으로도 계속 진행할 수 있어요.';
 }
 const code=(key,name)=>scenes.get(key)?.icons.get(name);
 const clue=key=>scenes.get(key)?.hint;
 scene('stillwater','뱃사공 매화','빈 배 한 척','등불 나루에서 적이 가까워지면 배운 마법을 써 봐요. 물에는 빛을 받아야만 읽히는 글씨도 있거든요.',
  ['배 한 척을 못 대고 있어. 나루에서 밧줄을 받아 줄 녀석이 안 보여.','@저쪽 배에 누가 서 있는데요?','또 저 녀석이 배 위에 있네. 쌍둥이라서 누가 누구랑 자릴 바꿨는지 모르겠다니까.'],
  ['저기 줄이 나뭇가지에 걸렸다.','@제가 높은 데 올라가서 풀게요. 배가 돌기 전에 줄을 잡아 주세요.','쌍둥이가 줄 하나를 양쪽에서 잡고 배를 댔어요.','얼굴은 같아도 줄을 감는 손은 반대네. 내일은 구별하겠어.',
   ['L','hit','걸린 밧줄',312,'걸린 밧줄 풀기','@풀렸어요! 잠깐, 저 줄 끝에 뭐가 매달렸어요.'],
   ['C','take','놋고리',203,'놋고리 건지기','줄을 감을 때 쓰는 거야. 반대편에 끼우면 돼.'],
   ['R','put','말뚝',207,'말뚝에 고리 걸기','@배 위의 아이가 잡았어요. 한쪽에서만 당기면 배가 돌 텐데……'],
   ['E','aid','작은 손',508,'동생과 함께 당기기','@동생은 여기 있었구나! 하나, 둘, 당겨!']],
  ['물밑에서 글씨가 빛나는군. 저 꼬마들이 배 이름을 바꿨나?','@한 글자씩 떠올라요. 불빛이 닿는 동안 읽어 볼게요.','물밑에 적힌 두 이름을 다 부르자 쌍둥이가 서로 대답했어요.','한 녀석만 부르면 둘 다 대답하는 통에 내가 늘 속았거든. 오늘은 이름값 좀 하네.',
   ['W','take','물가의 등불',0,'나루 등불 들기','등잔을 앞으로 너무 기울이면 심지가 젖어.'],
   ['L','put','유리 받침',3,'유리 받침에 비추기','@불빛이 물을 타고 건너갔어요. 누가 저기 손가락으로 글씨를 쓰고 있어요.'],
   ['R','beat','물거울',4,'밝아진 물거울 두드리기','@배가 아니라 사람 이름이에요. 형하고 동생 이름.'],
   ['C','look','두 이름',608,'두 아이의 이름 불러 보기','어라? 형은 동생 쪽으로, 동생은 형 쪽으로 손을 흔드네.']]);
 scene('wordfall','과수지기 다래','엄마 몫의 한 조각','과수원에서 싸우다 마법을 쓰면 과일 그림자를 살펴봐요. 어제는 그림자 하나가 혼자 굴러갔어요.',
  ['혹시 사과 반쪽 못 봤니?','@사과라면 저기 나무에 가득한데요.','매일 반쪽씩 놓고 가는 아이가 있어. 요새는 꼭지가 아래로 가게 놔두더라.'],
  ['오늘은 꼭지만 남았구나.','@바닥에 난 자국을 따라가 볼게요.','꼭지가 아래로 간 사과는 새에게 남겨 둔 몫이었어요.','아, 그럼 내가 그동안 새 밥을 먹었잖아. 오늘은 두 쪽 다 놓고 가야겠네.',
   ['W','east','바퀴 자국',110,'오른쪽으로 자국 따라가기','@손수레 바퀴에 과즙이 묻었어요.'],
   ['C','take','사과 한쪽',8,'바퀴 밑에서 사과 꺼내기','옆에 쪼아 먹은 흔적 좀 봐. 부리가 작은 녀석일 텐데.'],
   ['R','put','빈 둥지',209,'둥지에 사과 놓기','@저 뒤에도 한 마리 더 있어요. 날갯짓 소리가 들려요.'],
   ['L','aid','작은 새',204,'솔가지 치워 주기','@안 먹고 물고 가네요. 둥지에 있는 새한테요.']],
  ['저 까만 글씨들, 우리 애가 편지에 쓰던 글씨인데.','@과일 아래 생긴 그늘을 이어 읽어 봐요.','아이가 오늘은 어머니께 사과를 직접 드렸어요. 편지는 제가 접었고요.','사과를 반으로 가르면 저 아이가 항상 큰 쪽을 엄마한테 밀어 줘. 오늘도 그러네.',
   ['L','take','돋보기',4,'나뭇가지에서 렌즈 꺼내기','@한쪽에 잼이 묻었어요. 여기만 글씨가 더 크게 보여요.'],
   ['W','put','과일 상자',405,'렌즈로 그늘을 한데 모으기','이건 주소 같은데? 이 집은 길 건너 한 채뿐이야.'],
   ['C','leap','낮은 가지',212,'가지 아래에서 뛰어오르기','@바람에 말라붙었던 종이가 떨어졌어요. 끝에 사과 그림도 있고요.'],
   ['R','look','반 접은 카드',305,'받는 사람 확인하기','오늘이 그 집 어머니 생일이네. 저기 오신다.']]);
 scene('unbound','식자공 잉','빈칸의 주인','근처에 적이 있을 때 주문을 써 봐요. 사라진 종이 한 장 정도는 마력에 묻어 나올지도 몰라요.',
  ['첫 장에 늘 손을 대고 책을 닫는 손님이 있었어요.','@읽지는 않고요?','문자가 손끝에 닳아서 둥글어졌어요. 그 장이 어제 없어졌고요.'],
  ['책에서 가느다란 실이 풀려 나왔어요.','@끝을 찾아 볼게요. 당기면 남은 장까지 빠질 것 같아요.','실을 다시 꿰면서 손끝으로 읽는 책이 있다는 걸 알았어요.','한 줄 읽는 동안 손님이 세 번 웃으셨어요. 저까지 간지럽더라고요.',
   ['R','take','나무 실패',106,'풀린 실 감기','@매듭마다 간격이 달라요.'],
   ['C','put','책등',214,'빠진 첫 장의 자리에 꿰기','이 손님이 지나간 길도 이렇게 묶어 뒀어요. 쭉 가다 돌면 두 매듭.'],
   ['W','east','발자국',110,'오른쪽으로 두 매듭 지나기','@어? 점자처럼 손바닥에 문장이 남아요.'],
   ['L','look','돋은 활자',6,'첫 줄을 손끝으로 읽기','창 밑에 아주 큰 해바라기가 핀 집. 손님이 어릴 때 살던 집이래요.']],
  ['당신 옷소매에 뭔가 붙었어요. 글씨가 소맷단을 따라 계속 달려요!','@넘어가기 전에 흰 종이에 옮겨야겠어요.','제가 소매에 묻혀 온 문장이 누군가의 첫 장이었어요.','빈칸이 이렇게 넉넉하니 이제 뒷일은 손님이 쓰면 되겠어요.',
   ['C','take','빈 종이',100,'종이 한 장 받기','풀을 칠하면 글자까지 붙을 거예요. 글자에 풀을 칠하진 말고요!'],
   ['L','put','마른 인쇄판',602,'빈 종이를 판에 걸기','@글씨가 달려오는 쪽으로 소매를 말아 볼게요.'],
   ['W','beat','붉은 별',102,'별이 빛날 때 눌러 찍기','@첫 장 맨 뒤에 마침표가 없네요.'],
   ['R','look','책등 안감',303,'안감 속 다음 장 열기','음, 뒷장에는 첫 장을 읽은 날짜만 빼곡히 적혀 있어요.']]);
 scene('vowelspring','교관 세라','나를 부르는 쪽','들숨 정원에서 적을 만날 때 주문을 외워 봐. 주문이 끝나고 딱 한 번, 남의 목소리가 비는 순간이 있어.',
  ['지금 뒤에서 네 이름을 불렀지?','@선생님이 부르신 줄 알았어요.','나는 지금 네 앞에 있잖니.'],
  ['뒤돌아보지는 마. 네 발끝부터 확인해 보렴.','@풀잎들이 제가 걷던 방향을 가리키고 있어요.','돌아오는 발자국 소리가 제 것과 달랐어요. 작은 신발 한 짝을 찾았거든요.','발자국 하나를 지우지 않고 뒀더니 길이 두 개가 됐구나.',
   ['R','west','마른 풀잎',212,'왼쪽으로 풀잎 스치기','@잎이 제 뒤에서 일어서네요. 또 누가 온다는 듯이.'],
   ['C','take','작은 신발',600,'짝이 없는 신발 줍기','어떤 아이라도 왼발만 벗고 뛰면 그만큼 발소리가 작아지겠지.'],
   ['L','put','징검돌',408,'돌 위에 신발 올리기','@신발을 누가 가져갔어요. 방금까진 그림자밖에 없었는데.'],
   ['W','look','풀밭의 자국',110,'나란한 발자국 살피기','두 발로 걷는 소리가 나지? 이제야 저 아이도 자기 소릴 내는구나.']],
  ['네가 쓴 마법 소리는 사라졌는데 끝음만 계속 들리는구나.','@제가 그만두는 순간 누가 제 소리를 받아 가요.','끝까지 부르지 않은 노래를 다른 아이가 이어 줬어요.','다 같이 한 소리를 내야 했다면 저렇게 예쁜 화음은 못 들었겠구나.',
   ['W','hit','갈대관',14,'막힌 갈대관 깨우기','@여기서 첫 음이 났어요. 다음은 저 위예요.'],
   ['L','take','작은 종',1,'두 번째 음을 종에 담기','이걸 들고 움직이면 네 걸음에 맞춰 울릴 거야.'],
   ['R','put','악보대',315,'악보 옆에 종 걸기','@마지막 한 음은 적혀 있지 않아요.'],
   ['C','look','부르는 잎',611,'잎을 손으로 감싸기','가만히 들어 보렴. 이제 누가 자기 목소리로 따라 부르는구나.']]);
 return Object.freeze({start,found,signal,describe,code,record,clue,recall});
})();
