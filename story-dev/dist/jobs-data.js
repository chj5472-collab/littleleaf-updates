'use strict';
const JOBS={
 warrior:{name:'전사',weapon:'수련용 철검',armor:'수련용 흉갑',atk:8,def:3,hp:150,growth:5,color:'#dfae7d',description:'검으로 연속 공격하고, 튼튼한 체력과 방어기로 버티는 근접 전투.',skills:['doubleAttack','vitality','megaSlash','ironGuard','earthQuake']},
 archer:{name:'궁수',weapon:'수련용 장궁',armor:'수련용 가죽옷',atk:7,def:2,hp:110,growth:4,color:'#a9ca8a',description:'멀리서 화살을 연사하고, 관통 사격과 백스텝으로 거리를 유지.',skills:['twinShot','keenEye','piercingShot','windStep','arrowRain']},
 mage:{name:'마법사',weapon:'수련용 지팡이',armor:'수련용 로브',atk:9,def:1,hp:90,growth:3,color:'#aebce4',description:'풍부한 마나로 폭발과 빙결 마법을 사용하며 넓은 범위를 제압.',skills:['magicBolt','wisdom','fireball','frostNova','meteor']}
};
JOBS.water={name:'탄지로',weapon:'흑도',armor:'청류 대원복',def:2,hp:120,growth:4,color:'#80d6eb',description:'물결을 두른 검으로 싸우는 검객.',skills:['waterSurface', 'waterWheel', 'waterDance', 'waterTide', 'waterRain']};
JOBS.water.advancements={tanjiro:{name:'탄지로'}};
JOBS.fighter={name:'격투가',armor:'격투 수련복',def:2,hp:130,growth:5,color:'#ecd0a1',description:'주먹과 발을 쓰며 순보로 적의 빈틈을 파고드는 근접 전투.',skills:['fistChain','solidBody','galeKick','flashStep','skybreaker']};
JOBS.mage.advancements={elementalMaster:{name:'엘리멘탈 마스터'},druid:{name:'드루이드'},scholar:{name:'마도학자'},yokai:{name:'요괴술사',description:'오브에서 나온 도깨비불 3개가 곡선을 그리며 같은 적을 추적합니다. 보스를 우선하며 대상이 쓰러지면 다른 적을 추적합니다. 대기 중 나타난 구미호를 한 번 쓰다듬어 보내 줍니다.'}};
function isElementalMaster(){return p.job==='mage'&&p.secondJob==='elementalMaster';}
function isScholar(){return p.job==='mage'&&p.secondJob==='scholar';}
function isDruid(){return p.job==='mage'&&p.secondJob==='druid';}
function isYokai(){return p.job==='mage'&&p.secondJob==='yokai';}
JOBS.archer.advancements={shadowArcher:{name:'그림자궁수'},heavyArcher:{name:'헤비아쳐'},mechanic:{name:'기계공'}};
let bombChargeTime=0,bombReady=false;
function isMechanic(){return p.job==='archer'&&p.secondJob==='mechanic';}
function isHeavyArcher(){return p.job==='archer'&&p.secondJob==='heavyArcher';}
function isShadowArcher(){return p.job==='archer'&&p.secondJob==='shadowArcher';}
JOBS.warrior.advancements={darkKnight:{name:'다크나이트'},bladeDancer:{name:'블레이드 댄서'},paladin:{name:'성기사'}};
function isPaladin(){return p.job==='warrior'&&p.secondJob==='paladin';}
function isBladeDancer(){return p.job==='warrior'&&p.secondJob==='bladeDancer';}
function isDarkKnight(){return p.job==='warrior'&&p.secondJob==='darkKnight';}
JOBS.fighter.advancements={qigong:{name:'기공사'},wildcard:{name:'와일드카드'},breaker:{name:'브레이커'}};
function currentJobName(character){
 const job=JOBS[character.job];
 return job?.advancements?.[character.secondJob]?.name??job?.name??'모험가';
}
const MENTORS={warrior:{x:620,name:'전사 교관 브란',line:'힘으로 밀어붙일지, 빠르게 파고들지, 방패로 버틸지 직접 골라 봐.'},mage:{x:920,name:'마법사 교관 세라',line:'같은 마력이라도 어떤 도구에 담느냐에 따라 전투가 달라져.'},archer:{x:945,name:'궁수 교관 리안',line:'연사, 사거리, 한 발의 위력. 네가 편한 거리에서 싸워 봐.'}};
MENTORS.water={x:780,name:'토미오카 기유',line:'물결의 다섯 형을 배우러 왔군. 흑도와 대원복을 받아라.'};
MENTORS.fighter={x:780,name:'격투 사범 단',line:'발은 가볍게, 주먹은 단단하게. 네 손에 맞는 장갑을 골라 보렴.'};
const JOB_ITEMS={
 warrior:{
  greatsword:{name:'거대한 대검',atk:19,interval:.88,range:155},
  dualBlades:{name:'쌍검',atk:1,interval:.28,range:100},
  swordShield:{name:'검과 방패',atk:8,interval:.45,range:110,def:5}
 },
 mage:{
  staff:{name:'수련용 지팡이',atk:9,interval:.42,range:670},
  spellbook:{name:'마법서',atk:2,interval:.28,range:570},
  distanceStaff:{name:'디스턴스 스태프',atk:22,interval:.81,range:1120},
  orb:{name:'마력 보주',atk:8,interval:.48,range:720,mp:35}
 },
 archer:{
  shortbow:{name:'단궁',atk:2,interval:.29,range:530},
  longbow:{name:'장궁',atk:7,interval:.42,range:1050},
  crossbow:{name:'쇠뇌',atk:18,interval:.73,range:780,pierce:2}
 }
};
JOB_ITEMS.water={blackBlade:{name:'흑도',atk:12,interval:.43,range:135}};
JOB_ITEMS.fighter={
 handWrap:{name:'맨손붕대',atk:2,interval:.29,range:105},
 leatherFist:{name:'가죽장갑',atk:8,interval:.43,range:115},
 ironFist:{name:'철장갑',atk:20,interval:.73,range:125}
};
const qiMasterWeapons={handWrap:JOB_ITEMS.fighter.handWrap};
const wildcardWeapons={leatherFist:JOB_ITEMS.fighter.leatherFist};
const breakerWeapons={ironFist:JOB_ITEMS.fighter.ironFist};
const scholarWeapons={broom:{...JOB_ITEMS.mage.spellbook,name:'마법 빗자루'}};
const yokaiWeapons={orb:JOB_ITEMS.mage.orb};
const currentWeapons=()=>isMechanic()?{crossbow:JOB_ITEMS.archer.crossbow}:isHeavyArcher()?{longbow:JOB_ITEMS.archer.longbow}:isShadowArcher()?{shortbow:JOB_ITEMS.archer.shortbow}:isPaladin()?{swordShield:JOB_ITEMS.warrior.swordShield}:isBladeDancer()?{dualBlades:JOB_ITEMS.warrior.dualBlades}:isYokai()?yokaiWeapons:isScholar()?scholarWeapons:isDruid()?{staff:JOB_ITEMS.mage.staff}:isElementalMaster()?{distanceStaff:JOB_ITEMS.mage.distanceStaff}:isDarkKnight()?{greatsword:JOB_ITEMS.warrior.greatsword}:isQiMaster()?qiMasterWeapons:isWildcard()?wildcardWeapons:isBreaker()?breakerWeapons:(JOB_ITEMS[p.job]??{});
const currentArmor=()=>isQiMaster()||isWildcard()||isBreaker()?null:(JOBS[p.job]?.armor??null);
const equippedWeapon=()=>currentWeapons()[p.equipment?.weapon];
function applyQiMasterEquipment(){
 // Preserve an explicitly empty weapon slot on existing characters.
 if(p.equipment.weapon!=null)p.equipment.weapon='handWrap';
 p.equipment.armor=false;
}
const fighterConditioning=()=>p.job==='fighter'?firstPower('solidBody'):0;
const attackInterval=()=>(equippedWeapon()?.interval??.42)/(1+(statValue('dexterity')+fighterConditioning()*3)*(p.job==='fighter'?.012:0))/qiSpeedMultiplier()/cardTempoSpeed()/(isDarkKnight()?1.5:1);
function holyOrbMultiplier(){return isPaladin()&&typeof orbBuffMultiplier==='function'?orbBuffMultiplier():1;}
const defense=()=>p.job?(JOBS[p.job].def+(p.equipment.armor?2:0)+(equippedWeapon()?.def??0))*holyOrbMultiplier():0;
const foxSkills=['foxSummon','foxGather'];
const yokaiPaid=['foxSummon','yokaiBond','kamaitachi','goblinSummon','inkScroll','crowSummon','samgwi'];
const yokaiSkills=[...foxSkills,...yokaiPaid.slice(1),'nightParade'];
const yokaiUnlock=[1,6,11];
function yokaiMoves(id){
 const r=p.jobSkills?.[id]||0;
 return r>=yokaiUnlock[2]?3:r>=yokaiUnlock[1]?2:r>=1?1:0;
}
function yokaiPct(id,lo,hi,start=1,r=p.jobSkills?.[id]||1){
 const max=JOB_SKILLS[id].max;
 return Math.round(lo+(hi-lo)*(Math.min(max,Math.max(start,r))-start)/(max-start));
}
function yokaiFactor(id,lo,hi,start=1){return yokaiPct(id,lo,hi,start)/100;}
function yokaiBondMastered(){return isYokai()&&p.jobSkills?.yokaiBond===JOB_SKILLS.yokaiBond.max;}
function yokaiPaidRanks(id){return Math.max(0,(p.jobSkills[id]||0)-(id==='foxSummon'?1:0));}
function holyRank(){return isPaladin()?Math.min(JOB_SKILLS.holyShard.max,p.jobSkills?.holyShard||0):0;}
const paladinSkillRanges={holySword:[80,120],holyShard:[80,150],holyShield:[250,350],holyOrb:[40,70],orbBuff:[3,15],gungnir:[400,550],gungnirPulse:[150,250],gungnirBuff:[10,20],holyRevelation:[25,45],revelationFinal:[1000,1500]};
function paladinPercent(id,rank){const [first,last]=paladinSkillRanges[id],skill=id==='orbBuff'?'holyOrb':id==='gungnirPulse'||id==='gungnirBuff'?'gungnir':id==='revelationFinal'?'holyRevelation':id,max=JOB_SKILLS[skill].max;return Math.round(first+(last-first)*(Math.min(max,Math.max(1,rank))-1)/(max-1));}
function holyShardHP(rank){const max=JOB_SKILLS.holyShard.max;return rank>0?Math.round(28+(500-28)*(Math.min(max,rank)-1)/(max-1)):0;}
// Blade Dancer percentages and utility scaling share one rank table with the skill UI.
const bladeSkillRanges={
 bladeFlurry:[80,150],bladeRhythm:[5,20],spiralDash:[120,200],bladeRing:[25,50],
 bladeStep:[350,550],stepMissing:[30,60],stepTargets:[3,8],moonGlaive:[25,50],glaiveShard:[100,150]
};
const bladeSkillOwners={stepMissing:'bladeStep',stepTargets:'bladeStep',glaiveShard:'moonGlaive'};
function bladeRankFraction(id,rank){const max=JOB_SKILLS[id].max;return Math.max(0,Math.min(1,((Number(rank)||1)-1)/(max-1)));}
function bladePercent(id,rank){const [lo,hi]=bladeSkillRanges[id];return Math.round(lo+(hi-lo)*bladeRankFraction(bladeSkillOwners[id]||id,rank));}
const hundredStrikePercent=40,hundredBurstPercent=1000;
// Shadow Archer rank scaling: the same values drive descriptions and combat.
const shadowSkillRanges={shadowEnchant:[50,80],blackShade:[150,250],spiralVolley:[18,35],abyssPiercer:[650,1100],crowStrike:[25,80],moonHunt:[180,350],huntFinish:[450,800]};
function shadowRankFraction(id,rank){return Math.max(0,Math.min(1,((Number(rank)||1)-1)/(JOB_SKILLS[id].max-1)));}
function shadowPercent(id,rank){const [lo,hi]=shadowSkillRanges[id];return Math.round(lo+(hi-lo)*shadowRankFraction(id==='huntFinish'?'moonHunt':id,rank));}
function shadowEnchantSeconds(rank){return Math.round((5+5*shadowRankFraction('shadowEnchant',rank))*10)/10;}
function shadowSplitCount(rank){return Number(rank)>=10?2:1;}
const shadowLegionQuestGoal=20;
const siegeMarchQuestGoal=20;
const worldTreeQuestGoal=20;
// Heavy Archer coefficients used by both descriptions and the combat engine.
const heavySkillRanges={fiveVolley:[100,200],fragmentBloom:[150,300],bloomFire:[30,50],lockOn:[150,300],chargeQuick:[150,450],chargeHalf:[500,750],chargeFull:[800,1100],skyBomb:[1000,1300],bombArrow:[200,350]};
const heavySkillOwners={bloomFire:'fragmentBloom',chargeQuick:'chargeShot',chargeHalf:'chargeShot',chargeFull:'chargeShot'};
const heavyLockBossPercent=800,siegeMarchPercent=3500;
function heavyRankFraction(id,rank){return Math.max(0,Math.min(1,((Number(rank)||1)-1)/(JOB_SKILLS[id].max-1)));}
function heavyPercent(id,rank=p.jobSkills?.[heavySkillOwners[id]||id]||1){const [lo,hi]=heavySkillRanges[id];return Math.round(lo+(hi-lo)*heavyRankFraction(heavySkillOwners[id]||id,rank));}
function heavyBombSeconds(rank=p.jobSkills?.bombArrow||1){return Math.round((7-4*heavyRankFraction('bombArrow',rank))*10)/10;}
// Shared Mechanic rank table for skill descriptions and actual summon damage.
const mechanicSkillRanges={laserArm:[80,200],clockNest:[100,250],steamWalker:[150,300],masteryMobile:[5,20],airshipGun:[120,300],airshipBomb:[150,350],airshipLaser:[300,550],titanMissile:[80,150],titanShock:[250,450],titanLaser:[250,450],titanFinish:[800,1100]};
const mechanicSkillOwners={masteryMobile:'machineMastery',airshipGun:'airship',airshipBomb:'airship',airshipLaser:'airship',titanMissile:'royalTitan',titanShock:'royalTitan',titanLaser:'royalTitan',titanFinish:'royalTitan'};
function mechanicRankFraction(id,rank){return Math.max(0,Math.min(1,((Number(rank)||1)-1)/(JOB_SKILLS[id].max-1)));}
function mechanicPercent(id,rank){const [lo,hi]=mechanicSkillRanges[id];return Math.round(lo+(hi-lo)*mechanicRankFraction(mechanicSkillOwners[id]||id,rank));}
function mechanicMasterySeconds(rank=machineMasteryRank()){return rank>0?Math.round((1+4*mechanicRankFraction('machineMastery',rank))*10)/10:0;}
function mechanicMobileBonus(rank=machineMasteryRank()){return rank>0?mechanicPercent('masteryMobile',rank):0;}
function mechanicMobileMultiplier(rank=machineMasteryRank()){return 1+mechanicMobileBonus(rank)/100;}
function mechanicLaserBaseSeconds(rank){return Math.round((5+5*mechanicRankFraction('laserArm',rank))*10)/10;}
const JOB_SKILLS={
 holySword:{name:'홀리 소드',icon:'paladin/sword-icon',min:30,max:17,type:'active',mp:20,cd:2,desc:r=>'거대한 성검으로 전방을 한 번 베어 공격력 '+paladinPercent('holySword',r)+'%로 3회 타격한다.'},
 shadowLegion:{name:'그림자 군단',icon:'shadow-legion/icon',min:50,max:1,type:'active',questOnly:true,mp:250,cd:75,desc:()=>'Lv.50 새벽의 마중뜰 전직관 퀘스트 습득. 그림자 암살자 넷이 10초 동안 주변 적을 사냥합니다. 재사용하거나 시간이 끝나면 전방 지면에 일제 사격해 공격력 1400% 피해를 줍니다.'},
 moonHunt:{name:'그믐 사냥',icon:'shadow-archer/hunt-icon',min:30,max:15,type:'active',mp:120,cd:18,desc:r=>'다섯 번 순간이동하며 보스 또는 현재 체력이 높은 적에게 화살을 꽂습니다. 사격 경로에 공격력 '+shadowPercent('moonHunt',r)+'%, 시위를 튕기면 각 화살촉 앞의 직선상 모든 적에게 '+shadowPercent('huntFinish',r)+'% 피해를 줍니다.'},
 crowStrike:{name:'버드 스트라이크',icon:'shadow-archer/flock-icon',min:30,max:15,type:'active',mp:100,cd:16,desc:r=>'도약해 지면에 표식 화살을 꽂습니다. 5초 동안 까마귀 200마리가 하늘에서 표식 근처로 고속 급강하하며 최하층 표식을 향하는 경로의 적 최대 10명에게 0.2초마다 공격력 '+shadowPercent('crowStrike',r)+'% 피해를 줍니다.'},
 abyssPiercer:{name:'심연의 관통시',icon:'shadow-archer/great-icon',min:30,max:15,type:'active',mp:80,cd:12,desc:r=>'어둠에 감긴 거대 활로 전방에 화살을 발사해 최대 8명의 적에게 각각 공격력 '+shadowPercent('abyssPiercer',r)+'% 피해를 한 번 줍니다.'},
 spiralVolley:{name:'그림자 회전사격',icon:'shadow-archer/volley-icon',min:30,max:15,type:'active',mp:22,cd:9,desc:r=>'도약하며 두 바퀴 회전하고 회전당 추적 화살 20발을 발사합니다. 화살 한 발당 공격력 '+shadowPercent('spiralVolley',r)+'%. 그림자 화살 강화 중에는 그림자 화살 스킬과 동일한 수와 피해 비율로 분열합니다.'},
 shadowEnchant:{name:'그림자 화살',icon:'shadow-archer/shadow-arrow-icon',min:30,max:17,type:'active',mp:30,cd:15,desc:r=>shadowEnchantSeconds(r)+'초간 기본공격 또는 회전사격 화살이 명중하면 그림자 화살 '+shadowSplitCount(r)+'개가 다른 적을 추적합니다. 분열 화살 한 발은 원래 화살 피해의 '+shadowPercent('shadowEnchant',r)+'%. 10레벨부터 2개로 분열.'},
 blackShade:{name:'검은 그림자',icon:'shadow-archer/shade-icon',min:30,max:15,type:'passive',desc:r=>'강화 화살과 분열 화살이 명중할 때마다 대상에게 어둠 1스택. 5스택에서 그림자가 공격력 '+shadowPercent('blackShade',r)+'% 피해를 줍니다. 만렙 시 공격력 +10%.'},
 siegeMarch:{name:'공성 행진',icon:'heavy-archer/siege-march-skill-icon',min:50,max:1,type:'active',questOnly:true,mp:60,cd:75,desc:()=>'Lv.50 새벽의 마중뜰 전직관 퀘스트 습득. 거대한 황금 활을 소환합니다. 활을 통과한 화살이 거대해지며 전방의 적을 관통해 공격력 '+siegeMarchPercent+'%의 피해를 줍니다.'},
 skyBomb:{name:'천공 폭격',icon:'heavy-archer/sky-bomb-skill-icon',min:48,max:15,type:'active',mp:150,cd:24,desc:r=>'누른 채 좌우로 착탄점을 조준합니다. 손을 떼면 1초 후 폭탄 화살이 떨어져 넓은 범위에 공격력 '+heavyPercent('skyBomb',r)+'%의 피해를 줍니다. 시즈모드 사용 가능(피해 +50%).'},
 chargeShot:{name:'차지 샷',icon:'heavy-archer/charge-shot-skill-icon',min:45,max:15,type:'active',mp:120,cd:6,desc:r=>'키를 누르고 전방을 조준한 뒤 떼면 발사합니다. 즉시 '+heavyPercent('chargeQuick',r)+'%, 1.5초 '+heavyPercent('chargeHalf',r)+'%, 3초 '+heavyPercent('chargeFull',r)+'%의 관통 피해를 주며 완충 시 위층까지 닿습니다. 시즈모드 사용 가능(피해 +50%).'},
 fragmentBloom:{name:'파편 개화',icon:'heavy-archer/fragment-bloom-skill-icon',min:35,max:15,type:'active',mp:50,cd:10,desc:r=>'포물선의 정점에서 화살이 폭탄 6개로 갈라집니다. 폭탄마다 처음 닿은 지면에서 공격력 '+heavyPercent('fragmentBloom',r)+'%로 폭발하고 4초간 0.5초마다 '+heavyPercent('bloomFire',r)+'%의 화염 피해를 줍니다.'},
 lockOn:{name:'락온',icon:'heavy-archer/lock-on-skill-icon',min:40,max:15,type:'active',mp:100,cd:8,desc:r=>'가까운 적 최대 5마리를 조준하고 1초 뒤 표적마다 관통 화살을 발사합니다. 화살당 공격력 '+heavyPercent('lockOn',r)+'%, 보스에게는 화살당 '+heavyLockBossPercent+'%. 시즈모드 사용 가능(피해 +50%).'},
 machineMastery:{name:'정밀 기계공학',icon:'mechanic/machine-mastery-skill-icon',min:30,max:15,type:'passive',desc:r=>'자동조준 레이저 암·태엽새 공방·황동 비공선·로열 타이탄 유지시간 +'+mechanicMasterySeconds(r)+'초. 폭격 보행기관·무한궤도 라그나로크 피해량 +'+mechanicMobileBonus(r)+'%. 마스터 시에만 자신의 공격력 +10%.'},
 ragnarok:{name:'무한궤도 라그나로크',icon:'mechanic/ragnarok-skill-icon',min:50,max:1,type:'active',mp:250,cd:75,desc:()=>'황금 철로를 따라 전투 열차가 다섯 번 질주합니다. 충돌과 객차 무기로 적을 공격하고 마지막 급강하로 맵 전체에 피해를 줍니다. 정밀 기계공학의 이동형 피해 증가가 적용됩니다.'},
 royalTitan:{name:'로열 타이탄',icon:'mechanic/royal-titan-skill-icon',min:48,max:15,type:'active',mp:150,cd:35,desc:r=>'통통이가 타이탄으로 변신해 '+mechanicInstallSeconds('royalTitan',r)+'초간 자율 전투합니다. 0.5초마다 유도탄 3발(발당 '+mechanicPercent('titanMissile',r)+'%), 충격파 '+mechanicPercent('titanShock',r)+'%, 레이저 타격당 '+mechanicPercent('titanLaser',r)+'%. 재사용하거나 자율 전투 시간이 끝나면 즉시 마지막 총공격을 시작합니다. 3초간 집중 포격 총 '+mechanicPercent('titanFinish',r)+'% 피해를 주고 통통이로 돌아옵니다.'},
 airship:{name:'황동 비공선',icon:'mechanic/airship-skill-icon',min:45,max:15,type:'active',mp:100,cd:26,desc:r=>'맵 상공을 좌우로 순찰하는 비공선을 호출해 '+mechanicInstallSeconds('airship',r)+'초간 공격합니다. 총구 3개: 발당 '+mechanicPercent('airshipGun',r)+'%, 함포 2개: 폭탄당 '+mechanicPercent('airshipBomb',r)+'%, 마지막 측면 레이저 '+mechanicPercent('airshipLaser',r)+'%.'},
 steamWalker:{name:'폭격 보행기관',icon:'mechanic/steam-walker-skill-icon',min:40,max:15,type:'active',mp:80,cd:20,desc:r=>'거대한 증기 보행기관이 전방 맵 끝까지 걸으며 앞뒤로 폭탄을 2개씩, 한 번에 4개 흩뿌립니다. 폭탄마다 폭발 범위의 적에게 공격력 '+mechanicPercent('steamWalker',r)+'% 피해. 정밀 기계공학의 이동형 피해 증가가 적용됩니다.'},
 clockNest:{name:'태엽새 공방',icon:'mechanic/clock-nest-skill-icon',min:35,max:15,type:'active',mp:50,cd:12,desc:r=>'1초간 새집을 조립합니다. 완성 후 '+mechanicInstallSeconds('clockNest',r)+'초간 1.5초마다 태엽새 3마리가 날아가 적에게 닿으면 각각 공격력 '+mechanicPercent('clockNest',r)+'%로 폭발합니다.'},
 laserArm:{name:'자동조준 레이저 암',icon:'mechanic/laser-arm-skill-icon',min:30,max:16,type:'active',mp:25,cd:11,desc:r=>'전방에 기계팔을 설치합니다. 전개 후 '+mechanicInstallSeconds('laserArm',r)+'초간 0.8초마다 가까운 적을 자동 조준해 공격력 '+mechanicPercent('laserArm',r)+'%의 관통 레이저를 발사합니다.'},
 fiveVolley:{name:'오연사',icon:'heavy-archer/five-volley-skill-icon',min:30,max:17,type:'active',mp:30,cd:4,desc:r=>'전방의 가장 가까운 적을 향해 대형 관통 화살 다섯 발을 부채꼴로 발사합니다. 대상이 없으면 수평보다 10도 위를 겨눕니다. 한 발당 공격력 '+heavyPercent('fiveVolley',r)+'%. 시즈모드 사용 시 한 발당 '+(heavyPercent('fiveVolley',r)*1.5)+'% 피해를 줍니다.'},
 siegeMode:{name:'시즈모드',icon:'heavy-archer/siege-mode-skill-icon',min:30,max:1,type:'active',freeSP:true,mp:0,cd:0,desc:()=>'전직 시 기본 습득. 패시브: 시즈모드 여부와 관계없이 모든 화살이 적을 관통합니다. 활성화: 장궁을 땅에 고정하고 기본공격마다 1.5초 동안 장전해 전방의 가장 가까운 적을 조준합니다. 시즈모드에서는 모든 화살 피해가 50% 증가합니다(대형 화살 450%). 다시 사용하면 해제합니다.'},
 bombArrow:{name:'폭탄 화살',icon:'heavy-archer/bomb-arrow-skill-icon',min:30,max:15,type:'passive',desc:r=>heavyBombSeconds(r)+'초마다 다음 화살 한 발이 충전됩니다. 첫 명중 시 공격력 '+heavyPercent('bombArrow',r)+'%의 범위 피해를 줍니다. 마스터 시 공격력 +10%.'},
 shadowStep:{name:'그림자 걸음',icon:'shadow-archer/step-icon',min:30,max:1,type:'passive',desc:()=>'일반 점프 후 공중에서 점프를 한 번 더 누르면 그림자 발판을 딛고 다시 도약합니다.'},
 holyShard:{name:'성광의 파편',icon:'paladin/shard-icon',min:30,max:15,type:'passive',desc:r=>'스킬 적중 시 빛의 파편을 남긴다. 다음 스킬 적중 시 공격력 '+paladinPercent('holyShard',r)+'% 추가 피해. 최대 체력 +'+holyShardHP(r)+' · 마스터 시 공격력 +10%.'},
 holyOrb:{name:'성스러운 구슬',icon:'paladin/orb-icon',min:40,max:15,type:'active',mp:80,cd:14,desc:r=>'10초간 주변 적 최대 5마리를 추적해 0.5초마다 공격력 '+paladinPercent('holyOrb',r)+'% 피해. 범위 안의 성기사는 공격력·방어력 +'+paladinPercent('orbBuff',r)+'%.'},
 holyRevelation:{name:'성검의 계시',icon:'paladin/revelation-icon',min:48,max:15,type:'active',mp:160,cd:32,desc:r=>'성검 12개가 10초간 적을 각각 추적해 적중당 공격력 '+paladinPercent('holyRevelation',r)+'% 피해를 입힙니다. 재사용 또는 종료 시 성검이 융합되어 거대 성검으로 지면을 강타하고 공격력 '+paladinPercent('revelationFinal',r)+'% 피해를 줍니다.'},
 archangel:{name:'대천사 강림',icon:'paladin/arch-icon',min:50,max:1,type:'active',freeSP:true,mp:250,cd:60,desc:()=>'15초간 대천사로 변신합니다. 다른 스킬을 사용할 수 없으며 기본 공격으로 공격력 250%의 천상 검기를 발사합니다. 재사용하거나 시간이 다하면 전방에 5초간 심판의 빛이 내려 0.5초마다 공격력 90% 피해를 줍니다.'},
 gungnir:{name:'궁니르',icon:'paladin/gungnir-icon',min:45,max:15,type:'active',mp:120,cd:20,desc:r=>'궁니르를 떨어뜨려 공격력 '+paladinPercent('gungnir',r)+'% 피해. 10초 동안 매초 빛의 파동으로 공격력 '+paladinPercent('gungnirPulse',r)+'% 피해. 파동에 닿으면 최대 체력 5%를 회복하고 10초간 공격력 +'+paladinPercent('gungnirBuff',r)+'% (지속시간 갱신).'},
 holyShield:{name:'홀리 쉴드',icon:'paladin/shield-icon',min:35,max:15,type:'active',mp:45,cd:14,desc:r=>'성스러운 방패로 돌진해 공격력 '+paladinPercent('holyShield',r)+'% 피해. 이후 10초간 매초 최대 체력의 5% 회복. 초과 회복량은 최대 체력의 15%까지 보호막으로 전환된다.'},
 bladeRhythm:{name:'검무의 리듬',icon:'blade-dancer/rhythm-icon',min:30,max:15,type:'passive',desc:r=>'기본공격 적중 또는 스킬 사용 시 공격력 +1% (최대 '+bladePercent('bladeRhythm',r)+'중첩). 5초간 유지되며 적중 또는 사용 시 지속시간 갱신. 마스터 시 공격력 +10%.'},
 hundredFlash:{name:'백섬검무',icon:'blade-dancer/hundred-icon',min:50,max:1,type:'active',freeSP:true,mp:250,cd:60,desc:()=>'전방의 고정 지점을 중심으로 10초간 16방위 일섬 100회. 타격당 공격력 '+hundredStrikePercent+'%, 0.45초 후 검흔 동시 폭발 '+hundredBurstPercent+'%.'},
 moonGlaive:{name:'월륜비검',icon:'blade-dancer/glaive-icon',min:30,max:15,type:'active',mp:100,cd:12,desc:r=>'대형 블레이드를 던져 5초간 0.25초마다 공격력 '+bladePercent('moonGlaive',r)+'% 피해를 준다. 재입력 시 즉시 분열. 본체는 돌아오며 공격하고 추적 칼날 4개는 적중당 '+bladePercent('glaiveShard',r)+'%로 각각 3회 타격한다.'},
 bladeStep:{name:'칼끝걸음',icon:'blade-dancer/step-icon',min:30,max:15,type:'active',mp:80,cd:10,desc:r=>'최대 '+bladePercent('stepTargets',r)+'마리를 연속으로 스쳐 검흔을 남긴다. 쌍검을 돌리고 멈추면 모든 검흔이 동시에 폭발해 공격력 '+bladePercent('bladeStep',r)+'% 피해. 최대 대상 수에서 부족한 1마리마다 각 대상의 폭발 피해가 '+bladePercent('stepMissing',r)+'%씩 증가한다.'},
 bladeRing:{name:'선풍검무',icon:'blade-dancer/ring-icon',min:30,max:15,type:'active',mp:50,cd:12,desc:r=>'이동하면서 5초간 주변을 벤다. 0.1초마다 공격력 '+bladePercent('bladeRing',r)+'% 피해.'},
 spiralDash:{name:'스파이럴 대쉬',icon:'blade-dancer/spiral-icon',min:30,max:15,type:'active',mp:15,cd:0,desc:r=>'입력한 방향으로 회전 돌진해 공격력 '+bladePercent('spiralDash',r)+'% 피해. 최대 3회 충전, '+spiralRechargeSeconds(r)+'초마다 1회 회복.'},
 bladeFlurry:{name:'섬광 연참',icon:'blade-dancer/flurry-icon',min:30,max:17,type:'active',mp:20,cd:2,desc:r=>'쌍검으로 전방을 1초간 6회 벤다. 타격당 공격력 '+bladePercent('bladeFlurry',r)+'%.'},
 foxGather:{name:'집합',icon:'yokai/skills/foxGather',min:30,max:1,mp:0,cd:1,freeSP:true,type:'active',desc:r=>'전직 시 자동 습득 · 소환수를 바라보는 방향 바로 앞으로 불러옵니다.'},
 foxSummon:{name:'구미호 소환',icon:'yokai/skills/foxSummon',min:30,max:15,mp:0,cd:2,upkeep:10,type:'active',desc:r=>'기본 '+yokaiPct('foxSummon',80,150,1,r)+'% · Lv.1 여우불 타격당 '+yokaiPct('foxSummon',100,200,1,r)+'% · Lv.6 칼날 꼬리 날당 '+yokaiPct('foxSummon',150,250,6,r)+'% · Lv.11 구미옥 폭발 '+yokaiPct('foxSummon',200,300,11,r)+'% 후 여우불 각 '+yokaiPct('foxSummon',80,150,11,r)+'% · 다시 누르면 해제'},
 yokaiBond:{name:'백귀의 유대',icon:'yokai/skills/yokaiBond',min:32,max:12,mp:0,cd:0,type:'passive',desc:r=>'소환수 한 마리당 공격력 +'+yokaiPct('yokaiBond',3,10,1,r)+'% · 마스터 시 추가 공격력 +10%, 최대 MP +500'},
 kamaitachi:{name:'가마이타치',icon:'yokai/skills/kamaitachi',min:34,max:10,mp:30,cd:9,type:'active',desc:r=>'낫족제비 세 마리가 각각 0.8초마다 다섯 번 벱니다. 타격당 '+yokaiPct('kamaitachi',50,150,1,r)+'%'},
 goblinSummon:{name:'도깨비 소환',icon:'yokai/skills/goblinSummon',min:36,max:15,mp:0,cd:2,upkeep:20,type:'active',desc:r=>'기본 '+yokaiPct('goblinSummon',100,200,1,r)+'% · Lv.1 삼연격 1~2타 각 '+yokaiPct('goblinSummon',120,250,1,r)+'%, 마지막 '+yokaiPct('goblinSummon',150,300,1,r)+'% · Lv.6 분신 돌진 타격당 '+yokaiPct('goblinSummon',200,400,6,r)+'% · Lv.11 거대 방망이 '+yokaiPct('goblinSummon',250,500,11,r)+'% · 다시 누르면 해제'},
 inkScroll:{name:'먹귀신',icon:'yokai/skills/inkScroll',min:39,max:10,mp:50,cd:10,type:'active',desc:r=>'최대 세 마리에게 8초간 매초 '+yokaiPct('inkScroll',50,150,1,r)+'% 피해를 줍니다. 처치하면 가까운 적에게 옮겨갑니다.'},
 crowSummon:{name:'벼락치 소환',icon:'yokai/skills/crowSummon',min:42,max:15,mp:0,cd:2,upkeep:30,type:'active',desc:r=>'깃털당 '+yokaiPct('crowSummon',80,120,1,r)+'% · 감전 2초간 매초 '+yokaiPct('crowSummon',30,80,1,r)+'% · Lv.1 낙뢰 '+yokaiPct('crowSummon',150,300,1,r)+'% · Lv.6 뇌조선풍 번개당 '+yokaiPct('crowSummon',120,250,6,r)+'% · Lv.11 비뢰육섬 깃털 '+yokaiPct('crowSummon',200,350,11,r)+'%, 번개 '+yokaiPct('crowSummon',50,100,11,r)+'% · 다시 누르면 해제'},
 samgwi:{name:'삼귀합격',icon:'yokai/skills/samgwi',min:46,max:15,mp:150,cd:24,type:'active',desc:r=>'세 소환수 필요 · 구미호 '+yokaiPct('samgwi',300,450,1,r)+'% → 도깨비 '+yokaiPct('samgwi',400,550,1,r)+'% → 벼락치 '+yokaiPct('samgwi',500,650,1,r)+'% · 착지 후 재입력 또는 자동 폭발 300%'},
 nightParade:{name:'백귀야행',icon:'yokai/skills/nightParade',min:50,max:1,mp:250,cd:75,freeSP:true,type:'active',desc:r=>'SP 소모 없이 습득 · 귀문에서 요괴들이 달려 나와 최대 12마리를 0.3초마다 150%로 타격한 뒤 귀신 손으로 1800% 피해를 줍니다.'},
 doubleAttack:{name:'더블 어택',min:10,max:5,mp:12,cd:1.1,type:'active',desc:r=>'적을 2회 베기 · 각 타격 공격력 '+Math.round((.7+.14*r)*100)+'%'},
 vitality:{name:'HP 증가',min:12,max:4,mp:0,type:'passive',desc:r=>'최대 HP +'+r*30+' · 투자 즉시 적용'},
 megaSlash:{name:'메가 슬래쉬',min:16,max:4,mp:24,cd:3,type:'active',desc:r=>'0.5초 준비 후 전방 광역 베기 · 공격력 '+Math.round((2+.4*r)*100)+'%'},
 ironGuard:{name:'아이언 가드',min:20,max:4,mp:18,cd:12,type:'active',desc:r=>(4+r)+'초간 받는 피해 '+r*12+'% 감소'},
 earthQuake:{name:'쌍월참',icon:'twinMoon',min:25,max:4,mp:35,cd:7,type:'active',desc:r=>'주변의 적을 두 번 베기 · 타격당 공격력 '+(200+r*50)+'% · 마지막 타격 '+(1+r*.25)+'초 기절'},
 twinShot:{name:'더블 샷',min:10,max:5,mp:12,cd:1.2,type:'active',desc:r=>'화살 2발 연사 · 각 발 공격력 '+Math.round((.65+.12*r)*100)+'%'},
 keenEye:{name:'샤프 아이즈',min:12,max:4,mp:14,cd:16,type:'active',desc:r=>(8+r)+'초 동안 모든 공격 피해 +'+r*8+'%'},
 piercingShot:{name:'피어싱 샷',min:16,max:4,mp:24,cd:3,type:'active',desc:r=>'최대 3마리 관통 · 공격력 '+Math.round((1.3+.3*r)*100)+'%'},
 windStep:{name:'백스텝',min:20,max:4,mp:18,cd:10,type:'active',desc:r=>'뒤로 '+(150+r*25)+'만큼 도약 · '+(.4+r*.15).toFixed(2)+'초 무적'},
 arrowRain:{name:'애로우 레인',min:25,max:4,mp:35,cd:7,type:'active',desc:r=>'주변 적 최대 3마리의 머리 위로 낙하 · 2회 타격 · 타격당 공격력 '+Math.round((.9+.18*r)*50)+'%'},
 magicBolt:{name:'매직 볼트',min:10,max:5,mp:12,cd:1.1,type:'active',desc:r=>'가장 가까운 적 1마리 추적 · 사거리 맵 너비의 절반 · 공격력 '+Math.round((1.35+.25*r)*100)+'%'},
 wisdom:{name:'마력 증폭',min:12,max:4,mp:0,type:'passive',desc:r=>'최대 MP +'+Math.round(r*25)+' · 주문력 +'+Math.round(r*4)},
 fireball:{name:'파이어볼',min:16,max:4,mp:24,cd:3,type:'active',desc:r=>'명중 시 주변 폭발 · 3초 화상 · 공격력 '+Math.round((1.5+.3*r)*100)+'%'},
 frostNova:{name:'얼음 방패',min:20,max:4,mp:22,cd:5,type:'active',desc:r=>(5+r)+'초간 피해 흡수 · 재사용, 파괴 또는 만료 시 얼음 파편 폭발'},
 meteor:{name:'메테오',min:25,max:4,mp:40,cd:8,type:'active',desc:r=>'0.5초 뒤 광역 운석 · 충돌 지면 3초 점화 · 3초 화상 · 공격력 '+Math.round((3+.6*r)*100)+'%'}
};
const waterAdvanced=['waterWhirlpool','waterSeventh','waterBasin','slayerPride','waterRan','waterFlux','hinokamiEnbu'];
function waterPercent(id,r,low,high){
 const max=JOB_SKILLS[id].max;
 return Math.round(low+(high-low)*(Math.min(max,Math.max(1,r||1))-1)/(max-1));
}
function waterFluxDamage(r,i){
 if(i===9)return waterPercent('waterFlux',r,500,750);
 return waterPercent('waterFlux',r,50,150)+i*waterPercent('waterFlux',r,30,80);
}
function waterBasinDamage(r,phase){
 const base={slam:150,eruption:250,wave:200}[phase];
 return waterPercent('waterBasin',r,base,base+150);
}
function waterSpent(){
 return waterAdvanced.reduce((sum,id)=>sum+(JOB_SKILLS[id].freeSP?0:Math.max(0,(p.jobSkills?.[id]||0)-(id==='waterWhirlpool'?1:0))),0);
}
JOB_SKILLS.slayerPride={name:'귀살대의 긍지',min:30,max:5,type:'passive',desc:r=>'공격력 +'+(2*r)+'% · 스킬 시전당 1스택 · 시전 시 10초 갱신 · 만료 시 0스택 · 10스택에서 공격력 +20% ('+(p.prideStacks||0)+'/10) · 마스터 시 최대 MP +300'};
JOB_SKILLS.waterRan={name:'수류 물보라·란',min:30,max:5,type:'passive',desc:r=>'공격·스킬 시전 후 3초간 이동속도 +'+(r*3)+'% 및 발보라 · 굽이춤 최대 6마리, 마지막 추가타'};
JOB_SKILLS.hinokamiEnbu={name:'히노카미 카구라 · 원무',min:40,max:1,freeSP:true,type:'active',mp:60,cd:75,desc:()=>'SP 없이 습득 · 뒤로 도약해 검의 물을 불로 바꾸며 급강하. 최대 12마리에게 0.5초 동안 300% × 8타 (총 2400%).'};
JOB_SKILLS.waterFlux={name:'생생유전',min:30,max:21,type:'active',mp:100,cd:18,desc:r=>'물의 호흡 제10형 · 연속 도약 10회 · 첫 타격 '+waterFluxDamage(r,0)+'%, 9타까지 타격마다 +'+waterPercent('waterFlux',r,30,80)+'%p, 마지막 수룡 일섬 '+waterFluxDamage(r,9)+'% · 시전 중 피해 면역'};
JOB_SKILLS.waterBasin={name:'용소',min:30,max:20,type:'active',mp:50,cd:7,desc:r=>'물의 호흡 제8형 · 강타 '+waterBasinDamage(r,'slam')+'%, 물기둥 '+waterBasinDamage(r,'eruption')+'%, 좌우 파도 '+waterBasinDamage(r,'wave')+'% · 대상당 단계별 1회'};
JOB_SKILLS.waterSeventh={name:'물방울 파문 찌르기',min:30,max:20,type:'active',mp:40,cd:6,desc:r=>'물의 호흡 제7형 · 1.5초 동안 검기 20발 발사 · 검기당 공격력 '+waterPercent('waterSeventh',r,50,100)+'%'};
JOB_SKILLS.waterWhirlpool={name:'비틀린 소용돌이',min:30,max:21,type:'active',mp:25,cd:6,desc:r=>'물의 호흡 제6형 · 몸을 감싸던 회오리를 전방으로 발사 · 타격당 공격력 '+waterPercent('waterWhirlpool',r,150,350)+'%, 대상당 최대 4회'};
Object.assign(JOB_SKILLS,{waterSurface:{name:'수면 베기',min:10,max:5,type:'active',mp:12,cd:1.5,desc:r=>'전방 최대 2마리를 각각 2회 베기'+' · 타격당 공격력 '+Math.round(waterMultiplier('waterSurface',r)*100)+'%'},waterWheel:{name:'물방아',min:12,max:4,type:'active',mp:16,cd:3,desc:r=>'앞으로 도약하며 주변을 3회 베기'+' · 타격당 공격력 '+Math.round(wheelHitMultiplier(r)*100)+'%'},waterDance:{name:'굽이춤',min:16,max:4,type:'active',mp:22,cd:4,desc:r=>'가까운 적에게 순보하며 3회 베기 · 한 적에게는 좌우 교차'+' · 타격당 공격력 '+Math.round(waterMultiplier('waterDance',r)*100)+'%'},waterTide:{name:'들이찬 파도',min:20,max:4,type:'active',mp:28,cd:5,desc:r=>'짧게 돌진해 발도하고 화면 절반을 휩쓰는 파도로 4회 타격'+' · 타격당 공격력 '+Math.round(waterMultiplier('waterTide',r)*100)+'%'},waterRain:{name:'가뭄의 단비',min:25,max:4,type:'active',mp:35,cd:7,desc:r=>'화면 안에서 현재 체력이 가장 높은 적에게 순간이동 · 검이 지나가는 경로 위아래의 적을 최대 5마리까지 멈추고 착지 후 1회 타격'+' · 타격당 공격력 '+Math.round(waterMultiplier('waterRain',r)*100)+'%'}});
for(const id of [...JOBS.water.skills,...waterAdvanced])JOB_SKILLS[id].icon='water/skills/'+id;
Object.assign(JOB_SKILLS,{
 broomFlight:{name:'빗자루 타기',icon:'scholar/flight-icon',min:30,max:1,freeSP:true,mp:0,cd:.4,type:'active',desc:()=>'빗자루를 타고 상하좌우로 비행합니다. 다시 사용하면 내려옵니다.'},
 lastWish:{name:'마지막 별의 소원',icon:'scholar/wish-icon',min:50,max:1,mp:250,cd:60,type:'active',freeSP:true,desc:r=>'유성우가 0.5초마다 공격력 300%로 6회 타격합니다. 보스를 우선해 내려오는 소원별의 마지막 폭발은 공격력 1800%.'},
 starWhale:{name:'별고래 도약',icon:'scholar/whale-icon',min:48,max:15,mp:150,cd:16,type:'active',desc:r=>'별고래가 수면으로 돌아올 때 범위 안의 적을 3회 타격 · 타격당 공격력 '+scholarPercent("starWhale",r)+'%'},
 scholarFairy:{name:'별빛 요정 소환',icon:'scholar/fairy-icon',min:45,max:15,mp:0,cd:0,type:'active',desc:r=>'온오프 스킬 · 3초마다 배운 공격 마법을 무작위로 시전합니다. 해당 마법 MP의 '+scholarPercent("scholarFairy",r)+'% 소모 · 크기·범위·피해 70% · 보스 우선 · 꼬리별 별도 수집'},
 meteorChalk:{name:'유성 분필',icon:'scholar/meteor-chalk-fx-icon',min:33,max:20,mp:50,cd:12,type:'active',desc:r=>'빗자루에 탑승해 3초간 이동 경로를 그립니다. 10초간 1초마다 연쇄 폭발 · 공격력 '+scholarPercent("meteorChalk",r)+'%'},
 giantStar:{name:'샤이닝 스타',icon:'scholar/giant-fx-icon',min:40,max:20,mp:80,cd:10,type:'active',desc:r=>'S자로 날아가며 0.2초마다 공격력 '+scholarPercent("giantStar",r)+'% 피해 · 0.5초마다 보스 우선 추적 유성별 3개, 각각 '+scholarPercent("giantMeteor",r)+'%'},
 tailStar:{name:'꼬리별',icon:'scholar/tailstar-icon',min:35,max:5,type:'passive',desc:r=>'연결한 적 수보다 하나 적은 꼬리별을 최대 '+r+'개 모읍니다. 기본 공격 시 보스 우선 추적 · 별마다 기본 별탄 피해의 '+scholarPercent("tailStar",r)+'%. 마스터 시 5개 자동 발사, 최대 MP +500, 공격력 +10%.'},
 constellation:{name:'별자리 잇기',icon:'scholar/constellation-icon',min:30,max:17,mp:35,cd:3,type:'active',desc:r=>'주변 적 3마리부터 0.4초마다 한 마리씩 최대 '+scholarTargetCap(r)+'마리 연결 · 공격력 '+scholarPercent("constellation",r)+'%'},
 druidLinkBeam:{name:'태양꽃 광선',icon:'druid/skill-icons/druidLinkBeam',min:30,max:17,mp:25,cd:5,type:'active',desc:r=>'전방에 거대한 노란 꽃 소환 · 서로 다른 적을 우선하는 광선 3발 연사 · 첫 적 관통 후 두 번째 적에 닿으면 둘을 3초간 연결 · 각 적중 공격력 '+druidPercent('druidLinkBeam',r)+'% · 연결된 두 적에게 0.4초마다 각각 '+druidPercent('druidLinkTick',r)+'% 지속 피해 · 시전 중 이동 불가'},
 druidGarden:{name:'생명의 정원',icon:'druid/skill-icons/druidGarden',min:32,max:15,type:'passive',desc:r=>'5초마다 씨앗 '+druidGardenSeedCount(r)+'개 · 씨앗과 꽃 최대 '+druidGardenCapacity(r)+'개 · 최대 MP +'+druidGardenMP(r)+' · 처치한 몬스터의 비료를 주변 600 범위에서 자동 흡수해 개화 · 꽃은 15초 동안 주변 720 범위의 적에게 1초마다 공격력 '+druidPercent('druidGarden',r)+'% 광선 · 보스 전투 중 5초마다 비료 3개 추가 · 비료 15초 유지 · 맵 이동 시 정원 초기화'},
 druidThorn:{name:'가시 식물 소환',icon:'druid/skill-icons/druidThorn',min:35,max:15,mp:50,cd:6,type:'active',desc:r=>'20초간 가시 식물 소환 · 최대 3개 · 2초마다 한 적에게 가시 3연발 · 가시당 공격력 '+druidPercent('druidThorn',r)+'%'},
 druidBond:{name:'숲의 유대',icon:'druid/skill-icons/druidBond',min:38,max:15,type:'passive',desc:r=>'소환수 피해 +'+druidBondPercent(r)+'% · 최대 체력 +'+druidBondHP(r)+' · 꽃 소멸 1초 뒤 이슬로 최대 체력의 '+druidBondHealPercent(r)+'% 회복 · 초과 회복은 최대 체력 20%까지 보호막 전환 · 마스터 시 캐릭터 공격력 +10%'},
 druidRafflesia:{name:'라플레시아 독무',icon:'druid/skill-icons/druidRafflesia',min:40,max:15,mp:80,cd:15,type:'active',desc:r=>'15초간 꽃 소환 · 1.5초마다 주변에 공격력 '+druidPercent('druidRafflesia',r)+'% 피해 및 독 1중첩 · 10초 동안 0.5초마다 분사 피해의 20% × 중첩 수(최대 5) · 재적중 시 지속시간 갱신'},
 druidRain:{name:'성장의 단비',icon:'druid/skill-icons/druidRain',min:44,max:10,mp:120,cd:18,type:'active',desc:r=>'6초 동안 정원 꽃·가시·독무의 공격 간격 30% 감소 · 태양꽃과 비가 올 때 시전한 선플라워 피해 +30% · 랭크마다 재사용 대기시간 1초 감소'},
 druidSun:{name:'선플라워',icon:'druid/skill-icons/druidSun',min:48,max:5,mp:150,cd:25,type:'active',desc:r=>'거대한 해바라기가 5초간 0.5초마다 공격력 '+druidPercent('druidSun',r)+'% 광선 피해 · 마지막 폭발 850% · 단비가 내릴 때 시전하면 폭발까지 피해 +30%'},
 druidWorldTree:{name:'세계수 강림',icon:'druid/skill-icons/druidWorldTree',min:50,max:1,mp:250,cd:75,type:'active',questOnly:true,desc:()=>'Lv.50 새벽의 마중뜰 전직관 퀘스트 습득 · 전방에 세계수 10초 소환 · 뿌리 가시 1초마다 200% · 나무 위 꽃 폭탄 초당 6개, 폭발 150% · 거대 뿌리 350% × 8타 · 마지막 강타 2500%'},
 cardTempo:{name:'카드 템포',min:30,max:5,type:'passive',desc:r=>'기본공격 10회 시 공속 '+wildPercent("cardTempo",r)+'% · 10초 지속, 기본공격 시 갱신 · 기본공격 2장 '+(12*r)+'% / 3장 '+(2*r)+'% · 마스터 시 공격력 +10%'},
 hiddenHand:{name:'히든 패',min:30,max:11,type:'passive',desc:r=>'5스택 이상인 적에 스택 부여 시 '+hiddenChance(r)+'% 확률로 카드가 튕겨 공격력 '+wildPercent("hiddenHand",r)+'% 피해 및 1스택 · 스냅으로 소모한 스택의 절반(내림)을 무작위 다른 적에게 이전 · 혼자 남으면 자신에게 반환'},
 cardBarrage:{name:'52연사',min:50,max:1,freeSP:true,mp:150,cd:60,type:'active',desc:r=>'SP 없이 습득 · 캐릭터 키 5배 반경 내 현재 HP가 가장 높은 적에게 5초간 연사 · 공격력 '+wildPercent("cardBarrage",r)+'% × 52타 · 적중마다 1스택 · 대상 처치 시 재조준'},
 deadHand:{name:'데드맨즈 핸드',min:30,max:11,mp:26,cd:10,type:'active',desc:r=>'최다 스택 적을 조준 · 동률은 현재 HP 우선 · 전 스택 소모, 스택당 공격력 '+wildPercent("deadHand",r)+'% · 생존 시 12스택 반환'},
 cardCyclone:{name:'포커 페스티벌',min:30,max:15,mp:24,cd:8,type:'active',desc:r=>'전방에 4초간 카드 회오리 생성 · 0.2초마다 범위 내 모든 적에게 공격력 '+wildPercent("cardCyclone",r)+'% 피해 및 1스택 · 0.4초마다 네 방향에서 임의의 적에게 카드 발사 (장당 공격력 '+wildPercent("cardCyclone",r)+'% 피해 및 1스택 · 히든 패 발동 가능)'},
 cardOrbit:{name:'카드 오빗',min:30,max:15,mp:50,cd:6,type:'active',desc:r=>'카드 10장 소환 · 0.3초마다 현재 HP가 높은 적 추격 · 재사용 시 남은 카드 일제 발사 · 적중 시 공격력 '+wildPercent("cardOrbit",r)+'% 및 2스택'},
 cardSpin:{name:'카드 스핀',min:30,max:16,mp:35,cd:4,type:'active',desc:r=>'전진하며 두 번 회전 · 회전마다 주변 최대 5마리를 한 번씩 타격 · 적중당 3스택 · 타격당 공격력 '+wildPercent("cardSpin",r)+'%'},
 cardSnap:{name:'카드 스냅',min:30,max:19,mp:20,cd:3,type:'active',desc:r=>'카드가 박힌 모든 몬스터의 스택을 소모 · 스택당 공격력 '+wildPercent("cardSnap",r)+'%'},
 qiDragon:{name:'기룡승천',icon:'fighter/dragon-icon',min:45,max:15,mp:150,cd:20,type:'active',desc:r=>'전방 최대 10마리 · 청룡 돌진 '+azurePercent(r,0)+'% × 6타 · 승천 '+azurePercent(r,1)+'% × 3타 · 폭발 '+azurePercent(r,2)+'%'},
 spiritBomb:{name:'원기옥',min:50,max:1,freeSP:true,mp:150,cd:60,type:'active',hits:8,maxTargets:10,palmPct:700,giantPct:500,desc:()=>'SP 없이 습득 · 양손 원기옥 각 700% × 2발 · 거대 원기옥 500% × 8타 · 각 최대 10마리'},
 energyPalm:{name:'에너지파',min:44,max:15,mp:70,cd:20,duration:10,type:'active',desc:r=>'10초간 공격속도 +'+qiPalmSpeed(r)+'% · 강화 기본공격 최대 3마리, '+qiPercent('energyPalm',r)+'% × 2타 · 재입력 시 3초간 0.2초마다 최대 5마리에 '+qiPercent('energyPalm',r,true)+'%'},
 qiVortex:{name:'흑류기공',min:38,max:12,mp:50,cd:15,type:'active',hits:8,desc:r=>'최대 사거리 또는 비행 중 재입력 시 흡입 (보스 제외) · 폭발 시 공격력 '+qiPercent('qiVortex',r)+'% × 8타'},
 qiCycle:{name:'기맥순환',min:40,max:10,type:'passive',desc:r=>'기본공격 3회 명중 시 MP '+qiCycleRecovery(r)+' 회복 · 최대 MP +'+qiCycleMaxMP(r)+' · 공격 동작당 1회 적립'},
 innerQi:{name:'내면의 기',min:35,max:10,type:'passive',desc:r=>'최대 HP +'+innerQiHP(r)+' · 스킬 사용 시 1스택(최대 10) · 스택당 공격속도 +15%, 공격력 +5% · 맵 이동 또는 사망 시 초기화'},
 qiVolley:{name:'연환기탄',min:32,max:15,mp:35,cd:8,type:'active',desc:r=>'기탄 12발 동시 방출 · 주변 모든 방향의 적을 두 발씩 추적 · 대상 처치 시 재조준 · 기탄당 공격력 '+qiPercent('qiVolley',r)+'%'},
 qiWave:{name:'기공파',min:30,max:15,mp:20,cd:2,type:'active',desc:r=>'지상에서 양손으로 거대한 백색 기공파를 발사 · 최대 3마리 · 타격당 공격력 '+qiPercent('qiWave',r)+'% × 2타'},
 soulHarvest:{name:'영혼 수확',icon:'dark-knight/soul-icon',min:30,max:15,type:'passive',desc:r=>'처치 시 '+darkSkillPercent('soulHarvest',r)+'%로 영혼 드롭 · 1초 뒤 자동 흡수 시 최대 체력 3% 회복 (포효 충전 제외) · 영혼당 공격력 +1% (30초, 최대 20개) · 5개로 다음 다크나이트 공격 스킬 피해 +50% · 만렙 공격력 +10%'},
 abyssJudgment:{name:'심연의 심판',icon:'dark-knight/judgment-icon',min:50,max:1,mp:200,cd:60,type:'active',questOnly:true,desc:()=>'퀘스트 습득 · 데스나이트를 소환해 전방을 두 번 베고 지면을 강타 · 베기 각각 460%, 강타 1310%'},
 spectralCavalry:{name:'망령 기병대',icon:'dark-knight/cavalry-icon',min:45,max:15,mp:120,cd:16,type:'active',desc:r=>'기마병 3기가 전방으로 돌진 · 기마병마다 적 1회 관통 타격 · 기당 공격력 '+darkSkillPercent('spectralCavalry',r)+'%'},
 deathRoar:{name:'데스나이트의 포효',icon:'dark-knight/roar-icon',min:40,max:15,mp:150,cd:24,type:'active',desc:r=>'반경 405 안의 가까운 적 최대 6마리를 즉시, 0.2초, 0.4초에 타격 · 1타당 공격력 '+darkSkillPercent('deathRoar',r)+'% 피해 · 10초간 공격력 +'+darkSkillPercent('roarBuff',r)+'% · 영혼 20개 충전'},
 shadowBlade:{name:'그림자 칼날',icon:'dark-knight/shadow-blade-icon',min:35,max:15,mp:80,cd:8,type:'active',desc:r=>'주변 적의 발밑에서 검은 칼날이 솟아 공격력 '+darkSkillPercent('shadowBlade',r)+'% 피해 · 영혼 강화 시 피해 +50%'},
 abyssGrasp:{name:'심연의 손아귀',icon:'dark-knight/grasp-icon',min:33,max:15,mp:40,cd:7,type:'active',desc:r=>'전방 최대 5마리를 한곳으로 끌어당기며 0.3초마다 공격력 '+darkSkillPercent('abyssGrasp',r)+'% 피해 (2회) · 보스는 이동하지 않음'},
 seasonCrown:{name:'사계의 왕관',icon:'elemental-master/icon-crown',min:33,max:18,type:'passive',desc:r=>'원소 폭발로 속성 충전 · 보유 원소당 공격력 +'+crownPerElement(r)+'%, 4속성 완성 시 총 +'+crownFullBonus(r)+'% · 기본공격마다 왼쪽 원소 1개 소모, 최대 4갈래 공격 및 상태 부여 · 갈래당 '+elementalPercent('seasonCrown',r)+'% · 4속성 완성: 10초간 회전 마법진 기본공격, 종료 시 충전 초기화 · 마스터 시 최대 MP +500'},
 elementBurst:{name:'원소 폭발',icon:'elemental-master/icon-fire',min:30,max:1,freeSP:true,mp:20,cd:1.5,type:'active',desc:()=>'2차 전직 시 기본 습득. 전방의 넓은 범위에서 적마다 걸린 원소 상태를 모두 폭발 · 원소 하나당 공격력 '+elementBurstPercent+'% · 원소 상태가 없는 적은 제외'},
 glacierRain:{name:'블리자드',icon:'elemental-master/icon-glacier',min:37,max:18,mp:80,cd:10,type:'active',desc:r=>'화면 안 최대 10마리에게 얼음 폭우 · 얼음 덩어리마다 공격력 '+elementalPercent('glacierRain',r)+'%로 개별 타격 · 4초 얼음 상태와 감속'},
 lightningJudgment:{name:'저지먼트 썬더',icon:'elemental-master/icon-lightning-judgment',min:47,max:18,mp:120,cd:14,type:'active',desc:r=>'화면 안 최대 8마리의 머리 위 마법진에서 낙뢰 · 공격력 '+elementalPercent('lightningJudgment',r)+'% 피해 · 4초 감전 원소 상태 · 시전 중 이동 불가'},
 elementalVortex:{name:'원소의 용오름',icon:'elemental-master/icon-vortex',min:50,max:1,freeSP:true,mp:150,cd:60,type:'active',desc:()=>'Lv.50 무료 습득 · 캐릭터 바로 앞을 중심으로 거대한 십자 마법진을 펼쳐 최대 12마리에게 '+vortexRisePercent+'% × 7타 후 구체 낙하 '+vortexSlamPercent+'% · 불·얼음·돌·감전 모두 부여 · 시전 중 이동 불가'},
 earthBarrage:{name:'대지 포화',icon:'elemental-master/icon-earth-barrage',min:42,max:18,mp:100,cd:12,type:'active',desc:r=>'등 뒤의 회전 마법진에서 전방으로 바위 연사 · 최대 6마리에게 8회까지 타격 · 타격당 공격력 '+elementalPercent('earthBarrage',r)+'% · 4초 돌 상태 · 시전 중 이동 불가'},
 emberBloom:{name:'익스플로젼',icon:'elemental-master/icon-bloom',min:30,max:20,mp:50,cd:7,type:'active',desc:r=>'전방 폭발 범위의 모든 적에게 '+elementalPercent('emberBloom',r)+'% 피해와 3초 점화. 주변 적을 자동 추적하는 파이어볼 8발을 발사 · 발당 '+elementalPercent('emberSeeker',r)+'% 피해와 3초 점화. 대상이 적으면 여러 발이 같은 적을 추적.'},
 crossfire:{name:'흑염십자참',icon:'dark-knight/crossfire-icon',min:30,max:17,mp:25,cd:3,type:'active',desc:r=>'전방으로 불타는 X자 검기를 날려 관통 · 공격력 '+darkSkillPercent('crossfire',r)+'%'},
 deadBolt:{name:'데드 볼트',min:30,max:16,mp:20,cd:2,type:'active',desc:r=>'철주먹 직격 '+breakerPct('deadBolt',r,100,150)+'% 후 전방 폭발 '+breakerPct('deadBolt',r,200,350)+'%'},
 pistonDrive:{name:'피스톤 드라이브',min:30,max:11,type:'passive',desc:r=>'기본공격·스킬 사용 시 공격력 +1% (최대 '+(9+r)+'중첩). 10초 유지, 사용 시 갱신. 만렙 시 공격력 +10% 및 최대 HP +300.'},
 ironGrab:{name:'아이언 그랩',min:30,max:11,mp:30,cd:4,type:'active',desc:r=>'와이어 주먹 '+(90+10*r)+'%. 적을 끌어오며, 비행 중 재사용하면 적에게 이동. 보스에게는 자동 이동.'},
 groundUpper:{name:'그라운드 어퍼컷',min:30,max:11,mp:40,cd:6,type:'active',desc:r=>'전방 돌진 후 지면 긁기 '+(45+5*r)+'% × 3회, 어퍼컷 '+(335+15*r)+'% (최대 5명). 아이언 그랩 이동 직후 같은 적에게 연계.'},
 homingMissile:{name:'호밍 미사일',min:30,max:16,mp:80,cd:9,type:'active',desc:r=>'0.1초마다 3발씩 총 36발 발사. 보스 우선 유도 · 발당 '+(48+2*r)+'% 폭발 (최대 3명).'},
 impactLoad:{name:'격발 장전',min:30,max:5,mp:50,cd:0,type:'active',desc:r=>'공격 적중 시 철갑탄 +1 (최대 10). 10발을 장전해 다음 폭발 대상 하나에 0.2초마다 350% × 3회. 최대 HP +'+(4*r)+'%.'},
 redline:{name:'레드라인',min:40,max:11,mp:120,cd:12,type:'active',desc:r=>'대못 1개·2개에서 재입력 시 합계 '+(190+10*r)+'%·'+(306+14*r)+'%. 세 번째 대못 타이밍에 전방 '+(430+20*r)+'% + 지면 '+(85+15*r)+'% (최대 8명, 총 3타). 늦으면 일반 정권 자동 발사.'},
 twinImpact:{name:'트윈 임팩트',min:45,max:11,mp:150,cd:30,type:'active',desc:r=>'폭발 펀치 4회, 회당 '+(240+10*r)+'% × 2타 (최대 5명). 와이어 철주먹 마무리 폭발 합계 600% (최대 12명, 8타).'},
 zeroImpact:{name:'제로 임팩트',min:50,max:1,freeSP:true,mp:250,cd:60,type:'active',desc:()=>'SP 없이 습득 · 시전 중 무적 · 전방 최대 12명에게 공간 파쇄 1000% 후 연쇄 폭발 500% × 6타'},
 fistChain:{name:'연환권',min:10,max:5,mp:14,cd:1.5,type:'active',desc:r=>'전방 적 1마리에게 주먹 5연타 · 타격당 공격력 '+(29+7*r)+'%'},
 solidBody:{name:'굳건한 신체',min:12,max:4,mp:0,type:'passive',desc:r=>'공격력 +'+r*3+' · 민첩 +'+r*3+' (기본 공격 속도 증가)'},
 galeKick:{name:'질풍각',min:16,max:4,mp:22,cd:3,type:'active',desc:r=>'전방으로 도약하며 최대 3마리에게 회전 발차기 2회 · 타격당 공격력 '+(76+16*r)+'%'},
 flashStep:{name:'순보',min:20,max:4,mp:22,cd:4,type:'active',desc:r=>'가장 가까운 적 1마리에게 돌진 · 높이 차이 최대 280 · 공격력 '+(170+34*r)+'%'},
 skybreaker:{name:'천붕권',min:25,max:4,mp:36,cd:7,type:'active',desc:r=>'도약 후 전방 지면 강타 · 공격력 '+(410+72*r)+'%'}
});
let jobCooldowns={},jobEvents=[],jobFX=[],energyPalmTime=0,guardTime=0,selectedJob=null,skillTab='adventurer';
const qiMasteryLevel=60;
function qiScale(id,rank,lo,hi){
 const max=JOB_SKILLS[id].max;
 return rank>0?Math.round(lo+(hi-lo)*(Math.min(rank,max)-1)/(max-1)):0;
}
const qiCycleRecovery=rank=>qiScale('qiCycle',rank,20,50);
const qiPalmSpeed=rank=>qiScale('energyPalm',rank,15,30);
const innerQiHP=rank=>30*rank;
let innerQiStacks=0;
function gainInnerQi(){
 if(innerQiRank()&&p.hp>0)innerQiStacks=Math.min(10,innerQiStacks+1);
}
function activeInnerQi(){return innerQiRank()?innerQiStacks:0;}
function qiSpeedMultiplier(){
 if(!isQiMaster())return 1;
 return 1+(activeInnerQi()*15+(energyPalmTime>0?qiPalmSpeed(p.jobSkills.energyPalm):0))/100;
}
const qiCycleMaxMP=rank=>30*rank;
const qiMasterSkills=['qiWave','qiVolley','innerQi','qiVortex','qiCycle','energyPalm','qiDragon','spiritBomb'];
const wildRanges={
 cardSnap:[30,120],cardSpin:[50,150],cardOrbit:[50,100],cardTempo:[100,200],
 cardCyclone:[50,100],hiddenHand:[50,80],deadHand:[50,80]
};
function wildPercent(id,rank){
 if(id==='cardBarrage')return 120;
 return qiScale(id,rank,...wildRanges[id]);
}
const hiddenChance=rank=>qiScale('hiddenHand',rank,30,60);
function wildcardPaid(id){
 if(JOB_SKILLS[id].freeSP)return 0;
 return Math.max(0,(p.jobSkills[id]||0)-(id==='cardSnap'?1:0));
}
function normalizeWildcardRanks(){
 // Preserve purchased ranks and refund previously paid ultimate ranks via the derived balance.
 let left=darkKnightBudget();
 for(const id of wildcardSkills){
  if(JOB_SKILLS[id].freeSP)continue;
  const paid=Math.min(left,wildcardPaid(id));
  p.jobSkills[id]=paid+(id==='cardSnap'?1:0);
  left-=paid;
 }
}
const wildcardSkills=['cardSnap','cardSpin','cardOrbit','cardTempo','cardCyclone','hiddenHand','deadHand','cardBarrage'];
const breakerSkills=['deadBolt','pistonDrive','ironGrab','groundUpper','homingMissile','impactLoad','redline','twinImpact','zeroImpact'];
const elementalCasts=['elementBurst','emberBloom','glacierRain','earthBarrage','lightningJudgment','elementalVortex'];
const elementalPaidSkills=['emberBloom','seasonCrown','glacierRain','earthBarrage','lightningJudgment'];
const elementalSkills=['elementBurst',...elementalPaidSkills,'elementalVortex'];
const elementalSkillRanges={emberBloom:[200,350],emberSeeker:[200,300],glacierRain:[300,450],earthBarrage:[50,150],lightningJudgment:[400,650],seasonCrown:[100,250]};
const elementBurstPercent=250,vortexRisePercent=350,vortexSlamPercent=2000;
function elementalRankFraction(id,rank){return Math.max(0,Math.min(1,((Number(rank)||1)-1)/(JOB_SKILLS[id].max-1)));}
function elementalPercent(id,rank){
 const [lo,hi]=elementalSkillRanges[id];
 return Math.round(lo+(hi-lo)*elementalRankFraction(id==='emberSeeker'?'emberBloom':id,rank));
}
function crownPerElement(rank){return Math.round((1+4*elementalRankFraction('seasonCrown',rank))*10)/10;}
function crownFullBonus(rank){return Math.round((5+15*elementalRankFraction('seasonCrown',rank))*10)/10;}
function seasonCrownAttackBonus(rank=seasonCrownRank(),count=rank?seasonCrownElements().length:0){
 if(!rank)return 0;
 return count>=4?crownFullBonus(rank):Math.round(Math.max(0,count)*crownPerElement(rank)*10)/10;
}
function seasonCrownMP(){return seasonCrownRank()===JOB_SKILLS.seasonCrown.max?500:0;}
function elementalSpent(){return elementalPaidSkills.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills?.[id]||0)-(id==='emberBloom'?1:0)),0);}
function initElementalRanks(){
 p.jobSkills.elementBurst=1;
 let available=darkKnightBudget();
 for(const id of elementalPaidSkills){
  const free=id==='emberBloom'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
  p.jobSkills[id]=free+paid;available-=paid;
 }
}
const scholarPaid=['constellation','meteorChalk','tailStar','giantStar','scholarFairy','starWhale'];
const scholarRanges={constellation:[150,300],meteorChalk:[200,400],tailStar:[50,150],giantStar:[100,250],giantMeteor:[200,400],scholarFairy:[100,70],starWhale:[300,500]};
function scholarFraction(id,r=p.jobSkills?.[id]){
 const max=JOB_SKILLS[id].max;
 return (Math.min(max,Math.max(1,r||1))-1)/(max-1);
}
function scholarPercent(id,r){
 const [lo,hi]=scholarRanges[id];
 return Math.round(lo+(hi-lo)*scholarFraction(id==='giantMeteor'?'giantStar':id,r));
}
function scholarTargetCap(r){return 5+Math.floor(3*scholarFraction('constellation',r));}
function tailMastered(){return isScholar()&&p.jobSkills?.tailStar===JOB_SKILLS.tailStar.max;}
function initScholarRanks(){
 p.jobSkills.broomFlight=1;
 let left=darkKnightBudget();
 for(const id of scholarPaid){
  const free=id==='constellation'?1:0;
  const paid=Math.min(left,Math.max(0,(p.jobSkills[id]||0)-free));
  p.jobSkills[id]=paid+free;left-=paid;
 }
}
const scholarSkills=['broomFlight',...scholarPaid,'lastWish'];
const druidPaidSkills=['druidLinkBeam','druidGarden','druidThorn','druidBond','druidRafflesia','druidRain','druidSun'];
const druidSkills=[...druidPaidSkills,'druidWorldTree'];
const druidSkillRanges={druidLinkBeam:[100,200],druidLinkTick:[25,50],druidGarden:[80,150],druidThorn:[70,120],druidRafflesia:[100,200],druidSun:[85,150]};
function druidRankFraction(id,rank){const skill=id==='druidLinkTick'?'druidLinkBeam':id,max=JOB_SKILLS[skill].max;return Math.max(0,Math.min(1,((Number(rank)||1)-1)/(max-1)));}
function druidPercent(id,rank){const [first,last]=druidSkillRanges[id],fraction=druidRankFraction(id,rank);return Math.round(first+(last-first)*fraction);}
function druidGardenCapacity(rank){return rank?5+Math.floor(3*druidRankFraction('druidGarden',rank)+1e-8):0;}
function druidGardenSeedCount(rank){return Number(rank)>=JOB_SKILLS.druidGarden.max?2:1;}
function druidGardenMP(rank=p.jobSkills?.druidGarden||0){return Math.round(500*Math.max(0,Math.min(JOB_SKILLS.druidGarden.max,Number(rank)||0))/JOB_SKILLS.druidGarden.max);}
function druidBondPercent(rank=p.jobSkills?.druidBond||0){return Math.round(30*Math.max(0,Math.min(JOB_SKILLS.druidBond.max,Number(rank)||0))/JOB_SKILLS.druidBond.max);}
function druidBondHP(rank=p.jobSkills?.druidBond||0){return Math.round(500*Math.max(0,Math.min(JOB_SKILLS.druidBond.max,Number(rank)||0))/JOB_SKILLS.druidBond.max);}
function druidBondHealPercent(rank=p.jobSkills?.druidBond||0){return Math.round(1000*Math.max(0,Math.min(JOB_SKILLS.druidBond.max,Number(rank)||0))/JOB_SKILLS.druidBond.max)/100;}
function druidSpent(){return druidPaidSkills.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills?.[id]||0)-(id==='druidLinkBeam'?1:0)),0);}
function seasonCrownRank(){return isElementalMaster()?(p.jobSkills?.seasonCrown||0):0;}
const darkSkillRanges={"crossfire":[260,350],"soulHarvest":[30,80],"abyssGrasp":[150,250],"shadowBlade":[250,450],"deathRoar":[250,500],"spectralCavalry":[200,350],"roarBuff":[5,20]};
function darkSkillPercent(id,rank){
 const [first,last]=darkSkillRanges[id],max=id==='crossfire'?17:15;
 return Math.round(first+(last-first)*(Math.min(max,Math.max(1,rank))-1)/(max-1));
}
const darkKnightSkills=['crossfire','soulHarvest','abyssGrasp','shadowBlade','deathRoar','spectralCavalry','abyssJudgment'];
let soulTimers=[], soulDrops=[], roarBuffTime=0;
function soulRank(){return isDarkKnight()?(p.jobSkills?.soulHarvest||0):0;}
const darkCutScale=1.5;
const bladeRhythmDuration=5;
function spiralRechargeSeconds(rank=p.jobSkills?.spiralDash||1){return Math.round((5-2*bladeRankFraction('spiralDash',rank))*100)/100;}
function rhythmRank(){return isBladeDancer()?Math.max(0,Math.min(JOB_SKILLS.bladeRhythm.max,p.jobSkills?.bladeRhythm||0)):0;}
function rhythmMaxStacks(rank=rhythmRank()){return rank>0?bladePercent('bladeRhythm',rank):0;}
function rhythmStacks(){return Math.max(0,Math.min(rhythmMaxStacks(),p.bladeRhythmRemaining>0?p.bladeStacks||0:0));}
function gainBladeRhythm(){
 if(!rhythmRank())return;
 p.bladeStacks=Math.min(rhythmMaxStacks(),rhythmStacks()+1);
 p.bladeRhythmRemaining=bladeRhythmDuration;
}
function rhythmBonus(){const rank=rhythmRank();return rhythmStacks()+(rank===JOB_SKILLS.bladeRhythm.max?10:0);}
function spiralCharges(){return Math.max(0,Math.min(3,3-Math.ceil(Math.max(0,p.spiralDebt||0)-1e-8)));}
function tickBladeDancer(dt){
 if(!isBladeDancer()||p.hp<=0){p.bladeRhythmRemaining=0;p.bladeStacks=0;p.spiralDebt=0;return;}
 p.bladeRhythmRemaining=rhythmRank()?Math.max(0,(p.bladeRhythmRemaining||0)-dt):0;
 if(p.bladeRhythmRemaining<1e-8)p.bladeRhythmRemaining=0;
 p.bladeStacks=rhythmStacks();
 // Debt is measured in charges, not seconds, so investing SP cannot remove a charge.
 p.spiralDebt=Math.max(0,(p.spiralDebt||0)-dt/spiralRechargeSeconds());
 if(p.spiralDebt<1e-8)p.spiralDebt=0;
}
function machineMasteryRank(){return isMechanic()?Math.max(0,Math.min(JOB_SKILLS.machineMastery.max,Number(p.jobSkills?.machineMastery)||0)):0;}
function mechanicInstallSeconds(id,rank=p.jobSkills?.[id]||1){const base=id==='laserArm'?mechanicLaserBaseSeconds(rank):10;return Math.round((base+mechanicMasterySeconds())*10)/10;}
function isTanjiro(){return p.job==='water'&&p.secondJob==='tanjiro';}
function advancementSkills(){if(isTanjiro())return waterAdvanced;if(isMechanic())return mechanicPaidSkills;if(isHeavyArcher())return ['siegeMode',...heavyPaidSkills,'siegeMarch'];if(isShadowArcher())return ['shadowStep','shadowEnchant','blackShade','spiralVolley','abyssPiercer','crowStrike','moonHunt','shadowLegion'];if(isPaladin())return ['holySword','holyShard','holyShield','holyOrb','gungnir','holyRevelation','archangel'];if(isBladeDancer())return ['bladeFlurry','bladeRhythm','spiralDash','bladeRing','bladeStep','moonGlaive','hundredFlash'];if(isYokai())return yokaiSkills;return isScholar()?scholarSkills: isDruid()?druidSkills:isElementalMaster()?elementalSkills:isDarkKnight()?darkKnightSkills: isQiMaster()?qiMasterSkills:isWildcard()?wildcardSkills:isBreaker()?breakerSkills:[];}
const heavyPaidSkills=['fiveVolley','bombArrow','fragmentBloom','lockOn','chargeShot','skyBomb'];
function heavySpent(){return heavyPaidSkills.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills?.[id]||0)-(id==='fiveVolley'?1:0)),0);}
const mechanicPaidSkills=['laserArm','machineMastery','clockNest','steamWalker','airship','royalTitan','ragnarok'];
function mechanicSpent(){return mechanicPaidSkills.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills?.[id]||0)-(id==='laserArm'?1:0)),0);}
const paladinPaidSkills=['holySword','holyShard','holyShield','holyOrb','gungnir','holyRevelation'];
const shadowPaidSkills=['shadowEnchant','blackShade','spiralVolley','abyssPiercer','crowStrike','moonHunt'];
function shadowSpent(){return shadowPaidSkills.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills?.[id]||0)-(id==='shadowEnchant'?1:0)),0);}
const bladePaidSkills=['bladeFlurry','bladeRhythm','spiralDash','bladeRing','bladeStep','moonGlaive'];
function bladeSpent(){return bladePaidSkills.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills?.[id]||0)-(id==='bladeFlurry'?1:0)),0);}
function darkKnightBudget(){return p.level<30?0:1+3*(Math.min(60,p.level)-30);}
function advancedBudget(){return Math.max(0,Math.min(60,p.level)-29);}
function paladinSpent(){return paladinPaidSkills.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills?.[id]||0)-(id==='holySword'?1:0)),0);}
function breakerPct(id,r,lo,hi){return Math.round(lo+(hi-lo)*(r-1)/(JOB_SKILLS[id].max-1));}
function breakerSpent(){
 return breakerSkills.reduce((sum,id)=>sum+(JOB_SKILLS[id].freeSP?0:Math.max(0,(p.jobSkills[id]||0)-(id==='deadBolt'?1:0))),0);
}
function advancementPoints(){
 if(isBreaker())return Math.max(0,darkKnightBudget()-breakerSpent());
 if(isTanjiro()&&p.level>=30)return Math.max(0,darkKnightBudget()-waterSpent());
 if(isDruid())return Math.max(0,darkKnightBudget()-druidSpent());
 if(isMechanic())return Math.max(0,darkKnightBudget()-mechanicSpent());
 if(isHeavyArcher())return Math.max(0,darkKnightBudget()-heavySpent());
 if(isShadowArcher())return Math.max(0,darkKnightBudget()-shadowSpent());
 if(isDarkKnight())return Math.max(0,darkKnightBudget()-darkKnightSkills.reduce((sum,id)=>sum+(id==='abyssJudgment'?0:Math.max(0,(p.jobSkills?.[id]||0)-(id==='crossfire'?1:0))),0));
 if(isPaladin())return Math.max(0,darkKnightBudget()-paladinSpent());
 if(isBladeDancer())return Math.max(0,darkKnightBudget()-bladeSpent());
 if(isElementalMaster())return Math.max(0,darkKnightBudget()-elementalSpent());
 if(isYokai()&&p.level>=30)return Math.max(0,darkKnightBudget()-yokaiPaid.reduce((n,id)=>n+yokaiPaidRanks(id),0));
 if(isScholar()&&p.level>=30)return Math.max(0,darkKnightBudget()-scholarPaid.reduce((sum,id)=>sum+Math.max(0,(p.jobSkills[id]||0)-(id==='constellation'?1:0)),0));
 if(isQiMaster())return qiPoints();
 if(isWildcard())return Math.max(0,darkKnightBudget()-wildcardSkills.reduce((n,id)=>n+wildcardPaid(id),0));
 if((!isBreaker()&&!isDarkKnight()&&!isElementalMaster()&&!isDruid())||p.level<30)return 0;
 return 1+3*(Math.min(qiMasteryLevel,p.level)-30)-advancementSkills().reduce((sum,id)=>sum+(JOB_SKILLS[id].freeSP?0:p.jobSkills?.[id]||0),0);
}
function initQiRanks(){
 for(const id of qiMasterSkills)p.jobSkills[id]=id==='qiWave'?1:0;
 innerQiStacks=0;
}
function azurePercent(rank,stage){
 return qiScale('qiDragon',rank,[200,300,800][stage],[400,500,1100][stage]);
}
function qiRequiredLevel(id,rank){return JOB_SKILLS[id].min+(['abyssJudgment','elementalVortex','druidSun'].includes(id)?2*(rank-1):0);}
function qiSpent(id){
 if(JOB_SKILLS[id].freeSP)return 0;
 return Math.max(0,(p.jobSkills?.[id]||0)-(id==='qiWave'?1:0));
}
function qiPoints(){
 if(!isQiMaster()||p.level<30)return 0;
 return darkKnightBudget()-qiMasterSkills.reduce((sum,id)=>sum+qiSpent(id),0);
}
function normalizeQiRanks(){
 // Old saves had a free dragon and a six-rank paid ultimate. Keep paid skills first.
 let left=darkKnightBudget();
 for(const id of qiMasterSkills){
  if(JOB_SKILLS[id].freeSP)continue;
  const paid=Math.min(left,qiSpent(id));
  p.jobSkills[id]=paid+(id==='qiWave'?1:0);
  left-=paid;
 }
}
function qiPercent(id,rank,stream=false){
 switch(id){
  case 'qiWave':
  case 'qiVolley':return qiScale(id,rank,250,400);
  case 'qiVortex':return qiScale(id,rank,150,300);
  case 'energyPalm':return stream?qiScale(id,rank,100,200):qiScale(id,rank,150,300);
  case 'spiritBomb':return JOB_SKILLS.spiritBomb.giantPct;
 }
}
function innerQiRank(){return isQiMaster()?(p.jobSkills?.innerQi||0):0;}
const jobSkillIds=()=>p.job?(p.level>=30?[...JOBS[p.job].skills,...advancementSkills()]:JOBS[p.job].skills):[];
const activeJobSkills=()=>jobSkillIds().filter(id=>JOB_SKILLS[id].type==='active');
// Story first jobs spend 3 points immediately and 3 on each level up to 29.
// Second-job progression (including its promotion point) stays independent.
const firstCareers=new Set(['warrior','archer','mage','fighter']);
const jobBudget=()=>!p.job?0:firstCareers.has(p.job)?
 3*Math.max(0,Math.min(29,Math.floor(p.level))-9):1+Math.max(0,Math.min(30,p.level)-10);
const oldRanks={4:[0,1,4,7,10],5:[0,1,4,6,8,10]};
const originalCaps=new Map();
// All migrated ranks keep their exact combat values. New ranks interpolate
// between the original breakpoints instead of multiplying old damage by 2.5.
function firstPower(id,rank=p.jobSkills?.[id]||0){
 const old=originalCaps.get(id);
 if(!old||rank<=1)return rank;
 const n=Math.min(10,rank);
 return old===5&&n>=4?n/2:(n+2)/3;
}
function installFirstRanks(){
 for(const job of firstCareers)for(const id of JOBS[job].skills){
  const def=JOB_SKILLS[id];
  if(!def||!oldRanks[def.max]||originalCaps.has(id))continue;
  const describe=def.desc;
  originalCaps.set(id,def.max);
  def.max=10;
  def.desc=n=>describe(firstPower(id,n)).replace(/\d+\.\d{3,}/g,v=>String(Math.round(Number(v)*100)/100));
 }
}
function migrateFirstSkills(){
 if(!firstCareers.has(p.job)||!p.story||p.level<10)return;
 const j=p.story.journal??={};
 if(j.firstSkillVersion>=2)return;
 const next={...p.jobSkills};
 for(const id of JOBS[p.job].skills){
  const table=oldRanks[originalCaps.get(id)];
  if(table)next[id]=table[Math.min(table.length-1,Math.max(0,Math.floor(Number(next[id])||0)))];
 }
 p.jobSkills=next;
 j.firstSkillVersion=2;
}
const jobPoints=()=>jobBudget()-jobSkillIds().reduce((sum,id)=>sum+(advancementSkills().includes(id)?0:p.jobSkills?.[id]||0),0);
function druidDewRank(){return isDruid()?druidBondRank():0;}
function maxHP(){const bonus=statValue('vigor')*5;if(!p.job)return 100+bonus;const j=JOBS[p.job];const hp=j.hp+innerQiHP(innerQiRank())+holyShardHP(holyRank())+druidBondHP()+bonus+Math.max(0,p.level-10)*j.growth+(p.job==='warrior'?firstPower('vitality')*30:0);return isBreaker()?Math.floor(hp*(100+4*(p.jobSkills?.impactLoad||0))/100)+(p.jobSkills?.pistonDrive===JOB_SKILLS.pistonDrive.max?300:0):hp;}
function druidBondRank(){return isDruid()?Math.max(0,Math.min(JOB_SKILLS.druidBond.max,Math.floor(Number(p.jobSkills?.druidBond)||0))):0;}
function druidSummonPower(){return basicPower()*(1+druidBondPercent()/100);}
function refreshRan(){
 if(isTanjiro()&&p.jobSkills?.waterRan)p.ranRemaining=3;
}
function ranActive(){return isTanjiro()&&p.jobSkills?.waterRan&&p.ranRemaining>0;}
const slayerPrideDuration=10;
function gainSlayerPride(){
 if(!isTanjiro()||!p.jobSkills?.slayerPride)return;
 p.prideRemaining=slayerPrideDuration;
 if(p.prideStacks>=10)return;
 p.prideStacks=Math.min(10,(p.prideStacks||0)+1);
 floats.push({x:p.x,y:p.y-128,t:.9,txt:'긍지 '+p.prideStacks+'/10',color:'#bde4eb'});
}
function prideBonus(){
 const rank=isTanjiro()?p.jobSkills?.slayerPride:0;
 return rank?1+rank*.02+(p.prideStacks===10?.2:0):1;
}
function attackPowerMultiplier(){const rank=pistonRank();return (tailMastered()?1.1:1)*prideBonus()*(machineMasteryRank()===JOB_SKILLS.machineMastery.max?1.1:1)*(isHeavyArcher()&&p.jobSkills?.bombArrow===JOB_SKILLS.bombArrow.max?1.1:1)*(isShadowArcher()&&p.jobSkills?.blackShade===JOB_SKILLS.blackShade.max?1.1:1)*holyOrbMultiplier()*(isPaladin()&&typeof gungnirAttackMultiplier==='function'?gungnirAttackMultiplier():1)*(holyRank()===JOB_SKILLS.holyShard.max?1.1:1)*(1+rhythmBonus()/100)*(yokaiBondMastered()?1.1:1)*(isYokai()&&p.jobSkills?.yokaiBond?1+yokaiCompanionCount()*yokaiFactor('yokaiBond',3,10):1)*(druidBondRank()===JOB_SKILLS.druidBond.max?1.1:1)*(1+seasonCrownAttackBonus()/100)*(1+(isDarkKnight()?soulTimers.length:0)*.01+(soulRank()===JOB_SKILLS.soulHarvest.max?.1:0))*(isDarkKnight()&&roarBuffTime>0?1+darkSkillPercent('roarBuff',p.jobSkills.deathRoar||1)/100:1)*(1+(rank?pistonStacks:0)*.01+(rank===JOB_SKILLS.pistonDrive.max?.10:0))*(cardTempoRank()===JOB_SKILLS.cardTempo.max?1.10:1)*(1+activeInnerQi()*.05)*(1+(p.job==='archer'&&sharpEyesTime>0?firstPower('keenEye')*.08:0));}
function basicPower(){const base=statValue(mainStat())*.6+12*(1+(p.level-1)*.12)+(equippedWeapon()?.atk??0)+(p.job==='mage'?Math.round(firstPower('wisdom')*4):0)+fighterConditioning()*3;return base*attackPowerMultiplier();}
function initJobState(){migrateFirstSkills();const oldTwin=isBreaker()&&p.level>=50&&p.jobSkills?.twinImpact>0&&!Object.hasOwn(p.jobSkills,'zeroImpact');if(!JOBS[p.job]||p.level<10)p.job=null;const oldParade=isYokai()&&p.level>=40&&Number(p.jobSkills?.nightParade)>0;const oldHeavyUltimate=isHeavyArcher()&&p.level>=40&&Number(p.jobSkills?.siegeMarch)>0;const oldShadowUltimate=isShadowArcher()&&p.level>=40&&Number(p.jobSkills?.shadowLegion)>0;const legacyDruidDew=isDruid()?Math.max(0,Math.floor(Number(p.jobSkills?.druidDew)||0)):0;p.jobSkills=Object.fromEntries(jobSkillIds().map(id=>[id,p.level>=JOB_SKILLS[id].min?Math.max(0,Math.min(JOB_SKILLS[id].max,Math.floor(Number(p.jobSkills?.[id])||0))):0]));if(jobPoints()<0)for(const id of JOBS[p.job].skills)p.jobSkills[id]=0;
if(isQiMaster()&&p.level>=30)normalizeQiRanks();
if(isTanjiro()&&p.level>=30)p.jobSkills.waterWhirlpool=Math.max(1,p.jobSkills.waterWhirlpool||0);
if(isMechanic()&&p.level>=30){
 let available=darkKnightBudget();
 for(const id of mechanicPaidSkills){
  const free=id==='laserArm'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
  p.jobSkills[id]=free+paid;available-=paid;
 }
}
if(isHeavyArcher()&&p.level>=30){
  p.jobSkills.siegeMode=1;
  let available=darkKnightBudget();
  for(const id of heavyPaidSkills){
   const free=id==='fiveVolley'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
   p.jobSkills[id]=free+paid;available-=paid;
  }
  // Preserve an ultimate legitimately unlocked under the previous rules.
  if(oldHeavyUltimate)p.jobSkills.siegeMarch=1;
  p.siegeMarchQuest=p.jobSkills.siegeMarch?null:p.level>=50&&p.siegeMarchQuest!=null?Math.max(0,Math.min(siegeMarchQuestGoal,Math.floor(Number(p.siegeMarchQuest)||0))):null;
 }
if(isShadowArcher()&&p.level>=30){
 p.jobSkills.shadowStep=1;
 let available=darkKnightBudget();
 for(const id of shadowPaidSkills){
  const free=id==='shadowEnchant'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
  p.jobSkills[id]=free+paid;available-=paid;
 }
 // Do not revoke the ultimate from saves that learned it under the old rules.
 if(oldShadowUltimate)p.jobSkills.shadowLegion=1;
 p.shadowLegionQuest=p.jobSkills.shadowLegion?null:p.level>=50&&p.shadowLegionQuest!=null?Math.max(0,Math.min(shadowLegionQuestGoal,Math.floor(Number(p.shadowLegionQuest)||0))):null;
}
if(isDarkKnight()&&p.level>=30){
 let available=darkKnightBudget();
 for(const id of darkKnightSkills){
  if(id==='abyssJudgment')continue;
  const free=id==='crossfire'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
  p.jobSkills[id]=free+paid;
  available-=paid;
 }
}
if(isPaladin()&&p.level>=30){
 let available=darkKnightBudget();
 for(const id of paladinPaidSkills){
  const free=id==='holySword'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
  p.jobSkills[id]=free+paid;
  available-=paid;
 }
}
if(isBladeDancer()&&p.level>=30){
 let available=darkKnightBudget();
 for(const id of bladePaidSkills){
  const free=id==='bladeFlurry'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
  p.jobSkills[id]=free+paid;
  available-=paid;
 }
 p.bladeStacks=0;p.bladeRhythmRemaining=0;p.spiralDebt=0;
}
if(isYokai()&&p.level>=30){
 p.jobSkills.foxGather=1;
 if(oldParade)p.jobSkills.nightParade=1;
 let available=darkKnightBudget();
 for(const id of yokaiPaid){
  const paid=Math.min(available,yokaiPaidRanks(id));
  p.jobSkills[id]=paid+(id==='foxSummon'?1:0);
  available-=paid;
 }
}
if(isScholar()&&p.level>=30)initScholarRanks();
if(isScholar()&&p.equipment?.weapon)p.equipment.weapon='broom';
// Keep an explicitly empty weapon slot; restore any equipped yokai weapon as its orb.
if(isYokai()&&p.equipment?.weapon)p.equipment.weapon='orb';
const weapons=Object.keys(isYokai()?yokaiWeapons:isScholar()?scholarWeapons:JOB_ITEMS[p.job]??{});
if(isElementalMaster()&&p.level>=30)initElementalRanks();
if(isDruid()&&p.level>=30){
 if(p.level>=JOB_SKILLS.druidBond.min)p.jobSkills.druidBond=Math.min(JOB_SKILLS.druidBond.max,(p.jobSkills.druidBond||0)+legacyDruidDew);
 let available=darkKnightBudget();
 for(const id of druidPaidSkills){
  const free=id==='druidLinkBeam'?1:0,paid=Math.min(Math.max(0,(p.jobSkills[id]||0)-free),available);
  p.jobSkills[id]=free+paid;available-=paid;
 }
}
const legacy=p.job&&p.equipment?.weapon===JOBS[p.job].weapon;
const legacyWeapon={warrior:'swordShield',archer:'longbow',mage:'staff'}[p.job];
p.equipment={weapon:legacy?legacyWeapon:weapons.includes(p.equipment?.weapon)?p.equipment.weapon:null,armor:p.job&&[true,JOBS[p.job].armor].includes(p.equipment?.armor)?true:false};
if(isQiMaster())applyQiMasterEquipment();
if(isDruid()&&p.equipment.weapon)p.equipment.weapon='staff';
if(isDruid())p.worldTreeQuest=p.jobSkills.druidWorldTree?null:p.level>=50&&p.worldTreeQuest!=null?Math.max(0,Math.min(worldTreeQuestGoal,Math.floor(Number(p.worldTreeQuest)||0))):null;
if(isBreaker()){if(p.level>=30)p.jobSkills.deadBolt=Math.max(1,p.jobSkills.deadBolt||0);if(oldTwin)p.jobSkills.zeroImpact=1;if(p.equipment.weapon)p.equipment.weapon='ironFist';p.equipment.armor=false;}
if(isWildcard()){if(p.level>=30)normalizeWildcardRanks();if(p.equipment.weapon)p.equipment.weapon='leatherFist';p.equipment.armor=false;}
}
function trainingStats(){
 const map=MAPS[p.map];
 const growth=p.job&&p.map>=2?Math.max(0,p.level-Math.max(10,map.min)):0;
 return {level:map.min+growth,hp:map.hp+growth*13,xp:map.xp+growth*12,touch:map.touch+Math.floor(growth/3)};
}

// World-space reach from the caster to an enemy standing on the same or another platform.
const twinMoonReach={up:240,side:160,down:80};
