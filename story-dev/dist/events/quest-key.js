'use strict';
// Extend the installed keyboard without modifying the production ui.js.
(()=>{
 Object.assign(ACTION_NAMES,{questLog:'퀘스트 목록',pickup:'줍기',codex:'도감',worldMap:'월드맵',medals:'업적'});
 const url='gear/pickup.webp',original=controlArt;
 controlArt=function(id){return id==='pickup'?{label:ACTION_NAMES.pickup,icon:url}:original(id)};

 function choices(board){
  const palette=board.querySelector('.key-palette');
  if(!palette)return;
  // Use the visible bindings, including old quick slots and registered consumables.
  const assigned=new Map();
  for(const code of keyboardRows.flat()){
   const id=controlOnKey(code);
   if(id&&!assigned.has(id))assigned.set(id,code);
  }
  const skills=[...Object.keys(SKILLS).filter(id=>p.skills[id]),
   ...activeJobSkills().filter(id=>p.jobSkills[id]).map(keyboardControl)];
  const shown=new Set();
  palette.replaceChildren();
  palette.setAttribute('role','group');palette.setAttribute('aria-label','단축키에 배정할 기능');
  function add(parent,id){
   if(!id||shown.has(id)||Object.hasOwn(FIXED_BINDINGS,id)||!Object.hasOwn(DEFAULT_BINDINGS,id))return;
   shown.add(id);
   const art=controlArt(id),b=document.createElement('button'),key=keyName(assigned.get(id));
   b.type='button';b.dataset.control=id;b.title=art.label+' · '+(key||'미지정');
   b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(selectedQuickSkill===id));
   if(art.icon){
    const img=document.createElement('img');img.src=art.icon;img.alt='';img.draggable=false;b.append(img);
   }else if(id==='codex'){
    const book=document.createElement('i');book.className='ll-icon';book.setAttribute('aria-hidden','true');b.append(book);
   }else{
    const cap=document.createElement('kbd');cap.textContent=key||'–';cap.setAttribute('aria-hidden','true');b.append(cap);
   }
   b.append(art.label);
   dragControl(b,id);
   b.onclick=()=>{selectedQuickSkill=selectedQuickSkill===id?null:id;renderKeyboard()};
   parent.append(b);
  }
  function row(ids){
   const group=document.createElement('span');group.className='leaf-key-group';
   for(const id of ids)add(group,id);
   palette.append(group);
   return group;
  }
  const actions=row(['basic','talk','potion',...skills]);
  const pair=document.createElement('span');pair.className='leaf-key-pair';
  add(pair,'pickup');add(pair,'codex');actions.append(pair);
  row(['questLog','inventory','equipment','stats','skills','worldMap','medals']);
  row(['left','right','jump','dropThrough',...assigned.keys()]);
  // Highlight the current key as well as the button, even before a swap.
  const current=assigned.get(selectedQuickSkill);
  if(current)for(const cap of board.querySelectorAll('.key-cap')){
   if(cap.dataset.code===current)cap.classList.add('leaf-key-current');
  }
  const hint=board.querySelector('.keyboard-hint');
  if(hint)hint.textContent=selectedQuickSkill?
   controlArt(selectedQuickSkill).label+' · 배정할 키를 선택하세요.':
   '버튼을 키로 끌거나, 버튼과 키를 차례로 누르세요. 지정한 키를 우클릭하면 해제됩니다.';
 }
 const keyboard=renderKeyboard;
 renderKeyboard=function(...args){
  const result=keyboard.apply(this,args);
  const board=$('bindingRows');
  if(menuOpen==='settings')choices(board);
  if(menuOpen==='skills'&&['rock','punch'].includes(selectedQuickSkill)){
   const hint=board.querySelector('.keyboard-hint');
   let free=false;
   for(const b of board.querySelectorAll('.key-cap')){
    if(!b.disabled&&!controlOnKey(b.dataset.code)&&quickButtons.some(tile=>tile.dataset.code===b.dataset.code)){
     b.classList.add('ll-free-key');free=true;
    }
   }
   if(hint)hint.textContent=ACTION_NAMES[selectedQuickSkill]+(free?' · 초록색 빈 키를 누르거나 클릭하세요.':' · 화면에서 배치할 키를 선택하세요.');
  }
  return result;
 };
 const update=updateExtraSlots;
 let lastCode,tile;
 updateExtraSlots=function(...args){
  const result=update.apply(this,args),code=bindings.pickup;
  if(!code)return result;
  if(code!==lastCode||!tile?.isConnected){
   lastCode=code;tile=quickButtons.find(b=>b.dataset.code===code);
  }
  if(tile&&controlOnKey(code)==='pickup'){
   const img=tile.querySelector('img');
   if(img.getAttribute('src')!==url)img.src=url;
   img.hidden=false;
  }
  return result;
 };
 updateExtraSlots();
})();
