'use strict';
// Inventory, bindings and shop share ①'s catalog. No separate quantity, wallet or timer.
window.LeafSupplyUI=(()=>{
 const api=window.LeafConsumables,cat=api.catalog(),items=Object.values(cat);
 // The icon filename and saved binding are stable even after the town ID migration.
 const legacyKey=id=>id==='return_windhaven'?'return_windvale':id;
 const mixed='mixed_potion',control=id=>id===mixed?'potion':'supply_'+legacyKey(id);
 const byControl=new Map(items.map(i=>[control(i.id),i]));
 function node(tag,cls,text){
  const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n;
 }
 function button(title,act){
  const b=node('button','ll-button',title);b.type='button';b.onclick=act;return b
 }
 const url=id=>'gear/supplies/'+legacyKey(id)+'.webp';
 function icon(item){
  const img=node('img','lsu-icon');img.alt='';img.src=url(item.id);return img;
 }
 const amount=n=>n.toLocaleString('ko-KR');
 const effect=i=>i.town?'목적지 · '+i.name.replace(/ 귀환 주문서$/,''):
  [i.hp&&'HP +'+i.hp,i.mp&&'MP +'+i.mp].filter(Boolean).join(' · ');
 const delay=(v,i)=>Math.ceil(v.remainingMs[i.group]/100)/10;
 function use(id,slot){
  const r=api.use(id,slot);if(r.message)msg(r.message);
  if(r.ok&&menuOpen==='inventory'){
   if(p.story.id==='heal'||p.story.id==='miaMana'&&id==='mp_potion'&&p.story.count===2)closeMenu();else refreshInventory();
  }
  tick();
 }
 // Extend the native assignment registry with unbound actions. Mixed keeps the lesson's action.
 for(const i of items){
  const key=control(i.id);
  if(i.id===mixed)continue;
  DEFAULT_BINDINGS[key]=null;
  if(!Object.hasOwn(bindings,key)){
   const saved=p?.bindings?.[key];
   bindings[key]=saved&&validKey(saved)&&!Object.values(bindings).includes(saved)?saved:null;
  }
  ACTION_NAMES[key]=i.name;
  ACTIONS[key]=()=>{if(!menuOpen)use(i.id,activeCharacterSlot)};
 }
 const nativeArt=controlArt;
 controlArt=function(key){
  const i=byControl.get(key);return i?{icon:url(i.id),label:i.name}:nativeArt(key);
 };
 // Selection is ephemeral and scoped to the character, never written into the save.
 const selected=new WeakMap();
 function renderBag({add,grid,list,record,hide}){
  const v=api.snapshot();
  if(v.slot===null||v.slot!==record.slot)return;
  const current=()=>menuOpen==='inventory'&&inventoryTab==='소비'&&grid.isConnected&&record.player===p&&record.slot===activeCharacterSlot;
  const tools=node('div','lsu-tools'),label=node('strong',''),assign=button('퀵슬롯 등록',()=>{}),slots=node('div','lsu-keys');
  const available=items.filter(i=>v.counts[i.id]>0);
  if(!available.length){list.append(node('div','lsu-empty','보유한 소비 아이템이 없어요.'));return}
  const status=node('small','lsu-status'),action=button('사용',e=>{
   if(!current()||e.detail>1||action.disabled)return;
   const item=cat[tools.dataset.item];
   if(!item||item.id!==selected.get(record.player))return;
   hide();use(item.id,v.slot);
  });
  label.textContent="아이템을 선택하세요";action.disabled=assign.disabled=true;
  action.classList.add('lsu-use');
  tools.append(label,assign,action,status,slots);slots.hidden=true;list.append(tools);
  function select(item){
   if(!current())return;
   const id=control(item.id),key=keyName(bindings[id]);
   assign.disabled=false;
   selected.set(record.player,item.id);tools.dataset.item=item.id;
   label.textContent=item.name+(key?' · '+key:'');
   updateSelection(tools,api.snapshot(),true);
   slots.hidden=true;
   for(const b of grid.querySelectorAll('[data-supply]'))b.setAttribute('aria-pressed',String(b.dataset.supply===item.id));
   assign.onclick=()=>{
    if(!current())return;
    hide();slots.hidden=!slots.hidden;slots.replaceChildren();
    if(slots.hidden)return;
    for(const b of quickButtons){
     const code=b.dataset.code,other=controlOnKey(code);
     const pick=button(keyName(code),()=>{
      if(!current()||controlOnKey(code)!==other)return;
      const ok=other===id?clearKeyboardKey(code):placeOnKeyboard(id,code);
      if(ok){refreshInventory();hud();tick()}
     });
     pick.disabled=!!other&&other!==id;pick.title=other===id?'등록 해제':other?ACTION_NAMES[other]:'등록';
     pick.setAttribute('aria-pressed',String(other===id));slots.append(pick);
    }
   };
  }
  for(const i of available){
   const id=i.id;
   const cell=add(icon(i),i.name,false,()=>{if(current())use(id,v.slot)},v.counts[id],'',()=>{
    const state=api.snapshot(),left=delay(state,i);
    const route=i.town?api.previewReturn(id,v.slot):null;
    return {detail:route?(route.ok?'귀환 예정 · '+route.name:route.message):effect(i),meta:'보유 '+state.counts[id]+' / '+i.maxStack+' · '+(i.town?'주문서':'물약')+' 공용 '+i.cooldownMs/1000+'초'+
     (left?' · 남은 시간 '+left+'초':'')+' · 판매 '+i.sell+' 코인',help:'더블 클릭으로 사용 · 한 번 눌러 단축키 선택'};
   },()=>select(i));
   if(id==='mp_potion'&&p.story.id==='miaMana'&&p.story.status==='active'&&p.story.count===1){
    cell.classList.add('lt-mana');cell.classList.add('ll-objective');
   }
   cell.dataset.supply=id;cell.append(node('span','lsu-timer'));
  }
  // The grid is attached by the inventory after this synchronous pass.
  queueMicrotask(()=>{
   if(!current())return;
   // Never arm a different item under the same button after using the last copy.
   const prior=selected.get(record.player);
   const pick=prior?available.find(i=>i.id===prior):available[0];
   if(pick)select(pick);
   tick();
  });
 }
 function updateSelection(tools,v,force=false){
  const item=cat[tools.dataset.item];
  if(!item||v.slot!==activeCharacterSlot)return;
  const left=delay(v,item),n=v.counts[item.id];
  // Recheck portal eligibility on selection and after cooldown, never on every HUD frame.
  const key=[item.id,n,p.map,left>0].join('/');
  if(!force&&tools.dataset.state===key)return;
  tools.dataset.state=key;
  const route=item.town&&n&&!left?api.previewReturn(item.id,v.slot):null;
  const status=tools.querySelector('.lsu-status'),action=tools.querySelector('.lsu-use');
  action.disabled=!n||left>0||!!route&&!route.ok;
  action.textContent=item.town?'귀환':'사용';
  action.setAttribute('aria-label',item.name+' '+action.textContent);
  status.textContent='보유 '+amount(n)+'개 · '+(left?'재사용 대기 중':route?(route.ok?'귀환 예정 · '+route.name:route.message):effect(item));
 }
 function tick(){
  if(!started||window.leafLoading||document.hidden)return;
  const v=api.snapshot();
  for(const b of quickButtons){
   const i=byControl.get(controlOnKey(b.dataset.code));
   if(!i||i.id===mixed||v.slot===null){
    if(b.dataset.supply){delete b.dataset.supply;b.querySelector('.lsu-badge')?.remove()}
    continue;
   }
   let badge=b.querySelector('.lsu-badge');
   if(!badge){
    badge=node('span','lsu-badge');badge.append(icon(i),node('b',''),node('small',''));b.append(badge);
   }
   if(b.dataset.supply!==i.id){badge.firstChild.src=url(i.id);b.dataset.supply=i.id}
   const left=delay(v,i),n=String(v.counts[i.id]),cd=left?left.toFixed(1):'';
   if(badge.children[1].textContent!==n)badge.children[1].textContent=n;
   if(badge.lastChild.textContent!==cd)badge.lastChild.textContent=cd;
  }
  if((menuOpen==='inventory'||window.LeafWindows?.has('inventory'))&&v.slot!==null){
   const tools=document.querySelector('#inventoryDetails .lsu-tools');
   if(tools)updateSelection(tools,v);
   for(const b of document.querySelectorAll('.ll-bag [data-supply]')){
    const i=cat[b.dataset.supply],left=delay(v,i),text=left?left.toFixed(1):'';
    if(b.lastChild.textContent!==text)b.lastChild.textContent=text;
   }
  }
 }
 // Pointer activation rechecks the current assignment and slot, including after rebinding.
 $('quickRack').addEventListener('click',e=>{
  const b=e.target.closest('.slot[data-supply]');
  if(!b||menuOpen||Story.paused||e.detail>1||!started||window.leafLoading)return;
  const i=byControl.get(controlOnKey(b.dataset.code));
  if(i?.id===b.dataset.supply){e.stopImmediatePropagation();use(i.id,activeCharacterSlot)}
 },true);
 setInterval(tick,125);
 function shop(root,visit,valid){
  const v=api.snapshot(),town=v.shop;
  if(!town||v.slot!==visit.slot)return;
  const view=node('section','lsu-shop');
  const stock=node('div','lsu-stock'),cart=node('div','lsu-cart'),feedback=node('div','lsu-result',visit.receipt);
  feedback.setAttribute('role','status');
  const validView=()=>view.isConnected&&valid()&&p===visit.player&&activeCharacterSlot===v.slot&&api.snapshot().shop===town;
  const selling=visit.selling;
  const tabs=node('div','lsu-switch');
  for(const [title,sell] of [['구매',false],['판매',true]]){
   const tab=button(title,()=>{if(!validView())return;visit.selling=sell;visit.receipt='';shop(root,visit,valid)});
   tab.setAttribute('aria-pressed',String(!!selling===sell));tabs.append(tab);
  }
  tabs.append(node('strong','','보유 '+amount(v.coins)+' 코인'));
  root.replaceChildren(view);view.append(tabs,stock,cart,feedback);
  function choose(i,tile){
   if(!validView())return;
   visit.item=i.id;
   for(const b of stock.children)b.setAttribute('aria-pressed',String(b===tile));
   const unit=selling?i.sell:i.buy,count=v.counts[i.id];
   const max=selling?count:Math.max(0,Math.min(i.maxStack-count,Math.floor(v.coins/unit)));
   const qty=node('input','');qty.type='number';qty.min='1';qty.max=String(max);qty.value=max?'1':'0';
   qty.setAttribute('aria-label','거래 수량');qty.disabled=!max;
   const line=node('div','lsu-row'),sum=node('div','lsu-sum'),done=button(selling?'판매하기':'구매하기',submit);
   const set=n=>{qty.value=String(max?Math.min(max,Math.max(1,n)):0);update()};
   line.append(button('−',()=>set(+qty.value-1)),qty,button('+',()=>set(+qty.value+1)),button('최대 '+max,()=>set(max)));
   const check=n=>Number.isSafeInteger(n)&&n>0&&n<=max;
   function update(){
    const n=Number(qty.value);done.disabled=!check(n);
    sum.textContent=!max?(count>=i.maxStack?'최대 보유 수량이에요.':'코인이 부족해요.'):done.disabled?'1~'+max+'개를 선택하세요.':
     '총 '+amount(n*unit)+' 코인 · 거래 후 '+amount(v.coins+(selling?1:-1)*n*unit)+' 코인';
   }
   function submit(e){
    if(e.detail>1||!validView()||!done.isConnected)return;
    const now=api.snapshot(),n=Number(qty.value);
    if(!check(n))return;
    if(now.coins!==v.coins||now.counts[i.id]!==count)visit.receipt='보유량이 변경됐어요. 다시 확인하세요.';
    else{
     if(selling&&!window.confirm(i.name+' '+n+'개를 '+amount(n*unit)+' 코인에 판매할까요?'))return;
     if(!validView())return;
     done.disabled=true;
     visit.receipt=api[selling?'sell':'buy'](i.id,n,v.slot).message;
    }
    if(validView())shop(root,visit,valid);
   }
   qty.oninput=update;update();
   cart.replaceChildren(icon(i),node('strong','',i.name),node('div','',effect(i)),
    node('small','','보유 '+count+' / '+i.maxStack+' · 공용 대기 '+i.cooldownMs/1000+'초'),line,sum,done);
  }
  const stockIds=selling?items.filter(i=>v.counts[i.id]).map(i=>i.id):v.stock;
  for(const id of stockIds){
   const i=cat[id],b=button('',()=>{feedback.textContent='';choose(i,b)});
   b.dataset.item=id;b.append(icon(i),node('span','',i.name),node('b','',(selling?i.sell:i.buy)+' 코인'));stock.append(b);
  }
  if(stockIds.length){
   const id=stockIds.includes(visit.item)?visit.item:stockIds[0];choose(cat[id],stock.children[stockIds.indexOf(id)]);
  }else stock.textContent='판매할 소비 아이템이 없어요.';
 }
 // The common Duncan counter owns all transaction UI. This adapter only exposes consumables.
 function market(visit,counter,current){
  const v=api.snapshot();
  if(v.slot!==visit.slot||!v.shop)return null;
  const valid=()=>current()&&p===visit.player&&activeCharacterSlot===visit.slot&&api.snapshot().shop===v.shop;
  const count=id=>api.snapshot().counts[id]||0;
  const price=(kind,shop,id)=>{
   if(shop!==counter||!valid()||!Object.hasOwn(cat,id))return 0;
   if(kind==='buy')return api.snapshot().stock.includes(id)?cat[id].buy:0;
   return kind==='supply'?cat[id].sell:0;
  };
  const host={
   price,
   perform(kind,{shop,itemId,quoted,quantity,count:owned}){
    return kind==='buy'&&price(kind,shop,itemId)===quoted&&quoted>0&&count(itemId)===owned&&api.buy(itemId,quantity,visit.slot).ok;
   },
   checkout(shop,cart){return shop===counter&&valid()&&api.sellBasket(cart,visit.slot,v.shop).ok}
  };
  return {catalog:cat,stock:v.stock,counts:v.counts,count,host,effect:id=>effect(cat[id]),
   icon:id=>{const img=icon(cat[id]);img.classList.add('lm-supply-icon');return img}};
 }
 return Object.freeze({shop,market,renderBag,tick});
})();
