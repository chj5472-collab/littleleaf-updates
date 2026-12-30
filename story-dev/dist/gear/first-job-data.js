'use strict';
// First-job equipment definitions and set thresholds, including archived designs.
((root,make)=>{
 const api=make();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LeafFirstJobGearData=api;
})(globalThis,()=>{
 const rarity=Object.freeze({
  common:Object.freeze({id:'common',name:'일반',rank:1}),
  rare:Object.freeze({id:'rare',name:'희귀',rank:2}),
  heroic:Object.freeze({id:'heroic',name:'영웅',rank:3}),
  relic:Object.freeze({id:'relic',name:'유니크',rank:4})
 });
 const slots=Object.freeze({
  weapon:['공격력','attackFlat',[8,12,16,22]],
  hat:['치명타 확률','critChancePct',[1,2,3,4]],
  shirt:['방어력','defense',[3,5,7,10]],
  pants:['최대 HP','maxHp',[20,35,55,80]],
  gloves:['공격력','attackPct',[1,2,3,4]],
  boots:['보행 속도','walkPct',[1,2,3,4]],
  cape:['치명타 데미지','critDamagePct',[5,8,12,16]]
 });
 // Keep postponed IDs readable in old saves. 31 is a lower bound, not an unlock.
 const later=31;
 const plans=Object.freeze({
  rabbit:['rare',10],vampire:['heroic',18],rage:['heroic',24],lion:['heroic',25],
  fairy:['rare',later],storm:['heroic',later],moon:['relic',later],citadel:['relic',later],
  stars:['heroic',later],sun:['relic',later],grove:['heroic',later],falcon:['relic',later],
  tiger:['heroic',later],dragon:['relic',later]
 });
 const currentSet=id=>Object.hasOwn(plans,id)&&plans[id][1]<later;
 // Live rows supply both the codex text and the actual equipped bonuses.
 const effects=Object.freeze({
  ...Object.fromEntries([10,15,20,25,30].map(level=>['basic_'+level,[[7,'공격력 +1%','attackPct',1]]])),
  rabbit:[[2,'보행 속도 +2%','walkPct',2],[3,'아이템 획득 반경 +40','radius',40]],
  vampire:[[2,'치명타 확률 +3%p','critChancePct',3],[3,'피해 흡혈 2%','drain',2]],
  rage:[[2,'공격력 +3%','attackPct',3],[3,'HP 30% 이하 피해 +5%','rage',5]],
  lion:[[2,'공격력 +3%','attackPct',3],[4,'치명타 데미지 +10%','critDamagePct',10],
   [6,'스킬 피해 +5%','skill',5],[7,'보스 피해 +5%','boss',5],
   [7,'치명타 확률 +5%p','critChancePct',5],[7,'치명타 데미지 +15%','critDamagePct',15]],
  fairy:[[2,'공격력 +2%'],[3,'전투 종료 시 HP 2% 회복']],
  storm:[[2,'보행 속도 +3%'],[3,'기본 공격 속도 +4%']],
  moon:[[2,'치명타 확률 +4%p'],[3,'치명타 데미지 +12%']],
  citadel:[[2,'방어력 +5%'],[4,'최대 HP +8%'],[6,'받는 피해 −4%'],[7,'피격 후 3초간 방어력 +8%']],
  stars:[[2,'최대 MP +6%'],[4,'치명타 확률 +4%p'],[6,'스킬 피해 +6%'],[7,'스킬 재사용 대기시간 −5%']],
  sun:[[2,'최대 MP +6%'],[4,'회복 효과 +8%'],[6,'MP 회복 속도 +8%'],[7,'보호막 효과 +10%']],
  grove:[[2,'사거리 +4%'],[4,'보행 속도 +3%'],[6,'스킬 피해 +5%'],[7,'적중 시 10% 확률로 이동속도 +5%']],
  falcon:[[2,'기본 공격 속도 +4%'],[4,'치명타 확률 +4%p'],[6,'관통 피해 +6%'],[7,'공중 공격 피해 +8%']],
  tiger:[[2,'기본 공격 피해 +4%'],[4,'보행 속도 +3%'],[6,'연속 타격 피해 +5%'],[7,'10연타 달성 시 공격력 +6%']],
  dragon:[[2,'치명타 데미지 +12%'],[4,'스킬 피해 +5%'],[6,'보스 피해 +6%'],[7,'궁극기 피해 +8%']]
 });
 function applySet(id,worn,plus){
  for(const [required,,key,value] of highSets.get(id)||effects[id]||[])
   if(key&&worn>=required)plus(key,value);
 }
 function sharedPlan(item){
  if(plans[item.set])return plans[item.set];
  if(item.group==='일반')return ['common',10+Math.min(8,Math.floor(Math.max(0,item.index-18)/3))];
  if(item.group==='희귀')return ['rare',20+Math.min(4,item.index-38)];
  return ['relic',28+Math.min(2,item.index-46)];
 }
 function acquisition(level,rank,item){
  if(item.job&&item.set)return level>=28?'직업 스토리 보스·고난도 콘텐츠 보상안':'직업 스토리·정예 몬스터 보상안';
  if(rank===4)return '보스·고난도 콘텐츠 보상안';
  if(level>=20)return '정예 몬스터 드롭안';
  if(level>=15)return '필드 몬스터 드롭안';
  return '스토리 퀘스트 보상안';
 }
 const basicStats={
  weapon:[8,10,12,15,18],hat:[1,1,2,2,3],shirt:[3,4,5,6,8],pants:[20,30,40,50,65],
  gloves:[1,1,2,2,3],boots:[1,2,2,3,3],cape:[5,7,9,11,13]
 };
 // Each expedition has a distinct seven-piece loadout. Use the published atlas
 // coordinates directly; the two old outfit series remain readable in legacy saves.
 const tiers=[31,35,40,45,50,55,60];
 const family={
  warrior:['lion','citadel'],mage:['stars','sun'],archer:['grove','falcon'],fighter:['tiger','dragon']
 };
 const specialties={
  warrior:[['방어력 +8%','guard',8],['받는 피해 −4%','reduce',4]],
  mage:[['최대 MP +10%','mpPct',10],['스킬 재사용 대기시간 −5%','cooldown',5]],
  archer:[['치명타 확률 +4%p','critChancePct',4],['공중 피해 +10%','air',10]],
  fighter:[['기본 공격 피해 +5%','basic',5],['연속 타격 피해 +8%','chain',8]]
 };
 const highStats={weapon:[21,25,30,36,42,49,57],hat:[3,4,4,5,5,6,7],shirt:[9,11,13,15,17,19,22],
  pants:[70,85,100,115,130,150,175],boots:[3,4,4,5,5,6,7],gloves:[3,4,4,5,5,6,7],cape:[14,15,16,18,20,22,25]};
 const endgameNames=['길잡이','안개 너머','별자리','깊은 맹세','밤의 파수','새벽의 불꽃','마지막 잎새'];
 const highSets=new Map();
 const firstNames={
  mage:['마법 견습생','물결 서기','별의 기록관','유성의 술사','아르카나 현자'],
  archer:['숲길 정찰병','백각 추적자','갈대 파수꾼','소금바람 사수','솔바람 대장'],
  fighter:['수련 문도','불씨 권사','파도 무사','강철 투사','청운도 사범']
 };
 function roadSeries(armor,weapons){
  const stock=[];
  for(const [job,groups] of Object.entries(firstNames))for(const [tier,group] of groups.entries()){
   const source=family[job][tier>=3?1:0],level=10+5*tier;
   for(const it of [...armor.exclusive,...weapons].filter(it=>it.set===source)){
    const label=it.label||it.name.slice(it.group.length).trim();
    stock.push(Object.freeze({...it,group,tier,level,set:'basic_'+level,roadBasic:true,artId:it.id,
     id:job+'_basic_'+level+'_'+(it.kit||it.slot),name:group+'의 '+label}));
   }
  }
  return Object.freeze(stock);
 }
 function expedition(armor,weapons){
  const list=[];
  for(const [job,sets] of Object.entries(family))for(const [tier,level] of tiers.entries()){
   const source=sets[tier<3?0:1],set='trail_'+job+'_'+level;
   const spec=specialties[job],bonus=2+Math.floor(tier/2);
   const lines=[[2,'공격력 +'+bonus+'%','attackPct',bonus],[4,...spec[0]],[6,...spec[1]],[7,'보스 피해 +'+(5+tier)+'%','boss',5+tier]];
   highSets.set(set,lines);
   const originals=[...armor.exclusive,...weapons].filter(it=>it.set===source);
   for(const it of originals){
    const kit=it.kit==='spellbook'?'broom':it.kit;
    const group=endgameNames[tier]+' · '+it.group;
    const label=kit==='broom'?'마법 빗자루':it.label;
    list.push(Object.freeze({...it,kit,label,job,set,level,tier,late:true,artId:it.id,group,
     name:endgameNames[tier]+(endgameNames[tier].includes('의 ')?' ':'의 ')+(label||it.name.slice(it.group.length).trim()),
     id:set+'_'+(kit||it.slot)}));
   }
  }
  return Object.freeze(list);
 }
 function get(item){
  if(!item||!slots[item.slot])return null;
  const [rarityId,level]=item.roadBasic||item.late||item.warriorBasic?['common',item.level]:item.caldeonBasic?['common',11]:item.chapter?[item.level===14?'rare':item.level===29?'relic':'heroic',item.level]:item.job?(plans[item.set]||['heroic',20]):sharedPlan(item);
  const quality=rarity[rarityId],stat=slots[item.slot],value=item.late?highStats[item.slot][item.tier]:item.roadBasic||item.warriorBasic?basicStats[item.slot][item.tier]:stat[2][quality.rank-1];
  // The quest title is independent of the active journal entry and its hidden reward.
  const questTitle=item.id==='shared_vampire_cape'?(globalThis.LeafFather?'돌아오지 않는 아버지 · 보고 있었다':'어둠을 머금은 망토'):item.id==='shared_rabbit_gloves'?globalThis.LeafMilly?.title:undefined;
  const unit=stat[1]==='critChancePct'?'%p':['attackPct','walkPct','critDamagePct'].includes(stat[1])?'%':'';
  return Object.freeze({
   id:item.id,level,rarity:quality.id,rarityName:quality.name,rank:quality.rank,
   stat:Object.freeze({key:stat[1],label:stat[0],value,unit}),
   statText:stat[0]+' +'+value+unit,
   questTitle,acquisition:item.roadBasic?'직업별 사냥터 · 지역 보스':item.late?'원정 지역 전리품 · 제작':questTitle??(item.warriorBasic?'칼데온 '+(item.kit?'무기':'방어구')+' 상점':acquisition(level,quality.rank,item)),
   enhancement:'최대 +10 · 단계마다 '+stat[0]+' +'+(stat[1]==='maxHp'?5:1)+unit,
   randomOption:'공격력 30% · 보행 속도 50% · 치명타 20%',
   setEffects:set(item),
   status:'balance-proposal'
  });
 }
 // A milestone gets one badge and one equip notification, even with multiple bonuses.
 const thresholds=new Map(),none=Object.freeze([]);
 for(const [key,rows] of Object.entries(effects)){
  const steps=new Map();
  for(const [count,text] of rows){
   if(!steps.has(count))steps.set(count,[]);
   steps.get(count).push(text);
  }
  thresholds.set(key,Object.freeze([...steps].map(([count,lines])=>Object.freeze({
   count,text:lines.join(' · '),lines:Object.freeze(lines)
  }))));
 }
 function set(item){
  if(item?.late&&!thresholds.has(item.set)){
   thresholds.set(item.set,Object.freeze(highSets.get(item.set).map(([count,text])=>Object.freeze({count,text,lines:Object.freeze([text])}))));
  }
  return thresholds.get(item?.set)||none;
 }
 function validate(armor,weapons){
  const rows=[...armor,...weapons],ids=new Set(rows.map(r=>r.id));
  return Object.freeze({count:rows.length,unique:ids.size,complete:rows.length===125&&ids.size===125&&rows.every(r=>!!get(r))});
 }
 return Object.freeze({rarity,slots,roadSeries,expedition,get,set,validate,currentSet,applySet});
});
