'use strict';
// Each memory belongs to one live boss. It cannot grant XP, modify equipment,
// change a patrol receipt, take a key binding or follow a player out of the room.
window.LeafKeepers=(()=>{
 const active=new WeakMap();
 // Per expedition: two ways to touch the memory, the object in each branch,
 // and short lines for a recovered or missed glimpse. The last branch is for
 // saves without a response. The next chapter's news still belongs to the town.
 const scenes=[
  {moves:['air','pair'],titles:['물 위의 이름','돌아오는 발소리'],
   branches:[
    ['아이의 방울','“린 누나!” 물 위로 목소리가 튀어 올랐다.','방울을 따라 작은 발자국이 둑을 건넌다.'],
    ['젖은 명부','빈 줄에 삐뚤빼뚤한 획이 하나 생겼다.','젖은 발자국 끝에 아이가 쓴 이름이 남았다.'],
    ['명부 조각','명부를 꿰맨 실에서 방울이 울렸다.','잉크가 마른 자리마다 발자국이 찍혔다.']
   ],miss:['명부가 잠겨도 방울은 계속 울린다.','작은 발소리가 물결에 잠시 묻혔다.']},
  {moves:['hold','drift'],titles:['먹물을 말릴 빛','봉투를 날리는 바람'],
   branches:[
    ['집 약도','하얀 담장에 작은 문 하나가 그려졌다.','그 집 앞에 누가 꽃 한 송이를 두고 갔다.'],
    ['여관 주소','불빛에 비친 창가에 빵이 놓여 있다.','봉투 한쪽이 아직도 따뜻하다.'],
    ['밀알 편지','편지지 틈으로 밀 한 알이 굴러 나왔다.','첫 줄이 읽힌다. “거기는 비 안 오니?”']
   ],miss:['주소는 번졌지만 우표가 한 장 남았다.','편지가 바람을 타고 지붕 너머로 간다.']},
  {moves:['roll','back'],titles:['굴러가는 바퀴','멈춰야 할 곳'],
   branches:[
    ['창틀의 끈','창문 밖으로 자그마한 손이 나왔다.','마차가 서자 아이가 손을 흔들었다.'],
    ['고삐 매듭','렌의 손가락에 매듭이 살짝 걸린다.','렌이 고삐를 놓고 뒷자리에 물을 건넨다.'],
    ['밤나무 바퀴','바퀴살에 작은 손자국이 남았다.','바퀴가 멎고 아이가 창문을 열었다.']
   ],miss:['흙먼지 너머로 마차가 간다.','바람이 걷히면 다시 고갯길이 보일 거야.']},
  {moves:['drop','hold'],titles:['불씨가 닿을 자리','불길 속 한 줄'],
   branches:[
    ['병사 명단','잿가루가 흩어지고 첫 번째 이름이 보인다.','명단을 읽자 성벽 양쪽에서 대답이 왔다.'],
    ['인장 탁본','탁본 한쪽에 조그만 흠이 찍혔다.','철수 명령서에도 똑같은 흠이 있다.'],
    ['신호화로','숨겨 둔 부싯돌이 불빛을 받았다.','먼 초소에도 불이 올랐다. 아직 사람이 있다.']
   ],miss:['불씨가 재 밑으로 숨었다.','바람이 명령서 한 귀퉁이를 태웠다.']},
  {moves:['fall','back'],titles:['기우는 햇살','돌아보는 문턱'],
   branches:[
    ['작은 실내화','현관에 내 신발만큼 작은 그늘이 졌다.','문 앞에 꼭 내 걸음만큼 햇빛이 남았다.'],
    ['어린 목소리','집 안에서 누가 내 이름을 더듬고 있다.','돌아서자 들렸다. 내 이름을 부르던 어린 나.'],
    ['낡은 열쇠','닫힌 문 아래로 저녁빛이 길게 샌다.','열쇠를 쥔 손에 저녁 냄새가 밴다.']
   ],miss:['햇빛이 문턱 아래로 먼저 내려갔다.','문은 닫혀도 안에서 발소리가 난다.']},
  {moves:['leap','home'],titles:['잎맥을 잇는 걸음','내일로 보낼 한 줄'],
   branches:[
    ['레온의 잎','글씨가 번질까 봐 큰 손이 잎을 받쳤다.','내 편지를 읽은 레온이 펜을 꺼냈다.'],
    ['어제의 잎','이불 속 작은 손이 내 편지를 잡았다.','베개 밑에 잎을 넣고 아이가 눈을 감았다.'],
    ['검은 잎맥','끊어진 잎맥 틈에서 새싹이 나온다.','검은 잎 한쪽에 비어 있던 내일이 열린다.']
   ],miss:['바람이 잎 끝에 적힌 글씨를 흔든다.','한 줄이 흐려져도 내일은 남아 있다.']}
 ];
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const cuts=(w,x)=>w.zones.some(([u,r])=>Math.abs(u-x)<r);
 const dangerous=w=>Math.abs(p.y-w.y)<(w.k===2?28:74)&&cuts(w,p.x);
 function page(m){
  if(!m||m.deep||m.finaleRematch||!m.finaleBoss||!m.boss||!m.alive||m!==mobs[0]||!(p.hp>0))return;
  const f=MAPS[p.map]?.finale,s=p.story?.journal?.finale;
  if(!f||f.grove||f.stage!==4||!s||s.ended||f.chapter!==s.chapter||!scenes[f.chapter])return;
  const a=s.books?.[f.chapter];
  if(a?.step===4&&!a.boss)return a;
 }
 // Prefer clear ground within one second's walking distance. The red warning
 // itself never moves or shrinks. A jump above a shockwave remains legal.
 function route(m,w,type,origin){
  let best=-Infinity,dir=1,len=184;
  for(const d of [-1,1])for(const n of [184,156,210,130,235,265,110]){
   const x=origin+d*n;
   if(x<66||x>WORLD-66)continue;
   const hit=w.zones.some(([u,r])=>Math.abs(x-u)<r+14);
   const flank=w.k===1?clamp(w.zones[0][0],415,WORLD-415):m.x;
   const crosses=(m.x-origin)*d>0&&(m.x-origin)*d<n+36;
   const score=(hit?0:240)+(Math.abs(x-flank)>76?130:0)+(crosses?0:80)
    -Math.abs(n-184)*.3+(d*(WORLD/2-origin)>0?1:0);
   if(score>best){dir=d;len=n;best=score}
  }
  const at=(q,air=false,mode='')=>({x:Math.round(origin+dir*len*q),air,mode});
  switch(type){
   case 'air':return [at(.44,true)];
   case 'pair':return [at(.38),at(1)];
   case 'hold':return [at(1,false,'hold')];
   case 'drift':return [at(1,true,'drift')];
   case 'roll':return [at(1,false,'roll')];
   case 'back':return [at(1),at(.25)];
   case 'drop':return [at(.4,true),at(1,false,'land')];
   case 'fall':return [at(1,false,'fall')];
   case 'leap':return [at(.36),at(1,true)];
   case 'home':return [at(1,true),at(.22,false,'land')];
  }
 }
 function planned(m,phase){
  const prev=active.get(m),index=prev?prev.index+1:0;
  return index<phase&&index<2&&!!page(m);
 }
 function begin(m,phase){
  if(!m?.warn||active.get(m)?.w===m.warn||!planned(m,phase))return;
  const book=page(m),prev=active.get(m),index=prev?prev.index+1:0;
  const c=MAPS[p.map].finale.chapter,a=scenes[c],r=book.response===0?0:book.response===1?1:2,w=m.warn;
  // A two-threshold burst queues the second scene for the next real warning.
  // Only these two tells have extra reading time, with the original hit geometry.
  const type=a.moves[index],points=route(m,w,type,p.x);
  w.delay=w.t=points.length===2?3.65:3.15;
  const s={c,index,r,branch:a.branches[r],title:a.titles[index],type,points,w,
   origin:p.x,owner:p,book,at:0,held:0,mode:'playing',outcome:'',until:0};
  active.set(m,s);
 }
 function target(s){
  const t=s.points[s.at];
  if(!t)return;
  const elapsed=s.w.delay-s.w.t,part=clamp(elapsed/1.72,0,1);
  let x=t.x,y=s.w.y;
  if(t.mode==='drift')x=s.origin+(x-s.origin)*(1-.68*part);
  if(t.mode==='roll')x=s.origin+(x-s.origin)*(.64+.36*part);
  if(t.mode==='fall')y-=Math.round(120*(1-part));
  if(t.air)y-=103;
  return {...t,x:Math.round(x),y};
 }
 function step(m,w,dt){
  const s=active.get(m);
  if(!s||s.w!==w||s.mode!=='playing'||s.owner!==p||s.book!==page(m))return;
  const t=target(s);if(!t)return;
  const at=Math.abs(p.x-t.x)<=(t.air?69:46);
  const high=w.y-p.y>=54&&w.y-p.y<=184;
  const ready=at&&(t.air?high:t.mode==='land'||t.mode==='hold'?Math.abs(p.y-w.y)<=16:
   t.mode==='fall'?Math.abs(p.y-t.y)<=50:Math.abs(p.y-w.y)<154);
  if(!ready){s.held=0;return}
  if(t.mode==='hold'){
   s.held+=Math.min(dt,.1);if(s.held<.42)return;
  }
  s.at++;s.held=0;
 }
 function finish(s,mode,line,duration){
  s.mode=mode;s.outcome=line;s.until=time+duration;
 }
 function end(m,w){
  const s=active.get(m);
  if(!s||s.w!==w||s.mode!=='playing'||s.owner!==p||s.book!==page(m))return;
  if(s.at===s.points.length&&!dangerous(w)){
   m.cd+=1.5;s.bonusUntil=time+1.5;
   finish(s,'good',s.branch[s.index+1],2.95);
  }else finish(s,'miss',scenes[s.c].miss[s.index],1.68);
 }
 // Crossing the second threshold during the first tell may reset the
 // regular cooldown. Honor only the unspent portion of the earned opening.
 function carry(m){
  const s=active.get(m);
  return s?.mode==='good'&&s.owner===p&&s.book===page(m)?Math.max(0,s.bonusUntil-time):0;
 }
 function gift(m){
  const s=active.get(m);
  // A message that cancels a tell is already its own reward. Healing, shelter
  // and breaking a ward leave the current warning and its challenge intact.
  if(s?.mode==='playing'&&!m.warn&&s.owner===p&&s.book===page(m))
   finish(s,'gift','보내 준 신호가 닿았어요. 공격이 멎었어요.',2.25);
 }
 function current(m){
  const s=active.get(m);
  if(!s||s.owner!==p||s.book!==page(m))return;
  if(s.mode==='playing'?s.w!==m.warn:time>=s.until||m.warn)return;
  return s;
 }
 // Read-only coordinates for non-rendering combat tests.
 function state(m){
  const s=current(m);if(!s)return;
  return {chapter:s.c,phase:s.index+1,response:s.r,move:s.type,name:s.branch[0],mode:s.mode,
   at:s.at,total:s.points.length,target:target(s),outcome:s.outcome};
 }

 const ink='#171a2a',honey='#ffdb82',light='#fff4d1',mint='#a6ffe1',ice='#9cdffe',rose='#ffa494';
 const figures=[
  ['.....000.....','....03230....','....03030....','...0011100...','..033444330..','..034432230..','..034332120..','..034332120..','.03333322210.','0322222222210','0344444433330','.00001110000.','.....030.....','......0......'],
  ['.............','..000000000..','.03444444430.','0323333333230','0422333332240','0432200022340','0433024203340','0432021202340','0422300023240','0323333333230','.03344444330.','..000000000..','.............'],
  ['....00000....','..003333300..','.03200200230.','.02020202020.','0300022200030','0300234320030','0322234322230','0300234320030','0300022200030','.02020202020.','.03200200230.','..003333300..','....00000....'],
  ['......0......','.....030..0..','...0.0330030.','..0302343330.','.033324443230','.032344434320','.023443444320','0002333332200','0333444433330','.02222222210.','..002323200..','....02220....','...0221220...','..000000000..'],
  ['....0000.....','...033330....','..03422330...','..03400330...','..03200320...','...0323210...','....03210....','....0320.....','....0320.....','....032000...','....0323330..','....0320110..','....032330...','....011110...','.....0000....'],
  ['.......000000','.....00233430','....023334230','..00233342230','.023223422320','.033324333210','023334333210.','022242332210.','01242322100..','012222110....','02411000.....','03000........','00...........']
 ];
 const shades=[
  [ink,'#873e28','#ce7926','#ffce58','#fffbc6'],[ink,'#ad3b3b','#c46149','#efbe8b','#fff7cc'],
  [ink,'#713c32','#c57e43','#ffca70','#fffae5'],[ink,'#722342','#d74727','#ff9b43','#fff58f'],
  [ink,'#7d4c46','#bb7c54','#ffdf7f','#fff8cd'],[ink,'#4a3d77','#584686','#9784ca','#ffe08e']
 ];
 function rect(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 }
 function star(g,x,y,n,c){
  rect(g,x-n*2,y-1,n*4,2,c);rect(g,x-1,y-n*2,2,n*4,c);rect(g,x-n*.5,y-n*.5,n,n,light);
 }
 function icon(g,c,x,y,z){
  const rows=figures[c],pal=shades[c];
  for(let j=0;j<rows.length;j++){
   const row=rows[j];for(let i=0;i<row.length;){
    let k=i+1;while(row[k]===row[i]&&k<row.length)k++;
    if(row[i]!=='.')rect(g,x+(i-row.length/2)*z,y+(j-rows.length/2)*z,(k-i)*z,z,pal[+row[i]]);
    i=k;
   }
  }
 }
 const moveText={
  air:['빛나는 이름까지 점프'],pair:['첫 물결을 지나가요','다음 물결까지 달려요'],
  hold:['빛 안에 잠시 서 있어요'],drift:['날아오는 봉투에 점프'],
  roll:['바퀴를 따라 달려요'],back:['먼 불빛까지 달려요','뒤돌아 작은 빛으로'],
  drop:['불씨를 향해 점프','화로 안으로 착지'],fall:['지는 햇살을 받아요'],
  leap:['첫 잎을 지나가요','다음 잎에 닿게 점프'],
  home:['떠오른 잎에 점프','돌아서 새싹 위에 착지']
 };
 function advice(s,t){
  if(!t){
   if(!dangerous(s.w))return '기억을 찾았어요 · 공격이 끝날 때까지 피해요';
   return s.w.k===2?'충격파가 닿기 직전에 점프하세요!':'붉은 범위 밖으로 피하세요!';
  }
  const d=t.x-p.x;
  if(Math.abs(d)<=(t.air?69:46)){
   if(t.mode==='hold')return s.held>0?'조금만 더 머물러요':'빛 안에서 땅을 디뎌요';
   if(t.mode==='land')return '↓ 빛 위에 내려서요';
   if(t.air)return s.w.y-p.y>184?'↓ 빛 가까이 내려와요':'↑ 지금 뛰어올라요';
  }
  const name=moveText[s.type][s.at];
  return (Math.abs(d)>35?(d<0?'← ':'→ '):'')+name;
 }
 function flame(g,x,y,d,n,c){
  for(let k=0;k<4;k++)rect(g,x+(k-1)*3*d-2,y-(4-k)*n*.5,4,(4-k)*n,c);
 }
 function seal(g,x,y,r,c){
  for(const side of [-1,1]){
   rect(g,x-13,y+side*r,26,3,c);rect(g,x+side*r,y-13,3,26,c);
   for(let i=0;i<4;i++)for(const a of [-1,1])
    rect(g,x+(13+i*4)*a,y+(r-3-i*4)*side,4,4,c);
  }
 }
 function point(g,s,t){
  const x=t.x,y=t.y,h=s.w.y,q=time*4,dir=s.r===1?-1:1;
  const c=s.r===0?mint:s.r===1?honey:ice;
  const shade=t.air?'#132749cc':'#0e3d42dc';
  const lift=Math.round(Math.sin(q)*2);
  // The open centre keeps the hero, the keeper and the native red timing strip readable.
  if(!t.air&&y===h){
   rect(g,x-46,h+1,92,7,ink);rect(g,x-45,h+2,90,3,c);
   for(const d of [-1,1]){
    rect(g,x+d*45-3,h-42,6,45,ink);rect(g,x+d*45-1,h-41,3,44,c);
    star(g,x+d*45,h-46+lift,4,c);
   }
   if(t.mode==='hold'){
    rect(g,x-41,h-16,82,7,ink);
    rect(g,x-40,h-15,80*clamp(s.held/.42,0,1),5,c);
   }
  }
  const cy=y-(t.air||t.mode==='fall'?21:72)+lift;
  rect(g,x-18,cy-25,36,50,shade);rect(g,x-25,cy-18,50,36,shade);
  seal(g,x,cy,28,c);icon(g,s.c,x,cy,3);
  for(let j=0;j<7;j++){
   const a=q*.53*dir+j*.8976;
   const xx=x+Math.cos(a)*(34+j%2*6),yy=cy+Math.sin(a)*35;
   if(j%3===0)star(g,xx,yy,2,c);else rect(g,xx-1,yy-1,3,3,c);
  }
  if(t.air)for(let j=0;j<4;j++)rect(g,x-3-j*3,cy+38+j*3,6+6*j,2,c);
  const nxt=s.points[s.at+1];
  if(nxt){
   const px=nxt.x,py=h-(nxt.air?118:24);
   const d=Math.sign(px-x);
   g.save();g.globalAlpha*=.68;
   for(let i=1;i<4;i++)rect(g,x+(px-x)*i/4,cy+(py-cy)*i/4,5,3,c);
   flame(g,px,py,d,4,c);rect(g,px-10,py+13,20,2,c);g.restore();
  }
 }
 function panel(g,x,y,w,h,c){
  rect(g,x+4,y,w-8,h,ink);rect(g,x,y+4,w,h-8,ink);
  rect(g,x+5,y+2,w-10,h-4,c);rect(g,x+2,y+5,w-4,h-10,c);
  rect(g,x+4,y+4,w-8,h-8,'#132738');rect(g,x+9,y+5,w-18,2,'#fffadc14');
 }
 function text(g,str,x,y,c,size,w){
  g.font='bold '+size+'px "Malgun Gothic","Noto Sans KR",sans-serif';
  g.textAlign='left';g.textBaseline='middle';g.fillStyle=c;g.fillText(str,x,y,w);
 }
 function paint(g,m,artFor){
  const s=current(m);if(!s)return;
  const playing=s.mode==='playing',t=playing?target(s):null;
  const color=s.mode==='miss'?rose:s.mode==='gift'?ice:s.mode==='good'||!t?mint:honey;
  g.save();
  try{
   g.imageSmoothingEnabled=false;
   if(t)point(g,s,t);
   if(!playing||!t){
    const age=playing ? .2 : Math.max(0,time-(s.until-(s.mode==='good'?2.95:1.68)));
    if(s.mode!=='miss'&&age<1)for(let i=0;i<9;i++){
     const x=p.x+Math.sin(i*2.4+time)*(39+i*2),y=p.y-48-(i*11+age*52)%107;
     star(g,x,y,i%3+1,color);
    }
   }
   // Screen-fixed panel sits below the existing HP plate and ReturnRoad action.
   const width=Math.min(430,W-44),x=StoryCamera.left()+Math.round((W-width)/2),y=151;
   panel(g,x,y,width,65,color);
   const image=artFor(s.c,'relic');
   if(image?.naturalWidth&&image.naturalHeight)
    g.drawImage(image,x+8,y+9,70,46);
   else icon(g,s.c,x+43,y+31,3);
   rect(g,x+79,y+9,2,46,'#ffe4aa6b');
   const title=s.title+' · '+s.branch[0];
   const result=s.mode==='good'?'빈틈 +1.5초':s.mode==='miss'?'전투 계속':'전갈 도착';
   text(g,title,x+91,y+18,color,16,width-187);
   text(g,playing?Math.max(0,s.w.t).toFixed(1)+'초':result,x+width-(playing?60:92),y+18,light,15,84);
   text(g,playing?advice(s,t):s.outcome,x+91,y+40,light,17,width-104);
   if(playing){
    rect(g,x+91,y+53,width-104,4,ink);
    rect(g,x+91,y+53,(width-104)*clamp(s.w.t/s.w.delay,0,1),4,color);
   }
  }finally{g.restore()}
 }
 return Object.freeze({begin,step,end,gift,paint,state,carry,planned});
})();
