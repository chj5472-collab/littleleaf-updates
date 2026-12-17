// Only for exercising room 1's independent 3e4a747 link. No production registration.
'use strict';
const {trialDrops} = require('./equipment.js');
const createLink = require('../equipment-link/story-equipment.js');

module.exports = function connectPreview(model) {
  const rows = trialDrops(), listeners = new Set();
  let active = null;
  function open(key) {
    if (active) return false;
    active = {...key, slot:model.slot};
    return true;
  }
  const link = createLink({
    grantOnce:model.grantOnce,
    getBonuses:model.getBonuses,
    // This version of link.bonus forwards only percentages. Its weaponAtk path
    // supplies the fixed term once. Do not also add model.getBonuses().attackFlat.
    getWeaponAtk:slot=>model.getBonuses(slot).attackFlat,
    onDefeat(data) {
      // Only reachable through link.defeated, after its real-story and death checks.
      const route = rows.find(row=>['scene','quest','monsterId','boss'].every(k=>row[k]===data[k]));
      if (route) model.onDefeat({...data,source:data.source??'story',dropLevel:data.dropLevel??route.dropLevel});
    },
    onWindowClosed(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    openShop:({shop})=>open({kind:'shop',shop}),
    openCompare:({quest})=>open({kind:'compare',quest})
  });
  return Object.freeze({
    beforeComplete:link.beforeComplete,
    defeated(mob,context) {
      if (mob?.source!=='story' || context.source!=='story' || context.slot!==model.slot) return false;
      const row = rows.find(r=>r.monsterId===context.monsterId && r.scene===context.scene &&
        r.quest===context.quest && r.boss===!!mob.storyBoss);
      if (!row || (context.dropLevel!==undefined && context.dropLevel!==row.dropLevel)) return false;
      return link.defeated(mob,context);
    },
    bonuses(slot,job) {
      return {...link.bonus(slot),attackFlat:link.weaponAtk(slot,job)};
    },
    eligible(story) {
      // This temporary projection is never assigned to the player or persisted.
      return link.knifeBackfill({story,adventurerGear:{grants:model.p.gear.claimed}});
    },
    interact:link.interact,
    onWindowClosed:link.onWindowClosed,
    openEquipment:()=>open({kind:'equipment'}),
    close(confirmed=false) {
      if (!active) return false;
      const event={...active};
      if (event.kind==='compare') event.compared=confirmed===true;
      try { for(const listener of [...listeners]) listener(Object.freeze(event)); }
      finally { active=null; }
      return true;
    }
  });
};
