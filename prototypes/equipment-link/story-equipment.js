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
  function defeated(mob, { slot, scene, quest, source, kind, monsterId }) {
    if (!mob?.storyMob || mob.alive !== false || source !== 'story' || handled.has(mob)) return false;
    if (!Number.isInteger(slot) || slot < 0 || !scene || !quest || !monsterId ||
        typeof equipment?.onDefeat !== 'function') return false;
    handled.add(mob);
    equipment.onDefeat({slot, scene, quest, monsterId, kind, boss:!!mob.storyBoss,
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
  function bonus(slot) {
    const b=equipment?.getBonuses?.(slot);
    const pct=n=>Number.isFinite(n) && n>=0 ? n : 0;
    return {attackPct:Math.min(19,pct(b?.attackPct)),walkPct:Math.min(10,pct(b?.walkPct))};
  }
  function weaponAtk(slot, job) {
    if(job || !Number.isInteger(slot) || slot<0)return 0;
    const n=equipment?.getWeaponAtk?.(slot);
    return Number.isFinite(n)&&n>0?n:0;
  }
  // Eligibility only. No migration or inventory writes.
  function knifeBackfill(player) {
    if(player?.adventurerGear?.grants?.['story.knife']===true)return false;
    const receipt=player?.story?.history?.knife;
    return Number.isInteger(receipt?.xp)&&receipt.xp>=0&&
           Number.isInteger(receipt.coins)&&receipt.coins>=0;
  }
  function onWindowClosed(listener) {
    if(typeof listener!=='function'||typeof equipment?.onWindowClosed!=='function')return ()=>{};
    let active=true;
    const off=equipment.onWindowClosed(event=>{if(active)listener(event)});
    return ()=>{if(active){active=false;if(typeof off==='function')off()}};
  }
  return {beforeComplete, defeated, interact, bonus, weaponAtk, knifeBackfill, onWindowClosed};
}
if (typeof module !== 'undefined') module.exports=createStoryEquipmentLink;
