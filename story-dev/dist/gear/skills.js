'use strict';
// Enhance the game's own cards after the story lesson has applied its SP reservation.
// Keep the original icon drag handlers, tab IDs, invest buttons and point transactions.
(()=>{
 const panel=$('skillsPanel'),dock=$('skillQuickDock');
 if(!panel||!dock||panel.classList.contains('ls-book'))return;
 const el=(tag,cls,text)=>{
  const n=document.createElement(tag);n.className=cls;
  if(text!=null)n.textContent=text;
  return n;
 };
 function button(cls,label,action){
  const b=el('button',cls,label);b.type='button';b.onclick=action;return b;
 }
 const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v));
 const jump=node=>node.scrollIntoView({block:'nearest',inline:'nearest'});
 const onPhone=()=>window.matchMedia('(max-width: 720px)').matches;
 const cardInfo=new WeakMap();
 let page=null;
 // The floating panel releases menuOpen after synchronous input. Native
 // details.toggle arrives later. Only reading comparisons may use that path.
 const owner=(state,reading=false)=>!!state&&page===state&&started&&
  (menuOpen==='skills'||reading&&!menuOpen&&window.LeafWindows?.has?.('skills'))&&p===state.player&&
  activeCharacterSlot===state.slot&&p.job===state.job&&p.secondJob===state.second&&skillTab===state.tab;
 function rankOf(row){return (row.base?p.skills:p.jobSkills)?.[row.id]||0}
 function points(){
  return skillTab==='adventurer'?skillPoints():skillTab==='advancement'?advancementPoints():jobPoints();
 }
 function available(row,reading=false){
  return owner(row.state,reading)&&row.state.rows.includes(row)&&row.card.isConnected&&
   !row.card.hidden&&rankOf(row)===row.rank&&row.node===row.card.querySelector('.invest-button');
 }
 const lesson=()=>skillTab==='adventurer'&&typeof needsRock==='function'&&(needsRock()||window.LeafHotbar?.needsSlot('rock'));
 function requirement(row){
  return row.base?row.def.min:qiRequiredLevel(row.id,Math.min(row.rank+1,row.def.max));
 }
 function reason(row){
  if(row.rank>=row.def.max)return '최고 레벨';
  if(row.def.questOnly)return '퀘스트로 습득';
  if(p.level<requirement(row))return '캐릭터 Lv.'+requirement(row)+'부터 가능';
  if(row.base&&row.id!=='rock'&&typeof rockReserved==='function'&&rockReserved())return '돌 던지기를 위한 마지막 1 SP예요.';
  if(!row.def.freeSP&&points()<1){
   if(skillTab==='job'&&['crescentSlash','lightningChain','fanShot','thunderStomp'].includes(row.id))return '기존 1차 스킬을 선택하면 Lv.2부터 1 SP씩 회수할 수 있어요.';
   return '남은 SP가 없어요.';
  }
  if(row.node.disabled)return '습득 조건을 확인하세요.';
  return '';
 }
 function describe(row,rank){
  if(!rank)return '아직 배우지 않았어요.';
  if(!row.base){
   const text=row.def.desc(rank);
   return row.id==='druidRain'?text+' · '+describeCost(row,rank).at(-1):text;
  }
  if(row.id==='highJump')return '지상에서 높이 뛰어 두 번째 발판까지 올라가요.';
  // Same pre-mitigation multiplier as game.js damage(). Include current equipment and buffs.
  const rock=row.id==='rock',scale=2*(rock ? .8 : 1)*(.5+rank*.125);
  const effect=rock?'돌을 던져 멀리 있는 적을 맞혀요.':'전방의 적을 주먹으로 밀쳐내요.';
  return effect+' 공격력 '+Math.round(scale*100)+'% · 기본 피해 '+(basicPower()*scale).toFixed(1);
 }
 function describeCost(row,rank=row.rank||1){
  if(row.passive)return ['자동 적용'];
  const def=row.def;
  const base=row.base?({punch:2.4,rock:1.2,highJump:2})[row.id]:
   row.id==='druidRain'?def.cd-rank:def.cd;
  const reduction=row.base?0:window.LeafFirstJob?.stat?.(p,'cooldown')||0;
  const cd=Number.isFinite(base)?Math.round(base*(100-reduction))/100:base;
  const cost=def.upkeep?'초당 MP '+def.upkeep:'MP '+(def.mp??0);
  const labels=[cost];
  if(row.id==='spiralDash')labels.push('충전 '+spiralRechargeSeconds(rank)+'초');
  else if(Number.isFinite(cd))labels.push(cd?'재사용 '+cd+'초':'재사용 대기 없음');
  return labels;
 }
 // A starter without a base key gets the first empty promotion key.
 // Keep intentional removals on normal loads, including old quick bars.
 function fillStarterKeys(ids){
  const taken=new Set(Object.values(bindings));
  for(const id of ids){
   if(!(p.jobSkills[id]>0)||JOB_SKILLS[id]?.type!=='active')continue;
   const control=keyboardControl(id);
   if(DEFAULT_BINDINGS[control]!==null||bindings[control])continue;
   const free=['KeyE','KeyW','KeyH','KeyC'].find(code=>!taken.has(code)&&validKey(code));
   if(!free)break;
   bindings[control]=free;taken.add(free);
  }
 }
 globalThis.LeafStarterKeys=()=>{
  if(menuOpen!=='secondJob'||!p.secondJob||!p.directKeys)return;
  fillStarterKeys(advancementSkills());
 };
 // The settings reset restores the keys that are assigned at promotion
 // and at the end of instructor training. Later SP purchases are optional.
 const extraStarters=new Set(['emberBloom','constellation','foxGather','shadowEnchant','siegeMode','laserArm']);
 globalThis.LeafResetJobKeys=()=>{
  if(!p.secondJob||!p.directKeys)return;
  const ids=advancementSkills();
  fillStarterKeys(ids.filter(id=>extraStarters.has(id)));
  for(const id of ids)if(JOB_SKILLS[id].questOnly&&p.jobSkills[id]>0)window.LeafJobChapters.bindMastery(id);
 };
 function shortcut(row){
  if(row.passive||!row.rank)return '';
  const control=keyboardControl(row.id);
  const code=Object.values(bindings).find(code=>code&&controlOnKey(code)===control);
  return code?keyName(code):'미지정';
 }
 function compare(label,cls,value,old){
  const box=el('section','ls-effect '+cls),text=el('p','');
  box.append(el('strong','',label),text);
  if(!old||old===value){text.textContent=value;return box}
  // Highlight changed amounts only when the surrounding text matches.
  const numbers=/\d+(?:[.,]\d+)*/g;
  const before=old.match(numbers)||[],parts=value.split(numbers),after=value.match(numbers)||[];
  if(old.replace(numbers,'#')!==value.replace(numbers,'#'))text.textContent=value;
  else{
   parts.forEach((s,i)=>{
    if(s)text.append(document.createTextNode(s));
    if(i<after.length)text.append(after[i]===before[i]?document.createTextNode(after[i]):el('mark','',after[i]));
   });
  }
  return box;
 }
 function setIcon(img,base,letter){
  function check(){
   const failed=img.complete&&!img.naturalWidth;
   base.classList.toggle('ls-missing',failed);
   if(failed)base.dataset.initial=letter;
  }
  img.addEventListener('load',check);img.addEventListener('error',check);check();
 }
 function showDetail(row){
  const {id,state,def,rank,passive,node}=row;
  const full=rank>=def.max,next=rank+1,problem=reason(row);
  const portrait=el('div','ls-portrait'),copy=el('img','');
  copy.alt='';copy.src=row.icon.getAttribute('src');copy.draggable=false;
  portrait.append(copy);setIcon(copy,portrait,def.name[0]);
  const head=el('div','ls-head'),title=el('div','ls-title');
  const kind=passive?'패시브':def.questOnly?'퀘스트 스킬':row.base?'모험가 스킬':'액티브';
  title.append(el('small','',kind+'　·　Lv. '+rank+' / '+def.max),el('h3','',def.name));
  head.append(portrait,title);
  const chips=el('div','ls-chips');
  const facts=describeCost(row);
  // A learned one-rank skill can predate a change to the unlock level.
  const retained=full&&!row.base&&def.max===1&&p.level<def.min;
  facts.unshift(retained?'기존 습득 유지':full&&def.questOnly?'습득 완료':'필요 Lv.'+requirement(row));
  if(!passive&&rank)facts.push('단축키 '+shortcut(row));
  for(const s of facts)chips.append(el('span','',s));
  const current=describe(row,rank);
  const effects=el('div','ls-effects');
  effects.append(compare(rank?'현재 Lv. '+rank:'현재','ls-now',current));
  const advice=rank&&!passive&&skillTab==='advancement'&&window.LeafPractice?.advice?.(id);
  if(advice)effects.children[0].append(el('div','ls-combo',advice));
  if(!full){
   const after=describe(row,next);
   effects.append(compare(rank?'다음 Lv. '+next:'습득 시 Lv. 1','ls-next',after,rank?current:null));
  }
  if(next<def.max){
   const cap=el('details','ls-cap');
   cap.append(el('summary','','마스터 효과 보기　Lv. '+def.max));
   cap.ontoggle=()=>{
    if(!cap.open||!available(row,true)||state.selected!==id||!state.detail.contains(cap))return;
    if(cap.children.length===1)cap.append(compare('마스터 Lv. '+def.max,'ls-final',describe(row,def.max),rank?current:null));
    if(cap.scrollIntoView)jump(cap);
   };
   effects.append(cap);
  }
  const footer=el('div','ls-footer'),actions=el('div','ls-actions');
  // Keep the SP button locked for quest skills. Only an existing quest in
  // this save can open the journal, never start or turn it in remotely.
  const trainingId='mastery:'+id;
  const lookup=()=>{
   const log=window.LeafQuestLog?.snapshot?.();
   if(log?.slot===state.slot)return log.quests.find(q=>q.id===trainingId&&q.status!=='completed');
  };
  const quest=def.questOnly&&!rank&&window.LeafQuestUI?.open&&lookup();
  const hint=retained?'이전 저장에서 배운 스킬이라 지금도 쓸 수 있어요.':quest?quest.status==='active'?'원정지 토벌 · '+quest.objectives[0].count+' / '+quest.objectives[0].total+'마리':
   quest.region+' · '+quest.npc+(quest.status==='ready'?'에게 보고':''):
   def.questOnly&&!rank&&p.level<requirement(row)?'Lv.'+requirement(row)+'부터 원정 마을 교관에게 수련':
   problem||(def.freeSP?'SP를 소모하지 않아요.':'남은 SP　'+points()+' → '+(points()-1));
  footer.append(el('div','ls-hint',hint));
  const learn=button('ls-learn',problem?(full?'마스터':def.questOnly?'퀘스트 습득':'투자 불가'):
   (def.freeSP?'무료 습득':'1 SP 투자')+'　›　Lv. '+next,event=>{
    if(event.detail>1||!available(row)||state.selected!==id||reason(row)||node.disabled)return;
    const restoreFocus=document.activeElement===learn;
    node.click();
    if(restoreFocus&&owner(state)&&state.selected===id){
     const again=state.detail.querySelector('.ls-learn');
     (again&&!again.disabled?again:state.detail).focus({preventScroll:true});
    }
   });
  learn.disabled=!!problem;
  learn.setAttribute('aria-label',def.name+' · '+learn.textContent);
  if(quest){
   const guide=button('ls-learn ls-training',quest.status==='available'?'수련 퀘스트 보기':'수련 진행 보기',event=>{
    if(event.detail>1||!available(row)||state.selected!==id||!lookup())return;
    closeMenu();
    if(window.LeafQuestUI.isOpen())window.LeafQuestUI.close();
    window.LeafQuestUI.open(trainingId);
   });
   guide.setAttribute('aria-label',def.name+' · '+guide.textContent);
   actions.append(guide);
  }else actions.append(learn);
  // Older characters may already have spent the entire first-job budget.
  // Let them choose an existing rank to recover. Never unlearn a binding.
  if(skillTab==='job'&&p.level>=22&&['warrior','mage','archer','fighter'].includes(p.job)&&rank>1&&!def.freeSP&&!def.questOnly){
   actions.append(button('ls-refund','1 SP 회수',event=>{
    if(event.detail>1||!available(row)||state.selected!==id||p.jobSkills[id]!==rank||skillTab!=='job')return;
    const {hp,mp}=p;
    p.jobSkills[id]=rank-1;
    p.hp=Math.min(hp,maxHP());
    p.mp=Math.min(p.mp,maxMP());
    if(save()===false){p.jobSkills[id]=rank;p.hp=hp;p.mp=mp}
    refreshMenus();window.LeafWindows?.refresh?.();hud();
   }));
  }
  if(!passive&&rank){
   const bind=button('ls-bind','퀵슬롯 배치',()=>{
    if(!available(row)||state.selected!==id||!canEquipQuick(id))return;
    row.icon.click();jump(dock);
   });
   if(!(id==='rock'&&p.story?.id==='stone')&&shortcut(row)==='미지정'){
    bind.classList.add('leaf-focus');
    footer.append(el('strong','ls-place-tip',row.base?'퀵슬롯 배치를 누르고 아래 키보드에서 빈 키를 선택하세요.':'퀵슬롯 배치를 누른 뒤 빈 키를 직접 누르거나 화면에서 선택하세요.'));
   }
   actions.append(bind);
  }
  const back=button('ls-return','목록으로',()=>{if(available(row))jump(row.card)});
  actions.append(back);footer.append(actions);
  state.detail.replaceChildren(head,chips,effects,footer);
 }
 function select(row,scroll=false){
  if(!available(row))return;
  const state=row.state;
  state.selected=row.id;
  for(const r of state.rows){
   r.card.dataset.chosen=String(r===row);
   pressed(r.title,r===row);
  }
  showDetail(row);
  if(scroll&&onPhone())jump(state.detail);
  else if(scroll&&panel.getBoundingClientRect&&state.detail.getBoundingClientRect){
   // On short windows the last row can push the sticky title above the
   // scrollport. Move only as far as needed, without jumping to the tabs.
   const overlap=panel.getBoundingClientRect().top+4-state.detail.getBoundingClientRect().top;
   if(overlap>0)panel.scrollTop-=Math.ceil(overlap);
  }
 }
 function setupCard(card,icon,title,node,def){
  const flag=el('small','ls-kind'),bar=el('i','ls-progress');
  bar.setAttribute('aria-hidden','true');
  card.append(flag,bar);
  setIcon(icon,card,def.name[0]);
  title.tabIndex=0;title.setAttribute('role','button');
  title.onkeydown=e=>{
   if(!['Enter',' '].includes(e.key))return;
   e.preventDefault();e.stopPropagation();select(cardInfo.get(card),true);
  };
  card.addEventListener('click',e=>{
   if(node.contains(e.target))return;
   const row=cardInfo.get(card);
   if(!available(row))return;
   select(row,e.target!==icon||row.passive||!row.rank);
   if(e.target===icon&&!row.passive&&row.rank&&onPhone()&&!(row.id==='rock'&&p.story?.id==='stone'))jump(dock);
  });
  // Do not replace the native handler. Its checks, side effects and save run once.
  node.addEventListener('click',e=>{
   const row=cardInfo.get(card);
   if(e.detail>1||!available(row)||reason(row)){
    e.preventDefault();e.stopImmediatePropagation();return;
   }
   row.state.selected=row.id;
  },true);
  return {flag,bar};
 }
 function populate(state,base,ids){
  return ids.map(id=>{
   const card=$((base?'card-':'jobcard-')+id),def=base?SKILLS[id]:JOB_SKILLS[id];
   if(base&&id==='highJump')card.querySelector('.skill-meta').textContent='Lv.'+def.min+' · MP 0 · 재사용 2초 · 두 번째 발판 높이';
   const icon=card.querySelector('img'),node=card.querySelector('.invest-button'),title=card.querySelector('h3');
   const {flag,bar}=cardInfo.get(card)??setupCard(card,icon,title,node,def);
   const row={id,base,state,def,card,icon,node,title,flag,bar,passive:def.type==='passive'};
   row.rank=rankOf(row);cardInfo.set(card,row);
   const full=row.rank>=def.max;
   flag.textContent=(id==='rock'&&lesson())?'수업':row.passive?'패시브':def.questOnly?'퀘스트':'액티브';
   flag.dataset.kind=row.passive?'passive':def.questOnly?'quest':'active';
   if(!base&&!row.passive&&row.rank){
    const key=shortcut(row);
    if(key==='미지정'){flag.textContent='키 미지정';flag.dataset.kind='unbound'}
    else if(key)flag.textContent+=' · '+key;
   }
   bar.style.setProperty('--progress',Math.min(100,100*row.rank/def.max)+'%');
   card.dataset.master=String(full);
   const why=reason(row);
   title.setAttribute('aria-label',def.name+' 상세 정보 · '+flag.textContent+' · Lv. '+row.rank+' / '+def.max);
   node.title=why||def.name+' Lv. '+(row.rank+1)+' 습득';
   node.setAttribute('aria-label',def.name+' · '+(why||node.textContent));
   if(why&&!full&&!def.questOnly&&p.level>=requirement(row)){
    node.textContent=base&&id!=='rock'&&typeof rockReserved==='function'&&rockReserved()?'수업 SP 예약':'SP 부족';
   }
   return row;
  });
 }
 function display(state){
  const ready=state.rows.filter(r=>!reason(r));
  const n=ready.length;
  if(!n||lesson())state.only=false;
  state.filter.disabled=!n||lesson();
  state.filter.textContent='투자 가능 '+n;
  pressed(state.filter,state.only);
  const shown=state.only?ready:state.rows;
  for(const row of state.rows)row.card.hidden=!shown.includes(row);
  const pick=shown.find(r=>r.id===state.selected)??ready[0]??shown[0];
  if(pick)select(pick);
  state.tally.textContent='습득 '+state.rows.filter(r=>r.rank).length+' / '+state.rows.length;
 }
 function createPage(grid){
  const tools=el('div','ls-tools'),tally=el('span','ls-tally');
  const detail=el('aside','ls-detail');
  detail.tabIndex=-1;detail.setAttribute('aria-label','스킬 정보');detail.setAttribute('aria-live','polite');
  const state={player:p,slot:activeCharacterSlot,job:p.job,second:p.secondJob,tab:skillTab,
   grid,tally,detail,tools,rows:[],only:false,selected:null};
  const filter=button('ls-filter','',()=>{
   if(!owner(state)||filter.disabled)return;
   state.only=!state.only;display(state);
  });
  filter.title='지금 배울 수 있는 스킬만 보기';
  const keys=button('ls-keys','단축키 보기',()=>{if(owner(state))jump(dock)});
  tools.append(tally,filter,keys);state.filter=filter;
  grid.before(tools);grid.after(detail);
  return state;
 }
 function update(){
  if(menuOpen!=='skills'||!started)return;
  const base=skillTab==='adventurer';
  const grid=base?$('skillCards'):$('jobCards');
  if(!owner(page)){
   if(page){page.tools.remove();page.detail.remove();for(const row of page.rows)row.card.hidden=false}
   page=null;
   if(!base&&!p.job)return;
   page=createPage(grid);
  }
  const ids=base?Object.keys(SKILLS):skillTab==='advancement'?
   jobSkillIds().filter(id=>!JOBS[p.job].skills.includes(id)):JOBS[p.job].skills;
  const state=page;
  state.rows=populate(state,base,ids);
  // Sort the display copy only. Active skill indices belong to saved bindings.
  if(skillTab==='job'&&['warrior','mage','archer','fighter'].includes(p.job)){
   state.rows.sort((a,b)=>a.def.min-b.def.min);
   if(state.rows.some((row,i)=>grid.children[i]!==row.card))
    grid.append(...state.rows.map(row=>row.card));
  }
  if(lesson()&&!state.training)state.selected='rock';
  state.training=lesson();
  if(state.only&&!state.rows.some(r=>r.id===state.selected&&!reason(r)))state.only=false;
  display(state);
 }
 // Route an empty physical slot through its existing click handler. Floating
 // windows temporarily release menuOpen, so verify the keyboard's owner too.
 window.addEventListener?.('keydown',e=>{
  if(!selectedQuickSkill||e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||
     !started||window.leafLoading||Story.paused||p.hp<=0||capturing||menuOpen&&menuOpen!=='skills'||
     !(window.LeafWindows?.has('skills')??(menuOpen==='skills'))||document.querySelector('dialog:modal')||
     e.target?.closest?.('input,select,textarea,[contenteditable="true"]'))return;
  const board=$('bindingRows');
  if(!panel.contains(board)||controlOnKey(e.code))return;
  // Job icons select the stable jobN control. Check its current skill ID
  // before using canEquipQuick, which only accepts learned skill IDs.
  const jobControl=/^job[1-9]\d*$/.test(selectedQuickSkill);
  const id=jobControl?activeJobSkills()[Number(selectedQuickSkill.slice(3))-1]:selectedQuickSkill;
  if(!id||(!jobControl&&id!=='rock'&&id!=='punch')||!canEquipQuick(id))return;
  if(jobControl&&(!page||page.player!==p||page.slot!==activeCharacterSlot||page.tab!==skillTab||
     !page.rows.some(row=>row.id===id&&row.rank&&!row.passive&&!row.card.hidden)))return;
  const key=Array.from(board.querySelectorAll('.key-cap')).find(k=>k.dataset.code===e.code&&!k.disabled);
  if(!key)return;
  e.preventDefault();e.stopImmediatePropagation();
  key.click();
 },true);
 const refresh=refreshMenus;
 refreshMenus=function(...args){
  const result=refresh.apply(this,args);
  update();return result;
 };
 panel.classList.add('ls-book');
})();

// One tutorial hand for field drops and UI controls. Callers own visibility.
window.LeafTutorialHand=id=>{
  const overlay=document.createElement('div');
  overlay.id=id;overlay.className='leaf-tutorial-hand';overlay.hidden=true;
  overlay.innerHTML=`<span role="status"></span><svg aria-hidden="true" width="40" height="48" viewBox="0 0 40 48">
   <path fill="#fff5d1" stroke="#512f19" stroke-linejoin="round" stroke-width="2.4" d="M13 37 3 24Q1 17 7 19L13 24V6C13 1 20 1 20 6V17C21 13 26 14 26 18C28 15 32 17 32 21C35 19 38 21 37 26L34 33 31 38Z"/>
   <path stroke="#cc9054" fill="none" stroke-width="2" stroke-linecap="round" d="M20 17v5m6-4v5m6-2v4M8 24l8 10h14"/>
   <rect x="11" y="36" width="23" height="9" rx="3" fill="#286449" stroke="#432714" stroke-width="2"/>
   <path stroke="#ffda75" stroke-width="2" d="M13 39h19"/><circle cx="28" cy="42" r="1.6" fill="#ffdf84"/>
  </svg>`;
  document.body.append(overlay);
  return {overlay,caption:overlay.firstChild,hand:overlay.lastChild};
};

// Follow the actual controls, including when the player moves the skills window.
window.LeafRockGuide=(()=>{
 let overlay,hand,caption,stage='',source,owner,slot;
 const panel=$('skillsPanel');
 function create(){
  ({overlay,caption,hand}=window.LeafTutorialHand('rock-guide'));
 }
 function reset(){
  source?.classList.remove('rg-point');
  panel.classList.remove('rg-learn');
  if(overlay)overlay.hidden=true;
  stage='';source=owner=null;
 }
 function tick(){
  if(!started||window.leafLoading||!p?.story||p.story.id!=='stone'||p.story.status!=='active'||
     p.job||p.hp<=0||Story.paused||document.hidden||!window.LeafHotbar){
   if(stage)reset();return;
  }
  const open=window.LeafWindows?.has('skills')??(menuOpen==='skills'),learn=!p.skills.rock;
  if(!learn&&!LeafHotbar.needsSlot('rock')){
   const placed=(stage==='bind'||stage==='key')&&owner===p&&slot===activeCharacterSlot;
   if(stage)reset();
   return placed;
  }
  if(menuOpen&&menuOpen!=='skills'||document.querySelector('dialog:modal')){
   if(stage)reset();return;
  }
  const card=$('card-rock'),board=$('bindingRows');
  const placing=selectedQuickSkill==='rock'&&panel.contains(board);
  const next=!open?'open':skillTab!=='adventurer'?'tab':learn?'learn':placing?'key':
   card?.dataset.chosen==='true'?'bind':'select';
  const target=next==='open'?$('openSkills'):next==='tab'?$('tabAdventurer'):
   next==='learn'?card?.querySelector('.invest-button'):next==='bind'?panel.querySelector('.ls-bind'):
   next==='select'?card?.querySelector('h3'):board.querySelector('.ll-free-key')||board.querySelector('.keyboard-hint');
  if(!target||target.disabled){if(stage)reset();return}
  if(next!==stage||owner!==p||slot!==activeCharacterSlot||target!==source){
   const entering=next!==stage||owner!==p||slot!==activeCharacterSlot;
   reset();if(!overlay)create();
   owner=p;slot=activeCharacterSlot;stage=next;source=target;
   source.classList.add('rg-point');
   overlay.dataset.step=stage;
   caption.textContent=stage==='open'?'스킬창을 열어 주세요':stage==='tab'?'모험가 탭을 열어 주세요':
    stage==='learn'?'1 SP로 돌 던지기를 배워 보세요':stage==='select'?'돌 던지기를 선택하세요':
    stage==='bind'?'퀵슬롯 배치를 눌러 주세요':source.dataset.code?'초록색 빈 키를 누르거나 클릭하세요':'화면에서 배치할 키를 선택하세요';
   if(stage==='learn')panel.classList.add('rg-learn');
   if(open&&entering){
    if(stage==='learn'||stage==='tab')panel.scrollTop=0;
    source.scrollIntoView({block:'nearest',inline:'nearest'});
   }
  }
  const a=source.getBoundingClientRect(),clip=open?panel.getBoundingClientRect():{top:0,bottom:innerHeight};
  const x=a.left+a.width/2,y=a.top+a.height/2;
  overlay.hidden=!a.width||y<clip.top||y>clip.bottom||x<0||x>innerWidth;
  if(overlay.hidden)return;
  const flip=stage==='key'&&a.top>95||a.bottom+90>Math.min(innerHeight,clip.bottom+30);
  const tip=flip?a.top-1:a.bottom+1;
  hand.style.left=(x-16)+'px';hand.style.top=(tip-(flip?46:3))+'px';
  hand.classList.toggle('rg-up',flip);
  caption.style.left=Math.max(8,Math.min(innerWidth-caption.offsetWidth-8,x-caption.offsetWidth/2))+'px';
  caption.style.top=Math.max(4,Math.min(innerHeight-caption.offsetHeight-5,
   flip?tip-47-caption.offsetHeight:tip+46))+'px';
 }
 return {tick};
})();

// The same pointer follows Duncan's actual controls as windows move or rebuild.
window.LeafTradeGuide=(()=>{
 let pointer,target;
 function hide(){
  target?.classList.remove('lt-point');target=null;
  if(pointer)pointer.overlay.hidden=true;
 }
 function tick(){
  const a=started&&p?.story;
  const active=a?.status==='active'&&(a.id==='knife'&&!a.count&&a.knifeUid||a.id==='veronTrade'&&a.count<3||a.id==='miaMana'&&a.count<2);
  if(!a||(!active&&!Story.codexLesson())||
     p.job||p.hp<=0||document.hidden||window.leafLoading||Story.paused||
     document.querySelector('dialog:modal,.ll-tip-shield'))return hide();
  const step=window.LeafGearUI?.tradeGuide?.(),node=step?.node;
  if(!node?.isConnected||node.disabled)return hide();
  if(target!==node){
   hide();target=node;node.classList.add('lt-point');
   if(step.scroll)node.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const clip=step.scroll?.getBoundingClientRect();
  if(!r.width||!r.height||x<0||x>innerWidth||y<0||y>innerHeight||
     clip&&(y<clip.top||y>clip.bottom)){
   if(pointer)pointer.overlay.hidden=true;
   return;
  }
  pointer??=window.LeafTutorialHand('trade-guide');
  const {hand,caption,overlay}=pointer;
  const above=r.bottom+100>innerHeight||node.classList.contains('lm-checkout');
  const tip=above?r.top-54:r.bottom+2;
  overlay.hidden=false;
  hand.classList.toggle('rg-up',above);
  hand.style.left=Math.round(x-16)+'px';hand.style.top=Math.round(tip)+'px';
  if(caption.textContent!==step.label)caption.textContent=step.label;
  caption.style.left=Math.max(6,Math.min(innerWidth-caption.offsetWidth-6,x-caption.offsetWidth/2))+'px';
  caption.style.top=(above?tip-caption.offsetHeight:tip+51)+'px';
  const end=step.destination?.getBoundingClientRect();
  if(end){
   hand.style.setProperty('--to-x',Math.round(end.left+end.width/2-x)+'px');
   hand.style.setProperty('--to-y',Math.round(end.top+end.height/2-tip-22)+'px');
  }
  hand.classList.toggle('lt-drag',!!end);
 }
 return {tick};
})();
