// ① supplies story context. ③ owns all mutations, item definitions and UI.
// No automatic registration, save writes or game imports.
function createStoryEquipmentLink(equipment) {
  const handled = new WeakSet();
  function beforeComplete({ quest, force = false, replay = false, slot, compared = false }) {
    if (force || replay || !['knife','gear'].includes(quest)) return 'pass';
    if (!equipment) return 'unavailable';
    if (quest === 'gear') return compared === true ? 'pass' : 'compare';
    if (!Number.isInteger(slot) || slot < 0) return 'retry';
    // Synchronous receipt from the same character save transaction.
    // The persistent grant ledger is owned by ③, never by the quest counter.
    const result = equipment.grantOnce?.({slot, rewardKey:'story.knife', quantity:1});
    return ['granted','alreadyGranted'].includes(result) ? 'pass' : 'retry';
  }
  function defeated(mob, { slot, scene, quest, source, dropLevel, kind, monsterId }) {
    if (!mob?.storyMob || mob.alive !== false || source !== 'story' || mob.source !== source || handled.has(mob)) return false;
    if (!Number.isInteger(slot) || slot < 0 || !scene || !quest || !monsterId ||
        !Number.isInteger(dropLevel) || dropLevel < 1 || (mob.monsterId && mob.monsterId!==monsterId) ||
        typeof equipment?.onDefeat !== 'function') return false;
    handled.add(mob);
    equipment.onDefeat({slot, scene, quest, monsterId, source, dropLevel, kind, boss:!!mob.storyBoss,
                         level:mob.level, x:mob.x, y:mob.base});
    return true;
  }
  function interact({scene, target, quest, replay=false}) {
    if (replay) return false;
    if (scene==='training' && target==='leon' && quest==='gear')
      return equipment?.openCompare?.({quest}) === true;
    if ((scene==='village' && target==='duncan') || (scene==='camp' && target==='camp'))
      return equipment?.openShop?.({shop:target}) === true;
    return false;
  }
  function bonus(slot, job) {
    const b=equipment?.getBonuses?.(slot);
    const pct=n=>Number.isFinite(n) && n>=0 ? n : 0;
    return {attackFlat:job?0:pct(b?.attackFlat),attackPct:Math.min(19,pct(b?.attackPct)),walkPct:Math.min(10,pct(b?.walkPct))};
  }
  // Eligibility only. No migration or inventory writes.
  function knifeBackfill(player) {
    if(player?.gear?.claimed?.['story.knife']===true)return false;
    const receipt=player?.story?.history?.knife;
    return Number.isInteger(receipt?.xp)&&receipt.xp>=0&&
           Number.isInteger(receipt.coins)&&receipt.coins>=0;
  }
  // Host keeps the returned UID across a reconnect, not this in-memory callback.
  function knifeLesson(player, slot, uid) {
    const gear=player?.gear;
    if(!Number.isInteger(slot)||slot<0||!uid||gear?.claimed?.['story.knife']!==true)return null;
    const owns=()=>gear.inventory?.some(i=>i.uid===uid&&i.itemId==='iron_dagger'&&!i.pending);
    if(!owns())return null;
    let finished=false;
    return {uid, text:'장비창을 열고 무쇠 단검을 선택한 뒤 직접 착용하세요.',
      confirm(event){
        if(finished||event?.player!==player||player.gear!==gear||event.slot!==slot||
           event.source!=='manual'||event.uid!==uid||gear.equipped?.blade!==uid||!owns())return false;
        finished=true;
        return true;
      }};
  }
  function startKnife(request, player) {
    if(request.quest!=='knife'||request.force||request.replay)return {status:'pass'};
    const before=new Set(player?.gear?.inventory?.map(i=>i.uid));
    const status=beforeComplete(request);
    if(status!=='pass')return {status};
    const item=player?.gear?.inventory?.find(i=>!before.has(i.uid)&&i.itemId==='iron_dagger'&&!i.pending);
    return {status,lesson:knifeLesson(player,request.slot,item?.uid)};
  }
  function onWindowClosed(listener) {
    if(typeof listener!=='function'||typeof equipment?.onWindowClosed!=='function')return ()=>{};
    let active=true;
    const off=equipment.onWindowClosed(event=>{if(active)listener(event)});
    return ()=>{if(active){active=false;if(typeof off==='function')off()}};
  }
  return {beforeComplete, defeated, interact, bonus, startKnife, knifeLesson, knifeBackfill, onWindowClosed};
}
if (typeof module !== 'undefined') module.exports=createStoryEquipmentLink;
