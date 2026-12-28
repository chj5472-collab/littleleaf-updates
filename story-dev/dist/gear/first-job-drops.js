'use strict';
// Read-only ③ drop distribution for the 125 first-job designs. It never grants an item or writes a save.
((root,make)=>{
 const api=make(root);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LeafFirstJobDrops=api;
})(globalThis,root=>{
 const jobs=Object.freeze(['warrior','mage','archer','fighter']);
 const labels=Object.freeze({warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'});
 const rates=Object.freeze({
  field:Object.freeze({1:.06,2:.025,3:.02,4:.012}),
  boss:Object.freeze({1:.18,2:.14,3:.12,4:.08})
 });
 const hash=text=>[...text].reduce((n,ch)=>(n*33+ch.codePointAt(0))>>>0,5381);
 const percent=n=>(n*100).toFixed(1).replace(/\.0$/,'')+'%';
 const catalog=()=>root.LeafRoads?.catalog?.()||[];
 function pick(rows,seed){
  return rows.length?rows[hash(seed)%rows.length]:null;
 }
 function useBoss(item,plan){
  return item.slot==='weapon'||item.slot==='cape'||(!item.job&&plan.rank===4);
 }
 function source(item,job,plan,roads,forced){
  const part=Math.max(0,Math.min(3,Math.floor((plan.level-10)/5)));
  const region=roads.filter(r=>r.job===job&&r.part===part);
  const kind=useBoss(item,plan)?'boss':'field';
  const candidates=region.filter(r=>r.kind===kind);
  const ordinal=Number.isInteger(item.index)?item.index:hash(item.id);
  const area=forced==null?candidates[ordinal%candidates.length]:candidates[forced%candidates.length];
  if(!area)return null;
  const monster=pick(area.monsters,item.id+':'+area.mapId);
  const chance=rates[area.kind][plan.rank];
  return Object.freeze({
   job,jobName:labels[job],kind:area.kind,part,mapId:area.mapId,mapName:area.mapName,
   monsterId:monster?.id||null,monsterName:monster?.name||'해당 지역 몬스터',
   min:area.min,max:area.max,chance,chanceText:percent(chance)
  });
 }
 const gateArmor=Object.freeze(['shared_vampire_shirt','shared_vampire_pants']);
 const gateChance=.005;
 // The common field rate belongs to the whole Lv.15 stock, not to each item.
 const basicChance=rates.field[1];
 const isDesert=item=>item?.warriorBasic&&item.job==='warrior'&&item.level===15;
 // Live fields use one species per map. The last east-road field predates the journey system.
 const isHarvestBasic=item=>item?.warriorBasic&&item.job==='warrior'&&[15,20,25].includes(item.level);
 const tier=mob=>mob.level>=25?25:mob.level>=20?20:15;
 const chanceFor=level=>level===25?rates.boss[3]:level===20?rates.field[2]:basicChance;
 function harvestMob(map){
  if(map?.storyId==='ag_keep'&&map.harvest)return {monsterId:'arden',name:'문지기 아르덴',level:map.min};
  if(!map)return null;
  const mob=map.storyId==='barleyFields'&&map.prairie==='barleyPheasant'?
   {monsterId:map.prairie,name:map.mob,level:map.min}:
   root.LeafHarvestMaps?.hunts?.includes(map.storyId)&&map.journey?.hunt?.slots?.[0];
  return mob&&mob.level>=15&&mob.level<=24?mob:null;
 }
 function harvestPlan(item,basic){
  if(typeof Story==='undefined'||!Story.ids||typeof MAPS==='undefined')return null;
  const size=basic?root.LeafFirstJob?.harvestStock?.filter(it=>it.level===item.level).length:1;
  if(!size)return null;
  const chance=basic?chanceFor(item.level)/size:gateChance,sources=[];
  for(const mapId of ['barleyFields',...(root.LeafHarvestMaps?.hunts||[]),'ag_keep']){
   const map=MAPS[Story.ids[mapId]],mob=harvestMob(map);
   if(!mob||(basic?tier(mob)!==item.level:mob.level>=25))continue;
   sources.push(Object.freeze({job:'warrior',jobName:labels.warrior,kind:mapId==='ag_keep'?'boss':'field',part:map.journey?.part??0,
    mapId,mapName:map.name,monsterId:mob.monsterId,monsterName:mob.name,min:mob.level,max:mob.level,
    chance,chanceText:basic?'약 '+(chance*100).toFixed(2)+'%':percent(chance)}));
  }
  if(!sources.length)return null;
  const {level,rarity,rank}=root.LeafFirstJobGearData.get(item);
  return Object.freeze({itemId:item.id,level,rarity,rank,sources:Object.freeze(sources),
   summary:(basic?(level===25?'문지기 아르덴':'전사 Lv.'+level+'~'+(level+4)+' 일반 몬스터'):'전사 Lv.15~24 일반 몬스터')+' · '+(basic?size+'종 중 1개 총 '+percent(chanceFor(level)):percent(gateChance))});
 }
 function get(item,roads=catalog()){
  if(item?.id==='shared_vampire_cape')return null;
  if(isHarvestBasic(item))return harvestPlan(item,true);
  if(gateArmor.includes(item?.id))return harvestPlan(item,false);
  if(root.LeafFirstJob?.enabled===false&&!item?.chapter)return null;
  const plan=root.LeafFirstJobGearData?.get(item);
  if(!plan||!Array.isArray(roads)||!roads.length)return null;
  if(item.chapter){
   const area=roads.find(r=>r.kind==='boss'&&r.job===item.job&&r.key===item.chapter);
   const mob=area?.monsters.find(m=>m.id===item.monster);
   if(!mob)return null;
   const src=Object.freeze({job:item.job,jobName:labels[item.job],kind:'boss',part:area.part,
    mapId:area.mapId,mapName:area.mapName,monsterId:mob.id,monsterName:mob.name,min:area.min,max:area.max,chance:.15});
   return Object.freeze({itemId:item.id,level:plan.level,rarity:plan.rarity,rank:plan.rank,sources:Object.freeze([src]),summary:area.mapName+' · '+mob.name});
  }
  const allowed=item.job?[item.job]:jobs;
  const sources=allowed.flatMap(job=>{
   const main=source(item,job,plan,roads);
   // Lv.15 has three field pieces for four maps; keep the basic boots in both early fields.
   return item.id==='shared_linen'?[source(item,job,plan,roads,0),main]:[main];
  }).filter(Boolean);
  if(!sources.length)return null;
  const first=sources[0],where=first.kind==='boss'?'스토리 보스':'사냥터';
  const summary=item.job?
   first.mapName+' · '+first.monsterName+' '+first.chanceText:
   first.mapName+' 등 '+new Set(sources.map(source=>source.job)).size+'개 직업 '+where+' · '+first.chanceText;
  return Object.freeze({
   itemId:item.id,level:plan.level,rarity:plan.rarity,rank:plan.rank,
   sources:Object.freeze(sources),summary,status:'drop-plan'
  });
 }
 function byMap(mapId,items,roads=catalog()){
  return Object.freeze(items.map(item=>({item,drop:get(item,roads)}))
   .filter(row=>row.drop?.sources.some(source=>source.mapId===mapId))
   .map(row=>Object.freeze({...row,sources:Object.freeze(row.drop.sources.filter(source=>source.mapId===mapId))})));
 }
 function validate(armor,weapons,roads=catalog()){
  const rows=[...armor,...weapons],plans=rows.map(item=>get(item,roads));
  const complete=plans.every(Boolean)&&plans.every((plan,i)=>{
   const item=rows[i],expected=item.job?1:4,jobs=new Set(plan.sources.map(s=>s.job));
   return jobs.size===expected&&plan.sources.every(s=>s.mapId&&s.monsterId&&s.chance>0);
  });
  return Object.freeze({count:rows.length,planned:plans.filter(Boolean).length,complete});
 }
 return Object.freeze({jobs,rates,get,byMap,validate,gateArmor,gateChance,basicChance,isDesert,isHarvestBasic,tier,chanceFor,harvestMob});
});
