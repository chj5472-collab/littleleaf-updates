'use strict';
// Uses the engine's normal capture, conflict resolution, save and dispatch.
(()=>{
 ACTION_NAMES.questLog='퀘스트 목록';
 const render=renderKeyboard;
 renderKeyboard=function(...args){
  const result=render.apply(this,args);
  if(menuOpen==='settings'&&!bindings.questLog){
   const palette=$('bindingRows').querySelector('.key-palette');
   if(palette){
    const b=document.createElement('button');
    b.type='button';b.textContent=b.title=ACTION_NAMES.questLog;
    dragControl(b,'questLog');
    b.onclick=()=>{selectedQuickSkill='questLog';renderKeyboard()};
    palette.append(b);
   }
  }
  return result;
 };
})();

// The installed UI knows only the original action icons. Reuse its key
// assignment, swap, drag and persistence paths for the story pickup action.
(()=>{
 if(typeof controlArt!=='function'||typeof updateExtraSlots!=='function')return;
 const url='gear/pickup.webp';
 const original=controlArt;
 controlArt=function(id){return id==='pickup'?{label:'줍기',icon:url}:original(id)};
 const keyboard=renderKeyboard;
 renderKeyboard=function(...args){
  const result=keyboard.apply(this,args);
  const board=$('bindingRows');
  if(menuOpen==='settings'){
   const palette=board.querySelector('.key-palette');
   if(palette){
    const b=document.createElement('button'),img=document.createElement('img');
    img.src=url;img.alt='';b.type='button';b.title='줍기';b.append(img,'줍기');
    dragControl(b,'pickup');
    b.onclick=()=>{selectedQuickSkill='pickup';renderKeyboard()};
    palette.append(b);
   }
  }
  if(menuOpen==='skills'&&['rock','punch'].includes(selectedQuickSkill)){
   const hint=board.querySelector('.keyboard-hint');
   if(hint)hint.textContent=ACTION_NAMES[selectedQuickSkill]+' · 퀵슬롯에 쓸 빈 키를 누르세요.';
   for(const b of board.querySelectorAll('.key-cap')){
    if(!controlOnKey(b.dataset.code)&&quickButtons.some(tile=>tile.dataset.code===b.dataset.code))
     b.classList.add('ll-free-key');
   }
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
