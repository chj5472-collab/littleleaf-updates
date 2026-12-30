// Independent prototype. No game imports, registration, automatic grants or storage I/O.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LeafEquipment = api;
})(typeof window === 'undefined' ? null : window, () => {
  'use strict';
  // 336215c is available explicitly for contract checks. The live branch's e144e21
  // interface is the default. Each instance owns exactly one ledger and one attack API.
  function contract(pinned) {
    const field = pinned ? 'adventurerGear' : 'gear';
    const slots = Object.freeze(['blade','hat','shirt','pants','gloves','boots','cape']);
    const ids = Object.freeze([pinned?'adv_iron_dagger':'iron_dagger','straw_hat','worn_cotton_shirt','farm_pants',
      'cotton_gloves','worn_leather_shoes','faded_cloak']);
    const campIds = Object.freeze(pinned ? [] : [
      'steel_hunting_knife','traveler_leather_hat','sturdy_leather_vest','hunter_leather_pants',
      'hunting_leather_gloves','traveler_boots','forest_cloak'
    ]);
    // Keep the two-shop list stable for existing balance tools and price tables.
    const itemIds = Object.freeze([...ids,...campIds]);
    // Caldeon reuses Windhaven counter IDs, so check the scene as well.
    const gearDesk=at=>at?.target==='windhaven_weapon'||at?.target==='windhaven_armor'||at?.target==='windhaven_smith';
    const capitalGear=at=>at?.scene==='caldeonCity'&&gearDesk(at);
    const promotedDesk=(at,map)=>capitalGear(at)||at?.scene==='windhaven'&&gearDesk(at)&&
      map?.storyId==='windhaven'&&map.shops?.includes(at);
    // The first three city markets are separate maps. Keep a single whitelist
    // for shop sessions, purchases and the smith. Descriptors belong to a map.
    const markets={stillwater_market:'mage',pinewatch_market:'archer',emberstep_market:'fighter'};
    const marketJob=scene=>Object.hasOwn(markets,scene)?markets[scene]:null;
    const marketShop=(scene,target)=>marketJob(scene)&&(target===scene+'_weapon'||target===scene+'_armor');
    function cityDesk(at,map,a){
      const j=map?.journey,scene=map?.storyId,job=marketJob(scene);
      return !!(job&&map.cityDistrict==='market'&&j?.i===7&&scene===j.key+'_market'&&j.job===job&&
        a?.job===job&&a.level>=10&&a.hp>0&&a.story&&window.LeafFirstJob?.eligible(a)&&
        at?.cityMarket===true&&map.shops?.includes(at)&&at.scene===scene&&at.target===scene+'_'+at.kind&&
        ['general','weapon','armor','smith'].includes(at.kind)&&!!at.generalStore===(at.kind==='general')&&
        Math.abs(a.x-at.x)<=at.rangeX&&Math.abs(a.y-at.y)<=at.rangeY);
    }
    function stockedBy(shop,id,scene,actor){
      const job=marketJob(scene);
      if(job){
        const item=offer(id)?.item;
        if(!item?.roadBasic||item.job!==job||![10,15].includes(item.level)||
           shop!==scene+(item.slot==='weapon'?'_weapon':'_armor'))return false;
        // A first-job character can purchase the next tier in advance. A
        // specialist revisiting home is offered only their own weapon kit.
        return !actor||actor.job===job&&(!actor.secondJob||window.LeafFirstJob.usable(actor,item));
      }
      if(scene==='caldeonCity')return !!shop&&offer(id)?.shop===shop;
      if(shop==='duncan'||shop==='veron')return ids.includes(id);
      const i=itemIds.indexOf(id);
      return i>=0&&shop===(slots[i%slots.length]==='blade'?'windhaven_weapon':'windhaven_armor');
    }
    const huntIds = Object.freeze(pinned ? [] : [
      'amethyst_fang','sprout_slime_cap','windleaf_tunic','hill_leaf_pants',
      'jade_training_gloves','redcap_boots','starlight_cape'
    ]);
    const allIds = Object.freeze([...itemIds,...huntIds]);
    // Preserve total rates. Conditional on a gear drop every adventurer item is equally likely.
    const fieldLoot=Object.freeze(pinned?{}:{farm:.05,hill:.05,wind:.07,mushroom:.05,
      crystal:.05,mistVale:.05,mapleDusk:.06,whisperWood:.07,darkSanctum:.08});
    function fieldItem(scene,roll){
      const chance=fieldLoot[scene];
      if(!Number.isFinite(roll)||roll<0||!(roll<chance))return null;
      return allIds[Math.min(allIds.length-1,Math.floor(roll/chance*allIds.length))];
    }
    const gradeNames=Object.freeze(['일반','희귀','영웅','유니크','전설','신화']);
    const gradeColors=Object.freeze(['#ffffff','#70c6ff','#d9a1ff','#ffda50','#ff963f','#ff6464']);
    const setLevels=Object.freeze([1,5,7]);
    const levelOf=id=>setLevels[Math.floor(allIds.indexOf(id)/slots.length)]??1;
    // Mythic remains reserved until levels above 60 have a defined progression.
    const gradeCap=level=>level<=10?3:level<=30?4:5;
    const canWear=(player,id)=>!Number.isFinite(player?.level)||player.level>=levelOf(id);
    // Integer steps, with tenths for percentage stats. Level is the item's requirement.
    const specs=[
      ['attackFlat','공격력','',3,4],['maxMp','최대 MP','',3,4],
      ['maxHp','최대 HP','',5,6],['reduce','받는 피해 감소','%',1,2],
      ['haste','공격속도','%',1,2],['walkPct','이동속도','%',1,2],
      ['critChancePct','치명타 확률','%p',1,2]
    ];
    function rangeAt(level,part,rank=1){
      if(!Number.isInteger(level)||level<1||level>30||!slots.includes(part)||
        !Number.isInteger(rank)||rank<1||rank>gradeCap(level))return null;
      let start,count,step=1,scale=1;
      if(part==='blade'){
        start=level<5?[0,1,1,2,2][level]:level-2;
        count=level<5?[0,3,4,3,4][level]:level<=10?4:level<20?5:level<25?6:level<30?7:8;
      }else if(part==='shirt'||part==='hat'){
        const band=[1,5,7,10,15,20,25,30].filter(n=>level>=n).length-1;
        start=(part==='shirt'?[5,10,15,20,30,40,50,60]:[5,5,10,15,20,25,30,35])[band];
        step=5;count=level<=10?1:2;
      }else{
        scale=10;
        const fast=part==='gloves'||part==='boots';
        count=fast?11:6;
        start=(fast?10:5)+level-(level<5?1:0);
        if(part==='gloves')start+=Math.max(0,level-10);
        if(part==='cape')start+=Math.max(0,level-20);
      }
      start+=(rank-1)*step*count;
      return Object.freeze({min:start/scale,max:(start+step*(count-1))/scale,step:step/scale,count});
    }
    const bands=allIds.map(id=>Array.from({length:gradeCap(levelOf(id))},(_,n)=>
      rangeAt(levelOf(id),slots[allIds.indexOf(id)%7],n+1)));
    const atStep=(band,n)=>Math.round((band.min+band.step*n)*10)/10;
    // Old saves used fixed widths for all sets. Preserve the birth rank and relative roll.
    function migrateBase(row){
      const i=allIds.indexOf(row.itemId),v=row.baseRoll;
      if(row.rollVersion===2||!Number.isInteger(v))return v;
      const [,,,min,width]=specs[i%7],offset=v-min;
      const band=bands[i][Math.floor(offset/width)];
      if(!band)return;
      const pos=band.step===1&&v>=band.min&&v<=band.max?v-band.min:
        Math.round(offset%width*(band.count-1)/(width-1));
      return atStep(band,pos);
    }
    function intrinsic(row){
      const i=allIds.indexOf(row?.itemId);
      if(pinned||i<0)return null;
      const [key,label,unit]=specs[i%7],floor=gradeOf(row);
      const saved=row.baseRoll;
      const found=bands[i].findIndex(b=>Number.isFinite(saved)&&saved>=b.min&&saved<=b.max&&
        atStep(b,Math.round((saved-b.min)/b.step))===saved);
      const rank=Math.max(floor,found+1),band=bands[i][rank-1];
      const value=found+1===rank?saved:key==='attackFlat'?band.max:
        ['haste','walkPct'].includes(key)&&i>=7&&rank===1?2:band.min;
      return {key,label,unit,value,rank,color:gradeColors[rank-1],text:label+' +'+value+unit};
    }
    function rollBase(row,rank,random){
      const i=allIds.indexOf(row.itemId);
      if(i<0||pinned||row.baseRoll!=null)return;
      if(!rank)row.baseRoll=intrinsic(row).value;
      else{
        const band=bands[i][Math.max(gradeOf(row),Math.min(rank,bands[i].length))-1];
        const n=random();
        if(!band||!Number.isFinite(n)||n<0||n>=1)return;
        row.baseRoll=atStep(band,Math.floor(n*band.count));
      }
      row.rollVersion=2;
    }
    function equippedBase(player,part){
      if(player?.job&&(part==='hat'||part==='gloves')&&typeof window!=='undefined')
        return window.LeafFirstJob?.stat(player,part==='hat'?'maxMp':'haste')||0;
      const gear=player?.gear,uid=gear?.equipped?.[part];
      if(!uid||player.job||!Array.isArray(gear.inventory))return 0;
      const row=gear.inventory.find(r=>r?.uid===uid);
      if(!row||row.pending||!canWear(player,row.itemId)||slots[allIds.indexOf(row.itemId)%7]!==part)return 0;
      return intrinsic(row).value+(part==='gloves'&&Number.isInteger(row.enhance)&&row.enhance>0&&row.enhance<=(globalThis.LeafForge?.limit??10)?row.enhance:0);
    }
    function itemPlan(id){
      const it=first(id);
      return it?window.LeafFirstJob.plan(it):null;
    }
    function gradeOf(item){
      const id=item?.itemId,plan=itemPlan(id);
      const lines=Array.isArray(item?.options)?item.options.length:0;
      return Math.min(gradeCap(plan?.level??levelOf(id)),lines||plan?.rank||1);
    }
    function bestGrade(gear,id){
      if(!gear?.collection?.includes(id))return 0;
      const plan=itemPlan(id);
      if(!allIds.includes(id)&&!plan)return 0;
      const rank=gear.bestGrades?.[id];
      return Number.isInteger(rank)&&rank>0&&rank<=gradeNames.length?Math.min(rank,gradeCap(plan?.level??levelOf(id))):1;
    }
    function rememberGrade(gear,item){
      if(item.pending||!allIds.includes(item.itemId)&&!first(item.itemId))return;
      const rank=gradeOf(item);
      if(rank>1&&rank>bestGrade(gear,item.itemId))(gear.bestGrades??={})[item.itemId]=rank;
    }
    const knife = ids[0], reward = 'story.knife';
    const defaultBlade = Object.freeze({name:'낡은 단검', itemId:null, attackFlat:0,
      sellable:false, dismantlable:false, collectible:false});
    const prologue = new Set(['sleep','wake','palm']);
    // Visual only: occupied slots, camp and hunt flags each occupy seven bits. Never save this mask.
    function lookFor(i, id) {
      const bit=1<<i;
      if(id&&id===huntIds[i])return bit|(bit<<14);
      return id===ids[i] ? bit : id && id===campIds[i] ? bit|(bit<<7) : 0;
    }
    function appearance(mask, frame = {}) {
      const weaponVisible = !prologue.has(frame.motionId) && frame.weaponVisible !== false
        && frame.guard !== null;
      return {mask:mask & 127, weaponVisible,
        weapon:weaponVisible ? (mask & 1 ? (mask & 16384 && huntIds.length ? huntIds[0] : mask & 128 && campIds.length ? campIds[0] : knife) : 'worn_dagger') : null};
    }

    // AGREEMENT.md 336215c. Only the last column (sample item index) is a lab fixture.
    const routes = Object.freeze([
      ['farm','grass','grass_slime',1,false,.05,1,2,1],
      ['hill','stone','grass_slime',2,false,.05,1,3,2],
      ['wind','rage','grass_slime',5,false,.07,2,4,3],
      ['training','skill','grass_slime',6,false,.07,2,5,4],
      ['mushroom','hunt','mushroom_slime',7,false,.08,3,6,5],
      ['crystal','test','crystal_slime',9,false,.10,4,7,6],
      ['cave','boss','corrupted_crystal_slime',9,true,1,15,25,6]
    ].map(([scene,quest,monsterId,dropLevel,boss,chance,low,high,index]) =>
      Object.freeze({scene,quest,monsterId,dropLevel,boss,chance,low,high,itemId:ids[index]})));
    function trialDrops(choices={}) {
      return routes.map(r=>({...r,itemId:choices[r.scene] ?? r.itemId}));
    }
    // Explicit opt-in. Neither creating a normal session nor opening the catalog enables drops.
    function huntDrops() {
      if(pinned)return [];
      const slotByScene={farm:1,hill:3,wind:2,training:4,mushroom:5,crystal:6,cave:0};
      return routes.map(r=>({...r,itemId:huntIds[slotByScene[r.scene]]}));
    }
    const valid = x => Number.isFinite(x) && x >= 0 ? x : 0;
    const milestone = count => Math.min(4, Math.floor(valid(count)/7));
    const first = id => !pinned && typeof window!=='undefined' && window.LeafFirstJob?.get(id);
    const offer=id=>!pinned&&typeof window!=='undefined'&&window.LeafFirstJob?.offer?.(id);
    const slotOf = id => slots[allIds.indexOf(id)%slots.length] || (first(id)?.slot);
    const rows = value => Array.isArray(value) ? value : [];
    const archived = id => first(id) && !offer(id) && !window.LeafFirstJob.wearable?.(first(id)) && !window.LeafFirstJob.enabled;
    // Recount after each trade. Carried adventurer copies never unlock extra job slots.
    function bagUsage(player,inventory=pinned?player?.[field]?.items:player?.[field]?.inventory){
      const promoted=!pinned&&typeof window!=='undefined'&&window.LeafFirstJob?.eligible?.(player);
      let used=0,stored=0;
      for(const row of rows(inventory)){
        if(!row||row.pending||archived(row.itemId))continue;
        if(promoted&&allIds.includes(row.itemId))stored++;
        else used++;
      }
      return {used,stored};
    }
    // Copy v1 data. Unknown versions must never be silently replaced with empty gear.
    function restoreGear(data, catalogIds=ids, level) {
      if (data != null && data.version !== 1) throw new RangeError('Unsupported '+field+' version');
      const seen = new Set();
      function readItems(list, pending) {
        const result = [];
        for (const item of rows(list)) {
          if (!item || typeof item.uid !== 'string' || !item.uid.trim() || seen.has(item.uid)
              || !slotOf(item.itemId) || (pinned && pending && item.itemId === knife)) continue;
          seen.add(item.uid);
          result.push({uid:item.uid,itemId:item.itemId,
            ...(!pinned&&allIds.includes(item.itemId)?{baseRoll:intrinsic({...item,baseRoll:migrateBase(item)}).value,rollVersion:2}:{}),
            enhance:Number.isSafeInteger(item.enhance) && item.enhance>=0 ? item.enhance : 0,
            options:rows(item.options).filter(o=>o && typeof o==='object' && !Array.isArray(o))
              .map(o=>({...o}))});
        }
        return result;
      }
      const inventory = rows(data?.inventory);
      const items = readItems(pinned ? data?.items : inventory.filter(i=>!i?.pending),false);
      const pendingDrops = readItems(pinned ? data?.pendingDrops : inventory.filter(i=>i?.pending),true);
      const equipped = {};
      for (const part of slots) {
        const uid = data?.equipped?.[part];
        equipped[part] = items.some(i=>i.uid===uid && !first(i.itemId) && (pinned||canWear({level},i.itemId)) && slotOf(i.itemId)===part) ? uid : null;
      }
      const known = new Set([...allIds,...catalogIds]);
      const catalog = new Set(rows(pinned ? data?.catalog : data?.collection).filter(id=>known.has(id)||first(id)));
      for (const item of items) catalog.add(item.itemId);
      const grants = Object.fromEntries(Object.entries((pinned ? data?.grants : data?.claimed) ?? {}).filter(([,v])=>v===true));
      if (pinned) return {version:1,items,equipped,catalog:[...catalog],grants,pendingDrops};
      for (const item of pendingDrops) item.pending=true;
      const restored={version:1,inventory:items.concat(pendingDrops),equipped,collection:[...catalog],claimed:grants};
      for(const id of catalog){
        const rank=bestGrade(data,id);
        if(rank>1)(restored.bestGrades??={})[id]=rank;
      }
      items.forEach(item=>rememberGrade(restored,item));
      if(Number.isSafeInteger(data?.forgeShards)&&data.forgeShards>=0)restored.forgeShards=data.forgeShards;
      if(Number.isSafeInteger(data?.forgeHighShards)&&data.forgeHighShards>=0)restored.forgeHighShards=data.forgeHighShards;
      if(Array.isArray(data?.firstPresets)){
        restored.firstPresets=data.firstPresets.slice(0,3).map(entry=>{
          if(!entry||typeof entry.job!=='string'||!Array.isArray(entry.pieces)||entry.pieces.length!==7)return null;
          return {job:entry.job,weapon:entry.weapon,armor:entry.armor,
            pieces:entry.pieces.map(r=>r===null?null:{uid:r?.uid,itemId:r?.itemId})};
        });
      }
      if(data?.firstEquipped||data?.firstStyle){
        if(data.firstStyle)restored.firstStyle={...data.firstStyle};
        restored.firstEquipped={...data.firstEquipped};
        if(typeof window!=='undefined')window.LeafFirstJob?.restore(restored);
      }
      return restored;
    }

    function create({slot=0, coins=0, job=null, player=job?{coins,job}:{coins}, capacity=Infinity, stats={}, sets=[],
                     catalogIds=ids, collections=[], separateCarried=false, trial=pinned, drops=trial?routes:[],
                     random=Math.random, weaponAtk=trial?4:0}={}) {
      if (!Number.isInteger(slot) || slot < 0) throw new TypeError('slot');
      if (capacity!==Infinity && (!Number.isSafeInteger(capacity) || capacity<0)) throw new TypeError('capacity');
      if (player[pinned?'gear':'adventurerGear']!=null) throw new Error('Select the matching gear contract');
      const p = player, gear = restoreGear(p[field],catalogIds,p.level);
      p[field] = gear;
      if (p.coins == null) p.coins = 0;
      const inventory=pinned?gear.items:gear.inventory;
      const catalog=pinned?gear.catalog:gear.collection;
      const grants=pinned?gear.grants:gear.claimed;
      const handled = new WeakSet(), known = new Set([...allIds,...catalogIds]);
      const allocated = new Set([...inventory,...(gear.pendingDrops||[])].map(i=>i.uid));
      // A sold copy must not silently bind to another drop after reloading.
      for(const preset of gear.firstPresets||[])
        for(const r of preset?.pieces||[])if(r?.uid)allocated.add(r.uid);
      if(Array.isArray(p.buyback))for(const sale of p.buyback)
        if(sale?.row?.uid)allocated.add(sale.row.uid);
      let serial = 0, lessonUid = null;
      const owns = uid => inventory.find(i=>i.uid===uid && !i.pending && !archived(i.itemId));
      const bag = () => inventory.filter(i=>!i.pending&&!archived(i.itemId));
      const pending = () => pinned ? gear.pendingDrops.slice() : inventory.filter(i=>i.pending&&!archived(i.itemId));
      const used = () => separateCarried&&!pinned?bagUsage(p,inventory).used:bag().length;
      const room = () => capacity===Infinity || used()<capacity;
      function register(item) {
        if (!catalog.includes(item.itemId)) catalog.push(item.itemId);
        if(!pinned)rememberGrade(gear,item);
      }
      function receive(itemId, allowPending=false) {
        const waiting = !room();
        if (archived(itemId) || !slotOf(itemId) || (waiting && (!allowPending || pinned && itemId===knife))) return null;
        let uid;
        do { uid='g'+(++serial); } while (allocated.has(uid));
        allocated.add(uid);
        const item = {uid,itemId,enhance:0,options:[]};
        if (waiting && pinned) gear.pendingDrops.push(item);
        else {
          if (waiting) item.pending=true;
          else register(item);
          inventory.push(item);
        }
        return item;
      }
      function collectPending() {
        const count=Math.max(0,capacity-used());
        const collected=pinned ? gear.pendingDrops.splice(0,count) : pending().slice(0,count);
        for (const item of collected) {
          if (pinned) inventory.push(item);
          else delete item.pending;
          register(item);
        }
        return collected;
      }
      function protectLesson(uid) {
        if (uid!==null && owns(uid)?.itemId!==knife) return false;
        lessonUid=uid;
        return true;
      }
      function equip(uid) {
        const item = owns(uid);
        if (!item || !slotOf(item.itemId) || first(item.itemId) || p.job || (!pinned&&!canWear(p,item.itemId))) return false;
        gear.equipped[slotOf(item.itemId)] = uid;
        return true;
      }
      function unequip(part) {
        if (!slots.includes(part)) return false;
        gear.equipped[part] = null;
        return true;
      }
      function select(mask) {
        slots.forEach((part,i) => {
          if (!(mask & (1<<i))) return unequip(part);
          const id=mask & (16384<<i) && !pinned ? huntIds[i] :
            mask & (128<<i) && !pinned ? campIds[i] : ids[i];
          const item = inventory.find(row=>!row.pending && row.itemId===id);
          if (item) equip(item.uid);
        });
        return equippedMask();
      }
      function visualMask() {
        return p.job ? 0 : slots.reduce((m,part,i) =>
          m | lookFor(i,owns(gear.equipped[part])?.itemId),0);
      }
      function equippedMask() { return visualMask() & 127; }
      function grantOnce(request={}) {
        if (request.slot!==slot || request.rewardKey!==reward || request.quantity!==1 ||
            request.force || request.replay) return 'retry';
        if (grants[reward]===true) return 'alreadyGranted';
        const blade=receive(knife);
        if (!blade) return 'retry';
        if(!pinned&&typeof window!=='undefined')window.LeafOptions?.acquired(blade,'quest');
        grants[reward] = true;
        return 'granted';
      }
      function getWeaponAtk(requestedSlot) {
        const blade=owns(gear.equipped.blade);
        if (requestedSlot!==slot || p.job || slotOf(blade?.itemId)!=='blade') return 0;
        const fallback=blade.itemId===knife ? weaponAtk : trial ? 6 : 0;
        return valid(!pinned&&stats[blade.itemId]?.attackFlat!=null?intrinsic(blade).value:stats[blade.itemId]?.attackFlat ?? fallback) +
          blade.options.reduce((total,o)=>total+valid(o.attackFlat),0);
      }
      function getBonuses(requestedSlot) {
        const result=(attackPct,walkPct)=>pinned ? {attackPct,walkPct}
          : {attackFlat:getWeaponAtk(requestedSlot),attackPct,walkPct};
        if (requestedSlot!==slot) return result(0,0);
        let attack=0, walk=0;
        function add(entry) {
          attack+=valid(entry?.attackPct);
          walk+=valid(entry?.walkPct);
        }
        const worn = new Set(), awarded = new Set();
        if (!p.job) {
          for (const part of slots) {
            const item = owns(gear.equipped[part]);
            if (!item || slotOf(item.itemId)!==part || worn.has(item.itemId)) continue;
            worn.add(item.itemId);
            add(!pinned&&stats[item.itemId]?.walkPct!=null?{walkPct:intrinsic(item).value}:stats[item.itemId]);
            item.options.forEach(add);
          }
          for (const rule of sets) {
            if (!rule.id || awarded.has(rule.id) || !rule.requires?.length ||
                !rule.requires.every(id=>worn.has(id))) continue;
            awarded.add(rule.id);
            add(rule.bonus);
          }
        }
        const entries=new Set(catalog.filter(id=>known.has(id)));
        if (trial) return result(Math.min(15,attack)+milestone(entries.size),Math.min(10,walk));
        // Existing non-trial fixture for custom effects. Never mixed with milestone bonuses.
        awarded.clear();
        for (const rule of collections) {
          if (!rule.id || awarded.has(rule.id) || !rule.requires?.length ||
              !rule.requires.every(id=>entries.has(id))) continue;
          awarded.add(rule.id);
          add(rule.bonus);
        }
        return result(attack,walk);
      }
      // The link checks source and object identity before forwarding its original arguments.
      function onDefeat(event) {
        if (!event || event.slot!==slot || handled.has(event)) return false;
        if (event.source!=='story' && !(pinned && event.source===undefined)) return false;
        const table = drops.find(row=>['monsterId','scene','quest','boss'].every(k=>row[k]===event[k]));
        if (!table || (!pinned && (event.dropLevel!==table.dropLevel || !Number.isInteger(event.dropLevel)))) return false;
        handled.add(event);
        const coins = table.coins ?? (table.low + Math.floor(random() * (table.high-table.low+1)));
        p.coins += coins;
        const win = random() < table.chance;
        const item = win && table.itemId!==knife ? receive(table.itemId,true) : null;
        return {coins,item,dropLevel:table.dropLevel};
      }

      const listeners = new Set();
      let current = null, closing = false;
      function open(info) {
        if (current) return false;
        current = Object.freeze({...info,slot});
        return true;
      }
      function onWindowClosed(listener) {
        if (typeof listener!=='function') return ()=>{};
        listeners.add(listener);
        return ()=>listeners.delete(listener);
      }
      function closeWindow(confirmed=false) {
        if (!current || closing) return false;
        closing = true;
        const event = current.kind==='compare'
          ? Object.freeze({...current,compared:confirmed===true}) : current;
        try { for (const listener of [...listeners]) listener(event); }
        finally { current=null; closing=false; }
        return true;
      }
      // Prices are supplied by the independent shop's test inventory.
      function buy(itemId,price) {
        if (current?.kind!=='shop' || !stockedBy(current.shop,itemId,current.scene,p) || !Number.isSafeInteger(price) || price<1 || p.coins<price) return null;
        if(marketJob(current.scene)&&price!==offer(itemId)?.buy)return null;
        // A returning visitor's adventurer copies are kept outside the job bag.
        if(separateCarried&&p.job&&allIds.includes(itemId)&&bagUsage(p,inventory).stored>=capacity)return null;
        const item = receive(itemId);
        if (item) p.coins-=price;
        return item;
      }
      function expeditionDesk(shop,scene) {
        if(typeof window==='undefined'||!shop||!scene?.startsWith?.('finale_'))return false;
        const at=window.LeafExpeditionShop?.counter?.();
        return at?.target===shop&&at.scene===scene;
      }
      // Resolve all identities and guards before removing any item. Never pay coins here.
      function discardBatch(selected) {
        if(!Array.isArray(selected)||!selected.length)return false;
        const ids=new Set(selected.map(row=>row.uid));
        if(ids.size!==selected.length||ids.has(lessonUid)||ids.has(p.story?.forgeBladeUid)||
          inventory.filter(row=>ids.has(row.uid)).length!==selected.length)return false;
        const worn=new Set([...Object.values(gear.equipped),...Object.values(gear.firstEquipped||{})]);
        if(selected.some(row=>owns(row.uid)!==row||worn.has(row.uid)))return false;
        for(let i=inventory.length-1;i>=0;i--)if(ids.has(inventory[i].uid))inventory.splice(i,1);
        return true;
      }
      function sell(uid,price) {
        if (!Number.isSafeInteger(price) || price<0 || Object.values(gear.equipped).includes(uid)) return false;
        if (!owns(uid) || lessonUid===uid || p.story?.forgeBladeUid===uid || Object.values(gear.firstEquipped||{}).includes(uid)) return false;
        const index=inventory.findIndex(i=>i.uid===uid && !i.pending);
        if (index<0) return false;
        inventory.splice(index,1);
        p.coins+=price;
        return true;
      }
      return Object.freeze({slot,p,capacity,receive,equip,unequip,select,equippedMask,visualMask,grantOnce,buy,sell,discardBatch,
        ...(pinned?{getWeaponAtk}:{}),getBonuses,bag,pending,protectLesson,onDefeat,collectPending,onWindowClosed,closeWindow,
        openEquipment:()=>open({kind:'equipment'}),
        // The trade window also serves life instructors. Their tools are
        // permanent upgrades, never entries in stockedBy or the gear bag.
        openShop:({shop,scene}={})=>(['life_mine','life_gather','life_explore'].includes(shop)||
          expeditionDesk(shop,scene)||(
          marketJob(scene)?marketJob(scene)===p.job&&marketShop(scene,shop):
          ['duncan','camp','veron','windhaven_weapon','windhaven_armor','windhaven_smith'].includes(shop))) && open({kind:'shop',shop,scene}),
        openCompare:({quest}={})=>quest==='gear' && open({kind:'compare',quest})});
    }
    function lessonKnifeUid(story) {
      return story?.id==='knife' && !story.count && !story.history?.knife &&
        (story.status==='active'||story.status==='ready') ? story.knifeUid : undefined;
    }
    return Object.freeze({lessonKnifeUid,create,restoreGear,bagUsage,appearance,defaultBlade,slots,ids,campIds,itemIds,capitalGear,promotedDesk,cityDesk,stockedBy,trialDrops,milestone,huntIds,allIds,huntDrops,fieldLoot,fieldItem,gradeNames,gradeColors,setLevels,levelOf,gradeCap,rangeAt,canWear,intrinsic,rollBase,equippedBase,gradeOf,bestGrade,rememberGrade});
  }
  return Object.freeze(contract(false));
});

;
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
    if ((['windhaven','caldeonCity'].includes(scene)&&['windhaven_weapon','windhaven_armor','windhaven_smith'].includes(target)) || (scene==='village' && ['duncan','veron'].includes(target)) || (scene==='camp' && target==='camp'))
      return equipment?.openShop?.({shop:target,scene}) === true;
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
