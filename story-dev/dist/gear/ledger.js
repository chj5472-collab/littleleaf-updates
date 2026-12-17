'use strict';
// A missing ledger must stay absent so the preview renderer can use its own mask.
const StoryLedger=(()=>{
 const E=window.LeafEquipment;
 const stats={
  iron_dagger:{attackFlat:4},steel_hunting_knife:{attackFlat:6},
  cotton_gloves:{attackPct:1},hunting_leather_gloves:{attackPct:1},
  worn_leather_shoes:{walkPct:1},traveler_boots:{walkPct:1}
 };
 function normalized(raw){
  if(raw==null||raw.version!==1||!Array.isArray(raw.inventory))return null;
  const clean=E.restoreGear(raw,E.itemIds);
  // Unknown or duplicate records may contain future data. Preserve them verbatim.
  if(clean.inventory.length!==raw.inventory.length||
    (raw.collection!=null&&(!Array.isArray(raw.collection)||raw.collection.some(id=>!E.itemIds.includes(id)))))return null;
  return clean;
 }
 function restore(player){
  const clean=normalized(player.gear);
  if(clean)player.gear=clean;
 }
 const sessions=new WeakMap();
 function session(player,slot){
  if(!Number.isInteger(slot)||slot<0||player.adventurerGear!=null)return null;
  const last=sessions.get(player);
  if(last?.gear===player.gear&&last?.slot===slot)return last;
  if(player.gear!=null&&!normalized(player.gear))return null;
  const model=E.create({player,slot,stats,capacity:14,trial:false,drops:[]});
  const value={slot,gear:player.gear,model,link:createStoryEquipmentLink(model)};
  sessions.set(player,value);
  return value;
 }
 function beginKnife(player,slot){
  const a=player.story;
  if(player.job)return '모험가 상태에서 착용해 주세요.';
  const live=session(player,slot);
  if(!live)return '장비 기록을 확인할 수 없습니다. F8에서 저장 기록을 확인하세요.';
  const {link,model}=live;
  const result=link.startKnife({quest:'knife',slot},player);
  if(result.status!=='pass')return '장비 가방에 한 칸을 비운 뒤 던컨에게 다시 말을 걸어 주세요.';
  const uid=result.lesson?.uid??a.knifeUid??model.bag().find(i=>i.itemId==='iron_dagger')?.uid;
  if(!link.knifeLesson(player,slot,uid))return '지급받은 무쇠 단검을 찾을 수 없습니다.';
  if(result.lesson||!a.knifeUid)a.count=0;
  a.knifeUid=uid;
  model.protectLesson(a.count?null:uid);
 }
 function resume(player,slot){
  const a=player.story;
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
  if(!training)return gear.equipped.blade===uid?model.unequip('blade'):model.equip(uid);
  const lesson=link.knifeLesson(player,slot,uid);
  if(!lesson||!model.equip(uid)||!lesson.confirm({player,slot,uid,source:'manual'}))return false;
  model.protectLesson(null);
  return true;
 }
 function inspect(player,slot){
  const gear=normalized(player.gear);
  if(!gear||!Number.isInteger(slot)||slot<0)return null;
  // Detached read-only calculation. Never open a shop, grant, or enable sample drops.
  const model=E.create({slot,trial:false,drops:[],stats,player:{gear,job:player.job}});
  const b=createStoryEquipmentLink(model).bonus(slot,player.job);
  const book=E.milestone(gear.collection.length);
  return {
   attackFlat:b.attackFlat,attackPct:Math.min(15,b.attackPct)+book,walkPct:b.walkPct,
   book,registered:gear.collection.length,owned:model.bag().length,pending:model.pending().length,
   knife:gear.claimed['story.knife']===true
  };
 }
 function report(player,slot,saved){
  const lines=['캐릭터 슬롯 '+(slot+1)+' · 장비 저장 확인'];
  const b=inspect(player,slot);
  if(!b)lines.push(player.gear==null?'실제 장비 기록이 없습니다. F8 시험 착용은 저장되지 않습니다.':'읽을 수 없는 장비 기록입니다. 원본을 유지했습니다.');
  if(!saved)lines.push('저장본을 확인할 수 없습니다.');
  else{
   const same=JSON.stringify(normalized(saved.gear)??saved.gear)===JSON.stringify(normalized(player.gear)??player.gear);
   lines.push(same?'현재 장비와 저장본 일치':'현재 장비와 저장본이 다릅니다.');
  }
  if(b)lines.push('보유 '+b.owned+'개 · 수령 대기 '+b.pending+'개',
   '도감 '+b.registered+' / '+E.itemIds.length+' · 공격력 +'+b.book+'%',
   '무쇠 단검 퀘스트 지급 기록 '+(b.knife?'있음':'없음'),
   '예상 합계 (도감 포함, 전투 미적용)',
   '공격력 +'+b.attackFlat+' / +'+b.attackPct+'% · 보행 +'+b.walkPct+'%');
  return lines.join('\n');
 }
 return Object.freeze({restore,inspect,report,beginKnife,resume,wear});
})();
