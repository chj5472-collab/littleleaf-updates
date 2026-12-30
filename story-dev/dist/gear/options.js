'use strict';
// The intrinsic rank caps each new line. Existing rolls survive reload and cancellation.
// Character rewards, save scheduling and combat invalidation stay with the story host.
window.LeafOptions=(()=>{
 const E=window.LeafEquipment;
 const ranks=Object.freeze(['없음','일반','희귀','영웅']);
 const odds=Object.freeze([70,25,5]),costs=[4,6,6];
 const typeOdds=Object.freeze({attackPct:30,walkPct:50,critChancePct:20});
 const labels={attackPct:'공격력',walkPct:'보행 속도',attackFlat:'고정 공격력',defense:'방어력'};
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const eligibleJob=id=>{const api=window.LeafFirstJob,it=api?.get(id);return !!it&&(api.enabled||api.wearable(it))};
 const supported=r=>r&&typeof r.uid==='string'&&r.uid.trim()&&(E.allIds.includes(r.itemId)||eligibleJob(r.itemId));
 const criticalTiers=[null,...[[5,20],[8,25],[10,30]].map(([chance,damage],i)=>
  Object.freeze({rank:i+1,chance,damage}))];
 function critical(list){
  if(!Array.isArray(list)||!list.length)return null;
  if(list.length>1){
   const lines=list.filter(o=>o?.critChancePct);
   return lines.length===1?critical(lines):null;
  }
  const o=list[0],n=o?.critChancePct;
  if(!Number.isInteger(n)||Object.keys(o).length!==1)return null;
  return criticalTiers[n===5?1:n===8?2:n===10?3:0];
 }
 function describe(list){
  if(Array.isArray(list)&&list.length>1){
   const parts=list.map(o=>describe([o]));
   const known=list.length<=5&&parts.every((o,i)=>o.rank>0||
    list.length>=4&&Object.keys(list[i]||{}).length===1&&[1,2,3].includes(list[i].attackFlat)||
    list.length===5&&Object.keys(list[i]||{}).length===1&&[1,2,3].includes(list[i].defense))&&
    new Set(list.map(o=>Object.keys(o)[0])).size===list.length;
   return {rank:known?Math.max(...parts.map(o=>o.rank)):-1,label:known?list.length+'줄':'기존',
    protected:true,text:parts.map(o=>o.text).join(' · ')};
  }
  const crit=critical(list);
  if(crit)return {rank:crit.rank,label:ranks[crit.rank],protected:crit.rank>1,
   text:'치명타 확률 +'+crit.chance+'%p · 치명타 데미지 +'+crit.damage+'%',critical:true};
  if(list===undefined||Array.isArray(list)&&!list.length)
   return {rank:0,label:ranks[0],text:'',protected:false};
  const lines=[];
  let rank=0;
  if(Array.isArray(list))for(const o of list){
   if(!o||typeof o!=='object')continue;
   for(const [stat,label] of Object.entries(labels)){
    const n=o[stat];
    if(!Number.isFinite(n)||n<=0)continue;
    lines.push(label+' +'+n+(['attackFlat','defense'].includes(stat)?'':'%'));
    if(list.length===1&&Object.keys(o).length===1&&!['attackFlat','defense'].includes(stat)&&valid(n)&&n<=3)rank=n;
   }
  }
  // Keep unrecognised, compound or legacy options intact.
  return {rank:rank||-1,label:ranks[rank]||'기존',text:lines.join(' · ')||'기존 옵션',
   protected:rank!==1};
 }
 function limitOf(row){
  const rank=E.intrinsic(row)?.rank??E.gradeOf(row);
  return Math.min(odds.length,rank||1);
 }
 function lineAt(key,rank){
  return {[key]:key==='critChancePct'?criticalTiers[rank].chance:rank};
 }
 // Only newly drawn lines pass through this function. Do not clamp on read.
 function capped(lines,limit){
  return lines.map(line=>{
   const key=Object.keys(line)[0],rank=key==='critChancePct'?critical([line]).rank:line[key];
   return rank>limit?lineAt(key,limit):line;
  });
 }
 function roll(random,used){
  const type=random(),chance=random();
  if(![type,chance].every(n=>Number.isFinite(n)&&n>=0&&n<1))return null;
  const amount=chance<odds[0]/100?1:chance<(odds[0]+odds[1])/100?2:3;
  const pool=['attackPct','critChancePct','walkPct'].filter(k=>!used.has(k));
  let point=type*pool.reduce((sum,k)=>sum+typeOdds[k],0);
  for(const key of pool){
   point-=typeOdds[key];
   if(point<0)return lineAt(key,amount);
  }
  return null;
 }
 function rollLines(random,count){
  const used=new Set(),lines=[];
  for(let i=0;i<count;i++){
   // The first three lines already exhaust the distinct weighted types.
   const chance=i>=3?random():null;
   if(i>=3&&(!Number.isFinite(chance)||chance<0||chance>=1))return null;
   const line=i>=3?lineAt(i===3?'attackFlat':'defense',chance<.70?1:chance<.95?2:3):roll(random,used);
   if(!line)return null;
   used.add(Object.keys(line)[0]);lines.push(line);
  }
  return lines;
 }
 // Opt-in at creation only. Neither restoring a save nor collecting a pending item calls this.
 // Conditional on a piece dropping. Basis points in gradeNames order.
 const gradeRates=Object.freeze({
  early:Object.freeze([7000,2500,500,0,0,0]),
  advanced:Object.freeze([7000,2500,450,50,0,0]),
  expedition:Object.freeze([6000,2800,900,250,50,0])
 });
 function dropRates(id){
  const item=window.LeafFirstJob?.get(id);
  const level=item?window.LeafFirstJob.plan(item).level:E.levelOf(id);
  return level<=10?gradeRates.early:level<=30?gradeRates.advanced:gradeRates.expedition;
 }
 function dropCount(n,id){
  if(!Number.isFinite(n)||n<0||n>=1)return 0;
  const weights=dropRates(id);
  let sum=0;
  for(let i=0;i<weights.length;i++)if(n<(sum+=weights[i])/10000)return i+1;
  return 0;
 }
 function acquired(row,source,random=Math.random,lines){
  if(!supported(row)||!['shop','hunt','quest','drop'].includes(source)||row.enhance!==0||
     !Array.isArray(row.options)||row.options.length)return false;
  const count=source==='drop'?lines??dropCount(random(),row.itemId):1;
  if(!Number.isInteger(count)||count<1||!dropRates(row.itemId)[count-1])return false;
  const o=rollLines(random,count);
  if(!o||row.options.length)return false;
  row.options=o;
  if(E.allIds.includes(row.itemId))E.rollBase(row,source==='drop'?dropCount(random()):0,random);
  row.options=capped(o,limitOf(row));
  return true;
 }
 function entries(player,first=false){
  const jobRows=first?window.LeafFirstJob.rows(player):[];
  const g=player?.gear;
  if(player?.job&&!first||g?.version!==1||!Array.isArray(g.inventory))return [];
  const counts=new Map();
  for(const row of g.inventory)if(row)counts.set(row.uid,(counts.get(row.uid)||0)+1);
  return jobRows.filter(row=>counts.get(row.uid)===1&&!row.pending).concat(g.inventory.filter(row=>supported(row)&&(!first||E.allIds.includes(row.itemId))&&counts.get(row.uid)===1&&!row.pending));
 }
 // The guided draw excludes the exact current line, preserving relative weights.
 function lessonRoll(random,old,limit){
  const choices=distribution(limit,old).outcomes.flatMap(o=>o.grades.filter(g=>g.rate>0)
   .map(g=>({weight:g.rate,line:lineAt(o.type,g.rank)})));
  const n=random();
  if(!Number.isFinite(n)||n<0||n>=1)return null;
  let point=n*choices.reduce((sum,c)=>sum+c.weight,0);
  for(const c of choices)if((point-=c.weight)<0)return [c.line];
  return [choices.at(-1).line];
 }
 function session({player,slot,current,random=Math.random,first=false,lessonUid=null,persist=null}){
  if(!player||!valid(slot)||typeof current!=='function'||typeof random!=='function')throw TypeError('옵션 연결 오류');
  const gear=player.gear;
  let closed=false,offer=null,choice=null,saveFailed=false;
  // A paid choice can be retried after a failed write without another roll.
  function write(phase,result){
   if(persist){
    try{saveFailed=persist(phase,result)===false}catch{saveFailed=true}
   }
   return !saveFailed;
  }
  const active=()=>!closed&&(first?window.LeafFirstJob.eligible(player):!player.job)&&gear===player.gear&&current(player,slot);
  function info(row){
   const index=E.allIds.indexOf(row.itemId),level=row.enhance??0,tier=Math.floor(index/7);
   const cost=first&&index<0?window.LeafFirstJob.price(window.LeafFirstJob.get(row.itemId),row):costs[tier],coins=player.coins,option=describe(row.options);
   const worn=first?window.LeafFirstJob.equipped(player,row):gear.equipped?.[E.slots[index%7]]===row.uid;
   const lesson=player.story?.id==='knife'&&player.story.status==='active'&&!player.story.count&&
    row.uid===player.story.knifeUid||player.story?.id==='veronTrade'&&player.story.saleIds?.includes(row.uid);
   const reason=row.uid===player.story?.forgeBladeUid&&row.uid!==lessonUid?'leon':lesson?'lesson':option.rank<0||!valid(level)?'unknown':
    !valid(coins)||coins<cost?'funds':null;
   return {uid:row.uid,itemId:row.itemId,slot,index,tier,limit:limitOf(row),grade:E.gradeOf(row),base:E.intrinsic(row),level,worn,cost,coins,reason,
    option:Object.freeze(option)};
  }
  function list(){return active()?entries(player,first).map(info):[]}
  function quote(uid){
   offer=null;
   if(!active()||choice)return null;
   const row=entries(player,first).find(r=>r.uid===uid);
   if(!row)return null;
   const ticket=Object.freeze(info(row));
   if(!ticket.reason)offer={ticket,row};
   return ticket;
  }
  function unchanged(record){
   if(!active()||!entries(player,first).includes(record.row))return false;
   const now=info(record.row),old=record.ticket;
   return ['uid','itemId','level','worn','coins','reason','limit'].every(k=>old[k]===now[k])&&
    old.option.rank===now.option.rank&&old.option.text===now.option.text;
  }
  // Spend once on drawing. Keeping the old option or closing never overwrites it.
  function draw(ticket){
   saveFailed=false;
   if(!offer||ticket!==offer.ticket)return null;
   const record=offer;offer=null;
   if(!unchanged(record))return null;
   const rolled=lessonUid===ticket.uid&&record.row.options?.length===1?lessonRoll(random,ticket.option.text,ticket.limit):rollLines(random,Math.max(1,record.row.options?.length||0));
   if(!rolled||!unchanged(record))return null;
   const next=capped(rolled,ticket.limit);
   player.coins-=ticket.cost;
   const result=Object.freeze({uid:ticket.uid,slot,cost:ticket.cost,coins:player.coins,
    before:ticket.option,after:Object.freeze(describe(next)),persisted:!!persist});
   if(!write('draw',result)){player.coins=ticket.coins;return null}
   choice={row:record.row,ticket:info(record.row),next,result};
   return result;
  }
  function resolve(result,accept){
   saveFailed=false;
   if(!choice||choice.result!==result||typeof accept!=='boolean')return false;
   const record=choice;choice=null;
   if(!unchanged(record))return false;
   if(accept){
    const row=record.row,old=row.options,owned=Object.hasOwn(row,'options');
    row.options=record.next;
    if(!write('replace',result)){
     if(owned)row.options=old;else delete row.options;
     if(!closed)choice=record;
     return false;
    }
   }
   return true;
  }
  return Object.freeze({list,quote,draw,resolve,get saveFailed(){return saveFailed},get coins(){return valid(player.coins)?player.coins:0},
   close(){closed=true;choice=offer=null}});
 }
 function practice(player,slot,current,random=Math.random){
  const rows=entries(player).map(({uid,itemId,enhance,options,baseRoll})=>({baseRoll,
   uid,itemId,enhance,options:Array.isArray(options)?options.map(o=>({...o})):options
  }));
  const copy={coins:200,gear:{version:1,inventory:rows,equipped:{...player.gear?.equipped}},
   story:{id:player.story?.id,status:player.story?.status,count:player.story?.count,knifeUid:player.story?.knifeUid}};
  return session({player:copy,slot,current:()=>current(player,slot),random});
 }
 function sample(random=Math.random){
  const player={coins:200},model=E.create({player,slot:0});
  for(const id of E.allIds)acquired(model.receive(id),E.huntIds.includes(id)?'hunt':'shop',random);
  return session({player,slot:0,current:()=>true,random});
 }
 // Protection can be lifted only for one explicit, synchronous individual sale.
 const allowed=new WeakSet();
 function protectedGear(row){
  return E.intrinsic(row)?.rank>1||describe(row?.options).protected;
 }
 function maySell(row){
  return !protectedGear(row)||allowed.delete(row);
 }
 async function confirmSale(owner,entries,player,total,count,current,perform){
  if(!entries.length||!current())return;
  const balance=player.coins;
  const signatures=entries.map(({source:r})=>JSON.stringify([r.uid,r.itemId,r.baseRoll,r.enhance,r.options]));
  const valid=()=>current()&&player.coins===balance&&entries.every(({source:r},i)=>
   player.gear.inventory.includes(r)&&signatures[i]===JSON.stringify([r.uid,r.itemId,r.baseRoll,r.enhance,r.options]));
  const ask=final=>window.LeafOptionScreen.askSale(owner,entries,balance,total,count,final);
  if(entries.some(e=>protectedGear(e.source))&&!await ask(false))return;
  if(!valid()||!await ask(true)||!valid())return;
  // No permission survives a cancelled dialog or an asynchronous boundary.
  const rows=entries.map(e=>e.source);
  for(const row of rows)allowed.add(row);
  try{return perform()}finally{for(const row of rows)allowed.delete(row)}
 }
 // Fold probability above the ceiling into the highest allowed tier.
 // The guided lesson additionally excludes the current value.
 function distribution(limit,exclude){
  const weights=odds.map((rate,i)=>i+1<limit?rate:i+1===limit?odds.slice(i).reduce((a,b)=>a+b,0):0);
  let sum=0;
  const outcomes=Object.entries(typeOdds).map(([type,chance])=>({
   type,label:type==='critChancePct'?'치명타':labels[type],
   grades:weights.map((weight,i)=>{
    const rank=i+1,line=lineAt(type,rank);
    const rate=exclude&&describe([line]).text===exclude?0:chance*weight;
    sum+=rate;
    return {rank,rate,value:type==='critChancePct'?'+'+line[type]+'%p / +'+criticalTiers[rank].damage+'%':'+'+rank+'%'};
   })
  }));
  const rates=odds.map(()=>0);
  for(const o of outcomes){
   let chance=0;
   for(const g of o.grades){
    g.rate=g.rate*100/sum;chance+=g.rate;rates[g.rank-1]+=g.rate;Object.freeze(g);
   }
   o.chance=chance;Object.freeze(o.grades);Object.freeze(o);
  }
  return {odds:Object.freeze(rates),outcomes:Object.freeze(outcomes)};
 }
 const outcomes=distribution(odds.length).outcomes;
 return Object.freeze({ranks,odds,typeOdds,outcomes,distribution,critical,describe,gradeRates,dropCount,acquired,session,practice,sample,protectedGear,maySell,confirmSale});
})();
