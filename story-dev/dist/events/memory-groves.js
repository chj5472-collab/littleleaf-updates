'use strict';
// Six quiet detours. Their records are separate from campaign steps and kill counters.
window.LeafGroves=(()=>{
 const gardens=[
  ['종소리 여울',1,'갈대 종방울','이슬 강물 구름','구름이 이슬을 내려 강물을 채웠다.','201','한 사람씩 건너갈 때마다 갈대가 울렸다. 마지막 배에도 자리가 하나 남아 있었다.','#b6ffbf'],
  ['파란 봉투의 뜰',3,'청유리 책갈피','잉크 종이 봉인','종이 위에 잉크로 쓰고 꼭 봉인해 줘.','102','한 번도 부치지 못한 답장 맨 끝에는 손톱만 한 하트가 그려져 있다.','#83e5ff'],
  ['바람이 쉬는 평상',1,'밤나무 바퀴살','고개 나루 산기슭','나루에서 산기슭을 지나 고개로 향했다.','120','마차 안에서 아이가 잠들자 마부는 고삐에 매단 방울을 천으로 감쌌다.','#ffe384'],
  ['가장 작은 봉화대',3,'불씨를 품은 돌','장작 재 불씨','장작에 불씨가 닿고, 재만 남았다.','021','보초는 적의 수 대신 무사히 빠져나간 사람의 수를 돌에 새겼다.','#ffad77'],
  ['서리꽃 온실',1,'겨울눈 한 쌍','열매 꽃 새싹','새싹이 자라 꽃을 피우고 작은 열매를 맺었다.','210','얼어붙은 가지를 부러뜨리지 말 것. 겹겹이 싸인 눈 속에 내년 봄이 있다.','#bfefff'],
  ['내일의 나무 그늘',3,'접어 둔 첫잎','어제 오늘 내일','어제가 오늘이 되고, 오늘은 내일을 기다린다.','012','종이 한쪽에 글씨가 비어 있다. 언젠가 네가 돌아와 직접 써 줄 자리다.','#ffd0ff']
 ].map(([name,stage,token,words,hint,order,note,color])=>({name,stage,token,words:words.split(' '),hint,order,note,color}));
 // Preserve the three flower indices from every existing notebook. Each
 // drawing starts with its flower shelves, followed by unmarked footholds.
 // Coords: left edge, rise above the native floor, walking width.
 const walks=[
  // Low riverbanks on both sides of a wide raised crossing.
  [2180,[[330,90,271],[670,190,615],[1355,93,275]]],
  // Across the awnings, back over the print shop, then down to the mailbox.
  [2510,[[608,198,388],[638,310,670],[1430,104,331],[295,98,254],[1056,200,335],[1820,91,162]]],
  // Two peaks with a sheltered bench in between.
  [2720,[[565,207,322],[950,100,620],[1628,203,327],[266,99,239],[2015,96,193]]],
  // Collapsed battlement. The lower bridge runs below the watch platform.
  [2450,[[322,104,453],[826,213,243],[1133,321,415],[850,100,856],[1610,211,306]]],
  // A single conservatory roof above two terraces of frost.
  [2640,[[395,92,475],[1262,305,366],[1795,112,319],[775,202,423],[1100,96,406],[1685,205,364]]],
  // Descending roots lead back below the high canopy.
  [2870,[[380,308,502],[983,205,545],[1896,94,445],[281,102,298],[443,205,485],[1088,98,662],[1593,203,281]]]
 ];
 // Keep the gathering spot clear of the walkers on the easternmost shelf.
 const treeX=c=>walks[c][0]-270;
 function pending(hero,c){
  const page=state(hero,c);
  if(answered(page))return;
  const stage=gardens[c].stage;
  return {stage,hint:page.claimed?'큰 꽃에서 엘리나에게 답하기':page.step?'쉼터 '+page.step+'/3':'꽃길 찾기'};
 }
 function guide(hero,m){
  const f=m?.finale,c=f?.chapter,r=gardens[c];
  if(!r||!book(hero)?.books?.[c]||f.passage||f.grove||f.twins)return '';
  if(f.stage!==0&&f.stage!==r.stage)return '';
  const target=typeof Story!=='undefined'?MAPS[Story.ids?.['finale_'+c+'_'+r.stage]]:undefined;
  const high=target?.finale?.trail;
  if(!high)return '';
  const region=f.stage===0?target.name+' · ':'';
  const where=high.x<target.width*.36?'왼쪽':high.x>target.width*.64?'오른쪽':'가운데';
  const key=typeof Story.control==='function'?Story.control('dropThrough'):'↓';
  const page=state(hero,c);
  return region+where+' 위층 꽃에서 '+key+' · '+(answered(page)?r.name+' ✓':page.claimed?'큰 꽃 다시 조사 · 엘리나에게 답하기':page.step?'쉼터 '+page.step+'/3':'숨은 쉼터');
 }
 const textures=new Map(),key=c=>'memory_grove_'+c;
 function image(file){
  if(typeof Image==='undefined')return;
  if(!textures.has(file)){
   const img=new Image();img.src='assets/story/'+file+'.webp';textures.set(file,img);
  }
  return textures.get(file);
 }
 const tree=c=>['yard/oak','windhaven/roots','harvest/oak','caldeon/avenue/arch','windhaven/roots','yard/oak'][c];
 const book=hero=>hero.story?.journal?.finale;
 const state=(hero,c)=>book(hero)?.groves?.[c]||{step:0,claimed:false};
 const near=(x,y=GROUND,r=88)=>Math.abs(p.x-x)<r&&Math.abs(p.y-y)<18;
 const opened=(hero,c)=>state(hero,c).claimed===true;
 const leaves=hero=>gardens.filter((_,i)=>opened(hero,i)).length;
 const input=()=>started&&p.hp>0&&!menuOpen&&!Story.paused&&!window.leafLoading&&p.secondJob&&book(p)&&
  !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit)&&!window.StoryEvents?.active?.();
 function summary(hero,m){
  const c=m.finale.chapter,a=state(hero,c),r=gardens[c];
  return a.claimed?'기억 수첩 '+leaves(hero)+' / 6 · '+r.token+'\n'+r.note+(answered(a)?'':'\n큰 꽃을 다시 조사해 엘리나의 기억을 들으세요.'):
   '숨은 쉼터 · '+(a.step===3?'오른쪽 큰 꽃에서 기억 채집':r.hint+' ('+a.step+' / 3)');
 }
 function install(maps,ids,renderer){
  gardens.forEach((r,c)=>{
   if(ids[key(c)]!=null)return;
   const host=maps[ids['finale_'+c+'_'+r.stage]];
   if(!host)return;
   // Pick a second-tier shelf with an actual step immediately below it.
   const high=host.platforms.filter(b=>b.y<GROUND-170&&host.platforms.some(l=>l.y>b.y&&l.y-b.y<=115&&l.y>GROUND-140&&l.x<=b.x&&l.x+l.w>=b.x+b.w));
   const perch=high[c%high.length]||host.platforms[0];
   host.finale.trail={x:Math.round(perch.x+perch.w/2),y:perch.y,to:key(c)};
   const field={...host.finale.field},[width,shape]=walks[c];
   const platforms=shape.map(([x,h,w])=>({x,y:GROUND-h,w}));
   const m={storyId:key(c),name:r.name,range:'숨은 쉼터',min:host.min,width,platforms,npcs:[],skin:0,
    groundY:GROUND,music:host.music,localLinks:[{x:150,to:host.storyId,dir:-1,arrival:host.finale.trail.x}],finale:{chapter:c,field,stage:5,grove:true,host:host.storyId,region:host.finale.region}};
   const surface=renderer(m);
   m.leafField={...surface,images:()=>surface.images().concat([image(tree(c)),image('starflower/botany')].filter(Boolean))};
   ids[m.storyId]=maps.push(m)-1;
  });
 }
 function portal(){
  const f=MAPS[p.map]?.finale;
  if(!f||!input())return false;
  const back=f.grove,gate=back?{x:150,y:GROUND,to:f.host}:f.trail;
  if(!gate||!near(gate.x,gate.y))return false;
  const dest=Story.ids[gate.to],map=MAPS[dest];
  if(!map)return false;
  loadMap(dest);
  if(p.map!==dest)return false;
  const arrival=back?map.finale.trail:{x:266,y:GROUND};
  Object.assign(p,{x:arrival.x,y:arrival.y,vx:0,vy:0,dir:1});
  cam=cameraForPlayer();save();hud();
  if(!back)msg(summary(p,map));
  return true;
 }
 function write(c,a,reward){
  const journal=book(p),old=journal.groves,story=p.story,materials=story.materials,life=story.life;
  let detail='';
  if(reward){
   if(opened(p,c))return false;
   const rare=leaves(p)===5?3:1;
   const bag={...materials},counts={...life?.counts},where={...life?.where};
   for(const [id,n] of [[LeafMaterials.gatheredAt(4+c,c%3),2],['gather_amber',rare]]){
    const have=bag[id]||0;
    if(!Number.isSafeInteger(have)||have<0||have+n>999999){msg('재료 보관함에 자리를 비워 주세요.');return false}
    bag[id]=have+n;where[id]=key(c);counts[id]=Math.max(have,counts[id]||0)+n;
    detail+=' · '+LeafMaterials.get(id).name+' × '+n;
   }
   story.materials=bag;story.life={...life,version:1,counts,where,xp:(life?.xp||0)+3};
  }
  journal.groves={...old,[c]:a};
  let ok=false;
  try{ok=save()===true}catch{}
  if(!ok){
   journal.groves=old;story.materials=materials;story.life=life;
   msg('기록을 저장하지 못했어요. 다시 시도해 주세요.');return false;
  }
  if(reward){
   const text=gardens[c].token+' 수집 '+leaves(p)+' / 6'+detail;
   msg(text+' · 한 번 더 조사하면 기억을 들을 수 있어요.');window.LeafHuntLog?.push(text);
  }
  hud();return true;
 }
 // A pressed leaf keeps one exchange with Elina and one line written by
 // the grown traveller. Existing flower and resource receipts remain separate.
 const recollections=[
  ['방울이 둘인 까닭',
   '엘 신발 뒤축에 매단 방울, 벌써 하나 잃어버렸니?|나 제가 하나 떼서 아주머니 신발에 달았어요.|엘+어쩐지 밭을 맬 때도 졸졸 따라다니더라. 그건 왜 달아 뒀어?',
   '어린 나는 왜 방울을 나누어 달았을까?',
   ['먼저 오는 소리를 들으려고','제가 있는 곳을 알려 주려고'],
   ['나 문 쪽으로 뛰어가면 늘 한발 늦잖아요. 오늘은 제가 먼저 문을 열어 줄래요.|엘 그럼 빵집 모퉁이부터 발을 좀 굴러야겠구나.',
    '나 길을 잃어도 제 방울 소리는 알아들으실 거죠?|엘 물론이지. 그런데 네가 나를 찾으러 다닐 때도 쓰면 좋겠다. 나도 가끔 길을 잃거든.']],
  ['번진 글씨',
   '나 잉크를 엎질렀어요. 생일 카드인데…….|엘 이리 줘 보렴. 반을 접어서 꾹 누르고. 자, 뭐가 됐지?',
   '종이에 번진 푸른 자국은 어떤 모양일까?',
   ['막 날개를 편 나비','비 오기 전의 구름'],
   ['나 나비요! 근데 한쪽 날개가 더 작아요.|엘 그럼 가까이 돌겠네. 네 생일이 또 와도 저 창가에서 볼 수 있겠어.',
    '나 구름 같아요. 비가 주룩주룩 내리겠어요.|엘 카드 아래에 밭을 그려 줄래? 모처럼 오는 비를 그냥 보낼 순 없지.']],
  ['바퀴살 하나',
   '엘 그 긴 막대기는 어디에 쓰게?|나 다리 아픈 사람들 태워 줄 수레를 만들 거예요. 벌써 바퀴살 하나나 만들었어요.|엘+첫 손님은 누구니?',
   '막대기 하나로 만든 수레에 먼저 태울 사람은?',
   ['여기 서 있는 아주머니','장터에서 돌아오는 할아버지'],
   ['나 딱 저기, 그늘 있는 데까지요. 그다음엔 제가 밀게요.|엘 그러면 그늘에서 기다릴게. 서두르다 손에 가시 박히지 않게 조심하고.',
    '나 할아버지는 맨날 다 왔다고 하시는데, 한참을 또 걸으세요.|엘 그래. 그분 댁으로 가는 길은 네가 제일 잘 알겠다.']],
  ['난롯가의 당번',
   '나 오늘은 제가 불을 지킬게요. 아주머니는 들어가서 주무세요.|엘 눈이 벌써 반쯤 감겼는데 네가 어떻게 당번을 서니?',
   '불가에서 졸음을 쫓던 방법은?',
   ['화롯불에 밤을 묻었다','둘이 한 소절씩 노래를 불렀다'],
   ['나 밤이 익으면 톡 하고 깨워 줘요.|엘 그럼 하나 더 넣어야겠네. 네가 잠들면 두 번째 밤이 나를 깨워 줄 테니까.',
    '나 제가 틀리면 바로 알려 주셔야 돼요.|엘 두 번째 소절부터 하나도 기억이 안 나는데, 우리 오늘 뒷부분을 마저 지어 볼까?']],
  ['눈 속의 밭',
   '엘 아침부터 여기까지 무슨 표시를 한 거니?|나 눈이 그치면 다들 지름길로 걸어가잖아요. 여기 밑에 아직 뭐가 자고 있어요.',
   '눈 아래에서 봄을 기다리는 것은?',
   ['지난 가을에 묻은 구근','두고 온 작은 도토리'],
   ['나 꽃이 피면 이 길로 못 오셨던 분들한테 한 송이씩 드릴 거예요.|엘 길을 돌아오느라 오래 걸린 분들부터 드리자.',
    '나 다람쥐가 못 찾아가면 나무가 됐으면 좋겠어요.|엘 그럼 한참 뒤에 와서도 찾을 수 있겠구나. 다람쥐도, 우리도.']],
  ['한 칸 남은 수첩',
   '엘 마지막 쪽은 왜 비워 뒀니?|나 한 줄만 더 쓰면 이 수첩이 끝나 버리잖아요.|엘 다 쓴 수첩도 얼마든지 펼쳐 볼 수 있어. 어디, 제일 먼저 눈에 들어오는 말이 뭐니?',
   '그날의 빈칸에 지금 한 줄을 적는다면?',
   ['다녀왔습니다.','다녀오겠습니다.'],
   ['나 다녀왔습니다. 오래 걸렸어요.|엘+그래, 신발부터 벗고. 물을 올려 둘 테니 천천히 들려다오.',
    '나 다녀오겠습니다. 이번에는 내일 하기로 한 일이 있어요.|엘+그러면 얼른 가야지. 길에서 먹을 건 맨 위에 넣어 놨단다.']]
 ];
 const craft={
  darkKnight:'밤에 문을 두드리는 소리가 들리면 검부터 찾곤 했다. 오늘은 등불을 들고 나갔다.',
  bladeDancer:'양손에 쥔 칼을 거두고 나서야, 얼마나 많은 사람이 손을 흔들고 있었는지 보였다.',
  paladin:'한 사람을 감싸려고 방패를 들었다. 어느새 그 뒤에 아이들이 줄을 서 있었다.',
  elementalMaster:'작은 불로 물을 데우고 바람으로 식혔다. 딱 한 모금, 어릴 때 마시던 온도였다.',
  druid:'돌아오는 길마다 새싹이 하나씩 늘었다. 방향을 잊어도 잎을 따라가면 된다.',
  scholar:'오늘 배운 건 책의 여백에 적었다. 다음에 읽을 사람이 자기 답을 쓸 자리도 남겼다.',
  yokai:'어느새 여우도 내 발소리를 외웠다. 저 멀리 풀숲에서부터 꼬리가 흔들린다.',
  shadowArcher:'그림자가 길어지는 시간에 집을 향해 걸으면 내 그림자가 먼저 대문을 넘는다.',
  heavyArcher:'활을 내려놓고 나니 양손이 비었다. 돌아가는 길에 짐 두 개쯤은 더 들어 줄 수 있겠다.',
  mechanic:'낡은 방울 안에 작은 구슬을 넣었다. 첫걸음에 생각했던 바로 그 소리가 났다.',
  qigong:'긴 숨을 내쉬고 잠시 기다렸다. 산 너머에서 같은 박자로 파도가 밀려왔다.',
  wildcard:'카드 뒷면에 약속을 적어 뒀다. 아무리 섞어도 꼭 한 번은 손에 돌아올 테니까.',
  breaker:'건틀릿을 벗고 화분을 옮겼다. 힘을 얼마나 빼야 하는지가 제일 어려웠다.'
 };
 const jobNotes={
  warrior:['성문 앞에서 내 이름을 불러 주는 사람이 생겼다.','기사단에 보낼 편지 첫머리만 세 번 고쳤다. 네 번째엔 그냥 잘 지내냐고 썼다.','오늘은 검 대신 수레 손잡이에 먼저 손이 갔다.','순찰을 마친 동료의 몫까지 밤 두 알을 챙겼다.','발자국 옆에 돋아난 풀 한 포기 때문에 대열이 살짝 휘었다.'],
  mage:['메아리를 오래 붙잡아 둘 주문이 있었는데 오늘은 끝까지 울리게 놔뒀다.','아르카나의 아이들에게 이 잉크 놀이를 가르쳐 주고 싶다.','작은 수레 하나를 움직이는 데도 서로 다른 주문이 셋이나 나왔다.','장작 타는 소리에 맞춰 그때 못 채웠던 두 음을 찾았다.','눈을 녹이는 주문을 다 외우고 나서, 조용히 길을 돌아갔다.'],
  archer:['바람이 부는 쪽으로 고개를 돌리니 방울이 아주 작게 대답했다.','번진 얼룩을 표적으로 쓰려다 손이 멎었다. 그림이 점점 더 닮아 갔다.','발자국을 따라가다 수레 옆에서 작은 맨발 하나가 사라지는 걸 봤다. 무사히 올라탔나 보다.','솔바람 초소에서 늦은 교대를 기다리던 밤에도 이 냄새가 났다.','한동안 화살을 내려놓고 눈에 찍힌 작은 발가락 수를 세었다.'],
  fighter:['청운도의 파도 소리를 듣듯 잠시 두 발을 멈추고 들었다.','먹이 마를 때까지 손바닥을 펴고 종이를 받쳤다.','가파른 고개에서 내 등을 밀던 손을 기억한다. 이번엔 내가 밀었다.','두 손으로 잔을 쥐고 옆 사람에게 온기가 옮겨 가기를 기다렸다.','한 발 늦춰 디뎠다. 발밑에서 작은 줄기가 일어났다.']
 };

 const answered=a=>a.claimed===true&&(a.reply===0||a.reply===1);
 const replies=hero=>gardens.reduce((n,_,i)=>n+Number(answered(state(hero,i))),0);
 function pages(hero,c){
  const a=state(hero,c);if(!answered(a)||!recollections[c])return;
  const [name,open,,,replies]=recollections[c],text=c===5?craft[hero.secondJob]:jobNotes[hero.job]?.[c];
  return [{name,garden:true,lines:[LastLeaf.lines(open+'|'+replies[a.reply]),
   LastLeaf.lines('나 '+(text||gardens[c].note))]}];
 }
 function ending(hero){
  if(!gardens.every((_,i)=>answered(state(hero,i))))return '';
  return state(hero,5).reply===0?
   '엘 네 수첩을 펼치니 눌러 둔 잎이 여섯 장이나 나오네. 이 다음 얘기는 어디 있니?|나+여기 앉아서 들려 드리려고요. 저, 조금만 더 있다 가도 돼요?|엘 물이 끓으려면 한참 남았단다.':
   '나 아주머니, 맨 위에 챙겨 주신 거…… 이 빵이었군요.|엘 반은 길에서 만날 사람 몫이다. 기억하렴.|나+내일 그 사람에게 이 수첩도 보여 줄래요.';
 }
 async function listen(c,play){
  const hero=p,slot=activeCharacterSlot,map=p.map,s=book(p),a=state(p,c);
  if(!a.claimed||typeof play!=='function'||!window.LastLeaf||!Number.isInteger(slot)||slot<0){msg(gardens[c].note);return}
  const same=()=>started&&p===hero&&slot===activeCharacterSlot&&p.map===map&&p.hp>0&&book(hero)===s&&state(p,c)===a;
  const old=pages(hero,c)?.[0];
  if(old){await play([{type:'dialogue',lines:old.lines.flat()}],()=>{});return}
  const [title,open,prompt,options]=recollections[c];let reply,recorded;
  await play([{type:'dialogue',lines:LastLeaf.lines(open)},
   {type:'choice',title,prompt,options,image:LastLeaf.choices[c].image,select:i=>{reply=i}}],()=>{
   if(!same()||answered(a)||!(reply===0||reply===1))return;
   const next={...a,reply};
   if(write(c,next,false))recorded=next;
  });
  if(recorded&&started&&p===hero&&slot===activeCharacterSlot&&p.map===map&&p.hp>0&&book(hero)===s&&state(p,c)===recorded){
   const groups=pages(p,c)[0].lines;
   await play([{type:'dialogue',lines:groups[0].slice(LastLeaf.lines(open).length).concat(groups[1])}],()=>{});
  }
 }
 function talk(play){
  const m=MAPS[p.map];if(!m?.finale?.grove||!input())return false;
  const c=m.finale.chapter,r=gardens[c],a=state(p,c);
  if(near(treeX(c),GROUND,119)){
   if(a.claimed)void listen(c,play);
   else if(a.step!==3)msg('꽃에 차례로 손을 대세요. '+r.hint);
   else if(write(c,{step:3,claimed:true},true))window.leafSound?.play('questDone');
   return true;
  }
  const i=m.platforms.slice(0,3).findIndex(b=>near(b.x+b.w/2,b.y,112));
  if(i<0){msg(summary(p,m));return true}
  if(a.step===3){msg(summary(p,m));return true}
  const correct=Number(r.order[a.step])===i;
  const step=correct?a.step+1:0;
  if(write(c,{step,claimed:false},false)){
   if(correct)window.leafSound?.play('portal');
   if(!correct)msg('꽃이 다시 오므라들었어요. 첫 번째 꽃부터 다시 찾아보세요.');
   else if(step===3)msg('꽃이 모두 피었어요.');
  }
  return true;
 }
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 function label(g,x,y,text,color){
  g.save();g.font='bold 16px sans-serif';g.textAlign='center';g.textBaseline='middle';
  const half=Math.ceil(g.measureText(text).width*.5)+12;
  g.fillStyle='#15172bf2';g.fillRect(Math.round(x)-half,y-15,2*half,30);
  g.fillStyle=color;g.fillRect(Math.round(x)-half,y+14,2*half,2);g.fillText(text,Math.round(x),y);g.restore();
 }
 function bloom(g,x,y,t,color,on,size){
  const img=image('starflower/botany');
  if(!img?.naturalWidth)return;
  g.save();g.translate(Math.round(x),y);
  const h=size*.85;
  g.fillStyle='#234926';g.fillRect(-3,-h,6,h);
  g.fillStyle='#bfd448';g.fillRect(-1,-h,2,h);
  g.drawImage(img,104,2,112,78,-size*.65,-size*.68,size*1.3,size*.7);
  g.translate(0,-h);
  if(on){
   const radius=size*1.4,glow=g.createRadialGradient(0,0,0,0,0,radius);
   glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
   g.fillStyle=glow;g.fillRect(-radius,-radius,2*radius,2*radius);
   for(let i=0;i<9;i++){
    const a=t+i*2.4,d=size*(.7+.3*Math.cos(i*9+t*2));
    g.fillStyle=i%2?'#fffce2':color;
    g.fillRect(Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d),3,3);
   }
  }else g.globalAlpha=.72;
  g.rotate(.09*Math.sin(t*2+x));
  const s=on?size:size*.61;
  g.drawImage(img,2,2,96,94,-s/2,-s/2,s,s);g.restore();
 }
 function draw(g,t){
  const m=MAPS[p.map],f=m?.finale;
  if(!f||!book(p))return false;
  const c=f.chapter,r=gardens[c],a=state(p,c),gate=f.trail;
  if(reduced.matches)t=0;
  if(gate){
   const dx=Math.abs(gate.x-p.x),dy=Math.abs(gate.y-p.y),close=near(gate.x,gate.y);
   if(dx>W)return false;
   g.save();
   if(close||a.claimed||dy<70&&dx<236){
    g.globalAlpha=close?1:.72;SproutPortal.draw(g,gate.x,gate.y,114);g.globalAlpha=1;
    if(close)label(g,gate.x,gate.y-144,Story.control('dropThrough')+' · '+r.name,r.color);
   }else bloom(g,gate.x,gate.y,t,r.color,true,31);
   g.restore();return false;
  }
  if(!f.grove)return false;
  g.save();
  const img=image(tree(c));
  if(img?.naturalWidth){
   const h=[433,406,498,380,465,450][c],w=h*img.naturalWidth/img.naturalHeight;
   g.save();g.translate(treeX(c)+20,GROUND+5);if(c===0||c===5)g.scale(-1,1);
   g.drawImage(img,-w/2,-h,w,h);g.restore();
  }
  SproutPortal.draw(g,150,GROUND,139);
  label(g,150,GROUND-169,Story.control('dropThrough')+' · '+MAPS[Story.ids[f.host]].name,'#fff0bf');
  m.platforms.slice(0,3).forEach((b,i)=>{
   const x=b.x+b.w/2,on=r.order.slice(0,a.step).includes(String(i)),close=near(x,b.y,112);
   bloom(g,x,b.y,t,r.color,on,49);
   label(g,close?p.x+155:x,b.y-87,(close?Story.control('talk')+' · ':'')+r.words[i]+(on?' ✓':''),on?r.color:'#fff5d9');
  });
  const pick=near(treeX(c),GROUND,119);
  if(a.step===3&&!a.claimed&&!pick){
   const left=Story.camera.left(),px=Math.max(left+174,Math.min(left+W-210,p.x));
   label(g,px,100,(p.x>treeX(c)?'← ':'')+'큰 꽃 · 지상에서 '+Story.control('talk')+(p.x<treeX(c)?' →':''),r.color);
  }
  bloom(g,treeX(c),GROUND,t,r.color,a.step===3,84);
  label(g,treeX(c),GROUND-159,(pick?Story.control('talk')+' · ':'')+(a.claimed?answered(a)?'수첩 다시 읽기':'엘리나의 기억 듣기':a.step===3?r.token+' 채집':'잠든 꽃'),r.color);
  if(a.step<3){
   const left=Story.camera.left(),lit=r.order.slice(0,a.step);
   const remaining=m.platforms.slice(0,3).filter((b,i)=>!lit.includes(String(i)));
   const west=remaining.filter(b=>b.x+b.w/2<left+20).length;
   const east=remaining.filter(b=>b.x+b.w/2>left+W-20).length;
   const hint=Story.control('talk')+' · '+r.hint+'  '+a.step+' / 3';
   label(g,left+W/2,90,(west?'← 꽃 '+west+'   ':'')+hint+(east?'   꽃 '+east+' →':''),r.color);
  }
  g.restore();return true;
 }
 return Object.freeze({install,portal,talk,draw,summary,guide,pending,treeX,pages,ending,replies});
})();
