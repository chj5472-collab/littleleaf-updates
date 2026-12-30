'use strict';
// A rehearsal on the bridge. The encounter, patrol and boss records are
// read-only here. Only the six individual receipts issue experience.
window.LeafDusk=(()=>{
 const title='해가 지는 쪽';
 const pages=[
  ['한 발 늦은 그림자',
   '나 레온, 멈춰 봐요. 제 그림자만 한 걸음 더 걸었어요.|레 해가 어느 쪽에서 지는지 보렴. 발자국 옆에 붉은 점이 셋 보이니?|나 네. 제가 서 있던 자리랑 그 양옆이요.|레 이안의 잉크가 떨어질 자리란다. 점 사이로 한 발 비켜서 보자.',
   '나 제가 비킨 자리에 잉크가 떨어졌어요. 한 걸음이면 되네요.|레 그렇지. 마음이 급하면 그 틈을 그냥 지나쳐 버리거든.'],
  ['종이 울린 자리',
   '나 여기서도 종소리가 나요. 물안개 종나루에서 들었던 그 종이요.|레 발밑을 봐. 물결이 어떻게 오니?|나 양쪽에서요. 가운데 마른 돌이 하나 남았어요.',
   '나 나루에서 처음 종을 들었을 땐 귀를 막았어요. 이젠 한 번만 더 울렸으면 좋겠어요.|레 린도 그 소릴 들었겠다. 모처럼 일찍 퇴근했을 텐데.'],
  ['마주 걷는 나',
   '나 저 애, 제 신발 끈까지 똑같이 풀렸어요.|레 네가 한 발 옮기면 건너편 아이는 어느 쪽으로 가니?|나 저랑 반대로요. 저쪽 바닥에도 점이 찍혀요.',
   '레 그 애가 뭐라고 하던?|나 신발 끈이나 묶으래요. 하필 묶는 손도 저랑 반대라서, 둘이 한참 웃었어요.'],
  ['문틈의 저녁빛',
   '레 저 빛이 아까부터 발끝을 따라오는구나.|나 어릴 때 부엌 문 밑으로 저런 빛이 새어 나왔어요. 불을 끄고 기다려도 환해서 금방 들켰죠.|레 누가 누구를 기다렸는데?|나 제가요. 아주머니 생일에 몰래 구운 빵을 드리려고요.',
   '레 빵은 잘 구워졌니?|나 한쪽은 탔어요. 아주머니가 그쪽만 다 드시더니 다음 해엔 제 몫까지 태워 달라고 하셨어요.'],
  ['잎맥을 잇는 걸음',
   '나 불빛이 떠올라요. 저렇게 높이 올라가 버리면 어떡하죠?|레 발을 뗄 때 잎이 먼저 떠오르는구나. 땅에 붙은 자국을 밟고, 그다음 잎을 향해 뛰어 보렴.',
   '나 저기서 저를 부르는 것 같아요.|레 이안의 방에서도 공중에 뜬 잎을 따라가렴. 마지막엔 돌아서 새싹에 발을 디뎌야 해.'],
  ['저녁밥 먹을 시간',
   '나 레온, 제 그림자가 다리 끝까지 갔어요.|레 이제 해가 지는구나. 해가 지면 넌 뭘 하곤 했니?',
   '나 더 어릴 땐 집으로 뛰어갔어요. 저녁밥 먹으라고 부르시기 전에요.|레 이번에도 뛰어갈 테냐?|나+아뇨. 오늘은 같이 걸어갈래요. 레온도 배고프죠?|레+그래. 사실 다리 건너기 전부터 그랬다.']
 ];
 const replies={
  warrior:'나 칼데온에선 이맘때 카일하고 훈련장에 남았어요. 서로 먼저 배고프단 말을 안 하려고요.',
  mage:'나 아르카나에선 이맘때 도서관 창을 열었어요. 책장 넘기는 소리 사이로 저녁 종이 들리거든요.',
  archer:'나 솔바람 초소에선 이맘때 활을 내려놨어요. 마지막 한 마리가 둥지로 돌아가는 걸 보려고요.',
  fighter:'나 청운도에선 이맘때 마당을 쓸었어요. 빗질하는 박자에 맞춰 가마에서 불이 튀었죠.'
 };
 // Each turn is frozen until confirmation. The cells show the two flanks,
 // the reflected mark, the closing wall, or a low wave. + = airborne leaf.
 const boards=[
  [2,['3','4','5','4']],
  [1,['3','4','6','5']],
  [2,['1','3','4','6','5']],
  [7,['5','6','4','3','1']],
  [2,['3','5+','6','4+','3']],
  [1,['2','4+','5','7','6+','4']]
 ];
 const pattern=(i,k)=>i<5?i:[0,4,2,1,4,3][k];
 const anchor=(i,k)=>k?Number.parseInt(boards[i][1][k-1],10):boards[i][0];
 function cue(i,k){
  const origin=anchor(i,k),token=boards[i][1][k],x=parseInt(token,10),air=token.endsWith('+');
  const mode=pattern(i,k);
  const red=mode===0?[origin-2,origin,origin+2]:mode===1?[x-3,x-2,x+2,x+3]:
   mode===2?[origin,8-origin,4]:mode===3?[0,1,2,3,4,5,6,7,8]:air?[x-1,x,x+1]:[origin,origin+1];
  const danger=[...new Set(red.filter(u=>u>=0&&u<=8&&(air||u!==x)))];
  return {x,air,origin,mode,danger};
 }
 const init=i=>({step:0,x:boards[i][0],jump:false,done:false});
 function valid(i,s){
  return !!s&&Number.isInteger(s.step)&&s.step>=0&&s.step<boards[i][1].length&&
   Number.isInteger(s.x)&&s.x>=0&&s.x<=8&&Math.abs(s.x-anchor(i,s.step))<=2&&
   typeof s.jump==='boolean'&&typeof s.done==='boolean'&&(!s.done||s.step===boards[i][1].length-1&&s.x===cue(i,s.step).x&&s.jump===cue(i,s.step).air);
 }
 const reward=()=>Math.round(xpToNextLevel(58)*.2);
 const xpText=n=>n.toLocaleString('ko-KR')+' EXP';
 function progress(a){
  const r=a?.dusk;if(r==null)return 0;
  return r.v===1&&Number.isInteger(r.i)&&r.i>=0&&r.i<=6&&Array.isArray(r.paid)&&
   r.paid.length===r.i&&r.paid.every(v=>Number.isFinite(v)&&v>=0&&v<=reward())?r.i:-1;
 }
 function offer(c,a){
  const i=progress(a);
  if(c!==5||a?.step!==4||a.boss||i<0||i>=pages.length)return;
  const unit=reward(),left=p.level>=60?0:remaining();
  return {i,title,name:pages[i][0],reward:unit,next:Math.min(unit,left),xp:Math.min((6-i)*unit,left)};
 }
 // A victory ends the live rehearsal, not the story. The bridge can
 // recall the remaining scenes, even for a save predating this encounter.
 // Keep the original checkpoint and record zero for each new receipt.
 function memory(c,a){
  if(c!==5||!a||![5,6].includes(a.step)||!(a.boss>=1))return;
  const i=progress(a);
  if(i<0||i>=pages.length)return;
  return {i,title,name:pages[i][0],memory:true,reward:0,next:0,xp:0};
 }
 function marker(map){
  if(map?.storyId!=='finale_5_3'||!p.secondJob)return;
  const s=p.story?.journal?.finale;
  if(s?.chapter!==5)return;
  const a=s.books?.[5];
  if(!!s.ended!==(a?.step===6))return;
  const page=offer(5,a)||memory(5,a);
  if(page)return {x:2560,y:GROUND,label:(page.memory?'회상 · ':'')+title+' '+(page.i+1)+'/6',...page};
 }
 const near=m=>Math.abs(p.x-m.x)<84&&Math.abs(p.y-m.y)<20;
 const hints=['붉은 점 사이를 걸어요.','양쪽 파도 사이의 잎을 찾아요.','반대편 발자국도 함께 살펴요.','빛이 비치는 한 칸을 찾아요.','높은 잎은 뛰고, 낮은 잎은 걸어요.'];
 function scene(i,assets){
  const goals=boards[i][1],n=goals.length;
  function hint(s,env){
   const q=cue(i,s.step),dx=q.x-s.x;
   const step=dx===0?'제자리':(dx>0?'오른쪽 ':'왼쪽 ')+Math.abs(dx)+'칸';
   return step+' · '+(q.air?'뛰기':'걷기')+' · '+(q.air===s.jump?'':q.air?'↑ 누르고 ':'↓ 누르고 ')+env.key+'로 확정';
  }
  return {
   title:pages[i][0],goals,doneTitle:'그림자가 닿았어요',useLabel:'발 디디기',
   initial:()=>init(i),status:s=>'발자국 '+(s.step+1)+' / '+n,
   help(s,e){return '← →  자리 잡기     ↑ 뛰기    ↓ 걷기     '+e.key+'  확정'},
   start:'금빛 잎에 발을 맞추세요. 한 번에 두 칸까지 움직일 수 있어요.',
   movementNote:s=>hints[cue(i,s.step).mode],hint,
   act(s,input,env){
    if(s.done)return {};
    const q=cue(i,s.step);
    if(input==='left'||input==='right'){
     const x=s.x+(input==='left'?-1:1);
     if(x<0||x>8||Math.abs(q.origin-x)>2)return {fx:'bad',note:'한 번에 두 칸까지 갈 수 있어요. 반대쪽을 살펴보세요.'};
     s.x=x;return {fx:'move'};
    }
    if(input==='up'||input==='down'){
     s.jump=input==='up';
     return {fx:'move',note:s.jump?'뛰어오를 자리를 골랐어요. '+env.key+'로 확정하세요.':'발을 땅에 붙였어요. '+env.key+'로 확정하세요.'};
    }
    if(input!=='use')return {};
    if(s.x!==q.x||s.jump!==q.air){
     const note=q.danger.includes(s.x)&&!s.jump?'발밑이 붉어요. 잉크가 떨어질 자리예요.':
      s.x!==q.x?'금빛 잎이 있는 쪽으로 한 번 더 움직여 볼까요?':q.air?'공중에 뜬 잎이에요. ↑로 뛰어오르세요.':'지면에 놓인 잎이에요. ↓로 내려오세요.';
     return {fx:'bad',note:env.errors?hint(s,env):note};
    }
    if(s.step===n-1){s.done=true;return {won:true,fx:'chime',note:'저녁빛이 한 뼘 더 길어졌어요.'}}
    s.step++;s.jump=false;
    return {fx:'good',note:hints[cue(i,s.step).mode]};
   },
   draw:(g,s,e)=>paint(g,i,s,e,assets)
  };
 }
 const xAt=k=>80+k*100;
 let cache;
 function sprites(){
  if(cache||typeof Image==='undefined')return cache||{};
  const get=path=>{const im=new Image();im.decoding='async';im.src='gear/quest/'+path+'.webp';return im};
  return cache={gold:get('chapter_sprout'),dark:get('corrupted_leaf')};
 }
 function leaf(g,img,x,y,size,shine){
  g.save();g.translate(Math.round(x),Math.round(y));
  const halo=g.createRadialGradient(0,0,1,0,0,size*.76);
  halo.addColorStop(0,shine?'#ffd65ba0':'#aa58ff94');halo.addColorStop(1,'#ffe99900');
  g.fillStyle=halo;g.fillRect(-size,-size,2*size,2*size);
  if(img?.naturalWidth)g.drawImage(img,-size/2,-size/2,size,size);
  g.restore();
 }
 function draw(g,t,map){
  const m=marker(map);
  if(!m||m.x<StoryCamera.left()-150||m.x>StoryCamera.left()+W+150)return;
  const close=near(m);
  leaf(g,sprites().dark,m.x,m.y-48+Math.sin(t*3)*4,74,false);
  const txt=close?m.label+' · '+Story.control('talk'):title;
  Story.npcName(g,txt,m.x,m.y-(close?156:98),'#ffe4a3');
 }
 function paint(g,i,s,e,assets){
  const q=cue(i,s.step),t=e.time,old=e.prev||s,f=Math.min(1,e.elapsed/.22),moving=old.x!==s.x&&f<1;
  const smooth=f*f*(3-2*f),x=xAt(old.x)+(s.x-old.x)*100*smooth;
  const y=290,air=(old.jump?1:0)+(Number(s.jump)-Number(old.jump))*smooth;
  const side=old.x===s.x?(q.x<s.x?-1:1):Math.sign(s.x-old.x);
  const walk=moving?100*f:0,bob=Math.sin(t*3)*3;
  // Original bridge surface. Use native pixels, including the transparent
  // fringe above the foot line. The rehearsal has no independent collision map.
  const floor=assets.floor;
  if(floor?.naturalWidth)g.drawImage(floor,Math.round((960-floor.naturalWidth)/2),y-46);
  const shadow=(cx,w)=>{
   g.fillStyle='#110d27ac';g.beginPath();g.ellipse(cx,y,w,6,0,0,Math.PI*2);g.fill();
  };
  const warning=s.done?[]:q.danger;
  const pulse=.52+.14*Math.sin(t*5);
  for(let k=0;k<=8;k++){
   const left=xAt(k)-48,danger=warning.includes(k),sel=k===s.x;
   if(danger){
    const glow=g.createLinearGradient(0,y-90,0,y);
    glow.addColorStop(0,'#ec234000');glow.addColorStop(1,'rgba(251,45,51,'+pulse+')');
    g.fillStyle=glow;g.fillRect(left,y-90,96,90);
    for(let j=0;j<6;j++){
     const z=(t*.66+(k*7+j*17)/101)%1;
     g.fillStyle='#ffb481';g.fillRect(left+8+(j*31+k*13)%79,y-6-Math.floor(z*58),2,4);
    }
   }
   g.fillStyle='#1b1424da';g.fillRect(left,y+4,96,10);
   g.fillStyle=danger?'#ff5850':sel?'#baffda':'#ccbc84';g.fillRect(left+1,y+5,94,sel?7:4);
   if(danger)e.label('×',left+48,y+34,'#ffac8e',24);
  }
  for(let k=0;k<16;k++){
   const u=(t*.095+k/16)%1;
   g.fillStyle=k%2?'#ffefab9c':'#b1ffe881';
   g.fillRect(Math.round((k*233+u*67)%954),Math.round(265-u*200),3,3);
  }
  // Sample the equipped class's rising/apex/landing frames for this
  // canvas only. Never carry the preview velocity into field physics.
  const vy=p.vy;
  try{
   if(air>0)p.vy=old.jump===s.jump?-1:s.jump?-Math.max(1,Math.round((1-f)*740)):Math.max(1,Math.round(f*640));
   if(q.mode===2&&!s.done&&Math.abs(480-x)>39){
    shadow(960-x,25);
    e.actor(960-x,y-86*air,-side,walk,.84,true);
   }
   shadow(x,33-air*12);
   e.actor(x,y-86*air,side,walk,.84);
  }finally{if(air>0)p.vy=vy}
  // Never cover the player's face when their feet are on a target.
  if(!s.done){
   const cx=xAt(q.x),fy=y-(q.air?104:18)+bob;
   const lined=s.x===q.x&&s.jump===q.air;
   if(lined){g.save();g.globalAlpha=.62}
   leaf(g,assets.gold,cx,fy,61,true);
   if(lined)g.restore();
   const text=q.air?'↑ 뛰기':s.jump?'↓ 착지':'걷기';
   e.label(lined?e.key+' · 확정':text,cx,Math.min(fy-38,y-145-(q.air||s.jump?69:0)),lined?'#acffcf':'#ffdc73',17);
   if(!lined){
    const cy=q.air?fy-36:y-109;
    g.fillStyle='#ffe99b';for(let h=0;h<5;h++)g.fillRect(cx-10+h*2,Math.floor(cy+h*2),20-h*4,2);
   }
  }
  g.fillStyle='#0d2028cb';g.fillRect(0,0,960,49);
  for(let k=0;k<6;k++){
   g.fillStyle=k<i||k===i&&s.done?'#acffcc':i===k?'#ffdc64':'#667981';
   g.fillRect(32+k*26,22,21,5);
  }
  e.label(s.done?'저녁빛이 돌아왔어요':hints[q.mode],480,25,'#fff3c7',19);
  e.label('H · 힌트',928,25,'#d0efe8',15,'right');
  e.label(s.done?'계속을 눌러 레온과 대화하세요.':s.jump?'뛰기 준비 · ↓로 내려오기':'걷기 준비 · ↑로 뛰어오르기',480,359,'#fff7ce',16);
 }
 function dialogue(lines){return [ {type:'dialogue',lines:LastLeaf.lines(lines)} ]}
 let running=false;
 function talk(play,art){
  const m=marker(MAPS[p.map]);
  if(!m||!near(m)||p.hp<=0||!window.LeafEpisodes||LeafEpisodes.active())return false;
  if(!running)void run(play,art,m);
  return true;
 }
 async function run(play,art,m){
  const owner=p,slot=activeCharacterSlot,map=MAPS[p.map],s=owner.story.journal.finale,a=s.books[5];
  const i=m.i,[,start,end]=pages[i];
  let r=a.dusk;
  const live=()=>started&&p===owner&&slot===activeCharacterSlot&&MAPS[p.map]===map&&p.hp>0&&!window.leafLoading&&
   owner.story?.journal?.finale===s&&s.books[5]===a&&a.dusk===r&&marker(map)?.i===i;
  if(!live())return;
  running=true;
  try{
   if(!r?.episode||typeof r.episode!=='object'||Array.isArray(r.episode)){
    const opened=await play(dialogue(start),()=>{
     if(live())a.dusk=r={v:1,i,paid:r?.paid||[],episode:{}};
    });
    if(!opened||!live()||!r?.episode)return;
   }
   if(!valid(i,r.episode.state)||Boolean(r.episode.won)!==r.episode.state.done)r.episode={};
   const mark=r.episode,check=()=>live()&&r.episode===mark;
   const bg=art(i,'horizon'),assets={...sprites(),floor:typeof trainingFieldImage==='function'?trainingFieldImage(map.finale.field,'floor'):null};
   const field={scene:scene(i,assets),area:title+'  '+(i+1)+'/6  ·  '+(m.memory?'다리 위의 회상':'첫 잎의 다리'),
    reward:m.memory?'이날의 기억을 따라갑니다. 경험치는 오르지 않아요.':'계속을 누르면 이야기가 이어져요.',
    icon:g=>leaf(g,assets.dark,52,52,94,false),
    draw:g=>{
     if(!bg?.naturalWidth)return;
     const w=bg.naturalWidth,h=bg.naturalHeight,z=Math.max(960/w,376/h);
     g.drawImage(bg,(960-w*z)/2,(376-h*z)*.38,w*z,h*z);
    }};
   const result=await LeafEpisodes.open(5,{episode:mark},check,null,field);
   if(!check()||!result||!mark.won||!valid(i,mark.state)||!mark.state.done)return;
   const reply=i===5&&replies[p.job];
   await play(dialogue(reply?reply+'|'+end:end),()=>{
    if(!check())return;
    const xp=m.memory||p.level>=60?0:Math.min(reward(),remaining());
    // gainXP can save immediately. Put the receipt into the very same snapshot.
    const before={level:p.level,xp:p.xp,hp:p.hp,mp:p.mp};
    const pending=typeof levelUpPending!=='undefined'&&levelUpPending;
    a.dusk={v:1,i:i+1,paid:[...r.paid,xp]};
    try{
     if(xp)gainXP(xp);
     if(save()===false)throw Error('save');
    }catch{
     a.dusk=r;Object.assign(p,before);
     if(typeof levelUpPending!=='undefined')levelUpPending=pending;
     msg('저장하지 못했어요. 잎을 다시 살펴보세요.');return;
    }
    msg(title+' '+(i+1)+'/6'+(xp?'  +'+xpText(xp):'')+(i===5?' · 저녁빛이 돌아왔어요':' · 잎을 다시 살펴보세요'));
   });
  }finally{
   running=false;
   if(owner===p&&activeCharacterSlot===slot&&MAPS[p.map]===map&&typeof immune==='number')immune=Math.max(immune,1.5);
  }
 }
 function remaining(){
  let n=-(p.xp||0);for(let l=p.level;l<60;l++)n+=xpToNextLevel(l);
  return Math.max(0,n);
 }
 return Object.freeze({marker,scene,talk,draw,offer,memory,reward,progress});
})();
