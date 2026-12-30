'use strict';
// Render only inside the currently bound NPC counter. No independent wallet.
window.LeafMarket=({root,visit,shop,host,supply,el,btn,glyph,ids,items,grades,info,read,organizer,capacity,pressed,current,redraw})=>{
 const {player,slot}=visit,{bag,coins}=read(player);
 const combined=!!visit.expedition;
 const usage=(!supply||combined)&&window.LeafFirstJob?.eligible(player)?window.LeafEquipment.bagUsage(player):null;
 const box=el('section','lm-market'),counter=el('section','lm-counter'),inventory=el('section','lm-inventory');
 const stock=el('div','lm-stock'),drop=el('section','lm-cart'),grid=el('div','lm-grid ll-bag');
 const heading=el('div','lm-heading'),tabs=el('div','ll-controls');
 root.append(box);box.append(counter,inventory);
 const active=()=>current()&&box.isConnected&&root.contains(box);
 const mode=visit.mode??='구매';
 const lesson=visit.lesson&&!supply&&shop==='duncan'&&player.story?.id==='veronTrade'&&player.story.status==='active';
 const selling=lesson&&player.story.count===0,buying=lesson&&player.story.count===1;
 const pants=selling?player.story.saleIds||[]:[];
 const mana=supply&&shop==='mia'&&player.story?.id==='miaMana'&&player.story.status==='active'&&!player.story.count;
 visit.tradeStep=null;
 const cart=supply?(visit.supplyCart??=[]):(visit.cart??=[]);
 // Service tabs can change, sell or dismantle a staged copy. Reconcile
 // the visible cart on return, leaving the real checkout guards in place.
 if(combined&&cart.length){
  for(let i=cart.length-1;i>=0;i--){
   const e=cart[i];
   if(e.kind!=='sell')continue;
   const row=bag.find(r=>r.uid===e.uid);
   if(row&&!row.worn&&player.gear.inventory.includes(e.source)&&
      e.signature===JSON.stringify([e.source.options,e.source.enhance])&&
      !organizer.protectedItem(player,slot,e.source))continue;
   cart.splice(i,1);
   visit.feedback='상태가 바뀐 장비를 판매 목록에서 뺐어요.';
  }
 }
 const pending=pants.filter(uid=>!cart.some(e=>e.kind==='sell'&&e.uid===uid));
 const bagTab=supply&&!combined?'소비':visit.bagTab;
 const nav=el('div','lm-heading lm-nav');
 nav.append(el('strong','','상점 상품'));counter.append(nav);
 for(const name of ['구매','판매','재구매']){
  const tab=btn(name,()=>{
   if(!active()||mode===name)return;
   visit.mode=name;visit.stockScroll=0;visit.feedback='';redraw();
  },'ll-button lm-tab');
  pressed(tab,mode===name);nav.append(tab);
  if(selling&&mode!=='판매'&&name==='판매')visit.tradeStep={node:tab,label:'판매 탭을 눌러 보세요'};
  if((buying||mana)&&mode!=='구매'&&name==='구매')visit.tradeStep={node:tab,label:'구매 탭을 눌러 보세요'};
 }
 const notice=el('div','lm-notice',visit.feedback||'');
 notice.setAttribute('role','status');
 if(mode==='구매')counter.append(stock);
 else if(mode==='재구매'){
  const list=el('div','lm-history');counter.append(list);
  window.LeafBuyback?.draw(list,()=>active()&&visit.mode==='재구매',msg=>update(msg),visit.feedback,r=>combined||(supply?r.kind==='supply':r.kind!=='supply'),
   (cell,r)=>{
    if(r.kind!=='gear'||!r.row||!ids.includes(r.id))return;
    info.attach(cell,active,()=>({...info.receipt(player,r.row),help:coins<r.cost?'코인 부족':'클릭하여 재구매'}));
   });
 }else{
  counter.append(drop);
  let total=0;
  for(const entry of cart){
   total+=entry.quoted*entry.quantity;
   const cell=btn('',()=>{
    if(!active())return;
    cart.splice(cart.indexOf(entry),1);update('');
   },'ll-cell lm-staged');
   cell.setAttribute('aria-label',entry.name+' · 판매 목록에서 빼기');
   cell.append(entry.row?glyph(entry.row.i):entry.kind==='supply'?supply.icon(entry.itemId):entry.kind==='potion'?gearIcon('potion'):
    window.LeafMaterials?.get(entry.itemId)?LeafMaterials.icon(entry.itemId):el('b','','◆'));
   if(entry.quantity>1)cell.append(el('small','',String(entry.quantity)));
   drop.append(cell);
   if(entry.row)info.attach(cell,active,()=>({...info.gear(player,slot,entry.row.i,entry.uid),help:'클릭하여 빼기'}));
   else info.attach(cell,active,()=>({title:entry.name,tag:'판매',meta:entry.quoted*entry.quantity+' 코인',help:'클릭하여 빼기'}));
  }
  for(let i=cart.length;i<capacity;i++)drop.append(el('i','lm-free'));
  const foot=el('div','lm-payment');
  const sell=btn('판매',()=>{
   if(!active()||!cart.length)return;
   const protectedRows=cart.filter(e=>e.source&&window.LeafOptions?.protectedGear(e.source));
   function finish(){
    if(!active())return;
    const ok=host.checkout(shop,cart);
    cart.length=0;
    update(ok?'':'판매 목록이 바뀌었어요. 다시 담아 주세요.');
   }
   if(!protectedRows.length)return finish();
   info.hide();
   const snapshot=cart.map(e=>({...e}));
   const unchanged=()=>active()&&cart.length===snapshot.length&&snapshot.every((e,i)=>{
    const now=cart[i];
    return ['kind','uid','itemId','quantity','quoted','signature','source'].every(k=>e[k]===now[k])&&
     (!e.source||e.signature===JSON.stringify([e.source.options,e.source.enhance]));
   });
   const rows=protectedRows.map(e=>({
    ...e,index:e.row.i,art:window.LeafFirstJob?.offer?.(e.itemId)?()=>glyph(e.row.i):undefined
   }));
   return LeafOptions.confirmSale(box,rows,player,total,cart.reduce((n,e)=>n+e.quantity,0),unchanged,finish);
  },'ll-button ll-main lm-checkout');
  sell.disabled=!cart.length;
  if(selling&&pants.length&&!pending.length)visit.tradeStep={node:sell,label:'판매를 눌러 바지를 파세요'};
  const proceeds=el('div','lm-proceeds');
  proceeds.setAttribute('role','status');
  proceeds.append(el('span','','판매 예상액'),el('strong','',total.toLocaleString('ko-KR')+' 코인'));
  foot.append(proceeds,sell);
  counter.append(foot);
 }
 if(visit.feedback&&mode!=='재구매')counter.append(notice);
 heading.append(el('strong','','내 인벤토리'),el('span','lm-wallet','보유 '+coins.toLocaleString('ko-KR')+' 코인'));
 inventory.append(heading,tabs);
 if(selling)inventory.append(el('div','lm-help',
  '표시된 바지 한 벌을 판매 탭에 담고 판매를 누르세요.'));

 if(buying)inventory.append(el('div','lm-help','구매 탭 → 밀짚모자 → 구매하기'));
 if(lesson&&player.story.count===2)inventory.append(el('div','lm-help','상점을 닫고 인벤토리에서 방금 산 밀짚모자를 더블 클릭하세요.'));
 function update(message,reset=false){
  if(!active())return;
  if(mode==='구매')visit.stockScroll=stock.scrollTop;
  visit.bagScroll=reset?0:grid.scrollTop;
  visit.feedback=message;redraw();
 }
 // Keep other specializations collectible. A level requirement alone is
 // misleading when promotion permanently limits the usable weapon kit.
 function restrictedWeapon(item){
  const api=window.LeafFirstJob;
  if(item?.slot!=='weapon'||item.job!==player.job||!api?.kitFor?.(player)||api.usable(player,item))return '';
  const kit=api.get(item.id,player)?.kit;
  if(!kit||kit===api.kitFor(player))return '';
  const jobs=typeof JOBS==='undefined'?null:JOBS[player.job]?.advancements;
  const role=Object.keys(jobs||{}).find(secondJob=>api.kitFor({job:player.job,secondJob})===kit);
  return (jobs?.[role]?.name||'다른 2차 직업')+' 계열 무기 · 착용 불가';
 }
 function askTrade(name,price,icon,commit,{guide=false,offer=null,note='',repair=false}={}){
  if(!active()||box.querySelector('.lm-quantity'))return;
  info.hide();
  const verb=repair?'수리':'구매',balance=player.coins;
  const dialog=el('dialog','lm-quantity lm-trade'),actions=el('div','lm-choice');
  dialog.setAttribute('aria-label',name+' '+verb+' 확인');
  const format=n=>n.toLocaleString('ko-KR')+' 코인';
  let closed=false;
  function finish(ok){
   if(closed||!dialog.open)return;
   closed=true;dialog.close();dialog.remove();
   if(!ok||!active())return;
   if(player.coins!==balance)return update('보유 코인이 바뀌었어요. 다시 확인해 주세요.');
   commit();
  }
  const yes=btn(verb+'하기',()=>finish(true),'ll-button ll-main lm-confirm');
  actions.append(yes,btn('취소',()=>finish(false)));
  if(guide)confirmHand(actions);
  const item=el('div','lm-product');
  item.append(icon,el('strong','',name));
  dialog.append(el('strong','lm-heading',verb+' 확인'),item,
   el('div','lm-total',(repair&&!price?'무료로 ':format(price)+'에 ')+verb+'할까요?'),
   el('div','lm-after','보유 '+format(balance)+' → '+verb+' 후 '+format(balance-price)),actions);
  if(offer){
   const api=window.LeafFirstJob,item=offer.item;
   const job={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'}[item.job];
   const warning=restrictedWeapon(item);
   if(warning){
    const note=el('strong','lm-after lm-kit-warning',warning);
    note.style.cssText='display:block;color:#8c2715;font-size:15px';
    dialog.insertBefore(note,actions);
   }
   const requirement=warning?'수집용으로 구매 가능':api.usable(player,item)?'착용 가능':api.wearable(item)&&item.job===player.job?
    job+' Lv.'+api.plan(item).level+' 이상':'현재 착용 불가';
   dialog.insertBefore(el('div','lm-after',requirement+' · 판매가 '+offer.sell+' 코인'),actions);
  }
  if(note)dialog.insertBefore(el('div','lm-after lm-tool-note',note),actions);
  dialog.oncancel=e=>{e.preventDefault();finish(false)};
  dialog.onclick=e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finish(false);
  };
  dialog.onkeydown=e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault()};
  box.append(dialog);dialog.showModal();yes.focus();
 }
 for(const tab of (combined?['장비','소비','기타']:supply?['소비']:window.LeafSupplyUI?['장비','기타']:['장비','소비','기타'])){
  const button=btn(tab,()=>{if(active()){if(combined||!supply)visit.bagTab=tab;update('',true)}});
  pressed(button,bagTab===tab);tabs.append(button);
  if(selling&&mode==='판매'&&pending.length&&bagTab!==tab&&tab==='장비')
   visit.tradeStep={node:button,label:'장비 탭을 열어 보세요'};
 }
 function addProduct(cell,icon,name,quoted,warning=''){
  const amount=el('b','lm-price',quoted.toLocaleString('ko-KR')+' 코인');
  amount.dataset.short=String(coins<quoted);
  const label=window.LeafMarket.itemName(name);
  if(warning){
   const note=el('span','lm-kit-warning','착용 불가 · 수집용');
   note.style.cssText='display:block;color:#8c2715;font-size:12px;line-height:1.25;white-space:normal;word-break:keep-all';
   label.append(note);
  }
  cell.setAttribute('aria-label',name+' · '+amount.textContent+(warning?' · '+warning+' · 수집용':''));
  cell.append(icon,label,amount);
  stock.append(cell);
 }
 // Tools live in their own permanent slots. Show their effects without
 // putting a sellable copy in the bag or reserving a gear inventory cell.
 if(visit.toolKind){
  const kind=visit.toolKind,life=window.LeafLife,rank=life.tool(kind),catalog=life.tools(kind);
  const worn=catalog.find(t=>t.tier===rank);
  function icon(t){
   const image=el('img','lm-tool-icon');
   image.alt='';image.draggable=false;image.src=t.icon;return image;
  }
  const slot=el('div','lm-tool-slot');
  if(worn){
   const info=el('div','lm-tool-info');
   info.append(el('span','','장착 중 · '+rank+'단계'),el('strong','',worn.name));
   slot.append(icon(worn),info);
   const condition=life.condition?.(kind);
   if(condition&&life.repair){
    const {left,max,cost}=condition,full=left===max;
    const durability=el('span','lm-tool-condition','내구도 '+left+' / '+max);
    durability.dataset.low=String(left*4<=max);
    info.append(durability);
    const amount=cost?cost.toLocaleString('ko-KR')+' 코인':'무료';
    const valid=()=>{
     const now=life.condition(kind);
     return now&&life.tool(kind)===rank&&now.left===left&&now.max===max&&now.cost===cost;
    };
    const changed='도구 상태가 바뀌었어요. 다시 확인해 주세요.';
    const repair=btn(full?'수리 완료':'수리 · '+amount,e=>{
     if(!active()||e?.detail>1||full)return;
     if(!valid())return update(changed);
     if(player.coins<cost)return update('수리할 코인이 부족해요.');
     askTrade(worn.name,cost,icon(worn),()=>{
      if(!valid())return update(changed);
      const result=life.repair(kind);
      if(!result?.ok)return update(result?.reason||'도구를 수리할 수 없어요.');
      window.LeafGearFeedback?.trade?.('buy');
      update(worn.name+' 수리 완료 · '+(cost?'−':'')+amount);
     },{repair:true,note:'내구도 '+left+' / '+max+' → '+max+' / '+max});
    },'ll-button lm-repair');
    repair.disabled=full;
    repair.dataset.short=String(player.coins<cost);
    slot.append(repair);
   }
  }
  else slot.append(el('strong','','초급 의뢰를 마치고 첫 도구를 받으세요.'));
  inventory.insertBefore(slot,tabs);
  if(mode==='구매'){
   for(const entry of catalog){
    const {tier,name,price,level,detail,max,perWear}=entry;
    if(![2,3].includes(tier)||!Number.isSafeInteger(price)||price<1)continue;
    const upkeep=max&&perWear!=null?'내구도 '+max+' · 1당 수리비 '+perWear+'코인':'';
    const status=()=>rank===tier?'장착 중':rank>tier?'상위 도구 장착 중':!rank?'초급 의뢰 필요':
     player.level<level?'Lv.'+level+'부터 구매 가능':player.coins<price?'코인 부족':'';
    const cell=btn('',e=>{
     if(!active()||e?.detail>1)return;
     const reason=status();
     if(reason)return update(reason);
     askTrade(name,price,icon(entry),()=>{
      const current=life.tools(kind).find(t=>t.tier===tier);
      if(!current||life.tool(kind)!==rank||current.price!==price||current.level!==level||
         current.name!==name||current.detail!==detail||current.max!==max||current.perWear!==perWear||status())
       return update('도구 정보를 다시 확인해 주세요.');
      const result=life.buyTool(kind,tier);
      if(!result?.ok)return update(result?.reason||'구매할 수 없어요. 도구 정보를 다시 확인해 주세요.');
      window.LeafGearFeedback?.trade?.('buy');
      update(name+' 장착 완료 · −'+price.toLocaleString('ko-KR')+' 코인');
     },{note:rank+'단계 → '+tier+'단계 · 새 도구를 바로 장착해요.'+
       (kind==='explore'?' 이미 조사한 길돌은 다시 보상을 주지 않아요.':'')});
    },'ll-cell lm-buy lm-tool');
    addProduct(cell,icon(entry),name,price);
    const reason=status();
    cell.dataset.tier=String(tier);
    cell.dataset.worn=String(rank===tier);
    cell.setAttribute('aria-disabled',String(!!reason));
    const line=tier+'단계 · '+(player.level<level&&rank&&rank<tier?'':'Lv.'+level+' · ')+(reason||'구매 가능');
    cell.append(el('span','lm-tool-level',line),el('span','lm-tool-detail',detail));
    if(upkeep)cell.append(el('span','lm-tool-terms',upkeep));
    cell.setAttribute('aria-label',name+' · '+price.toLocaleString('ko-KR')+' 코인 · '+line+' · '+detail+(upkeep?' · '+upkeep:''));
    info.attach(cell,active,()=>({title:name,tag:'생활 도구 · '+tier+'단계',detail,icon:()=>icon(entry),
     meta:worn?'현재 장착 · '+worn.name:'첫 도구는 초급 의뢰 보상이에요.',help:reason||'구매 시 자동 장착'}));
   }
   const note=el('div','lm-tool-rule');
   if(worn?.detail)note.append(el('strong','','지금 쓰는 도구 · '+worn.name),el('span','',worn.detail));
   note.append(el('span','','구매 즉시 장착돼요. 장비 가방은 차지하지 않아요. 도구는 팔거나 낮은 단계로 바꿀 수 없어요.'));
   stock.append(note);
  }
 }
 if(mode==='구매'&&supply)for(const itemId of supply.stock){
  const item=supply.catalog[itemId],quoted=host.price('buy',shop,itemId);
  if(!item||!quoted)continue;
  const owned=supply.count(itemId),name=item.name;
  const cell=btn('',e=>{
   if(!active()||e?.detail>1)return;
   if(player.coins<quoted)return update('코인이 부족해요.');
   const max=Math.min(item.maxStack-owned,Math.floor(player.coins/quoted));
   if(max<1)return update('최대 보유 수량이에요.');
   askQuantity(name,max,quoted,n=>{
    const ok=host.perform('buy',{shop,itemId,quoted,quantity:n,count:owned});
    update(ok?name+' 구매 완료 · −'+quoted*n+' 코인':'보유 코인과 수량을 다시 확인해 주세요.');
   },true,owned,mana&&itemId==='mp_potion',combined&&item.group==='potion');
  },'ll-cell lm-buy');
  addProduct(cell,supply.icon(itemId),name,quoted);
  if(mana&&itemId==='mp_potion'){
   cell.classList.add('ll-objective');
   visit.tradeStep={node:cell,label:'마나 물약을 한 병 구매하세요',scroll:stock};
  }
  info.attach(cell,active,()=>({title:name,tag:'소비',detail:supply.effect(itemId),meta:'보유 '+owned+'개',icon:()=>supply.icon(itemId),help:coins<quoted?'코인 부족':'클릭하여 구매'}));
 }
 if(mode==='구매'&&!supply&&!visit.toolKind)for(let i=0;i<ids.length;i++){
  // Keep the original catalog index for the icon, grade and comparison.
  if(!window.LeafFirstJob?.offer?.(ids[i])&&(shop==='windhaven_weapon'||shop==='windhaven_armor')){
   const weapon=window.LeafEquipment.slots[i%window.LeafEquipment.slots.length]==='blade';
   if(weapon!==(shop==='windhaven_weapon'))continue;
  }
  const itemId=ids[i],quoted=host.price('buy',shop,itemId);
  if(!quoted)continue;
  const name=items[i].name,cell=btn('',e=>{
   if(!active()||e?.detail>1)return;
   if(player.coins<quoted)return update('코인이 부족해요.');
   const {used,stored}=window.LeafEquipment.bagUsage(player);
   if(player.job&&window.LeafEquipment.allIds.includes(itemId)&&stored>=capacity)
    return update('모험가 장비를 한 칸 비워 주세요.');
   if(used>=capacity)return update('장비 가방을 한 칸 비워 주세요.');
   askTrade(name,quoted,glyph(i),()=>{
    if(host.price('buy',shop,itemId)!==quoted)return update('가격이 바뀌었어요. 다시 확인해 주세요.');
    const ok=host.perform('buy',{shop,itemId,quoted});
    update(ok?name+' 구매 완료 · −'+quoted+' 코인':'보유 코인과 가방을 확인해 주세요.');
   },{guide:buying&&itemId==='straw_hat',offer:window.LeafFirstJob?.offer?.(itemId)});
  },'ll-cell lm-buy');
  if(buying&&itemId==='straw_hat'){
   cell.classList.add('ll-objective');
   visit.tradeStep={node:cell,label:'밀짚모자를 눌러 구매하세요',scroll:stock};
  }
  const warning=restrictedWeapon(window.LeafFirstJob?.offer?.(itemId)?.item);
  addProduct(cell,glyph(i),name,quoted,warning);
  info.attach(cell,active,()=>({...info.gear(player,slot,i),help:warning|| (coins<quoted?'코인 부족':'클릭하여 구매')}));
 }
 if(mode==='구매'&&!supply&&!stock.children.length&&player.secondJob&&shop.endsWith('_market_weapon'))
  stock.append(el('p','lm-empty','현재 직업에 맞는 무기가 없어요. 도감의 제작 탭에서 원정 무기를 확인해 보세요.'));
 // A moved shop can establish a containing block for fixed descendants.
 // Keep the quote in the top layer so it never expands the shop's scroll area.
 const tip=el('div','lm-quote');tip.hidden=true;
 if(typeof tip.showPopover==='function')tip.popover='manual';
 tip.style.cssText='inset:auto;margin:0;width:max-content;max-width:calc(100vw - 10px);box-sizing:border-box;overflow-wrap:anywhere;overflow:hidden';
 box.append(tip);
 function confirmHand(actions){
  // The confirmation is modal. Keep its pointer in the same top layer.
  if(window.LeafTutorialHand){
   const {overlay,hand}=window.LeafTutorialHand('hat-confirm-guide');
   actions.classList.add('lt-confirm');actions.append(overlay);
   hand.classList.add('rg-up');overlay.hidden=false;
  }
 }
 function askQuantity(name,count,unit,commit,buy=false,owned=count,guide=false,bundle=false){
  const verb=buy?'구매':'판매',balance=player.coins;
  info.hide();
  if(!active()||box.querySelector('.lm-quantity'))return;
  const dialog=el('dialog','lm-quantity'),group=el('div','lm-stepper');
  dialog.setAttribute('aria-label',name+' '+verb+' 수량');
  const input=el('input','lm-count');
  input.type='number';input.inputMode='numeric';input.min='1';input.max=String(count);
  input.step='1';input.value='1';input.setAttribute('aria-label',verb+' 수량');
  const sum=el('strong','lm-total'),actions=el('div','lm-choice');
  sum.setAttribute('aria-live','polite');
  const format=n=>n.toLocaleString('ko-KR');
  const value=()=>/^\d+$/.test(input.value)?Number(input.value):NaN;
  const valid=n=>Number.isSafeInteger(n)&&n>=1&&n<=count&&Number.isSafeInteger(unit*n);
  let closed=false;
  function finish(sell){
   const n=value();
   if(closed||!active()||!dialog.open||sell&&!valid(n))return;
   closed=true;dialog.close();dialog.remove();
   if(sell){if(buy&&player.coins!==balance)return update('보유 코인이 바뀌었어요. 다시 확인해 주세요.');commit(n);}
  }
  const confirm=btn(buy?'구매하기':'담기',()=>finish(true),'ll-button ll-main lm-confirm');
  function refresh(){
   const n=value();
   confirm.disabled=!valid(n);
   sum.textContent=confirm.disabled?'1~'+format(count)+' 사이의 정수를 입력하세요.':'총 '+verb+'가  '+format(unit*n)+' 코인'+(buy?' · 구매 후 '+format(balance-unit*n)+' 코인':'');
   minus.disabled=n===1;plus.disabled=n===count;
  }
  function set(n){
   input.value=String(Math.max(1,Math.min(count,n)));refresh();
  }
  const minus=btn('−1',()=>set((value()||1)-1)),plus=btn('+1',()=>set((value()||0)+1));
  group.append(btn('최저',()=>set(1)),minus,input,plus,btn('최대',()=>set(count)));
  if(buy)actions.append(confirm,btn('취소',()=>finish(false)));else actions.append(btn('취소',()=>finish(false)),confirm);
  if(guide)confirmHand(actions);
  dialog.append(el('strong','lm-heading',verb+' 수량'),el('div','',name+' · 보유 '+format(owned)+'개 · 개당 '+format(unit)+' 코인'),group,sum,actions);
  if(bundle){
   const presets=el('div','lm-choice');
   for(const n of [1,5,20,50]){
    const b=btn(n+'개',()=>set(n));
    b.disabled=n>count;presets.append(b);
   }
   dialog.insertBefore(presets,sum);
  }
  input.oninput=refresh;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(!e.repeat)finish(true)}};
  dialog.oncancel=e=>{e.preventDefault();finish(false)};
  dialog.onclick=e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finish(false);
  };
  refresh();box.append(dialog);dialog.showModal();input.focus();input.select?.();
 }
 function draggable(cell,data){
  const {uid,itemId,name,kind,row,count}=data;
  const quoted=host.price(kind,shop,itemId),source=row&&player.gear.inventory.find(x=>x.uid===uid);
  const reason=()=>{
   if(row?.workshopOnly)return '원정 대장간의 장비 관리에서 판매할 수 있어요.';
   if(!active()||!quoted||host.price(kind,shop,itemId)!==quoted)return '판매 불가';
   if(!row)return (kind==='supply'?supply.count(itemId):kind==='potion'?player.potions:window.LeafMaterials?.get(itemId)?player.story?.materials?.[itemId]:player.loot?.[itemId])===count?'':'보유 수량이 바뀌었어요.';
   if(!source||!player.gear.inventory.includes(source)||source.pending||uid===player.story?.forgeBladeUid)return '판매 불가';
   if(uid===window.LeafEquipment.lessonKnifeUid(player.story))return '던컨이 준 무쇠 단검을 먼저 착용해 주세요.';
   if(row.worn||Object.values(player.gear.equipped).includes(uid))return '착용 중';
   if(player.gear.firstPresets?.some(group=>group?.pieces?.some(piece=>piece?.uid===uid)))return '프리셋에 등록된 장비예요.';
   if(organizer.protectedItem(player,slot,source))return '즐겨찾기 또는 판매 잠금';
   return '';
  };
  const staged=()=>cart.some(e=>e.kind===kind&&(uid?e.uid===uid:e.itemId===itemId));
  if(staged())cell.classList.add('lm-queued');
  function settle(){
   if(!active()||staged())return;
   const commit=(quantity=1)=>{
    const blocked=reason();if(blocked)return update(blocked);
    if(staged())return;
    cart.push({...data,source,quantity,quoted,signature:source&&JSON.stringify([source.options,source.enhance])});
    visit.mode='판매';update('');
   };
   if(count>1)return askQuantity(name,count,quoted,commit);
   commit();
  }
  cell.ondblclick=()=>{if(mode==='판매'&&!document.querySelectorAll('.ll-tip-shield').length)settle()};
  const inside=e=>{
   const hit=document.elementFromPoint(e.clientX,e.clientY);
   return hit&&drop.contains(hit);
  };
  let drag;
  // Holding for details ends this pointer's drag. A later release must
  // never sell an item behind the pinned card.
  cell.inspectSale=()=>{
   cancel();
   const blocked=reason()||(staged()?'이미 담은 물건':'');
   const button=btn(blocked||((count>1?'수량 선택 · 개당 ':'판매 목록에 담기 · ')+quoted+' 코인'),()=>{
    if(blocked||!active())return;
    info.hide();settle();
   },'ll-button lm-sell');
   button.disabled=!!blocked;return button;
  };
  function cancel(){
   if(!drag)return;
   drag=null;
   if(tip.popover&&tip.matches(':popover-open'))tip.hidePopover();
   tip.hidden=true;drop.classList.remove('lm-over');cell.classList.remove('lm-dragging');
  }
  cell.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary||!active())return;
   drag={x:e.clientX,y:e.clientY,id:e.pointerId};
   cell.setPointerCapture(e.pointerId);
  });
  cell.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||!active())return;
   if(!drag.moved){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)<7)return;
    if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx))return cancel();
   }
   drag.moved=true;info.hide();cell.classList.add('lm-dragging');
   const over=inside(e),blocked=reason();
   drop.classList.toggle('lm-over',!!over&&!blocked);
   if(tip.hidden){
    tip.hidden=false;
    if(tip.popover)tip.showPopover();
   }
   tip.textContent=name+' · '+(blocked||(over?(count>1?'개당 판매가 ':'판매가 ')+quoted+' 코인'+(row?.option.protected?' · 보호 확인':''):'판매 탭의 빈칸으로 이동'));
   tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-5,e.clientX-tip.offsetWidth/2))+'px';
   tip.style.top=Math.min(innerHeight-tip.offsetHeight-5,e.clientY+18)+'px';
  });
  cell.addEventListener('pointerup',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const sell=drag.moved&&inside(e);cancel();
   if(sell){const blocked=reason();if(blocked)update(blocked);else settle()}
  });
  for(const type of ['pointercancel','lostpointercapture'])cell.addEventListener(type,cancel);
  cell.ondragstart=()=>false;
  cell.oncontextmenu??=e=>e.preventDefault();
 }
 if(supply&&bagTab==='소비'){
  for(const [itemId,count] of Object.entries(supply.counts)){
   const item=supply.catalog[itemId],price=host.price('supply',shop,itemId);
   if(!item||!Number.isSafeInteger(count)||count<1||!price)continue;
   const name=item.name,cell=btn('',()=>{},'ll-cell lm-misc');
   cell.setAttribute('aria-label',name+' '+count+'개');
   cell.append(supply.icon(itemId),el('small','',String(count)));grid.append(cell);
   info.attach(cell,active,()=>({title:name,tag:'소비',detail:supply.effect(itemId),meta:'보유 '+count+'개 · 개당 '+price+' 코인',icon:()=>supply.icon(itemId),help:'판매 탭에서 끌거나 더블 클릭'}));
   draggable(cell,{name,kind:'supply',itemId,count});
  }
 }else if(bagTab==='장비'){
  const view=organizer.sync(player,slot);
  const controls=organizer.controls({view,bag,objective:pants,items,grades,capacity,usage,el,btn,pressed,list:inventory,active,refresh:reset=>update('',reset)});
  if(visit.toolKind&&!bag.length){
   const empty=inventory.querySelector('.lb-empty');
   if(empty)empty.textContent='상점에 표시할 장비가 없어요.';
  }
  for(const row of controls.rows){
   const {i,uid}=row,name=items[i].name+(row.level?' +'+row.level:'');
   const cell=btn('',()=>controls.choose(row),'ll-cell');
   cell.dataset.worn=String(row.worn);
   cell.setAttribute('aria-label',name+(row.worn?' · 착용 중':''));
   cell.append(glyph(i));grid.append(cell);
   const help=row.workshopOnly?'우클릭으로 관리 · 판매는 원정 대장간의 장비 관리에서 가능해요.':'우클릭으로 관리 · 판매 탭에서 끌거나 더블 클릭';
   info.attach(cell,active,()=>({...info.gear(player,slot,i,uid),help}));
   controls.decorate(cell,row);
   draggable(cell,{uid,itemId:ids[i],name,kind:'sell',row});
   if(mode==='판매'&&pending.includes(uid)&&!visit.tradeStep){
    const locked=organizer.protectedItem(player,slot,player.gear.inventory.find(r=>r.uid===uid));
    visit.tradeStep={node:cell,scroll:grid,
     label:row.worn?'장착한 바지를 먼저 벗어 주세요':locked?'즐겨찾기와 판매 잠금을 해제하세요':
      '바지를 왼쪽 판매 칸으로 끌어다 놓으세요',
     destination:row.worn||locked?null:drop};
   }
  }
 }else{
  const potion=visit.bagTab==='소비',kind=potion?'potion':'misc';
  const stacks=potion?[['potion',player.potions]]:[...Object.entries(player.loot||{}),...(window.LeafMaterials?.entries(player)||[])];
  for(const [itemId,count] of stacks){
   const price=host.price(kind,shop,itemId);
   if(!Number.isSafeInteger(count)||count<1||!price)continue;
   const mat=window.LeafMaterials?.get(itemId);
   const name=potion?'회복 물약':mat?.name??LOOT_ITEMS[itemId].name;
   const cell=btn('',()=>{},'ll-cell lm-misc');
   cell.setAttribute('aria-label',name+' '+count+'개');
   cell.append(potion?gearIcon('potion'):mat?window.LeafMaterials.icon(itemId):el('b','','◆'),el('small','',String(count)));grid.append(cell);
   info.attach(cell,active,()=>({title:name,tag:visit.bagTab,meta:'보유 '+count+'개 · 개당 '+price+' 코인',help:count>1?'판매 칸에 놓고 수량 선택':'판매 탭에 끌어 담기'}));
   draggable(cell,{name,kind,itemId,count});
  }
 }
 inventory.append(grid);
 if((bagTab==='소비'&&supply)||bagTab==='장비'){
  const used=bagTab==='장비'?usage?.used??grid.children.length:grid.children.length;
  for(let i=used;i<capacity;i++)grid.append(el('i','lm-free'));
 }else if(!grid.children.length)grid.append(el('p','lm-empty','표시할 아이템이 없어요.'));
 stock.scrollTop=visit.stockScroll||0;grid.scrollTop=visit.bagScroll||0;
};

// The dialog can still be hidden when rows are built. Observe both the name's
// available space and its natural width so resizing and font changes work too.
window.LeafMarket.itemName=name=>{
 const clip=document.createElement('span'),text=document.createElement('span');
 clip.className='lm-name';text.className='lm-name-text';
 text.textContent=name;clip.append(text);
 if(!window.ResizeObserver||!text.animate)return clip;
 let width=0,space=0,motion,visible=!window.IntersectionObserver;
 function refresh(){
  motion?.cancel();motion=null;
  if(!clip.isConnected){observer.disconnect();visibility?.disconnect();return}
  const distance=width-space;
  if(!visible||space<=0||distance<=0)return;
  const start=1500,travel=Math.max(400,distance*25),hold=1000;
  const duration=start+travel+hold,end='translateX(-'+distance+'px)';
  motion=text.animate([
   {transform:'translateX(0)'},{transform:'translateX(0)',offset:start/duration},
   {transform:end,offset:(start+travel)/duration},{transform:end}
  ],{duration,iterations:Infinity});
 }
 const observer=new ResizeObserver(entries=>{
  for(const entry of entries){
   if(entry.target===clip)space=entry.contentRect.width;
   else width=entry.contentRect.width;
  }
  refresh();
 });
 // A product scrolled into view starts with its first letters still visible.
 const visibility=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  visible=entries.at(-1).isIntersecting;
  refresh();
 });
 visibility?.observe(clip);
 observer.observe(clip);observer.observe(text);
 return clip;
};
