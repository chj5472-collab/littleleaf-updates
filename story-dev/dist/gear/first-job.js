'use strict';
// One inventory, one permanent collection, two independent loadouts. The old seven
// slots remain intact when changing jobs. Only UIDs go into the new loadout.
window.LeafFirstJob=(()=>{
 const armor=window.LeafSharedArmor,plans=window.LeafFirstJobGearData;
 const items=[...armor.items,...armor.exclusive,...window.LeafFirstWeapons.list()];
 // One trophy per chapter. The permanent 125-piece milestones stay unchanged.
 const trophies=Object.freeze([
  ['warrior','stonewind','gramor','그라모르의 암석 장막','바위 심장','받는 피해 4% 감소','reduce',4,'486072','b2eecc','7c44546c381000'],
  ['warrior','ashgate','arden','아르덴의 잿불 수문','불씨의 반격','HP 30% 이하에서 피해 +12%','rage',12,'982d25','ffb342','08182c2c567c38'],
  ['warrior','frostkeep','frostkeep_mob6','베른의 서리 휘장','서릿발 명령','피격 후 3초간 방어력 +15%','brace',15,'3972ab','c2ffff','105438fe385410'],
  ['warrior','dawnwall','dawnwall_mob6','볼트의 새벽 성벽','성문 돌파','보스에게 주는 피해 +10%','boss',10,'423871','ffe179','54547c446c6c7c'],
  ['mage','stillwater','nere','네레의 기억 물결','고요한 수반','기본 MP 회복 속도 +25%','regen',25,'136977','8ffff5','10284444543810'],
  ['mage','wordfall','vesper','베스퍼의 별빛 원고','여백의 주문','스킬 재사용 대기시간 4% 감소','cooldown',4,'655192','ffeca5','0e1e3c78281020'],
  ['mage','unbound','unbound_mob6','모르의 풀린 제본','천공의 실','스킬 피해 +7%','skill',7,'752d60','ffb1c8','38444410284438'],
  ['mage','vowelspring','vowelspring_mob6','아리아의 첫 울림','화음의 파동','MP 70% 이상에서 스킬 피해 +12%','chorus',12,'24518a','f9bcff','0e0a0e0a3a7620'],
  ['archer','pinewatch','elun','엘룬의 백각 깃옷','흰뿔의 시야','기본 무기 사거리 +8%','range',8,'256241','e6ffac','82445454381010'],
  ['archer','reedveil','reedveil_mob6','가락의 갈대 날개','새장 탈출','공중에서 주는 피해 +11%','air',11,'7b642b','fff398','027e3c78102040'],
  ['archer','saltflight','saltflight_mob6','라크의 소금 등대','회전 광선','관통 사격 피해 +15%','pierce',15,'217f92','ffda8b','1054381038287c'],
  ['archer','nightpine','nightpine_mob6','칼루의 검은 돛','추적자의 표식','HP 35% 이하인 적에게 피해 +14%','pursuit',14,'292b59','a9bcff','101838587cfe7c'],
  ['fighter','emberstep','mugan','무간의 메아리 띠','울림권','기본 공격 피해 +8%','basic',8,'a34426','ffd376','3854547c443810'],
  ['fighter','tidebreak','tidebreak_mob6','해진의 파도 장단','밀물 연격','2초 안에 이어지는 두 번째 타격부터 피해 +7%','chain',7,'145577','77f5e1','001c2248503e00'],
  ['fighter','cinderpit','cinderpit_mob6','강철의 불패 전포','투지 흡수','실제 피해의 2%만큼 HP 회복','drain',2,'762036','ff9250','106cfe7c381000'],
  ['fighter','openhand','openhand_mob6','태산의 진동 장삼','대지의 박동','연속 타격 5회마다 해당 타격 피해 +45%','drum',45,'4a3333','ffd98a','387c5444547c38']
 ].map(([job,chapter,monster,name,skill,description,key,value,base,trim,pattern],index)=>Object.freeze({
  id:'mantle_'+chapter,slot:'cape',group:'보스 고유',job,chapter,monster,name,skill,description,key,value,
  level:14+5*(index%4),index,trim:'#'+trim,base:'#'+base,pattern,
  rgb:Object.freeze(base.match(/../g).map(v=>parseInt(v,16)))
 })));
 // Ordinary training weapons share silhouettes with their corresponding weapon kit.
 const basics=['산마루 대검','제비날 쌍검','참나무 수호검과 방패'].map((name,i)=>{
  const source=window.LeafFirstWeapons.list('warrior')[i];
  return Object.freeze({...source,id:['j1_greatsword','j1_dual_blades','j1_sword_shield'][i],
   name,set:null,group:'일반',caldeonBasic:true});
 });
 const legacy=Object.freeze([...basics,...armor.items.filter(it=>!it.set&&planForShop(it))]);
 function planForShop(it){
  const d=plans.get(it);
  return d.rarity==='common'&&d.level>10;
 }
 // Atlas rows follow the level progression. Columns 0..2 are weapon kits.
 const series=['민병대','사막 용병','설원 수호대','변경 수비대','왕도 기사단'];
 const types=['greatsword','dualBlades','swordShield','hat','shirt','pants','gloves','boots','cape'];
 const names=[
  '철 대검|쌍검|원형 방패검|가죽모|가죽 조끼|면바지|반장갑|단화|후드 망토',
  '곡날 대검|곡날 쌍검|마름모 방패검|터번|비늘갑옷|통바지|붕대 장갑|버클 장화|술 장식 망토',
  '룬 대검|서리 쌍검|대형 방패검|뿔투구|사슬갑옷|누비바지|방한 장갑|털장화|늑대가죽 망토',
  '경비 대검|곡날 쌍검|사선 방패검|챙투구|징박이 갑옷|가죽 덧바지|철판 장갑|정강이 장화|어깨 망토',
  '강철 대검|기사 쌍검|십자 방패검|깃털 투구|강철 흉갑|강철 각반|판금 장갑|판금 장화|진홍 망토'
 ];
 const stock=Object.freeze(names.flatMap((line,tier)=>line.split('|').map((suffix,col)=>{
  const level=10+5*tier,part=types[col],kit=col<3?part:null;
  return Object.freeze({id:'warrior_basic_'+level+'_'+part,job:'warrior',level,tier,index:tier*9+col,
   slot:kit?'weapon':part,kit,label:['대검','쌍검','방패검'][col],group:series[tier],set:'basic_'+level,
   warriorBasic:true,name:series[tier]+'의 '+suffix,rect:Object.freeze([96*col,96*tier,96,96])});
 })));
 // Retired offers are sellable and can be bought back, but never offered as new stock.
 const roadStock=plans.roadSeries(armor,window.LeafFirstWeapons.list());
 const late=plans.expedition(armor,window.LeafFirstWeapons.list());
 const tradeStock=Object.freeze([...stock,...legacy,...roadStock,...late]);
 const offers=new Map(tradeStock.map(item=>{
  if(item.warriorBasic){
   const buy=(item.kit?1500:{hat:1050,shirt:1200,pants:1100,gloves:1000,boots:1000,cape:1100}[item.slot])+400*item.tier;
   return [item.id,Object.freeze({item,buy,sell:Math.round(buy*.15),shop:item.kit?'windhaven_weapon':'windhaven_armor'})];
  }
  const level=plans.get(item).level;
  const buy=item.kit?1900:({hat:1000,shirt:1200,pants:1100,boots:1000,gloves:1000,cape:1100}[item.slot]+100*(level-11));
  return [item.id,Object.freeze({item,buy,sell:Math.round(buy*.15),shop:null})];
 }));
 const definitions=new Map([...items,...basics,...stock,...trophies,...roadStock,...late].map(item=>[item.id,item]));
 // The Lv.30 book becomes the scholar's broom. Both views share one drop,
 // one collection ID and one inventory UID, including pre-promotion saves.
 const book=definitions.get('mage_basic_30_spellbook');
 const broom=Object.freeze({...book,kit:'broom',label:'마법 빗자루',name:book.group+'의 마법 빗자루'});
 const scholar=(a=typeof p==='undefined'?null:p)=>a?.job==='mage'&&a.secondJob==='scholar';
 const forActor=(item,a)=>item===book||item===broom?(scholar(a)?broom:book):item;
 const scholarStock=rows=>Object.freeze(rows.map(item=>item===book?broom:item));
 const scholarRoad=scholarStock(roadStock),scholarTrade=scholarStock(tradeStock);
 const broomOffer=Object.freeze({...offers.get(book.id),item:broom});
 const offer=id=>id===book.id&&scholar()?broomOffer:offers.get(id);
 const get=(id,a)=>forActor(definitions.get(id),a),plan=item=>item?.starter?{level:item.level,rank:1,rarityName:'일반',setEffects:[]}:plans.get(item);
 const starters=new Map();
 const starterNames=['무쇠 단검','밀짚모자','낡은 면 셔츠','농부의 작업 바지','면장갑','낡은 가죽 신발','빛바랜 천 망토','강철 사냥칼','여행자의 가죽모자','단단한 가죽 조끼','사냥꾼의 가죽 바지','사냥용 가죽 장갑','여행자의 부츠','숲길 망토','자수정 송곳니','풀방울 새싹모자','바람잎 튜닉','잎새 덧댄 바지','비취 수련 장갑','빨간갓 장화','별빛 수정 망토'];
 const colors=[
  [null,[222,162,75],[222,202,166],[140,96,70],[238,212,177],[134,72,41],[197,151,105]],
  [null,[133,75,40],[145,85,38],[91,60,43],[112,65,34],[110,61,30],[70,92,49]],
  [null,[90,165,65],[80,147,83],[88,76,45],[42,151,107],[182,47,27],[52,85,176]]
 ];
 // Keep get() restricted to the job catalog for storage, drop and shop policies.
 function piece(id,a){
  const E=window.LeafEquipment,i=E?.allIds.indexOf(id)??-1;
  if(i<0)return get(id,a);
  const stage=Math.floor(i/7),slot=i%7?E.slots[i%7]:'weapon';
  if(!starters.has(id))starters.set(id,Object.freeze({id,index:i,starter:true,stage,slot,name:starterNames[i],group:'모험가',level:E.levelOf(id),rgb:colors[stage][i%7]}));
  return starters.get(id);
 }
 let sheet;
 function starterReady(items){
  const pieces=Object.values(items).filter(it=>it?.starter);
  if(!pieces.length)return;
  if(!sheet){sheet=new Image();sheet.src='gear/drops.webp'}
  const P=window.PrologueParts;
  // Keep decoded sources with the active field pack across map cleanup.
  function source(slot){
   const it=pieces.find(it=>it.slot===slot);
   if(it&&P)return [P.hatImage,P.campImage,P.huntImage][it.stage](['gear/village.webp','gear/camp-atlas.webp','gear/hunt.webp'][it.stage]);
  }
  const hatArt=source('hat'),bladeArt=source('weapon');
  return Promise.all([sheet.decode(),...Array.from(new Set([hatArt,bladeArt]),img=>img?.decode())]).then(()=>({hatArt,bladeArt}));
 }
 function stampStarter(g,it,x,y,w,h){
  if(sheet?.naturalWidth)g.drawImage(sheet,it.index%7*84,it.stage*84,84,84,x,y,w,h);
 }
 // The advancement menu replaces the native weapon kit before its first stat refresh.
 // Only detach a mismatched roll. Keep its inventory row, options and collection entry.
 function reconcileWeapon(a){
  const g=a?.gear,uid=g?.firstEquipped?.weapon;
  if(!uid||!advanced(a)||!Array.isArray(g.inventory))return;
  const row=g.inventory.find(r=>r.uid===uid&&!r.pending);
  if(piece(row?.itemId,a)?.kit!==kitFor(a)){
   delete g.firstEquipped.weapon;
   cache.delete(a);
  }
 }
 function inherit(a){
  reconcileWeapon(a);
  const g=a?.gear;
  if(!eligible(a)||!g?.equipped||!Array.isArray(g.inventory))return;
  for(const part of window.LeafEquipment.slots){
   const uid=g.equipped[part];if(!uid)continue;
   const slot=part==='blade'?'weapon':part;
   const row=g.inventory.find(r=>r.uid===uid&&!r.pending),it=piece(row?.itemId);
   if(!it?.starter||it.slot!==slot)continue;
   if(slot==='weapon'&&advanced(a)){g.equipped[part]=null;continue}
   if(!usable(a,it))continue;
   const worn=g.firstEquipped??={};
   if(!worn[slot]&&!(slot==='weapon'&&a.equipment?.weapon||slot==='shirt'&&a.equipment?.armor))worn[slot]=uid;
   g.equipped[part]=null;
   cache.delete(a);
  }
 }
 function starterStat(row){
  const d=window.LeafEquipment.intrinsic(row);
  const extra=['attackFlat','haste','walkPct'].includes(d.key)&&Number.isInteger(row.enhance)&&row.enhance>0&&row.enhance<=(window.LeafForge?.limit??10)?row.enhance:0;
  return {...d,value:d.value+extra};
 }
 const jobs=window.LeafFirstJobDrops.jobs;
 // Keep the archived catalog, old drops, rewards and fitting room disabled.
 const enabled=false;
 const supported=new Set([...stock,...roadStock,broom,...late,...trophies,...items.filter(it=>plans.currentSet(it.set))]);
 const wearable=item=>supported.has(item)||!!item?.starter&&starters.get(item.id)===item;
 const kits={
  warrior:{darkKnight:'greatsword',bladeDancer:'dualBlades',paladin:'swordShield'},
  mage:{druid:'staff',elementalMaster:'distanceStaff',scholar:'broom',yokai:'orb'},
  archer:{shadowArcher:'shortbow',heavyArcher:'longbow',mechanic:'crossbow'},
  fighter:{qigong:'handWrap',wildcard:'leatherFist',breaker:'ironFist'}
 };
 const advanced=a=>!!a?.secondJob&&!!kits[a.job]&&Object.hasOwn(kits[a.job],a.secondJob);
 const eligible=a=>!!a&&jobs.includes(a.job)&&(!a.secondJob||advanced(a));
 const kitFor=a=>advanced(a)?kits[a.job][a.secondJob]:null;
 // The two sets are crafted from their original region's resources. Keep
 // these out of the expedition drop table, the quest pool and shop stock.
 function fieldPatterns(a,part){
  if(!eligible(a)||![2,3].includes(part))return [];
  const set=part===2?'rage':'lion';
  return items.filter(it=>it.set===set&&(!it.job||it.job===a.job)&&a.level>=plan(it).level);
 }
 function craftPool(a,level){
  if(!advanced(a)||!Number.isFinite(level)||level<31||level>60)return [];
  const target=Math.max(31,Math.floor(level/5)*5);
  return late.filter(it=>it.level===target&&it.job===a.job&&(!it.kit||it.kit===kitFor(a)));
 }
 function expeditionPool(a,chapter,stage){
  if(!Number.isInteger(chapter)||chapter<0||chapter>5||![1,2,3,4].includes(stage))return [];
  return craftPool(a,Math.max(31,30+5*chapter+(stage===4?5:0)));
 }
 function craft(a,slot,id,deep=false){
  const item=get(id);
  if(!item||a!==p||slot!==activeCharacterSlot||!started||window.leafLoading||a.hp<=0)return null;
  // All three historical weapon designs stay collectible after the second
  // promotion. The usual specialisation restriction applies on equip.
  const pattern=!deep&&fieldPatterns(a,item.set==='rage'?2:3).includes(item);
  if(!pattern&&(!item.late||!usable(a,item)))return null;
  if(deep&&(item.level!==60||!window.LeafLife?.deepReady?.(a)))return null;
  const row=StoryLedger.session(a,slot)?.model.receive(id,false);
  if(!row)return null;
  if(!window.LeafOptions.acquired(row,'drop',Math.random,deep?5:2))return null;
  window.LeafEquipment.rememberGrade(a.gear,row);
  return row;
 }
 const parts=Object.keys(plans.slots);
 const price=(item,row)=>[0,4,6,9,12,16][row?window.LeafEquipment.gradeOf(row):plan(item).rank];
 const choices=(a,part)=>eligible(a)&&Array.isArray(a.gear?.inventory)?a.gear.inventory.filter(r=>{
  const item=piece(r?.itemId);
  return wearable(item)&&typeof r.uid==="string"&&r.uid.trim()&&!r.pending&&(!item.job||item.job===a.job)&&(!part||item.slot===part);
 }):[];
 const rows=(a,part)=>choices(a,part).filter(r=>get(r.itemId));
 const equipped=(a,row)=>eligible(a)&&!!row&&a.gear?.firstEquipped?.[piece(row.itemId)?.slot]===row.uid;
 const usable=(a,item)=>eligible(a)&&wearable(item)&&(!item.job||item.job===a.job)&&a.level>=plan(item).level&&
  (!item.late||advanced(a))&&(!advanced(a)||item.slot!=='weapon'||forActor(item,a).kit===kitFor(a));
 function restore(g){
  const result={};
  for(const part of parts){
   const uid=g.firstEquipped?.[part];
   if(uid&&g.inventory.some(r=>!r.pending&&r.uid===uid&&piece(r.itemId)?.slot===part))result[part]=uid;
  }
  g.firstEquipped=result;
  if(g.firstStyle)g.firstStyle=Object.fromEntries(Object.entries(g.firstStyle).filter(([part,id])=>
   parts.includes(part)&&get(id)?.slot===part&&g.collection.includes(id)));
 }
 const cache=new WeakMap(),empty={stats:{},items:{},visible:{},counts:{},buffs:{}};
 const prepared=new Set();
 function prepare(job){
  if(!jobs.includes(job)||prepared.has(job))return;
  prepared.add(job);
  Promise.all([armor.ready,armor.prepare(job)]).then(()=>{if(typeof p!=='undefined'&&p?.job===job)cache.delete(p)},()=>prepared.delete(job));
 }
 function compatible(a,part,item,worn){
  if(!eligible(a)||advanced(a)||!wearable(item)||item.slot!==part||item.job&&item.job!==a.job||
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
  return saveField(a.gear,'firstStyle',next);
 }
 function power(stat,n){
  const level=Number.isInteger(n)&&n>=1&&n<=(window.LeafForge?.limit??10)?n:0;
  return stat.value+level*(stat.key==='maxHp'?5:1);
 }
 function load(a,preview=false){
  if(eligible(a)&&a.gear?.equipped&&cache.get(a)?.gear!==a.gear&&Object.values(a.gear.equipped).some(Boolean)){
   if(preview)a={...a,gear:{...a.gear,equipped:{...a.gear.equipped},firstEquipped:{...a.gear.firstEquipped}}};
   inherit(a);
  }
  if(!eligible(a)||!a.gear?.firstEquipped&&!a.gear?.firstStyle)return empty;
  let l=cache.get(a);
  if(!preview&&advanced(a)&&(l?.secondJob!==a.secondJob||l?.gear!==a.gear))reconcileWeapon(a);
  if(l&&l.gear===a.gear&&l.style===a.gear.firstStyle&&l.job===a.job&&l.secondJob===a.secondJob&&l.level===a.level&&l.policy===window.LeafOptions&&l.kit===a.equipment?.weapon&&l.uniform===a.equipment?.armor)return l;
  const stats={},counts={},selected={},buffs=l?.gear===a.gear&&l.job===a.job?l.buffs:{};
  const plus=(k,n)=>stats[k]=(stats[k]||0)+n;
  let crit=0,optionChance=0,weaponLevel=0;
  const idsSeen=new Set(),duplicates=new Set();
  if(!Array.isArray(a.gear.inventory))return empty;
  for(const r of a.gear.inventory){
   if(idsSeen.has(r?.uid))duplicates.add(r?.uid);
   idsSeen.add(r?.uid);
  }
  for(const r of choices(a)){
   if(!equipped(a,r)||duplicates.has(r.uid))continue;
   const item=piece(r.itemId,a);
   if(!usable(a,item)||item.starter&&item.slot==="weapon"&&a.equipment?.weapon||item.kit&&a.equipment?.weapon!==item.kit||item.slot==='shirt'&&a.equipment?.armor)continue;
   selected[item.slot]=item;
   if(item.chapter)plus(item.key,item.value);
   if(item.starter){
    const d=starterStat(r);plus(d.key,d.value);
   }else{
    const {stat}=plan(item);
    plus(stat.key,power(stat,r.enhance));
   }
   if(item.slot==='weapon')weaponLevel=r.enhance;
   const option=window.LeafOptions?.describe(r.options);
   if(option?.rank>0){
    for(const line of r.options){
     const [k,v]=Object.entries(line)[0];
     if(k==='critChancePct')optionChance+=v;
     else plus(k,v);
    }
    crit=Math.max(crit,window.LeafOptions.critical(r.options)?.damage||0);
   }
   if(item.set)counts[item.set]=(counts[item.set]||0)+1;
  }
  plus('critChancePct',Math.min(40,optionChance));
  plus('critDamagePct',crit);
  for(const [set,count] of Object.entries(counts))plans.applySet(set,count,plus);
  if(preview)return {stats,counts,items:selected};
  const visible={...selected};
  for(const part of parts){
   const skin=get(a.gear.firstStyle?.[part]);
   if(compatible(a,part,skin,selected))visible[part]=skin;
  }
  const ids=Object.values(visible).filter(r=>!r.starter&&!r.kit&&!r.warriorBasic).map(r=>r.artId||r.id);
  if(ids.some(id=>get(id)?.job))prepare(a.job);
  l={visible,weaponLevel,style:a.gear.firstStyle,policy:window.LeafOptions,gear:a.gear,job:a.job,secondJob:a.secondJob,level:a.level,kit:a.equipment?.weapon,uniform:a.equipment?.armor,items:selected,stats,counts,buffs,
   look:ids.length?armor.outfit(ids,a.job):null};
  cache.set(a,l);
  // Begin decoding at equip/load time, before the next visible action.
  if(!a.secondJob&&typeof p!=='undefined'&&a===p&&typeof custom!=='undefined'&&Object.keys(selected).length)
   window.LeafFieldOutfit?.prepare(a,custom.gender==='female'?'female':'male',visible);
  return l;
 }
 // A keepsake is bound to the report that awarded it. No extra inventory
 // rows, duplicate rewards or retroactive edits to old collections.
 const keepsakes=Object.freeze([
  ['bell','종나루 방울','줍기 범위 +36','작은 방울 안에 강 건너에서 돌아온 이름 하나가 들었다.','radius',36],
  ['seal','유리등 봉인','물약 회복량 +8%','편지를 열고 나면 봉인은 버리는 줄 알았다. 피오는 그걸 꿰어 주었다.','healing',8],
  ['spoke','밤나무 고리','채집·채광 속도 +20%','렌이 고장 난 바퀴의 가장 단단한 곳을 깎아 만들었다.','gatherSpeed',20],
  ['signal','불씨 휘장','보스 피해 +4%','불빛 하나면 된다. 성벽 위에서 밤을 새운 이들이 보낸 대답이다.','boss',4],
  ['hinge','새벽 문고리','이동 속도 +4%','가람이 문을 열어 둔 덕에 바깥의 새벽빛이 여기까지 들어왔다.','walkPct',4],
  ['vein','잎맥 펜던트','공격력 +3%','까맣게 마른 잎맥 한쪽에서 아주 작은 싹이 보인다.','attackPct',3]
 ].map(([id,name,description,memory,key,value],chapter)=>Object.freeze({id,name,description,memory,key,value,chapter})));
 function hasKeepsake(a,item){
  if(!advanced(a)||!item||keepsakes[item.chapter]!==item)return false;
  const books=a.story?.journal?.finale?.books;
  if(!Array.isArray(books))return false;
  const b=books[item.chapter];
  return b?.step===6||b?.labPaidStep===6;
 }
 function wornKeepsake(a){
  const id=a?.story?.journal?.finale?.keepsake;
  if(typeof id!=='string')return;
  const item=keepsakes.find(it=>it.id===id);
  if(hasKeepsake(a,item))return item;
 }
 function keepsakeBonus(a,key){
  const item=wornKeepsake(a);
  return item?.key===key?item.value:0;
 }
 function setKeepsake(a,slot,id){
  if(!started||window.leafLoading||menuOpen!=='character'||a!==p||a.hp<=0||!advanced(a)||
     !Number.isInteger(slot)||slot<0||slot!==activeCharacterSlot)return false;
  const book=a.story?.journal?.finale;
  if(!book||!Array.isArray(book.books))return false;
  const before=book.keepsake,existed=Object.hasOwn(book,'keepsake');
  if(id===null?!existed:id===before||!hasKeepsake(a,keepsakes.find(it=>it.id===id)))return false;
  try{
   if(id===null)delete book.keepsake;else book.keepsake=id;
   if(save()===false)throw Error('No save');
  }catch{
   if(existed)book.keepsake=before;else delete book.keepsake;
   return false;
  }
  hud();return true;
 }
 function stat(a,k){return (load(a).stats[k]||0)+keepsakeBonus(a,k)}
 function bonus(a,base){
  const {stats:s,buffs:b}=load(a);
  if(!eligible(a))return base;
  return {...base,attackFlat:base.attackFlat+(s.attackFlat||0),
   attackPct:base.attackPct+(s.attackPct||0)+keepsakeBonus(a,'attackPct')+(b.power>0&&s.combo||0),
   walkPct:base.walkPct+(s.walkPct||0)+keepsakeBonus(a,'walkPct')+(b.haste>0&&s.haste||0)};
 }
 function clear(a,part){
  if(!eligible(a))return;
  if(a.gear?.firstEquipped)delete a.gear.firstEquipped[part];
  cache.delete(a);
 }
 function writeGear(){
  try{return save()!==false}catch{return false}
 }
 function saveField(g,key,value){
  const had=Object.hasOwn(g,key),old=g[key];
  g[key]=value;
  if(writeGear())return true;
  if(had)g[key]=old;else delete g[key];
  return false;
 }
 // A lower stat cap can reduce HP or MP before the save. Restore the old
 // caps, loadout and combat cache together if the slot cannot be written.
 function commitEquipment(a,worn,weapon,armor){
  const g=a.gear,was=cache.get(a),had=Object.hasOwn(g,'firstEquipped');
  const old=g.firstEquipped,kit=a.equipment,prev={...kit},hp=a.hp,mp=a.mp;
  g.firstEquipped=worn;
  kit.weapon=weapon;kit.armor=armor;
  invalidate(a);
  if(!writeGear()){
   if(had)g.firstEquipped=old;else delete g.firstEquipped;
   for(const k of ['weapon','armor'])if(Object.hasOwn(prev,k))kit[k]=prev[k];else delete kit[k];
   a.hp=hp;a.mp=mp;
   if(was)cache.set(a,was);else cache.delete(a);
   return false;
  }
  hud();window.LeafWindows?.refresh();refreshMenus();return true;
 }
 // Base weapons and the uniform replace a rolled item in the same slot.
 function changeKit(a,slot,part,value){
  if(!eligible(a)||a!==p||activeCharacterSlot!==slot||!Number.isInteger(slot)||slot<0||
     !started||window.leafLoading||!['character','inventory'].includes(menuOpen)||
     !a.equipment||!StoryLedger.session(a,slot))return false;
  if(part==='weapon'){
   if(advanced(a)&&value!==kitFor(a)||value!==null&&!Object.hasOwn(currentWeapons(),value))return false;
  }else if(part!=='armor'||typeof value!=='boolean'||value&&!currentArmor())return false;
  const worn={...a.gear.firstEquipped},notify=window.LeafGearFeedback?.watch?.(a,slot);
  delete worn[part==='weapon'?'weapon':'shirt'];
  if(!commitEquipment(a,worn,part==='weapon'?value:a.equipment.weapon,
      part==='armor'?value:a.equipment.armor))return false;
  notify?.(value?'장비 장착':'장비 해제');return true;
 }
 function equip(a,slot,part,uid){
  if(!eligible(a)||a!==p||activeCharacterSlot!==slot||!Number.isInteger(slot)||slot<0||
     !parts.includes(part)||!a.equipment||!a.gear||!['character','inventory'].includes(menuOpen)||
     !started||window.leafLoading||!StoryLedger.session(a,slot))return false;
  const row=choices(a,part).find(r=>r.uid===uid),item=piece(row?.itemId,a);
  if(uid!==null&&(!usable(a,item)||item.kit&&!Object.hasOwn(currentWeapons(),item.kit)))return false;
  const worn={...a.gear.firstEquipped};
  if(uid===null&&!worn[part])return false;
  const notify=window.LeafGearFeedback?.watch?.(a,slot);
  if(uid===null)delete worn[part];else worn[part]=uid;
  if(!commitEquipment(a,worn,part==='weapon'?(item?.kit??kitFor(a)):a.equipment.weapon,
      part==='shirt'?false:a.equipment.armor))return false;
  notify?.(uid===null?'장비 해제':'장비 장착');return true;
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
  // A saved pre-promotion set may refer to the same UID as a spellbook.
  // Leave the saved preset alone and validate its exact item below.
  if(scholar(a)&&entry.weapon==='spellbook'&&entry.pieces?.[presetSlots.indexOf('weapon')]?.itemId===book.id)
   entry={...entry,weapon:'broom'};
  if(!eligible(a)||entry.job!==a.job||advanced(a)&&entry.weapon!==kitFor(a)||!Array.isArray(entry.pieces)||entry.pieces.length!==7||
     typeof entry.armor!=='boolean'||entry.weapon!==null&&typeof entry.weapon!=='string')
   return {error:'현재 직업에 맞지 않는 조합이에요.'};
  const worn={},labels=[];
  for(const [i,part] of presetSlots.entries()){
   const savedPiece=entry.pieces[i];
   if(savedPiece===null){
    labels.push(part==='weapon'&&entry.weapon?currentWeapons()[entry.weapon]?.name||entry.weapon:
     part==='shirt'&&entry.armor?'수련복':'비어 있음');
    continue;
   }
   const item=piece(savedPiece?.itemId,a),matches=a.gear.inventory.filter(r=>r.uid===savedPiece?.uid);
   if(!item||item.slot!==part||!savedPiece?.uid||matches.length!==1||matches[0].pending||matches[0].itemId!==item.id)
    return {error:(item?.name||'저장 장비')+' · 가방에서 해당 장비를 찾을 수 없어요.'};
   if(!usable(a,item))return {error:item.name+' · 직업 또는 레벨 조건을 확인하세요.'};
   if(item.kit&&entry.weapon!==item.kit||part==='shirt'&&entry.armor)
    return {error:'무기 또는 수련복 정보가 일치하지 않아요.'};
   worn[part]=savedPiece.uid;
   labels.push(item.name+(matches[0].enhance?' +'+matches[0].enhance:''));
  }
  if(entry.weapon!==null&&!Object.hasOwn(currentWeapons(),entry.weapon)||entry.armor&&!currentArmor())
   return {error:'현재 사용할 수 없는 기본 장비가 있어요.'};
  return {worn,labels,weapon:entry.weapon};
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
    const notify=window.LeafGearFeedback?.watch?.(a,slot);
    if(!commitEquipment(a,result.worn,result.weapon,entry.armor))return '저장하지 못해 이전 장비를 유지했어요.';
    notify?.('프리셋 적용');return '';
   }
   entries[index]=entry;
  }else return '저장된 조합을 선택하세요.';
  return saveField(a.gear,'firstPresets',entries)?'':'저장하지 못해 이전 조합을 유지했어요.';
 }
 function invalidate(a){
  cache.delete(a);
  a.hp=Math.min(a.hp,maxHP());a.mp=Math.min(a.mp,maxMP());
 }
 function changed(a,persisted=false){
  invalidate(a);
  if(!persisted)save();
  hud();window.LeafWindows?.refresh();
 }
 const table=new Map(),seen=new WeakSet();
 const desertStock=Object.freeze(stock.filter(window.LeafFirstJobDrops.isDesert));
 const harvestStock=Object.freeze(stock.filter(window.LeafFirstJobDrops.isHarvestBasic));
 const pools=new Map([15,20,25].map(level=>[level,harvestStock.filter(it=>it.level===level)]));
 function harvestRoll(a,slot,map,m,random){
  const {gateArmor,gateChance,tier,chanceFor,harvestMob}=window.LeafFirstJobDrops;
  const mob=harvestMob(map);
  if(a.job!=='warrior'||!mob||m.monsterId!==mob.monsterId||m.level!==mob.level||!!m.roadBoss!==(map.storyId==='ag_keep')||m.roadRematch||m.storyBoss)return [];
  if(map.storyId==='barleyFields'){
   if(m.source!=='story'||!m.site||m.site.k!==map.ascent||m.site.last||!mobs.includes(m))return [];
  }else if(!m.road||map.journey.job!==a.job||m.source!==map.journey.key||m.roadMap!==map.storyId||m.roadSlot!==slot)return [];
  seen.add(m);
  const level=tier(mob),pool=pools.get(level),basicChance=chanceFor(level);
  const ids=[],roll=random();
  if(roll>=0&&roll<basicChance){
   ids.push(pool[Math.floor(roll/basicChance*pool.length)].id);
   basicIcons().catch(()=>{});
  }
  // Independent of the weapon/armor pool and of the quest material roll.
  if(!m.roadBoss)for(const id of gateArmor)if(random()<gateChance)ids.push(id);
  return ids.map(id=>StoryLedger.groundGear(a,slot,id)).filter(Boolean);
 }
 function roll(a,slot,map,m,random=Math.random){
  if(!eligible(a)||a!==p||slot!==activeCharacterSlot||map!==MAPS[a.map]||
     !m.paid||m.alive!==false||seen.has(m))return [];
  if(map.finale){
   const {chapter,stage}=map.finale;
   if(!advanced(a)||!m.finale||!Number.isInteger(chapter)||chapter<0||chapter>5||
      ![1,2,3,4].includes(stage)||!!m.finaleBoss!==(stage===4))return [];
   seen.add(m);
   // F8 replays still show the original boss scenes, but roll rematch loot.
   const firstClear=m.finaleBoss&&!m.finaleRematch&&!m.roadRematch&&!a.story?.journal?.finale?.books?.[chapter]?.labVictories;
   const rate=firstClear?1:m.finaleBoss?.35:.018;
   const chance=random();
   if(!(chance>=0&&chance<rate))return [];
   const pool=expeditionPool(a,chapter,stage);
   const fresh=pool.filter(item=>!a.gear?.collection?.includes(item.id));
   const entries=m.finaleBoss&&fresh.length?fresh:pool;
   if(!entries.length)return [];
   const chosen=entries[Math.floor(random()*entries.length)];
   if(!chosen)return [];
   if(chosen.kit)weaponIcons(chosen).catch(()=>{});else prepare(a.job);
   return [StoryLedger.groundGear(a,slot,chosen.id,false,m.finaleBoss?3:1)].filter(Boolean);
  }
  const road=map.journey?.job===a.job&&m.road&&m.source===map.journey.key&&m.roadMap===map.storyId&&m.roadSlot===slot;
  const trophy=road&&map.journey.i===6&&m.roadBoss&&trophies.find(it=>it.job===a.job&&it.chapter===m.source&&it.monster===m.monsterId);
  function bossLoot(loot){
   if(trophy&&random()<.15){
    const drop=StoryLedger.groundGear(a,slot,trophy.id);
    if(drop)loot.push(drop);
   }
   if(trophy)seen.add(m);
   return loot;
  }
  if(map.storyId==='barleyFields'||map.journey?.key==='ashgate')return bossLoot(harvestRoll(a,slot,map,m,random));
  if(road&&
      (a.job!=='warrior'||map.journey.key==='dawnwall')){
   const {part}=map.journey;
   if(!Number.isInteger(part)||part<0||part>3||!!m.roadBoss!==(map.journey.i===6))return [];
   seen.add(m);
   const chance=m.roadBoss?(m.roadRematch?.25:1):[.03,.025,.02,.018][part];
   const roll=random();
   if(!(roll>=0&&roll<chance))return bossLoot([]);
   const level=10+5*(part+Number(!!m.roadBoss));
   const pool=(a.job==='warrior'?stock:roadStock).filter(it=>it.job===a.job&&it.level===level);
   const missing=pool.filter(it=>!a.gear?.collection?.includes(it.id));
   const choices=m.roadBoss&&missing.length?missing:pool;
   const item=choices[Math.floor(random()*choices.length)];
   if(!item)return [];
   if(item.warriorBasic)basicIcons().catch(()=>{});
   else if(item.kit)weaponIcons(forActor(item,a)).catch(()=>{});
   else prepare(a.job);
   return bossLoot([StoryLedger.groundGear(a,slot,item.id)].filter(Boolean));
  }
  if(trophy)return bossLoot([]);
  if(!enabled||map.journey?.job!==a.job||!m.road||m.source!==map.journey.key)return [];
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
  // Independent roll after the original first-clear and rematch guarantees.
  if(m.roadBoss){
   const relic=trophies.find(it=>it.job===a.job&&it.chapter===m.source&&it.monster===m.monsterId);
   const src=relic&&window.LeafFirstJobDrops.get(relic)?.sources[0];
   if(src?.mapId===map.storyId&&random()<src.chance)won.push(StoryLedger.groundGear(a,slot,relic.id));
  }
  return won;
 }
 function tick(a,dt){
  // The adventurer draw hook is bypassed after promotion.
  if(eligible(a)&&a===p)window.LeafGearUI?.trackBag?.();
  const {buffs:b,stats:s}=load(a);
  if(b.brace>0)b.brace=Math.max(0,b.brace-dt);
  if(!b.combat)return;
  for(const k of ['power','haste','combat','chain'])if(b[k]>0)b[k]=Math.max(0,b[k]-dt);
  if(!b.chain)b.hits=0;
  if(!b.combat&&s.rest&&a.hp>0)a.hp=Math.min(maxHP(),a.hp+Math.ceil(maxHP()*s.rest/100));
 }
 function hit(a,m,kind,amount,basic=kind==='basic'||kind==='bolt'||kind==='arrow'){
  const current=load(a),{stats:s,buffs:b}=current;
  if(m.trialTarget||amount<=0)return amount;
  const boss=m.boss||m.finaleBoss||m.roadBoss||m.king||m.storyBoss;
  const seal=boss?keepsakeBonus(a,'boss'):0;
  if(current===empty||!a.gear?.firstEquipped)return seal?amount*(1+seal/100):amount;
  b.combat=5;b.hits=(b.hits||0)+1;b.chain=2;
  if(s.combo&&b.hits%10===0)b.power=5;
  if(s.haste&&Math.random()<.1)b.haste=3;
  let pct=basic?s.basic:s.skill;
  pct=pct||0;
  if(boss)pct+=(s.boss||0)+seal;
  if(s.rage&&a.hp<=maxHP()*.3)pct+=s.rage;
  if(s.pierce&&['piercing','piercingShot'].includes(kind))pct+=s.pierce;
  if(s.air&&a.vy!==0)pct+=s.air;
  if(s.chain&&b.hits>1)pct+=s.chain;
  if(s.chorus&&!basic&&a.mp>=maxMP()*.7)pct+=s.chorus;
  if(s.pursuit&&m.maxHP>0&&m.hp<=m.maxHP*.35)pct+=s.pursuit;
  if(s.drum&&b.hits%5===0)pct+=s.drum;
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
 // Pixel cloth is generated lazily and reused by field frames, icons and the codex.
 const cloth=new Map();
 function stampTrophy(g,it,x,y,w,h){
  if(!cloth.has(it)){
   const cv=document.createElement('canvas');cv.width=32;cv.height=36;
   const c=cv.getContext('2d'),ink='#161627',edge=it.trim,mode=it.index%4;
   function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
   for(let i=3;i<29;i++){
    const d=Math.abs(i-15.5);
    const top=3+Math.round(Math.max(0,d-5)*2.2);
    const tail=[33-Math.floor(d*.6),26+Math.floor(d*.6),32-(i%6<2?4:0),34-Math.floor(Math.abs(d-6))][mode];
    const shade=d<2||d>10?'#0005':d<4||d>8?'#ffffff30':'#0001';
    rect(ink,i,top,1,tail-top);
    if(i===3||i===28)continue;
    rect(it.base,i,top+1,1,tail-top-2);
    rect(shade,i,top+1,1,tail-top-2);
    rect(edge,i,tail-3,1,1);
    if(d>9&&d<11)rect(edge,i,top+2,1,tail-top-6);
    if(d>8&&i%3===0)rect('#fff7bf',i,tail-5,1,1);
    if(d<9)rect(edge,i,5+Math.floor((9-d)/2),1,2);
   }
   rect(ink,13,6,6,5);rect(edge,14,6,4,4);rect('#fffbea',14,6,2,2);
   for(let j=0;j<7;j++){
    const bits=parseInt(it.pattern.slice(j*2,j*2+2),16);
    for(let k=0;k<8;k++)if(bits&(128>>k)){
     rect(ink,8+k*2,14+j*2,2,2);rect(edge,8+k*2,13+j*2,2,2);
    }
   }
   cloth.set(it,cv);
  }
  g.save();g.imageSmoothingEnabled=false;g.drawImage(cloth.get(it),x,y,w,h);g.restore();
 }
 // The codex may inspect weapons while combat equipment is disabled.
 let atlas,weaponReady,warriorSheet,warriorReady;
 function basicIcons(){
  if(!warriorReady){
   warriorSheet=new Image();warriorSheet.src='gear/warrior-basics.webp';
   warriorReady=warriorSheet.decode().catch(e=>{warriorReady=null;throw e});
  }
  return warriorReady.then(()=>warriorSheet);
 }
 const broomArt='assets/scholar/flight-icon.webp';
 let broomImage,broomReady;
 function weaponIcons(item){
  if(item?.kit==='broom'){
   if(!broomReady){
    broomImage=new Image();broomImage.src=broomArt;
    broomReady=broomImage.decode().catch(error=>{broomReady=null;throw error});
   }
   return broomReady;
  }
  if(!weaponReady){
   atlas=new Image();atlas.src='gear/first-job-weapons.png';
   weaponReady=atlas.decode().catch(error=>{weaponReady=null;throw error});
  }
  return weaponReady;
 }
 function draw(g,item,x,y,w){
  if(item.starter)return stampStarter(g,item,x,y,w,w);
  if(item.warriorBasic){
   if(warriorSheet?.naturalWidth)g.drawImage(warriorSheet,...item.rect,x,y,w,w);
   return;
  }
  if(item.chapter)return stampTrophy(g,item,x,y,w,w);
  if(item.kit==='broom'){
   if(broomImage?.naturalWidth)g.drawImage(broomImage,x,y,w,w);
   return;
  }
  if(item.kit){
   if(atlas?.naturalWidth){
    g.save();
    if(item.caldeonBasic)g.filter='grayscale(0.85) sepia(0.22)';
    g.drawImage(atlas,...item.rect,x,y,w,w);g.restore();
   }
  }else{if(item.job)prepare(item.job);armor.stamp(g,item,x,y,w,w)}
 }
 function icon(item){
  const c=document.createElement('canvas');c.width=c.height=96;c.className='ljb-armor-art';
  if(item.chapter){draw(c.getContext('2d'),item,0,0,96);return c}
  Promise.resolve(item.starter?starterReady([item]):item.warriorBasic?basicIcons():item.kit?weaponIcons(item):item.job?armor.prepare(item.job):armor.ready)
   .then(()=>draw(c.getContext('2d'),item,0,0,96)).catch(()=>{c.title=item.name});
  return c;
 }
 // Rewards use permanent registrations, never the number of copies in the bag.
 function rewards(a){
  if(!eligible(a))return [];
  const pool=(a.job==='warrior'?stock:roadStock).filter(it=>it.job===a.job);
  const known=new Set(a.gear?.collection||[]),has=it=>known.has(it.id);
  const count=pool.filter(has).length,result=[];
  function add(key,name,n,total,amount){
   const id='codex.first.'+key,claimed=a.gear?.claimed?.[id]===true;
   result.push({id,name,n,total,amount,claimed,ready:!claimed&&n>=total});
  }
  for(const [target,amount] of [[10,2],[20,4],[30,6],[pool.length,10]])
   add('total.'+(target===pool.length?'all':target),target===pool.length?'1차 직업 기본 장비 전체 수집':target+'종 등록',count,target,amount);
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
  if(save()===false){delete a.gear.claimed[id];a.gear.forgeShards=balance;return 0}
  hud();return reward.amount;
 }
 function source(a,item,codex=false){
  const data=plan(item);
  if(item.set==='rage'||item.set==='lion'){
   const area=item.set==='rage'?'20~25':'25~30';
   return '도감 → 제작 → Lv.'+area+' · Lv.'+data.level+'부터 제작';
  }
  if(['stonewind','frostkeep'].includes(item.chapter)){
   const old=window.LeafFirstJobDrops?.get(item)?.sources?.[0];
   return '이전 모험의 수집 기록'+(old?' · '+old.jobName+' · '+old.mapName+' · '+old.monsterName:'');
  }
  if(item.roadBasic){
   const part=item.tier;
   const maps=typeof MAPS==='undefined'?[]:MAPS.filter(m=>m?.journey?.job===item.job&&
    (m.journey.i===6?m.journey.part===part-1:m.journey.hunt&&m.journey.part===part));
   const sources=maps.map(m=>m.name);
   if(part<2&&typeof MAPS!=='undefined'){
    const market=MAPS.find(m=>m?.cityDistrict==='market'&&m.journey?.job===item.job);
    const desk=market?.shops?.find(s=>s.kind===(item.kit?'weapon':'armor'));
    if(desk&&window.LeafEquipment.stockedBy(desk.target,item.id,market.storyId,a))sources.unshift(market.name+' · '+desk.name);
   }
   return sources.join(' · ')||data.acquisition;
  }
  if(item.late){
   const chapter=Math.max(0,Math.floor((item.level-30)/5));
   const maps=typeof MAPS==='undefined'?[]:MAPS.filter(m=>m?.finale&&
    (m.finale.stage===4?m.finale.chapter===chapter-1:m.finale.stage>=1&&m.finale.stage<=3&&m.finale.chapter===chapter));
   return (maps.map(m=>m.name).join(' · ')||'Lv.'+item.level+' 원정')+' · 제작';
  }
  if(data?.questTitle)return a?.job?data.questTitle:'';
  const drops=window.LeafFirstJobDrops;
  if(codex&&(drops.isHarvestBasic(item)||drops.gateArmor.includes(item.id))){
   if(!a?.job)return '';
   const names=drops.get(item)?.sources.map(s=>s.monsterName).join(', ');
   return [item.warriorBasic&&data.acquisition,names].filter(Boolean).join(' · ');
  }
  if(codex&&typeof StoryLedger!=='undefined'){
   const monsters=StoryLedger.eastRoadSource?.(item);
   if(monsters)return a?.job?monsters:'';
  }
  if(item.warriorBasic)return data.acquisition;
  const drop=window.LeafFirstJobDrops.get(item);
  if(!drop)return '';
  const local=drop.sources.filter(r=>r.job===a?.job);
  if(codex||item.chapter)return (local.length?local:drop.sources).map(r=>r.jobName+' · '+r.mapName+' · '+r.monsterName).join(' / ');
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
 function comparison(a,row,remove=false,baseKit){
  const item=piece(row.itemId,a),part=item.slot,before=load(a),old=before.items[part];
  if(!usable(a,item)||!remove&&equipped(a,row))return setFacts(a,item);
  const equipment={...a.equipment};
  if(part==='shirt')equipment.armor=remove&&baseKit===true;
  if(part==='weapon')equipment.weapon=remove?baseKit??kitFor(a):item.kit;
  const gear={...a.gear,firstEquipped:{...a.gear.firstEquipped,[part]:remove?null:row.uid}};
  const next=load({...a,gear,equipment},true);
  const facts=[];
  for(const [label,key] of [...Object.values(plans.slots),['최대 MP','maxMp'],['받는 피해 감소','reduce'],['공격속도','haste']]){
   const from=(before.stats[key]||0)+(key==='defense'&&a.equipment.armor?2:0);
   const to=(next.stats[key]||0)+(key==='defense'&&equipment.armor?2:0);
   if(from===to)continue;
   const unit=key==='critChancePct'?'%p':key.endsWith('Pct')||['haste','reduce'].includes(key)?'%':'';
   facts.push([label+(key==='attackPct'?' 비율':''),from+' → '+to+' ('+(to>from?'+':'')+(to-from)+unit+')',to>from?'gain':'loss']);
  }
  if(old?.chapter&&next.items[part]!==old)facts.push(['고유 효과 해제',old.skill+' · '+old.description,'loss']);
  if(item.chapter&&next.items[part]===item&&old!==item)facts.push(['고유 효과 적용',item.skill,'gain']);
  if(old?.set&&old.set!==item.set)facts.push(...setFacts(a,old,next));
  return facts.concat(setFacts(a,item,next));
 }
 const jobNames={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'};
 const slotNames={weapon:'무기',hat:'투구',shirt:'상의',pants:'하의',gloves:'장갑',boots:'신발',cape:'망토'};
 // Read the same kit table as equip(). Several early weapons remain
 // usable before promotion, so their first-job label stays intact then.
 function weaponRole(item){
  if(!item?.kit||item.slot!=='weapon'||!kits[item.job]||typeof JOBS==='undefined')return;
  const table=JOBS[item.job]?.advancements;
  const roles=Object.keys(kits[item.job]).filter(id=>kits[item.job][id]===item.kit);
  if(roles.length)return roles.map(id=>table?.[id]?.name).filter(Boolean).join(' · ');
 }
 function wearer(item,hero){
  if(item?.starter)return '모험가 · 모든 1차 직업';
  const name=(item?.late||advanced(hero))&&weaponRole(forActor(item,hero));
  return name||jobNames[item?.job]||'공용';
 }
 function detail(a,row){
  const item=piece(row.itemId,a),d=plan(item),E=window.LeafEquipment;
  const level=row.enhance||0,options=row.options||[];
  const stat=item.starter?starterStat(row):{...d.stat,value:power(d.stat,level)};
  const quality=E.gradeOf(row);
  const rarity=E.gradeNames[quality-1];
  const job=wearer(item,a);
  const facts=[['착용 직업',job],['장착 부위',slotNames[item.slot]],
   ['착용 레벨','Lv. '+d.level,a.level<d.level?'locked':null]];
  if(item.chapter)facts.push([item.skill,item.description,'active']);
  const base={...stat,color:stat.color||E.gradeColors[quality-1],text:stat.label+' +'+stat.value+stat.unit};
  const option=window.LeafOptions.describe(options);
  return {title:item.name,tag:rarity+' · Lv. '+d.level,icon:()=>icon(item),quality,rarity,
   facts,base,source:item.starter?null:source(a,item),card:{level,options},detail:base.text+(option.rank?' · '+option.text:'')};
 }
 return Object.freeze({
  get roadStock(){return scholar()?scholarRoad:roadStock},
  get tradeStock(){return scholar()?scholarTrade:tradeStock},
  broomArt,advanced,keepsakes,hasKeepsake,wornKeepsake,setKeepsake,keepsakeBonus,wearer,weaponRole,fieldPatterns,craftPool,expeditionPool,craft,late,kitFor,piece,choices,inherit,starterReady,stampStarter,wearable,basicIcons,weaponIcons,stock,desertStock,harvestStock,legacy,offer,enabled,stampTrophy,trophies,power,unlocked,comparison,rewards,claimReward,preset,inspectPreset,price,compatible,style,detail,setFacts,source,get,plan,rows,load,stat,restore,equip,changeKit,clear,equipped,eligible,usable,bonus,roll,changed,prepare,hit,drain,tick,defenseBonus,draw,icon
 });
})();
