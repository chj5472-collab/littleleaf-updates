'use strict';
// A disposable fighter shares the current map, never the character's save slot.
const StoryTrial=(()=>{
 const choices=[
  ['warrior','greatsword','A로 두 번 벤 뒤 S로 모인 적을 크게 베세요.'],
  ['mage','staff','A로 가까운 적을 노리고 S로 주변까지 폭발시키세요.'],
  ['archer','longbow','A로 두 발을 쏘고 S로 한 줄의 적을 관통하세요.'],
  ['fighter','handWrap','A로 연속 타격하고 S로 뛰어들어 발차기를 하세요.']
 ];
 const box=document.createElement('aside');
 box.id='leaf-trial';box.hidden=true;
 box.innerHTML='<header><div><small>환영의 수련장　·　Lv.16 체험</small><strong></strong></div><nav></nav><button data-act="back">복귀　Esc</button></header><section></section><footer><div></div><button data-act="reset">자리로　R</button><button data-act="finish">직업 비교　Enter</button></footer>';
 document.body.append(box);
 const title=box.querySelector('strong'),info=box.querySelector('section'),bar=box.querySelector('footer div'),tabs=box.querySelector('nav');
 tabs.innerHTML=choices.map(([id],i)=>'<button data-act="'+i+'"><kbd>'+(i+1)+'</kbd>'+JOBS[id].name+'</button>').join('');
 let speaking=false,saved=null,index=0,skills=[];
 // A comparison never changes the saved hero. Only the instructor can grant a job.
 const styles=['근접 · 넓은 베기','원거리 · 폭발','원거리 · 관통','근접 · 연속 타격'];
 const sheet=document.createElement('dialog');
 sheet.id='leaf-paths';sheet.setAttribute('aria-labelledby','leaf-path-title');
 document.body.append(sheet);
 function part(tag,text,parent=sheet){
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
 }
 function button(parent,text,fn){
  const b=part('button',text,parent);b.type='button';b.onclick=()=>{if(sheet.open)fn()};return b;
 }
 function heading(label,caption){
  clearHeldInputs();sheet.replaceChildren();
  part('small',label);part('h2',caption).id='leaf-path-title';
 }
 function traits(id){
  const hero={job:id};
  return '치명타 확률 '+StoryLedger.critChance(hero)+'% · 추가 피해 '+StoryLedger.critDamage(hero)+'%';
 }
 function dismiss(){
  if(!sheet.open)return;
  if(typeof MentorRooms!=='undefined'){MentorRooms.setCandle(-1);MentorRooms.drill?.(null,[]);MentorRooms.tracks?.(null,0)}
  window.BranAudio?.talk(false);
  sheet.close();clearHeldInputs();
  if(saved||speaking){speaking=false;Story.paused=false;$('world').focus({preventScroll:true})}
 }
 function choosePath(paths,confirm){
  if(saved||sheet.open||Story.paused||menuOpen||!started||p.job||window.leafLoading)return;
  heading('바람결 마을　/　레온','어떤 직업으로 전직하고 싶니?');
  part('p','원하는 직업을 고르면 해당 마을행 승선권을 받을 수 있습니다. 전직은 마을에서 진행됩니다.');
  const grid=part('div','');grid.className='job-portal-cards lp-destinations';
  const gender=custom.gender==='female'?'female':'male';
  for(const [id] of choices){
   const path=paths[id];
   // Reuse the first-job artwork without inheriting the portal's travel action.
   const card=button(grid,'',()=>{dismiss();confirm(id)});
   card.className='character-card';
   const portrait=part('img','',card);
   portrait.width=540;portrait.height=810;portrait.alt='';
   portrait.onerror=()=>{portrait.hidden=true};
   portrait.src='assets/job-cards/'+id+'-'+gender+'.webp';
   const caption=part('span',path.name,card);
   part('small',path.town+'행',caption);
   part('em',path.style,card);
  }
  const back=button(part('footer',''),'조금 더 생각할게요',dismiss);
  speaking=true;Story.paused=true;sheet.showModal();back.focus();
 }
 function retry(i){dismiss();choose(i)}
 function compare(){
  if(!saved||sheet.open)return;
  heading('환영의 수련장　/　체험 기록','어떤 전투가 잘 맞았나요?');
  part('p',saved.hall?'직업마다 수련 상대를 한 번씩 맞혀 보세요. 전당 오른쪽 출구는 바람결 마을로 이어집니다.':'카드를 누르면 다시 연습할 수 있어요. 실제 전직은 10레벨에 교관과 대화한 뒤 결정해요.');
  const grid=part('div','');grid.className='lp-grid';
  choices.forEach(([id,weapon],i)=>{
   const card=button(grid,'',()=>retry(i));
   card.setAttribute('aria-pressed',String(i===index));
   part('strong',(i+1)+'　'+JOBS[id].name,card);
   part('b',styles[i],card);
   part('span',JOB_ITEMS[id][weapon].name,card);
   part('span',traits(id),card);
   part('small',saved.hits[i]?'누적 적중 '+saved.hits[i]+'회':saved.visited.has(i)?'체험 완료':'아직 적중 없음',card);
  });
  const row=part('footer','');
  button(row,'연습 계속　Esc',dismiss);
  const finish=button(row,saved.hall?'체험을 마치고 석상으로':'모험가로 돌아가 수련 마치기',()=>{dismiss();exit(true)});
  if(!saved.hall&&saved.hero.story?.chapter&&!saved.visited.size){
   finish.disabled=true;finish.textContent='허수아비를 한 번 이상 맞혀 보세요';
  }
  sheet.showModal();Story.paused=true;finish.focus();
 }
 function drawPaths(){
  if(saved)return;
  const map=MAPS[p.map],key=keyName(bindings.talk)||'대화';
  if(map.pathHall){
   const trial=window.LeafChapter?.current?.();
   const tried=trial?.id===window.LeafWindhaven?.trialId?trial?.objectives:null;
   SkyTrial.hallStones.forEach((x,i)=>{
    const near=!p.job&&Math.abs(p.x-x)<=122&&Math.abs(p.y-GROUND)<20;
    const label=(tried?.[i]?.count?'✓ ':'')+JOBS[choices[i][0]].name+(near?' · '+key+' 체험':'');
    const w=near?206:108;
    round(ctx,x-w/2,205,w,34,12,near?'#28583cfa':'#18233ee6');
    text(ctx,label,x,228,17,near?'#ffdf81':'#fff5d8');
   });
  }else if(map.leonX){
   const x=map.leonX;
   StoryActors.sprite('레온',x,p.x<x?-1:1);
   Story.npcName?.(ctx,'레온',x,GROUND-154);
  }
 }
 function welcome(){
  if(!started||!p)return;
  const map=MAPS[p.map];
  if(map?.leonX&&map.greet&&!window.leafLoading&&!menuOpen&&!Story.paused&&!sheet.open){
   map.greet=false;
   if(Math.abs(p.x-map.leonX)<=155)interact();
  }
 }
 function interact(clickX=p.x,travelOnly=false){
  if(!started||saved||sheet.open||Story.paused||menuOpen||window.leafLoading||Math.abs(p.y-GROUND)>=20)return;
  const map=MAPS[p.map];
  if(map.pathHall){
   if(p.job)return msg('오른쪽 출구 너머에서 레온이 기다리고 있어요.');
   const i=SkyTrial.hallStones.findIndex(x=>Math.abs(x-p.x)<=122&&Math.abs(x-clickX)<=122);
   if(i<0)return msg('체험하고 싶은 직업의 석상 가까이 가세요.');
   return open(i);
  }
  if(!map.leonX||Math.abs(map.leonX-p.x)>155||Math.abs(map.leonX-clickX)>155||p.level<10)return;
  map.greet=false;
  if(typeof LeafChapter!=='undefined'&&LeafChapter.on()&&LeafChapter.current().status==='ready')return LeafChapter.talk('leon');
  if(!travelOnly&&chapterTalk(true))return true;
  const hero=p,slot=activeCharacterSlot;
  const valid=()=>hero===p&&slot===activeCharacterSlot&&map===MAPS[p.map]&&p.level>=10&&Math.abs(map.leonX-p.x)<=155;
  const town=window.LeafRoads?.resumeTown?.();
  heading('약속의 전망대　/　레온',town!=null?MAPS[town].name+'에 다시 가겠느냐?':p.job?'다시 스승을 만나러 왔느냐?':'기다리고 있었다. 어느 길을 골랐느냐?');
  part('div','').className='lp-leon';
  part('p',town!=null?'네가 머물던 마을로 안내해 주마.':p.job?'네 스승에게 데려다주마.':'내가 그 길의 스승에게 데려다주마. 이야기를 듣고 나서 마음을 정해도 늦지 않아.');
  const grid=part('div','');grid.className='lp-grid';
  function guide(id){
   dismiss();
   if(!valid()||menuOpen||p.job&&p.job!==id)return;
   if(town!=null){loadMap(town);hud();return}
   menuOpen='leon';
   try{enterJobRoute(id)}finally{if(menuOpen==='leon')menuOpen=null}
  }
  for(const [i,[id]] of choices.entries()){
   if(p.job&&p.job!==id)continue;
   const b=button(grid,'',()=>guide(id));
   part('strong',JOBS[id].name,b);part('b',styles[i],b);
   part('span',MENTORS[id].name+' · '+MAPS[town??ROUTES[id]].name,b);
  }
  const row=part('footer','');
  if(ROUTES.water!=null&&(!p.job||p.job==='water'))button(row,'벚꽃길 안내',()=>guide('water'));
  button(row,'전당으로 돌아가기',()=>{dismiss();if(valid()&&!window.LeafChapter?.cross('ridge','hall'))loadMap(JOB_GATE,true)});
  const stay=button(row,'잠시만요',dismiss);
  speaking=true;Story.paused=true;sheet.showModal();stay.focus();
 }
 // The first field keeps its original acceptance, kill count and payment records.
 const lessons={
  warrior:['두 번째 칼끝','목검 훈련인형이 한 번 베고 나면 다시 일어서지? 첫 칼에 힘을 다 쓰지 말고, 돌아오는 칼끝까지 봐라.',
   '인형 가까이에서 두 번 연속 베기','두 번째 칼끝이 처음보다 훨씬 가볍구나. 이제 손에 힘을 빼는 법을 알겠지?'],
  mage:['길 잃은 불빛','광장의 마력등에서 불꽃들이 빠져나왔어요. 더 멀리 흩어지기 전에 가까운 불꽃부터 잠재워 주실래요?',
   '불꽃 쪽을 보고 마력탄 날리기','저기 봐요. 꺼졌던 등불이 하나씩 켜지고 있어요. 오늘 밤은 다들 무사히 집을 찾겠네요.'],
  archer:['고사리 사이로','고사리 잎이 흔들리면 곧장 가시 토끼가 튀어나와. 거리를 벌리고 두 발을 잇달아 쏴 봐.',
   '거리를 벌리고 화살 두 발 쏘기','첫 화살이 빗나가도 두 번째는 놓치지 않는군. 이제 이 길을 혼자 걸어도 되겠어.'],
  fighter:['발끝에서 시작하는 주먹','돌주먹 오소리의 앞발만 보고 있으면 늦는다. 한 발 먼저 파고들어 주먹을 이어 봐라.',
   '오소리 곁으로 파고들어 연타하기','발을 딛는 소리와 주먹 소리가 하나가 됐구나. 그 박자를 잊지 마라.']
 };
 function firstTask(){
  if(window.LeafRoads?.firstTown?.()!=null)return;
  if(!started||!p||saved||typeof LeafChapter!=='undefined'&&LeafChapter.on()||p.secondJob||!lessons[p.job]||!Story.finished()||typeof ROUTE_FIELDS==='undefined')return;
  const index=ROUTE_FIELDS[p.job]?.[0],field=MAPS[index],room=p.map===ROUTES[p.job];
  if(!field||(!room&&p.map!==index)||p.rewards?.[index])return;
  const [title,offer,tip,report]=lessons[p.job],skill=JOBS[p.job].skills[0],name=JOB_SKILLS[skill].name;
  const npc=field.scenery?.name||'훈련관',accepted=!!p.questAccepted?.[index],count=Math.min(field.goal,p.mapKills?.[index]||0);
  const ready=accepted&&count>=field.goal;
  const key=id=>keyName(Object.values(bindings).find(code=>code&&controlOnKey(code)===id))||'';
  const menu=(id,label)=>[key(id),label].filter(Boolean).join(' ');
  let prompt='',panel='';
  if(!ready){
   if(!equippedWeapon()){
    panel='inventory';prompt=menu(panel,'인벤토리')+' → 장비 → 직업 무기 더블 클릭';
   }else if(!p.jobSkills?.[skill]&&jobPoints()>0){
    panel='skills';prompt=menu(panel,'스킬')+' → '+name+' → 1 SP 투자';
   }else if(p.jobSkills?.[skill]){
    const hotkey=key(keyboardControl(skill));
    if(hotkey)prompt=hotkey+' · '+name+' · '+tip;
    else {panel='skills';prompt=menu(panel,'스킬')+' → '+name+' → 단축키 배치'}
   }else prompt='다음 직업 SP로 '+name+' 배우기';
  }
  const destination=room?menu('dropThrough','오른쪽 출구')+' · '+field.name:
   !accepted||ready?menu('talk',npc+' · 대화'):field.mob+' '+field.goal+'마리 처치';
  return {index,room,field,title,offer,report,npc,accepted,ready,count,prompt,panel,destination};
 }
 function chapterTalk(leon=false,field=false){
  const chapter=window.LeafJobChapters?.active();
  const nearby=()=>field?LeafRoads.ready():leon?chapter?.atLeon()&&Math.abs(p.x-MAPS[p.map].leonX)<=155:
   chapter?.atMentor()&&nearbyMentor()===p.job;
  if(!nearby()||Math.abs(p.y-GROUND)>=20)return false;
  if(sheet.open||menuOpen||Story.paused||saved)return true;
  const q=chapter.current(),hero=p,slot=activeCharacterSlot;
  const sequence=q.trail||q.drill;
  const repeatable=field&&!sequence&&!q.decision&&!q.question&&q.level<30;
  const speaker=repeatable&&q.lines[0]?.[0];
  const seen=speaker&&speaker!=='모험가'?((hero.helpSeen??={}).npcs??={}):null;
  let choice,knocked=false;
  const valid=()=>hero===p&&slot===activeCharacterSlot&&nearby()&&chapter.current()?.id===q.id;
  function page(i,feedback=''){
   const [who,line]=q.lines[i],last=i===q.lines.length-1;
   heading('제2장　·　'+chapter.title+'　 '+(i+1)+' / '+q.lines.length,q.title);
   if(q.decision&&i===q.decision.page+1&&choice!=null)part('p',q.decision.options[choice].reply);
   const face=document.createElement('div');
   if(typeof StoryDialogue!=='undefined'&&StoryDialogue.paintSpeaker?.(face,who,line,q.lines[i][2])){
    face.className='lp-expression';face.setAttribute('aria-hidden','true');sheet.append(face);
   }else window.LeafRoads?.portrait?.(sheet,who,chapter.key);
   part('strong',who);part('p',line);
   if(q.id==='stillwater:01'&&typeof MentorRooms!=='undefined')MentorRooms.lesson(sheet,i);
   if(sequence?.page===i){
    if(!choice||choice.length===sequence.order.length)choice=[];
    const box=part('div','');box.className='lp-details';
    part('strong',(q.drill?'발놀림　':'추적 기록　')+choice.length+' / '+sequence.order.length,box);
    const history=choice.map(n=>sequence.labels[n]).join(' → ');
    if(q.drill){
     if(history)part('span',history,box);
     part('strong',sequence.cues[choice.length],box);
    }else part('span',history||'가장 오래된 흔적을 골라 보세요.',box);
   }
   if(q.id==='pinewatch:01'&&typeof MentorRooms!=='undefined'){
    MentorRooms.tracks(i<=sequence.page?sheet:null,choice?.length||0);
   }
   if(q.id==='emberstep:01'&&typeof MentorRooms!=='undefined')MentorRooms.drill(i===sequence.page?sheet:null,choice||[]);
   if(q.id==='stonewind:01'&&i===3&&!knocked){
    knocked=true;window.BranAudio?.strike();
   }
   if(feedback)part('p',feedback);
   const row=part('footer','');
   button(row,'나중에',dismiss);
   if(leon&&!i)button(row,window.LeafRoads?.firstTown?.()!=null?'직업 마을로 이동':'교관에게 이동',()=>{dismiss();if(valid())interact(p.x,true)});
   if(i)button(row,'이전',()=>page(i-1));
   if(sequence?.page===i){
    for(const [n,label] of sequence.labels.entries()){
     if(q.trail&&choice.includes(n))continue;
     button(row,label,()=>{
      if(!valid())return dismiss();
      if(n!==sequence.order[choice.length])return page(i,sequence.hints[choice.length]);
      choice.push(n);
      page(choice.length===sequence.order.length?i+1:i);
     });
    }
    sheet.setAttribute('tabindex','-1');sheet.focus();return;
   }
   if(q.decision?.page===i){
    for(const [n,option] of q.decision.options.entries())button(row,option.label,()=>{
     if(!valid())return dismiss();
     choice=n;page(i+1);
    });
    sheet.setAttribute('tabindex','-1');sheet.focus();return;
   }
   if(q.question?.page===i){
    for(const [n,[answer,hint]] of q.question.options.entries())button(row,answer,()=>{
     if(!valid())return dismiss();
     if(hint)page(i,hint);else{choice=n;page(i+1)}
    });
    // Require an explicit choice instead of carrying Enter over from the previous page.
    sheet.setAttribute('tabindex','-1');sheet.focus();return;
   }
   const next=button(row,last?'대화 마치기':'다음',()=>{
    if(!valid())return dismiss();
    if(!last)return page(i+1);
    dismiss();
    if(seen)seen[speaker]=true;
    if(chapter.finish(slot,q.id,choice)){
     if(field&&q.target==='leon'&&q.level===30&&window.LeafFinale?.open())return;
     const intro=field&&p.map===window.LeafRoads?.firstTown?.()&&q.level===10&&q.reward.potions;
     msg(q.title+(intro?' · 경험치 +'+q.reward.xp+' · 물약 '+intro+'개':' · 대화 완료'));
    }
   });
   if(!sheet.open){speaking=true;Story.paused=true;sheet.showModal()}
   next.focus();
  }
  if(seen&&Object.hasOwn(seen,speaker)&&valid()){
   chapter.finish(slot,q.id);return true;
  }
  if(!leon&&!field)window.BranAudio?.talk(true);
  page(0);return true;
 }
 function firstBoard(){
  const chapter=window.LeafJobChapters?.active();
  if(chapter?.atMentor()||chapter?.atLeon()){
   const q=chapter.current(),board=$('questPanel');
   board.hidden=false;
   if(board.dataset.ready!==q.id){board.dataset.ready=q.id;board.open=true}
   $('questTitle').textContent=q.title;$('count').textContent='제2장 · '+JOBS[p.job].name;
   $('questText').textContent=q.label+' · '+Story.control('talk');
   $('questProgress').max=1;$('questProgress').value=0;return true;
  }
  const task=firstTask();if(!task)return false;
  const {room,title,field,accepted,ready,count,prompt,panel,destination}=task;
  const board=$('questPanel'),state='lesson-'+(room?'room':ready?'report':accepted?'hunt':'offer')+panel;
  board.hidden=false;
  if(board.dataset.ready!==state){board.dataset.ready=state;board.open=true}
  $('questTitle').textContent=title;
  $('count').textContent=room?'수련 준비':ready?'보고':accepted?count+' / '+field.goal:'수락 가능';
  $('questText').textContent=[prompt,destination].filter(Boolean).join('\n');
  $('questProgress').max=field.goal;$('questProgress').value=accepted?count:0;
  return true;
 }
 function firstTalk(){
  const task=firstTask();
  if(!task||task.room)return false;
  if(Story.paused||sheet.open||window.leafLoading)return true;
  const {title,npc,field,index,accepted,ready,offer,report,prompt,panel}=task;
  const hero=p,slot=activeCharacterSlot;
  const valid=()=>started&&p===hero&&slot===activeCharacterSlot&&!menuOpen&&!window.leafLoading&&
   p.map===index&&Math.abs(p.x-350)<=150&&firstTask()?.index===index;
  if(!valid())return true;
  heading(npc+'　/　'+field.name,title);
  part('p',ready?report:offer);
  const box=part('div','');box.className='lp-details';
  part('strong',field.mob+' 처치　'+task.count+' / '+field.goal,box);
  if(prompt)part('span',prompt,box);
  part('span','보상　경험치 '+field.reward+' · 물약 5개',box);
  const row=part('footer','');
  const cancel=button(row,accepted?'닫기':'나중에',dismiss);
  if(panel)button(row,panel==='skills'?'스킬창 열기':'인벤토리 열기',()=>{
   dismiss();if(!valid())return;
   if(panel==='skills')skillTab='job';else inventoryTab='장비';
   openMenu(panel);
  });
  if(!accepted||ready)button(row,ready?'보상 받기':'수락',()=>{
   dismiss();if(!valid())return;
   if(ready){
    if(!claimFieldQuest())return;
    msg(title+' 완료 · 경험치 +'+field.reward+' · 물약 5개');hud();
   }
   else{
    if(p.questAccepted[index])return;
    beginFieldQuest();msg(title+' · 수락했어요.');
   }
  });
  save();hud();speaking=true;Story.paused=true;sheet.showModal();cancel.focus();
  return true;
 }
 const commitJob=advanceJob;
 function eligible(id){
  return started&&!p.job&&p.level>=10&&menuOpen==='mentor'&&selectedJob===id&&
   nearbyMentor()===id&&Story.finished()&&MAPS[p.map]?.room&&ROUTES[id]===p.map;
 }
 advanceJob=function(id){
  if(!choices.some(([name])=>id===name)||!p?.story||!Story.finished())return commitJob(id);
  if(sheet.open||!eligible(id))return false;
  const hero=p,slot=activeCharacterSlot,job=JOBS[id],first=JOB_SKILLS[job.skills[0]];
  const valid=()=>p===hero&&slot===activeCharacterSlot&&eligible(id);
  heading('1차 전직　/　'+MENTORS[id].name,job.name+' 전직을 확정할까요?');
  part('p',job.description);
  const details=part('div','');details.className='lp-details';
  part('strong',traits(id),details);
  part('span','지급 장비　'+[...Object.values(JOB_ITEMS[id]).map(item=>item.name),job.armor].join(' · '),details);
  part('span','직업 SP '+(1+Math.max(0,Math.min(30,p.level)-10))+'　·　첫 스킬 '+first.name+' 습득 가능',details);
  part('p','확정 후에는 다른 직업을 선택할 수 없어요. 모험가 장비 효과는 사라지고 도감 효과는 유지돼요.');
  const row=part('footer','');
  const cancel=button(row,'더 생각하기',dismiss);
  button(row,'레온에게 돌아가기',()=>{
   dismiss();if(!valid())return;
   closeMenu();if(!window.LeafChapter?.cross('mentor_'+id,'ridge'))loadMap(Story.ids.ridge);hud();
  });
  button(row,job.name+' 전직 확정',()=>{
   dismiss();if(!valid()||!commitJob(id))return;
   if(window.LeafRoads?.beginJob?.()){
    advancementStarted=performance.now();
    return msg(job.name+' 전직 완료 · '+MAPS[p.map].name);
   }
   if(typeof LeafChapter!=='undefined'&&LeafChapter.on())LeafChapter.record('job','first');
   msg(job.name+' 전직 완료 · '+(typeof LeafChapter!=='undefined'&&LeafChapter.on()?'레온에게 보고하기':firstTask()?.prompt||first.name+' 배우기'));
  });
  sheet.showModal();cancel.focus();return false;
 };
 sheet.oncancel=e=>{e.preventDefault();dismiss()};
 function active(){return !!saved}
 function open(initial=0){
  const hall=!!MAPS[p.map]?.pathHall;
  if(saved||p.job||!started||Story.paused||menuOpen||!choices[initial])return;
  if(hall){
   if(p.level<10||Math.abs(p.x-SkyTrial.hallStones[initial])>122||Math.abs(p.y-GROUND)>=20)return;
  }else if(!Story.match()||p.story?.id!=='try'||p.story.status!=='ready')return;
  save();clearHeldInputs();
  const quest=hall&&window.LeafChapter?.current?.();
  const tested=quest&&quest.id===window.LeafWindhaven?.trialId?quest.objectives.flatMap((o,i)=>o.count?[i]:[]):[];
  saved={hall,hero:p,slot:activeCharacterSlot,mobs,platforms,projectiles,floats,action,cam,jobEvents,jobFX,jobCooldowns,cool,skillCool,rockCool,jumpCool,jumpFX,immune,attack,diagonalJumpDirection,fighterHighJump,skillTab,visited:new Set(tested),hits:[0,0,0,0]};
  activeCharacterSlot=null;
  document.body.classList.add('trying-job');box.hidden=false;
  try{choose(initial)}catch(e){exit(false);throw e}
 }
 function choose(i){
  clearHeldInputs();index=i;
  const [id,weapon,tip]=choices[i];
  p=structuredClone(saved.hero);p.level=16;p.xp=0;
  setFirstJob(id);p.equipment={weapon,armor:true};
  skills=[JOBS[id].skills[0],JOBS[id].skills[2]];
  for(const k of skills)p.jobSkills[k]=1;
  p.hp=maxHP();p.mp=maxMP();p.dir=1;p.x=510;p.y=GROUND;p.vx=p.vy=0;
  action=null;jobCooldowns={};jobFX=[];jobEvents=[];floats=[];projectiles=[];platforms=[];
  immune=cool=skillCool=jumpCool=jumpFX=rockCool=attack=diagonalJumpDirection=0;
  fighterHighJump=false;cam=cameraForPlayer();
  const gap=id==='mage'||id==='archer'?330:83;
  mobs=[0,1,2].map(n=>Object.assign(spawn(p.x+gap+n*119),{trialTarget:true,hp:1000000,maxHP:1000000,touch:0,xp:0}));
  prepareChangedPlayerArt();
  title.textContent=JOBS[id].name+'  ·  '+JOB_ITEMS[id][weapon].name;
  info.textContent=tip+'　← → 이동　↑ 점프';
  bar.innerHTML='<button data-act="basic"><kbd>X</kbd>기본 공격</button>'+skills.map((k,n)=>'<button data-act="skill'+n+'"><img alt="" src="'+jobSkillIcon(k)+'"><kbd>'+['A','S'][n]+'</kbd>'+JOB_SKILLS[k].name+'<em></em></button>').join('')+'<output></output>';
  refresh();hud()
 }
 function refresh(){
  for(const [i,b] of [...tabs.children].entries()){
   b.setAttribute('aria-pressed',String(i===index));
   b.classList.toggle('tested',saved.visited.has(i))
  }
  bar.querySelector('output').textContent='적중 '+saved.hits[index]+'회　·　체험 '+saved.visited.size+'/4';
 }
 function frame(){
  if(!saved)return;
  p.mp=maxMP();
  for(let i=0;i<2;i++){
   const wait=jobCooldowns[skills[i]]||0;
   const e=bar.children[i+1].querySelector('em'),value=wait>0?wait.toFixed(1):'';
   if(e.textContent!==value)e.textContent=value;
  }
 }
 function contact(){
  if(!saved)return;
  saved.hits[index]++;saved.visited.add(index);refresh()
 }
 function exit(finish){
  if(!saved)return;
  const original=saved;saved=null;
  clearHeldInputs();
  ({hero:p,slot:activeCharacterSlot,mobs,platforms,projectiles,floats,action,cam,jobEvents,jobFX,jobCooldowns,cool,skillCool,rockCool,jumpCool,jumpFX,immune,attack,diagonalJumpDirection,fighterHighJump,skillTab}=original);
  box.hidden=true;document.body.classList.remove('trying-job');
  if(original.hall&&window.LeafChapter?.current?.()?.id===window.LeafWindhaven?.trialId&&window.LeafWindhaven?.trialId){
   // Commit only after restoring the real character and its save slot.
   for(const i of original.visited)if(original.hits[i])LeafChapter.record('trial',choices[i][0]);
  }
  if(!original.hall&&finish&&Story.match()&&p.story.id==='try'&&p.story.status==='ready'){
   if(typeof LeafChapter!=='undefined'&&LeafChapter.on()&&original.visited.size)LeafChapter.record('trial','finish');
   else {Story.accept(true);Story.complete()}
  }
  refreshMenus();hud();$('world').focus({preventScroll:true});
  if(original.hall)msg(original.visited.size===4?'네 직업 체험 완료 · 오른쪽 출구로 나가 바람결 마을의 레온을 만나세요.':'직업 체험 '+original.visited.size+'/4 · 각 직업으로 수련 상대를 맞혀 보세요.');else if(!finish)msg('모험가로 돌아왔어요. 레온에게 다시 말을 걸면 체험할 수 있어요.')
 }
 function run(key){
  if(!saved)return;
  if(sheet.open)return;
  if(key==='finish')return compare();
  if(key==='back')return exit(false);
  if(key==='reset')return choose(index);
  if(/^[0-3]$/.test(key))return choose(Number(key));
  if(key==='jump')jump();
  if(key==='basic')hit();
  if(key==='skill0'||key==='skill1')castJobSkill(skills[Number(key.slice(-1))]);
 }
 box.onclick=e=>{const b=e.target.closest('[data-act]');if(b){run(b.dataset.act);b.blur()}};
 const controls={KeyX:'basic',KeyA:'skill0',KeyS:'skill1',KeyR:'reset',ArrowUp:'jump',Escape:'back',Enter:'finish',NumpadEnter:'finish',Digit1:'0',Digit2:'1',Digit3:'2',Digit4:'3'};
 function input(e){
  if(sheet.open){
   if(e.code==='F11')return;
   e.stopImmediatePropagation();
   if(e.type!=='keydown')return;
   if(e.repeat){e.preventDefault();return}
   if(e.code==='Escape'){e.preventDefault();dismiss();return}
   if(saved&&/^Digit[1-4]$/.test(e.code)){e.preventDefault();retry(Number(e.code.slice(-1))-1)}
   return;
  }
  if(!saved||e.code==='F11'||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  const dir=e.code==='ArrowRight'?'right':e.code==='ArrowLeft'?'left':null;
  if(dir)keys[e.type==='keydown'?'add':'delete'](bindings[dir]);
  else if(e.type==='keydown'&&!e.repeat)run(controls[e.code]);
 }
 window.addEventListener('keydown',input,true);window.addEventListener('keyup',input,true);
 window.addEventListener('blur',()=>{if(saved)clearHeldInputs()});
 function mentorSpeaking(){return sheet.open}
 return {choosePath,mentorSpeaking,firstLesson:job=>lessons[job]?.slice(),open,active,frame,contact,chapterTalk,firstBoard,firstTalk,drawPaths,interact,welcome}
})();

