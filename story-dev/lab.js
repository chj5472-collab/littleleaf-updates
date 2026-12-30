'use strict';
(()=>{
 const s=Story,el=id=>document.getElementById('lab-'+id);
 document.title='리틀리프 2.0 · 스토리 개발판';
 const style=document.createElement('style');
 style.textContent=`
 #newCharacterName,#lab-level{font:16px Arial,"Malgun Gothic",sans-serif;line-height:22px;min-width:0}
 #lab-box{color:#f9eed1;background:#142e31;border:1px solid #9ca575;border-radius:19px;box-shadow:0 18px 62px #09141388;width:min(760px,90vw);max-height:90vh;margin:auto;padding:20px 24px;overflow:auto;font:15px/1.55 system-ui;text-align:left}
 #lab-box::backdrop{background:#05191fd6}
 #lab-box header,#lab-box section,#lab-box footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 #lab-box header,#lab-box footer{justify-content:space-between}
 #lab-box h2{font-size:23px;margin:0;color:#ffdf89}
 #lab-box small{font-size:13px;color:#bcd5c4}
 #lab-box section{padding:12px 0;border-top:1px solid #40615c}
 #lab-box strong{min-width:83px;color:#e9cf87}
 #lab-box select,#lab-box input,#lab-box button,#lab-badge{box-sizing:border-box;padding:8px 12px;border:1px solid #617e72;border-radius:8px;background:#204645;color:#f6f0d6;font:600 14px system-ui;height:auto;width:auto;margin:0;cursor:pointer;box-shadow:none}
 #lab-box select{flex:1;min-width:164px;max-width:100%;background:#0f2729}
 #lab-box input{width:80px;background:#10272b}
 #lab-box button:hover,#lab-box button[aria-pressed=true],#lab-box button:focus-visible{background:#bde9ad;color:#11272b}
 #lab-box button:disabled{opacity:.42;cursor:default}
 #lab-box p{margin:10px 0;color:#c6e3ce}
 #lab-box footer{padding-top:8px}
 #lab-badge{position:fixed;z-index:9000;left:50%;transform:translateX(-50%);top:10px;white-space:nowrap;font-size:12px;background:#11362bf2;color:#ffedab;border:1px solid #d5bb72}
 #lab-box .quest-pickers{display:flex;align-items:center;gap:8px;flex:1 1 410px;min-width:0;flex-wrap:wrap}
 #lab-box #lab-job{min-width:108px;flex:1 1 108px;color:#ffdf89}
 #lab-box #lab-section{min-width:154px;flex:2 1 180px}
 #lab-box #lab-filter{flex:0 0 115px;min-width:105px}
 #lab-box #lab-preset{flex:0 0 103px;min-width:92px}
 #lab-box #lab-stage{min-width:min(100%,244px)}
 #lab-box #lab-objective{color:#ffe4a5;border-color:#ba9964}
 #lab-box #lab-objective:hover{color:#11272b}
 #lab-box #lab-objective[hidden]{display:none}
 #lab-box .warn{color:#ffbc93}
 `;document.head.append(style);
 const badge=document.createElement('button');badge.id='lab-badge';badge.textContent='개발판  ·  F8';document.body.append(badge);
 // Installed V4 launchers set the status after the renderer loads. Preserve
 // their success, offline and fallback labels and annotate only the file ID.
 badge.title='빌드 번호는 실행 중인 개발판 파일 목록으로 계산합니다. GitHub 커밋 번호와 다를 수 있습니다.';
 if(typeof MutationObserver!=='undefined'){
  const status=new MutationObserver(()=>{
   const label=badge.textContent;
   const annotated=label.replace(/ · ([a-f0-9]{8}) · F8$/,' · 빌드 $1 · F8');
   if(annotated!==label)badge.textContent=annotated;
  });
  status.observe(badge,{childList:true});
 }
 // Reserve the real space between the location panel and the menu. The
 // native launcher adds a longer build label after the document is ready.
 const mini=document.querySelector?.('#game .location'),nav=document.querySelector?.('#game .topnav');
 if(mini&&nav&&typeof ResizeObserver!=='undefined'){
  function dock(){
   const a=mini.getBoundingClientRect(),b=nav.getBoundingClientRect();
   const free=b.left-a.right-16,usable=a.width>0&&b.width>0;
   const wrap=usable&&free<badge.offsetWidth;
   const x=usable?wrap?a.left+badge.offsetWidth/2:(a.right+b.left)/2:innerWidth/2;
   badge.style.left=Math.round(Math.min(innerWidth-badge.offsetWidth/2-5,x))+'px';
   badge.style.top=Math.round(wrap?Math.max(a.bottom,b.bottom)+6:usable?Math.max(3,Math.min(a.top,b.top)):10)+'px';
  }
  const watcher=new ResizeObserver(dock);
  for(const e of [badge,mini,nav])watcher.observe(e);
  window.addEventListener('resize',dock);dock();
 }
 const item=document.createElement('button');item.textContent='스토리 개발 도구 · F8';$('settings-test').prepend(item);
 const panel=document.createElement('dialog');panel.id='lab-box';panel.setAttribute('aria-label','스토리 개발 도구');
 panel.innerHTML=`<header><h2>리틀리프　·　스토리 개발 도구</h2><button id="lab-close">닫기　F8</button></header>
 <p id="lab-status"></p>
 <section><strong>연출</strong><button id="lab-scene">연출 미리보기</button><button id="lab-guide">조작 안내</button><small>평지에서 재생 · Esc 건너뛰기</small></section>
 <section><strong>맵 이동</strong><select id="lab-map" aria-label="도착지"></select><button id="lab-go">이동</button><button id="lab-return">목표로 복귀</button></section>
 <section><strong>마을 상태</strong><button id="lab-cottage">집 외관</button><button id="lab-village">평화</button><button id="lab-fire">습격</button><button id="lab-ruins">폐허</button><small>진행 단계 유지</small></section>
 <section><strong>바람결 마을</strong><select id="lab-wind-target" aria-label="바람결 현장 선택"></select><button id="lab-wind-go">현장 이동</button><button id="lab-wind-bloom">등록 연출</button><small>등록 연출은 샘 활성화 기록을 바꾸지 않습니다.</small></section>
 <section><strong>퀘스트</strong>
 <div class="quest-pickers">
  <select id="lab-job" aria-label="퀘스트 직업"></select>
  <select id="lab-section" aria-label="퀘스트 구간"></select>
  <select id="lab-filter" aria-label="퀘스트 레벨 필터"></select>
 </div>
 <div class="quest-pickers" style="flex-basis:100%">
  <select aria-label="퀘스트 단계" id="lab-stage"></select><button id="lab-jump">단계 시작</button><button id="lab-objective" hidden>목표부터</button>
 </div>
 <small style="width:100%">현재 슬롯에 저장됩니다. 전직 후 메인 단계를 선택하면 전사로 설정하고 해당 레벨과 진행도에 맞춥니다. ‘목표부터’는 수락 대화를 건너뜁니다. 레벨을 낮추면 한도를 넘는 스킬과 스탯 배분이 초기화됩니다.</small>
 <button id="lab-accept">수락</button><button id="lab-finish">강제 완료</button><button id="lab-reset" class="warn">처음부터</button><button id="lab-line">대사 재생</button><button id="lab-opening">오프닝 재생</button></section>
 <section><strong>진행 기록</strong><button id="lab-retry">현재 퀘스트 초기화</button><button id="lab-rewards">보상 확인</button><button id="lab-ledger">장비 저장 확인</button><small id="lab-progress"></small></section>
 <section><strong>캐릭터</strong><select id="lab-preset" aria-label="레벨 빠른 선택"></select><input aria-label="레벨" type="number" min="1" max="60" id="lab-level"><button id="lab-apply">레벨 적용</button><button id="lab-god">무적</button><button id="lab-lines">지형 표시</button><button id="lab-heal">체력·마나 회복</button><button id="lab-coins">+10,000 코인</button><small id="lab-wallet" aria-live="polite"></small></section>
 <section><strong>현장 점검</strong><button id="lab-near">NPC 앞으로</button><button id="lab-move">NPC 불러오기</button><button id="lab-hide">NPC 표시 전환</button><button id="lab-add">몬스터 소환</button><button id="lab-clear">몬스터 제거</button><small id="lab-combat" style="width:100%"></small></section>
 <footer><small>레온의 첫 수련을 마치면 숲 오른쪽 포탈로 바람결 마을에 갈 수 있습니다.</small></footer>`;
 document.body.append(panel);
 // The boss arena reuses an older map slot, so map indices do not follow story order.
 const mapRoute=[
  'homeYard','home','village','farm','hill','flowers','fire','ruins',
  'wind','windhaven','mushroom','crystal','mistVale','camp','mapleDusk','whisperWood','darkSanctum','cave'
 ];
 function onRoute(i){
  const m=MAPS[i];
  return Number.isInteger(i)&&!!m&&!!(m.storyId||m.pathHall);
 }
 const jobs=()=>window.LeafWindhaven?.paths||{};
 function addChoice(select,label,value,job){
  const category=jobs()[job]?.name;
  const prefix=category?'('+category+')':'';
  const option=new Option((prefix?prefix+' ':'')+label,String(value));
  if(!prefix)return select.add(option);
  let group=Array.from(select.children).find(g=>g.label===prefix);
  if(!group){
   group=document.createElement('optgroup');group.label=prefix;select.appendChild(group);
  }
  group.appendChild(option);
 }
 const warrior=window.LeafWarriorLab;
 const labRows=()=>warrior?.rows()||[];
 const selected=()=>labRows().find(q=>q.id===el('stage').value);
 const playing=()=>warrior?.current();
 const jobPicker=el('job'),sectionPicker=el('section'),filter=el('filter'),preset=el('preset');
 preset.add(new Option('직접 입력',''));
 for(let n=1;n<=25;n++){
  preset.add(new Option('Lv.'+n,String(n)));
 }
 preset.onchange=()=>{if(preset.value)el('level').value=preset.value};
 el('level').oninput=()=>{const n=Number(el('level').value);preset.value=n>=1&&n<=25?String(n):''};
 function buttons(){
  const q=selected(),enabled=(!q&&!p.job)||warrior?.supported();
  el('jump').disabled=!enabled||!el('stage').value;
  el('objective').hidden=!(q?.order||q?.kind==='side');
  el('objective').disabled=!enabled||!!(q?.kind==='side'&&warrior.paid(q));
  if(q?.kind==='side'&&warrior.paid(q))el('jump').disabled=true;
 }
 el('stage').onchange=buttons;
 jobPicker.onchange=()=>renderStages('job');
 sectionPicker.onchange=()=>renderStages('section');
 filter.onchange=()=>renderStages('level');
 const nightRoom='caldeonBarracks:night';
 function fillMaps(){
  const select=el('map');select.replaceChildren();
  const indices=new Set([...mapRoute.map(id=>s.ids[id]),...MAPS.keys()]);
  const jobOf=m=>m.caldeon?'warrior':m.landingJob||m.journey?.job||m.job;
  const order=Object.keys(jobs());
  const rank=i=>{
   const m=MAPS[i],r=warrior?.order(m.storyId)??-1;
   return 3*order.indexOf(jobOf(m))+(r>=0?1.2+r/100:m.journey?2:m.room?1:0);
  };
  const maps=[...indices].filter(onRoute).sort((a,b)=>rank(a)-rank(b));
  for(const [n,i] of maps.entries()){
   const m=MAPS[i],job=jobOf(m);
   const name=m.name;
   const detail=m.storyId==='cave'?' · Lv.10 보스':m.storyId==='ag_keep'?' · Lv.25 보스 · 아르덴':m.journey||m.caldeon&&m.range?.startsWith('Lv.')?' · '+m.range:m.caldeon?' · Lv.10':'';
   addChoice(select,String(n+1).padStart(2,'0')+' · '+name+detail,i,job);
   if(m.storyId==='caldeonBarracks'&&m.leafField?.setNight)
    addChoice(select,'기사단 생활관 · 침실 (밤)',nightRoom,job);
  }
  select.value=MAPS[p.map]?.leafField?.isNight?.()?nightRoom:onRoute(p.map)?String(p.map):select.options[0]?.value??'';
  el('go').disabled=!select.options.length;
 }
 const routes=()=>window.LeafChapter?.debugRoutes?.()||[];
 function routeNow(list=routes()){
  const id=window.LeafChapter?.debugRouteId?.();
  const q=list.find(row=>row.id===id);
  if(q?.npcId==='leon'&&p.story.journal.windhaven.farewellJob===q.job)
   return {...q,npcId:'miraHarbor',title:'미라에게 승선권 전달'};
  return q;
 }
 function visit(q){
  if(p.map!==q.map)loadMap(q.map);
  const npc=q.npcId&&MAPS[q.map].npcs?.find(n=>n.npcId===q.npcId);
  const x=npc?npc.x-52:q.x??264;
  Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:q.scene&&q.job==='warrior'&&!q.npcId?-1:1});
  cam=cameraForPlayer();
 }
 function startRoute(q){
  if(p.job||!LeafChapter.debugRouteStart(q))return;
  loadMap(q.map);visit(q);
 }
 // Populate only the selected branch. Browsing does not start a quest or
 // update the character. Each F8 open follows the actual journal again.
 const sections={prologue:'서장',windhaven:'바람결 마을',departure:'항구 출발',city:'항구와 칼데온',academy:'기사단과 전직',
  patrol:'전직 후 순찰',barley:'보리여울',ashgate:'잿빛 관문',side:'일반 퀘스트'};
 let catalog=[],activeStage;
 function options(picker,values,chosen){
  picker.replaceChildren();
  for(const [id,label] of values)picker.add(new Option(label,id));
  picker.value=values.some(([id])=>id===chosen)?chosen:values[0]?.[0]??'';
  picker.disabled=values.length<2;
 }
 function renderStages(change){
  const group=catalog.filter(q=>q.job===jobPicker.value);
  const active=group.find(q=>q.id===activeStage);
  const levels=[...new Set(group.map(q=>q.level))].sort((a,b)=>a-b);
  // The level shortcut spans all sections of the selected job. Selecting
  // a section clears a conflicting level so no category looks empty.
  if(change==='job'){
   options(filter,[['','전체 레벨'],...levels.map(n=>[String(n),'Lv.'+n])],'');
   const keys=[...new Set(group.map(q=>q.section))];
   options(sectionPicker,keys.map(k=>[k,sections[k]]),active?.section);
  }
  const matches=q=>!filter.value||q.level===Number(filter.value);
  if(change==='section'&&!group.some(q=>q.section===sectionPicker.value&&matches(q)))filter.value='';
  const byLevel=group.filter(matches);
  if(!byLevel.some(q=>q.section===sectionPicker.value))sectionPicker.value=byLevel[0]?.section??'';
  const stages=byLevel.filter(q=>q.section===sectionPicker.value);
  const picker=el('stage');
  const keep=change!=='job'&&stages.some(q=>q.id===picker.value);
  options(picker,stages.map(q=>[q.id,q.title+' · Lv.'+q.level]),keep?picker.value:activeStage);
  picker.disabled=!stages.length;
  buttons();
 }
 function fillStages(chapter){
  const rows=window.LeafChapter?.debugStages?.()||[];
  const start=s.stages.findIndex(q=>q.id===rows[0]?.id);
  const list=start<0?s.stages:[...s.stages.slice(0,start),...rows];
  const extra=routes(),route=routeNow(extra),entries=labRows(),current=warrior?.current(entries);
  const finished=rows.length&&p.story?.journal?.windhaven?.index===rows.length;
  const job=route?.job||p.job;
  activeStage=current?.id||route?.id||(chapter?rows[chapter.number()-1].id:
   finished&&job==='warrior'&&entries.length?entries.filter(q=>q.kind==='harvest').at(-1)?.id:
   finished?rows.at(-1).id:s.current()?.id||'dream');
  catalog=list.map((q,i)=>({id:q.id,job:'common',section:i<12?'prologue':'windhaven',title:q.title,
   level:q.id==='windhaven:training-15'?9:q.lv}));
  for(const q of extra){
   const section=q.job!=='warrior'?'departure':q.step>=4?'academy':'city';
   catalog.push({id:q.id,job:q.job,section,title:(q.scene?'연출 · ':'')+q.title,level:10});
  }
  for(const q of entries){
   const section=q.kind==='harvest'?(q.home==='boriyeoul'?'barley':'ashgate'):q.kind;
   const title=q.title+(q.kind==='side'&&warrior.paid(q)?' (보상 수령)':'');
   catalog.push({id:q.id,job:'warrior',section,title,level:q.level});
  }
  const choices=[['common','모험가 · 공통']];
  for(const [id,path] of Object.entries(jobs()))if(catalog.some(q=>q.job===id))choices.push([id,path.name]);
  options(jobPicker,choices,job||'common');
  renderStages('job');
  return {finished,route,total:list.length+extra.filter(q=>!q.scene).length};
 }
 function close(){panel.close();s.paused=false;clearHeldInputs();$('world').focus()}
 function show(){
  if(StoryEvents.active())return;
  if(panel.open)return close();
  if(!started||window.leafLoading||action?.cutin)return;
  if(menuOpen)closeMenu();
  clearHeldInputs();s.paused=true;
  const chapter=window.LeafChapter?.on()?LeafChapter:null;
  const {finished,total,route}=fillStages(chapter);
  const live=playing();
  el('status').textContent=custom.name+'  ·  Lv.'+p.level+'  /  '+MAPS[p.map].name+'  /  '+(live?.title||route?.title||chapter?.current()?.title||(finished?'현재 스토리 완료':s.current()?.title)||'자유 테스트')+'  '+(p.story?.items?.join(' · ')||'');
  el('level').value=p.level;preset.value=p.level<=25?String(p.level):'';fillMaps();
  for(const k of ['god','lines'])el(k).setAttribute('aria-pressed',s[k]);
  for(const k of ['near','move','hide','line','accept','finish'])el(k).disabled=!s.match()||p.story.status==='done';
  if(chapter){
   el('finish').disabled ||= chapter.number()<3;
   el('near').disabled ||= !chapter.current()?.targetNpcId;
   el('move').disabled=el('hide').disabled=true;
  }
  el('accept').disabled ||= p.story?.status!=='ready';
  for(const k of ['add','clear'])el(k).disabled=!s.here();
  el('reset').disabled=!!p.job;
  if(route)el('near').disabled=!route.npcId;
  el('return').disabled=!route&&(!s.current()||!!finished||!onRoute(s.destination()));
  el('scene').disabled=!s.here();el('guide').textContent='조작 안내 '+(StoryTutorial.enabled()?'끄기':'켜기');
  const q=s.current(),a=p.story;
  el('retry').textContent=route?.scene?'연출 다시 시작':chapter?'목표 지역 다시 불러오기':'현재 퀘스트 초기화';
  el('retry').disabled=!route&&(!q||!!p.job||a.status==='done'||a.status==='training');
  el('rewards').disabled=!q||!!finished;
  el('progress').textContent=route?'('+jobs()[route.job].name+') '+route.title+' · '+MAPS[route.map].name:chapter?chapter.number()+' / '+chapter.total+' · '+chapter.instruction():finished?'현재 경로 완료':q?[(s.stages.indexOf(q)+1)+' / '+total,q.id,
   ({ready:'수락 전',training:a.status==='training'?s.trainingHint():'',active:a.count>=q.total?'완료 가능':'진행 중',done:'완료'})[a.status],
   q.total?a.count+' / '+q.total:'','지급 '+Object.keys(a.history??{}).length+'건'].filter(Boolean).join(' · '):'';
  el('accept').textContent='수락';el('finish').textContent='강제 완료';
  if(live){
   const side=live.kind==='side',log=warrior.info(live);
   el('progress').textContent=warrior.status(live);
   el('retry').textContent=side?'의뢰인에게 이동':'현재 단계 다시 시작';
   el('return').disabled=el('near').disabled=el('retry').disabled=false;
   el('rewards').disabled=!log;
   el('accept').disabled=false;
   el('accept').textContent=log?.status==='ready'?'완료 보고':'의뢰인 대화';
   el('finish').disabled=side&&log?.status!=='active';
   if(side)el('finish').textContent='보고 준비';
   for(const k of ['line','move','hide'])el(k).disabled=true;
  }
  const mob=mobs.find(m=>m.alive&&m.storyMob&&m.source==='story');
  const combat=el('combat');
  combat.hidden=!mob||!!p.job;
  combat.textContent=combat.hidden?'':[
   (s.monsters[mob.monsterId]||'몬스터')+' Lv.'+mob.level,
   '체력 '+mob.maxHP,'접촉 피해 '+mob.touch,
   '최대 체력 기준 기본 공격 '+Math.ceil(mob.maxHP/damage('basic'))+'회',
   p.skills.rock?'돌 던지기 '+Math.ceil(mob.maxHP/damage('rock'))+'회':''
  ].filter(Boolean).join(' · ');
  walletSlot=activeCharacterSlot;
  refreshWallet();
  panel.showModal()
 }
 let walletSlot;
 function refreshWallet(){
  el('wallet').textContent='보유 '+p.coins.toLocaleString('ko-KR')+' 코인';
  el('coins').disabled=!Number.isSafeInteger(p.coins+10000)||typeof StoryTrial!=='undefined'&&StoryTrial.active();
 }
 el('coins').onclick=()=>{
  if(!panel.open||!started||window.leafLoading||walletSlot!==activeCharacterSlot||walletSlot<0)return;
  refreshWallet();
  if(el('coins').disabled)return;
  p.coins+=10000;
  save();hud();refreshWallet();
 };
 badge.onclick=item.onclick=show;
 window.addEventListener('keydown',e=>{
  if(e.code!=='F8'||e.repeat)return;
  e.preventDefault();e.stopImmediatePropagation();show()
 },true);
 panel.oncancel=e=>{e.preventDefault();close()};
 function wire(id,fn){el(id).onclick=()=>{close();fn();if(started){save();hud()}}}
 function go(i){
  if(i===KING_COURT&&kingFight)return;
  loadMap(i);
  if(p.map===i&&Number.isFinite(MAPS[i].labSpawn)){
   Object.assign(p,{x:MAPS[i].labSpawn,y:GROUND,dir:-1,vx:0,vy:0});cam=cameraForPlayer();
  }
  msg(MAPS[p.map].name+' · 개발 이동')
 }
 el('scene').onclick=()=>{close();StoryEvents.demo()};
 el('guide').onclick=()=>{close();msg(StoryTutorial.toggle()?'조작 안내 켜짐':'조작 안내 꺼짐')};
 wire('close',()=>{});
 wire('go',()=>{
  const value=el('map').value;
  if(value===nightRoom&&MAPS[s.ids.caldeonBarracks]?.leafField?.setNight){
   const i=s.ids.caldeonBarracks;
   if(p.map!==i)loadMap(i);
   MAPS[i].leafField.setNight(true);
   return msg(MAPS[i].name+' (밤) · 개발 이동');
  }
  if(value!==''&&onRoute(Number(value)))go(Number(value));
 });
 wire('cottage',()=>{
  go(s.ids[ElinaYard.id]);
  if(!StoryPrologue.outside()){
   p.x=ElinaYard.door.x-195;p.dir=1;cam=cameraForPlayer();
  }
 });
 wire('return',()=>{
  const q=playing();if(q)return warrior.target(q);
  const route=routeNow();if(route)return visit(route);
  const target=s.destination();
  if(onRoute(target))go(target);
 });
 if(typeof Windhaven!=='undefined'){
  const data=Windhaven.data,w=data.windhaven;
  const options=[['중앙 광장',w.plaza],...w.npcs.map(n=>[n.npcName+' · '+n.role,n]),
   ['서쪽 길 · 잠금',{x:365},false],['서쪽 길 · 개방',{x:365},true],
   ['동쪽 길 · 잠금',{x:4620},false],['동쪽 길 · 개방',{x:4620},true],
   ...data.crystals.map((n,i)=>['오염된 수정 '+(i+1)+' · 반응',n,null,i]),
   ['동굴 입구',data.discovery],['야영지 상인',data.campMerchant]];
  options.forEach(([name],i)=>el('wind-target').add(new Option(name,i)));
  function inspect(where,point,offset=0){
   go(s.ids[where]);
   p.x=point.x+offset;p.y=point.y??GROUND;p.dir=offset>0?-1:1;
   p.vx=p.vy=0;cam=cameraForPlayer();
  }
  wire('wind-go',()=>{
   const [,point,doors,index]=options[+el('wind-target').value];
   inspect(point===data.campMerchant?'camp':point.mapId||w.id,point,
    point===data.campMerchant?point.counterX-point.x:point.npcId?-64:point.kind?-56:0);
   Windhaven.demoPortal(doors??null);
   if(index!=null)Windhaven.inspectSample(index);
   if(doors!=null)msg('포탈 외형 확인 · 이동 조건은 그대로입니다.');
  });
  wire('wind-bloom',()=>{
   if(!MAPS[p.map].spring||MAPS[p.map].spring.dry)inspect(w.id,w.plaza,-86);
   else inspect(MAPS[p.map].storyId,MAPS[p.map].spring,-86);
   Windhaven.previewSpring();
  });
 }
 for(const id of ['village','fire','ruins'])wire(id,()=>go(s.ids[id]));
 wire('retry',()=>{
  const live=playing();
  if(live){
   if(live.kind==='side')return warrior.near(live);
   if(confirm('현재 단계를 다시 시작할까요? 받은 보상은 유지됩니다.'))warrior.start(live);
   return;
  }
  const route=routeNow();if(route){if(confirm('현재 단계를 다시 시작할까요?'))startRoute(route);return}if(confirm(window.LeafChapter?.on()?'진행도를 유지하고 목표 지역을 다시 불러올까요?':'현재 퀘스트만 처음부터 다시 진행할까요? 받은 보상은 유지됩니다.'))s.restart()});
 el('ledger').onclick=()=>{
  if(!Number.isInteger(activeCharacterSlot))return alert('전직 체험 종료 후 확인해 주세요.');
  const saved=readCharacterSlot(activeCharacterSlot,true);
  alert(StoryLedger.report(p,activeCharacterSlot,saved?.p));
 };
 el('rewards').onclick=()=>{
  const live=playing();
  if(live){
   const q=warrior.info(live),r=q?.reward;
   return alert(live.title+'\n'+(r?['EXP '+(r.xp||0),'코인 '+(r.coins||0),r.hpPotions?'체력 물약 × '+r.hpPotions:'',...(r.items||[])].filter(Boolean).join(' · '):'별도 보상 없음')+'\n단계 이동과 강제 완료는 보상을 지급하지 않습니다.');
  }
  const chapter=window.LeafChapter?.on()?LeafChapter:null;
  const q=chapter?.current()||s.current(),r=chapter?chapter.reward(chapter.number()-1):s.reward(),h=p.story.history??{};
  const fmt=b=>'EXP '+b.xp+' · 코인 '+b.coins+(b.items?.includes('steel_hunting_knife')?' · 강철 사냥칼 × 1':'');
  alert([q.title+'  '+fmt(r)+(h[q.id]?' (지급 완료)':'')+(r.item?(p.gear?.claimed?.['story.knife']?' · 단검 지급 완료':' · 던컨 대화 시 단검 지급'):''),
   '강제 완료 시 지급 없음','', '이 캐릭터의 지급 기록',
   ...[...s.stages,...(p.story.chapter?LeafChapter.log():[])].filter(t=>h[t.id]).map(t=>t.title+'  '+fmt(h[t.id]))].join('\n'));
 };
 wire('jump',()=>{
  const live=selected();if(live)return warrior.start(live);
  const id=el('stage').value,route=routes().find(q=>q.id===id);
  if(p.job&&!warrior?.adventurer())return;
  if(route)startRoute(route);else s.jump(id);
 });
 wire('objective',()=>{const q=selected();if(q)warrior.start(q,true)});
 wire('accept',()=>{
  const live=playing();
  if(live){
   warrior.near(live);
   if(window.leafLoading)return msg('로딩이 끝나면 의뢰인과 대화하세요.');
   return warrior.talk(live);
  }
  // Use the real quest conversation instead of silently accepting the quest.
  if(window.LeafChapter?.on()){
   if(p.story.id==='rage')return s.autoRage();
   if(LeafChapter.number()>3){LeafChapter.debugNear();return s.converse()}
   const x=s.marker();
   if(Number.isFinite(x)){p.x=x-70;p.y=GROUND;p.vx=p.vy=0;cam=cameraForPlayer()}
  }
  s.converse();
 });wire('finish',()=>{const q=playing();if(q)return warrior.advance(q);s.complete(true)});
 wire('reset',()=>{if(confirm('앞뜰 수면 장면부터 다시 시작할까요? 레벨·스킬·스탯이 초기화되고 보상 기록은 유지됩니다.'))s.jump('dream',true)});
 wire('line',s.replay);wire('opening',window.replayOpening);
 wire('apply',()=>{
  const n=Number(el('level').value);
  if(!Number.isInteger(n)||n<1||n>60)return msg('1~60 사이의 정수를 입력하세요.');
  if(p.job&&n<10)return msg('퀘스트에서 전직 전 단계를 먼저 선택하세요.');
  if(p.job==='warrior'&&!p.secondJob&&warrior){
   warrior.level(n);refreshMenus();return msg('개발 레벨 '+n);
  }
  if(!p.job&&n>10&&!s.here())go(s.ids.training);
  p.level=n;p.xp=0;initializeStats();
  if(!p.job&&Object.values(p.skills).reduce((a,b)=>a+b,0)>skillBudget())p.skills={punch:0,rock:0,highJump:0};
  if(n<9)p.skills.highJump=0;
  p.hp=maxHP();p.mp=maxMP();restoreCharacterQuickbar();refreshMenus();msg('개발 레벨 '+p.level)
 });
 for(const k of ['god','lines'])wire(k,()=>{s[k]=!s[k];if(k==='god'&&s[k])window.LeafPerfect?.hit();msg(el(k).textContent+(s[k]?' 켜짐':' 꺼짐'))});
 wire('heal',()=>{p.hp=maxHP();p.mp=maxMP()});
 wire('near',()=>{const q=playing();if(q)return warrior.near(q);const route=routeNow();if(route)return visit(route);if(window.LeafChapter?.on())return LeafChapter.debugNear();if(s.marker()===null)s.toggle();p.x=s.marker()-70;p.y=GROUND;p.vy=0;cam=cameraForPlayer()});
 wire('move',()=>s.moveNpc(p.x+92));wire('hide',s.toggle);
 wire('add',()=>s.summon(p.x+236));
 wire('clear',()=>{mobs=[];projectiles=[];msg('목표로 복귀하면 퀘스트 몬스터가 다시 나타납니다.')})
})();
