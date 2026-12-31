'use strict';
// F8 only. Preparation helpers leave map selection to the quest launcher.
// The level and promotion buttons themselves also handle their destination.
window.LeafCareerLab=(()=>{
 const weapons={warrior:'greatsword',mage:'staff',archer:'shortbow',fighter:'handWrap'};
 const rows=()=>Object.keys(weapons).flatMap(job=>Object.entries(JOBS[job].advancements)
  .map(([id,def])=>({job,id,name:def.name,weapon:LeafFirstJob.kitFor({job,secondJob:id})})).filter(row=>row.weapon));
 const allowed=n=>started&&Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&p?.story&&
  Number.isInteger(n)&&n>=1&&n<=60&&!window.leafLoading&&!StoryTrial.active()&&!window.LeafFieldReaction?.active?.();
 function assignLevel(n){
  if(n!==p.level||n===60)p.xp=0;
  p.level=n;
  p.skills??={};
  for(const [id,def] of Object.entries(SKILLS))p.skills[id]=n>=def.min?Math.min(def.max,p.skills[id]||0):0;
  if(Object.values(p.skills).reduce((sum,rank)=>sum+rank,0)>skillBudget())
   for(const id of Object.keys(SKILLS))p.skills[id]=0;
 }
 function normalize(promotion=false){
  // The native load path grants the correct free ranks, clips level-locked
  // skills, normalizes weapons and recomputes both SP pools from spent ranks.
  initJobState();
  for(const id of jobSkillIds()){
   // initJobState owns rank 1, including unlocks earned under older rules.
   // Only additional ranks can have a stricter level requirement here.
   while(p.jobSkills[id]>1&&qiRequiredLevel(id,p.jobSkills[id])>p.level)p.jobSkills[id]--;
  }
  if(isBreaker()&&breakerSpent()>darkKnightBudget()){
   let extra=breakerSpent()-darkKnightBudget();
   for(const id of [...advancementSkills()].reverse()){
    if(JOB_SKILLS[id].freeSP)continue;
    const cut=Math.min(extra,Math.max(0,p.jobSkills[id]-(id==='deadBolt'?1:0)));
    p.jobSkills[id]-=cut;extra-=cut;
   }
  }
  initializeStats();initializeSeasonCrownState();
  const gear=window.LeafFirstJob;
  if(p.job&&gear){
   const worn=gear.load(p)?.items;
   // Class changes and level reductions can leave a saved UID marked as
   // equipped even though the live loadout rejects it. Keep rows and presets.
   for(const part of Object.keys(p.gear?.firstEquipped||{}))
    if(worn&&!worn[part])gear.clear(p,part);
  }
  p.hp=maxHP();p.mp=maxMP();
  restoreCharacterQuickbar();
  if(promotion){
   // Native starter-key assignment is scoped to the promotion screen. This
   // synchronous call does not open that menu or save a transitional state.
   const before=menuOpen;
   try{menuOpen='secondJob';prepareChangedPlayerArt()}finally{menuOpen=before}
  }else prepareChangedPlayerArt();
  refreshMenus();
 }
 function change(job,second,weapon,n){
  const different=p.job!==job,switched=different||p.secondJob!==second;
  if(switched){
   if(!p.job&&job&&p.story.hotbar){
    window.LeafHotbar?.learn('basic');window.LeafHotbar?.learn('potion');
   }
   if(different)p.stats={};
   if(job){
    if(different)setFirstJob(job);
    else p.jobSkills=Object.fromEntries(JOBS[job].skills.map(id=>[id,p.jobSkills?.[id]||0]));
    p.equipment={weapon,armor:!!p.equipment?.armor};
   }else{
    p.job=null;p.jobSkills={};p.equipment={weapon:null,armor:false};
   }
   p.secondJob=second;
   jobCooldowns={};jobEvents=[];jobFX=[];guardTime=0;selectedJob=null;
   skillTab=second?'advancement':job?'job':'adventurer';
   resetCardTempo();p.bladeStacks=0;p.bladeRhythmRemaining=0;p.spiralDebt=0;
  }
  assignLevel(n);
 }
 function chapter(job){
  if(!Object.hasOwn(weapons,job)||!allowed(p.level))return false;
  const a=p.story,j=a.journal??={version:1};
  j.entries??={};j.pins??=[];j.muted??=[];j.pilgrimage??={};
  const w=j.windhaven??={version:1,pace:2};
  // A cursor past the first three quests without route=1 is interpreted as a
  // retired training save, which discards the newly selected journey on reconnect.
  // Mirror the chapter cursor only. XP and coin receipts live in a.history.
  w.route=1;w.history=LeafWindhaven.list(true).map(row=>row.id);
  w.items??={};w.huntReports??={};
  Object.assign(w,{index:LeafChapter.total,active:null,destinationJob:job,arrivedJob:job,farewellJob:job,passageJob:job,broomEquipped:false});
  if(job==='warrior'){
   Object.assign(w,{gatePermit:true,cityIntro:true,palaceStep:17});
   w.patrol??={stage:0,count:0,paid:j.labPatrolPaid||{}};
  }else j.firstOath={job,stage:7};
  delete w.debugReplay;delete j.labSide;
  a.history??={};a.items??=[];
  Object.assign(a,{chapter:1,id:'patrol',status:'done',count:30});
  for(const key of ['huntTrip','raidEnd','actorCue','actorPlace','returnToTown','afterTraining'])delete a[key];
  return j;
 }
 function first(job,n=10){
  if(!allowed(n)||n<10||!Object.hasOwn(weapons,job))return false;
  chapter(job);change(job,null,weapons[job],n);
  if(!p.equipment?.weapon)p.equipment={...p.equipment,weapon:weapons[job]};
  normalize();return true;
 }
 function second(id,n=p.level,stay=false){
  const row=rows().find(row=>row.id===id),start=Story.ids.finale_0_0;
  if(!row||!allowed(n)||!MAPS[start]?.finale)return false;
  const job=row.job,j=chapter(job);
  if(job==='warrior'){
   Object.assign(j.windhaven.patrol,{stage:9,count:0});
   j.harvest={items:0,kills:0,sites:[],paid:[],...j.harvest,i:22,accepted:false};
  }
  for(const key of LeafJobChapters.paths[job]){
   const prior=j.pilgrimage[key];
   j.pilgrimage[key]={seen:[],...prior,step:13,count:0};
  }
  change(job,id,row.weapon,Math.max(30,n));
  p.equipment={...p.equipment,weapon:row.weapon};
  normalize(true);
  if(!j.finale){
   j.finale={version:1,chapter:0,books:[{step:0,first:0,last:0,clues:[],boss:0}],ended:false};
  }
  if(!stay){
   const hub=Story.ids['finale_'+j.finale.chapter+'_0'];
   loadMap(MAPS[hub]?.finale?.stage===0?hub:start);
  }
  return true;
 }
 function adventurer(n=10){
  if(!allowed(n))return false;
  const j=p.story.journal;
  if(j?.windhaven?.patrol?.paid)j.labPatrolPaid=j.windhaven.patrol.paid;
  if(j)delete j.labSide;
  change(null,null,null,n);normalize();return true;
 }
 function level(n){
  if(!allowed(n))return false;
  const w=p.story.journal?.windhaven;
  // An F8 demotion can leave the completed sword ceremony on an adventurer.
  // Reopen the paid voyage, including older lab saves in this state. Keep the
  // spring, patrol, rewards, inventory and other routes untouched.
  if((n<10||!p.job)&&w?.arrivedJob==='warrior'&&w.palaceStep===17){
   Object.assign(w,{gatePermit:false,cityIntro:false,palaceStep:0,broomEquipped:false});
   for(const key of ['dustCleared','roomDust','academyDust','atonementDust','rabbitKills','rabbitScene'])delete w[key];
  }
  if(n<10&&(p.job||p.story.chapter&&n<MAPS[p.map]?.min)){
   if(!adventurer(n))return false;
   // A Lv.1–4 adventurer cannot reload in Lv.5 Windhaven. Use the same
   // forest the normal save loader chooses, before the first F8 save.
   const town=Story.ids.windhaven;
   loadMap(n<MAPS[town].min?Story.ids.wind:town);
   return true;
  }
  if(p.secondJob&&n<30){
   if(!first(p.job,n))return false;
   loadMap(Story.ids[p.job==='warrior'?'caldeonCity':LeafJobChapters.paths[p.job][0]]);return true;
  }
  assignLevel(n);normalize();
  if(!p.job&&n>10&&!Story.here())loadMap(Story.ids.training);
  return true;
 }
 // Only the active career may skip its teacher's lesson. Starting the lesson
 // through the stage picker would also move the hero and advance four books.
 function ultimate(){
  if(!p?.secondJob||p.level<30||!p.story?.journal||!allowed(p.level))return;
  const q=window.LeafJobChapters?.debugPlans?.().mastery?.find(row=>row.secondJob===p.secondJob);
  if(!q||!JOBS[p.job]?.advancements?.[q.secondJob]||!advancementSkills().includes(q.skill))return;
  const def=JOB_SKILLS[q.skill];
  if(!def?.questOnly||def.max!==1||!Number.isInteger(def.min)||def.min>60)return;
  return {...q,level:def.min,learned:!!p.jobSkills?.[q.skill]};
 }
 function grantUltimate(skill){
  const q=ultimate();
  if(!q||q.learned||q.skill!==skill)return false;
  if(p.level<q.level&&!level(q.level))return false;
  const j=p.story.journal;
  (j.mastery??={})[skill]=20;
  if(j.labFirstId==='mastery:'+skill)delete j.labFirstId;
  (p.jobSkills??={})[skill]=1;
  p[q.legacy]=null;
  learnedQuickSkill(skill);
  LeafJobChapters.bindMastery(skill);
  if(skill==='druidWorldTree'&&typeof worldTreeAssets==='function')worldTreeAssets();
  refreshMenus();
  return true;
 }
 return Object.freeze({rows,level,first,second,adventurer,chapter,ultimate,grantUltimate});
})();

// Development journal for the four independent first-job roads.
// The catalogue reads the bound quest definitions. Only an explicit start
// changes a slot, and reports still run through the original conversations.
window.LeafFirstLab=(()=>{
 const jobs=()=>window.LeafJobChapters;
 const journal=()=>p.story?.journal;
 const oathId=(job,n)=>'oath:'+job+':'+n;
 function rows(){
  const meta=jobs()?.debugPlans?.();if(!meta)return [];
  const out=[];
  for(const [job,keys] of Object.entries(jobs().paths)){
   const key=keys[0];
   if(job!=='warrior'){
    const memory=window.LeafFirstOath?.memory?.({job});
    const names=[memory?.pages[0].place,memory?.pages[1].place,memory?.pages[2].place,
     ...[0,1,2].map(i=>window.LeafOathTrials?.step(job,i)?.label),memory?.pages[3].place];
    if(memory)names.forEach((name,step)=>out.push({
     job,key,id:oathId(job,step),preJob:true,level:10,kind:'oath',step,
     map:step===0?'landing_'+job:step===1?key:key+'_hall',
     title:(step+1)+'. '+memory.title+' · '+name,section:'oath',group:'첫 맹세 · 1차 전직'}));
   }
   for(const key of keys){
    const chapter=meta.story.find(r=>r.key===key);
    if(!chapter)continue;
    const {town,level,goals}=chapter;
    for(const q of goals)out.push({...q,kind:'vow',section:'pilgrim-'+key,group:town});
    for(const [i,title] of meta.topics.entries())out.push({job,key,i,id:'survey:'+key+':'+i,kind:'survey',side:true,
     title:town+' · '+title,level:level+[0,1,2,4][i],section:'survey',group:'마렌의 현장 조사',map:key});
    const title=window.LeafRoadCases?.debugTitle?.(key);
    const investigation=goals.find(g=>g.action==='inspect'&&g.total===3);
    if(title&&investigation)out.push({job,key,id:'roadcase:'+key,kind:'roadcase',side:true,title,level:investigation.level,
     map:investigation.map,step:investigation.step+1,section:'roadcases',group:'선택 조사 · 보스 약점'});
    if(key!==keys.at(-1))continue;
    out.push({job,key,id:'vow:'+key,kind:'promote',level:30,step:goals.length,
     title:'두 번째 맹세 · '+jobs().teachers[job],map:key,section:'pilgrim-'+key,group:town});
    for(const q of window.LeafDispatch?.debugFields?.(key)||[])out.push({...q,job,key,kind:'dispatch',side:true,
     section:'dispatch',group:'주민의 부탁',map:key});
    const pages=window.LeafWayboard?.debugLessons?.(job)||[];
    pages.forEach((title,i)=>out.push({job,key,i,id:'wayboard:'+key+':'+i,kind:'board',side:true,
     title:'길잡이 · '+title,level:30-pages.length+i,section:'wayboard',group:'교관의 작전판',map:key}));
   }
  }
  for(const q of meta.mastery){
   const job=({darkKnight:'warrior',druid:'mage',heavyArcher:'archer',shadowArcher:'archer'})[q.secondJob];
   if(job)out.push({...q,job,id:'mastery:'+q.skill,level:50,kind:'mastery',mastery:true,side:true,
    title:q.name+' 수련',section:'mastery',group:'교관의 스킬 수련',map:'finale_4_0'});
  }
  const place=id=>MAPS[Story.ids[id]]?.name;
  for(const q of out)q.region=[...new Set([place(q.key),place(q.map)].filter(Boolean))].join(' · ');
  return out;
 }
 function paid(q){
  const j=journal();
  if(q.kind==='roadcase')return !!window.LeafRoadCases?.solved(q.key);
  if(q.mastery)return !!(p.secondJob===q.secondJob&&p.jobSkills?.[q.skill]);
  if(q.kind==='survey')return !!j?.surveys?.[q.key]?.paid?.[q.i];
  if(q.kind==='dispatch')return !!j?.dispatch?.[q.key]?.paid?.[q.i];
  if(q.kind==='board')return !!j?.wayboard?.[q.key]?.[q.i]?.paid;
  return false;
 }
 function matches(q){
  return !!q&&!!journal()&&(q.preJob?!p.job&&!p.secondJob:p.job===q.job&&(q.mastery?p.secondJob===q.secondJob:!p.secondJob));
 }
 function current(list=rows()){
  const j=journal();if(!j)return;
  if(!p.job){
   const a=window.LeafFirstOath?.plan?.()||window.LeafFirstOath?.returnTrip?.();
   if(a)return list.find(q=>q.id===oathId(j.windhaven.arrivedJob,a.stage));
   return;
  }
  const pinned=list.find(q=>q.side&&q.id===j.labFirstId&&matches(q)&&!paid(q)&&p.level>=q.level);
  if(pinned)return pinned;
  const id=jobs()?.active()?.current()?.id;
  if(id)return list.find(q=>q.id===id);
 }
 function info(q){
  if(!matches(q))return;
  if(q.kind==='roadcase')return {id:q.id,type:'side',level:q.level,title:q.title,region:q.region,
   status:paid(q)?'completed':'active',objectives:[{label:'오른쪽 단서 조사',count:paid(q)?1:0,total:1}],map:Story.ids[q.map]};
  return jobs().log().find(t=>t.id===(q.preJob?'oath:'+q.job:q.id));
 }
 function go(id,x,reset=false){
  const map=Story.ids[id],place=MAPS[map];
  if(!place||place.storyId!==id)return false;
  if(reset||p.map!==map)loadMap(map);
  if(p.map!==map)return false;
  p.story.place=id;
  const position=typeof x==='function'?x(place):x;
  if(Number.isFinite(position)){
   window.TerrainTraversal?.detach?.();
   Object.assign(p,{x:Math.max(45,Math.min(place.width-45,Math.round(position))),y:GROUND,vx:0,vy:0,onGround:true,dir:1});
   cam=cameraForPlayer();
  }
  return true;
 }
 function near(q,reset=false){
  if(!matches(q))return false;
  if(q.kind==='roadcase')return go(q.map,m=>m.width-475,reset);
  if(q.mastery)return go(q.map,1140,reset);
  if(q.preJob)return go(q.map,()=>{
   const a=LeafFirstOath.plan();
   return a?.x+(q.job==='archer'&&q.step===4?54:q.job==='mage'&&q.step===4?0:-54);
  },reset);
  if(q.kind==='survey')return go(q.key,()=>jobs().archive()?.x-50,reset);
  if(q.kind==='dispatch')return go(q.key,()=>LeafDispatch.client(q.key)?.x-50,reset);
  if(q.kind==='board')return go(q.key,()=>LeafWayboard.client(q.key)?.x-50,reset);
  return go(q.map,m=>m.width/2-60,reset);
 }
 function target(q,reset=false){
  if(!matches(q))return false;
  if(q.kind==='dispatch'&&info(q)?.status==='active')return go(q.key+'_'+q.i,()=>LeafDispatch.spot()?.x-46,reset);
  if(q.kind==='survey'||q.mastery){
   const log=info(q);
   if(log?.status!=='active')return near(q,reset);
   const id=MAPS[log.map]?.storyId;
   if(q.mastery)return go('finale_4_1',385,reset);
   return go(id,m=>q.i===2?310:q.i===1?window.LeafRoads?.gatherNodes(m)?.[0]?.x-40:m.width-330,reset);
  }
  if(q.kind!=='vow'||q.action==='talk')return near(q,reset);
  if(q.action==='kill')return go(q.map,m=>m.width-335,reset);
  return go(q.map,m=>{
   const n=Array.from({length:q.total},(_,i)=>i+1).find(i=>!jobs().seen(q.key).includes(q.target+'_'+i));
   return n?520+(m.width-1040)*n/(q.total+1):m.width/2;
  },reset);
 }
 function openMastery(q,objective){
  const j=journal(),f=j.finale??={version:1,books:[],chapter:0,ended:false};
  f.chapter=Math.max(f.chapter,4);
  for(let i=0;i<=4;i++){
   const a=f.books[i]??={first:0,last:0,clues:[],boss:0,step:0};
   if(i<4&&a.step<6){
    if(a.step<3&&!(a.labPaidStep>=3))a.response??=0;
    a.step=6;a.boss=1;
   }
  }
  const data=j.mastery??={};
  if(objective)data[q.skill]??=p[q.legacy]??0;
 }
 function prepare(q){
  const j=journal(),job=q.job;
  const w=j.windhaven??={version:1,pace:2,history:[],items:{},huntReports:{}};
  Object.assign(w,{destinationJob:job,passageJob:job,farewellJob:job,arrivedJob:job,index:LeafChapter.total});
  delete w.debugReplay;
  if(q.preJob){j.firstOath={job,stage:q.step};return}
  if(job==='warrior'){
   w.palaceStep=17;w.gatePermit=w.cityIntro=true;
   (w.patrol??={count:0,paid:{}}).stage=9;
   (j.harvest??={paid:[],sites:[],items:0,kills:0}).i=22;
  }
  const path=jobs().paths[job],book=j.pilgrimage??={},through=j.labVowThrough??={};
  for(const key of path){
   const page=book[key];
   // Native progression originally used only the step as proof of payment.
   // Preserve that high-water mark before moving it backwards with F8.
   if(page?.step>0)through[key]=Math.max(through[key]||0,page.step);
   if(key!==q.key||q.kind==='board'){
    if(page?.step!==13)book[key]={step:13,count:0,seen:[]};
    if(key===q.key)break;
    continue;
   }
   if(q.kind==='roadcase'&&(!page||page.step<q.step))book[key]={step:q.step,count:0,seen:[]};
   else if(q.side)book[key]??={step:0,count:0,seen:[]};
   else book[key]={step:q.step,count:0,seen:[]};
   break;
  }
 }
 function enroll(q){
  const j=journal();
  if(q.kind==='survey')(j.surveys??={})[q.key]??={paid:{}};
  if(q.kind==='dispatch')(j.dispatch??={})[q.key]??={version:1,marks:{},paid:{}};
  if(q.kind==='board')((j.wayboard??={})[q.key]??={})[q.i]??={version:1};
 }
 function start(q,objective=false){
  if(!q||!p.story||p.level<q.level||!MAPS[Story.ids[q.map]])return false;
  // A new Lv.1 save has no journal. Only prepare the voyage, not a temporary promotion.
  if(q.preJob&&!p.job&&!p.secondJob)window.LeafCareerLab?.chapter?.(q.job);
  if(!matches(q))return false;
  if(paid(q)){msg('이미 완료한 의뢰예요. 보상 기록은 유지돼요.');return false}
  const j=journal();
  delete j.labFirstId;delete j.labSide;
  if(q.mastery)openMastery(q,objective);else prepare(q);
  if(q.side){
   j.labFirstId=q.id;
   if(objective)enroll(q);
  }
  return !objective&&q.side?near(q,true):target(q,true);
 }
 function advance(q){
  if(!matches(q)||paid(q)||current()?.id!==q.id)return false;
  const j=journal();
  if(q.preJob){
   if(q.step===6){near(q);msg('교관과 대화해서 첫 맹세를 마치세요.');return true}
   return start(rows().find(a=>a.id===oathId(q.job,q.step+1)));
  }
  if(q.kind==='promote'){near(q);msg('교관과 대화해 전직할 직업을 고르세요.');return true}
  if(q.kind==='vow'){
   const book=j.pilgrimage;
   book[q.key]={step:q.step+1,count:0,seen:[]};
   const next=current();
   if(next)return target(next,true);
   return true;
  }
  if(q.kind==='roadcase'){
   ((j.roadCases??={})[q.key]??={version:1}).won=true;
   msg('조사 완료 · 이 지역 보스의 약점을 찾았어요.');return true;
  }
  if(q.mastery)(j.mastery??={})[q.skill]=20;
  else{
   enroll(q);
   if(q.kind==='survey')(j.surveys[q.key].labReady??={})[q.i]=true;
   if(q.kind==='dispatch')(j.dispatch[q.key].marks[q.i]??={version:1}).won=true;
   if(q.kind==='board')j.wayboard[q.key][q.i].won=true;
  }
  near(q,true);msg('보고 준비 완료 · 의뢰인에게 직접 보고하세요.');return true;
 }
 function talk(q){
  if(!matches(q)||window.leafLoading||Story.paused||menuOpen)return false;
  if(q.kind==='roadcase')return LeafRoadCases.talk();
  if(q.mastery)return jobs().mentorVisit();
  if(q.kind==='dispatch')return LeafDispatch.talk();
  if(q.kind==='board')return LeafWayboard.talk();
  if(q.kind==='survey'||q.preJob)return jobs().speak();
  return !!LeafRoads.talk();
 }
 return Object.freeze({rows,start,current,advance,near,target,talk,info,paid});
})();

'use strict';
// The live expedition and its optional activities own every conversation,
// puzzle and payout. These tools stage positions and prerequisites only.
window.LeafLateLab=(()=>{
 const journal=()=>p?.story?.journal,arc=()=>journal()?.finale;
 const place=(c,i)=>'finale_'+c+'_'+i;
 const at=id=>Story.ids[id],area=id=>MAPS[at(id)];
 function rows(){
  if(!window.LastLeaf?.rows||!window.LeafFinale?.debugPosts)return [];
  const out=[];
  for(const r of LastLeaf.rows){
   const c=r.chapter,base=r.level,route='원정 '+(c+1)+' · '+r.title;
   function add(kind,title,step,rank=step,section='road'+c,group=route,stage=step>=5?0:step,special){
    const field=special||place(c,stage);
    if(!title||!area(field))return;
    out.push({id:'late:'+c+':'+kind+(kind==='main'||kind==='rescue'?':'+step:''),job:'finale',
     level:base+[0,0,2,3,5,5,5][rank],title,section,group,c,kind,step,field,map:field,side:section.startsWith('lateSide'),home:place(c,0),
     order:kind==='post'||kind==='main'&&step===0});
   }
   add('main',r.title+' · '+r.speaker[1]+' 만나기',0);
   add('main',r.monsters[0]+' 토벌',1);
   add('main',r.places[2]+' · 단서 세 곳',2);
   const puzzle=window.LeafEpisodes?.spec(c,{episode:{version:1}});
   if(puzzle)add('episode',puzzle.title+' · 마지막 단서',2);
   add('main',r.monsters[2]+' 토벌',3);
   add('main',r.monsters[3]+' 저지',4);
   add('main',c===5?'최종 보고와 엔딩':r.speaker[1]+'에게 보고',5);
   const tag='lateSide'+c,label='일반 · '+r.places[0];
   const side=(kind,name,step,rank=step,stage=step,special)=>add(kind,name,step,rank,tag,label,stage,special);
   side('post',LeafFinale.debugPosts(c),1,2,0);
   side('twins',window.LeafTwinVoices?.entries[c]?.title,2,2,2,'twins_'+c);
   for(const stage of [1,3])side('rescue',window.LeafFieldRescue?.debugTitle(c,stage),stage);
   side('passage',window.LeafPassageStory?.chapters[c]?.title,2,2,2,'passage_'+c);
   if(window.LeafEscort)side('escort','기록 속 아이 · 두 길, 한 걸음',3);
   side('day',window.LeafTownDays?.scene(c)?.title,5,5,0);
   const grove='memory_grove_'+c;
   side('grove',area(grove)?.name,1,c%2===0?1:3,1,grove);
   if(c){
    const titles=window.LeafAfterword?.debugTitles(c);
    if(titles)side('afterword','전갈 · '+titles.join(' / '),4,3,3);
   }else if(window.LeafPractice)side('practice','첫 실전 · 2차 스킬 사용',1);
   if(c===5&&window.LeafDusk)side('dusk','해가 지는 쪽 · 검은 잎',4,3,3);
   const end=(kind,title,stage)=>{if(area(place(c,stage))){add(kind,title,6,6,'lateEnd','엔딩 이후',stage);out.at(-1).level=60}};
   if(c===5){end('credits','내일을 고르는 사람 · 엔딩 다시 보기',0);end('routes','레온의 원정지 이동과 놓친 기억',0)}
   end('deep','심층 도전 · '+r.monsters[3],4);
  }
  return out;
 }
 const active=()=>!!(p?.secondJob&&p.level>=30&&journal()&&arc()?.books);
 const selected=(list,c,step)=>list.find(q=>q.kind==='main'&&q.c===c&&q.step===step);
 function current(){
  if(!active())return;
  const list=rows(),s=arc(),c=s.chapter,a=s.books[c];
  const focused=list.find(q=>q.id===journal().labLate);
  if(focused&&focused.kind!=='main'&&s.books[focused.c]&&
    (focused.step===6?s.ended:focused.kind==='post'?!s.books[focused.c].posted:
     focused.kind==='grove'?p.map===at(focused.field):
     focused.kind==='twins'?s.books[focused.c].twins?.n!==3:focused.c===c&&focused.step===a?.step))return focused;
  return s.ended?list.find(q=>q.kind==='routes'):selected(list,c,a?.step);
 }
 function info(q){
  if(!active()||!q)return;
  if(q.kind==='post'||q.kind==='twins'){
   const id=(q.kind==='post'?'lastleaf:post:':'twins:')+q.c;
   return LeafFinale.extras().find(r=>r.id===id);
  }
  if(['main','episode','passage'].includes(q.kind))return LeafFinale.log().find(r=>r.id==='lastleaf:'+q.c);
  const a=arc().books[q.c];
  if(!a)return;
  const done={day:a.homeShift?.finished,afterword:a.afterword?.step===3,escort:a.escort?.i===3,rescue:a.rescue?.[q.step]?.done,
   grove:arc().groves?.[q.c]?.claimed,dusk:a.dusk?.i===6,practice:a.practice}[q.kind];
  return {id:q.id,title:q.title,level:q.level,map:at(q.map),region:area(q.field).name,objectives:[],status:done?'completed':'active',claimed:!!done};
 }
 function warp(id,x=310,y=GROUND,reload=false){
  const i=at(id);
  if(!MAPS[i])return false;
  if(typeof TerrainTraversal!=='undefined')TerrainTraversal.detach?.();
  if(reload||p.map!==i)loadMap(i);
  if(p.map!==i)return false;
  if(typeof x==='function'){
   const spot=x(MAPS[i]);x=spot?.x??310;y=spot?.y??GROUND;
  }
  if(x!=null)Object.assign(p,{x,y,vx:0,vy:0,onGround:true,dir:1});
  p.story.place=id;cam=cameraForPlayer();return true;
 }
 function position(q,objective,reload=false){
  if(!q||!active())return false;
  const {c,kind,field,home}=q,a=arc().books[c];
  if(!a)return false;
  const go=(id,x,y)=>warp(id,x,y,reload);
  if(kind==='post'){
   if(!objective||a.posted||!a.seals||a.seals.length===3)return go(home,850);
   const id=place(c,2),site=LeafFinale.debugSites(area(id)).find((v,i)=>!a.seals.includes(i));
   return go(id,site?.[0],site?.[1]);
  }
  if(kind==='twins'){
   const t=a.twins,n=Math.min(t?.n||0,2),room=LeafTwinRoads.layout(c).rooms[n];
   if(objective&&t?.on){
    const want=(n===1?[...t.blue].reverse():t.blue)[t.gold];
    const spot=room.blue.find((_,i)=>!t.blue.includes(i))||room.gold.find((_,i)=>(i+1+(n===2?c%2:0))%room.gold.length===want);
    if(spot)return go(field,spot.x,spot.y);
   }
   return go(field,room.start);
  }
  if(kind==='rescue')return go(field,m=>LeafFieldRescue.marker(m)||{x:390});
  if(kind==='day')return go(home,LeafTownDays.info(c,a)?.x||1800);
  if(kind==='escort')return go(field,m=>LeafEscort.marker(m)||{x:850});
  if(kind==='grove')return go(field,arc().groves?.[c]?.step===3?LeafGroves.treeX(c):266);
  if(kind==='dusk')return go(field,2560);
  if(kind==='afterword'){
   const v=LeafAfterword.info(c)||LeafAfterword.pending(c);
   if(v&&(objective||a.openedRoad||v.late)){a.openedRoad=true;return go(place(c-1,0),v.x)}
   return go(field,area(field).width-280);
  }
  if(kind==='passage')return go(field,null);
  if(kind==='deep')return go(field,1270);
  if(kind==='credits')return go(home,265);
  if(kind==='routes')return go(home,650);
  if(kind==='practice')return go(field,310);
  if(!objective||a.step===0||a.step>=5)return go(home,650);
  if(a.step===2){
   const i=[0,1,2].find(j=>!a.clues.includes(j))??2;
   return go(place(c,2),[740,1590,2430][i]);
  }
  return go(place(c,a.step),310);
 }
 const near=q=>position(q,false),target=q=>position(q,true);
 function talk(){return !!(active()&&MAPS[p.map]?.finale&&LeafFinale.talk())}
 // Keep previously completed objectives and the high-water mark for a replay.
 function stage(s,c,step){
  const a=s.books[c]??={step:0,clues:[],boss:0};
  if(a.step>step||a.step===2&&a.clues?.length){
   a.labPaidStep=Math.max(a.labPaidStep||0,a.step);
   if(a.clues?.length)a.labPaidClues=[...new Set([...(a.labPaidClues||[]),...a.clues])];
  }
  // Do not turn a skipped main choice into the first answer on replay.
  // A later letter may already have its own reply for this chapter.
  if(step>2&&a.step<3&&!(a.labPaidStep>=3))a.response??=0;
  a.step=step;a.patrols=true;
  a.first=step>1?LeafFinale.goal(c,1):0;
  a.last=step>3?LeafFinale.goal(c,3):0;
  a.clues=step>2?[0,1,2]:[];
  if(step<5){
   if(a.boss)a.labVictories=Math.max(a.labVictories||0,a.boss);
   a.boss=0;
  }else a.boss=Math.max(1,a.boss||0,a.labVictories||0);
  if(step>=1&&step<=2){
   a.episode??=window.LeafEpisodes?.begin(c);
   a.passage??=window.LeafPassage?.fresh();
   if(step===2&&a.passage?.status==='new')a.passage.status='skip';
  }
  return a;
 }
 function paid(q){
  if(!active()||!q)return false;
  const b=arc().books?.[q.c];if(!b)return false;
  switch(q.kind){
   case 'twins':return b.twins?.n===3;
   case 'post':return !!b.posted;
   case 'day':return !!b.homeShift?.finished;
   case 'rescue':return !!b.rescue?.[q.step]?.done;
   case 'passage':return b.passage?.status==='done';
   case 'afterword':return b.afterword?.step===3;
   case 'practice':return !!b.practice;
   case 'dusk':return b.dusk?.i===6;
   case 'grove':return !!arc().groves?.[q.c]?.claimed;
   case 'escort':return b.escort?.i===3;
   default:return false;
  }
 }
 function start(q,objective=false){
  if(!p?.secondJob||!journal()||p.level<q.level||!area(q.field))return false;
  const j=journal(),s=j.finale??={version:1,chapter:0,books:[],ended:false};
  if(!Array.isArray(s.books))return false;
  const {c,kind}=q,step=objective&&kind==='main'&&q.step===0?1:q.step;
  if(paid(q)&&!['grove','day','twins','post'].includes(kind)){
   msg('완료한 활동은 지급 기록을 유지합니다.');return false;
  }
  const end=step===6;
  const opened=s.books[c];
  const available=opened&&s.chapter>=c&&(
   (kind==='post'||kind==='twins'||kind==='escort'||kind==='day'||kind==='dusk')&&opened.step>=step||
   kind==='grove'||kind==='afterword'&&opened.step>=5);
  if(!available){
   const chapter=end?5:c;
   for(let i=0;i<chapter;i++)if(s.books[i]?.step!==6)stage(s,i,6);
   s.chapter=chapter;s.ended=end;
   stage(s,chapter,step);
  }
  const a=s.books[c];
  if(kind==='post'&&objective&&!a.seals&&!a.posted){
   a.seals=[];a.desks=LeafFieldLetters.fresh();
  }
  if(kind==='episode'){a.clues=[0,1];if(a.passage?.status==='open')a.passage.status='skip'}
  if(kind==='passage'&&(!a.passage||a.passage.status==='skip'))a.passage=LeafPassage.fresh();
  j.labLate=q.id;
  return position(q,kind==='main'?step>0:kind==='post'||kind==='afterword'?objective:true,true);
 }
 function advance(q){
  if(!active()||!q)return false;
  const a=arc().books[q.c];if(!a)return false;
  if(q.kind==='post'){
   if(a.posted)return false;
   a.seals=[0,1,2];a.desks??=LeafFieldLetters.fresh();
   near(q);msg('의뢰인에게 직접 보고하세요.');return true;
  }
  if(['main','episode','passage'].includes(q.kind)&&a.step<=5){
   if(a.step===5){near(q);msg('마지막 보고는 직접 대화하세요.');return true}
   const next=selected(rows(),q.c,a.step+1);if(!next)return false;
   if(p.level<next.level)window.LeafCareerLab?.level(next.level);
   return start(next);
  }
  target(q);msg('현재 목표에서 활동을 진행하세요.');return true;
 }
 return Object.freeze({rows,start,current,near,target,talk,info,advance,paid});
})();

'use strict';
window.LeafGuildLab=(()=>{
 const guild=()=>p.story?.life?.guild;
 const letter='guild:letter';
 function rows(){
  return (window.LeafGuild?.labTools?.()||[]).map(q=>({...q,level:15,section:'life',group:'생활 입문',job:'guild',kind:'guild'}));
 }
 function info(q){return LeafGuild.log().find(r=>r.id===q.id)}
 function current(){
  const id=p.story?.journal?.labGuild;
  if(id&&p.job&&p.level>=15){
   const q=rows().find(q=>q.id===id);
   if(q&&info(q)?.status!=='completed')return q;
  }
 }
 function place(id,n){
  const at=Story.ids[id];
  if(!n||!Number.isInteger(at))return false;
  if(p.map!==at)loadMap(at);
  if(p.map!==at)return false;
  p.story.place=id;
  Object.assign(p,{x:n.x-43,y:n.y??GROUND,vx:0,vy:0,dir:1});
  cam=cameraForPlayer();return true;
 }
 function near(q){
  const town=q.market[p.job];
  const n=LeafGuild.people(MAPS[Story.ids[town]]).find(n=>n.kind===(q.role||'mine'));
  return place(town,n);
 }
 function target(q){
  const r=info(q);
  if(!q.role||r?.status!=='active')return near(q);
  const m=MAPS[r.map],entry=guild().jobs[q.role];
  const node=area=>{
   if(!area||!LeafRoads.fieldEligible?.(area))return;
   if(q.role==='explore')return !entry.sites?.[area.storyId]&&LeafGuild.monument(area);
   const pair=q.role==='mine'?[1,2]:[0,3];
   return LeafRoads.gatherNodes(area).find(x=>x.kind===pair[0]&&!entry.a||x.kind===pair[1]&&!entry.b);
  };
  const spot=node(m);
  if(spot)return place(m.storyId,spot);
  const alt=MAPS.find(a=>a&&(p.secondJob?a.finale?.chapter===p.story.journal.finale?.chapter:
   a.journey?.job===p.job||p.job==='warrior'&&(a.prairie||a.rabbit))&&node(a));
  return alt?place(alt.storyId,node(alt)):near(q);
 }
 function start(q,objective){
  const g=guild();
  if(q.id===letter?g?.introduced:g?.jobs?.[q.role]?.paid){
   near(q);msg('이미 완료한 의뢰예요. 도구와 보상 기록은 유지했어요.');return true;
  }
  if(q.role&&(!g?.introduced||objective&&!g?.jobs?.[q.role])){
   if(!LeafLife.guildChange(data=>{
    data.introduced=true;
    if(objective&&!data.jobs[q.role]){
     data.tools[q.role]=1;data.wear[q.role]=0;
     data.jobs[q.role]={from:q.market[p.job],paid:false};
    }
    return true;
   }))return false;
  }
  p.story.journal.labGuild=q.id;
  return objective?target(q):near(q);
 }
 function advance(q){
  const entry=guild()?.jobs?.[q.role];
  if(!q.role||!entry||entry.paid){near(q);return msg('의뢰인에게 먼저 말을 걸어 주세요.')}
  const ok=LeafLife.guildChange(data=>{
   const e=data.jobs[q.role];
   if(q.role==='explore'){
    const sites=e.sites??={};
    for(const m of MAPS){
     if(Object.keys(sites).length>=2)break;
     if(m?.storyId&&m.journey?.job===p.job&&LeafGuild.monument(m))sites[m.storyId]=true;
    }
    for(const id of ['cloverMeadow','dandelionWay']){
     if(Object.keys(sites).length>=2)break;
     if(p.job==='warrior'&&LeafGuild.monument(MAPS[Story.ids[id]]))sites[id]=true;
    }
    if(Object.keys(sites).length<2)return false;
   }else e.a=e.b=true;
   return true;
  });
  if(ok){near(q);msg('실습 준비 완료 · 담당자에게 보고하세요.')}else msg('실습 상태를 확인해 주세요.');
 }
 return {rows,current,start,near,target,info,advance,talk:()=>LeafGuild.talk()};
})();

'use strict';
window.LeafFatherLab=(()=>{
 const journal=()=>p?.story?.journal;
 const map=id=>MAPS[Story.ids[id]];
 function rows(){
  return (window.LeafFather?.debugStages?.()||[]).map(q=>({...q,
   job:'warrior',kind:'father',side:true,section:'father',group:'돌아오지 않는 아버지 · 알베르트',
   map:q.field,region:[map(q.home)?.name,q.i===0?map(q.field)?.name:q.i===4?'밤 농장 · 달빛이 머무는 숲':q.i===5?'달빛이 머무는 숲':''].filter(Boolean).join(' · '),
   objective:q.i!==2}));
 }
 const eligible=()=>p?.job==='warrior'&&!p.secondJob&&p.level>=18&&!!journal()?.windhaven;
 const paid=q=>!!journal()?.entries?.[q.id]?.receipt;
 const info=q=>eligible()&&q?LeafFather.quests().find(t=>t.id===q.id):undefined;
 function current(){
  if(!eligible()||!journal().labFather)return;
  const id=LeafFather.quests().find(t=>!t.claimed)?.id;
  return rows().find(q=>q.id===id);
 }
 function go(id,x,reset=false){
  if(!map(id))return false;
  if(typeof TerrainTraversal!=='undefined')TerrainTraversal.detach?.();
  if(reset||p.map!==Story.ids[id])loadMap(Story.ids[id]);
  if(p.map!==Story.ids[id])return false;
  const m=map(id),spot=typeof x==='function'?x(m):x;
  if(!Number.isFinite(spot))return false;
  Object.assign(p,{x:Math.max(50,Math.min(m.width-50,Math.round(spot))),y:GROUND,vx:0,vy:0,onGround:true,dir:1});
  p.story.place=id;cam=cameraForPlayer();return true;
 }
 function near(q,reset=false){
  const log=info(q);if(!log||log.claimed)return false;
  return go(q.home,m=>m.npcs.find(n=>(n.npcId||n.id)===log.npcId)?.x-32,reset);
 }
 function target(q,reset=false){
  const log=info(q);if(!log||log.claimed)return false;
  if(log.status==='active'){
   if(q.i===0)return go(q.field,m=>m.labSpawn??m.width-320,reset);
   if(q.i===1){
    const x=q.sites.find((_,i)=>!journal().entries[q.id].found.includes(i));
    if(Number.isFinite(x))return go(q.home,x,reset);
   }
   if(q.i>=4)return near(q,reset)&&LeafFather.debugResume(q.i);
  }
  return near(q,reset);
 }
 function start(q,objective=false){
  if(!eligible()||!map(q.home)||!map(q.field)||paid(q))return false;
  const j=journal(),w=j.windhaven;
  Object.assign(w,{arrivedJob:'warrior',gatePermit:true,cityIntro:true,palaceStep:17});
  (w.patrol??={count:0,paid:j.labPatrolPaid||{}}).stage=9;
  const h=j.harvest??={items:0,kills:0,sites:[],paid:[],accepted:false};
  if(!h.i)h.i=1;
  j.labFather=q.id;
  const entries=j.entries??={},list=rows(),ids=new Set(list.map(row=>row.id));
  j.pins=(j.pins||[]).filter(id=>!ids.has(id));
  for(const row of list){
   const e=entries[row.id];
   if(e?.receipt)continue;
   if(row.i<q.i){
    (entries[row.id]??={counts:[0,0],found:[],labEmpty:true}).labSkipped=true;
   }else if(e?.labEmpty)delete entries[row.id];
   else if(e)delete e.labSkipped;
  }
  // Only Bruno's original request and Betty's account require a new acceptance.
  if(objective||![0,3].includes(q.i))entries[q.id]??={counts:[0,0],found:[]};
  if(entries[q.id])j.pins=[q.id,...j.pins].slice(0,3);
  return objective?target(q,true):near(q,true);
 }
 function advance(q){
  if(!q||current()?.id!==q.id)return false;
  const j=journal(),e=j.entries[q.id]??={counts:[0,0],found:[]};
  if(q.i===0)e.counts=info(q).objectives.map(o=>o.total);
  if(q.i===1){e.found=q.sites.map((_,i)=>i);e.counts[0]=q.need}
  if(q.i===4||q.i===5){
   const next=rows().find(row=>row.i>q.i&&!paid(row));
   if(next)return start(next,false);
   return target(q);
  }
  if(q.i===6)e.counts[0]=1;
  if(!near(q))return false;
  msg('의뢰인과 대화해 다음 단계로 진행하세요.');return true;
 }
 function talk(q){
  if(!q||current()?.id!==q.id||Story.paused||window.leafLoading||menuOpen||StoryDialogue.active())return false;
  return LeafFather.talk();
 }
 return Object.freeze({rows,start,near,target,current,paid,info,advance,talk});
})();

window.LeafLifeLab=(()=>{
 function rows(){
  if(!window.LeafLife?.tasks||!p.story)return [];
  return LeafLife.tasks(p,activeCharacterSlot).map(t=>({id:'life:'+t.id,job:'guild',section:'lifeNotes',group:'생활 도감 과제',level:1,
   title:t.name,kind:'lifeNotes',objective:false,mode:t.mode,region:t.label}));
 }
 function start(q){
  if(!window.LeafWindows?.has('inventory')||inventoryTab!=='도감')document.getElementById('openCodex')?.click();
  const mode=q.mode==='kitchen'?'craft':q.mode;
  document.querySelector('.lc-library-tab[data-mode="'+mode+'"]')?.click();
  if(mode==='craft'){
   const buttons=Array.from(document.querySelectorAll('button')).filter(b=>b.offsetWidth);
   buttons.find(b=>b.textContent===(q.mode==='kitchen'?'요리와 식사':'제작으로'))?.click();
  }
  const row=Array.from(document.querySelectorAll('.life-task')).find(r=>r.textContent.includes(q.title));
  if(row){row.scrollIntoView({block:'center'});row.animate?.([{outline:'2px solid #ef9c39'},{outline:'2px solid transparent'}],2200)}
  else msg('도감 · '+q.title);
 }
 return {rows,start};
})();

'use strict';
(()=>{
 const s=Story,el=id=>document.getElementById('lab-'+id);
 document.title='리틀리프 2.0 · 스토리 개발판';
 const style=document.createElement('style');
 style.textContent=`
 #newCharacterName,#lab-level{font:16px Arial,"Malgun Gothic",sans-serif;line-height:22px;min-width:0}
 #lab-box{color:#f9eed1;background:#142e31;border:1px solid #9ca575;border-radius:19px;box-shadow:0 18px 62px #09141388;width:min(760px,90vw);max-height:90vh;margin:auto;padding:20px 24px;overflow:auto;font:15px/1.55 system-ui;text-align:left}
 #lab-box::backdrop{background:#05191fd6}
 #lab-box header,#lab-box section,#lab-box footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 #lab-box header,#lab-box footer{justify-content:space-between}
 #lab-box h2{font-size:23px;margin:0;color:#ffdf89}
 #lab-box small{font-size:13px;color:#bcd5c4}
 #lab-box section{padding:12px 0;border-top:1px solid #40615c}
 #lab-box strong{min-width:83px;color:#e9cf87}
 #lab-box select,#lab-box input,#lab-box button,#lab-badge{box-sizing:border-box;padding:8px 12px;border:1px solid #617e72;border-radius:8px;background:#204645;color:#f6f0d6;font:600 14px system-ui;height:auto;width:auto;margin:0;cursor:pointer;box-shadow:none}
 #lab-box select{flex:1;min-width:164px;max-width:100%;background:#0f2729}
 #lab-box input{width:80px;background:#10272b}
 #lab-box button:hover,#lab-box button[aria-pressed=true],#lab-box button:focus-visible{background:#bde9ad;color:#11272b}
 #lab-box button:disabled{opacity:.42;cursor:default}
 #lab-box p{margin:10px 0;color:#c6e3ce}
 #lab-box footer{padding-top:8px}
 #lab-badge{position:fixed;z-index:9000;left:50%;transform:translateX(-50%);top:10px;white-space:nowrap;font-size:12px;background:#11362bf2;color:#ffedab;border:1px solid #d5bb72}
 #lab-box .quest-pickers{display:flex;align-items:center;gap:8px;flex:1 1 410px;min-width:0;flex-wrap:wrap}
 #lab-box #lab-job{min-width:108px;flex:1 1 108px;color:#ffdf89}
 #lab-box #lab-section{min-width:154px;flex:2 1 180px}
 #lab-box #lab-filter{flex:0 0 115px;min-width:105px}
 #lab-box #lab-preset{flex:0 0 103px;min-width:92px}
 #lab-box #lab-stage{min-width:min(100%,244px)}
 #lab-box #lab-objective{color:#ffe4a5;border-color:#ba9964}
 #lab-box #lab-objective:hover{color:#11272b}
 #lab-box #lab-objective[hidden]{display:none}
 #lab-box .f8-wide{flex-basis:100%}
 #lab-box #lab-lookup{width:100%;flex:1 1 220px}
 #lab-box #lab-career{flex:1 1 180px;min-width:150px}
 #lab-box #lab-preset{flex:0 1 115px}
 #lab-box #lab-level{width:70px}
 #lab-box :is(#lab-undo,#lab-ultimate-undo){font-size:12px}
 #lab-box #lab-ultimate-undo[hidden]{display:none}
 #lab-box #lab-ultimate-undo{border-color:#65cba2}
 #lab-box #lab-ultimate-note{flex:1 1 235px}
 #lab-box #lab-ultimate:enabled{color:#ffdf89;border-color:#ceaf6b}
 #lab-box #lab-ultimate:enabled:is(:hover,:focus-visible){color:#11272b}
 #lab-box :is(#lab-promote,#lab-apply,#lab-jump){border-color:#ceaf6b;background:#edce8c;color:#162e2a}
 #lab-box :is(#lab-promote,#lab-apply,#lab-jump):hover{background:#fff1bb}
 #lab-box #lab-search-count{color:#f4dc96}
 #lab-box .warn{color:#ffbc93}
 `;document.head.append(style);
 const badge=document.createElement('button');badge.id='lab-badge';badge.textContent='개발판  ·  F8';document.body.append(badge);
 // Installed V4 launchers set the status after the renderer loads. Preserve
 // their success, offline and fallback labels and annotate only the file ID.
 badge.title='빌드 번호는 실행 중인 개발판 파일 목록으로 계산합니다. GitHub 커밋 번호와 다를 수 있습니다.';
 if(typeof MutationObserver!=='undefined'){
  const status=new MutationObserver(()=>{
   const label=badge.textContent;
   const annotated=label.replace(/ · ([a-f0-9]{8}) · F8$/,' · 빌드 $1 · F8');
   if(annotated!==label)badge.textContent=annotated;
  });
  status.observe(badge,{childList:true});
 }
 // Reserve the real space between the location panel and the menu. The
 // native launcher adds a longer build label after the document is ready.
 const mini=document.querySelector?.('#game .location'),nav=document.querySelector?.('#game .topnav');
 if(mini&&nav&&typeof ResizeObserver!=='undefined'){
  function dock(){
   const a=mini.getBoundingClientRect(),b=nav.getBoundingClientRect();
   const free=b.left-a.right-16,usable=a.width>0&&b.width>0;
   const wrap=usable&&free<badge.offsetWidth;
   const x=usable?wrap?a.left+badge.offsetWidth/2:(a.right+b.left)/2:innerWidth/2;
   badge.style.left=Math.round(Math.min(innerWidth-badge.offsetWidth/2-5,x))+'px';
   badge.style.top=Math.round(wrap?Math.max(a.bottom,b.bottom)+6:usable?Math.max(3,Math.min(a.top,b.top)):10)+'px';
  }
  const watcher=new ResizeObserver(dock);
  for(const e of [badge,mini,nav])watcher.observe(e);
  window.addEventListener('resize',dock);dock();
 }
 const item=document.createElement('button');item.textContent='스토리 개발 도구 · F8';$('settings-test').prepend(item);
 const panel=document.createElement('dialog');panel.id='lab-box';panel.setAttribute('aria-label','스토리 개발 도구');
 panel.innerHTML=`<header><h2>리틀리프　·　스토리 개발 도구</h2><button id="lab-close">닫기　F8</button></header>
 <p id="lab-status"></p>
 <section><strong>캐릭터</strong><select id="lab-preset" aria-label="레벨 빠른 선택"></select><input aria-label="레벨" type="number" min="1" max="60" id="lab-level"><button id="lab-apply">레벨 적용</button><select id="lab-career" aria-label="2차 직업"></select><button id="lab-promote">2차 전직</button>
 <div class="quest-pickers f8-wide"><button id="lab-ultimate" aria-describedby="lab-ultimate-note" disabled>궁극기 습득</button><small id="lab-ultimate-note"></small><button id="lab-ultimate-undo" hidden disabled>궁극기 습득 전 복원</button><button id="lab-undo">변경 전 복원</button></div>
 <small>2차 전직은 최소 Lv.30이에요. Lv.30 또는 Lv.10 미만으로 낮추면 전직 단계도 내려가요.</small></section>
 <section><strong>퀘스트</strong>
 <input id="lab-lookup" type="search" placeholder="전체 퀘스트에서 이름 검색" aria-label="전체 퀘스트에서 이름 검색" autocomplete="off">
 <small id="lab-search-count" aria-live="polite"></small>
 <div style="flex-basis:100%;height:0"></div>
 <div class="quest-pickers">
  <select id="lab-job" aria-label="퀘스트 직업"></select>
  <select id="lab-section" aria-label="퀘스트 구간"></select>
  <select id="lab-filter" aria-label="퀘스트 레벨 필터"></select>
 </div>
 <div class="quest-pickers" style="flex-basis:100%">
  <select aria-label="퀘스트 단계" id="lab-stage"></select><button id="lab-jump">단계 시작</button><button id="lab-objective" hidden>목표부터</button>
 </div>
 <small style="width:100%">단계 시작은 선택한 직업과 진행도를 현재 슬롯에 적용해요. ‘목표부터’는 수락 대화를 건너뛰어요. 변경 전 복원은 첫 변경 시점으로 돌아가요.</small>
 <button id="lab-accept">수락</button><button id="lab-finish">강제 완료</button><button id="lab-reset" class="warn">처음부터</button><button id="lab-line">대사 재생</button><button id="lab-opening">오프닝 재생</button></section>
 <section><strong>진행 기록</strong><button id="lab-retry">현재 퀘스트 초기화</button><button id="lab-rewards">보상 확인</button><button id="lab-ledger">장비 저장 확인</button><small id="lab-progress"></small></section>
 <section><strong>연출</strong><button id="lab-scene">연출 미리보기</button><button id="lab-guide">조작 안내</button><small>평지에서 재생 · Esc 건너뛰기</small></section>
 <section><strong>맵 이동</strong><select id="lab-map" aria-label="도착지"></select><button id="lab-go">이동</button><button id="lab-return">목표로 복귀</button></section>
 <section><strong>마을 상태</strong><button id="lab-cottage">집 외관</button><button id="lab-village">평화</button><button id="lab-fire">습격</button><button id="lab-ruins">폐허</button><small>진행 단계 유지</small></section>
 <section><strong>바람결 마을</strong><select id="lab-wind-target" aria-label="바람결 현장 선택"></select><button id="lab-wind-go">현장 이동</button><button id="lab-wind-bloom">등록 연출</button><small>등록 연출은 샘 활성화 기록을 바꾸지 않습니다.</small></section>
 <section><strong>전투</strong><button id="lab-god">무적</button><button id="lab-lines">지형 표시</button><button id="lab-heal">체력·마나 회복</button><button id="lab-coins">+10,000 코인</button><small id="lab-wallet" aria-live="polite"></small></section>
 <section><strong>현장 점검</strong><button id="lab-near">NPC 앞으로</button><button id="lab-move">NPC 불러오기</button><button id="lab-hide">NPC 표시 전환</button><button id="lab-add">몬스터 소환</button><button id="lab-clear">몬스터 제거</button><small id="lab-combat" style="width:100%"></small></section>
 <footer><small>레온의 첫 수련을 마치면 숲 오른쪽 포탈로 바람결 마을에 갈 수 있습니다.</small></footer>`;
 document.body.append(panel);
 // The boss arena reuses an older map slot, so map indices do not follow story order.
 const mapRoute=[
  'homeYard','home','village','farm','hill','flowers','fire','ruins',
  'wind','windhaven','mushroom','crystal','mistVale','camp','mapleDusk','whisperWood','darkSanctum','cave'
 ];
 function onRoute(i){
  const m=MAPS[i];
  return Number.isInteger(i)&&!!m&&!!(m.storyId||m.pathHall);
 }
 const jobs=()=>window.LeafWindhaven?.paths||{};
 function addChoice(select,label,value,job){
  const category=jobs()[job]?.name;
  const prefix=category?'('+category+')':'';
  const option=new Option((prefix?prefix+' ':'')+label,String(value));
  if(!prefix)return select.add(option);
  let group=Array.from(select.children).find(g=>g.label===prefix);
  if(!group){
   group=document.createElement('optgroup');group.label=prefix;select.appendChild(group);
  }
  group.appendChild(option);
 }
 const warrior=window.LeafWarriorLab;
 const labRows=()=>warrior?.rows()||[];
 const selected=()=>labRows().find(q=>q.id===el('stage').value);
 const playing=()=>extendedLive()||warrior?.current();
 // Each slot holds one return point across F8 jumps and reloads. The slot's
 // transient token is lost on deletion, so a replacement cannot use it.
 const full=()=>!!(window.LeafCareerLab&&window.LeafJobChapters?.paths&&typeof characterSlotKey==='function');
 const canEdit=()=>full()&&Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&
  activeCharacterSlot===walletSlot&&started&&p?.story&&!window.leafLoading&&
  !window.StoryTrial?.active?.()&&!(typeof StoryTrial!=='undefined'&&StoryTrial.active?.())&&!window.LeafFieldReaction?.active?.();
 const pointKey=()=>characterSlotKey(activeCharacterSlot)+'-f8-restore';
 function checkpoint(skill){
  if(!full()||!custom?.labReturn)return;
  try{
   const row=JSON.parse(localStorage.getItem(pointKey()));
   if(row?.token!==custom.labReturn||row.data?.custom?.name!==custom.name||!row.data.p?.story||!row.data.p.level)return;
   if(!skill)return row.data;
   const snap=row.ultimate,data=snap?.data;
   if(snap?.skill===skill&&snap.token&&snap.token===custom.labUltimate&&data?.custom?.name===custom.name&&
      data.custom.labReturn===row.token&&data.p?.story&&data.p.job===p.job&&data.p.secondJob===p.secondJob&&
      data.p.level>=30&&data.p.level<=60&&!data.p.jobSkills?.[skill])return data;
  }catch{}
 }
 function reloadSlot(data){
  // A rejected setItem leaves the old slot intact. Load it even when
  // storage is still full, without requiring another successful write.
  const slot=characterSlotKey(activeCharacterSlot),encoded=JSON.stringify(data);
  if(localStorage.getItem(slot)!==encoded)localStorage.setItem(slot,encoded);
  activateCharacterSlot(activeCharacterSlot);prepareChangedPlayerArt();refreshMenus();hud();
 }
 function change(run,skill){
  if(!full()){close();run();if(started){save();hud()}return}
  if(!panel.open||!canEdit())return;
  let previous,oldPoint,key;
  try{
   if(!save())throw Error('기존 진행 저장 실패');
   previous=readCharacterSlot(activeCharacterSlot,true);
   if(!previous?.p?.story)throw Error('캐릭터 저장 확인 실패');
   const first=!checkpoint();
   if(first||skill){
    key=pointKey();oldPoint=localStorage.getItem(key);
    const token=crypto.randomUUID?.()||Date.now()+'-'+Math.random();
    // Keep the original character intact. Only the last pre-grant state is replaceable.
    const next=first?{token,data:previous}:{
     token:custom.labReturn,data:checkpoint(),ultimate:{token,skill,data:previous}
    };
    localStorage.setItem(key,JSON.stringify(next));
    if(first)custom.labReturn=token;
    else custom.labUltimate=token;
   }
  }catch(err){el('status').textContent='진행을 보관할 수 없어 변경하지 않았어요. 저장 공간을 확인하세요.';return}
  close();
  try{
   const result=run();
   if(result===false||!save())throw Error('단계 저장 실패');
   hud();
  }catch(err){
   console.error('F8',err);
   // A failing checkpoint write must not keep the rejected grant in RAM.
   let restored=true;
   if(key)try{
    if(oldPoint==null)localStorage.removeItem(key);
    else localStorage.setItem(key,oldPoint);
   }catch{restored=false}
   try{
    reloadSlot(previous);
    msg(restored?'변경할 수 없어 직전 상태로 돌아왔어요.':'변경을 취소했어요. 저장 공간과 F8 복원 지점을 확인하세요.');
   }
   catch{msg('변경 실패 · 저장 공간과 F8 복원 지점을 확인하세요.')}
  }
 }
 function undo(beforeUltimate=false){
  const q=beforeUltimate&&LeafCareerLab.ultimate();
  if(beforeUltimate&&!q?.learned)return;
  const data=checkpoint(q?.skill);
  if(!panel.open||!canEdit()||!data)return;
  const title=beforeUltimate?q.name+' 습득 직전':'첫 변경 전';
  if(!confirm(custom.name+'의 '+title+'(Lv.'+data.p.level+')으로 돌아갈까요? 그 뒤에 얻은 장비와 진행 기록은 되돌아가요.'))return;
  close();
  try{reloadSlot(data);msg(title+'으로 돌아왔어요.')}
  catch{msg('복원 지점을 불러오지 못했어요.')}
 }
 function ultimateKey(skill){
  const control=keyboardControl(skill);
  const code=Object.values(bindings).find(k=>k&&controlOnKey(k)===control);
  if(code)return '단축키 '+keyName(code);
  const menu=bindings.skills;
  return (menu&&controlOnKey(menu)==='skills'?keyName(menu):'스킬창')+' → 퀵슬롯 배치';
 }
 function prepareCareer(){
  const picker=el('career');
  picker.replaceChildren();
  const backup=checkpoint(),list=full()?LeafCareerLab.rows():[];
  for(const c of list)addChoice(picker,c.name,c.id,c.job);
  const chosen=list.find(c=>c.id===p.secondJob)||list.find(c=>c.job===p.job)||list[0];
  if(chosen)picker.value=chosen.id;
  picker.disabled=el('promote').disabled=!canEdit()||!list.length;
  const u=canEdit()&&LeafCareerLab.ultimate(),button=el('ultimate');
  button.disabled=!u||u.learned;
  button.dataset.skill=u?.skill||'';
  button.textContent=u?.learned?'궁극기 습득 완료':'궁극기 습득';
  const now=list.find(c=>c.id===p.secondJob);
  el('ultimate-note').textContent=!now?'먼저 2차 전직을 해 주세요.':!canEdit()?'지금은 변경할 수 없어요.':
   !u?now.name+' · 퀘스트로 배우는 궁극기가 없어요.':
   now.name+' · '+u.name+' · '+(u.learned?ultimateKey(u.skill):p.level<u.level?'습득 시 '+u.level+'레벨로 올라가고 현재 EXP는 0이 돼요.':'교관 수련을 건너뛰고 배워요.');
  const prior=u?.learned&&backup&&checkpoint(u.skill);
  const restore=el('ultimate-undo');
  restore.disabled=restore.hidden=!prior;
  restore.textContent=prior?'궁극기 습득 전 복원 · Lv.'+prior.p.level:'궁극기 습득 전 복원';
  el('undo').disabled=!canEdit()||!backup;
  el('undo').textContent=backup?'첫 변경 전 복원 · Lv.'+backup.p.level:'변경 전 복원';
  el('apply').disabled=full()&&!canEdit();
 }
 const extraSources=()=>full()?[window.LeafFirstLab,window.LeafLateLab,window.LeafGuildLab,window.LeafFatherLab,window.LeafLifeLab].filter(Boolean):[];
 function extendedLive(){
  if(!full())return;
  const j=p.story?.journal;
  const src=j?.labFather?window.LeafFatherLab:j?.labGuild?window.LeafGuildLab:j?.labFirstId?window.LeafFirstLab:j?.labLate?window.LeafLateLab:null;
  // Explicitly selected early patrols and side jobs can coexist with a
  // late-game journey. Keep the actual reports and objective buttons in sync.
  if(!src&&p.job==='warrior'&&!p.secondJob){
   const focus=warrior?.current();
   if(focus?.kind==='side'||focus?.kind==='patrol')return;
  }
  for(const provider of new Set([src,window.LeafLateLab,window.LeafFirstLab].filter(Boolean))){
   const q=provider.current?.();
   if(q)return {...q,provider};
  }
 }
 const owner=q=>q.provider||warrior;
 function progress(q){
  if(!q.provider)return warrior.status(q);
  const log=q.provider.info?.(q),o=log?.objectives?.find(o=>o.count<o.total);
  return q.title+' · '+(log?.status==='ready'?'완료 보고':o?o.label+' '+o.count+' / '+o.total:log?.region||'진행 위치 확인');
 }
 const jumpTo=()=>catalog.find(q=>q.job===jobPicker.value&&q.id===el('stage').value);
 const asCareer=()=>LeafCareerLab.rows().find(c=>c.id===el('career').value);
 function clearFocus(){
  const j=p.story?.journal;
  if(j)for(const k of ['labGuild','labFather','labFirstId','labLate','labSide'])delete j[k];
 }
 function beginExtended(q,objective){
  const C=LeafCareerLab;
  clearFocus();
  if(q.job==='guild'&&p.job&&p.level>=q.level)return q.provider.start(q,objective);
  if(q.preJob){
   if(!C.adventurer(10))return false;
  }else if(q.job==='finale'||q.mastery){
   const choice=q.secondJob||asCareer()?.id;
   if(!choice||!C.second(choice,Math.max(p.level,30,q.level),true))return false;
  }else{
   const job=q.job==='guild'?p.job||asCareer()?.job||'warrior':q.job;
   if(!C.first(job,Math.max(q.level,10,p.job===job?p.level:0)))return false;
  }
  const r=q.provider.start(q,objective);
  if(r!==false)refreshMenus();
  return r;
 }
 function startPicked(objective){
  const q=jumpTo();if(!q)return;
  if(q.provider)return beginExtended(q,objective);
  if(full()){
   clearFocus();
   if(q.job==='warrior'&&selected()){
    if((p.secondJob||p.job&&p.job!=='warrior')&&!LeafCareerLab.first('warrior',q.level))return false;
   }else if(p.job&&!LeafCareerLab.adventurer(q.level))return false;
  }
  const live=selected();
  if(live){
   const h=p.story?.journal?.harvest;
   // A finished Gate is the native activation condition for Dawnwall.
   // Replaying an early main order must leave just one main quest active.
   if(live.kind==='patrol'&&h?.i===22)Object.assign(h,{i:0,kills:0,items:0,sites:[],accepted:false});
   return warrior.start(live,objective);
  }
  const route=routes().find(row=>row.id===q.id);
  if(p.job&&!warrior?.adventurer())return;
  if(route)startRoute(route);else s.jump(q.id);
 }
 function doLevel(promote){
  const n=Number(el('level').value);
  if(!Number.isInteger(n)||n<1||n>60){el('status').textContent='1~60 사이의 정수를 입력하세요.';el('level').focus();return}
  const job=promote&&asCareer();
  if(promote&&!job)return;
  change(()=>{
   const before=p.job,second=p.secondJob;
   if(promote)clearFocus();
   const ok=job?LeafCareerLab.second(job.id,Math.max(n,30)):LeafCareerLab.level(n);
   if(!ok)return false;
   if(before!==p.job||second!==p.secondJob)clearFocus();
   refreshMenus();msg('Lv.'+p.level+' · '+(job?job.name+' 전직 완료':'레벨 적용 완료'));return true;
  });
 }

 const jobPicker=el('job'),sectionPicker=el('section'),filter=el('filter'),preset=el('preset');
 preset.add(new Option('직접 입력',''));
 for(let n=1;n<=60;n++){
  preset.add(new Option('Lv.'+n,String(n)));
 }
 preset.onchange=()=>{if(preset.value)el('level').value=preset.value};
 el('level').oninput=()=>{const n=Number(el('level').value);preset.value=n>=1&&n<=60?String(n):''};
 function buttons(){
  const chosen=jumpTo(),q=chosen?.provider?chosen:selected(),enabled=full()?canEdit():(!q&&!p.job)||warrior?.supported();
  const done=!!(chosen?.provider?.paid?.(chosen)&&(chosen.provider!==window.LeafLateLab||!['grove','day','twins','post'].includes(chosen.kind)));
  el('jump').textContent=chosen?.kind==='lifeNotes'?'도감 열기':done?'보상 수령 완료':'단계 시작';
  el('jump').disabled=!enabled||!el('stage').value||done;
  el('objective').disabled=!!done;
  el('objective').hidden=!(q?.order||q?.kind==='side'||q?.provider&&q?.objective!==false&&q?.id!=='guild:letter'&&((q?.provider!==window.LeafLateLab&&q?.provider!==window.LeafFirstLab)||q.order||q.kind==='dispatch'||q.kind==='survey'||q.kind==='board'||q.mastery));
  el('objective').disabled=done||!enabled||!!(q?.kind==='side'&&warrior.paid(q));
  if(q?.kind==='side'&&warrior.paid(q))el('jump').disabled=true;
 }
 el('stage').onchange=buttons;
 jobPicker.onchange=()=>renderStages('job');
 sectionPicker.onchange=()=>renderStages('section');
 filter.onchange=()=>renderStages('level');
 const nightRoom='caldeonBarracks:night';
 function fillMaps(){
  const select=el('map');select.replaceChildren();
  const indices=new Set([...mapRoute.map(id=>s.ids[id]),...MAPS.keys()]);
  const jobOf=m=>m.caldeon?'warrior':m.landingJob||m.journey?.job||m.job;
  const order=Object.keys(jobs());
  const rank=i=>{
   const m=MAPS[i],r=warrior?.order(m.storyId)??-1;
   return 3*order.indexOf(jobOf(m))+(r>=0?1.2+r/100:m.journey?2:m.room?1:0);
  };
  const maps=[...indices].filter(onRoute).sort((a,b)=>rank(a)-rank(b));
  for(const [n,i] of maps.entries()){
   const m=MAPS[i],job=jobOf(m);
   const name=m.name;
   const detail=m.storyId==='cave'?' · Lv.10 보스':m.storyId==='ag_keep'?' · Lv.25 보스 · 아르덴':m.journey||m.caldeon&&m.range?.startsWith('Lv.')?' · '+m.range:m.caldeon?' · Lv.10':'';
   addChoice(select,String(n+1).padStart(2,'0')+' · '+name+detail,i,job);
   if(m.storyId==='caldeonBarracks'&&m.leafField?.setNight)
    addChoice(select,'기사단 생활관 · 침실 (밤)',nightRoom,job);
  }
  select.value=MAPS[p.map]?.leafField?.isNight?.()?nightRoom:onRoute(p.map)?String(p.map):select.options[0]?.value??'';
  el('go').disabled=!select.options.length;
 }
 const routes=()=>window.LeafChapter?.debugRoutes?.()||[];
 function routeNow(list=routes()){
  const id=window.LeafChapter?.debugRouteId?.();
  const q=list.find(row=>row.id===id);
  if(q?.npcId==='leon'&&p.story.journal.windhaven.farewellJob===q.job)
   return {...q,npcId:'miraHarbor',title:'미라에게 승선권 전달'};
  return q;
 }
 function visit(q){
  if(p.map!==q.map)loadMap(q.map);
  const npc=q.npcId&&MAPS[q.map].npcs?.find(n=>n.npcId===q.npcId);
  const x=npc?npc.x-52:q.x??264;
  Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:q.scene&&q.job==='warrior'&&!q.npcId?-1:1});
  cam=cameraForPlayer();
 }
 function startRoute(q){
  if(p.job||!LeafChapter.debugRouteStart(q))return;
  loadMap(q.map);visit(q);
 }
 // Populate only the selected branch. Browsing does not start a quest or
 // update the character. Each F8 open follows the actual journal again.
 const sections={prologue:'서장',windhaven:'바람결 마을',departure:'항구 출발',city:'항구와 칼데온',academy:'기사단과 전직',
  patrol:'전직 후 순찰',barley:'보리여울',ashgate:'잿빛 관문',side:'일반 퀘스트'};
 let catalog=[],activeStage;
 function options(picker,values,chosen){
  picker.replaceChildren();
  for(const [id,label] of values)picker.add(new Option(label,id));
  picker.value=values.some(([id])=>id===chosen)?chosen:values[0]?.[0]??'';
  picker.disabled=values.length<2;
 }
 function renderStages(change){
  const word=(el('lookup').value||'').trim().toLowerCase().replace(/\s/g,'');
  const all=word?catalog.filter(q=>[q.title,q.region,q.group,sections[q.section],jobs()[q.job]?.name,q.id].some(t=>t&&t.toLowerCase().replace(/\s/g,'').includes(word))):catalog;
  el('search-count').textContent=(word?'검색 '+all.length+' / ':'전체 ')+catalog.length+'개';
  if(!all.some(q=>q.job===jobPicker.value)&&all.length){jobPicker.value=all[0].job;change='job'}
  const group=all.filter(q=>q.job===jobPicker.value);
  const active=group.find(q=>q.id===activeStage);
  const levels=[...new Set(group.map(q=>q.level))].sort((a,b)=>a-b);
  // The level shortcut spans all sections of the selected job. Selecting
  // a section clears a conflicting level so no category looks empty.
  if(change==='job'){
   options(filter,[['','전체 레벨'],...levels.map(n=>[String(n),'Lv.'+n])],'');
   const keys=[...new Set(group.map(q=>q.section))];
   options(sectionPicker,keys.map(k=>[k,sections[k]||group.find(q=>q.section===k)?.group||k]),active?.section);
  }
  const matches=q=>!filter.value||q.level===Number(filter.value);
  if(change==='section'&&!group.some(q=>q.section===sectionPicker.value&&matches(q)))filter.value='';
  const byLevel=group.filter(matches);
  if(!byLevel.some(q=>q.section===sectionPicker.value))sectionPicker.value=byLevel[0]?.section??'';
  const stages=byLevel.filter(q=>q.section===sectionPicker.value);
  const picker=el('stage');
  const keep=change!=='job'&&stages.some(q=>q.id===picker.value);
  options(picker,stages.map(q=>[q.id,q.kind==='lifeNotes'?q.title:q.title+' · Lv.'+q.level]),keep?picker.value:activeStage);
  picker.disabled=!stages.length;
  buttons();
 }
 function fillStages(chapter){
  const rows=window.LeafChapter?.debugStages?.()||[];
  const start=s.stages.findIndex(q=>q.id===rows[0]?.id);
  const list=start<0?s.stages:[...s.stages.slice(0,start),...rows];
  const extra=routes(),route=routeNow(extra),entries=labRows(),current=warrior?.current(entries);
  const finished=rows.length&&p.story?.journal?.windhaven?.index===rows.length;
  const live=extendedLive();
  const job=live?.job||route?.job||p.job;
  activeStage=live?.id||current?.id||route?.id||(chapter?rows[chapter.number()-1]?.id:
   finished&&job==='warrior'&&entries.length?entries.filter(q=>q.kind==='harvest').at(-1)?.id:
   finished?rows.at(-1).id:s.current()?.id||'dream');
  catalog=list.map((q,i)=>({id:q.id,job:'common',section:i<(start<0?s.stages.length:start)?'prologue':'windhaven',title:q.title,
   level:q.id==='windhaven:training-15'?9:q.lv}));
  for(const q of extra){
   const section=q.job!=='warrior'?'departure':q.step>=4?'academy':'city';
   catalog.push({id:q.id,job:q.job,section,title:(q.scene?'연출 · ':'')+q.title,level:10});
  }
  for(const q of entries){
   const section=q.kind==='harvest'?(q.home==='boriyeoul'?'barley':'ashgate'):q.kind;
   const title=q.title+(q.kind==='side'&&warrior.paid(q)?' (보상 수령)':'');
   catalog.push({id:q.id,job:'warrior',section,title,level:q.level});
  }
  for(const provider of extraSources()){
   for(const row of provider.rows())catalog.push({...row,provider,region:row.region||MAPS[s.ids[row.map]]?.name});
  }
  el('lookup').value='';
  el('lookup').placeholder='이름 · 지역 · 직업 검색';
  const choices=[['common','모험가 · 공통']];
  for(const [id,path] of Object.entries(jobs()))if(catalog.some(q=>q.job===id))choices.push([id,path.name]);
  for(const [key,name] of [['guild','생활 퀘스트'],['finale','2차 전직 이후']]){
   if(catalog.some(q=>q.job===key))choices.push([key,name]);
  }
  options(jobPicker,choices,job||'common');
  renderStages('job');
  return {finished,route,total:list.length+extra.filter(q=>!q.scene).length};
 }
 function close(){panel.close();s.paused=false;clearHeldInputs();$('world').focus()}
 function show(){
  if(StoryEvents.active())return;
  if(panel.open)return close();
  if(!started||window.leafLoading||action?.cutin)return;
  if(menuOpen)closeMenu();
  clearHeldInputs();s.paused=true;walletSlot=activeCharacterSlot;prepareCareer();
  const chapter=window.LeafChapter?.on()?LeafChapter:null;
  const {finished,total,route}=fillStages(chapter);
  const live=playing();
  el('status').textContent=custom.name+'  ·  Lv.'+p.level+'  /  '+MAPS[p.map].name+'  /  '+(live?.title||route?.title||chapter?.current()?.title||(finished?'현재 스토리 완료':s.current()?.title)||'자유 테스트')+'  '+(p.story?.items?.join(' · ')||'');
  el('level').value=p.level;preset.value=p.level<=60?String(p.level):'';fillMaps();
  for(const k of ['god','lines'])el(k).setAttribute('aria-pressed',s[k]);
  for(const k of ['near','move','hide','line','accept','finish'])el(k).disabled=!s.match()||p.story.status==='done';
  if(chapter){
   el('finish').disabled ||= chapter.number()<3;
   el('near').disabled ||= !chapter.current()?.targetNpcId;
   el('move').disabled=el('hide').disabled=true;
  }
  el('accept').disabled ||= p.story?.status!=='ready';
  for(const k of ['add','clear'])el(k).disabled=!s.here();
  el('reset').disabled=!!p.job;
  if(route)el('near').disabled=!route.npcId;
  el('return').disabled=!route&&(!s.current()||!!finished||!onRoute(s.destination()));
  el('scene').disabled=!s.here();el('guide').textContent='조작 안내 '+(StoryTutorial.enabled()?'끄기':'켜기');
  const q=s.current(),a=p.story;
  el('retry').textContent=route?.scene?'연출 다시 시작':chapter?'목표 지역 다시 불러오기':'현재 퀘스트 초기화';
  el('retry').disabled=!route&&(!q||!!p.job||a.status==='done'||a.status==='training');
  el('rewards').disabled=!q||!!finished;
  el('progress').textContent=route?'('+jobs()[route.job].name+') '+route.title+' · '+MAPS[route.map].name:chapter?chapter.number()+' / '+chapter.total+' · '+chapter.instruction():finished?'현재 경로 완료':q?[(s.stages.indexOf(q)+1)+' / '+total,q.id,
   ({ready:'수락 전',training:a.status==='training'?s.trainingHint():'',active:a.count>=q.total?'완료 가능':'진행 중',done:'완료'})[a.status],
   q.total?a.count+' / '+q.total:'','지급 '+Object.keys(a.history??{}).length+'건'].filter(Boolean).join(' · '):'';
  el('accept').textContent='수락';el('finish').textContent='강제 완료';
  if(live){
   const side=live.kind==='side'||live.side,log=owner(live).info?.(live);
   el('progress').textContent=progress(live);
   el('retry').textContent=side?'의뢰인에게 이동':'현재 단계 다시 시작';
   el('return').disabled=el('near').disabled=el('retry').disabled=false;
   el('rewards').disabled=!log;
   el('accept').disabled=false;
   el('accept').textContent=log?.status==='ready'?'완료 보고':'의뢰인 대화';
   el('finish').disabled=!!(side&&log?.status!=='active'&&(!live.provider||live.kind==='guild'));
   if(side)el('finish').textContent='보고 준비';
   for(const k of ['line','move','hide'])el(k).disabled=true;
  }
  const mob=mobs.find(m=>m.alive&&m.storyMob&&m.source==='story');
  const combat=el('combat');
  combat.hidden=!mob||!!p.job;
  combat.textContent=combat.hidden?'':[
   (s.monsters[mob.monsterId]||'몬스터')+' Lv.'+mob.level,
   '체력 '+mob.maxHP,'접촉 피해 '+mob.touch,
   '최대 체력 기준 기본 공격 '+Math.ceil(mob.maxHP/damage('basic'))+'회',
   p.skills.rock?'돌 던지기 '+Math.ceil(mob.maxHP/damage('rock'))+'회':''
  ].filter(Boolean).join(' · ');
  walletSlot=activeCharacterSlot;
  refreshWallet();
  panel.showModal();panel.scrollTop=0
 }
 let walletSlot;
 function refreshWallet(){
  el('wallet').textContent='보유 '+p.coins.toLocaleString('ko-KR')+' 코인';
  el('coins').disabled=!Number.isSafeInteger(p.coins+10000)||typeof StoryTrial!=='undefined'&&StoryTrial.active();
 }
 el('coins').onclick=()=>{
  if(!panel.open||!started||window.leafLoading||walletSlot!==activeCharacterSlot||walletSlot<0)return;
  refreshWallet();
  if(el('coins').disabled)return;
  p.coins+=10000;
  save();hud();refreshWallet();
 };
 badge.onclick=item.onclick=show;
 window.addEventListener('keydown',e=>{
  if(e.code!=='F8'||e.repeat)return;
  e.preventDefault();e.stopImmediatePropagation();show()
 },true);
 panel.oncancel=e=>{e.preventDefault();close()};
 function wire(id,fn){el(id).onclick=()=>{close();fn();if(started){save();hud()}}}
 function go(i){
  if(i===KING_COURT&&kingFight)return;
  loadMap(i);
  if(p.map===i&&Number.isFinite(MAPS[i].labSpawn)){
   Object.assign(p,{x:MAPS[i].labSpawn,y:GROUND,dir:-1,vx:0,vy:0});cam=cameraForPlayer();
  }
  msg(MAPS[p.map].name+' · 개발 이동')
 }
 el('scene').onclick=()=>{close();StoryEvents.demo()};
 el('guide').onclick=()=>{close();msg(StoryTutorial.toggle()?'조작 안내 켜짐':'조작 안내 꺼짐')};
 wire('close',()=>{});
 wire('go',()=>{
  const value=el('map').value;
  if(value===nightRoom&&MAPS[s.ids.caldeonBarracks]?.leafField?.setNight){
   const i=s.ids.caldeonBarracks;
   if(p.map!==i)loadMap(i);
   MAPS[i].leafField.setNight(true);
   return msg(MAPS[i].name+' (밤) · 개발 이동');
  }
  if(value!==''&&onRoute(Number(value)))go(Number(value));
 });
 wire('cottage',()=>{
  go(s.ids[ElinaYard.id]);
  if(!StoryPrologue.outside()){
   p.x=ElinaYard.door.x-195;p.dir=1;cam=cameraForPlayer();
  }
 });
 wire('return',()=>{
  const q=playing();if(q)return owner(q).target(q);
  const route=routeNow();if(route)return visit(route);
  const target=s.destination();
  if(onRoute(target))go(target);
 });
 if(typeof Windhaven!=='undefined'){
  const data=Windhaven.data,w=data.windhaven;
  const options=[['중앙 광장',w.plaza],...w.npcs.map(n=>[n.npcName+' · '+n.role,n]),
   ['서쪽 길 · 잠금',{x:365},false],['서쪽 길 · 개방',{x:365},true],
   ['동쪽 길 · 잠금',{x:4620},false],['동쪽 길 · 개방',{x:4620},true],
   ...data.crystals.map((n,i)=>['오염된 수정 '+(i+1)+' · 반응',n,null,i]),
   ['동굴 입구',data.discovery],['야영지 상인',data.campMerchant]];
  options.forEach(([name],i)=>el('wind-target').add(new Option(name,i)));
  function inspect(where,point,offset=0){
   go(s.ids[where]);
   p.x=point.x+offset;p.y=point.y??GROUND;p.dir=offset>0?-1:1;
   p.vx=p.vy=0;cam=cameraForPlayer();
  }
  wire('wind-go',()=>{
   const [,point,doors,index]=options[+el('wind-target').value];
   inspect(point===data.campMerchant?'camp':point.mapId||w.id,point,
    point===data.campMerchant?point.counterX-point.x:point.npcId?-64:point.kind?-56:0);
   Windhaven.demoPortal(doors??null);
   if(index!=null)Windhaven.inspectSample(index);
   if(doors!=null)msg('포탈 외형 확인 · 이동 조건은 그대로입니다.');
  });
  wire('wind-bloom',()=>{
   if(!MAPS[p.map].spring||MAPS[p.map].spring.dry)inspect(w.id,w.plaza,-86);
   else inspect(MAPS[p.map].storyId,MAPS[p.map].spring,-86);
   Windhaven.previewSpring();
  });
 }
 for(const id of ['village','fire','ruins'])wire(id,()=>go(s.ids[id]));
 wire('retry',()=>{
  const live=playing();
  if(live){
   if(live.provider)return owner(live).target(live);
   if(live.kind==='side')return warrior.near(live);
   if(confirm('현재 단계를 다시 시작할까요? 받은 보상은 유지됩니다.'))warrior.start(live);
   return;
  }
  const route=routeNow();if(route){if(confirm('현재 단계를 다시 시작할까요?'))startRoute(route);return}if(confirm(window.LeafChapter?.on()?'진행도를 유지하고 목표 지역을 다시 불러올까요?':'현재 퀘스트만 처음부터 다시 진행할까요? 받은 보상은 유지됩니다.'))s.restart()});
 el('ledger').onclick=()=>{
  if(!Number.isInteger(activeCharacterSlot))return alert('전직 체험 종료 후 확인해 주세요.');
  const saved=readCharacterSlot(activeCharacterSlot,true);
  alert(StoryLedger.report(p,activeCharacterSlot,saved?.p));
 };
 el('rewards').onclick=()=>{
  const live=playing();
  if(live){
   const q=owner(live).info?.(live),r=q?.reward;
   const details=r&&[r.xp&&'EXP '+r.xp,r.coins&&'코인 '+r.coins,r.hpPotions&&'체력 물약 × '+r.hpPotions,
    r.potions&&'혼합 물약 × '+r.potions,...(r.items?.length?r.items:[r.itemLabel])].filter(Boolean).join(' · ');
   return alert(live.title+'\n'+(details||'별도 보상 없음')+'\n단계 이동과 강제 완료는 보상을 지급하지 않습니다.');
  }
  const chapter=window.LeafChapter?.on()?LeafChapter:null;
  const q=chapter?.current()||s.current(),r=chapter?chapter.reward(chapter.number()-1):s.reward(),h=p.story.history??{};
  const fmt=b=>'EXP '+b.xp+' · 코인 '+b.coins+(b.items?.includes('steel_hunting_knife')?' · 강철 사냥칼 × 1':'');
  alert([q.title+'  '+fmt(r)+(h[q.id]?' (지급 완료)':'')+(r.item?(p.gear?.claimed?.['story.knife']?' · 단검 지급 완료':' · 던컨 대화 시 단검 지급'):''),
   '강제 완료 시 지급 없음','', '이 캐릭터의 지급 기록',
   ...[...s.stages,...(p.story.chapter?LeafChapter.log():[])].filter(t=>h[t.id]).map(t=>t.title+'  '+fmt(h[t.id]))].join('\n'));
 };
 el('lookup').oninput=()=>renderStages('job');
 el('undo').onclick=()=>undo();
 el('ultimate-undo').onclick=()=>undo(true);
 el('promote').onclick=()=>doLevel(true);
 el('ultimate').onclick=()=>{
  if(!panel.open||!canEdit()||el('ultimate').disabled)return;
  const q=LeafCareerLab.ultimate();
  if(!q||q.learned||q.skill!==el('ultimate').dataset.skill)return;
  change(()=>{
   if(!LeafCareerLab.grantUltimate(q.skill))return false;
   msg('Lv.'+p.level+' · '+q.name+' 습득 완료 · '+ultimateKey(q.skill));
   return true;
  },q.skill);
 };
 el('jump').onclick=()=>{
  if(jumpTo()?.kind==='lifeNotes'&&!el('jump').disabled){const q=jumpTo();close();return q.provider.start(q)}
  if(!el('jump').disabled)change(()=>startPicked(false))};
 el('objective').onclick=()=>{if(!el('objective').disabled&&!el('objective').hidden)change(()=>startPicked(true))};
 wire('accept',()=>{
  const live=playing();
  if(live){
   owner(live).near(live);
   if(window.leafLoading)return msg('로딩이 끝나면 의뢰인과 대화하세요.');
   return owner(live).talk(live);
  }
  // Use the real quest conversation instead of silently accepting the quest.
  if(window.LeafChapter?.on()){
   if(p.story.id==='rage')return s.autoRage();
   if(LeafChapter.number()>3){LeafChapter.debugNear();return s.converse()}
   const x=s.marker();
   if(Number.isFinite(x)){p.x=x-70;p.y=GROUND;p.vx=p.vy=0;cam=cameraForPlayer()}
  }
  s.converse();
 });wire('finish',()=>{const q=playing();if(q)return owner(q).advance(q);s.complete(true)});
 wire('reset',()=>{if(confirm('앞뜰 수면 장면부터 다시 시작할까요? 레벨·스킬·스탯이 초기화되고 보상 기록은 유지됩니다.'))s.jump('dream',true)});
 wire('line',s.replay);wire('opening',window.replayOpening);
 if(full())el('apply').onclick=()=>doLevel(false);else wire('apply',()=>{
  const n=Number(el('level').value);
  if(!Number.isInteger(n)||n<1||n>60)return msg('1~60 사이의 정수를 입력하세요.');
  if(p.job&&n<10)return msg('퀘스트에서 전직 전 단계를 먼저 선택하세요.');
  if(p.job==='warrior'&&!p.secondJob&&warrior){
   warrior.level(n);refreshMenus();return msg('개발 레벨 '+n);
  }
  if(!p.job&&n>10&&!s.here())go(s.ids.training);
  p.level=n;p.xp=0;initializeStats();
  if(!p.job&&Object.values(p.skills).reduce((a,b)=>a+b,0)>skillBudget())p.skills={punch:0,rock:0,highJump:0};
  if(n<9)p.skills.highJump=0;
  p.hp=maxHP();p.mp=maxMP();restoreCharacterQuickbar();refreshMenus();msg('개발 레벨 '+p.level)
 });
 for(const k of ['god','lines'])wire(k,()=>{s[k]=!s[k];if(k==='god'&&s[k])window.LeafPerfect?.hit();msg(el(k).textContent+(s[k]?' 켜짐':' 꺼짐'))});
 wire('heal',()=>{p.hp=maxHP();p.mp=maxMP()});
 wire('near',()=>{const q=playing();if(q)return owner(q).near(q);const route=routeNow();if(route)return visit(route);if(window.LeafChapter?.on())return LeafChapter.debugNear();if(s.marker()===null)s.toggle();p.x=s.marker()-70;p.y=GROUND;p.vy=0;cam=cameraForPlayer()});
 wire('move',()=>s.moveNpc(p.x+92));wire('hide',s.toggle);
 wire('add',()=>s.summon(p.x+236));
 wire('clear',()=>{mobs=[];projectiles=[];msg('목표로 복귀하면 퀘스트 몬스터가 다시 나타납니다.')})
})();
