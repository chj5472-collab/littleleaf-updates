// Character-scoped integration for the development build.
// Uses the one existing character model. The caller owns prices and save transactions.
'use strict';
function attachLeafGearHost({ui,model,link,quote,changed,manualEquip,optionPolicy=null}){
 const {p:player,slot}=model,gear=player.gear;
 if(!gear||gear.version!==1||!Number.isInteger(slot)||slot<0||
    ![quote,changed,manualEquip].every(fn=>typeof fn==='function'))throw TypeError('장비 연결 설정을 확인하세요.');
 const {ids,campIds,slots,allIds:all}=window.LeafEquipment;
 const wind=['windhaven_weapon','windhaven_armor','windhaven_smith'];
 const onSite=target=>!wind.includes(target)||(typeof Story!=='undefined'&&Story.shopAt()?.target===target&&
  player===p&&slot===activeCharacterSlot);
 let shop=null,closed=false;
 const valid=()=>!closed&&!player.job&&gear===player.gear;
 function price(kind,counter,itemId){
  if(!valid()||shop!==counter||!shop)return null;
  if(wind.includes(shop)){
   const index=all.indexOf(itemId);
   if(!onSite(shop)||shop==='windhaven_smith'||!['buy','sell'].includes(kind)||index<0||
      (slots[index%slots.length]==='blade')!==(shop==='windhaven_weapon'))return null;
  }
  if(kind==='potion')return itemId==='potion'?1:null;
  if(kind==='misc'){
   const material=window.LeafMaterials?.get(itemId);
   if(material)return material.price;
   if(typeof LOOT_ITEMS==='undefined'||!Object.hasOwn(LOOT_ITEMS,itemId)||!LOOT_ITEMS[itemId]?.name)return null;
   const price=LOOT_ITEMS[itemId].price??1;
   return Number.isSafeInteger(price)&&price>0?price:null;
  }
  const stock=(shop==='camp'||wind.includes(shop))?campIds:ids;
  if(kind==='buy'?!stock.includes(itemId):kind!=='sell'||!all.includes(itemId))return null;
  const value=quote({kind,shop,itemId});
  return Number.isSafeInteger(value)&&value>0?value:null;
 }
 function open(at){
  if(!valid()||shop||!['duncan','camp','veron',...wind].includes(at.target)||!onSite(at.target)||!link.interact(at))return false;
  shop=at.target;return true;
 }
 function close(){
  if(!shop)return;
  shop=null;model.closeWindow();
 }
 function perform(kind,detail){
  if(!valid())return false;
  const {uid}=detail,row=model.bag().find(x=>x.uid===uid);
  let result;
  if(kind==='misc'||kind==='potion'){
   const {itemId,quoted,shop:counter,quantity=1}=detail;
   const unit=price(kind,counter,itemId);
   const bag=window.LeafMaterials?.get(itemId)?player.story?.materials:player.loot;
   const n=kind==='potion'?player.potions:bag?.[itemId];
   if(!unit||unit!==quoted||!Number.isSafeInteger(n)||!Number.isSafeInteger(quantity)||
      quantity<1||quantity>n||!Number.isSafeInteger(player.coins)||player.coins<0)return false;
   const total=unit*quantity;
   if(!Number.isSafeInteger(total)||!Number.isSafeInteger(player.coins+total))return false;
   if(kind==='potion')player.potions=n-quantity;
   else if(n===quantity)delete bag[itemId];
   else bag[itemId]=n-quantity;
   player.coins+=total;result=true;
  }else if(kind==='buy'||kind==='sell'){
   const itemId=kind==='sell'?row?.itemId:detail.itemId;
   const amount=price(kind,detail.shop,itemId);
   if(amount==null||amount!==detail.quoted)return false;
   if(!Number.isSafeInteger(player.coins)||player.coins<0)return false;
   if(kind==='sell'&&(!row||window.LeafBag?.protectedItem(player,slot,row)||
      !Number.isSafeInteger(player.coins+amount)||
      (uid===player.story?.knifeUid&&player.story.id==='knife')||
      (player.story?.chapter&&player.story.id==='gear'&&player.story.blades?.includes(uid))||
      window.LeafOptions&&!window.LeafOptions.maySell(row)))return false;
   result=kind==='sell'?model.sell(uid,amount):model.buy(itemId,amount);
  }else{
   if(shop||!row||!all.includes(row.itemId))return false;
   // The active knife quest already owns its UID-specific manual action.
   if(player.story?.id==='knife'&&player.story.status==='active'&&!player.story.count)return false;
   const part=slots[all.indexOf(row.itemId)%slots.length];
   if(kind==='equip'&&gear.equipped[part]!==uid){
    result=model.equip(uid);
    if(result)manualEquip({player,slot,uid,source:'manual'});
   }else if(kind==='unequip'&&gear.equipped[part]===uid)result=model.unequip(part);
  }
  if(!result)return false;
  // Opt-in by the character ledger only. Never roll when loading or fulfilling a quest.
  if(kind==='buy'&&optionPolicy)optionPolicy.acquired(result,'shop');
  changed({player,slot,kind,uid:result.uid??uid,shop});
  return true;
 }
 function forge(root,visiting){
  const counter=shop;
  // A real enhancement must stay bound to the same physical NPC and character.
  // Recheck after confirm and on settlement; preview sessions never use this host.
  const atNPC=()=>typeof Story!=='undefined'&&typeof p!=='undefined'&&
   typeof activeCharacterSlot!=='undefined'&&player===p&&slot===activeCharacterSlot&&Story.shopAt()?.target===counter;
  const current=()=>valid()&&shop===counter&&['duncan','windhaven_smith'].includes(counter)&&atNPC()&&visiting();
  if(!current())return null;
  return window.LeafForgeScreen.mount(root,{
   current,capacity:model.capacity,counterName:counter==='duncan'?'던컨':'바람결 마을 대장장이',
   start:()=>window.LeafForge.session({player,slot,current}),
   // The session already settled the cost and rank, even for a failed roll.
   settled:result=>changed({player,slot,kind:'forge',uid:result.uid,shop})
  });
 }
 function options(root,visiting){
  const counter=shop;
  const atNPC=()=>typeof Story!=='undefined'&&typeof p!=='undefined'&&
   typeof activeCharacterSlot!=='undefined'&&player===p&&slot===activeCharacterSlot&&Story.shopAt()?.target===counter;
  const current=()=>valid()&&shop===counter&&['duncan','camp','windhaven_smith'].includes(counter)&&atNPC()&&visiting();
  if(!optionPolicy||!current())return null;
  return window.LeafOptionScreen.mount(root,{
   current,counterName:counter==='duncan'?'던컨':counter==='camp'?'야영지 상인':'바람결 마을 대장장이',
   start:()=>optionPolicy.session({player,slot,current}),
   // Save the fee even if the new result is discarded. No second debit on replace.
   settled:result=>changed({player,slot,kind:'options',uid:result.uid,shop,phase:result.phase})
  });
 }
 const detach=ui.bind({player,slot,price,open,close,perform,forge,...(optionPolicy?{options}:{})});
 return ()=>{closed=true;detach();close()};
}

// jobs-data.js calculates base * attackPowerMultiplier(). Keep the original
// class calculation and add the weapon in the same units as its base.
if(typeof StoryLedger!=='undefined'&&typeof basicPower==='function'){
 const nativePower=basicPower,nativeMultiplier=attackPowerMultiplier;
 attackPowerMultiplier=function(){
  return nativeMultiplier()*(1+StoryLedger.bonus(p,activeCharacterSlot).attackPct/100);
 };
 basicPower=function(){
  const flat=StoryLedger.bonus(p,activeCharacterSlot).attackFlat;
  return nativePower()+(flat?flat*attackPowerMultiplier():0);
 };
}
