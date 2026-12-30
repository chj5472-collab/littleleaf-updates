'use strict';
// Field work borrows the planted, empty-handed poses of the player's own
// class. The outer transform is the only mirror; no stretched limbs or body.
window.LeafWorkMotion=(()=>{
 const tools=new Map(),clothing=['hat','shirt','pants','gloves','boots','cape'];
 const modules={warrior:'LeafWarriorParts',archer:'LeafArcherParts',mage:'LeafMageParts',fighter:'LeafFighterParts'};
 // The last parameter chooses the forward fist on poses which lead with it.
 // Array offsets are measured from the foot pivot at the field's 124 px scale.
 const poses={
  warrior:{rest:['basic',0,1],step:['basic',1,1],lift:['basic',2,1],reach:['basic',3],
   brace:['basic',4,1],low:['jump',5,1],bend:['jump',5,1]},
  archer:{rest:['basic',0,1],step:['basic',1,1],lift:['basic',4,1],reach:['basic',3],
   brace:['basic',2,1],low:['jump',5,1],bend:['jump',5]},
  mage:{rest:['basic',0],step:['basic',3],lift:['basic',1],reach:['basic',2],
   brace:['punch',1,1],low:['jump',3,1],bend:['jump',0]},
  fighter:{rest:['field-punch',0],step:['field-punch',1,1],lift:['field-basic',0,1],
   reach:['field-punch',3,1],brace:['field-punch',2,1],low:['field-jump',6,1],bend:['field-rock',4,1]},
  adventurer:{rest:['attack',0,[19,-48]],step:['attack',1,[26,-57]],lift:['attack',2,[-20,-90]],
   reach:['attack',3,[32,-74]],brace:['punch',2,[33,-68]],low:['attack',4,[33,-44]],bend:['jump',6,[22,-43]]}
 };
 const needed=['rest','step','lift','reach','low','bend','brace'];
 let owner;
 function image(src){
  const img=new Image();img.decoding='async';img.src=src;return img;
 }
 function tool(kind,tier){
  const id=kind+(tier===2||tier===3?tier:1);
  if(!tools.has(id))tools.set(id,image('assets/story/guild/'+id+'.webp'));
  return tools.get(id);
 }
 // Precompose the original unarmed mask rather than altering a combat frame.
 // Sheets and per-pixel masks are dropped once the seven small crops are ready.
 async function bakeJobs(r){
  const {sex,gear,actor,job,controller}=r,parts=window[modules[job]],outfit=window.LeafFieldOutfit;
  const [sheets,atlas,kit]=await Promise.all([
   (parts.loadPack||parts.load)(sex,'unarmed',controller.signal),
   Object.values(gear).some(it=>it.warriorBasic)?LeafFirstJob.basicIcons():null,
   LeafFirstJob.starterReady(gear),outfit.loadProfiles(),LeafSharedArmor.ready,
   Object.values(gear).some(it=>it.job&&!it.warriorBasic)?LeafSharedArmor.prepare(job):null]);
  if(owner!==r)return;
  const clips=new Map(),unique=new Map();
  for(const [move]of Object.values(poses[job])){
   if(clips.has(move))continue;
   const s=[...sheets.values()].find(s=>s.move===move);
   const source=image(s.path);clips.set(move,{s,source,ready:source.decode()});
  }
  // Decode as a group, including when a costume changes partway through.
  await Promise.all(Array.from(clips.values(),clip=>clip.ready));
  for(const id of needed){
   const [move,k,far]=poses[job][id],{s,source}=clips.get(move);
   if(owner!==r)return;
   const cell=s.frames[k],rig=cell.rig,u=124/s.ref;
   const [rx,ry]=rig.root||s.root;
   const [x,y]=far&&rig.freeHandZone||rig.gripZone;
   let frame=unique.get(cell);
   if(!frame){
    const piece=outfit.workFrame(s,k,gear,atlas,source,actor,kit||{});
    frame={image:piece.image,x:(piece.x-rx)*u,y:(piece.y-ry)*u,w:piece.w*u,h:piece.h*u};
    unique.set(cell,frame);
   }
   r.poses[id]={...frame,gx:(x-rx)*u,gy:(y-ry)*u};
   if(id!=='rest')await new Promise(resolve=>setTimeout(resolve,0));
  }
 }
 async function bakeStarter(r){
  await LeafFieldKit.bake(r.sex,r.mask,(move,k,height,src,rx,ry)=>{
   if(owner!==r)return;
   for(const id of needed){
    const [clip,frame,[gx,gy]]=poses.adventurer[id];
    if(move!==clip||k!==frame)continue;
    const cv=document.createElement('canvas');cv.width=src.width/2;cv.height=src.height/2;
    cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);
    const u=124/height;
    r.poses[id]={image:cv,x:-rx*u,y:-ry*u,w:src.width*u,h:src.height*u,gx,gy};
   }
  },r.controller.signal);
 }
 // Advanced outfits are baked into each promotion's sheets. Do not switch
 // back to an apprentice uniform while working. The seven grips use the same
 // order as 'needed'. IDs 0..7 = punch, 10..17 = jump, 20..27 = rock.
 // A grip is [id, x, height, optional female x and height] in field pixels.
 // The atlas header sets column count, foot line and scale of each sheet.
 const cuts={
  darkKnight:['dark-knight',6,204,[.726,.762,.726],
   [0,28,68],[1,22,58],[4,30,67],[3,51,71],[2,25,55],[2,25,55],[4,30,67]],
  bladeDancer:['blade-dancer',4,247,[.592,.631,.592,.589,.691,.626],
   [0,29,62],[1,26,68,34,75],[22,39,82],[2,39,71,43,80],[23,32,49],[23,32,49],[3,27,60]],
  paladin:['paladin',6,240,[.601,.631,.6],
   [0,-2,60],[3,5,66],[4,40,77],[5,40,77],[25,13,46],[25,13,46],[23,35,72]],
  druid:['druid',6,0,[.38,.417,.389,.393,.424,.402],
   [0,28,46],[1,20,45],[2,34,54,38,59],[3,40,64,44,67],[15,23,45,27,50],[10,27,46,26,51],[4,30,56]],
  elementalMaster:['elemental-master',6,248,[.579,.58,.575],
   [0,23,60],[1,24,60],[2,25,60],[3,41,62],[10,23,51],[10,23,51],[4,30,60]],
  scholar:['scholar',6,248,[.902,.947,.902],
   [0,31,49],[1,34,66],[2,38,65],[3,58,74],[15,33,24],[10,34,20],[4,37,65]],
  yokai:['yokai',8,0,[.384,.425,.402,.379,.415,.393],
   [0,13,57],[1,16,54],[3,19,52],[4,42,63],[16,26,46],[11,24,50],[5,19,57]],
  shadowArcher:['shadow-archer',8,237,[.6,.631,.601],
   [1,3,55,13,37],[2,-2,53,-3,54],[4,25,67],[5,34,70],[16,24,39],[11,23,40],[4,25,67]],
  heavyArcher:['heavy-archer',8,248,[.541,.573,.545],
   [0,25,57],[1,26,57],[4,34,56],[5,38,67],[11,34,61],[16,34,60],[2,30,56]],
  mechanic:['mechanic',6,240,[.601,.683,.601,.601,.665,.601],
   [0,-6,52],[1,22,65],[2,35,68],[3,40,68],[10,10,39,5,44],[15,10,40,5,44],[4,24,63]],
  qigong:['fighter/qi',6,158,[.902,.919,.862,.944,.954,.875],
   [0,23,57],[1,20,54],[2,25,51],[3,40,62],[10,20,27],[15,20,26],[4,17,54,22,57]],
  wildcard:['fighter/wild',6,174,[.783,.822,.758,.735,.786,.739],
   [0,23,66,18,60],[1,23,52,19,50],[2,27,64,21,57],[3,55,70,47,64],[11,17,36],[15,17,37],[4,26,65,22,57]],
  breaker:['fighter/breaker',6,480,[.349,.326,.355,.356,.349,.372],
   [0,20,69],[1,30,68],[4,34,64],[3,51,69],[16,20,43],[10,21,47],[2,37,58]]
 };
 // Clear the protruding blade, bow and staff pixels from the same cell.
 // Keep the armour, shield, quiver, sheaths and resting hand intact.
 function stow(g,key,id,x,y){
  function cut(...pairs){
   g.beginPath();for(let i=0;i<pairs.length;i+=2)g.lineTo(pairs[i],-pairs[i+1]);
   g.closePath();g.fill();
  }
  g.globalCompositeOperation='destination-out';
  switch(key){
   case 'darkKnight':cut(-85,93,-18,31,-5,28,-25,-4,-85,-4);break;
   case 'druid':
    if(id>=10)cut(22,y+5,23,y+18,26,y+24,45,y+29,65,y+34,65,y+4);
    break;
   case 'elementalMaster':{
    const u=id===3?31:id===4?30:23;
    cut(2,140,6,111,9,99,14,92,17,87,u-3,y+6,80,y+6,80,140);
    cut(u-1,y-6,u-6,25,u-6,1,80,-1,80,y-6);break;
   }
   case 'scholar':
    if(id>=10){
     cut(-80,50,-28,30,-18,26,-18,0,-80,-1);
     cut(x+5,37,x+6,4,80,1,80,49);
    }else cut(-79,68,-37,61,-18,34,-16,0,-80,0);
    break;
   case 'yokai':
    if(id===4)cut(7,48,17,54,45,46,40,21,15,29);
    else cut(x-6,y+3,x-6,y+30,80,y+40,80,y+3);
    break;
   case 'shadowArcher':{
    const a=id>=10?x:18;
    cut(a+2,66,a+4,26,66,23,66,66);break;
   }
   case 'heavyArcher':{
    cut(-5,135,1,117,9,109,id>=10?13:12,102,id>=10?16:13,y+6,78,y+6,78,133);
    cut(15,86,18,73,78,70,78,91);
    cut(16,y-6,14,23,13,-1,76,0,76,y-6);
    cut(x+4,72,x+5,47,79,45,79,73);
    if(id>=10)cut(14,101,16,69,23,71,23,105);break;
   }
   case 'mechanic':{
    const a=id>=10?18:14;
    cut(a,id>=10?69:63,a,29,70,25,70,id>=10?70:66);break;
   }
  }
 }
 async function bakeAdvanced(r){
  const {second:key,sex}=r,[path,cols,base,units,...hands]=cuts[key],female=sex==='female';
  const [folder,kit]=path.split('/'),sprites=new Map();
  for(const [id]of hands){
   const view=Math.floor(id/10);
   if(sprites.has(view))continue;
   const move=['punch','jump','rock'][view];
   const file=key==='druid'?move:sex+'-'+(kit?kit+'-':'')+move;
   const source=image('assets/'+folder+'/'+file+'.webp');
   const clip=key==='druid'?DRUID_DATA.clips[sex+'-'+move]:key==='yokai'?YOKAI_ART.clips[sex+'-'+move]:null;
   sprites.set(view,{source,clip});
  }
  await Promise.all(Array.from(sprites.values(),s=>s.source.decode()));
  if(owner!==r)return;
  const painted=new Map();
  for(const [index,[id,mx,my,fx=mx,fy=my]]of hands.entries()){
   if(!painted.has(id)){
    const view=Math.floor(id/10),k=id%10,{source,clip}=sprites.get(view);
    const cell=clip?.frames[k],columns=view===1&&key==='breaker'?7:cols;
    const {x,y,w,h}=cell?.sourceRect??{x:source.width/columns*k,y:0,w:source.width/columns,h:source.height};
    const feet=cell?.footAnchor.y??(view===1&&key==='mechanic'?237:base);
    const gx=female?fx:mx,gy=female?fy:my,u=units[view+(female&&units.length===6?3:0)];
    const image=document.createElement('canvas');image.width=320;image.height=300;
    const g=image.getContext('2d');g.scale(2,2);g.translate(80,145);
    g.drawImage(source,x,y,w,h,-w*u/2,-feet*u,w*u,h*u);
    stow(g,key,id,gx,gy);
    const fit=view===1&&key==='scholar' ? .84 : 1;
    const shift=view===1&&key==='scholar'?-10:0;
    painted.set(id,{image,x:-80*fit+shift,y:-145*fit,w:160*fit,h:150*fit,gx:gx*fit+shift,gy:-gy*fit});
   }
   r.poses[needed[index]]=painted.get(id);
  }
 }
 const empty=Object.freeze({});
 function prepare(actor,gender,kind,tier){
  if(!actor||!['mine','gather','explore'].includes(kind))return;
  const sex=gender==='female'?'female':'male',job=actor.job||'adventurer';
  if(!poses[job])return;
  tool(kind,tier);
  const second=Object.hasOwn(cuts,actor.secondJob)?actor.secondJob:null;
  const visible=actor.job&&!second?(window.LeafFirstJob?.load(actor).visible||empty):empty;
  const mask=actor.job?0:window.LeafStoryOutfit.maskOf(actor)&~16513;
  const armor=actor.equipment?.armor;
  if(owner&&(!owner.retry||performance.now()<owner.retry)&&owner.actor===actor&&owner.sex===sex&&owner.job===job&&owner.second===second&&owner.mask===mask&&owner.armor===armor){
   if(owner.visible===visible||clothing.every(id=>owner.gear[id]===visible[id])){
    owner.visible=visible;return owner.ready;
   }
  }
  owner?.controller.abort();
  const gear={};
  for(const id of clothing)if(visible[id])gear[id]=visible[id];
  const r=owner={actor,job,second,sex,visible,gear,mask,armor,poses:{},controller:new AbortController()};
  r.ready=(second?bakeAdvanced(r):actor.job?bakeJobs(r):bakeStarter(r)).catch(error=>{
   if(owner===r&&!r.controller.signal.aborted){
    r.retry=performance.now()+4000;
    console.warn('일손 모션을 불러오지 못했어요.',error);
   }
  });
  return r.ready;
 }
 // Impulses run against the interaction's own progress so the wind-up,
 // contact, and release remain in sync even with faster harvesting tools.
 // time, sprite, handle angle (degrees from horizontal), planted foot offset.
 const mine=[
  [0,'rest',6,0],[.06,'step',-19,-2],[.13,'lift',-63,-3],[.19,'lift',-80,-4],
  [.235,'reach',-43,-2],[.274,'reach',2,1],[.309,'low',26,4],[.345,'low',18,4],
  [.383,'low',7,3],[.448,'brace',-14,0],[.515,'step',-37,-1],[.572,'lift',-71,-3],
  [.624,'lift',-80,-4],[.672,'reach',-45,-1],[.708,'reach',3,1],[.742,'low',26,5],
  [.79,'low',12,4],[.835,'low',19,3],[.887,'low',3,3],[.94,'step',-17,1],[1,'rest',6,0]
 ];
 const gather=[
  [0,'rest',16,0],[.07,'step',4,1],[.155,'brace',12,1],[.24,'low',-13,4],
  [.335,'low',7,5],[.452,'low',41,6],[.508,'bend',47,4],[.595,'bend',50,0],
  [.67,'bend',46,-1],[.742,'low',19,3],[.82,'low',8,2],[.906,'step',11,0],[1,'rest',16,0]
 ];
 const explore=[
  [0,'rest',-16,0],[.078,'step',-36,1],[.17,'brace',-52,1],[.254,'brace',-36,1],
  [.35,'low',-52,3],[.46,'low',-31,4],[.59,'low',-8,5],[.67,'low',-12,5],
  [.74,'low',-29,4],[.817,'low',-45,3],[.892,'brace',-44,1],[.947,'step',-31,1],[1,'rest',-16,0]
 ];
 const tracks={mine,gather,explore};
 const grips={
  mine:[38,97,.51,56],gather:[24,119,.39,46],explore:[28,115,.365,49]
 };
 function sample(track,f){
  let i=1;
  while(i<track.length-1&&track[i][0]<=f)i++;
  const [t,pose,a,x]=track[i-1],[end,,b,v]=track[i];
  const h=(f-t)/(end-t);
  return {pose,angle:a+(b-a)*h,x:x+(v-x)*h};
 }
 function particles(g,kind,progress,x,y){
  const ore=kind==='mine';
  let q=ore?progress-(progress>=.742?.742:.309):progress-.49;
  q/=ore?.137:.216;
  if(q<0||q>=1)return;
  for(let i=0;i<6;i++){
   const dy=(i%3)*6+14,dx=(i%2?1:-1)*(5+(i*7)%15);
   const xx=Math.round(x+dx*q),yy=Math.round(y-4*dy*q*(1-q)+q*3);
   g.fillStyle=ore?(i%2?'#ffce58':'#ffefb1'):(i%2?'#9ed442':'#568533');
   g.fillRect(xx,yy,i%2?2:3,2);
   if(!ore&&q<.78){g.fillStyle='#e6ee80';g.fillRect(xx+(i%2?2:-1),yy-1,2,2)}
  }
 }
 function draw(g,actor,gender,map,scale=1){
  const state=window.LeafGuild?.motion?.();
  if(!state||!actor||actor.hp<=0||!Object.hasOwn(tracks,state.kind))return false;
  const {kind,tier,node}=state;
  prepare(actor,gender,kind,tier);
  if(owner?.actor!==actor||!owner.poses.rest)return false;
  const toolArt=tool(kind,tier);
  if(!toolArt.naturalWidth)return false;
  const f=Math.max(0,Math.min(1,state.progress)),dir=state.dir<0?-1:1;
  const sampleAt=sample(tracks[kind],f);
  // Keep the sickle out in front of a mage's crouched feet; her other
  // landing pose brings the hand behind the knee. Other classes draw in.
  if(kind==='gather'&&!owner.second&&owner.job==='mage'&&sampleAt.pose==='bend')sampleAt.pose='low';
  const frame=owner.poses[sampleAt.pose]||owner.poses.rest;
  const u=scale*(map?.interior?.actorScale??1);
  const distance=Math.abs(node.x-actor.x)/u;
  const settle=Math.min(1,f*6,(1-f)*7);
  const reach=kind==='explore'?48:(owner.poses.low?.gx??21)+(kind==='mine'?32:28);
  const offset=Math.round(settle*(Math.max(-23,Math.min(15,(distance-reach)*.78))+sampleAt.x));
  const [ox,oy,size,tilt]=grips[kind];
  let degrees=sampleAt.angle;
  if(kind==='mine'&&sampleAt.pose==='low'){
   // The lowest point of each pick is the forward tine. A short class
   // stoops lower than a knight. Target the exposed seam above the soil.
   const contact=Math.min(18,(-frame.gy-41)*1.8)-(tier===3?3:0);
   degrees=contact+(degrees-26)*.95;
  }else if(kind==='gather'&&(sampleAt.pose==='low'||sampleAt.pose==='bend')){
   degrees-=Math.max(0,(46+frame.gy)*1.5+(tier-1)*2);
  }
  const angle=(degrees+tilt)*Math.PI/180;
  const toolInBack=kind==='mine'&&sampleAt.angle< -49||!owner.second&&owner.job==='warrior'&&sampleAt.pose!=='reach'||owner.job==='fighter'&&sampleAt.pose==='lift';
  const {gx,gy}=frame;
  g.save();
  try{
   g.translate(Math.round(actor.x),Math.round(actor.y));g.scale(dir*u,u);g.translate(offset,0);
   const body=()=>{g.imageSmoothingEnabled=true;g.drawImage(frame.image,frame.x,frame.y,frame.w,frame.h)};
   if(!toolInBack)body();
   g.save();g.translate(gx,gy);g.rotate(angle);
   // The middle of the shaft is behind the real fingers. Clip only the
   // handle, never paint new fingers or a replacement arm.
   g.imageSmoothingEnabled=true;
   g.beginPath();g.rect(-124,-124,248,248);g.rect(-3.2,-3.2,6.4,6.4);g.clip('evenodd');
   g.drawImage(toolArt,-ox*size,-oy*size,toolArt.naturalWidth*size,toolArt.naturalHeight*size);
   g.restore();
   if(toolInBack)body();
   if(kind!=='explore'){
    const contact=owner.poses.low||frame;
    particles(g,kind,f,contact.gx+(kind==='mine'?25:20),-9);
   }
  }finally{g.restore()}
  return true;
 }
 return Object.freeze({prepare,draw});
})();
