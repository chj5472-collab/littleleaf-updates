'use strict';
// Per-window selection only. Inventory UIDs and the permanent collection remain separate.
window.LeafCodex=({ids,items,read,info,grade,shopName,el,btn,glyph,head,pressed,portrait,tryButton,undo,notice})=>{
 const {milestone,slots}=window.LeafEquipment;
 // Store bare names. Only actual sets receive the suffix, never equipment categories.
 const setNames=['풍요의 첫걸음','숲길 여행자','태초의 새싹'];
 const setTitle=name=>name.trim().replace(/(?:\s+세트)+$/u,'')+' 세트';
 const steps=[];
 for(let n=1;n<=ids.length;n++){
  if(milestone(n)>milestone(n-1))steps.push(n);
 }
 function progress(n){
  const panel=el('div','lc-progress'),summary=el('div','lc-summary');
  const count=el('div','lc-count');
  count.append(el('span','','장비 도감'),el('strong','',n+' / '+ids.length+'종'));
  summary.append(glyph(23),count,el('strong','lc-attack','도감 공격력 +'+milestone(n)+'%'));
  const track=el('div','lc-track'),next=steps.find(target=>target>n);
  const hint=next?(next-n)+'종 더 모으면 공격력 +'+milestone(next)+'%':
   n===ids.length?'모든 장비 등록 완료':'최대 보너스 달성';
  track.append(el('strong','lc-next',hint));
  const bar=el('div','lc-bar'),fill=el('div','lc-fill');
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','장비 등록 수');
  bar.setAttribute('aria-valuenow',String(n));bar.setAttribute('aria-valuemax',String(ids.length));
  fill.style.width=n/ids.length*100+'%';bar.append(fill);
  const marks=el('div','lc-marks');
  for(const target of steps){
   if(target<ids.length){
    const tick=el('i','lc-tick');
    tick.style.left=target/ids.length*100+'%';bar.append(tick);
   }
   const mark=el('span','lc-step',target+'종 +'+milestone(target)+'%');
   if(target<=n)mark.classList.add('lc-earned');
   else if(target===next)mark.setAttribute('aria-current','step');
   marks.append(mark);
  }
  track.append(bar,marks);panel.append(summary,track);return panel;
 }
 return function show(root,view,current){
  const {player,slot}=view,{book,bag}=read(player);
  const box=el('div','lc-codex'),layout=el('div','ll-catalog');
  const left=el('section','lc-shelf'),filters=el('div','lc-filters'),grid=el('div','ll-grid ll-book');
  const side=el('section','ll-item');
  const live=()=>current()&&root.contains(box);
  const active=()=>live()&&view.catalogMode==='known';
  const registered=i=>book.has(ids[i]);
  const categories=[
   ['전체',ids.length,()=>true],
   ['미등록',ids.length-book.size,i=>!registered(i)],
   ['등록',book.size,registered]
  ];
  if(!categories[view.filter][1])view.filter=0;
  function detail(i){
   const data=info.gear(player,slot,i,undefined,false,true),owned=bag.filter(row=>row.i===i);
   const id=ids[i];
   const waiting=!registered(i)&&player.gear?.version===1&&Array.isArray(player.gear.inventory)&&
    player.gear.inventory.some(row=>row?.pending&&row.itemId===id);
   const status=waiting?'미등록 · 수령 대기':!registered(i)?'미등록':!owned.length?'등록 · 미보유':
    '등록 · 보유 '+owned.length+'개'+(owned.some(row=>row.worn)?' · 착용 중':'');
   const line=head(i,data.title,data.tag),scene=el('div','ll-vista ll-shop-view');
   scene.append(portrait());
   const badge=el('strong',registered(i)?'lc-status lc-found':'lc-status',status);
   scene.append(badge);
   const facts=el('div','ll-compare'),source=el('div','lc-route');
   source.append(el('b','','획득처'),el('span','ll-source',data.source));
   facts.append(source,el('div','lc-base','기본형 기준　'+data.detail),info.facts(data),info.compare(data));
   const controls=el('div','ll-controls');
   const stillSelected=()=>active()&&side.contains(controls);
   if(waiting){
    facts.append(el('small','lc-hint','장비 가방에 자리를 비워 대기 장비를 받으면 등록돼요.'));
   }else if(items[i].hunt&&!registered(i)){
    if(Story.canHunt?.(id)){
     controls.append(btn('다시 사냥',()=>{
      if(stillSelected()&&Story.canHunt(id))Story.revisit(id);
     },'ll-button ll-main'));
    }else facts.append(el('small','lc-hint','모든 초반 사냥터에서 획득할 수 있어요.'));
   }
   for(const button of [tryButton(i),undo()]){
    const run=button.onclick;
    button.onclick=()=>{if(stillSelected()&&!button.disabled)return run()};
    controls.append(button);
   }
   side.replaceChildren(line,scene,facts,controls,notice(i));
  }
  function list(){
   info.hide();
   const normalize=value=>value.toLocaleLowerCase('ko').replace(/\s+/g,'');
   const query=normalize(view.query||'');
   const visible=i=>i>=0&&categories[view.filter][2](i)&&(!query||
    normalize(items[i].name).includes(query)||normalize(setTitle(setNames[Math.floor(i/slots.length)])).includes(query));
   if(!visible(view.index))view.index=ids.findIndex((_,i)=>visible(i));
   grid.replaceChildren();
   const width=slots.length;
   for(let start=0;start<ids.length;start+=width){
    const group=ids.slice(start,start+width),count=group.filter(id=>book.has(id)).length;
    if(!group.some((_,j)=>visible(start+j)))continue;
    const label=el('div','ll-book-group');
    label.classList.add('lc-adventurer-set');
    const E=window.LeafEquipment,lv=E.levelOf(group[0]);
    const best=Math.max(...group.map(id=>E.bestGrade(player.gear,id)));
    const badge=el('b','lc-best-grade',best?'최고 '+E.gradeNames[best-1]:'미획득');
    badge.style.color=best?E.gradeColors[best-1]:'#c3cfcb';
    badge.title='세트에서 실제로 획득한 최고 등급';
    label.append(el('strong','','Lv.'+lv+' '+setTitle(setNames[start/width])+' ('+count+'/'+group.length+')'),badge,
     el('small','lc-set-limit','상한 '+E.gradeNames[E.gradeCap(lv)-1]),
     el('span','',info.setBase(start,group.length,slot)));
    grid.append(label);
    for(let j=0;j<group.length;j++){
     const i=start+j;
     if(!visible(i))continue;
     const cell=btn('',()=>{
      info.hide();
      pressed(grid.querySelector('[aria-pressed="true"].ll-cell'),false);
      view.index=i;pressed(cell,true);detail(i);
      if(window.innerWidth<=690)side.scrollIntoView?.({block:'nearest'});
     },'ll-cell');
     pressed(cell,i===view.index);
     const best=window.LeafEquipment.bestGrade(player.gear,ids[i]);
     if(best){
      cell.dataset.quality=String(best);
      cell.style.setProperty('--rim',window.LeafEquipment.gradeColors[best-1]);
     }
     cell.title=items[i].name+(best?' · 최고 '+grade(i,best):'');
     cell.setAttribute('aria-label',cell.title+' · '+(registered(i)?'등록':'미등록'));
     if(!registered(i))cell.classList.add('ll-locked');
     cell.append(glyph(i),el('small','',best?grade(i,best):items[i].label));
     grid.append(cell);
     info.attach(cell,()=>active()&&grid.contains(cell),()=>({...info.gear(player,slot,i,undefined,false,true),help:'도감 · 기본 품목 기준'}));
    }
   }
   if(view.index<0){
    grid.append(el('p','lc-empty','일치하는 장비가 없어요.'));
    side.replaceChildren(el('p','lc-empty','세트명이나 장비 이름을 확인해 주세요.'));
   }else detail(view.index);
  }
  filters.setAttribute('role','group');filters.setAttribute('aria-label','도감 등록 상태');
  categories.forEach(([name,n],index)=>{
   const filter=btn(name+' '+n,()=>{
    if(!active()||!n||view.filter===index)return;
    view.filter=index;
    for(const b of filters.children)pressed(b,b===filter);
    list();
   },'ll-button lc-filter');
   pressed(filter,index===view.filter);filter.disabled=!n;filters.append(filter);
  });
  left.append(filters,grid,el('div','lc-key','최고는 세트 내 획득 기록 · 상한은 가능한 태생 등급 · 판매 후에도 기록 유지'));
  layout.append(left,side);
  const tabs=el('div','lc-library-tabs');
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','도감 종류');
  const content=el('div','lc-library-content'),summary=progress(book.size);
  const empty=el('p','lc-placeholder');
  const modes=[['known','장비 도감'],['monster','몬스터 도감'],['achievement','업적']];
  const tools=root.closest('#inventoryPanel').querySelector('.lc-search');
  const input=tools.querySelector('input');
  input.value=view.query||'';
  function select(mode,clicked=false){
   if(!live())return;
   info.hide();view.catalogMode=mode;
   const equipment=mode==='known';
   for(const b of tabs.children)pressed(b,b.dataset.mode===mode);
   layout.hidden=summary.hidden=tools.hidden=!equipment;
   empty.hidden=equipment;
   if(equipment){
    list();
    if(clicked)Story.viewedCodex();
   }else empty.textContent=mode==='intro'?'장비 도감 탭을 눌러 수집한 장비를 확인하세요.':
    modes.find(([id])=>id===mode)[1]+' · 준비 중입니다.';
  }
  for(const [id,title] of modes){
   const b=btn(title,()=>select(id,true),'ll-button lc-library-tab');
   b.dataset.mode=id;tabs.append(b);
  }
  function search(){
   if(!active())return;
   view.query=input.value;view.filter=0;
   for(const b of filters.children)pressed(b,b===filters.firstChild);
   list();grid.scrollTop=0;
  }
  input.oninput=search;
  tools.querySelector('button').onclick=()=>{search();input.focus();input.select()};
  content.append(layout,empty);box.append(summary,tabs,content);root.replaceChildren(box);
  grid.onscroll=side.onscroll=root.onscroll=info.hide;
  select(view.catalogMode||(Story.codexLesson()?'intro':'known'));
 };
};
