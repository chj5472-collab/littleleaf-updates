// Isolated prototype. Never imports a save, attaches to a game player, or writes storage.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LeafEquipment = api;
})(typeof window === 'undefined' ? null : window, () => {
  'use strict';
  const slots = Object.freeze(['blade','hat','shirt','pants','gloves','boots','cape']);
  const ids = Object.freeze(['iron_dagger','straw_hat','worn_cotton_shirt','farm_pants',
    'cotton_gloves','worn_leather_shoes','faded_cloak']);
  const defaultBlade = Object.freeze({ name:'낡은 단검', itemId:null,
    attackFlat:0, sellable:false, dismantlable:false, collectible:false });
  const prologue = new Set(['sleep','wake','palm']);
  const fields = ['attackFlat','attackPct','walkPct'];
  const empty = () => ({attackFlat:0, attackPct:0, walkPct:0});
  const valid = x => Number.isFinite(x) && x >= 0 ? x : 0;
  const known = id => ids.includes(id);
  const slotOf = id => slots[ids.indexOf(id)];
  const gearV1 = () => ({
    equipped:Object.fromEntries(slots.map(key => [key,null])),
    inventory:[], collection:[], claimed:{}, version:1
  });
  // A frame-local decision. No equipment mutation, timers or visibility state to undo.
  function appearance(mask, frame = {}) {
    const weaponVisible = !prologue.has(frame.motionId) && frame.weaponVisible !== false
      && frame.guard !== null;
    return { mask:mask & 127, weaponVisible,
      weapon:weaponVisible ? (mask & 1 ? 'iron_dagger' : 'worn_dagger') : null };
  }
  // Room 1's current trial rates. The item choices are supplied by the caller.
  const trialRows = Object.freeze([
    ['farm','grass','grass_slime',1,false,.05,1,2],
    ['hill','stone','grass_slime',2,false,.05,1,3],
    ['wind','rage','grass_slime',5,false,.07,2,4],
    ['training','skill','grass_slime',6,false,.07,2,5],
    ['mushroom','hunt','mushroom_slime',7,false,.08,3,6],
    ['crystal','test','crystal_slime',9,false,.10,4,7],
    ['cave','boss','corrupted_crystal_slime',9,true,1,15,25]
  ].map(([scene,quest,monsterId,dropLevel,boss,chance,low,high]) =>
    Object.freeze({scene,quest,monsterId,dropLevel,boss,chance,low,high})));
  function trialDrops(choices={}) {
    return trialRows.map(r=>({...r,itemId:choices[r.scene]}));
  }
  const trialStats = Object.freeze({iron_dagger:Object.freeze({attackFlat:4})});
  const milestone = count => Math.min(4, Math.floor(valid(count)/7));
  function create({slot=0, capacity=Infinity, stats={}, sets=[], collections=[], drops=[],
                   random=Math.random, coins=0, trial=false, job=null}={}) {
    if (!Number.isInteger(slot) || slot < 0) throw new TypeError('slot');
    const gear = gearV1(), p = {gear, coins:valid(coins)};
    let serial = 0;
    const handled = new WeakSet();
    if (trial) stats={...trialStats,...stats};
    const owns = uid => gear.inventory.find(i => i.uid === uid && !i.pending);
    const room = () => gear.inventory.filter(i=>!i.pending).length < capacity;
    function receive(itemId, allowPending=false) {
      if (!known(itemId)) return null;
      const pending = !room();
      if (pending && !allowPending) return null;
      const item = {uid:'g'+(++serial), itemId, enhance:0, options:[]};
      if (pending) item.pending = true;
      gear.inventory.push(item);
      if (!pending && !gear.collection.includes(itemId)) gear.collection.push(itemId);
      return item;
    }
    function collectPending() {
      for (const item of gear.inventory) {
        if (!item.pending || !room()) continue;
        delete item.pending;
        if (!gear.collection.includes(item.itemId)) gear.collection.push(item.itemId);
      }
    }
    function equip(uid) {
      const item = owns(uid);
      if (!item) return false;
      gear.equipped[slotOf(item.itemId)] = uid;
      return true;
    }
    function unequip(part) {
      if (!slots.includes(part)) return false;
      gear.equipped[part] = null;
      return true;
    }
    // Preview selection only. Never mints a missing item.
    function select(mask) {
      slots.forEach((part, i) => {
        if (!(mask & (1<<i))) return unequip(part);
        const item = gear.inventory.find(row => !row.pending && row.itemId===ids[i]);
        if (item) equip(item.uid);
      });
      return equippedMask();
    }
    function equippedMask() {
      return slots.reduce((m,part,i) => owns(gear.equipped[part])?.itemId===ids[i] ? m|(1<<i) : m,0);
    }
    function grantOnce(request) {
      if (request.slot !== slot || request.rewardKey !== 'story.knife' || request.quantity !== 1
          || request.force || request.replay) return 'retry';
      if (gear.claimed['story.knife']) return 'alreadyGranted';
      if (!receive('iron_dagger')) return 'retry';
      gear.claimed['story.knife'] = true;
      return 'granted';
    }
    function getBonuses(requestedSlot) {
      const total = empty();
      if (requestedSlot !== slot) return total;
      const equipped = new Set(),catalog = new Set(gear.collection);
      const worn=empty(), knownEffects=empty();
      function add(dest,entry) {
        for (const key of fields) dest[key]+=valid(entry?.[key]);
      }
      if (!job) for (const part of slots) {
        const item = owns(gear.equipped[part]);
        if (!item || slotOf(item.itemId)!==part || equipped.has(item.itemId)) continue;
        equipped.add(item.itemId);
        add(worn,stats[item.itemId]);
        for (const option of item.options) add(worn,option);
      }
      for (const [rules,available,target] of [[sets,equipped,worn],[collections,catalog,knownEffects]]) {
        const awarded = new Set();
        for (const {id,requires,bonus} of rules) {
          if (!id || awarded.has(id) || !requires?.length || !requires.every(k=>available.has(k))) continue;
          awarded.add(id);
          add(target,bonus);
        }
      }
      if (trial) {
        worn.attackPct=Math.min(15,worn.attackPct);
        worn.walkPct=Math.min(10,worn.walkPct);
        knownEffects.attackPct=milestone(catalog.size);
        knownEffects.walkPct=0;
      }
      add(total,worn);add(total,knownEffects);
      return total;
    }
    // Production tables are intentionally empty. Incoming monster identity is checked
    // upstream by the bridge. This extra guard rejects reusing the same event object.
    function onDefeat(event) {
      if (!event || event.slot!==slot || event.source!=='story' || handled.has(event)
          || !Number.isInteger(event.dropLevel) || event.dropLevel<1
          || typeof event.boss!=='boolean') return false;
      const table = drops.find(row => ['monsterId','scene','quest','dropLevel','boss']
        .every(k=>row[k]===event[k]));
      if (!table) return false;
      handled.add(event);
      const amount = Number.isInteger(table.low) && table.low>=0 &&
        Number.isInteger(table.high) && table.high>=table.low
        ? table.low + Math.floor(random() * (table.high-table.low+1))
        : Math.floor(valid(table.coins));
      p.coins += amount;
      const item = table.itemId!=='iron_dagger' && known(table.itemId) && random()<Math.min(1,valid(table.chance))
        ? receive(table.itemId,true) : null;
      return {coins:amount,item};
    }
    return Object.freeze({slot,p,receive,equip,unequip,select,equippedMask,grantOnce,
      getBonuses,onDefeat,collectPending});
  }
  return Object.freeze({create, appearance, defaultBlade, slots, ids, trialDrops, milestone});
});
