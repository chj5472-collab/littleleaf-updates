// Only for exercising the shared independent link. No production registration.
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
    onDefeat:model.onDefeat,
    onWindowClosed(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    openShop:({shop})=>open({kind:'shop',shop}),
    openCompare:({quest})=>open({kind:'compare',quest})
  });
  return Object.freeze({
    beforeComplete:link.beforeComplete,
    startKnife:request=>link.startKnife(request,model.p),
    resumeKnife:uid=>link.knifeLesson(model.p,model.slot,uid),
    defeated(mob,context) {
      if (mob?.source!=='story' || context.source!=='story' || context.slot!==model.slot) return false;
      const row = rows.find(r=>r.monsterId===context.monsterId && r.scene===context.scene &&
        r.quest===context.quest && r.boss===!!mob.storyBoss);
      if (!row || context.dropLevel!==row.dropLevel) return false;
      return link.defeated(mob,context);
    },
    bonuses:link.bonus,
    eligible:story=>link.knifeBackfill({story,gear:model.p.gear}),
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
