'use strict';
// The field encounter never pays XP itself. The existing chapter owns the
// single receipt, including on a skip or a return to an older save.
window.LeafFieldStories=(()=>{
 const source=window.LeafWitnesses;
 let running=false,flash=null;
 function lookup(q){
  if(!q||q.kind!=='inspect'||q.total!==1||!q.id?.startsWith('vow:'))return;
  const [,key,step]=q.id.split(':'),i=Number(step)/2;
  const event=source[key]?.[i-1];
  if(!event)return;
  const mark=p.story?.journal?.witnesses?.[q.id];
  const choice=mark&&(mark.pick===0||mark.pick===1)?event.choices[mark.pick]:null;
  return {event,choice,mark:choice?mark:null,key,i,q};
 }
 const here=()=>MAPS[p.map],hub=()=>Math.round(here().width/2);
 const live=()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0;
 const speakerX=()=>hub()+110;
 const near=()=>Math.abs(p.x-hub())<=170&&Math.abs(p.y-GROUND)<20;
 function field(){
  const m=here(),j=m?.journey;
  if(!j||!source[j.key]||j.i<1||j.i>5||p.secondJob||p.job!==j.job)return;
  const q=LeafJobChapters.active()?.current();
  if(q?.map===m.storyId)return lookup(q);
 }
 const numbers=[[1,2,2,2,3],[2,2,3,2,3],[2,3,2,3,3],[3,2,3,3,3]];
 function total(a){return numbers[here().journey.part][a.i-1]}
 const count=(a,n)=>Number.isInteger(a.mark?.hits)?Math.max(0,Math.min(n,a.mark.hits)):0;
 function point(m,i,pick,k,n){
  // The third relay heads back toward the witness. Keep the rubbing,
  // optional investigation, portals and the speaker outside the aim area.
  const side=(pick?1:-1)*(i%2?1:-1),w=m.width;
  const radius=Math.min(w*(.23+.022*((m.journey.part+i)%4)),w/2-465);
  let x=w/2+side*(k===0?1:-1)*radius*(n===3&&k===2?.48:1),y=GROUND;
  if(m.journey.story){
   if(x>w/2)x=w-(k===2?656:595);
   else x=k===2?660:515;
  }else if(k%2===(i+pick)%2){
   const candidates=m.platforms.filter(b=>b.w>=234&&b.y>=GROUND-136&&b.y<=GROUND-68);
   const points=candidates.flatMap(b=>[.25,.5,.75].map(f=>({x:Math.round(b.x+Math.max(102,Math.min(b.w-102,b.w*f))),y:b.y})))
    .filter(c=>Math.abs(c.x-w/2)>310&&(c.x-w/2)*(x-w/2)>0&&!(m.traversal?.climbs||[]).some(r=>Math.abs(r.x-c.x)<64));
   points.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));
   if(points.length&&(k!==2||Math.abs(points[0].x-w/2)+120<radius))({x,y}=points[0]);
  }
  return {x:Math.round(x),y};
 }
 let at,anchor;
 function target(a){
  if(!a?.choice)return;
  const n=total(a),k=count(a,n);if(k>=n)return;
  if(at!==a.mark||anchor.k!==k||anchor.map!==here()){
   at=a.mark;anchor={...point(here(),a.i,a.mark.pick,k,n),k,map:here()};
  }
  const pos=anchor,job=p.job,late=here().journey.part>0,mode=(a.i+k+here().journey.part+a.mark.pick)%3;
  const phase=time*(1.85+mode*.22)+k*3+a.i,drift=Math.sin(phase);
  const moving=job==='archer'&&(k>0||late);
  const rhythm=job==='fighter'&&k>0&&mode!==2;
  const turn=job==='mage'&&k>0&&mode!==0;
  const lateral=mode===0&&!here().journey.story;
  return {x:pos.x,y:pos.y,k,n,cx:pos.x+(moving&&lateral?Math.round(60*drift):0),
   cy:pos.y-76+(moving&&!lateral?Math.round(52*drift):0),
   turn:turn?(mode===1?-1:1):0,rhythm,open:!rhythm||drift>=-.32,drift,moving};
 }
 const unarmed=()=>!!p.equipment&&!p.equipment.weapon&&(p.job==='archer'||p.job==='mage');
 function tip(t){
  if(unarmed())return (t.turn===1?'왼쪽에서 ':t.turn===-1?'오른쪽에서 ':'')+'가까이서 맨손 공격';
  if(t.turn)return t.turn===1?'왼쪽에서 오른쪽으로 마법 쏘기':'오른쪽에서 왼쪽으로 마법 쏘기';
  if(t.rhythm)return '고리가 열릴 때 가까이서 타격';
  return p.job==='archer'?(t.moving?'움직이는 과녁 맞히기':'과녁을 향해 화살 쏘기'):
   p.job==='fighter'?'가까이에서 주먹으로 치기':'지팡이로 빛을 맞히기';
 }
 function guide(a){
  const t=target(a);
  if(!t){
   const label=a.choice?a.event.npc+'에게 보고':LeafJobChapters.tally(a.key)?a.event.npc+' 만나기':a.q.label;
   if(Math.abs(p.x-hub())<=170&&!near())return ['dropThrough','아래로 내려가 '+label,speakerX(),GROUND-235];
   return [near()?'talk':p.x>hub()?'left':'right',label,speakerX(),GROUND-235];
  }
  const dx=t.x-p.x,dy=t.y-p.y;
  if(Math.abs(dx)>(p.job==='fighter'?126:unarmed()?110:405)||Math.abs(dy)>48&&Math.abs(dx)>80)return [dx>0?'right':'left',a.choice.target+' 쪽으로 이동',t.x,t.y-175];
  if(dy<-48)return ['jump','발판 위에서 조준',t.x,t.y-175];
  if(dy>48)return ['dropThrough','아래쪽으로 이동',t.x,t.y-175];
  if(t.turn&&dx*t.turn<60)return [t.turn===1?'left':'right',t.turn===1?'표식 왼쪽에 서기':'표식 오른쪽에 서기',t.x-t.turn*125,t.y-165];
  return ['basic',tip(t),t.cx,t.cy-78,(t.k+1)+' / '+t.n];
 }
 function description(q,done,base){
  const a=lookup(q);if(!a)return base;
  const npc=a.event.npc,title=a.event.title;
  if(!a.choice){
   if(done)return base;
   if(!LeafJobChapters.tally(a.key))return {...base,npc};
   const label=npc+' 만나기';
   return {...base,title,npc,description:label,status:'active',objectives:[{kind:'talk',label,count:0,total:1}]};
  }
  const c=a.choice;
  if(done){
   // Keep the first note until the resident has actually heard the report.
   const reported=p.story.journal?.pilgrimage?.[a.key]?.step>=13;
   const note=reported&&c.homecoming?c.echo+'\n\n✉ 다시 온 소식\n'+c.homecoming:c.echo;
   return {...base,npc,title,description:'✉ '+npc+'의 쪽지\n'+note,objectives:[{kind:'inspect',label:c.text,count:1,total:1}]};
  }
  const m=MAPS[Story.ids[q.map]],n=numbers[m.journey.part][a.i-1],k=count(a,n),report=k===n;
  const label=report?npc+'에게 보고':c.target+' · 기본 공격';
  return {...base,title,npc,status:report?'ready':'active',description:c.text+' · '+(report?'처음 만난 곳으로 돌아가 '+npc+'에게 소식을 전하자.':
   c.target+'에 표시된 빛을 기본 공격으로 맞히자. 어렵다면 '+npc+'에게 도움을 요청할 수 있다.'),
   objectives:[{kind:report?'talk':'inspect',label,count:report?0:k,total:report?1:n}]};
 }
 const warm=new Set(['stillwater:2','unbound:1','vowelspring:1','vowelspring:2','pinewatch:1','openhand:4']);
 const say=(a,words)=>({type:'dialogue',lines:words.map((raw,index)=>{
  const me=raw.startsWith('@'),speaker=me?'모험가':a.event.npc,line=me?raw.slice(1):raw,last=me&&index===words.length-1;
  const expression=last&&words===a.choice?.end&&warm.has(a.key+':'+a.i)?'happy':
   last&&words===a.choice?.start&&a.i>=4?'serious':'neutral';
  return {speaker,npcId:me?'player':speaker,roadSpeaker:!me,line,expression};
 })});
 function decide(a,prompt,options,select){
  return {type:'choice',title:a.event.title,prompt,options,select,landscape:()=>LeafRoads.witnessArt(a.event.npc)};
 }
 function write(a,mark){
  const journal=p.story.journal;
  if(!LeafJobChapters.saveHandoff(journal,'witnesses',{...journal.witnesses,[a.q.id]:mark},0,[],
     '조사 기록을 저장하지 못했어요. 같은 자리에서 다시 시도해 주세요.'))return false;
  a.mark=mark;hud();return true;
 }
 async function converse(a,credit,lead){
  const hero=p,slot=activeCharacterSlot,map=p.map,journal=p.story.journal;
  const ok=()=>{
   if(!started||hero!==p||p.map!==map||activeCharacterSlot!==slot||p.story?.journal!==journal||p.hp<=0)return false;
   const now=field();
   return now?.q===a.q&&now.mark===a.mark&&LeafJobChapters.tally(a.key)===1;
  };
  const {event:e,q}=a;
  running=true;
  try{
   if(!a.choice){
    let pick;
    const steps=[];
    if(p.y===GROUND&&Math.abs(p.x-speakerX())<75)steps.push({type:'walk',x:hub(),ms:230});
    const scene=say(a,e.intro);
    scene.lines.unshift(...lead.map(([speaker,line,expression='neutral'])=>({
     speaker,line,npcId:speaker==='모험가'?'player':speaker,roadSpeaker:speaker!=='모험가',expression
    })));
    steps.push({type:'face',dir:1},scene,decide(a,e.question,e.choices.map(c=>c.text),n=>{pick=n}));
    const state=await StoryEvents.play(steps);
    if(!ok())return;
    if(state==='skip'&&pick==null){credit('skip');return}
    if(state!=='complete'||pick==null)return;
    if(!write(a,{pick,hits:0}))return;
    a.choice=e.choices[pick];
    await StoryEvents.play([say(a,a.choice.start)]);
    if(ok())msg(a.choice.target+' · '+tip(target(a))+'  '+Story.control('basic'));
    return;
   }
   if(target(a)){
    let help;
    const result=await StoryEvents.play([decide(a,'빛을 따라가서 '+a.choice.target+'에 기본 공격을 써 보자.',['직접 해 볼게요',e.npc+'에게 도움 요청'],n=>{help=n===1})]);
    if(!ok()||!help||result!=='complete')return;
    if(!write(a,{...a.mark,hits:total(a),assisted:true}))return;
   }
   const result=await StoryEvents.play([say(a,a.choice.end)]);
   if(ok()&&(result==='complete'||result==='skip'))credit(result);
  }finally{running=false}
 }
 function handle(q,credit,lead=[['모험가',q.line]]){
  const a=field();
  if(!a||a.q!==q)return false;
  if(running||!live())return true;
  if(!near()){msg(a.event.npc+'에게 돌아가세요.');return true}
  if(action||Math.abs(p.vy)>.01){msg('잠시 멈추고 다시 말을 걸어 주세요.');return true}
  void converse(a,credit,lead);
  return true;
 }
 function strike(a,t,dir){
  if(t.turn&&dir!==t.turn){msg(tip(t));return false}
  if(!t.open){msg('조금만 기다려요. 고리가 밝아질 때!');return false}
  if(!write(a,{...a.mark,hits:t.k+1}))return false;
  flash={room:p.map,hero:p,x:t.cx,y:t.cy,when:time};
  leafSound.play('portal');
  msg(t.k+1===t.n?a.event.npc+'에게 보고하세요.':a.choice.target+'  '+(t.k+1)+' / '+t.n+' · '+tip(target(a)));
  return true;
 }
 function projectile(r,x,y){
  if(!live()||p.secondJob||r.life<=0||!here()?.journey)return false;
  if(p.job==='archer'?!['arrow','piercing'].includes(r.kind):p.job!=='mage'||!['bolt','fireball','lightning'].includes(r.kind))return false;
  const a=field(),t=target(a);if(!t)return false;
  const ax=r.trail?.length===1&&Number.isFinite(r.forwardOrigin)?r.forwardOrigin:x;
  if((t.cx-ax)*r.dir< -27||Math.min(ax,r.x)>t.cx+28||Math.max(ax,r.x)<t.cx-28)return false;
  const k=Math.max(0,Math.min(1,(t.cx-ax)/(r.x-ax||1)));
  if(Math.abs(y+(r.y-y)*k-t.cy)>39)return false;
  return strike(a,t,r.dir);
 }
 function hand(dir,reach){
  if(!live()||p.secondJob||(p.job!=='fighter'&&!unarmed())||!here()?.journey)return false;
  const a=field(),t=target(a);if(!t)return false;
  const dx=(t.cx-p.x)*dir;
  if(dx< -30||dx>reach+29||Math.abs(p.y-t.y)>56)return false;
  return strike(a,t,dir);
 }
 function bounds(x,y){
  if(typeof p==='undefined'||!p?.story||!here()?.journey||!started||Story.paused)return;
  const a=field();if(!a)return;
  const t=target(a),cx=x+(t?.cx??hub()+56)-p.x,base=y+(t?.y??GROUND)-p.y;
  return {x:cx,y:base-16,left:cx-122,right:cx+122,top:base-(t?236:278),bottom:base+30};
 }
 return Object.freeze({bounds,field,guide,handle,description,projectile,hand,point,target,near,speakerX,tip,
  burst:()=>flash?.hero===p&&p.map===flash.room&&time>=flash.when&&time-flash.when<.46?flash:null});
})();
