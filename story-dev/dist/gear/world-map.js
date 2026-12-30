'use strict';
window.LeafAtlas=(()=>{
 const data=LeafAtlasData,board=$('questPanel'),location=$('localMap').closest('.location');
 const heading=location.querySelector('.map-heading'),openKey=document.createElement('button');
 openKey.type='button';openKey.className='la-open';openKey.setAttribute('aria-haspopup','dialog');
 openKey.innerHTML='<strong></strong><span>월드맵 <kbd></kbd></span>';
 heading.append(openKey);
 const task=document.createElement('div');
 task.className='la-task';task.hidden=true;
 task.innerHTML='<div><strong></strong><b></b></div><progress aria-label="현재 목표 진행도"></progress>';
 board.querySelector('.quest-paper').append(task);
 const mapName=openKey.querySelector('strong'),letter=openKey.querySelector('kbd');
 const goal=task.querySelector('strong'),tally=task.querySelector('b'),progress=task.querySelector('progress');
 const put=(node,text)=>{if(node.textContent!==text)node.textContent=text};
 function refresh(map){
  data.visit();
  put(mapName,map.name);
  const key=keyName(bindings.worldMap);
  put(letter,key);
  if(letter.hidden===!!key)letter.hidden=!key;
  const label=map.name+' · 월드맵 열기'+(key?' ('+key+')':'');
  if(openKey.title!==label)openKey.title=label;
  const q=Story.current(),a=p.story;
  // Preserve the original chapter count. Only the objective bar tracks kills.
  const hunting=!!(q&&!a.chapter&&map.storyId===q.place&&!a.huntTrip&&a.status==='active'&&
    (q.goal==='돌'||q.goal==='처치')&&!Story.lesson()&&a.count<q.total);
  if(task.hidden===hunting){
   task.hidden=!hunting;
   board.classList.toggle('la-hunt',hunting);
  }
  if(!hunting)return;
  put(goal,Story.objective(q));put(tally,a.count+' / '+q.total);
  if(progress.max!==q.total)progress.max=q.total;
  if(progress.value!==a.count)progress.value=a.count;
 }
 const nativeBoard=renderQuestBoard;
 renderQuestBoard=function(map){
  const result=nativeBoard.apply(this,arguments);
  if(started&&map)refresh(map);
  window.LeafQuestUI?.refresh();
  return result;
 };

 const dialog=document.createElement('dialog');
 dialog.id='leaf-atlas';dialog.setAttribute('aria-labelledby','la-title');
 dialog.innerHTML='<header><h2 id="la-title">월드맵</h2><select aria-label="지역 선택"></select><strong class="la-title"></strong>'+
  '<button type="button" class="la-close" aria-label="월드맵 닫기">×</button></header>'+
  '<div class="la-body"><section aria-label="방문한 지역"><div class="la-map"></div></section>'+
  '<aside aria-live="polite"><div class="la-art"></div><div class="la-meta"><small></small><h3></h3></div>'+
  '<dl><dt>몬스터</dt><dd></dd><dt>NPC</dt><dd></dd></dl></aside></div>'+
  '<footer><button type="button" class="la-home">내 위치</button><button type="button" class="la-back" hidden>← 전체 지도</button><span></span><small>마우스를 올리거나 지점을 선택하세요</small></footer>';
 document.body.append(dialog);
 const find=s=>dialog.querySelector(s),chart=find('.la-map'),select=find('select'),art=find('.la-art');
 const [enemy,people]=dialog.querySelectorAll('dd');
 const pictures={
  castle:'M1 22V7h2V4h2v3h2v4h2V6L12 1l3 5v5h2V7h2V4h2v3h2v15h-9v-5a2 2 0 0 0-4 0v5Z',
  wall:'M1 4h4v4h3V4h8v4h3V4h4v17h-8v-6a3 3 0 0 0-6 0v6H1Z',
  anchor:'M10.5 9a4 4 0 1 1 3 0v2H18v2h-4.5v6q4-1 6-5l-2-1 5-2v6l-1.5-1Q19 21 12 23 5 21 3 16l-1.5 1v-6l5 2-2 1q2 4 6 5v-6H6v-2h4.5ZM12 4a1.5 1.5 0 1 0 .01 3A1.5 1.5 0 0 0 12 4Z',
  tree:'M12 1 4 11h4l-6 8h8v4h4v-4h8l-6-8h4Z',
  house:'M2 11 12 2l10 9h-3v10h-5v-7h-4v7H5V11Z',
  farm:'M11 9 2 5l2-4 7 8 5-8 4 2-7 7 9 4-2 4-8-7-7 8-3-3ZM9 14l3-2 3 3 2 7H7Z',
  peak:'m1 20 8-16 5 9 3-5 6 12Zm6-8 2-2 3 3-3-6Z',
  flag:'M5 22V2h2v1c6-4 9 4 14 0v10c-6 4-9-3-14 0v9Z',
  cap:'M2 13a10 10 0 0 1 20 0H2Zm7 2h6l2 6H7Z',
  camp:'M6 2h3l3 4 3-4h3l-5 7 10 12h-8l-3-7-3 7H1L11 9Z',
  gem:'m12 1 8 7-8 15L4 8Zm0 4-3 4 3 8 3-8Z',
  cave:'M1 21 6 5l8-3 6 6 3 13h-7l-1-8-4-2-3 4v6Z'
 };
 const svg=(view,content)=>'<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="'+view+'">'+content+'</svg>';
 const symbol=kind=>svg('0 0 24 24','<path fill="currentColor" fill-rule="evenodd" d="'+pictures[kind]+'"/>');
 function terrain(page){
  // Reveal circles and connecting trails come from the same visited nodes as the buttons.
  const byKey=new Map(page.nodes.map(n=>[n.place,n]));
  const branches=[];
  const roads=page.road.map(([u,v])=>{
   const a=byKey.get(u),b=byKey.get(v);
   if(b.indoor){
    branches.push('M'+a.x+' '+a.y+' Q'+(a.x+10)+' '+(b.y+24)+' '+b.x+' '+b.y);
    return '';
   }
   if(a.y===b.y)return 'M'+a.x+' '+a.y+' H'+b.x;
   return 'M'+a.x+' '+a.y+' Q'+((a.x+b.x)/2+(b.y-a.y)*.16)+' '+((a.y+b.y)/2-(b.x-a.x)*.16)+' '+b.x+' '+b.y;
  }).join(' ');
  // One-way exits are different from traversable field roads. Draw the
  // return beneath the hunting fields, away from the grove markers.
  let shortcut='',trail='';
  if(page.shortcut){
   const {from,to,both,arc}=page.shortcut,a=byKey.get(from),b=byKey.get(to);
   const x=(a.x+b.x)/2,y=arc?373:(a.y+b.y)/2;
   const angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
   trail='M'+a.x+' '+a.y+(arc?' Q'+x+' '+(2*y-(a.y+b.y)/2):' L')+' '+b.x+' '+b.y;
   shortcut='<path d="'+trail+'" fill="none" stroke="#203e45" stroke-width="8"/>'+
    '<path d="'+trail+'" fill="none" stroke="#8feee6" stroke-width="4" stroke-dasharray="8 5"/>'+
    '<g transform="translate('+x+' '+y+') rotate('+angle+')" fill="#c0fff4" stroke="#173739" stroke-width="3" stroke-linejoin="round">'+
    '<path d="M13 0 -3 -11 -3 11Z"/>'+(both?'<path d="M-22 0 -6 -11 -6 11Z"/>':'')+'</g>';
  }
  const side=branches.join(' ');
  const woods=[[46,194],[81,173],[230,74],[256,126],[372,264],[297,322],[447,272],[543,120],[591,308],[737,183],[576,379],[463,390],[183,296],[58,334],[369,120],[638,51],[713,332]];
  const ridge=[[58,90],[111,83],[401,67],[611,94],[266,373],[403,361],[605,262],[747,298]];
  const coast='M-20 68 Q49 16 131 43T260 22Q318-14 417 19T551 24Q640-6 732 36T830 114L787 237Q754 259 774 338T674 429Q559 397 505 449T364 437Q319 392 211 431T23 383Q-20 349 29 289T-20 155Z';
  const river='M-10 306 Q61 300 83 330T192 310Q236 281 305 305T437 235Q441 117 581 150T788 97';
  const patches=page.nodes.map(n=>'<circle cx="'+n.x+'" cy="'+n.y+'" r="'+(n.indoor?86:127)+'" fill="url(#la-mist)"/>').join('');
  return svg('0 0 800 460',
   '<defs><linearGradient id="la-land" x2=".4" y2="1"><stop stop-color="#a3be76"/><stop offset=".53" stop-color="#e4d492"/><stop offset="1" stop-color="#b2b971"/></linearGradient>'+
   '<radialGradient id="la-mist"><stop offset=".65" stop-color="black"/><stop offset="1" stop-color="black" stop-opacity="0"/></radialGradient>'+
   '<pattern id="la-sea" width="48" height="25" patternUnits="userSpaceOnUse"><rect width="48" height="25" fill="#487c76"/><path fill="none" stroke="#8fb8a0" d="M5 8q6 4 12 0m1 0q6 4 12 0"/></pattern>'+
   '<mask id="la-fog"><rect width="800" height="460" fill="white"/>'+patches+
   '<path d="'+roads+' '+trail+'" stroke="black" stroke-width="94" fill="none"/></mask>'+
   '<g id="la-fir" stroke-linejoin="round"><ellipse fill="#624327" opacity=".22" rx="13" ry="4"/><path stroke="#564427" stroke-width="4" d="M0 0v-11"/><path d="M0-39-10-21h5l-9 15H14L5-21h5Z" fill="#427855" stroke="#2d573c" stroke-width="1.5"/><path d="M0-36-8-22h6l-8 13L0-14Z" fill="#92b95e"/></g>'+
   '<g id="la-crag"><path d="M-35 0 0-48 31 0 9-5-6 0-18-5Z" fill="#93714d" stroke="#715837" stroke-width="2"/><path fill="#dbb871" d="M-29-5 0-45-8-12-19-10Z"/><path d="M-13-27 0-47 12-27 2-31-4-25-6-31Z" fill="#fff2bd"/></g></defs>'+
   '<rect width="800" height="460" fill="url(#la-sea)"/><path d="'+coast+'" fill="url(#la-land)" stroke="#d1e3ba" stroke-width="9"/>'+
   '<path d="'+coast+'" fill="none" stroke="#866837" stroke-width="3"/>'+
   '<path d="'+river+'" fill="none" stroke="#f5e2a4" stroke-width="17"/><path d="'+river+'" fill="none" stroke="#61a69b" stroke-width="11"/>'+
   ridge.map(([x,y])=>'<use href="#la-crag" x="'+x+'" y="'+y+'"/>').join('')+
   woods.map(([x,y])=>'<g transform="translate('+x+' '+y+')"><use href="#la-fir" transform="translate(-15,1) scale(.72)"/><use href="#la-fir"/><use href="#la-fir" transform="translate(14,5) scale(.8)"/></g>').join('')+
   '<rect width="800" height="460" fill="#324d46" opacity=".82" mask="url(#la-fog)"/>'+
   '<path d="'+side+'" stroke="#ffefc5" stroke-width="6" fill="none"/><path d="'+side+'" stroke="#915c32" stroke-width="2.6" stroke-dasharray="4 4" fill="none"/>'+
   '<path d="'+roads+'" stroke="#fce8a9" stroke-width="9" fill="none"/><path d="'+roads+'" stroke="#90572e" stroke-width="4" stroke-dasharray="7 5" fill="none"/>'+
   shortcut+'<g transform="translate(48 47)" fill="#ffebad" stroke="#4a3820"><circle r="19" fill="#173c34"/><path d="M0-27 5-5 22 0 5 4 0 22-5 4-22 0-5-5Z"/><path d="M0-27 0 0 5-5Z" fill="#cb5843"/></g>');
 }
 let pages=[],selected,timer,legend;
 function vista(el,j,pin){
  if(j.district==='hall'){
   el.style.backgroundImage='url("assets/job-rooms/'+j.job+'-background.webp")';
   el.style.backgroundSize='cover';el.style.backgroundPosition='center';return;
  }
  if(j.district==='market'){
   el.style.backgroundImage='url("assets/story/capitals/shops.webp")';
   el.style.backgroundSize=pin?'400% 300%':'200% 300%';
   el.style.backgroundPosition='0% '+([0,50,100][j.style-1])+'%';return;
  }
  el.style.backgroundImage='url("assets/story/roads30/vista-'+j.style+j.part+'.webp")';
  el.style.backgroundSize=pin?'232% 700%':'100% 700%';
  el.style.backgroundPosition='center '+(100*j.i/6)+'%';
 }
 function show(node,button){
  if(selected===button)return;
  selected?.setAttribute('aria-pressed','false');
  selected=button;button.setAttribute('aria-pressed','true');
  put(find('.la-meta small'),(node.current?'현재 위치'+(node.caption?' · '+node.caption:''):node.zoom?'클릭하여 확대':node.preview?'위치 안내':'방문한 지역')+
   (node.place==='village'&&node.id!=='village'?' · 햇살잎 마을':''));
  put(find('h3'),node.name);
  const host=!node.preview&&!node.zoom&&typeof Story!=='undefined'&&MAPS[Story.ids?.[node.id]];
  const trail=host?.finale&&window.LeafGroves?.guide?.(p,host);
  if(trail){art.setAttribute('data-trail',trail);art.setAttribute('aria-label',trail)}
  else{art.removeAttribute?.('data-trail');art.removeAttribute?.('aria-label')}
  const links=find('footer small');
  links.replaceChildren();
  links.classList.toggle('la-exits',!!node.exitIds?.length);
  if(!node.exitIds?.length)put(links,legend);
  else for(const [i,id] of node.exitIds.entries()){
   const dest=document.createElement('button');
   dest.type='button';dest.textContent=node.exits[i]+' 지도 ›';
   dest.title='연결된 지역 지도 보기 · '+node.exits[i];
   dest.setAttribute('aria-label',dest.title);
   dest.onclick=()=>{
    const next=pages.findIndex(page=>page.nodes.some(n=>n.id===id));
    if(next<0)return;
    if(pages[next].warrior)focusWarrior(next,id);
    else paint(next,'',id);
   };
   links.append(dest);
  }
  const empty=node.preview||node.zoom?'—':'없음';
  put(enemy,node.zoom?empty:node.monster?node.monster+' (Lv.'+node.level+')':node.landscapePosition?'없음':empty);
  const market=node.journey?.district==='market';
  if(people.style)people.style.whiteSpace=market?'pre-line':'';
  put(people,node.zoom?empty:node.npcs.join(market?'\n':' · ')||empty);
  clearTimeout(timer);
  art.style.backgroundSize='';art.style.backgroundPosition='';
  if(node.journey){art.replaceChildren();vista(art,node.journey,false);return}
  art.style.backgroundImage='';art.innerHTML=symbol(node.kind);
  if(node.landscapePosition){
   art.style.backgroundImage='url("assets/story/'+node.art+'.webp")';art.replaceChildren();
  }else if(node.art)timer=setTimeout(()=>{
   art.style.backgroundImage='url("assets/story/'+node.art+'.webp")';art.replaceChildren();
  },85);
 }
 const back=find('.la-back');
 let transition;
 function paint(index,detail='',focusId=''){
  transition?.cancel();
  const root=pages[index],page=data.warriorView(root,detail);select.value=String(index);
  back.hidden=!detail;
  back.onclick=()=>paint(index,'',detail);
  chart.classList.toggle('la-warrior',!!root.warrior);
  chart.classList.toggle('la-overview',!!root.warrior&&!detail);
  chart.classList.toggle('la-barley',detail==='barley');
  legend=root.warrior?(detail?'지점을 선택하면 정보를 볼 수 있어요':'보리여울이나 칼데온을 눌러 확대하세요'):
   page.shortcut?(page.shortcut.both?'청록색 양방향 길 · 보스 재도전과 마을 귀환':'청록색 화살표 · 보스 구역에서 마을로 귀환'):'마우스를 올리거나 지점을 선택하세요';

  put(find('.la-title'),page.title);
  put(find('footer span'),detail?page.title:'탐험한 지역 '+root.nodes.length+'곳');
  chart.innerHTML=terrain(page);
  const initial=page.nodes.find(n=>n.id===focusId||n.ids?.includes(focusId))||page.nodes.find(n=>n.current)||page.nodes[0];
  for(const n of page.nodes){
   const b=document.createElement('button');
   b.type='button';b.className='la-pin'+(n.current?' la-here':'');
   if(n.current)b.setAttribute('aria-current','location');
   if(n.indoor)b.classList.add('la-indoor');
   if(root.warrior&&detail&&n.x===400)b.classList.add("la-spine");
   if(detail==='castle'&&n.x>400)b.classList.add("la-east");
   if(n.y<110)b.classList.add('la-north');
   if(n.y>=350)b.classList.add('la-south');
   b.style.left=n.x/8+'%';b.style.top=n.y/4.6+'%';
   b.innerHTML=symbol(n.kind)+'<span></span>';
   if(n.landscapePosition){
    const icon=b.querySelector('svg');
    icon.replaceChildren();
    icon.style.background='url("assets/story/'+n.art+'.webp") '+n.landscapePosition+' center / cover no-repeat';
   }
   if(n.journey){
    const icon=b.querySelector('svg');icon.classList.add('leaf-landmark');vista(icon,n.journey,true);
   }
   b.querySelector('span').textContent=n.place==='village'?'햇살잎 마을':n.name;
   b.setAttribute('aria-label',n.name+(n.current?' · 현재 위치':'')+(n.zoom?' · 확대':'')+(n.exits?.length?' · 연결 지역 '+n.exits.join(', '):''));
   b.setAttribute('aria-pressed','false');
   b.onfocus=b.onclick=()=>show(n,b);
   // Keep a selected exit usable while the pointer travels past other pins.
   b.onmouseenter=()=>{if(!selected?.matches?.(':focus[data-exit]'))show(n,b)};
   if(n.exitIds?.length)b.setAttribute('data-exit','');
   if(n.zoom){
    b.classList.add('la-zoom');
    b.onclick=()=>paint(index,n.zoom,n.zoom==='castle'?'caldeonCity':n.currentId||'caldeonEastGate');
   }
   chart.append(b);
   if(initial===n)show(n,b);
  }
  if(detail&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
   transition=chart.animate?.([{transform:'translateX('+(detail==='barley'?'-32%':'0')+') scale(.4)',opacity:.25},{transform:'none',opacity:1}],{duration:285,easing:'ease-out'});
  if(focusId)selected?.focus({preventScroll:true});
 }
 const currentPage=()=>Math.max(0,pages.findIndex(page=>page.nodes.some(n=>n.current)));
 function open(){
  if(dialog.open||!started||!characterCreated||menuOpen||capturing||window.leafLoading||
     Story.paused||StoryTrial.active()||document.querySelector(window.LeafWindows?'dialog:modal':'dialog[open]')||
     $('game').inert)return;
  renderLocation();
  if(!pages.length)return;
  let map=p.map;
  if(window.LeafWindows)window.LeafWindows.show(dialog,close,()=>{
   if(p.map!==map&&!window.leafLoading){map=p.map;renderLocation()}
   return true;
  });
  else{dialog.showModal();Story.paused=true;clearHeldInputs()}
  find('.la-close').focus({preventScroll:true});
 }
 function renderLocation(){
  pages=data.pages();if(!pages.length)return;
  select.replaceChildren();
  pages.forEach((page,i)=>select.add(new Option(page.title,i)));
  select.hidden=pages.length<2;find('.la-title').hidden=!select.hidden;
  paint(currentPage());

 }
 function close(){
  if(!dialog.open)return;
  clearTimeout(timer);dialog.close();if(!window.LeafWindows){Story.paused=false;clearHeldInputs()}
  chart.replaceChildren();art.style.backgroundImage='';selected=null;pages=[];
  $('world').focus({preventScroll:true});
 }
 select.onchange=()=>paint(Number(select.value));
 find('.la-home').onclick=()=>{
  const index=currentPage(),id=pages[index].nodes.find(n=>n.current)?.id;
  if(pages[index].warrior&&id)return focusWarrior(index,id);
  paint(index);
 };
 function focusWarrior(index,id){
  const pin=data.warriorView(pages[index]).nodes.find(n=>n.ids.includes(id));
  if(!pin)return false;
  paint(index,pin.zoom,id);
  return true;
 }
 find('.la-close').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onclick=e=>{if(e.target===dialog)close()};
 openKey.onclick=$('localMap').onclick=open;
 const toggle=()=>dialog.open?close():open();
 // Floating panels use the game's normal menu bindings. A modal pauses the game.
 window.addEventListener('keydown',e=>{
  if(!dialog.open||window.LeafWindows&&e.code!=='F8')return;
  e.stopImmediatePropagation();
  if(e.code==='Escape'||e.code===bindings.worldMap||e.code==='F8'){
   e.preventDefault();if(!e.repeat)close();
  }
 },true);
 // Only focus existing pins. Do not mark the quest destination as visited.
 function locate(index){
  const id=MAPS[index]?.storyId||'field-'+index;
  const matches=n=>n.id===id||(['village','fire','ruins'].includes(id)&&n.place==='village');
  const found=data.pages().some(page=>page.nodes.some(matches));
  if(!found)return false;
  open();
  if(!dialog.open)return false;
  const i=pages.findIndex(page=>page.nodes.some(matches));
  if(i<0)return false;
  if(pages[i].warrior)return focusWarrior(i,id);
  if(Number(select.value)!==i)paint(i);
  const pin=chart.querySelectorAll('.la-pin')[pages[i].nodes.findIndex(matches)];
  pin?.focus({preventScroll:true});
  return !!pin;
 }
 return Object.freeze({reset:data.reset,locate,toggle});
})();

// Optional development overlay. Leave the native board intact during boot.
if(window.LeafQuestLog){
 const css=document.createElement('link'),script=document.createElement('script');
 css.rel='stylesheet';css.href='gear/journal.css';script.src='gear/journal.js';
 document.head.append(css,script);
}

if(window.LeafConsumables){
 const script=document.createElement('script');
 script.src='gear/supplies.js';document.head.append(script);
}

if(window.LeafQuestItems){
 const css=document.createElement('link'),script=document.createElement('script');
 window.LeafChapterReady=Promise.all([css,script].map(tag=>new Promise(resolve=>{
  tag.onload=()=>resolve(true);tag.onerror=()=>resolve(false);
 }))).then(ok=>ok.every(Boolean)?window.LeafChapterUI:null);
 css.rel='stylesheet';css.href='gear/chapter.css';script.src='gear/chapter.js';
 document.head.append(css,script);
}
