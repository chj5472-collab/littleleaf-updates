'use strict';
window.LeafOptionScreen=(()=>{
 const O=window.LeafOptions,parts=window.PrologueParts;
 const items=[...parts.slots,...parts.campSlots,...parts.huntSlots],grades=['일반','고급','사냥'];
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
  return node;
 }
 function face(title,option){
  const line=el('div','lo-face');
  line.dataset.rank=String(option?.rank??0);
  line.append(el('small','',title),el('strong','',option?.text??'결과 대기'));
  if(option?.rank)line.append(el('span','lo-rank',option.label));
  return line;
 }
 function mount(root,{start,current,lab=false,settled=null,counterName=''}){
  const live=!lab&&typeof settled==='function';
  let working=start(),uid=null,ticket=null,result=null,closed=false,busy=false;
  const active=()=>!closed&&current();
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
  for(const [i,rate] of O.odds.entries()){
   const chip=el('span','',O.ranks[i+1]+' · '+rate+'%');
   chip.dataset.rank=String(i+1);odds.append(chip);
  }
  const rule=el('p','lf-help',O.outcomes.map(row=>row.label+' '+row.chance+'%').join(' · '));
  const probability=el('details','lo-probability'),summary=el('summary','lo-probability-title','옵션별 실제 확률 보기');
  const table=el('table','lo-probability-table'),header=el('tr','');
  header.append(el('th','','종류'),...O.ranks.slice(1).map(rank=>el('th','',rank)));
  table.append(header);
  for(const row of O.outcomes){
   const line=el('tr','');line.append(el('th','',row.label));
   for(const grade of row.grades){
    const cell=el('td','lo-outcome');cell.dataset.rank=String(grade.rank);
    cell.append(el('strong','',grade.rate+'%'),el('small','',grade.value));line.append(cell);
   }
   table.append(line);
  }
  probability.append(summary,table,el('small','lo-probability-note','치명타는 확률 / 추가 피해 순서입니다. 매 추첨은 독립적이며 보장 횟수는 없어요.'));
  const actions=el('div','lo-actions'),message=el('p','lf-result'),history=el('div','lo-history');
  message.setAttribute('role','status');message.setAttribute('aria-live','polite');
  desk.append(top,banner,faces,odds,rule,probability,actions,message,history);
  const note=el('p','lf-note',live?(counterName?counterName+' · ':'')+'뽑을 때 비용이 차감돼요. 창을 닫으면 기존 옵션을 유지해요.':
   lab?'시험 장비 21종과 연습 코인 200개를 사용해요. 실제 캐릭터에는 반영되지 않아요.':
   '옵션 연습 · 보유 장비의 복사본과 연습 코인 200개를 사용해요. 실제 장비와 코인은 그대로예요.');
  box.append(rack,desk,note);root.replaceChildren(box);
  function finish(offer,accept,event){
   if(!active()||busy||!result||offer!==result||event?.detail>1)return;
   busy=true;
   if(accept&&offer.before.protected&&!window.confirm(offer.before.label+' 옵션 '+offer.before.text+
    '을 새 옵션 '+offer.after.text+'으로 교체할까요?')){busy=false;return}
   if(!active()){busy=false;return}
   result=null;
   const ok=working.resolve(offer,accept);
   if(ok&&accept&&live)settled({phase:'replace',...offer});
   busy=false;
   render(ok?(accept?'새 옵션을 적용했어요.':'기존 옵션을 유지했어요.'):'장비가 바뀌어 옵션을 교체하지 않았어요.');
  }
  function draw(q,event){
   if(!active()||busy||result||!q||ticket!==q||q.reason||event?.detail>1)return;
   busy=true;
   if(live&&!window.confirm(items[q.index].name+' · 옵션 재설정\n비용 '+q.cost+' 코인 · 잔액 '+q.coins+
    ' → '+(q.coins-q.cost)+'\n기존 옵션을 유지해도 비용이 소모돼요. 새 옵션을 뽑을까요?')){busy=false;return}
   if(!active()){busy=false;return}
   result=working.draw(q);
   if(result){
    const row=el('div','lo-history-row');
    row.dataset.rank=String(result.after.rank);
    row.append(el('strong','',items[q.index].name),el('span','',result.after.label+' · '+result.after.text),el('small','','−'+result.cost+' 코인'));
    history.prepend(row);while(history.children.length>5)history.children.at(-1)?.remove();
    window.LeafGearFeedback?.play(result.after.rank===3?'heroic':result.after.rank===2?'rare':'draw');
   }
   if(result&&live)settled({phase:'draw',...result});
   busy=false;
   render(result?'새 옵션을 적용하거나 기존 옵션을 유지하세요.':'장비와 잔액을 다시 확인해 주세요.');
  }
  function render(status){
   if(!active())return;
   const rows=working.list();
   const selected=rows.find(r=>r.uid===uid)??rows.find(r=>!r.reason&&r.worn)??rows.find(r=>!r.reason)??rows[0];
   uid=selected?.uid;
   ticket=!result&&uid?working.quote(uid):null;
   balance.textContent=(live?'잔액 ':'연습 잔액 ')+working.coins+' 코인';
   const scroll=grid.scrollTop;
   const buttons=rows.map((row,i)=>{
    const b=button('lf-piece lo-piece','',()=>{
     if(!active()||result||busy||!b.isConnected)return;
     uid=row.uid;render();grid.children[i]?.focus({preventScroll:true});
    });
    b.dataset.rank=String(row.option.rank);b.disabled=!!result;
    b.setAttribute('aria-pressed',String(row.uid===uid));
    b.title=(i+1)+'번 · '+items[row.index].name+' +'+row.level+' · '+row.option.label+' · '+row.option.text;
    b.setAttribute('aria-label',b.title+(row.worn?' · 착용 중':''));
    b.append(icon(row.index));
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
   name.textContent=items[index].name+(level?' +'+level:'');
   tag.textContent=grades[tier]+' · '+items[index].label+(selected.worn?' · 착용 중':'');
   banner.dataset.rank=String(result?.after.rank??option.rank);banner.dataset.reveal=String(!!result);
   banner.append(icon(index),el('span','',result?'새 옵션을 발견했어요':option.protected?'자동 판매 보호 중':'장비 추가 옵션'));
   faces.append(face('현재 옵션',option),face('새 옵션',result?.after));
   if(result){
    const offer=result;
    actions.append(button('lf-reset lo-keep','기존 유지',e=>finish(offer,false,e)),
     button('lf-run lo-take','새 옵션 적용',e=>finish(offer,true,e)));
   }else if(ticket){
    const q=ticket;
    const label=q.reason&&q.reason!=='funds'?'재설정 불가':(live?'옵션 재설정':'재설정 연습')+' · '+q.cost+' 코인';
    const run=button('lf-run lo-draw',label,e=>draw(q,e));run.disabled=!!q.reason;actions.append(run);
   }
   const reason={lesson:'던컨의 단검 수업을 먼저 마쳐 주세요.',unknown:'기존 옵션 형식을 보호하기 위해 조회만 가능해요.',
    funds:'코인이 부족해요.'}[ticket?.reason];
   message.textContent=status||reason||'기존 옵션을 유지해도 뽑기 비용은 소모돼요.';
  }
  render();
  return {close(){closed=true;working.close();ticket=result=null}};
 }
 function lab(root){return mount(root,{start:()=>O.sample(),current:()=>true,lab:true})}
 return Object.freeze({mount,lab});
})();
