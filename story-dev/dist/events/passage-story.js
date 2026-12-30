'use strict';
// Six small objects that have already been in the player's hands. The lines
// resolve events from the prologue; none of these scenes makes discoveries
// on behalf of the investigation that follows in the second hunting field.
window.LeafPassageStory=(()=>{
 const chapters=[
  {title:'찬합이 돌아오는 둑',music:'mistVale',enemy:'물길을 가른 딱정벌레',rooms:['나룻돌','물비늘 여울','굽이진 둑 끝'],
   photo:'veron-farm',focus:.53,tint:'#84eaea',sound:'paradeBell',caption:'잘 먹었다',
   brief:'린 오늘 아침엔 물을 거슬러 올라오는 게 있더라고요. 네모나고, 달그락거리고…|나 작은 배요?|린 배에 저런 반찬 냄새가 나나요?',
   room1:'린 아까 그게 저 돌 틈에 끼었어요. 제가 건너려고만 하면 물이 불어나요.|나 먼저 건너가 볼게요. 물이 얕아지는 자리가 보이면 알려 주세요.|린 파란 돌에 잠깐 서 계세요. 그동안 제가 물꼬를 돌릴게요.',
   room2:'나 저거, 뚜껑이 열릴 때마다 물을 한 바가지씩 먹잖아요. 좀 전엔 분명 비어 있었는데.|린 뚜껑 안쪽에 잎이 하나 붙어 있어요. 흔들려도 떨어지질 않네요.|나 …나무를 파서 새긴 거라 그래요. 전 저걸 만날 손톱으로 긁고 있었어요.',
   room3:'린 딱정벌레가 큰 물결을 또 만들 거예요. 물살은 뛰어넘고, 바닥이 드러날 때 건너세요!|나 린 씨, 저 떠내려온 것 좀 받아 주세요. 기울이면 뚜껑이 빠져요.|린 들어 보니까 깃털만큼 가벼워요. 이게 뭔데 이렇게 애지중지하세요?',
   before:'나 엘리나 아주머니가 베론 아저씨한테 전해 달랬던 도시락이에요.|린 뚜껑은 여기 있어요. 저런, 바닥에 흠집이 났네.|나 가만요. 글자인 것 같은데…',
   after:'나+잘 먹었다. 가운데 글자에서 꼭 점을 하나 더 찍으시거든요.|린 그럼 이건 다 먹고 돌려보내신 거네요.|나 네. 반은 저 달라고 졸라서 같이 먹었어요. 그런데 그릇은 밭에 두고 와 버렸네요.|린 깨끗이 씻어 두셨는데요? 여기 보세요. 물기 빼려고 이렇게 뒤집어 놓으셨잖아요.|나 전 늘 이런 게 혼자 집으로 돌아오는 줄 알았어요.|린 …제가 뒷짐을 좀 져도 될까요?|나 왜요?|린 저도 그래요. 어머니가 보내 주신 그릇이 아직 저희 집에 여섯 개나 있거든요.',
   report:'린 저, 오늘 배로 빈 그릇을 부쳤어요. 덜그럭거릴까 봐 사이사이에 편지를 한 통씩 끼웠더니 여섯 통이나 썼네요.|나 그럼 내일은 답장이 여섯 통 오겠네요.'},
  {title:'계산대 밑의 종이',music:'mageStudy',enemy:'먹구름을 품은 유리방울',rooms:['뒤집힌 계산대','두 겹의 골목','약속 장부'],
   photo:'village',focus:.48,tint:'#dfbcff',sound:'inkSplash',caption:'한 모금씩, 천천히',
   brief:'피 장부가 젖어서 한 장씩 말리고 있었거든. 그새 한 장이 혼자 돌아다녀.|나 뭐가 적혀 있는데요?|피 그림 두 개. 글자가 하나도 없어서 더 골치야.',
   room1:'피 장부를 거꾸로 드니까 골목이 두 층이나 생겼네. 위아래가 다 종이야.|나 밟은 데마다 먹물이 번져요.|피 까만 얼룩이 올라오면 발을 옮겨. 표시한 자리에 서 주면 새 종이를 한 번 깔아 줄게.',
   room2:'피 윗장에 쓴 게 아랫장까지 비치네. 아까 네가 딛고 있던 데도 봐.|나 제 신발 자국 옆에 조그만 동그라미가 있네요. 두 개씩.|피 병 밑바닥이지. 자네, 혹시 저렇게 생긴 병을 사 본 적 있나?|나 두 병을 나란히 보니까 어디서 맡아 본 냄새가 나요.',
   room3:'나 유리방울 안쪽에 종이가 있어요! 꺼냈다가 찢어지면 어떡하죠?|피 바싹 마른 뒤에 펼치면 부서져. 아직 젖어 있을 때 모서리만 잡아 줘.|나 그럼 제가 밖으로 밀어낼게요. 받아 주세요.',
   before:'피 이거 봐. 숫자가 없는 장부는 또 처음이네.|나 위에 붙은 빨간 종이는 떼지 마세요. 파란 병에도 똑같이 붙어 있을 거예요.',
   after:'나 빨간 건 상처가 났을 때. 파란 건 온몸에 힘이 쏙 빠졌을 때.|피 이걸 그린 사람은 맨날 물약 색을 헷갈렸나 보군.|나 제가 그랬죠. 미아 선생님이 손에 붕대를 감아 주실 때도 몇 번이나 여쭤봤어요.|피 그런데 종이에 손톱으로 줄을 그었어. 하나엔 한 줄, 하나엔 두 줄.|나 …어두울 때도 만져 보면 알 수 있게.|피 누가 자네 주머니에 쏙 들어가게 반으로 접어 뒀구먼.|나+다음에 길을 물어보는 사람한텐 저도 지도를 하나 그려 줘야겠어요. 세 번이라도요.',
   report:'피 자, 아까 그 그림. 이번엔 물에 안 번지는 종이에 옮겨 뒀어.|나 한쪽이 좀 비었네요?|피 네가 다음에 그려 줄 지도 자리야.'},
  {title:'첫 돌이 떨어진 곳',music:'skyTrial',enemy:'골바람을 탄 바람학',rooms:['왼발 바위','휘파람길','쪼개진 돌벽'],
   photo:'little-hill',focus:.39,tint:'#ffe080',sound:'crowWing',caption:'저 멀리, 한 뼘 왼쪽',
   brief:'렌 바람이 올라올 때마다 제 마차 밑에서 딱, 딱 소리가 났어요.|나 바퀴살이 부러졌어요?|렌 그랬으면 진작 고쳤죠. 마차를 세우고도 그 소리가 자꾸 저만 따라온다니까요.',
   room1:'렌 이 고개엔 발밑에 먼지가 뜨는 순간에 훅 들어오는 바람이 있어요.|나 저 위로 올라가면 덜 불까요?|렌 마침 제가 천막을 실어 왔죠. 표시한 자리에 잠시 멈추시면 바람을 막아 볼게요.',
   room2:'렌 딱, 딱. 방금 들으셨어요?|나 바람이 그치니까 보이네요. 돌이 저 절벽에 맞고 떨어지는 거예요.|렌 비가 오듯 많이 떨어지네요. 누가 저렇게 던진대요?|나 …그런데 왜 이렇게 다 왼쪽으로 빗나가지?',
   room3:'렌 바람학이 날개를 접어요! 흙먼지가 일어난 곳에서 비키세요.|나 땅에 내려오면 제가 길을 열게요. 저 안쪽에 틈이 보여요.|렌 어디요? 저기 돌이 자꾸 맞는 자리 말씀이세요?',
   before:'나 저기, 저 아래 작은 언덕 보이세요?|렌 사과가 빨갛게 익었네요. 그 아래 풀밭엔 돌멩이가 한 무더기고요.|나 …하나, 둘, 셋. 마지막 것도 거기 떨어졌구나.',
   after:'나 로빈이 손목을 이렇게 툭 꺾으랬거든요. 저 돌벽에다 둘이 번갈아 던졌어요.|렌 아, 그래서 자꾸 같은 높이만 패어 있었네요.|나 아뇨, 표적은 오른쪽이었어요. 한 뼘쯤.|렌 …앗. 웃으려던 건 아니에요.|나+저도 방금 웃었어요. 풀방울은 다섯이나 맞혔는데 가만있는 돌벽을 놓쳤어요. 로빈은 이 얘길 꼭 빼더라니까요.|렌 그럼 이번엔 제가 주워 올게요. 어디를 겨냥하실 거예요?|나 이번엔 그냥… 저기요. 표적에서 한 뼘 왼쪽.|렌+딱! 이번엔 제대로 맞혔네요.',
   report:'렌 제가 아까 바퀴 굄돌을 왼쪽으로 딱 한 뼘 옮겼거든요. 그랬더니 마차가 덜 기울어요.|나 제가 처음부터 거기다 던진 데는 다 이유가 있었다니까요.'},
  {title:'교대종이 울리면',music:'darkSanctum',enemy:'마지막 교대창병',rooms:['빈 투구의 줄','교대종 아래','손잡이의 홈'],
   photo:'ruined-village/dawn',focus:.58,tint:'#ffbe89',sound:'breakerClang',caption:'한 번 더 쥐어 보렴',
   brief:'에 철문에 교대표가 붙어 있다. 다섯 줄이나 되는데 쉴 사람 이름이 하나도 없어.|나 그럼 앞에 계신 분들은 언제 쉬어요?|에 그게 문제다. 종을 쳐도 저 녀석들이 물러서질 않아.',
   room1:'에 양쪽 창끝이 벌어지면 틈이 생겨. 겁을 먹고 뒤로만 빠지면 오히려 창에 걸린다.|나 발을 한 걸음 더 들이라는 거죠?|에 그래. 네가 발판에 서면 내가 교대 구령을 걸겠다. 그때 등을 노려.',
   room2:'에 이 투구를 보렴. 안쪽에 천을 말아 넣었지. 헐거운 모양이야.|나 옆에 건 끈을 한 뼘이나 늘여 놓았네요.|에 다들 꼭 같은 걸 줘도 한 달만 지나면 제 것밖에 못 쓴다. 머리통도 손아귀도 제각각이거든.',
   room3:'나 저 끝에 선 병사, 창을 놓지 못하고 있어요. 손가락이 다 굳었어요.|에 한나절 꼬박 힘을 주고 잡았으면 그럴 테지. 내가 셋을 셀 때까지 저 녀석 옆을 비워 줘.|나*제가 들어갈게요. 교대라고 외쳐 주세요.',
   before:'에 교대! …됐다. 이제 좀 놔라.|나 문이 열렸어요. 그런데 이건… 왜 제 손에 꼭 맞죠?|에 그 옆에 그어진 선을 봐. 갈아 낸 자리지.',
   after:'나 던컨 아저씨가 처음 주신 무쇠 단검이에요. 손잡이를 두 번 깎으셨댔어요.|에 쥐어 보기도 전에? 손 크기를 어찌 알았을까?|나 아주머니가 제 손도장을 가져가셨대요. 다섯 살 때 찍은 걸요. 손잡이가 작을 만하죠.|에 말을 잘 듣는 신병들일수록 아프단 얘기를 안 하거든. 그래서 나도 손을 펴 보라고 하지.|나 대장님도 잠깐만 손 좀 펴 보실래요?|에 …내 손은 왜.|나 이 구령 줄, 이제 제가 잡을게요. 교대예요.',
   report:'에 아까 내 손을 펴 보라고 했지. 봐라. 자국이 이제야 없어졌어.|나+한 번 더 교대할까요?|에 오늘은 됐다. 대신 내일도 물어봐 줘.'},
  {title:'다섯 송이 뒤에',music:'starflower',enemy:'서리를 머금은 별빛방울',rooms:['유리 지붕','서리 맺힌 모종밭','다섯째 꽃대'],
   photo:'starflower/grove',focus:.33,tint:'#edffbb',sound:'gardenBloom',caption:'새잎 한 장',
   brief:'가 가는 길에 온상이 하나 있네. 유리 지붕을 닫은 뒤론 겨울이 영 끝나질 않아.|나 안에 뭐가 있었나요?|가 팻말엔 적혀 있네. 해 질 무렵 흰 꽃을 피우는 풀이라고.',
   room1:'가 하얀 성에가 맺히면 발을 떼게. 신발까지 얼어붙을 테니.|나 유리를 걷어 내면 해가 들 텐데요.|가 내가 손잡이를 맡지. 자넨 저 반짝이는 발판을 밟아 걸쇠를 풀어 주게.',
   room2:'나 방금 밀어낸 뿌리가 또 돋아나고 있어요.|가 저 방울이 아물게 하는 걸세. 먼저 터뜨리거나 햇볕을 들이면 괜찮을 거야.|나 …그걸로 시든 꽃도 다시 피울 수 있을까요?|가 꽃이라. 음, 직접 들여다보는 게 좋겠어.',
   room3:'나 다섯 개. 제가 마지막에 꺾었던 게 딱 다섯 송이였어요.|가 줄기 가까이 서리가 번지는구먼. 내 쪽으로 방울을 돌려 주겠나?|나 잠깐만요. 저기, 눈 녹은 데 뭐가 있어요. 밟지 마세요!',
   before:'가 여기구먼. 밑으로 조금 더 고개를 숙여 보게.|나 …이건 꽃대밖에 없는데요.|가 좀 더. 그 다섯이 모인 곳 말고 바로 옆을.',
   after:'나 새잎이네요. 여기서 또 자라고 있었어요.|가 내 손가락 한 마디보다 작은 게 서리를 다 버텼구먼.|나 그날 냇물에 줄기를 적셔 가며 화관을 엮었어요. 다섯 송이면 아주머니 머리에 꼭 맞을 거라고…|가 그전에도 그렇게 엮어 드렸나?|나 그땐 줄기를 다 끊어 먹었죠. 한 송이씩 머리에 꽂아 드리면 꼭 국그릇에 하나가 빠졌어요.|가+허허. 저녁까지 꽃을 꽂고 계셨구먼.|나 …이건 여기 둘래요. 누구든 지나가다 밟지 않게 돌을 둘러 줄 수 있을까요?|가 이 늙은이가 돌 쌓는 일로 밥 먹던 사람 아닌가. 내가 하지.',
   report:'가 지나가는 사람마다 돌을 하나씩 올리고 갔어. 이제 허리까지 오네.|나 그럼 햇볕을 못 받잖아요!|가+그래서 남쪽 한 줄은 내가 다 허물었지.'},
  {title:'검이 멎은 자리',music:'windForest',enemy:'검흔을 삼킨 기록벌레',rooms:['그날의 비탈','늦은 발소리','뒤돌아선 자리'],
   photo:'wind-forest/pass',focus:.5,tint:'#c4fabe',sound:'linkBeamFade',caption:'검을 쥐지 않은 손',
   brief:'레 저 비탈에서 누가 자꾸 검을 휘두르는군. 한번 가 보고 싶구나.|나 검이요? 아무도 안 보이는데요.|레 돌에 부딪힐 때마다 조금씩 느려져. 전에 한 번 들었던 소리다.',
   room1:'나 …저 검 자국. 제가 낸 거예요. 마을이 불타고 처음 여기까지 왔을 때.|레 그날 따라오다 보니 길 양쪽 풀이 다 베여 있었어.|나 이제는 제가 움직인 자리까지 베이고 있어요.|레 멈춰 있는 게 더 위험해. 제 발자국을 벗어나거라. 내가 지워 주마.',
   room2:'레 내 발소리는 몇 번 들리니?|나 한 번이요. 제 건 두 번씩 들려요.|레 그래. 뒤에 남은 한 번을 기다리지 말고 다음 발을 내딛어라.|나 그때 왜 저한테 다가오셨어요? 저 아무것도 안 보였는데. 잘못하면 다치셨을 거예요.|레 그 얘기는 조금만 더 올라가서 하자꾸나.',
   room3:'레 벌레가 삼킨 자리마다 흠집이 사라지고 있어. 곧 이 길도 없어질 게다.|나 레온, 잠시 뒤에 계세요. 이번엔 제가 먼저 갈게요.|레 …그러마. 대신 불러 주렴. 네가 다다랐을 때.',
   before:'나 여기예요. 저 나무 아래. 제가 검을 휘두르다 넘어졌던 곳.|레 그만. 뒤꿈치가 바닥에서 뜨고 있다. …그게 내가 너한테 처음 한 말이었지.|나 뒤꿈치를 붙이니까 손이 덜 떨렸죠. …그런데 제 옆에 손자국이 하나 더 있네요.',
   after:'레 나도 넘어졌거든.|나 네?|레 겁도 없이 달려들었다가 발이 걸려서. 일어나는데 네 손이 먼저 보이더구나.|나 제가 뭘 했는데요?|레 검을 내려놓고 날 일으켜 주려고 했어. 손이 그렇게 떨리면서도.|나 …기억이 안 나요.|레 그래도 괜찮다. 내가 기억해.|나 레온.|레 응.|나 손 주세요. 여기, 나무뿌리 있어요.|레+이번에는 안 넘어지겠구나.',
   report:'레 아까는 네 손이 조금도 떨리지 않더구나.|나 아니에요. 엄청 떨렸어요.|레 그럼 나처럼 모르는 척해 주렴. 내 손도 그랬거든.'}
 ];
 const cache=new Map(),scenes=new WeakMap();
 function photo(c){
  if(typeof Image==='undefined'||!chapters[c])return;
  if(!cache.has(c)){
   const image=new Image();image.decoding='async';
   image.src='assets/story/'+chapters[c].photo+'.webp';
   cache.set(c,image);
   if(cache.size>2)cache.delete(cache.keys().next().value);
  }
  return cache.get(c);
 }
 function images(c){
  if(typeof Image==='undefined')return [];
  return [photo(c),...(window.LeafPassageProps?.images(c)||[])].filter(Boolean);
 }
 function mote(g,x,y,n,hue){
  g.fillStyle=hue;
  g.fillRect(x-n,y-1,2*n+1,3);g.fillRect(x-1,y-n,3,2*n+1);
 }
 function draw(g,s){
  const {c,room,x,y,w,time:t,phase}=s;
  const prop=window.LeafPassageProps;
  if(typeof Image==='undefined')return;
  const hue=chapters[c].tint;
  const clear=phase==='clear'||phase==='finish';
  const anchor=x+w-325;
  if(typeof cam==='number'&&(anchor<cam-180||anchor>cam+W+180))return;
  g.save();g.imageSmoothingEnabled=false;
  g.translate(Math.round(anchor),Math.round(y));
  const lift=-116+Math.round(Math.sin(t*2.2)*5);
  const glow=g.createRadialGradient(0,lift,3,0,lift,86);
  glow.addColorStop(0,hue+(clear?'d1':'70'));glow.addColorStop(1,hue+'00');
  g.fillStyle=glow;g.fillRect(-87,lift-87,174,174);
  g.globalAlpha=clear?.98:.34;
  prop?.draw(g,c,0,lift,room===3?94:74,t);
  for(let i=0;i<9;i++){
   const a=t*.73+i*2.4,r=47+i*2;
   mote(g,Math.round(Math.cos(a)*r),Math.round(lift+Math.sin(a)*r*.82),2+i%3,i%2?hue:'#fff7cc');
  }
  g.restore();
 }
 // Show the object against the actual opening location. This 16:9 card is
 // temporary and never replaces the world canvas or the character's gear.
 function paint(g,c,u){
  const d=chapters[c],image=photo(c),hue=d.tint;
  const ease=u*u*(3-2*u);
  g.save();g.imageSmoothingEnabled=false;
  g.fillStyle='#0c191e';g.fillRect(0,0,1280,720);
  if(image?.naturalWidth&&image.naturalHeight){
   const w=Math.min(image.naturalHeight*16/9,image.naturalWidth),h=w*9/16;
   const ox=Math.round((image.naturalWidth-w)*d.focus),oy=Math.round((image.naturalHeight-h)*.5);
   g.drawImage(image,ox,oy,Math.round(w),Math.round(h),0,0,1280,720);
  }
  const shade=g.createLinearGradient(0,0,0,720);
  shade.addColorStop(0,'#081922c4');shade.addColorStop(.42,'#0a202946');shade.addColorStop(.78,'#081921ce');shade.addColorStop(1,'#050e15ff');
  g.fillStyle=shade;g.fillRect(0,0,1280,720);
  const pupil=g.createRadialGradient(640,300,6,640,300,275);
  pupil.addColorStop(0,hue+'c0');pupil.addColorStop(.55,hue+'4a');pupil.addColorStop(1,hue+'00');
  g.fillStyle=pupil;g.fillRect(360,10,560,580);
  for(let i=0;i<44;i++){
   const r=120+(i*97)%232,a=i*2.4+.39*ease;
   g.globalAlpha=.52+.45*Math.cos(a*6+u*7);
   mote(g,640+Math.round(Math.cos(a)*r),302+Math.round(Math.sin(a)*r*.68),2+i%4,i%2?hue:'#ffe39e');
  }
  g.globalAlpha=1;
  window.LeafPassageProps?.draw(g,c,640,316-Math.round(ease*26),192,2.8*u);
  g.fillStyle='#060f10';g.fillRect(0,0,1280,50);g.fillRect(0,670,1280,50);
  g.globalAlpha=Math.min(1,Math.max(0,(u-.15)*5));
  g.textAlign='center';g.font='bold 33px "Malgun Gothic",system-ui,sans-serif';g.lineWidth=6;
  g.strokeStyle='#08141e';g.strokeText(d.caption,640,535);
  g.fillStyle='#fff7d5';g.fillText(d.caption,640,535);
  g.fillStyle=hue;g.fillRect(538,562,94,2);g.fillRect(648,562,94,2);mote(g,640,563,6,hue);
  g.restore();
 }
 function leave(c,key,owner){
  if(!owner)return;
  const panel=scenes.get(owner);
  if(panel&&panel.c===c&&panel.key===key){
   panel.el?.remove();scenes.delete(owner);
  }
 }
 function reveal(c,owner){
  let played=false,el,g;
  return {type:'actor',ms:2850,update(t){
   if(!owner||typeof document==='undefined')return;
   const stage=document.getElementById('leaf-scene');if(!stage)return;
   if(!el){
    el=document.createElement('canvas');el.width=1280;el.height=720;
    el.setAttribute('aria-label',chapters[c].caption);
    el.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#061418;pointer-events:none;image-rendering:pixelated;z-index:1';
    g=el.getContext('2d');if(!g){el=null;return}
    scenes.get(owner)?.el?.remove();scenes.set(owner,{el,c,key:'finish'});stage.append(el);
   }
   if(t>=.35&&!played){
    played=true;
    if(typeof leafSound!=='undefined')leafSound.play(chapters[c].sound);
   }
   el.style.opacity=String(Math.max(0,Math.min(1,6*t,(1-t)*6)));
   paint(g,c,t);
   if(t>=1)leave(c,'finish',owner);
  }};
 }
 // The room just cleared changes the next conversation. Keep this on
 // the existing room bit so old saves, skipped fights and retries agree.
 const echoes=[
  [
   "린 물이 빠지니까 돌 두 개가 꼭 밥상처럼 붙었어요.|나 한쪽씩 앉으면 딱 맞겠네요. …어, 저기 또 뭔가 떠내려와요.",
   "린 세 번째 돌에서 물길이 갈라졌어요. 이제 뜰채로 건질 수 있겠는데요?|나 손잡이부터요. 그쪽에 제가 묶어 둔 끈이 있어요.",
   "린 마지막 돌을 밟자마자 이게 제 품으로 쏙 들어왔어요.|나 그 끈, 아직 안 풀렸네요. 제가 묶었다가 못 풀어서 아저씨가 가위까지 찾으셨는데."
  ],
  [
   "피 첫 도장부터 비뚤어졌군. 손이 떨렸나?|나 종이가 저보다 먼저 움직이던데요. 잠깐만요. 밑에도 뭐가 묻었어요.",
   "피 금빛 인주가 병 자국만 쏙 피해 갔어.|나 비스듬히 보면 종이에 뭔가 눌린 게 보여요. 손톱으로 그은 걸까요?",
   "피 마지막 인장을 찍으니 종이가 반으로 접혔어. 이대로 접어 줄까?|나 잠깐만요. 접힌 자리가 닳아서 하얘요. 예전에도 몇 번이나 펼쳐 봤나 봐요."
  ],
  [
   "렌 이제 바퀴는 꼼짝도 안 하는데, 아까 그 소리 들리세요?|나 굄돌이 부딪히는 소리라면 벌써 멎었겠죠. 저 위를 좀 봐요.",
   "렌 조약돌 세 개에 마차가 이렇게 단단히 섰어요.|나 하나만 빌려주세요. 저 바위까지 얼마나 먼지 한번 던져 보게요.",
   "렌 마지막 굄돌은 제가 뺄게요. 왜 이 돌만 쏙 들어가 있지?|나 이쪽이 납작해서 그래요. 저 밑에선 돌을 주울 때 꼭 이런 것만 골랐어요."
  ],
  [
   "에 내가 구령을 쉬었는데도 둘이 정확히 돌아섰구나.|나 앞사람 머리가 움직이는 게 보이더라고요. 그런데 저 투구, 자꾸 한쪽으로 기울어요.",
   "에 맨 끝 녀석만 제자리에 남았군. 교대 소리를 못 들었나?|나 소리가 날 때마다 고개는 돌렸어요. 창을 잡은 손이 그대로예요.",
   "에 빈자리마다 네가 멈춰 서 주니까 저 녀석도 한 발 물러났어.|나 대장님, 이제 불러 주세요. 제가 여기 서 있을게요."
  ],
  [
   "가 걸쇠 두 개 풀었을 뿐인데 내 모자에서 물이 줄줄 새네.|나 그 물, 저쪽 모종밭으로 떨어지고 있어요. 뿌리가 움직여요!",
   "가 마지막 걸쇠를 오래 눌러 준 덕에 햇살이 땅까지 닿았네.|나 여기 발자국만 한 자리 좀 보세요. 꽃대가 몇 개나 있지?",
   "가 지붕은 이만큼만 열어 두세. 바람이 들면 어린 건 다칠 수 있어.|나 그럼 제가 바람 오는 쪽에 앉을게요. 어디를 보면 돼요?"
  ],
  [
   "레 네가 발을 빼니 뒤에 남은 자국도 멈췄다.|나 그런데 제 발소리가 한 번 더 났어요. 레온도 들으셨어요?",
   "나 이번엔 뒤에 남은 발소리를 기다리지 않았어요.|레 그래. 바로 내 옆을 지나가더구나. 그날은 내가 따라잡지 못할 만큼 빨랐지.",
   "나 레온! 다 왔어요. 제가 밟은 자리는 이제 괜찮아요.|레 그래, 들린다. 네가 불러 주니까 어디로 가야 할지 알겠구나."
  ]
 ];
 function echo(c,name,mask){
  const i=['room2','room3','finish'].indexOf(name);
  if(i<0||!Number.isInteger(mask)||mask<1||mask>7||!(mask&(1<<i)))return;
  return echoes[c]?.[i];
 }
 function steps(c,key,hero){
  const d=chapters[c];if(!d)return [];
  const talk=text=>({type:'dialogue',lines:LastLeaf.lines(text)});
  if(key==='finish'){
   images(c);
   return [talk(d.before),reveal(c,hero),talk(d.after)];
  }
  return ['brief','room1','room2','room3','report'].includes(key)?[talk(d[key])]:[];
 }
 return Object.freeze({chapters,steps,echo,images,draw,leave,paint});
})();
