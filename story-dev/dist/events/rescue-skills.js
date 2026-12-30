'use strict';
// Called after the native hit has actually taken health. Do not inspect the
// current animation: mines, summons and missiles may outlive their caster's pose.
window.LeafRescueSkills=(()=>{
 const paths=Object.create(null);
 const first={warrior:'crescentSlash',mage:'lightningChain',archer:'fanShot',fighter:'thunderStomp'};
 function route(job,second,active,extra={}){
  // Build the damage-kind index once. Passive follow-ups count on impact
  // but are never suggested as keys. Only untitled yokai hits need disambiguation.
  const order=active.split(' '),hits=Object.assign(Object.create(null),extra);
  if(first[job])order.push(first[job]);
  for(const id of order)hits[id]=id;
  paths[second]={job,order,hits};
 }
 route('warrior','darkKnight','crossfire abyssGrasp shadowBlade deathRoar spectralCavalry abyssJudgment');
 route('warrior','bladeDancer','bladeFlurry bladeRing bladeStep spiralDash moonGlaive hundredFlash');
 route('warrior','paladin','holySword holyShield holyOrb gungnir holyRevelation archangel',{
  holyShardBurst:'holyShard',celestialWave:'archangel',archJudgment:'archangel'
 });
 route('mage','elementalMaster','emberBloom glacierRain earthBarrage lightningJudgment elementalVortex elementBurst',{
  seasonCrown:'seasonCrown'
 });
 route('mage','druid','druidLinkBeam druidGarden druidThorn druidRafflesia druidSun druidWorldTree',{
  rafflesiaPoison:'druidRafflesia'
 });
 route('mage','scholar','constellation meteorChalk giantStar starWhale lastWish',{
  giantMeteor:'giantStar',tailStar:'tailStar'
 });
 route('mage','yokai','foxSummon goblinSummon crowSummon kamaitachi nightParade samgwi');
 // Arrow and piercing are shared by first-job attacks. These are the
 // originating skills on tagged projectiles, never a guess from the weapon.
 route('archer','shadowArcher','spiralVolley abyssPiercer crowStrike moonHunt shadowEnchant shadowLegion',{
  spinArrow:'spiralVolley',shadeSeeker:'shadowEnchant',blackShade:'blackShade'
 });
 route('archer','heavyArcher','fiveVolley fragmentBloom lockOn chargeShot skyBomb siegeMode siegeMarch',{
  bombArrow:'bombArrow'
 });
 route('archer','mechanic','laserArm clockNest steamWalker airship royalTitan ragnarok');
 route('fighter','qigong','qiWave qiVolley qiVortex energyPalm qiDragon spiritBomb');
 route('fighter','wildcard','cardSnap cardSpin cardOrbit cardCyclone deadHand cardBarrage',{
  ricochetCard:'hiddenHand'
 });
 route('fighter','breaker','deadBolt ironGrab groundUpper homingMissile redline twinImpact zeroImpact impactLoad');

 const path=a=>{
  const r=paths[a?.secondJob];
  return r&&r.job===a.job&&a.jobSkills?r:null;
 };
 const known=(a,id)=>Number.isInteger(a.jobSkills[id])&&a.jobSkills[id]>0;
 const name=id=>typeof JOB_SKILLS==='undefined'?'':JOB_SKILLS[id]?.name||'';
 function match(a,kind,twin=false,summon=false){
  if(twin||typeof kind!=='string')return '';
  const r=path(a);
  if(!r)return '';
  if(kind==='basic'){
   // Only the synchronous yokai skill callbacks set this bit. The player's
   // orb uses the same kind, but arrives via a different, untagged callback.
   if(!summon||a.secondJob!=='yokai')return '';
   let source='';
   for(let i=0;i<r.order.length;i++){
    const id=r.order[i];
    if(id==='lightningChain'||!known(a,id))continue;
    // Multiple learned summons share a single bit. Never attribute a
    // goblin's strike to the fox just because both skills are available.
    if(source)return '요괴술';
    source=id;
   }
   return source?name(source):'';
  }
  const id=r.hits[kind];
  return id&&known(a,id)?name(id):'';
 }
 const custom={
  cardSnap:'별표 적에게 카드를 박고 카드 스냅을 쓰세요',
  deadHand:'별표 적에게 카드를 박고 데드맨즈 핸드를 쓰세요',
  shadowEnchant:'그림자 화살을 켜고 별표 옆의 적을 쏴 보세요',
  elementBurst:'원소 폭발로 별표 적의 원소를 터뜨리세요',
  siegeMode:'별표 적을 향해 시즈모드로 발사하세요',
  archangel:'대천사 강림 중 별표 적을 향해 검기를 날리세요',
  impactLoad:'격발 장전 후 별표 적을 폭발에 휘말리게 하세요',
  samgwi:'소환수 셋을 부른 뒤 별표 적에게 삼귀합격을 쓰세요'
 };
 function hint(a){
  const r=path(a);
  if(!r)return '';
  let saved='',bound='',button='';
  const keys=typeof activeJobSkills==='function'&&typeof bindings!=='undefined'&&typeof controlOnKey==='function'?activeJobSkills():null;
  for(const id of r.order){
   if(!known(a,id)||!name(id))continue;
   if(!saved)saved=id;
   if(!keys)break;
   const at=keys.indexOf(id);if(at<0)continue;
   const cmd='job'+(at+1),key=bindings[cmd];
   if(!key||controlOnKey(key)!==cmd)continue;
   bound=id;
   button=typeof keyName==='function'?keyName(key):'';
   break;
  }
  const id=bound||saved;
  if(!id)return '';
  return (button?'['+button+'] ':'')+instruction(id,name(id));
 }
 function instruction(id,label){
   if(custom[id])return custom[id]+'.';
   if(id==='foxSummon'||id==='goblinSummon'||id==='crowSummon')
    return '별표 적 곁에서 '+label+'을 쓰세요.';
   const tail=(label.charCodeAt(label.length-1)-0xac00)%28;
   return label+(tail&&tail!==8?'으로':'로')+' 별표가 붙은 적을 맞히세요.';
 }
 return Object.freeze({match,hint});
})();
