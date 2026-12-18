'use strict';
// One simulation lock for a sequence. Preview restores the pose and leaves quest progress alone.
const StoryEvents=(()=>{
 const screen=document.createElement('dialog');
 screen.id='leaf-scene';
 screen.setAttribute('aria-label','이야기 연출');
 screen.innerHTML=`<div class="ls-shade"></div><div class="ls-black"></div>
 <svg class="ls-leaf" viewBox="0 0 60 52" hidden><path fill="currentColor" stroke="#3c3617" stroke-width="2" d="M6 45Q11 15 27 15L25 8L34 11L51 3L49 18L56 16L50 27L53 30Q40 47 6 45Z"/><path d="M1 51L46 10M17 37L18 27M25 29L39 28M33 22L34 14" stroke="#e9d784" stroke-width="2" fill="none"/></svg>
 <button class="ls-skip">건너뛰기　Esc</button>
 <button class="ls-caption" hidden><b></b><span></span><small>다음　Space ▾</small></button>`;
 document.body.append(screen);
 const find=s=>screen.querySelector('.ls-'+s),black=find('black'),leaf=find('leaf'),caption=find('caption'),world=document.getElementById('world');
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),ease=x=>x*x*(3-2*x);
 let run=null;
 function camera(at,y,scale){
  cam=clamp(at-W/2,0,Math.max(0,WORLD-W));
  Story.camera?.focus(y);
  world.style.transformOrigin=clamp((at-cam)/W*100,0,100)+'% '+clamp((y+(Story.camera?.lift()??0))/H*100,0,100)+'%';
  world.style.transform='scale('+scale+')';
 }
 function finish(reason){
  if(!run)return;
  const r=run;run=null;
  cancelAnimationFrame(r.raf);Story.camera?.focus(null);
  world.style.transform=r.transform;world.style.transformOrigin=r.origin;
  if(r.player===p&&p.map===r.map){
   if(r.preview||reason==='cancel')Object.assign(p,r.pose);
   else {p.vx=0;if(reason==='skip')for(const s of r.steps){
    if(s.type==='walk')p.x=s.x;
    if(s.type==='face')p.dir=s.dir;
   }}
   cam=r.preview||reason==='cancel'?r.cam:cameraForPlayer();
  }
  screen.close();document.body.classList.remove('ls-playing');
  Story.paused=false;clearHeldInputs();world.focus({preventScroll:true});
  r.resolve(reason);
 }
 function advance(){
  if(!run)return;
  const r=run,s=r.steps[++r.index];
  if(!s)return finish('complete');
  r.nextQueued=false;
  if(s.transfer&&black.style.opacity==='1'){
   s.transfer();r.map=p.map;r.cam=cam;
  }
  if(s.art)r.art={id:s.art,ms:0};
  r.ms=0;r.fromX=p.x;r.fromFocus={...r.focus};r.fade=Number(black.style.opacity);
  caption.hidden=s.type!=='say';
  leaf.toggleAttribute('hidden',s.type!=='leaf');
  if(s.type==='say'){
   caption.querySelector('b').textContent=s.who==='player'?custom.name:s.who;
   caption.querySelector('span').textContent=s.line;
   caption.focus({preventScroll:true});
  }
  if(s.type==='face'){p.dir=s.dir;return advance()}
  if(s.type==='walk'){
   p.dir=Math.sign(s.x-p.x)||p.dir;
   p.vx=p.dir*playerWalkSpeed;
  }
 }
 function frame(now){
  const r=run;
  if(!r)return;
  if(!started||r.player!==p||r.map!==p.map||window.leafLoading)return finish('cancel');
  const dt=clamp(now-r.last,0,80);r.last=now;
  const s=r.steps[r.index];
  if(!document.hidden){
   if(r.art)r.art.ms+=dt;
   r.ms+=dt;
   const t=Math.min(1,r.ms/(s.ms||1)),u=ease(t);
   switch(s.type){
    case 'actor':s.update(t);break;
    case 'fade':black.style.opacity=r.fade+(s.opacity-r.fade)*u;break;
    case 'focus':{
     const from=r.fromFocus;
     r.focus={x:from.x+(s.x-from.x)*u,y:from.y+((s.y??GROUND-95)-from.y)*u,zoom:from.zoom+((s.zoom??1)-from.zoom)*u};
     camera(r.focus.x,r.focus.y,r.focus.zoom);break;
    }
    case 'walk':
     p.x=r.fromX+(s.x-r.fromX)*t;
     if(s.follow){r.focus.x=p.x;camera(p.x,r.focus.y,r.focus.zoom)}
     if(t===1)p.vx=0;
     break;
    case 'leaf':{
     const rect=world.getBoundingClientRect(),ratio=Math.min(rect.width/W,rect.height/H);
     const x=rect.left+rect.width/2+(s.x-cam-W/2+Math.sin(t*10)*36+u*24+Math.pow(t,7)*270)*ratio;
     const y=rect.top+rect.height/2+((s.y??GROUND)+(Story.camera?.lift()??0)-H/2-285+275*Math.min(1,t*1.38)-Math.pow(t,6)*90)*ratio;
     const darkness=clamp((t-.52)*5,0,1);
     leaf.style.cssText='width:'+46*ratio+'px;left:'+x+'px;top:'+y+'px;transform:translate(-50%,-50%) rotate('+(t*320+Math.sin(t*11)*42)+'deg);filter:brightness('+(1-darkness*.90)+') drop-shadow(0 0 5px #c3e35a90);opacity:'+Math.min(1,t*9,(1-t)*6);
     break;
    }
   }
   if(s.type==='say'){
    if(r.nextQueued&&r.ms>=s.minMs)advance();
   }else if(t===1)advance();
  }
  if(run===r)r.raf=requestAnimationFrame(frame);
 }
 function play(steps,{preview=false}={}){
  if(run||Story.paused||!started||!Story.here()||menuOpen||window.leafLoading||action||Math.abs(p.vy)>.01)return Promise.resolve('busy');
  if(!Array.isArray(steps)||!steps.length||steps.length>120)throw Error('연출 단계 수를 확인하세요.');
  for(const s of steps){
   if(!['walk','focus','say','face','fade','wait','leaf','actor'].includes(s.type)||
      (!['say','face'].includes(s.type)&&!(Number.isFinite(s.ms)&&s.ms>0))||
      (['walk','focus','leaf'].includes(s.type)&&!(Number.isFinite(s.x)&&s.x>=0&&s.x<=WORLD))||
      (s.type==='walk'&&(p.y!==GROUND||s.x<32||s.x>WORLD-32))||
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
   document.body.classList.add('ls-playing');
   black.style.opacity=0;screen.showModal();advance();
   if(run)run.raf=requestAnimationFrame(frame);
  })
 }
 function demo(){
  if(!Story.here()||p.y!==GROUND||p.vy||action)return msg('스토리 지역의 평지에 멈춘 뒤 실행해 주세요.');
  const x=p.x,dir=x<WORLD/2?1:-1,end=x+dir*236;
  play([{type:'fade',opacity:1,ms:360},{type:'focus',x,zoom:1.42,ms:60},
   {type:'fade',opacity:0,ms:650},{type:'say',who:'player',line:'…방금, 내 손에 분명히 잎사귀가 있었는데.'},
   {type:'face',dir},{type:'say',who:'???',line:'얘야, 어디 있니? 아침밥 다 식겠다!'},
   {type:'focus',x:end,zoom:1.1,ms:600},{type:'walk',x:end,ms:940},
   {type:'focus',x,zoom:1.48,ms:870},{type:'leaf',x,ms:2600},
   {type:'fade',opacity:1,ms:500},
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
  if(!run||e.code==='F11'||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code==='Escape')finish('skip');
  else if(['Space','Enter','NumpadEnter',bindings.talk].includes(e.code))next();
 },true);
 return {play,demo,art:()=>run?.art,active:()=>!!run,cancel:()=>finish('cancel'),walkClock:()=>run?performance.now()*.012:time*12};
})();
