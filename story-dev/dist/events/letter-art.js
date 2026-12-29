'use strict';
// Letter desks use integer pixel clusters. The live expedition panorama remains
// visible behind each object, and the rim of the selected piece pulses softly.
window.LeafLetterArt=(()=>{
 const ink='#171b30',wood='#592f2c',edge='#b66a3c',cream='#ffeac0',paper='#eeb96f',sun='#ffcd54',snow='#fffbed',jade='#55e5cd',blue='#24899b';
 const col=[ink,wood,edge,paper,cream,sun,snow,jade,blue,'#336088','#9e342c','#e45232','#ed8543','#7661af','#b59aeb','#ffe3a3'];
 const art={
  crescent:['    5555  ','  5555    ',' 5555     ','5555      ','5555      ','5555      ','55555     ',' 55555   5','  5555555 ','    5555  '],
  fish:['    8888      ','  88777788  88',' 8776677778878','88770777777878','88777777887778',' 888888888  88','    88        '],
  maple:['      c      ','  c  cbc  c  ','  cccbcbccc  ','  cbbbabbc   ','ccbbbabbbbc c',' cbbbabbbbcc ','  cabaaabac  ','   aaaaaaa   ','  aa  2  aa  ','      2      '],
  star:['     6     ','    656    ','    555    ','66665556666',' 655555556 ','  5555555  ','  5555555  ','  555 555  ','  55   55  ','  5     5  '],
  palm:['    3 3   ','  3 3 3 3 ','  3 3 3 3 ','  3333333 ','3 3333333 ',' 33333333 ',' 33333333 ','  333333  ','   3333   '],
  cottage:['      00       ','     0cc0  00  ','    0cccc00a0  ','   0cbbcbc0b0  ','  0bbabbabcb0  ',' 0aaabbbabaac0 ','0aa100000001aa0','  02333333320  ','  03300220030  ','  04065018140  ','  03055019030  ','  02333011220  ',' 0000000000000 '],
  lamp:['      00      ','    000000    ','  0025553200  ',' 007777777700 ','  0099999900  ','  08f5555c80  ',' 085566665c80 ',' 085666666580 ',' 085666666580 ',' 08c566665c80 ','  08c5555c80  ','   00999900   ','   00255200   ','     0000     ','      cc      ','     bbbb     '],
  cart:['          00    ','   0000000cc0   ','  0444444330c0  ',' 0466666433020  ',' 0466666433020  ',' 043333334302000',' 022222222223320',' 013332333333210',' 001111111111100','  0000    0000  ',' 022320  022320 ',' 030230  030230 ',' 022320  022320 ','  0000    0000  '],
  tag:['     0000     ','    033330    ','   03100130   ','   030  030   ','   02100120   ','  0000330000  ',' 094440044490 ',' 094488884490 ',' 099877778990 ',' 099877778990 ',' 094488884490 ',' 094699996490 ',' 099444444990 ','  0999999990  ','   00000000   '],
  berry:['     00     00 ','  000770   080 ','  088777008780 ','   0887087780  ','    00087000   ','   00002000    ','  0eeedddd0   ',' 0e66eeeddd0  ',' 0e6eeddd990  ',' 0eeeddd9990  ',' 0dddd999990  ','  0dd999990   ','   0099900    ','     000      '],
  mail:['               ',' 0000000000000 ',' 0644444444440 ',' 03f6444446f30 ',' 0433666663340 ',' 0443333334440 ',' 0444000044440 ',' 0430cbbbb0340 ',' 0340b55ba0430 ',' 0440bbbaa0440 ',' 0444000044440 ',' 0000000000000 '],
  leaf:['         000','      000770','    00777780','  0077777780',' 08777748780','08777748780 ','0877748780  ','088748780   ',' 0848880    ','  38000     ',' 32         ','21          '],
  flame:['     56    ','    566    ','   c565c   ','   cf65c  c',' c cf655 cc',' cb5566ccb ',' cb56ff55b ',' bcf6665cb ','  b5f655b  ','   bccbb   ']
 };
 const names=['cottage','lamp','cart','tag','berry','mail'];
 const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 function stamp(g,n,x,y,u,dark=false){
  const a=art[n];if(!a)return;
  const l=Math.round(x-Math.max(...a.map(row=>row.length))*u/2),t=Math.round(y-a.length*u/2);
  for(let j=0;j<a.length;j++)for(let i=0;i<a[j].length;i++){
   const s=a[j][i];if(s===' ')continue;
   const v=parseInt(s,16);rect(g,l+i*u,t+j*u,u,u,dark&&v?[ink,'#485574','#334064','#202f4f'][v%4]:col[v]);
  }
 }
 function panel(g,x,y,w,h,on=false,color='#203753'){
  rect(g,x-3,y+5,w+6,h,ink);rect(g,x,y,w,h,on?jade:edge);
  rect(g,x+3,y+3,w-6,h-6,on?snow:paper);rect(g,x+6,y+6,w-12,h-12,color);
  for(const i of [x+4,x+w-9])for(const j of [y+4,y+h-9])rect(g,i,j,5,5,on?blue:wood);
 }
 function ray(g,x,y,X,Y,q,color){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))/3));
  for(let i=0;i<=n;i++)rect(g,x+(X-x)*i/n-q/2,y+(Y-y)*i/n-q/2,q,q,color);
 }
 function disk(g,x,y,r,c){
  for(let i=-r;i<=r;i+=3){
   const w=Math.round(Math.sqrt(Math.max(0,r*r-i*i))/3)*3;
   rect(g,x-w,y+i,2*w+3,3,c);
  }
 }
 function shine(g,x,y,t){
  const a=9+Math.round(2*Math.cos(t*4));
  rect(g,x-2,y-a,4,a*2,snow);rect(g,x-a,y-2,a*2,4,snow);rect(g,x-3,y-3,6,6,sun);
 }
 function cursor(g,x,y,t){
  y+=Math.round(3*Math.sin(t*5));for(let k=0;k<5;k++)rect(g,x-15+3*k,y+3*k,30-6*k,3,k===0?snow:jade);
 }
 function badge(g,c){panel(g,4,4,96,96);stamp(g,names[c],52,53,5)}
 function tiles(g,k,s,e,lib){
  const path=lib.paths[k],start=path[0],end=path[8],cy=i=>78+Math.floor(i/3)*109;
  panel(g,303,10,354,354,false,wood);
  for(let i=0;i<9;i++){
   const x=371+i%3*109,y=cy(i),ok=!s.turn[i];
   panel(g,x-53,y-53,106,106,i===s.i,ok?'#ffe8af':'#dec08f');
   for(let j=0;j<6;j++)rect(g,x-36+(i*81+j*9)%70,y-37+(i*34+j*23)%74,7,3,'#d3a363');
   for(const dir of lib.dirs(k,i)){
    const a=(dir+s.turn[i])%4,X=x+53*lib.dx[a],Y=y+53*lib.dy[a];
    ray(g,x,y,X,Y,19,wood);ray(g,x,y,X,Y,12,ok?blue:'#80504a');
    ray(g,x,y,X,Y,4,ok?jade:paper);
   }
   disk(g,x,y,10,wood);disk(g,x,y,6,ok?jade:paper);
   if(ok)shine(g,x,y,e.time+i);
   if(i===s.i)cursor(g,x,y-40,e.time);
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const x=127+j*39,y=cy(start)-14+i*16;
   ray(g,x,y,x+18,y-8,6,j%2?jade:snow);ray(g,x+18,y-8,x+36,y,6,j%2?jade:snow);
  }
  e.label('강가  →',182,cy(start)+40,cream,21);
  stamp(g,'cottage',763,cy(end)-4,7);e.label('대문',765,cy(end)+57,cream,21);
  const n=s.turn.filter(v=>!v).length;e.label('그림 조각  '+n+' / 9',156,start?70:302,jade,22);
 }
 function lanterns(g,k,s,e,lib){
  const n=lib.lampCount(k),step=828/n;
  rect(g,44,41,872,16,wood);rect(g,44,42,872,5,paper);
  for(let i=0;i<n;i++){
   const x=66+step*(i+.5),lit=!(s.dark&(1<<i)),b=143+Math.round(4*Math.sin(i+e.time*2));
   rect(g,x-3,45,6,b-88,paper);rect(g,x-4,b+38,8,230-b,paper);
   if(lit){disk(g,x,b,64,'#ffd15e2c');disk(g,x,b,53,'#ffe97733')}
   stamp(g,'lamp',x,b,6,!lit);if(lit)shine(g,x+31,b-25,e.time+i);
   disk(g,x,266,15,ink);disk(g,x,266,10,s.i===i?jade:paper);disk(g,x,266,5,ink);
   if(s.i===i)cursor(g,x,b-75,e.time);
   e.label((i+1)+' · '+(lit?'켜짐':'꺼짐'),x,311,s.i===i?jade:lit?cream:'#d6d3c8',19);
  }
 }
 function tracks(g,k,s,e){
  for(let i=0;i<3;i++){
   const x=215+i*265,y=183,a=s.rims[i];
   const prev=e.prev?.rims?.[i]??a,diff=((a-prev+12)%8)-4;
   const angle=a-(1-Math.min(1,e.elapsed/.21))*diff;
   panel(g,x-116,48,232,265,s.i===i,'#232438');
   disk(g,x,y,96,ink);disk(g,x,y,90,edge);disk(g,x,y,84,paper);disk(g,x,y,77,wood);
   for(let n=0;n<8;n++){
    const t=(n+angle)*Math.PI/4,dx=Math.sin(t),dy=-Math.cos(t);
    if(n){ray(g,x,y,x+dx*78,y+dy*78,12,ink);ray(g,x,y,x+dx*78,y+dy*78,7,paper)}
    else{ray(g,x+dx*70,y+dy*70,x+dx*93,y+dy*93,16,jade);shine(g,x+dx*84,y+dy*84,e.time)}
   }
   disk(g,x,y,22,ink);disk(g,x,y,16,edge);disk(g,x,y,8,sun);
   cursor(g,x,66,0);
   e.label(a?'빈 살 찾기':'자국 일치',x,294,a?cream:jade,18);
   if(s.i===i)e.label('▲   '+(i+1)+'번 바퀴   ▼',x,341,jade,20);
   if(i<2)e.label('→',x+133,y,cream,21);
  }
 }

 function medals(g,k,s,e,lib){
  const n=k+3,step=810/n;
  for(let i=0;i<n*2;i++){
   const x=75+step*(i%n+.5),y=i<n?99:276,id=lib.tags[k][i],found=s.opened.includes(id);
   const show=found||s.first===i||s.last.includes(i);
   panel(g,x-66,y-73,132,146,i===s.i,found?'#195347':show?'#513849':'#293245');
   if(show){
    stamp(g,['crescent','fish','maple','star','palm'][id],x,y-15,5);
    e.label(lib.signs[id]+(found?' ✓':''),x,y+48,found?jade:cream,17);
   }else{
    stamp(g,'tag',x,y-8,6,true);
    e.label('제 '+(i+1)+' 표',x,y+44,cream,16);
   }
   if(i===s.i)cursor(g,x,y-66,e.time);
  }
 }
 function tea(g,k,s,e,lib){
  const [a,b,d,target]=lib.stove[k];
  panel(g,80,53,284,263,false,'#3e2631');
  for(let i=-2;i<=2;i++)stamp(g,'flame',220+26*i,249-s.heat*3+Math.round(Math.sin(e.time*8+i)*4),i===0?6:4);
  rect(g,130,276,181,12,wood);rect(g,130,276,181,5,paper);
  stamp(g,'berry',223,130,7);
  for(let i=0;i<Math.abs(s.heat-target);i++){
   const t=i*1.77;shine(g,223+Math.sin(t)*66,132+Math.cos(t)*56,e.time+i);
  }
  panel(g,394,53,486,263,false,'#253544');
  e.label('온기   '+s.heat+'  /  '+target,634,93,cream,23);
  for(let i=0;i<16;i++)rect(g,432+i*26,131,21,42,i>=s.heat?'#0a1c2e':i<target?sun:'#f06856');
  cursor(g,432+(target-1)*26+11,114,0);
  for(const [i,n] of [a,b,d].entries()){
   const x=490+146*i;
   panel(g,x-62,216,124,76,s.i===i,'#4a3034');
   e.label(lib.tools[i],x,240,cream,19);e.label((n>0?'+':'')+n,x,270,n>0?sun:jade,19);
  }
 }
 function postbox(g,x,y,active){
  panel(g,x-26,y-24,52,52,active,'#b87c24');
  rect(g,x-19,y-11,38,8,ink);rect(g,x-6,y+3,12,12,sun);
 }
 function post(g,k,s,e,lib){
  const map=lib.woods[k],w=map[0].length,u=map.length===5?64:78;
  const X=i=>480+u*(i%w-(w-1)/2),Y=i=>185+u*(Math.floor(i/w)-(map.length-1)/2);
  panel(g,X(0)-u/2-13,Y(0)-u/2-13,u*w+26,u*map.length+26,false,ink);
  map.join('').split('').forEach((cell,i)=>{
   const x=X(i),y=Y(i);
   rect(g,x-u/2+2,y-u/2+2,u-4,u-4,cell==='#'?wood:'#204054');
   if(cell==='#'){
    for(let j=-1;j<=1;j++){
     rect(g,x-u/2+4,y+18*j-8,u-8,16,edge);rect(g,x-u/2+4,y+18*j-8,u-8,3,paper);
     rect(g,x+(j?8:-12),y+18*j-8,4,16,wood);
    }
   }else if(cell==='B'){
    postbox(g,x,y,s.stamp);
   }else if(cell==='L'&&!s.stamp)stamp(g,'leaf',x,y,4);
   else disk(g,x,y,3,blue);
  });
  const f=Math.min(1,e.elapsed/.28),prev=e.prev?.i??s.i;
  const x=X(prev)*(1-f)+X(s.i)*f,y=Y(prev)*(1-f)+Y(s.i)*f;
  stamp(g,'mail',x,y,4);if(s.stamp)stamp(g,'leaf',x+15,y+9,2);
  stamp(g,'leaf',146,154,5);e.label(s.stamp?'소인 완료':'잎 도장',146,219,s.stamp?jade:cream,20);
  postbox(g,815,155,s.stamp);e.label('금빛 우편함',815,219,sun,20);
 }
 const painters=[tiles,lanterns,tracks,medals,tea,post];
 function paint(g,c,k,s,e,lib){
  painters[c](g,k,s,e,lib);
 }
 function select(c,k,s,x,y,lib){
  const pick=i=>'pick'+i;
  if(c===0&&x>=317&&x<644&&y>=24&&y<351)return pick(Math.floor((x-317)/109)+3*Math.floor((y-24)/109));
  if(c===1&&x>=66&&x<894&&y>48&&y<335)return pick(Math.floor((x-66)*lib.lampCount(k)/828));
  if(c===2&&x>=83&&x<878&&y>46&&y<348)return pick(Math.floor((x-83)/265));
  if(c===3&&x>=75&&x<885&&y>20&&y<354)return pick(Math.floor((x-75)*(k+3)/810)+(y<187?0:k+3));
  if(c===4&&x>=417&&x<855&&y>204&&y<301)return pick(Math.floor((x-417)/146));
  if(c===5){
   const a=lib.woods[k],w=a[0].length,u=a.length===5?64:78;
   if(Math.abs(x-480)>=u*w/2||Math.abs(y-185)>=u*a.length/2)return;
   const dx=x-480-u*(s.i%w-(w-1)/2),dy=y-185-u*(Math.floor(s.i/w)-(a.length-1)/2);
   if(Math.max(Math.abs(dx),Math.abs(dy))<u/2)return;
   return Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
  }
 }
 return Object.freeze({paint,select,badge});
})();
