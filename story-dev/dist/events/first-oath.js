'use strict';
// The adventurer keeps the voyage identity until the last conversation.
// Stages are per-slot and irreversible only after a completed interaction.
window.LeafFirstOath=(()=>{
 const hero='모험가';
 const scenes={
  mage:{
   title:'물에 번진 내 이름',weapon:'staff',
   shore:[
    '승선 명부를 잠깐 보렴. 네가 배에 오르면서 쓴 이름이 이게 다니?',
    '아뇨. 분명히 끝까지 썼는데… 마지막 글자가 물속에 떠 있어요.',
    '손으로 건지지 마. 물결에 닿으면 남은 획도 풀려 버려.',
    '고향에서는 아침마다 누가 제 이름을 불러 줬어요. 이젠 그 목소리도 잘 기억이 안 나는데…',
    '그럼 한 글자도 놓치지 말자. 왼쪽으로 들어가서 시계탑 앞의 기록사 이나에게 이 종이를 보여 주렴.'
   ],
   square:[
    '이 종이, 어디서 났어요? 아침에 말려 둔 장부랑 똑같이 젖었네.',
    '세라 선생님이 보내셨어요. 글자를 다시 써 넣으면 안 될까요?',
    '여기, 덧쓴 자리 좀 봐요. 새 잉크까지 밑으로 빨려 들어가죠?',
    '잠깐만요. 종이는 가만있는데 그림자만 흔들려요.',
    '그걸 봤어요? 그럼 아직 찾을 수 있어요. 광장 오른쪽, 선착장 바로 앞에 세라의 서재로 통하는 문이 있어요.'
   ],
   school:[
    '이나가 이 종이에 글자를 덧써 보였겠지. 무엇이 움직이던가?',
    '그림자요. 마치 밑에서 누가 종이를 잡아당기는 것처럼요.',
    '그래. 내 지팡이를 빌려주마. 물 위에 흩어진 두 획을 양쪽에서 한 번씩 건져 보렴.',
    '흩어지면 어떡하죠?',
    '네 이름을 불러 주던 목소리 하나만 떠올려 봐. 물이 잠잠해지면 거울 한가운데서 비춰 보고, 오른쪽 이름표에 옮기는 거야.'
   ],
   oath:[
    '마지막 획이 돌아왔구나. 무슨 소리가 들렸니?',
    '아침밥 식는다고… 얼른 일어나래요. 그렇게 흔한 말이었는데.',
    '기억은 참 별나지. 빈 종이 한 장에 식탁 하나가 다 들어가는 걸 보면.',
    '이나 씨 장부에도 이렇게 기다리는 사람이 있겠죠. 저한테 그 이름들을 찾는 법을 가르쳐 주세요.',
    '그럼 그 지팡이는 네가 맡아라. 아르카나의 마법사로서 처음 할 일은, 이나가 차마 넘기지 못한 그다음 장을 함께 보는 거야.'
   ]
  },
  archer:{
   title:'세 번 울고 멎은 새',weapon:'shortbow',
   shore:[
    '밧줄도 채 풀기 전에 숲부터 보네. 뭘 들었어?',
    '새가 세 번 울었어요. 마지막 소리만 숨이 찬 것 같았는데… 또 들리네요.',
    '저건 우리 정찰병들이 길을 잃었을 때 내는 소리야.',
    '그럼 빨리 들어가 봐야죠!',
    '잠깐. 네 발소리에 다음 신호가 묻혀. 왼쪽 문 안에 사슴뿔이 걸린 집이 있어. 초소장 자작한테 누가 나갔는지 물어봐.'
   ],
   square:[
    '세 번? 이상하군. 오늘 순찰조는 해 뜨기 전에 다 들어왔는데.',
    '마지막 소리가 좀 짧았어요. 이렇게요. 휘, 휘, 휙.',
    '…그 버릇까지 같단 말이야? 여기, 이 갈대피리 두 개를 가져가게.',
    '소리를 따라가야 하는 거 아닌가요?',
    '먼저 들었다는 걸 알려야지. 광장 오른쪽 리안의 관측대에 서면 골짜기 끝까지 답신이 닿을 걸세.'
   ],
   school:[
    '발걸음이 벌써 조용해졌네. 자작이 피리를 줬구나.',
    '두 개가 길이가 달라요. 어느 쪽을 불죠?',
    '긴 쪽 먼저. 그리고 짧은 쪽. 두 번이면 이쪽 길이 안전하다는 뜻이야.',
    '그런데 소리가 너무 가까워요. 나무 뒤에서 우리를 보고 있는 것 같아요.',
    '그러니 활부터 당기면 안 돼. 먼저 오른쪽 새 곁에서 세 번을 다 들어 봐. 그다음 긴 피리, 짧은 피리 순서야.'
   ],
   oath:[
    '메아리가 멎었어. 저기, 나뭇가지 사이로 뭐가 보여?',
    '나뭇잎이요. 한 장만 바람을 거슬러 가요. 검은 잎이에요.',
    '방금 내 활을 잡았다가 놓던데. 왜 쏘지 않았어?',
    '사람이 저 뒤에 있을 수도 있잖아요. 한 번 놓은 화살은 도로 잡을 수 없으니까요.',
    '좋아. 넌 이제 솔바람의 궁수야. 이 활을 가져가. 자작에게 우리가 들은 신호와 저 잎 이야기를 꼭 전해 줘.'
   ]
  },
  fighter:{
   title:'주먹을 펴는 법',weapon:'handWrap',
   shore:[
    '밧줄은 벌써 풀렸다. 너는 뭘 그리 세게 쥐고 있느냐?',
    '…아무것도요. 배에서 내릴 때부터 손이 안 펴져요.',
    '손바닥에 손톱이 깊이 박혔구나. 밤새 그랬느냐?',
    '그날도 놓쳤어요. 제가 조금만 더 세게 잡았으면…',
    '이쪽으로 와 보거라. 왼쪽 문 안 큰 북 옆에 도공 봄이가 있다. 혼자 짐을 나르려면 손 하나가 더 필요할 게다.'
   ],
   square:[
    '거기요, 이 항아리 밑을 좀 받쳐 줄래요? 아차, 손잡이는 잡지 마요!',
    '어, 벌써 금이 갔어요. 제가 너무 세게 잡았나 봐요.',
    '괜찮아요. 가마에서 나올 때부터 그랬는걸요. 이렇게 손을 펴고 밑에서 받치면 돼요.',
    '힘을 빼도… 안 떨어지네요.',
    '어머, 옆집 꼬마가 또 수련당에 올라갔네. 오른쪽에 있는 단의 수련당에 가거든 발판에서 내려오라고 좀 해 줘요.'
   ],
   school:[
    '조용히. 오른쪽 발판 끝에 아이가 보이느냐?',
    '봄이 씨가 찾던 아이예요. 발판이 자꾸 기울어요!',
    '뛰어들면 놀라서 먼저 뛰어내릴 게다. 아이가 네 손을 볼 수 있게 펴 보아라.',
    '손이 또 굳었어요. 자꾸 그날 생각이 나서…',
    '여기 네 발밑부터 보거라. 손가락을 하나씩 펴고, 한숨 들이쉬었다 내쉬어라. 그다음 아이를 왼쪽에서 받아 오른쪽 방석까지 데려다주렴.'
   ],
   oath:[
    '꼬마가 네 손을 잡고서도 웃더구나. 손바닥은 좀 어떠냐?',
    '손톱 자국이 아직 남았어요. 그런데 아까는 저도 모르게 손이 먼저 펴졌어요.',
    '그 손에 이 붕대를 감거라. 주먹을 쥘 때도, 누군가를 받을 때도 네 손목을 지켜 줄 게다.',
    '그날로 돌아갈 수는 없겠죠. 그래도 제 앞에 있는 사람은 놓치지 않을래요.',
    '그래. 오늘부터 너도 청운도의 격투가다. 봄이에게 아이가 무사하다고 전해 주고, 그 집 가마 이야기도 좀 들어 보거라.'
   ]
  }
 };

 // Old saves already have a class but no oath receipt. The book is an
 // independent transcription, never a call into the quest or its rewards.
 const chapters={
  mage:[
   ['아르카나 협곡 선착장','젖은 승선 명부에서 내 이름 한 글자가 물속으로 흘러내렸다.'],
   ['마법도시 아르카나','기록사 이나가 젖은 명부에 글자를 덧썼다. 종이는 그대로인데 그림자만 흔들렸다.'],
   ['세라의 서재','왼쪽과 오른쪽에 흩어진 두 획을 거두고 거울 한가운데에 비췄다.'],
   ['첫 맹세','이름표에 마지막 획이 닿자, 아침마다 듣던 그 목소리가 돌아왔다.']
  ],
  archer:[
   ['솔바람 숲 부두','숲에서 새가 세 번 울었다. 세 번째 울음만 유난히 짧았다.'],
   ['솔바람 초소','자작은 내 흉내를 듣더니 길이가 다른 피리 두 개를 내밀었다.'],
   ['리안의 관측대','둥지에서 세 번째 울음까지 듣고, 길게 한 번 짧게 한 번 답을 보냈다.'],
   ['첫 맹세','바람을 거슬러 가는 검은 잎을 보았다. 나는 활을 천천히 내렸다.']
  ],
  fighter:[
   ['청운도 선착장','밧줄을 놓고도 한참 동안 손이 펴지지 않았다.'],
   ['청운도','도공 봄이가 금이 간 항아리를 손바닥으로 받치는 법을 가르쳐 줬다.'],
   ['단의 수련당','손을 펴고 숨을 골랐다. 아이의 온기가 두 손에 고스란히 전해졌다.'],
   ['첫 맹세','아이를 방석에 내려놓았다. 단 사부님이 내 손목에 감을 붕대를 건넸다.']
  ]
 };
 function memory(owner){
  const job=owner?.job;
  if(typeof job!=='string'||!Object.hasOwn(scenes,job))return;
  const town=LeafJobChapters.paths[job][0],teacher=LeafJobChapters.teachers[job];
  return {job,title:scenes[job].title,pages:['shore','square','school','oath'].map((scene,n)=>{
   const [place,caption]=chapters[job][n],npc=n===1?LeafJobChapters.townSpeaker(town):teacher;
   const lines=scenes[job][scene].map((line,i)=>({speaker:i%2?hero:npc,line}));
   return {place,caption,lines};
  })};
 }
 const currentJob=()=>{
  if(typeof p==='undefined'||!p?.story?.journal||p.job||p.secondJob||!(p.level>=10))return;
  const job=p.story.journal.windhaven?.arrivedJob;
  return Object.hasOwn(scenes,job)?job:undefined;
 };
 function owns(id){
  const job=currentJob(),m=MAPS[Story.ids[id]];
  return !!job&&!!m&&m.storyId===id&&!!m.cityDistrict&&m.journey?.job===job&&m.journey.key===LeafJobChapters.paths[job][0];
 }
 function plan(){
  const job=currentJob();if(!job)return;
  const dock='landing_'+job,town=LeafJobChapters.paths[job][0],hall=town+'_hall';
  const place=MAPS[p.map]?.storyId;
  if(place!==dock&&!owns(place))return;
  const s=p.story.journal.firstOath;
  const stage=s?.job===job&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=6?s.stage:0;
  const teacher=LeafJobChapters.teachers[job],resident=LeafJobChapters.townSpeaker(town);
  const npc=stage===1?resident:teacher,map=stage===0?dock:stage===1?town:hall;
  const trial=stage>=3&&stage<=5;
  const point=trial?LeafOathTrials.step(job,stage-3):null;
  const x=point?.x??(stage===0?350:stage===1?1440:535);
  const label=point?.label??(stage===6?teacher+'에게 돌아가기':npc+' 만나기');
  const detail=point?.detail??[teacher+'에게 항구에서 본 일을 이야기하자.',
   '광장 한가운데의 '+resident+'에게 가자.','광장 오른쪽 선착장 옆 문으로 들어가 교관에게 말을 걸자.'][stage]??teacher+'에게 겪은 일을 이야기하고 첫 맹세를 하자.';
  return {id:'oath:'+job,job,title:scenes[job].title,stage,place,town,dock,hall,map,teacher,resident,npc,x,trial,label,detail};
 }
 // A return scroll pauses the local interactions, not the adventurer's oath.
 // This row is for the journal only. Mira still handles the voyage herself.
 function returnTrip(){
  const job=currentJob();if(!job)return;
  const here=MAPS[p.map]?.storyId;
  if(!['windhaven','leafHarbor'].includes(here))return;
  const {windhaven:w,firstOath:s}=p.story.journal;
  if(w.destinationJob!==job||w.farewellJob!==job||w.passageJob!==job||Story.ids.leafHarbor==null)return;
  const stage=s?.job===job&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=6?s.stage:0;
  const town=MAPS[Story.ids[LeafJobChapters.paths[job][0]]]?.name;
  const label=here==='windhaven'?'오른쪽 포탈로 항구 이동':'미라에게 다시 출항 요청';
  const detail='바람잎 항구의 미라에게 '+(town?town+'행 ':'')+'배를 부탁하자. 승선권은 다시 내지 않아도 된다.';
  return {id:'oath:'+job,title:scenes[job].title,map:'leafHarbor',npc:'미라',stage,label,detail};
 }
 function log(a){
  const map=Story.ids[a.map];
  return {id:a.id,level:10,type:'main',title:a.title,npc:a.npc,map,region:MAPS[map]?.name,description:a.detail,
   status:'active',objectives:[{kind:a.trial?'inspect':'talk',label:a.label,count:a.stage,total:7}],claimed:false,reward:null};
 }
 function doors(a){
  if(a.place===a.dock)return [{x:126,to:Story.ids[a.town],arrival:1600,dir:-1}];
  const out=LeafCapitalWards.gates(MAPS[p.map]);
  if(a.place===a.town)out.push({x:MAPS[p.map].width-150,to:Story.ids[a.dock],arrival:420,dir:1});
  return out;
 }
 function route(a,id){
  if(id===a.place)return;
  const all=doors(a);
  return all.find(d=>MAPS[d.to]?.storyId===id)||all.find(d=>MAPS[d.to]?.storyId===a.town);
 }
 function guidance(a){
  const d=route(a,a.map),b=!d&&a.trial?LeafOathTrials.guide(a.job,a.stage-3):null;
  const x=d?.x??b?.x??a.x,dx=x-p.x;
  const key=Math.abs(dx)<=(d?99:b?.radius??138)?(d?'dropThrough':'talk'):dx<0?'left':'right';
  const height=typeof SproutPortal==='undefined'?168:SproutPortal.height;
  return [key,d?MAPS[d.to].name+' 이동':b?.label??a.label,x,GROUND-(d?height+80:212),'',!!d];
 }
 function talk(a,play){
  const near=x=>Math.abs(p.x-x)<=150&&Math.abs(p.y-GROUND)<20;
  const desk=MAPS[p.map].cityDistrict==='market'&&Story.shopAt?.();
  if(desk){
   const target=MAPS[Story.ids[a.map]].name;
   msg(desk.name+' · 전직 후에 거래할 수 있어요. '+target+'에서 '+a.label);return true;
  }
  if(a.place!==a.map||!near(a.x)){
   if(a.place===a.town&&near(1440)||a.place===a.hall&&near(535)||a.place===a.dock&&near(350)){
    msg(a.detail);return true;
   }
   return false;
  }
  const journal=p.story.journal,job=a.job;
  function advance(){
   const now=plan();
   if(p.story?.journal!==journal||now?.job!==job||now.stage!==a.stage||now.place!==a.map)return;
   const promote=a.stage===6,hero=p;
   const remember=(obj,keys)=>keys.map(k=>[obj,k,Object.hasOwn(obj,k),obj[k]]);
   const before=remember(journal,['firstOath','firstSkillVersion']);
   if(promote)before.push(...remember(hero,['job','secondJob','jobSkills','equipment','gear','hp','mp']));
   let stored=false;
   try{
    journal.firstOath={job,stage:a.stage+1};
    if(promote){
     // Reading promoted HP or MP can transfer the adventurer's equipped items.
     const g=hero.gear;
     if(g?.equipped){
      hero.gear={...g,equipped:{...g.equipped}};
      if(g.firstEquipped)hero.gear.firstEquipped={...g.firstEquipped};
     }
     setFirstJob(job);hero.equipment.weapon=scenes[job].weapon;
     hero.hp=maxHP();hero.mp=maxMP();
    }
    stored=Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&!window.LeafFieldReaction?.active?.()&&save()===true;
   }catch{}
   if(!stored){
    for(const [obj,key,had,value] of before){if(had)obj[key]=value;else delete obj[key]}
    hud();msg('진행을 저장하지 못했어요. 저장 공간을 확인한 뒤 같은 곳에서 다시 시도하세요.');return;
   }
   if(promote){
    prepareChangedPlayerArt();advancementStarted=performance.now();
    window.LeafCityDrills?.enter(MAPS[p.map]);refreshMenus();
   }
   hud();
   if(promote)msg(JOBS[job].name+' 전직 완료 · 왼쪽 포탈로 나가 '+a.resident+' 만나기');
   else if(!a.trial)msg(plan()?.label||'');
  }
  if(a.trial){
   if(Math.abs(p.x-a.x)>94)msg(a.detail);
   else if(LeafOathTrials.touch(job,a.stage-3))advance();
   return true;
  }
  const scene=['shore','square','school',null,null,null,'oath'][a.stage];
  const lines=scenes[job][scene].map((line,i)=>[i%2?hero:a.npc,line,a.stage===6&&i===3?'serious':'neutral']);
  void play(lines,advance,a.x,speech=>{
   if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return [speech];
   const center=a.x+(p.x<a.x?-48:48);
   const start=[{type:'focus',x:center,y:GROUND-95,zoom:a.stage===6?1.16:1.09,ms:340},speech];
   if(a.stage===2){
    // Use the same physical objects as the next playable step.
    const subject={mage:935,archer:1260,fighter:1580}[job];
    start.push({type:'focus',x:subject,y:GROUND-90,zoom:1.18,ms:850},{type:'wait',ms:560});
   }
   return [...start,{type:'focus',x:center,y:360,zoom:1,ms:a.stage===2?630:290}];
  });
  return true;
 }
 function bounds(px,py){
  const a=plan();if(!a||a.place!==a.hall)return;
  // A completed station is still part of the scene until the player walks
  // back. Keep it clear of the keys, including the child on the cushion.
  const result=a.stage===6?LeafOathTrials.step(a.job,2):null;
  if(!a.trial&&(!result||Math.abs(result.x-p.x)>480))return;
  const x=px+(result?.x??a.x)-p.x,y=py+GROUND-p.y;
  return {x,y,left:x-135,right:x+135,top:y-202,bottom:y+4};
 }
 return Object.freeze({plan,returnTrip,owns,log,doors,route,guidance,talk,bounds,memory});
})();
