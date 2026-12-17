'use strict';
// In-memory test session. The game does not load this file.
function createEquipmentLab(E, createLink, {random=Math.random,slot=0,capacity=7,player={coins:60},lessonUid=null}={}) {
  // These item effects, prices, inventories and sample assignments are for testing only.
  const stats={cotton_gloves:{attackPct:1},worn_leather_shoes:{walkPct:1},
    hunting_leather_gloves:{attackPct:1},traveler_boots:{walkPct:1}};
  const stock={duncan:[0,1,2,3,4,5,6],camp:[7,8,9,10,11,12,13]};
  const prices=[12,5,8,8,6,6,9,24,10,16,16,12,12,18];
  const routes=E.huntDrops();
  Object.assign(stats,{amethyst_fang:{attackFlat:6},jade_training_gloves:{attackPct:1},redcap_boots:{walkPct:1}});
  const model=E.create({slot,capacity,player,random,stats,trial:true,drops:routes});
  const link=createLink(model), gear=player.gear;
  const knife={slot,rewardKey:'story.knife',quantity:1};
  let page=null, lastClose=null, compared=false;
  let lesson=lessonUid?link.knifeLesson(player,slot,lessonUid):null;
  if (lesson) model.protectLesson(lesson.uid);
  function startKnife(flags={}) {
    const report=link.startKnife({...flags,slot,quest:'knife'},player);
    if (report.lesson) {
      lesson=report.lesson;
      model.protectLesson(lesson.uid);
    }
    return report;
  }
  function manualEquip(uid) {
    if (!model.equip(uid)) return false;
    if (lesson?.confirm({player,slot,uid,source:'manual'})) {
      lesson=null;
      model.protectLesson(null);
    }
    return true;
  }
  const off=link.onWindowClosed(event=>{
    lastClose=event;
    if (event.kind==='compare' && event.slot===slot && event.quest==='gear' && event.compared &&
        link.beforeComplete({slot,quest:'gear',compared:event.compared})==='pass') compared=true;
  });
  function close(confirmed=false) {
    if (!page) return false;
    const closed=model.closeWindow(confirmed);
    if (closed) page=null;
    return closed;
  }
  function open(next) {
    if (page) return false;
    let opened;
    switch(next) {
      case 'hunt': case 'knife': case 'catalog': opened=model.openEquipment();break;
      case 'duncan': opened=link.interact({scene:'village',target:next});break;
      case 'camp': opened=link.interact({scene:'camp',target:next});break;
      case 'compare': opened=link.interact({scene:'training',target:'leon',quest:'gear'});break;
      default:return false;
    }
    if (opened) page=next;
    return opened;
  }
  function purchase(i) {
    if (!stock[page]?.includes(i)) return null;
    return model.buy(E.itemIds[i],prices[i]);
  }
  // Detached lab only. Use the matching camp slot's resale until ① approves pricing.
  const resale=i=>Math.floor(prices[i>=14?i-7:i]/2);
  function sell(uid) {
    const item=model.bag().find(item=>item.uid===uid);
    return !!item && model.sell(uid,resale(E.allIds.indexOf(item.itemId)));
  }
  function backfill(story) {
    if (gear.claimed[knife.rewardKey]===true) return 'alreadyGranted';
    if (!link.knifeBackfill({story,gear})) return 'ineligible';
    return model.grantOnce(knife);
  }
  function hunt(index,count,source='story') {
    const route=routes[index];
    if (!route || !Number.isSafeInteger(count) || count<1 || count>100) return null;
    const {scene,quest,monsterId,boss}=route;
    const before=player.coins, bag=model.bag().length, pending=model.pending().length;
    for (let i=0;i<count;i++) {
      const mob={storyMob:true,storyBoss:boss,alive:false,level:1,source,monsterId};
      link.defeated(mob,{slot,scene,quest,dropLevel:route.dropLevel,source:mob.source,monsterId:mob.monsterId});
    }
    return {coins:player.coins-before,bag:model.bag().length-bag,pending:model.pending().length-pending};
  }
  // Synthetic IDs exist only inside the detached calculator, never in the test character.
  function sample(count,cap=false) {
    const ids=Array.from({length:28},(_,i)=>'sample_'+i);
    // An equipped sample counts toward the selected milestone.
    const catalog=ids.slice(0,cap?Math.max(0,count-1):count);
    const probe=E.create({slot,trial:true,catalogIds:ids,player:{gear:{version:1,collection:catalog},
      job:player.job},sets:cap?[{id:'test',requires:[E.ids[0]],bonus:{attackPct:30,walkPct:30}}]:[]});
    if (cap) probe.equip(probe.receive(E.ids[0]).uid);
    const {attackPct,walkPct}=probe.getBonuses(slot);
    return {attackPct,walkPct};
  }
  return Object.freeze({model,link,gear,stats,stock,prices,resale,purchase,sell,hunt,backfill,
    routes,sample,open,close,manualEquip,startKnife,get lessonUid(){return lesson?.uid??null},get page(){return page},get lastClose(){return lastClose},
    get compared(){return compared},dispose(){close();off()}});
}
if (typeof module!=='undefined') module.exports=createEquipmentLab;
