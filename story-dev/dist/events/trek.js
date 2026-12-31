'use strict';
// Exploration after the hunt. Reuse the two climbable ledges on this exact
// map. No new platforms, quest indices, hostile spawns or currency receipts.
window.LeafTrek=(()=>{
 const stories=new Map(),plans=new WeakMap();
 const spotActions=['talk','lift','place','rescue'];
 const moves=spotActions.concat(['jump','strike','cross','back','down']);
 const words=v=>typeof v==='string'&&v.trim()&&v!=='@';
 const lines=v=>Array.isArray(v)&&v.length&&v.every(words);
 const places=['L','R','E','W','C'];
 function register(key,i,script){
  const id=key+':'+i;
  if(stories.has(id)||!words(key)||!(i===1?script?.trail:[2,3,4,5].includes(i))||!words(script?.title)||!words(script.npc)||
     !lines(script.intro)||!lines(script.legacy)||!Array.isArray(script.routes)||script.routes.length!==2||
     script.routes.some(b=>!lines(b.lead)||!lines(b.ending)||!Array.isArray(b.steps)||b.steps.length<3||
      b.steps.length>4||b.steps.some(s=>!places.includes(s.at)||!moves.includes(s.action)||!words(s.object)||
       !words(s.label)||!lines(s.lines)||s.action==='down'&&!['L','R'].includes(s.at))))
   throw Error('고지대 탐험 등록 오류 · '+id);
  stories.set(id,script);
 }
 const byMap=m=>m?.journey?.hunt&&stories.get(m.journey.key+':'+m.journey.i);
 const between=(x,a,b)=>Math.max(a,Math.min(b,x));
 function summit(map,at,climbs,action){
  const climb=climbs[at==='L'?0:1];
  const top=climb?.top;
  // The rope itself always reaches the ground. There is a continuous floor
  // from its upper end through the target with room on both sides to turn.
  if(!climb||climb.bottom!==GROUND||top>GROUND-90||!['ladder','rope'].includes(climb.type))return;
  const b=map.platforms.find(ledge=>ledge.y===top&&ledge.x+64<=climb.x&&climb.x<=ledge.x+ledge.w-64);
  if(!b)return;
  const left=b.x,right=b.x+b.w,sign=action==='cross'?1:action==='back'?-1:0;
  let best;
  for(const side of [-1,1])for(let d=120;d<=365;d+=6){
   const x=climb.x+side*d;
   if(x<left+92||x>right-92||climbs.some(c=>Math.abs(c.x-x)<110))continue;
   if((at==='L'?1:-1)*(x-map.width/2)>-80)continue;
   const above=map.platforms.some(o=>o.y<b.y&&o.y>=b.y-150&&x>o.x-53&&x<o.x+o.w+53);
   const room=Math.min(205,x-left,right-x);
   const score=room-Math.abs(d-238)*.37+(side===sign?190:0)-(above?(action==='jump'?300:70):0);
   if(!best||best.score<score)best={x,score};
  }
  if(best)return {x:best.x,y:top,left,right,climb:{...climb}};
 }
 function street(map,at,climbs){
  const w=map.width,mid=Math.round(w/2),west=at==='W',east=at==='E';
  const lo=east?Math.max(climbs[1].x+150,w*.7):west?370:mid-390;
  const hi=west?Math.min(climbs[0].x-150,w*.3):east?w-370:mid+390;
  const center=between(west?climbs[0].x-448:east?climbs[1].x+448:mid,lo,hi);
  const nodes=window.LeafRoads?.gatherNodes?.(map)||[];
  let best;
  for(let x=Math.ceil(lo);x<=hi;x++){
   if(climbs.some(c=>Math.abs(c.x-x)<124))continue;
   const gap=Math.min(158,...nodes.map(n=>Math.abs(x-n.x)));
   const score=gap-Math.abs(center-x)*.17;
   if(!best||best.score<score)best={x,score};
  }
  if(best)return {x:best.x,y:GROUND,left:35,right:w-35,climb:null};
 }
 function route(map,pick){
  const script=byMap(map);
  if(!script||pick!==0&&pick!==1&&pick!=null)return;
  const which=pick??0;
  let pair=plans.get(map);
  if(!pair){pair=[];plans.set(map,pair)}
  if(pair[which])return pair[which];
  const climbs=map.traversal?.climbs?.slice().sort((a,b)=>a.x-b.x);
  if(climbs?.length!==2)return;
  const out=[];
  for(const s of script.routes[which].steps){
   const pos=s.at==='L'||s.at==='R'?summit(map,s.at,climbs,s.action):street(map,s.at,climbs);
   if(!pos)return;
   if(pos.climb)Object.freeze(pos.climb);
   out.push(Object.freeze({...s,...pos}));
  }
  pair[which]=Object.freeze(out);return pair[which];
 }
 const clock=()=>typeof time==='number'?time:0;
 const key=id=>Story.control?.(id)||({talk:'Space',jump:'↑',basic:'X',dropThrough:'↓'})[id];
 const climbing=()=>typeof TerrainTraversal!=='undefined'&&TerrainTraversal.climbing?.(MAPS[p.map]);
 const settled=()=>(typeof action==='undefined'||!action)&&Math.abs(p.vy||0)<.01&&!climbing();
 const live=()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0;
 const complete=r=>r==='complete'||r==='skip';
 const freeHand=()=>p.job!=='fighter'&&typeof equippedWeapon==='function'&&!equippedWeapon();
 let lock=null,trace=null,flash=null;
 function read(raw,script){
  if(raw?.v!==1||![0,1,null].includes(raw.pick)||!Number.isInteger(raw.step)||
     typeof raw.reply!=='boolean'||typeof raw.help!=='boolean'||typeof raw.short!=='boolean')return;
  const n=script.routes[raw.pick??0].steps.length;
  if(raw.step<0||raw.step>n||raw.step===n&&(raw.reply||raw.help||raw.short)||
     raw.reply&&(raw.help||raw.short)||raw.short&&(raw.step!==0||raw.help))return;
  return raw;
 }
 function info(q){
  if(!q||q.kind!=='kill'||q.total<=1||!q.id?.startsWith('vow:')||p.secondJob||!p.job)return;
  const map=MAPS[Story.ids[q.map]],script=byMap(map);
  if(!script||map.journey.job!==p.job)return;
  const {key,i}=map.journey,stepId=2*i-1;
  if(q.id!=='vow:'+key+':'+stepId)return;
  const journal=p.story?.journal,book=journal?.pilgrimage?.[key],api=LeafJobChapters.active();
  if(!book||book.step!==stepId||book.count!==q.total||api?.key!==key||api.current()!==q)return;
  const raw=book.trek,mark=read(raw,script);
  // Read the immediately preceding witness once. Skipping a witness is
  // meaningful: the neutral opening must never invent a previous decision.
  const previous=script.trail?Number(!!window.LeafFirstTrails?.signal(key,book)):journal.witnesses?.['vow:'+key+':'+(stepId-1)]?.pick;
  const pick=mark?mark.pick:previous===0||previous===1?previous:null;
  const branch=script.routes[pick??0],steps=route(map,pick);
  if(!steps)return; // If an old terrain pack lacks a ladder, use the usual hand-in.
  const step=mark?.step??0,a=steps[step];
  const phase=!mark?'intro':mark.help||mark.short||!a?'finish':mark.reply?'reply':'action';
  return {q,key,i,map,script,journal,book,raw,mark,pick,step,a,branch,steps,phase};
 }
 function current(){
  if(typeof p==='undefined'||!p?.job||!started||p.hp<=0||p.secondJob||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0)return;
  const map=MAPS[p.map];
  if(!byMap(map))return;
  const q=LeafJobChapters.active()?.current();
  if(q?.map!==map.storyId)return;
  const c=info(q);
  if(c&&c.map===map)return {...c,hero:p,slot:activeCharacterSlot,room:p.map,roster:mobs};
 }
 function room(c){
  return !!c&&c.hero===p&&c.slot===activeCharacterSlot&&c.room===p.map&&c.map===MAPS[p.map]&&
   c.roster===mobs&&c.journal===p.story?.journal&&c.book===c.journal.pilgrimage?.[c.key];
 }
 const same=c=>room(c)&&c.raw===c.book.trek;
 function valid(c){
  const now=same(c)&&current();
  return live()&&now?.q===c.q&&now.phase===c.phase&&now.step===c.step&&now.pick===c.pick;
 }
 function write(c,mark){
  if(!valid(c))return;
  c.book.trek=mark;
  let saved=false;
  try{saved=save()===true}catch{}
  if(!saved){
   if(c.raw===undefined)delete c.book.trek;else c.book.trek=c.raw;
   msg('진행을 저장하지 못했어요. 같은 위치에서 다시 시도하세요.');
   return;
  }
  trace=null;hud();
  return current();
 }

 const deck=a=>Math.abs(p.y-a.y)<4&&p.x>=a.left-10&&p.x<=a.right+10&&!climbing();
 function hint(c){
  if(c.phase==='intro')return c.script.npc+'의 제안 듣기';
  if(c.phase==='finish')return c.mark.short?'이야기 간단히 보기':c.mark.help?'도움을 받아 마무리':'현장 살피기 마무리';
  if(c.phase==='reply')return '달라진 모습 확인하기';
  const a=c.a;
  if(a.action==='strike')return (a.pulse?'빛날 때 ':'')+(freeHand()?'가까이서 맨손 공격':'기본 공격')+' '+key('basic');
  if(spotActions.includes(a.action))return key('talk')+' '+({lift:'들기',place:'놓기',rescue:'돕기',talk:'살피기'})[a.action];
  return ({cross:'왼쪽에서 오른쪽으로 건너기',back:'오른쪽에서 왼쪽으로 건너기',jump:'표식에서 점프 '+key('jump'),
   down:'발판 아래로 '+key('dropThrough')})[a.action];
 }
 function target(c){
  const a=c.phase==='action'?c.a:null,x=a?.x??p.x,y=a?.y??p.y;
  const tip=hint(c),pulse=!!a?.pulse;
  const range=a?.action==='strike'?(p.job==='fighter'||freeHand()?90:330):79;
  let carry='';
  for(const s of c.steps.slice(0,c.step+Number(!!c.mark?.reply))){
   if(s.action==='place')carry='';
   if(typeof s.carry==='string')carry=s.carry;
  }
  return {key:c.key,i:c.i,title:c.script.title,npc:c.script.npc,pick:c.pick,step:c.step,total:c.steps.length,help:!!c.mark?.help,
   short:!!c.mark?.short,phase:c.phase,x,y,cx:x,cy:y-73,at:a?.at??null,climb:a?.climb??null,
   object:a?.object||'',action:a?.action||'talk',label:a?.label||tip,tip,pulse,carry,person:!!a?.person,
   open:!pulse||Math.cos(clock()*2.1)>=-.34,near:!a||deck(a)&&Math.abs(p.x-x)<=range};
 }
 function field(){
  const c=current();if(c)return target(c);
 }
 function guide(){
  const c=current();if(!c)return [];
  const f=target(c),{x,y,tip,action,climb:b}=f;
  const arrow=x=>x>p.x?'right':'left',progress=(f.step+1)+' / '+f.total;
  if(f.phase!=='action')return ['talk',tip,p.x,p.y-210];
  if(!deck(c.a)){
   const by=b&&Math.abs(p.x-b.x)<=27&&p.y>b.top;
   if(by)return ['jump',(b.type==='rope'?'밧줄':'사다리')+' 타고 위로',b.x,b.top-95,progress];
   if(p.y<GROUND-5)return ['dropThrough','아래층으로 내려가기',p.x,p.y-224,progress];
   if(b)return [arrow(b.x),(b.type==='rope'?'밧줄':'사다리')+' 쪽으로 이동',b.x,GROUND-210,progress];
  }
  if(action==='cross'||action==='back'){
   const d=action==='cross'?1:-1,other=(p.x-x)*d>=0;
   const goal=x+(other?-68:55)*d;
   return [arrow(goal),other?(d===1?'표식 왼쪽으로 이동':'표식 오른쪽으로 이동'):tip,goal,Math.max(112,y-210),progress];
  }
  if(!f.near)return [arrow(x),f.object+' 쪽으로 이동',x,Math.max(112,y-210),progress];
  const id=action==='strike'?'basic':action==='down'?'dropThrough':action==='jump'?'jump':'talk';
  // The card has a separate keycap. Keep the complete binding in the quest log.
  const k=key(id),caption=tip.startsWith(k+' ')?tip.slice(k.length+1):tip.endsWith(' '+k)?tip.slice(0,-k.length-1):tip;
  return [id,caption,x,Math.max(112,y-210),progress];
 }
 function description(q,done,base){
  if(done)return;
  const c=info(q);if(!c)return;
  const f=target(c),active=c.phase==='action';
  const place=f.climb?(f.at==='L'?'왼쪽 ':'오른쪽 ')+(f.climb.type==='rope'?'밧줄':'사다리')+' 위':f.at==='W'?'왼쪽 아래':f.at==='E'?'오른쪽 아래':'아래층 가운데';
  const detail=active?place+' · '+f.object+' · '+f.tip+'\n표식에서 떨어져 '+key('talk')+' 키를 누르면 도움을 받을 수 있어요.':f.tip+' · '+key('talk');
  return {...base,trek:true,npc:f.npc,title:f.title,description:detail,status:c.phase==='finish'?'ready':'active',
   objectives:[{kind:'inspect',label:f.label,count:active?f.step:0,total:active?f.total:1}]};
 }
 function dialogue(c,words){
  return {type:'dialogue',lines:words.map(raw=>{
   const me=Array.isArray(raw)?raw[0]==='모험가':raw.startsWith('@');
   const [speaker,line,expression='neutral']=Array.isArray(raw)?raw:me?['모험가',raw.slice(1)]:[c.script.npc,raw];
   return {speaker,line,expression,npcId:me?'player':speaker,roadSpeaker:!me};
  })};
 }
 const choose=(c,prompt,options,select)=>({type:'choice',title:c.script.title,prompt,options,select,
  landscape:()=>LeafRoads.witnessArt(c.script.npc)});
 const first=c=>c.pick==null?c.script.legacy:c.branch.lead;
 function signal(c){
  const f=target(c);
  if(f.phase!=='action')return msg(f.tip+' · '+key('talk'));
  msg(spotActions.includes(f.action)?f.object+' 앞에서 '+f.tip+' · 멀리서 누르면 도움':f.object+' · '+f.tip+'　'+key('talk')+' 도움');
 }
 async function begin(c,credit,lead){
  let mode;
  const intro=c.script.trail?c.script.intro.concat(c.branch.arrival):c.script.intro;
  const result=await StoryEvents.play([dialogue(c,intro),
   choose(c,'여기서 어떻게 할까?',['직접 둘러보기','간단히 보기'],v=>{mode=v})]);
  if(!valid(c))return;
  if(result==='skip'){credit(result);return}
  if(result!=='complete'||!(mode===0||mode===1))return;
  const next=write(c,{v:1,pick:c.pick,step:0,reply:false,help:false,short:mode===1});
  if(!next)return;
  if(mode===1){await finish(next,credit,lead);return}
  const outcome=await StoryEvents.play([dialogue(next,first(next))]);
  if(complete(outcome)&&valid(next))signal(next);
 }
 async function finish(c,credit,lead){
  const recap=[];
  if(c.mark.short){
   recap.push(...first(c));
   if(words(c.branch.brief))recap.push(c.branch.brief);
   else recap.push(...c.steps.at(-1).lines);
  }else if(c.mark.help){
   for(const step of c.steps.slice(c.step))recap.push(...step.lines);
  }
  const result=await StoryEvents.play([dialogue(c,[...recap,...c.branch.ending,...lead])]);
  if(complete(result)&&valid(c))credit(result);
 }
 async function assist(c,credit,lead){
  let help;
  const result=await StoryEvents.play([choose(c,c.a.label+' · '+hint(c)+'. 도움이 필요할까?',
   ['직접 해 볼게요','남은 장면만 볼게요'],n=>{help=n===1})]);
  if(!valid(c))return;
  if(result==='skip'){credit(result);return}
  if(result!=='complete')return;
  if(!help){signal(c);return}
  const next=write(c,{...c.mark,help:true});
  if(next)await finish(next,credit,lead);
 }
 async function reply(c){
  const result=await StoryEvents.play([dialogue(c,c.a.lines)]);
  if(!complete(result)||!valid(c))return;
  const next=write(c,{...c.mark,step:c.step+1,reply:false});
  if(next)signal(next);
 }
 function busy(){
  if(lock&&!room(lock))lock=null;
  return !!lock;
 }
 function play(c,work){
  lock=c;
  void work().finally(()=>{if(lock===c)lock=null});
 }
 function accept(c){
  const f=target(c);
  if(!f.open){msg('표식이 빛날 때 한 번 더!');return}
  const next=write(c,{...c.mark,reply:true});
  if(!next)return;
  flash={...next,x:f.cx,y:f.cy,when:clock()};
  leafSound.play('portal');
  return next;
 }
 function burst(){
  const b=flash;
  if(room(b)&&clock()>=b.when&&clock()-b.when<.65)return {x:b.x,y:b.y,key:b.key,when:b.when};
 }
 function handle(q,credit,lead=[['모험가',q?.line,'serious']]){
  const c=current();if(!c||q!==c.q)return false;
  if(busy()||!live())return true;
  if(!settled()){msg('발을 딛고 잠시 멈춰 주세요.');return true}
  if(c.phase==='intro')play(c,()=>begin(c,credit,lead));
  else if(c.phase==='finish')play(c,()=>finish(c,credit,lead));
  else if(c.phase==='reply')play(c,()=>reply(c));
  else if(spotActions.includes(c.a.action)&&target(c).near){
   const next=accept(c);if(next)play(next,()=>reply(next));
  }else play(c,()=>assist(c,credit,lead));
  return true;
 }

 // Crossings require two successive positions on the same ledge, and a
 // jump/drop must start there. No activation from the floor below or a warp.
 function tick(dt){
  if(!live()||busy())return;
  const c=current();
  if(!c){trace=null;flash=null;return}
  if(c.phase==='reply'){
   if(same(flash)&&settled())play(c,()=>reply(c));
   return;
  }
  if(c.phase!=='action'||!(dt>0))return;
  const a=c.a;
  if(!['jump','down','cross','back'].includes(a.action))return;
  if(climbing()){trace=null;return}
  const on=deck(a)&&Math.abs(p.vy||0)<.01;
  const old=same(trace)?trace:null;
  if(on){
   trace={...c,x:p.x};
   const d=a.action==='cross'?1:a.action==='back'?-1:0;
   if(old&&d&&(old.x-a.x)*d<0&&(p.x-a.x)*d>=0&&Math.abs(p.x-old.x)<80)accept(c);
   return;
  }
  if(!old||Math.abs(old.x-a.x)>82||Math.abs(p.x-a.x)>100){trace=null;return}
  if(a.action==='down'&&p.vy>0&&p.y>a.y+12&&p.y<a.y+105){accept(c);return}
  if(a.action==='jump'&&p.vy<0&&a.y-p.y>45){accept(c);return}
  if(p.y>a.y+110||p.vy>=0&&p.y<a.y)trace=null;
 }
 function aimed(){
  if(!live()||busy())return;
  const c=current();
  if(c?.phase==='action'&&c.a.action==='strike'&&deck(c.a))return c;
 }
 function projectile(r,x,y){
  if(!r||!(r.life>0)||![-1,1].includes(r.dir)||
     !(p.job==='archer'?['arrow','piercing'].includes(r.kind):p.job==='mage'&&['bolt','fireball','lightning'].includes(r.kind)))return false;
  const c=aimed();if(!c)return false;
  const f=target(c),ax=r.trail?.length===1&&Number.isFinite(r.forwardOrigin)?r.forwardOrigin:x;
  if(![ax,y,r.x,r.y].every(Number.isFinite)||(f.cx-ax)*r.dir< -26||
    Math.min(ax,r.x)>f.cx+32||Math.max(ax,r.x)<f.cx-32)return false;
  const t=Math.max(0,Math.min(1,(f.cx-ax)/(r.x-ax||1)));
  if(Math.abs(y+(r.y-y)*t-f.cy)>50)return false;
  return !!accept(c);
 }
 function hand(dir,reach){
  if(![-1,1].includes(dir)||!Number.isFinite(reach)||reach<=0||!(p.job==='fighter'||freeHand()))return false;
  const c=aimed();if(!c)return false;
  const dx=(c.a.x-p.x)*dir;
  if(dx<=-22||dx>=reach||Math.abs(p.y-c.a.y)>=65)return false;
  return !!accept(c);
 }
 return Object.freeze({register,route,field,guide,description,handle,tick,projectile,hand,burst});
})();
