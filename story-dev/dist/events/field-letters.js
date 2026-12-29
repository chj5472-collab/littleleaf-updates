'use strict';
// The resident owns the errand and the reward. A desk only changes its
// own checkpoint under that chapter's book. Each ledge works in any order.
window.LeafFieldLetters=(()=>{
 const rows=[
  {name:'물에 젖은 주소',action:'길 그림 맞추기',goal:'강가에서 대문까지 모든 길을 이어요.',
   offer:'물에 젖어서 길이 토막토막 났을 거예요. 물결 쪽이 출발점이에요. 대문을 찾으시면, 옆에 누가 서 있는지 봐 주세요.',
   thanks:['그림 속 사람 손이 지붕보다 훨씬 커요.','동생이 멀리서도 저를 알아보라고 늘 손을 쫙 펴고 기다리거든요.','아, 손에 작은 점 하나 보이세요? 어릴 때 데인 자리예요. 저걸 어떻게 기억했대.'],
   notes:['강가에 장화를 벗어 놓은 아이가 보인다.','모퉁이를 돌자 파란 지붕이 나타났다.','대문 앞에서 손을 크게 흔드는 사람이 있다.']},
  {name:'종이등에 불을',action:'유리등 밝히기',goal:'줄에 매달린 등을 전부 켜세요.',
   offer:'유리등 세 줄이 같은 심지로 묶여 있네. 하나를 당기면 양옆 등까지 불이 켜지거나 꺼져. 등 밑의 고리를 잘 봐.',
   thanks:['골목 끝에 빈 의자가 있었어요. 누군가 등잔 심지랑 바늘도 놓고 갔고요.','내 자리야. 일 마치고 집에 갈 땐 등불을 하나씩 끄곤 했는데, 누가 늘 마지막 등을 켜 두더군.','오늘은 내가 켜 두고 가야겠어.'],
   notes:['물웅덩이에 등불이 한 줄 늘어섰다.','건너편 집에서 창문을 열고 손을 흔든다.','골목 끝 의자 위에 작은 바느질 통이 보인다.']},
  {name:'뒤처진 짐마차',action:'바퀴 자국 대조',goal:'세 바퀴의 빠진 살을 위쪽 화살표에 맞추세요.',
   offer:'아버지는 부러진 바퀴살 자리에 헝겊을 감아요. 자국을 위쪽에 맞춰 보세요. 왼쪽 바퀴를 돌리면 바로 오른쪽 것도 같이 돌아가요.',
   thanks:['여기요. 같은 자리가 세 번씩 비어 있었어요. 마지막 자국은 내리막을 향해 있고요.','그럼 아버지가 저 앞에 계신 거예요? 아, 저기 짐칸에 매달린 게 제 목도리예요!','이쪽에서도 흔들어야겠어요. 제 소매 좀 보세요. 그 목도리랑 같은 털실로 기워 주셨거든요.'],
   notes:['진흙에 찍힌 무늬 중 하나가 비어 있다.','끊긴 자국 곁에 헝겊 한 올이 걸렸다.','내리막 너머에서 마차 종이 짧게 울렸다.']},
  {name:'마지막 당번',action:'인식표 짝 찾기',goal:'같은 문장이 새겨진 인식표를 두 개씩 찾으세요.',
   offer:'초병들은 같은 표를 둘씩 만들어요. 하나는 목에 걸고 하나는 당직실에 두죠. 짝을 찾으면 뒷면에 새긴 이름을 읽을 수 있어요.',
   thanks:['이름 아래에 작은 그림이 하나씩 있었어요. 아이 손 같은 것도 있고요.','아침 당번이 누군지 아이들도 한눈에 알 수 있게 그려 뒀대요. 글자를 못 읽는 동생이 있다면서.','그림도 옮겨 적을게요. 그 아이가 알아볼 수 있게요.'],
   notes:['동이 틀 때까지 남았던 첫 초병의 이름을 옮겼다.','작은 물고기 문장 아래 같은 성이 두 번 보인다.','손자국이 찍힌 표를 마지막 줄에 놓았다.']},
  {name:'겨울에 여는 찻집',action:'열매 서리 녹이기',goal:'온기를 눈금에 맞춰 서리만 녹이세요.',
   offer:'손으로 따면 열매까지 얼음처럼 부서져. 가지 아래에 화로를 놓고, 딱 얼음이 말랑해질 만큼만 덥혀 줘.',
   thanks:['첫 열매는 아이 주먹만 하더니 마지막 건 손톱만 하더라고요.','작은 게 제일 향이 진해. 자, 네 잔에 그걸 넣어 놨어.','마시고 나서 씨앗은 심어 보렴. 누가 알아? 나중엔 네가 끓여 줄지.'],
   notes:['서리가 얇게 갈라지며 첫 열매가 손에 떨어졌다.','따뜻한 김 사이로 보랏빛 열매가 드러났다.','작은 열매 하나에 온 숲의 향이 들었다.']},
  {name:'내일로 보낸 편지',action:'편지의 길 돌리기',goal:'잎 도장을 지나 편지를 금빛 우편함에 넣으세요.',
   offer:'바람이 불면 편지는 벽에 닿을 때까지 날아가네. 새 잎으로 소인을 찍어야 오늘을 벗어날 수 있을 거야.',
   thanks:['마지막 편지가 사라지기 전에 겉봉이 보였어요. 받는 사람 칸이 비어 있었어요.','받을 이가 너무 많아 다 쓰지 못했지. 첫 장에다 이렇게 썼네. 먼저 읽은 사람이 옆 사람에게 전해 주게.','날짜도 한번 보게. 내일이야. 내가 내일 날짜를 다 써 보는구먼.'],
   notes:['잎이 편지에 닿자 아침을 가리키던 바늘이 움직였다.','편지가 어두운 가지 사이를 지나 저녁으로 날아갔다.','편지함의 날짜가 내일로 넘어갔다.']}
 ];
 const arrows=['up','right','down','left'],glyph=['↑','→','↓','←'];
 const dx=[0,1,0,-1],dy=[-1,0,1,0];
 const wrap=(n,size)=>(n%size+size)%size;
 const range=n=>Array.from({length:n},(_,i)=>i);
 const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
 const note=(note,fx='move')=>({note,fx});
 const miss=msg=>note(msg,'bad');
 const win=(c,k)=>({won:true,note:rows[c].notes[k],fx:'chime'});
 const point=(s,cmd,w,h)=>{
  const d=arrows.indexOf(cmd);
  if(d>=0)s.i=wrap(s.i%w+dx[d],w)+w*wrap(Math.floor(s.i/w)+dy[d],h);
 };
 // Search the tiny state space so hints recover after an arbitrary move.
 function route(initial,edges,won){
  const id=s=>JSON.stringify(s),visited=new Set([id(initial)]),queue=[[initial,[]]];
  for(let n=0;n<queue.length;n++){
   const [state,path]=queue[n];if(won(state))return path;
   for(const [key,next] of edges(state)){
    if(!visited.has(id(next))){visited.add(id(next));queue.push([next,[...path,key]])}
   }
  }
  return null;
 }
 const paths=[[0,1,2,5,4,3,6,7,8],[6,3,0,1,4,7,8,5,2],[0,3,6,7,4,1,2,5,8]];
 const turns=[[0,1,0,2,0,0,1,1,0],[1,2,3,0,1,0,2,1,0],[3,1,2,1,0,1,1,2,3]];
 const dirs=(k,i)=>{
  const a=paths[k],j=a.indexOf(i),dir=n=>({1:1,3:2,'-1':3,'-3':0})[n-i];
  return [j?dir(a[j-1]):3,j<8?dir(a[j+1]):1];
 };
 const period=(k,i)=>Math.abs(dirs(k,i)[0]-dirs(k,i)[1])===2?2:4;
 const lampCount=k=>4+k;
 const flip=(b,i,n)=>b^((1<<i)|(i?1<<(i-1):0)|(i<n-1?1<<(i+1):0));
 const lampSolve=(k,b)=>route(b,x=>range(lampCount(k)).map(i=>[i,flip(x,i,lampCount(k))]),x=>!x);
 const rims=[[1,2,0],[5,1,2],[4,6,3]];
 const tags=[[0,1,2,1,0,2],[3,1,0,2,2,0,3,1],[4,0,2,1,0,3,4,3,2,1]];
 const signs=['초승달','물고기','단풍잎','별','손바닥'];
 const stove=[[4,3,-2,5],[5,3,-2,14],[7,4,-3,13]];
 const heatPath=(k,t)=>route(t,x=>stove[k].slice(0,3).map((d,i)=>[i,x+d]).filter(([i,v])=>v>=0&&v<=16),x=>x===stove[k][3]);
 const woods=[
  ['S...','.#.#','...L','B...'],
  ['.S.#.','..#..','L...#','.#..B'],
  ['..#..B','.#....','..L.#.','S...#.','..#...']
 ];
 const find=(k,ch)=>woods[k].join('').indexOf(ch);
 function slide(k,x,d){
  const a=woods[k],w=a[0].length;
  let at=x.i,stamp=x.stamp;
  for(;;){
   const row=Math.floor(at/w)+dy[d],col=at%w+dx[d],next=a[row]?.[col];
   if(!next||next==='#')break;
   at=w*row+col;
   if(next==='L')stamp=true;
   if(next==='B'&&stamp)break;
  }
  return {i:at,stamp};
 }
 const sent=(k,x)=>x.stamp&&x.i===find(k,'B');
 const mailPath=(k,s)=>route({i:s.i,stamp:s.stamp},x=>range(4).map(d=>[d,slide(k,x,d)]),x=>sent(k,x));
 function initial(c,k){
  const s={step:0,i:0};
  switch(c){
   case 0:s.turn=turns[k].map((v,i)=>v%period(k,i));break;
   case 1:s.dark=[[0,3],[1,2,4],[0,1,2,5]][k].reduce((b,i)=>flip(b,i,lampCount(k)),0);break;
   case 2:s.rims=rims[k].slice();break;
   case 3:s.first=-1;s.opened=[];s.seen=0;s.last=[];break;
   case 4:s.heat=0;break;
   case 5:s.i=find(k,'S');s.stamp=false;break;
  }
  return s;
 }

 const sizes=[3,1,3,1,3,1];
 function act(c,k,s,cmd){
  const select=typeof cmd==='string'&&/^pick\d+$/.test(cmd)?Number(cmd.slice(4)):-1;
  if(select>=0&&c!==5){
   if(select>=[9,lampCount(k),3,tags[k].length,3][c])return;
   s.i=select;cmd='use';
  }
  if(c===5){
   if(cmd==='use'){Object.assign(s,initial(c,k));return note('편지를 출발 지점으로 가져왔어요.')}
   const d=arrows.indexOf(cmd);if(d<0)return;
   const before=s.stamp,next=slide(k,s,d);
   if(next.i===s.i)return miss('그쪽은 막혔어요. 다른 방향으로 바람을 보내세요.');
   Object.assign(s,next);
   if(sent(k,s))return win(c,k);
   if(s.i===find(k,'B'))return miss('소인이 비었어요. 새 잎이 있는 칸을 지나세요.');
   if(!before&&s.stamp)return note('새 잎으로 소인을 찍었어요. 이제 우편함으로!','good');
   return;
  }
  if(c===2&&(cmd==='up'||cmd==='down'||cmd==='use')){
   const sign=cmd==='down'?-1:1;
   for(const i of [s.i,s.i+1])if(i<3)s.rims[i]=wrap(s.rims[i]+sign,8);
   if(s.rims.every(v=>!v))return win(c,k);
   return note(s.rims[s.i]?'빈자리를 화살표 아래로 돌려 보세요.':'맞았어요. 왼쪽에서 '+(s.rims.findIndex(Boolean)+1)+'번째 바퀴를 살펴보세요.',s.rims[s.i]?'move':'good');
  }
  if(cmd!=='use'){
   const w=c===3?3+k:c===1?lampCount(k):sizes[c];
   if(c!==3&&c!==0){if(cmd==='up')cmd='left';if(cmd==='down')cmd='right'}
   point(s,cmd,w,c===3?2:c===0?3:1);return;
  }
  if(c===0){
   s.turn[s.i]=(s.turn[s.i]+1)%period(k,s.i);
   if(!s.turn.some(Boolean))return win(c,k);
   if(!s.turn[s.i])return note('이 조각의 그림이 이어졌어요.','good');
  }
  if(c===1){
   s.dark=flip(s.dark,s.i,lampCount(k));
   if(!s.dark)return win(c,k);
  }
  if(c===3){
   const id=tags[k][s.i];
   if(s.opened.includes(id)||s.i===s.first)return miss('다른 표를 골라 보세요.');
   s.seen|=1<<s.i;s.last=[];
   if(s.first<0){s.first=s.i;return note(signs[id]+' 문장. 짝이 되는 표를 찾아 주세요.')}
   const j=s.first;s.first=-1;
   if(tags[k][j]!==id){s.last=[j,s.i];return miss(signs[tags[k][j]]+' · '+signs[id]+' — 두 표의 자리를 기억해 두세요.')}
   s.opened.push(id);if(s.opened.length===k+3)return win(c,k);
   return note(signs[id]+' 문장을 맞췄어요. 당직 명부에 이름을 적었어요.','good');
  }
  if(c===4){
   const v=s.heat+stove[k][s.i];
   if(v<0||v>16)return miss(v<0?'더 식힐 수 없어요.':'불이 너무 세요. 열매가 익기 전에 식혀 주세요.');
   s.heat=v;
   if(s.heat===stove[k][3])return win(c,k);
   return note(s.heat>stove[k][3]?'너무 뜨거워요. 부채로 열을 식히세요.':'얼음 속에서 열매가 모습을 드러내기 시작했어요.');
  }
 }
 const tools=['장작','잔가지','부채'];
 function tip(c,k,s){
  switch(c){
   case 0:{
    const i=paths[k].find(i=>s.turn[i]);
    return Math.floor(i/3)+1+'행 '+(i%3+1)+'열 조각을 '+(period(k,i)-s.turn[i])+'번 돌려 보세요.';
   }
   case 1:return '왼쪽부터 '+lampSolve(k,s.dark).map(i=>i+1+'번').join(' → ')+' 순서로 줄을 당기세요.';
   case 2:{
    const i=s.rims.findIndex(Boolean),n=s.rims[i];
    return '왼쪽에서 '+(i+1)+'번째 바퀴를 '+(n<5?'↓ '+n:'↑ '+(8-n))+'번 돌리세요.';
   }
   case 3:{
    const pair=tags[k].findIndex((id,i)=>i!==s.first&&!s.opened.includes(id)&&(s.first<0||tags[k][s.first]===id));
    return (pair<k+3?'윗줄':'아랫줄')+' 왼쪽에서 '+(pair%(3+k)+1)+'번째 표를 뒤집어 보세요.';
   }
   case 4:return heatPath(k,s.heat).map(i=>tools[i]).join(' → ')+' 순서로 열을 맞추세요.';
   case 5:{
    const path=mailPath(k,s);
    return path?'편지에 바람을 보내세요. '+path.map(d=>glyph[d]).join('  '):'바람이 갇혔어요. 사용 버튼으로 편지를 처음 자리로 되돌리세요.';
   }
  }
 }
 const helps=[
  '방향키로 그림 조각 선택 · {use}로 돌리기 · 둥근 못이 반짝이면 올바른 방향이에요.',
  '← → 고르기 · {use}로 줄 당기기 · 양옆 등도 함께 켜지거나 꺼져요.',
  '← → 바퀴 선택 · ↑ ↓ 회전 · 오른쪽 이웃도 함께 돌아가요.',
  '방향키로 선택 · {use}로 두 장씩 뒤집기 · 같은 문장끼리 찾아요.',
  '← → 도구 고르기 · {use}로 사용 · 표시한 온기와 딱 맞추세요.',
  '방향키로 벽까지 날리기 · 잎 도장을 거쳐 우편함으로 · {use}로 처음부터'
 ];
 const byKey=(c,k)=>({
  title:rows[c].action+' · '+['첫째','둘째','셋째'][k]+' 자리',
  goals:[rows[c].name],start:rows[c].goal,
  initial:()=>initial(c,k),
  act:(s,cmd)=>act(c,k,s,cmd),
  help:(s,e)=>helps[c].replace('{use}',e.key),
  hint:s=>tip(c,k,s),
  draw:(g,s,e)=>window.LeafLetterArt.paint(g,c,k,s,e,kit),
  click:(s,x,y)=>window.LeafLetterArt.select(c,k,s,x,y,kit)
 });
 const kit={dirs,paths,tags,signs,stove,tools,woods,dx,dy,find,lampCount};

 const letters=[
  ['베티','며칠 전부터 대문 앞에 손을 흔드는 사람이 둘이 됐어요. 동생이 저를 마중 나온대요. 저는 대문 앞에 있는데 말이죠.','다음번엔 모퉁이에서 기다려 볼까 봐요. 동생 그림에 그려진 길을 저도 한번 걸어 보고 싶거든요.'],
  ['수리공 몰','마지막 등 아래에 앉아서 자네한테 편지를 쓰네. 조금 전에 아이가 지나가다 심지를 잘라 줬어. 글씨가 잘 보이냐고 묻더구먼.','사흘을 헤맨 골목인데 저 끝에서 여기까지 꼭 열일곱 걸음이야.'],
  ['테오','아버지한테 목도리를 돌려 달랬더니, 바퀴를 가리키며 웃으셨어요. 제 목도리가 우리 짐을 싣고 고개를 세 개나 넘었대요.','이제는 새 바퀴예요. 그래도 자국은 알아볼 수 있어요. 제가 못 하나를 거꾸로 박았거든요.'],
  ['신호수 린','표에 그려진 손을 종이에 옮겨 드렸더니 어느 할머니가 제 손에 그 종이를 다시 얹어 주셨어요. 당신 손이라고요.','아들이 근무를 나가던 날 손을 대고 본을 떴다며 한참이나 손가락을 맞춰 보셨어요.'],
  ['요리사 마르타','그날 남은 차를 몇 번 더 우려냈는지 모른단다. 사람들이 자꾸 손을 녹이러 들어와서 말이야.','찻집 문 옆에 작은 화분을 두었어. 흙을 잘 살펴봐. 조그만 게 벌써 고개를 내밀었단다.'],
  ['퇴역병 가람','첫 장을 돌려 읽다 보니 자네 귀까지 돌아가게 됐군. 자네가 살아 돌아왔다네. 그 말을 마지막으로 듣게 될 사람이 자네일 줄은 몰랐어.','추신. 내일은 자네가 무슨 일을 할지 묻는 이들에게 직접 대답해 주게.']
 ];
 function read(hero,c){
  if(!hero?.story?.journal?.finale?.books?.[c]?.posted||!rows[c])return;
  const [speaker,...lines]=letters[c];
  if(c===5&&!hero.story.journal.finale.ended){
   lines[0]='편지함 세 개에 다 불이 들어왔네. 막상 펜을 들고 보니 첫 줄밖에 못 쓰겠구먼.';
   lines[1]='마지막 줄은 비워 둘 테니 돌아오면 자네가 채워 주게. 무슨 소식이든 제일 먼저 듣고 싶네.';
  }
  return [{name:rows[c].name+' · '+speaker+'의 편지',mail:true,
    lines:[lines.map(line=>({speaker,line,npcId:'resident'}))]}];
 }
 const fresh=()=>({v:1,spots:[{},{},{}]});
 function has(a){return a?.desks?.v===1&&Array.isArray(a.desks.spots)&&a.desks.spots.length===3}
 function valid(c,k,s){
  if(!s||s.step!==0||!Number.isInteger(s.i)||s.i<0)return false;
  const inside=(v,m)=>Number.isInteger(v)&&v>=0&&v<m;
  const list=(v,n,m)=>Array.isArray(v)&&v.length===n&&v.every(i=>inside(i,m));
  if(c===0)return s.i<9&&list(s.turn,9,4)&&s.turn.every((v,i)=>v<period(k,i));
  if(c===1)return s.i<lampCount(k)&&inside(s.dark,1<<lampCount(k))&&!!lampSolve(k,s.dark);
  if(c===2)return s.i<3&&list(s.rims,3,8);
  if(c===3)return s.i<tags[k].length&&inside(s.first+1,tags[k].length+1)&&Array.isArray(s.opened)&&
    s.opened.length<=k+3&&s.opened.every(i=>inside(i,k+3))&&new Set(s.opened).size===s.opened.length&&
    Array.isArray(s.last)&&s.last.length<=2&&s.last.every(i=>inside(i,tags[k].length))&&inside(s.seen,1<<tags[k].length);
  if(c===4)return s.i<3&&inside(s.heat,17);
  return s.i<woods[k].join('').length&&woods[k].join('')[s.i]!=='#'&&typeof s.stamp==='boolean';
 }
 function complete(c,k,s){
  if(!valid(c,k,s))return false;
  return [()=>s.turn.every(v=>!v),()=>!s.dark,()=>s.rims.every(v=>!v),
   ()=>s.opened.length===k+3,()=>s.heat===stove[k][3],()=>sent(k,s)][c]();
 }
 async function run(c,k,a,backdrop,receive){
  const api=window.LeafEpisodes;
  if(!api||!window.LeafLetterArt||!has(a)||api.active()||!rows[c]||!Number.isInteger(k)||k<0||k>2)return;
  const hero=p,slot=activeCharacterSlot,area=p.map,book=p.story.journal.finale,desks=a.desks,spots=desks.spots;
  const available=()=>started&&slot===activeCharacterSlot&&p===hero&&p.map===area&&p.hp>0&&
   !window.leafLoading&&book===p.story?.journal?.finale&&book.books[c]===a&&a.desks===desks&&
   desks.spots===spots&&Array.isArray(a.seals)&&!a.posted&&!a.seals.includes(k);
  if(!available())return;
  const old=spots[k];
  if(!valid(c,k,old?.state)||Boolean(old.won)!==complete(c,k,old.state))spots[k]={};
  const mark=spots[k],live=()=>available()&&spots[k]===mark;
  const scene=byKey(c,k),field={scene,area:LastLeaf.rows[c].places[2]+' · '+rows[c].name,
   reward:'발판을 떠나기 전에 계속을 눌러 확인하세요.',
   icon:g=>LeafLetterArt.badge(g,c),
   draw:g=>{
    if(!backdrop?.naturalWidth)return;
    const w=backdrop.naturalWidth,h=backdrop.naturalHeight,z=Math.max(960/w,376/h);
    g.drawImage(backdrop,(960-w*z)/2,(376-h*z)/2,w*z,h*z);
   }};
  try{
   if(await api.open(c,{episode:mark},live,null,field)&&live()&&mark.won&&complete(c,k,mark.state)){
    spots[k]={done:true};receive();
   }else if(live())msg(mark.won?'같은 자리에서 한 번 더 확인하면 끝나요.':'같은 발판에서 이어 할 수 있어요.');
  }finally{
   if(p===hero&&slot===activeCharacterSlot&&p.map===area&&typeof immune==='number')immune=Math.max(immune,1.2);
  }
 }
 return Object.freeze({rows,fresh,has,run,read,scene:byKey,valid,complete});
})();
