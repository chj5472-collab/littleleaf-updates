'use strict';
window.LeafPinewatch=(()=>{
 const room='mentor_archer',town='pinewatch',path='pw_fern',ford='pw_ford',bridge='pw_bridge',
  post='pw_post',ridge='pw_ridge',nest='pw_nest';
 const places={[room]:'리안의 관측대',[town]:'솔바람 초소',[path]:'솔이슬 오솔길',[ford]:'여울 징검돌',
  [bridge]:'흔들다리 숲',[post]:'버려진 봉화대',[ridge]:'바늘잎 능선',[nest]:'흰뿔의 골짜기'};
 const people={rian:'리안',hero:'모험가',birch:'초소장 자작',bomi:'수습 정찰병 보미',danbi:'약초꾼 단비',
  maro:'나루지기 마로',gil:'다리목수 길',yeon:'봉화지기 연',hae:'전령 해솔'};
 const enemies={hare:'가시귀토끼',crab:'돌집게',crow:'바늘부리까마귀',weaver:'실타래거미',
  moth:'잿빛불나방',lynx:'솔그늘삵',elun:'흰뿔지기 엘룬'};
 const rows=[];
 function add(level,title,map,who,kind,target,total,label,xp,coins,text,item='',potions=0,order){
  const id='pinewatch:'+String(rows.length+1).padStart(2,'0');
  rows.push({id,level,title,map,who,kind,target,total,label,order,reward:{xp,coins,potions,items:item?[item]:[]},
   lines:text.split('|').map(line=>{const [speaker,words]=line.split('>');return [people[speaker]||speaker,words]})});
 }
 add(10,'흙 위에 쓰인 편지',room,'rian','talk','rian',1,'리안과 세 흔적을 오래된 순서로 짚기',0,0,
 'rian>자, 여기 젖은 흙을 봐. 내가 잠깐 한눈을 판 사이에 누가 다녀갔지?|hero>장화 자국 안에 솔잎이 떨어져 있어요. 토끼 발이 그 잎을 반으로 눌렀고요.|rian>장화 속에 떨어진 솔잎을 토끼가 밟았다면, 뭐가 먼저였을까? 오래된 흔적부터 짚어 봐.|hero>장화를 신은 사람이 먼저 지나갔어요. 토끼를 뒤쫓은 게 아니었네요.|rian>맞아. 난 네 활을 보러 왔고, 토끼는 내 뒤를 졸졸 따라왔지. 주머니에 당근이 있거든.|rian>이제 고사리 사이에서 녀석이 어디로 튈지 읽어 봐. 시선이 먼저 가고, 화살은 그다음이야.');
 rows[0].trail={page:2,labels:['토끼 발','장화 자국','솔잎'],order:[1,2,0],
  hints:['솔잎이 내려앉기 전에 이미 흙이 움푹 파였어.','토끼 발밑에 깔린 걸 찾아봐.','맨 위에 남은 자국은 누구 발이지?']};
 add(11,'돌아오지 않은 전령',town,'birch','talk','birch',1,'초소장에게 전령의 행선지 묻기',35,6,
 'birch>해솔이 검은 망토를 따라 나간 뒤로 소식이 끊겼다. 마지막으로 받은 건 이 지도 한 장이야.|hero>햇살잎 마을에서 시작하는 길이네요. 끝은 왜 비어 있죠?|birch>그 애는 걸어 본 길만 그리거든.','route');
 add(11,'신발 한 짝의 비밀',town,'bomi','talk','bomi',1,'보미에게 해솔의 장화 모양 배우기',35,6,
 'bomi>언니 왼쪽 장화는 뒤축에 별이 찍혀요. 제가 별 못을 박아 줬거든요. 자국을 보면 왼쪽 끝이 살짝 깨져요.|hero>그럼 돌아오는 길도 보미가 제일 먼저 알아보겠네.');
 add(11,'덮이기 전에',path,'danbi','kill','hare',12,'가시귀토끼를 몰아 오솔길 확보하기',75,12,
 'danbi>토끼들이 죄다 여울에서 도망쳐 왔어. 흙이 파헤쳐지기 전에 저 고사리 밑을 봐.|hero>여기 별 하나가 남았어요.');
 add(11,'별이 가리킨 곳',path,'hero','inspect','heel',3,'작은 돌, 넘어진 통나무, 흰 꽃 아래 순으로 별 자국 잇기',60,10,
 'hero>발끝이 개울 쪽으로 향했어. 그런데 검은 천은 산 쪽 가지에 걸려 있네.','',0,['heel_2','heel_1','heel_3']);
 add(11,'물살 아래의 길',ford,'maro','kill','crab',13,'징검돌을 차지한 돌집게 처치',80,13,
 'maro>검은 옷이라면 상류로 갔지. 나룻배를 놓고 굳이 물을 건너더라고.|hero>그 뒤로 전령도 왔나요?|maro>그래. 근데 그 애는 신을 벗고 건넜어.');
 add(11,'신고 건넌 사람',ford,'hero','inspect','silt',2,'양쪽 물가의 젖은 밑창 자국 대조하기',65,10,
 'hero>이쪽에도 별이 있어. 맨발로 건넜다면 저 젖은 별은 누구 거지?|maro>저 별은 오른쪽 끝이 깨졌는데?','cast',2);
 add(12,'검은 깃발',bridge,'gil','kill','crow',14,'바늘부리까마귀를 쫓아 다리 밧줄 드러내기',70,13,
 'gil>저 녀석들은 반짝이는 걸 물어 가. 망토 조각에 뭔가 달려 있었나 보군.|hero>실이 뜯어진 데가 동그랗게 남았어요.');
 add(12,'손이 닿지 않는 높이',bridge,'hero','inspect','cloth',3,'높이가 다른 나뭇가지 세 곳의 천 조각 조사',60,9,
 'hero>세 조각 다 가지에 매듭으로 묶여 있어. 숲을 지나면서 우연히 걸린 게 아니야. 누가 잘 보이게 달아 놨어.','thread');
 add(12,'빈 활집',bridge,'gil','talk','gil',1,'길에게 다리 아래로 내려가는 법 묻기',45,8,
 'gil>다리 밑에서 해솔이 활집을 주웠어. 안에 이게 있더군.|hero>지도에 그린 것과 같은 표시예요. 다리 밑으로 가라는 뜻이었어요.');
 add(12,'줄 아래 줄',bridge,'hero','kill','weaver',16,'하부 통로의 실타래거미 처치',85,14,
 'hero>거미줄이 끊긴 자리마다 화살깃이 하나씩 꽂혀 있어. 끝이 전부 봉화대를 향했어.','',2);
 add(12,'방향을 바꾼 화살',bridge,'hero','inspect','fletch',3,'다리 아래 화살깃 세 개 뽑아 뒷면 읽기',50,8,
 '해솔의 쪽지>위쪽은 가짜 길. 불을 올리지 말 것.|hero>이 글씨를 초소에 가져가자. 보미라면 알아보겠지.','note');
 add(12,'거꾸로 박은 별',town,'bomi','talk','bomi',1,'보미에게 쪽지와 밑창 본 보여 주기',40,10,
 'bomi>언니 글씨예요. 그런데 이 별은 꼭 자국을 보고 그대로 베낀 것 같아요.|hero>그래서 흙에 찍으면 좌우가 바뀌었구나. 해솔을 따라다닌 사람이 한 명 더 있었어.');
 add(13,'불 없는 봉화대',post,'yeon','inspect','ash',1,'화로의 재 속에서 신호판 꺼내기',40,8,
 'yeon>어젯밤 불을 세 번 올린 건 내가 아냐. 이 화로는 며칠째 비까지 맞았어.|hero>그럼 초소에서 본 불은 어디서 온 거죠?');
 add(13,'떠다니는 불씨',post,'hero','kill','moth',15,'잿빛불나방 처치',75,14,
 'hero>나방이 사라지니까 건너편에 작은 거울이 보여요.|yeon>저 거울은 구조 신호를 보낼 때 쓰는 거야.');
 add(13,'나를 보고 있다면',post,'yeon','inspect','mirror',3,'낮은 거울, 높은 거울, 가운데 거울 순으로 신호 보내기',65,10,
 'yeon>짧게 두 번, 길게 한 번. 응답이 왔어!|hero>산등성이에 사람이 있어요. 손을 흔들고 있어요.','',0,['mirror_1','mirror_3','mirror_2']);
 add(13,'깊어진 발자국',ridge,'hero','inspect','stride',2,'바위 전후에 남은 망토 주인의 보폭 비교하기',50,9,
 'hero>바위 뒤부터 보폭이 짧아지고 발이 깊이 박혔어. 옆에 있던 작은 발자국은 여기서 끝났고.|hero>누군가를 업었나?');
 add(13,'풀숲에 낮게 엎드려',ridge,'hero','kill','lynx',20,'솔그늘삵을 물리치고 바위 뒤편 확보하기',80,15,
 '해솔의 목소리>쏘지 마세요! 여기 사람이 있어요!|hero>가만히 계세요. 활은 내렸어요.');
 add(13,'전령의 증언',ridge,'hae','talk','hae',1,'해솔에게 검은 망토의 행방 묻기',40,8,
 'hae>검은 망토가 절 여기까지 업고 왔어요. 다리에서 떨어졌거든요.|hero>그 사람이 햇살잎 마을에 왜 갔는지 들었어요?|hae>아뇨. 절 내려놓고 저쪽을 보더니 딱 한마디 했어요. 아직도 따라오는군.','',2);
 add(14,'세 번째 사람',ridge,'hae','inspect','snare',2,'능선 길목의 위장 덫 두 개 해제하기',50,10,
 'hae>저 매듭, 망토 조각을 매단 것과 같아요.|hero>해솔 씨를 흉내 낸 사람이 이 길에 덫까지 놓은 거군요.');
 add(14,'바람이 끊기는 곳',ridge,'hero','inspect','tuft',3,'세 바위에서 흰 털의 이동 방향 확인하기',65,10,
 'hero>흰 털 끝에 검은 가루가 묻어 있어. 덫에 걸렸다가 빠져나간 모양이야.|hae>이 골짜기를 지키는 흰사슴이에요. 뿔에 뭔가 감겨 있었어요.');
 add(14,'퇴로 먼저',ridge,'hae','kill','lynx',30,'해솔의 하산로에서 솔그늘삵 처치',95,16,
 'hae>저는 걸을 수 있어요. 계속 쫓아가세요!|hero>이번엔 길을 끝까지 그려 줘요. 아래에서 보미가 기다리고 있어요.','',3);
 add(14,'활시위를 놓기 전에',nest,'hero','inspect','wire',1,'엘룬의 뿔에 걸린 검은 줄의 고정점 찾기',60,12,
 'hero>왼쪽 뿔이 움직일 때마다 저 나무가 휘어. 나무 뒤에 감긴 줄을 끊으면 돼.|리안의 기억>시선이 먼저 가고, 화살은 그다음이야.');
 add(14,'흰뿔지기 엘룬',nest,'hero','kill','elun',1,'돌진을 피하며 엘룬을 묶은 검은 줄 끊기',120,25,
 'hero>됐다… 이제 가도 돼.|hero>잠깐, 이걸 왜 내 발치에 떨어뜨려? …검은 깃에 잎맥 세 줄, 끊어진 원 하나.','black_fletching');
 add(14,'마지막 한 줄',town,'bomi','talk','bomi',1,'보미와 해솔이 완성한 귀환 지도 확인하기',60,12,
 'bomi>제가 먼저 알아봤어요! 언니 왼발이 찍은 별이에요.|hae>지도 끝에 한 줄 더 그었어요. 여기부터 여기까지가 집에 오는 길이에요.','home_map');
 add(15,'누구를 쫓고 있었나',room,'rian','talk','rian',1,'리안에게 엘룬이 남긴 화살깃 보여 주기',0,25,
 'rian>그래서 몇 사람의 길을 읽었지?|hero>해솔, 검은 망토, 그리고 둘을 뒤쫓던 사람. 저는 줄곧 맨 앞사람만 보고 있었어요.|rian>이 깃을 묶은 매듭은 왼손잡이 방식이군. 문양은 레온이 쓰던 표식이고.|hero>레온이 쏜 화살일까요?|rian>그 별 못을 떠올려 봐. 표식은 누구든 베낄 수 있어. 레온에게 직접 물어보자.');
 return LeafJobChapters.create({job:'archer',key:'pinewatch',title:'세 번째 발자국',room,mentor:'rian',
  places,people,enemies,rows,consume:{'pinewatch:13':['cast','note'],'pinewatch:25':['route']}});
})();
