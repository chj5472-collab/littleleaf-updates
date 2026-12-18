'use strict';
window.LeafStillwater=(()=>{
 const room='mentor_mage',town='stillwater',shore='st_shore',tower='st_tower',library='st_archive',
  lens='st_lens',lake='st_lake',vault='st_vault';
 const places={[room]:'세라의 서재',[town]:'물거울 마을',[shore]:'등불 나루',[tower]:'잠긴 종탑',
  [library]:'물밑 서고',[lens]:'유리 온실',[lake]:'거꾸로 뜬 호수',[vault]:'기억의 수반'};
 const people={sera:'세라',hero:'모험가',ina:'기록사 이나',sol:'등지기 솔',bell:'종지기 도란',
  yun:'유리공 윤',ori:'수습생 오리',mae:'뱃사공 매화',noel:'우편배달부 노엘'};
 const enemies={wick:'심지나방',ink:'잉크방울',chime:'종소리박쥐',fold:'종이여우',prism:'유리날개',
  ripple:'물결망령',nere:'기억을 엮는 네레'};
 const rows=[];
 function add(level,title,map,who,kind,target,total,label,xp,coins,text,item='',potions=0,order){
  const id='stillwater:'+String(rows.length+1).padStart(2,'0');
  rows.push({id,level,title,map,who,kind,target,total,label,order,reward:{xp,coins,potions,items:item?[item]:[]},
   lines:text.split('|').map(line=>{const [speaker,words]=line.split('>');return [people[speaker]||speaker,words]})});
 }
 add(10,'촛불은 몇 개일까요',room,'sera','talk','sera',1,'세라와 물그릇 속 불빛 살펴보기',0,0,
 'sera>책상 위에 촛불 하나, 물그릇 속에 불빛 하나. 자, 제가 초를 불어 끌게요.|hero>…물속은 아직 환해요. 불꽃이 흔들리기까지 해요.|sera>지금 본 것만 말해 볼래요?|sera>그래요. 물이 어제의 불빛을 기억하는 걸 수도 있죠. 저도 처음엔 그 안에 손을 넣어 봤답니다.|hero>그럼 검은 잎새가 제게 보여 준 것도… 언제 일인지는 모르는 거네요.|sera>그걸 알아보려면 불빛 하나를 다룰 줄 알아야 해요. 먼저 수련장에서 길 잃은 불빛을 찾아봐요. 그동안 제가 물거울 마을에 편지를 보내 둘게요.');
 rows[0].question={page:2,options:[['초가 두 개였어요.','세라　제가 불어 끈 초는 하나였어요. 물속에서 심지까지 보였나요?'],
  ['불빛 하나가 남았어요.',''],['물속에서도 불이 타요.','세라　손을 대 보지 않고도 뜨겁다고 말할 수 있을까요?']]};
 add(11,'내일 도착할 편지',town,'noel','talk','noel',1,'나루 우체통 앞에서 노엘 만나기',35,6,
 'noel>이 편지 좀 읽어 봐요. 내일 새벽에 종탑이 무너진대요.|hero>누가 보낸 건데요?|noel>그게… 제 글씨예요. 저는 쓴 적이 없는데.','wet_letter');
 add(11,'먼저 울린 종',town,'ina','talk','ina',1,'이나에게 편지의 물자국 보여 주기',35,6,
 'ina>여기선 중요한 날을 물에 담아 보관해요. 요즘엔 물이 엉뚱한 날을 꺼내 와요.|hero>내일 일을 막을 수 있을까요?|ina>먼저 그 종탑이 정말 내일의 종탑인지 확인해 줘요.');
 add(11,'해가 지지 않는 나루',shore,'sol','kill','wick',10,'심지나방을 쫓아 등불 드러내기',70,12,
 'sol>밤새 나방이 몰렸는데 기름은 한 방울도 안 줄었어.|hero>세라 선생님이 보여 주신 불빛이랑 같아요.');
 add(11,'거슬러 가는 배',shore,'mae','inspect','post',3,'배가 닿았던 세 말뚝의 수위 확인',65,10,
 'mae>저 배가 거꾸로 가는 게 보이지? 사흘 전에 내가 저쪽으로 노를 저었어.|hero>말뚝에 남은 물때도 사흘 전 높이예요.');
 add(11,'문장을 삼킨 물',shore,'noel','kill','ink',15,'잉크방울 처치',85,13,
 'noel>편지 모서리에 글자가 생겼어요. 읽어 봐요.|hero>…종탑 보수 공사. 글 앞쪽이 통째로 사라져 있었군요.');
 add(11,'철거 예정일',tower,'bell','inspect','notice',1,'종탑 문에 겹쳐 붙은 공고 펼치기',60,10,
 'bell>작년에 꼭대기만 헐고 다시 지었어. 그때 노엘이 주민들한테 편지를 썼지.|hero>저 ‘내일’은 일 년 전의 내일이었네요.','dated_notice',2);
 add(12,'열세 번째 울림',tower,'bell','kill','chime',12,'종소리박쥐 처치',70,13,
 'bell>자정이면 한 번 더 울려. 그 소릴 따라 수습생 하나가 내려갔어.|hero>아래는 물뿐인데요?|bell>종이 울리면 계단이 나타나.');
 add(12,'작은 종부터',tower,'hero','inspect','bell',3,'작은 종, 중간 종, 큰 종 순으로 울리기',60,9,
 'hero>세 번째 소리가 물밑에서 돌아와. 계단 끝에 누가 등을 들고 있어!','',0,['bell_2','bell_3','bell_1']);
 add(12,'한 줄 더',library,'ori','talk','ori',1,'서가 뒤의 오리 찾아가기',40,8,
 'ori>쉿. 엄마가 편지를 읽어 주고 있어요. 딱 한 줄만 더 듣고 갈래요.|hero>…나도 다시 듣고 싶은 목소리가 있어. 여기 같이 있어도 될까?');
 add(12,'뜯겨 나간 날짜',library,'ori','kill','fold',18,'종이여우에게서 기록지 되찾기',85,14,
 'ori>이 여우들이 먹는 곳을 보세요. 모조리 날짜 칸이에요.|hero>기억이 사라진 게 아니야. 순서를 알 수 없게 만든 거야.','page',2);
 add(12,'책등에 남은 별',library,'hero','inspect','spine',3,'서가 세 곳에서 별자리 인장 대조하기',50,8,
 'hero>불타는 마을 그림이 여기 왜 있지?|ori>책등에 별을 찍으면 언제 담은 기억인지 알아볼 수 있어요. 여기 두 개가 겹쳤네요.');
 add(12,'두 번 지나간 밤',town,'ina','talk','ina',1,'이나에게 겹친 별자리 인장 맡기기',45,10,
 'ina>하나는 햇살잎 마을이 불타던 밤. 나머지 하나는 그 전날 새벽이에요.|hero>두 장면을 누가 붙인 거죠?|ina>유리 온실로 가요. 윤이 만든 렌즈라면 나눠 볼 수 있어요.','star_seal');
 add(13,'유리에 숨을 불면',lens,'yun','inspect','pane',1,'윤의 유리판에 숨 불어넣기',40,8,
 'yun>김이 서린 틈으로 선이 보이지? 저 선을 따라 빛을 쪼개 봐.|hero>이렇게 얇은 틈에 밤 하나가 통째로 들어가 있어요.');
 add(13,'색을 훔치는 날개',lens,'yun','kill','prism',15,'유리날개 처치',75,14,
 'yun>세 가지 색이 돌아왔네. 이 조각은 챙겨 가.|hero>이제 그림자까지 두 개로 갈라져 보여요.','lens');
 add(13,'아침빛을 만드는 법',lens,'hero','inspect','filter',3,'별, 초승달, 해 모양 필터 순으로 맞추기',65,10,
 'hero>불꽃이 사라졌어. 검은 망토는 아직 저기 서 있는데.|hero>엘리나 아주머니가… 저 사람한테 문을 열어 주고 있어.','',0,['filter_3','filter_1','filter_2']);
 add(13,'문턱의 한마디',lens,'hero','inspect','echo',1,'문턱에 맺힌 목소리 듣기',50,9,
 '엘리나의 기억>늦었네요. 아이가 깨기 전에 두고 가요.|hero>아주머니가 아는 사람이었어? 아니, 목소리만으로는 누구한테 하신 말인지 몰라.');
 add(13,'호수에 뜬 지붕',lake,'mae','kill','ripple',20,'물결망령을 걷어 내고 수면 살펴보기',80,15,
 'mae>물 위에 집이 떠도 놀라지 마. 돌아가고 싶은 곳일수록 또렷하니까.|hero>저 창가에… 수프 그릇이 두 개 놓여 있어.');
 add(13,'식지 않는 수프',lake,'hero','inspect','bowl',1,'식탁에 놓인 두 그릇 살펴보기',40,8,
 '엘리나의 기억>식기 전에 먹으렴.|hero>…네. 오늘은 조금만 더 같이 있을게요.|ori>저도 거기 앉아도 돼요?','',2);
 add(14,'다음 말이 없는 집',lake,'ori','talk','ori',1,'오리와 기억의 반복 확인하기',50,10,
 'ori>엄마 편지도 여기서 끊겼어요. 그다음은 제가 바라는 대로 읽어 주더라고요.|hero>그래서 내가 아무 말도 안 했는데 대답이 들렸구나.');
 add(14,'돌아갈 길에 불을 켜고',lake,'hero','inspect','beacon',3,'세 등대의 실제 심지에 불 밝히기',65,10,
 'hero>불빛만 보지 말고, 연기가 나는 쪽을 봐. 저게 우리가 돌아갈 길이야.|ori>이번엔 제가 앞장설게요!');
 add(14,'지워지는 발자국',lake,'hero','kill','ripple',30,'오리가 길을 찾는 동안 물결망령 처치',95,16,
 'ori>바닥에 글씨가 있어요. 수반 관리인 네레.|hero>이 목소리들을 엮고 있는 게 저 안에 있구나.','',3);
 add(14,'마지막 장을 펴다',vault,'hero','inspect','rim',1,'수반 테두리의 원문 읽기',60,12,
 '네레>기억의 빈칸은 가장 간절한 소원으로 채운다.|hero>그럼 내게 불타는 마을과 검은 망토를 함께 보여 준 건… 범인을 찾고 싶어서였어?');
 add(14,'기억을 엮는 네레',vault,'hero','kill','nere',1,'네레의 거울 매듭 풀기',120,25,
 '네레>다시 차려 드릴까요? 그날의 아침을.|hero>그날 아주머니가 해 주신 말은 남겨 줘. 그 뒤에 내가 지어낸 대답만 돌려줄게.|네레>…기록을 두 장으로 분리합니다.','night_glass');
 add(14,'남겨 둔 빈칸',town,'ina','talk','ina',1,'이나에게 원본 두 장을 따로 보관시키기',60,12,
 'ina>사건 기록에 망토를 입은 사람의 이름은 어떻게 적을까요?|hero>비워 두세요. 그 사람이 불을 질렀다는 증거는 없어요.|ori>제 편지도 뒷장은 비워 뒀어요. 이제 제가 답장을 쓸 거예요.');
 add(15,'아직 모르는 것',room,'sera','talk','sera',1,'세라에게 분리된 기억 보여 주기',0,25,
 'sera>이제 그날 무슨 일이 있었는지 알겠어요?|hero>아직 몰라요. 대신 두 장면 사이에 하루가 있었다는 건 알아요.|sera>좋아요. 이 새벽 기록의 가장자리를 볼래요? 망토를 여민 고리에 무늬가 있네요.|hero>잎맥 세 줄에, 끊어진 원 하나.|sera>레온이 제게 맡긴 인장과 같아요. 이번엔 그 사람에게 직접 물어봐요.');
 return LeafJobChapters.create({job:'mage',key:'stillwater',title:'물이 기억하는 밤',room,mentor:'sera',
  places,people,enemies,rows,consume:{'stillwater:07':['wet_letter'],'stillwater:13':['page'],'stillwater:25':['star_seal']}});
})();
