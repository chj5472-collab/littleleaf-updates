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
  <button type="button" class="ld-next"><kbd>Space</kbd><span>다음</span><i></i></button>
  <div class="ld-choices" hidden><button type="button">수락</button><button type="button">거절</button></div>
 </section>`;
 document.body.append(box);
 const find=s=>box.querySelector(s),card=find('.ld-card'),portrait=find('.ld-portrait'),name=find('#ld-name'),line=find('#ld-line'),next=find('.ld-next'),choices=find('.ld-choices');
 const buttons=[...choices.children];
 const villagers=['베론','루미','로빈','미아','던컨','레온'];
 const story={
  dream:['일어났니? 오늘은 평소보다 늦잠을 자는구나.\n무슨 꿈이라도 꿨니?',
   '@…아주머니? 여기는…….',
   '네 방이지, 어디긴.\n어디 보자. 열은 없는 것 같은데…',
   '@커다란 나무가 있었어요. 꼭 하늘을 떠받치고 있는 것처럼요.',
   '@거기서 잎이 하나 떨어졌는데…\n제 손에 닿는 순간 눈이 떠졌어요.',
   '그래서 그렇게 손을 꼭 쥐고 있었구나.',
   '자, 손 좀 펴 봐. 따끈한 빵을 쥐여 줄 테니.\n다 먹고 마을로 나오렴.'],
  meal:['어머, 입가에 빵 부스러기 좀 봐.\n잠깐만, 털어 줄게.',
   '@아주머니, 저 이제 혼자서도 할 수 있다니까요.',
   '그럼 다 큰 우리 아이한테 부탁 하나 할까?\n베론 아저씨께 이 도시락을 전해 주겠니?'],
  farm:['엘리나가 또 내 몫까지 챙겼구나. 고맙다.','내가 밥을 먹는 동안 저 밭에서 당근 세 뿌리만 뽑아 줄래?'],
  flower:['올해도 숲에 하얀 별꽃이 피었을까?\n네가 어릴 때 그 꽃으로 화관을 만들어 주곤 했는데.',
   '@기억나요! 이번엔 제가 만들어 드릴게요.',
   '그럼 다섯 송이만 부탁할게.\n어두워지기 전에 꼭 돌아와야 한다.'],
  alarm:['여기 있었구나! 한참을 찾았어!','@로빈? 숨부터 좀 돌려. 무슨 일이야?',
   '마을에 불이 났어! 엘리나 아주머니가 아직 집에 계셔. 어서 가!'],
  farewell:['…왔구나. 다친 데는 없니?',
    '@아주머니! 잠깐만요. 제가 사람을 불러올게요.',
    '아니, 잠깐만… 손 좀 잡아 주겠니?',
    '@저 왔어요. 별꽃도 따 왔어요.\n아직 화관을 못 만들었는데…',
    '참 예쁘다… 우리 착한 아이.',
    '넌 무엇이든 해낼 수 있단다.\n그러니… 네가 얼마나 좋은 아이인지 잊지 마렴.',
    '@…아주머니?\n아주머니, 제 손 좀 다시 잡아 주세요.'],
  ash:['이 잎… 꿈에서 본 잎이랑 똑같이 생겼어.\n그런데 왜 이렇게 새까맣지?','불탄 집마다 한 장씩 떨어져 있어.\n하나 챙겨 두자.'],
  rescue:['그렇게 휘두르다간 네 손이 먼저 부러지겠다.',
    '@비켜 주세요. 전 더 강해져야 해요.',
    '잠깐. 그 검은 잎은 어디서 났지?',
    '@우리 마을에서요. 이걸 두고 간 녀석들을 찾고 있어요.',
    '…내 이름은 레온이다. 따라와라.\n우선 네 몸을 지키는 법부터 배우자.'],
  gate:['이제 열 번째 고비를 넘었구나.\n갈림길에서 첫 직업을 선택할 수 있다.',
    '@선생님. 다음에 만날 땐 제가 먼저 알아볼게요.',
    '그래. 그땐 네가 어떤 길을 걸어왔는지 들려다오.\n오른쪽 포탈로 가거라.']
 };
 const reports={farm:'뿌리가 하나도 안 끊겼네! 손끝이 야무지구나.',grass:'이제 당근밭이 좀 조용해졌네. 고맙다!',fruit:'바로 그 열매야. 저 높이까지 뛰다니 대단한걸!',stone:'딱 맞았어! 이제 멀리 있는 녀석도 걱정 없겠다.',heal:'이제 얼굴에 핏기가 좀 도네. 아프면 참지 마.',flower:'다섯 송이 다 모았다!\n아주머니가 좋아하시겠지?',ash:'반드시 찾아낼 거야. 우리 마을을 이렇게 만든 녀석들을.',rage:'…얼마나 더 싸워야 하는 거지?',skill:'좋아. 손에서 돌을 놓는 순간을 기억해 둬라.',avoid:'잘했다. 피할 자리를 먼저 보는 게 중요하지.',hunt:'혼자서도 제법 하는구나. 오늘은 여기까지다.',test:'저 동굴 안쪽을 봐라. 저게 마지막 시험이다.',boss:'저 녀석에게서도 검은 잎이 나왔군. 야영지로 돌아가자.'};
 let job,index=0,timer=0,full='',cursor=0,selected=0;
 function close(yes){
  if(!job)return;
  clearTimeout(timer);
  const callback=job.finish;job=null;
  box.close();document.body.classList.remove('leaf-reading');
  Story.paused=false;clearHeldInputs();document.getElementById('world').focus({preventScroll:true});
  if(yes)callback();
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
  else next.querySelector('span').textContent=index===job.lines.length-1?'닫기':'다음';
 }
 function type(){
  const c=full[cursor++];
  line.textContent=full.slice(0,cursor);
  if(cursor%3===1&&!/\s/.test(c))leafSound.play('leafText');
  if(cursor>=full.length)return reveal();
  timer=setTimeout(type,/[.?!…]/.test(c)?108:32);
 }
 function show(){
  const phrase=job.lines[index],hero=phrase.startsWith('@')||job.q.npc==='모험가';
  full=phrase.replace(/^@/,'');cursor=0;
  name.textContent=hero?custom.name:job.q.npc;
  card.classList.toggle('ld-right',hero);
  const elina=job.q.npc==='엘리나',slot=hero?Number(custom.gender==='female'):elina?Number(job.q.id==='farewell'):villagers.indexOf(job.q.npc);
  const sheet=hero?'adventurers':elina?'elina':'villagers',columns=sheet==='villagers'?3:2;
  // Elina checks on the dreamer before smiling again as she offers bread.
  const care=sheet==='elina'&&job.q.id==='dream'&&index<job.lines.length-1;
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
  type()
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
  const lines=outsideDream&&mode!=='guide'?[
   '어서 와. 머리에 풀잎이 다 붙었잖니.\n이리 와 봐, 떼어 줄게.',
   '@아주머니, 혹시 저 나무에서 빛나는 잎이 떨어지는 거 보셨어요?',
   '빛나는 잎? 글쎄… 무슨 꿈을 꿨니?',
   '@하늘을 다 덮을 만큼 커다란 나무였어요.\n거기서 떨어진 잎이 손에 닿자마자 눈이 떠졌어요.',
   '그래서 빈손을 그렇게 꼭 쥐고 있었구나.',
   '자, 손 좀 펴 봐. 따끈한 빵을 쥐여 줄 테니.\n다 먹고 마을로 나오렴.'
  ]:mode==='report'?[q.id==='flower'?'@'+reports.flower:reports[q.id]||'잘했어.']:mode==='guide'?[guide]:story[q.id]||[q.line];
  job={q,lines,choice,finish};index=0;
  clearHeldInputs();Story.paused=true;document.body.classList.add('leaf-reading');
  box.showModal();show()
 }
 card.onclick=e=>{if(!e.target.closest('.ld-choices'))advance()};
 buttons.forEach((b,i)=>{b.onclick=()=>close(i===0);b.onpointerenter=()=>select(i)});
 box.oncancel=e=>{e.preventDefault();close(false)};
 window.addEventListener('keydown',e=>{
  if(!job||e.altKey||e.metaKey||e.ctrlKey||e.code==='F11')return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape')return close(false);
  if(!choices.hidden&&['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return select(1-selected);
  if([bindings.talk,'Space','Enter','NumpadEnter'].includes(e.code)){
   if(!choices.hidden)close(selected===0);else advance();
  }
 },true);
 return {open,active:()=>!!job};
})();
