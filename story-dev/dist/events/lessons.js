'use strict';
(()=>{
 const nav=['Insert','Home','PageUp','Delete','End','PageDown'];
 const utility=['ControlLeft','AltLeft','ShiftLeft','CapsLock','Tab','Backquote'];
 const pad=[7,8,9,4,5,6,1,2,3,0].map(n=>'Numpad'+n);
 // The settings and skill palettes remain complete even if a HUD group is hidden.
 keyboardRows.push(nav.slice(0,3),nav.slice(3),utility.slice(0,3),utility.slice(3),
  ['ControlRight','AltRight','ShiftRight'],pad.slice(0,3),pad.slice(3,6),pad.slice(6,9),
  ['Numpad0','NumpadDecimal','NumpadEnter'],['NumpadDivide','NumpadMultiply','NumpadSubtract','NumpadAdd']);
 const prefKey='little-leaf.story.quick-groups.v1';
 const groups=[['main','기본','1~6 · Q~Y · A~H · Z~N'],['nav','편집 키','Ins · Home · PgUp · Del · End · PgDn'],
  ['utility','특수 키','Ctrl · Alt · Shift · Caps · Tab · ~'],['pad','숫자패드','오른쪽 숫자 0~9']];
 let prefs={};
 try{const saved=JSON.parse(localStorage.getItem(prefKey));if(saved&&typeof saved==='object')prefs=saved}catch{}
 const bar=$('extraQuickbar'),rack=$('quickRack');
 function visibility(){
  for(const node of bar.querySelectorAll('[data-quick-group]'))node.hidden=prefs[node.dataset.quickGroup]===false;
  bar.querySelector('.leaf-left-keys').hidden=prefs.nav===false&&prefs.utility===false;
  rack.classList.toggle('leaf-no-keys',groups.every(([id])=>prefs[id]===false));
 }
 const panel=document.createElement('fieldset');
 panel.className='leaf-quick-options';
 const legend=document.createElement('legend');legend.textContent='화면에 표시할 퀵슬롯';panel.append(legend);
 for(const [id,title,description] of groups){
  const row=document.createElement('label'),input=document.createElement('input'),note=document.createElement('small');
  input.type='checkbox';input.checked=prefs[id]!==false;input.dataset.group=id;
  input.onchange=()=>{
   prefs[id]=input.checked;visibility();
   try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}
  };
  note.textContent=description;row.append(input,title,note);panel.append(row);
 }
 const help=document.createElement('small');help.textContent='숨긴 구역의 단축키도 계속 사용할 수 있어요.';
 panel.append(help);$('settings-quickbar').append(panel);
 const originalSlots=renderExtraSlots;
 renderExtraSlots=function(){
  originalSlots();
  const sample=quickButtons[0];
  if(!sample)return;
  const left=document.createElement('div');left.className='leaf-left-keys';
  function group(id,codes,parent){
   const section=document.createElement('div');section.dataset.quickGroup=id;
   section.className='leaf-quick-group';section.setAttribute('role','group');
   section.setAttribute('aria-label',groups.find(g=>g[0]===id)[1]);
   for(const code of codes){
    const b=document.createElement('div');b.className='slot';b.dataset.code=code;
    b.innerHTML='<kbd></kbd><img alt="" hidden><span class="slot-state"></span><span class="slot-rank"></span>';
    b.querySelector('kbd').textContent=keyName(code);
    section.append(b);quickButtons.push(b);
   }
   parent.append(section);return section;
  }
  const main=group('main',[],bar);main.append(...quickButtons);
  group('nav',nav,left);group('utility',utility,left);bar.prepend(left);
  group('pad',pad,bar);
  bar.classList.add('leaf-clusters');
  visibility();updateExtraSlots();
 };
 renderExtraSlots();

 function button(label,run){
  const b=document.createElement('button');
  b.className='leaf-action';b.type='button';b.textContent=label;b.onclick=run;
  return b;
 }
 function knives(){
  return !p.job&&p.gear?.version===1&&Array.isArray(p.gear.inventory)?
   p.gear.inventory.filter(i=>i?.uid&&i.itemId==='iron_dagger'&&!i.pending):[];
 }
 function showKnife(){
  const items=knives();
  if(!items.length||characterTab!=='Equipment'||p.story?.id!=='knife')return;
  const details=$('characterDetails'),owner=p,slot=activeCharacterSlot,a=p.story;
  const worn=items.find(i=>i.uid===p.gear.equipped?.blade);
  const tile=details.querySelector('.equip-tile.weapon');
  if(worn&&tile){
   tile.querySelector('span').textContent='무쇠 단검';
   tile.classList.add('equipped');
  }
  const training=a?.id==='knife'&&a.status==='active'&&!a.count;
  const item=training?items.find(i=>i.uid===a.knifeUid):worn||items[0];
  if(!item)return;
  const panel=document.createElement('div');
  panel.className='leaf-practice';
  panel.textContent=training?'던컨이 건넨 무쇠 단검':worn?'무쇠 단검 · 착용 중':'무쇠 단검';
  panel.append(button(training||!worn?'착용':'해제',()=>{
   if(p!==owner||p.story!==a||slot!==activeCharacterSlot||!panel.isConnected)return;
   if(Story.wearKnife(item.uid)){
    if(training)closeMenu();else refreshCharacter();
   }
  }));
  details.prepend(panel);
 }
 const inventory=refreshInventory;
 refreshInventory=function(){
  inventory();
  const details=$('inventoryDetails');
  if(inventoryTab==='장비'&&knives().length){
   const list=details.querySelector('.inventory-list');
   list.querySelector('.inventory-empty')?.remove();
   for(const i of knives())renderInventoryItem(list,'무쇠 단검',p.gear.equipped?.blade===i.uid?'착용 중':'장비창에서 착용','','iron_dagger');
  }
  if(inventoryTab==='소비'){
   const row=details.querySelector('.gear-row');
   if(!row)return;
   const use=button('사용',()=>{
    if(!p.potions||p.hp>=maxHP()&&p.mp>=maxMP())return;
    closeMenu();potion()
   });
   use.disabled=!p.potions||p.hp>=maxHP()&&p.mp>=maxMP();
   row.append(use);
  }else if(p.story?.id==='heal'&&Story.lesson()){
   details.querySelectorAll('.skill-tab')[1].classList.add('leaf-focus');
  }
 };
 const character=refreshCharacter;
 refreshCharacter=function(){
  character();showKnife();
  const a=p.story;
  if(a?.id!=='stat'||!window.LeafChapter?.on()||menuOpen!=='character'||!Story.match()||
     a.status!=='active'||a.count||!availableStats())return;
  const panel=document.createElement('div');
  panel.className='leaf-practice';
  panel.textContent='수련 포인트 1점 · 투자는 선택이에요.';
  for(const [id,label] of [['vigor','체력 +1'],['spirit','정신 +1']]){
   panel.append(button(label,()=>{
    if(p.story!==a||a.count||menuOpen!=='character'||!Story.match())return;
    if(investStat(id))closeMenu();
   }));
  }
  $('characterDetails').prepend(panel);
 };
 const open=openMenu;
 openMenu=function(type,...args){
  if(type==='inventory'&&inventoryTab!=='도감'&&Story.lesson()?.[0]==='inventory')inventoryTab=['heal','miaMana'].includes(p.story.id)?'소비':'장비';
  const learn=type==='skills'&&(needsRock()||window.LeafHotbar?.needsSlot('rock'));
  if(learn)skillTab='adventurer';
  open(type,...args);
  if(learn&&(menuOpen==='skills'||window.LeafWindows?.has('skills')))$('card-rock').scrollIntoView({block:'nearest'});
 };
 const refresh=refreshMenus;
 refreshMenus=function(){
  refresh();
  const training=needsRock()||window.LeafHotbar?.needsSlot('rock');
  $('card-rock').classList.toggle('leaf-focus',training);
  if(training&&rockReserved())for(const id of ['punch','highJump']){
   const b=$('card-'+id)?.querySelector('.invest-button');
   if(b)b.disabled=true;
  }
 };
})();

// New adventurers unlock combat keys as they learn them. Keep movement, talk,
// menus and every existing character's assignments intact.
window.LeafHotbar=(()=>{
 const defaults={basic:'KeyX',rock:null,punch:null,highJump:'KeyV',potion:'Digit1'};
 const names={basic:'기본 공격',rock:'돌 던지기',punch:'정권지르기',highJump:'하이점프',potion:'물약'};
 let notice;
 function begin(){
  p.directKeys=true;p.story.hotbar={};
  quickConfig.slots=[];
  if(!bindings.pickup||bindings.pickup==='KeyE')bindings.pickup='KeyZ';
  for(const id in defaults)bindings[id]=null;
  renderExtraSlots();
 }
 function learn(id){
  if(!p.story||p.job||!Object.hasOwn(defaults,id)||p.story.hotbar?.[id])return;
  if(id==='rock'||id==='punch'){
   notice={player:p,id};updateExtraSlots();return;
  }
  if(!p.story.hotbar){notice={player:p,id};return}
  const codes=quickButtons.map(b=>b.dataset.code);
  const free=k=>!controlOnKey(k);
  if(!bindings[id]){
   const code=[defaults[id],...codes].find(free);
   if(code)swapBinding(id,code);
  }
  p.story.hotbar[id]=true;
  notice={player:p,id};updateExtraSlots();
 }
 function show(){
  if(!notice||menuOpen||Story.paused||window.leafLoading||!started)return;
  const {player,id}=notice;notice=null;
  if(player!==p)return;
  if(id==='rock'&&needsSlot(id))return;
  const tile=quickButtons.find(b=>controlOnKey(b.dataset.code)===id),code=tile?.dataset.code||bindings[id];
  const line=document.createElement('div');line.className='leaf-key-note';
  line.textContent=!code&&(id==='rock'||id==='punch')?
   names[id]+' 습득 · 스킬창에서 퀵슬롯 배치 → 원하는 키 선택':names[id]+' · '+(code?keyName(code)+' 키로 사용':'스킬창에서 키 지정')+
    (tile?' · 퀵슬롯에 등록됨':' · 스킬창에서 키 변경');
  $('quickStack').append(line);
  tile?.animate([{outline:'3px solid #ffdc69'},{outline:'3px solid transparent'}],{duration:850,iterations:5});
  setTimeout(()=>line.remove(),4800);
 }
 function assigned(id){
  return Object.values(bindings).some(code=>code&&controlOnKey(code)===id);
 }
 function needsSlot(id){
  return !!p.skills[id]&&!assigned(id)&&p.story?.status==='active'&&p.story.id==='stone';
 }
 return {begin,learn,show,assigned,needsSlot};
})();
