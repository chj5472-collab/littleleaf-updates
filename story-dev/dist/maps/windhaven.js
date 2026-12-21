'use strict';
// Chapter 1 field art, coordinates and dialogue. Travel and quest decisions
// stay with the story controller. Never infer progression from level or F8.
const Windhaven=(()=>{
 const data=WindhavenData,town=data.windhaven,art={},cache=new Map();
 // Keep the original slot numbers for saves, but retire the old shortcut gates.
 data.links=data.links.filter(e=>!(e.from===town.storyId&&['training','camp','trial','hall'].includes(e.to)||
  ['training','camp'].includes(e.from)&&e.to===town.storyId||e.from==='crystal'&&e.to==='cave'));
 // The painted doorway is a passage, never a portal sprite or sign.
 const sanctuary={id:'windhaven_to_hall',from:town.storyId,to:'hall',x:4790,y:574,
  rangeX:64,rangeY:22,kind:'sanctuary',label:'네 영웅의 전당',arrival:{x:160,y:574,dir:1}};
 const home=data.links.find(e=>e.id==='hall_to_windhaven');
 Object.assign(home,{x:1360,kind:'sanctuary',arrival:{x:4790,y:574,dir:-1}});
 data.links.push(sanctuary);
 town.portals=data.links.filter(e=>e.from===town.storyId&&e!==sanctuary);
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const site=town.storyId,people=[...town.npcs,data.campMerchant];
 const {FieldDetails,WindhavenField,LifeSpringArt,TownArt}=WindhavenArt;
 const imageKeys=['west','plaza','east','roots','cast'];
 let replayId=0;
 let fx,policy=null,override=null,sample=null,lastMap=null,lastPlayer=null;
 const current=()=>MAPS[p.map];
 const clips=Object.create(null);
 let mixer,device,loading,retry=0;
 const sink={update(...args){mixer?.update(...args)},dispose(){mixer?.dispose();mixer=null}};
 function graphics(){
  return fx??=WindhavenField.create({layout:data,art,host:window,audio:sink});
 }
 function image(key){
  if(!cache.has(key)){
   const img=new Image();cache.set(key,img);art[key]=img;
   img.src='assets/story/windhaven/'+key+'.webp';
  }
  return cache.get(key);
 }
 let townImages;
 function images(){return townImages??=imageKeys.map(image)}
 function root(){
  if(art.spring)return;
  const wet=document.createElement('canvas');wet.width=wet.height=440;
  const g=wet.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(art.roots,0,0,440,440);
  // A dry town is only requested by story events.
  art.spring={wet,get dry(){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=440;
   const c=canvas.getContext('2d');c.filter='saturate(.17) sepia(.29) brightness(.75)';c.drawImage(wet,0,0);
   Object.defineProperty(this,'dry',{value:canvas});return canvas;
  }};
 }
 function leave(){
  sink.dispose();fx?.dispose();fx=null;override=null;sample=null;
  if(lastMap?.storyId===site){townImages=null;for(const id of imageKeys){delete art[id];cache.delete(id)}delete art.spring}
  if(lastMap?.storyId==='crystal'){cache.delete('corruption');delete art.corruption}
 }
 function arrive(map){
  if(lastMap!==map||lastPlayer!==p)leave();
  override=null;sample=null;
  lastMap=map;lastPlayer=p;
  if(map.spring&&typeof window!=='undefined'&&typeof window.addEventListener==='function')graphics();
  if(map.storyId==='crystal')image('corruption');
 }
 // Decode one cue at a time, retry missing buffers without replacing a healthy bank.
 function audio(ac,bus,on){
  const m=typeof p==='undefined'?null:MAPS[p.map];
  if(!m?.spring||!on||typeof fetch!=='function'||!window.LeafSprings){
   if(mixer){sink.dispose()}
   return;
  }
  if(device!==ac){sink.dispose();device=ac}
  if(!mixer&&!loading&&ac.currentTime>=retry){
   if(LifeSpringArt.cues.every(k=>clips[k]))mixer=LifeSpringArt.sound(ac,bus,clips);
   else loading=(async()=>{
    for(const k of LifeSpringArt.cues){
     if(clips[k])continue;
     const res=await fetch('assets/story/springs/'+k+'.ogg');
     if(!res.ok)throw Error(k);
     clips[k]=await ac.decodeAudioData(await res.arrayBuffer());
    }
   })().catch(()=>{retry=ac.currentTime+8}).finally(()=>{loading=null});
  }
  if(mixer){
   if(sample?.bloom&&sample.start!=null&&age()<LifeSpringArt.registrationSeconds)
    mixer.update(data.springs[m.spring.id],p.x-m.spring.x,'activate','demo'+replayId);
   else graphics().update(p.x,true);
  }
 }
 // The F8 control is a draw-only replay. It never calls interact() or land().
 function previewSpring(){
  if(!current()?.spring||window.LeafSprings?.dry(current()))return;
  sample={bloom:true,start:null};replayId++;
 }
 const age=()=>performance.now()*.001-sample.start;
 function preview(g,view,width){
  if(!sample?.bloom||window.leafLoading)return false;
  const state=window.LeafSprings?.snapshot()?.state;
  if(state&&!['idle','near'].includes(state)){sample=null;return false}
  sample.start??=performance.now()*.001;
  const dt=age();
  if(dt>=LifeSpringArt.registrationSeconds){sample=null;return false}
  const point={...data.springs[current().spring.id],x:current().spring.x,y:current().spring.y};
  g.save();g.translate(-view,0);
  LifeSpringArt.paint(g,point,'activate',performance.now()*.001,dt,art.spring,view,width,reduced.matches);
  g.restore();return true;
 }
 function install(maps,ids,gate){
  if(ids[site]!=null)return;
  // Append after the original outlook. Original saves refer to its number.
  const m={...town,music:"windhaven",platforms:[],leafField:field,spring:{...data.springs[town.springId]},
   portals:linksFrom(site).filter(e=>e!==sanctuary),shops:town.shops.map(s=>({...s})),npcs:town.npcs.map(n=>({...n}))};
  ids[site]=maps.push(m)-1;
  for(const [id,i] of Object.entries(ids)){
   const map=maps[i];if(!map)continue;
   const edges=linksFrom(id);
   if(edges.length)map.fieldLinks=edges;
   if(id==='crystal'){map.corruptions=data.crystals;map.caveEntrance=data.discovery}
   if(id==='camp')map.campMerchant=data.campMerchant;
  }
  if(maps[gate])maps[gate].fieldLinks=linksFrom('hall');
  for(const m of maps)if(m?.room&&m.job&&linksFrom('mentor_'+m.job).length){
   m.fieldLinks=linksFrom('mentor_'+m.job);
   if(m.job==='warrior')m.music='branArmoury';
   if(m.job==='archer')m.music='rianLookout';
   if(m.job==='fighter')m.music='danTemple';
   if(m.job==='mage')m.music??='mageStudy';
  }
 }
 function linksFrom(place){return data.links.filter(e=>e.from===place)}
 function indexOf(place){
  if(place==='hall')return JOB_GATE;
  if(place.startsWith('mentor_'))return ROUTES[place.slice(7)];
  return Story.ids[place];
 }
 function arrival(from,to,first=false){
  const edge=linksFrom(from).find(e=>e.to===to);
  if(!edge)return null;
  return {...(first&&to===site?town.entry:edge.arrival)};
 }
 function bind(hooks){policy=hooks||null}
 function isOpen(edge,next){
  if(override!=null)return override;
  if(policy?.isOpen)return !!policy.isOpen(edge);
  return next!=null&&indexOf(edge.to)===next;
 }
 function lockedPortal(g,edge){
  FieldDetails.portal(g,edge,reduced.matches?0:performance.now()*.001,true);
  TownArt.tag(g,edge.x,edge.y-190,edge.label+' · 잠김','#ffda98',StoryCamera.left(),W);
 }
 function returnX(next){
  return linksFrom(site).find(e=>next!=null&&indexOf(e.to)===next)?.x??785;
 }
 function doorway(g,view,width,t){
  const x=sanctuary.x-view;
  if(x< -148||x>width+148)return;
  const time=reduced.matches?0:t;
  g.save();g.translate(x,0);g.globalCompositeOperation='lighter';
  const shine=g.createLinearGradient(0,330,0,562);
  shine.addColorStop(0,'#ffdf8300');shine.addColorStop(.42,'#ffe19099');shine.addColorStop(1,'#ffd26700');
  g.globalAlpha=.63+.09*Math.sin(time*2);
  g.fillStyle=shine;g.beginPath();g.moveTo(-21,330);g.lineTo(21,330);g.lineTo(125,562);g.lineTo(-125,562);g.fill();
  for(let i=0;i<19;i++){
   const v=(time*.32+i*.618)%1;
   g.globalAlpha=.8*Math.sin(v*Math.PI);
   g.fillStyle='#ffe498';g.fillRect(Math.round(Math.sin(i*34+time*.6)*(83-42*v)),Math.round(544-176*v),3,4);
  }
  g.restore();
 }
 function draw(g,view,width,t){
  if(images().some(i=>!i.naturalWidth))return false;
  root();
  const next=Story.exit();
  TownArt.draw(g,data,art,{view,width,still:reduced.matches,t,locked:e=>!isOpen(e,next),renderSpring:false});
  if(isOpen(sanctuary,next))doorway(g,view,width,t);
  if(preview(g,view,width))return true;
  if(window.LeafSprings?.snapshot())graphics().spring(g,view,width,reduced.matches);
  if(!window.LeafSprings?.snapshot()){
   g.save();g.translate(-view,0);LifeSpringArt.paint(g,current().spring,'idle',t,0,art.spring,view,width,reduced.matches);g.restore();
  }
  return true;
 }
 // scenery() already uses world coordinates, including any vertical camera lift.
 function foreground(g,place,view,width,t,next){
  if(place==='crystal'){
   const loaded=image('corruption').naturalWidth;
   const journal=p.story?.journal?.windhaven;
   const seen=journal?.active?.seen;
   if(loaded)for(const q of data.crystals){
    if(q.x+150<view||q.x-150>view+width)continue;
    const done=journal?.index>=18||journal?.index===17&&seen?.includes(q.objectId);
    const test=sample?.id===q.objectId;
    if(test&&!window.leafLoading)sample.start??=t;
    const age=test&&sample.start!=null?t-sample.start:0;
    const status=policy?.crystal?.(q.objectId);
    const state=test?(age<1.2?'react':'done'):status?.state||(done?'done':'idle');
    FieldDetails.crystal(g,q,reduced.matches?0:t,state,reduced.matches?.56:status?.age??age,art);
   }
   const edge=linksFrom('crystal').find(e=>e.to==='cave');
   if(edge&&edge.x<view+width+125&&edge.x>view-125&&indexOf('cave')!==next){
    if(isOpen(edge,next))FieldDetails.portal(g,edge,reduced.matches?0:t,false);
    else lockedPortal(g,edge);
   }
   return;
  }
  if(place!==site){
   if(current().journey&&current().spring){if(!image("roots").naturalWidth)return;root()}
   if(!current().spring||!window.LeafSprings?.snapshot())return;
   g.save();g.translate(view,0);if(!preview(g,view,width))graphics().spring(g,view,width,reduced.matches);g.restore();return;
  }
  const residents=window.LeafChapter?.travel()?town.npcs.filter(n=>n.npcId!=='leon'):town.npcs;
  for(const n of residents)StoryActors.markNpc?.(n.x,n.npcName);
  const l=residents.find(n=>n.npcId==='leon');
  if(l&&l.x>=view-90&&l.x<=view+width+90)StoryActors.sprite('레온',l.x,p.x<l.x?-1:1);
  if(StoryDialogue.active()||StoryEvents.active())return;
  for(const n of residents){
   if(n.x<view-130||n.x>view+width+130)continue;
   const label=n.npcName+(n.npcId==='leon'?'':' · '+n.role);
   Story.npcName?.(g,label,n.x,n.y-146,undefined,n.npcId==='windhaven_smith'&&window.LeafChapter?.current()?.targetNpcId===n.npcId?'active':null);
  }
  for(const e of current().portals){
   if(e.x<view-110||e.x>view+width+110)continue;
   const ok=isOpen(e,next);
   TownArt.tag(g,e.x,362,e.label+(ok?'':' · 잠김'),ok?'#bfffe9':'#ffda98',view,width);
  }
 }
 function merchantTag(g,n,view,width){
  if(StoryDialogue.active()||StoryEvents.active())return;
  if(n.x<view-130||n.x>view+width+130)return;
  const role=n.target==='veron'?'농장 상점':n.target==='camp'?'야영지 상점':n.role;
  const offer=n.target==='camp'&&window.LeafChapter?.current()?.targetNpcId==='camp';
  Story.npcName?.(g,n.npcName+' · '+role,n.x,n.y-146,undefined,offer?'offer':null);
 }
 function npc(id){return people.find(n=>n.npcId===id)}
 function say(person,finish){
  if(!person||!started||menuOpen||Story.paused||window.leafLoading||StoryDialogue.active()||StoryEvents.active())return false;
  const hero=p,map=p.map,slot=activeCharacterSlot;
  if(policy?.talk?.(person.npcId))return true;
  if(person.x!==p.x)p.dir=Math.sign(person.x-p.x);
  const lesson=person.npcId==='windhaven_smith'&&window.LeafChapter?.current()?.targetNpcId===person.npcId;
  const lines=lesson&&window.LeafChapter.current().id===window.LeafWindhaven.optionId?
   ['아까 그 칼이구먼. 이번엔 위쪽의 옵션 재설정을 눌러 보게.',
    '강철 사냥칼을 고르고 새 옵션을 뽑아 보게. 두 줄을 비교한 뒤 새 옵션 적용을 누르면 끝이라네.']:
   lesson?['레온이 보냈나? 자, 그 친구가 준 강철 사냥칼을 골라 보게.',
    '공격력이 얼마나 오르는지, 비용은 얼마인지 살펴보고 직접 강화해 보게.']:person.lines;
  StoryDialogue.open({id:'windhaven-dialogue',onceGreeting:!lesson,npc:person.npcName,npcId:person.npcId,
   fieldLines:lines,line:lines[0]},'field',()=>{
   if(finish&&hero===p&&slot===activeCharacterSlot&&map===p.map&&Story.shopAt()?.target===person.npcId)finish();
  });
  return true;
 }
 function talk(){
  if(current()?.storyId!==site)return false;
  return say(town.npcs.find(n=>(n.npcId!=='leon'||!window.LeafChapter?.travel())&&Math.abs(p.x-n.x)<=n.rangeX&&Math.abs(p.y-n.y)<=n.rangeY));
 }
 function greet(at,finish){
  if(at?.scene!==site&&!(at?.scene==='camp'&&at.target===data.campMerchant.target))return false;
  return say(npc(at.target),finish);
 }
 function canPrompt(){return !sample?.bloom&&(!fx||fx.canPrompt(reduced.matches))}
 function inspectSample(i){
  const q=data.crystals[i];
  if(current()?.storyId!=='crystal'||!q)return;
  sample={id:q.objectId,start:null};
 }
 function demoPortal(open){override=open}
 const field=Object.freeze({images,draw,enter(){},place:()=>null,slime:()=>false,burst(){},sign(){},
  shadow(g,actor,ground){ellipse(g,actor.x,ground,22,4,'#46281259')},portalHeight:140});
 return Object.freeze({sanctuary,springImage:()=>image("roots"),data,install,images,arrive,audio,foreground,merchantTag,npc,talk,greet,say,bind,lockedPortal,linksFrom,indexOf,arrival,returnX,previewSpring,canPrompt,inspectSample,demoPortal});
})();
if(typeof window!=='undefined')window.LeafWindhavenField=Windhaven;


