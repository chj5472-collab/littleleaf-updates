'use strict';
const StoryDialogue=(()=>{
 const box=document.createElement('dialog');
 box.id='leaf-dialogue';
 box.setAttribute('aria-labelledby','ld-name');
 box.setAttribute('aria-describedby','ld-line');
 box.innerHTML=`<section class="ld-card">
  <div class="ld-paper"></div><div class="ld-motif"></div>
  <div class="ld-portrait"></div>
  <div class="ld-nameplate"><b id="ld-name"></b></div>
  <p id="ld-line"></p>
  <div class="ld-history"><button type="button" aria-label="이전 대사" title="이전 대사 (Backspace)">‹ 이전</button></div>
  <button type="button" class="ld-next"><kbd>Space</kbd><span>다음</span><i></i></button>
  <div class="ld-choices" hidden><button type="button">수락</button><button type="button">나중에</button></div>
 </section><aside class="ld-brief" hidden><strong></strong><span></span></aside>`;
 document.body.append(box);
 const find=s=>box.querySelector(s),card=find('.ld-card'),portrait=find('.ld-portrait'),name=find('#ld-name'),line=find('#ld-line'),next=find('.ld-next'),choices=find('.ld-choices');
 const buttons=[...choices.children];
 const historyBar=find('.ld-history'),prev=historyBar.querySelector('button'),summary=find('.ld-brief');
 const villagers=['베론','루미','로빈','미아','던컨','레온'];
 const story={
  dream:[
    "일어났니? 자면서 손을 어찌나 꼭 쥐던지.\n무슨 꿈을 꿨니?",
    "@커다란 나무가 있었어요.\n그 나무에서 잎이 한 장 떨어졌는데…",
    "@손에 닿자마자 눈이 떠졌어요.\n분명 쥐고 있었는데, 아무것도 없네요.",
    "어디, 그 손 좀 펴 볼래?\n자, 이번엔 두 손으로 받아.",
    "@…어? 빵이다.",
    "끝에 바삭한 데는 네 거야. 내가 떼어 뒀지.\n천천히 먹고 마을로 나오렴."
  ],
  meal:[
    "잠깐, 이리 와 봐. 머리에 아직도 풀잎이 있네.",
    "@아까도 떼 주셨잖아요.\n…또 머리 쓰다듬으려고 그러시죠?",
    "들켰네. 어릴 땐 이러면 금방 잠들더니.",
    "@지금도 조금 졸려요.",
    "어이쿠, 얼른 심부름을 보내야겠구나.\n베론 아저씨한테 이 도시락 좀 전해 주겠니?"
  ],
  farm:[
    "어휴, 뚜껑이 안 닫힐 만큼 담았네.\n엘리나는 내가 아직도 밭 세 개를 가는 줄 아나 봐.",
    "@반은 아저씨 드시고 반은 저 주셔도 돼요.",
    "좋지. 네 몫은 네가 캐는 거다!\n가방에 호미 한 자루 넣어 뒀어.",
    "저기 잎이 삐죽 나온 데 보이지? 줄기 옆 흙부터 살살 파 봐.\n당근 다섯 뿌리면 우리 둘이 먹고도 남겠다."
  ],
  veronTrade:[
    '얘야, 잠깐! 가방에 달랑거리는 그 옷 좀 보자.',
    '@언덕에서 주웠어요. 잎사귀가 달렸길래 풀방울인 줄 알았지 뭐예요.',
    '하하, 그래서 그렇게 멀찍이 들고 있니? 이리 줘 봐. 이음새가 제법 튼튼한걸.',
    '@아저씨, 이런 것도 사 주세요?',
    '그럼. 다만 아끼는 건 미리 표시해 둬라.\n난 실수로 아버지 호미까지 팔아 본 적이 있거든.',
    '팔고 싶은 걸 이쪽에 올려 봐. 값을 먼저 불러 줄게.\n마음에 안 들면 도로 가져가렴.'
  ],
  grass:[
    "쉿. 저 잎사귀들, 바람도 없는데 흔들리지?",
    "@…당근이 도망가요!",
    "당근 밑에 풀방울이 붙은 거야.\n주먹으로 톡 쳐서 다섯 마리만 쫓아 주렴.",
    "살살, 살살! 당근까지 주먹으로 내려치면\n우리 점심은 당근죽이다."
  ],
  fruit:[
    "너희 집 오늘 감자 수프 먹지?\n엘리나 아주머니가 아침부터 큰 냄비를 꺼내시던데.",
    "@그걸 어떻게 알아?",
    "그 냄비 꺼내는 날은 온 동네에 나눠 주시잖아!\n나도 뭘 좀 드리고 싶은데…",
    "저 발판 위에 빨간 열매 보이지?\n점프해서 하나만 따 줄래?"
  ],
  stone:[
    "아, 또 빗나갔다! 저기 풀방울들 좀 봐.\n내가 가까이만 가면 폴짝 도망가.",
    "@활은 어디 두고 돌을 던져?",
    "…활 쏘는 건 내일부터 배우거든.\n그래도 돌 던지는 건 자신 있어!",
    "손목을 이렇게 툭 꺾는 거야. 보이지?\n돌로 저 녀석 다섯을 쓰러뜨려 볼래?"
  ],
  heal:[
    "손바닥 좀 보여 줘. 어쩌다 이렇게 쓸렸어?",
    "@언덕에서 돌을 줍다가요.\n아주머니한텐 비밀로 해 주시면 안 돼요?",
    "그럼 뒤에 계신 분한테도 부탁해야겠는데?",
    "~…어디 봐.",
    "@아주머니…",
    {speaker:'엘리나',line:'미아야, 우리 애 손에 흉이 남진 않겠니?'},
    {speaker:'미아',line:'얕게 긁혔어요. 아주머니, 조금만 비켜 주실래요?\n제가 손을 좀 봐야 해서요.'},
    "가방에 넣어 준 물약을 마셔 볼래?\n상처가 아물면 붕대를 감아 줄게."
  ],
  knife:[
    "마침 잘 왔구나.\n엘리나가 가져온 이 손도장 좀 봐라.",
    "@이건… 제 손보다 한참 작은데요?",
    "열어 보니 네가 다섯 살 때 찍은 손도장이라지 뭐냐.\n덕분에 손잡이를 두 번이나 깎았다.",
    "@그걸 아직도 갖고 계셨구나.",
    "자, 이 무쇠 단검을 쥐어 봐라.\n손잡이가 손에 꼭 맞는지 보자꾸나."
  ],
  flower:[
    "왔니? 그 손으로 무거운 거 들고 다닌 건 아니지?",
    "@아주머니, 저녁에 감자 수프 해 주신다면서요?",
    "루미한텐 비밀 얘길 못 하겠네.\n네 몫은 벌써 따로 덜어 놨지.",
    "@그럼 저도 선물 하나 해 드릴래요.\n어릴 때 저한테 만들어 주시던 별꽃 화관이요.",
    "그 조그만 손으로 줄기를 다 끊어 놓고는\n내 머리에 한 송이씩 꽂아 줬잖니.",
    "@이젠 잘 엮을 수 있어요. 먼저 집에 가 계세요.",
    "다섯 송이면 내 머리에 꼭 맞을 거야.\n냇가에서 줄기를 적셔 가며 엮으면 안 끊어져.",
    "난 먼저 가서 빵을 구울게.\n수프 식기 전에 와야 한다. 약속이다?"
  ],
  alarm:[
    '여기 있었어…! 일어나, 빨리!',
    '@로빈? 너, 소매가 다 탔잖아.',
    '우물가까지 불이 번졌어. 다들 냇가로 피하고 있어!',
    '@아주머니는?',
    '널 찾으러 집으로 돌아가셨어. 내가 뒤에서 불렀는데…',
    '@로빈, 나 여기 있다고 사람들한테 전해 줘.',
    '잠깐! 큰길은 막혔어. 왼쪽 숲길로 가!'
  ],
  farewell:[
    '…왔니?',
    '@아주머니! 잠깐만요. 미아 선생님을 불러올게요.',
    '가지 말고… 잠깐만 손 좀 잡아 주겠니?',
    '@여기요. 저, 약속 지켰어요.\n이것 봐요. 화관도 다 엮었어요.',
    '어머… 이번엔 줄기가 하나도 안 끊어졌네.',
    '빵이… 다 탔겠다.\n바삭한 데는 네 몫인데…',
    '@그럼 내일 또 구워 주세요.\n제가 일찍 일어나서 불 피울게요.',
    '그래… 이리 와 봐. 머리에…',
    '@풀잎 없어요. 또 쓰다듬으려고 그러시죠?',
    '…들켰네.',
    '우리 애… 이렇게 많이 컸구나.',
    '@…아주머니?',
    '@제 손 좀 잡아 보세요.\n…두 손 다 펴 놨잖아요.'
  ],
  ash:[
    "…재가 아니야. 잎사귀야.",
    "불탄 집 문턱마다 한 장씩 있어.\n주변은 다 타 버렸는데 이것만 멀쩡해.",
    "끝이 둘로 갈라진 모양까지… 꿈에서 본 그 잎이야.\n그땐 이렇게 검지 않았는데.",
    "…옷깃에 꽂아 두자. 이걸 알아보는 사람이 있을 거야."
  ],
  rage:[
    "…또 한 마리.",
    "손을 펴면… 그때처럼 또 놓칠 것 같아.",
    "한 번 더. 팔이 안 올라갈 때까지."
  ],
  rescue:[
    "그만. 뒤꿈치가 바닥에서 뜨고 있다.",
    "@비켜 주세요. 아직 더 할 수 있어요.",
    "칼을 내려놓으라는 말은 안 했다.\n뒤꿈치를 붙여 봐. …그래. 손이 좀 덜 떨리지?",
    "@…어떻게 아셨어요?",
    "나도 그렇게 밤을 새운 적이 있거든.\n그런데 옷깃에 꽂은 그 검은 잎은 어디서 났지?",
    "@우리 마을을 불태운 자들이 남겼어요.\n이 잎을 아세요?",
    "전에 한 번 봤다. 그때도 잿더미 위에 있었어.",
    "@어디서요? 저도 데려가 주세요.",
    "내 이름은 레온이다. 이 숲에서 잠깐 쉬자.\n숨이 돌아오면 첫 수련을 시작하자꾸나."
  ],
  patrol:[
   '어깨에 잔뜩 힘이 들어갔구나. 칼을 쥔 손부터 풀어 봐라.',
   '@또 풀방울을 잡으라고요?',
   '그래. 이번엔 한 마리 잡을 때마다 숨을 한 번 고르는 거다.\n서른 마리를 잡으면 내게 돌아오렴.',
   '한꺼번에 덤벼들거든 한 발 물러서라.\n등 뒤에 나무를 두면 뒤를 내줄 걱정은 없을 게다.'
  ],
  drill:['돌을 던지는 감각은 익혔구나. 이제 네 방식으로 해 보렴.',
   '이번엔 저 풀방울 떼를 네 힘으로 몰아내 봐라.\n검을 써도, 돌을 던져도 좋다.'],
  gear:['이쪽은 무쇠 단검, 이쪽은 강철 사냥칼이다.',
   '@길이도 비슷한데, 어느 쪽이 더 잘 들까요?',
   '둘 다 네 가방에 넣어 뒀다. 꺼내서 날을 나란히 대 봐라.',
   '같은 힘으로도 더 깊이 벨 수 있는 쪽을 골라 쥐어 보렴.'],
  skill:['검을 휘두를 틈이 없을 땐 어떻게 하겠느냐?',
   '@로빈이 가르쳐 준 게 있어요. 저기 작은 돌 하나만 있으면…',
   '좋아. 풀방울 한 마리를 돌로 마무리해 보렴.'],
  avoid:['적이 달려들 때마다 뒤로 물러나면 언젠간 길이 막힌다.\n이번엔 위를 봐라.',
   '@저 깃발이 꽂힌 곳까지 올라가면 되나요?',
   '그래. 발판으로 뛰어올라 깃발을 확인하고 와라.'],
  hunt:['잠깐. 저 버섯들, 바람이 부는 쪽과 반대로 움직이지?',
   '@버섯인 줄 알았는데… 길 한가운데로 몰려오고 있어요!',
   '저 녀석들이 버섯방울이다.\n야영지로 가는 길부터 열어 보자.'],
  watch:['야영지까지 짐을 나르는 사람들이 숲을 건너야 한단다.',
   '마지막 짐수레가 지나갈 때까지 버섯방울들을 막아 주겠니?'],
  test:['수정방울이 동굴 앞에 모여드는구나.\n녀석들의 움직임을 읽을 수 있게 되면 내게 돌아오렴.'],
  stat:[
    "북쪽 길에 작은 역참이 있었다. 불이 난 이튿날,\n문마다 네가 가진 것과 같은 잎이 꽂혀 있었지.",
    "@그 사람들을 쫓아가셨어요?",
    "그래. 사흘째 되는 날 쓰러졌어.\n내가 얼마나 지쳤는지도 몰랐거든.",
    "그날은 검을 뽑을 힘조차 없더구나.\n너도 잠깐 멈춰서 네 몸을 살펴보렴.",
    "검을 쥔 손에 힘이 남았는지, 숨이 얼마나 찬지.\n제 몸부터 살필 줄 알아야 오래 버틴다."
  ],
  paths:['모닥불을 보니 묻고 싶은 게 하나 생겼다. 넌 왜 강해지고 싶지?',
   '@…복수하고 싶어요.','그렇다면 복수가 끝난 다음에는?','@…….',
   '그 답을 찾을 때까지 살아남아라.\n내일은 네 손에 맞는 무기를 찾아 보자.'],
  try:['저 불빛 사이로 네 모습이 보이니?\n네가 걸어갈 수 있는 네 갈래 길이다.',
   '전사는 대검으로 길을 열고, 마법사는 불꽃으로 적을 몰아붙이지.',
   '궁수는 멀리서 빈틈을 노리고, 격투가는 주먹이 닿을 만큼 파고든다.',
   '@지금 여기서 하나를 골라야 하나요?',
   '아니. 몇 번이고 바꿔 봐라. 이 환영이 사라지면 넌 다시 모험가다.',
   '서두르지 말고 하나씩 손에 익혀 보렴.\n어떤 무기를 쥐었을 때 몸이 가장 가벼운지 말이다.'],
  boss:[
   '@선생님, 저 수정 안에 뭔가 박혀 있어요.',
   '잠깐. 네 옷깃에 꽂힌 잎을 봐라.',
   '@…떨리고 있어요. 바람도 안 부는데.',
   '발밑을 봐. 붉은빛이 번지면 자리를 피해라.\n푸른 충격파는 네 쪽으로 올 때 뛰어넘고.'
  ],
  gate:['네 영웅의 전당으로 가 보렴.\n마음이 가는 석상에 손을 얹으면 그 힘을 다시 빌릴 수 있단다.',
    '@어제 모닥불 앞에서 물으셨죠. 복수가 끝나면 뭘 할 거냐고요.',
    '@아직 잘 모르겠어요. 그래도 한 가지는 알아요.',
    '@누군가 집에 돌아왔을 때, 창문에 불이 켜져 있었으면 좋겠어요.\n이번엔 제가 그 집을 지키고 싶어요.',
    '그럼 그 집으로 돌아갈 너도 꼭 지켜라.\n전당을 지나면 전망대가 나온다. 거기서 기다리마.']
 };
 const reports={
  farm:[
    "뿌리가 하나도 안 끊겼네. 자, 약속한 네 몫이다.",
    "@…당근으로 주시는 거예요?",
    "껍질은 벗겨 주마."
  ],
  grass:[
    "맨주먹으로 저 녀석들을 다 쫓다니!\n이리 와 봐. 손은 안 다쳤니?",
    "@멀쩡해요! 당근은 한 뿌리도 안 빼앗겼어요.",
    "어라, 저 언덕에서 루미가 두 팔을 흔드는데?"
  ],
  fruit:[
    "고마워! 이건 내가 아주머니께 가져다드릴게.\n너는 저쪽에서 로빈 좀 말려 줘. 돌이 여기까지 날아와."
  ],
  stone:[
    "와, 나보다 잘하잖아! …어? 손에서 피 나!\n마을에 가서 미아 선생님한테 보여 드리자."
  ],
  heal:[
    "됐어. 붕대는 오늘 밤에 풀어도 돼.",
    "~아프면 아프다고 해야지. 꼭 남한테 들어야 아니?",
    "@혼날까 봐요.",
    "~혼나도 내 옆에서 혼나. 그래야 약이라도 발라 주지.",
    "~자, 머리 좀 숙여 봐.",
    "@…이번엔 풀잎 없는데요.",
    "~알아. 오늘 심부름 잘했다고 쓰다듬는 거야.\n어라, 베론 아저씨가 널 부르시네."
  ],
  knife:['그래, 손에 꼭 맞는구나. 날을 더 벼리고 싶으면\n옆에 있는 숫돌로 갈아 주마.',
   '오늘은 이대로도 충분히 잘 들 게다.\n자, 별꽃 숲으로 가 봐. 엘리나가 기다린다.'],
  flower:[
    "@하나, 둘… 다섯. 이번엔 줄기도 안 끊겼어.",
    "@가운데는 제일 큰 꽃을 놓고… 여기서 묶으면 됐다.\n아주머니 머리에 꼭 맞겠지?",
    "@풀 냄새가 좋다… 조금만 누웠다 가야지."
  ],
  ash:[
    "잎을 꽂아 둔 자들이 서로 알아보려던 표식일까?",
    "아주머니가 키워 주신 집도, 우리 마을도…\n하룻밤 사이에 다 빼앗겼어.",
    "반드시 찾아낼 거야.\n우리 마을을 불태우고 아주머니를 죽인 자들을."
  ],
  rage:[
    "…이제 다 도망갔나.",
    "이상하다. 힘을 빼려고 해도 손이 안 펴져."
  ],
  stat:'그래. 숨이 돌아올 때까지 기다리는 것도 수련이다.',
  patrol:'아까보다 숨소리가 고르구나.\n발걸음이 가벼워지거든 수련장으로 오렴.',
  drill:'좋아. 이번엔 숨이 차도 그 자세를 유지해 보거라.',
  watch:'덕분에 모두 무사히 건넜다.\n이 길이 잠잠해지거든 별빛 수정숲에서 만나자.',
  gear:'그래, 강철 사냥칼을 골랐구나.\n두 자루 모두 네게 주마. 손에 익을 때까지 써 보거라.',
  skill:'좋아. 손에서 돌을 놓는 순간을 기억해 둬라.',avoid:'잘했다. 피할 자리를 먼저 보는 게 중요하지.',hunt:'이제 혼자서도 제법 하는구나.\n해 지기 전에 야영지로 오렴.',test:'동굴 안에서 무언가 움직인다.\n검을 쥔 손이 떨리지 않을 때 들어가자.',boss:[
   '@끝이 둘로 갈라졌어요. 마을에서 주운 잎하고 똑같아요.',
   '그래. 이번엔 수정 속에 박혀 있었지. 누가 볼 수 있는 자리도 아닌데.',
   '@그럼 이 녀석도… 누군가 이렇게 만든 걸까요?',
   '그걸 알아보자. 우선 야영지로 돌아가자꾸나.'
  ]};
 let job,index=0,timer=0,full='',cursor=0,selected=0;
 function close(yes){
  if(!job)return;
  clearTimeout(timer);
  const callback=job.finish,parting=job.q.id==='farewell'&&job.mode==='offer';job=null;
  box.close();document.body.classList.remove('leaf-reading');
  Story.paused=false;clearHeldInputs();document.getElementById('world').focus({preventScroll:true});
  if(yes)callback();
  if(parting)StoryRaid.line(-1);
 }
 function select(i){
  selected=i;
  buttons.forEach((b,j)=>b.classList.toggle('ld-selected',i===j));
  buttons[i].focus({preventScroll:true});
 }
 function reveal(){
  clearTimeout(timer);cursor=full.length;line.textContent=full;
  const choice=job.choice&&index===job.lines.length-1;
  choices.hidden=!choice;next.hidden=choice;
  if(choice)select(0);
  else next.querySelector('span').textContent=index<job.lines.length-1?'다음':
   job.mode==='report'&&job.brief?'완료하기':job.mode==='offer'&&job.q.id==='try'?'체험 시작':'닫기';
  if(index===job.lines.length-1&&job.brief){
   summary.querySelector('strong').textContent=job.q.title;
   summary.querySelector('span').textContent=job.brief;
   summary.hidden=false;
  }
 }
 function type(){
  const c=full[cursor++];
  line.textContent=full.slice(0,cursor);
  if(job.q.id!=='farewell'&&cursor%3===1&&!/\s/.test(c))leafSound.play('leafText');
  if(cursor>=full.length)return reveal();
  const pause=/[.?!…]/.test(c);
  const pace=job.q.id==='farewell'?(pause?265:index>=9?80:54):
   job.q.id==='alarm'?(pause?75:21):pause?108:32;
  timer=setTimeout(type,pace);
 }
 function previous(){
  if(!job||index===0)return;
  clearTimeout(timer);index--;show();reveal();
 }
 function show(){
  summary.hidden=true;
  historyBar.hidden=job.lines.length<2;
  prev.disabled=!index;
  const entry=job.lines[index],phrase=typeof entry==='string'?entry:entry.line;
  const speaker=entry.speaker??(phrase.startsWith('~')?'엘리나':job.q.npc);
  const hero=phrase.startsWith('@')||speaker==='모험가';
  full=phrase.replace(/^[@~]/,'');cursor=0;
  name.textContent=hero?custom.name:speaker;
  card.classList.toggle('ld-right',hero);
  card.classList.toggle('ld-quiet',hero&&['alarm','farewell','ash','rage'].includes(job.q.id));
  const person=typeof Windhaven!=='undefined'&&!hero&&
   (Windhaven.npc(entry.npcId||job.q.npcId)||Windhaven.data.windhaven.npcs.find(n=>n.npcName===speaker));
  const merchant=person&&person.npcId!=='leon'&&(person.npcName===speaker||job.q.npc===speaker);
  if(merchant)name.textContent=person.npcName;
  const elina=speaker==='엘리나',slot=hero?Number(custom.gender==='female'):elina?Number(job.q.id==='farewell'):merchant?person.portrait.index:villagers.indexOf(speaker);
  const sheet=hero?'adventurers':elina?'elina':merchant?'merchants':'villagers',columns=merchant||sheet==='villagers'?3:2;
  // Elina checks on the dreamer before smiling again as she offers bread.
  const care=sheet==='elina'&&((job.q.id==='dream'&&index<job.lines.length-1)||(job.q.id==='heal'&&(job.mode==='offer'||index<4)));
  const key=care?'elina-care':sheet+slot;
  if(portrait.dataset.face!==key){
   portrait.dataset.face=key;
   portrait.style.backgroundImage='url("dialogue/'+(care?'elina-care':sheet)+'.webp")';
   portrait.style.backgroundSize=care?'100% 100%':columns*100+'% '+(columns===3?200:100)+'%';
   portrait.style.backgroundPosition=(slot%columns)*100/(columns-1)+'% '+(slot>=columns?100:0)+'%';
   portrait.style.transform=hero?'scaleX(-1)':'none';
   portrait.animate([{opacity:0,translate:hero?'9% 0':'-9% 0'},{opacity:1,translate:'0 0'}],{duration:220,easing:'ease-out'});
  }
  choices.hidden=true;next.hidden=false;next.querySelector('span').textContent='바로 보기';
  next.querySelector('kbd').textContent=keyName(bindings.talk)||'Space';
  next.focus({preventScroll:true});
  const goodbye=job.q.id==='farewell'&&job.mode==='offer';
  if(goodbye)StoryRaid.line(index);
  // Leave space for the reply. A deliberate advance can still reveal it immediately.
  const delay=goodbye?({9:380,11:1250,12:620}[index]||0):
   job.q.id==='paths'&&index===3?520:job.q.id==='alarm'&&index===3?180:0;
  if(delay){line.textContent='';timer=setTimeout(type,delay)}
  else type()
 }
 function advance(){
  if(!job||!choices.hidden)return;
  if(cursor<full.length)return reveal();
  if(++index<job.lines.length)return show();
  close(true);
 }
 function open(q,mode,finish,guide){
  if(job||Story.paused||!started)return;
  // Reuse the original settlement callback. Only a completed introduction counts.
  const npc=q.npc,hero=p;
  if(npc&&npc!=='모험가'&&q.npcId!=='player'&&mode!=='replay'&&
     !['dream','farewell','rage','ash','boss','try'].includes(q.id)){
   const met=(hero.helpSeen??={}).npcs??={};
   if(Object.hasOwn(met,npc)){finish();return}
   const accept=finish;
   finish=()=>{if(p!==hero)return;met[npc]=true;accept();if(typeof save==='function')save()};
  }
  const choice=mode==='offer'&&(q.id==='meal'||(q.total>0&&!['rage','ash','boss'].includes(q.id)));
  const outsideDream=q.id==='dream'&&['inside','entered'].includes(p.story?.prologue);
  const report=reports[q.id];
  const lines=mode==='report'?(Array.isArray(report)?report:[report||'잘했어.']):
   mode==='guide'?[guide]:outsideDream?[
    '어서 와. 머리에 풀잎이 다 붙었잖니.\n이리 와 봐, 떼어 줄게.',
    '@아주머니, 혹시 저 나무에서 빛나는 잎이 떨어지는 거 보셨어요?',
    '빛나는 잎? 글쎄… 무슨 꿈을 꿨니?',
    '@하늘을 다 덮을 만큼 커다란 나무였어요.\n끝이 둘로 갈라진 잎이 손에 닿자마자 눈이 떠졌어요.',
    ...story.dream.slice(3)
   ]:story[q.id]||q.fieldLines||[q.line];
  job={q,lines,choice,finish,mode,brief:Story.brief(q,mode)};index=0;
  clearHeldInputs();Story.paused=true;document.body.classList.add('leaf-reading');
  box.showModal();show()
 }
 prev.onclick=previous;
 card.onclick=e=>{if(!e.target.closest('.ld-choices,.ld-history'))advance()};
 buttons.forEach((b,i)=>{b.onclick=()=>close(i===0);b.onpointerenter=()=>select(i)});
 box.oncancel=e=>{e.preventDefault();close(false)};
 window.addEventListener('keydown',e=>{
  if(!job||e.altKey||e.metaKey||e.ctrlKey||e.code==='F11')return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape')return close(false);
  if(e.code==='Backspace'&&bindings.talk!==e.code)return previous();
  if(!choices.hidden&&['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return select(1-selected);
  if([bindings.talk,'Space','Enter','NumpadEnter'].includes(e.code)){
   if(!choices.hidden)close(selected===0);else advance();
  }
 },true);
 return {open,active:()=>!!job};
})();
