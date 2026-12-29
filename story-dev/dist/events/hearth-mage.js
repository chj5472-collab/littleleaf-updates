'use strict';
(()=>{
 const add=(key,spec)=>window.LeafHearth.register(key,spec);
 const ivory='#fff1ca',gold='#ffda74',mint='#a0ffdb',ink='#111f32',pink='#ffafab';
 const mod=(n,m)=>((n%m)+m)%m;
 const inside=(x,y,a,b,w,h)=>x>=a&&y>=b&&x<a+w&&y<b+h;
 const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 const say=(note,fx='move')=>({note,fx});
 const bad=note=>say(note,'bad');
 const dirs=['left','up','right','down'],arrows=['←','↑','→','↓'];
 function step(s,initial,notes){
  const i=s.step;
  if(i===2){s.done=true;return {...say(notes[i],'good'),won:true}}
  Object.assign(s,initial(i+1));return say(notes[i],'good');
 }
 function frame(g,x,y,w,h,color='#173338',edge='#a97842'){
  rect(g,ink,x+4,y,w-8,h);rect(g,ink,x,y+4,w,h-8);
  rect(g,edge,x+5,y+2,w-10,h-4);rect(g,edge,x+2,y+5,w-4,h-10);
  rect(g,color,x+5,y+5,w-10,h-10);
  for(const a of [x+5,x+w-9])for(const b of [y+5,y+h-9])rect(g,'#ffe595',a,b,4,4);
 }
 function glint(g,x,y,t){
  const n=1+Math.round(Math.sin(t*3)+1);
  rect(g,gold,x-2*n,y,4*n+2,2);rect(g,ivory,x,y-2*n,2,4*n+2);rect(g,'#fff',x-1,y-1,4,4);
 }
 const palette={
  X:'#241d2d',W:'#fffde0',H:'#ffdc6d',Y:'#eca43e',B:'#a9582d',D:'#66392d',R:'#d24532',P:'#ff8372',
  G:'#36794e',L:'#89cf45',M:'#ddf36a',C:'#74dbcc',T:'#326c79',A:'#b5d8e4',S:'#6c7e96',V:'#be73b3'
 };
 function sprite(g,rows,x,y,z){
  const w=Math.max(...rows.map(r=>r.length)),left=Math.round(x-w*z/2),top=Math.round(y-rows.length*z/2);
  rows.forEach((row,j)=>{
   for(let i=0;i<row.length;){
    const c=row[i],start=i++;
    while(row[i]===c)i++;
    if(palette[c])rect(g,palette[c],left+start*z,top+j*z,(i-start)*z,z);
   }
  });
 }
 const boat=[
 '          XX','    XXX  XHYX','    XGX XWWYBX','    XLXXWHHYBX','   XMLGXWHHYBX','   XMLGXXYYBX',
 '   XMLGX XDX','    XLGX XBX  XXX',' XX  XGXXDXXXXMMX',' XMLXXXXWWWHXLLGX',' XGMMMLXWPWHXLGGX',
 '  XGMLLXWWWHXGGX','   XGMLLXXXXLGX','    XGGLLLLGGX','     XXGGGGXX','       XXXX',
 '    CCCC   CCCCC','  TT     CCTT'
 ];
 const mailbox=[
 '             XXX','     XXX   XXMGX','    XLMGX XMLGX','     XGLXXXGGX','      XXBXX',
 '   XXXXDXDXXXX','  XPPPPPRPRRRBX',' XPPRRRRRPRRRRBX',' XRRXXXXXXXRRRBX',' XDRXWWWHHXRRBDX',
 ' XDRXXXXXXXRRBDX',' XDRRRRRRRRRRBDX',' XDRRWWRRWWRRBDX',' XDBRWWWWWWRBDDX','  XDBRWWWWRBDDX',
 '   XXXRWWRXXXX','      XBBX','      XYBX','      XYBX','   XXXXBBXXXX','   XHYYYYBBBX','   XXXXXXXXXX'
 ];
 const cart=[
 '    XX','   XYX XX    XXXX','  XHHXYYX   XWWWX',' XWHHHHYX  XRRRRX',' XWHXHHHX XWWWWX',
 'XXYHHHHYXXGGGGGXX','XBBHHHHYDXAWWWWWX',' XXXXXHYXXTTTTTTX','    XYHHXXXXXXXDXX','    XWHHHHHHHHHHYX',
 '    XHHWWWHHHHHYYX','   XXYHHHYYYYYBBX','   XYXXXXXXXXXXXX','   XYYBBBBBBBBBYX','   XXXDXXXXXXDXXX',
 '    XYSX   XYSX','    XSAX   XSAX','     XX     XX'
 ];
 function icon(i){
  return (g,t=0)=>{
   const dy=i===0?Math.round(2*Math.sin(t*2)):0;
   sprite(g,[boat,mailbox,cart][i],52,54+dy,i===1?4:5);
   glint(g,i===2?90:83,17,t);
  };
 }
 function guide(g,e,i,name,lines){
  frame(g,12,22,156,333,'#13293bf0','#9e794d');
  sprite(g,[boat,mailbox,cart][i],90,91,4);
  e.label(name,90,155,gold,19);
  lines.forEach((v,n)=>e.label(v,90,198+31*n,ivory,16));
  glint(g,143,45,e.time);
 }
 function title(g,e,text){
  frame(g,192,7,580,43,'#1c343e','#816748');
  e.label(text,482,29,ivory,18);
 }
 function keycap(g,e,x,y,w,h,label,active=true){
  frame(g,x,y,w,h,active?'#275c53':'#293942',active?'#ebbf65':'#6f6b68');
  e.label(label,x+w/2,y+h/2,active?gold:'#aab8b5',17);
 }
 // A spell pushes the whole channel. The boat only stops at a rock or
 // bank. A shortest-path hint is calculated from the current landing spot.
 const reefs=[[11,14,23,34],[33,31,16,18,29,4],[10,32,18,0,26,20,21,19]];
 const docks=['우체통 밑','다온이네 창가','기록실 앞'];
 const grid=n=>[220+(n%7)*84,91+Math.floor(n/7)*58];
 const voyage=(step=0)=>({step,cell:28});
 function drift(i,cell,k){
  const dir=[[-1,0],[0,-1],[1,0],[0,1]][k];if(!dir)return cell;
  let x=cell%7,y=Math.floor(cell/7);
  for(;;){
   const u=x+dir[0],v=y+dir[1];
   if(u<0||u>=7||v<0||v>=5||reefs[i].includes(v*7+u))return y*7+x;
   x=u;y=v;
  }
 }
 function firstPush(s){
  const q=[[s.cell,null]],seen=new Set([s.cell]);
  for(const [n,first] of q)for(let k=0;k<4;k++){
   const j=drift(s.step,n,k);
   if(j===6)return first??k;
   if(!seen.has(j)){seen.add(j);q.push([j,first??k])}
  }
  return -1;
 }
 const sail={
  title:'잎배가 다니는 골목',goals:docks,
  initial:()=>voyage(),
  start:'잎배는 돌이나 둑에 닿을 때까지 한 번에 미끄러져요.',
  help:(s,e)=>s.cell===6?e.key+' 또는 노란 깃발을 눌러 편지를 건네세요.':
   '방향키로 물살을 일으켜 오른쪽 위 깃발까지 가세요. 물 위 화살표를 눌러도 돼요.',
  hint:(s,e)=>{
   if(s.cell===6)return e.key+'로 편지를 건네세요.';
   const k=firstPush(s);
   return k<0?e.key+'로 잎배를 처음 자리로 돌려요.':arrows[k]+' 쪽으로 물살을 밀어요. 다음 길도 막히면 다시 힌트를 눌러요.';
  },
  act(s,input){
   if(s.done)return {won:true};
   if(s.cell===6)return input==='use'?step(s,voyage,[
    '첫 편지가 들어갔어요. 다온이네 창문에서 노란 손수건이 흔들려요.',
    '다온이가 답장을 얹었어요. 기록실까지 보내요.',
    '이나가 손을 뻗어 잎배를 받아 들었어요.'
   ]):say('깃발에 닿았어요. 편지를 건네세요.');
   if(input==='use'){
    if(firstPush(s)<0){s.cell=28;return say('배가 첫 나루로 돌아왔어요.')}
    return say('아직 이쪽은 나루가 아니에요. 금빛 깃발을 찾아요.');
   }
   const k=dirs.indexOf(input);if(k<0)return {};
   const to=drift(s.step,s.cell,k);
   if(to===s.cell)return bad('바로 앞이 막혔어요. 다른 쪽으로 밀어 볼까요?');
   s.cell=to;return to===6?say('깃발에 닿았어요. 편지를 건네세요!','chime'):say('잎배가 멈췄어요. 다음 물살을 골라요.');
  },
  click(s,x,y){
   if(s.cell===6&&(inside(x,y,680,55,90,75)||inside(x,y,794,245,151,58)))return 'use';
   for(let k=0;k<4;k++){
    const [a,b]=grid(drift(s.step,s.cell,k));
    if(drift(s.step,s.cell,k)!==s.cell&&inside(x,y,a-42,b-29,84,58))return dirs[k];
   }
  },
  draw(g,s,e){
   guide(g,e,0,'이나의 부탁',['물살 한 번에','둑까지 쭉!','','깃발 아래로','편지를 보내요.']);
   title(g,e,'보낼 곳　·　'+docks[s.step]);
   frame(g,171,55,602,304,'#184256','#76482e');
   for(let n=0;n<35;n++){
    const [x,y]=grid(n);
    rect(g,n%2?'#28687a':'#317889',x-41,y-28,82,56);
    for(let k=0;k<4;k++){
     const q=mod(n*15+17*k+Math.floor(e.time*11),57);
     rect(g,k%2?'#58a3ac':'#215b70',x-37+q,y-20+12*k,8+k*3,2);
    }
    if(reefs[s.step].includes(n))sprite(g,['   GXX','  XGLLXX',' XSLGGASX','XAASSASSSX','XSSSSTTTTX',' XTTTTTTX','  XXXXXX'],x,y,6);
   }
   sprite(g,[' XXXXXX',' XYHHYX',' XYHHX',' XBXX',' XB',' XB','XXX'],720,85,6);
   if(s.cell!==6)for(let k=0;k<4;k++){
    const next=drift(s.step,s.cell,k);if(next===s.cell)continue;
    const [a,b]=grid(next);
    frame(g,a-18,b-17,36,34,'#163548',e.advised&&firstPush(s)===k?gold:'#80d3cf');
    e.label(arrows[k],a,b,next===6?gold:ivory,22);
   }
   let [x,y]=grid(s.cell);
   if(e.prev?.step===s.step&&e.elapsed<.24){
    const [a,b]=grid(e.prev.cell),v=(1-e.elapsed/.24)**2;
    x+=(a-x)*v;y+=(b-y)*v;
   }
   sprite(g,boat,x,y+2*Math.sin(e.time*4),3);
   frame(g,792,54,154,186,'#122d36');
   e.label('이나의 우편길',869,82,gold,17);
   docks.forEach((d,k)=>e.label((s.done||k<s.step?'✓ ':'')+d,869,123+38*k,k<=s.step?mint:'#c0b9ae',16));
   keycap(g,e,792,249,154,51,'편지 건네기',s.cell===6);
   e.actor?.(g,865,367,-1,0,.54);
  }
 };
 add('stillwater',{
  token:'다온이의 잎배',icon:icon(0),scene:sail,
  intro:[
   '가기 전에 잠깐만요. 저기 물길에 손 좀 담가 보실래요?',
   '@따뜻하네요. 어, 손가락에 뭐가 걸렸어요. 접은 잎사귀예요.',
   '다온이가 띄운 배예요. 제가 야근하는 날이면 저걸로 편지를 보내 줬거든요.',
   '@이건 다 젖었어요. 그동안 답장이 안 와서 기다렸겠네요.',
   '물길이 멎은 날부터요. 나루는 멀어도 기록실은 저 창문 바로 건너인데.',
   '@손 좀 들어 보세요. 제가 물을 밀면 이나 씨가 배를 띄워 주시는 거예요.',
   '잠깐! 저도 뭐라도 써야죠. 동생이 배만 달랑 받으면 얼마나 실망하겠어요.',
   '@그럼 첫 편지는 제가 대신 접을게요. 아까부터 제 손바닥이 간지러워서요.'
  ],
  ask:'기록실과 다온이네 사이에 잎배가 다시 다닐 수 있을까요?',accept:'이나와 함께 물길을 틔운다',
  brief:['물이 찰랑거리기 시작했어요. 배는 제가 밀어 볼게요.','@저기요, 벌써 반대편에서 배 하나가 오는데요?'],
  ending:[
   '자, 다온이가 보낸 답장이에요. 이 귀퉁이 좀 잡아 주실래요?',
   '@잎사귀 하나랑… 동그라미 두 개? 아, 제 몫도 그려 준 건가요?',
   '호떡이에요. 집에 올 때 두 개 사 오라고요.',
   '@이나 씨가 뭐라고 보내셨길래요?',
   '오늘은 일찍 갈게. 간식은 뭐가 좋을까. 딱 두 줄 썼어요.',
   '@다시 편지 한 장만 띄워 주실래요? 저 맨 끝에 동그라미 하나 더 그려서요.'
  ],
  after:['요새 이 배를 띄우려면 다온이한테 뱃삯을 내야 해요.','@다온이가 벌써 사공이 됐어요?','배달 한 번에 호떡 한 입이래요. 따뜻할 땐 두 입이고요.','@저도 한 번쯤은 대신 배달하고 싶은데요.']
 });

 // Four engraved blocks. A second impression on a wet cell lifts the ink
 // off it. The desired impression is fixed, not a random exercise.
 const printData=[
  {name:'우편함 입구',goal:[0,127,65,65,65,127,0],bits:5,
   parts:[[0,120,64,64,64,120,0],[0,8,8,8,8,8,0],null,[0,65,34,28,0,0,0]]},
  {name:'편지 무늬',goal:[0,127,99,85,73,127,0],bits:11,
   parts:[[0,127,65,65,65,127,0],[0,0,34,24,4,0,0],[8,8,8,8,8,8,8],null]},
  {name:'사과 도장',goal:[6,12,54,127,127,62,20],bits:13,
   parts:[[0,0,54,127,127,62,28],[0,0,8,28,8,0,0],[6,12,4,8,8,0,0],null]}
 ];
 function imprint(d,bits){
  const ink=Array(7).fill(0);
  d.parts.forEach((part,k)=>{if(part&&(bits&(1<<k)))part.forEach((row,j)=>ink[j]^=row)});
  return ink;
 }
 for(const d of printData){
  const hole=d.parts.indexOf(null),rest=imprint(d,d.bits);
  d.parts[hole]=rest.map((row,i)=>row^d.goal[i]);
 }
 const print=(step=0)=>({step,bits:0});
 const pressX=k=>212+k*181;
 function stamp(g,rows,x,y,z,color,lit){
  frame(g,x-6,y-6,7*z+12,7*z+12,'#8d623b','#d39a5c');
  rows.forEach((row,j)=>{
   for(let i=0;i<7;i++){
    const a=x+i*z,b=y+j*z,on=row&(64>>i);
    rect(g,on?color:'#e8cb8a',a,b,z-1,z-1);
    if(z>=10)rect(g,on?lit:'#fff0c0',a+1,b+1,z-3,2);
   }
  });
 }
 const blocks={
  title:'사과 한 알 부치는 곳',goals:printData.map(d=>d.name),
  initial:()=>print(),
  start:'윗줄 왼쪽 견본처럼 오른쪽 종이에 찍으세요. 밑에 놓인 목판은 다시 누르면 빠져요.',
  help:(s,e)=>s.bits===printData[s.step].bits?e.key+' 또는 인쇄 버튼으로 우편함에 새기세요.':
   '방향키나 목판을 눌러 무늬를 겹쳐요. 같은 칸에 먹이 두 번 닿으면 지워져요.',
  hint(s,e){
   const diff=s.bits^printData[s.step].bits;
   if(!diff)return e.key+'로 우편함에 새겨요.';
   const k=dirs.findIndex((_,i)=>diff&(1<<i));
   return arrows[k]+' 목판을 '+(s.bits&(1<<k)?'한 번 더 눌러 빼세요.':'눌러 무늬를 더해요.')+' 실수해도 다른 판은 그대로예요.';
  },
  act(s,input){
   if(s.done)return {won:true};
   const d=printData[s.step];
   if(input==='use'){
    if(s.bits!==d.bits)return bad('아직 두 무늬가 달라요. 잘못 놓은 판은 한 번 더 눌러 보세요.');
    return step(s,print,[
     '나림이 우편함에 입구를 냈어요. 다음은 편지 무늬예요.',
     '봉투에 덮개가 생겼어요. 이제 나림의 사과를 새겨요.',
     '사과가 빨갛게 익었어요. 새 편지가 들어오네요!'
    ]);
   }
   const k=dirs.indexOf(input);if(k<0)return {};
   s.bits^=1<<k;
   if(s.bits===d.bits)return say('견본이랑 딱 맞아요. 인쇄를 눌러요.','chime');
   return say((s.bits&(1<<k))?'목판을 눌렀어요. 종이에 남은 무늬를 봐요.':'목판을 빼냈어요. 가려진 먹도 돌아와요.');
  },
  click(s,x,y){
   if(inside(x,y,759,106,170,70))return 'use';
   for(let i=0;i<4;i++)if(inside(x,y,pressX(i),245,166,118))return dirs[i];
  },
  draw(g,s,e){
   const d=printData[s.step],color=s.step===2?'#bc3b35':'#25415f',lit=s.step===2?'#f8774c':'#427297';
   guide(g,e,1,'나림의 공방',['같은 자리에','먹을 두 번','찍으면','','말끔히 지워요.']);
   title(g,e,'나무 우편함　·　'+d.name);
   const ink=imprint(d,s.bits);
   frame(g,202,60,529,173,'#39283d','#bc7b48');
   e.label('견본',255,144,gold,19);
   stamp(g,d.goal,306,77,20,color,lit);
   e.label('›',479,144,gold,29);
   stamp(g,ink,516,77,20,color,lit);
   e.label('내 판',696,144,mint,18);
   keycap(g,e,760,110,166,59,'인쇄',s.bits===d.bits);
   e.label(s.bits===d.bits?'딱 맞아요!':'견본과 맞춰요',843,195,s.bits===d.bits?mint:ivory,17);
   if(s.bits===d.bits)glint(g,898,98,e.time);
   d.parts.forEach((part,k)=>{
    const x=pressX(k),on=!!(s.bits&(1<<k));
    frame(g,x,248,166,113,on?'#205950':'#473747',on?gold:'#a27852');
    stamp(g,part,x+15,266,11,color,lit);
    e.label(arrows[k],x+127,287,on?gold:ivory,23);
    e.label(on?'찍음':'놓기',x+127,324,on?mint:ivory,16);
   });
  }
 };
 add('wordfall',{
  token:'사과 우편함',icon:icon(1),scene:blocks,
  intro:[
   '한 번만 더 읽어 보라니… 칠 년째 조판하는 사람이 편지 한 장을 못 읽어서야.',
   '@기다릴게요. 여기 있던 빨간 우편함은 어디 갔어요?',
   '그거 내가 떼어 놨어요. 다른 집 목소리로 읽힐까 봐 다들 편지를 들고만 왔다 갔다 하니까.',
   '@안을 좀 보세요. 맨 아래에 종이가 한 장 붙어 있어요.',
   '엄마가 그린 사과네요. 내가 식자대보다 작았을 때 여기서 처음 부친 편지에 온 답장이에요.',
   '@저라면 멀리서도 찾을 수 있게 사과를 밖에다 그릴래요.',
   '아예 판으로 찍죠. 이 먹은 아직 젖었으니 틀려도 괜찮아요.',
   '@활자에 빛을 비춰 볼게요. 나림 씨가 그린 대로 찍히는지 봐 주세요.'
  ],
  ask:'나림과 우편함을 고쳐 편지를 다시 받아 볼까요?',accept:'사과 무늬를 함께 찍는다',
  brief:['목판은 내가 누를게요. 저 모서리만 꼭 잡아 줘요.','@꾹… 됐다! 길 건너서도 빨간 사과가 보이겠어요.'],
  ending:[
   '걸자마자 편지가 들어오네. 잠깐, 이건 받는 사람이 없잖아요?',
   '@뒤집어 보세요. 사과 밑에 계신 분께.',
   '어디 보자. ‘발판 좀 놔 주세요. 저도 한 장 부치고 싶어요.’',
   '@아까부터 저 꼬마가 자꾸 까치발을 들더니… 이 쪽지는 누가 대신 넣어 줬나 봐요.',
   '내가 어릴 땐 여기 나무 상자가 있었는데. 옳지, 이걸 뒤집어서 두면 되겠네요.',
   '@나림 씨 것도 제가 넣어 드릴까요?',
   '아뇨. 내 손으로 넣을래요. 받는 사람한테 할 말이 남아서.',
   '@그럼 처음부터 읽어 주세요. 제가 저쪽에서 듣고 있을게요.'
  ],
  after:['사과 꼭지 보이죠? 거기 잡고 쓱 당겨 봐요.','@와, 빈 편지지가 한 장씩 나와요!','일부러 한 장만 나오게 했는데… 왜 그쪽은 석 장이나 뽑아요?','@한 장은 안부, 한 장은 사과 그림. 나머지 한 장은 답장용이에요.']
 });

 // A mobile library. These are moments about the axle, not a timer.
 // Each book keeps its weight; choose where to hang the next one.
 const loads=[
  {name:'삐걱대는 앞바퀴',weights:[1,1],target:4},
  {name:'덜컹대는 뒷바퀴',weights:[2,1,2],target:9},
  {name:'날개가 달린 책꽂이',weights:[2,3,1,2],target:19}
 ];
 const balance=(step=0)=>({step,p:0,placed:[]});
 const armX=k=>494+k*151;
 const force=(d,picks)=>picks.reduce((sum,p,i)=>sum+d.weights[i]*(p+1),0);
 const peg=['안쪽','가운데','바깥쪽'];
 function finishable(d,picks){
  if(picks.length===d.weights.length)return force(d,picks)===d.target;
  return [0,1,2].some(k=>finishable(d,[...picks,k]));
 }
 function volume(g,x,y,m){
  const color=['','#3d9f76','#ab5544','#8d5eaf'][m];
  rect(g,ink,x-40,y-10,80,21);rect(g,color,x-37,y-8,74,16);
  rect(g,'#ffdea2',x-32,y-5,24,10);rect(g,'#a37854',x-28,y,19,2);
  for(let i=0;i<m;i++)rect(g,'#ffdf66',x+8+8*i,y-6,4,12);
 }
 const shelf={
  title:'병아리 책수레',goals:loads.map(d=>d.name),
  initial:()=>balance(),
  start:'책 2를 세 번째 곳에 걸면 힘은 2 × 3 = 6이에요. 모든 책을 걸어 목표와 맞춰요.',
  help:(s,e)=>s.placed.length===loads[s.step].weights.length?'↓ 마지막 책 빼기　·　'+e.key+' 균형 확인':
   '← → 자리 선택　↑ 책 걸기　↓ 마지막 책 빼기　·　힘은 책 무게에 자리 번호를 곱한 값이에요.',
  hint(s,e){
   const d=loads[s.step];
   if(!finishable(d,s.placed))return '↓로 마지막 책 한 권을 빼세요. 그다음 힌트로 다시 자리를 찾아요.';
   if(s.placed.length===d.weights.length)return e.key+'로 수레를 밀어 보세요.';
   const k=[s.p,mod(s.p+1,3),mod(s.p-1,3)].find(i=>finishable(d,[...s.placed,i]));
   return s.p===k?'↑로 이 자리에 책을 걸어요.':(mod(s.p+1,3)===k?'→':'←')+'로 '+peg[k]+' '+(k+1)+'번 자리를 선택해요.';
  },
  act(s,input){
   if(s.done)return {won:true};
   const d=loads[s.step],count=s.placed.length;
   if(input==='left'||input==='right'){s.p=mod(s.p+(input==='left'?-1:1),3);return {}}
   if(input==='down'){
    if(!count)return say('아직 올린 책이 없어요.');
    s.p=s.placed.pop();return say('마지막 책을 내려놨어요.');
   }
   if(input==='use'&&count===d.weights.length){
    const n=force(d,s.placed);
    if(n!==d.target)return bad((n<d.target?'힘이 모자라요.':'힘이 너무 세요.')+' ↓로 책을 빼고 다른 자리에 걸어 봐요.');
    return step(s,balance,[
     '앞바퀴가 가볍게 돌아요. 뒷바퀴도 고쳐 볼까요?',
     '책수레가 바닥에 내려왔어요. 날개처럼 접히는 책꽂이를 펴요.',
     '양쪽 날개가 활짝 펴졌어요. 삐약! 맨 위에 손바닥만 한 책이 놓여 있어요.'
    ]);
   }
   if(count===d.weights.length)return say('책을 다 걸었어요. 균형을 확인하거나 마지막 책을 빼세요.');
   if(/^peg[012]$/.test(input))s.p=Number(input[3]);
   else if(input!=='up'&&input!=='use')return {};
   const w=d.weights[count],f=w*(s.p+1);
   s.placed.push(s.p);
   if(s.placed.length===d.weights.length&&force(d,s.placed)===d.target)return say('딱 맞아요! 균형을 확인해요.','chime');
   return say('무게 '+w+' × 자리 '+(s.p+1)+' = 힘 '+f+'이 더해졌어요.');
  },
  click(s,x,y){
   if(inside(x,y,197,287,165,62))return 'down';
   if(inside(x,y,755,287,173,62))return 'use';
   for(let k=0;k<3;k++)if(inside(x,y,armX(k)-69,73,138,196))return 'peg'+k;
  },
  draw(g,s,e){
   const d=loads[s.step],f=force(d,s.placed),n=s.placed.length;
   const tilt=Math.sign(f-d.target),ready=f===d.target&&n===d.weights.length;
   guide(g,e,2,'루의 책수레',['책 한 권의 힘','무게 × 자리','','모두 걸어','균형을 맞춰요.']);
   title(g,e,d.name+'　·　목표 '+d.target+'　　　지금 '+f);
   frame(g,192,60,736,213,'#202139eb','#9e644c');
   e.label('목표',261,94,gold,17);
   frame(g,221,119,78,57,'#762e36','#b8783d');e.label(d.target,260,147,ivory,25);
   e.label('지금',355,94,mint,17);
   frame(g,316,119,78,57,'#1d5a4d','#b8783d');e.label(f,355,147,ivory,25);
   rect(g,ink,207,220,680,19);rect(g,'#895533',210,223,674,13);rect(g,'#ebb672',212,223,670,4);
   for(let k=0;k<3;k++){
    const x=armX(k);
    rect(g,'#583844',x-4,103,8,118);rect(g,'#f5c67c',x-2,103,3,118);
    const selected=s.p===k;
    keycap(g,e,x-56,69,112,41,peg[k]+' ×'+(k+1),selected);
    const rows=[];
    s.placed.forEach((p,j)=>{if(p===k)rows.push(d.weights[j])});
    rows.forEach((m,j)=>volume(g,x,207-j*23,m));
    if(selected&&n<d.weights.length)glint(g,x+50,202-Math.round(3*Math.sin(e.time*4)),e.time);
    e.label(rows.reduce((a,b)=>a+b,0)*(k+1)+'점',x,251,selected?gold:ivory,17);
   }
   const msg=ready?'균형이 맞아요':f===d.target?'남은 책도 걸어요':(tilt>0?'초과 ':'부족 ')+Math.abs(f-d.target);
   e.label(msg,308,202,ready?mint:ivory,17);
   keycap(g,e,197,289,165,60,'마지막 책 빼기',n>0);
   frame(g,375,281,366,78,'#132d35');
   if(n<d.weights.length){
    volume(g,443,322,d.weights[n]);e.label('다음 책　무게 '+d.weights[n],601,307,gold,18);
    e.label('남은 책　'+(d.weights.slice(n+1).join(' · ')||'없음'),601,335,ivory,16);
   }else e.label(ready?'이제 수레를 밀어 봐요!':'마지막 책부터 다시 옮겨 봐요.',558,320,ready?mint:ivory,18);
   keycap(g,e,755,289,173,60,'균형 확인',n===d.weights.length);
  }
 };
 add('unbound',{
  token:'병아리 책수레',icon:icon(2),scene:shelf,
  intro:[
   '잠깐, 발밑에 바퀴 좀 잡아 주세요. 아이고, 또 옆으로 샜네.',
   '@책수레가 삐약 하고 울었어요! 루 씨도 들으셨어요?',
   '옛날엔 골목마다 저 소리가 났죠. 안쪽에 동화책을 싣고 다녔거든요.',
   '@그런데 왜 다들 저쪽 창문에 기대서 보기만 해요?',
   '아이들이 기다리나 봐요. 책에서 첫 장이 빠지더니 수레가 한쪽으로 쏠려 버렸어요.',
   '@돌아온 책들로 균형을 잡을 수 있지 않을까요? 제가 잠깐 띄워 볼게요.',
   '그럼 전 이 바퀴를 잡을게요. 삐약 소리가 길게 나면 손을 놓으세요.',
   '@조금만 더 들고 있을래요. 저기 맨발로 뛰어나온 애가 신발 신고 올 때까지요.'
  ],
  ask:'책수레를 고쳐 아이들 곁으로 책을 돌려보낼까요?',accept:'루와 수레의 균형을 맞춘다',
  brief:['바퀴 밑에 이걸 받쳐 주세요. 나머지 책은 제가 옮길게요.','@어, 벌써 소리가 나요! 삐이이약… 이제 놓을게요.'],
  ending:[
   '천천히, 천천히! 얘들아, 뒷바퀴 밑엔 발 넣지 말고!',
   '@아까 그 맨발이네요. 신발을 손에 들고 왔어요.',
   '신는 동안 수레가 먼저 지나갈까 봐 그랬겠죠. 저도 그랬거든요.',
   '@루 씨도 여기서 책을 빌리셨어요?',
   '맨날 똑같은 책만 빌려 갔죠. 나중엔 앞장에 제 이름만 빽빽했어요.',
   '@그래서 첫 장이 없어졌을 때 그렇게 속상하셨구나.',
   '오늘은 제 이름 밑에 저 조그만 녀석이 이름을 썼어요. 자, 그쪽은 어떤 얘길 좋아해요?',
   '@한 장밖에 없는 얘기요. 아까 보여 드린 콩, 아직 여기 있어요.'
  ],
  after:['수레가 골목에 멈추면 요즘은 신발부터 세어 봐요.','@책은 안 세고요?','맨발로 온 애들이 책에 빠져서 신발을 놓고 가거든요.','@저기 또 한 짝이… 어? 저건 제 건데요!']
 });
})();