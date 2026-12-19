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
 #lab-badge{position:fixed;z-index:9000;left:50%;transform:translateX(-50%);top:10px;font-size:12px;background:#11362bf2;color:#ffedab;border:1px solid #d5bb72}
 #lab-box .warn{color:#ffbc93}
 `;document.head.append(style);
 const badge=document.createElement('button');badge.id='lab-badge';badge.textContent='개발판  ·  F8';document.body.append(badge);
 const item=document.createElement('button');item.textContent='스토리 개발 도구 · F8';$('settings-test').prepend(item);
 const panel=document.createElement('dialog');panel.id='lab-box';panel.setAttribute('aria-label','스토리 개발 도구');
 panel.innerHTML=`<header><h2>리틀리프　·　스토리 개발 도구</h2><button id="lab-close">닫기　F8</button></header>
 <p id="lab-status"></p>
 <section><strong>연출</strong><button id="lab-scene">연출 미리보기</button><button id="lab-guide">조작 안내</button><small>평지에서 재생 · Esc 건너뛰기</small></section>
 <section><strong>맵 이동</strong><select id="lab-map" aria-label="도착지"></select><button id="lab-go">이동</button><button id="lab-return">목표로 복귀</button><button id="lab-terrain">지형 시험</button></section>
 <section><strong>마을 상태</strong><button id="lab-cottage">집 외관</button><button id="lab-village">평화</button><button id="lab-fire">습격</button><button id="lab-ruins">폐허</button><small>진행 단계 유지</small></section>
 <section><strong>바람결 마을</strong><select id="lab-wind-target" aria-label="바람결 현장 선택"></select><button id="lab-wind-go">현장 이동</button><button id="lab-wind-bloom">등록 연출</button><small>등록 연출은 샘 활성화 기록을 바꾸지 않습니다.</small></section>
 <section><strong>퀘스트</strong><select aria-label="퀘스트 단계" id="lab-stage"></select><button id="lab-jump">단계 시작</button>
 <small style="width:100%">단계 시작은 모험가의 레벨과 스킬을 해당 단계 기준으로 설정합니다. 현재 슬롯만 변경됩니다.</small>
 <button id="lab-accept">수락</button><button id="lab-finish">강제 완료</button><button id="lab-reset" class="warn">처음부터</button><button id="lab-line">대사 재생</button><button id="lab-opening">오프닝 재생</button></section>
 <section><strong>진행 기록</strong><button id="lab-retry">현재 퀘스트 초기화</button><button id="lab-rewards">보상 확인</button><button id="lab-ledger">장비 저장 확인</button><small id="lab-progress"></small></section>
 <section><strong>캐릭터</strong><input aria-label="레벨" type="number" min="1" max="60" id="lab-level"><button id="lab-apply">레벨 적용</button><button id="lab-god">무적</button><button id="lab-lines">지형 표시</button><button id="lab-heal">체력·마나 회복</button></section>
 <section><strong>현장 점검</strong><button id="lab-near">NPC 앞으로</button><button id="lab-move">NPC 불러오기</button><button id="lab-hide">NPC 표시 전환</button><button id="lab-add">몬스터 소환</button><button id="lab-clear">몬스터 제거</button><small id="lab-combat" style="width:100%"></small></section>
 <footer><small>1차 전직을 확정하면 직업 마을로 이동합니다. 다음 마을은 이전 지역 이야기를 마치면 열립니다.</small></footer>`;
 document.body.append(panel);
 // Read plans only. Keep the preview cursor and choices outside character saves.
 function mountReader(){
  const routes={
   전사:[window.LeafStonewind,window.LeafAshgate,window.LeafFrostkeep,window.LeafDawnwall],
   마법사:[window.LeafStillwater,window.LeafWordfall,window.LeafUnbound,window.LeafVowelspring],
   궁수:[window.LeafPinewatch,window.LeafReedveil,window.LeafSaltflight,window.LeafNightpine],
   격투가:[window.LeafEmberstep,window.LeafTidebreak,window.LeafCinderpit,window.LeafOpenhand]
  };
  if(!Object.values(routes).flat().every(api=>api?.plan))return;
  const section=document.createElement('section');
  section.innerHTML=`<strong>직업 스토리</strong><button id="lab-book" aria-expanded="false">Lv.10~30 미리보기</button>
   <small>대사와 목표만 확인 · 저장 및 보상 변화 없음</small>
   <div id="lab-reader" hidden style="width:100%;padding:12px;background:#0c2326;border-radius:12px;box-sizing:border-box">
    <div style="display:flex;flex-wrap:wrap;gap:6px"><select id="lab-path" aria-label="직업"></select><select id="lab-volume" aria-label="부 선택"></select>
    <select id="lab-branch" aria-label="첫 대화 선택"></select></div>
    <div style="display:flex;gap:6px;margin-top:8px"><button id="lab-prev">이전</button><select id="lab-scene-index" aria-label="장면"></select><button id="lab-next">다음</button></div>
    <article id="lab-script" aria-live="polite"></article>
   </div>`;
  el('status').after(section);
  const job=el('path'),vol=el('volume'),choice=el('branch'),scene=el('scene-index'),book=el('book'),reader=el('reader');
  let plan;
  const resolve=row=>({...row,...row.variants?.[choice.value]});
  function draw(){
   const q=resolve(plan.rows[scene.selectedIndex]),lines=q.lines.slice(),body=el('script');
   body.replaceChildren();
   const print=(tag,t)=>{const node=document.createElement(tag);node.textContent=t;body.append(node)};
   print('p','Lv.'+q.level+'　·　'+plan.places[q.map]+'　·　'+q.label+(q.total>1?' × '+q.total:''));
   if(q.decision)lines.splice(q.decision.page+1,0,['선택',q.decision.options[choice.selectedIndex].reply]);
   if(q.replies?.[choice.value])lines.splice(1,0,q.replies[choice.value]);
   for(const [speaker,words] of lines)print('div',speaker+'　'+words);
   const sequence=q.trail||q.drill;
   if(sequence)print('p','수업　'+sequence.order.map(n=>sequence.labels[n]).join(' → '));
   if(q.question)print('p','수업　'+q.question.options.find(x=>!x[1])[0]);
   print('small',q.id+'　·　경험치 '+q.reward.xp+'　·　'+q.reward.coins+' 코인　·　물약 '+q.reward.potions);
   el('prev').disabled=scene.selectedIndex===0;
   el('next').disabled=scene.selectedIndex===plan.rows.length-1;
  }
  function list(i=0){
   scene.replaceChildren();
   plan.rows.forEach((row,n)=>scene.add(new Option((n+1)+' / '+plan.rows.length+'　'+resolve(row).title,n)));
   scene.selectedIndex=i;draw();
  }
  function volume(){
   plan=routes[job.value][vol.selectedIndex].plan();
   choice.replaceChildren();
   const options=plan.rows[0].decision?.options||[];
   choice.hidden=!options.length;
   for(const opt of options)choice.add(new Option(opt.label,opt.id));
   list();
  }
  function path(){
   const i=Math.max(0,vol.selectedIndex);
   vol.replaceChildren();
   routes[job.value].forEach((api,n)=>vol.add(new Option((n+1)+'부 · '+api.title,n)));
   vol.selectedIndex=i;volume();
  }
  for(const name of Object.keys(routes))job.add(new Option(name,name));
  book.onclick=()=>{
   reader.hidden=!reader.hidden;book.setAttribute('aria-expanded',String(!reader.hidden));
   if(!plan)path();
  };
  job.onchange=path;vol.onchange=volume;choice.onchange=()=>list(scene.selectedIndex);scene.onchange=draw;
  el('prev').onclick=()=>{scene.selectedIndex--;draw()};
  el('next').onclick=()=>{scene.selectedIndex++;draw()};
 }
 mountReader();
 for(const [i,m] of MAPS.entries())if(!window.LeafRoads?.legacyField?.(m))el('map').add(new Option((m.storyId?'스토리 · ':'기존 · ')+m.name,i));
 for(const [i,q] of s.stages.entries())el('stage').add(new Option((i<12?'서장 ':'1장 ')+String(i+1).padStart(2,'0')+'  '+q.title+' · Lv.'+q.lv,q.id));
 function close(){panel.close();s.paused=false;clearHeldInputs();$('world').focus()}
 function show(){
  if(StoryEvents.active())return;
  if(panel.open)return close();
  if(!started||window.leafLoading||action?.cutin)return;
  if(menuOpen)closeMenu();
  clearHeldInputs();s.paused=true;
  const chapter=window.LeafChapter?.on()?LeafChapter:null;
  el('status').textContent=custom.name+'  ·  Lv.'+p.level+'  /  '+MAPS[p.map].name+'  /  '+(chapter?.current()?.title||s.current()?.title||'자유 테스트')+'  '+(p.story?.items.join(' · ')||'');
  el('level').value=p.level;el('map').value=p.map;el('stage').value=s.current()?.id||'dream';
  for(const k of ['god','lines'])el(k).setAttribute('aria-pressed',s[k]);
  for(const k of ['near','move','hide','line','accept','finish'])el(k).disabled=!s.match()||p.story.status==='done';
  el('accept').disabled ||= p.story?.status!=='ready'||p.story.id==='knife';
  for(const k of ['add','clear'])el(k).disabled=!s.here();
  for(const k of ['reset','jump'])el(k).disabled=!!p.job;
  el('return').disabled=!s.current();
  el('scene').disabled=!s.here();el('guide').textContent='조작 안내 '+(StoryTutorial.enabled()?'끄기':'켜기');
  const q=s.current(),a=p.story;
  el('retry').textContent=chapter?'목표 지역 다시 불러오기':'현재 퀘스트 초기화';
  el('retry').disabled=!q||!!p.job||a.status==='done'||a.status==='training';
  el('rewards').disabled=!q;
  el('progress').textContent=chapter?chapter.number()+' / 24 · '+chapter.instruction():q?[(s.stages.indexOf(q)+1)+' / '+s.stages.length,q.id,
   ({ready:'수락 전',training:a.status==='training'?s.trainingHint():'',active:a.count>=q.total?'완료 가능':'진행 중',done:'완료'})[a.status],
   q.total?a.count+' / '+q.total:'','지급 '+Object.keys(a.history??{}).length+'건'].filter(Boolean).join(' · '):'';
  const mob=mobs.find(m=>m.alive&&m.storyMob&&m.source==='story');
  const combat=el('combat');
  combat.hidden=!mob||!!p.job;
  combat.textContent=combat.hidden?'':[
   (s.monsters[mob.monsterId]||'몬스터')+' Lv.'+mob.level,
   '체력 '+mob.maxHP,'접촉 피해 '+mob.touch,
   '최대 체력 기준 기본 공격 '+Math.ceil(mob.maxHP/damage('basic'))+'회',
   p.skills.rock?'돌 던지기 '+Math.ceil(mob.maxHP/damage('rock'))+'회':''
  ].filter(Boolean).join(' · ');
  panel.showModal()
 }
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
  msg(MAPS[p.map].name+' · 개발 이동')
 }
 el('scene').onclick=()=>{close();StoryEvents.demo()};
 el('guide').onclick=()=>{close();msg(StoryTutorial.toggle()?'조작 안내 켜짐':'조작 안내 꺼짐')};
 wire('close',()=>{});
 wire('go',()=>go(+el('map').value));
 wire('cottage',()=>{
  go(s.ids[ElinaYard.id]);
  if(!StoryPrologue.outside()){
   p.x=ElinaYard.door.x-195;p.dir=1;cam=cameraForPlayer();
  }
 });
 wire('return',()=>go(s.destination()));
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
 wire('terrain',()=>{
  go(s.ids.training);
  p.x=1490;p.y=457;p.vx=p.vy=0;cam=cameraForPlayer();
  msg('지형 시험 · 오른쪽의 이동 발판, 사다리, 로프, 승강 발판');
 });

 for(const id of ['village','fire','ruins'])wire(id,()=>go(s.ids[id]));
 wire('retry',()=>{if(confirm(window.LeafChapter?.on()?'진행도를 유지하고 목표 지역을 다시 불러올까요?':'현재 퀘스트만 처음부터 다시 진행할까요? 받은 보상은 유지됩니다.'))s.restart()});
 el('ledger').onclick=()=>{
  if(!Number.isInteger(activeCharacterSlot))return alert('전직 체험 종료 후 확인해 주세요.');
  const saved=readCharacterSlot(activeCharacterSlot,true);
  alert(StoryLedger.report(p,activeCharacterSlot,saved?.p));
 };
 el('rewards').onclick=()=>{
  const chapter=window.LeafChapter?.on()?LeafChapter:null;
  const q=chapter?.current()||s.current(),r=chapter?chapter.reward(chapter.number()-1):s.reward(),h=p.story.history??{};
  const fmt=b=>'EXP '+b.xp+' · 코인 '+b.coins;
  alert([q.title+'  '+fmt(r)+(h[q.id]?' (지급 완료)':'')+(r.item?(p.gear?.claimed?.['story.knife']?' · 단검 지급 완료':' · 던컨 대화 시 단검 지급'):''),
   '강제 완료 시 지급 없음','', '이 캐릭터의 지급 기록',
   ...[...s.stages,...(p.story.chapter?LeafChapter.log():[])].filter(t=>h[t.id]).map(t=>t.title+'  '+fmt(h[t.id]))].join('\n'));
 };
 wire('jump',()=>s.jump(el('stage').value));wire('accept',s.accept);wire('finish',()=>s.complete(true));
 wire('reset',()=>{if(confirm('앞뜰 수면 장면부터 다시 시작할까요? 레벨·스킬·스탯이 초기화되고 보상 기록은 유지됩니다.'))s.jump('dream',true)});
 wire('line',s.replay);wire('opening',window.replayOpening);
 wire('apply',()=>{
  const n=Number(el('level').value);
  if(!Number.isInteger(n)||n<1||n>60)return msg('1~60 사이의 정수를 입력하세요.');
  if(p.job&&n<10)return msg('먼저 기존 테스트 메뉴에서 직업 재선택을 해 주세요.');
  if(!p.job&&n>10&&!s.here())go(s.ids.training);
  p.level=n;p.xp=0;initializeStats();
  if(!p.job&&Object.values(p.skills).reduce((a,b)=>a+b,0)>skillBudget())p.skills={punch:0,rock:0,highJump:0};
  if(n<9)p.skills.highJump=0;
  p.hp=maxHP();p.mp=maxMP();restoreCharacterQuickbar();refreshMenus();msg('개발 레벨 '+p.level)
 });
 for(const k of ['god','lines'])wire(k,()=>{s[k]=!s[k];if(k==='god'&&s[k])window.LeafPerfect?.hit();msg(el(k).textContent+(s[k]?' 켜짐':' 꺼짐'))});
 wire('heal',()=>{p.hp=maxHP();p.mp=maxMP()});
 wire('near',()=>{if(s.marker()===null)s.toggle();p.x=s.marker()-70;p.y=GROUND;p.vy=0;cam=cameraForPlayer()});
 wire('move',()=>s.moveNpc(p.x+92));wire('hide',s.toggle);
 wire('add',()=>s.summon(p.x+236));
 wire('clear',()=>{mobs=[];projectiles=[];msg('목표로 복귀하면 퀘스트 몬스터가 다시 나타납니다.')})
})();
