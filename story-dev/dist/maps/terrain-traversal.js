'use strict';
// World-space traversal. Static map terrain is never mutated; moving decks
// enter the collision list only for the currently active map.
const TerrainTraversal=(()=>{
 const configs=Object.freeze({
  training:Object.freeze({
   climbs:[
    {id:'training-ladder',type:'ladder',x:2600,top:366,bottom:574},
    {id:'training-rope',type:'rope',x:2085,top:158,bottom:366}
   ],
   movers:[
    {id:'training-ferry',type:'horizontal',x:1622,y:457,toX:2236,toY:457,w:220,seconds:6.8},
    {id:'training-lift',type:'vertical',x:2784,y:536,toX:2784,toY:54,w:160,seconds:6}
   ]
  })
 });
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const inside=(p,b)=>p.x>b.x-12&&p.x<b.x+b.w+12;
 const pause=.85;
 let active=null;
 function install(map,config=configs[map?.storyId]){
  if(!map||!config)return;
  // Copy definitions so future maps can reuse the same templates.
  map.traversal={climbs:config.climbs.map(c=>({...c})),movers:config.movers.map(m=>({...m}))};
 }
 function enter(map){
  active=null;
  if(!map?.traversal)return map.platforms;
  const movers=map.traversal.movers.map(m=>({...m,movingTerrain:true,elapsed:0,prevX:m.x,prevY:m.y,startX:m.x,startY:m.y}));
  active={map,climbs:map.traversal.climbs,movers,climbing:null};
  active.surfaces=[...map.platforms,...movers];
  return active.surfaces;
 }
 function surfaces(ledges){
  return active&&active.map.platforms===ledges?active.surfaces:ledges;
 }
 function phase(b){
  const period=2*(b.seconds+pause),t=b.elapsed%period;
  if(t<pause)return 0;
  if(t<pause+b.seconds)return (t-pause)/b.seconds;
  if(t<2*pause+b.seconds)return 1;
  return 1-(t-2*pause-b.seconds)/b.seconds;
 }
 function advance(map,p,dt,canCarry=true){
  if(active?.map!==map)return;
  const rider=canCarry&&!active.climbing&&Math.abs(p.vy)<.01?
   active.movers.find(b=>Math.abs(p.y-b.y)<.02&&inside(p,b)):null;
  for(const b of active.movers){
   b.carried=b===rider;
   b.prevX=b.x;b.prevY=b.y;b.elapsed+= Math.max(0,Math.min(.1,dt));
   const f=phase(b);
   b.x=b.startX+(b.toX-b.startX)*f;
   b.y=b.startY+(b.toY-b.startY)*f;
  }
  if(rider){
   p.x=clamp(p.x+rider.x-rider.prevX,35,map.width-35);
   p.y=rider.y;
  }
 }
 function valid(c,p,dir){
  return Math.abs(p.x-c.x)<= (c.type==='rope'?30:28)&&p.y>=c.top-7&&p.y<=c.bottom+9&&
   (dir<0?p.y>c.top+1:p.y<c.bottom-1);
 }
 function attach(map,p,dir,horizontal=0){
  if(active?.map!==map)return false;
  if(active.climbing){
   if(!horizontal||active.climbing.type==='rope'&&dir<0)return true;
   detach();return false;
  }
  const c=active.climbs.find(c=>valid(c,p,dir));
  if(!c)return false;
  const aerial=c.type==='rope'&&dir<0&&(Math.abs(p.vy)>.01||
   (p.y!==574&&!active.surfaces.some(b=>p.x>=b.x-12&&p.x<=b.x+b.w+12&&Math.abs(p.y-b.y)<.01)));
  if(horizontal&&!aerial)return false;
  active.released=false;
  active.climbing=c;
  active.carryInput=aerial&&!!horizontal;
  active.facing=p.dir===-1?-1:1;
  active.startY=p.y;
  p.x=c.x;p.y=clamp(p.y,c.top,c.bottom);p.vx=p.vy=0;
  return true;
 }
 function stepClimb(map,p,dt,{up=false,down=false,horizontal=0,blocked=false}={}){
  if(active?.map!==map)return false;
  if(blocked){detach();return false}
  if(!up)active.released=false;
  if(active.released)return false;
  if(!horizontal)active.carryInput=false;
  if(active.climbing&&horizontal&&!active.carryInput){
   active.released=up&&active.climbing.type==='rope';
   detach();return false;
  }
  const dir=Number(down)-Number(up);
  if(!active.climbing&&(!dir||!attach(map,p,dir,horizontal)))return false;
  const c=active.climbing;
  // A teleported or scripted character must not snap back to the rope.
  if(Math.abs(p.x-c.x)>32||p.y<c.top-8||p.y>c.bottom+10){active.climbing=null;return false}
  p.x=c.x;p.vx=p.vy=0;
  const next=p.y+dir*(c.type==='rope'?145:170)*Math.max(0,Math.min(.1,dt));
  p.y=clamp(next,c.top,c.bottom);
  if(dir<0&&p.y===c.top||dir>0&&p.y===c.bottom)active.climbing=null;
  // This frame has already resolved vertical movement, even at an endpoint.
  return true;
 }
 function detach(){if(active)active.climbing=null}
 function climbing(map){return active?.map===map?active.climbing:null}
 // A rising lift can cross a falling hero between ticks. Use the previous
 // deck top for the approach test; a deliberate down-jump starts below it.
 function landed(b,x,old,y,vy){
  if(vy<0||!inside({x},b)||y<b.y)return false;
  const was=b.movingTerrain?b.prevY:b.y;
  // A descending deck can move exactly the two pixels of a down-jump.
  // Only a rider carried this tick may use the new top as the previous height.
  return old<=was+1||b.carried===true&&Math.abs(old-b.y)<.02;
 }
 function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function rope(g,x,top,bottom,thick=6){
  rect(g,x-thick/2,top,thick,bottom-top,'#473426');
  rect(g,x-thick/2+1,top,2,bottom-top,'#b69a61');
  for(let y=top+4;y<bottom;y+=10)rect(g,x-1,y,thick/2+1,2,'#e0c08c');
 }
 function ladder(g,c){
  const {x,top,bottom}=c;
  for(const dx of [-23,17]){
   rect(g,x+dx-2,top-8,10,bottom-top+8,'#38271c');
   rect(g,x+dx,top-8,6,bottom-top+8,'#9a6334');
   rect(g,x+dx,top-8,2,bottom-top+8,'#d2a45e');
  }
  for(let y=top+8;y<bottom;y+=19){
   rect(g,x-22,y,44,7,'#3f2c20');
   rect(g,x-22,y,44,4,'#b88046');rect(g,x-20,y,40,1,'#e1b36d');
   rect(g,x-19,y+3,3,3,'#78604c');rect(g,x+17,y+3,3,3,'#78604c');
  }
 }
 function vine(g,c){
  const {x,top,bottom}=c;
  rect(g,x-15,top-10,30,9,'#463421');
  rect(g,x-13,top-10,26,3,'#a98146');
  rope(g,x,top-3,bottom,10);
  for(let y=top+12;y<bottom;y+=31){
   rect(g,x-7,y,14,6,'#6a4a2b');rect(g,x-6,y,12,2,'#ceab71');
  }
 }
 function deck(g,b){
  const {x,y,w}=b;
  // The top edge equals the collision plane (y), not the ornament.
  rect(g,x,y,w,23,'#3d2a1b');
  rect(g,x+3,y,w-6,5,'#d6ad64');
  rect(g,x+3,y+5,w-6,12,'#9a6333');
  rect(g,x+4,y+17,w-8,4,'#614029');
  for(let k=x+17;k<x+w-10;k+=25){
   rect(g,k,y+6,2,11,'#57391f');rect(g,k+3,y+7,12,1,'#c58d47');
  }
  for(const k of [x+3,x+w-13]){
   rect(g,k,y+1,10,19,'#65666a');rect(g,k+1,y+1,3,17,'#d8b47b');
   rect(g,k+4,y+7,3,3,'#eed9a5');
  }
  rect(g,x+w/2-12,y+11,24,8,'#41352c');
  rect(g,x+w/2-9,y+12,18,4,b.type==='vertical'?'#75d5d2':'#ffd785');
 }
 function label(g,s,x,y){
  g.font='bold 14px system-ui';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(s).width+16;
  rect(g,x-w/2,y-12,w,24,'#18352de8');rect(g,x-w/2,y-12,w,1,'#cdae71');
  g.fillStyle='#fff0b4';g.fillText(s,Math.round(x),Math.round(y));
 }
 function draw(g,map,p,view,span,lift,keys){
  if(active?.map!==map)return;
  const visible=(x,w)=>x+w>=view-30&&x<=view+span+30;
  const shown=(a,b)=>b+lift>=-40&&a+lift<=760;
  g.save();g.imageSmoothingEnabled=false;
  for(const c of active.climbs){
   if(!visible(c.x-25,50)||!shown(c.top,c.bottom))continue;
   if(c.type==='ladder')ladder(g,c);else vine(g,c);
   if(c.type==='ladder'&&Math.abs(p.x-c.x)<95&&p.y>=c.top-40&&p.y<=c.bottom+30&&!active.climbing)
    label(g,'사다리 · '+keys,c.x,clamp(p.y-145,c.top-30,c.bottom-30));
  }
  for(const b of active.movers){
   const lo=Math.min(b.startX,b.toX),hi=Math.max(b.startX,b.toX)+b.w;
   const top=Math.min(b.startY,b.toY),bottom=Math.max(b.startY,b.toY);
   if(!visible(lo,hi-lo)||!shown(top,bottom))continue;
   if(b.type==='vertical'){
    for(const x of [b.x+8,b.x+b.w-8])rope(g,x,top-12,b.y,4);
    rect(g,b.x,top-12,b.w,8,'#493423');rect(g,b.x+4,top-12,b.w-8,2,'#b28d54');
   }else{
    // Subtle timber guide marks define the horizontal travel path.
    for(let x=b.startX+10;x<b.toX+b.w-10;x+=28)rect(g,x,b.y+15,15,2,'#b99963a0');
   }
   if(visible(b.x,b.w)&&shown(b.y,b.y+26))deck(g,b);
   if(Math.abs(p.x-(b.x+b.w/2))<b.w/2+70&&Math.abs(p.y-b.y)<100)
    label(g,b.type==='vertical'?'승강 발판':'이동 발판',b.x+b.w/2,b.y+39);
  }
  g.restore();
 }
 // One stride spans two handholds. Drive the pose from distance so hanging
 // freezes the grip, and descending follows the same holds in reverse.
 function climber(g,map,p,frame){
  const c=climbing(map);
  if(c?.type!=='rope'||!frame)return false;
  const {surface,x,y,unit}=frame;
  const phase=(active.startY-p.y)/78;
  const cycle=phase-Math.floor(phase);
  const rock=Math.sin(cycle*2*Math.PI),pull=Math.cos(cycle*4*Math.PI);
  const bx=-31+rock*2,by=-4+pull*1.6;
  function piece(l,t,w,h,dx,dy,dw=w,dh=h){
   g.drawImage(surface,x+l*unit,y+t*unit,w*unit,h*unit,dx,dy,dw,dh);
  }
  function limb(a,b,thickness,shade,color,light){
   const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   g.save();g.translate(...a);g.rotate(Math.atan2(dy,dx));
   g.lineCap='round';
   for(const [size,offset,ink] of [[thickness+3,0,'#43251d'],[thickness,0,shade],[thickness*.70,-1,color],[thickness*.22,-thickness*.27,light]]){
    g.strokeStyle=ink;g.lineWidth=size;g.beginPath();g.moveTo(0,offset);g.lineTo(len,offset);g.stroke();
   }
   g.restore();
  }
  function bend(a,b,len,sign){
   const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.1,Math.hypot(dx,dy));
   const s=sign*Math.sqrt(Math.max(0,len*len-d*d/4))/d;
   return [(a[0]+b[0])/2-s*dy,(a[1]+b[1])/2+s*dx];
  }
  function stride(t){
   t-=Math.floor(t);
   // While supporting the body the hand stays at the same world Y.
   const u=Math.max(0,(t-.54)/.46);
   return [t-u*u*(3-2*u)-.27,Math.sin(u*Math.PI)];
  }
  const mask=frame.mask||0;
  function arm(front){
   const [reach,lift]=stride(cycle+(front?0:.5));
   const hand=[-lift*6,-126+reach*78],shoulder=[bx+(front?-10:9),by-104];
   const elbow=bend(shoulder,hand,30,1);
   const shirt=mask&4?['#886344','#cdab76','#efd49c']:['#514124','#796334','#a28d4a'];
   limb(shoulder,elbow,15,...shirt);
   limb(elbow,hand,11,'#b96947','#e29868','#ffcf98');
   const mid=[elbow[0]*.72+shoulder[0]*.28,elbow[1]*.72+shoulder[1]*.28];
   limb(mid,elbow,14,'#a67854','#ebcc98','#fff4cd');
   piece(-22,-72,15,18,hand[0]-8,hand[1]-8,16,17);
  }
  function leg(front){
   const [reach,lift]=stride(cycle+(front ? .5 : 0)+.09);
   const hip=[bx+(front?-7:6),by-62],ankle=[-10-lift*6,-28+reach*50];
   const knee=bend(hip,ankle,32,-1);
   const pants=mask&8?['#653521','#935132','#b87846']:['#402422','#623934','#865444'];
   limb(hip,knee,18,...pants);limb(knee,ankle,13,...pants);
   g.save();g.translate(...ankle);g.rotate(-.18+lift*.32);
   piece(-20,-29,34,29,-9,-10,28,24);g.restore();
  }
  g.save();g.translate(p.x,p.y);g.scale(active.facing*124/176,124/176);
  g.imageSmoothingEnabled=true;
  leg(false);arm(false);
  // Keep the equipped hair, hat, torso and cape from the current idle atlas.
  piece(-72,-220,128,159,bx-72,by-220);
  piece(-72,-61,49,32,bx-72,by-61);
  leg(true);
  piece(-3,-99,16,34,bx-19,by-99,28,34);
  arm(true);
  g.restore();return true;
 }

 function minimap(g,map,xPos,yPos){
  if(active?.map!==map)return;
  g.save();
  for(const c of active.climbs){
   g.fillStyle=c.type==='ladder'?'#d4a869':'#ccb082';
   g.fillRect(xPos(c.x)-.7,yPos(c.top),1.4,Math.max(2,yPos(c.bottom)-yPos(c.top)));
  }
  for(const b of active.movers){
   g.fillStyle='#71d8d1';
   g.fillRect(xPos(b.x),yPos(b.y),Math.max(2,xPos(b.x+b.w)-xPos(b.x)),2);
  }
  g.restore();
 }
 return Object.freeze({install,enter,surfaces,advance,attach,stepClimb,detach,climbing,climber,landed,draw,minimap});
})();
