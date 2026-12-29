'use strict';
(()=>{
 const put=window.LeafHearth.register;
 const ink='#171b2b',wood='#773c29',red='#e46337',sun='#ffcb61',ivory='#ffefb7',teal='#56d6c5',mint='#c6ffd4';
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const use=e=>e.key||'Space';
 function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function frame(g,x,y,w,h,c,edge=ink,b=3){
  rect(g,x+b,y,w-2*b,h,edge);rect(g,x,y+b,w,h-2*b,edge);
  rect(g,x+b,y+b,w-2*b,h-2*b,c);
 }
 function oval(g,x,y,w,h,c,step=3){
  for(let a=-h;a<h;a+=step){
   const half=Math.max(step,Math.round(w*Math.sqrt(Math.max(0,1-((a+step/2)/h)**2))/step)*step);
   rect(g,x-half,y+a,half*2,step,c);
  }
 }
 function stamp(g,x,y,s,rows,colors,flip=false){
  g.save();g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);
  for(let k=0;k<rows.length;k++){
   const line=rows[k];
   for(let i=0;i<line.length;i++)if(colors[line[i]])rect(g,s*(i-Math.floor(line.length/2)),k*s,s,s,colors[line[i]]);
  }
  g.restore();
 }
 function glint(g,x,y,s,c){
  rect(g,x-s,y-3*s,s*2,s*6,c);rect(g,x-3*s,y-s,s*6,s*2,c);rect(g,x-s,y-s,2*s,2*s,'#fffeeb');
 }
 const feather=[
  '..........kkkkk....','........kkhhhrrk...','.......khhhlwkwrk..','.......khrllwkkwk..','......krrllwwwwkyyk',
  '.....khrrllwwwwrkk.','kk..khrrrlllwwwrk..','khkkhrrrkhhhlwwwk..','.khlrrrkkkhlwwwrk..','kklllkkhhllwwwrk...',
  '.kkkrrrllwwwwrk....','....kkkkrrrrkk.....','.......kykkkyk.....','......kyykkyyk.....'
 ];
 function bird(g,x,y,s,t,wooden=false,flip=false){
  const blink=t%3.3>3.08;
  const p=wooden?{k:ink,h:ivory,l:'#f0a653',r:'#b94e27',w:'#ffe493',y:'#ef7f30'}:
   {k:ink,h:'#beffec',l:'#54cbc9',r:'#247097',w:'#fff5dd',y:'#ffc456'};
  stamp(g,x,y,s,feather,p,flip);
  const d=flip?-s:s;
  if(blink)rect(g,x+3*d,y+s*2,3*d,s*2,p.r);
  if(wooden){
   frame(g,x-4*s,y+s*7,4*s,4*s,red,ink,s);
   rect(g,x-3*s,y+s*8,2*s,s,sun);
  }else rect(g,x+8*d,y+s*4,d,s,ink);
 }
 function timber(g,x,y,w,h){
  frame(g,x,y,w,h,wood);
  rect(g,x+4,y+3,w-8,5,'#dfa152');rect(g,x+4,y+h-7,w-8,3,'#522738');
  for(let i=0;i<w-34;i+=39)rect(g,x+7+i,y+10+(i%3)*4,19+(i%10),3,'#a8643a');
 }
 function button(g,e,x,y,w,text,lit=false){
  frame(g,x-w/2,y-19,w,38,lit?'#25504c':'#20283b',lit?sun:'#956238');
  e.label(text,x,y,lit?ivory:'#f5e9cd',17);
 }
 function breeze(g,t){
  for(let i=0;i<23;i++){
   const x=(t*19+i*193)%965,y=54+(i*43)%198+Math.sin(i+t)*8;
   rect(g,x,y,3,3,i%2?ivory:'#84bfb5');
  }
 }
 const ok=note=>({note,fx:'good'}),bad=note=>({note,fx:'bad'}),win=note=>({won:true,note,fx:'good'});
 // The bird rolls one post per speed point, with no real-time deadline.
 const routes=[
  {a:0,b:5,knots:[],where:'가운데 쉼터',package:'빈 집게'},
  {a:5,b:10,knots:[7],where:'보미 창문',package:'근무 수첩'},
  {a:10,b:0,knots:[8,5,2],where:'초소장 책상',package:'보미의 첫 보고'}
 ];
 function rollout(step){
  return {step,at:routes[step].a,speed:0,delivered:false};
 }
 function roll(s,k){
  const {b,knots}=routes[s.step],v=s.speed+(k==='right'?1:k==='left'?-1:0);
  if(v<1||v>3)return;
  const x=s.at+v*(s.step===2?-1:1);
  if(knots.includes(x)||x<0||x>10||x===b&&v!==1||s.step===0&&x>b)return;
  return {...s,at:x,speed:v};
 }
 function lineHint(s){
  const {b}=routes[s.step];
  if(s.at===b)return [];
  for(const cmd of ['right','use','left']){
   const next=roll(s,cmd);
   if(!next)continue;
   const rest=lineHint(next);if(rest)return [cmd,...rest];
  }
 }
 const rolls=['left','use','right'];
 function tryRoll(s,k){
  if(s.delivered||!rolls.includes(k))return;
  const a=routes[s.step],n=roll(s,k);
  if(!n||!lineHint(n)){
   if(!n&&s.speed===0)return bad('먼저 줄을 당겨야 새가 움직여요. →를 눌러 보세요.');
   return bad('매듭에 멈추거나 너무 빨리 닿게 돼요. 다른 속도로 굴려 보세요.');
  }
  Object.assign(s,n);
  if(s.at!==a.b)return {note:a.where+'까지 '+Math.abs(a.b-s.at)+'칸 남았어요. 도착할 땐 한 칸씩 천천히.'};
  if(s.step===2){s.delivered=true;return win('나무새가 부리에 쪽지를 물고 사뿐히 멈췄어요.')}
  Object.assign(s,rollout(s.step+1));
  return ok(s.step===1?'자작이 집게에 수첩을 끼웠어요. 주황색 매듭은 건너뛰세요.':'보미가 쪽지를 물렸어요. 이번엔 왼쪽으로 돌아갑니다.');
 }
 function spool(g,x,y,s,t){
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(s,s);
  for(const u of [-21,21]){
   oval(g,u,0,15,15,ink);oval(g,u,0,12,12,'#b14b2f');oval(g,u,0,8,8,sun,2);rect(g,u-2,-2,5,5,ink);
  }
  timber(g,-43,-20,86,19);rect(g,-30,-15,60,5,ivory);
  bird(g,0,-71,4,t,true);g.restore();
 }
 function pineIcon(g,t=0){
  rect(g,3,84,98,6,ink);rect(g,3,85,98,2,ivory);
  spool(g,52,75,.93,t);glint(g,14,25,2,sun);
 }
 function ropeDraw(g,s,e){
  const a=routes[s.step],T=e.time,at=i=>70+82*i,d=s.step===2?-1:1;
  breeze(g,T);
  for(let j=0;j<16;j++){
   const x=j*67,y=179+j%4*14;
   for(let n=0;n<10;n++)rect(g,x-n*5,y+n*9,12+n*10,13,n%3===0?'#285351':'#1b4141');
   rect(g,x-6,y+94,14,65,'#352232');
  }
  for(const i of [0,5,10]){
   const x=at(i);
   timber(g,x-48,232,96,88);frame(g,x-30,241,60,55,a.b===i?'#f8c755':'#25313d');
   rect(g,x-4,242,8,57,wood);rect(g,x-26,260,52,5,wood);
   for(let j=0;j<6;j++)rect(g,x-33-j*5,201+j*6,66+j*10,8,j%2?'#9e492d':'#df7740');
   if(i===a.b){
    for(let j=0;j<3;j++)glint(g,x-28+j*28,224+Math.sin(T*3+j)*5,1.45,ivory);
    e.label(a.where,x,313,ivory,16);
   }
  }
  rect(g,17,183,926,11,ink);rect(g,18,186,924,5,sun);
  for(let x=20;x<940;x+=12)rect(g,x,186,4,5,'#a06037');
  for(let i=0;i<=10;i++){
   const x=at(i),knot=a.knots.includes(i);
   if(knot){
    frame(g,x-15,173,30,31,'#d34527');for(let j=-1;j<=1;j++)rect(g,x+j*7-2,177,4,23,'#ffb052');
    e.label('매듭',x,219,'#ffce95',15);
   }else frame(g,x-7,180,14,18,i===a.b?mint:'#e8bf75',ink,3);
  }
  const prev=e.prev,old=prev?.step===s.step||prev?.step+1===s.step?prev.at:s.at;
  const u=clamp(e.elapsed/.28,0,1),px=at(old+(s.at-old)*(1-(1-u)**2));
  const py=169-Math.round(Math.sin(u*Math.PI)*9);
  g.save();g.translate(Math.round(px),py);g.scale(d,1);
  spool(g,0,0,1.2,T);
  if(s.step){
   rect(g,44,-63,25,20,ink);rect(g,46,-61,21,16,s.step===2?ivory:'#ba7241');
   rect(g,53,-57,10,3,red);rect(g,50,-51,14,2,wood);
  }
  g.restore();
  frame(g,140,244,266,66,'#1b3036','#b5823f');
  for(let j=0;j<3;j++)frame(g,156+j*80,253,74,20,j<s.speed?teal:'#293241',ink,3);
  e.label('현재 속도　·　한 번에 '+s.speed+'칸',273,289,ivory,16);
  frame(g,554,244,265,66,'#1b3036','#b5823f');
  e.label('줄 상태',687,260,'#96d4c1',15);
  e.label(s.delivered?'보고서 도착':s.step?'매듭 위에 서지 마세요':'매듭이 없어 안전해요',687,287,ivory,17);
  frame(g,106,12,748,50,'#192d37','#b5823f');
  e.label(s.delivered?'보고가 도착했어요':a.package+'　'+(d<0?'◀':'▶')+'　'+a.where+'까지 '+Math.abs(a.b-s.at)+'칸　·　마지막은 속도 1',480,37,ivory,21);
  button(g,e,253,345,184,'←  속도 줄이기');
  button(g,e,480,345,218,use(e)+'  속도 유지');
  button(g,e,707,345,184,'→  속도 올리기');
 }
 const rope={
  title:'창문으로 다니는 새',goals:['빈 집게 시험','근무 수첩 보내기','첫 보고 받기'],
  initial:()=>rollout(0),act:tryRoll,draw:ropeDraw,
  start:'줄을 당기면 속도가 한 칸 올라요. 매듭은 뛰어넘고 마지막은 속도 1로 도착해요.',
  help:(s,e)=>'← 속도 줄이기　'+use(e)+' 그대로 굴리기　→ 속도 올리기',
  click:(s,x,y)=>y>=315&&x>=148&&x<812?x<365?'left':x<595?'use':'right':null,
  hint(s,e){
   if(s.delivered)return '수첩이 돌아왔어요.';
   const k=lineHint(s)?.[0],moves={left:'← 속도를 줄여',right:'→ 속도를 올려',use:use(e)+'로 속도를 유지해'};
   return moves[k]+' '+roll(s,k).speed+'칸 움직여 보세요.';
  }
 };
 put('pinewatch',{
  token:'깃줄 배달새',icon:pineIcon,scene:rope,
  intro:[
   '보미가 오늘 새벽부터 창문으로 종이비행기를 던지더구나.',
   '@다리에 약 바를 시간인데, 또 단비 씨한테 장난친 거예요?',
   '아니. 그 애가 적은 정찰 보고야. 열 장 중 아홉 장이 지붕에 걸렸어.',
   '@그래서 초소장님 어깨에 솔잎이 잔뜩 붙어 있었구나.',
   '저기 줄에 매달린 나무새 보이지? 옛날엔 저걸로 보고를 주고받았어.',
   '@부리를 누르니까 집게가 벌어져요. 조그만 수첩은 거뜬하겠어요.',
   '바퀴에 기름은 쳐 뒀다. 그런데 내가 줄을 당기면 창문을 들이받아.',
   '@활시위도 놓기 전에 손끝으로 한 번 더 느끼거든요. 제가 해 볼게요.'
  ],
  ask:'보미의 창문까지 나무새를 굴려 볼까요?',accept:'줄을 잡고 수첩을 보낸다',
  brief:['나무새는 내가 천천히 밀어 볼게. 넌 저기서 보미한테 손 좀 흔들어 줘.',
   '@창문에서 벌써 수첩을 내미는데요?','어이쿠. 첫 보고는 내 이마로 받았네.'],
  ending:['첫 줄부터 내 얘기군. “초소장님, 지붕 위에 아직 한 장 남았습니다.”',
   '@그 밑에 작은 글씨도 좀 읽어 주세요.',
   '“오늘부터 지붕에 안 올라가셔도 됩니다. 제가 여기서 멀리 볼게요.”',
   '@누가 누굴 걱정하는지 모르겠네요.',
   '어디 보자. 다음 근무표에 창가 자리를 하나 만들어야겠어.',
   '@나중에 저도 거기 서 볼래요. 초소에서 제일 잘 보이는 자리라면서요.'],
  after:['수첩을 보낼 때마다 이 녀석 부리에 잣이 한 알씩 끼어 와.',
   '@초소장님 드시라고요?','처음엔 나도 그렇게 생각했지. 저 다람쥐가 창가에서 기다리더라고.']
 });
 // The rim, not a hidden order check, decides which positions fit.
 // A shard only sets once all remaining pieces can fit as well.
 const basin=['.AABB.','AAABBC','DDDCCC','.DDCC.'];
 const glaze=['#3388b1','#4eb5be','#458cb5','#3e9fa9'],order='BDAC';
 const rim=[];
 for(let y=0;y<4;y++)for(let x=0;x<6;x++)if(basin[y][x]!=='.')rim.push(y*6+x);
 const shards=[...order].map(a=>{
  let cells=rim.filter(i=>basin[i/6|0][i%6]===a);
  const left=Math.min(...cells.map(i=>i%6)),top=Math.min(...cells.map(i=>i/6|0));
  cells=cells.map(i=>[i%6-left,(i/6|0)-top]);
  return {cells,w:1+Math.max(...cells.map(([x])=>x)),h:1+Math.max(...cells.map(([,y])=>y))};
 });
 const space=shards.map(r=>{
  const list=[];
  for(let y=0;y<=4-r.h;y++)for(let x=0;x<=6-r.w;x++){
   const cells=r.cells.map(([i,j])=>x+i+6*(y+j));
   if(cells.every(i=>rim.includes(i)))list.push({x,y,cells});
  }
  return list;
 });
 function fits(k,taken){
  if(k===4)return true;
  return space[k].find(q=>q.cells.every(i=>!taken.includes(i))&&fits(k+1,taken.concat(q.cells)));
 }
 const joint=(s)=>space[s.step].find(q=>q.x===s.x&&q.y===s.y);
 function beds(s){return s.placed.flat()}
 function matching(s){
  const q=joint(s);
  return !!q&&!q.cells.some(i=>beds(s).includes(i))&&!!fits(s.step+1,beds(s).concat(q.cells));
 }
 const tileAt=(x,y)=>[94+58*x,64+58*y];
 const move={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 function ceramic(s,k){
  if(s.placed.length===4)return;
  const a=shards[s.step];
  if(k==='use'){
   if(!matching(s))return bad(!joint(s)?'끝이 테두리 밖으로 나왔어요.':'조각을 포개지 말고 나머지 조각의 자리도 남겨 두세요.');
   s.placed.push([...joint(s).cells]);
   if(s.step===3)return win('다 맞았어요. 햇볕에 말리는 동안 참새 한 마리가 기웃거려요.');
   s.step++;
   [s.x,s.y]=[[0,0],[3,0],[3,2],[0,0]][s.step];
   return ok(['','작은 네모가 맞았어요. 이젠 왼발 자국을 찾아볼까요?','왼발 자국이 보이죠? 그 옆에 한 조각 더요.','이제 파도가 그려진 조각만 남았어요.'][s.step]);
  }
  if(typeof k==='string'&&/^tile:[0-5],[0-3]$/.test(k)){
   const [x,y]=k.substring(5).split(',').map(Number);
   s.x=clamp(x,0,6-a.w);s.y=clamp(y,0,4-a.h);
  }else if(move[k]){
   s.x=clamp(s.x+move[k][0],0,6-a.w);s.y=clamp(s.y+move[k][1],0,4-a.h);
  }
 }
 function paw(g,x,y,s,c){
  for(let j=0;j<4;j++)for(let k=-1;k<=1;k++)rect(g,x+k*j*s-s,y-j*s,s*2,s,c);
  rect(g,x-s,y+s,s*2,s*2,c);
 }
 function basinArt(g,x,y,s,t,wash){
  g.save();g.translate(x,y);g.scale(s,s);
  frame(g,-30,12,60,14,'#2f7194');frame(g,-38,3,76,16,'#235073');
  frame(g,-44,-4,88,15,'#539bb8');frame(g,-50,-15,100,17,'#9ff0e3');
  rect(g,-44,-10,88,5,'#246589');
  for(let i=-2;i<=2;i++)rect(g,i*13-2,-9,6,3,ivory);
  for(const z of [-1,1])paw(g,22*z,10,2,ivory);
  if(wash){
   bird(g,1,-46,3,t);
   for(let i=0;i<9;i++){
    const f=(t+i*.46)%1,x=(i%2?1:-1)*(21+23*f),y=-18-Math.sin(f*Math.PI)*(17+i);
    rect(g,x,y,4,5,i%2?ivory:mint);
   }
  }
  g.restore();
 }
 function blossom(g,x,y,d){
  for(const [dx,dy] of [[-2,-1],[0,-2],[2,-1],[-1,1],[1,1]]){
   rect(g,x+dx*d-d,y+dy*d-d,d*2+1,d*2+1,'#583568');
   rect(g,x+dx*d-d,y+dy*d-d,d*2-1,d*2-1,'#b396eb');
  }
  rect(g,x-d,y-d,d*2,d*2,sun);
 }
 function bathIcon(g,t=0){basinArt(g,52,68,1,t,true);blossom(g,20,55,3)}
 function chip(g,x,y,w,c,edge,k,water){
  frame(g,x,y,w,w,c,edge,w>40?3:2);
  rect(g,x+5,y+4,w-10,3,'#fff3c744');rect(g,x+5,y+w-8,w-10,3,'#14214638');
  if([3,12].includes(k))paw(g,x+w*.5,y+w*.57,w>40?3:2,water?ivory:'#718991');
  else for(let i=0;i<5;i++)rect(g,x+(w-20)*.5+i*4,y+w*.5+Math.abs(i-2)*2,5,2,water?'#92e2dd':'#546571');
 }
 function bathDraw(g,s,e){
  const t=e.time,k=s.step,done=s.placed.length===4,active=shards[k];
  breeze(g,t);
  frame(g,30,14,478,350,'#163d41','#bc8245');
  frame(g,39,23,460,332,'#112d3a','#27565b');
  e.label(done?'새 목욕탕에 첫 손님이 왔어요':'깨진 그릇　·　빈칸 '+(rim.length-beds(s).length)+'개',266,43,ivory,19);
  const filled=beds(s);
  for(const n of rim){
   const [x,y]=tileAt(n%6,n/6|0),i=s.placed.findIndex(a=>a.includes(n));
   chip(g,x,y,58,i<0?'#253c4a':glaze[i],i<0?'#112131':'#cec088',n,i>=0);
   if(done&&n%4===0)glint(g,x+28,y+27,1.25+Math.cos(t*4+n),mint);
  }
  if(!done){
   const fitsHere=matching(s),edge=fitsHere?'#b5ffd6':sun;
   for(const [i,j] of active.cells){
    const [x,y]=tileAt(s.x+i,s.y+j);
    const n=s.x+i+(s.y+j)*6;
    chip(g,x,y,58,!rim.includes(n)||filled.includes(n)?'#893a43':fitsHere?'#246f61':'#98602e',edge,n,true);
    for(const [dx,dy] of Object.values(move))if(!active.cells.some(([a,b])=>a===i+dx&&b===j+dy)){
     rect(g,x+(dx>0?54:0),y+(dy>0?54:0),dx?4:58,dy?4:58,ivory);
    }
   }
   e.label(fitsHere?'✓ 빈틈이 맞아요　·　'+use(e)+' 붙이기':'방향키로 금빛 조각을 움직이세요',268,329,fitsHere?mint:ivory,17);
  }else{
   bird(g,265,102,6,t);e.label('발자국 위에 발을 꼭 맞췄어요.',268,329,mint,18);
  }
  frame(g,532,17,395,344,'#342735','#ca884c');
  for(const [x,y] of [[70,82],[458,95],[64,276],[475,273],[564,49],[894,49]])blossom(g,x,y,4);
  e.label(done?'물을 담은 돌그릇':'나리의 작업대',730,49,ivory,21);
  basinArt(g,730,done?177:145,1.7,t,done);blossom(g,675,done?154:126,4);
  if(!done){
   bird(g,836,96,4,t,false,true);
   e.label('남은 조각',730,204,'#ffcf92',16);
   for(let i=0;i<4;i++){
    const r=shards[i],u=589+i*93;
    if(i<k){e.label('✓',u,253,mint,28);continue}
    for(const [a,b] of r.cells)frame(g,u+(a-r.w/2)*18,252+(b-r.h/2)*18,18,18,glaze[i],i===k?ivory:ink,2);
   }
   button(g,e,730,318,282,use(e)+'  조각 붙이기',matching(s));
  }else e.label('첨벙!',730,251,mint,24);
 }
 const bath={
  title:'점박이가 딛던 자리',goals:['작은 네모','왼발 자국','반대쪽 날개','파란 물결'],
  initial:()=>({step:0,placed:[],x:0,y:2}),act:ceramic,draw:bathDraw,
  start:'금빛 조각을 빈 그릇에 맞추세요. 붉은 부분이 겹치면 붙지 않아요.',
  help:(s,e)=>'방향키로 옮기기 · 연둣빛이 되면 '+use(e)+' 또는 오른쪽 붙이기',
  click(s,x,y){
   if(x>567&&x<893&&y>289&&y<352)return 'use';
   if(x<94||y<64||x>=442||y>=296)return;
   const a=shards[s.step],i=Math.floor((x-94)/58),j=Math.floor((y-64)/58);
   return 'tile:'+clamp(i-(a.w-1>>1),0,6-a.w)+','+clamp(j-(a.h-1>>1),0,4-a.h);
  },
  hint(s,e){
   if(s.placed.length===4)return '새 목욕탕이 완성됐어요.';
   const dst=fits(s.step,beds(s));
   return s.y!==dst.y?(s.y>dst.y?'↑ 위로 ':'↓ 아래로 ')+Math.abs(s.y-dst.y)+'칸 옮겨 보세요.':
    s.x!==dst.x?(s.x>dst.x?'← 왼쪽으로 ':'→ 오른쪽으로 ')+Math.abs(s.x-dst.x)+'칸 옮겨 보세요.':use(e)+'로 지금 자리에 붙이세요.';
  }
 };
 put('reedveil',{
  token:'제비꽃 물그릇',icon:bathIcon,scene:bath,
  intro:[
   '어머, 저거 좀 봐요. 창틀에서 줄을 서고 있어요.',
   '@누구부터 치료받을지 정하는 건가요?',
   '해 질 무렵이면 저기서 목욕을 했거든요. 한 마리가 들어가면 두 마리가 밀려나고요.',
   '@빈자리만 쪼고 있네요. 물그릇은 어디 갔어요?',
   '새장을 들여놓던 날 떨어뜨렸어요. 다시 새들이 오면 그때 고쳐야지 했는데….',
   '@마른 흙 속에 파란 조각이 보여요. 여기 발자국도 하나 찍혀 있고요.',
   '점박이가 그릇을 굽기도 전에 밟았어요. 그 옆에 짝이 밟은 자리도 있을 텐데.',
   '@나리 씨, 제가 어릴 때 부러진 활을 붙이던 아교를 좀 가져왔어요.'
  ],
  ask:'진료소 창틀에 다시 물그릇을 놓을까요?',accept:'물그릇 조각을 맞춘다',
  brief:['그럼 아교를 조금만 빌려주실래요? 발자국만 있으면 제가 맞출 수 있어요.',
   '@저는 저기 쪼르르 선 손님들을 맡을게요. 새치기 금지!'],
  ending:['다 말랐어, 얘들아. 자, 한 마리씩…. 한 마리씩이야!',
   '@나리 씨, 저기 제일 큰 애가 줄을 두 번 서는데요?',
   '어쩐지 한참 세고 있는데도 줄어들질 않더라니.',
   '@오늘 목욕한 새들 이름도 적어 두시나요?',
   '오늘은 제 앞치마만 봐도 알겠어요. 이만큼 젖었으면 다녀갈 애는 다 다녀갔네요.',
   '@점박이도 한 번 더 들를 것 같아요. 부리부터 풍덩 빠지던 녀석이잖아요.'],
  after:['창문을 열어 놓으면 아침마다 꽃잎이 떠 있어요.',
   '@새들이 목욕값을 내고 가요?','그런가 봐요. 오늘은 제비꽃 두 송이. 둘이서 왔나 봐요.']
 });
 // No real clock. Yura tends the coals only on a good flip or a deliberate
 // turn of the fan. Waiting is safe when none of the pans is golden.
 const batches=[
  {cook:[0,-1,2],back:[3,0,2],who:'빈 그릇을 들고 선 아이 둘'},
  {cook:[1,3,0],back:[3,3,2],who:'교대로 노를 젓던 뱃사람들'},
  {cook:[2,0,4],back:[4,3,1],who:'닻줄을 걷을 마지막 당번들'}
 ];
 const keys=['left','up','right'],names=['왼쪽','가운데','오른쪽'],arrows=['←','↑','→'];
 function light(k){return {step:k,face:batches[k].cook.map(n=>n<0?2:0),wait:[...batches[k].cook]}}
 function bake(s,k){
  if(!keys.includes(k)&&k!=='use')return;
  const i=s.wait.indexOf(0),b=batches[s.step];
  if(i!==keys.indexOf(k)){
   if(i===-1)return bad('아직 덜 익었어요. 부채를 한 번 부쳐 주세요.');
   return bad(names[i]+' 전병이 노릇해요. 불을 더 올리기 전에 살펴봐요.');
  }
  let note='유라가 부채를 받아 불씨를 살렸어요.';
  if(i!==-1){
   s.face[i]++;
   if(s.face[i]===2){
    s.wait[i]=-1;note='유라가 따끈한 전병을 기름종이에 말았어요.';
   }else{
    s.wait[i]=b.back[i];note='한쪽은 잘 익었어요. 뒤집은 전병도 한 번 더 살펴보세요.';
   }
  }
  if(s.face.every(n=>n===2)){
   if(s.step===2)return win('마지막 한 장이 다 익었어요. 유라가 작은 보따리 하나를 따로 싸네요.');
   Object.assign(s,light(s.step+1));
   return ok(s.step===1?'아이들이 전병을 물고 부두로 달려가요. 뱃사람 몫도 구워 볼까요?':'새 기름을 발랐어요. 닻줄을 걷는 당번들 몫만 남았어요.');
  }
  s.wait=s.wait.map(v=>v>0?v-1:v);return {note,fx:i<0?'move':'chime'};
 }
 function pancake(g,x,y,w,h,hot,bottom){
  const pale=bottom?'#cd7038':'#fff0ba',edge=hot?'#ffe36b':'#5c3022';
  oval(g,x,y,w,h,edge);
  oval(g,x,y,w-6,h-5,hot?'#eda33b':pale);
  for(let i=0;i<23;i++){
   const a=i*2.42,r=.7*Math.sqrt(i/23);
   const u=x+Math.sin(a)*w*r,v=y+Math.cos(a)*h*r;
   rect(g,u-3,v-2,5+i%4,4,i%6===2?'#497644':i%5===1?ivory:hot||bottom?'#a14c23':'#e5b446');
  }
 }
 function panIcon(g,t=0){
  for(let i=0;i<14;i++)frame(g,51+3*i,39-i*2,12,12,wood);
  oval(g,43,58,41,28,ink,2);oval(g,43,54,40,25,'#7c7071',2);oval(g,43,53,37,23,'#2f2f3c',2);
  pancake(g,43,52,32,19,true,true);
  for(let i=0;i<2;i++)for(let n=0;n<6;n++)rect(g,29+i*15+Math.sin(t*3+n)*3,24-3*n,4,3,ivory);
  glint(g,82,70,2,sun);
 }
 function parcel(g,x,y,k){
  const o=x+Math.floor(k/2)*9;
  frame(g,o-29,y-11,58,20,'#c18756');rect(g,o-26,y-8,52,5,ivory);
  rect(g,o-4,y-11,9,20,'#53914e');rect(g,o,y-9,3,16,mint);
  rect(g,o-26,y+2,17,3,'#9f573d');rect(g,o+11,y+2,15,3,'#9f573d');
 }
 function iron(g,x,y,t,lit){
  timber(g,x-106,y+52,212,48);
  frame(g,x-71,y+51,142,38,'#49222a');
  if(lit)for(let i=-5;i<=5;i++){
   const h=18+Math.sin(5*t+1.4*i)*10;
   rect(g,x+11*i-6,y+85-h,13,h,red);rect(g,x+11*i-4,y+85-.61*h,9,.61*h,sun);
  }
  for(let i=0;i<9;i++)rect(g,x+71+5*i,y-26-i*4,19,16,ink);
  for(let i=0;i<7;i++)rect(g,x+81+5*i,y-28-i*4,13,9,wood);
  oval(g,x,y+15,96,51,ink);
  oval(g,x,y+10,96,51,'#5e5059');
  oval(g,x,y,101,55,ink);oval(g,x,y,96,50,'#a39a8a');oval(g,x,y,91,46,'#373243');
  for(let i=0;i<23;i++)rect(g,x-53+(i*29%111),y-26+(i*19%43),5,3,'#64546a');
 }
 function cookDraw(g,s,e){
  const k=s.step,b=batches[k],t=e.time,d=s.wait.indexOf(0),won=s.face.every(n=>n===2);
  breeze(g,t);
  timber(g,0,254,960,79);
  frame(g,125,9,710,48,'#38262f','#dc9951');
  const n=b.cook.filter(v=>v>=0).length,a=n-s.face.filter(v=>v<2).length;
  e.label(won?'구운 전병을 모두 나눴어요':b.who+'　·　'+a+' / '+n+'장',480,33,ivory,20);
  for(let i=0;i<3;i++){
   const x=186+294*i,y=185,v=s.wait[i],done=v<0,hot=v===0;
   iron(g,x,y,t,!done);
   const msg=b.cook[i]<0?'쉬는 화덕':done?'포장 완료':hot?s.face[i]?'걷기':'뒤집기':v+'번 더 익히기';
   button(g,e,x,94,199,arrows[i]+'　'+msg,hot);
   if(!done){
    const flip=e.prev?.step===k&&e.prev.face[i]===0&&s.face[i]===1;
    const f=flip?Math.sin(clamp(e.elapsed/.38,0,1)*Math.PI):0;
    pancake(g,x,y-f*38,78,Math.max(10,40-30*f),hot,s.face[i]===1);
    for(let j=0;j<2;j++)for(let h=0;h<6;h++)
     rect(g,x-31+j*54+Math.sin(t*5+h*.8)*4,y-43-h*4,4,5,'#fffae588');
    if(hot)for(let j=-1;j<=1;j+=2)glint(g,x+84*j,y-24+Math.sin(5*t+j)*8,2,sun);
   }else if(b.cook[i]>=0){
    parcel(g,x-8,y+5,i);parcel(g,x+9,y-10,i);
   }
   for(let j=0;j<2;j++)frame(g,x-41+j*45,286,37,14,j<s.face[i]&&b.cook[i]>=0?mint:'#4a2532');
  }
  if(!won)button(g,e,480,343,330,use(e)+'  부채질 한 번',d<0);
  else e.label('부두의 아침 장사는 여기까지!',480,344,ivory,18);
 }
 const griddle={
  title:'이름 없이 한 장씩',goals:['아이들 아침','노 젓는 사람들','마지막 당번'],
  initial:()=>light(0),act:bake,draw:cookDraw,
  start:'노릇해진 전병부터 뒤집고, 다시 노릇해지면 걷어요. 서두르지 않아도 돼요.',
  help:(s,e)=>'← 왼쪽　↑ 가운데　→ 오른쪽　·　노란 전병이 없으면 '+use(e)+' 부채질',
  click:(s,x,y)=>y>=316&&x>300&&x<660?'use':y>65&&y<310&&x>40&&x<920?keys[Math.floor((x-40)/294)]:null,
  hint(s,e){
   const i=s.wait.indexOf(0);
   if(i<0)return use(e)+'로 부채를 한 번 부쳐요. 노란 테두리가 켜지는지 보세요.';
   return arrows[i]+' '+names[i]+' 전병을 '+(s.face[i]?'걷어 유라에게 건네요.':'뒤집어 뒷면도 익혀요.');
  }
 };
 put('saltflight',{
  token:'부두 전병판',icon:panIcon,scene:griddle,
  intro:[
   '그런데 너, 아침은 먹었어?',
   '@아뇨. 유라 씨는요? 아까부터 주머니에 든 종이만 만지시던데.',
   '여기 줄을 서면 전병을 한 장씩 줬어. 이 판에 구운 게 바삭하니 참 맛있었는데.',
   '@아직 기름 냄새도 나요. 장사가 그렇게 잘됐는데 왜 그만두셨대요?',
   '배급 장부에 이름이랑 타는 배를 같이 쓰라고 했거든. 그 뒤론 애들도 안 와.',
   '@오늘은 이름 안 물어보면 되죠. 몇 장 구울지만 저한테 알려 주세요.',
   '……이 화덕에 불 지피는 법, 서린한테 배웠어. 내가 부채 잡으면 늘 팔부터 걷어 줬지.',
   '@그럼 오늘은 제가 걷어 드릴게요. 먼저 왼팔부터요.'
  ],
  ask:'유라와 함께 부두 전병판에 다시 불을 지필까요?',accept:'전병을 구워 나눈다',
  brief:['너는 아이들부터 불러 줘. 판을 달궈 놓을 테니까.',
   '@줄 서는 순서대로 한 장씩이에요. 이름은 안 적어도 돼요!'],
  ending:['마지막 한 장은 네 거야. 얼른 먹어.',
   '@반씩 나눠요. 그런데 저기 따로 싸 놓은 건 누구 거예요?',
   '끝이 좀 탔지? 서린은 항상 저렇게 탄 것만 골라 먹었어.',
   '@부두에서 다들 유라 씨를 그렇게 기다렸겠어요. 아침마다 전병도 구워 주고.',
   '내가 여기서 처음 얻어먹은 날도 서린은 탄 걸 먹더라. 난 그게 제일 맛있나 했어.',
   '@……전병 식기 전에 배에 올라야겠네요. 제가 보따리를 들게요.'],
  after:['누가 화덕 옆에 반죽을 놓고 갔어. 어제는 기름, 오늘은 보릿가루.',
   '@누구한테 고맙다고 해야 할지 모르겠네요.',
   '그냥 한 장 더 굽자. 내일 저 앞을 지나는 사람 중에 있겠지.',
   '@그럼 오늘도 소매부터 걷어 드릴게요.']
 });

})();

