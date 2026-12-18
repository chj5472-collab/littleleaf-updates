'use strict';
// Field-only presentation. Do not move the HUD, modify input or write to actors.
(()=>{
 const world=$('world'),quest=$('questPanel'),rack=$('quickRack'),stack=$('quickStack');
 if(!world||!quest||!rack||!stack)return;
 const group=node=>({node,boxes:[],mode:'',lastHit:0,marked:false});
 const board=group(quest),keys=group(rack);
 const attribute='data-leaf-overlap';
 let active=false,dirty=true,nextMeasure=0,open,hidden;
 const invalidate=()=>{dirty=true};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(invalidate):null;
 const targets=[world,$('game'),quest,rack,$('extraQuickbar')].filter(Boolean);
 // Reuse the centered, aspect-fit transform used for field clicks, not the
 // backing store size (the renderer may increase that for high DPI screens).
 function measure(now){
  dirty=false;nextMeasure=now+400;open=quest.open;hidden=quest.hidden;
  board.boxes.length=keys.boxes.length=0;
  const canvas=world.getBoundingClientRect();
  const scale=Math.min(canvas.width/W,canvas.height/H);
  if(!(scale>0))return;
  const left=canvas.left+(canvas.width-W*scale)/2,top=canvas.top+(canvas.height-H*scale)/2;
  function include(target,node){
   if(!node||node.hidden)return;
   const r=node.getBoundingClientRect();
   const l=Math.max(0,(r.left-left)/scale),t=Math.max(0,(r.top-top)/scale);
   const right=Math.min(W,(r.right-left)/scale),bottom=Math.min(H,(r.bottom-top)/scale);
   if(l<right&&t<bottom)target.boxes.push({l,t,right,bottom});
  }
  if(!hidden){
   include(board,quest);
   if(open)include(board,quest.querySelector('.quest-paper'));
  }
  if(!rack.hidden&&stack.contains(rack)){
   // Includes the absolute navigation keys to the left of extraQuickbar.
   // Empty space between the keyboard and HUD notices is not a key.
   for(const key of rack.querySelectorAll('.slot'))include(keys,key);
  }
 }
 function intersects(boxes,x,y,half,height,foot){
  for(let i=0;i<boxes.length;i++){
   const b=boxes[i];
   if(x+half>b.l&&x-half<b.right&&y+foot>b.t&&y-height<b.bottom)return true;
  }
  return false;
 }
 function overlap(boxes,hero){
  if(!boxes.length)return '';

  const size=fieldArtScale.player;
  if(intersects(boxes,hero.x,hero.y,39*size,124*size,3*size))return 'player';
  // Visible bounds relative to each (64,114) foot, not the whole
  // 128px transparent cell. Maximum lift is 11px for caps and 12px for gems.
  const scale=fieldArtScale.monster;
  for(let i=0;i<mobs.length;i++){
   const m=mobs[i];
   const gem=m.monsterId==='crystal_slime';
   const grass=m.monsterId==='grass_slime'&&['farm','hill','wind','training'].includes(MAPS[p.map]?.storyId);
   if(!m.alive||(!grass&&!gem&&m.monsterId!=='mushroom_slime'))continue;
   const hurt=m.hurt>0,strike=!hurt&&time<m.strikeEnd,walking=!hurt&&!strike&&m.walking;
   const half=grass?42:gem?43:hurt?47:strike?51:walking?46:43;
   const height=grass?92:gem?(walking?88:76):hurt?85:strike?67:walking?106:84;
   const point=StoryCamera.screen(m.x,m.y);
   if(intersects(boxes,point.x,point.y,half*scale,height*scale,scale))return 'monster';
  }
  return '';
 }
 function update(target,now,hero){
  const mode=overlap(target.boxes,hero);
  if(mode)target.lastHit=now;
  // A brief delay keeps the HUD steady during a hop across an edge.
  else if(target.boxes.length&&now-target.lastHit<120)return;
  if(mode===target.mode)return;
  target.mode=mode;target.marked=true;target.node.setAttribute(attribute,mode);
 }
 function leave(){
  if(!active)return;
  active=false;observer?.disconnect();
  for(const target of [board,keys]){
   if(target.marked)target.node.removeAttribute(attribute);
   target.marked=false;target.mode='';target.lastHit=0;target.boxes.length=0;
  }
 }
 const lowlands=new Set(['village','farm','hill','mushroom','crystal','homeYard','fire','ruins','camp','trial','windhaven']);
 function frame(now){
  requestAnimationFrame(frame);
  const map=p&&MAPS[p.map],scene=map?.storyId;
  if(!started||window.leafLoading||menuOpen||(!map?.highlands&&!lowlands.has(scene))||
     document.hidden||Story.paused||StoryTrial.active()||StoryEvents.active()||StoryDialogue.active()){
   leave();return;
  }
  if(!active){
   active=dirty=true;
   for(const node of targets)observer?.observe(node);
  }
  if(dirty||now>=nextMeasure||open!==quest.open||hidden!==quest.hidden)measure(now);
  const hero=StoryCamera.screen(p.x,p.y);
  update(board,now,hero);update(keys,now,hero);
 }
 quest.addEventListener('toggle',invalidate);
 window.addEventListener('resize',invalidate,{passive:true});
 window.addEventListener('scroll',invalidate,{passive:true,capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else invalidate()});
 window.addEventListener('pagehide',leave);
 // The game's DOMContentLoaded callback registers the field frame first.
 const begin=()=>requestAnimationFrame(frame);
 if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',begin,{once:true});
 else begin();
})();
