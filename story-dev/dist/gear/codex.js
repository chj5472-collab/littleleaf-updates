'use strict';
// Per-window selection only. Inventory UIDs and the permanent collection remain separate.
window.LeafCodex=({ids,items,read,info,grade,shopName,el,btn,glyph,head,pressed,portrait,tryButton,undo,notice})=>{
 const {milestone,slots}=window.LeafEquipment;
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
  const active=()=>current()&&root.contains(box);
  const registered=i=>book.has(ids[i]);
  const categories=[
   ['전체',ids.length,()=>true],
   ['미등록',ids.length-book.size,i=>!registered(i)],
   ['등록',book.size,registered]
  ];
  if(!categories[view.filter][1])view.filter=0;
  function detail(i){
   const data=info.gear(player,slot,i),owned=bag.filter(row=>row.i===i);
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
    }else facts.append(el('small','lc-hint','해당 사냥을 완료한 뒤 야영지에서 다시 사냥할 수 있어요.'));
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
   const visible=categories[view.filter][2];
   if(!visible(view.index))view.index=ids.findIndex((_,i)=>visible(i));
   grid.replaceChildren();
   const width=slots.length;
   for(let start=0;start<ids.length;start+=width){
    const group=ids.slice(start,start+width),count=group.filter(id=>book.has(id)).length;
    if(!group.some((_,j)=>visible(start+j)))continue;
    const label=el('div','ll-book-group');
    if(items[start].hunt)label.append(glyph(21));
    label.append(el('strong','',items[start].hunt?'사냥 전용':grade(start)+' · '+shopName(start)),
     el('span','','등록 '+count+' / '+group.length));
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
     cell.title=items[i].name;
     cell.setAttribute('aria-label',cell.title+' · '+(registered(i)?'등록':'미등록'));
     if(!registered(i))cell.classList.add('ll-locked');
     cell.append(glyph(i),el('small','',items[i].label));
     grid.append(cell);
     info.attach(cell,()=>active()&&grid.contains(cell),()=>({...info.gear(player,slot,i),help:'도감 · 기본 품목 기준'}));
    }
   }
   detail(view.index);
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
  left.append(filters,grid,el('div','lc-key','✓ 등록한 장비는 판매해도 도감에 남아요.'));
  layout.append(left,side);
  box.append(progress(book.size),layout);root.replaceChildren(box);
  root.onscroll=info.hide;list();
 };
};
