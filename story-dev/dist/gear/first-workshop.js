'use strict';
window.LeafFirstWorkshop=(()=>{
 const api=window.LeafFirstJob;
 function visit(x,random=Math.random){
  const a=p,slot=activeCharacterSlot,map=MAPS[a.map];
  const near=()=>started&&a===p&&slot===activeCharacterSlot&&api.eligible(a)&&a.hp>0&&
   MAPS[a.map]===map&&map.journey?.i===0&&map.journey.job===a.job&&x===330&&
   Math.abs(a.x-x)<=82&&Math.abs(a.y-GROUND)<20&&!menuOpen&&!window.leafLoading;
  if(!near())return null;
  const live=StoryLedger.session(a,slot);
  if(!live)return null;
  let closed=false;
  const current=()=>!closed&&near()&&live.gear===a.gear;
  const config={player:a,slot,current,first:true,random};
  const forge=window.LeafForge.session(config),options=window.LeafOptions.session(config);
  function sell(row){
   if(!current()||!api.rows(a).includes(row)||api.equipped(a,row)||window.LeafBag?.protectedItem(a,slot,row))return false;
   const price=api.plan(api.get(row.itemId)).rank*5;
   if(!Number.isSafeInteger(a.coins)||a.coins<0||!Number.isSafeInteger(a.coins+price)||!live.model.sell(row.uid,price))return false;
   live.model.collectPending();api.changed(a);return true;
  }
  return {current,forge,options,sell,close(){closed=true;forge.close();options.close()}};
 }
 function open(x){
  if(Story.paused)return;
  const v=visit(x);if(!v)return;
  const el=(tag,cls,label)=>{
   const node=document.createElement(tag);node.className=cls;
   if(label)node.textContent=label;return node;
  };
  const button=(name,fn,disabled=false)=>{
   const b=el('button','',name);b.disabled=disabled;
   b.onclick=()=>{if(!b.isConnected||b.disabled)return;if(dialog.open&&v.current())fn();else close()};return b;
  };
  const dialog=el('dialog','lfw'),wallet=el('strong',''),list=el('div','lfw-list'),detail=el('section','');
  dialog.setAttribute('aria-label','직업 장비 대장간');
  let pending=null,selected=null,done=false;
  function close(){
   if(done)return;
   done=true;v.close();dialog.close();dialog.remove();Story.paused=false;clearHeldInputs();
  }
  let supplies=false;
  const tab=button('보급품',()=>{supplies=!supplies;draw()});
  function supplyList(message){
   const a=window.LeafConsumables,s=a.snapshot(),items=a.catalog();
   if(s.shop!=='road')return close();
   list.append(el('strong','','여행 보급품'),el('p','','구매할 수량을 선택하세요.'),el('p','lfw-result',message));
   for(const id of s.stock){
    const it=items[id],line=el('div','lfw-line');
    line.append(el('strong','',it.name+' · '+s.counts[id]+'개 보유'));
    for(const n of [1,5])line.append(button(n+'개 · '+it.buy*n+' 코인',()=>{
     const total=it.buy*n,balance=p.coins;
     list.replaceChildren(el('strong','',it.name+' '+n+'개'),el('p','',total+' 코인에 구매할까요?'),
      el('p','lfw-result','구매 후 '+(balance-total)+' 코인'),
      button('취소',()=>draw()),button('구매 확정',()=>{
       if(balance!==p.coins)return draw('보유 코인이 바뀌었어요.');
       draw(a.buy(id,n,activeCharacterSlot).message);
      }));
    },it.buy*n>p.coins||s.counts[id]+n>it.maxStack));
    detail.append(line);
   }
  }
  function draw(message=''){
   tab.disabled=!!pending;tab.textContent=supplies?'장비 관리':'보급품';
   wallet.textContent=p.coins+' 코인';
   const rows=api.rows(p),offset=list.scrollTop;
   if(!rows.includes(selected))selected=rows[0];
   list.replaceChildren();detail.replaceChildren();
   if(supplies)return supplyList(message);
   for(const row of rows){
    const item=api.get(row.itemId),b=button((api.equipped(p,row)?'✓ ':'')+item.name+' +'+row.enhance,()=>{selected=row;draw()},!!pending);
    b.prepend(api.icon(item));b.setAttribute('aria-pressed',String(selected===row));list.append(b);
   }
   list.scrollTop=offset;
   if(!selected){detail.append(el('p','',message||'사냥터에서 장비를 주워 오세요.'));return}
   const r=selected,item=api.get(r.itemId),d=api.detail(p,r),plan=api.plan(item);
   detail.append(api.icon(item),el('h3','',d.title),el('p','',d.tag),el('p','',d.detail));
   const actions=el('div','lfw-actions');
   if(pending){
    const result=pending;
    detail.append(el('p','lfw-result','새 옵션 · '+result.after.text));
    for(const accept of [false,true])actions.append(button(accept?'새 옵션 적용':'기존 유지',()=>{
     const ok=v.options.resolve(result,accept);pending=null;
     if(ok&&accept)api.changed(p);
     draw(ok?(accept?'새 옵션 적용 완료':'기존 옵션 유지'):'장비가 변경되었습니다.');
    }));
   }else{
    const quote=v.forge.quote(r.uid),option=v.options.quote(r.uid);
    const price=plan.rank*5;
    function confirm(label,fn){
     actions.replaceChildren(button('취소',()=>draw()),button(label,fn));
    }
    const upgrade=quote.reason==='max'?'최대 강화': '강화 · '+quote.cost+' 코인 · '+quote.chance+'%';
    actions.append(button(upgrade,()=>confirm('강화 확정',()=>{
     const result=v.forge.attempt(quote);
     if(result)api.changed(p);
     draw(!result?'장비를 다시 확인하세요.':result.success?'강화 성공 · +'+result.level:'강화 실패 · 단계 유지');
    }),!!quote.reason),button('옵션 재설정 · '+option.cost+' 코인',()=>confirm(option.cost+' 코인 사용',()=>{
     pending=v.options.draw(option);
     if(pending)api.changed(p);
     draw();
    }),!!option.reason),button('판매 · '+price+' 코인',()=>confirm('이 장비 판매 확정',()=>draw(v.sell(r)?'판매 완료':'판매할 수 없습니다.')),api.equipped(p,r)));
    detail.append(el('small','','공격력 30% · 보행 속도 50% · 치명타 20%\n일반 70% · 희귀 25% · 영웅 5%'));
   }
   detail.append(actions,el('p','lfw-result',message));
  }
  const head=el('header','');
  head.append(el('strong','','직업 장비 대장간'),wallet,tab,button('닫기',close));
  dialog.append(head,list,detail);dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onkeydown=e=>e.stopPropagation();
  Story.paused=true;clearHeldInputs();
  try{document.body.append(dialog);dialog.showModal();draw()}catch(e){close();throw e}
 }
 return Object.freeze({open,visit});
})();
