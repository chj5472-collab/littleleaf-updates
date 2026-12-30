'use strict';
// A string of kites over Nightpine. The preview and the flight share a curve.
// A miss costs nothing. Only LeafEpisodes owns history, storage and rewards.
(()=>{
const winds=[
 {name:'꽃게',height:3,tug:0,gust:0,rings:[.5]},
 {name:'날치',height:0,tug:4,gust:13,rings:[.41,1]},
 {name:'갈매기',height:4,tug:1,gust:-16,rings:[.29,.63,1]},
 {name:'종이배',height:1,tug:5,gust:18,rings:[.25,.55,.79,1]}
];
const X=174,Y=226,span=631,limit=5;
const own=n=>Number.isInteger(n)&&n>=0&&n<=limit;
const valid=s=>!!s&&Number.isInteger(s.step)&&!!winds[s.step]&&own(s.height)&&own(s.tug)&&
 typeof s.home==='boolean'&&(!s.home||s.step===winds.length-1);
const initial=()=>({step:0,tug:0,height:0,home:false});
const state=s=>valid(s)?s:initial();
const use=e=>e.key||'Space';
const position=u=>Math.round(X+span*u);
function level(s,u){
 const ripple=winds[s.step].gust;
 return Math.round(Y-(24+20*s.tug)*u-(8+22*s.height)*Math.sin(Math.PI*u)+ripple*Math.sin(2*Math.PI*u));
}
function points(s){
 const wind=winds[s.step],ideal={step:s.step,height:wind.height,tug:wind.tug};
 return wind.rings.map(u=>{
  const y=level(ideal,u),gap=level(s,u)-y;
  return {u,x:position(u),y,gap,hit:Math.abs(gap)<=12};
 });
}
const ready=s=>points(s).every(p=>p.hit);
const arrows={left:'←',right:'→',up:'↑',down:'↓'};
function next(s,k){
 const height=s.height+Number(k==='up')-Number(k==='down');
 const tug=s.tug+Number(k==='right')-Number(k==='left');
 if(own(height)&&own(tug))return {...s,height,tug};
}
function advice(s){
 if(ready(s))return 'use';
 let cost=Infinity,move;
 for(let height=0;height<=limit;height++)for(let tug=0;tug<=limit;tug++){
  const d=Math.abs(height-s.height)+Math.abs(tug-s.tug);
  if(d>=cost||!ready({...s,height,tug}))continue;
  cost=d;
  move=tug!==s.tug?tug>s.tug?'right':'left':height>s.height?'up':'down';
 }
 return move;
}

const replies=[
 '꽃게가 떴어요. 건너편에서 누가 양손으로 집게 흉내를 내요.',
 '날치가 꼬리를 흔들자 아이들이 부두 끝까지 뛰어나왔어요.',
 '갈매기가 날개를 폈어요. 마지막은 밥상 밑에 그려져 있던 배예요.',
 '돛 위에 작은 등 둘이 켜졌어요. 건너편에서도 불빛이 춤을 춰요.'
];
function act(s,k){
 const a=state(s);
 if(a.home)return;
 if(k==='use'){
  const miss=points(a).find(p=>!p.hit);
  if(miss)return {fx:'bad',note:'연은 아직 제 손에 있어요. '+(miss.u===1?'맨 끝의 ':'')+'금빛 고리보다 빛줄기가 '+(miss.gap>0?'낮아요.':'높아요.')};
  const won=a.step===winds.length-1;
  Object.assign(s,a,{step:won?a.step:a.step+1,home:won});
  return {won,note:replies[a.step],fx:'good'};
 }
 if(!Object.hasOwn(arrows,k))return;
 const n=next(a,k);
 if(!n)return {fx:'bad',note:'이쪽으로는 더 움직이지 않아요. 다른 쪽을 조절해 보세요.'};
 Object.assign(s,n);
 if(ready(s))return {note:'고리가 전부 옥빛이에요. 이제 연을 띄우세요!',fx:'chime'};
 const gained=points(s).filter(p=>p.hit).length>points(a).filter(p=>p.hit).length;
 return {fx:gained?'chime':'move'};
}
function hint(s,e){
 const k=advice(state(s));
 return k==='use'?use(e)+'로 연을 띄워 보세요.':arrows[k]+' '+({
  right:'시위를 한 칸 당겨 끝을 높이세요.',left:'시위를 한 칸 풀어 끝을 낮추세요.',
  up:'활을 한 칸 들어 가운데를 높이세요.',down:'활을 한 칸 내려 가운데를 낮추세요.'
 })[k];
}
function click(s,x,y){
 if(y<316||y>366||x<12||x>948)return;
 if(x>=666)return 'use';
 if(x>=338&&x<656)return x<497?'down':'up';
 if(x<=328)return x<170?'left':'right';
}
const ink='#12182c',plum='#482838',light='#fff4cc',gold='#ffc452',warm='#ed8c36',aqua='#67ffe7';
function r(g,x,y,w,h,c){
 g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);
}
function frame(g,x,y,w,h,b,c,d=2){
 r(g,x+4,y,w-8,h,b);r(g,x,y+4,w,h-8,b);
 r(g,x+3+d,y+d,w-6-2*d,h-2*d,c);r(g,x+d,y+3+d,w-2*d,h-6-2*d,c);
}
function ray(g,x,y,a,b,c,d=2){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-a),Math.abs(y-b))/d));
 for(let i=0;i<=n;i++)r(g,x+(a-x)*i/n,y+(b-y)*i/n,d,d,c);
}
function star(g,x,y,n,c){
 r(g,x-n,y-3*n,2*n,n*6,c);r(g,x-3*n,y-n,6*n,2*n,c);
 r(g,x-n,y-n,2*n,2*n,'#fffdee');
}
const colors={X:ink,B:'#6a3735',O:'#ee7e33',Y:'#ffca4f',W:'#fff6cf',R:'#d74a43',T:'#28b3bb',G:'#8cf3dc',A:'#17719b',V:'#8994ea'};
const paper=[
 [
  '..XX...........XX..',
  '.XYX.X.......X.XYX.',
  'XWOXXRX.....XRXOWX.',
  'XYOOORX.....XROOYX.',
  '.XRRRX.XX.XX.XRRRX.',
  '..XXOX.XW.XW.XOXX..',
  '.XX.XOXOXXOOXOX.XX.',
  'XORXXOYYYYYYYOXXROX',
  'XXX.XYWWWWWWWYX.XXX',
  '.XXXOXOYYYYYOXOXXX.',
  'XORX.XOOOOOOOX.XROX',
  'XXX.XOXXXXXXXOX.XXX',
  '...XRX.......XRX...',
  '...XX.........XX...'
 ],[
  '.........XX........',
  '........XGGXX......',
  '.......XGWWGTX.....',
  '..XX..XTXXXXXXX....',
  '..XGXXXTGGGGGGTXX..',
  '..XAGGGGWWGTGWWGTX.',
  '...XATWWGGGWWXWWAX.',
  '..XGATGGGGGWWWWWWX.',
  '..XAXXTAAWYYYYWOX..',
  '.XX...XXTWWTOOXX...',
  '.......XTGWAAX.....',
  '.......XGGAXX......',
  '.......XAXX........',
  '.......XX..........'
 ],[
  '.XXX...............',
  '..XGXX....XX.......',
  '..XWWGXX..XWXX.....',
  '...XWWWWXXGWWXX....',
  '...XGWWWGWWGGWXXX..',
  '....XWGWWGGGWXWWX..',
  '.XXXXGWWWWWWWWWYOO.',
  '..XWWWWWGAAAAAAXX..',
  '.XAXXXAAGGWWXX.....',
  'XX....XXGWWVXX.....',
  '........XVWWWXX....',
  '.........XAVWWXX...',
  '..........XXAVWXX..',
  '............XXXXX..'
 ],[
  '........XX.........',
  '........XRYRX......',
  '.......XBX.........',
  '......XWBXX........',
  '.....XYWBXGX.......',
  '....XWWYBXWGX......',
  '...XYWWWBYWWGX.....',
  '..XWWYWWBXWWWWX....',
  '.XXXXXXXXXXXXXXX...',
  '...XWYXXBXXYWX.....',
  'XXXOOOXXBXXOOOXXXXX',
  '.XYOYYYYYYYYYYYOOX.',
  '..XTYRTRTRTRTRTAX..',
  '...XXAATAAAATAXX...',
  '.....XXXXXXXXX.....'
 ]
];
function kite(g,id,x,y,d,t){
 const body=paper[id],cy=y-body.length*d/2;
 for(let i=0;i<6;i++){
  const dx=Math.sin(t*3+i*.6)*d*1.4;
  r(g,x+dx-d*.5,y+(body.length/2+i)*d-d,d,d,i%2?gold:'#eb6640');
 }
 for(let j=0;j<body.length;j++)for(let i=0;i<body[j].length;i++){
  const col=colors[body[j][i]];if(col)r(g,x+(i-9.5)*d,cy+j*d,d,d,col);
 }
 if(id===3){
  for(const dx of [-5,3]){
   const v=Math.sin(t*5+dx)>0;
   r(g,x+dx*d,cy+9*d,2*d,d,v?'#fffef5':gold);
   r(g,x+dx*d,cy+10*d,2*d,d,v?gold:warm);
  }
 }
}
function icon(g,t=0){
 kite(g,3,52,39+Math.sin(t*2),5,t);
 star(g,18,21,2,aqua);star(g,85,28,2,gold);
}

// Night at the landing. The lit boats never blink out after the fourth light.
function sky(g,t){
 r(g,0,0,960,376,'rgba(14,21,54,.86)');
 for(let i=0;i<9;i++){
  const y=52+18*i;
  r(g,0,y,960,18,'rgba(65,121,181,'+(.08+.076*i)+')');
 }
 for(let i=0;i<98;i++){
  const x=(159*i+17*i*i)%957,y=(i*71)%178;
  if(i%11===0)star(g,x,y,1,i%2?gold:aqua);
  else r(g,x,y,2,2,Math.sin(t*2+i*2)>0?'#95d6de':'#476792');
 }
 for(let j=-14;j<14;j++){
  const w=2*Math.round(Math.sqrt(14*14-(j+.5)**2));
  const cut=2*Math.round(Math.sqrt(Math.max(0,14*14-(j+5)**2)));
  r(g,888-w,80+j*2,Math.min(2*w,Math.max(0,12+w-cut)),2,'#ffe7ab');
 }
 for(let k=0;k<2;k++)for(let x=0;x<960;x+=8){
  const h=Math.floor((Math.sin(.014*x+2*k)+Math.sin(.036*x+4*k)*.4)*6+17-k*8);
  r(g,x,213-h*2,8,h*2,k?'#223965':'#33507d');
 }
 r(g,0,213,960,98,'#174265');
 r(g,0,213,960,7,'#297397');
 for(let i=0;i<125;i++){
  const y=216+13*i%95;
  r(g,(i*87+19*i*i+Math.round(t*(i%4+3)))%970-14,y,5+i%21,2,i%3?'#235c82':'#4383a0');
 }
 for(let i=0;i<13;i++)r(g,885+Math.sin(t+i*6)*10-i,221+7*i,8+i*2,2,i%2?'#ecdb9c':'#95bfc2');
}
function littleDock(g,x,y,t,won){
 // Raised planks and the row of children on the far shore.
 for(let i=0;i<4;i++){
  r(g,x+i*20,y,4,15,ink);r(g,x+i*20,y,2,11,'#a86e43');
 }
 r(g,x-5,y-4,77,7,ink);r(g,x-5,y-4,77,2,'#cc8147');
 for(let i=0;i<3;i++){
  const u=x+7+i*23,v=y-5-(won?Math.max(0,Math.round(Math.sin(t*6+i)*5)):0);
  r(g,u-5,v-21,11,8,ink);r(g,u-3,v-18,8,6,'#e79563');
  r(g,u-4,v-12,9,8,['#fa9c3f','#5ddbc0','#e46d85'][i]);r(g,u-3,v-4,3,4,ink);r(g,u+2,v-4,3,4,ink);
  const w=Math.round(Math.sin(t*6+i)*3);
  ray(g,u-5,v-11,u-9,v-15+w,'#fad193');
  ray(g,u+5,v-11,u+8,v-15-w,'#fad193');
  if(won)star(g,u+9,v-21-w,1,gold);
 }
}
function coast(g,t,count,won){
 // The hamlet lies behind the children. Its four landings are all on one pier.
 for(let i=0;i<24;i++){
  const x=444+i*22;
  const y=225+Math.round(Math.sin(i*2.33)*5);
  if(i%3===0){
   const h=7+(i*13)%6;
   r(g,x,y-3*h,4,3*h,'#102848');
   for(let j=0;j<h;j++)r(g,x-j-3,y-3*h+j*3,6+j*2,3,'#16335a');
  }else{
   r(g,x-9,y-15,21,15,'#1f2d49');
   for(let j=0;j<6;j++)r(g,x-3-j*2,y-27+j*2,6+j*4,2,'#794745');
   r(g,x-5,y-12,4,6,'#ffb64c');r(g,x+4,y-12,4,6,'#fdc56b');
  }
  r(g,x-12,y,24,243-y,'#183253');
  r(g,x-12,y,24,3,'#2b5263');
 }
 r(g,445,244,463,5,'#34263a');r(g,446,244,460,2,'#996345');
 for(let i=0;i<4;i++){
  const x=470+111*i,y=264+6*(i%2)+Math.round(2*Math.sin(t*2+i));
  littleDock(g,x+12,250,t+i,won);
  r(g,x-19,y-14,2,16,ink);
  for(let j=0;j<5;j++)r(g,x-18+j*2,y-16+3*j,4+j*2,3,'#e7c9a0');
  r(g,x-31,y,65,4,ink);r(g,x-27,y+4,55,3,'#a35c3c');r(g,x-22,y+7,45,3,plum);
  r(g,x+10,y-17,2,17,ink);frame(g,x+5,y-17,11,14,'#9e462a',gold);r(g,x+8,y-15,4,8,light);
  for(let j=0;j<5;j++)r(g,x+2+Math.sin(j+t*3)*6,y+13+4*j,11-j,2,j%2?'#dc955b':'#ffe284');
  if(i<count)star(g,x-8,y-29+Math.sin(i+t*4)*3,1,aqua);
 }
}
function jetty(g,s,e){
 const t=e.time||0;
 for(const x of [4,60,122,174]){
  r(g,x,271,14,43,ink);r(g,x+2,273,7,39,'#6d4050');
  r(g,x-3,285,20,4,'#b3693a');r(g,x-2,291,19,3,gold);
 }
 frame(g,-4,268,212,15,ink,'#864830');
 for(let i=0;i<5;i++){
  r(g,1+i*41,269,39,4,'#e69955');r(g,10+i*41,275,17,2,'#ba643e');
 }
 const pull=s.tug,pitch=s.height;
 // The hero operates a kite launcher on a wooden rest.
 const l=127,rise=197-pitch*3,anchor=148-pull*4;
 r(g,141,225,10,43,ink);r(g,144,229,4,37,'#ab633b');
 ray(g,119,263,144,245,'#a56341',4);ray(g,147,245,169,263,'#a56341',4);
 frame(g,108,259,72,9,ink,'#c87337',1);
 ray(g,l,rise,anchor,Y,light);ray(g,anchor,Y,l,257,light);
 for(let i=0;i<18;i++){
  const a=i/17;
  const x=l+37*Math.sin(Math.PI*a),y=rise+(257-rise)*a;
  r(g,x-3,y-3,8,8,plum);r(g,x,y,4,4,i%4?warm:gold);
 }
 ray(g,anchor,Y,X,Y,gold,3);
 if(!s.home)kite(g,s.step,149,217,2,t);
 const release=e.action==='use'&&valid(e.prev)&&e.prev.step+1===s.step+Number(s.home);
 const recoil=release&&e.elapsed<.45?Math.sin(e.elapsed/.45*Math.PI):0;
 e.actor(75-pull*2-11*recoil,269,1,18*recoil,.92);
 for(let i=0;i<4;i++){
  const y=292+6*i;
  r(g,162+i*7,y,53-i*3,3,i%2?'#418bae':'#276182');
 }
}
function halo(g,p,t){
 const {x,y,hit}=p,col=hit?aqua:gold;
 for(let i=0;i<28;i++){
  const a=i*Math.PI/14;
  const xx=x+Math.cos(a)*18,yy=y+Math.sin(a)*18;
  r(g,xx-3,yy-3,7,7,ink);r(g,xx-2,yy-2,5,5,col);
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+t*.8;
  r(g,x+Math.cos(a)*19-1,y+Math.sin(a)*19-1,3,3,light);
 }
 if(hit)star(g,x,y,2,'#fffbdc');
 else {
  const d=p.gap>0?-1:1;
  for(let i=0;i<3;i++)r(g,x-i*2-1,y+d*(6-i*3),3+4*i,3,light);
 }
}
function trace(g,s,e){
 const t=e.time||0,pts=points(s),lit=pts.every(p=>p.hit);
 for(const p of pts)halo(g,p,t);
 for(let i=0;i<=99;i++){
  const u=i/99,x=position(u),y=level(s,u),flash=(i+100-Math.floor(34*t)%100)%16===0;
  r(g,x-2,y-2,5,5,ink);r(g,x-1,y-1,3,3,lit?light:'#92f7ff');
  if(flash)star(g,x,y,1,lit?gold:aqua);
 }
 const last=level(s,1);
 star(g,position(1),last,2,lit?gold:aqua);
}
function showKites(g,s,e){
 const t=e.time||0,n=s.home?4:s.step;
 const recent=e.action==='use'&&valid(e.prev)&&s.step+Number(s.home)===e.prev.step+1;
 for(let i=0;i<n;i++){
  const flying=recent&&i===n-1;
  const f=flying?Math.min(1,e.elapsed/.92):1;
  const d=s.home?(i===3?8:4):3;
  let x=s.home?[105,281,447,656][i]:53+94*i;
  let y=(s.home?[95,59,99,108][i]:48+(i%2)*29)+Math.sin(t*2+i)*5;
  if(f<1){
   const u=Math.min(1,f/.68),w=Math.max(0,(f-.68)/.32);
   x=x*w+position(u)*(1-w);y=y*w+level(e.prev,u)*(1-w);
   for(let j=0;j<7;j++)star(g,x-5-j*4,y+Math.sin(t*9+j)*7,1,j%2?aqua:gold);
  }
  kite(g,i,x,y,f<.68?3:d,t+i);
  if(s.home)for(let k=0;k<6;k++){
   const a=k*Math.PI/3+t*.34;
   star(g,x+Math.sin(a)*(d*11+6),y+Math.cos(a)*d*10,1,k%2?gold:aqua);
  }
 }
}

function controls(g,s,e){
 r(g,0,308,960,68,'#111e33');r(g,0,308,960,2,'#b28153');
 if(s.home){
  e.label('아이들이 세는 배가 한 척 늘었어요.',480,343,light,22);
  return;
 }
 const advise=e.advised?advice(s):'';
 for(let i=0;i<2;i++){
  const a=i?338:12,v=i?s.height:s.tug,ks=i?['down','up']:['left','right'];
  frame(g,a,316,316,50,'#896749','#1c3744');
  for(let j=0;j<2;j++){
   const x=a+6+258*j,k=ks[j],lit=advise===k;
   frame(g,x,321,46,40,lit?gold:'#417d78',lit?'#885431':'#255153');
   e.label(arrows[k],x+23,341,light,23);
  }
  e.label(i?'가운데':'끝',a+90,341,light,17);
  for(let j=0;j<=limit;j++)r(g,a+131+j*21,351-j*3,16,5+j*3,j<=v?i?aqua:gold:'#446677');
 }
 const lit=ready(s);
 frame(g,666,316,282,50,lit?gold:'#8d7654',lit?'#216751':'#303543');
 const key=use(e);
 e.label((key.length>8?'':key+' · ')+winds[s.step].name+' 연 띄우기',807,341,lit?light:'#dfdccf',18);
}
function draw(g,s,e){
 const a=state(s),t=e.time||0;
 sky(g,t);coast(g,t,a.home?4:a.step,a.home);jetty(g,a,e);
 if(!a.home)trace(g,a,e);
 showKites(g,a,e);controls(g,a,e);
}
const scene={
 title:'다섯 번째 배',goals:['꽃게의 집게','날치의 꼬리','갈매기 날개','등불 두 개'],
 doneTitle:'우리도 무사해요',initial,valid,act,draw,hint,click,
 start:'바람길을 따라 빛줄기가 지나면 금빛 고리가 옥빛으로 변해요.',
 help:(s,e)=>'← → 끝 높이 · ↑ ↓ 가운데 높이 · 고리가 모두 옥빛이 되면 '+use(e),
 advice:s=>advice(state(s))
};
window.LeafHearth.register('nightpine',{
 scene,icon,token:'등불 종이배',
 intro:[
  '저 꼬마 좀 봐. 부두 끝에 서서 아직도 배를 세고 있어.',
  '@넷 다 닿았는데요. 뭘 빠뜨렸나?',
  '밥상 밑에 그려 둔 배 말이야. 맨 끝에 누가 탔는지 봤어?',
  '@검은 망토에… 그 옆에 그린 게 제 활이었어요?',
  '그럼. 저 애가 보기엔 우리 둘이 아직도 바다 한가운데 있을걸.',
  '@저기 걸린 연 좀 빌려도 돼요? 시위에 걸면 높이 띄울 수 있어요.',
  '마침 배 모양이 하나 남았어. 돛에 작은 등도 달 수 있겠네.',
  '@그럼 두 개 달아 주세요. 그동안 제가 작은 연부터 띄워 볼게요.'
 ],
 ask:'건너편 아이들에게 두 사람도 무사하다고 전할까요?',
 accept:'시위에 연줄을 건다',
 brief:[
  '내가 한번 해 볼게. 그동안 여기 등 두 개만 잡아 줘.',
  '@서린 씨, 연을 이쪽으로 조금만 기울여 보세요. 둘 다 보이게요.'
 ],
 ending:[
  '하나, 둘, 셋, 넷… 저 녀석 손가락 하나 더 폈어. 봤어?',
  '@다섯. 우리가 탄 배까지 셌네요.',
  '다른 애들은 다 뛰는데 혼자 저렇게 서서 몇 번을 세더라.',
  '@이제 저 애도 뛰어요. 날치보다 높이 뛰겠는데요?',
  '아까 배에서 내릴 때 손을 놓으려니까 그러더라. 나도 어른을 세어 봐도 되냐고.',
  '@저도 지금 한 분 세어 봤는데요.',
  '달랑 하나 세는 데 뭐가 그렇게 오래 걸려?',
  '@그 한 분이 자꾸 배에 남아서 맨 마지막에 내리시잖아요.'
 ],
 after:[
  '어제는 저 배에 등을 하나 더 달아 놨더라. 아침엔 또 없어졌고.',
  '@벌써 꺼졌어요?',
  '애가 떼어 갔어. 아버지가 고기잡이 나가셨거든. 저녁에 돌아오면 다시 켠대.',
  '@그럼 저녁엔 세 개가 켜지겠네요. 저도 여기서 같이 기다릴게요.'
 ]
});
})();
