'use strict';
// Presentation only. All receipts, tracking and active-slot checks belong to LeafQuestLog.
window.LeafQuestUI=(()=>{
 const log=window.LeafQuestLog,board=$('questPanel'),paper=board.querySelector('.quest-paper');
 const types={main:'메인',side:'일반',job:'직업',daily:'일일'};
 const states={active:'진행 중',ready:'완료 가능',available:'수락 가능',completed:'완료한 퀘스트'};
 const icons={
main:'<path d="M12 1 22 11 12 23 2 11Z" fill="currentColor" stroke="#84521a"/><path d="M7 15Q6 7 17 6Q18 14 10 16L15 9Z" fill="#705019"/>',
sub:'<path d="M3 4h18v13H11l-6 5v-5H3Z" fill="#559fc4" stroke="#315a73"/><path d="M7 9h10M7 12h7" stroke="white" stroke-width="1.5"/>',
job:'<path d="M12 2 21 5v7Q21 17 12 22Q3 17 3 12V5Z" fill="#9663b9" stroke="#5a376c"/><path d="M12 5 14 10 18 11 14 13 12 18 10 13 6 11 10 10Z" fill="#fce3ff"/>',
pin:'<path d="M12 22C5 14 4 11 4 9a8 8 0 1 1 16 0q0 4-8 13Z" fill="currentColor"/><circle cx="12" cy="9" r="3.3" fill="#fff2ca"/>',
flag:'<path d="M5 22V3M6 4Q9 1 13 4T21 4L21 14Q18 16 13 14T6 14Z" stroke="currentColor" fill="currentColor" stroke-width="2"/>',
check:'<path d="M4 12l5 5L20 6" stroke="currentColor" stroke-width="3.2" fill="none"/>',
book:'<path d="M2 5Q7 3 12 7Q17 3 22 5V20Q16 18 12 21Q8 18 2 20Z" fill="#d8973a" stroke="#ffde88"/><path d="M3 3Q7 2 12 5Q17 2 21 3V17Q16 16 12 19Q8 16 3 17Z" fill="#fff1b6" stroke="#91602b"/><path d="M12 5v14M5 7l5 1m-5 2 5 1m4-2q0-3 5-3q0 4-5 4" stroke="#996c30" fill="none"/>',
up:'<path d="M5 15L12 8L19 15" stroke="currentColor" stroke-width="2" fill="none"/>',
down:'<path d="M5 9L12 16L19 9" stroke="currentColor" stroke-width="2" fill="none"/>'};
const ico=(key,w=18)=>'<svg viewBox="0 0 24 24" width="'+w+'" height="'+w+'">'+icons[key]+'</svg>';

 const symbol=t=>ico(t==='daily'?'book':t==='side'?'sub':t,19);
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const number=n=>Number(n||0).toLocaleString('ko-KR');
 const supplies=new Set(['small_hp_potion','small_mp_potion','hp_potion','mp_potion','mixed_potion','return_sunleaf','return_windvale','return_windhaven','return_nearest']);
 const supplyIcon=id=>supplies.has(id)?'gear/supplies/'+(id==='return_windhaven'?'return_windvale':id)+'.webp':null;
 const villagers=['베론','루미','로빈','미아','던컨','레온'];
 const views=new Set('homeYard home village farm hill flowers fire ruins wind training mushroom camp trial crystal cave windhaven'.split(' '));
 function portrait(q){
  const person=typeof Windhaven!=='undefined'&&(Windhaven.npc(q.npcId)||
   [...Windhaven.data.windhaven.npcs,Windhaven.data.campMerchant].find(n=>n.npcName===(q.npcName||q.npc)));
  if(person&&person.npcId!=='leon'){
   const k=person.portrait.index;
   return 'merchants.webp) '+(k%3)*50+'% '+(k>=3?100:0)+'%/300% 200%';
  }
  const i=villagers.indexOf(q.npcName||q.npc);
  if(i>=0)return 'villagers.webp) '+(i%3)*50+'% '+(i>=3?100:0)+'%/300% 200%';
  if(q.npc==='엘리나')return 'elina.webp) '+(q.id==='farewell'?100:0)+'% 0/200% 100%';
  if(q.npc==='모험가'||q.npc===custom.name)return 'adventurers.webp) '+(custom.gender==='female'?100:0)+'% 0/200% 100%';
  return 'leaves.svg) center/80% no-repeat';
 }
 const dialog=document.createElement('dialog'),nav=document.createElement('button');
 dialog.id='journal';dialog.setAttribute('aria-labelledby','jr-title');
 dialog.innerHTML='<div id="jrwin"><header>'+ico('book',33)+'<span id="jr-title">퀘스트</span><div class="flour"></div><span class="jr-count"></span><button class="closejr" aria-label="퀘스트 닫기">×</button></header>'+
  '<div class="jrbody"><aside><nav aria-label="분류"></nav><div class="jrlist"></div></aside><article></article></div></div>';
 document.body.append(dialog);
 const find=s=>dialog.querySelector(s),list=find('.jrlist'),detail=find('article');
 nav.type='button';nav.className='navbutton';nav.id='jr-open';nav.setAttribute('aria-haspopup','dialog');
 nav.innerHTML='퀘스트 <kbd hidden></kbd>';$('openSkills').before(nav);
 window.LeafMedals?.attach();
 const summary=document.createElement('span'),hud=document.createElement('div');
 summary.className='jrhead';hud.id='jrhud';board.querySelector('summary').append(summary);paper.append(hud);
 let slot=null,selected=null,category='all',last='',lastRead=0,previous=new Set(),owner,notice='',lastKey='',lastHint='';
 const folded=new Set();
 const current=q=>q.type==='main'&&q.status!=='completed';
 // The sheets have four columns. Preserve the natural height (eight rows on the boss).
 const monsters=new Map([
  ['grass_slime','wind-forest/windleaf'],['mushroom_slime','sun-mushroom/redcap'],
  ['crystal_slime','star-crystal/stardrop'],['corrupted_crystal_slime','crystal-heart/boss']
 ]);
 const contacts=new Map(['veron','lumi','robin','mia','duncan','leon','elina'].map((id,i)=>[id,villagers[i]||'엘리나']));
 function targetIcon(o){
  const icon=window.LeafChapterUI?.icon(o.itemId);
  if(icon)return '<img class="slm" alt="" src="'+icon+'">';
  const art=monsters.get(o.monsterId);
  if(art)return '<div aria-hidden="true" class="slm" style="background-image:url(assets/story/'+art+'.webp)"></div>';
  const npc=!o.monsterId&&(contacts.get(o.targetNpcId)||window.LeafWindhavenField?.npc(o.targetNpcId)?.npcName);
  return npc?'<div class="slm jrcontact" role="img" aria-label="목표 인물 '+npc+'" style="background:#f9dda0 url(dialogue/'+portrait({npc})+'"></div>':'';
 }
 const doneGoal=o=>o.total>0&&o.count>=o.total;
 // The journal owns the transition to the new route. Never append a second main quest here.
 const reports=new Map([['knightCommander','기사단장'],['leon','레온'],['windhaven_general','잡화 상인'],['camp','야영지 상인']]);
 const reporter=q=>q.type==='side'?q.npc:window.LeafWindhavenField?.npc(q.reportNpcId)?.npcName||reports.get(q.reportNpcId);
 function reportLine(q){
  if(q.id?.startsWith('mastery:')&&q.status==='available')return '';
  if(q.id==='guild:letter'||q.id?.startsWith('departure:')||q.id?.startsWith('wayboard:')||q.id?.startsWith('oath:'))return '';
  if(q.id?.startsWith('twins:'))return '<div class="jr-report">'+(q.status==='completed'?ico('check',16)+'현장 보상 수령 완료':ico('flag',16)+'세 장면 복원 시 바로 지급')+'</div>';
  const who=reporter(q);
  if(!who||q.objectives.some(o=>o.kind==='deliver'&&o.targetNpcId===q.reportNpcId))return '';
  return '<div class="jr-report">'+(q.status==='completed'?ico('check',16):ico('flag',16))+who+'에게 보고'+
   (q.status==='ready'?' · 지금 가능':q.status==='completed'?' 완료':'')+'</div>';
 }
 function goal(o,animate=false){
  const done=doneGoal(o);
  const percent=Math.max(0,Math.min(100,100*o.count/(o.total||1)));
  return '<div class="target'+(done?' achieved':'')+(animate?' pop':'')+'">'+
   (done?ico('check',22):targetIcon(o))+
   '<div class="jrmeasure"><div class="jrf"><span>'+escape(o.label)+'</span><span class="tally"><b>'+number(o.count)+'</b> / '+number(o.total)+'</span></div>'+
   '<div class="jrbar"><i style="width:'+percent+'%"></i></div></div></div>';
 }
 function fillReward(q){
  const row=find('.rewards'),r=q.reward;
  if(!row||!r)return;
  const add=(name,count,src,icon)=>{
   const entry=document.createElement('div');
   if(src){icon=document.createElement('img');icon.src=src;icon.alt=''}
   if(icon)entry.append(icon);
   entry.append(document.createTextNode(name));
   if(count){const qty=document.createElement('b');qty.textContent=number(count);entry.append(qty)}
   row.append(entry);
  };
  if(r.xp)add('경험치',r.xp,'dialogue/leaves.svg');
  if(r.coins)add('코인',r.coins,'assets/leaf-coin.png');
  if(r.hpPotions)add('체력 물약',r.hpPotions,supplyIcon('hp_potion'));
  if(r.potions)add('혼합 물약',r.potions,supplyIcon('mixed_potion'));
  if(r.itemLabel&&!r.items?.length)add(r.itemLabel);
  for(const id of r.items||[]){
   if(id==='shared_vampire_cape'){const it=window.LeafFirstJob?.get(id);add('밤의 흡혈귀 망토',1,null,it?LeafFirstJob.icon(it):null);continue}
   if(id==='shared_rabbit_gloves'){const it=window.LeafFirstJob?.get(id);add('달토끼 장갑',1,null,it?LeafFirstJob.icon(it):null);continue}
   if(id==='보리 기사단의 훈장'){add(id,1,'assets/story/feast/badge.webp');continue}
   if(id==='토끼 분장 소품'){add(id,1);continue}
   const item=window.LeafGearUI?.rewardItem(id);
   add(item?.name||id,null,supplyIcon(id),item?.icon);
  }
  if(!row.children.length)row.textContent='별도 보상 없음';
 }
 function locationOf(q){
  const id=MAPS[q.map]?.storyId||'field-'+q.map;
  return LeafAtlasData.pages().flatMap(page=>page.nodes).find(n=>n.id===id||
   (['village','fire','ruins'].includes(id)&&n.place==='village'));
 }
 // Between the forest report and first town entry there is no active quest.
 // Show the chapter's direction without creating a quest, pin or reward.
 function windDirection(){
  const a=p.story,w=a?.journal?.windhaven;
  if(!a?.chapter||a.id!=='patrol'||a.status!=='done'||a.huntTrip||p.job||w?.index!==3||
     w.route||w.destinationJob||MAPS[p.map]?.storyId!=='wind')return '';
  const direction=window.LeafChapter?.instruction();
  return direction?direction+' · '+Story.control('dropThrough'):'';
 }
 // Keep the optional work in the same quest list. An unaccepted request
 // is a link to its details, never a pinned quest or a new journal entry.
 function opportunities(q,v){
  if(academyOptions[q?.id])return academyOptionsFor(q,v);
  if(v?.split&&q?.type==='main'&&['active','ready'].includes(q.status)&&/^lastleaf:\d+$/.test(q.id)){
   const chapter=Number(q.id.slice(9)),id='twins:'+chapter;
   const cue=globalThis.LeafTwinRoads?.entryCue?.(chapter);
   const twin=cue&&v.quests?.find(x=>x.id===id&&x.map===p.map&&!x.claimed&&['active','available'].includes(x.status));
   if(twin&&!p.story?.journal?.muted?.includes(id)&&!v.tracked?.includes(id)){
    const count=twin.objectives?.[0]?.count||0;
    const line=cue+' · 두 사람의 발자국'+(twin.status==='active'?' '+count+'/3':'');
    return [{id,line,priority:3,tracked:false,chapter,cue,
     detail:line+' · 세 장면 복원 시 수호자전에서 체력 25% 회복'}];
   }
  }
  if(v?.split&&q?.type==='main'&&q.status==='active'&&/^lastleaf:\d+$/.test(q.id)){
   const c=q.id.split(':')[1],here=MAPS[p.map]?.finale;
   const atHome=here?.stage===0&&String(here.chapter)===c;
   const r=v.quests?.find(o=>o.id==='lastleaf:post:'+c);
   if(!r||r.claimed||p.story?.journal?.muted?.includes(r.id))return [];
   const ready=r.status==='ready',training=q.objectives?.[0]?.kind==='level';
   if(training&&r.status==='active'&&!v.tracked?.includes(r.id)){
    const o=r.objectives?.[0];if(!o)return [];
    const line=(MAPS[r.map]?.name||r.region)+' · '+o.label+' '+o.count+'/'+o.total;
    return [{id:r.id,priority:1,line,detail:line+' · 보고 시 '+number(r.reward?.xp)+' EXP',tracked:false}];
   }
   if(!ready&&r.status!=='available')return [];
   if(!atHome&&!training&&!(ready&&c==='5'&&p.level<60))return [];
   const who=r.npc.replace(/^기록관 /,''),line=who+'에게 '+(ready?'의뢰 보고':'부탁 받기');
   const area=MAPS[r.map]?.name||r.region;
   const prize=p.level<60&&r.reward?.xp?number(r.reward.xp)+' EXP':number(r.reward?.coins||0)+' 코인';
   return [{id:r.id,priority:ready?0:2,line:(atHome?'':area+' · ')+line,
    detail:area+' · '+line+(ready?'  +'+prize:'  (보고 시 '+prize+')'),tracked:v.tracked?.includes(r.id)}];
  }
  if(!q||!v.split||q.type!=='main'||q.status==='completed'||!q.id.startsWith('vow:')||p.secondJob||p.level>=30)return [];
  const here=MAPS[p.map]?.journey;
  const training=q.objectives[0]?.kind==='level';
  // Tool repair directions also set fieldNote, but are not Maren surveys.
  const field=v.quests.find(row=>row.id.startsWith('survey:')&&row.fieldNote&&!row.claimed&&row.status!=='completed'&&
   !p.story?.journal?.muted?.includes(row.id));
  const currentSite=field&&!v.tracked.includes(field.id);
  if(!training&&here?.i>0){
   const stops=[];
   const request=v.quests.find(r=>r.siteHint&&r.id.startsWith('dispatch:'+here.key+':')&&
    (r.status==='available'||r.status==='active')&&!r.claimed&&!p.story?.journal?.muted?.includes(r.id));
   if(request&&!v.tracked.includes(request.id)){
    const {object,town,started}=request.siteHint,offered=request.status==='available';
    const who=request.npc.split(' ').at(-1);
    const line=offered?town+' · '+who+'에게 부탁 받기':'오른쪽 · '+object+' 조사'+(started?' 이어 하기':'');
    const detail=offered?line+' · 수락하면 이곳에 '+object+' 등장':line+' · '+request.npc+'에게 보고';
    stops.push({id:request.id,line,detail:detail+'  +'+number(request.reward.xp)+' EXP',tracked:false,priority:0});
   }
   if(currentSite){
    const word=field.fieldNote;
    // Give a stop the player can finish here priority over a trip back
    // for an unsigned request. A local task already accepted still wins.
    const line=field.id.endsWith(':1')&&field.objectives?.[0]?
     '채집 '+field.objectives[0].count+'/2곳 · 마렌 보고 +'+number(field.reward.xp)+' EXP':word;
    stops.push({id:field.id,priority:1,line,detail:word+' · 마렌에게 보고 시 '+number(field.reward.xp)+' EXP',tracked:false});
    if(request?.status==='available')stops.reverse();
   }
   return stops;
  }
  if(!training&&(!here||here.i!==0))return [];
  const groups=new Map();
  for(const r of v.quests){
   if(r.type!=='side'||r.claimed||r.status==='completed'||p.story?.journal?.muted?.includes(r.id))continue;
   const [kind,k]=r.id.split(':');
   if(kind!=='survey'&&kind!=='dispatch')continue;
   const local=here?.i===0&&here.key===(r.reportAt||k);
   if(!local&&(!training||r.status!=='ready'&&!r.reportAt&&!(kind==='dispatch'&&k===q.id.split(':')[1])))continue;
   const tag=kind+':'+(r.reportAt||k);
   if(!groups.has(tag))groups.set(tag,[]);
   groups.get(tag).push(r);
  }
  const notes=[];
  for(const group of groups.values()){
   const ready=group.filter(r=>r.status==='ready');
   const offered=group.filter(r=>r.status==='available');
   const rows=ready.length?ready:offered;
   if(!rows.length)continue;
   const bundle=training&&offered.some(row=>row.reportAt===q.id.split(':')[1]&&row.id.startsWith('survey:'));
   const finished=offered.filter(row=>row.objectives?.some(o=>o.total>0&&o.count>=o.total));
   const credited=(bundle?ready:[]).concat(finished);
   const r=ready[0]||credited[0]||rows[0],area=MAPS[r.map]?.name||r.region;
   const earned=rows.reduce((n,s)=>n+(s.reward?.xp||0),0);
   const who=r.npc.replace(/^기록관 /,'');
   const line=ready.length?who+'에게 '+ready.length+'건 보고':who+'에게 '+(r.id.startsWith('survey:')?'현장 조사':'부탁')+' 받기';
   const place=here?.i===0&&here.key===(r.reportAt||r.id.split(':')[1])?'':area+' · ';
   if((bundle||!ready.length)&&credited.length){
    const sum=credited.reduce((n,x)=>n+(x.reward?.xp||0),0);
    notes.push({id:(finished[0]||r).id,priority:1,line:place+'마렌 · 기존 기록 '+credited.length+'건 +'+number(sum)+' EXP',
     detail:area+' · 마렌에게 수락 후 '+credited.length+'건 보고  +'+number(sum)+' EXP',tracked:false});
    continue;
   }
   // Take the local request before leaving. Old unsigned pages travel with Maren.
   const localOffer=!training&&r.id.startsWith('dispatch:')&&!place;
   notes.push({id:r.id,priority:(ready.length?0:localOffer?0.5:2)+(place?1:0),line:place+line+(earned?(ready.length?' +':' · 총 ')+number(earned)+' EXP':''),
    detail:area+' · '+line+(ready.length?'  +'+number(earned)+' EXP':'  ('+rows.length+'건 완료 시 '+number(earned)+' EXP)'),
    tracked:rows.length===1&&v.tracked.includes(r.id)});
  }
  if(training){
   const w=v.quests.find(r=>r.id.startsWith('wayboard:')&&!r.claimed&&!p.story?.journal?.muted?.includes(r.id));
   if(w){
    const where=here?.key===w.id.split(':')[1]&&!here.i?'':w.region+' · ';
    const line=where+'작전판 · '+(w.status==='ready'?'결과 보고':w.status==='active'?'실습 이어 하기':'길잡이 실습');
    notes.push({id:w.id,priority:w.status==='ready'?0:2.5,line,detail:line+'  +'+number(w.reward.xp)+' EXP',tracked:v.tracked.includes(w.id)});
   }
  }
  if(training&&currentSite){
   notes.push({id:field.id,priority:1.5,line:field.fieldNote,
    detail:field.fieldNote+' · 마렌에게 보고 시 '+number(field.reward.xp)+' EXP',tracked:false});
  }
  return notes.sort((a,b)=>a.priority-b.priority);
 }
 // Suggest only a quest the journal actually exposes. Never start it or move a pin.
 const academyOptions={
  'caldeon:cloverPatrol':['milly-bracelet'],'caldeon:puffPatrol':['milly-bracelet'],
  'caldeon:patrolLevel':['milly-bracelet'],'caldeon:dewbrookMeadow':['rowen-lunch','tomas-letters'],
  'caldeon:barleyFields':['rose-barley'],'caldeon:training15':['rose-barley','rowen-lunch','tomas-letters'],
  'harvest:4':['lost-sheep'],'harvest:10':['mill-repair','lost-sheep'],
  'harvest:24':['albert-1'],'harvest:12':['albert-','lost-sheep','mill-repair']
 };
 function academyOptionsFor(q,v){
  const choices=academyOptions[q.id];
  if(!choices||!v?.split||q.status!=='active'||q.type!=='main'||p.job!=='warrior')return [];
  // Offer a companion errand while still in the village, never ask for a detour in the field.
  if((q.id==='harvest:4'||q.id==='harvest:10')&&MAPS[p.map]?.storyId!=='boriyeoul')return [];
  if(q.id==='harvest:12'&&q.objectives[0]?.kind!=='level')return [];
  const order=id=>choices.findIndex(k=>id==='side:'+k||k.endsWith('-')&&id.startsWith('side:'+k));
  return v.quests.filter(r=>order(r.id)>=0&&!r.claimed&&['available','active','ready'].includes(r.status)&&
   !p.story?.journal?.muted?.includes(r.id)).map(r=>{
    const priority=({ready:0,active:10,available:20})[r.status]+order(r.id);
    const who=r.npcName||r.npc,stage=r.status==='ready'?'보고':r.status==='active'?'진행 중':'수락';
    const reward=r.reward?.xp?' · +'+number(r.reward.xp)+' EXP':'';
    return {id:r.id,priority,xp:r.reward?.xp||0,tracked:v.tracked?.includes(r.id),
     line:who+' · '+stage,detail:r.title+' · '+r.region+' · '+who+' ('+stage+')'+reward};
   }).sort((a,b)=>a.priority-b.priority);
 }
 function academyPreparation(q,offers){
  if(!academyOptions[q.id]&&q.id!=='harvest:20')return '';
  const goal=academyGoal(q);
  if(!goal)return '';
  const {target,left}=goal,hunt=window.LeafRoads?.academyHunt;
  const alone=hunt?.(q.map,target);
  const lights=q.fieldPlan?.beacons,ready=offers.filter(o=>o.priority<10);
  const bonus=lights?.preparing?lights.total:ready.reduce((n,r)=>n+r.xp,0);
  const after=bonus&&hunt?.(q.map,target,bonus);
  const option=after&&after.kills<alone?.kills?'<br>'+(lights?.preparing?'남은 등불을 모두 밝히면':'완료한 의뢰를 먼저 보고하면')+
    (after.kills?' 약 '+number(after.kills)+'마리':' 추가 사냥 없이 달성'):'';
  return '<div class="jrprep"><div><b>수련 · Lv. '+number(target)+'</b><span>'+number(left)+' EXP 남음</span></div>'+
   '<div class="jrplan">'+escape(q.region)+(alone?' · '+escape(alone.mob)+' 사냥만 하면 약 '+number(alone.kills)+'마리'+option:'')+'</div></div>';
 }
 function preparation(q,training=''){
  if(q.oathPlan)return oathPreparation(q.oathPlan);
  if(q.fieldPlan){
   const buttons=q.fieldPlan.tasks.map(t=>{
    const link=t.offer?'data-offer="'+escape(t.offer)+'" title="의뢰 자세히 보기"':
     'data-prep-map="'+t.map+'" title="'+escape(t.area)+' 지도 보기"';
    return '<button type="button" '+link+'>'+ico(t.offer?'book':'pin',15)+
     '<span><b>'+escape(t.name)+'</b> · '+escape(t.area)+'<small>'+escape(t.hint)+'</small></span>'+
     '<strong>'+escape(t.value)+'</strong></button>';
   });
   const lamps=q.fieldPlan.beacons;
   if(lamps){
    const {done,count,total,left,preparing}=lamps;
    const note=preparing?(training?'':'Lv. 25까지 '+number(left)+' EXP 남음 · ')+'남은 등불 '+number(total)+' EXP · 금빛 밧줄을 찾아보세요.':
     '금빛 밧줄을 올라 구조대가 돌아올 길을 밝혀 주세요.';
    return '<div class="jrprep jrfield"><div><b>선택 · 구조대의 등불 '+done+'/'+count+'</b><span>눌러서 지도 보기</span></div>'+
     '<div class="jrplan">'+escape(note)+'</div>'+buttons.join('')+'</div>';
   }
   return '<div class="jrprep jrfield"><div><b>가는 길에 할 일</b><span>선택 활동</span></div>'+buttons.join('')+'</div>';
  }
  const data=q.preparation;if(!data)return '';
  const head='<div class="jrprep"><div><b>수호자 준비 · Lv. '+number(data.target)+'</b><span>'+number(data.left)+' EXP 남음</span></div>';
  const {dusk:d,local,huntOnly,area,mob,kills,optional,shorter:alt}=data;
  const goal='Lv. '+number(data.target)+' 달성';
  const count=n=>n?'약 '+number(n)+'마리':'추가 사냥 없이 '+goal;
  const route=local?'<div class="jrnear"><b>'+escape(area)+'에서</b> · '+escape(local.label)+
   ' → '+(local.kills?escape(mob)+' '+count(local.kills):goal)+'</div>':'';
  const plain=huntOnly?'<div class="jrplain">'+escape(area)+'에서 사냥만 하면 <b>'+escape(mob)+' '+count(huntOnly)+
   '</b><small>일반 몬스터 기준 · 이곳에서 받는 생태 조사 보상 포함</small></div>':'';
  const path=data.tasks.map(t=>{
   const next=t.nextXP??t.xp,total=t.totalXP??t.xp;
   const title=t.unit==='장면'?'':next<total?'다음 '+t.unit:t.unit==='보고'?'보고 시':'';
   const value=(title?'<small>'+escape(title)+'</small>':'')+'+'+number(next)+' EXP'+
    (next<total?'<small>남은 총 '+number(total)+' EXP</small>':'');
   return '<button type="button" data-prep-map="'+t.map+'" title="'+escape(t.area)+' 지도 보기">'+
    ico('pin',15)+'<span><b>'+escape(t.name)+'</b> · '+escape(t.area)+'<small>'+escape(t.hint)+'</small></span>'+
    '<strong class="jrstep">'+value+'</strong></button>';
  }).join('');
  const together=d?.kills&&optional&&d.together<d.kills?'<br>의뢰·동행까지 마치면 '+count(d.together):'';
  const story=d?'<div class="jrplan"><b>'+escape(d.title)+'</b> · '+(d.kills?'남은 '+number(6-d.i)+'장면을 마치면 '+
   escape(mob)+' '+count(d.kills):'남은 장면 중 '+number(d.steps)+'개만 마쳐도 '+goal)+together+'</div>':'';
  const cards=head+route+plain+path+story;
  const basis=[d&&'검은 잎 제외',optional&&'의뢰·동행을 마친 뒤'].filter(Boolean).join(' · ');
  const comparison=basis?'<b>'+escape(basis)+'</b><br>':'';
  const sameField=escape(area)+' · '+escape(mob)+' '+count(kills);
  if(alt?.route?.length){
   const steps=alt.route.map((s,i)=>escape((i+1)+'. '+s.area+' · '+s.mob+' '+number(s.count)+'마리'+
    (s.marks.length?' (누적 '+s.marks.join('·')+'마리 보상)':'')));
   return cards+'<div class="jrplan">'+comparison+'생태 조사 병행 · 약 '+number(alt.kills)+'마리<br>'+
    steps.join('<br>')+'<br>위 생태 조사를 누르면 지도가 열려요.'+
    (optional?'<br>한 사냥터에서 채울 경우 · '+sameField:'')+'</div></div>';
  }
  const rest=optional||!huntOnly?'<div class="jrplan">'+comparison+(kills?sameField:'추가 사냥 없이 '+goal)+'</div>':'';
  return cards+rest+'</div>';
 }
 function oathPreparation(data){
  const {target,left,immediate,local,other,earlier,area,kills,huntOnly,fieldMap,suggestion}=data;
  const hunting=window.LeafQuestLog?.prefersHunt?.(fieldMap);
  const head='<div class="jrprep jroath"><div><b>전직 준비 · Lv. '+number(target)+'</b><span>'+number(left)+' EXP 남음</span></div>';
  const path=data.path;
  const groups=path?[['작전판',path.drills],['현장',path.road]]:[['이 지역 활동',local]];
  const totals=[['바로 보고',immediate],...groups,['이전 지역 미완',other,earlier]].filter(([,xp])=>xp>0)
   .map(([label,xp,id])=>{
    const text=label+' <b>+'+number(xp)+' EXP</b>';
    return id?'<button type="button" data-offer="'+escape(id)+'" title="이전 지역의 미완료 의뢰 보기">'+text+' ›</button>':'<span>'+text+'</span>';
   }).join('');
  const work=immediate&&local?'보고와 이 지역 활동':immediate?'보고':'이 지역 활동';
  let estimate;
  if(hunting)estimate=huntOnly?area+'에서 사냥만 하면 약 '+number(huntOnly)+'마리':area+'에서 '+number(left)+' EXP 필요';
  else if(left>immediate+local)estimate=(immediate+local?work+' 후 ':'')+
   (kills?area+'에서 약 '+number(kills)+'마리':number(left-immediate-local)+' EXP 필요');
  else if(immediate>=left)estimate='마친 의뢰를 보고하면 '+target+'레벨에 도달할 수 있어요.';
  else if(path?.townOnly&&path.rounds)estimate=(immediate?'완료한 의뢰를 보고하고 ':'')+'작전판 실습 '+path.rounds+'건을 보고하면 마을에서 '+target+'레벨에 도달해요.';
  else if(path?.noHunt){
   const acts=[path.rounds&&'작전판 '+path.rounds+'건',path.requests&&'주민 부탁 '+path.requests+'건',
    path.collect&&'채집 '+path.collect+'곳',path.rubbing&&'푸른 탁본'].filter(Boolean);
   estimate='추가 토벌 없이 '+target+'레벨에 도달할 수 있어요. '+(acts.length?acts.join(' · ')+' 후 ':'')+'마을에 보고하세요.';
  }else estimate=work+'으로 '+target+'레벨에 도달할 수 있어요.';
  const previous=!hunting&&earlier&&Number.isFinite(data.withEarlier)?
   '<br>이전 지역 조사까지 보고하면 '+(data.withEarlier?'추가 사냥 약 '+number(data.withEarlier)+'마리':number(target)+'레벨에 도달해요.'):'';
  const map=Number.isInteger(fieldMap)?'<button type="button" data-prep-map="'+fieldMap+'" title="'+escape(area)+' 지도 보기">'+ico('pin',15)+escape(area)+' 지도</button>':'';
  const toggle=(suggestion||hunting)&&map?'<button type="button" data-hunt="'+fieldMap+'" aria-pressed="'+!!hunting+'">'+ico('flag',15)+'사냥터 우선'+(hunting?' 해제':'')+'</button>':'';
  const tasks=data.tasks.map(t=>'<button'+(!hunting&&data.next?.id===t.id?' data-recommended="true"':'')+' class="jroffer" type="button" data-offer="'+escape(t.id)+'" title="일반 퀘스트 보기">'+
   ico('book',15)+'<span><b>'+escape(t.name)+'</b>'+(t.area?' · '+escape(t.area):'')+'<small>'+escape(t.hint)+'</small></span><strong>+'+number(t.xp)+' EXP</strong> ›</button>').join('');
  return head+(totals?'<div class="jrtotals">'+totals+'</div>':'')+'<div class="jrplan">'+escape(estimate)+previous+
   (map?'<div class="jrroute">'+map+toggle+'</div>':'')+'</div>'+
   (tasks?'<div class="jrchoices">선택 활동 · 눌러서 의뢰 보기'+(!hunting&&data.next?'　◆ 다음 추천':'')+'</div>'+tasks:'')+'</div>';
 }
 // Keep the HUD at a single side quest. In the notebook, opening a line
 // only switches the detail page. It never accepts, pays, or pins a quest.
 function notebook(q,v){
  if(!q.id.startsWith('survey:')||q.claimed||p.secondJob||p.level>=30)return '';
  const desk=q.reportAt||q.id.split(':')[1];
  const rows=v.quests.filter(r=>r.id.startsWith('survey:')&&!r.claimed&&!p.story?.journal?.muted?.includes(r.id)&&
   (r.reportAt||r.id.split(':')[1])===desk);
  if(!rows.length)return '';
  const done=r=>r.objectives[0].count>=r.objectives[0].total;
  // A normal desk pays signed pages first. The combined oath desk takes
  // signatures first so that crossing level 30 cannot strand a receipt.
  const ready=rows.filter(r=>r.status==='ready'),unsigned=rows.filter(r=>r.status==='available');
  const pending=unsigned.filter(done),sum=list=>list.reduce((n,r)=>n+r.reward.xp,0);
  const across=v.quests.some(r=>r.oathPlan&&r.id==='vow:'+desk)&&
   v.quests.some(r=>r.reportAt===desk&&r.id.startsWith('survey:')&&r.id.split(':')[1]!==desk);
  const split=ready.length&&pending.length&&!across;
  const value=sum(ready)+(split?0:sum(pending));
  const tip=split?'마렌에게 '+ready.length+'건 보고 후 수락 → 다시 '+pending.length+'건 보고 (+'+number(sum(pending))+' EXP)':
   (unsigned.length&&across&&ready.length||pending.length)?'수락 후 다시 말을 걸어 보고하세요.':
   ready.length?'마렌에게 보고하세요.' : '수락 전의 사냥과 채집, 탁본도 기록돼요.';
  const head='<div class="jrprep jroath jrnotes"><div><b>마렌의 조사 수첩</b><span>'+
   (value?(split?'먼저 보고 +':'보고 시 +')+number(value)+' EXP':'선택 활동')+'</span></div><div class="jrplan">'+tip+'</div>';
  return head+rows.map(r=>{
   const o=r.objectives[0],state=done(r)?(r.status==='ready'?'보고 가능':'기록 있음'):number(o.count)+' / '+number(o.total);
   const title=r.id.split(':')[1]===desk?r.title.split(' · ').at(-1):r.title;
   return '<button type="button" data-offer="'+escape(r.id)+'"'+(q.id===r.id?' aria-current="true"':'')+'>'+
    ico(done(r)?'book':'pin',15)+'<span><b>'+escape(title)+'</b> · '+state+
    (done(r)?'':'<small>'+escape(r.fieldNote||o.label)+'</small>')+'</span><strong>+'+number(r.reward.xp)+' EXP</strong> ›</button>';
  }).join('')+'</div>';
 }
 function showDetail(q,v){
  if(!q){detail.innerHTML='<div class="blank">'+ico('book',46)+'표시할 퀘스트가 없어요.</div>';return}
  const pinned=v.tracked.includes(q.id),complete=q.status==='completed',area=locationOf(q);
  const full=!pinned&&v.tracked.length>=3;
  const canPin=!complete&&(!v.split||q.status!=='available'&&['main','side'].includes(q.type));
  const status=complete?'완료':states[q.status];
  const issuedOnAccept=(q.id==='knife'||q.id==='gear')&&q.reward?.items?.length;
  const description=escape(q.description);
  const offers=q.oathPlan?[]:opportunities(q,v).filter(o=>!q.fieldPlan?.tasks.some(t=>t.offer===o.id));
  const training=academyPreparation(q,offers),scroll=returnScroll(q,v.slot);
  detail.innerHTML='<div class="jrhero"><div class="jrmeta">'+symbol(q.type)+escape(types[q.type])+' 퀘스트 <em>'+status+'</em></div>'+
   '<h1>'+escape(q.title)+'</h1><div class="place">권장 Lv. '+number(q.level)+' <span></span>'+ico('pin',16)+escape(q.region)+'</div></div>'+
   '<section>'+training+preparation(q,training)+(q.id==='windhaven:03'&&windDirection()?'<p><b>다음 목적지 · '+escape(windDirection())+'</b></p>':'')+
   '<div class="speech"><div class="leon"></div><div><strong>'+escape(q.npcName||q.npc)+'</strong> <small>의뢰인</small><p>'+((q.id.startsWith('lastleaf:')||q.id.startsWith('twins:')||q.id.startsWith('vow:')||(q.id.startsWith('dispatch:')||q.id.startsWith('wayboard:'))||q.id.startsWith('survey:'))?description.replace(/\n/g,'<br>'):description)+'</p></div></div>'+
   (v.dailyHistory?.[q.id]?.length?'<p>완료 기록 · '+escape(v.dailyHistory[q.id].join(', '))+'</p>':'')+'<h3>퀘스트 목표</h3>'+q.objectives.map(o=>goal(o)).join('')+reportLine(q)+
   (scroll?'<p class="jrscroll">인벤토리 → 소비 → <b>'+escape(scroll)+'</b> 더블 클릭'+returnLeg(q)+'</p>':'')+
   (q.reward?'<h3>완료 보상'+(q.claimed?'<em>수령 완료</em>':'')+'</h3><div class="rewards"></div>':'')+
   (offers.length?'<h3>함께 할 수 있는 일반 퀘스트</h3>'+offers.map(o=>
    '<button class="jroffer" data-offer="'+escape(o.id)+'">'+ico('book',16)+'<span>'+escape(o.detail)+'</span> ›</button>').join(''):'')+
   notebook(q,v)+(issuedOnAccept?'<small>장비는 수락할 때 지급돼요.</small>':'')+'</section>'+
   '<footer><small role="status">'+escape(notice||(full&&!complete?'최대 3개까지 추적할 수 있어요.':''))+'</small>'+
   '<button class="jrwhere">'+ico('pin',19)+'위치 확인</button>'+
   (!canPin?'':'<button class="jrpin" '+(full?'disabled':'')+'>'+ico('flag',17)+(pinned?'추적 해제':'퀘스트 추적')+'</button>')+'</footer>';
  if(area&&views.has(area.id))find('.jrhero').style.setProperty('--scenery','url("../assets/story/world-atlas/views/'+area.id+'.webp")');
  find('.leon').style.background='#e0bb7f url(dialogue/'+portrait(q);
  if(typeof StoryDialogue!=='undefined')StoryDialogue.paintSpeaker?.(find('.leon'),q.npcName||q.npc,q.description,'neutral',q.npcId);
  if(q.guildArt&&/^(miner|herbalist|scout)2?$/.test(q.guildArt))find('.leon').style.background='#e0bb7f url("assets/story/guild/'+q.guildArt+'.webp") center top / 95% auto no-repeat';
  if(q.id.startsWith('vow:')||(q.id.startsWith('dispatch:')||q.id.startsWith('wayboard:'))||q.id.startsWith('survey:')){
   const f=window.LeafRoads?.dialogueFace?.(q.npc);
   if(f)find('.leon').style.background='#e0bb7f url('+f.url+') '+(f.x/136*25)+'% '+(f.y/160/((f.page?7:6)-1)*100)+'% / 500% '+(f.page?700:600)+'% no-repeat';
  }
  if(q.npcId==='caravanDriver')find('.leon').style.background='#e0bb7f url(assets/story/remorse/rowen-face.webp) center bottom / contain no-repeat';
  if(q.npcId==='tomas'||q.npcId==='gatherer')find('.leon').style.background='#e0bb7f url(assets/story/caldeon/portraits.webp) 0 '+(q.npcId==='tomas'?'66.666%':'100%')+' / 400% 400% no-repeat';
  if(q.npcId==='caldeonMilly')find('.leon').style.background='#e0bb7f url(assets/story/caldeon/milly-face.webp) center bottom / contain no-repeat';
  fillReward(q);
  for(const button of detail.querySelectorAll('[data-offer]'))button.onclick=()=>{
   if(!valid(v.slot))return;
   const id=button.dataset.offer;
   if(!log.snapshot().quests.some(r=>r.id===id&&r.type==='side'&&!r.claimed)){refresh(true);return}
   category='side';selected=id;notice='';folded.clear();list.scrollTop=detail.scrollTop=0;refresh(true);
   list.querySelector('button[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  };
  for(const button of detail.querySelectorAll('[data-prep-map]'))button.onclick=()=>{
   if(!valid(v.slot))return;
   const map=Number(button.dataset.prepMap);
   const current=log.snapshot().quests.find(x=>x.id===q.id);
   if(current?.oathPlan?.fieldMap!==map&&!current?.preparation?.tasks.some(t=>t.map===map)&&
      !current?.fieldPlan?.tasks.some(t=>!t.offer&&t.map===map)){refresh(true);return}
   if(!locationOf({map})){find('footer small').textContent='아직 방문하지 않은 지역이에요.';return}
   close();
   if(!window.LeafAtlas.locate(map))open(q.id);
  };
  for(const button of detail.querySelectorAll('[data-hunt]'))button.onclick=()=>{
   if(!valid(v.slot))return;
   const on=button.getAttribute('aria-pressed')!=='true';
   const changed=log.prioritizeHunt(q.id,Number(button.dataset.hunt),on,v.slot);
   notice=changed?(on?'사냥터를 먼저 안내해요.':'선택 활동 안내를 다시 켰어요.'):'';
   refresh(true);
  };
  find('.jrwhere').onclick=()=>{
   if(!valid(v.slot))return;
   if(!area){find('footer small').textContent='아직 방문하지 않은 지역이에요.';return}
   close();
   if(!window.LeafAtlas.locate(q.map))open(q.id);
  };
  if(canPin)find('.jrpin').onclick=()=>{
   if(!valid(v.slot))return;
   notice=log.track(q.id,!pinned,v.slot)?'':'추적 목록을 다시 확인해 주세요.';
   refresh(true);
  };
 }
 function lostTown(){
  return window.LeafHarvest?.returnPoint?.();
 }
 function rescueButton(v,point){
  const host=find('.jr-count'),hero=p,book=p.story.journal.harvest,request=book.i;
  const button=document.createElement('button');
  button.type='button';button.className='jrreturn';button.textContent=MAPS[point].name+' 복귀';
  button.onclick=()=>{
   if(!dialog.open||!valid(v.slot)||hero!==p||p.story?.journal?.harvest!==book||request!==book.i||
      point!==lostTown()||Story.paused||StoryEvents.active()||StoryDialogue.active()||
      menuOpen&&menuOpen!=='questLog'||typeof kingFight!=='undefined'&&kingFight||
      typeof mobs!=='undefined'&&mobs.some(m=>m.alive&&(m.storyBoss||m.finaleBoss)))return;
   close();
   if(p!==hero||activeCharacterSlot!==v.slot||lostTown()!==point)return;
   loadMap(point);
  };
  host.replaceChildren(button);
 }
 function draw(v){
  const oldScroll=list.scrollTop,detailScroll=detail.scrollTop;
  const focus=dialog.contains(document.activeElement)?document.activeElement:null;
  const filter=v.quests.filter(q=>category==='all'||q.type===category);
  const sorted=Object.keys(states).flatMap(s=>filter.filter(q=>q.status===s));
  const q=sorted.find(q=>q.id===selected)||sorted[0];
  selected=q?.id;
  find('.jr-count').innerHTML='추적 중 <b>'+v.tracked.length+' / '+(v.split?2:3)+'</b>';
  const point=lostTown();
  if(point!=null)rescueButton(v,point);
  find('nav').innerHTML=Object.entries({all:'전체',...types}).filter(([t])=>t!=='daily'||v.quests.some(r=>r.type===t)).map(([t,title])=>
   '<button data-type="'+t+'" aria-pressed="'+(category===t)+'">'+(t==='all'?'':symbol(t))+title+'</button>').join('');
  list.replaceChildren();
  for(const [state,title] of Object.entries(states)){
   const rows=filter.filter(r=>r.status===state);
   if(state==='completed')rows.reverse();
   const group=document.createElement('details');
   group.open=!!rows.length&&!folded.has(state);
   group.innerHTML='<summary class="group">'+ico('up',16)+title+'<b>'+rows.length+'</b></summary>';
   group.ontoggle=()=>{if(group.isConnected&&rows.length)group.open?folded.delete(state):folded.add(state)};
   if(!rows.length)group.insertAdjacentHTML('beforeend','<p>해당하는 퀘스트가 없어요.</p>');
   for(const r of rows){
    const b=document.createElement('button'),active=selected===r.id;
    b.className=active?'current':'past';b.dataset.id=r.id;b.setAttribute('aria-pressed',String(active));
    b.innerHTML=(state==='completed'?ico('check',17):symbol(r.type))+'<span>'+escape(r.title)+
     (active?'<div>Lv. '+number(r.level)+'　·　'+escape(r.region)+'</div>':'')+'</span>'+
     (v.tracked.includes(r.id)?ico('flag',17):active?'':'<small>Lv. '+number(r.level)+'</small>');
    group.append(b);
   }
   list.append(group);
  }
  showDetail(q,v);list.scrollTop=oldScroll;detail.scrollTop=detailScroll;
  if(focus&&!focus.isConnected){
   const next=[...dialog.querySelectorAll('button')].find(b=>focus.dataset.hunt?b.dataset.hunt===focus.dataset.hunt:
    focus.dataset.id?b.dataset.id===focus.dataset.id:
    focus.dataset.type?b.dataset.type===focus.dataset.type:b.className===focus.className);
   next?.focus({preventScroll:true});
  }
 }
 function splitHud(tracked,key,v,watch){
  summary.innerHTML=ico('book',19)+'진행 중인 퀘스트'+(key?'<kbd>'+escape(key)+'</kbd>':'');
  hud.innerHTML=tracked.map(q=>{
   const side=q.type==='side',ready=q.status==='ready';
   if(!side&&ready&&q.keeperHint){
    return '<button class="jrsection jrmain" data-id="'+escape(q.id)+'">'+
     '<span class="jrkind">'+symbol(q.type)+'메인 퀘스트</span>'+
     '<strong>'+escape(q.title)+'</strong>'+
     '<span class="jrturn">'+escape(q.keeperHint)+'</span>'+
     '<span class="jrguide">선택 · 장비를 챙긴 뒤 거점으로</span></button>';
   }
   const mastery=q.id.startsWith('mastery:');
   const late=mastery||q.id.startsWith('lastleaf:')||q.id.startsWith('twins:')||q.id.startsWith('guild:')&&!!MAPS[q.map]?.finale;
   const tip=late&&!side&&q.surveyTip;
   const choice=late&&!side&&q.preparation?.local;
   const step=choice?.label&&(choice.dusk&&choice.escort||!q.survey?.includes(choice.dusk?'검은 잎':'기록 속 아이'))?
    choice.label+' → '+(choice.kills?'약 '+number(choice.kills)+'마리':'Lv.'+q.preparation.target):'';
   const plan=q.oathPlan,next=plan?.next??(plan?.suggestion&&!window.LeafQuestLog?.prefersHunt?.(plan.fieldMap)?plan.suggestion:null);
   const offer=plan?(next&&!v?.tracked?.includes(next.id)&&!p.story?.journal?.muted?.includes(next.id)?
    {id:next.id,line:next.label}:null):v&&opportunities(q,v).find(o=>!o.tracked);
   const twin=side&&q.map===p.map&&q.id.startsWith('twins:')?Number(q.id.slice(6)):null;
   const entrance=twin!=null&&window.LeafTwinRoads?.entryCue?.(twin);
   if(entrance&&watch)watch.push({twin,cue:entrance});
   if(offer?.cue&&watch)watch.push({twin:offer.chapter,cue:offer.cue});
   const localRequest=(q.id.startsWith('guild:')||q.id.startsWith('dispatch:')||q.id.startsWith('wayboard:'));
   const oath=q.id.startsWith('oath:');
   const harvest=late||localRequest||oath||q.id.startsWith('side:albert-')||q.id.startsWith('caldeon:')||
    ['side:milly-bracelet','side:rowen-lunch','side:tomas-letters','side:rose-barley'].includes(q.id)||q.id.startsWith('vow:')||q.id.startsWith('survey:')||q.id.startsWith('harvest:')||q.id.startsWith('side:ashgate-')||['side:lost-sheep','side:mill-repair','side:boar-glen','side:shadow-cloak'].includes(q.id);
   const vow=q.id.startsWith('vow:');
   const academy=academyGoal(q),scroll=returnScroll(q,v?.slot);
   const lamps=academy&&q.fieldPlan?.beacons?.preparing?q.fieldPlan:null;
   const passage=!side&&window.LeafChapter?.passageHint?.();
   const road=(oath||localRequest||vow||q.id.startsWith('survey:'))&&window.LeafRoads?.routeGate?.(MAPS[q.map]);
   const via=road?MAPS[road.to]?.name:late?window.LeafFinale?.nextStop?.(MAPS[q.map]):harvest&&window.LeafHarvest?.nextStop?.(MAPS[q.map]);
   const gate=road||late&&window.LeafFinale?.nextGate?.(via);
   const interact=late&&(via==='기억의 길'||via==='기억의 길 · 수호자 앞'||via==='중앙 금빛 표식 · 거점 귀환');
   const cue=road&&window.LeafRoads?.gateCue?.(road);
   if(cue&&watch)watch.push({road,cue});
   const sideText=cue==='dropThrough'?Story.control('dropThrough'):cue==='left'?'← 왼쪽':cue==='right'?'오른쪽 →':
    !gate?'':gate.x<600?'← 왼쪽':gate.x>MAPS[p.map].width-420?'오른쪽 →':'중앙';
   const place=gate?sideText+' 포탈 · '+via:q.region;
   const localFinish=vow&&ready&&(q.objectives[0].kind!=='talk'||q.id.endsWith(':11'));
   const report=ready&&!mastery&&!localFinish&&!q.id.startsWith('wayboard:')&&!q.objectives.some(o=>o.label.includes('에게 보고'));
   const goals=q.objectives.map(o=>{
    const tally=number(o.count)+' / '+number(o.total)+(o.eliteCredit?'점':o.kind==='kill'&&!(late&&!side&&o.total===1)?'마리':'');
    const width=Math.min(100,Math.max(0,100*o.count/(o.total||1)));
    // Keep the turn-in and 20/20 on the same line on a 540px screen.
    const label=entrance?entrance+' · 발자국 입장':mastery&&q.fieldNote?'협력 던전 밖 토벌':mastery&&ready?q.npc+'에게 보고':side&&q.siteHint&&q.status==='active'?'오른쪽 · '+o.label:o.label;
    return '<span class="jrline"><span>'+escape(label)+'</span><b>'+tally+'</b></span>'+
     '<span class="jrtrack"><i style="width:'+width+'%"></i></span>'+(o.eliteCredit?'<span class="jrturn">일반 1점 · 무리 대장 3점</span>':'');
   }).join('');
   return '<button class="jrsection '+(side?'jrside':'jrmain')+'" data-id="'+escape(q.id)+'">'+
    '<span class="jrkind">'+symbol(q.type)+(side?'일반 퀘스트':'메인 퀘스트')+'</span>'+
    '<strong>'+escape(q.title)+'</strong>'+
    (passage?'<span class="jrturn">'+escape(passage)+'</span>':harvest&&q.region?'<span class="jrturn">'+escape(gate&&via===q.region?place:q.region)+'</span>'+
     (gate&&via!==q.region?'<span class="jrturn">'+escape(place)+'</span>':
      via&&via!==q.region?'<span class="jrturn">'+(interact?escape(Story.control('talk')):'다음 포탈')+' · '+escape(via)+'</span>':''):'')+goals+
    (academy?'<span class="jrturn">'+number(academy.left)+' EXP 남음 · '+escape(key||'퀘스트')+' 수련 안내</span>':'')+
    (lamps?'<span class="jrguide jrsurvey">선택 · 등불 '+lamps.tasks.length+'곳 · <b>+'+number(lamps.beacons.total)+' EXP</b><br>'+
     (lamps.tasks[0].map===p.map?'현재':'다음')+' · '+escape(lamps.tasks[0].area)+(lamps.tasks.length>1?' '+escape(lamps.tasks[0].value):'')+'</span>':'')+
    (q.preparation?'<span class="jrturn">'+number(q.preparation.left)+' EXP 남음 · '+escape(key||'퀘스트')+' 수호자 준비</span>':'')+
    (step?'<span class="jrguide jrsurvey">'+escape(q.preparation.area)+' · '+escape(step)+'</span>':'')+
    (plan?'<span class="jrturn">'+number(plan.left)+' EXP 남음 · '+escape(key||'퀘스트')+' 전직 준비</span>':'')+
    (next&&plan.path?.noHunt?'<span class="jrvow">'+(plan.left<=plan.immediate?'보고만으로 Lv.30 가능':
     plan.path.townOnly?'마을에서 Lv.30 가능':'추가 토벌 없이 Lv.30 가능')+'</span>':'')+
    (side&&!mastery&&q.fieldNote?'<span class="jrturn">'+escape(q.fieldNote)+'</span>':'')+
    (offer?'<span class="jrguide jrsurvey" data-offer="'+escape(offer.id)+'">선택 · '+escape(offer.line)+' ›</span>':'')+
    (late&&!side&&q.practice?'<span class="jrguide jrsurvey">첫 실전 · <b>'+escape(q.practice.heading)+'</b><br>'+escape(q.practice.detail)+'<br>선택 보상 · '+escape(q.practice.reward)+'</span>':'')+
    (q.survey&&late&&!side&&q.survey!==tip?.line?'<span class="jrguide">'+escape(q.survey)+'</span>':'')+
    (tip?'<span class="jrguide jrsurvey">선택 · '+escape(tip.area)+' 생태 조사<br>'+
     number(tip.n)+'/'+number(tip.next)+'마리 · <b>+'+number(tip.xp)+' EXP</b>'+(tip.recommend?' · 누적 '+number(tip.recommend)+'마리 추천':'')+'</span>':'')+
    (q.trek&&!gate&&!ready?'<span class="jrturn">'+escape(q.description.split('\n')[0])+'</span>':'')+
    (localFinish?'<span class="jrturn">'+(q.trek?'발판이나 바닥에서 ':'바닥에서 ')+escape(Story.control('talk'))+' · '+escape(q.trek?q.objectives[0].label:q.fieldAction||'현장 살피기')+'</span>':
     report?'<span class="jrturn">'+escape(q.npc)+'에게 보고하기</span>':'')+
    (scroll?'<span class="jrguide jrscroll">소비 · '+escape(scroll)+returnLeg(q)+'</span>':'')+'</button>';
  }).join('');
 }
 // Match the inventory preview, including blocked rooms and which towns
 // this slot has visited. A nearby town isn't necessarily the reporter's.
 function returnScroll(q,slot){
  if(q?.keeperHint)return '';
  const supplies=window.LeafConsumables;
  // The gate captain hands over the leaf immediately. This single talk
  // objective stays active until the commander receives it in the academy.
  const handoff=q?.id==='harvest:22'&&q.status==='active'&&q.objectives?.[0]?.kind==='talk'&&
   MAPS[q.map]?.storyId==='caldeonAcademy';
  if(!Number.isInteger(slot)||!supplies?.previewReturn||(!handoff&&q?.status!=='ready')||!Number.isInteger(q.map)||q.map===p.map)return '';
  const target=MAPS[q.map];
  if(target?.storyId==='caldeonAcademy'){
   if(q.type!=='main'||q.targetNpcId!=='knightCommander'||q.claimed||p.job!=='warrior')return '';
   const city=Story.ids.caldeonCity;
   for(const id of ['return_nearest','return_caldeon']){
    const route=supplies.previewReturn(id,slot);
    if(route?.ok&&route.map===city)return academyShortcut(city,q.map)?supplies.catalog()[id].name:'';
   }
   return '';
  }
  if(!target||!(target.journey?.i===0||target.finale?.stage===0||['boriyeoul','ashgate','caldeonCity'].includes(target.storyId)))return '';
  const named=target.storyId==='boriyeoul'?'return_boriyeoul':target.storyId==='caldeonCity'?'return_caldeon':null;
  for(const id of named?['return_nearest',named]:['return_nearest']){
   const route=supplies.previewReturn(id,slot);
   if(route?.ok&&route.map===q.map)return supplies.catalog()[id].name;
  }
  return '';
 }
 function returnLeg(q){
  return MAPS[q.map]?.storyId==='caldeonAcademy'?'<br>시가지 귀환 후 훈련소 포탈로 이동':'';
 }
 // A scroll and the academy gate cost two transfers. Avoid recommending
 // them for a tie, disconnected paths or a closed gate. Never move the player.
 function academyShortcut(city,academy){
  const open=map=>map?.fieldLinks?.filter(e=>window.LeafChapter?.open?.(e))||
   map?.localLinks||map?.harvest?.links||[];
  if(!MAPS[city]||MAPS[city].closed||MAPS[academy].closed||
   !open(MAPS[city]).some(e=>e.to==='caldeonAcademy'))return false;
  const queue=[[p.map,0]],seen=new Set([p.map]);
  for(const [at,n] of queue){
   for(const edge of open(MAPS[at])){
    const to=Story.ids[edge.to];
    if(seen.has(to)||!MAPS[to]||MAPS[to].closed)continue;
    if(to===academy)return n+1>2;
    seen.add(to);queue.push([to,n+1]);
   }
  }
  return false;
 }
 function academyGoal(q){
  if(q?.type!=='main'||q.status!=='active'||!['caldeon:patrolLevel','caldeon:training15','harvest:12','harvest:20'].includes(q.id))return;
  const o=q.objectives[0];
  if(o?.kind!=='level'||p.level>=o.total)return;
  let left=-(p.xp||0);
  for(let i=p.level;i<o.total;i++)left+=xpToNextLevel(i);
  return {target:o.total,left:Math.max(0,left)};
 }
 function renderHud(v,key,direction,watch){
  const tracked=v.tracked.map(id=>v.quests.find(q=>q.id===id)).filter(Boolean);
  if(v.split)return splitHud(tracked,key,v,watch);
  const achieved=new Set();
  summary.innerHTML=ico('book',19)+(direction&&!tracked.length?'길 안내':'퀘스트 <small>'+tracked.length+' / 3</small>')+(key?'<kbd>'+escape(key)+'</kbd>':'');
  const markup=tracked.map(q=>{
   const ready=q.status==='ready';
   const returning=q.id.startsWith('caldeon:')&&window.LeafChapter?.returningCadet?.();
   const guidance=returning?window.LeafChapter.passageHint():current(q)&&!board.classList.contains('la-hunt')?v.guidance:'';
   // Sort a copy, keeping the original indices for the completion animation.
   const goals=q.objectives.map((o,i)=>{
    const id=q.id+'#'+i,done=doneGoal(o);
    if(done)achieved.add(id);
    return {o,done,just:done&&!previous.has(id),priority:done?2:o.count>0?0:1};
   });
   const pending=goals.filter(g=>!g.done),total=goals.length;
   const limit=tracked.length===1?2:1;
   const phase=g=>Number.isInteger(g.o.phase)?g.o.phase:0;
   const currentPhase=pending.reduce((n,g)=>Math.min(n,phase(g)),Infinity);
   const ongoing=pending.filter(g=>phase(g)===currentPhase);
   const shown=(pending.length?ongoing:goals).sort((a,b)=>a.priority-b.priority).slice(0,pending.length?limit:1);
   // Keep directions and prompts, including counts for objectives outside the visible rows.
   const repeatsProgress=q.status==='active'&&shown.some(({o})=>
    guidance===o.label+' · '+o.count+' / '+o.total);
   const guidedReport=ready&&guidance&&reporter(q)&&guidance.includes(reporter(q)+'에게 보고');
   const report=ready&&!guidedReport?reportLine(q):'';
   const repeatsReport=report&&[reporter(q)+'과 대화',reporter(q)+'와 대화'].includes(guidance);
   const hint=repeatsProgress||repeatsReport?'':guidance;
   const objectives=shown.map(g=>goal(g.o,g.just)).join('');
   const count=total-pending.length;
   const progress=total>1?'<span class="jr-multi'+(goals.some(g=>g.just)?' pop':'')+'">'+
    (count?ico('check',15):'')+'목표 '+count+' / '+total+' 완료'+
    (ongoing.length>shown.length?'<b>진행 중 +'+(ongoing.length-shown.length)+'</b>':'')+'</span>':'';
   return '<button class="jrcard'+(ready?' ready':'')+'" data-id="'+escape(q.id)+'">'+
    '<span class="jrquest">'+symbol(q.type)+'<span>'+escape(q.title)+'</span><small>'+
    (ready?(guidedReport?'보고 대기':'완료 가능'):q.status==='available'?'수락 가능':'Lv. '+number(q.level))+'</small></span>'+
    (q.status==='available'&&hint?'':objectives+progress+report)+(hint?'<span class="jrguide">'+escape(hint)+'</span>':'')+'</button>';
  }).join('');
  const trip=direction?'<button class="jrcard" data-id="windhaven:03"><span class="jrquest">'+ico('pin',17)+
   '<span>다음 목적지</span></span><span class="jrguide">'+escape(direction)+'</span></button>':'';
  hud.innerHTML=trip+markup||'<button class="jrempty">추적할 퀘스트 선택</button>';
  previous=achieved;
 }
 // Cache only tracked portal actions. Moving a pixel must not rebuild the
 // journal, but walking past a gate should change the key hint immediately.
 const watchedGates=[];
 let showingDirection=false;
 function clear(){
  watchedGates.length=0;
  showingDirection=false;
  board.classList.remove('jr-live');hud.replaceChildren();summary.replaceChildren();
  if(dialog.open)close();
  list.replaceChildren();detail.replaceChildren();folded.clear();previous.clear();
  slot=selected=owner=null;last=notice=lastHint='';category='all';
 }
 function valid(id){
  if(activeCharacterSlot!==id||slot!==id||p!==owner||!started||window.leafLoading||StoryTrial.active()){
   clear();return false
  }
  return true;
 }
 function refresh(force=false){
  window.LeafMedals?.check();
  if(!started||window.leafLoading||!Number.isInteger(activeCharacterSlot)||StoryTrial.active()||!p?.story){
   if(slot!==null)clear();nav.hidden=true;return;
  }
  if(slot!==null&&(slot!==activeCharacterSlot||owner!==p))clear();
  if(dialog.open&&!window.LeafWindows&&menuOpen!=='questLog')close();
  const key=keyName(bindings.questLog)||'';
  if(lastKey!==key){lastKey=key;nav.firstElementChild.hidden=!key;nav.firstElementChild.textContent=key}
  const mode=board.dataset.ready||'';
  const special=mode.startsWith('route-')||p.story.huntTrip||Story.finished()&&mode==='story';
  const split=log.splitTracking()&&!mode.startsWith('route-')&&!p.story.huntTrip;
  const direction=windDirection();
  const point=lostTown();
  const cadet=window.LeafChapter?.returningCadet?.()||window.LeafChapter?.cadetArrival?.();
  const showTrip=point!=null||!!direction||cadet||!!window.LeafFirstOath?.returnTrip?.();
  if(showTrip){
   if(!showingDirection)board.open=true;
   board.hidden=false;
  }
  showingDirection=showTrip;
  const hint=direction+'|'+split+'|'+$('count').textContent+'|'+$('questText').textContent+'|'+mode+'|'+p.map+'|'+key+'|'+board.classList.contains('la-hunt');
  const now=performance.now();
  // Native HUD updates can run every frame. Poll only as a backstop for side-quest changes.
  const turned=split&&watchedGates.some(({road,twin,cue})=>(twin!=null?window.LeafTwinRoads?.entryCue?.(twin):window.LeafRoads?.gateCue?.(road))!==cue);
  if(!force&&!turned&&slot!==null&&lastHint===hint&&now-lastRead<450){
   if(split)board.hidden=point==null&&!hud.childElementCount;
   return;
  }
  lastRead=now;lastHint=hint;
  const v=log.snapshot();
  if(v.slot===null){clear();nav.hidden=true;return}
  nav.hidden=false;slot=v.slot;owner=p;
  window.LeafAchievements?.observe(v);
  const project=split&&window.LeafLife?.planHint?.();
  if(split)board.hidden=point==null&&!v.tracked.length&&!project;
  const customHud=!!direction||!!cadet||split||!special&&(v.tracked.some(id=>id.startsWith('side:'))||mode==='story'||v.quests.some(q=>q.id.startsWith('first:')&&q.status!=='completed')||
   v.tracked.length>0&&!$('questTitle').textContent);
  board.classList.toggle('jr-live',customHud);
  const training=v.split&&v.quests.some(q=>q.type==='main'&&q.status==='active'&&q.objectives[0]?.kind==='level');
  // Refresh once when the shared cooldown expires or a scroll becomes available.
  const returns=split?v.quests.filter(q=>v.tracked.includes(q.id)||dialog.open&&q.id===selected).map(q=>returnScroll(q,v.slot)):null;
  const signature=JSON.stringify([v,customHud,direction,key,p.map,training?p.xp:null,returns,project,board.classList.contains('la-hunt')]);
  if(last===signature&&!force&&!turned)return;
  last=signature;watchedGates.length=0;
  if(customHud)renderHud(v,key,direction,watchedGates);else hud.replaceChildren();
  if(project){
   const chip=document.createElement('button');
   chip.type='button';chip.className='jrblueprint';chip.dataset.blueprint=project.key;
   chip.dataset.ready=String(project.ready);
   chip.title=project.title+' · '+project.line+' · 제작법 열기';
   chip.setAttribute('aria-label',chip.title);
   chip.innerHTML='<span>제작 · '+escape(project.title)+'</span><b>'+escape(project.count)+'</b><small>'+escape(project.line)+' ›</small>';
   hud.prepend(chip);
  }
  if(point!=null){
   const back=document.createElement('button');
   back.type='button';back.className='jrsection jrmain';
   back.innerHTML='<strong>'+escape(MAPS[point].name)+' 복귀</strong><span class="jrturn">'+escape(key||'퀘스트')+' 창 위에서 마을 이름을 누르세요.</span>';
   hud.prepend(back);
  }
  if(dialog.open)draw(v);
 }
 function close(){
  if(!dialog.open)return false;
  dialog.close();if(menuOpen==='questLog')menuOpen=null;if(!window.LeafWindows)clearHeldInputs();$('world').focus({preventScroll:true});
  return true;
 }
 function open(id){
  if(dialog.open||!started||!characterCreated||menuOpen||capturing||window.leafLoading||Story.paused||
     StoryEvents.active()||StoryDialogue.active()||StoryTrial.active()||document.querySelector(window.LeafWindows?'dialog:modal':'dialog[open]')||$('game').inert)return false;
  refresh(true);if(slot===null)return false;
  const v=log.snapshot();if(v.slot!==slot)return false;
  category='all';notice='';selected=typeof id==='string'?id:windDirection()?'windhaven:03':v.tracked[0];folded.clear();
  draw(v);
  if(window.LeafWindows)window.LeafWindows.show(dialog,close);
  else{dialog.showModal();menuOpen='questLog';clearHeldInputs()}
  find('.closejr').focus({preventScroll:true});
  // Closed dialogs have no scroll box. Reset on entry only, after show(),
  // so the title and objective remain visible even on a short window.
  list.scrollTop=detail.scrollTop=0;
  list.querySelector('button.current')?.scrollIntoView({block:'nearest'});
  return true;
 }
 const toggle=()=>dialog.open?close():open();
 window.addEventListener('leaf:quest-toggle',e=>{
  const v=log.snapshot();
  if(v.slot!==null&&v.slot===e.detail?.slot)toggle();
 });
 // Escape and menu shortcuts are already dispatched by the engine.
 const nativeClose=closeMenu,nativeOpen=openMenu;
 closeMenu=function(...args){if(dialog.open&&menuOpen==='questLog')return close();return nativeClose.apply(this,args)};
 openMenu=function(...args){if(dialog.open&&!window.LeafWindows)close();return nativeOpen.apply(this,args)};
 nav.onclick=()=>open();
 hud.onclick=e=>{
  if(!valid(slot))return;
  const button=e.target.closest('button');
  if(button?.dataset.blueprint){
   if(window.LeafLife?.blueprint?.(p)?.recipe.key===button.dataset.blueprint)window.LeafGearUI?.openBlueprint?.();
   return;
  }
  open(e.target.closest('[data-offer]')?.dataset.offer||button?.dataset.id);
 };
 find('nav').onclick=e=>{
  const b=e.target.closest('button');if(!b||!valid(slot))return;
  category=b.dataset.type;selected=null;notice='';folded.clear();list.scrollTop=detail.scrollTop=0;
  refresh(true);
 };
 list.onclick=e=>{
  const b=e.target.closest('button');if(!b||!valid(slot))return;
  selected=b.dataset.id;notice='';detail.scrollTop=0;refresh(true);
 };
 find('.closejr').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onclick=e=>{if(e.target===dialog)close()};
 // Paused scenes do not necessarily call renderQuestBoard. Drop stale slot data even then.
 setInterval(()=>{if(!document.hidden&&(dialog.open||slot!==null||started))refresh()},500);
 refresh(true);
 return Object.freeze({open,close,toggle,refresh,isOpen:()=>dialog.open,supplyIcon});
})();
