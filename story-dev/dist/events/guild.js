'use strict';
// The guild is optional. It augments field harvests without invalidating the
// pre-15 kitchen, Maren's survey, the main story, or pre-guild save slots.
window.LeafGuild=(()=>{
 const guild=()=>p.story?.life?.guild||{};
 const home={
  warrior:['caldeonAcademy',788,'기사단장','caldeonCity','칼데온 시가지','칼데온 시가지 동쪽에 광부와 채집가, 탐험가가 와 있다. 검을 맡길 때도, 낯선 길을 걸을 때도 그들의 손을 빌리게 될 게다.'],
  mage:['stillwater_hall',535,'세라','stillwater_market','달유리 상점가','달유리 상점가에 내 오랜 벗들이 왔단다. 지팡이의 돌은 어디서 오는지, 오래된 글자는 어떻게 읽는지 직접 물어보렴.'],
  archer:['pinewatch_hall',535,'리안','pinewatch_market','솔그늘 상점가','솔그늘 상점가에 들렀다가 이걸 좀 봐. 화살촉에 박힌 돌, 시위에 감은 풀, 이 길을 그린 지도. 만든 사람이 다 달라.'],
  fighter:['emberstep_hall',535,'단','emberstep_market','홍등 상점가','도장에 새로 건 지도를 봤나? 홍등 상점가의 세 사람이 산을 돌아다니며 그린 걸세. 손을 쓰는 법을 배워 오게. 나도 저 사람들한테 배웠거든.']
 };
 const roster={
  mine:{name:'광부',art:'miner',who:['고든','비카'],tool:'곡괭이',title:'돌이 갈라지는 자리',
   first:['바위에 가느다란 금이 보이지? 한가운데를 치면 좋은 돌까지 다 깨져. 가장자리를 따라 톡, 톡.','@사이로 파란 게 보여요. 이게 강화석인가요?','그래. 이 곡괭이로 광석 하나, 수정 하나를 캐 보렴. 돌은 네가 가지고, 다 캐면 내게 와.'],
   hint:'광석과 수정 한 곳씩 채광',finish:['곡괭이 끝이 멀쩡하구나. 이제 힘을 뺄 줄 아네.','기본 강화석은 다섯 번째 강화부터 써. 아홉 번째부터는 고급 강화석도 챙겨서 대장장이한테 가 봐.']},
  gather:{name:'채집가',art:'herbalist',who:['플로라','베나'],tool:'채집낫',title:'다음 봄에 남겨 둘 것',
   first:['잎만 조금 잘라 볼래? 뿌리는 여기서 자라게 두자.','@가지를 자를 땐요?','부러져 땅에 떨어진 게 있어. 이 낫으로 약초 한 포기와 마른 가지 하나를 모아 와.'],
   hint:'약초와 마른 가지 한 곳씩 채집',finish:['잘했어. 다음 봄에도 그 자리에 새잎이 나겠네.','가지로 틀을 만들고 잎을 얹어 말리면 길을 잃었을 때 쓰는 귀환 주문서가 돼. 재료는 네가 가져.']},
  explore:{name:'탐험가',art:'scout',who:['루카','누리'],tool:'탐사경',title:'이끼 밑의 이정표',
   first:['같은 잎사귀가 새겨진 길돌이 두 개 있어. 어느 쪽이 마을로 돌아가는 길일까?','@두 개가 똑같으면 어떻게 알아요?','이 탐사경으로 잎맥을 봐. 두 사냥터에서 하나씩 길돌을 읽고 나서 알려 줘.'],
   hint:'서로 다른 사냥터에서 길돌 두 개 조사',finish:['@두 돌 다 잎맥 끝이 마을을 향하고 있었어요.','맞아. 먼저 간 사람이 뒤에 올 누군가를 위해 남긴 거야. 이제 네가 그 길을 아는 사람이네.']}
 };
 const kinds=Object.keys(roster);
 const asset=id=>'assets/story/guild/'+id+'.webp';
 const cache=new Map();
 function art(id){
  if(!cache.has(id)){const image=new Image();image.src=asset(id);cache.set(id,image)}
  return cache.get(id);
 }
 const effect={
  mine:['광맥마다 기본 강화석 1개 · 수정 3회마다 고급 1개','기본 강화석 2개 · 수정 3회마다 고급 1개','기본 강화석 3개 · 수정 2회마다 고급 1개'],
  gather:['약초와 마른 가지 채집 속도 +20%','채집 속도 +40% · 수확량 +1','채집 속도 +65% · 수확량 +2'],
  explore:['새 길돌 조사 시 30코인','새 길돌 조사 시 60코인','새 길돌 조사 시 100코인']
 };
 const tools=kind=>kinds.includes(kind)?['초급','숙련','명인'].map((grade,i)=>({
  name:grade+' '+roster[kind].tool,tier:i+1,level:[15,20,30][i],price:(kind==='explore'?[0,240,480]:[0,800,2400])[i],
  max:[30,60,100][i],perWear:[0,2,3][i],detail:effect[kind][i],icon:asset(kind+(i+1))
 })):[];
 const tool=kind=>{const v=guild().tools?.[kind];return kinds.includes(kind)&&[1,2,3].includes(v)?v:0};
 const profession=n=>n===1||n===2?'mine':'gather';
 const speed=node=>(profession(node.kind)==='gather'?[1,1.2,1.4,1.65][tool('gather')]:1)*
  (1+(window.LeafFirstJob?.keepsakeBonus?.(p,'gatherSpeed')||0)/100);
 const eligible=()=>!!(p?.story&&p.hp>0&&p.level>=15&&Object.hasOwn(home,p.job));
 const current=()=>MAPS[p.map];
 const live=()=>started&&eligible()&&!window.leafLoading&&!Story.paused&&!menuOpen&&!(typeof StoryTrial!=='undefined'&&StoryTrial.active?.())&&
  !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit);
 // In the square two counters flank a spring with a 100 px reach.
 // Keep both edges outside the treasure and festival speaker ranges, too.
 const near=(x,y=GROUND,r=79)=>Math.abs(p.x-x)<=r&&Math.abs(p.y-y)<=22;
 const beside=n=>near(n.x,n.y,n.radius);
 // Keep intervals clear of the springs, gates, smith, archivist, main quest,
 // rematch notice and the eastern board. A travelling team shares receipts.
 const centers={
  caldeonCity:[6940,7310,7710],stillwater_market:[780,1290,1800],pinewatch_market:[780,1290,1800],emberstep_market:[780,1290,1800],
  boriyeoul:[1370,2025,2335],ashgate:[765,1845,2560],windhaven:[3750,4060,4550]
 };
 const roadTowns=['dawnwall','wordfall','unbound','vowelspring','reedveil','saltflight','nightpine','tidebreak','cinderpit','openhand'];
 const lastStops=['dawnwall','vowelspring','nightpine','openhand'];
 // Only the last town has the board at 2480. Earlier towns open an exit at 2040.
 for(const k of roadTowns)centers[k]=[509,1255,lastStops.includes(k)?2060:2450];
 function people(m){
  const xs=centers[m?.storyId];if(!xs)return [];
  const n=Object.keys(centers).indexOf(m.storyId);
  return xs.map((x,i)=>{
   const kind=kinds[i],a=roster[kind],v=(n+i+(i===1?1:0))%2;
   // The tree lookout keeps the miner clear of Kyle, fences and the grave.
   const square=m.storyId==='boriyeoul',loft=square&&kind==='mine';
   const y=loft?m.platforms?.[0]?.y??245:GROUND;
   const radius=square&&!loft?54:roadTowns.includes(m.storyId)&&kind==='gather'?69:79;
   return {x,y,radius,kind,who:a.name+' '+a.who[v],id:a.art+(v?'2':''),m};
  });
 }
 // The six expedition smiths host the same instructors as the early towns.
 // Keep them off the field so they cannot intercept Space or obstruct a gate.
 const campDesk=m=>!!(p.secondJob&&p.level>=30&&m?.finale?.stage===0&&m.storyId==='finale_'+m.finale.chapter+'_0'&&
  Number.isInteger(m.finale.chapter)&&m.finale.chapter>=0&&m.finale.chapter<6);
 const bySmith=()=>campDesk(current())&&Math.abs(p.x-400)<=98&&Math.abs(p.y-GROUND)<20;
 const atTool=kind=>live()&&kinds.includes(kind)&&(bySmith()||people(current()).some(n=>n.kind===kind&&beside(n)));
 function visiting(m,kind){
  if(!campDesk(m)||!kinds.includes(kind))return;
  const a=roster[kind],v=(m.finale.chapter+kinds.indexOf(kind))%2;
  return {who:a.name+' '+a.who[v],id:a.art+(v?'2':''),kind,m,visiting:true};
 }
 function visitors(){
  if(!eligible()||!bySmith())return [];
  return kinds.map(kind=>{
   const {who,id}=visiting(current(),kind),r=data(kind);
   const stage=!guild().introduced?'letter':!r?'available':r.paid?'paid':ready(kind)?'ready':'active';
   const label={letter:'전갈 읽기',available:'초급 실습',ready:'보고하기',paid:'도구 상점',active:'실습 '+counts(kind)+'/2'}[stage];
   return {who,id,kind,stage,label};
  });
 }
 function buyTool(kind,tier){
  const row=tools(kind).find(it=>it.tier===tier),fail=reason=>({ok:false,reason});
  if(!row||!atTool(kind)||!tool(kind)||!guild().jobs?.[kind]?.paid)return fail('초급 실습을 마치고 담당자에게 보고하세요.');
  if(tier<=tool(kind)||p.level<row.level||!Number.isSafeInteger(p.coins)||p.coins<row.price)return fail('장착한 도구와 레벨, 코인을 확인해 주세요.');
  const ok=LeafLife.guildChange(g=>{g.tools[kind]=tier;g.wear[kind]=0;p.coins-=row.price;return true});
  return ok?{ok:true}:fail('저장하지 못해 거래를 취소했어요.');
 }
 const data=kind=>guild().jobs?.[kind];
 const counts=(kind,r=data(kind))=>kind==='explore'?Math.min(2,Object.keys(r?.sites||{}).length):Number(!!r?.a)+Number(!!r?.b);
 const ready=kind=>counts(kind)===2&&!data(kind)?.paid;
 // The expedition smith is a single, permanent counter. Use the same mark on
 // the map and the NPC, even when the player is outside interaction range.
 function smithMark(){
  if(!eligible()||!campDesk(current()))return null;
  if(!guild().introduced)return 'sideOffer';
  if(kinds.some(ready))return 'report';
  return kinds.some(k=>!data(k))?'sideOffer':null;
 }
 function report(kind){
  if(!ready(kind)||!atTool(kind)||!Number.isSafeInteger(p.coins+200))return false;
  const restore=tool(kind)===1&&worn(kind);
  return LeafLife.guildChange(g=>{
   // Finishing on the last use must not send the apprentice back to work.
   // Persist the free beginner repair and reward in the same transaction.
   if(restore)(g.wear??={})[kind]=0;
   g.jobs[kind]={...g.jobs[kind],paid:true};p.coins+=200;return true;
  });
 }
 const noted=new WeakSet();
 let speaking=false;
 function letterReader(desk,market,where){
  const place=MAPS[desk];
  if(!centers[place?.storyId]||[market,'caldeonCity'].includes(place.storyId)||current()?.storyId===where)return;
  return people(place).find(n=>n.kind==='gather');
 }
 function tick(){
  if(!live()||speaking||guild().introduced||noted.has(p)||StoryEvents.active()||StoryDialogue.active())return;
  const [map,,name,market]=home[p.job],place=MAPS[Story.ids[map]];
  if(!place)return;
  if(p.secondJob&&current()?.finale&&!campDesk(current()))return;
  const desk=deskFor(current(),market),reader=letterReader(desk,market,map);
  noted.add(p);
  if(campDesk(current()))window.LeafHuntLog?.push(name+'의 전갈 · 원정 대장간의 보급품 탭을 열어 보세요.');
  else if(reader)msg(name+'의 전갈 · '+MAPS[desk].name+'의 '+reader.who+'에게 전갈을 받으세요.');
  else msg(name+'의 전갈 · '+place.name+'에서 생활 기술을 소개할게요. (일반 퀘스트)');
 }
 const done=r=>r==='complete'||r==='skip';
 function dialogue(n,lines,mentor=false){
  return {type:'dialogue',lines:lines.map(str=>{
   const hero=str.startsWith('@');
   return {speaker:hero?'모험가':n.who,npcId:hero?'player':mentor?n.id:'guild_'+n.id,
    guildArt:hero||mentor?undefined:n.id,roadSpeaker:!hero&&mentor&&p.job!=='warrior',expression:'neutral',line:hero?str.slice(1):str};
  })};
 }
 async function explain(n,valid,letter){
  const [,,name,,,line]=home[p.job],teacher={who:name,id:p.job==='warrior'?'knightCommander':name};
  const lines=[n?.visiting?({
   warrior:'원정지까지 잘 갔느냐? 대장간에 내 옛 동료 셋이 있을 게다. 그들에게 손을 쓰는 법을 배워 두거라.',
   mage:'낯선 곳에서 지팡이의 돌이 깨지면 곤란하겠지? 내 친구들이 대장간에 들렀을 때 돌 고르는 법을 물어보렴.',
   archer:'새 화살을 기다릴 틈이 없을 때도 있어. 원정 대장간에 들러 봐. 돌과 나무를 다루는 법부터 배워 두자.',
   fighter:'도장에 걸린 지도를 기억하나? 그걸 그린 사람들이 자네가 있는 곳까지 갔네. 대장간에서 내 안부도 좀 전해 주게.'
  })[p.job]:line,'@셋 다 만나 봐도 될까요?',p.job==='fighter'?'물론이지. 광부에게는 곡괭이를, 채집가에게는 낫을, 탐험가에게는 탐사경을 받게. 세 가지 모두 익혀도 돼.':
   '광부는 곡괭이, 채집가는 낫, 탐험가는 탐사경을 줄 거야. 셋 다 배워도 좋고, 실습은 가까운 마을에서 보고하면 돼.'];
  const result=await StoryEvents.play([...(letter?[dialogue(n,[name+'에게서 편지가 왔어요. 여기서 함께 읽어 볼까요?'])]:[]),dialogue(teacher,lines,true)]);
  if(!done(result)||!valid()||guild().introduced)return;
  const ok=LeafLife.guildChange(g=>{g.introduced=true;return true});
  msg(ok?'광부 · 채집가 · 탐험가에게 말을 걸어 보세요.':'소개를 저장하지 못했어요. 다시 말을 걸어 주세요.');
 }
 async function meet(n,valid){
  const {kind}=n,a=roster[kind],r=data(kind);
  if(!guild().introduced)return explain(n,valid,true);
  if(!r){
   if(!done(await StoryEvents.play([dialogue(n,a.first)]))||!valid())return;
   let answer=-1;
   const choice=await StoryEvents.play([{type:'choice',title:a.title,image:asset(kind+'1'),
    prompt:a.hint+' · 수락하면 초급 '+a.tool+(kind==='mine'?'를':'을')+' 장착해요. 실습 뒤 담당자에게 보고하면 200코인을 받아요.',
    options:['배울게요','나중에 올게요'],select:k=>{answer=k}}]);
   if(choice!=='complete'||answer!==0||!valid()||data(kind))return;
   const ok=LeafLife.guildChange(g=>{g.tools[kind]=1;g.wear[kind]=0;g.jobs[kind]={from:n.m.storyId,paid:false};return true});
   if(ok)leafSound.play('questDone');
   msg(ok?'초급 '+a.tool+' 장착 · '+a.hint:'실습을 저장하지 못했어요. 다시 말을 걸어 주세요.');
  }else if(!ready(kind)){
   msg(a.hint+' · '+counts(kind)+'/2 · 실습을 마치고 보고하면 상점이 열려요.');
  }else if(done(await StoryEvents.play([dialogue(n,a.finish)]))&&valid()){
   const restored=tool(kind)===1&&worn(kind),ok=report(kind);
   if(ok)leafSound.play('questDone');
   msg(ok?a.title+' · 200코인 획득 · '+(restored?a.tool+' 무료 수리 완료':'다시 말을 걸어 도구를 살 수 있어요.'):'보고를 저장하지 못했어요.');
  }
 }
 function talk(){
  if(!live()||speaking||StoryEvents.active()||StoryDialogue.active())return false;
  const m=current(),[map,x]=home[p.job];
  const teach=!guild().introduced&&map===m.storyId&&near(x);
  if(teach&&p.job==='warrior'){
   // The commander must still accept the next patrol and story report first.
   const patrol=window.LeafChapter?.patrol?.();
   if(patrol&&(patrol.ready||patrol.stage===0)||window.LeafHarvest?.owns?.('knightCommander'))return false;
  }
  const n=people(m).find(beside);
  if(!teach&&!n)return investigate(m);
  return speak(m,n,x);
 }
 function visit(kind){
  if(!live()||speaking||StoryEvents.active()||StoryDialogue.active()||!bySmith()||!kinds.includes(kind))return false;
  return speak(current(),visiting(current(),kind));
 }
 function speak(m,n,x){
  if(n&&!data(n.kind)?.paid&&worn(n.kind)&&!ready(n.kind)){
   const result=repair(n.kind);msg(result.ok?'초급 도구를 무료로 수리했어요. '+roster[n.kind].hint:result.reason);return true;
  }
  if(n&&data(n.kind)?.paid)return !!window.LeafToolShop?.open(n.kind,n.who);
  const slot=activeCharacterSlot,who=p,job=p.job,second=p.secondJob,valid=()=>live()&&slot===activeCharacterSlot&&p===who&&job===p.job&&second===p.secondJob&&m===current()&&(n?.visiting?bySmith():n?beside(n):near(x));
  speaking=true;
  (n?meet(n,valid):explain(null,valid,false)).finally(()=>{speaking=false});
  return true;
 }
 function condition(kind,state=guild()){
  const tier=tool(kind),max=[0,30,60,100][tier],w=state.wear?.[kind];
  const wear=Math.min(max,Number.isSafeInteger(w)&&w>=0?w:0);
  return {left:max-wear,max,cost:wear*[0,0,2,3][tier]};
 }
 function repair(kind){
  const {left,max,cost}=condition(kind);
  const roadside=live()&&kinds.includes(kind)&&window.LeafRoads?.atSmith?.();
  if(!(atTool(kind)||roadside)||!tool(kind)||left>=max)return {ok:false,reason:'수리할 도구가 없어요.'};
  if(!Number.isSafeInteger(p.coins)||p.coins<cost)return {ok:false,reason:'코인이 부족해요.'};
  const ok=LeafLife.guildChange(g=>{p.coins-=cost;g.wear[kind]=0;return true});
  return {ok,reason:ok?'수리를 마쳤어요.':'수리 내역을 저장하지 못했어요.'};
 }
 function wear(g,kind){
  const {left,max}=condition(kind);
  if(!left)return false;
  g.wear[kind]=max-left+1;return true;
 }
 const worn=kind=>tool(kind)&&!condition(kind).left;
 function canUse(kind){
  if(!worn(kind))return true;
  const help=p.secondJob&&current()?.finale?'원정 대장간의 보급품 탭에서 수리하세요.':'마을의 '+roster[kind].name+'에게 수리를 맡기세요.';
  msg(roster[kind].tool+' 내구도 0 · '+help);return false;
 }
 const wearText=(kind,afterUse)=>{
  const {left,max}=condition(kind,afterUse);
  return left?' · 내구도 '+left+'/'+max:' · 내구도 0 · 수리 필요';
 };
 // life.collect opens a single rollback point for the ore, stones,
 // tool wear, progress, cooldown and coins. This never saves on its own.
 function harvest(g,node,protect){
  const kind=profession(node.kind),tier=tool(kind);
  if(!tier)return '';
  if(!wear(g,kind))return false;
  const r=g.jobs[kind]||{};
  g.jobs[kind]={...r,[node.kind===0||node.kind===1?'a':'b']:true};
  if(kind==='gather')return wearText(kind,g);
  if(!p.gear||p.gear.version!==1)return false;
  const count=Number.isSafeInteger(g.crystals)&&g.crystals>=0?g.crystals:0;
  const next=count+Number(node.kind===2),limit=tier===3?2:3;
  const high=node.kind===2&&next>=limit;
  g.crystals=high?0:next;
  const a=p.gear.forgeShards??0,b=p.gear.forgeHighShards??0;
  if(![a,b].every(n=>Number.isSafeInteger(n)&&n>=0)||a+tier>999999||b+Number(high)>999999)return false;
  protect();p.gear.forgeShards=a+tier;p.gear.forgeHighShards=b+Number(high);
  return ' · 기본 강화석 × '+tier+(high?' · 고급 강화석 × 1':node.kind===2?' · 고급 '+g.crystals+'/'+limit:'')+wearText(kind,g);
 }
 const anchors=new WeakMap();
 function monument(m){
  if(!m||!tool('explore')||!LeafRoads.gatherNodes(m).length||!LeafRoads.fieldEligible?.(m))return;
  return stoneSite(m);
 }
 // A future location may be previewed, but never draw or interact with its
 // stone until monument() confirms the tool and the field's level gate.
 function stoneSite(m){
  if(anchors.has(m))return anchors.get(m);
  const blocks=[...LeafRoads.gatherNodes(m),...(m.npcs||[]),...(m.harvest?.objects||[]),...(m.traversal?.climbs||[])].map(v=>v.x);
  const tail=Math.min(m.width-525,Math.round(m.width*.75));
  for(let i=0;i<m.width;i+=27){
   const x=tail+(i%2===0?1:-1)*i;
   if(x<530||x>m.width-520||blocks.some(v=>Math.abs(v-x)<175)||m.finale?.stage===2&&[740,1590,2430].some(v=>Math.abs(v-x)<195))continue;
   const node={x,y:GROUND,id:m.storyId};anchors.set(m,node);return node;
  }
 }
 let survey=null;
 const readStone=m=>!!data('explore')?.sites?.[m.storyId];
 function investigate(m){
  const node=monument(m);if(!node||!near(node.x)||window.LeafRoads?.work?.())return false;
  if(survey)return true;
  if(readStone(m)){msg('이미 기록한 길돌이에요. 다른 사냥터를 살펴보세요.');return true}
  if(!canUse('explore'))return true;
  if(typeof action!=='undefined'&&action)return false;
  survey={node,m,owner:p,slot:activeCharacterSlot,x:p.x,hp:p.hp,progress:0,dir:p.x<=node.x?1:-1};
  msg('길돌 조사 · 이동하면 취소돼요.');return true;
 }
 function advance(dt){
  const s=survey;if(!s)return;
  if(!live()||p!==s.owner||activeCharacterSlot!==s.slot||current()!==s.m||Math.abs(s.x-p.x)>12||!near(s.node.x)||
   p.hp<s.hp||Math.abs(p.y-GROUND)>3||typeof action!=='undefined'&&action||StoryEvents.active()||StoryDialogue.active()||
   typeof keys!=='undefined'&&[bindings.left,bindings.right,bindings.jump,bindings.basic,...Object.keys(bindings).filter(k=>/^job\d+$/.test(k)).map(k=>bindings[k])].some(k=>k&&keys.has(k))){
   survey=null;return;
  }
  const status=window.LeafWorkMotion?.fieldStatus?.(s,p,'explore',tool('explore')||1);
  if(status==='loading')return;
  if(status==='failed'){
   survey=null;msg('탐사경을 준비하지 못했어요. 잠시 후 다시 시도해 주세요.');return;
  }
  const before=s.progress;
  s.progress+=Math.min(.2,Math.max(0,dt))/1.65;
  if(before<.59&&s.progress>=.59)leafSound.play('leafText');
  if(s.progress<1)return;
  survey=null;
  const tier=tool('explore'),coins=[0,30,60,100][tier];
  if(readStone(s.m)||!tier||!Number.isSafeInteger(p.coins+coins))return;
  const ok=LeafLife.guildChange((g,life)=>{
   if(!wear(g,'explore'))return false;
   const r=g.jobs.explore||{};
   g.jobs.explore={...r,sites:{...r.sites,[s.node.id]:true}};
   p.coins+=coins;life.xp++;return true;
  });
  if(ok)leafSound.play('questDone');
  msg(ok?s.m.name+' 길돌 기록 · '+coins+'코인'+wearText('explore'):'기록을 저장하지 못했어요.');
 }
 // A potion can hide a hit from the starting-HP guard. Use the same
 // positive damage event as the hit indicator, including lethal hits.
 function interruptOnHit(){
  if(!survey&&!window.LeafRoads?.work?.())return;
  survey=null;
  window.LeafRoads?.cancelGather?.();
  msg('공격을 받아 작업이 중단됐어요.');
 }
 function motion(){
  const w=window.LeafRoads?.work?.();
  if(w){const kind=profession(w.node.kind);return {...w,kind,tier:tool(kind)||1}}
  if(survey&&survey.owner===p&&survey.m===current())return {kind:'explore',tier:tool('explore'),progress:survey.progress,dir:survey.dir,node:survey.node};
  return null;
 }
 // Only the sprite crossing the working spot fades. Telegraphs, contact,
 // HP, the hit interrupt and the character's collision box remain unchanged.
 function workAlpha(m,half){
  if(!m.alive||m.boss||m.roadBoss||m.finaleBoss||Math.abs(m.x-p.x)>200)return 1;
  const node=motion()?.node;
  if(!node||Math.abs(node.y-m.y)>62)return 1;
  const gap=Math.abs(m.x-node.x)-half-6;
  return gap>=32?1:.38+.62*Math.max(0,gap)/32;
 }
 function markers(){
  if(!eligible())return [];
  const m=current(),node=monument(m);
  const entries=people(m).map(n=>({x:n.x,y:n.y,kind:data(n.kind)?.paid?'npc':'questNpc',name:n.who,color:'#80cbff'}));
  if(node&&!readStone(m))entries.push({x:node.x,y:node.y,kind:'gather',name:'잎맥 길돌',color:'#82e3f7'});
  return entries;
 }
 // The two side curls light after the stem reaches their junction.
 // Coordinates match the leaf carved into the 72×77 field sprite.
 const veins=[
  [0,-21,-2,-25,-2,-29,0,-33,1,-37,0,-41,0,-45,-2,-49],
  [-1,-30,-5,-34,-9,-35,-11,-32,-10,-29],
  [0,-36,4,-39,7,-39,8,-36,6,-35],
  [-2,-45,-6,-48,-8,-51],
  [0,-44,2,-48,4,-51,7,-53]
 ];
 function illuminate(g,node,f){
  if(f<=.36||f>=.97)return;
  const read=(f-.36)/.46;
  g.save();g.translate(node.x,node.y);
  for(let k=0;k<veins.length;k++){
   const v=veins[k],start=[0,.29,.45,.66,.72][k],span=k===0?.71:.28;
   const n=Math.min(v.length/2,Math.ceil((read-start)/span*v.length/2));
   if(n<=0)continue;
   for(let i=0;i<n;i++){
    const x=v[i*2],y=v[i*2+1];
    const shine=i===n-1&&read<1;
    g.globalAlpha=Math.min(1,(.97-f)*8);
    g.fillStyle='#6cfff95c';g.fillRect(x-3,y-3,7,7);
    g.fillStyle=shine?'#fff9bd':'#dbfff6';g.fillRect(x-1,y-1,3,3);
    if(shine){g.fillRect(x-3,y,7,1);g.fillRect(x,y-3,1,7)}
   }
  }
  g.restore();
 }
 function draw(g){
  if(survey&&(!live()||survey.owner!==p||survey.m!==current()||survey.slot!==activeCharacterSlot||StoryEvents.active()||StoryDialogue.active()))survey=null;
  if(!eligible())return;
  const m=current(),node=monument(m);
  if(node&&Math.abs(node.x-cam-W/2)<W/2+70){
   const img=art('stele'),read=readStone(m);
   g.save();g.imageSmoothingEnabled=false;g.globalAlpha=read?.54:1;
   if(img.naturalWidth)g.drawImage(img,node.x-36,GROUND-76,72,77);
   g.restore();
   if(!read&&survey?.node===node)illuminate(g,node,survey.progress);
   if(!read&&near(node.x,GROUND,245))window.LeafWorkMotion?.prepare?.(p,custom.gender,'explore',tool('explore'));
   if(!read&&near(node.x)){
    const t=condition('explore');
    const hint=t.left?Story.control('talk')+' · 길돌 조사 · 탐사경 '+t.left+'/'+t.max:'탐사경 수리 필요';
    LeafRoads.fieldPrompt(node,survey?(survey.waitSince!=null&&!survey.progress?'탐사경 준비 중…':'길돌 조사 '+Math.floor(survey.progress*100)+'%'):hint,t.left?'#d0f7a5':'#ffc493',survey?.progress);
   }
  }
  // Kyle walks across the oak and festival square during these scenes.
  if(m?.storyId==='boriyeoul'&&StoryEvents.active())return;
  for(const n of people(m)){
   if(Math.abs(n.x-cam-W/2)>W/2+100)continue;
   const img=art(n.id),x=n.x,h=128,w=Math.round(h*(img.naturalWidth||1)/(img.naturalHeight||1));
   if(!img.naturalWidth)continue;
   g.save();g.translate(x,n.y);
   g.fillStyle='#2d162555';g.beginPath();g.ellipse(0,0,32,5,0,0,2*Math.PI);g.fill();
   if(p.x<x)g.scale(-1,1);
   g.imageSmoothingEnabled=false;
   const rise=Math.round(Math.sin(performance.now()*.002+x));
   g.drawImage(img,-Math.floor(w/2),1-h+rise,w,h-rise);
   g.restore();
   const state=data(n.kind);
   Story.npcName(g,n.who,x,n.y-144,undefined,!state?'sideOffer':ready(n.kind)?'report':null);
  }
 }
 // Follow the actual local connections. The harvest fields share a chapter
 // ID despite belonging to two towns, and their map indices are not in order.
 function linkedArea(here,accept){
  const seen=new Set([here]),queue=[here];
  for(const m of queue){
   const links=m?.harvest?.links?.length?m.harvest.links:m?.localLinks?.length?m.localLinks:m?.fieldLinks;
   if(!links)continue;
   // Prefer the road out of town on a tie. A spent stone is never chosen.
   for(const edge of [...links].sort((a,b)=>a.x-b.x)){
    const next=MAPS[Story.ids[edge.to]];
    if(!next||seen.has(next))continue;
    seen.add(next);
    if(accept(next))return Story.ids[next.storyId];
    if(next.harvest||next.prairie||next.rabbit)queue.push(next);
   }
  }
 }
 function deskFor(here,market){
  if(centers[here?.storyId])return p.map;
  if(here?.harvest){
   const near=linkedArea(here,m=>centers[m.storyId]);
   if(near!=null)return near;
  }
  if(here?.journey?.job===p.job&&centers[here.journey.key])return Story.ids[here.journey.key];
  if(here?.journey&&here.journey.key===window.LeafJobChapters?.paths?.[p.job]?.[0])return Story.ids[market];
 }
 // Choose an accessible field for the map pin, including a fresh second
 // inscription. Returning a town for an unfinished harvest sends players back
 // to its vendor. Prefer the current field and the same leg of the journey.
 function fieldFor(kind,desk){
  const here=current(),homeMap=MAPS[desk];
  const valid=m=>m&&!m.retiredFirstJob&&LeafRoads.fieldEligible?.(m)&&
   (kind==='explore'?!readStone(m)&&!!monument(m):LeafRoads.gatherNodes(m).some(n=>profession(n.kind)===kind));
  if(valid(here))return p.map;
  if(!p.secondJob&&(here?.harvest||here?.prairie||here?.rabbit)){
   const local=linkedArea(here,valid);
   if(local!=null)return local;
  }
  const j=here?.journey?.key||homeMap?.journey?.key||window.LeafJobChapters?.paths?.[p.job]?.[0];
  const chapter=here?.finale?.chapter??p.story?.journal?.finale?.chapter??0;
  const near=m=>p.secondJob?m?.finale?.chapter===chapter:
    (here?.prairie||here?.rabbit||homeMap?.storyId==='caldeonCity')?(m?.prairie||m?.rabbit):j&&m?.journey?.key===j;
  let id=MAPS.findIndex(m=>near(m)&&valid(m));
  // A character who has just reached a camp can survey the first road two
  // levels before the second one. Don't send them back to the first job.
  if(id<0&&campDesk(homeMap)&&kind==='explore'&&tool(kind)){
   for(let stage=1;stage<=3;stage++){
    const next=Story.ids['finale_'+chapter+'_'+stage],m=MAPS[next];
    if(m?.finale?.stage===stage&&m.finale.chapter===chapter&&p.level<m.min&&!readStone(m)&&
       !m.retiredFirstJob&&LeafRoads.gatherNodes(m).length&&stoneSite(m))return next;
   }
  }
  if(id<0)id=MAPS.findIndex(valid);
  return id<0?desk:id;
 }
 function log(){
  if(!eligible())return [];
  const [where,,name,market,marketName]=home[p.job],intro=guild().introduced;
  const m=Story.ids[where];if(!Number.isInteger(m))return [];
  const rows=[{id:'guild:letter',type:'side',title:'세 사람의 초대',npc:name,level:15,map:m,region:MAPS[m].name,
   description:name+'의 전갈이 왔다. '+MAPS[m].name+'에서 생활 기술에 관한 이야기를 듣자. 이미 길을 떠났다면 가까운 마을의 광부, 채집가 또는 탐험가가 전갈을 읽어 준다.',
   objectives:[{label:name+'의 전갈 확인',count:Number(!!intro),total:1}],status:intro?'completed':'active',claimed:!!intro,reward:null}];
  const areaMap=current(),campIndex=areaMap?.finale&&Story.ids['finale_'+areaMap.finale.chapter+'_0'];
  const camp=Number.isInteger(campIndex)&&campDesk(MAPS[campIndex])?campIndex:null;
  if(!intro&&camp!==null)Object.assign(rows[0],{
   map:camp,region:MAPS[camp].name,requestMap:m,targetNpcId:'otto',
   description:name+'의 전갈을 원정 대장간에서 읽을 수 있습니다. 보급품 탭에서 광부, 채집가, 탐험가 중 한 사람에게 말을 거세요.',
   objectives:[{label:'대장간 보급품 · 전갈 읽기',count:0,total:1}]});
  const localDesk=camp??deskFor(areaMap,market);
  if(!intro&&camp===null){
   // A player who has passed the first town can read the same letter locally.
   const reader=letterReader(localDesk,market,where);
   if(reader)Object.assign(rows[0],{map:localDesk,requestMap:m,region:MAPS[localDesk].name,npc:reader.who,
    npcId:'guild_'+reader.id,guildArt:reader.id,objectives:[{label:reader.who+'에게 전갈 받기',count:0,total:1}]});
  }
  if(intro)for(const kind of kinds){
   const a=roster[kind],r=data(kind),finished=r?.paid,back=ready(kind);
   const from=Story.ids[r?.from];
   const desk=localDesk??(centers[r?.from]?from:Story.ids[market]);
   const person=visiting(MAPS[desk],kind)||people(MAPS[desk]).find(n=>n.kind===kind);
   if(!person)continue;
   const doing=r&&!back&&!finished;
   const repairFirst=doing&&worn(kind);
   const pending=kind==='mine'?[1,2]:[0,3];
   const source=doing&&!repairFirst&&camp!==null&&kind!=='explore'&&
    window.LeafRoads?.resourceRoute?.(areaMap.finale.chapter,node=>
     node.kind===pending[0]&&!r.a||node.kind===pending[1]&&!r.b);
   const area=source?Story.ids[source.map.storyId]:doing&&!repairFirst?fieldFor(kind,desk):desk;
   const resource=source&&window.LeafMaterials?.get(source.node.itemId);
   const point=resource&&(source.wait?' · '+source.wait+'초 후':area!==p.map?'':Math.abs(p.x-source.node.x)<67?
    ' · '+Story.control('talk'):(source.node.x<p.x?' · 왼쪽':' · 오른쪽'));
   const unlock=camp!==null&&kind==='explore'&&doing&&!repairFirst&&MAPS[area]?.finale&&p.level<MAPS[area].min?
    'Lv. '+MAPS[area].min+'부터 길돌 조사 가능':'';
   const label=kind==='mine'?['광석 채광','수정 채광']:['약초 채집','마른 가지 채집'];
   const objectives=kind==='explore'?[{label:'다른 사냥터의 길돌 조사',count:counts(kind),total:2}]:
    label.map((key,i)=>({label:key,count:Number(!!r?.[i?'b':'a']),total:1}));
   rows.push({id:'guild:'+kind,type:'side',title:a.title,level:15,npc:person.who,npcId:'guild_'+person.id,guildArt:person.id,
    map:area,requestMap:desk,region:doing&&!repairFirst&&area===desk?'가까운 사냥터':MAPS[area].name,
    ...(unlock?{fieldNote:unlock}:{}),
    ...(resource?{fieldNote:resource.name+point}:{}),
    ...(person.y<GROUND&&back?{fieldNote:'큰 참나무 밧줄 위 · '+person.who}:{}),
    ...(repairFirst?{fieldNote:(camp!==null?'원정 대장간 보급품 · ':person.y<GROUND?'큰 참나무 밧줄 위 · ':person.who+' · ')+a.tool+' 무료 수리'}:{}),
    ...(camp!==null&&!doing?{targetNpcId:'otto',fieldNote:'원정 대장간 → 보급품 → '+a.name}:{}),
    description:(unlock?MAPS[area].name+' · '+unlock+'. ':'')+(person.y<GROUND?'보리여울 광부는 큰 참나무의 밧줄을 타고 올라가면 만날 수 있어요. ':'')+(r?'초급 '+a.tool+' 지급 완료. ':'수락 즉시 초급 '+a.tool+' 장착. ')+a.hint+'. 사냥터에서 대상 옆에 서서 '+Story.control('talk')+' 키를 누르세요. '+(repairFirst?'지금은 '+a.tool+' 내구도가 0이에요. '+person.who+'에게 말을 걸어 무료로 수리하세요. ':'')+(camp!==null?'원정 대장간의 보급품 탭에서 '+a.name+'에게 실습을 신청하거나 보고할 수 있어요.':'실습 후 '+(MAPS[desk].name||marketName)+' 또는 가까운 마을의 '+a.name+'에게 보고하세요.'),
    status:finished?'completed':back?'ready':r?'active':'available',objectives,claimed:!!finished,reward:{coins:200,xp:0,items:[]}});
  }
  return rows;
 }
 function labTools(){
  const market=Object.fromEntries(Object.entries(home).map(([job,row])=>[job,row[3]]));
  return [{id:'guild:letter',title:'세 사람의 초대',market},
   ...kinds.map(role=>({id:'guild:'+role,title:roster[role].title,role,market,side:true}))];
 }
 return Object.freeze({labTools,tools,tool,buyTool,atTool,condition,repair,visitors,visit,smithMark,tick,advance,draw,markers,motion,workAlpha,interruptOnHit,log,canUse,profession,wearText,harvest,speed,art,people,monument,talk});
})();
