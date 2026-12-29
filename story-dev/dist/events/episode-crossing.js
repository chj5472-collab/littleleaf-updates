'use strict';
// The river lock and the evacuation carts. Only act mutates the saved puzzle.
// Every height, wheel angle and pose below is derived from a checkpoint.
(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const phase=e=>smooth(e.elapsed/.34), response=(note,fx='move')=>({note,fx});
const wrong=note=>response(note,'bad'), good=note=>response(note,'good');
const win=note=>({won:true,note,fx:'chime'});
const ink='#271c28', wood='#864434', light='#e3924d', ivory='#fff1c4', gold='#ffd671', jade='#72f4d7';
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
const noise=i=>((Math.imul(i+189,2654435761)>>>13)%257)/257;
// Opaque pixel clusters keep the furniture legible over changing field art.
function box(g,x,y,w,h,c){
 if(w<=0||h<=0)return;
 g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
function stroke(g,x,y,u,v,c,w=2){
 const n=Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))/2)||1;
 g.fillStyle=c;
 for(let i=0;i<=n;i++)g.fillRect(Math.round(mix(x,u,i/n)-w/2),Math.round(mix(y,v,i/n)-w/2),w,w);
}
function oval(g,x,y,w,h,c){
 if(w<=0||h<=0)return;
 const step=h>=8?2:1;
 g.fillStyle=c;
 for(let i=-h;i<h;i+=step){
  const len=Math.round(w*Math.sqrt(Math.max(0,1-((i+step/2)/h)**2)));
  g.fillRect(Math.round(x-len),Math.round(y+i),2*len,step);
 }
}
function plaque(g,x,y,w,h,active=false){
 box(g,x+3,y,w-6,h,ink);box(g,x,y+3,w,h-6,ink);
 box(g,x+4,y+2,w-8,h-4,active?gold:'#a97345');box(g,x+2,y+4,w-4,h-8,active?gold:'#a97345');
 box(g,x+5,y+4,w-10,h-8,active?'#194e44':'#132e32');box(g,x+4,y+5,w-8,h-10,active?'#194e44':'#132e32');
 box(g,x+7,y+4,w-14,2,active?'#619b77':'#2b5353');
}
function tag(g,e,text,x,y,w,active=false,color=ivory){
 plaque(g,x-w/2,y-15,w,30,active);
 e.label(text,x,y+1,active?gold:color,17);
}
function marker(g,x,y,t,lit){
 y+=Math.round(3*sin(t*5));
 for(let i=0;i<6;i++){
  box(g,x-13+2*i,y+2*i,26-4*i,3,ink);
  box(g,x-10+2*i,y+2*i,20-4*i,2,lit?gold:jade);
 }
 if(lit){box(g,x-3,y-13,6,10,gold);box(g,x-1,y-12,2,7,ivory)}
}
function plank(g,x,y,w,h,seed=0){
 box(g,x,y,w,h,ink);box(g,x+2,y+2,w-4,h-4,wood);
 box(g,x+2,y+2,w-4,3,light);box(g,x+3,y+2,w*.63,1,ivory);
 box(g,x+2,y+h-5,w-4,3,'#562d2b');
 for(let i=0;i<4;i++)box(g,x+4+noise(seed+i)*w*.5,y+5+i%2*3,w*(.09+.27*noise(i-seed)),2,i%2?'#a85f39':'#65352c');
 for(const end of [x+5,x+w-9]){box(g,end,y+5,4,5,ink);box(g,end,y+5,3,2,'#dbbb87')}
}
function flower(g,x,y,n=1){
 stroke(g,x,y,x+3*n,y-14*n,'#4e792d',3*n);box(g,x-6*n,y-9*n,7*n,4*n,'#a7cb42');
 for(let i=0;i<5;i++)oval(g,x+(3+5*cos(i*1.256))*n,y+(-15+5*sin(i*1.256))*n,3*n,3*n,ivory);
 oval(g,x+3*n,y-15*n,3*n,3*n,'#ff9c24');
}
function wheel(g,x,y,r,angle,brass=false){
 oval(g,x,y,r,r,ink);oval(g,x,y,r-2,r-2,brass?'#efab43':'#b76335');
 oval(g,x,y,r-5,r-5,'#432535');oval(g,x,y,r-7,r-7,'#221e29');
 for(let i=0;i<8;i++){
  const a=angle+i*pi/4,u=cos(a)*(r-4),v=sin(a)*(r-4);
  stroke(g,x,y,x+u,y+v,'#763827',4);
  stroke(g,x,y-1,x+u,y+v-1,i===1?gold:'#e69750');
 }
 oval(g,x,y,7,7,ink);oval(g,x,y,5,5,'#b46d36');box(g,x-3,y-4,6,4,gold);
}
function rope(g,x,y,u,v,sag,c=gold){
 let a=x,b=y;
 for(let i=1;i<=12;i++){
  const f=i/12,m=mix(x,u,f),n=mix(y,v,f)+sag*4*f*(1-f);
  stroke(g,a,b,m,n,ink,5);stroke(g,a,b,m,n,i%2?c:'#ce8741',3);a=m;b=n;
 }
}
function bell(g,x,y,t,ring=0){
 box(g,x-3,y-16,6,16,ink);box(g,x-1,y-14,2,12,gold);
 oval(g,x,y+11,4,4,'#ffcd58');oval(g,x,y,11,11,ink);oval(g,x,y,8,9,'#da862d');
 box(g,x-7,y,15,8,'#e3a642');box(g,x-5,y-4,4,8,'#fff197');
 box(g,x-13,y+6,26,6,ink);box(g,x-11,y+6,22,3,gold);
 for(let i=0;i<ring;i++)for(let d of [-1,1]){
  const r=17+i*7+Math.floor(3*sin(5*t));
  for(let j=-5;j<=5;j++)box(g,x+d*r*cos(j*.14),y+r*sin(j*.14),3,3,ivory);
 }
}
function post(g,x,y,h){
 box(g,x-8,y-h,16,h,ink);box(g,x-6,y-h+2,12,h-3,'#7b4130');box(g,x-5,y-h+3,4,h-4,light);
 box(g,x-10,y-h-4,20,7,ink);box(g,x-8,y-h-2,16,3,'#dca15e');
 for(let j=0;j<3;j++)box(g,x-9,y-h+7+j*4,18,3,j===1?'#b97739':gold);
}
function walk(e,a,b,t,scale=.7,lift=0){
 const d=Math.hypot(a[0]-b[0],a[1]-b[1]);
 const x=mix(a[0],b[0],t),y=mix(a[1],b[1],t)-lift*sin(t*pi);
 oval(e.g,x,y+1,23,4,'#15132485');
 e.actor(Math.round(x),Math.round(y),a[0]===b[0]?(e.action==='left'?-1:1):Math.sign(b[0]-a[0]),t<1?d*t:0,scale);
}
// The two lower pools (indices 1 and 2) share a gate. Each has its own
// lock to the upper reservoir (0). Moving one notch conserves total water.
const initialWater=[[0,3,1],[4,1,1],[3,1,2]];
const locks={rope:[153,184],gate:[480,184],west:[330,94],post:[480,94],east:[630,94]};
const links={rope:{right:'gate'},gate:{left:'rope',up:'post'},post:{down:'gate',left:'west',right:'east'},west:{right:'post'},east:{left:'post'}};
const edges={west:[0,1],east:[0,2],gate:[1,2]};
const stations={rope:'밧줄',gate:'아래 수문',west:'왼쪽 수문',post:'기둥',east:'오른쪽 수문'};
const waterState=step=>({step,at:'rope',levels:initialWater[step].slice(),tied:step!==2});
const isReady=s=>s.tied&&s.levels[1]===2&&s.levels[2]===2;
function transfer(s){
 const q=s.levels.slice(),pair=edges[s.at];
 if(pair){
  const [a,b]=pair,delta=Math.sign(q[b]-q[a]);q[a]+=delta;q[b]-=delta;
 }
 return q;
}
function waterTarget(s,e){
 if(isReady(s))return 'rope';
 if(!s.tied)return ['archer','warrior'].includes(e.job)?'gate':'post';
 // If the levels differ from 2, at least one pair differs by two.
 // Picking that pair avoids oscillations after an accidental extra turn.
 return ['gate','west','east'].find(id=>{
  const [a,b]=edges[id];return (a!==0||s.step>0)&&Math.abs(s.levels[a]-s.levels[b])>=2;
 })||'gate';
}
function towards(s,id){
 if(id===s.at)return 'use';
 if(s.at==='rope')return 'right';
 if(s.at==='west')return 'right';
 if(s.at==='east')return 'left';
 if(s.at==='gate')return id==='rope'?'left':'up';
 return id==='west'?'left':id==='east'?'right':'down';
}
function waterHint(s,e){
 const where=waterTarget(s,e),a=towards(s,where);
 if(a!=='use')return {left:'왼쪽으로 한 걸음 가세요.',right:'오른쪽으로 한 걸음 가세요.',up:'사다리에서 ↑를 눌러 위로 올라가세요.',down:'기둥 옆에서 ↓를 눌러 아래로 내려가세요.'}[a];
 if(!s.tied)return where==='gate'?(e.job==='archer'?'아래 수문에서 매듭을 쏴 노끈을 내리세요.':'아래 수문을 잡아 문틈을 막으세요.'):'기둥의 노끈을 내려 새는 문을 고정하세요.';
 return where==='rope'?'이제 밧줄을 당겨 배를 건너 보내세요.':stations[where]+'을 한 번 돌려 물 한 칸을 보내세요.';
}
function waterAct(s,a,e){
 if(s.done)return win('뱃전에 작은 발자국이 남았어요.');
 if(a!=='use'){
  const next=links[s.at][a];
  if(!next||(next==='post'&&!s.step))return wrong(!s.step?'첫 여울에서는 아래 수문만 쓰면 돼요.':a==='up'||a==='down'?'가운데 사다리에서 오르내릴 수 있어요.':'여기서 더 갈 수 없어요.');
  s.at=next;
  if(!s.tied&&next==='gate'&&e.job==='fighter')return response('손바닥에 떨림이 와요. 위에서 문을 고정해야겠어요.');
  return response(next==='rope'?'밧줄을 당기면 배가 건너가요.':next==='post'?(s.tied?'두 수문 사이예요. 왼쪽이나 오른쪽으로 가세요.':'노끈이 기둥에 감겨 있어요.'):stations[next]+' 앞이에요.');
 }
 if(s.at==='rope'){
  if(!isReady(s))return wrong(!s.tied?'아래 수문 틈으로 물이 새고 있어요.':s.levels[1]!==s.levels[2]?'배가 기울어요. 양쪽 물높이를 맞춰 주세요.':'뱃바닥이 돌에 닿아요. 양쪽 모두 두 칸이 필요해요.');
  if(s.step===2){s.done=true;return win('종이 울려요. 뱃전에 작은 발자국이 하나 남았어요.')}
  Object.assign(s,waterState(s.step+1));
  return good(s.step===1?'첫 여울을 건넜어요. 위쪽 두 수문으로 물을 나눠 보세요.':'마지막 여울이에요. 아래 수문에 물이 새요!');
 }
 if(!s.tied){
  if(s.at==='post'||s.at==='gate'&&['warrior','archer'].includes(e.job)){
   s.tied=true;
   return good(s.at==='post'?'노끈을 단단히 묶었어요. 이제 물이 새지 않아요.':e.job==='archer'?'화살로 매듭을 끊었어요. 노끈이 문을 붙잡아요.':'몸으로 문을 받치고 잠금쇠를 끼웠어요.');
  }
  return wrong('보낸 물이 되돌아와요. 사다리 위 기둥의 노끈을 내리세요.');
 }
 if(s.at==='post')return response('왼쪽과 오른쪽 수문은 각각 윗못과 이어져요.');
 const levels=transfer(s);
 if(s.levels.every((v,i)=>v===levels[i]))return response(isReady(s)?'수문이 열렸어요. 왼쪽 밧줄을 당기세요.':'양쪽이 똑같이 얕아요. 윗못의 물을 끌어오세요.');
 s.levels=levels;
 return isReady(s)?good('흰 선이 나란해졌어요. 왼쪽 밧줄을 당기세요!'):response('물 한 칸이 옮겨 갔어요. 두 수로의 흰 선을 맞춰 보세요.');
}
function deck(g,x,y,w){
 box(g,x,y+6,w,10,'#2f1d27');
 for(let u=x;u<x+w-5;u+=55)plank(g,u,y,Math.min(55,x+w-u),13,u);
}
function gateWheel(g,x,y,t,angle){
 post(g,x,y,36);wheel(g,x,y-27,20,angle,true);
 for(let i=0;i<4;i++){
  const a=angle+i*pi/2;
  oval(g,x+cos(a)*21,y-27+sin(a)*21,4,4,ink);
  oval(g,x+cos(a)*21,y-27+sin(a)*21,3,3,gold);
 }
}
function ferry(g,x,y,t,ring,landed){
 // Bamboo ribs, paper awning, ferryman and an empty slatted seat.
 const b=y+sin(t*2.4)*2;
 oval(g,x,b+7,114,6,'#123753');
 for(let j=0;j<4;j++)box(g,x-78+8*sin(t+j),b+12+j*5,152-j*30,2,'#71d9ce99');
 stroke(g,x-67,b-22,x-112,b+10,ink,5);stroke(g,x-67,b-22,x-112,b+10,light);
 stroke(g,x-105,b+4,x-115,b+11,'#ad6338',5);
 oval(g,x-63,b-23,10,15,ink);box(g,x-70,b-28,14,15,'#355668');
 box(g,x-68,b-40,14,13,ink);box(g,x-64,b-38,11,10,'#e5a368');box(g,x-57,b-36,2,3,ink);
 box(g,x-61,b-29,5,4,'#fcdaaa');stroke(g,x-67,b-26,x-77,b-16,wood,5);
 for(let i=0;i<5;i++)box(g,x-65-i*4,b-48+2*i,4+i*8,3,i%2?light:gold);
 box(g,x-84,b-39,40,3,ink);
 for(let k of [-35,25]){post(g,x+k,b-10,41);if(k===25)bell(g,x+42,b-29,t,ring)}
 box(g,x-40,b-56,90,7,ink);
 for(let i=0;i<8;i++){
  const w=28+3*i;box(g,x+4-w,b-69+2*i,w*2,3,i%2?'#995232':'#d58742');
  box(g,x+6-w,b-69+2*i,5,2,gold);
 }
 box(g,x-45,b-53,98,6,ink);box(g,x-43,b-52,94,2,gold);
 for(let u=-40;u<49;u+=8)box(g,x+u,b-49,5,6,'#e0aa53');
 plank(g,x-26,b-21,47,10,3);
 if(landed){oval(g,x+1,b-24,4,6,'#73f9f3');box(g,x+5,b-31,4,3,ivory)}
 for(let i=0;i<11;i++){
  const w=109-i*3;
  box(g,x-w,b-15+i*2,2*w,3,i%4===0?ink:i%4===1?'#cf7644':'#724136');
 }
 for(const k of [-1,1]){
  stroke(g,x+k*86,b-12,x+k*114,b-23,ink,9);stroke(g,x+k*86,b-14,x+k*114,b-25,light,4);
  box(g,x+k*112-3,b-28,7,7,gold);
 }
 box(g,x-84,b-4,168,3,ivory);
}
function drawPool(g,e,i,v,t){
 const x=i===1?0:484,w=476,y=370-32*v,side=i===1?37:919;
 box(g,x,199,w,177,'#0b364061');
 for(let k=0;k<10;k++){
  const n=x+noise(k+270)*465,h=12+noise(k+1)*34;
  oval(g,n,368,34,h,'#314351');oval(g,n,365,29,h-4,'#5e6470');
 }
 box(g,x,y,w,376-y,'#156374df');
 for(let k=0;k<25;k++){
  const n=x+6+noise(k*33+1)*408+sin(t+3*k)*9,m=y+7+noise(k+3)*(368-y);
  box(g,n,m,6+noise(k+87)*42,2,k%5?'#2e97a4':'#69c9c4');
 }
 for(let u=0;u<w;u+=8){
  const rise=2*Math.round(sin(t*2+u*.055)+sin(t+u*.022));
  box(g,x+u,y+rise,8,5,'#48bbb9');box(g,x+u,y+rise,8,2,'#bdf9d7');
 }
 for(let k=0;k<4;k++)box(g,x,356+k*5,w,5,['#11455f66','#10345088','#112947aa','#10233edb'][k]);
 for(let n=0;n<10;n++)box(g,x+12+n*49,304,29,3,'#ffffcdbe');
 post(g,side,376,146);
 for(let n=1;n<=4;n++){
  const h=370-32*n;
  box(g,side-10,h,20,4,ink);box(g,side-9,h,18,2,n===2?gold:ivory);
 }
 const d=i===1?1:-1;
 e.label('목표',side+d*35,307,gold,17);
 const text=i===1?'왼쪽':'오른쪽';
 // The ferry sits as low as y=338. Keep gauges beside its entire wake.
 tag(g,e,text+'  '+Math.round(v)+'칸',i===1?114:844,351,120,Math.round(v)===2);
}
function waterDraw(g,s,env){
 const e={...env,g},t=e.time,p=e.prev,transit=p&&p.at==='rope'&&(s.step>p.step||s.done&&!p.done);
 const sailing=transit&&e.elapsed<.74,view=sailing?p:s;
 const last=p&&p.step===s.step&&!transit?p:view,f=phase(e),ready=isReady(view);
 const levels=view.levels.map((v,i)=>mix(last.levels[i],v,f));
 const target=waterTarget(view,e),chosen=e.advised?target:view.at;
 const flow=edges[view.at]&&view.tied&&!ready,preview=flow?transfer(view):view.levels;
 const distance=sailing?smooth(e.elapsed/.71):view.done?1:0;
 for(const x of [23,98,254,391,569,688,858,931])post(g,x,268,99);
 if(view.step){
  for(const u of [302,665])post(g,u,184,96);
  for(const u of [460,500]){box(g,u-5,88,10,100,ink);box(g,u-3,90,6,92,'#c9753c')}
  for(let j=0;j<6;j++)plank(g,457,99+j*14,46,9,j);
  rope(g,297,69,662,69,11);
  deck(g,276,94,410);
  gateWheel(g,369,94,t,.2+levels[1]*.74);gateWheel(g,672,94,t,.2+levels[2]*.74);
  post(g,522,93,45);
  if(!view.tied){rope(g,522,59,549,55,18);bell(g,552,68,t,0)}
  else {rope(g,521,61,524,167,5);box(g,516,154,17,10,'#da9d39')}
 }
 for(let j=0;j<3;j++){
  post(g,751+j*75,184,62);
  if(j<view.step||view.done)bell(g,772+j*75,143,t,0);
 }
 rope(g,751,139,902,139,12);
 deck(g,0,184,960);
 post(g,194,184,36);wheel(g,194,159,18,distance*10+1,true);
 gateWheel(g,522,184,t,.2+levels[1]*.75);
 drawPool(g,e,1,levels[1],t);drawPool(g,e,2,levels[2],t);
 const lift=ready?74:0;
 box(g,468,198,24,178,'#261b29');box(g,471,198,18,178,'#799294');
 for(let j=0;j<12;j++)box(g,472,199+j*16,16,13,j%2?'#435264':'#39445b');
 for(let j=0;j<5;j++){
  const y=223+j*20;
  if(y>=322-lift)break;
  plank(g,454,y,52,22,j);
 }
 if(!view.tied)for(let j=0;j<12;j++){
  const u=(t*1.7+j*.09)%1;
  box(g,457-41*u,258-12*sin(u*pi)+u*u*71,7,5,j%2?'#56e4fc':'#d2fdff');
 }
 for(let i=0;i<3;i++){
  oval(g,478+i*14,373-i*7,40-i*5,39+i*5,'#27354a');
  oval(g,478+i*14,371-i*7,37-i*5,34+i*5,'#4a6270');
  box(g,462+i*14,339-i*12,25,3,'#a1b297');
 }
 const bx=mix(306,654,distance),by=370-32*mix(levels[1],levels[2],distance);
 rope(g,194,169,bx-96,by-15,20);
 ferry(g,bx,by,t,ready?0:view.levels[1]>2?2:1,view.done);
 walk(e,locks[last.at],locks[view.at],f,.68);
 if(view.step)for(const id of ['west','post','east']){
  const name=id==='post'?(view.tied?'사다리':'노끈'):stations[id];
  tag(g,e,name,locks[id][0],115,119,chosen===id);
 }
 for(const id of ['rope','gate'])tag(g,e,stations[id],locks[id][0],208,128,chosen===id);
 const [mx,my]=locks[chosen];marker(g,mx-41,my-62,t,e.advised);
 plaque(g,15,12,228,77);
 if(view.step){
  e.label('윗못  '+view.levels[0]+'칸',88,37,gold,19);
  e.label(view.tied?'물길이 열려요':'아래 수문 누수',92,64,view.tied?ivory:'#ffb588',17);
  for(let i=0;i<4;i++){
   box(g,170,68-15*i,53,12,'#09212c');
   if(levels[0]>i)box(g,171,68-15*i,51,10,'#3bb8b2');
   if(levels[0]>i)box(g,171,68-15*i,51,2,'#b9f8cd');
  }
 }else{
  bell(g,54,50,t,ready?0:2);e.label(ready?'조용한 종':'종소리 두 번',158,37,gold,18);e.label(ready?'같은 높이예요':'깊은 물이에요',158,63,ivory,17);
 }
 plaque(g,715,12,230,94,ready);
 if(flow){
  e.label('수문을 돌리면',830,33,gold,18);
  const [a,b]=edges[view.at],line=k=>['윗못','왼쪽','오른쪽'][k]+'   '+view.levels[k]+' → '+preview[k]+'칸';
  if(e.job==='mage'){
   e.label('윗못    왼쪽    오른쪽',830,61,ivory,17);e.label(preview.join('         '),830,85,jade,17);
  }else{e.label(line(a),830,60,ivory,17);e.label(line(b),830,84,jade,17)}
 }else{
  e.label(ready?'건널 준비 완료':!view.tied?'물이 새고 있어요':'배가 뜨는 깊이',830,38,gold,18);
  e.label(ready?'왼쪽 밧줄을 당기세요':!view.tied?'기둥의 노끈으로 고정':'양쪽 모두 두 칸',830,73,ivory,17);
 }
}
window.LeafEpisodes.register(0,{
 title:'빈 배가 돌아오는 날',
 intro:['저 종소리 들리세요? 삯을 받기도 전에 종부터 치시던 할아버지예요.','@노를 저렇게 젓는데도 배가 꼼짝을 안 해요.','한 번 울리면 물이 얕고, 두 번이면 깊다는 뜻이에요. 어릴 때 저한테도 수문 여는 법을 가르쳐 주셨거든요.','@*린, 저쪽에서 종소리를 세어 주세요. 제가 물길을 틀어 볼게요.'],
 outro:['할아버지, 한 사람 더 탈 수 있다고요? ……누가 올 줄 아셨어요?','@린, 저 빈자리 좀 봐요. 젖은 발자국이 있어요. 아주 작아요.'],
 initial:()=>waterState(0),goals:['여울의 물높이를 맞추고 배 건너 보내기','윗못의 물을 두 수로에 나누기','새는 문을 고치고 마지막 배 건너 보내기'],
 help(s,e){
  if(isReady(s))return s.at==='rope'?e.key+' 밧줄 당기기':(s.at==='gate'?'← 왼쪽 밧줄로 이동':'가운데 사다리로 내려가 왼쪽 밧줄로 이동')+' · '+e.key+' 당기기';
  if(!s.tied&&s.at==='gate'&&['archer','warrior'].includes(e.job))return e.key+(e.job==='archer'?' 매듭 쏘기':' 문 받치기')+' · ↑ 사다리로 오르기';
  return s.step?'← → 이동 · ↑ ↓ 사다리 · '+e.key+' 수문이나 노끈 사용':'← → 이동 · '+e.key+' 수문 돌리기 / 밧줄 당기기';
 },
 hint:waterHint,act:waterAct,draw:waterDraw,
 click(s,x,y){
  const id=Object.keys(locks).find(k=>(s.step||locks[k][1]>100)&&Math.abs(x-locks[k][0])<70&&Math.abs(y-locks[k][1]+17)<53);
  if(id)return towards(s,id);
  if(x<405&&y>226)return towards(s,'rope');
  if(x>=425&&x<543&&y>235)return towards(s,'gate');
 }
});

// The notebook's three marks overlap on one cart. Filtering is a visual aid,
// not a gate: choosing a cart by the marks alone is a legitimate shortcut.
const marks=['밤나무 눈금','붉은 진흙','세모 매듭'];
const clues=[[1,3,5,7,9,11],[2,3,6,7,10,11],[1,2,4,5,7,8,12]];
const cartMarks=Array.from({length:12},(_,i)=>clues.reduce((m,list,k)=>list.includes(i+1)?m|1<<k:m,0));
const cartState=()=>({step:0,at:0,pins:0});
const hill=[213,342,444,622,838],fork=[225,429,637,842];
const climbStart=()=>({step:1,at:0,pins:7,started:false,plank:0,wedge:0,passed:false,crossed:false});
const hillside=['출발 신호','돌부리','짐칸','비탈길','갈림길'];
const forkStart=()=>({step:2,at:0,path:0,tool:0,fixed:false,done:false,crossed:false});
function cartGoal(s){
 if(!s.step){
  if(s.pins!==7)return [0,1,2].find(k=>!(s.pins&1<<k));
  return 9;
 }
 if(s.step===1)return !s.started?0:!s.plank&&!s.wedge?1:s.wedge===0?2:s.wedge===1||s.plank===1?1:s.plank===0?3:4;
 return !s.tool?0:s.path===1&&s.tool===1?1:!s.fixed?2:3;
}
function cartTowards(s,to){
 if(s.at===to)return 'use';
 if(s.step)return s.at>to?'left':'right';
 const row=n=>n<3?0:1+((n-3)>>2);
 if(row(s.at)!==row(to))return row(to)<row(s.at)?'up':'down';
 return s.at>to?'left':'right';
}
function cartHint(s,e){
 const target=cartGoal(s),dir=cartTowards(s,target);
 if(!s.step){
  if(s.pins!==7){
   if(dir==='up')return '↑로 수첩이 있는 맨 위 줄까지 올라가세요.';
   if(dir==='use')return e.key+'로 '+marks[target]+' 표시를 켜세요.';
   return (dir==='left'?'← 왼쪽':'→ 오른쪽')+' 수첩 칸으로 이동하세요.';
  }
  if(dir==='use')return '세 표식이 다 보여요. 이 마차 앞에 꽃을 놓아 보세요.';
  return ({up:'↑ 위',down:'↓ 아래',left:'← 왼쪽',right:'→ 오른쪽'})[dir]+'로 한 칸 이동해 반짝이는 마차를 찾으세요.';
 }
 if(!s.path&&s.step===2)return '↑로 나무다리를 택하거나 ↓로 물가를 살펴보세요.';
 if(dir!=='use')return (dir==='left'?'← 왼쪽':'→ 오른쪽')+'으로 한 걸음 옮기세요.';
 if(s.step===1){
  if(!s.started)return '마부 렌에게 출발 신호를 보내세요.';
  if(!s.plank&&!s.wedge)return '돌부리에 널빤지를 놓아 바퀴가 지나가게 하세요.';
  if(!s.wedge)return '짐칸에서 세모난 고임목을 꺼내세요.';
  if(s.wedge===1)return '뒷바퀴에 고임목을 받치세요.';
  if(s.plank===1)return '이제 돌부리에 놓은 널빤지를 회수하세요.';
  return s.plank===0?'비탈길에 널빤지를 놓으세요.':'갈림길에서 마차를 멈춰 세우세요.';
 }
 if(s.fixed)return '작은 꽃이 핀 곳에서 마차를 세우세요.';
 if(s.path===-1)return !s.tool?'짐칸에서 무거운 물통을 내려 어깨에 메세요.':'건너편 말뚝에 다리를 고정하세요.';
 return !s.tool?'바퀴에 감긴 끈을 푸세요.':s.tool===1?'얕은 물까지 가서 통나무에 끈을 거세요.':'물가의 도르래로 통나무를 끌어당기세요.';
}
function selectCart(s,a){
 if(a.startsWith('pick:')){
  const id=Number(a.slice(5));
  if(!Number.isInteger(id)||id<0||id>14)return wrong('수첩과 마차를 살펴보세요.');
  if(id===s.at||id<3){s.at=id;a='use'}else{s.at=id;return response('이 마차를 한 번 더 누르면 꽃을 놓아요.')}
 }
 if(a!=='use'){
  const row=s.at<3?0:1+((s.at-3)>>2),col=row?(s.at-3)%4:s.at;
  if(a==='up'&&row)s.at=row===1?Math.min(2,col):s.at-4;
  else if(a==='down'&&row<3)s.at+=row?4:3;
  else if(a==='left'&&col>0)s.at--;
  else if(a==='right'&&col<(row?3:2))s.at++;
  else return response(!row?'↓를 눌러 마차를 살펴보세요.':'위로 올라가면 수첩에서 단서를 표시할 수 있어요.');
  return response(s.at<3?'수첩에서 단서를 켜고 끌 수 있어요.':'바퀴와 매듭을 살펴보세요. 맞는 것 같으면 꽃을 놓으세요.');
 }
 if(s.at<3){
  const bit=1<<s.at;s.pins^=bit;
  if(s.pins===7)return good('한 대만 남았어요. 그 마차 앞에 꽃을 놓아 보세요.');
  return response(marks[s.at]+(s.pins&bit?' 표시가 없는 마차를 흐리게 했어요.':' 표시를 껐어요.'));
 }
 const missing=marks.findIndex((_,i)=>!(cartMarks[s.at-3]&1<<i));
 if(missing>=0)return wrong(['눈금이 없어요. 바퀴살이 전부 같은 나무예요.','바퀴에 진흙이 없어요. 계곡을 지나지 않은 모양이에요.','고삐에 매듭이 없어요. 렌의 마차가 아니에요.'][missing]);
 Object.assign(s,climbStart());
 return good('꽃 앞에서 멈췄어요! 아이가 고개를 내밀어요. 렌에게 신호를 보내세요.');
}
function climb(s,a,e){
 if(a==='left'||a==='right'){
  const n=s.at+(a==='left'?-1:1);
  if(n<0||n>4)return response(n<0?'마차는 여기서 출발해요.':'갈림길 앞이에요. 마차를 세울 수 있어요.');
  if(n>1&&!s.started)return wrong('렌이 기다리고 있어요. 출발 신호부터 보내세요.');
  if(n>1&&!s.plank&&!s.wedge)return wrong('바퀴가 돌에 걸려요. 먼저 널빤지를 놓으세요.');
  if(n>3&&s.plank!==2)return wrong('비탈이 가팔라요. 돌부리의 널빤지가 필요해요.');
  s.at=n;
  if(n===2&&!s.passed){s.passed=true;return response('뒷바퀴가 밀려요. 짐칸에서 고임목을 꺼내세요.')}
  if(n===4)s.crossed=true;
  if(n===4)return good('마차가 무사히 올라왔어요. 갈림길에서 잠깐 쉬어 가요.');
  return response(hillside[n]+' 앞이에요.');
 }
 if(a!=='use')return response('비탈이 끝날 때까지 ← →로 움직이세요.');
 if(!s.started&&s.at!==0)return wrong('렌에게 출발 신호부터 보내세요.');
 if(s.at===0){
  if(s.started)return response('앞에 돌부리가 보여요.');
  s.started=true;return response('바퀴가 구르기 시작해요. 오른쪽 돌부리를 살피세요.');
 }
 if(s.at===1){
  if(!s.wedge&&!s.plank){s.plank=1;return good('마차가 지날 수 있어요. 오른쪽 짐칸까지 가세요.')}
  if(!s.wedge&&s.passed&&e.job==='warrior'){
   s.wedge=2;return good('어깨로 마차를 받쳤어요. 렌이 고임목을 끼웠어요.');
  }
  if(!s.wedge)return wrong(s.passed?'널빤지를 빼면 마차가 밀려요. 짐칸의 고임목을 쓰세요.':'오른쪽 짐칸까지 다녀오면 마차가 따라와요.');
  if(s.wedge===1){s.wedge=2;return good('고임목이 바퀴를 받쳐요. 이제 널빤지를 회수하세요.')}
  if(s.plank===1){s.plank=0;return good('널빤지를 챙겼어요. 비탈 앞으로 가세요.')}
  return response('고임목이 바퀴를 잘 받치고 있어요.');
 }
 if(s.at===2){
  if(!s.wedge){s.wedge=1;return good('세모난 고임목이에요. 왼쪽 돌부리에서 뒷바퀴를 받치세요.')}
  return response(s.wedge===1?'뒷바퀴는 왼쪽 돌부리 바로 위에 있어요.':'창문 너머로 아이가 내다보고 있어요.');
 }
 if(s.at===3){
  if(s.plank===1)return wrong('널빤지가 왼쪽 돌부리에 남아 있어요.');
  if(s.plank===2)return response('널빤지가 튼튼해요. 오른쪽으로 가세요.');
  s.plank=2;return good('널빤지를 놓았어요. 앞으로 가면 마차가 따라와요.');
 }
 Object.assign(s,forkStart());
 return good('다리는 낡았고 물가는 깊어요. ↑ 다리와 ↓ 물가 중 어디로 갈까요?');
}
function crossRoad(s,a,e){
 if(s.done)return win('작은 꽃 한 송이가 손끝에서 흔들려요.');
 if(a==='up'||a==='down'){
  if(s.fixed)return response('이미 길을 다졌어요. 오른쪽 꽃까지 가 보세요.');
  if(s.at!==0)return response('길을 바꾸려면 맨 왼쪽 마차까지 돌아가세요.');
  const path=a==='up'?-1:1;
  if(s.path!==path){s.path=path;s.tool=0}
  if(s.tool)return response('조심해서 건너편까지 가세요.');
  if(path<0)return response(e.job==='fighter'?'발끝에서 울림이 갈라져요. 물통부터 내리세요.':'나무가 삐걱거려요. 마차의 짐을 덜어야 해요.');
  return response('물에 통나무가 떠 있어요. 마차 바퀴에 끈이 감겨 있어요.');
 }
 if(!s.path)return wrong('먼저 ↑ 또는 ↓로 두 길 중 하나를 고르세요.');
 if(a==='left'||a==='right'){
  const n=s.at+(a==='left'?-1:1);
  if(n<0||n>3)return response(n<0?'↑ ↓로 다른 길도 살펴보세요.':'꽃이 바람에 흔들려요.');
  if(n>1&&!s.tool)return wrong(s.path<0?'물통을 내려야 해요. 왼쪽 마차로 돌아가세요.':'마차 바퀴에 감긴 끈이 필요해요.');
  if(n>1&&s.path===1&&s.tool===1)return wrong('물살이 빨라요. 통나무에 끈부터 거세요.');
  if(n>2&&!s.fixed)return wrong(s.path<0?'멀리 뛰지 마세요. 다리 끝을 고정하세요.':'도르래로 통나무를 끌어 올려야 해요.');
  s.at=n;
  if(n===3)s.crossed=true;
  return response(n===3?'꽃이 또 피어 있어요. 여기서 멈춰 주세요.':n===2?(s.path<0?'튼튼한 말뚝이에요.':'바위에 묶인 도르래가 보여요.'):n===1?(s.path<0?'발밑에서 나무가 삐걱거려요.':'얕은 물에서 통나무에 손이 닿아요.'):'렌이 고삐를 붙잡고 있어요.');
 }
 if(a!=='use')return {};
 if(s.at===3){s.done=true;return win('마차가 꽃을 피해 멈췄어요. 작은 손이 창밖으로 나와요.')}
 if(s.fixed)return response('이제 꽃이 있는 곳까지 걸어가세요.');
 if(s.at===0){
  if(!s.tool){
   s.tool=1;
   return good(s.path<0?'물통을 짊어졌어요. 건너편 말뚝까지 가세요.':'끈이 풀렸어요. 통나무까지 가져가세요.');
  }
  if(s.path>0&&e.job==='archer'&&s.tool===1){s.tool=2;return good('화살 끝에 끈을 걸어 멀리서 통나무에 감았어요.')}
  return response('이제 오른쪽으로 이동하세요.');
 }
 if(s.at===1){
  if(s.path===-1)return response(s.tool?'한 걸음만 더 가면 말뚝이에요.':'왼쪽 마차의 물통을 들고 와야 해요.');
  if(!s.tool)return wrong('마차 바퀴에 감긴 끈부터 푸세요.');
  if(s.tool===2)return response('통나무에 끈이 단단히 감겼어요.');
  s.tool=2;return good('통나무에 끈을 걸었어요. 건너편 도르래에서 당겨 보세요.');
 }
 s.fixed=true;return good(s.path<0?'말뚝에 다리를 고정했어요. 렌에게 손을 흔드세요.':'통나무가 물길을 덮었어요. 이제 마차도 건널 수 있어요.');
}

function jar(g,x,y){
 oval(g,x,y-20,16,22,ink);oval(g,x,y-20,13,19,'#755137');
 for(let i=0;i<5;i++)box(g,x-11+i*5,y-36,4,32,['#aa653e','#d38c50','#ab6331','#874734','#6e3d2c'][i]);
 for(const h of [8,31,39]){
  box(g,x-14,y-h-4,28,6,ink);box(g,x-13,y-h-3,26,3,'#a4c4cf');box(g,x-8,y-h-3,6,2,ivory);
 }
 box(g,x-9,y-40,18,2,'#61d9ed');
}
function knot(g,x,y,r=7){
 for(const d of [-1,1]){
  stroke(g,x,y,x+d*r,y+r*1.5,ink,6);stroke(g,x,y,x+d*r,y+r*1.5,'#f56552',3);
  stroke(g,x,y+r,x+d*r,y+r*2.2,ink,5);stroke(g,x,y+r,x+d*r,y+r*2.2,'#f56552');
 }
 stroke(g,x-r,y+r*1.5,x+r,y+r*1.5,'#fb8775',3);
 box(g,x-2,y-1,4,4,ivory);
}
function wedge(g,x,y){
 for(let i=0;i<9;i++){
  box(g,x-2*i,y-18+2*i,4+4*i,4,ink);box(g,x-2*i+2,y-17+2*i,4*i,2,i<4?gold:light);
 }
 stroke(g,x,y-14,x-9,y-4,ivory);
}
// Axles stay on the path while the load rocks on its suspension.
function cart(g,x,y,scale,flags,opts={}){
 const {distance=0,barrel=false,child=false,bloom=false,chock=false,sway=0}=opts;
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);
 oval(g,0,-2,88,6,'#1713237d');
 g.save();g.translate(0,Math.round(sway));
 plank(g,-88,-52,177,23,4);plank(g,65,-37,46,11,3);
 box(g,-79,-112,151,62,ink);box(g,-74,-109,141,57,'#492f34');
 for(const x of [-75,-34,9,61])post(g,x,-48,67);
 for(let i=0;i<4;i++)plank(g,-72,-110+14*i,76,15,i);
 box(g,14,-104,42,38,'#161724');box(g,14,-67,42,3,'#eaaa5e');
 box(g,16,-102,38,3,'#413440');box(g,16,-97,3,27,'#63403c');
 if(child){
  oval(g,35,-77,12,14,'#773b30');box(g,30,-84,15,15,'#f7bf81');
  box(g,24,-88,21,6,'#b85f33');box(g,28,-88,13,2,'#f1a347');
  box(g,29,-83,5,7,'#a44a2c');box(g,40,-80,3,4,ink);
  box(g,24,-69,24,4,'#76beb8');box(g,40,-68,8,4,'#ffce8d');
  if(bloom)flower(g,49,-66);
 }
 // Roof beams and red canvas with a folded gold border.
 for(let j=0;j<11;j++){
  const u=58+j*3;box(g,-u,-138+2*j,2*u,3,j===0?ink:j<3?'#ffcf80':j%3?'#a93e35':'#893334');
 }
 box(g,-90,-119,180,12,ink);box(g,-86,-117,172,7,'#c05237');box(g,-82,-112,163,2,gold);
 for(let k=0;k<8;k++){
  const u=-83+k*21;box(g,u,-109,10,7,'#772934');box(g,u+2,-107,6,4,light);
  stroke(g,u,-119,u*.68,-136,'#5c2b30',3);
 }
 if(barrel)jar(g,-35,-55);
 if(chock)wedge(g,-40,-55);
 rope(g,72,-87,109,-36,11,ivory);
 if(flags&4)knot(g,91,-58,10);
 g.restore();
 for(const d of [-1,1]){
  const a=distance/27,wx=d*55;
  wheel(g,wx,-27,28,a);
  if((flags&1)&&d===-1)for(let h of [-5,0,5])stroke(g,wx+h,-48,wx+h,-37,ivory,3);
  if((flags&2)&&d===1){
   for(let i=0;i<6;i++)oval(g,wx-18+6*i,-14+4*sin(i*.6),9,5,'#c26537');
   box(g,wx-9,-14,12,2,'#ffc66a');box(g,wx+21,-19,5,4,'#c26537');
  }
 }
 g.restore();
}
const gridX=id=>94+160*((id-3)%4),gridY=id=>109+102*((id-3)>>2);
function notebook(g,s,e){
 const choice=s.at<3?7:cartMarks[s.at-3];
 box(g,0,0,960,376,'#16132562');
 for(let i=0;i<3;i++){
  const x=12+214*i,active=s.at===i;
  plaque(g,x,9,208,42,active);
  box(g,x+15,21,17,17,ink);box(g,x+17,23,13,13,s.pins&1<<i?'#4c947c':'#f1e1ba');
  if(s.pins&1<<i){stroke(g,x+17,28,x+22,34,ivory,3);stroke(g,x+22,34,x+31,22,ivory,3)}
  e.label(marks[i],x+119,31,active?gold:ivory,19);
 }
 for(let i=0;i<12;i++){
  const id=i+3,x=gridX(id),y=gridY(id),flags=cartMarks[i],selected=s.at===id;
  const filtered=(flags&s.pins)!==s.pins;
  const advise=e.advised&&cartGoal(s)===id;
  if(selected||advise)plaque(g,x-77,y-48,154,98,true);
  else{box(g,x-73,y-46,146,92,'#1518275e');box(g,x-72,y+42,144,3,'#713e32')}
  g.save();if(filtered&&!selected)g.globalAlpha=.29;
  cart(g,x-13,y+32,.52,flags);
  for(let k=0;k<3;k++){
   const u=x+54,v=y-29+24*k;
   box(g,u-10,v-9,20,20,ink);box(g,u-8,v-7,16,16,'#342633');
   if(!(flags&1<<k))box(g,u-5,v,10,2,'#957881');
   else if(k===0)for(let j=-1;j<=1;j++)box(g,u-1+5*j,v-5,3,12,ivory);
   else if(k===1){oval(g,u,v+2,7,5,'#d47649');box(g,u-3,v-2,7,2,'#ffbb72')}
   else knot(g,u,v-5,5);
  }
  g.restore();
  if(selected)flower(g,x-56,y+39,1.2);
  if(advise)marker(g,x-60,y-27,e.time,true);
 }
 plaque(g,660,9,289,355);
 e.label(s.at<3?'렌의 수첩':'마차 살펴보기',804,37,gold,21);
 cart(g,799,188,.92,choice);
 for(let i=0;i<3;i++){
  const y=217+i*33;
  e.label(marks[i],690,y,s.at===i?gold:ivory,18,'left');
  const hit=choice&1<<i;
  e.label(s.at<3?(s.pins&1<<i?'표시 중':'표시 끔'):hit?'있음':'없음',915,y,s.at<3?(s.pins&1<<i?jade:ivory):hit?jade:'#ffaf92',17,'right');
 }
 box(g,681,305,243,2,'#98613b');
 e.label(s.at<3?'세 표식이 모두 있는 마차':'같은 마차를 한 번 더 누르면',805,324,gold,17);
 e.label(s.at<3?'단서를 켜면 찾기 쉬워요':'앞에 꽃을 놓아요',805,345,ivory,17);
}
function road(g,x,y,w,seed){
 box(g,x,y,w,376-y,'#211c2d');
 for(let i=0;i<28;i++){
  const u=x+Math.floor(w*noise(seed+i)),v=y+12+Math.floor(60*noise(2*i));
  oval(g,u,v,14+8*noise(i),8,'#383047');
  box(g,u-11,v-6,19,3,'#57404a');
 }
 box(g,x,y,w,22,'#57343c');box(g,x,y,w,12,'#ae613f');box(g,x,y,w,4,'#ffd885');
 for(let u=x;u<x+w-16;u+=18){
  const h=noise(seed+u);
  box(g,u,y+4,8+h*10,3,'#e09b57');
  if(h>.5)box(g,u,y+11,16,3,'#6c4244');
  if(h>.68){box(g,u,y-5,4,6,'#eda448');box(g,u+5,y-3,5,5,'#d77a45')}
 }
}
function mountainWind(g,e){
 for(let i=0;i<28;i++){
  const t=e.time*.82+i*2.3,u=970-(noise(i)*970+e.time*(24+35*noise(i+5)))%990,v=noise(i+73)*297+27*sin(t*.6);
  stroke(g,u,v,u+6*cos(t),v+3*sin(t),i%2?'#f0a55f':'#d55932',3);
 }
}
const gradeY=x=>Math.round(276-clamp((x-495)/213,0,1)*59);
function climbCart(s){
 return s.crossed?718:s.passed?417:s.started?158:98;
}
function movement(s,e){return e.prev&&e.prev.step===s.step?e.prev:s}
function station(g,e,s,positions,names,y){
 const target=e.advised?cartGoal(s):s.at;
 for(let i=0;i<positions.length;i++)tag(g,e,names[i],positions[i],y,Math.min(166,40+names[i].length*18),s.at===i);
 marker(g,positions[target],y-36,e.time,e.advised);
}
function climbDraw(g,s,env){
 const e={...env,g},old=movement(s,e),f=phase(e),t=e.time;
 const x=mix(climbCart(old),climbCart(s),f),y=gradeY(x);
 mountainWind(g,e);
 for(const u of [80,218,356,494,632,770,908]){
  post(g,u,gradeY(u),61);
  if(u!==908)rope(g,u,gradeY(u)-43,u+138,gradeY(u+138)-43,17);
 }
 road(g,0,276,495,90);
 for(let j=0;j<213;j+=3){
  const h=gradeY(495+j);box(g,495+j,h,3,376-h,'#282132');box(g,495+j,h,3,20,'#784338');box(g,495+j,h,3,5,'#cd8151');
 }
 road(g,708,217,252,219);
 for(let i=0;i<4;i++){
  oval(g,320+i*11,272,11,7+i*2,'#362737');
  oval(g,321+i*11,270,9,5+i*2,'#896461');
 }
 if(s.plank===1)plank(g,286,258,110,13);
 if(s.plank===2)for(let j=0;j<9;j++)plank(g,494+j*24,gradeY(507+24*j)-7,26,12,j);
 cart(g,x,y-((x>315&&x<423)?5:0),1,7,{distance:x-92,barrel:true,child:true,chock:!s.wedge,sway:f<1?2*sin(f*pi):0});
 if(s.wedge===2&&!s.crossed){wedge(g,330,264);for(let k=0;k<3;k++)stroke(g,313+k*6,239,310+k*6,247,gold)}
 const pos=i=>[hill[i],gradeY(hill[i])-(i===1&&s.plank===1?18:i===3&&s.plank===2?7:0)];
 walk(e,pos(old.at),pos(s.at),f,.74,4);
 if(s.wedge===1)wedge(g,mix(hill[old.at],hill[s.at],f)+28,233);
 if(!s.plank&&s.wedge===2)plank(g,mix(hill[old.at],hill[s.at],f)-49,mix(pos(old.at)[1],pos(s.at)[1],f)-95,98,13);
 if(!s.started)flower(g,67,277,1.4);
 tag(g,e,s.crossed?'고개를 넘었어요':s.wedge===2?'뒷바퀴 고정':s.passed?'비탈 앞 정차':s.started?'돌부리 앞 정차':'출발 대기',126,38,208,!!s.wedge);
 tag(g,e,'널빤지 · '+['들고 있음','돌부리','비탈길'][s.plank],811,38,248);
 station(g,e,s,hill,hillside,340);
}
function pathY(z){
 if(!z.path||z.at===3)return 213;
 if(z.at===0||z.at===2)return z.path<0?192:237;
 if(z.path<0)return z.fixed?157:165;
 return z.fixed?254:273;
}
function forkDraw(g,s,env){
 const e={...env,g},old=movement(s,e),f=phase(e),t=e.time,upper=s.path<0;
 const fixed=s.fixed,prev=old.fixed;
 const cartAt=z=>z.crossed?723:112;
 const x=mix(cartAt(old),cartAt(s),f),y=213+(upper?-56:60)*clamp(Math.min(x-135,720-x)/153,0,1);
 mountainWind(g,e);
 box(g,209,270,478,106,'#1e6476');
 for(let j=0;j<7;j++)box(g,209,278+j*14,478,14,'#0a1b40'+(28+j*23).toString(16));
 for(let j=0;j<53;j++){
  const u=236+noise(j*5+7)*410,h=283+noise(j*3)*73;
  box(g,u+7*cos(t+j),h,7+noise(j)*20,2,j%4?'#3898a466':'#8fd9c665');
 }
 for(let u=209;u<686;u+=6){
  const h=270+3*sin(t*2+u*.05);
  box(g,u,h,6,4,'#99dec5');
  if(u%5===0)box(g,u,h+8+14*noise(u),22,3,'#438da1');
 }
 for(let i=0;i<16;i++){
  const d=fixed&&!upper?(prev?1:f):0;
  const u=303+i*19;
  const v=mix(281+sin(t*2+i)*3,263,d);
  oval(g,u,v,14,9,ink);oval(g,u,v-2,11,7,'#ad633b');box(g,u-6,v-6,12,2,'#ffcb7f');
 }
 for(const u of [278,572])post(g,u,282,134);
 rope(g,275,133,576,133,fixed&&upper?2:15);
 for(let i=0;i<14;i++){
  const y=157+(fixed&&upper?0:9*sin(i*.26));
  plank(g,271+i*22,y,22,14,i);
 }
 road(g,0,213,230,32);road(g,636,213,324,195);
 for(const u of [228,635]){
  for(let j=0;j<8;j++){
   const y=237+19*j,h=12+7*noise(j*2);
   oval(g,u+(u<300?1:-1)*noise(j+4)*14,y,17,h,'#251e31');
   oval(g,u+(u<300?1:-1)*noise(j+4)*14,y-2,14,h-2,'#49394a');
   box(g,u-8,y-h,15,3,'#8f6363');
  }
 }
 for(let i=0;i<7;i++)for(const sign of [-1,1]){
  const v=sign===1?275-i*9:157+i*9;
  plank(g,277-13*i,v,19,11);plank(g,575+13*i,v,19,11);
 }
 post(g,637,281,163);wheel(g,637,250,17,t*.7);
 if(upper&&s.fixed)rope(g,559,159,637,137,2);
 if(!upper&&s.tool===2)rope(g,429,s.fixed?258:277,637,250,s.fixed?4:15);
 cart(g,x,y,.9,7,{distance:x-112,barrel:!upper||!s.tool||s.crossed,child:true,bloom:s.done,sway:f<1&&s.crossed?2*sin(f*pi):0});
 const pos=(z)=>[fork[z.at],pathY(z)];
 walk(e,pos(old),pos(s),f,.7,4);
 if(upper&&s.tool&&!s.crossed)jar(g,mix(fork[old.at],fork[s.at],f)-33,mix(pos(old)[1],pos(s)[1],f)-19);
 if(s.path===1&&s.tool===1)rope(g,167,192,mix(fork[old.at],fork[s.at],f)-9,241,45);
 if(!s.done)flower(g,899,213,1.6);
 tag(g,e,'↑ 나무다리',127,35,198,upper);
 tag(g,e,'↓ 물가',118,337,181,s.path>0);
 tag(g,e,!s.path?'갈림길':s.done?'다시 만난 꽃':s.fixed?'건널 준비 완료':upper?(s.tool?'물통을 멘 상태':e.job==='mage'?'무거운 물통 발견':'나무가 휘어요'):s.tool===2?'끈을 당기세요':s.tool===1?'끈을 풀었어요':'깊은 물웅덩이',807,35,248,s.fixed);
 const names=upper?['물통','나무다리','말뚝','꽃밭']:['끈','통나무','도르래','꽃밭'];
 if(s.path){
  for(let i=0;i<4;i++)tag(g,e,names[i],i===0?282:fork[i],338,112,s.at===i);
  const target=e.advised?cartGoal(s):s.at;
  marker(g,target===0?282:fork[target],300,t,e.advised);
 }else{
  e.label('두 길 중 하나를 골라 보세요',600,336,gold,19);
  marker(g,223,108,t,false);
 }
}
window.LeafEpisodes.register(2,{
 title:'바퀴가 한 바퀴 더 돌 때까지',
 intro:['이상하네요. 아이가 울면 마차 열두 대가 다 멈춰요.','@출발할 때도 똑같이 움직이나요?','아뇨. 우리 애는 출발하기 전에 꼭 한 가지를 물어요. 바퀴에 밟히면 꽃도 아프냐고요.','@바퀴에 밤나무 눈금이랑 붉은 진흙, 고삐엔 세모 매듭…… 맞죠? 꽃을 한 송이 놓아 볼게요.'],
 outro:['아까 그 꽃 말이에요. 바퀴 밑에 깔렸을까요?','@+뒤를 보세요. 창문 틈으로 누가 한 송이 들고 있잖아요.'],
 initial:cartState,goals:['세 표식이 모두 있는 마차 찾기','고임목과 널빤지로 비탈 오르기','두 길 중 하나를 고쳐 꽃밭까지 가기'],
 help(s,e){
  if(!s.step)return s.at<3?'← → 단서 · '+e.key+' 표시 전환 · ↓ 마차 보기':'방향키로 마차 선택 · '+e.key+' 꽃 놓기 · ↑ 수첩으로';
  if(s.step===1)return '← → 이동 · '+e.key+' '+(!s.started?'출발 신호':s.at===4?'마차 세우기':s.at===1&&s.wedge===1?'고임목 받치기':s.at===1&&s.wedge===2&&s.plank===1?'널빤지 회수':s.at===2&&!s.wedge?'고임목 꺼내기':'조사 / 널빤지 놓기');
  if(!s.path)return '↑ 나무다리 또는 ↓ 물가 선택';
  return '← → 이동 · '+e.key+' '+(s.at===3?'마차 세우기':s.at===2?(s.path<0?'다리 고정':'통나무 당기기'):s.path<0?'물통 메기':s.at===1?'끈 걸기':'끈 풀기')+' · 마차에서 ↑ ↓ 길 변경';
 },
 hint:cartHint,
 act(s,a,e){return !s.step?selectCart(s,a):s.step===1?climb(s,a,e):crossRoad(s,a,e)},
 click(s,x,y){
  if(!s.step){
   if(x<654&&y<=55)return 'pick:'+clamp(Math.floor((x-12)/214),0,2);
   if(x<654&&y>55)return 'pick:'+(3+clamp(Math.floor((y-58)/102),0,2)*4+clamp(Math.floor((x-14)/160),0,3));
   if(s.at>=3)return 'use';
   return;
  }
  if(s.step===2&&x<229&&(y<60||y>311))return y<60?'up':'down';
  if(s.step===2&&!s.path)return y<211?'up':'down';
  const points=s.step===1?hill:fork;
  const nearest=points.reduce((best,u,i)=>Math.abs(x-u)<Math.abs(x-points[best])?i:best,0);
  return cartTowards(s,nearest);
 },
 draw(g,s,env){
  if(s.step===0)notebook(g,s,env);
  if(s.step===1)climbDraw(g,s,env);
  if(s.step===2)forkDraw(g,s,env);
 }
});
})();
