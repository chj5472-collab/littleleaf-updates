'use strict';
// After the three clues, the investigation remains at the east end of the
// peaceful map. It is independent of the chapter counter and the XP ledger.
window.LeafRoadCases=(()=>{
 const cases=new Map();
 function register(key,scene){
  if(!key||cases.has(key)||!scene?.goals?.length)throw Error('단서 등록 오류 '+key);
  cases.set(key,scene);
 }
 function solved(key){
  return cases.has(key)&&p.story?.journal?.roadCases?.[key]?.won===true;
 }
 function spot(){
  const map=MAPS[p.map],j=map?.journey;
  if(!j?.story||p.job!==j.job||!cases.has(j.key)||solved(j.key))return;
  const journal=p.story?.journal,stage=journal?.pilgrimage?.[j.key]?.step;
  // The first quest of each field starts at 2*i-1. Its follow-up opens the case.
  if(!Number.isInteger(stage)||stage<2*j.i)return;
  const scene=cases.get(j.key);
  return {key:j.key,x:map.width-425,title:scene.title,scene};
 }
 function offer(){
  const info=spot();
  if(!info||!started||Story.paused||menuOpen||window.leafLoading||p.hp<=0||!window.LeafEpisodes||LeafEpisodes.active())return false;
  const {key,scene}=info,owner=p,slot=activeCharacterSlot,room=p.map,story=p.story;
  const marks=story.journal.roadCases??={};
  const mark=marks[key]??={version:1};
  const valid=()=>started&&p===owner&&p.story===story&&activeCharacterSlot===slot&&p.hp>0&&p.map===room&&marks[key]===mark;
  const field={...LeafRoads.caseArt(),scene,area:MAPS[room].name+' · 선택 조사 · 이 지역 보스 피해 +15%',reward:'약점을 찾았어요. 이 지역 보스에게 주는 피해가 15% 늘어요.'};
  LeafEpisodes.open(key,{episode:mark},valid,null,field).then(()=>{
   if(!valid())return;
   hud();msg(mark.won?scene.title+' · 보스 약점 발견':scene.title+' · 오른쪽 단서에서 이어 할 수 있어요.');
  });
  return true;
 }
 function talk(){
  const site=spot();
  return !!site&&Math.abs(p.x-site.x)<=100&&Math.abs(p.y-GROUND)<20&&offer();
 }
 return Object.freeze({register,spot,solved,talk,offer,debugTitle:key=>cases.get(key)?.title});
})();
