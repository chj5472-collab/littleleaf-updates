// Character-scoped integration for the development build.
// Uses the one existing character model. The caller owns prices and save transactions.
'use strict';
function attachLeafGearHost({ui,model,link,quote,changed,manualEquip,optionPolicy=null}){
 const {p:player,slot}=model,gear=player.gear;
 if(!gear||gear.version!==1||!Number.isInteger(slot)||slot<0||
    ![quote,changed,manualEquip].every(fn=>typeof fn==='function'))throw TypeError('장비 연결 설정을 확인하세요.');
 const {stockedBy,slots,allIds:all}=window.LeafEquipment;
 const wind=['windhaven_weapon','windhaven_armor','windhaven_smith'];
 const onSite=target=>!wind.includes(target)||(typeof Story!=='undefined'&&Story.shopAt()?.target===target&&
  player===p&&slot===activeCharacterSlot);
 let shop=null,scene=null,closed=false,city=null,tool=null,expedition=null;
 const job=player.job;
 const atCity=at=>player===p&&slot===activeCharacterSlot&&started&&!window.leafLoading&&!menuOpen&&
  window.LeafEquipment.cityDesk(at,MAPS[player.map],player)&&Story.shopAt()===at;
 const atTool=at=>player===p&&slot===activeCharacterSlot&&started&&player.hp>0&&!window.leafLoading&&!menuOpen&&
  at.target==='life_'+at.toolKind&&at.scene===MAPS[player.map]?.storyId&&
  ['mine','gather','explore'].includes(at.toolKind)&&window.LeafLife?.atTool?.(at.toolKind);
 const atExpedition=at=>player===p&&slot===activeCharacterSlot&&window.LeafExpeditionShop?.counter?.()===at;
 const valid=()=>!closed&&player.job===job&&gear===player.gear&&
  (!expedition||expedition.second===player.secondJob&&atExpedition(expedition.at))&&
  (!tool||tool.map===MAPS[player.map]&&tool.second===player.secondJob&&atTool(tool.at))&&
  (!city||city.map===MAPS[player.map]&&city.second===player.secondJob&&atCity(city.at));
 function price(kind,counter,itemId){
  if(!valid()||shop!==counter||!shop||(tool||expedition)&&kind==='buy')return null;
  const offer=window.LeafFirstJob?.offer?.(itemId);
  if(wind.includes(shop)&&(!onSite(shop)||Story.shopAt()?.scene!==scene||shop==='windhaven_smith'))return null;
  // Registered materials use the same sell tab, but are never equipment stock.
  if(kind==='misc'){
   const material=window.LeafMaterials?.get(itemId);
   if(material)return material.price;
  }
  if(kind==='sell'&&offer)return offer.sell;
  if(kind==='buy'&&city)return stockedBy(shop,itemId,scene,player)?offer.buy:null;
  if(kind==='buy'&&scene==='caldeonCity')return stockedBy(shop,itemId,scene)?offer.buy:null;
  if(wind.includes(shop)){
   const index=all.indexOf(itemId);
   if(!['buy','sell'].includes(kind)||index<0||
      (kind==='buy'&&(slots[index%slots.length]==='blade')!==(shop==='windhaven_weapon')))return null;
  }
  if(kind==='potion')return itemId==='potion'?1:null;
  if(kind==='misc'){
   if(typeof LOOT_ITEMS==='undefined'||!Object.hasOwn(LOOT_ITEMS,itemId)||!LOOT_ITEMS[itemId]?.name)return null;
   const price=LOOT_ITEMS[itemId].price??1;
   return Number.isSafeInteger(price)&&price>0?price:null;
  }
  if(kind==='buy'?!stockedBy(shop,itemId):kind!=='sell'||!all.includes(itemId))return null;
  const value=quote({kind,shop,itemId});
  return Number.isSafeInteger(value)&&value>0?value:null;
 }
 function open(at){
  if(!valid()||shop)return false;
  if(at?.expedition){
   if(at.replay||!atExpedition(at)||!model.openShop({shop:at.target,scene:at.scene}))return false;
   expedition={at,second:player.secondJob};
   scene=at.scene;shop=at.target;return true;
  }
  if(at?.toolKind){
   if(at.replay||!atTool(at)||!model.openShop({shop:at.target,scene:at.scene}))return false;
   tool={at,map:MAPS[player.map],second:player.secondJob};
   scene=at.scene;shop=at.target;return true;
  }
  if(at?.cityMarket){
   if(!['weapon','armor'].includes(at.kind)||!atCity(at)||at.replay||
      !model.openShop({shop:at.target,scene:at.scene}))return false;
   city={at,map:MAPS[player.map],second:player.secondJob};
   scene=at.scene;shop=at.target;return true;
  }
  if(!['duncan','camp','veron',...wind].includes(at?.target)||!onSite(at.target))return false;
  if(job){
   const map=typeof MAPS!=='undefined'?MAPS[player.map]:null;
   if(!window.LeafEquipment.promotedDesk(at,map)||Story.shopAt()?.scene!==at.scene)return false;
  }
  if(!link.interact(at))return false;
  scene=at.scene;shop=at.target;return true;
 }
 function close(){
  if(!shop)return;
  shop=scene=city=tool=expedition=null;model.closeWindow();
 }
 function soldLessonPair(row){
  const a=player.story;
  if(shop==='duncan'&&a?.id==='veronTrade'&&a.status==='active'&&a.count===0&&
     a.saleIds?.includes(row.uid)&&['farm_pants','hill_leaf_pants'].includes(row.itemId)&&
     (!window.LeafOptions||LeafOptions.describe(row.options).rank===1)){
   a.saleIds=[];a.count=1;
  }
 }
 function perform(kind,detail){
  if(expedition||!valid()||shop&&window.LeafWindows&&Story.shopAt()?.target!==shop)return false;
  const {uid}=detail,row=model.bag().find(x=>x.uid===uid);
  const balance=player.coins;
  let result,notify;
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
   if(kind==='potion')window.LeafBuyback?.record(player,'supply','mixed_potion',quantity,total);
   else window.LeafBuyback?.record(player,'misc',itemId,quantity,total);
  }else if(kind==='buy'||kind==='sell'){
   const itemId=kind==='sell'?row?.itemId:detail.itemId;
   const amount=price(kind,detail.shop,itemId);
   if(amount==null||amount!==detail.quoted)return false;
   if(!Number.isSafeInteger(player.coins)||player.coins<0)return false;
   if(kind==='sell'&&(!row||window.LeafBag?.protectedItem(player,slot,row)||
      !Number.isSafeInteger(player.coins+amount)||
      uid===window.LeafEquipment.lessonKnifeUid(player.story)||
      (player.story?.chapter&&player.story.id==='gear'&&player.story.blades?.includes(uid))||
      window.LeafOptions&&!window.LeafOptions.maySell(row)))return false;
   result=kind==='sell'?model.sell(uid,amount):model.buy(itemId,amount);
  }else{
   if(job||shop||!row||!all.includes(row.itemId))return false;
   // The active knife quest already owns its UID-specific manual action.
   if(player.story?.id==='knife'&&player.story.status==='active'&&!player.story.count)return false;
   const part=slots[all.indexOf(row.itemId)%slots.length];
   notify=window.LeafGearFeedback?.watch?.(player,slot);
   if(kind==='equip'&&gear.equipped[part]!==uid){
    result=model.equip(uid);
    if(result&&part==='blade'&&player.story?.journal?.windhaven?.broomEquipped)
     player.story.journal.windhaven.broomEquipped=false;
    if(result)manualEquip({player,slot,uid,source:'manual'});
   }else if(kind==='unequip'&&gear.equipped[part]===uid)result=model.unequip(part);
  }
  if(!result)return false;
  // Opt-in by the character ledger only. Never roll when loading or fulfilling a quest.
  if(kind==='sell'){
   window.LeafBuyback?.record(player,'gear',row.itemId,1,detail.quoted,row);
   soldLessonPair(row);
  }
  const a=player.story;
  if(a?.id==='veronTrade'&&a.status==='active'){
   if(kind==='buy'&&shop==='duncan'&&a.count===1&&result.itemId==='straw_hat'){
    a.hatUid=result.uid;a.count=2;
   }
   if(kind==='equip'&&a.count===2&&a.hatUid===uid&&gear.equipped.hat===uid)a.count=3;
  }
  if(kind==='buy'&&optionPolicy)optionPolicy.acquired(result,'shop');
  changed({player,slot,kind,uid:result.uid??uid,shop});
  if(kind==='buy')window.LeafGearFeedback?.trade?.('buy');
  else if(['sell','misc','potion'].includes(kind))window.LeafGearFeedback?.trade?.('sell',player.coins-balance);
  notify?.(kind==='equip'?'장비 장착':'장비 해제');
  return true;
 }
 function workshopName(counter){
  if(counter==='duncan')return '던컨';
  if(counter==='camp')return '야영지 상인';
  const desk=Story.shopAt();
  return desk?.scene==='caldeonCity'?desk.name:'바람결 마을 대장장이';
 }
 function tutorialTarget(counter,questId){
  const q=window.LeafChapter?.current?.();
  if(!questId||counter!=='windhaven_smith'||q?.id!==questId||q.targetNpcId!==counter)return null;
  return gear.inventory.find(r=>r.uid===player.story?.forgeBladeUid&&!r.pending)?.uid;
 }
 function jobItem(row){
  const api=window.LeafFirstJob,item=api.get(row.itemId),plan=api.plan(item);
  return {name:item.name,label:'Lv. '+plan.level,stat:plan.stat,
   icon(){
    const canvas=api.icon(item);
    canvas.classList.add('lf-icon');canvas.style.setProperty('background','none','important');
    return canvas;
   }};
 }
 function forge(root,visiting,tips){
  const counter=shop;
  // A real enhancement must stay bound to the same physical NPC and character.
  // Recheck after confirm and on settlement; preview sessions never use this host.
  const atNPC=()=>typeof Story!=='undefined'&&typeof p!=='undefined'&&
   typeof activeCharacterSlot!=='undefined'&&player===p&&slot===activeCharacterSlot&&Story.shopAt()?.target===counter;
  const current=()=>valid()&&shop===counter&&['duncan','windhaven_smith'].includes(counter)&&atNPC()&&visiting();
  if(!current())return null;
  const lessonUid=tutorialTarget(counter,window.LeafWindhaven?.smithId);
  const optionLesson=tutorialTarget(counter,window.LeafWindhaven?.optionId);
  return window.LeafForgeScreen.mount(root,{
   tips,lessonUid,jobItem:job?jobItem:null,optionLesson,
   current,capacity:model.capacity,counterName:workshopName(counter),
   // The tutorial saves its quest credit and first upgrade together below.
   start:()=>window.LeafForge.session({player,slot,current,lessonUid,first:!!job,
    persist:typeof save==='function'?(ticket,success)=>{
     if(lessonUid&&ticket.uid===lessonUid&&success&&ticket.level===0)
      return window.LeafChapter.record('enhance',ticket.itemId,{uid:ticket.uid});
     return save();
    }:null}),
   // The session already settled the cost and rank, even for a failed roll.
   settled:result=>{
    changed({player,slot,kind:'forge',uid:result.uid,shop,persisted:result.persisted});
   }
  });
 }
 function options(root,visiting,tips){
  const counter=shop;
  const atNPC=()=>typeof Story!=='undefined'&&typeof p!=='undefined'&&
   typeof activeCharacterSlot!=='undefined'&&player===p&&slot===activeCharacterSlot&&Story.shopAt()?.target===counter;
  const current=()=>valid()&&shop===counter&&['duncan','camp','windhaven_smith'].includes(counter)&&atNPC()&&visiting();
  if(!optionPolicy||!current())return null;
  const lessonUid=tutorialTarget(counter,window.LeafWindhaven?.optionId);
  return window.LeafOptionScreen.mount(root,{
   tips,lessonUid,jobItem:job?jobItem:null,
   current,counterName:workshopName(counter),
   start:()=>optionPolicy.session({player,slot,current,lessonUid,first:!!job,
    persist:typeof save==='function'?(phase,result)=>{
     if(lessonUid&&result.uid===lessonUid&&phase==='replace')
      return window.LeafChapter.record('option','steel_hunting_knife',{uid:lessonUid,phase,
       before:result.before.text,after:result.after.text});
     return save();
    }:null}),
   // Save the fee even if the new result is discarded. No second debit on replace.
   settled:result=>{
    changed({player,slot,kind:'options',uid:result.uid,shop,phase:result.phase,persisted:result.persisted});
   }
  });
 }
 // Validate the complete basket again before changing any inventory.
 function checkout(counter,cart){
  if(!valid()||!shop||shop!==counter||player!==p||slot!==activeCharacterSlot||
     !started||!(player.hp>0)||window.leafLoading||(!tool&&!expedition&&Story.shopAt()?.target!==shop)||
     !cart.length||!Number.isSafeInteger(player.coins)||player.coins<0)return false;
  const keys=new Set(),rows=[],stacks=[],supplies=[],a=player.story;
  let total=0;
  for(const line of cart){
   const {kind,itemId,uid,quantity,quoted,source,count,signature}=line;
   if(expedition&&kind==='supply'){supplies.push(line);continue}
   if(expedition&&kind==='potion')return false;
   const key=kind+':'+(kind==='sell'?uid:itemId);
   if(keys.has(key)||!['sell','potion','misc'].includes(kind)||!quoted||
      price(kind,shop,itemId)!==quoted||!Number.isSafeInteger(quantity)||quantity<1)return false;
   keys.add(key);total+=quantity*quoted;
   if(kind==='sell'){
    const row=model.bag().find(r=>r.uid===uid);
    if(!row||row!==source||row.itemId!==itemId||quantity!==1||
       signature!==JSON.stringify([row.options,row.enhance])||
       player.gear.firstPresets?.some(group=>group?.pieces?.some(piece=>piece?.uid===uid))||
       uid===window.LeafEquipment.lessonKnifeUid(a)||(a?.chapter&&a.id==='gear'&&a.blades?.includes(uid))||
       window.LeafBag?.protectedItem(player,slot,row)||window.LeafOptions&&!LeafOptions.maySell(row))return false;
    rows.push(row);
   }else{
    const potion=kind==='potion',bag=potion?player:window.LeafMaterials?.get(itemId)?a?.materials:player.loot;
    const prop=potion?'potions':itemId;
    if(!Number.isSafeInteger(count)||bag?.[prop]!==count||quantity>count)return false;
    stacks.push({bag,prop,potion,quantity,amount:quantity*quoted});
   }
  }
  // An expedition cart can mix all three tabs. Stage gear and loot first.
  // The consumables ledger validates every stack and saves the whole sale
  // together. Restore original references on a stale stack or failed save.
  const before=expedition&&{coins:player.coins,potions:player.potions,consumables:a.consumables,
   gear:gear.inventory.slice(),counts:stacks.map(s=>s.bag[s.prop]),known:gear.collection.length,
   grades:gear.bestGrades,previous:{...gear.bestGrades}};
  if(!Number.isSafeInteger(player.coins+total)||rows.length&&!model.discardBatch(rows))return false;
  player.coins+=total;
  for(const {bag,prop,potion,quantity} of stacks){
   bag[prop]-=quantity;
   if(!potion&&!bag[prop])delete bag[prop];
  }
  if(expedition){
   const town=expedition.at.expedition==='smith'?'road':scene;
   // Free slots may admit pending drops. Persist their collection entries
   // together with the sale, and roll those back if validation or save fails.
   const collected=model.collectPending();
   let saved=false;
   try{saved=supplies.length?window.LeafConsumables.sellBasket(supplies,slot,town,false).ok:save()!==false}
   catch{saved=false}
   if(!saved){
    player.coins=before.coins;player.potions=before.potions;a.consumables=before.consumables;
    gear.inventory.splice(0,gear.inventory.length,...before.gear);
    for(const row of collected)row.pending=true;
    gear.collection.length=before.known;
    if(before.grades){
     for(const id of Object.keys(before.grades))if(!Object.hasOwn(before.previous,id))delete before.grades[id];
     Object.assign(before.grades,before.previous);
    }else delete gear.bestGrades;
    stacks.forEach(({bag,prop},i)=>bag[prop]=before.counts[i]);
    return false;
   }
  }
  for(const {prop,potion,quantity,amount} of stacks){
   window.LeafBuyback?.record(player,potion?'supply':'misc',potion?'mixed_potion':prop,quantity,amount);
  }
  for(const row of rows){
   window.LeafBuyback?.record(player,'gear',row.itemId,1,price('sell',shop,row.itemId),row);
   soldLessonPair(row);
  }
  changed({player,slot,kind:'sell',shop,uids:rows.map(r=>r.uid),persisted:!!expedition});
  window.LeafGearFeedback?.trade?.('sell',expedition?player.coins-before.coins:total);
  return true;
 }
 function batchSale(counter,ticket,uids){
  if(!valid()||!shop||shop!==counter||player!==p||slot!==activeCharacterSlot||
     !started||!(player.hp>0)||window.leafLoading||Story.shopAt()?.target!==shop)return false;
  if(!window.LeafBag.settleSale(model,id=>price('sell',shop,id),false,ticket,uids))return false;
  changed({player,slot,kind:'sell',shop,uids});
  return true;
 }
 const detach=ui.bind({player,slot,price,open,close,perform,forge,batchSale,checkout,...(optionPolicy?{options}:{})});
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

if(typeof incomingDamage==='function'){
 const originalDamage=incomingDamage;
 // Carry fractional mitigation so a 1% roll also works against small hits.
 const remainder=new WeakMap();
 incomingDamage=function(raw){
  const amount=originalDamage(raw),reduce=p.job?window.LeafFirstJob?.stat(p,'reduce'):window.LeafEquipment.equippedBase(p,'pants');
  if(!reduce||amount<=1)return amount;
  const credit=amount*reduce+(remainder.get(p)||0);
  remainder.set(p,credit%100);
  return Math.max(1,amount-Math.floor(credit/100));
 };
}

// The official build owns the weapon motion, hit frames, and skill definitions.
// Read the active loadout at use time, including after switching character slots.
if(window.LeafFirstJob&&typeof JOB_ITEMS!=='undefined'){
 const first=window.LeafFirstJob,stat=k=>first.stat(p,k);
 const hurt=incomingDamage,cast=castJobSkill,shield=summonIceShield,nativeChange=changeEquipment;

 incomingDamage=function(raw){
  if(!first.eligible(p))return hurt(raw);
  const amount=hurt(raw-first.defenseBonus(p,defense()));
  if(amount>0&&stat('brace')&&!Story.god)first.load(p).buffs.brace=3;
  return amount;
 };
 castJobSkill=function(id){
  const before=jobCooldowns[id]||0,result=cast(id);
  if(jobCooldowns[id]>before&&stat('cooldown'))jobCooldowns[id]*=1-stat('cooldown')/100;
  return result;
 };
 summonIceShield=function(rank){
  shield(rank);if(iceShield)iceShield.capacity*=1+stat('shield')/100;
 };
 changeEquipment=function(part,value){
  if(part==='weapon'&&first.advanced?.(p)&&value!==first.kitFor(p))return false;
  let notify;
  if(first.eligible(p)&&started&&!window.leafLoading&&['inventory','character'].includes(menuOpen)&&
     (part==='weapon'&&(value===null||Object.hasOwn(currentWeapons(),value))||
      part==='armor'&&typeof value==='boolean'&&(!value||currentArmor()))){
   notify=window.LeafGearFeedback?.watch?.(p,activeCharacterSlot);
   first.clear(p,part==='weapon'?'weapon':'shirt');
  }
  const result=nativeChange(part,value);
  if(result)notify?.(value?'장비 장착':'장비 해제');
  return result;
 };
 for(const job of window.LeafFirstJobDrops.jobs)for(const item of Object.values(JOB_ITEMS[job])){
  const {interval,range}=item;
  Object.defineProperties(item,{
   interval:{configurable:true,enumerable:true,get:()=>p?.job===job?interval/(1+stat('speed')/100):interval},
   range:{configurable:true,enumerable:true,get:()=>p?.job===job?Math.round(range*(1+stat('range')/100)):range}
  });
 }
}
