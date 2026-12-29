'use strict';
(()=>{
 // A workshop, a shore exercise, and a night shift. These scenes own only
 // their small JSON state. The host handles dialogue, undo and saving.
 const ink='#182031',cream='#fff3d0',gold='#ffda79',mint='#89f4d4',rust='#e67450',navy='#203951',fog='#bed4df';
 const {round,abs,sin,cos,PI}=Math;
 const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))};
 function line(g,x,y,u,v,c,w=3){
  const n=Math.max(1,Math.ceil(Math.max(abs(x-u),abs(y-v))/w));
  for(let i=0;i<=n;i++)box(g,x+(u-x)*i/n-w/2,y+(v-y)*i/n-w/2,w,w,c);
 }
 function tile(g,x,y,w,h,c=navy,edge='#57767d'){
  box(g,x,y+4,w,h-8,ink);box(g,x+4,y,w-8,h,ink);
  box(g,x+3,y+4,w-6,h-8,edge);box(g,x+6,y+3,w-12,h-6,edge);
  box(g,x+5,y+6,w-10,h-12,c);
 }
 function gem(g,x,y,c,r=7){
  for(let k=-r;k<=r;k+=2){const a=r-abs(k);box(g,x-a,y+k,2*a+2,2,c)}
  box(g,x-1,y-3,3,5,cream);
 }
 function spark(g,x,y,c,n=6){
  box(g,x-1,y-n,3,2*n+1,c);box(g,x-n,y-1,2*n+1,3,c);box(g,x-2,y-2,5,5,cream);
 }
 function face(g,e,x,y,w,h,label,command,on=false){
  tile(g,x-w/2,y-h/2,w,h,on?'#184b48':navy,on?gold:'#6e939b');
  e.label(label,x,y,on?gold:cream,17);
  return command;
 }
 const note=(note,fx='move')=>({note,fx}),bad=t=>note(t,'bad');
 function finish(s,next,lines){
  const text=lines[s.step];
  if(s.step===2){s.done=true;return {won:true,note:text,fx:'chime'}}
  Object.assign(s,next(s.step+1));return note(text,'good');
 }
 const glyph={up:'↑',down:'↓',left:'←',right:'→'};
 const icon=(paint)=>(g,t=0)=>{g.save();g.imageSmoothingEnabled=false;paint(g,t);g.restore()};
 function rim(g,x,y,w,c){
  box(g,x-w,y-3,w*2,9,ink);box(g,x-w+3,y,w*2-6,4,c);
  box(g,x-w+7,y,9,3,cream);
 }
 function vase(g,t){
  const a=round(sin(t*2)*2);
  for(let i=-1;i<=1;i++){
   const x=51+i*21+a,y=13+abs(i)*9;
   line(g,52,45,x,y,'#224439',5);line(g,52,45,x,y,'#a2d054',2);
   for(const [u,v] of [[0,6],[-6,0],[6,0],[0,-6]]){
    box(g,x+u-6,y+v-5,12,11,'#673132');box(g,x+u-4,y+v-3,8,7,i?'#ff8c61':'#ffeec2');
   }
   gem(g,x,y,gold,4);
  }
  for(const k of [-1,1]){
   const x=k<0?6:68;
   for(const [c,w] of [[ink,12],['#ba573d',7],[gold,3]])
    for(const a of [[29,4,8,0],[8,0,2,9],[2,9,8,20],[8,20,23,27]])line(g,x+a[0],46+a[1],x+a[2],46+a[3],c,w);
  }
  const widths=[15,12,12,18,23,28,30,30,28,25,21,16,18];
  widths.forEach((w,i)=>{
   const y=36+i*5,c=i<3?'#df865b':i<8?'#108986':'#14656a';
   box(g,52-w,y,2*w,6,ink);box(g,55-w,y,2*w-6,5,c);
   box(g,57-w,y,5,5,i<3?gold:'#68e3ba');box(g,44+w,y,5,5,i<3?'#914332':'#0c424f');
  });
  rim(g,52,35,20,gold);rim(g,52,52,19,gold);rim(g,52,94,21,gold);
  for(let i=-1;i<=1;i++)gem(g,52+14*i,71,i?gold:cream,i?4:8);
 }
 const kilnIcon=icon(vase);
 // At each seam one width of clay moves from one band to its neighbour.
 // No clay can be added or discarded, and every transfer is reversible.
 const shapes=[
  [[2,4,2],[3,2,3]],[[5,2,5],[4,5,3]],[[3,3,2],[2,2,4]]
 ];
 const freshClay=step=>({step,band:0,row:shapes[step][0].slice(),done:false});
 function flow(s){
  let diff=0;
  const moves=[];
  for(let i=0;i<2;i++){
   diff+=s.row[i]-shapes[s.step][1][i];
   if(diff>0&&s.row[i]>1&&s.row[i+1]<5)moves.push({i,key:'left'});
   if(diff<0&&s.row[i+1]>1&&s.row[i]<5)moves.push({i,key:'right'});
  }
  return moves.find(m=>m.i===s.band)||moves[0];
 }
 function potteryHint(s,e){
  const m=flow(s);
  if(!m)return e.key+' · 흙이 본에 꼭 맞아요. 봄이에게 넘겨주세요.';
  if(m.i!==s.band)return (m.i?'↑ 위':'↓ 아래')+'쪽 이음새로 손을 옮겨요.';
  return m.key==='left'?'← 아래를 눌러 흙을 위로 한 칸 올리세요.':'→ 위를 눌러 흙을 아래로 한 칸 내리세요.';
 }
 const kiln={
  title:'세 번 떨어진 손잡이',goals:['굽 세우기','배 부풀리기','꽃병 입 벌리기'],
  initial:()=>freshClay(0),start:'금색 본에 폭을 맞춰요. 흙을 누르면 옆으로 밀려나요.',
  help:(s,e)=>flow(s)?'↑ ↓ 이음새 선택   ← 흙을 위로   → 흙을 아래로   ·   점선에 맞추세요.':potteryHint(s,e),
  hint:potteryHint,
  act(s,k,e){
   if(s.done)return;
   if(k==='use')return flow(s)?bad(potteryHint(s,e)):finish(s,freshClay,[
    '굽이 반듯해요. 자, 두 손으로 감쌀 만큼 배를 불려 볼까요?',
    '여기 달면 손잡이가 잎사귀처럼 보이겠어요. 이제 꽃 들어갈 자리만 남았어요.',
    '봄이가 작은 손잡이에 고운 끈을 꿰어 꽃병에 달았어요.'
   ]);
   if(k==='up'||k==='down'){s.band=k==='up'?1:0;return note(e.advised?potteryHint(s,e):'손가락에 물을 살짝 묻혔어요.')}
   if(k!=='left'&&k!=='right')return;
   const i=s.band+(k==='left'?0:1),j=s.band*2+1-i;
   if(s.row[i]===1||s.row[j]===5)return bad('더 밀면 흙이 찢어져요. '+potteryHint(s,e));
   s.row[i]--;s.row[j]++;
   return !flow(s)?note('점선이 모두 초록빛이에요. '+e.key+'로 마무리해요.','good'):
    note(e.advised?potteryHint(s,e):k==='left'?'아래에서 밀어 올렸어요.':'위에서 눌러 내렸어요.');
  },
  click(s,x,y){
   if(x>679&&x<927){
    if(y>282&&y<342)return 'use';
    if(y>63&&y<156)return 'up';
    if(y>=156&&y<209)return 'down';
    if(y>=209&&y<=276)return x<803?'left':'right';
   }
   if(x>=310&&x<650&&y>35&&y<300)return y<247-72*s.step?'up':'down';
  },
  draw(g,s,e){
   const x=460,b=288,h=24,base=b-s.step*3*h,a=flow(s);
   tile(g,18,18,231,60,'#462e33','#ae7756');
   e.label('봄이의 물레',134,48,gold,19);
   box(g,0,281,665,95,'#321d25');
   for(let j=0;j<5;j++){
    box(g,0,282+19*j,663,16,j%2?'#8a4e35':'#76432e');
    box(g,0,282+19*j,663,3,'#bb7951');
    for(let i=0;i<5;i++){
     const z=i*150+68*(j%2);box(g,z,282+19*j,3,17,ink);
     box(g,z+9,288+19*j,4,4,'#472633');box(g,z+26,290+19*j,57,2,'#60352a');
    }
   }
   box(g,97,282,92,8,'#45212a');box(g,115,279,54,12,'#47212a');
   e.actor(142,286,1,0,.97);
   tile(g,41,306,188,48);
   e.label(s.done?'꽃병 완성':kiln.goals[s.step],135,330,mint,17);
   for(let i=0;i<3;i++)gem(g,99+38*i,106,i<s.step||s.done?gold:i===s.step?mint:ink,9);
   for(const [dy,w,c] of [[41,132,ink],[35,123,'#915639'],[15,76,'#683832'],[5,168,'#673c32'],[0,177,'#d3a267']]){
    box(g,x-w,b+dy,2*w,16,c);box(g,x-w,b+dy,2*w,4,'#f0c48a');
   }
   for(let j=0;j<6;j++)box(g,x-163+((j*57+e.time*88)%326),b+6,11,5,'#87512f');
   for(let i=0;i<=s.step;i++){
    const row=i===s.step?s.row:shapes[i][1],target=shapes[i][1];
    row.forEach((n,k)=>{
     const y=b-(3*i+k+1)*h,w=26+16*n,d=26+16*target[k],coat=i<s.step||s.done;
     box(g,x-w-4,y,2*w+8,h,ink);
     box(g,x-w,y+1,2*w,h-1,coat?'#116361':'#a1503d');
     box(g,x-w+4,y+1,2*w-29,h-4,coat?'#269c87':'#e28c60');
     box(g,x-w+14,y+2,11,h-7,coat?'#7fdab1':'#ffc486');
     box(g,x-w+4+(e.time*78%(2*w-45)),y+4,19,4,coat?mint:'#ffcf9f');
     if(!coat){
      for(const z of [-1,1]){
       for(let l=0;l<3;l++)box(g,x+z*d-2,y+1+l*8,5,5,n===target[k]?mint:gold);
      }
      e.label(n+' / '+target[k],x,y+12,n===target[k]?mint:cream,16);
     }
    });
   }
   if(!s.done){
    const y=base-24*(1+s.band);
    for(const z of [-1,1]){
     const end=x+z*(35+16*Math.min(s.row[s.band],s.row[s.band+1]));
     line(g,x+z*152,y,end,y,'#532e32',12);line(g,x+z*152,y-2,end,y-2,'#fbb97f',7);
     gem(g,x+z*158,y,gold,9);
    }
   }else{
    for(const z of [-1,1]){
     line(g,x+z*46,145,x+z*121,125,gold,9);line(g,x+z*121,125,x+z*84,189,gold,9);
    }
    for(let k=-1;k<=1;k++){
     const u=x+k*52;line(g,x,69,u,24+abs(k)*10,'#9cd963',5);spark(g,u,24+abs(k)*10,gold,13);
    }
    rim(g,x,70,88,gold);
   }
   tile(g,680,24,247,324,'#372737','#bc855e');
   e.label('현재 폭 / 본의 폭',803,55,cream,17);
   face(g,e,803,116,212,53,'↑ 위 이음새','up',s.band===1);
   face(g,e,803,179,212,53,'↓ 아래 이음새','down',s.band===0);
   face(g,e,748,243,103,52,'← 올리기');face(g,e,858,243,103,52,'내리기 →');
   face(g,e,803,310,212,51,s.done?'꽃병 완성':e.key+' · 넘겨주기','use',!a);
  }
 };
 window.LeafHearth.register('emberstep',{
  intro:[
   '잠깐만요. 주먹 좀 쥐어 보세요. 이 안에 몇 개나 들어갈까요?',
   '@손잡이네요. 하나, 둘… 세 개 다 들어가요.',
   '동생이 찻잔에 붙였다 떨어뜨린 걸 제가 몰래 주워 뒀거든요.',
   '@그 애가 자꾸 이쪽을 보는데요. 몰래 주우신 거 맞아요?',
   '세상에. 꽃까지 꺾어 왔네. 저걸 손잡이 구멍에 꽂겠대요.',
   '@그럼 꽃병 하나 빚을까요? 손잡이는 끈으로 달아 주고요.',
   '좋아요. 제가 물레를 돌릴게요. 손을 이렇게 포개 봐요.',
   '@잠깐만요. 저도 모르게 또 주먹을 쥐었어요.'
  ],
  ask:'봄이와 함께 세 손잡이를 어디에 달지 정해 볼까?',accept:'손을 펴고 꽃병을 빚는다',
  brief:['제가 빚는 동안 손잡이에 끈을 좀 꿰어 주세요.','@풀리지 않게 두 번 묶었어요. 이제 달아 볼까요?'],
  ending:[
   '이 두 개는 양옆에 달고… 마지막 하나는 어디 달까요?',
   '@여기, 가운데에 매달면 꽃이 바닥까지 안 빠지겠는데요.',
   '그럼 얘가 고개를 숙이지 않아도 꽃이 보이겠네요.',
   '@어, 덜 마른 데 엄지손가락 자국이 남았어요. 지워 드릴까요?',
   '잠깐. 옆에 동생이 하나 더 찍었잖아요. 제 자리도 남겨 주세요.',
   '@셋 다 다르네요. 제 것만 움푹 들어갔어요.',
   '다음엔 손에 힘을 덜 주시겠죠? 자, 이제 이 잔을 한번 들어 봐요.'
  ],
  token:'손잡이 꽃병',after:[
   '꽃병 들여다보러 오셨어요? 저어기 가운데 손잡이, 잘 보세요.',
   '@꽃 대신 쪽지가 꽂혔는데요. “오늘은 차 두 잔.”',
   '매일 아침 동생이 정해 줘요. 오늘은 손님이 올 줄 알았나 봐요.',
   '@꽃병에다 제 몫도 예약해 뒀구나.'
  ],scene:kiln,icon:kilnIcon
 });
 function fish(g,t){
  const bob=round(sin(t*3)*2);
  for(const k of [-1,1]){
   for(let i=0;i<10;i++){
    box(g,6+i*3,50+k*(22-i+round(i*bob/8)),4,17,ink);
    box(g,8+i*3,54+k*(22-i+round(i*bob/8)),3,10,i%3?rust:gold);
   }
  }
  line(g,32,45,50,18,ink,9);line(g,50,18,65,39,ink,9);
  line(g,32,45,50,18,gold,4);line(g,50,18,65,39,gold,4);
  for(let i=-7;i<=7;i++){
   const w=round(35-0.56*i*i),y=54+i*3;
   box(g,60-w,y,w*2,4,ink);box(g,63-w,y,w*2-6,3,i<0?'#127280':i<4?'#49c7be':gold);
  }
  for(let i=0;i<5;i++)box(g,65-i,39+i*6,4,3,cream);
  gem(g,78,48,cream,6);box(g,78,46,5,6,ink);
  for(let i=0;i<6;i++){
   box(g,38+i*3,61-i*2,4,16,ink);box(g,39+i*3,63-i*2,3,11,i%2?gold:rust);
  }
  rim(g,27,52,9,gold);
 }
 const seaIcon=icon(fish);
 const wind=[0,-6,4],ports=[[557,0],[507,296],[648,398]],drop=275;
 const newCast=step=>({step,power:[2,5,3][step],lift:[2,3,5][step],caught:false,done:false});
 function path(s){
  const vx=30+5*s.power+wind[s.step],span=5+s.lift;
  const [x,gate]=ports[s.step],end=117+vx*span;
  const at=u=>drop-5*u*(span-u);
  const z=(gate-117)/vx,mid=s.step===1?151:176;
  const clean=!gate||z<span&&abs(at(z)-mid)<22;
  return {x,gate,end,mid,clean,ok:clean&&abs(end-x)<=34,point:f=>[117+vx*span*f,at(span*f)]};
 }
 const landing=(s,e)=>e.key+(s.step===2?' · 수련 마치기':' · 다음 거리로');
 function fishHint(s,e){
  if(s.caught)return landing(s,e);
  if(path(s).ok)return e.key+' · 손을 펴고 날치를 날리세요.';
  const [p,h]=[[5,3],[3,5],[5,4]][s.step];
  if(h!==s.lift)return (h>s.lift?'↑ 높이기':'↓ 낮추기')+' · 높이를 '+h+'에 맞춰 보세요.';
  return (p>s.power?'→ 세게':'← 가볍게')+' · 힘을 '+p+'에 맞춰 보세요.';
 }
 const throwGame={
  title:'날치가 돌아오는 날',goals:['받는 손','맞바람','등 뒤의 바람'],initial:()=>newCast(0),
  start:'점선 끝이 금빛 뜰채 안에 오면 던지세요. 나무 고리가 보이면 그 사이로!',
  help:(s,e)=>s.caught?landing(s,e):'← → 던지는 힘   ↑ ↓ 높이   '+e.key+' 던지기   ·   무간의 뜰채에 넣어 보세요.',
  hint:fishHint,
  act(s,k,e){
   if(s.done)return;
   if(s.caught)return k==='use'?finish(s,newCast,['이번엔 바람을 거슬러 내게 보내 보거라.','좋다. 이번엔 바람이 등 뒤에서 밀어 줄 거야.','됐다!']):note(landing(s,e));
   if(k==='use'){
    const a=path(s);
    if(!a.ok)return bad(!a.clean?'고리에 걸렸어요. '+fishHint(s,e):a.end<a.x?'짧았어요. 힘이나 높이를 올려 보세요.':'너무 멀리 날아갔어요. 조금 줄여 볼까요?');
    s.caught=true;
    if(s.step===2){s.done=true;return {won:true,note:'무간이 한 손으로 날치를 받아 냈어요!',fx:'chime'}}
    return note('받았다! '+landing(s,e),'good');
   }
   if(!glyph[k])return;
   const field=k==='left'||k==='right'?'power':'lift';
   const value=s[field]+(k==='left'||k==='down'?-1:1);
   if(value<1||value>6)return bad('여기가 끝이에요. '+fishHint(s,e));
   s[field]=value;
   return note(e.advised?fishHint(s,e):path(s).ok?'무간이 뜰채를 활짝 폈어요.':'하얀 점을 따라 날아가요.');
  },
  click(s,x,y){
   if(y>310&&y<370&&x>43&&x<650)return ['left','right','down','up'][Math.floor((x-43)/152)];
   if(y>310&&x>662||y<310)return 'use';
  },
  draw(g,s,e){
   const a=path(s),t=e.time;
   for(let i=0;i<3;i++){
    box(g,0,250+i*16,960,18,['#19465b','#286575','#348898'][i]);
    for(let k=0;k<20;k++)box(g,(k*63+t*17*(i+1))%993-36,251+i*16+sin(t+k)*3,30,3,i===2?mint:'#69bbce');
   }
   for(const x of [52,a.x-66]){
    box(g,x+11,278,12,25,'#573134');box(g,x+108,278,12,25,'#573134');
    box(g,x,275,132,14,ink);box(g,x+2,275,128,6,'#dc9964');
   }
   e.actor(104,275,1,0,.72);
   if(a.gate){
    for(const k of [-1,1]){
     const y=a.mid+k*33;
     box(g,a.gate-7,k<0?56:y,14,k<0?y-56:250-y,'#59333a');
     box(g,a.gate-4,k<0?56:y,5,k<0?y-56:250-y,'#d8804d');
     rim(g,a.gate,y,16,gold);
    }
   }
   for(let i=0;i<=30;i++){
    const [x,y]=a.point(i/30);
    box(g,x-2,y-2,5,5,ink);box(g,x-1,y-1,3,3,a.ok?mint:cream);
   }
   for(let i=0;i<=8;i++)line(g,a.x-40+i*10,275,a.x-14+i*3,296,i%2?gold:cream,2);
   rim(g,a.x,271,46,gold);
   const shot=e.action==='use'&&!e.prev?.caught,progress=shot?Math.min(1,e.elapsed*1.55):s.caught?1:0;
   const [x,y]=a.point(progress);
   if(s.caught||progress<1){
    g.save();g.translate(x-19,y-28);g.scale(.4,.4);seaIcon(g,t);g.restore();
   }
   if(s.caught&&progress===1)spark(g,a.x,234,gold,12);
   tile(g,26,12,280,43);e.label(['바람이 멎은 틈','← 맞바람','등바람 →'][s.step],166,34,mint,18);
   tile(g,633,12,303,43);e.label('힘  '+s.power+' / 6      높이  '+s.lift+' / 6',786,34,cream,17);
   face(g,e,a.x,84,131,41,s.caught?'잡았다!':'무간의 뜰채',null,s.caught);
   ['← 가볍게','세게 →','↓ 낮게','높게 ↑'].forEach((v,i)=>face(g,e,119+152*i,340,144,53,v));
   face(g,e,797,340,264,53,s.done?'수련 끝':s.caught?landing(s,e):e.key+' · 던지기',null,a.ok);
  }
 };
 window.LeafHearth.register('tidebreak',{
  intro:[
   '가기 전에 나랑 한 번만 겨뤄 주겠느냐?',
   '@지금요? 간신히 주먹을 내리셨는데요.',
   '주먹은 안 쓴다. 한 손은 뒷짐을 지고, 남은 손으로 이걸 받아 봐라.',
   '@앗, 물고기! …안에 콩이 들었잖아요.',
   '첫날엔 이걸 주고받는다. 서툰 놈은 던지는 족족 바다로 빠뜨리지.',
   '@그런데 왜 문 위에 매달아 두셨어요?',
   '던지는 건 내가 가르쳐도 되겠는데, 받아 줄 자신이 없었거든.',
   '@그럼 오늘은 제가 던질게요. 뜰채 하나 빌려 드릴까요?'
  ],
  ask:'무간의 손까지 콩을 채운 날치를 날려 볼까?',accept:'바람을 읽고 날치를 던진다',
  brief:['날치는 내가 던질 테니 뜰채를 잡아 다오.','@하나 받았어요! 이번엔 뜰채를 바꿔 잡고 가까이서 해 봐요.','…어라. 내 손에 들어왔구나.'],
  ending:[
   '참 이상한 일이야. 받아야겠다고 생각하니까 손이 저절로 펴지는구나.',
   '@나중엔 뜰채도 안 쓰셨어요.',
   '예전엔 날치를 양손에 하나씩 쥐고도 받았지. 턱으로 말이다.',
   '@그래서 여기 턱 밑이 다 닳았군요. 천을 덧대 드릴까요?',
   '놔두거라. 그 자리가 잡기 제일 좋단다.',
   '@이제 다시 신입 수련 날에 쓰셔도 되겠어요.'
  ],
  token:'날치 주머니',after:[
   '네가 가고 나서 뜰채가 하나 더 생겼다.',
   '@선생님도 한 번쯤 놓치셨나 봐요?',
   '제자가 날치 대신 내 손을 잡더니 이걸 들려 주더구나.',
   '놓칠 것 같으면 뒤에서 자기가 받아 주겠대.'
  ],scene:throwGame,icon:seaIcon
 });
 const quiltIcon=icon((g,t)=>{
  for(let i=2;i>=0;i--){
   const y=17+i*17;
   tile(g,10-i*2,y,84+i*4,42,i===0?'#345a92':i===1?'#9a3d4d':'#21615e',gold);
   for(let j=0;j<7;j++)box(g,18+j*10,y+33,6,2,cream);
  }
  for(let i=0;i<3;i++)spark(g,29+23*i,36,i===1?gold:cream,6+round(2*sin(t*3+i)));
  box(g,68,58,12,32,'#db7547');box(g,72,58,4,32,gold);
  gem(g,74,67,gold,8);
 });
 // Sew a continuous thread. Each join is used once. Lifting one stitch
 // walks the same route backwards, even after closing and reopening.
 const seams=[
  [11,12,13,23,22,21,11],
  [10,11,12,2,3,13,12,22,21,11],
  [20,21,11,12,22,23,13,12,2,3,13,14,24,23]
 ];
 const dirs={left:-1,right:1,up:-10,down:10};
 const edge=(a,b)=>Math.min(a,b)*100+Math.max(a,b);
 const boards=seams.map(list=>list.slice(1).map((b,i)=>[list[i],b,edge(list[i],b)]));
 const newThread=step=>({step,trail:[seams[step][0]],done:false});
 function loose(s){
  const used=s.trail.slice(1).map((b,i)=>edge(s.trail[i],b));
  return boards[s.step].filter(v=>!used.includes(v[2]));
 }
 function stitch(s){
  const a=s.trail.at(-1),free=loose(s);
  if(!free.length)return 'use';
  for(const k of Object.keys(dirs)){
   const b=a+dirs[k],id=edge(a,b);
   if(!free.some(v=>v[2]===id))continue;
   const rest=free.filter(v=>v[2]!==id),reach=new Set([b]);
   for(const p of reach)for(const [u,v] of rest)if(p===u||p===v)reach.add(u===p?v:u);
   if(rest.every(([u])=>reach.has(u)))return k;
  }
  return 'undoLast';
 }
 const loc=n=>[326+n%10*120,91+Math.floor(n/10)*93];
 function sewHint(s,e){
  const k=stitch(s);
  if(k==='use')return e.key+' · 실 끝을 매듭지어요.';
  if(k==='undoLast')return e.key+' · 한 땀 풀면 건너뛴 자리를 다시 이을 수 있어요.';
  return glyph[k]+' 이 방향으로 한 땀 더 꿰어 보세요.';
 }
 const quilt={
  title:'발끝까지 닿는 밤',goals:['작은 구멍 메우기','두 자락 잇기','별자리 수놓기'],
  initial:()=>newThread(0),hint:sewHint,
  start:'금빛 바늘에서 시작해 모든 점선을 한 번씩 이으세요. 갈림길에서는 작은 고리부터!',
  help:(s,e)=>loose(s).length?'방향키 또는 다음 단추 클릭   ·   점선을 한 번씩 꿰세요.   '+e.key+' 한 땀 풀기':sewHint(s,e),
  act(s,k,e){
   if(s.done)return;
   const free=loose(s);
   if(k==='use'){
    if(!free.length)return finish(s,newThread,['발가락이 이제 안 빠지겠네요. 조금 더 길게 이어 볼까요?','두 자락이 하나가 됐어요. 여기에 아이가 그린 별을 수놓을게요.','마지막 실을 끊자 강철의 발끝까지 별자리가 이어졌어요.']);
    if(s.trail.length<2)return bad('금빛 바늘에서 옆 단추로 시작하세요.');
    s.trail.pop();return note('실을 한 땀 풀었어요. '+sewHint(s,e));
   }
   if(!dirs[k])return;
   const a=s.trail.at(-1),b=a+dirs[k];
   if(!free.some(v=>v[2]===edge(a,b)))return bad('실을 건너뛰거나 두 번 꿸 수 없어요. '+sewHint(s,e));
   s.trail.push(b);
   return !loose(s).length?note(sewHint(s,e),'good'):note(e.advised||stitch(s)==='undoLast'?sewHint(s,e):'한 땀 꿰었어요.');
  },
  click(s,x,y){
   if(x>=22&&x<=222&&y>=270&&y<=339)return 'use';
   for(const k of Object.keys(dirs)){
    const [u,v]=loc(s.trail.at(-1)+dirs[k]);
    if(abs(x-u)<49&&abs(y-v)<43)return k;
   }
  },
  draw(g,s,e){
   const a=s.trail.at(-1),free=loose(s),board=boards[s.step];
   tile(g,26,28,193,320,'#382b3b','#ad765a');
   e.label('연두의 바느질함',122,64,gold,18);
   g.save();g.translate(69,93);quiltIcon(g,e.time);g.restore();
   e.label((board.length-free.length)+' / '+board.length+' 땀',122,231,mint,19);
   face(g,e,122,303,172,49,e.key+(!free.length?' 매듭':' 한 땀 풀기'),null,!free.length);
   tile(g,242,22,645,332,'#233554','#dda760');
   for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const x=270+i*119,y=47+j*94;
    box(g,x,y,116,91,(i+j)%2?'#315882':'#365071');
    for(let k=0;k<8;k++)box(g,x+4+14*k,y+5,8,2,'#7992aa');
    for(const z of [-1,1])line(g,x+58+z*30,y+20,x+58-z*30,y+70,'#466687',3);
   }
   for(const [a,b,id] of board){
    const [x,y]=loc(a),[u,v]=loc(b);
    line(g,x,y,u,v,ink,8);
    if(free.some(e=>e[2]===id)){
     for(let k=0;k<10;k++)box(g,x+(u-x)*k/10-2,y+(v-y)*k/10-2,5,5,cream);
    }else line(g,x,y,u,v,mint,5);
   }
   for(const n of new Set(seams[s.step])){
    const [x,y]=loc(n);
    gem(g,x,y,ink,18);gem(g,x,y,n===a?gold:s.trail.includes(n)?mint:rust,12);
    if(s.done||n===a)spark(g,x,y,gold,13+round(sin(e.time*4)*3));
    else{box(g,x-5,y-2,3,4,ink);box(g,x+3,y-2,3,4,ink)}
   }
   const [x,y]=loc(a);line(g,x,y,x+24,y-29,ink,7);line(g,x,y,x+24,y-29,cream,3);
   gem(g,x+24,y-29,gold,6);
  }
 };
 window.LeafHearth.register('cinderpit',{
  intro:[
   '어머, 저 양반 좀 봐요. 편지를 코에 얹고 잠들었어요.',
   '@발이 침대 밖으로 한참 나왔네요. 이불을 당겨 드릴까요?',
   '그럼 어깨가 나와요. 지난겨울에도 제가 몇 번을 왔다 갔다 했는지 몰라요.',
   '@저쪽 침대에 접어 둔 천은요?',
   '강철 씨가 첫 시합 때 덮었던 이불이에요. 그때는 이게 넉넉했대요.',
   '@두 장을 이어 붙이죠. 금방 끝나요. 제 도복도 제가 기웠거든요.',
   '어쩐지. 팔꿈치에 실밥이 남아서 펄럭이던데.',
   '@…마지막 매듭만 좀 봐 주세요.'
  ],
  ask:'강철이 밤새 덮을 수 있게 두 이불을 이어 볼까?',accept:'연두와 나란히 바늘을 든다',
  brief:['이쪽 자락을 잡아 주실래요? 제가 맞은편까지 꿰어 갈게요.','@별도 하나 달아 주세요. 아이가 편지에 그렸던 모양으로요.'],
  ending:[
   '이제 어깨도 발끝도 따뜻하겠네요. 실밥은 제가 잘랐어요.',
   '@발가락이 꼼지락거려요. 혹시 깬 건가요?',
   '아뇨. 저건 잠꼬대예요. 어릴 땐 맨발로 마당에서 별을 세다가 잠들었대요.',
   '@그 버릇이 아직 남았나 봐요. 별을 하나씩 짚고 있어요.',
   '낮에 링에 올라갈 땐 다들 저 발부터 쳐다봐요. 어느 쪽으로 찰까 하고.',
   '@지금은 저도 못 보겠어요. 자꾸 웃음이 나서요.',
   '쉿. 이쪽 끝자락은 접어 둡시다. 아직 자리가 남네요.'
  ],
  token:'별자리 이불',after:[
   '이불 찾으러 오셨어요? 오늘은 햇볕에 좀 내놨어요.',
   '@어라, 작은 별이 하나 더 생겼어요. 매듭이 제 것보다 큰데요?',
   '꼬마가 아침에 아빠한테 바느질을 가르쳐 줬어요.',
   '저 큰 매듭이 아빠 거예요. 둘이 실 한 타래를 다 썼다니까요.'
  ],scene:quilt,icon:quiltIcon
 });
})();
