'use strict';
const ACTION_NAMES={left:'왼쪽 이동',right:'오른쪽 이동',jump:'점프',dropThrough:'포탈 이동 / 아랫점프',basic:'기본 공격',punch:'정권지르기',rock:'돌 던지기',highJump:'하이점프',talk:'대화 / 상호작용',potion:'물약',skills:'스킬창',settings:'설정창',equipment:'장비창',inventory:'인벤토리',stats:'스탯창',job1:'직업 스킬 1',job2:'직업 스킬 2',job3:'직업 스킬 3',job4:'직업 스킬 4',job5:'직업 스킬 5'};
const SLOT_IDS={basic:'basic',punch:'skill',rock:'rock',highJump:'highJump',potion:'potion',talk:'talk'};
let previousFocus=null;
let settingsCategory=null;
const optionCategories=['keys','audio','quickbar'];
const testCategories=['reset','reselect','boost','boss','secondAdvance'];
function showSettingsCategory(category){
 capturing=null;
 settingsCategory=category;
 $('windowTitle').textContent=category?({options:'설정',quickbar:'퀵슬롯',test:'테스트',keys:'키 설정',audio:'음향',reset:'캐릭터 초기화',reselect:'직업 재선택',boost:'레벨',boss:'보스',secondAdvance:'2차 전직'}[category]):'게임 메뉴';
 $('settingsHome').hidden=Boolean(category);
 $('settingsBack').hidden=!category;
 $('settingsBack').textContent=testCategories.includes(category)?'테스트 메뉴로 돌아가기':optionCategories.includes(category)?'설정으로 돌아가기':'게임 메뉴로 돌아가기';
 $('settingsTab-reselect').hidden=!TEST_JOB_RESELECT;
 $('settingsTab-boost').hidden=!TEST_JOB_RESELECT;
 $('settingsTab-secondAdvance').hidden=!TEST_JOB_RESELECT;
 $('settingsTab-boss').hidden=!TEST_JOB_RESELECT;
 $('testKingEntry').disabled=!p.job||p.level<30||Boolean(kingFight);
 $('testBossNote').textContent=kingFight?'이미 보스방에 있어요.':
  p.job&&p.level>=30?'킹슬라임의 뜰로 바로 이동해요.':'전직 후 30레벨부터 입장할 수 있어요.';
 $('confirmBoost').disabled=!p.job||p.level>=30;
 $('confirmBoost60').disabled=!p.job||p.level>=60;
 $('boostNote').textContent=p.job?'현재 Lv.'+p.level:'먼저 10레벨에 전직해 주세요.';
 $('reselectNote').textContent=p.job?'현재 직업과 직업 스킬·전직 장비·스탯 배분이 초기화돼요.':'현재 Lv.'+p.level+' → Lv.10';
 for(const item of ['options',...optionCategories,'test',...testCategories]){
  $('settings-'+item).hidden=item!==category;
  $('settingsTab-'+item).classList.toggle('active',item===category);
  $('settingsTab-'+item).setAttribute('aria-pressed',String(item===category));
 }
 $('resetConfirmation').hidden=true;
 refreshMenus();
}
function openMenu(type,turnedIn=false,portalJob=null){
 $('resetConfirmation').hidden=true;
 $('touchSkillList').hidden=true;
 if(!started)return;
 if(menuOpen===type){closeMenu();return;}
 if(!menuOpen)previousFocus=document.activeElement;
 selectedQuickSkill=null;
 menuOpen=type;capturing=null;clearHeldInputs();
 $('menuBackdrop').hidden=false;
 for(const name of ['skills','settings','mentor','character','portal','villager','inventory','kingGuide','secondJob'])$(name+'Panel').hidden=type!==name;
 $('windowTitle').textContent={secondJob:p.job==='water'?'탄지로':'2차 전직 선택',kingGuide:'킹슬라임',skills:'스킬',settings:'설정',mentor:MENTORS[selectedJob]?.name,character:'캐릭터',inventory:'인벤토리',portal:portalJob==='water'?'벚꽃 포탈':'파란 포탈',villager:p.map===KING_WELCOME?MENTORS[p.job]?.name:p.map===KING_LOBBY?STRANGER_NAME:fieldNpcName()}[type];
 $('windowEyebrow').textContent=type==='kingGuide'?'Lv. 30 · 보스 안내':'LITTLE LEAF';
 document.querySelector('.game-window').classList.toggle('settings-window',type==='settings');
 document.querySelector('.game-window').classList.toggle('selection-window',type==='portal'||type==='secondJob');
 const speaking=type==='villager'||type==='mentor';
 $('menuBackdrop').classList.toggle('talk-backdrop',speaking);
 $('npcDialogue').hidden=!speaking;
 if(speaking)startConversation(type,turnedIn);
 if(type==='secondJob'){
  $('secondJobDescription').textContent='선택할 수 있는 2차 직업을 준비 중이에요.';
  const fighter=p.job==='fighter';
  const warrior=p.job==='warrior';
  const mage=p.job==='mage';
  const archer=p.job==='archer';
  const water=p.job==='water';
  const canChoose=(fighter||warrior||mage||archer||water)&&!p.secondJob&&welcomeSelectionReady();
  const gender=custom.gender==='female'?'female':'male';
  const choices=water?['tanjiro']:archer?['shadowArcher','heavyArcher','mechanic']:mage?['elementalMaster','druid','scholar','yokai']:warrior?['darkKnight','bladeDancer','paladin']:fighter?['qigong','wildcard','breaker']:[p.job];
  for(const [buttonId,job] of [['chooseTanjiro','tanjiro'],['chooseQi',fighter?'qigong':p.job],['chooseWildcard','wildcard'],['chooseBreaker','breaker'],['chooseDarkKnight','darkKnight'],['chooseBladeDancer','bladeDancer'],['choosePaladin','paladin'],['chooseShadowArcher','shadowArcher'],['chooseHeavyArcher','heavyArcher'],['chooseMechanic','mechanic'],['chooseElemental','elementalMaster'],['chooseDruid','druid'],['chooseScholar','scholar'],['chooseYokai','yokai']]){
   const card=$(buttonId);
   card.hidden=!choices.includes(job);
   card.disabled=!canChoose;
   if(!card.hidden){
    const portrait=card.querySelector('img');
    portrait.src=job==='tanjiro'?'assets/job-cards/tanjiro.webp':job==='yokai'?'assets/yokai/'+gender+'-card.webp':job==='druid'?'assets/job-cards/druid-'+gender+'.jpg':'assets/job-cards/'+job+(job==='water'?'':'-'+gender)+'.webp';
    if(portrait.parentElement?.classList?.contains?.('warrior-card-art'))portrait.parentElement.style.setProperty('--portrait','url("'+portrait.getAttribute('src')+'")');
    portrait.alt=job==='tanjiro'?'탄지로':job==='yokai'?(gender==='female'?'여자':'남자')+' 요괴술사':job==='druid'?(gender==='female'?'여자':'남자')+' 드루이드':'';
    if(job==='yokai')card.title=JOBS.mage.advancements.yokai.description;
   }
  }
  $('firstAdvancementName').textContent=fighter?'기공사':currentJobName(p);
  $('firstAdvancementType').hidden=!fighter;
  $('secondJobDescription').hidden=fighter||warrior||mage||archer||water;
  if(fighter)for(const view of qiViews)fighterImage('qi-'+view);
 }
 if(type==='settings')showSettingsCategory(null);
 if(type==='portal'){
  const gender=custom.gender==='female'?'female':'male';
  for(const job of Object.keys(JOBS)){
   const card=$('portal-'+job);
   card.hidden=(portalJob ? job!==portalJob : job==='water') || Boolean(p.job&&p.job!==job);
   if(card.hidden)continue;
   const portrait=card.querySelector('img');
   portrait.src=job==='water'?'assets/job-cards/water.webp':'assets/job-cards/'+job+'-'+gender+'.webp';
  }
 }
 refreshMenus();$(type==='settings'?'settingsTab-options':type==='kingGuide'?'enterKingGuide':'closeMenu').focus();
}
$('chooseTanjiro').onclick=()=>chooseAdvancement('tanjiro');
$('chooseQi').onclick=()=>chooseAdvancement('qigong');
$('chooseWildcard').onclick=()=>chooseAdvancement('wildcard');
$('chooseBreaker').onclick=()=>chooseAdvancement('breaker');
$('chooseElemental').onclick=()=>chooseAdvancement('elementalMaster');
$('chooseScholar').onclick=()=>chooseAdvancement('scholar');
$('chooseDruid').onclick=()=>chooseAdvancement('druid');
$('chooseYokai').onclick=()=>chooseAdvancement('yokai');
$('chooseMechanic').onclick=()=>chooseAdvancement('mechanic');
$('chooseHeavyArcher').onclick=()=>chooseAdvancement('heavyArcher');
$('chooseShadowArcher').onclick=()=>chooseAdvancement('shadowArcher');
$('choosePaladin').onclick=()=>chooseAdvancement('paladin');
$('chooseBladeDancer').onclick=()=>chooseAdvancement('bladeDancer');
$('chooseDarkKnight').onclick=()=>chooseAdvancement('darkKnight');
function chooseAdvancement(id){
 if(menuOpen!=='secondJob'||!Object.hasOwn(JOBS[p.job]?.advancements??{},id)||!welcomeSelectionReady()||p.secondJob)return;
 const previousMaxMP=maxMP();
 p.secondJob=id;
 if(isTanjiro()){
  for(const skill of waterAdvanced)p.jobSkills[skill]=skill==='waterWhirlpool'?1:0;
  learnedQuickSkill('waterWhirlpool');
 }
 if(isDarkKnight()){
  p.equipment={...p.equipment,weapon:'greatsword'};
  p.jobSkills.crossfire=1;
  p.jobSkills.abyssGrasp=0;
  p.jobSkills.shadowBlade=0;
  p.jobSkills.deathRoar=0;
  p.jobSkills.abyssJudgment=0;
  p.jobSkills.spectralCavalry=0;
  p.jobSkills.soulHarvest=0;
 }
 else if(isMechanic()){Object.assign(p.jobSkills,{laserArm:1,machineMastery:0,clockNest:0,steamWalker:0,airship:0,royalTitan:0,ragnarok:0});p.equipment={...p.equipment,weapon:'crossbow'};learnedQuickSkill('laserArm');}
 else if(isHeavyArcher()){Object.assign(p.jobSkills,{siegeMode:1,fiveVolley:1,bombArrow:0,fragmentBloom:0,lockOn:0,chargeShot:0,skyBomb:0,siegeMarch:0});delete p.jobSkills.heavyPierce;p.siegeMarchQuest=null;p.equipment={...p.equipment,weapon:'longbow'};learnedQuickSkill('siegeMode');learnedQuickSkill('fiveVolley');}
 else if(isShadowArcher()){Object.assign(p.jobSkills,{shadowStep:1,shadowEnchant:1,blackShade:0,spiralVolley:0,abyssPiercer:0,crowStrike:0,moonHunt:0,shadowLegion:0});p.shadowLegionQuest=null;p.equipment={...p.equipment,weapon:'shortbow'};learnedQuickSkill('shadowEnchant');}
 else if(isPaladin()){Object.assign(p.jobSkills,{holySword:1,holyShard:0,holyShield:0,holyOrb:0,gungnir:0,holyRevelation:0,archangel:0});p.equipment={...p.equipment,weapon:'swordShield'};}
 else if(isBladeDancer()){Object.assign(p.jobSkills,{bladeFlurry:1,bladeRhythm:0,spiralDash:0,bladeRing:0,bladeStep:0,moonGlaive:0,hundredFlash:0});p.bladeStacks=0;p.bladeRhythmRemaining=0;p.spiralDebt=0;p.equipment={...p.equipment,weapon:'dualBlades'};}
 else if(isElementalMaster()){p.equipment={...p.equipment,weapon:'distanceStaff'};p.burstIndex=0;resetSeasonCrown();for(const id of elementalSkills)p.jobSkills[id]=0;initElementalRanks();learnedQuickSkill('elementBurst');learnedQuickSkill('emberBloom');}
  else if(isDruid()){p.equipment={...p.equipment,weapon:'staff'};for(const id of druidSkills)p.jobSkills[id]=0;p.worldTreeQuest=null;resetWorldTree();resetSeasonCrown();resetDruidState();resetDruidGarden();resetDruidLink();}
 else if(isScholar()){for(const id of scholarSkills)p.jobSkills[id]=0;initScholarRanks();learnedQuickSkill('broomFlight');learnedQuickSkill('constellation');p.equipment={...p.equipment,weapon:'broom'};}
 else if(isYokai()){p.jobSkills.foxGather=1;p.jobSkills.foxSummon=1;learnedQuickSkill('foxSummon');learnedQuickSkill('foxGather');p.equipment={...p.equipment,weapon:'orb'};resetYokaiState();}
 else if(isQiMaster()){applyQiMasterEquipment();initQiRanks();learnedQuickSkill('qiWave');}
 else if(isBreaker()||isWildcard()){
  p.equipment={weapon:isBreaker()?'ironFist':'leatherFist',armor:false};
  for(const id of advancementSkills())p.jobSkills[id]=0;
  if(isBreaker()){p.jobSkills.deadBolt=1;learnedQuickSkill('deadBolt');}
  if(isWildcard()){p.jobSkills.cardSnap=1;learnedQuickSkill('cardSnap');}
 }
 const nextMaxMP=maxMP();
 p.mp=Math.max(0,Math.min(nextMaxMP,p.mp+nextMaxMP-previousMaxMP));
 skillTab=advancementSkills().length?'advancement':'job';
 prepareChangedPlayerArt();save();closeMenu();hud();msg(currentJobName(p)+'로 전직했어요!');
}
function closeMenu(){selectedQuickSkill=null;$('quickStack').append($('quickRack'));$('resetConfirmation').hidden=true;menuOpen=null;capturing=null;clearHeldInputs();$('menuBackdrop').hidden=true;previousFocus?.focus?.();}
function refreshMenus(){if(!$('skillCards'))return;refreshJobPanel();if(menuOpen==='mentor')refreshMentor();if(menuOpen==='character')refreshCharacter();if(menuOpen==='inventory')refreshInventory();if(menuOpen==='villager')refreshVillager();$('skillCharacterLevel').textContent='Lv.'+p.level;$('spCount').textContent=skillPoints();for(const [id,def] of Object.entries(SKILLS)){const rank=p.skills[id],card=$('card-'+id);card.querySelector('.rank-label').textContent=rank+' / '+def.max;const b=card.querySelector('.invest-button');b.disabled=p.level<def.min||rank>=def.max||skillPoints()<1;b.textContent=rank>=def.max?'MAX':p.level<def.min?'Lv.'+def.min:'＋ 1 SP';const meta=card.querySelector('.skill-meta');if(id==='highJump')meta.textContent='Lv.9 · MP 0 · 재사용 2초 · 두 번째 발판 높이';else{const nextRank=Math.min(4,rank+1),base=24*(1+(p.level-1)*.12)*(id==='rock'?.8:1),current=rank?base*(.5+rank*.125):0,next=base*(.5+nextRank*.125);meta.textContent='Lv.2 · MP '+def.mp+' · 피해 '+current.toFixed(1)+(rank<4?' → '+next.toFixed(1):'')+(id==='rock'?' · 원거리':' · 밀쳐내기');}card.querySelector('img').style.filter=rank?'':'grayscale(1)';}
if(menuOpen==='skills'||menuOpen==='settings'&&settingsCategory==='keys')renderKeyboard();}
function updateQuickbar(){document.querySelectorAll('[data-bind]').forEach(el=>el.textContent=keyName(bindings[el.dataset.bind]));const available=skillPoints()+jobPoints()+advancementPoints();$('pointBadge').textContent=available;$('pointBadge').hidden=available===0;updateJobSlots();updateExtraSlots();for(const [id,domId] of Object.entries(SLOT_IDS)){const b=$(domId),def=SKILLS[id],rank=def?p.skills[id]:0,locked=def&&!rank,cd=id==='punch'?skillCool:id==='rock'?rockCool:id==='highJump'?jumpCool:0;b.classList.toggle('locked',!!locked);b.classList.toggle('cooling',cd>0);b.querySelector('.slot-state').textContent=locked?'·':cd>0?cd.toFixed(1):'';b.querySelector('.slot-rank').textContent=id==='potion'?p.potions:'';b.title=ACTION_NAMES[id]+' · '+keyName(bindings[id])+(def?' · MP '+def.mp:'');}}
for(const [id,def] of Object.entries(SKILLS)){const card=document.createElement('article');card.className='skill-card';card.id='card-'+id;card.innerHTML='<img src="assets/'+id+'.webp?v=quickbar" alt=""><div><h3>'+def.name+'<span class="rank-label"></span></h3><div class="skill-meta"></div></div><button class="invest-button" aria-label="'+def.name+' 1포인트 투자"></button>';wireSkillIcon(card,id);card.querySelector('button').onclick=()=>learnSkill(id);$('skillCards').append(card);}
$('openSkills').onclick=()=>openMenu('skills');$('openSettings').onclick=()=>openMenu('settings');$('closeMenu').onclick=closeMenu;$('menuBackdrop').onclick=e=>{if(e.target===$('menuBackdrop'))closeMenu();};$('resetBindings').onclick=()=>{bindings={...DEFAULT_BINDINGS};p.directKeys=true;window.LeafResetJobKeys?.();selectedQuickSkill=null;capturing=null;clearHeldInputs();save();refreshMenus();hud();};
$('menuBackdrop').addEventListener('keydown',e=>{if(e.key!=='Tab'||capturing)return;const items=Array.from($('menuBackdrop').querySelectorAll('button')).filter(b=>!b.disabled&&b.getClientRects().length);const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}});


$('resetCharacter').onclick=()=>{capturing=null;refreshMenus();$('resetConfirmation').hidden=false;$('cancelReset').focus();};
$('cancelReset').onclick=()=>{$('resetConfirmation').hidden=true;$('resetCharacter').focus();};
$('confirmReset').onclick=resetCharacter;

function jobSkillIcon(id){
 return 'assets/'+(JOB_SKILLS[id]?.icon||id)+'.webp';
}
let jobCardsKey='';
function showSkillTab(tab){skillTab=tab;refreshMenus();}
function refreshJobPanel(){
 if(skillTab==='advancement'&&!advancementSkills().length)skillTab='job';
 const second=skillTab==='advancement';
 $('tabQigong').hidden=!advancementSkills().length;
 $('tabQigong').textContent=currentJobName(p);
 $('tabQigong').classList.toggle('active',second);
 $('jobSpLabel').hidden=false;$('jobSpNote').hidden=false;
 $('jobSpNote').textContent=second?currentJobName(p)+(isPaladin()?' SP · 전직 시 1 SP · Lv.31–60 매 레벨 3 SP · 총 91 SP':' SP · 전직 시 1 SP · Lv.31–60 매 레벨 3 SP · 총 91 SP'):'Lv.10~29 매 레벨 3 SP · 총 60 SP · 1차 스킬 6종 모두 마스터 가능';
 $('adventurerPane').hidden=skillTab!=='adventurer';$('jobPane').hidden=skillTab==='adventurer';$('tabAdventurer').classList.toggle('active',skillTab==='adventurer');$('tabJob').classList.toggle('active',skillTab==='job');$('tabJob').textContent=p.job?JOBS[p.job].name:'전직';$('jobChoice').hidden=!!p.job;$('jobLearned').hidden=!p.job;
 if(!p.job)return;
 const job=JOBS[p.job];$('jobLevelLabel').textContent=(second?currentJobName(p):job.name)+' · Lv.'+p.level;$('jobSpCount').textContent=second?advancementPoints():jobPoints();
 // Use the active pieces, not a wardrobe skin or the weapon's base category.
 const worn=window.LeafFirstJob?.load?.(p)?.items;
 const weaponName=worn?.weapon?.name??equippedWeapon()?.name??'미장착';
 const shirtName=worn?.shirt?.name??(p.equipment.armor?currentArmor():'미장착');
 $('equipmentInfo').textContent='무기 · '+weaponName+' / 상의 · '+shirtName;

 const ids=second?jobSkillIds().filter(id=>!job.skills.includes(id)):job.skills,cardsKey=ids.join(',');
 if(jobCardsKey!==cardsKey){$('jobCards').replaceChildren();for(const id of ids){const def=JOB_SKILLS[id],card=document.createElement('article');card.id='jobcard-'+id;card.className='skill-card';card.innerHTML='<img src="'+jobSkillIcon(id)+'" alt=""><div><h3>'+def.name+'<span class="rank-label"></span></h3><div class="skill-meta"></div></div><button class="invest-button" aria-label="'+def.name+' 1포인트 투자"></button>';if(def.type==='active')wireSkillIcon(card,id);card.querySelector('button').onclick=()=>learnJobSkill(id);$('jobCards').append(card);}jobCardsKey=cardsKey;}
 for(const id of ids){const def=JOB_SKILLS[id],rank=p.jobSkills[id]||0,card=$('jobcard-'+id),button=card.querySelector('button');card.querySelector('.rank-label').textContent=rank+' / '+def.max;card.querySelector('.skill-meta').textContent='Lv.'+def.min+' · '+(def.type==='passive'?'패시브':(def.upkeep?'초당 MP '+def.upkeep:'MP '+def.mp)+' · '+def.cd+'초')+' · '+def.desc(Math.max(1,rank));const required=qiRequiredLevel(id,rank+1);button.disabled=!!def.questOnly||p.level<required||rank>=def.max||(!def.freeSP&&(second?advancementPoints():jobPoints())<1);button.textContent=rank>=def.max?'MAX':def.questOnly?'퀘스트 습득':p.level<required?'Lv.'+required:def.freeSP?'무료 습득':'＋ 1 SP';const icon=card.querySelector('img'),path=jobSkillIcon(id);if(icon.getAttribute('src')!==path)icon.src=path;icon.style.filter=rank?'':'grayscale(1)';}
}
function updateJobSlots(){const skills=activeJobSkills();$('jobSlots').hidden=!p.job;for(let i=0;i<5;i++){const slot=$('jobslot'+(i+1)),id=skills[i];slot.hidden=!id;let timer=$('quickBuff'+i);if(timer)timer.hidden=true;if(!id||!p.job)continue;const def=JOB_SKILLS[id],rank=p.jobSkills[id],cd=jobCooldowns[id]||0,img=slot.querySelector('img');const path=jobSkillIcon(id);if(img.getAttribute('src')!==path)img.src=path;slot.classList.toggle('locked',!rank);slot.classList.toggle('cooling',cd>0);slot.querySelector('.slot-state').textContent=rank?(cd>0?cd.toFixed(1):''):'·';
 if(!timer){timer=document.createElement('span');timer.className='buff-clock';timer.id='quickBuff'+i;$('quickBuffs').append(timer);}
 const fraction=buffClock(id);
 timer.hidden=!fraction;
 if(fraction){timer.style.setProperty('--elapsed',(1-fraction)*360+'deg');timer.style.setProperty('--buff-icon','url('+jobSkillIcon(id)+')');timer.title=def.name+' '+(id==='frostNova'?iceShield.time:id==='keenEye'?sharpEyesTime:guardTime).toFixed(1)+'초';}
 slot.title=def.name+' · '+keyName(bindings['job'+(i+1)])+ (def.upkeep?' · 초당 MP '+def.upkeep:' · MP '+def.mp);slot.setAttribute('aria-label',def.name);}}
$('tabAdventurer').onclick=()=>showSkillTab('adventurer');$('tabQigong').onclick=()=>showSkillTab('advancement');$('tabJob').onclick=()=>showSkillTab('job');$('confirmJob').onclick=()=>{if(menuOpen==='mentor'&&speechIndex===conversation.length-1)advanceJob(selectedJob);};$('declineJob').onclick=closeMenu;for(let i=0;i<5;i++)$('jobslot'+(i+1)).onclick=()=>useJobSlot(i);
let characterTab='Equipment';
function openCharacterTab(tab){
 if(menuOpen==='character'&&characterTab!==tab){characterTab=tab;refreshCharacter();return;}
 characterTab=tab;
 openMenu('character');
}
for(const item of ['options',...optionCategories,'test',...testCategories])$('settingsTab-'+item).onclick=()=>showSettingsCategory(item);
let inventoryTab='장비';
$('openCharacter').onclick=()=>openMenu('character');
$('openInventory').onclick=()=>openMenu('inventory');
for(const tab of ['Equipment','Stats'])$('tab'+tab).onclick=()=>{characterTab=tab;refreshCharacter();};

function refreshMentor(){
 const job=JOBS[selectedJob];
 $('mentorLine').textContent=MENTORS[selectedJob].line;
 $('mentorDescription').textContent=job.description;
 $('mentorItems').innerHTML=[...Object.values(JOB_ITEMS[selectedJob]).map(item=>item.name),job.armor].map(name=>'<li>'+name+'</li>').join('');
 $('mentorNote').textContent=p.job?'이미 '+JOBS[p.job].name+'로 전직했어요.':'전직하면 직업 SP 3과 위 장비를 인벤토리로 받아요. 첫 직업 선택은 초기화 전까지 유지돼요.';
 $('confirmJob').hidden=!!p.job;
 $('confirmJob').textContent='네, 전직할게요';
}

function refreshVillager(){
 $('acceptQuest').hidden=(isSafeMap()&&p.map!==KING_LOBBY)||p.questAccepted[p.map]||p.rewards[p.map];
}
$('finishTalk').onclick=closeMenu;

function gearStats(item){
 return '공격력 +'+item.atk+' · 기본 공격 간격 '+item.interval.toFixed(2)+'초 · 사거리 '+item.range+
  (item.def?' · 방어력 +'+item.def:'')+(item.mp?' · 최대 MP +'+item.mp:'')+(item.pierce?' · 최대 '+item.pierce+'마리 관통':'');
}

function refreshCharacter(){
 for(const tab of ['Equipment','Stats']){
  const active=tab===characterTab;const button=$('tab'+tab);
  button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
 }
 const details=$('characterDetails'),job=JOBS[p.job],weapon=equippedWeapon(),armor=p.equipment?.armor;
 details.replaceChildren();
 if(characterTab==='Stats'){
  const rows=[['레벨',p.level],['직업',currentJobName(p)],['HP',p.hp+' / '+maxHP()],['MP',Math.floor(p.mp)+' / '+maxMP()],[p.job==='mage'?'주문력':'공격력',basicPower().toFixed(1)],['방어력',defense()],['기본 공격 간격',attackInterval().toFixed(2)+'초'],['기본 공격 사거리',isDarkKnight()?(weapon?.range??105)*darkCutScale:weapon?.range??(p.job==='warrior'||p.job==='fighter'||!job?105:670)],['모험가 SP',skillPoints()],p.secondJob?['1차 / 2차 SP',jobPoints()+' / '+advancementPoints()]:['직업 SP',jobPoints()]];
  const summary=document.createElement('dl');
  summary.className='character-summary';
  for(const [label,value] of rows){
   const card=document.createElement('div');
   const term=document.createElement('dt');term.textContent=label;
   const number=document.createElement('dd');number.textContent=value;
   card.append(term,number);summary.append(card);
  }
  details.append(summary);
  renderStatAllocation(details);
  return;
 }
 renderEquipment(details,weapon,armor?currentArmor():null);
}

function refreshInventory(){
 const details=$('inventoryDetails'),job=JOBS[p.job],armor=p.equipment?.armor;
 details.replaceChildren();
 $('inventoryCoins').textContent=p.coins.toLocaleString('ko-KR');
 const tabs=document.createElement('nav');
 tabs.className='skill-tabs';
 tabs.setAttribute('aria-label','인벤토리 분류');
 for(const category of ['장비','소비','기타']){
  const button=document.createElement('button');
  button.className='skill-tab'+(category===inventoryTab?' active':'');
  button.textContent=category;
  button.setAttribute('aria-pressed',String(category===inventoryTab));
  button.onclick=()=>{inventoryTab=category;refreshInventory();details.querySelector('.active').focus();};
  tabs.append(button);
 }
 details.append(tabs);
 const list=document.createElement('div');
 list.className='inventory-list';
 details.append(list);
 if(inventoryTab==='장비'&&job){
  const hint=document.createElement('p');
  hint.className='window-note';hint.textContent='장비를 더블클릭하면 장착할 수 있어요.';
  list.append(hint);
  for(const [id,item] of Object.entries(currentWeapons())){
   renderInventoryItem(list,item.name,gearStats(item),'weapon',id,p.equipment.weapon===id);
  }
  if(currentArmor())renderInventoryItem(list,currentArmor(),'상의 · 방어력 +2','armor',true,armor);
 }else if(inventoryTab==='소비'){
  renderInventoryItem(list,'회복 물약','보유 '+p.potions+'개');
 }else if(inventoryTab==='기타'&&(p.kingTokens||Object.keys(p.loot).length)){
  if(p.kingTokens)renderInventoryItem(list,KING_TOKEN_NAME,'보유 '+p.kingTokens+'개 · 2차 전직 재료','', 'kingToken');
  for(const [id,count] of Object.entries(p.loot)){
   const item=LOOT_ITEMS[id];
   renderInventoryItem(list,item.name,'보유 '+count+'개','',id);
  }
 }else{
  const empty=document.createElement('p');
  empty.className='inventory-empty';
  empty.textContent=inventoryTab==='장비'?'보유한 장비가 없어요. 전직하면 기본 장비를 받아요.':'보유한 기타 아이템이 없어요.';
  list.append(empty);
 }

}
function renderInventoryItem(list,name,description,slot,id,equipped=false){
 const row=document.createElement('article');
 row.className='gear-row';
 const info=document.createElement('div');
 const title=document.createElement('h3');title.textContent=name;
 const note=document.createElement('small');note.textContent=description;
 info.append(title,note);
 if(slot)row.append(gearIcon(slot==='armor'?'armor-'+p.job:id));
 else if(id==='kingToken'){
  const icon=document.createElement('img');
  icon.src='assets/king-token.webp';icon.alt='';icon.width=38;icon.height=38;icon.style.objectFit='contain';
  row.append(icon);
 }else if(id){
  const icon=document.createElement('span');
  icon.className='loot-icon';icon.textContent='◆';icon.setAttribute('aria-hidden','true');
  row.append(icon);
 }else row.append(gearIcon('potion'));
 row.append(info);
 if(slot){
  const equip=()=>{if(!equipped&&changeEquipment(slot,id))$('inventoryDetails').querySelector('.active').focus();};
  row.ondblclick=e=>{if(!e.target.closest('button'))equip();};
  const button=document.createElement('button');button.className='invest-button';
  button.textContent=equipped?'장착 중':'장착';
  button.disabled=equipped;button.onclick=e=>{e.stopPropagation();equip();};
  row.append(button);
 }
 list.append(row);
 return row;
}

function gearIcon(id){
 const image=document.createElement('img');
 image.className='gear-icon';
 image.alt='';
 const pixelArt=id==='armor-warrior'||id==='armor-archer'||id==='armor-mage'||Object.hasOwn(JOB_ITEMS.mage,id)||Object.hasOwn(JOB_ITEMS.archer,id)||Object.hasOwn(JOB_ITEMS.warrior,id)||Object.hasOwn(JOB_ITEMS.fighter,id);
 image.src=id==='potion'?'assets/potion.webp':'assets/gear-'+id+(pixelArt?'.webp':'.svg');
 return image;
}

function renderEquipment(details,weapon,top){
 const grid=document.createElement('div');
 grid.className='paper-doll';
 const portrait=document.createElement('canvas');
 portrait.className='equipment-portrait';portrait.width=160;portrait.height=190;
 portrait.setAttribute('aria-label','캐릭터 장착 모습');grid.append(portrait);
 const ctx=portrait.getContext('2d');
 function paintPortrait(){
  ctx.clearRect(0,0,portrait.width,portrait.height);
  ctx.imageSmoothingEnabled=false;
  ellipse(ctx,80,162,47,15,'#7ba78040');
  ellipse(ctx,80,165,33,7,'#52746035');
  drawCharacterFront(ctx,80,160,1.05);
 }
 paintPortrait();
 const pendingPortrait=characterFrontImages().filter(image=>!image.complete);
 if(pendingPortrait.length)Promise.allSettled(pendingPortrait.map(image=>image.decode())).then(()=>{
  if(portrait.isConnected)paintPortrait();
 });
 const slots=[
  ['helmet','투구'],['top','상의',top,'armor',false],['bottom','하의'],
  ['shoes','신발'],['gloves','장갑'],['weapon','무기',weapon?.name,'weapon',null]
 ];
 for(const [position,label,item,slot,unequip] of slots){
  const tile=document.createElement('div');
  tile.className='equip-tile '+position+(item?' equipped':'');
  const heading=document.createElement('strong');heading.textContent=label;
  const name=document.createElement('span');name.textContent=item||'비어 있음';
  tile.append(heading);
  if(item)tile.append(gearIcon(slot==='armor'?'armor-'+p.job:p.equipment.weapon));
  tile.append(name);
  if(item){
   const button=document.createElement('button');
   button.className='text-button';button.textContent='해제';
   button.setAttribute('aria-label',label+' 장착 해제');
   button.onclick=()=>{if(changeEquipment(slot,unequip))$('tabEquipment').focus();};
   tile.append(button);
  }
  grid.append(tile);
 }
 details.append(grid);
}


for(const job of Object.keys(JOBS)){
 $('portal-'+job).onclick=()=>enterJobRoute(job);
}

leafSound.wireSettings();

$('settingsBack').onclick=()=>{
 const parent=testCategories.includes(settingsCategory)?'test':optionCategories.includes(settingsCategory)?'options':null;
 showSettingsCategory(parent);
 $(parent==='test'?'settingsTab-reset':parent==='options'?'settingsTab-keys':'settingsTab-options').focus();
};
$('returnToSlots').onclick=()=>window.returnToCharacterSlots();
$('settingsClose').onclick=closeMenu;
$('confirmReselect').onclick=reselectJobForTest;

$('confirmBoost').onclick=()=>boostLevelForTest(30);
$('confirmBoost60').onclick=()=>boostLevelForTest(60);

$('enterKingGuide').onclick=enterKingCourt;
$('cancelKingGuide').onclick=closeMenu;
$('testKingEntry').onclick=enterKingCourtForTest;
for(const [job,details] of Object.entries(JOBS)){
 const button=document.createElement('button');
 button.type='button';button.textContent=details.name;
 button.onclick=()=>visitSecondJobMentorForTest(job);
 $('secondAdvanceJobs').append(button);
}


let selectedQuickSkill=null;
function canEquipQuick(id){
 return Boolean(['basic','potion','talk'].includes(id)||p.skills[id]||activeJobSkills().includes(id)&&p.jobSkills[id]);
}
const keyboardRows=[
 ['Escape','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0'],
 [...'QWERTYUIOP'].map(c=>'Key'+c),
 [...'ASDFGHJKL'].map(c=>'Key'+c),
 [...'ZXCVBNM'].map(c=>'Key'+c).concat('ArrowUp'),
 ['Space','ArrowLeft','ArrowDown','ArrowRight']
];
function controlArt(control){
 const skill=/^job[1-9]\d*$/.test(control)?activeJobSkills()[Number(control.slice(3))-1]:control;
 const label=JOB_SKILLS[skill]?.name||ACTION_NAMES[control]||control;
 const icon=JOB_SKILLS[skill]?jobSkillIcon(skill):SLOT_IDS[skill]?$(SLOT_IDS[skill]).querySelector('img').getAttribute('src'):null;
 return {label,icon};
}
function placeKeyboardControl(id,code){
 if(!placeOnKeyboard(id,code))return;
 selectedQuickSkill=null;
 refreshMenus();
 hud();
}
function dragControl(element,id,enabled=()=>true){
 element.draggable=false;
 element.ondragstart=e=>e.preventDefault();
 element.onpointerdown=down=>{
  if(down.pointerType==='touch'||!down.isPrimary||down.button!==0||!enabled()||!id||Object.hasOwn(FIXED_BINDINGS,id))return;
  // Skills scroll inside the fixed dialog; settings scroll the dialog itself.
  const panel=element.closest('#skillsPanel, .game-window'),scope=new AbortController();
  const options={signal:scope.signal};
  let ghost=null,target=null,x=down.clientX,y=down.clientY;
  function highlight(){
   target?.classList.remove('binding-hover');
   target=document.elementFromPoint(x,y)?.closest('#bindingRows .key-cap:not(:disabled)');
   target?.classList.add('binding-hover');
  }
  function finish(){
   scope.abort();ghost?.remove();target?.classList.remove('binding-hover');
  }
  function showGhost(){
   if(!ghost){
    const art=controlArt(id);
    ghost=document.createElement(art.icon?'img':'span');
    if(art.icon)ghost.src=art.icon;else ghost.textContent=art.label;
    ghost.className='binding-ghost';ghost.setAttribute('aria-hidden','true');
    document.body.append(ghost);
   }
   ghost.style.transform='translate('+ (x+10)+'px,'+(y+10)+'px)';
  }
  window.addEventListener('pointermove',e=>{
   if(e.pointerId!==down.pointerId)return;
   x=e.clientX;y=e.clientY;
   if(!ghost&&Math.hypot(x-down.clientX,y-down.clientY)<4)return;
   showGhost();
   highlight();
  },options);
  window.addEventListener('wheel',e=>{
   if(!panel||e.ctrlKey||!e.deltaY)return;
   showGhost();
   e.preventDefault();
   const unit=e.deltaMode===1?16:e.deltaMode===2?panel.clientHeight:1;
   panel.scrollTop+=e.deltaY*unit;
   highlight();
  },{capture:true,passive:false,signal:scope.signal});
  window.addEventListener('pointerup',e=>{
   if(e.pointerId!==down.pointerId)return;
   const key=ghost&&document.elementFromPoint(e.clientX,e.clientY)?.closest('#bindingRows .key-cap:not(:disabled)');
   if(ghost){
    const suppress=click=>{click.preventDefault();click.stopImmediatePropagation();};
    window.addEventListener('click',suppress,true);
    setTimeout(()=>window.removeEventListener('click',suppress,true),0);
   }
   finish();
   if(key)placeKeyboardControl(id,key.dataset.code);
  },options);
  window.addEventListener('pointercancel',finish,options);
  window.addEventListener('blur',finish,options);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')finish();},options);
 };
}
function wireSkillIcon(card,id){
 const icon=card.querySelector('img');
 icon.title='단축키에 배정';
 dragControl(icon,keyboardControl(id),()=>canEquipQuick(id));
 icon.onclick=()=>{
  if(!canEquipQuick(id))return;
  selectedQuickSkill=keyboardControl(id);renderKeyboard();
 };
}
function renderKeyboard(){
 const board=$('bindingRows'),inSkills=menuOpen==='skills';
 (inSkills?$('skillQuickDock'):$('settings-keys')).append(board);
 board.replaceChildren();
 const hint=document.createElement('p');
 hint.className='keyboard-hint';
 hint.textContent=selectedQuickSkill?controlArt(selectedQuickSkill).label+'을 배치할 키를 선택하세요.':'아이콘을 키로 끌거나, 아이콘과 키를 차례로 누르세요. 지정한 키를 우클릭하면 해제됩니다.';
 board.append(hint);
 const keys=document.createElement('div');keys.className='key-layout';
 for(const codes of keyboardRows){
  const row=document.createElement('div');row.className='key-row';
  for(const code of codes){
   const control=controlOnKey(code),key=document.createElement('button');
   const art=control?controlArt(control):null;
   key.type='button';key.className='key-cap';key.dataset.code=code;
   const name=code==='Space'?'Space':code==='Escape'?'Esc':keyName(code);
   key.title=name+(art?' · '+art.label:' · 빈 키');key.setAttribute('aria-label',key.title);
   const legend=document.createElement('small');legend.textContent=name;key.append(legend);
   if(art?.icon){const img=document.createElement('img');img.src=art.icon;img.alt='';img.draggable=false;key.append(img);}
   else if(art){const span=document.createElement('span');span.textContent=art.label;key.append(span);}
   key.disabled=code==='Escape';
   if(control)dragControl(key,control);
   key.oncontextmenu=e=>{e.preventDefault();if(clearKeyboardKey(code)){selectedQuickSkill=null;refreshMenus();hud();}};
   key.onclick=()=>{if(selectedQuickSkill)placeKeyboardControl(selectedQuickSkill,code);else if(control){selectedQuickSkill=control;renderKeyboard();}};
   row.append(key);
  }
  keys.append(row);
 }
 board.append(keys);
 if(inSkills)return;
 const palette=document.createElement('div');palette.className='key-palette';
 for(const id of ['basic','talk','potion',...['left','right','jump','dropThrough','skills','equipment','inventory','stats'].filter(id=>bindings[id]===null),...Object.keys(SKILLS).filter(id=>p.skills[id]),...activeJobSkills().filter(id=>p.jobSkills[id])]){
  const control=keyboardControl(id),art=controlArt(control),btn=document.createElement('button');
  btn.type='button';btn.title=art.label;
  if(art.icon){const img=document.createElement('img');img.alt='';img.src=art.icon;btn.append(img);}
  btn.append(art.label);
  dragControl(btn,control);btn.onclick=()=>{selectedQuickSkill=control;renderKeyboard();};palette.append(btn);
 }
 board.append(palette);
}
function resetQuickbarView(){selectedQuickSkill=null;renderExtraSlots();}
const quickButtons=[];
// The cue and tooltip share one label. A pending follow-up outranks the
// displayed cooldown only while the same skill key has a second action.
function followUpKey(id){
 switch(id){
  case 'shadowLegion':return isShadowArcher()&&projectiles.some(r=>r.kind===id&&r.phase==='hunt')&&'일제';
  case 'archangel':return isPaladin()&&arch.remaining>0&&'심판';
  case 'qiVortex':return isQiMaster()&&projectiles.some(r=>r.kind===id&&!r.pulling&&r.life>0)&&'흡입';
  case 'energyPalm':return isQiMaster()&&energyPalmTime>0&&equippedWeapon()&&
   (!action||action.kind==='basic'||action.kind===id)&&'방출';
  case 'moonGlaive':return isBladeDancer()&&activeGlaive&&!activeGlaive.recall&&
   ['windup','out','spin'].includes(activeGlaive.phase)&&'분열';
  case 'redline':
   if(action?.kind===id&&action.firedAt==null&&action.pins>0)
    return action.elapsed>=redlinePins[2]&&action.elapsed<redlinePins[2]+redlineWindow?'강타':'발사';
   break;
  case 'ironGrab':return isBreaker()&&action?.kind===id&&action.phase==='launch'&&
   action.elapsed>=grabWindup&&!action.selfRequested&&'이동';
  case 'samgwi':return isYokai()&&samgwiCast&&samgwiCast.t>=4.79&&samgwiCast.burst==null&&'폭발';
  case 'frostNova':return iceShield&&!action&&cool<=0&&equippedWeapon()&&'파열';
  case 'siegeMode':return (action?.kind===id||action?.resumeSiege)&&'해제';
 }
}
const followUpNames={일제:'일제 사격',심판:'심판의 빛',흡입:'적 끌어당기기',방출:'연속 기공파 방출',분열:'비검 분열',
 발사:'대못 발사',강타:'세 번째 대못 발사',이동:'적에게 이동',폭발:'합격 폭발',파열:'얼음 방패 폭발',해제:'시즈모드 해제'};
function updateExtraSlots(){
 for(const b of quickButtons){
  const code=b.dataset.code;
  const control=controlOnKey(code);
  const legacy=/^job[1-9]\d*$/.test(control)?activeJobSkills()[Number(control.slice(3))-1]:control;
  const job=legacy&&activeJobSkills().includes(legacy);
  const source=firstRowActions.includes(legacy)?$(SLOT_IDS[legacy]):null;
  const path=source?source.querySelector('img').getAttribute('src'):job?jobSkillIcon(legacy):null;
  const img=b.querySelector('img');
  if(path&&img.getAttribute('src')!==path)img.src=path;
  img.hidden=!path;
  const orbit=legacy==='cardOrbit'&&projectiles.find(r=>r.kind==='orbitDeck'&&r.life>0);
  const revelationReady=legacy==='holyRevelation'&&['summon','hunt'].includes(holyState.revelation?.phase);
  const titanReady=legacy==='royalTitan'&&isMechanic()&&titanCanFinish();
  const finish=job&&p.hp>0&&p.jobSkills?.[legacy]&&followUpKey(legacy);
  const cd=job?jobCooldowns[legacy]:legacy==='rock'?rockCool:legacy==='punch'?skillCool:legacy==='highJump'?jumpCool:0;
  const locked=(job||SKILLS[legacy])&&!canEquipQuick(legacy);
  b.classList.toggle('locked',Boolean(locked));
  b.querySelector('.slot-state').textContent=finish?finish:titanReady?'총공격':revelationReady?'회수':orbit?'일제 '+orbit.slots.length:cd>0?cd.toFixed(1):locked?'·':'';
  b.querySelector('.slot-rank').textContent=legacy==='spiralDash'?spiralCharges()+'/3':legacy==='potion'?p.potions:'';
  b.title=(job?JOB_SKILLS[legacy].name:ACTION_NAMES[legacy]||'빈 슬롯')+' · '+keyName(code)+(finish?' · 다시 눌러 '+followUpNames[finish]:'');
  b.setAttribute('aria-label',b.title);
 }
}
function renderExtraSlots(){
 $('quickbarRows').value=String(quickConfig.displayRows);
 const bar=$('extraQuickbar');
 bar.hidden=false;bar.replaceChildren();quickButtons.length=0;
 const rows=['ZXCVBN','ASDFGH','QWERTY','123456'].slice(0,quickConfig.displayRows).reverse();
 for(const key of rows.join('')){
  const b=document.createElement('div');b.className='slot';
  b.innerHTML='<kbd></kbd><img alt="" hidden><span class="slot-state"></span><span class="slot-rank"></span>';
  b.dataset.code=(/[0-9]/.test(key)?'Digit':'Key')+key;
  b.querySelector('kbd').textContent=key;
  bar.append(b);quickButtons.push(b);
 }
 updateExtraSlots();
}
$('quickbarRows').value=String(quickConfig.displayRows);
$('quickbarRows').onchange=()=>{
 quickConfig.displayRows=Number($('quickbarRows').value);save();renderExtraSlots();refreshMenus();
};
renderExtraSlots();
refreshMenus();hud();

$('touchSkillToggle').onclick=()=>{
 const list=$('touchSkillList');
 if(!started||menuOpen)return;
 list.hidden=!list.hidden;
 if(list.hidden)return;
 list.replaceChildren();
 for(const id of ['talk','potion',...Object.keys(SKILLS).filter(id=>p.skills[id]),...activeJobSkills().filter(id=>p.jobSkills[id])]){
  const art=controlArt(keyboardControl(id)),button=document.createElement('button'),img=document.createElement('img');
  img.src=art.icon;img.alt='';button.append(img,art.label);
  button.onclick=()=>{list.hidden=true;ACTIONS[keyboardControl(id)]?.();};
  if(id==='constellation'||id==='skyBomb'||id==='chargeShot'){
   button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);withScholarInput(e.pointerId,()=>castJobSkill(id));};
   button.onpointerup=button.onpointercancel=e=>{releaseScholarInput(e.pointerId);list.hidden=true;};
   button.onclick=e=>{if(e.detail===0){castJobSkill(id);list.hidden=true;}};
  }
  list.append(button);
 }
};
