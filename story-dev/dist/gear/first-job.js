'use strict';
// One inventory, one permanent collection, two independent loadouts. The old seven
// slots remain intact when changing jobs. Only UIDs go into the new loadout.
window.LeafFirstJob=(()=>{
 const armor=window.LeafSharedArmor,plans=window.LeafFirstJobGearData;
 const items=[...armor.items,...armor.exclusive,...window.LeafFirstWeapons.list()];
 const definitions=new Map(items.map(item=>[item.id,item]));
 const get=id=>definitions.get(id),plan=item=>plans.get(item);
 const jobs=window.LeafFirstJobDrops.jobs;
 const eligible=a=>!!a&&!a.secondJob&&jobs.includes(a.job);
 const parts=Object.keys(plans.slots);
 const price=item=>[0,4,6,9,12][plan(item).rank];
 const rows=(a,part)=>eligible(a)&&Array.isArray(a.gear?.inventory)?a.gear.inventory.filter(r=>{
  const item=get(r?.itemId);
  return item&&typeof r.uid==="string"&&r.uid.trim()&&!r.pending&&(!item.job||item.job===a.job)&&(!part||item.slot===part);
 }):[];
 const equipped=(a,row)=>!!row&&a.gear?.firstEquipped?.[get(row.itemId)?.slot]===row.uid;
 const usable=(a,item)=>eligible(a)&&item&&(!item.job||item.job===a.job)&&a.level>=plan(item).level;
 function restore(g){
  const result={};
  for(const part of parts){
   const uid=g.firstEquipped?.[part];
   if(uid&&g.inventory.some(r=>!r.pending&&r.uid===uid&&get(r.itemId)?.slot===part))result[part]=uid;
  }
  g.firstEquipped=result;
  if(g.firstStyle)g.firstStyle=Object.fromEntries(Object.entries(g.firstStyle).filter(([part,id])=>
   parts.includes(part)&&get(id)?.slot===part&&g.collection.includes(id)));
 }
 const effects={
  rabbit:{2:{walkPct:2},3:{radius:40}},fairy:{2:{attackPct:2},3:{rest:2}},
  vampire:{2:{critChancePct:3},3:{drain:2}},storm:{2:{walkPct:3},3:{speed:4}},
  rage:{2:{attackPct:3},3:{rage:5}},moon:{2:{critChancePct:4},3:{critDamagePct:12}},
  lion:{2:{attackPct:3},4:{critDamagePct:10},6:{skill:5},7:{boss:5}},
  citadel:{2:{guard:5},4:{hpPct:8},6:{reduce:4},7:{brace:8}},
  stars:{2:{mpPct:6},4:{critChancePct:4},6:{skill:6},7:{cooldown:5}},
  sun:{2:{mpPct:6},4:{healing:8},6:{regen:8},7:{shield:10}},
  grove:{2:{range:4},4:{walkPct:3},6:{skill:5},7:{haste:5}},
  falcon:{2:{speed:4},4:{critChancePct:4},6:{pierce:6},7:{air:8}},
  tiger:{2:{basic:4},4:{walkPct:3},6:{chain:5},7:{combo:6}},
  dragon:{2:{critDamagePct:12},4:{skill:5},6:{boss:6},7:{ultimate:8}}
 };
 const cache=new WeakMap(),empty={stats:{},items:{},counts:{},buffs:{}};
 const prepared=new Set();
 function prepare(job){
  if(!jobs.includes(job)||prepared.has(job))return;
  prepared.add(job);
  Promise.all([armor.ready,armor.prepare(job)]).then(()=>{if(typeof p!=='undefined'&&p?.job===job)cache.delete(p)},()=>prepared.delete(job));
 }
 function compatible(a,part,item,worn){
  if(!eligible(a)||!item||item.slot!==part||item.job&&item.job!==a.job||
     !a.gear?.collection?.includes(item.id))return false;
  if(part==='weapon')return !!item.kit&&item.kit===a.equipment?.weapon;
  return !!worn[part]||part==='shirt'&&!!a.equipment?.armor;
 }
 function style(a,slot,part,id){
  if(!eligible(a)||a!==p||activeCharacterSlot!==slot||!Number.isInteger(slot)||slot<0||
     !a.gear||menuOpen!=='character'||!started||window.leafLoading||
     !StoryLedger.session(a,slot))return false;
  let next={...a.gear.firstStyle};
  if(part===null&&id===null){
   if(!Object.keys(next).length)return false;
   next={};
  }else{
   if(!parts.includes(part))return false;
   if(id===null){
    if(!next[part])return false;
    delete next[part];
   }else{
    if(next[part]===id||!compatible(a,part,get(id),load(a).items))return false;
    next[part]=id;
   }
  }
  a.gear.firstStyle=next;
  save();return true;
 }
 function power(stat,n){
  const level=Number.isInteger(n)&&n>=1&&n<=3?n:0;
  return stat.value+level*(stat.key==='maxHp'?5:1);
 }
 function load(a,preview=false){
  if(!eligible(a)||!a.gear?.firstEquipped&&!a.gear?.firstStyle)return empty;
  let l=cache.get(a);
  if(l&&l.gear===a.gear&&l.style===a.gear.firstStyle&&l.job===a.job&&l.level===a.level&&l.policy===window.LeafOptions&&l.kit===a.equipment?.weapon&&l.uniform===a.equipment?.armor)return l;
  const stats={},counts={},selected={},buffs=l?.gear===a.gear&&l.job===a.job?l.buffs:{};
  const plus=(k,n)=>stats[k]=(stats[k]||0)+n;
  let crit=0,optionChance=0,weaponLevel=0;
  const idsSeen=new Set(),duplicates=new Set();
  if(!Array.isArray(a.gear.inventory))return empty;
  for(const r of a.gear.inventory){
   if(idsSeen.has(r?.uid))duplicates.add(r?.uid);
   idsSeen.add(r?.uid);
  }
  for(const r of rows(a)){
   if(!equipped(a,r)||duplicates.has(r.uid))continue;
   const item=get(r.itemId);
   if(!usable(a,item)||item.kit&&a.equipment?.weapon!==item.kit||item.slot==='shirt'&&a.equipment?.armor)continue;
   selected[item.slot]=item;
   const {stat}=plan(item);
   plus(stat.key,power(stat,r.enhance));
   if(item.slot==='weapon')weaponLevel=r.enhance;
   const option=window.LeafOptions?.describe(r.options);
   if(option?.rank>0){
    const [k,v]=Object.entries(r.options[0])[0];
    if(k==='critChancePct')optionChance+=v;
    else plus(k,v);
    crit=Math.max(crit,window.LeafOptions.critical(r.options)?.damage||0);
   }
   if(item.set)counts[item.set]=(counts[item.set]||0)+1;
  }
  plus('critChancePct',Math.min(40,optionChance));
  plus('critDamagePct',crit);
  for(const [set,count] of Object.entries(counts))
   for(const [n,bonus] of Object.entries(effects[set]||{}))
    if(count>=+n)for(const [key,v] of Object.entries(bonus))plus(key,v);
  if(preview)return {stats,counts,items:selected};
  const visible={...selected};
  for(const part of parts){
   const skin=get(a.gear.firstStyle?.[part]);
   if(compatible(a,part,skin,selected))visible[part]=skin;
  }
  const ids=Object.values(visible).filter(r=>!r.kit).map(r=>r.id);
  if(ids.length)prepare(a.job);
  l={visible,weaponLevel,style:a.gear.firstStyle,policy:window.LeafOptions,gear:a.gear,job:a.job,level:a.level,kit:a.equipment?.weapon,uniform:a.equipment?.armor,items:selected,stats,counts,buffs,
   look:ids.length?armor.outfit(ids,a.job):null};
  cache.set(a,l);return l;
 }
 function stat(a,k){return load(a).stats[k]||0}
 function bonus(a,base){
  const {stats:s,buffs:b}=load(a);
  if(!eligible(a))return base;
  return {...base,attackFlat:base.attackFlat+(s.attackFlat||0),
   attackPct:base.attackPct+(s.attackPct||0)+(b.power>0&&s.combo||0),
   walkPct:base.walkPct+(s.walkPct||0)+(b.haste>0&&s.haste||0)};
 }
 function clear(a,part){
  if(a.gear?.firstEquipped)delete a.gear.firstEquipped[part];
  cache.delete(a);
 }
 function equip(a,slot,part,uid){
  if(!eligible(a)||a!==p||activeCharacterSlot!==slot||!Number.isInteger(slot)||slot<0||
     !parts.includes(part)||!a.equipment||!a.gear||!['character','inventory'].includes(menuOpen)||
     !started||window.leafLoading||!StoryLedger.session(a,slot))return false;
  const row=rows(a,part).find(r=>r.uid===uid),item=get(row?.itemId);
  if(uid!==null&&(!usable(a,item)||item.kit&&!Object.hasOwn(currentWeapons(),item.kit)))return false;
  const worn=a.gear.firstEquipped??={};
  if(uid===null&&!worn[part])return false;
  if(part==='weapon')a.equipment.weapon=item?.kit??null;
  if(part==='shirt')a.equipment.armor=false;
  if(uid===null)delete worn[part];else worn[part]=uid;
  changed(a);refreshMenus();return true;
 }
 const presetSlots=Object.freeze(['hat','weapon','shirt','gloves','pants','boots','cape']);
 function capture(a){
  return {job:a.job,weapon:a.equipment.weapon??null,armor:!!a.equipment.armor,
   pieces:presetSlots.map(part=>{
    const uid=a.gear.firstEquipped?.[part];
    return uid?{uid,itemId:a.gear.inventory.find(r=>r.uid===uid)?.itemId}:null;
   })};
 }
 function inspectPreset(a,entry){
  if(!entry)return {error:'저장된 조합이 없어요.'};
  if(!eligible(a)||entry.job!==a.job||!Array.isArray(entry.pieces)||entry.pieces.length!==7||
     typeof entry.armor!=='boolean'||entry.weapon!==null&&typeof entry.weapon!=='string')
   return {error:'현재 직업에 맞지 않는 조합이에요.'};
  const worn={},labels=[];
  for(const [i,part] of presetSlots.entries()){
   const piece=entry.pieces[i];
   if(piece===null){
    labels.push(part==='weapon'&&entry.weapon?currentWeapons()[entry.weapon]?.name||entry.weapon:
     part==='shirt'&&entry.armor?'수련복':'비어 있음');
    continue;
   }
   const item=get(piece?.itemId),matches=a.gear.inventory.filter(r=>r.uid===piece?.uid);
   if(!item||item.slot!==part||!piece?.uid||matches.length!==1||matches[0].pending||matches[0].itemId!==item.id)
    return {error:(item?.name||'저장 장비')+' · 가방에서 해당 장비를 찾을 수 없어요.'};
   if(!usable(a,item))return {error:item.name+' · 직업 또는 레벨 조건을 확인하세요.'};
   if(item.kit&&entry.weapon!==item.kit||part==='shirt'&&entry.armor)
    return {error:'무기 또는 수련복 정보가 일치하지 않아요.'};
   worn[part]=piece.uid;
   labels.push(item.name+(matches[0].enhance?' +'+matches[0].enhance:''));
  }
  if(entry.weapon!==null&&!Object.hasOwn(currentWeapons(),entry.weapon)||entry.armor&&!currentArmor())
   return {error:'현재 사용할 수 없는 기본 장비가 있어요.'};
  return {worn,labels};
 }
 function preset(a,slot,index,action,expected){
  if(a!==p||!eligible(a)||slot!==activeCharacterSlot||!Number.isInteger(slot)||slot<0||
     !Number.isInteger(index)||index<0||index>2||menuOpen!=='character'||!started||window.leafLoading||
     !a.equipment||!StoryLedger.session(a,slot))return '장비창을 다시 열어 주세요.';
  const entries=a.gear.firstPresets?.slice()||[],old=entries[index]??null;
  if(JSON.stringify(old)!==expected)return '저장된 조합이 변경됐어요. 다시 선택하세요.';
  if(action==='clear'&&old)entries[index]=null;
  else if(action==='store'||action==='apply'){
   const entry=action==='store'?capture(a):old;
   const result=inspectPreset(a,entry);
   if(result.error)return result.error;
   if(action==='apply'){
    a.gear.firstEquipped=result.worn;
    a.equipment.weapon=entry.weapon;a.equipment.armor=entry.armor;
    changed(a);refreshMenus();return '';
   }
   entries[index]=entry;
  }else return '저장된 조합을 선택하세요.';
  a.gear.firstPresets=entries;save();return '';
 }
 function changed(a){
  cache.delete(a);
  a.hp=Math.min(a.hp,maxHP());a.mp=Math.min(a.mp,maxMP());
  save();hud();
 }
 const table=new Map(),seen=new WeakSet();
 function roll(a,slot,map,m,random=Math.random){
  if(!eligible(a)||a!==p||slot!==activeCharacterSlot||map!==MAPS[a.map]||map.journey?.job!==a.job||
     !m.road||!m.paid||m.alive!==false||m.source!==map.journey.key||seen.has(m))return [];
  seen.add(m);
  if(!table.size){
   const roads=window.LeafRoads.catalog();
   for(const item of items)for(const s of window.LeafFirstJobDrops.get(item,roads)?.sources||[]){
    const key=s.mapId+'/'+s.monsterId;
    if(!table.has(key))table.set(key,new Map());
    table.get(key).set(item.id,s);
   }
  }
  const won=[],missing=[];
  for(const [id,s] of table.get(map.storyId+'/'+m.monsterId)||[]){
   if(s.job!==a.job||(s.kind==='boss')!==!!m.roadBoss)continue;
   if(m.roadBoss&&!a.gear?.collection?.includes(id))missing.push(id);
   if(random()<s.chance)won.push(StoryLedger.groundGear(a,slot,id));
  }
  // A paid story boss always leaves at least one new design when possible.
  // Rematches keep the normal rolls and get one extra 25% catch-up roll.
  if(m.roadBoss&&missing.length&&!won.some(r=>missing.includes(r.itemId))&&
     (m.roadRematch===false||m.roadRematch===true&&random()<.25)){
   const id=missing[Math.floor(random()*missing.length)];
   if(id)won.push(StoryLedger.groundGear(a,slot,id));
  }
  return won;
 }
 function tick(a,dt){
  // The adventurer draw hook is bypassed after promotion.
  if(eligible(a)&&a===p)window.LeafGearUI?.trackBag?.();
  const {buffs:b,stats:s}=load(a);
  if(!b.combat)return;
  for(const k of ['power','haste','brace','combat','chain'])if(b[k]>0)b[k]=Math.max(0,b[k]-dt);
  if(!b.chain)b.hits=0;
  if(!b.combat&&s.rest&&a.hp>0)a.hp=Math.min(maxHP(),a.hp+Math.ceil(maxHP()*s.rest/100));
 }
 function hit(a,m,kind,amount,basic=kind==='basic'||kind==='bolt'||kind==='arrow'){
  const current=load(a),{stats:s,buffs:b}=current;
  if(current===empty||m.trialTarget||amount<=0||!a.gear?.firstEquipped)return amount;
  b.combat=5;b.hits=(b.hits||0)+1;b.chain=2;
  if(s.combo&&b.hits%10===0)b.power=5;
  if(s.haste&&Math.random()<.1)b.haste=3;
  let pct=basic?s.basic:s.skill;
  pct=pct||0;
  if(s.boss&&(m.boss||m.roadBoss||m.king||m.storyBoss))pct+=s.boss;
  if(s.rage&&a.hp<=maxHP()*.3)pct+=s.rage;
  if(s.pierce&&['piercing','piercingShot'].includes(kind))pct+=s.pierce;
  if(s.air&&a.vy!==0)pct+=s.air;
  if(s.chain&&b.hits>1)pct+=s.chain;
  if(s.ultimate&&kind==='skybreaker')pct+=s.ultimate;
  return amount*(1+pct/100);
 }
 function drain(a,m,amount){
  const rate=stat(a,'drain');
  if(rate&&!m.trialTarget&&a.hp>0&&amount>0){
   const b=load(a).buffs;
   b.leech=(b.leech||0)+Math.min(amount,m.hp)*rate/100;
   a.hp=Math.min(maxHP(),a.hp+Math.floor(b.leech));b.leech%=1;
  }
 }
 function defenseBonus(a,n){
  const {stats:s,buffs:b}=load(a);
  return Math.round((n+(s.defense||0))*(1+((s.guard||0)+(b.brace>0&&s.brace||0))/100))-n;
 }
 const atlas=typeof Image==='function'?new Image():null;
 if(atlas)atlas.src='gear/first-job-weapons.png';
 function draw(g,item,x,y,w){
  if(item.kit){
   if(atlas?.naturalWidth)g.drawImage(atlas,...item.rect,x,y,w,w);
  }else{if(item.job)prepare(item.job);armor.stamp(g,item,x,y,w,w)}
 }
 function icon(item){
  const c=document.createElement('canvas');c.width=c.height=96;c.className='ljb-armor-art';
  Promise.resolve(item.kit?atlas.decode():item.job?armor.prepare(item.job):armor.ready)
   .then(()=>draw(c.getContext('2d'),item,0,0,96)).catch(()=>{c.title=item.name});
  return c;
 }
 // Rewards use permanent registrations, never the number of copies in the bag.
 function rewards(a){
  if(!eligible(a))return [];
  const pool=items.filter(it=>!it.job||it.job===a.job);
  const known=new Set(a.gear?.collection||[]),has=it=>known.has(it.id);
  const count=pool.filter(has).length,result=[];
  function add(key,name,n,total,amount){
   const id='codex.first.'+key,claimed=a.gear?.claimed?.[id]===true;
   result.push({id,name,n,total,amount,claimed,ready:!claimed&&n>=total});
  }
  for(const [target,amount] of [[10,2],[25,4],[50,6],[pool.length,10]])
   add('total.'+(target===pool.length?'all':target),target===pool.length?'내 직업 전체 수집':target+'종 등록',count,target,amount);
  const groups=new Map(),grades=new Map();
  for(const it of pool){
   const {rank,rarityName}=plan(it);
   if(!grades.has(rank))grades.set(rank,{name:rarityName,rows:[]});
   grades.get(rank).rows.push(it);
   if(it.set){
    if(!groups.has(it.set))groups.set(it.set,[]);
    groups.get(it.set).push(it);
   }
  }
  for(const [rank,{name,rows}] of [...grades].sort(([a],[b])=>a-b))
   add('grade.'+rank,name+' 등급 완성',rows.filter(has).length,rows.length,rank*2);
  const slotsOf=rows=>new Set(rows.map(r=>r.slot)).size;
  for(const [key,rows] of groups)
   add('set.'+key,rows[0].group,slotsOf(rows.filter(has)),slotsOf(rows),rows[0].job?5:2);
  return result;
 }
 function unlocked(a,previous){
  const old=new Set(rewards({...a,gear:{...a.gear,collection:a.gear.collection.slice(0,previous)}})
   .filter(r=>r.ready).map(r=>r.id));
  return rewards(a).filter(r=>r.ready&&!old.has(r.id));
 }
 function claimReward(a,slot,id){
  if(a!==p||!eligible(a)||!Number.isInteger(slot)||slot<0||activeCharacterSlot!==slot||
     !started||window.leafLoading||menuOpen!=='inventory'||inventoryTab!=='도감'||
     !a.gear||!StoryLedger.session(a,slot))return 0;
  const reward=rewards(a).find(r=>r.id===id&&r.ready),balance=a.gear.forgeShards??0;
  if(!reward||!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(balance+reward.amount))return 0;
  a.gear.claimed[id]=true;
  a.gear.forgeShards=balance+reward.amount;
  save();hud();return reward.amount;
 }
 function source(a,item,codex=false){
  const drop=window.LeafFirstJobDrops.get(item);
  if(!drop)return '';
  const local=drop.sources.filter(r=>r.job===a?.job);
  if(codex)return (local.length?local:drop.sources).map(r=>r.jobName+' · '+r.mapName+' · '+r.monsterName).join(' / ');
  return (local.length?local:drop.sources).map(r=>r.jobName+' · '+r.mapName+' (Lv.'+r.min+'~'+r.max+') · '+
   (r.kind==='boss'?'보스 ':'')+r.monsterName+' '+r.chanceText).join(' / ')+
   (drop.sources[0]?.kind==='boss'?' · 미등록 장비가 나오지 않으면 첫 처치 시 1종 확정, 재도전 시 25% 추가 추첨':'');
 }
 function setFacts(a,item,next){
  if(!item.set)return [];
  const count=load(a).counts[item.set]||0,end=next?(next.counts[item.set]||0):count;
  const steps=plan(item).setEffects;
  return [[item.group,count+(end===count?'':' → '+end)+' / '+steps.at(-1).count+'부위'],
   ...steps.map(({count:n,text})=>{
    const on=count>=n,will=end>=n;
    const state=on===will?(on?'active':'locked'):(will?'gain':'loss');
    return [n+'세트 '+({active:'✓ 발동',locked:'미달',gain:'＋ 활성',loss:'− 해제'})[state],text+(on===will?'':will?' · 미적용 → 적용':' · 적용 → 미적용'),state];
   })];
 }
 function comparison(a,row,remove=false){
  const item=get(row.itemId),part=item.slot,before=load(a),old=before.items[part];
  if(!usable(a,item)||!remove&&equipped(a,row))return setFacts(a,item);
  const equipment={...a.equipment};
  if(part==='shirt')equipment.armor=false;
  if(part==='weapon')equipment.weapon=remove?null:item.kit;
  const gear={...a.gear,firstEquipped:{...a.gear.firstEquipped,[part]:remove?null:row.uid}};
  const next=load({...a,gear,equipment},true);
  const facts=[[remove?'해제 후':'교체 대상',remove?'빈 슬롯':old?.name||(part==='shirt'&&a.equipment.armor?'수련복':part==='weapon'&&a.equipment.weapon?'기본 무기':'빈 슬롯')]];
  for(const [label,key] of Object.values(plans.slots)){
   const from=(before.stats[key]||0)+(key==='defense'&&a.equipment.armor?2:0);
   const to=(next.stats[key]||0)+(key==='defense'&&equipment.armor?2:0);
   if(from===to)continue;
   const unit=key==='critChancePct'?'%p':key.endsWith('Pct')?'%':'';
   facts.push([label+(key==='attackPct'?' 비율':''),from+' → '+to+' ('+(to>from?'+':'')+(to-from)+unit+')',to>from?'gain':'loss']);
  }
  if(facts.length===1)facts.push(['기본 수치','변화 없음']);
  if(old?.set&&old.set!==item.set)facts.push(...setFacts(a,old,next));
  return facts.concat(setFacts(a,item,next));
 }
 function detail(a,row,remove=false){
  const item=get(row.itemId),d=plan(item),option=window.LeafOptions.describe(row.options);
  return {title:item.name+(row.enhance?' +'+row.enhance:''),tag:d.rarityName+' · Lv. '+d.level,
   icon:()=>icon(item),detail:d.stat.label+' +'+power(d.stat,row.enhance)+d.stat.unit+' · '+option.text,
   facts:[...(!usable(a,item)?[['착용 조건','Lv. '+d.level+' 필요 · 현재 Lv. '+a.level,'loss']]:[]),['강화','+'+row.enhance+' / 3'],['추가 옵션',option.text+(option.critical?' · 옵션 확률 합계 최대 40%p, 추가 피해는 최고값만 적용':'')],...comparison(a,row,remove)],
   source:source(a,item),meta:remove?'해제 예상 · 1차 장비 보너스 기준':!usable(a,item)?'Lv. '+d.level+'부터 착용 가능':equipped(a,row)?'착용 중':'보유 중 · 1차 장비 보너스 비교 (무기 계열 고유 수치 제외)'};
 }
 return Object.freeze({power,unlocked,comparison,rewards,claimReward,preset,inspectPreset,price,compatible,style,detail,setFacts,source,get,plan,rows,load,stat,restore,equip,clear,equipped,eligible,usable,bonus,roll,changed,prepare,hit,drain,tick,defenseBonus,draw,icon});
})();
