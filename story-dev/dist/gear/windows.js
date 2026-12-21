'use strict';
// Keep each original panel (including its bound handlers) in exactly one frame.
// menuOpen is the legacy modal lock. Use it only while dispatching panel actions.
window.LeafWindows=(()=>{
 const dock=$('menuBackdrop'),main=dock.querySelector('.game-window');
 const names={character:'장비 · 스탯',inventory:'인벤토리',skills:'스킬',settings:'설정'};
 const nativeOpen=openMenu,nativeClose=closeMenu,frames=new Map(),stack=new Map();
 const panel=t=>$(t+'Panel');
 const floating=t=>Object.hasOwn(names,t);
 const has=t=>stack.has(frames.get(t));
 const visible=n=>n.isConnected&&(n.tagName==='DIALOG'?n.open:!n.hidden);
 function front(node){
  const info=stack.get(node);if(!info)return;
  stack.delete(node);stack.set(node,info);
  let z=1000;
  for(const n of stack.keys())n.style.zIndex=String(++z);
 }
 function track(node,close,valid){
  stack.set(node,{hero:p,slot:activeCharacterSlot,close,valid});front(node);
 }
 function show(node,close,valid){
  node.dataset.leafFloat=node.id||node.classList[0]||node.getAttribute('aria-label')||'book';
  node.show();track(node,close,valid);
 }
 function scope(type,fn){
  const prev=menuOpen;menuOpen=type;
  try{return fn()}finally{if(menuOpen===type)menuOpen=prev}
 }
 let updating=false;
 function refresh(){
  if(updating||!has('character')&&!has('inventory'))return;
  updating=true;
  queueMicrotask(()=>{try{refreshOpen()}finally{updating=false}});
 }
 function refreshOpen(){
  for(const type of ['inventory','character']){
   if(has(type)&&stack.get(frames.get(type)).hero===p&&!panel(type).querySelector('dialog[open]'))
    scope(type,()=>type==='inventory'?refreshInventory():refreshCharacter());
  }
 }
 function hide(type){
  const frame=frames.get(type),item=stack.get(frame);if(!stack.delete(frame))return;
  for(const d of frame.querySelectorAll('dialog[open]'))d.dispatchEvent(new Event('cancel',{cancelable:true}));
  if(type==='character')window.LeafJobBoard?.reset();
  if(type==='skills'){selectedQuickSkill=null;$('quickStack').append($('quickRack'))}
  if(type==='settings'){$('resetConfirmation').hidden=true;capturing=null;selectedQuickSkill=null}
  if(type==='inventory'&&inventoryTab==='도감')inventoryTab='장비';
  panel(type).hidden=frame.hidden=true;
  if(menuOpen===type)menuOpen=null;
  if(![...frames.values()].some(n=>stack.has(n))){
   dock.hidden=true;dock.classList.remove('leaf-desktop');main.hidden=false;
  }
  if(started)$('world').focus({preventScroll:true});
  if(item.statLesson&&started&&!window.leafLoading&&p.hp>0&&item.hero===p&&
     item.slot===activeCharacterSlot&&item.statLesson===p.story)Story.practice('stat');
 }
 function create(type){
  const node=document.createElement('section');
  node.className='game-window'+(type==='settings'?' settings-window':'');
  node.dataset.leafPanel=type;node.tabIndex=-1;
  node.setAttribute('role','dialog');node.setAttribute('aria-label',names[type]);
  node.innerHTML='<header class="window-header"><div><span class="eyebrow">LITTLE LEAF</span><h2></h2></div><button class="close-button" aria-label="창 닫기">×</button></header>';
  node.querySelector('button').onclick=()=>hide(type);
  node.append(panel(type));dock.append(node);frames.set(type,node);
  return node;
 }
 function open(type){
  if(!started||Story.paused||window.leafLoading||menuOpen&&!floating(menuOpen))return;
  if(type==='skills'&&started&&p?.story?.id==='stone'&&p.story.status==='active'&&(!p.skills.rock||window.LeafHotbar?.needsSlot('rock')))skillTab='adventurer';
  const node=frames.get(type)||create(type);
  if(type!=='settings')capturing=null;
  main.hidden=true;dock.classList.add('leaf-desktop');
  dock.hidden=node.hidden=panel(type).hidden=false;
  $('touchSkillList').hidden=true;
  track(node,()=>hide(type));
  // A refresh or a window left open before accepting the lesson doesn't count.
  if(type==='character'&&p.story?.id==='stat'&&Story.lesson())stack.get(node).statLesson=p.story;
  scope(type,()=>{
   if(type==='settings')showSettingsCategory(null);
   else refreshMenus();
   node.querySelector('h2').textContent=
    type==='inventory'&&inventoryTab==='도감'?'도감':names[type]});
  node.focus({preventScroll:true});
 }
 openMenu=function(type,...args){
  if(type==='inventory'&&has(type)&&inventoryTab==='도감'){
   inventoryTab='장비';return open(type);
  }
  if(floating(type))return has(type)?hide(type):open(type);
  for(const t of frames.keys())if(has(t))hide(t);
  return nativeOpen.call(this,type,...args);
 };
 closeMenu=function(...args){
  if(has(menuOpen))return hide(menuOpen);
  if(!menuOpen&&dock.classList.contains('leaf-desktop'))return;
  return nativeClose.apply(this,args);
 };
 // Native click, drag and binding handlers verify the originating panel type.
 // Release on bubble, or at the next field boundary for stopped events.
 const release=()=>{if(floating(menuOpen))menuOpen=null};
 for(const name of ['pointerdown','pointerup','pointerover','pointerenter','pointermove','click','dblclick',
  'contextmenu','input','change','dragstart','dragover','drop','dragend','focusin','mouseover','mouseenter']){
  document.addEventListener(name,e=>{
   if(!stack.size||menuOpen&&!floating(menuOpen))return;
   const n=e.target.closest?.('[data-leaf-panel],[data-leaf-float]');
   if(n&&stack.has(n)){
    if(name==='pointerdown')front(n);
    menuOpen=n.dataset.leafPanel||null;
   }else release();
  },true);
  document.addEventListener(name,release);
 }
 // The engine finishes drops on window after the panel's pointerup has bubbled.
 // Re-enter the owner so refreshMenus redraws the keyboard immediately.
 const place=placeKeyboardControl;
 placeKeyboardControl=function(id,code){
  const owner=$('bindingRows').closest('[data-leaf-panel]')?.dataset.leafPanel;
  if(owner&&has(owner))return scope(owner,()=>place(id,code));
  return place(id,code);
 };
 function tick(){
  // A drop ends on window, after the panel's bubbling handler releases menuOpen.
  // Refresh the keyboard in the skill frame once the native assignment is saved.
  window.LeafTradeGuide?.tick();
  if(window.LeafRockGuide?.tick()&&has('skills'))scope('skills',refreshMenus);
  if(!stack.size)return;
  release();
  for(const [node,item] of stack){
   if(!visible(node)){stack.delete(node);continue}
   if(!started||p!==item.hero||activeCharacterSlot!==item.slot||p.hp<=0||item.valid&&!item.valid()){
    item.close();stack.delete(node);
   }
  }
 }
 window.addEventListener('keydown',e=>{
  if(!stack.size)return;
  release();
  if(capturing||Story.paused)return;
  if(e.code==='Enter'&&e.target?.closest?.('.lc-search input')&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();e.target.blur();return}
  if(e.code==='Escape'&&document.querySelector('dialog:modal'))return;
  if(e.code==='Escape'&&!document.querySelector('.ll-gear-tip[data-pinned="true"],.lb-edit:popover-open')){
   const top=[...stack].reverse().find(([node])=>visible(node));
   if(top){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(top[0]===frames.get('settings')&&settingsCategory==='quickbar'){
     scope('settings',()=>showSettingsCategory('options'));
     $('settingsTab-quickbar').focus({preventScroll:true});
     return;
    }
    top[1].close();stack.delete(top[0]);
   }
  }else if(e.target?.closest?.('input,textarea,[contenteditable="true"]')||
    e.target?.matches?.('select')&&['ArrowUp','ArrowDown','Space','Enter'].includes(e.code)){
   e.stopImmediatePropagation();
  }
 },true);
 return Object.freeze({show,open,hide,has,tick,refresh});
})();
