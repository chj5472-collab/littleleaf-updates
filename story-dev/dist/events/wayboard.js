'use strict';
// The last town's optional field exercise. Nothing here controls a job change.
// Each page has a separate receipt and the same checkpoint format as field work.
window.LeafWayboard=(()=>{
 const X=2480,name='교관의 작전판',lessons={
  mage:[
   ['젖지 않는 이름','이나가 동생 이름을 두 벌 적었어. 오늘도 물이 차오른단다. 어느 쪽부터 옮기겠니?','한 장은 이나에게, 다른 한 장은 제가 들게요.','강 양쪽에서 같은 이름을 읽었구나. 이나가 드디어 밤새 잠을 잤대.','이나의 등','건너편 사본'],
   ['편지가 닿는 소리','나림이 어머니에게 보낸 편지야. 끝에 붙은 이 작은 점은 뭘까?','여기서 숨을 쉬라는 표시예요. 읽어 드릴 때 저도 잠깐 멈출게요.','점 하나에서 기다려 줬더니, 어머니가 다음 줄을 먼저 읊으셨어.','나림의 편지','낭독대'],
   ['첫 장의 빈자리','루가 표지를 두 장 보냈어. 둘 다 첫 장이라 우기니 난감하구나.','한쪽에서 펼치면 오늘이, 뒤집으면 어제가 나오게 묶어 볼래요.','처음 읽어 준 아이가 끝까지 읽고는 책을 뒤집더구나. 또 처음부터 읽겠다고.','어제의 표지','오늘의 표지'],
   ['소리가 닿지 않는 자리','토리의 공연에 소리를 듣지 못하는 아이가 와. 막이 오르는 걸 어떻게 알려 줄까?','맨 뒤 의자까지 빛을 이을게요. 모두 같은 순간에 볼 수 있게요.','불이 켜지자 맨 뒷줄에서 먼저 손을 흔들더구나. 토리가 그쪽을 보고 인사했어.','무대 등불','맨 뒤 좌석']
  ],
  archer:[
   ['네 번째 새소리','정찰병이 세 번 울었어. 따라 하는 녀석은 아직 숲에 있고. 어떻게 답해 줄래?','소리는 내지 않을래요. 저만 보이는 자리에서 등불을 하나씩 켤게요.','두 번째 불이 켜지자마자 망토가 움직였지? 우리 애가 돌아왔어.','초소 신호','귀환 신호'],
   ['풀어 놓는 날','나리가 돌보던 새를 오늘 풀어 준대. 그물이 아직 여울 양쪽에 남았는데 말이야.','멀찍이서 매듭을 쏴 볼게요. 새가 제 손을 무서워하거든요.','아까 그 녀석, 네가 쏜 화살 위에 앉아 쉬더라. 꽤 마음에 들었나 봐.','왼쪽 매듭','오른쪽 매듭'],
   ['항로를 산 사람','경매장에 흘러간 바닷길이 있어. 어부들은 해 뜨기 전에 돌아와야 하고.','빈 암초에 유인등을 달고, 배 쪽에서만 보이는 불을 하나 더 켤게요.','해 뜨기 전에 배가 다 닿았어. 빈 암초 앞에는 아직도 망원경이 셋이나 보여.','암초 유인등','부두 신호'],
   ['돌아오는 발자국','해솔이 아이들을 마중 나갈 거래. 뒤에서 누가 따라오면 어쩌지?','불빛이 닿는 끝에 돛을 펼쳐 둘게요. 아이들 그림자가 안 비치게요.','해솔이 그러더라. 바람은 하나도 안 부는데 하얀 돛이 자길 안아 줬다고.','배의 등불','가림막 고리']
  ],
  fighter:[
   ['두 손의 온기','봄이가 빈 가마 곁에서 아직 손을 녹인다더구나. 불씨를 옮길 수 있겠느냐?','가마 앞 돌부터 치워야겠어요. 옮길 때 양손을 다 쓸 수 있게요.','손을 뻗기도 전에 아이가 웃더구나. 누가 오는지 발소리로 알았단다.','불씨 통','봄이의 가마'],
   ['파도 사이','무간이 물 위에 발을 얹으면 두 번째 파도가 꼭 한 박자 늦는구나.','첫 소리엔 길을 열고, 나중 소리에 건너가겠습니다.','잘 들었다. 건너편에서 네 발소리를 듣고 무간도 나섰다.','첫 물살','두 번째 파도'],
   ['막이 내린 뒤','결승이 끝났는데도 강철이가 눈을 못 붙이는구나. 북소리가 아직 들린대.','돌 틈에 끼인 북채를 빼내고 대기실의 불을 내릴게요.','문 앞에 쭈그리고 자고 있더구나. 북채를 내려놔도 아무 일도 안 생긴단 걸 이제 아는 게지.','결승의 북','대기실 등'],
   ['기다려 주는 발','아루가 둘씩 짝을 지어 내려오는데 한 아이가 뒤처졌구나.','아이 발에 맞춰 걷겠습니다. 앞에 있는 돌도 제가 먼저 치우고요.','마지막에 보았느냐? 아이가 먼저 손을 펴 너를 기다리는 걸.','아루의 등','뒤처진 아이']
  ],
  warrior:[
   ['멎어 버린 수레','아르덴의 일지에 수레 한 대가 남았네. 성문을 닫을 때 바퀴가 끼었다는군.','방패로 다리부터 받치겠습니다. 사람을 먼저 건너게 하죠.','수레꾼이 아직 자네 이름을 모르더군. 그저 방패에 난 흠집을 오래 쓰다듬었다네.','수레 신호','성문 빗장'],
   ['마지막 교대','성벽의 불이 하나씩 꺼지는군. 자네가 교대할 마지막 초병은 어디 있겠나?','동문 밖입니다. 문을 열고 기다리는 사람도 있어야죠.','나도 한때 저기 서 있었네. 나를 데리러 온 방패가 아직 기억나.','동문 횃불','마지막 초병']
  ]
 };
 // A / B are paired stepping stones or bridge controls on opposite banks.
 const maps=[
  ['S..1#...#','.#..###..','..#A#..#B','.#.##.2..','....#..#E'],
  ['..2.#..1.','.##.#.#..','B...#.#.A','.#..#...#','..E.#..S.'],
  ['1..#B...E','##.#.###.','...#...#.','.#####.#.','S.A#2..#.'],
  ['.A.#..#2.','.#.#.##..','.#1#..B#.','.###.###.','S..#....E']
 ];
 const moves={left:[-1,0],up:[0,-1],right:[1,0],down:[0,1]};
 const arrows={left:'←',right:'→',up:'↑',down:'↓'};
 const tools={
  mage:['거울문','거울문에서 반대편 문으로 이동','거울 속으로 한 걸음, 반대편에 닿았어요.','#94e5ff'],
  archer:['줄화살','발판에서 건너기 · 같은 줄의 표적은 원거리 명중','줄화살이 건너편 말뚝에 감겼어요.','#bcf48c'],
  fighter:['파쇄','돌무더기 앞에서 막힌 길 열기','돌을 깨뜨려 길을 냈어요.','#ffad72'],
  warrior:['방패','도개교 앞에서 방패로 다리 내리기','방패가 버티는 동안 다리가 내려왔어요.','#ffdf86']
 };
 const near=(x,y)=>x>=0&&y>=0&&x<9&&y<5;
 function sceneFor(job,i){
  const [title,,,,first,second]=lessons[job][i],goals=[first,second,'귀환 깃발'];
  const [tool,explain,travel,color]=tools[job],layout=maps[job==='warrior'?i+2:i].join('');
  const [start,a,b]=['S','A','B'].map(c=>layout.indexOf(c)),walk=job==='warrior'||job==='fighter';
  const xy=n=>[n%9,Math.floor(n/9)],target=s=>layout.indexOf('12E'[s.step]);
  function range(n,t){
   if(job!=='archer'||layout[t]==='E')return false;
   const [x,y]=xy(n),[u,v]=xy(t);
   if(x!==u&&y!==v)return false;
   for(let d=Math.sign(t-n)*(x===u?9:1),k=n+d;k!==t;k+=d)if(layout[k]==='#')return false;
   return true;
  }
  const at=s=>s.n===target(s)||range(s.n,target(s));
  const pad=s=>s.n===a||s.n===b;
  function act(s,cmd){
   if(moves[cmd]){
    const [x,y]=xy(s.n),[dx,dy]=moves[cmd],n=s.n+dx+9*dy;
    if(!near(x+dx,y+dy)||layout[n]==='#')return {fx:'bad',note:'그쪽은 낭떠러지예요. 다른 발판으로 이동하세요.'};
    s.n=n;if(dx)s.dir=dx;
    return {fx:'move'};
   }
   if(cmd!=='use')return {};
   if(at(s)){
    if(s.step===2)return {won:true,fx:'good',note:'깃발을 세웠어요. 작전판에서 결과를 보고하세요.'};
    return {fx:'chime',note:goals[s.step++]+' · 신호 확인!'};
   }
   if(!pad(s))return {fx:'bad',note:'빛나는 목표나 '+tool+' 표시가 있는 발판에서 사용하세요.'};
   if(walk&&!s.open){s.open=true;return {fx:'good',note:travel+' 한 번 더 눌러 건너세요.'}}
   s.n=s.n===a?b:a;return {fx:'good',note:walk?'길을 건넜어요.':travel};
  }
  // Recompute the shortest safe hint from the actual checkpoint, even after undo.
  function advice(s){
   const q=[[s,null]],seen=new Set();
   for(let k=0;k<q.length;k++){
    const [v,first]=q[k],id=v.n+':'+!!v.open;
    if(seen.has(id))continue;
    seen.add(id);
    if(at(v))return first||'use';
    for(const c of [...Object.keys(moves),'use']){
     const n={...v};act(n,c);if(n.n!==v.n||n.open!==v.open)q.push([n,first||c]);
    }
   }
  }
  function draw(g,s,env){
   const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
   const pos=n=>[80+n%9*100,52+Math.floor(n/9)*64];
   const guide=env.advised&&advice(s),glow=Math.round(2*Math.sin(env.time*5));
   const [ax,ay]=pos(a),[bx,by]=pos(b);
   const [tx0,ty0]=pos(target(s));
   for(let j=2;j<60;j+=2)rect(ax+(bx-ax)*j/60-2,ay+(by-ay)*j/60,5,4,s.open?color:'#7395a4');
   for(let n=0;n<45;n++){
    if(layout[n]==='#')continue;
    const [x,y]=pos(n),stone=n===a||n===b,focus=n===target(s),here=s.n===n;
    const bright=focus?'#ffdf79':stone?color:here?'#e8f5ea':'#779b91';
    rect(x-46,y-22,92,56,'#132122');rect(x-43,y+22,86,10,'#493e36');
    for(let i=0;i<5;i++){
     const left=x-42+i*17,v=(n*7+i*31)%3;
     rect(left,y+24,15,6-v,['#775940','#997654','#725842'][v]);
     rect(left+1,y+24,8,2,'#c09d68');
    }
    rect(x-45,y-24,90,49,bright);
    rect(x-42,y-21,84,43,focus?'#825221':stone?'#235164':here?'#3a6b5f':(n%2?'#355649':'#325248'));
    for(let k=1;k<6;k++)rect(x-39+(n*31+k*43)%70,y-18+(n*13+k*31)%33,4+k,2,'#ccddaa29');
    for(let k=0;k<8;k++){
     const px=x-42+k*10,off=(k*k+n*7)%5;
     rect(px,y-22,10,2+off,'#d2e7a130');rect(px+3,y+18,6,4,'#09271f4f');
    }
    if(!focus&&!here&&!stone){
     for(let k of [-1,1]){
      const px=x+34*k;
      rect(px,y-17,3,7,'#80ad68');rect(px+k*3,y-15,3,4,'#98b875');
      if(n%4===1)rect(px,y-18,3,3,'#ffe7ac');
     }
    }
    if(focus||here||stone){
     for(const h of [-41,37])for(const v of [-20,17])rect(x+h,y+v,4,4,bright);
    }
    const c=layout[n],tag=stone?(s.open?'건너기':tool):c==='E'?'귀환':c==='1'||c==='2'?(Number(c)<=s.step?'완료':c+'번'):'';
    if(c==='E'){
     rect(x-8,y-19,4,34,'#a67142');rect(x-5,y-20,21,14,focus?'#ff714c':'#b49477');
     rect(x+16,y-17,6,8,'#f3d5a1');
    }
    if(c==='1'||c==='2'){
     const y1=y-11+(focus?glow:0),lit=focus||Number(c)<=s.step;
     rect(x-7,y1-11,14,4,'#3a241a');rect(x-10,y1-7,20,15,'#ad6426');
     rect(x-7,y1-6,14,12,lit?'#ffb334':'#686354');rect(x-3,y1-5,6,9,lit?'#fff8b2':'#969272');
     rect(x-7,y1+8,14,3,'#563219');
    }
    if(stone)env.label((n===a?b:a)%9>n%9?'→':'←',x,y-10,color,22);
    if(tag)env.label(tag,x+(here?19:0),y+12,focus?'#fff0ac':stone?color:'#e3ebe4',15);
    if(focus)env.label('▼',x,y-32+glow,'#ffe175',16);
   }
   const [x,y]=pos(s.n),[px,py]=pos(env.prev?.n??s.n),u=Math.min(1,env.elapsed*8);
   const jump=Math.abs(x-px)+Math.abs(y-py)>110;
   const tx=px+u*(x-px),ty=py+u*(y-py)-Math.sin(Math.PI*u)*(jump?34:5);
   if(jump&&u<1)for(let k=0;k<5;k++)rect(tx-13+(k*7)%28,ty-10-k*6,3,4,color);
   env.actor(tx-17,ty+17,s.dir,env.prev&&env.prev.n!==s.n&&u<1?Math.floor(u*70):0,.44);
   if(guide)env.label(arrows[guide]||env.key,x-18,y-34,'#b3ffee',18);
   if(job==='archer'&&at(s)&&s.n!==target(s)){
    for(let k=1;k<16;k++)rect(x+(tx0-x)*k/16,y+(ty0-y)*k/16-6,4,3,'#dffe8a');
   }
   env.label(tool+'  ·  '+explain,480,356,color,17);
  }
  return {title,goals,advice,initial:()=>({step:0,n:start,dir:1,open:false}),act,draw,
   start:'방향키로 걷고, 빛나는 칸에서 신호를 보내세요. 길을 잃으면 H를 누르세요.',
   doneTitle:'길잡이 실습 완료',useLabel:'행동',
   help(s,e){return at(s)?e.key+' · '+(s.step===2?'귀환 깃발 세우기':s.n===target(s)?'신호 보내기':'줄화살 쏘기'):pad(s)?e.key+' · '+(s.open?'건너기':tool+' 사용'):'방향키로 '+goals[s.step]+'까지 이동 · '+e.key+' 행동'},
   hint(s,e){const c=advice(s);return c!=='use'?arrows[c]+' 이쪽으로 한 칸 이동하세요.':at(s)?(s.n===target(s)?'지금 있는 칸이 목표예요.':'지금 위치에서 줄화살로 표적을 맞힐 수 있어요.'):s.open?'다리가 열렸어요. 건너편으로 가세요.':'여기서 '+tool+' 기술을 쓰세요.'}
  };
 }
 const hub=()=>LeafJobChapters.paths[p.job]?.at(-1);
 const journal=()=>p.story?.journal;
 const unlocked=key=>!!key&&key===hub()&&LeafJobChapters.eligible(key)&&
  journal()?.pilgrimage?.[key]?.step>=13&&!!window.LeafEpisodes;
 const book=key=>journal()?.wayboard?.[key];
 const rate=i=>Math.round(xpToNextLevel(30-lessons[p.job].length+i)*.2);
 // The selected F8 exercise does not mark earlier pages paid.
 function selectedPage(key){
  const id=journal()?.labFirstId;
  if(!id)return -1;
  return lessons[p.job].findIndex((_,i)=>id==='wayboard:'+key+':'+i&&!book(key)?.[i]?.paid);
 }
 function client(key){
  if(!unlocked(key))return;
  const page=selectedPage(key);
  const i=page>=0?page:lessons[p.job].findIndex((_,i)=>!book(key)?.[i]?.paid);
  if(i<0)return;
  const entry=book(key)?.[i],mark=!entry?'sideOffer':entry.won?'report':null;
  return {x:X,name,key,i,entry,mark};
 }
 const spot=()=>client(MAPS[p.map]?.storyId);
 function log(){
  const key=hub(),rows=[];
  if(!unlocked(key))return rows;
  const map=Story.ids[key],region=MAPS[map].name,pages=lessons[p.job];
  const selected=selectedPage(key);
  for(let i=0;i<pages.length;i++){
   const [title]=pages[i],entry=book(key)?.[i],claimed=!!entry?.paid;
   if(!claimed&&selected>=0&&selected!==i)continue;
   const status=claimed?'completed':!entry?'available':entry.won?'ready':'active',done=claimed||!!entry?.won;
   const label=claimed?'실습 보고 완료':done?'작전판에 결과 보고':entry?'신호 두 곳과 귀환 깃발 확인':'작전판에서 실습 시작';
   rows.push({id:'wayboard:'+key+':'+i,type:'side',level:30-pages.length+i,title:'길잡이 · '+title,
    status,claimed,npc:name,region,map,requestMap:map,
    description:claimed?'교관에게 결과를 전했어요.':region+' 오른쪽 끝 포탈 왼편에 있는 작전판에서 '+(done?'결과를 보고하세요.':'지도 위 두 신호를 차례로 밝히고 깃발에 도착하세요.\n'+tools[p.job][1]+'. 중간에 나와도 이어서 할 수 있어요.'),
    reward:{xp:(claimed?entry.atCap:p.level>=60)?0:rate(i),coins:0,items:[]},
    objectives:[{kind:done?'talk':'inspect',label,count:done?3:entry?.state?.step||0,total:3}]});
   if(!claimed)break;
  }
  return rows;
 }
 // Lab saves may open a later page first. The next unpaid lesson then
 // resumes in normal order. Use receipts, never the visible page number.
 function remaining(){
  const key=hub(),r=client(key);if(!r||p.level>=60)return [];
  const pages=book(key);
  return [r.i,...lessons[p.job].map((_,i)=>i).filter(i=>i!==r.i&&!pages?.[i]?.paid)]
   .map(i=>({i,xp:rate(i),won:!!pages?.[i]?.won}));
 }
 function estimate(){
  return remaining().reduce((n,page)=>n+page.xp,0);
 }
 function draw(g,site,t){
  const x=site.x,y=GROUND;
  const rect=(u,v,w,h,c)=>{g.fillStyle=c;g.fillRect(x+u,y+v,w,h)};
  g.save();
  for(const h of [-46,30]){
   rect(h-3,-111,22,112,'#341f1c');rect(h,-109,16,106,'#79482d');
   rect(h,-106,4,97,'#b47a46');rect(h-1,-14,18,9,'#433331');
  }
  rect(-65,-118,130,91,'#362023');rect(-62,-115,124,85,'#87502c');rect(-60,-113,120,6,'#e4a25c');
  rect(-55,-104,110,67,'#482c24');rect(-52,-101,104,60,'#efd292');
  rect(-49,-99,97,55,'#ffdf9a');
  for(let k=0;k<30;k++){
   const v=Math.round(13*Math.sin(k*.22));
   rect(-45+k*3,-71+v,3,11,'#69b2a3');rect(-45+k*3,-69+v,3,4,'#a2d9bc');
  }
  for(let k=0;k<8;k++)rect(-37+k*10,-54-k*5,6,3,'#95563e');
  rect(34,-101,3,20,'#492922');rect(37,-101,12,10,'#b54129');
  for(const h of [-59,52])for(const v of [-111,-40])rect(h,v,6,6,'#ffe299');
  for(let j=0;j<3;j++)rect(-42+j*32,-60-j*14+Math.round(2*Math.sin(3*t+j)),5,5,'#fffce0');
  g.restore();
 }
 let busy=false;
 async function play({key,i,entry}){
  const who=p,slot=activeCharacterSlot,room=p.map,ledger=journal(),job=p.job;
  const check=()=>started&&p===who&&activeCharacterSlot===slot&&p.map===room&&p.hp>0&&!window.leafLoading&&
   job===p.job&&ledger===journal()&&unlocked(key)&&book(key)?.[i]===entry&&!entry?.paid;
  const [title,ask,answer,review]=lessons[job][i],teacher=LeafJobChapters.teachers[job];
  const lines=(...words)=>({type:'dialogue',lines:words.map((line,k)=>k?
   {speaker:'모험가',npcId:'player',line,expression:'neutral'}:
   {speaker:teacher,npcId:teacher,line,roadSpeaker:true,expression:'neutral'})});
  const ok=r=>r==='complete'||r==='skip';
  if(entry?.won){
   if(!ok(await StoryEvents.play([lines(review)]))||!check())return;
   const paid=rate(i),atCap=p.level>=60;
   if(!LeafJobChapters.saveHandoff(book(key),i,{...entry,paid,atCap},atCap?0:paid))return;
   hud();
   msg(title+' 보고 완료'+(atCap?'':' · +'+paid+' EXP')+(client(key)?' · 다음 실습을 선택할 수 있어요.':''));
   return;
  }
  if(!entry){
   if(!ok(await StoryEvents.play([lines(ask,answer)]))||!check())return;
   const previous=book(key),pages=Array.isArray(previous)?previous.slice():{...previous};
   pages[i]=entry={version:1};
   if(!LeafJobChapters.saveHandoff(ledger,'wayboard',{...ledger.wayboard,[key]:pages}))return;
   hud();
  }
  if(!check())return;
  const scene=sceneFor(job,i),reward='작전판에 다시 말을 걸어 실습 결과를 보고하세요.';
  const art={...LeafRoads.caseArt(true),scene,reward,icon(g){
    g.save();g.translate(52,96);g.scale(.77,.77);g.translate(-X,-GROUND);
    draw(g,{x:X},0);g.restore();
   },area:name+' · '+(i+1)+' / '+lessons[job].length};
  await LeafEpisodes.open('wayboard:'+key+':'+i,{episode:entry},check,null,art);
  if(!check())return;
  hud();msg(entry.won?reward:'작전판에서 이어서 할 수 있어요.');
 }
 function talk(){
  const a=spot();
  if(!a||Math.abs(p.x-X)>113||Math.abs(p.y-GROUND)>=20||!started||p.hp<=0||menuOpen||Story.paused||window.leafLoading)return false;
  if(!busy){busy=true;void play(a).finally(()=>{busy=false})}
  return true;
 }
 return Object.freeze({talk,spot,client,draw,log,estimate,remaining,sceneFor,debugLessons:job=>(lessons[job]||[]).map(([title])=>title)});
})();
