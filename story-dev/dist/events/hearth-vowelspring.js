'use strict';
(()=>{
 // Each cup keeps the gaps between its syllables. A single syllable in
 // every column gives the only readable line for each place setting.
 const settings=[
  ['첫 잔에 담긴 인사','선생님, 물 드세요.','0001101',[1,1],['선생님,','물 드세요.']],
  ['찻물이 튄 소매','잔이 자꾸 흔들려요.','22112001',[2,0,2],['잔이 자꾸','흔들려요.']],
  ['잔을 받쳐 든 손','제가 잔 밑을 받쳐 드릴게요.','21120301330',[1,3,4,2],['제가 잔 밑을','받쳐 드릴게요.']]
 ].map(([name,speech,marks,pos,caption])=>{
  const words=[...speech.replace(/[ ,.]/g,'')];
  const strips=pos.map((_,i)=>{
   const slots=words.map((_,k)=>k).filter(k=>Number(marks[k])===i);
   return {home:slots[0],limit:words.length-1-slots.at(-1)+slots[0],
    bits:slots.map(k=>({space:k-slots[0],letter:words[k]}))};
  });
  return {name,speech,caption,pos,strips,length:words.length};
 });
 const fresh=(step=0)=>({step,row:0,pos:settings[step].pos.slice(),done:false});
 const valid=s=>!!s&&Number.isInteger(s.step)&&s.step>=0&&s.step<settings.length&&
  Array.isArray(s.pos)&&s.pos.length===settings[s.step].strips.length&&Number.isInteger(s.row)&&
  s.row>=0&&s.row<s.pos.length&&settings[s.step].strips.every((r,i)=>Number.isInteger(s.pos[i])&&s.pos[i]>=0&&s.pos[i]<=r.limit);
 function read(s){
  const a=settings[s.step],line=Array.from({length:a.length},()=>[]);
  a.strips.forEach((r,i)=>r.bits.forEach(b=>line[s.pos[i]+b.space].push({i,letter:b.letter})));
  return line;
 }
 const ready=s=>read(s).every(c=>c.length===1);
 function advice(s){
  const {strips}=settings[s.step];
  const off=i=>strips[i].home-s.pos[i],d=off(s.row);
  if(d)return d>0?'right':'left';
  const k=strips.findIndex((r,i)=>off(i));
  return k<0?'use':k>s.row?'down':'up';
 }
 const ink='#241b32',paper='#fff1ca',gold='#ffcf69',mint='#8dffd1',rose='#ff8d8b';
 const dyes=[
  ['#9ff4de','#4aaaa9','#235865'],['#ffcc85','#dd8853','#713e42'],
  ['#e4bbff','#a276ca','#523e80'],['#ffa5b5','#db6984','#843459']
 ];
 const note=(note,fx='move')=>({note,fx});
 const rowY=(n,i)=>193+(i-(n-1)/2)*[0,0,98,72,58][n];
 const scene={
  title:'찻잔 밑에 놓인 손',goals:settings.map(a=>a.name),
  initial:()=>fresh(),valid,advice,doneTitle:'아이들의 목소리가 돌아왔어요',useLabel:'차 따르기',
  start:'잔 하나를 옮기면 그 잔에 담긴 글자가 함께 움직여요. 위에 말 한 줄을 완성하세요.',
  help(s,e){
   if(!valid(s))return e.key+'로 이 찻상만 다시 차려요.';
   if(ready(s))return '말소리가 또렷해졌어요. '+e.key+' 또는 차 따르기를 눌러 보세요.';
   return '↑ ↓ 잔 선택　← → 글자 옮기기　·　맨 위에 빈칸이나 겹친 글자 없이 한 줄을 만들어요.';
  },
  hint(s,e){
   if(!valid(s))return e.key+'로 이 찻상만 다시 차려요.';
   const cmd=advice(s);
   if(cmd==='use')return '이제 '+e.key+'로 차를 따라 목소리를 깨워요.';
   if(cmd==='up'||cmd==='down')return (cmd==='up'?'↑ 바로 위':'↓ 바로 아래')+'의 잔을 골라요. 지금 잔은 제자리에 있어요.';
   const n=Math.abs(s.pos[s.row]-settings[s.step].strips[s.row].home);
   return (s.row+1)+'번 잔을 '+(cmd==='left'?'← 왼쪽':'→ 오른쪽')+'으로 '+n+'칸 옮기세요. 글자가 잠시 겹쳐도 괜찮아요.';
  },
  act(s,cmd){
   if(!valid(s)){Object.assign(s,fresh(settings[s.step]?s.step:0));return note('이 찻상을 다시 차렸어요.')}
   if(s.done)return {won:true};
   const a=settings[s.step];
   if(cmd==='use'){
    if(!ready(s))return note('붉은 × 아래에서 한 잔을 골라 옮겨 보세요. 아직 말소리가 겹쳐요.','bad');
    const msg='“'+a.speech+'”';
    if(s.step===settings.length-1){s.done=true;return {won:true,...note(msg+' 잔 밑에 조그만 손자국이 둘 남았어요.','good')}}
    Object.assign(s,fresh(s.step+1));
    return note(msg+' 다음 찻잔에서도 말소리가 들려요.','good');
   }
   const select=cmd==='up'?s.row-1:cmd==='down'?s.row+1:/^cup[0-3]$/.test(cmd)?Number(cmd.slice(3)):-1;
   if(select>=0&&select<s.pos.length){s.row=select;return {}}
   if(cmd!=='left'&&cmd!=='right')return {};
   const next=s.pos[s.row]+(cmd==='right'?1:-1);
   if(next<0||next>a.strips[s.row].limit)return note('쟁반 끝이에요. 다른 쪽으로 밀거나 잔을 바꿔 보세요.');
   s.pos[s.row]=next;
   return ready(s)?note('“'+a.speech+'”  이제 차를 따라 주세요.','chime'):{};
  },
  click(s,x,y){
   if(!valid(s))return 'use';
   if(y>=315&&y<369){
    if(x>=615&&x<948)return 'use';
    if(x>=232&&x<414)return 'up';
    if(x>=422&&x<605)return 'down';
   }
   const i=s.pos.findIndex((_,i)=>Math.abs(y-rowY(s.pos.length,i))<=26);
   if(i<0||x<232||x>947)return;
   if(i===s.row&&x>=293&&x<350)return 'left';
   if(i===s.row&&x>=884)return 'right';
   return 'cup'+i;
  },
  draw
 };
 const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 function panel(g,x,y,w,h,c,edge){
  rect(g,ink,x+4,y,w-8,h);rect(g,ink,x,y+4,w,h-8);
  rect(g,edge,x+5,y+2,w-10,h-4);rect(g,edge,x+2,y+5,w-4,h-10);
  rect(g,c,x+5,y+5,w-10,h-10);
  rect(g,'#ffedac',x+6,y+2,12,2);rect(g,'#ffedac',x+w-18,y+h-4,12,2);
 }
 function sprite(g,rows,x,y,z,colors){
  const [light,half,dark]=colors;
  const pal={x:ink,w:'#fff8de',y:gold,b:'#a86139',a:light,m:half,d:dark,g:'#62b375',l:'#c0ef85',t:'#ac5729'};
  const w=rows[0].length,u=Math.round(x-w*z/2),v=Math.round(y-rows.length*z/2);
  rows.forEach((r,i)=>{
   for(let j=0;j<r.length;){
    const k=r[j];let end=j+1;
    while(r[end]===k)end++;
    if(pal[k])rect(g,pal[k],u+z*j,v+z*i,z*(end-j),z);
    j=end;
   }
  });
 }
 const cup=[
  ' xxxxxxxxxxxxx  ',
  'xywwwwwwwwwwwyx ',
  'xbytttttttttybxx',
  ' xywwaaaammyxayx',
  ' xawaaayaamdx xx',
  '  xamaagbmdxybx ',
  '  xmammmddxxxx  ',
  '   xdddddx      ',
  ' xxyyyyyyyxxx   ',
  ' xbbbbbbbbbxx   ',
  '  xxxxxxxxxx    '
 ];
 const pot=[
  '            xxx           ',
  '           xwybx          ',
  '            xbx           ',
  '         xxxxyxxxx        ',
  '        xwwaaaammdx       ',
  '        xywwyyyyybx  xxxx ',
  'xxxx    xbbbbbbbbxxxxwyybx',
  'xwmyx  xxwwwaaaaamxxbx xbx',
  ' xwmaxxawwwaaaaaammdx  xbx',
  ' xwamaaawywyyyyyybmdx  xyx',
  '  xwmaawwammmmmmammdx xbx ',
  '   xmamwaalgaaaaammdxxbx  ',
  '    xmamamaagglgammddxx   ',
  '     xxxmmmaaggammddx     ',
  '        xmmmmmmddddx      ',
  '         xbbyyyyybx       ',
  '          xxxxxxxx        '
 ];
 function vapor(g,x,y,t,z){
  for(let k=0;k<3;k++){
   const u=(t*.52+k/3)%1,dx=Math.round(Math.sin(u*7+k)*2)*z;
   rect(g,u>.72?'#ffedc250':'#fff5d4af',x+dx+(k-1)*3*z,y-Math.floor(u*11)*z,z,2*z);
  }
 }
 function shine(g,x,y,t){
  const a=Math.sin(t*3)>0?4:2;
  rect(g,gold,x-a,y-1,2*a+2,3);rect(g,gold,x,y-1-a,2,3+a*2);rect(g,paper,x-1,y-1,4,3);
 }
 function icon(g,t=0){
  vapor(g,23,38,t,3);
  sprite(g,pot,49,54,3,dyes[0]);
  sprite(g,cup,69,85,3,dyes[1]);
  shine(g,85,26,t);shine(g,13,74,t+1);
 }

 function still(g,s,e,t){
  panel(g,12,9,205,356,'#282740df','#b07559');
  panel(g,22,19,185,132,'#16404a','#528783');
  for(let i=0;i<3;i++){
   const x=51+i*60;
   rect(g,'#10273c',x-26,29,52,108);
   rect(g,'#295064',x-23,32,46,102);
   rect(g,'#347380',x-23,77,46,57);
   rect(g,'#69a6a0',x-23,95,46,39);
   rect(g,'#214055',x-23,69,46,4);
   for(let j=0;j<4;j++)rect(g,'#a6ecdf',x-20+(j*17+i*21)%23,101+j*8,10+j*2,2);
   if(i<s.step+(s.done?1:0))shine(g,x,46,t+i);
  }
  vapor(g,59,88,t,3);
  sprite(g,pot,117,107,4,dyes[s.step]);
  rect(g,ink,19,141,191,11);rect(g,'#d68a50',19,141,191,5);
  rect(g,gold,26,141,48,2);rect(g,'#99532e',52,146,132,3);
  const cap=s.done?settings[2].caption:s.step?settings[s.step-1].caption:['찻잔이 떨려요.','누구 목소릴까?'];
  e.label(s.step||s.done?'방금 들린 말':'샘가의 찻상',115,171,gold,16);
  e.label(cap[0],115,197,paper,17);e.label(cap[1],115,221,paper,17);
  rect(g,ink,22,340,185,12);rect(g,'#aa684d',23,340,182,6);rect(g,'#f7bf72',25,340,178,2);
  const pulse=(e.prev&&e.prev.step!==s.step)||s.done;
  const hop=Math.round(Math.max(0,1-(e.elapsed??1)*4)*7);
  e.actor?.(g,68+hop,340,1,hop*2,.66);
  rect(g,ink,120,311,76,29);rect(g,'#91593a',125,313,66,27);rect(g,'#633944',130,320,55,16);
  rect(g,gold,120,311,76,3);rect(g,'#b57842',118,314,80,4);
  const y=291-hop;
  vapor(g,154,y-15,t,2);
  sprite(g,cup,158,y,4,dyes[s.row]);
  if(pulse||ready(s)){shine(g,124,274,t+1);shine(g,192,258,t)}
 }
 function draw(g,raw,e){
  const s=valid(raw)?raw:fresh(settings[raw?.step]?raw.step:0);
  const t=e.time||0,a=settings[s.step],line=read(s),ok=line.every(b=>b.length===1);
  const tip=e.advised?advice(s):'',span=Math.min(66,Math.floor(530/a.length));
  const X=j=>618+(j-(a.length-1)/2)*span;
  const key=(x,y,w,h,label,active,help=false)=>{
   panel(g,x,y,w,h,help?'#167661':active?'#27535b':'#36394c',help?mint:active?'#b38c59':'#6a6874');
   e.label(label,x+w/2,y+h/2,active?paper:'#a5a3ad',18);
  };
  still(g,s,e,t);
  panel(g,232,9,715,59,'#182438',ok?mint:'#af7d46');
  e.label('목소리',287,39,ok?mint:gold,17);
  line.forEach((c,j)=>{
   const x=X(j),u=c.length===1,color=u?dyes[c[0].i][0]:c.length?rose:'#968598';
   rect(g,u?'#284457':c.length?'#682f45':'#29263c',x-21,19,42,38);
   rect(g,color,x-18,55,36,2);
   e.label(u?c[0].letter:c.length?'×':'·',x,37,color,22);
  });
  e.label(ok?'✓':line.filter(b=>b.length===1).length+' / '+a.length,915,39,ok?mint:paper,16);
  const p=e.prev;
  const lag=valid(p)&&p.step===s.step?Math.max(0,1-(e.elapsed??1)/.16)**2:0;
  a.strips.forEach((r,i)=>{
   const y=rowY(s.pos.length,i),hot=s.row===i,color=dyes[i],j=s.pos[i];
   panel(g,232,y-27,715,54,hot?'#324355':'#17263aed',hot?gold:'#676379');
   sprite(g,cup,257,y,2,color);e.label(String(i+1),282,y,color[0],17);
   if(hot){
    key(296,y-22,48,44,'←',j>0,tip==='left');
    key(891,y-22,48,44,'→',j<r.limit,tip==='right');
   }
   for(let k=0;k<a.length;k++){
    rect(g,'#101d2e',X(k)-20,y-18,40,36);
    rect(g,hot?'#708590':'#3e5061',X(k)-3,y-1,6,2);
   }
   const base=j+(lag?(p.pos[i]-j)*lag:0);
   rect(g,color[1],X(base),y-1,r.bits.at(-1).space*span,3);
   for(const b of r.bits){
    const x=X(base+b.space),collision=line[j+b.space].length>1;
    panel(g,x-20,y-20,40,40,color[2],color[1]);
    rect(g,color[0],x-12,y-17,16,2);
    e.label(b.letter,x,y,paper,20);
    if(collision)rect(g,rose,x-10,y+16,20,3);
    else if(ok)shine(g,x+15,y-15,t+x);
   }
  });
  key(232,315,182,53,'↑  위의 잔',s.row>0,tip==='up');
  key(422,315,183,53,'↓  아래의 잔',s.row+1<s.pos.length,tip==='down');
  key(615,315,332,53,ok?'차 따르기':'차 따르기  ·  겹친 말을 풀어요',ok,ok);
 }
 window.LeafHearth.register('vowelspring',{
  token:'세라의 찻잔',icon,scene,
  intro:[
   '어디 보자. 따뜻한 차를 한 잔 주고 싶은데, 이 잔이 아까부터 달그락거리는구나.',
   '@손잡이에 귀를 대 보세요. 누가 선생님을 불러요. 여럿이 한꺼번에요.',
   '이런, 예전에 수업할 때 쓰던 잔이네. 여기 좀 봐라. 손잡이가 이만큼이나 삐뚤어졌지?',
   '@혹시 그 딸꾹질을 제자들이 주문인 줄 알고 받아 적었다는 날이요?',
   '그래. 찻잔도 덩달아 뛰는 통에 그만 책상 모서리에 부딪쳤단다.',
   '@그때 선생님을 부르던 소리가 이제야 돌아왔나 봐요. 돌려 보니까 글자가 보여요.',
   '잔을 한데 포개 둬서 말까지 겹쳤나 보다. 내가 하나씩 꺼내 줄게.',
   '@제가 잔받침을 밀어 볼게요. 선생님도 이쪽으로 가까이 와 보세요.'
  ],
  ask:'겹쳐 들리는 아이들의 말을 세라와 함께 풀어 볼까요?',accept:'찻잔을 나란히 늘어놓는다',
  brief:[
   '내가 제자들을 불러서 같이 풀어 볼게. 누구 목소리인지 금방들 알아보겠지.',
   '@저도 돌아가면 들려주고 싶은 말이 생겼어요. ‘기다려 줘서 고마워요. 저, 잘 다녀왔어요.’'
  ],
  ending:[
   '그날 앞줄에 앉은 아이가 소매를 꼭꼭 짜고 있더라니. 나는 내가 그쪽으로 차를 쏟은 기억은 없는데 말이야.',
   '@선생님이 잔을 내려놓으실 때까지, 두 손으로 이렇게 받치고 있었나 봐요.',
   '뜨거웠을 텐데. 난 그 애한테 소매로 책상 닦지 말라고 한마디 했지 뭐니.',
   '@한 모금 드셔 보세요. 이번엔 제가 밑을 받칠게요.',
   '……얘야, 내 얼굴 좀 보렴.',
   '@어, 입가에 차가 묻었어요. 제가 닦아 드릴까요?',
   '그건 됐다. 넌 아까부터 네 입술만 달싹이던데, 뭐라고 연습을 하는 거니?',
   '@집에 돌아가면 이렇게 말해 보려고요. ‘기다려 줘서 고마워요. 저, 잘 다녀왔어요.’'
  ],
  after:[
   '조심하렴. 오늘은 손잡이가 어제보다 더 삐딱해졌어.',
   '@그래서 찰흙을 저만큼이나 주물러 놓으셨어요?',
   '새 잔을 빚고 있단다. 기다리는 동안 혼자 마시는 차가 좀 심심하더구나.',
   '@그럼 이쪽에 제 손가락이 들어갈 만큼만 구멍을 내 주세요.'
  ]
 });
})();
