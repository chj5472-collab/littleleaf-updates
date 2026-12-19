'use strict';
// Each job owns its map binding, receipts and save key. No fields unlock until bound.
window.LeafJobChapters=(()=>{
 const chapters=new Map();
 function create({job,key,title,room,mentor,places,people,enemies,rows,consume={},after,requires}){
  const previous=chapters.get(job);
  if((previous?.key)!==after)throw Error('Unexpected job chapter order: '+key);
  const atRidge=room==='ridge';
  const unlocked=()=>!previous||(p?.job===job&&p.level>=rows[0].level&&previous.completed()&&
   (!requires||p.story[after].items[requires]===1));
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
   if(!eligible()||!unlocked())return;
   const s=p.story[key]??{version:1,index:0,count:0,seen:[],items:{},receipts:{}};
   if(s.version!==1||!Number.isInteger(s.index)||s.index<0||s.index>rows.length||
      !Number.isInteger(s.count)||s.count<0||s.count>(rows[s.index]?.total||0)||
      !Array.isArray(s.seen)||!s.items||!s.receipts||rows.some((q,i)=>!!s.receipts[q.id] !== (i<s.index)))return;
   return s;
  }
  // Resolve the same clue path for objective validation, dialogue and the journal.
  function placed(row){
   const map=world?.locations?.[row?.id];
   return map&&Object.hasOwn(places,map)?{...row,map}:row;
  }
  function resolveRow(row,s){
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
   s.count++;return store(s);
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
   s.receipts[id]=copy(r);
   for(const key of r.items)s.items[key]=1;
   for(const item of consume[q.id]||[])delete s.items[item];
   s.count=0;s.seen=[];s.index++;
   p.story[key]=s;
   p.coins=(p.coins||0)+r.coins;
   if(r.potions)p.potions=(p.potions||0)+r.potions;
   if(r.xp)gainXP(r.xp);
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
  const atMentor=()=>!atRidge&&p?.job===job&&p.map===ROUTES[job]&&current()?.target===mentor;
  const atLeon=()=>atRidge&&p.map===index(room)&&current()?.target==='leon';
  function snapshot(){
   const q=current();if(!q)return null;
   const result=copy(q);
   const reply=q.replies?.[p.story[key]?.decision];
   if(reply)result.lines.splice(1,0,reply.slice());
   return result;
  }
  const api=Object.freeze({key,completed,bind,record,finish,log,atMentor,atLeon,...(!previous&&job==='warrior'?{atBran:atMentor}:{}),title,
   current:snapshot,plan:()=>copy({places,people,enemies,rows:rows.map(placed)})});
  chapters.set(job,{key,completed,log,resolve:()=>unlocked()?api:previous.resolve()});
  return api;
 }
 return Object.freeze({create,active:()=>chapters.get(p?.job)?.resolve()});
})();
