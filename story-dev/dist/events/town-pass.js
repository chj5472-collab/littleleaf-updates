'use strict';
// Two voluntary town visits. Both records live entirely in the episode's
// JSON checkpoint. Nothing here advances the expedition or chooses a reply.
(()=>{
 const days=window.LeafTownDays;
 const green='#8bf2c9',gold='#ffdf90',paper='#fff4d2',rose='#ffb5a0';
 const arrows={left:'←',right:'→',up:'↑',down:'↓'};
 const inside=(n,a,b)=>Number.isInteger(n)&&a<=n&&n<=b;
 const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 // Small pixel masks, compiled into horizontal spans just once.
 function stamp(rows,palette){
  const spans=[];
  rows.forEach((r,y)=>{
   for(let x=0;x<r.length;){
    let i=x+1;while(i<r.length&&r[i]===r[x])i++;
    if(palette[r[x]])spans.push([x,y,i-x,palette[r[x]]]);
    x=i;
   }
  });
  return (g,x,y,size=2)=>{for(const [u,v,w,c] of spans)rect(g,x+u*size,y+v*size,w*size,size,c)};
 }
 const saddle={k:'#321e28',d:'#603037',b:'#954335',s:'#c66b41',o:'#ef9d54',m:'#4b2a31',l:'#ffe9b0',y:'#ffca60',w:'#fff6df',c:'#4e9b8e'};
 const horse=stamp([
  '..........................k...k',
  '.........................kbk.kok',
  '.......................kkkskkssk',
  '......................kmmdoossbk',
  '.....................kdkbsossllsk',
  '....................kddksooskbsllk',
  '...................kmdkosssskbbslsk',
  '..................kkddkossbssbbkwwsk',
  '...................kdkossbbykkkykkddk',
  '..................kmkbossbkbbkmmksddk',
  '..................kkkbsbbkkbsk..kmmk',
  '.......kkkkkkkkkkkkdssbbkybbk....kk',
  '....kkkoooosssssssskobskbsbbk',
  '..kkmksoossskkkkkbbykbksbbbdk',
  '.kmdksosssbkcccccksbkkbsbbddk',
  'kmdkbsossbkyylllyykbddbbdddk',
  'kmkkbssssbkccccccckbdkdddbk',
  'kdk.kbsbbbdkkkkkkkddbkybbbk',
  'kk..kbbbbbddbbbbbbdddbkbbdk',
  '....kdbbdddddddddddddbbddk',
  '.....kdssbkkkkkkkkkkkbssk',
  '.....kbssk..........kdbsk',
  '.....kbbdk..........kdbbk'
 ],saddle);
 const nearLeg=stamp(['.kbbk','.ksbk','kbbk','kdk','.ksk','.klk','.klk','.kkmk','.kkkk'],saddle);
 const farLeg=stamp(['kddk','kddk','.kdk','.kdk','..kdk','..kdk','..klk','..kmmk','..kkkk'],saddle);
 const wheel=stamp([
  '.....kkkkkkk','...kkoyyyyookk','..kysbbbbbbsbok','.kysdk..bo..kdok','.kob.bk.bo.kb.bk',
  'kybk..bbobbb..kbk','ksk....byyb....bk','ksk...kyllok...bk','ksbbbboywlyobbbbk',
  'ksk...koyybk...bk','ksk....bbob....bk','kbsk..bbobsb..ksk','.ksb.bk.bo.kb.sk',
  '.ksbdk..bo..kssk','..ksbdddddddbsk','...kkbsssssbkk','.....kkkkkkk'
 ],saddle);
 const sack=stamp([
  '...k...k','..kolkksk','...ksosk','...kbbbk','..koyyosk','.kollossbk','kolloyossbk',
  'koyoyysssbk','kysyyssssbk','kossossbbbk','.kbssssbbk','..kkkkkkk'
 ],saddle);
 const blue={k:'#212334',d:'#54334a',b:'#754138',t:'#ab5940',s:'#f09251',y:'#ffe496',w:'#fff4d1',g:'#61ccb0',l:'#c4ffe1',n:'#29716f',h:'#437f9c'};
 const flower=stamp(['..yy..','.ysyy.','yswsys','.syys.','..gn.g','g.gngg','.gng..','..n...'],blue);
 const bell=stamp(['...kk...','..kyyk..','..kssk..','.kywwsk.','.kyysbk.','.ksysbk.','kwwwyysk','kkkkkkkk','...ys...'],blue);
 function road(g,y,width){
  rect(g,0,y,width,24,'#35232c');
  rect(g,0,y+3,width,14,'#845044');
  for(let x=0;x<width;x+=31){
   rect(g,x,y,29,5,'#efb76c');rect(g,x,y+3,23,5,'#cd8956');
   rect(g,x+8,y+10,18,4,'#a46344');rect(g,x+9,y+16,9,3,'#613537');
   if(!(x%3)){rect(g,x+6,y-4,5,5,'#618346');rect(g,x+2,y-7,4,5,'#bdd66a')}
  }
 }
 function wagon(g,x,y,load,t,travel){
  const art=days.art,dx=travel?Math.round(Math.sin(6*Math.PI*travel)*3):0;
  const by=y-92-Math.abs(dx);
  rect(g,x-90,y-5,320,7,'#442430a8');
  // Dappled chestnut, cream stockings, brass breast collar.
  const hx=x+98;
  farLeg(g,hx+24-dx,y-28,3);farLeg(g,hx+59+dx,y-28,3);
  nearLeg(g,hx+12+dx,y-27,3);nearLeg(g,hx+60-dx,y-27,3);
  horse(g,hx,y-94-Math.abs(dx),3);
  for(let i=0;i<22;i++){
   const k=Math.round(3*Math.sin(i*.18+t*2));
   rect(g,hx+6-i*2+k,y-55+i,7,3,i<14?'#563038':'#9f533b');
  }
  // Brass rail, reins and bowed, red rain cover.
  rect(g,x+38,y-47,132,7,'#442534');rect(g,x+38,y-45,132,3,'#f4a451');
  for(let i=0;i<22;i++)rect(g,x+61+i*6,y-71+Math.round(Math.sin(i*.15)*11),6,2,'#582732');
  bell(g,hx+73,y-57,2);
  for(let i=0;i<6;i++){
   const u=x-88+i*29,d=[9,3,0,0,3,9][i];
   rect(g,u,by-26+d,30,19,'#402036');
   rect(g,u+1,by-23+d,29,15,i%2?'#ffd594':'#b74139');
   rect(g,u+2,by-23+d,24,4,i%2?'#fff3c7':'#ef8156');
   rect(g,u+4,by-10+d,20,4,i%2?'#b87e51':'#762739');
  }
  for(const v of [-74,68]){
   rect(g,x+v,by-6,8,54,'#482734');rect(g,x+v+2,by-6,3,52,'#d59053');
  }
  rect(g,x-64,y-54,130,19,'#64383a');
  const sx=x+load*26;
  sack(g,sx-17,y-87,3);
  rect(g,x-88,y-57,176,34,'#321e28');
  for(let j=0;j<3;j++){
   rect(g,x-84,y-54+j*9,168,8,j===2?'#8d4637':'#b6663f');
   rect(g,x-84,y-54+j*9,168,2,'#f4ae64');
  }
  for(const v of [-80,-28,20,72]){
   rect(g,x+v,y-55,8,29,'#5f3737');rect(g,x+v+2,y-53,3,4,'#ffe5a3');
  }
  for(const v of [-55,55])wheel(g,x+v-17,y-34);
  art.gem(g,sx,y-95,'#ffdd69');
 }
 // Signed forces point down the slope. At a trot the lateral pull doubles.
 // The horse can take either gait unless the road itself asks for one.
 const trails=[
  [['나무 고개',2],['풀밭',0],['산모퉁이',-2],['숲길',1]],
  [['오르막',-1,2],['오솔길',1],['징검다리',0,1],['돌비탈',-2],['큰 굽이',2]],
  [['자갈밭',1,1],['오르막',1,2],['갈림길',-1],['밭둑',-2],['다리',0,1],['마을 앞',0]]
 ];
 const gait=['','천천히','빠르게'];
 const arrived=s=>s.step===2&&s.i===trails[2].length;
 const section=s=>trails[s.step][s.i];
 const wind=s=>(section(s)?.[1]||0)*s.speed;
 const lean=s=>s.load+wind(s);
 const force=v=>!v?'가운데':(v>0?'오른쪽 ':'왼쪽 ')+Math.abs(v);
 function coach(s){
  if(arrived(s))return 'use';
  const [,slope,need]=section(s);
  if(need&&need!==s.speed)return need===1?'down':'up';
  if(Math.abs(slope)===2&&s.speed>1)return 'down';
  return lean(s)>1?'left':lean(s)<-1?'right':'use';
 }
 function cue(s){
  if(arrived(s))return '모두 무사히 도착했어요.';
  const [name,slope,need]=section(s);
  if(need&&need!==s.speed)return name+'에서는 '+gait[need]+' 가야 해요.';
  if(Math.abs(slope)===2&&s.speed>1)return '이 속도면 바퀴가 들려요. 천천히 가세요.';
  if(Math.abs(lean(s))>1)return (lean(s)>0?'오른쪽':'왼쪽')+' 바퀴에 짐이 쏠렸어요.';
  if(s.step===2&&s.i===5)return '마지막 길이에요. 천천히 가면 들꽃을, 빠르게 가면 말방울을 챙길 수 있어요.';
  return '두 바퀴가 고르게 닿아요. 출발해도 좋아요.';
 }
 const cart={
  title:'두 바퀴가 닿는 길',goals:['고갯길 내려가기','돌밭 건너기','마중 나온 집까지'],
  intro:[
   '저기 빈 마차 보이세요? 고개를 넘을 때마다 저 자리에 한 대씩 두고 왔어요.',
   '@무거워서 버리고 가신 거예요?',
   '아뇨. 돌아올 때 누가 걸어오고 있을까 봐요. 바퀴도 고쳐 두고, 담요도 깔고.',
   '오늘은 그 담요를 덮은 사람들이 마을 어귀까지 마중을 나왔네요.',
   '@그럼 오늘은 마차도 다 데려가요. 제가 맨 앞에서 짐을 옮길게요.',
   '두 바퀴가 다 땅에 닿는지 봐 주세요. 말이 빨라지면 짐도 두 배로 쏠려요.',
   '@+저 뒤에 아이가 손을 드네요. 출발하래요.'
  ],
  outro:s=>[
   '한 대, 두 대…… 이상하네. 아무리 세도 하나가 모자라요.',
   '@렌 씨가 타고 온 건 세셨어요?',
   '+아이고. 내가 탄 마차를 맨날 빼먹네요.',
   ...(s.speed===1?['@천천히 오길 잘했어요. 아이가 길가에서 꺾은 꽃이에요.','어, 이거 책에 눌러 달라네요. 마부 수첩 한번 빌려줄까요?']:
    ['@마지막에 말방울을 울렸더니 온 동네가 따라 뛰던데요.','저 애가 방울 하나를 떼어 달래요. 내일은 자기가 절 데리러 온다고.']),
   '@내일은 쉬는 날이잖아요.',
   '그래서요. 저도 한번 타 보고 싶었거든요. 저 뒤에, 담요 깔린 자리에.'
  ],
  keepsake:s=>s.speed===1?'들꽃 책갈피':'마중 방울',
  start:'짐과 비탈이 서로 반대쪽을 누르게 해 보세요. 빨리 달리면 비탈의 힘이 두 배예요.',
  useLabel:'출발',doneTitle:'모두 집에 왔어요',
  initial:()=>({step:0,i:0,load:0,speed:1}),
  valid:s=>!!s&&inside(s.step,0,2)&&inside(s.i,0,trails[s.step].length-1+(s.step===2?1:0))&&
   inside(s.load,-2,2)&&inside(s.speed,1,2)&&(!arrived(s)||Math.abs(s.load)<=1),
  advice:coach,
  help:(s,e)=>'← → 짐 옮기기   ↑ 빠르게   ↓ 천천히   ·   보석이 초록 칸에 들면 '+e.key+'로 출발',
  hint(s,e){
   const a=coach(s);
   if(a==='use')return cue(s)+'  '+e.key+' · 출발';
   return cue(s)+'  '+arrows[a]+' '+({up:'속도를 높여요.',down:'속도를 늦춰요.',left:'짐을 왼쪽으로 한 칸.',right:'짐을 오른쪽으로 한 칸.'})[a];
  },
  act(s,cmd){
   if(arrived(s))return {won:true};
   if(cmd==='left'||cmd==='right'){
    const n=clamp(s.load+(cmd==='left'?-1:1),-2,2);
    if(s.load===n)return {note:'짐이 난간에 닿았어요. '+cue(s),fx:'bad'};
    s.load=n;
   }else if(cmd==='up'||cmd==='down')s.speed=cmd==='up'?2:1;
   else if(cmd==='use'){
    if(coach(s)!=='use')return {note:cue(s),fx:'bad'};
    if(++s.i===trails[s.step].length){
     if(arrived(s))return {won:true,note:'맨 뒤의 마차까지 마을 앞에 멈춰 섰어요.',fx:'good'};
     s.i=0;s.step++;
     return {note:s.step===1?'고개를 넘었어요. 오르막에선 속도를 높여야 해요.':'돌밭도 지났어요. 마을에 불이 하나둘 켜지네요.',fx:'good'};
    }
    return {note:cue(s),fx:'chime'};
   }
   return {note:cue(s),fx:'move'};
  },
  click(s,x,y){
   if(x>=626&&x<937&&y>=110&&y<155)return x<781?'left':'right';
   if(x>=626&&x<937&&y>=160&&y<206)return x<781?'down':'up';
   if(x>=626&&x<937&&y>=211&&y<254)return 'use';
  },
  souvenir:souvenirCart,draw:drawCart
 };

 function drawCart(g,s,e){
  const art=days.art,{time:t,label}=e,finish=arrived(s),row=trails[s.step],before=e.prev;
  const f=Math.min(1,e.elapsed*3.2),move=before&&f<1&&e.action==='use'&&(s.i!==before.i||s.step!==before.step);
  const ride=move?f:0,shift=move?-Math.round(Math.sin(Math.PI*f)*12):0;
  road(g,227,608);
  for(let i=0;i<4;i++)flower(g,16+i*158+shift,214+(i%2)*3);
  // The ribbon stays where the player tied it in the mountain encounter.
  const x=245+shift;
  wagon(g,x,227,before&&f<1?before.load+(s.load-before.load)*f:s.load,t,ride);
  if(e.response===0||e.response===1){
   const a=e.response?x+87:x-71,b=e.response?164:133;
   rect(g,a,b,13,5,'#e5494c');rect(g,a+5,b+4,5,9,'#ff6973');rect(g,a+7,b+11,5,5,'#c22d43');
  }
  e.actor(93,227,1,ride*56,.87);
  art.person(g,'ren',540,227,108,-1,t);
  const leg=section(s);
  label(finish?'마지막 마차까지 도착했어요.':leg[0]+'   ·   '+(s.i+1)+' / '+row.length,302,29,gold,22);
  label(finish?'“내일은 뒷자리에 탈래요.”':'짐  '+force(s.load)+'     비탈  '+force(wind(s)),302,62,paper,18);
  if(finish)(s.speed===1?flower:bell)(g,289,80,3);
  art.panel(g,614,10,335,248);
  label(finish?'정차':Math.abs(lean(s))>1?'쏠림  ·  '+force(lean(s)):'균형  ·  '+force(lean(s)),781,35,Math.abs(lean(s))>1?rose:green,18);
  for(let i=-4;i<=4;i++){
   rect(g,766+i*33,70,30,21,Math.abs(i)<=1?'#62bf89':'#a65d49');
   rect(g,768+i*33,72,26,4,Math.abs(i)<=1?'#b4f9ae':'#ec996c');
  }
  const a=781+33*clamp(lean(s),-4,4);
  rect(g,779,53,4,13,gold);rect(g,Math.min(781,a),61,Math.abs(a-781)+2,3,gold);
  rect(g,a-2,61,4,17,gold);art.gem(g,a,80,'#fff292');
  if(finish){
   (s.speed===1?flower:bell)(g,761,119,5);
   label(cart.keepsake(s),781,195,gold,21);label('렌이 남긴 선물',781,224,paper,17);
  }else{
   for(let i=0;i<2;i++){
    const x=626+158*i;
    art.panel(g,x,110,152,43,false);label(i?'짐 오른쪽 →':'← 짐 왼쪽',x+76,132,paper,17);
    art.panel(g,x,160,152,43,s.speed===i+1);label(i?'↑ 빠르게':'↓ 천천히',x+76,182,s.speed===i+1?gold:paper,17);
   }
   const safe=coach(s)==='use';
   art.panel(g,626,211,310,38,safe);
   label(safe?e.key+'  ·  출발':leg[2]&&leg[2]!==s.speed?'걸음 바꾸기':s.speed===2&&Math.abs(leg[1])===2?'천천히 가기':'짐 맞추기',781,231,safe?green:rose,18);
  }
  const w=Math.floor(936/row.length);
  row.forEach(([name,tilt,v],i)=>{
   const left=12+i*w,cx=left+(w-6)/2,active=i===s.i,past=i<s.i;
   art.panel(g,left,271,w-6,96,active);
   label((active?'◆  ':'')+name,cx,292,active?gold:past?green:paper,18);
   if(past){label('통과',cx,330,green,19);return}
   label(tilt?(tilt<0?'←  ':'→  ')+Math.abs(tilt):'평지',cx,322,gold,18);
   label(v?gait[v]+' 필수':s.step===2&&i===5?'들꽃 / 방울':'걸음 자유',cx,348,v?rose:green,16);
  });
 }
 // The two people in a watch may exchange duties. A person who knows
 // two trades can fill either position, but cannot stand in for a partner.
 const posts=['성문','망루','대피소'];
 const badges=['','방패','횃불','나팔'];
 const duties=[
  {names:['문지기','창병','숯장이','등지기'],skills:['1','1','2','2'],needs:['12','12'],order:'0123'},
  {names:['방패병','호위병','화톳불지기','등불지기','파발꾼','나팔수'],skills:['1','1','2','2','3','3'],needs:['23','13','12'],order:'012345'},
  {names:['보초','순찰병','화로지기','신병','악사','정찰병'],skills:['1','12','2','3','3','13'],needs:['33','11','23'],order:'325410'}
 ];
 function fits(plan,order,i){
  const [a,b]=plan.needs[i],u=plan.skills[+order[2*i]],v=plan.skills[+order[2*i+1]];
  return u.includes(a)&&v.includes(b)||u.includes(b)&&v.includes(a);
 }
 const settled=(d,order)=>d.needs.every((_,i)=>fits(d,order,i));
 const done=s=>s.step===2&&settled(duties[2],s.order);
 const slot=(step)=>({step,order:duties[step].order,cursor:0,held:-1});
 function swap(str,a,b){
  const o=[...str];o[a]=str[b];o[b]=str[a];return o.join('');
 }
 const distances=[];
 // Reverse breadth-first search from every correct assignment (at most 720
 // rosters). Hints improve the current arrangement instead of resetting it.
 function table(step){
  if(distances[step])return distances[step];
  const d=duties[step],cost=new Map(),queue=[];
  function visit(str,rest){
   if(!rest){
    if(settled(d,str)){cost.set(str,0);queue.push(str)}
    return;
   }
   for(const id of rest)visit(str+id,rest.replace(id,''));
  }
  visit('',d.order);
  for(const str of queue){
   for(let i=0;i<str.length;i++)for(let j=0;j<i;j++){
    const v=swap(str,i,j);
    if(!cost.has(v)){cost.set(v,cost.get(str)+1);queue.push(v)}
   }
  }
  distances[step]=cost;return cost;
 }
 const manhattan=(i,j)=>Math.abs((i>>1)-(j>>1))+Math.abs((i%2)-(j%2));
 function aim(s){
  const {order,cursor,held}=s,cost=table(s.step),n=cost.get(order);
  let best=Infinity,to=held;
  for(let i=0;i<order.length;i++){
   if(held>=0&&held!==i)continue;
   for(let j=0;j<order.length;j++)if(i!==j&&cost.get(swap(order,i,j))<n){
    const dist=held<0?manhattan(cursor,i)+manhattan(i,j):manhattan(cursor,j);
    if(dist<best){best=dist;to=held<0?i:j}
   }
  }
  return to;
 }
 function direct(s){
  if(done(s))return 'use';
  const to=aim(s),i=s.cursor;
  return i===to?'use':(to>>1)!==(i>>1)?(i<to?'down':'up'):to%2?'right':'left';
 }
 const guards={
  title:'대장 없는 당직표',goals:['저녁 성문 닫기','한밤의 교대','동틀 무렵의 두 신호'],
  intro:[
   '성벽에 등을 기대면 이상하게 졸음이 쏟아져. 서 있으면 괜찮은데.',
   '@그럼 누워 보신 적은요?',
   '……그런 소리를 하는 녀석이 또 있구나. 신병 하나가 아까 내 침낭을 펴 놓고 갔다.',
   '@당직표 좀 빌려주세요. 어라, 저녁에도 한밤중에도 대장님 이름이 있잖아요.',
   '저녁엔 문을 걸어야지. 밤엔 횃불을 갈아야 하고. 동틀 때는…….',
   '@*그 일을 전부 가르쳐 주셨잖아요. 저 사람들이 누구한테 배웠겠어요?',
   '그래. 그럼 오늘 밤은 자네가 짝을 지어 봐라. 내 이름은 빼고.'
  ],
  outro:s=>[
   '내 이름을 빼고도 빈자리가 없군. 그동안 뭘 하느라 그렇게 바빴을까.',
   '@쉴 사람 몫의 침낭까지 대장님이 펴고 다니셨다면서요.',
   s.order.slice(4).includes('3')?'신병이 대피소에서 나팔을 불었구나. 저 애는 끝에 가서 음이 꼭 올라가거든.':'대피소 쪽 소리는 유난히 부드럽구나. 애들이 깰까 봐 나팔 끝에 수건을 댔어.',
   '@벌써 날이 밝았네요. 주무셨어요?',
   '한숨도 못 잤다. 내내 귀를 기울이고 있었어.',
   '@+제가 이불을 덮어 드릴 때 코를 고시던데요.',
   '……그 얘기는 당직 일지에서 빼 주게.'
  ],
  keepsake:s=>s.order.slice(4).includes('3')?'신병의 나팔':'접어 둔 침낭',
  initial:()=>slot(0),
  valid(s){
   if(!s||!inside(s.step,0,2)||typeof s.order!=='string')return false;
   const d=duties[s.step],n=d.names.length;
   if(s.order.length!==n||[...s.order].sort().join('')!=='012345'.slice(0,n)||!inside(s.cursor,0,n-1)||!inside(s.held,-1,n-1))return false;
   return !settled(d,s.order)||(s.step===2&&s.held===-1);
  },
  advice:direct,
  start:'두 사람이 왼쪽에 표시된 일을 하나씩 맡아요. 같은 줄에서는 누가 어느 일을 맡아도 돼요.',
  useLabel:'이름표',doneTitle:'대장님, 주무세요',
  help(s,e){
   return '방향키로 이동하고 '+e.key+'로 이름표 두 개를 맞바꾸세요. '+(s.step===2?'특기가 둘이어도 한 가지 일만 맡아요.':'모든 줄에 불을 켜면 교대해요.');
  },
  hint(s,e){
   if(done(s))return '새벽 당직까지 정해졌어요.';
   const dir=direct(s),to=aim(s),d=duties[s.step],name=d.names[s.order[to]];
   const next=s.held===to?'집은 자리에 다시 놓아요.':s.held<0?name+' 이름표를 집어요.':name+' 이름표와 바꿔요.';
   return (arrows[dir]||e.key)+'  '+(dir==='use'?next:posts[to>>1]+'의 '+name+' 쪽으로 이동하세요.');
  },
  click(s,x,y){
   for(let i=0;i<s.order.length;i++){
    const b=tile(s,i);
    if(x>=b.x&&x<b.x+215&&y>=b.y&&y<b.y+94)return 'tag'+i;
   }
  },
  act(s,cmd){
   if(done(s))return {won:true};
   const d=duties[s.step],n=s.order.length;
   if(/^tag[0-5]$/.test(cmd)&&+cmd[3]<n){s.cursor=+cmd[3];cmd='use'}
   const i=s.cursor,who=d.names[s.order[i]];
   if(cmd!=='use'){
    if(cmd==='left'&&i%2)s.cursor--;
    if(cmd==='right'&&!(i%2))s.cursor++;
    if(cmd==='up'&&i>1)s.cursor-=2;
    if(cmd==='down'&&i<n-2)s.cursor+=2;
    return {note:s.held>=0?d.names[s.order[s.held]]+' 이름표를 들고 있어요. 같은 자리를 고르면 내려놓아요.':posts[s.cursor>>1]+' · '+d.names[s.order[s.cursor]]+' 이름표'};
   }
   if(s.held<0){s.held=i;return {note:who+' 이름표를 집었어요. 맞바꿀 사람을 고르세요.',fx:'move'}}
   const h=s.held;s.held=-1;
   if(h===i)return {note:'이름표를 제자리에 놓았어요.'};
   s.order=swap(s.order,h,i);
   if(done(s))return {won:true,note:'동이 텄어요. 대장님의 침낭은 아직 따뜻해요.',fx:'good'};
   if(settled(d,s.order)){
    Object.assign(s,slot(s.step+1));
    return {fx:'good',note:s.step===1?'성문을 닫았어요. 이제 대피소에도 불을 밝혀 주세요.':'새벽에는 성문에서 나팔 둘이 마주 불어요. 두 가지를 배운 사람도 있어요.'};
   }
   const missing=d.needs.findIndex((_,j)=>!fits(d,s.order,j));
   return {note:posts[missing]+'에 '+d.needs[missing].split('').map(k=>badges[k]).join(', ')+' 담당이 한 명씩 필요해요.',fx:'move'};
  },
  souvenir:souvenirGuard,draw:drawRoster
 };

 const crest=[
  null,
  stamp([
   '.......kkk.......','.....kkywykk.....','...kkyywyyyykk...','.kkyyhhhwhhhyykk.',
   'kyyhhhhhwhhhhhyyk','kyhhnnnhwhnnnhhyk','kyhnnnnhwhnnnnnyk','kyhhggggwgggghhyk',
   'kywwwwwwwwwwwwwyk','kyhhggggwgggghhyk','.kyhnnnhwhnnnhyk.','.kyhnnnhwhnnnhyk.',
   '..kyhnnhwhnnhyk..','..kyyhnhwhnhyyk..','...kyyhhwhyyyk...','.....kyywyk.....',
   '......kyyyk......','........k........'
  ],blue),
  stamp([
   '........s........','.......sy........','......sys..s.....','....s.syy.sy.....','...sysyysyyys....',
   '...sysyywyyss....','...ssyywwyyst....','....sywwwyst.....','....ktyyystk.....','....kyyyyyyk.....',
   '.....kbttbk......','.....kyyyyk......','......kstk.......','......kstk.......','......kstk.......',
   '......ktbk.......','......kyyk.......','.......kk........'
  ],blue),
  stamp([
   '..............kk.','.............kyk.','............kywk.','...........kyywk.','..........kyywwk.',
   '.kk......kyysyyk.','.kykk...kyssyyyk.','.kyyykkkyysyssyk.','..kysyyyyssskkyk.','...kysssstsk..kk.',
   '....kkyyytk......','......kstk.......','....kkkyykkk.....','....kyyywwyk.....','.....ktttsk......',
   '......kyyk.......','.......kk........'
  ],blue)
 ];
 // A small view through the parapet. A lamp lights when both duties are covered.
 function battlement(g,s,e,ok){
  const art=days.art,x=683,y=14,t=e.time,sky=['#372a4b','#142638','#56527a'][s.step];
  rect(g,x,y,261,342,sky);
  const shades=[['#784058','#bc5953','#e88f57'],['#17394f','#274969','#2d6571'],['#895c86','#da7984','#f5b468']][s.step];
  shades.forEach((c,i)=>rect(g,x,91+32*i,261,164-i*32,c));
  for(let i=0;i<21;i++){
   const l=x+10+(i*29)%241,u=24+(i*61)%89;
   rect(g,l,u,2,2,'#accadd');
   if(Math.sin(t*2+i)>.55){rect(g,l-2,u,6,2,paper);rect(g,l,u-2,2,6,paper)}
  }
  const sun=s.step===2||done(s);
  for(let n=-12;n<13;n++){
   const w=2*Math.floor(Math.sqrt(156-n*n));
   rect(g,897-w,60+2*n,2*w,2,sun?'#ffe194':'#fff8ca');
   if(!sun&&n<7)rect(g,907-w,47+2*n,2*w,2,sky);
  }
  for(let i=0;i<14;i++){
   const l=684+i*19,b=156+(i*61)%46;
   rect(g,l,b,13,91,'#25384c');
   for(let j=0;j<6;j++)rect(g,l+6-j,b-12+j*2,j*2+2,2,'#26334a');
   if(i%2)rect(g,l+4,b+7,4,8,'#ffce7a');
  }
  for(let i=0;i<4;i++)for(let k=0;k<7;k++){
   const l=684+37*k,u=220+15*i;
   if(i===0&&k%2)continue;
   rect(g,l,u,36,14,'#36445b');rect(g,l,u,34,3,'#8e8fa2');
   rect(g,l+3,u+3,26,8,'#58647a');rect(g,l+15,u+8,15,3,'#485476');
  }
  // A stack of warm blankets waits on a chest.
  rect(g,786,249,64,30,'#351f2c');rect(g,790,252,56,26,'#945738');
  rect(g,794,257,47,4,'#633036');rect(g,813,256,11,14,gold);
  for(let n=0;n<3;n++){
   const l=786+3*n,u=247-9*n;
   rect(g,l,u,61,9,'#4a283e');rect(g,l+2,u,55,7,n===1?'#da9161':'#46928b');
   rect(g,l+6,u,45,2,n===1?'#ffe3a0':'#a1e3bd');rect(g,l+13,u,4,7,paper);
  }
  art.person(g,'edda',736,280,109,1,t);
  e.actor(892,280,-1,0,.87);
  rect(g,683,280,261,76,'#242a3c');
  rect(g,683,280,261,5,'#d7ac72');
  for(let i=0;i<ok.length;i++){
   const l=824+(i-(ok.length-1)/2)*71-21;
   rect(g,l,290,4,7,'#ce8551');rect(g,l-15,296,34,6,'#80513a');
   rect(g,l-11,302,26,24,ok[i]?'#f19939':'#535769');
   rect(g,l-7,305,18,18,ok[i]?'#ffda6e':'#35435a');
   rect(g,l,308,4,12,ok[i]?'#fff8d9':'#667284');
   rect(g,l-14,326,32,5,'#b47a41');
   if(ok[i])art.gem(g,l+2,314,gold);
  }
  e.label(done(s)?'오늘은 전원 교대':('당직 등불  '+ok.filter(Boolean).length+' / '+ok.length),813,345,gold,17);
  for(const l of [679,944]){
   rect(g,l,10,5,350,'#8c5a3e');rect(g,l+1,10,2,350,gold);
  }
  rect(g,679,10,270,5,gold);rect(g,679,356,270,5,gold);
 }
 function tile(s,i){
  return {x:211+226*(i%2),y:(s.step===0?88:54)+105*(i>>1)};
 }
 function drawRoster(g,s,e){
  const art=days.art,d=duties[s.step],ok=d.needs.map((_,j)=>fits(d,s.order,j)),label=e.label;
  battlement(g,s,e,ok);
  label('맡길 일',107,29,gold,19);
  label('당직 이름표  ·  한 사람에 한 가지씩',431,29,paper,19);
  d.needs.forEach((pair,j)=>{
   const {y}=tile(s,j*2);
   art.panel(g,13,y,187,94,ok[j]);
   label(posts[j]+'  ·  '+(ok[j]?'배치 완료':'빈 임무'),106,y+18,ok[j]?green:gold,16);
   [...pair].forEach((id,i)=>{
    const x=66+i*80;
    crest[id](g,x-17,y+29,2);
    label(badges[id],x,y+78,paper,16);
   });
  });
  [...s.order].forEach((p,i)=>{
   const {x,y}=tile(s,i),select=i===s.cursor&&!done(s),hold=s.held===i;
   const id=+p,skills=d.skills[id];
   art.panel(g,x,y,215,94,hold||select);
   if(select){
    const c=hold?'#fff0b2':green;
    rect(g,x+6,y+6,203,3,c);rect(g,x+6,y+85,203,3,c);
    rect(g,x+6,y+9,3,76,c);rect(g,x+206,y+9,3,76,c);
   }
   if(hold)art.gem(g,x+50,y+20,gold);
   label(d.names[id],x+53,y+43,hold?gold:paper,16);
   label(hold?'교대 중':select?'선택':'',x+54,y+66,hold?gold:green,15);
   [...skills].forEach((v,j)=>{
    const u=x+151+(j-(skills.length-1)/2)*48;
    crest[v](g,u-17,y+16,2);
    label(badges[v],u,y+66,paper,16);
   });
  });
  if(!s.step)label('두 사람이 각각 방패와 횃불을 맡으면 당직 등불이 켜져요.',333,332,green,18);
 }
 // The same 96 px stamp is used in the episode header and out on the street.
 // Keep the opaque pixels inside the centre 80 px, including moving details.
 const enamel={...blue,r:'#b63039',p:'#ff7956',o:'#ec8d3d',v:'#207674',c:'#2d9990',a:'#96dcd5',m:'#c0a579',e:'#74412a'};
 const bookmark=stamp([
  '........kk........',
  '.......koyk.......',
  '......kykyk.......',
  '...kkkkkekkkkkk...',
  '...kmyyywyyymek...',
  '...kyvccccccvek...',
  '...kyvccccccvek...',
  '...kyvccccccvek...',
  '...kyvccccccvek...',
  '...kyvccccccvek...',
  '...kyvccccccvek...',
  '...kyvccccccvek...',
  '...kyvccccccvek...',
  '...kyvccnnccvek...',
  '...kyvnnaannvek...',
  '...kyvnayyanvek...',
  '...kyooykkyooek...',
  '...kyykk..kkyek...',
  '...kkk......kkk...'
 ],enamel);
 const brassBell=stamp([
  '......kk..kk......',
  '....kkppkkppkk....',
  '....kprrpprrpk....',
  '....kkrryyrrkk....',
  '.....krkookrk.....',
  '....krkywwykrk....',
  '....kkyywyyokk....',
  '....kywwyyysok....',
  '....kywyyyyook....',
  '....kywyyyyook....',
  '...koyyyyyoosbk...',
  '...kbbeeeebbbdk...',
  '..kkoyoyoyoyoskk..',
  '..kywwyyyyyyyoek..',
  '.koyyyyyyyyyoosbk.',
  '.kekkbbbbbbbbkkek.',
  '..kkkddddddddkkk..',
  '.....kkkkkkkk.....'
 ],enamel);
 const bedding=stamp([
  '....kkkkkkkkkkk....',
  '..kkaakoykggkoykk..',
  '.kgaagkoykggkoykgk.',
  '.kgggckyykggkyykgk.',
  'kgnnnnkoskcckoskcgk',
  'kgnagckbeknnkbekcgk',
  'knaggnkkkkvvkkkkcnk',
  'kngvvkwwykvvkwwyknk',
  'kngnakyyykvvkyyyknk',
  'kngvgkkbknnnnkbkcnk',
  'kngvnnkekvvvvkekcnk',
  '.kncggkekvvvvkeknk.',
  '.knvvnkbkcccckbknk.',
  '..kknnkbknnnnkbkk..',
  '....kkkkkkkkkkk....'
 ],enamel);
 function souvenirCart(g,s,t=0){
  if(!s){wheel(g,14,14,4);return}
  if(s.speed===1){
   bookmark(g,12,10,4);
   flower(g,33,29,5);
  }else{
   const x=38+Math.round(Math.sin(t*3))*4;
   rect(g,x,72,20,16,blue.k);rect(g,x+4,74,12,10,'#ec8d3d');
   rect(g,x+4,77,8,5,'#ffe496');
   brassBell(g,12,8,4);
  }
 }
 function souvenirGuard(g,s,t=0){
  if(!s){crest[1](g,14,12,4);return}
  if(s.order.slice(4).includes('3')){
   const dx=Math.round(Math.sin(t*2))*3;
   rect(g,30,43,8,22,blue.k);rect(g,32,43,4,21,enamel.r);
   rect(g,26+dx,60,16,16,blue.k);rect(g,30+dx,60,8,18,enamel.r);
   rect(g,28+dx,61,12,5,enamel.y);rect(g,32+dx,68,4,8,enamel.p);
   crest[3](g,14,12,4);
  }else bedding(g,10,18,4);
 }
 days.register(2,cart);
 days.register(3,guards);
})();


