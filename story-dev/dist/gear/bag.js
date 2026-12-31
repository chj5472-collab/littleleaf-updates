'use strict';
// Story UI preferences only. Never extend the character ledger or sort its inventory in place.
window.LeafBag=(()=>{
 const ids=window.LeafEquipment.allIds,views=new WeakMap();
 const storageKey=slot=>'little-leaf-story.bag-ui.v1.'+slot;
 const key=row=>row.itemId+':'+row.uid;
 const defaults={filter:'all',selected:null,sort:'acquired',query:''};
 const validSlot=n=>Number.isInteger(n)&&n>=0;
 function reset(slot){
  if(!validSlot(slot))return;
  try{window.localStorage.removeItem(storageKey(slot))}catch{}
 }
 function persist(view){
  if(!view.local)return;
  try{
   const {seen,stars,locks}=view;
   window.localStorage.setItem(storageKey(view.slot),JSON.stringify({
    seen:[...seen],stars:[...stars],locks:[...locks],sort:view.sort
   }));
  }catch{view.local=false}
 }
 function start(player,slot){
  const cached=views.get(player);
  if(cached&&cached.slot===slot)return cached;
  let saved,local=validSlot(slot);
  if(local)try{
   saved=JSON.parse(window.localStorage.getItem(storageKey(slot))||'null');
  }catch{local=false}
  const marks=name=>new Set(Array.isArray(saved?.[name])?saved[name].filter(x=>typeof x==='string'):[]);
  const sorts=new Set(['acquired','name','part','grade','level','option','auto']);
  const view={...defaults,slot,local,seen:marks('seen'),stars:marks('stars'),locks:marks('locks'),
   sort:sorts.has(saved?.sort)?saved.sort:'acquired'};
  views.set(player,view);
  // Existing characters start with a clean bag. Later arrivals, including released
  // pending drops, remain new until the player acknowledges the visible items.
  if(!Array.isArray(saved?.seen)){
   for(const r of owned(player))view.seen.add(key(r));
   persist(view);
  }
  return view;
 }
 function owned(player){
  const gear=player.gear;
  return gear?.version===1&&Array.isArray(gear.inventory)?
   gear.inventory.filter(r=>r&&!r.pending&&typeof r.uid==='string'&&(ids.includes(r.itemId)||window.LeafFirstJob?.get(r.itemId))):[];
 }
 function sync(player,slot){
  const view=start(player,slot);
  if(player.gear!=null&&(player.gear.version!==1||!Array.isArray(player.gear.inventory)))return view;
  const keys=new Set(owned(player).map(key));
  let removed=false;
  for(const group of [view.stars,view.locks,view.seen])for(const k of group){
   if(!keys.has(k)){group.delete(k);removed=true}
  }
  if(removed)persist(view);
  return view;
 }
 function protectedItem(player,slot,row){
  const a=player.story;
  if(a?.id==='veronTrade'&&a.count===2&&a.hatUid===row.uid)return true;
  if(player.gear?.firstPresets?.some(group=>group?.pieces?.some(piece=>piece?.uid===row.uid)))return true;
  const view=start(player,slot),k=key(row);
  return view.stars.has(k)||view.locks.has(k);
 }
 function marksFor(view,row){
  const k=key({itemId:row.itemId??ids[row.i],uid:row.uid});
  return {k,star:view.stars.has(k),lock:view.locks.has(k),fresh:!view.seen.has(k)};
 }
 function arrange(view,bag,objective,items){
  const query=(view.query||'').trim().toLocaleLowerCase('ko');
  const priority=new Set(Array.isArray(objective)?objective:objective?[objective]:[]);
  const rows=bag.map((r,index)=>({...r,index,...marksFor(view,r)})).filter(r=>
   (priority.has(r.uid)||view.filter==='all'||r[view.filter])&&
   (!query||priority.has(r.uid)||items?.[r.i]?.name?.toLocaleLowerCase('ko').includes(query)));
  const name=r=>items?.[r.i]?.name||'';
  const gradeOf=r=>r.grade??1,partOf=r=>r.part??r.i%7;
  const compare={
   auto:(a,b)=>Number(b.worn)-Number(a.worn)||Number(b.star)-Number(a.star)||Number(b.lock)-Number(a.lock)||gradeOf(b)-gradeOf(a)||
    (b.level||0)-(a.level||0)||(b.option?.rank||0)-(a.option?.rank||0)||partOf(a)-partOf(b)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   acquired:(a,b)=>a.index-b.index,
   name:(a,b)=>name(a).localeCompare(name(b),'ko')||a.index-b.index,
   part:(a,b)=>partOf(a)-partOf(b)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   grade:(a,b)=>gradeOf(b)-gradeOf(a)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   level:(a,b)=>(b.level??0)-(a.level??0)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   option:(a,b)=>(b.option?.rank??0)-(a.option?.rank??0)||name(a).localeCompare(name(b),'ko')||a.index-b.index
  };
  const order=compare[view.sort]||compare.acquired;
  if(view.sort==='acquired')return rows;
  return rows.sort((a,b)=>Number(priority.has(b.uid))-Number(priority.has(a.uid))||order(a,b));
 }
 function controls({view,bag,objective,items,capacity,usage,el,btn,pressed,list,active,refresh,searchable=false}){
  const rows=arrange(searchable?view:{...view,query:''},bag,objective,items),tiles=new Map();
  const filtered=view.filter!=='all';
  const header=el('div','lb-tools');
  header.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))e.stopPropagation();
  };
  const resetScroll=()=>refresh(true);
  const quick=el('div','lb-quick');
  for(const [value,label] of [['all','전체'],['star','★ 즐겨찾기'],['lock','잠금']]){
   const button=btn(label,()=>{
    if(!active())return;
    if(value==='all'){view.filter='all';view.selected=null;view.query=''}
    else view.filter=view.filter===value?'all':value;
    resetScroll();
   },'lb-tab');
   pressed(button,value==='all'?!filtered:view.filter===value);quick.append(button);
  }
  const find=el('div','lb-find'),search=el('input','lb-search'),sort=el('select','lb-sort');
  search.type='search';search.value=view.query;search.placeholder='장비 이름 검색';search.setAttribute('aria-label','장비 이름 검색');
  for(const [value,label] of [['auto','자동 정렬'],['acquired','획득순'],['name','이름순'],['part','부위순'],['grade','등급순'],['level','강화순'],['option','옵션순']]){
   const option=el('option','',label);option.value=value;sort.append(option);
  }
  sort.title='자동 정렬 · 착용 → 즐겨찾기 → 잠금 → 등급 → 강화 → 옵션 → 부위';
  sort.value=view.sort;sort.setAttribute('aria-label','장비 정렬');
  search.oninput=()=>{if(!active())return;view.query=search.value;view.selected=null;const cursor=search.value.length;refresh(true);
   const next=list.querySelector('.lb-search');next?.focus?.({preventScroll:true});next?.setSelectionRange?.(cursor,cursor)};
  sort.onchange=()=>{if(active()){view.sort=sort.value;view.selected=null;persist(view);refresh(true)}};
  find.append(search,sort);
  const summary=el('div','lb-count');
  const stored=usage?.stored??bag.filter(r=>r.stored).length;
  const used=usage?.used??(bag.length-stored);
  const left=capacity-used;
  if(left<=5){
   summary.classList.add('lb-low');
   quick.querySelector('button').textContent='전체 · '+(left<=0?'가득 참':left+'칸 남음');
  }
  summary.append(searchable?el('span','',filtered?'표시 '+rows.length+'개':'우클릭 · 장비 관리'):sort,
   el('strong','',(stored?'모험가 '+stored+'개 · ':'')+'가방 '+used+' / '+capacity));
  const edit=el('div','lb-edit'),name=el('strong','lb-selected'),option=el('div','lo-selected');
  name.setAttribute('aria-live','polite');
  edit.setAttribute('popover','manual');edit.hidden=true;
  function dismiss(){
   edit.hidePopover?.();edit.hidden=true;
   document.removeEventListener('pointerdown',outside,true);
   document.removeEventListener('keydown',escape,true);
  }
  edit.ontoggle=()=>{if(!edit.matches(':popover-open')&&!edit.hidden)dismiss()};
  function outside(e){if(!edit.contains(e.target))dismiss()}
  function escape(e){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismiss()}}
  function context(cell,row,e){
   e.preventDefault();e.stopPropagation();
   if(!cell.isConnected||!active(true))return;
   choose(row);
   cell.onmouseleave?.();
   edit.hidden=false;
   document.addEventListener('pointerdown',outside,true);
   document.addEventListener('keydown',escape,true);
   if(edit.showPopover&&!edit.matches(':popover-open'))edit.showPopover();
   const rect=cell.getBoundingClientRect();
   const x=e.clientX||rect.right,y=e.clientY||rect.top;
   edit.style.left=Math.max(5,Math.min(x,innerWidth-edit.offsetWidth-8))+'px';
   edit.style.top=Math.max(5,Math.min(y,innerHeight-edit.offsetHeight-8))+'px';
   favorite.focus({preventScroll:true});
  }
  let current=rows.find(r=>r.uid===view.selected)||rows.find(r=>Array.isArray(objective)?objective.includes(r.uid):r.uid===objective)||rows[0];
  function toggle(field){
   if(!active()||!current||!tiles.get(current.uid)?.isConnected)return;
   dismiss();
   const group=view[field];
   if(group.has(current.k))group.delete(current.k);else group.add(current.k);
   view.selected=current.uid;
   persist(view);refresh(false);
  }
  const favorite=btn('',()=>toggle('stars'),'lb-star');
  const lock=btn('',()=>toggle('locks'),'lb-lock');
  function choose(row){
   if(!row)return;
   const old=tiles.get(current?.uid);
   if(old)old.dataset.selected='false';
   current=row;view.selected=row.uid;
   const cell=tiles.get(row.uid);
   if(cell)cell.dataset.selected='true';
   const o=row.option;
   option.hidden=!o?.rank;
   option.dataset.rank=String(o?.rank??0);
   option.textContent=o?.rank?o.label+' 옵션 · '+o.text+(o.protected?' · 자동 판매 보호':''):'';
   const duplicate=bag.some(x=>(x.itemId??x.i)===(row.itemId??row.i)&&x.uid!==row.uid);
   name.textContent=(duplicate?(row.index+1)+'번 · ':'')+items[row.i].name+(row.level?' +'+row.level:'');
   favorite.textContent=row.star?'★ 해제':'☆ 즐겨찾기';
   lock.textContent=row.lock?'잠금 해제':'판매 잠금';
   pressed(favorite,row.star);pressed(lock,row.lock);
  }
  header.append(quick);if(searchable)header.append(find);header.append(summary);
  if(current){
   choose(current);edit.append(name,option,favorite,lock);header.append(edit);
  }else header.append(el('small','lb-empty','조건에 맞는 장비가 없어요. 전체를 눌러 다시 보세요.'));
  if(!view.local)header.append(el('small','lb-warning','이 기기에서 설정을 저장할 수 없어 현재 실행 중에만 표시가 유지돼요.'));
  list.append(header);
  function decorate(cell,row){
   cell.oncontextmenu=e=>{if(!e.pointerType||e.pointerType==='mouse')context(cell,row,e);else e.preventDefault()};
   cell.manage=e=>context(cell,row,e);
   const keydown=cell.onkeydown;
   cell.onkeydown=e=>{
    if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')return context(cell,row,e);
    keydown?.(e);
   };
   tiles.set(row.uid,cell);cell.dataset.selected=String(current===row);
   const badges=[],icon=cell.querySelector('.ll-icon')||cell;
   // Use the equipment grade shared by the tooltip and sort, independent of stat rolls.
   const rank=row.grade??1;
   cell.dataset.quality=String(rank);
   cell.dataset.rimRank=String(rank);
   cell.style.setProperty('--rim',window.LeafEquipment.gradeColors[rank-1]??'#fff');
   if(row.star){icon.append(el('span','lb-fav','★'));badges.push('즐겨찾기')}
   if(row.lock){icon.append(el('i','lb-padlock'));badges.push('판매 잠금')}
   if(row.fresh){
    icon.append(el('span','lb-new','NEW'));badges.push('신규');
    cell.readBadge=()=>{
     if(!active()||!row.fresh)return;
     row.fresh=false;view.seen.add(row.k);persist(view);
     icon.querySelector('.lb-new')?.remove();
     cell.setAttribute('aria-label',(cell.getAttribute('aria-label')||'').replace(' · 신규',''));
    };
   }
   return badges.join(' · ');
  }
  return {rows,filtered,filtering:filtered||!!(searchable&&view.query.trim()),choose,decorate};
 }

 function workshopOrder(player,slot,rows){
  const view=start(player,slot),api=window.LeafFirstJob;
  if(view.sort==='acquired')return rows;
  const catalog=rows.map(r=>api.get(r.itemId)),parts=Object.keys(window.LeafFirstJobGearData.slots);
  const bag=rows.map((r,i)=>({i,uid:r.uid,itemId:r.itemId,level:r.enhance,worn:api.equipped(player,r),
   part:parts.indexOf(catalog[i].slot),grade:window.LeafEquipment.gradeOf(r),option:window.LeafOptions.describe(r.options)}));
  return arrange({...view,query:'',filter:'all'},bag,null,catalog).map(r=>rows[r.i]);
 }

 // All sale decisions use the original inventory, including copies hidden by a filter.
 function quoteSale(player,slot,price,first=false){
  const g=player.gear,story=player.story,api=window.LeafFirstJob;
  if(!Array.isArray(g?.inventory)||!Number.isSafeInteger(player.coins)||player.coins<0)return null;
  const reserved=new Set([...Object.values(g.equipped||{}),...Object.values(g.firstEquipped||{}),window.LeafEquipment.lessonKnifeUid(story)]);
  if(story?.forgeBladeUid)reserved.add(story.forgeBladeUid);
  if(story?.id==='gear')for(const uid of story.blades||[])reserved.add(uid);
  for(const uid of story?.saleIds||[])reserved.add(uid);
  for(const entry of g.firstPresets||[])for(const piece of entry?.pieces||[])if(piece)reserved.add(piece.uid);
  const groups=new Map(),seen=new Set(),offers=[];
  for(const r of g.inventory){
   if(!r||typeof r.uid!=='string'||!r.uid.trim()||seen.has(r.uid))return null;
   seen.add(r.uid);
   if(r.pending)continue;
   if(!groups.has(r.itemId))groups.set(r.itemId,[]);
   groups.get(r.itemId).push(r);
  }
  for(const [id,group] of groups){
   const item=first?api.get(id):null;
   if(first?(!item||item.chapter||item.job&&item.job!==player.job):!ids.includes(id))continue;
   const amount=price(id);
   if(!Number.isSafeInteger(amount)||amount<=0)continue;
   const safe=group.filter(r=>!(window.LeafEquipment.intrinsic(r)?.rank>1)&&!reserved.has(r.uid)&&!protectedItem(player,slot,r)&&(r.enhance??0)===0&&
    (r.options===undefined||Array.isArray(r.options)&&(!r.options.length||window.LeafOptions?.describe(r.options).protected===false)));
   const variants=new Set(),retained=new Set();
   if(group.length!==safe.length){
    const eligible=new Set(safe);
    for(const row of group)if(!eligible.has(row))retained.add(window.LeafEquipment.intrinsic(row)?.value);
   }
   for(const r of safe){
    const rank=window.LeafEquipment.gradeOf(r),base=window.LeafEquipment.intrinsic(r);
    const variant=JSON.stringify([base?.value,r.options||[]]),option=r.options?.length?window.LeafOptions.describe(r.options).text:'';
    const spare=variants.has(variant)||(!option&&retained.has(base?.value));
    offers.push({id,uid:r.uid,amount,rank,owned:group.length,variant,option,spare,stat:base?.text});
    variants.add(variant);
   }
  }
  return offers.length?{coins:player.coins,offers}:null;
 }
 function settleSale(model,price,first,ticket,selection,commit=apply=>apply()){
  const {p:player,slot}=model;
  if(!ticket||!Array.isArray(selection)||!selection.length)return false;
  const fresh=quoteSale(player,slot,price,first);
  if(!fresh||JSON.stringify(ticket)!==JSON.stringify(fresh))return false;
  const wanted=new Set(selection),chosen=fresh.offers.filter(r=>wanted.has(r.uid));
  if(chosen.length!==selection.length)return false;
  const total=chosen.reduce((sum,r)=>sum+r.amount,0);
  if(!Number.isSafeInteger(player.coins+total))return false;
  const rows=player.gear.inventory.filter(r=>wanted.has(r.uid));
  // The smith saves the removal and any waiting drops before issuing receipts.
  if(!commit(()=>{
   if(!model.discardBatch(rows))return false;
   player.coins+=total;
   return true;
  }))return false;
  const prices=new Map(chosen.map(r=>[r.uid,r.amount]));
  for(const row of rows)window.LeafBuyback?.record(player,'gear',row.itemId,1,prices.get(row.uid),row);
  window.LeafGearFeedback?.trade?.('sell',total);
  return true;
 }
 function sellButton({player,slot,shop,host,current,items,btn,done,first=false}){
  if(!host.batchSale)return null;
  const price=id=>host.price('sell',shop,id);
  const initial=quoteSale(player,slot,price,first);
  if(!initial)return null;
  const carried=shop==='adventurer',title=carried?'모험가 장비 판매':'장비 일괄 판매';
  const name=r=>carried?window.LeafFirstJob.piece(r.id).name:first?window.LeafFirstJob.get(r.id).name:items[ids.indexOf(r.id)].name;
  const grade=r=>window.LeafEquipment.gradeNames[r.rank-1];
  const selected=new Set();
  let busy=false;
  function open(){
   if(busy||!current()||!trigger.isConnected)return;
   const ticket=quoteSale(player,slot,price,first);
   if(!ticket)return done('판매할 수 있는 장비가 없어요.');
   const {offers,coins}=ticket,spares=offers.filter(r=>r.spare);
   busy=true;selected.clear();
   const el=(tag,cls,text)=>{
    const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;
   };
   const dialog=el('dialog','lb-sale'),list=el('div','lb-sale-list'),tools=el('div','lb-sale-tools');
   const heading=el('strong','lb-sale-head'),note=el('small','lb-sale-note'),sum=el('strong','lb-sale-sum');
   const actions=el('div','lb-sale-tools');
   dialog.setAttribute('aria-label',title);sum.setAttribute('role','status');
   dialog.append(heading,note,tools,list,sum,actions);
   function close(){
    if(!busy)return;
    busy=false;dialog.close();dialog.remove();
   }
   dialog.oncancel=e=>{e.preventDefault();e.stopPropagation?.();close()};
   dialog.onkeydown=e=>e.stopPropagation();
   const button=(title,fn,cls='')=>{
    const n=el('button',cls,title);n.type='button';
    n.onclick=e=>{if(!n.disabled&&n.isConnected&&dialog.open&&busy&&!(cls==='lb-sale-ok'&&e?.detail>1))fn()};return n;
   };
   function render(review=false){
    const offset=list.scrollTop;
    const chosen=offers.filter(r=>selected.has(r.uid)),total=chosen.reduce((s,r)=>s+r.amount,0);
    const counts=new Map();
    for(const r of chosen)counts.set(r.id,(counts.get(r.id)||0)+1);
    const last=chosen.some(r=>counts.get(r.id)===r.owned);
    heading.textContent=review?'판매 내역 확인':title;
    note.textContent=review?(last?'마지막 한 개까지 판매하는 품목이 있어요. 목록을 확인해 주세요.':'판매한 장비는 가방에서 사라져요.'):
     '착용·강화·희귀 이상 옵션·잠금·즐겨찾기·퀘스트·프리셋·보스 고유 장비는 제외해요. 빠른 선택은 종류별로 한 개 이상 남기며 서로 다른 일반 옵션도 보관해요.';
    if(review&&window.LeafBuyback)note.textContent+=' 재구매는 상점을 닫기 전까지만 가능하며 수수료가 10% 붙어요.';
    tools.replaceChildren();list.replaceChildren();actions.replaceChildren();
    if(!review){
     const pick=rows=>{selected.clear();for(const r of rows)selected.add(r.uid);render()};
     const duplicates=button('중복만 선택 · '+spares.length,()=>pick(spares));
     duplicates.disabled=!spares.length;tools.append(duplicates);
     for(const rank of [...new Set(spares.map(r=>r.rank))].sort()){
      const group=spares.filter(r=>r.rank===rank);
      tools.append(button(grade(group[0])+' 중복 '+group.length,()=>pick(group)));
     }
     tools.append(button('선택 초기화',()=>pick([])));
    }
    for(const [i,r] of offers.entries()){
     if(review&&!selected.has(r.uid))continue;
     const warn=review?counts.get(r.id)===r.owned:!r.spare;
     const line=button('',()=>{if(!selected.delete(r.uid))selected.add(r.uid);render()},'lb-sale-row');
     line.disabled=review;line.setAttribute('aria-pressed',String(selected.has(r.uid)));
     line.append(el('span','',(selected.has(r.uid)?'✓ ':'')+(i+1)+'. '+name(r)+(carried&&r.stat?' · '+r.stat:'')+(r.option?' · '+r.option:'')+(warn?' · '+(review?'전량':'보관 추천'):'')),
      el('b','','+'+r.amount+' 코인'));
     list.append(line);
    }
    list.scrollTop=review?0:offset;
    sum.textContent=chosen.length+'개 · +'+total+' 코인　'+coins+' → '+(coins+total);
    actions.append(button('취소',close));
    if(review)actions.append(button('다시 선택',()=>render()));
    const next=button(review?'일괄 판매 확정':'판매 검토',()=>{
     if(!review)return render(true);
     close();
     if(!current()||!trigger.isConnected)return;
     const ok=host.batchSale(shop,ticket,chosen.map(r=>r.uid));
     done(ok?(carried?'모험가 장비 '+chosen.length+'개 판매 · +'+total+' 코인':''):host.saleError||'가방이나 가격이 바뀌어 판매하지 않았어요. 다시 확인하세요.');
    },'lb-sale-ok');
    next.disabled=!chosen.length||!Number.isSafeInteger(coins+total);
    actions.append(next);
   }
   (trigger.closest('dialog[open]')||document.body).append(dialog);
   render();dialog.showModal();
  }
  const trigger=btn(carried?title+' · '+initial.offers.length+'개':'일괄 판매',open,'ll-button lb-bulk');
  return trigger;
 }
 return Object.freeze({start,sync,reset,arrange,protectedItem,controls,sellButton,workshopOrder,settleSale});
})();
