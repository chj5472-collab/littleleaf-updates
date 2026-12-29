'use strict';
// A fight belongs to the spawned monster, never to a save, HP bar or quest receipt.
window.LeafPerfect=(()=>{
 const crystal='corrupted_crystal_slime',category='퍼펙트';
 const definition=(id,name,hint)=>Object.freeze({category,id:'perfect:'+id,title:name,hint,goal:1,coins:10});
 const common=definition(crystal,'잠식된 이끼거북','피격 없이 처치 · 전직 후 거점 마을에서 재도전');
 const cache=new Map(),recent=new WeakMap();
 let fight,echo;
 function list(hero){
  const book=window.LeafRoads?.catalog?.();
  if(!book?.length||!hero.job)return [common];
  if(!cache.has(hero.job)){
   const bosses=book.filter(b=>b.kind==='boss'&&b.job===hero.job);
   cache.set(hero.job,Object.freeze([common,...bosses.map(b=>definition(b.key,b.monsters[0].name,
    '피격 없이 처치 · '+b.mapName))]));
  }
  const rows=cache.get(hero.job);
  if(hero.job!=='warrior'||!window.LeafHarvestMaps)return rows;
  // Preserve old medals, including their title and any unclaimed payout.
  return rows.filter(d=>!['perfect:stonewind','perfect:frostkeep'].includes(d.id)||hero.achievements?.records?.[d.id]);
 }
 function home(){
  if(echo&&p===echo.owner&&activeCharacterSlot===echo.slot&&p.map===Story.ids.cave&&
     MAPS[echo.from]?.journey?.job===p.job)return echo.from;
 }
 function arrive(){
  fight=null;
  if(home()==null)echo=null;
 }
 function valid(){
  return fight&&fight.owner===p&&fight.slot===activeCharacterSlot&&p.job===fight.job&&
   MAPS[p.map]===fight.map&&p.hp>0&&p.secondJob===fight.second;
 }
 function start(m){
  if(!m?.alive||!m.storyMob||!p.story||!Number.isInteger(activeCharacterSlot))return;
  const map=MAPS[p.map],j=map?.journey;
  let def;
  if(m.roadBoss&&m.road&&j?.i===6&&j.job===p.job&&m.source===j.key){
   const entry=LeafRoads.catalog().find(b=>b.kind==='boss'&&b.key===j.key);
   if(entry?.mapId===map.storyId&&entry.monsters[0].id===m.monsterId)
    def=list(p).find(d=>d.id==='perfect:'+j.key);
  }else if(m.storyBoss&&m.monsterId===crystal&&map?.storyId==='cave'&&
    (m.source==='echo'?home()!=null:!p.job&&['story','revisit'].includes(m.source)))def=common;
  if(!def)return;
  fight={owner:p,slot:activeCharacterSlot,job:p.job,second:p.secondJob,map,m,def,failed:!!Story.god};
 }
 function hit(){if(valid())fight.failed=true}
 function finish(m){
  if(fight?.m!==m)return false;
  const ok=valid()&&!fight.failed&&!Story.god&&m.alive===false&&
   LeafAchievements.eligible(p,activeCharacterSlot)&&!menuOpen&&!Story.paused;
  const {def}=fight;fight=null;
  if(!ok)return false;
  // The normal kill transaction saves this before any modal or HUD refresh.
  const a=p.achievements??={version:1,records:{}};
  if(!a.records[def.id]){
   a.records[def.id]=1;
   recent.set(p,def);
  }
  return true;
 }
 function takeNotice(hero){
  const d=recent.get(hero);recent.delete(hero);
  if(d&&hero.achievements?.records?.[d.id]===1)return d;
 }
 function canRetry(){
  const j=MAPS[p.map]?.journey,trial=window.LeafWindhaven?.trialId;
  const reported=p.story?.history?.['windhaven:24']||trial&&
   (p.story?.history?.[trial]||p.story?.journal?.windhaven?.history?.includes?.(trial));
  return !!(j?.i===0&&j.job===p.job&&reported&&
   p.story.status==='done'&&p.level>=10&&p.hp>0&&MAPS[Story.ids.cave]?.storyId==='cave'&&
   !p.achievements?.records?.[common.id]&&!Story.god);
 }
 function retry(hero,slot){
  if(!LeafAchievements.eligible(hero,slot)||!canRetry()||Story.paused||menuOpen)return;
  echo={owner:hero,slot,from:p.map};
  loadMap(Story.ids.cave);
  if(home()==null)echo=null;
 }
 function retreat(){
  const from=home();if(from==null)return false;
  echo=fight=null;loadMap(from);return true;
 }
 function resolveEcho(m){
  if(home()==null||m.source!=='echo')return false;
  if(m.storyBoss&&m.alive===false&&mobs.includes(m)&&!m.paid){
   m.paid=true;
   window.LeafRoads?.noteSpoils?.(m,[],0);
   const success=finish(m);
   echo.result=success?'퍼펙트 클리어':'처치 완료 · 피격 있음';
   save();hud();
  }
  return true;
 }
 function status(){
  if(!started||window.leafLoading||Story.paused||menuOpen)return '';
  const back=home()!=null;
  let label='';
  if(valid()&&fight.m.alive){
   if(Story.god)hit();
   label=fight.failed?'퍼펙트 도전 실패':'◆ 퍼펙트 도전 중';
  }
  if(back)label=(echo.result||label)+'　·　'+Story.control('dropThrough')+' 마을 복귀';
  return label;
 }
 return Object.freeze({list,common,start,hit,finish,arrive,home,canRetry,retry,retreat,resolveEcho,status,takeNotice});
})();
