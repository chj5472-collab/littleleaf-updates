'use strict';
// An independent journal for the new warrior route. Never reuse retired expedition saves.
window.LeafHarvest=(()=>{
 const town='boriyeoul',gate='ashgate',home='caldeonAcademy';
 const names={player:'모험가',kyle:'카일',barley_howard:'촌장 하워드',barley_bruno:'농장주 브루노',barley_emil:'풍차지기 에밀',
  barley_betty:'목동 베티',barley_lucy:'루시',barley_theo:'테오',barley_marta:'요리사 마르타',edda:'성문대장 에다',
  ren:'마부 렌',otto:'기관사 오토',lin:'신호수 린',black_cloak:'검은 망토의 남자',knightCommander:'기사단장',unknown:'???'};
 const line=(npcId,line,expression='neutral')=>({npcId,speaker:names[npcId],line,expression});
 const me=(s,e)=>line('player',s,e),k=(s,e)=>line('kyle',s,e),elder=s=>line('barley_howard',s),captain=s=>line('edda',s,'serious');
 const row=(level,title,npc,x,lines,spec={})=>({level,title,npc,x,lines,base:town,...spec});
 const hunt=(field,target,total,order,extra={})=>({field,target,total,order,...extra});
 const rows=[
  row(15,'보리여울에 오신 것을 환영합니다','kyle',1590,[
   me('여기가 보리여울 마을인가……. 생각했던 것보다 훨씬 큰 마을이네.'),
   me('그런데 이렇게 평화로운 마을에 기사단까지 부를 일이 있나?'),
   line('unknown','아니, 거기 말고! 저쪽 창고에다 가져다 놓으라니까!'),line('unknown','아, 예! 알겠습니다!'),
   me('……응? 어디서 많이 들어 본 목소린데?'),me('……푸흡.','happy'),k('…….'),k('야. 웃었냐?','angry'),
   me('아니? 기사가 된다는 게 이런 거구나 싶어서.'),k('그래? 잘됐네.'),k('너도 이제 기사잖아.','happy'),
   me('……어?'),k('저기 스무 포대 남았다. 반씩 하자.'),me('………….')],{auto:true}),
  row(15,'뜻밖의 재회','kyle',1590,[k('열 포대씩이라며. 왜 내가 열한 개냐?'),me('마지막 하나는 네가 먼저 들었잖아.'),
   k('……다음엔 네가 먼저 들어라. 촌장님이 우리 기다리셔. 저기 큰 나무 오른쪽에 계셔.')]),
  row(15,'기사의 첫 번째 임무','barley_howard',810,[elder('자네들이 칼데온에서 온 기사들이군. 포대 나르는 솜씨가 제법이던데!'),
   me('혹시 내일도 포대를 나릅니까?'),elder('하하, 내일 나를 보리가 남아 있어야 말이지. 브루노가 밭에서 밤을 새웠다네. 가 보게.')]),
  row(15,'황금빛 들판의 불청객','barley_bruno',455,[
   me('브루노 씨, 보리쥐 60마리를 잡고 돌아왔습니다. 포대는 좀 어떻습니까?'),
   line('barley_bruno','이것 좀 봐. 아까 자네랑 얘기하면서 꿰맨 포대야. 실밥 하나 안 뜯겼어!','happy'),
   line('barley_bruno','이제야 한시름 놓이는군. 고맙네, 기사님. 오늘 밤은 나도 두 발 뻗고 자겠어.','relieved'),
   line('barley_bruno','……잠깐. 저기 허수아비 모자 위에 앉은 게 뭐지?','worried')],
   hunt('barleyWaves','보리쥐',60,'황금물결 보리밭에서 보리쥐 60마리를 잡고 브루노에게 돌아가기',{
    offer:()=>[
     line('barley_bruno','아이고, 또 구멍이 났네…… 이쪽을 다 꿰매고 나면 저쪽이 터지니, 이걸 어쩐다……','worried'),
     me('저기요, 포대 밑으로 보리가 새는데요! 제가 이쪽을 잡고 있을게요.'),
     line('barley_bruno','어이쿠, 고맙네! 거기 좀 꼭 쥐고 있어 보게. 바늘이 어디 갔더라……'),
     line('barley_bruno','저기 밭으로 쏙 들어가는 놈들 보이나? 저 보리쥐들이 기껏 수확해 놓은 보리를 다 먹어 치운다네.','worried'),
     line('barley_bruno','밤새 한숨도 안 자고 지켰는데도 이 모양이야. 이러다간 겨우내 마을 사람들이 뭘 먹고 사나……','sad'),
     me('아, 인사가 늦었습니다. 칼데온 기사단에서 온 '+(typeof custom!=='undefined'&&custom?.name||'기사')+'입니다.'),
     me('촌장님께서 브루노 씨가 밤을 새우셨다고 하셔서 도우러 왔습니다.'),
     line('barley_bruno','자네가 촌장님이 말씀하신 기사님이었구먼! 그럼 내 부탁 하나만 들어주겠나?','relieved'),
     line('barley_bruno','내가 남은 포대를 창고로 옮기는 동안 황금물결 보리밭에서 보리쥐 60마리만 잡아 주게.'),
     me('네, 맡겨 주세요. ……그런데 이쪽은 이제 놔도 될까요?'),
     line('barley_bruno','아차, 자네가 아직 잡고 있었지! 자, 마지막 한 땀…… 됐다. 이제 놔도 돼!','happy')
    ]})),
  row(15,'참새와의 전쟁','barley_bruno',455,[
   me('브루노 씨, 통통참새 60마리를 잡고 왔습니다. 남은 보리는 다 거두셨어요?'),
   line('barley_bruno','그럼! 자네 덕에 마지막 한 단까지 무사히 거뒀네.','happy'),
   me('다행이네요. 그런데…… 허수아비가 왜 맨머리죠?'),
   line('barley_bruno','모자를 벗겨 보니 안에 둥지까지 틀어 놨더라고. 허참, 집까지 한 채 지어 준 셈이지.','awkward'),
   line('barley_bruno','참, 아까 풍차지기 에밀이 자넬 찾더군. 꽤 다급해 보이던데, 풍차 쪽에 한번 가 보겠나?')],
   hunt('sparrowField','통통참새',60,'참새 둥지 들판에서 통통참새 60마리를 잡고 브루노에게 돌아가기',{
    offer:()=>[
     me('참새 한 마리인데요. ……어? 방금 모자 뒤에서 두 마리가 더 나왔어요.','startled'),
     line('barley_bruno','저런, 훠이! 훠이! 썩 물러가라!','angry'),
     me('……브루노 씨, 저기 보세요. 밭에서 참새가 떼로 날아올라요!','startled'),
     line('barley_bruno','아이고, 보리쥐를 겨우 잡아 놨더니 이번엔 저놈들이 남은 보리를 다 쪼아 먹고 있잖아!','worried'),
     line('barley_bruno','저 밭은 내일 아침에 베려고 남겨 뒀는데…… 이러다간 짚만 한 아름 베게 생겼네.','sad'),
     me('벌써 다시 내려앉네요. 허수아비는 무섭지도 않은가 봐요.'),
     line('barley_bruno','내가 입던 옷에 아끼던 밀짚모자까지 씌워 놨는데, 저놈들한텐 영락없이 나무 한 그루인가 봐.','awkward'),
     line('barley_bruno','기사님, 막 돌아온 사람한테 또 부탁하려니 영 면목이 없네만……','worried'),
     me('지금 바로 보리를 베실 수 있겠어요? 그동안 제가 참새들을 맡을게요.','determined'),
     line('barley_bruno','그래 주겠나? 그럼 보리밭 너머 참새 둥지 들판에서 통통참새 60마리만 잡아 주게.'),
     line('barley_bruno','나도 얼른 사람들을 불러오겠네. 해 지기 전에 다 거두려면 서둘러야지!','determined')
    ]})),
  row(16,'사라진 밀가루','barley_emil',1260,[line('barley_emil','다섯 자루가 딱 맞네요. 발자국을 따라가면 오븐이 있을 줄 알았더니…… 너구리 굴이라니!')],
   hunt('windmillHill','밀짚너구리',40,'풍차 언덕의 밀짚너구리 40마리를 몰아내고, 녀석들이 흘린 밀가루 5자루를 주워 오세요.',{item:'barley_flour',itemName:'밀가루 자루'})),
  row(16,'말썽꾸러기','barley_betty',310,[line('barley_betty','울타리를 고치는 동안 한 번도 안 들이받았어요! 아까 기사님 친구가 대련할 자리를 찾던데요?')],
   hunt('goatRidge','돌뿔염소',70,'돌뿔염소가 울타리를 죄다 쓰러뜨렸어요. 풍차 언덕 너머 돌뿔 능선에서 70마리만 막아 주실래요?')),
  row(16,'누가 더 강할까?','kyle',1590,[k('목검 챙겨 왔다. 먼저 어깨에 닿으면 이기는 거다.'),me('포대 하나 더 든 쪽이 지는 거 아니었어?'),
   k('시작!','serious'),me('……동시에 닿았는데?'),k('비긴 걸로 치자. 꼬맹이들이 벌써 세 번째로 우릴 부르고 있거든.')]),
  row(17,'아이들의 비밀','barley_lucy',620,[line('barley_theo','다 찾았다! 이건 누나 거, 이건 내 거…… 이건 기사님 거!'),
   me('보리 이삭으로 만든 검이네?'),line('barley_lucy','축제에선 진짜 칼 들면 안 돼요. 이걸 차고 와요!','happy')],
   {order:'테오가 마을에 숨긴 보물 세 개를 같이 찾아 주세요. 마을 왼쪽 끝이랑 테오 옆, 촌장님 뒤를 살펴봐요!',sites:[225,1180,1870],label:'숨겨 둔 보물'}),
  row(17,'마지막 수확제 준비','barley_marta',1400,[line('barley_marta','덕분에 사과 수레가 들어왔어. 자, 맛 좀 볼래? 뜨거우니까 살살 불어서 먹어.')],
   hunt('brookwoodTrail','밤송이고슴도치',60,'여울목 숲길에 밤송이고슴도치가 가득해. 수레가 지날 수 있게 60마리만 부탁해.')),
  row(17,'오랜만의 평화','barley_howard',810,[elder('자, 올해의 첫 빵은 우리 작은 기사들이 잘라 주겠나?'),line('barley_theo','보리 검으로요?!'),
   me('……햇살잎에서도 첫 빵은 늘 내 차지였는데.'),k('여기서 뭐 하냐?'),me('그냥…… 보고 있었어.'),k('뭘?'),
   me('이런 풍경. 오랜만이라서.'),k('…….'),k('야, 내려가자. 고기 다 없어진다.'),me('내 몫은 남겨 놓으라고 해!','happy')]),
  row(17,'돌아오지 않는 마차','barley_howard',810,[elder('어제 축제에 오기로 한 마차가 아직도 안 왔네. 렌은 아무리 늦어도 아이들 아침 빵 시간은 꼭 지키는데……'),
   me('제가 늙은 참나무 골짜기를 지나 수레바퀴 고개를 살펴볼게요.')]),
  row(18,'부서진 마차','ren',1240,[line('ren','말이 갑자기 앞발을 들더니 바퀴가 빠졌어요. 승객들은 성벽 쪽으로 뛰었고요.'),
   me('바퀴살이 안쪽에서부터 부서졌어. 저 틈에 낀 건……?','serious')],{base:'ag_road',sites:[600,910,1190],label:'마차의 흔적',start:true}),
  row(18,'잊을 수 없는 흔적','ren',1240,[line('ren','손 조심해요! 그 잎이 닿은 자리마다 나무가 시커멓게 변했어요.'),me('이 검은 잎…….' ,'serious'),
   me('우리 마을이 습격당했을 때도 있었어.','serious'),me('렌 씨, 관문으로 가세요. 에다 대장님께 제가 직접 말씀드릴게요.')],{base:'ag_road'}),
  row(18,'잿빛 관문','edda',1350,[captain('승객 셋이 아직 안 왔다. 성벽 아래에서 구조 신호가 보였는데 권양기가 멎었어.'),
   me('검은 잎을 가지고 있던 사람은 못 보셨습니까?'),captain('지금은 사람부터 꺼내야 한다. 오토에게 가 봐라.')],{base:gate}),
  row(18,'멈춰 버린 권양기','otto',990,[line('otto','마지막 톱니까지 맞았어. 손 떼고, 밧줄 꽉 잡아! 성벽 아래로 내려갈 수 있을 거야.')],
   {...hunt('ag_lock','톱니지네',0,'옛 권양소에서 톱니지네를 잡고, 녀석들이 떨어뜨린 맞물림 톱니 5개를 주워 와 줘. 그거면 권양기를 고칠 수 있어.',{item:'hoist_cog',itemName:'맞물림 톱니',collectLabel:'톱니지네를 잡고 맞물림 톱니 줍기'}),base:gate}),
  row(19,'살아남은 사람들','edda',1350,[captain('세 사람 모두 올라왔다. 그런데 누가 밧줄을 베려 했다는군. 린이 마지막으로 그자를 봤다.')],
   {base:gate,order:'성벽 아래 마을에 고립된 세 명에게 구조 밧줄을 걸어 줘. 전원이 무사한지 내게 보고하고.',field:'ag_under',sites:[410,905,1450],label:'고립된 주민'}),
  row(19,'그날의 그림자','lin',1660,[line('lin','망토를 두른 사람이 다리로 갔어요. 잠깐, 거기 서요!'),me('그 잎…… 어디서 났어!','angry'),
   line('black_cloak','……살아 있었나?','serious'),me('멈춰!','angry'),line('lin','칼이 허공을 갈랐어요. 벌써 다리 반대편이에요!')],{base:gate}),
  row(19,'추격','lin',1660,[line('lin','다리 끝에서 그자가 검은 잎을 떨어뜨렸어요. 아르덴 경의 갑옷 틈으로…….'),me('관문을 지키던 사람이 왜 우리 쪽으로 검을……!','serious')],
   {...hunt('ag_span','사슬기병',50,'마지막 구름다리의 사슬기병 50마리를 돌파해 주세요. 돌아오시면 제가 본 걸 전부 알려 드릴게요.'),base:gate}),
  row(20,'타락한 수호자 아르덴','edda',1350,[captain('검을 놓으셨군…… 아직 숨이 붙어 있다! 그런데 아래쪽 받침대가 무너진다!')],
   {...hunt('ag_keep','아르덴',1,'문지기의 심장으로 가라. 아르덴 경을 쓰러뜨리고 내게 돌아와라. 검은 잎은 맨손으로 만지지 마.',{minimum:20}),base:gate}),
  row(20,'검을 드는 이유','edda',1350,[me('저기 있다. 지금 놓치면…….' ,'serious'),k('야!!!','angry'),k('여기 사람이 깔렸어! 이쪽 좀 들어 줘!','serious'),
   me('……하나, 둘, 셋!'),k('됐어. 다리 빼세요. 천천히.'),me('……사라졌네.'),k('미안하다. 나 혼자서는 안 들려서.'),
   me('아냐. 네가 안 불렀으면…… 저 사람 못 봤을 거야.'),captain('이 잎을 싸 두었다. 칼데온 기사단장께 직접 전해라.')],{base:gate}),
  row(20,'기사단장의 침묵','knightCommander',788,[line('knightCommander','……그걸 어디서 구했지?','serious'),me('잿빛 관문입니다. 저희 마을에 떨어졌던 것과 같습니다.'),
   me('단장님도 이 잎을 알고 계십니까?'),line('knightCommander','…….' ,'serious'),line('knightCommander','문을 닫아라. 그리고…… 네가 본 걸 처음부터 말해 다오.','serious')],{base:home})
 ];
 const location=()=>MAPS[p.map]?.storyId;
 const index=id=>Story.ids[id]??MAPS.findIndex(m=>m?.storyId===id);
 const journal=()=>p?.story?.journal;
 function unlocked(){
  const w=journal()?.windhaven;
  return p?.job==='warrior'&&!p.secondJob&&p.level>=15&&w?.arrivedJob==='warrior'&&w.palaceStep>=17&&w.patrol?.stage===9;
 }
 // The two opening scenes only need the existing town and Kyle sheet.
 // Do not issue a field order until the map pack provides a walkable round trip.
 function connected(){
  const route=window.LeafHarvestMaps?.route||[town,'barleyWaves','windmillHill','brookwoodTrail'];
  if(window.LeafHarvestMaps)return route.slice(1).every((id,i)=>{
   const from=MAPS[index(route[i])],to=MAPS[index(id)];
   return (from?.harvest?.links||from?.localLinks)?.some(e=>e.to===id)&&to?.harvest?.links.some(e=>e.to===route[i]);
  });
  return route.slice(1).every((id,i)=>{
   const from=MAPS[Story.ids[route[i]]],to=MAPS[Story.ids[id]];
   return from?.localLinks?.some(e=>e.to===id)&&to?.localLinks?.some(e=>e.to===route[i]);
  });
 }
 function link(){
  if(window.LeafHarvestMaps)return;
  const trail=MAPS[Story.ids.brookwoodTrail],dest=index(gate);
  if(!trail?.localLinks||dest<0)return;
  Story.ids[gate]=dest;
  if(!trail.localLinks.some(e=>e.to===gate))trail.localLinks.push({to:gate,x:150,arrival:MAPS[dest].width-320,dir:-1});
  if(trail.returnLinks&&!trail.returnLinks.includes(gate))trail.returnLinks.push(gate);
 }
 const empty=()=>({i:0,kills:0,items:0,sites:[],accepted:false,paid:[]});
 function state(){
  if(!unlocked())return;
  return journal().harvest??=empty();
 }
 const current=s=>s&&(s.i<2||connected())?rows[s.i]:undefined;
 const ready=(s,q)=>(!q.total||s.kills>=q.total)&&(!q.item||s.items>=5)&&(!q.sites||s.sites.length===q.sites.length);
 const issued=(s,q)=>!!(s.accepted||q.start);
 const xp=q=>Math.round(xpToNextLevel(q.level)*.2);
 const blocked=q=>p.level<(q.minimum||0);
 const ids={'보리쥐':['barleyMouse','barleyRat'],'통통참새':['plumpSparrow','chubbySparrow'],'밀짚너구리':['strawRaccoon'],
  '돌뿔염소':['stoneGoat','stoneHornGoat'],'밤송이고슴도치':['chestnutHedgehog'],'톱니지네':['coil'],'사슬기병':['pike'],'아르덴':['arden']};
 const items={barley_flour:'밀가루 자루',hoist_cog:'맞물림 톱니'};
 const seen=new WeakSet();
 function roll(m,random=Math.random){
  const s=state(),q=current(s);
  if(!q?.target||m.source==='debug'||!s.accepted||location()!==q.field||m.alive!==false||seen.has(m)||p.hp<=0||
   !(ids[q.target].includes(m.monsterId)||m.name===q.target||m.monsterName===q.target)||
   (q.field==='ag_keep'&&(!m.roadBoss||m.roadRematch)))return;
  seen.add(m);
  if(s.kills<q.total)s.kills++;
  if(q.item&&s.items<5&&random()<.1)return q.item;
 }
 function collect(id){
  const s=state(),q=current(s);
  if(!id||q?.item!==id||!s.accepted||s.items>=5||location()!==q.field)return false;
  s.items++;save();hud();return true;
 }
 function bag(){
  const s=state(),id=rows[s?.i]?.item;
  return id&&s.items?[{id,name:items[id],count:s.items,sellable:false,usable:false}]:[];
 }
 function needed(id){
  const s=state();return !!s&&s.accepted&&rows[s.i]?.item===id&&s.items<5;
 }
 // Resolve the next stop from the same links as the field portals.
 let lastRoute;
 function firstDoor(from,to){
  if(lastRoute?.from===from&&lastRoute.to===to)return lastRoute.door;
  const seen=new Set([from]),queue=[[from,null]];
  for(const [map,first] of queue){
   for(const edge of map.harvest?.links||map.localLinks||map.fieldLinks||[]){
    const next=MAPS[Story.ids[edge.to]];
    if(!next||seen.has(next))continue;
    const door=first||edge;
    if(next===to){lastRoute={from,to,door};return door}
    seen.add(next);queue.push([next,door]);
   }
  }
 }
 function destination(s,q){
  if(blocked(q))return 'ag_span';
  return issued(s,q)&&!ready(s,q)?q.field||q.base:q.base;
 }
 function nextStop(goal){
  const from=MAPS[p.map];
  if(!from||!goal||from===goal)return;
  const edge=firstDoor(from,goal);
  return edge&&MAPS[Story.ids[edge.to]]?.name;
 }
 function instruction(){
  const s=state(),q=current(s);
  if(!q)return;
  const hint=guidance();
  if(hint?.length)return hint[1];
  if(blocked(q))return q.minimum+'레벨 달성';
  if(q.auto)return '보리여울 마을 도착';
  if(issued(s,q)&&!ready(s,q)){
   const goals=[];
   if(q.total)goals.push(q.target+' 토벌 '+s.kills+' / '+q.total);
   if(q.item)goals.push((q.collectLabel||q.itemName)+' '+s.items+' / 5');
   if(q.sites)goals.push(q.label+' '+s.sites.length+' / '+q.sites.length);
   return goals.join(' · ');
  }
  return q.title;
 }
 function board(){
  const s=state(),q=current(s);
  if(!q)return false;
  const panel=$('questPanel'),key='harvest:'+(s.i+1);
  if(panel.dataset.ready!==key){panel.dataset.ready=key;panel.open=true}
  panel.hidden=false;
  const issuedNow=issued(s,q),level=blocked(q);
  const max=level?q.minimum:issuedNow?(q.total||0)+(q.item?5:0)+(q.sites?.length||0)||1:1;
  const count=level?p.level:issuedNow?s.kills+s.items+s.sites.length:0;
  $('questTitle').textContent=q.title;$('questText').textContent=instruction();
  $('count').textContent=count+' / '+max;
  $('questProgress').max=max;$('questProgress').value=count;
  return true;
 }
 function guidance(){
  const s=state(),q=current(s),map=MAPS[p.map];
  if(!q||!map)return;
  // An empty result suppresses obsolete chapter prompts during hunts and scenes.
  if(scene||p.hp<=0)return [];
  const goal=MAPS[index(destination(s,q))];
  if(!goal)return [];
  if(map!==goal){
   const door=firstDoor(map,goal);
   if(!door)return [];
   const next=MAPS[Story.ids[door.to]],x=door.x;
   const near=Math.abs(x-p.x)<=(door.rangeX||100);
   if(p.y<GROUND-20)return ['dropThrough','아래로 내려가 포탈 찾기',x,GROUND-35,'',true];
   return [near?'dropThrough':x<p.x?'left':'right',next.name+' 이동',x,GROUND-252,'',true];
  }
  if(q.auto||blocked(q))return [];
  let x=at(q),label=names[q.npc]+(issued(s,q)?'에게 보고':' 만나기');
  if(issued(s,q)&&!ready(s,q)){
   if(!q.sites){
    const drop=q.item&&s.items<5&&Story.questDrop?.(q.item);
    if(drop)return ['pickup',items[q.item]+' 줍기',drop.x,drop.y-18,'',true,'hand'];
    return [];
   }
   const i=q.sites.findIndex((_,n)=>!s.sites.includes(n));
   x=q.sites[i];
   label=(map.harvest?.objects?.find(o=>o.x===x)?.label||q.label)+(q.field==='ag_under'?' · 주민 구조':' 조사');
  }
  return [Math.abs(p.x-x)<=100?'talk':x<p.x?'left':'right',label,x,GROUND-160];
 }
 function log(){
  const s=state();if(!s)return [];
  return rows.slice(0,s.i+Number(!!current(s))).map((q,i)=>{
   const done=s.i>i,started=done||issued(s,q),report=!done&&started&&ready(s,q);
   const target=done?q.base:destination(s,q);
   const map=index(target),objectives=[];
   function add(kind,label,n,total){objectives.push({kind,label,count:done?total:n,total})}
   if(!done&&blocked(q))add('level',q.minimum+'레벨 달성',p.level,q.minimum);
   else if(!report||q.order||q.sites){
    if(!started||!q.order&&!q.sites)add('talk',q.auto?'보리여울 마을 도착':names[q.npc]+' 만나기',0,1);
    else{
     if(q.total){add('kill',q.target+' 토벌',s.kills,q.total);objectives.at(-1).monsterId=ids[q.target][0]}
     if(q.item)add('collect',q.collectLabel||q.itemName+' 줍기',s.items,5);
     if(q.sites)add('inspect',q.label,s.sites.length,q.sites.length);
    }
   }else add('talk',names[q.npc]+'에게 '+(q.start?'말 걸기':'보고'),0,1);
   return {id:'harvest:'+(i+1),level:q.level,title:q.title,type:'main',npcId:q.npc,npc:names[q.npc],
    requestMap:index(q.base),map,region:MAPS[map]?.name||'',targetNpcId:target===q.base?q.npc:undefined,
    description:report?names[q.npc]+'에게 보고':q.order||objectives[0].label,objectives,
    status:done?'completed':report?'ready':'active',claimed:done,reward:{xp:done?s.paid[i]:xp(q),coins:0,items:[]}};
  });
 }
 const dialogue=(...lines)=>({type:'dialogue',lines});
 const fade=(opacity,ms=380)=>({type:'fade',opacity,ms});
 const focus=(x,zoom=1.18,ms=650)=>({type:'focus',x,zoom,ms});
 const walkTime=distance=>Math.max(80,Math.round(Math.abs(distance)*1000/(typeof playerWalkSpeed==='number'?playerWalkSpeed:260)));
 const actor=(ms,update)=>({type:'actor',ms,update});
 let scene=null;
 function script(i,q,r){
  const a=q.lines,steps=[focus(Math.max(0,Math.min(WORLD,p.x)),1.1,280)];
  if(i===0)return [fade(1),focus(p.x,1,60),fade(0,650),
   {type:'walk',x:1730,ms:walkTime(p.x-1730),follow:true},{type:'face',dir:-1},dialogue(...a.slice(0,5)),focus(1620,1.22),
   actor(900,t=>{r.kx=1380+210*t;r.sack=1;r.walk=t<1}),dialogue(...a.slice(5,11)),
   actor(800,t=>{r.sack=1-t}),dialogue(...a.slice(11)),fade(1),{type:'wait',ms:650},fade(0)];
  // Leave room for the two sprites even when talk was pressed on top of Kyle.
  if(i===1||i===7){
   const x=at(q),side=p.x<x?-1:1;
   if(p.y===GROUND&&Math.abs(p.x-x)<94)
    steps.push({type:'walk',x:x+side*96,ms:walkTime(96-Math.abs(p.x-x))});
   steps.push({type:'face',dir:-side});
  }
  if(i===7)return [...steps,dialogue(...a.slice(0,3)),actor(1120,t=>{r.spar=t}),dialogue(...a.slice(3))];
  if(i===10)return [fade(1),actor(20,()=>{r.night=true}),fade(0),dialogue(...a.slice(0,2)),focus(p.x,1.28),
   actor(900,t=>{r.glow=Math.sin(Math.PI*t)}),dialogue(...a.slice(2)),focus(p.x,1,530),
   actor(1800,t=>{r.leaf=t}),fade(1),actor(30,()=>{r.night=false;r.leaf=null}),fade(0)];
  if(i===13)return [...steps,dialogue(a[0]),actor(950,t=>{r.leaf=t}),dialogue(...a.slice(1))];
  if(i===17)return [...steps,dialogue(...a.slice(0,3)),actor(600,t=>{r.escape=t}),dialogue(...a.slice(3))];
  if(i===20)return [...steps,dialogue(...a.slice(0,3)),actor(880,t=>{r.lift=t}),dialogue(...a.slice(3))];
  if(i===21)return [...steps,dialogue(...a.slice(0,3)),{type:'wait',ms:1400},dialogue(...a.slice(3)),fade(1),fade(0)];
  return [...steps,dialogue(...a)];
 }
 function busy(){return scene||!started||menuOpen||Story.paused||window.leafLoading||p.hp<=0||StoryEvents.active()||StoryDialogue.active()}
 async function play(s,q,mode){
  const i=s.i,owner=p,slot=activeCharacterSlot,map=p.map;
  const r=scene={i,owner,mode,map};
  if([0,1,7,20].includes(i))window.LeafKyleAct?.image();
  if(q.sites||[10,13,20].includes(i))window.LeafHarvestProps?.image();
  if(i===17)window.LeafBlackCloak?.image();
  try{
   const steps=mode==='offer'?[dialogue(...(q.offer?.()??[line(q.npc,q.order)]))]:script(i,q,r);
   const result=await StoryEvents.play(steps);
   if(!['complete','skip'].includes(result)||owner!==p||slot!==activeCharacterSlot||p.map!==map||state()!==s||s.i!==i)return;
   if(mode==='offer')s.accepted=true;
   else{
    const award=xp(q);
    const unpaid=s.paid[i]==null;
    if(unpaid)s.paid[i]=award;
    s.i++;s.accepted=false;s.sites=[];s.kills=s.items=0;
    if(unpaid)gainXP(award);
   }
   save();hud();
  }finally{if(scene===r)scene=null}
 }
 function tick(){
  if(!unlocked()||location()!==town||busy()||p.y!==GROUND)return;
  const s=state();
  if(s?.i===0&&p.hp>0){
   prepareKyle();
   void play(s,rows[0],'finish');
  }
 }
 const person=(q,map=MAPS[p.map])=>map?.npcs?.find(n=>n.npcId===q.npc||n.id===q.npc);
 function at(q,map=MAPS[p.map]){
  return person(q,map)?.x??(map?.harvest&&q===rows[10]?2490:map?.harvest?.hosts?.[q.npc])??q.x;
 }
 function debugStages(){
  return rows.map((q,i)=>({id:'harvest:'+(i+1),i,title:q.title,level:q.level,home:q.base,npcId:q.npc,
   x:at(q,MAPS[index(q.base)]),field:q.field,sites:q.sites?.slice(),order:!!q.order,start:q.start,auto:q.auto}));
 }
 function owns(id){
  const s=state(),q=current(s);
  return !!q&&q.npc===id&&q.base===location()&&(!issued(s,q)||ready(s,q));
 }
 function talk(){
  const s=state(),q=current(s);if(!q||q.auto||busy()||Math.abs(p.y-GROUND)>22)return false;
  const near=x=>Math.abs(p.x-x)<=100;
  if(q.sites&&issued(s,q)&&location()===(q.field||q.base)){
   const n=q.sites.findIndex((x,j)=>near(x)&&!s.sites.includes(j));
   if(n>=0){s.sites.push(n);window.LeafHarvestMaps?.site(location(),q.sites[n]);save();hud();msg(q.label+' '+s.sites.length+' / '+q.sites.length);return true}
  }
  if(location()!==q.base||!near(at(q)))return false;
  if(!owns(q.npc)&&window.LeafHarvestErrands?.speakAt(q.npc))return true;
  if(blocked(q)){msg(q.minimum+'레벨을 달성한 뒤 다시 찾아오세요.');return true}
  if(q.order&&!s.accepted)void play(s,q,'offer');
  else if(ready(s,q))void play(s,q,'finish');
  else msg(q.order||q.label+'을 모두 확인하세요.');
  return true;
 }
 // Kyle is a scene sprite. No combat entity, party state, collision or damage hook.
 let sheet,walkSheet;
 function prepareKyle(){
  if(typeof Image==='undefined')return;
  if(!sheet){sheet=new Image();sheet.src='assets/story/caldeon/kyle.webp'}
  if(!walkSheet){walkSheet=new Image();walkSheet.src='assets/story/caldeon/kyle-walk.webp'}
 }
 function kyle(g,x,t,frame=0,walking=false){
  prepareKyle();
  if(!sheet)return;
  if(walking){
   if(walkSheet.naturalWidth){
    const n=Math.floor(x/12)%8;
    g.drawImage(walkSheet,n%4*280,Math.floor(n/4)*280,280,280,x-79,GROUND-148,158,158);
    return;
   }
  }
  if(!sheet.naturalWidth)return;
  g.save();g.translate(x,GROUND);if(x>p.x)g.scale(-1,1);
  const left=[76,61,84,85,84,86,88,76,74,62,54,59,63,68,67,75][frame];
  g.drawImage(sheet,frame%4*304,Math.floor(frame/4)*304,304,304,-left,-150+Math.round(Math.sin(t*3)),152,152);
  g.restore();
 }
 function icon(id){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const g=canvas.getContext('2d');
  if(id==='barley_flour'){
   for(const [x,y,w,h,c] of [[10,2,12,8,'#644531'],[7,9,18,4,'#684531'],[4,13,24,14,'#634131'],[6,26,20,4,'#634131'],
    [12,3,8,5,'#ead4a3'],[9,11,14,4,'#e2b46e'],[6,14,20,12,'#d6a267'],[8,14,15,11,'#fff0bc'],[9,25,15,3,'#b98251'],
    [10,8,12,2,'#a0442a'],[15,16,2,8,'#9e612a'],[12,17,3,2,'#b67831'],[17,19,3,2,'#b67831']]){
    g.fillStyle=c;g.fillRect(x,y,w,h);
   }
  }else{
   g.translate(16,16);
   for(let j=0;j<8;j++){g.rotate(Math.PI/4);g.fillStyle='#482d25';g.fillRect(-4,-15,8,8);g.fillStyle='#efb056';g.fillRect(-2,-14,4,6)}
   for(const [radius,c] of [[11,'#603622'],[10,'#ffe399'],[8,'#cb8036'],[5,'#4b3021']]){
    g.fillStyle=c;g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.fill();
   }
   g.clearRect(-3,-3,6,6);
  }
  return canvas;
 }
 function draw(g){
  const s=state(),q=current(s);if(!q)return;
  const map=location(),t=performance.now()/1000,r=scene?.owner===p&&scene.map===p.map?scene:null;
  if(!r&&map!==q.base&&(!q.sites||map!==q.field))return;
  g.save();
  if(r?.i===0&&r.kx==null){
   g.save();g.font='bold 24px serif';g.textAlign='center';g.shadowColor='#312810';g.shadowBlur=5;
   g.fillStyle='#fff2c4';g.fillText('보리여울 마을',cam+W/2,GROUND-365);g.restore();
  }
  if(r?.night&&!window.LeafHarvestMaps){
   g.fillStyle='rgba(22,20,70,.53)';g.fillRect(0,0,WORLD,GROUND+240);
   for(let x=35;x<WORLD;x+=88){
    const y=226+Math.round(22*Math.cos(x/145)),halo=g.createRadialGradient(x,y,2,x,y,65);
    halo.addColorStop(0,'#ffdd78bb');halo.addColorStop(1,'#f5934100');g.fillStyle=halo;g.fillRect(x-65,y-65,130,130);
    g.fillStyle='#ea7839';g.fillRect(x-10,y-13,20,26);g.fillStyle='#ffeb91';g.fillRect(x-6,y-11,12,22);
   }
   if(r.glow){g.fillStyle='rgba(255,222,147,'+r.glow*.6+')';g.fillRect(0,0,WORLD,GROUND+240)}
  }
  if(r?.night&&window.LeafHarvestMaps&&r.glow){g.fillStyle='rgba(255,222,147,'+r.glow*.6+')';g.fillRect(0,0,WORLD,GROUND+240)}
  const props=window.LeafHarvestProps;
  if(r?.night)props?.festival(g,GROUND,t,cam,W);
  if(r?.i===20&&r.mode==='finish')props?.draw(g,'guardBlue',p.x+58,GROUND,t);
  if(r?.leaf!=null){
   g.save();g.translate(p.x+86+32*Math.sin(r.leaf*9),GROUND-335+302*r.leaf);g.rotate(5*r.leaf);
   if(!props?.draw(g,'blackLeaf',0,14)){
   g.fillStyle='#160e23';g.beginPath();g.moveTo(-20,-10);g.quadraticCurveTo(16,-23,19,11);g.quadraticCurveTo(-12,18,-20,-10);g.fill();
   g.strokeStyle='#924884';g.lineWidth=2;g.beginPath();g.moveTo(-16,-8);g.lineTo(23,13);g.stroke();}
   g.restore();
  }
  if(r&&[0,1,7,10,20].includes(s.i)&&r.mode==='finish'&&(s.i!==0||r.kx!=null)){
   const x=r.kx??(s.i===1||s.i===7?at(q):s.i===10?at(q)-205:p.x+118);
   if(!window.LeafKyleAct?.scene(g,x,GROUND,s.i,r,t,x>p.x?-1:1)){
    const frame=r.spar==null?0:Math.min(15,Math.floor(r.spar*16));
    kyle(g,x,t,frame,r.walk);
    if(r.sack!=null){const bag=art('barley_flour');g.drawImage(bag,x+14,GROUND-60-62*r.sack,64,64)}
    if(r.lift!=null){g.fillStyle='#663924';g.fillRect(p.x-65,GROUND-58-32*r.lift,220,22);g.fillStyle='#b98249';g.fillRect(p.x-65,GROUND-58-32*r.lift,220,5)}
   }
  }
  if(r?.escape!=null&&r.escape<1&&!window.LeafBlackCloak?.escape(g,p.x+176,GROUND,r.escape)){
   g.save();g.globalAlpha=1-r.escape;g.translate(p.x+176+300*r.escape,GROUND);
   g.fillStyle='#181122';g.beginPath();g.moveTo(-44,0);g.lineTo(-15,-120);g.lineTo(12,-145);g.lineTo(27,-107);g.lineTo(39,0);g.fill();g.restore();
  }
  // Only render the existing quest slot. Map-owned people keep their own renderer.
  const sideTurn=!r&&map===q.base&&!owns(q.npc)&&window.LeafHarvestErrands?.hasNpc(q.npc);
  if(!sideTurn&&map===q.base&&!q.auto&&!person(q)){
   const x=at(q),id=q.npc==='ren'&&map==='ag_road'?'ren_injured':q.npc;
   if(Math.abs(x-cam-W/2)<=W/2+70)window.LeafGateCast?.draw(g,id,x,GROUND,t,p.x<x?-1:1);
  }
  if(!r&&!sideTurn&&map===q.base&&!q.auto){
   const x=at(q),badge=issued(s,q)?ready(s,q)?'report':'active':'offer';
   if(q.npc==='kyle'&&!person(q))kyle(g,x,t);
   if(person(q))Story.npcQuestMark(g,x,GROUND-144,badge);
   else Story.npcName(g,names[q.npc],x,GROUND-144,undefined,badge);
  }
  if(!r&&q.sites&&issued(s,q)&&map===(q.field||q.base))q.sites.forEach((x,j)=>{
   if(s.sites.includes(j))return;
   if(x<cam-128||x>cam+W+128)return;
   const height=props?.site(g,map,j,x,GROUND,t);
   const y=GROUND-(height||36)+Math.round(4*Math.sin(t*3+j));
   if(!height&&map===town){
    g.fillStyle='#88522a';g.fillRect(x-15,y,30,24);g.fillStyle='#ffdc7c';g.fillRect(x-16,y+5,32,4);g.fillRect(x-3,y,6,17);
   }else if(!height){
    g.fillStyle='#ffe594';g.beginPath();g.moveTo(x-9,y);g.lineTo(x+9,y);g.lineTo(x,y+11);g.fill();
   }
   const site=MAPS[p.map].harvest?.objects?.find(o=>o.x===x);
   const label=map===town||!site?q.label:map==='ag_under'?site.label+' · 주민 구조':site.label;
   Story.npcName(g,label+' · '+Story.control('talk'),x,y-22,undefined,'active');
  });
  g.restore();
 }
 const icons={};
 function art(id){return items[id]?(icons[id]??=icon(id)):null}
 function boss(){
  const s=state();
  return s?.i===19&&connected()&&s.accepted&&!s.kills&&p.level>=20&&location()==='ag_keep';
 }
 return Object.freeze({nextStop,instruction,board,guidance,debugStages,festival:()=>scene?.owner===p&&scene.map===p.map&&!!scene.night,tick,log,talk,draw,roll,collect,boss,art,unlocked,connected,owns,link,bag,needed,nameOf:id=>items[id]});
})();
