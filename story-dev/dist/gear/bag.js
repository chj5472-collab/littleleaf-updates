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
  const view=start(player,slot),k=key(row);
  return view.stars.has(k)||view.locks.has(k);
 }
 function marksFor(view,row){
  const k=key({itemId:row.itemId??ids[row.i],uid:row.uid});
  return {k,star:view.stars.has(k),lock:view.locks.has(k),fresh:!view.seen.has(k)};
 }
 function arrange(view,bag,objective,items){
  const query=(view.query||'').trim().toLocaleLowerCase('ko');
  const rows=bag.map((r,index)=>({...r,index,...marksFor(view,r)})).filter(r=>
   (r.uid===objective||view.filter==='all'||r[view.filter])&&
   (!query||r.uid===objective||items?.[r.i]?.name?.toLocaleLowerCase('ko').includes(query)));
  const name=r=>items?.[r.i]?.name||'';
  const gradeOf=r=>r.grade??Math.floor(r.i/7)+1,partOf=r=>r.part??r.i%7;
  const compare={
   auto:(a,b)=>Number(b.worn)-Number(a.worn)||Number(b.star)-Number(a.star)||gradeOf(b)-gradeOf(a)||
    partOf(a)-partOf(b)||(b.level||0)-(a.level||0)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   acquired:(a,b)=>a.index-b.index,
   name:(a,b)=>name(a).localeCompare(name(b),'ko')||a.index-b.index,
   part:(a,b)=>partOf(a)-partOf(b)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   grade:(a,b)=>gradeOf(b)-gradeOf(a)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   level:(a,b)=>(b.level??0)-(a.level??0)||name(a).localeCompare(name(b),'ko')||a.index-b.index,
   option:(a,b)=>(b.option?.rank??0)-(a.option?.rank??0)||name(a).localeCompare(name(b),'ko')||a.index-b.index
  };
  return rows.sort(compare[view.sort]||compare.acquired);
 }
 function controls({view,bag,objective,items,capacity,el,btn,pressed,list,active,refresh,searchable=false}){
  const rows=arrange(searchable?view:{...view,query:'',sort:'acquired'},bag,objective,items),tiles=new Map();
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
  sort.value=view.sort;sort.setAttribute('aria-label','장비 정렬');
  search.oninput=()=>{if(!active())return;view.query=search.value;view.selected=null;const cursor=search.value.length;refresh(true);
   const next=list.querySelector('.lb-search');next?.focus?.({preventScroll:true});next?.setSelectionRange?.(cursor,cursor)};
  sort.onchange=()=>{if(active()){view.sort=sort.value;view.selected=null;persist(view);refresh(true)}};
  find.append(search,sort);
  const summary=el('div','lb-count');
  const left=capacity-bag.length;
  if(left<=5){
   summary.classList.add('lb-low');
   quick.querySelector('button').textContent='전체 · '+(left<=0?'가득 참':left+'칸 남음');
  }
  summary.append(el('span','',filtered?'표시 '+rows.length+'개':'우클릭 · 장비 관리'),
   el('strong','','가방 '+bag.length+' / '+capacity));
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
   if(!active())return;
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
  let current=rows.find(r=>r.uid===view.selected)||rows.find(r=>r.uid===objective)||rows[0];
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
   cell.dataset.quality=String(row.grade??Math.floor(row.i/7)+1);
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
   if(row.option?.rank){
    cell.dataset.rank=String(row.option.rank);
    const mark=el('span','lo-gem','◆');mark.setAttribute('aria-hidden','true');icon.append(mark);
   }
   return badges.join(' · ');
  }
  return {rows,filtered,filtering:filtered||!!(searchable&&view.query.trim()),choose,decorate};
 }

 // Reuse only the bound counter's existing prices and character transactions.
 // Build the plan over the full owned bag, independently of filters or sort order.
 function plan(player,slot,shop,host){
  const rows=owned(player),worn=new Set(Object.values(player.gear?.equipped||{}));
  const buckets=new Map(),uids=new Set(),offers=[];
  if(!Number.isSafeInteger(player.coins)||player.coins<0)return null;
  for(const row of rows){
   if(!row.uid.trim()||uids.has(row.uid))return null;
   uids.add(row.uid);
   if(!buckets.has(row.itemId))buckets.set(row.itemId,[]);
   buckets.get(row.itemId).push(row);
  }
  let total=0;
  for(const [itemId,group] of buckets){
   if(group.length<2)continue;
   const candidates=group.filter(r=>!worn.has(r.uid)&&r.uid!==player.story?.knifeUid&&
    !protectedItem(player,slot,r)&&(r.enhance??0)===0&&
    (r.options==null||Array.isArray(r.options)&&r.options.length===0));
   // When no copy is protected, keep the earliest acquisition.
   if(candidates.length===group.length)candidates.shift();
   if(!candidates.length)continue;
   const amount=host.price('sell',shop,itemId);
   if(!Number.isSafeInteger(amount)||amount<=0)return null;
   const copies=candidates.map(r=>r.uid);
   offers.push({itemId,uids:copies,amount});total+=amount*copies.length;
  }
  if(!offers.length||!Number.isSafeInteger(player.coins+total))return null;
  return {shop,coins:player.coins,total,offers,count:offers.reduce((n,r)=>n+r.uids.length,0)};
 }
 function sellButton({player,slot,shop,host,current,items,btn,done}){
  const ticket=plan(player,slot,shop,host);
  if(!ticket)return null;
  let busy=false;
  const run=()=>{
   if(busy||!current())return;
   busy=true;
   const {offers,count,total,coins}=ticket;
   const lines=offers.map(r=>items[ids.indexOf(r.itemId)].name+' × '+r.uids.length+'　+'+r.amount*r.uids.length+' 코인');
   const message=['중복 장비 '+count+'개를 판매할까요?',...lines,'',
    '품목별로 최소 1개를 남겨요. 착용·강화·옵션·퀘스트 장비와 즐겨찾기·잠금 장비는 제외해요.',
    '합계 +'+total+' 코인　('+coins+' → '+(coins+total)+')'].join('\n');
   if(!window.confirm(message)){busy=false;return}
   if(!current())return;
   if(JSON.stringify(plan(player,slot,shop,host))!==JSON.stringify(ticket)){
    done('가방이나 가격이 바뀌어 판매하지 않았어요. 다시 확인하세요.');return;
   }
   let sold=0,paid=0;
   for(const offer of offers)for(const uid of offer.uids){
    if(!current()||!host.perform('sell',{shop,uid,quoted:offer.amount})){
     done('판매 중단 · '+sold+'개 판매 · +'+paid+' 코인');return;
    }
    sold++;paid+=offer.amount;
   }
   done('중복 장비 '+sold+'개 판매 · +'+paid+' 코인');
  };
  return btn('중복 판매 · '+ticket.count+'개',run,'ll-button lb-bulk');
 }
 return Object.freeze({start,sync,reset,arrange,protectedItem,controls,sellButton});
})();
