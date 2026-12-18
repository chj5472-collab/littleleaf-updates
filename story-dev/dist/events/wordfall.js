'use strict';
// Mage II. The two readings of the seal open different investigations.
window.LeafWordfall=(()=>{
 const room='ridge',town='wordfall',orchard='wf_orchard',pipes='wf_pipes',press='wf_press',
  dome='wf_dome',choir='wf_choir',stage='wf_stage';
 const places={[room]:'약속의 전망대',[town]:'별활자 마을',[orchard]:'그림자 과수원',[pipes]:'바람피리 언덕',
  [press]:'한밤 인쇄소',[dome]:'구멍 난 천문대',[choir]:'침묵의 합창석',[stage]:'마지막 낭독실'};
 const people={leon:'레온',hero:'모험가',ori:'오리',narim:'조판사 나림',ren:'과수지기 다래',sen:'조율사 소이',
  min:'인쇄공 모건',ael:'천문학자 예울',kit:'낭독가 이음',ves:'대필사 베스퍼'};
 const enemies={pear:'그림자배',whistle:'피리도깨비',stamp:'도장발벌레',comet:'꼬리별가오리',
  rest:'쉼표지기',mimic:'따라말이',vesper:'대필사 베스퍼'};
 const rows=[];
 function add(level,title,map,who,kind,target,total,label,xp,coins,text,item='',potions=0,order){
  const id='wordfall:'+String(rows.length+1).padStart(2,'0');
  rows.push({id,level,title,map,who,kind,target,total,label,order,reward:{xp,coins,potions,items:item?[item]:[]},
   lines:text.split('|').map(line=>{const [speaker,words]=line.split('>');return [people[speaker]||speaker,words]})});
 }
 add(15,'인장에 난 작은 구멍',room,'leon','talk','leon',1,'레온에게 새벽 기록의 인장 보여 주기',0,0,
 'hero>세라 선생님이 맡아 둔 인장과 같은 무늬예요. 여기, 망토를 여민 자리요.|leon>별활자 마을에서 쓰던 낭독 허가증이군. 끊어진 원 사이로 빛을 비추거나, 그 틈에 입김을 불면 기록이 열린다.|leon>처음 손댄 쪽의 흔적만 남아. 어느 쪽부터 읽어 보겠니?|leon>그 마을에선 떠난 사람의 편지를 본인 목소리로 읽어 줬어. 어느 날부터는 쓰지도 않은 문장까지 읽더구나.|hero>엘리나 아주머니가 하신 말씀도 누가 덧붙였을까요? 원래 문장을 찾아볼게요.');
 rows[0].decision={page:2,options:[
  {id:'light',label:'빛을 비춘다',reply:'기록의 이름 칸만 빛이 통과한다. 가장자리에 나뭇가지가 드리운다. 그림자 속에서 배 하나가 하늘로 떨어진다.'},
  {id:'sound',label:'입김을 분다',reply:'피리 소리 세 번. 끝 음이 사라진 자리에 누군가 숨을 들이쉬는 소리가 남는다.'}]};
 add(15,'방금까지 알던 말',town,'ori','talk','ori',1,'마을 우체국 앞에서 오리 만나기',100,14,
 'ori>엄마한테 답장을 다 썼어요. 그런데 봉투에 받는 사람을… 그… 나를 낳아 주신 분을 뭐라고 불렀죠?|hero>엄마?|ori>맞아요! 그 말이에요. 그런데 따라 하려니까 입이 안 움직여요.','unsent');
 add(15,'나무에 매달린 글자',orchard,'ren','kill','pear',12,'그림자배를 떨어뜨려 나무 아래 글자 드러내기',135,20,
 'ren>보통 배는 따면 그림자도 사라지지? 여기선 그림자가 한참 뒤에 떨어져.|hero>그 속에 글자가 하나씩 들었어요. 전부 다른 사람 필체예요.');
 add(15,'기록의 첫 갈피',orchard,'ren','inspect','shade',3,'뿌리, 가지, 열매 순으로 그림자 비추기',115,18,
 'ren>거꾸로 자란 나무에만 햇빛이 들었네.|hero>희미한 문장이 보여요. 「빌려 온 말은 해가 지기 전에 돌려줄 것.」','first_rule',2,['shade_2','shade_3','shade_1']);
 rows[3].variants={sound:{map:pipes,who:'sen',target:'flute',label:'긴 관, 짧은 관, 가운데 관 순으로 울리기',
  order:['flute_3','flute_1','flute_2'],lines:[['조율사 소이','마지막 음이 끝난 뒤에도 귀를 기울여 봐.'],['모험가','누가 속삭여요. 「빌려 온 말은 해가 지기 전에 돌려줄 것.」']]}};
 add(15,'끝나지 않는 저녁',pipes,'sen','kill','whistle',18,'피리도깨비에게서 저녁 종소리 되찾기',150,24,
 'sen>종이 울렸는데도 마을 시계는 아직 다섯 시야. 사흘째 저러고 있어.|hero>해가 지지 않으면 말을 돌려주지 않아도 된다고 생각한 걸까요?');
 add(16,'빈칸을 찍는 사람',town,'narim','talk','narim',1,'조판대에서 나림에게 오리의 편지 보여 주기',80,14,
 'narim>네모난 자국이 보이죠? 글자를 가져간 자리에 남는 거래 번호예요. 여기 오리 씨 번호를 적어 드릴게요.|hero>번호 끝에 작은 별이 있네요.','loan_tag');
 add(16,'두 번 찍힌 도장',press,'min','kill','stamp',17,'조판대에 달라붙은 도장발벌레 처치',135,22,
 'min>하나는 허락을 받은 도장, 하나는 돌려줬다는 도장인데… 왜 두 개가 똑같은 자리에 찍혔지?|hero>돌려주기도 전에 반납 도장부터 찍고 있어요.');
 add(16,'어제의 활자',press,'hero','inspect','type',3,'틀을 열고 활자를 뒤집은 뒤 종이 대기',90,15,
 'hero>「오늘도 잘 잤니?」 이게 오리의 번호로 인쇄된 문장이래요.|min>그 뒷장도 봐. 누가 답장을 주문했는지.','proof',0,['type_1','type_3','type_2']);
 add(16,'내 목소리로 온 주문',press,'hero','kill','mimic',17,'납품 창구의 따라말이 처치',135,23,
 '따라말이>엄마가 보고 싶어요. 보고 싶어요. 보고 싶어요.|ori>제가 한 말이에요. 그렇지만 답장을 주문한 적은 없어요!');
 add(16,'마침표가 없는 주문서',press,'min','inspect','register',1,'자동 주문 장부에서 별표 항목 읽기',80,16,
 'min>베스퍼가 만든 대필 주문이야. 별을 보고 빈 소원을 주문으로 접수해.|hero>혼잣말까지 허락으로 치다니. 이걸 멈추려면 어디로 가야 하죠?|min>밤을 붙잡은 천문대부터 찾아봐.','star_pass',2);
 add(17,'별이 빠진 자리',dome,'ael','talk','ael',1,'예울에게 천문대 출입패 건네기',90,14,
 'ael>천장에 구멍이 보이지? 원래 저 자리에 진짜 하늘을 비추는 별이 있었단다.|hero>그럼 우리가 본 저녁노을은…|ael>천장에 그려 놓은 거지.');
 add(17,'긴 꼬리의 주인',dome,'ael','kill','comet',19,'꼬리별가오리를 쫓아 천구 고리 드러내기',145,23,
 'ael>고리를 잘 봐. 어제 별빛이 한 바퀴 돌 때마다 저녁이 다시 시작돼.|hero>인장으로 읽었던 흔적을 여기서 한 번 더 쓸 수 있겠어요.');
 add(17,'서쪽을 찾는 법',dome,'hero','inspect','orbit',3,'그림자가 짧은 고리부터 긴 고리까지 돌리기',90,16,
 'hero>노을이 걷힌 틈으로 별 하나가 떨어졌어. 이건 햇살잎 마을에서 보던 별인데.','fallen_star',0,['orbit_1','orbit_2','orbit_3']);
 rows[12].variants={sound:{label:'높은 음부터 낮은 음까지 천구 고리 울리기',order:['orbit_3','orbit_2','orbit_1'],
  lines:[['모험가','마지막 음이 멎으니 진짜 하늘이 열렸어. 저 별… 햇살잎 마을 창가에서 보던 거야.']]}};
 add(17,'별이 읽어 준 문장',choir,'hero','kill','rest',19,'합창석 입구의 쉼표지기 처치',130,24,
 '엘리나의 목소리>우리 아이, 오늘은 집에 일찍 올 거지?|hero>아주머니… 저예요. 다녀왔어요.|kit>잠깐! 대답하면 다음 장이 인쇄돼요!');
 add(17,'다녀왔어요',choir,'kit','talk','kit',1,'이음에게 방금 인쇄된 다음 장 받기',85,16,
 'kit>여기, 방금 당신이 한 말이에요. 이젠 자신이 뭘 했는지 말해 볼래요?|hero>집에 돌아와서… 돌아와서…|kit>그 인사를 빌려 간 거예요. 이제부터는 낭독이 들릴 때는 손짓으로만 답해요.','my_line',2);
 add(18,'말 없는 합창',choir,'kit','inspect','sign',3,'손바닥, 주먹, 펼친 두 손 표식 차례로 누르기',85,15,
 'kit>손바닥은 기다려, 주먹은 거절, 두 손은 돌려줘. 낭독을 멈출 때 쓰는 옛 수어예요.|hero>…!|kit>네. 대필사에게도 거절을 전할 수 있죠.','',0,['sign_2','sign_1','sign_3']);
 add(18,'빌린 말의 무게',choir,'kit','kill','mimic',20,'다른 사람의 대답을 되풀이하는 따라말이 처치',145,24,
 '따라말이>좋아요. 좋아요. 좋아요.|kit>거절할 말을 가져간 뒤에 승낙만 남겨 뒀군요.');
 add(18,'흰 활자 한 칸',press,'narim','inspect','blank',3,'빈 활자를 식히고 다듬은 뒤 거절 표식 새기기',95,18,
 'narim>글자 없는 활자를 찍으면 한 칸이 비어요. 남의 말을 밀어 넣지 못하게 손 모양을 새겨 둘게요.|hero>고맙습니다. 이 한 칸이면 돼요.','blank_type',0,['blank_3','blank_1','blank_2']);
 add(18,'꺼지지 않는 인쇄기',press,'min','kill','stamp',22,'역회전 손잡이를 가린 도장발벌레 처치',150,25,
 'min>한 번만 거꾸로 돌리면 마지막에 찍힌 인사가 돌아갈 거야. 대신 네가 받을 다음 편지는 사라져.|hero>…한 번만 읽어 보면 안 될까요?');
 add(18,'읽지 않은 답장',press,'ori','talk','ori',1,'오리에게 미개봉 답장을 보여 주기',85,16,
 'ori>저도 엄마가 어떻게 대답하실지 매일 상상했어요. 그런데 그건 제가 쓴 뒷장이잖아요.|hero>그렇지. 아주머니가 내게 해 주실 말을 내가 정할 순 없지.|ori>같이 돌려요. 하나, 둘!|hero>…다녀왔어요. 말할 수 있어!','',2);
 add(19,'남은 목소리들',choir,'hero','kill','rest',21,'낭독실로 이어지는 쉼표지기 처치',95,24,
 'kit>오리의 번호를 찾았어요. 그런데 한 번에 한 사람씩 돌려주면 해가 다시 묶이고 말아요.|hero>그럼 주문을 건 사람에게 반납 기한부터 알려 줘야겠네요.');
 add(19,'오늘의 첫 일몰',dome,'ael','inspect','sun',3,'동쪽 차광막을 닫고 서쪽 창과 천장 열기',65,16,
 'ael>해가 넘어간다! 사흘 동안 사람들이 빌었던 소원이 전부 하늘로 올라가고 있어.|hero>별빛에 섞여 있는 저 검은 글씨는 뭐죠?','',0,['sun_2','sun_1','sun_3']);
 add(19,'검은 각주',stage,'hero','kill','mimic',25,'낭독대의 문장을 바꿔 읽는 따라말이 처치',95,24,
 'hero>「말을 돌려줄 수 없으면 그 사람의 이름을 대신 납부한다.」 원래 규칙 밑에 덧쓴 글씨예요.|ves>빈자리를 남길 수는 없어. 누군가는 반드시 대답해야 해.','black_note',2);
 add(19,'대필사 베스퍼',stage,'hero','kill','vesper',1,'빈 활자로 베스퍼의 자동 대필 주문 해제하기',115,38,
 'ves>마지막 한 칸이 비었잖아. 그럼 누가 이 아이의 편지에 답해 주지?|hero>모르겠어요. 답장이 오지 않아도 이 편지는 오리가 쓴 거예요.|ves>…수신인에게 반납합니다.|ori>엄마. 엄마! 이제 돼요!');
 add(19,'내일 부칠 편지',town,'ori','talk','ori',1,'오리에게 자기 손으로 쓴 편지 돌려주기',60,17,
 'ori>맨 아래 한 줄만 더 쓸래요. 「엄마, 저한테 편지 쓰는 법을 가르쳐 줘서 고마워요.」|narim>각주에 쓰인 활자를 떼어 냈어요. 이 모양을 찍는 곳은 한 군데뿐이에요.','void_type');
 add(20,'인장을 맡긴 이유',room,'leon','talk','leon',1,'레온에게 검은 활자의 출처 묻기',0,25,
 'leon>이 활자에 새겨진 건 글자를 지우는 금지 주문이다. 예전에 내 이름도 이걸로 한 번 지웠지.|hero>그래서 인장을 세라 선생님에게 맡기셨군요.|leon>그래. 내가 내 이름을 잊어도 누가 날 불러 줄 수 있게. 저 활자를 만든 곳은 무명성의 제본소다.|hero>다음엔 그곳에서 누가 각주를 찍었는지 찾을게요.');
 rows[25].replies={light:['모험가','인장에 빛을 비추니 이름 자리만 그림자가 비었어요. 그게 레온의 이름이었어요?'],
  sound:['모험가','인장에 입김을 불었을 때 들린 그 숨소리… 자기 이름을 말하지 못하던 레온이었나요?']};
 return LeafJobChapters.create({job:'mage',key:'wordfall',after:'stillwater',requires:'night_glass',title:'답장을 쓰는 별',
  room,mentor:'leon',places,people,enemies,rows,consume:{'wordfall:11':['star_pass'],'wordfall:20':['my_line'],'wordfall:24':['blank_type'],'wordfall:25':['unsent','loan_tag']}});
})();
