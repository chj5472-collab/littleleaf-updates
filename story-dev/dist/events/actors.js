'use strict';
// Actors use world-space foot positions. Only the cue and the final mark survive a save.
const StoryActors=(()=>{
 let archer;
 let active=null;
 // Keep actual field actors, including those outside the camera. Dialogue
 // portraits, empty buildings and solo quest targets never enter this list.
 const points=new Set(),names=new Map();
 let frameMap;
 function beginFrame(){
  frameMap=p.map;
  points.clear();names.clear();
 }
 function markNpc(x,name){
  if(frameMap===p.map&&Number.isFinite(x)){points.add(x);if(name)names.set(x,name)}
 }
 function minimapPoints(fallback){
  markNpc(fallback);return frameMap===p.map?[...points]:[];
 }
 function minimapEntries(fallback,name){
  markNpc(fallback,name);return frameMap===p.map?[...points].map(x=>({x,name:names.get(x)})):[];
 }
 function drawMinimap(g,xPos,yPos,fallback){
  markNpc(fallback);
  if(frameMap!==p.map||!points.size)return;
  const placed=[];
  g.save();
  for(const x of points){
   const px=Math.round(xPos(x));
   let py=Math.round(yPos(GROUND))-15;
   // Keep the player's diamond and portals clear at the same world X.
   while(py>12&&placed.some(([a,b])=>Math.abs(px-a)<9&&b===py))py-=10;
   placed.push([px,py]);
   g.beginPath();
   g.arc(px,py-2,2.4,0,Math.PI*2);
   g.moveTo(px-3.5,py+4);
   g.quadraticCurveTo(px-3.5,py,px,py);
   g.quadraticCurveTo(px+3.5,py,px+3.5,py+4);
   g.closePath();
   g.strokeStyle='#352311';g.lineWidth=2;g.lineJoin='round';g.stroke();
   g.fillStyle='#ffda70';g.fill();
  }
  g.restore();
 }
 const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
 function imageFor(name){
  if(name==='엘리나')return StoryField.elina();
  if(name==='로빈'){
   if(!archer){archer=new Image();archer.src='assets/npcs/mentor-archer.webp'}
   if(archer.naturalWidth)return archer;
  }
  return STARTER_NPCS[['루미','미아'].includes(name)?0:name==='레온'?2:1].image;
 }
 function sprite(name,x,dir,speed=0,travel=0,opacity=1){
  if(opacity<=0)return;
  markNpc(x,name);
  if(x<cam-100||x>cam+W+100)return;
  const running=speed>300,moving=speed>0;
  const phase=travel*Math.PI/(running?66:39),lift=moving?Math.abs(Math.sin(phase)):0;
  const h=name==='로빈'?117:122;
  ctx.save();ctx.globalAlpha*=opacity;
  if(name==='엘리나'&&MAPS[p.map].storyId==='fire'){
   const fallen=StoryField.elina(true);
   if(fallen.naturalWidth){
    ellipse(ctx,x,GROUND-1,67,6,'#26151d88');
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(fallen,x-75,GROUND-46,150,50);
   }
   ctx.restore();return;
  }
  const scale=MAPS[p.map].interior?.actorScale??1;
  if(scale!==1){
   ctx.translate(x,GROUND);ctx.scale(scale,scale);ctx.translate(-x,-GROUND);
  }
  ellipse(ctx,x,GROUND-1,23-lift*3,4,'#241e2559');
  if(running){
   for(let i=0;i<5;i++){
    const u=(travel/85+i*.21)%1;
    ctx.globalAlpha=opacity*(1-u)*.56;
    ellipse(ctx,x-dir*(10+u*62),GROUND-3-u*(10+i*4),2+u*6,2+u*3,'#e7c990');
   }
   ctx.globalAlpha=opacity;
  }
  if(typeof StoryMotionArt!=='undefined'&&StoryMotionArt.actor(ctx,name,x,GROUND,dir,speed,travel)){
   ctx.restore();return;
  }
  const art=imageFor(name);
  ctx.translate(Math.round(x),GROUND-Math.round(lift*(running?6:2)));
  ctx.scale(dir,1);
  if(moving)ctx.rotate(running?.105:.033);
  if(art?.naturalWidth){
   const w=name==='엘리나'?46.5:h*art.naturalWidth/art.naturalHeight;
   if(name==='엘리나')ctx.scale(-1,1);
   const left=name==='엘리나'?-20:-w/2;
   if(!moving)ctx.drawImage(art,left,-h,w,h);
   else{
    // Temporary gait for the existing field portraits until the motion sheets arrive.
    const split=Math.round(art.naturalHeight*.79),leg=h*(1-split/art.naturalHeight);
    ctx.drawImage(art,0,0,art.naturalWidth,split,left,-h,w,h-leg+.5);
    for(const sign of [-1,1]){
     const half=art.naturalWidth/2,side=sign===1?1:0;
     ctx.save();ctx.translate(left+w*(side+.5)/2,-leg);
     ctx.rotate(sign*Math.sin(phase)*(running?.55:.26));
     ctx.drawImage(art,side*half,split,half,art.naturalHeight-split,-w/4,-1,w/2,leg+1);
     ctx.restore();
    }
   }
  }else block(ctx,-18,-106,36,106,'#725a50');
  ctx.restore();
 }
 function draw(){
  if(!active||active.state!==p.story||active.map!==p.map)return false;
  const a=active;
  sprite(a.name,a.x,a.dir,a.speed,a.distance,a.alpha);
  return true
 }
 function tick(){
  const state=p.story,cue=state?.actorCue;
  if(!cue||active||Story.paused||!started||menuOpen||window.leafLoading||action||p.vy||p.y!==GROUND)return;
  const place=MAPS[p.map].storyId;
  const elinaExit=cue==='elinaExit',depart=elinaExit||cue==='leonExit';
  const arrive=cue==='alarm'||cue==='rescue';
  if(place!==(elinaExit?'village':cue==='rescue'||depart?'wind':'flowers'))return;
  const name=cue==='home'||elinaExit?'엘리나':cue==='rescue'||depart?'레온':'로빈';
  if(typeof StoryMotionArt!=='undefined')StoryMotionArt.prepareActor(name);
  const sprint=name==='로빈';
  // Robin arrives from the village. Leon enters from the longer visible side.
  const side=cue==='alarm'||p.x-cam>=W/2?-1:1;
  const start=arrive?clamp(p.x+side*(sprint?710:442),4,WORLD-4):
      clamp(state.actorFrom??(p.x-95),58,WORLD-58);
  // Follow the grove link even when the village has several exits.
  const end=elinaExit?(Story.localPortals().find(e=>e.to==='flowers')?.x??Math.max(35,start-470)):
   depart?Math.min(WORLD+60,cam+W+64,state.actorFrom+640):arrive?clamp(p.x+side*112,64,WORLD-64):Math.max(4,cam-65);
  const direction=elinaExit?(Math.sign(end-start)||-1):depart?1:arrive?-side:-1;
  const showDeparture=elinaExit&&(Math.min(start,end)<cam+80||Math.max(start,end)>cam+W-64);
  const speed=elinaExit?175:depart?270:sprint?465:175;
  const a=active={map:p.map,state,name,x:start,dir:cue==='home'?(Math.sign(p.x-start)||1):direction,speed:0,distance:0,alpha:arrive?0:1};
  const steps=[...(showDeparture?[{type:'focus',x:(start+end)/2,y:GROUND-100,zoom:1,ms:520}]:[]),{type:'face',dir:depart?direction:arrive?side:(Math.sign(start-p.x)||-1)},{type:'wait',ms:sprint?90:210},
   ...(cue==='home'?[
    {type:'wait',ms:520},
    {type:'face',dir:-1}
   ]:[]),
   ...(cue==='alarm'?[
    {type:'focus',x:p.x,y:GROUND-40,zoom:1.24,ms:850},
    {type:'fade',opacity:1,ms:1050},
    {type:'fade',opacity:0,art:'sleep',ms:800},
    {type:'wait',art:'sleep',ms:3600},
    {type:'say',who:'로빈',line:'내 말 들려? 눈 좀 떠 봐! 마을에 불이 났어!',minMs:750},
    {type:'wait',art:'wake',ms:2400},
    {type:'wait',art:'rise',ms:900},
    {type:'focus',x:p.x,y:GROUND-60,zoom:1,art:'standing',ms:380}
   ]:[]),
   {type:'actor',ms:Math.max(430,Math.abs(end-start)/speed*1000),update(t){
    const u=depart?t:arrive?1-Math.pow(1-t,1.3):t*t*(2-t);
    a.dir=direction;
    a.x=start+(end-start)*u;a.distance=Math.abs(a.x-start);a.speed=t<1?speed:0;
    a.alpha=elinaExit?clamp(Math.abs(end-a.x)/58,0,1):depart?Math.min(1,(1-t)*4):arrive?Math.min(1,t*6):Math.min(1,(1-t)*5);
   }},{type:'wait',ms:cue==='rescue'?560:cue==='alarm'?140:100},...(showDeparture?[{type:'focus',x:p.x,y:GROUND-100,zoom:1,ms:520}]:[])];
  StoryEvents.play(steps).then(result=>{
   if(active!==a)return;
   active=null;
   if(state!==p.story||p.map!==a.map||!['complete','skip'].includes(result))return;
   delete state.actorCue;delete state.actorFrom;
   if(arrive)state.actorX=end;
   else {delete state.actorPlace;delete state.actorPlayerX}
   save();hud();
   if(arrive&&Story.match()&&state.status==='ready')Story.converse();
  })
 }
 return {draw,tick,sprite,beginFrame,markNpc,minimapPoints,minimapEntries,drawMinimap};
})();
