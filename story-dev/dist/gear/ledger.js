'use strict';
// A missing ledger must stay absent so the preview renderer can use its own mask.
const StoryLedger=(()=>{
 const E=window.LeafEquipment;
 const first=id=>window.LeafFirstJob?.get(id);
 const originalCount=g=>g.collection.filter(id=>E.allIds.includes(id)).length;
 const stats={
  amethyst_fang:{attackFlat:8},redcap_boots:{walkPct:1},
  iron_dagger:{attackFlat:3},steel_hunting_knife:{attackFlat:6},
  worn_leather_shoes:{walkPct:1},traveler_boots:{walkPct:2}
 };
 function normalized(raw,level){
  if(raw==null||raw.version!==1||!Array.isArray(raw.inventory))return null;
  const clean=E.restoreGear(raw,E.allIds,level);
  // Unknown or duplicate records may contain future data. Preserve them verbatim.
  if(clean.inventory.length!==raw.inventory.length||
    (raw.collection!=null&&(!Array.isArray(raw.collection)||raw.collection.some(id=>!E.allIds.includes(id)&&!first(id)))))return null;
  return clean;
 }
 // Character percentages are independent from equipment and stat-point spending.
 const percent=n=>Number.isFinite(n)&&n>0?n:0;
 const firstJobs={warrior:[5,60],mage:[6,50],archer:[10,30],fighter:[12,25]};
 // Read only equipped rows. Option rerolls can replace a list without changing its UID.
 function criticalBonus(player,field){
  if(player.job)return (firstJobs[player.job]?.[field]??0)+(window.LeafFirstJob?.stat(player,field?'critDamagePct':'critChancePct')||0);
  const g=player.gear,lookup=window.LeafOptions?.critical;
  if(!lookup||g?.version!==1||!g.equipped||!Array.isArray(g.inventory))return 0;
  let total=0;
  for(const row of g.inventory){
   if(!row||row.pending||typeof row.uid!=='string'||!row.uid.trim())continue;
   const index=E.allIds.indexOf(row.itemId);
   if(index<0||!E.canWear(player,row.itemId)||g.equipped[E.slots[index%E.slots.length]]!==row.uid)continue;
   const option=lookup(row.options);
   if(!option)continue;
   let matches=0;
   for(const other of g.inventory)if(other?.uid===row.uid&&++matches>1)break;
   if(matches!==1)continue;
   total=field===0?total+option.chance:Math.max(total,option.damage);
  }
  return total;
 }
 const critChance=player=>Math.min(100,percent(player.critChancePct)+criticalBonus(player,0)+E.equippedBase(player,'cape'));
 const critDamage=player=>percent(player.critDamagePct)+criticalBonus(player,1);
 function criticalHit(player){
  const chance=critChance(player);
  return chance>0&&(chance===100||Math.random()*100<chance);
 }
 function restore(player){
  player.critChancePct=Math.min(100,percent(player.critChancePct));
  player.critDamagePct=percent(player.critDamagePct);
  const clean=normalized(player.gear,player.level);
  if(clean){player.gear=clean;window.LeafFirstJob?.inherit?.(player)}
 }
 const capacity=50;
 const prices=[12,5,8,8,6,6,9,48,10,16,16,24,24,18];
 const resale=[24,2,4,3,5,6,9];
 // Carried equipment keeps the original shop value after promotion.
 function adventurerSale(id){
  const hunt=E.huntIds.indexOf(id);
  if(hunt>=0)return resale[hunt];
  const i=E.itemIds.indexOf(id);
  return i<0?null:Math.floor(prices[i]/2);
 }
 const lessonPants='farm_pants';
 const hunts=E.huntDrops();
 // Leon's extra assignments keep their original drops. One event, one roll.
 const forestDrop=hunts.find(h=>h.scene==='wind');
 const drops=hunts.concat([
  ['wind','patrol',5,'farm_pants'],['training','drill',6,'cotton_gloves'],
  ['mushroom','watch',8,'worn_leather_shoes']
 ].map(([scene,quest,dropLevel,itemId])=>({...hunts.find(h=>h.scene===scene),quest,dropLevel,itemId})));
 function missing(player,id){
  return hunts.find(r=>r.itemId===id&&!player.gear?.collection?.includes(id)&&
   !player.gear?.inventory?.some(i=>i.itemId===id));
 }
 function recover(player,slot,mob){
  const row=missing(player,player.story?.huntTrip);
  if(!row||rolled.has(mob)||mob.source!=='revisit'||mob.alive!==false||row.scene!==player.story.place||
     mob.monsterId!==row.monsterId||!!mob.storyBoss!==row.boss||!session(player,slot))return;
  rolled.add(mob);
  if(Math.random()<row.chance)return groundGear(player,slot,row.itemId);
 }
 // A field roll is not an inventory item. Allocate its UID, options and
 // collection credit together only when the player actually picks it up.
 const rolled=new WeakSet(),unclaimed=new WeakMap();
 function fieldGear(player,slot,scene,roll=Math.random()){
  const id=E.fieldItem(scene,roll);
  return id?groundGear(player,slot,id):null;
 }
 // Total chance per kill. Divide the winning interval evenly across all eligible pieces.
 // Keep codex names in route order with the actual drop rules.
 const eastRoadDrops=new Map([
  ['cloverRabbit',{name:'클로버 토끼',militia:3,rabbit:true}],
  ['puffRabbit',{name:'솜털 토끼',militia:3,rabbit:true}],
  ['dewFrog',{name:'이슬방울개구리',militia:4}],
  ['poppyFox',{name:'꽃꼬리여우',militia:4.5}],
  ['barleyPheasant',{name:'보리깃꿩',militia:5}]
 ]);
 const rabbitPieces=['shared_rabbit_hat','shared_rabbit_boots'];
 const isMilitia=it=>it.warriorBasic&&it.job==='warrior'&&it.level===10;
 function eastRoadSource(item){
  const militia=isMilitia(item),rabbit=rabbitPieces.includes(item.id);
  if(!militia&&!rabbit)return '';
  return Array.from(eastRoadDrops.values()).filter(row=>militia?row.militia:row.rabbit)
   .map(row=>row.name).join(', ');
 }
 function militiaGear(player,slot,species,roll=Math.random()){
  const rate=eastRoadDrops.get(species)?.militia;
  if(!rate||!Number.isFinite(roll)||roll<0||roll>=rate/100)return null;
  const api=window.LeafFirstJob;
  const pool=api?.stock?.filter(isMilitia);
  if(!pool?.length)return null;
  const item=pool[Math.floor(roll/(rate/100)*pool.length)];
  if(!item)return null;
  api.basicIcons().catch(()=>{});
  return makeDrop(player,slot,item.id,false);
 }
 function eastRoadGear(player,slot,species,random=Math.random){
  const militia=militiaGear(player,slot,species,random());
  const result=militia?[militia]:[];
  // Each rabbit can also drop either or both pieces, even on a militia hit.
  if(eastRoadDrops.get(species)?.rabbit){
   for(const id of rabbitPieces)
    if(random()<.005&&first(id))result.push(makeDrop(player,slot,id,false));
  }
  return result;
 }
 function groundGear(player,slot,itemId,lesson=false,minLines=1){
  if(itemId==='shared_vampire_cape')return null;
  if(first(itemId)&&!window.LeafFirstJob.enabled&&!window.LeafFirstJob.wearable(first(itemId)))return null;
  return makeDrop(player,slot,itemId,lesson,minLines);
 }
 function makeDrop(player,slot,itemId,lesson,minLines=1){
  const lines=lesson?1:Math.max(first(itemId)?.late&&minLines===3?3:1,window.LeafOptions?.dropCount(Math.random(),itemId)??1);
  const drop=Object.freeze(lesson?{itemId,lesson:true,lines}:lines?{itemId,lines}:{itemId});
  unclaimed.set(drop,{player,slot});
  return drop;
 }
 // Only the first keeper's guaranteed piece survives a reload. Its item
 // and grade are fixed when it falls. Option values are still rolled on Z.
 function keepTrophy(player,slot,chapter,drop){
  const owner=unclaimed.get(drop),book=player.story?.journal?.finale?.books?.[chapter];
  if(!book||book.boss||book.labVictories||book.step!==4||book.keeperDrop||!owner||owner.player!==player||owner.slot!==slot)return;
  book.keeperDrop=drop;
  owner.book=book;
 }
 function restoreTrophy(player,slot,chapter){
  const book=player.story?.journal?.finale?.books?.[chapter],drop=book?.keeperDrop;
  if(!drop||!(book.boss>0)||![5,6].includes(book.step)||drop.lesson||
    !Number.isInteger(drop.lines)||drop.lines<3||drop.lines>5||
    !window.LeafFirstJob?.expeditionPool?.(player,chapter,4).some(item=>item.id===drop.itemId))return;
  // Rejoin a fresh session with a new capability. Stale drops cannot be
  // redeemed if a later map load already recreated this piece.
  const saved=Object.freeze({itemId:drop.itemId,lines:drop.lines});
  book.keeperDrop=saved;
  unclaimed.set(saved,{player,slot,book});
  return saved;
 }
 function collectGear(player,slot,drop){
  const owner=unclaimed.get(drop);
  if(!owner||owner.player!==player||owner.slot!==slot||owner.book&&owner.book.keeperDrop!==drop)return;
  const item=session(player,slot)?.model.receive(drop.itemId,true);
  if(item){
   unclaimed.delete(drop);
   if(owner.book)delete owner.book.keeperDrop;
   if(drop.lesson){
    E.rollBase(item,0);item.options=[{walkPct:1}];
    player.story.saleIds=[item.uid];
   }else window.LeafOptions?.acquired(item,'drop',Math.random,drop.lines);
   E.rememberGrade(player.gear,item);
  }
  return item;
 }
 const sessions=new WeakMap();
 function session(player,slot){
  if(!Number.isInteger(slot)||slot<0||player.adventurerGear!=null)return null;
  const last=sessions.get(player);
  if(last?.gear===player.gear&&last?.slot===slot&&last.jobKey===player.job)return last;
  if(player.gear!=null&&!normalized(player.gear,player.level))return null;
  const model=E.create({player,slot,stats,capacity,separateCarried:true,trial:false,drops});
  window.LeafFirstJob?.inherit?.(player);
  const value={slot,jobKey:player.job,gear:player.gear,model,link:createStoryEquipmentLink(model)};
  const lessonUid=E.lessonKnifeUid(player.story);
  if(lessonUid)model.protectLesson(lessonUid);
  sessions.set(player,value);
  return value;
 }
 // The lesson uses the same item and rules as an ordinary Lv.5 blade.
 function grantLeonBlade(player,slot){
  const live=!player.job&&session(player,slot);
  if(!live)return false;
  const receipt='story.leonForgeBlade';
  if(live.gear.claimed[receipt])return true;
  return issueLessonBlade(player,live);
 }
 // Older saves recorded the reward, but not its UID. Prefer the latest matching gift.
 function lessonBlade(player,slot,recover=false,enhanced=false){
  const a=player.story,g=player.gear;
  if(!g?.claimed?.['story.leonForgeBlade']||!Array.isArray(g.inventory))return null;
  const uid=a.forgeBladeUid||a.history?.['windhaven:first-forge']?.bladeUid;
  const matches=r=>r.itemId==='steel_hunting_knife'&&r.baseRoll===8&&r.options?.length===1;
  const row=uid?g.inventory.find(r=>r.uid===uid&&r.itemId==='steel_hunting_knife'):
   g.inventory.findLast(r=>matches(r)&&(!enhanced||r.enhance>=1)&&r.options[0]?.walkPct===1)||
   g.inventory.findLast(r=>matches(r)&&r.enhance>=1);
  if(row){a.forgeBladeUid=row.uid;return row}
  if(!recover||a.forgeBladeUid||g.claimed['story.leonBladeRecovery'])return null;
  const live=session(player,slot),replacement=live&&issueLessonBlade(player,live);
  if(replacement){
   live.gear.claimed['story.leonBladeRecovery']=true;
   if(enhanced)replacement.enhance=1;
  }
  return replacement;
 }
 function issueLessonBlade(player,live){
  const receipt='story.leonForgeBlade';
  const row=live.model.receive('steel_hunting_knife',true);
  if(!row)return false;
  Object.assign(row,{baseRoll:8,rollVersion:2,options:[{walkPct:1}]});
  player.story.forgeBladeUid=row.uid;
  live.gear.claimed[receipt]=true;
  E.rememberGrade(live.gear,row);
  return row;
 }
 function beginKnife(player,slot){
  const a=player.story;
  if(player.job)return '모험가 상태에서 착용해 주세요.';
  const live=session(player,slot);
  if(!live)return '장비 기록을 확인할 수 없습니다. F8에서 저장 기록을 확인하세요.';
  const {link,model}=live;
  // A completed equip objective survives selling the dagger before reporting.
  if(a.count>0&&player.gear.claimed?.['story.knife']===true){model.protectLesson(null);return}
  const result=link.startKnife({quest:'knife',slot},player);
  if(result.status!=='pass')return '장비 가방에 한 칸을 비운 뒤 던컨에게 다시 말을 걸어 주세요.';
  const uid=result.lesson?.uid??a.knifeUid??model.bag().find(i=>i.itemId==='iron_dagger')?.uid;
  if(!link.knifeLesson(player,slot,uid))return '지급받은 무쇠 단검을 찾을 수 없습니다.';
  if(result.lesson||!a.knifeUid)a.count=0;
  a.knifeUid=uid;
  model.protectLesson(a.count?null:uid);
 }
 // Stage both awards on a copy. A full bag must not strand a character
 // in the training field, where no merchant is available.
 function beginComparison(player,slot){
  const a=player.story;
  if(player.job||a?.id!=='gear'||a.count)return;
  const live=session(player,slot);
  if(!live)return '장비 기록을 확인할 수 없어요.';
  const receipt='story.leonBlades',ids=['iron_dagger','steel_hunting_knife'];
  if(live.gear.claimed[receipt]){
   if(!a.blades)a.blades=ids.map(id=>live.model.bag().findLast(r=>r.itemId===id)?.uid);
   return;
  }
  const draft={gear:live.gear,coins:player.coins};
  const model=E.create({player:draft,slot,stats,capacity:Math.max(capacity,live.model.bag().length+2),trial:false,drops:[]});
  const pair=ids.map(id=>model.receive(id));
  if(pair.some(item=>!item))return '레온의 무기를 받을 수 없어요.';
  draft.gear.claimed[receipt]=true;
  player.gear=draft.gear;
  for(const item of pair)window.LeafOptions?.acquired(item,'quest');
  a.blades=pair.map(item=>item.uid);
 }
 // Keep the actual pickup, including pending gear. Older saves may already
 // have the hunting pair assigned to this lesson, or have sold one of two.
 function prepareSale(player,slot){
  const a=player.story;
  if(a.id!=='veronTrade')return;
  if(!a.singleSale){
   if(a.count>1)a.count--;
   a.singleSale=true;
  }
  if(a.count>0){a.saleIds=[];return}
  const live=session(player,slot);
  if(!live)return;
  const normal=r=>!window.LeafOptions||!LeafOptions.protectedGear(r);
  const bag=live.gear.inventory;
  let item=bag.find(r=>a.saleIds?.includes(r.uid)&&
   (r.itemId===lessonPants||r.itemId==='hill_leaf_pants')&&normal(r));
  // Before pickup UIDs were carried to Duncan, saves between Robin and
  // the lesson could already contain the original unenhanced training pants.
  if(!item&&!a.saleIds&&a.paidKills?.stone)
   item=bag.find(r=>r.itemId==='hill_leaf_pants'&&!r.enhance&&normal(r));
  item??=bag.find(r=>r.itemId===lessonPants&&!r.enhance&&normal(r));
  // Loose loot disappears on leaving the hill. Replace just the missed pair.
  if(!item){
   item=live.model.receive(lessonPants,true);
   if(!item)return;
   E.rollBase(item,0);item.options=[{walkPct:1}];
  }
  a.saleIds=[item.uid];
 }
 function resume(player,slot){
  const a=player.story;
  // A save from the smaller bag can already have equipment waiting.
  if(Array.isArray(player.gear?.inventory)&&player.gear.inventory.some(i=>i?.pending))
   session(player,slot)?.model.collectPending();
  if(a.id==='veronTrade'&&a.status==='active')prepareSale(player,slot);
  if(a.id!=='knife')sessions.get(player)?.model.protectLesson(null);
  if(a.id==='gear'&&a.status==='active'&&!a.count)return beginComparison(player,slot);
  if(a.id==='knife'&&a.status==='active'){
   const error=beginKnife(player,slot);
   if(error){a.count=0;a.status='ready'}
   return error;
  }
  if(!a.history?.knife||player.gear?.claimed?.['story.knife']===true)return;
  if(!createStoryEquipmentLink(null).knifeBackfill(player))return;
  const live=session(player,slot);
  if(!live)return '단검 소급 지급 보류 · 장비 기록을 확인하세요.';
  if(live.model.grantOnce({slot,rewardKey:'story.knife',quantity:1})==='retry')
   return '단검 소급 지급 대기 · 장비 가방 한 칸이 필요합니다.';
 }
 function wear(player,slot,uid,training){
  if(player.job||!player.gear||!uid)return false;
  const live=session(player,slot);
  if(!live)return false;
  const {model,link,gear}=live;
  if(!model.bag().some(i=>i.uid===uid&&i.itemId==='iron_dagger'))return false;
  const notify=window.LeafGearFeedback?.watch?.(player,slot);
  live.bonus=null;
  if(!training){
   const remove=gear.equipped.blade===uid;
   const ok=remove?model.unequip('blade'):model.equip(uid);
   if(ok)notify?.(remove?'장비 해제':'장비 장착');
   return ok;
  }
  const lesson=link.knifeLesson(player,slot,uid);
  if(!lesson||!model.equip(uid)||!lesson.confirm({player,slot,uid,source:'manual'}))return false;
  model.protectLesson(null);
  notify?.('장비 장착');
  return true;
 }
 const zero=Object.freeze({attackFlat:0,attackPct:0,walkPct:0});
 function combined(player,base,book){
  const extra=window.LeafForge?.delta(player)??zero;
  return {attackFlat:base.attackFlat+extra.attackFlat,
   attackPct:Math.min(15,base.attackPct+extra.attackPct)+book,
   walkPct:Math.min(10,base.walkPct+extra.walkPct)};
 }
 function bonus(player,slot){
  if(!player?.gear)return zero;
  const live=session(player,slot);
  if(!live)return zero;
  const {gear,link}=live;
  if(!live.bonus||live.job!==player.job||live.registered!==gear.collection.length){
   const b=link.bonus(slot,player.job);
   live.job=player.job;live.registered=gear.collection.length;
   live.bonus=combined(player,b,E.milestone(originalCount(gear)));
  }
  return window.LeafFirstJob?.bonus(player,live.bonus)??live.bonus;
 }
 let mounted;
 function connect(ui,player,slot,sex){
  if(mounted&&mounted.player===player&&mounted.slot===slot&&mounted.gear===player.gear&&mounted.sex===sex&&mounted.job===player.job)return;
  mounted?.detach();mounted=null;
  if(!player.story)return;
  const live=session(player,slot);
  if(!live)return;
  const {model,link,gear}=live;
  const detach=attachLeafGearHost({ui,model,link,optionPolicy:window.LeafOptions,
   quote({kind,itemId}){
    if(kind==='sell')return adventurerSale(itemId);
    return prices[E.itemIds.indexOf(itemId)]??null;
   },
   manualEquip({uid}){
    if(player.story?.id==='gear'&&player.story.status==='active'&&!player.story.count&&
       player===p&&slot===activeCharacterSlot)Story.practice('gear',uid);
   },
   changed({kind,persisted=false}){
    live.bonus=null;
    if(player.job&&(kind==='forge'||kind==='options'))return window.LeafFirstJob.changed(player,persisted);
    if(kind==='equip'||kind==='unequip'){
     if(typeof maxHP==='function')player.hp=Math.min(player.hp,maxHP());
     if(typeof maxMP==='function')player.mp=Math.min(player.mp,maxMP());
    }
    if(kind==='sell')model.collectPending();
    if(!persisted)save();
    hud();window.LeafWindows?.refresh();
   }
  });
  mounted={player,slot,sex,gear,detach,job:player.job};
 }
 function defeat(player,slot,mob,q,kind){
  const a=player.story;
  const forest=q.id==='patrol'&&a.id==='patrol'&&a.place==='wind'&&a.chapter&&
   (a.status==='done'||a.count>=30)&&mob.monsterId==='grass_slime';
  const training=forest||a.id===q.id&&(
   (a.status==='training'&&a.afterTraining&&a.history?.[q.id]&&a.count===q.total)||
   (q.id==='test'&&a.status==='active'&&player.level<10&&!a.history?.test));
  if(player.job||mob.alive!==false||mob.source!=='story'||!mob.monsterId||
     (!training&&(a.history?.[q.id]||a.count>=q.total||a.count<(a.paidKills?.[q.id]??0))))return;
  const row=drops.find(r=>r.quest===q.id&&r.scene===q.place&&r.dropLevel===q.lv&&
   r.monsterId===mob.monsterId&&r.boss===!!mob.storyBoss);
  if(!row)return;
  if(!mob.storyMob||rolled.has(mob)||!session(player,slot))return;
  rolled.add(mob);
  if(q.id==='stone'){
   if(kind!=='rock'||a.id!=='stone'||a.status!=='active')return;
   (a.paidKills??={}).stone=a.count+1;
   return {pantsOnly:true,item:a.count===0?groundGear(player,slot,lessonPants,true):null,extra:fieldGear(player,slot,'hill')};
  }
  const coins=row.low+Math.floor(Math.random()*(row.high-row.low+1));
  const roll=Math.random(),won=roll<row.chance;
  // Preserve the forest's original ten chances on the patrol, without
  // a second roll or a second coin drop. Already played intro kills still count.
  const journal=a.journal?.windhaven;
  const tunic=!won&&q.id==='patrol'&&journal?.index===2&&journal.forestIntro&&
   a.count+(journal.introKills||0)<10&&roll<row.chance+forestDrop.chance;
  if(!training)(a.paidKills??={})[q.id]=a.count+1;
  if(q.id==='grass'&&q.place==='farm')return {coins,item:fieldGear(player,slot,'farm',roll)};
  if(q.id==='patrol'&&q.place==='wind')
   return {coins,item:fieldGear(player,slot,'wind',tunic?roll-row.chance:roll)};
  return {coins,item:won?groundGear(player,slot,row.itemId):null};
 }
 function inspect(player,slot){
  const gear=normalized(player.gear,player.level);
  if(!gear||!Number.isInteger(slot)||slot<0)return null;
  // Detached read-only calculation. Never open a shop, grant, or enable sample drops.
  const model=E.create({slot,trial:false,drops:[],stats,player:{gear,job:player.job}});
  const b=createStoryEquipmentLink(model).bonus(slot,player.job);
  const book=E.milestone(originalCount(gear));
  return {
   ...(window.LeafFirstJob?.bonus(player,combined(model.p,b,book))??combined(model.p,b,book)),
   book,registered:originalCount(gear),owned:model.bag().length,pending:model.pending().length,
   knife:gear.claimed['story.knife']===true
  };
 }
 function report(player,slot,saved){
  const lines=['캐릭터 슬롯 '+(slot+1)+' · 장비 저장 확인'];
  const b=inspect(player,slot);
  if(!b)lines.push(player.gear==null?'실제 장비 기록이 없습니다. F8 시험 착용은 저장되지 않습니다.':'읽을 수 없는 장비 기록입니다. 원본을 유지했습니다.');
  if(!saved)lines.push('저장본을 확인할 수 없습니다.');
  else{
   const same=JSON.stringify(normalized(saved.gear,saved.level)??saved.gear)===JSON.stringify(normalized(player.gear,player.level)??player.gear);
   lines.push(same?'현재 장비와 저장본 일치':'현재 장비와 저장본이 다릅니다.');
  }
  if(b)lines.push('보유 '+b.owned+'개 · 수령 대기 '+b.pending+'개',
   '도감 '+b.registered+' / '+E.allIds.length+' · 공격력 +'+b.book+'%',
   '무쇠 단검 퀘스트 지급 기록 '+(b.knife?'있음':'없음'),
   '실전 합계 (도감 포함)',
   '공격력 +'+b.attackFlat+' / +'+b.attackPct+'% · 보행 +'+b.walkPct+'%');
  return lines.join('\n');
 }
 return Object.freeze({session,adventurerSale,prepareSale,fieldGear,militiaGear,eastRoadGear,eastRoadSource,groundGear,keepTrophy,restoreTrophy,critChance,critDamage,criticalHit,capacity,missing,recover,collectGear,restore,inspect,report,bonus,connect,defeat,lessonBlade,grantLeonBlade,beginKnife,beginComparison,resume,wear});
})();
