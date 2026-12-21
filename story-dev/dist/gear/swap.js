'use strict';
// Only the selected, owned UID is passed to the existing inventory transaction.
window.LeafGearSwap=({details,slot,rows,bag,items,grade,glyph,el,btn,info,valid,inspect,apply,refresh})=>{
 const part=items[rows[0].i].label;
 const dialog=el('dialog','ll-swap'),body=el('div','lsw-body');
 dialog.setAttribute('aria-label',part+' 장비 선택');
 let selected=null,closed=false;
 const active=()=>!closed&&dialog.open&&dialog.isConnected&&details.querySelector('.ll-swap')===dialog;
 function close(updated=false){
  if(closed)return;
  closed=true;info.hide();dialog.close();dialog.remove();
  if(updated)refresh();
  else if(slot.isConnected)slot.focus({preventScroll:true});
 }
 const head=el('div','lsw-head'),exit=btn('×',()=>close(),'lsw-exit');
 exit.setAttribute('aria-label','닫기');
 head.append(el('strong','',part+' 선택'),el('span','','보유 '+rows.length+'개'),exit);
 const list=el('div','lsw-list'),summary=el('div','lsw-summary');
 summary.setAttribute('aria-live','polite');
 const foot=el('div','lsw-foot');
 const action=btn('',()=>{
  if(!active()||!selected||action.disabled)return;
  if(!valid())return expired();
  action.disabled=true;
  if(!apply(selected))return expired();
  close(true);
 },'lsw-action');
 foot.append(btn('취소',()=>close(),'lsw-cancel'),action);
 function expired(){
  action.disabled=true;selected=null;
  summary.replaceChildren(el('strong','lsw-error','장비를 바꿀 수 없어요. 장비창을 다시 열어 주세요.'));
 }
 const choices=new Map();
 function choose(row){
  if(!active())return;
  if(!valid())return expired();
  const data=inspect(row);
  if(!data)return expired();
  selected=row;
  for(const [candidate,tile] of choices)tile.setAttribute('aria-pressed',String(row===candidate));
  const title=el('div','lsw-title');
  title.append(el('strong','',data.title),el('span','',data.stage));
  const option=data.option;
  summary.replaceChildren(title,el('div','lsw-total',data.detail),
   el('div','lsw-option',option.rank?option.label+' 옵션 포함 · '+option.text:'추가 옵션 없음'),
   info.facts(data),info.compare(data));
  action.textContent=row.worn?'해제':data.usable===false?'Lv.'+data.required+'부터 착용':'착용';
  action.dataset.remove=String(row.worn);
  action.disabled=!row.worn&&data.usable===false;
 }
 // Keep the original bag number for identical items, including after filtering.
 const ordered=[...rows].sort((a,b)=>Number(b.worn)-Number(a.worn));
 for(const row of ordered){
  const tile=btn('',()=>choose(row),'lsw-item');
  const copies=rows.some(other=>other!==row&&other.i===row.i);
  const name=(copies?(bag.indexOf(row)+1)+'번 · ':'')+items[row.i].name+(row.level?' +'+row.level:'');
  const text=el('span','lsw-copy');
  text.append(el('strong','',name),el('span','',grade(row.i,row.grade)+' · '+row.option.text));
  tile.append(glyph(row.i),text);
  if(row.worn)tile.append(el('span','lsw-worn','착용 중'));
  info.attach(tile,active,()=>{
   const data=valid()&&inspect(row);
   return data?{...data,help:'클릭하여 선택'}:null;
  });
  list.append(tile);choices.set(row,tile);
 }
 body.append(head,list,summary,foot);dialog.append(body);
 dialog.onclick=e=>{if(e.target===dialog)close()};
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();close()}
 };
 details.append(dialog);
 dialog.showModal();choose(ordered[0]);
 choices.get(ordered[0]).focus({preventScroll:true});
};
