'use strict';
window.LeafConsumables=(()=>{
 const mixed='mixed_potion';
 const rows=[
  ['small_hp_potion','작은 체력 물약',5,1,50,0],
  ['small_mp_potion','작은 마나 물약',5,1,0,50],
  ['hp_potion','체력 물약',10,3,150,0],
  ['mp_potion','마나 물약',10,3,0,150],
  [mixed,'혼합 물약',8,2,50,50],
  ['return_sunleaf','햇살잎 마을 귀환 주문서',15,3,0,0,'sunleaf'],
  ['return_windhaven','바람결 마을 귀환 주문서',15,3,0,0,'windhaven'],
  ['return_caldeon','칼데온 귀환 주문서',15,3,0,0,'caldeonCity'],
  ['return_boriyeoul','보리여울 마을 귀환 주문서',15,3,0,0,'boriyeoul'],
  ['return_nearest','가까운 마을 귀환 주문서',10,2,0,0,'nearest']
 ];
 const catalog=Object.freeze(Object.fromEntries(rows.map(([id,name,buy,sell,hp,mp,town])=>
  [id,Object.freeze({id,name,buy,sell,hp,mp,town:town||null,group:town?'scroll':'potion',
   maxStack:town?99:999,cooldownMs:town?10000:0})])));
 // Slot zero is restored and saved by the engine before the inventory UI loads.
 // Reserve supply actions now, retaining the original mixed potion and scroll keys.
 const controlKey=id=>id===mixed?'potion':'supply_'+(id==='return_windhaven'?'return_windvale':id);
 const defaultBindings=Object.freeze(Object.fromEntries(Object.keys(catalog)
  .filter(id=>id!==mixed).map(id=>[controlKey(id),null])));
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const fail=(code,message)=>({ok:false,code,message});
 const trial=()=>typeof StoryTrial!=='undefined'&&StoryTrial.active();
 const owner=()=>typeof p!=='undefined'&&p?.story&&Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&!trial();
 const canonical=id=>id==='return_windvale'?'return_windhaven':id;
 function data(readOnly=false){
  let d=p.story.consumables||{version:1,counts:{},until:{},visited:{}};
  if(readOnly)d={...d,counts:{...d.counts},visited:{...d.visited}};
  // Older inventories can predate visit stamps or the shared scroll timer.
  // A preview must never repair the original ledger in place.
  d.counts??={};d.visited??={};d.until??={};
  const c=d.counts,v=d.visited;
  if(valid(c.return_windvale)){
   c.return_windhaven=(c.return_windhaven||0)+c.return_windvale;
   delete c.return_windvale;
  }
  if(v.windvale)v.windhaven=true;
  delete v.windvale;
  return d;
 }
 const count=(d,id)=>{const n=id===mixed?p.potions:d.counts[id];return valid(n)?n:0};
 function set(d,id,n){
  if(id===mixed)p.potions=n;else d.counts[id]=n;
  p.story.consumables=d;
 }
 const townAt=m=>{
  if(m?.storyId==='village')return 'sunleaf';
  if(m?.storyId==='windhaven'||m?.storyId==='windvale')return 'windhaven';
  if(m?.storyId==='caldeonCity'||m?.storyId==='boriyeoul')return m.storyId;
  return null;
 };
 function arrive(){
  if(!owner())return;
  const map=MAPS[p.map],town=map?.journey?.i===0||map?.finale?.stage===0?map.storyId:townAt(map);
  if(!town)return;
  const d=data();
  d.visited[town]=true;p.story.consumables=d;
  // Older saves may already have visited the village before this gift existed.
  if(town==='boriyeoul'&&!d.boriyeoulGift){
   const id='return_boriyeoul',n=count(d,id);
   if(n>=catalog[id].maxStack)return;
   set(d,id,n+1);d.boriyeoulGift=true;
   if(typeof msg==='function')msg(catalog[id].name+' 1장 획득');
  }
 }
 function shop(){
  if(MAPS[p.map]?.finale?.stage===0&&Math.abs(p.x-400)<=98&&Math.abs(p.y-GROUND)<20)return 'road';
  if(window.LeafRoads?.atSmith?.())return 'road';
  const desk=Story.shopAt(),target=desk?.target,map=MAPS[p.map],town=townAt(map);
  if(desk?.generalStore&&desk.scene===map?.storyId&&map.shops?.includes(desk))return map.storyId;
  if(target==='caldeon_potion'&&map?.storyId==='caldeonCity')return 'caldeon';
  if(town==='sunleaf'&&target==='mia'||town==='windhaven'&&['windhaven_general','windhaven','windvale'].includes(target))return town;
  if(target==='camp'&&map?.storyId==='camp')return 'camp';
  return null;
 }
 function stocked(id,at,d){
  if(!at)return false;
  const {town,group}=catalog[id];
  // The outbound voyage is one way. A promoted visitor can buy the return
  // scroll abroad, using the same destination check as the inventory.
  if(town==='windhaven'&&(at==='caldeon'||at==='boriyeoul'||at==='road'||MAPS[p.map]?.cityDistrict==='market'||MAPS[p.map]?.finale?.stage===0))
   return !!p.job&&p.level>=10&&destination(town,d)!=null;
  if(at==='caldeon')return group==='potion'||town==='caldeonCity'||town==='nearest';
  if(at==='camp')return group==='potion'||town==='windhaven'||town==='nearest';
  return !town||town==='nearest'||town===at;
 }
 function snapshot(){
  if(!owner()||!started)return {slot:null,counts:{},remainingMs:{potion:0,scroll:0},shop:null,stock:[]};
  const d=data(),at=shop(),now=Date.now(),ids=Object.keys(catalog);
  return {slot:activeCharacterSlot,coins:p.coins,shop:at,stock:ids.filter(id=>stocked(id,at,d)),
   counts:Object.fromEntries(ids.map(id=>[id,count(d,id)])),
   remainingMs:{potion:0,scroll:Math.max(0,(d.until.scroll||0)-now)}};
 }
 function check(id,slot){
  if(!owner()||slot!==activeCharacterSlot||!started||window.leafLoading||!(p.hp>0))
   return fail('unavailable','지금은 사용할 수 없어요.');
  if(typeof id!=='string'||!Object.hasOwn(catalog,id))return fail('unknown','아이템을 찾지 못했어요.');
 }
 function done(message){save();hud();window.LeafWindows?.refresh();return {ok:true,code:'ok',message}}
 const manaLesson=(id,step)=>id==='mp_potion'&&p.story.id==='miaMana'&&p.story.status==='active'&&p.story.count===step;
 function giveWindhavenScroll(){
  const d=data(),id='return_windhaven',n=count(d,id);
  if(n>=catalog[id].maxStack)return false;
  set(d,id,n+1);return true;
 }
 const reserved=id=>id==='return_windhaven'&&window.LeafChapter?.awaitingScroll?.();
 function trade(buy,id,n,slot){
  id=canonical(id);
  const invalid=check(id,slot);if(invalid)return invalid;
  if(!valid(n)||!n)return fail('quantity','수량을 확인해 주세요.');
  const at=shop(),item=catalog[id],d=data(true);
  if(!at||buy&&!stocked(id,at,d))return fail('shop','이곳에서는 거래할 수 없어요.');
  const old=count(d,id),next=old+(buy?n:-n);

  if(next<0||buy&&next>item.maxStack)return fail('stack','보유 수량과 최대 수량을 확인해 주세요.');
  if(!buy&&!next&&reserved(id))return fail('lesson','레온과 만나려면 주문서 한 장이 필요해요.');
  if(!buy&&!next&&(manaLesson(id,1)||id===mixed&&p.story.id==='heal'&&p.story.status==='active'&&!p.story.count))
   return fail('lesson','수업에 쓸 물약 한 개를 남겨 주세요.');
  const coins=p.coins+(buy?-item.buy:item.sell)*n;
  if(!valid(p.coins)||!valid(coins))return fail('coins','거래 가능한 코인을 확인해 주세요.');
  const before={data:p.story.consumables,potions:p.potions,coins:p.coins};
  const lesson=buy&&at==='sunleaf'&&manaLesson(id,0);
  set(d,id,next);p.coins=coins;
  if(lesson)p.story.count=1;
  if(save()===false){
   p.story.consumables=before.data;p.potions=before.potions;p.coins=before.coins;
   if(lesson)p.story.count=0;
   return fail('save','저장하지 못해 거래를 취소했어요.');
  }
  if(!buy)window.LeafBuyback?.record(p,'supply',id,n,item.sell*n);
  hud();window.LeafWindows?.refresh();
  window.LeafGearFeedback?.trade?.(buy?'buy':'sell',(buy?item.buy:item.sell)*n);
  return {ok:true,code:'ok',message:item.name+' '+n+'개 '+(buy?'구매':'판매')};
 }
 // Atomic cart checkout: no partial sale, duplicate lines or stale quantities.
 function sellBasket(cart,slot,expectedShop,notify=true){
  if(!Array.isArray(cart)||!cart.length||!expectedShop||!owner()||shop()!==expectedShop)
   return fail('shop','거래 목록을 다시 확인해 주세요.');
  const d=data(true),seen=new Set(),before={data:p.story.consumables,potions:p.potions,coins:p.coins};
  let total=0;
  for(const e of cart){
   if(!e||e.kind!=='supply'||check(e.itemId,slot)||seen.has(e.itemId))return fail('item','거래 목록을 다시 확인해 주세요.');
   const item=catalog[e.itemId],n=count(d,e.itemId);
   if(e.count!==n||e.quoted!==item.sell||!valid(e.quantity)||!e.quantity||e.quantity>n)
    return fail('quantity','보유 수량과 가격을 다시 확인해 주세요.');
   if(e.quantity===n&&reserved(e.itemId))return fail('lesson','레온과 만나려면 주문서 한 장이 필요해요.');
   if(e.quantity===n&&(manaLesson(e.itemId,1)||e.itemId===mixed&&p.story.id==='heal'&&p.story.status==='active'&&!p.story.count))
    return fail('lesson','수업에 쓸 물약 한 개를 남겨 주세요.');
   seen.add(e.itemId);total+=e.quantity*item.sell;
  }
  if(!valid(total)||!valid(p.coins)||!valid(p.coins+total))return fail('coins','거래 가능한 코인을 확인해 주세요.');
  for(const e of cart)set(d,e.itemId,e.count-e.quantity);
  p.coins+=total;
  if(save()===false){
   p.story.consumables=before.data;p.potions=before.potions;p.coins=before.coins;
   return fail('save','저장하지 못해 판매를 취소했어요.');
  }
  for(const e of cart)window.LeafBuyback?.record(p,'supply',e.itemId,e.quantity,e.quoted*e.quantity);
  // A mixed expedition cart refreshes and announces its whole sale once.
  if(notify){hud();window.LeafWindows?.refresh();window.LeafGearFeedback?.trade?.('sell',total)}
  return {ok:true,code:'ok',message:''};
 }
 // A named scroll crosses sea routes and disconnected fields without opening any portals.
 function eligible(index,d){
  const map=MAPS[index],name=townAt(map);
  if(!name||index===p.map||map.closed||map.returnBlocked||window.LeafSprings?.dry(map))return false;
  if(name==='sunleaf'&&p.story.history?.alarm)return false;
  // Older characters may have registered a spring or sailed before visits were recorded.
  return !!(d.visited[name]||p.story.springs?.active?.[map.spring?.id]||
    name==='windhaven'&&p.story.journal?.windhaven?.arrivedJob);
 }
 function destination(town,d,origin=p.map){
  const here=MAPS[p.map],current=townAt(here);
  if(town!=='nearest'){
   if(current===town)return;
   const target=town==='sunleaf'?Story.ids.village:town==='windhaven'?Story.ids?.windhaven??Story.ids?.windvale:Story.ids[town];
   if(townAt(MAPS[target])===town&&eligible(target,d))return target;
   return;
  }
  if(current)return;
  if(here.finale)return window.LeafExpeditionShop?.home(here,d);
  let harvestHome;
  if(here.journey){
   const home=window.LeafRoads?.home(),hub=MAPS[home];
   if(!hub||home===p.map)return;
   if(!hub.closed&&!hub.returnBlocked&&!window.LeafSprings?.dry(hub)&&
      (d.visited[hub.storyId]||p.story.springs?.active?.[hub.spring?.id])){
    // The harvest route shares one journey key across two towns. Compare both by open links.
    if(!here.harvest||!here.returnLinks?.length)return home;
    harvestHome=home;
   }
  }
  // Only nearest-town scrolls measure distance along currently open links.
  const seen=new Set([origin]),queue=[origin];
  for(let i=0;i<queue.length;i++){
   const index=queue[i],map=MAPS[index];
   if(index===harvestHome||eligible(index,d))return index;
   const links=Array.isArray(map.returnLinks)?map.returnLinks.slice():[];
   if(window.LeafChapter?.travel?.()){
    for(const e of map.fieldLinks||[])if(LeafChapter.open(e))links.push(e.to);
   }else if(i===0&&Story.here()&&!links.length)links.push(Story.exit());
   for(const key of links){
    const to=typeof key==='string'?(['windvale','windhaven'].includes(key)?Story.ids.windhaven??Story.ids.windvale:Story.ids[key]):key,next=MAPS[to];
    if(!valid(to)||seen.has(to)||!next?.storyId||next.closed||next.returnBlocked)continue;
    if(next.storyId==='village'&&(p.story.history?.alarm||['fire','ruins'].includes(map.storyId)))continue;
    seen.add(to);queue.push(to);
   }
  }
  // On isolated maps prefer the last registered spring, then a known mainland town.
  const last=p.story.springs?.last;
  if(last){
   const index=MAPS.findIndex(m=>m?.spring?.id===last);
   if(eligible(index,d))return index;
  }
  return destination('windhaven',d)??destination('sunleaf',d);
 }
 function prepare(id,slot,preview){
  id=canonical(id);
  const invalid=check(id,slot);if(invalid)return invalid;
  // The journal may show the inventory route before the player closes it.
  // Consuming a scroll still requires gameplay or the inventory.
  const reading=preview&&menuOpen==='questLog';
  if(Story.paused||menuOpen&&menuOpen!=='inventory'&&!reading||typeof StoryEvents!=='undefined'&&StoryEvents.active()||
    typeof StoryDialogue!=='undefined'&&StoryDialogue.active())return fail('busy','지금은 사용할 수 없어요.');
  const item=catalog[id];
  if(preview&&!item.town)return fail('unknown','귀환 주문서를 선택하세요.');
  const d=data(preview),n=count(d,id),now=Date.now();
  if(!n)return fail('empty',item.name+'이(가) 없어요.');
  if(item.cooldownMs>0&&d.until[item.group]>now)return fail('cooldown','잠시 후 다시 사용해 주세요.');
  if(item.town){
   if(typeof RabbitStory!=='undefined'&&RabbitStory.block())return fail('blocked',RabbitStory.refusal);
   const map=MAPS[p.map];
   // Collection hunts are side trips from camp, outside the chapter portal graph.
   const fromHunt=!!p.story.huntTrip;
   if(!map||map.returnBlocked||['trial','cave','fire','ruins'].includes(map.storyId)||
      p.story.raidEnd||p.story.prologue==='wake'||p.story.prologue==='walk'||
      typeof kingFight!=='undefined'&&kingFight||typeof mobs!=='undefined'&&mobs.some(m=>(m.storyBoss||m.finaleBoss)&&m.alive))
    return fail('blocked','이곳에서는 귀환할 수 없어요.');
   const origin=fromHunt&&MAPS[Story.ids.camp]?.storyId==='camp'?Story.ids.camp:p.map;
   const to=destination(item.town,d,origin);
   if(to===undefined)return fail('route','귀환할 수 있는 마을이 없어요.');
   return {ok:true,d,n,item,now,to,fromHunt};
  }
  return {ok:true,d,n,item,now};
 }
 function previewReturn(id,slot){
  const r=prepare(id,slot,true);
  if(!r.ok)return r;
  const m=MAPS[r.to];
  return {ok:true,code:'ok',map:r.to,mapId:m.storyId==='windvale'?'windhaven':m.storyId,name:m.name};
 }
 function recovery(item){
  const rate=1+(window.LeafFirstJob?.stat?.(p,'healing')||0)/100;
  return {hp:Math.round(item.hp*rate),mp:Math.round(item.mp*rate)};
 }
 function potionEffect(item){
  const {hp,mp}=recovery(item);
  return [hp&&'HP +'+hp,mp&&'MP +'+mp].filter(Boolean).join(' · ');
 }
 function use(id,slot){
  const r=prepare(id,slot,false);
  if(!r.ok)return r;
  const {d,n,item,now,to}=r;
  id=item.id;
  if(item.town){
   if(menuOpen==='inventory')closeMenu();
   // loadMap saves on entry, even when the journal is still locked for loading.
   const lesson=(id==='return_nearest'||id==='return_windhaven')&&townAt(MAPS[to])==='windhaven'&&
    window.LeafChapter?.awaitingScroll?.()&&p.story.journal?.windhaven?.active;
   if(lesson)lesson.scrollUsed=true;
   const until=d.until.scroll;
   set(d,id,n-1);d.until.scroll=now+item.cooldownMs;
   try{loadMap(to)}catch(error){console.error(error)}
   if(p.map!==to){
    if(lesson)lesson.scrollUsed=false;
    set(d,id,n);d.until.scroll=until;save();
    return fail('move','귀환하지 못했어요.');
   }
   if(r.fromHunt)delete p.story.huntTrip;
   const landed=window.LeafSprings?.land('return');
   if(lesson)LeafChapter.record('scroll','return_windhaven');
   if(landed&&window.LeafChapterUI?.springNotice){
    window.LeafChapterUI.springNotice('return');
    return done('');
   }
   return done(MAPS[to].name+' 귀환');
  }
  const amount=recovery(item);
  const hp=Math.max(0,Math.min(amount.hp,maxHP()-p.hp)),mp=Math.max(0,Math.min(amount.mp,maxMP()-p.mp));
  const lesson=manaLesson(id,1);
  if(!hp&&!mp&&!lesson)return fail('full','회복할 수 있는 체력이나 마나가 없어요.');
  set(d,id,n-1);
  p.hp+=hp;p.mp+=mp;
  if(lesson)p.story.count=2;else Story.healed();
  window.LeafLootFX?.drink?.();
  return done('');
 }
 return Object.freeze({catalog:()=>catalog,controlKey,defaultBindings,giveWindhavenScroll,snapshot,previewReturn,potionEffect,use,arrive,sellBasket,
  buy:(id,n,slot)=>trade(true,id,n,slot),sell:(id,n,slot)=>trade(false,id,n,slot)});
})();
