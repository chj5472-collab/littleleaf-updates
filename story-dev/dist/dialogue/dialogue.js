'use strict';
const StoryDialogue=(()=>{
 const box=document.createElement('dialog');
 box.id='leaf-dialogue';
 box.setAttribute('aria-labelledby','ld-name');
 box.setAttribute('aria-describedby','ld-line');
 box.innerHTML=`<button type="button" class="ld-skip" hidden>건너뛰기　Esc</button><section class="ld-card">
  <div class="ld-paper"></div>
  <div class="ld-portrait"></div>
  <div class="ld-nameplate"><b id="ld-name"></b></div>
  <p id="ld-line"></p>
  <div class="ld-history"><button type="button" aria-label="이전 대사" title="이전 대사 (Backspace)">‹ 이전</button></div>
  <button type="button" class="ld-next"><kbd>Space</kbd><span>다음</span><i></i></button>
  <div class="ld-choices" hidden><button type="button">수락</button><button type="button">나중에</button></div>
 </section><aside class="ld-blade" hidden>
  <i aria-hidden="true"></i><strong>강철 사냥칼</strong><small>Lv.5 · 일반</small>
  <div class="ld-base">고유 옵션　공격력 +8</div>
  <div class="ld-extra">추가 옵션　보행 속도 +1%</div>
  <div class="ld-forge">+1 강화 예시　공격력 8 → 9</div>
 </aside><aside class="ld-brief" hidden><strong></strong><span></span></aside>`;
 document.body.append(box);
 const find=s=>box.querySelector(s),card=find('.ld-card'),portrait=find('.ld-portrait'),name=find('#ld-name'),line=find('#ld-line'),next=find('.ld-next'),choices=find('.ld-choices');
 const blade=find('.ld-blade'),skip=find('.ld-skip');
 const buttons=[...choices.children];
 const historyBar=find('.ld-history'),prev=historyBar.querySelector('button'),summary=find('.ld-brief');
 const villagers=['베론','루미','로빈','미아','던컨','레온'];
 const story={
  dream:[
    "일어났니? 자면서 손을 어찌나 꼭 쥐던지.\n무슨 꿈을 꿨니?",
    {line:"@커다란 나무가 있었어요.\n그 나무에서 잎이 한 장 떨어졌는데…",expression:'neutral'},
    {line:"@손에 닿자마자 눈이 떠졌어요.\n분명 쥐고 있었는데, 아무것도 없네요.",expression:'awkward'},
    "어디, 그 손 좀 펴 볼래?\n자, 이번엔 두 손으로 받아.",
    {line:"@…어? 빵이다.",expression:'startled'},
    "끝에 바삭한 데는 네 거야. 내가 떼어 뒀지.\n천천히 먹고 마을로 나오렴."
  ],
  meal:[
    "잠깐, 이리 와 봐. 머리에 아직도 풀잎이 있네.",
    {line:"@아까도 떼 주셨잖아요.\n…또 머리 쓰다듬으려고 그러시죠?",expression:'happy'},
    "들켰네. 어릴 땐 이러면 금방 잠들더니.",
    {line:"@지금도 조금 졸려요.",expression:'neutral'},
    "어이쿠, 얼른 심부름을 보내야겠구나.\n베론 아저씨한테 이 도시락 좀 전해 주겠니?"
  ],
  farm:[
    "자, 네 몫은 네가 캐는 거다!\n가방에 호미 한 자루 넣어 뒀어.",
    "저기 잎이 삐죽 나온 데 보이지? 줄기 옆 흙부터 살살 파 봐.\n당근 다섯 뿌리면 우리 둘이 먹고도 남겠다."
  ],
  veronTrade:[
    '언덕에서 풀방울을 잡고 얻은 바지가 있지?\n그걸 내게 팔아 보렴.',
    '상점 위쪽의 판매 탭을 누르고 그 바지 한 벌을 빈칸으로 끌어다 놓아 봐.',
    '아래에 받을 코인이 보이면 판매를 누르면 돼.\n잘못 담았으면 바지를 한 번 눌러 빼면 된단다.'
  ],
  duncanHat:[
    '잘했구나! 잘못 판 물건은 상점을 닫기 전에 재구매할 수 있단다.\n수수료가 10% 붙으니 조심하고.',
    '자, 이번엔 가진 코인을 조금 보태서 밀짚모자를 하나 사 보렴.\n가격은 5코인이란다.',
    '위쪽 구매 탭에서 밀짚모자를 고르고, 가격을 확인한 뒤 구매하기를 누르면 돼.',
    '다 샀으면 상점을 닫고 인벤토리의 장비 탭을 열어 봐.\n방금 산 모자를 두 번 눌러 쓰고 내게 보여 주렴.'
  ],
  grass:[
    "쉿. 저 잎사귀들, 바람도 없는데 흔들리지?",
    {line:"@…당근이 도망가요!",expression:'startled'},
    "당근 밑에 풀방울이 붙은 거야.\n주먹으로 톡 쳐서 다섯 마리만 쫓아 주렴.",
    "살살, 살살! 당근까지 주먹으로 내려치면\n우리 점심은 당근죽이다."
  ],
  fruit:[
    "너희 집 오늘 감자 수프 먹지?\n엘리나 아주머니가 아침부터 큰 냄비를 꺼내시던데.",
    {line:"@그걸 어떻게 알아?",expression:'startled'},
    "그 냄비 꺼내는 날은 온 동네에 나눠 주시잖아!\n나도 뭘 좀 드리고 싶은데…",
    "저 발판 위에 빨간 열매 보이지?\n점프해서 하나만 따 줄래?"
  ],
  stone:[
    "아, 또 빗나갔다! 저기 풀방울들 좀 봐.\n내가 가까이만 가면 폴짝 도망가.",
    {line:"@활은 어디 두고 돌을 던져?",expression:'awkward'},
    "…활 쏘는 건 내일부터 배우거든.\n그래도 돌 던지는 건 자신 있어!",
    {demonstration:true,line:"손목을 이렇게 툭 꺾는 거야. 자, 너도 해 봐!\n…오, 한 번에 감을 잡았네!"},
    "스킬 창에서 돌 던지기에 1 SP를 써 봐.\n그다음 단축키에 등록해서 풀방울 다섯 마리를 잡아 볼래?"
  ],
  heal:[
    "손바닥 좀 보여 줘. 어쩌다 이렇게 쓸렸어?",
    {line:"@언덕에서 돌을 줍다가요.\n아주머니한텐 비밀로 해 주시면 안 돼요?",expression:'awkward'},
    "그럼 뒤에 계신 분한테도 부탁해야겠는데?",
    "~…어디 봐.",
    {line:"@아주머니…",expression:'startled'},
    {speaker:'엘리나',line:'미아야, 우리 애 손에 흉이 남진 않겠니?'},
    {speaker:'미아',line:'얕게 긁혔어요. 아주머니, 조금만 비켜 주실래요?\n제가 손을 좀 봐야 해서요.'},
    "가방에 넣어 준 물약을 마셔 볼래?\n상처가 아물면 붕대를 감아 줄게."
  ],
  miaMana:[
    '잠깐, 떠나기 전에 하나만 더 알려 줄게. 돌을 여러 번 던지면 팔에 힘이 쭉 빠지지?',
    {line:'@네! 돌은 손에 있는데, 아무리 애를 써도 던져지질 않더라고요.',expression:'awkward'},
    '그럴 땐 마나가 부족한 거야. 내 상점에서 10코인짜리 ‘마나 물약’을 한 병 사 보렴.',
    '인벤토리의 소비 탭에서 물약을 두 번 누르면 마실 수 있어. 오늘은 마나가 가득 차 있어도 한 모금 맛봐도 돼.'
  ],
  knife:[
    "마침 잘 왔구나.\n엘리나가 가져온 이 손도장 좀 봐라.",
    {line:"@이건… 제 손보다 한참 작은데요?",expression:'startled'},
    "열어 보니 네가 다섯 살 때 찍은 손도장이라지 뭐냐.\n덕분에 손잡이를 두 번이나 깎았다.",
    {line:"@그걸 아직도 갖고 계셨구나.",expression:'happy'},
    "자, 이 무쇠 단검을 쥐어 봐라.\n손잡이가 손에 꼭 맞는지 보자꾸나."
  ],
  flower:[
    "왔니? 그 손으로 무거운 거 들고 다닌 건 아니지?",
    {line:"@아주머니, 저녁에 감자 수프 해 주신다면서요?",expression:'happy'},
    "루미한텐 비밀 얘길 못 하겠네.\n네 몫은 벌써 따로 덜어 놨지.",
    {line:"@그럼 저도 선물 하나 해 드릴래요.\n어릴 때 저한테 만들어 주시던 별꽃 화관이요.",expression:'happy'},
    "그 조그만 손으로 줄기를 다 끊어 놓고는\n내 머리에 한 송이씩 꽂아 줬잖니.",
    {line:"@이젠 잘 엮을 수 있어요. 먼저 집에 가 계세요.",expression:'determined'},
    "다섯 송이면 내 머리에 꼭 맞을 거야.\n냇가에서 줄기를 적셔 가며 엮으면 안 끊어져.",
    "난 먼저 가서 빵을 구울게.\n수프 식기 전에 와야 한다. 약속이다?"
  ],
  alarm:[
    '여기 있었어…! 일어나, 빨리!',
    {line:'@로빈? 너, 소매가 다 탔잖아.',expression:'worried'},
    '우물가까지 불이 번졌어. 다들 냇가로 피하고 있어!',
    {line:'@아주머니는?',expression:'startled'},
    '널 찾으러 집으로 돌아가셨어. 내가 뒤에서 불렀는데…',
    {line:'@로빈, 나 여기 있다고 사람들한테 전해 줘.',expression:'determined'},
    '잠깐! 큰길은 막혔어. 왼쪽 숲길로 가!'
  ],
  farewell:[
    '…왔니?',
    {line:'@아주머니! 잠깐만요. 미아 선생님을 불러올게요.',expression:'worried'},
    '가지 말고… 잠깐만 손 좀 잡아 주겠니?',
    {line:'@여기요. 저, 약속 지켰어요.\n이것 봐요. 화관도 다 엮었어요.',expression:'awkward'},
    '어머… 이번엔 줄기가 하나도 안 끊어졌네.',
    '빵이… 다 탔겠다.\n바삭한 데는 네 몫인데…',
    {line:'@그럼 내일 또 구워 주세요.\n제가 일찍 일어나서 불 피울게요.',expression:'sad'},
    '그래… 이리 와 봐. 머리에…',
    {line:'@풀잎 없어요. 또 쓰다듬으려고 그러시죠?',expression:'holding-back-tears'},
    '…들켰네.',
    '우리 애… 이렇게 많이 컸구나.',
    {line:'@…아주머니?',expression:'startled'},
    {line:'@제 손 좀 잡아 보세요.\n…두 손 다 펴 놨잖아요.',expression:'holding-back-tears'}
  ],
  ash:[
    {line:"…재가 아니야. 잎사귀야.",expression:'startled'},
    {line:"불탄 집 문턱마다 한 장씩 있어.\n주변은 다 타 버렸는데 이것만 멀쩡해.",expression:'serious'},
    {line:"끝이 둘로 갈라진 모양까지… 꿈에서 본 그 잎이야.\n그땐 이렇게 검지 않았는데.",expression:'worried'},
    {line:"…잎맥 사이에 뭔가 있어. 가까이서 보자.",expression:'serious'}
  ],
  rage:[
    {line:"…또 한 마리.",expression:'angry'},
    {line:"손을 펴면… 그때처럼 또 놓칠 것 같아.",expression:'sad'},
    {line:"한 번 더. 팔이 안 올라갈 때까지.",expression:'determined'}
  ],
  rescue:[
    "그만. 뒤꿈치가 바닥에서 뜨고 있다.",
    {line:"@비켜 주세요. 아직 더 할 수 있어요.",expression:'angry'},
    "칼을 내려놓으라는 말은 안 했다.\n뒤꿈치를 붙여 봐. …그래. 손이 좀 덜 떨리지?",
    {line:"@…어떻게 아셨어요?",expression:'startled'},
    "나도 그렇게 밤을 새운 적이 있거든.\n그런데 옷깃에 꽂은 그 검은 잎은 어디서 났지?",
    {line:"@우리 마을을 불태운 자들이 남겼어요.\n이 잎을 아세요?",expression:'serious'},
    "전에 한 번 봤다. 그때도 잿더미 위에 있었어.",
    {line:"@어디서요? 저도 데려가 주세요.",expression:'determined'},
    "내 이름은 레온이다. 이 숲에서 잠깐 쉬자."
  ],
 };
 const reports={
  meal:[
    {line:"@아저씨, 엘리나 아주머니표 도시락 가져왔어요!",expression:'happy'},
    "어휴, 뚜껑이 안 닫힐 만큼 담았네.\n아직도 내가 밭 세 개를 가는 줄 아나 봐.",
    {line:"@반은 아저씨 드시고 반은 저 주셔도 돼요.",expression:'happy'},
    "좋지. 같이 먹자꾸나. 따뜻할 때 가져다줘서 고맙다."
  ],
  farm:[
    "뿌리가 하나도 안 끊겼네. 자, 약속한 네 몫이다.",
    {line:"@…당근으로 주시는 거예요?",expression:'startled'},
    "껍질은 벗겨 주마."
  ],
  grass:[
    "맨주먹으로 저 녀석들을 다 쫓다니!\n이리 와 봐. 손은 안 다쳤니?",
    {line:"@멀쩡해요! 당근은 한 뿌리도 안 빼앗겼어요.",expression:'happy'},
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
    {line:"@혼날까 봐요.",expression:'awkward'},
    "~혼나도 내 옆에서 혼나. 그래야 약이라도 발라 주지.",
    "~자, 머리 좀 숙여 봐.",
    {line:"@…이번엔 풀잎 없는데요.",expression:'awkward'},
    "~알아. 오늘 심부름 잘했다고 쓰다듬는 거야.\n미아한테 물약 쓰는 법을 마저 배우고 대장간에 들르렴.",
    "~나는 별꽃을 좀 따러 숲에 먼저 가 볼까 한다. 던컨 아저씨 일을 마치면 별꽃 숲으로 오렴. 거기서 만나자꾸나."
  ],
  miaMana:[
    {line:'@시원해요! 마시고 나니까 손끝이 살짝 간질거려요.',expression:'happy'},
    '그게 마나가 돌아오는 느낌이란다. 마을에선 물약을 아껴도 돼. 저기 반짝이는 물이 보이니?',
    {line:'@생명의 샘이요? 거기서도 마나를 채울 수 있어요?',expression:'startled'},
    '그럼. 샘 가까이 가서 대화 키를 누르면 샘이 깨어나고, 체력과 마나가 모두 회복돼.',
    '모험하다 쓰러지면 마지막으로 활성화한 샘에서 다시 일어날 수 있어. 낯선 마을에 가면 샘부터 찾아보렴.',
    '이제 대장간으로 가 봐. 던컨 아저씨가 기다리시겠다.'
  ],
  knife:['그래, 손에 꼭 맞는구나. 날을 더 벼리고 싶으면\n옆에 있는 숫돌로 갈아 주마.',
   '오늘은 이대로도 충분히 잘 들 게다.\n이번에는 장비를 사고파는 법을 알려 주마.'],
  veronTrade:[
    '오, 제법 잘 어울리는구나! 그 모자, 장비 도감에도 벌써 올라갔을 게다.',
    {line:'@장비 도감이요? 제가 적어 둔 적은 없는데요.',expression:'startled'},
    '장비를 처음 손에 넣으면 저절로 기록된단다. P키로 도감을 열고, 장비 도감 탭을 눌러 보렴.',
    '아까 내게 판 바지도 찾아봐. 손에서 떠나도 도감엔 남거든.',
    '코인에 여유가 생기면 상점에서 파는 일반 장비도 한 종류씩 사 두는 게 좋아.',
    '그 마을에서만 파는 물건도 있고, 때가 지나면 다시 못 구하는 장비도 있단다.',
    '장비 도감에서 밀짚모자를 확인한 뒤에 별꽃 숲으로 가 보렴. 엘리나가 널 기다리고 있을 게다.'
  ],
  flower:[
    {line:"@하나, 둘… 다섯. 이번엔 줄기도 안 끊겼어.",expression:'happy'},
    {line:"@가운데는 제일 큰 꽃을 놓고… 여기서 묶으면 됐다.\n아주머니 머리에 꼭 맞겠지?",expression:'happy'},
    {line:"@풀 냄새가 좋다… 조금만 누웠다 가야지.",expression:'relieved'}
  ],
  ash:[
    {line:"잎맥이 이어진 곳마다 같은 자국이 나 있어. 표식일까?",expression:'serious'},
    {line:"…옷깃에 꽂아 두자. 이걸 알아보는 사람이 있을 거야.",expression:'serious'},
    {line:"아주머니가 키워 주신 집도, 우리 마을도…\n하룻밤 사이에 다 빼앗겼어.",expression:'sad'},
    {line:"반드시 찾아낼 거야.\n우리 마을을 불태우고 아주머니를 죽인 자들을.",expression:'determined'}
  ],
  rage:[
    {line:"…이제 다 도망갔나.",expression:'serious'},
    {line:"이상하다. 힘을 빼려고 해도 손이 안 펴져.",expression:'worried'}
  ],
 };
 let job,index=0,timer=0,full='',cursor=0,selected=0;
 function close(yes){
  if(!job)return;
  clearTimeout(timer);
  const scene=job.mode==='scene';
  const autoStart=job.mode==='auto'&&job.q.id==='rage';
  const callback=job.finish,parting=job.q.id==='farewell'&&job.mode==='offer';job=null;
  box.close();document.body.classList.remove('leaf-reading');
  if(scene){
   skip.hidden=true;
   callback(yes);
   return;
  }
  Story.paused=false;clearHeldInputs();document.getElementById('world').focus({preventScroll:true});
  if(yes||autoStart)callback();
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
  if(choice){buttons[0].textContent=job.q.confirmLabel||'수락';select(0)}
  else next.querySelector('span').textContent=index<job.lines.length-1||job.mode==='scene'?'다음':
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
 // One portrait always fits in full. Sheets use square cells, one per speaker or expression.
 function setPortrait(src,cols=1,rows=1,cell=0,target=portrait){
  const style=target.style;
  style.backgroundImage='url("'+src+'")';
  if(cols===1&&rows===1){
   style.backgroundSize='contain';
   style.backgroundPosition='center bottom';
   return;
  }
  const offset=(i,count)=>count>1?i*100/(count-1)+'%':'0%';
  style.backgroundSize=cols*100+'% '+rows*100+'%';
  style.backgroundPosition=offset(cell%cols,cols)+' '+offset(Math.floor(cell/cols),rows);
 }
 // First ten cells are shared. The last two are specific to the speaker.
 const common=['neutral','happy','angry','awkward','serious','sad','startled','worried','relieved','determined'];
 const expressions={
  player:[...common,'guilty','holding-back-tears'],
  kyle:[...common,'sarcastic','bashful'],
  knightCommander:[...common,'disappointed','proud'],
  royalCommander:[...common,'assessing','cold-smile']
 };
 const actors=new Map([['모험가','player'],['player','player'],['카일','kyle'],['기사단장','knightCommander'],['수호단장','royalCommander']]);
 function castOf(speaker,id){
  if(actors.has(speaker))return actors.get(speaker);
  if(Object.hasOwn(expressions,speaker))return speaker;
  return Object.hasOwn(expressions,id)?id:null;
 }
 // New, unmarked dialogue has a restrained fallback. Never infer the private royal expressions.
 function infer(actor,text){
  const s=text.trim();
  if(/다행|한숨 돌|안심|무사히 돌아왔|살아 있구나|이제[는]? 괜찮아[.!]/.test(s))return 'relieved';
  if(actor==='player'&&/눈물|울지 않|울면 안|손 좀 잡아/.test(s))return 'holding-back-tears';
  if(/미안|죄송|제 탓|내 탓|잘못했|용서해/.test(s))return actor==='player'?'guilty':'awkward';
  if(actor==='knightCommander'&&/대견|장하|자랑스럽|잘했|훌륭/.test(s))return 'proud';
  if(actor==='knightCommander'&&/실망|자격이 없/.test(s))return 'disappointed';
  if(actor==='kyle'&&/착각하지|쑥스|네 걱정.*아니|별거 아/.test(s))return 'bashful';
  if(actor==='kyle'&&/거뜬하겠|설마.*[?？]|그게 다야|어련하/.test(s))return 'sarcastic';
  if(/멈춰라|그만해!|용서 못|감히|분하다|웃기지 마|가만두지|닥쳐/.test(s))return 'angry';
  if(/괜찮[아으은니나]|걱정|다쳤|다치|상처|위험|비명|무사할|피가|어떡/.test(s))return 'worried';
  if(/잃었|그립|슬프|보고 싶어|떠나버|돌아가셨|숨을 거두|죽었|눈물/.test(s))return 'sad';
  if(/^(?:…|\.)*(?:뭐|네|예|어|헉|정말)[!?？！]|이럴 수가|말도 안|놀랐|설마|[!?]([?!])/.test(s))return 'startled';
  if(/반드시|기필코|꼭 .*겠|포기하지|해내겠|지키겠|가겠습니다|다짐|결심|물러서지/.test(s))return 'determined';
  if(/고마|감사|반가|기뻐|신난다|좋아!|잘했|해냈|축하|하하|웃음/.test(s))return 'happy';
  if(/^(저기|저,|그게|저는…)|곤란|난감|모르겠|어쩌지/.test(s))return 'awkward';
  if(/임무|명령|보고해|낯선|전투|경계|전하|진지|잊지 마|^…+$/.test(s))return 'serious';
  return 'neutral';
 }
 // The city scene starts immediately after the Tears film, before step 12 is saved.
 function afterTears(){
  const j=typeof p!=='undefined'&&p?.story?.journal?.windhaven;
  return j?.rabbitScene==='city'||j?.palaceStep>=12;
 }
 function paintExpression(target,actor,line,requested){
  if(!Object.hasOwn(expressions,actor))return false;
  const player=actor==='player',female=player&&custom.gender==='female';
  const sheet=player?(female?'hero-female':'hero-male'):actor==='kyle'?'kyle':
   actor==='knightCommander'?'knight-commander':'royal-commander';
  const cells=expressions[actor];
  const limited=afterTears();
  const mood=limited?(['happy','angry','serious'].includes(requested)?requested:'neutral'):
   cells.includes(requested)?requested:infer(actor,line);
  const tag=player?'adventurers'+Number(female):actor==='kyle'?'kyle':actor==='knightCommander'?'caldeon-3':'caldeon-14';
  // The return to the caravan has two dedicated close-ups.
  if(!limited&&player&&requested==='apologetic'){
   setPortrait('dialogue/adventurers-apologetic.webp',2,1,Number(female),target);
   target.dataset.face='adventurers-apologetic'+Number(female);
   target.dataset.expression=requested;
  }else if(!limited&&actor==='kyle'&&requested==='camp-serious'){
   setPortrait('assets/story/caldeon/kyle-serious-face.webp',1,1,0,target);
   target.dataset.face='kyle-serious';
   target.dataset.expression=requested;
  }else{
   setPortrait('dialogue/expressions/'+sheet+'.webp',4,3,cells.indexOf(mood),target);
   target.dataset.face=tag;
   target.dataset.expression=mood;
  }
  target.style.transform=player?'scaleX(-1)':'none';
  return true;
 }
 // Captions may only have a display name. Use full titles for names shared with other towns.
 const harvestFaces=new Map(),harvestNames=new Map();
 function registerFaces(sheet,people){
  people.forEach(([id,...labels],cell)=>{
   harvestFaces.set(id,{sheet,cell,span:people.length===1?1:2});
   for(const label of labels)harvestNames.set(label,id);
  });
 }
 registerFaces('village',[
  ['barley_howard','촌장 하워드'],['barley_bruno','농장주 브루노'],
  ['barley_emil','풍차지기 에밀'],['barley_marta','요리사 마르타']
 ]);
 registerFaces('festival',[
  ['barley_lucy','루시'],['barley_theo'],['barley_betty','목동 베티'],['barley_rosie','로지']
 ]);
 registerFaces('gate',[
  ['edda','성문대장 에다','에다와 교대조'],['ren','마부 렌'],['ren_injured'],['lin','신호수 린']
 ]);
 registerFaces('workshop',[
  ['mol','수리공 몰'],['otto','기관사 오토','칼데온의 오토'],
  ['pio','종이장이 피오'],['gara','퇴역병 가람']
 ]);
 registerFaces('ian',[['ian','기록관 이안']]);
 registerFaces('black-cloak',[['black_cloak','검은 망토의 남자']]);
 function portraitMap(){
  return typeof MAPS!=='undefined'&&typeof p!=='undefined'&&MAPS[p?.map]?.storyId;
 }
 function paintHarvest(target,who,npcId){
  let id=npcId||harvestNames.get(who)||who;
  if(!npcId&&portraitMap()==='boriyeoul'){
   if(who==='테오')id='barley_theo';
   if(who==='브루노')id='barley_bruno';
  }
  if(id==='ren'&&portraitMap()==='ag_road')id='ren_injured';
  const face=harvestFaces.get(id);
  if(!face)return false;
  setPortrait('dialogue/harvest/'+face.sheet+'.webp',face.span,face.span,face.cell,target);
  target.dataset.face=id;
  target.dataset.expression='neutral';
  target.style.transform='none';
  return true;
 }
 function paintSpeaker(target,who,line,expression,npcId){
  target.style.aspectRatio="";
  return paintExpression(target,castOf(who,npcId),line,expression)||paintHarvest(target,who,npcId);
 }
 function show(){
  summary.hidden=true;
  historyBar.hidden=job.lines.length<2;
  prev.disabled=!index;
  const entry=job.lines[index],phrase=typeof entry==='string'?entry:entry.line;
  blade.hidden=!entry.lesson;
  blade.dataset.focus=entry.lesson||'';
  if(entry.demonstration&&job.mode==='offer')job.q.onDemonstration?.();
  const npcId=entry.npcId||job.q.npcId;
  const speaker=entry.speaker??(phrase.startsWith('~')?'엘리나':job.q.npc);
  const speakerId=entry.speaker||phrase.startsWith('~')?entry.npcId:npcId;
  const actor=phrase.startsWith('@')?'player':castOf(speaker,speakerId);
  const hero=actor==='player';
  full=phrase.replace(/^[@~]/,'');cursor=0;
  name.textContent=hero?custom.name:speaker;
  card.classList.toggle('ld-right',hero);
  card.classList.toggle('ld-quiet',hero&&['alarm','farewell','ash','rage'].includes(job.q.id));
  const last=portrait.dataset.face;
  const guide=hero&&job.mode==='guide'?({ash:'serious',rage:'angry',flower:'neutral'})[job.q.id]:null;
  const face=entry.caldeonFace??job.q.caldeonFace,capital=Number.isInteger(face)&&face>=0&&face<15;
  const road=entry.roadSpeaker&&window.LeafRoads?.dialogueFace?.(speaker);
  const bust=entry.roadSpeaker&&window.LeafRoads?.dialogueBust?.(speaker);
  portrait.style.aspectRatio=road&&!bust?'136 / 160':'';
  if(entry.guildArt&&/^(miner|herbalist|scout)2?$/.test(entry.guildArt)){
   setPortrait('assets/story/guild/'+entry.guildArt+'.webp');
   portrait.style.backgroundSize='85% auto';
   portrait.style.backgroundPosition='center top';
   portrait.style.transform='none';
   portrait.dataset.face=entry.guildArt;
   portrait.dataset.expression='neutral';
  }else if(bust){
   setPortrait(bust.url,2,2,bust.cell);
   portrait.style.transform='none';
   portrait.dataset.face=bust.url+'-'+bust.cell;
   portrait.dataset.expression='neutral';
  }else if(road){
   const cell=road.y/160*5+road.x/136;
   setPortrait(road.url,5,road.page===0?6:7,cell);
   portrait.style.transform='none';
   portrait.dataset.face='road-'+road.page+'-'+cell;
   portrait.dataset.expression='neutral';
  }else if(!paintExpression(portrait,actor,full,entry.expression??guide)&&(capital||!paintHarvest(portrait,speaker,speakerId))){
   const person=typeof Windhaven!=='undefined'&&
    (Windhaven.npc(npcId)||Windhaven.data.windhaven.npcs.find(n=>n.npcName===speaker));
   const merchant=person&&person.npcId!=='leon'&&(person.npcName===speaker||(!entry.speaker&&job.q.npc===speaker));
   if(merchant)name.textContent=person.npcName;
   const elina=speaker==='엘리나',slot=elina?Number(job.q.id==='farewell'):merchant?person.portrait.index:villagers.indexOf(speaker);
   const sheet=elina?'elina':merchant?'merchants':'villagers',columns=elina?2:3;
   const care=elina&&((job.q.id==='dream'&&index<job.lines.length-1)||(job.q.id==='heal'&&(job.mode==='offer'||index<4)));
   const mira=npcId==='miraHarbor';
   const sentry=capital&&npcId==='caldeonGuard';
   const caravan=({'로웬':'rowen','마리엔':'marien','테오':'theo'})[speaker];
   const angryRowen=caravan==='rowen'&&(entry.expression==='angry'||(!entry.expression&&infer(null,full)==='angry'));
   const key=npcId==='caldeonMilly'?'caldeon-milly':angryRowen?'rowen-angry':caravan||(sentry?'gate-guard':capital?'caldeon-'+face:mira?'miraHarbor':care?'elina-care':sheet+slot);
   portrait.dataset.face=key;
   portrait.dataset.expression=angryRowen?'angry':care?'worried':'neutral';
   if(npcId==='caldeonMilly')setPortrait('assets/story/caldeon/milly-face.webp');
   else if(caravan)setPortrait('assets/story/remorse/'+(caravan==='marien'?'marien-warm':key)+'-face.webp');
   else if(sentry)setPortrait('assets/story/caldeon/gate-guard.webp');
   else if(capital)setPortrait('assets/story/caldeon/portraits.webp',4,4,face);
   else if(mira)setPortrait('assets/story/harbor/mira.webp');
   else if(care)setPortrait('dialogue/elina-care.webp');
   else if(slot>=0)setPortrait('dialogue/'+sheet+'.webp',columns,columns===3?2:1,slot);
   else{
    // An offscreen voice (???) has no visible identity. Never sample a negative cell.
    portrait.dataset.face='unknown';
    portrait.style.backgroundImage='none';
    portrait.style.backgroundSize='contain';
    portrait.style.backgroundPosition='center bottom';
   }
   portrait.style.transform=mira?'scaleX(-1)':'none';
  }
  // A change of expression alone must not make the person slide in again.
  if(last!==portrait.dataset.face){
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
  // Only explicitly optional merchant greetings are one-time. Quest offers,
  // reports and help must never run their settlement just because an NPC was met.
  const npc=q.npc,hero=p;
  if(q.onceGreeting===true&&mode==='field'&&npc&&npc!=='모험가'){
   const met=(hero.helpSeen??={}).npcs??={};
   if(Object.hasOwn(met,npc)){finish();return}
   const accept=finish;
   finish=()=>{if(p!==hero)return;met[npc]=true;accept();if(typeof save==='function')save()};
  }
  const choice=!!q.confirmLabel||mode==='offer'&&(q.id==='meal'||(q.total>0&&!['rage','ash','boss'].includes(q.id)));
  const outsideDream=q.id==='dream'&&['inside','entered'].includes(p.story?.prologue);
  const report=reports[q.id];
  const lines=mode==='report'?(Array.isArray(report)?report:[report||'잘했어.']):
   mode==='guide'?[guide]:outsideDream?[
    '어서 와. 머리에 풀잎이 다 붙었잖니.\n이리 와 봐, 떼어 줄게.',
    {line:'@아주머니, 혹시 저 나무에서 빛나는 잎이 떨어지는 거 보셨어요?',expression:'neutral'},
    '빛나는 잎? 글쎄… 무슨 꿈을 꿨니?',
    {line:'@하늘을 다 덮을 만큼 커다란 나무였어요.\n끝이 둘로 갈라진 잎이 손에 닿자마자 눈이 떠졌어요.',expression:'serious'},
    ...story.dream.slice(3)
   ]:story[q.dialogueKey||q.id]||q.fieldLines||[q.line];
  job={q,lines,choice,finish,mode,brief:Story.brief(q,mode)};index=0;
  clearHeldInputs();Story.paused=true;document.body.classList.add('leaf-reading');
  box.showModal();show()
 }
 // The parent sequence owns the pause, camera and final settlement.
 function scene(lines,finish){
  if(job||!started)return false;
  job={q:{id:'scene'},mode:'scene',lines,finish,choice:false};
  index=0;skip.hidden=false;
  document.body.classList.add('leaf-reading');
  box.showModal();show();return true;
 }
 function cancelScene(){if(job?.mode==='scene')close(false)}
 skip.onclick=cancelScene;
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
 return {open,scene,cancelScene,paintSpeaker,active:()=>!!job};
})();
