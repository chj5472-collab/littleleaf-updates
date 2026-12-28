'use strict';
// The original field packs own cast art, encounter data and stable map IDs.
// Only this ledger owns route progress. Legacy chapter objects remain untouched.
window.LeafJobChapters=(()=>{
 const paths={
  warrior:['dawnwall'],
  mage:['stillwater','wordfall','unbound','vowelspring'],
  archer:['pinewatch','reedveil','saltflight','nightpine'],
  fighter:['emberstep','tidebreak','cinderpit','openhand']
 };
 const teachers={warrior:'브란',mage:'세라',archer:'리안',fighter:'단'};
 const oaths={
  mage:['물에 비친 글씨가 보이니? 방금 자네가 생각한 말이야.','…제 이름이 사라지고 있어요.','그래. 기억을 훔쳐 가는 자가 있어. 내 곁에서 마법으로 흩어진 기억을 찾아 주겠니?'],
  archer:['배가 닿자마자 숲부터 살피더구나. 무슨 소리를 들었니?','새가 세 번 울었어요. 그런데 똑같은 소리로 세 번이나….','잘 들었다. 조난 신호야. 솔바람의 궁수로서 나와 함께 길을 열어 주겠니?'],
  fighter:['손을 펴 봐라. 손바닥에 손톱 자국이 깊구나.','주먹을 풀면 제가 지키려던 것까지 놓쳐 버릴까 봐요.','그럼 놓쳐도 다시 잡는 법부터 익히자. 청운도에서 격투가의 수련을 시작하겠느냐?']
 };
 // Five clues follow the actual order of the district, including its quiet site.
 const tales={
  stillwater:['기억을 적시는 물','기록사 이나','아침마다 시민 명부가 젖어요. 오늘은 제 동생의 이름이 지워졌죠.',
   '등불 아래에 뒤집힌 이름이 떠 있다.','종이 울릴 때마다 한 글자가 떨어진다.','서고의 대출 장부에 내 이름이 있다. 온 적도 없는데.','유리 안쪽에 빗방울이 맺혔다.','호수 밑에서 누가 내 목소리로 도와 달라고 했다.',
   '제 동생이 저를 알아봤어요! 그런데 동생 손에 쥐여 있던 이 활자, 별활자 마을 것이에요.'],
  wordfall:['읽을 수 없는 편지','조판사 나림','고향에 보낸 편지를 돌려받았어요. 글씨는 그대로인데 낭독하면 다른 사람의 유언이 들려요.',
   '과일 그림자가 낱말 모양으로 벌어졌다.','피리가 내 이름의 끝음만 되풀이한다.','젖은 판에서 글자를 빼내자 누군가 한숨을 쉬었다.','망원경에 별 대신 흰 종이가 보인다.','마지막 쉼표가 검은 잎처럼 날아갔다.',
   '활자에 새겨진 건 주소였군요. 무명성 제본소에서 편지를 통째로 갈라 쓰고 있어요.'],
  unbound:['찢어진 첫 장','제본사 루','여기 들어온 책들은 첫 장이 없어요. 태어난 날을 빼앗긴 사람들은 돌아갈 집을 잊어버리죠.',
   '낱장들이 바람을 거슬러 날고 있다.','거울에 대니 엘리나 아주머니의 필체가 보였다.','풀 속에서 타다 남은 잎맥을 건졌다.','책등마다 같은 날이 찍혔다. 마을이 습격당한 날.','빈 책을 펼치자 작게 심장 소리가 난다.',
   '심장 소리 사이에 숨 쉬는 소리가 있군요. 첫숨의 샘으로 가세요. 그 목소리의 주인을 찾을 수 있을 거예요.'],
  vowelspring:['내 목소리의 주인','교관 세라','샘이 모아 둔 목소리들이 부르고 있어. 저 목소리가 무슨 말을 하든 네 대답은 네가 골라.',
   '풀잎들이 서로 다른 이름을 부른다.','이건 내가 꾸던 꿈의 첫 소리야.','내가 살려 달라 외쳤던 순간의 메아리다.','빈 무대에서 아이가 작별 인사를 했다.','둑 너머로 검은 잎이 수천 장이나 쌓여 있다.',
   '모든 목소리를 하나로 묶는 주문이었어. 네가 그 매듭을 풀었구나. 이제 사람들이 자기 말로 이야기를 다시 쓸 수 있겠지.'],
  pinewatch:['세 번째 울음','초소장 자작','우리 정찰병이 만든 신호가 돌아왔어. 정작 신호를 보낸 녀석은 어제부터 여기 누워 있거든.',
   '가시 끝에 끊어진 깃줄이 걸려 있다.','젖은 발자국이 물가에서 시작해 물가에서 끊긴다.','다리 아래에 버려진 나팔을 찾았다.','봉화대에 새 발목 고리가 가득하다.','고리에 엘룬의 흰 털이 끼었다.',
   '흰뿔지기도 고리에 묶여 있었구나. 이 매듭은 갈대나루 새잡이들이 쓰는 방식이야.'],
  reedveil:['새장에 갇힌 전령','수의사 나리','새들이 돌아오는데 다들 발목을 절어요. 고리 안쪽에 작은 바늘이 숨겨져 있어요.',
   '버들잎으로 싼 화살촉이 떠내려온다.','빈 둥지에 검은 피가 굳어 있다.','그물의 코마다 깃털이 매달려 있다.','치료 기록에서 같은 문양을 찾았다.','모래톱 밑에 새장이 묻혀 있다.',
   '바늘을 뺀 새가 곧장 날아갔어요. 흰벌 염전 쪽이에요. 부디 저 아이의 집을 찾아 주세요.'],
  saltflight:['깃털 한 장의 값','정찰병 유라','경매장에 나온 물건은 새가 아니야. 새가 기억하는 길이지. 주문한 자들은 피난로만 골라 사.',
   '소금에 찍힌 군화가 거꾸로 놓였다.','수로 아래에 흰 깃털이 쌓였다.','거래 장부에 우리 마을 이름이 있어.','돛에 검은 잎을 그려 넣었다.','불화살의 방향이 섬 쪽을 향한다.',
   '구매 명단에 서린이 있어. 피난민을 실어 나르던 뱃사람인데… 밤솔섬에서 직접 물어보자.'],
  nightpine:['길을 지우는 화살','검은 망토 서린','내가 길을 사들인 건 맞아. 바다 위에서 저들에게 보여 줄 가짜 길이 필요했거든.',
   '갯벌에 작은 신발 자국들이 이어진다.','바람 통로에 가짜 신호기가 있다.','지붕은 비었지만 밥은 따뜻하다.','해안 불빛을 하나씩 끄자 다른 길이 드러났다.','검은 돛 뒤로 피난선이 숨었다.',
   '마지막 배가 무사히 건넜어. 네가 쏜 화살이 끊은 건 추적선의 돛줄 하나지만, 건너편에선 그걸 평생 기억할 거야.'],
  emberstep:['숨이 멎은 가마','도공 봄이','가마에서 불 대신 숨소리가 나요. 잠들었던 동생이 그 소리에 맞춰 숨을 쉬지 않게 됐어요.',
   '흙 속에서 작은 진동이 올라온다.','옹기마다 똑같은 금이 갔다.','식은 재 속에 손바닥 자국이 남았다.','수로 물결이 거꾸로 흐른다.','돌계단에 귀를 대니 종소리가 두 번 울린다.',
   '동생이 숨을 쉬어요! 그런데 저 박자… 물굽이 도장에서 시합할 때 울리는 북소리랑 같아요.'],
  tidebreak:['한 박자 늦은 파도','권사 무간','상대가 쓰러지고 나서야 주먹이 나간다. 내 몸이 남의 장단을 따라가고 있어.',
   '갯돌이 두 번씩 부딪힌다.','잔교 한가운데서 물살이 멈춘다.','물풀이 한쪽으로만 눕는다.','뱃고동에 검은 가루가 끼었다.','둑에서 북을 치는 그림자가 보인다.',
   '한 박자를 비워 두니 내 몸이 돌아왔어. 이 장단을 처음 연주한 곳이 잔불 투기장이야.'],
  cinderpit:['패배를 잊은 왕','의무관 연두','강철은 결승이 끝난 뒤로 한 번도 잠을 못 잤어요. 함성이 잦아들면 다시 싸우러 가요.',
   '대기실에 풀지 않은 붕대가 쌓여 있다.','연습용 목인이 지쳐 멎었다.','관중석 밑에 깨진 북채가 있다.','강철의 옷에서 어린아이 편지를 찾았다.','딸이 쓴 편지다. 아빠, 져도 괜찮아.',
   '강철이 링에서 내려와 편지를 읽고 있어요. 큰북을 울리는 사범님을 흙꽃 수련원에서 찾아 주세요.'],
  openhand:['주먹을 펴는 날','사범 단','태산 사범은 제자 하나를 잃고 모두의 호흡을 맞추려 했다. 누구도 홀로 쓰러지지 않도록.',
   '진흙에 서로 다른 크기의 손이 찍혔다.','벽 너머에서 숨이 가쁘게 샌다.','제자들의 출석부에 한 이름만 번졌다.','가마에서 검은 잎 모양의 북채가 나왔다.','북가죽에 손을 대자 심장 소리가 멎었다.',
   '저마다의 숨을 되찾았구나. 네 손을 보아라. 이제는 주먹을 펴도 그 누구의 손도 놓치지 않는군.'],
  dawnwall:['닫지 못한 동문','교관 브란','단장님이 보내셨구나. 아르덴이 쓰러진 날, 동문에도 같은 잎이 날아들었다. 그날 명령서부터 찾자.',
   '마차 자국이 병영 쪽으로 이어진다.','바위 틈에 명령서의 붉은 봉인이 끼어 있다.','초소 일지에 햇살잎 마을의 이름이 있다.','병영 벽에 아르덴의 서명이 남았다.','명령은 문을 닫으라는 것이었다. 주민들이 아직 밖에 있는데.',
   '볼트가 명령을 어겨 동문을 열었다. 그 덕에 살아남은 아이가 바로 나야. 자네 역시 검을 들기 전에 누구를 살릴지부터 정해야 한다.']
 };
 // Ordered by field, not by discovery order. The three objects share one scene.
 const evidence={
  stillwater:['젖은 등잔|떨어진 종추|대출 대장|금 간 유리|물속의 거울','회원증|대출 도장|반납함','물기를 닦으니 이름이 바로 읽힌다. 이나 씨 동생의 이름이다.|종추에 작은 글자가 새겨져 있다. 도서관 청구 기호잖아?|대출 날짜는 내일. 반납 날짜는… 내가 태어난 날이다.|빗방울을 한데 모으자 호수 바닥으로 가는 길이 비쳤다.|내가 한 번도 부른 적 없는 노래다. 그런데 다음 소절을 알고 있어.|이제 이름을 불러도 내 목소리만 돌아온다. 명부를 말리러 가자.'],
  wordfall:['과일 껍질|망가진 피리|인쇄판|망원경|교정쇄','피리 마개|갈대 관|바람구멍','껍질을 펴 보니 편지의 첫 줄이 나타났다. 엄마, 잘 지내죠?|구멍 하나를 막자 낯선 사람이 울음을 삼키는 소리가 났다.|판 아래에 두 장이 겹쳐 있다. 살아 있는 사람과 죽은 사람의 편지다.|렌즈 너머로 작은 활자들이 줄지어 기어간다.|뒤에서부터 읽으니 목소리의 주인이 어디 있는지 알겠어.|봉투 속에서 다시 잉크 냄새가 난다. 나림 씨의 편지를 돌려드리자.'],
  unbound:['뜯긴 종이|청동 거울|마른 풀잎|책등|빈 동화책','뒤집힌 판|검은 실|접지선','종이마다 모서리가 닳았다. 누군가 매일 펼치던 페이지였어.|이 글씨… 아주머니가 내 도시락에 붙여 주던 쪽지와 똑같아.|잎을 빛에 대 보니 잎맥 사이에 글자가 빼곡하다.|그날을 기점으로 사람들의 첫 장이 바뀌었구나.|책을 덮자 소리가 멎는다. 열면 다시 뛴다. 안에 누가 있어!|페이지가 저마다 다른 책으로 돌아간다. 내 손엔 한 장만 남았다.'],
  vowelspring:['부르는 잎|조개껍데기|어린 발자국|빈 객석|검은 잎더미','무대 대본|작은 의자|객석 표','내 이름을 부르는 쪽으로 걸을수록 다른 사람의 기억이 떠올라.|아주 어릴 적 내 목소리다. 웃고 있구나.|그때 누가 내 손을 잡아 줬더라. 따뜻했던 것만은 기억나.|아이의 자리에는 표가 두 장 놓여 있다. 한 장은 내 몫이다.|목소리마다 잎 하나가 떨린다. 그걸 한데 잡아당기는 실이 보여.|내 목소리가 자꾸 떨린다. 그래도 이번엔 끝까지 내 말로 해냈어.'],
  pinewatch:['깃줄|젖은 모래|신호 나팔|발목 고리|흰 털','꺼진 화로|연통|횃불걸이','매듭이 세 개다. 정찰병이 남긴 구조 신호와 같아.|발끝이 전부 물을 향한다. 돌아온 자국은 어디 있지?|불어 보지 않아도 바람만 불면 소리가 난다. 저 새 울음이다.|고리를 달아 놓고 새가 어느 쪽으로 나는지 지켜본 건가?|털이 아직 따뜻하다. 여기서 실랑이를 벌인 지 얼마 안 됐어.|고리를 자르자 울음이 딱 두 번 들렸다. 이번엔 무사하다는 신호다.'],
  reedveil:['버들잎 꾸러미|둥지|그물 매듭|치료 기록|모래 속 쇠창살','새 깃털|치료 일지|빠진 바늘','화살촉 끝이 뭉툭하다. 산 채로 잡으려 했구나.|피가 굳은 쪽은 언제나 왼쪽 발목 자리다.|실 한 가닥을 당겼더니 먼 둥지까지 한꺼번에 흔들렸다.|다친 새들이 마지막으로 날아간 날이 전부 같아.|물이 차오르고 있어. 저 안에 아직 새가 남아 있다!|새 한 마리가 날지 않고 내 옆에 앉는다. 천천히 가자.'],
  saltflight:['군화 자국|흰 깃털|거래 장부|접힌 돛|그을린 살대','낙찰표|노선도|돈주머니','누가 신발을 거꾸로 신고 걸었어. 추적을 따돌리려고.|깃대가 잘렸다. 바람을 타는 방향을 바꿔 놓은 거야.|사람 수보다 배가 몇 척인지 더 비싸게 쳐 주고 있어.|돛을 펼치면 멀리 있는 등대에서도 보일 크기다.|셋을 포개 보니 등대가 한 바퀴 도는 사이에 뱃길이 드러난다.|등대가 멎었다. 이제 이 명단을 유라에게 가져가야 해.'],
  nightpine:['작은 발자국|신호기|밥그릇|가려진 등불|돛줄','빈 바구니|밥상|숨은 쪽문','두 걸음마다 어른 발자국이 멈춘다. 아이를 기다린 거야.|빨간 천을 올리자 멀리서 추적선이 뱃머리를 돌렸다.|밥상 밑에 아이가 그린 작은 배가 있다. 모두 웃고 있어.|불을 끈 쪽으로 노 젓는 소리가 지나간다. 숨을 죽이자.|돛줄 하나만 끊으면 바람을 타고 저쪽을 가릴 수 있어.|배 한 척에서 작은 손이 올라왔다. 나도 활을 내려놓고 손을 흔들었다.'],
  emberstep:['울리는 바닥|금 간 옹기|손바닥 자국|거꾸로 흐르는 물|돌계단','불씨통|재 더미|가마 문','땅이 울릴 때마다 가슴이 조여 온다.|손가락으로 금을 쓸자 가마 쪽에서 대답하듯 불꽃이 튄다.|작은 손 옆에 더 큰 손자국이 있다. 누군가 꺼내려 했어.|물에 손을 넣으니 손목에서 뛰던 맥이 자꾸 느려진다.|두 번 사이의 짧은 틈. 저때 숨을 내쉬면 돼.|쌓인 재 위에 작고 동그란 숨 자국이 생겼다. 아이가 숨을 쉰다!'],
  tidebreak:['젖은 갯돌|잔교 틈|쓰러진 물풀|뱃고동|그림자 드리운 둑','고동관|가루 봉지|풀무','첫 소리는 파도다. 두 번째는 파도를 흉내 낸 북소리다.|물결이 멎는 순간만 내 몸이 가볍다.|물풀에 걸린 끈이 공방 쪽으로 팽팽히 당겨져 있다.|가루가 목에 달라붙자 나도 같은 장단을 내뱉게 된다.|북채가 내려오기 직전에 손을 펴자 숨을 돌릴 틈이 생겼다.|파도가 밀려온다. 이번엔 기다렸다가 내가 먼저 내디뎠다.'],
  cinderpit:['감긴 붕대|연습 목인|부러진 북채|낡은 도복|아이의 편지','목인의 축|매달린 추|연습 일지','붕대에 오늘 날짜가 세 번이나 적혀 있다.|목인의 팔을 내려도 추 하나가 자꾸 도로 잡아당긴다.|부러진 끝에 피가 묻어 있다. 치는 사람도 멈출 수 없었나 봐.|옷 안쪽 주머니가 다 닳았다. 자주 꺼내 읽었겠지.|글씨가 꾹꾹 눌려 있다. 이 편지는 내가 직접 전해야겠어.|강철이 천천히 무릎을 꿇었다. 편지를 건네자 처음으로 눈을 감았다.'],
  openhand:['손도장|갈라진 벽|출석부|깎인 북채|팽팽한 북가죽','출석부|빈 방석|등잔 밑 쪽지','손 모양은 다 다른데 손가락이 굽은 각도까지 똑같아.|벽을 두드렸다. 반대편에서 제각기 다른 박자로 대답이 온다.|지운 이름 옆에 매일 출석 표시가 남아 있다.|북채를 쥐니 손이 저절로 오므라든다. 내려놓자.|내 손을 펴면 소리가 조금씩 약해진다. 손바닥으로 울림을 막자.|아무도 구령을 외치지 않는다. 제자들이 하나둘 스스로 일어섰다.'],
  dawnwall:['바퀴 자국|붉은 봉인|초소 일지|긁힌 서명|찢긴 명령서','낡은 군번줄|녹슨 열쇠|교대 일지','짐을 가득 실었는데도 성 밖으로 나간 흔적이 없다. 성문 앞에서 돌렸어.|인장이 반으로 갈라졌다. 다른 절반은 명령을 받은 쪽에 있을 거야.|실종자 명단 뒤에 작은 글씨가 있다. 동문으로 아이부터.|서명 밑에 한 줄이 더 긁혀 있다. 책임은 내가 진다.|빗장을 건드린 흔적은 안쪽에 있다. 누군가 일부러 문을 열었구나.|문턱에 작은 칼자국이 남았다. 아이들 키를 재던 눈금이다. 브란 교관님께 여쭤보자.']
 };
 const all=new Map();
 const journal=()=>p.story?.journal;
 const job=()=>p.job||journal()?.windhaven?.arrivedJob;
 const data=()=>journal()?.pilgrimage;
 const map=()=>MAPS[p.map];
 const at=key=>map()?.storyId===key;
 const start=key=>key==='dawnwall'?'caldeonAcademy':'landing_'+job();
 const valid=()=>!!journal()&&p.level>=10&&!!paths[job()]&&(p.job?job()==='warrior'?journal().harvest?.i===22:journal().windhaven?.arrivedJob===p.job||!!p.story.history?.['windhaven:24']:!!oaths[job()]);
 const active=()=>valid()&&!p.secondJob?all.get(paths[job()].find(k=>!all.get(k)?.completed())||paths[job()].at(-1)):null;
 const eligible=key=>valid()&&p.job===job()&&paths[job()].some((k,i,a)=>key===k&&(i===0||all.get(a[i-1]).completed()));
 const serial=key=>data()?.[key]?.step||0;
 const tally=key=>data()?.[key]?.count||0;
 const rowOf=key=>all.get(key).plan().rows[serial(key)];
 const levelXP=lv=>Math.round(xpToNextLevel(lv)*.2);
 function field(key,pack){
  const plan={...pack,rows:[]};
  const completed=()=>plan.rows.length>0&&serial(key)>=plan.rows.length;
  function current(){
   if(active()!==api||!p.job)return;
   if(completed())return {map:key,target:'teacher',label:p.level>=30?'2차 전직 선택':'30레벨 달성 후 교관에게 돌아가기',id:'vow:'+key,
     title:'두 번째 맹세',total:1,kind:'talk',level:30,promotion:true};
   return rowOf(key);
  }
  function bind({book,scene}){
   if(!tales[key]||!book)return true;
   const [title,who,opening,...lines]=tales[key],base=book.level;
   const speaker=Object.keys(plan.people).find(n=>plan.people[n]===who);
   if(!speaker)throw Error(key+' '+who);
   plan.people.teacher=teachers[book.job];
   const [items,sites,insights]=evidence[key].map(part=>part.split('|'));
   let rows=plan.rows=[];
   function add(map,level,kind,label,line,target,total=1){
    rows.push({id:'vow:'+key+':'+rows.length,title:rows.length?title+' · '+plan.places[map]:title,map,level,kind,label,line,target,total,who:speaker});
   }
   add(key,base,'talk',who+' 만나기',opening,speaker);
   for(let i=1;i<=5;i++){
    const id=book.areas[i],lv=base+i-1,area=plan.places[id],inspect=i===scene;
    const n=inspect?3:[60,70,80,90][book.part];
    const hunt=book.hunts?.find(h=>h.id===id);
    const targets=Array.from(new Set((hunt?.slots||[]).map(m=>plan.enemies[m.monsterId])));
    add(id,lv,inspect?'inspect':'kill',inspect?area+' 단서 조사':(targets.join(' · ')||area)+' 토벌',lines[i-1],inspect?key+'_clue':'*',n);
    if(inspect)rows.at(-1).sites=sites;
    add(id,lv,'inspect',items[i-1]+' 살펴보기',insights[i-1],key+'_seal',1);
    rows.at(-1).sites=[items[i-1]];
   }
   const boss=Object.keys(plan.enemies).at(-1);
   add(book.areas[6],base+4,'kill',plan.enemies[boss]+' 처치',insights[5],boss);
   add(key,base+4,'talk',who+'에게 보고',lines.at(-1),speaker);
   return true;
  }
  function record(slot,id,e){
   const q=current();
   if(!q||q.id!==id||!at(q.map)||slot!==activeCharacterSlot||!started||p.hp<=0||q.kind!==e.kind||tally(key)>=q.total)return false;
   const s=data()?.[key];if(!s)return false;
   if(e.kind==='kill'){
    const m=e.mob;
    if(!m||!mobs.includes(m)||m.alive!==false||m.paid||m.roadMap!==q.map||m.source!==key||m.roadSlot!==slot||!m.road||q.target!=='*'&&q.target!==m.monsterId)return false;
   }else if(e.kind==='inspect'){
    if(!Array.from({length:q.total},(_,i)=>q.target+'_'+(i+1)).includes(e.key)||s.seen.includes(e.key))return false;
    s.seen.push(e.key);
   }else return false;
   s.count++;return true;
  }
  const api=Object.freeze({key,plan:()=>plan,bind,current,record,completed,canEnter:()=>eligible(key),atLeon:()=>false,atMentor:()=>false,
   log:()=>plan.rows.slice(0,serial(key)).map(q=>describe(q,true))});
  all.set(key,api);return api;
 }
 const ready=q=>q.kind==='talk'||tally(active().key)>=q.total;
 function describe(q,done){
  const key=mapKey(q),id=Story.ids[q.map],count=done?q.total:tally(key),leveling=q.promotion&&p.level<30;
  return {id:q.id,type:'main',title:q.title,level:q.level,npc:all.get(key)?.plan().people[q.who||q.target]||teachers[job()],map:id,
   region:MAPS[id]?.name||q.map,description:done?q.line:q.sites?.length===3?q.sites.join(' · ')+' 조사':q.label,status:done?'completed':!leveling&&ready(q)?'ready':'active',
   objectives:[{kind:leveling?'level':q.kind,label:q.label,count:leveling?p.level:count,total:leveling?30:q.total}],
   claimed:done,reward:q.promotion?null:{xp:levelXP(q.level),coins:0,items:[]}};
 }
 const mapKey=q=>q.id.split(':')[1];
 // The former capital-road instructors are retired. A single training record
 // follows the hero between both high-level towns, including earlier saves.
 const lessons={
  darkKnight:['abyssJudgment','심연의 심판','abyssJudgmentQuest','검을 들어라. 어둠에 휘둘리지 않으려면 마지막 일격까지 눈을 뜨고 있어야 한다.'],
  druid:['druidWorldTree','세계수 강림','worldTreeQuest','뿌리가 뻗어 가는 소리를 들어 봐. 시끄러운 전장에서도 그 소리를 놓치지 마.'],
  heavyArcher:['siegeMarch','공성 행진','siegeMarchQuest','활시위를 당기기 전에 화살이 지날 길부터 보아라. 성문만 한 활도 원리는 같다.'],
  shadowArcher:['shadowLegion','그림자 군단','shadowLegionQuest','네 발밑의 그림자가 언제 움직이는지 살펴봐. 그 박자에 맞춰 시위를 놓아 보는 거야.']
 };
 function updateDescriptions(){
  if(typeof JOB_SKILLS==='undefined')return;
  for(const [id] of Object.values(lessons)){
   const skill=JOB_SKILLS[id],desc=skill?.desc;
   if(!desc)continue;
   skill.desc=(...args)=>'Lv.50 이상 원정 마을 교관 수련 · '+desc(...args).replace(/^(?:Lv\.50 새벽의 마중뜰 전직관 )?퀘스트 습득[. ·]*/,'');
  }
 }
 function mastery(){
  const lesson=lessons[p.secondJob];
  if(!lesson||p.level<50||!p.story?.journal||!teachers[p.job])return;
  const [id,name,legacy,line]=lesson,f=map()?.finale,chapter=f?.chapter>=4?f.chapter:4;
  const done=!!p.jobSkills?.[id],n=p.story.journal.mastery?.[id]??p[legacy],count=done?20:Math.max(0,Math.min(20,Number(n)||0));
  const status=done?'completed':n==null?'available':count===20?'ready':'active';
  const town=Story.ids['finale_'+chapter+'_0'],here=town!=null&&town===p.map;
  const target=status!=='active'?town:f?.chapter>=4&&f.stage?p.map:Story.ids['finale_'+chapter+'_1'];
  return {id,name,legacy,line,status,count,done,here,target,who:teachers[p.job]};
 }
 function masteryLog(){
  const m=mastery();if(!m||m.target==null)return [];
  const label=m.status==='active'?'50레벨 이상 원정지 몬스터 토벌':m.who+' 교관에게 '+(m.status==='available'?'수련 요청':'보고');
  return [{id:'mastery:'+m.id,type:'side',level:50,title:m.name+' 수련',npc:m.who,map:m.target,region:MAPS[m.target]?.name,
   description:'원정지 몬스터 20마리를 처치하고 교관에게 돌아가 '+m.name+' 스킬을 배운다.',status:m.status,
   objectives:[m.status==='active'?{kind:'kill',label,count:m.count,total:20}:{kind:'talk',label,count:+m.done,total:1}],claimed:m.done,reward:null}];
 }
 const trained=new WeakSet();
 function masteryKill(mob){
  const q=mastery(),f=map()?.finale;
  if(q?.status!=='active'||!(f?.chapter>=4&&f.stage>0)||!started||p.hp<=0||!mob?.finale||mob.alive!==false||!mob.paid||!mobs.includes(mob)||trained.has(mob))return false;
  trained.add(mob);
  (p.story.journal.mastery??={})[q.id]=q.count+1;
  if(q.count===19)msg(q.name+' 수련 완료 · '+q.who+' 교관에게 돌아가세요.');
  save();hud();return true;
 }
 function masteryDraw(g){
  const m=mastery();if(!m?.here||m.done)return;
  LeafRoads.drawMentor(g,p.job,1190,performance.now()/1000);
  Story.npcName(g,m.who+' 교관',1190,GROUND-150,undefined,m.status==='ready'?'report':m.status==='available'?'sideOffer':null);
 }
 function training(){
  const m=mastery();if(!m?.here||m.done||Math.abs(p.x-1190)>72||!near(1190))return false;
  if(m.status==='active'){msg(m.name+' 수련 · 원정지 몬스터 '+m.count+' / 20');return true}
  const report=m.status==='ready';
  void play(report?[[m.who,'돌아왔구나. 네가 몸으로 익힌 감각을 기억해.'],[m.who,'이제 '+m.name+' 기술을 쓸 수 있을 거다.']]:
   [[m.who,m.line],[m.who,'이곳과 다음 원정지에서 몬스터 스무 마리를 쓰러뜨리고 내게 와. '+m.name+' 기술을 가르쳐 줄게.']],()=>{
    const q=mastery();if(!q?.here||q.id!==m.id||q.status!==m.status)return;
    (p.story.journal.mastery??={})[m.id]=report?20:0;
    if(report){
     (p.jobSkills??={})[m.id]=1;p[m.legacy]=null;
     learnedQuickSkill(m.id);
     if(m.id==='druidWorldTree'&&typeof worldTreeAssets==='function')worldTreeAssets();
     refreshMenus();
    }
    save();hud();msg(m.name+(report?' 습득 완료':' 수련 시작 · 원정지 몬스터 20마리 토벌'));
   });
  return true;
 }
 // Optional field notes use the existing bestiary and gathering records. A
 // player who has already explored the district never needs to repeat a boss.
 const archivist='기록관 마렌',archiveX=1070;
 function survey(key){
  if(!key||!eligible(key))return;
  const plan=all.get(key).plan(),fields=Object.keys(plan.places).slice(2,7);
  const s=journal().surveys?.[key],level=plan.rows[0].level;
  const kills=id=>p.story.monsterBook?.entries?.[key+'/'+id]?.kills||0;
  const enemies=Object.keys(plan.enemies),species=enemies.slice(0,-1).filter(kills).length;
  const samples=new Set();
  for(const id of fields)for(let i=0;i<3;i++){
   if(p.story.gathering?.cooldowns?.[id+':g'+i])samples.add(id);
  }
  const visited=fields.filter(id=>samples.has(id)),clue=plan.rows.find(q=>q.kind==='inspect'&&q.total===3);
  const missed=fields.find(id=>id!==clue.map&&!samples.has(id));
  const targets=[
   ['야생동물 관찰','서로 다른 일반 몬스터 4종 처치',Math.min(4,species),4,fields[0]],
   ['약초와 광맥','서로 다른 사냥터 두 곳에서 채집',Math.min(2,visited.length),2,missed],
   ['종이 위의 흔적',plan.places[clue.map]+'의 푸른 탁본 조사',Number(!!s?.copy),1,clue.map],
   ['돌아오는 길',plan.enemies[enemies.at(-1)]+' 처치 기록',Number(kills(enemies.at(-1))>0),1,plan.rows.at(-2).map]
  ];
  return targets.map(([title,label,count,total,dest],i)=>{
   const id='survey:'+key+':'+i,claimed=!!s?.paid?.[i];
   const status=claimed?'completed':!s?'available':count===total?'ready':'active';
   const map=Story.ids[status==='active'?dest:key],lv=level+[0,1,2,4][i];
   return {id,type:'side',title:plan.places[key]+' · '+title,npc:archivist,level:lv,map,requestMap:Story.ids[key],region:MAPS[map]?.name,
    claimed,status,description:label+' 후 '+archivist+'에게 보고한다.',reward:{xp:levelXP(lv),coins:0,items:[]},
    objectives:[{kind:status==='ready'?'talk':'inspect',label:status==='ready'?archivist+'에게 보고':label,count,total}]};
  });
 }
 function archive(){
  const j=map()?.journey;
  if(!j||!eligible(j.key))return;
  if(!j.i){
   const rows=survey(j.key);
   if(rows.every(q=>q.claimed))return;
   return {x:archiveX,name:archivist,rows,key:j.key,mark:rows.some(q=>q.status==='ready')?'report':'sideOffer'};
  }
  const s=journal().surveys?.[j.key];
  if(j.story&&s&&!s.copy)return {x:310,name:'푸른 탁본',key:j.key,mark:'sideOffer'};
 }
 function archiveTalk(){
  const a=archive();if(!a||!near(a.x))return false;
  const {key,rows}=a;
  if(!rows){
   journal().surveys[key].copy=true;save();hud();msg('탁본을 떠 두었습니다. '+archivist+'에게 보고하세요.');return true;
  }
  const ready=rows.filter(q=>q.status==='ready'),first=rows[0].status==='available';
  if(!first&&!ready.length){msg(rows.find(q=>!q.claimed).description);return true}
  const town=all.get(key).plan().places[key];
  void play(first?[[archivist,town+'를 지나는 사람들에게 나눠 줄 지도를 만들고 있어요. 사냥터 두 곳에서 채집하고, 네 종류의 몬스터를 살펴봐 주세요.'],
   [archivist,'길 위의 푸른 탁본과 가장 깊은 곳에 사는 녀석의 기록도 필요해요. 하나씩 가져오셔도 돼요.']]:
   [[archivist,ready.length+'건을 기록했어요. 다음 여행자는 덕분에 길을 잃지 않겠네요.']],()=>{
   if(archive()?.key!==key)return;
   const book=journal().surveys??={};
   if(first){book[key]??={paid:{}};save();hud();msg(town+' 현장 조사 수락');return}
   let xp=0;
   for(const [i,q] of survey(key).entries())if(q.status==='ready'){
    book[key].paid[i]=q.reward.xp;xp+=q.reward.xp;
   }
   if(xp){gainXP(xp);save();hud();msg('현장 조사 보고 · '+xp+' EXP')}
  });
  return true;
 }
 function log(){
  if(!valid())return masteryLog();
  const rows=paths[job()].flatMap(k=>all.get(k)?.log()||[]);
  const q=active()?.current();
  if(q)rows.push(describe(q,false));
  else if(!p.job){
   const who=teachers[job()],id=Story.ids['landing_'+job()];
   rows.push({id:'oath:'+job(),level:10,type:'main',title:'첫 번째 맹세',npc:who,map:id,region:MAPS[id]?.name,
    description:who+' 교관과 대화',status:'active',objectives:[{kind:'talk',label:who+' 교관과 대화',count:0,total:1}],claimed:false,reward:null});
  }
  for(const key of paths[job()])if(journal().surveys?.[key]||at(key))rows.push(...(survey(key)||[]));
  return rows.concat(masteryLog());
 }
 const near=x=>Math.abs(p.x-x)<=150&&Math.abs(p.y-GROUND)<20;
 const landing=()=>valid()&&!p.job&&at('landing_'+job());
 const intro=()=>valid()&&at(start(paths[job()][0]))&&(landing()||p.job);
 function promotionReady(){
  const q=active()?.current();
  return !!(q?.promotion&&at(q.map)&&near(map().width/2)&&p.level>=30&&p.hp>0&&started&&!window.leafLoading);
 }
 let playing=false;
 async function play(lines,finish){
  const hero=p,slot=activeCharacterSlot,room=p.map,story=p.story;
  playing=true;
  try{
   const result=await StoryEvents.play([{type:'dialogue',lines:lines.map(([speaker,line,expression='neutral'])=>({speaker,line,expression,npcId:speaker==='모험가'?'player':speaker,roadSpeaker:speaker!=='모험가'}))}]);
   if((result==='complete'||result==='skip')&&started&&slot===activeCharacterSlot&&p===hero&&p.map===room&&p.story===story&&p.hp>0)finish();
  }finally{playing=false}
 }
 function speak(){
  if(!started||playing||menuOpen||Story.paused||window.leafLoading||p.hp<=0)return false;
  if(training()||archiveTalk())return true;
  if(!landing()||!near(350))return false;
  const id=job(),teacher=teachers[id],lines=oaths[id];
  void play([[teacher,lines[0]],['모험가',lines[1]],[teacher,lines[2]],['모험가','네. 저도 제가 지킬 수 있는 것부터 지켜 보겠습니다.','serious']],()=>{
   if(!landing()||id!==job())return;
   setFirstJob(id);p.equipment.weapon=({mage:'staff',archer:'shortbow',fighter:'handWrap'})[id];
   p.hp=maxHP();p.mp=maxMP();prepareChangedPlayerArt();advancementStarted=performance.now();
   refreshMenus();save();hud();msg(JOBS[id].name+' 전직 완료 · 왼쪽 포탈로 이동하세요.');
  });return true;
 }
 function conclude(){
  const api=active(),q=api?.current();
  if(!q||!at(q.map)||playing||!ready(q)||q.kind==='talk'&&!near(map().width/2))return false;
  if(q.promotion){
   if(!promotionReady()){msg(q.label);return true}
   void play([[teachers[job()],'네가 걸어온 길이 다음 걸음을 정하는 건 아니다. 앞으로 누구를 지키고 싶은지 생각해 보아라.'],
    ['모험가','어느 길을 고르든, 함께 돌아갈 사람들을 잊지 않겠습니다.','serious']],()=>{if(promotionReady())openMenu('secondJob')});
   return true;
  }
  const plan=api.plan(),next=plan.rows[serial(api.key)+1],name=plan.people[q.target];
  const lines=q.kind==='talk'?[[name,q.line],['모험가',next?plan.places[next.map]+'부터 살펴보겠습니다.':'고맙습니다. 그 이야기를 꼭 전할게요.']]:[['모험가',q.line,'serious']];
  void play(lines,()=>{
   if(api.current()?.id!==q.id)return;
   const book=journal().pilgrimage??={};
   book[api.key]={step:serial(api.key)+1,count:0,seen:[]};
   const xp=levelXP(q.level);gainXP(xp);
   save();hud();msg(q.title+' · '+xp+' EXP');
  });
  return true;
 }
 return Object.freeze({field,active,log,intro,landing,eligible,speak,archive,conclude,masteryDraw,masteryKill,updateDescriptions,promotionReady,teachers,paths,tally,
  seen:key=>data()?.[key]?.seen||[]});
})();
