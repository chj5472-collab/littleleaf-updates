// Opt-in integration for ①. Never included by the game bootstrap.
// Uses the one existing character model. The caller owns prices and save transactions.
'use strict';
function attachLeafGearHost({ui,model,link,quote,changed,manualEquip}){
 const {p:player,slot}=model,gear=player.gear;
 if(!gear||gear.version!==1||!Number.isInteger(slot)||slot<0||
    ![quote,changed,manualEquip].every(fn=>typeof fn==='function'))throw TypeError('장비 연결 설정을 확인하세요.');
 const {ids,campIds,slots}=window.LeafEquipment;
 const all=[...ids,...campIds];
 let shop=null,closed=false;
 const valid=()=>!closed&&!player.job&&gear===player.gear;
 function price(kind,counter,itemId){
  if(!valid()||shop!==counter||!shop)return null;
  const stock=shop==='camp'?campIds:ids;
  if(kind==='buy'?!stock.includes(itemId):kind!=='sell'||!all.includes(itemId))return null;
  const value=quote({kind,shop,itemId});
  return Number.isSafeInteger(value)&&value>0?value:null;
 }
 function open(at){
  if(!valid()||shop||!['duncan','camp'].includes(at.target)||!link.interact(at))return false;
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
  if(kind==='buy'||kind==='sell'){
   const itemId=kind==='sell'?row?.itemId:detail.itemId;
   const amount=price(kind,detail.shop,itemId);
   if(amount==null||amount!==detail.quoted)return false;
   if(kind==='sell'&&!Number.isSafeInteger(player.coins+amount))return false;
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
  changed({player,slot,kind,uid:result.uid??uid,shop});
  return true;
 }
 const detach=ui.bind({player,slot,price,open,close,perform});
 return ()=>{closed=true;detach();close()};
}
