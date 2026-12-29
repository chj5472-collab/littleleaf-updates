'use strict';
// One simulation lock for a sequence. Preview restores the pose and leaves quest progress alone.
const StoryEvents=(()=>{
 const screen=document.createElement('dialog');
 screen.id='leaf-scene';
 screen.setAttribute('aria-label','이야기 연출');
 screen.innerHTML=`<div class="ls-shade"></div><div class="ls-black"><div class="ls-still" aria-hidden="true" style="position:absolute;inset:0;background:center/contain no-repeat;opacity:0"></div></div>
 <video class="ls-leaf" hidden playsinline preload="none" disablepictureinpicture aria-hidden="true"></video>
 <button class="ls-skip">건너뛰기　Esc</button>
 <button class="ls-caption" hidden><i class="ls-expression" aria-hidden="true" hidden></i><b></b><span></span><small>다음　Space ▾</small></button>`;
 document.body.append(screen);
 const find=s=>screen.querySelector('.ls-'+s),black=find('black'),leaf=find('leaf'),caption=find('caption'),world=document.getElementById('world');
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),ease=x=>x*x*(3-2*x);
 let run=null;
 // The field clock stops while the story owns movement. One full left/right
 // cycle spans six equipped poses, with foot contacts three poses apart.
 const poseWidth=16;
 // Distance excludes camera and ship motion. Contact poses are 0 and 3.
 function travelPose(distance,walking,elapsedMs){
  if(!walking)return {state:'idle',cycle:(Math.max(0,elapsedMs)%2000)/2000,index:Math.floor(Math.max(0,elapsedMs)*.003)%6,foot:-1};
  const frame=Math.floor(Math.abs(distance)/poseWidth);
  return {state:'walk',cycle:(Math.abs(distance)%(poseWidth*6))/(poseWidth*6),index:frame%6,foot:Math.floor(frame/3)};
 }
 function heroMotion(){
  if(!run||run.player!==p||run.map!==p.map)return null;
  const step=run.steps[run.index];
  if(!step)return null;
  if(step.trainingHand){
   const hand=step.trainingHand,t=ease(clamp(run.ms/(step.ms||1),0,1));
   const lift=hand==='lower'?1-t:hand==='raise'?t:hand==='empty'?0:1;
   return {state:'attack',index:1,foot:-1,hand,lift};
  }
  if(step.sweeping)return {state:'attack',index:Math.min(6,Math.floor((run.ms%980)/120)),foot:-1};
  const walking=run.steps[run.index]?.type==='walk'&&run.ms<run.steps[run.index].ms&&run.fromX!==run.steps[run.index].x;
  return travelPose(run.stride+Math.abs(p.x-run.fromX),walking,run.elapsed);
 }
 // The score and picture share a clock. Duck only the game buses, never player settings.
 function ramp(param,now,target,seconds){
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
  else{const value=param.value;param.cancelScheduledValues(now);param.setValueAtTime(value,now)}
  param.linearRampToValueAtTime(target,now+seconds);
 }
 function playLeaf(cue){
  if(document.hidden||cue.failed)return;
  try{
   const attempt=++cue.attempt;
   leaf.play().catch(err=>{
    if(run?.cue!==cue||attempt!==cue.attempt||document.hidden)return;
    if(err.name==='NotAllowedError'&&!leaf.muted){
     leaf.muted=true;playLeaf(cue);
    }else cue.failed=true;
   });
  }catch{cue.failed=true}
 }
 function startLeaf(r){
  const sound=typeof leafSound==='undefined'?null:leafSound;
  const bus=sound?.storyBus?.();
  const cue=r.cue={attempt:0,last:0,position:0,bus};
  if(bus){
   const now=bus.ac.currentTime;
   cue.bed=bus.music.gain.value;cue.ambient=bus.fx.gain.value;
   ramp(bus.music.gain,now,0,.16);ramp(bus.fx.gain,now,0,.16);
  }
  leaf.volume=clamp(sound?.sceneVolume?.()??0,0,1);
  leaf.muted=leaf.volume===0;
  // The camp sequence fades to black before the first frame.
  black.style.opacity=0;leaf.hidden=false;
  playLeaf(cue);
 }
 function releaseLeaf(r){
  if(!r.film)return;
  const cue=r.cue;
  r.film=false;r.cue=null;
  leaf.pause();leaf.hidden=true;leaf.removeAttribute('src');leaf.load();
  if(cue?.bus){
   const {ac,music,fx}=cue.bus;
   ramp(music.gain,ac.currentTime,cue.bed,.65);
   ramp(fx.gain,ac.currentTime,cue.ambient,.35);
  }
 }
 document.addEventListener('visibilitychange',()=>{
  const cue=run?.cue;
  if(!cue||leaf.ended)return;
  if(document.hidden){cue.attempt++;leaf.pause()}
  else playLeaf(cue);
 });
 function camera(at,y,scale){
  cam=clamp(at-W/2,0,Math.max(0,WORLD-W));
  Story.camera?.focus(y);
  world.style.transformOrigin=clamp((at-cam)/W*100,0,100)+'% '+clamp((y+(Story.camera?.lift()??0))/H*100,0,100)+'%';
  world.style.transform='scale('+scale+')';
 }
 function finish(reason){
  if(!run)return;
  const r=run;run=null;
  if(r.still){
   r.still.style.opacity=0;
   r.still.style.backgroundImage='none';
  }
  if(r.subtitle)r.subtitle.hidden=true;
  if(r.choice)r.choice.panel.remove();
  if(r.reading)StoryDialogue.cancelScene();
  cancelAnimationFrame(r.raf);releaseLeaf(r);Story.camera?.focus(null);
  world.style.transform=r.transform;world.style.transformOrigin=r.origin;
  if(r.player===p&&p.map===r.map){
   if(r.preview||reason==='cancel')Object.assign(p,r.pose);
   else {p.vx=0;if(reason==='skip')for(const s of r.steps){
    if(s.type==='walk')p.x=s.x;
    if(s.type==='face')p.dir=s.dir;
   }}
   // Never persist an offstage position after an exit or a skip.
   if(p.x<0&&r.steps.some(s=>s.type==='walk'&&s.exitLeft))p.x=r.pose.x;
   cam=r.preview||reason==='cancel'?r.cam:cameraForPlayer();
  }
  find('skip').hidden=false;screen.close();document.body.classList.remove('ls-playing');
  Story.paused=false;clearHeldInputs();world.focus({preventScroll:true});
  r.resolve(reason);
 }
 function decision(r,s){
  const panel=document.createElement('section'),art=s.landscape?s.landscape():document.createElement('img'),body=document.createElement('div');
  panel.className='ls-crossroads';panel.setAttribute('aria-label',s.title);
  const make=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;body.append(n);return n};
  if(!s.landscape){art.alt=s.title;art.src=s.image;art.onerror=()=>{art.hidden=true}}
  make('small',s.title);make('p',s.prompt);
  let index=0;
  const buttons=s.options.map((option,i)=>{
   const b=make('button',option);b.type='button';
   b.onclick=()=>select(i);
   b.onfocus=()=>index=i;
   return b;
  });
  make('small','↑ ↓ 선택　 Space 결정　 Esc 지나가기');
  panel.append(art,body);screen.append(panel);
  const opened=performance.now();
  function select(i){
   if(run!==r||r.choice?.panel!==panel||performance.now()-opened<350)return;
   panel.remove();r.choice=null;
   s.select(i);r.last=performance.now();advance();
  }
  r.choice={panel,key(code){
   if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Tab'].includes(code)){
    index=(index+(['ArrowUp','ArrowLeft'].includes(code)?-1:1)+buttons.length)%buttons.length;
    buttons[index].focus({preventScroll:true})
   }else if(['Space','Enter','NumpadEnter',bindings.talk].includes(code))select(index);
  }};
  buttons[0].focus({preventScroll:true});
 }
 function advance(){
  if(!run)return;
  const r=run,s=r.steps[++r.index];
  if(!s)return finish('complete');
  // Preserve the lead foot through consecutive waypoints, but not across a stop.
  if(s.type!=='walk'||r.steps[r.index-1]?.type!=='walk')r.stride=0;
  else r.stride+=Math.abs(p.x-r.fromX);
  r.nextQueued=false;
  if(s.transfer&&black.style.opacity==='1'){
   s.transfer();r.map=p.map;r.cam=cam;
  }
  if(s.still)r.still.style.backgroundImage='url("'+s.still+'")';
  if(r.subtitle)r.subtitle.hidden=true;
  if(s.subtitle){
   r.subtitle=s.subtitle;screen.append(r.subtitle);r.subtitle.hidden=false;
  }
  if(s.art)r.art={id:s.art,ms:0};
  r.ms=0;r.fromX=p.x;r.fromFocus={...r.focus};r.fade=Number(black.style.opacity);
  caption.hidden=s.type!=='say';
  if(s.type==='choice')return decision(r,s);
  // A walking conversation ends once both movement and reading finish.
  if(s.type==='dialogue'||s.type==='walk'&&s.lines){
   r.reading=true;find('skip').hidden=true;
   const opened=StoryDialogue.scene(s.lines,completed=>{
    if(run!==r)return;
    r.reading=false;find('skip').hidden=false;
    if(!completed)return finish('skip');
    if(s.type==='walk'&&r.ms<s.ms)return;
    r.last=performance.now();advance();
   });
   if(!opened)return finish('cancel');
   if(s.type==='dialogue')return;
  }
  if(s.type==='leaf')startLeaf(r);
  else if(r.cue)releaseLeaf(r);
  if(s.type==='say'){
   const face=caption.querySelector('.ls-expression');
   face.hidden=typeof StoryDialogue==='undefined'||!StoryDialogue.paintSpeaker?.(face,s.who,s.line,s.expression,s.npcId);
   caption.querySelector('b').textContent=s.who==='player'?custom.name:s.who;
   caption.querySelector('span').textContent=s.line;
   caption.focus({preventScroll:true});
  }
  if(s.type==='face'){p.dir=s.dir;return advance()}
  if(s.type==='walk'){
   p.dir=Math.sign(s.x-p.x)||p.dir;
   p.vx=s.x===p.x?0:p.dir*playerWalkSpeed;
  }
 }
 function frame(now){
  const r=run;
  if(!r)return;
  if(!started||r.player!==p||r.map!==p.map||window.leafLoading)return finish('cancel');
  const dt=clamp(now-r.last,0,80);r.last=now;
  const s=r.steps[r.index];
  if(!r.choice&&!document.hidden&&(!r.reading||s.type==='walk'&&r.ms<s.ms)){
   // Warm the actual outfit during the establishing shot. Never move a
   // stationary placeholder down the road while the six walk frames decode.
   if(s.type==='walk'&&r.costume&&!r.costume.clips.walk&&!r.costume.failed&&
      !r.costume.controller?.signal.aborted&&r.loading<1500){
    r.loading+=dt;r.raf=requestAnimationFrame(frame);return;
   }
   r.elapsed+=dt;
   if(r.art)r.art.ms+=dt;
   r.ms+=dt;
   const t=Math.min(1,r.ms/(s.ms||1)),u=ease(t);
   if(s.still)r.still.style.opacity=ease(Math.min(1,t*5,(1-t)*5));
   switch(s.type){
    case 'actor':s.update(t);break;
    case 'fade':black.style.opacity=r.fade+(s.opacity-r.fade)*u;s.update?.(u);break;
    case 'focus':{
     const from=r.fromFocus;
     r.focus={x:from.x+(s.x-from.x)*u,y:from.y+((s.y??GROUND-95)-from.y)*u,zoom:from.zoom+((s.zoom??1)-from.zoom)*u};
     camera(r.focus.x,r.focus.y,r.focus.zoom);break;
    }
    case 'walk':
     p.x=r.fromX+(s.x-r.fromX)*t;
     s.update?.(t);
     if(s.follow){r.focus.x=p.x;camera(p.x,r.focus.y,r.focus.zoom)}
     if(t===1)p.vx=0;
     break;
    case 'leaf':
     if(leaf.currentTime>r.cue.position){
      r.cue.position=leaf.currentTime;r.cue.last=r.ms;
     }
     // The video clock drives the cut. A broken local decoder must not strand a save.
     if(leaf.ended||leaf.error||r.cue.failed||r.ms-r.cue.last>2500||r.ms>s.ms+4000){
      black.style.opacity=1;advance();
     }
     break;
   }
   if(s.type==='say'){
    if(r.nextQueued&&r.ms>=s.minMs)advance();
   }else if(s.type!=='leaf'&&!r.reading&&t===1)advance();
  }
  if(run===r)r.raf=requestAnimationFrame(frame);
 }
 function play(steps,{preview=false}={}){
  if(run||Story.paused||!started||!Story.here()||menuOpen||window.leafLoading||action||Math.abs(p.vy)>.01)return Promise.resolve('busy');
  if(!Array.isArray(steps)||!steps.length||steps.length>120)throw Error('연출 단계 수를 확인하세요.');
  for(const s of steps){
   if(!['walk','focus','say','dialogue','face','fade','wait','leaf','actor','choice'].includes(s.type)||
      ((s.type==='dialogue'||s.type==='walk'&&s.lines)&&(!Array.isArray(s.lines)||!s.lines.length))||
      (s.type==='choice'&&(!Array.isArray(s.options)||![2,3].includes(s.options.length)||typeof s.select!=='function'))||
      (!['say','dialogue','face','choice'].includes(s.type)&&!(Number.isFinite(s.ms)&&s.ms>0))||
      (['focus','leaf'].includes(s.type)&&!(Number.isFinite(s.x)&&s.x>=0&&s.x<=WORLD))||
      (s.type==='walk'&&(p.y!==GROUND||!Number.isFinite(s.x)||(s.exitLeft===true?s.x< -192||s.x>=0:s.x<32||s.x>WORLD-32)))||
      (s.type==='actor'&&typeof s.update!=='function')||
      (s.type==='face'&&![1,-1].includes(s.dir))||
      (s.type==='fade'&&![0,1].includes(s.opacity))||
      (s.type==='focus'&&s.zoom!=null&&!(s.zoom>=1&&s.zoom<=2)))throw Error('연출 단계 오류 '+s.type);
  }
  return new Promise(resolve=>{
   const pose={x:p.x,y:p.y,dir:p.dir,vx:p.vx,vy:p.vy};
   clearHeldInputs();Story.paused=true;p.vx=0;
   run={player:p,map:p.map,pose,preview,steps,index:-1,last:performance.now(),cam,
    transform:world.style.transform,origin:world.style.transformOrigin,focus:{x:cam+W/2,y:H/2-(Story.camera?.lift()??0),zoom:1},resolve};
   run.elapsed=run.loading=0;
   // Load only this character's illustration while the preceding dialogue runs.
   const still=steps.find(s=>s.still);
   if(still){
    run.still=find('still');
    run.still.style.backgroundImage='url("'+still.still+'")';
   }
   if(p.job)run.costume=window.LeafFieldOutfit?.scene?.();
   else if(steps.some(s=>s.type==='walk'))run.costume=window.LeafFieldPreview?.sync?.(true);
   document.body.classList.add('ls-playing');
   const film=steps.find(s=>s.type==='leaf');
   if(film){
    run.film=true;
    leaf.preload='auto';leaf.src=film.src||'assets/story/yard/under-the-oak.mp4';
   }
   black.style.opacity=0;screen.showModal();advance();
   if(run)run.raf=requestAnimationFrame(frame);
  })
 }
 function demo(){
  if(!Story.here()||p.y!==GROUND||p.vy||action)return msg('스토리 지역의 평지에 멈춘 뒤 실행해 주세요.');
  const x=p.x,dir=x<WORLD/2?1:-1,end=x+dir*236;
  play([{type:'fade',opacity:1,ms:360},{type:'focus',x,zoom:1.42,ms:60},
   {type:'fade',opacity:0,ms:650},{type:'say',who:'player',expression:'awkward',line:'…방금, 내 손에 분명히 잎사귀가 있었는데.'},
   {type:'face',dir},{type:'say',who:'???',line:'얘야, 어디 있니? 아침밥 다 식겠다!'},
   {type:'focus',x:end,zoom:1.1,ms:600},{type:'walk',x:end,ms:940},
   {type:'focus',x,zoom:1.48,ms:870},{type:'leaf',x,ms:10750},
   ...(x>=32&&x<=WORLD-32?[{type:'walk',x,ms:1},{type:'face',dir:p.dir}]:[]),
   {type:'focus',x:cam+W/2,y:H/2,zoom:1,ms:60},
   {type:'fade',opacity:0,ms:450}],{preview:true});
 }
 function next(){
  const step=run?.steps[run.index];
  if(step?.type!=='say')return;
  if(run.ms<(step.minMs??0))run.nextQueued=true;
  else advance();
 }
 caption.onclick=next;find('skip').onclick=()=>finish('skip');
 screen.oncancel=e=>{e.preventDefault();finish('skip')};
 window.addEventListener('keydown',e=>{
  if(!run||run.reading||e.code==='F11'||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code==='Escape')finish('skip');
  else if(run.choice)run.choice.key(e.code);
  else if(['Space','Enter','NumpadEnter',bindings.talk].includes(e.code))next();
 },true);
 function drawOutfit(g,x,y,scale){
  return !!run?.costume?.draw?.(g,heroMotion(),x,y,scale,p.dir);
 }
 return {play,demo,heroMotion,travelPose,drawOutfit,art:()=>run?.art,active:()=>!!run,cancel:()=>finish('cancel'),walkClock:()=>run?.steps[run.index]?.type==='walk'?(.001+(run.stride+Math.abs(p.x-run.fromX))*Math.PI/(poseWidth*3)):time*12};
})();
