'use strict';
// Inventory, bindings and shop share ①'s catalog. No separate quantity, wallet or timer.
window.LeafSupplyUI=(()=>{
 const api=window.LeafConsumables,cat=api.catalog(),items=Object.values(cat);
 // The icon filename and saved binding are stable even after the town ID migration.
 const legacyKey=id=>id==='return_windhaven'?'return_windvale':id;
 const mixed='mixed_potion',control=api.controlKey||(id=>id===mixed?'potion':'supply_'+legacyKey(id));
 const byControl=new Map(items.map(i=>[control(i.id),i]));
 function node(tag,cls,text){
  const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n;
 }
 function button(title,act){
  const b=node('button','ll-button',title);b.type='button';b.onclick=act;return b
 }
 const url=id=>'gear/supplies/'+(['return_caldeon','return_boriyeoul'].includes(id)?'return_sunleaf':legacyKey(id))+'.webp';
 const tint=id=>id==='return_caldeon'?'hue-rotate(165deg)':id==='return_boriyeoul'?'sepia(85%) saturate(170%)':'';
 function icon(item){
  const img=node('img','lsu-icon');img.alt='';img.src=url(item.id);img.style.filter=tint(item.id);return img;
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
 let dragging=null;
 function bindSupply(item,code,remove=false){
  const id=control(item.id),other=controlOnKey(code);
  if(other&&other!==id)return;
  if(other===id&&!remove)return;
  if(other===id?clearKeyboardKey(code):placeOnKeyboard(id,code)){
   if(menuOpen==='inventory')refreshInventory();
   else window.LeafWindows?.refresh();
   hud();tick();
  }
 }
 function dropSupply(e){
  if(!dragging)return;
  const b=e.target.closest('.slot[data-code]');
  if(!b||!Array.from(quickButtons).includes(b))return;
  e.preventDefault();e.stopImmediatePropagation();
  const {item,valid}=dragging,code=b.dataset.code;
  if(e.type==='dragover'){
   e.dataTransfer.dropEffect=valid()&&!controlOnKey(code)&&!b.classList.contains('locked')?'move':'none';
   return;
  }
  dragging=null;
  if(valid()&&!b.classList.contains('locked')&&api.snapshot().counts[item.id]>0)bindSupply(item,code);
 }
 for(const type of ['dragover','drop'])$('quickRack').addEventListener(type,dropSupply,true);
 function renderBag({add,grid,list,record,hide}){
  const v=api.snapshot();
  if(v.slot===null||v.slot!==record.slot)return;
  // The floating panel releases the modal menu lock when the pointer crosses
  // onto the HUD. The source grid and character must still own the drag.
  const current=()=>(menuOpen==='inventory'||!menuOpen&&window.LeafWindows?.has('inventory'))&&
   inventoryTab==='소비'&&grid.isConnected&&record.player===p&&record.slot===activeCharacterSlot;
  dragging=null;
  const available=items.filter(i=>v.counts[i.id]>0);
  if(!available.length){list.append(node('div','lsu-empty','보유한 소비 아이템이 없어요.'));return}
  let picker;
  function closePicker(){picker?.remove();picker=null}
  function choose(item){
   if(!current())return;
   hide();
   const same=picker?.dataset.item===item.id;
   closePicker();if(same)return;
   picker=node('div','lsu-keys');picker.dataset.item=item.id;
   picker.append(button('닫기',closePicker));
   for(const b of quickButtons){
    const code=b.dataset.code,other=controlOnKey(code),id=control(item.id);
    const pick=button(keyName(code),()=>{
     if(current()&&controlOnKey(code)===other)bindSupply(item,code,true);
    });
    pick.disabled=!!other&&other!==id;pick.title=other===id?'등록 해제':other?ACTION_NAMES[other]:'등록';
    pick.setAttribute('aria-pressed',String(other===id));picker.append(pick);
   }
   list.append(picker);
  }
  for(const i of available){
   const id=i.id;
   const cell=add(icon(i),i.name,false,()=>{if(current())use(id,v.slot)},v.counts[id],'',()=>{
    const state=api.snapshot(),left=delay(state,i);
    const route=i.town?api.previewReturn(id,v.slot):null;
    return {detail:route?(route.ok?'귀환 예정 · '+route.name:route.message):effect(i),meta:'보유 '+state.counts[id]+' / '+i.maxStack+(i.cooldownMs?' · 주문서 공용 '+i.cooldownMs/1000+'초':'')+
     (left?' · 남은 시간 '+left+'초':'')+' · 판매 '+i.sell+' 코인',help:'더블 클릭으로 사용 · 드래그 또는 우클릭으로 퀵슬롯 등록'};
   });
   cell.draggable=true;
   cell.querySelector('img').draggable=false;
   cell.oncontextmenu=e=>{e.preventDefault();choose(i)};
   cell.ondragstart=e=>{
    if(!current()){e.preventDefault();return}
    hide();closePicker();dragging={item:i,valid:current};
    e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-leaf-supply',id);
   };
   cell.ondragend=()=>{dragging=null};
   if(id==='mp_potion'&&p.story.id==='miaMana'&&p.story.status==='active'&&p.story.count===1){
    cell.classList.add('lt-mana');cell.classList.add('ll-objective');
   }
   cell.dataset.supply=id;cell.append(node('span','lsu-timer'));
  }
  queueMicrotask(()=>{if(current())tick()});
 }
 function tick(){
  if(!started||window.leafLoading||document.hidden)return;
  const v=api.snapshot();
  for(const b of quickButtons){
   const i=byControl.get(controlOnKey(b.dataset.code));
   // The original potion uses the engine rank node. Do not mark skill levels.
   const quantity=i&&v.slot!==null?String(v.counts[i.id]??0).length:0;
   if(quantity){
    const digits=String(quantity);
    if(b.dataset.lsuDigits!==digits)b.dataset.lsuDigits=digits;
   }else if(b.dataset.lsuDigits)delete b.dataset.lsuDigits;
   if(!i||i.id===mixed||v.slot===null){
    if(b.dataset.supply){delete b.dataset.supply;b.querySelector('.lsu-badge')?.remove()}
    continue;
   }
   let badge=b.querySelector('.lsu-badge');
   if(!badge){
    badge=node('span','lsu-badge');badge.append(icon(i),node('b',''),node('small',''));b.append(badge);
   }
   if(b.dataset.supply!==i.id){badge.firstChild.src=url(i.id);badge.firstChild.style.filter=tint(i.id);b.dataset.supply=i.id}
   const left=delay(v,i),n=String(v.counts[i.id]),cd=left?left.toFixed(1):'';
   if(badge.children[1].textContent!==n)badge.children[1].textContent=n;
   if(badge.lastChild.textContent!==cd)badge.lastChild.textContent=cd;
  }
  if((menuOpen==='inventory'||window.LeafWindows?.has('inventory'))&&v.slot!==null){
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
    node('small','','보유 '+count+' / '+i.maxStack+(i.cooldownMs?' · 공용 대기 '+i.cooldownMs/1000+'초':'')),line,sum,done);
  }
  const stockIds=selling?items.filter(i=>v.counts[i.id]).map(i=>i.id):v.stock;
  for(const id of stockIds){
   const i=cat[id],b=button('',()=>{feedback.textContent='';choose(i,b)});
   const label=!selling&&window.LeafMarket?.itemName?window.LeafMarket.itemName(i.name):node('span','',i.name);
   b.dataset.item=id;b.append(icon(i),label,node('b','',(selling?i.sell:i.buy)+' 코인'));stock.append(b);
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
 return Object.freeze({shop,market,icon,renderBag,tick});
})();
