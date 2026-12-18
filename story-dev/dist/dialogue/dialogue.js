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
  <div class="ld-history"><button type="button" aria-label="이전 대사" title="이전 대사 (Backspace)">‹ 이전</button><small></small></div>
  <button type="button" class="ld-next"><kbd>Space</kbd><span>다음</span><i></i></button>
  <div class="ld-choices" hidden><button type="button">수락</button><button type="button">나중에</button></div>
 </section><aside class="ld-brief" hidden><strong></strong><span></span></aside>`;
 document.body.append(box);
 const find=s=>box.querySelector(s),card=find('.ld-card'),portrait=find('.ld-portrait'),name=find('#ld-name'),line=find('#ld-line'),next=find('.ld-next'),choices=find('.ld-choices');
 const buttons=[...choices.children];
 const historyBar=find('.ld-history'),prev=historyBar.querySelector('button'),page=historyBar.querySelector('small'),summary=find('.ld-brief');
 const villagers=['베론','루미','로빈','미아','던컨','레온'];
 const story={
  dream:[
    "일어났니? 자면서 손을 어찌나 꼭 쥐던지.\n무슨 꿈을 꿨니?",
    "@커다란 나무가 있었어요.\n그 나무에서 잎이 한 장 떨어졌는데…",
    "@손에 닿자마자 눈이 떠졌어요.\n분명 쥐고 있었는데, 아무것도 없네요.",
    "어디, 그 손 좀 펴 볼래?",
    "@…어? 빵이다.",
    "빈손으로 두긴 아깝잖니. 뜨거우니까 두 손으로 잡아.\n다 먹고 마을로 나오렴."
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
    "가방에 넣어 둔 호미를 꺼내 보렴.\n저기 잎이 삐죽 나온 당근 세 뿌리만 뽑아 다오."
  ],
  veronTrade:[
    '얘야, 잠깐! 언덕에서 좋은 장비를 주웠구나.\n이 잎새 무늬 좀 봐. 꽤 튼튼해 보이는데?',
    '@아저씨, 이건 팔아도 돼요?',
    '그럼. 장비를 우클릭하면 즐겨찾기에 넣을 수 있어.\n판매 잠금을 걸어 둬도 실수로 팔 일이 없지.',
    '장비를 왼쪽 아래 판매 칸으로 끌어 봐. 얼마에 살지 알려 줄게.\n값이 마음에 들면 거기서 손을 놓으렴.',
    '어디, 가방을 같이 볼까? 오늘은 값만 보고 가도 좋단다.'
  ],
  grass:[
    "쉿. 저 잎사귀들, 바람도 없는데 흔들리지?",
    "@…당근이 도망가요!",
    "당근 밑에 풀방울이 붙은 거야.\n주먹으로 톡 쳐서 다섯 마리만 쫓아 주렴.",
    "오른쪽 아래 칸이 퀵슬롯이야. 기본 공격 칸에 적힌 키로 공격해 봐.\n새 기술도 배우면 거기에 나타난단다."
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
    "손목을 이렇게 툭 꺾는 거야. 보이지?\n돌로 저 녀석 셋을 쓰러뜨려 볼래?"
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
    "루미한텐 비밀 얘길 못 하겠네.\n네 그릇엔 구운 빵을 잔뜩 올려 줄게.",
    "@그럼 저도 선물 하나 해 드릴래요.\n어릴 때 저한테 만들어 주시던 별꽃 화관이요.",
    "그 조그만 손으로 줄기를 다 끊어 놓고는\n내 머리에 한 송이씩 꽂아 줬잖니.",
    "@이젠 잘 엮을 수 있어요. 먼저 집에 가 계세요.",
    "꼭대기에 핀 꽃까지 다섯 송이야.\n아래 냇가에 앉아 엮으면 줄기가 안 마를 거야.",
    "수프 식기 전에 돌아와야 해. 약속이다?"
  ],
  alarm:[
    "헉… 헉… 찾았다…!",
    "@로빈? 네 소매가 왜 새까매?",
    "불이 벌써 우물 쪽까지 번졌어. 대장간도…",
    "@아주머니는?",
    "널 찾으러 집 쪽으로 가셨어.\n내가 아무리 불러도 안 돌아보시고…",
    "@…길 좀 비켜 줘, 로빈."
  ],
  farewell:[
    "…거기 있구나.",
    "@아주머니! 저 왔어요. 잠깐만요.\n미아 선생님을 불러올게요.",
    "잠깐만… 손 좀 잡아 주겠니?",
    "@여기요. 저, 약속 지켰어요.\n별꽃도 다섯 송이 따 왔어요.",
    "그러네… 한 송이도 안 상했네.",
    "미안해서 어쩌니.\n우리 아이 저녁은… 내가 해 주기로 했는데.",
    "@그럼 내일 해 주세요.\n오늘은 아침에 주신 빵으로도 배불러요.",
    "…이리 와 봐. 머리에…",
    "@풀잎 없어요. 이번에도 쓰다듬으려고 그러시죠?",
    "…들켰네.",
    "넌 참 착한 아이야.\n그리고 넌… 무엇이든 해낼 수 있단다.",
    "@…아주머니?",
    "@손에 힘 좀 줘 보세요.\n제가 놓으면… 떨어지잖아요."
  ],
  ash:[
    "…재가 아니야. 잎사귀야.",
    "불탄 집 문턱마다 한 장씩 있어.\n주변은 다 타 버렸는데 이것만 멀쩡해.",
    "끝이 둘로 갈라진 모양까지… 꿈에서 본 그 잎이야.\n그땐 이렇게 검지 않았는데.",
    "한 장 챙겨 두자. 이걸 알아보는 사람이 있을 거야."
  ],
  rage:[
    "…또 한 마리.",
    "눈을 감으면 자꾸 그 손이 떠올라.\n가만히 있으면 안 돼.",
    "열 마리만 더. 그러면… 조금은 강해지겠지."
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
   '풀방울 40마리를 쓰러뜨리고 돌아와라.\n검을 써도, 돌을 던져도 좋다.'],
  gear:['가방에 무쇠 단검과 강철 사냥칼을 넣어 주마.',
   '@길이도 비슷한데, 어느 쪽이 더 잘 들까요?',
   '직접 살펴보렴. 가방에서 두 무기에 마우스를 올려 보면 공격력을 비교할 수 있단다.',
   '둘 중 공격력이 더 높은 쪽을 두 번 눌러 착용해 보거라.'],
  skill:['검을 휘두를 틈이 없을 땐 어떻게 하겠느냐?',
   '@로빈이 가르쳐 준 게 있어요. 저기 작은 돌 하나만 있으면…',
   '좋아. 풀방울 한 마리를 돌로 마무리해 보렴.'],
  avoid:['적이 달려들 때마다 뒤로 물러나면 언젠간 길이 막힌다.\n이번엔 위를 봐라.',
   '@저 깃발이 꽂힌 곳까지 올라가면 되나요?',
   '그래. 발판으로 뛰어올라 깃발을 확인하고 와라.'],
  hunt:['잠깐. 저 버섯들, 바람이 부는 쪽과 반대로 움직이지?',
   '@버섯인 줄 알았는데… 길 한가운데로 몰려오고 있어요!',
   '저 녀석들이 버섯방울이다.\n50마리를 잡아 야영지로 가는 길을 열어 보자.'],
  watch:['야영지까지 짐을 나르는 사람들이 숲을 건너야 한단다.',
   '버섯방울 60마리를 처치해 길을 지켜 주겠니?'],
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
  gate:['이제 혼자 길을 나서도 되겠구나.\n갈림길에서 첫 직업을 선택할 수 있다.',
    '@어제 모닥불 앞에서 물으셨죠. 복수가 끝나면 뭘 할 거냐고요.',
    '@아직 잘 모르겠어요. 그래도 한 가지는 알아요.',
    '@누군가 집에 돌아왔을 때, 창문에 불이 켜져 있었으면 좋겠어요.\n이번엔 제가 그 집을 지키고 싶어요.',
    '그 집을 지키고 싶은 마음을 기억해 두렴.\n오른쪽 포탈로 가거라.']
 };
 const reports={
  farm:[
    "뿌리가 하나도 안 끊겼네. 자, 약속한 네 몫이다.",
    "@…당근 세 개요?",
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
   '처음 날을 가는 데는 4코인이 든다. 지금 그대로 써도 좋아.\n자, 별꽃 숲으로 가 봐. 엘리나가 기다린다.'],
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
    "열… 다 잡았다.",
    "이상하다. 힘을 빼려고 해도 손이 안 펴져."
  ],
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
  page.textContent=(index+1)+' / '+job.lines.length;
  const entry=job.lines[index],phrase=typeof entry==='string'?entry:entry.line;
  const speaker=entry.speaker??(phrase.startsWith('~')?'엘리나':job.q.npc);
  const hero=phrase.startsWith('@')||speaker==='모험가';
  full=phrase.replace(/^[@~]/,'');cursor=0;
  name.textContent=hero?custom.name:speaker;
  card.classList.toggle('ld-right',hero);
  card.classList.toggle('ld-quiet',hero&&['alarm','farewell','ash','rage'].includes(job.q.id));
  const elina=speaker==='엘리나',slot=hero?Number(custom.gender==='female'):elina?Number(job.q.id==='farewell'):villagers.indexOf(speaker);
  const sheet=hero?'adventurers':elina?'elina':'villagers',columns=sheet==='villagers'?3:2;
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
  if(goodbye&&index===11){line.textContent='';timer=setTimeout(type,1250)}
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
   ]:story[q.id]||[q.line];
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
