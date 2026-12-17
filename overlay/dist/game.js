'use strict';
const $=id=>document.getElementById(id),c=$('world'),ctx=c.getContext('2d');
const playerWalkSpeed=260;
const W=1280,H=720,GROUND=574,DEFAULT_WORLD_WIDTH=3500, SAVE='little-leaf-v1';c.width=W;c.height=H;
let WORLD=DEFAULT_WORLD_WIDTH;
const CHARACTER_SLOT_COUNT=5;
const DEFAULT_CUSTOM={name:'새싹',hair:'#654b49',outfit:'#7c9f83',style:0,gender:'male'};
const DEFAULT_PLAYER={x:200,y:GROUND,vx:0,vy:0,dir:1,hp:100,level:1,xp:0,kills:0,potions:5,kingTokens:0,claimed:false,skillLearned:false,mp:null,map:0,mapKills:null,rewards:null};
let activeCharacterSlot=0,custom,p,characterCreated;
let started=false,cam=0,time=0,attack=0,cool=0,immune=0,toastTimer=0,skillCool=0,action=null;

function characterSlotKey(index){return index===0?SAVE:SAVE+'-slot-'+index;}
// Pre-v2 saves used these six retired archer field indices in both quest arrays.
const retiredArcherIndices=[19,21,22,24,25,26];
const MAP_LAYOUT_VERSION=2;
function migrateSavedMaps(player){
 if((player.mapLayoutVersion??1)>=MAP_LAYOUT_VERSION)return;
 const oldMap=Number(player.map)||0;
 // A character on a retired field returns to the preceding surviving field.
 player.map=oldMap-retiredArcherIndices.filter(index=>index<=oldMap).length;
 for(const key of ['mapKills','rewards','questAccepted']){
  if(Array.isArray(player[key]))player[key]=player[key].filter((_,index)=>!retiredArcherIndices.includes(index));
 }
 player.mapLayoutVersion=MAP_LAYOUT_VERSION;
}
function readCharacterSlot(index,includeDraft=false){
 try {
  const saved=JSON.parse(localStorage.getItem(characterSlotKey(index)));
  if(!saved?.custom||!saved.p||(!includeDraft&&saved.characterCreated===false))return null;
  migrateSavedMaps(saved.p);
  return saved;
 } catch {return null;}
}
function deleteCharacterSlot(index){
 if(started||!Number.isInteger(index)||index<0||index>=CHARACTER_SLOT_COUNT)return false;
 try {localStorage.removeItem(characterSlotKey(index));}
 catch {return false;}
 // Prevent a later pagehide save from restoring the deleted active slot.
 if(activeCharacterSlot===index){
  activeCharacterSlot=null;
  characterCreated=false;
 }
 return true;
}
function restoreCharacterSlot(index,includeDraft=false){
 const saved=readCharacterSlot(index,includeDraft);
 activeCharacterSlot=index;
 characterCreated=Boolean(saved&&saved.characterCreated!==false);
 custom={...DEFAULT_CUSTOM,...saved?.custom};
 if(custom.gender!=='female')custom.gender='male';
 p={...DEFAULT_PLAYER,directKeys:!saved,...saved?.p,prideStacks:0,prideRemaining:0,x:200,y:GROUND,vx:0,vy:0};
}
restoreCharacterSlot(0,true);
const MAPS=[
 {name:'바람이 머무는 숲',range:'Lv.1–4',min:1,mob:'풀방울',hp:36,xp:20,touch:12,goal:5,reward:70,platforms:[{x:580,y:455,w:235},{x:940,y:363,w:200},{x:1360,y:450,w:270},{x:1800,y:365,w:240},{x:2200,y:460,w:200},{x:2670,y:400,w:220}]},
 {name:'햇살 버섯숲',range:'Lv.4–8',min:4,mob:'버섯방울',hp:84,xp:65,touch:16,goal:8,reward:150,platforms:[{x:560,y:454,w:270},{x:870,y:350,w:260},{x:1240,y:454,w:260},{x:1560,y:350,w:270},{x:1930,y:454,w:300},{x:2290,y:350,w:270},{x:2680,y:450,w:300}]},
 {name:'별빛 수정숲',range:'Lv.8–10',min:8,mob:'수정방울',hp:120,xp:110,touch:20,goal:8,reward:250,platforms:[{x:550,y:454,w:280},{x:720,y:350,w:260},{x:1180,y:454,w:290},{x:1350,y:350,w:270},{x:1800,y:454,w:260},{x:1990,y:350,w:280},{x:2500,y:454,w:280},{x:2710,y:350,w:300}]},
 {name:'노을 단풍길',range:'Lv.16–24',min:16,mob:'단풍방울',hp:235,xp:225,touch:28,goal:10,reward:550,platforms:[{x:590,y:454,w:270},{x:810,y:346,w:300},{x:1310,y:432,w:320},{x:1910,y:454,w:290},{x:2150,y:341,w:280},{x:2690,y:442,w:310}]},
 {name:'달빛 정원',range:'Lv.25–30',min:25,mob:'달꽃방울',hp:345,xp:350,touch:35,goal:12,reward:900,platforms:[{x:560,y:452,w:270},{x:700,y:350,w:300},{x:1170,y:448,w:270},{x:1380,y:330,w:300},{x:1810,y:452,w:290},{x:2040,y:340,w:290},{x:2620,y:430,w:320}]},
 {name:'새싹 전직 마을',range:'Lv.10+',min:10,platforms:[]}
];
const JOB_GATE = 5;
const ROUTE_CONTENT = {
 warrior: {
  room: '철벽성 기사단 접견실', colors: ['#343147','#88758a','#dfa069'],
  fields: [
   ['신병 훈련장','목검 훈련인형'], ['성벽 순찰로','성벽 도깨비'],
   ['기사단 무기고','살아난 투구'], ['대장간 골목','불씨 갑옷'],
   ['해자 다리','해자 진흙괴물'], ['외성 관문','녹슨 파수병'],
   ['폐성 지하통로','쇠사슬 망령'], ['깃발 회랑','검은 갑옷 기사'],
   ['왕실 결투장','결투장 파수꾼'], ['철왕의 성채','철왕의 근위병']
  ]
 },
 archer: {
  room: '깊은숲 사냥꾼 오두막', colors: ['#163745','#36745e','#bed085'],
  fields: [
   ['고사리 오솔길','가시 토끼'], ['이끼 바위숲','이끼 딱정벌레'],
   ['뿌리 협곡','뿌리벌레'], ['고목의 심장부','고목 파수꾼']
  ]
 },
 mage: {
  room: '아스트라 마법도시 전직 연구실', colors: ['#261f49','#5f529a','#91dcfd'],
  fields: [
   ['마력등 광장','길 잃은 마력불꽃'], ['부유 상점가','장난감 골렘'],
   ['연금술 골목','새어 나온 물약괴물'], ['룬 문자 도서관','날아다니는 마도서'],
   ['수정 온실','수정 덩굴정령'], ['마력 수로','마력 거품정령'],
   ['떠 있는 탑길','공중 수정구'], ['별빛 관측소','별무늬 골렘'],
   ['뒤틀린 시계탑','시계태엽 망령'], ['마력핵 봉인실','봉인실 파수꾼']
  ]
 }
};
ROUTE_CONTENT.water={room:'우부야시키 저택',colors:['#3d4669','#714e62','#f3aabd'],fields:[['벚꽃 수련뜰','갈퀴손 혈귀'],['물안개 나루','안개 정령'],['대숲 수로','두뿔 혈귀'],['차가운 여울','여울 정령'],['폭포 회랑','폭포 정령'],['물거울 연못','긴머리 혈귀'],['달그림자 계단','달빛 정령'],['푸른 소용돌이','소용돌이 정령'],['새벽 물길','새벽 정령'],['청류의 성소','외뿔 혈귀']]};
const ROUTES = {};
// Every job uses the same four hunting tiers. Keep saved map indices stable.
const ROUTE_STAGES=[0,2,5,9];
const ROUTE_LEVELS=[10,15,20,25];
const ROUTE_FIELDS={};
const routeEnd=job=>ROUTE_FIELDS[job]?.at(-1);
const routeAtLevel=(job,level)=>ROUTE_FIELDS[job][ROUTE_LEVELS.findLastIndex(min=>min<=level)];
MAPS[JOB_GATE].name = '파란 포탈의 갈림길';
const TRAINING_FIELD_WIDTH=4025;
const trainingTiers=[
 {offset:0,widths:[360,230,300],size:93},
 {offset:60,widths:[295,380,220],size:86},
 {offset:-35,widths:[410,255,340],size:100},
 {offset:25,widths:[320,430,280],size:107}
];
const warriorFields=[
 {art:'yard',name:'훈련관 로웬'},
 {art:'armory',name:'훈련관 미라'},
 {art:'gate',name:'훈련관 가렌'},
 {art:'citadel',name:'수석 훈련관 이셀'}
];
// Match the visible standing height despite different transparent margins in the atlases.
const fighterFields=[
 {art:'court',name:'권법 교관 마루',spriteScale:231/200},
 {art:'bamboo',name:'봉술 교관 미루',spriteScale:233/228},
 {art:'pass',name:'각법 교관 하늬',spriteScale:226/224},
 {art:'peak',name:'장법 교관 태산',spriteScale:234/217}
];
const archerFields=[
 {art:'trail',name:'추적자 여울',size:80},
 {art:'moss',name:'정찰꾼 모건',size:83},
 {art:'ravine',name:'길잡이 라라',size:80},
 {art:'heart',name:'고목지기 에른',size:100}
];
const mageFields=[
 {art:'plaza',name:'등불지기 단비',size:73},
 {art:'alley',name:'연금술사 마고',size:79},
 {art:'canal',name:'수로 정비사 로안',size:81},
 {art:'vault',name:'봉인술사 하겐',size:105}
];
// Surface fractions register the walkable edges of the extracted night terrain.
const waterFieldScenery=[
 {art:'courtyard',oni:{height:104,reach:67},name:'전령 꺾쇠까마귀',npcHeight:65,floorSurface:16/88,ledgeSurface:13/92},
 {art:'bamboo',oni:{height:90,reach:65},name:'정찰 꺾쇠까마귀',npcHeight:48,floorSurface:17/98,ledgeSurface:12/94},
 {art:'village',oni:{height:110,reach:73},name:'우편 꺾쇠까마귀',npcHeight:67,floorSurface:7/86,ledgeSurface:14/104},
 {art:'sanctuary',npcSprite:'senior-crow',oni:{height:103,reach:67},name:'선임 꺾쇠까마귀',npcHeight:82,floorSurface:13/112,ledgeSurface:19/97}
].map(scene=>({...scene,job:'water'}));
function trainingPlatforms(field,width){
 const ledges=[];
 for(let bank=0;bank<4;bank++){
  const center=790+bank*(width-1250)/3+field.offset;
  const direction=bank%2?-1:1;
  for(let tier=0;tier<3;tier++){
   const width=field.widths[(tier+bank)%3];
   ledges.push({x:center+direction*tier*140-width/2,y:GROUND-105*(tier+1),w:width});
  }
 }
 return ledges;
}
function trainingFieldImage(field,part){
 const asset=part==='instructor'?(field.npcSprite??part):part;
 return typeof Image==='undefined'?null:portraitLayer(asset,field.job+'-fields/'+field.art);
}
function fieldLedgePart(field,width){
 if(field.job==='water')return 'ledge';
 if(field.job==='mage')return width<290?'ledge0':'ledge1';
 return width<260?'ledge0':width<360?'ledge1':'ledge2';
}
function registerRoute(job,{room,fields}){
 const start = MAPS.length;
 ROUTES[job] = start;
 ROUTE_FIELDS[job]=[];
 MAPS.push({name:room, range:'Lv.10+', min:10, job, room:true, width:2450, platforms:[]});
 const compact=fields.length===ROUTE_LEVELS.length;
 fields.forEach(([name,mob], index) => {
  const stage=compact?ROUTE_STAGES[index]:index;
  const step=ROUTE_STAGES.indexOf(stage);
  if(step>=0)ROUTE_FIELDS[job][step]=MAPS.length;
  const min=step<0?10+stage*2:ROUTE_LEVELS[step];
  const art=({warrior:warriorFields,fighter:fighterFields,archer:archerFields,mage:mageFields})[job]?.[step];
  const fieldArt=art?{...trainingTiers[step],...art,job}:null;
  const width=fieldArt?TRAINING_FIELD_WIDTH:DEFAULT_WORLD_WIDTH;
  const platforms = fieldArt?trainingPlatforms(fieldArt,width):Array.from({length:5}, (_, i) => ({
   x:525+i*505+(stage*73+i*49)%170,
   y:job==='warrior' ? 465-(stage+i)%3*21 : 455-(stage+i*2)%4*34,
   w:(job==='warrior'?285:190)+(stage*31+i*27)%100
  }));
  const scenery=job==='water'?waterFieldScenery[step]:fieldArt;
  MAPS.push({name,mob,job,stage,min,fieldArt,scenery,monsterArt:fieldArt??scenery,width,range:'Lv.'+min+'–'+(step===3?30:min+4),
   hp:118+stage*23,xp:150+stage*27,touch:18+stage*2,
   goal:6+Math.floor(stage/2),reward:220+stage*60,platforms});
 });
}
for(const [job,route] of Object.entries(ROUTE_CONTENT))registerRoute(job,route);
const KING_MAP_WIDTH=Math.round(DEFAULT_WORLD_WIDTH/3);
const KING_COURT=MAPS.length;
MAPS.push({name:'킹슬라임의 뜰',music:'kingCourt',width:KING_MAP_WIDTH,range:'Lv.30 · 보스',min:30,hp:125,xp:0,touch:12,platforms:[]});
const KING_LOBBY=MAPS.length;
MAPS.push({name:'킹슬라임 원정 쉼터',music:'expedition',width:KING_MAP_WIDTH,range:'Lv.30',min:30,platforms:[]});
ROUTE_CONTENT.fighter={room:'솔바람 도장',colors:['#354b55','#769587','#edcd91'],fields:[
 ['돌마당 수련터','돌주먹 오소리'],['대숲 오솔길','대나무봉 원숭이'],['바람고개','돌려차기 두루미'],['천붕 봉우리','철장 불곰']
]};
registerRoute('fighter',ROUTE_CONTENT.fighter);
const KING_WELCOME=MAPS.length;
const WELCOME_MENTOR_X=790;
let secondJobTestVisit=null;
function welcomeSelectionReady(){return inAdvancementRoom()&&kingExitUnlocked();}
function visitSecondJobMentorForTest(job){
 if(!TEST_JOB_RESELECT||!started||menuOpen!=='settings'||!Object.hasOwn(JOBS,job))return false;
 const returnMap=secondJobTestVisit?.returnMap??kingFight?.returnMap??(inAdvancementRoom()?KING_LOBBY:p.map);
 if(p.level<30){p.level=30;p.xp=0;}
 resetCardTempo();
 if(p.job!==job){
  setFirstJob(job);
  restoreCharacterQuickbar();
 }else p.secondJob=null;
 p.hp=maxHP();p.mp=maxMP();
 p.kingTokens=Math.max(p.kingTokens||0,KING_TOKEN_GOAL);
 jobCooldowns={};cool=0;skillCool=0;rockCool=0;jumpCool=0;
 closeMenu();
 prepareChangedPlayerArt();
 const compatibleReturn=MAPS[returnMap]?.job&&MAPS[returnMap].job!==job?KING_LOBBY:returnMap;
 loadMap(advancementRoom(job),false,{returnMap:compatibleReturn});
 p.x=WELCOME_MENTOR_X-85;p.dir=1;cam=cameraForPlayer();
 hud();msg(MENTORS[job].name+' 가까이에서 대화 키를 눌러 주세요.');
 return true;
}
MAPS.push({name:'새벽의 마중뜰',range:'Lv.30',music:'expedition',width:KING_MAP_WIDTH,min:30,platforms:[]});
const CAPITAL_ROAD=MAPS.length;
for(const [stage,[name,mob,hp,xp,touch]] of [
 ['산들보리 들길','갈기 들여우',730,320,28],
 ['물안개 돌다리','이끼등 돌거북',890,365,30],
 ['왕도 성벽길','낡은 성벽 파수석',1080,410,32]
].entries()){
 const width=2400;
 const ledges=[[660,450,270],[1040,365,300],[1510,455,280],[1820,355,250]];
 MAPS.push({name,mob,hp,xp,touch,width,min:30,range:'Lv.30+',capitalStage:stage,
  platforms:ledges.map(([x,y,w],i)=>({x:x+stage*(i%2?45:-35),y:y-stage*(i%2?0:8),w}))});
}
const CAPITAL_GATE=MAPS.length;
MAPS.push({name:'수도 정문 광장',range:'Lv.30+',min:30,width:1500,capitalStage:3,platforms:[]});
const GIYU_TRAINING=MAPS.length;
MAPS.push({name:'기유의 물안개 수련터',range:'Lv.30',music:'expedition',width:KING_MAP_WIDTH,min:30,platforms:[]});
function advancementRoom(job){return job==='water'?GIYU_TRAINING:KING_WELCOME;}
function inAdvancementRoom(){return p.map===KING_WELCOME||p.map===GIYU_TRAINING;}
const PORTAL_X=430;
const isSafeMap=()=>p.map===CAPITAL_GATE||inAdvancementRoom()||p.map===JOB_GATE||p.map===KING_COURT||p.map===KING_LOBBY||MAPS[p.map].room;
function nextMapIndex(){
 const map=MAPS[p.map];
 if(inAdvancementRoom()&&p.secondJob)return CAPITAL_ROAD;
 if(map.capitalStage!=null)return p.map<CAPITAL_GATE?p.map+1:undefined;
 if(map.job){
  if(p.job!==map.job)return;
  const fields=ROUTE_FIELDS[map.job];
  if(map.room)return fields[0];
  return fields[fields.indexOf(p.map)+1]??KING_LOBBY;
 }
 return ({0:1,1:2,2:JOB_GATE,3:4})[p.map];
}
function previousMapIndex(){
 const map=MAPS[p.map];
 if(map.capitalStage!=null)return p.map===CAPITAL_ROAD?advancementRoom(p.job):p.map-1;
 if(inAdvancementRoom())return secondJobTestVisit?.returnMap??KING_LOBBY;
 if(p.map===KING_COURT)return kingExitUnlocked()?advancementRoom(p.job):(kingFight?.returnMap??KING_LOBBY);
 if(p.map===KING_LOBBY)return routeEnd(p.job);
 if(map.job){
  if(map.room)return JOB_GATE;
  const fields=ROUTE_FIELDS[map.job];
  return fields[fields.indexOf(p.map)-1]??ROUTES[map.job];
 }
 return ({1:0,2:1,3:JOB_GATE,4:3,[JOB_GATE]:2})[p.map];
}
function nearbyMentor(){
 const {job,room}=MAPS[p.map];
 return room&&Math.abs(MENTORS[job].x-p.x)<125 ? job : null;
}
function enterJobRoute(job){
 if(!started||p.map!==JOB_GATE||menuOpen!=='portal'||p.level<10||
    !Object.hasOwn(ROUTES,job)||(p.job&&p.job!==job))return false;
 if(job==='fighter'){for(const view of ['side','field-walk','field-jump','field-basic','field-rock','field-punch'])fighterImage(view);fighterImage('motion');fighterImage('front');fighterImage('skills');fighterImage('belt');fighterImage('chain');fighterImage('gale');fighterImage('flashStep');fighterImage('skybreaker');fighterImage('flash-fx');fighterImage('sky-fx');fighterImage('gale-trail');fighterImage('chain-impact');}
 closeMenu();
 loadMap(ROUTES[job]);
 msg(MAPS[p.map].name);
 return true;
}
function interactPortal(){
 if(started&&!menuOpen&&p.map===JOB_GATE&&Math.abs(p.x-PORTAL_X)<240){
  if(p.job==='water')return msg('탄지로는 벚꽃 포탈을 이용해 주세요.');
  openMenu('portal');
 }
}
c.onclick=event=>{
 const rect=c.getBoundingClientRect();
 const scale=Math.min(rect.width/W,rect.height/H);
 const x=(event.clientX-rect.left-(rect.width-W*scale)/2)/scale+Math.floor(cam/2)*2;
 const y=(event.clientY-rect.top-(rect.height-H*scale)/2)/scale;
 if(p.map===JOB_GATE&&Math.abs(x-1060)<60&&y>=GROUND-156&&y<=GROUND){enterSakura();return;}
 if(Math.abs(x-PORTAL_X)<=86&&y>=GROUND-220&&y<=GROUND)interactPortal();
};
const maxMP=()=>50+(p.level-1)*10+(p.job==='mage'?40+(p.jobSkills?.wisdom||0)*25:0)+(equippedWeapon()?.mp??0)+statValue('spirit')*3+(isQiMaster()?qiCycleMaxMP(p.jobSkills?.qiCycle||0):0)+seasonCrownMP()+(tailMastered()?500:0)+(isDruid()?druidGardenMP():0)+(yokaiBondMastered()?500:0)+(isTanjiro()&&p.jobSkills?.slayerPride===JOB_SKILLS.slayerPride.max?300:0);
const SKILLS={punch:{name:'정권지르기',max:4,min:2,mp:20},rock:{name:'돌 던지기',max:4,min:2,mp:15},highJump:{name:'하이점프',max:1,min:9,mp:0}};
const FIXED_BINDINGS={settings:'Escape'};
const MENU_ACTIONS=new Set(['settings','equipment','inventory','skills','stats']);
const firstRowActions=['basic','punch','rock','highJump','potion','talk'];
const quickKeys=[...firstRowActions,...Array.from({length:12},(_,i)=>'quick'+(i+7))];
const quickDefaults=Object.fromEntries(quickKeys.slice(6).map((id,i)=>[id,i<10?'Digit'+((i+1)%10):i===10?'KeyB':'KeyN']));
function defaultQuickbar(){return {rows:1,slots:[...firstRowActions]};}
function legacyQuickbar(){
 try{
  const old=JSON.parse(localStorage.getItem('little-leaf-quickbar'));
  if(Array.isArray(old?.actions))return old.version===2?{rows:old.rows,slots:old.actions}:
   {rows:1+(Number(old.rows)||0),slots:[...firstRowActions,...old.actions.slice(0,12)]};
 }catch{}
 return null;
}
let quickConfig=defaultQuickbar();
const mobileQuickbar=Boolean(window.matchMedia?.('(pointer: coarse)').matches||window.navigator?.maxTouchPoints>0);
function quickSkillAt(index){
 const id=quickConfig.slots[index];
 return /^job[1-9]\d*$/.test(id)?activeJobSkills()[Number(id.slice(3))-1]:id;
}
function addLearnedQuickSkill(id){
 if(!SKILLS[id]&&!activeJobSkills().includes(id))return false;
 let index=quickKeys.findIndex((_,i)=>quickSkillAt(i)===id);
 if(index<0){
  index=quickKeys.findIndex((_,i)=>!quickConfig.slots[i]);
  if(index<0)index=quickKeys.findIndex((_,i)=>{
   const current=quickSkillAt(i);
   return !firstRowActions.includes(current)&&!activeJobSkills().includes(current)||
    quickKeys.some((_,earlier)=>earlier<i&&quickSkillAt(earlier)===current);
  });
  if(index<0)return false;
  quickConfig.slots[index]=id;
 }else if(index<quickConfig.rows*6)return false;
 quickConfig.rows=Math.max(quickConfig.rows,Math.floor(index/6)+1);
 return true;
}
function restoreCharacterQuickbar(){
 // Migrate the old shared layout only for characters that existed before this format.
 if(characterCreated&&!p.quickbarVersion){
  const legacy=legacyQuickbar()??defaultQuickbar();
  p.desktopQuickbar??={rows:legacy.rows,slots:legacy.slots.slice(0,18)};
  p.mobileQuickbar??={rows:legacy.rows,slots:legacy.slots.slice(0,18)};
 }
 const saved=mobileQuickbar?p.mobileQuickbar:p.desktopQuickbar;
 const config=Array.isArray(saved?.slots)?saved:defaultQuickbar();
 quickConfig={displayRows:[1,2,3,4].includes(config.displayRows)?config.displayRows:4,rows:Math.min(3,Math.max(1,Number(config.rows)||1)),slots:config.slots.slice(0,18)};
 p.quickbarVersion=1;
 if(!mobileQuickbar)p.desktopQuickbar=quickConfig;
 const learned=[...Object.keys(SKILLS).filter(id=>p.skills[id]),...activeJobSkills().filter(id=>p.jobSkills[id])];
 for(const id of learned)if(!saved?.learned?.includes(id))addLearnedQuickSkill(id);
 quickConfig.learned=learned;
 if(mobileQuickbar)p.mobileQuickbar=quickConfig;
}
function learnedQuickSkill(id){
 if(!SKILLS[id]&&!activeJobSkills().includes(id))return;
 if(!quickConfig.learned.includes(id))quickConfig.learned.push(id);
 if(addLearnedQuickSkill(id)&&typeof renderExtraSlots==='function')renderExtraSlots();
}
function quickAction(index){
 if(index>=quickConfig.rows*6)return null;
 return quickConfig.slots[index];
}
const jobSkillSets=[...Object.values(JOBS).map(job=>job.skills),
 [...JOBS.mage.skills,...yokaiSkills],[...JOBS.mage.skills,...scholarSkills],[...JOBS.mage.skills,...druidSkills],[...JOBS.mage.skills,...elementalSkills],[...JOBS.warrior.skills,...darkKnightSkills],[...JOBS.fighter.skills,...qiMasterSkills],[...JOBS.fighter.skills,...wildcardSkills],[...JOBS.fighter.skills,...breakerSkills]];
const jobControlCount=Math.max(8,...jobSkillSets.map(skills=>skills.filter(id=>JOB_SKILLS[id].type==='active').length));
const jobControls=Array.from({length:jobControlCount},(_,i)=>'job'+(i+1));
const DEFAULT_BINDINGS={left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',dropThrough:'ArrowDown',basic:'KeyX',punch:'KeyC',rock:'KeyZ',highJump:'KeyV',talk:'Space',potion:'KeyH',...FIXED_BINDINGS,skills:'KeyK',equipment:'KeyO',inventory:'KeyI',stats:'KeyP',...Object.fromEntries(jobControls.map(id=>[id,null])),job1:'KeyA',job2:'KeyS',job3:'KeyD',job4:'KeyF',job5:'KeyG',job6:'KeyR',job7:null,job8:'KeyT',...quickDefaults};
const skillBudget=()=>Math.max(0,Math.min(10,p.level)-1);
let bindings={...DEFAULT_BINDINGS},menuOpen=null,capturing=null;
const validKey=code=>/^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space)$/.test(code);

function initializeCharacterState(){
 resetDruidGarden();
 resetDruidLink();resetWorldTree();resetScholarFlight();if(typeof holyState!=='undefined')resetHoly();
 p.level=Math.max(1,Math.min(isQiMaster()?70:characterLevelCap(),Number(p.level)||1));p.map=Math.max(0,Math.min(MAPS.length-1,Math.floor(Number(p.map))||0));if(p.level<MAPS[p.map].min&&!MAPS[p.map].job)p.map=0;
 initJobState();initializeSeasonCrownState();initializeStats();initializeLoot();
 if(p.map===KING_COURT||(p.map===KING_LOBBY&&!p.job))p.map=p.job?KING_LOBBY:JOB_GATE;
 p.kingTokens=Math.max(0,Math.floor(Number(p.kingTokens)||0));
 if ((p.map===3||p.map===4) && p.job) p.map=routeAtLevel(p.job,p.level);
 if (p.map===3||p.map===4) p.map=p.level>=10?JOB_GATE:0;
 if (MAPS[p.map].job && (p.job ? p.job!==MAPS[p.map].job : !MAPS[p.map].room)) p.map=JOB_GATE;
 const savedMap=MAPS[p.map];
 if(savedMap.job&&!savedMap.room&&(!ROUTE_STAGES.includes(savedMap.stage)||p.level<savedMap.min)){
  p.map=routeAtLevel(p.job,p.level);
 }
 p.hp=Math.max(1,Math.min(maxHP(),Number(p.hp)||maxHP()));
 p.mp=Number.isFinite(p.mp)?Math.max(0,Math.min(maxMP(),p.mp)):maxMP();p.mapKills=Array.isArray(p.mapKills)?p.mapKills.slice(0,MAPS.length):[p.kills,0,0];p.rewards=Array.isArray(p.rewards)?p.rewards.slice(0,MAPS.length):[p.claimed,false,false];while(p.mapKills.length<MAPS.length)p.mapKills.push(0);while(p.rewards.length<MAPS.length)p.rewards.push(false);p.questAccepted=MAPS.map((_,i)=>Array.isArray(p.questAccepted)?!!p.questAccepted[i]:!!(p.rewards[i]||p.mapKills[i]>0));if(p.level>=characterLevelCap())p.xp=0;
 p.skills=Object.fromEntries(Object.keys(SKILLS).map(id=>[id,p.skills&&p.skills[id]||0]));for(const id of Object.keys(SKILLS))p.skills[id]=p.level>=SKILLS[id].min?Math.max(0,Math.min(SKILLS[id].max,Math.floor(Number(p.skills[id])||0))):0;
 if(Object.values(p.skills).reduce((a,b)=>a+b,0)>skillBudget())p.skills={punch:0,rock:0,highJump:0};
 bindings={...DEFAULT_BINDINGS};
 if(p.bindings){
  if(!p.bindingVersion&&p.bindings.jump==='Space'&&!Object.values(p.bindings).includes('ArrowUp'))p.bindings.jump='ArrowUp';
  if(p.bindingVersion!==4&&p.bindings.talk==='KeyE'&&!Object.values(p.bindings).includes('Space'))p.bindings.talk='Space';
  bindings={...FIXED_BINDINGS};
  const used=new Set(Object.values(FIXED_BINDINGS));
  const adjustable=Object.keys(DEFAULT_BINDINGS).filter(id=>!Object.hasOwn(FIXED_BINDINGS,id));
  const fallback=Array.from('FGJLMNRTUWYABDSQ567890ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',key=>/^[0-9]$/.test(key)?'Digit'+key:'Key'+key);
  for(const id of adjustable){
   const saved=p.bindingVersion!==3&&p.bindingVersion!==4&&/^job[1-8]$/.test(id)&&p.bindings[id]==='Digit'+id.at(-1)?null:p.bindings[id];
   if(validKey(saved)&&!used.has(saved)){bindings[id]=saved;used.add(saved);}
  }
  for(const id of adjustable){
   if(p.directKeys&&p.bindings[id]===null){bindings[id]=null;continue;}
   if(bindings[id])continue;
   const preferred=DEFAULT_BINDINGS[id];
   if(preferred===null){bindings[id]=null;continue;}
   const key=used.has(preferred)?fallback.find(candidate=>!used.has(candidate)):preferred;
   bindings[id]=key;used.add(key);
  }
 }
}
initializeCharacterState();
restoreCharacterQuickbar();

function activateCharacterSlot(index){
 resetCardTempo();
 capturing=null;
 restoreCharacterSlot(index);
 initializeCharacterState();
 restoreCharacterQuickbar();
 if(typeof resetQuickbarView==='function')resetQuickbarView();
 cool=skillCool=rockCool=jumpCool=jumpFX=attack=saveTimer=0;
 jobCooldowns={};
 selectedJob=null;
 skillTab='adventurer';
 loadMap(p.map);
}
const skillPoints=()=>skillBudget()-Object.values(p.skills).reduce((a,b)=>a+b,0);
function learnSkill(id){const def=SKILLS[id];if(!def||!started||p.level<def.min||skillPoints()<1||p.skills[id]>=def.max)return false;p.skills[id]++;if(p.skills[id]===1)learnedQuickSkill(id);save();refreshMenus();hud();return true;}
function keyName(code){return code?.replace('Key','').replace('Digit','').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('Space','SPACE').replace('Escape','Esc')||'';}
function keyboardControl(id){
 const index=activeJobSkills().indexOf(id);
 return index<0?id:'job'+(index+1);
}
function controlOnKey(code){
 const control=Object.keys(bindings).find(id=>bindings[id]===code);
 if(!control)return null;
 if(p.directKeys)return control.startsWith('quick')?null:control;
 const slot=quickKeys.indexOf(control);
 return slot<0?control:keyboardControl(quickAction(slot))||null;
}
function enableDirectKeys(){
 if(p.directKeys)return;
 const old={...bindings},preferred={};
 // Keep the visible legacy slot assignments when migrating to independent keys.
 for(const code of Object.values(old)){
  const action=controlOnKey(code);
  if(action&&!preferred[action])preferred[action]=code;
 }
 for(const [id,code] of Object.entries(preferred)){
  if(Object.hasOwn(DEFAULT_BINDINGS,id))swapBinding(id,code);
 }
 p.directKeys=true;
}
function placeOnKeyboard(id,code){
 if(!validKey(code)||!Object.hasOwn(DEFAULT_BINDINGS,id)||Object.hasOwn(FIXED_BINDINGS,id))return false;
 enableDirectKeys();
 return assignKey(id,code);
}
function clearKeyboardKey(code){
 if(!controlOnKey(code)||Object.values(FIXED_BINDINGS).includes(code))return false;
 enableDirectKeys();
 const control=controlOnKey(code);
 if(!control)return false;
 bindings[control]=null;
 clearHeldInputs();save();return true;
}
function swapBinding(id,code){
 const previous=bindings[id],other=Object.keys(bindings).find(k=>k!==id&&bindings[k]===code);
 bindings[id]=code;
 if(other)bindings[other]=previous;
}
function assignKey(id,code){
 if(!Object.hasOwn(DEFAULT_BINDINGS,id)||Object.hasOwn(FIXED_BINDINGS,id)||!validKey(code)||Object.values(FIXED_BINDINGS).includes(code))return false;
 swapBinding(id,code);clearHeldInputs();save();return true;
}
const keys=new Set(), touchActions=new Map();
let diagonalJumpDirection=0;
function clearHeldInputs(){if((action?.kind==='constellation'||action?.kind==='chargeShot'||action?.kind==='skyBomb')&&!action.released)action=null;keys.clear();touchActions.clear();diagonalJumpDirection=0;}
let platforms=[],mobs=[],floats=[],projectiles=[],rockCool=0,jumpCool=0,jumpFX=0,saveTimer=0;
function spawn(x,y=GROUND){const stats=trainingStats();return{x,y,base:y,level:stats.level,hp:stats.hp,maxHP:stats.hp,xp:stats.xp,touch:stats.touch,stun:0,alive:true,t:0,seed:Math.random()*6,home:x,hurt:0,knock:0,recoil:0,death:0};}
function starterSceneImages(index){
 return [STARTER_BACKDROPS[index],STARTER_TERRAIN[index]?.image,
  STARTER_NPCS[index]?.image,STARTER_SLIMES[index]].filter(Boolean);
}

function mapEntryImages(index){
 const map=MAPS[index];
 const images=[...starterSceneImages(index),travelPortalArt,levelUpArt];
 if(map.scenery){
  const ledges=new Set(map.platforms.map(b=>fieldLedgePart(map.scenery,b.w)));
  const parts=['instructor','background','floor',...ledges];
  images.push(...parts.map(part=>trainingFieldImage(map.scenery,part)));
 }
 if(map.monsterArt)images.push(trainingFieldImage(map.monsterArt,'monster'));
 if(index===JOB_GATE)images.push(...Object.values(CROSSROADS_ART));
 if(index===GIYU_TRAINING)images.push(portraitLayer('giyu-training','water'),MENTOR_ART.water?.image);
 if(index===KING_WELCOME)images.push(expeditionArt.welcome,expeditionArt['welcome-floor'],MENTOR_ART[p.job]?.image);
 if(index===KING_LOBBY)images.push(expeditionArt.clearing,expeditionArt.trail,expeditionArt.stranger);
 if(index===KING_COURT)images.push(...Object.values(rewardArt),kingSlimeArt,kingCourtArt,kingSkillArt,expeditionArt['court-floor']);
 if(map.room){
  const room=JOB_ROOM_ART[map.job];
  images.push(advancementArt,room?.background,room?.ground,MENTOR_ART[map.job]?.image);
 }
 return [...images.filter(Boolean),...jobEquipmentImages()];
}

const weaponSceneArt={
 warrior:{
  unarmed:{
   motions:"unarmed-basic unarmed-jump unarmed-walk unarmed",
   effects:""
  },
  greatsword:{
   motions:"greatsword-doubleAttack greatsword-down-v2 greatsword-twinMoon-v2 greatsword-idle greatsword-ironGuard greatsword-jump greatsword-megaSlash greatsword-punch greatsword-rock greatsword-side greatsword-up-v2 greatsword-walk greatsword",
   effects:"twin-moon-gale iron-guard-orbit iron-guard-pulse double-impact double-trail greatsword-trail mega-charge-v2 mega-ground-v3"
  },
  swordShield:{
   motions:"swordShield-twinMoon swordShield-double swordShield-idle swordShield-ironGuard swordShield-jump swordShield-mega swordShield-punch swordShield-rock swordShield-side swordShield-slash swordShield-walk swordShield",
   effects:"twin-moon-gale-blue iron-guard-orbit iron-guard-pulse shield-double-fx shield-mega-charge shield-mega-thrust"
  },
  dualBlades:{
   motions:"dualBlades-twinMoon dualBlades-double dualBlades-idle dualBlades-ironGuard dualBlades-jump dualBlades-mega dualBlades-punch dualBlades-rock dualBlades-side dualBlades-slash dualBlades-thrust dualBlades-walk dualBlades",
   effects:"twin-moon-gale-red iron-guard-orbit iron-guard-pulse dual-double-fx dual-mega-x"
  },
 },
 archer:{
  unarmed:{
   motions:"unarmed-basic unarmed-jump unarmed-walk",
   effects:""
  },
  shortbow:{
   motions:"shortbow-basic shortbow-idle shortbow-jump shortbow-keenEye shortbow-piercingShot shortbow-punch shortbow-rock shortbow-walk shortbow arrow-rain backstep",
   effects:"arrow sharp-eye backstep-dust double-impact double-release double-tip pierce-impact pierce-release pierce-spiral rain-fall-clear rain-hit rain-rise"
  },
  longbow:{
   motions:"longbow-arrow-rain longbow-backstep longbow-basic longbow-idle-v3 longbow-jump longbow-keenEye longbow-piercingShot longbow-punch longbow-rock longbow-walk longbow",
   effects:"arrow sharp-eye backstep-dust gold-double-impact gold-double-release gold-double-tip gold-pierce-charge gold-pierce-flight gold-pierce-impact gold-pierce-launch gold-rain-fall-clear gold-rain-hit gold-rain-rise"
  },
  crossbow:{
   motions:"crossbow-arrow-rain crossbow-backstep crossbow-basic crossbow-idle crossbow-jump crossbow-keenEye crossbow-piercingShot crossbow-punch crossbow-rock crossbow-twinShot crossbow-walk crossbow",
   effects:"arrow sharp-eye backstep-dust blue-double-bolt blue-double-impact blue-pierce-charge blue-pierce-flight blue-pierce-impact blue-pierce-launch blue-rain-fall-clear blue-rain-hit blue-rain-rise"
  },
 },
};

function playerEntryImages(weapon=p.equipment?.weapon){
 if(typeof Image==='undefined')return [];
 const gender=custom.gender==='female'?'female':'male';
 let images=[];
 if(isTanjiro())images.push(portraitLayer('ran-step','water'),portraitLayer('ran-finisher','water'));
 if(isTanjiro()){for(let i=0;i<10;i++)images.push(fluxImage('dash-'+i),fluxImage(i));}
 if(isTanjiro())for(let page=0;page<9;page++)images.push(basinAtlas(page));
 if(isTanjiro())images.push(...Object.keys(seventhArt).map(seventhImage));
 if(isTanjiro())for(let page=0;page<6;page++)images.push(whirlpoolAtlas(page));
 if(p.job==='water')images.push(...['side','walk','rock','punch','jump','waterSurface','surface-wave','hit-splashes','wheel-motion','wheel-wave','tide-motion','tide-tsunami','rain-motion','rain-trail','dance-motion','dance-waves','basic-0','basic-1','basic-2','basic-3','basic-4','basic-glints'].map(id=>portraitLayer(id,'water')));
 if(p.job==='mage'){
  const views=['front','side','walk','jump','punch','rock'];
  if(weapon==='broom')views.push('basic','idle','magicBolt','frostNova','meteor');
  if(!weapon||hasBasicBolt(weapon))views.push('basic');
  if(weapon==='orb')views.push('idle','magicBolt','frostNova','meteor');
  if(hasStaffBolt(weapon))views.push('idle','magicBolt','frostNova');
  if(weapon==='distanceStaff'||weapon==='spellbook')views.push('meteor');
  images=isYokai()?yokaiEntryImages():isDruid()?[...druidEntryImages(),...druidGardenImages(),...druidLinkImages(),...solarVfxImages(),...(p.jobSkills?.druidWorldTree?worldTreeAssets():[])]:views.map(view=>mageAppearanceImage(view,weapon));
  if(isScholar())images.push(portraitLayer('star','scholar'),portraitLayer('wish-meteors-v2','scholar'),portraitLayer('wish-explosion-v2','scholar'));
  images.push(portraitLayer('status-elements','elemental-master'));
  if(isElementalMaster()&&weapon==='distanceStaff'){
   images.push(...elementalCasts.map(view=>mageAppearanceImage(view,weapon)));
   images.push(...elementalVortexAssets());
   images.push(...['prism-beam','stone-chip','fx-bloom','fx-ember-bloom-0','fx-ember-bloom-1','fx-ember-bloom-2','fx-glacier','earth-circle','fx-earth-barrage','lightning-circle','fx-lightning-strike','fx-lightning-shock',...burstElements.map(el=>'fx-'+el)].map(id=>portraitLayer(id,'elemental-master')));
  }
  images.push(...['portal','flight','impact'].map(part=>portraitLayer('magic-bolt-'+part,'mage')));
  images.push(portraitLayer('meteor-effects','mage'));
  images.push(portraitLayer('ice-shield-cast','mage'),portraitLayer('ice-shield-burst','mage'));
  images.push(...['portal','flight','impact','burn'].map(part=>portraitLayer('fireball-'+part,'mage')));
  if(hasBasicBolt(weapon))images.push(...['glint','rune','flight','impact'].map(part=>staffBoltArt(part,weapon==='distanceStaff',weapon==='spellbook',weapon==='orb')));
 }else if(isDarkKnight()){
  images=['front','side','walk','jump','high-jump','punch','rock','idle','crossfire','grasp','shadow-blade','roar','cavalry','judgment',...darkKnightCuts,'doubleAttack','earthQuake','ironGuard','megaSlash'].map(darkKnightImage);
  images.push(portraitLayer('slash-trails','dark-knight'),portraitLayer('crossfire-wave','dark-knight'),portraitLayer('soul-crossfire','dark-knight'),portraitLayer('grasp-wave','dark-knight'),portraitLayer('soul-grasp-wave','dark-knight'),portraitLayer('shadow-blades','dark-knight'),portraitLayer('soul-shadow-blades','dark-knight'),portraitLayer('roar-spirit','dark-knight'),...[0,1,2].map(i=>portraitLayer('cavalry-'+i,'dark-knight')),...['knight-0','knight-1','knight-2','knight-3','sweep-0','reverse-0','slam-0','slam-1'].map(page=>portraitLayer('judgment2-'+page,'dark-knight')));
  const combat=['down-v2','up-v2','ironGuard','megaSlash','doubleAttack','twinMoon-v2'];
  images.push(...combat.map(id=>portraitLayer(gender+'-greatsword-'+id,'warrior')));
  images.push(...['greatsword-trail','double-trail','mega-charge-v2'].map(id=>portraitLayer(id,'warrior')));
 }else if(isBreaker()){
  prepareGroundUpper();
  images=breakerViews.map(view=>fighterImage('breaker-'+view));
  images.push(...zeroImpactFX.prepare());
  images.push(portraitLayer('breaker-homing-flight','projectiles'),portraitLayer('breaker-homing-burst','projectiles'));
  images.push(...['breaker-sparks','breaker-blast','deadbolt-24-0','deadbolt-24-1','iron-fist','iron-particles','ground-trail'].map(v=>portraitLayer(v,'projectiles')));
  images.push(...['chain-impact','gale-trail','flash-fx','sky-fx'].map(fighterImage));
 }else if(isWildcard()){
  images=wildcardViews.map(view=>fighterImage('wild-'+view));
  images.push(portraitLayer('wildcard-flight','projectiles'),portraitLayer('wildcard-stack','projectiles'),portraitLayer('orbit-impact','projectiles'),portraitLayer('card-cyclone','projectiles'),portraitLayer('dead-hand','projectiles'),portraitLayer('dead-draw','projectiles'),portraitLayer('ricochet-card','projectiles'),portraitLayer('card-tear','projectiles'));
  images.push(...['chain-impact','gale-trail','flash-fx','sky-fx'].map(fighterImage));
 }else if(p.job==='fighter'){
  const views=['front','side','motion','belt','skills','chain','gale','flashStep','skybreaker',
   'field-basic','field-jump','field-punch','field-rock','field-walk','chain-impact','gale-trail','flash-fx','sky-fx'];
  images=views.map(fighterImage);
  if(isQiMaster())images.push(...vortexNovaImages(),...azureImages(),portraitLayer('spirit-motion-v2','fighter'),...spiritImages(),...qiViews.map(v=>fighterImage('qi-'+v)),...['qi-flight','qi-impact','qi-wave-flight','qi-wave-impact','qi-burst','qi-vortex-hd','qi-palm-radiance'].map(v=>portraitLayer(v,'projectiles')));
  images.push(fighterEquipmentArt(false,weapon),fighterEquipmentArt(true,weapon));
 }else if(weaponSceneArt[p.job]){
  const group=weaponSceneArt[p.job][weapon]??weaponSceneArt[p.job].unarmed;
  if(!isBladeDancer()||weapon!=='dualBlades')images=group.motions.split(' ').map(id=>portraitLayer(gender+'-'+id,p.job));
  if(isMechanic())images.push(...titanImages(),...['airship','airship-bullet','airship-orb','airship-laser'].map(id=>portraitLayer(id,'mechanic')),portraitLayer('walker-bomb','mechanic'),portraitLayer('walker-burst','mechanic'),portraitLayer('walker','mechanic'),portraitLayer('nest-atlas','mechanic'),portraitLayer('bomb-burst','heavy-archer'),portraitLayer('laser-orb','mechanic'),portraitLayer('laser-deploy','mechanic'),portraitLayer('toolbox','mechanic'),portraitLayer('toolbox-wrench','mechanic'),...mechanicViews.map(view=>portraitLayer(gender+'-'+view,'mechanic')));
  if(isHeavyArcher())images.push(...heavyViews.map(heavyArcherImage),...['arrow','heavy-arrow','siege-arrow','five-flash','bomb-burst','bomb-arrow-0','bomb-arrow-1','bomb-arrow-2','bomb-arrow-3','bloom-flight-atlas','bloom-ground-atlas','charge-1','charge-2','charge-3','sky-bomb-arrow','sky-bomb-impact','gilt-arrow','march-bow','march-wave-0','march-wave-1','march-wave-2','march-wave-3'].map(v=>portraitLayer(v,'heavy-archer')));
  if(isShadowArcher())images.push(...['gather','ignition','eruption','afterglow',...Array.from({length:4},(_,i)=>['move','summon','skill'].map(s=>i+'-'+s)).flat()].map(k=>portraitLayer(k,'shadow-legion')));
  if(isShadowArcher())images.push(...['hunt-wire','hunt-lodged','hunt-burst','hunt-smoke','flock-marker',...Array.from({length:5},(_,i)=>'dive-crow-'+i),'step-pad','great-arrow','great-impact','enchanted-arrow','split-flash','dark-marks',custom.gender+'-apparition'].map(v=>portraitLayer(v,'shadow-archer')),...shadowViews.map(shadowArcherImage),...['flight','impact'].map(v=>portraitLayer('arrow-'+v,'shadow-archer')));
  if(isPaladin())images.push(...['front','side','walk','jump','punch','rock','double','mega','ironGuard','twinMoon','prayer','holySword','holyShield','holyOrb',...paladinBasicViews].map(paladinImage),portraitLayer('holy-fx','paladin'),portraitLayer('sword-fx','paladin'),...holyOrbImages.map(id=>portraitLayer(id,'paladin')),...gungnirImages.map(id=>portraitLayer(id,'paladin')),...archImages(),...revelationImages());
  if(isBladeDancer())images.push(...['front','side','walk','jump','punch','rock','double','mega','ironGuard','twinMoon','slash','thrust','flurry'].map(bladeDancerImage),portraitLayer('flurry-fx','blade-dancer'),portraitLayer('spiral-body','blade-dancer'),portraitLayer('spiral-effect','blade-dancer'),...['ring-male','ring-female','ring-fx','step-marks','glaive-body','glaive-fx','hundred-blink','hundred-slash','hundred-burst','hundred-'+(custom.gender==='female'?'female':'male')].map(id=>portraitLayer(id,'blade-dancer')));
  if(group.effects)images.push(...group.effects.split(' ').map(id=>portraitLayer(id,p.job)));
 }else if(!p.job){
  const appearance=adventurerAppearance(custom);
  const approved=appearance.head===(gender==='female'?'2-0':null)&&!appearance.tunic;
  const layers=approved?(gender==='female'?FEMALE_ADVENTURER_CLIPS:ADVENTURER_CLIPS):ADVENTURER_LAYERS;
  images=Object.values(layers??{});
  if(!approved&&layers)images.push(adventurerVariantImage('head',appearance.head),
   adventurerVariantImage('torso',appearance.tunic),adventurerVariantImage('sword-arm',appearance.tunic));
 }
 images.push(...characterFrontImages());
 images.push(portraitLayer('throwing-stone','projectiles'));
 return [...new Set(images.filter(Boolean))];
}

function jobEquipmentImages(){
 const weapons=Object.keys(currentWeapons());
 return [...new Set([null,...weapons].flatMap(weapon=>playerEntryImages(weapon)))];
}

function prepareChangedPlayerArt(){
 for(const image of jobEquipmentImages())image.decode?.().catch(()=>{});
}

function cameraForPlayer(){
 if(WORLD<W)return (WORLD-W)/2;
 const normal=p.x-W*.4;
 if(action?.elementalVortex&&!action.elementalVortex.cancelled)return elementalVortexCameraX(action,normal);
 const sight=action?.kind==='skyBomb'?action:projectiles.find(r=>r.skyBomb&&r.life>0);
 if(sight){
  const radius=W*.27;
  const focus=Math.max(sight.targetX-W+radius,Math.min(sight.targetX-radius,normal));
  return Math.max(0,Math.min(WORLD-W,focus));
 }
 const wave=jobFX?.find(f=>f.kind==='redlineWave');
 const charging=action?.kind==='redline';
 if(!wave&&!charging)return Math.max(0,Math.min(WORLD-W,normal));
 const dir=wave?.dir??action.dir,origin=wave?.x??p.x+dir*58;
 const target=dir>0?Math.min(origin+1204-W,p.x-126):Math.max(origin-1204,p.x+126-W);
 const progress=wave?Math.min(1,wave.life/.18):Math.min(1,action.elapsed/.40);
 const blend=progress*progress*(3-2*progress);
 return Math.max(0,Math.min(WORLD-W,normal+(target-normal)*blend));
}
function loadMap(index,fromRight=false,testVisit=null){
 if(titan?.firing)leafSound.stopBarrage();
 if(typeof activeRailway!=='undefined')activeRailway=null;
 titan=null;toolbox=null;laserArm=null;clockNest=null;clockBirds=[];steamWalker=null;walkerBombs=[];airship=null;
 if(typeof resetGlaive==='function')resetGlaive();
 const keepFairy=isScholar()&&!!fairy;
 clearElementalStatuses();
 if(typeof resetYokaiState==='function')resetYokaiState();
 resetDruidState();
 resetDruidGarden();
 resetDruidLink();resetWorldTree();resetScholarFlight();if(typeof holyState!=='undefined')resetHoly();
 ironRounds=0;ironRoundsArmed=false;breakerNextStrike=0;pistonStacks=pistonSeconds=grabFollowSeconds=0;grabFollowTarget=null;
 closeSpiritCutin();
 secondJobTestVisit=testVisit;
 levelUpPending=false;levelUpStarted=null;advancementStarted=null;
 WORLD=MAPS[index].width??DEFAULT_WORLD_WIDTH;
 weaponIdleTime=0;
 nextPaladinBasic=0;heavyBasicIndex=0;mechanicVolleyStep=0;bombReady=false;bombChargeTime=0;
 fighterIdleTime=0;
 fighterHighJump=false;
 if(started&&p.map!==index)window.startLeafLoading?.($('game'),()=>{draw();$('world').focus();},mapEntryImages(index));
 shadowEnchantTime=0;shadowStepReady=false;shadowPad=null;qiCycleHits=0;innerQiStacks=0;playerHitFlashUntil=0;greatswordChainUntil=-Infinity;nextDarkKnightCut=0;waterComboStep=-1;qiComboStep=-1;nextWildcardBasic=1;kingFight=null;adventurerHitTime=0;adventurerLandingTime=0;jobEvents=[];jobFX=[];guardTime=0;energyPalmTime=0;sharpEyesTime=0;iceShield=null;meteorFires=[];drops=[];soulDrops=[];p.map=index;leafSound.setTheme(index,MAPS[index].music??(MAPS[index].room?MAPS[index].job:MAPS[index].scenery?.job));if(started)leafSound.play('portal');platforms=MAPS[index].platforms;mobs=[];if(!isSafeMap())for(let x=740;x<WORLD-300;x+=MAPS[index].capitalStage!=null?165:310)mobs.push(spawn(x));if(!isSafeMap())platforms.forEach(b=>mobs.push(spawn(b.x+b.w/2,b.y)));p.x=fromRight?WORLD-210:220;p.y=GROUND;p.vy=0;p.vx=0;action=null;projectiles=[];floats=[];clearHeldInputs();immune=1;if(index===KING_COURT)spawnKingSlime();if(keepFairy)summonScholarFairy();cam=cameraForPlayer();refreshKingHUD();save();}
function msg(t){$('toast').textContent=t;toastTimer=4;$('toast').style.opacity=1;}
function save(){if(activeCharacterSlot===null)return;try{localStorage.setItem(characterSlotKey(activeCharacterSlot),JSON.stringify({characterCreated,custom,p:{level:p.level,xp:p.xp,kills:p.kills,potions:p.potions,coins:p.coins,loot:p.loot,hp:p.hp,mp:p.mp,map:kingFight?.returnMap??p.map,mapLayoutVersion:MAP_LAYOUT_VERSION,kingVictories:p.kingVictories,kingGuideSeen:p.kingGuideSeen===true,kingTokens:p.kingTokens,mapKills:p.mapKills,questAccepted:p.questAccepted,rewards:p.rewards,claimed:p.claimed,skillLearned:p.skillLearned,quickbarVersion:p.quickbarVersion,desktopQuickbar:p.desktopQuickbar,mobileQuickbar:p.mobileQuickbar,skills:p.skills,bindings,bindingVersion:4,directKeys:p.directKeys,job:p.job,secondJob:p.secondJob,burstIndex:p.burstIndex,crownMask:p.crownMask,crownOrder:p.crownOrder,crownBoostRemaining:p.crownBoostRemaining,jobSkills:p.jobSkills,shadowLegionQuest:p.shadowLegionQuest,siegeMarchQuest:p.siegeMarchQuest,worldTreeQuest:p.worldTreeQuest,equipment:p.equipment,stats:p.stats}}));}catch{}}
function round(g,x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();}function ellipse(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();}function text(g,t,x,y,size,color,align='center'){g.font=`600 ${size}px system-ui`;g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y);}
function startAdventure(){
 characterCreated=true;
 started=true;
 clearHeldInputs();
 save();
 hud();
 refreshMenus();
 if(skillPoints()>0)msg('사용 가능한 스킬 포인트 '+skillPoints());
}
function potion(){if(!started||menuOpen)return;if(p.hp>=maxHP()&&p.mp>=maxMP())return msg('체력과 마나가 가득해요.');if(p.potions<=0)return msg('물약이 없어요. 맵 입구의 쉼터에서 회복해요.');p.potions--;p.hp=Math.min(maxHP(),p.hp+50);p.mp=Math.min(maxMP(),p.mp+50);msg('HP +50 · MP +50 · 남은 물약 '+p.potions+'개');save();}
function travelPortal(){
 if(!started||menuOpen||Math.abs(p.y-GROUND)>20)return false;
 const map=MAPS[p.map],previous=previousMapIndex();
 const nearRight=Math.abs(p.x-(WORLD-150))<140;
 if(kingFight){
  if(p.x<170||(kingExitUnlocked()&&nearRight)){
   if(kingExitUnlocked()){loadMap(advancementRoom(p.job));msg(MAPS[p.map].name);}
   else leaveKingCourt();
   return true;
  }
  return false;
 }
 if(previous!==undefined&&p.x<170){
  loadMap(previous,!map.room);
  if(map.room){p.x=PORTAL_X-100;cam=0;}
  msg(MAPS[p.map].name);
  return true;
 }
 if(p.map===JOB_GATE){
  if(Math.abs(p.x-1060)<145){enterSakura();return true;}
  if(Math.abs(p.x-PORTAL_X)<240){interactPortal();return true;}
  return false;
 }
 if(!nearRight)return false;
 if(p.map===KING_LOBBY)return enterKingCourt();
 const nextIndex=nextMapIndex(),next=MAPS[nextIndex];
 if(!next)return false;
 if(p.level<next.min){msg(next.name+'은 Lv.'+next.min+'부터 갈 수 있어요.');return true;}
 loadMap(nextIndex);
 msg(MAPS[p.map].name+' · '+MAPS[p.map].range);
 return true;
}

function fieldQuestReady(){
 return p.questAccepted[p.map]&&!p.rewards[p.map]&&(p.map===KING_LOBBY?kingExitUnlocked():!isSafeMap()&&p.mapKills[p.map]>=MAPS[p.map].goal);
}
function claimFieldQuest(){
 if(!started||menuOpen||window.leafLoading||Math.abs(p.x-350)>150||!fieldQuestReady())return false;
 const map=MAPS[p.map];
 p.rewards[p.map]=true;
 if(p.map===KING_LOBBY){msg('킹슬라임의 증표 수집 완료');return true;}
 if(p.map===0)p.claimed=true;
 p.potions+=5;
 gainXP(map.reward);
 save();
 msg('숲의 부탁 완료! 경험치 +'+map.reward+' · 물약 5개');
 return true;
}
function acceptFieldQuest(){
 if(!started||menuOpen!=='villager'||(isSafeMap()&&p.map!==KING_LOBBY)||Math.abs(p.x-350)>150||p.questAccepted[p.map]||p.rewards[p.map])return;
 p.questAccepted[p.map]=true;
 save();hud();refreshMenus();
 if(p.map===KING_LOBBY){msg('킹슬라임의 증표 수집을 수락했어요.');return;}
 $('npcSpeech').textContent='고마워요. '+MAPS[p.map].mob+' '+MAPS[p.map].goal+'마리를 정화하면 다시 만나요.';
 msg(fieldNpcName()+'의 부탁을 수락했어요.');
}
$('acceptQuest').onclick=acceptFieldQuest;
function shadowLegionQuestActive(){return isShadowArcher()&&p.level>=50&&!p.jobSkills?.shadowLegion&&p.shadowLegionQuest!=null;}
function recordShadowLegionQuestKill(){
 if(!shadowLegionQuestActive()||p.map<CAPITAL_ROAD||p.map>=CAPITAL_GATE)return;
 const before=p.shadowLegionQuest;
 p.shadowLegionQuest=Math.min(shadowLegionQuestGoal,before+1);
 if(before<shadowLegionQuestGoal&&p.shadowLegionQuest===shadowLegionQuestGoal)msg('그림자 군단 수련 완료 · 새벽의 마중뜰 전직관에게 돌아가세요.');
}
function talkShadowLegionQuest(){
 if(!started||menuOpen||!isShadowArcher()||p.level<50||p.jobSkills?.shadowLegion||p.map!==KING_WELCOME||Math.abs(p.x-WELCOME_MENTOR_X)>=150)return false;
 if(p.shadowLegionQuest==null){p.shadowLegionQuest=0;msg('그림자 군단 수련 수락 · 왕도로 가는 길의 적 20마리를 처치하세요.');}
 else if(p.shadowLegionQuest>=shadowLegionQuestGoal){
  p.jobSkills.shadowLegion=1;p.shadowLegionQuest=null;learnedQuickSkill('shadowLegion');msg('수련 완료! 그림자 군단을 습득했어요.');
 }else msg('그림자 군단 수련 · '+p.shadowLegionQuest+' / '+shadowLegionQuestGoal);
 save();hud();return true;
}
function siegeMarchQuestActive(){return isHeavyArcher()&&p.level>=50&&!p.jobSkills?.siegeMarch&&p.siegeMarchQuest!=null;}
function recordSiegeMarchQuestKill(){
 if(!siegeMarchQuestActive()||p.map<CAPITAL_ROAD||p.map>=CAPITAL_GATE)return;
 const before=p.siegeMarchQuest;
 p.siegeMarchQuest=Math.min(siegeMarchQuestGoal,before+1);
 if(before<siegeMarchQuestGoal&&p.siegeMarchQuest===siegeMarchQuestGoal)msg('공성 행진 수련 완료 · 새벽의 마중뜰 전직관에게 돌아가세요.');
}
function talkSiegeMarchQuest(){
 if(!started||menuOpen||!isHeavyArcher()||p.level<50||p.jobSkills?.siegeMarch||p.map!==KING_WELCOME||Math.abs(p.x-WELCOME_MENTOR_X)>=150)return false;
 if(p.siegeMarchQuest==null){p.siegeMarchQuest=0;msg('공성 행진 수련 수락 · 왕도로 가는 길의 적 20마리를 처치하세요.');}
 else if(p.siegeMarchQuest>=siegeMarchQuestGoal){
  p.jobSkills.siegeMarch=1;p.siegeMarchQuest=null;learnedQuickSkill('siegeMarch');msg('수련 완료! 공성 행진을 습득했어요.');
 }else msg('공성 행진 수련 · '+p.siegeMarchQuest+' / '+siegeMarchQuestGoal);
 save();hud();return true;
}
function worldTreeQuestActive(){return isDruid()&&p.level>=50&&!p.jobSkills?.druidWorldTree&&p.worldTreeQuest!=null;}
function recordWorldTreeQuestKill(){
 if(!worldTreeQuestActive()||p.map<CAPITAL_ROAD||p.map>=CAPITAL_GATE)return;
 const before=p.worldTreeQuest;
 p.worldTreeQuest=Math.min(worldTreeQuestGoal,before+1);
 if(before<worldTreeQuestGoal&&p.worldTreeQuest===worldTreeQuestGoal)msg('세계수 강림 수련 완료 · 새벽의 마중뜰 전직관에게 돌아가세요.');
}
function talkWorldTreeQuest(){
 if(!started||menuOpen||!isDruid()||p.level<50||p.jobSkills?.druidWorldTree||p.map!==KING_WELCOME||Math.abs(p.x-WELCOME_MENTOR_X)>=150)return false;
 if(p.worldTreeQuest==null){p.worldTreeQuest=0;msg('세계수 강림 수련 수락 · 왕도로 가는 길의 적 20마리를 처치하세요.');}
 else if(p.worldTreeQuest>=worldTreeQuestGoal){
  p.jobSkills.druidWorldTree=1;p.worldTreeQuest=null;learnedQuickSkill('druidWorldTree');worldTreeAssets();msg('수련 완료! 세계수 강림을 습득했어요.');
 }else msg('세계수 강림 수련 · '+p.worldTreeQuest+' / '+worldTreeQuestGoal);
 save();hud();return true;
}
function renderQuestBoard(map){
 const board=$('questPanel');
 if(worldTreeQuestActive()&&(p.map===KING_WELCOME||p.map>=CAPITAL_ROAD&&p.map<=CAPITAL_GATE)){
  const ready=p.worldTreeQuest>=worldTreeQuestGoal;
  board.hidden=false;
  if(board.dataset.ready!=='worldTree'&&ready)board.open=true;
  board.dataset.ready=ready?'worldTree':'';
  $('questTitle').textContent='세계수 강림 수련';
  $('count').textContent=p.worldTreeQuest+' / '+worldTreeQuestGoal;
  $('questText').textContent=ready?'새벽의 마중뜰 전직관과 대화하세요.':'왕도로 가는 길의 적 20마리 처치';
  $('questProgress').max=worldTreeQuestGoal;$('questProgress').value=p.worldTreeQuest;
  return;
 }
 if(siegeMarchQuestActive()&&(p.map===KING_WELCOME||p.map>=CAPITAL_ROAD&&p.map<=CAPITAL_GATE)){
  const ready=p.siegeMarchQuest>=siegeMarchQuestGoal;
  board.hidden=false;
  if(board.dataset.ready!=='siegeMarch'&&ready)board.open=true;
  board.dataset.ready=ready?'siegeMarch':'';
  $('questTitle').textContent='공성 행진 수련';
  $('count').textContent=p.siegeMarchQuest+' / '+siegeMarchQuestGoal;
  $('questText').textContent=ready?'새벽의 마중뜰 전직관과 대화하세요.':'왕도로 가는 길의 적 20마리 처치';
  $('questProgress').max=siegeMarchQuestGoal;$('questProgress').value=p.siegeMarchQuest;
  return;
 }
 if(shadowLegionQuestActive()&&(p.map===KING_WELCOME||p.map>=CAPITAL_ROAD&&p.map<=CAPITAL_GATE)){
  const ready=p.shadowLegionQuest>=shadowLegionQuestGoal;
  board.hidden=false;
  if(board.dataset.ready!=='shadowLegion'&&ready)board.open=true;
  board.dataset.ready=ready?'shadowLegion':'';
  $('questTitle').textContent='그림자 군단 수련';
  $('count').textContent=p.shadowLegionQuest+' / '+shadowLegionQuestGoal;
  $('questText').textContent=ready?'새벽의 마중뜰 전직관과 대화하세요.':'왕도로 가는 길의 적 20마리 처치';
  $('questProgress').max=shadowLegionQuestGoal;$('questProgress').value=p.shadowLegionQuest;
  return;
 }
 if(p.map===KING_LOBBY||p.map===KING_COURT){
  board.hidden=!p.questAccepted[KING_LOBBY]||p.rewards[KING_LOBBY];
  if(board.hidden){board.dataset.ready='';return;}
  const ready=kingExitUnlocked();
  if(ready&&board.dataset.ready!=='king')board.open=true;
  board.dataset.ready=ready?'king':'';
  $('questTitle').textContent='킹슬라임의 증표';
  $('count').textContent=Math.min(KING_TOKEN_GOAL,p.kingTokens)+' / '+KING_TOKEN_GOAL;
  $('questText').textContent=ready?'원정 쉼터의 의문의 사나이에게 돌아가세요.':'킹슬라임을 잡아 증표를 모으세요.';
  $('questProgress').max=KING_TOKEN_GOAL;
  $('questProgress').value=Math.min(KING_TOKEN_GOAL,p.kingTokens);
  return;
 }
 board.hidden=isSafeMap()||!p.questAccepted[p.map];
 if(board.hidden){board.dataset.ready='';return;}
 const ready=fieldQuestReady(),done=p.rewards[p.map],count=Math.min(map.goal,p.mapKills[p.map]);
 if(ready&&board.dataset.ready!==String(p.map))board.open=true;
 board.dataset.ready=ready?String(p.map):'';
 $('questTitle').textContent=map.mob+' 정화하기';
 $('count').textContent=done?'완료':count+' / '+map.goal;
 $('questText').textContent=done?'보상을 받았어요.':ready?fieldNpcName()+'에게 돌아가 대화하세요.':map.mob+' '+map.goal+'마리 정화 · 경험치 '+map.reward+' · 물약 5개';
 $('questProgress').max=map.goal;
 $('questProgress').value=count;
}
const roadRecoveryX=315;
function nearRoadRecovery(){
 return p.map===CAPITAL_ROAD&&Math.abs(p.x-roadRecoveryX)<=105&&Math.abs(p.y-GROUND)<=70;
}
function drawRoadRecovery(){
 const x=roadRecoveryX,y=GROUND;
 const bob=Math.round(Math.sin(time*3)*2);
 ellipse(ctx,x,y-2,34,6,'#3d5445');
 block(ctx,x-28,y-10,56,8,'#42544f');block(ctx,x-24,y-16,48,7,'#a4b5a5');
 block(ctx,x-15,y-33,30,18,'#566c60');block(ctx,x-6,y-30,12,12,'#c5af76');
 block(ctx,x-24,y-39,48,7,'#465854');block(ctx,x-21,y-42,42,4,'#c7c49e');
 ellipse(ctx,x,y-42,14,3,'#b3f5db');
 ctx.save();ctx.translate(x,y-66+bob);
 ctx.fillStyle='#265c62';ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(13,-3);ctx.lineTo(9,9);ctx.lineTo(0,18);ctx.lineTo(-12,2);ctx.lineTo(-10,-9);ctx.closePath();ctx.fill();
 ctx.fillStyle='#79e5cc';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(1,12);ctx.lineTo(-9,0);ctx.closePath();ctx.fill();
 block(ctx,2,-5,5,3,'#d9fff1');ctx.restore();
 const near=nearRoadRecovery();
 const key=keyName(bindings.talk);
 const label=near?(mobileQuickbar||!key?'대화 버튼':key)+' · HP/MP 회복':'회복 장치';
 round(ctx,x-(near?72:43),y-117,near?144:86,24,5,'#213c36e8');
 text(ctx,label,x,y-100,14,'#e3ffe9');
}
function talk(){
 if(!started||menuOpen||kingFight)return;
 const map=MAPS[p.map];
 if(nearRoadRecovery()){
  p.hp=maxHP();p.mp=maxMP();save();hud();msg('HP와 MP가 모두 회복됐어요.');return;
 }
 if(map.capitalStage!=null)return;
 if(p.map===JOB_GATE)return msg(keyName(bindings.dropThrough)+' · 포탈 이동');
 if(p.map===KING_LOBBY){
  if(Math.abs(p.x-350)<150){
   p.hp=maxHP();p.mp=maxMP();const turnedIn=claimFieldQuest();save();hud();openMenu('villager',turnedIn);return;
  }
  msg('의문의 사나이 가까이 가 주세요.');
  return;
 }
 if(p.map===GIYU_TRAINING){
  if(Math.abs(p.x-WELCOME_MENTOR_X)>=150)return msg('토미오카 기유에게 가까이 가 주세요.');
  if(p.secondJob)return msg('기유: 준비가 되었군. 다음 길로 나아가라.');
  if(!welcomeSelectionReady())return msg('기유: 먼저 킹슬라임 원정을 마치고 와라.');
  openMenu('secondJob');
  $('windowEyebrow').textContent='토미오카 기유';
  $('secondJobDescription').hidden=false;
  $('secondJobDescription').textContent='기유: 수련을 마쳤군. 흑도를 들고 다음 단계로 나아가라.';
  return;
 }
 if(p.map===KING_WELCOME){
  if(Math.abs(p.x-WELCOME_MENTOR_X)<150){if(!talkShadowLegionQuest()&&!talkSiegeMarchQuest()&&!talkWorldTreeQuest())openMenu('villager');}
  else msg('전직관에게 가까이 가 주세요.');
  return;
 }
 const mentor=nearbyMentor();
 if(mentor){selectedJob=mentor;openMenu('mentor');return;}
 if(map.room)return msg('교관 가까이에서 대화해 주세요.');
 if(Math.abs(p.x-350)>150)return msg(fieldNpcName()+' 또는 표지판 가까이 가 주세요.');
 p.hp=maxHP();p.mp=maxMP();
 const turnedIn=claimFieldQuest();
 hud();save();
 openMenu('villager',turnedIn);
}
$('potion').onclick=potion;$('talk').onclick=talk;
// Indexed by current level starting at the level-10 job advancement.
const jobLevelXp = [
 750, 850, 950, 1050, 1150,
 1250, 1370, 1490, 1610, 1730,
 1850, 1990, 2130, 2270, 2410,
 2550, 2710, 2870, 3035, 3200
];
function characterLevelCap(){return p.job?60:10;}
function xpToNextLevel(level){
 return level < 10 ? level * 50 : (jobLevelXp[level - 10]??3200+175*(level-29));
}
const advancementArt=typeof Image==='undefined'?null:new Image();
if(advancementArt)advancementArt.src='assets/job-advancement.png';
let advancementStarted=null;
function drawAdvancement(){
 if(advancementStarted===null)return;
 const elapsed=(performance.now()-advancementStarted)/1000;
 if(elapsed>=1.65){advancementStarted=null;return;}
 if(!advancementArt?.naturalWidth)return;
 const frame=[.12,.30,.48,.68,.88,1.19,1.40,1.65].findIndex(end=>elapsed<end);
 const w=advancementArt.naturalWidth/4,h=advancementArt.naturalHeight/2;
 const col=frame%4,row=Math.floor(frame/4),x=Math.round(col*w),y=Math.round(row*h);
 ctx.save();
 ctx.globalAlpha=Math.min(1,(1.65-elapsed)/.25);
 ctx.drawImage(advancementArt,x,y,Math.round((col+1)*w)-x,Math.round((row+1)*h)-y,p.x-111,p.y-(row?183:176),222,222);
 ctx.restore();
}
const levelUpArt=typeof Image==='undefined'?null:new Image();
if(levelUpArt)levelUpArt.src='assets/golden-leaf-level-up.png';
let levelUpPending=false,levelUpStarted=null;
function drawLevelUp(){
 if(levelUpPending&&!menuOpen&&levelUpArt?.naturalWidth){
  levelUpPending=false;
  levelUpStarted=performance.now();
  leafSound.play('level');
 }
 if(levelUpStarted===null)return;
 const frame=Math.floor((performance.now()-levelUpStarted)/100);
 if(frame>=8){levelUpStarted=null;return;}
 const column=frame%4,row=Math.floor(frame/4);
 const w=levelUpArt.naturalWidth/4,h=levelUpArt.naturalHeight/2;
 const x=Math.round(column*w),y=Math.round(row*h);
 ctx.drawImage(levelUpArt,x,y,Math.round((column+1)*w)-x,Math.round((row+1)*h)-y,p.x-84,p.y-153,168,168);
}
function gainXP(n){const oldLevel=p.level,cap=characterLevelCap(),oldSP=skillBudget()+jobBudget()+advancementPoints();if(p.level>=cap){p.xp=0;return;}p.xp+=n;while(p.level<cap&&p.xp>=xpToNextLevel(p.level)){p.xp-=xpToNextLevel(p.level);p.level++;p.hp=maxHP();p.mp=maxMP();}if(p.level===cap)p.xp=0;if(p.level>oldLevel){const earned=skillBudget()+jobBudget()+advancementPoints()-oldSP;levelUpPending=true;if(p.level===10&&!p.job)msg('Lv.10 · 별빛 수정숲 오른쪽 출구 너머의 파란 포탈로 가세요!');else msg('Lv.'+p.level+(earned?' · '+(p.job?'직업':'모험가')+' SP +'+earned:'')+(p.level===cap?' · 최고 레벨 달성':''));}save();}
function damage(kind,power=basicPower()){const base=power*2;return kind==='punch'?base*(.5+p.skills.punch*.125):kind==='rock'?base*.8*(.5+p.skills.rock*.125):base*.5;}
const greatswordChainWindow=.30;
let greatswordChainUntil=-Infinity;
const darkKnightCuts=['cut-down','cut-up','cut-cross','cut-spin'];
let nextDarkKnightCut=0;
let waterComboStep=-1;
function beginAttack(kind){if(!started||menuOpen||action||cool>0||(isPaladin()&&arch.remaining>0&&kind!=='basic'))return;const def=SKILLS[kind];if(def&&!p.skills[kind])return msg('스킬창에서 '+def.name+'를 배워 주세요.');if(kind==='punch'&&skillCool>0||kind==='rock'&&rockCool>0)return;const cost=def?.mp||0;if(p.mp<cost)return msg('MP 부족');p.mp-=cost;refreshRan();if(kind!=='basic'){gainSlayerPride();gainBladeRhythm();gainInnerQi();}buildPistonStack();if(kind==='punch'){skillCool=2.4;leafSound.play('adventurerPunch');}if(kind==='rock')rockCool=1.2;
 if(kind==='basic')advanceCardTempo();
 action={kind,dir:p.dir,elapsed:0,duration:kind==='punch'?.46:kind==='rock'?.4:attackInterval()*.81,hit:false};
 if(kind==='basic'&&isDarkKnight()){
  action.darkCut=nextDarkKnightCut;
  nextDarkKnightCut=(nextDarkKnightCut+1)%darkKnightCuts.length;
  action.impactAt=action.duration*[.625,.625,.5,.5][action.darkCut];
 }else if(kind==='basic'&&p.job==='warrior'&&p.equipment?.weapon==='greatsword'){
  const followUp=time<=greatswordChainUntil;
  action.greatswordMotion=followUp?'up':'down';
  action.impactAt=action.duration*greatswordFrameStarts[followUp?4:5];
  greatswordChainUntil=followUp?-Infinity:time+attackInterval()+greatswordChainWindow;
 }else{
  greatswordChainUntil=-Infinity;
  if(p.job==='warrior'&&p.equipment?.weapon==='greatsword'&&(kind==='rock'||kind==='punch')){
   action.impactAt=action.duration*(kind==='rock'?3:4)/6;
   action.greatswordSkill=true;
  }
  if(p.job==='warrior'&&p.equipment?.weapon==='dualBlades'&&(kind==='rock'||kind==='punch')){
   action.impactAt=action.duration*4/6;
   action.dualBladeSkill=true;
  }
  if(p.job==='warrior'&&p.equipment?.weapon==='swordShield'&&(kind==='rock'||kind==='punch')){
   action.impactAt=action.duration*4/6;
   action.swordShieldSkill=true;
  }
 }
 if(kind==='basic'&&isBreaker()){
  action.breaker=true;action.hit=true;action.power=damage('basic');
  action.strike=breakerNextStrike;breakerNextStrike=(breakerNextStrike+1)%breakerStrikeCount;
  action.duration=attackInterval()*(action.strike===4?.88:.62);
  const closest=fighterTargets(action.dir,190,95,1)[0];
  action.dashLength=closest?Math.max(0,Math.min(78,(closest.x-p.x)*action.dir-42)):78;
  leafSound.play('fighterBasicSwing');
 }
 if(kind==='basic'&&isWildcard()){
  action.wildcardBasic=nextWildcardBasic;
  nextWildcardBasic=nextWildcardBasic%4+1;
  action.impactAt=action.duration*(action.wildcardBasic===1?3:4)/6;
 }
 if(kind==='basic'&&isQiMaster()){
  qiComboStep=(qiComboStep+1)%5;
  action.qiForm=qiComboStep;
  if(energyPalmTime>0){
   action.beamForm=nextBeamForm;
   nextBeamForm=(nextBeamForm+1)%3;
  }
  action.impactAt=action.beamForm!=null?action.duration*.45:action.duration*(qiComboStep===2?4:3)/6;
 }
 if(kind==='basic'&&p.job==='warrior'&&p.equipment?.weapon==='dualBlades'){
  action.dualBladeAttack=dualBladeAttacks[Math.floor(Math.random()*dualBladeAttacks.length)];
  action.impactAt=action.duration*dualBladeImpactFrame/6;
 }
 if(kind==='basic'&&p.job==='warrior'&&p.equipment?.weapon==='swordShield'){
  action.swordShieldBasic=true;
  if(isPaladin()){
   action.paladinAttack=paladinBasicViews[nextPaladinBasic];
   nextPaladinBasic=(nextPaladinBasic+1)%paladinBasicViews.length;
  }
  action.celestial=isPaladin()&&arch.remaining>0;
  action.impactAt=action.duration*(action.celestial?3/8:swordShieldSlashPhase);
 }
 if(p.job==='archer'&&p.equipment?.weapon==='crossbow'&&['basic','rock','punch'].includes(kind)){
  action.crossbow=true;
  action.impactAt=action.duration*(kind==='punch'?2:3)/6;
 }
 if(p.job==='archer'&&p.equipment?.weapon==='shortbow'){
  prepareShortbowMotion(action);
  if(isShadowArcher()&&kind==='basic'){
   Object.assign(action,{hit:true,shadowShots:0,airVolley:p.vy!==0,volleyPower:damage('basic')/3});
  }
  if(isShadowArcher()&&(kind==='rock'||kind==='punch'))action.impactAt=action.duration*5/8;
 }
 if(p.job==='archer'&&p.equipment?.weapon==='longbow'&&longbowMotion[kind]?.contact!=null){
  action.longbow=true;
  action.impactAt=action.duration*longbowMotion[kind].contact/8;
 }
 if(isHeavyArcher()&&kind==='basic'&&p.equipment?.weapon==='longbow'){
  action.heavyShot=heavyBasicIndex;
  action.duration=attackInterval()*(action.heavyShot===2?2.5:1.95);
  action.impactAt=action.duration*.75;
 }
 if(isHeavyArcher()&&(kind==='rock'||kind==='punch'))action.impactAt=action.duration*5/8;
 if(kind==='basic'&&isScholar())action.impactAt=action.duration*.5;
 else if(kind==='basic'&&isYokai()&&p.equipment?.weapon==='orb')startYokaiAttack(action);
 else if(kind==='basic'&&isDruid())startDruidAttack(action);
 else if(kind==='basic'&&isElementalMaster()&&p.equipment?.weapon==='distanceStaff')startPrism(action);
 else if(p.job==='mage'&&hasBasicBolt(p.equipment?.weapon)&&kind==='basic'){
  action.staffBolt=true;action.impactAt=action.duration*(p.equipment.weapon==='orb'?4/6:.5);leafSound.play('staffBoltCharge');
 }
 if(p.job==='water'){
  if(kind==='basic'){
   waterComboStep=waterComboStep<0?0:1+Math.floor(Math.random()*4);
   action.waterBasic=waterComboStep;
   action.impactAt=action.duration*([0,3].includes(waterComboStep)?3:4)/6;
  }else{
   waterComboStep=-1;
   action.impactAt=action.duration/2;
  }
 }
 if(p.job==='mage'&&(!p.equipment?.weapon||p.equipment.weapon==='spellbook'||kind==='rock'||kind==='punch'))action.impactAt=action.duration/2;
 cool=action.heavyShot!=null?action.duration:(action.druidSeed||action.yokaiBasic)?Math.max(attackInterval(),action.duration):action.breaker?action.duration:kind==='basic'?attackInterval():kind==='punch'?.52:.42;save();}
function hit(){
 if(action?.kind==='siegeMode'){
  if(started&&!menuOpen&&!window.leafLoading&&action.waiting&&p.hp>0&&p.vy===0){
   action.waiting=false;leafSound.play('pierceDraw');
  }
  return;
 }
 beginAttack('basic');
}function punch(){beginAttack('punch');}function throwRock(){beginAttack('rock');}
const STARTER_SLIMES=typeof Image==='undefined'?[]:['grass','mushroom','crystal'].map(name=>{
 const image=new Image();
 image.src='assets/slimes/'+name+'.webp';
 return image;
});

function starterSlimeFrame(m){
 if(!m.alive){
  const elapsed=.9-m.death;
  const ends=[.09,.19,.31,.45,.60];
  return 4+ends.filter(end=>elapsed>=end).length;
 }
 const elapsed=.32-m.hurt;
 return m.hurt<=0?0:elapsed<.065?1:elapsed<.15?2:elapsed<.25?3:0;
}

function drawStarterSlime(m){
 const art=STARTER_SLIMES[p.map];
 if(!art?.complete||!art.naturalWidth)return false;
 const index=starterSlimeFrame(m);
 const y=m.y-(m.alive&&!m.hurt?Math.max(0,Math.sin(time*4+m.seed))*3:0);
 ctx.drawImage(art,(index%4)*780,Math.floor(index/4)*650,780,650,m.x-59,y-82,118,98);
 return true;
}

// The approved oni sheets are four rows: idle, attack, hit, and ash.
const oniStrikeTimes=[0,.15,.23,.37];
const oniStrikeDuration=.50;
const oniAshTimes=[0,.16,.305,.43];
const oniAshDuration=.57;
function oniFrame(m){
 if(!m.alive)return 12+oniAshTimes.findLastIndex(start=>oniAshDuration-m.death>=start);
 if(m.hurt>0)return 8+Math.min(3,Math.floor((.32-m.hurt)/.08));
 if(m.oniStrike!=null)return 4+oniStrikeTimes.findLastIndex(start=>m.oniStrike>=start);
 return Math.floor((time+m.seed)*(m.walking?5:3))%4;
}
function drawOni(art,m,oni){
 const frame=oniFrame(m);
 const w=art.naturalWidth/4,h=art.naturalHeight/4;
 const scale=oni.height/290;
 ctx.save();
 ctx.translate(m.x,m.y);
 ctx.scale(m.facing===1?-scale:scale,scale);
 if(frame===15)ctx.globalAlpha*=Math.max(0,Math.min(1,m.death/(oniAshDuration-oniAshTimes[3])));
 ctx.drawImage(art,(frame%4)*w,Math.floor(frame/4)*h,w,h,-w/2,-326,w,h);
 ctx.restore();
}
// Sample contact once on the fully extended pose. Moving behind or away avoids the strike.
function updateOniStrike(m,oni,dt){
 if(m.hurt>0||m.stun>0){m.oniStrike=null;return false;}
 const dx=p.x-m.x,withinReach=Math.abs(dx)<=oni.reach&&Math.abs(p.y-m.y)<42;
 if(m.oniStrike==null){
  if(!withinReach||immune>0)return false;
  m.facing=Math.sign(dx)||m.facing||-1;
  m.oniStrike=0;
 }
 const previous=m.oniStrike,elapsed=previous+dt;
 m.oniStrike=elapsed<oniStrikeDuration?elapsed:null;
 return previous<oniStrikeTimes[2]&&elapsed>=oniStrikeTimes[2]&&immune<=0&&withinReach&&dx*m.facing>=-10;
}
function drawFieldMonster(field,m){
 const art=trainingFieldImage(field,'monster');
 if(!art?.naturalWidth)return;
 if(field.oni){drawOni(art,m,field.oni);return;}
 let row,frame;
 if(!m.alive){row=4;frame=Math.min(3,Math.floor((.9-m.death)/.18));}
 else if(m.hurt>0){row=3;frame=Math.min(3,Math.floor((.32-m.hurt)/.08));}
 else if(m.strikeEnd>time){row=0;frame=Math.max(0,Math.min(3,Math.floor((time+.4-m.strikeEnd)*10)));}
 else{row=m.walking?1:2;frame=Math.floor((time+m.seed)*(m.walking?7:3))%4;}
 const scale=field.size*1.30*(field.spriteScale??1)/290;
 ctx.save();
 ctx.translate(m.x,m.y);
 ctx.scale(m.facing===1?-scale:scale,scale);
 ctx.drawImage(art,frame*344,row*290,344,290,-172,-285,344,290);
 ctx.restore();
}
function drawFieldTerrain(field){
 const floor=trainingFieldImage(field,'floor');
 if(!floor?.naturalWidth)return;
 // Forest terrain sheets register their walkable surface at 30% of the sprite height.
 const forest=field.job==='archer';
 const surfaceFraction=field.floorSurface??(forest ? .30 : null);
 const top=surfaceFraction!=null?H-(H-GROUND)/(1-surfaceFraction):GROUND-(field.art==='yard'||field.art==='pass'?38:10);
 const height=H-top;
 const inset=forest||field.job==='mage'||field.job==='water'?0:5;
 const tileWidth=field.job==='water'?Math.round(height*floor.naturalWidth/floor.naturalHeight):1000;
 for(let x=Math.floor(cam/tileWidth)*tileWidth;x<Math.min(WORLD,cam+W+1);x+=tileWidth){
  ctx.drawImage(floor,inset,0,floor.naturalWidth-2*inset,floor.naturalHeight,x,top,tileWidth+1,height);
 }
 for(const b of platforms){
  if(b.x+b.w<cam||b.x>cam+W)continue;
  const part=fieldLedgePart(field,b.w);
  const art=trainingFieldImage(field,part);
  if(!art?.naturalWidth)continue;
  const ledgeHeight=Math.min(84,b.w*art.naturalHeight/art.naturalWidth);
  const surface=field.ledgeSurface!=null?ledgeHeight*field.ledgeSurface:forest?ledgeHeight*.30:field.art==='pass'?22:5;
  ctx.drawImage(art,b.x,b.y-surface,b.w,ledgeHeight);
 }
}
function drawMobHealth(m,height=82){
 if(!m.alive||(m.hp>=m.maxHP&&!m.cardStacks&&!m.darkMarks))return;
 if(m.darkMarks)drawShadeFrame('dark-marks',m.darkMarks-1,m.x,m.y-height-17,30);
 if(m.cardStacks){
  const label='× '+m.cardStacks;
  const width=42+String(m.cardStacks).length*11;
  const left=m.x-width/2,top=m.y-height-27;
  ctx.save();
  ctx.shadowColor='#273039';ctx.shadowBlur=2;
  if(typeof Image!=='undefined'){
   const icon=portraitLayer('wildcard-stack','projectiles');
   if(icon.naturalWidth)ctx.drawImage(icon,left+3,top+3,20,18);
  }
  ctx.textBaseline='middle';
  text(ctx,label,left+26,top+12,16,'#fff8df','left');
  ctx.restore();
 }
 block(ctx,m.x-24,m.y-height,48,6,'#344c43');
 block(ctx,m.x-22,m.y-height+2,44*Math.max(0,m.hp)/m.maxHP,2,'#e6ca7b');
}

function damageMob(m,kind,dir,amount=damage(kind),stun=0,sound=true,numberOffset=0){if(!m.alive)return;
 if(amount>0&&isPaladin()&&holyState.casts.has(kind)){markHolyTarget(m,kind,dir);if(!m.alive)return;}
 if(amount>0&&isBreaker()&&p.jobSkills?.impactLoad&&kind!=='impactLoad'&&kind!=='burn')ironRounds=Math.min(10,ironRounds+1);
 if(kind==='fireball'||kind==='meteor')m.burn={time:3,ticks:3,fireball:kind==='fireball',amount:Math.max(1,amount*.035)};
if(kind==='waterSurface'||kind==='waterWheel'){
 const height=monsterHitHeight(m);
 fx(kind+'SplashHit',m.x,m.y-height*.5,dir,kind==='waterWheel'?.34:.22);
}
if(kind==='lightning')m.shock=.36;
m.hp=Math.max(0,m.hp-amount);if(kind!=='burn'){if(m.oniStrike!=null)m.oniStrike=null;if(sound&&kind!=='fireball')leafSound.play(kind==='lightning'?'magicBoltImpact':kind==='piercing'?'pierceHit':kind==='arrow'?'arrowImpact':kind==='punch'?'adventurerPunchHit':kind==='rock'?'adventurerRockHit':'hit');const strong=['punch','megaSlash','earthQuake','meteor'].includes(kind);m.stun=Math.max(m.stun||0,stun);m.hurt=.32;m.knock=dir*(strong?470:kind==='rock'?260:200);m.recoil=strong?17:9;}floats.push({x:m.x,y:m.y-75-numberOffset,t:1,damage:'monster',txt:String(Math.round(amount)),color:kind==='burn'?'#f69b55':amount>40?'#efaa55':kind==='rock'?'#b9d8ef':'#fff5cf'});if(m.hp<=0){m.darkMarks=0;m.holyMark=0;clearElementalStatuses(m);offerSoul(m);m.cardStacks=0;m.alive=false;invalidateDruidLinkMonster(m);offerDruidFertilizer(m);m.t=7;m.death=monsterDeathDuration(m);m.oniStrike=null;if(m.king){defeatKingSlime();return;}if(m.kingMinion)return;dropRewards(m);p.kills++;recordShadowLegionQuestKill();recordSiegeMarchQuestKill();recordWorldTreeQuestKill();if(p.questAccepted[p.map]&&!p.rewards[p.map])p.mapKills[p.map]++;gainXP(m.xp);save();}}
function launchRock(dir,reach,height,amount){
 const scale=fieldArtScale.player;
 projectiles.push({kind:'rock',amount,x:p.x+dir*reach*scale,y:p.y-height*scale,
  releaseY:p.y-height*scale,flightY:p.y-34,vx:dir*650,life:1.15,dir,trail:[]});
}
function monsterDeathDuration(m){
 if(m.king||m.kingMinion)return .38;
 if(MAPS[p.map].monsterArt?.oni)return oniAshDuration;
 return p.map<3||MAPS[p.map].fieldArt ? .9 : .38;
}
function monsterHitHeight(m){
 const field=MAPS[p.map].monsterArt;
 if(field?.oni)return field.oni.height*fieldArtScale.monster;
 return m.king?kingSlimeDrawHeight(kingFight.phase)*fieldArtScale.monster:
  field?field.size*1.30*fieldArtScale.monster*.86:68;
}
function monsterHitHalfWidth(m,height){
 return m.king?112:MAPS[p.map].monsterArt?height*.31:26;
}
function segmentCrossesMonster(m,x0,y0,x1,y1,xPadding,yPadding,below=yPadding){
 const height=monsterHitHeight(m),halfWidth=monsterHitHalfWidth(m,height);
 const dx=x1-x0;
 const left=m.x-halfWidth-xPadding,right=m.x+halfWidth+xPadding;
 if(Math.max(x0,x1)<left||Math.min(x0,x1)>right)return false;
 const enter=dx?Math.max(0,Math.min((left-x0)/dx,(right-x0)/dx)):0;
 const exit=dx?Math.min(1,Math.max((left-x0)/dx,(right-x0)/dx)):1;
 const a=y0+(y1-y0)*enter,b=y0+(y1-y0)*exit;
 return Math.min(a,b)<=m.y+yPadding&&Math.max(a,b)>=m.y-height-below;
}
function advanceShadowVolley(a){
 while(a.shadowShots<3&&a.elapsed>=a.duration*(a.shadowShots+1)/4){
  a.shadowShots++;
  const size=fieldArtScale.player,range=equippedWeapon()?.range??530;
  const target=archerTargets(range,245,1,a.dir)[0];
  const dx=target?Math.min(41*size,Math.abs(target.x-p.x)*.5):41*size;
  const x=p.x+a.dir*dx,y=p.y-(a.airVolley?80:79)*size;
  const angle=target?Math.atan2(target.y-30-y,target.x-x):a.dir<0?Math.PI:0;
  shoot('arrow',a.dir,a.volleyPower,{x,y,vx:760*Math.cos(angle),vy:760*Math.sin(angle),life:range/760+.14,
   forwardOrigin:p.x,fieldOrigin:true,shadowArrow:true,enchanted:shadowEnchantTime>0,enchantRank:p.jobSkills?.shadowEnchant||1});
  leafSound.play('bowRelease');
 }
}
function drawShadowArrowFx(view,frame,x,y,angle,width){
 const image=portraitLayer('arrow-'+view,'shadow-archer');
 if(!image.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,frame*256,0,256,128,-width*(view==='flight'?.92:.5),-width/4,width,width/2);ctx.restore();
}
function siegeAim(dir,y,fallback){
 let nearest=null,distance=Infinity;
 for(const mob of mobs){
  if(!mob.alive||(mob.x-p.x)*dir<=0)continue;
  const d=Math.hypot(mob.x-p.x,mob.y-p.y);
  if(d<distance){distance=d;nearest=mob;}
 }
 if(!nearest)return {angle:fallback,level:false};
 if(Math.abs((nearest.base??nearest.y)-p.y)<=1)return {angle:0,level:true};
 const center=nearest.y-monsterHitHeight(nearest)/2;
 return {angle:Math.atan2(center-y,Math.abs(nearest.x-p.x)),level:false};
}
function bloomDamage(r,power,radius,height){
 for(const mob of mobs){
  if(mob.alive&&Math.abs(mob.x-r.x)<=radius+monsterHitHalfWidth(mob,monsterHitHeight(mob))&&
     mob.y>=r.y-height&&mob.y-monsterHitHeight(mob)<=r.y+3)damageMob(mob,'fragmentBloom',r.dir,power,0,false);
 }
}
function advanceBloom(r,dt){
 const gravity=900;
 if(r.bloom==='fire'){
  r.life=Math.max(0,r.life-dt);
  const ticks=Math.min(8,Math.floor((4-r.life+.000001)*2));
  while(r.ticks<ticks){r.ticks++;bloomDamage(r,r.amount*heavyPercent('bloomFire',r.bloomRank)/100,59,28);}
  return;
 }
 if(r.bloom==='open'){r.life-=dt;return;}
 const t=r.bloom==='seed'?Math.min(dt,-r.vy/gravity):dt;
 const x=r.x+r.vx*t,y=r.y+r.vy*t+gravity*t*t/2;
 if(r.bloom==='bomb'){
  let floor=GROUND;
  for(const b of platforms){
   if(b.y<r.y||b.y>y||b.y>=floor)continue;
   const at=2*(b.y-r.y)/(r.vy+Math.sqrt(r.vy*r.vy+2*gravity*(b.y-r.y))||1);
   const hitX=r.x+r.vx*at;
   if(hitX>=b.x&&hitX<=b.x+b.w)floor=b.y;
  }
  if(y>=floor){
   const fall=Math.max(0,floor-r.y);
   const at=2*fall/(r.vy+Math.sqrt(r.vy*r.vy+2*gravity*fall)||1);
   r.x+=r.vx*at;r.y=floor;r.bloom='fire';r.life=4;r.ticks=0;
   bloomDamage(r,r.amount*heavyPercent('fragmentBloom',r.bloomRank)/100+(r.bombPower||0),90,68);leafSound.play('bombBurst');return;
  }
 }
 r.x=x;r.y=y;r.vy+=gravity*t;
 if(r.bloom==='seed'&&r.vy>=-.000001){
  r.bloom='open';r.life=.18;leafSound.play('bowRelease');
  for(let i=0;i<6;i++)projectiles.push({kind:'fragmentBloom',bloom:'bomb',x,y,dir:r.dir,vx:r.dir*(67.5+(i-2.5)*100),vy:45+Math.abs(i-2.5)*14,amount:r.amount,bloomRank:r.bloomRank,bombPower:i===0?r.bombPower:0,life:1});
 }
}
// Bottom edge of the solid embers in each grounded atlas frame (192 px cells).
const bloomGroundEdges=[182,184,178,179,178,180,186,172,172,172,170,170,170,170];
function drawBloom(r){
 const flight=r.bloom==='seed'||r.bloom==='open';
 const grounded=r.bloom==='fire';
 let frame,width;
 if(r.bloom==='seed'){
  const progress=Math.max(0,Math.min(1,1+r.vy/600));
  frame=Math.min(7,Math.floor(progress*8));width=84+progress*42;
 }else if(r.bloom==='open'){
  frame=8+Math.min(3,Math.floor((.18-r.life)*4/.18));width=144;
 }else if(grounded){
  const age=4-r.life;
  frame=age<.36?2+Math.min(5,Math.floor(age*6/.36)):8+Math.floor((age-.36)*14)%8;
  width=age<.36?178:120;
 }else{
  frame=r.vy<230?0:1;width=32;
 }
 const atlas=portraitLayer(flight?'bloom-flight-atlas':'bloom-ground-atlas','heavy-archer');
 if(!atlas?.naturalWidth)return;
 const cell=atlas.naturalWidth/4;
 ctx.save();ctx.translate(r.x,r.y);
 if(flight)ctx.scale(r.dir,1);
 if(grounded&&r.life<.25)ctx.globalAlpha=r.life*4;
 const top=grounded?1-bloomGroundEdges[frame-2]*width/cell:-width/2;
 ctx.drawImage(atlas,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,-width/2,top,width,width);
 ctx.restore();
}
function chargeStage(seconds){return seconds>=3?3:seconds>=1.5?2:1;}
function releaseChargeShot(a){
 if(a.released)return;
 const stage=chargeStage(Math.max(a.elapsed,(performance.now()-a.startedAt)/1000));
 const nextFloor=platforms.reduce((best,b)=>b.y<p.y-30?Math.max(best,b.y):best,-Infinity);
 const gap=Number.isFinite(nextFloor)?p.y-nextFloor:124;
 const upper=stage===3?Math.max(38,gap-52+6):stage===2?22:8;
 const lower=stage===3?52:stage===2?22:8;
 shoot('arrow',a.dir,basicPower()*heavyPercent(['','chargeQuick','chargeHalf','chargeFull'][stage],a.rank)/100,{
  chargeStage:stage,upper:upper*2,lower:lower*2,fieldOrigin:true,x:p.x+a.dir*36,y:p.y-52,vx:a.dir*2520,vy:0
 });
 a.released=true;a.elapsed=0;a.duration=.28;a.stage=stage;
 leafSound.play(stage===1?'bowRelease':'heavyArrow');
}
function drawChargeArrow(r){
 const im=portraitLayer('charge-'+r.chargeStage,'heavy-archer');
 if(!im?.naturalWidth)return;
 const center=[0,38,52,150][r.chargeStage],half=13,w=470;
 ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.dir,1);
 const strip=(sy,sh,dy,dh)=>ctx.drawImage(im,0,sy,im.naturalWidth,sh,-w*.87,dy,w,dh);
 strip(0,center-half,-r.upper,r.upper-8);
 strip(center-half,2*half,-8,16);
 strip(center+half,im.naturalHeight-center-half,8,r.lower-8);
 ctx.restore();
}
function heavyProjectileDamage(r,target){
 return r.lockBossAmount!=null&&(target.king||target.boss||target.isBoss)?r.lockBossAmount:r.amount;
}
function applyHit(a){
 if(a.kind==='laserArm'){throwLaserArm(a);return;}
 if(a.kind==='basic'&&a.crossbow&&isMechanic()&&p.equipment?.weapon==='crossbow'){
  fireMechanicVolley(a,damage('basic')*.5);
  return;
 }
 if(a.kind==='fragmentBloom'){
  shoot('arrow',a.dir,basicPower(),{bloom:'seed',bloomRank:a.rank||p.jobSkills?.fragmentBloom||1,fieldOrigin:true,x:p.x+a.dir*35,y:p.y-77,vx:a.dir*400,vy:-600});
  leafSound.play('heavyArrow');return;
 }
 if(a.kind==='lockOn'){
  const x=p.x;
  for(const target of a.targets){
   if(!target.alive)continue;
   const targetY=target.y-Math.min(40,monsterHitHeight(target)/2);
   const y=Math.abs(target.y-p.y)<=1?targetY:p.y-40;
   const angle=Math.atan2(targetY-y,target.x-x);
   const dir=Math.sign(target.x-x)||a.dir;
   shoot('arrow',dir,basicPower()*heavyPercent('lockOn',a.rank)/100,{lockRay:true,lockBossAmount:basicPower()*heavyLockBossPercent/100,heavyArt:'heavy-arrow',fieldOrigin:true,x,y,vx:7200*Math.cos(angle),vy:7200*Math.sin(angle)});
   jobFX.push({kind:'lockBeam',x,y,angle,arrow:projectiles.at(-1),life:.22,max:.22});
  }
  fx('fiveFlash',x+a.dir*28,p.y-40,a.dir,.20);leafSound.play('heavyArrow');return;
 }
 if(a.kind==='fiveVolley'){
  const x=p.x,y=p.y-91;
  const volleyAngle=-10*Math.PI/180;
  const aim=siegeAim(a.dir,y,volleyAngle);
  for(const degrees of [-6,-3,0,3,6]){
   const angle=Math.max(-Math.PI/2+.001,Math.min(Math.PI/2-.001,aim.angle+degrees*Math.PI/180));
   const launchY=aim.level?p.y-63:y;
   shoot('arrow',a.dir,basicPower()*heavyPercent('fiveVolley',a.rank)/100,{heavyArt:'heavy-arrow',fieldOrigin:true,x,y:launchY,vx:a.dir*1410*Math.cos(angle),vy:1410*Math.sin(angle)});
  }
  fx('fiveFlash',x,aim.level?p.y-63:y,a.dir,.22);leafSound.play('heavyArrow');return;
 }
 if(a.kind==='siegeMode'){
  const {angle}=siegeAim(a.dir,p.y-63,0);
  shoot('arrow',a.dir,basicPower()*3,{heavyArt:'siege-arrow',fieldOrigin:true,forwardOrigin:p.x,
   x:p.x,y:p.y-63,vx:a.dir*1650*Math.cos(angle),vy:1650*Math.sin(angle),life:1.2});
  leafSound.play('heavyArrow');return;
 }
 if(a.heavyShot!=null){
  const strong=a.heavyShot===2;
  const y=p.y-(strong?69:75);
  const angle=strong?siegeAim(a.dir,y,0).angle:0;
  const speed=strong?1575:1290;
  heavyBasicIndex=(a.heavyShot+1)%3;
  shoot('arrow',a.dir,damage('basic')*(strong?2:1),{
   heavyArt:strong?'heavy-arrow':'arrow',giltBasic:true,fieldOrigin:true,forwardOrigin:p.x,
   x:strong?p.x:p.x+a.dir*36,y,vx:a.dir*speed*Math.cos(angle),vy:speed*Math.sin(angle)
  });
  leafSound.play(strong?'heavyArrow':'bowRelease');return;
 }
 if(a.kind==='crowStrike'){releaseCrowMarker(a.dir,a.rank);return;}
 if(a.kind==='abyssPiercer'){releaseGreatArrow(a.dir,a.rank);return;}
 if(a.celestial){releaseCelestialWave(a);return;}
 if(a.yokaiBasic)return;
 if(a.wildcardBasic!=null){launchWildcardCard(a);leafSound.play('fighterBasicSwing');return;}
 if(a.beamForm!=null){strikeEnergyBeam(a,false);return;}
 if(a.qiForm!=null){launchQiOrb(a);return;}
 if(a.waterBasic!=null)leafSound.play(['blackBladeDraw','dualSlash','swordShieldSwing','dualThrust','dualSlash'][a.waterBasic]);
 if(a.kind==='basic'&&p.job==='fighter')leafSound.play('fighterBasicSwing');
 if(a.swordShieldBasic)leafSound.play('swordShieldSwing');
 if(a.dualBladeAttack)leafSound.play(a.dualBladeAttack.endsWith('Thrust')?'dualThrust':'dualSlash');
 if(a.kind==='basic'&&!p.job)leafSound.play('adventurerSwordSwing');if(JOB_SKILLS[a.kind]){applyJobSkill(a);return;}if(a.kind==='basic'&&p.job==='archer'&&equippedWeapon()){launchArcherArrow(a.dir,damage('basic'),false,a.longbow?p.y-80:a.shortbow?p.y-77:undefined);return;}if(a.kind==='basic'&&p.job==='mage'&&equippedWeapon()){launchMageShot('bolt',a.dir,damage('basic'));return;}if(a.kind==='rock'){leafSound.play('adventurerRock');
 if(isBladeDancer()){launchRock(a.dir,custom.gender==='female'?57:51,92);return;}
 if(isYokai()){
  const origin=yokaiRockOrigin(a.dir),scale=fieldArtScale.player;
  launchRock(a.dir,(origin.x-p.x)*a.dir/scale,(p.y-origin.y)/scale);
  return;
 }
 if(p.job==='mage'&&['distanceStaff','spellbook'].includes(p.equipment?.weapon)){
  const female=custom.gender==='female';
  const book=p.equipment.weapon==='spellbook';
  const dx=book?(female?51:54):(female?46:49);
  const height=book?(female?97:93):(female?80:77);
  launchRock(a.dir,dx,height);
  return;
 }
 const staffThrow=p.job==='mage'&&p.equipment?.weapon==='staff';
 const reach=a.greatswordSkill?42:a.swordShieldSkill?50:a.dualBladeSkill?49:a.crossbow?67:a.shortbow?43:staffThrow?(custom.gender==='female'?74:72):p.job==='mage'?52:38;
 const height=a.greatswordSkill?95:a.swordShieldSkill?79:a.dualBladeSkill?81:a.shortbow?82:staffThrow?(custom.gender==='female'?89:82):p.job==='mage'?67:(p.job==='fighter'||!p.job||a.longbow||a.crossbow)?78:34;
 launchRock(a.dir,reach,height);return;}
 const scale=a.darkCut!=null?darkCutScale:1;
 const reach=(a.kind==='punch'?145:equippedWeapon()?.range??105)*scale;
 let connected=false;for(const m of mobs)if(m.alive&&Math.abs(m.x-p.x)<reach&&Math.abs(m.y-p.y)<65*scale&&(m.x-p.x)*a.dir>-22*scale){
 damageMob(m,a.kind,a.dir,undefined,0,!a.dualBladeAttack);
 if(a.kind==='basic'&&!connected)gainBladeRhythm();
 connected=true;
 }
 if(connected&&a.dualBladeAttack)leafSound.play('dualContact');}
function skillLocksMovement(){
 return Boolean(action&&action.kind!=='bladeRing'&&action.kind!=='meteorChalk'&&(action.kind!=='basic'||action.heavyShot!=null||action.breaker||action.druidSeed||action.yokaiBasic));
}
let shadowEnchantTime=0;
let shadowStepReady=false, shadowPad=null;
function shadowStepFrame(){
 const elapsed=time-shadowPad.start;
 return [0,.025,.05,.075,.10,.16,.23,.31].filter(at=>elapsed>=at).length-1;
}
function drawShadowStepPad(){
 if(!shadowPad||time-shadowPad.start>=.39)return;
 const image=portraitLayer('step-pad','shadow-archer');
 if(image.naturalWidth)ctx.drawImage(image,shadowStepFrame()*256,0,256,256,shadowPad.x-30,shadowPad.y-30,60,60);
}
function jump(){
 if(scholarFlight||!started||menuOpen||kingFight?.sticky||skillLocksMovement())return;
 if(isShadowArcher()&&p.jobSkills?.shadowStep){
  if(shadowStepReady){
   shadowStepReady=false;shadowPad={x:p.x,y:p.y,start:time};p.vy=-650;
   leafSound.play('adventurerHighJump');return true;
  }
  if(shadowPad||Math.abs(p.vy)>=.01)return;
  if(p.y!==GROUND&&!platforms.some(b=>p.x>b.x-12&&p.x<b.x+b.w+12&&Math.abs(p.y-b.y)<.01))return;
  shadowStepReady=true;
 }
 if(Math.abs(p.vy)<.01){fighterHighJump=false;p.vy=-650;leafSound.play('jump');return true;}
}
function diagonalJump(direction){if(jump())diagonalJumpDirection=direction;}
function dropThrough(){
 if(scholarFlight)return;
 if(!started||menuOpen||kingFight?.sticky||skillLocksMovement()||Math.abs(p.vy)>.01)return;
 if(travelPortal())return;
 const standing=platforms.some(b=>Math.abs(p.y-b.y)<.01&&p.x>b.x-12&&p.x<b.x+b.w+12);
 if(!standing)return;
 // Start below this one-way platform so the next collision can be a lower floor.
 p.y+=2;
 p.vy=110;
}
function highJump(){if(!started||menuOpen||kingFight?.sticky||skillLocksMovement()||(isPaladin()&&arch.remaining>0))return;if(!p.skills.highJump)return msg('스킬창에서 하이점프를 배워 주세요.');if(jumpCool>0||Math.abs(p.vy)>.01)return;refreshRan();gainSlayerPride();gainBladeRhythm();gainInnerQi();buildPistonStack();fighterHighJump=p.job==='fighter'||isDarkKnight();p.vy=-1000;leafSound.play('adventurerHighJump');jumpCool=2;jumpFX=.6;}
$('skill').onclick=punch;$('rock').onclick=throwRock;$('highJump').onclick=highJump;$('basic').onclick=hit;
const ACTIONS={jump,jumpLeft:()=>diagonalJump(-1),jumpRight:()=>diagonalJump(1),dropThrough,basic:hit,punch,rock:throwRock,highJump,talk,potion,skills:()=>openMenu('skills'),settings:()=>openMenu('settings'),equipment:()=>openCharacterTab('Equipment'),inventory:()=>openMenu('inventory'),stats:()=>openCharacterTab('Stats'),...Object.fromEntries(jobControls.map((id,i)=>[id,()=>useJobSlot(i)]))};
function handleKeyDown(e){
 if(!started||window.leafLoading||e.ctrlKey||e.metaKey||e.altKey)return;
 if(capturing){
  e.preventDefault();e.stopPropagation();
  if(e.code==='Escape'){capturing=null;refreshMenus();return;}
  if(Object.values(FIXED_BINDINGS).includes(e.code)){
   $('bindingStatus').textContent='이 키는 메뉴에 고정되어 있어요. 다른 키를 눌러 주세요.';
   return;
  }
  if(validKey(e.code)&&assignKey(capturing,e.code)){capturing=null;refreshMenus();hud();}
  return;
 }
 if(e.code==='Escape'){
  e.preventDefault();
  if(!e.repeat){
   if(menuOpen)closeMenu();
   else openMenu('settings');
  }
  return;
 }
 if(action?.kind==='skyBomb'&&!action.released&&!menuOpen&&['ArrowLeft','ArrowRight',bindings.left,bindings.right].includes(e.code)){
  e.preventDefault();keys.add(e.code);return;
 }
 const id=controlOnKey(e.code);
 if(!id)return;
 e.preventDefault();
 if(MENU_ACTIONS.has(id)){if(!e.repeat)ACTIONS[id]();return;}
 if(id==='talk'&&(menuOpen==='villager'||menuOpen==='mentor')){
  if(!e.repeat)advanceConversation();
  return;
 }
 if(menuOpen)return;
 keys.add(e.code);
 if(!e.repeat)withScholarInput(e.code,()=>ACTIONS[id]?.());
}
window.addEventListener('keydown',handleKeyDown);
window.addEventListener('keyup',e=>{keys.delete(e.code);releaseScholarInput(e.code);});
window.addEventListener('blur',clearHeldInputs);
document.querySelectorAll('#touch [data-key]').forEach(button=>{
 const id=button.dataset.key;
 button.onpointerdown=e=>{
  if(e.button!==0||touchActions.has(id)||!started||menuOpen||window.leafLoading)return;
  e.preventDefault();
  button.setPointerCapture(e.pointerId);
  touchActions.set(id,e.pointerId);
  withScholarInput(e.pointerId,()=>ACTIONS[id]?.());
 };
 const release=e=>{
  releaseScholarInput(e.pointerId);if(touchActions.get(id)===e.pointerId)touchActions.delete(id);
 };
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
 button.onclick=e=>{if(e.detail===0)ACTIONS[id]?.();};
});
function shadeBuffTimer(icon,remaining,duration){
 const elapsed=remaining>0?Math.floor(360*(1-Math.min(remaining/duration,1))):0;
 if(icon._elapsedDegrees!==elapsed){
  icon.style.setProperty('--elapsed',elapsed+'deg');
  icon._elapsedDegrees=elapsed;
 }
}
function updateTanjiroPassives(){
 const learned=started&&isTanjiro()?p.jobSkills:null;
 const ran=Boolean(learned?.waterRan),pride=Boolean(learned?.slayerPride);
 const strip=$('tanjiroPassives');
 if(strip.hidden===(ran||pride))strip.hidden=!(ran||pride);
 if(strip.hidden)return;
 const water=$('ranHud'),badge=$('prideHud');
 if(water.hidden===ran)water.hidden=!ran;
 if(badge.hidden===pride)badge.hidden=!pride;
 if(ran){
  shadeBuffTimer(water,p.ranRemaining||0,3);
  const seconds=String(Math.ceil(Math.min(3,Math.max(0,p.ranRemaining||0))));
  if(water.getAttribute('aria-valuenow')!==seconds){
   water.setAttribute('aria-valuenow',seconds);
   water.querySelector('b').textContent=seconds;
  }
 }
 if(pride){
  shadeBuffTimer(badge,p.prideRemaining||0,slayerPrideDuration);
  const stacks=p.prideStacks||0;
  if(badge.getAttribute('aria-valuenow')!==String(stacks)){
   badge.setAttribute('aria-valuenow',String(stacks));
   badge.querySelector('b').textContent=String(stacks);
  }
 }
}
function hud(){
 updateTanjiroPassives();
 const map=MAPS[p.map];
 const ammo=$('ironRoundBadge');ammo.hidden=!isBreaker()||!p.jobSkills?.impactLoad;
 if(!ammo.hidden){
  const label='철갑탄 '+ironRounds+'/10'+(ironRoundsArmed?' · 격발 준비':'');
  if(ammo.title!==label){
   ammo.title=label;ammo.setAttribute('aria-valuenow',String(ironRounds));ammo.setAttribute('aria-valuetext',label);
   ammo.classList.toggle('armed',ironRoundsArmed);
   Array.from(ammo.children).forEach((round,i)=>round.classList.toggle('loaded',i<ironRounds));
  }
 }
 const gardenBadge=$('druidGardenBadge'),gardenRank=druidGardenRank();
 gardenBadge.hidden=!started||!gardenRank;
 if(!gardenBadge.hidden){
  const flowers=druidGardenPlants.filter(plant=>plant.state==='flower').length;
  const seeds=druidGardenPlants.length-flowers,cap=druidGardenSettings(gardenRank).capacity;
  const label='씨앗 '+seeds+' · 꽃 '+flowers+' / '+cap,count=$('druidGardenCount');
  if(count.textContent!==label)count.textContent=label;
  gardenBadge.title='생명의 정원 · '+label+' · 지도에서 초록 점은 씨앗, 노란 점은 꽃';
  gardenBadge.setAttribute('aria-label',gardenBadge.title);
 }
 const fairyBadge=$('scholarFairyBadge');
 if(fairyBadge)fairyBadge.hidden=!(isScholar()&&fairy);
 const roarBadge=$('roarBuffBadge');
 roarBadge.hidden=!(isDarkKnight()&&roarBuffTime>0);
 if(!roarBadge.hidden){
  shadeBuffTimer(roarBadge,roarBuffTime,10);
  const seconds=String(Math.ceil(roarBuffTime));
  if(roarBadge.getAttribute('aria-valuenow')!==seconds){
   roarBadge.setAttribute('aria-valuenow',seconds);
   roarBadge.querySelector('b').textContent=seconds;
  }
 }
 const shieldBadge=$('holyShieldBuffBadge');
 const shieldRemaining=isPaladin()?Math.max(0,holyState.ticks-holyState.clock):0;
 shieldBadge.hidden=!(shieldRemaining>0);
 if(!shieldBadge.hidden){
  shadeBuffTimer(shieldBadge,shieldRemaining,10);
  const seconds=String(Math.ceil(shieldRemaining));
  if(shieldBadge.getAttribute('aria-valuenow')!==seconds){
   shieldBadge.setAttribute('aria-valuenow',seconds);
   shieldBadge.querySelector('b').textContent=seconds;
  }
 }
 const orbBadge=$('holyOrbBuffBadge'),orbRemaining=isPaladin()&&typeof holyOrbBuffRemaining==='function'?holyOrbBuffRemaining():0;
 orbBadge.hidden=!(orbRemaining>0);
 if(!orbBadge.hidden){
  shadeBuffTimer(orbBadge,orbRemaining,10);
  const seconds=String(Math.ceil(orbRemaining));
  if(orbBadge.getAttribute('aria-valuenow')!==seconds){
   orbBadge.setAttribute('aria-valuenow',seconds);
   orbBadge.querySelector('b').textContent=seconds;
  }
 }
 const gungnirBadge=$('gungnirBuffBadge'),gungnirRemaining=isPaladin()&&typeof gungnirBuffRemaining==='function'?gungnirBuffRemaining():0;
 gungnirBadge.hidden=!(gungnirRemaining>0);
 if(!gungnirBadge.hidden){
  shadeBuffTimer(gungnirBadge,gungnirRemaining,10);
  const seconds=String(Math.ceil(gungnirRemaining));
  if(gungnirBadge.getAttribute('aria-valuenow')!==seconds){
   gungnirBadge.setAttribute('aria-valuenow',seconds);
   gungnirBadge.querySelector('b').textContent=seconds;
  }
 }
 const tempo=$('cardTempoBadge');
 const qi=innerQiRank(),piston=pistonRank(),soul=soulRank()||(isDarkKnight()&&soulTimers.length?1:0);tempo.hidden=!qi&&!cardTempoRank()&&!piston&&!soul&&!rhythmRank();
 if(!tempo.hidden){
  const icon=$('cardTempoIcon'),stacks=$('cardTempoStacks'),seconds=$('cardTempoSeconds');
  const iconPath=jobSkillIcon(qi?'innerQi':rhythmRank()?'bladeRhythm':soul?'soulHarvest':piston?'pistonDrive':'cardTempo');if(icon.getAttribute('src')!==iconPath)icon.src=iconPath;
  const count=String(qi?activeInnerQi():rhythmRank()?rhythmStacks():soul?soulTimers.length:piston?pistonStacks:cardTempoCount),timeLeft=qi?0:rhythmRank()?p.bladeRhythmRemaining||0:soul?soulTimers[0]||0:piston?pistonSeconds:cardTempoRemaining,active=timeLeft>0,remaining=Math.ceil(timeLeft)+'초';
  if(stacks.textContent!==count)stacks.textContent=count;
  seconds.hidden=!active;
  if(active&&seconds.textContent!==remaining)seconds.textContent=remaining;
  tempo.classList.toggle('active',qi?activeInnerQi()>0:active);
  const label=qi?'내면의 기 '+count+'/10 · 공격속도 +'+(count*15)+'% · 공격력 +'+(count*5)+'%':rhythmRank()?'검무의 리듬 '+count+'/'+rhythmMaxStacks()+' · 공격력 +'+rhythmBonus()+'%'+(active?' · '+remaining:''):soul?'영혼 수확 '+count+'/20 · 공격력 +'+(soulTimers.length+(soul===JOB_SKILLS.soulHarvest.max?10:0))+'%':piston?'피스톤 드라이브 '+count+'/'+(9+piston)+' · 공격력 +'+(pistonStacks+(piston===JOB_SKILLS.pistonDrive.max?10:0))+'%':'카드 템포 '+count+'/10'+(active?' · 공속 '+Math.round(cardTempoSpeed()*100)+'% · '+remaining:'');
  if(tempo.title!==label){tempo.title=label;tempo.setAttribute('aria-label',label);}
 }
 const timer=$('energyPalmTimer');
 timer.hidden=energyPalmTime<=0||!isQiMaster();
 if(!timer.hidden){
  const remaining=Math.ceil(energyPalmTime)+'초';
  if(timer.textContent!==remaining){
   timer.textContent=remaining;
   timer.title='에너지파 · 남은 시간 '+remaining;
   timer.setAttribute('aria-label',timer.title);
  }
 }
 const capped=p.level>=characterLevelCap();
 const needed=xpToNextLevel(p.level),percent=capped?100:Math.max(0,Math.min(100,100*p.xp/needed));
 $('xpFill').style.width=percent+'%';
 const xpLabel=capped?'EXP · MAX':'EXP '+Math.floor(p.xp)+' / '+needed+' · '+percent.toFixed(1)+'%';
 if($('xpLabel').textContent!==xpLabel){
  $('xpLabel').textContent=xpLabel;
  $('xpTrack').setAttribute('aria-valuenow',String(percent));
  $('xpTrack').setAttribute('aria-valuetext',xpLabel);
 }
 $('hudLevel').textContent='Lv. '+p.level;
 $('stats').textContent=custom.name;
 $('hudJob').textContent=currentJobName(p);
 const hpLimit=maxHP(),mpLimit=maxMP();
 $('hpText').textContent=Math.ceil(p.hp)+' / '+hpLimit+(isPaladin()&&holyState.barrier>0?' (+보호막 '+Math.ceil(holyState.barrier)+')':'')+(typeof dewBarrier!=='undefined'&&dewBarrier>0?' (+보호막 '+Math.ceil(dewBarrier)+')':'');
 $('mpText').textContent=Math.floor(p.mp)+' / '+mpLimit;
 $('hpBar').style.width=(p.hp/hpLimit*100)+'%';
 $('mpBar').style.width=(p.mp/mpLimit*100)+'%';
 $('mapName').textContent=map.name+' · '+map.range;
 renderQuestBoard(map);
 updateQuickbar();
}
function update(dt){if(window.leafLoading)return;
 if(action?.kind==='zeroImpact'&&action.elapsed>=3.38&&action.elapsed<3.88){
  if(started&&!menuOpen)action.elapsed+=dt;
  return;
 }
 time+=dt;if(waitingForSpiritCutin(action,dt))return;if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').style.opacity=0;}if(!started||menuOpen)return;
 if(typeof updateRailway==='function')updateRailway(dt);
 if((action?.kind==='siegeMode'||action?.resumeSiege)&&(!isHeavyArcher()||p.equipment?.weapon!=='longbow'||p.hp<=0||p.vy!==0))action=null;
 if(isPaladin())tickHoly(dt);tickConstellation(dt);tickBreakerState(dt);tickCardTempo(dt);updateFighterIdle(dt);adventurerHitTime=action||p.vx||p.vy||adventurerLandingTime?0:Math.max(0,adventurerHitTime-dt);adventurerLandingTime=Math.max(0,adventurerLandingTime-dt);if(!adventurerLandingTime&&p.vy===0&&jumpFX<=0)fighterHighJump=false;const stuckX=kingFight?.sticky?p.x:null;updateJobCombat(dt);if(typeof updateGlaive==="function")updateGlaive(dt);skillCool=Math.max(0,skillCool-dt);rockCool=Math.max(0,rockCool-dt);jumpCool=Math.max(0,jumpCool-dt);jumpFX=Math.max(0,jumpFX-dt);cool=Math.max(0,cool-dt);p.mp=Math.min(maxMP(),p.mp+5*dt);const vortexCasting=action?.kind==='qiVortex';let movementLocked=skillLocksMovement();const ringCast=action?.kind==='bladeRing'?action:null;const backstepping=action?.kind==='windStep';if(action&&!action.waiting){
 const previousElapsed=action.elapsed;
 action.elapsed+=dt;
 if(action.kind==='siegeMarch')advanceMarch(action,previousElapsed);
 if(action.kind==='skyBomb'&&!action.released){
  const left=keys.has('ArrowLeft')||keys.has(bindings.left)||touchActions.has('left');
  const right=keys.has('ArrowRight')||keys.has(bindings.right)||touchActions.has('right');
  action.targetX=skyAimX(action.targetX+(Number(right)-Number(left))*W*.38*dt,action.dir);
 }
 if(action.shadowShots!=null)advanceShadowVolley(action);
 if(action.kind==='shadowLegion'&&previousElapsed===0)summonLegion();
 if(action.kind==='moonHunt')advanceHunt(action);
 if(action.kind==='spiralVolley')advanceSpiralVolley(action);
 if(action.kind==='archangel'&&previousElapsed===0)leafSound.play('archArrive');
 if(action.kind==='archangel'&&previousElapsed<action.duration&&action.elapsed>=action.duration)arch.remaining=15;
 if(action.kind==='holyRevelationSlam')advanceRevelation(action,previousElapsed);
 if(action.kind==='holyShield'||action.kind==='holySword'||action.kind==='holyOrb'||action.kind==='gungnir')advanceHoly(action,previousElapsed);
 if(action.kind==='hundredFlash')advanceHundred(action);
 if(action.kind==='bladeStep')advanceBladeStep(action);
 if(action.kind==='spiralDash')advanceSpiral(action,previousElapsed);
 if(action.kind==='bladeFlurry')advanceBladeFlurry(action,previousElapsed);
 if(action.kind==='nightParade')advanceNightParade(action,previousElapsed);
 if(action.kind==='lastWish')tickLastWish(action);
 if(action.kind==='giantStar'&&!action.thrown&&action.elapsed>=.38){action.thrown=true;throwGiantStar(action.dir);}
 if(action.kind==='constellation'&&!action.released){markConstellation(action);if(action.elapsed+.000001>=2)releaseConstellation(action);}
  if(action.druidSeed)advanceDruidAttack(action);
 if(action.yokaiBasic)advanceYokaiAttack(action);
 if(action.kind==='lightningJudgment')advanceLightningJudgment(action,previousElapsed);
 if(action.kind==='druidSun')advanceSunflower(action);
 if(action.kind==='elementalVortex')advanceElementalVortex(action,previousElapsed);
 if(action.kind==='deadHand'&&action.target.alive){
  action.targetX=action.target.x;action.targetY=action.target.y;
  if(previousElapsed<.55&&action.elapsed>=.55)leafSound.play('cardSnap');
 }
 if(action.kind==='deathRoar')advanceRoar(action);
 if(action.kind==='abyssJudgment')advanceJudgment(action,previousElapsed);
 if(action.kind==='shadowBlade')advanceShadowBlade(action,previousElapsed);
 if(action.kind==='abyssGrasp')advanceGrasp(action,previousElapsed);
 if(action.kind==='cardBarrage')updateCardBarrage(action);
 if(action.kind==='crossfire'){
  for(const cue of [.18,.45,.81])if(previousElapsed<cue&&action.elapsed>=cue)leafSound.play('greatswordSwing');
 }
 if(action.kind==='cardSpin')updateCardSpin(action,previousElapsed);
 if(action.kind==='qiDragon')advanceAzureDragon(action);
 if(action.kind==='spiritBomb')updateSpiritBomb(action);
 if(action.kind==='energyStream')advanceEnergyStream(action);
 if(action.kind==='hinokamiEnbu')advanceEnbu(action,previousElapsed);
 if(action.kind==='waterFlux')advanceWaterFlux(action);
 if(action.kind==='waterBasin')advanceWaterBasin(action);
 if(action.kind==='waterSeventh')advanceSeventhCast(action);
 if(action.kind==='waterWhirlpool')advanceWaterWhirlpool(action,previousElapsed);
 if(action.kind==='waterRain')updateWaterRain(action,previousElapsed);
 if(action.kind==='waterTide')moveTideDash(action,previousElapsed);
 if(action.kind==='waterWheel')updateWaterWheel(action,previousElapsed);
 if(action.kind==='waterDance'&&!action.recovering)updateWaterDance(action,previousElapsed);
 if(action.kind==='arrowRain')updateRainReleases(action,previousElapsed);
 if(action.spinWeapon){
  if(previousElapsed<twinMoonFrames[4]&&action.elapsed>=twinMoonFrames[4])leafSound.play('twinMoonSweep');
  if(previousElapsed<twinMoonFrames[11]&&action.elapsed>=twinMoonFrames[11])leafSound.play('twinMoonFinishSweep');
 }
 if(action.kind==='ironGuard'){
  if(previousElapsed<ironGuardFrames[1]&&action.elapsed>=ironGuardFrames[1])leafSound.play('ironGuardCharge');
  if(previousElapsed<ironGuardPeakAt&&action.elapsed>=ironGuardPeakAt)leafSound.play('ironGuardShield');
 }
 if(action.shieldMega&&previousElapsed<shieldMegaFrames[2]&&action.elapsed>=shieldMegaFrames[2])leafSound.play('shieldMegaCharge');
 if(action.dualMega&&previousElapsed<dualMegaFrames[2]&&action.elapsed>=dualMegaFrames[2])leafSound.play('dualMegaCross');
 if(action.greatswordMega){
  if(previousElapsed<megaChargeStart&&action.elapsed>=megaChargeStart)leafSound.play('megaCharge');
  if(previousElapsed<megaPingAt&&action.elapsed>=megaPingAt)leafSound.play('megaPing');
 }
 if(action.darkCut!=null&&!action.swingPlayed&&action.elapsed>=action.impactAt-action.duration*.1){
  action.swingPlayed=true;
  leafSound.play('greatswordSwing');
 }
 if(action.greatswordMotion&&!action.swingPlayed&&action.elapsed>=action.duration*greatswordSwingStart[action.greatswordMotion]){
  action.swingPlayed=true;
  leafSound.play('greatswordSwing');
 }
 if(breakerSkills.includes(action.kind))advanceBreakerSkill(action,previousElapsed);
 if(action.prism)advancePrism(action);
 if(action.breaker)advanceBreakerAttack(action,previousElapsed);
 moveFighterAttack(action);if(!action.hit&&action.elapsed>=(action.impactAt??.12)){action.hit=true;applyHit(action);}
 if(action.kind==='earthQuake'&&previousElapsed<twinMoonFrames[14]&&action.elapsed>=twinMoonFrames[14]){
  hitTwinMoon(action,true);
 }
 if(backstepping)moveBackstep(action,previousElapsed);
 if(action.kind==='siegeMode'&&action.elapsed>=action.duration){
  action.elapsed=0;action.hit=false;action.waiting=true;
 }
 if(action.elapsed>=action.duration){
 action=action.resumeSiege??null;
 if(vortexCasting)movementLocked=false;}}immune=Math.max(action?.kind==='waterFlux'||action?.kind==='zeroImpact'?Number.EPSILON:0,immune-dt);let d=((keys.has(bindings.right)||touchActions.has('right'))?1:0)-((keys.has(bindings.left)||touchActions.has('left'))?1:0);if(d||movementLocked||stuckX!==null)diagonalJumpDirection=0;
 d=d||diagonalJumpDirection;if(movementLocked)d=0;if(stuckX!==null){p.x=stuckX;d=0;}p.vx=d*playerWalkSpeed*(1+.03*(ranActive()?p.jobSkills.waterRan:0))*(action&&action.kind!=='bladeRing'&&action.kind!=='meteorChalk'?.35:1);if(d&&(!action||action.kind==='bladeRing'||action.kind==='meteorChalk'))p.dir=d;if(action?.kind!=='siegeMode'&&!isDarkKnight()&&(touchActions.has('basic')||(p.directKeys?keys.has(bindings.basic):quickKeys.some((id,i)=>quickAction(i)==='basic'&&keys.has(bindings[id])))))hit();const walkStartX=p.x;let old=p.y;p.x=Math.max(35,Math.min(WORLD-35,p.x+p.vx*dt));
 if(scholarFlight&&isScholar()){
  const up=keys.has(bindings.jump)||touchActions.has('jump')||touchActions.has('jumpLeft')||touchActions.has('jumpRight');
  const down=keys.has(bindings.dropThrough)||touchActions.has('dropThrough');
  p.vy=movementLocked||stuckX!==null?0:(Number(down)-Number(up))*240;
  p.y=Math.min(GROUND,Math.max(55,p.y+p.vy*dt));
 }else if(shadowPad&&time-shadowPad.start<.10){p.y=shadowPad.y;p.vy=-650;
 }else if(action?.kind!=='zeroImpact'&&action?.kind!=='hinokamiEnbu'&&action?.kind!=='waterFlux'&&action?.kind!=='waterBasin'&&action?.kind!=='moonHunt'&&action?.kind!=='bladeStep'&&action?.kind!=='spiralDash'&&!(action?.kind==='twinImpact'&&action.elapsed<=2.68)&&action?.kind!=='groundUpper'&&!(action?.kind==='ironGrab'&&action.self&&action.phase==='pull')&&!action?.rainPath&&action?.kind!=='spiritBomb'){p.vy+=1550*dt;p.y+=p.vy*dt;let floor=GROUND;for(const b of platforms)if(p.x>b.x-12&&p.x<b.x+b.w+12&&old<=b.y+1&&p.y>=b.y&&p.vy>=0)floor=Math.min(floor,b.y);if(p.y>=floor){if(p.vy>170&&old<floor-.01)adventurerLandingTime=.10;p.y=floor;p.vy=0;shadowStepReady=false;shadowPad=null;diagonalJumpDirection=0;}}
if(ranActive()){
 const walked=Math.abs(p.x-walkStartX);
 if(p.vy===0&&walked>.001&&!movementLocked){
  if(p.ranStride==null||p.ranStride>=46){
   jobFX.push({kind:'ranStep',x:p.x,y:p.y,dir:p.dir,life:.36,max:.36});p.ranStride=0;
  }
  p.ranStride+=walked;
 }else p.ranStride=null;
}
if(ringCast)tickBladeRing(ringCast);
if(action?.motion&&!kingFight?.sticky)moveFighterAttack(action);
if(!(action?.kind==='groundUpper'&&action.target?.king&&action.dragX!=null&&!action.finished)&&!(action?.kind==='abyssGrasp'&&action.elapsed>=graspWindup&&action.victims.some(v=>v.m.king&&v.m.alive)))updateKingAttacks(kingFight?.king?.frostUntil>time?dt*.55:dt);
for(const r of projectiles){if(r.skyBomb){advanceSkyBomb(r,dt);continue;}if(r.bloom){advanceBloom(r,dt);continue;}if(r.kind==='shadowLegion'){advanceLegion(r,dt);continue;}if(r.kind==='crowFlock'){advanceCrowFlock(r,dt);continue;}if(r.kind==='greatArrow'){advanceGreatArrow(r,dt);continue;}if(r.kind==='shadeSeeker'||r.kind==='spinArrow'){advanceShadeSeeker(r,dt);continue;}if(r.kind==='yokaiFlame'){updateYokaiProjectile(r,dt);continue;}if(r.kind==='homingMissile'){updateBreakerMissile(r,dt);continue;}if(r.kind==='hiddenReturn'){updateHiddenReturn(r,dt);continue;}if(r.kind==='cardCyclone'){updateCardCyclone(r,dt);continue;}if(r.kind==='ricochetCard'){updateRicochet(r,dt);continue;}if(r.kind==='orbitDeck'){updateOrbitDeck(r,dt);continue;}if(r.kind==='orbitShot'||r.kind==='cycloneShot'){updateOrbitShot(r,dt);continue;}if(r.kind==='qiVortex'){updateVortex(r,dt);continue;}if(r.kind==='qiVolley'){moveVolleyBolt(r,dt);continue;}if(r.kind==='qiWave'){updateQiWave(r,dt);continue;}if(r.kind==='qiOrb'){updateQiOrb(r,dt);continue;}const oldX=r.fieldOrigin&&r.forwardOrigin!=null&&r.life===r.startLife?r.forwardOrigin:r.x;if(r.exitScreen&&r.life<=dt){r.startLife+=1;r.life+=1;}
 r.life-=dt;
 if((r.gold||r.bluePierce)&&r.kind==='piercing'&&r.life>0){
  const age=r.startLife-r.life;
  if(age>=(r.nextFlightSound??.09)){
   leafSound.play('goldPierceFlight');
   r.nextFlightSound=age+.21;
  }
 }
 r.trail.unshift({x:r.x,y:r.y});r.trail.length=Math.min(r.trail.length,4);if(r.target){updateMagicBolt(r,dt);continue;}const oldY=r.y;
 if(r.scholarStar&&r.starAim?.alive){
  const q=constellationPoint(r.starAim),dx=q.x-r.x,dy=q.y-r.y,distance=Math.hypot(dx,dy);
  if(distance>0){r.vx=r.speed*dx/distance;r.vy=r.speed*dy/distance;}
 }else guideArrow(r,dt);r.x+=r.vx*dt;r.y+=(r.vy||0)*dt;if(r.kind==='rock'){
  const progress=Math.min(1,(1.15-r.life)/.20);
  r.y=r.releaseY+(r.flightY-r.releaseY)*progress;
 }
 if(r.exitScreen){
  const margin=r.chargeStage?470:r.heavyArt==='siege-arrow'?220:155;
  if((r.vx>0&&r.x>cam+W+margin)||(r.vx<0&&r.x<cam-margin)||(r.vy<0&&r.y < -margin)||(r.vy>0&&r.y>H+margin))r.life=0;
 }
 r.hits??=new Set();const targets=mobs.filter(m=>m.alive&&!r.hits.has(m)&&(r.forwardOrigin==null||(m.x-r.forwardOrigin)*r.dir>0)&&((r.pierce===Infinity||r.scholarStar||r.kind==='rock'||r.kind==='wildcardCard')?segmentCrossesMonster(m,oldX,oldY,r.x,r.y,8,r.upper??8,r.lower??8):m.y-30>=Math.min(oldY,r.y)-38&&m.y-30<=Math.max(oldY,r.y)+38&&m.x>=Math.min(oldX,r.x)-22&&m.x<=Math.max(oldX,r.x)+22)).sort((a,b)=>Math.abs(a.x-oldX)-Math.abs(b.x-oldX));for(const target of targets){if(r.kind==='fireball'){areaHit('fireball',target.x,target.y,140,r.amount,r.dir);fx('fireballImpact',target.x,target.y-30,r.dir,.36);leafSound.play('fireballImpact');r.life=0;break;}if(r.twin||r.kind==='piercing'){
 const hitX=Math.max(target.x-22,Math.min(target.x+22,r.x));
 const hitY=Math.max(target.y-68,Math.min(target.y+8,r.y));
 fx(r.blueRound?'doubleShotBlueImpact':r.twin?'doubleShotImpact':r.bluePierce?'pierceBlueImpact':'pierceImpact',hitX,hitY,r.dir,.19,r.gold);
}
if(r.rainColumn)fx('targetRainImpact',target.x,target.y-42,r.dir,.21,r.gold);
if(r.enchanted){splitShadowArrow(r,target);markDarkTarget(target,r.dir);}
if(r.shadowArrow)fx('shadowArrowImpact',target.x,target.y-monsterHitHeight(target)*.5,r.dir,.18);
if(r.kind==='lightning')fx('magicBoltImpact',target.x,target.y-30,r.dir,.24);
if(r.staffBolt){
 fx('staffBoltImpact',Math.max(target.x-22,Math.min(target.x+22,r.x)),Math.max(target.y-68,Math.min(target.y+8,r.y)),r.dir,.22,r.gold,r.blue,r.purple);
 leafSound.play('staffBoltImpact');
}
if(r.kind==='wildcardCard')addWildStacks(target,1);
damageMob(target,r.kind==='wildcardCard'?'basic':r.kind||'rock',r.dir,heavyProjectileDamage(r,target)??damage('rock'),0,!r.staffBolt);r.hits.add(target);
if(r.bombPower){
 const power=r.bombPower;r.bombPower=0;
 const x=target.x,y=target.y-monsterHitHeight(target)/2;
 fx('bombBurst',x,y,r.dir,.48);leafSound.play('bombBurst');
 for(const mob of mobs){
  if(!mob.alive)continue;
  const h=monsterHitHeight(mob);
  const dx=Math.max(0,Math.abs(mob.x-x)-monsterHitHalfWidth(mob,h));
  const dy=Math.max(0,y-mob.y,mob.y-h-y);
  if(Math.hypot(dx,dy)<=124)damageMob(mob,'bombArrow',r.dir,power,0,false);
 }
}
if(r.hits.size>=(r.pierce||1)){r.life=0;break;}}}projectiles=projectiles.filter(r=>r.life>0);
const mobArt=MAPS[p.map].monsterArt,oni=mobArt?.oni;
for(const m of mobs){if(m.alive&&(rainHolds(m)||graspHolds(m)))continue;if(action?.kind==='qiDragon'&&!action.released&&action.targets.has(m)&&m.alive&&!m.king&&!m.boss&&!m.kingMinion){m.hurt=Math.max(0,m.hurt-dt);continue;}if(!m.alive){m.t-=dt;m.death=Math.max(0,m.death-dt);m.x+=m.knock*dt;m.knock*=Math.exp(-10*dt);if(m.t<=0&&!m.king&&!m.kingMinion){m.alive=true;m.gardenFertilizerDropped=false;Object.assign(m,trainingStats());m.maxHP=m.hp;clearElementalStatuses(m);m.shock=0;m.x=m.home;m.stun=0;m.hurt=0;m.recoil=0;m.knock=0;}continue;}tickBurn(m,dt);if(!m.alive)continue;if(m.king){m.hurt=Math.max(0,m.hurt-dt);m.knock=0;continue;}m.shock=Math.max(0,(m.shock||0)-dt);m.stun=Math.max(0,(m.stun||0)-dt);m.hurt=Math.max(0,m.hurt-dt);m.recoil*=Math.exp(-10*dt);if(action?.target===m&&((action.kind==='ironGrab'&&action.phase!=='retract')||(action.kind==='groundUpper'&&action.dragX!=null&&!action.finished))){m.knock=0;continue;}const patrolDt=m.frostUntil>time?dt*.55:dt;const beforePatrol=m.x;m.x+=m.knock*dt;m.knock*=Math.exp(-9*dt);if(m.hurt<=0&&m.stun<=0&&m.oniStrike==null){if(m.kingMinion)m.x+=Math.sign(p.x-m.x)*85*patrolDt;else m.x+=(m.home+Math.sin(time*.7+m.seed)*52-m.x)*Math.min(1,patrolDt*2);}m.x=m.kingMinion?Math.max(40,Math.min(WORLD-40,m.x)):Math.max(Math.min(500,m.home),Math.min(Math.max(WORLD-280,m.home),m.x));if(mobArt){
 if(m.base!==GROUND){
  const ledge=platforms.find(b=>b.y===m.base&&m.home>=b.x&&m.home<=b.x+b.w);
  if(ledge)m.x=Math.max(ledge.x+12,Math.min(ledge.x+ledge.w-12,m.x));
 }
 m.walking=Math.abs(m.x-beforePatrol)>dt*7;
 if(m.walking&&m.oniStrike==null&&(!oni||m.hurt<=0))m.facing=Math.sign(m.x-beforePatrol);
 if(time<(m.strikeEnd||0))m.facing=m.strikeFacing;
}
const touchesPlayer=oni?updateOniStrike(m,oni,dt):m.hurt<=0&&m.stun<=0&&immune<=0&&Math.abs(m.x-p.x)<32&&Math.abs(m.y-p.y)<42;
if(touchesPlayer){if(!oni&&mobArt){m.strikeEnd=time+.4;m.strikeFacing=m.facing=Math.sign(p.x-m.x)||-1;}const dmg=Math.ceil(absorbIceDamage(incomingDamage(m.touch)));p.hp-=dmg;recordAdventurerHit(dmg);immune=1.2;showPlayerDamage(dmg);if(p.hp<=0){p.hp=maxHP();p.mp=maxMP();if(kingFight)leaveKingCourt('토벌 실패 · 사냥터 끝에서 다시 도전할 수 있어요.');else{loadMap(p.map);msg(fieldNpcName()+'의 도움으로 회복했어요. 입구에서 다시 출발해요!');}break;}}}updateWeaponIdle(dt);updateToolbox(dt);updateTitan(dt);updateLaserArm(dt);flyClockBirds(dt);updateSteamWalker(dt);updateAirship(dt);updateDruidIdle(dt);if(typeof updateYokaiIdle==='function')updateYokaiIdle(dt);if(typeof updateYokaiEffects==='function')updateYokaiEffects(dt);updateDruidGarden(dt);updateDruidLink(dt);updateWorldTree(dt);collectDrops(dt);cam=cameraForPlayer();for(const f of floats){f.y-=40*dt;f.t-=dt;}floats=floats.filter(f=>f.t>0);if(kingFight)mobs=mobs.filter(m=>m.king||m.alive||m.death>0);refreshKingHUD();saveTimer+=dt;if(saveTimer>3){save();saveTimer=0;}hud();}
loadMap(p.map);

const WARM={'#a8cbbb':'#c3cfa3','#afd0bb':'#d0d6a3','#b8d5bf':'#d8dcad','#c1d9bd':'#e0dfb1','#caddbe':'#e7dfb4','#d1dfbd':'#eee2b8','#315f55':'#6d6c48','#44816a':'#8c9155','#76a66f':'#b5bc6e','#65958b':'#a1a57b','#78a999':'#b2b48a','#8abb9e':'#c6c697','#a3c367':'#c9c36e'};
const NIGHT={'#a8cbbb':'#283b60','#afd0bb':'#30476a','#b8d5bf':'#395274','#c1d9bd':'#405a7a','#caddbe':'#4a6481','#d1dfbd':'#536e89','#315f55':'#343e68','#44816a':'#4d5887','#76a66f':'#7286a7','#65958b':'#3b5074','#78a999':'#4d6387','#8abb9e':'#607b9d','#a3c367':'#9ab9c6','#71954d':'#6d91aa','#96734e':'#626581','#ac895b':'#7c7c97','#765b49':'#484e71','#f5e5a7':'#dae3ed'};
const AUTUMN={...WARM,'#a8cbbb':'#dfad90','#afd0bb':'#e3b297','#315f55':'#73483f','#44816a':'#a3644e','#76a66f':'#e6a267','#65958b':'#a57c67','#78a999':'#bd9274','#8abb9e':'#d5ad88','#a3c367':'#e5b36c'};
const MOON={...NIGHT,'#a8cbbb':'#292747','#afd0bb':'#353053','#315f55':'#423659','#44816a':'#65517c','#76a66f':'#a88eb3','#a3c367':'#c2abd1'};
 // Original pixel sprites, drawn on a 640 × 360 grid. Gameplay keeps world coordinates.
const damageDigits={};
if(typeof Image!=='undefined'){
 for(const [target,file] of Object.entries({monster:'damage-leaf',player:'damage-player'})){
  const image=new Image();
  image.src='assets/'+file+'.webp';
  damageDigits[target]=image;
 }
}
function showPlayerDamage(amount){
 floats.push({x:p.x,y:p.y-140,t:1,damage:'player',txt:'−'+Math.round(amount),color:'#ff795e'});
}
function drawDamageDigits(f){
 const image=damageDigits[f.damage];
 if(!image?.naturalWidth)return false;
 const width=18,advance=17;
 let x=Math.round(f.x-(advance*(f.txt.length-1)+width)/2);
 for(const char of f.txt){
  const digit=char==='−'?10:Number(char);
  ctx.drawImage(image,digit*24,0,24,32,x,Math.round(f.y)-24,width,24);
  x+=advance;
 }
 return true;
}

function worldRenderScale(){
 const fittedWidth=Math.min(c.clientWidth||W,(c.clientHeight||H)*W/H);
 return fittedWidth*(window.devicePixelRatio||1)>W?2:1;
}

function prepareWorldCanvas(){
 const scale=worldRenderScale();
 if(c.width!==W*scale||c.height!==H*scale){
  c.width=W*scale;
  c.height=H*scale;
 }
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.imageSmoothingEnabled=false;
}


function block(g,x,y,w,h,color){if(g===ctx&&p.map>0)color=([null,WARM,NIGHT,AUTUMN,MOON,WARM][p.map])?.[color]||color;g.fillStyle=color;g.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,Math.max(2,Math.round(w/2)*2),Math.max(2,Math.round(h/2)*2));}
function sprite(g,rows,x,y,u,palette,flip=false){const width=Math.max(...rows.map(r=>r.length));rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(palette[row[i]]){g.fillStyle=palette[row[i]];g.fillRect(Math.round(x+(flip?width-i-1:i)*u),Math.round(y+j*u),u,u);}});}
function shade(hex,n){return '#'+hex.slice(1).match(/../g).map(v=>Math.max(0,Math.min(255,parseInt(v,16)+n)).toString(16).padStart(2,'0')).join('');}
const headSprite=[
'......oooooo......','....oohhhhhhoo....','...ohhHHHHhhhho...','..ohHHHHHHHhhhho..','..ohHHHHHHHhhhho..','.ohhHHHHHHhhhhho..','.ohHHHHHhhhhhhho..','.ohHHhHhhhhhhsho..','.ohhshhsshsssssso.','..osssssssssssso..','..osssessssessso..','..osssessssessso..','...srrssmsssrrs...','...ossssssssso....','....oossssoo.....','......oooo.......'];
// Trim two repeated rows while keeping the face and hair details on the pixel grid.
const playerHeadSprite=headSprite.filter((_,row)=>row!==4&&row!==14);
const slimeSprite=['........gg......','......ggllg.....','.....gllllg.....','.......gg.......','.....ooooooo....','...oogggggggoo..','..ogglLLLLLgggo.','.ogllLLLLLLLgggo','.oglLLLLLLLLgggo','ogllLLLlllLLLgggo','ogllLelllleLLgggo','oglllerrrleLLgggo','oglllrrmrrlllgggo','.ogllllllllggggo.','..ogggggggggggo..','...ooooooooooo...'];
function hero(g,x,y,scale,walk=0,pose=null,npc=false,front=false){
 if(!npc&&p.job==='water'){
  if(front){if(typeof Image!=='undefined')drawCharacterFront(g,x,y,scale);return;}
  if(typeof Image==='undefined')return;
  if(isTanjiro()){warmWhirlpoolTravel();warmBasinArt();}
  if(isTanjiro()&&p.level>=40)warmEnbuArt();
  if(pose?.kind==='hinokamiEnbu'&&drawEnbu(g,x,y,scale,pose))return;
  if(pose?.kind==='waterFlux'&&drawFluxBody(g,x,y,scale,pose))return;
  if(pose?.kind==='waterBasin'&&drawWaterBasin(g,x,y,scale,pose))return;
  if(pose?.kind==='waterSeventh'&&seventhPose(g,x,y,scale,pose))return;
  if(pose?.kind==='waterWhirlpool'&&drawWaterWhirlpool(g,x,y,scale,pose))return;
  if(drawWaterMotion(g,x,y,scale,walk,pose))return;
  const image=portraitLayer('side','water');
  if(!image.complete||!image.naturalWidth)return;
  const height=124*scale/.85,width=height*image.naturalWidth/image.naturalHeight;
  const phase=pose?Math.min(1,pose.elapsed/pose.duration):0;
  g.save();
  g.translate(x,y-height/2-(walk?Math.abs(Math.sin(walk))*3:0));
  g.scale(pose?.dir??p.dir,1);
  g.rotate(Math.sin(phase*Math.PI)*.12);
  g.imageSmoothingEnabled=false;
  g.drawImage(image,-width/2,-height/2,width,height);
  g.restore();
  return;
 }
 if(!npc&&p.job==='mage'){
  if(front)drawCharacterFront(g,x,y,scale);
  else drawFieldMage(g,x,y,scale,walk,pose);
  return;
 }
 if(!npc&&p.job==='warrior'){
  if(front)drawCharacterFront(g,x,y,scale);
  else drawFieldWarrior(g,x,y,scale,walk,pose);
  return;
 }
 if(!npc&&isMechanic()){
  if(front)drawCharacterFront(g,x,y,scale);
  else drawMechanic(g,x,y,scale,walk,pose);
  return;
 }
 if(!npc&&isHeavyArcher()){
  if(front){drawCharacterFront(g,x,y,scale);return;}
  if(drawHeavyArcher(g,x,y,scale,walk,pose)){
   if(p.jobSkills?.bombArrow&&(bombReady||bombChargeTime>heavyBombSeconds()-.6)){
    const stage=bombReady?2:bombChargeTime>heavyBombSeconds()-.3?1:0;
    const tip=portraitLayer('bomb-arrow-'+stage,'heavy-archer');
    if(tip.naturalWidth){g.save();g.translate(x,y-69*scale/.85);g.scale(p.dir,1);g.drawImage(tip,-10,-7,47,14);g.restore();}
   }
   return;
  }
 }
 if(!npc&&isShadowArcher()){
  if(front){drawCharacterFront(g,x,y,scale);return;}
  if(drawShadowArcher(g,x,y,scale,walk,pose))return;
 }
 if(!npc&&!front&&p.job==='archer'&&pose?.kind==='arrowRain'){
  drawRainArcher(g,x,y,scale,pose);
  return;
 }
 if(!npc&&!front&&p.job==='archer'&&pose?.kind==='windStep'){
  drawArcherBackstep(g,x,y,scale,pose);
  return;
 }
 if(!npc&&!front&&p.job==='archer'&&p.equipment?.weapon==='crossbow'&&drawCrossbowArcher(g,x,y,scale,walk,pose))return;
 if(!npc&&!front&&p.job==='archer'&&p.equipment?.weapon==='longbow'&&drawLongbowArcher(g,x,y,scale,walk,pose))return;
 if(!npc&&!front&&p.job==='archer'&&p.equipment?.weapon==='shortbow'){
  drawShortbowArcher(g,x,y,scale,walk,pose);
  return;
 }
 if(!npc&&!front&&p.job==='archer'&&!equippedWeapon()){
  drawUnarmedArcher(g,x,y,scale,walk,pose);
  return;
 }
 if(!npc&&p.job==='fighter'){
 if(!front)drawFighterSprite(g,x,y,scale,walk,pose);
 return;
}if(!npc&&!front&&!p.job&&drawApprovedAdventurer(g,x,y,scale,walk,pose))return;if(!npc&&!front&&!p.job){if(drawLayeredAdventurer(g,x,y,scale,walk,pose))return;drawAdventurer(g,x,y,scale,walk,pose);return;}const unit=2*Math.max(1,Math.round(2*scale)),dir=npc?1:pose?pose.dir:(g===ctx?p.dir:1),phase=pose?Math.min(3,Math.floor(pose.elapsed/pose.duration*4)):0,reach=pose?[0,1,1,.35][phase]:0,bob=walk?Math.floor(Math.sin(walk)*1.5):0;g.save();g.translate(Math.round(x/2)*2,Math.round(y/2)*2);g.scale(dir,1);const swing=!npc&&pose?.kind==='doubleAttack'?doubleAttackPose(pose.elapsed):null;
if(swing){g.translate(0,-7*unit);g.rotate(swing[3]);g.translate(0,7*unit);}
const b=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x*unit),Math.round(y*unit),Math.round(w*unit),Math.round(h*unit));};b(-6,-1,12,1,'#36554b55');const coat=npc?(MAPS[p.map].job==='water'?'#694575':'#c5b779'):p.job&&p.equipment?.armor?({warrior:'#9ca4a4',archer:'#7fa16e',water:'#244b62',fighter:'#e5dbb9'}[p.job]):custom.outfit,outline='#343b42',skin='#f7d5ad';let step=walk?Math.sign(Math.sin(walk)):0;
// Boots and legs have discrete walking frames.
const legTop=npc?-6:-8;
b(-4,legTop+step,3,-1-legTop,outline);b(1,legTop-step,3,-1-legTop,outline);
if(!npc){b(-3,-6+step,1,3,'#465263');b(2,-6-step,1,3,'#465263');}b(-5,-2+step,4,2,'#554d58');b(1,-2-step,5,2,'#554d58');b(-4,-2+step,2,1,'#928484');b(2,-2-step,2,1,'#928484');
if(custom.style==2&&!npc&&!(p.job==='water'&&p.equipment?.armor)){b(-7,-24,3,15,outline);b(-6,-24,2,14,custom.hair);b(4,-24,3,15,outline);b(4,-24,2,14,custom.hair);}
if(!npc)b(-3,-16+bob,6,3,outline);
b(-5,-14+bob,10,9,outline);b(-4,-13+bob,8,6,coat);b(-3,-13+bob,2,5,shade(coat,26));b(2,-12+bob,2,5,shade(coat,-22));b(-4,-7,8,1,'#e8c37e');b(-1,-7,2,1,'#fff1b6');b(-1,-13+bob,2,2,'#fff0c4');
if(!npc&&p.equipment?.armor)drawWornArmor(b,p.job,bob);
b(-7,-13+bob,3,6,outline);b(-6,-12+bob,2,4,skin);
if(pose?.kind==='rock'){b(4,-15,4+reach*8,3,outline);b(4,-14,3+reach*8,2,skin);if(phase===0){b(9,-18,4,4,'#707985');b(10,-18,2,1,'#b9bec4');}}else if(pose?.kind==='punch'){const length=3+reach*11;b(4,-13, length+2,5,outline);b(4,-12,length,3,skin);b(4+length,-15,5,6,outline);b(5+length,-14,4,4,skin);b(4+length,-14,1,4,'#fff0d5');b(6+length,-14,2,1,'#fff0d5');}else if(swing){drawAttackArm(b,swing[1],swing[2]+bob,skin,outline);if(equippedWeapon())drawHeldGear(g,b,unit,p.equipment.weapon,pose,phase,bob);}
else if(!npc&&p.job&&!equippedWeapon()){b(4,-13+bob,3,6,outline);b(4,-12+bob,2,4,skin);}else if(!npc&&equippedWeapon()){b(4,-13+bob,4,4,skin);drawHeldGear(g,b,unit,p.equipment.weapon,pose,phase,bob);}else{b(4,-13+bob,3,6,outline);b(4,-12+bob,2,4,skin);g.save();g.translate(6*unit,-10*unit);if(pose)g.rotate([-1.2,-.1,.8,1.1][phase]);b(0,-9,1,14,'#6b4d42');b(-1,-10,3,7,outline);b(0,-11,2,p.job==='warrior'?10:7,p.job==='warrior'?'#e4ebda':'#b4dfda');b(0,-11,1,6,'#f2ffe4');b(-2,-4,5,1,'#d7b46a');g.restore();}
const waterOutfit=!npc&&p.job==='water'&&p.equipment?.armor;
const hair=npc?'#739a64':waterOutfit?'#542e3b':custom.hair;const fullHead=npc||waterOutfit||front; sprite(g,fullHead?headSprite:playerHeadSprite,-9*unit,((fullHead?-30:-29)+bob)*unit,unit,{o:outline,h:hair,H:shade(hair,26),s:skin,e:'#30343d',r:'#e69c92',m:'#aa7a65'});if(waterOutfit)drawWaterHair(b,bob);
if(!npc&&custom.gender==='female')drawAdventurerHairpin(b,-6,-24+bob,1);
if(custom.style==1&&!npc&&!waterOutfit){b(-5,-30+bob,2,4,hair);b(-1,-31+bob,2,4,hair);b(3,-30+bob,2,3,hair);}if(npc){b(-8,-30,16,2,'#344f42');b(-5,-33,10,3,'#82aa68');b(-3,-34,6,2,'#b4cc80');b(3,-35,4,2,'#d4e1a0');}g.restore();}
function pixelTree(g,x,y,s=1,far=false){g.save();g.translate(Math.round(x/2)*2,Math.round(y/2)*2);g.scale(s,s);const b=(x,y,w,h,col)=>block(g,x,y,w,h,col);const dark=far?'#65958b':'#315f55',mid=far?'#78a999':'#44816a',light=far?'#8abb9e':'#76a66f';b(-18,-200,36,200,far?'#719488':'#665b4d');b(-12,-195,12,192,far?'#8bab93':'#8d785b');for(let i=0;i<6;i++)b(3,-180+i*28,6,14,far?'#75978a':'#514c42');const tiers=[[-55,-300,110,46],[-85,-266,170,58],[-108,-220,216,58],[-88,-172,176,35]];for(const [a,b0,w,h]of tiers){b(a,b0,w,h,dark);b(a+8,b0+4,w-16,h-12,mid);b(a+12,b0+6,w*.5,10,light);}for(let i=0;i<22;i++){const xx=((i*47)%170)-85,yy=-270+(i*31)%125;b(xx,yy,12,6,i%3===0?light:mid);}if(p.map===0){
 for(let i=0;i<(far?10:34);i++){
  const [left,top,width,height]=tiers[i%tiers.length];
  const x=left+8+(i*47)%(width-30);
  const y=top+9+(i*17)%(height-18);
  b(x,y,10,4,i%3===0?dark:light);
  b(x+4,y-4,6,4,far?'#a0c7a8':i%3===0?'#a8c87f':'#5e9a75');
  if(!far&&i%4===0)b(x+11,y+3,4,4,'#cae09a');
 }
 if(!far){
  for(let i=0;i<9;i++){
   b(-10+(i*7)%19,-138+i*14,4,9,i%2?'#a79168':'#514b40');
  }
  b(-16,-46,5,32,'#4c7059');
  b(-12,-27,8,14,'#7e9d63');
 }
}b(-34,-16,68,16,dark);g.restore();}
function starterBreeze(x){
 return Math.round((Math.sin(time*1.7-x*.013)*1.35+Math.sin(time*.83-x*.006)*.65));
}

function drawStarterSky(){
 const sky=['#79bce8','#83c3ed','#91ccf0','#a1d5f3','#b3dff4','#c4e7f1','#d2eced'];
 sky.forEach((color,i)=>block(ctx,0,i*65,W,i===sky.length-1?H-i*65:65,color));
 const sun=1054-cam*.04;
 for(const [offset,width,color] of [[0,150,'#ecedb95e'],[16,118,'#f5efbb83'],[34,82,'#fff1b4']]){
  block(ctx,sun-width/2,60+offset,width,142-offset*2,color);
  block(ctx,sun-width/2-10,72+offset,width+20,118-offset*2,color);
 }
 for(let i=0;i<6;i++){
  const drift=i*287+time*(5+i%3*2)-cam*.09;
  const x=((drift%(W+270))+(W+270))%(W+270)-150;
  const y=116+(i*53)%105;
  const width=94+(i*17)%48;
  block(ctx,x,y+12,width,16,'#cfebf6');
  block(ctx,x+9,y+5,width-16,16,'#edf8f8');
  block(ctx,x+23,y-5,width-46,23,'#f7fcfb');
  block(ctx,x+35,y-12,width-68,14,'#f7fcfb');
  block(ctx,x+12,y+17,width-24,6,'#e3f3f7');
 }
 for(let i=0;i<32;i++){
  const x=i*74-cam*.12;
  const rise=(i*37)%82;
  block(ctx,x,325-rise,76,230+rise,'#a0c5a8');
  block(ctx,x+14,309-rise,46,24,'#a0c5a8');
  block(ctx,x+24,300-rise,25,16,'#b0ceb0');
 }
}

function drawStarterTerrain(x,y,width,ground=false){
 const start=Math.max(0,Math.floor((cam-x-32)/18));
 const end=Math.min(Math.floor(width/18),Math.ceil((cam+W-x+32)/18));
 for(let i=start;i<end;i++){
  const px=x+i*18+4;
  const variant=(i*13+Math.floor(y/5))%7;
  block(ctx,px,y-3,8,3,'#b5d782');
  const sway=starterBreeze(px);
  block(ctx,px+3+sway,y-7,4,5,'#80ab66');
  block(ctx,px+7,y+5,4,4,'#b0c77a');
  const pebbleY=y+17+variant*(ground?12:1);
  block(ctx,px,pebbleY,8,5,variant%2?'#775e4e':'#ad8560');
  block(ctx,px+2,pebbleY-2,5,3,'#c6a477');
  if(ground&&variant===3&&px>420){
   block(ctx,px+3,y-7,3,6,'#63844f');
   block(ctx,px+3+sway,y-14,4,8,'#63844f');
   block(ctx,px-1+sway*2,y-16,11,5,'#f3c0ad');
   block(ctx,px+2+sway*2,y-19,5,10,'#f3c0ad');
   block(ctx,px+3+sway*2,y-15,4,4,'#fff2b6');
  }
 }
}

function terrain(g,x,y,w,ground=false){block(g,x,y,w,ground?150:40,'#554e48');block(g,x+4,y+10,w-8,ground?140:24,'#96734e');block(g,x,y,w,8,'#355f4c');block(g,x+2,y,w-4,6,'#a3c367');block(g,x+4,y+6,w-8,8,'#71954d');for(let j=0;j<Math.ceil(w/16);j++){const xx=x+j*16;block(g,xx,y+10,8,6,'#406b48');if(j%2===0)block(g,xx+6,y+14,6,8,'#70944e');}const depth=ground?130:20;for(let i=0;i<w/24;i++){for(let j=0;j<depth/22;j++){const xx=x+i*24+((j%2)*8),yy=y+24+j*22;block(g,xx,yy,10,4,(i+j)%3?'#ac895b':'#765b49');if((i+j)%4===0)block(g,xx+4,yy+6,6,6,'#c19b68');}}}
const JOB_ROOM_ART=Object.fromEntries(['warrior','archer','mage','fighter','water'].map(job=>{
 const load=layer=>{
  if(typeof Image==='undefined')return null;
  const image=new Image();
  image.src='assets/job-rooms/'+job+'-'+layer+'.webp'+(job==='water'?'?v=gravel':'');
  return image;
 };
 return [job,{background:load('background'),ground:load(job==='archer'?'training-path':'ground')}];
}));

function drawMentorRoomBackdrop(image,cameraX,height,overscan=0){
 if(!image?.complete||!image.naturalWidth)return false;
 const drawHeight=height+overscan;
 const width=Math.max(W,Math.round(drawHeight*image.naturalWidth/image.naturalHeight));
 const x=WORLD<=W?Math.round((W-width)/2):-Math.round((width-W)*cameraX/(WORLD-W));
 ctx.drawImage(image,x,-overscan,width,drawHeight);
 return true;
}

function drawMentorRoomFloor(image,baseColor){
 if(!image?.complete||!image.naturalWidth)return false;
 // The walkable top of the stone ledge or wooden deck meets the feet.
 const top=GROUND-4;
 block(ctx,0,top,WORLD,H-top,baseColor);
 ctx.drawImage(image,0,top,WORLD,H-top);
 return true;
}

function drawArcheryPath(image){
 if(!image?.complete||!image.naturalWidth)return false;
 // The middle of the packed dirt is 45 source pixels below the cropped grass tips.
 ctx.drawImage(image,0,GROUND-45,WORLD,image.naturalHeight+3);
 return true;
}

function drawKnightHallFloor(hasGroundArt){
 if(!hasGroundArt){
  block(ctx,0,GROUND,WORLD,H-GROUND,'#403641');
  block(ctx,0,GROUND,WORLD,6,'#b39a75');
  for(let row=0;row<5;row++){
   const y=GROUND+7+row*28;
   const start=Math.floor(cam/96)-1;
   const end=Math.ceil((cam+W)/96)+1;
   for(let tile=start;tile<end;tile++){
    const x=tile*96-(row%2)*48;
    const tone=(tile+row+300)%3;
    block(ctx,x,y,94,26,['#74646a','#807176','#685b65'][tone]);
    block(ctx,x+2,y+2,90,3,'#a58e7b');
    block(ctx,x+5,y+22,83,3,'#524750');
   }
  }
 }
 for(let i=0;i<12;i++){
  const drift=(i*137+time*(4+i%2*2))%(W+22);
  const x=cam+drift,y=225+(i*53)%275+Math.sin(time*.8+i)*9;
  block(ctx,x,y,3,3,i%3?'#f3bd7770':'#ffe2aa9f');
 }
}

function drawRouteBackdrop(map){
 const [sky,stone,light]=ROUTE_CONTENT[map.job].colors;
 block(ctx,0,0,W,H,sky);
 for(let i=0;i<20;i++){
  const x=i*125-cam*.36;
  const base=250+(i*43+(map.stage??0)*29)%130;
  if(map.job==='archer'){
   pixelTree(ctx,x,GROUND,1.5+(i%3)*.3,true);
   block(ctx,x-9,base-100,20,GROUND-base+100,stone);
   ellipse(ctx,x,base-135,90,60,stone);
   continue;
  }
  const width=map.job==='mage'?52+i%4*17:104;
  block(ctx,x,base,width,GROUND-base,stone);
  if(map.job==='warrior'){
   for(let j=0;j<3;j++)block(ctx,x+j*39,base-18,24,18,stone);
   block(ctx,x+30,base+47,26,76,sky);
   block(ctx,x+62,base+25,16,74,light);
  }else{
   block(ctx,x+width*.23,base-24,width*.54,24,stone);
   block(ctx,x+width*.44,base-49,width*.12,25,light);
   for(let j=1;j<=3;j++)block(ctx,x+14,base+j*41,13,17,light);
   const floatY=base-68+Math.sin(time*1.8+i)*9;
   block(ctx,x+width+18,floatY,12,12,light);
  }
 }
}
function drawRouteGround(map,x,y,w,ground=false){
 const [shade,base,edge]=ROUTE_CONTENT[map.job].colors;
 block(ctx,x,y,w,ground?150:30,shade);
 block(ctx,x,y,w,ground?30:25,base);
 block(ctx,x,y,w,5,edge);
 for(let col=0;col<w-10;col+=38)block(ctx,x+col,y+14,18,4,shade);
}
function drawRouteDetails(map){
 const [shade,base,light]=ROUTE_CONTENT[map.job].colors;
 for(let i=0;i<12;i++){
  const x=510+i*238;
  if(map.job==='warrior'){
   block(ctx,x,GROUND-125,8,125,shade);
   block(ctx,x-22,GROUND-122,52,9,light);
   block(ctx,x-18,GROUND-114,44,65,map.room?'#94495c':base);
   block(ctx,x-5,GROUND-99,18,25,light);
   if(map.room&&i<4){
    drawAtFieldScale(x+74,GROUND,fieldArtScale.npc,()=>hero(ctx,x+74,GROUND,.68,Math.sin(time*2+i)*5,null,true));
    block(ctx,x+101,GROUND-100,5,65,light);
   }
  }else if(map.job==='archer'){
   pixelTree(ctx,x,GROUND,1.1+(i%3)*.27);
   block(ctx,x-36,GROUND-98,5,72,light);
   if(i%2===0){
    block(ctx,x+28,GROUND-82,7,82,base);
    ellipse(ctx,x+31,GROUND-73,22,22,light);
    ellipse(ctx,x+31,GROUND-73,11,11,shade);
   }
  }else{
   const y=GROUND-90-(i%3)*22+Math.sin(time*2+i)*8;
   block(ctx,x-3,GROUND-48,6,48,base);
   ellipse(ctx,x,y,24,24,'#99dfff33');
   block(ctx,x-8,y-8,16,16,light);
   block(ctx,x-3,y-13,6,26,light);
  }
 }
}
const travelPortalArt=typeof Image==='undefined'?null:new Image();
if(travelPortalArt)travelPortalArt.src='assets/travel-portal.webp';

function drawTravelPortal(x,label,hint='이동',height=120){
 const pulse=Math.sin(time*2.25+x*.012);
 const width=height*(.66+pulse*.018);
 const y=GROUND-height;
 if(travelPortalArt?.complete&&travelPortalArt.naturalWidth){
  ctx.drawImage(travelPortalArt,x-width/2,y,width,height);
 }else{
  ellipse(ctx,x,y+height/2,width/2,height/2,'#78e6ca');
  ellipse(ctx,x,y+height/2,width*.38,height*.43,'#191b57');
 }
 for(let i=0;i<12;i++){
  const angle=time*1.55+i*tau/12;
  const px=x+Math.cos(angle)*width*.42;
  const py=y+height*.50+Math.sin(angle)*height*.43;
  const size=i%3===0?4:2;
  block(ctx,px,py,size,size,i%2?'#b9ffe7':'#64d9da');
 }
 ctx.save();
 ctx.globalAlpha=.55+pulse*.16;
 for(let i=0;i<8;i++){
  const angle=time*1.8+i*.58;
  const radius=width*(.06+i*.022);
  block(ctx,x+Math.cos(angle)*radius,y+height*.51+Math.sin(angle)*radius*1.15,3,3,'#4bc6d9');
 }
 ctx.restore();
 text(ctx,label,x,y-12,16,'#fff3c8');
 if(Math.abs(p.x-x)<140)text(ctx,keyName(bindings.dropThrough)+' · '+hint,x,y-34,16,'#e4fff4');
}
const tau=Math.PI*2;
const CROSSROADS_ART=Object.fromEntries(
 ['backdrop','guild','class-portal','sakura-portal','dojo','terrain'].map(id=>{
  const image=typeof Image==='undefined'?null:new Image();
  if(image)image.src='assets/crossroads/'+id+'.webp';
  return [id,image];
 })
);

function drawCrossroadsBuilding(id,x,width){
 const image=CROSSROADS_ART[id];
 if(!image?.complete||!image.naturalWidth)return false;
 const height=width*image.naturalHeight/image.naturalWidth;
 ctx.drawImage(image,x-width/2,GROUND-height,width,height);
 return true;
}

function drawCrossroadsPortal(id,x,label,hint,height){
 const image=CROSSROADS_ART[id];
 if(!image?.complete||!image.naturalWidth){
  drawTravelPortal(x,label,hint,height);
  return;
 }
 const cherry=id==='sakura-portal';
 const width=height*image.naturalWidth/image.naturalHeight;
 ctx.drawImage(image,x-width/2,GROUND-height,width,height);
 const y=GROUND-height*.49;
 ctx.save();
 ctx.globalAlpha=.78;
 for(let i=0;i<14;i++){
  const angle=time*(cherry?1.1:1.7)+i*2.4;
  const sway=Math.sin(time*.85+i)*6;
  const spread=i%2? .34 : .44;
  const px=x+Math.cos(angle)*(width*spread)+sway;
  const py=y+Math.sin(angle)*(height*(cherry?.41:.28));
  const size=i%4===0?6:3;
  block(ctx,px,py,size,3,cherry?(i%2?'#ffd2e5':'#ef83ba'):'#adf8ff');
  if(cherry&&size===6)block(ctx,px+2,py-2,3,3,'#fff0f6');
 }
 ctx.restore();
 text(ctx,label,x,GROUND-height-12,16,'#fff3c8');
 if(Math.abs(p.x-x)<140)text(ctx,keyName(bindings.dropThrough)+' · '+hint,x,GROUND-height-34,16,'#e4fff4');
}

function drawBluePortal(){
 drawCrossroadsBuilding('guild',PORTAL_X,400);
 drawCrossroadsPortal('class-portal',PORTAL_X,'파란 포탈','길 선택',160);
}

function drawCrossroadsTerrain(){
 const image=CROSSROADS_ART.terrain;
 if(!image?.complete||!image.naturalWidth)return false;
 block(ctx,0,GROUND,WORLD,H-GROUND,'#443931');
 const surface=64;
 const scale=(H-GROUND)/(image.naturalHeight-surface);
 ctx.drawImage(image,0,GROUND-surface*scale,WORLD,image.naturalHeight*scale);
 return true;
}

const STARTER_NPCS=[
 ['숲지기 루미','lumi',2.1],
 ['버섯숲 물약 상인','mushroom-merchant',2.4],
 ['수정숲 안내인','crystal-guide',1.7]
].map(([name,asset,tempo])=>{
 const image=typeof Image==='undefined'?null:new Image();
 if(image)image.src='assets/npcs/'+asset+'.webp';
 return {name,image,tempo};
});

function fieldNpcName(){return MAPS[p.map].scenery?.name??STARTER_NPCS[p.map]?.name??'숲지기 루미';}

function drawFieldNpc(x,y){
 const field=MAPS[p.map].scenery;
 const npc=field?{image:trainingFieldImage(field,'instructor'),tempo:1.9}:STARTER_NPCS[p.map];
 if(!npc?.image?.complete||!npc.image.naturalWidth){
  if(!field)hero(ctx,x,y,.8,0,null,true);
  return;
 }
 const {image,tempo}=npc;
 const sourceWidth=image.naturalWidth,sourceHeight=image.naturalHeight;
 if(field?.npcHeight){
  const width=field.npcHeight*sourceWidth/sourceHeight;
  const height=field.npcHeight+Math.sin(time*tempo)*.6;
  ctx.drawImage(image,x-width/2,y-height,width,height);
  return;
 }
 const height=122+Math.sin(time*tempo)*1.7;
 const width=122*sourceWidth/sourceHeight;
 // Keep the boots planted while the torso sways slightly.
 const seam=Math.round(sourceHeight*.76);
 const legs=122*(sourceHeight-seam)/sourceHeight;
 const left=x-width/2;
 ctx.save();
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='medium';
 ctx.drawImage(image,0,seam,sourceWidth,sourceHeight-seam,left,y-legs,width,legs);
 const shift=Math.sin(time*tempo*.78)*1.5;
 ctx.drawImage(image,0,0,sourceWidth,seam,left+shift,y-height,width,height-legs+.6);
 ctx.restore();
}

const STARTER_BACKDROPS=typeof Image==='undefined'?[]:['day','dusk','night'].map((name,index)=>{
 const image=new Image();
 if(index===p.map)image.fetchPriority='high';
 image.src='assets/backgrounds/'+name+'.webp';
 return image;
});

// Atlas entries are [left, right, top, collision surface, bottom].
const STARTER_TERRAIN=[
 [[39,2137,67,158,367],[75,365,451,532,642],[489,1030,443,532,641],[1159,2097,443,532,642]],
 [[39,2134,46,128,358],[82,358,471,523,624],[476,1018,457,523,628],[1137,2098,462,523,628]],
 [[43,2128,77,177,368],[115,369,457,544,632],[485,999,440,544,632],[1119,2059,438,544,632]]
].map((regions,index)=>{
 const image=typeof Image==='undefined'?null:new Image();
 if(image){
  if(index===p.map)image.fetchPriority='high';
  image.src='assets/terrain/'+['day','dusk','night'][index]+'.webp';
 }
 return {image,regions};
});

function drawStarterTerrainTile(image,region,x,y,width,depth){
 const [left,right,top,surface,bottom]=region;
 const sourceWidth=right-left;
 const scale=depth/(bottom-surface);
 ctx.drawImage(image,left,surface,sourceWidth,bottom-surface,x,y,width,depth);
 // Keep vegetation rooted at the collision edge and bend its upper rows.
 for(let row=top;row<surface;row+=6){
  const height=Math.min(6,surface-row);
  const tip=(surface-row)/(surface-top);
  const sway=Math.round(Math.sin(time*1.65+x*.021)*tip*2);
  ctx.drawImage(image,left,row,sourceWidth,height,
   x+sway,y+(row-surface)*scale,width,height*scale);
 }
}

function drawStarterTerrainAtlas(){
 const atlas=STARTER_TERRAIN[p.map];
 if(!atlas?.image?.complete||!atlas.image.naturalWidth)return false;
 const {image,regions}=atlas;
 const half=WORLD/2;
 block(ctx,0,GROUND,WORLD,H-GROUND,['#433129','#482735','#222647'][p.map]);
 for(let x=0;x<WORLD;x+=half){
  if(x+half>=cam&&x<=cam+W)drawStarterTerrainTile(image,regions[0],x,GROUND,half,H-GROUND);
 }
 for(const {x,y,w} of platforms){
  if(x+w<cam||x>cam+W)continue;
  const size=w<220?1:w<275?2:3;
  drawStarterTerrainTile(image,regions[size],x,y,w,40);
 }
 return true;
}

const expeditionArt=Object.fromEntries(['clearing','trail','stranger','court-floor','welcome','welcome-floor'].map(part=>{
 const image=typeof Image==='undefined'?null:new Image();
 if(image)image.src='assets/expedition/'+part+'.webp';
 return [part,image];
}));
function drawCourtTerrain(part='court-floor'){
 const floor=expeditionArt[part];
 if(!floor?.complete||!floor.naturalWidth)return false;
 ctx.drawImage(floor,Math.floor(cam)-4,GROUND-24,W+8,H-GROUND+26);
 return true;
}
function drawExpeditionTrail(){
 const image=expeditionArt.trail;
 if(!image?.complete||!image.naturalWidth)return false;
 const tileWidth=image.naturalWidth,top=GROUND-60;
 if(WORLD<W){
  ctx.drawImage(image,Math.floor(cam)-4,top,W+8,H-top);
  return true;
 }
 block(ctx,0,GROUND,WORLD,H-GROUND,'#3f312b');
 for(let i=Math.floor(cam/tileWidth);i*tileWidth<cam+W+2;i++){
  ctx.save();ctx.translate((i+(i%2))*tileWidth,top);ctx.scale(i%2?-1:1,1);
  ctx.drawImage(image,0,0,tileWidth,H-top);ctx.restore();
 }
 return true;
}
function drawStarterBackdrop(){
 if(p.map===GIYU_TRAINING)return drawMentorRoomBackdrop(portraitLayer('giyu-training','water'),cam,H);
 if(p.map===KING_WELCOME||p.map===KING_LOBBY){
  const backdrop=p.map===KING_WELCOME?expeditionArt.welcome:expeditionArt.clearing;
  return drawMentorRoomBackdrop(backdrop,cam,GROUND+14);
 }
 if(p.map===KING_COURT)return drawMentorRoomBackdrop(kingCourtArt,cam,GROUND*819/561);
 const image=p.map===JOB_GATE?CROSSROADS_ART.backdrop:STARTER_BACKDROPS[p.map];
 if(!image?.complete||!image.naturalWidth)return false;
 const height=H*1.16;
 const width=Math.max(W,height*image.naturalWidth/image.naturalHeight);
 // Spread the available image overflow across the entire walkable map.
 const x=-Math.floor((width-W)*Math.max(0,Math.min(1,p.x/WORLD))/2)*2;
 ctx.drawImage(image,x,0,width,height);
 return true;
}

// World artwork scales around the actor's feet. Simulation coordinates stay in world units.
const fieldArtScale={player:.85,npc:1.10,monster:1.10};
function drawAtFieldScale(x,y,scale,drawArt){
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(scale,scale);
 ctx.translate(-x,-y);
 try{drawArt();}finally{ctx.restore();}
}
function drawPlayerArt(drawArt){
 drawAtFieldScale(p.x,p.y,fieldArtScale.player,drawArt);
}

function draw(){
 if(action?.cutin&&(action.kind==='twinImpact'||action.kind==='abyssJudgment')){
  prepareWorldCanvas();
  ctx.clearRect(0,0,W,H);
  ctx.save();ctx.translate(-Math.floor(cam/2)*2,0);
  if(action?.kind==='bladeStep')drawBladeStepMarks(ctx,action);
 drawPlayerArt(()=>hero(ctx,p.x,p.y,.85,0,action));
  text(ctx,custom.name,p.x,p.y-124*fieldArtScale.player-14,16,'#fff8dc');
  ctx.restore();return;
 }
 // Starter maps use the new scenery as a group so a partially loaded map cannot flash the legacy art.
 if(starterSceneImages(p.map).some(image=>!image.complete||!image.naturalWidth))return;
 const currentMap=MAPS[p.map];
 prepareWorldCanvas();
 const capital=currentMap.capitalStage;
 const starterBackdrop=capital==null&&drawStarterBackdrop();
 const roomArt=currentMap.room?JOB_ROOM_ART[currentMap.job]:null;
 const archeryRange=currentMap.room&&currentMap.job==='archer';
 const cameraX=Math.floor(cam/2)*2;
 const {monsterArt:field,scenery}=currentMap;
 const mageField=field?.job==='mage';
 const backdropHeight=currentMap.job==='archer'||mageField||scenery?.job==='water'?H:GROUND;
 const roomBackdrop=drawMentorRoomBackdrop(scenery?trainingFieldImage(scenery,'background'):roomArt?.background,cameraX,backdropHeight,mageField?96:0);
 if(capital!=null)drawCapitalSky(capital);else if(currentMap.job){if(!roomBackdrop){if(scenery?.job==='water')block(ctx,0,0,W,H,'#192535');else drawRouteBackdrop(currentMap);}}else if(!starterBackdrop){block(ctx,0,0,W,H,'#bad4bd');for(let i=0;i<12;i++)block(ctx,0,i*48,W,48,['#a8cbbb','#afd0bb','#b8d5bf','#c1d9bd','#caddbe','#d1dfbd'][Math.min(5,Math.floor(i/2))]);
// Stepped clouds, sun and three independently scrolling forest layers.
if(p.map===0||kingFight||p.map===KING_LOBBY)drawStarterSky();
if(p.map!==0){block(ctx,1020-cam*.04,100,68,68,'#f5e5a7');block(ctx,1008-cam*.04,112,92,44,'#f5e5a7');}if(p.map!==0)for(let i=0;i<6;i++){let x=i*310-cam*.08;block(ctx,x,140+i%2*42,105,14,'#e8e7c4');block(ctx,x+18,130+i%2*42,65,12,'#e8e7c4');}for(let i=0;i<18;i++)pixelTree(ctx,i*150-cam*.18,565,1.1,true);for(let i=0;i<14;i++)pixelTree(ctx,i*240-cam*.4,GROUND,.85,true);}
ctx.save();ctx.translate(-Math.floor(cam/2)*2,spiritCameraShift(action)+elementalVortexCameraShift(action)+upperCameraShift(action));
const starterTerrain=capital!=null||p.map===GIYU_TRAINING?true:p.map===KING_WELCOME?drawCourtTerrain('welcome-floor'):p.map===KING_COURT?drawCourtTerrain():p.map===KING_LOBBY?drawExpeditionTrail():p.map===JOB_GATE?drawCrossroadsTerrain():drawStarterTerrainAtlas();
// Keep the terrain edge aligned with the existing collision plane.
const roomGround=archeryRange?drawArcheryPath(roomArt.ground):drawMentorRoomFloor(roomArt?.ground,ROUTE_CONTENT[currentMap.job]?.colors[0]);
if(capital!=null){drawCapitalTerrain(capital);if(p.map===CAPITAL_ROAD)drawRoadRecovery();
}else if(scenery){
 drawFieldTerrain(scenery);
}else if(currentMap.room&&currentMap.job==='warrior'){
 drawKnightHallFloor(roomGround);
}else if(currentMap.job&&!roomGround){
 drawRouteGround(currentMap,0,GROUND,WORLD,true);
 for(const b of platforms)drawRouteGround(currentMap,b.x,b.y,b.w);
 drawRouteDetails(currentMap);
}else if(!roomGround&&!starterTerrain){
 if(!starterBackdrop)for(let i=0;i<14;i++)pixelTree(ctx,i*280+50,GROUND,1+(i%3)*.14);terrain(ctx,0,GROUND,WORLD,true);for(const b of platforms)terrain(ctx,b.x,b.y,b.w);
 if(p.map===0){
  drawStarterTerrain(0,GROUND,WORLD,true);
  for(const b of platforms)drawStarterTerrain(b.x,b.y,b.w);
 }
}
if(!isSafeMap()&&currentMap.capitalStage==null){
if(!scenery){
// Timber cottage: roof shingles, beams, windowpanes and little chimney.
block(ctx,76,432,184,142,'#3e4e45');block(ctx,84,440,168,134,'#e1c897');block(ctx,84,445,168,10,'#b6a376');block(ctx,90,445,8,129,'#795f47');block(ctx,238,445,8,129,'#795f47');block(ctx,84,516,168,8,'#795f47');block(ctx,217,365,22,53,'#696a58');block(ctx,221,367,14,45,'#aaa486');for(let row=0;row<11;row++){let width=28+row*20,x=168-width/2,y=350+row*9;block(ctx,x-4,y,width+8,10,'#4f4946');block(ctx,x,y,width,8,row%2?'#b46b58':'#c17d60');for(let k=0;k<width/20;k++)block(ctx,x+k*20,y+6,14,2,'#905349');}block(ctx,138,488,48,86,'#665444');block(ctx,144,494,36,80,'#597e68');block(ctx,148,498,6,72,'#729b79');block(ctx,168,537,6,6,'#f4d18a');for(const xx of [103,203]){block(ctx,xx,469,28,34,'#655646');block(ctx,xx+4,473,20,26,'#79aaa3');block(ctx,xx+6,475,7,9,'#c2dfc5');block(ctx,xx+12,473,3,26,'#655646');block(ctx,xx+4,485,20,3,'#655646');}block(ctx,126,568,72,6,'#b49e74');text(ctx,'새싹 쉼터',168,330,18,'#fff4ce');
}
const npcTop=GROUND-(scenery?.npcHeight??122)*fieldArtScale.npc;
drawAtFieldScale(350,GROUND,fieldArtScale.npc,()=>drawFieldNpc(350,GROUND));drawNpcQuestMark(npcTop);
text(ctx,fieldNpcName(),350,npcTop-16,16,'#fff3c8');if(started&&!menuOpen&&Math.abs(p.x-350)<150)text(ctx,keyName(bindings.talk)+' · 대화',350,npcTop-42,16,'#fff5c7');
}
if(!currentMap.job&&!starterTerrain)for(let i=0;i<125;i++){let x=i*29+10;block(ctx,x,GROUND-8,4,8,'#46734a');block(ctx,x+4,GROUND-12,4,12,'#709950');if(i%4===0){const tip=x+(p.map===0?starterBreeze(x)*2:0);block(ctx,tip,GROUND-20,12,8,i%3?'#f0c59f':'#d8a7a3');block(ctx,tip+4,GROUND-22,4,12,'#f1d6a2');block(ctx,tip+4,GROUND-18,4,4,'#fff1ba');}if(i%11===0){block(ctx,x,GROUND-26,22,8,'#965e53');block(ctx,x+4,GROUND-30,14,4,'#d49a74');block(ctx,x+8,GROUND-18,6,18,'#dfc6a1');block(ctx,x+4,GROUND-26,4,4,'#f4d8aa');}}
if(p.map===JOB_GATE){drawBluePortal();drawSakuraGate();}
drawMapDecorations();drawSteamWalker();drawAirship();drawMeteorFires();if(kingFight)drawKingCourtEffects();if(p.map===KING_LOBBY)drawKingLobby();drawWorldTreeBack();const routeColors=ROUTE_CONTENT[MAPS[p.map].job]?.colors;for(const m of mobs){if(!m.alive&&m.death<=0)continue;if(m.king){drawKingSlime(m);drawFireballBurn(m);continue;}drawAtFieldScale(m.x,m.y,fieldArtScale.monster,()=>{if(m.alive&&m.shock>0)drawElectric(m.x-26,m.y-28,Math.sin(time*70),54);if(m.alive&&m.burn&&!m.burn.fireball)for(let j=0;j<3;j++)block(ctx,m.x-15+j*13,m.y-27-((time*43+j*11)%30),4,8,j===1?'#ffd367':'#e76b32');if(capital!=null){drawRoadBeast(capital,m);drawFireballBurn(m);drawMobHealth(m,64);return;}if(field){drawFieldMonster(field,m);drawFireballBurn(m);drawMobHealth(m,(field.oni?.height??field.size*1.30)+3);return;}if(drawStarterSlime(m)){drawFireballBurn(m);drawMobHealth(m);return;}const u=4,bob=m.hurt?-Math.round(m.recoil/2)*2:Math.floor(Math.sin(time*4+m.seed)*2)*2;block(ctx,m.x-25,m.y-2,50,4,'#35584b55');ctx.save();if(!m.alive)ctx.globalAlpha=Math.min(1,m.death/.38);let xx=m.x-34+(m.hurt>0?Math.sign(Math.sin(m.hurt*70))*4:0),yy=m.y-64+bob;if(!m.alive)yy-=(1-m.death/.38)*26;sprite(ctx,slimeSprite,xx,yy,u,{o:'#345445',g:m.hurt>.17?'#fff5c6':(routeColors?.[0]??['#6d9855','#b97d57','#657eae','#b66b4f','#8665a1'][p.map]??'#537766'),l:m.hurt>.17?'#fff5c6':(routeColors?.[1]??['#9bc16b','#e0ac6d','#97b9d9','#e99b61','#b795cf'][p.map]??'#9ab898'),L:m.hurt>.17?'#fffbe5':(routeColors?.[2]??['#c5d994','#f4d693','#d2daee','#ffdb9e','#f2cde5'][p.map]??'#e1e9cc'),e:'#35453e',r:'#dfaf8c',m:'#736b4c'});if(routeColors){
 const {job,stage}=currentMap;
 if(job==='warrior'){
  block(ctx,xx+12,yy+10,44,14,routeColors[1]);
  block(ctx,xx+21,yy+5,26,9,routeColors[2]);
  if(stage>=4)block(ctx,xx+52,yy+30,14,22,routeColors[1]);
 }else{
  ellipse(ctx,xx+34,yy+5,stage<5?10:15,5,routeColors[2]);
  block(ctx,xx+30,yy-2,8,14,routeColors[2]);
 }
}if(m.hurt>0){block(ctx,xx+18,yy+38,8,4,'#35453e');block(ctx,xx+42,yy+38,8,4,'#35453e');}ctx.restore();drawFireballBurn(m);drawMobHealth(m);});}
drawWorldTreeFront();
if(action?.kind==='earthBarrage')drawEarthBarrageBack(action);
if(seasonCrownRank())drawSeasonCrystals();
if(action?.kind==='abyssJudgment')drawJudgment(action);
if(energyPalmTime>0&&isQiMaster())drawPlayerArt(drawPalmAura);
if(guardTime>0)drawPlayerArt(()=>drawIronGuard(action,true));
if(action?.spinWeapon)drawTwinMoonGale(action,true);
drawAdvancement();
if(action?.kind==='waterRain')drawRainTrail(ctx,action);
for(const f of jobFX){
 if(f.kind==='spectralCavalry')drawCavalry(f);
 if(f.kind==='twinPunch'||f.kind==='twinEruption')drawTwinImpactEffect(f,1-f.life/f.max);
}
if(action?.kind==='nightParade')drawNightParadeGate(action);
if(action?.kind==='hundredFlash')drawHundredWorld(ctx,action);
if(typeof drawGlaiveWorld==="function")drawGlaiveWorld(ctx);
drawShadowStepPad();
if(shadowEnchantTime>0&&isShadowArcher()){
 const y=p.y-133;
 drawShadeFrame('enchanted-arrow',0,p.x-12,y,29);
 text(ctx,String(Math.ceil(shadowEnchantTime))+'초',p.x+12,y+4,12,'#e6c7ff');
}
drawClockNest();drawLaserArm();drawToolbox();
if(isPaladin())drawHolyWorldBack(ctx);
// The close-centered ultimate stays behind the caster so the character remains readable.
if(action?.kind==='elementalVortex')drawElementalVortex(action);
const flashRemaining=playerHitFlashUntil-time;
if(flashRemaining>0||action||p.vx||p.vy||adventurerLandingTime||adventurerHitTime>0||immune<=0||Math.floor(time*12)%2===0){
 ctx.save();
 if(flashRemaining>0&&Math.floor((.48-flashRemaining+.00001)/.08)%2===0)ctx.globalAlpha=.32;
 if(action?.kind==='bladeStep')drawBladeStepMarks(ctx,action);
 if(action?.kind==='qiVolley'&&action.elapsed<.52)qiHaloFX.charge(ctx,p.x,p.y-54,action.elapsed);
 drawPlayerArt(()=>hero(ctx,p.x,p.y,.85,p.vx?time*12:0,action));
 ctx.restore();
}
if(isPaladin())drawHolyWorld(ctx);
if(action?.prism)drawPrism(action);
if(action?.druidSeed)drawDruidAttack(action);
if(action?.kind==='qiDragon')drawAzureEffects(ctx,action);
if(action?.kind==='spiritBomb')drawSpiritEffects(action);
if(action?.spinWeapon)drawTwinMoonGale(action,false);
if(action?.kind!=='zeroImpact'&&(action?.kind!=='waterRain'||rainFrame(rainPoses,action.elapsed)!==3))text(ctx,custom.name,p.x,p.y-124*fieldArtScale.player-14,16,'#fff8dc');if(kingFight?.sticky)drawPlayerArt(drawKingSlimeDebuff);
drawLevelUp();drawDrops();drawConstellation();drawDruidGarden();drawDruidLink();drawAdventureObjects();for(const f of floats){if(f.damage&&drawDamageDigits(f))continue;text(ctx,f.txt,f.x+2,f.y+2,22,'#485345');text(ctx,f.txt,f.x,f.y,22,f.color);}text(ctx,MAPS[p.map].name,1850,270,24,'#f3e4ac');ctx.restore();for(let i=0;i<18;i++){const x=(i*197+Math.sin(time*.4+i)*50-cam*.5+5000)%W,y=180+(i*53)%350+Math.sin(time+i)*12;block(ctx,x,y,4,4,'#f7ecc0');}if(p.map===0)for(let i=0;i<10;i++){
 const drift=i*149+time*(14+i%3*3)-cam*.45;
 const x=((drift%(W+50))+(W+50))%(W+50)-25;
 const y=295+(i*37)%220+Math.sin(time*.92+i)*15;
 const flip=Math.sin(time*2+i)>0;
 block(ctx,x,y,6,4,i%3?'#bfd68a':'#f7dab6');
 block(ctx,x+(flip?4:-2),y-2,4,3,i%3?'#deedab':'#fff0ce');
}}

// Draw in world coordinates so platform and actor positions use the same projection.
function drawNpcQuestMark(npcTop){
 if(p.rewards[p.map])return;
 const accepted=p.questAccepted[p.map],near=started&&!menuOpen&&Math.abs(p.x-350)<150;
 const mark=accepted?'?':'!',color=!accepted||fieldQuestReady()?'#ffda3a':'#ffffff';
 const y=npcTop-(near?70:42)+Math.sin(time*3)*2;
 ctx.save();ctx.font='900 48px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.lineJoin='round';
 ctx.strokeStyle='#483426';ctx.strokeText(mark,350,y);ctx.fillStyle=color;ctx.fillText(mark,350,y);ctx.restore();
}
function drawLocalMap(){
 const g=$('localMap').getContext('2d');
 if(!g)return;
 const width=180,height=44;
 const top=Math.min(GROUND-260,...platforms.map(b=>b.y-110));
 const xPos=x=>5+Math.max(0,Math.min(1,x/WORLD))*(width-10);
 const yPos=y=>4+Math.max(0,Math.min(1,(y-top)/(GROUND-top)))*(height-10);
 g.save();
 g.setTransform(2,0,0,2,0,0);
 g.clearRect(0,0,width,height);
 g.fillStyle='#769778';
 g.fillRect(4,yPos(GROUND),width-8,2);
 for(const b of platforms)g.fillRect(xPos(b.x),yPos(b.y),xPos(b.x+b.w)-xPos(b.x),2);
 g.fillStyle='#ff9989';
 for(const m of mobs)if(m.alive){
  g.beginPath();g.arc(xPos(m.x),yPos(m.y)-3,1.8,0,Math.PI*2);g.fill();
 }
 if(druidGardenRank())for(const plant of druidGardenPlants){
  g.fillStyle=plant.state==='flower'?'#ffe16f':'#a7db64';
  g.beginPath();g.arc(xPos(plant.x),yPos(plant.y)-2,plant.state==='flower'?2.2:1.7,0,Math.PI*2);g.fill();
 }
 const map=MAPS[p.map];
 const portals=[];
 if(previousMapIndex()!==undefined)portals.push(90);
 if(p.map===JOB_GATE)portals.push(PORTAL_X,1060);
 if(nextMapIndex()!==undefined||p.map===KING_LOBBY||(kingFight&&kingExitUnlocked()))portals.push(WORLD-150);
 for(const x of portals){
  const px=xPos(x),py=yPos(GROUND)-6;
  g.beginPath();g.ellipse(px,py,2.5,4,0,0,Math.PI*2);
  g.fillStyle='#28314f';g.fill();g.strokeStyle='#8ddfff';g.lineWidth=1.4;g.stroke();
 }
 const npcX=map.capitalStage!=null?null:inAdvancementRoom()?WELCOME_MENTOR_X:map.room?MENTORS[map.job].x:(!isSafeMap()||p.map===KING_LOBBY?350:null);
 if(npcX!==null){
  g.fillStyle='#ffda82';
  g.fillRect(xPos(npcX)-2,yPos(GROUND)-6,4,4);
 }
 g.translate(xPos(p.x),yPos(p.y)-4);
 g.rotate(Math.PI/4);
 g.fillStyle='#172e28';g.fillRect(-3,-3,6,6);
 g.fillStyle='#abf6da';g.fillRect(-2,-2,4,4);
 g.restore();
}
let nextMapDraw=0,lastMappedArea=-1;
let last=performance.now();
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.033,(now-last)/1000);
 last=now;
 if(!started||window.leafLoading){leafSound.syncZero?.(null);return;}
 update(dt);
 leafSound.syncZero?.(!menuOpen&&!document.hidden&&action?.kind==='zeroImpact'?action:null);
 if(!window.leafLoading){
  draw();
  if(action?.kind==='zeroImpact')zeroImpactFX.draw(ctx,action,p.x-Math.floor(cam/2)*2,p.y);
  if(now>=nextMapDraw||lastMappedArea!==p.map){
   drawLocalMap();nextMapDraw=now+80;lastMappedArea=p.map;
  }
 }
}
// A cold load can paint between script tags, before combat rendering is defined.
if(document.readyState==='loading'){
 window.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(frame),{once:true});
}else requestAnimationFrame(frame);
window.addEventListener('pagehide',save);

const MENTOR_ART=Object.fromEntries(Object.entries({
 warrior:1.75,archer:2.15,mage:1.62,fighter:2.30,water:1.65
}).map(([id,tempo])=>{
 const image=typeof Image==='undefined'?null:new Image();
 if(image)image.src='assets/npcs/mentor-'+id+'.webp';
 return [id,{image,tempo}];
}));

function drawJobMentor(id,x,y){
 const art=MENTOR_ART[id];
 if(!art?.image?.complete||!art.image.naturalWidth){
  hero(ctx,x,y,.85,0,null,true);
  return;
 }
 const {image,tempo}=art;
 const sourceHeight=image.naturalHeight,sourceWidth=image.naturalWidth;
 const height=124;
 const width=height*sourceWidth/sourceHeight;
 const breath=Math.sin(time*tempo)*1.6;
 ctx.save();
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='medium';
 for(let row=0;row<sourceHeight;row+=24){
  const end=Math.min(row+24,sourceHeight);
  const from=row/sourceHeight,to=end/sourceHeight;
  const top=y-(1-from)*height+breath*(1-from)**2;
  const bottom=y-(1-to)*height+breath*(1-to)**2;
  const shift=Math.sin(time*tempo*.72)*(1-from)**2*1.15;
  ctx.drawImage(image,0,row,sourceWidth,end-row,x-width/2+shift,top,width,bottom-top);
 }
 ctx.restore();
}

const roadBeasts=[
 ['....oo.....oo.....','...ossso..osso....','..omllmsoslmso....','.ommmlmmmmmmo.....','ommlleeemmmlloooo.','omssewosmmllmlssso','oomssmmmlmlmmmsmmo','..ooommmmmmmmmmo..','....ommssmmmmsso..','....osso..osmso...','...oooso...ooso...'],
 ['.......oooo.......','.....oohhhh oo....','...oohhhhhoohho...','..ohhlhlhhhhlhho..','.ooohhhohhhhhho...','osmmommohhhhhoosso','omwosmmmooooommmmo','oossmmmmmmsmmmso..','..oommssmmmsmmo...','...osso..osso.....','...oooo..oooo.....'],
 ['......ooooo.......','.....ohllhho......','....ohheehhho.....','.....ohhhhoo......','..oooohmmooooo....','.ohhlhmllmhlhho...','.ohhhhmllmhhhho...','.ohhoohhhhoohho...','..oo.ohhhho.oo....','.....ohhohho......','....ohhhohhho.....']
];
function drawRoadBeast(stage,m){
 const rows=roadBeasts[stage],palettes=[
  {m:'#9e553e',l:'#db8d55',s:'#663d38',h:'#95734b'},
  {m:'#588783',l:'#b9ddd0',s:'#3c575a',h:'#83a7a1'},
  {m:'#6f5969',l:'#d4b981',s:'#534b63',h:'#90919e'}
 ];
 const u=5,bob=Math.round(Math.sin(time*6+m.seed)*1.5);
 ctx.save();if(!m.alive)ctx.globalAlpha=Math.min(1,m.death/.38);
 ellipse(ctx,m.x,m.y,33,5,'#23313744');
 sprite(ctx,rows,m.x-45,m.y-rows.length*u+bob,u,{...palettes[stage],o:'#373444',e:'#f4be68',w:'#fff1bd',...(m.hurt>.17?{m:'#fff1bc',h:'#fff1bc'}:{})},p.x>m.x);
 ctx.restore();
}
function drawCapitalSky(stage){
 const sky=['#d4e9d9','#c6e4ea','#e9d6c9','#e9d6c9'][stage];
 block(ctx,0,0,W,H,sky);
 for(let i=0;i<9;i++){const x=i*225-cam*.08,y=82+i%3*34;block(ctx,x,y,84,8,'#fff0d9');block(ctx,x+16,y-8,45,10,'#fff0d9');}
 for(let i=0;i<13;i++){const x=i*158-160-cam*.15,y=284+Math.cos(i*2)*42;block(ctx,x,y,180,GROUND-y,'#a3bdaf');block(ctx,x+22,y-18,130,30,'#a3bdaf');}
 const y=375-stage*45;
 block(ctx,0,y+60,W,GROUND-y,'#8e9c9b');
 for(let i=0;i<12;i++){const x=i*190-cam*.23-36,top=y+(i%3)*16;block(ctx,x,top,62,GROUND-top,'#829299');for(let k=0;k<3;k++)block(ctx,x+22*k,top-12,16,16,'#829299');block(ctx,x+27,top+26,8,22,'#60747a');}
 if(stage===0){for(let i=0;i<12;i++)pixelTree(ctx,i*165-cam*.34,GROUND,.83,true);}
 if(stage===1){block(ctx,0,440,W,GROUND-440,'#78ada9');for(let i=0;i<23;i++)block(ctx,i*86-cam*.13,460+i%5*17,44,3,'#bce0cf');}
 if(stage===3){
  const x=720-cam*.72;
  block(ctx,x-140,260,280,GROUND-260,'#9c9893');
  for(const side of [-1,1]){
   const tx=x+side*130-38;
   block(ctx,tx,200,76,GROUND-200,'#858991');
   for(let k=0;k<6;k++)block(ctx,tx-10+k*7,200-k*10,96-k*14,12,'#5c7381');
   block(ctx,tx+33,237,10,34,'#465463');
  }
  for(let i=0;i<7;i++)block(ctx,x-134+i*41,242,23,22,'#9c9893');
  for(let i=0;i<5;i++)block(ctx,x-68+i*9,359-i*10,136-i*18,GROUND-359+i*10,'#4e5055');
  for(let i=-3;i<=3;i++)block(ctx,x+17*i,355,4,44-Math.abs(i)*5,'#a29179');
 }
 if(stage>=2){for(let i=0;i<8;i++){const x=i*275-cam*.34;block(ctx,x,355,8,175,'#717677');block(ctx,x+8,363,34,61,'#995768');block(ctx,x+12,370,5,44,'#e7bc83');}}
}
function drawCapitalTerrain(stage){
 const top=['#98b86e','#c3b393','#beb7a2','#c9c2ad'][stage],stone=['#8c735b','#787b7c','#787983','#777a80'][stage];
 for(const b of [{x:0,y:GROUND,w:WORLD},...platforms]){
  const depth=b.y===GROUND?H-GROUND:26;
  block(ctx,b.x,b.y,b.w,depth,stone);
  for(let row=0;row<depth/16;row++)for(let x=b.x+12+row%2*28;x<b.x+b.w-8;x+=62)block(ctx,x,b.y+row*16,3,12,'#646569');
  block(ctx,b.x,b.y,b.w,7,top);block(ctx,b.x,b.y+8,b.w,3,'#685f59');
 }
}

function drawMapDecorations(){
// Distinct set dressing and directional travel gates.
if(p.map===1){for(let i=0;i<11;i++){let x=480+i*290;block(ctx,x,GROUND-82,20,82,'#d6ba91');block(ctx,x-32,GROUND-100,84,22,'#855b4c');block(ctx,x-22,GROUND-116,64,20,'#c58c59');block(ctx,x-10,GROUND-126,40,12,'#e3b471');for(let j=0;j<3;j++)block(ctx,x-16+j*22,GROUND-107,8,6,'#f7e0a3');}}
if(p.map===2){for(let i=0;i<14;i++){let x=460+i*235,y=GROUND;block(ctx,x-8,y-60,24,60,'#607aa2');block(ctx,x-4,y-86,16,28,'#8eafcd');block(ctx,x,y-100,8,20,'#cde2df');block(ctx,x+4,y-82,4,75,'#afd5d9');block(ctx,x-18,y-38,10,38,'#7c96bc');block(ctx,x+18,y-45,12,45,'#99b4ce');}}
if(p.map===3||p.map===4){for(let i=0;i<26;i++){const x=450+i*117,y=GROUND,flower=p.map===4;block(ctx,x,y-32,6,32,flower?'#9ca8a8':'#79584a');block(ctx,x-10,y-38,26,8,flower?'#dba6d0':'#df9464');block(ctx,x-4,y-44,14,20,flower?'#efc7dc':'#edb171');block(ctx,x,y-36,6,6,'#fff0b9');}}
const previous=MAPS[previousMapIndex()],next=MAPS[nextMapIndex()];
if(previous)drawTravelPortal(90,previous.name,'이전 맵');
if(next===MAPS[KING_LOBBY])drawKingGate('킹슬라임 원정 쉼터 · Lv.30',p.level>=30?'쉼터로 이동':'30레벨부터 입장');
else if(next)drawTravelPortal(WORLD-150,next.name+' Lv.'+next.min);
if(isSafeMap())for(const [id,mentor] of Object.entries(MENTORS)){
 if((inAdvancementRoom()?p.job:MAPS[p.map].job)!==id)continue;
 const x=inAdvancementRoom()?WELCOME_MENTOR_X:mentor.x,name=mentor.name;
 if(JOB_ROOM_ART[id])ellipse(ctx,x,GROUND,32,5,id==='archer'?'#34451f55':'#30243755');
 else block(ctx,x-82,GROUND-6,164,6,JOBS[id].color);
 drawAtFieldScale(x,GROUND,fieldArtScale.npc,()=>drawJobMentor(id,x,GROUND));
 text(ctx,name,x,GROUND-124*fieldArtScale.npc-13,16,'#fff3c8');
 if(nearbyMentor()===id||(inAdvancementRoom()&&Math.abs(p.x-x)<150))text(ctx,keyName(bindings.talk)+' · 대화',x,GROUND-124*fieldArtScale.npc-37,16,'#fff3c8');
}
}
function drawThrownStone(r){
 if(typeof Image==='undefined')return;
 const image=portraitLayer('throwing-stone','projectiles');
 if(!image.complete||!image.naturalWidth)return;
 const frame=Math.floor(Math.max(0,1.15-r.life)*16)%6;
 ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.dir,1);
 ctx.drawImage(image,frame%3*512,Math.floor(frame/3)*512,512,512,-10,-10,20,20);
 ctx.restore();
}
function drawAdventureObjects(){drawJobCombat();
 if(typeof drawYokaiEffects==='function')drawYokaiEffects();
 if(typeof activeRailway!=='undefined'&&activeRailway)drawRagnarok(activeRailway);
 if(action?.kind==='siegeMarch')drawMarchArrow(action);
 if(action?.kind==='skyBomb'&&!action.released)drawSkyAim(action);
 const marked=new Set();
 for(const projectile of projectiles){
 if(projectile.skyBomb){drawSkyBomb(projectile);continue;}
 if(projectile.chargeStage){drawChargeArrow(projectile);continue;}
 if(projectile.bloom){drawBloom(projectile);continue;}
 if(projectile.kind==='yokaiFlame'){drawYokaiProjectile(projectile);continue;}
 if(projectile.kind==='homingMissile'){
  const m=projectile.target;
  if(m?.alive&&!marked.has(m)){
   marked.add(m);const im=portraitLayer('missile-lock','projectiles'),h=monsterHitHeight(m),size=Math.max(34,Math.min(112,h*.75));
   if(im?.naturalWidth)ctx.drawImage(im,m.x-size/2,m.y-h*.5-size/2,size,size);
  }
  drawBreakerMissile(projectile);continue;
 }
 if(projectile.kind==='cardCyclone'){drawCardCyclone(projectile);continue;}
 if(projectile.kind==='hiddenReturn'){drawWildcardCard(projectile);continue;}
 if(projectile.kind==='ricochetCard'){drawRicochet(projectile);continue;}
 if(projectile.kind==='orbitDeck'){for(const slot of projectile.slots)drawWildcardCard(orbitCardPose(projectile,slot));continue;}
 if(projectile.kind==='orbitShot'||projectile.kind==='cycloneShot'||projectile.kind==='wildcardCard'){drawWildcardCard(projectile);continue;}
 if(projectile.kind==='shadowLegion'){drawLegion(projectile);continue;}
 if(projectile.kind==='crowFlock'){drawCrowFlock(projectile);continue;}
 if(projectile.kind==='greatArrow'){drawGreatArrow(projectile);continue;}
 if(projectile.kind==='qiVortex'){
  const age=projectile.startLife-projectile.life;
  const size=age<vortexFlight?84:Math.min(330,84+(age-vortexFlight)*1550);
  drawVortex(vortexFrame(age),projectile.x,projectile.y,projectile.dir,size);continue;
 }
 if(projectile.kind==='qiVolley'){qiHaloFX.bolt(ctx,projectile);continue;}
 if(projectile.kind==='qiWave'){drawQiWaveArt(false,projectile.startLife-projectile.life,projectile.x,projectile.y,projectile.dir);continue;}
 if(projectile.kind==='qiOrb'){
  const age=projectile.startLife-projectile.life;
  const frame=age<.06?2:projectile.life<.045?5:projectile.life<.10?4:3;
  drawQiEffect(false,projectile.form,frame,projectile.x,projectile.y,projectile.dir,age);continue;
 }
 const blend=Math.max(0,1-((projectile.startLife??projectile.life)-projectile.life)/.14);
 const r=blend>0&&projectile.startLife!=null?{...projectile,x:projectile.x+projectile.artOffsetX*blend,y:projectile.y+projectile.artOffsetY*blend}:projectile;
 if(r.scholarStar){
  const star=portraitLayer('star','scholar');
  if(star.complete&&star.naturalWidth){
   const frame=Math.min(2,Math.floor((r.startLife-r.life)*28));
   const phase=frame<2?frame:2+Math.floor((r.startLife-r.life)*16)%4;
   ctx.save();ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(r.vy||0,r.vx));ctx.scale(scholarEffectScale*(r.fairyBolt?fairyScale:1),scholarEffectScale*(r.fairyBolt?fairyScale:1));
   ctx.drawImage(star,phase*96,0,96,96,-33,-20,40,40);ctx.restore();
  }
  continue;
 }
 if(r.kind==='shadeSeeker'){
  ctx.save();ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(r.vy||0,r.vx));
  drawShadeFrame('enchanted-arrow',0,0,0,68);ctx.restore();continue;
 }
 if(r.heavyArt||r.bombPower){
  const image=portraitLayer(r.giltBasic?'gilt-arrow':r.bombPower?'bomb-arrow-3':r.heavyArt,'heavy-archer');
  if(image?.naturalWidth){
   const width=r.lockRay?184:r.heavyArt==='siege-arrow'?208:r.heavyArt==='heavy-arrow'?146:54,height=width*image.naturalHeight/image.naturalWidth;
   ctx.save();ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(r.vy||0,r.vx));
   ctx.drawImage(image,-width,-height/2,width,height);ctx.restore();
  }
  continue;
 }
 if(r.shadowArrow){drawShadowArrowFx('flight',Math.floor((r.startLife-r.life)*25)%3,r.x,r.y,Math.atan2(r.vy||0,r.vx),79);continue;}
 if(r.staffBolt){drawStaffBoltFrame('flight',Math.floor((r.startLife-r.life)*16)%4,r.x,r.y,25,Math.atan2(r.vy||0,r.vx),r.gold,r.blue,r.purple);continue;}
 if(r.kind==='fireball'){drawMageSpellArt('fireball-flight',Math.floor((r.startLife-r.life)*14)%4,r.x,r.y,52,Math.atan2(r.vy||0,r.vx));continue;}
 if(r.kind==='lightning'){const previous=r.trail[0],angle=previous?Math.atan2(r.y-previous.y,r.x-previous.x):r.dir<0?Math.PI:0;drawMageSpellArt('magic-bolt-flight',Math.floor((r.startLife-r.life)*20)%6,r.x,r.y,62,angle);continue;}const color=r.kind==='bolt'?'#b6c7f3':r.kind==='piercing'?'#d5f0c2':'#b5c1a9';if(r.kind==='arrow'||r.kind==='piercing'){drawFlyingArrow(r);}else if(r.kind==='bolt'){block(ctx,r.x-11,r.y-9,22,18,color);block(ctx,r.x-5,r.y-5,10,10,'#fff3c5');}else{drawThrownStone(r);}}

}

function resetCharacter(){
 resetCardTempo();
 closeSpiritCutin();
 characterCreated=false;
 custom={name:'새싹',hair:'#654b49',outfit:'#7c9f83',style:0,gender:'male'};
 p={x:220,y:GROUND,vx:0,vy:0,dir:1,hp:100,level:1,xp:0,kills:0,potions:5,kingTokens:0,claimed:false,skillLearned:false,mp:50,map:0,mapKills:MAPS.map(()=>0),questAccepted:MAPS.map(()=>false),rewards:MAPS.map(()=>false),skills:{punch:0,rock:0,highJump:0}};
 soulTimers=[];soulDrops=[];roarBuffTime=0;initializeStats();initializeLoot();p.job=null;p.jobSkills={};p.equipment=null;jobCooldowns={};jobEvents=[];jobFX=[];guardTime=0;energyPalmTime=0;sharpEyesTime=0;iceShield=null;meteorFires=[];selectedJob=null;skillTab='adventurer';bindings={...DEFAULT_BINDINGS};menuOpen=null;capturing=null;started=false;action=null;skillCool=0;rockCool=0;jumpCool=0;jumpFX=0;cool=0;attack=0;immune=0;toastTimer=0;saveTimer=0;
 restoreCharacterQuickbar();
 if(typeof resetQuickbarView==='function')resetQuickbarView();
 loadMap(0);$('toast').style.opacity=0;$('menuBackdrop').hidden=true;$('resetConfirmation').hidden=true;refreshMenus();hud();save();window.showCharacterSlotsAfterReset?.();
}

// Temporary development control used to replay the first advancement.
const TEST_JOB_RESELECT = true;
function reselectJobForTest(){
 if(!TEST_JOB_RESELECT||!started||menuOpen!=='settings')return false;
 p.level=10;
 p.xp=0;
 p.job=null;
 p.jobSkills={};
 p.equipment={weapon:null,armor:false};
 p.stats={};
 initializeStats();
 p.hp=maxHP();
 p.mp=maxMP();
 jobCooldowns={};
 skillCool=0;rockCool=0;jumpCool=0;jumpFX=0;cool=0;
 selectedJob=null;
 skillTab='adventurer';
 closeMenu();
 loadMap(JOB_GATE);
 hud();
 msg('Lv.10 모험가 · 포탈에서 직업을 선택하세요.');
 return true;
}

const TEST_ULTIMATE_SKILLS=new Set([
 'hinokamiEnbu','spiritBomb','cardBarrage','zeroImpact','abyssJudgment','hundredFlash','archangel',
 'shadowLegion','siegeMarch','ragnarok','elementalVortex','druidWorldTree','lastWish','nightParade'
]);
function boostLevelForTest(target){
 if(!TEST_JOB_RESELECT||!started||menuOpen!=='settings'||!p.job||![30,60].includes(target)||p.level>=target)return false;
 p.level=target;
 p.xp=0;
 const learnedUltimates=[];
 if(target===60){
  for(const id of advancementSkills()){
   if(!TEST_ULTIMATE_SKILLS.has(id)||!JOB_SKILLS[id])continue;
   if(!(p.jobSkills[id]>0))learnedUltimates.push(JOB_SKILLS[id].name);
   p.jobSkills[id]=Math.max(1,p.jobSkills[id]||0);
   learnedQuickSkill(id);
  }
  p.shadowLegionQuest=null;
  p.siegeMarchQuest=null;
  p.worldTreeQuest=null;
  if(p.jobSkills.druidWorldTree)worldTreeAssets();
 }
 p.hp=maxHP();
 p.mp=maxMP();
 save();
 closeMenu();
 hud();
 msg('테스트 Lv.'+target+' 달성'+(learnedUltimates.length?' · '+learnedUltimates.join(', ')+' 자동 습득':'')+' · 스킬창과 스탯창에서 포인트를 배분하세요.');
 return true;
}

