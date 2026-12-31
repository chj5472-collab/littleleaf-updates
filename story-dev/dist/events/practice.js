'use strict';
// One practical exercise on the first expedition. The hotbar and the skill
// tree belong to the player. A suggestion never learns or assigns a skill.
window.LeafPractice=(()=>{
 const tips={
 "darkKnight": {
  "crossfire": "줄지은 적을 검기로 꿰뚫어요"
 },
 "bladeDancer": {
  "bladeFlurry": "한 걸음 물러서서 정면을 여섯 번 베어요",
  "spiralDash": "방향키로 돌진하고 한 번은 아껴요",
  "bladeRing": "적 사이를 누비며 5초간 베어요",
  "bladeStep": "홀로 남은 보스에겐 검흔이 더 강해요",
  "moonGlaive": "다시 누르면 추적 칼날로 갈라져요"
 },
 "paladin": {
  "holySword": "정면을 한 번 베어 3타를 맞혀요"
 },
 "elementalMaster": {
  "emberBloom": "점화 후 3초 안에 원소 폭발을 써요",
  "elementBurst": "점화된 적을 바라보고 터뜨려요"
 },
 "druid": {
  "druidLinkBeam": "지상에서 두 적을 광선으로 이어요"
 },
 "scholar": {
  "constellation": "꾹 눌러 적을 더 잇고 떼면 공격해요",
  "broomFlight": "방향키로 날고 다시 눌러 내려요"
 },
 "yokai": {
  "foxSummon": "마나가 부족하면 다시 눌러 돌려보내요",
  "foxGather": "적을 바라보고 소환수를 모아요"
 },
 "shadowArcher": {
  "shadowEnchant": "먼저 켜고 기본 공격으로 다른 적도 맞혀요",
  "spiralVolley": "그림자 화살을 켠 뒤 회전사격해요",
  "abyssPiercer": "일렬로 모은 적을 최대 8마리 꿰뚫어요",
  "crowStrike": "표식 근처로 적을 유인해요",
  "moonHunt": "보스 곁에서 써서 다섯 발을 집중해요"
 },
 "heavyArcher": {
  "siegeMode": "안전한 땅에 활을 고정해 피해를 높여요",
  "fiveVolley": "시즈모드에서 쏘면 피해가 50% 늘어요"
 },
 "mechanic": {
  "laserArm": "지상에 설치한 뒤 적을 일렬로 유인해요"
 },
 "qigong": {
  "qiWave": "땅을 딛고 줄지은 적 셋을 노려요"
 },
 "wildcard": {
  "cardSnap": "기본 공격으로 카드를 박고 터뜨려요",
  "cardSpin": "적 사이로 파고들며 카드를 쌓아요",
  "cardOrbit": "다시 눌러 남은 카드를 한꺼번에 쏴요",
  "cardCyclone": "회오리 안에 적을 모아 카드를 쌓아요",
  "deadHand": "강한 적에게 카드를 몰아 박고 써요"
 },
 "breaker": {
  "deadBolt": "바짝 붙어 주먹과 폭발을 모두 맞혀요",
  "ironGrab": "와이어가 날아갈 때 또 눌러 접근해요",
  "groundUpper": "전방에 적이 모이면 돌진해 올려쳐요",
  "homingMissile": "보스가 나타나면 유도탄을 퍼부어요",
  "impactLoad": "철갑탄 10발 장전 후 데드 볼트를 써요"
 }
};
 const quantity=8;
 function opportunity(){
  if(!started||!p?.secondJob||p.hp<=0||p.level<30||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0||
      (typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit))return;
  const area=MAPS[p.map]?.finale,journey=p.story?.journal?.finale,book=journey?.books?.[0];
  if(!area||area.grove||area.chapter!==0||area.stage!==1||journey?.chapter!==0||journey.ended||
     !Number.isInteger(book?.step)||book.step<1||book.step>5||book.practice||!Object.hasOwn(tips,p.secondJob))return;
  return book;
 }
 function room(){
  return Number.isSafeInteger(p.potions)&&p.potions>=0&&p.potions+quantity<=(window.LeafConsumables?.catalog?.().mixed_potion?.maxStack??999);
 }
 // Match the action actually dispatched by the keyboard, including saved
 // legacy slots. Never reserve a key or replace an intentional unbinding.
 function label(control){
  if(!control||typeof bindings==='undefined'||typeof controlOnKey!=='function')return '';
  const k=Object.values(bindings).find(k=>k&&controlOnKey(k)===control);
  return k?keyName(k):'';
 }
 function skillKey(id){
  return p.jobSkills?.[id]>0&&typeof keyboardControl==='function'?label(keyboardControl(id)):'';
 }
 function ignition(){
  return ['emberBloom','fireball','meteor'].find(id=>skillKey(id));
 }
 function summoned(){
  return typeof fox!=='undefined'&&fox||typeof goblin!=='undefined'&&goblin||typeof crow!=='undefined'&&crow;
 }
 function usable(id){
  if(!skillKey(id))return false;
  if(id==='foxGather')return !!summoned();
  if(id==='foxSummon'&&typeof fox!=='undefined'&&fox)return !skillKey('foxGather');
  if(id==='elementBurst')return !!ignition();
  if(id==='cardSnap')return !!label('basic')||typeof mobs!=='undefined'&&mobs.some(m=>m.alive&&m.cardStacks>0);
  return true;
 }
 function tip(id){
  if(id==='foxSummon'&&typeof fox!=='undefined'&&fox)return '다시 눌러 돌려보낸 뒤 새로 소환해요';
  if(id==='cardSnap'){
   const key=label('basic');
   return key?'기본 공격('+key+')으로 카드를 꽂고 터뜨려요':'카드가 꽂힌 적을 노려 터뜨려요';
  }
  if(id==='emberBloom'){
   const key=skillKey('elementBurst');
   return key?'점화 후 3초 안에 원소 폭발('+key+')':'적을 향해 불꽃을 터뜨려요';
  }
  if(id==='elementBurst'){
   const first=ignition();
   if(first)return JOB_SKILLS[first].name+'('+skillKey(first)+') 후 불붙은 적을 향해 사용';
   return '앞에 있는 적에게 먼저 화상을 입혀요';
  }
  if(id==='shadowEnchant'||id==='siegeMode'){
   const key=label('basic');
   if(key)return id==='siegeMode'?'활을 고정한 뒤 기본 공격('+key+')':'먼저 켜고 기본 공격('+key+')으로 다른 적도 맞혀요';
  }
  return tips[p.secondJob][id]||'사냥터에서 새 기술을 사용해 보세요';
 }
 function hint(){
  if(!opportunity())return;
  const table=tips[p.secondJob],learned=advancementSkills().filter(id=>p.jobSkills?.[id]>0&&JOB_SKILLS[id]?.type==='active');
  const ordered=[...new Set([...Object.keys(table).filter(id=>learned.includes(id)),...learned])];
  const id=ordered.find(usable)||ordered[0],code=id&&skillKey(id),name=id?JOB_SKILLS[id].name:'2차 스킬';
  let heading=code?code+' · '+name:name+(id?' 키 배정':' 배우기');
  let detail;
  if(!code){
   detail=(label('skills')||'스킬 창')+' → 2차 직업 → '+(id?'퀵슬롯 배치':'액티브 스킬 배우기');
  }else if(id==='cardSnap'&&!usable(id)){
   heading='기본 공격 키 배정';detail='Esc → 설정 → 단축키 → 기본 공격';
  }else detail=tip(id);
  return {heading,detail,reward:room()?'혼합 물약 '+quantity+'개':'물약 '+quantity+'개가 들어갈 자리를 비워요'};
 }
 function eligible(){
  return !!opportunity()&&!window.leafLoading&&!menuOpen&&!Story.paused&&room();
 }
 function credit(id){
  const book=opportunity();
  if(!book||!room())return;
  // This is a reward for a real cast. Undo only the reward if storage
  // declines it, leaving the cast, mana and cooldown alone.
  const before=p.potions,old=book.practice;
  book.practice={skill:id,amount:quantity};p.potions+=quantity;
  if(save()===false){
   p.potions=before;
   if(old===undefined)delete book.practice;else book.practice=old;
   hud();msg('첫 실전 보상 저장 실패 · 저장 공간을 확보하고 2차 스킬을 다시 써 주세요.');return;
  }
  hud();msg('첫 실전 · '+JOB_SKILLS[id].name+' 성공!  혼합 물약 '+quantity+'개 획득');
 }
 const original=castJobSkill;
 castJobSkill=function(id){
  const actor=p,slot=activeCharacterSlot,room=p?.map;
  if(actor?.job&&!actor.secondJob&&window.LeafFirstTrails){
   const event=LeafFirstTrails.start(id),prior=action,mp=actor.mp;
   const accepted=original(id);
   if(event&&accepted===true&&actor===p&&activeCharacterSlot===slot&&p.map===room&&action!==prior&&action?.kind===id&&p.mp<mp)LeafFirstTrails.found(event);
   return accepted;
  }
  if(!eligible()||!actor.jobSkills?.[id]||JOB_SKILLS[id]?.type!=='active'||!advancementSkills().includes(id)||jobCooldowns[id]>0)return original(id);
  const mp=actor.mp,previous=action;
  const accepted=original(id);
  if(accepted===true&&actor===p&&room===p.map&&slot===activeCharacterSlot&&eligible()){
   const freeStart=(id==='siegeMode'||id==='scholarFairy')&&action!==previous&&action?.kind===id;
   const fresh=id==='broomFlight'?scholarFlight:(actor.mp<mp||jobCooldowns[id]>0||freeStart);
   if(fresh)credit(id);
  }
  return accepted;
 };
 // The K panel remains useful after the first field exercise. Never
 // consult the training reward or modify a key binding when reading a tip.
 const fieldNotes={
  abyssJudgment:'적을 한쪽으로 모은 뒤 그쪽을 바라보고 소환하세요.',
  archangel:'기본 공격으로 검기를 날리세요. 적이 앞에 모이면 다시 눌러 변신을 끝내고 심판의 빛을 내릴 수 있어요.',
  druidThorn:'한곳에 오래 머물 땐 가시 식물을 하나 더 심으세요. 세 포기까지 함께 공격해요.',
  druidRafflesia:'적이 오래 머무를 자리에 피우세요. 독이 다섯 번까지 겹쳐요.',
  druidWorldTree:'적이 몰려오는 길목에 심고 마지막 강타까지 나무 곁에서 싸우세요.',
  siegeMarch:'황금 활 뒤에 서서 활 너머로 화살을 쏘세요.',
  shadowLegion:'적이 흩어지면 군단에 맡기세요. 앞에 모이면 다시 눌러 일제 사격하세요.',
  cardSnap:'먼저 기본 공격으로 적에게 카드를 꽂으세요.',
  elementBurst:'익스플로젼으로 불을 붙인 뒤 그 적을 바라보고 사용하세요.',
  bladeStep:'베고 난 뒤 발판이 바뀌면 같은 층의 적부터 노리세요. 혼자 남은 보스에게는 검흔이 더 강해요.',
  moonGlaive:'적이 줄지어 있으면 칼날을 더 날려 보내세요. 적이 흩어지면 다시 눌러 칼날을 나누세요.',
  airship:'위아래 발판에 적이 흩어졌을 때 띄우세요. 비공선이 공격하는 동안 다른 적을 노릴 수 있어요.',
  steamWalker:'맵 가장자리에서 반대편을 바라보고 보내면 더 멀리 걸어가요.',
  royalTitan:'통통이가 싸우는 동안 다른 발판에서 적을 상대하세요.'
 };
 function advice(id){
  if(!p?.secondJob||!Object.hasOwn(tips,p.secondJob)||!(p.jobSkills?.[id]>0)||
     JOB_SKILLS[id]?.type!=='active'||!advancementSkills().includes(id))return '';
  if(id==='bladeRing'&&p.jobSkills.moonGlaive>0){
   const control=keyboardControl('moonGlaive');
   const code=control&&Object.values(bindings).find(k=>k&&controlOnKey(k)===control);
   if(code)return '월륜비검('+keyName(code)+')을 먼저 던지고, 칼날이 돌아오는 동안 적 사이를 베며 이동하세요.';
  }
  if(p.secondJob==='druid'&&(id==='druidRain'||id==='druidSun')){
   const pair=id==='druidRain'?'druidSun':'druidRain';
   if(p.jobSkills[pair]>0&&advancementSkills().includes(pair)){
    const control=keyboardControl(pair),k=control&&Object.values(bindings).find(k=>k&&controlOnKey(k)===control);
    if(k)return id==='druidRain'?'비가 내릴 때 선플라워('+keyName(k)+')를 쓰면 마지막 폭발까지 피해가 30% 늘어요.':
     '성장의 단비('+keyName(k)+')를 먼저 쓰세요. 비가 그쳐도 이미 쏜 광선과 마지막 폭발은 강화돼요.';
   }
   if(id==='druidSun')return '같은 층에서 적이 줄지어 올 때 광선을 쏘세요.';
   if(['druidGarden','druidThorn','druidRafflesia'].some(s=>p.jobSkills[s]>0))
    return '식물이 공격하기 시작하면 비를 내려 보세요. 6초 동안 더 자주 공격해요.';
   return '함께 공격할 식물이 있을 때 효과를 발휘해요. 비 자체는 적을 공격하지 않아요.';
  }
  if(id==='elementBurst'){
   const first=ignition();
   if(first)return JOB_SKILLS[first].name+'('+skillKey(first)+')으로 불을 붙이고 그 적을 향해 사용하세요.';
   if(p.jobSkills.emberBloom>0)return '익스플로젼에 단축키를 배정한 뒤 불이 붙은 적을 바라보고 사용하세요.';
  }
  if(id==='cardSnap'&&!label('basic')&&!skillKey('cardSpin'))return 'Esc 설정에서 기본 공격 키를 정하고 적에게 카드를 먼저 꽂으세요.';
  if(Object.hasOwn(fieldNotes,id))return fieldNotes[id];
  const table=tips[p.secondJob];
  return Object.hasOwn(table,id)?table[id]+'.':'';
 }
 return Object.freeze({hint,advice,quantity});
})();
