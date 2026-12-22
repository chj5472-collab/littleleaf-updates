'use strict';
const LeafHarbor=(()=>{
 const id='leafHarbor',town='windhaven',width=1620;
 const leon={npcId:'leon',npcName:'레온',x:248,y:574};
 const officer={npcId:'miraHarbor',npcName:'미라',role:'출항 준비',x:445,y:574};
 let art,progress=0;
 const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function images(){
  return art??=['sea','ship','pier','mira'].map(key=>{
   const i=new Image();i.decoding='async';i.src='assets/story/harbor/'+key+'.webp';return i;
  });
 }
 // The cutscene owns time. Zero restores the moored vessel, one clears the entire map.
 function setDeparture(fraction=0){progress=Number.isFinite(fraction)?Math.max(0,Math.min(1,fraction)):0}
 const start=550,hinge=834,bow=1260;
 const deck=b=>b.y+401;
 function pose(t){
  const u=Math.max(0,(progress-.22)/.78);
  return {x:510+Math.round(1150*u*u),y:85+Math.round(quiet?0:3*Math.sin(t*1.45)),w:1050,h:525};
 }
 function floorAt(x,t){
  if(x<=start||progress)return 574;
  const f=Math.min(1,(x-start)/(hinge-start));
  return 574+(deck(pose(t))-574)*f;
 }
 function walk(actor,dt){
  if(progress)return;
  // Track the same moving surface when walking down the ramp, without cancelling jumps.
  actor.x=Math.min(actor.x,bow);
  const floor=floorAt(actor.x,performance.now()*.001);
  if(actor.vy===0&&actor.y<=574&&actor.y>=floor-6-Math.abs(actor.vx*dt)*.35)actor.y=floor;
 }
 function gangway(g,b){
  if(progress>=.22)return;
  const u=progress/.22,r=u*u*(3-2*u),end=deck(b);
  g.save();g.translate(hinge,end);
  g.rotate(r*1.51);g.scale(1-r*.93,1);
  const length=hinge-start;
  g.transform(1,-(574-end)/length,0,1,-length,574-end);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  const ink='#351d21';
  // A rope handrail along the far edge leaves the player's feet visible.
  for(let j=0;j<4;j++){
   const x=4+j*69;
   for(const [c,w,y] of [[ink,6,-44],['#c0843e',4,-44],['#ffe5a2',1.5,-45]]){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+35,y+17,x+69,y);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
   }
  }
  for(let j=0;j<=4;j++){
   const x=4+j*69;
   box(x-5,-54,11,56,ink);box(x-3,-52,7,52,'#965328');box(x-3,-52,2,52,'#f4aa57');
   box(x-6,-55,13,6,ink);box(x-5,-54,11,3,'#ffcc6d');
   for(let y=-47;y<=-41;y+=3)box(x-5,y,11,2,'#f1c57e');
  }
  box(-2,-7,length+4,23,ink);box(0,5,length,9,'#78401f');
  box(0,7,length,2,'#cb7834');box(0,12,length,2,'#56261b');
  for(let i=0;i<19;i++){
   const x=i*15;
   box(x,-5,14,10,['#df903d','#e8a956','#c87832'][i%3]);
   box(x,-5,14,2,'#ffdc81');box(x+1,1,13,2,'#ffbe64');
   box(x+2,-2,2,2,'#60311e');box(x+11,2,2,2,'#64361d');
   box(x,5,14,2,'#8a4726');
  }
  for(const x of [0,69,138,207,276]){
   box(x,5,9,10,ink);box(x+1,6,7,8,'#ac682d');
   box(x+2,6,5,3,'#ffdb74');box(x+3,10,3,3,'#462323');
  }
  g.restore();
 }
 function draw(g,view,span,time,cinematic=false){
  const [sea,ship,pier,mira]=images();
  if(!art.every(i=>i.naturalWidth))return false;
  const t=quiet?0:time,b=pose(t);
  waterfront(g,view,span,t,b,sea,ship,pier);
  gangway(g,b);
  const goal=cinematic?null:target();
  if(leon.x>=view-90&&leon.x<=view+span+90){
   g.save();g.fillStyle='#46260d66';g.beginPath();g.ellipse(leon.x,574,24,4,0,0,Math.PI*2);g.fill();
   StoryMotionArt.actor(g,'레온',leon.x,574,cinematic||p.x>=leon.x?1:-1,0,0);
   g.restore();
   if(!cinematic)Story.npcName(g,'레온',leon.x,426,undefined,goal===leon?'offer':null);
  }
  if(officer.x>=view-90&&officer.x<=view+span+90){
   g.save();g.translate(officer.x,574);
   g.fillStyle='#46260d66';g.beginPath();g.ellipse(0,1,26,5,0,0,Math.PI*2);g.fill();
   const h=120+Math.round(Math.sin(t*2));
   g.drawImage(mira,-28,-h,56,h);g.restore();
   if(!cinematic)Story.npcName(g,'미라 · 출항 준비',officer.x,432,undefined,goal===officer?'report':null);
  }
  g.restore();return true;
 }
 // Use the actual field frames, never the F8 fitting or the introductory outfit.
 async function costume(signal){
  const gear=window.LeafFieldPreview,sex=custom.gender,mask=LeafStoryOutfit.maskOf(p);
  const record=gear.sync(true);
  if(record?.mask===mask&&record.sex===sex&&record.owner===p&&record.slot===activeCharacterSlot){
   if(!record.clips.walk||!record.clips.idle)await record.ready;
   if(record.clips.walk&&record.clips.idle)return record.clips;
  }
  // Custom appearances may have no live field cache. Only build the two needed actions.
  const clips={idle:[],walk:[]},done={};
  try{
   await LeafFieldKit.bake(sex,mask,(state,k,height,source,cx,cy)=>{
    if(!clips[state])return;
    const u=176/height,surface=document.createElement('canvas');
    surface.width=Math.ceil(source.width*u);surface.height=Math.ceil(source.height*u);
    surface.getContext('2d').drawImage(source,0,0,source.width*u,source.height*u);
    clips[state][k]={surface,x:cx*u,y:cy*u};
    if(clips.idle.length===6&&clips.walk.length===6)throw done;
   },signal);
  }catch(e){if(e!==done)throw e}
  if(clips.walk.length!==6||clips.idle.length!==6)throw Error('승선 장비 모션 누락');
  return clips;
 }
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>{const u=clamp(x);return u*u*(3-2*u)};
 // One immutable set of equipped field frames for boarding, crossing and disembarking.
 function drawTraveler(g,clips,walking,k){
  const frame=clips[walking?'walk':'idle'][k],size=124*.85/176;
  g.scale(size,size);g.imageSmoothingEnabled=true;
  g.drawImage(frame.surface,-frame.x,-frame.y);
 }
 let sailing=false;
 function scene(g,shot,t){
  const {clips,origin,epoch}=shot,walkTime=(1080-origin)/202;
  const step=clamp((t-.42)/walkTime),after=t-.42-walkTime;
  const lift=ease((after-.56)/1.52),sail=clamp((after-2.45)/5.6);
  setDeparture(.22*lift+.78*sail);
  const clock=quiet?0:epoch+t,b=pose(clock);
  const x=origin+(1080-origin)*step+b.x-510;
  const y=step===1?deck(b):floorAt(x,clock);
  const view=Math.round(305*ease((t-.1)/(walkTime+.5))+35*ease(after/3));
  const zoom=quiet?1:1+.39*ease(t/.95)*(1-ease((after-.25)/3.4));
  const focus=Math.min(1040,Math.max(230,x-view));
  g.save();
  g.translate(focus,399);g.scale(zoom,zoom);g.translate(-focus,-399);
  draw(g,view,1280,clock,true);
  // Keep the underlying playable map stationary, even during a save or skip.
  setDeparture(0);
  g.translate(-view,0);
  if(sail>0){
   g.save();g.globalAlpha=Math.min(1,sail*5);
   for(let i=0;i<70;i++){
    const f=(i*.137+t*.77)%1;
    g.fillStyle=i%3?'#e4fffc':'#6bdbef';
    g.fillRect(Math.round(b.x+124-225*f),Math.round(565-15*Math.sin(f*Math.PI)*(1+i%4*.42)+i%11),2+Math.floor((1-f)*10),2);
   }
   g.restore();
  }
  if(x-view<1390){
   g.save();g.translate(Math.round(x),Math.round(y));
   g.fillStyle='#361e2259';g.beginPath();g.ellipse(0,0,22,4,0,0,Math.PI*2);g.fill();
   const walking=step>0&&step<1;
   if(after>.18&&after<2.19)g.scale(-1,1);
   drawTraveler(g,clips,walking,Math.floor(walking?step*walkTime*10:t*3)%6);
   g.restore();
  }
  g.restore();
  const bar=Math.round(44*ease(t/.55));
  g.fillStyle='#061823';g.fillRect(0,0,1280,bar);g.fillRect(0,720-bar,1280,bar);
  g.fillStyle='rgba(5,20,31,'+Math.max(1-ease(t/.38),ease((after-7.45)/.82))+')';
  g.fillRect(0,0,1280,720);
  const foot=step>0&&step<1?Math.floor(step*walkTime/.30):-1;
  function cue(kind,side=1){leafSound.play('fieldMovement',{kind,floor:'wood',level:.88,side})}
  if(foot>=0&&foot!==shot.foot)cue('step',foot%2?1:-1);
  shot.foot=foot;
  for(const [at,kind] of [[.56,'winch'],[2.08,'land'],[2.45,'bell'],[3.3,'surf'],[5.2,'surf'],[6.9,'surf']]){
   if(after>=at&&shot.last<at)cue(kind);
  }
  shot.last=after;
  return after>=8.55;
 }
 async function embark(){
  if(sailing||!started||MAPS[p.map]?.storyId!==id)return;
  const job=destination(),actor=p,map=p.map,slot=activeCharacterSlot,origin=p.x;
  if(!job||journal().passageJob!==job||journal().farewellJob!==job)return;
  const panel=document.createElement('dialog'),canvas=document.createElement('canvas');
  const controller=new AbortController();
  panel.setAttribute('aria-label','바람잎호 출항');
  panel.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;padding:0;border:0;margin:0;background:#061823;overflow:hidden';
  canvas.width=1280;canvas.height=720;
  canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
  panel.append(canvas);document.body.append(panel);
  const g=canvas.getContext('2d');
  let frame,timer,done=false;
  const same=()=>started&&actor===p&&map===p.map&&slot===activeCharacterSlot&&!window.leafLoading&&job===destination();
  function finish(arrive=false){
   if(done)return;
   done=true;controller.abort();clearTimeout(timer);cancelAnimationFrame(frame);
   setDeparture(0);sailing=false;
   window.removeEventListener('keydown',key,true);
   panel.close();panel.remove();clearHeldInputs();
   Story.paused=false;
   document.getElementById('world')?.focus({preventScroll:true});
   if(arrive===true&&same())land(job);
  }
  function key(e){
   if(e.code==='F11')return;
   e.stopImmediatePropagation();e.preventDefault();
   if(e.code==='Escape'&&!e.repeat)finish(true);
  }
  function failed(err){
   if(done)return;
   console.warn('바람잎호 출항 연출',err);finish();
   if(same())msg('출항 준비가 늦어지고 있어요. 미라에게 다시 말을 걸어 주세요.');
  }
  try{
   sailing=true;Story.paused=true;clearHeldInputs();
   panel.onclose=finish;
   panel.oncancel=e=>{e.preventDefault();finish(true)};
   window.addEventListener('keydown',key,true);
   panel.showModal();
   timer=setTimeout(()=>failed(Error('승선 준비 시간 초과')),12000);
   const harbor=images(),signal=controller.signal;
   const [clips,route]=await Promise.all([
    costume(signal),job?LeafVoyage.prepare(job,signal):null,...harbor.map(i=>i.decode())
   ]);
   clearTimeout(timer);
   if(done||!same())return finish();
   const shot={origin,clips,epoch:performance.now()*.001,last:-10};
   const voyage=route&&LeafVoyage.create(g,route,harbor[1],harbor[2],
    (ctx,walking,k)=>drawTraveler(ctx,clips,walking,k),quiet,signal);
   let previous=performance.now(),elapsed=0,crossing=false;
   function play(now){
    try{
     if(done||!same()||!panel.open)return finish();
     if(document.hidden){previous=now;frame=requestAnimationFrame(play);return}
     elapsed+=Math.max(0,Math.min(.1,(now-previous)*.001));
     previous=now;
     if(crossing){
      if(voyage(elapsed))return finish(true);
     }else if(scene(g,shot,elapsed)){
      if(!voyage)return finish();
      crossing=true;elapsed=0;
      panel.setAttribute('aria-label',docks[job][0]+' 항해 및 하선');
      voyage(0);
     }
     frame=requestAnimationFrame(play);
    }catch(err){failed(err)}
   }
   frame=requestAnimationFrame(play);
  }catch(err){failed(err)}
 }
 const journal=()=>p.story?.journal?.windhaven;
 function target(){
  const job=destination();
  if(!job||journal().arrivedJob===job)return null;
  return journal().farewellJob===job?officer:leon;
 }
 function focus(){
  const n=target();
  return n?[n.x,n.y,'talk',n===leon?'레온과 작별 인사하기':'미라에게 승선권 건네기']:[];
 }
 function talk(){
  if(!started||MAPS[p.map]?.storyId!==id||Math.abs(p.y-574)>20||progress||sailing||
     StoryDialogue.active()||Story.paused||window.leafLoading||menuOpen)return false;
  const owner=p,slot=activeCharacterSlot,job=destination(),s=journal();
  const n=Math.abs(p.x-leon.x)<Math.abs(p.x-officer.x)?leon:officer;
  if(Math.abs(p.x-n.x)>125)return false;
  p.dir=p.x>n.x?-1:1;
  const valid=()=>owner===p&&slot===activeCharacterSlot&&job===destination()&&s===journal()&&MAPS[p.map]?.storyId===id;
  function say(key,fieldLines,accept=()=>{},confirmLabel){
   StoryDialogue.open({id:'harbor-'+key,npc:n.npcName,npcId:n.npcId,fieldLines,confirmLabel,alwaysShow:true},
    'field',()=>{if(valid())accept()});
   return true;
  }
  if(!job)return say('ticket',[n===leon?'아직 갈 곳을 정하지 못했니? 바람결 마을의 성소에서 네 길을 찾아보렴.':
    '배에 타려면 목적지가 적힌 승선권이 필요해. 바람결 마을에서 레온을 만나 봐.']);
  const place=window.LeafWindhaven?.paths?.[job]?.town??docks[job][0],again=s.passageJob===job;
  if(n===leon){
   if(s.farewellJob===job)return say('safe-travels',[s.arrivedJob===job?'다녀왔구나. 이번엔 네가 본 세상 이야기를 좀 들려주겠니?':'미라에게 승선권을 건네렴. 배가 떠날 때까지 여기서 보고 있으마.']);
   return say('parting',[
    '왔구나. 배가 떠나기 전에 얼굴은 한 번 더 보고 싶어서 먼저 와 있었다.',
    '@레온, 처음 숲에서 만났을 때 기억하세요? 그때는 검을 어떻게 쥐어야 하는지도 몰랐는데…',
    '기억하지. 손에 힘을 어찌나 줬던지 검을 놓고도 한참을 주먹을 쥐고 있었잖니.',
    '이제는 네가 갈 곳도 직접 골랐구나. '+place+'에 닿거든 가끔은 뒤도 돌아보렴. 네가 돌아올 곳도 있으니까.',
    '@다녀올게요. 다음엔 제가 레온을 지켜 줄 수 있을 만큼 강해져서 올게요.',
    '하하, 그날이 기다려지는구나. 자, 미라에게 승선권을 건네렴. 잘 가거라.'
   ],()=>{s.farewellJob=job;save();hud()});
  }
  if(s.farewellJob!==job)return say('wait',['레온이 아까부터 널 기다리고 있어. 왼쪽에 계시니까 먼저 인사하고 와.']);
  return say('preparation',again?['지난번에 등록한 항로가 있어. '+place+'까지 다시 갈까?']:[
   '@여기, 레온에게 받은 승선권이에요.',
   place+'행이구나. 맞아, 이 배야. 승선권은 내가 받을게.',
   '준비됐으면 경사판을 따라 올라가. 지금 출항할까?'
  ],()=>{
   if(!again){
    // Persist the paid route before the cutscene so a reload never strands the player.
    delete s.items['pass_'+job];s.passageJob=job;save();hud();
   }
   embark();
  },again?'다시 출항하기':'승선권 건네고 출항');
 }
 function waterfront(g,view,span,t,b,sea,ship,pier){
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(sea,-Math.round(view*.47),-90,1780,890);
  g.translate(-view,0);
  for(let i=0;i<85;i++){
   const x=(i*367)%width,y=470+(i*37)%247;
   if(x<view||x>view+span)continue;
   g.fillStyle='rgba(238,255,254,'+(.32+.31*Math.sin(i+t*2))+')';
   g.fillRect(x+Math.round(5*Math.sin(t+i)),y,4+i%14,2);
  }
  if(b.x<view+span){
   g.save();g.translate(b.x,b.y);g.scale(b.w/980,b.h/490);
   g.fillStyle='#0055685c';g.beginPath();g.ellipse(453,477,355,13,0,0,Math.PI*2);g.fill();
   g.drawImage(ship,0,0,980,490);
   for(let j=0;j<3;j++)for(let i=0;i<46;i++){
    const x=102+i*14+Math.round(4*Math.cos(i+t));
    const y=479+j*3+Math.round(2*Math.sin(t*2+i*.53+j));
    g.fillStyle=['#88f4e9cf','#139597cc','#eaffffbd'][j];g.fillRect(x,y,8+(i*3)%10,2);
   }
   g.restore();
  }
  if(pier)for(let x=-150;x<view+span;x+=640)if(x+640>view)g.drawImage(pier,x,574,641,150);
 }
 const docks={
  warrior:['칼데온 왕성항','#ffe6a2'],mage:['아르카나 협곡 선착장','#85faff'],
  archer:['솔바람 숲 부두','#d5ff71'],fighter:['청운도 선착장','#ffbfd6']
 };
 function destination(){
  const s=p.story?.journal?.windhaven,key=s?.destinationJob;
  return Object.hasOwn(docks,key)&&(s.items?.['pass_'+key]>0||s.passageJob===key)?key:null;
 }
 function land(job){
  if(!job||job!==destination()||journal().passageJob!==job||journal().farewellJob!==job||MAPS[p.map]?.storyId!==id)return false;
  const index=Story.ids['landing_'+job],m=MAPS[index];
  if(!m||m.landingJob!==job)return false;
  loadMap(index);
  journal().arrivedJob=job;
  // Keep the traveler ashore, facing the inland exit.
  Object.assign(p,{x:430,y:m.harborFloor(430,performance.now()*.001),vx:0,vy:0,dir:-1});
  cam=cameraForPlayer();save();hud();return true;
 }
 function installDock(maps,ids,job){
  const [name,color]=docks[job],storyId='landing_'+job;
  const npcs=residents.filter(n=>n.map===storyId);
  let art;
  function assets(){
   if(!art){
    const [,ship,pier]=images();
    const local=suffix=>{const i=new Image();i.src='assets/story/landings/'+job+suffix+'.webp';return i};
    art=[local(''),ship,pier,local('-shore')];
    if(npcs.length)art.push(actors());
   }
   return art;
  }
  function floor(x,t){
   const h=deck(pose(t));
   return h+(574-h)*Math.max(0,Math.min(1,(width-680-x)/(hinge-start)));
  }
  function step(a,dt){
   a.x=Math.min(width-330,a.x);
   const y=floor(a.x,performance.now()*.001);
   if(a.vy===0&&a.y<=574&&a.y>=y-6-Math.abs(a.vx*dt)*.35)a.y=y;
  }
  function render(g,view,span,time){
   const [sea,ship,pier,shore]=assets();
   if(!art.every(i=>i.naturalWidth))return false;
   const t=quiet?0:time,b={...pose(t),x:8};
   // Only the arrival scenery faces left. Keep actors and labels in world space.
   g.save();g.translate(span,0);g.scale(-1,1);
   waterfront(g,width-span-view,span,t,b,sea,ship,null);
   g.restore();g.restore();
   g.save();g.translate(-view,0);g.imageSmoothingEnabled=false;
   g.drawImage(shore,-280,job==='archer'?509:504,782,233);
   g.drawImage(pier,390,574,641,150);
   g.save();g.translate(width-680-hinge,0);gangway(g,b);g.restore();
   g.fillStyle=color;
   for(let i=0;i<35;i++){
    const x=(i*173+Math.round(t*18))%750;
    const y=(i*97+Math.round(t*(job==='mage'?-22:23))+Math.round(9*Math.sin(t+i)))%550;
    g.globalAlpha=.52+.37*Math.sin(t*2+i);
    g.fillRect(x,(y+550)%550,i%3+2,3);
   }
   g.globalAlpha=1;
   if(npcs.length)drawResidents(g,npcs,view,span,time);
   g.restore();return true;
  }
  const leafField={images:assets,draw:render,enter:assets,shadow(g,a){WindForest.shadow(g,a,floor(a.x,performance.now()*.001),[])},
   slime:()=>false,burst(){},sign(){},place:()=>null,portalHeight:140};
  ids[storyId]=maps.push({storyId,name,landingJob:job,music:'windhaven',width,height:720,groundY:574,
   harborWalk:step,harborFloor:floor,platforms:[],leafField,npcs,fieldLinks:Windhaven.linksFrom(storyId),
   min:10,range:'항구',skin:0,hp:1,xp:0,touch:0,goal:0})-1;
 }
 const gate='caldeonGate',city='caldeonCity',dock='landing_warrior';
 // Atlas indices are stable across the field, dialogue and minimap.
 const belts=[78,62,68,60,68,63,63,59,62,65,75,63,65,64];
 const residents=[
  [gate,438,'caldeonGuard','수호병','', '', 54,26,68,15],
  [city,801,'bran','브란','전사 교관','검을 쥔 손에 힘이 잔뜩 들어갔구나. 어깨부터 편하게 내려 봐. 그래야 상대의 움직임이 보인다.',57,18,54,38],
  [gate,1090,'lia','리아','정찰병','다리 아래 물살이 어제보다 빨라졌어. 상류를 한 번 더 살펴봐야겠어.',59,23,69,43],
  [gate,716,'hagen','하겐','경비대장','성문을 지키는 일은 사람을 살피는 데서 시작하지. 오늘은 항구에서 올라오는 이들이 많군.',55,17,70,76],
  [city,1248,'nora','노라','의무관','손바닥 좀 보여 주실래요? 물집이 잡히기 전에 검 손잡이에 천을 감아 두면 좋아요.',53,21,53,41],
  [dock,575,'otto','오토','기관사','배가 닿을 때마다 부두의 짐을 실어 나르느라 바퀴가 쉴 틈이 없다니까!',47,20,66,31],
  [city,74,'finn','핀','광부','이 파란 결정 말이야? 갱도 안에서 등불을 끄면 별처럼 반짝여. 처음 봤을 땐 나도 한참을 바라봤지.',58,21,62,11],
  [city,1060,'maren','마렌','기록관','지금 이 거리에도 한때는 성벽이 있었답니다. 오래된 지도에만 그 흔적이 남아 있지요.',55,22,56,24],
  [gate,1350,'tomas','토마스','전령','왕성에서 항구까지 편지를 나르고 있어요. 아, 이번 배는 아직 안 떠났죠?',58,20,59,39],
  [city,407,'weaponMerchant','무기 상인','','검을 고를 때는 손잡이도 살펴보세요. 손에 꼭 맞아야 오래 휘둘러도 편하거든요.',55,22,70,30],
  [city,579,'armorMerchant','방어구 상인','','갑옷을 입고 팔을 한번 들어 보세요. 어깨를 편하게 돌릴 수 있어야 좋은 갑옷이지요.',45,16,65,44],
  [city,238,'blacksmith','대장장이','','쇠가 달아오르면 빛깔이 시시각각 달라지지. 저 주홍빛이 보이나? 바로 지금 망치를 내리치는 거야.',47,16,71,28],
  [city,1420,'gatherer','로제','채집가','장터에 오니 바구니 속 별꽃이 활짝 피었네요. 향이 궁금하면 살짝 맡아 보세요.',63,20,32,33],
  [dock,342,'explorer','에릭','탐험가','칼데온에 처음 왔나? 저쪽 돌다리를 건너면 동문이야. 난 다음 배를 기다리는 중이지.',54,22,71,39]
 ].map(([map,x,npcId,npcName,role,line,eyeX,eyeY,shineX,shineY],frame)=>
  ({map,x,y:574,npcId,npcName,role,line,frame,eyeX,eyeY,shineX,shineY}));
 const guard=residents[0];
 let atlas;
 function actors(){
  if(!atlas){atlas=new Image();atlas.src='assets/story/caldeon/actors.webp'}
  return atlas;
 }
 function drawResidents(g,list,view,span,time){
  if(!atlas?.naturalWidth)return;
  for(const n of list){
   if(n.x<view-100||n.x>view+span+100)continue;
   const i=n.frame,sx=i%7*96,sy=Math.floor(i/7)*128;
   const clock=quiet?0:(time||0)+i*1.73;
   const pulse=Math.sin(clock*(1.68+i%5*.13));
   const rise=quiet?0:pulse>.75?2:pulse>-.24?1:0;
   const turn=quiet?0:Math.sin(clock*1.19)>.64?1:0;
   g.save();g.translate(n.x,n.y);
   if(p.x<n.x)g.scale(-1,1);
   if(g.beginPath){
    g.beginPath();g.ellipse(0,-1,22,4,0,0,Math.PI*2);g.fillStyle='#24152460';g.fill();
   }
   // Keep soles and legs planted. Move the upper sprite in whole pixels at the belt.
   const belt=belts[i];
   g.drawImage(atlas,sx,sy+belt,96,128-belt,-48,belt-128,96,128-belt);
   g.drawImage(atlas,sx,sy,96,belt+rise,-48+turn,-128-rise,96,belt+rise);
   if(!quiet&&g.fillRect){
    const t=clock%(3.5+i%4*.39);
    if(t<.13){
     g.fillStyle=i===11?'#a86645':'#edb47f';g.fillRect(n.eyeX-50+turn,n.eyeY-130-rise,4,4);
     g.fillStyle='#48281f';g.fillRect(n.eyeX-50+turn,n.eyeY-128-rise,4,1);
    }
    // A glint on each character's own tool, pin or visor.
    const glint=(clock+1.4)%(4.7+i%5*.31);
    if(glint<.46){
     const r=Math.round(Math.sin(glint*Math.PI/.46)*3);
     const x=n.shineX-48+turn,y=n.shineY-128-rise;
     g.fillStyle=i===6?'#aafaff':'#fff4ad';g.fillRect(x-r,y,2*r+1,1);g.fillRect(x,y-r,1,2*r+1);
    }
   }
   g.restore();
   if(!StoryDialogue.active())Story.npcName(g,n.npcName+(n.role?' · '+n.role:''),n.x,430,undefined,n===guard&&!approved()?'offer':null);
  }
 }
 function residentTalk(){
  if(!started||menuOpen||Story.paused||window.leafLoading||StoryDialogue.active()||p.hp<=0)return false;
  const map=MAPS[p.map];
  let person,range=Infinity;
  for(const n of map.npcs||[]){
   const dx=Math.abs(n.x-p.x);
   if(n.map===map.storyId&&dx<range&&dx<=(n===guard?132:83)&&Math.abs(n.y-p.y)<=20){person=n;range=dx}
  }
  if(!person)return false;
  if(person===guard)return guardTalk();
  const {npcId,npcName,frame,line}=person;
  StoryDialogue.open({id:'caldeon-'+npcId,npc:npcName,npcId,caldeonFace:frame,fieldLines:[line],alwaysShow:true},'field',()=>{});
  return true;
 }
 const approved=()=>!!journal()?.gatePermit;
 function guardTalk(){
  const hero=p,slot=activeCharacterSlot,record=journal();
  const near=()=>hero===p&&slot===activeCharacterSlot&&record&&record===journal()&&p.hp>0&&
    MAPS[p.map]?.storyId===gate&&Math.abs(p.x-guard.x)<=132&&Math.abs(p.y-574)<20;
  if(!started||!near()||menuOpen||Story.paused||StoryDialogue.active()||window.leafLoading)return false;
  const fieldLines=approved()?['문은 열려 있네. 왼쪽 성문을 지나면 칼데온 시가지야.']:[
   '잠깐! 여기는 수도 칼데온의 동문이다. 무슨 일로 왔지?',
   '@햇살잎 마을에서 왔어요. 전사 교관님을 만나고 싶습니다.',
   '햇살잎이라면…… 얼마 전 습격을 당했다는 그 마을 말인가?',
   '@네. 그날 저는 도망치는 것밖에 할 수 없었어요. 저를 키워 주신 분도 그곳에서 잃었고요.',
   '@그래서 검을 배웠어요. 바람결 마을의 레온 님이 더 강해지고 싶다면 이곳의 교관님을 찾아가라고 하셨어요.',
   '레온이 보냈구나. 그 먼 바다를 혼자 건너오다니…… 고생 많았네.',
   '통과해도 좋다. 왼쪽 성문으로 들어가면 시가지가 나올 거야.',
   '그리고 이건 선배로서 하는 말이네. 그날 살아 돌아온 걸 부끄러워하지 말게. 그래야 오늘처럼 다시 검을 들 수도 있지.',
   '@……네. 감사합니다.'];
  StoryDialogue.open({id:'caldeon-entry',npc:guard.npcName,npcId:guard.npcId,caldeonFace:guard.frame,fieldLines,alwaysShow:true},'field',()=>{
   if(!near()||approved())return;
   record.gatePermit=true;save();hud();
  });
  return true;
 }
 function capitalFocus(place){
  if(place===dock)return [126,574,'dropThrough','칼데온 성벽 입구로 이동',true];
  if(place===gate)return approved()?[212,574,'dropThrough','칼데온 시가지로 입장',true]:[guard.x,574,'talk','성문 앞 수호병과 대화'];
  return [];
 }
 // Separate ironwork keeps the passage open as soon as the guard grants entry.
 function portcullis(){
  const a=document.createElement('canvas');a.width=168;a.height=274;
  const g=a.getContext('2d');
  g.beginPath();g.arc(84,84,84,Math.PI,2*Math.PI);
  g.lineTo(168,274);g.lineTo(0,274);g.closePath();g.clip();
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  rect(0,0,168,274,'#190f2440');
  for(let x=4;x<168;x+=18){
   rect(x-1,0,9,257,'#160f21');rect(x,0,5,257,'#433542');
   rect(x+4,0,2,257,'#86614f');rect(x+5,0,1,257,'#c59056');
   for(let j=0;j<7;j++){
    rect(x-3+j,255+2*j,13-2*j,2,'#251d2b');
    rect(x+8-j,255+2*j,2,2,'#bd894e');
   }
  }
  for(let y=53;y<250;y+=46){
   rect(0,y,168,10,'#160e1d');rect(0,y+1,168,6,'#59404a');
   rect(0,y+1,168,1,'#ca955c');rect(0,y+6,168,1,'#81604e');
   for(let x=5;x<168;x+=18){
    rect(x-1,y+2,6,5,'#21182b');rect(x,y+2,4,4,'#ad743c');rect(x+1,y+2,2,2,'#ffda86');
   }
  }
  return a;
 }
 function installCapital(maps,ids){
  let grille;
  function texture(name){const i=new Image();i.src='assets/story/roads30/'+name+'.webp';return i}
  for(const [storyId,name] of [[gate,'칼데온 성벽 입구'],[city,'칼데온 시가지']]){
   const outside=storyId===gate,npcs=residents.filter(n=>n.map===storyId);
   let vista;
   function images(){
    vista??=texture(outside?'caldeon-gate':'caldeon-city');
    return [vista,actors()];
   }
   function draw(g,view,span,time){
    if(!vista?.naturalWidth)return false;
    g.save();g.translate(-view,0);g.imageSmoothingEnabled=false;
    g.drawImage(vista,0,0);
    if(outside&&!approved())g.drawImage(grille??=portcullis(),124,289);
    drawResidents(g,npcs,view,span,time);
    g.restore();return true;
   }
   const leafField={images,draw,enter:images,shadow(g,a){WindForest.shadow(g,a,574,[])},
    slime:()=>false,burst(){},sign(){},place:()=>null,portalHeight:140};
   ids[storyId]=maps.push({storyId,name,caldeon:true,leafField,width:1800,height:720,groundY:574,
    npcs,music:'windhaven',platforms:[],min:10,range:'수도 칼데온',skin:0,hp:1,xp:0,touch:0,goal:0})-1;
  }
  for(const [from,to,x,arrival,dir] of [[dock,gate,126,1510,-1],[gate,dock,1670,278,1],
    [gate,city,212,1510,-1],[city,gate,1720,322,1]]){
   Windhaven.data.links.push({id:from+'_to_'+to,from,to,x,y:574,rangeX:62,rangeY:20,arrival:{x:arrival,y:574,dir},
    kind:to===city?'cityGate':'caldeon',ascent:true,label:maps[ids[to]].name});
  }
  for(const key of [dock,gate,city])maps[ids[key]].fieldLinks=Windhaven.linksFrom(key);
 }
 function install(maps,ids){
  if(ids[id]!=null||ids[town]==null)return;
  const leafField={images,draw,enter(){setDeparture();return images()},shadow(g,a){WindForest.shadow(g,a,floorAt(a.x,performance.now()*.001),[])},
   slime:()=>false,burst(){},sign(){},place:()=>null,portalHeight:140};
  const port={storyId:id,name:'바람잎 항구',music:'windhaven',width,height:720,groundY:574,
   harborWalk:walk,harborFloor:floorAt,platforms:[],leafField,npcs:[officer,leon],min:10,range:'항구',skin:0,hp:1,xp:0,touch:0,goal:0};
  ids[id]=maps.push(port)-1;
  for(const [from,to,x,arrival,dir] of [[town,id,4310,300,1],[id,town,140,4150,-1]]){
   const edge={id:from+'_to_'+to,from,to,x,y:574,rangeX:62,rangeY:20,arrival:{x:arrival,y:574,dir},
    kind:'harbor',ascent:true,label:maps[ids[to]].name};
   Windhaven.data.links.push(edge);
   const m=maps[ids[from]];m.fieldLinks=Windhaven.linksFrom(from);
   if(from===town){m.portals.push(edge);if(Windhaven.data.windhaven.portals!==m.portals)Windhaven.data.windhaven.portals.push(edge)}
  }
  for(const job of Object.keys(docks))installDock(maps,ids,job);
  installCapital(maps,ids);
 }
 return Object.freeze({install,guardTalk,residentTalk,capitalFocus,land,draw,images,talk,focus,setDeparture,pose,floorAt});
})();
