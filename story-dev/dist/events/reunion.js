'use strict';
// A small coda to a *recorded* boss victory. The step-11 chapter checkpoint owns
// the entire interaction. The regular chapter credit replaces it on step 12.
// No encounter, XP, equipment, kill count or travel state is changed here.
window.LeafReunion=(()=>{
 const scripts=new Map(),moves=['talk','jump','strike','cross','back'];
 const text=v=>typeof v==='string'&&v.trim().length>0;
 const lines=v=>Array.isArray(v)&&v.length>0&&v.every(l=>text(l)||Array.isArray(l)&&text(l[0])&&text(l[1]));
 function register(key,script){
  const branches=script?.choices;
  if(!text(key)||scripts.has(key)||!text(script?.title)||!text(script?.question)||!lines(script.intro)||!lines(script.ending)||
     !Array.isArray(branches)||branches.length!==2||branches.some(c=>!text(c.text)||!lines(c.start)||
      !Array.isArray(c.steps)||c.steps.length<2||c.steps.length>3||c.steps.some(a=>
       !Number.isFinite(a.x)||a.x<320||a.x>1660||!text(a.object)||!text(a.label)||!moves.includes(a.action)||!lines(a.lines))))
   throw Error('승리 장면 등록 오류 · '+key);
  scripts.set(key,script);
 }
 const clock=()=>typeof time==='number'?time:0;
 const keyNameOf=id=>Story.control?.(id)||({talk:'Space',jump:'↑',basic:'X'})[id];
 const settled=()=>(typeof action==='undefined'||!action)&&Math.abs(p.vy||0)<.01&&Math.abs(p.y-GROUND)<=2;
 const live=()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0;
 const completed=r=>r==='complete'||r==='skip';
 let lock=null,trace=null,flash=null;
 function read(script,raw){
  // A missing or future-format mark restarts only this scene at the choice.
  // Keep malformed saves away from the completion branch.
  if(raw?.v!==1||!(raw.pick===0||raw.pick===1)||!Number.isInteger(raw.step)||
     typeof raw.reply!=='boolean'||typeof raw.help!=='boolean')return;
  const total=script.choices[raw.pick].steps.length;
  if(raw.step<0||raw.step>total||raw.reply&&raw.help||(raw.reply||raw.help)&&raw.step===total)return;
  return raw;
 }
 function info(q){
  if(!q||q.kind!=='kill'||q.total!==1||!q.id?.endsWith(':11')||p.secondJob||!p.job)return;
  const key=q.id.split(':')[1],script=scripts.get(key);
  if(!script||q.id!=='vow:'+key+':11')return;
  const journal=p.story?.journal,book=journal?.pilgrimage?.[key],api=LeafJobChapters.active();
  if(!book||book.step!==11||book.count!==1||api?.key!==key||api.current()!==q)return;
  const raw=book.reunion,mark=read(script,raw),pick=mark?.pick??null;
  const branch=script.choices[pick],step=mark?.step??0,a=branch?.steps[step];
  const phase=!mark?'intro':mark.help||!a?'finish':mark.reply?'reply':'action';
  return {q,key,script,journal,book,raw,mark,pick,step,a,branch,phase};
 }
 function current(){
  if(typeof p==='undefined'||!p?.job||!started||p.hp<=0||p.secondJob||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0)return;
  const map=MAPS[p.map],j=map?.journey;
  if(j?.i!==6||j.job!==p.job||!scripts.has(j.key))return;
  const q=LeafJobChapters.active()?.current();
  if(q?.map!==map.storyId)return;
  const c=info(q);
  if(c&&j.key===c.key)return {...c,hero:p,slot:activeCharacterSlot,room:p.map,map,roster:mobs};
 }
 function room(c){
  return !!c&&c.hero===p&&c.slot===activeCharacterSlot&&c.room===p.map&&c.map===MAPS[p.map]&&
   c.roster===mobs&&c.journal===p.story?.journal&&c.book===c.journal.pilgrimage?.[c.key];
 }
 const same=c=>room(c)&&c.raw===c.book.reunion;
 function valid(c){
  const now=same(c)&&current();
  return live()&&now?.q===c.q&&now.phase===c.phase&&now.step===c.step&&now.pick===c.pick;
 }
 // Every successful input replaces the whole mark. A rejected, repeated or
 // stale input cannot first mutate the object and then pass a reference check.
 function write(c,mark){
  if(!valid(c))return;
  if(!LeafJobChapters.saveHandoff(c.book,'reunion',mark,0,[],'진행을 저장하지 못했어요. 같은 자리에서 다시 시도해 주세요.'))return;
  trace=null;hud();
  return current();
 }
 const unarmed=()=>!!p.equipment&&!p.equipment.weapon&&(p.job==='archer'||p.job==='mage');
 const followUps={
  stillwater:['물밑 노랫소리 듣기','다온의 이름 확인하기'],wordfall:['쏟아진 편지 살피기','나림의 편지 챙기기'],
  unbound:['떨어진 종이 찾기','남은 한 장 확인하기'],vowelspring:['호수의 노랫소리 듣기','아이에게 인사하기'],
  pinewatch:['엘룬 곁의 새들 살피기','새들의 울음 듣기'],reedveil:['가라앉는 그물 살피기','곁에 남은 새 살피기'],
  saltflight:['등대 불빛 확인하기','명단 뒷면 읽기'],nightpine:['함포가 향한 곳 확인하기','마지막 배 살피기'],
  emberstep:['쓰러진 사람 살피기','아이의 숨 확인하기'],tidebreak:['떨어진 북채 살피기','다음 파도 기다리기'],
  cinderpit:['강철에게 말 걸기','강철에게 편지 건네기'],openhand:['태산 사범과 북 살피기','제자들의 발걸음 살피기'],
  dawnwall:['방패 뒤 살피기','문턱의 눈금 살피기']
 };
 function hint(c){
  if(c.phase==='intro')return followUps[c.key]?.[0]||'승리 후 주변 살피기';
  if(c.phase==='finish')return followUps[c.key]?.[1]||(c.mark.help?'도움을 받아 마무리':'마지막 흔적 살피기');
  if(c.phase==='reply')return '달라진 모습 확인하기';
  const a=c.a;
  if(a.action==='strike')return (a.pulse?'빛날 때 ':'')+(a.high?'점프 후 ':'')+(unarmed()?'가까이서 맨손 공격':'기본 공격');
  if(a.action==='cross')return '왼쪽에서 오른쪽으로 건너기';
  if(a.action==='back')return '오른쪽에서 왼쪽으로 건너기';
  return a.action==='jump'?'표식에서 점프':'표식 가까이서 대화';
 }
 function target(c){
  const act=c.phase==='action',a=act?c.a:null;
  const x=a?.x??p.x,y=GROUND,dx=Math.abs(p.x-x),melee=p.job==='warrior'||p.job==='fighter'||unarmed();
  const pulse=!!a?.pulse,high=!!a?.high;
  const open=!pulse||Math.cos(clock()*2.1)>=-.34;
  const near=dx<=(a?.action==='strike'?(melee?92:350):a?.action==='jump'?128:100);
  const tip=hint(c);
  return {key:c.key,title:c.script.title,step:c.step,total:c.branch?.steps.length??0,pick:c.pick,help:!!c.mark?.help,
   phase:c.phase,x,y,cx:x,cy:y-(high?168:76),object:a?.object||'',label:a?.label||tip,action:a?.action||'talk',
   pulse,high,open,near,tip};
 }
 function field(){
  const c=current();
  if(c)return target(c);
 }
 function guide(){
  const f=field();if(!f)return [];
  const {x,y,tip,action,phase,step,total}=f;
  const dir=x>p.x?'right':'left',n=(step+1)+' / '+total;
  if(phase!=='action')return ['talk',tip,p.x,y-215];
  if(action==='back'||action==='cross'){
   const d=action==='cross'?1:-1,other=(p.x-x)*d>=0;
   const goal=x+(other?-105:88)*d;
   return [goal>p.x?'right':'left',other?(d===1?'표식 왼쪽으로 이동':'표식 오른쪽으로 이동'):tip,goal,y-228,n];
  }
  if(!f.near)return [dir,f.object+' 쪽으로 이동',x,f.cy-116,n];
  const id=action==='strike'?f.high&&p.y>y-48?'jump':'basic':action;
  return [id,tip,x,Math.min(y-215,f.cy-86),n];
 }
 function description(q,done,base){
  if(done){
   if(q.kind!=='kill'||q.total!==1||!q.id?.endsWith(':11'))return;
   const key=q.id.split(':')[1],script=scripts.get(key),pick=p.story?.journal?.roadAnswers?.[key];
   if(script&&q.id==='vow:'+key+':11'&&(pick===0||pick===1)){
    return {...base,description:base.description+'\n'+script.title+' · '+script.choices[pick].text};
   }
   return;
  }
  const c=info(q);if(!c)return;
  const a=c.phase==='action',f=target(c),label=a?f.label:f.tip;
  const detail=a?f.object+' · '+f.tip+'\n'+keyNameOf('talk')+' 키로 조작 도움을 받을 수 있어요.':f.tip;
  return {...base,title:f.title,fieldAction:f.tip,status:c.phase==='finish'?'ready':'active',description:detail,
   objectives:[{kind:a?'inspect':'talk',label,count:a?c.step:0,total:a?f.total:1}]};
 }

 function dialogue(words){
  const name=typeof custom!=='undefined'&&custom?.name||'모험가';
  return {type:'dialogue',lines:words.map(word=>{
   const [speaker,line,expression='neutral']=Array.isArray(word)?word:['모험가',word];
   const hero=speaker==='모험가';
   return {speaker,line:line.replaceAll('{name}',()=>name),expression,npcId:hero?'player':speaker,roadSpeaker:!hero};
  })};
 }
 const choose=(c,prompt,options,select)=>({type:'choice',title:c.script.title,prompt,options,select,
  landscape:()=>LeafRoads.witnessArt(c.script.title)});
 function signal(c){
  const f=target(c);
  msg(f.phase==='action'?f.label+' · '+f.tip+'　'+keyNameOf('talk')+' 도움':f.tip+' · '+keyNameOf('talk'));
 }
 async function begin(c,credit){
  let pick;
  const {intro,question,choices}=c.script;
  const result=await StoryEvents.play([dialogue(intro),choose(c,question,choices.map(choice=>choice.text),i=>{pick=i})]);
  if(!valid(c))return;
  if(result==='skip'){credit(result);return}
  if(result!=='complete'||!(pick===0||pick===1))return;
  const next=write(c,{v:1,pick,step:0,reply:false,help:false});
  if(!next)return;
  const outcome=await StoryEvents.play([dialogue(next.branch.start)]);
  if(completed(outcome)&&valid(next))signal(next);
 }
 async function finish(c,credit,lead){
  const steps=[];
  // Assistance plays the remaining story beats in the same room. If the
  // scene was interrupted, its saved step still identifies the first beat.
  if(c.mark.help){
   for(const step of c.branch.steps.slice(c.step)){
    steps.push({type:'walk',x:step.x,ms:1150},dialogue(step.lines));
   }
  }
  steps.push(dialogue([...c.script.ending,...lead]));
  const result=await StoryEvents.play(steps);
  // Skipping the help walk is different from skipping a closing line
  // after the player has already performed all of the actions.
  if(completed(result)&&valid(c))credit(result,result==='complete'||!c.mark.help?c.pick:undefined);
 }
 async function assist(c,credit,lead){
  let help;
  const prompt=c.a.label+' · '+hint(c)+'. 도움을 받으면 남은 장면을 함께 진행해요.';
  const result=await StoryEvents.play([choose(c,prompt,['직접 해 볼게요','도움을 받을게요'],i=>{help=i===1})]);
  if(!valid(c))return;
  if(result==='skip'){credit(result);return}
  if(result!=='complete')return;
  if(!help){signal(c);return}
  const next=write(c,{...c.mark,help:true});
  if(next)await finish(next,credit,lead);
 }
 async function reply(c){
  const result=await StoryEvents.play([dialogue(c.a.lines)]);
  if(!completed(result)||!valid(c))return;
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
  if(!f.open){msg('빛이 돌아올 때 '+(f.high?'뛰어올라 ':'')+'한 번 더!');return}
  const next=write(c,{...c.mark,reply:true});
  if(!next)return;
  flash={...next,x:f.cx,y:f.cy,when:clock()};
  leafSound.play('portal');
  return next;
 }
 function burst(){
  const b=flash;
  if(b&&b.hero===p&&b.room===p.map&&b.slot===activeCharacterSlot&&b.roster===mobs&&clock()>=b.when&&clock()-b.when<.65)
   return {x:b.x,y:b.y,key:b.key,when:b.when};
 }
 // Called by the regular step-11 Space action. No fixed position is
 // required for the opening, final line, or the accessible help prompt.
 function handle(q,credit,lead=[['모험가',q?.line,'serious']]){
  const c=current();if(!c||q!==c.q)return false;
  if(busy()||!live())return true;
  if(!settled()){msg('발을 딛고 잠시 멈춰 주세요.');return true}
  if(c.phase==='intro')play(c,()=>begin(c,credit));
  else if(c.phase==='finish')play(c,()=>finish(c,credit,lead));
  else if(c.phase==='reply')play(c,()=>reply(c));
  else if(c.a.action==='talk'&&target(c).near){
   const next=accept(c);
   if(next)play(next,()=>reply(next));
  }else play(c,()=>assist(c,credit,lead));
  return true;
 }
 function tick(dt){
  if(!live()||busy())return;
  const c=current();
  if(!c){trace=null;flash=null;return}
  // Save the physical success immediately, then let the hero land or
  // finish the attack before opening dialogue. On reconnect, Space resumes.
  if(c.phase==='reply'){
   if(same(flash)&&settled())play(c,()=>reply(c));
   return;
  }
  if(c.phase!=='action'||!(dt>0))return;
  const a=c.a;
  if(a.action==='jump'){
   if(Math.abs(p.x-a.x)<=128&&GROUND-p.y>=55&&Math.abs(p.vy)>0)accept(c);
   return;
  }
  if(a.action!=='cross'&&a.action!=='back')return;
  if(!settled()){trace=null;return}
  const previous=trace;
  trace={...c,x:p.x};
  const d=a.action==='cross'?1:-1;
  if(same(previous)&&(previous.x-a.x)*d<0&&(p.x-a.x)*d>=0&&Math.abs(p.x-previous.x)<90)accept(c);
 }
 function aimed(){
  if(!live()||busy())return;
  const c=current();
  if(c?.phase==='action'&&c.a.action==='strike')return c;
 }
 function projectile(r,x,y){
  if(!r||!(r.life>0)||![-1,1].includes(r.dir)||
     !(p.job==='archer'?['arrow','piercing'].includes(r.kind):p.job==='mage'&&['bolt','fireball','lightning'].includes(r.kind)))return false;
  const c=aimed();if(!c)return false;
  const f=target(c);
  // The first frame includes the gap from the hand to the projectile tip.
  const ax=r.trail?.length===1&&Number.isFinite(r.forwardOrigin)?r.forwardOrigin:x;
  if(![ax,y,r.x,r.y].every(Number.isFinite)||(f.cx-ax)*r.dir< -26||
    Math.min(ax,r.x)>f.cx+32||Math.max(ax,r.x)<f.cx-32)return false;
  const t=Math.max(0,Math.min(1,(f.cx-ax)/(r.x-ax||1)));
  if(Math.abs(y+(r.y-y)*t-f.cy)>(f.high?59:50))return false;
  return !!accept(c);
 }
 function hand(dir,reach){
  if(!(p.job==='fighter'||p.job==='warrior'||unarmed())||![-1,1].includes(dir)||!Number.isFinite(reach)||reach<=0)return false;
  const c=aimed();if(!c)return false;
  const dx=(c.a.x-p.x)*dir;
  if(dx< -25||dx>reach+26||(c.a.high?GROUND-p.y<54:Math.abs(p.y-GROUND)>58))return false;
  return !!accept(c);
 }
 return Object.freeze({register,field,guide,description,handle,tick,projectile,hand,burst});
})();
