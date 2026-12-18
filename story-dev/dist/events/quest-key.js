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
