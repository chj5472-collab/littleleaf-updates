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
  pinewatch:['세 번째 울음','초소장 자작','한 발은 내가 쐈지. 그런데 나머지 두 발은… 보미가 어제부터 여기 누워 있는데.',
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
  emberstep:['숨이 멎은 가마','도공 봄이','불을 다 껐는데도 소리가 점점 커져요. 가마가 한숨을 쉴 때마다 동생 숨이 짧아져요.',
   '흙 속에서 작은 진동이 올라온다.','옹기마다 똑같은 금이 갔다.','식은 재 속에 손바닥 자국이 남았다.','수로 물결이 거꾸로 흐른다.','돌계단에 귀를 대니 종소리가 두 번 울린다.',
   '동생이 숨을 쉬어요! 그런데 저 박자… 물굽이 도장에서 시합할 때 울리는 북소리랑 같아요.'],
  tidebreak:['한 박자 늦은 파도','권사 무간','상대가 쓰러지고 나서야 주먹이 나간다. 내 몸이 남의 장단을 따라가고 있어.',
   '갯돌이 두 번씩 부딪힌다.','잔교 한가운데서 물살이 멈춘다.','물풀이 한쪽으로만 눕는다.','뱃고동에 검은 가루가 끼었다.','둑에서 북을 치는 그림자가 보인다.',
   '한 박자를 비워 두니 내 몸이 돌아왔어. 이 장단을 처음 연주한 곳이 잔불 투기장이야.'],
  cinderpit:['패배를 잊은 왕','의무관 연두','강철은 결승이 끝난 뒤로 한 번도 잠을 못 잤어요. 함성이 잦아들면 다시 싸우러 가요.',
   '대기실에 풀지 않은 붕대가 쌓여 있다.','연습용 목인이 지쳐 멎었다.','관중석 밑에 깨진 북채가 있다.','강철의 옷에서 어린아이 편지를 찾았다.','딸이 쓴 편지다. 아빠, 져도 괜찮아.',
   '강철 씨가 편지를 읽다 잠들었어요. 사흘 만이에요. 아직 북소리가 들리죠? 흙꽃 수련원에서 큰북을 치는 사범님을 찾아 주세요.'],
  openhand:['주먹을 펴는 날','사범 단','태산 사범은 제자 하나를 잃고 모두의 호흡을 맞추려 했다. 누구도 홀로 쓰러지지 않도록.',
   '진흙에 서로 다른 크기의 손이 찍혔다.','벽 너머에서 숨이 가쁘게 샌다.','제자들의 출석부에 한 이름만 번졌다.','가마에서 검은 잎 모양의 북채가 나왔다.','북가죽에 손을 대자 심장 소리가 멎었다.',
   '저마다의 숨을 되찾았구나. 네 손을 보아라. 이제는 주먹을 펴도 그 누구의 손도 놓치지 않는군.'],
  dawnwall:['닫지 못한 동문','교관 브란','단장님이 보내셨구나. 아르덴이 쓰러진 날, 동문에도 같은 잎이 날아들었다. 그날 명령서부터 찾자.',
   '잡초에 가려져 있었구나. 저기 바퀴가 깊게 파고든 자국이 있어.','바위틈에 빨간 게 끼어 있어. 편지에 찍는 밀랍 같은데…','초소 안에 일지가 남아 있네. 마지막 장이 접혀 있어.','이건 교대 일지에 적힌 예비 열쇠구나. 이가 전부 붙어 있으니 쪽지에 찍힌 건 아니야. 그런데 저 벽에…','안뜰에 종잇조각이 흩어져 있어. 모서리에 아까 그 붉은 봉인이 찍혀 있잖아.',
   '볼트가 명령을 어겨 동문을 열었다. 그 덕에 살아남은 아이가 바로 나야. 자네 역시 검을 들기 전에 누구를 살릴지부터 정해야 한다.']
 };
 // Ordered by field, not by discovery order. The three objects share one scene.
 const evidence={
  stillwater:['젖은 등잔|떨어진 종추|대출 대장|금 간 유리|물속의 거울','회원증|대출 도장|반납함','물기를 닦으니 이름이 바로 읽힌다. 이나 씨 동생의 이름이다.|종추에 작은 글자가 새겨져 있다. 도서관 청구 기호잖아?|대출 날짜는 내일. 반납 날짜는… 내가 태어난 날이다.|빗방울을 한데 모으자 호수 바닥으로 가는 길이 비쳤다.|내가 한 번도 부른 적 없는 노래다. 그런데 다음 소절을 알고 있어.|이제 이름을 불러도 내 목소리만 돌아온다. 명부를 말리러 가자.'],
  wordfall:['과일 껍질|망가진 피리|인쇄판|망원경|교정쇄','피리 마개|갈대 관|바람구멍','껍질을 펴 보니 편지의 첫 줄이 나타났다. 엄마, 잘 지내죠?|구멍 하나를 막자 낯선 사람이 울음을 삼키는 소리가 났다.|판 아래에 두 장이 겹쳐 있다. 살아 있는 사람과 죽은 사람의 편지다.|렌즈 너머로 작은 활자들이 줄지어 기어간다.|뒤에서부터 읽으니 목소리의 주인이 어디 있는지 알겠어.|봉투 속에서 다시 잉크 냄새가 난다. 나림 씨의 편지를 돌려드리자.'],
  unbound:['뜯긴 종이|청동 거울|마른 풀잎|책등|빈 동화책','뒤집힌 판|검은 실|접지선','종이마다 모서리가 닳았다. 누군가 매일 펼치던 페이지였어.|이 글씨… 아주머니가 내 도시락에 붙여 주던 쪽지와 똑같아.|잎을 빛에 대 보니 잎맥 사이에 글자가 빼곡하다.|그날을 기점으로 사람들의 첫 장이 바뀌었구나.|책을 덮자 소리가 멎는다. 열면 다시 뛴다. 안에 누가 있어!|페이지가 저마다 다른 책으로 돌아간다. 내 손엔 한 장만 남았다.'],
  vowelspring:['부르는 잎|조개껍데기|어린 발자국|빈 객석|검은 잎더미','무대 대본|작은 의자|객석 표','내 이름을 부르는 쪽으로 걸을수록 다른 사람의 기억이 떠올라.|아주 어릴 적 내 목소리다. 웃고 있구나.|어린 발자국이 나무 앞에서 멎었어. 나도 모르게 껍질을 꽉 움켜쥐게 돼.|아이의 자리에는 표가 두 장 놓여 있다. 한 장은 내 몫이다.|목소리마다 잎 하나가 떨린다. 그걸 한데 잡아당기는 실이 보여.|내 목소리가 자꾸 떨린다. 그래도 이번엔 끝까지 내 말로 해냈어.'],
  pinewatch:['깃줄|젖은 모래|신호 나팔|발목 고리|흰 털','꺼진 화로|연통|횃불걸이','매듭이 세 개다. 정찰병이 남긴 구조 신호와 같아.|발끝이 전부 물을 향한다. 돌아온 자국은 어디 있지?|불어 보지 않아도 바람만 불면 소리가 난다. 저 새 울음이다.|고리를 달아 놓고 새가 어느 쪽으로 나는지 지켜본 건가?|털이 아직 따뜻하다. 여기서 실랑이를 벌인 지 얼마 안 됐어.|고리를 자르자 울음이 딱 두 번 들렸다. 이번엔 무사하다는 신호다.'],
  reedveil:['버들잎 꾸러미|둥지|그물 매듭|치료 기록|모래 속 쇠창살','새 깃털|치료 일지|빠진 바늘','화살촉 끝이 뭉툭하다. 산 채로 잡으려 했구나.|피가 굳은 쪽은 언제나 왼쪽 발목 자리다.|실 한 가닥을 당겼더니 먼 둥지까지 한꺼번에 흔들렸다.|다친 새들이 마지막으로 날아간 날이 전부 같아.|물이 차오르고 있어. 저 안에 아직 새가 남아 있다!|새 한 마리가 날지 않고 내 옆에 앉는다. 천천히 가자.'],
  saltflight:['군화 자국|흰 깃털|거래 장부|접힌 돛|그을린 살대','낙찰표|노선도|돈주머니','누가 신발을 거꾸로 신고 걸었어. 추적을 따돌리려고.|깃대가 잘렸다. 바람을 타는 방향을 바꿔 놓은 거야.|사람 수보다 배가 몇 척인지 더 비싸게 쳐 주고 있어.|돛을 펼치면 멀리 있는 등대에서도 보일 크기다.|셋을 포개 보니 등대가 한 바퀴 도는 사이에 뱃길이 드러난다.|등대가 멎었다. 이제 이 명단을 유라에게 가져가야 해.'],
  nightpine:['작은 발자국|신호기|밥그릇|가려진 등불|돛줄','빈 바구니|밥상|숨은 쪽문','두 걸음마다 어른 발자국이 멈춘다. 아이를 기다린 거야.|빨간 천을 올리자 멀리서 추적선이 뱃머리를 돌렸다.|밥상 밑에 아이가 그린 작은 배가 있다. 모두 웃고 있어.|불을 끈 쪽으로 노 젓는 소리가 지나간다. 숨을 죽이자.|돛줄 하나만 끊으면 바람을 타고 저쪽을 가릴 수 있어.|네 번째 배에서 작은 손이 올라왔다. 나한테도 보이냐고 묻는 건가?'],
  emberstep:['울리는 바닥|금 간 옹기|손바닥 자국|거꾸로 흐르는 물|돌계단','불씨통|재 더미|가마 문','땅이 울릴 때마다 가슴이 조여 온다.|손가락으로 금을 쓸자 가마 쪽에서 대답하듯 불꽃이 튄다.|작은 손 옆에 더 큰 손자국이 있다. 누군가 꺼내려 했어.|물에 손을 넣으니 손목에서 뛰던 맥이 자꾸 느려진다.|두 번 사이의 짧은 틈. 저때 숨을 내쉬면 돼.|쌓인 재 위에 작고 동그란 숨 자국이 생겼다. 아이가 숨을 쉰다!'],
  tidebreak:['젖은 갯돌|잔교 틈|쓰러진 물풀|뱃고동|그림자 드리운 둑','고동관|가루 봉지|풀무','첫 소리는 파도다. 두 번째는 파도를 흉내 낸 북소리다.|물결이 멎는 순간만 내 몸이 가볍다.|물풀에 걸린 끈이 공방 쪽으로 팽팽히 당겨져 있다.|가루가 목에 달라붙자 나도 같은 장단을 내뱉게 된다.|북채가 내려오기 직전에 손을 펴자 숨을 돌릴 틈이 생겼다.|파도가 밀려온다. 이번엔 기다렸다가 내가 먼저 내디뎠다.'],
  cinderpit:['감긴 붕대|연습 목인|부러진 북채|낡은 도복|아이의 편지','목인의 축|매달린 추|연습 일지','붕대에 오늘 날짜가 세 번이나 적혀 있다.|목인의 팔을 내려도 추 하나가 자꾸 도로 잡아당긴다.|손잡이에 피가 배어 있어. 어라… 북채를 놓으려는데 자꾸 손에 힘이 들어가.|옷 안쪽 주머니가 다 닳았다. 자주 꺼내 읽었겠지.|글씨가 꾹꾹 눌려 있다. 이 편지는 내가 직접 전해야겠어.|강철이 천천히 무릎을 꿇었다. 편지를 건네자 처음으로 눈을 감았다.'],
  openhand:['손도장|갈라진 벽|출석부|깎인 북채|팽팽한 북가죽','출석부|빈 방석|등잔 밑 쪽지','손 모양은 다 다른데 손가락이 굽은 각도까지 똑같아.|벽을 두드렸다. 반대편에서 제각기 다른 박자로 대답이 온다.|지운 이름 옆에 매일 출석 표시가 남아 있다.|북채를 쥐니 손이 저절로 오므라든다. 내려놓자.|내 손을 펴면 소리가 조금씩 약해진다. 손바닥으로 울림을 막자.|아무도 구령을 외치지 않는다. 제자들이 하나둘 스스로 일어섰다.'],
  dawnwall:['바퀴 자국|붉은 봉인|초소 일지|긁힌 서명|찢긴 명령서','낡은 군번줄|병영 예비 열쇠|교대 일지','이렇게 깊으면 짐을 잔뜩 실었다는 건데… 문 앞에서 수레를 돌렸어. 바퀴 자국이 병영 쪽으로 이어져.|인장이 반으로 갈라졌어. 나머지 반쪽은 명령서를 받은 사람이 갖고 있겠지.|햇살잎 마을… 우리 마을 이름이 왜 여기 있지? 종이가 한 장 더 끼어 있어.|아르덴의 서명이야. 밑에 칼끝으로 한 줄을 더 새겼어. “책임은 내가 진다.”|“동문을 닫고 빗장을 걸어라.” 아직 밖에 사람들이 있었잖아. 그런데 빗장을 들어 올린 자국은 문 안쪽에 있어.|문턱에 작은 칼자국이 남았다. 아이들 키를 재던 눈금이다. 브란 교관님께 여쭤보자.']
 };
 // The person who sent us stays in town while we search. A visit during a
 // chapter or after hand-in never replays its receipt or changes the tracker.
 const replies={
  stillwater:['동생분 이름을 제게도 알려 주세요. 종이가 젖어도 둘이 기억할 수 있게요.',
   '다행이다…. 저도 아까 제 이름을 놓칠 뻔했거든요. 이 활자, 별활자 마을에 가져가 볼게요.',
   '밤새 명부를 말렸는데, 해가 뜨자마자 잉크가 또 번졌어요. 등불을 켜면 잠깐 멎더군요.',
   '동생이 자꾸 제 이름을 불러요. 이제 그만 불러도 된다고 해야 하는데, 그냥 듣고 싶어서요.'],
  wordfall:['봉투는 제가 가져갈게요. 혹시 어머니가 부르시던 어릴 적 별명이 있나요? 그 말부터 찾아볼게요.',
   '나림 씨, 편지를 다시 읽어 보세요. 이번엔 어머니가 아는 목소리일 거예요.',
   '숨어 있는 글자를 찾을 땐 종이를 뒤집어 보세요. 잉크보다 눌린 자국이 오래가요.',
   '답장이 왔어요. 다섯 장이나! 끝에 한 줄씩 꼭 밥 먹었냐고 물으셨어요.'],
  unbound:['우리 집에도 매일 첫 장만 읽던 책이 있었어요. 그다음은 아주머니가 늘 새로 지어 주셨거든요.',
   '제 손에 남은 한 장은 가져갈게요. 샘에서 만나면 뒷이야기를 들려주고 싶어요.',
   '어디서 뜯겼는지는 종이 가장자리를 보세요. 맞는 책에 대면 꼭 맞물려요.',
   '첫 장을 돌려드렸더니 다들 끝장부터 펼쳐 보시더군요. 아직 빈칸이 많아요. 다행이죠.'],
  vowelspring:['제 목소리로 말을 걸어와도요? …그럼 제가 먼저 물어볼래요. 그날 누가 손을 잡아 줬는지.',
   '손을 잡아 준 분의 얼굴은 아직 흐릿해요. 그래도 제가 하려던 말은 생각났어요. 고맙다고요.',
   '대답할 틈도 없이 다그치는 목소리는 그냥 흘려보내렴. 네가 숨을 고를 때까지 기다려 주는 소리를 들어.',
   '여기 앉아 보렴. 오늘은 아무도 주문을 외우지 않는데도 샘이 노래를 하는구나.'],
  pinewatch:['누군가 보미의 신호를 흉내 내고 있어요. 제가 가서 흰 깃을 따라가 볼게요.',
   '두 번 울고 조용해졌어요. 다쳤다는 정찰병한테도 전해 주세요. 무사히 들었다고요.',
   '저 녀석 눈 좀 봐. 잠들었다가도 새가 울면 벌떡 일어나. 어지간히 마음이 쓰이나 봐.',
   '오늘은 두 번 울더라. 잠꾸러기 녀석, 그제야 이불을 머리끝까지 덮고 자던걸.'],
  reedveil:['이 작은 고리에 바늘을요? …제가 잡고 있을게요. 천천히 빼 주세요.',
   '염전까지 따라갈게요. 저 녀석, 제가 한 걸음 늦으면 꼭 돌아봐 주더라고요.',
   '다친 새를 만나면 활부터 내려놔 주세요. 나무 휘는 소리만 들어도 날개를 웅크리거든요.',
   '빈 새장이 제일 좋아요. 저 문을 다 열어 두는 날이 올 줄 몰랐거든요.'],
  saltflight:['길을 사면 다음 배가 어디서 떠나는지도 알겠네요. 명단을 찾아올게요. 그동안 출항을 늦춰 주세요.',
   '서린 씨라면 배가 몇 척 필요한지 알았겠네요. 그걸 왜 돈을 주고 샀는지 직접 들어 볼게요.',
   '장부에 소금이 묻었으면 털지 마. 어느 물길을 다녀왔는지 알아볼 수 있어.',
   '오늘 경매는 취소야. 빈 장부를 비싸게 사겠다는 사람이 없더라고.'],
  nightpine:['그래서 군화 자국을 거꾸로…. 제가 어디서 활을 쏘면 아이들이 탄 배가 안 보일까요?',
   '저도 기억할 거예요. 마지막 배에서 아이 하나가 손을 흔들어 줬거든요.',
   '갯길에서 작은 신발을 주우면 잘 두고 와 줘. 애 엄마가 돌아가는 길에 찾겠다고 했어.',
   '건너편에서 신호가 왔어. 두 번. 너희 초소에서 쓰는 거라지?'],
  emberstep:['제 손목을 잡아 보세요. 맥이 뛰는 대로 천천히 세 주세요. 전 저 소리가 어디서 오는지 찾아볼게요.',
   '한 번 더 숨 쉬는 걸 보고 가도 될까요? …됐다. 이제 도장으로 갈게요.',
   '물을 부어 불을 껐는데도 가마가 자꾸 울려요. 땅 밑이 더 뜨거워요.',
   '아이가 자기 손으로 빚은 그릇이에요. 삐뚤빼뚤하죠? 어찌나 신나게 자랑을 하는지 몰라요.'],
  tidebreak:['가마에 있던 아이도 그 박자에 숨을 멈췄어요. 손이 나가기 직전, 무슨 소리를 들으셨나요?',
   '그 한 박자 덕에 저도 피했어요. 투기장에 가면 북을 치는 사람의 손부터 볼게요.',
   '파도 소리만 들리면 발을 떼. 두 번째 소리까지 기다리면 늦어.',
   '아침에 제자하고 겨뤘다. 한 대도 못 맞혔지. 그 녀석이 어찌나 좋아하던지.'],
  cinderpit:['관중이 다 떠났는데도요? 누가 아직 저 안에서 박수를 치고 있는 건지 알아볼게요.',
   '깨어나면 딸이 기다린다고 전해 주세요. 이번에는 제가 북소리를 멈출게요.',
   '강철은 시합 전에 꼭 안주머니를 두드려요. 그 버릇은 아직 그대로예요.',
   '어제는 코 고는 소리 때문에 의무실 사람들이 다 깼어요. 아무도 깨우자는 말을 안 하더군요.'],
  openhand:['저도 무서워서 주먹을 꽉 쥐고 살았어요. 사범님이 잃은 제자 얘기를 좀 더 듣고 싶어요.',
   '아직 손바닥에 자국이 남았어요. 이제 이걸 볼 때마다 한 번씩 손을 펴 볼게요.',
   '혼자 늦어도 괜찮다. 네가 잠깐 멈춰야 뒤에서 오는 발소리가 들릴 때도 있어.',
   '오늘 수련은 술래잡기다. 웃지 마라. 제각각 달리는 아이들을 따라가기가 얼마나 힘든데.'],
  dawnwall:['아르덴은 마지막까지 그 자리를 지켰습니다. 그날 누가 무슨 명령을 내렸는지, 제가 읽어 보겠습니다.',
   '문턱에 아이들 키를 잰 자국이 있었습니다. …교관님 키도 거기 있었군요.',
   '명령서를 찾거든 뒷면도 보게. 종이가 귀해서 대답도 그 위에 적곤 했거든.',
   '내 키는 아래에서 세 번째 눈금이야. 그날 앞에 서 있던 두 녀석하고는 아직도 가끔 만나네.']
 };
 // Each route introduces the notebook once, before the first expedition.
 const firstSurvey={
  stillwater:'동생이 길을 잃으면 어쩌죠? 마렌 씨가 지도를 그린대요. 나루에서 본 것들을 그분께도 알려 주세요.',
  pinewatch:'보미가 낫는 대로 또 숲에 갈 텐데…. 가시덤불이 어디까지 번졌는지 기록관 마렌한테도 알려 줘.',
  emberstep:'동생이 나으면 저 길로 함께 흙을 캐러 갈 거예요. 마렌 씨한테 어디서 뭘 캤는지 적어 주실래요?',
  dawnwall:'전령이 돌아오면 뒤따를 사람도 있어야지. 길에서 본 걸 기록관 마렌에게 전해 주게.'
 };
 const leads={
  stillwater:'등불 나루로 가 주세요. 어젯밤 거기서 동생과 함께 불을 띄웠거든요.',
  wordfall:'어머니는 절 사과라고 불러요. 편지마다 사과를 그려 주시거든요. 그림자 과수원에 그 그림이 떨어져 있었대요.',
  unbound:'낙장 골목에서 누군가 그 뒷이야기를 읽고 있을지도 몰라요. 바람을 따라가 보세요.',
  vowelspring:'잘 생각했어. 들숨 정원에서 천천히 숨을 들이쉬렴. 목소리가 하나씩 들릴 테니.',
  pinewatch:'솔이슬 오솔길에서 나팔 소리가 났어. 가시덤불에 깃줄이 엉키지 않게 조심해.',
  reedveil:'됐어요. 어머, 이 바늘에 버들잎이…. 버들 물길에서 고리를 채우나 봐요.',
  saltflight:'난 부두로 갈게. 넌 거울 소금밭을 살펴봐. 소금 위에 상인들이 지나간 자국이 남았을 거야.',
  nightpine:'달 없는 갯길부터 살펴 줘. 아이들 발자국이 끊기는 곳이 네가 설 자리야.',
  emberstep:'하나, 둘…. 붉은 흙길에서 발밑이 울린 날부터 이랬어요. 조심하세요.',
  tidebreak:'돌 구르는 소리. 갯돌 훈련장에서 매일 들었던 소리야. 그런데 파도가 두 번이나 쳤어.',
  cinderpit:'대기 통로로 들어가세요. 밖에선 안 들리는데, 안에선 벽까지 떨리거든요.',
  openhand:'진흙 둑에 아이들이 장난삼아 손도장을 남겼지. 태산 사범은 매일 그 자리를 쓸고 계신다.',
  dawnwall:'묻힌 수레길부터 찾아보게. 전령이 마지막으로 목격된 곳이야.'
 };
 const vows={
  warrior:['자네가 그날 성문의 빗장을 잡고 있었다면, 누구의 명령을 기다렸겠나?',
   '먼저 문을 열겠습니다. 제 이름은 명령서 뒷면에 적어 두고요.'],
  mage:['처음 만났을 때 네 이름이 사라지고 있었지. 지금 저 물에 뭐라고 쓰여 있니?',
   '제 이름이요. 그 옆에 빈자리가 있어요. 이제 제가 쓸 수 있겠네요.'],
  archer:['오늘은 숲이 조용하네. 그날 세 번 울던 신호, 지금이라면 어떻게 답하겠니?',
   '두 번요. 다들 무사히 건넜다고. 그리고 또 세 번 울리면 제가 갈게요.'],
  fighter:['어디, 손 한번 보여 다오. 처음 왔을 때는 손톱이 살을 파고들 정도였지.',
   '이젠 넘어지는 사람을 보면 손부터 나갑니다. 잡아 주려고요.']
 };
 const all=new Map();
 const journal=()=>p.story?.journal;
 const job=()=>p.job||journal()?.windhaven?.arrivedJob;
 const data=()=>journal()?.pilgrimage;
 const map=()=>MAPS[p.map];
 const at=key=>map()?.storyId===key;
 const start=key=>key==='dawnwall'?'caldeonAcademy':'landing_'+job();
 const valid=()=>!!journal()&&p.level>=10&&!!paths[job()]&&(p.job?job()==='warrior'?journal().harvest?.i===22:journal().windhaven?.arrivedJob===p.job||!!p.story.history?.['windhaven:24']:job()!=='warrior');
 const active=()=>valid()&&!p.secondJob?all.get(paths[job()].find(k=>!all.get(k)?.completed())||paths[job()].at(-1)):null;
 const eligible=key=>valid()&&p.job===job()&&paths[job()].some((k,i,a)=>key===k&&(i===0||all.get(a[i-1]).completed()));
 const serial=key=>data()?.[key]?.step||0;
 const tally=key=>data()?.[key]?.count||0;
 const rowOf=key=>all.get(key).plan().rows[serial(key)];
 const levelXP=lv=>Math.round(xpToNextLevel(lv)*.2);
 const mentorName=()=> (job()==='fighter'?'사범 ':'교관 ')+teachers[job()];
 // F8 remembers the number of settled steps. Index 12 is still payable
 // when the hero has cleared the boss but has yet to report in town.
 const replayStep=key=>serial(key)<(journal()?.labVowThrough?.[key]??0);
 function field(key,pack){
  const plan={...pack,rows:[]};
  const completed=()=>plan.rows.length>0&&serial(key)>=plan.rows.length;
  function current(){
   if(active()!==api||!p.job)return;
   if(completed())return {map:key,training:p.level<30?plan.rows[9]?.map:undefined,target:'teacher',label:p.level>=30?mentorName()+'에게 2차 전직 신청':'30레벨 달성 후 '+mentorName()+'에게 돌아가기',id:'vow:'+key,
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
 const ready=q=>q.kind==='talk'||tally(mapKey(q))>=q.total;
 // At the end of a hunt, the player first looks around from their
 // current position. The clue itself only appears after that dialogue.
 function fieldAction(q){
  if(!q?.id?.startsWith('vow:')||q.kind==='talk'||q.promotion)return;
  const [,key,index]=q.id.split(':'),next=all.get(key)?.plan().rows[Number(index)+1];
  const clue=next?.map===q.map&&next.sites?.length===1?next.sites[0]:null;
  if(clue)return clue+' 찾기';
  if(q.sites?.length===1)return q.sites[0]+' 살펴보기';
  if(q.kind==='kill'&&q.total===1)return window.LeafReunion?.field?.()?.tip||'전투 현장 살피기';
 }
 function describe(q,done){
  const key=mapKey(q),id=Story.ids[q.training||q.map],count=done?q.total:tally(key),leveling=q.promotion&&p.level<30;
  const report=q.kind==='talk'&&!q.promotion&&q.id.endsWith(':12');
  const canFinish=!done&&!leveling&&(q.kind!=='talk'&&ready(q)||report);
  const baseRow={id:q.id,type:'main',title:q.title,level:q.level,npc:all.get(key)?.plan().people[q.who||q.target]||teachers[job()],requestMap:Story.ids[key],map:id,
   region:MAPS[id]?.name||q.map,description:done?q.line:q.sites?.length===3?q.sites.join(' · ')+' 조사':q.label,status:done?'completed':canFinish?'ready':'active',
   objectives:[{kind:leveling?'level':q.kind,label:q.label,count:leveling?p.level:count,total:leveling?30:q.total}],
   claimed:done,reward:q.promotion?null:{xp:levelXP(q.level),coins:0,items:[]}};
  if(leveling){
   const town=all.get(key).plan().places[key];
   baseRow.description='30레벨이 되면 '+town+'의 '+mentorName()+'에게 돌아가세요. 수련 방법은 자유예요.';
   baseRow.objectives[0].label='30레벨 달성';
  }
  if(canFinish&&!report){
   const action=fieldAction(q);
   if(action){baseRow.fieldAction=action;baseRow.description='바닥에서 '+Story.control('talk')+' · '+action}
  }
  window.LeafFirstTrails?.describe(q,done,baseRow);
  const row=window.LeafHearth?.description(q,done,baseRow)??window.LeafTrek?.description(q,done,baseRow)??window.LeafReunion?.description(q,done,baseRow)??window.LeafFieldStories?.description(q,done,baseRow)??baseRow;
  if(!done&&!q.promotion&&replayStep(key))
   return {...row,reward:null,description:row.description+'\n다시 보기 · 이미 마친 단계의 경험치는 다시 지급되지 않아요.'};
  return row;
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
   // Read the current character on every call, including after switching slots.
   skill.desc=(...args)=>(p?.jobSkills?.[id]>0?'':'Lv.50 이상 원정 마을 교관 수련 · ')+desc(...args).replace(/^(?:Lv\.50 새벽의 마중뜰 전직관 )?퀘스트 습득[. ·]*/,'');
  }
 }
 function mastery(){
  const lesson=lessons[p.secondJob];
  if(!lesson||p.level<50||!p.story?.journal||!teachers[p.job])return;
  const [id,name,legacy,line]=lesson,f=map()?.finale,chapter=f?.chapter>=4?f.chapter:4;
  const done=!!p.jobSkills?.[id],n=p.story.journal.mastery?.[id]??p[legacy],count=done?20:Math.max(0,Math.min(20,Number(n)||0));
  const status=done?'completed':n==null?'available':count===20?'ready':'active';
  const town=Story.ids['finale_'+chapter+'_0'],here=town!=null&&town===p.map;
  const target=status!=='active'?town:f?.chapter>=4&&f.stage>=1&&f.stage<=3?p.map:Story.ids['finale_'+chapter+'_1'];
  return {id,name,legacy,line,status,count,done,here,target,who:teachers[p.job]};
 }
 function masteryLog(){
  const m=mastery();if(!m||m.target==null)return [];
  const teacher=m.who+' 교관';
  const fieldNote=m.status==='active'&&map()?.finale?.passage?
   '협력 던전에서 쓰러뜨린 적은 수련에 포함되지 않아요. 새벽지기 야영지나 마지막 샘 주변 사냥터로 가세요.':undefined;
  const objective=m.status==='available'?{kind:'talk',label:teacher+'에게 수련 요청',count:0,total:1}:
   {kind:'kill',label:'원정지 몬스터 토벌',count:m.count,total:20};
  return [{id:'mastery:'+m.id,type:'side',level:50,title:m.name+' 수련',npc:teacher,map:m.target,region:MAPS[m.target]?.name,
   description:'새벽지기 야영지와 마지막 샘 중 가까운 마을로 가자. 회복 샘 오른쪽에 있는 '+teacher+'에게 수련을 받고, 두 지역의 사냥터에서 몬스터를 합쳐 20마리 처치한 뒤 보고하면 '+m.name+' 기술을 배운다.'+(fieldNote?'\n'+fieldNote:''),fieldNote,status:m.status,
   objectives:[objective],claimed:m.done,reward:{itemLabel:m.name+' 습득'}}];
 }
 const trained=new WeakSet();
 function masteryKill(mob,settling=false){
  const q=mastery(),f=map()?.finale;
  if(q?.status!=='active'||!(f?.chapter>=4&&f.stage>0)||!started||p.hp<=0||!mob?.finale||mob.alive!==false||!mob.paid||!mobs.includes(mob)||trained.has(mob))return false;
  trained.add(mob);
  (p.story.journal.mastery??={})[q.id]=q.count+1;
  if(q.count===19)msg(q.name+' 수련 완료 · '+q.who+' 교관에게 돌아가세요.');
  if(!settling){save();hud()}return true;
 }
 // The instructor stays to hear from the hero after training. These visits
 // never spend SP or create another quest, even on a pre-existing final save.
 const coaching={
  darkKnight:['abyssJudgment','적이 사방에서 덤벼들면 어디부터 벨 텐가?','먼저 심연의 손아귀로 한곳에 모으겠습니다. 검이 닿는 곳으로요.','그래. 흑염십자참을 거기에 꽂게. 흩어진 영혼도 놓치지 말고.'],
  paladin:['archangel','자네 방패엔 안쪽까지 흠집이 났군.','누굴 감싸다 보니 자꾸 뒤로 밀려서요.','다음엔 홀리 쉴드로 한 걸음 먼저 들어가 보게. 체력을 되찾을 틈도 생길 거야.'],
  bladeDancer:['hundredFlash','마지막 칼자국만 유난히 깊어. 왜 그랬나?','발을 뺄 틈이 없어서 억지로 밀고 나갔습니다.','다음엔 돌진 한 번을 아껴 두게. 검무를 마치고 돌아올 길도 있어야지.'],
  elementalMaster:['elementalVortex','옷깃엔 서리가 내렸는데 소매는 그을렸네. 무슨 실험을 한 거야?','두 원소를 한꺼번에 터뜨리면 어떻게 되나 궁금해서요.','그럼 이번엔 적에게 불과 얼음이 함께 남았을 때 원소 폭발을 써 봐. 넌 좀 떨어져 있고.'],
  druid:['druidWorldTree','여기까지 오느라 꽃이 많이 시들었지?','네. 전투가 끝나면 땅에 비료가 남던데, 그걸 써 볼까요?','생명의 정원에 뿌려 봐. 다음에 네가 그 길을 지날 때는 꽃이 먼저 반겨 줄 거야.'],
  scholar:['lastWish','밤새 하늘을 보고 있더니, 새 별자리를 찾았어?','아뇨. 지붕에 가려져서 별 두 개가 자꾸 끊겨요.','빗자루로 조금만 더 올라가서 별자리 잇기를 써 봐. 땅에 닿을 때 빗자루 타기를 한 번 더 누르면 내려올 수 있어.'],
  yokai:['nightParade','네가 오는 소리는 늘 요란하더니 오늘은 무척 조용하네.','…또 저 혼자 앞서 왔네요. 다들 어디로 갔지?','친구들이 설 자리를 보고 집합을 써 봐. 네 앞에 옹기종기 모일 거야.'],
  shadowArcher:['shadowLegion','땅에 발을 디뎌야만 방향을 바꿀 수 있다고 생각했니?','발밑까지 공격이 따라와서 착지할 곳이 없었어요.','공중에서 한 번 더 뛰어 봐. 그림자가 먼저 내려가도록 잠깐 기다려 주렴.'],
  heavyArcher:['siegeMarch','왜 아까 그 자리에서 활을 옮겼니?','더 멀리 보이긴 했는데 시위를 당기는 동안 등을 지킬 수가 없었어요.','잘 옮겼어. 엄폐할 곳에서 시즈모드를 켜고, 차지 샷은 적이 한 줄로 들어설 때 놓으렴.'],
  mechanic:['ragnarok','어제는 태엽새가 혼자 남아서 한참을 날더구나.','레이저 암을 너무 멀리 놨나 봐요. 한쪽을 지키면 다른 쪽이 비어요.','두 장치가 함께 닿는 곳을 찾아봐. 그 사이로 적을 끌어들이는 건 네 몫이야.'],
  qigong:['spiritBomb','네 손바닥보다 발끝이 먼저 떨린다.','뛰어오르면서 기공파를 쓰려니까 자꾸 힘이 빠져요.','발을 땅에 붙여라. 적이 한 줄로 다가오는 걸 보고 숨을 내쉬며 밀어 봐.'],
  wildcard:['cardBarrage','이 카드 한 장은 왜 내 등에 붙어 있느냐?','…설마요. 아직 손가락을 튕기지도 않았는데요.','그거부터 떼어 다오. 여러 녀석에게 카드를 붙인 다음에야 카드 스냅을 쓰는 버릇은 잘 들였다만.'],
  breaker:['zeroImpact','잡고 나서 왜 한참을 기다렸느냐?','아이언 그랩에 몸이 먼저 끌려가서 자세를 다시 잡았어요.','그 기세를 빌려라. 상대에게 닿자마자 그라운드 어퍼컷으로 들어 올리는 거다.']
 };
 const homeNews={
  warrior:['동문을 고쳤다네. 목수한테 문턱만은 그대로 두라고 했지.','아래에서 세 번째 눈금도 남아 있습니까?','그럼. 그런데 오늘 아침엔 그 옆에 더 작은 금이 하나 생겼어.','…내년에 한 뼘 더 자랐는지 같이 보러 가시죠.'],
  mage:['이나한테 편지가 왔어. 같은 이름이 종이 한 장에 빼곡하더라.','설마 또 지워지는 거예요?','아니. 동생이 제 이름을 쓰는 법을 배웠대. 제일 잘 쓴 걸 네가 골라 달라는구나.','여기요. 끝에 잎사귀를 그려 놓은 이 글씨가 좋아요.'],
  archer:['서린이 돛을 새로 달았대. 온통 손바닥 자국이야.','마지막 배에서 손 흔들던 아이도 거기 있었을까요?','제일 높은 자국이 그 아이 거야. 서린이 목말을 태워 줬대.','그럼 멀리서도 알아보겠어요. 이번엔 제가 먼저 손을 흔들어야겠네요.'],
  fighter:['어제 강철이 졌다. 딸애랑 팔씨름을 했거든.','이번엔 지고 나서 뭐라고 했대요?','한 판만 더 하자더군. 딸애가 자야 한다니까 얼른 이불을 펴 주고.','다행이네요. 이젠 둘 다 푹 잘 수 있겠어요.']
 };
 function mentorHere(){
  const f=map()?.finale;
  return !!(f?.chapter>=4&&f.stage===0&&p.level>=50&&teachers[p.job]&&Object.hasOwn(coaching,p.secondJob));
 }
 function mentorVisit(){
  if(!started||playing||menuOpen||Story.paused||window.leafLoading||p.hp<=0||!mentorHere()||!near(1190)||Math.abs(p.x-1190)>=75)return false;
  const m=mastery();
  if(m&&!m.done)return training();
  const [id,...lines]=coaching[p.secondJob],who=teachers[p.job],ended=p.story.journal.finale?.ended;
  const words=ended?homeNews[p.job]:lines;
  const steps=words.map((line,i)=>[i%2?'모험가':who,line,ended&&i===3?'happy':'neutral']);
  const echo=ended&&pledgeEcho('home');
  if(echo)steps.push([who,echo]);
  if(!m&&!p.jobSkills?.[id]&&typeof JOB_SKILLS!=='undefined'&&JOB_SKILLS[id]){
   const text=JOB_SKILLS[id].freeSP?'스킬 창에서 무료로 익힐 수 있어.':'배울 때 2차 SP 한 점이 필요해.';
   steps.push([who,JOB_SKILLS[id].name+'도 익혀 두면 좋겠군. '+text]);
  }
  void play(steps,()=>{});return true;
 }
 function mentorPin(){
  if(!mentorHere())return;
  const m=mastery(),s=m?.status,quest=s==='ready'||s==='available';
  const label=s==='ready'?' · 보고':s==='available'?' · 수련 시작':s==='active'?' · 수련 중':'';
  return {x:1190,y:GROUND,name:teachers[p.job]+' 교관'+label,kind:quest?'questNpc':'npc'};
 }
 function masteryDraw(g){
  if(!mentorHere())return;
  const m=mastery();
  LeafRoads.drawMentor(g,p.job,1190,performance.now()/1000);
  Story.npcName(g,teachers[p.job]+' 교관',1190,GROUND-150,undefined,m?.status==='ready'?'report':m?.status==='available'?'sideOffer':null);
 }
 // Share only key placement with the development shortcut. Learning and
 // quest credit still belong to the instructor's completed dialogue.
 function bindMastery(skill){
  if(!p.directKeys||!p.jobSkills?.[skill]||lessons[p.secondJob]?.[0]!==skill)return;
  const control=keyboardControl(skill),taken=new Set(Object.values(bindings));
  if(DEFAULT_BINDINGS[control]===null&&!bindings[control]){
   const free=['KeyH','KeyE','KeyW','KeyC'].find(code=>validKey(code)&&!taken.has(code));
   if(free)bindings[control]=free;
  }
  return bindings[control];
 }
 function training(){
  const m=mastery();if(!m?.here||m.done||Math.abs(p.x-1190)>=75||!near(1190))return false;
  if(m.status==='active'){msg(m.name+' 수련 · 원정지 몬스터 '+m.count+' / 20');return true}
  const report=m.status==='ready';
  const reply={
   darkKnight:['마지막에 검을 멈출 수도 있었습니다. 제가 원하면요.','그거면 됐네. 이제 심연의 심판을 어디에 내릴지도 자네가 정하게.'],
   druid:['눈을 감으니까 제 발밑으로 뿌리가 지나가는 게 느껴졌어요.','세계수 강림을 쓸 때 그 자리에 손을 얹어 봐. 나무가 네 목소리를 기억할 거야.'],
   heavyArcher:['활을 고정하기 전에 적이 어디로 올지부터 살폈어요.','네가 골라 둔 그 길로 공성 행진을 시작해 보렴. 이제 성문도 버티기 힘들겠구나.'],
   shadowArcher:['제가 시위를 놓기도 전에 그림자가 먼저 활을 들었어요.','이젠 발밑을 보지 않아도 되겠구나. 그림자 군단이 네 등을 지켜 줄 거야.']
  }[p.secondJob];
  void play(report?[[m.who,'돌아왔구나. 이번엔 어땠니?'],['모험가',reply[0]],[m.who,reply[1]]]:
   [[m.who,m.line],[m.who,'새벽지기 야영지나 마지막 샘 주변에서 몬스터 스무 마리를 쓰러뜨리고 내게 와. '+m.name+' 기술을 가르쳐 줄게.']],()=>{
    const q=mastery();if(!q?.here||q.id!==m.id||q.status!==m.status)return;
    const journal=p.story.journal,changed=[];
    const progress={...journal.mastery,[m.id]:report?20:0};
    let shortcut='';
    if(report){
     // Learn and bind in the same write as the lesson. Clone both arrays
     // before learnedQuickSkill adds or replaces a slot on the live bar.
     changed.push([p,'jobSkills',{...p.jobSkills,[m.id]:1}],[p,m.legacy,null]);
     if(typeof quickConfig!=='undefined'){
      changed.push([quickConfig,'rows',quickConfig.rows]);
      for(const k of ['slots','learned'])changed.push([quickConfig,k,quickConfig[k].slice()]);
     }
     if(p.directKeys){
      const key=keyboardControl(m.id);
      changed.push([bindings,key,bindings[key]]);
     }
    }
    const notice='수련을 저장하지 못했어요. 저장 공간을 확인하고 교관에게 다시 말을 걸어 주세요.';
    const ok=saveHandoff(journal,'mastery',progress,0,changed,notice,report?()=>{
     learnedQuickSkill(m.id);
     const key=bindMastery(m.id);
     if(p.directKeys)shortcut=key?' · 단축키 '+keyName(key):' · 스킬창에서 퀵슬롯 배치';
    }:null);
    if(report){
     if(ok&&m.id==='druidWorldTree'&&typeof worldTreeAssets==='function')worldTreeAssets();
     if(!ok&&typeof renderExtraSlots==='function')renderExtraSlots();
     refreshMenus();
    }
    if(!ok)return;
    hud();msg(m.name+(report?' 습득 완료'+shortcut:' 수련 시작 · 원정지 몬스터 20마리 토벌'));
   });
  return true;
 }
 // Optional field notes use the existing bestiary and gathering records. A
 // player who has already explored the district never needs to repeat a boss.
 const archivist='기록관 마렌',archiveX=1070;
 const topics=['야생동물 관찰','약초와 광맥','종이 위의 흔적','돌아오는 길'];
 function survey(key){
  if(!key||!eligible(key))return;
  const plan=all.get(key).plan(),fields=Object.keys(plan.places).slice(2,7);
  const s=journal().surveys?.[key],level=plan.rows[0].level;
  const kills=id=>{const n=p.story.monsterBook?.entries?.[key+'/'+id]?.kills;return Number.isSafeInteger(n)&&n>0?n:0};
  const enemies=Object.keys(plan.enemies),species=enemies.slice(0,-1).filter(kills).length;
  const gathered=p.story.gathering?.cooldowns;
  const visited=fields.filter(id=>gathered&&LeafRoads.gatherNodes(MAPS[Story.ids[id]]).some(node=>gathered[node.id]));
  const clue=plan.rows.find(q=>q.kind==='inspect'&&q.total===3);
  const missed=fields.find(id=>id!==clue.map&&!visited.includes(id));
  const unseen=id=>MAPS[Story.ids[id]]?.journey?.hunt?.slots.find(slot=>!kills(slot.monsterId))?.monsterId;
  const unrecorded=fields.includes(map()?.storyId)&&unseen(map().storyId)?map().storyId:fields.find(unseen);
  const animal=unrecorded&&plan.enemies[unseen(unrecorded)];
  const here=map()?.journey,local=here?.key===key&&!!here.i&&!p.secondJob&&p.level<30;
  const canCollect=local&&here.hunt&&fields.includes(map().storyId)&&!visited.includes(map().storyId)&&LeafRoads.gatherNodes(map()).length>0;
  // Old slots can predate the bestiary. Only an exact guardian objective is evidence.
  const guardian=enemies.at(-1);
  const cleared=plan.rows.some((q,i)=>q.kind==='kill'&&q.target===guardian&&
   (serial(key)>i||serial(key)===i&&tally(key)>=q.total));
  const targets=[
   [topics[0],'서로 다른 일반 몬스터 4종 처치',Math.min(4,species),4,unrecorded||fields[0]],
   [topics[1],'서로 다른 사냥터 두 곳에서 채집',Math.min(2,visited.length),2,missed],
   [topics[2],plan.places[clue.map]+'의 푸른 탁본 조사',Number(!!(s?.copy||journal().rubbings?.[key])),1,clue.map],
   [topics[3],plan.enemies[enemies.at(-1)]+' 처치 기록',Number(cleared||kills(guardian)>0),1,plan.rows.at(-2).map]
  ];
  return targets.map(([title,label,count,total,dest],i)=>{
   const id='survey:'+key+':'+i,claimed=!!s?.paid?.[i];
   if(claimed||s?.labReady?.[i])count=total;
   const status=claimed?'completed':!s?'available':count===total?'ready':'active';
   const watch=i===0&&animal&&count<total;
   const note=count<total&&local&&(watch&&s&&unrecorded===MAPS[p.map].storyId&&(!canCollect||visited.length>=2)?'첫 관찰 · '+animal+' 처치':i===1&&canCollect?'채집하기 · 서로 다른 사냥터 '+count+'/2곳':i===2&&here.story?'왼쪽 끝 푸른 탁본 조사':'')||'';
   const map=note&&status==='active'?p.map:Story.ids[status==='active'?dest:key],lv=level+[0,1,2,4][i];
   if(watch)label+=' · '+plan.places[unrecorded]+'의 '+animal;
   const task=i===0?'일반 몬스터 네 종류의 처치 기록이 필요해요. 같은 몬스터를 여러 번 잡아도 한 종류예요.'+
    (watch?' 다음 관찰 대상은 '+plan.places[unrecorded]+'의 '+animal+'입니다.':''):
    i===1?'사냥터 두 곳에서 재료를 한 번씩 채집하세요. 같은 장소에서 채집을 반복해도 한 곳으로 세요.':
    i===2?plan.places[clue.map]+' 왼쪽 끝의 푸른 탁본 앞에서 대화 키를 누르세요.':
    plan.places[dest]+'에서 '+plan.enemies[guardian]+' 처치 기록을 남기세요. 도감에 기록이 있다면 다시 싸울 필요가 없어요.';
   const detail=note?task+(s?' '+plan.places[key]+'의 마렌에게 보고하세요.':' 의뢰를 받기 전에도 기록돼요. '+plan.places[key]+'의 마렌에게 의뢰를 받고 보고하세요.'):claimed?'마렌에게 보고한 조사예요.':status==='ready'?'조사를 마쳤어요. 마렌에게 보고하세요.':
    !s&&count===total?'이미 기록이 있어요. 마렌에게 의뢰를 받고 한 번 더 말을 걸어 보고하세요.':task+(!s?' 먼저 마렌에게 의뢰를 받으세요.':' 조사를 마치면 마렌에게 보고하세요.');
   return {id,type:'side',fieldNote:note,title:plan.places[key]+' · '+title,npc:archivist,level:lv,map,requestMap:Story.ids[key],region:MAPS[map]?.name,
    claimed,status,description:detail,reward:{xp:(claimed?s?.atCap?.[i]:p.level>=60)?0:levelXP(lv),coins:0,items:[]},
    objectives:[{kind:status==='ready'?'talk':'inspect',label:status==='ready'?archivist+'에게 보고':label,count,total}]};
  });
 }
 // The ledger always belongs to the original town. Before the last oath
 // Maren carries finished records forward, without pulling the player back
 // to an unfinished hunt. The oath desk accepts all remaining notebooks.
 const documented=r=>!r.claimed&&r.objectives[0].count>=r.objectives[0].total;
 function travellingNotes(key){
  if(p.secondJob||p.level>=30||!eligible(key))return [];
  const towns=paths[p.job];
  return towns.slice(0,towns.indexOf(key)).flatMap(k=>(survey(k)||[]).filter(documented));
 }
 const trainingTown=()=>{
  if(!p.job||p.secondJob||p.level>=30||!valid())return;
  const k=paths[p.job]?.at(-1);
  return k&&all.get(k)?.completed()&&eligible(k)&&active()?.key===k?k:undefined;
 };
 function missing(){
  let n=-(Number.isFinite(p.xp)?p.xp:0);
  for(let i=p.level;i<30;i++)n+=xpToNextLevel(i);
  return Math.max(0,n);
 }
 function reportDesk(key){
  if(!key||!eligible(key))return;
  const across=key===trainingTown()&&paths[p.job].length>1;
  const rows=across?paths[p.job].flatMap(k=>survey(k)||[]):survey(key).concat(travellingNotes(key));
  if(!rows?.length)return;
  const ready=rows.filter(q=>q.status==='ready');
  const offered=rows.filter(q=>q.status==='available');
  // Take signatures first at the shared desk. A partial payment can level
  // the player to 30 and close this desk before the other ledgers are signed.
  const mark=offered.length&&(across||!ready.length)?'sideOffer':ready.length?'report':null;
  return {key,rows,ready,offered,across,mark};
 }
 function archiveMark(key){return reportDesk(key)?.mark??null}
 function archive(){
  const j=map()?.journey;
  if(!j||!eligible(j.key))return;
  if(!j.i){
   const desk=reportDesk(j.key);
   if(desk)return {x:archiveX,name:archivist,...desk};
   return;
  }
  const s=journal().surveys?.[j.key];
  if(j.story&&!s?.copy&&!journal().rubbings?.[j.key])return {x:310,name:'푸른 탁본',key:j.key,mark:'sideOffer'};
 }
 // Swap in an isolated receipt and save it together with the XP. The normal
 // gainXP call saves itself, so defer that write until both updates are ready.
 function saveHandoff(owner,key,next,xp=0,related=[],notice='저장하지 못했어요. 저장 공간을 확인한 뒤 다시 말을 걸어 주세요.',prepare=null){
  const hero=p,writes=[[owner,key,next],...related];
  const rollback=writes.map(([object,id])=>[object,id,Object.hasOwn(object,id),object[id]]);
  const stats=xp&&{level:hero.level,xp:hero.xp,hp:hero.hp,mp:hero.mp};
  const pending=typeof levelUpPending!=='undefined'&&levelUpPending;
  if(Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&!window.LeafFieldReaction?.active?.()){
   try{
    for(const [object,id,value] of writes)object[id]=value;
    if(prepare)prepare();
    if(xp)gainXP(xp,false);
    if(save()!==false)return true;
   }catch{}
   for(const [object,id,had,prior] of rollback){
    if(had)object[id]=prior;else delete object[id];
   }
   if(stats){
    Object.assign(hero,stats);
    if(typeof levelUpPending!=='undefined')levelUpPending=pending;
   }
  }
  hud();msg(notice);
  return false;
 }
 function archiveTalk(){
  const a=archive();if(!a||!near(a.x))return false;
  const {key,rows,ready,offered,across}=a;
  if(!rows){
   const book=journal(),record=book.surveys?.[key];
   if(!(record?saveHandoff(record,'copy',true):saveHandoff(book,'rubbings',{...book.rubbings,[key]:true})))return true;
   hud();msg(record?'탁본을 떠 두었습니다. '+archivist+'에게 보고하세요.':'푸른 탁본 보관 · 마을에서 마렌의 의뢰를 받은 뒤 보고하세요.');return true;
  }
  const accept=a.mark==='sideOffer';
  if(!accept&&!ready.length){
   const next=rows.find(q=>q.status==='active');
   msg(next?next.region+' · '+next.objectives[0].label:'이곳의 지도는 완성됐어요. 다음 길에서도 만나요!');return true;
  }
  const town=all.get(key).plan().places[key];
  const complete=ready.concat(offered.filter(q=>q.objectives[0].count===q.objectives[0].total));
  const value=list=>list.reduce((n,r)=>n+r.reward.xp,0);
  const pages=[...new Set(offered.map(q=>q.id.split(':')[1]))];
  const old=complete.filter(r=>mapKey(r)!==key);
  const collect=old.length&&!across;
  const rowsHere=offered.filter(r=>mapKey(r)===key);
  const signing=collect&&accept&&offered.some(r=>mapKey(r)!==key);
  const lines=signing?[
   [archivist,'잠깐만요. 이 지도 여백에 적힌 글씨, 모험가님 글씨 맞죠? 지난 마을에서 챙겨 왔어요.'],
   ['모험가','거기까지 다시 다녀와야 하나 했는데, 여기서도 받아 주시나요?'],
   [archivist,rowsHere.length?'그럼요. 지난 기록이랑 '+town+' 조사도 한 수첩에 묶어 드릴게요.':
    '물론이죠. 빠뜨린 의뢰를 지금 수첩에 옮겨 드릴게요.'],
   [archivist,'다시 말을 걸어 '+complete.length+'건을 보고해 주세요. 다녀온 길을 다시 걸을 필요는 없어요.']
  ]:accept?[
   [archivist,across?'마침 잘 왔어요. 그동안 지나온 마을의 지도도 챙겨 왔거든요. 아직 맡지 않은 조사 '+offered.length+'건을 같이 해 볼래요?':
    '요즘 '+town+' 근처에서 길을 잃는 여행자가 많아요. 지도를 한 장 만들려고 하는데 도와주실래요?'],
   [archivist,'마을마다 네 종류의 몬스터를 살피고, 서로 다른 사냥터 두 곳에서 채집해 주세요. 푸른 탁본과 가장 깊은 곳의 적을 무찌른 기록도 필요해요.'],
   ['모험가','제가 지나온 길이 여기 있어요. 이미 적어 둔 것도 괜찮을까요?'],
   [archivist,complete.length?'그럼요. 지금 보니 '+complete.length+'건은 벌써 다 하셨네요. 다시 말을 걸어 보고해 주세요.':
    '물론이죠. 하나라도 끝냈다면 제게 보고해 주세요. 다음 여행자가 그대로 따라갈 수 있게 그려 둘게요.']
  ]:[
   [archivist,collect?'이게 지난 마을에서 이어지는 길이군요. 길이 끊겼던 자리에 다리를 하나 그려 넣을게요.':across?'그동안 모은 기록을 마을별로 펼쳐 볼까요? 한 장씩 따로 있을 땐 몰랐는데 길이 전부 이어지네요.':'여기 좀 봐요. 비워 뒀던 자리에 이제 길을 그릴 수 있어요.'],
   [archivist,ready.length+'건을 기록했어요. 다음 여행자는 덕분에 길을 잃지 않겠네요.']
  ];
  const owner=journal(),chosen=new Set(ready.map(q=>q.id));
  void play(lines,()=>{
   if(journal()!==owner||map()?.journey?.key!==key||map().journey.i!==0)return;
   const live=reportDesk(key);
   if(!live||live.across!==across)return;
   const book={...owner.surveys};
   if(accept){
    for(const id of pages){
     if(!eligible(id)||book[id])continue;
     book[id]=owner.rubbings?.[id]?{paid:{},copy:true}:{paid:{}};
    }
    if(!saveHandoff(owner,'surveys',book))return;
    hud();msg(complete.length?(p.level>=60?'조사 수락 · 마렌에게 다시 보고하세요.':'조사 수락 · 마렌에게 다시 보고하면 '+value(complete)+' EXP'):town+' 현장 조사 수락');return;
   }
   let xp=0,count=0;
   for(const row of live.ready){
    if(!chosen.has(row.id))continue;
    const [,id,i]=row.id.split(':'),s=book[id];
    if(!s||s.paid?.[i])continue;
    // Keep the old positive receipt even when no experience can be earned.
    book[id]={...s,paid:{...s.paid,[i]:levelXP(row.level)}};
    if(p.level>=60)book[id].atCap={...s.atCap,[i]:true};
    xp+=row.reward.xp;count++;
   }
   if(count&&saveHandoff(owner,'surveys',book,xp)){
    hud();
    msg('현장 조사 '+count+'건 보고'+(xp?' · +'+xp+' EXP':' 완료')+(trainingTown()?' · 30레벨까지 '+missing()+' EXP':''));
   }
  });
  return true;
 }
 // A preview shares the existing receipt rules. Reporting is always explicit.
 // The board estimate includes later lessons and the current unclaimed page.
 let adviceCache;
 // Stay on the road after accepting a local commission. The right-hand
 // entrance is the first stop. Gather on the way out and turn in together.
 function fieldAdvice(hub,rows,left,immediate,desktop){
  const j=map()?.journey;
  if(!rows.length||!j||j.key!==hub||immediate>=left)return;
  const stop=row=>{
   const target=MAPS[row.map],region=target?.journey;
   if(!region?.i||region.key!==hub)return;
   const spot=row.map===p.map;
   const base={id:row.id,map:row.map,label:row.objectives[0].label};
   if(row.id.startsWith('dispatch:')){
    const task=spot&&window.LeafDispatch?.spot?.();
    if(spot&&!task?.field)return;
    return {...base,x:task?.x,radius:108};
   }
   if(row.id.endsWith(':1')){
    const node=window.LeafRoads?.gatherNodes(target)?.at(-1);
    if(node)return {...base,x:node.x,radius:65,label:'이곳에서 재료 채집'};
   }else if(row.id.endsWith(':2'))return {...base,x:310,label:'푸른 탁본 조사'};
   else if(row.id.endsWith(':0'))return {...base,label:row.fieldNote||base.label};
  };
  const stops=rows.map(stop).filter(Boolean);
  // On the same map finish gathering before highlighting the next animal.
  stops.sort((a,b)=>Number(a.id.endsWith(':0'))-Number(b.id.endsWith(':0')));
  const here=stops.find(t=>t.map===p.map);
  if(here)return here;
  if(!j.i&&desktop)return;
  // Do not turn back after the first success if another site is ahead.
  const forward=stops.filter(t=>MAPS[t.map].journey.i>j.i).sort((a,b)=>MAPS[a.map].journey.i-MAPS[b.map].journey.i);
  return forward[0]||(!desktop?stops[0]:undefined);
 }
 function trainingPlan(hub,aim,rows){
  const fieldMap=aim.map,area=aim.region,town=Story.ids[hub],left=missing();
  const open=rows.filter(r=>!r.claimed&&r.status!=='completed');
  const surveys=open.filter(r=>r.id.startsWith('survey:'));
  const ready=r=>r.status==='ready'||r.status==='available'&&r.objectives.some(o=>o.total>0&&o.count>=o.total);
  const records=surveys.filter(ready),pending=surveys.filter(r=>!ready(r));
  const home=pending.filter(r=>mapKey(r)===hub);
  const field=open.filter(r=>r.id.startsWith('dispatch:'+hub+':'));
  const reports=field.filter(ready),errands=field.filter(r=>!ready(r));
  const page=open.find(r=>r.id.startsWith('wayboard:'+hub+':'));
  const pages=page?window.LeafWayboard?.remaining?.():null;
  const board=pages?pages.reduce((n,a)=>n+a.xp,0):page?Math.max(page.reward.xp,window.LeafWayboard?.estimate?.()||0):0;
  const sum=list=>list.reduce((n,r)=>n+r.reward.xp,0);
  const signed=page&&ready(page)?page.reward.xp:0;
  const immediate=sum(records)+sum(reports)+signed;
  const local=sum(home)+sum(errands)+board-signed;
  const other=sum(pending)-sum(home);
  // Separate turn-ins, new drills and fieldwork. A won page is already
  // in immediate. Old saves may lack species entries, unlike current runs.
  const drills=board-signed,road=local-drills,townOnly=immediate+drills>=left;
  const needsFight=home.filter(r=>/:(0|3)$/.test(r.id));
  const noHunt=immediate+local-sum(needsFight)>=left;
  const stillInTown=map()?.journey?.key===hub&&map().journey.i===0;
  let rounds=0,required=left-immediate;
  for(const a of pages||[]){
   if(required<=0)break;
   if(signed&&a===pages[0])continue;
   required-=a.xp;if(!a.won)rounds++;
  }
  const path={townOnly,noHunt,drills,road,rounds,collect:0,rubbing:false,requests:errands.length};
  for(const r of home){
   if(r.id.endsWith(':1'))path.collect=r.objectives[0].total-r.objectives[0].count;
   if(r.id.endsWith(':2'))path.rubbing=true;
  }
  const tasks=[],muted=journal().muted||[],allowed=r=>!muted.includes(r.id);
  let suggestion=null;
  function task(group,name,hint,x,label,xp=sum(group)){
   if(!group.length||!xp)return;
   const row=group.find(allowed)||group[0];
   tasks.push({id:row.id,map:row.map,area:row.region,name,hint,xp});
   if(!suggestion&&Number.isFinite(x)&&label&&allowed(row))
    suggestion={id:row.id,map:town,x,label};
  }
  const signing=surveys.some(r=>r.status==='available');
  const maren=signing?'수락 후 다시 말 걸어 보고':'기록관에게 보고';
  task(records,'마렌 · 기록 '+records.length+'건',maren,archiveX,'마렌 · '+(signing?'수락 후 ':'')+records.length+'건 보고');
  const client=window.LeafDispatch?.client?.(hub);
  if(reports.length)task(reports,reports[0].npc+' · '+reports.length+'건','마을 중앙 오른쪽에서 보고',client?.x,reports[0].npc+'에게 보고');
  const exercise=()=>{
   const tip=signed?'결과 보고':page.status==='available'?'실습 시작':'실습 이어 하기';
   const more=pages?.length>1?' · 남은 '+pages.length+'건 합계':board>page.reward.xp?' · 다음 실습 포함':'';
   task([page],'교관의 작전판','마을 오른쪽 끝 · '+tip+more,window.LeafWayboard?.client?.(hub)?.x,'작전판 · '+tip,board);
  };
  // Prioritize the board only in town. An accepted assignment still
  // points at its object on the field, even one XP short of promotion.
  const preferBoard=page&&townOnly&&stillInTown;
  if(signed||preferBoard)exercise();
  if(errands.length){
   const who=errands[0].npc,offer=errands[0].status==='available';
   task(errands,who+' · 부탁 '+errands.length+'건',offer?'마을 중앙 오른쪽에서 수락':'현장을 조사하고 마을에서 보고',client?.x,offer?who+'에게 부탁 받기':'');
  }
  if(home.length){
   const offer=home[0].status==='available';
   task(home,'마렌 · 현장 조사 '+home.length+'건',offer?'의뢰를 받은 뒤 현장 조사':home[0].objectives[0].label,archiveX,offer?'마렌 · 조사 수락':'');
  }
  if(page&&!signed&&!preferBoard)exercise();
  const visits=errands.concat(home).filter(r=>r.status==='active'&&allowed(r));
  suggestion=fieldAdvice(hub,visits,left,immediate,suggestion)||suggestion;
  const hunt=!!window.LeafQuestLog?.prefersHunt?.(fieldMap);
  const next=hunt?null:suggestion;
  const huntOnly=window.LeafRoads?.trainingKills?.(fieldMap)??null;
  const kills=immediate+local?window.LeafRoads?.trainingKills?.(fieldMap,immediate+local)??null:huntOnly;
  // Offer a comparison only. A visit to an earlier town is never forced
  // and never counts toward the local estimate or the automatic route.
  const towns=paths[p.job],here=map()?.journey?.key;
  const origin=towns.includes(here)?here:hub;
  const distance=r=>Math.abs(towns.indexOf(mapKey(r))-towns.indexOf(origin));
  const old=pending.filter(r=>mapKey(r)!==hub&&allowed(r));
  old.sort((a,b)=>distance(a)-distance(b)||b.reward.xp-a.reward.xp);
  const earlier=old[0]?.id||null;
  const withEarlier=earlier&&!hunt&&left>immediate+local?
   window.LeafRoads?.trainingKills?.(fieldMap,immediate+local+other)??null:null;
  aim.oathPlan={target:30,left,immediate,local,other,earlier,withEarlier,area,fieldMap,kills,huntOnly,tasks,suggestion,next,path};
  if(next){aim.map=next.map;aim.region=MAPS[next.map].name}
  adviceCache={owner:p,story:p.story,map:p.map,level:p.level,xp:p.xp,fieldMap,hunt,next,time:Date.now()};
 }
 // Signs are drawn every frame. A fresh quest snapshot also refreshes the arrow.
 function trainingAdvice(){
  if(!trainingTown())return;
  const a=adviceCache;
  if(a&&a.owner===p&&a.story===p.story&&a.map===p.map&&a.level===p.level&&a.xp===p.xp&&
     a.hunt===!!window.LeafQuestLog?.prefersHunt?.(a.fieldMap)&&Math.abs(Date.now()-a.time)<220)return a.next;
  return log().find(r=>r.oathPlan)?.oathPlan.next;
 }
 function log(){
  if(!valid())return masteryLog();
  const rows=paths[job()].flatMap(k=>all.get(k)?.log()||[]);
  const q=active()?.current();
  if(q)rows.push(describe(q,false));
  else if(!p.job){
   const step=window.LeafFirstOath?.plan()??window.LeafFirstOath?.returnTrip?.();
   if(step)rows.push(LeafFirstOath.log(step));
  }
  rows.push(...(window.LeafDispatch?.log()||[]));
  const hub=trainingTown();
  const visiting=map()?.journey;
  const deskKey=!hub&&visiting?.i===0&&eligible(visiting.key)?visiting.key:null;
  const carried=new Map();
  if(deskKey)for(const row of travellingNotes(deskKey)){
   const key=mapKey(row);
   row.map=Story.ids[deskKey];row.region=MAPS[row.map].name;row.reportAt=deskKey;
   row.description+='\n'+row.region+'의 마렌이 지난 마을의 기록도 받아 줍니다.';
   if(!carried.has(key))carried.set(key,[]);
   carried.get(key).push(row);
  }
  for(const key of paths[job()]){
   if(carried.has(key))rows.push(...carried.get(key));
   if(!hub&&!journal().surveys?.[key]&&!at(key)&&(!map()?.journey||map().journey.key!==key||p.secondJob||p.level>=30))continue;
   for(const row of survey(key)||[]){
    if(carried.has(key)&&documented(row))continue;
    if(hub&&!row.claimed&&['available','ready'].includes(row.status)){
     const desk=map()?.journey?.key===key?key:hub;
     row.map=Story.ids[desk];row.region=MAPS[row.map].name;
     row.reportAt=desk;
     if(desk!==key)row.description+='\n'+row.region+'의 마렌에게 지난 기록도 가져갈 수 있어요.';
    }
    rows.push(row);
   }
  }
  // At an ordinary desk all signed receipts are handled before the offer.
  if(deskKey){
   const pages=rows.filter(r=>r.id.startsWith('survey:')&&(r.reportAt||mapKey(r))===deskKey);
   if(pages.some(r=>r.status==='ready'))for(const r of pages){
    if(r.status==='available'&&documented(r))r.description='이미 기록이 있어요. 마렌에게 먼저 끝낸 조사를 보고하세요. 이 의뢰를 수락한 뒤 다시 말을 걸어 보고할 수 있어요.';
   }
  }
  rows.push(...(window.LeafWayboard?.log()||[]));
  const vow=hub&&rows.find(r=>r.id==='vow:'+hub);
  if(vow)trainingPlan(hub,vow,rows);
  return rows.concat(masteryLog());
 }
 const near=x=>Math.abs(p.x-x)<=150&&Math.abs(p.y-GROUND)<20;
 const landing=()=>valid()&&!p.job&&at('landing_'+job());
 const intro=()=>valid()&&at(start(paths[job()][0]))&&(landing()||p.job);
 function promotionReady(){
  const q=active()?.current();
  return !!(q?.promotion&&at(q.map)&&near(map().width/2)&&p.level>=30&&p.hp>0&&started&&!window.leafLoading);
 }
 const speechFor=lines=>({type:'dialogue',lines:lines.map(([speaker,line,expression='neutral'])=>({speaker,line,expression,npcId:speaker==='모험가'?'player':speaker,roadSpeaker:speaker!=='모험가'}))});
 // An answer is a memory, not another promotion requirement or a reward.
 // The last field has two possible histories. Returning players can lack both.
 const secondVows={
  warrior:{
   title:'성문 옆의 등불',token:'돌아올 불빛',icon:0,
   before:['권양소 지붕 위로 올렸던 불 기억하나? 그날 멀리서도 집이 보인다며 다들 웃었지.',
    '자네가 비춘 돌계단으로 마지막 수레꾼이 올라왔네. 어둠 속에선 저 한 칸이 아득하거든.'],
   plain:'지난번에 등불을 한 자루 달랬지. 심지는 새로 갈아 끼워 뒀네.',
   prompt:'‘집에 먼저 온 사람이 불을 켜 두기.’ 쪽지를 접어 넣고 등불에 불을 붙였다.',
   options:['성문 아래, 아이 눈높이에 건다','등불을 들고 성문 밖으로 나간다'],
   reply:[
    ['이쯤이면 될까요? 저 애가 발꿈치를 들지 않아도 불을 켤 수 있게요.','손 좀 보게. 자네가 걸기도 전에 벌써 손잡이를 잡았군.','그럼 오늘은 네가 먼저 집에 온 거네.'],
    ['문밖으로 조금만 더 나가 보겠습니다. 저 굽이를 돌아야 성문이 보이거든요.','그럼 이쪽 불은 내가 맡지. 자네가 돌아올 때도 불빛이 있어야 하니까.','예. 돌아오는 길에 저도 한 번 흔들어 보이겠습니다.']
   ],
   arrival:['저기 저 작은 불도 성문에 걸어 둔 것처럼 아이 키에 딱 맞네요.','저 굽이에서도 나루가 보일까요? 등불을 들고 앞까지 가 볼게요.'],
   home:['그 아이가 이젠 제 손으로 심지를 갈아 끼운다네. 등불은 여전히 거기 걸려 있지.','구부러진 길 끝에서 자네가 불을 흔들었을 때, 성문에 있던 녀석들이 모조리 뛰어나왔다네.']
  },
  mage:{
   memory:[
    ['손바닥 좀 보렴. 나무껍질 자국이 다 가셨네.','묵이랑 손가락 하나씩 펴는 연습을 했거든요. 새끼손가락이 제일 어렵던데요.'],
    ['주머니에서 자꾸 달그락거리네. 열매 씨앗이니?','네. 묵이랑 열매를 나눠 먹었더니 씨가 딱 두 개 나왔어요. 하나는 여기 심어도 돼요?']
   ],
   title:'물에 남는 글씨',token:'이름을 비추는 물',icon:310,
   before:['네가 징검돌에 올려 둔 신발을 가져간 아이 기억나니? 물가에 두 줄로 난 발자국 좀 봐.',
    '네가 마지막 음을 비워 둔 노래, 저 아이가 아직 흥얼거리고 있네.'],
   plain:'저 아이도 물에 글씨를 써 보고 싶은가 봐. 한참 전부터 네 손끝만 보거든.',
   prompt:'물 위의 내 이름 옆에 한 줄이 비어 있다. 아이가 물가로 한 뼘 다가왔다.',
   options:['아이가 직접 쓰도록 손을 내민다','엘리나가 하던 말을 쓴다'],
   reply:[
    ['손가락으로 살짝 건드려 봐. 그래, 삐뚤어져도 돼.','어머. 제 이름보다 네 이름을 먼저 따라 썼어.','그러게요. 누가 제 이름을 써 주는 걸 이렇게 보고 있으니 참 좋네요.'],
    ['“밥 먹자.” 집에서는 이 말 한마디면 제가 어디 있든 달려왔거든요.','그런데 왜 자꾸 끝에 점을 찍어?','점이 아니라… 빗방울인가 봐요. 선생님, 오늘은 같이 드실래요?']
   ],
   arrival:['아까 아이가 쓴 제 이름도 물결에 저렇게 흔들렸어요.','여긴 물가까지 밥 냄새가 나네요. 선생님도 한 그릇 다 드셨을까요?'],
   home:['물가에 내 이름도 생겼어. 저번에 네 글씨를 따라 쓰던 그 애가 적었더라.','그날 네가 밥 먹자고 해 준 거 기억나니? 오늘은 내 차례야. 국 식겠다. 어서 오렴.']
  },
  archer:{
   memory:[
    ['해솔이가 빈 그릇 하나를 자꾸 품에 안고 다니더구나.','제 밥그릇이에요. 자리 하나만 부탁했는데, 솜까지 두르고 안고 왔네요.'],
    ['해솔이가 이번엔 상에 얌전히 앉아 있더라. 주먹밥이 두 개나 앞에 있는데도.','하나는 제 몫인가 봐요. 지난번엔 제가 그릇을 나르느라 같이 못 먹었거든요.']
   ],
   title:'마지막 배의 답신',token:'이름을 새긴 조개',icon:109,
   before:['마지막 조개를 쥔 유라가 저기서 손을 흔드네. 이번엔 자기 몫도 제대로 셌나 봐.',
    '서린이랑 유라가 매단 조개 두 개, 바람이 불 때마다 나란히 부딪히네.'],
   plain:'저기 돛 너머를 봐. 네가 보이는지 묻던 아이가 오늘도 손을 흔드네.',
   prompt:'건너편 부두에서 작은 손이 흔들린다. 돛이 펄럭일 때마다 손이 보였다 사라진다.',
   options:['조개를 두 번 부딪쳐 답한다','활을 내려놓고 두 팔을 흔든다'],
   reply:[
    ['딱, 딱. …들렸을까요?','쉿. 활시위 좀 잡고 있어 봐. 저쪽에서도 두 번 소리가 났어.','한 번 더 왔어요. …아, 저건 한 번 더 해 달라는 거구나!'],
    ['여기야! 나도 네가 보여!','너 혼자 흔들어도 될 것을, 내 팔은 왜 잡아 올리니?','둘 다 무사하다고 알려 줘야죠. 선생님도 좀 더 높이요!']
   ],
   arrival:['저 배에도 조개가 달렸네요. 두 번씩 부딪치고 있어요.','저 배에서도 이쪽을 보네요. 잠깐만요, 저도 두 손을 비울게요.'],
   home:['그 조개 소리가 이젠 아침 인사래. 부두에 가면 누구든 두 번씩 답해 줘.','이젠 배가 들어올 때마다 부둣사람들이 두 팔을 번쩍 든대. 나도 덕분에 어깨가 다 풀렸어.']
  },
  fighter:{
   memory:[
    ['벽에 붙여 둔 내 얼굴 말이다. 분명 졸고 있었는데 오늘 보니 한쪽 눈을 떴더구나.','제가 그렸어요. 사범님이 보고 계셔야 제가 꾀를 안 부리죠.'],
    ['출석부 맨 뒷장에 누가 한 줄 더 썼더구나. 내일은 사범님도 같이 뛰기.','그 밑에 동그라미 친 건 저예요. 다들 사범님 신발 끈부터 챙기던데요?']
   ],
   title:'첫 아침 수련',token:'신발 끈을 매고',icon:600,
   before:['아침 수련은 자네 몫이다. 진흙 둑에 판자를 깔던 아이도 왔구나. 저기 맨 뒤에.',
    '아침 수련은 자네 몫이다. 무간의 걸음에 맞춰 돌을 놓던 아이가 또 맨 뒤에 섰구나.'],
   plain:'약속대로 오늘 아침 수련은 자네가 맡거라. 맨 뒤에 선 아이도 들리게 말이다.',
   prompt:'신발 끈을 다 맨 아이들이 나를 올려다본다. 첫 구령을 외칠 차례다.',
   options:['“맨 뒷사람, 오늘은 어디까지 뛸까?”','“둘씩 나란히! 옆 친구와 발을 맞춰!”'],
   reply:[
    ['저기 둑까지? 좋아. 오늘 길잡이는 너야. 다들 저 애 뒤로, 출발!','잠깐, 나는 어디에 서면 되느냐?','사범님, 끈부터 매세요. 길잡이가 벌써 사범님을 기다리잖아요.'],
    ['하나, 둘! …잠깐, 한 명이 남네. 너는 나랑 같이 뛰자.','허허, 네가 벌써 숨이 차느냐?','옆에서 자꾸 웃겨서요. 사범님도 같이 뛰세요. 하나, 둘!']
   ],
   arrival:['첫 수련 때 길잡이를 맡은 애도 저렇게 손을 번쩍 들었는데.','하나, 둘. 옆 사람과 발을 맞추니 여기까지 금방이네요.'],
   home:['그 애가 이젠 날마다 달릴 길을 그려 온다. 이 늙은이 쉬어 가라고 중간에 의자도 그렸더구나.','이젠 누구 하나 짝이 없으면 다들 내 옆자리를 비워 둔다. 아침마다 뛰려니 고되구나, 허허.']
  }
 };
 function pledgeEcho(when){
  const id=p.job,n=journal()?.secondOath?.[id];
  return n===0||n===1?secondVows[id]?.[when]?.[n]:undefined;
 }
 function pledge(key){
  const id=job(),j=journal(),who=teachers[id],script=secondVows[id],mid=map().width/2;
  const [question,answer]=vows[id],side=p.x<mid?-1:1;
  const trail=id==='warrior'?(j.ashgateSignals?.ag_lock?.paid!=null?0:j.ashgateSignals?.ag_wall?.paid!=null?1:null):j.firstTrails?.[key]?.pick;
  const recall=(trail===0||trail===1)?script.before[trail]:script.plain;
  const art=window.LeafReunionArt?.keepsake?.(script.token,script.icon);
  const lines=n=>{
   const [a,b,c]=script.reply[n];
   return speechFor([['모험가',a],[who,b],['모험가',c,id==='fighter'||id==='archer'?'happy':'neutral']]).lines;
  };
  let chosen;
  const tail={type:'dialogue',lines:lines(0)};
  const choice={type:'choice',title:script.title,prompt:script.prompt,options:script.options,
   landscape:()=>LeafRoads.witnessArt(who,art),select:n=>{
    if(n===0||n===1){chosen=n;tail.lines=lines(n)}
   }};
  // The third field visit in the last district takes three actions. Older
  // saves can reach this scene without having made a choice there.
  const mark=j.witnesses?.['vow:'+key+':6'];
  const memory=mark?.hits===3&&(mark.pick===0||mark.pick===1)?script.memory?.[mark.pick]:null;
  const opening=[[who,question],['모험가',answer,'serious']];
  if(memory)opening.push([who,memory[0]],['모험가',memory[1]]);
  opening.push([who,recall]);
  void play(opening,()=>{
   if(p.job!==id||journal()!==j||active()?.key!==key||!promotionReady())return;
   // Escape before an answer must not fabricate one. Reopening a cancelled
   // career menu can replace the memory but cannot pay any XP or SP.
   if(chosen!=null){
    const prev=j.secondOath;
    j.secondOath={...prev,[id]:chosen};
    if(save()===false){if(prev)j.secondOath=prev;else delete j.secondOath}
   }
   openMenu('secondJob');
  },mid,speech=>{
   const focus={type:'focus',x:mid+side*48,y:GROUND-82,zoom:1.16,ms:340};
   const lead=id==='fighter'&&p.y===GROUND?[{type:'face',dir:side},{type:'walk',x:mid+side*134,ms:205}]:[];
   return [focus,speech,choice,...lead,tail,{type:'face',dir:-side}];
  });
 }
 let playing=false;
 async function play(lines,finish,speakerX,frame){
  const hero=p,slot=activeCharacterSlot,room=p.map,story=p.story;
  playing=true;
  try{
   const speaker=lines[0][0],steps=[];
   const atCamp=speaker===teachers[p.job]&&mentorHere(),gap=atCamp?70:94;
   const x=Number.isFinite(speakerX)?speakerX:speaker==='모험가'?null:atCamp?1190:landing()?350:map()?.journey?.i===0?(speaker===archivist?archiveX:map().width/2):null;
   if(x!=null&&p.y===GROUND&&near(x)){
    const side=p.x<x?-1:1,distance=gap-Math.abs(p.x-x);
    if(distance>2)steps.push({type:'walk',x:x+gap*side,ms:Math.max(90,Math.round(distance*1000/260))});
    steps.push({type:'face',dir:-side});
   }
   const speech=speechFor(lines);
   if(frame)steps.push(...frame(speech));else steps.push(speech);
   const result=await StoryEvents.play(steps);
   if((result==='complete'||result==='skip')&&started&&slot===activeCharacterSlot&&p===hero&&p.map===room&&p.story===story&&p.hp>0)finish(result);
  }finally{playing=false}
 }
 function speak(){
  if(!started||playing||menuOpen||Story.paused||window.leafLoading||p.hp<=0)return false;
  const opening=window.LeafFirstOath?.plan();
  if(opening)return LeafFirstOath.talk(opening,play);
  if(training()||archiveTalk())return true;
  if(map()?.journey?.i===0&&map().journey.key===trainingTown()&&near(map().width/2))return conclude();
  return false;
 }
 function conclude(){
  const api=active(),q=api?.current();
  if(!q||!at(q.map)||playing||!ready(q)||q.kind==='talk'&&!near(map().width/2))return false;
  if(q.promotion){
   if(!promotionReady()){
    if(p.level<30&&near(map().width/2)){
     const desk=reportDesk(api.key);
     const town=api.plan().places[q.training];
     const lead={
      warrior:'성문을 지키는 일은 성 밖에서부터 시작되는 법이지. 자네가 밟은 길도 누군가에겐 돌아올 길일 테니.',
      mage:'네가 적어 둔 작은 글씨들 좀 보렴. 이게 벌써 마을 넷을 잇는 길이 됐구나.',
      archer:'돌아오는 길에 뒤도 가끔 돌아봤니? 같은 길도 거꾸로 보면 영 딴판이거든.',
      fighter:'숨이 얼마나 고르게 돌아오는지 한번 세 보거라. 이제 한 고개만 더 넘으면 되겠구나.'
     }[job()];
     const advice=desk.mark==='report'?'마렌이 기다리고 있어요. 끝낸 조사부터 보고할게요.':
      desk.mark==='sideOffer'?'마렌이 지도를 만든다고 했죠. 지나온 길에서 적은 것도 가져가 볼게요.':
      desk.rows.some(r=>!r.claimed)?'맞아요. 마렌의 지도에도 아직 빈자리가 있어요.':
      '한 번 더 연습하고 올게요.';
     const drill=window.LeafWayboard?.client(api.key);
     const tail=drill?({warrior:'오른쪽 끝 작전판에 동문 지도를 걸어 두었네.',mage:'오른쪽 끝 작전판에 네가 들었던 목소리들을 옮겨 뒀어.',archer:'오른쪽 끝 작전판에서 돌아오는 길도 찾아볼래?',fighter:'오른쪽 끝 작전판에 자네 발자국을 그려 보았네.'}[job()]+' 30레벨에 여기서 다시 만나자.'):job()==='warrior'?town+'에서 몸을 더 풀고 오게. 30레벨이 되면 이 자리에서 두 번째 맹세를 받겠네.':
      job()==='archer'?town+'에 한 번 더 다녀와. 30레벨이 되면 여기서 두 번째 맹세를 하자.':
      town+'에서 조금 더 몸을 풀고 오너라. 30레벨이 되면 두 번째 맹세를 받겠다.';
     void play([[teachers[job()],lead],['모험가',advice],[teachers[job()],tail]],()=>{msg('30레벨까지 '+missing()+' EXP 남음')});
    }else msg(q.label);
    return true;
   }
   pledge(api.key);
   return true;
  }
  const plan=api.plan(),next=plan.rows[serial(api.key)+1],name=plan.people[q.target];
  const witness=plan.people[q.who],voices=window.LeafRoadVoices?.[api.key];
  const exchange=part=>(voices?.[part]||[]).map((text,i)=>{
   if(part==='close')text=window.LeafRoadAnswers?.report(journal(),api.key,i)??text;
   const sober=part==='open'&&i%2&&({stillwater:[7],pinewatch:[3,7],emberstep:[5,7]})[api.key]?.includes(i);
   if(api.key==='dawnwall'&&part==='middle')return ['모험가',i%2?text:'「'+text+'」','neutral'];
   return [i%2?'모험가':witness,text,sober?'serious':'neutral'];
  });
  const lines=q.kind==='talk'?[...exchange(next?'open':'close'),[name,q.line],['모험가',replies[api.key][next?0:1]]]:[['모험가',q.line,'serious']];
  if(q.kind==='talk'&&next){
   lines.push([name,leads[api.key]]);
   const hint=window.LeafFirstTrails?.clue(api.key);
   if(hint)lines.push([name,hint]);
   if(firstSurvey[api.key]&&p.level<30&&!p.secondJob&&!journal().surveys?.[api.key]&&
      !journal().muted?.some(id=>id.startsWith('survey:'+api.key+':')))lines.push([name,firstSurvey[api.key]]);
   const invitation=window.LeafDispatch?.invitation?.(api.key);
   if(invitation)lines.push(['모험가',invitation]);
  }else if(q.kind==='talk'){
   if(paths[job()].at(-1)===api.key)lines.push(...memory(api.key));
   const echo=window.LeafFirstTrails?.recall(api.key);
   if(echo)lines.push(['모험가',echo]);
   if(p.level<30&&paths[job()].at(-1)!==api.key){
    const records=reportDesk(api.key)?.rows.filter(r=>documented(r)&&!journal().muted?.includes(r.id))||[];
    if(records.length){
     const note={
      mage:'잉크가 다 마르기도 전에 몇 줄을 더 적었어요.',
      archer:'갈림길마다 남긴 표시를 수첩에 옮겨 뒀어요.',
      fighter:'길에서 본 걸 적다 보니 수첩이 벌써 이만큼 찼네요.'
     }[job()];
     lines.push(['모험가',note+' 마렌에게 보여 줘야겠어요.'],[name,'기록관이라면 다음 마을에서도 만날 수 있어요. 오던 길을 되짚을 필요는 없어요.']);
    }
   }
  }
  if(serial(api.key)===6)lines.push(...exchange('middle'));
  const credit=(result,pick)=>{
   if(api.current()?.id!==q.id)return;
   const j=journal(),book=j.pilgrimage||{},extra=[];
   // Never rewrite a completed chapter when F8 reopens it. Older saves
   // without an answer keep the unbranched report, even on replay.
   if(serial(api.key)===11&&(pick===0||pick===1)&&book[api.key]?.reunion?.pick===pick&&
      (j.labVowThrough?.[api.key]??0)<12){
    const saved=j.roadAnswers?.[api.key];
    if(saved!==0&&saved!==1)extra.push([j,'roadAnswers',{...j.roadAnswers,[api.key]:pick}]);
   }
   if(serial(api.key)===1){
    const draft={firstTrails:j.firstTrails};
    window.LeafFirstTrails?.record(api.key,book[api.key],draft);
    if(draft.firstTrails!==j.firstTrails)extra.push([j,'firstTrails',draft.firstTrails]);
   }
   const xp=replayStep(api.key)?0:levelXP(q.level);
   const page={step:serial(api.key)+1,count:0,seen:[]};
   // The first encounter, answer and XP belong to the same saved step.
   const hearth=j.hearth?.[api.key];
   if(!next&&hearth?.won&&!hearth.read)extra.push([hearth,'read',true]);
   if(!j.pilgrimage)extra.push([j,'pilgrimage',book]);
   if(!saveHandoff(book,api.key,page,xp,extra))return;
   hud();
   const earned=xp?'+'+xp+' EXP':'다시 보기';
   const follow=!next&&active()?.current();
   const goal=follow?.promotion&&p.level<30?'30레벨까지 '+missing()+' EXP · '+(trainingAdvice()?.label||'퀘스트 창에서 수련 방법 확인'):
    follow&&follow.kind==='talk'?MAPS[Story.ids[follow.map]].name+' · '+follow.label:null;
   msg(goal?earned+' · '+goal:q.title+' · '+earned);
   if(result==='complete'&&q.kind==='inspect'&&q.total===3)window.LeafRoadCases?.offer();
  };
  if(q.kind==='talk'&&!next){
   const bridge=exchange('bridge');
   if(window.LeafHearth?.handle(q,name,lines,bridge,credit))return true;
   lines.push(...bridge);
  }
  if(window.LeafTrek?.handle(q,credit,lines)||window.LeafReunion?.handle(q,credit,lines))return true;
  if(!window.LeafFieldStories?.handle(q,credit,lines))void play(lines,credit);
  return true;
 }
 // Short local responses depend on real, species-specific codex records.
 const encounters={
 "stillwater": [
  "wick",
  "심지나방",
  "고마워요. 밤마다 명부 위로 날아들어서 등잔을 저만치 떼어 놓고 썼거든요."
 ],
 "wordfall": [
  "stamp",
  "도장발벌레",
  "제 도장 옆에 꼭 발도장을 찍더라고요. 엄마가 보시면 고양이를 들인 줄 아시겠어요."
 ],
 "unbound": [
  "unbound_mob4",
  "아교달팽이",
  "그 녀석이 책등을 지나가면 꼭 두 장씩 넘어가요. 풀은 저보다 잘 바른다니까요."
 ],
 "vowelspring": [
  "vowelspring_mob2",
  "속삭임박쥐",
  "아직도 귓가에서 속삭이는 소리가 나니? 그럴 땐 네가 좋아하는 노래를 흥얼거려 보렴."
 ],
 "pinewatch": [
  "weaver",
  "실타래거미",
  "다리목수한테도 전해 둘게. 난간에 새 줄을 맬 때마다 거미줄부터 걷어 내야 하거든."
 ],
 "reedveil": [
  "reedveil_mob2",
  "그물거미",
  "고마워요. 새 발목에 감긴 실은 워낙 가늘어서 햇빛에 비춰 봐야 겨우 보여요."
 ],
 "saltflight": [
  "saltflight_mob2",
  "간수뱀",
  "소금이한테도 알려 줘야겠어. 물길을 볼 때마다 장화부터 뒤집어 털더라."
 ],
 "nightpine": [
  "nightpine_mob1",
  "등불해파리",
  "밤에 배를 세다 보면 꼭 한 척이 물속으로 쏙 들어가. 나도 처음엔 식겁했어."
 ],
 "emberstep": [
  "pot",
  "옹기게",
  "손은 괜찮으세요? 저도 빈 독인 줄 알고 손을 넣었다가 며칠이나 물레를 못 돌렸어요."
 ],
 "tidebreak": [
  "tidebreak_mob2",
  "말뚝문어",
  "솔이 잔교에서 저 녀석과 줄다리기를 하더구나. 팔이 여덟인 상대는 처음이라면서."
 ],
 "cinderpit": [
  "cinderpit_mob0",
  "숯검댕쥐",
  "밤마다 붕대를 갉아 놔서 제 베개 밑에 숨겼어요. 덕분에 베개가 이만큼 높아졌죠."
 ],
 "openhand": [
  "openhand_mob3",
  "장단박쥐",
  "저 녀석 날갯짓에 발을 맞추다간 금세 숨이 찬다. 네 보폭대로 가거라."
 ],
 "dawnwall": [
  "dawnwall_mob0",
  "바위멧돼지",
  "마부 렌에게도 전해 주겠네. 수레를 세워 두면 밤새 바퀴에 등을 비벼 대는 놈들이지."
 ]
};
 function memory(key){
  const record=encounters[key];if(!record)return [];
  const [id,name,answer]=record,kills=p.story.monsterBook?.entries?.[key+'/'+id]?.kills;
  if(!Number.isSafeInteger(kills)||kills<1)return [];
  return [['모험가','이 근방에서 '+name+'도 봤어요. 제가 잡은 것만 '+kills+'마리예요.'],[tales[key][1],answer]];
 }
 function resident(){
  const j=map()?.journey,key=j?.key;
  if(j?.i!==0||!replies[key]||!eligible(key)||!serial(key))return;
  const q=active()?.current();
  if(q?.map===key&&q.kind==='talk'||window.LeafFinale?.replayHere?.())return;
  return {name:tales[key][1],line:replies[key][all.get(key).completed()?3:2]};
 }
 function visit(){
  const npc=resident();
  if(!npc||playing||!near(map().width/2))return false;
  const key=map().journey.key;
  const extra=all.get(key)?.completed()&&!journal().recalledAnimals?.[key]?memory(key):[];
  void play([[npc.name,npc.line],...extra],()=>{
   if(extra.length)saveHandoff(journal(),'recalledAnimals',{...journal().recalledAnimals,[key]:true})
  });
  return true;
 }
 // Read-only descriptions for F8, including future rows. No character required.
 function debugPlans(){
  const story=[];
  for(const [job,keys] of Object.entries(paths))for(const key of keys){
   const plan=all.get(key)?.plan();if(!plan?.rows?.length)continue;
   const town=plan.places[key],level=plan.rows[0].level;
   const goals=plan.rows.map(({id,map,level,title,label,kind,total,target},i)=>({
    id,key,job,home:key,step:i,map,level,title:title+' · '+label,action:kind,total,target
   }));
   story.push({job,key,town,level,goals});
  }
  const mastery=Object.entries(lessons).map(([secondJob,[skill,name,legacy]])=>({secondJob,skill,name,legacy}));
  return {story,mastery,topics:topics.slice(),archiveX};
 }
 return Object.freeze({debugPlans,field,active,log,intro,landing,eligible,speak,archive,archiveMark,saveHandoff,fieldAction,trainingTown,trainingAdvice,resident,visit,conclude,mentorVisit,mentorPin,masteryDraw,masteryKill,bindMastery,updateDescriptions,promotionReady,pledgeEcho,teachers,paths,tally,
  townSpeaker:key=>tales[key]?.[1],seen:key=>data()?.[key]?.seen||[]});
})();
