'use strict';
// Each job owns its map binding, receipts and save key. No fields unlock until bound.
window.LeafJobChapters=(()=>{
 const chapters=new Map();
 // Preserve each hunt's combined kill and report XP, and each volume's total workload.
 function roundHunts(rows){
  const previous=new Map(),byLevel=new Map();
  for(const q of rows)if(q.kind==='kill'&&q.total>1){
   if(!byLevel.has(q.level))byLevel.set(q.level,[]);
   byLevel.get(q.level).push(q);
  }
  for(const [level,group] of byLevel){
   const xp=[20,25,30,35][Math.floor((level-10)/5)];
   const sum=group.reduce((n,q)=>n+q.total,0);
   const total=5*Math.round(sum/5);
   const first=group.length===2?5*Math.round((group[0].total+(total-sum)/2)/5):total;
   group.forEach((q,i)=>{
    const goal=i?total-first:first;
    if(goal===q.total)return;
    const bonus=q.reward.xp+(q.total-goal)*xp;
    if(!Number.isInteger(bonus)||bonus<0||goal<5||group.length>2)throw Error('Hunt budget '+q.id);
    previous.set(q.id,{...q});
    q.reward={...q.reward,xp:bonus};q.total=goal;
   });
  }
  return previous;
 }
 function create({job,key,title,room,mentor,places,people,enemies,rows,consume={},after,requires}){
  const previous=chapters.get(job);
  const oldHunts=roundHunts(rows);
  if((previous?.key)!==after)throw Error('Unexpected job chapter order: '+key);
  const atRidge=room==='ridge';
  const allowsNext=()=>p?.job===job&&p.level>=rows[0].level&&
   (!requires||p.story[after]?.items?.[requires]===1);
  const unlocked=()=>!previous||allowsNext()&&previous.completed();
  const copy=x=>JSON.parse(JSON.stringify(x));
  const seen=new WeakSet();
  let world=null;
  function bind(adapter){
   if(!adapter||typeof adapter.index!=='function'||typeof adapter.near!=='function')return false;
   const fields=Object.keys(places).filter(k=>k!==room);
   const ids=fields.map(k=>adapter.index(k));
   if(new Set(ids).size!==ids.length||ids.some((v,i)=>!Number.isInteger(v)||!MAPS[v]||MAPS[v].storyId!==fields[i]))return false;
   world=adapter;return true;
  }
  const index=id=>id===room?(atRidge?Story.ids.ridge:ROUTES[job]):world?.index(id);
  function eligible(){
   return typeof started!=='undefined'&&started&&p?.job===job&&!p.secondJob&&p.level>=10&&
    p.story?.chapter&&p.story.status==='done'&&p.story.history?.['windhaven:24']&&
    Number.isInteger(activeCharacterSlot)&&activeCharacterSlot>=0&&!window.leafLoading&&
    !(typeof StoryTrial!=='undefined'&&StoryTrial.active());
  }
  function state(){
   if(eligible()&&unlocked())return progress();
  }
  // Loading a slot may inspect its receipts before the game accepts input.
  function progress(){
   const s=p.story[key]??{version:1,index:0,count:0,seen:[],items:{},receipts:{}};
   if(s.version!==1||!Number.isInteger(s.index)||s.index<0||s.index>rows.length||
      !Number.isInteger(s.count)||s.count<0||s.count>(huntRow(rows[s.index],s)?.total||0)||
      !Array.isArray(s.seen)||!s.items||!s.receipts||rows.some((q,i)=>!!s.receipts[q.id] !== (i<s.index)))return;
   return s;
  }
  // Resolve the same clue path for objective validation, dialogue and the journal.
  function placed(row){
   const map=world?.locations?.[row?.id];
   return map&&Object.hasOwn(places,map)?{...row,map}:row;
  }
  // An already started hunt keeps its original contract until the player reports.
  function huntRow(row,s){
   const old=oldHunts.get(row?.id);
   if(!old)return row;
   if(s?.receipts?.[row.id]?.xp===old.reward.xp)return old;
   return s?.count&&!s.roundedHunts&&rows[s.index]===row?old:row;
  }
  function resolveRow(row,s){
   if(row===rows[0]&&world?.intro){
    const reward=s?.receipts?.[row.id]||world.intro();
    if(reward)row={...row,reward:{...row.reward,...reward}};
   }
   row=huntRow(row,s);
   const variant=row?.variants?.[s?.decision];
   return placed(variant?{...row,...variant}:row);
  }
  function current(s=state()){
   const q=resolveRow(rows[s?.index],s);
   if(!q||p.level<q.level)return;
   if(s.index&&(!world||!p.rewards?.[ROUTE_FIELDS[job][0]]))return;
   return q;
  }
  function near(q,target){
   if(q.map!==room)return world.near(q.map,target);
   if(Math.abs(p.y-GROUND)>=20)return false;
   return atRidge?Math.abs(p.x-MAPS[p.map]?.leonX)<=155:nearbyMentor()===job;
  }
  function action(slot,id){
   const s=state(),q=current(s);
   if(!q||slot!==activeCharacterSlot||id!==q.id||p.map!==index(q.map)||menuOpen||Story.paused||!(p.hp>0))return;
   return {s:copy(s),q};
  }
  function store(s){p.story[key]=s;save();hud();return true}
  function record(slot,id,event){
   const ctx=action(slot,id);
   if(!ctx||!event)return false;
   const {q,s}=ctx;
   if(q.kind==='talk'||q.kind!==event.kind||s.count>=q.total)return false;
   if(q.kind==='kill'){
    const m=event.mob;
    if(!m||m.source!==key||m.monsterId!==q.target||m.alive!==false||!mobs.includes(m)||seen.has(m))return false;
    seen.add(m);
   }else{
    if(q.order&&event.key!==q.order[s.count])return false;
    const keys=Array.from({length:q.total},(_,i)=>q.target+'_'+(i+1));
    if(!keys.includes(event.key)||s.seen.includes(event.key)||!near(q,event.key))return false;
    s.seen.push(event.key);
   }
   if(!s.count)s.roundedHunts=true;
   s.count++;
   // Road kills commit the count and XP together in killed(). Never persist just
   // the count: a reload between those writes can leave the next level locked.
   if(q.kind==='kill'&&event.mob.road){p.story[key]=s;return true}
   return store(s);
  }
  // Each report closes a single scene. No auto-claim from a kill, preview or load.
  function finish(slot,id,choice){
   const ctx=action(slot,id);
   if(!ctx)return false;
   const {q,s}=ctx;
   if(q.kind==='talk'?!near(q,q.target):s.count!==q.total)return false;
   const sequence=q.trail||q.drill;
   if(sequence&&(!Array.isArray(choice)||choice.length!==sequence.order.length||
      sequence.order.some((n,i)=>n!==choice[i])))return false;
   if(q.question&&(!Number.isInteger(choice)||q.question.options[choice]?.[1]!==''))return false;
   if(q.decision){
    if(!Number.isInteger(choice)||!q.decision.options[choice])return false;
    s.decision=q.decision.options[choice].id;
   }
   const r=q.reward;
   if(!s.index&&world?.intro)p.rewards[ROUTE_FIELDS[job][0]]=true;
   s.receipts[id]=copy(r);
   for(const key of r.items)s.items[key]=1;
   for(const item of consume[q.id]||[])delete s.items[item];
   s.count=0;s.seen=[];s.index++;s.roundedHunts=true;
   p.story[key]=s;
   p.coins=(p.coins||0)+r.coins;
   if(r.potions)p.potions=(p.potions||0)+r.potions;
   if(r.xp)gainXP(r.xp);
   if(rows[s.index]?.level===p.level+1)window.LeafRoads?.recoverHuntXP?.();
   return store(s);
  }
  function log(){
   const s=state();if(!s)return [];
   const live=current(s);
   const entries=rows.slice(0,s.index+Number(!!live)).map((row,i)=>{
    const q=resolveRow(row,s);
    const done=i<s.index,count=done?q.total:s.count,map=index(q.map);
    return {id:q.id,type:'job',level:q.level,title:q.title,npc:people[q.who],npcId:q.who,
     description:q.label,map,region:places[q.map],claimed:done,reward:copy(q.reward),
     targetNpcId:q.kind==='talk'?q.target:null,monsterId:q.kind==='kill'?q.target:null,
     objectives:[{label:q.label,count,total:q.total}],status:done?'completed':count===q.total?'ready':'active'};
   });
   return previous?previous.log().concat(entries):entries;
  }
  const completed=()=>state()?.index===rows.length;
  function atMentor(){
   if(atRidge||p?.job!==job||p.map!==ROUTES[job])return false;
   const q=current();return q?.map===room&&q.target===mentor;
  }
  function atLeon(){
   if(!atRidge||p.map!==index(room))return false;
   const q=current();return q?.map===room&&q.target==='leon';
  }
  const canEnter=()=>allowsNext()&&(!previous||previous.savedComplete());
  function snapshot(){
   const q=current();if(!q)return null;
   const result=copy(q);
   const reply=q.replies?.[p.story[key]?.decision];
   if(reply)result.lines.splice(1,0,reply.slice());
   return result;
  }
  const api=Object.freeze({key,completed,canEnter,bind,record,finish,log,atMentor,atLeon,...(!previous&&job==='warrior'?{atBran:atMentor}:{}),title,
   current:snapshot,plan:()=>copy({places,people,enemies,rows:rows.map(placed)})});
  chapters.set(job,{key,completed,log,savedComplete:()=>canEnter()&&progress()?.index===rows.length,resolve:()=>unlocked()?api:previous.resolve()});
  return api;
 }
 return Object.freeze({create,active:()=>chapters.get(p?.job)?.resolve()});
})();
