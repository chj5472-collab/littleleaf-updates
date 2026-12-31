'use strict';
window.LeafFirstWorkshop=(()=>{
 const api=window.LeafFirstJob,F=window.LeafForge;
 const copyKey=r=>JSON.stringify([r.itemId,r.options??[]]);
 function extras(rows){
  const seen=new Set();
  return rows.filter(r=>{
   const key=copyKey(r);
   if(seen.has(key))return true;
   seen.add(key);return false;
  });
 }
 function visit(x,random=Math.random){
  const a=p,slot=activeCharacterSlot,map=MAPS[a.map],job=a.job,second=a.secondJob;
  const late=map?.finale?.stage===0&&api.advanced(a);
  const district=map?.cityDistrict==='market',smith=district&&Story.shopAt();
  const near=()=>started&&a===p&&slot===activeCharacterSlot&&a.job===job&&a.secondJob===second&&api.eligible(a)&&a.hp>0&&
   MAPS[a.map]===map&&!menuOpen&&!window.leafLoading&&(district?
    smith?.kind==='smith'&&smith.x===x&&smith===Story.shopAt()&&window.LeafEquipment.cityDesk(smith,map,a):
    (map?.storyId==='boriyeoul'?window.LeafHarvestMaps?.atForge?.(x):(late?x===400:map?.journey?.i===0&&map.journey.job===a.job&&!map.cityDistrict&&x===330)&&
    Math.abs(a.x-x)<=(late?98:82)&&Math.abs(a.y-GROUND)<20));
  if(!near())return null;
  const live=StoryLedger.session(a,slot);
  if(!live)return null;
  let closed=false;
  const current=()=>!closed&&near()&&live.gear===a.gear;
  const config={player:a,slot,current,first:true,random};
  const forge=F.session({...config,persist:()=>save()}),options=window.LeafOptions.session({...config,persist:()=>save()});
  let offer=null;
  function salvageTerms(row){
   if(!current()||!api.rows(a).includes(row)||a.gear.inventory.filter(r=>r.uid===row.uid).length!==1)
    return {reason:'보유 장비를 다시 확인하세요.'};
   if(api.equipped(a,row))return {reason:'착용 중인 장비예요.'};
   if(a.gear.firstPresets?.some(entry=>entry?.pieces.some(r=>r?.uid===row.uid)))
    return {reason:'프리셋에 등록된 장비예요.'};
   if(window.LeafBag?.protectedItem(a,slot,row))return {reason:'즐겨찾기 또는 잠금 장비예요.'};
   const option=window.LeafOptions.describe(row.options),rank=window.LeafEquipment.gradeOf(row);
   const balance=a.gear.forgeShards??0,count=[0,1,2,4,8,16][rank];
   if(!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(balance+count)||
      !Number.isInteger(row.enhance)||row.enhance<0||row.enhance>F.limit||option.rank<0)
    return {reason:'장비 또는 강화석 정보를 확인하세요.'};
   return {uid:row.uid,itemId:row.itemId,level:row.enhance,options:JSON.stringify(row.options),
    balance,count,extra:!!api.get(row.itemId).chapter||!!row.enhance||option.protected||rank>=3};
  }
  function salvageQuote(row){
   const ticket=Object.freeze(salvageTerms(row));
   offer=ticket.reason?null:{row,ticket};
   return ticket;
  }
  let salvageSaveFailed=false,saleError='';
  function commitRemoval(remove,total){
   const sale=total===undefined,coins=a.coins;
   // The ledger closes over both arrays. Restore in place, including the
   // original row references used by workshop selections and outstanding quotes.
   const g=live.gear,rows=g.inventory.slice(),waiting=rows.filter(r=>r.pending).map(r=>[r,r.pending]);
   const known=g.collection.length,grades=g.bestGrades,previous={...grades};
   const hadGrades=Object.hasOwn(g,'bestGrades'),hadShards=Object.hasOwn(g,'forgeShards'),shards=g.forgeShards;
   if(!remove())return false;
   let saved=false;
   try{
    if(!sale)g.forgeShards=total;
    live.model.collectPending();
    saved=save()!==false;
   }catch{saved=false}
   if(!saved){
    g.inventory.length=0;
    for(const row of rows)g.inventory.push(row);
    for(const [row,flag] of waiting)row.pending=flag;
    // collectPending only appends new IDs and promotes existing records.
    g.collection.length=known;
    if(grades){
     for(const id of Object.keys(grades))if(!Object.hasOwn(previous,id))delete grades[id];
     Object.assign(grades,previous);
    }
    if(hadGrades)g.bestGrades=grades;else delete g.bestGrades;
    if(hadShards)g.forgeShards=shards;else delete g.forgeShards;
    if(sale){
     a.coins=coins;
     saleError='저장 실패 · 판매를 취소했어요. 장비와 코인은 그대로예요.';
    }else salvageSaveFailed=true;
    return false;
   }
   if(sale)api.changed(a,true);else hud();
   return true;
  }
  function salvage(ticket,confirmed=false){
   salvageSaveFailed=false;
   if(!offer||ticket!==offer.ticket)return false;
   const {row}=offer;offer=null;
   const now=salvageTerms(row);
   if(now.reason||ticket.extra&&confirmed!==true||Object.keys(ticket).some(k=>ticket[k]!==now[k]))return false;
   // Remove exactly one UID using the ledger's existing removal guards, with no coin payout.
   return commitRemoval(()=>live.model.sell(row.uid,0),ticket.balance+ticket.count);
  }
  function candidate(row){
   const t=salvageTerms(row);
   return !t.reason&&!api.get(row.itemId).chapter&&!t.level&&!window.LeafOptions.describe(row.options).protected?t:null;
  }
  let batch=null;
  function batchQuote(rows,duplicatesOnly=false){
   batch=null;
   if(!Array.isArray(rows)||!rows.length||new Set(rows).size!==rows.length)return null;
   const terms=rows.map(candidate);
   if(terms.some(t=>!t))return null;
   const count=terms.reduce((n,t)=>n+t.count,0);
   if(!Number.isSafeInteger(terms[0].balance+count))return null;
   const ticket=Object.freeze({count,extra:terms.some(t=>t.extra),size:rows.length});
   batch={ticket,duplicatesOnly,rows:rows.slice(),snapshot:JSON.stringify(terms)};
   return ticket;
  }
  function dismantle(ticket,confirmed=false){
   salvageSaveFailed=false;
   if(!batch||batch.ticket!==ticket)return false;
   const {rows,snapshot,duplicatesOnly}=batch;batch=null;
   if(!current())return false;
   if(duplicatesOnly){
    const remaining=new Set(api.rows(a).filter(r=>!rows.includes(r)&&candidate(r)).map(copyKey));
    if(rows.some(r=>!remaining.has(copyKey(r))))return false;
   }
   const now=rows.map(candidate);
   if(confirmed!==true||snapshot!==JSON.stringify(now))return false;
   return commitRemoval(()=>live.model.discardBatch(rows),now[0].balance+ticket.count);
  }
  // Use the same quote at every counter. Gear outside the market catalog
  // (such as unique rewards) retains its existing workshop-only valuation.
  const priceFor=id=>{
   const item=api.get(id);
   return item?(api.offer(id)?.sell??api.plan(item).rank*5):null;
  };
  // Keep carried gear out of the job forge, reroll and dismantling catalogs.
  const rate=shop=>shop==='workshop'?priceFor:shop==='adventurer'?StoryLedger.adventurerSale:null;
  const counter={
   price:(kind,shop,id)=>kind==='sell'&&current()?rate(shop)?.(id)??null:null,
   get saleError(){return saleError},
   batchSale(shop,ticket,uids){
    saleError='';
    const price=rate(shop);
    return !!price&&current()&&window.LeafBag.settleSale(live.model,price,shop==='workshop',ticket,uids,commitRemoval);
   }
  };
  function canSell(row){
   return current()&&api.rows(a).includes(row)&&!api.equipped(a,row)&&
    !a.gear.firstPresets?.some(entry=>entry?.pieces?.some(r=>r?.uid===row.uid))&&
    !window.LeafBag?.protectedItem(a,slot,row);
  }
  function sell(row){
   saleError='';
   if(!canSell(row))return false;
   const price=priceFor(row.itemId);
   if(!Number.isSafeInteger(a.coins)||a.coins<0||!Number.isSafeInteger(a.coins+price)||
      !commitRemoval(()=>live.model.sell(row.uid,price)))return false;
   window.LeafBuyback?.record(a,'gear',row.itemId,1,price,row);
   window.LeafGearFeedback?.trade?.('sell',price);
   return true;
  }
  return {current,counter,forge,options,canSell,sell,candidate,batchQuote,dismantle,salvageQuote,salvage,get salvageSaveFailed(){return salvageSaveFailed},close(){closed=true;forge.close();options.close()}};
 }
 function open(x,kind,name,market){
  if(Story.paused&&!market||window.LeafWindows&&document.querySelector('dialog.lfw[open]'))return false;
  if(market&&window.LeafExpeditionShop?.counter?.()?.expedition!=='smith')return false;
  const map=MAPS[p.map],city=map?.cityDistrict==='market';
  let title=market?'원정 대장간':map?.storyId==='boriyeoul'?'보리여울 대장간':'직업 장비 대장간';
  if(city){
   const desk=Story.shopAt();
   if(!started||window.leafLoading||menuOpen||!window.LeafEquipment.cityDesk(desk,map,p)||
      desk.x!==x||desk.kind!==kind||desk.name!==name)return false;
   if(kind!=='smith')return !!window.LeafGearUI?.openShop(desk);
   title=desk.name;
  }else if(kind!==undefined)return false;
  const v=visit(x);if(!v)return false;
  const customer=p,services=api.eligible(p);
  if(!market)window.LeafBuyback?.clear?.(customer);
  const el=(tag,cls,label)=>{
   const node=document.createElement(tag);node.className=cls;
   if(label)node.textContent=label;return node;
  };
  const button=(name,fn,disabled=false)=>{
   const b=el('button','',name);b.disabled=disabled;
   b.onclick=()=>{if(!b.isConnected||b.disabled)return;if(dialog.open&&v.current())fn();else leave()};return b;
  };
  function gearIcon(item,row){
   const icon=api.icon(item),E=window.LeafEquipment,rank=E.gradeOf(row);
   icon.setAttribute('data-quality',String(rank));
   icon.setAttribute('aria-label',E.gradeNames[rank-1]);
   icon.setAttribute('style','--rim:'+E.gradeColors[rank-1]);
   return icon;
  }
  const dialog=el('dialog','lfw'),wallet=el('strong','lf-stones'),list=el('div','lfw-list'),detail=el('section','');
  dialog.setAttribute('aria-label',services?title:'여행 보급품');
  let pending=null,selected=null,done=false,ownsPause=false;
  function close(){
   if(done)return;
   done=true;dialog.querySelector('.lo-confirm')?.close();
   if(!market)window.LeafBuyback?.clear?.(customer);
   v.close();dialog.close();dialog.remove();if(ownsPause){ownsPause=false;Story.paused=false;clearHeldInputs()}
  }
  const leave=market?market.close:close;
  let supplies=!services||!!market?.tools,buyback=false;
  const back=button('재구매',()=>{buyback=!buyback;draw()});
  const tab=button('보급품',()=>{supplies=!supplies;detail.scrollTop=0;draw()});
  function instructors(guild,visitors){
   list.append(el('strong','','생활 기술'));
   for(const {kind,id,who,stage,label} of visitors){
    const paid=stage==='paid',action=paid?label:'대화하기';
    const visit=button('',()=>{
     // This panel can stay open as the player moves or finishes a task.
     // Never turn a stale request for help into a report or a purchase.
     const current=guild.visitors().find(n=>n.kind===kind);
     if(!current||current.id!==id||current.stage!==stage)return draw('생활 기술 진행 상황을 다시 확인하세요.');
     leave();
     if(!guild.visit(kind)&&typeof msg==='function')msg('원정 대장간에서 다시 말을 걸어 주세요.');
    });
    visit.dataset.instructor=kind;visit.dataset.stage=stage;
    const status=el('span','',paid?'실습 완료':label),link=el('b','',action);
    visit.setAttribute('style','display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 5px;padding:4px 8px;line-height:1.25');
    status.setAttribute('style','grid-column:1;font-size:13px');
    link.setAttribute('style','grid-area:1/2/3/3;font-size:13px');
    visit.append(el('strong','',who),status,link);
    list.append(visit);
   }
  }
  function supplyList(message){
   const a=window.LeafConsumables,s=a.snapshot(),items=a.catalog();
   if(s.shop!=='road')return leave();
   const expedition=MAPS[p.map]?.finale,guild=(expedition?.stage===0||window.LeafRoads?.atSmith?.())&&window.LeafGuild;
   const visitors=expedition?.stage===0&&guild?.visit&&guild.visitors?.();
   const tip=el('p','lfw-tip','인벤토리 소비 탭에서 물약을 퀵슬롯으로 끌어 등록하세요.');
   list.scrollTop=0;
   if(!market&&!visitors?.length)list.append(el('strong','','여행 보급품'),el('p','','물약과 주문서 수량을 고르세요.'));
   if(message)list.append(el('p','lfw-result',message));
   if(visitors?.length)instructors(guild,visitors);
   else if(!market)list.append(tip);
   const cancel=()=>{
    const scroll=list.scrollTop;
    return button('취소',()=>{draw();list.scrollTop=scroll});
   };
   if(MAPS[p.map]?.storyId==='ashgate'&&p.level>=20&&window.LeafMaterials&&window.LeafLife?.recipes){
    const heal=window.LeafLife.recipes(p,2).find(r=>r.kind==='hp_potion');
    const herb=heal&&window.LeafMaterials.get(heal.cost[0][0]);
    if(herb)list.append(el('p','lfw-tip','사냥터에서 '+herb.name+'를 모아 도감의 제작 탭을 열어 보세요. '+
     herb.name+' '+heal.cost[0][1]+'개로 '+heal.name+' '+heal.amount+'개를 만들 수 있어요.'));
   }
   if(guild?.condition&&guild?.tools&&guild?.tool&&guild?.repair){
    let showTitle=true;
    for(const kind of ['mine','gather','explore']){
     const tier=guild.tool(kind),row=guild.tools(kind)[tier-1];
     if(!row)continue;
     const {left,max,cost}=guild.condition(kind),fee=cost?cost+'코인':'무료';
     const title=row.name+' · '+left+'/'+max;
     const label=left===max?'수리 완료':cost>p.coins?'코인 부족':'수리 '+fee;
     const repair=button(title,()=>{
      const balance=p.coins,back=cancel();
      list.scrollTop=0;
      list.replaceChildren(el('strong','',row.name+' 수리'),el('p','','내구도 '+left+' → '+max+' · '+fee),
       el('p','','보유 '+balance+' → '+(balance-cost)+' 코인'),
       back,button('수리 확정',()=>{
        const now=guild.condition(kind);
        if(guild.tool(kind)!==tier||left!==now.left||max!==now.max||cost!==now.cost||balance!==p.coins)return draw('도구 상태와 잔액을 다시 확인해 주세요.');
        // The old modal host pauses its own counter. Release just that pause
        // during this synchronous transaction, never a story/cutscene pause.
        let outcome;
        if(ownsPause)Story.paused=false;
        try{outcome=guild.repair(kind)}
        finally{if(ownsPause)Story.paused=true}
        if(!done)draw(outcome.reason);
       }));
     },left===max||cost>p.coins);
     if(showTitle){list.append(el('strong','','도구 수리'));showTitle=false}
     repair.dataset.repair=kind;
     repair.append(el('small','',label));
     list.append(repair);
    }
   }
   if(market)detail.append(el('h3','','여행 보급품'),el('p','lfw-tip','상점에서 물약과 귀환 주문서를 구매할 수 있어요.'),tip);
   else if(visitors?.length)list.append(tip);
   if(expedition?.stage===0&&window.LeafMaterials&&window.LeafLife?.recipes){
    const local=window.LeafLife.recipes(p,4+expedition.chapter);
    const tips=[];
    for(const kind of ['hp_potion','mp_potion']){
     const recipe=local.find(r=>r.kind===kind);
     if(recipe?.cost.length!==1)continue;
     const [raw,need]=recipe.cost[0],material=window.LeafMaterials.get(raw);
     if(material)tips.push(material.name+' '+need+'개 → '+recipe.name+' '+recipe.amount+'개');
    }
    if(tips.length){
     const recipes=market?detail:list;
     recipes.append(el('strong','','도감 · 제작'));
     for(const tip of tips)recipes.append(el('p','lfw-recipe',tip));
    }
   }
   if(market){
    detail.append(button('상점으로 돌아가기',market.back));
    return;
   }
   for(const id of s.stock){
    const it=items[id],line=el('div','lfw-line');
    const effect=it.town?it.name.replace(/ 귀환 주문서$/,'로 귀환'):a.potionEffect(it);
    const product=el('strong','lfw-product');
    product.append(window.LeafSupplyUI.icon(it),window.LeafMarket.itemName(it.name),
     el('b','',it.buy+' 코인'),el('small','',s.counts[id]+'개 보유'));
    product.append(el('span','lfw-effect',effect));
    line.append(product);
    const bulk=expedition?.stage===0&&it.group==='potion';
    const choices=bulk?el('div','lfw-amounts'):line;
    for(const n of bulk?[1,5,20,50]:[1,5]){
     const total=it.buy*n,price=n+'개 · '+total+' 코인';
     const buy=button(bulk?n+'개':price,()=>{
      const balance=p.coins,back=cancel();
      list.scrollTop=0;
      list.replaceChildren(el('strong','',it.name+' '+n+'개'),el('p','',total+' 코인에 구매할까요?'),
       el('p','lfw-result','구매 후 '+(balance-total)+' 코인'),
       back,button('구매 확정',()=>{
        if(balance!==p.coins)return draw('보유 코인이 바뀌었어요.');
        if(a.snapshot().counts[id]!==s.counts[id])return draw('보유 수량이 바뀌었어요.');
        draw(a.buy(id,n,activeCharacterSlot).message);
       }));
     },total>p.coins||s.counts[id]+n>it.maxStack);
     if(bulk){
      buy.title=price;
      buy.setAttribute('aria-label',it.name+' '+price);
     }
     choices.append(buy);
    }
    if(bulk)line.append(choices);
    detail.append(line);
   }
  }
  const chosen=new Set();
  let bulk=false,duplicatesOnly=false;
  const multi=button('일괄 분해',()=>{bulk=!bulk;duplicatesOnly=false;chosen.clear();draw()});
  function finishSalvage(ok,count){
   if(ok||!v.salvageSaveFailed)return draw(ok?'분해 완료 · 기본 강화석 +'+count:'장비 상태가 바뀌어 분해하지 않았어요.');
   draw();
   const alert=el('p','lfw-result','저장하지 못해 분해를 취소했어요. 장비와 강화석은 그대로예요.');
   alert.setAttribute('role','alert');detail.prepend(alert);detail.scrollTop=0;
  }
  function bulkPanel(rows,offset){
   const safe=rows.filter(v.candidate),groups=new Map();
   for(const r of chosen)if(!safe.includes(r))chosen.delete(r);
   for(const row of safe){
    const item=api.get(row.itemId),rank=window.LeafEquipment.gradeOf(row);
    if(!groups.has(rank))groups.set(rank,[]);
    groups.get(rank).push(row);
    const b=button((chosen.has(row)?'✓ ':'')+item.name+' · '+window.LeafEquipment.gradeNames[rank-1]+' · '+window.LeafOptions.describe(row.options).text,()=>{
     duplicatesOnly=false;if(!chosen.delete(row))chosen.add(row);draw();
    });
    b.prepend(gearIcon(item,row));b.setAttribute('aria-pressed',String(chosen.has(row)));list.append(b);
   }
   list.scrollTop=offset;
   if(!safe.length)list.append(el('p','','분해할 수 있는 장비가 없어요.'));
   const actions=el('div','lfw-actions'),selected=[...chosen],ticket=v.batchQuote(selected,duplicatesOnly);
   detail.append(el('h3','','일괄 분해 · '+chosen.size+'개 선택'),
    el('small','','보스 고유·착용·강화·잠금·즐겨찾기·프리셋·보호 옵션 장비는 제외합니다.'),actions);
   const copies=extras(safe);
   actions.append(button('중복만 선택 · '+copies.length+'개',()=>{
    chosen.clear();duplicatesOnly=true;
    for(const r of copies)chosen.add(r);
    draw();
   },!copies.length));
   detail.append(el('small','','중복만 선택하면 분해 가능한 장비 중 이름과 옵션이 같은 장비를 한 개씩 남겨요.'));
   for(const [rank,group] of [...groups].sort(([a],[b])=>a-b)){
    const all=group.every(r=>chosen.has(r));
    actions.append(button(window.LeafEquipment.gradeNames[rank-1]+' '+group.length+'개 '+(all?'해제':'선택'),()=>{
     duplicatesOnly=false;for(const r of group)if(all)chosen.delete(r);else chosen.add(r);
     draw();
    }));
   }
   actions.append(button('선택 초기화',()=>{duplicatesOnly=false;chosen.clear();draw()},!ticket),
    button('분해 검토 · 기본 강화석 +'+(ticket?.count||0),()=>{
     detail.replaceChildren(el('h3','',(duplicatesOnly?'중복 장비 · ':'')+ticket.size+'개 분해 · 기본 강화석 +'+ticket.count),
      el('p','lfw-result',(ticket.extra?'영웅 이상 장비 포함 · ':'')+'장비와 옵션이 사라지며 되돌릴 수 없어요.'),
      button('취소',()=>draw()),button('일괄 분해 확정',()=>{
       const ok=v.dismantle(ticket,true);chosen.clear();bulk=false;
       finishSalvage(ok,ticket.count);
      }));
     for(const r of selected)detail.append(el('p','',api.get(r.itemId).name+' · '+window.LeafOptions.describe(r.options).text));
     detail.scrollTop=0;
    },!ticket));
  }
  function finishForge(result){
   if(!result)return draw(v.forge.saveFailed?'저장하지 못해 비용과 강화 단계를 되돌렸어요.':'장비와 보유 수량을 다시 확인하세요.');
   api.changed(p,result.persisted);
   const max=result.success&&result.level===F.limit;
   const outcome=result.success?(max?'✦ 최대 강화 달성':'강화 성공')+' · +'+result.before+' → +'+result.level:'강화 실패 · +'+result.level+' 유지';
   draw();
   const line=el('div','lfw-outcome',outcome);
   line.setAttribute('role','status');
   line.setAttribute('style','padding:6px;margin-bottom:8px;border:1px solid currentColor;border-radius:6px;background:#081a20;color:'+(max?'#ffda76':result.success?'#87fbd1':'#ffab91'));
   const cost=el('small','',F.costText(result)+' 사용');
   cost.setAttribute('style','display:block;color:#e2e9ea');
   line.append(cost);detail.prepend(line);detail.scrollTop=0;
   window.LeafGearFeedback?.forge?.(detail,result);
  }
  function draw(message=''){
   if(trade)trade.disabled=!!pending||bulk;
   back.disabled=!!pending||bulk;back.textContent=buyback?'돌아가기':'재구매';
   multi.disabled=!!pending||supplies||buyback;multi.textContent=bulk?'개별 관리':'일괄 분해';
   tab.disabled=!!pending||bulk||buyback;tab.textContent=supplies?'장비 관리':'보급품';
   wallet.replaceChildren(el('span','',p.coins+' 코인'));
   if(services)wallet.append(el('span','lf-basic','기본 강화석 '+(p.gear.forgeShards??0)+'개'),el('span','lf-high','고급 강화석 '+(p.gear.forgeHighShards??0)+'개'));
   const owned=api.rows(p),offset=list.scrollTop,supplyOffset=detail.scrollTop;
   const rows=window.LeafBag?.workshopOrder?.(p,activeCharacterSlot,owned)??owned;
   if(!rows.includes(selected))selected=rows[0];
   list.replaceChildren();detail.replaceChildren();
   if(buyback){
    detail.textContent='분해한 장비는 재구매할 수 없어요.';
    return window.LeafBuyback.draw(list,()=>buyback&&v.current(),draw,message);
   }
   if(supplies){supplyList(message);detail.scrollTop=supplyOffset;return}
   if(bulk)return bulkPanel(rows,offset);
   const stored=window.LeafEquipment.bagUsage(p).stored;
   if(!pending){
    const saleFor=shop=>window.LeafBag?.sellButton?.({player:p,slot:activeCharacterSlot,shop,host:v.counter,
     current:()=>dialog.open&&v.current()&&!pending&&!bulk&&!supplies&&!buyback,first:shop==='workshop',done:draw,
     btn:(label,fn,cls)=>{const b=button(label,fn);b.className=cls;return b}});
    if(stored){
     const carried=saleFor('adventurer')||button('모험가 장비 · 판매 가능 0개',()=>{},true);
     carried.classList.add('lfw-adventurer');
     list.append(el('small','','모험가 장비 '+stored+'개 보관 중'),carried);
    }
    const sale=saleFor('workshop');
    if(sale){
     if(stored)sale.textContent='직업 장비 일괄 판매';
     list.append(sale);
    }
   }
   for(const [index,row] of rows.entries()){
    const item=api.get(row.itemId),b=button((index+1)+'번 · '+(api.equipped(p,row)?'✓ ':'')+item.name+' +'+row.enhance,()=>{selected=row;draw()},!!pending);
    b.prepend(gearIcon(item,row));b.setAttribute('aria-pressed',String(selected===row));list.append(b);
   }
   list.scrollTop=offset;
   if(!selected){
    if(message)detail.append(el('p','lfw-result',message));
    if(stored)detail.append(el('h3','','아직 직업 장비가 없어요.'),
     el('p','lfw-tip','모험가 장비는 별도 보관되어 가방 칸을 차지하지 않아요. 왼쪽에서 판매할 장비와 가격을 확인할 수 있어요.'),
     el('small','','착용·강화·잠금·즐겨찾기·프리셋·퀘스트 장비와 희귀 이상 장비·옵션은 판매 목록에서 제외해요.'));
    else if(!message)detail.append(el('p','','사냥터에서 장비를 주워 오세요.'));
    return;
   }
   const r=selected,item=api.get(r.itemId),d=api.detail(p,r),plan=api.plan(item);
   const summary=el('div','lfw-summary');
   summary.append(gearIcon(item,r),el('h3','',(rows.indexOf(r)+1)+'번 · '+d.title),el('small','',d.tag));
   detail.append(summary,el('p','',d.detail));
   if(item.chapter)detail.append(el('p','lfw-result',item.skill+' · '+item.description+' (옵션 재설정 시 유지)'));
   const actions=el('div','lfw-actions');
   const identity=()=>({name:d.title,tag:d.tag,icon:api.icon(item)});
   const valid=()=>!done&&dialog.open&&v.current()&&selected===r&&actions.isConnected;
   if(pending){
    const result=pending;
    detail.append(window.LeafOptionScreen.comparison(result.before,result.after,'draw'));
    for(const accept of [false,true])actions.append(button(accept?'새 옵션 적용':'기존 유지',async()=>{
     if(accept&&result.before.protected&&!await window.LeafOptionScreen.ask(dialog,identity(),null,result))return;
     if(!valid()||pending!==result)return;
     const ok=v.options.resolve(result,accept);
     if(!ok&&v.options.saveFailed)return draw('저장 실패 · 추가 비용 없이 다시 적용할 수 있어요.');
     pending=null;
     if(ok&&accept)api.changed(p,result.persisted);
     if(ok)window.LeafGearFeedback?.option?.(accept?'apply':'keep',accept?result.after.rank:result.before.rank);
     draw(ok?(accept?'새 옵션 적용 완료':'기존 옵션 유지'):'장비가 변경되었습니다.');
    }));
   }else{
    const quote=v.forge.quote(r.uid),option=v.options.quote(r.uid);
    const price=v.counter.price('sell','workshop',r.itemId),scrap=v.salvageQuote(r);
    function confirm(label,fn){
     actions.replaceChildren(button('취소',()=>draw()),button(label,fn));
    }
    if(quote.chance){
     const next=api.power(plan.stat,quote.level+1);
     detail.append(el('p','lfw-next','+'+quote.level+' → +'+(quote.level+1)+' · '+plan.stat.label+' '+quote.value+' → '+next+plan.stat.unit));
     if(quote.basic)detail.append(el('p','lfw-cost',F.costText(quote)));
     if(quote.chance<100)detail.append(el('small','',F.warning(quote)));
     if(quote.reason)detail.append(el('p','lfw-result',F.shortfall(quote)));
    }
    const upgrade=quote.reason==='max'?'최대 강화 +'+F.limit:quote.chance?'강화 · +'+(quote.level+1)+' · 성공 확률 '+quote.chance+'%'+(quote.basic?'':' · '+F.costText(quote)):'강화 불가';
    actions.append(button(upgrade,()=>{
     // Present this roll by itself. The last result and option odds must never
     // look like the terms for the new attempt, even on a 960x540 display.
     const next=api.power(plan.stat,quote.level+1),unit=plan.stat.unit;
     const amounts=el('div','lfw-payment');
     const line=(what,have,need)=>amounts.append(el('span','',what),el('strong','',have.toLocaleString('ko-KR')+' → '+(have-need).toLocaleString('ko-KR')));
     line(quote.cost+' 코인',quote.coins,quote.cost);
     if(quote.basic)line('기본 강화석 '+quote.basic+'개',quote.basicOwned,quote.basic);
     if(quote.high)line('고급 강화석 '+quote.high+'개',quote.highOwned,quote.high);
     actions.className='lfw-actions lfw-verify';
     actions.replaceChildren(el('strong','','+'+quote.level+' → +'+(quote.level+1)+' 강화 · 성공 확률 '+quote.chance+'%'),
      el('span','',plan.stat.label+' +'+quote.value+unit+' → +'+next+unit),amounts,
      el('small','lfw-result',quote.chance===100?'첫 강화는 반드시 성공해요.':F.warning(quote)),
      button('취소',()=>draw()),button('강화 확정',()=>finishForge(v.forge.attempt(quote))));
     detail.replaceChildren(summary,actions);detail.scrollTop=0;
    },!!quote.reason),button('옵션 재설정 · '+option.cost+' 코인',async()=>{
     if(!await window.LeafOptionScreen.ask(dialog,identity(),option)||!valid()||pending)return;
     pending=v.options.draw(option);
     if(pending){api.changed(p,pending.persisted);window.LeafGearFeedback?.option?.('draw',pending.after.rank)}
     draw(v.options.saveFailed?'저장 실패 · 코인을 돌려드렸어요.':'');
    },!!option.reason),button('판매 · '+price+' 코인',()=>{
     const sell=()=>draw(v.sell(r)?'':v.counter.saleError||'판매할 수 없습니다.');
     if(!window.LeafOptions.describe(r.options).protected)return confirm('이 장비 판매 확정',sell);
     const entry={source:r,name:d.title,quoted:price,art:()=>api.icon(item)};
     window.LeafOptions.confirmSale(dialog,[entry],p,price,1,valid,sell);
    },!v.canSell(r)));
    const breakButton=button(scrap.reason?'분해 불가 · '+scrap.reason:'분해 · 기본 강화석 +'+scrap.count,()=>{
     const warn=el('p','lfw-result',d.title+' 1개를 분해하면 장비와 옵션이 사라집니다. 되돌릴 수 없어요.');
     detail.append(warn);warn.scrollIntoView?.({block:'nearest'});
     const finish=()=>finishSalvage(v.salvage(scrap,true),scrap.count);
     if(scrap.extra)confirm('분해 주의사항 확인',()=>{
      warn.textContent='보스 고유·고등급·강화·보호 옵션 중 하나에 해당해요. '+d.title+'을 정말 분해할까요?';
      confirm('최종 분해 · 기본 강화석 +'+scrap.count,finish);
     });
     else confirm('분해 확정 · 기본 강화석 +'+scrap.count,finish);
    },!!scrap.reason);
    breakButton.className='lfw-salvage';actions.append(breakButton);
    const policy=window.LeafOptions, rates=policy.distribution(option.limit).odds;
    actions.append(el('small','lfw-odds','옵션 재설정 확률 · '+rates.flatMap((rate,i)=>rate?[policy.ranks[i+1]+' '+rate+'%']:[]).join(' · ')+
     '\n공격력 30% · 보행 속도 50% · 치명타 20%'));
   }
   detail.append(actions);
   if(message){
    const result=el('p','lfw-result',message);
    result.setAttribute('role',message.startsWith('저장 실패')?'alert':'status');
    detail.prepend(result);detail.scrollTop=0;
   }
  }
  const head=el('header','');
  const trade=market?button('상점',market.back):null;
  head.append(el('strong','',services?title:'여행 보급품'),wallet,...(services?(city?[multi,back]:market?[multi,tab,trade]:[multi,tab,back]):[]),button('닫기',leave));
  dialog.append(head,list,detail);dialog.oncancel=e=>{e.preventDefault();leave()};
  dialog.onkeydown=e=>{if(!window.LeafWindows)e.stopPropagation()};
  try{
   if(market){
    market.root.replaceChildren(dialog);dialog.open=true;
    draw();return {close};
   }
   document.body.append(dialog);
   if(window.LeafWindows)window.LeafWindows.show(dialog,close,v.current);
   else{ownsPause=true;Story.paused=true;clearHeldInputs();dialog.showModal()}
   draw();return true;
  }catch(e){close();throw e}
 }
 return Object.freeze({open,visit});
})();
