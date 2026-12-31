'use strict';
// Town scenes borrow the final report, never its XP receipt. The keepsake stays
// in town even if the player asked for help or arrived with an older save.
window.LeafHearth=(()=>{
 const stories=new Map();
 // Final towns reserve the right side for a courier, training board
 // and promotion. The clear stretch between spring (690 ±100) and
 // archive (1070 ±150) is narrower than a normal table interaction.
 const normal={x:1784,r:111,seat:1682},last={x:856,r:60,seat:800};
 const table=key=>['vowelspring','nightpine','openhand'].includes(key)?last:normal;
 const text=x=>typeof x==='string'&&x.trim().length>0;
 const words=x=>Array.isArray(x)&&x.length>0&&x.every(s=>text(s)&&s!=='@');
 function register(key,pack){
  const scene=pack?.scene;
  if(!text(key)||stories.has(key)||!text(scene?.title)||!words(scene?.goals)||
     ![pack.intro,pack.ending,pack.brief,pack.after].every(words)||
     ![pack.token,pack.ask,pack.accept].every(text)||
     ![pack.icon,scene.initial,scene.act,scene.help,scene.hint,scene.draw,scene.click].every(f=>typeof f==='function'))
   throw Error('마을 이야기 확인 필요 · '+key);
  stories.set(key,pack);
 }
 let running=false;
 const journal=()=>p.story?.journal;
 const map=()=>MAPS[p.map];
 const home=key=>map()?.journey?.i===0&&map().storyId===key&&map().journey.job===p.job;
 const entry=(j,key)=>j?.hearth?.[key];
 function read(raw,pack){
  if(raw?.version!==1)return;
  const state=raw.state;
  if(state&&(!Number.isInteger(state.step)||state.step<0||state.step>=pack.scene.goals.length))return;
  return raw;
 }
 function spot(){
  const key=map()?.storyId,pack=stories.get(key);
  if(!pack||!home(key))return;
  const j=journal(),mark=read(entry(j,key),pack);
  const done=j?.pilgrimage?.[key]?.step>=13;
  if(!done&&!mark?.won)return;
  return {x:table(key).x,name:pack.token,key,pack,done,mark,ready:!!mark?.won};
 }
 // Persist a named seat, never arbitrary world coordinates. A portal, a
 // resurrection or a normal town visit must keep its own spawn position.
 function seat(){
  const key=map()?.storyId,pack=stories.get(key);
  if(!pack||!home(key)||!(p.hp>0)||Math.abs(p.y-GROUND)>18)return;
  const j=journal(),m=read(entry(j,key),pack);
  if(!m)return;
  const step=j?.pilgrimage?.[key]?.step;
  if(step===12&&Math.abs(p.x-map().width/2)<=150)return key+'/host';
  if(step===13&&Math.abs(p.x-table(key).x)<=table(key).r)return key+'/table';
 }
 function rejoin(){
  const value=p.hearthSeat;
  if(typeof value!=='string')return;
  delete p.hearthSeat;
  const key=map()?.storyId,pack=stories.get(key),j=journal();
  if(!pack||!home(key)||!read(entry(j,key),pack)||p.hp<=0)return;
  const step=j?.pilgrimage?.[key]?.step;
  if(step===12&&value===key+'/host')p.x=map().width/2-105;
  else if(step===13&&value===key+'/table')p.x=table(key).seat;
  else return;
  p.dir=1;cam=cameraForPlayer();save();hud();
 }
 function description(q,done,base){
  const pack=stories.get(q.map);
  if(!pack||q.id!=='vow:'+q.map+':12')return;
  const m=read(entry(journal(),q.map),pack);
  if(done){
   const where=table(q.map)===last?'생명의 샘 오른쪽':'마을 오른편';
   const what=m?.won?'다시 살펴보기':m?pack.scene.title+' 이어 하기':pack.scene.title+' 시작하기';
   return {...base,description:base.description+'\n'+where+'의 '+pack.token+' · '+what};
  }
  if(!m)return;
  const title=pack.scene.title,npc=base.npc;
  const label=npc+(m.won?'에게 보고':' · 이어 하기');
  const tip=m.won?'함께 만든 '+pack.token+'을 확인하고 다음 길을 묻자.':
    pack.scene.goals[m.state?.step??0]+' · '+npc+'에게 다시 말을 걸자. 주민에게 맡길 수도 있다.';
  return {...base,title,status:m.won?'ready':'active',description:tip,objectives:[{kind:'talk',label,count:0,total:1}]};
 }
 function line(speaker,line,expression='neutral'){
  const me=speaker==='모험가';
  return {speaker,npcId:me?'player':speaker,roadSpeaker:!me,line,expression};
 }
 const speak=(name,words)=>({type:'dialogue',lines:words.map(s=>s.startsWith('@')?line('모험가',s.slice(1)):line(name,s))});
 const original=rows=>({type:'dialogue',lines:rows.map(r=>line(...r))});
 const finished=r=>r==='complete'||r==='skip';
 function approach(x,gap=94){
  if(p.y!==GROUND)return [];
  const dir=p.x<x?1:-1,d=gap-Math.abs(p.x-x);
  return [...(d>2?[{type:'walk',x:x-gap*dir,ms:Math.max(90,Math.round(d*1000/260))}]:[]),{type:'face',dir}];
 }
 function stopAtTable(key){
  // Stay by the teacher so a second talk can start the level 30 vow.
  const {x:spotX,seat:x}=table(key);
  if(table(key)===last)return [];
  if(p.y!==GROUND||p.x>x-8)return [];
  return [{type:'focus',ms:380,x:spotX-155,zoom:1.14,y:GROUND-125},
   {type:'walk',x,ms:Math.round((x-p.x)*1000/260)},{type:'face',dir:1},{type:'wait',ms:500}];
 }
 function openBook(key,pack,mark,valid){
  const scene=pack.scene;
  const field={...LeafRoads.caseArt(),scene,icon:g=>pack.icon(g,0),
   area:map().name+' · 마을 이야기',reward:pack.token+' 완성 · 계속해서 이야기를 들어 보세요.'};
  return LeafEpisodes.open(key,{episode:mark},valid,null,field);
 }
 async function run(key,name,pack,before,bridge,credit){
  const hero=p,slot=activeCharacterSlot,room=p.map,j=journal(),story=p.story;
  const page=j.pilgrimage[key],pre=!!credit,{x:spotX,r}=table(key);
  let raw=entry(j,key),mark=read(raw,pack);
  const valid=()=>started&&p===hero&&p.story===story&&p.map===room&&slot===activeCharacterSlot&&p.hp>0&&
   journal()===j&&j.pilgrimage?.[key]===page&&entry(j,key)===raw&&home(key)&&
   (pre?page.step===12&&LeafJobChapters.active()?.current()?.id==='vow:'+key+':12':page.step>=13);
  const settle=result=>{if(pre&&finished(result)&&valid())credit(result)};
  const tell=async(lines,walk=false)=>{
   const steps=[...(walk?stopAtTable(key):[]),speak(name,lines)];
   if(bridge.length)steps.push(original(bridge));
   const r=await StoryEvents.play(steps);
   if(valid()&&finished(r)){
    if(pre){
     // The chapter commits the read flag with the town receipt and XP.
     settle(r);
    }else if(mark?.won){
     if(LeafJobChapters.saveHandoff(mark,'read',true))hud();
    }
   }
  };
  if(running||!valid())return;
  running=true;
  try{
   if(mark?.won){
    if(!pre&&mark.read){await StoryEvents.play([...approach(spotX,Math.min(r-4,82)),speak(name,pack.after)]);return}
    await tell(pack.ending,pre);return;
   }
   let choice=-1;
   const steps=approach(pre?map().width/2:spotX,pre?94:Math.min(r-4,94));
   if(!mark){
    if(before.length)steps.push(original(before));
    steps.push(speak(name,pack.intro));
   }
   steps.push({type:'choice',title:pack.scene.title,
    prompt:mark?'지난번에 하던 일부터 이어갈까요?':pack.ask,
    options:[mark?'하던 일 이어서 돕기':pack.accept,pre?'주민에게 맡기고 길을 나선다':'다음에 다시 온다'],
    landscape:()=>LeafRoads.witnessArt(name,pack),select:value=>{choice=value}});
   const answer=await StoryEvents.play(steps);
   if(!valid())return;
   if(answer==='skip'){settle(answer);return}
   if(answer!=='complete')return;
   if(choice===1){if(pre)await tell(pack.brief);return}
   if(choice!==0)return;
   if(!mark){
    const ledger=j.hearth??={};
    const previous=raw;
    ledger[key]=raw=mark={version:1,npc:name};
    let stored=false;
    try{stored=save()===true}catch{}
    if(!stored){
     if(previous===undefined)delete ledger[key];else ledger[key]=previous;
     msg('진행을 저장하지 못했어요. 저장 공간을 확인해 주세요.');return;
    }
   }
   hud();
   const result=await openBook(key,pack,mark,valid);
   if(!valid())return;
   if(result&&mark.won)await tell(pack.ending,pre);
   else{
    hud();
    msg((pre?name:pack.token)+' · '+(mark.won?'이야기 마무리':pack.scene.title+' 이어 하기'));
   }
  }finally{running=false}
 }
 function handle(q,name,lines,bridge,credit){
  const key=q.map,pack=stories.get(key);
  if(!pack||!home(key)||q.id!=='vow:'+key+':12'||!journal()?.pilgrimage?.[key]||!window.LeafEpisodes)return false;
  if(!running)void run(key,name,pack,lines,bridge,credit);
  return true;
 }
 function talk(){
  const a=spot();
  if(!a?.done||Math.abs(p.x-a.x)>table(a.key).r||Math.abs(p.y-GROUND)>18||!window.LeafEpisodes)return false;
  const name=LeafJobChapters.townSpeaker(a.key);
  if(!name)return false;
  if(!running)void run(a.key,name,a.pack,[],[],null);
  return true;
 }
 // Two oak trestles, mortised rail, dyed linen and a punched brass hem.
 // Keep the 104px item on its own transparent, nearest-neighbour surface.
 const linen={mage:['#34254e','#6f4297','#ae77c3'],archer:['#103d36','#1f775b','#74b18a'],fighter:['#542136','#ac3d30','#df7856']};
 let sheet=null,lastKey,lastFrame;
 function draw(g,t,canPrompt,tag){
  const a=spot();
  if(!a||a.x<cam-108||a.x>cam+W+108)return;
  const {pack,x,ready}=a,near=Math.abs(p.x-x)<=table(a.key).r&&Math.abs(p.y-GROUND)<=18;
  g.save();g.translate(x,GROUND);g.imageSmoothingEnabled=false;
  const over=canPrompt&&near&&Math.abs(p.x-x)<66;
  if(over)g.globalAlpha=.28;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const edge='#2e1a20',metal='#edb751',shine='#fff1af',cloth=linen[p.job];
  rect(-56,-4,112,6,'#25102073');rect(-66,-2,132,3,'#26142051');
  rect(-42,-27,84,9,edge);rect(-40,-25,80,4,'#7c4231');
  for(const d of [-1,1]){
   g.save();g.scale(d,1);
   rect(34,-47,16,47,edge);rect(36,-44,11,40,'#82412e');
   rect(37,-34,3,24,'#ba6c39');rect(42,-20,2,11,'#5a2c2b');
   rect(30,-9,23,9,edge);rect(32,-8,19,4,'#9f5730');rect(33,-8,5,2,metal);
   rect(25,-44,22,13,edge);rect(28,-41,17,7,'#ac592c');
   rect(34,-41,4,4,metal);rect(34,-41,2,2,shine);
   g.restore();
  }
  rect(-60,-58,120,11,edge);rect(-57,-61,114,17,edge);
  rect(-57,-56,114,6,'#995027');rect(-55,-59,110,6,'#d58642');rect(-53,-59,106,2,'#efb565');
  for(let k=-2;k<3;k++)rect(k*20-6,-54,8+k*2,2,'#a56131');
  rect(-30,-61,60,32,edge);rect(-28,-59,56,28,cloth[0]);rect(-28,-58,56,4,cloth[2]);
  rect(-27,-54,54,18,cloth[1]);rect(-27,-35,54,2,metal);
  for(let i=-2;i<=2;i++){
   const w=i?2:4,X=i*11;
   rect(X-w,-46,w*2,4,metal);rect(X-1,-48,2,8,metal);rect(X-1,-46,2,2,shine);
   rect(X-1,-30,2,4,'#cd8940');
  }
  const frame=Math.floor(t*10);
  if(!sheet){sheet=document.createElement('canvas');sheet.width=sheet.height=104}
  if(lastKey!==a.key||lastFrame!==frame){
   const pen=sheet.getContext('2d');
   pen.clearRect(0,0,104,104);pen.save();pen.imageSmoothingEnabled=false;
   pack.icon(pen,t);pen.restore();lastFrame=frame;lastKey=a.key;
  }
  rect(-34,-63,68,4,'#311e2869');
  g.drawImage(sheet,-45,-141,90,90);
  for(let k=0;k<(ready?4:2);k++){
   const f=(t*.52+k*.267)%1,px=Math.round(Math.cos(1+k*4+f)*47),py=-69-Math.round(f*75);
   g.globalAlpha=(over?.26:1)*Math.sin(f*Math.PI);
   rect(px-3,py-1,6,2,metal);rect(px-1,py-4,2,8,shine);
  }
  g.restore();
  if(canPrompt&&a.done){
   const label=ready?(a.mark.read?'안부 듣기':'이야기 마무리'):a.mark?'이어 하기':'돕기';
   tag(g,x,GROUND-(near?221:174),near?Story.control('talk')+' · '+label:pack.token,ready?'#ffefaf':'#b3f6ff');
   if(over){
    g.save();g.imageSmoothingEnabled=false;g.fillStyle='#1b2031ee';g.fillRect(x-28,GROUND-200,56,53);
    g.fillStyle='#ecc077';g.fillRect(x-27,GROUND-148,54,2);
    g.drawImage(sheet,x-25,GROUND-199,50,50);g.restore();
   }
  }
 }
 return Object.freeze({register,spot,talk,handle,description,draw,seat,rejoin});
})();
