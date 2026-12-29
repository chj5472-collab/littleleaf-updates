'use strict';
window.LeafMedals=(()=>{
 const model=LeafAchievements,groups=[...new Set(model.defs.map(d=>d.category)),'퍼펙트'];
 const book=document.createElement('dialog'),entry=document.createElement('button'),toast=document.createElement('div');
 entry.type='button';entry.id='medals-open';entry.setAttribute('aria-haspopup','dialog');
 // The map overlay loads journal.js asynchronously. Either script may finish first.
 function attach(){if(!entry.isConnected)$('jrwin')?.querySelector('.closejr')?.before(entry)}
 attach();
 toast.id='medals-toast';toast.setAttribute('role','status');toast.hidden=true;
 book.id='leaf-medals';book.setAttribute('aria-labelledby','medals-title');
 book.innerHTML='<header><h2 id="medals-title">모험 업적</h2><strong></strong><progress aria-label="전체 달성도"></progress><button aria-label="업적 닫기">×</button></header>'+
  '<nav aria-label="업적 분류"></nav><div class="lm-bar"><span></span><select aria-label="달성 상태"><option>전체 상태</option><option>수령 가능</option><option>진행 중</option><option>수령 완료</option></select></div>'+
  '<section aria-label="업적 목록"></section><footer><span role="status"></span><button>모두 받기</button></footer>';
 const badge=document.createElement('div');badge.id='perfect-status';badge.hidden=true;
 // Road boss warnings occupy rows 154–197 of the centered 1280×720 field.
 // Start below 28% of the fitted field, including letterboxing on narrow screens.
 const roadTop='calc(50dvh - min(100dvh, 56.25vw) * 0.22 + 8px)';
 let roadBadge=false;
 document.body.append(book,toast,badge);
 const get=s=>book.querySelector(s),list=get('section'),filters=get('nav'),status=get('select'),all=get('footer button');
 const pending=d=>d.earned&&!d.claimed;
 const available=rows=>rows.filter(pending).reduce((sum,d)=>sum+d.coins,0);
 const tally=rows=>rows.filter(d=>d.earned).length+' / '+rows.length;
 let owner,slot,category='전체',fromJournal=false,timer,noticeOwner,waiting=[];
 function announce(){
  if(!waiting.length||menuOpen||Story.paused||!toast.hidden||document.querySelector('dialog[open]'))return;
  toast.textContent=(waiting[0].category==='퍼펙트'?'퍼펙트 클리어　':'업적 달성　')+waiting[0].title+(waiting.length>1?' 외 '+(waiting.length-1)+'개':'')+'　·　'+(keyName(bindings.medals)||'퀘스트 → 업적');
  waiting=[];toast.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>{toast.hidden=true},3600);
 }
 function notify(rows,fresh){
  const count=rows.filter(pending).length,key=bindings.medals?' '+keyName(bindings.medals):'';
  const caption='업적'+key+(count?' · '+count:'');
  if(entry.textContent!==caption){
   entry.textContent=caption;entry.title='모험 업적 · 수령 가능 '+count+'개';entry.dataset.ready=String(count>0);
   $('jr-open')?.classList.toggle('lm-pending',count>0);
  }
  if(noticeOwner!==p){toast.hidden=true;waiting=[];noticeOwner=p}
  if(fresh.length)waiting.push(...fresh);
  announce();

 }
 entry.textContent='업적';
 // One small pixel emblem per chapter of the book. No spritesheets or timers for the list.
 const shapes=[
  'M11 19V11H6V9H4V5H9V7H11V10H13V6H15V4H21V8H19V10H16V12H13V19H17V21H7V19Z',
  'M3 5H10V6H14V5H21V18H14V20H10V18H3ZM6 8V15H10V8ZM14 8V15H18V8Z',
  'M15 3H21V9H19V11H17V13H15V15H13V13H11V11H13V9H15ZM5 10H8V12H10V14H12V16H14V19H11V17H9V19H7V21H3V17H5V15H7V13H5Z',
  'M10 2H14V6H17V9H22V13H17V16H14V22H10V16H7V13H2V9H7V6H10ZM10 9V13H14V9Z',
  'M6 4H18V6H20V8H22V12H20V14H18V16H16V18H14V20H10V18H8V16H6V14H4V12H2V8H4V6H6ZM8 7V9H5V11H10V9H13V7Z',
  'M5 3H19V5H23V11H21V13H17V15H14V19H18V22H6V19H10V15H7V13H3V11H1V5H5ZM3 7V10H5V7ZM19 7V10H21V7ZM11 5V8H8V10H11V13H13V10H16V8H13V5Z'
 ];
 function card(d){
  const item=document.createElement('article'),i=groups.indexOf(d.category);
  item.className=d.claimed?'claimed':d.earned?'earned':'';
  item.innerHTML='<div class="lm-seal"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="'+shapes[i]+'"/></svg></div>'+
   '<div class="lm-body"><small>'+d.category+'</small><h3>'+d.title+'</h3><p>'+d.hint+'</p><div><progress max="'+d.goal+'" value="'+d.n+'" aria-label="'+d.title+'"></progress> '+d.n+' / '+d.goal+'</div></div>'+
   '<div class="lm-prize"><b>'+d.coins+'코인</b><button>'+(d.claimed?'수령 완료':d.earned?'받기':'진행 중')+'</button></div>';
  const b=item.querySelector('button');
  b.disabled=!pending(d);b.setAttribute('aria-label',d.title+' '+b.textContent);
  const hero=owner,index=slot;
  b.onclick=()=>collect(hero,index,d.id);
  if(d.claimed){
   const equipped=hero.achievements?.title?.id===d.id;
   b.disabled=false;b.textContent=equipped?'칭호 해제':'칭호 장착';
   b.setAttribute('aria-label',d.title+' '+b.textContent);
   b.setAttribute('aria-pressed',String(equipped));
   b.onclick=()=>{
    if(!owns(hero,index))return;
    const ok=model.choose(hero,index,d.id);
    refresh(ok?(equipped?'칭호를 해제했어요.':d.title+' · 칭호를 장착했어요.'):'저장 공간을 확인해 주세요.');
   };
  }
  if(!d.earned&&d.id===window.LeafPerfect?.common.id&&LeafPerfect.canRetry()){
   b.disabled=false;b.textContent='재도전';b.setAttribute('aria-label','타락한 수정방울 재도전');
   b.onclick=()=>{
    if(!owns(hero,index)||!LeafPerfect.canRetry())return;
    close(false);LeafPerfect.retry(hero,index);
   };
  }
  return item;
 }
 function render(rows,message=''){
  notify(rows,[]);
  get('strong').textContent=tally(rows);
  const total=get('progress');total.max=rows.length;total.value=rows.filter(d=>d.earned).length;
  const subset=name=>rows.filter(d=>name==='전체'||d.category===name);
  for(const b of filters.children){
   const name=b.dataset.group,group=subset(name);
   b.setAttribute('aria-pressed',String(category===name));
   b.textContent=name+'  '+tally(group);
  }
  const show=[()=>true,pending,d=>!d.earned,d=>d.claimed][status.selectedIndex];
  const filtered=subset(category).filter(show).sort((a,b)=>Number(pending(b))-Number(pending(a))||Number(a.claimed)-Number(b.claimed));
  const scroll=list.scrollTop;
  list.replaceChildren(...filtered.map(card));
  if(!filtered.length){const empty=document.createElement('p');empty.textContent='이 조건에 해당하는 업적이 없어요.';list.append(empty)}
  list.scrollTop=scroll;
  get('.lm-bar span').textContent=category+' 업적 '+filtered.length+'개';
  const sum=available(rows);
  all.disabled=!sum;all.textContent=sum?'모두 받기 · '+sum+'코인':'수령할 보상 없음';
  get('footer span').textContent=message||'보상은 캐릭터마다 한 번씩 받을 수 있어요.';
 }
 function owns(hero,index){
  return book.open&&owner===hero&&slot===index&&(window.LeafWindows?!Story.paused:Story.paused)&&!menuOpen&&model.eligible(hero,index);
 }
 function refresh(message){
  if(!owns(owner,slot))return close(false);
  const rows=model.read(owner,slot);
  if(!rows)return close(false);
  render(rows,message);
 }
 function collect(hero,index,id){
  if(!owns(hero,index))return;
  const amount=model.claim(hero,index,id);
  refresh(amount?'보상으로 '+amount+'코인을 받았어요.':'수령하지 못했어요. 저장 상태를 확인해 주세요.');
 }
 for(const name of ['전체',...groups]){
  const b=document.createElement('button');b.dataset.group=name;
  b.onclick=()=>{category=name;list.scrollTop=0;refresh()};filters.append(b);
 }
 status.onchange=()=>{list.scrollTop=0;refresh()};
 function open(journal=false){
  if(book.open||!started||!characterCreated||capturing||Story.paused||!(p.hp>0)||$('game').inert||
     StoryEvents.active()||StoryDialogue.active()||!model.eligible(p,activeCharacterSlot))return;
  if(journal){
   if(!window.LeafWindows&&menuOpen!=='questLog'||!LeafQuestUI.isOpen())return;
  }else if(menuOpen||document.querySelector(window.LeafWindows?'dialog:modal':'dialog[open]'))return;
  const rows=model.read(p,activeCharacterSlot);if(!rows)return;
  if(journal&&!window.LeafWindows)LeafQuestUI.close();
  fromJournal=journal;owner=p;slot=activeCharacterSlot;
  const hero=owner,index=slot;
  all.onclick=()=>collect(hero,index,'all');
  waiting=[];toast.hidden=true;category='전체';status.selectedIndex=0;
  render(rows);
  window.LeafPassageGallery?.mount(book,hero,index,owns);
  if(window.LeafWindows)window.LeafWindows.show(book,()=>close(false));
  else{book.showModal();Story.paused=true;clearHeldInputs()}
  list.scrollTop=0;
  get('header button').focus({preventScroll:true});
 }
 function close(back=true){
  if(!book.open)return;
  const restore=back&&fromJournal&&owns(owner,slot);
  window.LeafPassageGallery?.detach(book);
  book.close();if(!window.LeafWindows){Story.paused=false;clearHeldInputs()}
  owner=slot=null;list.replaceChildren();all.onclick=null;
  if(restore&&!window.LeafWindows)LeafQuestUI.open();else if(started)$('world').focus({preventScroll:true});
 }
 entry.onclick=()=>open(true);get('header button').onclick=()=>close();
 book.oncancel=e=>{e.preventDefault();close()};
 book.onclick=e=>{if(e.target===book)close()};
 const toggle=()=>book.open?close():open(menuOpen==='questLog');
 window.addEventListener('keydown',e=>{
  if(!book.open||window.LeafWindows&&e.code!=='F8')return;
  e.stopImmediatePropagation();
  if(e.code==='Escape'||e.code===bindings.medals||e.code==='F8'){
   e.preventDefault();if(!e.repeat)close();
  }
 },true);
 return Object.freeze({owns,notify,attach,toggle,check(){
  if(book.open&&!owns(owner,slot))close(false);
  const label=window.LeafPerfect?.status()||'';
  const road=!!label&&MAPS[p.map]?.journey?.i===6;
  if(road!==roadBadge){
   roadBadge=road;
   if(badge.style)badge.style.top=road?roadTop:'';
  }
  if(label!==badge.textContent){
   badge.textContent=label;badge.hidden=!label;
   badge.dataset.failed=String(label.includes('실패')||label.includes('피격 있음'));
  }
  if(noticeOwner!==p||!started||window.leafLoading){
   if(waiting.length)waiting=[];
   if(!toast.hidden)toast.hidden=true;
  }else if(waiting.length)announce();
 }});
})();
