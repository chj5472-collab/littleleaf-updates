'use strict';
// Derive each prompt from the live objective, including after loading a slot.
const StoryTutorial=(()=>{
 if(typeof ACTION_NAMES!=='undefined')ACTION_NAMES.pickup='줍기';
 const panel=document.createElement('aside');
 panel.id='leaf-guide';panel.hidden=true;panel.setAttribute('aria-live','polite');
 panel.innerHTML='<span></span><kbd></kbd><strong></strong><b></b>';
 document.body.append(panel);
 const [glyph,key,label,count]=panel.children;
 let last='',enabled=true,customGuide=null;
 let pointer;
 function hidePointer(){
  if(pointer&&!pointer.overlay.hidden)pointer.overlay.hidden=true;
 }
 function pointAtDrop([,message,x,y]){
  const {x:dx,y:dy}=Story.camera.screen(x,y);
  if(dx<0||dx>W||dy<0||dy>H||!window.LeafTutorialHand)return false;
  const rect=document.getElementById('world').getBoundingClientRect();
  if(!rect.width||!rect.height)return false;
  if(!pointer){
   pointer=window.LeafTutorialHand('pickup-guide');
   pointer.hand.classList.add('rg-up');
  }
  const {overlay,caption}=pointer;
  const left=rect.left+dx*rect.width/W,top=rect.top+dy*rect.height/H;
  if(caption.textContent!==message)caption.textContent=message;
  overlay.hidden=false;
  const margin=caption.offsetWidth/2+6;
  caption.style.left=(Math.max(margin,Math.min(innerWidth-margin,left))-left)+'px';
  overlay.style.left=Math.round(left)+'px';overlay.style.top=Math.round(top)+'px';
  return true;
 }
 function direct(provider){
  if(typeof provider!=='function')throw TypeError('안내 함수를 지정하세요.');
  customGuide=provider;
  return ()=>{if(customGuide===provider)customGuide=null};
 }
 try{enabled=localStorage.getItem('leaf-dev-guides')!=='off'}catch{}
 function toggle(){
  enabled=!enabled;
  try{localStorage.setItem('leaf-dev-guides',enabled?'on':'off')}catch{}
  if(!enabled){panel.hidden=true;hidePointer()}
  return enabled;
 }
 // Route between actual one-way ledges, with margin for ordinary jumps
 // (launch 650, gravity 1550, walking speed 260). Rebuild only on map change.
 let layout;
 function floorRoute(x,y,progress){
  const map=MAPS[p.map],blocks=map.platforms;
  if(!blocks?.length||!Number.isFinite(y)||Math.abs(p.vy||0)>1)return;
  if(layout?.blocks!==blocks){
   const floors=[{x:0,w:map.width,y:GROUND},...blocks];
   const edges=floors.map(a=>floors.filter(b=>{
    if(a===b)return false;
    const gap=Math.max(a.x-b.x-b.w,b.x-a.x-a.w,0);
    return Math.abs(a.y-b.y)<=119&&gap<=116;
   }));
   layout={blocks,floors,edges,paths:new Map()};
  }
  const {floors,edges,paths}=layout;
  const at=(u,v)=>floors.find(b=>Math.abs(b.y-v)<2&&u>b.x-12&&u<b.x+b.w+12);
  const from=at(p.x,p.y),dest=at(x,y);
  if(!from||!dest||from===dest)return;
  if(!paths.has(dest)){
   const next=new Map([[dest,null]]),queue=[dest];
   for(const b of queue)for(const a of edges[floors.indexOf(b)]){
    if(next.has(a))continue;
    next.set(a,b);queue.push(a);
   }
   paths.set(dest,next);
  }
  const b=paths.get(dest).get(from);
  if(!b)return;
  const left=Math.max(from.x,b.x),right=Math.min(from.x+from.w,b.x+b.w);
  const vertical=right-left>=40;
  const dir=b.x>from.x?1:-1;
  const takeoff=vertical?Math.max(left+18,Math.min(right-18,x)):dir>0?from.x+from.w-12:from.x+12;
  const ready=vertical?p.x>=left+4&&p.x<=right-4:Math.abs(takeoff-p.x)<18;
  if(!ready)return [takeoff>p.x?'right':'left',vertical&&b.y>from.y?'내려갈 자리로 이동':'점프할 자리로 이동',takeoff,from.y-45,progress,true];
  if(vertical&&b.y>from.y)return ['dropThrough','아래 발판으로 내려가기',p.x,b.y-35,progress,true];
  const landing=vertical?p.x:dir>0?b.x+34:b.x+b.w-34;
  return ['jump',vertical?'위 발판으로 점프':(dir>0?'오른쪽':'왼쪽')+'으로 점프',landing,b.y-42,progress,true];
 }
 let cardOwner,cardKind,deadline=0;
 function firstHint(id,portal){
  const q=window.LeafChapter?.on()?LeafChapter.current():Story.current();
  const kind=q?.objectives?.find(o=>o.count<o.total)?.kind||q?.goal;
  const phase=q?.status|| (p.story.status==='ready'?'offer':p.story.count>=q?.total?'report':'active');
  const key=id==='move'?'move':portal?'portal':id==='pickup'||id==='potion'?id:
   ['left','right','talk','jump','dropThrough'].includes(id)?phase+'-'+(kind||'talk'):id;
  const now=Date.now();
  if(cardOwner===p&&cardKind===key)return now<deadline;
  cardOwner=p;cardKind=key;deadline=0;
  const seen=(p.helpSeen??={}).hints??={};
  if(seen[key])return false;
  seen[key]=true;deadline=now+3500;
  return true;
 }
 function guide(){
  // The trade hand owns this step. Don't point at the forest portal yet.
  if(Story.codexLesson())return;
  if(customGuide){
   const hint=customGuide(p);
   if(hint)return [hint.key,hint.text,hint.x,hint.y,hint.progress,hint.portal===true||hint.key==='dropThrough'];
  }
  const expedition=window.LeafFinale?.guidance?.();
  // Route prompts belong to this objective, not to the once-only control
  // lessons already learned before promotion. Keep the player's toggle.
  if(expedition)return expedition.length?[...expedition,'expedition']:undefined;
  const harvest=window.LeafHarvest?.guidance?.();
  if(harvest)return harvest.length?harvest:undefined;
  const road=window.LeafRoads?.guidance?.();
  if(road)return road.length?road:undefined;
  const q=Story.current(),a=p.story;
  if(window.LeafChapter?.on()&&LeafChapter.number()===24)return LeafChapter.guide();
  if(!q||!Story.here())return;
  if(MAPS[p.map]?.caldeon||MAPS[p.map]?.landingJob==='warrior')return LeafChapter.guide();
  const loot=Story.pickupGuide?.();
  if(loot)return loot;
  if(StoryPrologue.outside()&&a.prologue==='walk'&&p.x<StoryPrologue.doorX()-140&&(!bindings.right||bindings.right==='ArrowRight'))
   return ['move','방향키로 움직이세요.',StoryPrologue.doorX(),GROUND-212,'',true];
  // Revisit keeps its return portal. Prompt for it only after the hunt.
  if(a.huntTrip&&mobs.some(m=>m.source==='revisit'&&m.alive))return;
  if(window.LeafChapter?.on())return LeafChapter.guide();
  if(a.status==='done'&&a.id==='patrol'&&(a.journal?.windhaven?.route||MAPS[p.map].storyId==='windhaven'))return;
  const exit=Story.exit();
  if(exit!=null){
   const goal=StoryPrologue.doorX(),dest=MAPS[exit].name;
   if(p.y<GROUND-20)return ['dropThrough','아래로 내려가 포탈 찾기',p.x,GROUND-35];
   const near=Math.abs(p.x-goal)<140&&Math.abs(p.y-GROUND)<=20;
   return [near?'dropThrough':goal>p.x?'right':'left',near?dest+' 입장':dest+' 입구로 이동',goal,GROUND-252,'',true];
  }
  const marker=Story.marker();
  if(marker==null)return;
  const step=Story.lesson?.();
  if(step)return [...step,null,null];
  const progress=a.count+' / '+q.total;
  const delivery=q.id==='meal'&&a.status==='active';
  if(a.status!=='training'&&(delivery||a.status==='ready'||a.count>=q.total)){
   if(p.y<GROUND-20)return ['dropThrough',q.id==='flower'&&a.status==='active'?'1층 냇가로 내려가기':'아래로 내려가기',p.x,GROUND-35];
   const near=Math.abs(p.x-marker)<=134;
   const who=q.npc,particle=(who.charCodeAt(who.length-1)-0xac00)%28?'과':'와';
   const label=delivery?Story.objective(q):Story.soloLabel()||(a.status==='ready'?who+particle+' 대화':who+'에게 보고');
   return [near?'talk':marker>p.x?'right':'left',label,near?null:marker,GROUND-230]
  }
  if(a.status==='training'||q.goal==='레벨'||q.goal==='돌'||q.goal==='처치')return;
  if(q.id==='miaMana'&&a.status==='active'&&!a.count){
   const near=Math.abs(p.x-marker)<=134;
   return [near?'talk':marker>p.x?'right':'left','미아에게 마나 물약 구매',near?null:marker,GROUND-230];
  }
  if(q.id==='veronTrade'&&a.status==='active'){
   const near=Math.abs(p.x-marker)<=134;
   const label=a.count===0?'던컨에게 바지 한 벌 판매':'던컨에게 밀짚모자 구매';
   return [near?'talk':marker>p.x?'right':'left',label,near?null:marker,GROUND-230];
  }
  const target=Story.target();
  if(target){
   const [x,y]=target,dx=x-p.x,high=p.y-y>=64,near=Math.abs(dx)<95&&(q.id==='flower'?Math.abs(p.y-y)<=1&&Math.abs(p.vy||0)<=1:Math.abs(p.y-y)<64);
   if(q.id==='flower'&&!near){
    return ['talk','별꽃 가까이에서 따기',null,null,progress];
   }
   if(y-p.y>=64)return ['dropThrough',q.goal+' 위치로 내려가기',p.x,y-35,progress];
   if(high&&Math.abs(dx)<95)return ['jump','발판 위로 점프',x,y-109,progress];
   const verb=({farm:'당근 뽑기',fruit:'열매 따기',flower:'별꽃 따기'})[q.id]||q.goal+' 살펴보기';
   return [near?'talk':dx>=0?'right':'left',near?verb:q.goal+' 근처로 이동',near?null:x,y-109,progress]
  }
  if(q.goal==='물약')return ['potion','물약 마시기',null,null,progress];
 }
 // Native orientation points down. Quarter turns keep every two-pixel step sharp.
 const quietArrow=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const mint=['#09283e','#298fa1','#70edce','#acffda','#eaffff'];
 const aqua=['#09283e','#05718d','#00afa5','#12e2bd','#97fff2'];
 function chevron(g,half,top,colors){
  // Draw one column per logical pixel, including the shaded inner edge.
  for(let i=-half;i<half;i++){
   const d=i<0?-1-i:i,edge=half-1-d;
   const x=i*2,y=top+Math.round(edge*.9)*2;
   g.fillStyle=colors[0];g.fillRect(x,y,2,16);
   if(!edge)continue;
   g.fillStyle=colors[1];g.fillRect(x,y+2,2,11);
   g.fillStyle=colors[i<0?2:3];g.fillRect(x,y+2,2,8);
   if(edge>1){
    g.fillStyle=colors[4];g.fillRect(x,y+2,2,2);
    if(i===1||i===2)g.fillRect(x,y+4,2,2);
   }
  }
 }
 function arrow(x,y,portal){
  const left=Story.camera?.left?.()??Math.floor(cam/2)*2;
  const lift=Story.camera?.lift()??0;
  const onPortal=portal&&x>=left&&x<=left+W&&y+lift>=24&&y+lift<=696;
  const dx=x-p.x;
  const room=MAPS[p.map]?.interior,scale=room?.actorScale??1;
  const nameY=lift+p.y-124*fieldArtScale.player*scale-(room?22:14);
  const townY=onPortal?undefined:window.LeafRoads?.townGuideY?.();
  const angle=onPortal?0:Math.abs(dx)>28?-Math.sign(dx)*Math.PI/2:townY!=null?0:
    (y!=null&&y<p.y-175?Math.PI:0);
  const phase=quietArrow.matches?0:(time*.8)%1;
  const push=Math.round(2*Math.sin(phase*2*Math.PI));
  const clampX=v=>Math.round(Math.max(34,Math.min(W-34,v)));
  let cx=clampX((onPortal?x:p.x)-left);
  let cy=onPortal?lift+y-(scale>1?100:0):nameY-52;
  if(townY!=null)cy=Math.min(cy,lift+townY);
  // Keep the live name clear even when the destination comes into view.
  const px=p.x-left;
  if(Math.abs(cx-px)<96&&Math.abs(cy-nameY)<48)cy=nameY-52;
  cy=Math.round(Math.max(34,Math.min(686,cy)));
  if(Math.abs(cx-px)<96&&Math.abs(cy-nameY)<48)cx=clampX(px+(px<W/2?100:-100));
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.translate(0,push);
  const alpha=ctx.globalAlpha;
  for(let j=0;j<2;j++){
   const u=(phase+j*.5)%1;
   const v=-30+Math.round(12*u);
   ctx.globalAlpha=alpha*(.55+.45*u);
   ctx.fillStyle=aqua[0];ctx.fillRect(-2,v,5,5);
   ctx.fillStyle=u>.5?mint[4]:aqua[3];ctx.fillRect(-1,v+1,3,3);
  }
  const pulse=quietArrow.matches?0:Math.max(0,Math.sin((phase-.18)*Math.PI*2));
  ctx.globalAlpha=alpha*(.88+.12*pulse);
  chevron(ctx,6,-14,aqua);
  if(pulse>0){ctx.globalAlpha=alpha*pulse*.68;chevron(ctx,6,-14,mint)}
  ctx.globalAlpha=alpha;
  chevron(ctx,8,-1,mint);
  ctx.restore();
 }
 function frame(){
  if(started)window.LeafRoads?.gatherHint?.();
  if(started)window.LeafHarvest?.signalHint?.(ctx);
  const item=enabled&&started&&!menuOpen&&!Story.paused&&!window.leafLoading&&(Story.here()||window.LeafChapter?.on()&&LeafChapter.number()===24)&&guide();
  if(item?.[6]==='hand'){
   panel.hidden=true;
   if(!pointAtDrop(item)){hidePointer();arrow(item[2],item[3],true)}
   return;
  }
  hidePointer();
  if(!item){cardKind=null;if(!panel.hidden)panel.hidden=true;return}
  const [id,text,x,y,n='',portal=false]=item;
  if(x!=null&&Number.isFinite(x))arrow(x,y,portal);
  // The first door teaches the bound interaction key. Walking toward it
  // must never consume this instruction, even if the player stops to look.
  const atDoor=id==='dropThrough'&&portal&&p.story?.prologue==='walk'&&StoryPrologue.outside()&&
   Math.abs(p.x-StoryPrologue.doorX())<140&&Math.abs(p.y-GROUND)<=20;
  if(!text||(!atDoor&&item[6]!=='expedition'&&!firstHint(id,portal))){panel.hidden=true;return}
  const binding=id==='move'?'':Story.control(id);
  const signature=[id,text,n,binding].join('|');
  if(signature!==last){
   last=signature;
   panel.className=id==='move'?'leaf-move':'';
   glyph.textContent=id==='move'?'':'✦';
   if(id==='move')key.innerHTML='<i>↑</i><i>←</i><i>↓</i><i>→</i>';
   else key.textContent=binding;
   label.textContent=text;count.textContent=n;
  }
  // Compare screen Y, with hysteresis to avoid flicker at the threshold.
  const scene=MAPS[p.map].storyId;
  const lift=Story.camera?.lift()??0;
  // The two upper decks on the job roads can be as high as the tutorial platforms.
  const decks=MAPS[p.map].journey?.hunt||MAPS[p.map].finale;
  const high=(decks||MAPS[p.map].highlands||scene==="training"||scene==="mushroom"||scene==="crystal"||lift>0)&&p.y+lift<(panel.style.top?360:315);
  const top=high?"64%":"";
  if(panel.style.top!==top)panel.style.top=top;
  if(panel.hidden)panel.hidden=false;
 }
 return {frame,direct,toggle,enabled:()=>enabled,hide:()=>{hidePointer();customGuide=null;panel.hidden=true;last='';cardOwner=cardKind=null;deadline=0;panel.style.top=''}};
})();
window.leafGuideReady=true;

const StoryRewards=(()=>{
 const note=document.createElement('aside');
 note.id='leaf-receipt';note.hidden=true;note.setAttribute('role','status');
 note.innerHTML='<strong>QUEST COMPLETE</strong><span></span><b></b><small></small>';
 document.body.append(note);
 let timer;
 function show(q,r){
  clearTimeout(timer);
  const hunt=q.objectives?.[0]?.kind==='kill'&&q.id!==window.LeafWindhaven?.bossId&&q.id.startsWith('windhaven:');
  // Reporting the guardian also accepts the statue trial in this turn.
  // Resolve its destination only after that acceptance has committed.
  if(!hunt&&q.id!==window.LeafWindhaven?.bossId)return present(q,r);
  // A follow-up dialogue can open in the same tick as the payout.
  const owner=p,slot=activeCharacterSlot;
  function afterReport(){
   if(owner!==p||slot!==activeCharacterSlot||!started)return;
   if(window.leafLoading||StoryDialogue.active()||StoryEvents.active()||Story.paused){
    timer=setTimeout(afterReport,120);return;
   }
   present(q,r,hunt?' (Lv.'+q.level+' 기준 30%)':'');
  }
  timer=setTimeout(afterReport,0);
 }
 function present(q,r,detail=''){
  note.querySelector('span').textContent=q.title;
  const next=Story.instruction();
  note.querySelector('small').textContent=next?'다음  ›  '+next:'';
  note.querySelector('b').textContent=[r.xp&&'EXP +'+r.xp+detail,r.coins&&'코인 +'+r.coins,r.itemLabel].filter(Boolean).join('　·　');
  note.querySelectorAll('i').forEach(n=>n.remove());
  for(let i=0;i<16;i++){
   const leaf=document.createElement('i'),side=i%2?1:-1;
   leaf.style.cssText='--dx:'+side*(110+(i*31)%146)+'px;--dy:'+((i*43)%128-66)+'px;--spin:'+side*(100+i*22)+'deg;animation-delay:'+(i%5)*50+'ms';
   note.append(leaf);
  }
  note.hidden=false;
  note.getAnimations().forEach(a=>a.cancel());
  note.animate([{opacity:0,transform:'translate(-50%,12px) scale(.88)'},{opacity:1,transform:'translate(-50%,0)',offset:.13},{opacity:1,offset:.78},{opacity:0,transform:'translate(-50%,-10px)'}],{duration:2100,fill:'forwards'});
  leafSound.play('questDone');
  timer=setTimeout(()=>note.hidden=true,2100);
 }
 return {show,hide(){clearTimeout(timer);note.hidden=true}};
})();

// Gameplay frames stop on slot selection. Retire body-level prompts synchronously.
window.clearLeafFieldGuides=()=>{
 StoryTutorial.hide();
 StoryRewards.hide();
};

// Receipts are independent of quest prompts, the drop animation and its clock.
window.LeafHuntLog=(()=>{
 let owner,slot,feed,timer=0;
 const pending=[];
 function sync(){
  if(owner===p&&slot===activeCharacterSlot)return;
  owner=p;slot=activeCharacterSlot;
  pending.length=0;if(timer)clearTimeout(timer);timer=0;
  feed?.replaceChildren();
 }
 function mount(){
  const stack=document.getElementById('quickStack');
  if(!stack)return;
  feed=document.createElement('div');
  feed.id='leaf-hunt-log';feed.setAttribute('role','log');
  feed.setAttribute('aria-label','사냥 획득 내역');
  // Portrait places the XP bar directly above the keys. Use the play area there.
  const portrait=matchMedia('(orientation:portrait) and (max-width:900px)');
  const rack=document.getElementById('quickRack');
  const bar=document.getElementById('extraQuickbar');
  // Measure the visible keys only. The stack can reserve space for buffs.
  function align(){
   if(portrait.matches||!bar||!rack)return;
   feed.hidden=!stack.contains(rack);
   if(feed.hidden)return;
   const bounds=stack.getBoundingClientRect();
   const keys=bar.getBoundingClientRect();
   const scale=stack.offsetWidth&&bounds.width?bounds.width/stack.offsetWidth:1;
   const shown=keys.height>0&&!rack.classList.contains('ll-no-groups');
   feed.style.bottom=shown?((bounds.bottom-keys.top)/scale+6)+'px':'0px';
   feed.style.right=shown?((bounds.right-keys.right)/scale)+'px':'0px';
  }
  const place=()=>{
   feed.hidden=false;
   feed.style.removeProperty('bottom');
   feed.style.removeProperty('right');
   (portrait.matches?document.getElementById('game'):stack).prepend(feed);
   align();
  };
  if(bar&&rack){
   const resize=new ResizeObserver(align);
   for(const node of [stack,rack,bar])resize.observe(node);
   // Opening skills moves the rack out of the HUD, sometimes at the same size.
   new MutationObserver(align).observe(stack,{childList:true});
  }
  place();portrait.addEventListener('change',place);
 }
 function next(){
  timer=0;sync();
  if(window.LeafDisplay?.notices===false)pending.length=0;
  if(!pending.length)return;
  const line=document.createElement('div');
  line.textContent=pending.shift();
  if(feed.childElementCount===3)feed.firstElementChild.remove();
  feed.append(line);
  // Moving a line must never restart its own hold or fade.
  const fade=line.animate([{opacity:1},{opacity:0}],{delay:3000,duration:850,fill:'forwards',easing:'ease-in'});
  fade.onfinish=()=>line.remove();
  timer=setTimeout(next,200);
 }
 function push(message){
  if(window.LeafDisplay?.notices===false)return;
  sync();
  if(!feed)mount();
  if(!feed)return;
  pending.push(message);
  if(!timer)next();
 }
 return {push,sync};
})();
