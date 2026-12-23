'use strict';
// Independent Duncan workshop. No globals for character state, quest events, saves or combat hooks.
window.LeafForge=(()=>{
 const E=window.LeafEquipment;
 const rates=[100,85,65],costs=[[4,8,12],[6,12,18],[6,12,18]];
 const limit=rates.length;
 const types={
  blade:{key:'attackFlat'},
  gloves:{key:'haste'},
  boots:{key:'walkPct'}
 };
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const protectedKnife=(player,row)=>player.story?.id==='knife'&&player.story.status==='active'&&
  !player.story.count&&player.story.knifeUid===row.uid;
 function entries(player,carried=false){
  const gear=player?.gear;
  if(player?.job&&!carried||gear?.version!==1||!Array.isArray(gear.inventory))return [];
  const counts=new Map();
  for(const row of gear.inventory)if(row)counts.set(row.uid,(counts.get(row.uid)||0)+1);
  const result=[];
  for(const row of gear.inventory){
   if(!row||typeof row.uid!=='string'||!row.uid.trim()||counts.get(row.uid)!==1||row.pending)continue;
   const index=E.allIds.indexOf(row.itemId),level=row.enhance===undefined?0:row.enhance;
   if(index<0||!valid(level))continue;
   const part=E.slots[index%7],tier=Math.floor(index/7);
   const type=types[part],worn=carried?window.LeafFirstJob.equipped(player,row):gear.equipped?.[part]===row.uid;
   const locked=!type?'cosmetic':protectedKnife(player,row)?'lesson':level>limit?'unknown':level===limit?'max':null;
   result.push({row,index,part,tier,grade:E.gradeOf(row),level,worn,locked});
  }
  return result;
 }
 // Only the enhancement increment. ① can include this once before equipment caps and collection.
 function delta(player){
  const add={attackFlat:0,attackPct:0,walkPct:0,haste:0};
  for(const {part,worn,level} of entries(player)){
   if(worn&&types[part]&&level<=limit)add[types[part].key]+=level;
  }
  return add;
 }
 // The counter uses the active character. The F8 lab passes a detached copy.
 function session({player,slot,current,random=Math.random,first=false,lessonUid=null}){
  if(!valid(slot)||typeof current!=='function'||typeof random!=='function')throw TypeError('강화 연결 설정 오류');
  const gear=player.gear;
  let closed=false,pending=null;
  function inventory(){
   if(!first)return entries(player).map(e=>{
    if(e.row.uid===player.story?.forgeBladeUid&&(lessonUid!==e.row.uid||e.level>0))e.locked='leon';
    return e;
   });
   const api=window.LeafFirstJob;
   const jobRows=api.rows(player).map(row=>{
    const item=api.get(row.itemId),level=row.enhance;
    return {row,index:-1,tier:2,part:item.slot,level,worn:api.equipped(player,row),
     locked:!valid(level)||level>limit?'unknown':level===limit?'max':null};
   });
   return jobRows.concat(entries(player,true));
  }
  const active=()=>!closed&&(first?window.LeafFirstJob.eligible(player):!player.job)&&player.gear===gear&&gear?.version===1&&current(player,slot);
  function list(){
   if(!active())return [];
   return inventory().map(({row,...item})=>({...item,uid:row.uid,itemId:row.itemId}));
  }
  function terms(entry,shards=false){
   const {row,index,part,tier,level,worn,locked}=entry;
   const jobGear=first&&index<0;
   const stat=jobGear&&window.LeafFirstJob.plan(window.LeafFirstJob.get(row.itemId)).stat;
   const type=jobGear?{key:stat.key}:types[part],coins=player.coins;
   const material=jobGear&&shards===true;
   const balance=gear.forgeShards??0;
   const required=jobGear&&!locked?window.LeafFirstJob.plan(window.LeafFirstJob.get(row.itemId)).rank*(level+1):0;
   const cost=locked||material?0:jobGear?window.LeafFirstJob.price(window.LeafFirstJob.get(row.itemId))*(level+1):costs[tier][level];
   return {uid:row.uid,itemId:row.itemId,slot,index,tier,grade:E.gradeOf(row),baseRoll:row.baseRoll,baseColor:E.intrinsic(row)?.color,baseText:E.intrinsic(row)?.text,part,level,worn,coins,cost,
    ...(jobGear?{material,required,...(material?{balance}:{})}:{}),
    stat:type?.key,value:type&&level<=limit?(jobGear?window.LeafFirstJob.power(stat,level):E.intrinsic(row).value+level):null,
    chance:locked?0:rates[level],reason:locked||(material&&(!valid(balance)||balance<required)?'shards':null)||(!valid(coins)||coins<cost?'funds':null)};
  }
  function quote(uid,shards=false){
   pending=null;
   if(!active())return null;
   const item=inventory().find(x=>x.row.uid===uid);
   if(!item)return null;
   const ticket=Object.freeze(terms(item,shards));
   if(!ticket.reason)pending={ticket,row:item.row};
   return ticket;
  }
  // Only inspect a detached loadout. The real quote stays valid and no roll is drawn.
  function projection(ticket){
   if(first||!active()||!ticket||ticket.slot!==slot||typeof StoryLedger==='undefined')return null;
   const e=entries(player).find(x=>x.row.uid===ticket.uid);
   if(!e||e.locked||e.level!==ticket.level||e.row.itemId!==ticket.itemId)return null;
   const inspect=level=>StoryLedger.inspect({gear:{...gear,
    equipped:{...gear.equipped,[e.part]:e.row.uid},
    inventory:gear.inventory.map(r=>r===e.row?{...r,enhance:level}:r)}},slot);
   const key=types[e.part].key,before=inspect(e.level),after=inspect(e.level+1);
   return before&&after?key==='haste'?{before:ticket.value,after:ticket.value+1}:{before:before[key],after:after[key]}:null;
  }
  function attempt(ticket){
   if(!pending||pending.ticket!==ticket)return null;
   const {row}=pending;
   pending=null;
   if(!active())return null;
   const item=inventory().find(x=>x.row===row);
   if(!item)return null;
   const next=terms(item,ticket.material);
   if(Object.keys(next).some(key=>ticket[key]!==next[key]))return null;
   const roll=ticket.chance===100?0:random();
   if(!Number.isFinite(roll)||roll<0||roll>=1)return null;
   const success=roll<ticket.chance/100;
   if(ticket.material)gear.forgeShards-=ticket.required;
   else player.coins-=ticket.cost;
   if(success)row.enhance=ticket.level+1;
   return Object.freeze({uid:row.uid,itemId:row.itemId,slot,success,cost:ticket.cost,
    before:ticket.level,level:ticket.level+Number(success),coins:player.coins});
  }
  function optionText(uid){
   if(!active())return '';
   const row=inventory().find(e=>e.row.uid===uid)?.row;
   return row?window.LeafOptions?.describe(row.options)?.text:'';
  }
  return Object.freeze({list,quote,optionText,projection,attempt,close(){closed=true;pending=null},
   get coins(){return valid(player.coins)?player.coins:0}});
 }
 // Copy only data relevant to the rehearsal. No live row, options, story or wallet is shared.
 function practice(player,slot,current){
  const gear=player.gear,story=player.story;
  const copy={coins:valid(player.coins)?player.coins:0,job:player.job,
   story:story&&{id:story.id,status:story.status,count:story.count,knifeUid:story.knifeUid},
   gear:{version:1,equipped:{...gear?.equipped},inventory:gear?.version===1&&Array.isArray(gear.inventory)?
    gear.inventory.map(r=>r&&({uid:r.uid,itemId:r.itemId,baseRoll:r.baseRoll,rollVersion:r.rollVersion,enhance:r.enhance,options:r.options?.map?.(o=>({...o})),pending:r.pending})):[]}};
  return session({player:copy,slot,current:()=>current()});
 }
 return Object.freeze({session,practice,delta,limit,rateAt:level=>rates[level]});
})();
