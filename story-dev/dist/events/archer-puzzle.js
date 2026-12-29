'use strict';
// Four signal posts along the archer's road. Only act() writes to the local
// checkpoint. Every shot, tide and lantern can be inspected without a timer.
(()=>{
 const add=(key,scene)=>window.LeafRoadCases.register(key,scene);
 const limit=(x,a,b)=>Math.min(b,Math.max(a,x)),mod=(x,n)=>(x%n+n)%n;
 const keys=['up','right','down','left'],glyph=['↑','→','↓','←'];
 const dx=[0,1,0,-1],dy=[-1,0,1,0];
 const say=(note,fx='move')=>({note,fx}),bad=s=>say(s,'bad');
 function next(s,init,note,win){
  if(s.step===2){s.done=true;return {won:true,note:win,fx:'chime'}}
  Object.assign(s,init(s.step+1));return say(note,'good');
 }
 const ink='#211e2c',edge='#522f30',bark='#925336',tan='#c6814e',cream='#fff2cf',gold='#ffce62',sea='#72f2da',red='#ff906c',ice='#aae5ff';
 const point=(g,x,y,w,h,c)=>{
  if(w<=0||h<=0)return;
  g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 };
 function line(g,x,y,X,Y,c,w=3){
  const n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))/2)||1;
  g.fillStyle=c;
  for(let i=0;i<=n;i++)g.fillRect(Math.round(x+(X-x)*i/n-w/2),Math.round(y+(Y-y)*i/n-w/2),w,w);
 }
 function sprite(g,x,y,rows,dyes,z=3){
  x=Math.round(x-rows[0].length*z/2);y=Math.round(y-rows.length*z/2);
  rows.forEach((r,i)=>{for(let j=0;j<r.length;){
   let end=j+1;while(r[end]===r[j])end++;
   if(dyes[r[j]])point(g,x+j*z,y+i*z,(end-j)*z,z,dyes[r[j]]);
   j=end;
  }});
 }
 function panel(g,x,y,w,h,bg='#132d32',rim='#d59a51'){
  point(g,x+4,y,w-8,h,ink);point(g,x,y+4,w,h-8,ink);
  point(g,x+5,y+2,w-10,h-4,rim);point(g,x+2,y+5,w-4,h-10,rim);
  point(g,x+5,y+4,w-10,h-8,bg);point(g,x+4,y+6,w-8,h-12,bg);
  for(const X of [x+6,x+w-10])for(const Y of [y+6,y+h-10])point(g,X,Y,4,4,rim);
 }
 function wood(g,x,y,w,h){
  point(g,x,y,w,h,ink);point(g,x+2,y+2,w-4,h-4,edge);
  point(g,x+3,y+3,w-6,h-8,bark);point(g,x+3,y+3,w-6,3,tan);
  if(w>=32)for(let i=0;i<w-30;i+=37)point(g,x+8+i,y+8+i%5,12+i%8,2,i%2?tan:edge);
 }
 function blink(g,x,y,t,c=gold){
  const u=Math.sin(t*4),a=u>.72?8:u>0?5:3;
  point(g,x-1,y-a,3,2*a,c);point(g,x-a,y-1,2*a,3,c);point(g,x-2,y-2,5,5,cream);
 }
 function box(g,x,y,w,h,c=gold){
  for(const a of [-1,1])for(const b of [-1,1]){
   const l=x+a*w/2,r=y+b*h/2;
   for(const [z,color] of [[8,ink],[4,c]]){
    line(g,l,r,l-a*14,r,color,z);line(g,l,r,l,r-b*11,color,z);
   }
  }
 }
 function head(g,e,left,right){
  panel(g,18,9,924,39,'#102f31','#ba8e54');
  e.label(left,39,29,gold,18,'left');e.label(right,920,29,cream,17,'right');
 }
 function wave(g,x,y,w,h,t){
  point(g,x,y,w,h,'#143e54');
  for(let i=0;i<Math.floor(w*h/590);i++){
   const seed=Math.imul(i+47,0x45d9f3b)>>>0;
   const a=x+Math.floor(((seed>>>9)+Math.sin(t*2+i)*6+w)%w),b=y+((seed^(seed>>>13))>>>0)%h;
   point(g,a,b,Math.min(x+w-a,6+i%20),2,['#3f939e','#26697d','#296177','#24526a'][i%4]);
  }
 }
 // The projectile follows the exact samples used for hit detection. The
 // preview stops at the first branch, so the next gap has to be read in turn.
 const shots=[
  {name:'꺼진 화로',aim:2,pull:3,trees:[.44],start:[0,0]},
  {name:'연통 옆 고리',aim:1,pull:5,trees:[.28,.73],start:[3,2]},
  {name:'횃불걸이',aim:4,pull:2,trees:[.24,.56,.78],start:[1,5]}
 ];
 const landing=p=>544+67*p;
 const flight=(s,x)=>{
  const u=(x-143)/(landing(s.pull)-143);
  return 233+29*u-4*(39+s.aim*33)*u*(1-u);
 };
 function shot(step=0){const [aim,pull]=shots[step].start;return {step,aim,pull}}
 function path(s){
  const goal=shots[s.step],end=landing(s.pull),dest=landing(goal.pull);
  const stems=goal.trees.map(t=>{const x=Math.round(143+(dest-143)*t);return {x,y:Math.round(flight(goal,x))}});
  const hit=stems.find(b=>b.x<end&&Math.abs(flight(s,b.x)-b.y)>19);
  return {stems,hit,end,dest,win:!hit&&dest===end};
 }
 const shootHint=s=>{
  const o=shots[s.step];
  if(o.pull!==s.pull)return (o.pull>s.pull?'→':'←')+' 힘을 '+(o.pull+1)+'칸에 맞춰 깃이 고리까지 닿게 해요.';
  if(o.aim!==s.aim)return (o.aim>s.aim?'↑':'↓')+' 높이를 '+(o.aim+1)+'칸에 맞추면 가지 사이로 지나가요.';
  return '이제 사용을 눌러 흰 깃 화살을 쏘세요.';
 };
 function shoot(s,k){
  if(s.done)return;
  if(k.startsWith('aim'))s.aim=limit(+k.slice(3),0,4);
  else if(k.startsWith('pull'))s.pull=limit(+k.slice(4),0,5);
  else if(k==='use'){
   const a=path(s);
   if(a.hit)return bad(flight(s,a.hit.x)<a.hit.y?'위쪽 가지에 맞았어요. 힘이나 높이를 바꿔요.':'아래쪽 가지에 걸렸어요. 힘이나 높이를 바꿔요.');
   if(!a.win)return bad(a.end<a.dest?'표적 앞에 떨어졌어요. 힘을 더 주세요.':'표적을 넘겼어요. 힘을 조금 빼세요.');
   return next(s,shot,'흰 깃이 걸렸어요. 다음 고리에 신호를 보내요.','세 깃이 펄럭여요. 새들이 나팔 소리를 벗어나요.');
  }else{
   const i=keys.indexOf(k);if(i<0)return;
   s.pull=limit(s.pull+dx[i],0,5);s.aim=limit(s.aim-dy[i],0,4);
  }
  return say('높이 '+(s.aim+1)+'칸 · 힘 '+(s.pull+1)+'칸');
 }
 function feather(g,x,y,dir=1){
  line(g,x-19,y-4*dir,x+17,y+4*dir,ink,6);line(g,x-19,y-4*dir,x+17,y+4*dir,gold,2);
  for(let i=0;i<3;i++)line(g,x-18+i*4,y-4*dir-5,x-14+i*4,y-3*dir+4,cream,3);
  line(g,x+12,y+dir*2-5,x+20,y+dir*4,ice);line(g,x+12,y+dir*2+5,x+20,y+dir*4,ice);
 }
 function branch(g,x,y,h,down){
  const d=down?1:-1;
  const off=(i)=>Math.round(Math.sin(i/22)*3)*2;
  for(let i=0;i<h-3;i+=5){
   const l=x+off(i)-15;
   point(g,l,y+i*d-(down?0:5),30,6,ink);point(g,l+3,y+i*d-(down?0:5),23,6,edge);
   point(g,l+7,y+i*d-(down?0:5),9+i%6,6,bark);point(g,l+8,y+i*d-(down?0:5),3,6,tan);
  }
  for(const sign of [-1,1]){
   const yy=y+(h-20)*d;
   line(g,x,yy,x+sign*24,yy-d*13,ink,8);line(g,x,yy,x+sign*24,yy-d*13,bark,4);
   for(let j=0;j<4;j++){
    const X=x+sign*(12+j*5),Y=yy-d*(10+j*4);
    line(g,X,Y,X+sign*10,Y+5,ink,9);line(g,X,Y,X+sign*10,Y+5,'#427649',5);
    point(g,X-1,Y-2,6,3,'#b9d266');
   }
  }
  wood(g,x-18,y+h*d-(down?10:0),36,10);
 }
 function shootDraw(g,s,e){
  const t=e.time,launch=e.action==='use'&&e.prev&&!e.prev.done&&e.elapsed<.65;
  const u=launch?e.prev:s,a=path(u),o=shots[u.step],end=a.hit?.x??a.end;
  for(const b of a.stems){
   if(b.y-23>50)branch(g,b.x,41,b.y-23-41,true);
   branch(g,b.x,307,307-b.y-23,false);
   for(const sign of [-1,1])point(g,b.x-7,b.y+sign*23-2,15,4,sea);
  }
  for(let x=0;x<960;x+=96){wood(g,x,297,96,24);point(g,x,297,96,3,'#9fbb57')}
  e.actor(102,299,1,0,.83);
  const x=a.dest;
  wood(g,x-8,268,16,33);wood(g,x-49,276,98,14);
  sprite(g,x,262,['...kkkkk...','..kgyyygk..','.kgykkkygk.','kyyk...kyyk','kyk.....kyk','kyk.....kyk','kyyk...kyyk','.kgykkkygk.','..kgyyygk..','...kkkkk...'],{k:ink,g:tan,y:gold},4);
  e.label(o.name,x,218,gold,18);
  if(s.done)feather(g,x,262);
  for(let xx=143;xx<end;xx+=13){
   const yy=flight(u,xx);
   point(g,xx-3,yy-3,7,7,ink);
   point(g,xx-2,yy-2,5,5,a.hit?red:a.win?sea:cream);
  }
  box(g,end,flight(u,end),24,24,a.win?sea:red);
  if(launch){
   const xx=143+(end-143)*Math.min(1,e.elapsed/.52);
   feather(g,xx,flight(u,xx),xx>(143+a.end)/2?1:-1);
   if(e.elapsed>.49)blink(g,xx,flight(u,xx),t,a.win?gold:red);
  }else if(!s.done)feather(g,145,233,-1);
  if(e.advised&&!s.done)box(g,x,262,56,46,sea);
  panel(g,19,314,922,54);
  for(const [name,current,n,l] of [['↑ ↓ 높이',s.aim,5,145],['← → 힘',s.pull,6,485]]){
   e.label(name,l-22,341,cream,18,'right');
   for(let i=0;i<n;i++)point(g,l+i*39,352-i*3,34,9+i*3,i<=current?gold:'#46646b');
   e.label(current+1,l+39*n+14,342,gold,20);
  }
  e.label('화살 쏘기',855,342,sea,18);
  head(g,e,'나팔 대신 흰 깃으로 새들을 부르자',s.done?'흰 깃 세 개가 바람에 펄럭인다':'나뭇가지 틈으로 화살을 보내 황금 고리에 맞히기');
 }
 add('pinewatch',{
  title:'흰 깃 세 개',goals:['화로에 첫 깃을','연통 너머로','마지막 고리'],
  initial:()=>shot(),help:(s,e)=>'↑ ↓ 높이 · ← → 힘 · '+e.key+' 화살 쏘기',
  act:shoot,hint:shootHint,draw:shootDraw,
  click(s,x,y){
   if(y>=314&&y<370&&x>=145&&x<340)return 'aim'+Math.floor((x-145)/39);
   if(y>=314&&y<370&&x>=485&&x<719)return 'pull'+Math.floor((x-485)/39);
   if(x>=778&&y>=314||Math.abs(x-path(s).dest)<62&&y>192)return 'use';
  }
 });
 // Wet wings cannot turn between perches. Each command slides until a reed,
 // snare, open basket or the edge. Search the same graph to advise even if
 // the player has drifted into a corner with no route back.
 const channels=[
  ['.#...##G','....X#..','.X......','..#....#','S......#'],
  ['#....##.','S.##..##','.X.....G','.....X#.','X..#....'],
  ['.....#..','S.#..X..','X.#.#X.G','........','..X..##.']
 ].map(lines=>lines.join(''));
 function rescue(step=0){return {step,at:channels[step].indexOf('S')}}
 function slide(step,start,i){
  const m=channels[step];
  let v=start;
  while(true){
   const x=v%8+dx[i],y=Math.floor(v/8)+dy[i];
   if(x<0||x>7||y<0||y>4||m[y*8+x]==='#')return v;
   v=y*8+x;
   if(m[v]==='X'||m[v]==='G')return v;
  }
 }
 function driftHint(s){
  const map=channels[s.step],seen=new Set([s.at]),queue=[[s.at,-1]];
  for(const [at,first] of queue){
   for(let i=0;i<4;i++){
    const n=slide(s.step,at,i),d=first<0?i:first;
    if(map[n]==='G')return d;
    if(map[n]==='X'||seen.has(n))continue;
    seen.add(n);queue.push([n,d]);
   }
  }
  return -1;
 }
 function drift(s,k){
  if(s.done)return;
  if(k==='use'){s.at=rescue(s.step).at;return say('호루라기를 불어 이 물길의 첫 횃대로 불렀어요.')}
  const d=keys.indexOf(k);if(d<0)return;
  const n=slide(s.step,s.at,d);
  if(n===s.at)return bad('갈대나 물가가 길을 막았어요. 다른 방향으로 불러요.');
  if(channels[s.step][n]==='X')return bad('그물이 보여요! 새가 제자리로 돌아왔어요.');
  s.at=n;
  if(channels[s.step][n]==='G')return next(s,rescue,'한 마리가 바구니에 앉았어요. 다음 새도 인도해요.','세 마리 모두 진료소 지붕 아래에 안겼어요.');
  return say('갈대에 앉았어요. 다음에 멈출 곳을 살펴요.');
 }
 const birdInk={k:ink,h:'#6797ae',b:'#abd9e0',w:'#fffcec',g:gold};
 function bird(g,x,y,t){
  const wing=Math.sin(t*6)>.15;
  sprite(g,x,y,[wing?'...kk............':'.................',wing?'..kwwkk...kkk....':'..........kkk....',
   wing?'..kbwwwkkkwwwk...':'.........kwwwk...',wing?'...kbwwwkwwwkwk..':'...kkkkkkwwwkwk..',
   '....kbwwwwwwwwggk','kkk.khbwwwwwwwk..','kbbkkkhbwwwwwk...','.kwwwkhhhhbbk....','..kkkkbbbbbk.....','......kkgkgk.....','.......kgkgk.....'],birdInk,3);
 }
 function reeds(g,x,y,n,t){
  point(g,x-28,y+9,57,11,'#132c35');point(g,x-22,y+7,45,9,'#4c794e');
  for(let i=-2;i<=2;i++){
   const l=x+i*8,b=l+3*i+Math.round(Math.sin(t*1.4+i+n)*3),top=y-15+((n+i+6)*37%11);
   line(g,l,y+12,b,top,ink,6);line(g,l,y+12,b,top,'#9db458',3);
   line(g,l,y+9,l+(i>0?7:-6),y,'#78a867',4);
   point(g,b-3,top-6,6,12,'#ac5b37');point(g,b-2,top-6,4,5,'#ffbd67');
  }
 }
 function basket(g,x,y){
  for(let i=0;i<5;i++)wood(g,x-28+i*2,y-7+5*i,56-4*i,7);
  point(g,x-22,y-5,44,5,edge);
  for(const d of [-1,1])line(g,x+d*16,y+15,x+d*20,y-6,gold,4);
  point(g,x-29,y-11,58,5,gold);
 }
 const tile=v=>[228+90*(v%8),86+53*Math.floor(v/8)];
 function driftDraw(g,s,e){
  const t=e.time,prev=e.prev,i=keys.indexOf(e.action);
  const moving=prev&&i>=0&&e.elapsed<.4;
  const a=moving?prev:s,map=channels[a.step],end=moving?slide(a.step,a.at,i):s.at;
  panel(g,167,51,747,282);wave(g,177,60,727,264,t);
  wood(g,12,266,165,22);wood(g,29,285,20,68);wood(g,126,285,20,68);
  e.actor(92,269,1,0,.9);
  for(let n=0;n<map.length;n++){
   const [x,y]=tile(n),kind=map[n];
   if(kind==='#'){reeds(g,x,y,n,t);continue}
   point(g,x-32,y+11,65,3,'#488d99');point(g,x-12,y+15,22,3,'#82bbb6');
   if(kind==='X'){
    for(const j of [-1,1]){
     line(g,x-26,y-j*15,x+26,y+j*15,ink,9);line(g,x-26,y-j*15,x+26,y+j*15,red,4);
     for(const k of [-1,1])point(g,x+j*27-3,y+15*k-4,7,8,gold);
    }
    for(const k of [-15,0,15])line(g,x+k,y-15,x+k,y+15,'#df7757',2);
   }else if(kind==='G'){
    basket(g,x,y);box(g,x,y,74,45,gold);blink(g,x+28,y-14,t);
   }else if(kind==='S')wood(g,x-25,y+5,50,13);
   else point(g,x-3,y-2,6,4,'#6ca8b3');
  }
  const [x,y]=tile(a.at),[X,Y]=tile(end);
  const u=moving?(map[end]==='X'?Math.sin(e.elapsed/.4*Math.PI)*.78:Math.min(1,e.elapsed/.35)):0;
  if(!s.done&&!moving){
   const hint=e.advised?driftHint(s):-1;
   for(let j=0;j<4;j++){
    const n=slide(s.step,s.at,j);
    if(n===s.at)continue;
    e.label(glyph[j],x+dx[j]*34,y+dy[j]*20,j===hint?gold:sea,21);
    if(j===hint){const [a,b]=tile(n);box(g,a,b,74,45,sea)}
   }
  }
  bird(g,x+(X-x)*u,y+(Y-y)*u-3-Math.abs(Math.sin(t*3))*3,t);
  panel(g,166,334,748,37);
  e.label('갈대 앞에서 멈춤',294,353,cream,17);
  e.label('붉은 그물 피하기',540,353,red,17);
  e.label('바구니에 안착',784,353,gold,17);
  head(g,e,'나리의 호루라기로 전령새를 부르자','새는 방향을 정하면 물길 끝까지 미끄러져요');
 }
 add('reedveil',{
  title:'젖은 날개 셋',goals:['처마 밑으로','갈대 틈으로','마지막 새 구출'],
  initial:()=>rescue(),help:(s,e)=>'방향키로 새를 불러요 · '+e.key+' 이 물길 처음으로',
  hint(s){const d=driftHint(s);return d<0?'사용을 눌러 첫 횃대로 돌아가세요.':glyph[d]+' 방향으로 불러요. 중간에 방향을 바꿀 수 없어요.'},
  act:drift,draw:driftDraw,
  click(s,x,y){
   if(x<163)return 'use';
   const [X,Y]=tile(s.at),h=(x-X)/90,v=(y-Y)/53;
   if(Math.max(Math.abs(h),Math.abs(v))<.22)return;
   return Math.abs(h)>Math.abs(v)?(h>0?'right':'left'):(v>0?'down':'up');
  }
 });
 // A matched pair of pans is conclusive evidence. A suspect mask records
 // only deductions from equal-size samples, never an unobserved weight.
 const lots=[[4,2,-1],[6,0,1],[8,6,-1]];
 const coins=(step=0)=>({step,at:step===1?4:0,pan:Array(lots[step][0]).fill(0),maybe:(1<<lots[step][0])-1});
 const candidates=s=>s.pan.map((_,i)=>i).filter(i=>s.maybe&(1<<i));
 function weigh(s){
  const [,fake,delta]=lots[s.step];
  const l=s.pan.filter(v=>v===1).length,r=s.pan.filter(v=>v===-1).length;
  const tilt=l===r?s.pan[fake]*delta:Math.sign(l-r);
  return {l,r,tilt};
 }
 function coinHint(s){
  const picks=candidates(s);
  if(picks.length===1&&s.at===picks[0])return '사용을 눌러 이 주머니의 낙찰표를 빼내세요.';
  const n=Math.floor(picks.length/2);
  if(!n)return (picks[0]<s.at?'←':'→')+' '+(picks[0]+1)+'번 주머니를 고르세요.';
  const left=picks.slice(0,n),right=picks.slice(n,2*n);
  const desired=s.pan.map((_,i)=>left.includes(i)?1:right.includes(i)?-1:0);
  const index=s.pan.findIndex((v,i)=>desired[i]!==v);
  if(index===-1)return '저울에 같은 수를 올려 무게 차이를 비교해요.';
  const row=desired[index]||s.pan[index],v=row===1?'↑':'↓';
  return (index===s.at?'':(s.at<index?'→ ':'← '))+(index+1)+'번을 고르고 '+v+(desired[index]?' 저울에 올리세요.':' 저울에서 내려요.');
 }
 function scales(s,k){
  if(s.done)return;
  const n=s.pan.length;
  if(k==='left'||k==='right'||k.startsWith('bag')){
   s.at=k.startsWith('bag')?limit(+k.slice(3),0,n-1):mod(s.at+(k==='left'?-1:1),n);
   return say((s.at+1)+'번 주머니 · '+(s.pan[s.at]===1?'왼쪽 저울':s.pan[s.at]?'오른쪽 저울':'탁자'));
  }
  if(k==='use'){
   if(candidates(s).length>1)return bad('후보가 여럿이에요. 같은 수의 주머니를 양쪽에 올려 보세요.');
   if(s.at!==lots[s.step][1])return bad('그 주머니의 무게는 정상이었어요. 남은 표식을 보세요.');
   return next(s,coins,'위조 낙찰표를 뗐어요. 다음 경매의 단서를 봐요.','가짜 돈으로 팔린 뱃길 세 곳을 유라에게 알렸어요.');
  }
  if(k!=='up'&&k!=='down')return;
  const side=k==='up'?1:-1;
  s.pan[s.at]=s.pan[s.at]===side?0:side;
  const {l,r,tilt}=weigh(s);
  if(l!==r||!l)return say('양쪽에 같은 수를 올리면 비교할 수 있어요.');
  const match=tilt*lots[s.step][2];
  for(let i=0;i<n;i++)if(s.pan[i]!==match)s.maybe&=~(1<<i);
  return say(candidates(s).length===1?'위조 주머니가 하나 남았어요! 골라서 사용하세요.':
   (tilt===0?'무게가 같아 저울 위는 전부 진짜예요.':'기울어진 저울을 보고 진짜를 제외했어요.'),'good');
 }
 const goldBag=['....dddddd....','...dyllylyd...','....dyylyd....','...dkggggkd...','....dkkkkd....','...dylllhhd...','..dyylllhhhd..','.dyylwyllhhhd.','.dyylgkglyhhd.','dyylgkkkglhhhd','dyylgkkkglhhhd','dyyllgkgllhhhd','.dyllylllhhhd.','..dhhhhhhhhd..','...dddddddd...'];
 function coinDraw(g,s,e){
  const {l,r,tilt}=weigh(s),n=s.pan.length,slot=i=>480+(i-(n-1)/2)*101;
  const t=e.time,pc=candidates(s);
  head(g,e,lots[s.step][2]<0?'납이 빠진 가벼운 주머니 찾기':'납을 더 넣은 무거운 주머니 찾기','양쪽에 같은 수를 올리면 진짜에 줄이 그어져요');
  wood(g,462,84,36,147);wood(g,405,214,150,19);
  for(const d of [-1,1]){
   const x=480+225*d,y=90-tilt*d*17;
   line(g,480,91,x,y,ink,15);line(g,480,91,x,y,bark,10);line(g,480,87,x,y-4,gold,2);
   for(const i of [-1,1]){line(g,x,y,x+i*91,y+84,ink,5);line(g,x,y,x+i*91,y+84,gold,2)}
   wood(g,x-96,y+82,192,17);point(g,x-92,y+82,184,4,gold);
   const ids=s.pan.map((v,i)=>v===-d?i+1:0).filter(Boolean);
   ids.forEach((num,i)=>{
    const a=x+(i%4-(Math.min(4,ids.length)-1)/2)*37,b=y+64-Math.floor(i/4)*36;
    panel(g,a-17,b-17,34,34,edge);e.label(num,a,b,cream,18);
   });
   e.label((d===-1?'↑ 왼쪽  ':'↓ 오른쪽  ')+(d===-1?l:r)+'개',x,222,ice,18);
  }
  panel(g,404,60,152,50);
  e.label(l===r&&l?(tilt>0?'왼쪽이 무거움':tilt<0?'오른쪽이 무거움':'같은 무게'):'비교 대기',480,85,gold,17);
  panel(g,383,128,194,59,'#203331');
  e.label('후보 '+pc.length+'개',480,145,sea,18);
  e.label('사용 · 지목',480,170,cream,17);
  e.actor(66,241,1,0,.75);
  panel(g,26,239,908,127,'#402e2c');
  for(let i=0;i<n;i++){
   const x=slot(i),live=pc.includes(i);
   sprite(g,x,299,goldBag,{d:ink,y:live?gold:'#768e95',l:live?'#e1a550':'#647777',w:cream,g:cream,h:live?bark:'#454659',k:edge},4);
   if(!live)line(g,x-28,318,x+28,275,red,4);
   if(i===s.at)box(g,x,299,89,105,sea);
   e.label(i+1,x,342,live?cream:'#9cabaa',18);
   if(s.pan[i])e.label(s.pan[i]>0?'왼쪽':'오른쪽',x,259,ice,17);
   if(pc.length===1&&live)blink(g,x+25,280,t);
  }
 }
 add('saltflight',{
  title:'경매사의 양팔저울',goals:['가벼운 주머니','무거운 주머니','가벼운 주머니'],
  initial:()=>coins(),help:(s,e)=>'← → 선택 · ↑ 왼쪽 ↓ 오른쪽 저울에 넣고 빼기 · '+e.key+' 지목',
  act:scales,hint:coinHint,draw:coinDraw,
  click(s,x,y){
   if(y>239){
    const i=Math.round((x-480)/101+(s.pan.length-1)/2);
    if(i>=0&&i<s.pan.length)return 'bag'+i;
   }else if(x<376)return 'up';else if(x>584)return 'down';else return 'use';
  }
 });
 // The figure on the child's drawing is copied by pulling shutters sharing
 // a cord. A shortest-path table is built once per house, including ties.
 const houses=[
  {w:5,h:1,goal:0b00100,flips:[0,2,3]},
  {w:3,h:2,goal:0b101010,flips:[1,2,4,5]},
  {w:3,h:3,goal:0b101010010,flips:[0,2,4,5,7]}
 ];
 function neighbours(i,w,h){
  let bit=1<<i;
  for(let j=0;j<4;j++){
   const x=i%w+dx[j],y=Math.floor(i/w)+dy[j];
   if(x>=0&&x<w&&y>=0&&y<h)bit|=1<<(y*w+x);
  }
  return bit;
 }
 function windows(step=0){
  const {w,h,goal,flips}=houses[step];
  return {step,at:0,on:flips.reduce((n,i)=>n^neighbours(i,w,h),goal)};
 }
 const lookup=[];
 function switchFor(s){
  if(!lookup[s.step]){
   const {w,h,goal}=houses[s.step],m=new Map([[goal,-1]]),q=[goal];
   for(const a of q)for(let i=0;i<w*h;i++){
    const v=a^neighbours(i,w,h);if(!m.has(v)){m.set(v,i);q.push(v)}
   }
   lookup[s.step]=m;
  }
  return lookup[s.step].get(s.on);
 }
 function shutterHint(s){
  const {w}=houses[s.step],i=switchFor(s);
  if(i===undefined||i<0)return '이미 신호를 맞췄어요.';
  const x=i%w-s.at%w,y=Math.floor(i/w)-Math.floor(s.at/w);
  if(!x&&!y)return '사용으로 줄을 당겨 이 창과 바로 옆 창들을 바꿔요.';
  return (x?x<0?'←':'→':y<0?'↑':'↓')+' '+(Math.floor(i/w)+1)+'번째 줄 '+(1+i%w)+'번째 창으로 옮겨요.';
 }
 function shutter(s,k){
  if(s.done)return;
  const {w,h,goal}=houses[s.step],i=keys.indexOf(k);
  if(i>=0){s.at=mod(Math.floor(s.at/w)+dy[i],h)*w+mod(s.at%w+dx[i],w);return say('푸른 모서리가 표시된 창과 바로 이웃한 창이 함께 바뀌어요.')}
  if(k.startsWith('lamp')){s.at=limit(+k.slice(4),0,w*h-1);return say('같은 창을 다시 눌러 줄을 당겨요.')}
  if(k!=='use')return;
  s.on^=neighbours(s.at,w,h);
  if(s.on===goal)return next(s,windows,'칼루가 뱃머리를 돌렸어요. 다음 지붕에 신호를 옮겨요.','추적선이 빈 마을 쪽으로 향해요. 피난선이 지나갑니다.');
  return say('창을 바꿨어요. 잘못 당긴 줄은 다시 당기면 돌아와요.');
 }
 const place=(i,w,h)=>[367+(i%w-(w-1)/2)*94,193+(Math.floor(i/w)-(h-1)/2)*63];
 function ship(g,x,y,t){
  y+=Math.round(Math.sin(t*2)*2);
  line(g,x,y-47,x,y+7,ink,5);line(g,x-42,y-34,x+16,y-34,bark,5);
  for(let i=0;i<13;i++){
   const a=6+Math.round(4*Math.sin(Math.PI*i/13+t/3));
   point(g,x-43+a-i/4,y-32+i*3,50,3,i<2?'#8d6267':i%4?'#32283c':'#483349');
   point(g,x+a-17,y-32+i*3,4,3,'#835464');
  }
  for(let i=0;i<5;i++)point(g,x-61+i*5,y+7+i*4,122-i*10,4,i===0?tan:i<3?edge:ink);
  for(let i=-1;i<=1;i++)point(g,x+21*i,y+12,5,4,gold);
  point(g,x-21,y-46,21,6,red);
 }
 function shutterDraw(g,s,e){
  const {w,h,goal}=houses[s.step],t=e.time;
  wave(g,0,303,960,73,t);
  const l=367-w*47-16,y=193-h*32-7,r=734-l;
  for(let a=y;a<300;a+=19)wood(g,l,a,r-l,20);
  for(let i=0;i<4;i++){
   const a=l-4-i*7,b=y-31+i*9;
   point(g,a,b,r-l+8+i*14,11,ink);
   for(let j=a+2;j<734-a-15;j+=17){
    point(g,j,b+1,16,7,i%2?'#395570':'#4c6a79');point(g,j,b+1,4,7,'#668894');
   }
  }
  for(let i=0;i<w*h;i++){
   const [x,y]=place(i,w,h),lit=s.on>>i&1;
   panel(g,x-31,y-23,62,46,'#311e2c','#93503b');
   for(let j=0;j<4;j++)point(g,x-23+24*(j%2),y-16+18*(j>>1),22,15,lit?(Math.sin(t*5+i)>.3?'#ffd475':'#ffb656'):'#243042');
   if(lit){point(g,x-22,y-15,19,4,cream);point(g,x+2,y+4,19,3,gold)}
   if(i===s.at)box(g,x,y,80,55,sea);
   if((neighbours(s.at,w,h)>>i)&1)point(g,x-10,y+21,20,5,sea);
   if(e.advised&&i===switchFor(s))blink(g,x+25,y-18,t);
  }
  wood(g,28,301,624,20);e.actor(81,303,1,0,.84);
  const sX=815;
  panel(g,685,67,256,179,'#423337');
  e.label('밥상에 그린 뱃길',sX,90,cream,18);
  for(let i=0;i<w*h;i++){
   const x=sX+(i%w-(w-1)/2)*42,y=168+(Math.floor(i/w)-(h-1)/2)*40;
   const lit=(goal>>i)&1;
   panel(g,x-17,y-15,34,30,lit?'#ffb456':'#1a2e3d',lit?gold:'#668195');
   if(lit)point(g,x-6,y-6,12,12,cream);
  }
  ship(g,797-95*s.step-18*Math.sin(t*.7),308,t);
  panel(g,46,325,480,41);e.label('푸른 표시가 붙은 창은 함께 열리고 닫혀요',286,346,ice,17);
  head(g,e,'빈 지붕 마을에 가짜 신호를 보내자','오른쪽 그림처럼 노란 창을 켜고 나머지는 끄기');
 }
 add('nightpine',{
  title:'빈집에 켜진 불',goals:['첫 번째 등불','배 두 척의 그림자','멀어지는 검은 돛'],
  initial:()=>windows(),act:shutter,hint:shutterHint,draw:shutterDraw,
  help:(s,e)=>'방향키로 창 선택 · '+e.key+' 이 창과 상하좌우 등불 바꾸기',
  click(s,x,y){
   const {w,h}=houses[s.step];
   for(let i=0;i<w*h;i++){
    const [X,Y]=place(i,w,h);
    if(Math.abs(x-X)<=44&&Math.abs(y-Y)<=30)return i===s.at?'use':'lamp'+i;
   }
  }
 });
})();
