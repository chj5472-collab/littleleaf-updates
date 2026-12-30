'use strict';
const LeafHarbor=(()=>{
 const id='leafHarbor',town='windhaven',width=1620;
 const leon={npcId:'leon',npcName:'레온',x:248,y:574};
 const officer={npcId:'miraHarbor',npcName:'미라',role:'출항 준비',x:445,y:574};
 let art,progress=0;
 const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dockArt=new Map();
 function harborAsset(key){
  if(!dockArt.has(key)){
   const i=new Image();i.decoding='async';i.src='assets/story/harbor/'+key+'.webp';dockArt.set(key,i);
  }
  return dockArt.get(key);
 }
 function images(){
  return art??=['sea','ship','pier','mira'].map(harborAsset);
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
 function draw(g,view,span,time,mode){
  // The field renderer supplies the story object in the fifth argument.
  // Only the scripted boarding shot passes true to hide names and markers.
  const cinematic=mode===true;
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
   const h=148+Math.round(Math.sin(t*2));
   g.drawImage(mira,-36,-h,72,h);g.restore();
   if(!cinematic)Story.npcName(g,'미라 · 출항 준비',officer.x,416,undefined,goal===officer?'report':null);
  }
  g.restore();return true;
 }
 // Use the actual field frames, never the F8 fitting or the introductory outfit.
 async function costume(signal){
  const dressed=window.LeafFieldOutfit?.scene?.(signal);
  if(dressed){
   await dressed.ready;
   if(!dressed.draw)throw Error('승선 장비 준비 실패');
   return dressed;
  }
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
 function drawTraveler(g,clips,motion){
  if(clips.draw)return clips.draw(g,motion);
  const frame=clips[motion.state][motion.index],size=124*.85/176;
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
  const motion=StoryEvents.travelPose((1080-origin)*step,step>0&&step<1,t*1000);
  if(x-view<1390){
   g.save();g.translate(Math.round(x),Math.round(y));
   g.fillStyle='#361e2259';g.beginPath();g.ellipse(0,0,22,4,0,0,Math.PI*2);g.fill();
   if(after>.18&&after<2.19)g.scale(-1,1);
   drawTraveler(g,clips,motion);
   g.restore();
  }
  g.restore();
  const bar=Math.round(44*ease(t/.55));
  g.fillStyle='#061823';g.fillRect(0,0,1280,bar);g.fillRect(0,720-bar,1280,bar);
  g.fillStyle='rgba(5,20,31,'+Math.max(1-ease(t/.38),ease((after-7.45)/.82))+')';
  g.fillRect(0,0,1280,720);
  const foot=motion.foot;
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
  let frame,timer,restoreMusic,done=false;
  const same=()=>started&&actor===p&&map===p.map&&slot===activeCharacterSlot&&!window.leafLoading&&job===destination();
  function finish(arrive=false){
   if(done)return;
   done=true;controller.abort();clearTimeout(timer);cancelAnimationFrame(frame);
   setDeparture(0);sailing=false;
   window.removeEventListener('keydown',key,true);
   panel.close();panel.remove();clearHeldInputs();
   Story.paused=false;
   document.getElementById('world')?.focus({preventScroll:true});
   try{if(arrive===true&&same())land(job)}finally{restoreMusic?.()}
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
   restoreMusic=LeafVoyage.silenceField();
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
    (ctx,motion)=>drawTraveler(ctx,clips,motion),quiet,signal);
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
  if(!job)return null;
  // A return scroll can bring an unpromoted traveller back from Caldeon,
  // just as it can from the other three docks. Mira still owns the passage.
  if(journal().arrivedJob===job)return (p.job===job||!p.job)&&journal().passageJob===job?officer:null;
  return journal().farewellJob===job?officer:leon;
 }
 function focus(){
  const n=target();
  return n?[n.x,n.y,'talk',n===leon?'레온과 작별 인사하기':journal().passageJob===destination()?'미라에게 다시 출항 요청하기':'미라에게 승선권 건네기']:[];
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
   const open=()=>{
    if(!valid()||!started||menuOpen||window.leafLoading||StoryDialogue.active())return;
    StoryDialogue.open({id:'harbor-'+key,npc:n.npcName,npcId:n.npcId,fieldLines,confirmLabel,alwaysShow:true},
     'field',()=>{if(valid())accept()});
   };
   // Stand between Leon and Mira when handing over a ticket. Neither the
   // foot of the boarding ramp nor the return portal is a conversation spot.
   if(Math.abs(p.x-n.x)<79&&p.y===574&&typeof StoryEvents!=='undefined'&&StoryEvents.play){
    const dir=n===leon?-1:1,x=n.x-92*dir;
    StoryEvents.play([{type:'walk',x,ms:Math.max(95,Math.round(Math.abs(x-p.x)*4))},{type:'face',dir}])
     .then(result=>{if(result==='complete'||result==='skip')open()});
   }else open();
   return true;
  }
  if(!job)return say('ticket',[n===leon?'아직 갈 곳을 정하지 못했니? 바람결 마을의 성소에서 네 길을 찾아보렴.':
    '배에 타려면 목적지가 적힌 승선권이 필요해. 바람결 마을에서 레온을 만나 봐.']);
  const place=window.LeafWindhaven?.paths?.[job]?.town??docks[job][0],again=s.passageJob===job;
  if(n===leon){
   if(s.farewellJob===job)return say('safe-travels',[s.arrivedJob===job?'다녀왔구나. 이번엔 네가 본 세상 이야기를 좀 들려주겠니?':'미라에게 승선권을 건네렴. 배가 떠날 때까지 여기서 보고 있으마.']);
   return say('parting',[
    '왔구나. 배가 떠나기 전에 얼굴은 한 번 더 보고 싶어서 먼저 와 있었다.',
    {line:'@레온, 처음 숲에서 만났을 때 기억하세요? 그때는 검을 어떻게 쥐어야 하는지도 몰랐는데…',expression:'neutral'},
    '기억하지. 손에 힘을 어찌나 줬던지 검을 놓고도 한참을 주먹을 쥐고 있었잖니.',
    '이제는 네가 갈 곳도 직접 골랐구나. '+place+'에 닿거든 가끔은 뒤도 돌아보렴. 네가 돌아올 곳도 있으니까.',
    {line:'@다녀올게요. 다음엔 제가 레온을 지켜 줄 수 있을 만큼 강해져서 올게요.',expression:'determined'},
    '하하, 그날이 기다려지는구나. 자, 미라에게 승선권을 건네렴. 잘 가거라.'
   ],()=>{s.farewellJob=job;save();hud()});
  }
  if(s.farewellJob!==job)return say('wait',['레온이 아까부터 널 기다리고 있어. 왼쪽에 계시니까 먼저 인사하고 와.']);
  return say('preparation',again?['지난번에 등록한 항로가 있어. '+place+'까지 다시 갈까?']:[
   {line:'@여기, 레온에게 받은 승선권이에요.',expression:'neutral'},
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
 function waterfront(g,view,span,t,b,sea,ship,pier,nativeSea=false){
  g.save();g.imageSmoothingEnabled=false;
  if(nativeSea)g.drawImage(sea,-Math.round(view*.47),-90);
  else g.drawImage(sea,-Math.round(view*.47),-90,1780,890);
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
  // loadMap saves the new place before returning. Include the arrival in
  // that same snapshot, and roll back if a blocked transfer stayed at sea.
  const owner=p,w=journal(),before=w.arrivedJob;
  w.arrivedJob=job;
  try{loadMap(index)}finally{
   if(owner.map!==index){
    if(before===undefined)delete w.arrivedJob;
    else w.arrivedJob=before;
   }
  }
  if(p!==owner||p.map!==index)return false;
  // Keep the traveler ashore, facing the inland exit.
  Object.assign(p,{x:430,y:m.harborFloor(430,performance.now()*.001),vx:0,vy:0,dir:-1});
  cam=cameraForPlayer();save();hud();return true;
 }
 function installDock(maps,ids,job){
  const [name,color]=docks[job],storyId='landing_'+job;
  const npcs=residents.filter(n=>n.map===storyId),native=job!=='warrior';
  let art;
  function assets(){
   if(!art){
    // A save loaded directly at a landing has no need for the departure sky or Mira.
    const ship=harborAsset('ship'),pier=harborAsset('pier');
    const local=suffix=>{const i=new Image();i.decoding='async';i.src='assets/story/landings/'+job+suffix+'.webp';return i};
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
   waterfront(g,width-span-view,span,t,b,sea,ship,null,native);
   g.restore();g.restore();
   g.save();g.translate(-view,0);g.imageSmoothingEnabled=false;
   if(native){
    // Match both painted walking strips to the 574px floor. Extend the bank below
    // the tide line with its rock face, leaving the ramp and deck in world space.
    const top=job==='archer'?515:510;
    // End the timber at a plank seam, past the second piling. Let the shore
    // overlap the inland end instead of cutting a vertical face through the path.
    g.save();g.beginPath();g.moveTo(380,554);g.lineTo(771,554);
    g.lineTo(776,599);g.lineTo(776,720);g.lineTo(380,720);g.closePath();g.clip();
    g.drawImage(pier,171,0,396,166,380,554,396,166);g.restore();
    // Stop short of the foam on the lower crop, tucking the loose stones under the first post.
    g.save();g.beginPath();g.moveTo(0,660);g.lineTo(399,660);g.lineTo(391,679);
    g.lineTo(407,694);g.lineTo(414,720);g.lineTo(0,720);g.closePath();g.clip();
    g.drawImage(shore,345,100,414,60,0,660,414,60);g.restore();
    // Irregular join follows the stones; the lower shelf continues past the HUD.
    g.save();g.beginPath();g.moveTo(0,top);g.lineTo(544,top);g.lineTo(544,699);
    g.lineTo(407,699);g.lineTo(372,top+150);g.lineTo(325,top+153);
    g.lineTo(280,top+149);g.lineTo(241,top+156);g.lineTo(202,top+149);
    g.lineTo(151,top+154);g.lineTo(116,top+150);g.lineTo(68,top+156);
    g.lineTo(31,top+150);g.lineTo(0,top+154);g.closePath();g.clip();
    g.drawImage(shore,480,0,544,171,0,top,544,171);g.restore();
   }else{
    g.drawImage(shore,-280,504,782,233);
    g.drawImage(pier,390,574,641,150);
   }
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
  ids[storyId]=maps.push({storyId,name,landingJob:job,music:job==='warrior'?'caldeon':'windhaven',width,height:720,groundY:574,
   harborWalk:step,harborFloor:floor,platforms:[],leafField,npcs,fieldLinks:Windhaven.linksFrom(storyId),
   min:10,range:'항구',skin:0,hp:1,xp:0,touch:0,goal:0})-1;
 }
 const gate='caldeonGate',city='caldeonCity',palace='caldeonPalace',dock='landing_warrior';
 // Atlas indices are stable across the field, dialogue and minimap.
 const belts=[88,82,88,82,88,83,83,79,82,85,95,83,85,84,82];
 const post=86,door=212,stop=308;
 const catalog=[
  ['caldeonGuard','수호병','', '',59,42,73,24],
  ['bran','브란','전사 교관','검을 쥔 손에 힘이 잔뜩 들어갔구나. 어깨부터 편하게 내려 봐. 그래야 상대의 움직임이 보인다.',58,38,54,61],
  ['lia','리아','정찰병','다리 아래 물살이 어제보다 빨라졌어. 상류를 한 번 더 살펴봐야겠어.',60,43,67,65],
  ['hagen','하겐','경비대장','성문을 지키는 일은 사람을 살피는 데서 시작하지. 오늘은 항구에서 올라오는 이들이 많군.',53,42,66,88],
  ['nora','노라','의무관','손바닥 좀 보여 주실래요? 물집이 잡히기 전에 검 손잡이에 천을 감아 두면 좋아요.',54,42,53,63],
  ['otto','오토','기관사','배가 닿을 때마다 부두의 짐을 실어 나르느라 바퀴가 쉴 틈이 없다니까!',47,39,71,53],
  ['finn','핀','광부','이 파란 결정 말이야? 갱도 안에서 등불을 끄면 별처럼 반짝여. 처음 봤을 땐 나도 한참을 바라봤지.',59,40,65,27],
  ['maren','마렌','기록관','지금 이 거리에도 한때는 성벽이 있었답니다. 오래된 지도에만 그 흔적이 남아 있지요.',56,43,57,45],
  ['tomas','토마스','전령','왕성에서 항구까지 편지를 나르고 있어요. 아, 이번 배는 아직 안 떠났죠?',60,39,59,61],
  ['weaponMerchant','셀린','무기 상점','검을 고를 때는 손잡이도 살펴보세요. 손에 꼭 맞아야 오래 휘둘러도 편하거든요.',56,42,76,52],
  ['armorMerchant','루벤','방어구 상점','갑옷을 입고 팔을 한번 들어 보세요. 어깨를 편하게 돌릴 수 있어야 좋은 갑옷이지요.',45,34,64,64],
  ['blacksmith','브루노','대장장이','쇠가 달아오르면 빛깔이 시시각각 달라지지. 저 주홍빛이 보이나? 바로 지금 망치를 내리치는 거야.',47,36,75,50],
  ['gatherer','로제','약초꾼','장터에 오니 바구니 속 별꽃이 활짝 피었네요. 향이 궁금하면 살짝 맡아 보세요.',65,40,25,56],
  ['explorer','에릭','탐험가','칼데온에 처음 왔나? 저쪽 돌다리를 건너면 동문이야. 난 다음 배를 기다리는 중이지.',56,42,72,61],
  ['royalCommander','수호단장','','저 문에 새겨진 잎사귀가 보이나? 왕궁을 지키는 우리도 처음엔 저 잎 하나를 가슴에 달고 서약했지.',55,41,62,81]
 ].map(([npcId,npcName,role,line,eyeX,eyeY,shineX,shineY],frame)=>
  ({npcId,npcName,role,line,frame,eyeX,eyeY,shineX,shineY}));
 // The catalog only defines art, motion and lines. Spawning is explicit.
 function placeResident(npcId,map,x){
  const entry=catalog.find(n=>n.npcId===npcId);
  if(!entry)throw new Error('Unknown Caldeon resident: '+npcId);
  return {...entry,map,x,y:574};
 }
 const guard=placeResident('caldeonGuard',gate,post);
 const royal=placeResident('royalCommander',palace,900);
 const residents=[guard,royal];
 const residentLabel=n=>n.role?n.npcName+' · '+n.role:n.npcName;
 const counters=[
  ['blacksmith',3340,'windhaven_smith'],
  ['weaponMerchant',3900,'windhaven_weapon'],
  ['armorMerchant',4530,'windhaven_armor'],
  ['nora',6260,'caldeon_potion']
 ].map(([id,x,target])=>{
  const npc=placeResident(id,city,x);
  if(id==='nora')Object.assign(npc,{role:'잡화상점',line:'긴 길을 걸어오셨군요. 체력과 마나를 채울 물약을 준비해 뒀어요.'});
  residents.push(npc);
  return {scene:city,x,y:npc.y,target,name:residentLabel(npc),rangeX:83,rangeY:20,npc};
 });
 const milly={npcId:'caldeonMilly',npcName:'밀리',role:'',map:city,x:2040,y:574,
  line:'저기, 기사님들 훈련하는 거 봤어요? 나도 매일 여기서 발맞춰 걷는 연습을 해요. 하나, 둘! 하나, 둘!'};
 residents.push(milly);
 const errandCast=[placeResident('tomas',city,2730),placeResident('gatherer',city,7110)];
 function syncErrands(npcs){
  const visible=p.level>=13;
  if(visible===npcs.includes(errandCast[0]))return;
  if(visible)npcs.push(...errandCast);
  else for(const n of errandCast)npcs.splice(npcs.indexOf(n),1);
 }
 let millyArt;
 const watch=[
  [460,'저 사자상의 날개 끝을 보세요. 해가 질 때면 황금빛으로 물든답니다.'],
  [660,'교대 종이 울려도 다음 사람이 자리를 잡기 전엔 한 발짝도 움직이지 않습니다.'],
  [1140,'단장님께 볼일이 있으십니까? 붉은 융단 앞에 계십니다.'],
  [1340,'시가지로 돌아가시려면 오른쪽 정원 끝으로 가시면 됩니다.']
 ];
 watch.forEach(([x,line],i)=>residents.push({...guard,map:palace,x,line,npcId:'royalGuard'+i,phase:i+1}));
 let atlas;
 function actors(){
  if(!atlas){atlas=new Image();atlas.src='assets/story/caldeon/actors.webp'}
  return atlas;
 }
 // Split the spear at the gauntlet so the entire shaft pivots with the grip.
 function levelSpear(g,t,outer){
  g.save();g.translate(25,-70);g.rotate(t*(outer?1.68:1.55));
  const reach=55+t*(outer?138:58);
  g.drawImage(atlas,70,42,7,22,-3,-reach+22,7,reach-22);
  g.drawImage(atlas,67,16,13,24,-6,-reach,13,24);
  g.drawImage(atlas,70,80,7,64,-3,0,7,69);
  g.restore();
  g.drawImage(atlas,66,68,14,12,18,-76,14,12);
 }
 function drawChief(g,x,face,stride){
  const bob=Math.round(Math.abs(stride)*3);
  g.save();g.translate(x,574);g.scale(face,1);
  g.fillStyle='#29162555';g.beginPath();g.ellipse(0,0,25,4,0,0,Math.PI*2);g.fill();
  // Alternate the two boots beneath the hem while the mantle follows the torso.
  for(const side of [-1,1]){
   const left=side<0?32:50,dx=Math.round(side*stride*9),lift=Math.max(0,side*stride)*6;
   g.drawImage(atlas,288+left,118,21,26,left-48+dx,-26-bob,21,26+bob-lift);
  }
  g.drawImage(atlas,288,0,96,120,-48,-144-bob,96,120);
  g.drawImage(atlas,288+9,120,23,13,-39,-24-bob,23,13);
  g.restore();
 }
 function drawResidents(g,list,view,span,time,kyleSheet){
  if(!atlas?.naturalWidth)return;
  for(const n of list){
   const pose=n.map===palace?meeting?.pose:null;
   const outer=n.phase===1||n.phase===4;
   // The inner pair closes first. The outer pair covers the gaps a beat later.
   const aim=ease(((pose?.aim||0)-(outer ? .22 : 0))/.78);
   const rankX=962+(n.x<900?-1:1)*(outer?290:170);
   const x=n.phase?Math.round(n.x+(rankX-n.x)*aim):n.x;
   const y=n.y;
   const margin=aim?220:100;
   if(x<view-margin||x>view+span+margin)continue;
   if(n===milly){
    if(!millyArt?.naturalWidth)continue;
    g.save();g.translate(x,y);if(p.x<x)g.scale(-1,1);
    g.fillStyle='#29162555';g.beginPath();g.ellipse(0,-1,15,3,0,0,Math.PI*2);g.fill();
    const rise=!quiet&&Math.sin((time||0)*2.6)>.15?1:0;
    g.drawImage(millyArt,-19,-82-rise,34,82+rise);g.restore();
    if(!StoryDialogue.active()&&!StoryEvents.active())Story.npcName(g,n.npcName,x,y-99,undefined,residentBadge(n));
    continue;
   }
   if(n.npcId==='kyle'){
    g.fillStyle='#24152460';g.beginPath();g.ellipse(x,y-1,22,4,0,0,Math.PI*2);g.fill();
    drawKyle(g,kyleSheet,0,x,y,p.x<x);
    if(!StoryDialogue.active()&&!StoryEvents.active())Story.npcName(g,n.npcName,x,430,undefined,residentBadge(n));
    continue;
   }
   const i=n.frame,sx=i%7*96,sy=Math.floor(i/7)*144;
   const still=quiet&&n.map!==city;
   const clock=still?0:(time||0)+i*1.73+(n.phase||0)*.79;
   const pulse=Math.sin(clock*(1.68+i%5*.13));
   const rise=still?0:pulse>.75?2:pulse>-.24?1:0;
   const turn=quiet?0:Math.sin(clock*1.19)>.64?1:0;
   g.save();g.translate(x,y);
   const watchingChief=n.npcId==='royalCommander'&&pose?.chiefX!=null;
   if(n.phase?n.x>900:watchingChief||p.x<n.x)g.scale(-1,1);
   if(g.beginPath){
    g.beginPath();g.ellipse(0,-1,22,4,0,0,Math.PI*2);g.fillStyle='#24152460';g.fill();
   }
   // Keep soles and legs planted. Move the upper sprite in whole pixels at the belt.
   const belt=belts[i];
   const width=n.phase&&aim?68:96;
   g.drawImage(atlas,sx,sy+belt,width,144-belt,-48,belt-144,width,144-belt);
   g.drawImage(atlas,sx,sy,width,belt+rise,-48+turn,-144-rise,width,belt+rise);
   if(n.phase&&aim)levelSpear(g,aim,outer);
   if(!still&&g.fillRect&&!(n.phase&&aim)){
    const t=clock%(3.5+i%4*.39);
    if(t<.13){
     g.fillStyle=i===11?'#a86645':'#edb47f';g.fillRect(n.eyeX-50+turn,n.eyeY-146-rise,4,4);
     g.fillStyle='#48281f';g.fillRect(n.eyeX-50+turn,n.eyeY-144-rise,4,1);
    }
    // A glint on each character's own tool, pin or visor.
    const glint=(clock+1.4)%(4.7+i%5*.31);
    if(!quiet&&glint<.46){
     const r=Math.round(Math.sin(glint*Math.PI/.46)*3);
     const x=n.shineX-48+turn,y=n.shineY-144-rise;
     g.fillStyle=i===6?'#aafaff':'#fff4ad';g.fillRect(x-r,y,2*r+1,1);g.fillRect(x,y-r,1,2*r+1);
    }
   }
   g.restore();
   if(!pose&&!StoryDialogue.active()&&!(typeof StoryEvents!=='undefined'&&StoryEvents.active()))Story.npcName(g,residentLabel(n),n.x,430,undefined,residentBadge(n));
  }
 }
 // Only completed conversations persist. Poses belong to the current cutscene.
 const academy='caldeonAcademy',barracks='caldeonBarracks';
 const knight={...placeResident('hagen',academy,388),npcId:'knightCommander',npcName:'기사단장',role:'',
  line:'여기가 기사단 훈련소다. 어서 와라.'};
 function palaceStep(){
  const w=typeof p!=='undefined'&&journal();
  if(!w?.cityIntro)return -1;
  // Imported and F8 warriors may have a completed sword ceremony without
  // this spring. Match the patrol journal without changing the respawn point.
  if(p.job==='warrior'&&w.arrivedJob==='warrior'&&w.palaceStep===17)return 17;
  return p.story.springs?.active?.spring_caldeon?w.palaceStep||0:-1;
 }
 let meeting=null;
 const heroLine=(line,expression)=>({type:'say',who:'player',line,expression});

 const actor=(ms,update)=>({type:'actor',ms,update});
 function runMeeting(steps,next,pose=null){
  const hero=p,slot=activeCharacterSlot,map=p.map,book=journal();
  const scene=meeting={pose};
  StoryEvents.play(steps).then(result=>{
   if(meeting!==scene||hero!==p||slot!==activeCharacterSlot||book!==journal()||map!==p.map||!started||
      !['complete','skip'].includes(result))return;
   if(next===14){
    if(!takeBroom(book))return;
    book.atonementDust=0;
   }
   if(next===17&&(book.palaceStep!==16||p.job||p.level<10||book.arrivedJob!=='warrior'))return;
   book.palaceStep=next;
   if(next===15){
    loadMap(Story.ids[academy]);
    Object.assign(p,{x:948,y:GROUND,vx:0,vy:0,dir:-1});cam=cameraForPlayer();
   }
   if(next===17){
    book.broomEquipped=false;
    setFirstJob('warrior');
    p.equipment.weapon='greatsword';
    jobCooldowns={};jobEvents=[];jobFX=[];guardTime=0;selectedJob=null;skillTab='job';
    p.hp=maxHP();p.mp=maxMP();
    advancementStarted=performance.now();
    prepareChangedPlayerArt();
    academyCast(MAPS[map].npcs);
    refreshMenus();
    if(!window.LionOath)msg('1차 전직 완료 · 전사  /  대검 장착');
   }
   if(next===10)eastCast(MAPS[map]);
   if(next===8||next===9){
    academyCast(MAPS[map].npcs);
    if(next===8)LeafChapter.populateDust();
   }
   if(next===3){
    if(!LeafChapter.escortToAcademy()){book.palaceStep=2;return}
   }else save();
   hud();
  }).finally(()=>{
   if(meeting!==scene)return;
   meeting=null;
   if(next===15&&p===hero&&p.map===map)MAPS[map].leafField.setNight(false);
   if(next===6&&p===hero&&slot===activeCharacterSlot&&p.map===map&&journal()===book)
    MAPS[map].leafField.setNight(book.palaceStep===5);
  });
  return true;
 }
 function afterSpring(){
  if(meeting||palaceStep()!==0||MAPS[p.map]?.storyId!==city||StoryEvents.active()||StoryDialogue.active()||
     p.y!==GROUND||Math.abs(p.vy)>.01||typeof action!=='undefined'&&action||
     window.LeafSprings?.snapshot()?.state==='activate')return;
  const merchant=MAPS[p.map].npcs.find(n=>n.npcId==='armorMerchant');
  return runMeeting([
   heroLine('샘에 등록은 했고…… 이제 어쩐다.','awkward'),
   heroLine('전사가 되려면 누구부터 찾아가야 하지?','neutral'),
   {type:'face',dir:p.x<merchant.x?1:-1},
   {type:'focus',x:merchant.x,y:440,zoom:1.08,ms:850},
   heroLine('아, 저기 방어구 가게가 있네. 주인한테 한번 여쭤보자.','happy'),
   {type:'focus',x:p.x,y:360,zoom:1,ms:700}
  ],1);
 }
 function armorDirections(counter){
  return counter?.scene===city&&counter.npc?.npcId==='armorMerchant'&&[0,1].includes(palaceStep());
 }
 function speakToArmorer(person){
  const book=journal(),hero=p,slot=activeCharacterSlot;
  StoryDialogue.open({id:'caldeon-armor-road',npc:person.npcName,npcId:person.npcId,caldeonFace:person.frame,
   fieldLines:[
    '어서 와! 잠깐만, 이 버클 하나만 채우고…… 됐다! 뭘 찾니?',
    {line:'@저, 전사가 되려고 칼데온에 왔는데요. 어디로 가야 하는지 좀 여쭤봐도 될까요?',expression:'awkward'},
    '아, 너도 그 아이들이구나! 여기까지 오느라 고생 많았지?',
    {line:'@……네. 감사합니다!',expression:'happy'},
    '마침 기사단에 갑옷을 보내는 참이야. 나랑 같이 가면……',
    '어머, 잠깐만요! 그 흉갑도 실어야죠! 마차 좀 세워 봐요!',
    '얘야, 저기 저 왕궁 쪽으로 가면 돼! 샘 옆에 난 길 보이지?',
    {line:'@네! 그런데 거기서 누구를……',expression:'startled'},
    '미안해, 마차가 벌써 떠나네! 꼭 멋진 전사가 되렴!'
   ]},'field',()=>{
    if(hero!==p||slot!==activeCharacterSlot||book!==journal()||MAPS[p.map]?.storyId!==city||
       palaceStep()!==1||Math.abs(p.x-person.x)>83)return;
    const portal=MAPS[p.map].fieldLinks.find(e=>e.to===palace);
    runMeeting([
     heroLine('……많이 바쁘신가 보네.','awkward'),
     {type:'face',dir:p.x<portal.x?1:-1},
     {type:'focus',x:portal.x,y:430,zoom:1.07,ms:650},
     heroLine('샘 옆에 난 길…… 저기구나. 일단 왕궁 입구로 가 봐야지.','determined'),
     {type:'focus',x:p.x,y:360,zoom:1,ms:500}
    ],2);
   });
  return true;
 }
 function audience(){
  const speech=(npc,line,expression)=>({speaker:npc.npcName,npcId:npc.npcId,caldeonFace:npc.frame,line,expression});
  const captain=(...args)=>speech(royal,...args),chief=(...args)=>speech(knight,...args);
  const hero=(line,expression)=>({speaker:'모험가',line,expression});
  const dialogue=(...lines)=>({type:'dialogue',lines});
  const pose={aim:0,chiefX:null,face:1,stride:0};
  const march=(a,b,t)=>{
   pose.chiefX=Math.round(a+(b-a)*t);pose.face=Math.sign(b-a);
   pose.stride=t===1?0:Math.sin((pose.chiefX-a)*Math.PI/37);
  };
  return runMeeting([
   {type:'walk',x:962,ms:Math.max(1,Math.abs(p.x-962)*5)},{type:'face',dir:-1},
   {type:'focus',x:900,y:455,zoom:1.12,ms:420},
   dialogue(
    hero('실례합니다. 방어구 상점에서 이쪽으로 가면 된다고……','neutral'),
    captain('거기, 멈춰라!','angry')
   ),
   actor(480,t=>pose.aim=t),{type:'wait',ms:260},
   {type:'focus',x:945,y:490,zoom:1.63,ms:300},
   dialogue(
    captain('곧 전하께서 이 문을 나서신다. 누가 널 이리로 보냈지?','serious'),
    hero('……전하요? 저는 전사가 되러 왔습니다. 여기가 훈련소로 가는 길 아닌가요?','startled'),
    captain('훈련소는 서쪽이다. 그런데 넌 왜 내 뒤의 문을 살피고 있었지?','serious'),
    hero('저 문이 열리면 교관님이 나오시는 줄 알았습니다.','awkward'),
    captain('우린 전하를 지키는 수호단이다. 네 말 한마디에 이 길을 내줄 순 없다. 물러서라.','serious')
   ),
   {type:'wait',ms:360},
   dialogue(
    hero('그럼 여기서 여쭙겠습니다. 어떻게 해야 저도 당신처럼 그 자리에 설 수 있습니까?','determined'),
    captain('……내 자리?','startled'),
    hero('그날 밤, 제가 자란 햇살잎 마을이 불탔습니다.','serious'),
    hero('매일 아침 제게 인사를 건네던 사람들이 제 눈앞에서 하나둘, 무참히 쓰러져 갔습니다.','sad'),
    hero('그리고…… 저를 키워 주신 옐레나 아주머니마저 제 곁에서 숨을 거두셨습니다.','holding-back-tears'),
    hero('전 아무것도 할 수 없었습니다. 그래서 이번엔 제가 그 자리에 서서, 소중한 사람들을 지키고 싶습니다.','determined')
   ),
   {type:'wait',ms:480},
   {type:'focus',x:670,y:435,zoom:1,ms:600},
   actor(1680,t=>march(106,534,t)),
   dialogue(
    chief('이게 무슨 일인가? 성문 앞에서 입단 면접이라도 보는 건가?','neutral'),
    captain('기사단장. 마침 잘 왔군. ……창을 거둬라.','neutral')
   ),
   actor(540,t=>{pose.aim=1-t;march(534,580,t)}),
   actor(900,t=>march(580,766,t)),
   {type:'focus',x:865,y:470,zoom:1.48,ms:420},
   dialogue(
    captain('행차를 앞두고 이 아이가 성문을 기웃거리더군. 전사 교관을 찾는다는데.','serious'),
    chief('아까 네가 한 말, 나도 들었다. 그 자리에 서려면 수도 없이 넘어져야 할 텐데.','serious'),
    hero('그럼 넘어질 때마다 다시 일어나는 법부터 배우겠습니다.','determined'),
    chief('허, 대답 한번 빠르구나.','proud'),
    captain('그래서, 자네가 맡겠나?','neutral'),
    chief('그래. 이 아이는 내가 데려가겠네. 전하의 호위를 부탁하네.','determined'),
    chief('따라오너라. 기사단 훈련소로 가자. 이번엔 길을 잘못 들 일은 없을 게다.','proud'),
    hero('네, 기사단장님!','happy')
   ),
   {type:'focus',x:900,y:410,zoom:1,ms:450},
   actor(360,t=>march(766,690,t)),
   {type:'walk',x:-112,exitLeft:true,ms:4880,update:t=>march(690,-238,t),follow:true},
   {type:'wait',ms:260},
   {type:'focus',x:900,y:482,zoom:1.75,ms:860},
   dialogue(
    captain('(저 꼬마…… 창끝이 코앞에 닿도록 눈 한 번 피하지 않았어.)','serious'),
    captain('(내 자리에 서고 싶다니. 저 아이 눈엔 내가 지키는 사람부터 보였던 건가.)','serious'),
    captain('(다음에 이 문을 지날 땐…… 이름을 물어봐야겠군.)','assessing')
   ),
   {type:'fade',opacity:1,ms:360}
  ],3,pose);
 }
 // Caldeon-Motions, 24 fps. Transparent margins trimmed to (24,112,208,104).
 // Sound clips are concatenated in the same order, with sample-accurate frame offsets.
 const dustClips={spawn:[0,24],idle:[24,48],hop:[72,24],flee:[96,24],sneeze:[120,30],hit:[150,16],break:[166,32]};
 const dustPath='assets/story/caldeon/dust';
 let dustSheet,dustBank,dustLoading,lastRustle=-10,lastStrike=-10;
 function loadDust(){
  if(!dustSheet){dustSheet=new Image();dustSheet.decoding='async';dustSheet.src=dustPath+'.webp'}
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
  if(bus&&!dustBank&&!dustLoading){
   dustLoading=fetch(dustPath+'.ogg').then(r=>r.arrayBuffer()).then(data=>bus.ac.decodeAudioData(data))
    .then(buffer=>{dustBank=buffer}).catch(()=>{}).finally(()=>{dustLoading=null});
  }
  return dustSheet;
 }
 function dustCue(name,m){
  if(!dustBank||document.hidden)return;
  const bus=leafSound.storyBus?.();
  if(!bus?.out||bus.ac.state!=='running')return;
  const {ac,out}=bus,now=ac.currentTime,d=Math.abs(m.x-p.x);
  const strike=name==='hit'||name==='break';
  if(strike?now-lastStrike<.06:d>500||now-lastRustle<(name==='idle'?6:1.35))return;
  if(strike)lastStrike=now;else lastRustle=now;
  const voice=ac.createBufferSource(),gain=ac.createGain(),[first,n]=dustClips[name];
  gain.gain.value=strike ? .45 : .15*Math.min(1,180/Math.max(1,d));
  voice.buffer=dustBank;voice.connect(gain);gain.connect(out);voice.start(0,first/24,n/24);
 }
 function dustPose(m,t){
  if(!m.alive)return ['break',32-m.death*24];
  if(m.dustHit!=null&&t-m.dustHit<16/24)return ['hit',(t-m.dustHit)*24];
  const age=t-(m.dustBorn??=t);
  if(age<1&&m.dustHit==null)return ['spawn',age*24];
  const phase=((age+10+m.dustIndex*1.37)%10)*24;
  if(phase<48)return ['idle',phase];
  if(phase<96)return ['hop',(phase-48)%24];
  if(phase<126)return ['sneeze',phase-96];
  if(phase<216)return ['idle',(phase-126)%48];
  return ['flee',phase-216];
 }
 function dustMove(m,t,dt){
  const [name]=dustPose(m,t);
  if(name!=='hop'&&name!=='flee')return;
  const dir=name==='flee'?Math.sign(m.x-p.x)||1:m.dustDir??(m.dustIndex%2?1:-1);
  const limit=55;
  m.x=Math.max(m.home-limit,Math.min(m.home+limit,m.x+dir*dt*(name==='hop'?48:96)));
  m.dustDir=Math.abs(m.x-m.home)>=limit?-dir:dir;
 }
 function drawDust(g,m,t,view,span){
  if(!m.dust)return false;
  if(m.x<view-104||m.x>view+span+104||!dustSheet?.naturalWidth)return true;
  const [name,frame]=dustPose(m,t),[first,n]=dustClips[name];
  if(name==='break'&&frame>=n)return true;
  if(m.dustClip!==name||frame<m.dustFrame)dustCue(name,m);
  m.dustClip=name;m.dustFrame=frame;
  const index=first+Math.max(0,Math.min(n-1,Math.floor(frame)));
  g.save();g.translate(Math.round(m.x),Math.round(m.y));
  if((name==='hit'||name==='break'?(m.hitDir??Math.sign(m.x-p.x))<0:m.dustDir>0))g.scale(-1,1);
  g.drawImage(dustSheet,index%8*208,Math.floor(index/8)*104,208,104,-104,-88,208,104);
  g.restore();return true;
 }
 function interview(){
  const hero=p,slot=activeCharacterSlot,book=journal();
  p.dir=p.x<knight.x?1:-1;
  StoryDialogue.open({id:'caldeon-knight-interview',npc:knight.npcName,npcId:knight.npcId,
   caldeonFace:knight.frame,alwaysShow:true,fieldLines:[
    {line:'성문 앞에선 창이 넷이나 끼어들었으니, 여기서 다시 묻자.',expression:'neutral'},
    {line:'넌 왜 전사가 되고 싶으냐?',expression:'serious'},
    {line:'@아까 말씀드린 대로, 제 힘으로 사람들을 지키고 싶습니다.',expression:'determined'},
    {line:'그래. 그런데 마을 얘기를 할 때부터 그 주먹은 왜 그렇게 꽉 쥐고 있지?',expression:'worried'},
    {line:'@……그날 밤, 옐레나 아주머니가 손을 좀 잡아 달라고 하셨어요.',expression:'sad'},
    {line:'@나중엔 제가 잡아 달라고 빌었습니다. 두 손을 다 펴서 내밀었는데…… 더는 잡아 주지 않으셨어요.',expression:'holding-back-tears'},
    {line:'@마을도, 사람들도, 아주머니도…… 다 제 손을 떠났습니다. 우리 마을을 불태운 놈을 생각하면……',expression:'angry'},
    {line:'@제 손으로 복수할 겁니다. 그놈이 어디로 도망치든 끝까지 쫓아갈 겁니다.',expression:'angry'},
    {line:'끝까지라…… 그럼 한 가지 더 묻지.',expression:'serious'},
    {line:'그놈이 네 눈앞에서 달아난다. 그런데 네 등 뒤에서 아이 하나가 살려 달라고 운다. 어쩌겠느냐?',expression:'serious'},
    {line:'@……이번에 놓치면 다시는 못 잡을지도 모릅니다. 잠깐이면……',expression:'awkward'},
    {line:'그 잠깐 사이에 아이가 죽으면!',expression:'angry'},
    {line:'그때 돌아와서 누구한테 무슨 말을 할 테냐?',expression:'disappointed'},
    {line:'@저는……',expression:'awkward'},
    {line:'네가 복수하고 싶은 마음까지 꾸짖는 게 아니다.',expression:'serious'},
    {line:'그 아이더러 네 복수가 끝날 때까지 기다리라니, 그게 네가 말한 전사냐!',expression:'angry'},
    {line:'@……아닙니다.',expression:'guilty'},
    {line:'넌 아직 전사가 될 자격이 없다.',expression:'disappointed'},
    {line:'검은 집어넣어라. 가서 훈련소 청소나 하고 와.',expression:'serious'},
    {line:'@……청소요?',expression:'startled'},
    {line:'그래. 훈련을 마치고 돌아온 녀석들이 맨발로 다닐 곳이다. 바닥에 박힌 가시 하나도 남기지 마라.',expression:'neutral'},
    {line:'자, 이 빗자루를 받아라. 오른쪽에 있는 기사단 생활관부터다.',expression:'serious'},
    {line:'먼지구름에 칼을 휘둘러 봐야 도로 뭉칠 뿐이야. 빗자루를 손에 들고 세 번씩 쓸어 내거라.',expression:'serious'},
    {line:'@……예, 단장님.',expression:'guilty'}
   ]},'field',()=>{
    if(!started||hero!==p||slot!==activeCharacterSlot||book!==journal()||MAPS[p.map]?.storyId!==academy||
       palaceStep()!==3||Math.abs(p.x-knight.x)>83)return;
    book.palaceStep=4;p.dir=1;
    save();hud();
    msg('빗자루를 받았다. 인벤토리 장비 탭에서 더블 클릭해 장착하자.');
   });
  return true;
 }
 const rival={map:academy,x:1060,y:574,npcId:'kyle',npcName:'카일',role:'',
  line:'무기 챙겨서 동쪽 성벽 입구로 와. 항구 쪽 말고, 평원으로 나가는 문이야.'};
 const thought=(line,expression)=>({speaker:'모험가',line,expression});
 const command=(line,expression)=>({speaker:knight.npcName,npcId:knight.npcId,caldeonFace:knight.frame,line,expression});
 const kyle=(line,expression)=>({speaker:rival.npcName,npcId:rival.npcId,line,expression});
 const exchange=(...lines)=>({type:'dialogue',lines});
 function academyCast(npcs){
  npcs.length=0;
  const step=palaceStep();
  if(step===9)npcs.push({...knight,x:696,line:'허락은 했다. 둘이서 가는 이유를 잊지 마라.'},rival);
  else if(step>=17)npcs.push({...knight,x:788,line:'어깨에 힘이 들어가거든, 오늘 아침을 떠올리거라.'});
  else if(step===16)return;
  else if(step>=3&&step!==8&&step!==15)npcs.push(knight);
 }

 function takeBroom(book){
  if(p.gear?.equipped?.blade){
   const live=StoryLedger.session(p,activeCharacterSlot);
   if(!live?.model.unequip('blade'))return false;
   live.bonus=null;
   p.hp=Math.min(p.hp,maxHP());p.mp=Math.min(p.mp,maxMP());
  }
  book.broomEquipped=true;
  return true;
 }
 function reckoning(){
  if(p.y!==GROUND||action||StoryEvents.active())return false;
  const x=knight.x+140;
  return runMeeting([{type:'walk',x,ms:Math.abs(p.x-x)*5,follow:true},{type:'face',dir:-1},exchange(
   command('보고해라.','neutral'),
   thought('……클로버 토끼 열다섯 마리, 솜털토끼 열다섯 마리를 토벌했습니다.','neutral'),
   command('마리엔은?','neutral'),
   thought('……예?','neutral'),
   command('그 사람이 지금 어떤지 묻고 있다!','angry'),
   thought('의무실로 옮겨졌다고만…… 들었습니다.','neutral'),
   command('토끼는 한 마리까지 세고 왔으면서, 네가 지켜야 했던 사람이 살았는지 죽었는지는 모르겠다는 게냐!','angry'),
   command('카일이 비명을 듣고 돌아설 때, 너도 들었느냐?','serious'),
   thought('……네. 들었습니다.','neutral'),
   command('그런데 왜 가지 않았지?','serious'),
   thought('다섯 마리가 남아 있었습니다. 카일 혼자서도 충분할 거라고……','neutral'),
   command('그럼 그 다섯 마리를 놓치면 무슨 일이 벌어지느냐?','neutral'),
   thought('……다시 잡으면 됩니다.','neutral'),
   command('그래. 그럼 네가 놓친 사람은 어디 가서 다시 구해 올 테냐!','angry'),
   thought('……','neutral'),
   command('네가 무슨 일을 겪었는지는 안다. 허나 그날 네가 잃은 사람들 핑계로 오늘 들은 비명을 외면하지 마라.','serious'),
   command('검은 내려놔라. 자, 다시 이 빗자루를 받아라.','serious'),
   command('생활관을 쓸면서 생각해 봐라. 그때 네가 정말로 놓치기 싫었던 게 뭐였는지.','neutral'),
   thought('……네, 단장님.','neutral')
  )],14);
 }
 function evening(){
  const pose={visit:true,x:160,walking:false,idle:new Image(),walk:new Image()};
  pose.idle.src='assets/story/caldeon/kyle.webp';pose.walk.src='assets/story/caldeon/kyle-walk.webp';
  const field=MAPS[p.map].leafField;
  return runMeeting([
   {type:'walk',x:960,ms:Math.max(1,Math.abs(p.x-960)*4.8),follow:true},
   {type:'face',dir:-1},{type:'focus',x:875,y:482,zoom:1.25,ms:510},
   actor(2650,t=>{pose.x=160+t*644;pose.walking=t<1}),
   exchange(
    kyle('……또 검 대신 빗자루냐? 그 솜씨면 내일쯤 생활관 바닥에 구멍 나겠는데.','neutral'),
    thought('카일. 팔은 좀 어때?','neutral'),
    kyle('이 정도야 뭐. 마리엔 씨도 방금 눈을 뜨셨어.','neutral'),
    thought('……다행이다.','neutral'),
    kyle('넌 저녁도 안 먹었다며. 단장님한테 얼마나 깨졌길래 그래?','neutral'),
    thought('나, 비명을 듣고도 몇 마리 남았는지부터 셌어.','neutral'),
    thought('다 잡고 돌아가서 네가 놀라는 얼굴을 보고 싶었나 봐.','neutral'),
    thought('카일한테 맡기면 된다고 생각하니까, 그냥 계속 벨 수 있더라.','neutral'),
    thought('……오늘 같은 내가 검을 들 자격은 없어.','serious'),
    kyle('……오늘은 그렇다 치고. 내일도 그럴 셈이야?','neutral'),
    thought('……','neutral'),
    kyle('다음에 내가 먼저 뛰면, 그때는 좀 따라와. 나도 뒤를 맡길 놈 하나쯤은 있어야지.','serious'),
    kyle('네 몫은 식당에 남겨 뒀어. 식기 전에 가라.','neutral'),
    thought('카일. ……고마워.','neutral'),
    kyle('됐어. 내일 아침에 네가 쓰러지면 네 구역까지 내가 쓸어야 하잖아.','neutral')
   ),
   {type:'fade',opacity:1,ms:1050},actor(450,()=>{field.setNight(true);pose.gone=true}),
   {type:'wait',ms:760}
  ],15,pose);
 }
 function morning(){
  const pose={morning:true,chiefX:210,face:1,stride:0};
  const file='assets/story/caldeon/LittleLeaf-Four-Seasons-'+(custom.gender==='female'?'Female':'Male')+'.mp4';
  if(!takeBroom(journal()))return false;
  Object.assign(p,{x:948,y:GROUND,dir:-1,vx:0,vy:0});cam=cameraForPlayer();
  return runMeeting([
   {type:'fade',opacity:1,ms:1},{type:'focus',x:857,y:478,zoom:1.24,ms:1},
   {type:'fade',opacity:0,ms:1180,sweeping:true},
   {...actor(2940,t=>{
    pose.chiefX=210+578*t;pose.stride=t===1?0:Math.sin(16*Math.PI*t);
   }),sweeping:true},
   exchange(
    command('아직 기상 나팔도 안 울렸는데 벌써 마당까지 나왔구나.','neutral'),
    command('……생각해 봤느냐?','neutral'),
    thought('네. 제가 놓치기 싫었던 건…… 제가 강해졌다는 걸 보여 줄 기회였습니다.','neutral'),
    thought('그날 마을에서 아무것도 못 했던 제가 아니라는 걸, 누군가 알아줬으면 했습니다.','neutral'),
    thought('그런데 어제 마리엔 씨도 제가 오기를 기다리셨을 텐데…… 전 또 그 자리에 없었습니다.','neutral'),
    command('그럼 오늘, 저 문 너머에서 다시 비명이 들린다면?','serious'),
    thought('뛰어가겠습니다.','serious'),
    command('아직 검을 돌려주지 않았는데도?','neutral'),
    thought('네. 다친 분을 업을 수도 있고, 도움을 부를 수도 있습니다.','neutral'),
    thought('……제가 할 수 있는 일이 없다고 지레 정하고 싶지 않습니다.','neutral'),
    command('그래. 그 말을 내가 믿을 수 있게 해 다오.','neutral'),
    command('그리고 저쪽 계단도 좀 봐라. 밤새 서리가 내려서 첫 순찰조가 미끄러지겠더구나.','neutral'),
    thought('모래는 벌써 뿌려 뒀습니다. 돌아오실 때쯤 한 번 더 살펴보겠습니다.','neutral'),
    command('……그래. 그럼 됐다.','neutral')
   ),
   {type:'fade',opacity:1,ms:850},{type:'leaf',x:948,ms:30000,src:file},
   {type:'wait',ms:260}
  ],16,pose);
 }
 function firstSword(){
  if(p.job||p.level<10||journal().arrivedJob!=='warrior'||!takeBroom(journal()))return false;
  Object.assign(p,{x:948,y:GROUND,dir:-1,vx:0,vy:0});cam=cameraForPlayer();
  window.LionOath?.prepare();
  const chief=(expression,line)=>command(line,expression);
  const hero=(expression,line)=>thought(line,expression);
  const hold=(hand,...steps)=>steps.map(step=>({...step,trainingHand:hand}));
  return runMeeting([
   ...hold('broom',
    {type:'fade',opacity:1,ms:1},{type:'focus',x:866,y:493,zoom:1.48,ms:1},
    {type:'fade',opacity:0,ms:1050},{type:'wait',ms:720},
    exchange(
     chief('serious','왼쪽 어깨. 조금만 내려 봐라.'),
     hero('neutral','단장님?! 언제부터 거기 계셨어요?'),
     chief('neutral','첫 번째로 휘두를 때부터. 방금 건 제법 날카롭더구나.'),
     hero('neutral','아…… 마당은 다 쓸었습니다. 정말입니다.'),
     chief('neutral','알고 있다. 일 년을 지켜봤는데, 그걸 모르겠느냐.'),
     chief('serious','이제 그 빗자루는 내려놓고, 이 검을 잡아 보거라.')
    )),
   ...hold('lower',{type:'wait',ms:520}),
   ...hold('empty',{type:'wait',ms:360}),
   ...hold('raise',{type:'wait',ms:720}),
   ...hold('sword',
    {type:'wait',ms:650},
    exchange(
     hero('neutral','……이렇게요?'),
     chief('neutral','그래. 이젠 어깨에 힘이 안 들어가는구나.'),
     chief('serious','하나만 묻자. 저 문 너머에서 비명이 들린다. 카일이 먼저 달려 나가면, 넌 어쩌겠느냐?'),
     hero('serious','같이 뛰겠습니다.'),
     hero('neutral','제가 그 녀석 뒤를 맡기로 했거든요.'),
     chief('happy','허허. 카일 녀석, 이제야 안심하고 등을 보이겠군.'),
     chief('happy','그 검은 네 것이다. 오늘부터 너는 칼데온의 전사다.'),
     hero('happy','네, 단장님!')
    ),{type:'wait',ms:380})
  ],17,{morning:true,chiefX:788,face:1,stride:0});
 }
 function reflection(){
  if(meeting||StoryEvents.active()||StoryDialogue.active()||p.y!==GROUND||Math.abs(p.vy)>.01||action)return;
  if(palaceStep()===14&&MAPS[p.map].storyId===barracks&&LeafChapter.dustTotal()===5){
   if(mobs.some(m=>m.dust&&(m.alive||m.death>0))||typeof floats!=='undefined'&&floats.some(f=>f.damage&&f.t>0))return;
   return evening();
  }
  if(MAPS[p.map].storyId===academy){
   if(palaceStep()===15)return morning();
   if(palaceStep()===16)return firstSword();
  }
 }
 function morningOrders(step){
  if(meeting||StoryEvents.active()||p.y!==GROUND)return false;
  p.dir=p.x<knight.x?1:-1;
  if(step===6)return runMeeting([exchange(
   thought('기사단장님, 좋은 아침입니다! 오늘은 어떤 훈련부터 하면 됩니까?','happy'),
   command('일찍 일어났구나. 그럼 어제 하던 것부터 마저 하자꾸나.','neutral'),
   thought('어제 하던 거라면…… 설마요.','startled'),
   command('생활관 청소다. 새벽에 순찰조가 돌아와서 바닥이 온통 흙투성이더구나.','serious'),
   thought('……네. 다녀오겠습니다.','awkward'),
   thought('(검 잡는 법보다 빗자루 잡는 법을 먼저 익히겠네. 그래도 어제보단 빨리 끝낼 수 있겠지.)','awkward')
  )],7);
  if(!roomClean())return false;
  return runMeeting([exchange(
   thought('생활관 청소 끝났습니다! 이번엔 침대 밑에 낀 흙까지 다 긁어냈습니다.','happy'),
   command('잘했다. 그럼 빗자루는 그대로 들고 있거라.','proud'),
   thought('……또 어디를 쓸면 됩니까?','awkward'),
   command('바로 여기다. 훈련소 바닥에 모래가 굴러다니면 발을 디딜 때 미끄러진다.','serious'),
   thought('네에…… 알겠습니다.','awkward'),
   thought('(내가 저기서 검을 휘두르면 누가 내 발밑도 쓸어 주려나. 에휴, 얼른 끝내자.)','awkward')
  )],8);
 }
 // One painted 304px cell per pose. Anchors use the soles, not the sword bounds.
 const impactAt=1190,drillEnd=2710;
 // Start (ms), world position, local pivot (px on the half-size frame).
 const kyleFrames=[
  [0,1018,76],[175,1018,61],[330,1018,84],[452,1015,85],
  [563,1014,84],[694,1008,86],[845,1006,88],[1010,1024,76],
  [1085,1057,74],[1140,1090,62],[impactAt,1119,54],[1310,1122,59],
  [1420,1126,63],[1740,1105,68],[1980,1076,67],[2210,1060,75]
 ];
 function kylePose(ms){
  let i=kyleFrames.length-1;
  while(i&&ms<kyleFrames[i][0])i--;
  return i;
 }
 function drawKyle(g,sheet,i,x,y,left){
  if(!sheet?.naturalWidth)return;
  g.save();g.translate(x,y);
  if(left)g.scale(-1,1);
  g.drawImage(sheet,i%4*304,Math.floor(i/4)*304,304,304,-kyleFrames[i][2],-150,152,152);
  g.restore();
 }
 function drillTarget(g,target,elapsed){
  const t=Math.min(1,Math.max(0,(elapsed-80)/710));
  g.save();g.translate(1190,0);
  g.fillStyle='#30182566';g.beginPath();g.ellipse(0,0,36,5,0,0,Math.PI*2);g.fill();
  const draw=()=>drawFieldAtlas(g,target,552,2,62,152,212,-57,-159,114,159);
  if(elapsed<0)draw();
  else{
   for(const top of [false,true]){
    g.save();
    if(top){
     g.translate(106*t,-68+42*t*t-43*Math.sin(Math.PI*t));g.rotate(t*1.84);g.translate(0,68);
     g.globalAlpha=Math.min(1,(1-t)*6);
    }
    g.beginPath();g.moveTo(-60,-109);g.lineTo(60,-27);
    g.lineTo(60,top?-165:1);g.lineTo(-60,top?-165:1);g.closePath();g.clip();
    draw();
    g.strokeStyle=t<.32?'#fff9ae':'#dc9e4c';g.lineWidth=5;
    g.beginPath();g.moveTo(-60,-109);g.lineTo(60,-27);g.stroke();g.restore();
   }
  }
  g.restore();
 }
 function drillSlash(g,dt){
  if(dt< -50||dt>820)return;
  const fade=Math.max(0,1-Math.max(0,dt-95)/240);
  if(fade){
   g.save();g.translate(1100,-68);
   const progress=Math.min(1,(dt+50)/50),end=-1.21+1.19*progress+Math.max(0,Math.min(1,(dt-80)/80))*.87;
   const span=1.85*progress*fade;
   g.globalAlpha=fade*(quiet ? .52 : 1);
   for(const [r,width,color] of [[132,39,'#ff601939'],[124,29,'#ff9332bb'],[120,18,'#ffe57b'],[116,10,'#fffef0'],[94,3,'#fff9c0'],[137,2,'#ffda66']]){
    g.fillStyle=color;g.beginPath();
    for(let i=0;i<=36;i++){
     const u=i/36,a=end-span*(1-u),radius=r-48*(1-u);
     g.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);
    }
    for(let i=36;i>=0;i--){
     const u=i/36,a=end-span*(1-u),radius=r-48*(1-u)-width*u;
     g.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);
    }
    g.closePath();g.fill();
   }
   g.restore();
  }
  if(dt<0)return;
  g.save();g.translate(1190,-68);
  if(fade){
   g.save();g.rotate(.6);g.globalAlpha=fade;
   for(const [size,w,c] of [[172,14,'#ff912058'],[159,5,'#ffdd6d'],[140,2,'#fffef4']]){
    g.fillStyle=c;g.beginPath();g.moveTo(-size,-1);g.lineTo(-w,-w);g.lineTo(0,-w*4);
    g.lineTo(w,-w);g.lineTo(size,1);g.lineTo(w,w);g.lineTo(0,w*4);g.lineTo(-w,w);g.closePath();g.fill();
   }
   g.restore();
  }
  for(let i=0;i<54;i++){
   const u=Math.max(0,dt-60)/(450+i%9*45);
   if(u>=1)continue;
   const a=i*2.4,r=(44+i%12*11)*u;
   const y=r*Math.sin(a)-132*u+211*u*u;
   if(y>88)continue;
   g.save();g.globalAlpha=Math.min(1,5*(1-u));g.translate(r*Math.cos(a)+u*63,y);
   g.rotate(a+u*7);g.fillStyle=['#fff6a2','#e99335','#fffdea','#9a4a15'][i%4];
   g.fillRect(0,0,4+i%13,2+i%3);g.restore();
  }
  g.restore();
 }
 function drawDrill(g,target,sheet,pose){
  if(!atlas?.naturalWidth||!target?.naturalWidth)return;
  const ms=pose?.cut||0,dt=ms-impactAt;
  const i=kylePose(ms),x=kyleFrames[i][1];
  g.save();g.translate(0,574);
  g.fillStyle='#35152760';g.beginPath();g.ellipse(x,0,i>=7&&i<=13?44:22,4,0,0,Math.PI*2);g.fill();
  drillTarget(g,target,dt);
  drawKyle(g,sheet,ms>=2500?0:i,x,0,ms>=2500);
  drillSlash(g,dt);
  g.restore();
  if(pose?.chiefX!=null)drawChief(g,pose.chiefX,pose.face,pose.stride);
 }
 function rivalScene(){
  if(meeting||palaceStep()!==8||MAPS[p.map]?.storyId!==academy||LeafChapter.dustTotal()!==5||
     StoryEvents.active()||StoryDialogue.active()||p.y!==GROUND||Math.abs(p.vy)>.01||
     typeof action!=='undefined'&&action)return false;
  // The cutscene pauses combat, including the dust's 32-frame exit and hit numbers.
  if(mobs.some(m=>m.dust&&!m.alive&&m.death>0)||
     typeof floats!=='undefined'&&floats.some(f=>f.damage==='monster'&&f.t>0))return false;
  const pose={cut:0,chiefX:null};
  const advance=t=>{
   const ms=t*drillEnd;
   if(typeof leafSound!=='undefined'){
    if(pose.cut<1080&&ms>=1080)leafSound.play?.('adventurerSwordSwing');
    if(pose.cut<impactAt&&ms>=impactAt)leafSound.play?.('hit');
   }
   pose.cut=ms;
  };
  return runMeeting([
   ...(p.x>885?[{type:'walk',x:860,ms:(p.x-860)*4,follow:true}]:[]),
   {type:'face',dir:1},{type:'focus',x:1110,y:468,zoom:quiet?1.65:2,ms:510},
   actor(drillEnd,advance),{type:'wait',ms:160},
   {type:'focus',x:950,y:481,zoom:1.24,ms:460},
   {type:'walk',x:860,ms:Math.max(1,Math.abs(p.x-860)*4),follow:true},{type:'face',dir:1},
   exchange(
    kyle('입 벌리고 있으면 먼지 다 들어간다.','sarcastic'),
    thought('……단 한 번에 저걸 다 벤 거야?','startled'),
    kyle('왜? 두 번씩이나 휘둘러야 할 것 같았어?','sarcastic'),
    kyle('넌 그 빗자루로 무슨 검술을 배우는 중이야? 침대 밑 찌르기?','sarcastic'),
    thought('웃기지 마! 나도 검만 있으면……!','angry'),
    thought('(아, 진짜 얄미워. 그런데…… 발을 내딛는 걸 봤을 땐 이미 베고 있었어.)','awkward'),
    thought('(나도 저렇게 휘둘러 보고 싶다. 딱 한 번만이라도.)','determined')
   ),
   {type:'focus',x:852,y:478,zoom:1.26,ms:280},
   actor(1360,t=>{pose.chiefX=374+322*t;pose.face=1;pose.stride=t===1?0:Math.sin(10*Math.PI*t)}),
   {type:'face',dir:-1},
   exchange(
    command('카일! 여기 있었구나. 보리여울에서 급히 사람을 보내 달라는 전갈이 왔다.','worried'),
    kyle('옆 마을에서요? 바로 다녀오겠습니다.','serious'),
    command('혼자 가지 마라. 둘이 한 조다. 같이 갈 사람을 한 명 데려가거라.','serious'),
    kyle('지금 남은 건 저뿐인데요. 아침에 마지막 조까지 전부 임무를 나갔습니다.','awkward'),
    thought('제가 가겠습니다!','determined'),
    command('안 된다.','serious'),
    thought('아직 검을 가르쳐 주시지도 않았잖아요. 제가 뭘 할 수 있는지 한 번만 봐 주세요!','determined'),
    command('그래서 안 된다는 거다. 마을 사람들 목숨이 걸린 일이다. 널 시험할 자리가 아니야.','serious'),
    kyle('그럼 제가 얘랑 가겠습니다.','determined'),
    thought('……뭐?','startled'),
    kyle('아무도 없는 것보단 낫잖습니까.','sarcastic'),
    kyle('아까 제가 발을 디딜 자리부터 쓸더군요. 투덜거리면서도요. 덕분에 마음 놓고 파고들었습니다.','bashful'),
    thought('(그걸 보고 있었어……?)','startled'),
    command('……카일. 네가 앞장서거라. 무슨 일이 있어도 혼자 뛰어들지 마라. 너도 마찬가지다.','worried'),
    thought('그럼…… 저도 같이 가도 되는 겁니까?','startled'),
    command('그래. 허락하마. 둘이 가서, 반드시 둘이 돌아오너라.','serious'),
    kyle('……설마 그 빗자루 들고 갈 생각은 아니지?','sarcastic'),
    thought('나도 무기 있어!','angry'),
    kyle('그럼 얼른 챙겨. 동쪽 성벽 입구에서 만나자. 항구 쪽으로 가면 안 기다려 준다?','sarcastic')
   )
  ],9,pose);
 }
 const east='caldeonEastGate',caravan='eastCaravan';
 const waiting={...rival,map:east,x:1340,line:'무기 챙겼지? 저쪽 나무 너머에 마차들이 서 있어.'};
 const driver={...placeResident('otto',caravan,806),npcId:'caravanDriver',npcName:'로웬',role:'마부',art:'rowen',
  line:'말들이 풀숲만 스쳐도 기겁을 해. 오늘은 바퀴에 고임목까지 받쳐 놨어.'};
 const trader={...placeResident('maren',caravan,1030),npcId:'caravanMaster',npcName:'마리엔',role:'상단장',art:'marien',
  line:'보리여울로 보낼 짐이 아직도 이렇게 쌓여 있네요.'};
 const theo={...driver,x:1370,npcId:'caravanTheo',npcName:'테오',art:'theo',role:'상인',line:'다리가 이래서야… 마차에 짐 하나 못 싣겠네.'};
 const escort={...rival,map:caravan,x:1210,line:'테오는 내가 볼게. 넌 길을 부탁해.'};
 // The two barracks reports use different saved masks. Use the same count as
 // the conversation and route hint. The outdoor drill advances on its own.
 const roomClean=()=>LeafChapter.dustTotal()===10;
 function residentBadge(n){
  if(n===milly){const state=window.LeafMilly?.badge();return state==='offer'?'sideOffer':state??null}
  const step=palaceStep();
  if(step===17&&n.npcId==='knightCommander'){
   const task=LeafChapter.patrol();
   return !task||task.stage===8&&!task.training15?null:task.ready?'report':task.stage?'active':'offer';
  }
  if(n===knight&&step===13)return 'report';
  if(n===knight&&(step===4||step===7))return roomClean()?'report':'active';
  if((step===1&&n.npcId==='armorMerchant')||(step===2&&n.npcId==='royalCommander'))return 'offer';
  if((step===3||step===6)&&n===knight)return 'offer';
  if((step===9&&n===waiting)||(step===10&&(n===driver||n===trader)))return 'offer';
  return window.LeafErrands?.badge(n)??null;
 }
 function eastCast(map){
  const step=palaceStep(),list=map.npcs;
  list.length=0;
  if(map.storyId===east){
   if(step===9)list.push(waiting);
   if(step===10)list.push({...waiting,x:265,line:'바로 앞이 교역마차 야영지야. 왼쪽으로 나가자.'});
  }else{
   if(step>=12&&p.level>=13){list.push(driver);return}
   if(step>=12||journal()?.rabbitScene==="camp")return;
   list.push(driver,trader,theo);
   if(step>=10)list.push(escort);
  }
 }
 function eastDraw(g,map,view,span,time,sheet,walk){
  const pose=meeting?.pose;
  g.save();g.translate(-view,0);
  if(map.storyId===east&&pose?.road){
   g.save();g.translate(pose.x,574);g.scale(-1,1);
   g.fillStyle='#24152460';g.beginPath();g.ellipse(0,-1,23,4,0,0,Math.PI*2);g.fill();
   if(pose.moving){
    const i=Math.floor(Math.abs(waiting.x-pose.x)/12)%8;
    g.drawImage(walk,i%4*280,Math.floor(i/4)*280,280,280,-79,-148,158,158);
   }else drawKyle(g,sheet,0,0,0,false);
   g.restore();
  }else if(map.storyId===caravan){
   for(const n of map.npcs)if(n.art){
    RabbitStory.person(g,n.art,n.x);
    if(!StoryDialogue.active()&&!StoryEvents.active())Story.npcName(g,n.npcName,n.x,430,undefined,residentBadge(n));
   }
   drawResidents(g,map.npcs.filter(n=>!n.art),view,span,time,sheet);
  }else drawResidents(g,map.npcs,view,span,time,sheet);
  g.restore();
 }
 function eastWalk(){
  if(p.y!==GROUND||Math.abs(p.vy)>.01||StoryEvents.active())return false;
  const pose={road:true,x:waiting.x,moving:false};
  const walk=(x,ms,...lines)=>({type:'walk',x,ms,lines,follow:true,update(t){
   pose.x=p.x-108;pose.moving=t<1;
  }});
  return runMeeting([
   {type:'walk',x:waiting.x+108,ms:Math.max(1,Math.abs(waiting.x+108-p.x)*5),follow:true},
   {type:'face',dir:-1},
   walk(1100,2600,kyle('자, 걸으면서 얘기하자. 저기 평원 끝에 마차들 보이지?','neutral')),
   walk(740,2700,thought('저렇게 많이? 보리여울에 장이라도 서는 거야?','startled'),
    kyle('반대야. 저 마차들, 사흘째 한 발짝도 못 움직이고 있어.','worried')),
   walk(373,2800,kyle('평원에 토끼 몬스터가 갑자기 불어났대. 길을 온통 뒤덮어서 교역마차가 지나갈 수가 없대.','serious'),
    thought('그래서 우리한테 토끼를 토벌해 달라고 한 거구나.','serious')),
   exchange(kyle('그래. 마차가 다시 다닐 수 있게 길을 뚫어 주는 거야. 먼저 야영지에서 상단장 얘기를 들어 보자.','determined'))
  ],10,pose);
 }
 function offerCaravan(person){
  const hero=p,slot=activeCharacterSlot,book=journal();
  const speak=(n,line)=>({speaker:n.npcName,caldeonFace:n.frame,line});
  const greeting=speak(trader,'칼데온에서 오셨군요! 저는 상단장 마리엔입니다. 이제야 한숨 돌리겠네요.');
  const wheel=speak(driver,'어제는 말이 놀라서 마차가 뒤집힐 뻔했어. 고삐를 놓쳤으면 큰일 날 뻔했지.');
  StoryDialogue.open({id:'caldeon-caravan-offer',npc:trader.npcName,npcId:trader.npcId,
   confirmLabel:'의뢰 수락',fieldLines:[
    ...(person===driver?[wheel,greeting]:[greeting,wheel]),
    thought('다치신 분은 없나요?','worried'),speak(driver,'테오가 말들을 진정시키다 다리를 다쳤어. 저기 앉아 있는 친구 말이야.'),
    kyle('어느 구간이 제일 심합니까?','serious'),
    speak(trader,'네잎풀 초원에는 클로버 토끼가, 그 너머 민들레 바람길에는 솜털토끼가 몰려 있어요.'),
    speak(trader,'마차가 지나갈 수 있도록 클로버 토끼 15마리와 솜털토끼 15마리를 토벌해 주시겠어요?')
   ]},'field',()=>{
    if(!started||p!==hero||slot!==activeCharacterSlot||journal()!==book||MAPS[p.map]?.storyId!==caravan||
       palaceStep()!==10||Math.abs(p.x-person.x)>83)return;
    book.palaceStep=11;book.rabbitKills={clover:0,fluff:0};delete book.rabbitScene;save();hud();
    StoryDialogue.open({id:'kyle-wager',npc:'카일',npcId:'kyle',fieldLines:[
     kyle('난 여기서 다친 사람을 좀 봐줄게.','worried'),
     kyle('그렇게 검술에 자신 있다며? 토끼 서른 마리쯤은 혼자서도 거뜬하겠지?','sarcastic'),
     thought('당연하지! 눈 깜짝할 새에 다 잡고 올 테니까, 두고 봐!','determined')
    ]},'field',()=>{});
   });
  return true;
 }
 function eastFocus(place,step,map){
  const hunt=step===11,meet=step===9;
  if(meet&&place===east)return [waiting.x,574,'talk','카일과 대화'];
  if(step===10&&place===caravan)return [trader.x,574,'talk','상단장 마리엔과 대화'];
  const route={caldeonCommander:academy,caldeonBarracks:academy,caldeonYard:academy,
   caldeonAcademy:city,caldeonPalace:city,landing_warrior:gate,caldeonGate:city,caldeonCity:east,
   caldeonEastGate:caravan,eastCaravan:meet?east:'cloverMeadow',cloverMeadow:caravan,dandelionWay:'cloverMeadow'};
  if(map.prairie||place==='boriyeoul')route[place]=map.localLinks.find(edge=>edge.dir>0)?.to;
  if(step>=17){
   const task=LeafChapter.patrol();
   if(!task)return [];
   if(task.stage>=5&&!task.ready){
    const road=['cloverMeadow','dandelionWay','dewbrookMeadow','poppyHill','barleyFields','boriyeoul'];
    const here=road.indexOf(place),goal=road.indexOf(task.field);
    if(here===goal)return [];
    if(here>=0)route[place]=road[here+Math.sign(goal-here)];
   }else if(!task.stage||task.ready){
    if(place===academy)return [788,574,'talk',task.ready?'기사단장에게 보고하기':'기사단장과 대화'];
    Object.assign(route,{caldeonCity:academy,caldeonEastGate:city,eastCaravan:east});
   }else{
    if(task.field===place||task.stage===3&&(map.rabbit||map.prairie))return [];
    if(task.stage!==1)route.cloverMeadow='dandelionWay';
   }
  }else if(step===16&&place===academy)return [];
  else if(step>=12){
   if(step===13&&place===academy)return [knight.x,574,'talk','기사단장에게 보고하기'];
   if(step===14&&place===barracks)return [];
   Object.assign(route,{caldeonCity:academy,caldeonPalace:city,caldeonEastGate:city,eastCaravan:east});
   if(step===14)route[academy]=barracks;
   else if(place===academy)return [];
  }
  if(hunt&&journal().rabbitScene==='last'&&map.rabbit)return [];
  if(hunt&&(place==='cloverMeadow'||place==='dandelionWay')){
   const kills=journal().rabbitKills;
   if(place==='cloverMeadow'&&kills?.clover>=15&&kills?.fluff<15)route[place]='dandelionWay';
   else if(place!=='dandelionWay'||kills?.fluff<15||kills?.clover>=15)return [];
  }
  const link=(map.fieldLinks||map.localLinks||[]).find(e=>e.to===route[place]);
  return link?[link.x,574,'dropThrough',MAPS[Story.ids[link.to]].name+' 이동',true]:[];
 }
 const bedX=440;
 function reportCleaning(){
  const hero=p,slot=activeCharacterSlot,book=journal();
  p.dir=p.x<knight.x?1:-1;
  StoryDialogue.open({id:'caldeon-clean-report',npc:knight.npcName,npcId:knight.npcId,
   caldeonFace:knight.frame,alwaysShow:true,fieldLines:[
    {line:'@기사단장님! 생활관 청소를 마쳤습니다. 침대 밑까지 전부 쓸었습니다!',expression:'happy'},
    {line:'그래, 수고했다.',expression:'proud'},
    {line:'@그럼 이제 검을 잡아도 됩니까?',expression:'happy'},
    {line:'벌써 창밖이 캄캄하구나. 오늘은 늦었으니 생활관에 가서 자거라.',expression:'neutral'},
    {line:'문에서 제일 가까운 침대가 네 자리다.',expression:'neutral'}
   ]},'field',()=>{
    if(!started||p!==hero||slot!==activeCharacterSlot||journal()!==book||MAPS[p.map]?.storyId!==academy||
       palaceStep()!==4||Math.abs(p.x-knight.x)>83)return;
    book.palaceStep=5;p.dir=1;save();hud();
   });
  return true;
 }
 function patrolTalk(person,task){
  const hero=p,slot=activeCharacterSlot,book=journal(),here=p.map;
  const lines=[];
  if(!task.stage){
   lines.push(command('오늘부터 네게 동쪽 길의 순찰을 맡기겠다.','neutral'),
    command('먼저 네잎풀 초원에서 클로버 토끼 60마리를 토벌하고 돌아와라.','neutral'),
    thought('네, 단장님. 길을 지나는 사람들도 잘 살피겠습니다.','serious'));
  }else if(task.stage===3||task.stage===4){
   lines.push(command(task.ready?'13레벨이 됐구나. 수련을 게을리하지 않았군.':'아직 수련이 더 필요하다. 13레벨이 되면 다시 와라.',task.ready?'happy':'neutral'));
  }else if(task.training15){
   lines.push(command(task.ready?'15레벨을 달성했구나. 이제 네게 맡겨도 되겠어.':'아직 수련이 더 필요하구나. 15레벨이 되면 다시 찾아오너라.','neutral'));
  }else if(!task.ready){
   lines.push(command(task.name+'는 '+((task.total??60)-task.count)+'마리 남았구나. 다 마치고 돌아오너라.','neutral'));
  }else if(task.stage===5){
   lines.push(thought('이슬방울개구리 50마리를 토벌했습니다. 짐꾼들이 징검다리를 건너는 것까지 확인했습니다.','neutral'),
    command('잘했다. 그런데 다리를 건넌 수레들이 꽃바람 언덕에서 자꾸 짐을 떨어뜨린다는구나.','neutral'),
    command('수레를 뒤쫓는 꽃꼬리여우 55마리를 토벌하고 내게 돌아와 보고해라.','serious'));
  }else if(task.stage===6){
   lines.push(thought('꽃꼬리여우 55마리를 토벌했습니다. 이제 수레들이 무사히 언덕을 넘고 있습니다.','neutral'),
    command('그럼 이제 수확한 보리를 실어 올 수 있겠군. 남은 건 들녘이다.','neutral'),
    command('황금보리 들녘에서 보리깃꿩 60마리를 토벌해라. 마을에 들어가기 전에 여기로 돌아와 보고하도록.','serious'));
  }else if(task.stage===7){
   lines.push(thought('보리깃꿩 60마리를 토벌했습니다. 일꾼들이 다시 들녘으로 나왔습니다.','neutral'),
    command('수고했다. 네 덕분에 올해 첫 수확을 제때 마치겠구나.','happy'));
   if(!task.qualified)lines.push(command('마을로 보내기 전에 조금 더 수련해야겠다. 15레벨이 되면 내게 다시 오너라.','serious'),
    thought('네, 단장님. 더 단련하고 돌아오겠습니다.','neutral'));
  }else if(task.stage===1){
   lines.push(thought('네잎풀 초원의 클로버 토끼 60마리를 토벌했습니다.','neutral'),
    command('수고했다. 이번에는 초원 너머 민들레 바람길이다.','neutral'),
    command('솜털토끼 60마리를 토벌한 뒤 내게 보고해라.','neutral'));
  }else{
   lines.push(thought('민들레 바람길의 솜털토끼 60마리를 토벌했습니다.','neutral'),
    command('두 평원 모두 잘 살피고 왔구나. 수고했다.','happy'),
    command(task.qualified?'벌써 13레벨을 달성했군. 다음 임무를 맡길 수 있겠어.':'다음 임무를 맡기기 전에 조금 더 수련해라. 13레벨이 되면 다시 내게 오너라.','neutral'));
  }
  if((task.stage===2&&task.ready&&task.qualified)||([3,4].includes(task.stage)&&task.ready)){
   lines.push(command('보리여울 마을에서 전갈이 왔다. 첫 수확을 앞두고 짐꾼들이 징검다리를 건너지 못하고 있다더군.','neutral'),
    command('민들레 바람길 너머 이슬내 초원으로 가서 이슬방울개구리 50마리를 토벌해라.','neutral'),
    command('짐꾼들이 무사히 건너는지 확인하고 내게 돌아와 보고해라.','serious'),
    thought('네, 단장님.','neutral'));
  }
  if((task.stage===7&&task.ready&&task.qualified)||(task.training15&&task.ready)){
   lines.push(command('이제 보리여울 마을로 가거라. 황금보리 들녘을 지나면 마을 입구가 보일 게다.','neutral'),
    thought('네, 단장님. 다녀오겠습니다.','neutral'));
  }
  StoryDialogue.open({id:'academy-patrol-'+task.stage,npc:knight.npcName,npcId:knight.npcId,
   caldeonFace:knight.frame,fieldLines:lines,alwaysShow:true},'field',()=>{
    if(started&&p===hero&&slot===activeCharacterSlot&&journal()===book&&p.map===here&&p.hp>0&&
       Math.abs(p.x-person.x)<=83&&(!task.stage||task.ready))LeafChapter.finishPatrol(task);
   });
  return true;
 }
 function residentTalk(){
  if(!started||menuOpen||Story.paused||window.leafLoading||StoryDialogue.active()||p.hp<=0)return false;
  const map=MAPS[p.map];
  if(map.storyId===barracks&&palaceStep()===5&&Math.abs(p.x-bedX)<=83&&p.y===GROUND){
   if(meeting||StoryEvents.active()||typeof action!=='undefined'&&action)return false;
   return runMeeting([
    exchange(thought('하루라도 빨리 검을 잡고 강해지고 싶은데……','serious'),
     thought('내일은…… 검을 잡을 수 있을까……','worried')),
    {type:'fade',opacity:1,ms:1250},
    {...actor(4400,t=>{if(t>=.5)map.leafField.setNight(false)}),
     still:'assets/story/caldeon/sleep-'+(custom.gender==='female'?'female':'male')+'.webp'},
    {type:'fade',opacity:0,ms:1900},
    exchange(thought('……벌써 아침이네.','neutral'),
     thought('어제는 빗자루만 쥐었는데도 손바닥이 얼얼하네. 오늘은 진짜 검을 잡아 보는 거야!','happy'),
     thought('얼른 밖으로 나가서 기사단장님을 찾아뵙자!','determined'))
   ],6);
  }
  if(map.storyId===city&&!meeting&&!StoryEvents.active()&&window.LeafErrands?.takeLetter())return true;
  let person,range=Infinity;
  for(const n of map.npcs||[]){
   const dx=Math.abs(n.x-p.x);
   if(n.map===map.storyId&&dx<range&&dx<=(n===guard?132:83)&&Math.abs(n.y-p.y)<=20){person=n;range=dx}
  }
  if(!person)return false;
  if(person===guard)return guardTalk();
  if(!meeting&&person===waiting&&palaceStep()===9)return eastWalk();
  if(!meeting&&(person===trader||person===driver)&&palaceStep()===10)return offerCaravan(person);
  if(meeting)return true;
  if(window.LeafErrands?.talk(person))return true;
  if(person===milly&&window.LeafMilly)return LeafMilly.talk(person);
  if(person.npcId==='armorMerchant'){
   if(palaceStep()===0){afterSpring();return true}
   if(palaceStep()===1){
    if(p.y!==GROUND||Math.abs(p.vy)>.01||typeof action!=='undefined'&&action)return false;
    return speakToArmorer(person);
   }
  }
  if(person.npcId==='royalCommander'&&palaceStep()===2){
   if(p.y!==GROUND||Math.abs(p.vy)>.01||typeof action!=='undefined'&&action)return false;
   return audience();
  }
  if(person.npcId==='knightCommander'&&palaceStep()===17){
   const task=LeafChapter.patrol();
   if(task&&(task.stage<8||task.training15))return patrolTalk(person,task);
  }
  if(person===knight&&palaceStep()===13)return reckoning();
  if(person===knight&&palaceStep()===3){
   if(p.y!==GROUND||Math.abs(p.vy)>.01||typeof action!=='undefined'&&action)return false;
   return interview();
  }
  if(person===knight&&(palaceStep()===6||palaceStep()===7&&roomClean()))return morningOrders(palaceStep());
  if(person===knight&&palaceStep()===4&&roomClean())return reportCleaning();
  const {npcId,npcName,frame}=person;
  const line=person===knight&&palaceStep()===14?'생활관으로 가거라. 오늘은 네가 들은 비명을 잊지 말아라.':
   person===knight&&palaceStep()===7?'생활관부터 쓸고 오너라. 흙이 마르기 전에.':
   person===knight&&palaceStep()===5?'가서 푹 쉬어라. 생활관 문에서 가장 가까운 침대다.':
   person===knight&&palaceStep()===4?'생활관은 오른쪽이다. 맨발로 걸어도 좋을 만큼 깨끗이 쓸어 오너라.':person.line;
  const expression=npcId==='knightCommander'?({4:'serious',5:'neutral',7:'serious',9:'serious',14:'neutral',16:'neutral'})[palaceStep()]
   :npcId==='royalCommander'?'neutral':npcId==='kyle'?'serious':undefined;
  StoryDialogue.open({id:'caldeon-'+npcId,npc:npcName,npcId,caldeonFace:frame,fieldLines:[{line,expression}],alwaysShow:true},'field',()=>{});
  return true;
 }
 const approved=()=>!!journal()?.gatePermit;
 let inspection=null;
 function guardTalk(atGate=false){
  const hero=p,slot=activeCharacterSlot,record=journal();
  const present=()=>hero===p&&slot===activeCharacterSlot&&record&&record===journal()&&p.hp>0&&
    MAPS[p.map]?.storyId===gate&&Math.abs(p.y-guard.y)<=20;
  if(!started||!present()||menuOpen||Story.paused||StoryDialogue.active()||window.leafLoading)return false;
  if(!atGate){
   if(Math.abs(p.x-post)>132)return false;
   const line=approved()?'들어가라니까. 뒤에 사람 기다린다.':'볼일이 있으면 성문 앞으로 와. 여기서 서성거리지 말고.';
   StoryDialogue.open({id:'caldeon-post',npc:guard.npcName,npcId:guard.npcId,caldeonFace:guard.frame,fieldLines:[line]},'field',()=>{});
   return true;
  }
  if(approved()||Math.abs(p.x-door)>62)return false;
  // Stop outside the activation radius so a held key cannot carry the player through.
  Object.assign(p,{x:stop,dir:-1,vx:0,vy:0});
  const scene=inspection={hero,record,start:performance.now()};
  const fieldLines=[
   '거기, 멈춰. 어디를 그렇게 당당하게 들어가시나?',
   {line:'@전사 교관님을 뵈러 왔습니다. 바람결 마을의 레온 님이 이곳을 알려 주셨어요.',expression:'serious'},
   '교관을? 넌 또 무슨 사연인데?',
   {line:'@햇살잎 마을이 습격당했어요. 저를 키워 주신 분이 눈앞에서 쓰러지셨는데…… 전 도망치는 것밖에 못 했어요.',expression:'sad'},
   {line:'@다시는 그렇게 누군가를 잃고 싶지 않아요. 그래서 여기까지 왔습니다.',expression:'determined'},
   '아, 너도 그 사람들이구나.',
   {line:'@……그 사람들이요?',expression:'startled'},
   '마을을 잃었다, 강해지고 싶다…… 오늘 아침에만 그 얘길 세 번 들었거든.',
   '들어올 땐 다들 너 같은 눈을 해. 며칠 뒤에 항구로 돌아갈 땐 슬그머니 고개를 숙이고 지나가지.',
   {line:'@……전 돌아갈 생각 없습니다.',expression:'determined'},
   '하. 그 말도 들었어.',
   '뭐, 넌 얼마나 버틸지 모르겠지만…… 잘 들어가라.'];
  StoryDialogue.open({id:'caldeon-entry',npc:guard.npcName,npcId:guard.npcId,caldeonFace:guard.frame,fieldLines,alwaysShow:true},'field',()=>{
   if(scene!==inspection||!present()||approved()||Math.abs(p.x-stop)>8)return;
   record.gatePermit=true;save();hud();
  });
  return true;
 }
 function capitalFocus(place){
  const step=palaceStep(),map=MAPS[p.map];
  if(place===city&&step<0&&journal()?.cityIntro)
   return [fountain.x,fountain.y,'talk','사자 분수 앞에서 생명의 샘 등록'];
  if(step>=9&&Story.ids.caldeonEastGate!=null)return eastFocus(place,step,map);
  if(step===8&&place===academy)return [];
  if(step>=6&&step<=8){
   const room=step===7&&!roomClean();
   if(place===academy&&step!==8&&!room)return [knight.x,knight.y,'talk','기사단장과 대화'];
   if(place===barracks&&room)return [];
   const to=place===palace?city:place===academy?barracks:academy;
   const link=map.fieldLinks?.find(e=>e.to===to);
   if(link)return [link.x,link.y,'dropThrough',link.label+' 이동',true];
  }
  if(step>=3&&step<=5){
   const report=step===4&&roomClean();
   if(place===academy&&(step===3||report))return [knight.x,knight.y,'talk',report?'기사단장에게 보고하기':'기사단장과 대화'];
   if(place===barracks&&step===5)return [bedX,574,'talk','침대에서 잠들기'];
   if(place===barracks&&step===4&&!report)return [];
   const to=place===palace?city:place===academy?barracks:academy;
   const link=map.fieldLinks?.find(e=>e.to===to);
   if(link)return [link.x,link.y,'dropThrough',to===barracks?'기사단 생활관으로 이동':link.label+' 이동',true];
  }
  if(step===1||step===2){
   const target=step===1?'armorMerchant':'royalCommander',npc=map.npcs?.find(n=>n.npcId===target);
   if(npc)return [npc.x,npc.y,'talk',npc.npcName+'과 대화'];
   const to=place===city?palace:(place===palace||place===academy)?city:map.fieldLinks?.some(e=>e.to===academy)?academy:null;
   const link=map.fieldLinks?.find(e=>e.to===to);
   if(link)return [link.x,link.y,'dropThrough',link.label+' 이동',true];
  }
  if(place===dock)return [126,574,'dropThrough','칼데온 성벽 입구로 이동',true];
  if(place===gate)return [door,574,'dropThrough','칼데온 시가지로 입장',true];
  return [];
 }
 function guardPosition(){
  if(!inspection)return post;
  if(inspection.hero!==p||inspection.record!==journal()){inspection=null;return post}
  const now=performance.now();
  if(!StoryDialogue.active()&&inspection.back==null){
   inspection.back=now;inspection.from=guard.x;
  }
  if(inspection.back==null)return Math.round(post+(door-post)*(quiet?1:ease((now-inspection.start)/340)));
  const t=quiet?1:ease((now-inspection.back)/380);
  const x=Math.round(inspection.from+(post-inspection.from)*t);
  if(t===1)inspection=null;
  return x;
 }
 // All layers share one continuous world; only the distant valley scrolls at a different rate.
 const avenueWidth=10800;
 const avenueKeys=['valley','road','park','homes','clock','arch','guild','smith','weapon','armor','potion','lion','cottage0','cottage1','cottage2','cottage3'];
 const blocks=[
  ['park',340],['park',1340],['park',2360],['park',3420],['park',4450],['park',5400],
  ['park',6460],['park',7510],['park',8490],['park',9080],['park',9890],
  ['cottage0',478,528],['cottage1',790,518],
  ['cottage3',2140,521],['cottage2',2448,530],
  ['cottage0',5890,524,1],['cottage3',7206,526,1],['cottage1',8010,521,1],
  ['cottage2',9644,528,1],['cottage0',10168,520],
  ['homes',110,519],['clock',8830,526],['homes',7600,524,1],
  ['homes',2900,516,1],['homes',6810,523],
  ['guild',1450,537],['smith',3360,535],['weapon',3930,534],['armor',4490,535],
  ['potion',6260,534],['arch',10610,531],['lion',5400,555]
 ];
 // Decorative residences share coordinates with the minimap, never interaction targets.
 const streetBuildings=blocks.filter(([key])=>key.startsWith('cottage')||['guild','clock','homes'].includes(key))
  .map(([kind,x])=>({kind,x}));
 function drawAvenue(g,art,view,span){
  const {valley,road}=art;
  const shift=Math.round(Math.max(0,Math.min(1,view/(avenueWidth-span)))*(valley.naturalWidth-span));
  g.drawImage(valley,view-shift,0);
  // Adjacent strips share the exact same edge column. No independently rounded positions.
  const w=road.naturalWidth;
  for(let i=Math.floor(view/w);i*w<view+span;i++){
   g.save();g.translate(i*w+(i%2?w:0),508);
   if(i%2)g.scale(-1,1);
   g.drawImage(road,0,0);g.restore();
  }
  for(const [key,center,y=516,flip] of blocks){
   const img=art[key],x=center-Math.floor(img.naturalWidth/2);
   if(x>=view+span||x+img.naturalWidth<=view)continue;
   g.save();g.translate(x+(flip?img.naturalWidth:0),y-img.naturalHeight);
   if(flip)g.scale(-1,1);
   g.drawImage(img,0,0);g.restore();
  }
 }
 // These are background actors only. They never enter the NPC, minimap or save lists.
 // Strip: top, cell width/height, foot anchor, action frames, columns. Walkers have a final rest pose.
 const streetFrames=[
  [0,50,82,23,81,16,17], // copper-haired boy
  [82,54,81,28,80,16,17], // ribbon girl
  [163,50,80,23,79,16,17], // curly-haired boy
  [243,57,81,26,80,16,17], // braided girl
  [324,60,143,31,142,16,17], // gentleman
  [467,99,123,25,122,32,16], // sweeper
  [713,113,123,52,122,32,16], // laundry
  [959,78,125,31,124,16,17], // baker
  [1084,72,128,41,127,16,17], // courier
  [1212,79,124,32,123,16,17], // porter
  [1336,69,126,27,125,16,16], // elder
  [1462,91,145,52,144,16,17], // parasol
  [1607,93,127,42,126,16,16], // lute
  [1734,75,124,35,123,16,16], // flowers
  [1858,74,123,40,122,16,16], // scholar
  [1981,97,123,24,122,32,16], // carpenter
 ];
 // Children cross the shopping street behind the interactive cast. Adults stay clear of counters.
 // Row, start, feet, direction, seconds per action or one-way trip, offset, end, pause, stride.
 const streetLife=[
  [10,165,543,1,4.2,.3], [6,455,540,1,1.94,1.3],
  [7,640,554,1,6.1,3.6,959,1.6,46],
  [14,1136,546,1,4.1,.8], [8,1330,555,1,4,1,1770,1.1,55],
  [15,1920,544,-1,1.75,.6], [13,2160,546,1,3,.2],
  [4,2310,554,1,6.8,5.9,2690,1.5,48], [5,2885,541,-1,2.05,2.2],
  [9,3020,557,1,3,1.1,3180,1.3,45],
  [14,3770,541,-1,4.7,3], [15,4110,543,1,1.6,.2],
  // Three chase routes. Each partner has a different stride and a short head start.
  [2,225,547,1,18.8,5.5,3045,.62,75], [3,225,563,1,18.8,6.24,3045,.62,73],
  [0,3510,547,1,16.8,9.05,5940,.55,72], [3,3510,563,1,16.8,9.83,5940,.55,73],
  [1,6500,547,1,24.6,20.5,10200,.72,72], [0,6500,563,1,24.6,21.36,10200,.72,76],
  [6,5645,540,-1,2.12,.7], [4,5770,554,1,4.2,2,5998,1.2,49],
  [7,6425,551,1,4.65,5.6,6670,1.7,46],
  [6,7755,540,-1,2.18,.34], [9,7890,555,1,4.8,4.3,8150,1.15,45],
  [8,8240,543,1,3.25,2.4,8540,1.5,53],
  [12,8690,545,1,2.2,.5], [10,8850,548,-1,3.5,1],
  [11,8990,555,1,8.8,4.8,9400,2.25,43],
  [5,9610,540,1,1.91,.34],
  [13,10375,543,-1,3.66,2]
 ].sort((a,b)=>a[2]-b[2]);
 function streetDetail(g,id,phase){
  if(id===5){
   // Only the grounded return stroke pushes leaves.
   const u=phase;
   for(let j=0;j<5;j++){
    const k=clamp((u-.52-j*.035)*3.8),x=Math.round(46+j*2-26*k),y=Math.round(-2-j%3-6*Math.sin(k*Math.PI));
    g.fillStyle=j%2?'#bd6326':'#956027';g.fillRect(x,y,5,2);
    g.fillStyle=j%2?'#ffbd39':'#e0991b';g.fillRect(x+1,y-1,3,2);
   }
  }else if(id===12){
   for(let n=0;n<2;n++){
    const u=(phase+n*.5)%1;
    g.save();g.translate(Math.round(34+9*Math.sin(u*6)),Math.round(-58-u*53));
    g.globalAlpha*=Math.sin(Math.PI*u);
    for(const [c,w] of [['#4a2830',1],['#ffdb78',0]]){
     g.fillStyle=c;g.fillRect(-5-w,-2-w,6+2*w,4+2*w);
     g.fillRect(-1-w,-10-w,2+2*w,10+2*w);g.fillRect(-w,-10-w,5+2*w,3+2*w);
    }
    g.restore();
   }
  }
 }
 function drawStreetLife(g,sheet,view,span,time){
  if(!sheet?.naturalWidth)return;
  // Slow both stride and travel together instead of freezing every resident.
  const streetTime=time*(quiet ? .6 : 1);
  for(const [id,start,y,face,period,offset,end,wait,stride] of streetLife){
   if(start>view+span+72||(end??start)<view-72)continue;
   const [top,w,h,ax,ay,count,cols]=streetFrames[id];
   const t=streetTime+offset;
   let x=start,dir=face,phase=t/period%1,rest=false;
   if(end!=null){
    // Distance drives footfalls. Cap the running slowdown at 0.42 seconds and turn while stopped.
    const half=period+wait,clock=t%(2*half),out=clock<half,local=clock%half;
    const u=clamp(local/period),a=id<4?.42/period:.12;
    const fraction=(u<a?u*u/(2*a):u>1-a?1-a-(1-u)**2/(2*a):u-a/2)/(1-a);
    const distance=(end-start)*fraction;
    x=Math.round(out?start+distance:end-distance);
    dir=(out?1:-1)*(local>period+wait*.5?-1:1);
    phase=distance/stride%1;
    rest=local>=period||(id<4&&(distance<2||end-start-distance<2));
   }
   if(x-72>=view+span||x+72<=view)continue;
   const frame=rest?count:Math.floor(phase*count);
   g.save();g.translate(x,y);g.scale(dir,1);
   // The player, shops and quest labels are drawn in front.
   if(g.beginPath){
    const radius=id<4?12:id===12?27:18;
    g.fillStyle='#391d2752';g.beginPath();g.ellipse(0,-1,radius,3,0,0,Math.PI*2);g.fill();
    if(id===15||id===6){
     g.fillStyle='#4d282940';g.fillRect(id===15?29:-50,-2,id===15?45:37,4);
    }
   }
   g.drawImage(sheet,frame%cols*w,top+Math.floor(frame/cols)*h,w,h,-ax,-ay,w,h);
   if(g.fillRect&&!quiet&&(id===5||id===12)){g.scale(1.16,1.16);streetDetail(g,id,phase)}
   g.restore();
  }
 }
 const fountain={id:'spring_caldeon',regionId:city,x:avenueWidth/2,y:574,rangeX:80,rangeY:20,baseY:555,art:'sprout',soundRangeX:740};
 function installCapital(maps,ids){
  (Windhaven.data.springs??={})[fountain.id]=fountain;
  const office='caldeonCommander',yard='caldeonYard';
  const districts=[
   [gate,'칼데온 성벽 입구','roads30/caldeon-gate',1800],
   [city,'칼데온 시가지','caldeon/avenue',avenueWidth],
   [palace,'칼데온 왕궁 입구','roads30/caldeon-palace',1800],
   [academy,'기사단 훈련소','caldeon/academy',1980],
   [office,'기사단장실','caldeon/commander',1900],
   [barracks,'기사단 생활관 · 침실','caldeon/barracks',1880],
   [yard,'기사단 훈련장','caldeon/yard',1940]
  ];
  for(const [storyId,name,path,width] of districts){
   const outside=storyId===gate,npcs=residents.filter(n=>n.map===storyId);
   // Raised lances pass behind the commander. Keep the quest interaction order.
   const drawOrder=storyId===palace?[...npcs.filter(n=>n.phase),...npcs.filter(n=>!n.phase)]:npcs;
   let art,layers,streetBase,night=false;
   function loadNeighbors(people){
    const src='assets/story/'+path+'/neighbors.webp';
    // Retry a failed local image once. A later visit can start a fresh attempt.
    people.onerror=()=>{
     people.onerror=null;
     people.src=src+'?retry=1';
    };
    people.src=src;
   }
   function images(){
    if(!art&&storyId===city){
     layers={};
     art=avenueKeys.map(key=>{
      const i=new Image();i.decoding='async';i.src='assets/story/'+path+'/'+key+'.webp';
      layers[key]=i;return i;
     });
     millyArt=new Image();millyArt.src='assets/story/caldeon/milly.webp';
     art.push(millyArt);
     streetBase=[...art,actors()];
     const people=layers.neighbors=new Image();
     people.decoding='async';loadNeighbors(people);
     art.push(people,actors());
    }
    if(!art){
     const vista=new Image();vista.decoding='async';vista.src='assets/story/'+path+'.webp';
     art=npcs.length||storyId===academy?[vista,actors()]:[vista];
     if(storyId===barracks||storyId===academy)art.push(loadDust());
     if(storyId===academy){
      const target=new Image();target.src='assets/story/leon-training/equipment.webp';art.push(target);
      const sheet=new Image();sheet.src='assets/story/caldeon/kyle.webp';art.push(sheet);
      const portrait=new Image();portrait.decoding='async';portrait.src='dialogue/expressions/kyle.webp';art.push(portrait);
     }
    }
    return art;
   }
   function draw(g,view,span,time){
    const vista=art?.[0];
    if(!vista?.naturalWidth)return false;
    g.save();g.translate(-view,0);g.imageSmoothingEnabled=false;
    if(layers){
     if(!avenueKeys.every(key=>layers[key].naturalWidth)){g.restore();return false}
     drawAvenue(g,layers,view,span);
     drawStreetLife(g,layers.neighbors,view,span,time||0);
     syncErrands(npcs);
     window.LeafErrands?.draw(g,view,span,time||0);
    }else g.drawImage(vista,0,0);
    // Same room and collision plane. Shade only the artwork, before actors and portals.
    if(night){
     g.fillStyle='rgba(4, 9, 30, 0.72)';
     g.fillRect(0,0,width,720);
    }
    if(outside)guard.x=guardPosition();
    drawResidents(g,meeting?.pose?.aim?drawOrder:npcs,view,span,time,art[4]);
    if(storyId===academy&&palaceStep()===8)drawDrill(g,art[3],art[4],meeting?.pose);
    const visit=storyId===barracks&&meeting?.pose?.visit?meeting.pose:null;
    if(visit&&!visit.gone){
     const sheet=visit.walking?visit.walk:visit.idle;
     if(visit.walking&&sheet.naturalWidth){
      const i=Math.floor(visit.x/12)%8;
      g.drawImage(sheet,i%4*280,Math.floor(i/4)*280,280,280,visit.x-79,426,158,158);
     }else drawKyle(g,visit.idle,0,visit.x,574,false);
    }
    const scene=storyId===palace||storyId===academy&&meeting?.pose?.morning?meeting?.pose:null;
    if(scene?.chiefX!=null&&atlas?.naturalWidth)drawChief(g,scene.chiefX,scene.face,scene.stride);
    g.restore();return true;
   }
   const leafField={images(){
    const all=images();
    // The main draw loop waits for every required image. Street life can load in parallel.
    return layers&&!layers.neighbors.naturalWidth?streetBase:all;
   },draw,enter(){
    if(storyId===barracks)loadDust();
    night=storyId===barracks&&palaceStep()===5;inspection=null;guard.x=post;
    if(storyId===city)syncErrands(npcs);
    if(storyId===academy)academyCast(npcs);
    if(layers?.neighbors.complete&&!layers.neighbors.naturalWidth)loadNeighbors(layers.neighbors);
    return images()
   },shadow(g,a){WindForest.shadow(g,a,574,[])},
    slime:storyId===barracks||storyId===academy?drawDust:()=>false,burst(){},sign(){},place:()=>null,portalHeight:140};
   if(storyId===academy||storyId===barracks)leafField.dustMove=dustMove;
   if(storyId===barracks){
    leafField.setNight=enabled=>{night=!!enabled};
    leafField.isNight=()=>night;
   }
   ids[storyId]=maps.push({storyId,name,caldeon:true,leafField,width,height:720,groundY:574,
    ...(storyId===city?{spring:fountain,shops:counters,streetBuildings}:{}),npcs,music:'caldeon',platforms:[],min:10,range:'수도 칼데온',skin:0,hp:1,xp:0,touch:0,goal:0})-1;
  }
  for(const [from,to,x,arrival,dir] of [[dock,gate,126,1510,-1],[gate,dock,1670,278,1],
    [gate,city,door,10460,-1],[city,gate,10610,322,1],
    [city,palace,5090,1530,-1],[palace,city,1670,5210,1],
    [city,academy,3640,265,1],[academy,city,117,3520,1],
    [academy,office,509,1630,-1],[office,academy,1798,653,1],
    [academy,barracks,1494,264,1],[barracks,academy,119,1350,-1],
    [academy,yard,1897,240,1],[yard,academy,90,1750,-1]]){
   Windhaven.data.links.push({id:from+'_to_'+to,from,to,x,y:574,rangeX:62,rangeY:20,arrival:{x:arrival,y:574,dir},
    kind:from===gate&&to===city?'cityGate':'caldeon',ascent:true,label:maps[ids[to]].name});
  }
  for(const key of [dock,...districts.map(d=>d[0])])maps[ids[key]].fieldLinks=Windhaven.linksFrom(key);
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
 return Object.freeze({install,actors,eastCast,eastDraw,rivalScene,reflection,guardTalk,residentTalk,armorDirections,afterSpring,capitalFocus,land,draw,images,talk,focus,setDeparture,pose,floorAt});
})();
