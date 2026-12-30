'use strict';
window.LeafForgeScreen=(()=>{
 const F=window.LeafForge,E=window.LeafEquipment,parts=window.PrologueParts;
 const items=[...parts.slots,...parts.campSlots,...parts.huntSlots],grades=window.LeafEquipment.gradeNames;
 const labels={attackFlat:'공격력',haste:'공격속도',attackPct:'공격력',walkPct:'보행 속도'};
 const errors={leon:'레온에게 돌아가 먼저 대화해 주세요.',cosmetic:'고유 옵션이 적용되는 강화 불가 부위예요.',lesson:'던컨의 단검 수업을 먼저 마쳐 주세요.',
  max:'최고 단계에 도달했어요.',unknown:'지원하지 않는 강화 단계예요.'};
 function el(tag,cls,text){
  const node=document.createElement(tag);node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
 }
 function button(cls,title,action){
  const b=el('button',cls,title);b.type='button';b.onclick=action;return b;
 }
 function icon(index){
  const hunt=index>=14,tile=hunt?index-14:index;
  const sprite=el('i',hunt?'lf-icon lf-hunt':'lf-icon');
  sprite.setAttribute('aria-hidden','true');
  sprite.style.backgroundPosition=(hunt?(tile%4)*100/3:(tile%7)*100/6)+'% '+(hunt?Math.floor(tile/4)*100:Math.floor(tile/7)*50)+'%';
  if(!hunt){
   sprite.style.webkitMaskPosition=sprite.style.backgroundPosition;
   sprite.style.maskPosition=sprite.style.backgroundPosition;
  }
  return sprite;
 }
 // One panel is shared by the counter and the separate, reproducible F8 inventory.
 function tutorial(root,active,id){
  const shop=root.closest?.('.ll-shop');
  let guide=null,step=null,frameId=0;
  function position(){
   frameId=0;
   if(!guide||!step||!active())return;
   const {overlay,caption,hand}=guide,r=step.getBoundingClientRect();
   overlay.hidden=!r.width||r.bottom<0||r.top>innerHeight;
   if(overlay.hidden)return;
   const origin=overlay.getBoundingClientRect();
   const x=r.left+r.width/2,above=r.bottom+100>innerHeight;
   const y=above?r.top-54:r.bottom+2;
   hand.classList.toggle('rg-up',above);
   hand.style.left=(x-16-origin.left)+'px';hand.style.top=(y-origin.top)+'px';
   caption.style.left=(Math.max(6,Math.min(innerWidth-caption.offsetWidth-6,x-caption.offsetWidth/2))-origin.left)+'px';
   caption.style.top=((above?y-caption.offsetHeight:y+51)-origin.top)+'px';
  }
  function follow(){
   if(step&&!frameId)frameId=requestAnimationFrame(position);
  }
  function point(node,label,prompt=null){
   if(!node||!window.LeafTutorialHand)return;
   if(!guide){
    guide=window.LeafTutorialHand(id);
    window.addEventListener('resize',follow);
    window.addEventListener('scroll',follow,true);
   }
   step=node;guide.caption.textContent=label;
   (prompt||shop||document.body).append(guide.overlay);
   node.scrollIntoView({block:'nearest',inline:'nearest'});
   follow();
  }
  return {point,close(){
   if(guide){
    window.removeEventListener('resize',follow);
    window.removeEventListener('scroll',follow,true);
    if(frameId)cancelAnimationFrame(frameId);
    guide.overlay.remove();
   }
  }};
 }
 function mount(root,{start,current,tips,jobItem=null,lab=false,capacity=0,settled=null,counterName='',lessonUid=null,optionLesson=null}){
  const product=r=>jobItem&&r.index<0?jobItem(r):items[r.index];
  const art=r=>jobItem&&r.index<0?jobItem(r).icon():icon(r.index);
  // Only the connected counter can charge the active character.
  const connected=typeof settled==='function'&&!lab;
  let session=start(),tier=0,uid=null,ticket=null,busy=false,timer=null,closed=false,targetsOnly=false;
  const chosenByTier=[];
  const active=()=>!closed&&current();
  const box=el('section','lf-forge'),rack=el('section','lf-rack'),desk=el('section','lf-desk');
  const bar=el('div','lf-bar'),balance=el('strong','lf-balance');
  const reset=button('lf-reset','연습 초기화',()=>{
   if(!active()||busy)return;
   session.close();session=start();chosenByTier.length=0;uid=null;render();
  });
  bar.append(el('strong','lf-label',lab?'연습 장비':'보유 장비'),balance);
  const stones=el('div','lf-stones');
  const tabs=el('div','lf-tabs');
  if(lab)['1세트','2세트','3세트'].forEach((label,i)=>tabs.append(button('lf-tab',label,()=>{
   if(!active()||busy)return;
   chosenByTier[tier]=uid;tier=i;uid=chosenByTier[tier];render();
  })));
  const grid=el('div','lf-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','강화 대상 선택');
  rack.append(bar,stones);
  const targetCount=el('span','lf-target-count');
  const filter=button('lf-filter','강화 대상만',()=>{
   if(!active()||busy)return;
   targetsOnly=!targetsOnly;render();
  });
  filter.setAttribute('aria-pressed','false');
  if(connected){
   const filterBar=el('div','lf-filter-bar');
   filterBar.append(filter,targetCount);rack.append(filterBar);
  }
  if(lab)rack.append(tabs);
  rack.append(grid,el('p','lf-help',(jobItem?'전직 장비와 모험가 무기·장갑·신발':'무기 · 장갑 · 신발')+'은 +'+F.limit+'까지 강화할 수 있어요. +5부터 기본 강화석, +9부터 고급 강화석도 필요해요.'));
  if(!connected)rack.append(reset);
  const title=el('strong','lf-name'),tag=el('span','lf-tag'),top=el('div','lf-top');
  top.append(title,tag);
  tips?.bind(top,active,()=>ticket);
  const stage=el('div','lf-stage'),center=el('span','lf-center'),sparks=el('span','lf-sparks');
  tips?.bind(center,active,()=>ticket);
  const seal=el('span','lf-seal');
  seal.setAttribute('aria-hidden','true');
  stage.append(window.LeafForgeArt.hearth(),center,window.LeafForgeArt.hammer(),sparks,seal);
  const steps=el('div','lf-steps'),cost=el('strong','lf-cost'),chance=el('strong','lf-chance');
  const quote=el('div','lf-quote'),message=el('p','lf-result');
  message.setAttribute('role','status');message.setAttribute('aria-live','polite');
  const projection=el('div','lf-projection'),balanceAfter=el('span','lf-after');
  quote.append(chance,cost,balanceAfter);
  let prompt=null,selected=false,finished=false;
  const pointer=connected&&(lessonUid||optionLesson)?tutorial(root,active,'forge-guide'):null;
  const point=(node,label)=>pointer?.point(node,label,prompt);
  const shop=root.closest?.('.ll-shop');
  function coach(){
   if(optionLesson)return point(shop?.querySelector('.lo-toggle'),'옵션 재설정을 누르세요');
   if(!lessonUid||!ticket||finished)return;
   if(ticket.uid!==lessonUid||!selected)point(grid.querySelector('[data-gift]'),'레온이 준 강철 사냥칼을 선택하세요');
   else if(ticket.reason==='funds')point(balance,'강화하려면 6코인이 필요해요');
   else if(!ticket.reason)point(run,'강화하기를 누르세요');
  }
  const run=button('lf-run','강화 연습',event=>{
   if(!active()||busy||prompt||run.disabled||!ticket||event?.detail>1)return;
   if(!connected){attempt(ticket);return}
   ask(ticket);
  });
  function ask(q){
   tips?.hide();
   const modal=el('dialog','lf-confirm');
   prompt=modal;
   modal.setAttribute('aria-label','장비 강화 확인');
   const heading=el('div','lf-confirm-title');
   heading.append(window.LeafForgeArt.hammer(),el('strong','','장비 강화'));
   const card=el('section','lf-confirm-body'),item=el('div','lf-confirm-item');
   const frame=el('div','lf-confirm-icon'),identity=el('div','lf-confirm-name');
   frame.append(art(q));
   identity.append(el('strong','',product(q).name),el('small','',grades[q.grade-1]+' · '+product(q).label+(q.worn?' · 착용 중':'')));
   const level=el('div','lf-confirm-level');
   level.append(el('span','','+'+q.level),el('span','','→'),el('strong','','+'+(q.level+1)));
   item.append(frame,identity,level);
   tips?.bind(item,active,()=>q);
   const terms=el('div','lf-confirm-terms');
   function line(name,value,cls=''){
    terms.append(el('span','',name),el('strong',cls,value));
   }
   const coins=n=>n.toLocaleString('ko-KR');
   const stat=q.index<0?jobItem?.(q).stat:null;
   const unit=stat?.unit??(q.stat==='attackFlat'?'':'%'),step=stat?.key==='maxHp'?5:1;
   line('성공 시 '+(stat?.label??labels[q.stat]),'+'+q.value+unit+' → +'+(q.value+step)+unit,'lf-confirm-up');
   line('성공 확률',q.chance+'%','lf-confirm-up');
   line('강화 비용',coins(q.cost)+' 코인','lf-balance');
   line('보유 코인',coins(q.coins)+' → '+coins(q.coins-q.cost));
   if(q.basic)line('기본 강화석 '+q.basic+'개',coins(q.basicOwned)+' → '+coins(q.basicOwned-q.basic));
   if(q.high)line('고급 강화석 '+q.high+'개',coins(q.highOwned)+' → '+coins(q.highOwned-q.high));
   card.append(item,terms);
   if(!projection.hidden&&projection.dataset.capped==='true')
    card.append(el('p','lf-confirm-warning','능력치 상한에 도달해 성공해도 실제 수치는 오르지 않아요.'));
   if(q.chance<100)card.append(el('p','lf-confirm-warning',F.warning(q)));
   const actions=el('div','lf-confirm-actions');
   function finish(accept){
    if(prompt!==modal)return;
    tips?.hide();prompt=null;modal.close();modal.remove();
    if(accept)attempt(q);else coach();
    if(active()&&!run.disabled)run.focus({preventScroll:true});
   }
   const cancel=button('lf-no','취소',()=>finish(false));
   const confirm=button('lf-yes','+'+(q.level+1)+' 강화하기',e=>{
    if(!(e?.detail>1))finish(true);
   });
   actions.append(cancel,confirm);card.append(actions);modal.append(heading,card);
   modal.oncancel=e=>{e.preventDefault();finish(false)};
   modal.onclick=e=>{if(e.target===modal)finish(false)};
   modal.onkeydown=e=>{
    e.stopPropagation();
    if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault();
   };
   box.append(modal);modal.showModal();cancel.focus({preventScroll:true});
   if(lessonUid===q.uid)point(confirm,'비용을 확인하고 +1 강화를 확정하세요');
  }
  function attempt(q){
   if(!active()||busy||ticket!==q)return;
   const result=session.attempt(q);
   if(!result){render();message.textContent=session.saveFailed?'저장하지 못해 비용과 강화 단계를 되돌렸어요.':'장비와 보유 수량을 다시 확인해 주세요.';return}
   busy=true;
   if(connected)settled(result);
   render(result,q);
   if(lessonUid===result.uid&&result.success){
    finished=true;
    message.textContent='강화 성공!  공격력 +8 → +9 · 레온에게 돌아가세요.';
    point(shop?.querySelector('.ll-shop-head button:last-child')||message,'대장간을 닫고 레온에게 돌아가세요');
   }
   window.LeafGearFeedback?.forge?.(stage,result);
   timer=window.setTimeout(()=>{
    timer=null;busy=false;stage.dataset.hit='';
    if(!active())return;
    if(result.success&&ticket){
     if(ticket.reason!=='max')compare(ticket);
     terms(ticket);
    }
    lock();
   },result.success?1150:820);
  }
  desk.append(top,stage,steps,quote,run,message,projection);
  const note=el('p','lf-note',connected?(counterName?counterName+' · ':'')+'실패해도 표시된 비용은 소모되며 장비와 강화 단계는 유지돼요.':lab?'연습용 장비와 500코인, 기본 강화석 30개, 고급 강화석 5개로 연습해요. 실제 캐릭터에는 반영되지 않아요.':
   '강화 연습 중 · 실제 장비와 코인은 그대로예요. 거래로 돌아가면 연습이 끝나요.');
  box.append(rack,desk,note);root.replaceChildren(box);
  function lock(){
   reset.disabled=busy;filter.disabled=busy;
   run.disabled=!!optionLesson||!!(lessonUid&&(finished||!selected||uid!==lessonUid))||busy||!!ticket?.reason||!ticket;
   for(const b of tabs.children)b.disabled=busy;
   for(const b of grid.children)if(b.className==='lf-piece')b.disabled=busy;
  }
  function revealSelected(){
   if(closed||!grid.clientHeight)return;
   const tile=lessonUid?grid.querySelector('[data-gift]'):grid.querySelector('[aria-pressed="true"]');
   if(!tile)return;
   const r=tile.getBoundingClientRect(),g=grid.getBoundingClientRect();
   if(r.top<g.top+3||r.bottom>g.bottom-3)grid.scrollTop+=r.top-g.top-(g.height-r.height)/2;
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(revealSelected):null;
  observer?.observe(grid);
  function terms(q){
   const canTry=q.chance>0;
   balanceAfter.textContent='';
   if(canTry&&q.coins>=q.cost)balanceAfter.textContent='강화 후 잔액 '+(q.coins-q.cost).toLocaleString('ko-KR')+' 코인';
   cost.textContent=canTry?'비용 '+F.costText(q):'';
   chance.textContent=canTry?'성공 확률 '+q.chance+'%':q.reason==='max'?'+'+q.level+' 강화 성공 확률 '+F.rateAt(q.level-1)+'% · 최고 단계':'강화 대상 아님';
   run.textContent=canTry?'+'+(q.level+1)+(connected?' 강화하기':' 강화 연습'):q.reason==='max'?'최고 단계':'강화 불가';
  }
  function compare(q,won=false){
   const canTry=q.chance>0;
   const stat=q.index<0?jobItem?.(q).stat:null;
   const unit=stat?.unit??(q.stat==='attackFlat'?'':'%'),step=stat?.key==='maxHp'?5:1;
   const option=session.optionText?.(q.uid);
   const value=(n)=>q.value===null?'기본 효과 없음':(stat?.label??labels[q.stat])+' +'+n+unit;
   const pair=el('div','lf-pair');
   function column(label,level,n){
    const col=el('div','lf-side');
    const stat=el('strong','lf-stat',q.value===null&&q.baseText?q.baseText:value(n));
    if(q.baseColor){stat.style.color=q.baseColor;stat.style.background='#102f29'}
    col.append(el('span','lf-caption',label+'  +'+level),stat);
    if(option)col.append(el('small','lf-extra',option));
    return col;
   }
   const left=column(won?'강화 전':'현재 장비',q.level-Number(won),q.value-step*Number(won));
   const right=won||canTry?column(won?'강화 성공':'강화 후',q.level+Number(!won),q.value+step*Number(!won)):el('div','lf-side lf-limit');
   if(!won&&!canTry)right.append(el('strong','',q.reason==='max'?'최고 단계':'강화 불가'),el('small','',q.reason==='max'?'추가 강화 없음':'현재 효과 유지'));
   if(won)right.classList.add('lf-earned');
   pair.append(left,el('span','lf-arrow','→'),right);
   projection.replaceChildren(pair);projection.hidden=false;
   const totals=connected&&canTry?session.projection?.(q):null;
   const capped=!!totals&&totals.after===totals.before;
   projection.dataset.capped=String(capped);
   if(totals&&!won){
    const scope=q.worn?'착용 합계':'착용 시 합계';
    projection.append(el('small','lf-total',scope+' · '+(stat?.label??labels[q.stat])+' +'+totals.before+unit+' → +'+totals.after+unit+(capped?' · 상한 도달':'')));
   }
  }
  function render(result,previous){
   const max=result?.success&&result.level===F.limit;
   stage.dataset.hit=result?(result.success?'success':'miss'):'';
   stage.dataset.tone=result?(max?'gold':stage.dataset.hit):'';
   seal.textContent=!result?'':result.success?(max?'최대 강화 달성':'강화 성공')+'  +'+result.level:
    '강화 실패  ·  +'+result.level+' 유지';
   tips?.hide();
   const all=session.list().filter(item=>!lab||item.tier===tier);
   const eligible=r=>r.index<0||['blade','gloves','boots'].includes(r.part);
   const rows=targetsOnly?all.filter(eligible):all;
   filter.setAttribute('aria-pressed',String(targetsOnly));
   targetCount.textContent='강화 대상 '+all.filter(eligible).length+' / '+all.length+'개';
   const chosen=rows.find(r=>r.uid===uid)??rows.find(r=>r.worn&&!r.locked)??rows.find(r=>!r.locked)??rows[0];
   uid=chosen?.uid;ticket=chosen?session.quote(uid):null;
   balance.textContent=(connected?'잔액 ':'연습 잔액 ')+session.coins.toLocaleString('ko-KR')+' 코인';
   stones.hidden=!ticket||!!(lessonUid||optionLesson);
   if(!stones.hidden)stones.replaceChildren(el('span','lf-basic','기본 강화석 '+ticket.basicOwned+'개'),el('span','lf-high','고급 강화석 '+ticket.highOwned+'개'));
   for(const [i,b] of Array.from(tabs.children).entries())b.setAttribute('aria-pressed',String(i===tier));
   const tiles=rows.map((r,index)=>{
    const b=button('lf-piece','',()=>{
     if(!active()||busy)return;
     selected=r.uid===lessonUid;uid=r.uid;render();grid.children[index]?.focus({preventScroll:true});
    });
    if(lessonUid===r.uid){b.dataset.gift='1';b.style.outline='3px solid #fff075'}
    const name=product(r).name+' +'+r.level;
    b.setAttribute('aria-pressed',String(r.uid===uid));
    b.title=name+(r.worn?' · 착용 중':'')+(errors[r.locked]?' · '+errors[r.locked]:'');
    b.setAttribute('aria-label',(index+1)+'번 · '+b.title);
    tips?.bind(b,active,()=>r);
    b.dataset.lock=r.locked||'';
    b.append(art(r));
    if(r.worn)b.append(el('small','lf-worn','착용'));
    if(r.level)b.append(el('small','lf-mark','+'+r.level));
    return b;
   });
   if(!tiles.length)tiles.push(el('p','lf-empty',targetsOnly&&!jobItem?'강화 대상 장비가 없어요. 무기·장갑·신발을 획득해 주세요.':'장비가 아직 없어요. 장비를 구한 뒤 돌아오세요.'));
   else if(!lab)while(tiles.length<capacity){
    const free=el('span','lf-free');free.setAttribute('aria-hidden','true');tiles.push(free);
   }
   const scroll=grid.scrollTop;
   grid.replaceChildren(...tiles);grid.scrollTop=scroll;revealSelected();
   center.replaceChildren();steps.replaceChildren();
   for(let i=1;i<=F.limit;i++){
    const star=el('span','lf-step','+'+i);
    star.dataset.on=String(i<=(ticket?.level||0));steps.append(star);
   }
   message.dataset.outcome=result?(result.success?'success':'miss'):'';
   projection.replaceChildren();projection.hidden=true;balanceAfter.textContent='';
   if(!ticket){
    title.textContent='대장간';tag.textContent='';
    cost.textContent='';chance.textContent='장비를 선택하세요';
    run.textContent='장비 없음';message.textContent=connected?'보유한 강화 대상 장비를 선택해 주세요.':'F8 강화 연습에서는 모든 품목을 확인할 수 있어요.';
    lock();return;
   }
   const q=ticket,{name,label}=product(q);
   title.textContent=name+' +'+q.level;
   tag.style.color=window.LeafEquipment.gradeColors[q.grade-1];
   tag.textContent=grades[q.grade-1]+' · '+label;
   center.append(art(q));
   compare(q,!!result?.success);
   terms(q);
   if(result?.success){
    chance.textContent='+'+q.level+' 강화 성공 확률 '+previous.chance+'%';
    cost.textContent='';balanceAfter.textContent='';
    run.textContent='강화 성공  +'+q.level;
   }
   const missing=F.shortfall(q);
   let hint=errors[q.reason]||missing||(q.chance===100?'첫 강화는 반드시 성공해요.':F.warning(q));
   if(result){
    const outcome=result.success?(max?'최대 강화 달성!  +':'성공!  +')+result.before+' → +'+result.level:'실패 · +'+result.level+' 유지';
    hint=outcome+' · '+F.costText(result)+' 사용'+(missing?' · 다음 시도 '+missing:'');
   }
   message.textContent=hint;lock();
   if(!result)coach();
  }
  render();
  return {close(){
   closed=true;tips?.hide();
   pointer?.close();
   if(prompt){prompt.close();prompt.remove();prompt=null}
   observer?.disconnect();session.close();
   if(timer!==null)window.clearTimeout(timer);
  }};
 }
 function lab(root){
  const player={coins:500,gear:{version:1,forgeShards:30,forgeHighShards:5,equipped:{},inventory:E.allIds.map((itemId,i)=>({uid:'sample-'+i,itemId,enhance:0}))}};
  const current=()=>true;
  return mount(root,{lab:true,current,start:()=>F.practice(player,0,current)});
 }
 return Object.freeze({mount,lab,tutorial});
})();
