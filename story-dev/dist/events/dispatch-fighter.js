'use strict';
// Openhand. The dispatch owns dialogue, save and the final receipt. The four
// exercises work entirely on the small record supplied by LeafEpisodes.
(()=>{
 const keys=['left','right','up','down','use'];
 const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 const arrow={left:'←',right:'→',up:'↑',down:'↓'};
 const amber='#ffd575',cream='#fff6d6',mint='#8bffca',coral='#ff937b',sea='#92dfff';
 const ink='#14232b',iron='#253847',bark='#543630';
 const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 function strand(g,x,y,u,v,c,r=3){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))/2));
  for(let i=0;i<=n;i++)box(g,x+2*Math.round((u-x)*i/n/2),y+2*Math.round((v-y)*i/n/2),r,r,c);
 }
 function oval(g,x,y,w,h,c){
  for(let off=-h;off<h;off+=2){
   const dx=Math.ceil(Math.sqrt(Math.max(0,1-((off+1)/h)**2))*w);
   box(g,x-dx,y+off,2*dx,2,c);
  }
 }
 function frame(g,x,y,w,h,edge='#b98047',fill='#142531e8'){
  box(g,x+4,y,w-8,h,ink);box(g,x,y+4,w,h-8,ink);
  box(g,x+6,y+2,w-12,h-4,edge);box(g,x+2,y+6,w-4,h-12,edge);
  box(g,x+5,y+5,w-10,h-10,fill);
  for(const a of [x+6,x+w-10])for(const b of [y+6,y+h-10])box(g,a,b,4,4,cream);
 }
 function shine(g,x,y,t,color=amber){
  const d=3+Math.round(2*Math.sin(t*5));
  box(g,x-d,y,2*d+2,2,color);box(g,x,y-d,2,2*d+2,color);
 }
 function sprite(g,x,y,rows,colors,k=3){
  x-=rows[0].length*k/2;y-=rows.length*k;
  rows.forEach((row,r)=>{for(let i=0;i<row.length;i++)if(colors[row[i]])box(g,x+i*k,y+r*k,k,k,colors[row[i]])});
 }
 function banner(g,e,name,score){
  box(g,16,6,928,36,'#0c1d26e8');box(g,17,40,926,2,'#b48154');
  e.label(name,36,24,cream,18,'left');e.label(score,922,24,amber,18,'right');
 }
 function keycap(g,e,x,y,w,text,lit=false){
  frame(g,x-w/2,y-20,w,40,lit?amber:'#af9b72',lit?'#664130':'#1b3a42');
  e.label(text,x,y,lit?cream:'#dcf6f2',17);
 }
 function glitter(g,e,x,y){
  for(let n=0;n<6;n++){
   const a=(n/6+e.time*.19)*Math.PI*2;
   shine(g,x+Math.cos(a)*26,y+Math.sin(a)*19,e.time+n,n%2?cream:amber);
  }
 }
 function moveHero(g,e,x,y,dir,scale=.61,travel=0){
  oval(g,x,y+1,25,6,'#0b141bad');
  e.actor(x,y,dir,travel,scale);
 }
 const between=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const span=(i,n,x=110)=>Math.round(x+(960-2*x)*i/(n-1));
 const label=(k,e)=>k==='use'?e.key:arrow[k];
 const ease=e=>Math.min(1,e.elapsed/.23);
 const betweenX=(a,b,e)=>Math.round(a+(b-a)*ease(e));
 const fail=note=>({fx:'bad',note});
 const hint=(s,e,c)=>label(c.plan(s),e)+'  ·  '+c.explain(s,c.plan(s));
 // Shortest next input for the current objective only. Nodes contain no
 // history. A save on either side of a turn yields exactly the same hint.
 function first(s,id,goal,trans,options=keys){
  const queue=[s],starts=[''],seen=new Set([id(s)]);
  for(let i=0;i<queue.length;i++)for(const k of options){
   const v=trans(queue[i],k);
   if(!v)continue;
   const key=id(v);if(seen.has(key))continue;
   const start=starts[i]||k;
   if(goal(v))return start;
   seen.add(key);queue.push(v);starts.push(start);
  }
 }
 function exercise(c){
  const valid=s=>!!s&&between(s.step,0,2)&&c.valid(s);
  const safe=s=>valid(s)?s:c.stage(between(s?.step,0,2)?s.step:0);
  return {
   title:c.title,goals:c.goals,start:c.start,initial:()=>c.stage(0),stage:c.stage,valid,
   help:(s,e)=>c.help(safe(s),e),hint:(s,e)=>hint(safe(s),e,c),
   next:s=>c.plan(safe(s)),
   draw(g,s,e){c.draw(g,safe(s),e.prev&&!valid(e.prev)?{...e,prev:null}:e)},
   click:(s,x,y,e)=>c.click(safe(s),x,y,e),
   act(s,k,e){
    if(!keys.includes(k)||s.done)return {};
    if(!valid(s)){
     const start=safe(s);
     for(const key in s)delete s[key];
     Object.assign(s,start);return fail('저장된 자세를 읽지 못해 이 단계의 처음으로 돌아왔어요.');
    }
    const r=c.turn(s,k);
    if(!r.clear)return r;
    const note=c.passed[s.step];
    if(s.step===2){s.done=true;return {won:true,fx:'chime',note}}
    Object.assign(s,c.stage(s.step+1));return {fx:'good',note};
   }
  };
 }
 // 1 · Carry reed bundles without stepping in moving water. Every legal
 // step can be reversed. A leap passes over an intermediate bundle.
 const ponds=[
  ['...#*.#X','S.#..#..','#.*#..#.'],
  ['*#..##.*.','.#.#*.##X','S..##..*#'],
  ['..*##..#X','#.##*#*#.','S#*..##.*']
 ].map(rows=>{
  const grid=rows.join('');return {grid,w:rows[0].length,start:grid.indexOf('S'),end:grid.indexOf('X'),
   reeds:[...grid].flatMap((c,n)=>c==='*'?[n]:[])};
 });
 const allReeds=s=>(1<<ponds[s.step].reeds.length)-1;
 const reedWin=s=>s.at===ponds[s.step].end&&s.found===allReeds(s);
 const stepSite=(i,w)=>[span(i%w,w,78),113+Math.floor(i/w)*90];
 function walk(s,k){
  if(k==='use')return {...s,leap:!s.leap};
  const {grid,w,reeds}=ponds[s.step],d=s.leap?2:1;
  const x=s.at%w+dirs[k][0]*d,y=Math.floor(s.at/w)+dirs[k][1]*d,pos=x+y*w;
  if(x<0||x>=w||y<0||y>=3||grid[pos]==='#')return;
  const i=reeds.indexOf(pos);
  return {...s,at:pos,leap:false,found:s.found|(i<0?0:1<<i)};
 }
 const pacePlan=s=>first(s,a=>a.at*128+a.found*2+Number(a.leap),reedWin,walk);
 function reed(g,x,y){
  sprite(g,x,y,['.o..oo..o..','.oyooy.ojo.','..oyyoyjo..','..oyyyjjo..','...oyjjo...','..ovvvvvo..','..owbbjbo..','..ojjjjjo..','..oyyjjjo..','.oyyyjjjjo.','.ooooooooo.'],
   {o:'#512f22',y:'#fff2a0',j:'#c88942',w:cream,b:'#af4938',v:'#e26946'},4);
 }
 function plant(g,x,y,n){
  for(let j=0;j<5;j++){
   const shift=(j-2)*5,h=10+(n*3+j*7)%21;
   strand(g,x,y,x+shift,y-h,'#2a6a52',4);strand(g,x,y-3,x+shift,y-h-2,'#97bd52',2);
   if(j===2)box(g,x,y-h-10,5,11,'#de8b44');
  }
 }
 const pond=exercise({
  title:'진흙을 딛는 발끝',goals:['첫 갈대 묶음','물살이 갈라진 둑','작은 발이 머물 곳'],
  start:'노란 묶음 위에 직접 내려서야 챙길 수 있어요. 두 칸 도약은 물 위도 건너가요.',
  stage:step=>({step,at:ponds[step].start,found:0,leap:false}),
  valid:s=>between(s.at,0,ponds[s.step].grid.length-1)&&ponds[s.step].grid[s.at]!=='#'&&
   between(s.found,0,allReeds(s))&&typeof s.leap==='boolean',
  help:(s,e)=>'방향키 한 칸 · '+e.key+'로 두 칸 도약 켜기/끄기 · 갈대를 다 들고 깃발에 서세요.',
  plan:pacePlan,
  explain:(s,k)=>k==='use'?'무릎을 굽혀 두 칸을 뛸 준비를 해요.':
   (s.leap?'두 칸 뛰어':'한 걸음 옮겨')+(s.found===allReeds(s)?' 깃발로 가요.':' 갈대를 챙겨요.'),
  turn(s,k){
   const v=walk(s,k);if(!v)return fail('거긴 발이 빠져요. 갈색 흙이 있는 곳에만 내려서세요.');
   const got=v.found!==s.found;Object.assign(s,v);
   if(reedWin(s))return {clear:true};
   if(got)return {fx:'chime',note:s.found===allReeds(s)?'다 챙겼어요. 깃발까지 옮겨 주세요.':'갈대 한 묶음을 어깨에 멨어요.'};
   if(s.at===ponds[s.step].end&&k!=='use')return {note:'갈대가 남았어요. 길을 되짚어 봐요.'};
   return {fx:'move',note:k==='use'?(s.leap?'도약 준비. 다음 방향으로 두 칸 뛰어요.':'다시 한 걸음씩 걸어요.'):''};
  },
  click(s,x,y){
   if(y>=318&&x>=330&&x<=630)return 'use';
   const w=ponds[s.step].w,col=Math.round((x-78)*(w-1)/804),row=Math.round((y-87)/90);
   if(!between(col,0,w-1)||!between(row,0,2))return;
   const dx=col-s.at%w,dy=row-Math.floor(s.at/w);
   if(!dx&&!dy)return 'use';
   if(dx*dy===0)return dx?(dx>0?'right':'left'):(dy>0?'down':'up');
  },
  draw(g,s,e){
   const {w,grid,reeds,end}=ponds[s.step],amount=reeds.filter((_,i)=>s.found&(1<<i)).length;
   banner(g,e,'진흙 둑   /   갈대 돗자리','챙긴 갈대  '+amount+' / '+reeds.length);
   const left=e.prev?.step===s.step?e.prev:s;
   const ghost=keys.slice(0,4).flatMap(k=>walk(s,k)?.at??[]);
   for(let n=0;n<grid.length;n++){
    const [x,y]=stepSite(n,w),z=grid[n],q=(n*11+s.step*5)%13;
    if(z==='#'){
     oval(g,x,y-18,43,18,'#123c4caf');oval(g,x,y-24,42,16,'#25727ca8');
     for(let j=0;j<4;j++)box(g,x-33+(j*13+q+Math.floor(e.time*12))%46,y-36+7*j,14+j*2,3,j%2?'#71d2c8':'#389692');
     continue;
    }
    const near=ghost.includes(n);
    oval(g,x,y-5,43,25,'#36242b');oval(g,x,y-8,41,23,'#7d4d39');oval(g,x,y-16,42,23,near?(s.leap?amber:mint):'#45442e');
    oval(g,x,y-16,38,20,'#7e963e');oval(g,x,y-16,33,16,'#ca965c');
    for(let i=0;i<6;i++)box(g,x-23+(q*7+i*11)%42,y-27+(i*7+q)%19,5+i%4,3,i%2?'#ae7542':'#eab871');
    if(q%3===0)plant(g,x-27,y-27,n);
    if(n===end){
     box(g,x+20,y-65,5,56,'#512f22');box(g,x+21,y-65,2,56,amber);
     for(let j=0;j<7;j++)box(g,x-11+j*2,y-62+4*j,31-2*j,4,s.found===allReeds(s)?mint:'#ffb467');
     e.label('둑',x+7,y-48,cream,15);
    }
    const b=reeds.indexOf(n);
    if(b>=0&&!(s.found&(1<<b))){reed(g,x,y-12);shine(g,x+15,y-53,e.time+n)}
   }
   const [u,v]=stepSite(left.at,w),[x,y]=stepSite(s.at,w),t=ease(e);
   moveHero(g,e,betweenX(u,x,e),betweenX(v,y,e)-12-(left.leap&&u!==x||left.leap&&v!==y?Math.round(25*Math.sin(Math.PI*t)):0),
    x<u?-1:1,.57,t<1&&left.at!==s.at?70*t:0);
   keycap(g,e,480,342,272,e.key+'  ·  '+(s.leap?'도약 준비 · 두 칸':'도약 준비하기'),s.leap);
   e.label('지금 갈 수 있는 자리',40,343,s.leap?amber:mint,16,'left');
   e.label('목표  ·  깃발',912,343,cream,16,'right');
  },
  passed:['갈대를 말아 봐요. 다음은 물살이 센 곳이에요.','발을 디딜 때마다 물방울이 날아요. 한 자리만 더요.','무릎이 쓸리지 않을 만큼 폭신한 돗자리가 됐어요.']
 });
 // 2 · A turn, never a wall clock, advances a crack. Only the current
 // falling rock rolls back. The rest of the spring stays open.
 const slips=[
  [[3,0,2],[1,1,2],[4,0,2],[2,1,1]],
  [[0,1,1],[4,1,2],[1,0,2],[3,0,1],[0,1,2]],
  [[4,0,1],[1,1,2],[3,1,1],[0,0,2],[4,1,2],[1,0,2]]
 ];
 const rockAt=s=>slips[s.step][s.wave];
 function brace(s){
  const [to,low]=rockAt(s),delta=to-s.at;
  if(!delta)return low?'down':'up';
  if(s.dash!==(Math.abs(delta)>s.left))return 'use';
  return delta>0?'right':'left';
 }
 function boulder(g,x,y,low){
  sprite(g,x,y,['...kkkkk...','..ktttiik..','.kttiiijjk.','kttiihhhjjk','ktiihhjjjjk','kiihhjjaajk','kjijjjaaaak','.kjjaaaaak.','..kaaaaak..','...kkkkk...'],
   low?{k:'#342537',t:'#ffd898',i:'#ec9469',h:'#de7558',j:'#b64c4e',a:'#773348'}:
    {k:'#132538',t:'#edffff',i:'#aad9f1',h:'#6daccf',j:'#4982aa',a:'#315378'},6);
 }
 function dropRock(g,x,y,id){
  for(let i=0;i<4;i++){
   const w=61-12*i,h=13-i*2;
   box(g,x-w/2,y+i*10,w,h,'#1b222f');box(g,x-w/2+3,y+i*10,w-6,h-2,i%2?'#3a4b57':'#465a65');
   box(g,x-w/2+4,y+i*10,6,h-2,'#728d92');
  }
  for(let i=0;i<3;i++)box(g,x-25+(id*14+i*18)%43,y+4+i*8,5,4,'#95a39b');
 }
 const stoneX=i=>span(i,5,136);
 const cavern=exercise({
  title:'샘을 지키는 손등',goals:['얕은 샘','물줄기가 둘인 곳','마지막 샘눈'],
  start:'시간은 흐르지 않아요. 옆으로 움직일 때만 돌이 한 칸 내려와요. 바로 밑에서 막아 주세요.',
  stage:step=>({step,at:2,wave:0,left:slips[step][0][2],dash:false}),
  valid:s=>between(s.at,0,4)&&between(s.wave,0,slips[s.step].length-1)&&typeof s.dash==='boolean'&&
   between(s.left,0,rockAt(s)[2])&&Math.abs(s.at-rockAt(s)[0])<=2*s.left,
  plan:brace,
  explain:(s,k)=>k==='use'?(s.dash?'보폭을 한 칸으로 줄여요.':'두 칸을 한 번에 내디뎌요.'):
   k==='up'?'파란 돌을 위로 쳐 내요.':k==='down'?'붉은 돌은 아래로 눌러요.':'돌이 떨어질 자리로 옮겨요.',
  help:(s,e)=>'← → 옆걸음 · '+e.key+' 두 칸 보법 · 돌 아래에서 파랑 ↑ 올려치기 / 빨강 ↓ 누르기',
  turn(s,k){
   const [to,low,budget]=rockAt(s);
   if(k==='use'){
    if(s.at===to)return fail('지금 막으면 돼요. 돌에 새겨진 화살표를 보세요.');
    s.dash=!s.dash;return {fx:'move',note:s.dash?'발을 모았어요. 두 칸을 한 번에 내디뎌요.':'한 칸씩 움직여요.'};
   }
   if(k==='left'||k==='right'){
    const x=s.at+dirs[k][0]*(s.dash?2:1);
    if(!between(x,0,4))return fail('샘 바깥은 미끄러워요.');
    if(Math.abs(x-to)>2*(s.left-1))return fail('그렇게 디디면 늦어요. 돌까지의 거리와 남은 보폭을 비교해 봐요.');
    s.at=x;s.dash=false;s.left--;
    return {fx:'move',note:x===to?'돌 아래에 섰어요. 돌에 새겨진 방향으로 막으세요.':''};
   }
   if(s.at!==to)return fail('먼저 물 위에 비친 돌 아래로 이동해요.');
   if((k==='down')!==!!low){
    s.at=s.wave?slips[s.step][s.wave-1][0]:2;s.dash=false;s.left=budget;
    return fail('손바닥에서 미끄러졌어요. 같은 돌만 다시 막아 봐요.');
   }
   if(s.wave+1===slips[s.step].length)return {clear:true};
   s.wave++;s.left=rockAt(s)[2];s.dash=false;
   return {fx:'chime',note:low?'돌을 샘 옆에 내려놨어요.':'돌이 비껴갔어요. 샘이 더 맑아졌어요.'};
  },
  click(s,x,y){
   if(y>=318)return x<348?'up':x>612?'down':'use';
   if(y<45||x<40||x>920)return;
   const lane=Math.max(0,Math.min(4,Math.round((x-136)/172)));
   if(lane===s.at)return lane===rockAt(s)[0]?(rockAt(s)[1]?'down':'up'):'use';
   return lane<s.at?'left':'right';
  },
  draw(g,s,e){
   const [lane,low]=rockAt(s),x=stoneX(lane),t=ease(e),colour=low?coral:sea;
   const v=e.prev?.step===s.step?e.prev:s,same=s.wave===v.wave;
   banner(g,e,'손바닥 굴   /   물길 보호','막은 돌  '+(s.done?slips[s.step].length:s.wave)+' / '+slips[s.step].length);
   box(g,46,275,868,40,'#174255db');box(g,46,280,868,4,'#56a9a6');
   for(let z=0;z<38;z++)box(g,50+((z*229+Math.floor(e.time*15))%827),285+z*7%26,12+z%16,2,z%3?'#47929f':'#92ded5');
   for(let j=0;j<5;j++){
    const cx=stoneX(j);
    dropRock(g,cx-46,45,j);dropRock(g,cx+31,45,j+2);
    if(j===lane){
     box(g,cx-47,72,94,206,low?'#df605331':'#a3d9ff2b');
     for(let r=0;r<11;r++)for(const dir of [-1,1])box(g,cx+dir*45,80+r*17,3,8,colour);
    }
    oval(g,cx,269,66,15,'#293543');oval(g,cx,263,66,14,'#576576');
    oval(g,cx,257,61,11,j===lane?colour:'#a2ac9b');oval(g,cx,254,56,9,'#6d7980');
    for(let n=-2;n<=2;n++)box(g,cx+19*n,265,8,5,'#2e4155');
    if(j===lane)for(let k=0;k<3;k++)box(g,cx-33+k*18,293,13,4,colour);
   }
   const prior=same?v.left:s.left,fall=betweenX(184-prior*42,184-s.left*42,e);
   boulder(g,x,fall+24,low);
   e.label(low?'↓':'↑',x,fall-7,cream,29);
   const tagX=x>480?x-118:x+118;
   frame(g,tagX-60,81,120,43,colour);
   e.label(s.at===lane?(low?'↓ 누르기':'↑ 올리기'):s.left+'걸음 남음',tagX,102,colour,17);
   if(!same&&t<1)glitter(g,e,stoneX(v.at),179);
   moveHero(g,e,betweenX(stoneX(v.at),stoneX(s.at),e),257,s.at<lane?1:-1,.67,t<1&&v.at!==s.at?86*t:0);
   keycap(g,e,216,343,214,'↑   파란 돌 올려치기',!low&&lane===s.at);
   keycap(g,e,480,343,232,e.key+'  ·  '+(s.dash?'두 칸 준비':'두 칸 보법'),s.dash);
   keycap(g,e,744,343,214,'↓   붉은 돌 누르기',low&&lane===s.at);
  },
  passed:['처음으로 바닥이 보이네요. 다음 샘도 봐 주세요.','저기 물방울이 맺혔어요. 저 돌만 지나면 돼요.','물통을 가득 채웠어요. 샘 곁에 작은 바가지도 남겨 둘게요.']
 });
 // 4 · Each elbow strike turns the whole lower tray. There is no timer.
 // A player can always take excess coals back from the fire and rotate.
 const patterns=[
  [[2,1,2],[0,3,1],[1,0,0]],
  [[2,1,3,2],[0,3,0,1],[2,0,1,1]],
  [[1,3,2,3],[3,0,3,0],[0,0,1,2]]
 ];
 const sum=list=>list.reduce((a,b)=>a+b,0);
 function firePlan(s){
  const goal=patterns[s.step][0];
  const take=goal.findIndex((n,i)=>s.heat[i]>n);
  const i=take>=0?take:goal.findIndex((n,j)=>s.heat[j]<n&&s.tray[j]>0);
  if(i<0)return 'use';
  return i<s.at?'left':i>s.at?'right':take>=0?'down':'up';
 }
 const kilnX=(i,n)=>span(i,n,n===3?208:154);
 const fireArt=[
  '.....y.....','.....w.....','...y.ww....','...oywro.y.','.y.ryyrooy.','.ooryyroro.',
  '.rorywoorr.','.orwwyworo.','..owwwyoo..','...yywoo...'
 ];
 function ember(g,x,y,e){
  sprite(g,x,y,['..kkk..','.kooyk.','kooyyyk','krrooik','.krrik.','..kkk..'],
   {k:'#481e27',i:'#ffda70',r:'#c83628',o:'#ff7136',y:Math.sin(e.time*5+x)>.2?cream:amber},2);
 }
 function hearth(g,x,y,count,goal,e,index){
  const ok=count===goal;
  const wall=['#643b39','#835048','#864e39','#9d5d3d','#653436','#71372a'];
  box(g,x-77,y-80,154,104,'#301f27');
  for(let r=0;r<6;r++){
   const w=[52,64,73,79,79,83][r];
   for(let j=0;j<4;j++){
    const a=x-w+Math.round(w*j/2),k=wall[(j+r*3+index)%6];
    box(g,a,y-91+r*19,Math.floor(w/2)-2,17,k);
    box(g,a+2,y-90+r*19,Math.floor(w/2)-6,3,'#c27e56');
    box(g,a+6,y-83+r*19,7,3,'#d89a644b');
   }
  }
  oval(g,x,y-22,60,47,'#da9b62');oval(g,x,y-18,57,46,'#341c29');
  box(g,x-57,y-19,114,37,'#341c29');
  if(count){
   for(let r=0;r<count;r++){
    oval(g,x,y-12,54-r*4,25+r*4,'#ff752035');
    const dx=x+(r-(count-1)/2)*26;
    sprite(g,dx,y+2+2*Math.round(Math.sin(e.time*9+r)),fireArt,
     {y:amber,w:cream,r:'#c94524',o:'#ff8134'},3+((index+r)%2));
    shine(g,dx+4*Math.cos(e.time*4+r),y-42-(r*13+Math.floor(e.time*23))%22,e.time+r,'#ffbb56');
   }
  }
  box(g,x-84,y+13,168,8,bark);box(g,x-85,y+11,170,4,'#d0925d');
  for(let j=0;j<3;j++){
   box(g,x-34+j*25,y+1,19,8,j<count?amber:'#1b1e28');
   if(j<count)box(g,x-32+j*25,y+2,15,3,cream);
  }
  // Different glazes and handles mark the four children's cups.
  const clay=['#9ad2c2','#efbb81','#afd3ee','#e6a0a4'][index];
  sprite(g,x,y-87,['.kkkkkkkkkk..','kwddddddddkk.','kwwddciiiiick','.kwddddddikik','.kddddddcikkk','..kcdddccik..','...kcccick...','....kkkkk....'],
   {k:'#43252c',w:cream,d:clay,i:'#985b4f',c:'#d4995c'},5);
  e.label(count+' / '+goal+(ok?' ✓':''),x,y-70,ok?mint:cream,19);
 }
 const kilns=exercise({
  title:'네 손에 맞는 찻잔',goals:['다른 두께의 흙','불씨를 나눠 담기','네 개의 작은 손잡이'],
  start:'잔 아래의 수는 현재 불씨와 필요한 불씨예요. 아래 불판은 돌릴 때마다 오른쪽으로 한 칸씩 움직여요.',
  stage:step=>({step,at:0,heat:patterns[step][1].slice(),tray:patterns[step][2].slice()}),
  valid(s){
   const goal=patterns[s.step][0],n=goal.length;
   return between(s.at,0,n-1)&&Array.isArray(s.heat)&&s.heat.length===n&&s.heat.every(v=>between(v,0,3))&&
    Array.isArray(s.tray)&&s.tray.length===n&&s.tray.every(v=>between(v,0,9))&&sum(s.tray)+sum(s.heat)===sum(goal);
  },
  help:(s,e)=>'← → 가마 고르기 · ↑ 불씨 올리기 · ↓ 꺼내기 · '+e.key+' 팔꿈치로 아래 불판 돌리기',
  plan:firePlan,
  explain:(s,k)=>k==='use'?'불판을 한 칸 돌려요. 끝의 불씨는 처음으로 돌아와요.':k==='down'?'남는 불씨를 불판으로 빼내요.':
   k==='up'?'아래 불씨를 가마로 올려요.':'불씨를 옮길 가마로 가요.',
  turn(s,k){
   const i=s.at,n=s.heat.length,goal=patterns[s.step][0];
   if(k==='left'||k==='right'){
    const j=i+dirs[k][0];if(j<0||j>=n)return fail('여기가 맨 끝이에요. 옮길 불씨가 없으면 불판을 돌려 보세요.');
    s.at=j;return {fx:'move'};
   }
   if(k==='use'){
    if(s.tray.every(v=>v===s.tray[0]))return fail('아래 칸이 모두 같아요. 먼저 불씨를 옮겨 보세요.');
    s.tray.unshift(s.tray.pop());return {fx:'move',note:'불판이 오른쪽으로 한 칸 돌았어요.'};
   }
   if(k==='up'&&!s.tray[i])return fail('이 칸에는 불씨가 없어요. 옆 가마에서 꺼낸 뒤 불판을 돌려요.');
   if(k==='up'&&s.heat[i]>=3)return fail('더 넣으면 잔이 갈라져요. 불씨는 셋까지만 넣을 수 있어요.');
   if(k==='down'&&!s.heat[i])return fail('여긴 꺼낼 불씨가 없어요.');
   const q=k==='up'?1:-1;
   s.heat[i]+=q;s.tray[i]-=q;
   if(goal.every((v,j)=>s.heat[j]===v))return {clear:true};
   return s.heat[i]===goal[i]?{fx:'chime',note:'이 잔은 알맞게 익고 있어요.'}:{fx:'move'};
  },
  click(s,x,y){
   if(y>=318&&x>301&&x<659)return 'use';
   if(y<48||y>316)return;
   const n=s.heat.length;
   const i=s.heat.findIndex((_,j)=>Math.abs(x-kilnX(j,n))<=88);
   if(i>=0)return i<s.at?'left':i>s.at?'right':y<=211?'up':'down';
  },
  draw(g,s,e){
   const goal=patterns[s.step][0],n=goal.length,v=e.prev?.step===s.step?e.prev:s;
   banner(g,e,'가마 마당   /   현재 불씨와 목표','잘 익는 잔  '+goal.filter((z,i)=>z===s.heat[i]).length+' / '+n);
   frame(g,39,228,882,89,'#b47b4d','#38222a');
   for(let j=0;j<48;j++){
    const x=51+18*j;box(g,x,242,14,66,j%3?'#61403a':'#714039');box(g,x+1,245,2,57,'#936047');
   }
   for(let i=0;i<n;i++){
    const x=kilnX(i,n),hot=i===s.at;
    if(hot)frame(g,x-94,51,188,173,amber,'#442c2685');
    hearth(g,x,188,s.heat[i],goal[i],e,i);
    frame(g,x-65,235,130,72,hot?amber:'#906047','#362533');
    if(i+1<n)e.label('→',Math.round((x+kilnX(i+1,n))/2),271,amber,24);
    const coal=s.tray[i];
    if(!coal)e.label('·',x,270,'#b69780',25);
    for(let b=0;b<coal;b++)ember(g,x-32+(b%3)*18,Math.round(292-Math.floor(b/3)*16),e);
    if(coal)e.label(coal,x+34,271,cream,19);
   }
   const here=kilnX(s.at,n);
   if(e.elapsed<.20&&v.heat[s.at]!==s.heat[s.at]){
    const t=ease(e);ember(g,here,170+Math.round((e.action==='up'?1-t:t)*88),e);
   }
   moveHero(g,e,betweenX(kilnX(v.at,n),here,e)-79,300,1,.50,ease(e)<1&&v.at!==s.at?80*ease(e):0);
   keycap(g,e,480,343,328,e.key+'   ·   불판 돌리기    →',true);
   e.label('↑  가마로',112,345,cream,17);
   e.label('↓  불판으로',843,345,cream,17);
  },
  passed:['처음 구운 잔이 식는 동안 다음 흙을 넣어요.','가장 작은 잔이 남았어요. 불씨가 많이 필요할까요?','도톰한 잔도 얇은 잔도 금이 하나 안 갔어요.']
 });
 // 5 · Keep the line within a safe slope. For the first sheet only
 // the midpoint matters. Later sheets have independent brass eyes.
 const sheets=[
  [[1,1],[3,3],[2,2]],
  [[3,1],[1,3],[4,2]],
  [[0,2],[3,0],[2,4],[4,1]]
 ];
 const eyes=step=>step?[1/3,2/3]:[.5];
 const height=(a,b,t)=>a*(1-t)+b*t;
 const fit=(s,t)=>{
  const [a,b]=sheets[s.step][s.sheet];
  return Math.abs(height(a,b,t)-height(s.a,s.b,t))<.001;
 };
 const linked=s=>eyes(s.step).every(t=>fit(s,t));
 function drawCord(s,k){
  if(k==='left'||k==='right')return {...s,side:k==='left'?'a':'b'};
  const end=s.side,level=s[end]+(k==='up'?1:-1);
  if(!between(level,0,4)||Math.abs(level-s[end==='a'?'b':'a'])>3)return;
  return {...s,[end]:level};
 }
 const planLine=s=>linked(s)?'use':first(s,v=>v.a+v.b*5+(v.side==='b'?25:0),linked,drawCord,keys.slice(0,-1));
 const postX=side=>side==='a'?192:768;
 const postY=level=>258-level*41;
 const yarn=(a,b,t,bend)=>postY(height(a,b,t))+bend*Math.sin(t*Math.PI);
 function post(g,e,x,y,selected){
  box(g,x-19,60,38,232,ink);box(g,x-15,62,30,229,'#754331');box(g,x-12,60,8,231,'#b37341');
  box(g,x-11,60,3,226,'#efb873');box(g,x+9,60,3,232,'#4c2928');
  for(const z of [54,277]){box(g,x-24,z,48,13,'#342530');box(g,x-22,z+2,44,6,'#e2ad5f')}
  for(let n=0;n<5;n++){
   const v=postY(n);
   box(g,x-24,v-4,48,8,'#251c26');box(g,x-21,v-3,42,4,'#b37e49');
   box(g,x-20,v-2,9,2,cream);
  }
  box(g,x-29,y-12,58,24,ink);box(g,x-26,y-9,52,18,selected?amber:'#b09c78');box(g,x-22,y-3,44,6,bark);
  if(selected)shine(g,x-26,y-12,e.time);
 }
 function ring(g,x,y,ready){
  oval(g,x,y,17,20,'#332334');oval(g,x,y,14,17,ready?mint:'#efaf53');
  oval(g,x,y,9,13,'#402937');oval(g,x,y,7,10,'#172d39');
  box(g,x-10,y-13,9,4,cream);
 }
 const bridge=exercise({
  title:'두 어깨 사이의 그늘',goals:['천 한가운데','나란한 두 고리','바람을 품는 천'],
  start:'줄을 고리 안에 걸어요. 고리가 초록빛이 되면 양손에 힘을 줘서 매듭을 지어요.',
  stage:step=>({step,a:step===1?2:3,b:step===2?3:2,side:'a',sheet:0}),
  valid:s=>between(s.a,0,4)&&between(s.b,0,4)&&Math.abs(s.a-s.b)<=3&&['a','b'].includes(s.side)&&
   between(s.sheet,0,sheets[s.step].length-1),
  plan:planLine,
  explain:(s,k)=>k==='use'?'줄이 고리 안에 들었어요. 그대로 묶어요.':
   k==='left'?'왼쪽 기둥을 잡아요.':k==='right'?'오른쪽 기둥을 잡아요.':k==='up'?'잡은 쪽을 한 칸 높여요.':'잡은 쪽을 한 칸 낮춰요.',
  help:(s,e)=>'← → 기둥 선택 · ↑ ↓ 줄 높이 조절 · 고리가 모두 초록빛이면 '+e.key+' 매듭 묶기',
  turn(s,k){
   if(k==='use'){
    if(!linked(s))return fail('금빛 고리에 줄이 닿지 않아요. 줄을 조금 더 맞춰 봐요.');
    if(s.sheet+1===sheets[s.step].length)return {clear:true};
    s.sheet++;return {fx:'chime',note:'매듭을 단단히 묶었어요. 다음 천도 걸어 봐요.'};
   }
   const next=drawCord(s,k);
   if(!next)return fail(between(s[s.side]+(k==='up'?1:-1),0,4)?'기울기가 너무 커요. 반대편부터 움직여요.':'더 움직일 홈이 없어요. 다른 기둥을 잡아 보세요.');
   Object.assign(s,next);return {fx:'move',note:linked(s)?'고리가 모두 빛나요. 당긴 채로 묶어 주세요.':''};
  },
  click(s,x,y){
   if(y>=317&&x>318&&x<642)return 'use';
   if(x>260&&x<700&&y>=50&&y<=297)return 'use';
   if(y<51||y>301)return;
   const side=x<480?'a':'b';
   if(side!==s.side)return side==='a'?'left':'right';
   return y<postY(s[side])-8?'up':y>postY(s[side])+8?'down':undefined;
  },
  draw(g,s,e){
   const goals=sheets[s.step],[a,b]=goals[s.sheet],v=e.prev?.step===s.step?e.prev:s;
   const n=s.done?goals.length:s.sheet,wind=(s.step===2?24:12)*(s.sheet%2?-1:1),ok=linked(s);
   banner(g,e,'북가죽 다리   /   그늘막','묶은 천  '+n+' / '+goals.length);
   const aa=v.a+(s.a-v.a)*ease(e),bb=v.b+(s.b-v.b)*ease(e);
   for(let j=0;j<12;j++){
    const x=243+(j*137+Math.round(e.time*34))%460,y=60+(j*73)%224;
    box(g,x,y,29,2,'#cefffb67');box(g,x+27,y-2,5,2,'#cefffb67');
   }
   for(let j=0;j<72;j++){
    const t=j/72,sag=5*Math.sin(t*4*Math.PI+e.time*1.9),y=yarn(a,b,t,wind),x=192+j*8;
    const h=47+Math.round(sag),lit=Math.floor(j/6)%2;
    box(g,x,y-h,8,h,lit?'#1c7e78bc':'#57ab8fc4');
    box(g,x,y-h,8,4,lit?'#7dc2a6':'#9ad3a8');box(g,x,y-9,8,4,lit?'#e4b76d':'#ffdc8c');
    if(j%6===2){box(g,x,y-28,6,6,cream);box(g,x+2,y-31,2,12,cream)}
   }
   for(const t of eyes(s.step)){
    const x=192+576*t,y=yarn(a,b,t,wind);
    ring(g,x,y,fit(s,t));
    if(fit(s,t))glitter(g,e,x,y);
   }
   for(let j=0;j<=144;j++){
    const t=j/144,x=192+j*4,y=yarn(aa,bb,t,wind);
    box(g,x,y-4,5,9,'#2b2131');box(g,x,y-2,5,5,ok?mint:j%4===0?'#a36b33':'#edbe7a');
   }
   for(const side of ['a','b']){
    const x=postX(side),active=s.side===side,y=postY(side==='a'?aa:bb);
    post(g,e,x,y,active);
    if(active){
     e.label('↑',x,y-20,amber,20);
     e.label('↓',x,y+21,amber,20);
    }
   }
   for(let j=0;j<30;j++){
    const x=30+j*30;box(g,x,288,29,22,'#533832');box(g,x,288,29,6,'#d9995f');
    box(g,x+2,294,24,9,j%2?'#945b3a':'#7f4938');box(g,x+4,296,5,3,ink);
   }
   moveHero(g,e,s.side==='a'?117:843,287,s.side==='a'?1:-1,.78);
   e.label('←  왼쪽',147,344,s.side==='a'?amber:cream,18);
   e.label('오른쪽  →',815,344,s.side==='b'?amber:cream,18);
   keycap(g,e,480,343,292,e.key+'    ·    매듭 묶기',ok);
  },
  passed:['천 가운데가 안 처져요. 이제 양쪽을 묶어 봐요.','그늘이 꽤 넓어졌어요. 다리 쪽은 바람이 더 세요.','그늘 아래서 손가락을 하나씩 펴 봐요. 좀 시원하죠?']
 });
 window.LeafDispatch.register('openhand',{
  npc:'수련생 아루',title:'쉬는 시간에 만나요',
  intro:[
   '쉬는 시간에 뭐 하셨어요? 어릴 때요.',
   '@줄 묶인 모래주머니에 매달려서 흔들흔들 놀았어요. 왜요?',
   '여긴 다들 서 있어요. 사범님이 쉬라고 하실 때까지요.',
   '@쉬라고 하시면요?',
   '그땐 또 어느 쪽 무릎부터 굽혀야 하냐고 물어봐요.',
   '@앉고 싶을 때 슬쩍 앉을 수 있는 자리가 있으면 좋겠네요.',
   '그래서 제 자리를 조금 내놓으려고요. 둑, 굴, 가마 마당, 다리에서 손 좀 빌려줘요.',
   '@저 앉을 자리도 하나 비워 주는 거죠?'
  ],
  ending:[
   '그새 누가 모래주머니에 올라탔어요. 두 발을 달랑거리면서요.',
   '@어쩐지… 저 자리, 옆에 한 사람 더 앉을 만하네요.',
   '아이들한테는 뭐라고 하죠? 다 같이 좀 쉬자고 할까요?',
   '@아루 씨, 발밑 좀 봐요.',
   '…제 신발을 벗겨 놨네요. 언제 그랬지?',
   '@이쪽에 발 쭉 뻗어요. 물은 제가 따를게요.',
   '네. 그럼 저, 눈 좀 붙일게요. 저 안 깨워도 돼요.'
  ],
  fields:[
   {i:1,object:'갈대 묶음',lead:[
    '둑에 묶어 둔 갈대가 물에 떠내려가요. 저걸 엮으면 푹신할 텐데.',
    '@발을 뗄 때 힘을 빼면 흙이 덜 꺼져요. 봐요.',
    '어, 그거 제자리에서 권법을 시작할 때랑 똑같네요.',
    '@한 걸음씩, 물 앞에선 두 칸. 갈대는 제가 들게요.'
   ],done:[
    '여기 손바닥을 대 봐요. 가시 하나 없죠?',
    '@무릎을 꿇어 봐야겠는데요. …아, 그대로 누워도 되겠어요.',
    '누울 줄 알았으면 좀 더 길게 엮을걸!'
   ],scene:pond},
   {i:2,object:'바위 샘',lead:[
    '마실 물 뜨러 가는 길인데, 굴에서 자꾸 돌이 떨어져요.',
    '@푸른 건 가볍고 붉은 건 묵직하네요.',
    '가벼운 건 쳐 올려도 괜찮은데 붉은 건 부서져서 샘에 들어가요.',
    '@그럼 붉은 돌은 내려 누를게요. 물통만 잡아 줘요.'
   ],done:[
    '첫 바가지는 드세요. 젖은 손으로 떠서 좀 짤지도 몰라요.',
    '@제가 마시는 동안 아루 씨는 계속 물통을 들고 있을 거예요?',
    '아. 내려놓으면 되는데. …제 것도 좀 떠 주세요.'
   ],scene:cavern},
   {i:4,object:'찻잔 가마',lead:[
    '손이 작은 애도 두 손으로 감쌀 수 있게 잔을 빚었어요.',
    '@바닥에 새긴 점은 뭐예요?',
    '봄이 씨가 가르쳐 준 불씨 개수예요. 흙 두께가 다 다르거든요.',
    '@아래 불판을 돌리면 불씨를 골고루 돌릴 수 있겠어요.'
   ],done:[
    '이건 왼손으로 잡아 보실래요? 손잡이가 일그러졌는데…',
    '@어? 엄지 놓는 데가 딱 맞아요. 제 거 해도 돼요?',
    '그럼요. 사실 아까부터 그거 하나 빼놨거든요.'
   ],scene:kilns},
   {i:5,object:'그늘막 줄',lead:[
    '저 다리에 천을 걸고 싶은데, 줄을 세게 당겼더니 매듭이 다 풀렸어요.',
    '@줄 양쪽을 다 높이 들면 바람을 너무 받아요.',
    '구리 고리에 줄을 걸면 좀 나을까요?',
    '@해 봐요. 팽팽할수록 한쪽 어깨를 내려 주는 게 좋아요.'
   ],done:[
    '해가 이렇게 뜨거웠네요. 그늘에 들어오니까 알겠어요.',
    '@이 줄은 왜 안 잘랐어요? 끝에 아직 한 뼘 남았네요.',
    '나중에 키 큰 애가 오면 천을 조금 더 올려 주려고요.'
   ],scene:bridge}
  ]
 });
})();
