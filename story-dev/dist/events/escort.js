'use strict';
// A joint walk. Neither track, reward ledger nor input history is shared
// with the investigation required by the main quest.
window.LeafEscort=(()=>{
 const scenes=[
  [
    {
      "title": "두 손에 뜬 물",
      "begin": "린 마른 수문에 물소리가 나요. 두 손으로 물을 뜰 때 나는 소리요.|나 저기 아이가 있어요. 저 물길 건너편이요.|린 저쪽은 기록에만 남은 옛 둑인데… 저 애가 아까부터 같은 돌 앞을 맴돌아요.",
      "end": "나 제가 이쪽 둑을 따라가니까 저 애도 돌을 지나왔어요.|린 저런, 손가락 사이로 물이 다 새겠어요.|나*손안에서 뭔가 팔딱거렸어요!"
    },
    {
      "title": "돌 밑의 그늘",
      "begin": "나 송사리예요. 저 애가 물에 놓아주려고 들고 가나 봐요.|린 수문 밑까진 한참이에요. 그전에 물이 다 샐 텐데.|나 이쪽 돌 밑엔 아직 물이 좀 고여 있어요. 저쪽에도 있을까요?",
      "end": "린 아이가 모은 손을 담갔어요. 한숨 돌리겠네요.|나 그런데 물고기는 안 나가요. 손바닥 그늘 밑에 가만히 있어요."
    },
    {
      "title": "길어진 그림자",
      "begin": "린 양쪽 둑 끝에 강으로 나가는 문이 하나씩 있어요. 그런데 물 위에 그늘이 하나도 없네요.|나 제가 팔을 길게 뻗어 볼게요. 제 그림자가 저쪽 물에 닿나 봐 주세요.|린 닿아요! 아이 손등 바로 옆까지요.",
      "end": "나 저도 나왔어요. 아이는요?|린 건너편 문을 지났어요. 송사리도 모험가님 팔 밑으로 쏙 빠져나갔고요.|나+이제 팔 내려도 되겠네요.|린 잠시만요. 한 마리 더 와요."
    }
  ],
  [
    {
      "title": "책 귀퉁이의 꼬리",
      "begin": "피 기록의 서고에 쥐가 들었나 봐. 책장이 저절로 넘어가는군.|나 펼친 책 위에 길이 두 줄 있어요. 옆길에 있는 꼬마가 자꾸 첫 장으로 돌아가요.|피 책장 끝을 좀 보게. 웬 까만 꼬리가 살랑거리는데?",
      "end": "나 제가 한 걸음 떼면 종이가 한 장 넘어가요. 아이도 다음 장으로 왔어요.|피 쥐가 아니군. 수염이 양쪽에 세 가닥씩 난 고양이야.|나 아이 손에 까만 잉크가 잔뜩 묻었네요."
    },
    {
      "title": "수염 세 가닥",
      "begin": "피 아하. 장마다 고양이를 조금씩 다르게 그려 놨어. 책장을 넘기면 뛰어가는 것처럼 보이게.|나 저도 어릴 때 해 봤어요. 잉크가 마르기도 전에 넘겨 보다가 그만…|피 …잠깐, 우리 고양이 목이 어디 갔지?",
      "end": "나 여기서 두 장이 붙었어요. 제가 모서리를 잡았더니 아이가 살살 떼어 냈어요.|피 목은 찾았는데, 뒤로 갈수록 이 녀석이 납작해지는군.|나 앞쪽에 쥐구멍이라도 있나 봐요."
    },
    {
      "title": "책을 덮기 전에",
      "begin": "피 길 끝에 그려 놓은 문이 두 개야. 한쪽은 자네 길에, 한쪽은 저 애 길에.|나 그런데 고양이가 들어갈 문은 안 그렸네요.|피 펜을 좀 찾아야겠어. 이럴 때 쓰라고 자투리 종이를 끼워 뒀는데.",
      "end": "나 저도 아이도 문밖으로 나왔어요. 고양이는… 아, 저기 꼬리!|피+문 밑으로 기어들어갔군. 어쩐지 갈수록 납작해지더라니.|나 잠깐만요. 아직 꼬리가 다 안 들어갔어요. 책은 조금 이따 덮어 주세요."
    }
  ],
  [
    {
      "title": "따뜻한 주머니",
      "begin": "렌*저 굽이에 있는 아이 좀 보세요. 같은 나무를 벌써 네 번이나 지나갔어요.|나 저 애가 산길 기록에 갇혔나 봐요. 이쪽 길에서 나란히 걸어 볼게요.|렌 잠깐만요. 이거 하나 주머니에 넣고 가세요. 뜨거우니까 조심하시고요.",
      "end": "나 군밤이네요. 렌 씨는 손 시릴 때마다 이걸 주머니에 넣으세요?|렌 아뇨. 식기 전에 다 먹죠. 그런데 저 아이도 주머니에서 뭘 꺼냈는데요?|나 저랑 똑같은 걸 들고 있어요. 앗, 떨어뜨렸다!"
    },
    {
      "title": "밤 한 알이 구르면",
      "begin": "렌 밤이 나무를 한 바퀴 돌아서 또 그 애 발치로 왔어요.|나 아이가 저더러 굴려 보래요. 두 손으로 이렇게 시늉을 해요.|렌 그럼 제일 동그란 걸 드릴걸. 그건 한쪽이 납작해요.",
      "end": "나 제 건 나무 옆에서 옆구리로 턱 쓰러졌어요. 그런데 저 애가 막 웃어요.|렌 거기 솔잎 밑 좀 보세요. 오솔길이 하나 더 있어요!|나 저쪽에서도 솔잎을 걷어 내고 있어요. 우리가 가려던 내리막이 여기 있었네요."
    },
    {
      "title": "껍질을 벗길 때",
      "begin": "렌 내리막 끝에 돌기둥 보이죠? 그 사이로 빠져나오시면 돼요.|나 아이 쪽에도 있네요. 그런데 저 애, 아직도 밤을 못 까고 있어요.|렌 금 간 쪽을 엄지로 꾹 누르면 쩍 벌어져요. 좀 보여 주시겠어요?",
      "end": "나 둘 다 고개를 빠져나왔어요. 저 애가 알맹이를 보란 듯이 번쩍 들던데요.|렌+그래요? 모험가님 건 잘 까지던가요?|나 그게… 안 돼서요. 중간부터는 제가 저 애 하는 걸 보고 따라 했어요."
    }
  ],
  [
    {
      "title": "왕의 방에 그은 줄",
      "begin": "에*왕의 빈 방 한가운데에 길이 둘이군. 어제 본 기록에는 융단 하나뿐이었는데.|나 저쪽에 쪼그리고 앉은 아이 보이세요? 바닥에 뭐라고 쓰다가 자꾸 지워요.|에 내 쪽에선 기둥에 가려 안 보인다. 네가 옆으로 좀 가 보겠니?",
      "end": "나 숫자를 썼어요. 네모 칸마다 하나씩요. 그런데 이쪽 줄에만 칸이 하나 비었네요.|에 왕좌 바로 앞에 있는 칸이냐?|나 네. …대장님은 여기가 안 보이신다면서요?"
    },
    {
      "title": "여덟 칸째",
      "begin": "에 거기서 사방치기를 하다가 왕좌 밑으로 돌을 날려 먹은 적이 있거든.|나+대장님이요?|에 그땐 나도 저만했다. 녀석이 네 몫으로 빈칸을 남겨 뒀나 보군.",
      "end": "나 제가 빈칸에 돌을 놨더니 아이가 한 발로 껑충 넘어갔어요. 그런데 제 쪽은…|에 그 녀석이 어디에 돌을 놓았지?|나 제일 멀리요. 여덟 칸째요. 만만치 않은데요."
    },
    {
      "title": "왕좌 밑의 돌",
      "begin": "에 여덟째 칸 옆에 비밀 통로가 있다.|나 거기로 빠져나가도 돼요?|에 생쥐만 하면 되겠지. 왕좌 밑을 한번 더듬어 봐라. 내 돌도 그리 굴러갔거든.",
      "end": "나 둘 다 마지막 금을 넘었어요! 저 애는 옆문으로 나갔고요. 여기, 대장님 돌도요.|에 내 거 맞군. 뒷면에 꼬박꼬박 글씨까지 새겨 뒀으니.|나 성문대장 에다. …그때부터 대장님이셨어요?|에+그래. 날 이기겠다고 옆집 녀석은 제 돌에 왕이라고 새겼더군."
    }
  ],
  [
    {
      "title": "복도 끝의 짐승",
      "begin": "가 불 꺼진 회랑 끝에 짐승이 웅크리고 있네. 어째 아까부터 저만큼 떨어져서 우리를 따라오지?|나 벽에 그림자만 있어요. 그 옆에 웬 아이가 꼼짝도 안 하고 서 있고요.|가 저긴 옛집을 기록해 둔 쪽인데. 자네 있는 쪽으로 넘어올 수가 없겠구먼.",
      "end": "나 제가 나란히 걸으니까 아이도 따라왔어요. 저 짐승은 또 저만큼 커졌고요.|가 한쪽 귀가 접혔군. 어이, 자네 소맷자락 좀 걷어 보겠나?"
    },
    {
      "title": "귀가 접힌 까닭",
      "begin": "나 어? 귀가 섰어요.|가 창틈으로 들어온 달빛에 자네 손이 비친 걸세. 엄지를 한번 까딱해 봐.|나+꼬리가 움직여요! 저 애도 봤나 봐요. 두 손을 포개고 있어요.",
      "end": "가 자네 강아지한테 친구가 생겼구먼. 저건 토낀가?|나 토끼 귀가 길어졌다 짧아졌다 해요. 아이가 까치발을 들었다 내려놨다 할 때마다요.|가 허허. 저렇게 키가 작은데 창을 너무 높이 냈어."
    },
    {
      "title": "낮은 창 하나",
      "begin": "가 출구까지 창이 하나 더 있는데 창턱이 또 높네. 저 손이 닿으려나.|나 가람 어르신, 방패 뒷면이 이렇게 반짝여요? 잠깐만 빌릴게요.|가 그래. 이왕이면 저 애 무릎쯤까지 달빛을 내려 주게.",
      "end": "나 저쪽 문으로 토끼가 먼저 나가고 아이가 나갔어요. 전 강아지랑 이쪽으로 나왔고요.|가 방패에 작은 코 자국이 하나 남았네.|나 제 거예요. 두 손으로 토끼를 만들려니까 얼굴로 방패를 받쳐야 해서요.|가+허허, 그러다 코까지 납작해지겠네!"
    }
  ],
  [
    {
      "title": "닳아 버린 잎맥",
      "begin": "레 첫 잎의 다리에 아이 하나가 서 있구나. 발밑에 잎맥이 저리 닳도록 오갔어.|나*저쪽 기록에서 나오지 못하나 봐요. 제가 이 길에서 보이긴 할까요?|레 네가 손을 들자마자 저 애도 들었단다. 나란히 가 보렴.",
      "end": "나 아이가 제 옆까지 왔어요. 그런데 왜 자꾸 가다가 말고 돌아서는 걸까요?|레 저 뒤를 한 번씩 보는구나. 두고 온 게 있을까?"
    },
    {
      "title": "뒤를 보는 버릇",
      "begin": "나 저도 저러고 걸었어요. 심부름 갈 때마다요.|레 뒤에 뭐가 있었니?|나 엘리나 아주머니요. 모퉁이를 돌고도 아직 서 계신지 꼭 한 번 더 내다봤어요.",
      "end": "레 너희가 번갈아 돌아보더니 방금은 둘 다 멈추더구나.|나 네. 그랬더니 눈이 딱 마주쳤어요. 제가 멈춘 줄 알고 돌아봤나 봐요.|레 너도 그 애가 잘 오나 보려고 돌아봤니?|나 …네. 어쩐지 저도 자꾸 발이 안 떨어지더라고요."
    },
    {
      "title": "둘이서 배웅하는 법",
      "begin": "나 저 끝에서 길이 갈라져요. 저 애도 저도 이젠 집으로 가야 하는데.|레 그럼 어떻게 해야 둘 다 모퉁이를 돌 수 있을까?|나 손을 내리지 말고 가 볼래요. 돌아볼 때마다 제가 인사하고 있게요.",
      "end": "레 둘 다 건넜구나. 저쪽 문으로 작은 손이 쏙 들어가는 걸 봤다.|나 저도 이쪽 문을 나서면서 봤어요. 마지막까지 팔을 어찌나 크게 흔들던지.|레 팔이 다 아팠겠구나.|나+그래서 중간에 바꿨어요. 저도요, 그 애도요."
    }
  ]
];
 const boards=[
  [
    [
      "...####.G#..###.......#....S.......",
      "...#.#..G.....#...#....#......#...S"
    ],
    [
      "##..#G##..#........##........S..#.#",
      "......#....#G.....#####....#.S...##"
    ],
    [
      "#####..#..#.G....##..S#.#...#......",
      "..#....G#...##...#.#...#..#....#.S."
    ]
  ],
  [
    [
      "..#...G.....#...#..#.S.#.#...####..",
      ".G.............#...........#...#.S#"
    ],
    [
      "#..#..#G..#...#.##.....#...S.......",
      ".G..#.##...#.#.........##.#.###..S#"
    ],
    [
      "......G....#......#.....#....S..###",
      "###..#.####..G.#.......#.#..S......"
    ]
  ],
  [
    [
      ".#.#o##.G...##..#..##..#....##....S",
      "........G......#......o..........S."
    ],
    [
      "...#...G.###.............#.So#.#..#",
      "##...##.#...G.....#.###...#.S...o.."
    ],
    [
      "............#G#...##.S....#..#.o##.",
      ".G##o....###......#.##.....S#....#."
    ]
  ],
  [
    [
      "###...G##.#....#..#..S...X......o##",
      ".#...##...o#G#....#..S....X.##....#"
    ],
    [
      "#G..##.##..X..#.#.#....###.S....o.#",
      "##.#.G.#...#..#o...X...#.##.S...#.."
    ],
    [
      "#..#o...G##.....#..#...####.#.X..S.",
      "..##..G#..o#..#...#..#...X...S#.#.."
    ]
  ],
  [
    [
      "#.##..#~G#.........#.~#~....#~.~..S",
      "...#..G.#..~#.#.##.~...~.~.~.S##.#."
    ],
    [
      "~~~#.~G.#....~#..##..S~#......#...#",
      "G.###.~...#..~.#~~.#..~....S....~##"
    ],
    [
      ".~..#~~..~##.G~..#..#.#..~.#S.~####",
      "G#..~~.~.#...~.#...#~..#...~.~...#S"
    ]
  ],
  [
    [
      ".....G.##~###~..~####S#.####~...o~#",
      "#..~.G...~#......~.#..~.....S.~..#o"
    ],
    [
      "~G.~..#.##~.~#..~##..##.##~S..o#...",
      "~.....~G.#.o...~~~#..###..#.####.~S"
    ],
    [
      "..o.~~G#.#....~##.#~.S..##.~....~.~",
      ".~.~#.#o##~.G~####.~#S~##~##.....##"
    ]
  ]
];
 const directions={left:-1,right:1,up:-7,down:7};
 const signs={left:'←',right:'→',up:'↑',down:'↓'};
 const start=pair=>({step:0,a:pair[0].indexOf('S'),b:pair[1].indexOf('S'),items:0});
 const done=(pair,s)=>pair[0][s.a]==='G'&&pair[1][s.b]==='G'&&s.items===(pair[0].includes('o')?3:0);
 const stamp=s=>s.a+35*(s.b+35*s.items);
 const mirror=c=>c===1||c===5;
 function advance(board,x,d,locked){
  for(;;){
   const n=x+d;
   if(n<0||n>=35||Math.abs(n%7-x%7)>1||board[n]==='#'||locked&&board[n]==='X')return x;
   x=n;if(board[x]!=='~')return x;
  }
 }
 function walk(pair,c,s,key){
  const d=directions[key],a=advance(pair[0],s.a,d,!(s.items&2));
  const b=advance(pair[1],s.b,mirror(c)&&Math.abs(d)===1?-d:d,!(s.items&1));
  return {step:0,a,b,items:s.items|(pair[0][a]==='o'?1:0)|(pair[1][b]==='o'?2:0)};
 }
 // Index all reachable state pairs once. Work back from the two exits so a
 // hint on an arbitrary saved position means exactly one valid next step.
 function index(pair,c){
  const first=start(pair),pending=[first],seen=new Set([stamp(first)]),rev=new Map(),order=[],next=new Map();
  for(let i=0;i<pending.length;i++){
   const s=pending[i],before=stamp(s);
   if(done(pair,s)){order.push(before);next.set(before,null);continue}
   for(const key of Object.keys(directions)){
    const t=walk(pair,c,s,key),id=stamp(t);
    if(id===before)continue;
    if(!seen.has(id)){seen.add(id);pending.push(t)}
    if(!rev.has(id))rev.set(id,[]);
    rev.get(id).push([before,key]);
   }
  }
  for(let i=0;i<order.length;i++)for(const [p,key] of rev.get(order[i])||[]){
   if(!next.has(p)){next.set(p,key);order.push(p)}
  }
  return {next,size:seen.size};
 }

 const rules=[
  '방향키로 둘을 함께 움직여요. 한쪽이 벽에 닿으면 다른 쪽만 움직여요.',
  '아이의 좌우가 반대예요. 위아래는 같은 방향으로 움직여요.',
  '두 길의 등불을 하나씩 챙긴 뒤 양쪽 문에 함께 서세요.',
  '등불을 켜면 건너편 빗장이 열려요. 두 등불을 켜고 문으로 가세요.',
  '푸른 얼음 위에서는 벽이나 마른 바닥까지 미끄러져요.',
  '아이의 좌우가 반대예요. 얼음을 타고 두 등불을 챙겨 문으로 가세요.'
 ];
 let last;
 function book(pair,c){
  if(last?.pair!==pair)last={pair,...index(pair,c)};
  return last;
 }
 function valid(c,k,s){
  const pair=boards[c]?.[k];
  return !!(pair&&s?.step===0&&[s.a,s.b,s.items].every(Number.isInteger)&&
   s.a>=0&&s.a<35&&s.b>=0&&s.b<35&&s.items>=0&&s.items<4&&book(pair,c).next.has(stamp(s)));
 }
 function scene(c,k){
  const pair=boards[c][k],t=scenes[c][k];
  function hint(s){
   const key=book(pair,c).next.get(stamp(s));
   if(!key)return '두 사람이 모두 도착했어요.';
   const u=walk(pair,c,s,key);
   return '다음 한 걸음   '+signs[key]+'   ·   '+(u.a===s.a?'아이만 움직여요.':u.b===s.b?'나만 움직여요.':mirror(c)&&directions[key]**2===1?'서로 반대 방향으로 가요.':'같이 움직여요.');
  }
  return {title:'두 길, 한 걸음  ·  '+(k+1)+'/3  '+t.title,goals:['둘 다 문에 서기'],initial:()=>start(pair),
   start:'두 문에 함께 서면 통과해요. 막히면 H로 한 걸음씩 확인하세요.',help:()=>rules[c],hint,
   doneTitle:'두 사람 모두 도착',useLabel:'남은 거리',status:()=> '둘 다 문에 서기',
   movementNote:s=>pair[0][s.a]==='G'||pair[1][s.b]==='G'?
    '한쪽이 문에 있어요. 막힌 방향을 이용해 다른 한쪽만 움직일 수 있어요.':'H로 다음 한 걸음을 확인하거나 Backspace로 되돌릴 수 있어요.',
   act(s,cmd){
    if(cmd==='use'){
     const route=book(pair,c).next;
     let from=s,steps=0;
     while(route.get(stamp(from))&&steps<route.size){
      from=walk(pair,c,from,route.get(stamp(from)));steps++;
     }
     return {note:'둘이 함께 문에 도착하려면 지금 자리에서 최소 '+steps+'걸음이 필요해요.'};
    }
    if(!Object.hasOwn(directions,cmd))return {note:hint(s)};
    const u=walk(pair,c,s,cmd),lit=s.items!==u.items;
    if(stamp(u)===stamp(s))return {note:'양쪽 길이 막혀 있어요. '+hint(s),fx:'bad'};
    Object.assign(s,u);
    if(done(pair,s))return {won:true,fx:'good',note:'발소리가 한 번에 멎었어요.'};
    if(lit)return {note:c===3?'건너편 빗장이 풀렸어요.':u.items===3?'두 등불이 모두 켜졌어요.':'건너편 등불도 챙겨요.',fx:'good'};
    return {fx:'move'};
   },
   draw(g,s,env){LeafEscortArt.draw(g,c,pair,s,env,mirror(c))},
   click(s,x,y){return LeafEscortArt.click(x,y,s,mirror(c))}
  };
 }
 // Only accept a complete ledger. An unknown format must never re-open a
 // claimed walk. A damaged *position* can be replayed without touching it.
 function progress(a){
  if(!a||a.step<3||a.step>6||!Number.isInteger(a.step))return -1;
  const r=a.escort;
  if(r==null)return 0;
  return r.v===1&&Number.isInteger(r.i)&&r.i>=0&&r.i<=3&&Array.isArray(r.paid)&&r.paid.length===r.i&&
   r.paid.every(x=>Number.isSafeInteger(x)&&x>=0)?r.i:-1;
 }
 const reward=c=>Math.round(xpToNextLevel(33+5*c)*.2);
 const open=k=>k>=0&&k<3;
 function tip(c,a){
  const k=progress(a);
  if(!open(k)||!scenes[c])return '';
  return '두 길, 한 걸음 '+(k+1)+'/3 · '+scenes[c][k].title;
 }
 const locations=new WeakMap();
 function marker(map){
  const f=map?.finale,c=f?.chapter;
  if(!p.secondJob||f?.stage!==3||f.grove||f.twins||f.passage||!scenes[c])return;
  const label=tip(c,p.story?.journal?.finale?.books?.[c]);
  if(!label)return;
  let x=locations.get(map);
  if(x==null){
   const objects=[...(window.LeafRoads?.gatherNodes?.(map)||[]),...(map.fieldLinks||[]),...(map.npcs||[])];
   x=[850,900,800,950,750,1000,1050,1100,1150,1200].find(v=>objects.every(o=>Math.abs(o.x-v)>190)&&
    !map.traversal?.climbs?.some(l=>Math.abs(l.x-v)<78));
   if(x==null)return;
   locations.set(map,x);
  }
  return {x,y:GROUND,label};
 }
 const near=m=>Math.abs(p.x-m.x)<=94&&Math.abs(p.y-m.y)<20;
 function draw(g,t,map){
  const m=marker(map);if(!m)return;
  LeafEscortArt.signal(g,m.x,m.y,t,p.x<m.x?-1:1);
  const close=near(m);
  Story.npcName(g,close?m.label+'  '+Story.control('talk'):'기록 속 아이',m.x,m.y-(close?172:120));
 }
 const line=text=>[{type:'dialogue',lines:LastLeaf.lines(text)}];
 let busy=false;
 function talk(play,backdrop){
  const m=marker(MAPS[p.map]);
  if(!m||!near(m)||!window.LeafEpisodes||!window.LeafEscortArt||LeafEpisodes.active()||p.hp<=0)return false;
  if(!busy)void run(play,backdrop);
  return true;
 }
 async function run(play,backdrop){
  const owner=p,slot=activeCharacterSlot,area=p.map,c=MAPS[area].finale.chapter;
  const journal=p.story.journal.finale,a=journal.books[c],k=progress(a);
  if(!open(k))return;
  const t=scenes[c][k],pair=boards[c][k];
  let r=a.escort;
  const live=()=>started&&p===owner&&slot===activeCharacterSlot&&p.map===area&&p.hp>0&&!window.leafLoading&&
   p.story?.journal?.finale===journal&&journal.books[c]===a&&a.escort===r&&progress(a)===k;
  if(!live())return;
  busy=true;
  try{
   if(!r?.episode){
    const ok=await play(line(t.begin),()=>{
     if(live())a.escort=r={v:1,i:k,paid:r?.paid||[],episode:{}};
    });
    if(!ok||!live()||!r?.episode)return;
   }
   const prev=r.episode;
   if(!valid(c,k,prev.state)||!!prev.won!==done(pair,prev.state))r.episode={};
   const mark=r.episode,check=()=>live()&&r.episode===mark;
   const field={scene:scene(c,k),area:LastLeaf.rows[c].places[3]+' · 기록 속 아이',
    reward:'계속을 누르면 아이의 이야기가 이어져요.',icon:g=>LeafEscortArt.badge(g,c),
    draw:g=>{
     if(!backdrop?.naturalWidth)return;
     const w=backdrop.naturalWidth,h=backdrop.naturalHeight,z=Math.max(960/w,376/h);
     g.drawImage(backdrop,(960-w*z)/2,(376-h*z)/2,w*z,h*z);
    }};
   const arrived=await LeafEpisodes.open(c,{episode:mark},check,null,field);
   if(!check())return;
   if(!arrived||!mark.won||!valid(c,k,mark.state)||!done(pair,mark.state)){
    msg('기록 속 아이에게 돌아오면 이어서 걸을 수 있어요.');return;
   }
   await play(line(t.end),()=>{
    if(!check())return;
    const amount=p.level<60?reward(c):0;
    const shown=p.level===59?Math.min(amount,Math.max(0,xpToNextLevel(59)-(p.xp||0))):amount;
    a.escort={v:1,i:k+1,paid:[...r.paid,amount]};
    if(amount)gainXP(amount);
    msg('두 길, 한 걸음 '+(k+1)+'/3'+(shown?'  +'+shown+' EXP':'')+(k<2?' · 다시 말을 걸어 이어가기':' · 마지막 배웅'));
   });
  }finally{
   busy=false;
   if(p===owner&&slot===activeCharacterSlot&&p.map===area&&typeof immune==='number')immune=Math.max(immune,1.2);
  }
 }
 return Object.freeze({talk,draw,marker,tip,reward,scene,valid,finished:a=>progress(a)===3});
})();
