'use strict';
// Render only inside the currently bound NPC counter. No independent wallet.
window.LeafMarket=({root,visit,shop,host,el,btn,glyph,ids,items,grades,info,read,organizer,capacity,pressed,current,redraw})=>{
 const {player,slot}=visit,{bag,coins}=read(player);
 const box=el('section','lm-market'),nav=el('div','lm-tabs ll-controls');
 root.append(box);
 const active=()=>current()&&box.isConnected&&root.contains(box);
 const update=message=>{if(active()){visit.feedback=message;redraw()}};
 for(const name of ['구매','판매']){
  const button=btn(name,()=>{if(active()){visit.page=name;update('')}});
  pressed(button,visit.page===name);nav.append(button);
 }
 nav.append(el('strong','lm-wallet','보유 '+coins.toLocaleString('ko-KR')+' 코인'));
 box.append(nav);
 if(visit.feedback)box.append(el('div','ll-notice',visit.feedback));
 if(visit.page==='구매'){
  const grid=el('div','lm-stock');
  box.append(grid);
  for(let i=0;i<ids.length;i++){
   const itemId=ids[i],quoted=host.price('buy',shop,itemId);
   if(!quoted)continue;
   const name=items[i].name,cell=btn('',e=>{
    if(!active()||e?.detail>1)return;
    if(player.coins<quoted)return update('코인이 부족해요.');
    if(bag.length>=capacity)return update('장비 가방을 한 칸 비워 주세요.');
    if(!window.confirm(name+' · '+quoted+'코인에 구매할까요?')||!active())return;
    const ok=host.perform('buy',{shop,itemId,quoted});
    update(ok?name+' 구매 완료 · −'+quoted+' 코인':'보유 코인과 가방을 확인해 주세요.');
   },'ll-cell lm-buy');
   const amount=el('b','lm-price',quoted.toLocaleString('ko-KR')+' 코인');
   amount.dataset.short=String(coins<quoted);
   cell.setAttribute('aria-label',name+' · '+amount.textContent);
   cell.append(glyph(i),amount);grid.append(cell);
   info.attach(cell,active,()=>({...info.gear(player,slot,i),help:coins<quoted?'코인 부족':'클릭하여 구매'}));
  }
  return;
 }
 const split=el('div','lm-split'),left=el('section','lm-inventory'),right=el('section','lm-drop');
 const help=el('p','lm-help',visit.lesson?'베론의 수업 · 장비를 우클릭해 별표와 판매 잠금을 시험해 보세요. 팔고 싶지 않으면 가격만 확인하고 가방으로 되돌리세요.':'아이템을 판매 목록에 끌어 놓으면 바로 팔립니다. 장비는 우클릭으로 보호할 수 있어요.');
 box.append(help,split);split.append(left,right);
 const tabs=el('div','ll-controls');
 left.append(el('strong','','내 인벤토리'),tabs);
 for(const tab of ['장비','기타']){
  const button=btn(tab,()=>{if(active()){visit.bagTab=tab;update('')}});
  pressed(button,visit.bagTab===tab);tabs.append(button);
 }
 right.append(el('strong','','판매 목록'),el('p','','여기에 놓으면 즉시 판매됩니다.'),el('small','','마우스 아래에서 판매가를 확인하세요.'));
 for(const text of (visit.sales||[]).slice(-5).reverse())right.append(el('div','lm-sold',text));
 const grid=el('div','lm-grid ll-bag');
 const tip=el('div','lm-quote');tip.hidden=true;box.append(tip);
 function draggable(cell,data){
  const {uid,itemId,name,kind,row}=data;
  const quoted=host.price(kind,shop,itemId),source=row&&player.gear.inventory.find(x=>x.uid===uid);
  const reason=()=>{
   if(!active()||!quoted||host.price(kind,shop,itemId)!==quoted)return '판매 불가';
   if(kind==='misc')return player.loot?.[itemId]>0?'':'보유 수량 없음';
   if(!source||!player.gear.inventory.includes(source)||source.pending||(player.story?.id==='knife'&&uid===player.story.knifeUid))return '판매 불가';
   if(Object.values(player.gear.equipped).includes(uid))return '착용 중';
   if(organizer.protectedItem(player,slot,source))return '즐겨찾기 또는 판매 잠금';
   return '';
  };
  function settle(){
   if(reason())return;
   const commit=()=>{
    if(reason())return;
    const ok=host.perform(kind,{shop,uid,itemId,quoted});
    if(ok)visit.sales=[...(visit.sales||[]).slice(-4),name+'  +'+quoted+' 코인'];
    update(ok?'':'판매할 수 없는 아이템입니다.');
   };
   if(row?.option.protected)window.LeafOptions.confirmSale(source,name,()=>!reason(),name+' 판매 · '+quoted+' 코인',commit);
   else commit();
  }
  const inside=e=>{
   const hit=document.elementFromPoint(e.clientX,e.clientY);
   return hit&&right.contains(hit);
  };
  let drag;
  function cancel(){
   if(!drag)return;
   drag=null;tip.hidden=true;right.classList.remove('lm-over');cell.classList.remove('lm-dragging');
  }
  cell.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary||!active())return;
   drag={x:e.clientX,y:e.clientY,id:e.pointerId};
   cell.setPointerCapture(e.pointerId);
  });
  cell.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||!active())return;
   if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
   drag.moved=true;info.hide();cell.classList.add('lm-dragging');
   const over=inside(e),blocked=reason();
   right.classList.toggle('lm-over',!!over&&!blocked);
   tip.hidden=false;
   tip.textContent=name+' · '+(blocked||(over?'판매가 '+quoted+' 코인'+(row?.option.protected?' · 보호 확인':''):'판매 목록으로 이동'));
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
 if(visit.bagTab==='장비'){
  const view=organizer.sync(player,slot);
  const controls=organizer.controls({view,bag,items,grades,capacity,el,btn,pressed,list:left,active,refresh:()=>update('')});
  for(const row of controls.rows){
   const {i,uid}=row,name=items[i].name+(row.level?' +'+row.level:'');
   const cell=btn('',()=>controls.choose(row),'ll-cell');
   cell.setAttribute('aria-label',name);cell.append(glyph(i));grid.append(cell);
   if(row.worn)cell.append(el('small','lm-worn','착용'));
   info.attach(cell,active,()=>({...info.gear(player,slot,i,uid),help:'우클릭으로 관리 · 판매 목록으로 끌기'}));
   controls.decorate(cell,row);
   draggable(cell,{uid,itemId:ids[i],name,kind:'sell',row});
  }
  const bulk=organizer.sellButton({player,slot,shop,host,current:active,items,btn,done:update});
  if(bulk)right.append(bulk);
 }else{
  for(const [itemId,count] of Object.entries(player.loot||{})){
   if(!count||!host.price('misc',shop,itemId))continue;
   const {name}=LOOT_ITEMS[itemId],price=host.price('misc',shop,itemId);
   const cell=btn('',()=>{},'ll-cell lm-misc');
   cell.setAttribute('aria-label',name+' '+count+'개');
   cell.append(el('b','','◆'),el('small','',String(count)));grid.append(cell);
   info.attach(cell,active,()=>({title:name,tag:'기타',meta:'보유 '+count+'개 · 개당 '+price+' 코인',help:'한 번에 1개씩 판매'}));
   draggable(cell,{name,kind:'misc',itemId});
  }
 }
 left.append(grid);
 if(!grid.childElementCount)left.append(el('p','','표시할 아이템이 없어요.'));
};
