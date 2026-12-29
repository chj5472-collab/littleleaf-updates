'use strict';
// Field investigations in the four fighting schools. Only plain, local scene
// state is stored. Route searches and animation frames never touch a save.
(()=>{
const put=(key,scene)=>window.LeafRoadCases.register(key,scene);
const ink='#241a25',oak='#813f30',amber='#dc8a46',gold='#ffcf63',jade='#74f5d3',ice='#85d8ff',ivory='#fff1cc',coral='#ff9674';
const arrows={left:'←',right:'→',up:'↑',down:'↓',use:'사용'},moves=['right','up','down','left'];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mod=(x,n)=>(x%n+n)%n,dist=(x,y)=>Math.sqrt(x*x+y*y);
const reply=(note,fx='move')=>({note,fx}),bad=msg=>reply(msg,'bad'),good=msg=>reply(msg,'good');
const time=e=>e.time||0,blend=e=>1-(1-clamp((e.elapsed??1)/.19,0,1))**3;
const intro=(g,e,title,note)=>{
 panel(g,19,10,922,40);e.label(title,42,30,gold,18,'left');e.label(note,916,30,ivory,17,'right');
};
function box(g,x,y,w,h,c){
 if(w<1||h<1)return;
 g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function ellipse(g,x,y,w,h,c){
 for(let j=-h;j<h;j+=2){
  const d=Math.round(w*Math.sqrt(1-((j+1)/h)**2));
  box(g,x-d,y+j,2*d,2,c);
 }
}
function line(g,x,y,u,v,c,t=3){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))/2));
 for(let i=0;i<=n;i++)box(g,x+(u-x)*i/n-t/2,y+(v-y)*i/n-t/2,t,t,c);
}
function panel(g,x,y,w,h,selected=false){
 const edge=selected?gold:'#a3764e',inside=selected?'#154f46':'#152b32';
 box(g,x+4,y,w-8,h,ink);box(g,x,y+4,w,h-8,ink);
 box(g,x+5,y+2,w-10,h-4,edge);box(g,x+2,y+5,w-4,h-10,edge);
 box(g,x+6,y+4,w-12,h-8,inside);box(g,x+4,y+6,w-8,h-12,inside);
 box(g,x+8,y+5,w-16,2,selected?'#498f73':'#35555a');
}
function board(g,x,y,w,h,n=0){
 box(g,x,y,w,h,ink);box(g,x+2,y+2,w-4,h-4,oak);box(g,x+3,y+3,w-6,h-8,n%2?'#ad6336':'#985132');
 box(g,x+3,y+2,w-6,3,amber);box(g,x+6,y+2,w*.27,2,'#ffcd84');
 for(let j=0;j<4;j++)box(g,x+8+(j*29+11*n)%(w*.48),y+5+(7*j+3*n)%(h-10),w*(.23+.14*(j%2)),2,j%2?'#7a3d30':'#be6c39');
 for(const i of [7,w-11]){box(g,x+i,y+h/2-1,5,6,ink);box(g,x+i+1,y+h/2-1,3,3,'#bc9674')}
}
function spark(g,x,y,c=ivory){
 box(g,x-1,y-6,2,12,c);box(g,x-5,y-1,10,2,c);box(g,x-2,y-2,4,4,ivory);
}
function beacons(g,e,x,y,r){
 for(let i=0;i<4;i++){
  const t=time(e)*1.8+1.57*i;
  spark(g,x+Math.cos(t)*r,y+Math.sin(t)*r*.63,i%2?jade:gold);
 }
}
function pointer(g,e,x,y,c=gold){
 y+=Math.round(Math.sin(time(e)*5)*3);
 for(let i=0;i<5;i++){box(g,x-13+i*2,y+i*2,26-i*4,4,ink);box(g,x-10+i*2,y+i*2,20-i*4,2,c)}
}
function token(g,x,y,n,r=9){
 const c=[gold,jade,coral][n];
 if(n===0){
  for(let k=0;k<8;k++)box(g,x+r*Math.cos(.785*k)-2,y+r*Math.sin(.785*k)-2,4,4,c);
  ellipse(g,x,y,r*.7,Math.round(r*.7),c);box(g,x-2,y-3,3,3,ivory);
 }else if(n===1){
  line(g,x-r,y,x,y-r,c,4);line(g,x,y-r,x+r,y,c,4);line(g,x+r,y,x,y+r,c,4);line(g,x,y+r,x-r,y,c,4);
  box(g,x-2,y-2,4,4,ivory);
 }else{
  for(let i=0;i<3;i++)box(g,x-9+i*7,y-(i===1?10:6),5,i===1?20:12,c);
 }
}
function brazier(g,e,x,y,r){
 const frame=Math.floor(time(e)*9);
 ellipse(g,x,y,r+4,10,ink);ellipse(g,x,y,r,6,'#a03223');
 for(let i=-3;i<=3;i++){
  const h=(4-Math.abs(i))*r/2+((frame*7+3*i+12)%11);
  for(let a=0;a<h;a+=4){
   const px=x+i*r*.25+Math.sin(i+frame*.6+a*.2)*a*.12;
   box(g,px-r*.16,y-a-4,r*.32,6,a<h*.44?'#fff5ae':a<h*.78?'#ffab28':'#ff6727');
  }
 }
 for(let i=0;i<4;i++)box(g,x+Math.sin(i*9+frame*.1)*r,y-r*1.3-mod(i*9+frame*2,28),3,4,i%2?gold:coral);
}
function weight(g,x,y){
 ellipse(g,x,y+8,13,13,ink);ellipse(g,x,y+7,10,10,'#ba7237');ellipse(g,x-3,y+4,5,6,gold);
 box(g,x-10,y+13,20,5,'#683931');box(g,x-7,y+13,13,2,'#d98e41');
}
function advance(scene,s,e,note){
 if(s.step===scene.goals.length-1){s.done=true;return {won:true,fx:'chime',note}}
 Object.assign(s,scene.stage(s.step+1));return good(note);
}
function adjacent(i,k,w,h){
 const x=i%w;
 if(k==='right'&&x<w-1)return i+1;
 if(k==='left'&&x)return i-1;
 if(k==='up'&&i>=w)return i-w;
 if(k==='down'&&i<w*(h-1))return i+w;
 return -1;
}
function direction(i,j,w){
 if(i===j)return 'use';
 const dx=j%w-i%w,dy=Math.floor(j/w)-Math.floor(i/w);
 return Math.abs(dx)>=Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
}
function cursor(g,e,s,loc,scale){
 const prev=e.prev?.step===s.step?e.prev:s,from=loc(prev.at),to=loc(s.at),t=blend(e);
 const x=from[0]+(to[0]-from[0])*t,y=from[1]+(to[1]-from[1])*t;
 ellipse(g,x,y,21,6,'#1313218f');
 e.actor(x,y,s.face,Math.floor(dist(to[0]-from[0],to[1]-from[1])*t)*(t<1?1:0),scale);
}
function search(s,key,goal,options,transition){
 const pending=[{s,first:''}],seen=new Set([key(s)]);
 for(let i=0;i<pending.length;i++){
  const row=pending[i];
  if(goal(row.s))return row.first||'use';
  for(const k of options){
   const next=transition(row.s,k);if(!next)continue;
   const id=key(next);if(seen.has(id))continue;
   seen.add(id);pending.push({s:next,first:row.first||k});
  }
 }
 return null;
}
// The two pots are different. A push can be refused, but never leaves an
// unsolvable checkpoint after leaving the map or losing the undo history.
const kiln=[
 {at:22,jars:[16],vents:[12],debris:[8,24,25]},
 {at:28,jars:[24,22],vents:[11,26],debris:[34,4,12,0,13]},
 {at:14,jars:[18,8],vents:[4,26],debris:[12,11,6,33,31]}
];
const jarSpot=i=>[109+i%7*83,108+Math.floor(i/7)*57];
const seated=s=>s.jars.every((pos,i)=>kiln[s.step].vents[i]===pos);
function push(s,k){
 const a=adjacent(s.at,k,7,5),debris=kiln[s.step].debris;
 if(a<0||debris.includes(a))return;
 const i=s.jars.indexOf(a);
 if(i<0)return {step:s.step,at:a,jars:s.jars};
 const dest=adjacent(a,k,7,5);
 if(dest<0||debris.includes(dest)||s.jars.includes(dest))return;
 const jars=s.jars.slice();jars[i]=dest;
 return {step:s.step,at:a,jars};
}
const jarPlan=s=>search(s,x=>x.at+35*x.jars[0]+1225*(x.jars[1]||0),seated,moves,push);
function jar(g,x,y,i){
 ellipse(g,x,y,25,6,'#24162a99');
 const colors=i?['#204554','#278682','#71bda3','#baf3d8']:['#58232a','#9e462b','#e68237','#ffd193'];
 for(let a=0;a<20;a++){
  const d=[15,16,16,17,21,24,25,26,26,26,25,25,24,23,22,21,19,18,17,16][a];
  const v=y-40+2*a;
  box(g,x-d,v,d*2,3,ink);box(g,x-d+3,v,d*2-6,2,colors[0]);box(g,x-d+4,v,d*1.45,2,colors[1]);
  if(a<16)box(g,x-d+6,v,7,2,colors[2]);
  if(a<10)box(g,x-d+8,v,3,2,colors[3]);
 }
 ellipse(g,x,y-40,21,6,ink);ellipse(g,x,y-41,18,4,colors[2]);ellipse(g,x,y-42,13,2,ink);
 box(g,x-20,y-31,40,3,colors[3]);box(g,x-17,y-8,34,2,colors[2]);token(g,x+2,y-19,i,7);
}
function hearth(g,e,open){
 for(let i=0;i<8;i++){
  const w=i<2?38:Math.min(102,39+(i-1)*23),y=91+i*29;
  box(g,816-w,y,w*2,30,ink);
  for(let x=-w;x<w-2;x+=41){
   const width=Math.min(39,w-x-2);
   box(g,818+x,y+2,width,27,i%2?'#904637':'#ab5d3d');
   box(g,818+x,y+2,width,3,'#dd934e');box(g,818+x,y+24,width,4,'#632c2d');
  }
 }
 ellipse(g,816,259,66,59,ink);box(g,750,259,132,58,ink);
 ellipse(g,816,264,53,52,'#562428');box(g,763,257,106,51,'#562428');
 if(open)brazier(g,e,816,293,34);else{board(g,767,256,99,18);board(g,767,278,99,18);box(g,808,232,17,72,ink);weight(g,816,248)}
 for(let i=0;i<6;i++)box(g,797+Math.sin(time(e)+i)*10+i*5,88-((time(e)*25+11*i)%33),10,7,open?'#ffeac288':'#968d99a0');
}
const furnace={
 title:'옹기가 숨을 쉬는 자리',goals:['불씨통 옮기기','재 속에 묻힌 두 숨구멍','마지막 가마 문 열기'],
 start:'봄이 동생의 숨이 가마 불에 묶였어요. 옹기 뒤에서 살짝 밀어 보세요.',
 stage:step=>({step,at:kiln[step].at,jars:kiln[step].jars.slice(),face:1}),initial:()=>furnace.stage(0),
 help:(s,e)=>seated(s)?e.key+' · 가마 문을 열어 숨길을 확인하세요.':'방향키로 옹기를 한 칸씩 밀어 바닥의 같은 무늬에 올리세요. 당길 수는 없어요.',
 hint:(s,e)=>{
  const k=jarPlan(s);
  if(!k)return '되돌리기로 옹기를 옮기기 전으로 돌아가세요.';
  if(k==='use')return '두 손을 떼고 '+e.key+'로 가마 문을 열어 보세요.';
  return arrows[k]+(s.jars.includes(adjacent(s.at,k,7,5))?' 쪽으로 옹기를 한 칸 미세요.':' 쪽으로 한 칸 걸어 옹기를 밀 자리를 잡으세요.');
 },
 act(s,k,e){
  if(k==='use')return seated(s)?advance(furnace,s,e,['가마 안으로 바람이 들어가요. 재 밑에도 무늬가 있어요.','금이 간 자리에 더는 재가 끼지 않아요. 마지막 문이 남았어요.','가마가 뱉은 숨 사이로 작은 숨소리가 하나 더 들려요.'][s.step]):bad('아직 바람이 새요. 옹기와 바닥의 무늬를 맞춰 주세요.');
  const next=push(s,k);
  if(!next)return bad('깨진 벽돌이나 옹기 두 개를 한꺼번에 밀 수는 없어요.');
  const shifted=next.jars!==s.jars;
  if(shifted&&!jarPlan(next))return bad('그렇게 밀면 꺼낼 수 없어요. 옹기의 다른 쪽으로 돌아가 보세요.');
  Object.assign(s,next);if(k==='left'||k==='right')s.face=k==='left'?-1:1;
  if(seated(s))return good('숨구멍을 다 맞췄어요. '+e.key+'로 가마 문을 여세요.');
  return reply(e.advised?furnace.hint(s,e):shifted?'바람 소리가 바뀌었어요.':'깨진 벽돌을 돌아 옹기 뒤로 가세요.');
 },
 click(s,x,y){
  if(x>697&&x<932&&y>65)return 'use';
  const i=Math.round((x-109)/83),j=Math.round((y-86)/57);
  if(i>=0&&i<7&&j>=0&&j<5)return direction(s.at,i+j*7,7);
 },
 draw(g,s,e){
  const z=kiln[s.step];intro(g,e,'봄이네 가마  ·  '+(s.step+1)+'번째 불길','옹기 '+s.jars.filter((a,i)=>a===z.vents[i]).length+' / '+s.jars.length+'   ·   같은 무늬끼리');
  panel(g,54,56,608,307);hearth(g,e,seated(s));
  for(let i=0;i<35;i++){
   const [x,y]=jarSpot(i),r=i%3;
   box(g,x-41,y-50,81,55,'#352631');box(g,x-40,y-49,79,49,['#874e43','#72443c','#835043'][r]);
   box(g,x-39,y-49,77,3,'#b97350');box(g,x-34,y-41,11+r*6,2,'#a76248');
   box(g,x+15,y-9,17,4,'#613638');box(g,x+11,y-13,6,3,'#65383b');
   if(i===s.at){box(g,x-34,y-1,68,3,gold);box(g,x-34,y-8,3,8,gold);box(g,x+31,y-8,3,8,gold)}
   const v=z.vents.indexOf(i);
   if(v>=0){
    ellipse(g,x,y-16,33,21,v?jade:gold);ellipse(g,x,y-16,30,18,'#3e2125');
    token(g,x,y-16,v,11);if(!s.jars.includes(i))beacons(g,e,x,y-16,33);
    else if(s.jars[v]!==i)token(g,x+31,y-36,v,6);
   }
   if(z.debris.includes(i)){
    for(let j=0;j<5;j++){
     const u=x+[-21,0,20,9,-9][j],h=y-[6,2,7,19,23][j];
     box(g,u-13,h-15,27,17,ink);box(g,u-10,h-13,22,11,'#4e4750');box(g,u-9,h-13,18,4,'#93857a');
    }
   }
  }
  for(const [i,a] of s.jars.entries()){
   const [x,y]=jarSpot(a),[u,v]=jarSpot(e.prev?.step===s.step?e.prev.jars[i]:a),t=blend(e);
   jar(g,u+(x-u)*t,v+(y-v)*t,i);if(a===z.vents[i])beacons(g,e,x,y-24,32);
  }
  cursor(g,e,s,jarSpot,.45);
  if(seated(s))pointer(g,e,816,198);
  panel(g,705,321,222,42,seated(s));e.label(seated(s)?e.key+' · 문 열기':'가마 문',816,342,seated(s)?gold:ivory,18);
 }
};
put('emberstep',furnace);
// Every displayed wave is a forecast for exactly one input. No time limit.
// The red backwash first appears in the second channel.
const bays=[
 {rock:[17,18],phase:[0,2,3],exit:15},
 {rock:[22,20,19],phase:[4,2,0],exit:7},
 {rock:[2,4,17,21],phase:[2,5,3],exit:23}
];
const dock=i=>[116+i%8*103,143+Math.floor(i/8)*80];
function swell(s,i){
 if(i%8===0||i%8===7)return 0;
 const p=(s.beat+i%8+bays[s.step].phase[Math.floor(i/8)])%6;
 return p<2?1:p===3&&s.step>0?2:0;
}
function drift(s,k){
 const at=k==='use'?s.at:adjacent(s.at,k,8,3);
 if(at<0||bays[s.step].rock.includes(at)||swell(s,at))return;
 return {step:s.step,at,beat:(s.beat+1)%6};
}
const ashore=s=>s.at===bays[s.step].exit;
const chart=s=>search(s,x=>x.at+24*x.beat,ashore,['right','up','down','use','left'],drift);
function wave(g,e,x,y,red){
 const sway=Math.round(Math.sin(time(e)*3+x)*3);
 for(let j=-9;j<=9;j++){
  const d=j+2,top=30*Math.exp(-d*d/20)+11*Math.exp(-((d-9)**2)/12)+sway;
  box(g,x+j*4,y-top-6,5,top+6,red?'#9f352a':'#287ebb');
  box(g,x+j*4,y-top-9,5,7,red?'#ff8048':'#62e4f6');
  box(g,x+j*4,y-top-9,5,3,red?'#ffdc9b':'#edffff');
 }
 box(g,x-8,y-41-sway,15,5,ivory);box(g,x+4,y-38-sway,8,6,red?gold:ice);
 box(g,x+16,y-42-sway,4,4,ivory);box(g,x+21,y-33-sway,3,3,ivory);
}
function horn(g,x,y,i){
 if(!i){
  for(let j=0;j<20;j++){
   const h=5+Math.floor(15*(j/20)**3);
   box(g,x-27+j*3,y-h,4,h*2,ink);box(g,x-27+j*3,y-h+2,4,h*2-4,'#cb8a48');box(g,x-27+j*3,y-h+2,3,3,gold);
  }
  ellipse(g,x+32,y,8,21,ink);ellipse(g,x+32,y,5,17,'#894733');
 }else if(i===1){
  ellipse(g,x,y+3,18,16,ink);ellipse(g,x,y+3,15,13,'#e2bf8b');box(g,x-12,y-20,24,13,'#b38460');
  box(g,x-10,y-12,19,5,oak);token(g,x,y+4,2,6);
 }else{
  for(let j=0;j<5;j++)box(g,x-23+j*3,y-16+j*6,46-j*6,5,j%2?amber:oak);
  box(g,x-24,y-20,48,6,gold);box(g,x-5,y+14,10,7,ink);
 }
}
const tide={
 title:'파도가 두 번 치는 까닭',goals:['고동관의 물 빼기','검은 가루 걷어 내기','풀무 멈추기'],
 start:'첫 파도는 바다에서 와요. 두 번째 물결은 누가 만들고 있을까요?',
 stage:step=>({step,at:8,beat:0,face:1}),initial:()=>tide.stage(0),
 help:(s,e)=>ashore(s)?e.key+' · '+tide.goals[s.step]:'화살표로 잔교를 건너세요. 물결이 그려진 칸은 다음 박자에 잠겨요. '+e.key+'로 한 박자 쉬세요.',
 hint:(s,e)=>{
  const k=chart(s);
  if(ashore(s))return e.key+'로 '+['고동관의 뚜껑을 열어요.','가루 봉지를 치워요.','풀무를 누르고 있는 줄을 끊어요.'][s.step];
  if(k==='use')return e.key+'로 지금 자리에서 한 박자 쉬세요. 파도가 먼저 지나가게 두세요.';
  return arrows[k]+' 한 칸. '+(swell(s,s.at)?'지금 있는 칸이 잠기니 움직여야 해요.':'물결이 없는 널빤지를 따라가요.');
 },
 act(s,k,e){
  if(ashore(s)&&k==='use')return advance(tide,s,e,['관 안에 물이 고였어요. 파도 뒤에 낮은 소리가 따라붙어요.','검은 가루 밑에 줄이 있어요. 끝이 풀무에 묶여 있어요.','물결이 한 번만 밀려왔어요. 장단을 세던 손이 멈췄어요.'][s.step]);
  const n=drift(s,k);
  if(!n)return bad(k==='use'?'여기서 쉬면 물에 잠겨요. 마른 널빤지로 옮겨 가세요.':'물결과 갯바위는 피하세요. 마른 칸에선 한 박자 쉬어도 돼요.');
  if(!chart(n))return bad('이쪽은 돌아오는 물살에 갇혀요. 다른 길을 찾아보세요.');
  Object.assign(s,n);if(k==='left'||k==='right')s.face=k==='right'?1:-1;
  if(ashore(s))return good('도착했어요. '+e.key+'로 살펴보세요.');
  return reply(e.advised?tide.hint(s,e):k==='use'?'한 박자를 비웠어요. 지금 물결을 보세요.':'위험한 칸은 물결이 지나갈 때까지 기다려 보세요.');
 },
 click(s,x,y){
  if(y>=320)return 'use';
  const col=Math.round((x-116)/103),row=Math.round((y-120)/80);
  if(col>=0&&col<8&&row>=0&&row<3)return direction(s.at,row*8+col,8);
 },
 draw(g,s,e){
  const bay=bays[s.step],t=time(e);
  intro(g,e,'다음 물결   ·   '+(s.beat+1)+' / 6','물결이 없는 칸만 안전해요. 금빛 표식까지 건너세요.');
  for(let i=0;i<6;i++){
   box(g,223+i*24,28,18,6,i===s.beat?gold:'#48757c');
   if(i===s.beat)box(g,228+i*24,23,8,4,ivory);
  }
  for(let i=0;i<120;i++){
   const x=9+(i*73+Math.floor(t*16))%927,y=75+(i*47)%238;
   box(g,x,y,7+i%13,2,i%3?'#9cedff77':'#d3f5ffac');
  }
  for(let i=0;i<24;i++){
   const [x,y]=dock(i);
   if(bay.rock.includes(i)){
    ellipse(g,x,y-15,44,22,'#80c5d4');
    for(let j=0;j<4;j++){
     const a=x+[14,-21,7,-8][j],b=y-[10,5,1,15][j];
     ellipse(g,a,b-14,21,20,ink);ellipse(g,a,b-16,18,17,'#53576c');box(g,a-10,b-31,18,5,'#9ba1aa');
    }
    continue;
   }
   box(g,x-44,y-43,88,52,'#192437');
   for(let j=0;j<3;j++)board(g,x-45,y-54+17*j,90,18,j+i);
   if(i%8<7&&!bay.rock.includes(i+1))for(const h of [15,43])box(g,x+44,y-h,15,4,'#e8b673');
   const z=swell(s,i);
   if(z){box(g,x-43,y-52,86,46,'#0c2e458c');wave(g,e,x,y-7,z===2)}
   if(i===bay.exit){
    box(g,x-44,y-1,88,4,gold);beacons(g,e,x,y-20,42);if(!ashore(s))horn(g,x,y-24,s.step);
    pointer(g,e,x,y-74);
   }
  }
  cursor(g,e,s,dock,.53);
  const [x,y]=dock(s.at);
  if(swell(s,s.at)){
   box(g,x-38,y,76,5,coral);e.label('이동!',x+32,y-47,coral,16);
  }else if(!ashore(s))box(g,x-32,y-1,64,4,jade);
  const ready=ashore(s);
  panel(g,200,321,560,44,ready);
  e.label(ready?e.key+' · '+tide.goals[s.step]:swell(s,s.at)?'지금 자리가 잠겨요. 다음 한 걸음은 어디로 갈까요?':e.key+' · 제자리에서 한 박자 쉬기',480,343,ready?gold:swell(s,s.at)?coral:jade,18);
 }
};
put('tidebreak',tide);
// Lowering the hands releases the counterweights. A knotted cord turns the
// marked neighbour against the selected shaft. Each turn is reversible.
const racks=[
 {dir:[0,1,1],cord:[[],[],[]]},
 {dir:[0,1,1,1],cord:[[1],[2],[3],[]]},
 {dir:[1,1,3,0,1],cord:[[1],[2],[3],[4],[0,3]]}
];
const axes=[[0,-1],[1,0],[0,1],[-1,0]];
const poleX=(n,i)=>480+(i-(n-1)/2)*(n===5?165:194);
const rest=s=>s.dir.every(d=>d===2);
function crank(s,i,d){
 const dir=s.dir.slice();dir[i]=mod(dir[i]+d,4);
 for(const j of racks[s.step].cord[i])dir[j]=mod(dir[j]-d,4);
 return {step:s.step,dir,at:i};
}
function planCrank(s){
 const ops=s.dir.flatMap((_,i)=>[i+1,-i-1]);
 return search(s,a=>a.dir.join(''),rest,ops,(a,k)=>crank(a,Math.abs(k)-1,Math.sign(k)));
}
function timber(g,x,y,w,h){
 box(g,x,y,w,h,ink);box(g,x+3,y+3,w-6,h-6,'#643235');
 box(g,x+6,y+3,w-16,h-6,oak);box(g,x+7,y+4,7,h-8,amber);
 box(g,x+9,y+7,2,h*.61,'#ffc681');box(g,x+w-13,y+5,3,h*.78,'#ac5830');
 for(let i=0;i<4;i++)box(g,x+w*.5+Math.sin(i*3+x)*w*.17,y+4+i*h*.21,3,h*.14,i%2?'#5f2a2c':'#bc6939');
}
function hand(g,x,y,d,depth,lit){
 const a=d*Math.PI/2,u=Math.sin(a),v=-Math.cos(a),x2=x+u*depth,y2=y+v*depth;
 line(g,x,y,x2,y2,ink,18);line(g,x,y,x2,y2,oak,13);line(g,x-2,y-2,x2-2,y2-2,amber,5);
 for(let i=0;i<3;i++){
  const r=depth-15-5*i;
  line(g,x+u*r-v*6,y+v*r+u*6,x+u*r+v*6,y+v*r-u*6,'#ffe0a4',3);
 }
 ellipse(g,x2,y2,14,14,ink);ellipse(g,x2,y2,11,10,lit?jade:gold);
 for(const n of [-1,1])line(g,x2+u*6,y2+v*6,x2-u*2+v*n*6,y2-v*2-u*n*6,ink,3);
}
function peg(g,e,x,y,d,aim,paired){
 const ok=d===2;
 ellipse(g,x,y+100,54,9,'#161427b0');
 board(g,x-39,y+73,78,26);timber(g,x-20,y-58,40,145);
 box(g,x-24,y-57,48,20,ink);box(g,x-21,y-54,42,14,paired?'#217567':'#ad3232');
 box(g,x-20,y-53,38,3,paired?jade:coral);box(g,x-32,y-48,16,5,'#922d2b');
 box(g,x-11,y-30,6,6,ink);box(g,x+5,y-30,6,6,ink);
 for(let i=0;i<3;i++)box(g,x-19,y+59+i*6,39,4,'#dab67e');
 hand(g,x,y,aim,50,ok);ellipse(g,x,y,13,12,ink);ellipse(g,x,y,10,10,ok?jade:gold);
 box(g,x-6,y-5,6,4,ivory);box(g,x-7,y,14,3,'#673529');
 if(ok)beacons(g,e,x,y+52,28);
}
const mannequins={
 title:'함성을 멈추는 법',goals:['연습 목인의 팔 내리기','매달린 추 풀기','마지막 대련 끝내기'],
 start:'연습 일지의 마지막 줄에 이렇게 쓰여 있어요. “양손을 내리면 대련 끝.”',
 stage:step=>({step,at:0,dir:racks[step].dir.slice()}),initial:()=>mannequins.stage(0),
 help:(s,e)=>rest(s)?e.key+' · 대련을 끝내는 인사를 하세요.':'← → 목인 선택   ↑ 시계 방향   ↓ 반시계 방향   팔을 전부 바닥으로 내리세요.',
 hint:(s,e)=>{
  if(rest(s))return e.key+'로 목인에게 인사하세요.';
  const op=planCrank(s),to=Math.abs(op)-1;
  return (s.at===to?'':s.at<to?'→ 로 ':'← 로 ')+(to+1)+'번 목인의 팔을 '+(op>0?'↑ 시계':'↓ 반시계')+' 방향으로 한 번 돌리세요.';
 },
 act(s,k,e){
  if(k==='use')return !rest(s)?bad('내려가지 않은 팔이 있어요. 주먹 끝의 화살표를 모두 아래로 돌리세요.'):
    advance(mannequins,s,e,['연습 일지를 보니 옆 목인끼리 줄로 이어져 있어요.','추 밑에서 작은 글씨를 찾았어요. “힘 빼요, 아빠.”','추가 멎자 텅 빈 객석에서 나던 박수도 사라졌어요.'][s.step]);
  if(k==='left'||k==='right'){
   s.at=mod(s.at+(k==='right'?1:-1),s.dir.length);
   const next=racks[s.step].cord[s.at];
   return reply(next.length?next.map(i=>i+1+'번').join('과 ')+' 팔이 함께 반대로 돌아가요.':'이 목인은 혼자 돌아가요.');
  }
  if(k!=='up'&&k!=='down')return;
  s.dir=crank(s,s.at,k==='up'?1:-1).dir;
  return rest(s)?good('모두 손을 내렸어요. '+e.key+'로 인사하세요.'):reply('팔을 내린 목인 '+s.dir.filter(d=>d===2).length+' / '+s.dir.length);
 },
 click(s,x,y){
  if(y>=317)return 'use';
  for(let i=0;i<s.dir.length;i++)if(Math.abs(x-poleX(s.dir.length,i))<=78){
   if(i!==s.at)return i>s.at?'right':'left';
   return y<=195?'up':'down';
  }
 },
 draw(g,s,e){
  const n=s.dir.length,linked=racks[s.step].cord[s.at];
  intro(g,e,'내린 팔   '+s.dir.filter(a=>a===2).length+' / '+n,linked.length?(s.at+1)+'번을 돌리면 '+linked.map(i=>i+1+'번').join('과 ')+'은 반대로 돌아요.':(s.at+1)+'번 목인은 혼자 돌아요.');
  board(g,57,61,846,18);board(g,37,282,886,24);
  for(let i=0;i<n;i++){
   const x=poleX(n,i),on=i===s.at,pair=linked.includes(i);
   const old=e.prev?.step===s.step?e.prev.dir[i]:s.dir[i],delta=mod(s.dir[i]-old+1,4)-1;
   const theta=old+delta*blend(e);
   const y=theta%4===2?249:218+Math.round(22*Math.cos(theta*Math.PI/2));
   if(on){panel(g,x-71,100,144,183,true);pointer(g,e,x,102)}
   line(g,x+63,74,x+63,y,ink,6);line(g,x+63,74,x+63,y,amber,2);
   weight(g,x+63,y);
   panel(g,x-40,63,80,33,on||pair);e.label((i+1)+'번',x,80,on?gold:pair?jade:ivory,17);
   peg(g,e,x,190,s.dir[i],theta,pair);
   if(on){e.label('↑',x-52,136,gold,23);e.label('↓',x-52,250,gold,23)}
   if(pair)e.label('연결',x,293,jade,16);
  }
  panel(g,151,317,658,46,rest(s));
  e.label(rest(s)?e.key+' · 대련 마치기':s.step?'청록 머리띠를 한 목인은 선택한 목인과 반대로 움직여요.':'목인의 위쪽을 누르면 시계 방향, 아래쪽은 반시계 방향이에요.',480,340,rest(s)?gold:ivory,17);
 }
};
put('cinderpit',mannequins);
// One seat stays empty. Preserve each pupil's own intervals by sliding the
// entire row, then play the shared score one beat at a time, including rests.
const scores=[
 {length:8,rests:[3,7],rows:[[0,1,4],[2,5,6]],offset:[3,6]},
 {length:10,rests:[2,8],rows:[[0,6,7],[1,3,9],[4,5]],offset:[4,8,5]},
 {length:12,rests:[3,10],rows:[[2,5,8],[0,4,6,9],[1,7,11]],offset:[8,7,4]}
];
const tones=['left','up','right','use'],sounds=['둥','딱','챙','쉼'],tints=[gold,jade,coral,ice];
const tune=s=>scores[Math.min(s.step,2)];
function voices(s,j){
 const m=tune(s),inBeat=[];
 for(let r=0;r<m.rows.length;r++)if(m.rows[r].includes(mod(j-s.offset[r],m.length)))inBeat.push(r);
 return inBeat;
}
function conflicts(s){
 let count=0;
 for(let j=0;j<tune(s).length;j++){
  if(voices(s,j).length!==(tune(s).rests.includes(j)?0:1))count++;
 }
 return count;
}
// Enumerate layouts, not turns. Distances include wrapped turns in either
// direction and are recomputed after a player takes a nonoptimal route.
function align(s){
 const m=tune(s);let best=Infinity,tip;
 function check(row,offset,n,first){
  if(n>=best)return;
  if(row===s.offset.length){
   if(!conflicts({...s,offset})){best=n;tip=first}
   return;
  }
  for(let i=0;i<m.length;i++){
   const d=mod(i-s.offset[row],m.length),v=Math.min(d,m.length-d);
   check(row+1,[...offset,i],n+v,first||(v?{row,n:v,k:d===v?'right':'left'}:null));
  }
 }
 check(0,[],0,null);return tip;
}
const lead=s=>voices(s,s.beat)[0]??3;
const center=(s,i)=>226+(i+.5)*674/tune(s).length;
function drum(g,x,y,n,lit,t){
 const d=lit?Math.round(4*Math.cos(t*14)):0;
 if(n===0){
  board(g,x-24,y+13,48,14);box(g,x-30,y-8+d,60,23,'#6c2633');
  for(let i=0;i<6;i++)box(g,x-28+i*10,y-7+d,3,20,'#ffbc5e');
  ellipse(g,x,y-9+d,32,14,ink);ellipse(g,x,y-9+d,29,11,'#ef963b');ellipse(g,x,y-9+d,25,9,'#ffedbe');
  ellipse(g,x,y-9+d,8,5,'#b84327');
 }else if(n===1){
  for(const i of [1,-1]){
   line(g,x-19,y+i*18,x+20,y-i*17+d,ink,10);
   line(g,x-19,y+i*18,x+20,y-i*17+d,amber,6);
   line(g,x-6,y+i*8,x+19,y-i*17+d,ivory,3);
  }
 }else{
  ellipse(g,x,y+d,24,24,ink);ellipse(g,x,y+d,21,21,'#ab5629');ellipse(g,x,y+d,18,19,'#ffce68');
  ellipse(g,x,y+d,13,14,'#d4872e');ellipse(g,x,y+d,9,10,'#ffd960');ellipse(g,x-3,y-3+d,4,5,ivory);
 }
 if(lit)beacons(g,{time:t},x,y,33);
}
function cell(g,x,y,w,h,fill,edge){
 box(g,x-w/2,y-h/2,w,h,ink);box(g,x-w/2+2,y-h/2+2,w-4,h-4,edge);
 box(g,x-w/2+4,y-h/2+4,w-8,h-8,fill);box(g,x-w/2+5,y+h/2-7,w-10,3,'#1016236e');
}
const breathing={
 title:'빈 방석의 장단',goals:['출석부의 두 장단','빈 방석 남겨 두기','등잔 밑 마지막 악보','손을 펴고 합주하기'],
 start:'빈 방석 앞에는 아무도 치지 않는 박자가 두 번 있어요.',
 stage:step=>({step,offset:scores[step].offset.slice(),at:0,beat:0}),initial:()=>breathing.stage(0),
 help:(s,e)=>s.step===3?'악보를 왼쪽부터 한 박자씩 연주하세요. 둥 ←   딱 ↑   챙 →   쉼 '+e.key:
  conflicts(s)?'↑ ↓ 줄 선택   ← → 장단 밀기   ‘쉼’은 비우고 나머지 칸은 세로로 무늬 하나만 남기세요.':e.key+' · 장단을 확인하세요.',
 hint:(s,e)=>{
  if(s.step===3)return lead(s)===3?'빈 방석의 몫이에요. '+e.key+'로 한 박자 쉬세요.':arrows[tones[lead(s)]]+' 방향으로 ‘'+sounds[lead(s)]+'’ 소리를 내세요.';
  const t=align(s);if(!t)return '모든 칸이 맞아요. '+e.key+'로 악보를 확인하세요.';
  return (s.at===t.row?'':(s.at<t.row?'↓':'↑')+' 로 ')+ (t.row+1)+'번째 줄을 '+arrows[t.k]+' 쪽으로 '+t.n+'칸 미세요.';
 },
 act(s,k,e){
  if(s.step===3){
   const i=lead(s);
   if(tones[i]!==k)return bad('잠깐 숨을 고르세요. '+(i===3?'이번엔 빈 자리예요. '+e.key+'로 쉬어요.':'이번 박자는 '+arrows[tones[i]]+' ‘'+sounds[i]+'’이에요.'));
   if(++s.beat===tune(s).length){s.done=true;return {won:true,fx:'chime',note:'빈 방석 앞에서 모두 손을 펴요. 서로 다른 숨소리가 들려요.'}}
   return reply(i===3?'아무도 그 자리를 대신 치지 않았어요.':sounds[i]+'!','chime');
  }
  const m=tune(s);
  if(k==='use'){
   if(conflicts(s))return bad('붉은 표시를 확인하세요. 소리가 겹치거나 빈 박자예요. ‘쉼’에는 소리가 없어야 해요.');
   if(s.step===2){s.step=3;s.beat=0;return good('북채 대신 손바닥으로, 각자 자기 박자에 맞춰요. 서두를 필요 없어요.')}
   return advance(breathing,s,e,s.step===0?'출석부 뒤에 다른 제자의 장단이 남아 있어요.':'텅 빈 자리에도 정해진 몫이 있었군요. 등잔 아래 악보를 펴 보세요.');
  }
  if(k==='up'||k==='down')s.at=mod(s.at+(k==='up'?-1:1),m.rows.length);
  else if(k==='left'||k==='right')s.offset[s.at]=mod(s.offset[s.at]+(k==='right'?1:-1),m.length);
  return conflicts(s)?reply(e.advised?breathing.hint(s,e):'한 줄을 옮기면 그 줄의 다른 소리도 함께 움직여요.'):good('장단이 맞았어요. '+e.key+'로 확인하세요.');
 },
 click(s,x,y){
  if(y>306){
   if(s.step<3)return conflicts(s)?(x<512?'left':'right'):'use';
   const i=Math.floor((x-84)/198);return i>=0&&i<4?tones[i]:null;
  }
  if(s.step===3)return;
  const row=Math.round((y-125)/70);
  if(row>=0&&row<s.offset.length){
   if(row!==s.at)return row>s.at?'down':'up';
   return x<562?'left':'right';
  }
 },
 draw(g,s,e){
  const m=tune(s),concert=s.step===3,w=Math.floor(674/m.length)-4,t=time(e);
  intro(g,e,concert?'마지막 합주   '+s.beat+' / '+m.length:'함께 치는 장단   ·   '+m.length+'박',
   concert?'밝게 빛나는 칸부터 한 박자씩 따라 하세요.':'끝을 지나면 첫 칸으로 이어져요. 붉은 칸 '+conflicts(s)+'개');
  panel(g,46,55,868,245);
  for(let r=0;r<m.rows.length;r++){
   const lit=concert?s.beat>0&&e.elapsed<.45&&voices(s,s.beat-1)[0]===r:r===s.at;
   const y=125+r*70;
   if(lit)box(g,59,y-30,842,60,'#356861');
   drum(g,103,y,r,lit,t);
   e.label(sounds[r]+(concert?' '+arrows[tones[r]]:''),178,y,tints[r],20);
  }
  for(let j=0;j<m.length;j++){
   const x=center(s,j),rest=m.rests.includes(j),v=voices(s,j);
   const ok=v.length===(rest?0:1),now=concert&&j===s.beat;
   if(now)box(g,x-w/2-2,59,w+4,231,'#edcb72');
   e.label(rest?'쉼':j+1,x,77,now?ivory:ok?rest?ice:jade:coral,17);
   for(let r=0;r<m.rows.length;r++){
    const y=125+r*70,note=v.includes(r);
    cell(g,x,y,w,53,now?'#705034':rest?'#192637':note?'#523631':'#20383a',now?gold:!ok?coral:rest?'#48778b':note?tints[r]:'#41605f');
    if(note)token(g,x,y,r,12);
    else if(rest)box(g,x-6,y-1,12,2,ice);
    if(concert&&j<s.beat)box(g,x-w/2,y-27,w,54,'#0b1726aa');
   }
   if(now)pointer(g,e,x,52);
  }
  if(m.rows.length===2)e.label('빈 방석   ·   두 번의 쉼에는 손을 펴고 잠시 기다려요.',480,266,ice,18);
  if(concert){
   for(let i=0;i<4;i++){
    const x=183+i*198;
    panel(g,x-94,315,188,48,s.beat<m.length&&i===lead(s));
    e.label((i===3?e.key:arrows[tones[i]])+'   '+sounds[i],x,339,tints[i],19);
   }
  }else{
   const matched=!conflicts(s);
   panel(g,121,315,718,48,matched);
   e.label(matched?e.key+' · 악보 확인':s.at+1+'번째 줄   ·   '+sounds[s.at]+'     ← 왼쪽 밀기          오른쪽 밀기 →',480,339,matched?gold:ivory,19);
  }
 }
};
put('openhand',breathing);
})();
