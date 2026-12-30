'use strict';
window.LeafOptionScreen=(()=>{
 const O=window.LeafOptions,parts=window.PrologueParts;
 const items=[...parts.slots,...parts.campSlots,...parts.huntSlots],grades=window.LeafEquipment.gradeNames;
 function el(tag,cls,text){
  const node=document.createElement(tag);node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
 }
 function button(cls,text,action){
  const node=el('button',cls,text);node.type='button';node.onclick=action;return node;
 }
 function icon(index){
  const hunt=index>=14,i=hunt?index-14:index;
  const node=el('i',hunt?'lf-icon lf-hunt':'lf-icon');
  node.setAttribute('aria-hidden','true');
  node.style.backgroundPosition=(hunt?(i%4)*100/3:(i%7)*100/6)+'% '+(hunt?Math.floor(i/4)*100:Math.floor(i/7)*50)+'%';
  if(!hunt){
   node.style.webkitMaskPosition=node.style.backgroundPosition;
   node.style.maskPosition=node.style.backgroundPosition;
  }
  return node;
 }
 function face(title,option){
  const line=el('div','lo-face');
  line.dataset.rank=String(option?.rank??0);
  line.append(el('small','',title),el('strong','',option?.text??'재설정 대기'));
  if(option?.rank)line.append(el('span','lo-rank',option.label));
  return line;
 }
 function compare(faces,before,after,phase){
  faces.setAttribute('aria-live','polite');
  const arrow=el('span','lf-arrow','→');
  arrow.setAttribute('aria-hidden','true');
  const left=face('기존 옵션',before),right=face('재설정 후',after);
  if(phase==='apply'||phase==='keep'){
   left.firstChild.textContent=phase==='apply'?'적용된 옵션':'유지한 옵션';
   left.classList.add('lo-confirmed');
  }
  if(after&&phase==='draw')right.classList.add('lo-discovered');
  faces.replaceChildren(left,arrow,right);
 }
 function comparison(before,after,phase){
  const faces=el('div','lo-faces');compare(faces,before,after,phase);return faces;
 }
 function glints(banner,phase){
  const layer=el('span','lo-glints');layer.setAttribute('aria-hidden','true');
  const count=phase==='draw'?12:6;
  for(let i=0;i<count;i++){
   const dot=el('i',''),side=i%2?1:-1;
   dot.style.setProperty('--x',side*(30+(i*31)%78)+'px');
   dot.style.setProperty('--y',((i*23)%73-38)+'px');
   dot.style.animationDelay=(i%4)*36+'ms';layer.append(dot);
  }
  banner.append(layer);
 }
 // One modal per workshop. Cancelling a replacement leaves the paid roll pending.
 function ask(owner,item,quote,offer,point){
  if(!owner.isConnected||owner.querySelector('.lo-confirm'))return Promise.resolve(false);
  const modal=el('dialog','lf-confirm lo-confirm');
  const title=offer?offer.before.label+' 옵션 교체':'옵션 재설정';
  modal.setAttribute('aria-label',title);
  const heading=el('div','lf-confirm-title');
  heading.append(window.LeafForgeArt.hammer(),el('strong','',title));
  const card=el('div','lf-confirm-body'),row=el('div','lf-confirm-item');
  const frame=el('div','lf-confirm-icon'),identity=el('div','lf-confirm-name');
  frame.append(item.icon);
  identity.append(el('strong','',item.name),el('small','',item.tag));
  row.append(frame,identity);card.append(row);
  item.inspect?.(row);
  if(offer){
   card.append(comparison(offer.before,offer.after),
    el('p','lf-confirm-warning','교체하면 기존 '+offer.before.label+' 옵션을 되돌릴 수 없어요. 추가 비용은 없어요.'));
  }else{
   const terms=el('div','lf-confirm-terms');
   const coins=n=>n.toLocaleString('ko-KR');
   terms.append(el('span','','현재 옵션'),el('strong','lf-confirm-up',(quote.option.rank?quote.option.label+' · ':'')+quote.option.text),
    el('span','','재설정 비용'),el('strong','lf-balance',coins(quote.cost)+' 코인'),
    el('span','','보유 코인'),el('strong','',coins(quote.coins)+' → '+coins(quote.coins-quote.cost)+' 코인'));
   card.append(terms,el('p','lf-confirm-warning','새 옵션을 뽑을 때 비용이 차감돼요. 기존 옵션을 유지해도 코인은 돌아오지 않아요.'));
  }
  return present(owner,modal,heading,card,offer?'새 옵션으로 교체':'새 옵션 뽑기',point).finally(()=>item.hide?.());
 }
 // Keep the protection decision separate from the final transaction.
 function askSale(owner,entries,balance,total,count,final){
  if(!owner.isConnected||owner.querySelector('.lo-confirm'))return Promise.resolve(false);
  const modal=el('dialog','lf-confirm lo-confirm lo-sale');
  const title=final?'장비 판매 확인':'판매 보호 해제';
  modal.setAttribute('aria-label',title);
  const heading=el('div','lf-confirm-title');
  heading.append(el('i','lo-coin'),el('strong','',title));
  const card=el('div','lf-confirm-body'),list=el('div','lo-sale-list');
  const money=n=>n.toLocaleString('ko-KR')+' 코인';
  for(const e of entries){
   const line=el('div','lf-confirm-item'),frame=el('div','lf-confirm-icon');
   frame.append(e.art?e.art():icon(e.index));
   const identity=el('div','lf-confirm-name'),option=O.describe(e.source.options);
   const mark=el('strong','lo-sale-option',option.label+' 옵션 · '+option.text);
   mark.dataset.rank=String(option.rank);
   identity.append(el('strong','',e.name));
   const base=window.LeafEquipment.intrinsic(e.source);
   if(base){
    const line=el('small','', '고유 옵션 · '+base.text);
    line.style.color=base.color;line.style.background='#102f29';identity.append(line);
   }
   identity.append(mark);
   line.append(frame,identity,el('strong','lo-sale-price',money(e.quoted)));
   list.append(line);
  }
  const terms=el('div','lf-confirm-terms');
  terms.append(el('span','','전체 판매액 · '+count+'개'),el('strong','lf-confirm-up','+'+money(total)),
   el('span','','보유 코인'),el('strong','',balance.toLocaleString('ko-KR')+' → '+money(balance+total)));
  const extra=count-entries.length;
  const warning=final?(extra?'위 장비와 판매 목록의 다른 아이템 '+extra+'개를 함께 판매해요.':'위 장비를 판매할까요?')+
   (entries.some(e=>e.source.enhance)?' 강화 비용은 돌려받을 수 없어요.':''):
   '위 장비 '+entries.length+'개의 옵션 보호를 이번 판매에만 해제할까요?';
  card.append(list,terms,el('p','lf-confirm-warning',warning));
  return present(owner,modal,heading,card,final?'판매 확정':'이번만 해제');
 }
 function present(owner,modal,heading,card,action,point){
  return new Promise(resolve=>{
   let done=false;
   function settle(yes){
    if(done)return;
    done=true;
    const valid=yes&&modal.open&&modal.isConnected;
    if(modal.open)modal.close();
    modal.remove();resolve(valid);
   }
   const actions=el('div','lf-confirm-actions');
   const cancel=button('lf-no','취소',()=>settle(false));
   const confirm=button('lf-yes',action,e=>{if(!(e.detail>1))settle(true)});
   actions.append(cancel,confirm);card.append(actions);modal.append(heading,card);
   modal.oncancel=e=>{e.preventDefault();settle(false)};
   modal.onclose=()=>settle(false);
   modal.onclick=e=>{if(e.target===modal)settle(false)};
   modal.onkeydown=e=>{
    e.stopPropagation();
    if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault();
   };
   owner.append(modal);modal.showModal();cancel.focus({preventScroll:true});
   point?.(confirm,action+' 버튼을 누르세요',modal);
  });
 }
 function mount(root,{start,current,tips,jobItem=null,lab=false,settled=null,counterName='',lessonUid=null}){
  const product=r=>jobItem&&r.index<0?jobItem(r):items[r.index];
  const art=r=>jobItem&&r.index<0?jobItem(r).icon():icon(r.index);
  const live=!lab&&typeof settled==='function';
  let selection=null,working=start(),uid=null,ticket=null,result=null,closed=false,busy=false;
  const active=()=>!closed&&current();
  const pointer=live&&lessonUid?window.LeafForgeScreen.tutorial(root,active,'option-guide'):null;
  let picked=false,finished=false;
  function coach(){
   if(!pointer)return;
   if(finished)return pointer.point(root.closest('.ll-shop')?.querySelector('.ll-shop-head button:last-child')||message,'대장간을 닫고 레온에게 돌아가세요');
   if(result)return pointer.point(actions.querySelector('.lo-take'),'비교한 뒤 새 옵션을 적용하세요');
   if(!picked)return pointer.point(grid.querySelector('[data-gift]'),'강화한 강철 사냥칼을 선택하세요');
   if(ticket?.reason==='funds')return pointer.point(balance,'옵션을 뽑으려면 6코인이 필요해요');
   pointer.point(actions.querySelector('.lo-draw'),'옵션 재설정을 누르세요');
  }
  const box=el('section','lf-forge lo-workshop'),rack=el('section','lf-rack'),desk=el('section','lf-desk');
  const bar=el('div','lf-bar'),balance=el('strong','lf-balance');
  bar.append(el('strong','lf-label',lab?'획득한 시험 장비':'보유 장비'),balance);
  const grid=el('div','lf-grid lo-grid');
  grid.setAttribute('role','group');grid.setAttribute('aria-label','옵션 대상 선택');
  const reset=button('lf-reset lo-reset',lab?'21종 다시 획득':'연습 초기화',()=>{
   if(!active()||busy||result)return;
   working.close();working=start();uid=null;render();
  });
  const help=el('p','lf-help','장비를 선택하면 현재 옵션과 재설정 비용을 확인할 수 있어요.');
  rack.append(bar,grid,help);
  if(!live)rack.append(reset);
  const top=el('div','lf-top'),name=el('strong','lf-name'),tag=el('span','lf-tag');
  top.append(name,tag);
  const banner=el('div','lo-banner'),faces=el('div','lo-faces'),odds=el('div','lo-odds');
  tips?.bind(top,active,()=>selection);
  tips?.bind(banner,active,()=>selection);
  const rule=el('p','lf-help');
  const probability=el('details','lo-probability'),summary=el('summary','lo-probability-title','옵션별 실제 확률 보기');
  const table=el('table','lo-probability-table'),header=el('tr','');
  header.append(el('th','','종류'),...O.ranks.slice(1).map(rank=>el('th','',rank)));
  const oddsNote=el('small','lo-probability-note');
  probability.append(summary,table,oddsNote);
  const pct=n=>Number(n.toFixed(2))+'%';
  function showOdds(row){
   if(pointer)return;
   odds.replaceChildren();table.replaceChildren(header);
   probability.hidden=!row;rule.textContent='';
   if(!row)return;
   const old=lessonUid===row.uid?row.option.text:null;
   const data=O.distribution(row.limit,old);
   for(const [i,rate] of data.odds.entries()){
    if(!rate)continue;
    const chip=el('span','',O.ranks[i+1]+' · '+pct(rate));
    chip.dataset.rank=String(i+1);odds.append(chip);
   }
   rule.textContent=data.outcomes.map(o=>o.label+' '+pct(o.chance)).join(' · ');
   for(const o of data.outcomes){
    const line=el('tr','');line.append(el('th','',o.label));
    for(const grade of o.grades){
     const cell=el('td','lo-outcome');cell.dataset.rank=String(grade.rank);
     if(grade.rate)cell.append(el('strong','',pct(grade.rate)),el('small','',grade.value));
     else cell.textContent='—';
     line.append(cell);
    }
    table.append(line);
   }
   oddsNote.textContent='고유 옵션에 따라 '+O.ranks[row.limit]+' 수치까지 나옵니다. '+
    (old?'수업 중에는 현재 옵션을 제외합니다.':'첫 줄 기준이며 다음 줄은 중복 없이 뽑아요.')+' 치명타는 확률 / 추가 피해 순서입니다.';
  }
  const actions=el('div','lo-actions'),message=el('p','lf-result'),history=el('div','lo-history');
  message.setAttribute('role','status');message.setAttribute('aria-live','polite');
  const log=el('details','lo-probability lo-log');
  log.hidden=true;log.append(el('summary','lo-probability-title','최근 재설정 기록'),history);
  desk.append(top,banner,faces,odds,rule,probability,actions,message,log);
  if(pointer){
   odds.remove();probability.remove();
   rule.textContent='레온의 수업 중에는 현재와 똑같은 추가 옵션은 나오지 않아요.';
  }
  const note=el('p','lf-note',live?(counterName?counterName+' · ':'')+'뽑을 때 비용이 차감돼요. 창을 닫으면 기존 옵션을 유지해요.':
   lab?'시험 장비 21종과 연습 코인 200개를 사용해요. 실제 캐릭터에는 반영되지 않아요.':
   '옵션 연습 · 보유 장비의 복사본과 연습 코인 200개를 사용해요. 실제 장비와 코인은 그대로예요.');
  box.append(rack,desk,note);root.replaceChildren(box);
  function identity(){
   tips?.hide();
   const row=selection;
   return {hide:tips?.hide,inspect:cell=>tips?.bind(cell,active,()=>row),name:name.textContent,tag:tag.textContent,icon:jobItem?art(row):banner.firstElementChild.cloneNode(true)};
  }
  async function finish(offer,accept,event){
   if(!active()||busy||!result||offer!==result||event?.detail>1)return;
   busy=true;
   if(accept&&offer.before.protected&&!await ask(box,identity(),null,offer,pointer?.point)){busy=false;coach();return}
   if(!active()||result!==offer){busy=false;return}
   result=null;
   const ok=working.resolve(offer,accept);
   if(!ok&&working.saveFailed){
    result=offer;busy=false;
    render('저장 실패 · 기존 옵션을 유지했어요. 추가 비용 없이 다시 적용할 수 있어요.');
    return;
   }
   if(ok&&accept&&lessonUid===offer.uid)finished=true;
   if(ok&&accept&&live)settled({phase:'replace',...offer});
   busy=false;
   const phase=ok?(accept?'apply':'keep'):'';
   if(ok)window.LeafGearFeedback?.option?.(phase,accept?offer.after.rank:offer.before.rank);
   render(ok?(accept?'새 옵션을 적용했어요.':'기존 옵션을 유지했어요.'):'장비가 바뀌어 옵션을 교체하지 않았어요.',phase);
  }
  async function draw(q,event){
   if(!active()||busy||result||!q||ticket!==q||q.reason||event?.detail>1)return;
   busy=true;
   if(live&&!await ask(box,identity(),q,null,pointer?.point)){busy=false;coach();return}
   if(!active()||ticket!==q||result){busy=false;return}
   result=working.draw(q);
   if(result){
    const row=el('div','lo-history-row');
    row.dataset.rank=String(result.after.rank);
    row.append(el('strong','',product(q).name),el('span','',result.after.label+' · '+result.after.text),el('small','','−'+result.cost+' 코인'));
    history.prepend(row);while(history.children.length>5)history.lastElementChild.remove();
    log.hidden=false;
    window.LeafGearFeedback?.option?.('draw',result.after.rank);
   }
   if(result&&live)settled({phase:'draw',...result});
   busy=false;
   render(result?'새 옵션을 적용하거나 기존 옵션을 유지하세요.':working.saveFailed?'저장 실패 · 코인을 돌려드렸어요.':'장비와 잔액을 다시 확인해 주세요.',result?'draw':'');
  }
  function render(status,phase=''){
   if(!active())return;
   tips?.hide();
   const rows=working.list();
   const selected=rows.find(r=>r.uid===uid)??rows.find(r=>!r.reason&&r.worn)??rows.find(r=>!r.reason)??rows[0];
   selection=selected;uid=selected?.uid;showOdds(selected);
   ticket=!result&&uid?working.quote(uid):null;
   balance.textContent=(live?'잔액 ':'연습 잔액 ')+working.coins+' 코인';
   const scroll=grid.scrollTop;
   const buttons=rows.map((row,i)=>{
    const b=button('lf-piece lo-piece','',()=>{
     if(!active()||result||busy||!b.isConnected)return;
     picked=row.uid===lessonUid;uid=row.uid;render();grid.children[i]?.focus({preventScroll:true});
    });
    if(lessonUid===row.uid){b.dataset.gift='1';b.style.outline='3px solid #fff075'}
    b.dataset.rank=String(row.option.rank);b.disabled=!!result;
    b.setAttribute('aria-pressed',String(row.uid===uid));
    b.title=(i+1)+'번 · '+product(row).name+' +'+row.level+' · '+row.option.label+' · '+row.option.text;
    b.setAttribute('aria-label',b.title+(row.worn?' · 착용 중':''));
    tips?.bind(b,active,()=>row);
    b.append(art(row));
    if(row.option.rank)b.append(el('small','lf-mark',row.option.label));
    if(row.worn)b.append(el('small','lf-worn','착용'));
    return b;
   });
   if(!rows.length)buttons.push(el('p','lf-empty','보유한 장비가 없어요. 장비를 구한 뒤 돌아오세요.'));
   grid.replaceChildren(...buttons);grid.scrollTop=scroll;reset.disabled=!!result;
   const tile=grid.querySelector('[aria-pressed="true"]');
   if(tile&&grid.clientHeight){
    const r=tile.getBoundingClientRect(),g=grid.getBoundingClientRect();
    if(r.top<g.top||r.bottom>g.bottom)grid.scrollTop+=r.top-g.top-(g.height-r.height)/2;
   }
   banner.replaceChildren();faces.replaceChildren();actions.replaceChildren();
   if(!selected){
    name.textContent='장비 옵션 감정';tag.textContent='';
    message.textContent=live?'장비를 구매하거나 사냥으로 획득한 뒤 다시 오세요.':'F8 장비실에서 21종을 획득해 연습할 수 있어요.';return;
   }
   const {index,level,tier,option}=selected;
   name.textContent=product(selected).name+(level?' +'+level:'');
   tag.style.color=grades[selected.grade-1]?window.LeafEquipment.gradeColors[selected.grade-1]:'';
   tag.textContent=grades[selected.grade-1]+' · '+product(selected).label+(selected.worn?' · 착용 중':'');
   banner.dataset.rank=String(result?.after.rank??option.rank);banner.dataset.phase=phase;
   banner.append(art(selected),el('span','',result?'새 옵션을 발견했어요':option.protected||selected.base?.rank>1?'자동 판매 보호 중':'장비 추가 옵션'));
   if(selected.base){
    const fixed=el('small','',selected.base.text);
    fixed.style.color=selected.base.color;fixed.style.background='#102f29';banner.append(fixed);
   }
   if(phase&&phase!=='keep'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)glints(banner,phase);
   compare(faces,result?.before??option,result?.after,phase);
   if(result){
    const offer=result;
    actions.append(button('lf-reset lo-keep','기존 유지',e=>finish(offer,false,e)),
     button('lf-run lo-take','새 옵션 적용',e=>finish(offer,true,e)));
   }else if(ticket){
    const q=ticket;
    const label=q.reason&&q.reason!=='funds'?'재설정 불가':(live?'옵션 재설정':'재설정 연습')+' · '+q.cost+' 코인';
    const run=button('lf-run lo-draw',label,e=>draw(q,e));run.disabled=!!q.reason||!!pointer&&(!picked||finished);actions.append(run);
   }
   const reason={leon:'레온의 수업에 사용 중인 장비예요.',lesson:'던컨의 장비 수업을 먼저 마쳐 주세요.',unknown:'기존 옵션 형식을 보호하기 위해 조회만 가능해요.',
    funds:'코인이 부족해요.'}[ticket?.reason];
   message.textContent=status||reason||'기존 옵션을 유지해도 뽑기 비용은 소모돼요.';
   coach();
  }
  render();
  return {close(){closed=true;tips?.hide();pointer?.close();box.querySelector('.lo-confirm')?.close();working.close();ticket=result=null}};
 }
 function lab(root){return mount(root,{start:()=>O.sample(),current:()=>true,lab:true})}
 return Object.freeze({mount,lab,comparison,ask,askSale});
})();
