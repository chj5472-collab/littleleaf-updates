'use strict';
// Present the values the game has already calculated. Do not dispatch actions,
// start timers or replace slots (the lessons rebuild and clone them).
(()=>{
 const root=document.documentElement,board=document.querySelector('#game .status.panel');
 const rack=$('quickRack'),stack=$('quickStack'),hp=$('hpBar'),mp=$('mpBar');
 if(!board||!hp||!mp||!rack||!stack||board.querySelector('.lc-face'))return;
 const face=document.createElement('canvas');
 face.className='lc-face';face.width=112;face.height=120;
 face.setAttribute('aria-hidden','true');face.hidden=true;board.append(face);
 const wide=window.matchMedia('(min-width: 901px) and (min-height: 541px)');
 let portrait;
 function current(o){
  return o&&o.player===p&&o.slot===activeCharacterSlot&&o.job===p.job&&o.second===p.secondJob&&
   o.weapon===p.equipment?.weapon&&o.armor===p.equipment?.armor&&o.gender===custom.gender&&
   o.style===custom.style&&o.hair===custom.hair&&o.outfit===custom.outfit;
 }
 function updateFace(){
  if(!wide.matches||current(portrait)||typeof drawCharacterFront!=='function'||
     typeof characterFrontImages!=='function')return;
  const o=portrait={player:p,slot:activeCharacterSlot,job:p.job,second:p.secondJob,
   weapon:p.equipment?.weapon,armor:p.equipment?.armor,gender:custom.gender,
   style:custom.style,hair:custom.hair,outfit:custom.outfit};
  face.hidden=true;
  const images=characterFrontImages();
  const draw=()=>{
   if(portrait!==o||!current(o)||!face.isConnected)return;
   if(images.length&&!images.some(img=>img.naturalWidth))return;
   const g=face.getContext('2d');
   if(!g)return;
   g.clearRect(0,0,112,120);g.imageSmoothingEnabled=true;
   // Crop the foot-anchored front portrait at the shoulders.
   drawCharacterFront(g,56,209,1.4);
   face.hidden=false;
  };
  const waiting=images.filter(image=>!image.complete);
  if(!waiting.length){draw();return}
  Promise.allSettled(waiting.map(image=>image.decode())).then(draw);
 }
 const actions={'왼쪽 이동':'←','오른쪽 이동':'→','점프':'점프','포탈 이동 / 아랫점프':'↓',
  '스킬창':'스킬','장비창':'장비','인벤토리':'가방','스탯창':'스탯','설정창':'설정'};
 const cells=new WeakMap();
 const fixed=rack.querySelectorAll('.quickbar .slot');
 function mark(node,name,value){
  if(node.dataset[name]!==value)node.dataset[name]=value;
 }
 function decorate(button){
  let row=cells.get(button);
  if(!row){
   row={icon:button.querySelector('img'),state:button.querySelector('.slot-state'),
    rank:button.querySelector('.slot-rank'),key:button.querySelector('kbd')};
   cells.set(button,row);
  }
  const label=button.title,number=row.rank.textContent,text=row.state.textContent;
  const hidden=row.icon.hidden,locked=button.classList.contains('locked'),code=row.key.textContent;
  if(row.title===label&&row.number===number&&row.text===text&&row.hidden===hidden&&
     row.locked===locked&&row.code===code)return;
  // Context actions such as 회수 and 총공격 take priority over a cooldown.
  const command=hidden?actions[label.split(' · ')[0]]||'':'';
  const state=locked?'locked':hidden?(command?'command':'empty'):
   text?(Number.isFinite(Number(text))?'cooldown':'follow'):
   number==='0'?'depleted':'normal';
  mark(button,'lcState',state);
  mark(button,'lcCommand',command);
  mark(button,'lcKey',code.length>3?'long':'short');
  mark(button,'lcWide',text.length>3?'yes':'no');
  mark(button,'lcTally',number?'yes':'no');
  row.title=label;row.text=text;row.number=number;row.hidden=hidden;row.locked=locked;row.code=code;
 }
 function display(){
  if(!started||window.leafLoading||document.hidden||!root.classList.contains('leaf-parchment'))return;
  // Inline percentages are written by hud(), including level and buff changes.
  // No layout reads, further HP/MP calculations or changes to the shield text.
  const health=parseFloat(hp.style.width),mana=parseFloat(mp.style.width);
  mark(board,'lcHealth',health<=25?'low':'normal');
  mark(board,'lcMana',mana<=0?'empty':'normal');
  updateFace();
  if(!stack.contains(rack))return;
  for(const b of fixed)decorate(b);
  for(const b of quickButtons)decorate(b);
 }
 const original=updateQuickbar;
 updateQuickbar=function(...args){
  const result=original.apply(this,args);
  display();
  return result;
 };
})();
