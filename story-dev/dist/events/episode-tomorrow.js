'use strict';
// Two visits home and a last crossing. Only the checkpoint changes. Neither
// the portrait nor the echo is a second fighting character.
(()=>{
const register=window.LeafEpisodes.register;
const ink='#19232c',leaf='#89f5ce',wheat='#ffd982',ivory='#fff4d1',ice='#acf2ff';
const msg=(note,fx='move')=>({note,fx}),bad=n=>msg(n,'bad'),yes=n=>msg(n,'good'),win=note=>({won:true,note,fx:'chime'});
const clamp=(x,m,M)=>Math.max(m,Math.min(M,x));
const tween=(a,b,e,t=.32)=>{const z=clamp(e.elapsed/t,0,1);return Math.round(a+(b-a)*z*z*(3-2*z))};
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function line(g,x,y,X,Y,c,d=3){
 const n=Math.ceil(Math.max(Math.abs(x-X),Math.abs(y-Y))/d)||1;
 for(let i=0;i<=n;i++)rect(g,x+(X-x)*i/n,y+(Y-y)*i/n,d,d,c);
}
function glow(g,x,y,r,color){
 const a=g.createRadialGradient(x,y,1,x,y,r);
 a.addColorStop(0,color);a.addColorStop(1,'#ffcd6000');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);
}
function plank(g,x,y,w,h){
 rect(g,x,y,w,h,'#271c24');rect(g,x+2,y+2,w-4,h-4,'#663e32');
 rect(g,x+2,y+2,w-4,3,'#eeae6f');rect(g,x+2,y+5,w-4,4,'#ab6240');
 for(let i=9;i<w-12;i+=17)rect(g,x+i,y+6,i%8+3,2,'#874331');
 for(const i of [5,w-9]){rect(g,x+i,y+5,4,5,ink);rect(g,x+i,y+5,3,2,'#ddc399')}
}
function chevron(g,x,y,t,c){
 y+=Math.floor(Math.sin(t*4)*3);
 for(let i=0;i<5;i++){
  rect(g,x-14+i*2,y+i*2,28-i*4,5,ink);rect(g,x-11+i*2,y+i*2,22-i*4,3,c);
 }
}
function cup(g,x,y,small,t){
 const w=small?14:20;
 rect(g,x-14,y,29,3,ink);rect(g,x-12,y-2,24,3,'#ffc56f');
 rect(g,x+w/2-2,y-11,8,8,ivory);rect(g,x+w/2,y-9,4,4,'#573628');
 rect(g,x-w/2-2,y-14,w+4,11,ink);rect(g,x-w/2,y-13,w,10,small?'#e19b6b':'#9ebfba');
 rect(g,x-w/2,y-13,w-4,8,small?'#fbe1ae':'#ecfff4');rect(g,x-w/2+2,y-13,w-4,2,'#a0542b');
 rect(g,x-3,y-9,5,4,small?'#a74724':'#2e857f');
 for(let i=0;i<6;i++)rect(g,x+3*Math.sin(i+t*4),y-17-i*3,3,3,'#fff5bd99');
}
function bloom(g,x,y,live){
 line(g,x,y,x+6,y-23,live?'#8de873':'#c09256',3);
 rect(g,x-6,y-14,8,5,live?'#aef48e':'#debf77');rect(g,x+6,y-10,9,4,live?'#63b858':'#ab693e');
 for(const [dx,dy] of [[0,-6],[-6,-1],[6,-1],[-3,5],[4,5]]){
  rect(g,x+dx+1,y-27+dy,10,10,live?'#ae3350':'#79432a');rect(g,x+dx+2,y-27+dy,7,6,live?'#ffaca7':'#d19868');
 }
 rect(g,x+3,y-25,6,6,wheat);
}
const stations=[51,166,244,325,419];
const names=['침대','창문','식탁','긴 홈','현관문'];
let morning;
const room=()=>({moved:false,tea:false,light:false,chair:false,flower:false});
const dark=s=>s.side===s.evening;
const advance=(s,x)=>x===s.at?'use':x>s.at?'right':'left';
const towards=(at,to,after)=>at===to?after:(to<at?'← 왼쪽':'→ 오른쪽')+'의 '+names[to]+' 쪽으로 가세요.';
function nextRoomHint(s){
 const r=s.rooms[s.side];
 if(s.step===0){
  if(r.light)return '↓ 반대편으로 건너가 똑같이 해 보세요.';
  if(!r.moved)return towards(s.at,2,'식탁을 밀어 가려진 홈을 드러내세요.');
  if(!r.tea)return towards(s.at,3,'긴 홈 끝에 잔을 놓으세요.');
  return towards(s.at,1,'창을 열고 찻잔과 그림자를 눈여겨보세요.');
 }
 if(s.step===1){
  if(r.flower)return '↓ 건너편 식탁에서 두 번째 꽃을 살펴보세요.';
  return towards(s.at,2,!r.chair?'의자를 선반 아래로 당기세요.':!s.high?'↑ 의자 위로 올라서세요.':'손에 닿은 압화를 꺼내 보세요.');
 }
 if(!dark(s))return '↓ 긴 그림자가 남은 방으로 돌아가세요.';
 return towards(s.at,4,'문을 '+(3-s.knocks)+'번 더 두드리세요. 사이를 서두를 필요 없어요.');
}
function roomAct(s,a,e){
 const r=s.rooms[s.side];
 if(a==='down'||(s.at===0&&a==='use')){
  s.side=1-s.side;s.high=false;s.knocks=0;
  return msg((s.side?'밀 이삭':'눈송이')+'가 새겨진 방이다. 같은 자리에 서 있다.');
 }
 if(a==='left'||a==='right'){
  const at=clamp(s.at+(a==='left'?-1:1),0,4);
  if(at===s.at)return msg(s.at?'문손잡이가 손에 닿는다.':'침대 밑에 열쇠 구멍이 있다. 건너편 방으로 이어진다.');
  s.knocks=0;s.at=at;s.high=false;
  if(at===4&&s.step===2&&!dark(s)&&e.job==='fighter')return msg('손을 대기도 전에, 문 안쪽에서 진동이 온다.');
  return msg(names[at]+' 앞에 섰다.');
 }
 if(a==='up'){
  if(s.step===1&&s.at===2&&r.chair){s.high=true;return msg('선반 위 책장 사이로 꽃잎 하나가 비친다.')}
  return msg('선반까지 닿으려면 식탁 앞에 작은 의자가 필요하다.');
 }
 if(a!=='use')return {};
 if(s.step===0){
  if(r.light)return msg('이 방은 살펴봤다. ↓ 다른 방에서도 창을 열어 보자.');
  if(s.at===2){
   if(r.moved){r.tea=false;return bad('짧은 홈은 식탁 다리가 지나는 자리다. 더 긴 쪽에 잔을 놓자.')}
   r.moved=true;r.chair=e.job==='warrior';
   return yes(r.chair?'식탁과 의자를 한꺼번에 밀었다. 긴 홈이 오른쪽으로 이어진다.':'식탁을 밀자 홈이 두 줄 드러났다. 긴 쪽은 오른쪽이다.');
  }
  if(s.at===3&&r.moved){r.tea=true;return yes('긴 홈 끝에 찻잔을 놓았다. 이제 왼쪽 창을 열어 보자.')}
  if(s.at===1&&r.tea){
   r.light=true;
   if(!dark(s))r.moved=r.tea=r.chair=false;
   if(s.rooms.every(t=>t.light))s.step++;
   return yes(dark(s)?'잔은 그대로다. 길어진 그림자 끝에 내 키를 적은 눈금이 있다.':'해가 다시 아침 자리에 있다. 잔도 식탁도 처음 자리로 돌아갔다.');
  }
  return bad(!r.moved?'식탁 다리 아래 무언가 보인다. 식탁을 먼저 밀어 보자.':'그림자가 움직이는지 확인할 자리에 찻잔을 놓아야 한다.');
 }
 if(s.step===1){
  if(r.flower)return msg('이쪽 꽃은 살펴봤다. ↓ 건너편 방으로 가 보자.');
  if(s.at!==2)return msg('식탁 위쪽 선반에 옛날에 숨겨 둔 게 있을 텐데.');
  if(!r.chair){r.chair=true;return yes('의자를 끌어왔다. ↑ 위에 올라서면 선반에 손이 닿겠다.')}
  if(!s.high)return msg('↑ 작은 의자에 올라서 보자.');
  r.flower=true;s.high=false;
  if(s.rooms.every(t=>t.flower))s.step++;
  return yes(dark(s)?'눌렸던 꽃잎이 펴진다. 꽃술이 손톱에 노랗게 묻었다.':'꽃이 사각거리며 부서진다. 책을 닫으니 똑같은 꽃이 또 있다.');
 }
 if(s.at===2&&dark(s)){
  s.extra=!s.extra;
  return yes(s.extra?'내 잔 옆에 작은 잔을 한 개 더 놓았다.':'작은 잔을 씻어 선반 위로 돌려놓았다.');
 }
 if(s.at!==4)return msg('어느 방에 해가 질까. 떠나기 전에 식탁에 잔을 더 놓아도 좋겠다.');
 s.knocks++;
 if(!dark(s)&&s.knocks===2){
  s.at=2;s.knocks=0;
  return bad('두 번 만에 빗장이 열렸다. 눈을 뜨니 또 아침이다. 다른 문으로 가자.');
 }
 if(s.knocks===3)return win('똑, 똑, 똑. 안에서 한참 동안 아무 소리도 들리지 않는다.');
 return msg(s.knocks===1?'똑. 문 너머로 발소리가 들리는 것 같다.':'똑, 똑. 한 번만 더.');
}

function roomDraw(g,s,e){
 if(!morning&&typeof Image!=='undefined'){morning=new Image();morning.src='assets/story/home/morning.webp'}
 for(let i=0;i<2;i++){
  g.save();g.translate(i*480,0);
  g.beginPath();g.rect(0,0,480,376);g.clip();
  const r=s.rooms[i],prev=e.prev?.rooms?.[i]||r,active=i===s.side,late=i===s.evening&&r.light;
  if(morning?.naturalWidth)g.drawImage(morning,0,12,480,270);
  rect(g,0,0,480,282,late?'#62144563':i?'#4b270328':'#074b8756');
  if(late){
   for(let k=0;k<46;k++)rect(g,109+k*3.7,81+k*3.3,111,4,'#ffd4533b');
   glow(g,192,117,145,'#ffb743b5');
   for(let k=0;k<8;k++)rect(g,360,192+k*5,k%3===0?17:7,3,ivory);
  }else glow(g,153,102,80,'#fff3a980');
  rect(g,0,242,480,134,'#172626');
  rect(g,0,242,480,7,'#64453a');rect(g,0,249,480,3,'#e8b366');
  const dx=tween(prev.moved?32:0,r.moved?32:0,e);
  // Slide the original table with its dishes and cloth as a single sprite.
  if(dx&&morning?.naturalWidth){
   g.save();g.globalAlpha=.9;
   g.drawImage(morning,528,378,331,198,198+dx,154,124,74);
   g.restore();
   plank(g,206+dx,185,105,13);
  }
  if(dx||r.light){
   line(g,210,232,252,232,'#5b3325',4);line(g,248,225,334,225,'#5b3325',5);
   line(g,248,225,334,225,r.tea||e.job==='archer'?wheat:'#ca8847',2);
   for(let k=0;k<11;k++)rect(g,23+(late?158:7)+k*5,229-k,late?126:61,2,'#27142c8a');
  }
  if(r.tea){cup(g,326,184,false,e.time);if(s.extra)cup(g,294,184,true,e.time)}
  else if(r.light&&e.job==='mage'){g.save();g.globalAlpha=.56;cup(g,326,184,false,e.time);g.restore()}
  if(r.chair){
   rect(g,224,211,6,23,'#542f24');rect(g,259,211,6,23,'#542f24');plank(g,217,203,55,13);
  }
  if(s.step>=1){
   plank(g,213,118,69,15);
   for(let k=0;k<3;k++){rect(g,223+k*10,96-k*3,9,22+k*3,['#8c3537','#487667','#e1b86b'][k]);rect(g,224+k*10,110,7,3,wheat)}
   if(!r.flower||!late)bloom(g,259,118,false);
   if(r.flower&&late)bloom(g,274,185,true);
  }
  rect(g,0,0,480,37,'#14212cec');
  e.label((i?'밀 이삭':'눈송이')+' 무늬'+(r.light?(late?'   ·   저녁이 드는 방':'   ·   아침에 멈춘 방'):''),240,19,i?wheat:ice,18);
  if(active){
   const x=tween(stations[e.prev?.at??s.at],stations[s.at],e);
   const y=tween(e.prev?.high?203:232,s.high?203:232,e)-(s.high&&!e.prev?.high?Math.round(13*Math.sin(Math.PI*Math.min(1,e.elapsed/.3))):0);
   const walking=x!==stations[s.at];
   e.actor(x,y,s.at===4||e.action==='left'?-1:1,walking?x:0,.65);
   if(s.at===4&&s.step===2){
    for(let k=0;k<3;k++){rect(g,390+21*k,87,15,15,ink);rect(g,393+21*k,90,9,9,k<s.knocks?wheat:'#7a5c48')}
   }
   chevron(g,x,Math.min(136,y-108),e.time,wheat);
   rect(g,0,37,4,215,wheat);rect(g,476,37,4,215,wheat);
  }else rect(g,0,37,480,205,'#07182247');
  for(let k=0;k<5;k++){
   let on=active&&s.at===k;
   if(on){rect(g,stations[k]-37,256,74,31,'#dfb96f');rect(g,stations[k]-35,258,70,27,'#7d4423')}
   e.label(names[k],stations[k],272,on?ivory:'#b0c9c2',17);
  }
  rect(g,0,294,480,82,active?'#18483b':'#172e2c');
  const title=r.light?(late?'그대로 남은 찻잔  ·  길어진 그림자':'돌아간 찻잔  ·  짧은 그림자'):r.tea?'긴 홈 끝에 놓인 찻잔':r.moved?'짧은 홈과 긴 홈':'식탁에 가려진 두 줄';
  e.label(title,240,315,active?wheat:ivory,18);
  const sub=r.flower?(late?'꽃잎이 폈다'+(s.extra?'  ·  찻잔 두 개':''):'꽃잎이 부서졌다'):s.step?'선반에 남은 압화':active?'↓  건너편으로':'';
  if(sub)e.label(sub,240,350,leaf,18);
  g.restore();
 }
 rect(g,478,0,4,376,'#936a45');
}
register(4,{
 title:'식탁 아래의 해',
 intro:['저 창 밑에 긴 자국이 보이나?','@식탁 끌던 자국이에요. 해가 너무 밝으면 아주머니랑 저쪽으로 밀었거든요.','그럼 오늘은 자네가 밀어 보겠나? 나는 여기서 해가 어디까지 가는지 보고 있겠네.'],
 outro:['@의자가 이렇게 낮았네요. 올라서면 세상 끝까지 다 보이는 줄 알았는데.','자네가 자랐으니 그럴 수밖에.'],
 goals:['두 방의 햇빛 비교','책 속의 꽃 꺼내기','해가 지는 쪽에서 노크'],
 initial:e=>({step:0,side:0,at:2,rooms:[room(),room()],evening:e.prior?.[3]===1?0:1,high:false,knocks:0,extra:false}),
 help:s=>['← → 이동 · ↓ 방 바꾸기 · 양쪽에서 식탁을 밀고 잔을 놓은 뒤 창 열기','↓ 방 바꾸기 · 식탁 앞에 의자를 놓고 ↑ 올라가 양쪽 압화 꺼내기','↓ 방 바꾸기 · 식탁에 작은 잔을 더 놓거나 현관문 세 번 두드리기'][s.step],
 hint:nextRoomHint,act:roomAct,draw:roomDraw,
 click(s,x,y){
  if((x>=480?1:0)!==s.side)return 'down';
  const at=stations.reduce((a,v,i)=>Math.abs(v-x%480)<Math.abs(stations[a]-x%480)?i:a,0);
  if(at===s.at&&at===2&&s.step===1&&s.rooms[s.side].chair&&!s.high)return 'up';
  return advance(s,at);
 }
});

// Each station is a different action. The echo can keep exactly one hand
// occupied. The final door deliberately reverses the two characters' roles.
const stops=[83,270,468,667,866];
const actions=[
 ['종소리','수문 손잡이','징검돌','물길','걸쇠'],
 ['말린 봉투','등잔','갈림길','고갯길','건너편'],
 ['명단','답신판','다리','맞은편 등불','남문'],
 ['문턱','발자국','다시 기록','문 받치기','내일']
];
const look=(e,i,x,y,f)=>[x,y][e.prior?.[i]]||f;
function pointName(s,e,i){
 if(i===0&&s.step===0)return look(e,0,'종소리','이름표','물결');
 if(i===0&&s.step===2)return look(e,3,'명단','탁본','발자국');
 if(i===3&&s.step===1&&s.path===2)return '지름길';
 return actions[s.step][i];
}
function whispers(s,e){
 if(s.passed)return '두 손 사이로 잎맥이 피어오른다. 문 너머에는 처음 보는 저녁이 기다리고 있다.';
 switch(s.step){
  case 0:return look(e,0,'린이 건넨 방울이 수문 아래서 울린다.','빈 이름표가 떠내려가다 돌에 걸렸다.','배가 지나간 흰 물결이 수문 앞에서 꺾인다.');
  case 1:return look(e,1,'접힌 약도에 작은 등잔 하나가 그려져 있다.','여관 문패 끝의 등이 낮게 달려 있다.','등잔 아래에 발자국이 한 쌍 더 있다.')+'  '+look(e,2,'창틀의 끈은 위로.','고삐의 매듭은 아래로.','갈림길에서 위나 아래로.');
  case 2:return look(e,3,'성벽 명단의 맨 끝, 답신을 보낸 이의 이름.','깨진 인장 아래 답신판의 자국이 선명하다.','신호수가 남긴 발자국이 답신판에서 끊겼다.')+'  '+look(e,4,'작은 실내화는 남쪽에.','남쪽 문에서 내 이름이 들린다.','긴 그림자는 남쪽에.');
  default:return e.keepsake?'두 잔에서 김이 오른다. 어제의 내가 문을 붙들고 있다.':'어제의 내가 양손으로 문을 붙들고 있다. 작은 손이 자꾸 미끄러진다.';
 }
}
const memoir={
 warrior:'동문을 혼자 막겠다고 버티던 때가 있었지. 지금은 네가 있으니까.',
 mage:'아르카나에선 내 목소리도 못 알아봤는데, 네 숨소리는 알아.',
 archer:'밤솔섬에서 배를 보낼 때도 그랬어. 활을 내리고 끝까지 봤어.',
 fighter:'한 박자를 비우면 네가 들어올 수 있구나.'
};
function crossHint(s,e){
 const toward=(x,n)=>x===s.at?n:(x>s.at?'→ 오른쪽':'← 왼쪽')+'의 '+actions[s.step][x]+' 쪽으로 가세요.';
 if(s.step===3)return toward(3,'이쪽에서 문을 받쳐 아이가 먼저 지나가게 하세요.');
 if(!s.held){
  if(s.step===1&&!s.ready)return toward(1,'↓ 등잔을 낮춰 약도를 비추세요.');
  return toward(1,s.ready?'한 번 더 사용해 어제의 나에게 동작을 맡기세요.':s.step===0?'손잡이를 당기세요.':'판을 눌러 답신을 보내세요.');
 }
 if(!s.safe){
  if(s.step===0)return toward(2,'사용 키로 돌을 단단히 밟아 고정하세요.');
  if(s.step===1)return toward(2,!s.path?look(e,2,'↑ 창틀 끈에 손을 뻗으세요.','↓ 고삐 아래 고임목을 찾으세요.','↑ 또는 ↓ 길을 고르세요.'):s.path===1?'창틀의 끈을 매세요.':'고임목을 끼우세요.');
  return toward(3,'↓ 맞은편 불빛을 남쪽으로 돌리세요.');
 }
 return toward(4,['걸쇠를 내려 물길을 열어 두세요.','접은 봉투를 건너편에 꽂으세요.','남쪽 문을 여세요.'][s.step]);
}
function crossAct(s,a,e){
 const k=s.step;
 if(a==='right'||a==='left'){
  if(a==='right'&&k===3&&s.at===3)return bad('저 애가 먼저 건너야 해. 여기서 문을 잡자.');
  if(a==='right'&&k!==3){
   if(s.at===1&&!s.held)return bad(s.ready?'내가 손을 놓으면 원래대로 돌아간다. 한 번 더 눌러 아이에게 맡기자.':'발을 뗄 길이 없다. 바로 여기서 어제의 나를 불러야 한다.');
   if(s.at===(k===2?3:2)&&!s.safe)return bad(['돌이 흔들린다. 발밑을 단단히 눌러야 한다.','끈도 고임목도 헐겁다. 하나는 고정해야겠다.','길이 보이지 않는다. 불빛을 남쪽으로 돌리자.'][k]);
  }
  s.at=clamp(s.at+(a==='left'?-1:1),0,4);
  if(s.at===0&&!s.held)s.ready=false;
  return msg(s.at===0?whispers(s,e):pointName(s,e,s.at)+' 앞에 섰다.');
 }
 if(k===3){
  if(a!=='use')return msg('아이의 손이 닿지 않는 쪽은 내가 받쳐야겠다.');
  if(s.at===2){s.at=1;return bad('기억을 덮어쓰려니 아이의 손이 미끄러졌다. 저쪽 문을 내가 잡자.')}
  if(s.at===3){s.passed=true;return win('아이가 먼저 건너 안에서 문을 받쳤다. 작은 손이 내 손등에 포개진다.')}
  return msg('저 애 혼자서는 끝까지 버틸 수 없어. 오른쪽으로 가자.');
 }
 if(s.at===0)return msg(whispers(s,e));
 if(s.at===1){
  if(s.held)return msg('어제의 내가 잘 버티고 있다. 나는 오른쪽으로 가자.');
  if(k===1&&!s.ready&&a!=='down')return bad('등잔이 너무 높다. 아래로 내려 빛을 모으자.');
  if(!s.ready&&(a==='use'||k===1&&a==='down')){
   s.ready=true;return yes(['손잡이를 당겼다. 한 번 더 누르면 이 손을 맡길 수 있다.','봉투가 펼쳐졌다. 등잔을 받아 줄 손이 필요하다.','빈칸에 빛이 번진다. 이 자리에서 계속 답신을 보내야 한다.'][k]);
  }
  if(a==='use'&&s.ready){
   s.held=true;return yes([memoir[e.job]||'이제 건널 수 있어.','아이가 낮게 든 불빛이 갈림길까지 닿는다.','아이가 답신을 맡았다. 나는 맞은편 등불로 가자.'][k]);
  }
 }
 if(k===0&&s.at===2&&a==='use'){s.safe=true;return yes('물밑에서 돌이 맞물렸다. 오른쪽 끝의 걸쇠를 채우자.')}
 if(k===1&&s.at===2){
  if(a==='up'||a==='down'){s.path=a==='up'?1:2;s.safe=false;return msg(s.path===1?'위쪽 창틀에서 끈이 내려온다.':'아래에 마차를 받치던 나무토막이 걸려 있다.')}
  if(!s.path)return msg('어느 쪽으로 갈까. ↑ 창틀의 끈 또는 ↓ 고삐 밑 고임목.');
  if(a==='use'){s.safe=true;return yes(s.path===1?'창틀에 끈을 단단히 묶었다. 오른쪽 고개로 길이 이어진다.':'고임목을 끼우니 아래쪽에 지름길이 드러났다.')}
 }
 if(k===2&&s.at===3){
  if(a==='down'){s.safe=true;return yes('불빛이 남쪽 문에 닿자 뒤에서 답신이 돌아온다.')}
  s.safe=false;return bad('위로 돌리면 빛이 흩어진다. 남쪽 표식 아래로 내려 보자.');
 }
 if(s.at===4&&a==='use'&&s.safe&&s.held){
  if(k===1)s.route=s.path;
  s.step++;s.at=0;s.ready=s.held=s.safe=false;s.path=0;
  return yes(['걸쇠가 잠겼다. 손을 놓아도 물길이 열려 있다.','펼친 봉투 뒷면에 희미하게 답신이 비친다.','문을 열자 저 아이가 혼자 안쪽 문을 버티고 있었다.'][k]);
 }
 return msg(crossHint(s,e));
}
function crossClick(s,x,y){
 const pick=stops.reduce((a,v,i)=>Math.abs(v-x)<Math.abs(stops[a]-x)?i:a,0);
 if(pick!==s.at)return advance(s,pick);
 if(s.step===1&&s.at===1&&!s.ready||s.step===2&&s.at===3)return 'down';
 if(s.step===1&&s.at===2&&!s.path)return y<196?'up':'down';
 return 'use';
}

function tile(g,x,y,w,live=true){
 const seam=live?'#e4c077':'#768e9a';
 rect(g,x+10,y+15,w-20,14,'#151c30');
 rect(g,x+6,y+7,w-12,14,'#36465b');rect(g,x,y,w,11,'#191d2e');
 rect(g,x+3,y+2,w-6,6,seam);rect(g,x+4,y+8,w-8,7,live?'#785845':'#425469');
 for(let k=4;k<w-7;k+=19){
  rect(g,x+k,y+12,k%13+4,4,live?'#997151':'#637485');rect(g,x+k,y+2,k%17+1,2,ivory);
  rect(g,x+k+6,y+16,k%5+4,5,'#283040');
 }
}
function lamp(g,x,y,on,t){
 const c=on?wheat:'#56788a';
 rect(g,x-4,y,9,52,'#543f32');rect(g,x-2,y,3,52,'#f2b672');
 rect(g,x-12,y-15,25,31,ink);rect(g,x-9,y-12,19,25,c);
 for(let i=0;i<5;i++)rect(g,x-15+i*3,y-16-i*3,31-i*6,3,i%2?'#a96930':'#f3c678');
 if(on){glow(g,x,y,63,'#ffd447a3');rect(g,x-5,y-6+Math.round(Math.sin(t*5)),10,16,ivory)}
}
function bridgeHeight(s,i){
 return s.step===1&&i===3&&s.path?s.path===1?210:300:s.step===0&&i===2&&!s.held?320:266;
}
function crossDraw(g,s,e){
 const k=s.step,t=e.time,prev=e.prev||s;
 const y=i=>tween(bridgeHeight(prev,i),bridgeHeight(s,i),e);
 const active=s.held||k===3;
 rect(g,0,0,960,45,'#101b29d6');e.label(whispers(s,e),480,23,ivory,18);
 // Shifting water, clamped to the current water gate's checkpoint.
 const level=tween(prev.held||prev.step?318:284,active||k?318:284,e,.6);
 for(let r=0;r<5;r++)rect(g,0,level+5*r,960,33,['#6cd8da88','#41669a9a','#2b5178ab','#19344fd9','#112439ee'][r]);
 for(let i=0;i<60;i++){
  const x=(i*167+t*(13+i%5*4))%980-15;
  rect(g,x,level+i%8*5,i%3*10+6,2,i%3?'#c6f8ff70':'#94f3ffb0');
 }
 const doorX=tween(prev.passed?851:723,s.passed?851:723,e,.62);
 if(k===3){
  const raise=tween(prev.passed?80:0,s.passed?80:0,e,.6);
  for(let x of [616,759]){
   rect(g,x,72,39,195,ink);rect(g,x+5,76,28,189,'#805548');rect(g,x+9,79,5,175,'#f0c37c');
   for(let v=0;v<3;v++)plank(g,x-6,230+v*10,50,13);
  }
  glow(g,708,185,151,'#ffffb5dd');
  g.save();g.beginPath();g.rect(650,80,119,110);g.clip();
  for(let i=0;i<10;i++)plank(g,651,72+i*10-raise,116,14);
  rect(g,685,141-raise,43,23,ink);rect(g,694,145-raise,25,8,wheat);
  g.restore();plank(g,605,67,207,23);
  // The cups rest on the *other* side of the door, outside the crossing.
  if(e.keepsake){
   for(const x of [541,590]){rect(g,x,212,7,54,ink);rect(g,x+1,212,3,54,'#bc8550')}
   plank(g,532,203,74,14);cup(g,551,203,false,t);cup(g,584,203,true,t);
  }
  for(let i=0;i<8;i++){
   const a=i*.9,r=12+Math.sin(t*2+i)*8;
   rect(g,707+Math.cos(a)*r,187+Math.sin(a)*r*2,4,4,'#ffdf947a');
  }
 }
 if(k===1){
  for(const [v,a] of [[210,1],[300,2]]){
   if(s.path!==a)g.globalAlpha=.47;
   line(g,514,266,580,v,'#c99a6b');line(g,754,v,810,266,'#c99a6b');
   tile(g,578,v,176,s.safe);g.globalAlpha=1;
   if(!s.path)e.label(a===1?'↑  창틀 끈':'↓  고임목',662,v-26,ivory,17);
  }
 }
 for(let i=0;i<5;i++){
  if(k===1&&i===3)continue;
  if(k===0&&i===2){tile(g,402,y(2),135,s.safe);continue}
  tile(g,stops[i]-97,y(i),195,true);
 }
 if(!k){
  rect(g,207,172,16,94,ink);rect(g,210,173,10,92,'#ca7947');
  for(const y of [171,224,243])plank(g,197,y,34,14);
  line(g,213,190,270,s.ready?226:158,ink,9);line(g,214,191,270,s.ready?227:159,wheat,5);
  rect(g,208,183,15,15,ink);rect(g,211,186,9,9,wheat);
  rect(g,264,s.ready?220:152,16,14,ink);rect(g,266,s.ready?222:154,12,8,'#cd5b40');
  for(let i=0;i<6;i++)rect(g,766+i*8,186,5,79,'#c1a17b');
  plank(g,757,202,73,15);plank(g,811,213,38,14);
 }
 if(k===1){
  const drop=tween(prev.ready?212:153,s.ready?212:153,e);
  line(g,193,97,193,drop-22,'#ad7c4d',4);plank(g,161,93,72,14);
  lamp(g,197,drop,s.ready,t);
  for(let j=0;j<3;j++){
   const x=635+j*20;
   line(g,x,209,x+6,225,'#d0a779');line(g,x+6,225,x+10,209,'#805835');
  }
  for(let j=0;j<6;j++)rect(g,590,294-j*5,31-j*5,5,j%2?'#dc9e61':'#ab6d4e');
 }
 if(k===2){
  lamp(g,207,213,s.ready,t);lamp(g,601,213,s.held,t);
  if(s.held){
   line(g,209,212,599,212,'#fff3b680');
   for(let i=0;i<7;i++)rect(g,226+(t*120+i*56)%370,210,10,7,wheat);
   line(g,601,212,790,s.safe?265:107,wheat,4);
  }
  e.label('南  남쪽',808,303,leaf,17);
 }
 if(s.held){
  const c=e.job==='warrior'?wheat:e.job==='fighter'?'#ffbca1':ice;
  if(e.job==='archer'){line(g,320,160,520,248,c,2);line(g,330,241,515,168,c,2)}
  if(e.job==='mage')for(let i=0;i<54;i++)rect(g,290+i*7,271+Math.sin(i*.21)*8,4,2,c);
  if(e.job==='fighter')for(let i=0;i<2;i++)glow(g,333+134*i,260,40+18*Math.sin(t*7),c+'aa');
  if(e.job==='warrior')for(let i=0;i<3;i++)rect(g,400+i*7,266+i*5,137-i*14,3,c);
 }
 for(let i=0;i<4;i++){
  const x=k===3?623:270;
  rect(g,x+i*9-16,258-(i%2)*5,5,8,active?ice:'#e3d8b67a');
 }
 if(active){
  const x=k===3?doorX:326;
  glow(g,x,208,75,'#45dced5a');
  e.actor(x,266,k===3&&!s.passed?1:-1,s.passed&&x!==830?x:0,.67,true);
  e.label('어제의 나',x,149,ice,17);
 }
 const x=tween(prev.step===k?stops[prev.at]:stops[s.at],s.passed?745:stops[s.at],e,.38);
 const floor=tween(bridgeHeight(prev,prev.at),bridgeHeight(s,s.at),e,.38);
 const walking=x!==(s.passed?745:stops[s.at]);
 e.actor(x,floor,e.action==='left'?-1:1,walking?x:0,.84);
 e.label('지금의 나',x,floor-148,wheat,17);
 if(!s.passed)chevron(g,x,floor-133,t,wheat);
 else for(let i=0;i<17;i++){
  const a=i*2.4,r=(20+i*3)*Math.min(1,e.elapsed*2);
  rect(g,765+r*Math.cos(a),164+r*Math.sin(a)+Math.round(6*Math.sin(t*2+i)),7,4,i%2?ivory:leaf);
 }
 rect(g,0,335,960,41,'#0e2033f2');
 for(let i=0;i<5;i++){
  const on=s.at===i;
  if(on){rect(g,stops[i]-80,339,160,33,wheat);rect(g,stops[i]-78,341,156,29,'#643e2a')}
  e.label(pointName(s,e,i),stops[i],356,on?ivory:active&&i===1?ice:'#d5e4db',18);
 }
}
register(5,{
 title:'어제의 내가 잡은 손',
 intro:['발소리가 하나 더 들리는구나.','@걸음을 늦춰도 따라와요. ……저렇게 뛰다가 저기서 넘어졌었는데.','잡아 줄까?','@*잠깐만요. 저 애한테 제가 부탁할 게 있어요.'],
 outro:['@손, 안 놓을게. 네가 다 지나갈 때까지.','#저 아이도 자라면 또 여기까지 와야 할 텐데.','@*그땐 여기서 길을 알려 줄 사람이 한 명 더 있겠죠.'],
 goals:['안개의 갈림길','봉투 속 길','불빛이 돌아온다','한 걸음'],
 initial:()=>({step:0,at:0,held:false,safe:false,path:0,ready:false,passed:false}),
 help:s=>['← → 이동 · 손잡이를 당겨 기억을 맡기고 돌을 밟은 뒤 걸쇠 채우기','등잔을 ↓ 낮춰 맡기고 갈림길에서 ↑ 끈 또는 ↓ 고임목으로 길 잇기','답신을 보낸 자리를 맡기고 맞은편 등불을 ↓ 남쪽으로 돌려 문 열기','← → 이동 · 이번에는 아이가 먼저 문을 지나도록 도와주기'][s.step],
 hint:crossHint,act:crossAct,click:crossClick,draw:crossDraw
});
})();

