'use strict';
// A permanent record belongs to the character, not to a chapter or a hotbar.
// State 1 = earned, 2 = collected. The same save writes both the receipt and coins.
window.LeafAchievements=(()=>{
 const defs=[],jobs=['warrior','mage','archer','fighter'];
 function add(category,id,title,hint,metric,goal,coins){
  defs.push(Object.freeze({category,id,title,hint,metric,goal,coins}));
 }
 function tiers(category,metric,format,goals,names,prizes){
  goals.forEach((n,i)=>add(category,metric+'-'+n,names[i],format(n),metric,n,prizes[i]));
 }
 const level=n=>n+'레벨 달성';
 tiers('성장','level',level,[5,10],['바람을 타는 새싹','갈림길에 서다'],[2,3]);
 add('성장','calling','내가 고른 길','1차 전직 확정','job',1,5);
 tiers('성장','level',level,[15,20,30],['뿌리내린 마음','숲을 넘어서','서른 번의 봄'],[5,8,15]);
 for(const [id,title,hint,coins] of [
  ['knife','작은 칼날','나만의 작은 검 완료',2],
  ['flower','별꽃 한 다발','아주머니가 좋아하는 꽃 완료',2],
  ['ash','재 속의 잎새','검게 물든 잎새 완료',3],
  ['windhaven:20','암흑잎이 내린 뿌리','잠식된 이끼거북 처치',5],
  ['windhaven:24','레온과의 약속','바람결 마을 마지막 임무 완료',5],
  ['main:leaf-veins','한 장의 기억','마지막 샘에서 엔딩 감상',15]
 ])add('이야기','story-'+id,title,hint,id,1,coins);
 tiers('전투','kills',n=>'전직 후 몬스터 '+n.toLocaleString('ko-KR')+'마리 처치',[50,250,500,1000],
  ['사냥의 시작','백전연마','거침없는 발걸음','천 번의 승리'],[3,5,8,15]);
 tiers('전투','boss',n=>'내 직업의 스토리 보스 '+n+'종 처치 임무 완료',[1,4],['돌파구','네 관문의 정복자'],[5,15]);
 tiers('탐험','places',n=>'스토리 지역 '+n+'곳 방문',[5,10],['집 밖의 세상','발자국을 따라서'],[2,3]);
 add('탐험','towns','네 곳의 안식처','내 직업의 거점 마을 4곳 방문','towns',4,8);
 add('탐험','hunts','길 위의 모험가','내 직업의 일반 사냥터 10곳 방문','hunts',10,5);
 tiers('수집','gear',n=>'장비 도감에 서로 다른 장비 '+n+'종 등록',[1,5,10,20,35,50],
  ['첫 장을 펴다','여행자의 옷장','작은 진열장','손때 묻은 도감','감정사의 눈','걸어 다니는 박물관'],[1,2,3,5,8,12]);
 Object.freeze(defs);
 const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
 function metrics(hero,quests,maps,visits){
  const items=new Set(),bosses=new Set(),places=new Set(),towns=new Set(),hunts=new Set();
  const job=jobs.includes(hero.job);
  for(const id of Array.isArray(hero.gear?.collection)?hero.gear.collection:[]){
   const item=window.LeafFirstJob?.get(id);
   if(window.LeafEquipment?.allIds.includes(id)||item&&(!item.job||item.job===hero.job))items.add(id);
  }
  const warrior=hero.job==='warrior';
  const path=window.LeafJobChapters?.paths?.[hero.job]||[];
  for(const q of quests){
   const j=maps[q.map]?.journey;
   if(!job||!q.claimed||j?.job!==hero.job||j.i!==6)continue;
   if(warrior&&window.LeafHarvestMaps&&!['ashgate','dawnwall'].includes(j.key))continue;
   if(q.type==='job'&&q.monsterId||q.type==='main'&&path.includes(j.key)&&q.id==='vow:'+j.key+':11'&&
    q.objectives?.some(o=>o.kind==='kill'&&o.count===1&&o.total===1))bosses.add(j.key);
  }
  // Old slots can have a completed pilgrimage but no live objective. Read
  // its saved checkpoint, never grant credit for simply visiting an arena.
  for(const key of path)if(hero.story.journal?.pilgrimage?.[key]?.step>=12)bosses.add(key);
  if(warrior&&[20,21,22].includes(hero.story.journal?.harvest?.i))bosses.add('ashgate');
  for(const m of maps){
   const id=m.storyId,j=m.journey;
   if(!id||!visits?.has(id)||j&&(!job||j.job!==hero.job))continue;
   places.add(id);
   if(warrior?['caldeonCity','boriyeoul','ashgate','dawnwall'].includes(id):j?.i===0)towns.add(id);
   else if(j?.hunt)hunts.add(id);
  }
  const result={level:count(hero.level),job:+job,kills:job?count(hero.kills):0,boss:bosses.size,
   places:places.size,towns:towns.size,hunts:hunts.size,gear:items.size};
  for(const d of defs)if(d.category==='이야기')result[d.metric]=Number(!!hero.story.history?.[d.metric]);
  if(hero.story.journal?.finale?.ended)result['main:leaf-veins']=1;
  const reported=id=>id&&(hero.story.history?.[id]||hero.story.journal?.windhaven?.history?.includes?.(id));
  // Keep the old medal IDs so the reworked Windhaven finale never pays twice.
  if(hero.story.mossbackCleared||reported(window.LeafWindhaven?.bossId))result['windhaven:20']=1;
  if(reported(window.LeafWindhaven?.trialId))result['windhaven:24']=1;
  return result;
 }
 function eligible(owner,slot){
  return started&&characterCreated&&Number.isInteger(slot)&&slot>=0&&activeCharacterSlot===slot&&
   owner===p&&!!p?.story&&!window.leafLoading&&!StoryTrial.active()&&!secondJobTestVisit&&
   (p.achievements==null||p.achievements.version===1&&p.achievements.records&&
    typeof p.achievements.records==='object'&&!Array.isArray(p.achievements.records));
 }
 function scan(hero,v){
  const atlas=LeafAtlasData.visit();
  const values=metrics(hero,v.quests,MAPS,atlas?.slot===v.slot&&atlas.owner===hero?atlas.maps:null);
  const records=hero.achievements?.records||{};
  const family=hero.story?.history?.albert?[{category:'이야기',id:'story-albert',title:'매일 밤, 그 자리에서',hint:'돌아오지 않는 아버지 완료',metric:'albert',goal:1,coins:5}]:[];
  values.albert=family.length;
  const arc=hero.story?.journal?.finale,after=[];
  // Only the current character's route can earn a completion medal. The
  // other jobs are browsable in the guide without increasing this target.
  const species=window.LeafRoads?.trackList?.(hero);
  if(species?.length){
   values.discoveries=species.filter(r=>LeafRoads.knowledge(hero,r.id).seen).length;
   const milestones=[[5,'숲의 관찰자',5],[20,'발자국 수첩',25],[40,'원정 기록관',60]];
   if(hero.job&&species.some(r=>r.key==='finale'))milestones.push([species.length,'리틀리프 박물학자',200]);
   for(const [goal,title,coins] of milestones)if(goal<=species.length){
    const full=goal===species.length&&title==='리틀리프 박물학자';
    after.push({category:'수집',id:'discoveries-'+(full?'all':goal),title,coins,goal,metric:'discoveries',
     hint:(full?'내 직업 경로의 몬스터 모두 발견':'몬스터 도감 '+goal+'종 발견')});
   }
  }
  if(Array.isArray(arc?.books)){
   for(const [id,title,hint,goal,n,coins] of [
    ['first-dawn','다시 아침으로','마지막 샘에서 레온에게 돌아가기',1,+!!arc.ended,1000],
    ['pressed-leaves','봄을 간직한 사람','원정지의 숨은 쉼터 여섯 곳에서 큰 꽃을 다시 조사하고 엘리나와의 기억 남기기',6,
     Array.from({length:6},(_,i)=>arc.groves?.[i]).filter(g=>g?.claimed===true&&(g.reply===0||g.reply===1)).length,1200],
    ['all-letters','여섯 통의 답장','여섯 거점의 주민 의뢰 완료',6,arc.books.filter(b=>b?.posted).length,1500],
    ['deep-watch','시간을 새기는 사람','심층 수호자 6종 격파 · 전설 장비 제작 1회 해금',6,arc.books.slice(0,6).filter(b=>Number.isFinite(b?.best)&&b.best>0).length,3000]
   ]){values[id]=n;after.push({category:id==='deep-watch'?'전투':'이야기',id,title,hint,metric:id,goal,coins})}
  }
  return defs.concat(family,after,window.LeafPerfect?.list(hero)||[]).map(d=>{
   // Preserve the legacy award ID and its receipt across the change of route.
   if(hero.job==='warrior'&&d.id==='boss-4')d={...d,title:'두 관문의 정복자',hint:'아르덴과 볼트 처치 임무 완료',goal:2};
   const state=records[d.id],n=Math.min(d.goal,values[d.metric]??0);
   const claimed=state===2,earned=claimed||state===1||n===d.goal;
   return {...d,n:earned?d.goal:n,earned,claimed,fresh:earned&&!claimed&&state!==1};
  });
 }
 function store(hero,rows,credits){
  const old=hero.achievements,coins=hero.coins;
  if(!Number.isSafeInteger((coins??0)+credits))return false;
  const records={...old?.records};
  for(const d of rows)records[d.id]=credits?2:1;
  hero.achievements={...old,version:1,records};
  if(credits)hero.coins=(coins??0)+credits;
  if(save()===true)return true;
  hero.achievements=old;hero.coins=coins;
  return false;
 }
 function observe(v){
  if(!eligible(p,v.slot)||Story.paused)return;
  const rows=scan(p,v),fresh=rows.filter(d=>d.fresh);
  const saved=!fresh.length||store(p,fresh,0);
  const notices=saved?fresh:[];
  const clear=window.LeafPerfect?.takeNotice(p);
  if(clear)notices.unshift(clear);
  window.LeafMedals?.notify(rows,notices);
 }
 function read(hero,slot){
  if(!eligible(hero,slot))return;
  const v=LeafQuestLog.snapshot();
  if(v.slot===slot)return scan(hero,v);
 }
 function claim(hero,slot,id){
  if(!eligible(hero,slot)||!(hero.hp>0)||!window.LeafMedals?.owns(hero,slot))return false;
  const ready=read(hero,slot)?.filter(d=>d.earned&&!d.claimed&&(id==='all'||d.id===id));
  if(!ready?.length)return false;
  const sum=ready.reduce((s,d)=>s+d.coins,0);
  if(!store(hero,ready,sum))return false;
  hud();leafSound.play('questDone');return sum;
 }
 function choose(hero,slot,id){
  if(!eligible(hero,slot)||!window.LeafMedals?.owns(hero,slot))return false;
  const old=hero.achievements;
  if(old?.records?.[id]!==2)return false;
  const row=read(hero,slot)?.find(d=>d.id===id&&d.claimed);
  if(!row)return false;
  hero.achievements={...old,title:old.title?.id===id?null:{id,text:row.title}};
  if(save()===true)return true;
  hero.achievements=old;return false;
 }
 function display(ctx,hero,x,y){
  const a=hero.achievements,t=a?.title;
  if(!t||a.records?.[t.id]!==2||typeof t.text!=='string'||t.text.length>34)return;
  ctx.save();ctx.font='bold 14px "Malgun Gothic",sans-serif';ctx.textAlign='center';
  ctx.strokeStyle='#10231e';ctx.fillStyle='#ffe59e';ctx.lineWidth=4;ctx.lineJoin='round';
  const label='〈'+t.text+'〉';ctx.strokeText(label,x,y-21);ctx.fillText(label,x,y-21);ctx.restore();
 }
 return Object.freeze({defs,read,observe,claim,eligible,choose,display});
})();
