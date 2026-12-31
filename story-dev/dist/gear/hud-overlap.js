'use strict';
// Keep the tracker, health panel and combat slots in the same logical coordinates as the character.
// The skills window borrows quickRack. Only fade it while it belongs to the field.
window.LeafQuestOverlap=(()=>{
 const board=document.getElementById('questPanel'),world=document.getElementById('world');
 const stack=document.getElementById('quickStack'),rack=document.getElementById('quickRack');
 const vitals=document.querySelector?.('#game .status.panel');
 const toast=document.getElementById('toast'),guide=document.getElementById('leaf-guide');
 const nav=document.querySelector?.('.topnav');
 const fixed=toast?[guide,document.getElementById('kingHUD'),nav,
  document.querySelector?.('.location'),
  document.getElementById('quickBuffs')].filter(Boolean):[];
 for(const node of document.querySelectorAll('[data-leaf-overlap]'))node.removeAttribute('data-leaf-overlap');
 if(!world)return;
 const panels=[];
 // A click on a slot or a dialogue can leave the pointer over the keys.
 // Preserve normal hover as soon as the user actually moves over the rack.
 let hoveredRoom;
 rack?.addEventListener('pointermove',()=>{if(typeof MAPS!=='undefined'&&typeof p!=='undefined'&&!menuOpen&&!window.leafLoading)hoveredRoom=MAPS[p?.map]});
 rack?.addEventListener('pointerleave',()=>{hoveredRoom=undefined});
 let previousHud,previousRoom,feed,feedCount=0;
 // Keep both objectives scrollable above the player's actual key layout.
 // Measure from the stationary top edge, even when the list is scrolled.
 function fitTracker(){
  const hud=board?.querySelector?.('#jrhud');
  if(!hud?.style)return;
  const keys=panels.find(panel=>panel.node===rack&&panel.show)?.box;
  const open=keys&&panels.some(panel=>panel.node===board&&panel.show);
  const box=open&&hud.getBoundingClientRect();
  let room='';
  if(box?.height&&box.width){
   const r=rack.getBoundingClientRect();
   if(box.left<r.right&&r.left<box.right&&r.top>box.top){
    const ratio=hud.offsetHeight?box.height/hud.offsetHeight:1;
    // Up to three pickup notices sit directly above the keys. Leave room
    // for the lines actually shown, including when the feed first mounts.
    const log=feedCount&&feed.getBoundingClientRect();
    const boundary=log?.height&&box.left<log.right&&log.left<box.right&&log.top>box.top?
     Math.min(r.top,log.top):r.top;
    room=Math.max(40,Math.floor((boundary-box.top-9)/ratio))+'px';
   }
  }
  if(hud===previousHud&&room===previousRoom)return;
  if(room)hud.style.setProperty('--jr-room',room);
  else if(previousRoom||previousHud!==hud)hud.style.removeProperty('--jr-room');
  previousRoom=room;previousHud=hud;
 }
 if(board)panels.push({node:board});
 if(stack&&rack)panels.push({node:rack});
 if(vitals)panels.push({node:vitals});
 let medal=null,guideLane=null,expires=0,zoom=1,caption='',toastBox,headroom=[],shift=0,positioned=false;
 const invalidate=()=>{expires=0;positioned=false};
 if(window.ResizeObserver){
  const observer=new ResizeObserver(invalidate);
  for(const {node} of panels)observer.observe(node);
  if(toast)observer.observe(toast);
  for(const node of fixed)observer.observe(node);
  observer.observe(world);
 }
 window.addEventListener('resize',invalidate);
 board?.addEventListener('toggle',invalidate);
 function measure(){
  const r=world.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H);
  const x=r.left+(r.width-W*scale)/2,y=r.top+(r.height-H*scale)/2;
  zoom=scale||1;
  const bounds=(n,dy=0)=>{
   const b=n.getBoundingClientRect();
   return scale&&b.width&&b.height?{left:(b.left-x)/scale,right:(b.right-x)/scale,
    top:(b.top-y-dy)/scale,bottom:(b.bottom-y-dy)/scale}:null;
  };
  for(const panel of panels)panel.box=panel.show?bounds(panel.node):null;
  fitTracker();
  // Leave four CSS pixels below the toolbar even on a letterboxed canvas.
  const bar=nav&&bounds(nav);
  update.passageY=bar?Math.max(82,Math.ceil(bar.bottom+4/zoom+1)):82;
  if(caption){
   // The previous translate is already included in getBoundingClientRect.
   // Recover the default anchor so successive measurements cannot drift.
   toastBox=bounds(toast,shift);
   headroom=fixed.map(n=>n===nav?bar:n===guide&&!guideLane?null:bounds(n)).concat(panels.map(p=>p.box)).filter(Boolean);
   if(medal){const rect=bounds(medal);if(rect)headroom.unshift(rect)}
   // The guardian HP bar, arrival gift and memory window share this canvas lane.
   if(typeof MAPS!=='undefined'&&typeof p!=='undefined'&&MAPS[p?.map]?.finale?.stage===4)
    headroom.unshift({left:W/2-258,right:W/2+258,top:80,bottom:216});
   // Passage directions are painted above play, not a DOM panel.
   if(typeof MAPS!=='undefined'&&typeof p!=='undefined'&&MAPS[p?.map]?.finale?.passage)
    headroom.unshift({left:W/2-213,right:W/2+213,top:update.passageY-2,bottom:update.passageY+62});
   // The painted road-boss HP and cast timer have no DOM rectangle.
   // Reserve the whole warning strip even on a fresh rejoin before the
   // perfect badge is visible, when an unspent-skill notice can still be up.
   if(typeof MAPS!=='undefined'&&typeof p!=='undefined'&&MAPS[p?.map]?.journey?.i===6){
    const badge=document.getElementById('perfect-status');
    headroom.unshift({left:W/2-245,right:W/2+245,top:0,
     bottom:Math.max(H*.28+45/zoom,badge&&bounds(badge)?.bottom||0)});
   }
  }
 }
 // One small soft opening follows the character. Never resize the slots,
 // edit bindings, touch cooldowns or recalculate the individual key boxes.
 function reveal(panel,box,x,y,size,working=false){
  const {node,cutout=''}=panel,{style}=node;
  if(!style)return;
  const rx=Math.ceil(((working?158:82)*size+10)*zoom),ry=Math.ceil(((working?165:120)*size+14)*zoom);
  const u=box&&Math.round((x-box.left)*zoom);
  const v=box&&Math.round((y-67*size-7-box.top)*zoom);
  const mask=box&&u>-rx&&v>-ry&&u-rx<(box.right-box.left)*zoom&&v-ry<(box.bottom-box.top)*zoom?
   'ellipse '+rx+'px '+ry+'px at '+u+'px '+v+'px':'';
  if(mask===cutout)return;
  const starting=!cutout;
  panel.cutout=mask;
  if(mask){
   style.setProperty('--leaf-cutout',mask);
   if(starting)node.setAttribute('data-leaf-mask','player');
  }else{
   node.removeAttribute('data-leaf-mask');
   style.removeProperty('--leaf-cutout');
  }
 }
 function inTown(m){
  if(!m)return false;
  if(m.finale)return m.finale.stage===0;
  if(m.journey)return m.journey.i===0||!!m.cityDistrict;
  if(m.ascent!=null||m.rabbit||m.prairie)return false;
  if(m.caldeon&&typeof mobs!=='undefined'&&mobs.some(a=>a.dust&&(a.alive||a.death>0)))return false;
  return !!(m.cityDistrict||m.caldeon||m.interior||m.yard||m.landingJob||
   m.storyId==='camp'||m.storyId==='leafHarbor'||m.storyId==='boriyeoul'||
   m.storyId==='caldeonCity'||m.storyId==='windhaven'||m.spring&&!m.spring.dry&&!window.LeafSprings?.dry?.(m));
 }
 // Move the complete message, including long Korean text, as a unit.
 // Prefer its ordinary anchor and keep the chosen lane for this message
 // until it would actually cover the player or a control again.
 function arrange(x,y,size){
  if(!toastBox)return;
  const {top,bottom,left,right}=toastBox,h=bottom-top,gap=8/zoom;
  const hero={left:x-51*size,right:x+51*size,top:y-132*size-30,bottom:y+6};
  const witness=window.LeafCityDrills?.bounds?.(x,y)||window.LeafFirstOath?.bounds?.(x,y)||window.LeafFieldStories?.bounds(x,y);
  const avoid=[hero,...headroom,...(witness?[witness]:[])].filter(b=>b.right+gap>left&&b.left-gap<right);
  const m=typeof MAPS!=='undefined'&&typeof p!=='undefined'&&MAPS[p?.map];
  // Name (148px), quest mark and the moving arrow at 248px are painted in
  // world space. Project only the street characters under the notice.
  if(m?.finale?.stage===0&&m.npcs&&Number.isFinite(p.x)&&Number.isFinite(p.y)){
   for(const npc of m.npcs){
    const u=x-p.x+npc.x,base=y-p.y+(npc.y??m.groundY);
    const half=Math.max(48,(npc.npcName?.length||0)*8+4);
    if(u+half+gap>left&&u-half-gap<right&&Number.isFinite(base))
     avoid.push({top:base-282,bottom:base+6});
   }
  }
  const free=t=>t>=gap&&t+h<=H-gap&&avoid.every(b=>t+h+gap<=b.top||t-gap>=b.bottom);
  if(positioned&&free(top+shift/zoom))return;
  // Stack below an active medal first. The teacher's name and optional
  // drill prompt are painted into the scene just above the player.
  const choices=[top,H*.16,...(medal?headroom.map(b=>b.bottom+gap+1/zoom):[]),
   ...avoid.flatMap(b=>[b.bottom+gap+1/zoom,b.top-gap-h-1/zoom]),gap];
  const chosen=choices.find(free)??choices.find(t=>t>=gap&&t+h<=H-gap&&
   (t+h+gap<=hero.top||t-gap>=hero.bottom))??top;
  const pixels=Math.round((chosen-top)*zoom);
  positioned=true;
  if(pixels===shift)return;
  shift=pixels;
  const {style}=toast;
  if(shift)style.setProperty('--leaf-notice-y',shift+'px');
  else style.removeProperty('--leaf-notice-y');
 }
 // One cached rack rectangle covers all slot arrangements. Mask only the
 // part of the painted cue that actually crosses it, in the same camera
 // transform as the hero (including camera lift and skill displacement).
 function combat(panel,box,x,y){
  const {node}=panel,{style}=node;
  if(!style)return;
  const map=box&&typeof MAPS!=='undefined'&&typeof p!=='undefined'&&MAPS[p?.map];
  const field=map?.finale?.stage?window.LeafFinale:map?.journey?.i===6?window.LeafRoads:null;
  let layers='';
  if(field?.combatCues&&Number.isFinite(p.x)&&Number.isFinite(p.y)){
   const dx=x-p.x-box.left,dy=y-p.y-box.top,w=box.right-box.left,h=box.bottom-box.top;
   let count=0;
   field.combatCues((wx,wy,half,height)=>{
    if(count>=8||!(half>0&&height>0))return;
    const l=Math.max(0,dx+wx-half),r=Math.min(w,dx+wx+half);
    const top=Math.max(0,dy+wy-height),bottom=Math.min(h,dy+wy+5);
    if(!(r>l&&bottom>top))return;
    const rx=Math.ceil(((r-l)*.76+12)*zoom),ry=Math.ceil(((bottom-top)*.79+9)*zoom);
    const cx=Math.round((r+l)*zoom/2),cy=Math.round((top+bottom)*zoom/2);
    // Small screen-edge slivers must not blank an entire key.
    const alpha=Math.min(.92,.16+Math.max(0,14-Math.min(r-l,bottom-top))*.05).toFixed(2);
    if(count++)layers+=',';
    layers+='radial-gradient(ellipse '+rx+'px '+ry+'px at '+cx+'px '+cy+'px,rgba(0,0,0,'+alpha+') 0 57%,#000 100%)';
   });
  }
  if(layers===(panel.cues||''))return;
  if(layers){
   style.setProperty('--leaf-cues',layers);
   if(!panel.cues)node.setAttribute('data-leaf-combat','on');
  }else{
   node.removeAttribute('data-leaf-combat');
   style.removeProperty('--leaf-cues');
  }
  panel.cues=layers;
 }
 function fade(panel,on){
  if(on===panel.dim)return;
  panel.dim=on;
  if(on)panel.node.setAttribute('data-leaf-overlap','player');
  else panel.node.removeAttribute('data-leaf-overlap');
 }
 // Fade the part of the rack above the street, leaving the lower keys readable.
 // Convert camera-relative ground to CSS pixels once per change, not per key.
 function streetEdge(panel,m,y){
  const {box,node}=panel;
  const edge=m&&box&&Number.isFinite(m.groundY)&&Number.isFinite(p.y)?
   Math.ceil((m.groundY+y-p.y+3-box.top)*zoom):0;
  const value=edge>0?edge+'px':'';
  if(value===(panel.edge||''))return;
  if(value)node.style.setProperty('--leaf-street-edge',value);
  else node.style.removeProperty('--leaf-street-edge');
  panel.edge=value;
 }
 function update(x,y,scale){
  update.passageViewY=typeof p!=='undefined'&&Number.isFinite(p?.y)?y-p.y:0;
  let visible=false;
  const windows=window.LeafWindows;
  feed??=document.getElementById('leaf-hunt-log');
  const lines=feed&&!feed.hidden&&feed.childElementCount||0;
  if(lines!==feedCount){feedCount=lines;invalidate()}
  const editing=windows&&(windows.has('skills')||windows.has('settings')||windows.has('inventory')||windows.has('character'));
  const message=toast&&!toast.hidden&&!menuOpen&&!window.leafLoading&&toast.style?.opacity==='1'?toast.textContent:'';
  if(message!==caption){caption=message;positioned=false;if(caption)invalidate()}
  // The achievement banner may be inserted after the field HUD is built.
  const badge=caption&&document.getElementById('medals-toast');
  const notice=badge&&!badge.hidden?badge:null;
  if(notice!==medal){medal=notice;invalidate()}
  // The tutorial guide switches between upper and lower lanes when climbing.
  // The box can change position without an observer resize.
  const lane=caption&&guide&&!guide.hidden?guide.style?.top||'upper':null;
  if(lane!==guideLane){guideLane=lane;invalidate()}
  for(const panel of panels){
   const n=panel.node,show=!n.hidden&&!menuOpen&&!window.leafLoading&&
    (n===board||!editing)&&(n!==rack||!stack.hidden&&stack.contains(rack));
   if(show!==panel.show){panel.show=show;invalidate()}
   if(show)visible=true;
   else{if(panel.edge)streetEdge(panel,null);fade(panel,false);if(panel.cues)combat(panel,null);if(panel.cutout)reveal(panel,null,x,y,scale)}
  }
  // A pointer left on the slot-selection button may now be over the
  // quick keys. Do not let this passive hover obscure an entire course.
  const training=window.LeafCityDrills?.bounds?.(x,y)||window.LeafFirstOath?.bounds(x,y);
  let street;
  if(rack?.toggleAttribute){
   const field=!editing&&!menuOpen&&!window.leafLoading&&stack&&!stack.hidden&&stack.contains(rack);
   const m=typeof MAPS!=='undefined'&&typeof p!=='undefined'&&MAPS[p?.map];
   if(field&&!training&&inTown(m))street=m;
   rack.toggleAttribute('data-city-aim',!!(field&&training));
   if(!field||training)rack.toggleAttribute('data-leaf-work',false);
   const battle=field&&(m?.finale?.stage>0||m?.journey?.i===6);
   if(!field||m!==hoveredRoom||typeof Story!=='undefined'&&Story.paused)hoveredRoom=undefined;
   // The slot-selection button can land on top of these keys without a
   // pointer move. Only deliberate movement in this room reveals the rack.
   rack.toggleAttribute('data-rack-hover',!!(m&&hoveredRoom===m));
   rack.toggleAttribute('data-combat-hover',!!(battle&&hoveredRoom===m));
   rack.toggleAttribute('data-city-street',!!street);
   rack.toggleAttribute('data-city-hover',!!(street&&hoveredRoom===m));
  }
  if(!visible&&!caption)return;
  const now=performance.now();
  // Handle position-only shifts without forcing layout every frame.
  if(now>=expires){measure();expires=now+250}
  if(caption)arrange(x,y,scale);
  const witness=training||window.LeafFieldStories?.bounds(x,y);
  const fishing=window.LeafLife?.fishing?.();
  const work=fishing||window.LeafGuild?.motion?.();
  // Keep active tools visible through the slot rack, even if the pointer
  // was left over it after selecting a character. Never alter the bindings.
  const offset=fishing?37:work?(work.dir<0?-22:22):0;
  const workX=x+offset*scale;
  for(const panel of panels){
   if(!panel.show)continue;
   if(panel.node===rack){
    streetEdge(panel,work?null:street,y);
    combat(panel,training||work?null:panel.box,x,y);
   }
   if(panel.node===rack&&training){
    // All upcoming targets and marks should remain visible during an
    // exercise. Hover, keyboard focus and open windows still take priority.
    if(panel.cutout)reveal(panel,null,x,y,scale);
    fade(panel,true);continue;
   }
   const {box,dim}=panel,pad=dim?10:3;
   const gate=panel.node===board&&(window.LeafRoads?.portalHint?.()||window.LeafFinale?.portalHint?.());
   const coversBite=panel.node===board&&box&&fishing&&box.bottom>y-256&&box.top<y&&box.left<x+257&&box.right>x-249;
   const coversSite=coversBite||box&&witness&&witness.right>box.left&&witness.left<box.right&&witness.bottom>box.top&&witness.top<box.bottom;
   const coversGate=box&&gate&&gate.right>box.left&&gate.left<box.right&&
      gate.bottom>box.top&&gate.top<box.bottom;
   const working=!!work&&panel.node===rack,radius=working?92:47,cx=working?workX:x;
   const coversPlayer=box&&cx+radius*scale+pad>box.left&&cx-radius*scale-pad<box.right&&
        y+pad>box.top&&y-(working?190:132)*scale-pad<box.bottom;
   if(panel.node===rack)rack.toggleAttribute?.('data-leaf-work',!!(working&&coversPlayer));
   // Prefer the player when the same HUD also covers a field target.
   // Do not put two different mask centers on the same panel each frame.
   if(panel.node!==board){
    if(coversPlayer)reveal(panel,box,cx,y,scale,working);
    else if(coversSite)reveal(panel,box,witness.x,witness.y,1.15);
    else if(panel.cutout)reveal(panel,null,x,y,scale);
   }
   fade(panel,!!(coversSite||coversGate||coversPlayer));
  }
 }
 return update;
})();
