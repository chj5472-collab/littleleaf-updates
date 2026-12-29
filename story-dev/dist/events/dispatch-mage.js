'use strict';
// A wooden swallow dreams of spring. These are local, turn-based illusions.
// No player stats, combat timers, asset fetches or incidental random rolls.
(()=>{
 const C='#fff5d9',G='#ffda78',M='#97ffd6',R='#ffab9d',B='#9addff',K='#141629',L='#6c453c';
 const dirs=['left','right','up','down'],arrows=['←','→','↑','↓'],dx=[-1,1,0,0],dy=[0,0,-1,1];
 const ok=(note='',fx='move')=>({note,fx}),warn=t=>ok(t,'bad'),chime=t=>ok(t,'chime');
 const span=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
 const mod=(v,n)=>(v+n)%n;
 const use=e=>e?.key||'Space';
 const hit=(x,y,a,b,w,h)=>x>=a&&x<a+w&&y>=b&&y<b+h;
 const near=(a,d,w,h)=>{
  const x=a%w+dx[d],y=Math.floor(a/w)+dy[d];return x>=0&&x<w&&y>=0&&y<h?x+w*y:-1;
 };
 function steer(p,d,w,h){
  return mod(p%w+dx[d],w)+w*mod(Math.floor(p/w)+dy[d],h);
 }
 function aim(p,q,w,h){
  const a=p%w,b=q%w,c=Math.floor(p/w),d=Math.floor(q/w);
  return a!==b?(mod(a-b,w)<mod(b-a,w)?0:1):c!==d?(mod(c-d,h)<mod(d-c,h)?2:3):4;
 }
 function guide(p,q,w,h,e,advice){
  const d=aim(p,q,w,h);
  return (arrows[d]||use(e))+' · '+advice;
 }
 function xy(i,w,x=492){return [x+(i%w-(w-1)/2)*63,93+Math.floor(i/w)*61]}
 function clicked(x,y,w,c=492){
  for(let i=0;i<4*w;i++){const [a,b]=xy(i,w,c);if(hit(x,y,a-30,b-30,61,61))return 'cell'+i}
 }
 function select(s,k,w){
  const d=dirs.indexOf(k);
  if(d>=0){s.p=steer(s.p,d,w,4);return false}
  if(/^cell\d{1,2}$/.test(k)&&span(+k.slice(4),w*4)){s.p=+k.slice(4);return true}
  return k==='use';
 }
 function scene(title,goals,make,valid,rules){
  const initial=(step=0)=>({...make(step),step,done:false});
  const intact=s=>{
   if(!s||!span(s.step,goals.length)||typeof s.done!=='boolean'||s.done&&s.step!==2)return false;
   try{return !!valid(s)}catch{return false}
  };
  const recover=s=>intact(s)?s:initial(span(s?.step,3)?s.step:0);
  return {
   title,goals,valid:intact,initial:()=>initial(),start:rules.start,
   help(s,e){return rules.help(recover(s),e)},
   hint(s,e){return s?.done?'토리에게 돌아가서 들려주세요.':rules.hint(recover(s),e)},
   draw(g,s,e){rules.draw(g,recover(s),e)},
   click(s,x,y,e){return rules.click(recover(s),x,y,e)},
   act(s,k,e){
    if(!intact(s)){const fresh=recover(s);for(const x of Object.keys(s))delete s[x];Object.assign(s,fresh)}
    if(s.done)return {won:true,fx:'good',note:rules.finish[2]};
    const r=rules.turn(s,k,e)||ok();
    if(r.retry){Object.assign(s,initial(s.step));return ok('이 장면만 처음으로 돌렸어요.')}
    if(!r.clear)return r;
    const msg=rules.finish[s.step];
    if(s.step===2){s.done=true;return {won:true,note:msg,fx:'good'}}
    Object.assign(s,initial(s.step+1));return ok(msg,'good');
   }
  };
 }
 // Pixel motifs use an integer pitch throughout the 960 by 376 field.
 function box(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function panel(g,x,y,w,h,bg='#203342',rim='#bc8656'){
  for(const [d,c] of [[0,K],[2,rim],[4,bg]]){
   box(g,x+d+4,y+d,w-2*d-8,h-2*d,c);box(g,x+d,y+d+4,w-2*d,h-2*d-8,c);
  }
  box(g,x+8,y+5,w-16,2,'#fffad226');box(g,x+8,y+h-8,w-16,3,'#120e3038');
 }
 function star(g,x,y,c,n=3){
  box(g,x-n*2,y-n/2,n*4,n,c);box(g,x-n/2,y-n*2,n,n*4,c);box(g,x-n,y-n,n*2,n*2,C);
 }
 function focus(g,x,y,e,size=60){
  const a=size/2+(Math.sin(e.time*5)>0?0:1);
  for(const u of [-1,1])for(const v of [-1,1]){
   const i=x+u*a,j=y+v*a;
   box(g,i-2,j-(v>0?13:2),4,15,G);box(g,i-(u>0?13:2),j-2,15,4,G);
  }
 }
 function suggest(g,x,y,e){
  const b=y-28+Math.round(Math.sin(e.time*6)*3);
  for(let i=0;i<4;i++)box(g,x-10+i*3,b+3*i,20-i*6,3,i?M:C);
 }
 function art(g,x,y,rows,pal,z=3,flip=false){
  const w=rows[0].length;
  rows.forEach((r,j)=>{
   for(let i=0;i<r.length;){
    const t=r[i];let end=i+1;while(end<r.length&&r[end]===t)end++;
    if(t!=='.')box(g,x+(flip?w-end-w/2:i-w/2)*z,y+(j-rows.length/2)*z,(end-i)*z,z,pal[+t]);
    i=end;
   }
  });
 }
 const feather=['.....00.......','....0230......','...024430.....','...023330.....','...012230.00..','..00011100230.','..02522622340.','000252262230..','..012211230...','...0112330....','....01230.....','...01000......','..00..0.......'];
 const leaf=['.......00000','.....0034430','...003444320','..0334333220','.0333335220.','.032225220..','032225220...','02255200....','015000......','000.........'];
 const dew=['.....0.....','....030....','...02330...','...02330...','..0234430..','.023443330.','01234332220','01233332220','01122222210','.011222110.','..0011100..','....000....'];
 const boulder=['.....0000....','...00333200..','..0344322220.','.03332221120.','.02322213220.','0222122331210','0121222211110','011111111110.','.0000000000..'];
 const stone=(g,x,y)=>art(g,x,y,boulder,[K,'#292845','#4d546a','#74809a','#a4b7c1']);
 const droplet=(g,x,y,v=3)=>art(g,x,y,dew,[K,'#205294','#349bcd','#7bebfd',C],v);
 const bud=(g,x,y,z=3)=>art(g,x,y,leaf,[K,'#2e5d54','#44855b','#9ad761','#eaf992','#bc854e'],z);
 function swallow(g,x,y,t,blue=false,z=4,flip=false){
  const bird=feather.slice();
  if(Math.sin(6*t)<0)bird.splice(0,4,'..............','..............','...0000.......','...023300.....');
  art(g,x,y,bird,[K,blue?'#2d4384':'#77402f',blue?'#3c91ac':'#c6763c',blue?'#77e9e8':'#ffbd61',C,K,blue?'#608eca':'#a64536'],z,flip);
 }
 function title(g,e,left,right,bg){
  panel(g,18,10,924,39,bg);star(g,43,30,G);
  e.label(left,63,30,G,18,'left');e.label(right,918,30,C,17,'right');
  for(let i=0;i<14;i++){
   const x=(11+i*157+Math.cos(e.time+i)*6)%956,y=314-mod(37*i+e.time*(5+i%3),251);
   if(Math.sin(e.time*2-i*7)>.25)star(g,x,y,'#e5fbff6a',2);
  }
 }
 function footer(g,e,txt,c=C){panel(g,45,323,870,43,'#192537');e.label(txt,480,345,c,18)}
 function aside(g,e,x,w,heading,body,tone='#1c3941'){
  panel(g,x,66,w,235,tone);
  e.label(heading,x+w/2,93,G,19);
  body.forEach((s,i)=>e.label(s,x+w/2,221+i*25,C,16));
 }
 function square(g,x,y,bg,border){
  box(g,x-29,y-28,58,57,K);box(g,x-27,y-26,54,52,border||'#56675c');
  box(g,x-25,y-24,50,47,bg);box(g,x-22,y-23,44,2,'#ffefa61d');
 }

 // 1. Ice stamps. The highlighted dot is always the cursor, not the shape's corner.
 // Each bed has one tiling. Keep its witness as the root of an unambiguous hint.
 const patterns=[[[0,0],[-1,0],[1,0]],[[0,0],[0,1],[0,-1]],[[0,0],[1,0],[0,1]],[[0,0],[-1,0],[0,-1]],[[0,0],[0,-1],[1,0]],[[0,0],[-1,0],[1,0],[0,1]],[[0,0],[-1,0],[0,-1],[1,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]]];
 const beds=[
  {w:5,order:[0,2,3,1],holes:[3,4,7,8,9,15,16,17],path:[12,1,19,5]},
  {w:6,order:[5,2,1,4,7],holes:[0,1,2,3,17,22,23],path:[8,15,12,19,4]},
  {w:7,order:[3,6,1,0,7,4,2],holes:[0,1,6,21],path:[27,18,9,23,7,12,3]}
 ];
 const iceColors=['#66d5e7','#b19af8','#ed9bc5','#f2ba74','#88dc9b','#7baffe','#ef9779'];
 const iceDark=['#237397','#584786','#954164','#884b27','#29614f','#3c559b','#7a3f4a'];
 function stamp(b,j,p){
  if(!span(p,b.w*4)||j>=b.order.length)return [];
  return patterns[b.order[j]].map(([x,y])=>{
   const a=p%b.w+x,q=p+x+y*b.w;
   return span(a,b.w)&&span(q,4*b.w)?q:-1;
  });
 }
 function patch(s){
  const b=beds[s.step],grid=Array(b.w*4).fill(-1);
  for(const x of b.holes)grid[x]=-2;
  for(let j=0;j<s.marks.length;j++){
   const tiles=stamp(b,j,s.marks[j]);
   if(!tiles.length||tiles.some(t=>grid[t]!==-1))return null;
   for(const t of tiles)grid[t]=j;
  }
  return grid;
 }
 function correct(s){
  const path=beds[s.step].path,i=s.marks.findIndex((v,j)=>v!==path[j]);
  return i<0?{p:path[s.marks.length],cut:false}:{p:s.marks[i],cut:true};
 }
 function rune(g,id,x,y,z,c){
  for(const [u,v] of patterns[id]){
   box(g,x+u*z-z/2,y+v*z-z/2,z,z,K);box(g,x+u*z-z/2+2,y+v*z-z/2+2,z-4,z-4,c);
  }
  box(g,x-3,y-3,6,6,C);
 }
 const garden=scene('날개에 맺힌 이슬',['겹잎의 서리','갈라진 새순','안개꽃 한 줌'],
  step=>({p:beds[step].w+1,marks:[]}),
  s=>span(s.p,4*beds[s.step].w)&&Array.isArray(s.marks)&&s.marks.length<=beds[s.step].order.length&&s.done===(s.marks.length===beds[s.step].order.length)&&patch(s),{
  start:'작은 흰 점이 주문의 중심이에요. 얼린 칸을 다시 누르면 그 주문부터 되돌려요.',
  finish:['이슬을 한 장에 담았어요. 이번에는 네 갈래 주문이 섞여요.','깃털에 빛이 도네요. 남은 일곱 문양을 모두 새겨요.','서리를 털어 내니 날개에서 어린 잎의 향이 나요.'],
  help:(s,e)=>'방향키로 흰 점 이동 · '+use(e)+' 이슬 얼리기 · 돌을 피해 모든 물방울을 한 번씩 얼려요.',
  hint(s,e){
   const q=correct(s),w=beds[s.step].w;
   return guide(s.p,q.p,w,4,e,(Math.floor(q.p/w)+1)+'행 '+(q.p%w+1)+'열에서 '+(q.cut?'이미 찍은 문양을 거둬요.':'중심을 맞춰 얼리세요.'));
  },
  click:(s,x,y)=>clicked(x,y,beds[s.step].w,480),
  turn(s,k){
   const b=beds[s.step];
   if(!select(s,k,b.w))return;
   const cells=patch(s),j=cells[s.p];
   if(j>=0){s.marks.length=j;return ok('그 문양부터 서리를 녹였어요. 남은 이슬에 새겨 보세요.')}
   const a=stamp(b,s.marks.length,s.p);
   if(a.includes(-1))return warn('잎 밖으로 문양이 튀어나와요. 흰 점을 안쪽으로 옮겨요.');
   if(a.some(t=>cells[t]!==-1))return warn('돌이나 얼음에 걸렸어요. 물방울 위에만 새길 수 있어요.');
   s.marks.push(s.p);
   if(s.marks.length===b.order.length)return {clear:true};
   const next=patch(s);
   if(!cells.some((_,i)=>stamp(b,s.marks.length,i).every(t=>next[t]===-1)))
    return warn('다음 문양이 안 들어가요. 얼린 칸을 다시 눌러 녹이거나 힌트를 봐요.');
   return chime('다음 문양이 떠올랐어요. 이미 얼린 칸을 누르면 그때로 돌아가요.');
  },
  draw(g,s,e){
   const b=beds[s.step],xs=patch(s),j=s.marks.length,preview=stamp(b,j,s.p),fits=preview.every(t=>xs[t]===-1);
   title(g,e,'서리 마법   '+j+' / '+b.order.length,'물방울마다 문양 한 조각씩 · 표시는 흰 점 기준');
   aside(g,e,34,194,'이번 문양',['흰 점을 기준으로','방향은 그대로'],'#174143');
   if(!s.done)rune(g,b.order[j],131,154,30,iceColors[j]);else swallow(g,131,154,e.time);
   panel(g,732,66,195,235,'#203041');
   e.label('주문 순서',830,93,G,18);
   b.order.forEach((id,i)=>{
    const x=769+i%3*60,y=140+Math.floor(i/3)*59;
    rune(g,id,x,y,14,i<j?'#546273':iceColors[i]);if(i===j)focus(g,x,y,e,50);
   });
   xs.forEach((v,i)=>{
    const [x,y]=xy(i,b.w,480);
    square(g,x,y,v===-2?'#182539':v<0?'#215044':iceDark[v],v<0?'#59866c':iceColors[v]);
    if(v===-2)stone(g,x,y);else if(v===-1)droplet(g,x,y+2*Math.sin(e.time*2+i));
    else{
     for(const d of [1,3])if(xs[near(i,d,b.w,4)]===v){
      box(g,x+(d===1?24:-14),y+(d===1?-14:23),d===1?15:28,d===1?28:15,iceDark[v]);
     }
     for(let t=-4;t<=4;t++){
      box(g,x+t*3,y+t*3,3,3,iceColors[v]);box(g,x+t*3,y-t*3,3,3,iceColors[v]);
     }
     star(g,x,y,iceColors[v],5);
    }
    if(preview.includes(i)&&xs[s.p]<0){
     box(g,x-24,y-23,48,46,fits?'#63dff044':'#ed594244');
     box(g,x-23,y+18,46,4,fits?M:R);
    }
    if(i===s.p&&!s.done){focus(g,x,y,e,56);box(g,x-5,y-5,10,10,K);box(g,x-3,y-3,6,6,C)}
    if(!s.done&&e.advised&&i===correct(s).p)suggest(g,x,y,e);
   });
   footer(g,e,s.done?'가벼워진 날개가 톡톡, 물기를 털었어요.':xs[s.p]>=0?'이 자리를 다시 누르면 이 문양부터 녹아요.':fits?'초록 밑줄 · 이 자리에 새길 수 있어요.':'붉은 밑줄 · 돌과 얼음을 피해 잎 안쪽에 맞춰요.',s.done||fits?M:xs[s.p]>=0?G:R);
  }
 });

 const caves=[["..#s.##.......#.#.g.","..###..s#..#g......."],[".s#g.#..#..#...##...","g..#.#.....##.##..s."],["#.g#...#s.#.#.......","....g.####..s#....#."]];

 // 2. The second echo obeys the mirror axis shown on its frame.
 // Wall collisions stop only one swallow. Solve from the current pair.
 const echoMap=(step,f)=>{const rows=caves[step][f];return {at:rows.indexOf('s'),nest:rows.indexOf('g'),rows}};
 function fly(c,a,b,d,axis){
  const mirror=d<2?(axis?d:d^1):(axis?d^1:d);
  const glide=(f,t,k)=>{const n=near(t,k,5,4);return n<0||c[f][n]==='#'?t:n};
  return [glide(0,a,d),glide(1,b,mirror)];
 }
 function echoHint(c,x,y,r,turnable){
  const right=c[1].indexOf('g'),left=c[0].indexOf('g');
  const q=[[x,y,r,[]]],seen=new Set([x+20*y+400*r]);
  for(let i=0;i<q.length;i++){
   const [a,b,axis,path]=q[i];if(a===left&&b===right)return path;
   for(let d=0;d<(turnable?5:4);d++){
    const [p,t]=d===4?[a,b]:fly(c,a,b,d,axis),v=d===4?1-axis:axis;
    const code=p+20*t+400*v;
    if(!seen.has(code)){seen.add(code);q.push([p,t,v,path.concat(d)])}
   }
  }
  return [];
 }

 function glidePath(s){
  const id=[s.step,s.a,s.b,s.r].join(':');
  if(id!==lastGlide){
   lastGlide=id;glideAnswer=echoHint(caves[s.step],s.a,s.b,s.r,s.step>0);
  }
  return glideAnswer;
 }
 let lastGlide,glideAnswer=[];
 const pad=[[439,193],[521,193],[480,146],[480,240],[480,292]];
 const cave=scene('둥지에 돌아오는 둘',['좌우를 비추는 벽','거울을 기울이면','멀리 돌아온 메아리'],
  step=>({a:echoMap(step,0).at,b:echoMap(step,1).at,r:0}),
  s=>span(s.r,s.step?2:1)&&[s.a,s.b].every((n,j)=>span(n,20)&&caves[s.step][j][n]!=='#')&&s.done===([s.a,s.b].every((v,j)=>v===echoMap(s.step,j).nest)),{
  start:'왼쪽 새를 움직이면 오른쪽은 거울처럼 따라와요. 한쪽만 바위에 막히면 간격이 바뀌어요.',
  finish:['두 번의 날갯짓이 포개졌어요. 이제 거울을 기울일 수 있어요.','좁은 틈에서 어린 새가 부르는 소리가 나요. 두 마리가 함께 가요.','둥지에 놓인 헝겊 속에서 심장처럼 작은 진동이 느껴져요.'],
  help:(s,e)=>'방향키로 금빛 새 이동 · '+(s.step?use(e)+' 반전 축 바꾸기':'푸른 새는 좌우 반전')+' · 두 새가 모두 둥지에 앉아야 해요.',
  hint(s,e){
   const d=glidePath(s)[0];
   if(d==null)return use(e)+' · 이 울림을 다시 불러오세요.';
   if(d===4)return use(e)+' · 이번엔 '+(s.r?'좌우':'상하')+'를 거꾸로 비춰요.';
   const [a,b]=fly(caves[s.step],s.a,s.b,d,s.r);
   return arrows[d]+' · '+(a===s.a?'금빛 새를 벽에 멈추고 푸른 새만 움직여요.':b===s.b?'푸른 새를 벽에 멈추고 금빛 새만 움직여요.':'두 새를 함께 움직여요.');
  },
  click(s,x,y){
   for(let i=0;i<5;i++)if(hit(x,y,pad[i][0]-20,pad[i][1]-20,40,40))return dirs[i]||'use';
   if(hit(x,y,409,62,142,61))return 'use';
   for(let j=0;j<2;j++){
    const n=clicked(x,y,5,j?760:200);if(!n)continue;
    const d=dirs.findIndex((_,d)=>near(j?s.b:s.a,d,5,4)===+n.slice(4));
    if(d>=0)return dirs[j&&((d<2)!==!!s.r)?d^1:d];
   }
  },
  turn(s,k){
   if(k==='use'){
    if(!glidePath(s).length)return {retry:true};
    if(!s.step)return ok('지금은 좌우만 반대로 움직여요. 돌을 이용해서 한 마리만 움직여 봐요.');
    s.r^=1;return chime(s.r?'이제 위와 아래가 바뀌어요.':'이제 왼쪽과 오른쪽이 바뀌어요.');
   }
   const d=dirs.indexOf(k);if(d<0)return;
   const [x,y]=fly(caves[s.step],s.a,s.b,d,s.r);
   if(x===s.a&&y===s.b)return warn('둘 다 가로막혔어요. 다른 방향으로 날려 보세요.');
   const both=s.a!==x&&s.b!==y;s.a=x;s.b=y;
   if(x===echoMap(s.step,0).nest&&y===echoMap(s.step,1).nest)return {clear:true};
   if(!glidePath(s).length)return warn('메아리가 멀어졌어요. 되돌리거나 사용을 눌러 이번 판을 다시 해요.');
   return ok(both?'두 그림자가 함께 날았어요.':'벽에 닿은 새는 그 자리에 남았어요.',both?'move':'chime');
  },
  draw(g,s,e){
   title(g,e,'금빛 날개와 푸른 메아리','한쪽이 바위에 막혀도 다른 쪽은 움직여요.','#302246');
   const [a,b]=[s.a,s.b],dead=!s.done&&!glidePath(s).length;
   panel(g,407,62,146,57,'#322f54',G);
   e.label(s.r?'상하 반전':'좌우 반전',480,90,G,19);
   pad.forEach(([x,y],i)=>{
    const emph=!s.done&&e.advised&&(glidePath(s)[0]??4)===i;
    if(i<4||s.step||dead){
     const w=i<4?41:128;
     panel(g,x-w/2,y-19,w,38,emph?'#155947':'#323050',emph?M:'#ba9468');
     e.label(arrows[i]||(dead?'다시 시작':'거울 바꾸기'),x,y,emph?M:C,i===4?16:20);
    }
   });
   [a,b].forEach((p,j)=>{
    const center=j?760:200,x0=j?e.prev?.b:e.prev?.a;
    for(let i=0;i<20;i++){
     const [x,y]=xy(i,5,center),v=caves[s.step][j][i];
     square(g,x,y,j?'#223756':'#503646',j?'#526699':'#895753');
     if(v==='#')stone(g,x,y);
     if(v==='g'){
      for(let k=0;k<5;k++)box(g,x-25+3*k,y+3+k*4,50-6*k,4,k%2?'#bd8046':'#f8cb73');
      bud(g,x+10,y-5,2);star(g,x-13,y-9,C,3);focus(g,x,y,e,53);
     }
    }
    const [x,y]=xy(p,5,center),[u,v]=xy(e.prev?.step===s.step&&span(x0,20)?x0:p,5,center);
    const f=Math.min(1,e.elapsed*7);
    swallow(g,u+(x-u)*f,v+(y-v)*f-3-Math.sin(Math.PI*f)*7,e.time,!!j,3,!!j);
   });
   footer(g,e,s.done?'서로 다른 소리가 한 둥지에 머물러요.':dead?'되돌리거나 다시 시작을 눌러요.':s.r?'금빛 새가 ↑ 날면 푸른 새는 ↓ 날아요. 좌우는 같아요.':'금빛 새가 ← 날면 푸른 새는 → 날아요. 위아래는 같아요.',dead?R:B);
  }
 });

 // 3. Apple, pear and grape have distinct silhouettes. Blank branches
 // are pulled left after each pick. A lone fruit costs the one meteor.
 const orchardRows=["bbaaabaabababbab","bacccccabbcbacbabcab","ccbbcacacacacaacaabcacbb"];

 function fruitGroup(row,p){
  if(row[p]==='.'||!row[p])return [];
  const members=[p];
  for(let j=0;j<members.length;j++)for(let d=0;d<4;d++){
   const i=near(members[j],d,row.length/4,4);
   if(row[i]===row[p]&&!members.includes(i))members.push(i);
  }
  return members;
 }
 function shake(row,group){
  const w=row.length/4,out=Array(row.length).fill('.');
  let dst=0;
  for(let a=0;a<w;a++){
   let b=3;
   for(let y=3;y>=0;y--){
    const p=a+w*y;
    if(row[p]!=='.'&&!group.includes(p))out[dst+w*b--]=row[p];
   }
   if(b<3)dst++;
  }
  return out.join('');
 }
 const lastFruit=new Map();
 function gather(row,spark){
  if(!/[abc]/.test(row))return [];
  const key=row+spark;
  if(lastFruit.has(key))return lastFruit.get(key);
  const seen=new Set(),groups=[];
  for(let i=0;i<row.length;i++)if(row[i]!=='.'&&!seen.has(i)){
   const a=fruitGroup(row,i);a.forEach(t=>seen.add(t));
   if(a.length>1||spark)groups.push(a);
  }
  groups.sort((a,b)=>b.length-a.length);
  let path=null;
  for(const g of groups){
   const tail=gather(shake(row,g),g.length===1?0:spark);
   if(tail){path=[g[0],...tail];break}
  }
  if(lastFruit.size>2000)lastFruit.clear();
  lastFruit.set(key,path);return path;
 }

 const fruitArt=[
  ['......00.....','.....01300...','.....010320..','..000010000..','.03433033320.','0334433333220','0344333333220','0333333332220','0233333332210','.02333322210.','.01222222110.','..011001110..','...00..000...'],
  ['......00....','.....01000..','....0320310.','....033210..','...0333320..','...0343320..','..033433220.','.03343333220','033433333220','033333332210','023333322210','.0222222110.','..01111100..','...00000....'],
  ['....00..000..','..003030220..','.033220010...','..010333030..','.03430343020.','.02320232020.','..010001010..','..034303430..','..023202320..','...0100010...','....03430....','....02320....','.....010.....','......0......']
 ];
 function fruit(g,v,x,y,z=3){
  const i='abc'.indexOf(v);
  art(g,x,y,fruitArt[i],[[K,'#742643','#b43653','#fb6660','#ffe0b3'],[K,'#98601e','#eba73d','#ffe170',C],[K,'#49265d','#8051b8','#b690ec','#f5d3ff']][i],z);
 }
 function emptyHand(s){return !s.done&&!gather(s.row,s.spark)}
 const orchard=scene('땅에 닿기 전 한 줌',['사과와 배','포도송이의 무게','한 바구니 가득'],
  step=>({row:orchardRows[step],spark:1,p:0}),
  s=>typeof s.row==='string'&&s.row.length===orchardRows[s.step].length&&/^[abc.]+$/.test(s.row)&&span(s.p,s.row.length)&&span(s.spark,2)&&s.done===!/[abc]/.test(s.row)&&shake(s.row,[])===s.row,{
  start:'빈 가지는 왼쪽으로 붙어요. 홀로 남은 열매에는 판마다 한 번만 메테오를 쓸 수 있어요.',
  finish:['둘이 붙어 다니던 열매가 한 바구니에 담겼어요. 이번엔 포도도 있어요.','바닥에 떨어진 씨앗 하나가 이쪽으로 굴러와요. 마지막 나무예요.','씨앗이 부리에 쏙 들어가요. 꼭 새가 웃는 것 같아요.'],
  help:(s,e)=>'방향키로 이동 · '+use(e)+' 수확 · 떨어진 열매는 왼쪽의 빈 가지로 모여요.',
  hint(s,e){
   const list=gather(s.row,s.spark);
   if(!list)return use(e)+' · 이대로는 모두 담을 수 없어요. 되돌리거나 이번 판을 다시 시작해요.';
   const q=list[0],group=fruitGroup(s.row,q),name=['사과','배','포도']['abc'.indexOf(s.row[q])];
   return guide(s.p,q,s.row.length/4,4,e,(Math.floor(q*4/s.row.length)+1)+'행 '+(q%(s.row.length/4)+1)+'열의 '+name+' '+(group.length===1?'하나를 메테오로 따요.':group.length+'개를 한꺼번에 따요.'));
  },
  click:(s,x,y)=>hit(x,y,739,241,180,50)?'again':clicked(x,y,s.row.length/4,480),
  turn(s,k){
   const w=s.row.length/4;
   if(k==='again')return {retry:true};
   if(!select(s,k,w))return;
   const g=fruitGroup(s.row,s.p);
   if(emptyHand(s))return {retry:true};
   if(!g.length)return ok('빈 가지예요. 아래에 남은 열매를 골라 보세요.');
   if(g.length===1&&!s.spark)return warn('메테오는 이미 썼어요. 짝이 있는 열매부터 따세요.');
   if(g.length===1)s.spark=0;
   s.row=shake(s.row,g);
   if(!/[abc]/.test(s.row))return {clear:true};
   if(emptyHand(s))return warn('모든 열매를 담기 어려워요. 되돌리거나 사용을 눌러 다시 따요.');
   return chime(g.length===1?'작은 메테오를 썼어요. 이제 짝을 지어 따요.':g.length+'개를 땄어요. 비어 버린 가지는 왼쪽으로 붙어요.');
  },
  draw(g,s,e){
   const w=s.row.length/4,group=fruitGroup(s.row,s.p),dead=!s.done&&emptyHand(s);
   title(g,e,'중력 마법   ·   남은 열매 '+s.row.replace(/\./g,'').length+'개','아래로 떨어지고 빈자리는 왼쪽부터 채워져요.','#472b35');
   aside(g,e,44,196,'바구니',['같은 열매끼리','상하좌우로','붙여서 따요.'],'#40352c');
   for(let i=0;i<3;i++)fruit(g,'abc'[i],101+i*39,152-12*(i%2));
   for(let i=0;i<6;i++)box(g,81+i*3,165+6*i,122-i*6,6,i%2?'#975131':'#d99750');
   panel(g,731,66,196,235,'#432b3e');
   e.label('작은 메테오',829,93,G,18);
   star(g,829,149,s.spark?'#ffb648':'#806479',11);
   e.label(s.spark?'한 번 남음':'이미 썼어요',829,201,s.spark?M:C,17);
   panel(g,742,243,174,45,'#614338');
   e.label('이 판 다시 시작',829,266,C,17);
   const target=e.advised&&!s.done?gather(s.row,s.spark)?.[0]:-1;
   for(let i=0;i<s.row.length;i++){
    const [x,y]=xy(i,w,480),v=s.row[i];
    square(g,x,y,group.includes(i)?'#356046':'#352940',group.includes(i)?M:'#836050');
    if(v!=='.')fruit(g,v,x,y+Math.sin(e.time*2+i));
    else box(g,x-5,y,10,3,'#876678');
    if(i===s.p&&!s.done)focus(g,x,y,e,55);
    if(i===target)suggest(g,x,y,e);
   }
   footer(g,e,s.done?'바구니에 든 열매가 도르르 굴러요.':dead?'모두 담기 어려워요. 되돌리거나 사용을 눌러 다시 시작해요.':!group.length?'빈 가지 · 아래 남은 열매를 골라 보세요.':group.length===1?s.spark?'혼자 남은 열매 · 사용하면 메테오 하나를 써요.':'메테오가 없어요. 열매를 붙여 보세요.':'한 번에 '+group.length+'개를 수확할 수 있어요.',dead?R:group.length>1?M:C);
  }
 });

 // 5. The thorn fronts advance on a cast only. An enchanted dam allows
 // row bolts, column fire and a pause that chips the front of each row.
 const tides=[["00220000","00011100","00212002"],["00021011","01200001","02022021"],["00310301","02333001","00101000"]];

 function pulse(s,row,spell){
  if(spell===1&&s.fire||spell===2&&s.ice)return;
  const lines=s.lines.map(a=>a.split('').map(Number)),c=lines[row].findIndex(Boolean);
  if(c<0&&spell!==2)return;
  if(spell===0)lines[row]=lines[row].map(t=>Math.max(0,t-1));
  if(spell===1)for(const l of lines)l[c]=Math.max(0,l[c]-2);
  if(spell===2)for(const l of lines){const j=l.findIndex(Boolean);if(j>=0)l[j]--}
  if(spell!==2){
   if(lines.some(l=>l[0]))return {lost:true};
   lines.forEach(l=>{l.shift();l.push(0)});
  }
  return {lines:lines.map(a=>a.join('')),fire:spell===1?2:Math.max(0,s.fire-1),ice:spell===2?3:Math.max(0,s.ice-1)};
 }
 const safe=new Map();
 const clearBank=s=>!/[123]/.test(s.lines.join(''));
 function findCast(s){
  if(clearBank(s))return [];
  const id=s.lines.join('')+s.fire+s.ice;
  if(safe.has(id))return safe.get(id);
  const candidates=[];
  for(let spell=0;spell<3;spell++)for(let row=0;row<(spell===2?1:3);row++){
   const n=pulse(s,row,spell);
   if(!n||n.lost)continue;
   candidates.push({n,spell,row,score:n.lines.join('').split('').reduce((a,v)=>a+Number(v),0)});
  }
  candidates.sort((a,b)=>a.score-b.score);
  let sol=null;
  for(const {n,spell,row} of candidates){
   const path=findCast(n);if(path){sol=[[spell,row],...path];break}
  }
  if(safe.size>3500)safe.clear();
  safe.set(id,sol);return sol;
 }

 const spellName=['관통 볼트','불기둥','서리 장벽'];
 const spellInfo=['고른 줄 전체에 1','가장 가까운 가시와 같은 세로줄에 2','모든 줄 맨 앞에 1 · 이번에는 전진을 막아요'];
 const vein=['......00.....','...0..020....','..020.0230...','..03201230.0.','0.01222201020','022112113220.','.01234432200.','..033443230..','.01323322320.','012102220110.','010..0210.0..','....01020....','.......00....'];
 const plate=(p)=>[136+p*263,288];
 const dam=scene('가시 너머의 둥지',['첫 파도','옹이 돋친 물결','둥지 앞 마지막 밤'],
  step=>({row:1,spell:0,fire:0,ice:0,lines:tides[step].slice(),lost:false}),
  s=>span(s.row,3)&&span(s.spell,3)&&span(s.ice,4)&&span(s.fire,3)&&Array.isArray(s.lines)&&s.lines.length===3&&s.lines.every(l=>typeof l==='string'&&/^[0-3]{8}$/.test(l))&&s.done===clearBank(s)&&typeof s.lost==='boolean'&&!(s.lost&&s.done),{
  start:'가시의 숫자가 남은 두께예요. 공격할 때마다 왼쪽으로 한 칸씩 밀려와요. 줄과 주문을 고를 땐 멈춰 있어요.',
  finish:['구멍이 뚫린 틈으로 봄바람이 불어요. 모래주머니를 한 겹 더 쌓아요.','가시가 서로 엉키네요. 두꺼운 곳은 불기둥으로 녹여요.','물이 빠진 둑에 헝겊 둥지가 멀쩡히 남았어요.'],
  help:(s,e)=>'↑ ↓ 줄 선택 · ← → 주문 선택 · '+use(e)+' 시전 · 가시가 왼쪽 둑을 넘기 전에 모두 지워요.',
  hint(s,e){
   const first=!s.lost&&findCast(s)?.[0];
   if(!first)return '되돌리거나 '+use(e)+'로 이 파도만 다시 막아요.';
   const [spell,row]=first,d=spell!==s.spell?mod(spell-s.spell,3)===1?1:0:spell!==2&&row!==s.row?mod(row-s.row,3)===1?3:2:4;
   return (arrows[d]||use(e))+' · '+(spell===2?'서리 장벽으로 세 줄을 동시에 막아요.':(row+1)+'번째 줄을 향해 '+spellName[spell]+' 주문을 써요.');
  },
  click(s,x,y){
   if(hit(x,y,778,265,166,48))return 'use';
   for(let i=0;i<3;i++){
    if(hit(x,y,plate(i)[0]-123,266,246,48))return 'spell'+i;
    if(hit(x,y,32,61+i*67,889,64))return 'row'+i;
   }
  },
  turn(s,k){
   if(s.lost||!findCast(s)){if(k==='use')return {retry:true};return warn('사용을 눌러 이번 파도만 다시 해요.')}
   if(k==='left'||k==='right')s.spell=mod(s.spell+(k==='left'?-1:1),3);
   else if(k==='up'||k==='down')s.row=mod(s.row+(k==='up'?-1:1),3);
   else if(/^spell[012]$/.test(k))s.spell=+k[5];
   else if(/^row[012]$/.test(k))s.row=+k[3];
   else if(k==='use'){
    const v=pulse(s,s.row,s.spell);
    if(!v)return warn((s.spell===1&&s.fire||s.spell===2&&s.ice)?'아직 마력이 차지 않았어요. 다른 주문을 써요.':'빈 줄이에요. 가시가 있는 줄을 골라요.');
    if(v.lost){s.lost=true;return warn('가시가 둑을 넘었어요. 한 번 되돌리거나 사용을 눌러 다시 막아요.')}
    Object.assign(s,v);
    if(clearBank(s))return {clear:true};
    if(!findCast(s))return warn('다음 가시를 막기 어려워요. 되돌리거나 사용을 눌러 다시 막아요.');
    return chime(s.spell===2?'서리 장벽에 가시가 부딪혀 멈췄어요.':'가시가 한 칸 전진했어요. 둑에 가까운 가시를 먼저 살펴요.');
   }
  },
  draw(g,s,e){
   const dead=!s.done&&(s.lost||!findCast(s)),col=s.lines[s.row].search(/[1-3]/);
   title(g,e,'자음의 둑   ·   가시의 두께만큼 깎아요','왼쪽 끝을 넘으면 둥지가 잠겨요.','#392438');
   const plan=e.advised&&!s.done&&!dead?findCast(s)?.[0]:null;
   for(let row=0;row<3;row++){
    const y=91+row*67,r=s.lines[row];
    panel(g,28,y-28,125,57,s.row===row?'#1d5459':'#21304d',s.row===row?G:L);
    e.label((row+1)+'줄',65,y,s.row===row?G:C,18);
    if(row===s.row)e.actor(114,y+24,1,0,.40);
    if(plan&&row===plan[1]&&plan[0]!==2)suggest(g,70,y+6,e);
    for(let b=0;b<7;b++){
     box(g,163+b%2*6,y-30+9*b,33-b%2*6,8,b%2?'#81644a':'#cc9963');
     box(g,165+b%2*6,y-30+9*b,29-b%2*6,2,'#efcb82');
    }
    for(let j=0;j<8;j++){
     const x=241+j*88,v=Number(r[j]),lit=s.spell===2?j===r.search(/[1-3]/):s.spell===1?j===col:row===s.row;
     const tint=[M,'#ffa265',B][s.spell];
     box(g,x-42,y-28,84,57,lit?'#254b58':'#192842');
     for(let n=0;n<3;n++){
      const wave=mod(42+n*21+row*14-e.time*8%42,53);
      box(g,x-40+wave,y-13+n*14,24,2,'#43728c');box(g,x-17+wave,y-15+n*14,5,2,'#457ca1');
     }
     if(lit)box(g,x-41,y+24,82,4,tint);
     if(v){
      const rush=e.action==='use'&&e.prev?.step===s.step&&e.elapsed<.18&&e.prev?.lines?.[row]!==r&&s.spell!==2;
      const xx=x+(rush?Math.round((1-e.elapsed/.18)*30):0);
      art(g,xx,y,vein,[K,'#472755','#913f72','#ed7482','#ffd5a1'],4);
      e.label(v,xx,y+2,C,21);
     }
    }
   }
   spellName.forEach((name,i)=>{
    const [x,y]=plate(i),cd=[0,s.fire,s.ice][i];
    panel(g,x-122,y-23,244,47,s.spell===i?'#28635a':'#1e2940',s.spell===i?G:'#885e57');
    e.label(name+(cd?' · '+cd+'턴 대기':''),x,y,cd?R:s.spell===i?G:C,17);
    if(plan&&plan[0]===i)suggest(g,x,y,e);
   });
   panel(g,792,265,149,47,'#663825',G);e.label(dead?'다시 시작':'시전',866,289,G,19);
   footer(g,e,s.done?'봄바람이 둑을 넘었어요.':dead?'되돌리기 또는 다시 시작 · 이번 판의 주문만 다시 걸어요.':spellName[s.spell]+'   ·   '+spellInfo[s.spell],dead?R:M);
  }
 });

 const dispatch={
  npc:'인형사 토리',title:'꼭두의 첫 봄날',
  intro:[
   '잠깐만 고개 좀 숙여 주실래요? 아까부터 옷깃에서 짹짹 소리가 나서요.',
   '@아, 이 녀석이요? 주머니에 넣어 줘도 자꾸 어깨 위로 올라와요.',
   '꼭두야! 어휴, 얼마나 찾았는데. 제가 아이들한테 봄 소식을 전하려고 깎은 나무 제비예요.',
   '@목에 가느다란 실이 남았어요. 잡아당기면 말하는 건가요?',
   '네. “봄이 왔어요!” 하고 외치게 만들었어요. 그런데 이젠 줄을 놓아도 벌벌 떨어요.',
   '@바람에 깃털이 날려요. 안쪽에 뭐가 그려져 있는데… 이거, 첫숨의 샘 지도예요.',
   '혼자서 여기까지 갔어요? 네 군데나 제 공방 도장을 찍어 뒀네요.',
   '@우선 제가 가서 볼게요. 꼭두는 여기서 쉬게 두세요. 실은 잠깐 풀어 주시고요.'
  ],
  fields:[
   {i:1,object:'서리 깃털',scene:garden,
    lead:['들숨 정원에서 주운 깃털이에요. 흔들어 보실래요? 물기를 먹어서 꽤 무겁죠?',
     '@이슬을 밟을 때마다 날개에 얼어붙었나 봐요. 깃털 결을 따라서요.',
     '그 결대로 서리를 한 장씩 떠내면 안쪽이 보일 거예요. 전 손만 대면 녹여 버려서요.',
     '@얼음 방패를 작게 펼쳐 볼게요. 문양 사이로는 이슬이 새지 않게요.'],
    done:['날개 안쪽 좀 보세요. 제가 그려 준 해님 그림이 다 가려졌어요.',
     '@꼭두가 이슬을 모아서 어린 잎을 덮어 줬어요. 새벽에 얼지 말라고요.',
     '날개가 저렇게 무거워질 때까지요? 어쩐지 해님보다 작은 잎을 더 오래 보더라고요.',
     '@이제 날개는 가벼워졌어요. 뒤에 새긴 잎사귀는 그냥 남겨 둘까요?']},
   {i:2,object:'겹울림 조개',scene:cave,
    lead:['조개에 귀를 대면 꼭두가 두 마리예요. 짹, 하면 반대편에서 짹, 하고 울어요.',
     '@가만있어 봐요. 나중에 들리는 쪽이 더 작고 높아요. 메아리치곤 이상해요.',
     '그렇죠? 둘이 따로 날기 시작하면 소리가 뒤엉켜서 통 모르겠어요.',
     '@조개 안에 거울을 세울게요. 양쪽 다 둥지에 앉히면 무슨 소린지 들릴 거예요.'],
    done:['어머, 저 푸른 천 조각! 꼭두한테 장난감으로 만들어 준 거예요.',
     '@새끼 제비네요? 큰 새를 따라 하다가 꼭 한 번씩 넘어졌어요.',
     '버리긴 아까워서 돌돌 말아 준 건데… 꼭두가 그 애한테 나는 법을 가르쳤네요.',
     '@어쩐지 둥지에 닿고 나서도 한참을 서로 깃털을 다듬어 주더라고요.']},
   {i:3,object:'꼭두의 바구니',scene:orchard,
    lead:['바구니 밑에 구멍 보이세요? 제일 가는 바늘로 찔러도 안 들어가요.',
     '@씨앗이 끼어 있네요. 나무에는 열매가 이렇게 많은데 왜 씨앗만 챙겼을까요?',
     '열매를 한번 털어 주실래요? 꼭두는 땅에 떨어지기 직전에만 날아와서 받아 갔대요.',
     '@같은 열매를 서로 당겨 볼게요. 혼자 남은 건 작은 메테오로 살짝 건드리고요.'],
    done:['정말 씨앗만 부리에 쏙 들어가네요. 저 안에 뭘 그렇게 끼워 넣나 했어요.',
     '@헝겊에 그려진 작은 부리에도 하나씩 넣었어요. 작은 구멍은 먹이 주는 자리였네요.',
     '더 큰 부리를 깎아 주겠다고 하니까 온종일 고개를 젓더라고요. 이래서 그랬나 봐요.',
     '@조그만 씨앗을 부리에서 부리로 옮길 수 있는 크기가 딱 좋았나 봐요.']},
   {i:5,object:'둑의 짚단',scene:dam,
    lead:['둑에 꼬리실이 걸렸길래 꼭두를 꺼내 주려다가 저 짚단을 밟았어요. 그때부터였어요.',
     '@발을 떼니까 짚단 밑으로 까만 가시들이 밀려왔죠?',
     '네. 꼭두가 제 손을 마구 쪼더라고요. 뭘 그렇게 지키고 싶었던 걸까요?',
     '@그 순간으로 잠깐만 돌아가요. 이번엔 가시가 둑을 넘기 전에 제가 막을게요.'],
    done:['제가 밟은 게 둥지였네요. 건초 틈에 손톱만 한 발자국이 두 개 남아 있어요.',
     '@안쪽은 멀쩡해요. 둑에서 제일 따뜻한 곳을 골랐네요.',
     '이렇게 낮은 곳에 지은 게 맘에 걸려요. 제 작업대 위에 선반을 하나 내줄까요?',
     '@좋아요. 어디에 옮길지는 선반에 꼭두를 한번 앉혀 보고 정해요.']}
  ],
  ending:[
   '나무 제비가 새끼를 길러요. 종일 저 작은 부리로 먹이를 나르고 밤새 날개로 덮어 줬어요.',
   '@이제 알겠어요. 봄이 왔다고 외치면 다들 창문부터 열어젖히잖아요.',
   '맞아요. 새끼한테는 아직 찬바람인데. 전 그걸 모르고 아침마다 줄을 당겨 댔으니…',
   '@꼭두야, 이제 네가 나가고 싶은 날에 창문을 열어 달라고 해.',
   '앗, 제 손가락을 또 쪼네요. 이번엔 뭘까요?',
   '@토리 씨 손에 든 바늘 좀 보세요. 헝겊 제비 눈을 한쪽밖에 안 달아 주셨잖아요.',
   '아차, 깜빡했어요! 남은 단추를 어디 뒀더라. 제 조끼에서 하나 떼어도 되겠죠?',
   '@아, 방금 들었어요? 처음으로 둘이 같이 울었어요.']
 };
 window.LeafDispatch.register('vowelspring',dispatch);
})();
