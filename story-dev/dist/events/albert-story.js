'use strict';
window.LeafFather=(()=>{
 const home='boriyeoul',wood='albert_branch',cape='shared_vampire_cape',old='side:shadow-cloak',B='barley_bruno',H='barley_howard',T='barley_betty';
 const ids=Array.from({length:7},(_,i)=>'side:albert-'+(i+1));
 const titles=['또 부서진 울타리','익숙한 매듭','20년 전의 어느 밤','달빛 아래의 그림자','밤마다 돌아오는 사람','이성을 잃은 흡혈귀','보고 있었다'];
 const labels=['숲갈기멧돼지','마을 서쪽 농장의 울타리 조사','하워드의 기억 듣기','베티가 주운 단추를 브루노에게 보여 주기','밤 농장과 숲에서 흔적 조사','알베르트의 폭주 저지','부자의 재회를 지켜보고 브루노와 대화'];
 const names={[B]:'농장주 브루노',[H]:'촌장 하워드',[T]:'목동 베티'};
 const area=()=>MAPS[p.map]?.storyId, index=id=>MAPS.findIndex(m=>m?.storyId===id);
 const journal=()=>p.story?.journal, entry=i=>journal()?.entries?.[ids[i]], step=()=>ids.findIndex((_,i)=>!entry(i)?.receipt&&!entry(i)?.labSkipped);
 const enabled=()=>!!p?.story&&!!p.job&&(!!entry(0)||p.level>=18&&LeafHarvest.unlocked());
 const who=i=>i===2?H:i===3&&!entry(3)?T:B;
 const xFor=id=>MAPS[p.map]?.npcs?.find(n=>(n.npcId||n.id)===id)?.x??({[B]:620,[T]:805,[H]:1840})[id];
 const doneOld=()=>!!(journal()?.entries?.[old]?.receipt||p.gear?.claimed?.[old]);
 const ownsCape=()=>doneOld()||!!entry(6)?.receipt||!!p.gear?.claimed?.[ids[6]];
 const cnt=(i,k=0)=>entry(i)?.counts?.[k]||0,total=i=>[30,3,1,1,5,1,1][i],ready=i=>cnt(i)>=total(i)&&(i!==0||cnt(0,1)>=10);
 const reward=i=>({xp:Math.round(xpToNextLevel(18)*[5,3,3,4,5,0,10][i]/100),coins:[150,100,0,150,0,0,500][i],items:i===6&&!ownsCape()?[cape]:[]});
 function quests(){
  if(!enabled())return [];
  const list=[];
  for(let i=0;i<7;i++){
   if(entry(i)?.labSkipped)continue;
   const e=entry(i),paid=!!e?.receipt,actor=who(i),status=paid?'completed':!e?'available':ready(i)?'ready':'active';
   const map=index(i===0&&status==='active'?'boarGlen':home);
   const objectives=[{kind:i===0?'kill':'inspect',label:i===3&&!e?'목동 베티에게 목격담 듣기':labels[i],monsterId:i===0?'maneBoar':undefined,count:cnt(i),total:total(i)}];
   if(!i)objectives.push({kind:'collect',label:'튼튼한 나뭇가지',itemId:wood,count:cnt(i,1),total:10});
   list.push({id:ids[i],type:'side',title:titles[i],level:18,npc:names[actor],npcId:actor,reportNpcId:i===3?B:actor,
    description:'돌아오지 않는 아버지 · '+(i+1)+'/7  '+['늙은 참나무 골짜기에서 멧돼지를 막고 나뭇가지를 주워 브루노에게 돌아가자.','풍차 양옆과 농장 동쪽 끝을 살펴보고 브루노에게 돌아가자.','촌장님께 알베르트 이야기를 듣자.',entry(3)?'브루노에게 황동 단추를 보여 주자.':'목동 베티를 찾아가자.','브루노와 대화해 밤을 기다리자. 나와도 단서는 남는다.','브루노에게 말을 걸어 숲으로 돌아갈 수 있다.','브루노에게 돌아가자.'][i],
    map,requestMap:index(home),targetMap:map,region:MAPS[map]?.name,targetNpcId:!i&&status==='active'?null:actor,objectives,status,claimed:paid,reward:e?.receipt||reward(i)});
   if(!paid)break;
  }return list;
 }
 function sync(){save();hud()}
 function begin(i){
  const j=journal();(j.entries??={})[ids[i]]??={counts:[0,0],found:[]};
  j.pins=[ids[i],...(j.pins||[]).filter(k=>k!==ids[i])].slice(0,3);
 }
 function finish(i,next=true){
  if(step()!==i||!entry(i)||!ready(i))return;
  const r=reward(i);
  if(r.items.length){
   const live=StoryLedger.session(p,activeCharacterSlot),row=live?.model.receive(cape);
   if(!row){msg('장비 가방 한 칸을 비우고 브루노에게 다시 말을 걸어 주세요.');return}
   (live.gear.claimed??={})[ids[i]]=true;window.LeafOptions?.acquired(row,'quest');
  }
  entry(i).receipt=r;
  if(i===6)(p.story.history??={}).albert=true;
  const j=journal();j.pins=(j.pins||[]).filter(id=>id!==ids[i]);
  const upcoming=step();
  if(next&&upcoming>=0&&upcoming!==3)begin(upcoming);
  p.coins=(p.coins||0)+r.coins;if(r.xp)gainXP(r.xp);sync();
  msg(titles[i]+' 완료'+(r.xp?' · '+r.xp+' EXP':'')+(r.coins?' · '+r.coins+' 코인':'')+(r.items.length?' · 밤의 흡혈귀 망토 획득':''));
 }
 const needed=id=>id===wood&&!!entry(0)&&step()===0&&cnt(0,1)<10;
 function hunt(m,rng){
  if(!entry(0)||step()!==0||m.monsterId!=='maneBoar'||area()!=='boarGlen')return;
  if(cnt(0)<30)entry(0).counts[0]++;
  if(needed(wood)&&rng()<.5)return wood;
 }
 function collect(id){if(!needed(id)||area()!=='boarGlen')return false;entry(0).counts[1]++;return true}
 function items(){
  const result=[],put=(id,name,count=1)=>result.push({id,name,count,sellable:false,usable:false});
  if(step()===0&&cnt(0,1))put(wood,'튼튼한 나뭇가지',cnt(0,1));
  if(step()===3&&entry(3))put('albert_button','낡은 황동 단추');
  if(cnt(4)>=4)put('albert_photo','빛바랜 가족사진');
  if(cnt(4)>=5)put('albert_diary','알베르트의 낡은 일기장');
  return result;
 }
 function say(id,lines,cb,confirmLabel){
  const owner=p,story=p.story,map=p.map,slot=activeCharacterSlot,i=step(),start=p.x;let settled=false;
  StoryDialogue.open({id:ids[i]||'albert-after',npc:names[id]||id,npcId:names[id]?id:undefined,alwaysShow:true,
   fieldLines:lines.map(line=>({line,expression:/어머니|떠났|아버지|죽|기다리/.test(line)?'sad':/매듭|울타리|단추/.test(line)?'serious':'neutral'})),confirmLabel},'field',()=>{
    if(settled)return;settled=true;
    if(p===owner&&p.story===story&&p.map===map&&activeCharacterSlot===slot&&p.hp>0&&Math.abs(p.x-start)<90&&step()===i)cb?.();
   });return true;
 }
 const fences=[205,493,1330],grave=1470;
 const near=x=>Math.abs(p.x-x)<72;
 function hasNpc(id){return enabled()&&area()===home&&id===who(step())}
 function speakAt(id){
  if(!hasNpc(id)||Math.abs(p.x-xFor(id))>88)return false;
  const i=step(),e=entry(i);
  switch(i){
   case 0:
    if(!e)return say(B,['아이고, 또야. 이젠 멧돼지 놈들이 울타리를 문처럼 드나든다니까.','@저쪽은 벌써 새 나무로 덧대셨네요.','뭐? 난 수확제에 낼 보리 고르느라 어젯밤부터 한 발짝도 못 나갔는데.','일단 늙은 참나무 골짜기 좀 다녀와 주겠나? 숲갈기멧돼지 서른 마리만 몰아내 주게.','녀석들 갈기에 걸린 튼튼한 나뭇가지도 열 개만 부탁해. 올가을엔 제대로 고쳐야지.'],()=>{begin(0);sync()},'의뢰 수락');
    if(!ready(0))return say(B,['숲갈기멧돼지 '+cnt(0)+'/30 · 튼튼한 나뭇가지 '+cnt(0,1)+'/10. 갈기에서 떨어진 가지도 주워 와 줘.']);
    return say(B,['이렇게 굵으면 겨울도 거뜬하겠어. 그런데 말이야……','내가 연장을 들고 서쪽으로 가 봤더니 벌써 고쳐져 있더군.','@누가 수확제를 앞두고 도와주셨나 봐요.','그러게. 인사라도 해야 할 텐데. 풍차 근처 두 군데랑 농장 동쪽 끝도 좀 봐 주겠나?'],()=>finish(0),'울타리 살펴보기');
   case 1:
    if(!ready(1))return say(B,['풍차 왼쪽과 오른쪽, 아이들이 노는 곳을 지나 동쪽 울타리까지 세 군데일세.']);
    return say(B,['@브루노 씨, 여기 묶인 끈 좀 보세요.','……잠깐. 거기, 그 매듭 좀 풀지 말아 보게.'],()=>run('knot'));
   case 2:return say(H,['알베르트라…… 브루노가 먼저 그 이름을 꺼내던가?','남의 밭 추수부터 거들고는 정작 제 밭은 달빛에 거두던 사람이었지.','그날 밤에도 말이야. 양들이 심하게 울었어.'],()=>run('past'));
   case 3:
    if(!e)return say(T,['그날 밤 양을 찾아 나갔는데, 누가 어린 양을 안고 우리 앞에 서 있었어요.','눈이 빨갰어요. 무서워서 소리도 못 냈는데…… 양이 놀랄까 봐 무릎까지 꿇고 내려놓더라고요.','@혹시 얼굴을 보셨어요?','아뇨. 망토가 울타리에 걸렸을 때 이게 떨어졌어요. 보리 이삭이 새겨진 단추예요.'],()=>{begin(3);sync();msg('낡은 황동 단추 획득 · 브루노에게 돌아가세요.')});
    return say(B,['이 흠집…… 내가 어릴 때 돌로 긁었어. 어머니가 아버지 옷에 손수 달아 주신 단추야.','살아 있었다고? 그럼 왜 한 번도 문을 안 두드렸어?!','어머니는 돌아가시기 사흘 전에도 문간에 앉아 계셨어. 벌써 삼 년이나 됐지.','그동안 나는 저 밭을 혼자 일궜어. 대체 이제 와서 뭘 어쩌겠다는 건가.','@……가족을 버린 사람이 왜 밤마다 농장을 지키러 올까?','@오늘 밤은 제가 남아 볼게요.'],()=>{entry(3).counts[0]=1;finish(3);if(step()===4)run('watch')},'밤까지 기다리기');
   case 4:case 5:case 6:
    if(i<6||!ready(6))return say(B,['……다시 그날 밤으로 돌아가 보겠나?'],()=>run(i===4?(e.watched?'search':'watch'):i===5?'forest':'reunion'),'이어가기');
    return say(B,['잘 왔네. 어젯밤엔 스무 해 만에 처음으로 대문 빗장을 걸었어.','아침에 보니 울타리가 한 군데 풀려 있더군. 그래서 내가 묶었지. 세 번 감고, 안쪽으로.','이 망토는 자네가 맡아 주게.','@하지만 아버지가 남기신 건데……','아버지가 남겨 주신 건 충분히 많거든.','저기 보이는 것 전부가 말이야.'],()=>finish(6),'의뢰 완료');
   default:{
    const worn=window.LeafFirstJob?.load(p)?.items?.cape?.id===cape&&!entry(6).seenCape;
    return say(B,[worn?'그 망토가 자네한테도 참 잘 어울리는구먼.':'요즘은 밤마다 문을 닫기 전에 한 번씩 인사를 해. 오늘도 잘 지냈다고.'],()=>{if(worn){entry(6).seenCape=true;sync()}});
   }
  }
 }
 function talk(){
  if(!enabled()||area()!==home)return false;
  if(step()===1){
   const e=entry(1),k=fences.findIndex((x,n)=>near(x)&&!e.found.includes(n));
   if(k>=0)return say(B,[['@새 널빤지다. 잘린 면에서 아직 나무 냄새가 나.','@발자국에 물이 고여 있어. 비가 그친 뒤에 왔나 봐.','@끈 끝이 안 보여. 세 바퀴나 감고 안쪽에 숨겨 놨네.'][k]],()=>{if(!e.found.includes(k))e.found.push(k);e.counts[0]=e.found.length;sync();msg('울타리 '+cnt(1)+'/3'+(ready(1)?' · 브루노에게 돌아가세요.':''))});
  }
  if(step()<0&&near(grave)){msg('사랑하는 아버지와 어머니께. 올해도 풍년입니다.');return true}
  return speakAt(who(step()));
 }
 function draw(g){
  if(!enabled()||area()!==home)return;
  const i=step(),id=who(i),x=xFor(id);
  if(i>=0&&!LeafHarvest.owns(id))Story.npcQuestMark(g,x,GROUND-144,!entry(i)?'sideOffer':ready(i)||i>=2?'report':'active');
  if(i===1)fences.forEach((x,k)=>{
   if(entry(1).found.includes(k))return;
   post(g,x,GROUND);
   Story.npcName(g,['서쪽 울타리','가운데 울타리','동쪽 울타리'][k]+' · '+Story.control('talk'),x,GROUND-80,undefined,'sideOffer');
  });
  if(i<0){stone(g,grave,GROUND);Story.npcName(g,'보리 이삭이 놓인 묘비 · '+Story.control('talk'),grave,GROUND-72)}
 }
 function post(g,x,y){
  g.save();g.translate(x,y);
  for(let a of [-26,23]){g.fillStyle='#49271f';g.fillRect(a,-58,13,58);g.fillStyle='#bd7140';g.fillRect(a+2,-56,8,54);g.fillStyle='#f5bb70';g.fillRect(a+2,-56,3,48)}
  for(let h of [-48,-25]){g.fillStyle='#482622';g.fillRect(-34,h,78,13);g.fillStyle='#e1a661';g.fillRect(-32,h+2,74,8)}
  for(let j=0;j<3;j++){g.fillStyle='#64341f';g.fillRect(19,-51+j*6,22,6);g.fillStyle='#ffda88';g.fillRect(20,-50+j*6,20,3)}
  g.fillStyle='#ffe6a5';g.fillRect(26,-44,5,17);g.fillRect(31,-30,6,4);g.restore();
 }
 function stone(g,x,y){g.save();g.translate(x,y);for(let a of [-16,16]){g.fillStyle='#464050';g.fillRect(a-15,-37,30,37);g.fillStyle='#b5ac9b';g.fillRect(a-13,-40,26,37);g.fillStyle='#746f69';g.fillRect(a-1,-33,3,21);g.fillRect(a-6,-26,14,3)}
 for(let j=0;j<8;j++){g.fillStyle='#ffd77b';g.fillRect(-12+j*3,-5-j*2,7,4)}g.restore()}

 // Shots use local seconds. Leaving a film resumes at its start, never past an unpaid objective.
 const films={
 knot:[
 [3,'','', 'knot'],[5,'브루노','세 번 감고, 끝은 안쪽으로 한 번 더. 비바람에도 풀리지 않게……','knot'],
 [4,'브루노','아버지가 가르쳐 주신 매듭이야.','knot'],[3,'모험가','아버지가요?'],
 [5,'브루노','그럴 리 없어. 그 사람은 이십 년 전에 나와 어머니를 버리고 떠났으니까.'],[4,'브루노','……하워드 촌장님이라면 아실지도 모르지.']],
 past:[
 [3,'','20년 전, 보리여울 마을','photo'],[4,'알베르트','잘 보거라. 세 번 감고, 마지막에는 안쪽으로.','tie'],
 [3,'브루노','아, 또 빠졌잖아!','scratch'],[4,'알베르트','한 번 묶었으면 끝까지 버텨야 하는 법이야.','pat'],
 [2,'','멀리서 양들이 일제히 울기 시작했다.','lamp'],[3,'알베르트','브루노, 어머니와 집 안에 있거라.','lamp'],
 [2,'브루노','저도 같이 갈게요!','reach'],[4,'알베르트','괜찮다. 금방 돌아오마.','away'],
 [3,'','뚝.','black'],[4,'하워드','이튿날 온 마을이 숲을 뒤졌지. 깨진 등불 하나가 전부였어.','black'],
 [4,'하워드','그런데 요 며칠 베티가 저 숲에서 누굴 봤다는구나.','black']],
 watch:[
 [3,'','보리여울 농장  ·  늦은 밤','lift'],[4,'','','carry'],[3,'','','fill'],[4,'','','tie'],
 [3,'','','lookBack'],[3,'???','많이 늙었구나.','lookBack'],[5,'???','내 기억 속에선 아직도 매듭 하나 제대로 묶지 못하던 녀석인데.','lookBack'],
 [2,'???','윽……!','pain'],[2,'','','run']],
 forest:[
 [3,'모험가','알베르트 씨…… 맞으시죠?','rest'],[4,'알베르트','거기서…… 멈춰. 더 오면 안 돼.','pain'],
 [4,'모험가','브루노 씨가 기다려요. 집에 가셔야죠.','lookBack'],[4,'알베르트','브루노…… 내 아들……','pain'],
 [2,'알베르트','도망쳐!!!','appear']],
 reunion:[
 [2,'','','down'],[2,'브루노','모험가 양반!!','rush'],[3,'','','kneel'],[4,'브루노','……아버지?','kneel'],
 [4,'알베르트','……브루노냐?'],[4,'브루노','이제 와서 제 이름을 부르면 어떡합니까!'],
 [4,'브루노','어머니가 매일 저녁 밥그릇을 몇 개 꺼내셨는지 아세요?'],
 [4,'브루노','셋이에요. 제가 하나를 도로 넣으면, 또 꺼내 놓으셨어요.'],[3,'알베르트','……알고 있다.'],
 [4,'브루노','알긴 뭘 알아요! 아버지가 거기 있었어요?!'],[4,'모험가','브루노 씨. 이 일기장을……','book'],
 [4,'','폭우가 쏟아지던 밤, 울타리에 새 밧줄이 묶였다.','rain'],[4,'','첫 수확 날, 마지막 포대가 헛간 안으로 옮겨졌다.','grain'],
 [4,'','눈이 무릎까지 쌓인 아침에도 문 앞엔 마른 장작이 있었다.','snow'],[4,'','어머니의 무덤에 놓인 보리 이삭 한 줌.','grave'],
 [4,'브루노','그럼 겨울마다 장작을 패 놓은 것도…… 지붕을 고친 것도?'],
 [4,'브루노','왜 한 번도 집에 안 들어오셨어요?'],[3,'알베르트','네가 무서워할까 봐.'],
 [4,'알베르트','아니…… 내가 너를 해칠까 봐 무서웠다.'],[3,'','나뭇잎 사이로 첫 햇살이 스며든다.','dawn'],
 [4,'알베르트','브루노. 농사는…… 잘되고 있느냐?','dawn'],[4,'브루노','밭이 그때보다 두 배나 넓어졌어요. 마을에서 제일 커요.','dawn'],
 [4,'브루노','이젠 사람들이 저한테 물어봐요. 어떻게 해야 보리가 잘 자라느냐고.','dawn'],
 [4,'브루노','울타리도…… 가르쳐 주신 대로 묶을 줄 알아요.','dawn'],[4,'브루노','저 이제 혼자서도 농사 잘 지어요.','pat'],
 [3,'알베르트','그래. 보고 있었다.','touch'],[3,'알베르트','매일 밤.','touch'],[3,'','','photo'],
 [4,'알베르트','이제야 안심이 되는구나. 잘 자라 주어서…… 고맙다.','farewell'],
 [4,'브루노','잠깐만요. 아직 할 말이 많이 남았는데……','sun'],[4,'알베르트','사랑한다. 내 아들.','sun'],
 [4,'브루노','저도…… 사랑해요.','sun'],[4,'','','cape'],[5,'모험가','옐레나 아주머니…… 나도, 한 번만 더 만날 수 있다면.','embers'],
 [3,'','며칠 후','black']]
 };
 const clues=[
 ['부러진 나뭇가지','가지가 숲 쪽으로 꺾여 있다. 잎에 아직 물방울이 맺혀 있다.'],
 ['망토 조각','울타리 못에 검붉은 천이 걸려 있다. 단추를 달았던 실밥이 풀려 있다.'],
 ['발톱 자국','나무껍질이 깊게 패였다. 누군가 제 손을 붙잡고 버텼던 것처럼.'],
 ['빛바랜 가족사진','올해도 우리 세 식구가 함께. 앞으로도 오래오래.'],
 ['낡은 일기장','20년 전 · 보리달 17일|숲에서 목을 물렸다. 동이 트자 손등이 타들어 간다.',
 '20년 전 · 보리달 18일|두 사람이 잠든 방 앞에 섰다. 문 너머 심장 뛰는 소리가 너무 선명했다. 도망쳤다.',
 '20년 전 · 보리달 19일|다시는 저 문을 넘지 말자. 내가 지켜야 할 사람들이니까.',
 '19년 전 · 수확제|아이가 혼자 첫 수확을 해냈다. 마지막 한 포대만 몰래 날랐다. 자랑스러워 잠이 오지 않는다.',
 '3년 전 · 첫눈|여보, 숲에서 당신이 떠나는 걸 지켜봤어. 미안해. 끝내 손 한 번 못 잡아 줬어.',
 '어젯밤|아이의 얼굴이 생각나지 않는다. 이름만은 잊지 말자. 브루노. 브루노. 브루노. 내 아들, 브루노.',
 '모험가|아버지는 떠난 게 아니었어. 단 한 번도…… 이곳을 떠난 적이 없었던 거야.']];
 const maps=[{id:'barleyFarmNight',name:'보리여울 농장 · 밤',art:'night',ground:571,sites:[412,925]},
  {id:'moonlitForest',name:'달빛이 머무는 숲',art:'forest',ground:572,sites:[254,503,761]}];
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 let current=null,loading;
 async function assets(){
  const art=await LeafAlbert.load();
  for(const k of ['night','forest','memory']){const img=new Image();img.src='assets/story/albert/'+k+'.webp';await img.decode();art[k]=img}
  return art;
 }
 // The only overlay is the film/investigation. Combat is a regular field with a single live mob.
 let arena;
 const active=b=>!!arena&&arena.mob===b&&arena.owner===p&&arena.slot===activeCharacterSlot&&arena.story===p.story&&arena.map===MAPS[p.map];
 function release(){
  if(!arena)return;
  arena.audio?.pause();arena=null;
 }
 function beginFight(art){
  if(step()!==5||!entry(5)||area()!==home||p.hp<=0)return;
  let map=MAPS.find(m=>m?.albertArena);
  if(!map){
   map={albertArena:true,storyId:maps[1].id,name:maps[1].name,range:'Lv.20',width:1280,height:720,skin:0,min:0,goal:0,xp:0,platforms:[],npcs:[],
    music:MAPS[p.map].music,localLinks:[{x:75,to:home,dir:1,arrival:xFor(B)}],
    leafField:{images:()=>[art.forest,art.boss],draw(g,left,w,t){
     g.drawImage(art.forest,0,0,1280,720);
     g.fillStyle='#fce782af';
     for(let j=0;j<33;j++)g.fillRect((j*177+t*9)%1280,290+(j*61)%234+Math.sin(t+j)*13,3,3);
     return true;
    }}};
   MAPS.push(map);
  }
  map.albertHome=p.map;
  arena={map,owner:p,slot:activeCharacterSlot,story:p.story,art};
  loadMap(MAPS.indexOf(map));
 }
 function enter(){
  if(!arena||arena.map!==MAPS[p.map]||arena.owner!==p||arena.slot!==activeCharacterSlot||arena.story!==p.story||step()!==5){
   loadMap(index(home));return;
  }
  arena.audio?.pause();
  const maxHP=LeafRoads.encounter(20,false,2).hp*12;
  const b=arena.mob=Object.assign(spawn(905,GROUND),{albert:true,storyMob:true,storyBoss:true,boss:true,monsterId:'albert',source:'albert',
   hp:maxHP,maxHP,level:20,name:'이성을 잃은 흡혈귀',xp:0,touch:0,dir:-1,action:'idle',age:0,next:0,phase:0,marks:[],target:440});
  mobs.length=0;mobs.push(b);
  Object.assign(p,{x:440,y:GROUND,vx:0,vy:0,dir:1});cam=0;
 }
 function cast(b,action){
  b.action=action;b.age=0;b.marks=[];b.target=p.x;b.from=b.x;b.dir=Math.sign(p.x-b.x)||-1;
  arena.audio?.pause();arena.audio=LeafAlbert.sound(action,typeof leafSound!=='undefined'?(leafSound.storyEffectsVolume?.()??1)*.72:.72);
 }
 function protectedPhase(b){
  return !active(b)||b.action==='collapse'||b.action==='humanity'||(b.action==='bats'&&b.age>=.47&&b.age<.99);
 }
 // Apply the floor after equipment and critical multipliers, before life steal and damage numbers.
 function limitHit(b,amount){
  if(protectedPhase(b)||!(amount>0))return 0;
  const floor=Math.ceil(b.maxHP*[.5,.2,.05][b.phase]);
  if(amount<b.hp-floor)return amount;
  b.phase++;cast(b,b.phase===3?'collapse':'humanity');
  return b.hp-floor;
 }
 function strike(b,dt){
  if(!active(b)||p.hp<=0)return false;
  const a=b.action;b.age+=dt;
  if(a==='collapse'){
   if(b.age>=1.14&&step()===5){
    entry(5).counts[0]=1;finish(5);
    const village=arena.map.albertHome;
    release();loadMap(village);p.x=xFor(B);cam=cameraForPlayer();if(step()===6)run('reunion');
   }
   return false;
  }
  if(a==='humanity'){if(b.age>=3)cast(b,'idle');return false}
  if(a==='idle'){
   b.dir=Math.sign(p.x-b.x)||1;
   if(Math.abs(b.x-p.x)>112)b.x+=b.dir*dt*165;
   if(b.age>=1.15)cast(b,['claw','bats','drain'][b.next++%3]);
   return false;
  }
  if(a==='bats'){
   b.x=b.from+(clamp(b.target-b.dir*95,73,1207)-b.from)*clamp((b.age-.47)/.52);
   if(b.age>=.99)b.dir=Math.sign(b.target-b.x)||1;
  }
  for(const at of LeafAlbert.impacts[a]){
   if(b.age<at||b.marks.includes(at))continue;
   b.marks.push(at);
   const dx=(p.x-b.x)*b.dir;
   if(immune>0||GROUND-p.y>86||!(a==='drain'?Math.abs(p.x-b.target)<=103:dx>=-15&&dx<=(a==='claw'?197:176)))continue;
   b.touch=a==='claw'?31:a==='bats'?46:17;
   return true;
  }
  if(b.age>=LeafAlbert.clips.boss[a].seconds)cast(b,'idle');
  return false;
 }
 function drawBoss(g,b){
  if(!active(b))return;
  g.save();
  LeafAlbert.draw(g,arena.art,'boss',b.action,b.age,b.x,GROUND,b.dir,b.target);
  if(b.action==='claw'||b.action==='bats'&&b.age>.99){
   g.fillStyle='#ff475bcc';g.fillRect(b.x-15*b.dir,GROUND-7,(b.action==='claw'?212:191)*b.dir,6);
  }
  g.restore();
 }
 function bar(g){
  const b=arena?.mob;if(!b||!active(b))return;
  g.save();
  function label(str,y,n,c){
   g.font='bold '+n+'px "Malgun Gothic",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#0c1023';g.strokeText(str,640,y);g.fillStyle=c;g.fillText(str,640,y);
  }
  // Leave the top menu and development badge unobstructed.
  g.translate(0,40);
  label('Lv.20  이성을 잃은 흡혈귀',69,24,'#ffddd5');label('잊혀지지 않는 이름',94,17,'#fff6df');
  g.fillStyle='#1b1023';g.fillRect(334,104,612,19);g.fillStyle='#d43555';g.fillRect(337,107,606*b.hp/b.maxHP,13);
  if(b.action==='humanity')label(b.phase===1?'안 돼…… 사람을…… 해쳐서는……':'브루노…… 도망쳐……',185,27,'#ffd08d');
  g.restore();
 }
 const combat=Object.freeze({enter,release,protectedPhase,limitHit,strike,drawBoss,bar});
 async function run(start){
  if(current)return;
  const owner=p,story=p.story,slot=activeCharacterSlot,loc=p.map;
  const valid=()=>owner===p&&slot===activeCharacterSlot&&story===p.story&&p.map===loc&&p.hp>0;
  const c=document.createElement('canvas');c.width=1280;c.height=720;
  c.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;z-index:2147483646;background:#060a16';
  (document.fullscreenElement||document.body).appendChild(c);
  const g=c.getContext('2d'),held=new Set(),s=current={mode:'loading',x:180,dir:1,zone:0,jump:0,vy:0,dist:0,t:0,inv:0,hurt:0,a:0};
  Story.paused=true;clearHeldInputs();
  const clear=()=>held.clear();
  function exit(){
   if(current!==s)return;
   current=null;for(const cue of s.cues||[])cue.stop();s.restore?.();s.audio?.pause();c.remove();window.removeEventListener('keydown',input,true);window.removeEventListener('keyup',input,true);window.removeEventListener('blur',clear);
   Story.paused=false;clearHeldInputs();document.getElementById('world')?.focus({preventScroll:true});
  }
  function film(id){s.walk=false;s.jump=s.vy=s.hurt=s.inv=0;s.mode=id;s.a=0;s.n=0;s.audio?.pause();clear()}
  function roam(zone,x){s.mode='search';s.zone=zone;s.x=x;s.jump=s.vy=0;clear()}
  function endFilm(){
   const a=s.mode;
   if(a==='watch'){entry(4).watched=true;sync();return roam(0,166)}
   if(a==='forest'){exit();beginFight(s.art);return}
   if(a==='knot')finish(1);
   if(a==='past'){entry(2).counts[0]=1;finish(2,false)}
   if(a==='reunion'){entry(6).counts[0]=1;sync()}
   exit();
  }
  function advance(){
   s.a=0;
   if(++s.n>=films[s.mode].length)return endFilm();
   const tag=films[s.mode][s.n][3];
   if(tag==='appear'||tag==='pain'&&s.mode==='watch'){
    s.audio?.pause();s.audio=LeafAlbert.sound(tag==='appear'?'bats':'humanity',typeof leafSound==='undefined'?.5:(leafSound.storyEffectsVolume?.()??1)*.5);
   }
   if(s.mode==='past'&&s.n===8&&typeof leafSound!=='undefined'){
    const bus=leafSound.storyBus?.();if(!bus)return;
    const ac=bus.ac,at=ac.currentTime;
    for(const [offset,hz,tail,amp] of [[0,1200,.038,.08],[.05,486,.064,.07],[.49,92,1.15,.21],[.52,96,1.23,.15]]){
     const osc=ac.createOscillator(),env=ac.createGain(),t=at+offset;
     osc.type=offset<.4?'triangle':'sawtooth';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*.38,t+tail);
     env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp,t+tail*.12);env.gain.exponentialRampToValueAtTime(.0001,t+tail);
     osc.connect(env);env.connect(bus.out);osc.start(t);osc.stop(t+tail);(s.cues??=[]).push(osc);
    }
   }
  }
  function use(){
   const k=cnt(4),pos=maps[s.zone].sites[k-2*s.zone];
   if(Math.abs(s.x-pos)<80){s.mode='read';s.page=1;clear();return}
   if(s.x<130)return s.zone?roam(0,1110):exit();
   if(!s.zone&&s.x>1150)return roam(1,162);
   if(s.zone&&s.x>976&&k===5){s.zone=1;film('forest')}
  }
  function read(){
   if(++s.page<clues[cnt(4)].length)return;
   entry(4).counts[0]++;s.mode='search';
   if(cnt(4)===5)finish(4);else sync();
  }
  function input(e){
   if(e.code==='F11')return;
   e.preventDefault();e.stopImmediatePropagation();
   const k=e.code;
   if(e.type==='keyup'){held.delete(k);return}
   if(e.repeat||!valid())return;
   held.add(k);
   if(k==='Escape')return exit();
   if(s.mode==='loading')return;
   const yes=k==='Space'||k==='Enter'||k===bindings.talk;
   if(films[s.mode]){if(k==='Enter')endFilm();else if(yes)advance();return}
   if(s.mode==='read'){if(yes)read();return}
   if(s.mode==='search'&&(yes||k==='ArrowUp')){use();return}
   if((k==='KeyC'||k===bindings.jump||k==='Space')&&s.jump===0)s.vy=650;
   if(k==='ShiftLeft'&&s.inv<=-.8)s.inv=.32;
  }
  window.addEventListener('keydown',input,true);window.addEventListener('keyup',input,true);window.addEventListener('blur',clear);
  function update(dt){
   s.t+=dt;s.a+=dt;
   if(films[s.mode]){if(s.a>=films[s.mode][s.n][0])advance();return}
   if(s.mode!=='search')return;
   s.inv-=dt;s.hurt-=dt;
   const move=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
   if(move)s.dir=move;
   const x=s.x;s.x=clamp(x+dt*(s.inv>0?s.dir*516:move*240),45,1235);
   s.walk=x!==s.x;s.dist+=Math.abs(s.x-x);
   s.vy-=dt*1550;s.jump=Math.max(0,s.jump+dt*s.vy);if(!s.jump)s.vy=0;
  }
  let last=performance.now();
  function frame(now){
   if(current!==s)return;
   if(!valid())return exit();
   try{
    const dt=document.hidden||window.leafLoading?0:clamp((now-last)/1000,0,.05);last=now;
    update(dt);if(current!==s)return;paint(g,s);requestAnimationFrame(frame);
   }catch(error){exit();console.error(error);msg('장면이 중단됐어요. 브루노 또는 의뢰인에게 다시 말을 걸어 주세요.')}
  }
  try{
   g.fillStyle='#ffecba';g.font='22px sans-serif';g.fillText('달빛 아래에서……',540,350);
   s.art=await(loading??=assets());if(current!==s)return;
   s.outfit=window.LeafFieldOutfit?.scene?.()??window.LeafFieldPreview?.sync?.(true);
   await s.outfit?.ready;if(current!==s)return;
   const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
   if(bus){const gain=bus.music.gain,old=gain.value;
    gain.setTargetAtTime(0,bus.ac.currentTime,.12);
    s.restore=()=>gain.setTargetAtTime(old,bus.ac.currentTime,.28);
   }
   if(start==='search')roam(cnt(4)>=2?1:0,162);else film(start);
   last=performance.now();requestAnimationFrame(frame);
  }catch(error){loading=null;exit();console.error(error);msg('밤 장면을 불러오지 못했어요. 다시 말을 걸어 주세요.')}
 }

 function paint(g,s){
  const mode=s.mode,f=films[mode]?.[s.n],tag=f?.[3],u=f?s.a/f[0]:0,t=s.t;
  const zone=f?Number((mode==='forest'||mode==='reunion')&&!['rain','grain','snow','grave'].includes(tag)):s.zone;
  const map=maps[zone],y=map.ground;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function label(str,x,y,n=22,c='#fff6df',max=1190){
   g.font='bold '+n+'px "Malgun Gothic",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#0c1023';g.strokeText(str,x,y,max);g.fillStyle=c;g.fillText(str,x,y,max);
  }
  const actor=(role,action,x,dir=1,age=s.a,aim)=>LeafAlbert.draw(g,s.art,role,action,age,x,y,dir,aim);
  const bruno=(x,dir=-1,act='idle')=>LeafGateCast.draw(g,B,x,y,t,dir,act);
  function player(x,dir=1){
   const motion=StoryEvents.travelPose(s.dist,s.walk,t*1000);
   const old=[p.dir,p.vy,p.vx];g.save();
   try{
    p.dir=dir;p.vy=-s.vy;p.vx=s.walk?dir*240:0;
    if(s.hurt>0||s.inv>0)g.globalAlpha=.55;
    if(s.jump>0||!s.outfit?.draw?.(g,motion,x,y-s.jump,.85,dir))hero(g,x,y-s.jump,.85,s.walk?motion.cycle*6.283+.001:0,null);
   }finally{[p.dir,p.vy,p.vx]=old;g.restore()}
  }
  function panel(i){
   rect(0,0,1280,720,'#080818df');const w=360+15*u;
   g.drawImage(s.art.memory,i*512+3,0,506,1024,640-w/2,0,w,w*2.02);
  }
  g.save();g.drawImage(s.art[map.art],0,0,1280,720);
  for(let j=0;j<33;j++)rect((j*177+t*9)%1280,290+(j*61)%234+Math.sin(t+j)*13,3,3,'#fce782af');
  if(f){
   if(tag==='black'||tag==='embers')rect(0,0,1280,720,'#070913');
   else if(['photo','touch','sun'].includes(tag))panel(['photo','touch','sun'].indexOf(tag));
   else if(mode==='knot'){
    bruno(715);post(g,608,y);
    if(tag==='knot'){rect(0,0,1280,720,'#0b0c1fcc');g.save();g.translate(620,523);g.scale(5+u,5+u);post(g,0,0);g.restore()}
   }else if(mode==='past'){
    actor('son',tag==='tie'?'tie':tag==='scratch'?'scratch':tag==='reach'||tag==='away'?'reach':'idle',575);
    actor('father',({tie:'tie',scratch:'smile',pat:'pat',lamp:'lantern',reach:'lantern',away:'lanternWalk'})[tag],tag==='away'?668+430*u:659,tag==='away'?1:-1);
    rect(0,0,1280,720,'#efbc6d20');
   }else if(mode==='watch'){
    player(143);
    actor('vampire',tag,tag==='lift'?413:tag==='carry'?413+361*u:tag==='run'?774+604*u:774,tag==='lookBack'?-1:1);
    if(s.n>=3)post(g,823,y);
   }else if(mode==='forest'){
    player(440);
    if(tag==='appear'){g.translate(Math.sin(t*76)*5,0);actor('boss','appear',896,-1)}
    else actor('vampire',tag,896,-1);
   }else if(tag==='grave'){stone(g,610,y);actor('vampire','kneel',704,-1)}
   else if(['rain','grain','snow'].includes(tag)){
    actor('vampire',tag==='rain'?'tie':'carry',tag==='rain'?770:870-u*445,-1);
    if(tag==='rain')post(g,720,y);
    if(tag!=='grain')for(let i=0;i<216;i++)rect((i*143-t*45+9000)%1280,(i*87+t*(tag==='rain'?710:85))%720,3,tag==='rain'?17:4,'#ddecff99');
   }else if(tag==='cape'){
    bruno(626,1);g.fillStyle='#57182d';g.beginPath();for(const [x,h]of [[669,0],[693,-19],[713,-13],[746,-5],[765,0]])g.lineTo(x,y+h);g.fill();rect(698,y-16,8,7,'#ffce74');
   }else{
    player(405);
    if(tag==='down'||tag==='rush')actor('boss','down',751,-1);
    else actor('vampire',tag==='kneel'||tag==='pat'||tag==='farewell'?tag:'rest',743,-1);
    if(tag!=='down')bruno(tag==='rush'?33+617*u:650,1,tag==='rush'?'run':'idle');
    if(tag==='book'){rect(659,y-71,27,21,'#713728');rect(662,y-68,21,16,'#e9ca8d')}
    if(tag==='dawn'||tag==='pat'||tag==='farewell')rect(0,0,1280,720,'#ffbb5a44');
   }
   if(mode==='forest'&&tag==='appear'){rect(0,0,1280,720,'rgba(210,12,44,'+(.32*(1-u))+')')}
   if(mode==='reunion'&&['dawn','farewell','pat','cape'].includes(tag)){
    const light=g.createRadialGradient(944,135,12,944,135,816);
    light.addColorStop(0,'#fff9cbed');light.addColorStop(.36,'#ffaf5e97');light.addColorStop(1,'#f66e3800');
    rect(0,0,1280,720,light);
   }
   if(tag==='farewell'||tag==='embers'||tag==='cape')for(let i=0;i<144;i++)rect(735+Math.sin(i*6.8+t)*((i*23)%400),562-(i*97+t*70)%540,3+i%3,4,'#ffbe57bf');
   rect(0,0,1280,53,'#040913df');rect(0,595,1280,125,'#040913eb');
   label('돌아오지 않는 아버지',151,34,17,'#ffe1a3');label('Space  다음     Enter  장면 건너뛰기     Esc  나가기',1012,34,16);
   if(f[1])label(f[1],640,632,21,'#f7d38a');label(f[2],640,678,24);
  }else{
   const k=cnt(4),site=map.sites[k-zone*2];
   if(mode==='search'||mode==='read'){
    const portal=(x,title)=>{SproutPortal.draw(g,x,y);label(title,x===75?127:1154,y-157,18)};
    portal(75,zone?'밤 농장':'마을로');
    if(!zone)portal(1205,'달빛이 머무는 숲');
    if(site){
     g.save();g.translate(site,y-16);g.rotate(-.24);
     if(k===0||k===2){for(let j=0;j<3;j++)rect(-12+j*8,-24,4,33,k?'#ffe9a3':'#94502f')}
     else{rect(-16,-17,32,25,['','#9e2046','','#eed29d','#823f26'][k]);if(k===3)g.drawImage(s.art.memory,0,120,510,735,-14,-16,28,22);if(k===4)rect(-12,-16,3,24,'#f5d07a')}
     g.restore();label('✦',site,y-46+Math.sin(t*4)*4,29,'#ffe07b');label(clues[k][0],site,y-156,18);
    }else if(k===5&&zone){actor('vampire','rest',1090,-1,t);label('알베르트 · Space',1090,y-153,18)}
    rect(20,20,378,81,'#071c28da');label(map.name,209,48,19,'#ffda86');
    label('단서 '+k+'/5   '+(site?clues[k][0]:zone?(k===5?'오른쪽의 알베르트에게 접근':'← 농장으로 돌아가기'):'오른쪽 숲으로 →'),209,82,17);
    rect(32,109,349,7,'#102935');for(const x of zone?[75]:[75,1205])rect(32+x*.27,105,6,14,'#5dfcd5');
    if(site)rect(32+site*.27,105,6,14,'#ffd558');rect(32+s.x*.27,106,7,12,'white');
    label('← → 이동     Space 조사 · 이동     Esc 마을로',640,680,19);
   }
   player(s.x,s.dir);
   if(mode==='read'){
    if(k===3)panel(0);
    const parts=clues[k][s.page].split('|');
    rect(51,501,1178,182,'#071222f5');label(parts.length>1?parts[0]:clues[k][0],640,548,23,'#f5cf80');
    label(parts.at(-1),640,607,22,'#fff5df',1100);label(s.page+' / '+(clues[k].length-1)+'    Space  다음',640,655,16);
   }
  }
  g.restore();
 }
 let twig;
 function art(){
  if(!twig){twig=document.createElement('canvas');twig.width=twig.height=32;const g=twig.getContext('2d');
   for(let i=0;i<23;i++){g.fillStyle='#5b3320';g.fillRect(3+i,25-i,5,5);g.fillStyle='#eda958';g.fillRect(4+i,26-i,2,2)}
   g.fillStyle='#77a640';g.fillRect(11,6,5,10);g.fillRect(19,15,9,5)}
  return twig;
 }
 // The developer catalogue reads the same ids and locations as live play.
 function debugStages(){
  return ids.map((id,i)=>({id,i,title:titles[i],level:18,home,field:i===0?'boarGlen':home,
   sites:i===1?fences.slice():undefined,need:total(i),npcId:i===2?H:i===3?T:B}));
 }
 function debugResume(i){
  if(current||!enabled()||area()!==home||i!==step()||!entry(i)||p.hp<=0)return false;
  const key=i===4?(entry(4).watched?'search':'watch'):i===5?'forest':i===6&&!ready(6)?'reunion':null;
  if(!key)return false;
  void run(key);return true;
 }
 return Object.freeze({debugStages,debugResume,combat,hasNpc,speakAt,quests,draw,talk,collect,items,needed,hunt,ownsCape,maps,art,nameOf:id=>id===wood?'튼튼한 나뭇가지':undefined});
})();
