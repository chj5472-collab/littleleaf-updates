'use strict';
// An independent journal for the new warrior route. Never reuse retired expedition saves.
window.LeafHarvest=(()=>{
 const town='boriyeoul',gate='ashgate',home='caldeonAcademy';
 const names={player:'모험가',kyle:'카일',barley_howard:'촌장 하워드',barley_bruno:'농장주 브루노',barley_emil:'풍차지기 에밀',
  barley_betty:'목동 베티',barley_lucy:'루시',barley_theo:'테오',barley_marta:'요리사 마르타',edda:'성문대장 에다',
  pio:'종이장이 피오',ren:'마부 렌',otto:'기관사 오토',lin:'신호수 린',black_cloak:'검은 망토의 남자',knightCommander:'기사단장',unknown:'???'};
 const line=(npcId,line,expression='neutral')=>({npcId,speaker:names[npcId],line,expression});
 const me=(s,e)=>line('player',s,e),k=(s,e)=>line('kyle',s,e),elder=s=>line('barley_howard',s),captain=s=>line('edda',s,'serious');
 const villager=id=>(s,e)=>line('barley_'+id,s,e);
 const emil=villager('emil'),betty=villager('betty'),lucy=villager('lucy'),theo=villager('theo'),marta=villager('marta');
 const row=(level,title,npc,x,lines,spec={})=>({level,title,npc,x,lines,base:town,...spec});
 const hunt=(field,target,total,order,extra={})=>({field,target,total,order,...extra});
 const rows=[
  row(15,'보리여울에 오신 것을 환영합니다','kyle',1590,[
   me('여기가 보리여울 마을인가……. 생각했던 것보다 훨씬 큰 마을이네.'),
   me('그런데 이렇게 평화로운 마을에 기사단까지 부를 일이 있나?'),
   line('unknown','아니, 거기 말고! 저쪽 창고에다 가져다 놓으라니까!'),line('unknown','아, 예! 알겠습니다!'),
   me('……응? 어디서 많이 들어 본 목소린데?'),me('……푸흡.','happy'),k('…….'),k('야. 웃었냐?','angry'),
   me('아니? 기사가 된다는 게 이런 거구나 싶어서.'),k('그래? 잘됐네.'),k('너도 이제 기사잖아.','happy'),
   me('……어?'),k('저기 스무 포대 남았다. 반씩 하자.'),me('………….')],{auto:true}),
  row(15,'뜻밖의 재회','kyle',1590,[
   k('열 포대씩이라며. 왜 내가 열한 개냐?'),me('마지막 하나는 네가 먼저 들었잖아.'),
   k('네가 허리 붙들고 한참을 안 일어나니까 그랬지.','awkward'),
   me('그런데 넌 언제 온 거야? 출발할 때도 안 보이더니.'),
   k('새벽에. 수확제 준비에 일손이 모자란다고 해서 먼저 왔어.'),
   me('그럼 새벽부터 줄곧 이걸 나른 거야?'),
   k('……그래. 아까 네가 웃을 때 얼마나 반가웠는지 아냐?'),
   me('미안하다. 다음엔 내가 열한 개 들게.','awkward'),
   k('기억해 둔다. 자, 촌장님 뵈러 가자. 저기 큰 나무 오른쪽에 계셔.')]),
  row(15,'기사의 첫 번째 임무','barley_howard',810,[
   elder('자네들이 칼데온에서 온 기사들이군. 포대 나르는 솜씨가 제법이던데!'),
   me('혹시 내일도 포대를 나릅니까?'),elder('하하, 내일 나를 보리가 남아 있어야 말이지.'),
   me('아직 밭에 보리가 저렇게 많은데요?'),
   elder('밭에서 거두는 족족 포대에 담아 두는데, 아침에 들어 보면 무게가 영 딴판이야.'),
   elder('오늘은 브루노가 밤새 밭을 지키고 왔어. 아침밥도 마다하고 바늘이랑 실부터 찾더군.'),
   me('포대가 터졌나 보네요. 제가 가서 살펴보겠습니다.'),
   elder('그래 주게. 혼자서도 된다며 사람들을 다 돌려보냈다는데, 여간 마음에 걸리는 게 아니라네.')]),
  row(15,'황금빛 들판의 불청객','barley_bruno',455,[
   me('브루노 씨, 보리쥐 60마리를 잡고 돌아왔습니다. 포대는 좀 어떻습니까?'),
   line('barley_bruno','이것 좀 봐. 아까 자네랑 얘기하면서 꿰맨 포대야. 실밥 하나 안 뜯겼어!','happy'),
   line('barley_bruno','이제야 한시름 놓이는군. 고맙네, 기사님. 오늘 밤은 나도 두 발 뻗고 자겠어.','relieved'),
   line('barley_bruno','……잠깐. 저기 허수아비 모자 위에 앉은 게 뭐지?','worried')],
   hunt('barleyWaves','보리쥐',60,'황금물결 보리밭에서 보리쥐 60마리를 잡고 브루노에게 돌아가기',{
    offer:()=>[
     line('barley_bruno','아이고, 또 구멍이 났네…… 이쪽을 다 꿰매고 나면 저쪽이 터지니, 이걸 어쩐다……','worried'),
     me('저기요, 포대 밑으로 보리가 새는데요! 제가 이쪽을 잡고 있을게요.'),
     line('barley_bruno','어이쿠, 고맙네! 거기 좀 꼭 쥐고 있어 보게. 바늘이 어디 갔더라……'),
     line('barley_bruno','저기 밭으로 쏙 들어가는 놈들 보이나? 저 보리쥐들이 기껏 수확해 놓은 보리를 다 먹어 치운다네.','worried'),
     line('barley_bruno','밤새 한숨도 안 자고 지켰는데도 이 모양이야. 이러다간 겨우내 마을 사람들이 뭘 먹고 사나……','sad'),
     me('아, 인사가 늦었습니다. 칼데온 기사단에서 온 '+(typeof custom!=='undefined'&&custom?.name||'기사')+'입니다.'),
     me('촌장님께서 브루노 씨가 밤을 새우셨다고 하셔서 도우러 왔습니다.'),
     line('barley_bruno','자네가 촌장님이 말씀하신 기사님이었구먼! 그럼 내 부탁 하나만 들어주겠나?','relieved'),
     line('barley_bruno','내가 남은 포대를 창고로 옮기는 동안 황금물결 보리밭에서 보리쥐 60마리만 잡아 주게.'),
     me('네, 맡겨 주세요. ……그런데 이쪽은 이제 놔도 될까요?'),
     line('barley_bruno','아차, 자네가 아직 잡고 있었지! 자, 마지막 한 땀…… 됐다. 이제 놔도 돼!','happy')
    ]})),
  row(16,'참새와의 전쟁','barley_bruno',455,[
   me('브루노 씨, 통통참새 60마리를 잡고 왔습니다. 남은 보리는 다 거두셨어요?'),
   line('barley_bruno','그럼! 자네 덕에 마지막 한 단까지 무사히 거뒀네.','happy'),
   me('다행이네요. 그런데…… 허수아비가 왜 맨머리죠?'),
   line('barley_bruno','모자를 벗겨 보니 안에 둥지까지 틀어 놨더라고. 허참, 집까지 한 채 지어 준 셈이지.','awkward'),
   line('barley_bruno','참, 아까 풍차지기 에밀이 자넬 찾더군. 꽤 다급해 보이던데, 풍차 쪽에 한번 가 보겠나?')],
   hunt('sparrowField','통통참새',60,'참새 둥지 들판에서 통통참새 60마리를 잡고 브루노에게 돌아가기',{
    offer:()=>[
     me('참새 한 마리인데요. ……어? 방금 모자 뒤에서 두 마리가 더 나왔어요.','startled'),
     line('barley_bruno','저런, 훠이! 훠이! 썩 물러가라!','angry'),
     me('……브루노 씨, 저기 보세요. 밭에서 참새가 떼로 날아올라요!','startled'),
     line('barley_bruno','아이고, 보리쥐를 겨우 잡아 놨더니 이번엔 저놈들이 남은 보리를 다 쪼아 먹고 있잖아!','worried'),
     line('barley_bruno','저 밭은 내일 아침에 베려고 남겨 뒀는데…… 이러다간 짚만 한 아름 베게 생겼네.','sad'),
     me('벌써 다시 내려앉네요. 허수아비는 무섭지도 않은가 봐요.'),
     line('barley_bruno','내가 입던 옷에 아끼던 밀짚모자까지 씌워 놨는데, 저놈들한텐 영락없이 나무 한 그루인가 봐.','awkward'),
     line('barley_bruno','기사님, 막 돌아온 사람한테 또 부탁하려니 영 면목이 없네만……','worried'),
     me('지금 바로 보리를 베실 수 있겠어요? 그동안 제가 참새들을 맡을게요.','determined'),
     line('barley_bruno','그래 주겠나? 그럼 보리밭 너머 참새 둥지 들판에서 통통참새 60마리만 잡아 주게.'),
     line('barley_bruno','나도 얼른 사람들을 불러오겠네. 해 지기 전에 다 거두려면 서둘러야지!','determined')
    ]})),
  row(17,'사라진 밀가루','barley_emil',1260,[
   me('에밀 씨, 밀짚너구리 40마리를 몰아내고 밀가루도 다섯 자루 찾아왔어요.'),
   emil('하나, 둘…… 다섯! 여기 파란 실로 묶인 것까지, 전부 제가 빻은 게 맞아요!','relieved'),
   me('굴 입구에 자루를 차곡차곡 쌓아 놨더라고요. 맨 위에는 솔방울도 하나 올려놓고요.'),
   emil('세상에, 그 녀석들 나름대로 수확제 준비를 하고 있었나 봐요.','happy'),
   emil('이제 마르타 씨한테 밀가루를 보내야겠어요. 아, 기사님은 혹시 베티를 만나 보셨어요?'),
   me('아뇨. 베티 씨한테도 무슨 일이 있나요?'),
   emil('아까 망치를 빌려 갔는데, 돌아서자마자 또 쾅 소리가 났어요. 목장 쪽을 좀 봐 주실래요?','worried')],
   hunt('windmillHill','밀짚너구리',40,'풍차 언덕에서 밀짚너구리 40마리를 몰아내고 밀가루 5자루를 찾아 에밀에게 돌아가기',{item:'barley_flour',itemName:'밀가루 자루',
    offer:()=>[
     me('에밀 씨 맞으시죠? 브루노 씨가 보내서 왔습니다. 저를 찾으셨다고요?'),
     emil('아, 기사님! 잠시만요. 열셋, 열넷, 열다섯…… 아휴, 아무리 세어 봐도 똑같네.','worried'),
     me('몇 자루가 있어야 하는데요?'),
     emil('스무 자루요. 요 며칠 밀가루가 자꾸 사라져서 오늘은 한 자루 빻을 때마다 장부에 줄까지 그어 뒀어요.'),
     emil('보세요. 다섯 줄씩 네 묶음. 그런데 남은 건 열다섯 자루뿐이에요.','sad'),
     me('혹시 누가 먼저 가져간 건 아닐까요? 수확제 준비로 다들 바쁘시던데요.'),
     emil('저도 그랬으면 좋겠어요. 방금 마르타 씨가 빵 반죽은 언제 시작하냐고 세 번째로 묻고 가셨거든요.','awkward'),
     me('잠깐만요. 문턱에 밀가루가 묻어 있네요. 여기 조그만 발자국도 있고요.'),
     emil('이 발자국…… 밀짚너구리예요! 어쩐지 풍차 언덕으로 올라가는 놈들 꼬리가 온통 하얗더라니!','startled'),
     emil('기사님, 풍차 언덕에서 밀짚너구리 40마리를 몰아내고 사라진 밀가루 다섯 자루를 찾아 주실래요?'),
     me('제가 발자국을 따라가 볼게요. 남은 열다섯 자루는 먼저 마르타 씨한테 보내 주세요.')
    ]})),
  row(18,'말썽꾸러기','barley_betty',310,[
   me('베티 씨, 돌뿔염소 70마리를 막고 왔어요. 울타리는 좀 어때요?'),
   betty('마지막 못까지 다 박았어요. 보세요, 제가 이렇게 매달려도 끄떡없죠?','happy'),
   me('이제 내려오셔도 될 것 같은데요. 뒤에서 양들이 따라 하고 있어요.'),
   betty('얘들아, 너희까지 그러면 어떡해!','startled'),
   betty('아, 맞다. 카일 씨가 기사님을 찾던데요. 목검 두 자루를 들고 대련할 자리가 어디냐고 묻더라고요.'),
   me('설마 아직도 포대 하나 때문에……?','awkward')],
   hunt('goatRidge','돌뿔염소',70,'돌뿔 능선에서 돌뿔염소 70마리를 막고 베티에게 돌아가기',{
    offer:()=>[
     me('베티 씨! 에밀 씨가 목장에서 큰 소리가 났다고 해서 왔어요. 다치신 데는 없어요?'),
     betty('전 괜찮아요. 저기 저 널빤지 좀 세워 주실래요? 손이 하나만 더 있으면 되는데……'),
     me('이렇게요? 어라, 여기 뿔 모양으로 구멍이 두 개나 났네요.'),
     betty('돌뿔 능선에서 내려온 염소들이 그래요. 제가 망치로 땅땅 두드리면 저쪽에서 쿵 하고 받아요.','worried'),
     betty('처음엔 우연인 줄 알았는데, 제가 쉬면 걔들도 쉬어요.'),
     me('설마…… 같이 놀아 주는 줄 아는 건가요?','awkward'),
     betty('덕분에 아침부터 울타리 한 칸을 네 번이나 고쳤어요. 해 지기 전엔 양들을 들여보내야 하는데……','sad'),
     me('제가 능선으로 가 볼게요. 그동안 울타리를 마저 고치세요.'),
     betty('정말요? 그럼 풍차 언덕 너머 돌뿔 능선에서 돌뿔염소 70마리만 막아 주세요!')
    ]})),
  row(18,'누가 더 강할까?','kyle',1590,[
   k('드디어 왔네. 자, 목검 받아. 아까부터 꼬맹이들이 우리 둘 중 누가 더 세냐고 묻잖아.'),
   me('열한 포대나 나른 네가 더 세다고 해 주지 그랬어.','happy'),
   k('그랬더니 나보고 짐 나르기 말고 검으로도 이길 수 있냐더라. 먼저 어깨에 닿으면 이기는 거다.'),
   me('좋아. 이번엔 제대로 봐 줘, 루시야!'),k('준비…… 시작!','serious'),
   me('……동시에 닿았는데?'),k('잠깐, 내 쪽이 조금 더 빨랐어. 루시야, 너 봤지?'),
   lucy('못 봤어요. 테오가 제 눈을 가렸어요!'),
   theo('누나가 무섭다고 했잖아!'),
   k('……비긴 걸로 하자.'),me('그래. 다음에도 포대는 반씩 나르는 거다.'),
   lucy('저기, 기사님! 이번엔 저희랑도 놀아 주시면 안 돼요?'),
   k('너부터 가 봐. 난 이거 돌려주고 올게.')]),
  row(18,'아이들의 비밀','barley_lucy',620,[
   theo('다 찾았다! 이건 누나 거, 이건 내 거…… 이건 기사님 거!'),
   me('보리 이삭으로 만든 검이네? 이 손잡이도 너희가 직접 엮은 거야?'),
   lucy('네! 기사님 건 손이 크니까 두 번 감았어요. 축제에선 진짜 칼 들면 안 돼요. 이걸 차고 와요!','happy'),
   me('그럼 오늘은 나도 너희랑 같은 기사네. 첫 임무는 뭡니까, 대장님?'),
   theo('마르타 아줌마한테 가서 사과빵이 언제 나오는지 알아 오세요!'),
   lucy('테오야, 아까부터 수레가 안 온다고 걱정하고 계셨잖아.'),
   me('그럼 수레부터 알아볼게. 검은 잘 간직하겠습니다, 대장님.','happy')],
   {order:'마을 왼쪽 끝과 테오 옆, 촌장님 뒤에서 보물 세 개를 찾아 루시에게 돌아가기',sites:[225,1180,1870],label:'숨겨 둔 보물',
    offer:()=>[
     me('둘이서 무슨 얘기를 그렇게 소곤소곤해?'),
     lucy('기사님, 비밀 지켜 주실 수 있어요? 저희가 수확제에 쓸 보물을 만들었거든요.'),
     theo('제가 아무도 못 찾는 데다 숨겼어요!','happy'),
     lucy('그래서 자기도 못 찾아요.','serious'),
     theo('어디 있는지는 알아! 근데 누나가 눈 감고 백까지 세는 동안 숨기느라……'),
     me('하나씩 떠올려 보자. 제일 먼저 어디로 뛰어갔어?'),
     theo('마을 맨 왼쪽 끝이요! 그다음엔 여기 제 옆이랑…… 촌장님 뒤쪽이요.'),
     lucy('사람들이 오가다 밟으면 다 부서질 텐데…… 기사님, 보물 세 개를 같이 찾아 주실래요?','worried'),
     me('물론이지. 발밑을 잘 보고 다녀야겠네.')
    ]}),
  row(19,'마지막 수확제 준비','barley_marta',1400,[
   me('밤송이고슴도치 60마리를 몰아냈어요. 사과 수레는 무사히 도착했나요?'),
   marta('저기 빈 바구니들 보이지? 사과는 벌써 다 썰어서 빵 속에 넣었단다. 자, 하나 먹어 봐. 뜨거우니까 살살 불어서.'),
   me('앗, 뜨거……! 그런데 이 맛, 어릴 때 먹던 빵이랑 똑같아요.','startled'),
   marta('그럼 하나 더 싸 줄게. 이건 자네 몫이야.'),
   me('두 개만 더 부탁드려도 될까요? 제가 작은 대장님한테 받은 임무가 있어서요.'),
   marta('루시랑 테오 말이지? 벌써 챙겨 놨단다. 그런데 촌장님이 골짜기 쪽을 몇 번이나 살피시더라. 무슨 일인지 한번 여쭤봐 줄래?','happy')],
   hunt('brookwoodTrail','밤송이고슴도치',60,'여울목 숲길에서 밤송이고슴도치 60마리를 몰아내고 마르타에게 돌아가기',{
    offer:()=>[
     me('마르타 씨, 루시한테 들었어요. 아직도 사과 수레가 안 왔나요?'),
     marta('기사님, 마침 잘 왔어. 이 반죽 좀 봐. 에밀이 보내 준 밀가루로 반죽해 뒀는데, 벌써 그릇 밖으로 넘치려고 해.','worried'),
     me('사과가 올 때까지 기다리긴 어렵겠네요. 수레가 어디쯤 있는지는 아세요?'),
     marta('여울목 숲길에 멈춰 있대. 수레에서 사과 하나가 굴러떨어졌는데, 그게 글쎄……'),
     marta('가시가 잔뜩 돋아서 제 발로 숲으로 들어가더라지 뭐야.'),
     me('……사과에 발이 달렸다고요?','startled'),
     marta('밤송이고슴도치 등에 꽂힌 거야! 냄새를 맡고 몰려든 녀석들 때문에 말이 한 발짝도 못 움직인대.'),
     marta('아이들이 일 년 내내 기다린 사과빵인데…… 수레가 지나가게 여울목 숲길에서 밤송이고슴도치 60마리만 몰아내 주겠어?'),
     me('바로 다녀올게요. 저도 그 사과빵 맛이 궁금해졌거든요.','happy')
    ]})),
  row(19,'오랜만의 평화','barley_howard',810,[
   elder('자네 덕분에 올해도 다 함께 수확제를 열 수 있게 되었군. 큰 나무 아래로 오게나.')]),
  row(20,'돌아오지 않는 마차','barley_howard',810,[
   me('촌장님, 아침부터 길 쪽에 나와 계시네요. 누구 기다리세요?'),
   elder('어젯밤 수확제에 맞춰 오기로 한 마차가 아직도 안 왔네. 마부 렌이 손님들을 태우고 오기로 했거든.'),
   me('밤이 깊어져서 길에서 하루 묵은 건 아닐까요?'),
   elder('나도 어젯밤엔 그렇게 생각했지. 그런데 아까 테오가 빵을 두 손에 하나씩 들고 와서는 렌 아저씨가 어디 있냐더군.'),
   elder('렌은 아무리 늦어도 아이들 아침 빵 시간은 꼭 지키는 사람이야. 저 애가 저기서 얼마나 기다렸는지……'),
   me('마차가 평소에 다니는 길을 알려 주세요. 제가 마중 나가 보겠습니다.','serious'),
   elder('늙은 참나무 골짜기를 지나면 잿빛 관문이 나와. 거기서 왼쪽 포탈을 타면 수레바퀴 고개라네.'),
   me('그럼 수레바퀴 고개부터 살펴볼게요. 테오한테는 빵이 식지 않게 잘 싸 두라고 전해 주세요.')],{minimum:20}),
  row(20,'부서진 마차','ren',1240,[line('ren','말이 갑자기 앞발을 들더니 바퀴가 빠졌어요. 승객들은 성벽 쪽으로 뛰었고요.'),
   me('바퀴살이 안쪽에서부터 부서졌어. 저 틈에 낀 건……?','serious')],{base:'ag_road',sites:[600,910,1190],label:'마차의 흔적',start:true}),
  row(20,'잊을 수 없는 흔적','ren',1240,[line('ren','손 조심해요! 그 잎이 닿은 자리마다 나무가 시커멓게 변했어요.'),me('이 검은 잎…….' ,'serious'),
   me('우리 마을이 습격당했을 때도 있었어.','serious'),me('렌 씨, 관문으로 가세요. 에다 대장님께 제가 직접 말씀드릴게요.')],{base:'ag_road'}),
  row(20,'잿빛 관문','edda',1350,[captain('승객 셋이 아직 안 왔다. 성벽 아래에서 구조 신호가 보였는데 권양기가 멎었어.'),
   me('검은 잎을 가지고 있던 사람은 못 보셨습니까?'),captain('지금은 사람부터 꺼내야 한다. 피오가 밧줄을 실어 오다 고개에서 발이 묶였어. 피오부터 만나 봐라.'),
   line('lin','기사님, 길에서 금빛 표식이 달린 밧줄을 보시면 위를 좀 봐 주실래요? 구조대가 돌아올 길을 밝히는 등불이 여섯 군데나 꺼졌어요.'),
   me('일단 길부터 열고, 손이 닿는 곳은 제가 다시 켜 놓을게요.')],{base:gate}),
  row(22,'멈춰 버린 권양기','otto',990,[line('otto','마지막 톱니까지 맞았어. 손 떼고, 밧줄 꽉 잡아! 성벽 아래로 내려갈 수 있을 거야.')],
   {...hunt('ag_lock','톱니지네',0,'옛 권양소에서 톱니지네를 잡고, 녀석들이 떨어뜨린 맞물림 톱니 5개를 주워 와 줘. 그거면 권양기를 고칠 수 있어.',{item:'hoist_cog',itemName:'맞물림 톱니',collectLabel:'톱니지네를 잡고 맞물림 톱니 줍기'}),base:gate}),
  row(23,'살아남은 사람들','edda',1350,[captain('세 사람 모두 올라왔다. 그런데 누가 밧줄을 베려 했다는군. 오토가 끊어진 밧줄을 가져갔으니 살펴보고 와라.')],
   {base:gate,order:'성벽 아래 마을에 고립된 세 명에게 구조 밧줄을 걸어 줘. 전원이 무사한지 내게 보고하고.',field:'ag_under',sites:[410,905,1450],label:'고립된 주민'}),
  row(24,'그날의 그림자','lin',1660,[line('lin','망토를 두른 사람이 다리로 갔어요. 잠깐, 거기 서요!'),me('그 잎…… 어디서 났어!','angry'),
   line('black_cloak','……살아 있었나?','serious'),me('멈춰!','angry'),line('lin','칼이 허공을 갈랐어요. 벌써 다리 반대편이에요!')],{base:gate}),
  row(24,'추격','lin',1660,[line('lin','다리 끝에서 그자가 검은 잎을 떨어뜨렸어요. 아르덴 경의 갑옷 틈으로…….'),me('관문을 지키던 사람이 왜 우리 쪽으로 검을……!','serious')],
   {...hunt('ag_span','사슬기병',50,'마지막 구름다리의 사슬기병 50마리를 돌파해 주세요. 돌아오시면 제가 본 걸 전부 알려 드릴게요.'),base:gate}),
  row(25,'타락한 수호자 아르덴','edda',1350,[captain('검을 놓으셨군…… 아직 숨이 붙어 있다! 그런데 아래쪽 받침대가 무너진다!')],
   {...hunt('ag_keep','아르덴',1,'문지기의 심장으로 가라. 아르덴 경을 쓰러뜨리고 내게 돌아와라. 검은 잎은 맨손으로 만지지 마.',{minimum:25,offer:ardenOrder}),base:gate}),
  row(25,'검을 드는 이유','edda',1350,[me('저기 있다. 지금 놓치면…….' ,'serious'),k('야!!!','angry'),k('여기 사람이 깔렸어! 이쪽 좀 들어 줘!','serious'),
   me('……하나, 둘, 셋!'),k('됐어. 다리 빼세요. 천천히.'),me('……사라졌네.'),k('미안하다. 나 혼자서는 안 들려서.'),
   me('아냐. 네가 안 불렀으면…… 저 사람 못 봤을 거야.'),captain('이 잎을 싸 두었다. 칼데온 기사단장께 직접 전해라.')],{base:gate}),
  row(25,'기사단장의 침묵','knightCommander',788,[line('knightCommander','……그걸 어디서 구했지?','serious'),me('잿빛 관문입니다. 저희 마을에 떨어졌던 것과 같습니다.'),
   me('단장님도 이 잎을 알고 계십니까?'),line('knightCommander','…….' ,'serious'),line('knightCommander','문을 닫아라. 그리고…… 네가 본 걸 처음부터 말해 다오.','serious')],{base:home})
 ];
 // Original save indices 0..21 and the completed sentinel 22 are permanent.
 // Insert new quests in the itinerary without renumbering receipts or cutscenes.
 const order=[0,1,2,3,4,5,6,7,8,9,23,10,11,12,13,14,24,25,26,15,16,27,17,18,19,20,21];
 const nextIndex=i=>order[order.indexOf(i)+1]??22;
 const patrol=(id,level,title,npc,x,field,target,offer,report)=>{
  const say=text=>line(npc,text);
  rows[id]=row(level,title,npc,x,[me(target+(id===26?' 50명을 저지했습니다.':' 50마리를 몰아냈습니다.')),say(report)],
   hunt(field,target,50,{boarGlen:'늙은 참나무 골짜기',ag_road:'수레바퀴 고개',ag_roost:'까마귀 망루',ag_wall:'비탈 성벽',ag_kennel:'잿불 마구간'}[field]+'에서 '+target+(id===26?' 50명을 저지하고 ':' 50마리를 잡고 ')+names[npc]+'에게 보고하기',
    {base:id===23?town:gate,offer:()=>[say(offer[0]),me(offer[1]),say(offer[2]),me(offer[3],'serious')]}));
 };
 patrol(23,19,'수확제의 마지막 손님','barley_howard',1840,'boarGlen','숲갈기멧돼지',[
  '빵은 다 구워졌는데 골짜기 너머에 사는 가족들이 아직 못 왔네. 멧돼지 떼가 길 한복판에 자리를 잡았다지 뭔가.',
  '아이들이 빈자리마다 접시를 놓고 있던데, 그분들 자리였군요.',
  '그래. 늙은 참나무 골짜기에서 숲갈기멧돼지 50마리를 몰아내 주겠나? 그동안 마중 나갈 사람을 모아 두겠네.',
  '제가 먼저 길을 열겠습니다. 첫 빵은 다 같이 나눠야죠.'],
  '저기 보게. 아이들이 할머니 손을 잡고 오고 있잖나! 자, 큰 나무 아래로 오게. 이제 첫 빵을 자르세.');
 patrol(24,20,'끊어진 보급로','pio',2360,'ag_road','쇠머리산양',[
  '저 종이 뭉치 좀 보세요. 수레 옆판을 뿔로 뚫어 버렸다니까요. 밧줄까지 찢어질까 봐 수레를 두고 왔어요.',
  '혹시 그 수레에 구조대가 쓸 밧줄이 실려 있나요?',
  '맞아요. 수레바퀴 고개에서 쇠머리산양 50마리만 몰아내 주세요. 제가 바로 수레를 끌고 올게요.',
  '밧줄이 늦으면 아래에 있는 사람들이 위험합니다. 서두르죠.'],
  '덕분에 밧줄은 무사히 도착했어요. 그런데 린이 어디로 내려보내야 할지 모르겠다네요. 신호가 끊겼대요.');
 patrol(25,21,'꺼져 버린 구조 신호','lin',1660,'ag_roost','투구까마귀',[
  '아래에서 불빛이 세 번 깜빡였어요. 우리가 깃발로 답해야 하는데…… 벌써 세 번째예요.',
  '그 깃대 끝에 남은 천 조각이 신호기예요?',
  '네. 까마귀 망루에 몰려든 투구까마귀 50마리를 쫓아 주시면 새 깃발을 걸 수 있어요.',
  '아래에서 우릴 기다리고 있을 겁니다. 바로 다녀오죠.'],
  '저기 답신이 왔어요! 셋 다 옛 권양소 바로 아래에 있대요. 에다 대장님께 성벽 길을 열어 달라고 전해 주세요.');
 patrol(26,22,'주인 잃은 창','edda',1350,'ag_wall','녹슨 창병',[
  '권양소로 보낸 순찰대가 되돌아왔어. 길을 막은 창병들 방패에 우리 문장이 새겨져 있다더군.',
  '아군이라면 왜 길을 막는 거죠?',
  '그 문장은 십 년 전에 묻어 준 전우들의 것이다. 비탈 성벽의 녹슨 창병 50명을 저지해 줘. 뒤는 내가 맡겠다.',
  '마차에 있던 검은 잎이 여기까지…… 먼저 길부터 열겠습니다.'],
  '수고했다. 빈 갑옷을 일으킨 자는 반드시 찾아내겠다. 우선 오토에게 가서 권양기를 고치는 걸 도와줘.');
 patrol(27,23,'잿더미 속의 발자국','otto',990,'ag_kennel','잿더미 사냥개',[
  '이 밧줄 좀 봐. 닳아서 끊어졌다면 끝이 이렇게 반듯할 리가 없잖아.',
  '누군가 사람들이 매달린 밧줄을 잘랐다는 겁니까?',
  '그래. 재 위에 찍힌 장화 자국이 잿불 마구간으로 이어져. 잿더미 사냥개 50마리를 몰아내 주면 내가 그 뒤를 살펴볼게.',
  '발자국이 지워지기 전에 가죠.'],
  '구름다리 쪽 울타리에 검은 망토 자락이 걸려 있었어. 린이 그쪽을 지켜보고 있었으니 어서 가 봐!');
 const location=()=>MAPS[p.map]?.storyId;
 const index=id=>Story.ids[id]??MAPS.findIndex(m=>m?.storyId===id);
 const journal=()=>p?.story?.journal;
 function unlocked(){
  if(p?.job!=='warrior'||!(p.level>=15))return false;
  const j=journal(),w=j?.windhaven;
  // A finished harvest book proves access even on a migrated second-job save.
  // Only the completed sentinel can reopen services, never an unfinished chapter.
  if(p.secondJob)return j?.harvest?.i===22;
  return w?.arrivedJob==='warrior'&&w.palaceStep>=17&&w.patrol?.stage===9;
 }
 // The two opening scenes only need the existing town and Kyle sheet.
 // Do not issue a field order until the map pack provides a walkable round trip.
 function connected(){
  const route=window.LeafHarvestMaps?.route||[town,'barleyWaves','windmillHill','brookwoodTrail'];
  if(window.LeafHarvestMaps)return route.slice(1).every((id,i)=>{
   const from=MAPS[index(route[i])],to=MAPS[index(id)];
   return (from?.harvest?.links||from?.localLinks)?.some(e=>e.to===id)&&to?.harvest?.links.some(e=>e.to===route[i]);
  });
  return route.slice(1).every((id,i)=>{
   const from=MAPS[Story.ids[route[i]]],to=MAPS[Story.ids[id]];
   return from?.localLinks?.some(e=>e.to===id)&&to?.localLinks?.some(e=>e.to===route[i]);
  });
 }
 function link(){
  if(window.LeafHarvestMaps)return;
  const trail=MAPS[Story.ids.brookwoodTrail],dest=index(gate);
  if(!trail?.localLinks||dest<0)return;
  Story.ids[gate]=dest;
  if(!trail.localLinks.some(e=>e.to===gate))trail.localLinks.push({to:gate,x:150,arrival:MAPS[dest].width-320,dir:-1});
  if(trail.returnLinks&&!trail.returnLinks.includes(gate))trail.returnLinks.push(gate);
 }
 const empty=()=>({i:0,kills:0,items:0,sites:[],accepted:false,paid:[]});
 function state(){
  if(!unlocked())return;
  return journal().harvest??=empty();
 }
 // Older builds could drop the map id after saving below a hunting
 // ground's recommended level. The missing field cannot be inferred.
 // Only offer the active order's home town, and only on the old forest.
 function returnPoint(){
  const a=p?.story,book=a?.journal?.harvest;
  if(!started||!a?.chapter||!book||p.job!=='warrior'||p.secondJob||p.hp<=0||p.map!==0||
     !MAPS[0]||MAPS[0].storyId||a.place!=null||a.huntTrip||a.raidEnd||scene||
     window.leafLoading||!unlocked()||!Number.isInteger(book.i)||book.i===22)return;
  const q=current(book);
  if(!q||![town,gate].includes(q.base)||!order.includes(book.i)||q.auto)return;
  const to=index(q.base);
  if(to>0&&MAPS[to]?.storyId===q.base&&p.level>=(q.base===gate?20:15))return to;
 }
 function passed(i){
  const at=journal()?.harvest?.i;
  return at===22||order.indexOf(at)>order.indexOf(i);
 }
 const current=s=>s&&(s.i<2||connected())?rows[s.i]:undefined;
 const ready=(s,q)=>(!q.total||s.kills>=q.total)&&(!q.item||s.items>=5)&&(!q.sites||s.sites.length===q.sites.length);
 const issued=(s,q)=>!!(s.accepted||q.start);
 const xp=q=>Math.round(xpToNextLevel(q.level)*.2);
 const blocked=q=>p.level<(q.minimum||0)&&!(q.field==='ag_keep'&&journal().harvest?.kills);
 const ids={'보리쥐':['barleyMouse','barleyRat'],'통통참새':['plumpSparrow','chubbySparrow'],'밀짚너구리':['strawRaccoon'],
  '돌뿔염소':['stoneGoat','stoneHornGoat'],'밤송이고슴도치':['chestnutHedgehog'],'숲갈기멧돼지':['maneBoar'],'쇠머리산양':['ram'],'투구까마귀':['beak'],'녹슨 창병':['rust'],'잿더미 사냥개':['hound'],'톱니지네':['coil'],'사슬기병':['pike'],'아르덴':['arden']};
 const items={barley_flour:'밀가루 자루',hoist_cog:'맞물림 톱니'};
 const seen=new WeakSet();
 function roll(m,random=Math.random){
  const s=state(),q=current(s);
  if(!q?.target||m.source==='debug'||!s.accepted||location()!==q.field||m.alive!==false||seen.has(m)||p.hp<=0||
   !(ids[q.target].includes(m.monsterId)||m.name===q.target||m.monsterName===q.target)||
   (q.field==='ag_keep'&&(!m.roadBoss||m.roadRematch)))return;
  seen.add(m);
  if(s.kills<q.total)s.kills++;
  if(q.item&&s.items<5&&random()<.1)return q.item;
 }
 function collect(id){
  const s=state(),q=current(s);
  if(!id||q?.item!==id||!s.accepted||s.items>=5||location()!==q.field)return false;
  s.items++;save();hud();return true;
 }
 function bag(){
  const s=state(),id=rows[s?.i]?.item;
  return id&&s.items?[{id,name:items[id],count:s.items,sellable:false,usable:false}]:[];
 }
 function needed(id){
  const s=state();return !!s&&s.accepted&&rows[s.i]?.item===id&&s.items<5;
 }
 // Resolve the next stop from the same links as the field portals.
 let lastRoute;
 function firstDoor(from,to){
  if(lastRoute?.from===from&&lastRoute.to===to)return lastRoute.door;
  const seen=new Set([from]),queue=[[from,null]];
  for(const [map,first] of queue){
   for(const edge of map.harvest?.links||map.localLinks||map.fieldLinks||[]){
    const next=MAPS[Story.ids[edge.to]];
    if(!next||seen.has(next))continue;
    const door=first||edge;
    if(next===to){lastRoute={from,to,door};return door}
    seen.add(next);queue.push([next,door]);
   }
  }
 }
 function destination(s,q){
  // The boar hunt is complete. Lv.19 hedgehogs use the 230-kill EXP tier until the elder opens the road.
  if(blocked(q))return q.minimum===20?'brookwoodTrail':'ag_span';
  return issued(s,q)&&!ready(s,q)?q.field||q.base:q.base;
 }
 function nextStop(goal){
  const from=MAPS[p.map];
  if(!from||!goal||from===goal)return;
  const edge=firstDoor(from,goal);
  return edge&&MAPS[Story.ids[edge.to]]?.name;
 }
 function instruction(){
  const s=state(),q=current(s);
  if(!q)return;
  if(blocked(q))return q.minimum+'레벨 달성 후 '+names[q.npc]+'에게 돌아가기';
  const hint=guidance();
  if(hint?.length)return hint[1];
  if(q.auto)return '보리여울 마을 도착';
  if(issued(s,q)&&!ready(s,q)){
   const goals=[];
   if(q.total)goals.push(q.target+' 토벌 '+s.kills+' / '+q.total);
   if(q.item)goals.push((q.collectLabel||q.itemName)+' '+s.items+' / 5');
   if(q.sites)goals.push(q.label+' '+s.sites.length+' / '+q.sites.length);
   return goals.join(' · ');
  }
  return q.title;
 }
 function board(){
  const s=state(),q=current(s);
  if(!q)return false;
  const panel=$('questPanel'),key='harvest:'+(s.i+1);
  if(panel.dataset.ready!==key){panel.dataset.ready=key;panel.open=true}
  panel.hidden=false;
  const issuedNow=issued(s,q),level=blocked(q);
  const max=level?q.minimum:issuedNow?(q.total||0)+(q.item?5:0)+(q.sites?.length||0)||1:1;
  const count=level?p.level:issuedNow?s.kills+s.items+s.sites.length:0;
  $('questTitle').textContent=q.title;$('questText').textContent=instruction();
  $('count').textContent=count+' / '+max;
  $('questProgress').max=max;$('questProgress').value=count;
  return true;
 }
 function guidance(){
  const s=state(),q=current(s),map=MAPS[p.map];
  if(!q||!map)return;
  // An empty result suppresses obsolete chapter prompts during hunts and scenes.
  if(scene||p.hp<=0)return [];
  const goal=MAPS[index(destination(s,q))];
  if(!goal)return [];
  if(map!==goal){
   const door=firstDoor(map,goal);
   if(!door)return [];
   const next=MAPS[Story.ids[door.to]],x=door.x;
   const near=Math.abs(x-p.x)<=(door.rangeX||100);
   if(p.y<GROUND-20)return ['dropThrough','아래로 내려가 포탈 찾기',x,GROUND-35,'',true];
   return [near?'dropThrough':x<p.x?'left':'right',next.name+' 이동',x,GROUND-252,'',true];
  }
  if(q.auto||blocked(q))return [];
  let x=at(q),label=names[q.npc]+(issued(s,q)?'에게 보고':' 만나기');
  if(issued(s,q)&&!ready(s,q)){
   if(!q.sites){
    const drop=q.item&&s.items<5&&Story.questDrop?.(q.item);
    if(drop)return ['pickup',items[q.item]+' 줍기',drop.x,drop.y-18,'',true,'hand'];
    return [];
   }
   const i=q.sites.findIndex((_,n)=>!s.sites.includes(n));
   x=q.sites[i];
   label=(map.harvest?.objects?.find(o=>o.x===x)?.label||q.label)+(q.field==='ag_under'?' · 주민 구조':' 조사');
  }
  return [Math.abs(p.x-x)<=100?'talk':x<p.x?'left':'right',label,x,GROUND-160];
 }
 function log(){
  const s=state();if(!s)return [];
  const stop=s.i===22?order.length:order.indexOf(s.i);
  return order.slice(0,stop+Number(!!current(s))).filter(i=>i<23||s.paid[i]!=null||s.i===i).map(i=>{
   const q=rows[i],done=s.i!==i,started=done||issued(s,q),report=!done&&!blocked(q)&&started&&ready(s,q);
   const target=done?q.base:destination(s,q);
   const map=index(target),objectives=[];
   function add(kind,label,n,total){objectives.push({kind,label,count:done?total:n,total})}
   if(!done&&blocked(q))add('level',q.minimum+'레벨 달성',p.level,q.minimum);
   else if(!report||q.order||q.sites){
    if(!started||!q.order&&!q.sites)add('talk',q.auto?'보리여울 마을 도착':names[q.npc]+' 만나기',0,1);
    else{
     if(q.total){add('kill',q.target+' 토벌',s.kills,q.total);objectives.at(-1).monsterId=ids[q.target][0]}
     if(q.item)add('collect',q.collectLabel||q.itemName+' 줍기',s.items,5);
     if(q.sites)add('inspect',q.label,s.sites.length,q.sites.length);
    }
   }else add('talk',names[q.npc]+'에게 '+(q.start?'말 걸기':'보고'),0,1);
   return {id:'harvest:'+(i+1),level:q.level,title:q.title,type:'main',npcId:q.npc,npc:names[q.npc],
    fieldPlan:done?undefined:signalPlan(s,q),
    requestMap:index(q.base),map,region:MAPS[map]?.name||'',targetNpcId:target===q.base?q.npc:undefined,
    description:!done&&blocked(q)?instruction():report?names[q.npc]+'에게 보고':q.order||objectives[0].label,objectives,
    status:done?'completed':report?'ready':'active',claimed:done,reward:{xp:done?s.paid[i]:xp(q),coins:0,items:i===10?['보리 기사단의 훈장']:[]}};
  });
 }
 const dialogue=(...lines)=>({type:'dialogue',lines});
 const fade=(opacity,ms=380)=>({type:'fade',opacity,ms});
 const focus=(x,zoom=1.18,ms=650)=>({type:'focus',x,zoom,ms});
 const walkTime=distance=>Math.max(80,Math.round(Math.abs(distance)*1000/(typeof playerWalkSpeed==='number'?playerWalkSpeed:260)));
 const actor=(ms,update)=>({type:'actor',ms,update});
 let scene=null;
 function script(i,q,r){
  const a=q.lines,steps=[focus(Math.max(0,Math.min(WORLD,p.x)),1.1,280)];
  if(i===0)return [fade(1),focus(p.x,1,60),fade(0,650),
   {type:'walk',x:1730,ms:walkTime(p.x-1730),follow:true},{type:'face',dir:-1},dialogue(...a.slice(0,5)),focus(1620,1.22),
   actor(900,t=>{r.kx=1380+210*t;r.sack=1;r.walk=t<1}),dialogue(...a.slice(5,11)),
   actor(800,t=>{r.sack=1-t}),dialogue(...a.slice(11)),fade(1),{type:'wait',ms:650},fade(0)];
  // Leave room for the two sprites even when talk was pressed on top of Kyle.
  if(i===1||i===7){
   const x=at(q),side=p.x<x?-1:1;
   if(p.y===GROUND&&Math.abs(p.x-x)<94)
    steps.push({type:'walk',x:x+side*96,ms:walkTime(96-Math.abs(p.x-x))});
   steps.push({type:'face',dir:-side});
  }
  if(i===7)return [...steps,dialogue(...a.slice(0,5)),actor(1120,t=>{r.spar=t}),dialogue(...a.slice(5))];
  if(i===10&&window.LeafFeastStage&&window.LeafFeast){
   r.stage=LeafFeastStage.open();
   return LeafFeast.steps(r.stage);
  }
  if(i===10)return [actor(20,()=>{r.night=true}),dialogue(...a),actor(20,()=>{r.night=false})];
  if(i===13)return [...steps,dialogue(a[0]),actor(950,t=>{r.leaf=t}),dialogue(...a.slice(1))];
  if(i===17)return [...steps,dialogue(...a.slice(0,3)),actor(600,t=>{r.escape=t}),dialogue(...a.slice(3))];
  if(i===20)return [...steps,dialogue(...a.slice(0,3)),actor(880,t=>{r.lift=t}),dialogue(...a.slice(3))];
  if(i===21)return [...steps,dialogue(...a.slice(0,3)),{type:'wait',ms:1400},dialogue(...a.slice(3)),fade(1),fade(0)];
  return [...steps,dialogue(...a)];
 }
 function busy(){return scene||!started||menuOpen||Story.paused||window.leafLoading||p.hp<=0||StoryEvents.active()||StoryDialogue.active()}
 async function play(s,q,mode){
  const i=s.i,owner=p,slot=activeCharacterSlot,map=p.map;
  const r=scene={i,owner,mode,map};
  if([0,1,7,20].includes(i))window.LeafKyleAct?.image();
  if(q.sites||[10,13,20].includes(i))window.LeafHarvestProps?.image();
  if(i===17)window.LeafBlackCloak?.image();
  try{
   const steps=mode==='offer'?[dialogue(...(q.offer?.()??[line(q.npc,q.order)]))]:script(i,q,r);
   const result=await StoryEvents.play(steps);
   if(!['complete','skip'].includes(result)||owner!==p||slot!==activeCharacterSlot||p.map!==map||state()!==s||s.i!==i)return;
   if(mode==='offer'){
    s.accepted=true;
    if(i>=24){
     const legacy='side:ashgate-'+ids[q.target][0],j=journal(),old=j.entries?.[legacy];
     if(old&&!s.transferred?.[i]){
      s.kills=old.receipt?q.total:Math.min(q.total,old.counts?.[0]||0);
      (s.transferred??={})[i]=true;
      if(j.pins)j.pins=j.pins.filter(id=>id!==legacy);
     }
    }
   }
   else{
    const award=xp(q);
    const unpaid=s.paid[i]==null;
    if(unpaid)s.paid[i]=award;
    s.i=nextIndex(i);s.accepted=false;s.sites=[];s.kills=s.items=0;
    if(unpaid)gainXP(award);
    if(i===10&&unpaid)msg('오랜만의 평화 완료 · '+award+' EXP · 보리 기사단의 훈장 × 1');
   }
   save();hud();
  }finally{if(scene===r)scene=null;r.stage?.close()}
 }
 function tick(){
  if(!unlocked()||location()!==town||busy()||p.y!==GROUND)return;
  const s=state();
  if(s?.i===0&&p.hp>0){
   prepareKyle();
   void play(s,rows[0],'finish');
  }
 }
 const person=(q,map=MAPS[p.map])=>map?.npcs?.find(n=>n.npcId===q.npc||n.id===q.npc);
 function at(q,map=MAPS[p.map]){
  return person(q,map)?.x??(map?.harvest&&q===rows[10]?2490:map?.harvest?.hosts?.[q.npc])??q.x;
 }
 function debugStages(){
  return order.map(i=>{const q=rows[i];return {next:nextIndex(i),id:'harvest:'+(i+1),i,title:q.title,level:q.level,home:q.base,npcId:q.npc,
   x:at(q,MAPS[index(q.base)]),field:q.field,sites:q.sites?.slice(),order:!!q.order,start:q.start,auto:q.auto}});
 }
 function owns(id){
  const s=state(),q=current(s);
  return !!q&&q.npc===id&&q.base===location()&&!(blocked(q)&&window.LeafFather?.hasNpc(id))&&(!issued(s,q)||ready(s,q));
 }
 // Optional rescue beacons. Anchor to real ground ropes, not camera positions.
 // Each relay stays on one continuous ledge. Echoes have no timing window.
 const beacons={
  ag_road:{quest:24,rope:3,offset:78,to:238,prop:'rope',actions:['예비 밧줄 집기','끊어진 줄 잇기'],reply:'고개 너머에 등불이 켜졌다.'},
  ag_roost:{quest:25,rope:3,offset:120,actions:['망루에서 신호 보내기','답신에 맞춰 깃발 들기'],reply:'망루에 흰 깃발이 올랐다.'},
  ag_wall:{quest:26,rope:3,offset:260,dir:-1,actions:['성벽 쪽으로 등불 비추기'],reply:'성벽 아래 돌계단이 드러났다.'},
  ag_lock:{quest:15,rope:1,offset:-243,to:-383,prop:'wheel',actions:['도르래 챙기기','등불 끌어올리기'],reply:'권양소 지붕 위로 불빛이 솟았다.'},
  ag_kennel:{quest:27,rope:4,offset:-233,dir:1,actions:['마구간 쪽으로 깃발 들기'],reply:'재 너머로 횃불이 따라 움직인다.'},
  ag_span:{quest:18,rope:2,offset:326,actions:['다리 건너로 신호 보내기','답신을 받고 길 밝히기'],reply:'사슬을 따라 불빛이 이어진다.'}
 };
 const beaconIds=Object.keys(beacons);
 function signalAt(id){
  const b=beacons[id],j=journal();
  if(!b||!j||p.job!=='warrior'||p.level<20)return;
  const rope=MAPS[index(id)]?.traversal?.climbs?.find(r=>r.id===id+'-rope-'+b.rope&&r.bottom===GROUND);
  if(!rope)return;
  const q=rows[b.quest],monster=ids[q.target][0],s=j.harvest,book=j.ashgateSignals,record=book?.[id];
  const step=record?.started?1:0,done=record?.paid!=null;
  // Accept earlier journal credit as well as live field kills. A pre-book
  // character can return after the chapter without replaying a single quest.
  const legacy=j.entries?.['side:ashgate-'+monster];
  const ready=!!(done||step||s?.i===22||s?.paid?.[b.quest]!=null||
   s?.i===b.quest&&(s.kills>0||s.items>0)||legacy?.receipt||legacy?.counts?.[0]>0||
   window.LeafRoads?.knowledge?.(p,gate+'/'+monster)?.kills>0);
  const x=rope.x+(step&&b.to!=null?b.to:b.offset),y=rope.top;
  return {id,x,y,rope:rope.x,dir:b.dir,step,done,ready,target:q.target,action:b.actions[step],
   near:id===location()&&Math.abs(p.x-x)<=58&&Math.abs(p.y-y)<1&&Math.abs(p.vy??0)<.01,
   count:beaconIds.filter(k=>book?.[k]?.paid!=null).length,award:xp(q)};
 }
 function signal(){return signalAt(location())}
 // While on patrol, show the detour for the current order only. Before
 // Arden, list every remaining light without ever moving the main target.
 function signalPlan(s,q){
  if(p.level<20||p.level>=25||p.secondJob)return;
  const preparing=s.i===19&&blocked(q);
  if(!preparing&&!(s.accepted&&beacons[q.field]?.quest===s.i))return;
  const tasks=[];
  let total=0;
  for(const id of preparing?beaconIds:[q.field]){
   const a=signalAt(id);
   if(!a||a.done)continue;
   const map=index(id),b=beacons[id];
   const face=a.dir===1?'오른쪽을 보고 ':a.dir===-1?'왼쪽을 보고 ':'';
   const next=b.actions[a.step+1];
   const hint=!a.ready?a.target+' 처치 후 금빛 밧줄 오르기':
    '금빛 밧줄 위 · '+(next?'이어서 '+next:face+'대화 키 누르기');
   tasks.push({map,area:MAPS[map].name,name:(a.step?'이어서 · ':'')+a.action,
    hint,xp:a.award,value:'+'+a.award+' EXP'});
   total+=a.award;
  }
  if(!tasks.length)return;
  const done=beaconIds.filter(id=>journal().ashgateSignals?.[id]?.paid!=null).length;
  let left=0;
  if(preparing){
   for(let n=p.level;n<25;n++)left+=xpToNextLevel(n);
   left=Math.max(0,left-(p.xp||0));
   // Follow the linear road toward the bridge. If every remaining light is
   // behind the player, show the closest one on the way back. Leave the
   // actual portal target and the main quest's saved position unchanged.
   const route=window.LeafHarvestMaps?.route;
   if(route){
    const here=route.indexOf(location());
    const distance=t=>route.indexOf(MAPS[t.map].storyId)-here;
    const rank=t=>distance(t)<0?route.length-distance(t):distance(t);
    tasks.sort((a,b)=>rank(a)-rank(b));
   }
  }
  return {tasks,beacons:{done,count:beaconIds.length,total,left,preparing}};
 }
 // The lights are optional. Read the six existing receipts only when
 // accepting the order, so a cancelled audience can be revisited safely.
 function ardenOrder(){
  const last=captain(this.order);
  const book=journal()?.ashgateSignals;
  if(!beaconIds.every(id=>book?.[id]?.paid!=null))return [last];
  return [
   captain('린이 망루에서 세 번 깃발을 흔들더군. 네가 켠 불을 따라 구조대가 전부 돌아왔다.'),
   me('대장님. 마지막 구름다리의 등불은 조금만 더 켜 두십시오.'),
   captain('누가 더 남았나?'),
   me('……아르덴 경도 돌아오셔야죠.','serious'),
   captain('……그래. 내가 여기서 지키고 있으마.'),last
  ];
 }
 function ardenTraining(s,q){
  const lines=[captain('검은 잎을 쫓고 싶은 마음은 안다. 하지만 지금 달려들면 아르덴 경의 첫 칼도 못 막아. 25레벨이 되면 돌아와라.')];
  const plan=signalPlan(s,q);
  if(!plan?.beacons.preparing)return dialogue(...lines);
  const {tasks,beacons:{total,left}}=plan,first=tasks[0];
  lines.push(captain('그동안 구조대가 돌아올 길을 밝혀 주겠나? '+first.area+'에서 금빛 표식이 달린 밧줄을 타고 올라가 봐.'));
  const reward='남은 등불은 '+tasks.length+'곳이다.';
  if(total>=left){
   let earned=0;
   const needed=tasks.findIndex(t=>(earned+=t.xp)>=left)+1;
   lines.push(captain(reward+' '+(needed<tasks.length?'길을 따라 '+needed+'곳만 밝혀도':'그것만으로도')+' 25레벨이 되겠군.'));
  }else{
   const map=index(destination(s,q)),after=window.LeafRoads?.academyHunt?.(map,q.minimum,total);
   lines.push(captain(reward+(after?' 불을 다 켠 뒤엔 '+MAPS[map].name+'에서 '+after.mob+' '+after.kills.toLocaleString('ko-KR')+'마리쯤 더 상대하면 되겠군.':'')));
  }
  return dialogue(...lines);
 }
 function signalTalk(){
  const a=signal();
  if(!a?.near||a.done||busy())return false;
  if(!a.ready){msg(a.target+'부터 막아 길을 열자.');return true}
  if(a.dir&&p.dir!==a.dir){msg((a.dir===1?'오른쪽':'왼쪽')+'을 보고 다시 신호를 보내자.');return true}
  const b=beacons[a.id],book=journal().ashgateSignals??={};
  if(!a.step&&b.actions.length>1){
   book[a.id]={started:true};
   save();msg(b.prop?'같은 발판 위 등불로 가자.':'건너편에서 답신이 왔다. 한 번 더 신호를 보내자.');
   return true;
  }
  // Write the receipt before gainXP, which can itself trigger saving on level-up.
  book[a.id]={paid:a.award};
  gainXP(a.award);save();hud();
  if(typeof leafSound!=='undefined')leafSound.play('questDone');
  msg((a.count+1===beaconIds.length?'여섯 등불이 모두 켜졌다. 구조대가 돌아올 길이 보인다!':b.reply)+
   '  '+(a.count+1)+'/'+beaconIds.length+'  +'+a.award+' EXP');
  return true;
 }
 function talk(){
  if(signalTalk())return true;
  const s=state(),q=current(s);if(!q||q.auto||busy()||Math.abs(p.y-GROUND)>22)return false;
  const near=x=>Math.abs(p.x-x)<=100;
  if(q.sites&&issued(s,q)&&location()===(q.field||q.base)){
   const n=q.sites.findIndex((x,j)=>near(x)&&!s.sites.includes(j));
   if(n>=0){s.sites.push(n);window.LeafHarvestMaps?.site(location(),q.sites[n]);save();hud();msg(q.label+' '+s.sites.length+' / '+q.sites.length);return true}
  }
  if(location()!==q.base||!near(at(q)))return false;
  if(!owns(q.npc)&&window.LeafHarvestErrands?.speakAt(q.npc))return true;
  if(blocked(q)){
   void StoryEvents.play([q.minimum===20?dialogue(
    elder('어젯밤은 잘 잤나? 그렇게 신나게 뛰어다니는 자네 모습은 처음 봤네그려.'),
    me('저도 그렇게 즐거웠던 건 정말 오랜만이었습니다.','happy'),
    elder('다행이구먼. 이왕 여기까지 왔으니 며칠 더 머물다 가게나. 아직 자네의 도움이 필요한 사람들도 있을 테고 말이야.'),
    elder('오늘은 좀 쉬어 가게. 마을에 일손이 더 필요하다는군. 20레벨이 되면 다시 찾아와 주겠나?')):ardenTraining(s,q)]);return true;
  }
  if(q.order&&!s.accepted)void play(s,q,'offer');
  else if(ready(s,q))void play(s,q,'finish');
  else msg(q.order||q.label+'을 모두 확인하세요.');
  return true;
 }
 // Kyle is a scene sprite. No combat entity, party state, collision or damage hook.
 let sheet,walkSheet;
 function prepareKyle(){
  if(typeof Image==='undefined')return;
  if(!sheet){sheet=new Image();sheet.src='assets/story/caldeon/kyle.webp'}
  if(!walkSheet){walkSheet=new Image();walkSheet.src='assets/story/caldeon/kyle-walk.webp'}
 }
 function kyle(g,x,t,frame=0,walking=false){
  prepareKyle();
  if(!sheet)return;
  if(walking){
   if(walkSheet.naturalWidth){
    const n=Math.floor(x/12)%8;
    g.drawImage(walkSheet,n%4*280,Math.floor(n/4)*280,280,280,x-79,GROUND-148,158,158);
    return;
   }
  }
  if(!sheet.naturalWidth)return;
  g.save();g.translate(x,GROUND);if(x>p.x)g.scale(-1,1);
  const left=[76,61,84,85,84,86,88,76,74,62,54,59,63,68,67,75][frame];
  g.drawImage(sheet,frame%4*304,Math.floor(frame/4)*304,304,304,-left,-150+Math.round(Math.sin(t*3)),152,152);
  g.restore();
 }
 function icon(id){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const g=canvas.getContext('2d');
  if(id==='barley_flour'){
   for(const [x,y,w,h,c] of [[10,2,12,8,'#644531'],[7,9,18,4,'#684531'],[4,13,24,14,'#634131'],[6,26,20,4,'#634131'],
    [12,3,8,5,'#ead4a3'],[9,11,14,4,'#e2b46e'],[6,14,20,12,'#d6a267'],[8,14,15,11,'#fff0bc'],[9,25,15,3,'#b98251'],
    [10,8,12,2,'#a0442a'],[15,16,2,8,'#9e612a'],[12,17,3,2,'#b67831'],[17,19,3,2,'#b67831']]){
    g.fillStyle=c;g.fillRect(x,y,w,h);
   }
  }else{
   g.translate(16,16);
   for(let j=0;j<8;j++){g.rotate(Math.PI/4);g.fillStyle='#482d25';g.fillRect(-4,-15,8,8);g.fillStyle='#efb056';g.fillRect(-2,-14,4,6)}
   for(const [radius,c] of [[11,'#603622'],[10,'#ffe399'],[8,'#cb8036'],[5,'#4b3021']]){
    g.fillStyle=c;g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.fill();
   }
   g.clearRect(-3,-3,6,6);
  }
  return canvas;
 }
 // Two-pixel brass lantern with a glass core. Paint each state once.
 const lanterns=[];
 function lantern(lit){
  const slot=Number(lit);
  if(lanterns[slot])return lanterns[slot];
  const canvas=document.createElement('canvas');canvas.width=46;canvas.height=100;
  const g=canvas.getContext('2d');
  const palette={o:'#281a26',r:'#643533',b:'#9e5231',a:'#d88c3c',s:'#fcbc61',h:'#fff4ae',
   w:'#4c2e2c',d:'#321f28',g:lit?'#0d6c6a':'#443238',l:lit?'#44e6bc':'#875343',
   m:lit?'#b1ffdb':'#d58144',i:lit?'#fffde4':'#ffca5a'};
  let y=0;
  const paint=row=>{
   const left=Math.floor((23-row.length)/2);
   for(let i=0;i<row.length;i++)if(palette[row[i]]){
    g.fillStyle=palette[row[i]];g.fillRect(2*(left+i),2*y,2,2);
   }
   y++;
  };
  for(const row of [
   'o','oho','ohsao','osabo','oro','oao','ooaoo','ooshsaroo',
   'ooasabaarrroo','oosabrrsrrbrrroo','oohaaabrsarrbbabroo','oossassasssassassasoo',
   'obbbbrrbbbbbbrrbbbrbo','ooaoooooooooooooaoo','ohoagggggggaro','osroggggggggoro',
   'oarogggglgggoro','oarogggllgggoro','oarogglmmglgoro','osroglmmillgoro',
   'oaroglimimlgoro','obrogglimlggoro','oarooggggggooro','oossssssaasssaaoo',
   'obrrrbbbbrrrrbo','ooohsaaarrroo','orawrbo','oorrroo','osahaaao','obrrrbo'
  ])paint(row);
  for(let i=0;i<12;i++)paint(i===4||i===8?'obwrdo':'oabwwdo');
  for(const row of ['osarbro','osaaabboo','orrwrrrro','oorbbwwrrrooo','oohhsaaaaaarroo','osaaabrrbrbbrrrro','obrrrwwwwwwrrrrro','ooooooooooooooooo'])paint(row);
  return lanterns[slot]=canvas;
 }
 function drawSignal(g){
  const a=signal();if(!a)return;
  const b=beacons[a.id],x=a.rope+(b.to??b.offset),t=performance.now()/1000;
  if(Math.max(x,a.rope)<cam-100||Math.min(x,a.rope)>cam+W+100)return;
  g.save();
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  function diamond(x,y){
   const cy=y+Math.round(3*Math.sin(t*4));
   for(let i=-4;i<=4;i++){
    const d=4-Math.abs(i);
    rect('#593021',x-3*d-2,cy+3*i,6*d+4,3);
    if(d)rect('#ffc44a',x-3*d+1,cy+3*i,6*d-2,3);
    if(d>1)rect('#fffac0',x-3*d+5,cy+3*i,6*d-10,3);
   }
  }
  if(!a.done){
   // The traversal layer draws the rope itself in front of this ribbon.
   rect('#623329',a.rope-23,GROUND-103,46,12);
   rect('#ffba38',a.rope-20,GROUND-101,40,7);
   diamond(a.rope+24,GROUND-98);
   if(b.prop&&!a.step)window.LeafHarvestProps?.draw(g,b.prop,a.x,a.y,t);
   diamond(a.x,a.y-(b.prop&&!a.step?104:116));
  }
  g.translate(x,a.y);
  const lit=a.done||!b.prop&&a.step===1,wood='#512e2a',light=lit?'#a5ffdc':'#ffd469';
  g.imageSmoothingEnabled=false;
  g.drawImage(lantern(lit),-23,-100);
  if(lit){
   const glow=g.createRadialGradient(0,-62,3,0,-62,39+3*Math.sin(t*4));
   glow.addColorStop(0,'#b6ffe9aa');glow.addColorStop(1,'#00cbba00');
   rect(glow,-44,-106,88,88);
   for(let i=0;i<4;i++)rect(light,(i%2?-1:1)*(16+3*i),-63-Math.round((t*24+i*14)%54),3,3);
  }
  if(a.done||b.dir){
   g.scale(b.dir||1,1);
   const wave=Math.round(2*Math.sin(t*4));
   rect(wood,6,-48,33,21);rect(wood,39,-48+wave,9,15);
   rect(a.done?'#288678':'#b64328',6,-45,30,15);rect(light,9,-45,3,15);
   rect(a.done?'#94f7ce':'#ffc860',36,-45+wave,9,9);
  }
  g.restore();
 }
 // Screen-space prompt outside the main tracker. Never become its navigation target.
 function signalHint(g){
  const a=signal();if(!a||a.done||busy())return;
  const key=(id,fallback)=>Story.control?.(id)||fallback;
  const arrow=x=>x>p.x?'→':'←';
  let text;
  if(!a.ready)text=a.target+' 처치 후 금빛 밧줄 오르기';
  else if(a.near){
   const face=a.dir===1?'오른쪽':'왼쪽';
   text=(a.dir&&p.dir!==a.dir?face+'을 보고 ':'')+a.action+'  ·  '+key('talk','SPACE');
  }else if(Math.abs(p.y-a.y)<2)text=arrow(a.x)+'  '+a.action;
  else if(Math.abs(a.rope-p.x)<=30&&p.y>=a.y)text=key('jump','↑')+'  밧줄 오르기';
  else text=arrow(a.rope)+'  금빛 표식이 달린 밧줄 찾기';
  const toast=typeof document!=='undefined'&&document.getElementById?.('medals-toast');
  const x=Math.round(W/2),y=toast&&!toast.hidden?146:73;
  g.save();g.font='bold 15px "Malgun Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#58331e';g.fillRect(x-255,y-2,510,36);
  g.fillStyle='#e2b35b';g.fillRect(x-254,y-1,508,34);
  g.fillStyle='#153b34';g.fillRect(x-252,y+1,504,30);
  g.fillStyle='#ffdc85';g.fillText('선택 · 끊어진 구조 신호  '+a.count+'/'+beaconIds.length,x-140,y+16,206);
  g.fillStyle='#cd9955';g.fillRect(x-28,y+7,1,18);
  g.fillStyle='#fff9db';g.fillText(text,x+111,y+16,262);g.restore();
 }
 function draw(g){
  drawSignal(g);
  const s=state(),q=current(s);if(!q)return;
  const map=location(),t=performance.now()/1000,r=scene?.owner===p&&scene.map===p.map?scene:null;
  if(!r&&map!==q.base&&(!q.sites||map!==q.field))return;
  g.save();
  if(r?.i===0&&r.kx==null){
   g.save();g.font='bold 24px serif';g.textAlign='center';g.shadowColor='#312810';g.shadowBlur=5;
   g.fillStyle='#fff2c4';g.fillText('보리여울 마을',cam+W/2,GROUND-365);g.restore();
  }
  if(r?.night&&!window.LeafHarvestMaps){
   g.fillStyle='rgba(22,20,70,.53)';g.fillRect(0,0,WORLD,GROUND+240);
   for(let x=35;x<WORLD;x+=88){
    const y=226+Math.round(22*Math.cos(x/145)),halo=g.createRadialGradient(x,y,2,x,y,65);
    halo.addColorStop(0,'#ffdd78bb');halo.addColorStop(1,'#f5934100');g.fillStyle=halo;g.fillRect(x-65,y-65,130,130);
    g.fillStyle='#ea7839';g.fillRect(x-10,y-13,20,26);g.fillStyle='#ffeb91';g.fillRect(x-6,y-11,12,22);
   }
   if(r.glow){g.fillStyle='rgba(255,222,147,'+r.glow*.6+')';g.fillRect(0,0,WORLD,GROUND+240)}
  }
  if(r?.night&&window.LeafHarvestMaps&&r.glow){g.fillStyle='rgba(255,222,147,'+r.glow*.6+')';g.fillRect(0,0,WORLD,GROUND+240)}
  const props=window.LeafHarvestProps;
  if(r?.night)props?.festival(g,GROUND,t,cam,W);
  if(r?.i===20&&r.mode==='finish')props?.draw(g,'guardBlue',p.x+58,GROUND,t);
  if(r?.leaf!=null){
   g.save();g.translate(p.x+86+32*Math.sin(r.leaf*9),GROUND-335+302*r.leaf);g.rotate(5*r.leaf);
   if(!props?.draw(g,'blackLeaf',0,14)){
   g.fillStyle='#160e23';g.beginPath();g.moveTo(-20,-10);g.quadraticCurveTo(16,-23,19,11);g.quadraticCurveTo(-12,18,-20,-10);g.fill();
   g.strokeStyle='#924884';g.lineWidth=2;g.beginPath();g.moveTo(-16,-8);g.lineTo(23,13);g.stroke();}
   g.restore();
  }
  if(r&&[0,1,7,10,20].includes(s.i)&&r.mode==='finish'&&(s.i!==0||r.kx!=null)){
   const x=r.kx??(s.i===1||s.i===7?at(q):s.i===10?at(q)-205:p.x+118);
   if(!window.LeafKyleAct?.scene(g,x,GROUND,s.i,r,t,x>p.x?-1:1)){
    const frame=r.spar==null?0:Math.min(15,Math.floor(r.spar*16));
    kyle(g,x,t,frame,r.walk);
    if(r.sack!=null){const bag=art('barley_flour');g.drawImage(bag,x+14,GROUND-60-62*r.sack,64,64)}
    if(r.lift!=null){g.fillStyle='#663924';g.fillRect(p.x-65,GROUND-58-32*r.lift,220,22);g.fillStyle='#b98249';g.fillRect(p.x-65,GROUND-58-32*r.lift,220,5)}
   }
  }
  if(r?.escape!=null&&r.escape<1&&!window.LeafBlackCloak?.escape(g,p.x+176,GROUND,r.escape)){
   g.save();g.globalAlpha=1-r.escape;g.translate(p.x+176+300*r.escape,GROUND);
   g.fillStyle='#181122';g.beginPath();g.moveTo(-44,0);g.lineTo(-15,-120);g.lineTo(12,-145);g.lineTo(27,-107);g.lineTo(39,0);g.fill();g.restore();
  }
  // Only render the existing quest slot. Map-owned people keep their own renderer.
  const sideTurn=!r&&map===q.base&&!owns(q.npc)&&window.LeafHarvestErrands?.hasNpc(q.npc);
  if(!sideTurn&&map===q.base&&!q.auto&&!person(q)){
   const x=at(q),id=q.npc==='ren'&&map==='ag_road'?'ren_injured':q.npc;
   if(Math.abs(x-cam-W/2)<=W/2+70)window.LeafGateCast?.draw(g,id,x,GROUND,t,p.x<x?-1:1);
  }
  if(!r&&!sideTurn&&map===q.base&&!q.auto){
   const x=at(q),badge=issued(s,q)?ready(s,q)?'report':'active':'offer';
   if(q.npc==='kyle'&&!person(q))kyle(g,x,t);
   if(person(q))Story.npcQuestMark(g,x,GROUND-144,badge);
   else Story.npcName(g,names[q.npc],x,GROUND-144,undefined,badge);
  }
  if(!r&&q.sites&&issued(s,q)&&map===(q.field||q.base))q.sites.forEach((x,j)=>{
   if(s.sites.includes(j))return;
   if(x<cam-128||x>cam+W+128)return;
   const height=props?.site(g,map,j,x,GROUND,t);
   const y=GROUND-(height||36)+Math.round(4*Math.sin(t*3+j));
   if(!height&&map===town){
    g.fillStyle='#88522a';g.fillRect(x-15,y,30,24);g.fillStyle='#ffdc7c';g.fillRect(x-16,y+5,32,4);g.fillRect(x-3,y,6,17);
   }else if(!height){
    g.fillStyle='#ffe594';g.beginPath();g.moveTo(x-9,y);g.lineTo(x+9,y);g.lineTo(x,y+11);g.fill();
   }
   const site=MAPS[p.map].harvest?.objects?.find(o=>o.x===x);
   const label=map===town||!site?q.label:map==='ag_under'?site.label+' · 주민 구조':site.label;
   Story.npcName(g,label+' · '+Story.control('talk'),x,y-22,undefined,'active');
  });
  g.restore();
 }
 const icons={};
 function art(id){return items[id]?(icons[id]??=icon(id)):null}
 function boss(){
  const s=state();
  return s?.i===19&&connected()&&s.accepted&&!s.kills&&p.level>=25&&location()==='ag_keep';
 }
 return Object.freeze({passed,nextStop,instruction,board,guidance,debugStages,festival:()=>scene?.owner===p&&scene.map===p.map&&!!scene.night,tick,log,talk,draw,signal,signalHint,roll,collect,boss,art,unlocked,connected,owns,link,bag,needed,returnPoint,nameOf:id=>items[id]});
})();
