'use strict';
// The archive, the pipes, the binding press and the silent theatre.
// Every move can be undone. The scene owns only a plain JSON checkpoint.
(()=>{
 const gold='#ffda79',ivory='#fff3d2',mint='#90f6d4',warn='#ffa693',ink='#141726',rim='#ad784c';
 const dir={left:'←',right:'→',up:'↑',down:'↓'},mod=(n,m)=>(n%m+m)%m;
 const hit=(x,y,a,b,w,h)=>x>=a&&y>=b&&x<a+w&&y<b+h;
 const note=(note,fx='move')=>({note,fx}),no=t=>note(t,'bad');
 function pass(s,init,phrases){
  const text=phrases[s.step];
  if(s.step===phrases.length-1){s.done=true;return {note:text,fx:'good',won:true}}
  Object.assign(s,init(s.step+1));return note(text,'good');
 }
 function move(i,k,w,h=1){
  if(k==='left'||k==='right')return i-i%w+mod(i%w+(k==='left'?-1:1),w);
  return mod(i+(k==='up'?-w:w),w*h);
 }
 function guide(s,i,w,e,text,other=e.key){
  const k=Math.floor(s.p/w)!==Math.floor(i/w)?(s.p<i?'down':'up'):s.p<i?'right':'left';
  return s.p===i?other+' · '+text:dir[k]+' 방향으로 옮기세요. '+text;
 }
 function press(s,k){
  if(/^pick\d+$/.test(k)){
   const i=+k.slice(4);
   s.p=i;return 'use';
  }
  return k;
 }
 const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 function frame(g,x,y,w,h,fill,edge=rim){
  const layer=(n,c)=>{box(g,x+n+4,y+n,w-2*n-8,h-2*n,c);box(g,x+n,y+n+4,w-2*n,h-2*n-8,c)};
  layer(0,ink);layer(2,edge);layer(4,fill);
  box(g,x+8,y+5,w-16,2,'#fff2ce40');box(g,x+7,y+h-8,w-14,3,'#100d233d');
 }
 function gem(g,x,y,c,r=4){
  for(let i=1-r;i<r;i++)box(g,x-r+Math.abs(i),y+i,2*(r-Math.abs(i)),1,c);
  box(g,x-1,y-2,2,2,'#ffffef');
 }
 function focus(g,x,y,w,h,e,c=gold){
  const d=2+(Math.sin(e.time*5)>0?2:0);
  for(const a of [0,1])for(const b of [0,1]){
   const u=x+(a?w+d:-d),v=y+(b?h+d:-d);
   box(g,u-(a?16:0),v-2,16,4,c);box(g,u-2,v-(b?16:0),4,16,c);
  }
 }
 function air(g,e,c){
  for(let j=0;j<28;j++){
   const t=e.time*(.45+j%3*.1)+j;
   const x=mod(j*149+Math.round(Math.sin(t)*10),950)+5,y=365-mod(j*51+e.time*(8+j%7),352);
   if(Math.sin(t)>0)gem(g,x,y,c,j%2+2);
  }
 }
 function ribbon(g,e,title,tip,bg='#172e3c'){
  frame(g,26,10,908,39,bg);gem(g,49,30,gold,6);
  e.label(title,69,30,gold,18,'left');e.label(tip,912,30,ivory,16,'right');
 }
 function rule(g,e,text,c=ivory){
  frame(g,124,326,712,42,'#181b32','#977247');e.label(text,480,348,c,18);
 }
 const sprites=[
  // Leaves, quill, bell, star, letter, lamp, sun, moon and raindrop.
  ['.........cc','.....ccccca','...ccccccca','..ccbccccba','.cccccccbaa','.ccccccbaa.','accccbaa...','acbbaa.....','aba........','a..........'],
  ['........ccc','......ccbcc','....cccbcca','...cccbcca.','..accbcc...','..ccbccca..','.acbccaa...','.abaa......','.ba........','a..........'],
  ['....bbb....','...aacca...','..acccccb..','..acbaccb..','..acbaccb..','.acbbabccb.','.acbbbbccb.','accccccccca','aaaaaaaaaaa','....aba....'],
  ['.....c.....','....aca....','....bcb....','...bcccb...','accccccccca','..accbcca..','...ccbca...','..acbacca..','..ba...ab..','.a.......a.'],
  ['...........','...........','accccccccca','cacccccccac','cbabbbabbac','ccbaaaaabcc','cccbabbbccc','ccacccccacc','abbbbbbbbba','...........'],
  ['....aba....','...b...b...','..bbbbbbb..','.abcccccbba','..acbbcca..','..accbcca..','..accccca..','..abcccba..','.abbbbbbba.','..aaaaaaa..'],
  ['.....c.....','.c...a...c.','..a.bbb.a..','...bcccb...','..bcccccb..','cabcccccbac','..bcccccb..','...bcccb...','..a.bbb.a..','.c...a...c.','.....c.....'],
  ['.....bcc...','...bcca....','..bcc......','.bcc.......','.bcc.......','.bcca.....c','.bccca...cc','..bcccccccb','...abcccba.','.....aaa...'],
  ['.....b.....','....bcb....','...bccc....','...bcccc...','..bcccccb..','.bcbbccccb.','.bcbbccccb.','.bcccccccb.','..bcccccb..','...abbba...']
 ];
 const colors=[['#126157','#4dbb77','#daff9b'],['#525494','#8c99ec','#ebf7ff'],['#7b4223','#e69142','#ffdf80'],
 ['#984950','#e78888','#fff0b1'],['#c26052','#e5a770','#fff2cb'],['#84411b','#eb8c24','#ffed78'],
 ['#ae491b','#ff922e','#fff399'],['#7367ab','#baa4ec','#f6eaff'],['#2979b6','#40cddf','#c0fbff']];
 function icon(g,id,x,y,z=3){
  const pat=sprites[id],pal=colors[id],a=x-Math.floor(z*11/2),b=y-Math.floor(z*pat.length/2);
  for(const shadow of [1,0])pat.forEach((line,j)=>{
   for(let i=0;i<line.length;i++)if(line[i]!=='.')box(g,a+i*z+shadow*z,b+(j+shadow)*z,z,z,shadow?ink:pal[line.charCodeAt(i)-97]);
  });
 }
 // Matched items keep their faces visible. A mismatch remains visible until the next turn.
 const cards=[['다온','잎사귀'],['이나','깃펜'],['도란','종추'],['세라','별빛'],['노엘','편지'],['솔','등불']];
 const deals=[[0,5,2,7,3,6,1,4],[9,4,6,3,0,7,2,1,8,5],[8,3,6,0,11,4,10,1,5,9,2,7]];
 const reading=i=>cards[i>>1][i%2];
 const archive=(step=0)=>({step,p:0,up:-1,other:-1,matched:0});
 const booked=(s,i)=>!!(s.matched&(1<<i));
 function pageTarget(s){
  const row=deals[s.step];
  return s.up<0||s.other>=0?row.findIndex((x,i)=>!booked(s,i)):row.indexOf(row[s.up]^1);
 }
 function pagePos(w,i){return [480-65*w+i%w*130+8,62+Math.floor(i/w)*127]}
 window.LeafRoadCases.register('stillwater',{
  title:'이름을 빌려 드립니다',goals:['회원증 뒤의 그림','도장에 남은 이름','반납함의 마지막 책'],
  initial:()=>archive(),
  help:(s,e)=>'방향키로 옮기고 '+e.key+'로 책을 펼쳐요. 같은 그림이 찍힌 이름과 물건을 찾아 짝지으세요.',
  hint(s,e){
   const i=pageTarget(s);if(i<0)return '책들이 모두 제자리로 돌아왔어요.';
   const v=deals[s.step][i];return guide(s,i,deals[s.step].length/2,e,reading(v)+' 카드예요. '+reading(v^1)+' 카드와 한 쌍이에요.');
  },
  act(s,key){
   const row=deals[s.step],k=press(s,key);
   if(dir[k]){s.p=move(s.p,k,row.length/2,2);return {}}
   if(k!=='use')return {};
   if(booked(s,s.p))return note('이미 돌려준 책이에요. 남은 책을 찾아봐요.');
   if(s.other>=0)s.up=s.other=-1;
   if(s.up===s.p){s.up=-1;return note('펼친 책을 덮었어요.')}
   if(s.up<0){s.up=s.p;return note(reading(row[s.p])+' · 이 그림이 새겨진 책을 한 권 더 찾아봐요.','chime')}
   if((row[s.p]^row[s.up])!==1){s.other=s.p;return no('서로 다른 그림이에요. 위치를 기억해 뒀다가 다른 책을 펼쳐 보세요.')}
   s.matched|=(1<<s.up)|(1<<s.p);s.up=s.other=-1;
   if(s.matched===(1<<row.length)-1)return pass(s,archive,['회원증에 글씨가 돌아왔어요. 다음은 대출 도장 밑이에요.','마지막 반납함이 열렸어요. 여섯 명이 책을 기다려요.','책갈피 끝에 아이가 그린 잎사귀가 드러났어요.']);
   return note(cards[row[s.p]>>1].join(' · ')+'의 기록을 찾았어요.','good');
  },
  click(s,x,y){
   const n=deals[s.step].length;
   for(let i=0;i<n;i++)if(hit(x,y,...pagePos(n/2,i),114,112))return i===s.p?'use':'pick'+i;
  },
  draw(g,s,e){
   const row=deals[s.step],w=row.length/2,target=pageTarget(s);
   air(g,e,mint);ribbon(g,e,['젖은 회원증','물에 잠긴 도장','반납함의 책갈피'][s.step],'같은 그림이 찍힌 두 권을 펼치세요.');
   for(let q=0;q<12;q++)box(g,16+mod(q*151+e.time*9,880),311+3*(q%4),32+q%3*8,2,'#8ce6e87a');
   row.forEach((v,i)=>{
    const [x,y]=pagePos(w,i),paid=booked(s,i),up=paid||s.up===i||s.other===i;
    frame(g,x,y+5,114,112,'#301c24','#543c41');
    frame(g,x,y,114,112,paid?'#174e49':up?'#513252':'#233855',paid?mint:up?gold:'#a57446');
    box(g,x+9,y+6,4,100,'#0e192b');box(g,x+14,y+6,2,99,'#dbc391');
    if(up){
     icon(g,v>>1,x+61,y+37,4);
     e.label(reading(v),x+61,y+83,paid?mint:v%2?ivory:gold,18);
     if(paid)gem(g,x+97,y+15,mint,5);
    }else{
     for(let j=0;j<9;j++){
      box(g,x+27+j*4,y+56-j*4,4,4,'#bea373');box(g,x+91-j*4,y+56-j*4,4,4,'#bea373');
      box(g,x+27+j*4,y+56+j*4,4,4,'#bea373');box(g,x+91-j*4,y+56+j*4,4,4,'#bea373');
     }
     gem(g,x+61,y+57,'#7ecdc8',10);gem(g,x+61,y+50,ivory,4);
    }
    if(e.advised&&target===i)focus(g,x-3,y-3,120,118,e,mint);
    if(s.p===i)focus(g,x,y,114,112,e);
   });
   e.actor(48,302,1,0,.46);
   rule(g,e,s.done?'다온이가 빌린 책도 제자리를 찾았다.':s.other>=0?'두 그림이 달라요. 다음 책을 펼치면 이 두 권은 덮여요.':
     s.up>=0?reading(row[s.up])+'   ·   같은 그림을 찾아 주세요.':'이름과 함께 빌려 간 물건은 무엇일까요?',s.other>=0?warn:ivory);
  }
 });
 // A pipe turns its connected neighbour as well. No coupling can disturb an earlier pipe.
 const runes=[6,7,3,0],sigils=['해','달','별','잎'];
 const pipes=[
  {src:[2,0,3,1],dst:[0,1,3,2],link:[1,1,1,0],words:'사과나무'},
  {src:[1,3,2,0,3],dst:[0,2,1,3,0],link:[-1,-1,-1,-1,0],words:'엄마잘지내'},
  {src:[3,1,0,1,3,2],dst:[0,2,3,1,2,1],link:[-1,1,-1,1,-1,0],words:'나집에갈게요'}
 ];
 const pipe=(step=0)=>({step,p:0,v:pipes[step].src.slice()});
 const tuneAt=s=>s.v.findIndex((n,i)=>n!==pipes[s.step].dst[i]);
 const pipeX=(s,i)=>480+(i-(s.v.length-1)/2)*129;
 function turn(s,d){
  const link=pipes[s.step].link[s.p];
  s.v[s.p]=mod(s.v[s.p]+d,4);
  if(link)s.v[s.p+1]=mod(s.v[s.p+1]+d*link,4);
 }
 window.LeafRoadCases.register('wordfall',{
  title:'숨표를 깎는 조판사',goals:['피리 마개 끼우기','거꾸로 도는 갈대 관','바람구멍에서 문장 찾기'],
  initial:()=>pipe(),
  help:(s,e)=>tuneAt(s)<0?e.key+'로 마개를 눌러 소리를 확인하세요.':'← → 관 고르기   ↑ ↓ 돌리기   '+e.key+' 확인   ·   위쪽 무늬와 맞추면 글자가 떠올라요.',
  hint(s,e){
   const i=tuneAt(s);if(i<0)return e.key+'로 피리를 불면 돼요.';
   const t=pipes[s.step].dst[i],k=mod(t-s.v[i],4)===3?'↓':'↑';
   return guide(s,i,s.v.length,e,'가장 왼쪽에 어긋난 관부터 '+sigils[t]+' 무늬로 돌려요.',k);
  },
  act(s,key){
   if(/^select[0-9]$/.test(key)){s.p=+key[6];return {}}
   let k=press(s,key);
   if(/^twist\d[ud]$/.test(k)){s.p=+k[5];k=k[6]==='u'?'up':'down'}
   if(k==='left'||k==='right'){s.p=move(s.p,k,s.v.length);return {}}
   if(k==='up'||k==='down'){
    turn(s,k==='up'?1:-1);
    if(tuneAt(s)<0)return note('모든 글자가 떠올랐어요. 피리를 불어 보세요.','good');
    return note(pipes[s.step].link[s.p]?'마개를 돌리면 끈이 이어진 오른쪽 관도 돌아가요.':'마지막 관은 혼자 돌아가요.','chime');
   }
   if(k!=='use')return {};
   if(tuneAt(s)>=0)return no('아직 바람이 새요. 글자가 비어 있는 관부터 살펴보세요.');
   return pass(s,pipe,['사과나무 아래서 듣던 소리예요. 이번엔 끈이 엇갈려 있어요.','갈대 관에서 어머니의 웃음소리가 났어요. 마지막 줄을 찾아봐요.','나, 집에 갈게요. 나림 씨가 쓴 인사가 들려요.']);
  },
  click(s,x,y){
   if(hit(x,y,124,326,712,42))return 'use';
   for(let i=0;i<s.v.length;i++)if(hit(x,y,pipeX(s,i)-53,63,106,249)){
    if(y<146||y>217)return 'twist'+i+(y<146?'u':'d');return 'select'+i;
   }
  },
  draw(g,s,e){
   const q=pipes[s.step],n=s.v.length;
   air(g,e,gold);
   ribbon(g,e,'해 → 달 → 별 → 잎 → 해','곧은 끈은 같은 쪽으로, 꼬인 끈은 반대쪽으로 돌아요.','#412a39');
   s.v.forEach((v,i)=>{
    const x=pipeX(s,i),ok=v===q.dst[i],sel=s.p===i;
    if(q.link[i])for(let j=0;j<14;j++){
     const d=q.link[i]<0?12-j*2:11;
     box(g,x+44+j*3,181+d,4,5,'#4a291b');box(g,x+44+j*3,181+d,4,2,gold);
     box(g,x+44+j*3,181-d,4,5,'#48202b');box(g,x+44+j*3,181-d,4,2,'#ff9280');
    }
    box(g,x-29,113,58,159,ink);box(g,x-25,117,50,150,'#a66331');
    box(g,x-19,117,24,150,'#db9b45');box(g,x-14,120,6,142,'#ffdb7d');
    frame(g,x-44,60,88,58,ok?'#194535':'#442838',ok?mint:rim);icon(g,runes[q.dst[i]],x,88,3);
    frame(g,x-44,119,88,27,'#35273b');e.label('▲',x,132,gold,17);
    frame(g,x-49,147,98,70,ok?'#185747':'#273246',ok?mint:rim);
    icon(g,runes[v],x,181,4);
    frame(g,x-44,218,88,27,'#35273b');e.label('▼',x,231,gold,17);
    frame(g,x-35,250,70,55,ok?'#244537':'#241f2c');e.label(ok?q.words[i]:'·',x,277,ok?mint:ivory,24);
    if(ok)gem(g,x+29,262,mint);
    if(sel)focus(g,x-50,146,100,72,e);
    if(e.advised&&i===tuneAt(s))focus(g,x-44,60,88,58,e,mint);
   });
   e.actor(65,302,1,0,.51);
   rule(g,e,s.done?'바람이 마지막 쉼표에서 살짝 멎었다.':tuneAt(s)<0?e.key+' · 피리 불기':'먼저 왼쪽 끝의 무늬를 맞춰 보세요. 위아래 마개를 눌러도 돌아가요.',tuneAt(s)<0?mint:ivory);
  }
 });
 // Turn the printing plates to thread the needle through every hole.
 // Holes use a four-bit mask, in clockwise order N E S W.
 const paths=[
  [0,1,2,5,4,3,6,7,8],
  [0,4,8,9,5,1,2,3,7,6,10,11],
  [0,1,6,5,10,11,12,7,2,3,4,9,8,13,14]
 ];
 const offsets=[[1,0,1,3,1,1,2,1,0],[1,0,1,3,1,1,0,2,3,1,2,1],[3,0,1,2,3,1,1,0,2,1,2,1,0,1,1]];
 const rot=a=>((a<<1)&15)|(a>>3);
 const direction=(i,j,w)=>j-i===1?2:j-i===-1?8:j-i===w?4:1;
 const target=paths.map((p,n)=>{
  const w=n+3,tiles=[];
  p.forEach((k,i)=>tiles[k]=(i?direction(k,p[i-1],w):8)|(i+1===p.length?2:direction(k,p[i+1],w)));
  return tiles;
 });
 function loom(step=0){
  return {step,p:0,v:target[step].map((v,i)=>{for(let j=0;j<offsets[step][i];j++)v=rot(v);return v})};
 }
 function thread(s){
  const w=s.step+3,seen=new Set();
  let i=0,side=8;
  while(i>=0&&i<s.v.length&&!seen.has(i)&&s.v[i]&side){
   seen.add(i);
   const out=s.v[i]^side;
   if(out===2&&i%w===w-1||out===8&&i%w===0)break;
   i+=out===1?-w:out===4?w:out===2?1:-1;
   side=out===1?4:out===2?8:out===4?1:2;
  }
  return seen;
 }
 const needleAt=s=>paths[s.step].find(i=>s.v[i]!==target[s.step][i]);
 const tilesAt=(s,i)=>[480-44*(s.step+3)+(i%(s.step+3))*88,55+Math.floor(i/(s.step+3))*88];
 const linked=s=>s.v.at(-1)&2&&thread(s).size===s.v.length;
 function spool(g,x,y,c){
  for(let i=-18;i<=18;i+=6){
   box(g,x-22,y+i,44,6,'#321d2d');box(g,x-19,y+i,38,4,c);
   box(g,x-12,y+i,6,3,'#fff8d380');
  }
  for(const d of [-34,23])frame(g,x-30,y+d,60,18,'#e7be7b');
 }
 function segment(g,x,y,dx,dy,c){
  const a=Math.min(x,x+dx),b=Math.min(y,y+dy),w=Math.abs(dx),h=Math.abs(dy);
  box(g,a-6,b-6,w+12,h+12,'#130f1d');box(g,a-3,b-3,w+6,h+6,c);
  for(let i=4;i<44;i+=9)box(g,x-2+Math.sign(dx)*i,y-2+Math.sign(dy)*i,3,3,'#fff4c595');
 }
 window.LeafRoadCases.register('unbound',{
  title:'거울에 비친 제본틀',goals:['뒤집힌 판 바로잡기','검은 실 이어 주기','접지선을 따라 마지막 장 묶기'],
  initial:()=>loom(),
  help:(s,e)=>'방향키로 도판을 고르고 '+e.key+'로 돌려요. 모든 판을 거쳐 왼쪽 실타래와 오른쪽 책을 이으세요.',
  hint(s,e){
   const i=needleAt(s);if(i==null||s.done)return '실이 끝까지 이어졌어요.';
   let m=s.v[i],n=0;while(m!==target[s.step][i]&&n<4){m=rot(m);n++}
   return guide(s,i,s.step+3,e,'빛나는 판을 오른쪽으로 '+['','한 번','두 번','세 번'][n]+' 돌려요.');
  },
  act(s,key){
   const k=press(s,key);
   if(dir[k]){s.p=move(s.p,k,s.step+3,3);return {}}
   if(k!=='use')return {};
   s.v[s.p]=rot(s.v[s.p]);
   if(linked(s))return pass(s,loom,['첫 장의 모서리가 맞물렸어요. 두 번째 묶음은 아래쪽부터 이어요.','거울 속 글씨가 보이기 시작해요. 마지막 장도 이어 봐요.','실을 당기자 책장이 펼쳐졌어요. 안쪽에 낡은 쪽지가 붙어 있어요.']);
   if((s.v.at(-1)&2)&&thread(s).has(s.v.length-1))return no('책까지 닿았지만 아직 빠진 도판이 있어요. 모든 도판을 한 번씩 지나야 해요.');
   return note('금빛 실이 닿은 곳까지 이어졌어요.','chime');
  },
  click(s,x,y){
   for(let i=0;i<s.v.length;i++)if(hit(x,y,...tilesAt(s,i),88,88))return 'pick'+i;
  },
  draw(g,s,e){
   const lit=thread(s),w=s.step+3,x0=480-w*44,x1=480+w*44;
   air(g,e,'#d5b8ff');ribbon(g,e,'왼쪽 실타래에서 오른쪽 책까지','금빛 실이 모든 도판을 거쳐야 합니다.','#3f2638');
   box(g,x0-64,96,70,6,gold);spool(g,x0-75,99,'#dc7567');e.label('시작',x0-75,151,gold,17);
   box(g,x1,272,61,6,linked(s)?gold:ivory);
   frame(g,x1+48,240,60,72,'#234350');icon(g,0,x1+78,274,3);e.label('끝',x1+78,220,ivory,17);
   e.actor(x0-106,303,1,0,.72);
   s.v.forEach((m,i)=>{
    const [x,y]=tilesAt(s,i),active=lit.has(i),c=active?gold:'#d1c9e9';
    frame(g,x+1,y+1,86,86,active?'#764131':'#423450',active?'#cf894d':'#795777');
    [[0,-44],[44,0],[0,44],[-44,0]].forEach(([dx,dy],j)=>{if(m&(1<<j))segment(g,x+44,y+44,dx,dy,c)});
    gem(g,x+44,y+44,active?'#ff9c39':'#a592ca',9);
   });
   if(e.advised&&needleAt(s)!=null)focus(g,...tilesAt(s,needleAt(s)),87,87,e,mint);
   focus(g,...tilesAt(s,s.p),85,85,e);
   rule(g,e,s.done?'책장을 넘기자 풀 냄새가 났다.':'도판 선택   ← ↑ ↓ →      '+e.key+' 또는 도판 클릭으로 돌리기',s.done?mint:ivory);
  }
 });
 // Silent theatre. The script never auto-hides or expires. An entire voice
 // can be reviewed mid-phrase without losing the player's successful notes.
 const plays=[
  {runes:[0,2,1,3],script:['다온아','집에','같이','가자']},
  {runes:[2,3,0,1,2,0],script:['아주','작은','콩이','길을','잃었','어요']},
  {runes:[1,3,2,0,3,0,1,2],script:['저녁','먹기','전에','꼭','돌아','와야','한다', '얘야']}
 ];
 const masks=[0,8,3,7],voices=['잎','이슬','별','달'];
 const stage=(step=0)=>({step,p:0,sung:0,look:true,wrong:false});
 const voiceX=i=>285+130*i;
 function curtain(g,x,dir){
  for(let j=0;j<9;j++){
   const h=300-j*20;
   box(g,x+j*14*dir,50,15,h,'#37192c');
   box(g,x+j*14*dir,50,10,h-3,j%2?'#882c49':'#ac3848');
   box(g,x+j*14*dir,50,4,h-5,j%2?'#ae4658':'#c25058');
   box(g,x+j*14*dir,50+h-8,14,5,gold);
  }
 }
 window.LeafRoadCases.register('vowelspring',{
  title:'객석에 남은 목소리',goals:['빈 무대의 첫 대사','작은 의자의 동화','남은 표 한 장'],
  initial:()=>stage(),
  help:(s,e)=>s.look?'대본 위의 무늬 순서를 기억하세요. '+e.key+'로 막을 올려요.':'← → 목소리 선택   '+e.key+' 노래하기   ↑ 대본 다시 보기   ·   맞힌 부분은 남아요.',
  hint(s,e){
   if(s.done)return '막이 내렸어요.';
   const q=plays[s.step],i=q.runes[s.sung];
   if(s.look)return e.key+'로 막을 올리고 '+voices[i]+' 무늬를 골라요.';
   return guide(s,i,4,e,'“'+q.script[s.sung]+'”는 '+voices[i]+' 목소리예요.');
  },
  act(s,key){
   if(key==='up'){s.look=true;s.wrong=false;return note('대본을 다시 펴 봐요. 이미 맞힌 부분부터 이어갈 수 있어요.')}
   const k=press(s,key);
   if(k==='left'||k==='right'){s.p=move(s.p,k,4);s.wrong=false;return {}}
   if(k!=='use'&&k!=='down')return {};
   if(s.look){s.look=false;return note('막이 올랐어요. 생각나지 않으면 ↑로 대본을 다시 보세요.','chime')}
   if(k==='down')return {};
   const q=plays[s.step];
   if(q.runes[s.sung]!==s.p){
    s.wrong=true;return no('다른 목소리가 끼어들었어요. ↑로 대본을 다시 보고 이 말부터 이어가세요.');
   }
   s.wrong=false;s.sung++;
   if(s.sung===q.runes.length)return pass(s,stage,['아이가 누나 손을 잡았어요. 이번엔 동화 속의 목소리를 불러 봐요.','작은 의자에 남은 표 한 장. 뒷면에 익숙한 말이 적혀 있어요.','“저녁 먹기 전에 꼭 돌아와야 한다, 얘야.” 마지막 목소리가 고요히 객석에 내려앉았어요.']);
   return note('“'+q.script[s.sung-1]+'”  다음 말은 “'+q.script[s.sung]+'”예요.','chime');
  },
  click(s,x,y){
   if(y>=326)return s.look?'use':'up';
   if(y<182)return 'up';
   for(let i=0;i<4;i++)if(hit(x,y,voiceX(i)-56,186,112,124))return 'pick'+i;
  },
  draw(g,s,e){
   const q=plays[s.step],n=q.runes.length;
   for(let i=0;i<16;i++){
    box(g,0,316+i*2,960,2,i%4?'#77372a':'#401d26');
    box(g,(i*131)%960,316+i*2,66,2,'#d48552');
   }
   curtain(g,0,1);curtain(g,946,-1);air(g,e,'#efd2f9');
   ribbon(g,e,s.look?'대본 연습':'무음 극장',s.look?'무늬를 읽고 준비되면 막을 올리세요.':'별빛 아래 빈칸을 순서대로 채우세요.','#482139');
   q.runes.forEach((v,i)=>{
    const x=480+(i-(n-1)/2)*81,paid=i<s.sung;
    frame(g,x-37,70,74,98,paid?'#144944':'#261e37',paid?mint:rim);
    if(s.look||paid)icon(g,masks[v],x,102,3);
    else e.label('?',x,104,i===s.sung?gold:'#c7bcda',25);
    e.label(q.script[i],x,145,paid?mint:ivory,16);
    if(i===s.sung)focus(g,x-37,70,74,98,e,s.wrong?warn:gold);
   });
   for(let i=0;i<4;i++){
    const x=voiceX(i);
    const picked=s.p===i;
    frame(g,x-51,195,102,107,picked?'#514069':'#292846',picked?gold:'#91634d');
    for(let j=0;j<4;j++){
     const h=8+3*Math.round((Math.sin(e.time*6+j+i)+1)*(picked?3:1));
     box(g,x-40+j*22,296-h,11,h,picked?'#734970':'#483559');
    }
    icon(g,masks[i],x,232,picked?5:4);e.label(voices[i],x,278,picked?gold:ivory,18);
    if(picked)focus(g,x-51,195,102,107,e);
    if(e.advised&&i===q.runes[s.sung])gem(g,x,184,mint,8);
   }
   e.actor(153,313,1,0,.68);e.actor(807,313,-1,0,.51,true);
   rule(g,e,s.done?'객석 위에 잎 한 장이 살짝 흔들렸다.':s.look?e.key+' · 막 올리기':'↑ · 대본 다시 보기     '+e.key+' · 선택한 목소리로 노래하기',s.look?gold:ivory);
  }
 });
})();
