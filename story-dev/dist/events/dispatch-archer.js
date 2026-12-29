'use strict';
// Haesol's four independent deliveries. Each command advances a local, finite
// puzzle. Only the dispatch board may persist a result or grant a reward.
(()=>{
const mod=(v,n)=>((v%n)+n)%n,span=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
const key=e=>e?.key||'Space',sign=k=>k==='left'||k==='up'?-1:1;
const say=(note,fx='move')=>({fx,note}),fail=s=>say(s,'bad');
const tick=(s,init,line,finish)=>{
 if(s.step<2){Object.assign(s,init(s.step+1));return say(line,'good')}
 s.done=true;return {note:finish,won:true,fx:'chime'};
};
const prompt=(k,n,e)=>({left:'←',right:'→',up:'↑',down:'↓',use:key(e)}[k]||'')+' · '+n;
const turn=(a,b,n,l='left',r='right')=>mod(a-b,n)<mod(b-a,n)?l:r;
const eq=(x,y,u,v,w,h)=>Math.abs(x-u)<=w/2&&Math.abs(y-v)<=h/2;
const safeIndex=(k,p,n)=>typeof k==='string'&&k.startsWith(p)&&/^\d+$/.test(k.slice(p.length))&&span(+k.slice(p.length),n)?+k.slice(p.length):-1;
// All drawing stays on the engine's own 960 x 376 canvas.
const ink='#171b28',teal='#163943',frost='#9addf6',ivory='#fff3d9',gold='#ffd365',jade='#80f2ce',red='#ff9273',oak='#945432',light='#d59c52',tanColor='#bd8856';
function rect(g,x,y,w,h,c){
 if(w<1||h<1)return;
 g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function line(g,x,y,X,Y,c,w=3,gap=0){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-X),Math.abs(y-Y))/2));
 g.fillStyle=c;
 for(let i=0;i<=n;i++)if(!gap||i%(2*gap)<gap)g.fillRect(Math.round(x+(X-x)*i/n-w/2),Math.round(y+(Y-y)*i/n-w/2),w,w);
}
function frame(g,x,y,w,h,bg=teal,border='#dda360'){
 rect(g,x,y+4,w,h-8,ink);rect(g,x+4,y,w-8,h,ink);
 rect(g,x+2,y+6,w-4,h-12,border);rect(g,x+6,y+2,w-12,h-4,border);
 rect(g,x+5,y+6,w-10,h-12,bg);rect(g,x+7,y+5,w-14,h-10,bg);
 for(const X of [x+6,x+w-10])for(const Y of [y+6,y+h-10])rect(g,X,Y,4,4,gold);
}
function head(g,e,a,b){
 frame(g,16,7,928,39,'#113034','#b47c45');
 e.label(a,36,27,gold,18,'left');e.label(b,924,27,ivory,17,'right');
}
function dock(g,x,y,w,h){
 rect(g,x,y,w,h,ink);rect(g,x+2,y+2,w-4,h-4,'#412e2c');rect(g,x+3,y+3,w-6,h-8,oak);
 rect(g,x+4,y+3,w-8,3,light);
 for(let i=8;i<w-20;i+=29){rect(g,x+i,y+8+i%4,10+i%8,2,'#6b3e2c');rect(g,x+i+3,y+11+i%4,5,2,light)}
}
function water(g,x,y,w,h,t){
 rect(g,x,y,w,h,'#113850');
 for(let i=0;i<w*h/485;i++){
  const z=Math.imul(i+1,0x45d9f3b)>>>0,k=((z>>>9)+Math.round(6*Math.sin(t*1.5+i))+w)%w;
  rect(g,x+k,y+((z^(z>>>13))>>>0)%h,Math.min(w-k,6+i%21),2,['#2a607b','#255978','#37808b','#194859'][i%4]);
 }
}
function pixel(g,x,y,rows,pa,z=3){
 x-=rows[0].length*z/2;y-=rows.length*z/2;
 for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i].length;){
  let k=j+1;while(rows[i][k]===rows[i][j])k++;
  const color=pa[rows[i][j]];if(color)rect(g,x+j*z,y+i*z,z*(k-j),z,color);
  j=k;
 }
}
function glint(g,x,y,t,c=gold){
 const n=4+Math.round(3*Math.sin(t*5));rect(g,x-1,y-n,3,2*n+1,c);rect(g,x-n,y-1,2*n+1,3,c);rect(g,x-1,y-1,4,4,ivory);
}
function mark(g,x,y,w,h,c=jade){
 for(const i of [-1,1])for(const j of [-1,1]){
  const u=x+i*w/2,v=y+j*h/2;
  for(const [s,a] of [[7,ink],[4,c]]){line(g,u,v,u-i*10,v,a,s);line(g,u,v,u,v-j*9,a,s)}
 }
}
function shaft(g,x,y,X,Y,t){
 const l=Math.hypot(X-x,Y-y)||1,u=(X-x)/l,v=(Y-y)/l;
 const a=x+t*(X-x),b=y+t*(Y-y);
 line(g,a,b,a-u*44,b-v*44,ink,5);line(g,a,b,a-u*44,b-v*44,gold,2);
 for(const d of [-1,1]){
  line(g,a,b,a-u*9+d*v*6,b-v*9-d*u*6,ivory,4);
  for(let i=31;i<=41;i+=5)line(g,a-u*i,b-v*i,a-u*(i+4)+d*v*6,b-v*(i+4)-d*u*6,jade,3);
 }
}
function button(g,e,x,y,w,s,c=ivory){
 frame(g,x-w/2,y-20,w,40,'#173338',c===jade?'#69cab1':'#bc874a');e.label(s,x,y,c,17);
}
const back=e=>e.prev&&e.action!=='undo'&&e.elapsed<.36,anim=e=>Math.min(1,(e.elapsed??1)/.35);
const goal=(a,s)=>a[s.step];
// 1. Thread a rope through every span once. Parity is invariant after each
// valid shot. A span is safe to consume iff all unused spans remain reachable.
const piers=[
 {w:3,start:0,xy:[[0,1],[1,0],[1,2],[2,1],[3,0],[4,1],[3,2]],pairs:'01 02 13 23 34 36 45 56'},
 {w:3,start:3,pairs:'01 03 12 14 15 25 34 36 45 47 58 67 78'},
 {w:4,start:4,pairs:'01 04 12 15 16 23 26 27 37 45 48 56 59 67 69 6A 7B 89 AB'}
].map(o=>({...o,edges:o.pairs.split(' ').map(p=>[...p].map(x=>parseInt(x,16)))}));
const tag=i=>'가나다라마바사아자차카타'[i];
function coord(o,i){
 const [a,b]=o.xy?o.xy[i]:[i%o.w,Math.floor(i/o.w)];
 return [246+a*617/(o.xy?4:o.w-1),92+b*92];
}
const rope=(step=0)=>({step,trail:[piers[step].start],aim:0});
const touches=(edge,i)=>edge.includes(i);
function net(s){
 const o=goal(piers,s),tip=s.trail.at(-1);
 const unused=o.edges.filter(p=>!s.trail.some((n,i)=>i>0&&touches(p,n)&&touches(p,s.trail[i-1])));
 const options=unused.filter(p=>touches(p,tip)).map(p=>p[0]===tip?p[1]:p[0]);
 return {o,tip,unused,options};
}
function safeSpan(s){
 const {tip,unused,options}=net(s);
 return options.findIndex(n=>{
  const remain=unused.filter(p=>!(touches(p,tip)&&touches(p,n)));
  const seen=new Set([n]);
  for(const a of seen)for(const p of remain)if(touches(p,a))seen.add(p[0]).add(p[1]);
  return remain.every(p=>seen.has(p[0]));
 });
}
function ropeHint(s,e){
 const {options}=net(s),i=safeSpan(s);
 if(i<0)return prompt('down','줄을 한 구간 감아야 다른 쪽까지 이을 수 있어요.',e);
 return prompt(i===s.aim?'use':turn(s.aim,i,options.length),'「'+tag(options[i])+'」 고리에 줄을 걸면 길이 이어져요.',e);
}
function throwLine(s,k){
 const {options,unused}=net(s);
 if(k==='down'){
  if(s.trail.length===1)return fail('첫 말뚝까지 감았어요.');
  s.trail.pop();s.aim=0;return say('갈고리가 풀렸어요. 다른 말뚝을 노려 봐요.');
 }
 if(!options.length)return fail('여기서 줄이 끊겨요. ↓ 로 직전 구간을 감으세요.');
 if(k==='left'||k==='right'){s.aim=mod(s.aim+sign(k),options.length);return say('「'+tag(options[s.aim])+'」 고리를 겨눴어요.')}
 const i=safeIndex(k,'rope',options.length);
 if(i<0&&k!=='use'&&k!=='up')return;
 s.trail.push(options[i<0?s.aim:i]);s.aim=0;
 if(unused.length===1)return tick(s,rope,'그물이 받쳐 줘요. 헐거운 다음 그물도 이어요.','통발과 바늘통을 건져 올렸어요.');
 return !net(s).options.length?fail('막다른 고리예요. ↓ 로 한 구간 감을 수 있어요.'):say('남은 점선을 따라 줄을 이으세요.');
}
function ropeDraw(g,s,e){
 const prev=back(e)&&e.prev.trail&&e.action!=='down'&&(s.step!==e.prev.step||s.trail.length>e.prev.trail.length);
 const z=prev?e.prev:s,{o,tip,unused,options}=net(z),a=options[z.aim],t=e.time;
 const pos=i=>coord(o,i),p=pos(tip);
 water(g,0,191,960,185,t);dock(g,15,267,158,24);dock(g,32,290,21,85);dock(g,130,290,21,85);
 e.actor(89,269,1,0,.87);
 for(const pair of o.edges){
  const [i,j]=pair,[x,y]=pos(i),[X,Y]=pos(j);
  if(unused.includes(pair)){line(g,x,y,X,Y,ink,5,3);line(g,x,y,X,Y,'#bed8d6',3,3)}
  else{
   line(g,x,y,X,Y,ink,10);line(g,x,y,X,Y,'#995931',7);line(g,x,y-2,X,Y-2,gold,3);
   line(g,x,y,X,Y,ivory,3,4);
  }
 }
 if(a!==undefined)line(g,...p,...pos(a),jade,4,2);
 const recommend=e.advised?options[safeSpan(z)]:undefined;
 for(let i=0;i<(o.xy?.length||o.w*3);i++){
  const [x,y]=pos(i);
  rect(g,x-10,y+12,20,24,ink);rect(g,x-6,y+14,11,20,oak);rect(g,x-9,y+21,18,4,tanColor);
  frame(g,x-22,y-22,44,44,tip===i?'#ac5a2f':options.includes(i)?'#236050':'#26323d',i===tip?ivory:options.includes(i)?jade:tanColor);
  e.label(tag(i),x,y,ivory,20);
  if(i===a)mark(g,x,y,59,59);if(i===recommend)glint(g,x+24,y-20,t);
 }
 if(prev){
  const dst=s.step===z.step?s.trail.at(-1):options[0];if(dst!=null)shaft(g,...p,...pos(dst),anim(e));
 }
 head(g,e,'통발을 받칠 그물 엮기','갈색 말뚝부터 모든 점선을 한 번씩 지나가세요');
 button(g,e,145,346,193,'↓ 줄 감기');
 button(g,e,480,346,387,'남은 구간 '+unused.length+'   ·   '+(a===undefined?'길 없음':'←  「'+tag(a)+'」  →'));
 button(g,e,812,346,214,'줄 화살 쏘기',jade);
}
const knots={
 title:'갯벌의 그물코',goals:['통발 그물','삿대 받침','바늘통 건지기'],
 start:'초록 고리 중 하나를 골라 줄 화살을 쏘세요. 지난 구간은 다시 못 지나가요.',
 help:(s,e)=>'← → 고리 · '+key(e)+' 쏘기 · ↓ 줄 감기',
 initial:()=>rope(),act:throwLine,hint:ropeHint,draw:ropeDraw,
 click(s,x,y){
  if(y>=322)return x<259?'down':x>688?'use':x<480?'left':'right';
  const {o,options}=net(s);
  const n=options.findIndex(i=>eq(x,y,...coord(o,i),72,72));
  if(n>=0)return 'rope'+n;
 },
 valid(s){
  if(!Array.isArray(s.trail)||s.trail[0]!==piers[s.step].start||s.trail.length>piers[s.step].edges.length+1)return false;
  const a=rope(s.step);
  for(const n of s.trail.slice(1)){if(!net(a).options.includes(n))return false;a.trail.push(n)}
  return span(s.aim,Math.max(1,net(s).options.length));
 }
};

// 2. A pulley carries the arrow through consecutive wind drums. Each local
// brake adds beats to every downstream drum. The two open ports are blue.
const drums=[[[0,4],[6,0],[5,7]],[[4,0],[0,5],[5,3],[4,2]],[[6,1],[7,2],[3,5],[7,1],[4,7]]];
const pulley=(step=0)=>({step,at:0,beats:drums[step].map(()=>1)});
function trace(s){
 let clock=0;
 return s.beats.map((d,i)=>{
  clock+=d;return {clock,port:clock%8,pass:drums[s.step][i].includes(clock%8)};
 });
}
function forecast(s){
 const row=drums[s.step];
 function advance(i,time){
  if(i===row.length)return [];
  for(const delay of [s.beats[i],1,2,3,4]){
   if(!row[i].includes((time+delay)%8))continue;
   const rest=advance(i+1,time+delay);if(rest)return [delay,...rest];
  }
 }
 const answer=advance(0,0);
 return {i:answer.findIndex((n,i)=>s.beats[i]!==n),answer};
}
function windHint(s,e){
 const {i,answer}=forecast(s);
 if(i<0)return prompt('use','모든 바늘이 푸른 홈을 가리켜요. 발사하세요.',e);
 const k=s.at!==i?turn(s.at,i,answer.length):turn(s.beats[i],answer[i],4,'down','up');
 return prompt(k,(i+1)+'번을 '+answer[i]+'박으로 정하세요. 뒤쪽 바늘도 같이 움직여요.',e);
}
function windAct(s,k){
 const n=s.beats.length;
 if(k==='left'||k==='right'){
  s.at=mod(s.at+sign(k),n);return say((s.at+1)+'번 바람통을 골랐어요.');
 }
 const i=safeIndex(k,'dial',n);
 if(i>=0){s.at=i;return say('위쪽 +로 늦추고 아래쪽 −로 앞당겨요.')}
 const alter=safeIndex(k,'plus',n),reduce=safeIndex(k,'minus',n);
 if(alter>=0||reduce>=0||k==='up'||k==='down'){
  if(alter>=0||reduce>=0)s.at=Math.max(alter,reduce);
  s.beats[s.at]=1+mod(s.beats[s.at]-1+(k==='up'||alter>=0?1:-1),4);
  return say((s.at+1)+'번까지 합쳐 '+trace(s)[s.at].clock+'박 · 바늘이 푸른 홈에 닿아야 해요.');
 }
 if(k!=='use')return;
 const miss=trace(s).findIndex(v=>!v.pass);
 if(miss>=0){s.at=miss;return fail((miss+1)+'번에서 걸렸어요. 앞쪽 통의 다른 푸른 홈도 확인해 보세요.')}
 return tick(s,pulley,'걸쇠가 풀렸어요. 다음 바람통까지 이어 쏘세요.','운반 줄이 통과했어요. 건조대가 천천히 내려와요.');
}
const drumX=(s,i)=>234+(i+.5)*689/s.beats.length;
function dialPt(x,beat,r){
 const angle=beat*Math.PI/4;
 return [x+Math.round(Math.sin(angle)*r),183-Math.round(Math.cos(angle)*r)];
}
function windDraw(g,s,e){
 const launch=back(e)&&e.action==='use'&&e.prev.beats;
 const z=launch?e.prev:s,r=trace(z),n=r.length,center=i=>drumX(z,i),t=e.time;
 const recommend=e.advised?forecast(z).i:-1;
 dock(g,15,273,178,23);dock(g,28,295,22,80);dock(g,146,295,22,80);e.actor(91,275,1,0,.89);
 for(let j=0;j<16;j++){
  const x=20+(j*157+Math.floor(t*(30+j*3)))%890;
  rect(g,x,62+j*15,16+j*2,2,'#9be8df99');
 }
 line(g,128,185,924,185,ink,7);line(g,128,185,924,185,tanColor,3);
 for(const [i,d] of r.entries()){
  const x=center(i),color=d.pass?jade:red,slots=drums[z.step][i];
  const H=j=>dialPt(x,j,50);
  for(let j=0;j<8;j++){line(g,...H(j),...H(j+1),ink,12);line(g,...H(j),...H(j+1),oak,6)}
  for(let j=0;j<8;j++){
   const [X,Y]=H(j);
   line(g,x,183,X,Y,ink,7);line(g,x,183,X,Y,j%2?tanColor:light,4);
   rect(g,X-10,Y-10,20,20,ink);rect(g,X-7,Y-7,14,14,slots.includes(j)?jade:'#7c6150');
   if(slots.includes(j))rect(g,X-3,Y-3,6,6,teal);
  }
  const end=dialPt(x,d.port,42);
  line(g,x,183,...end,ink,8);line(g,x,183,...end,color,5);
  frame(g,x-20,164,40,38,'#302b33',color);e.label(d.clock,x,183,ivory,17);
  if(z.at===i)mark(g,x,183,126,132,gold);
  button(g,e,x,80,102,'+   '+(i+1)+'번',z.at===i?jade:ivory);
  button(g,e,x,283,102,'−   '+z.beats[i]+'박',z.at===i?jade:ivory);
  if(i===recommend)glint(g,x+49,99,t);
 }
 if(launch){
  const idx=r.findIndex(d=>!d.pass);
  shaft(g,127,183,idx<0?930:center(idx),183,anim(e));
 }else shaft(g,115,183,165,183,1);
 head(g,e,'건조대 걸쇠에 화살 보내기','앞에서부터 박자를 더한 만큼 바늘이 시계 방향으로 돌아요');
 frame(g,22,320,647,49);e.label('맨 위가 시작점 · 초록 바늘은 통과 · 주황 바늘은 막힘',343,345,ivory,17);
 button(g,e,815,344,222,'운반 줄 발사',jade);
}
const wind={
 title:'굴뚝 속의 바람통',goals:['나무빗장','황동 걸쇠','덧댄 그물'],
 start:'바늘은 통을 지날 때를 미리 보여 줘요. 박자를 바꿔 모두 푸른 홈에 맞추세요.',
 help:(s,e)=>'← → 통 고르기 · ↑ ↓ 박자 조절 · '+key(e)+' 발사',
 initial:()=>pulley(),hint:windHint,act:windAct,draw:windDraw,
 valid:s=>Array.isArray(s.beats)&&s.beats.length===drums[s.step].length&&span(s.at,s.beats.length)&&s.beats.every(v=>Number.isInteger(v)&&v>0&&v<=4),
 click(s,x,y){
  if(y>316&&x>670)return 'use';
  const i=Math.floor((x-234)*s.beats.length/689);
  if(span(i,s.beats.length)&&y>=48&&y<=312)return (y<114?'plus':y>250?'minus':'dial')+i;
 }
};
// 4. Piercing shots pass through every knot on a ray. The same line reels
// that shot back. Enumerating small covers makes every mistaken shot reversible.
const roofs=[
 {knots:[33,25,17,22,29,15],glass:[13,19,20]},
 {knots:[4,12,20,14,21,0,32,16,24],glass:[19,2,5,33]},
 {knots:[10,3,24,2,18,33,19,12,5,29,17],glass:[21,7,13,20,15]}
];
const beam=(step=0)=>({step,at:3,angle:1,lines:[]});
const rayID=s=>s.at*3+s.angle;
function path(id){
 const x0=Math.floor(id/3),d=id%3-1,points=[];
 for(let i=0;i<5;i++){
  const col=x0+d*i;if(!span(col,7))break;
  points.push(i*7+col);
 }
 return points;
}
const ids=Array.from({length:21},(_,i)=>i),rays=ids.map(path);
const cut=(lines,k)=>lines.some(i=>rays[i].includes(k));
const safeRay=(o,id)=>!o.glass.some(k=>rays[id].includes(k))&&o.knots.some(k=>rays[id].includes(k));
const solutions=roofs.map((o,i)=>{
 const rows=[],valid=ids.filter(n=>safeRay(o,n));
 function rec(j,set){
  if(set.length===i+2){if(o.knots.every(k=>cut(set,k)))rows.push(set);return}
  for(let k=j;k<valid.length;k++)rec(k+1,[...set,valid[k]]);
 }
 rec(0,[]);return rows;
});
function desired(s){
 const overlap=row=>row.filter(id=>s.lines.includes(id)).length;
 const best=solutions[s.step].reduce((a,b)=>overlap(a)>=overlap(b)?a:b);
 return s.lines.find(id=>!best.includes(id))??best.find(id=>!s.lines.includes(id));
}
const angles=['↖','↑','↗'];
function rayHint(s,e){
 const id=desired(s);
 if(id==null)return '도구들을 다 내렸어요.';
 const at=Math.floor(id/3),angle=id%3;
 const k=s.at!==at?turn(s.at,at,7):s.angle!==angle?turn(s.angle,angle,3,'down','up'):'use';
 return prompt(k,(at+1)+'번에서 '+angles[angle]+' 방향으로 '+(s.lines.includes(id)?'아까 쏜 화살을 회수해요.':'끈을 꿰뚫어요.'),e);
}
function rayAct(s,k){
 const id=safeIndex(k,'dock',7),d=safeIndex(k,'dir',3);
 if(k==='left'||k==='right'||id>=0){s.at=id>=0?id:mod(s.at+sign(k),7);return say((s.at+1)+'번 발판에서 조준해요.')}
 if(k==='up'||k==='down'||d>=0){s.angle=d>=0?d:mod(s.angle+(k==='up'?1:-1),3);return say(angles[s.angle]+' 방향으로 쏠 수 있어요.')}
 if(k!=='use')return;
 const o=goal(roofs,s),a=rayID(s);
 if(s.lines.includes(a)){s.lines.splice(s.lines.indexOf(a),1);return say('화살을 회수했어요. 줄을 다시 팽팽하게 당겼어요.')}
 if(!safeRay(o,a))return fail(o.glass.some(k=>rays[a].includes(k))?'붉은 유리병이 걸려요. 다른 사선을 찾아요.':'저 방향엔 맞힐 매듭이 없어요.');
 if(s.lines.length>=2+s.step)return fail('화살이 없어요. 쏜 자리를 다시 겨눠 회수하세요.');
 s.lines.push(a);
 const n=o.knots.filter(k=>!cut(s.lines,k)).length;
 if(!n)return tick(s,beam,'매듭이 다 풀렸어요. 옆 선반도 내려 주세요.','병 하나 안 깨졌어요. 유리공의 도구가 무사해요.');
 return say('남은 매듭 '+n+'개 · 같은 자리에서 다시 쏘면 화살을 회수해요.');
}
const grid=i=>[141+(i%7)*83,253-Math.floor(i/7)*44];
const jar=['..kkkkk..','..khhhk..','..krhrk..','.khrhrhk.','khwhrrrrk','kwhrroook','krrrrrokk','.koooook.','..kkkkk..'];
function rayDraw(g,s,e){
 const firing=back(e)&&e.action==='use'&&e.prev.lines;
 const z=firing?e.prev:s,o=roofs[z.step],t=e.time,a=rayID(z),active=rays[a];
 const pick=e.advised?desired(z):null;
 panelShelf(g);
 for(let i=0;i<35;i++){
  const [x,y]=grid(i);
  if(o.knots.includes(i)){
   if(cut(z.lines,i)){line(g,x-9,y,x-2,y+8,jade,4);line(g,x-2,y+8,x+10,y-10,jade,4)}
   else{
    line(g,x,y-20,x,y+18,ink,7);line(g,x,y-20,x,y+18,tanColor,4);
    pixel(g,x,y,['..kkk..','.kgwgk.','kgwkwgk','kwkkkwk','kgwkwgk','.kgwgk.','..kkk..'],{k:ink,w:ivory,g:gold},4);
   }
  }else if(o.glass.includes(i))pixel(g,x,y,jar,{k:ink,h:gold,r:'#ea625d',w:ivory,o:'#ad3547'},4);
  else rect(g,x-3,y-2,6,4,'#857565');
 }
 for(const id of z.lines)line(g,...grid(rays[id][0]),...grid(rays[id].at(-1)),jade,3,3);
 const src=grid(active[0]),dst=grid(active.at(-1));
 line(g,...src,...dst,o.glass.some(i=>active.includes(i))?red:gold,3,2);
 for(const i of active)mark(g,...grid(i),51,38,o.glass.includes(i)?red:gold);
 for(let i=0;i<7;i++){
  const [x]=grid(i);dock(g,x-39,324,78,31);
  e.label(i+1,x,340,z.at===i?gold:ivory,17);
  if(z.at===i)mark(g,x,340,73,30);
  if(pick!=null&&Math.floor(pick/3)===i)glint(g,x+22,339,t);
 }
 e.actor(src[0],326,z.angle===0?-1:1,0,.49);
 if(firing)shaft(g,...src,...dst,anim(e));
 frame(g,701,64,228,291,'#132f36');
 e.label('남은 화살 '+(2+z.step-z.lines.length),815,93,gold,19);
 e.label('쏜 자리',814,131,ivory,17);
 e.label(z.lines.map(v=>(Math.floor(v/3)+1)+angles[v%3]).join('  ')||'없음',815,160,jade,18);
 for(let d=0;d<3;d++){
  const x=747+67*d;
  button(g,e,x,212,57,angles[d],z.angle===d?jade:ivory);
  if(z.angle===d)mark(g,x,212,56,42);
 }
 button(g,e,815,271,188,z.lines.includes(a)?'화살 회수':'관통 화살',jade);
 e.label('쏜 자리에서 다시 회수',815,320,ivory,17);
 head(g,e,'유리공의 선반 내리기','붉은 병을 피해 금빛 매듭을 한 발에 여럿 꿰뚫어요');
}
function panelShelf(g){
 frame(g,81,54,623,229,'#2b303b','#a4764e');
 for(let i=0;i<=5;i++)dock(g,88,56+i*44,606,9);
}
const shelf={
 title:'유리병 사이로',goals:['매듭 여섯 개','세 갈래 사선','장인의 마지막 짐'],
 start:'왼쪽 아래부터 발판 번호가 붙어 있어요. 한 번 쏘면 화살이 끝까지 나가요.',
 help:(s,e)=>'← → 발판 이동 · ↑ ↓ 조준 · '+key(e)+' 발사 또는 회수',
 initial:()=>beam(),act:rayAct,hint:rayHint,draw:rayDraw,
 click(s,x,y){
  if(eq(x,y,815,271,198,54))return 'use';
  if(eq(x,y,814,212,200,54))return 'dir'+Math.round((x-747)/67);
  if(y>=281&&x>=100&&x<=680)return 'dock'+Math.round((x-141)/83);
 },
 valid:s=>span(s.at,7)&&span(s.angle,3)&&Array.isArray(s.lines)&&s.lines.length<=s.step+2&&new Set(s.lines).size===s.lines.length&&s.lines.every(id=>span(id,21)&&safeRay(roofs[s.step],id))
};

// 5. The tow line reaches only the next row of buoys. Reverse the last pull
// when a sack is missed. Waiting a beat flips every red and blue boom.
const charts=[
 ['...#^AA.','.B*.#*^G','S..^BA..','...v..A.','.^#.....'],
 ['.#^#v^^.','..v^#.B.','S*A..B*.','.AA*v.vG','..A.AB..'],
 ['....v.#G','..A*##*.','S*#AB.A.','.....^#.','.#^.^v..']
];
const sail=(step=0)=>({step,aim:0,course:[]});
const start=()=>({x:0,y:2,beat:0});
const shut=(code,b)=>code===(b?'A':'B');
function pull(chart,pos,d){
 const x=pos.x+1,y=pos.y+d,beat=pos.beat^1;
 const blocked=label=>({label});
 if(d===2)return {...pos,beat};
 const code=chart[y]?.[x];
 if(!code||code==='#')return blocked('바윗돌이 걸려요. 다른 말뚝을 조준하세요.');
 if(shut(code,pos.beat))return blocked('차단봉이 닫혔어요. → 로 한 박자 기다리세요.');
 const dest=y+(code==='^'?-1:code==='v'?1:0),tile=chart[dest]?.[x];
 if(!tile||tile==='#'||code!==tile&&'ABv^'.includes(tile))return blocked('물살에 휩쓸려요. 화살표 끝이 비어 있어야 해요.');
 if(chart.some(r=>r[x]==='*')&&tile!=='*')return blocked('짐을 놓치면 안 돼요. 이 뱃길의 상자를 건져요.');
 if(x===7&&tile!=='G')return blocked('접안할 자리가 없어요. 금빛 깃발을 찾으세요.');
 return {x,y:dest,beat};
}
function boatAt(s){
 let pos=start();
 for(const d of s.course){
  if(![-1,0,1,2].includes(d)||pos.x===7)return;
  pos=pull(charts[s.step],pos,d);if(pos.label)return;
 }
 return pos;
}
function tow(s,k){
 if(k==='up'||k==='down'){
  s.aim=mod(s.aim+1+sign(k),3)-1;return say('다음 줄의 '+['위쪽','정면','아래쪽'][s.aim+1]+' 말뚝을 겨눠요.');
 }
 const pick=safeIndex(k,'tow',3);
 if(pick>=0){s.aim=pick-1;return say('사용을 누르면 이쪽으로 화살을 쏴요.')}
 if(k==='left'){
  if(!s.course.length)return fail('출발한 자리예요.');
  s.course.pop();return say('밧줄을 되감아 앞서 있던 자리로 돌아왔어요.');
 }
 if(k!=='right'&&k!=='use')return;
 const d=k==='right'?2:s.aim,p=pull(charts[s.step],boatAt(s),d);
 if(p.label)return fail(p.label);
 if(d===2&&s.course.at(-1)===2)s.course.pop();else s.course.push(d);
 if(p.x===7)return tick(s,sail,'짐을 부두에 묶었어요. 다음 뗏목도 인도해요.','바느질 상자까지 해솔의 나룻배에 실었어요.');
 return say(d===2?'한 박자 기다렸어요. 차단봉이 바뀌었어요.':charts[s.step][p.y][p.x]==='*'?'짐을 건졌어요! 금빛 깃발까지 운반해요.':'물살을 보며 다음 말뚝에 밧줄을 거세요.');
}
function nextPull(s){
 const chart=charts[s.step],q=[[boatAt(s),null]],seen=new Set();
 for(const [p,first] of q){
  const tag=100*p.beat+10*p.x+p.y;
  if(seen.has(tag))continue;seen.add(tag);
  for(const d of [0,-1,1,2]){
   const a=pull(chart,p,d);if(a.label)continue;
   if(a.x===7)return first??d;
   q.push([a,first??d]);
  }
 }
}
function tideHint(s,e){
 const n=nextPull(s);
 if(n===undefined)return prompt('left','되감아 다른 말뚝을 찾아요.',e);
 if(n===2)return prompt('right','한 박자 기다리면 차단봉이 열려요.',e);
 return prompt(n===s.aim?'use':turn(s.aim,n,3,'up','down'),['오른쪽 위','오른쪽','오른쪽 아래'][n+1]+' 말뚝에 화살을 걸어요.',e);
}
const seaAt=(x,y)=>[219+92*x,83+50*y];
function drawTide(g,s,e){
 const early=back(e)&&['use','right'].includes(e.action)&&e.prev.course;
 const z=early?e.prev:s,chart=charts[z.step],p=boatAt(z),f=e.advised?nextPull(z):null,now=e.time;
 const going=early&&e.action==='use'&&pull(chart,p,e.prev.aim);
 const b=going&&!going.label?going:p;
 const [fromX,fromY]=seaAt(p.x,p.y),[toX,toY]=seaAt(b.x,b.y);
 frame(g,164,50,772,263);water(g,170,55,760,252,now);
 for(let j=0;j<5;j++)for(let i=0;i<8;i++){
  const [x,y]=seaAt(i,j),t=chart[j][i];
  rect(g,x-16,y+12,32,3,'#377890');
  if(t==='#'){
   pixel(g,x,y,['....kkk....','..kkgggkk..','.kggwgggdk.','kgwgggddgdk','kgdgdddgddk','.kdddddddk.','..kkkkkkk..'],{k:ink,g:'#627184',d:'#384352',w:'#b5b4ab'},5);
  }else if(t==='*'){
   if(i<=p.x&&p.x!==i){e.label('✓',x,y,jade,22)}
   else{dock(g,x-21,y-15,42,31);rect(g,x-6,y-14,10,28,gold);rect(g,x-19,y-6,38,7,gold);glint(g,x+15,y-12,now)}
  }else if(t==='G'){
   line(g,x-15,y-17,x-15,y+18,ivory,4);
   for(let n=0;n<7;n++)rect(g,x-12,y-18+3*n,30-Math.abs(3-n)*6,3,gold);
   dock(g,x-26,y+13,52,9);
  }else if(t==='A'||t==='B'){
   const closed=shut(t,p.beat);
   for(const sign of [-1,1]){
    rect(g,x+sign*23-4,y-14,8,28,ink);
    line(g,x+sign*23,y,x+sign*(closed?0:14),y+(closed?0:-13),closed?red:jade,6);
   }
   e.label(closed?'×':'○',x,y,closed?red:jade,17);
  }else if(t==='v'||t==='^'){
   const d=t==='v'?1:-1;
   for(const k of [-1,1]){
    line(g,x-13,y+k*7-d*7,x,y+k*7+d*3,frost,5);
    line(g,x,y+k*7+d*3,x+13,y+k*7-d*7,frost,5);
   }
  }else{rect(g,x-4,y-8,8,17,ink);rect(g,x-3,y-8,6,7,tanColor)}
  if(i===p.x+1&&j===p.y+z.aim)mark(g,x,y,71,45,gold);
  if(i===p.x+1&&f!=null&&f!==2&&j===p.y+f)glint(g,x+24,y-12,now);
 }
 const u=early?anim(e):0,bx=fromX+(toX-fromX)*u,by=fromY+(toY-fromY)*u+Math.round(Math.sin(now*3)*2);
 if(p.x<7&&span(p.y+z.aim,5))line(g,fromX,fromY,...seaAt(p.x+1,p.y+z.aim),gold,3,3);
 dock(g,bx-28,by-11,56,24);for(let j=-1;j<=1;j++)rect(g,bx+j*16-2,by-12,4,25,'#ffe1a0');
 rect(g,bx-2,by-24,4,23,ink);rect(g,bx,by-23,21,10,jade);
 dock(g,13,238,146,22);dock(g,37,260,22,50);e.actor(86,240,1,0,.87);
 e.label('노란 짐을',84,94,gold,18);e.label('전부 건져요',84,119,ivory,17);
 for(let j=0;j<3;j++)button(g,e,84+j*74,345,64,['↗','→','↘'][j],j===z.aim+1?jade:ivory);
 button(g,e,376,345,175,'← 한 수 전');
 button(g,e,591,345,199,'→ 한 박자 대기');
 button(g,e,822,345,214,'밧줄 쏘기',jade);
 head(g,e,'짐을 건져 깃발까지 인도하기','물살은 한 칸 밀고, 붉은 봉은 한 박자 뒤에 열려요');
}
const tide={
 title:'새벽의 짐 뗏목',goals:['가위 상자','바늘 쌈지','재봉틀 부품'],
 start:'다음 줄의 말뚝을 겨눠요. 붉은 봉은 닫혀 있고, 물살은 화살표대로 한 칸 밀어요.',
 initial:()=>sail(),help:(s,e)=>'↑ ↓ 조준 · '+key(e)+' 쏘기 · → 기다리기 · ← 되감기',
 hint:tideHint,draw:drawTide,act:tow,
 valid:s=>[-1,0,1].includes(s.aim)&&Array.isArray(s.course)&&s.course.length<=14&&s.course.every((d,i)=>!(i&&d===2&&s.course[i-1]===2))&&!!boatAt(s),
 click(s,x,y){
  if(y>=319)return x<269?'tow'+Math.max(0,Math.min(2,Math.round((x-84)/74))):x<478?'left':x<700?'right':'use';
  const p=boatAt(s);
  for(let j=-1;j<=1;j++)if(eq(x,y,...seaAt(p.x+1,p.y+j),88,48))return j===s.aim?'use':'tow'+(j+1);
 }
};
// The shared UI validates the stage number. Check nested checkpoint data too,
// including when an interrupted save restores a valid step but invalid arrays.
function prepare(sc){
 const check=s=>{
  if(!s||!span(s.step,3)||!sc.valid(s))return false;
  if(s.done!==undefined&&(s.done!==true||s.step!==2))return false;
  if(sc===wind)return !s.done||trace(s).every(d=>d.pass);
  const complete=sc===knots?net(s).unused.length===0:sc===shelf?roofs[s.step].knots.every(k=>cut(s.lines,k)):boatAt(s).x===7;
  return complete===!!s.done;
 };
 const clean=s=>check(s)?s:sc.initial();
 return {...sc,valid:check,
  hint(s,e){return sc.hint(clean(s),e)},
  click(s,x,y,e){return sc.click(clean(s),x,y,e)},
  draw(g,s,e){sc.draw(g,clean(s),{...e,prev:e.prev&&check(e.prev)?e.prev:null})},
  act(s,k,e){
   if(!check(s)){
    for(const name of Object.keys(s))delete s[name];
    Object.assign(s,sc.initial());return say('이 현장 기록을 읽지 못해 첫 단계로 돌아왔어요.');
   }
   if(s.done||typeof k!=='string')return;
   return sc.act(s,k,e);
  }
 };
}
window.LeafDispatch.register('nightpine',{
 npc:'전령 해솔',title:'못다 실은 짐',
 intro:[
  '부두에서 맡긴 물건을 되찾아 달라는 부탁을 받았어요. 그런데 제 가방이 영 작아서요.',
  '@가방이요? 해솔 씨, 등에 멘 게 제 몸통만 한데요.',
  '여기에 그물바늘이랑 유리공의 도구를 넣고, 약초 말릴 건조대까지 넣으려면…',
  '@잠깐만요. 약초가 아니라 건조대까지요?',
  '네. 짐칸을 비워야 아이들이 탈 수 있었대요. 다들 손에 들고 있던 연장부터 놓으셨죠.',
  '@건너편에 가서도 일하실 텐데. 급히 놓고 간 자리는 알고 계세요?',
  '물건마다 주인이 그린 약도가 있어요. 짐을 물가까지만 옮겨 주시면 빈 나룻배로 제가 실어 나를게요.',
  '@맡겨 주세요. 오늘은 화살마다 낚싯줄을 달아야겠네요.'
 ],
 ending:[
  '배를 비워 두길 잘했어요. 돌아오는 길에 손님을 한가득 태웠거든요.',
  '@또 짐이 남았어요?',
  '그물바늘 주인이 잡은 물고기, 약초꾼이 달인 차, 그리고 새로 만든 유리잔이요.',
  '@그럼 이 보자기는 누가 바느질해 주신 건지 알겠네요.',
  '한 귀퉁이에 자수를 놓으셨어요. 이 길쭉한 건 화살이고, 옆에 동그란 건 뭘까요?',
  '@해솔 씨 가방이죠. 등에 멘 사람보다 크게 그리셨네요.',
  '아, 어쩐지. 그림 속에서도 제가 저걸 메고 낑낑대고 있더라니까요!'
 ],
 fields:[
  {i:1,object:'끊긴 그물',scene:prepare(knots),
   lead:['갯벌에 통발이 쏟아졌어요. 어부가 그걸 받치던 그물에 바늘통도 걸려 있대요.',
    '@발을 내디디면 더 빠질 것 같아요. 여기서 말뚝에 줄 화살을 걸면 어때요?',
    '금빛 줄 한 타래를 드릴게요. 길이가 딱 맞아서 같은 구간에 두 번 걸 몫은 없어요.',
    '@좋아요. 잘못 걸면 화살에 단 갈고리를 풀어 되감을게요.'],
   done:['통발은 받았어요. 그런데 정작 중요한 바늘통은 비어 있던데요?',
    '@어부가 허리춤에 바늘을 꽂아 두셨대요. 통에는 그동안 제자들이 만든 걸 모아 두셨고요.',
    '어라, 밑바닥이 열려요. 여기 짧은 바늘마다 이름까지 새겼네요!',
    '@통째로 챙겨 주세요. 건너가서도 제자들한테 가르쳐 주실 거래요.']},
  {i:2,object:'묶인 건조대',scene:prepare(wind),
   lead:['약초 향이 나죠? 저 바람통에 매달린 게 섬의 마지막 건조대예요.',
    '@줄을 쏘려면 통마다 뚫린 홈을 지나야 해요. 죄다 다른 때에 열리는데요.',
    '줄이 풀리는 속도를 바꿀 수 있대요. 각 통을 지나는 박자를 정해 놓으면 돼요.',
    '@앞에서 늦추면 그다음 통에도 늦게 닿겠네요. 바늘로 미리 맞춰 볼게요.'],
   done:['건조대를 내리니까 작은 베개가 떨어졌어요. 이건 또 누구 물건일까요?',
    '@향을 맡아 보세요. 말린 약초가 가득해요. 잠이 안 오는 아이들한테 나눠 줬대요.',
    '나룻배에서 하나 빌려 써도 될까요? 저도 통 잠을 못 자서요.',
    '@일단 부두에 닿거든요. 노를 쥔 채로 주무시진 말고요.']},
  {i:4,object:'유리공의 선반',scene:prepare(shelf),
   lead:['솜을 잔뜩 가져왔는데 선반을 내리기도 전에 병이 깨질까 겁이 나요.',
    '@쇠고리를 꿴 매듭이 보여요. 가느다란 관통 화살이면 한 번에 여럿 풀 수 있겠어요.',
    '관통 화살은 남은 게 얼마 없어요. 병 뒤에 있는 매듭은 어떻게 하죠?',
    '@쏠 자리를 옮기면 병을 비켜 갈 수 있어요. 화살은 줄에 묶어서 다시 거둬들일게요.'],
   done:['내려 주신 병마다 모래가 든 거 보셨어요? 유리공이 그러는데 전부 빛깔이 다르대요.',
    '@이 모래로 만든 잔을 햇빛에 대면 밤솔섬 바다가 비친다나요.',
    '잔을 만들면 꼭 하나만 달라고 해야겠어요. 집에 두고 보고 싶어요.',
    '@그럼 여기 솜도 챙겨 두세요. 돌아올 땐 흔들려도 깨지지 않게요.']},
  {i:5,object:'빈 짐 뗏목',scene:prepare(tide),
   lead:['오래된 재봉틀을 분해해서 상자에 나눠 담았대요. 부두가 무너져 다 흩어졌어요.',
    '@화살에 줄을 매서 물길의 말뚝에 걸어 볼게요. 빈 뗏목을 끌어다 상자를 실을 수 있어요.',
    '물살을 조심하세요. 파도가 칠 때마다 길을 막는 차단봉도 번갈아 열려요.',
    '@노 젓는 박자에 맞춰 기다리면 되겠네요. 상자 하나도 놓치지 않을게요.'],
   done:['재봉틀은 조립이 끝났어요. 제 어깨끈에 천을 덧대 주신다고 가방을 비워 달라시네요.',
    '@그 큰 가방을요? 저도 도와드릴게요. 바닥에 뭐가 이렇게 많아요?',
    '어머, 잃어버린 줄 알았던 반짇고리예요. 이건 여울에서 주운 단추고…',
    '@빈 뗏목을 끌고 오길 잘했네요. 해솔 씨 짐부터 실어야겠어요.']}
 ]
});
})();

