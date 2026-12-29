'use strict';
// The evening ferry and the block printer. A scene owns only its JSON
// checkpoint. Its witness, the chapter report and the book belong to TownDays.
(()=>{
 const register=(c,scene)=>window.LeafTownDays.register(c,scene);
 const sky='#9fead9',sun='#ffdb83',cream='#fff4d1',ink='#201928',rust='#743636';
 const between=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const signal=(note,fx='move')=>({note,fx});
 const warn=line=>signal(line,'bad');
 const done=note=>({won:true,fx:'chime',note});
 const arrow={left:'←',right:'→',up:'↑',down:'↓'};
 const key=e=>e.key||'사용';
 const confirmed=(s,e,ready)=>s.step===2&&e.action==='use'&&e.prev?.step===2&&ready(e.prev);
 function box(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);
 }
 // Hand-cut stamps. Precompute runs once; the same blocks illustrate the
 // cargo, the type cases and the freshly printed newspaper.
 const paints={X:'#231c2a',b:'#663343',o:'#a35134',m:'#ca7733',s:'#ffb54b',y:'#ffe78b',w:'#fff8cd',f:'#fbbf8f',r:'#d84736',p:'#ff8166',v:'#834881',a:'#235066',t:'#29848e',c:'#69ccd0',i:'#b4eee7',l:'#538447',g:'#a7c942',d:'#255139'};
 const blocks={};
 function stamp(name,rows){
  const width=Math.max(...rows.map(v=>v.length)),runs=[];
  rows.forEach((s,y)=>{
   for(let x=0,u;x<s.length;x=u){
    u=x+1;while(s[u]===s[x])u++;
    if(paints[s[x]])runs.push([x,y,u-x,paints[s[x]]]);
   }
  });
  blocks[name]={width,height:rows.length,runs};
 }
 function image(g,name,cx,cy,z=3){
  const b=blocks[name],x=Math.round(cx-b.width*z/2),y=Math.round(cy-b.height*z/2);
  for(const [dx,dy,w,c]of b.runs)box(g,x+dx*z,y+dy*z,w*z,z,c);
 }
 stamp('lamp',[
  '......XXXX......','.....XbssbX.....','.....XsXXmX.....','....XXmssmXX....',
  '...XosyyyysoX...','..XorrpprrrooX..','.XbobbmmmbboboX.','..XXwyyyyssoXX..',
  '...XwyywyysbX...','...XwywwwysbX...','...XwywwwysbX...','...XsyywyssbX...',
  '...XossssmmbX...','..XorppprrrooX..','..XXbbbbbbooXX..','....XXsysmXX....',
  '......XrrX......','......XprX......','.....XprrrX.....','......XXXX......']);
 stamp('basket',[
  '.......XXXXXX.......','......XysssssX......','.....XymXXXXmoX.....',
  '....XymX....XmoX....','...XXXbXXXXXXbXXX...','..XswyXywsXwwyssmX..',
  '.XsysmsmsoysmymsmoX.','.XmosmysomsmysmomoX.','.XXrXwXrXwXrXwXrXXX.',
  'XwyssmyssmyssmyssmoX','XoobobobobobobobobbX','.XsmmsymsmsymsmsmoX.',
  '.XoosmoosmoosmoosbX.','..XmmssmssmssmmmoX..','..XoosmoosmoosmmbX..',
  '...XmbobobobobobX...','....XXXXXXXXXXXX....']);
 stamp('grain',[
  '.....XXX.XX.XXX.....','.....XyyXysXsoX.....','......XsysmsmX......',
  '.......XprrroX......','......XossysoX......','.....XwyyysmsmX.....',
  '....XwyssymsssoX....','...XwyssssossssoX...','..XwyysssglssssmoX..',
  '..XwysggslsggssmoX..','.XwyysslllgdsssmmoX.','.XwyssggslslgssmmoX.',
  '.XwysssllldsssmomoX.','.XysssssslsssmsmmoX.','XssmsssmmlssmmmmmmbX',
  'XmoosmmmmmmmmmoommbX','XbooooooooboooooobbX','.XXXXXXXXXXXXXXXXXX.']);
 stamp('jar',[
  '....XXXXXXXXXXXX....','...XiccccccttttaX...','...XtaaaaaaaaataX...',
  '....XictctctctaX....','...XwiccctctcttaX...','..XwicccccctttttaX..',
  '.XwicctctctctctttaX.','.XwccccctttttttttaX.','XwicggggggggggggltaX',
  'XwicttttttttttttttaX','XicctwtcttwtcttwtcaX','XitttttttttttttttaaX',
  '.XttggggggggggllaaX.','.XtttttttttttataaaX.','..XtttttttttaaaaaX..',
  '...XaaaaaaaaaaaaX...','....XttttaaaaaaX....','....XXXXXXXXXXXX....']);
 stamp('loaf',[
  '....XXXXXXXXXXXXX....','..XXyyyyyywyywyysXX..','.XyywymyywmywmysssmX.',
  'XyywsmoywsoysossssmmX','XyssomssomssomssmmmoX','XsmmmsmsmmsmsmmmmmooX',
  '.XmooomoomoooooooobX.','..XXbbbbbbbbbbbbbXX..','....XXXXXXXXXXXXX....']);
 stamp('boat',[
  '.........XX..........','........XiyX.........','......XXwiXX.........',
  '.....XwiwiXX.........','....XiwwyiXX.........','...XaiccctXX.........',
  '..XXXXXXXXXXXXXXXXXX.','..XysysysysysysymmoX.','...XmmmmommmmmomobX..',
  '....XbbbbbbbbbbbbX...','..XccccccccccccttttX.']);
 stamp('flower',[
  '......XX.......','.....XprX......','...XXpypXX.....','..XprpprrrX....',
  '.XprysyyyprX...','..XrywwwyrX....','..XppyssyrX....','...XrrprrX.....',
  '....XXlXX..XX..','..XX.XlX.XXggX.','.XggXXdXXggllX.','.XllgglXlldXX..',
  '..XXlldldXX....','....XXlXX......','.....XlX.......','.....XdX.......']);
 stamp('flute',[
  '..............XXXX..','............XXfyybX.','..........XXfysmmX..',
  '........XXyyXsmbX...','......XXfymsmoXX....','....XXyyXsmboX......',
  '..XXfymsmoXX.X......','.XyyXsmbXX..XrX.....','XysmsbXX...XprrX....',
  '.XbbXX......XX......']);
 stamp('bell',[
  '.....XXX.....','....XswsX....','....XXmXX....','...XsyyymX...',
  '..XywyyysmX..','..XyyssmmmX..','..XyysmmmoX..','.XsyssmmmmoX.',
  'XwyyyyssssmmX','XooooobbbbbbX','.XXXXsmsXXXX.','.....XXX.....']);
 const parcel=['','lamp','basket','grain','jar'];
 const names=['','등불','빵 광주리','보리 자루','물항아리'];
 const places=['왼쪽 끝','왼쪽 안','가운데','오른쪽 안','오른쪽 끝'];
 const ledgers=['나루 건너 빵집','제분소 앞 잔교','물안개 종나루'];
 const counter=[0,-1,2]; // fixed bell: absent, one space port, two starboard
 const berthX=i=>260+i*110;
 function totals(s){
  let l=Math.max(0,-counter[s.step]),r=Math.max(0,counter[s.step]);
  s.deck.forEach((w,i)=>{if(i<2)l+=w*(2-i);else r+=w*(i-2)});
  return [l,r];
 }
 const balanced=s=>!s.waiting.length&&totals(s)[0]===totals(s)[1];
 function ferryLoad(step){
  return {step,at:2,deck:[0,0,0,0,0],waiting:[1,2,3,4].slice(0,step+2)};
 }
 function ferryValid(s){
  if(!s||!between(s.step,2)||!between(s.at,4)||!Array.isArray(s.deck)||s.deck.length!==5||
     !Array.isArray(s.waiting)||!Array.from(s.deck).every(w=>between(w,4))||!Array.from(s.waiting).every(w=>between(w,4)&&w>0))return false;
  return s.deck.filter(Boolean).concat(s.waiting).sort().join()===ferryLoad(s.step).waiting.join();
 }
 // There are 2, 7 and 6 legal distributions respectively. Keep a player's
 // already balanced cargo whenever possible. Tie breaks never follow the
 // cursor, so walking toward a hint cannot make the next hint point back.
 const courses=[0,1,2].map(step=>{
  const plans=[];
  function place(s){
   if(!s.waiting.length){if(balanced(s))plans.push(s.deck);return}
   s.deck.forEach((v,i)=>{
    if(v)return;
    const deck=s.deck.slice();deck[i]=s.waiting[0];place({step,deck,waiting:s.waiting.slice(1)});
   });
  }
  place(ferryLoad(step));
  return plans;
 });
 function berth(s){
  let best=-1,plan;
  for(const d of courses[s.step]){
   const n=s.deck.reduce((a,w,i)=>a+Number(w!==0&&w===d[i]),0);
   if(n>best){best=n;plan=d}
  }
  const remove=s.deck.findIndex((w,i)=>w&&w!==plan[i]);
  return remove>=0?remove:plan.indexOf(s.waiting[0]);
 }
 function ferryAdvice(s){
  if(balanced(s))return 'use';
  const i=berth(s);
  return s.at===i?'use':s.at<i?'right':'left';
 }
 function ferryHint(s,e){
  if(balanced(s))return key(e)+'로 밧줄을 풀면 출항해요.';
  const i=berth(s),w=s.deck[i]||s.waiting[0],cmd=ferryAdvice(s);
  return (arrow[cmd]||key(e))+' · '+places[i]+' 칸'+(s.deck[i]?'에서 '+names[w]+' 빼기':'에 '+names[w]+' 싣기');
 }
 function ferryAct(s,cmd){
  if(balanced(s)){
   // The cursor is saved on the last load. Reopen it even after a reload
   // when the episode's in-memory undo history is empty.
   if(cmd==='down'){
    if(!s.deck[s.at])s.at=s.deck.findIndex(Boolean);
    s.waiting.push(s.deck[s.at]);s.deck[s.at]=0;
    return signal('마지막 짐을 내렸어요. 자리를 바꿔 보세요.');
   }
   if(cmd!=='use')return signal('배가 반듯해졌어요. 밧줄을 풀면 출발해요.','good');
   if(s.step===2)return done('마지막 밧줄이 풀렸어요. 린 씨를 부를 차례예요.');
   Object.assign(s,ferryLoad(s.step+1));
   return signal(s.step===1?'빵집에 갈 배가 떠났어요. 다음 배엔 보리도 실어요.':'막배엔 물항아리까지 실어요. 오른쪽 끝에 옮겨 단 종도 잊지 마세요.','chime');
  }
  if(cmd==='left'||cmd==='right'){
   const at=s.at+(cmd==='left'?-1:1);
   if(!between(at,4))return signal('뱃전 끝이에요. 가운데로 한 칸 옮겨 보세요.');
   s.at=at;return signal(places[at]+' · '+(s.deck[at]?names[s.deck[at]]+' 빼기':s.waiting.length?names[s.waiting[0]]+' 싣기':'먼저 실은 짐을 골라 내려 보세요.'));
  }
  if(cmd==='up'||cmd==='down'){
   if(s.waiting.length<2)return signal('바꿀 짐이 없어요. 실은 짐은 다시 내릴 수 있어요.');
   if(cmd==='down')s.waiting.push(s.waiting.shift());else s.waiting.unshift(s.waiting.pop());
   return signal('다음 짐은 '+names[s.waiting[0]]+' · 무게 '+s.waiting[0]);
  }
  if(cmd!=='use')return {};
  if(s.deck[s.at]){
   s.waiting.unshift(s.deck[s.at]);s.deck[s.at]=0;
   return signal(names[s.waiting[0]]+'부터 다른 칸에 실어 보세요.');
  }
  if(!s.waiting.length)return warn('빈칸이에요. 먼저 옮길 짐을 내려 주세요.');
  s.deck[s.at]=s.waiting.shift();
  if(balanced(s))return signal('양쪽 무게가 딱 맞아요! 한 번 더 눌러 밧줄을 풀어요.','good');
  const [l,r]=totals(s);
  const tip=l===r?'지금은 균형이 맞아요.':(l>r?'왼쪽':'오른쪽')+'이 '+Math.abs(l-r)+'만큼 더 무거워요.';
  return signal(tip+(s.waiting.length?' 다음 짐 · '+names[s.waiting[0]]:' 실은 짐을 빼서 자리를 바꿀 수 있어요.'));
 }
 function ferryClick(s,x,y){
  if(balanced(s)&&x>=18&&x<=424&&y>=12&&y<=101)return 'down';
  if(balanced(s)||x>=153&&x<=807&&y>=322&&y<=367)return 'use';
  if(y<110&&x<435)return x<220?'up':'down';
  const i=Math.max(0,Math.min(4,Math.round((x-260)/110)));
  return i===s.at?'use':i<s.at?'left':'right';
 }
 function dock(g,x,y){
  for(let i=0;i<3;i++){
   const at=x+18+i*53;
   box(g,at,y-20,22,125,ink);box(g,at+4,y-18,14,115,'#854337');
   box(g,at+4,y-16,5,112,'#bd7441');box(g,at+2,y-20,18,5,sun);
  }
  for(let i=0;i<7;i++){
   box(g,x+24*i,y,25,29,ink);box(g,x+24*i+2,y+3,21,19,'#9a5337');
   box(g,x+24*i+2,y+3,21,5,'#ecab56');box(g,x+24*i+5,y+12,5,5,ink);
  }
 }
 function ferryDraw(g,s,e){
  const t=e.time||0,art=window.LeafTownDays.art,[l,r]=totals(s),ok=balanced(s);
  const sailed=ok&&confirmed(s,e,balanced);
  const tilt=Math.max(-6,Math.min(6,(r-l)*2));
  const deckY=i=>Math.round(228+Math.sin(t*2)*2+tilt*(i-2));
  box(g,0,273,960,103,'#1f5065');box(g,0,279,960,97,'#183f59');
  for(let j=0;j<103;j++){
   const x=(j*67+Math.floor(t*9)*(j%3+1))%990-26;
   box(g,x,275+(j*37)%101,9+j%28,2+j%2,['#378498','#285878','#62b2ae','#449293'][j%4]);
  }
  dock(g,0,238);dock(g,792,238);
  art.person(g,'lin',82,238,104,1,t);e.actor(873,238,-1,0,.96);
  // Curved clinker hull cut along the waterline at four-pixel intervals.
  const wood=[ink,'#fdd16b','#b57635','#6b342a','#512638','#b96534','#8c442b','#502537','#271831','#bd7135','#8c442c','#562931','#291a2a','#693742','#482638',ink];
  for(let i=-76,j;i<76;i=j){
   const x=480+i*4,y=deckY(2+i*4/110),rise=Math.max(0,Math.abs(i)-59);
   const bend=Math.floor(rise*rise/30)*3;
   j=i+1;
   while(!rise&&j<60&&i%12&&j%12&&deckY(2+j*4/110)===y)j++;
   const width=(j-i)*4;
   box(g,x,y-bend,width,30+bend,ink);
   box(g,x,y-bend+3,width,19+bend,rise?'#a15a39':'#71412f');
   if(rise)box(g,x,y-bend+3,4,5,sun);
   const h=Math.min(wood.length,76-Math.abs(i));
   for(let k=0;k<h;k++)box(g,x,y+24+4*k,width,4,i%12===0&&k===5?sun:wood[k]);
  }
  for(let i=0;i<5;i++){
   const x=berthX(i),y=deckY(i),v=s.deck[i],selected=i===s.at&&!ok;
   box(g,x-50,y-4,100,30,ink);box(g,x-48,y-2,96,26,selected?sun:'#985134');
   box(g,x-48,y+1,96,20,selected?'#77522a':'#64352c');
   e.label(['왼쪽 ×2','왼쪽 ×1','가운데 0','오른쪽 ×1','오른쪽 ×2'][i],x,y+11,selected?sun:cream,15);
   if(selected){
    for(let j=0;j<6;j++)box(g,x-12+j*2,y-105+j*2,24-j*4,2,sun);
    box(g,x-43,y-85,86,79,'#ffc96e42');
    for(const side of [-1,1])box(g,x+42*side-1,y-85,3,79,sun);
   }
   if(v){
    image(g,parcel[v],x,y-38,3);e.label(v,x,y-78,sun,18);
   }else if(selected&&s.waiting.length){
    g.save();g.globalAlpha=.5;image(g,parcel[s.waiting[0]],x,y-40,3);g.restore();
   }
   if(i===2+counter[s.step]&&s.step)image(g,'bell',x,y+52,2);
  }
  for(let i=0;i<19;i++)box(g,204+i*31,309+Math.round(2*Math.sin(i+t*3)),11+i%4*6,3,i%2?sky:'#427b94');
  art.panel(g,18,12,406,89);
  e.label(s.waiting.length?'다음 짐':'선착장',92,37,sun,16);
  e.label(s.waiting.length?names[s.waiting[0]]:'다 실었어요',92,69,cream,18);
  if(s.waiting.length)s.waiting.forEach((w,j)=>{
   const x=185+j*62;box(g,x-27,23,54,65,j?'#162835':'#846136');
   image(g,parcel[w],x,46,2);e.label(w,x,77,j?cream:sun,16);
  });else e.label(sailed?'막배 출항':ok?'↓ 마지막 짐 빼기':'짐을 다시 옮겨 보세요',289,56,ok?sky:cream,18);
  art.panel(g,444,12,498,89);
  e.label('왼쪽 '+l,520,39,l>r?sun:cream,19);e.label('오른쪽 '+r,865,39,r>l?sun:cream,19);
  box(g,583,38,217,5,'#648a82');box(g,690,28,3,25,cream);
  art.gem(g,692+Math.max(-99,Math.min(99,(r-l)*11)),40,l===r?sky:sun);
  e.label(['무게 × 가운데에서 떨어진 칸 수','왼쪽 안에 매단 종 때문에 왼쪽에 1이 더해져요.','오른쪽 끝에 매단 종 때문에 오른쪽에 2가 더해져요.'][s.step],693,74,sky,16);
  art.panel(g,153,322,654,45,ok);
  e.label(sailed?'린 씨가 강 건너를 향해 손을 흔들어요.':ok?'출항 준비 완료 · '+key(e)+' 밧줄 풀기':ledgers[s.step]+'  ·  짐 '+(s.step+2-s.waiting.length)+'/'+(s.step+2)+'  ·  '+(l===r?'양쪽 균형이 맞아요':(l>r?'왼쪽':'오른쪽')+'이 '+Math.abs(l-r)+'만큼 더 무거워요'),480,345,ok?sun:cream,18);
 }
 const lantern=s=>Math.sign(s.deck.indexOf(1)-2)+1;
 // The village stand uses the actual final berth rather than a quest icon.
 function ferrySouvenir(g,s,t=0){
  if(!s){image(g,'lamp',48,48,4);return}
  const side=lantern(s)-1,x=48+side*16;
  const flag=side<0?'#2f9db6':side>0?'#d84234':'#6ea02d';
  const trim=side<0?'#9ef7f4':side>0?'#ffb863':'#ffed80';
  const pennant=(u,d)=>{
   box(g,u-3,21,6,51,ink);box(g,u-1,23,2,46,'#eaab59');
   for(let k=0;k<8;k++){
    const w=4+k*2;
    box(g,d===1?u+1:u-w-1,24+k*3,w,3,ink);
    if(k>0&&k<7)box(g,d===1?u+2:u-w+1,24+k*3,w-3,3,k===4?trim:flag);
   }
   box(g,u-4,16,8,8,ink);box(g,u-2,18,4,4,trim);
  };
  if(side!==1)pennant(75,-1);
  if(side!==-1)pennant(21,1);
  image(g,'lamp',x,39,3);
  box(g,x-15,27,30,3,flag);box(g,x-12,30,24,3,trim);
  box(g,x-12,33,3,15,flag);box(g,x+9,33,3,15,flag);
  box(g,x-15,51,30,3,flag);box(g,x-9,51,6,3,trim);
  const light=Math.floor(t*3)%3;
  box(g,x-3,39-light,6,7+light,'#ffffff');
  for(let i=0;i<5;i++){
   const a=8+i*4;
   box(g,a,66+i*4,96-2*a,4,ink);
   if(i<4)box(g,a+4,66+i*4,88-2*a,4,[ink,'#ffcc68',flag,'#844332'][i]);
  }
  for(const u of [12,72]){
   box(g,u,60,12,8,ink);box(g,u+3,63,6,5,'#eea355');
  }
  box(g,x-6,67,12,9,ink);box(g,x-3,69,6,5,trim);
 }
 register(0,{
  souvenir:ferrySouvenir,
  title:'린이 타는 막배',goals:['빵집에 보낼 등불','제분소에서 보리 싣기','막배의 균형 맞추기'],
  intro:['막배가 떠날 때면 제가 맨 나중에 부르는 이름이 있어요.','@누구 이름인데요?','제 이름이요. 다들 건너가는 걸 보다 보면 제가 타는 걸 자꾸 잊어서요.','@그럼 오늘은 제가 부를게요. 어느 배에 타실 거예요?','세 번째 배요. 오늘 떠나는 세 척에 짐을 싣는 일도 좀 도와주실래요?','끝에 실은 짐은 안쪽 짐보다 배를 두 배나 세게 기울이거든요.'],
  start:'끝 칸은 무게의 두 배, 안쪽은 그대로, 가운데는 0이에요. 모두 싣고 양쪽 수를 맞추세요.',
  useLabel:'짐 싣기',doneTitle:'막배 출항',
  initial:()=>ferryLoad(0),valid:ferryValid,act:ferryAct,advice:ferryAdvice,hint:ferryHint,draw:ferryDraw,click:ferryClick,
  help:(s,e)=>balanced(s)?key(e)+' 출항 · ↓ 마지막 짐 빼기':'← → 자리 · ↑ ↓ 짐 고르기 · '+key(e)+' 싣기 / 빼기 · 양쪽 균형 맞추기',
  keepsake:s=>['왼뱃전 등불','한가운데 등불','오른뱃전 등불'][lantern(s)],
  outro:s=>['@신호수 린 씨! 막배 떠납니다!','네! ……여기 있어요.','@+손은 왜 그렇게 흔드세요? 바로 옆에 있는데.',['왼쪽','가운데','오른쪽'][lantern(s)]+' 등불 너머로 보세요. 강 너머 사람들이 다 같이 손을 흔들잖아요.','누가 제 이름을 부르면 대답하고 싶었어요. 이렇게 크게요.','@내일도 이맘때 한 번 더 불러 드릴게요.','그때는 제가 먼저 부를 거예요. 배에 안 타고 서 계시면 어쩌려고요.']
 });
 // Pio's press. Each woodcut consumes two adjacent empty type cases.
 // Rubbing a block again lifts just that piece, even after saving and quitting.
 const sheets=[
  {w:3,h:2,closed:[],hName:'빵',vName:'등불',hCut:'loaf',vCut:'lamp',line:'빵집에 불이 켜지면',counts:[2]},
  {w:3,h:3,closed:[4],hName:'배',vName:'꽃',hCut:'boat',vCut:'flower',line:'꽃을 실은 배가 닿고',counts:[2]},
  {w:4,h:3,closed:[0,3],hName:'피리',vName:'종',hCut:'flute',vCut:'bell',line:'광장에 음악이 울립니다',counts:[1,3]}
 ];
 const axes=['left','right','up','down'];
 const offset=(d,i,k)=>[i%d.w?i-1:-1,i%d.w===d.w-1?-1:i+1,i<d.w?-1:i-d.w,i+d.w>=d.w*d.h?-1:i+d.w][k];
 const initPage=step=>({step,at:step===2?1:0,held:false,prints:[]});
 // Encode a pair as twice its origin plus one for an upright block.
 const pair=(d,k)=>[k>>1,(k>>1)+(k%2?d.w:1)];
 const tile=(d,i,j)=>Math.min(i,j)*2+Number(Math.abs(i-j)===d.w);
 const find=(s,i)=>s.prints.findIndex(k=>pair(sheets[s.step],k).includes(i));
 const slots=d=>(d.w*d.h-d.closed.length)/2;
 const amount=s=>s.prints.filter(k=>k%2===0).length;
 const ready=s=>s.prints.length===slots(sheets[s.step])&&sheets[s.step].counts.includes(amount(s));
 function pressValid(s){
  if(!s||!between(s.step,2)||typeof s.held!=='boolean'||!Array.isArray(s.prints))return false;
  const d=sheets[s.step],n=d.w*d.h,used=new Set(d.closed);
  if(!between(s.at,n-1)||s.prints.length>slots(d))return false;
  for(const k of s.prints){
   if(!between(k,2*n-1))return false;
   const [i,j]=pair(d,k);
   if(j!==offset(d,i,k%2?3:1)||used.has(i)||used.has(j))return false;
   used.add(i);used.add(j);
  }
  return !s.held||!used.has(s.at);
 }
 const layouts=sheets.map((d,step)=>{
  const plans=[];
  function fit(s){
   const i=Array.from({length:d.w*d.h},(_,n)=>n).find(n=>!d.closed.includes(n)&&find(s,n)<0);
   if(i===undefined){if(ready(s))plans.push(s.prints);return}
   for(const k of [1,3]){
    const j=offset(d,i,k);
    if(j<0||d.closed.includes(j)||find(s,j)>=0)continue;
    fit({...s,prints:s.prints.concat(tile(d,i,j))});
   }
  }
  fit(initPage(step));return plans;
 });
 function printAdvice(s){
  if(ready(s))return 'use';
  const d=sheets[s.step];
  let score=-1,goal;
  for(const plan of layouts[s.step]){
   const count=s.prints.filter(k=>plan.includes(k)).length;
   if(count>score){score=count;goal=plan}
  }
  if(s.held){
   const other=goal.find(k=>pair(d,k).includes(s.at)),j=pair(d,other).find(i=>i!==s.at);
   if(find(s,j)>=0)return 'use';
   return axes.find((_,k)=>offset(d,s.at,k)===j);
  }
  // Remove only mismatches. Choose the nearest empty square once every
  // remaining block belongs to the layout. Cursor traversal can cross seals.
  const remove=s.prints.filter(k=>!goal.includes(k));
  const candidates=(remove.length?remove:goal.filter(k=>!s.prints.includes(k))).flatMap(k=>pair(d,k));
  const dist=i=>Math.abs(i%d.w-s.at%d.w)+Math.abs(Math.floor(i/d.w)-Math.floor(s.at/d.w));
  const to=candidates.reduce((a,b)=>dist(a)<=dist(b)?a:b);
  if(to===s.at)return 'use';
  if(to%d.w!==s.at%d.w)return to%d.w<s.at%d.w?'left':'right';
  return to<s.at?'up':'down';
 }
 function printHint(s,e){
  const cmd=printAdvice(s),d=sheets[s.step];
  if(ready(s))return key(e)+'로 종이를 눌러 인쇄해요.';
  if(cmd==='use')return key(e)+' · '+(s.held?'지금 자리는 취소하고 다시 골라요.':find(s,s.at)>=0?'이 조각을 다시 빼요.':'이 빈칸에 목판 한쪽을 대세요.');
  return arrow[cmd]+' · '+(s.held?(axes.indexOf(cmd)<2?d.hName:d.vName)+' 그림을 두 칸에 걸쳐 놓아요.':'표시를 한 칸 옮겨요.');
 }
 function printAct(s,cmd){
  const d=sheets[s.step];
  if(ready(s)){
   if(cmd==='down'){
    const last=s.prints.pop();
    if(!pair(d,last).includes(s.at))s.at=pair(d,last)[0];
    return signal('마지막 목판을 뺐어요. 배치를 바꿔 보세요.');
   }
   if(cmd!=='use')return signal('판을 다 짰어요. 종이를 얹고 꾹 눌러요.','good');
   if(s.step===2)return done('유리등 거리 첫 소식지가 찍혀 나왔어요.');
   Object.assign(s,initPage(s.step+1));
   return signal(s.step===1?'가운데는 꽃집의 인장이에요. 빙 둘러서 그림을 놓아요.':'마지막 지면이에요. 종과 피리를 모두 넣되, 어느 쪽이 더 많아도 돼요.','chime');
  }
  if(cmd==='use'){
   if(s.held){s.held=false;return signal('목판을 들었어요. 다른 칸부터 시작할 수 있어요.')}
   if(d.closed.includes(s.at))return warn('벌써 마을 인장이 찍힌 자리예요. 비워 두세요.');
   const f=find(s,s.at);
   if(f>=0){s.prints.splice(f,1);return signal('목판을 뺐어요. 이 두 칸을 다시 쓸 수 있어요.')}
   s.held=true;return signal('옆 칸으로 뻗으면 '+d.hName+', 위아래로 뻗으면 '+d.vName+' 그림이에요.');
  }
  const k=axes.indexOf(cmd);if(k<0)return {};
  const j=offset(d,s.at,k);
  if(j<0)return warn('종이 끝이에요. 안쪽으로 옮겨 주세요.');
  if(!s.held){
   s.at=j;
   return signal(d.closed.includes(j)?'인장이 찍힌 자리예요.':find(s,j)>=0?'그림 위에서 사용하면 목판을 뺄 수 있어요.':'빈칸이에요. 여기에 목판 한쪽을 댈 수 있어요.');
  }
  if(d.closed.includes(j)||find(s,j)>=0)return warn('막힌 칸이에요. 다른 쪽으로 뻗거나 한 번 더 눌러 취소하세요.');
  s.prints.push(tile(d,s.at,j));s.held=false;s.at=j;
  if(ready(s))return signal('그림이 이어졌어요. 종이를 얹고 인쇄하세요!','good');
  if(s.prints.length===slots(d))return warn('한 가지 그림만 있네요. 목판을 빼고 다른 방향으로 놓아 보세요.');
  return signal((k<2?d.hName:d.vName)+' 그림을 놓았어요.','good');
 }
 function cell(d,i){return [484+(i%d.w-(d.w-1)/2)*92,203+(Math.floor(i/d.w)-(d.h-1)/2)*83]}
 function printClick(s,x,y){
  if(ready(s)&&x>=13&&x<=198&&y>=304&&y<=357)return 'down';
  if(ready(s)||x>=760&&x<=946&&y>=304&&y<=357)return 'use';
  const d=sheets[s.step],[a,b]=cell(d,s.at),dx=x-a,dy=y-b;
  if(Math.abs(dx)<46&&Math.abs(dy)<42)return 'use';
  return Math.abs(dx)/92>=Math.abs(dy)/83?(dx<0?'left':'right'):(dy<0?'up':'down');
 }
 function paper(g,x,y,w,h){
  box(g,x-5,y-5,w+10,h+10,ink);box(g,x-2,y-2,w+4,h+4,'#ae6a3b');
  box(g,x,y,w,h,'#f5dea3');
  for(let i=0;i<89;i++)box(g,x+3+(i*87)%(w-16),y+2+(i*71)%(h-6),3+i%8,2,'#e6cc8e');
  for(const dx of [x+5,x+w-8])box(g,dx,y+4,3,h-8,'#ae6a3b');
  for(const dy of [y+5,y+h-8])box(g,x+4,dy,w-8,3,'#ae6a3b');
 }
 function printDraw(g,s,e){
  const d=sheets[s.step],art=window.LeafTownDays.art,ok=ready(s);
  const printed=ok&&confirmed(s,e,ready);
  const horiz=amount(s),vert=s.prints.length-horiz;
  const page=s.step===2?'두 무늬 모두 찍기':'가로 2장 · 세로 '+(slots(d)-2)+'장';
  box(g,0,288,960,88,'#51332b');
  for(let i=0;i<4;i++){
   box(g,0,291+22*i,960,19,'#915438');box(g,0,291+22*i,960,2,'#d39755');
   for(let j=0;j<13;j++)box(g,(j*97+i*53)%951,297+22*i+j%5,18+j%16,3,'#78412e');
  }
  art.person(g,'pio',100,288,121,1,e.time);e.actor(854,288,-1,0,1.1);
  art.panel(g,14,18,208,125);e.label('가로  ← →',118,43,sun,18);
  image(g,d.hCut,118,81,3);e.label(d.hName+'  '+horiz+'장',118,120,cream,17);
  art.panel(g,742,18,204,125);e.label('세로  ↑ ↓',844,43,sky,18);
  image(g,d.vCut,844,81,2);e.label(d.vName+'  '+vert+'장',844,120,cream,17);
  for(const x of [215,713]){
   box(g,x,46,32,306,ink);box(g,x+5,46,22,300,'#8a4a2c');box(g,x+7,48,6,290,'#db8543');
   for(let j=0;j<6;j++)box(g,x+3,90+j*40,26,6,'#562e27');
   box(g,x-7,314,46,36,ink);box(g,x-4,318,40,24,'#ad673b');
   box(g,x-8,28,48,30,ink);box(g,x-5,31,42,24,'#b87748');
   art.gem(g,x+16,43,sun);
  }
  paper(g,251,14,466,347);
  box(g,273,30,421,38,rust);box(g,275,32,417,34,ok?'#275753':'#8b392b');
  e.label(d.line,484,49,cream,20);
  for(let i=0;i<d.w*d.h;i++){
   const [x,y]=cell(d,i);
   box(g,x-44,y-40,88,80,'#ab784d');box(g,x-42,y-38,84,76,'#ffecc1');
   if(d.closed.includes(i)){
    box(g,x-27,y-27,54,54,'#b43f32');box(g,x-23,y-23,46,46,'#ffd999');
    box(g,x-20,y-20,40,40,'#b43f32');e.label('인',x,y,cream,21);
   }else if(s.held&&axes.some((_,k)=>offset(d,s.at,k)===i)&&find(s,i)<0){
    box(g,x-40,y-36,80,72,'#91d9b0');e.label(arrow[axes.find((_,k)=>offset(d,s.at,k)===i)],x,y,cream,25);
   }else if(!ok&&find(s,i)===-1)box(g,x-3,y-3,6,6,'#b48750');
  }
  for(const k of s.prints){
   const [i,j]=pair(d,k),[x,y]=cell(d,i),[u,v]=cell(d,j);
   const w=u-x+84,h=v-y+76,ox=x-42,oy=y-38;
   box(g,ox,oy,w,h,ink);box(g,ox+3,oy+3,w-6,h-6,k%2?'#458d89':'#c17543');
   box(g,ox+7,oy+7,w-14,h-14,k%2?'#a8e2ce':'#ffce86');
   image(g,k%2?d.vCut:d.hCut,(x+u)/2,(y+v)/2,k%2?4:5);
   for(const cx of [ox+6,ox+w-10])for(const cy of [oy+6,oy+h-10])box(g,cx,cy,4,4,ink);
  }
  if(!ok){
   const [x,y]=cell(d,s.at);
   for(const a of [-1,1])for(const b of [-1,1]){
    const cx=x+a*42,cy=y+b*38;
    for(const cut of [false,true]){
     const sz=cut?5:9,c=cut?(s.held?sky:sun):ink;
     box(g,cx-(a===1?21:0),cy-(sz>>1),21,sz,c);box(g,cx-(sz>>1),cy-(b===1?21:0),sz,21,c);
    }
   }
   if(s.held)art.gem(g,x,y,'#258d87');
  }
  art.panel(g,13,304,185,53,ok);e.label(printed?'첫 호 발행':ok?'↓ 마지막 목판 빼기':page,105,331,cream,16);
  art.panel(g,760,304,186,53,ok);
  e.label(printed?'인쇄 완료':ok?'인쇄하기':s.held?'방향 선택':find(s,s.at)>=0?'목판 빼기':'첫 칸 고르기',853,331,ok?sun:sky,17);
 }
 // A fresh impression, still on its two rollers. The lead picture is
 // the motif actually printed most often on the last sheet.
 function paperSouvenir(g,s,t=0){
  const music=s&&amount(s)>1;
  const color=!s?'#ae492b':music?'#92354e':'#226975';
  const accent=!s?'#ffbb70':music?'#ff9871':'#9ff3d4';
  box(g,14,11,68,74,ink);box(g,17,14,62,68,'#d89349');
  box(g,20,14,56,68,'#ffe5a4');
  for(const y of [9,73]){
   box(g,9,y+3,78,8,ink);box(g,12,y,72,14,ink);
   box(g,12,y+4,72,6,'#b66a31');box(g,15,y+3,66,5,'#ffe9a8');
   box(g,15,y+3,4,4,'#efa249');box(g,75,y+4,4,5,'#b66a31');
  }
  box(g,18,23,60,50,color);box(g,21,26,54,44,accent);
  for(const x of [21,71])for(const y of [26,66])box(g,x,y,4,4,ink);
  if(!s)image(g,'loaf',48,48,3);
  else if(music)image(g,'flute',48,49,3);
  else image(g,'bell',48,48,4);
  // An unlettered wax seal and twin ribbon tails sit on the bottom roll.
  const u=music?23:73;
  box(g,u-7,71,14,16,ink);box(g,u-4,72,8,12,color);box(g,u-1,81,3,6,ink);
  box(g,u-10,64,20,12,ink);box(g,u-7,61,14,18,ink);
  box(g,u-7,65,14,10,color);box(g,u-5,63,10,14,color);
  box(g,u-4,68,8,4,accent);box(g,u-2,66,4,8,accent);
  if(Math.floor(t*2)%4===1)box(g,u-5,65,3,3,'#fffde5');
 }
 register(1,{
  souvenir:paperSouvenir,
  title:'유리등 거리 소식지',goals:['빵집 소식','나루 소식','광장 소식'],
  intro:['자네, 내 글씨 좀 읽어 보겠나?','@오늘 저녁…… 어, 이게 빵인가요, 방인가요?','빵이지. 내 글씨 탓만은 아닐세. 여긴 저마다 쓰는 글자가 다르거든.','@그럼 그림으로 찍죠. 길 건너 빵집 간판처럼요.','마침 애들이 깎아 온 목판이 있어. 나란히 두 칸을 차지하지.','@이렇게 눕혀 놓으면 빵, 옆에 등을 세우면…… 저녁에 빵이 나온다!','+배가 고프면 단번에 알아보겠지? 자, 첫 장은 자네가 짜 보게.'],
  start:'빈칸을 고르고 이웃 칸 쪽으로 뻗으세요. 두 칸에 그림 한 장이 들어가요. 인장은 비워 두세요.',
  useLabel:'목판',doneTitle:'첫 호 발행',
  initial:()=>initPage(0),valid:pressValid,act:printAct,advice:printAdvice,hint:printHint,draw:printDraw,click:printClick,
  help:(s,e)=>ready(s)?key(e)+' 인쇄 · ↓ 마지막 목판 빼기':s.held?'← → 가로 · ↑ ↓ 세로로 놓기 · '+key(e)+' 취소':'방향키로 이동 · '+key(e)+' 첫 칸 선택 / 놓은 목판 빼기',
  keepsake:s=>amount(s)>1?'피리 소식지':'종소리 소식지',
  outro:s=>['@잉크도 안 말랐는데 한 장밖에 안 남았어요!','아까 목판을 깎아 온 꼬마가 친구들한테 돌렸어.',amount(s)>1?'광장에 피리 부는 사람이 온다는 걸 알고 벌써 연습을 하더군.':'광장에 종이 울리기도 전에 애들이 자리를 다 잡았더군.','@그런데 왜 모퉁이에 네모 한 칸을 남겨 두셨어요?','다음 호에 실을 소식을 그려 보내라고.','@+그럼 전 첫 줄에 피오 씨 얼굴을 그릴래요.','나야 좋지. 빵하고 헷갈리게만 그리지 말게.']
 });
})();
