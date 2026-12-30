'use strict';
// Independent Duncan workshop. No globals for character state, quest events, saves or combat hooks.
window.LeafForge=(()=>{
 const E=window.LeafEquipment;
 const rates=[100,85,65,60,55,50,45,40,35,30],baseCost=[4,6,6];
 const limit=rates.length;
 const types={
  blade:{key:'attackFlat'},
  gloves:{key:'haste'},
  boots:{key:'walkPct'}
 };
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 // Price the target rank, never the rank already engraved on the item.
 function costText(q){
  return [q.cost.toLocaleString('ko-KR')+' 코인',q.basic&&'기본 강화석 '+q.basic+'개',q.high&&'고급 강화석 '+q.high+'개'].filter(Boolean).join(' · ');
 }
 function shortfall(q){
  const missing=[];
  for(const [label,need,have] of [['코인',q.cost,q.coins],['기본 강화석',q.basic,q.basicOwned],['고급 강화석',q.high,q.highOwned]]){
   if(!need)continue;
   if(!valid(have))return '보유 수량을 확인해 주세요.';
   if(have<need)missing.push(label+' '+(need-have)+(label==='코인'?'':'개'));
  }
  return missing.length?missing.join(' · ')+' 부족':'';
 }
 const warning=q=>q.basic?'실패해도 코인과 강화석은 소모되며 장비와 강화 단계는 유지돼요.':'실패하면 코인만 소모되고 장비와 강화 단계는 유지돼요.';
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
 function session({player,slot,current,random=Math.random,first=false,lessonUid=null,persist=null}){
  if(!valid(slot)||typeof current!=='function'||typeof random!=='function')throw TypeError('강화 연결 설정 오류');
  const gear=player.gear;
  let closed=false,pending=null,saveFailed=false;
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
  function terms(entry){
   const {row,index,part,tier,level,worn,locked}=entry;
   const jobGear=first&&index<0;
   const stat=jobGear&&window.LeafFirstJob.plan(window.LeafFirstJob.get(row.itemId)).stat;
   const type=jobGear?{key:stat.key}:types[part],coins=player.coins;
   const target=locked?0:level+1;
   const basic=Math.max(0,target-4),high=Math.max(0,target-8);
   const basicOwned=gear.forgeShards??0,highOwned=gear.forgeHighShards??0;
   const cost=target*(jobGear?window.LeafFirstJob.price(window.LeafFirstJob.get(row.itemId),row):baseCost[tier]);
   const reason=locked||(!valid(cost)||!valid(coins)||coins<cost?'funds':
    basic&&(!valid(basicOwned)||basicOwned<basic)?'basic':
    high&&(!valid(highOwned)||highOwned<high)?'high':null);
   return {uid:row.uid,itemId:row.itemId,slot,index,tier,grade:E.gradeOf(row),baseRoll:row.baseRoll,baseColor:E.intrinsic(row)?.color,baseText:E.intrinsic(row)?.text,part,level,worn,coins,cost,
    basic,high,basicOwned,highOwned,
    stat:type?.key,value:type&&level<=limit?(jobGear?window.LeafFirstJob.power(stat,level):E.intrinsic(row).value+level):null,
    chance:locked?0:rates[level],reason};
  }
  const unique=uid=>gear.inventory.filter(r=>r?.uid===uid).length===1;
  function quote(uid){
   pending=null;
   if(!active())return null;
   const item=inventory().find(x=>x.row.uid===uid);
   if(!item)return null;
   if(!unique(uid))item.locked='unknown';
   const ticket=Object.freeze(terms(item));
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
   saveFailed=false;
   if(!pending||pending.ticket!==ticket)return null;
   const {row}=pending;
   pending=null;
   if(!active())return null;
   const item=inventory().find(x=>x.row===row);
   if(!item||!unique(ticket.uid))return null;
   const next=terms(item);
   if(Object.keys(next).some(key=>ticket[key]!==next[key]))return null;
   const roll=ticket.chance===100?0:random();
   if(!Number.isFinite(roll)||roll<0||roll>=1)return null;
   const success=roll<ticket.chance/100;
   const oldLevel=row.enhance;
   player.coins-=ticket.cost;
   if(ticket.basic)gear.forgeShards-=ticket.basic;
   if(ticket.high)gear.forgeHighShards-=ticket.high;
   if(success)row.enhance=ticket.level+1;
   // Both outcomes are paid once. A failed write cannot strand an upgraded
   // weapon in memory or let a later automatic save charge for a rejected roll.
   if(persist){
    try{saveFailed=persist(ticket,success)===false}catch{saveFailed=true}
    if(saveFailed){
     player.coins=ticket.coins;
     if(ticket.basic)gear.forgeShards=ticket.basicOwned;
     if(ticket.high)gear.forgeHighShards=ticket.highOwned;
     if(oldLevel===undefined)delete row.enhance;else row.enhance=oldLevel;
     return null;
    }
   }
   return Object.freeze({uid:row.uid,itemId:row.itemId,slot,success,cost:ticket.cost,basic:ticket.basic,high:ticket.high,persisted:!!persist,
    before:ticket.level,level:ticket.level+Number(success),coins:player.coins});
  }
  function optionText(uid){
   if(!active())return '';
   const row=inventory().find(e=>e.row.uid===uid)?.row;
   return row?window.LeafOptions?.describe(row.options)?.text:'';
  }
  return Object.freeze({list,quote,optionText,projection,attempt,close(){closed=true;pending=null},
   get saveFailed(){return saveFailed},
   get coins(){return valid(player.coins)?player.coins:0}});
 }
 // Copy only data relevant to the rehearsal. No live row, options, story or wallet is shared.
 function practice(player,slot,current){
  const gear=player.gear,story=player.story;
  const copy={coins:valid(player.coins)?player.coins:0,job:player.job,
   story:story&&{id:story.id,status:story.status,count:story.count,knifeUid:story.knifeUid},
   gear:{version:1,equipped:{...gear?.equipped},forgeShards:gear?.forgeShards,forgeHighShards:gear?.forgeHighShards,inventory:gear?.version===1&&Array.isArray(gear.inventory)?
    gear.inventory.map(r=>r&&({uid:r.uid,itemId:r.itemId,baseRoll:r.baseRoll,rollVersion:r.rollVersion,enhance:r.enhance,options:r.options?.map?.(o=>({...o})),pending:r.pending})):[]}};
  return session({player:copy,slot,current:()=>current()});
 }
 return Object.freeze({session,practice,delta,limit,costText,shortfall,warning,rateAt:level=>rates[level]});
})();
