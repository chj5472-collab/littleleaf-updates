'use strict';
// Two afternoons at the edge of the camp. The only state is the caller's
// episode mark. Neither the objects on the table nor the seedlings are loot.
(()=>{
 const town=window.LeafTownDays;
 const gold='#ffe393',warm='#fff4d3',mint='#9cffe0',blue='#a3e8ff',ink='#251f2b';
 const note=(text,fx='move')=>({note:text,fx});
 const won=text=>({...note(text,'chime'),won:true});
 const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
 const list=(a,n,k)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(x=>int(x,k));
 const toward=(a,b)=>a===b?'use':a<b?'right':'left';
 const go=(i,d,n)=>Math.max(0,Math.min(n-1,i+d));
 const arrow={left:'←',right:'→',up:'↑',down:'↓'};
 const confirmHit=(x,y)=>x>=745&&x<=948&&y>=318&&y<=368;
 const sideKey=(s,i,n)=>int(i,n)?toward(s.at,i):undefined;

 // A standing reed screen protects its own pot and the next downwind.
 // Its shadow falls one place away, independently of the wind direction.
 const rows=[
  {shade:[1,0,1],shadow:1,wind:0,title:'첫 모종'},
  {shade:[1,0,1,0],shadow:1,wind:-1,title:'고개에서 부는 바람'},
  {shade:[0,1,1,0,1],shadow:-1,wind:1,title:'기울어진 햇살'}
 ];
 const screens=['걷은 발','세운 발','차양'];
 function garden(step){
  return {step,at:0,canopy:rows[step].shade.map(()=>0),bloom:false};
 }
 function exposure(r,a,i){
  const shade=a[i]===2||a[i-r.shadow]===1;
  const sheltered=!r.wind||a[i]===1||a[i-r.wind]===1;
  return {shade,sheltered,ok:sheltered&&shade===!!r.shade[i]};
 }
 const protectedRow=(r,a)=>a.every((_,i)=>exposure(r,a,i).ok);
 // There are only 27, 81, and 243 possible layouts. Only hints need this
 // table. Choosing a nearest plan saves every compatible player decision.
 const plans=[];
 function planterAdvice(s){
  const r=rows[s.step],n=r.shade.length;
  if(!plans[s.step]){
   const all=[];
   for(let code=0;code<3**n;code++){
    const a=Array.from({length:n},(_,i)=>Math.floor(code/3**i)%3);
    if(protectedRow(r,a))all.push(a);
   }
   plans[s.step]=all;
  }
  let best=n+1,choice;
  for(const a of plans[s.step]){
   const score=a.reduce((v,k,i)=>v+(s.canopy[i]!==k),0);
   if(score<best){choice=a;best=score}
  }
  if(!best)return 'use';
  const i=choice.findIndex((v,j)=>v!==s.canopy[j]);
  return s.at===i?(choice[i]===(s.canopy[i]+1)%3?'up':'down'):toward(s.at,i);
 }
 function planterHint(s,e){
  const cmd=planterAdvice(s);
  if(cmd==='use')return e.key+' · 모종마다 잎이 섰어요. 가람에게 보여 주세요.';
  if(cmd==='left'||cmd==='right')return arrow[cmd]+' 한 칸 옮겨서 발을 손볼 자리를 찾아요.';
  const next=(s.canopy[s.at]+(cmd==='up'?1:2))%3;
  return arrow[cmd]+' '+(s.at+1)+'번째 화분'+['의 발을 걷어 주세요.','에 갈대발을 곧게 세워 주세요.','에 차양을 씌워 여기에만 그늘을 내세요.'][next];
 }
 function planterAct(s,cmd){
  if(s.bloom)return won('첫겨울을 날 자리가 생겼어요.');
  const r=rows[s.step],n=s.canopy.length;
  if(cmd==='left'||cmd==='right')s.at=go(s.at,cmd==='left'?-1:1,n);
  else if(cmd==='up'||cmd==='down'){
   s.canopy[s.at]=(s.canopy[s.at]+(cmd==='up'?1:2))%3;
   if(protectedRow(r,s.canopy))return note('어느 잎도 떨지 않아요. 이제 가람에게 보여 주세요.','chime');
   return note(['갈대발을 걷었어요. 이웃의 발에서 오는 그늘은 남아요.',
    r.wind?'발이 바람을 막아요. 그림자와 바람의 방향을 따로 살펴보세요.':'발을 세웠어요. 그림자가 오른쪽으로 한 칸 뻗어요.',
    '차양은 바로 아래에만 그늘을 드려요.'][s.canopy[s.at]],'good');
  }else if(cmd==='use'){
   const miss=s.canopy.findIndex((_,i)=>!exposure(r,s.canopy,i).ok);
   if(miss>=0){
    const p=exposure(r,s.canopy,miss);
    return note((miss+1)+'번째 모종이 '+(!p.sheltered?'바람에 흔들려요. 그 자리나 바람이 오는 쪽 이웃에 발을 세워요.':p.shade?'그늘에 있어요. 별꽃은 볕을 좋아해요.':'볕에 시들어요. 고사리는 그늘을 좋아해요.'),'bad');
   }
   if(s.step===2){s.bloom=true;return won('서리 사이로 별꽃이 피었어요. 가람이 장갑을 벗고 흙을 살짝 눌러 줍니다.')}
   Object.assign(s,garden(s.step+1));
   return note(s.step===1?'둘째 줄엔 찬바람이 불어요. 세운 발로 그 자리와 왼쪽 이웃을 보호해요.':
    '마지막 줄이에요. 바람은 오른쪽으로 불고 그림자는 왼쪽으로 져요.','chime');
  }
  const p=exposure(r,s.canopy,s.at);
  return note((s.at+1)+'번째 '+(r.shade[s.at]?'고사리':'별꽃')+' · '+screens[s.canopy[s.at]]+' · '+(p.ok?'잘 자라고 있어요.':!p.sheltered?'바람을 막아 주세요.':p.shade?'볕이 필요해요.':'그늘이 필요해요.'));
 }
 const beds={
  title:'모종의 첫겨울',souvenir:seedGift,goals:rows.map(r=>r.title),initial:()=>garden(0),
  intro:['저 보게. 봄에 뿌릴 씨앗을 주머니에 넣고 다녔더니 저 혼자 싹을 틔웠어.',
   '@여기요. 장갑에 뿌리가 박혀서 손을 못 빼시는 거죠?',
   '한 올씩 풀다 보니 어느새 해가 저만치 갔네. 이 어린것들을 어디다 심나.',
   '@창고에 갈대발이 있어요. 고사리엔 그늘을 드리고 별꽃엔 볕을 내줄게요.'],
  outro(s){return [s.canopy[1]===2?'작은 차양 밑에서 고사리가 잎을 하나 더 펼쳤구먼.':'저 별꽃 옆 고사리 좀 보게. 이웃이 만들어 준 그늘이 꼭 맞는 모양이야.',
   '@장갑은 제가 꿰매 드릴까요?',
   '그건 흙 묻은 손으로 껴도 되니까 내버려 두게. 짝은 어딨지?',
   '@+팻말에 걸어 뒀어요. 남은 한 짝에도 싹이 나서요.']},
  keepsake:s=>s.canopy[1]===2?'고사리 차양':'별꽃 울타리',
  start:'갈대발을 세우면 옆 화분에, 차양을 펴면 제자리에 그늘이 져요.',
  useLabel:'가람에게 보이기',doneTitle:'첫 꽃이 피었어요',
  help:(s,e)=>'← → 화분 선택 · ↑ ↓ 발 걷기 / 세우기 / 차양 · '+e.key+' 확인',
  act:planterAct,advice:planterAdvice,hint:planterHint,draw:drawBeds,
  valid(s){
   if(!s||!int(s.step,3)||typeof s.bloom!=='boolean')return false;
   const r=rows[s.step],n=r.shade.length;
   return int(s.at,n)&&list(s.canopy,n,3)&&(!s.bloom||s.step===2&&protectedRow(r,s.canopy));
  },
  click(s,x,y){
   if(confirmHit(x,y))return 'use';
   const i=Math.floor((x-20)/184);
   if(!int(i,s.canopy.length)||y<53||y>313)return;
   return i===s.at?'up':toward(s.at,i);
  }
 };

 // The long bench. Move a stool's neighbour into its place, then pass bread
 // one seat at a time. The empty setting belongs to whoever arrives late.
 const guests=['오토','빈자리','가람','레온','나'];
 // TownDays maps the 'guard' role to Otto's atlas from this camp.
 const ids=['guard','','gara','leon',''];
 const placeName=['창가','창가','난롯가','등불 아래','등불 아래'];
 const inPlace=(id,i)=>i<2?id<2:i===2?id===2:id>=3;
 const setTable=s=>s.bench.every(inPlace);
 function supper(){
  return {step:0,at:0,bench:[3,2,4,0,1],bread:[0,0,0,0,0],light:-1,seated:false};
 }
 function tableAdvice(s){
  if(!s.step){
   // All seats left of the first mismatch are final. Slide an eligible
   // neighbour one position towards that gap, preserving the fixed prefix.
   const i=s.bench.findIndex((guest,j)=>!inPlace(guest,j));
   if(i<0)return 'use';
   const j=s.bench.findIndex((guest,k)=>k>i&&inPlace(guest,i));
   return j===s.at?'up':toward(s.at,j);
  }
  if(s.step===1){
   // A positive prefix surplus must cross to the right. A negative one
   // needs bread from the right. Empty intervening plates count as relays.
   const i=s.bread.findIndex(q=>q!==2);
   if(i<0)return 'use';
   const j=s.bread[i]>2?i:s.bread.findIndex((q,k)=>k>i&&q>0);
   return s.at!==j?toward(s.at,j):i===j?'down':'up';
  }
  return toward(s.at,s.light===-1?s.bench.indexOf(1):s.bench.indexOf(4));
 }
 function supperHint(s,e){
  const cmd=tableAdvice(s);
  if(cmd==='use')return e.key+' · '+['다들 자리를 찾았어요. 빵을 내오세요.','두 조각씩 놓였어요. 이제 마중 등을 켜세요.',s.light<0?'이 창에 등을 걸면 밖에서도 보여요.':'이제 내 자리에 앉아요.'][s.step];
  if(cmd==='up'||cmd==='down')return arrow[cmd]+' '+(cmd==='up'?'왼쪽':'오른쪽')+'으로 '+(s.step?'빵 한 조각을 넘겨요.':'의자를 한 칸 옮겨요.');
  return arrow[cmd]+' '+(cmd==='left'?'왼쪽':'오른쪽')+'으로 한 자리 옮겨요. '+(s.step===2?(s.light<0?'빈자리 쪽 창으로 가요.':'내 의자를 찾아요.'):s.step?'빵을 손에서 손으로 나눠요.':'옮길 의자를 찾아요.');
 }
 function supperAct(s,cmd){
  if(s.seated)return won('다섯 번째 몫은 따뜻하게 덮어 뒀어요.');
  const i=s.at;
  if(cmd==='left'||cmd==='right'){
   s.at=go(i,cmd==='right'?1:-1,5);
   return note(placeName[s.at]+' · '+guests[s.bench[s.at]]+(s.step===1?' · 빵 '+s.bread[s.at]+'조각':''));
  }
  if(cmd==='up'||cmd==='down'){
   const j=go(i,cmd==='up'?-1:1,5);
   if(i===j)return note('여기가 식탁 끝이에요. 반대쪽으로 옮겨 보세요.','bad');
   if(!s.step){
    [s.bench[i],s.bench[j]]=[s.bench[j],s.bench[i]];s.at=j;
    return setTable(s)?note('자리를 다 정했어요. 레온이 빵을 내옵니다.','chime'):
     note('의자를 옆자리와 바꿨어요. 앉기 좋은 자리에 불이 들어와요.');
   }
   if(s.step===1){
    if(!s.bread[i])return note('접시가 비었어요. 빵이 있는 쪽에서 한 조각 받아 와요.','bad');
    s.bread[i]--;s.bread[j]++;s.at=j;
    return s.bread.every(q=>q===2)?note('모두 두 조각씩 받았어요. 늦게 오는 사람 몫도요.','chime'):
     note(guests[s.bench[j]]+' 쪽으로 빵을 넘겼어요. 이걸 한 번 더 넘길 수도 있어요.');
   }
   return note(s.light<0?'오토 곁이나 빈자리 쪽 창에 등을 걸어요.':'이제 내 자리에 가서 앉아요.');
  }
  if(cmd!=='use')return {};
  if(!s.step){
   if(!setTable(s))return note('창가 두 자리엔 오토와 빈 의자, 난롯가엔 가람, 나머지 두 자리엔 레온과 내가 와야 해요.','bad');
   s.step=1;s.at=2;s.bread=[1,0,6,2,1];
   return note('빵이 멀리까지 닿지 않아요. 옆으로 한 조각씩 건네서 빈자리까지 두 조각씩 나눠요.','chime');
  }
  if(s.step===1){
   if(!s.bread.every(n=>n===2))return note('두 조각을 못 받은 접시가 남았어요. 옆에서 하나씩 건네주세요.','bad');
   s.step=2;s.at=2;
   return note('어두워졌어요. 마중 등을 걸 창을 정한 뒤 내 자리에 앉아요.','chime');
  }
  if(s.light===-1){
   if(i>1)return note('왼쪽 창가 두 자리 중 한 곳에 등을 걸어요.','bad');
   s.light=i;
   return note(s.bench[i]===1?'빈 의자에 불빛이 내려앉아요. 레온이 내 의자를 빼 줍니다.':'오토가 불빛 아래서 손을 흔들어요. 레온이 내 의자를 빼 줍니다.','good');
  }
  if(s.bench[i]!==4)return note('등은 켜졌어요. 레온 옆의 내 자리에 앉아 보세요.','bad');
  s.seated=true;return won('빵을 반으로 가르자 고소한 김이 올라와요. 저쪽 창문에도 불이 하나 켜집니다.');
 }
 const table={
  title:'마중 나온 사람들',souvenir:supperGift,goals:['창가에 자리 내기','빵을 건네는 손','창가의 마중 등'],
  intro:['발소리가 날 때마다 오토가 일어서서 창밖을 보더구나.',
   '@따뜻한 걸 좀 먹고 오라니까 자기는 마중 나와 있는 중이래요.',
   '가람도 저 녀석이 밥을 먹어야 자기도 먹겠다지 뭐냐.',
   '@그럼 여기서 먹죠. 창가에 의자를 하나 더 놓으면 늦게 온 사람도 같이 앉을 수 있잖아요.'],
  outro:s=>[s.bench[s.light]===1?'빈 의자에 불이 비치니 길에서도 자리가 남은 게 보이겠구나.':'오토가 빵을 먹으면서 손을 흔들더구나. 입가에 부스러기가 잔뜩 묻었어.',
   '@제 의자는 누가 빼 놓으셨어요?',
   '내가. 마중 나온 사람 중에 제일 늦게 앉는 녀석이 있거든.',
   '@+저도 옆에 계신 분이 드셔야 먹으려고요. 빵 좀 떼어 드릴까요?'],
  start:'가람은 난롯가에, 오토와 빈 의자는 창가에 둬요. 레온과 나는 등불 아래 앉아요.',
  keepsake:s=>s.bench[s.light]===1?'빈자리의 등':'오토의 톱니등',
  useLabel:'확인',doneTitle:'마중상이 차려졌어요',
  help(s,e){
   if(s.step===2)return '← → 자리 선택 · '+e.key+(s.light<0?' 창가 두 곳 중 한 곳에 마중 등 달기':' 내 자리에 앉기');
   return '← → 자리 선택 · ↑ 왼쪽 / ↓ 오른쪽으로 '+(s.step?'빵 한 조각 건네기':'의자 맞바꾸기')+' · '+e.key+' 확인';
  },
  initial:supper,act:supperAct,advice:tableAdvice,hint:supperHint,draw:drawTable,
  valid(s){
   if(!s||!int(s.step,3)||!int(s.at,5)||!int(s.light+1,3)||!Number.isInteger(s.light)||typeof s.seated!=='boolean'||
     !list(s.bench,5,5)||new Set(s.bench).size!==5||!list(s.bread,5,11))return false;
   if(s.step<2&&(s.light!==-1||s.seated))return false;
   if(!s.step)return s.bread.every(q=>!q);
   if(!setTable(s))return false;
   if(s.step===1)return s.bread.reduce((n,q)=>n+q,0)===10;
   return s.bread.every(q=>q===2)&&(!s.seated||s.light!==-1&&s.bench[s.at]===4);
  },
  click(s,x,y){
   if(confirmHit(x,y))return 'use';
   const i=Math.floor((x-20)/184);
   if(!int(i,5)||y<50||y>313)return;
   if(s.step<2&&y>=261&&Math.abs(x-center(i))>42&&i===s.at)return x<center(i)?'up':'down';
   return sideKey(s,i,5);
  }
 };
 // Sprites are built on a 2px grid to keep all silhouettes legible at the
 // smallest supported resolution. Label regions stay out of the art strip.
 const center=i=>112+i*184;
 function box(g,x,y,w,h,col){
  g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h);
 }
 function halo(g,x,y,r,c){
  const grad=g.createRadialGradient(x,y,1,x,y,r);
  grad.addColorStop(0,c);grad.addColorStop(1,'#feac3400');
  box(g,x-r,y-r,2*r,2*r,grad);
 }
 function beam(g,x,y,w,h){
  box(g,x,y,w,h,ink);box(g,x+2,y+2,w-4,h-4,'#6a3e32');
  box(g,x+2,y+2,w-4,4,'#e6a56b');box(g,x+2,y+6,w-4,4,'#ab5f3e');
  for(let j=16;j<w-15;j+=20){
   box(g,x+j,y+5+(j%3)*2,6+j%10,2,'#8e5031');
   box(g,x+j-6,y+h-6,7,2,'#4a302d');
  }
  for(const i of [5,w-10]){
   box(g,x+i,y+5,5,5,'#38252b');box(g,x+i,y+5,4,3,'#ffe097');
  }
 }
 function spark(g,x,y,col){
  box(g,x-1,y-6,2,12,col);box(g,x-5,y-1,10,2,col);box(g,x-2,y-2,4,4,warm);
 }
 function leaf(g,x,y,dir,c,light){
  for(let i=0;i<6;i++){
   const dx=x+dir*i*3;
   box(g,dx,y-i*2,4,3+(i>0&&i<5?5:1),'#133535');
   box(g,dx,y-i*2,3,3+(i>0&&i<5?3:0),c);
   box(g,dx,y-i*2,3,2,light);
  }
 }
 function plant(g,x,y,fern,healthy,flower,t){
  // Clay lip and wet earth.
  box(g,x-40,y-1,80,4,'#281f2b80');
  const glaze=fern?['#29465b','#467f89','#64b7b2','#d5fff4']:['#682c31','#b65334','#eb9254','#ffe4a1'];
  for(let i=0;i<7;i++){
   const w=25+i*2;
   box(g,x-w,y-6*i-6,w*2,6,ink);
   box(g,x-w+3,y-6*i-6,w*2-6,6,glaze[0]);
   box(g,x-w+7,y-6*i-6,w*2-22,6,glaze[1]);
   box(g,x-w+10,y-6*i-6,5,6,glaze[2]);
  }
  box(g,x-42,y-44,84,15,ink);box(g,x-39,y-42,78,10,glaze[1]);
  box(g,x-38,y-42,76,3,glaze[3]);box(g,x-33,y-47,66,5,'#432423');
  for(let i=-2;i<=2;i++){
   const xx=x+10*i;
   box(g,xx-3,y-19,6,4,glaze[2]);box(g,xx-1,y-21,2,8,glaze[3]);
   box(g,xx,y-47+(i%2)*2,6,2,'#966943');
  }
  for(const d of [-1,1])leaf(g,x+d*5,y-46,d,'#348251','#9bdc71');
  const offset=healthy?Math.round(Math.sin(t*2+x)*2):6;
  const col=fern?'#4ec597':'#65b44e',light=fern?'#bdffe3':'#e8fa8b';
  const n=healthy?9:6;
  for(let i=0;i<n;i++){
   const xx=x+Math.round(i*offset/n),yy=y-49-i*4;
   box(g,xx-3,yy,6,6,'#143934');box(g,xx-1,yy,3,5,light);
   if(i>1&&i%2===0&&(fern||i===4)){
    for(const d of [-1,1])leaf(g,xx+d*2,yy,d,col,light);
   }
  }
  if(!fern){
   const xx=x+offset,yy=y-52-n*4;
   if(flower||healthy){
    for(const [dx,dy] of [[0,-10],[10,-3],[-10,-3],[-7,8],[7,8]]){
     box(g,xx+dx-6,yy+dy-6,13,13,'#874c46');
     box(g,xx+dx-5,yy+dy-5,11,10,flower?'#fff7d7':'#ffcb85');
     box(g,xx+dx-3,yy+dy-5,8,5,'#fffde2');
    }
    box(g,xx-6,yy-5,13,12,'#db713e');box(g,xx-4,yy-4,8,8,'#fff067');
   }else{
    box(g,xx-4,yy-7,10,16,'#f4985b');box(g,xx-2,yy-9,5,13,warm);
   }
  }
 }
 function reeds(g,x,mode,dir){
  if(!mode)return;
  if(mode===1){
   const side=x+dir*51;
   box(g,side-18,106,36,118,ink);
   for(let i=-2;i<=2;i++){
    const dx=side+i*6;
    box(g,dx-2,109,5,112,'#a96333');box(g,dx-2,109,2,112,'#ffdc80');
    for(const y of [119,143,176,205])box(g,dx-2,y+i,5,3,'#754833');
   }
   for(const y of [126,190])beam(g,side-21,y,42,13);
   box(g,side-17,104,34,4,'#d7f8ff');box(g,side-12,102,16,3,warm);
  }else{
   for(const d of [-1,1]){
    box(g,x+d*51-3,124,8,100,ink);box(g,x+d*51-1,124,4,100,'#ce8857');
   }
   for(let j=0;j<5;j++){
    const w=47+j*4;box(g,x-w,105+j*4,w*2,5,'#352c30');
    box(g,x-w+2,105+j*4,w*2-4,3,j%2?'#ca8440':'#fbc477');
   }
   beam(g,x-66,123,132,12);
   for(let j=0;j<8;j++)box(g,x-60+16*j,135,8,4+j%3*2,'#db9e4b');
  }
 }
 function marker(g,x,y,picked){
  if(picked)for(let i=0;i<4;i++)box(g,x-8+i*2,y+i*2,16-i*4,3,gold);
 }
 function footer(g,e,line,action,ready){
  const a=town.art;
  a.panel(g,16,320,720,44);
  e.label(line,376,342,warm,16);
  a.panel(g,744,320,200,44,ready);
  const title=(e.key||'확인')+' · '+action;
  e.label(title,844,342,ready?gold:mint,title.length>16?13:16);
 }
 function drawBeds(g,s,e){
  const art=town.art,t=e.time||0,r=rows[s.step],n=r.shade.length;
  const direction=v=>v===1?'→':'←';
  box(g,0,52,960,264,'#1e39542e');
  for(let i=0;i<47;i++){
   const x=((i*133+Math.round(t*r.wind*20))%956+956)%956;
   box(g,x,48+((i*91+t*14)%236),2+i%3,3,'#d2f5ffad');
  }
  art.panel(g,16,8,928,38);
  e.label('세운 발의 그림자  '+direction(r.shadow)+'  한 칸',180,27,gold,16);
  e.label(r.wind?'바람  '+direction(r.wind)+'   발이 선 곳과 그 옆 한 칸 보호':'바람이 잔잔해요',511,27,blue,16);
  e.label('차양은 그 아래만 그늘',816,27,warm,15);
  if(n<5){
   const x=n===3?753:849;
   beam(g,x-76,251,152,18);
   art.person(g,'gara',x,252,117,-1,t);
   art.panel(g,x-84,62,168,62);
   e.label(n===3?'볕은 별꽃에,':'바람 부는 쪽을',x,80,gold,16);
   e.label(n===3?'그늘은 고사리에.':'먼저 보게.',x,105,warm,16);
   e.label('가람',x,287,warm,16);
  }
  for(let i=0;i<n;i++){
   const x=center(i),p=exposure(r,s.canopy,i),active=s.at===i;
   art.panel(g,x-88,54,176,255,active);
   box(g,x-84,90,168,135,p.shade?'#132336ae':'#dca86226');
   if(!p.shade){
    halo(g,x,131,62,'#ffdb7a6a');
    for(let d=0;d<17;d++)box(g,x-48+r.shadow*d*3,91+d*6,40,6,'#ffec9926');
   }
   if(!p.sheltered)for(let j=0;j<4;j++){
    const dx=x-75+((Math.floor(t*62)+37*j)%114);
    box(g,dx,134+j*16,26,2,'#e3f7ffaf');box(g,dx+11,130+j*16,23,2,'#99dbeb9c');
   }
   e.label((i+1)+'  '+(r.shade[i]?'고사리 · 그늘':'별꽃 · 볕'),x,73,r.shade[i]?blue:gold,16);
   marker(g,x,88,active);
   reeds(g,x,s.canopy[i],r.shadow);
   plant(g,x,224,r.shade[i],p.ok,s.bloom,t);
   beam(g,x-82,224,164,14);
   if(p.ok){
    art.gem(g,x+66,106,mint);
    if(s.bloom)spark(g,x-39,133+Math.round(6*Math.sin(t*3)),gold);
   }
   e.label(p.ok?'잘 자라요':!p.sheltered?'찬바람이 불어요':p.shade?'볕이 필요해요':'그늘이 필요해요',x,255,p.ok?mint:'#ffc2a0',15);
   box(g,x-73,273,146,27,active?'#835727':'#233d3d');
   e.label(screens[s.canopy[i]],x,286,active?gold:warm,16);
  }
  footer(g,e,s.bloom?'끝 줄의 별꽃까지 모두 활짝 피었어요.':r.wind?'찬바람을 막으면서 각 모종에 맞는 볕과 그늘을 내주세요.':'별꽃은 볕을, 고사리는 그늘을 좋아해요. 선택한 화분을 다시 눌러도 돼요.',
   s.bloom?'계속':'가람에게 보이기',protectedRow(r,s.canopy));
 }
 function lantern(g,x,y,t,bright){
  box(g,x-2,46,4,y-46,'#e0b782');
  if(bright)halo(g,x,y+7,56,'#ffd476ba');
  box(g,x-14,y-7,28,30,ink);box(g,x-11,y-5,22,27,'#e28a3f');
  box(g,x-9,y-2,18,20,bright?'#ffef93':'#755348');
  if(bright){
   box(g,x-4,y+5,8,11,'#fffde2');
   box(g,x-2,y+1+Math.round(2*Math.sin(4*t)),4,8,'#fffde2');
  }
  for(const k of [-8,8])box(g,x+k-1,y-9,2,29,'#7e4227');
  beam(g,x-18,y-12,36,12);box(g,x-16,y+18,32,5,ink);box(g,x-11,y+20,22,2,'#da9840');
 }
 function loaf(g,x,y){
  box(g,x-17,y-6,34,10,ink);box(g,x-14,y-10,28,17,'#642e29');
  box(g,x-13,y-9,26,13,'#cd6734');box(g,x-16,y-5,32,8,'#de8c40');
  box(g,x-10,y-10,20,3,'#ffe39a');
  for(const k of [-8,0,8]){
   box(g,x+k-1,y-7,5,3,'#fff4ac');box(g,x+k-4,y-4,5,3,'#ffc969');
  }
 }
 function drawTable(g,s,e){
  const art=town.art,t=e.time||0;
  art.panel(g,16,8,928,38);
  e.label(s.seated?'빈자리의 빵을 덮어 두고, 다 같이 늦은 저녁을 먹어요.':!s.step?'창가엔 오토와 빈 의자, 난롯가엔 가람, 등불 아래엔 레온과 내 자리':
   s.step===1?'접시마다 빵 두 조각씩. 늦게 올 사람 몫도 남겨요.':
   s.light<0?'왼쪽 두 창 중 마중 등을 걸 곳을 골라요.':'내 의자를 찾아 앉아요. 다들 기다리고 있어요.',480,27,gold,18);
  for(let i=0;i<5;i++){
   const x=center(i),active=i===s.at,id=s.bench[i];
   const right=!s.step?inPlace(id,i):s.step===1?s.bread[i]===2:s.light<0?i<2:s.seated&&id===4;
   art.panel(g,x-88,54,176,255,active);
   box(g,x-79,81,158,115,i<2?'#2038529c':'#572f2984');
   if(i<2){
    for(let j=-1;j<=1;j++){
     box(g,x+j*46-3,85,6,83,'#955f43');
     if(j)box(g,x+j*23-19,88,39,76,'#477486a0');
    }
    for(let j=0;j<6;j++)box(g,x-39+13*j,111+(j*31)%39,3,3,'#fff4b7');
    beam(g,x-55,87,110,13);beam(g,x-55,155,110,13);
    if(i===s.light)lantern(g,x-55,104,t,true);
   }else if(i===2){
    halo(g,x+46,173,42,'#ffba59af');
    for(let j=0;j<7;j++){
     const h=18+Math.floor(6*Math.sin(t*6+j))+Math.min(j,6-j)*7;
     box(g,x+30+j*6,184-h,7,h,'#ce4b2b');
     box(g,x+30+j*6,193-h,6,h-9,j%2?'#ffb743':'#ffed6e');
    }
    beam(g,x+23,182,62,14);
   }else lantern(g,x+55,105,t,true);
   // A single long tabletop connects the five place settings.
   const sitting=s.seated&&id!==1;
   beam(g,x-36,140,72,15);
   for(const dx of [-28,18]){
    box(g,x+dx,152,10,54,'#643126');box(g,x+dx,152,3,54,'#c7844b');
   }
   if(id===4)e.actor(x,214+(sitting?12:0),-1,0,.92);
   else if(id!==1)art.person(g,ids[id],x,217+(sitting?12:0),113,i<2?1:-1,t);
   e.label(placeName[i],x,71,i<2?blue:gold,15);
   marker(g,x,82,active);
   box(g,x-92,192,184,53,'#502c25');box(g,x-92,195,184,46,'#a16142');
   for(let j=0;j<9;j++)box(g,x-88+j*18,201+(i*11+j*17)%36,14+j,2,'#cc8856');
   beam(g,x-92,239,184,15);
   box(g,x-53,204,106,30,'#2c2530');box(g,x-57,208,114,21,'#41323a');
   box(g,x-50,206,100,23,'#f4e3b0');box(g,x-54,210,108,16,'#dfd6ad');
   box(g,x-46,210,92,16,'#7daf9e');
   const count=s.bread[i];
   for(let j=0;j<count;j++){
    const k=Math.floor(j/3),n=Math.min(count-3*k,3);
    loaf(g,x+(j%3-(n-1)/2)*28,218-k*10);
   }
   if(s.seated&&id===1){
    box(g,x-37,207,74,20,'#376787');box(g,x-33,205,66,12,'#7fb4bd');
    for(const dx of [-11,6])box(g,x+dx,205,4,22,warm);
   }
   if(right)art.gem(g,x+65,178,mint);
   if(active&&s.step<2){
    for(const d of [-1,1]){
     if(!int(i+d,5))continue;
     box(g,x+d*63-19,264,38,36,'#8a5b32');
     e.label(d<0?'◀':'▶',x+d*63,282,gold,19);
    }
   }
   e.label(guests[id]+(s.step===1?' · '+count:''),x,282,right?mint:warm,16);
  }
  const line=!s.step?'이웃끼리 의자를 바꿔요. 제자리를 찾으면 초록 불이 켜져요.':
   s.step===1?'빵을 받으면 건넨 방향으로 선택도 옮겨 가요. 같은 쪽으로 계속 넘겨도 돼요.':
   s.seated?'문밖에서 발소리가 들려요.':s.light<0?'오토 곁의 창과 빈 의자 곁의 창 중 어디가 잘 보일까요?':'레온이 빼 둔 의자가 내 자리예요.';
  footer(g,e,line,!s.step?'자리 확정':s.step===1?'빵 나누기 완료':s.light===-1?'등 달기':s.seated?'계속':'앉기',tableAdvice(s)==='use');
 }


 // Opaque pixels only. These also appear at a smaller scale on the town stand.
 function seedGift(g,s,t=0){
  const fern=s?.canopy?.[1]===2,sw=!!s&&!fern;
  const x=sw?40:48;
  if(fern){
   for(const side of [15,76]){
    box(g,side,19,7,65,ink);box(g,side+2,19,3,63,'#e4aa64');
   }
   for(let i=0;i<5;i++){
    box(g,22-i*3,9+i*3,52+i*6,5,ink);
    box(g,24-i*3,11+i*3,48+i*6,3,i%2?'#d0763c':'#ffd979');
   }
   beam(g,9,22,78,12);
  }else if(sw){
   for(let j=0;j<3;j++){
    const v=58+j*8;
    box(g,v,24-j*3,10,57+j*3,ink);
    box(g,v+2,26-j*3,6,53+j*3,'#bf733d');box(g,v+2,26-j*3,3,53+j*3,'#ffdf99');
   }
   for(const y of [31,63])beam(g,54,y,33,13);
  }
  const pot=fern?['#23385c','#378f97','#95ffdf']:['#682338','#c76735','#ffd386'];
  for(let j=0;j<6;j++){
   box(g,x-16-j,82-j*4,32+j*2,5,ink);
   box(g,x-13-j,81-j*4,26+j*2,4,pot[0]);
   box(g,x-11-j,81-j*4,17+j*2,4,pot[1]);
   box(g,x-9-j,81-j*4,5,4,pot[2]);
  }
  beam(g,x-26,57,52,12);
  box(g,x-23,59,46,7,pot[1]);box(g,x-23,59,46,3,pot[2]);
  box(g,x-20,55,40,4,'#40272a');
  const sway=Math.round(1.5*Math.sin(t*2));
  box(g,x-3,fern?43:27,7,fern?15:31,'#16352f');
  box(g,x-1,fern?42:26,3,fern?15:31,'#bbeb79');
  for(let j=0;j<(sw?1:2);j++)for(const d of [-1,1]){
   leaf(g,x+d*3+sway,54-j*(fern?7:13),d,fern?'#359c87':'#569c45',fern?'#abffe7':'#daf67e');
  }
  if(sw){
   for(const [dx,dy] of [[0,-11],[11,-3],[7,9],[-7,9],[-11,-3]]){
    box(g,x-7+dx+sway,20+dy,14,14,'#954431');
    box(g,x-5+dx+sway,22+dy,10,10,'#fff6cb');
    box(g,x-4+dx+sway,22+dy,8,4,'#fff');
   }
   box(g,x-6+sway,21,12,12,'#da6a2b');box(g,x-4+sway,23,8,8,'#ffed58');
  }else if(!s){
   box(g,x-6+sway,13,13,18,ink);box(g,x-4+sway,15,9,14,'#ffa755');
   box(g,x-4+sway,15,5,8,'#fff3ce');
  }
  spark(g,sw?15:66,fern?44:19,gold);
 }
 function supperGift(g,s,t=0){
  const covered=s?.bench?.[s.light]===1;
  const x=!s?48:covered?34:42;
  const hot=!s?'#7cb8c1':covered?'#ffb938':'#e96328';
  box(g,x-11,9,22,6,ink);
  for(const j of [-11,6]){
   box(g,x+j,11,6,17,ink);box(g,x+j+2,11,2,18,'#f4be68');
  }
  box(g,x-9,11,19,3,'#ffd37b');
  box(g,x-18,32,36,41,ink);box(g,x-15,35,30,35,hot);
  box(g,x-12,37,24,30,!s?'#386176':'#ffe162');
  if(s){
   const h=12+Math.round(3*Math.sin(4*t));
   box(g,x-6,60-h,12,h+4,'#fffccd');box(g,x-2,54-h,5,h,'#fffedf');
  }else box(g,x-9,40,4,13,'#c6faff');
  for(const j of [-14,10]){
   box(g,x+j,35,4,34,'#74352d');box(g,x+j,35,2,34,'#dda849');
  }
  box(g,x-12,19,24,7,ink);box(g,x-10,20,20,6,'#cc7637');
  beam(g,x-23,24,46,13);
  beam(g,x-21,68,42,13);
  if(covered){
   // A parcel under a blue checked cloth, tucked behind the lit window.
   box(g,38,69,49,16,ink);box(g,40,71,45,11,'#c17a40');
   box(g,44,60,37,12,ink);box(g,41,65,43,11,'#41799d');
   box(g,46,62,33,11,'#6ab5cc');
   for(const i of [49,64,75])box(g,i,62,4,13,'#caf8f7');
   box(g,43,66,39,4,'#fff6d9');
   box(g,53,53,17,9,ink);box(g,55,55,13,6,'#d9ad57');
   spark(g,71,36,gold);
  }else if(s){
   const cx=69,cy=68;
   for(const [dx,dy] of [[-4,-18],[-4,10],[-18,-4],[10,-4],[-14,6],[6,-14],[6,6],[-14,-14]]){
    box(g,cx+dx,cy+dy,8,8,ink);box(g,cx+dx+1,cy+dy+1,6,6,'#ffc067');
   }
   for(const [r,col] of [[13,'#502433'],[11,'#ffe495'],[8,'#e38738'],[5,ink],[3,'#86dad9']]){
    box(g,cx-r,cy-r+3,2*r,2*r-6,col);box(g,cx-r+3,cy-r,2*r-6,2*r,col);
   }
   spark(g,73,22,gold);
  }else loaf(g,60,77);
 }

 town.register(4,beds);
 town.register(5,table);
})();
