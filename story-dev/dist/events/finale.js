'use strict';
window.LeafFinale=(()=>{
 const {rows,lines,ending,origins}=LastLeaf;
 const atlas=new Map();
 function artFor(c,type){
  if(typeof Image==='undefined')return;
  const key=type+'-'+c;
  if(!atlas.has(key)){
   const image=new Image();image.src='assets/story/finale/'+key+'.webp';
   atlas.set(key,image);
   if(atlas.size>5)atlas.delete(atlas.keys().next().value);
  }
  return atlas.get(key);
 }
 const foeFeet=[[165,166,166,165,164,162,148,166,162,162,162,162,161,156,159,162],[163,159,159,163,157,154,151,139,155,153,149,153,156,147,152,162],[161,164,166,166,158,159,141,161,155,155,155,155,156,148,156,158],[166,164,166,166,160,160,152,160,157,155,149,158,159,150,159,165],[164,159,161,163,164,154,151,160,161,166,167,166,157,150,155,158],[173,166,156,153,167,157,162,156,171,170,170,169,161,147,161,166],[170,170,170,168,169,169,169,169,172,172,173,172,165,155,164,165],[167,167,165,167,165,161,148,167,165,165,164,165,162,157,164,166],[169,168,166,167,159,156,161,163,163,163,163,163,161,157,161,161],[169,169,169,169,169,167,169,169,167,168,168,167,165,165,164,165],[167,165,166,161,162,157,149,162,160,161,159,161,157,156,155,156],[164,164,164,164,159,159,159,159,158,158,158,158,161,155,159,156],[165,165,165,165,164,162,141,162,164,163,163,164,161,150,161,161],[168,165,166,160,161,154,149,154,158,149,148,155,162,147,156,157],[162,162,163,163,159,159,158,158,158,158,158,158,157,153,158,160],[161,161,160,160,158,157,156,159,155,155,155,155,156,146,164,167],[165,158,155,167,162,156,142,162,160,157,157,160,159,134,165,165],[166,166,166,165,159,159,155,134,159,159,159,159,160,161,154,154]];
 const roles=['rush','guard','ambush','ink','fly','light','archer','guard','fly','close','rush','archer','ambush','light','guard','close','ink','fly'];
 const feet=[[249,249,249,250,243,243,243,243,247,247,248,248,245,246,246,246],[246,246,246,246,245,245,245,245,245,245,246,245,239,245,244,244],[248,248,246,245,226,228,227,228,212,211,212,211,208,208,211,211],[254,254,254,254,246,244,244,246,239,239,239,239,235,232,233,234],[261,261,262,264,248,248,249,247,249,249,249,249,243,243,243,252],[267,270,266,266,270,266,267,253,265,260,251,266,261,258,260,273]];
 function drawKeeper(m,c){
  const boss=m.finaleBoss,n=boss?c:m.foe;
  const sprite=artFor(n,boss?'boss':'foe');if(!sprite?.naturalWidth)return;
  const action=m.warn||m.strikeEnd>time;
  const row=!m.alive?3:action?0:m.walking?1:2;
  const frame=row===3?Math.max(0,Math.min(3,Math.floor((.9-m.death)*5))):row===0?m.warn?Math.min(2,Math.floor(3*(1-m.warn.t/m.warn.delay))):3:Math.floor((time+m.seed)*(row===1?7:3))%4;
  const size=boss?[248,235,248,246,233,226][c]:m.elite?137:107;
  const side=boss?288:192,foot=(boss?feet:foeFeet)[n][row*4+frame];
  const lift=m.role==='fly'&&m.alive?Math.round(13+Math.sin(time*3+m.seed)*8):0;
  ctx.save();ctx.translate(m.x,Math.floor(m.y)-lift);ctx.scale(m.facing===1?-1:1,1);
  if(m.hurt>.17)ctx.filter='brightness(1.55)';
  if(!boss&&m.alive)ctx.globalAlpha*=globalThis.LeafGuild?.workAlpha?.(m,m.elite?48:38)??1;
  ctx.drawImage(sprite,frame*side+2,row*side+2,side-4,side-4,-size/2,-Math.round(size*(foot-2)/(side-4)),size,size);
  if(m.alive&&m.ward>time){
   ctx.strokeStyle='#91ecff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-41,49,0,Math.PI*2);ctx.stroke()
  }
  if(m.alive&&m.mend>time){
   ctx.fillStyle='#7dff83';ctx.fillRect(-3,-93,6,20);ctx.fillRect(-10,-86,20,6)
  }
  ctx.restore();
 }
 const art=['archer/trail','archer/moss','archer/ravine','archer/heart','mage/alley','mage/canal','mage/plaza','mage/vault','fighter/bamboo','fighter/court','fighter/pass','fighter/peak','warrior/yard','warrior/armory','warrior/gate','warrior/citadel'];
 const palette=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[3,5,14,7],[2,4,10,15]];
 const relics=['명부 조각','봉인된 편지','밤나무 바퀴살','신호화로','낡은 문고리','검은 잎맥'];
 const letters=[
  ['barley_betty','베티','물에 젖은 주소','빨래줄의 쪽지','동생은 글을 몰라서 집으로 오는 길을 그림으로 그렸어요. 강가에서 날아간 그림 세 장만 찾아 주실래요?','아, 봐요! 대문 옆에 그려 놓은 작은 사람. 이게 바로 저예요.'],
  ['mol','수리공 몰','종이등에 불을','꺼진 유리등','등불이 꺼지면 이 골목은 끝없이 길어져. 내가 심지를 갈 동안 높은 곳의 등불을 켜 주겠나?','돌아오는 길이 보이는군. 이 골목 끝에서 자그마치 사흘을 헤맸어.'],
  ['barley_theo','테오','뒤처진 짐마차','바퀴의 흔적','아버지 마차만 아직 안 왔어요. 산길 높은 바위에 바퀴 자국이 있는지 살펴 주세요.','가운데가 한번 끊겼다고요? 그게 아버지 바퀴예요! 저 고갯길로 가면 되겠네요!'],
  ['lin','신호수 린','마지막 당번','초병의 인식표','마지막까지 성을 지킨 분들 이름을 알고 싶어요. 무너진 감시탑에 남은 인식표를 찾아 줄래요?','이제 실종자 대신 한 사람씩 이름을 적을 수 있어요. 그분들 가족에게 제가 갈게요.'],
  ['barley_marta','요리사 마르타','겨울에 여는 찻집','설화나무 열매','언 손을 녹여 줄 차를 끓이려는데, 설화나무는 꼭 높은 데서만 자라네. 서리 맺힌 열매를 세 알 따 줄래?','한 잔은 자네 거야. 차가 식을 때까지는 여기 앉아 쉬어도 좋단다.'],
  ['gara','퇴역병 가람','내일로 보낸 편지','빈 편지함','나무가 우리 편지를 오늘 아침으로만 되돌려 보내. 가지 끝의 편지함 셋을 내일 쪽으로 돌려 놓겠나?','자네가 돌아오면 내가 제일 먼저 편지를 부치겠네. 기다리는 사람이 한둘이어야지.']
 ];
 const sites=map=>map.platforms.filter(b=>b.y>GROUND-140).slice(0,3).map(b=>[b.x+b.w/2,b.y]);
 const homes={warrior:'dawnwall',mage:'vowelspring',archer:'nightpine',fighter:'openhand'};
 const home=()=>MAPS.findIndex(m=>m.journey?.key===homes[p.job]&&m.journey.i===0);
 const id=(c,s)=>'finale_'+c+'_'+s,idx=(c,s)=>Story.ids[id(c,s)];
 const now=()=>MAPS[p.map],near=x=>Math.abs(p.x-x)<=98&&Math.abs(p.y-GROUND)<20;
 const pos=[740,1590,2430],min=(c,s)=>30+c*5+[0,0,2,3,5][s],goal=(c,s)=>current()?.books?.[c]?.patrols?[0,95+c*10,0,115+c*15,1][s]:[0,42+c*4,0,55+c*5,1][s];
 // Existing assignments retain their counts, field toughness and reward schedule.
 const echoes=[
  ['둑을 두드리는 발','여울을 가르는 등껍질','종을 품은 진흙'],
  ['지워진 번지','금 간 유리 종','돌아온 소인'],
  ['마지막 보초','돌개바람','고갯길의 선봉'],
  ['끊어진 호각','녹슨 면갑','무너진 깃대'],
  ['서리 먹은 가지','잃어버린 별자리','잠든 불씨'],
  ['지워진 첫 줄','검은 여백','동틀 녘의 파수꾼']
 ];
 // Three observations per region. The specimen and the regular monster
 // share a single bestiary row, its artwork and its lifetime kill count.
 const observations=[
  ['선을 밟지 않고 둑을 두들겼다. 귀를 대니 건너편에서 두 번, 같은 박자로 답이 왔다.',
   '등껍질에 곱게 감은 실이 남았다. 나룻배에서 아이들 손목에 묶어 주던 색이다.',
   '진흙을 물에 씻자 깨진 종의 혀가 나왔다. 줄을 당기지 않아도 가끔 린의 목소리로 운다.'],
  ['항아리를 기울이니 검은 글씨가 흘렀다. 한 집의 번지만 세 번이나 덧썼다.',
   '산산이 흩어진 방울을 피오의 종이에 모았다. 햇살을 비추자 종이 위에 작은 창문이 열렸다.',
   '타고 남은 심지에 동그란 소인이 찍혀 있다. 편지를 배달한 날짜가 늘 내일이다.'],
  ['대나무 끝을 세 번 두드렸다. 안개가 걷힌 뒤에도 혼자 교대 신호를 기다리고 있었다.',
   '두 앞발로 돌을 밀어 바람을 막고 있었다. 돌 뒤에는 마차가 지나갈 만큼 길이 남았다.',
   '바람을 거슬러 맨 앞에서 날았다. 뒤에 아무도 없는데도 자꾸 뒤를 돌아보았다.'],
  ['속을 채운 짚에서 호각이 나왔다. 입에 대자 아주 멀리서 문이 열리는 소리가 났다.',
   '면갑 안쪽을 닦아 보니 아이가 그린 해가 있었다. 어둠 속에서도 잘 보이라고 노랗게 칠했다.',
   '창에 감긴 천은 성문 위의 깃발 조각이다. 찢어진 자리마다 누군가의 이름이 수놓여 있다.'],
  ['얼어붙은 뿌리가 다른 나무의 가지를 감싸고 있었다. 품속의 눈 하나만은 푸르렀다.',
   '방울 안에 떠 있는 별을 이어 보았다. 밤마다 야영지로 돌아오는 길과 꼭 닮았다.',
   '창자루 끝의 재를 걷어 내니 아직 불씨가 남았다. 가람은 두 손을 모아 한참 바람을 막았다.'],
  ['가장자리는 다 갉아먹고 첫 줄만 남겼다. 그날 아침, 햇살잎 마을은 맑음.',
   '잉크병을 기울여도 아무것도 흐르지 않았다. 빈 종이를 받치자 내 이름이 나타났다.',
   '학이 날아간 자리에 흰 깃이 한 장 남았다. 깃촉에는 아직 쓰지 않은 문장만큼 잉크가 묻었다.']
 ];
 const tactics=['둑을 타고 오는 충격파를 뛰어넘으세요.','세 줄의 먹물 사이로 피하세요.','돌진 방향이 정해지면 뒤로 돌아가세요.',
  '두 창날 사이로 파고드세요.','발밑에 표식이 생기면 옆으로 피하세요.','발밑과 반대편에 생기는 거울 낙인을 피하세요.'];
 function leaderNote(hero,row){
  if(row?.key!=='finale'||row.kind!=='field')return;
  const c=row.chapter,k=row.stage-1,name=echoes[c]?.[k];
  if(!name)return;
  const record=hero?.story?.monsterBook?.entries?.[row.id];
  const count=Number.isSafeInteger(record?.leaders)&&record.leaders>0?record.leaders:0;
  const b=hero?.story?.journal?.finale?.books?.[c];
  const here=hero===p&&now()?.storyId+'_mob'===row.monsterId;
  const alive=here&&mobs.some(m=>m.alive&&m.echo);
  const hint=alive?'금빛 왕관이 보이는 몬스터를 찾아보세요.':here&&waitingLeader?.mobs===mobs?'잠시 후 같은 층에 나타나요.':b?.step===6&&b.boss?'다시 입장하면 지상에 나타나요.':b?.patrols&&b.step>=1&&b.step<5?
   '이곳에서 '+(25-((b.trail?.[row.stage]||0)%25))+'마리 더 처치하면 등장 기회가 있어요.':'지역 의뢰를 마치고 다시 찾아오세요.';
  return {name,count,hint,tactic:tactics[c],note:count?observations[c][k]:''};
 }
 const warnings=[
  '물속에서 종이 세 번 울리면 발밑을 봐요. 둑을 타고 파도가 올라와요.',
  '먹물이 튀면 얼룩이 세 군데 생겨요. 제일 가까운 빈 곳으로 피하세요.',
  '뒤에서 날갯소리가 들리면 한 발 비켜요. 한번 달려들면 방향을 못 틀거든요.',
  '창병들이 양쪽을 동시에 찌른다. 창끝을 보지 말고 그 사이로 들어가.',
  '붉은 자국을 봐. 발을 떼면 원래 서 있던 자리에 떨어지거든.',
  '잉크가 네 그림자를 베낄 거야. 반대편까지 살펴. 빈자리가 보일 거다.'
 ];
 const current=()=>p.story?.journal?.finale;
 const permitted=()=>!!(p.story&&p.job&&p.secondJob&&p.level>=30);
 const record=(s,c)=>s.books[c]??={step:0,first:0,last:0,clues:[],boss:0};
 const dest=(c,s)=>s.step===5||s.step===6?0:s.step;
 let pending=null,hover=0;
 // Three low investigation sites, a sheltered grove entrance, a long
 // fighting lane and an upper crossing. All rises fit an ordinary jump.
 // Coordinates are percentages between the two clear portal landings.
 const ridges=[
  [[0,26],[36,64],[73,100],[33,90],[18,56]],
  [[0,32],[40,58],[67,100],[45,99],[26,72]],
  [[0,24],[31,69],[78,100],[38,88],[12,50]],
  [[0,30],[39,72],[81,100],[44,97],[20,61]],
  [[0,21],[30,56],[64,100],[27,81],[8,45]],
  [[0,29],[37,62],[70,100],[40,96],[19,80]],
  [[0,25],[32,53],[62,100],[28,78],[14,61]],
  [[0,33],[42,70],[77,100],[41,87],[24,55]],
  [[0,27],[35,68],[76,100],[49,99],[15,68]]
 ];
 // Keep the old population, including the original number of elite rolls.
 const populations=[16,18,11,21,14,18,12,19];
 function ridge(m){
  const {chapter:c,stage}=m.finale,seed=c*3+stage-1,mirror=seed>=9;
  const [left,center,right,long,top]=ridges[seed%9],rise=111+seed%5;
  const point=n=>390+Math.round((m.width-780)*n/100);
  function shelf([a,b],level){
   const x=point(mirror?100-b:a);
   return {x,y:GROUND-level*rise,w:point(mirror?100-a:b)-x};
  }
  const low=[left,center,right].map(pair=>shelf(pair,1)).sort((a,b)=>a.x-b.x);
  const perch=shelf([left[0]+2,left[1]-2],2),span=shelf(long,2),peak=shelf(top,3);
  m.platforms.push(...low,perch,span,peak);
  const climbs=[];
  function climb(type,b,base,x){
   climbs.push({id:m.storyId+'-'+type+'-'+climbs.length,type,x,top:b.y,bottom:base});
  }
  // Stop on the outside shelves, clear of both the investigation and
  // the grove portal. The third climb is between the two highest decks.
  climb('ladder',low[0],GROUND,low[0].x+90);
  climb('rope',low[2],GROUND,low[2].x+low[2].w-90);
  const start=Math.max(span.x,peak.x),end=Math.min(span.x+span.w,peak.x+peak.w);
  climb(seed%2?'ladder':'rope',peak,span.y,Math.round(start+(end-start)*.29));
  m.traversal={climbs,movers:[]};
  const count=m.platforms.map(b=>b===span?3:1);
  for(let n=8;n<populations[c+stage-1];n++){
   let next=-1,score=0;
   m.platforms.forEach((b,i)=>{
    const room=b.w/(count[i]+1);
    if(count[i]<5&&room>score){next=i;score=room}
   });
   count[next]++;
  }
  const slots=[],groundCount=Math.ceil((m.width-870)/225);
  for(let i=0;i<groundCount;i++){
   let x=560+Math.round((m.width-1120)*i/(groundCount-1));
   const clue=stage===2&&pos.find(q=>Math.abs(q-x)<76);
   if(clue)x=clue+(x<clue?-76:76);
   slots.push([x,GROUND]);
  }
  m.platforms.forEach((b,i)=>{
   for(let k=0;k<count[i];k++){
    let x=b.x+Math.round((k+.5)*b.w/count[i]);
    const mid=Math.round(b.x+b.w/2);
    if((b===perch||stage===2&&low.includes(b))&&Math.abs(x-mid)<90)x=mid+90;
    const exit=climbs.find(a=>(b.y===a.top||b.y===a.bottom)&&Math.abs(x-a.x)<75);
    if(exit)x=exit.x+(exit.x<b.x+b.w/2?75:-75);
    slots.push([x,b.y]);
   }
  });
  m.finale.slots=slots;
 }
 function install(maps,ids){
  if(ids[id(0,0)]!=null)return;
  for(const r of rows)for(let stage=0;stage<5;stage++){
   const c=r.chapter,key=id(c,stage),n=stage===0?0:stage-1;
   const [job,artName]=art[palette[c][n]].split('/');
   const field={job,art:artName,size:stage===4?150:78};
   if(stage===0){
    const [townJob,townArt]=art[[1,6,9,14,0,7][c]].split('/');
    Object.assign(field,{job:townJob,art:townArt});
   }
   const width=stage===0?2220:stage===4?1710:3200+((c+stage)%3)*260;
   const platforms=[];
   const m={storyId:key,name:r.places[stage],mob:r.monsters[n],range:'Lv.'+min(c,stage),min:min(c,stage),width,platforms,
    music:stage===0?'rest'+c:stage===4&&c===5?'memory6':stage===4?'kingCourt':'memory'+c,finale:{chapter:c,stage,field,region:r.places[0]},skin:0,groundY:GROUND,npcs:[],localLinks:[]};
   if(stage&&stage<4)ridge(m);
   if(!stage){
    m.npcs=[{x:400,y:GROUND,npcId:'otto',npcName:'원정 대장간'},{x:650,y:GROUND,npcId:r.speaker[0],npcName:r.speaker[1]},{x:850,y:GROUND,npcId:letters[c][0],npcName:letters[c][1]}];
    window.LeafExpeditionShop?.install(m);
    m.spring={id:'spring_'+key,x:1040,y:GROUND,rangeX:c>=4?75:90,rangeY:25,art:'roots',name:r.places[0]+' 생명의 샘',regionId:key,baseY:GROUND,soundRangeX:740};
    Windhaven.data.springs[m.spring.id]=m.spring;
   }
   if(stage||c)m.localLinks.push({x:150,to:stage?id(c,stage-1):id(c-1,4),dir:-1,arrival:stage===1?1890:stage?maps[ids[id(c,stage-1)]].width-310:1400});
   if(stage<4||c<5)m.localLinks.push({x:width-150,to:stage===4?id(c+1,0):id(c,stage+1),dir:1,arrival:310});
   m.leafField=renderer(m);ids[key]=maps.push(m)-1;
  }
  window.LeafGroves?.install(maps,ids,renderer);
  window.LeafPassage?.install(maps,ids,renderer,artFor);
  window.LeafTwinRoads?.install(maps,ids,renderer);
 }
 // Native source rows at the walking surface (floor, large ledge).
 // The grass and stone silhouettes above the surface are decoration.
 const surfaces={
  trail:[36,47],moss:[36,56],ravine:[39,48],heart:[36,55],
  alley:[10,10],canal:[10,10],plaza:[10,10],vault:[10,10],
  bamboo:[36,18],court:[15,19],pass:[46,60],peak:[22,24],
  yard:[38,15],armory:[10,16],gate:[19,18],citadel:[10,13]
 };
 function paintShelf(g,tile,b,foot){
  const sw=tile.naturalWidth,sh=tile.naturalHeight;
  if(!sw||!sh)return;
  const width=Math.min(b.w,Math.floor(sw*Math.min(1,74/(sh-foot))));
  const scale=width/sw,height=sh*scale,y=b.y-Math.round(foot*scale);
  if(width===b.w){g.drawImage(tile,0,0,sw,sh,b.x,y,width,height);return}
  // Keep both original ends. Reflect the interior in pairs before rejoining
  // the right end, so even an odd final width ends at the same source seam.
  const left=Math.floor(width*(.69+(b.x%7)*.015)),right=width-left;
  function band(from,x,w,flip){
   if(flip){g.save();g.translate(x+w,0);g.scale(-1,1)}
   g.drawImage(tile,from/scale,0,w/scale,sh,flip?0:x,y,w,height);
   if(flip)g.restore();
  }
  band(0,b.x,left);
  let x=b.x+left,extra=b.w-width;
  while(extra>=2){
   const len=Math.min(Math.floor(width*(.35+(x%19)*.009)),Math.floor(extra/2));
   band(left-len,x,len,true);band(left-len,x+len,len);
   x+=len*2;extra-=len*2;
  }
  band(left-extra,x,right+extra);
 }
 function terrain(g,m,view,w){
  const field=m.finale.field,[surface,foot]=surfaces[field.art];
  const floor=trainingFieldImage(field,'floor');
  if(floor?.naturalWidth){
   const tile=floor.naturalWidth-16,y=GROUND-surface,h=floor.naturalHeight;
   const shade=g.createLinearGradient(0,y+h-40,0,y+h);
   shade.addColorStop(0,'#14172500');shade.addColorStop(1,'#141725');
   g.fillStyle='#141725';g.fillRect(view,GROUND+16,w,H-GROUND);
   for(let i=Math.floor(view/tile);i*tile<view+w;i++){
    g.save();g.translate(i*tile+(i%2?tile:0),y);
    if(i%2)g.scale(-1,1);
    g.drawImage(floor,8,0,tile,h,0,0,tile,h);g.restore();
   }
   g.fillStyle=shade;g.fillRect(view,y+h-40,w,40);
  }
  if(!m.platforms.length)return;
  const tileArt=trainingFieldImage(field,fieldLedgePart(field,500));
  if(tileArt?.naturalWidth)for(const b of m.platforms)
   if(b.x<view+w&&b.x+b.w>view)paintShelf(g,tileArt,b,foot);
 }
 function renderer(m){
  const {field,stage,chapter:c}=m.finale;
  function images(){
   const parts=new Set(['floor']);
   if(m.platforms.length)parts.add(fieldLedgePart(field,500));
   return [artFor(c,stage===0?'town':stage===4?'sanctum':'horizon'),stage===4?artFor(c,'boss'):stage>=1&&stage<=3&&artFor(c*3+stage-1,'foe'),...Array.from(parts,k=>trainingFieldImage(field,k)),...m.npcs.map(n=>LeafGateCast.image(n.npcId)),...(!stage?[Windhaven.springImage()]:[])].filter(Boolean);
  }
  function draw(g,view,w,t){
   const bg=artFor(c,stage===0?'town':stage===4?'sanctum':'horizon');
   g.fillStyle='#172339';g.fillRect(0,0,w,H);
   if(bg?.naturalWidth){
    const h=620,scale=Math.min(bg.naturalWidth/w,bg.naturalHeight/h,1.25);
    const sw=w*scale,sh=h*scale;
    const x=Math.round(Math.max(0,Math.min(1,view/Math.max(1,m.width-w)))*(bg.naturalWidth-sw));
    const y=Math.round((bg.naturalHeight-sh)*(stage===0 ? .42 : .3));
    g.drawImage(bg,x,y,sw,sh,0,0,w,h);
   }
   g.fillStyle=['#27678830','#45308a32','#ec933624','#6d211e3a','#13244262','#1a082c70'][c];g.fillRect(0,0,w,H);
   const offset=Math.round(view);g.save();g.translate(-offset,0);terrain(g,m,offset,w);g.restore();
   g.fillStyle=['#c7ff9a','#a5f2ff','#fff2bd','#ffae69','#e0f4ff','#dfaeff'][c];
   for(let i=0;i<32;i++){
    const x=((i*157+t*(10+c*2)-view*.45)%w+w)%w,y=(i*49+Math.sin(t+i)*21)%560;
    g.globalAlpha=.46+.29*Math.sin(t*2+i);g.fillRect(Math.round(x),Math.floor(y),i%3+1,2);
   }
   g.globalAlpha=1;return true;
  }
  return {images,draw,slime:()=>false,enter(){},burst(){}};
 }
 function restore(){
  if(!permitted())return;
  const place=Story.ids[p.story.place];
  if(MAPS[place]?.finale)p.map=place;
 }
 function begin(){
  if(!started||!permitted()||menuOpen||typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit||current()||StoryEvents.active())return false;
  const journal=p.story.journal??={version:1,entries:{},pins:[],muted:[]};
  journal.finale={version:1,chapter:0,books:[],ended:false};record(journal.finale,0);
  loadMap(idx(0,0));msg('물길에 쓴 이름 · 신호수 린에게 말을 걸어 보세요.');return true;
 }
 const fieldXP=(level,c,patrols)=>Math.ceil(xpToNextLevel(level)/(patrols?145+14*c:58+5*c));
 function monster(map,x,y,k,boss=false){
  const {chapter:c,stage}=map.finale,level=map.min,l=level-30;
  // Only an unfinished legacy contract keeps the old monster stats. Visiting
  // the field before meeting the guide must not reward skipping the story.
  const book=current()?.books?.[c];
  const patrols=book?.patrols||!(book?.step>0&&book.step<6);
  const hp=boss?[21000,33000,50000,71000,98000,152000][c]:Math.round((390+l*25+l*l*.95)*(k%11===10?1.65:1)*(patrols?2.3+.22*c:1));
  const foe=c*3+stage-1,elite=!boss&&k%11===10;
  return {...spawn(x,y),foe,role:boss?'keeper':roles[foe],elite,name:(elite?'정예 ':'')+map.mob,level,monsterId:map.storyId+'_mob',finale:true,finaleBoss:boss,boss,fieldSlot:k,
   hp,maxHP:hp,touch:boss?[41,50,61,71,83,96][c]:Math.round(23+l*1.18),xp:fieldXP(level,c,patrols),paid:false,
   finaleRematch:!!current()?.books[c]?.boss,cd:boss?2.5:2+k%4,cycle:k,mode:stage===4?c:(stage+c)%6};
 }
 // Never transfer an unfinished wave to a different field, save or character.
 let waitingLeader=null;
 function enter(){
  waitingLeader=null;markerLabels.length=0;
  const map=now(),{stage,chapter:c}=map.finale,s=current();mobs=[];
  // Spawn between the forge and the guide, outside both interaction zones.
  // Local links still set their explicit arrival coordinates after enter().
  if(stage===0&&p.x===220)p.x=520;
  if(window.LeafTwins?.enter(map))return;
  if(window.LeafPassage?.enter(map))return;
  if(!s||!stage||map.finale.grove)return;
  const a=record(s,c);
  if(stage===4){
   // Saves remember the arena, not the active fight. Show all three choices
   // on reload, with the safe return point closest to the character.
   if(s.ended&&a.boss&&p.x===220)p.x=760;
   if(a.step===4&&p.level>=min(c,4))mobs.push(monster(map,1120,GROUND,0,true));
   return;
  }
  for(const [x,y] of map.finale.slots)mobs.push(monster(map,x,y,mobs.length));
  window.LeafFieldRescue?.enter(map,a,goal(c,stage));
  // A previously cleared field offers its missing entry without another
  // 25 kills. Use a resident ground spawn and never grow the population.
  if(a.step===6&&a.boss&&stage>=1&&stage<=3&&!p.story.monsterBook?.entries?.['finale/'+map.storyId+'_mob']?.leaders){
   const lead=mobs.filter(m=>m.base===GROUND&&!m.elite).sort((x,y)=>Math.abs(x.x-map.width/2)-Math.abs(y.x-map.width/2))[0];
   if(lead)makeLeader(c,stage,lead,false);
  }
 }
 function gateAt(m,base){
  if(m===base)return 850;
  if(!m?.spring||m.spring.dry||m.finale||['fire','ruins'].includes(m.storyId))return null;
  // Guild stalls are drawn separately from m.npcs. On a return visit the new
  // door must stay clear of them as well as the residents and local exits.
  const stalls=window.LeafGuild?.people?.(m)||[];
  const exits=[...(m.localLinks||[]),...(m.fieldLinks||[]),...(m.harvest?.links||[])];
  const occupied=[...(m.npcs||[]),...exits,...stalls,m.spring];
  for(const dx of [230,-230,410,-410,500,-500,600,-600,630,-630]){
   if(stalls.length&&exits.some(e=>Math.abs(e.x-m.spring.x-dx)<280))continue;
   const x=m.spring.x+dx;
   if(x>290&&x<m.width-290&&occupied.every(o=>Math.abs(o.x-x)>150))return x;
  }
  return null;
 }
 function returnGate(){return gateAt(now(),MAPS[home()])}
 function travelMarker(){
  if(!permitted()||!current()||now()?.finale)return;
  const x=returnGate(),target=MAPS[idx(current().chapter,0)];
  if(x!=null&&target)return {x,name:target.name};
 }
 // The expedition is reachable at a live spring or the final job town.
 // Else point to a real exit on the way, not to a distant hub on the atlas.
 function toSpring(){
  const m=now(),base=MAPS[home()];
  if(gateAt(m,base)!=null)return rows[current().chapter].places[0];
  if(m.journey&&!m.harvest){
   const town=MAPS[Story.ids[m.journey.key]];
   const door=window.LeafRoads?.routeGate?.(town)||
    window.LeafRoads?.gates?.().find(e=>MAPS[e.to]?.storyId===m.journey.key);
   if(door)return MAPS[door.to]?.name;
  }
  if(m.landingJob||m.storyId==='caldeonAcademy'){
   const door=window.LeafRoads?.gates?.().find(d=>MAPS[d.to]?.journey?.i===0);
   if(door)return MAPS[door.to].name;
  }
  const seen=new Set([m]),queue=[[m,null]];
  for(const [area,first] of queue){
   const built=area.harvest?.links?.length?area.harvest.links:area.localLinks;
   const edges=built?.length?built:area.fieldLinks?.filter(e=>window.LeafChapter?.open?.(e))||[];
   for(const edge of edges){
    const next=MAPS[edge.to==='hall'?Windhaven.indexOf?.(edge.to):Story.ids[edge.to]];
    if(!next||seen.has(next)||next.finale)continue;
    if(gateAt(next,base)!=null)return (first||next).name;
    seen.add(next);queue.push([next,first||next]);
   }
  }
 }
 function nextStop(map){
  if(!map?.finale||!current())return;
  const through=window.LeafPassage?.nextStop(map);if(through||now()?.finale?.passage)return through;
  if(now().finale?.grove)return MAPS[Story.ids[now().finale.host]].name;
  if(!now().finale)return toSpring();
  if(map===now())return;
  const f=now().finale,goal=map.finale;
  if(f.stage===4&&!goal.stage&&f.chapter===goal.chapter&&current().books[f.chapter]?.boss&&!mobs.some(m=>m.alive))
   return '중앙 금빛 표식 · 거점 귀환';
  if(!f.stage&&goal.chapter===current().chapter&&f.chapter!==goal.chapter)return window.LeafReturnRoad?.arriving?.()?'기억의 길 · 수호자 앞':'기억의 길';
  const right=goal.chapter*5+goal.stage>f.chapter*5+f.stage;
  const edge=now().localLinks?.find(e=>e.dir===(right?1:-1));
  if(edge)return gateName(edge);
 }
 // Resolve the next physical door, including a passage that replaced a
 // field link. Direct neighbours need a direction in the tracker too.
 function springExit(via){
  const m=now();
  if(!via||!m||m.finale||!permitted()||!current())return;
  // Match the same order and interaction ranges as travelPortal. A
  // Caldeon field door is narrower than a local or first-job portal.
  if(m.journey||m.landingJob||m.storyId==='caldeonAcademy'){
   const door=window.LeafRoads?.gates?.().find(e=>MAPS[e.to]?.name===via);
   if(door)return {door,ready:window.LeafRoads.gateCue?.(door)==='dropThrough'};
  }
  const local=Story.localPortals?.()||m.localLinks||[];
  if(local.length){
   const door=local.find(e=>MAPS[Story.ids[e.to]]?.name===via);
   if(door)return {door,ready:atTravelGate(door.x)};
   return;
  }
  if(!window.LeafChapter?.handlesPortal?.())return;
  const door=m.fieldLinks?.find(e=>LeafChapter.open(e)&&
   MAPS[e.to==='hall'?Windhaven.indexOf?.(e.to):Story.ids[e.to]]?.name===via);
  if(door)return {door,ready:Math.abs(p.x-door.x)<=door.rangeX&&Math.abs(p.y-door.y)<=door.rangeY};
 }
 function nextGate(via){
  const m=now(),f=m?.finale;
  if(!via)return;
  if(!f){
   // The crafting guide reads dir. Older field links only store x.
   const door=springExit(via)?.door;
   return door&&door.dir==null?{...door,dir:door.x<m.width/2?-1:1}:door;
  }
  if(f.grove||f.twins)return;
  if(f.passage)return window.LeafPassage?.nextGate?.(via);
  return m.localLinks?.find(e=>gateName(e)===via);
 }
 const gateHeight=()=>GROUND-(typeof SproutPortal==='undefined'?168:SproutPortal.height);
 // The rightmost door can be behind the scrolling tracker on small screens.
 // Use the existing proximity fade only while the portal is in range.
 function portalHint(){
  const m=now(),f=m?.finale;
  if(!f||f.passage||f.twins||f.grove||!permitted()||!current()||p.hp<=0)return;
  const door=m.localLinks?.find(e=>atTravelGate(e.x));
  const x=door?.x??(f.stage===4&&f.chapter===5?m.width-150:undefined);
  if(x==null||!atTravelGate(x))return;
  const cx=x-StoryCamera.left(),top=gateHeight()+StoryCamera.lift();
  return {left:cx-118,right:cx+118,top:top-132,bottom:top};
 }
 // Route the arrow from live book data, never from an accepted side job or
 // a cached DOM row. Rendering must not create a book or touch its receipts.
 function guidance(){
  if(!permitted()||!current())return;
  const s=current(),c=s.chapter,a=s.books?.[c],m=now(),f=m?.finale;
  if(f?.stage===4&&a&&!pending&&p.hp>0&&!p.story.huntTrip&&!mobs.some(m=>m.alive)&&
     !p.story.journal.muted?.includes('lastleaf:'+c)){
   const loot=Story.keeperLoot?.();
   if(loot)return loot;
  }
  if(!a||s.ended||a.step===6||pending||p.hp<=0||p.story.huntTrip||
     p.story.journal.muted?.includes('lastleaf:'+c)||!m||
     f?.passage||f?.twins||f?.grove)return [];
  const move=(x,text,door=false,ready=near(x),y=GROUND-248)=>{
   if(p.y<GROUND-20&&Math.abs(p.x-x)<140)return ['dropThrough','지상으로 내려가기',x,GROUND-36,'',true];
   const key=ready?(door?'dropThrough':'talk'):x<p.x?'left':'right';
   return [key,text,x,y,'',true];
  };
  const gate=(x,name)=>move(x,name+' 이동',true,atTravelGate(x),gateHeight()-98);
  if(!f){
   const marker=travelMarker();
   if(marker)return gate(marker.x,marker.name);
   const via=toSpring(),exit=springExit(via);
   return exit?move(exit.door.x,via+' 이동',true,exit.ready,gateHeight()-98):[];
  }
  if(f.stage===0&&f.chapter!==c){
   const visit=window.LeafReturnRoad?.info?.();
   if(visit&&window.LeafReturnRoad.arriving(visit)&&!visit.done){
    return move(visit.x,visit.hint,false,Math.abs(p.x-visit.x)<=50&&Math.abs(p.y-GROUND)<16);
   }
   return move(1340,'기억의 길 · '+(visit&&window.LeafReturnRoad.arriving(visit)?rows[c].places[3]:rows[c].places[0]),
    false,p.x>=1265&&near(1340),GROUND-287);
  }
  const resume=a.step===2&&f.chapter===c&&!f.stage&&window.LeafPassage?.canResume?.(c);
  if(resume)return move(650,rows[c].speaker[1]+'에게 이어가기 요청',false,Math.abs(p.x-650)<=98&&Math.abs(p.y-GROUND)<=18);
  const d=a.step===4&&p.level<min(c,4)?3:dest(c,a);
  // The passage has its own prompts inside. On the road, use its actual
  // entrance instead of leading the player past it to the clue markers.
  const passage=a.step===2&&window.LeafPassage?.hint?.(c)&&MAPS[Story.ids['passage_'+c]];
  const target=passage||MAPS[idx(c,d)];
  if(m!==target){
   if(f.chapter===c&&f.stage===4&&a.step===5&&a.boss&&!mobs.some(m=>m.alive))
    return move(760,'거점으로 귀환 · '+rows[c].speaker[1]+'에게 보고',false,near(760),GROUND-262);
   const via=nextStop(target);
   const edge=nextGate(via);
   return edge?gate(edge.x,via):[];
  }
  if(!d)return move(650,stepHint(c,a));
  if(d===2){
   const x=pos.find((x,i)=>!a.clues.includes(i));
   if(x!=null)return move(x,stepHint(c,a),false,near(x),GROUND-153);
  }
  // Combat and level gates use the pinned tally and the field's own prompts.
  return [];
 }
 const atTravelGate=x=>Math.abs(p.x-x)<140&&Math.abs(p.y-GROUND)<=20;
 function portal(){
  if(!permitted()||!current()||Story.paused||window.leafLoading||menuOpen)return false;
  if(!now().finale){
   const x=returnGate();if(x==null||!atTravelGate(x))return false;
   loadMap(idx(current().chapter,0));return true;
  }
  if(window.LeafTwinRoads?.portal())return true;
  if(window.LeafGroves?.portal())return true;
  if(window.LeafPassage?.portal())return true;
  const {chapter:c,stage}=now().finale;
  if(!c&&!stage&&atTravelGate(150)){
   const back=home();if(back>=0){loadMap(back);p.x=850;cam=cameraForPlayer();save()}else msg('귀환 지점을 찾을 수 없어요.');return true;
  }
  if(c===5&&stage===4&&atTravelGate(now().width-150)){
   loadMap(idx(5,0));return true;
  }
  return Story.useLocalPortal();
 }
 // Hints in the journal describe the two memories in a first encounter.
 // Keep the short tracker label and the player's route to the boss separate.
 const memoryTips=[
  '물 위에 이름이 빛나면 뛰어올라요. 발소리가 들릴 땐 두 물결을 차례로 지나가세요.',
  '잉크를 말릴 때는 빛 속에 잠깐 서 있어요. 봉투가 날아오면 뛰어올라 받으세요.',
  '굴러가는 바퀴를 따라 달리세요. 두 불빛이 보이면 멀리 있는 빛을 지나 작은 빛으로 돌아와요.',
  '뛰어올라 불씨를 잡고 화로에 내려서세요. 글씨가 나타나면 빛 안에서 잠시 기다려요.',
  '떨어지는 햇살을 받으세요. 두 번째 기억은 멀리 있는 빛을 지난 뒤 몸을 돌려 가까운 빛으로 돌아와요.',
  '첫 잎을 지나 다음 잎으로 뛰어올라요. 마지막에는 떠오른 잎에 닿고 뒤돌아 새싹 위에 내려서세요.'
 ];
 // A floor drop is optional. Keep the report target and reward unchanged.
 // keeperLoot omits objects already requested with the player's pickup key.
 function keeperAction(c,a){
  const f=now()?.finale;
  if(a.step!==5||f?.stage!==4||f.chapter!==c||p.hp<=0||mobs.some(m=>m.alive))return;
  const cue=Story.keeperLoot?.();
  if(!cue)return;
  const [action,label]=cue;
  const key=Story.control('pickup');
  if(key==='미지정')return label;
  if(action==='pickup')return key+' · '+label;
  return label+(action==='left'?' ←':' →');
 }
 function stepHint(c,a){
  const r=rows[c],s=a.step;
  if(s===0)return r.speaker[1]+' 만나기';
  if(s===1||s===3)return r.monsters[s-1]+' 토벌';
  if(s===2)return window.LeafPassage?.hint(c)||window.LeafEpisodes?.title(c,a)||relics[c]+' 조사';
  if(s===4)return p.level<min(c,4)?min(c,4)+'레벨 달성':r.monsters[3]+' 저지';
  return r.speaker[1]+'에게 보고';
 }
 // The second field has no mandatory hunt. Suggest a survey on the way
 // out, never a level requirement or a new destination. The last bridge
 // has its own catch-up story. Leave legacy contracts and return trips alone.
 function crossingAdvice(c,a){
  if(c===5||!a.patrols||a.step!==3||a.last||a.trail?.[3]||
     now()!==MAPS[idx(c,2)])return;
  // A fresh third patrol pays one field kill per point, two automatic
  // surveys and a completion bonus. Do not send a player back for EXP
  // that the next patrol already supplies. No optional escort assumed.
  const level=min(c,3),bonus=Math.round(xpToNextLevel(level)*.2);
  const patrol=goal(c,3)*fieldXP(level,c,true)+(a.labPaidStep>3?2:3)*bonus;
  const gap=missingXP(min(c,4))-patrol;
  if(gap<=0)return {enough:true};
  const n=a.trail?.[2]||0,unit=min(c,2),report=Math.round(xpToNextLevel(unit)*.2);
  const ready=c===0&&!a.posted&&!skipLetter(c)&&a.seals?.length===3;
  if(ready&&(n>=40||gap<=report))return {report:letters[c][1]+'에게 먼저 보고',xp:report};
  const first=report+Math.max(0,20-n)*fieldXP(unit,c,true);
  const count=c<2&&(n>=20||gap>first)?40:20;
  if(n<count)return {count};
 }
 function surveyHint(c,a,gate,advice){
  if(a.step<1||a.step>4||p.level>=60||advice?.enough||advice?.report)return;
  const field=now()?.finale;
  const local=field?.chapter===c&&field.stage>=1&&field.stage<=3&&!field.grove?field.stage:0;
  const tally=k=>a.trail?.[k]||0;
  const k=local&&tally(local)<40?local:gate&&[2,3,1].find(i=>tally(i)<40);
  if(!k)return;
  // An optional route back to an unfinished survey must not move the main quest pin.
  const showArea=gate||a.step===3&&local===2&&p.level<min(c,4);
  const area=showArea?rows[c].places[k]:'',n=tally(k),next=n<20?20:40;
  const xp=shownXP(Math.round(xpToNextLevel(MAPS[idx(c,k)].min)*.2));
  const line='선택 · '+(area?area+' ':'')+'생태 조사 '+n+'/'+next+'마리 · +'+xp.toLocaleString('ko-KR')+' EXP';
  return {line,area,n,next,xp,...(advice?.count?{recommend:advice.count}:{})};
 }
 function missingXP(target){
  let left=-(p.xp||0);
  for(let level=p.level;level<target;level++)left+=xpToNextLevel(level);
  return Math.max(0,left);
 }
 const remainingXP=target=>missingXP(target).toLocaleString('ko-KR');
 // The optional route is advice only. Keep the main destination, pins and
 // journal intact. A clue pays on its own, before the separate town report.
 // Show each option on its own, limited to the space before the level cap.
 // Keep the face value and all previously paid receipts intact.
 const shownXP=xp=>p.level<59?xp:Math.min(xp,missingXP(60));
 const prize=xp=>'+'+xp.toLocaleString('ko-KR')+' EXP';
 function nearbyHelp(c,a,gate,escort,dusk){
  const map=now(),f=map?.finale,k=f?.stage;
  if(!f||f.chapter!==c||map!==MAPS[idx(c,k)]||k>4||!gate&&a.step!==3||
     p.level>=min(c,4)||!Number.isFinite(p.x)||!Number.isFinite(p.y))return '';
  const target=min(c,4),left=missingXP(target),reached='Lv.'+target;
  const here=(x,y=GROUND,rx=80,ry=14)=>{
   if(Math.abs(x-p.x)>rx)return p.x<x?'→ ':'← ';
   if(Math.abs(y-p.y)>ry)return p.y>y?'↑ ':'↓ ';
   return (Story.control?.('talk')||keyLabel('talk','SPACE'))+' ';
  };
  const resident=!a.posted&&!skipLetter(c),n=a.seals?.length||0;
  const unit=xpToNextLevel(rows[c].level+2),report=Math.round(unit*.2);
  if(k===2&&resident&&a.seals&&n<3){
   // The player can leave the moment the last main clue is read.
   // Distinguish the nearby low platforms from those three ground sites.
   const [closest]=sites(map).filter((_,i)=>!a.seals.includes(i))
    .sort(([x],[u])=>Math.abs(x-p.x)-Math.abs(u-p.x));
   if(closest){
    const xp=Math.round(unit*.15),count=Math.ceil(left/xp);
    return here(...closest)+'낮은 발판 '+(count<=3-n?count+'곳이면 '+reached:n+'/3 · '+prize(xp));
   }
  }
  if(!gate||k!==3)return '';
  const local=[];
  function offer(marker,who,number,xp,label,radius){
   if(!marker||!number||!xp)return;
   const count=Math.ceil(left/xp),enough=count<=number;
   const text=enough?count+label+'이면 '+reached:prize(xp);
   local.push({enough,distance:Math.abs(p.x-marker.x),cue:here(marker.x,GROUND,radius,19)+who+' · '+text});
  }
  if(escort&&window.LeafEscort?.reward)
   offer(LeafEscort.marker?.(map),'기록 속 아이',3-(a.escort?.i||0),LeafEscort.reward(c),'구간',94);
  if(dusk)offer(LeafDusk.marker?.(map),'검은 잎',6-dusk.i,dusk.reward,'장면',83);
  // Finish a conversation within reach. Otherwise prefer the nearest
  // activity that alone covers the gap, before suggesting a return trip.
  local.sort((x,y)=>Number(y.distance<=80)-Number(x.distance<=80)||
   Number(y.enough)-Number(x.enough)||x.distance-y.distance);
  if(local.length)return local[0].cue;
  if(resident&&n===3&&left<=report)return rows[c].places[0]+' · '+letters[c][1]+'에게 보고하면 '+reached;
  if(resident&&a.seals&&n<3)return '← '+rows[c].places[2]+' · 낮은 발판 '+n+'/3';
  return '';
 }
 // Compare only choices in the third field. Find the fewest ordinary
 // kills, then the fewest additional activities for that result. Prefer
 // one stop when possible, or the closest NPC if either stop suffices.
 function localRoute(map,plan,finish,segments,perSegment,dusk){
  const {left,target,huntOnly}=plan;
  const scenes=dusk?6-dusk.i:0,perScene=dusk?.reward||0;
  const kills=finish(left-segments*perSegment-scenes*perScene);
  if(kills===huntOnly)return;
  let childFirst=false;
  if(segments&&scenes&&now()===map){
   const child=window.LeafEscort?.marker?.(map),leaf=window.LeafDusk?.marker?.(map);
   if(child&&leaf)childFirst=Math.abs(p.x-child.x)<=Math.abs(p.x-leaf.x);
  }
  function choice(walk,read){
   if(walk>segments||read>scenes)return;
   const xp=walk*perSegment+read*perScene;
   if(finish(left-xp)===kills)return {escort:walk,dusk:read,xp:target===60?Math.min(xp,left):xp,kills};
  }
  for(let n=1;n<=segments+scenes;n++){
   const single=childFirst?choice(n,0)||choice(0,n):choice(0,n)||choice(n,0);
   if(single)return single;
   for(let k=1;k<n&&k<=segments;k++){
    const pair=choice(k,n-k);
    if(pair)return pair;
   }
  }
 }
 // Only sources still payable BEFORE the guardian. Count field-three milestones
 // once, as part of the hunt. Do not assume kills or elite spawns in other fields.
 function preparation(c,a,escort){
  const target=min(c,4),left=missingXP(target),tasks=[],r=rows[c];
  // Keep the historical xp field for existing readers. Explicitly split
  // the next payable unit from the sum of the remaining rewards.
  const payable=value=>target===60?Math.min(left,value):value;
  const task=(stage,name,hint,xp,unit,nextXP,totalXP=xp)=>({
   map:idx(c,stage),area:r.places[stage],name,hint,xp,unit,
   nextXP:payable(nextXP),totalXP:payable(totalXP)
  });
  if(!a.posted&&!skipLetter(c)){
   const n=a.seals?.length||0,report=n===3,value=xpToNextLevel(r.level+2);
   const each=Math.round(value*.15),xp=(3-n)*each+Math.round(value*.2);
   const count=Math.ceil(left/each),finish='Lv.'+target+' 달성';
   const hint=report?(xp>=left?'보고하면 '+finish:'의뢰 보고'):
    (!a.seals?'부탁 받기 → ':'')+'낮은 발판 '+n+'/3 · '+
    (count<=3-n?count+'곳 조사하면 '+finish:xp>=left?'조사 후 보고하면 '+finish:'나머지 조사와 보고');
   tasks.push(task(!a.seals||report?0:2,letters[c][1],hint,xp,report?'보고':'단서',report?xp:each));
  }
  const perSegment=escort&&window.LeafEscort?.reward?LeafEscort.reward(c):0;
  const segments=perSegment?3-(a.escort?.i||0):0;
  if(segments){
   const count=Math.ceil(left/perSegment);
   tasks.push(task(3,'기록 속 아이','입구 쪽 지상 · '+(count<=segments?count+'구간이면 Lv.'+target+' 달성':
    '남은 '+segments+'구간'),segments*perSegment,'구간',perSegment));
  }
  const optional=tasks.reduce((sum,t)=>sum+t.xp,0);
  const tally=k=>a.trail?.[k]||0;
  const bonus=k=>Math.round(xpToNextLevel(MAPS[idx(c,k)].min)*.2);
  for(const k of [3,2,1]){
   const n=tally(k);if(n>=40)continue;
   const xp=bonus(k);
   tasks.push(task(k,'생태 조사',n+'/'+(n<20?20:40)+'마리',xp,'조사',xp,n<20?2*xp:xp));
  }
  if(target===60)for(const t of tasks)t.xp=Math.min(t.xp,left);
  const mob=MAPS[idx(c,3)],each=fieldXP(mob.min,c,a.patrols);
  function finish(gap){
   let kills=0;
   if(each>0&&gap>0){
    for(const limit of [20,40]){
     if(tally(3)>=limit)continue;
     const count=limit-tally(3)-kills;
     if(each*count>=gap)break;
     gap-=each*count+bonus(3);kills+=count;
     if(gap<=0)break;
    }
    kills+=Math.max(0,Math.ceil(gap/each));
   }
   return kills;
  }
  const kills=finish(left-optional),huntOnly=finish(left);
  const plan={left,target,tasks,optional,kills,huntOnly,mob:mob.mob,area:mob.name};
  const dusk=window.LeafDusk?.offer(c,a);
  if(segments||dusk){
   const local=localRoute(mob,plan,finish,segments,perSegment,dusk);
   if(local){
    const steps=[];
    if(local.dusk)steps.push('검은 잎 '+local.dusk+'장면');
    if(local.escort)steps.push('기록 속 아이 '+local.escort+'구간');
    plan.local={...local,label:steps.join(' + ')};
   }
  }
  if(dusk){
   plan.dusk={...dusk,steps:Math.min(6-dusk.i,Math.ceil(left/dusk.reward)),kills:finish(left-dusk.xp),together:finish(left-dusk.xp-optional)};
   const next=Math.min(left,dusk.next??dusk.reward);
   tasks.unshift(task(3,dusk.title,'오른쪽 지상 검은 잎 · '+dusk.i+'/6 · 다음 장면',next,'장면',next,dusk.xp));
  }
  if(kills<2||tally(1)>=40&&tally(2)>=40)return plan;
  // Compare the next and final milestones of each earlier field. A detour
  // without a milestone cannot beat field three per ordinary kill. Keep
  // the last field as the fallback, with its own remaining bonuses intact.
  const options=k=>[0,...[20,40].filter(n=>n>tally(k))];
  const leg=(k,count)=>{
   const map=idx(c,k),field=MAPS[map],n=tally(k);
   return {map,area:field.name,mob:field.mob,count,marks:[20,40].filter(m=>n<m&&m<=n+count)};
  };
  function compare(stops){
   let level=p.level,xp=p.xp||0,gap=left,total=0;
   const route=[];
   function earn(value){
    gap-=value;xp+=value;
    while(level<target&&xp>=xpToNextLevel(level)){xp-=xpToNextLevel(level);level++}
   }
   earn(optional);
   for(const [k,limit] of stops){
    if(!limit||gap<=0)continue;
    const min=MAPS[idx(c,k)].min,base=fieldXP(min,c,a.patrols);
    const start=tally(k);
    let n=start;
    // Match killed() and gainXP(). Within a run the rate only changes on
    // levelling, and the kill at a milestone earns its bonus before that.
    while(n<limit&&gap>0){
     const delta=Math.max(0,level-min-3);
     const rate=Math.max(1,Math.round(base*Math.max(.1,1-delta*.15)));
     const take=Math.min(limit-n,20-n%20,Math.ceil((xpToNextLevel(level)-xp)/rate));
     n+=take;
     earn(take*rate+(n%20===0?bonus(k):0));
    }
    if(n>start){route.push(leg(k,n-start));total+=n-start}
   }
   const rest=finish(gap);
   total+=rest;
   if(total>=kills||total>(plan.shorter?.kills??kills))return;
   if(rest)route.push(leg(3,rest));
   if(total===plan.shorter?.kills&&route.length>=plan.shorter.route.length)return;
   plan.shorter={kills:total,route};
  }
  for(const first of options(1))for(const second of options(2)){
   if(first||second)compare([[1,first],[2,second]]);
   if(first&&second)compare([[2,second],[1,first]]);
  }
  return plan;
 }
 // Offer the work while the player is already passing its starting point.
 // This projection never accepts a request, changes a pin or writes a reward.
 const skipLetter=c=>p.story?.journal?.muted?.includes('lastleaf:post:'+c);
 function fieldPlan(c,a,rescue,escort,advice){
  const step=a.step,f=now()?.finale;
  if(step<1||step>3||p.level>=60||f?.chapter!==c||now()!==MAPS[idx(c,f.stage)]||f.stage>3)return;
  const here=f.stage,r=rows[c],tasks=[],letter='lastleaf:post:'+c;
  const add=(k,name,hint,value,offer)=>tasks.push({map:idx(c,k),area:r.places[k],name,hint,value,offer});
  const exp=n=>prize(shownXP(n));
  const n=a.seals?.length||0,local=here===2||step===2;
  const resident=!a.posted&&!skipLetter(c);
  const [,who,title]=letters[c];
  const unit=xpToNextLevel(r.level+2);
  if(resident&&!a.seals&&(!here||local)){
   add(0,title,who+'에게 부탁 받기 · 낮은 발판 세 곳 조사 후 보고',
    '합계 '+exp(3*Math.round(unit*.15)+Math.round(unit*.2)),letter);
  }else if(resident&&a.seals&&n<3&&(!here||local)){
   add(2,title,'낮은 발판 '+n+'/3 · '+keyLabel('talk','SPACE')+'로 다음 단서 조사',exp(Math.round(unit*.15)),letter);
  }else if(resident&&n===3&&(!here||advice?.report||c===5&&!(here===3&&step===3&&rescue?.points>0&&escort))){
   // A remote report also has its own quest card. Keep both local
   // activities on the last bridge when only two buttons fit.
   add(0,title,advice?.report||who+'에게 보고'+(c===5?' · 60레벨부터는 코인만 지급':''),exp(Math.round(unit*.2)),letter);
  }
  if(rescue?.points>0&&here===step){
   add(here,rescue.title,rescue.active?rescue.short:'입구에서 '+rescue.npc+'에게 말 걸기 · 토벌 완료 전 출구에서 보고',
    '토벌 최대 '+rescue.points+'점');
  }
  if(step===3&&escort&&window.LeafEscort?.reward&&(!here||here===3)&&tasks.length<2){
   add(3,'기록 속 아이','입구 쪽 지상 · '+escort,exp(LeafEscort.reward(c)));
  }
  if(here>=1&&tasks.length<2&&!advice?.enough&&!advice?.report){
   const done=a.trail?.[here]||0;
   if(done<40)add(here,'생태 조사',r.monsters[here-1]+' '+done+'/'+(done<20?20:40)+'마리 · '+(advice?.count?'누적 '+advice.count+'마리 추천':'무리 대장도 한 마리로 계산'),
    exp(Math.round(xpToNextLevel(MAPS[idx(c,here)].min)*.2)));
  }
  if(tasks.length)return {tasks};
 }
 function openRescues(book){
  return [1,3].filter(i=>{
   const note=book.rescue?.[i];
   return note?.v===1&&note.points===0&&!note.done;
  });
 }
 function log(){
  const s=current();if(!s||!permitted())return [];
  return rows.slice(0,s.chapter+1).map((r,c)=>{
   const a=record(s,c),step=a.step,done=step===6;
   const gate=step===4&&p.level<min(c,4),d=gate?3:dest(c,a),map=idx(c,d);
   const count=gate?p.level:step===1?a.first:step===3?a.last:step===2?a.clues.length:done?1:0;
   const total=gate?min(c,4):step===2?3:goal(c,d)||1;
   const eliteCredit=!!(a.patrols&&(step===1||step===3));
   // At Lv.59 a first victory may consume the entire remaining EXP.
   // Keep original quest amounts for older receipts with no partial credit.
   const replay=!done&&a.labPaidStep===6;
   const award=reward(c),beforeReport=step===4&&!a.boss&&!(a.labPaidStep>=5)?award:0;
   const reportXP=c===5||a.reportAtCap?0:done?a.partialReportXP??award:
    p.level<59?award:Math.min(award,Math.max(0,missingXP(60)-beforeReport));
   const label=done?'기록 복원':stepHint(c,a);
   const keeperHint=keeperAction(c,a);
   const leftBehind=(done||step===5)&&a.keeperDrop&&a.boss>0&&now()!==MAPS[idx(c,4)];
   const lootNote=keeperHint?keeperHint+' · 주운 뒤 거점으로 돌아가세요.':
    leftBehind?r.places[4]+'에 첫 처치 장비가 남아 있어요. 다시 들어가면 주울 수 있어요.':'';
   const rescue=now()?.finale?.chapter===c&&window.LeafFieldRescue?.hint(now())||eliteCredit&&window.LeafFieldRescue?.hint(MAPS[map]);
   const awayRescues=openRescues(a).filter(i=>!rescue||now()!==MAPS[idx(c,i)]);
   const escort=window.LeafEscort?.tip?.(c,a);
   const walkHere=escort&&now()?.finale?.stage===3&&now().finale.chapter===c&&!now().finale.grove&&!now().finale.passage;
   const advice=crossingAdvice(c,a),guide=surveyHint(c,a,gate,advice),survey=guide?.line||'';
   const letter=!done&&step===4&&c===s.chapter&&window.LeafReturnRoad?.info();
   const visitor=letter&&window.LeafReturnRoad.arriving(letter);
   const errand=visitor?(letter.done?'기억의 길로 복귀 · '+letter.aid:letter.title+' '+letter.step+'/3 · '+letter.hint):
    letter&&!letter.done&&now()?.finale?.stage===3&&now().finale.chapter===c?'선택 · 오른쪽 끝에서 '+letter.npc+'의 전갈 확인':'';
   const location=letter&&!letter.done?'\n'+r.places[3]+' 오른쪽 끝에 '+letter.npc+'의 전갈이 있어요. 수호자 처치 전에 다녀오면 전투 중 한 번 도움을 받아요.':'';
   const dusk=window.LeafDusk?.offer(c,a);
   const memory=window.LeafDusk?.memory?.(c,a);
   const atLeaf=(dusk||memory)&&now()===MAPS[idx(5,3)];
   const light=memory&&atLeaf?'회상 · '+memory.title+' '+(memory.i+1)+'/6 · 오른쪽 검은 잎':
    dusk&&(gate||atLeaf)?'선택 · '+dusk.title+' '+(dusk.i+1)+'/6 · 오른쪽 검은 잎':'';
   const atLetter=errand&&!visitor&&Math.abs(p.x-(now().width-280))<=55&&Math.abs(p.y-GROUND)<=20;
   const help=nearbyHelp(c,a,gate,escort,dusk)||(advice?.report?'← '+advice.report+' · '+prize(advice.xp):'');
   const practice=c===0?window.LeafPractice?.hint():undefined;
   const grove=window.LeafGroves?.guide?.(p,MAPS[idx(c,0)]);
   const late=window.LeafAfterword?.pending?.(c+1);
   const day=window.LeafTownDays?.journal(c,a);
   const localDay=day&&step===5&&now()===MAPS[map]&&!a.homeShift?.finished?'선택 · 마을 일손은 잡화상점 오른쪽':'';
   const charm=window.LeafFirstJob?.keepsakes?.[c];
   const supplies=c===0&&step===1&&now()===MAPS[idx(0,0)]&&!replay;
   const needsSpring=supplies&&now().spring&&p.story.springs?.last!==now().spring.id;
   const practiceCount=supplies&&!a.practice&&window.LeafPractice?.quantity;
   const departure=supplies?
    (needsSpring?'\n생명의 샘에서 '+keyLabel('talk','SPACE')+' · 체력·마나 회복 및 부활 지점 등록':'')+
    '\n샘 오른쪽 로지 · 물약과 귀환 주문서 판매'+
    (practiceCount?'\n'+r.places[1]+'에서 2차 액티브 스킬 첫 사용 · 혼합 물약 '+practiceCount+'개':''):'';
   const description=(lootNote?lootNote+'\n':'')+(gate?total+'레벨까지 '+remainingXP(total)+' EXP 남음':eliteCredit?label+' · 일반 1점, 무리 대장 3점':label)+departure+
    (replay?'\n다시 보기 · 이미 보고한 장은 보상을 다시 받지 않아요.':'')+
    (charm&&(done||step===5)&&!replay?'\n원정 장신구 · '+charm.name+' · '+charm.description+(done?' · 장비 창에서 착용':' · 보고 시 획득'):'')+
    (memory?'\n회상 · '+r.places[3]+' 오른쪽 검은 잎에서 '+memory.title+' '+(memory.i+1)+'/6':
     light?'\n'+light+' · '+dusk.name:'')+
    (rescue?'\n'+rescue.long:'')+
    awayRescues.map(i=>'\n'+r.places[i]+' · 피난길 이어가기').join('')+
    (escort?'\n선택 · '+r.places[3]+' 입구 쪽 지상에서 기록 속 아이와 대화 · '+escort+(p.level<60?' (다음 구간 '+shownXP(LeafEscort.reward(c))+' EXP)':''):'')+
     (beforeReport&&c<5&&p.level<60?'\n첫 수호자 처치 시 '+shownXP(beforeReport)+' EXP를 따로 받아요.':'')+
    (step===2&&window.LeafTwins&&a.twins?.n!==3?'\n선택 · '+r.places[2]+'의 두 사람의 발자국에서 기억을 되찾으면 수호자전에서 체력이 한 번 회복돼요.':'')+
    (survey?'\n'+survey+'\n사냥터마다 20마리와 40마리를 잡을 때 각각 경험치를 받아요. 조사에서는 무리 대장도 한 마리로 세요.':'')+location+
    (step===4&&!gate&&!a.boss?'\n'+memoryTips[c]+' 기억을 모으고 붉은 경고까지 피하면 반격할 시간이 1.5초 늘어나요.':'')+
    (grove&&!grove.endsWith('✓')?'\n탐험 · '+grove:'')+
    (day?'\n'+(step===5?'선택 · ':'')+day:'')+
    (late?'\n지난 전갈 · '+r.places[0]+' 오른쪽에서 '+late.title+' 이어 보기':'');
   const practiceLine=practice?'\n첫 실전 · '+practice.heading+' · '+practice.detail+'\n2차 스킬을 쓰면 한 번만 지급 · '+practice.reward:'';
   const passage=window.LeafPassage?.log(c);
   const nearby=!passage&&step>=1&&step<=3?fieldPlan(c,a,rescue,escort,advice):undefined;
   return {practice,keeperHint,fieldPlan:nearby,preparation:gate?preparation(c,a,escort):undefined,id:'lastleaf:'+c,type:'main',title:r.title,level:min(c,Math.min(step,4)),map,requestMap:idx(c,0),region:MAPS[map].name,npc:r.speaker[1],npcId:r.speaker[0],
    surveyTip:guide?.area&&!visitor?guide:undefined,
    status:done?'completed':step===5?'ready':'active',claimed:done,survey:visitor||atLetter?errand:rescue?.active||rescue?.entrance?rescue.short:help?'선택 · '+help:light&&(!walkHere||p.x>1320)?light:walkHere&&(!errand||gate||a.escort)?'선택 · 기록 속 아이 '+(a.escort?.i||0)+'/3':errand||survey||rescue?.short||localDay,objectives:[{eliteCredit,kind:gate?'level':d===2?'inspect':d?'kill':'talk',label,count,total}],
    reward:replay?null:{xp:reportXP,coins:600+200*c,items:[]},...passage,
    description:(passage?.description??description)+practiceLine};
  });
 }
 function extras(){
  const s=current();if(!s||!permitted())return [];
  return rows.slice(0,s.chapter+1).flatMap((r,c)=>{
   const a=record(s,c);if(!a.step)return [];
   const [npcId,npc,title,item]=letters[c],done=!!a.posted,ready=a.seals?.length===3;
   const k=done||ready||!a.seals?0:2,map=idx(c,k);
   const desk=window.LeafFieldLetters,activity=desk?.has(a)&&desk.rows[c];
   const each=Math.round(xpToNextLevel(r.level+2)*.15),payment=Math.round(xpToNextLevel(r.level+2)*.2);
   // Remaining clues pay before a resident can accept a report.
   const reportXP=done?(a.postAtCap?0:a.partialPostXP??payment):p.level<59?payment:
    Math.min(payment,Math.max(0,missingXP(60)-(3-(a.seals?.length||0))*each));
   const detail=!a.seals||done?'':ready?'\n'+npc+'에게 돌아가 보고하세요.':
    '\n'+r.places[2]+'의 낮은 발판 세 곳에서 '+keyLabel('talk','SPACE')+' · '+(activity?activity.action+'\n'+activity.goal+' H로 힌트, Esc로 나간 뒤 이어 할 수 있어요.':item+' 조사');
   return [{id:'lastleaf:post:'+c,type:'side',title,level:r.level+2,npc,npcId,map,requestMap:idx(c,0),region:MAPS[map].name,
    status:done?'completed':ready?'ready':a.seals?'active':'available',claimed:done,description:done?letters[c][5]:letters[c][4]+detail+
     (p.level<60&&!ready?'\n낮은 발판에서 다음 단서를 찾으면 '+shownXP(each)+' EXP를 받아요.':'')+
     (p.level>=60?'\n최고 레벨에서는 코인만 받아요.':!reportXP?'\n단서를 모으면 최고 레벨이 되어 보고할 때는 코인만 받아요.':c===5?'\n60레벨 전에 보고하면 경험치도 받을 수 있어요.':''),
    objectives:[{kind:'inspect',label:done||ready?item:activity?activity.action:item+' · 발판 위에서 '+keyLabel('talk','SPACE'),count:a.seals?.length||0,total:3}],
    reward:{xp:reportXP,coins:400+c*100,items:[]}}]
  }).concat(window.LeafTwins?.log()||[]);
 }
 const reward=c=>Math.round(xpToNextLevel(min(c,4))*.2);
 function board(){
  if(!now().finale||!current())return false;
  const q=log().at(-1),o=q?.objectives[0];
  if(!q||q.claimed){$('questPanel').hidden=true;return true}
  const panel=$('questPanel');
  if(panel.dataset.ready!==q.id){panel.open=true;panel.dataset.ready=q.id}
  panel.hidden=false;$('questTitle').textContent=q.title;
  $('questText').textContent=q.keeperHint||q.region+' · '+o.label;$('count').textContent=o.count+' / '+o.total;
  $('questProgress').max=o.total;$('questProgress').value=o.count;return true;
 }
 function next(s,c,a,xp=0){
  if(a.step>=6)return;
  a.step++;if(xp)gainXP(xp);save();hud();
  if(a.step===4&&p.level<min(c,4)){
   const help=nearbyHelp(c,a,true,window.LeafEscort?.tip?.(c,a),window.LeafDusk?.offer(c,a));
   const notice=help?'선택 · '+help:keyLabel('questLog','Q')+'에서 조사와 의뢰 확인';
   msg(min(c,4)+'레벨까지 '+remainingXP(min(c,4))+' EXP 남음 · '+notice);
  }else if(a.step<6)msg(keeperAction(c,a)||(window.LeafPassage?.log(c)?.region||rows[c].places[dest(c,a)])+' · '+stepHint(c,a));
 }
 // Only actual kills can trigger the ecology bonus, captain, or loot.
 // Both kinds of patrol credit use the same cap and end-of-patrol bonus.
 function patrolCredit(s,c,a,stage,points,xp){
  if(xp===undefined){
   const field=mobs.find(m=>m.finale&&!m.finaleBoss);
   if(!field)throw Error('No patrol');
   const gap=Math.max(0,p.level-field.level-3);
   xp=points*Math.max(1,Math.round(field.xp*Math.max(.1,1-gap*.15)));
  }
  if(a.step===stage&&(stage===1||stage===3)){
   const key=stage===1?'first':'last';
   a[key]=Math.min(goal(c,stage),a[key]+points);
   if(a[key]>=goal(c,stage))return next(s,c,a,xp+(a.labPaidStep>stage?0:Math.round(xpToNextLevel(now().min)*.2)));
  }
  if(p.level>=60)save();else gainXP(xp);
 }
 function killed(m){
  if(m.passage)return window.LeafPassage?.killed(m);
  if(!m.finale||m.alive||m.paid||!mobs.includes(m)||!now().finale)return;
  const {chapter:c,stage}=now().finale,s=current(),a=record(s,c);
  m.paid=true;m.death=.9;window.LeafLife?.recordKill?.(m);window.LeafJobChapters?.masteryKill?.(m,true);m.t=8;m.warn=null;p.kills=(p.kills||0)+1;
  const first=window.LeafFirstJob?.roll(p,activeCharacterSlot,now(),m);
  Story.scatter(m,{coins:m.finaleBoss?220+45*c:7+c,first});
  if(m.finaleBoss){
   a.boss=Math.max(a.boss,a.labVictories||0)+1;
   if(m.deep){
    const last=!a.best&&window.LeafLife?.deepCount?.(p)===5;
    const score=Math.max(.1,Math.ceil(m.elapsed*10)/10),best=!a.best||score<a.best;
    if(best)a.best=score;
    msg((best?'최고 기록 갱신':'심층 도전 성공')+' · '+score.toFixed(1)+'초'+(last?' · 도감에서 전설 장비 제작 가능':''));save();hud();return;
   }
   if(a.step===4&&c===s.chapter)next(s,c,a,a.labPaidStep>=5?0:reward(c));
   else{msg('재도전 승리 · 전리품을 확인하세요.');save()}
  }else{
   // gainXP serializes the character. Update every counter before awarding
   // experience, including on the last kill where the stage also changes.
   const gap=Math.max(0,p.level-m.level-3);
   let xp=Math.max(1,Math.round(m.xp*(m.echo?3:m.elite?1.65:1)*Math.max(.1,1-gap*.15)));
   const bonus=Math.round(xpToNextLevel(now().min)*.2);
   if(!a.trail)a.trail=[0,0,0,0];
   if(a.step>=1&&a.step<5&&stage>=1&&stage<=3){
    const progress=++a.trail[stage];
    if(a.patrols&&progress%25===0)promoteEcho(c,stage,m);
    if(progress===20||progress===40){
     if(p.level<60){xp+=bonus;msg(now().name+' · 생태 조사 '+progress+'/40 · 경험치 획득')}
    }
   }
   window.LeafFieldRescue?.hit(m);
   patrolCredit(s,c,a,stage,m.echo?3:1,xp);
  }
 }
 function promoteEcho(c,stage,fallen){
  if(waitingLeader||mobs.some(m=>m.alive&&m.echo))return;
  const foe=mobs.filter(m=>m.alive&&m.hp>0&&m.finale&&!m.boss&&m.base===fallen.base)
   .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  // A multi-target attack can empty a whole platform on the 25th kill.
  // Reserve the first returning monster on the same floor.
  if(!foe){
   // The killing blow may land on a platform with no original spawn.
   const seats=now().finale.slots;
   const base=seats.some(s=>s[1]===fallen.base)?fallen.base:seats[fallen.fieldSlot][1];
   waitingLeader={mobs,c,stage,base};return;
  }
  makeLeader(c,stage,foe,true);
 }
 function makeLeader(c,stage,foe,announce){
  foe.echo=true;foe.mode=c;foe.elite=true;foe.name=echoes[c][stage-1];
  foe.maxHP=Math.round(foe.maxHP*2.2);foe.hp=Math.round(foe.hp*2.2);
  foe.cd=1.1;foe.warn=null;foe.ward=0;
  if(announce)msg(foe.name+' 등장 · '+tactics[c]);

 }
 function tick(dt){
  if(!now().finale||!current())return;
  if(now().finale.twins)return window.LeafTwins?.tick(dt);
  if(now().finale.passage)return window.LeafPassage?.tick(dt,play);
  const {stage,chapter:c}=now().finale;
  if(stage&&stage<4)for(let i=0;i<mobs.length;i++){
   const m=mobs[i];if(!m.alive&&m.t<=0){
    // Pulls may move the patrol anchor across floors. The next occupant
    // still belongs to the map's original slot, including its elite rank.
    const seat=m.fieldSlot??i,[x,y]=now().finale.slots[seat];
    const fresh=mobs[i]=monster(now(),x,y,seat);
    if(waitingLeader?.mobs===mobs&&waitingLeader.base===fresh.base&&waitingLeader.c===c&&waitingLeader.stage===stage){
     waitingLeader=null;
     if(!mobs.some(v=>v.alive&&v.echo))makeLeader(c,stage,fresh,true);
    }
   }
  }
  window.LeafFieldRescue?.tick(dt);
  if(stage===4&&mobs[0])window.LeafTwins?.aid(c,mobs[0]);
  if(stage===4&&mobs[0]?.deep&&mobs[0].alive)mobs[0].elapsed+=dt;
  if(stage===4&&!mobs.length&&current().books[c]?.step===4&&p.level>=min(c,4))enter();
 }
 function absorb(m,amount){
  if(m.passage)return window.LeafPassage?.absorb(m,amount)??amount;
  if(!m.finaleBoss)return m.ward>time?amount*.6:amount;
  const cap=m.maxHP*.1,tank=Math.min(cap,(m.budget??cap)+Math.max(0,time-(m.lastDamageTime??time))*m.maxHP*(m.deep ? .04 : .013));
  const full=Math.min(tank,amount);m.lastDamageTime=time;m.budget=tank-full;
  if(full<amount)m.barrier=time+1.1;
  return full+(m.deep ? .2 : m.brokenUntil>time ? .42 : .075)*(amount-full);
 }
 const warningHeight=w=>w.k===2?28:74;
 function combatCues(emit){
  const f=now()?.finale;
  if(!f||!f.stage||pending||StoryEvents.active())return;
  if(f.passage){window.LeafPassage?.combatCues?.(emit);return}
  for(const m of mobs){
   if(!m.alive||!m.finale||!m.warn)continue;
   for(const [x,r] of m.warn.zones)emit(x,m.warn.y,r,warningHeight(m.warn));
  }
  // Let routine packs pass through the background. Keep bosses, elite
  // encounters and the source of a live windup distinct from the hotkeys.
  for(const m of mobs)if(m.alive&&m.finale&&(m.finaleBoss||m.warn||m.elite))
   emit(m.x,m.y,m.finaleBoss?112:m.elite?66:48,enemyBarHeight(m)+12);
 }
 // Danger starts at the marked floor. Feet below that floor have left
 // the telegraph, including a drop through a platform during the windup.
 function warningHit(w,x,y){
  return y<=w.y&&y>w.y-warningHeight(w)&&w.zones.some(([center,r])=>Math.abs(x-center)<r);
 }
 function strike(m,dt){
  if(m.passage)return window.LeafPassage?.strike(m,dt)||false;
  if(!m.alive||m.stun>0&&!m.boss)return false;
  if(!m.finaleBoss&&(p.x<365||p.x>WORLD-365)){m.warn=null;return false}
  const boss=m.finaleBoss,phase=m.hp>m.maxHP*.66?0:m.hp>m.maxHP*.33?1:2;
  if(boss&&phase>(m.phase||0)&&!m.warn){
   m.phase=phase;m.cd=window.LeafKeepers?.carry(m)||0;
   if(!window.LeafKeepers?.planned(m,phase))msg(m.name+' · '+(phase===1?'두 번째 기억':'마지막 기억'))}
  if(!m.warn){
   if((m.cd-=dt)>0||Math.abs(p.x-m.x)>(boss?1120:380)||!boss&&Math.abs(p.y-m.y)>90)return false;
   const patterns=[[2,0,2,3],[4,0,3,4],[1,5,1,2],[2,1,6,0],[4,6,5,3],[3,5,6,4,1,2]];
   const order=patterns[m.mode];
   if(!boss&&!m.echo){
    if(m.role==='guard'&&m.cycle++%2===0){m.ward=time+1.8;m.cd=2.2;return false}
    if(m.role==='light'){
     const ally=mobs.find(a=>a!==m&&a.alive&&a.hp<a.maxHP*.77&&Math.abs(a.x-m.x)<290&&a.base===m.base&&!(a.mend>time));
     if(ally){ally.hp+=Math.round(.09*ally.maxHP);ally.mend=time+1.35;m.cd=6;return false}
    }
    if(['close','ambush'].includes(m.role)&&Math.abs(p.x-m.x)>155)return false;
   }
   const k=m.echo?[2,3,1,5,0,6][m.mode]:boss?order[(m.cycle++ +phase)%order.length]:m.role==='rush'||m.role==='fly'?1:m.role==='guard'||m.role==='close'?2:0;
   const delay=m.echo?1.25:boss?1.38-phase*.12:.95;
   const gap=Math.max(210,Math.min(WORLD-210,p.x+(p.x>WORLD/2?-170:170)));
   const zones=k===4?[[gap/2-70,gap/2-20],[(WORLD+gap)/2+70,(WORLD-gap)/2-20]]:k===5?[[m.x-280,160],[m.x+280,160]]:k===6?[[m.x,125],[p.x,100],[WORLD-p.x,90]]:k===0?[[p.x,boss?116:60]]:k===1?[[m.x+(p.x<m.x?-1:1)*120,140]]:k===2?[[m.x,boss?440:110]]:[[p.x,78],[p.x-220,78],[p.x+220,78]];
   m.warn={zones,delay,t:delay,k,y:m.y};if(boss){
    m.facing=Math.sign(p.x-m.x)||1;m.strikeFacing=m.facing;
    window.LeafKeepers?.begin(m,phase);
   }
   return false;
  }
  const w=m.warn;w.t-=dt;
  if(boss)window.LeafKeepers?.step(m,w,dt);
  if(w.t>0)return false;
  m.warn=null;m.strikeEnd=time+.4;m.strikeFacing=m.facing=Math.sign(p.x-m.x)||1;m.cd=boss?(m.deep?2.15:2.8)-phase*.55:4.4;
  if(w.k===1){
   const ledge=m.base===GROUND?null:platforms.find(b=>b.y===m.base&&m.home>=b.x&&m.home<=b.x+b.w);
   const x=Math.min(ledge?ledge.x+ledge.w-22:WORLD-415,Math.max(ledge?ledge.x+22:415,w.zones[0][0]));
   m.x=x;if(m.boss)m.home=x;
  }
  if(!boss)window.LeafFieldRescue?.hit(m,w);
  else window.LeafKeepers?.end(m,w);
  if(immune<=0&&warningHit(w,p.x,p.y)){
   if(m.role==='ink'){p.mp=Math.max(0,p.mp-6);msg('먹물에 물들어 MP가 6 줄었어요.')}leafSound.play('hit');return true
  }
  return false;
 }
 // Feet stay on the ledge. Reserve the highest flight frame (21px lift)
 // so names, health bars and rescue markers stay still over flapping wings.
 function enemyBarHeight(m){
  if(m.boss)return 192;
  if(m.role==='fly')return m.elite?144:119;
  return m.passage&&m.elite?138:98;
 }
 // Draw above the nameplate on whole pixels. A single silhouette also works
 // with effects disabled and never changes the monster's hurtbox.
 const crown=[
  '     aa     ','    agga    ','aa  ayya  aa','aga ayya aga',
  'aygagywgagya','agygyddygyga','agyyddddyyga','aggggddgggga',
  ' awyyyyyywa ',' aooooooooa ','  aaaaaaaa  '
 ];
 const inks={a:'#49212c',o:'#d36725',g:'#ffb227',y:'#ffdf55',w:'#fffad3',d:'#c61549'};
 // The field renders clues first. Keep these boxes for one frame, in the
 // same world coordinates as the nameplates. Never alter hit or FX anchors.
 const markerLabels=[];
 function protectLabel(label,x,y){
  ctx.save();ctx.font='600 16px system-ui';
  const half=(ctx.measureText?.(label)?.width||label.length*16)/2+6;
  ctx.restore();
  markerLabels.push({left:x-half,right:x+half,top:y-12,bottom:y+12});
 }
 function labelHeight(m){
  const original=enemyBarHeight(m);
  if(!markerLabels.length||!m.alive||m.boss||m.passage)return original;
  const raised=m.darkMarks?37:m.cardStacks?32:m.hp<m.maxHP?6:-5;
  const y=m.y-original,bottom=y+8,top=y-raised-19;
  // Reject other floors before measuring the label. The previous label
  // position is intentionally ignored so camera scrolling cannot cause drift.
  if(!markerLabels.some(b=>bottom>b.top&&top<b.bottom&&Math.abs(m.x-(b.left+b.right)/2)<240))return original;
  const text=(m.level>0?'Lv.'+m.level+' ':'')+m.name;
  ctx.save();ctx.font='bold 14px "Malgun Gothic",system-ui,sans-serif';
  const half=(ctx.measureText?.(text)?.width||text.length*14)/2+6;ctx.restore();
  let dy=0;
  for(const box of markerLabels){
   if(m.x+half<=box.left||m.x-half>=box.right||top>=box.bottom||bottom<=box.top)continue;
   dy=Math.max(dy,Math.ceil(bottom-box.top+2));
  }
  return original+dy;
 }
 function drawCrown(m,height){
  // Shade and card stacks reserve additional room above the HP bar.
  const offset=m.darkMarks?37:m.cardStacks?32:m.hp<m.maxHP?6:-5;
  const x=Math.round(m.x)-12,y=Math.round(m.y)-height-offset-44;
  ctx.save();
  for(let j=0;j<crown.length;j++)for(let i=0;i<crown[j].length;i++){
   const color=inks[crown[j][i]];if(!color)continue;
   ctx.fillStyle=color;ctx.fillRect(x+i*2,y+j*2,2,2);
  }
  ctx.restore();
 }
 function drawEnemy(m){
  const left=StoryCamera.left();if(!m.warn&&!m.boss&&(m.x<left-180||m.x>left+W+180))return;
  const f=now().finale;
  if(m.warn&&!m.passage){
   ctx.save();const w=m.warn;
   for(const [x,r] of w.zones){
    ctx.fillStyle='#a9202044';ctx.fillRect(x-r,w.y-warningHeight(w),r*2,warningHeight(w));
    ctx.fillStyle='#ffad55';ctx.fillRect(x-r,w.y-5,r*2,4);ctx.fillStyle='#ff4d35';ctx.fillRect(x-r,w.y-9,2*r*(1-w.t/w.delay),4);
   }
   ctx.restore();
  }
  drawKeeper(m,f.chapter);drawFireballBurn(m);
  const h=labelHeight(m);
  // Keep status stacks visible. The guardian's name, level and HP already
  // share one fixed bar clear of the right-hand quest list.
  if(!m.finaleBoss||m.cardStacks||m.darkMarks)drawMobHealth(m,h);
  if(m.alive&&m.echo)drawCrown(m,h);
  if(!m.boss||!m.alive)return;
  if(m.finaleBoss)window.LeafKeepers?.paint(ctx,m,artFor);
  ctx.save();ctx.translate(StoryCamera.left(),46);
  ctx.fillStyle='#180f24ed';ctx.fillRect(W/2-258,38,516,38);
  ctx.fillStyle='#a73150';ctx.fillRect(W/2-254,62,508*m.hp/m.maxHP,9);
  ctx.textAlign='center';ctx.font='bold 15px "Malgun Gothic",sans-serif';ctx.fillStyle='#ffefcb';
  ctx.fillText((m.deep?m.elapsed.toFixed(1)+'초  ':'')+(m.barrier>time?'[기억의 갑옷]  ':'')+(m.finaleBoss&&m.level>0?'Lv.'+m.level+' ':'')+m.name+'  '+Math.ceil(m.hp/m.maxHP*100)+'%'+(m.warn?'  ·  '+['낙인','돌파','충격파 · 점프','세 갈래 메아리','여백으로 이동','양날 · 안쪽으로','거울 낙인'][m.warn.k]:''),W/2,56,498);
  window.LeafReturnRoad?.guide(ctx,m);
  ctx.restore();
 }
 function mark(x,y,label){
  protectLabel(label,x,y-25);
  ctx.save();ctx.fillStyle='#ffdf8e';ctx.translate(x,y+Math.sin(time*3)*4);ctx.rotate(Math.PI/4);ctx.fillRect(-7,-7,14,14);
  ctx.fillStyle='#42665c';ctx.fillRect(-4,-4,8,8);ctx.restore();Story.npcName(ctx,label,x,y-25);
 }
 // Use only the six expedition roads. Rooms, groves and the twin paths
 // own their exits. Drawing a pin must never start a quest or unlock a map.
 function gateName(e){
  return window.LeafPassage?.gateName?.(e)||MAPS[Story.ids[e.to]]?.name;
 }
 const roadHome=(s,c)=>s.chapter>0||c>s.chapter;
 function townMark(n,a,c){
  if(n.x===400&&n.npcId==='otto')return window.LeafGuild?.smithMark?.()??null;
  if(c>current().chapter)return null;
  if(n.x===650&&window.LeafPassage?.canResume?.(c))return 'offer';
  if(n.x===850&&a?.step&&!a.posted)return a.seals?.length===3?'report':a.seals?null:'sideOffer';
  return n.x===650&&a&&(a.step===0||a.step===5)?a.step?'report':'offer':null;
 }
 function miniMarkers(map=now()){
  const f=map?.finale,s=current();
  if(!f||map!==now()||!s||!permitted()||f.passage||f.grove||f.twins||
     map.storyId!==id(f.chapter,f.stage)||f.stage<0||f.stage>4)return;
  const {chapter:c,stage}=f,a=s.books?.[c],pins=[];
  const gate=(x,name,bossGate=false)=>pins.push({x,y:GROUND,kind:'portal',name,bossGate});
  const point=(x,y,name)=>{if(Number.isFinite(x)&&Number.isFinite(y)&&name)pins.push({x,y,kind:'quest',name})};
  for(const e of map.localLinks)gate(e.x,gateName(e),stage===3&&e.dir===1);
  const rescue=window.LeafFieldRescue?.marker?.(map);
  if(rescue)pins.push(rescue);
  if(!stage){
   const day=window.LeafTownDays?.info(c,a);
   if(day)point(day.x,GROUND,day.short+' · '+day.title);
   const mentor=window.LeafJobChapters?.mentorPin?.();
   if(mentor)pins.push(mentor);
   const back=!c&&MAPS[home()];
   if(back)gate(150,back.name);
   for(const n of map.npcs){
    const state=townMark(n,a,c),suffix=state==='report'?' · 보고':state==='sideOffer'?' · 일반 의뢰':state==='offer'?' · 메인 의뢰':'';
    const guide=n.x===650&&s.ended&&a?.step===6?' · 거점·심층 안내':'';
    pins.push({x:n.x,y:n.y??GROUND,kind:state?'questNpc':'npc',name:n.npcName+suffix+guide});
   }
   if(s.ended&&c===5)point(265,GROUND,'에필로그 다시 보기');
   if(roadHome(s,c)){
    const returning=window.LeafReturnRoad?.arriving?.();
    const dest=returning?rows[s.chapter].places[3]:rows[c===s.chapter?0:s.chapter].places[0];
    point(1340,GROUND,'기억의 길 · '+dest);
    const visit=returning?window.LeafReturnRoad.info?.():window.LeafAfterword?.pending?.(c+1);
    if(visit&&!visit.done)point(visit.x,GROUND,visit.hint);
   }
  }else if(stage===2){
   if(a?.seals&&!a.posted){
    const label=window.LeafFieldLetters?.has(a)?LeafFieldLetters.rows[c].action:letters[c][3];
    sites(map).forEach(([x,y],i)=>{if(!a.seals.includes(i))point(x,y,label)});
   }
   if(a?.step===2&&s.chapter===c)pos.forEach((x,i)=>{if(!a.clues.includes(i))point(x,GROUND,stepHint(c,a))});
  }else if(stage===3){
   const note=window.LeafReturnRoad?.info?.();
   if(note?.chapter===c&&!note.done)point(map.width-280,GROUND,note.npc+'의 전갈');
   const dusk=window.LeafDusk?.marker(map);
   if(dusk)point(dusk.x,dusk.y,dusk.label);
   const escort=window.LeafEscort?.marker?.(map);
   if(escort)point(escort.x,escort.y,escort.label);
  }else if(stage===4){
   if(c===5)gate(map.width-150,rows[c].places[0]);
   if(a?.boss&&!mobs.some(m=>m.alive)){
    point(760,GROUND,'귀환 · '+rows[c].places[0]);
    point(1010,GROUND,'수호자 재도전');
    if(s.ended)point(1270,GROUND,'심층 도전');
   }
  }
  return pins;
 }
 function draw(){
  markerLabels.length=0;
  if(!permitted()||!current())return;
  const map=now(),f=map.finale,s=current();
  if(!f){const x=returnGate();if(x!=null)drawTravelPortal(x,rows[s.chapter].places[0]);return}
  if(window.LeafTwinRoads?.draw())return window.LeafTwins?.draw(ctx,time);
  if(window.LeafGroves?.draw(ctx,time))return;
  if(f.passage)return window.LeafPassage?.draw(ctx,time);
  window.LeafFieldRescue?.draw(ctx,time);
  const {chapter:c,stage}=f,r=rows[c],a=s.books[c];
  for(const e of map.localLinks){
   // The road stays open for exploration. Warn before a door leads to
   // an empty arena or a town whose main request isn't available yet.
   const bossGate=stage===3&&e.dir===1;
   const note=bossGate&&c>s.chapter?'앞선 장 의뢰 필요':
    bossGate&&a?.step<4?'현재 의뢰 먼저 완료':
    bossGate&&a?.step===4&&p.level<min(c,4)?min(c,4)+'레벨부터 도전':
    stage===4&&e.dir===1&&a?.step===5?'먼저 중앙에서 귀환 후 보고':
    stage===4&&e.dir===1&&c>=s.chapter&&!s.ended?'다음 마을 둘러보기':'이동';
   drawTravelPortal(e.x,gateName(e),note,140,bossGate);
  }
  if(c===0&&!stage&&home()>=0)drawTravelPortal(150,MAPS[home()].name,'귀환');
  if(stage===4&&c===5)drawTravelPortal(map.width-150,r.places[0],'귀환');
  if(!stage){
   Windhaven.fieldSpring(ctx,StoryCamera.left(),W);LeafSprings.draw(ctx);
   window.LeafJobChapters?.masteryDraw?.(ctx);
   for(const n of map.npcs){
    if(n.npcId==='leon')StoryActors.sprite('레온',n.x,p.x<n.x?-1:1);else LeafGateCast.draw(ctx,n.npcId,n.x,GROUND,time,p.x>n.x?1:-1);
    Story.npcName(ctx,n.npcName,n.x,GROUND-148,undefined,townMark(n,a,c));
   }
   
   if(c===4&&pending?.guest&&pending.owner===p&&pending.slot===activeCharacterSlot&&pending.map===p.map)
    pending.guest.draw();
   window.LeafTownDays?.draw(ctx,time,c,a,!pending&&!StoryEvents.active());
   window.LeafAfterword?.draw(ctx,time,pending||StoryEvents.active()?null:mark);
   if(pending||StoryEvents.active())return;
   if(roadHome(s,c))mark(1340,GROUND-(Math.abs(p.x-1340)<155?214:78),'기억의 길 · '+(window.LeafReturnRoad?.arriving?.()?'수호자 앞':rows[c===s.chapter?0:s.chapter].places[0]));
   if(s.ended&&a?.step===6)mark(650,GROUND-195,'거점·심층 안내 · '+keyLabel('talk','SPACE'));
   if(s.ended&&c===5)mark(265,GROUND-75,'에필로그 다시 보기');
  }else if(stage===3){
   if(!pending&&!StoryEvents.active()){
    window.LeafEscort?.draw(ctx,time,map);
    window.LeafDusk?.draw(ctx,time,map);
    window.LeafReturnRoad?.paint(mark);
   }
  }else if(stage===2){
   if(a?.seals&&!a.posted)sites(map).forEach(([x,y],i)=>{if(!a.seals.includes(i))mark(x,y-45,window.LeafFieldLetters?.has(a)?LeafFieldLetters.rows[c].action:letters[c][3])});
   if(a?.step===2)pos.forEach((x,i)=>{if(!a.clues.includes(i))mark(x,GROUND-65,stepHint(c,a))});
  }else if(stage===4&&!mobs.some(m=>m.alive)){
   mark(760,GROUND-175,a?.step===5?'귀환 · '+r.speaker[1]+'에게 보고':a?.step>=5?'귀환 · '+r.places[0]:a?.step===4?min(c,4)+'레벨 필요':'앞선 의뢰를 마쳐 주세요');
   if(a?.boss)mark(1010,GROUND-175,'수호자 재도전');
   if(s.ended&&a?.boss)mark(1270,GROUND-175,'심층 도전'+(a.best?' · 최고 '+a.best.toFixed(1)+'초':' · 강화된 수호자'));
  }
 }
 const dialogue=text=>({type:'dialogue',lines:lines(text)});
 // Draw the remembered room behind the dialogue, under the existing
 // letterbox and fades. The real map and the saved position stay at the well.
 function supperScene(steps){
  if(typeof ElinaHome==='undefined'||typeof StoryField==='undefined'||typeof hero!=='function')return;
  const root=document.getElementById('leaf-scene');
  const visit=steps.find(s=>s.supper==='in'),leave=steps.find(s=>s.supper==='out');
  if(!root||!visit||!leave)return;
  const [room,elina]=ElinaHome.images();
  const plate=document.createElement('canvas');
  plate.id='lastleaf-supper';plate.width=1280;plate.height=720;
  plate.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#100f12;pointer-events:none';
  plate.setAttribute('aria-hidden','true');
  const g=plate.getContext('2d');
  let raf=0,ended=false,last=-Infinity;
  function clear(){ended=true;cancelAnimationFrame(raf);plate.remove()}
  function draw(t){
   if(ended)return;
   raf=requestAnimationFrame(draw);
   if(t-last<33||!room.naturalWidth||!elina.naturalWidth)return;
   last=t;
   g.save();
   try{
    g.imageSmoothingEnabled=false;
    g.scale(1.16,1.16);g.translate(-99,-190);
    ElinaHome.draw(g);
    for(const x of [510,794]){
     g.fillStyle='#421a0a67';g.beginPath();g.ellipse(x,567,39,7,0,0,Math.PI*2);g.fill();
    }
    g.save();g.translate(794,567);g.scale(ElinaHome.actorScale,ElinaHome.actorScale);
    StoryField.drawElina(g,0,0,-1,t*.001);g.restore();
    const scale=ElinaHome.actorScale*(typeof fieldArtScale==='undefined'?1:fieldArtScale.player);
    g.translate(510,567);g.scale(p.dir<0?-scale:scale,scale);
    hero(g,0,0,.85,0,null);
    if(!plate.isConnected)root.prepend(plate);
   }catch(error){
    // Keep the scene and its normal skip controls usable on a missing layer.
    clear();console.warn('Supper scene unavailable',error);
   }finally{g.restore()}
  }
  visit.update=()=>{if(!raf&&!ended)draw(performance.now())};
  leave.update=u=>{if(u>=1)clear()};
  return clear;
 }
 function credits(){
  return [{type:'fade',opacity:1,ms:1100,supper:'out'},{type:'actor',ms:4200,update:t=>{
   const el=document.getElementById('lastleaf-credits');if(el)el.style.opacity=String(Math.min(1,t*6,(1-t)*6));
  }},{type:'fade',opacity:0,ms:900}];
 }
 // A visitor belongs to this conversation, never to the permanent town roster.
 function meetLeon(report){
  const intro=dialogue(report);
  if(intro.lines.length<2)return;
  if(typeof StoryMotionArt!=='undefined')StoryMotionArt.prepareActor?.('레온');
  const dir=p.x<650?-1:1,stop=650-dir*104,distance=dir<0?48:74;
  let pos=0,leaving=false;
  const enter={type:'actor',ms:620,update(t){pos=t}};
  const exit={type:'actor',ms:460,update(t){leaving=true;pos=1-t}};
  return {
   steps:[{...intro,lines:intro.lines.slice(0,1)},enter,{...intro,lines:intro.lines.slice(1)}],exit,
   draw(){
    if(pos<=0)return;
    const x=Math.round(stop-dir*distance*(1-pos));
    StoryActors.sprite('레온',x,leaving?-dir:dir,pos<1?116:0,pos*distance,Math.min(1,pos*3));
    if(pos===1&&!leaving)Story.npcName(ctx,'레온',x,GROUND-148);
   }
  };
 }
 async function play(steps,commit,final=false,guest=null){
  if(pending)return;
  const owner=p,slot=activeCharacterSlot,map=p.map,s=current(),token={guest,owner,slot,map};pending=token;
  let card,closeRoom;
  try{
   if(now().finale?.stage===0&&p.y===GROUND&&steps[0]?.type==='dialogue'){
    const x=[650,850].find(near);
    if(x!==undefined){
     const side=p.x<x?-1:1,distance=94-Math.abs(p.x-x);
     const walk=distance>2?[{type:'walk',x:x+94*side,ms:Math.max(90,Math.round(distance*1000/260))}]:[];
     steps=[...walk,{type:'face',dir:-side},...steps];
    }
   }
   if(final&&typeof leafSound!=='undefined')leafSound.setTheme(map,'tomorrow');
   if(final&&typeof document!=='undefined'){
    closeRoom=supperScene(steps);
    card=document.createElement('div');card.id='lastleaf-credits';
    card.style.cssText='position:absolute;inset:0;background:#071a19;color:#ffe8ac;font:bold clamp(18px,3vw,48px) Georgia,serif;display:grid;place-content:center;white-space:pre-line;line-height:1.8;text-align:center;opacity:0;pointer-events:none;z-index:30';
    card.textContent='LITTLE LEAF\n내일, 다시 햇살잎에서\n\n기획 · 제작   효진\n모험가   '+custom.name;
    document.getElementById('leaf-scene').append(card);
   }
   const result=await StoryEvents.play(steps);
   if(!['complete','skip'].includes(result)||p!==owner||activeCharacterSlot!==slot||p.map!==map||current()!==s)return;
   commit();save();hud();return true;
  }finally{
   closeRoom?.();card?.remove();
   if(pending===token){
    pending=null;
    if(final&&started&&p===owner&&slot===activeCharacterSlot&&p.map===map&&typeof leafSound!=='undefined')
     leafSound.setTheme(map,now().music);
   }
  }
 }
 // Preserve the existing decision and its one-time XP. A paused investigation
 // can be resumed from the final unclaimed site, even after a reload.
 async function finishInvestigation(c,a,s,i,trace,claim){
  const hero=p,slot=activeCharacterSlot,map=p.map,episode=a.episode,api=window.LeafEpisodes;
  const scene=api?.spec(c,a);
  const valid=()=>started&&p===hero&&slot===activeCharacterSlot&&p.map===map&&p.hp>0&&
   !window.leafLoading&&current()===s&&s.chapter===c&&s.books[c]===a&&a.step===2&&
   a.episode===episode&&a.clues.length===2&&!a.clues.includes(i);
  if(scene){
   if(!episode.discovered){
    const ready=await play([trace,api.dialogue(c,scene.intro)],()=>{if(valid())episode.discovered=true});
    if(!ready||!valid())return;
   }
   if(!episode.won){
    const done=await api.open(c,a,valid,artFor(c,'horizon'));
    if(!done||!valid()){
     if(valid())msg('진행한 곳까지 기록했어요. 마지막 단서에서 이어 하세요.');
     return;
    }
   }
  }
  let response;
  const choice={...LastLeaf.choices[c],type:'choice',select:n=>{response=n}};
  const discovery=dialogue((scene&&LastLeaf.afterPuzzle?.[c])||LastLeaf.discoveries[c]||memory(c,rows[c].clue));
  // A cutscene skip must still show the player's decision. The separate
  // decision panel retains its explicit "Esc 지나가기" control.
  if(scene){
   const viewed=await play([api.dialogue(c,scene.outro),discovery],()=>{});
   if(!viewed||!valid())return;
  }
  const steps=scene?[choice]:[trace,discovery,choice];
  await play(steps,()=>{
   if(!valid()||scene&&!episode.won)return;
   if(response===0||response===1)a.response=response;
   claim();
  });
 }
 function epilogue(){
  const written=current().books[5]?.response;
  const gift=window.LeafAfterword?.help?.(5);
  const memory=gift?.choice===0?'나 아주머니, 이것 좀 보세요. 이제는 발끝도 안 들어가요.|엘+그 실내화를 아직 갖고 있었니? 일부러 한 치 크게 만들었는데.|나 다음에는 제가 아주머니 신을 사 올게요. 발 크기 좀 재도 돼요?|엘 그래. 저기 실타래 좀 가져오렴.':
   gift?.choice===1?'엘 문 너머에 있던 아이한테 뭐라고 했니?|나 천천히 와도 된다고요. 그랬더니 뛰어가는 소리가 났어요.|엘+너도 늘 그랬어. 천천히 오란 말만 들으면 뛰어오더라.|나 ……문을 열어 두고 기다려 주셨으니까요.':'';
  const notebook=window.LeafGroves?.ending?.(p);
  const tea=current().books[4]?.episode;
  const allLetters=current().books.filter(b=>b?.posted).length===6;
  const walk=p.y===GROUND?[{type:'walk',x:545,ms:Math.max(480,Math.abs(p.x-545)*5)}]:[];
  return [...walk,{type:'focus',x:600,zoom:1.15,ms:640},
   {type:'fade',opacity:1,ms:470},{type:'fade',opacity:0,ms:610,supper:'in'},dialogue(ending[0]),
   {type:'fade',opacity:1,ms:650},{type:'wait',ms:4800,still:'assets/story/finale/homecoming.webp'},
   {type:'fade',opacity:0,ms:850},dialogue(LastLeaf.farewell?.(p.job)??ending[1]),
   ...(tea?.won&&tea.state?.extra===true?[dialogue('엘 작은 잔을 하나 더 꺼내 놨더구나. 누가 오기로 했니?|나 아주머니 거예요. 맨날 제가 다 먹고 나서야 앉으셨잖아요.|엘 그럼 빵부터 잘라 줄게.|나 오늘은 제가 자를게요. 차 식기 전에 앉아요.')]:[]),
   ...(window.LeafEscort?.finished?.(current().books[5])?
    [dialogue('엘 심부름을 보내면 넌 꼭 두 번씩 인사를 했잖니.|나 아주머니도 두 번째엔 반대 손으로 흔들어 주셨잖아요.|엘+네가 모퉁이를 돌 때쯤엔 나도 팔이 아팠거든.|나+……저도 오늘 그랬어요.')]:[]),
   ...(memory?[dialogue(memory)]:[]),
   ...(notebook?[dialogue(notebook)]:[]),
   ...(allLetters?[dialogue('엘 편지가 여섯 통이나 왔더라. 다들 잘 도착했냐고 묻던데.|나+그럼 오늘은 답장부터 써야겠네요.')]:[]),
   ...(written===0?[dialogue('나 내일은 제가 먼저 기다릴게요. 그동안 많이 기다리셨잖아요.')]:written===1?[dialogue('나 네가 늦은 게 아니야. 그러니까, 밥은 꼭 챙겨 먹어.')]:[]),
   ...credits(),dialogue(ending[2])];
 }
 function memory(c,text){
  if(c!==5||p.job==='warrior')return text;
  const reply={mage:'아르카나의 아이들이 아직 한 소절밖에 못 썼어요. 내일은 그다음을 같이 만들기로 했어요.',archer:'초소에 남은 사람들이 기다리고 있어요. 바람이 잠들면 같이 돌아가기로 했거든요.',fighter:'청운도에 배가 돌아올 때면 부두에서 이름을 불러 줘요. 저도 누군가를 그렇게 맞아 주고 싶어요.'};
  return text.replace(/그럼 수확제[^|]+/,reply[p.job]||'전 아직 돌아가서 만나야 할 사람들이 있어요.');
 }
 // The noticeboard is a view of existing receipts. Neither a visit nor a
 // shortcut creates another quest, credits a victory or starts a fight.
 const keyLabel=(action,fallback)=>typeof keyName==='function'&&typeof bindings!=='undefined'?keyName(bindings[action])||fallback:fallback;
 function revisit(c,boss){
  const s=current(),target=idx(c,boss?4:0);
  if(!started||!permitted()||!s?.ended||!Number.isInteger(c)||!rows[c]||s.books[c]?.step!==6||
     (boss&&!s.books[c].boss)||now()?.finale?.stage!==0||!MAPS[target]||
     window.leafLoading||Story.paused||menuOpen||p.hp<=0)return false;
  if(target!==p.map)loadMap(target);
  if(p.map!==target)return false;
  Object.assign(p,{x:boss?1270:650,y:GROUND,vx:0,vy:0});
  cam=cameraForPlayer();save();hud();
  const town=rows[c].places[0]+(s.books[c].posted?' · 주민 의뢰 완료':' · 오른쪽의 '+letters[c][1]+'에게 가 보세요.');
  msg(boss?'심층 도전 · '+keyLabel('talk','SPACE')+'로 시작  |  왼쪽 금빛 표식에서 거점 귀환':town);
  return true;
 }
 function openRoutes(c){
  const owner=p,slot=activeCharacterSlot,map=p.map,s=current();
  if(!s?.ended||typeof document==='undefined'||document.querySelector('dialog:modal'))return;
  const panel=document.createElement('dialog');
  panel.id='leaf-expedition-routes';panel.setAttribute('aria-labelledby','expedition-routes-title');
  const valid=()=>started&&owner===p&&slot===activeCharacterSlot&&p.map===map&&s===current()&&s.ended&&p.hp>0;
  function close(){
   if(!panel.open)return;
   panel.close();panel.remove();
   Story.paused=false;clearHeldInputs();$('world').focus({preventScroll:true});
  }
  function add(parent,type,text){
   const node=document.createElement(type);node.textContent=text;parent.append(node);return node;
  }
  function button(parent,text,fn){
   const b=add(parent,'button',text);b.type='button';
   b.onclick=()=>{if(!panel.open)return;close();if(valid())fn()};
   return b;
  }
  const top=add(panel,'header','');
  add(top,'h2','기억의 길').id='expedition-routes-title';
  button(top,'닫기',()=>{});
  const count=key=>rows.filter((_,i)=>s.books[i]?.[key]).length;
  const groves=window.LeafGroves;
  add(panel,'p','주민 의뢰 '+count('posted')+'/6  ·  두 길, 한 걸음 '+s.books.reduce((n,b)=>n+(b?.escort?.i||0),0)+'/18  ·  엘리나에게 답한 기억 '+(groves?.replies?.(p)||0)+'/6  ·  심층 수호자 '+count('best')+'/6');
  const list=add(panel,'section','');
  for(const [i,r] of rows.entries()){
   const a=s.books[i];if(a?.step!==6)continue;
   const line=add(list,'div',''),text=add(line,'div','');
   add(text,'strong',(i===c?'현재 · ':'')+r.places[0]);
   const letter=a.posted?'의뢰 완료':a.seals?.length===3?'보고 가능':a.seals?'조사 '+a.seals.length+'/3':'새 의뢰';
   const remaining=window.LeafAfterword?.pending?.(i+1);
   add(text,'small',letters[i][1]+' · '+letter+(remaining?' · 전갈 '+remaining.step+'/3':''));
   const walk=window.LeafEscort?.tip?.(i,a);
   if(walk)add(text,'small',r.places[3]+' 입구 쪽 지상 · 기록 속 아이 · '+walk);
   const memory=window.LeafDusk?.memory?.(i,a);
   if(memory)add(text,'small',r.places[3]+' 오른쪽 검은 잎 · '+memory.title+' '+(memory.i+1)+'/6 회상');
   const day=window.LeafTownDays?.journal(i,a);
   if(day)add(text,'small',day);
   const grove=groves?.pending?.(p,i);
   if(grove)add(text,'small',r.places[grove.stage]+' · '+grove.hint);
   const unfinished=openRescues(a);
   if(unfinished.length)add(text,'small','피난길 · '+unfinished.map(stage=>r.places[stage]).join(' / '));
   const enemy=add(line,'div','');
   add(enemy,'strong',r.monsters[3]);
   add(enemy,'small',a.best?'심층 최고 '+a.best.toFixed(1)+'초':'심층 기록 없음');
   const town=button(line,'거점',()=>revisit(i,false));
   town.disabled=i===c;town.setAttribute('aria-label',r.places[0]+' 거점 이동');
   if(window.LeafPassage?.recover){
    const seen=a.passage?.status==='done',name=seen?'기억 복원':a.passage?.status==='open'?'이어서 탐험':'놓친 기억';
    const again=button(line,name,()=>window.LeafPassage.recover(i));
    again.disabled=seen;
    again.setAttribute('aria-label',r.places[0]+' '+name);
    again.title=seen?'모험 업적에서 다시 읽을 수 있어요.':'이 지역의 협력 던전으로 이동합니다.';
   }
   const boss=button(line,'심층 입구',()=>revisit(i,true));
   boss.disabled=!a.boss;boss.setAttribute('aria-label',r.places[4]+' 심층 입구 이동');
  }
  const prize=window.LeafLife?.deepReady?.(p)?'도감 → 제작에서 전설 장비 한 부위를 선택하세요.':
   p.story.life?.deepPiece?'전설 장비 제작 완료.':'여섯 수호자를 모두 이기면 도감에서 전설 장비 한 부위를 제작할 수 있어요.';
  add(panel,'p','거점 오른쪽에서 전갈을 이어 하고 마지막 샘 왼쪽에서 에필로그를 다시 볼 수 있어요. 심층 입구의 금빛 표식에서 '+keyLabel('talk','SPACE')+'로 도전하세요. '+prize);
  const foot=add(panel,'footer','');
  const unclaimed=window.LeafAchievements?.read(p,slot)?.reduce((sum,row)=>sum+(row.earned&&!row.claimed?row.coins:0),0);
  const medals=button(foot,'업적 · '+keyLabel('medals','퀘스트 → 업적')+(unclaimed?'  ('+unclaimed.toLocaleString('ko-KR')+'코인 수령 가능)':''),()=>window.LeafMedals?.toggle());
  const codex=button(foot,'도감 보기 · '+keyLabel('codex','도감'),()=>window.LeafGearUI?.openBook());
  const currentBook=s.books[c],visit=LastLeaf.reunion(c,currentBook.response,window.LeafAfterword?.help?.(c+1));
  if(visit)button(foot,'대화 · '+rows[c].speaker[1],()=>{
   if(s.books[c]===currentBook&&currentBook.step===6&&!window.leafLoading&&!menuOpen&&!Story.paused)
    void play([dialogue(visit)],()=>{});
  }).setAttribute('data-reunion',String(c));
  panel.oncancel=e=>{e.preventDefault();close()};
  panel.onkeydown=e=>{
   e.stopPropagation();
   if(e.repeat&&['Space','Enter'].includes(e.code))e.preventDefault();
   if(e.code==='Escape'){e.preventDefault();close();return}
   if(!e.isComposing&&!e.repeat){
    const target=e.code===bindings.medals?medals:e.code===bindings.codex?codex:null;
    if(target){e.preventDefault();target.click()}
   }
  };
  document.body.append(panel);panel.showModal();clearHeldInputs();Story.paused=true;
 }
 function talk(){
  if(!now().finale||!permitted()||!current()||Story.paused||window.leafLoading||menuOpen||pending)return false;
  if(now().finale.twins)return !!window.LeafTwins?.talk(play);
  if(window.LeafGroves?.talk(play))return true;
  if(window.LeafPassage?.talk(play))return true;
  if(window.LeafFieldRescue?.talk(play,patrolCredit))return true;
  const {chapter:c,stage}=now().finale,s=current(),a=record(s,c),r=rows[c];
  if(stage===4&&window.LeafReturnRoad?.use(mobs[0])){
   window.LeafKeepers?.gift(mobs[0]);
   return true;
  }
  if(stage===3&&window.LeafDusk?.talk(play,artFor))return true;
  if(stage===3&&window.LeafEscort?.talk(play,artFor(c,'horizon')))return true;
  if(stage===3&&window.LeafReturnRoad?.activate(play))return true;
  if(stage===0){
   if(window.LeafAfterword?.talk(play))return true;
   if(window.LeafTownDays?.talk(c,a,play,artFor(c,'town')))return true;
   if(window.LeafExpeditionShop?.talk())return true;
   if(near(400)&&!(s.ended&&c===5&&p.x<333)){window.LeafFirstWorkshop?.open(400);return true}
   const spring=now().spring;
   if(spring&&Math.abs(p.x-spring.x)<=spring.rangeX&&Math.abs(p.y-spring.y)<=spring.rangeY)return LeafSprings.interact();
   if(window.LeafJobChapters?.mentorVisit?.())return true;
   if(near(1340)&&p.x>=1265&&roadHome(s,c)){if(window.LeafReturnRoad?.leave())return true;loadMap(idx(c===s.chapter?0:s.chapter,0));return true}
   if(near(850)&&a.step){
    const [npcId,speaker,title,item,request,thanks]=letters[c],report=a.seals?.length===3;
    const work=window.LeafFieldLetters,modern=work&&window.LeafLetterArt&&window.LeafEpisodes;
    if(a.posted){
     const page=work?.read(p,c)?.[0];
     if(page)void play([{type:'dialogue',lines:page.lines[0].map(v=>({...v,npcId,expression:'neutral'}))}],()=>{});
     else msg(thanks);
     return true;
    }
    if(a.seals&&!report){msg(r.places[2]+' · 발판 위 '+item+' 조사 ('+a.seals.length+'/3)');return true}
    const puzzleReport=report&&work?.has(a);
    const script=puzzleReport?[]:[{npcId,speaker,expression:'neutral',line:report?thanks:request}];
    if(!report&&modern)script.push({npcId,speaker,expression:'neutral',line:work.rows[c].offer});
    if(puzzleReport)work.rows[c].thanks.forEach((line,i)=>script.push({
     npcId:i?npcId:'player',speaker:i?speaker:'모험가',expression:'neutral',line}));
    void play([{type:'dialogue',lines:script}],()=>{
     if(!report){
      if(!a.seals){a.seals=[];if(modern)a.desks=work.fresh()}
      msg(title+' · '+r.places[2]);return;
     }
     if(a.posted)return;
     a.posted=true;p.coins+=400+c*100;
     if(p.level>=60)a.postAtCap=true;
     else{
      const payment=Math.round(xpToNextLevel(r.level+2)*.2),shown=shownXP(payment);
      if(shown<payment)a.partialPostXP=shown;
      gainXP(payment);
     }
     msg(title+' · 의뢰 완료');
    });return true;
   }
   if(near(265)&&s.ended&&c===5){void play(epilogue(),()=>{},true);return true}
   if(!near(650)&&!(s.ended&&a.step===6&&p.x>=520&&p.x<552&&Math.abs(p.y-GROUND)<20))return false;
   if(c>s.chapter){msg(rows[s.chapter].places[0]+'의 의뢰가 남았어요. 오른쪽 기억의 길에서 돌아갈 수 있어요.');return true}
   if(s.ended&&a.step===6){openRoutes(c);return true}
   if(a.step===0){
    const prior=c?LastLeaf.news[c-1][s.books[c-1]?.response]:'나 '+origins[p.job];
    const clue=c===0?LastLeaf.riverClue?.(p.job,p.secondJob)??r.clue:r.clue;
    const echo=c===0&&window.LeafJobChapters?.pledgeEcho?.('arrival');
    const rest=c===0&&now().spring&&p.story.springs?.last!==now().spring.id&&
     '린 떠나기 전에 오른쪽 샘에 손을 담그고 가요. 안개 속에서 쓰러져도 이 나루로 돌아올 수 있게요.';
    const briefing=[echo&&'나 '+echo,prior,r.begin,c<5?clue:null,r.guide+' '+warnings[c],rest].filter(Boolean);
    const passage=window.LeafPassage?.scene(c,'brief');
    void play([dialogue(briefing.join('|')),...(passage?.steps||[])],()=>{
     const episode=window.LeafEpisodes?.begin(c);
     if(episode&&!a.episode)a.episode=episode;
     if(passage&&!a.passage)a.passage=window.LeafPassage.fresh();
     a.patrols=true;next(s,c,a);
    }).finally(()=>passage?.leave());
   }else if(a.step===5){
    const final=c===5;
    const reply=LastLeaf.choices[c].replies[a.response];
    const memoryOfHome=LastLeaf.memoryOfHome?.(p.job,c,p.story?.journal)??LastLeaf.homecoming[p.job]?.[c];
    const passage=window.LeafPassage?.scene(c,'report');
    const report=final&&passage&&LastLeaf.remembered||r.report;
    const guest=c===4&&!now().npcs?.some(n=>n.npcId==='leon')?meetLeon(report):null;
    void play([...(passage?.steps||[]),...(guest?.steps||[dialogue(report)]),
     ...(memoryOfHome?[dialogue(memoryOfHome)]:[]),...(reply?[dialogue(reply)]:[]),
     ...(guest?[guest.exit]:[]),...(final?epilogue():[])],()=>{
     if(a.step!==5)return;
     // During an F8 replay keep the original report receipt. Returning to
     // an older book never strands a completed save on another closed book.
     const replay=a.labPaidStep===6;
     if(!replay){
      const shown=shownXP(reward(c));
      if(p.level>=60)a.reportAtCap=true;
      else if(shown<reward(c))a.partialReportXP=shown;
     }
     a.step=6;
     if(!replay)p.coins+=600+c*200;
     if(final)s.ended=true;else{
      while(s.chapter<5&&record(s,s.chapter).step===6)record(s,++s.chapter);
      if(s.chapter===5&&s.books[5].step===6)s.ended=true;
     }
     if(!replay)gainXP(reward(c));
     else if(!final){msg('완료한 장의 보고를 다시 봤어요. 보상은 이미 받았어요.');return}
     const charm=!replay&&window.LeafFirstJob?.keepsakes?.[c];
     const rewardLine=charm?charm.name+' 획득 · 장비 창에서 착용  |  ':'';
     msg(rewardLine+(final?'엔딩 · 내일을 고르는 사람  |  레온에게 다시 말을 걸면 거점과 심층 입구로 이동할 수 있어요.':rows[s.chapter].places[0]+' · 기억의 길로 이동하세요.'));
    },final,guest).finally(()=>passage?.leave());
   }else if(a.step===6){
    const visit=LastLeaf.reunion(c,a.response,window.LeafAfterword?.help?.(c+1));
    if(visit)void play([dialogue(visit)],()=>{});
    else msg('오늘의 이야기는 기록에 남았습니다.');
   }else msg(stepHint(c,a));
   return true;
  }
  if(stage===2&&a.seals&&!a.posted){
   const k=sites(now()).findIndex(([x,y],j)=>Math.abs(p.x-x)<82&&Math.abs(p.y-y)<18&&!a.seals.includes(j));
   if(k>=0){
    const collect=()=>{
     if(a.posted||a.seals.includes(k)||s.books[c]!==a)return;
     a.seals.push(k);gainXP(Math.round(xpToNextLevel(r.level+2)*.15));save();hud();
     msg(a.seals.length===3?letters[c][1]+'에게 보고하세요.':letters[c][3]+' '+a.seals.length+' / 3');
    };
    const desk=window.LeafFieldLetters;
    if(desk?.has(a)&&window.LeafLetterArt&&window.LeafEpisodes)void desk.run(c,k,a,artFor(c,'horizon'),collect);
    else collect();
    return true;
   }
  }
  if(stage===2&&a.step===2&&s.chapter===c){
   const i=pos.findIndex((x,j)=>near(x)&&!a.clues.includes(j));
   if(i<0)return false;
   if(window.LeafPassage?.beforeClue?.(c,play))return true;
   const claim=()=>{
    if(a.clues.includes(i))return;
    // On returning from a scene the camera may reveal a monster exactly
    // where the player is standing. Give one normal hit interval to move.
    if(typeof immune==='number')immune=Math.max(immune,1.2);
    a.clues.push(i);
    const xp=a.labPaidStep>=3||a.labPaidClues?.includes(i)?0:Math.round(xpToNextLevel(r.level+2)*.12);
    if(a.clues.length===3)next(s,c,a,xp);
    else{gainXP(xp);msg(relics[c]+' '+a.clues.length+' / 3');save();hud()}
   };
   const trace=dialogue(LastLeaf.traces[c][i]);
   if(a.clues.length===2){
    void finishInvestigation(c,a,s,i,trace,claim);
   }else void play([trace],claim);
   return true;
  }
  if(stage===4&&!mobs.some(m=>m.alive)&&a.boss){
   if(near(760)){loadMap(idx(c,0));return true}
   if(s.ended&&near(1270)){
    const b=monster(now(),1120,GROUND,0,true);
    b.deep=true;b.elapsed=0;b.hp=b.maxHP=Math.round(Math.max(132000,b.maxHP)*1.45);
    b.level=60;b.touch=Math.max(100,b.touch*1.22|0);b.name='심층 · '+b.name;
    mobs=[b];return true;
   }
   if(near(1010)){mobs=[monster(now(),1120,GROUND,0,true)];return true}
  }
  return false;
 }
 return {leaderNote,debugSites:sites,debugPosts:c=>letters[c]?.[2],absorb,extras,install,begin,miniMarkers,guidance,nextStop,nextGate,portalHint,returnGate,travelMarker,restore,enter,portal,talk,draw,drawEnemy,enemyBarHeight,board,log,strike,tick,killed,goal,warningHit,combatCues};
})();
