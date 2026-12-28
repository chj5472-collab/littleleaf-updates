'use strict';
window.LeafHarvestErrands=(()=>{
 const town='boriyeoul',hill='windmillHill',dark='ash_shadow',cape='shared_vampire_cape';
 const sheep=[['barleyWaves',.24],['barleyWaves',.72],[hill,.215],[hill,.755],['brookwoodTrail',.55]];
 const crumbs=[.12,.33,.50,.65,.89].map(f=>[hill,f]);
 const defs=[
  {id:'side:lost-sheep',title:'도망친 양들을 찾아서',npcId:'barley_betty',npc:'목동 베티',home:town,x:805,level:15,
   sites:sheep,label:'양 돌려보내기',total:5,
   intro:['하나, 둘, 셋…… 가만있어 봐. 너 아까 센 애잖아!','@제가 이쪽에 서 있을게요. 한 마리씩 지나가게 하면 세기 편하겠죠?',
    '고맙습니다. ……역시 다섯 마리가 모자라요. 분명 빗장을 걸어 뒀는데.','@여기 빗장에 하얀 양털이 잔뜩 끼어 있네요.',
    '막내 짓이에요! 제가 문 여는 걸 유심히 보더니 코로 빗장을 밀어 올리는 법까지 배웠나 봐요.',
    '@남은 양들은 제가 보기에도 이 문에 관심이 많아 보이는데요.','그러니까요. 제가 자리를 비웠다간 돌아올 때 한 마리도 안 남겠어요. 대신 다섯 마리만 찾아 주실래요?',
    '황금물결 보리밭과 풍차 언덕에 두 마리씩, 여울목 숲길에 한 마리가 보였대요. 가까이 가서 불러 주면 집으로 돌아올 거예요.'],
   reportLines:['하나, 둘, 셋, 넷…… 다섯! 모두 무사히 돌아왔어요!','@막내가 누군지 알 것 같아요. 벌써 빗장에 코를 대고 있는 저 녀석이죠?',
    '맞아요. 이번엔 아무리 밀어 봐도 소용없을걸요. 끈으로 한 번 더 묶어 뒀거든요.',
    '@……끈 끝을 물고 당기는데요?','어머, 얘 좀 봐! 기사님, 정말 고맙습니다. 전 매듭부터 바꿔야겠어요!'],
   offer:['분명 빗장을 걸었는데…… 양이 다섯 마리나 없어졌어요. 풀밭에 양털만 한 움큼 남겨 놓고요.',
    '보리밭이랑 풍차 언덕에 두 마리씩, 여울목 숲길에 한 마리가 보였대요. 가까이 가서 불러 주면 집으로 돌아올 거예요.'],
   thanks:'하나, 둘, 셋, 넷…… 다섯! 아휴, 저 막내 좀 봐요. 집에 오자마자 또 빗장부터 건드리잖아요!'},
  // Retain the original save key, including completed reward receipts.
  {id:'side:mill-repair',title:'밀가루 도둑의 정체',npcId:'barley_emil',npc:'풍차지기 에밀',home:town,x:380,level:17,
   sites:crumbs,label:'빵 부스러기 조사',total:5,
   intro:['기사님, 혹시 제 앞치마 뒤에 뭐가 붙어 있나요?',
    '@잠깐만요. 여기 하얀 발자국 두 개가 찍혀 있네요. 아주 작은데요?',
    '역시……! 요 며칠 제가 풍차를 돌리는 사이에 자꾸 간식이 사라져요.',
    '@그래서 오늘은 앞치마 뒤에 숨기셨어요?',
    '네. 안쪽 주머니에 빵을 넣고 끈까지 꽉 묶었거든요. 그런데 점심때 풀어 보니까……',
    '@……비어 있었어요?',
    '딱딱한 끄트머리만 남겨 놨어요. 저도 거긴 안 먹는데.',
    '풍차 언덕 입구에 빵 부스러기가 떨어져 있던데, 누가 가져갔는지 좀 알아봐 주실래요?',
    '@제가 흔적을 따라가 볼게요. 발이 이만하면 멀리 가진 못했을 거예요.'],
   offer:['에밀의 간식이 자꾸 사라진다.','풍차 언덕 왼쪽부터 빵 부스러기 다섯 곳을 차례로 조사하고 에밀에게 돌아가기.'],
   reportLines:['기사님, 뒤에 저 꼬리…… 혹시 저 애가 제 빵을 가져갔어요?',
    '@네. 풍차 언덕에서 만났는데 제 뒤만 졸졸 따라오네요. 코끝에 밀가루 묻은 것 좀 보세요.',
    '아니, 너! 내가 오늘 아침부터 얼마나 배가……',
    '@……에밀 씨? 왜 갑자기 빵을 꺼내세요?',
    '저렇게 두 손을 모으고 쳐다보는데 어떻게 혼을 내요. 자, 반씩 먹자.',
    '@그런데 에밀 씨 몫엔 딱딱한 끄트머리만 남았는데요?',
    '……이상하네요. 분명 제가 직접 나눴는데.',
    '내일부턴 빵을 두 개씩 싸 와야겠어요. 너도 이젠 주머니 뒤지지 말고 정문으로 와. 알았지?']},
  {id:'side:shadow-cloak',title:'어둠을 머금은 망토',npcId:'gara',npc:'퇴역병 가람',home:'ashgate',x:2030,level:20,
   label:'어둠의 기운',total:30,
   offer:['이 낡은 망토 말인가? 내가 관문을 지킬 적에 입던 거지. 밤이 깊어질수록 옷감이 오히려 단단해지곤 했어.',
    '잿빛 관문의 일반 몬스터가 떨어뜨리는 어둠의 기운을 서른 개 모아 오게. 그 기운으로 올을 다시 엮어 자네에게 주겠네.'],
   thanks:'한 올 한 올 검붉은 빛이 도는군. 됐다. 이제 이 망토는 자네 거야. 어두운 길을 지날 때 등 뒤를 지켜 줄 걸세.'}
 ];
 const [flock,trail,cloak]=defs;
 defs.push({id:'side:boar-glen',home:town,field:'boarGlen',monster:'maneBoar',level:19,
  title:'보리 자루를 지켜라',npcId:'barley_bruno',npc:'농장주 브루노',x:620,
  label:'숲갈기멧돼지 토벌',total:50,
  intro:['이상하군. 포대에 구멍이 나긴 했는데, 어째 죄다 같은 높이에 두 개씩이야.','@구멍 사이가 제 손 한 뼘은 되겠는데요. 쥐가 낸 자국치곤 너무 커요.',
    '늙은 참나무 골짜기를 지나는데 수레가 옆으로 덜컹하더군. 뒤를 보니 길에 보리가 두 줄로 쏟아지고 있더라고.',
    '@수레 옆판에도 길게 긁힌 자국이 있어요. 이 틈에 낀 뻣뻣한 털은……',
    '숲갈기멧돼지야! 수레 밑에서 엄니로 자루를 들이받은 게로군.',
    '다음 수레도 그 길을 지나야 하는데, 여기서 기워 봤자 또 찢어지겠어.','@그럼 다음 수레가 출발하기 전에 제가 먼저 골짜기로 가 볼게요.',
    '고맙네. 늙은 참나무 골짜기에서 숲갈기멧돼지 50마리를 잡고 내게 돌아와 주게.'],
   reportLines:['마침 다음 수레가 들어왔어. 자, 저 뒤쪽 좀 보게!','@포대도 멀쩡하고, 수레 바닥에도 보리 한 톨 없네요.',
    '이번엔 골짜기를 지날 때도 덜컹 한 번 안 했다더군. 덕분에 한시름 놨어.',
    '이제 이 바늘도 좀 쉬게 해 줘야지. 오늘 나보다 일을 더 많이 했거든!'],
   offer:['골짜기에서 수레가 한 번 흔들리더니 보리가 줄줄 새더군. 멧돼지 녀석들이 엄니로 자루를 다 찢어 놨어.',
   '늙은 참나무 골짜기에서 숲갈기멧돼지 50마리를 잡고 내게 돌아와 줘.'],
  thanks:'자네가 다녀간 뒤로는 보리 한 톨 안 흘리고 돌아왔어. 이제야 수확한 보리를 안심하고 실어 나르겠군!'});
 // Only grandfather already accepted hunts if the save is past the new story step.
 // Earlier saves transfer the counter at main quest acceptance instead.
 const retired=[
  {monster:'ram',field:'ag_road',level:17,title:'구겨진 배달 쪽지',npcId:'pio',npc:'종이장이 피오',x:2360,
   label:'쇠머리산양 토벌',offer:['배달 수레에 뿔 자국이 선명하죠? 덕분에 편지가 죄다 구겨졌어요.',
    '수레바퀴 고개에서 쇠머리산양 50마리를 잡고 제게 돌아와 주세요.'],
   thanks:'수레가 무사히 들어왔네요! 이번엔 모서리 하나 접힌 편지가 없어요.'},
  {monster:'beak',field:'ag_roost',level:18,title:'까마귀가 물어 간 신호기',npcId:'lin',npc:'신호수 린',x:1660,
   label:'투구까마귀 토벌',offer:['깃발을 올리기만 하면 녀석들이 천을 뜯어 가요. 이대로는 구조 신호를 보낼 수 없어요.',
    '까마귀 망루에서 투구까마귀 50마리를 잡고 제게 보고해 주세요.'],
   thanks:'저기 보이세요? 건너편 망루에서 답신이 왔어요. 드디어 신호가 닿았어요!'},
  {monster:'rust',field:'ag_wall',level:18,title:'주인 잃은 창',npcId:'edda',npc:'성문대장 에다',x:1350,
   label:'녹슨 창병 토벌',offer:['순찰대가 성벽을 따라 올라가다 창병들에게 포위됐어. 퇴로부터 열어야 해.',
    '비탈 성벽에서 녹슨 창병 50마리를 처치하고 내게 보고해 줘.'],
   thanks:'마지막 순찰병까지 성문을 통과했다. 자네가 길을 열어 준 덕분이야.'},
  {monster:'hound',field:'ag_kennel',level:19,title:'잿더미 속의 발자국',npcId:'otto',npc:'기관사 오토',x:990,
   label:'잿더미 사냥개 토벌',offer:['마구간에 예비 밧줄이 남아 있어. 그런데 사냥개들이 입구를 지키고 있어서 다들 빈손으로 돌아왔지.',
    '잿불 마구간에서 잿더미 사냥개 50마리를 잡고 나한테 알려 줘.'],
   thanks:'이제 밧줄을 가져올 수 있겠어. 다음엔 권양기가 멈추기 전에 갈아 두지.'}
 ];
 for(const [i,d] of retired.entries())defs.push({...d,id:'side:ashgate-'+d.monster,home:'ashgate',total:50,legacy:24+i});
 const area=()=>MAPS[p.map]?.storyId;
 const gateField=()=>window.LeafHarvestMaps?.gateFields.includes(area());
 const index=id=>Story.ids[id]??MAPS.findIndex(m=>m?.storyId===id);
 const entry=d=>p.story?.journal?.entries?.[d.id];
 const paid=d=>!!entry(d)?.receipt||d===cloak&&!!p.gear?.claimed?.[d.id];
 const count=d=>paid(d)?d.total:entry(d)?.counts[0]||0;
 function phase(d){
  if(!p?.story||!p.job)return null;
  if(paid(d))return 'completed';
  if(d.legacy&&(!entry(d)||!LeafHarvest.passed(d.legacy)||p.story.journal.harvest?.transferred?.[d.legacy]))return null;
  if(window.LeafFather&&!entry(d)&&(d===cloak||d.id==='side:boar-glen'))return null;
  if(entry(d))return count(d)>=d.total?'ready':'active';
  if(p.level<d.level||!LeafHarvest.unlocked()||index(d.home)<0)return null;
  if((d===cloak||d.monster)?area()!==d.home:!LeafHarvest.connected())return null;
  return 'available';
 }
 function reward(d){
  const xp=Math.round(xpToNextLevel(d.level)*(d===cloak ? .1 : .15));
  return d===cloak?(window.LeafFather?.ownsCape()?{xp,coins:500}:{xp,items:[cape]}):{xp,coins:d===flock?500:700};
 }
 function quests(){
  const list=[];
  for(const d of defs){
   const status=phase(d);if(!status)continue;
   const pending=d===trail?crumbs.slice(count(d)):d.sites?.filter((_,i)=>!entry(d)?.found?.includes(i));
   const field=d.field||(d===cloak?(gateField() ? area():'ag_road'):
    (pending.find(([id])=>id===area())||pending[0])?.[0]);
   const map=index(status==='active'?field:d.home);
   const hint=d===trail&&status==='active'?' 다음 흔적은 풍차 언덕 '+['왼쪽 입구 쪽','왼쪽 언덕','한가운데','중앙에서 오른쪽','오른쪽 끝 부근'][count(d)]+'에 있다.':d===flock&&status==='active'?' 남은 위치 · '+[...new Set(pending.map(([id])=>id))].map(id=>
    MAPS[index(id)]?.name+' '+pending.filter(([key])=>key===id).length+'마리').join(', '):'';
   list.push({id:d.id,type:'side',level:d.level,title:d.title,npc:d.npc,npcId:d.npcId,reportNpcId:d.npcId,
    description:d.offer.join(' ')+hint,map,requestMap:index(d.home),targetMap:map,region:MAPS[map]?.name,
    targetNpcId:status==='active'?null:d.npcId,objectives:[{kind:d.monster?'kill':d===cloak?'collect':'inspect',monsterId:d.monster,label:d.label,
     itemId:d===cloak?dark:undefined,count:count(d),total:d.total}],status,claimed:paid(d),reward:entry(d)?.receipt||reward(d)});
  }
  return list.concat(window.LeafFather?.quests()||[]);
 }
 const nameOf=id=>id===dark?cloak.label:window.LeafFather?.nameOf(id);
 const needed=id=>id===dark?phase(cloak)==='active':!!window.LeafFather?.needed(id);
 const items=()=>(needed(dark)||phase(cloak)==='ready'?[{id:dark,name:cloak.label,count:count(cloak),sellable:false,usable:false}]:[]).concat(window.LeafFather?.items()||[]);
 const seen=new WeakSet();
 function roll(m,random=Math.random){
  const j=MAPS[p.map]?.journey;
  if(j?.key!=='ashgate'||!j.hunt||!m.road||m.source!=='ashgate'||m.roadBoss||!m.paid||m.alive!==false||
   m.roadSlot!==activeCharacterSlot||m.roadMap!==area()||seen.has(m))return;
  seen.add(m);
  const hunt=defs.find(d=>d.monster===m.monsterId&&d.field===area());
  if(hunt&&phase(hunt)==='active'){
   const progress=++entry(hunt).counts[0];
   if(progress===hunt.total)msg(hunt.label+' 완료 · '+hunt.npc+'에게 보고하세요.');
  }
  const twig=window.LeafFather?.hunt(m,random);if(twig)return twig;
  if(gateField()&&['ram','beak','rust','coil','hound','pike'].includes(m.monsterId)&&needed(dark)&&random()<.10)return dark;
 }
 function collect(id){
  if(id!==dark)return !!window.LeafFather?.collect(id);
  if(!needed(id)||!gateField())return false;
  entry(cloak).counts[0]++;return true;
 }
 const person=d=>MAPS[p.map]?.npcs?.find(n=>(n.npcId||n.id)===d.npcId);
 const at=d=>person(d)?.x??d.x;
 function report(d){
  if(phase(d)!=='ready')return;
  const e=entry(d),r=reward(d);
  if(d===cloak&&r.items?.length){
   const live=StoryLedger.session(p,activeCharacterSlot);
   if(!live||!window.LeafFirstJob?.get(cape))return msg('장비 정보를 확인한 뒤 다시 말을 걸어 주세요.');
   const row=live.model.receive(cape);
   if(!row)return msg('장비 가방에 한 칸을 비우고 다시 말을 걸어 주세요.');
   window.LeafOptions?.acquired(row,'quest');
   live.gear.claimed[d.id]=true;
  }
  e.receipt=r;e.counts=[0];
  const j=p.story.journal;j.pins=j.pins.filter(k=>k!==d.id);
  p.coins=(p.coins||0)+(r.coins||0);
  gainXP(r.xp);save();hud();
  msg(d.title+' 완료 · '+r.xp+' EXP · '+(r.coins?r.coins+'코인':'밤의 흡혈귀 망토 획득'));
 }
 function speak(d,status){
  const owner=p,slot=activeCharacterSlot,story=p.story,map=p.map;
  const offer=status==='available',done=status==='ready';
  const lines=offer?(d.intro??d.offer):done?(d.reportLines??[d.thanks]):[d.label+' '+count(d)+' / '+d.total+'. '+d.offer[1]];
  StoryDialogue.open({id:d.id,npc:d.npc,npcId:d.npcId,alwaysShow:true,fieldLines:lines.map(line=>({line,expression:'neutral'})),
   confirmLabel:offer?'의뢰 수락':done?'완료 보고':undefined},'field',()=>{
   if(p!==owner||slot!==activeCharacterSlot||story!==p.story||p.map!==map||p.hp<=0||Math.abs(p.x-at(d))>88||
      Math.abs(p.y-GROUND)>22||phase(d)!==status)return;
   if(offer){
    const j=p.story.journal;
    (j.entries??={})[d.id]={counts:[0],found:[]};
    j.pins=[d.id,...(j.pins||[]).filter(k=>k!==d.id)].slice(0,3);
    save();hud();
   }else if(done)report(d);
  });
  return true;
 }
 const point=(d,i)=>Math.round(MAPS[p.map].width*d.sites[i][1]);
 let jump=null,chase=null,companion=null;
 function found(d,i){
  const e=entry(d);
  if(phase(d)!=='active'||d.sites[i][0]!==area()||e.found.includes(i))return;
  e.found.push(i);e.counts[0]=e.found.length;
  save();hud();msg(d.label+' '+count(d)+' / 5'+(count(d)===5?' · '+d.npc+'에게 보고하세요.':''));
 }
 const progress=(now,start)=>Math.max(0,Math.min(1,(now-start)/620));
 function sheepX(i){
  const x=point(flock,i);
  if(i!==4||chase?.owner!==p||chase.map!==p.map)return x;
  return x+chase.dx*progress(performance.now(),chase.start);
 }
 function hasNpc(id){
  if(window.LeafFather?.hasNpc(id))return true;
  const d=defs.find(q=>q.npcId===id&&q.home===area());
  return !!d&&!!phase(d)&&phase(d)!=='completed';
 }
 function speakAt(id){
  if(!hasNpc(id))return false;
  if(window.LeafFather?.hasNpc(id)&&!defs.some(q=>q.npcId===id&&entry(q)&&phase(q)==='ready'))return LeafFather.speakAt(id);
  const d=defs.find(q=>q.npcId===id);
  return Math.abs(p.x-at(d))<=88&&speak(d,phase(d));
 }
 function talk(){
  if(!started||!p?.story||p.hp<=0||menuOpen||Story.paused||window.leafLoading||StoryDialogue.active()||Math.abs(p.y-GROUND)>22)return false;
  if(window.LeafFather&&!defs.some(q=>q.home===area()&&Math.abs(p.x-at(q))<=88&&phase(q)==='ready')&&LeafFather.talk())return true;
  for(const d of [flock,trail]){
   if(phase(d)!=='active')continue;
   const i=d.sites.findIndex(([map],n)=>map===area()&&(d===trail?n===count(d):!entry(d).found.includes(n))&&Math.abs(p.x-(d===flock?sheepX(n):point(d,n)))<86);
   if(i<0)continue;
   if(d===trail){
    investigate(i);
   }
   else{
    if(i===4&&chase?.owner===p&&progress(performance.now(),chase.start)<1)return true;
    jump={owner:p,map:p.map,x:sheepX(i),start:performance.now()};found(d,i);
   }
   return true;
  }
  for(const d of defs){
   if(d.home!==area()||Math.abs(p.x-at(d))>88)continue;
   const status=phase(d);if(status&&status!=='completed')return speak(d,status);
  }
  return false;
 }
 const clues=[
  ['빵 부스러기에 밀가루가 묻어 있네. 작은 발자국이 오른쪽으로 이어져 있어.'],
  ['여기에도 딱딱한 끄트머리만 남았네. 에밀 씨랑 입맛이 똑같잖아.'],
  ['에밀 씨 앞치마 끈이랑 같은 파란 실이네…… 가시덤불 밑으로 쏙 빠져나갔구나.'],
  ['발자국이 점점 가까워지네. ……오른쪽 풀숲에서 뭔가 바스락거리는 소리가 들려.'],
  ['……찾았다! 너였구나. 이렇게 작은 밀짚너구리는 처음 보네.',
   '코에 밀가루를 잔뜩 묻히고…… 괜찮아. 빵 안 뺏을게.',
   '어? 나랑 같이 가려고? 그럼 에밀 씨한테 인사하러 가자.']
 ];
 function investigate(i){
  const owner=p,slot=activeCharacterSlot,map=p.map,e=entry(trail);
  StoryDialogue.open({id:'crumb-'+i,npc:'모험가',npcId:'player',alwaysShow:true,
   fieldLines:clues[i].map(line=>({line:'@'+line,expression:i===4?'happy':'neutral'}))},'field',()=>{
   if(owner!==p||slot!==activeCharacterSlot||p.map!==map||p.hp<=0||entry(trail)!==e||
      phase(trail)!=='active'||count(trail)!==i||Math.abs(p.x-point(trail,i))>=86||Math.abs(p.y-GROUND)>22)return;
   // Older repairs could be done out of order. Keep the earned count as a trail prefix.
   e.found=crumbs.slice(0,i).map((_,n)=>n);
   found(trail,i);
  });
 }
 // Small world-space sprites. The same site coordinates drive interaction and rendering.
 const wool=['   ww   ww      ','  wWWwwwWWw     ',' wWWWWWWWWw dd  ','wWWWWWWWWWWdbbd ','wWWWWWWWWWWdbbbb',' wwWWWWWWWWdbkbd',' wwwwWWWWWwdbbbb','  swwwwwws  dd  ','  db    db      ','  dk    dk      '];
 const palette={w:'#e2d7bb',W:'#fffde5',b:'#725044',s:'#bc9876',k:'#221920',d:'#493337'};
 function lamb(g,x,y,dir){
  g.save();g.translate(x,y);g.scale(dir*4,4);
  wool.forEach((line,j)=>{for(let a=0;a<line.length;a++){
   const color=palette[line[a]];if(color){g.fillStyle=color;g.fillRect(a-8,j-10,1,1)}
  }});g.restore();
 }
 const kit=[
  '  ddd       ddd  ',
  ' dbbbd     dbbbd ',
  ' dbppbdddddbppbd ',
  '  dbbyyyyyyybbd  ',
  '  dbyyywwwyyybd  ',
  ' dbyybwwwwwbyybd ',
  ' dbddddwwwddddbd ',
  ' dbdwkddwddkwdbd ',
  ' dbdkkdwwwdkkdbd ',
  '  dbbwwkkkwwbbd  ',
  '   dwwwwwwwwwd   ',
  '  dbbdwwwwwdbbd  ',
  '  dbwwdyyydwwbd  ',
  '  dbbddooiddbbd  ',
  '  ddbbwddd wbbdd ',
  '   ddd     ddd   '];
 const fur={d:'#392538',b:'#a36440',p:'#f3a580',y:'#edb857',w:'#fff3cf',k:'#170f20',o:'#c46728',i:'#ffdb81'};
 function cub(g,x,t){
  g.save();g.translate(Math.round(x),GROUND);g.scale(3,3);
  for(let n=0;n<9;n++){
   const y=-4-Math.round(n*n*.09+Math.sin(t*4)*n*.2);
   g.fillStyle=fur.d;g.fillRect(4+n,y-1,4,6);
   g.fillStyle=n%4<2?fur.b:fur.y;g.fillRect(5+n,y,2,4);
  }
  const blink=t%3.5<.15;
  kit.forEach((row,y)=>{
   for(let j=0;j<row.length;j++){
    const c=fur[row[j]];if(!c)continue;
    g.fillStyle=blink&&y===7?fur.d:c;
    g.fillRect(j-8,y-16-(y<11&&Math.sin(t*3)>.5?1:0),1,1);
   }
  });
  g.restore();
 }
 function bread(g,x,t){
  g.save();g.translate(x,GROUND);
  for(const [a,b] of [[-24,-6],[-11,-11],[3,-8],[19,-5]]){
   g.fillStyle='#63351b';g.fillRect(a-2,b-2,11,8);
   g.fillStyle='#fcb849';g.fillRect(a,b,7,4);
   g.fillStyle='#fff3bf';g.fillRect(a,b,4,2);
  }
  g.fillStyle='#fff49a';
  const y=-27+Math.round(3*Math.sin(t*4));
  g.fillRect(-6,y,13,3);g.fillRect(-1,y-5,3,13);g.restore();
 }
 function draw(g){
  if(!p?.story||!p.job)return;
  window.LeafFather?.draw(g);
  const map=area(),now=performance.now(),t=now/1000;
  const visible=x=>x>=cam-76&&x<=cam+W+76;
  for(const d of defs){
   if(map!==d.home)continue;
   const status=phase(d),x=at(d);
   if(!status||status==='completed'||!visible(x)||LeafHarvest.owns(d.npcId))continue;
   const badge=status==='available'?'sideOffer':status==='ready'?'report':'active';
   if(person(d))Story.npcQuestMark(g,x,GROUND-144,badge);
   else{
    window.LeafGateCast?.draw(g,d.npcId,x,GROUND,t,p.x<x?-1:1);
    Story.npcName(g,d.npc,x,GROUND-144,undefined,badge);
   }
  }
  if(map===town&&phase(trail)==='ready'){
   const x=at(trail)+(p.x<at(trail)?1:-1)*62;
   if(visible(x))cub(g,x,t);
  }
  if(map!==hill)companion=null;
  if(![hill,'barleyWaves','brookwoodTrail'].includes(map))return;
  if(phase(flock)==='active')sheep.forEach(([field],i)=>{
   if(map!==field||entry(flock).found.includes(i))return;
   const x=sheepX(i);if(!visible(x))return;
   if(i===4&&chase?.owner!==p&&Math.abs(p.x-x)<145&&Math.abs(p.y-GROUND)<90&&!Story.paused)
    chase={owner:p,map:p.map,start:now,dx:p.x<x?175:-175};
   lamb(g,x,GROUND-Math.round(2+2*Math.sin(t*4)),p.x<x?-1:1);
   Story.npcName(g,'길 잃은 양 · '+Story.control('talk'),x,GROUND-59,undefined,'sideOffer');
  });
  if(jump?.owner===p&&jump.map===p.map){
   const u=progress(now,jump.start);
   if(u===1)jump=null;
   else{
    g.save();g.globalAlpha=1-u*u;lamb(g,jump.x+48*u,GROUND-58*Math.sin(Math.PI*u),1);
    g.fillStyle='#ff7695';g.font='bold 25px sans-serif';g.fillText('♥',jump.x,GROUND-95-36*u);g.restore();
   }
  }
  if(map===hill&&phase(trail)==='active'){
   const i=count(trail),x=point(trail,i);
   if(visible(x)){
    bread(g,x,t);
    if(i===4)cub(g,x+46,t);
    Story.npcName(g,'빵 부스러기 '+(i+1)+'/5 · '+Story.control('talk'),x,GROUND-66,undefined,'sideOffer');
   }
  }
  if(map===hill&&phase(trail)==='ready'){
   if(companion?.owner!==p||Math.abs(companion.x-p.x)>420)companion={owner:p,x:p.x+54,last:now};
   const dx=p.x-companion.x,step=Math.min(60,now-companion.last)*.45;
   companion.last=now;
   companion.x+=Math.sign(dx)*Math.min(step,Math.max(0,Math.abs(dx)-52));
   cub(g,companion.x,t);
  }else companion=null;
 }
 let orb;
 function art(id){
  if(id!==dark)return window.LeafFather?.nameOf(id)?LeafFather.art():undefined;
  if(orb)return orb;
  orb=document.createElement('canvas');orb.width=orb.height=32;
  const g=orb.getContext('2d');
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const r=Math.hypot(x-15.5,y-17),a=Math.atan2(y-17,x-15.5);
   if(r>12+2*Math.sin(3*a+r*.24))continue;
   g.fillStyle=r<3?'#f6caff':r<6?'#ac5dff':r>11?'#ce90ff':Math.sin(3*a+r*.75)>.35?'#6823a4':'#24123e';
   g.fillRect(x,y,1,1);
  }
  g.fillStyle='#e4baff';g.fillRect(24,1,2,5);g.fillRect(23,2,5,2);g.fillRect(4,5,2,2);
  return orb;
 }
 function debugStages(){
  return defs.filter(d=>!d.legacy&&(!window.LeafFather||d!==cloak&&d.id!=='side:boar-glen')).map(d=>({id:d.id,title:d.title,npcId:d.npcId,level:d.level,home:d.home,x:d.x,ordered:d===trail,
   sites:d.sites?.map(([id,f])=>[id,Math.round(MAPS[index(id)].width*f)]),field:d===cloak?'ag_road':d.field}));
 }
 return Object.freeze({debugStages,hasNpc,speakAt,quests,items,roll,collect,needed,nameOf,talk,draw,art});
})();
