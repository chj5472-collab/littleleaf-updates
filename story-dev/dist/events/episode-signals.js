'use strict';
// A tabletop puzzle for Pio's post office and a working model of Edda's walls.
// All game state lives in the hero's episode. Only immutable artwork is cached.
(()=>{
 const register=(i,e)=>window.LeafEpisodes.register(i,e);
 const gold='#ffda78',mint='#a2f7d6',cream='#fff2cc',blue='#a6defd',red='#ffbd9a';
 const mod=(n,m)=>(n%m+m)%m;
 const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const label=(e,str,x,y,c=cream,size=18,align='center')=>e.label(str,Math.round(x),Math.round(y),c,size,align);
 const key=e=>e.key||'Space';
 const between=(x,y,l,t,w,h)=>x>=l&&x<l+w&&y>=t&&y<t+h;
 const spin=(x,a,b)=>mod(x+(a==='left'||a==='up'?-1:1),b);
 const arrow={left:'←',right:'→',up:'↑',down:'↓'};
 const note=(s,fx='move')=>({note:s,fx});
 const bad=s=>note(s,'bad'),good=s=>note(s,'good'),chime=s=>note(s,'chime');
 const job=(e,...all)=>all[['warrior','mage','archer','fighter'].indexOf(e.job)]||all[0];
 function frame(g,x,y,w,h,bg,rim='#b48a55'){
  rect(g,x+4,y,w-8,h,'#17121d');rect(g,x,y+4,w,h-8,'#17121d');
  rect(g,x+5,y+2,w-10,h-4,rim);rect(g,x+2,y+5,w-4,h-10,rim);
  rect(g,x+4,y+4,w-8,h-8,bg);
  rect(g,x+7,y+5,w-14,2,'#fff1b921');rect(g,x+7,y+h-7,w-14,2,'#140d184a');
 }
 function line(g,x1,y1,x2,y2,c,w=2,dashed=false){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/2));
  for(let i=0;i<=n;i++)if(!dashed||i%8<5)rect(g,x1+(x2-x1)*i/n-w/2,y1+(y2-y1)*i/n-w/2,w,w,c);
 }
 function glow(g,x,y,r,rgb){
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,rgb+'bf');light.addColorStop(.45,rgb+'52');light.addColorStop(1,rgb+'00');
  rect(g,x-r,y-r,2*r,2*r,light);
 }
 function dot(g,x,y,r,c){
  for(let i=-r;i<=r;i+=2){const w=Math.round(Math.sqrt(r*r-i*i));rect(g,x-w,y+i,w*2+1,2,c)}
 }
 function focus(g,x,y,w,h,c=gold){
  for(let i=0;i<4;i++){
   const l=i%2?x+w-4:x,t=i&2?y+h-4:y;
   rect(g,l,t-(i&2?10:0),4,14,c);rect(g,l-(i%2?10:0),t,14,4,c);
  }
 }
 function guide(g,e,x,y){
  y+=Math.round(Math.sin(e.time*5)*3);
  for(let i=0;i<4;i++)rect(g,x-11+i*3,y+i*3,22-i*6,3,i===0?'#ffffec':mint);
 }
 const symbols=[
  ['...##...','..####..','.######.','########','#......#','#.####.#','#.#..#.#','########'],
  ['...####.','..####..','.####...','.###....','.###....','.####...','..####.#','...####.'],
  ['...##...','...##...','########','.######.','..####..','.######.','.##..##.','.#....#.'],
  ['......##','....#.##','...####.','..######','.#######','..##..##','..##..##','..######']
 ];
 function glyph(g,id,x,y,c,scale=3){
  const a=symbols[id];for(let i=0;i<8;i++)for(let j=0;j<8;j++)if(a[i][j]==='#')
   rect(g,x+(j-4)*scale,y+(i-4)*scale,scale,scale,c);
 }
 function seal(g,id,x,y){
  const ink=['#814426','#1c555c','#92383b','#623761'][id];
  dot(g,x,y,29,ink);dot(g,x,y,26,'#f9da90');dot(g,x,y,23,ink);dot(g,x,y,21,'#f5d99d');
  glyph(g,id,x,y,ink,4);
 }
 function spriteLight(g,x,y,t,cyan=false){
  const top=Math.round(1+Math.sin(t*11)*2);
  glow(g,x,y-14,49,cyan?'#60e5e8':'#ffb032');
  rect(g,x-8,y-11,16,12,cyan?'#2ecdda':'#fe7429');rect(g,x-5,y-19+top,10,15,cyan?'#83f3ff':'#ffc340');
  rect(g,x-3+top,y-24+top,5,12,cyan?'#91ffff':'#feea80');rect(g,x-3,y-10,6,9,'#fffacf');
  rect(g,x-9,y-16,3,6,'#ffe8a3');rect(g,x+5,y-29-top,2,4,'#fff6a6');
 }
 const images=new Map();
 function still(g,id,draw){
  if(typeof document==='undefined')return draw(g);
  let image=images.get(id);
  if(!image){
   image=document.createElement('canvas');image.width=960;image.height=376;draw(image.getContext('2d'));
   images.set(id,image);
  }
  g.drawImage(image,0,0);
 }
 function table(g){
  still(g,'oak',q=>{
   rect(q,0,0,960,376,'#231623');
   for(let i=0;i<8;i++){
    const y=i*48;
    rect(q,0,y,960,44,['#55302a','#623828','#74412d'][i%3]);rect(q,0,y,960,3,'#a1633c');
    for(let k=0;k<34;k++)rect(q,(k*239+i*49)%1030-80,y+5+(k*13)%36,14+(k*173)%97,2,k%2?'#f6c47019':'#1f102233');
    for(const x of [21,939]){dot(q,x,y+22,5,'#2b1823');rect(q,x-3,y+19,6,3,'#a67e52')}
   }
   glow(q,430,172,430,'#d48739');glow(q,835,290,210,'#d57932');
   for(let i=0;i<10;i++){rect(q,0,i*3,960,3,'#160b201e');rect(q,0,373-i*3,960,3,'#1f0e1b22')}
  });
 }
 function badge(g,e,title,text){
  frame(g,38,13,884,46,'#193236','#b58b55');label(e,title,64,35,gold,18,'left');
  label(e,text,894,35,cream,18,'right');
 }
 function advice(g,e,text){
  frame(g,58,318,844,46,'#1f2d36','#b88c4e');label(e,text,480,341,e.advised?mint:cream,18);
 }
 // A tap-to-turn envelope and two sliding neighbors can reach all 48 layouts.
 // The projected lamp levers form a reversible train with 27 positions.
 const stamps=['화덕','달','별','집'];
 const symbolsFor=n=>n>0?[n-1,n]:[-n, -n-1];
 const edges={18:[19],19:[13],13:[7,14],7:[1,6,8],8:[14],14:[15],15:[9,21,16],16:[22],21:[22],9:[10],10:[11]};
 const lanes=Object.entries(edges).flatMap(([a,list])=>list.map(b=>[Number(a),b]));
 const road=k=>[130+(k%6)*102,106+Math.floor(k/6)*57];
 const atCard=i=>214+i*266;
 const lanternTarget=[2,1,0];
 const knobs=['배수로','돌담','화덕'];
 function paperMove(s,a){
  if(a==='left'||a==='right')s.pick=spin(s.pick,a,3);
  else if(a==='use')s.papers[s.pick]*=-1;
  else if(a==='up'||a==='down'){
   const u=s.pick,v=mod(u+(a==='up'?-1:1),3);
   [s.papers[u],s.papers[v]]=[s.papers[v],s.papers[u]];s.pick=v;
  }
 }
 function turnLamp(s,a){
  if(a==='left'||a==='right'){s.pick=spin(s.pick,a,3);return}
  const k=s.pick,j=(k+1)%3,d=a==='down'?-1:1;
  s.lights[k]=mod(s.lights[k]+d,3);s.lights[j]=mod(s.lights[j]+(k===2?d:-d),3);
 }
 const arrayIs=(a,b)=>a.every((v,k)=>v===b[k]);
 function lane(s,a){
  const dest=s.cell+({left:-1,right:1,up:-6,down:6}[a]||0);
  if(!lanes.some(([x,y])=>x===dest&&y===s.cell||x===s.cell&&y===dest))return -1;
  if(s.cell===14&&dest===15&&!(s.seals&1))return -2;
  if(s.cell===9&&dest===10&&!(s.seals&2))return -3;
  return dest;
 }
 function paperHint(s){
  const match=s.step===0?b=>arrayIs(b.papers,[1,2,3]):s.step===1?b=>arrayIs(b.lights,lanternTarget):
   b=>b.cell===(s.seals===0?6:s.seals===1?21:11);
  if(match(s))return 'use';
  const queue=[{s}],seen=new Set();
  for(let p=0;p<queue.length;p++){
   const here=queue[p],v=here.s,key=s.step===0?[v.pick,...v.papers].join():s.step===1?[v.pick,...v.lights].join():v.cell;
   if(seen.has(key))continue;
   seen.add(key);
   for(const a of ['up','down','left','right','use']){
    const b={...v};
    if(s.step===0){b.papers=v.papers.slice();paperMove(b,a)}
    else if(s.step===1){b.lights=v.lights.slice();turnLamp(b,a)}
    else{b.cell=lane(v,a);if(b.cell<0)continue}
    if(match(b))return here.first||a;
    queue.push({s:b,first:here.first||a});
   }
  }
 }
 function postalHint(s){
  const a=paperHint(s);
  if(s.step===0){
   if(a==='use')return '선택한 봉투의 앞뒤를 바꾸세요.';
   if(a==='left'||a==='right')return arrow[a]+' 옆 봉투를 선택하세요.';
   return arrow[a]+' 지금 봉투를 '+(a==='up'?'왼쪽':'오른쪽')+' 봉투와 맞바꾸세요.';
  }
  if(s.step===1)return (a==='left'||a==='right')?arrow[a]+' 옆 등잔을 선택하세요.':arrow[a]+' '+knobs[s.pick]+'의 손잡이를 한 칸 '+(a==='up'?'올리세요.':'내리세요.');
  if(a==='use')return s.cell===11?'굴뚝에서 연기가 오른쪽으로 나요. 편지를 건네세요.':'여기서 봉투에 '+(s.cell===6?'달':'별')+' 소인을 찍으세요.';
  return arrow[a]+' '+(s.seals===0?'달 소인':s.seals===1?'별 소인':'오른쪽으로 연기가 나는 집')+' 쪽으로 한 칸 가세요.';
 }
 function deliver(s,a){
  if(a==='use'){
   if(s.cell===6||s.cell===21){
    const bit=s.cell===6?1:2;
    if(s.seals&bit)return note('이 소인은 이미 찍었어요.');
    s.seals|=bit;
    return good(bit===1?'달 소인을 찍자 골목의 빗장이 풀렸어요.':'별 소인이 반짝이자 집으로 가는 길이 열렸어요.');
   }
   if(s.cell===1)return bad('이 집 굴뚝에선 연기가 왼쪽으로 나요. 반대편 집을 찾아보세요.');
   if(s.cell===11&&s.seals===3){
    s.delivered=true;
    return {...chime('봉투를 문틈에 끼우자 부엌에서 빵 냄새가 흘러나와요.'),won:true};
   }
   return bad('달과 별 소인을 찍고 연기가 오른쪽으로 나는 집을 찾으세요.');
  }
  const dest=lane(s,a);
  if(dest===-2)return bad('다리에 달이 새겨져 있어요. 먼저 왼쪽에서 달 소인을 받아요.');
  if(dest===-3)return bad('별이 새겨진 문이에요. 아래쪽에 소인대가 보여요.');
  if(dest<0)return bad('담장에 막혔어요. 갈색 길을 따라가세요.');
  s.cell=dest;
  if(dest===6||dest===21)return note((dest===6?'달':'별')+' 소인대예요. 여기서 도장을 찍을 수 있어요.');
  if(dest===1||dest===11)return note('굴뚝 위에 피어나는 연기가 어느 쪽으로 가는지 보세요.');
  return note(s.seals===3?'연기가 오른쪽으로 나는 집이 목적지예요.':s.seals?'아랫길에서 별 소인을 받아요.':'왼쪽 물길 건너 달 소인이 있어요.');
 }
 function postalAct(s,a,e){
  if(s.step===2)return deliver(s,a);
  if(a.startsWith('pick:')){
   const k=Number(a.slice(5));
   if(!Number.isInteger(k)||k<0||k>2)return bad('봉투나 등잔을 하나 골라 주세요.');
   s.pick=k;return note(s.step?'위아래로 등잔 높이를 바꿔 보세요.':'뒤집거나 옆 봉투와 자리를 바꿔 보세요.');
  }
  if(s.step===0){
   paperMove(s,a);
   if(arrayIs(s.papers,[1,2,3])){
    s.pick=0;s.step=1;
    return chime('소인이 맞물리자 종이 너머로 세 풍경이 떠올라요.');
   }
   const stamps=s.papers.map(symbolsFor);
   if(a==='left'||a==='right')return note(key(e)+'로 뒤집고 ↑ ↓로 자리를 바꿀 수 있어요.');
   if(stamps[0][1]===stamps[1][0]||stamps[1][1]===stamps[2][0])return good('한 쌍이 이어졌어요. 화덕에서 출발해 집에 도착해야 해요.');
   return note('소인의 양쪽 반을 맞추세요. 화덕은 맨 왼쪽이에요.');
  }
  turnLamp(s,a);
  if(arrayIs(s.lights,lanternTarget)){
   s.step=2;
   return chime('세 그림이 이어졌어요. 이제 화덕에서 편지를 들고 출발해요.');
  }
  if(a==='left'||a==='right')return note('한 손잡이에 등잔 두 개가 이어져 있어요.');
  return s.lights[s.pick]===lanternTarget[s.pick]?good(knobs[s.pick]+'의 불빛이 홈에 닿았어요. 다른 등잔도 살펴보세요.'):
   note('손잡이를 끝까지 돌리면 처음 높이로 돌아가요.');
 }
 function postalClick(s,x,y){
  if(s.step===2){
   const [px,py]=road(s.cell),dx=x-px,dy=y-py;
   if(Math.abs(dx)<40&&Math.abs(dy)<27)return 'use';
   if(Math.abs(dx)<=145&&Math.abs(dy)<=84){
    if(Math.abs(dy)<27)return dx>0?'right':'left';
    if(Math.abs(dx)<=45)return dy>0?'down':'up';
   }
   if(between(x,y,724,244,188,46))return 'use';
   return;
  }
  for(let i=0;i<3;i++)if(between(x,y,atCard(i)-128,68,256,236)){
   if(i!==s.pick)return 'pick:'+i;
   if(s.step===0)return y<245?'use':x<atCard(i)?'up':'down';
   return y<185?'up':'down';
  }
 }

 function parcel(g,x,y,w,h,lit){
  rect(g,x+3,y+6,w,h,'#2c14259e');
  rect(g,x,y,w,h,'#783f26');
  rect(g,x+3,y+3,w-6,h-6,lit?'#fff1bc':'#ecc381');
  for(let j=0;j<12;j++)rect(g,x+8+(24*j)%(w-36),y+4+(j*7)%(h-10),8+j%5,2,'#be85402c');
  const cx=x+w/2,cy=y+Math.floor(h*.55);
  for(let i=0;i<w/2-4;i+=3){
   const height=(1-i/(w/2))*h*.5;
   rect(g,cx-i,y+3,3,height,'#fef4c9');rect(g,cx+i,y+3,3,height,'#fef4c9');
  }
  for(const side of [-1,1]){
   line(g,cx+side*(w/2-4),y+h-4,cx,cy,'#bb8049');
   line(g,cx+side*(w/2-4),y+4,cx,cy,'#98501e');
  }
  const r=Math.min(20,Math.floor(h*.22));
  dot(g,cx,cy,r,'#6d2635');dot(g,cx,cy-2,r-2,'#bf392a');dot(g,cx-2,cy-4,r-4,'#dd5234');
  if(r>11){dot(g,cx,cy,11,'#983022');glyph(g,2,cx,cy,'#ffc96d',2)}
 }
 function mailDraw(g,s,e){
  badge(g,e,'반송함  ·  세 장의 봉투','화덕에서 출발해 반쪽 소인을 잇고 집으로 가세요.');
  const joined=[0,1].map(i=>symbolsFor(s.papers[i])[1]===symbolsFor(s.papers[i+1])[0]);
  const a=e.advised&&paperHint(s);
  for(let i=0;i<3;i++){
   const x=atCard(i),n=s.papers[i],hot=i===s.pick,ids=symbolsFor(n);
   const start=hot&&e.prev?.step===0?e.prev.papers.indexOf(n):-1;
   const lift=Math.round((start>=0&&start!==i?8:3)*Math.max(0,1-e.elapsed*5));
   const y=108-(hot?6+lift:0);
   frame(g,x-125,78,250,220,hot?'#795334':'#482e2b',hot?gold:'#ad7242');
   parcel(g,x-113,y,226,106,hot);
   if(e.job==='warrior'&&((i===0&&n===1)||(i===2&&n===3))){
    // A brass weight keeps the correct edge in sight, never locks a card.
    const pin=x+(i?84:-84);
    rect(g,pin-4,y+1,8,21,'#522635');dot(g,pin,y+7,9,'#58372a');
    dot(g,pin,y+6,7,'#e4a837');dot(g,pin-2,y+4,3,'#fff9b0');
   }
   if(e.job==='mage'&&hot){
    for(const j of [0,1]){
     const u=x+(j?60:-60);
     dot(g,u,y+16,12,'#345665');glyph(g,ids[1-j],u,y+16,mint,2);
    }
   }
   if(e.job==='fighter'&&n<0){
    for(let j=0;j<5;j++)rect(g,x+95+j*3,y+1,17-j*3,17-j*3,j?'#b47c36':'#774936');
    for(let j=0;j<4;j++)rect(g,x+99+j*3,y+1,13-j*3,13-j*3,'#efb34a');
   }
   for(let j=0;j<2;j++){
    const side=j?1:-1;
    const title=stamps[ids[j]];
    g.save();g.beginPath();g.rect(x-112,y+3,224,100);g.clip();
    seal(g,ids[j],x+110*side,y+54);g.restore();
    label(e,title,x+side*87,231,(i===0&&!j&&ids[j]===0||i===2&&j&&ids[j]===3)?mint:cream,17);
   }
   if(hot){
    focus(g,x-125,78,250,220,a?mint:gold);
    frame(g,x-114,249,111,39,'#253d3e');frame(g,x+3,249,111,39,'#253d3e');
    label(e,'↑ 왼쪽 교환',x-59,268,a==='up'?mint:cream,17);
    label(e,'↓ 오른쪽 교환',x+59,268,a==='down'?mint:cream,17);
    if(a)guide(g,e,x+(a==='up'?-60:a==='down'?60:0),a==='up'||a==='down'?228:84);
   }else label(e,'선택',x,271,'#e4c592',17);
   if(i&&joined[i-1]){
    const cx=x-133;glow(g,cx,160,32,'#ffd569');
    frame(g,cx-18,142,36,36,'#124634',mint);glyph(g,ids[0],cx,160,mint);
   }
  }
  if(e.job==='archer')for(let id=1;id<=2;id++){
   const ends=[];
   s.papers.forEach((n,i)=>{
    const j=symbolsFor(n).indexOf(id);
    if(j>=0)ends.push(atCard(i)+(j?105:-105));
   });
   const h=id===1?65:73,col=id===1?mint:gold;
   line(g,ends[0],h,ends[1],h,col,2,true);
   for(const u of ends){line(g,u,h,u,116,col,2);dot(g,u,116,4,id===1?'#20625a':'#973345')}
  }
  advice(g,e,e.advised?postalHint(s):job(e,'전사 · 화덕과 집이 양끝에 제대로 오면 황동 못으로 표시해요.',
   '마법사 · 푸른 유리에는 봉투를 뒤집었을 때의 소인이 보여요.',
   '궁수 · 같은 소인이 달린 봉투를 잇는 선을 짧게 만들어 보세요.',
   '격투가 · 모서리가 접힌 봉투는 종이 결이 거꾸로예요.'));
 }
 function cottage(g,x,y,roof,lit=true){
  rect(g,x-21,y-22,42,24,'#57283b');rect(g,x-19,y-20,38,20,'#edbc78');
  rect(g,x+9,y-42,7,21,'#532737');rect(g,x+8,y-42,11,4,'#ab5940');
  for(let i=0;i<7;i++){
   const w=27-i*3;
   rect(g,x-w,y-21-i*3,2*w,5,'#502533');rect(g,x-w+2,y-22-i*3,2*w-4,3,i%2?roof:'#c57943');
  }
  rect(g,x-4,y-14,9,16,'#59362b');
  for(const side of [-13,13]){
   rect(g,x+side-4,y-13,8,9,'#512a20');rect(g,x+side-2,y-12,4,6,lit?'#fffe9a':'#4e7180');
  }
 }
 function glowLamp(g,x,y,t){
  rect(g,x-22,y-12,44,29,'#442631');rect(g,x-19,y-10,38,22,'#b15a29');
  rect(g,x-13,y-30,26,35,'#ffe588');rect(g,x-16,y-25,32,26,'#ffa93a');
  rect(g,x-20,y-31,40,5,'#593123');rect(g,x-14,y-38,28,8,'#cc7c31');rect(g,x-5,y-44,10,7,'#522539');
  rect(g,x-16,y+5,32,6,'#f3a339');spriteLight(g,x,y+1,t);
 }
 function lampsDraw(g,s,e){
  badge(g,e,'유리 등잔  ·  그림 맞추기','불꽃을 각 창틀 옆의 금빛 홈과 같은 높이에 맞추세요.');
  const a=e.advised&&paperHint(s);
  for(let i=0;i<3;i++){
   const x=atCard(i),on=i===s.pick,d=lanternTarget[i],v=s.lights[i],ok=d===v;
   const y=k=>232-k*42;
   frame(g,x-124,70,248,236,'#45252b',on?gold:'#aa7347');
   frame(g,x-110,81,220,180,'#243140','#c17a3a');
   for(let j=0;j<7;j++)rect(g,x-105,86+24*j,210,24,['#1d2441','#25344f','#39435e','#635575','#ad6766','#e28a59','#fece7f'][j]);
   for(let j=-3;j<=3;j++){
    const h=17+mod(j*17+i*31,39);rect(g,x+j*28-14,254-h,28,h,'#453047');
    for(let n=0;n<2;n++)rect(g,x+j*28+n*12-8,260-h,4,7,'#efbe59');
   }
   if(i===0){for(let j=-2;j<=2;j++){rect(g,x+j*38-21,225+j%2*5,37,27,'#388286');rect(g,x+j*38-21,228+j%2*5,24,2,'#bbfff0')}}
   if(i===1)for(let j=0;j<4;j++)for(let k=0;k<5;k++)rect(g,x-99+k*39,192+j*15,36,13,j%2?'#694658':'#86615a');
   if(i===2){cottage(g,x+49,231,'#aa4938');cottage(g,x-54,218,'#e97134')}
   for(const a of [-1,1])for(const k of [0,1,2]){
    rect(g,x+a*89-9,y(k)-9,18,5,d===k?'#401d22':'#2f2534');
    if(d===k)rect(g,x+a*87-13,y(k)-8,26,4,'#ffe276');
   }
   const old=e.prev?.step===1?e.prev.lights[i]:v;
   const lift=Math.round(y(v)+(y(old)-y(v))*Math.max(0,1-e.elapsed/.23)**2);
   rect(g,x-2,87,5,lift-123,'#603928');rect(g,x,87,2,lift-123,'#ddb36b');
   rect(g,x-77,lift-8,154,4,ok?mint:'#ffe49692');
   glowLamp(g,x,lift,e.time+i);
   if(ok)for(const side of [-1,1]){glow(g,x+side*77,lift-7,23,'#87fff7');rect(g,x+side*77-4,lift-11,8,8,mint)}
   label(e,knobs[i]+'  '+['낮음','중간','높음'][v]+(ok?'  ✓':''),x,281,ok?mint:on?gold:cream);
   if(on){
    focus(g,x-124,70,248,236,a?mint:gold);
    label(e,'▲',x+76,110,a==='up'?mint:gold,19);label(e,'▼',x+76,236,a==='down'?mint:gold,19);
    if(a)guide(g,e,x,78);
   }
  }
  const j=(s.pick+1)%3;
  advice(g,e,e.advised?postalHint(s):'↑ '+knobs[s.pick]+' 한 칸 위   ·   '+knobs[j]+(s.pick===2?'도 한 칸 위':'은 한 칸 아래')+'   ·   끝에서 다시 순환해요.');
 }
 function roadDraw(g,s,e){
  badge(g,e,'배달 지도','달과 별 소인을 찍고 연기가 오른쪽으로 나는 집을 찾으세요.');
  frame(g,53,66,637,244,'#e9c986','#995d2f');
  for(let i=0;i<63;i++)rect(g,60+i*179%571,72+i*137%228,20+i%21,2,i%2?'#bb85303b':'#ffe2aa6b');
  for(let k=0;k<16;k++){
   const y=k*14+74;
   const bend=370+Math.round(Math.sin(k*.6)*6);
   rect(g,bend-3,y,34,15,'#547761');rect(g,bend,y,28,15,'#4d9897');
   rect(g,bend+6,y+Math.round((k*3+e.time*6)%14),13,2,'#b7e2c4');
  }
  for(const [a,b] of lanes){
   const [x,y]=road(a),[u,v]=road(b);
   line(g,x,y,u,v,'#975f38',17);line(g,x,y,u,v,'#d39c5b',11);line(g,x,y,u,v,'#f7ce80',3,true);
  }
  for(const i of [0,2,3,4,5,12,17,20,23]){const [x,y]=road(i);
   for(let j=-1;j<=1;j++){
    const cx=x+j*18,cy=y+8*Math.abs(j);
    rect(g,cx-9,cy+9,19,4,'#8b653d66');
    rect(g,cx-2,cy,5,11,'#844734');
    for(let q=0;q<4;q++){
     const w=13-q*3;
     rect(g,cx-w,cy-3-q*5,w*2,7,['#38543d','#4c7244','#77924a','#a2b65e'][q]);
     rect(g,cx-w+1,cy-3-q*5,w,2,'#e1d57299');
    }
   }
  }
  for(const i of [1,11,18]){
   const [x,y]=road(i);cottage(g,x,y+18,i===1?'#418571':'#ac4344');
   if(i===18)glyph(g,0,x-34,y,'#782c27',3);
   else for(let k=0;k<5;k++){
    const u=(k+e.time*1.85)%5;
    const dx=x+11+(i===11?1:-1)*(u*5+2),dy=y-25-u*1.2;
    dot(g,dx,dy,4+Math.floor(u*.7),'#8e6554');dot(g,dx-1,dy-1,2+Math.floor(u*.7),'#ad8c79');
   }
  }
  for(let i=0;i<2;i++){
   const [x,y]=road(i?21:6),[xx,yy]=road(i?9:14),ok=s.seals&(1<<i);
   dot(g,x,y,22,'#7b4325');dot(g,x,y,19,ok?'#126556':'#993e3c');glyph(g,i+1,x,y,cream);
   if(!ok){frame(g,xx+34,yy-21,36,42,'#673735');glyph(g,i+1,xx+52,yy,gold)}
   else for(let k=0;k<5;k++)rect(g,xx+35+k*8,yy-10,6,21,'#87572e');
  }
  const [px,py]=road(s.cell),[ox,oy]=road(e.prev?.step===2?e.prev.cell:s.cell),f=Math.max(0,1-e.elapsed/.18)**2;
  const x=px+(ox-px)*f,y=py+(oy-py)*f;
  glow(g,x,y,40,'#ffd861');
  if(!s.delivered)parcel(g,Math.round(x)-19,Math.round(y)-14,38,25,true);
  else for(const dx of [-14,13])glow(g,x+dx,y+10,18,'#ffca59');
  if(e.advised&&!s.delivered){const n=lane(s,paperHint(s)),[dx,dy]=road(n>=0?n:s.cell);focus(g,dx-30,dy-25,60,50,'#193d5b');guide(g,e,dx,dy-32)}
  frame(g,704,66,206,244,'#3c2930');
  label(e,'배달 확인',807,92,gold,19);
  for(let i=0;i<2;i++){
   const ok=s.seals&(1<<i),cy=143+i*58;
   dot(g,750,cy,22,ok?'#295e4d':'#62413e');glyph(g,i+1,750,cy,ok?mint:'#c8a982');
   label(e,(i?'별':'달')+(ok?' · 완료':' · 미확인'),832,cy,ok?mint:cream,17);
  }
  const press=s.cell===6||s.cell===21;
  frame(g,720,243,175,46,'#1d4642');label(e,s.delivered?'배달 완료':press?'소인 찍기':'편지 건네기',807,266,cream,17);
  advice(g,e,s.delivered?'따뜻한 빵 냄새가 나던 바로 그 집이에요.':press||s.cell===11||e.advised?postalHint(s):
   s.seals===3?'굴뚝 연기가 향하는 쪽을 살펴봐요.':s.seals&1?'다리를 건너 오른쪽 아랫길에서 별을 찾아요.':'달이 그려진 둥근 소인대는 왼쪽에 있어요.');
 }
 register(1,{
  title:'저녁을 배달하는 창구',
  intro:['창문이 셋이라는데, 이 집은 둘밖에 없잖아.','@맨 아래 네모는 창문이 아니에요. 거기 앉으면 빵이 익는 게 보였어요.',
   '화덕이었구나. 그럼 난 너무 높은 데서 보고 있었군.','@등잔을 책상 끝에 올려 주세요. 제가 봉투를 맞춰 볼게요.'],
  outro:['됐어. 이쯤이면 눈 감고도 가겠는데?','@+저도요. 담장 뒤에서 개가 짖으면 거기서부터는 뛰었어요.'],
  goals:['소인을 이어 봉투 맞추기','불빛을 세 창의 홈에 맞추기','두 소인을 받아 편지 배달하기'],
  initial(){return {step:0,papers:[-3,-1,2],pick:0,lights:[0,2,1],cell:18,seals:0}},
  help(s,e){return ['← → 선택 · ↑ ↓ 자리 교환 · '+key(e)+' 뒤집기','← → 등잔 선택 · ↑ ↓ 높이 조절 · '+key(e)+' 올리기','방향키로 이동 · '+key(e)+' 소인 찍기 또는 배달'][s.step]},
  hint:postalHint,act:postalAct,click:postalClick,
  draw(g,s,e){g.save();table(g);[mailDraw,lampsDraw,roadDraw][s.step](g,s,e);g.restore()}
 });


 // Edda's field model. Looking around is free. Only observations the player
 // signs are entered into the log and their order doesn't matter.
 const towers=['북탑','중정','남문'], bells=['해 질 녘','첫 종','둘째 종','교대'];
 const scenery=[
  ['새 장작을 쌓았다. 아직 불씨는 없다.','봉화가 올랐다. 중정에서 손을 흔든다.','불을 끈 지 한참이다. 재가 식었다.','다음 당직자가 장작을 나른다.'],
  ['창문을 닦던 병사가 북쪽을 본다.','북탑의 불을 봤다. 부싯돌을 꺼낸다.','화로에 젖은 흙을 끼얹은 흔적이 있다.','다시 불을 피워 남쪽 창을 비췄다.'],
  ['능선 뒤로 해가 넘어간다.','중정 창가를 누군가 지나간다.','장부에 적힌 말. “북탑의 철수 신호를 직접 봄.”','병사가 창가에서 반사판을 찾는다.']
 ];
 // Pinned observations visibly pair a supposed direct order with real lights.
 const facts=[
  [2,2,'직통 명령','남문에서 북탑을 직접 봤다니. 산이 가리는데요.'],
  [1,2,'꺼진 불','이때는 중정마저 꺼져 있었어요.'],
  [1,3,'늦은 전달','남문으로 불빛을 보낸 건 교대 때였군요.'],
  [0,1,'첫 봉화','첫 종에는 북탑에서만 불을 올렸어요.']
 ];
 const angles=['바깥뜰','중정','성벽 아래'];
 const postX=i=>152+328*i;
 const postY=i=>i===1?82:140;
 const bellX=i=>260+i*148;
 function rotateHint(s){
  if(s.step===0){
   const i=!(s.seen&1)?0:!(s.seen&2)?1:2;
   if(i===s.tower)return ['북탑에 시험 불을 켜세요.','중정에서 북탑 불빛을 확인하세요.','남문에서 북탑이 보이는지 확인하세요.'][i];
   return (s.tower<i?'→ ':'← ')+towers[i]+' 쪽으로 이동하세요.';
  }
  if(s.step===1){
   const [i,k]=facts.find((_,j)=>!(s.proof&(1<<j)));
   if(s.tower!==i)return (s.tower<i?'→ ':'← ')+towers[i]+' 쪽으로 이동하세요.';
   if(s.bell!==k)return (mod(k-s.bell,4)<=2?'↑ ':'↓ ')+bells[k]+' 시각을 찾아보세요.';
   return towers[i]+'의 '+bells[k]+' 기록을 증거로 남기세요.';
  }
  if(!s.sent){
   if(s.tower!==1)return (s.tower===0?'→ ':'← ')+'중정으로 가서 덧문을 조작하세요.';
   return s.north?'↑ 북쪽 덧문을 닫으세요.':!s.south?'↓ 남쪽 덧문을 여세요.':'중정의 불빛을 남문으로 보내세요.';
  }
  if(s.tower!==2)return '→ 남문으로 이동하세요.';
  if(s.angle!==1)return (s.angle===0?'↑ ':'↓ ')+'반사판을 중정으로 돌리세요.';
  return '답신을 보내세요. 중정의 병사가 기다려요.';
 }
 function look(s){
  if(!s.step){
   if(s.tower===0){s.seen|=1;return good('북탑의 시험 불이 켜졌어요. 다른 두 곳에서도 확인해요.')}
   if(!(s.seen&1))return bad('아직 불이 없어요. 북탑에서 시험 불을 켜세요.');
   s.seen|=1<<s.tower;
   if(s.seen!==7)return good(s.tower===1?'중정에서는 두 곳 모두 보여요. 남문에선 어떨까요?':'북탑이 산에 가려져요. 중정에서 확인해 보세요.');
   s.tower=2;s.step=1;s.bell=2;
   return chime('이상해요. 남문에선 볼 수 없는 신호가 장부에 있어요.');
  }
  if(s.step===1){
   const k=facts.findIndex(([a,b])=>a===s.tower&&b===s.bell);
   if(k<0)return bad(s.tower===0?'북탑에서 처음 불을 올린 시각을 찾아보세요.':s.tower===1?'화로가 꺼졌다가 다시 켜진 때를 찾아보세요.':'남문에서 직접 봤다고 적힌 장부를 찾아보세요.');
   if(s.proof&(1<<k))return note('이미 남겨 둔 증거예요. 다른 기록을 살펴보세요.');
   s.proof|=1<<k;
   if(s.proof!==15)return good(facts[k][3]);
   s.step=2;s.tower=1;s.bell=1;
   return chime('철수 명령이 앞당겨졌어요. 첫 종으로 돌아가 답신을 재현해요.');
  }
  if(!s.sent){
   if(s.tower!==1)return bad('중정 창가에 덧문이 두 짝 있어요.');
   if(s.north||!s.south)return bad(s.north?'북탑 쪽으로 빛이 새요. 북쪽 덧문을 닫아 주세요.':'남문 쪽도 닫혔어요. 남쪽 덧문을 여세요.');
   s.sent=true;s.tower=2;
   return chime('남문 창가에 불빛이 닿았어요. 반사판으로 답을 보내요.');
  }
  if(s.tower!==2)return bad('남문에서 답을 보내야 해요.');
  if(s.angle!==1)return bad('중정 옆으로 빛이 스쳐 지나가요. 반사판을 돌려 보세요.');
  s.received=true;
  return {...chime('빛이 되돌아오자 누군가 잿가루 위에 이름을 씁니다.'),won:true};
 }
 function inspect(s,a){
  if(a==='use')return look(s);
  if(a==='left'||a==='right'||a.startsWith('tower:')){
   const i=a.startsWith('tower:')?Number(a.slice(6)):spin(s.tower,a,3);
   if(!Number.isInteger(i)||i<0||i>2)return;
   s.tower=i;
   if(s.step===2)return note(s.sent?'남문에서 중정으로 답신을 보내세요.':'중정의 덧문을 조절해 남문으로 불을 보내세요.');
   return note(['능선 너머 남문은 보이지 않아요.','북탑과 남문이 한눈에 보여요.','중정은 보이지만 북탑은 가려져요.'][i]);
  }
  if(s.step===1){
   const k=a.startsWith('bell:')?Number(a.slice(5)):mod(s.bell+(a==='up'?1:-1),4);
   if(!Number.isInteger(k)||k<0||k>3)return;
   s.bell=k;
   return note(bells[k]+'의 '+towers[s.tower]+' 기록을 펼쳤어요.');
  }
  if(!s.step)return note('먼저 북탑에 불을 켜고 세 초소의 시야를 확인하세요.');
  if(!s.sent){
   if(s.tower!==1)return bad('중정에서 덧문을 조작하세요.');
   const d=a==='up'?'north':'south';
   s[d]=!s[d];
   return note((d==='north'?'북':'남')+'쪽 덧문을 '+(s[d]?'열었어요.':'닫았어요.'));
  }
  if(s.tower!==2)return bad('남문에서 반사판을 조작하세요.');
  s.angle=mod(s.angle+(a==='up'?1:-1),3);
  return note('반사판이 '+angles[s.angle]+' 쪽으로 향했어요.');
 }
 function beaconsClick(s,x,y){
  for(let i=0;i<3;i++)if(between(x,y,postX(i)-132,45,264,191))
   return s.tower===i?'use':'tower:'+i;
  if(s.step===1){
   for(let i=0;i<4;i++)if(between(x,y,bellX(i)-69,237,138,41))return 'bell:'+i;
  }else if(s.step===2&&between(x,y,145,239,670,40)){
   if(x<370)return 'up';
   if(x>590)return 'down';
   return 'use';
  }
  if(between(x,y,38,280,884,34))return 'use';
 }
 function vista(g,bell){
  still(g,'vista'+bell,q=>{
   const sky=[
    ['#553458','#985261','#d18458','#faad61','#ffce81'],
    ['#343554','#59446a','#97576d','#de805d','#ffb25e'],
    ['#182342','#293458','#51486b','#775c79','#af716a'],
    ['#121b34','#142642','#273957','#455478','#565f89']
   ][bell];
   for(let k=0;k<20;k++)rect(q,0,10*k,960,10,sky[Math.min(4,Math.floor(k/4))]);
   glow(q,730,90+21*bell,160,bell<2?'#ffc05d':'#a6b6e7');
   if(bell<2)dot(q,730,90+21*bell,19,'#ffe59b');
   else{dot(q,730,74,14,'#fff4c3');dot(q,735,70,12,sky[1])}
   for(let k=0;k<25+bell*12;k++){
    const x=mod(k*877+k*k*7,958),y=41+mod(k*11+k*k*3,70);
    rect(q,x,y,2,2,k%4?'#fff7cf75':'#fff9dc');
    if(k%11===5){rect(q,x-2,y,6,2,'#ffeeac8a');rect(q,x,y-2,2,6,'#ffeeac8a')}
   }
   for(let j=0;j<2;j++)for(let k=0;k<=240;k++){
    const y=135+j*35+Math.round(7*Math.sin(k*.29)+9*Math.cos(k*.53)+18*Math.sin(k*.103));
    rect(q,k*4,y,4,224-y,j?'#343447':'#61495d');
   }
   for(let j=-18;j<=18;j++){
    const x=480+12*j,y=87+Math.abs(j*6)+mod(j*13,7);
    rect(q,x-6,y,12,220-y,'#262536');rect(q,x-6,y,12,6,j<0?'#634951':'#795959');
    rect(q,x-6,y+6,12,mod(33+j*19,32),j<0?'#413744':'#574452');
   }
   for(const x of [80,232,660,874]){
    for(let k=-3;k<=3;k++){
     const y=182+mod(x+k*29,26);
     rect(q,x+k*20-9,y,18,25,'#201b2e');
     for(let l=0;l<3;l++)rect(q,x+k*20-12+l*3,y-l*4,24-l*6,5,'#41273b');
     rect(q,x+k*20-5,y+6,5,5,'#c0884f');
    }
   }
   rect(q,0,213,960,163,'#15202c');rect(q,0,215,960,2,'#ab814a');
   for(let i=0;i<7;i++)rect(q,0,234+i*22,960,2,'#5542464a');
  });
 }
 function masonry(g,i,fire,e,s){
  const x=postX(i),y=postY(i);
  rect(g,x-34,y+8,68,204-y,'#241d2c');
  for(let j=0;j<9&&y+j*15<194;j++)for(let k=0;k<4;k++){
   const left=x-31+k*16,top=y+11+j*15;
   rect(g,left,top,14,13,['#735b5a','#806261','#624951','#4e3c4e'][(j*13+k*5+i)%4]);
   rect(g,left,top,14,2,'#92716a');
  }
  rect(g,x-43,y+3,86,11,'#231b2d');rect(g,x-43,y+4,86,5,'#cc8c5a');
  for(let k=-2;k<=2;k++){
   rect(g,x+k*18-6,y-5,12,10,'#382632');rect(g,x+k*18-5,y-5,10,7,'#8f6660');
  }
  rect(g,x-10,y-6,20,7,'#2d242b');rect(g,x-15,y-9,30,5,'#bf874d');
  if(i===2&&s.sent){
   const a=[0,1,-1][s.angle];
   rect(g,x-3,y-24,6,19,'#dc8d42');
   glow(g,x,y-18,32,s.received?'#fff6b3':'#74e8ea');
   line(g,x-11,y-19-9*a,x+11,y-19+9*a,'#402d31',10);
   line(g,x-11,y-19-9*a,x+11,y-19+9*a,'#ffcb73',7);
   line(g,x-9,y-19-7*a,x+9,y-19+7*a,'#a8f6ff',4);
   dot(g,x-3,y-19,3,'#ffffef');
  }else if(fire)spriteLight(g,x,y-8,e.time*1.4+i,fire===2);
  const cloth=['#bb4e37','#227273','#594c9c'][i];
  rect(g,x-42,y-36,4,41,'#482133');rect(g,x-68,y-35,27,17,cloth);
  const wave=Math.round(Math.sin(7*e.time+i)*2);
  for(let n=0;n<4;n++)rect(g,x-70-n*3,y-35+n*wave,4,16-n*2,cloth);
  rect(g,x-43,y-41,6,6,gold);
  glyph(g,[2,1,0][i],x-55,y-26,gold,2);
  for(const dx of [-17,17]){
   rect(g,x+dx-7,y+18,14,24,'#322235');rect(g,x+dx-5,y+15,10,26,'#22182a');
   const open=s.step!==2||i!==1||(dx<0?s.north:s.south);
   if(fire&&open)rect(g,x+dx-3,y+21,6,16,fire===2?'#8eead8':'#fbb550');
   if(i===1&&s.step===2){
    const u=x+dx+(open?Math.sign(dx)*14:0);
    rect(g,u-7,y+17,14,25,'#392230');
    for(let k=0;k<3;k++)rect(g,u-6+k*4,y+18,3,23,'#a7673d');
    for(const k of [22,37])rect(g,u-6,y+k,12,2,'#f2b85c');
   }
  }
  if(i===1){
   rect(g,x-12,y+52,24,57,'#241c2d');rect(g,x-9,y+49,18,55,'#302536');
   for(let j=-2;j<=2;j++)rect(g,x+j*4,y+53,2,51,'#523740');
  }
 }
 function signalRay(g,e,i,j,c,flow=true){
  const x=postX(i),y=postY(i)-14,u=postX(j),v=postY(j)-14;
  for(let h=-6;h<=6;h+=2)line(g,x,y,u,v+h,c+'22',3);
  line(g,x,y,u,v,c,2);
  if(flow)for(let k=0;k<4;k++){
   const f=mod(.7*e.time+k*.25,1),cx=x+(u-x)*f,cy=y+(v-y)*f;
   dot(g,cx,cy,3,'#ffffdc');rect(g,cx-1,cy-6,2,12,'#ffffdc');
  }
 }
 const towerLabel=(s,i)=>s.tower===i?'◆ '+towers[i]:towers[i];
 function beaconDraw(g,s,e){
  const early=s.step===0,log=s.step===1,relay=s.step===2;
  const out=relay&&(!s.sent?s.south:true);
  g.save();vista(g,s.bell);
  if((s.tower!==1||log&&e.job==='archer')&&!relay){
   line(g,152,126,405,126,'#ffd1b4',3,true);line(g,555,126,808,126,'#ffd1b4',3,true);
   for(const x of [405,555]){
    line(g,x-6,120,x+6,132,red,4);line(g,x-6,132,x+6,120,red,4);
   }
  }
  if(early){
   if(s.seen&1)signalRay(g,e,0,1,gold);
   if(s.seen&2)signalRay(g,e,1,2,mint,false);
  }else if(log){
   if(s.bell===2&&e.job==='mage'){
    // Show both traces without relighting the extinguished brazier.
    line(g,152,126,480,68,'#ffde905e',4,true);
    line(g,480,68,808,126,'#9fe7e849',4,true);
   }
   if(s.bell===1)signalRay(g,e,0,1,gold);
   if(s.bell===3)signalRay(g,e,1,2,mint);
  }else{
   if(s.north)signalRay(g,e,1,0,gold);
   if(out)signalRay(g,e,1,2,gold);
   if(s.sent){
    if(s.angle===1)signalRay(g,e,2,1,mint);
    else line(g,808,126,603,s.angle===0?132:188,mint,3,true);
   }
  }
  const flames=early?[s.seen&1,0,0]:log?[+(s.bell===1),+(s.bell===3),0]:[0,s.received?2:1,s.sent?2:0];
  for(let i=0;i<3;i++){
   masonry(g,i,flames[i],e,s);
   const x=postX(i),hot=s.tower===i;
   if(hot)focus(g,x-79,postY(i)-44,158,228-postY(i),gold);
   const done=early&&s.seen&(1<<i);
   frame(g,x-115,191,230,39,hot?'#655031':done?'#16463e':'#212432',hot?gold:done?mint:'#a5764b');
   label(e,towerLabel(s,i)+(done?'   확인':''),x,210,hot?gold:done?mint:cream);
  }
  const count=facts.filter((_,j)=>s.proof&(1<<j)).length;
  frame(g,16,2,928,37,'#152f38');
  label(e,['초소의 시야','교대 기록   '+count+' / 4','신호 재현  ·  첫 종'][s.step],40,20,gold,18,'left');
  label(e,[
   '북탑에 시험 불을 켜고 중정과 남문에서 살펴보세요.',
   job(e,'전사 · 초소를 바꾸면 근무표에서 확인할 시각에 금빛 점이 찍혀요.',
    '마법사 · 둘째 종에 보이는 희미한 빛은 앞뒤 시각의 잔상이에요.',
    '궁수 · 끊어진 점선 너머로는 신호를 보낼 수 없어요.',
    '격투가 · 북탑과 중정의 불빛 사이에 빈 박자가 있어요.'),
   s.received?'병사의 답장이 교대표에 돌아왔어요.':s.sent?'남문에서 중정으로 답신을 보내세요.':'북쪽 덧문을 닫고 남쪽 덧문을 열어 남문을 비추세요.'
  ][s.step],920,20,cream,17,'right');
  if(early){
   label(e,['중정은 보임   ·   남문은 산에 가림','북탑과 남문 모두 보임','중정은 보임   ·   북탑은 산에 가림'][s.tower],480,255,mint,19);
   label(e,!(s.seen&1)?'북탑에 시험 불을 켜세요.':'두 초소 사이에 산이 솟아 있어요. 양쪽에서 남긴 기록을 확인하세요.',480,294);
  }else if(log){
   for(let i=0;i<4;i++){
    const x=bellX(i),hot=s.bell===i;
    frame(g,x-69,237,138,39,hot?'#20584c':'#2c3040',hot?mint:'#836141');
    label(e,bells[i],x,256,hot?mint:cream,17);
    if(e.job==='warrior'&&facts.some(([a,b],j)=>a===s.tower&&b===i&&!(s.proof&(1<<j))))
     dot(g,x-50,255,4,gold);
    if(e.job==='fighter'&&i!==0){
     const h=x+48;
     if(i===2)line(g,h-9,256,h+9,256,red,2,true);
     else{
      const pulse=Math.round(3*Math.sin(e.time*7));
      line(g,h-9,256,h-4,256,mint);line(g,h-4,256,h,249-pulse,mint);
      line(g,h,249-pulse,h+4,261,mint);line(g,h+4,261,h+8,256,mint);
     }
    }
   }
   const found=facts.some(([i,b],j)=>i===s.tower&&b===s.bell&&(s.proof&(1<<j)));
   label(e,(found?'기록함  ·  ':'')+scenery[s.tower][s.bell],480,297,found?mint:cream,19);
   if(!e.advised){
    for(let i=0;i<4;i++){
     const done=s.proof&(1<<i),x=183+i*198;
     frame(g,x-95,320,190,42,done?'#174739':'#242635',done?mint:'#997851');
     label(e,(done?'✓ ':'')+facts[i][2],x,341,done?mint:gold,17);
    }
   }
  }else{
   const actions=s.received?['남문','답신 도착','중정']:s.sent?['↑ 반사판 돌리기','답신 보내기','↓ 반사판 돌리기']:
    ['↑ 북쪽  '+(s.north?'열림':'닫힘'),'불빛 보내기','↓ 남쪽  '+(s.south?'열림':'닫힘')];
   for(let i=0;i<3;i++){
    const x=480+(i-1)*224;
    frame(g,x-105,238,210,39,i===1?'#155348':'#333245');
    label(e,actions[i],x,257,i===1?mint:cream,17);
   }
   label(e,s.received?'“답이 올 때까지 여기 있겠습니다.”':s.sent?'반사판이 향한 곳   ·   '+angles[s.angle]:'중정에서 보낸 불은 열린 덧문을 통해서만 보여요.',480,296,s.received?mint:cream);
  }
  if(!log||e.advised)advice(g,e,e.advised&&!s.received?rotateHint(s):early?
   '에다 · 남문에서 너도 북탑 지붕이 보이는지 말해 다오.':
   s.received?'중정 창가에 대답을 받은 사람이 서 있어요.':s.sent?'에다 · 답을 기다리는 저 애에게 빛을 돌려보내라.':'에다 · 다시 한번 이 병사에게 기회를 주고 싶구나.');
  g.restore();
 }
 register(3,{
  title:'받았다는 불빛',
  intro:['여기엔 세 초소가 한꺼번에 철수했다고 쓰여 있다.','@*남문에선 저 능선 너머가 안 보여요. 저긴 어떻게 명령을 받았죠?',
   '그걸 물어본 병사가 있었어. 오늘 아침 근무표에서 그 애 이름이 사라졌다.','@그 병사가 섰던 자리에 저를 놓아 주세요.'],
  outro:['@교대표에 이름이 다시 생겼어요. 옆에 글씨도 있고요.','*……“답이 올 때까지 여기 있겠습니다.” 그래. 그 애는 그런 녀석이었다.'],
  goals:['세 초소의 시야 확인','철수 시각을 밝힐 증거 찾기','중정으로 답신 보내기'],
  initial(){return {step:0,tower:0,bell:0,seen:0,proof:0,north:true,south:false,sent:false,angle:0,received:false}},
  help(s,e){return ['← → 초소 이동 · '+key(e)+' 시험 불 켜기 또는 확인',
   '← → 초소 이동 · ↑ ↓ 시각 변경 · '+key(e)+' 증거 기록',
   s.sent?'← → 초소 이동 · ↑ ↓ 반사판 회전 · '+key(e)+' 답신':'← → 초소 이동 · ↑ 북쪽 · ↓ 남쪽 · '+key(e)+' 전송'][s.step]},
  act:inspect,click:beaconsClick,hint:rotateHint,draw:beaconDraw
 });
})();
