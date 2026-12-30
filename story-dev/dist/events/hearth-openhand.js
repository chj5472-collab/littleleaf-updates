'use strict';
// The report, XP, dialogue cursor and undo stack are owned by Hearth / Episodes.
// All three games freeze between decisions. Nothing depends on colour or timing.
(()=>{
 const cream='#fff4d1',mint='#99f2cd',gold='#ffdb77',ink='#191826',red='#ffab89';
 const {round,abs,min,max,sin}=Math;
 const at=(step=0)=>({step,x:step===1?0:2,found:0,phase:0,open:17,done:false});
 const valid=s=>s&&Number.isInteger(s.step)&&s.step>=0&&s.step<=2&&Number.isInteger(s.x)&&
  s.x>=0&&s.x<=(s.step===1?7:4)&&[0,1].includes(s.found)&&[0,1,2].includes(s.phase)&&
  Number.isInteger(s.open)&&[0,3,4,7,9,10,13,14,17,18,21,22,24,27,28,31].includes(s.open)&&
  typeof s.done==='boolean'&&(!s.done||s.step===2&&s.open===4);
 const view=s=>valid(s)?s:at(Number.isInteger(s?.step)&&s.step>=0&&s.step<3?s.step:0);
 const cell=(step,i)=>step===1?91+98*i:120+180*i;
 const shoes=['남빛','남빛','붉은','붉은','붉은'],bells=[1,2,3,2,1];
 const clue=s=>s.found?'방울 하나에 남빛 신발':'방울 둘에 붉은 신발';
 const aim=s=>s.found?0:3;
 const shade=x=>[0,2,5,7].includes(x),dry=x=>[1,4,6].includes(x);
 const veil=(m,i)=>m^(((7<<i)>>1)&31);
 const seen=(s,i)=>!!(s.open&(1<<i));
 const hit=(note,fx='move')=>({note,fx}),miss=t=>hit(t,'bad');
 function finish(s){
  const note=['둘 다 찾았어요! 이번엔 단 사범님이 술래예요.',
   '기둥을 짚었어요! 이번엔 막내가 술래예요. 사범님만 보이게 해 줘요.',
   '“사범님, 찾았다!” 이제 마지막 꽃잎을 찍을 수 있어요.'][s.step];
  if(s.step===2){s.done=true;return {won:true,fx:'chime',note}}
  Object.assign(s,at(s.step+1));return hit(note,'chime');
 }
 function act(s,k){
  if(!valid(s))Object.assign(s,view(s));
  if(s.done)return;
  const dx=k==='left'?-1:k==='right'?1:0;
  if(s.step===1){
   if(k==='use'){
    if(s.x!==7)return miss('노란 깃발이 매인 맨 끝 기둥까지 가서 짚으세요.');
    return finish(s);
   }
   if(!dx&&k!=='up'&&k!=='down')return;
   const x=s.x+(k==='up'?2:dx);
   if(x<0||x>7)return miss('뜰 안에서 움직여요. ↑는 두 칸, →는 한 칸이에요.');
   if(dry(x))return miss('바스락! 낙엽은 밟지 말고 ↑로 뛰어넘어요.');
   if(s.phase===1&&!shade(x))return miss(shade(s.x)?'사범님이 돌아봐요! 병풍 뒤에서 ↓로 한 번 쉬세요.':'여긴 사범님 눈에 띄어요. 옆 병풍으로 옮겨 가요.');
   s.x=x;s.phase=(s.phase+1)%3;
   return hit(x===7?'깃발에 닿았어요. 기둥을 짚으세요.':s.phase===1?'다음 한 수는 사범님이 돌아봐요. 병풍 뒤에 있어야 해요.':
    k==='down'?'무사히 숨었어요. 이제 발을 옮겨 볼까요?':'조용히 디뎠어요.','good');
  }
  if(dx){
   if(s.x+dx<0||s.x+dx>4)return miss('여기가 끝이에요. 반대쪽으로 한 걸음!');
   s.x+=dx;return hit(s.step===0?clue(s)+'을 찾아보세요.':'발밑에 금빛 선이 놓인 가리개가 함께 움직여요.');
  }
  if(k!=='use')return miss('← →로 자리를 옮긴 뒤 사용 키를 누르세요.');
  if(!s.step){
   if(s.found&&s.x===3)return miss('여기 있던 아이는 벌써 기둥으로 달려갔어요.');
   if(s.x!==aim(s))return miss('여긴 방울 '+bells[s.x]+'개에 '+shoes[s.x]+' 신발이에요. '+clue(s)+'을 찾아요.');
   if(s.found)return finish(s);
   s.found=1;return hit('“나도 찾을 수 있어요?” 이번엔 방울 하나, 남빛 신발이에요.','good');
  }
  s.open=veil(s.open,s.x);
  if(s.open===4)return finish(s);
  return hit(seen(s,2)?'단 사범님이 보여요. 다른 가리개만 모두 내려 볼까요?':'가운데 사범님은 보여야 해요.','move');
 }
 // Breadth-first hints for the turn board and the linked blinds. Transient
 // search only; no answer, action counter or hint history is written to saves.
 function advice(raw){
  const s=view(raw);
  if(s.done)return 'use';
  if(!s.step)return s.x===aim(s)?'use':s.x>aim(s)?'left':'right';
  const pending=[[s,null]],visited=new Set();
  for(let n=0;n<pending.length;n++){
   const [q,first]=pending[n],code=q.x+8*(q.step===1?q.phase:q.open);
   if(visited.has(code))continue;
   visited.add(code);
   for(const k of q.step===1?['use','up','right','down','left']:['use','left','right']){
    const t={...q},r=act(t,k);
    if(t.done||t.step!==q.step)return first||k;
    if(r&&r.fx!=='bad')pending.push([t,first||k]);
   }
  }
  return 'use';
 }
 function hint(raw,e){
  const s=view(raw),k=advice(s),key=e?.key||'SPACE';
  if(s.done)return key+'로 단 사범님과 이야기하세요.';
  if(k==='use')return key+' · '+['이 가리개 뒤를 보세요.','깃발 기둥을 짚으세요.','지금 발밑의 줄을 당기세요.'][s.step];
  return ({up:'↑ · 낙엽 너머로 두 칸 뛰세요.',down:'↓ · 병풍 뒤에서 한 차례 쉬세요.',right:'→ · 오른쪽으로 한 칸 가세요.',left:'← · 왼쪽으로 한 칸 가세요.'})[k];
 }
 function help(raw,e){
  const s=view(raw),key=e?.key||'SPACE';
  return [clue(s)+'을 찾아요.   ← → 이동   '+key+' 들춰 보기',
   '← → 걷기   ↑ 두 칸 뛰기   ↓ 숨기   '+key+' 기둥 짚기',
   '가운데만 열어 두세요.   ← → 이동   '+key+' 선택한 줄과 양옆 뒤집기'][s.step];
 }
 function click(raw,x,y){
  const s=view(raw);
  if(x<0||x>=960||y<54||y>=376)return;
  if(y>=315){
   const cmds=s.step===1?['left','right','up','down','use']:['left','right','use'];
   return cmds[Math.floor(x*cmds.length/960)];
  }
  const to=round((x-cell(s.step,0))/(s.step===1?98:180));
  if(to<0||to>(s.step===1?7:4))return;
  if(s.step===1&&to===s.x+2)return 'up';
  if(to===s.x)return s.step===1&&to!==7?'down':'use';
  return to>s.x?'right':'left';
 }
 // Lacquered tag, five inlaid petals and a braided cord. Reuse on the desk
 // and at the top of the court; the flower fills out after each change of seeker.
 function rect(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
 }
 function tile(g,x,y,w,h,base,edge){
  rect(g,x+3,y,w-6,h,ink);rect(g,x,y+3,w,h-6,ink);
  rect(g,x+3,y+3,w-6,h-6,edge);rect(g,x+5,y+5,w-10,h-10,base);
 }
 function glint(g,x,y){
  rect(g,x-1,y-6,3,13,gold);rect(g,x-5,y-1,11,3,gold);rect(g,x-1,y-2,3,5,'#fffeee');
 }
 function cord(g,x,y,h){
  rect(g,x-4,y,9,h,ink);rect(g,x-2,y,5,h,'#ad5735');
  for(let i=0;i<h-4;i+=6){rect(g,x-2,y+i,4,3,'#f8b448');rect(g,x,y+i+2,3,2,'#ffe494')}
 }
 function bloom(g,x,y,n){
  [[0,-15],[15,-4],[9,12],[-9,12],[-15,-4]].forEach(([u,v],i)=>{
   const a=x+u,b=y+v;
   rect(g,a-6,b-8,12,16,'#542536');rect(g,a-8,b-5,16,10,'#542536');
   rect(g,a-4,b-6,8,12,i<n?'#ee6856':'#89554c');rect(g,a-6,b-4,12,8,i<n?'#ff9869':'#89554c');
   if(i<n){rect(g,a-4,b-4,6,3,cream);rect(g,a-4,b-1,2,2,gold)}
  });
  rect(g,x-7,y-6,14,12,'#79383a');rect(g,x-5,y-4,10,8,gold);rect(g,x-3,y-4,5,3,cream);
 }
 function tag(g,t,n){
  const swing=round(sin(t*3)*2);
  for(const k of [-1,1]){
   for(let j=0;j<4;j++)rect(g,48+k*(7+3*j),6+3*j,8,6,'#853445');
   rect(g,45+k*17,14,13,7,'#cd5353');rect(g,49+k*17,15,6,2,cream);
  }
  rect(g,39,5,26,6,'#883044');rect(g,42,5,20,3,'#ff966d');
  for(let j=0;j<5;j++)rect(g,42-4*j,13+3*j,20+8*j,10,ink);
  tile(g,20,22,64,60,'#9e472f','#ffb654');
  rect(g,27,26,50,49,'#713339');rect(g,30,28,44,45,'#287164');
  rect(g,29,28,4,43,'#50a978');rect(g,34,28,32,3,'#85d697');
  rect(g,42,16,20,10,'#4a1d2d');rect(g,47,12,10,12,'#ed6654');rect(g,49,14,4,8,'#ffc176');
  bloom(g,52,51,n);
  rect(g,46,81,12,7,ink);rect(g,48,81,8,5,gold);
  for(let i=-2;i<=2;i++){
   rect(g,51+i*3,86,3,6,'#df5746');
   rect(g,51+i*4+swing,91,3,9-abs(i),i%2?'#9b3a3d':'#ff9671');
  }
  if(n===5&&sin(t*3)>.15)glint(g,75,29);
 }
 function icon(g,t=0){g.save();g.imageSmoothingEnabled=false;tag(g,t,5);g.restore()}
 function master(g,x,y,t,left=true){
  const img=window.LeafRoads?.mentorImage?.('fighter');
  if(!img?.naturalWidth)return;
  const blink=t%4.1<.2?1:0;
  g.save();g.translate(round(x),y);if(left)g.scale(-1,1);
  g.drawImage(img,384,512+blink*128,128,128,-55,-110,110,110);g.restore();
 }
 function bell(g,x,y){
  rect(g,x-2,y-12,4,15,'#612d29');rect(g,x-6,y-4,12,12,ink);
  rect(g,x-4,y-5,8,7,'#d4782c');rect(g,x-6,y,12,5,'#ffbd42');
  rect(g,x-3,y+1,4,3,cream);rect(g,x-7,y+6,14,2,'#c66c28');rect(g,x-1,y+8,3,3,gold);
 }
 function slipper(g,x,y,blue,flip){
  g.save();g.translate(x,y);if(flip)g.scale(-1,1);
  rect(g,-14,-5,28,11,ink);rect(g,-10,-10,18,7,ink);rect(g,-12,3,24,3,'#eeb36d');
  rect(g,-11,-4,24,7,blue?'#5276c5':'#e74a38');
  rect(g,-8,-8,14,7,blue?'#749ce0':'#ff9167');rect(g,-6,-7,10,3,ink);
  rect(g,3,-2,5,4,cream);rect(g,7,-4,3,3,gold);g.restore();
 }
 function wood(g,x,y,w,h){
  rect(g,x,y,w,h,ink);rect(g,x+2,y+2,w-4,h-4,'#855032');
  rect(g,x+3,y+3,w-6,3,'#e6a556');rect(g,x+4,y+7,3,h-10,'#b1723c');
  rect(g,x+w-6,y+7,3,h-8,'#55293a');
 }
 function blind(g,x,y,w,h,up,selected,t){
  const start=x-w/2;
  for(const m of [start+4,start+w-12])wood(g,m,y,9,h+6);
  wood(g,start-6,y,w+12,16);
  for(let j=0;j<2;j++){
   const ix=start+10+(w-26)*j;
   rect(g,ix,y,6,15,'#ac5b2a');rect(g,ix,y+1,3,10,gold);
  }
  const bottom=up?29:h;
  for(let i=15;i+5<bottom;i+=7){
   rect(g,start+8,y+i,w-16,7,'#25253a');
   rect(g,start+9,y+i,w-18,5,selected?'#419380':'#366775');
   rect(g,start+12,y+i,w-25,2,selected?'#84c09a':'#68939a');
   rect(g,start+8+(i*11%max(8,w-35)),y+i,8,5,'#244351');
  }
  for(const a of [-1,1])rect(g,x+a*(w/2-17),y+15,3,bottom-14,'#d7ac6b');
  rect(g,start+6,y+bottom-2,w-12,6,ink);rect(g,start+9,y+bottom-2,w-18,3,selected?gold:'#c98141');
  if(!up&&w>80&&h>88){
   for(const d of [-1,1])for(let i=0;i<9;i++){
    rect(g,x+d*(i*3)-2,y+46+i*3,5,4,'#e6c27b');rect(g,x+d*(i*3)-2,y+94-i*3,5,4,'#cf9e5c');
   }
   g.save();g.translate(x,y+70);g.scale(.65,.65);bloom(g,0,0,5);g.restore();
  }
  if(selected&&sin(t*3)>.2)glint(g,start+9,y+2);
 }
 function deck(g,t){
  rect(g,0,226,960,86,ink);
  for(let row=0;row<5;row++){
   const y=228+row*16;
   rect(g,0,y,960,15,['#784436','#8c513c','#915a41','#995e40','#81503c'][row]);
   rect(g,0,y,960,2,'#c68c59');
   for(let i=0;i<7;i++){
    const x=i*163+(row%2?88:26);
    rect(g,x,y,3,16,'#3d2830');rect(g,x+7,y+6,3,3,'#e2a95f');rect(g,x+15,y+5,31,2,'#b57148');
    rect(g,x+79,y+11,53,2,'#734337');
   }
  }
  for(let i=0;i<15;i++){
   const f=(t*.1+i*.35)%1,x=(i*319+f*97)%960,y=50+f*170;
   rect(g,x,y,6,3,i%2?'#ffca8a':'#f59a89');rect(g,x+5,y-2,3,3,'#ffe5ad');
  }
 }
 function control(g,e,words){
  const w=960/words.length;
  words.forEach((label,k)=>{
   tile(g,w*k+5,316,w-10,54,k===words.length-1?'#134136':'#193143',k===words.length-1?'#ba9858':'#507783');
   e.label(label,w*(k+.5),343,k===words.length-1?gold:cream,17);
  });
 }
 function qlabel(g,e,x,y,w,text,color){
  rect(g,x-w/2,y-12,w,25,'#182331eb');e.label(text,x,y,color,15);
 }
 function draw(g,raw,e){
  const s=view(raw),t=e.time||0,phase=s.step,key=e.key||'SPACE',prev=e.prev;
  const old=prev&&prev.step===s.step?prev:s;
  const f=min(1,max(0,(e.elapsed??1)/.27)),w=f*f*(3-2*f);
  const cx=cell(phase,old.x+(s.x-old.x)*w),dir=s.x<old.x?-1:s.x>old.x?1:s.x>=3?-1:1;
  const fly=phase===1&&s.x-old.x===2&&f<1;
  const y=round(279-(fly?58*sin(Math.PI*f):0));
  const stride=old.x!==s.x&&f<1?abs(s.x-old.x)*125*f:0;
  g.save();g.imageSmoothingEnabled=false;deck(g,t);
  rect(g,0,0,960,56,'#10212df2');rect(g,0,55,960,2,'#c09961');
  g.save();g.translate(6,0);g.scale(.52,.52);tag(g,t,s.done?5:2+phase);g.restore();
  e.label(['아이들의 신발','단 사범님이 술래','막내가 술래'][phase],70,28,gold,18,'left');
  const head=s.done?'“사범님, 찾았다!”':!phase?clue(s)+'을 찾아요':phase===1?
   s.x===7?'들켰나? 지금 기둥을 짚어요!':s.phase===1?'이번엔 돌아봐요! 병풍 뒤에 서세요':'사범님이 눈을 감았어요':'가운데만 열고 나머지는 가려요';
  e.label(head,510,28,phase===1&&s.phase===1?red:cream,19);
  e.label('H · 힌트',931,28,mint,16,'right');
  if(phase===1){
   const look=s.phase===1;
   master(g,883,232,t,look);
   qlabel(g,e,880,87,126,look?'돌아본다!':'눈 감기',look?red:mint);
   for(let i=0;i<8;i++){
    const x=cell(1,i),a=shade(i),d=dry(i);
    if(a)blind(g,x,108,84,118,false,i===s.x,t);
    if(i===7){
     wood(g,x+31,74,11,160);
     for(let b=0;b<7;b++){
      const yy=79+round(sin(4*t+b*.55)*2);rect(g,x+24-b*8,yy,8,21-b*2,'#ffb53e');
      rect(g,x+24-b*8,yy,8,3,cream);
     }
    }
    if(look&&!a){
     rect(g,x-36,115,72,110,'#f6696521');
     for(let j=-2;j<=2;j++)rect(g,x+j*9,148+abs(j)*4,9,6,'#ffbeb1');
     rect(g,x-4,153,9,9,'#2b1825');
    }
    rect(g,x-44,268,88,15,ink);rect(g,x-42,270,84,9,d?'#9c4a29':a?'#31867b':'#a5864a');
    rect(g,x-42,269,84,3,d?'#ee9445':a?mint:gold);
    if(d)for(let j=0;j<9;j++){
     const u=x-31+(j*21%62),v=258-(j*5%12);
     rect(g,u,v,11,7,j%2?'#ad4728':'#ffb740');rect(g,u+4,v-4,6,6,j%2?'#ff7941':'#ffe073');
     rect(g,u+6,v+1,3,9,'#79402a');
    }
    qlabel(g,e,x,296,84,i===7?'기둥':d?'낙엽':a?'병풍':'마루',i===7?gold:d?red:a?mint:cream);
   }
   control(g,e,['← 한 칸','→ 한 칸','↑ 두 칸','↓ 숨기',key+' 짚기']);
  }else{
   for(let i=0;i<5;i++){
    const x=cell(phase,i),open=phase===0?i===3&&s.found:seen(s,i);
    const focus=i===s.x,link=phase===2&&abs(s.x-i)<=1&&!s.done;
    if(phase===2){
     if(i===2)master(g,x-12,227,t);
     else{
      rect(g,x-36,210,74,17,ink);rect(g,x-31,212,64,12,'#ad4653');
      rect(g,x-27,214,55,3,gold);slipper(g,x-16,202,i%2,false);slipper(g,x+16,202,i%2,true);
     }
    }
    blind(g,x,92,136,136,open,link||focus,t);
    if(!phase){
     for(let n=0;n<bells[i];n++)bell(g,x+(n-(bells[i]-1)/2)*25+round(sin(t*3+i)*2),117);
     if(!open){
      slipper(g,x-39,235,i<2,false);slipper(g,x-9,235,i<2,true);
     }else{
      for(let d=0;d<3;d++)glint(g,x-26+d*26,166+14*sin(t*2+d));
     }
     qlabel(g,e,x,74,147,open?'찾았다!':'방울 '+bells[i]+' · '+shoes[i]+' 신발',open?mint:cream);
    }else{
     const changes=open!==seen(old,i);
     const length=round((open?48:132)+(changes?(open?84:-84)*(1-w):0));
     cord(g,x-45,110,length);bell(g,x-45,110+length);
     qlabel(g,e,x,74,140,i===2?'단 사범님':open?'열림':'닫힘',i===2?gold:open?red:mint);
     if(link)rect(g,x-56,258,112,4,gold);
    }
    qlabel(g,e,x,296,143,phase===0?focus?'▲ 들춰 보기':'가리개 '+(i+1):
      s.done?i===2?'찾았다!':'쉿!':focus?'▲ 당기기':link?'함께 움직임':'그대로',focus||link?gold:cream);
   }
   control(g,e,['← 왼쪽','→ 오른쪽',key+(phase===2?' 줄 당기기':' 들춰 보기')]);
  }
  const px=round(cx+(phase===1?0:43));
  rect(g,px-30,274,60,6,'#24172dab');
  e.actor(px,y,dir,stride,.77);
  if(s.done){
   for(let i=0;i<10;i++)glint(g,306+i*39,94+round(23*sin(i+t*2)));
  }
  g.restore();
 }
 const scene={
  title:'내일은 네가 술래',doneTitle:'술래를 찾았어요',goals:['가리개 뒤의 아이들','사범님 몰래 기둥 짚기','막내가 사범님을 찾도록 돕기'],
  start:'신발 색과 방울 수를 모두 살펴요. 같은 자리에서 한 번 더 누르면 들춰 볼 수 있어요.',
  status:raw=>{const s=view(raw);return !s.step?'아이 찾기  '+s.found+' / 2':s.step===1?'기둥까지  '+(7-s.x)+'칸':'막내 차례  3 / 3'},
  initial:()=>at(),valid,act,advice,help,hint,draw,click
 };
 window.LeafHearth.register('openhand',{
  intro:[
   '이 술래패 좀 풀어 다오. 매듭이 어찌나 단단한지.',
   '@고리가 제 새끼손가락만 하네요. 누가 찼던 건데요?',
   '늘 맨 뒤에 서는 녀석. 술래가 바뀔 때마다 꽃잎을 하나씩 찍기로 했는데 말이다.',
   '@꽃잎이 두 장뿐이네요. 다들 그렇게 잘 숨어요?',
   '찾기는 잘 찾아. 저 기둥까지 뛰어가서 먼저 짚어야 하는데, 그게 좀 멀지.',
   '@그럼 저도 끼워 주세요. 아이 둘을 찾으면 다음 술래는 사범님이에요.',
   '이 나이에 나더러 뛰라고?',
   '@맨날 저희더러 뛰라면서요. 자, 숨었니?'
  ],
  ask:'막내가 술래패를 풀 수 있게 한 판 같이 뛸까?',
  accept:'가리개 뒤의 아이들을 찾는다',
  brief:[
   '이리 다오. 내가 술래를 하지. 넌 기둥을 좀 옮겨 주겠느냐?',
   '@기둥이요? 저기 막내가 자기 신발을 벗어서 새 기둥이라고 세웠는데요.',
   '허허. 내 발보다 가까이 세웠구나. 이번엔 영락없이 잡혔어.'
  ],
  ending:[
   '내가 숨은 걸 어찌 알았을까? 기침 한 번 안 했는데.',
   '@사범님 앞에서 가리개 걷히는 소리 못 들으셨어요?',
   '들었지. 그런데 눈앞에 저 녀석이 떡 버티고 서서 내 소매를 잡더구나.',
   '@기둥까지 먼저 달려가셨어요?',
   '가려는데 글쎄, 내 소매를 잡은 그 손이 기둥이라지 않느냐.',
   '@그럼 내일은 사범님이 술래시네요.',
   '그래. 이번엔 매듭도 내가 묶으마. 이 손목에 맞게 고리를 늘려야겠구나.',
   '@잠깐만요. 저 아이가 마지막 꽃잎을 찍어 준대요.'
  ],
  token:'흙꽃 술래패',after:[
   '내 술래패가 왜 하나 더 생겼지?',
   '@사범님, 소매 좀 걷어 보세요.',
   '이 녀석들, 내 것과 똑같이 만들었군. 가만, 이 고리를 보렴.',
   '@한 번만 당기면 풀리네요. 다음 사람한테 넘기기 쉽겠어요.'
  ],scene,icon
 });
})();
