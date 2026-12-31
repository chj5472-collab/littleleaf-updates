'use strict';
// Receipts live only for the open counter. Never serialize them in a save.
window.LeafBuyback=(()=>{
 const visits=new WeakMap();
 const history=a=>visits.get(a)||[];
 function clear(a){visits.delete(a);delete a.buyback}
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 function record(a,kind,id,qty,cost,row){
  if(!positive(qty)||!positive(cost))return;
  const price=cost+Math.ceil(cost/10);
  if(!positive(price))return;
  const receipt={kind,id,qty,cost:price};
  if(row){receipt.row=JSON.parse(JSON.stringify(row));receipt.job=a.job}
  visits.set(a,[receipt,...history(a)]);
 }
 function title(r){
  if(r.row){
   const name=window.LeafFirstJob?.get(r.id)?.name||window.LeafGearUI?.rewardItem(r.id)?.name||r.id;
   const option=window.LeafOptions?.describe(r.row.options);
   return name+' +'+r.row.enhance+(option?.text?' · '+option.text:'');
  }
  return window.LeafConsumables?.catalog()[r.id]?.name||window.LeafMaterials?.get(r.id)?.name||
   (typeof LOOT_ITEMS!=='undefined'&&LOOT_ITEMS[r.id]?.name)||r.id;
 }
 function redeem(a,slot,r,current){
  const invalid='거래 내역을 다시 확인해 주세요.';
  if(!started||p!==a||slot!==activeCharacterSlot||!(a.hp>0)||window.leafLoading||
     !current()||!history(a).includes(r)||!positive(r.qty)||!positive(r.cost))return invalid;
  if(!Number.isSafeInteger(a.coins)||a.coins<r.cost)return '코인이 부족해요.';
  const before=history(a),coins=a.coins;
  let undo;
  if(r.kind==='gear'){
   const live=StoryLedger.session(a,slot),row=r.row;
   if(!live||r.qty!==1||!row?.uid||row.pending||row.itemId!==r.id||
      live.gear.inventory.some(i=>i.uid===row.uid))return invalid;
   const first=window.LeafFirstJob,eligible=first?.eligible(a);
   const adventurer=window.LeafEquipment.allIds.includes(r.id);
   const allowed=adventurer||first?.offer?.(r.id)||(eligible&&first?.get(r.id));
   if(r.job!==a.job||(a.job&&!eligible)||!allowed)return '현재 직업에서 사용할 수 없는 장비예요.';
   const carried=eligible&&adventurer,usage=window.LeafEquipment.bagUsage(a);
   if(carried?usage.stored>=live.model.capacity:usage.used>=live.model.capacity)
    return carried?'모험가 장비를 한 칸 비워 주세요.':'장비 가방에 한 칸을 비워 주세요.';
   live.gear.inventory.push(row);
   undo=()=>live.gear.inventory.pop();
  }else{
   const item=r.kind==='supply'&&window.LeafConsumables?.catalog()[r.id];
   const material=r.kind==='misc'&&window.LeafMaterials?.get(r.id);
   const bag=item?(r.id==='mixed_potion'?a:a.story.consumables?.counts):
    material?a.story.materials:r.kind==='misc'&&typeof LOOT_ITEMS!=='undefined'&&Object.hasOwn(LOOT_ITEMS,r.id)?a.loot:null;
   if(!bag)return invalid;
   const key=bag===a?'potions':r.id,old=bag[key],next=(old??0)+r.qty;
   if(!positive(next)||next>(item?.maxStack??Number.MAX_SAFE_INTEGER))return '보유 한도를 확인해 주세요.';
   bag[key]=next;
   undo=()=>{if(old===undefined)delete bag[key];else bag[key]=old};
  }
  a.coins-=r.cost;visits.set(a,before.filter(v=>v!==r));
  let saved=false;
  try{saved=save()!==false}catch{}
  if(!saved){
   a.coins=coins;visits.set(a,before);undo();return '저장하지 못해 재구매를 취소했어요.';
  }
  if(a.job&&r.row)window.LeafFirstJob.changed(a,true);
  else{hud();window.LeafWindows?.refresh()}
  window.LeafGearFeedback?.trade?.('buy');
  return '재구매 완료 · '+title(r);
 }
 function draw(root,current,repaint,message='',filter=()=>true,attach){
  const a=p,slot=activeCharacterSlot,receipts=history(a).filter(filter);
  const box=document.createElement('section');box.className='leaf-buyback';
  const head=document.createElement('strong'),status=document.createElement('p');
  head.textContent='재구매 · 수수료 10%　　보유 '+a.coins.toLocaleString()+' 코인';
  status.setAttribute('role','status');
  status.textContent=message||(receipts.length?'수수료 포함 가격입니다. 상점을 닫으면 목록이 사라져요.':'판매한 물건이 없어요.');
  box.append(head,status);
  for(const r of receipts){
   const b=document.createElement('button'),cost=document.createElement('b');
   b.type='button';b.textContent=title(r)+' × '+r.qty;
   cost.textContent=r.cost.toLocaleString()+' 코인';b.append(cost);
   b.onclick=e=>{
    if(!b.isConnected||e.detail>1||!current())return;
    repaint(redeem(a,slot,r,current));
   };
   attach?.(b,r);
   box.append(b);
  }
  root.replaceChildren(box);
 }
 return Object.freeze({record,redeem,draw,clear,hasReceipts:a=>history(a).length>0});
})();
