'use strict';
(()=>{
 const nav=['Insert','Home','PageUp','Delete','End','PageDown'];
 keyboardRows.push(nav.slice(0,3),nav.slice(3));
 const originalSlots=renderExtraSlots;
 renderExtraSlots=function(){
  originalSlots();
  const group=document.createElement('div');
  group.className='leaf-navigation';
  for(const code of nav){
   const b=quickButtons[0].cloneNode(true);
   b.dataset.code=code;
   b.querySelector('kbd').textContent=keyName(code);
   group.append(b);quickButtons.push(b);
  }
  $('extraQuickbar').append(group);
  updateExtraSlots();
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
  if(!items.length||characterTab!=='Equipment')return;
  const details=$('characterDetails'),owner=p,slot=activeCharacterSlot,a=p.story;
  const worn=items.find(i=>i.uid===p.gear.equipped?.blade);
  const tile=details.querySelector('.equip-tile.weapon');
  if(worn&&tile){
   tile.querySelector('span').textContent='무쇠 단검';
   tile.classList.add('equipped');
  }
  const training=a?.id==='knife'&&a.status==='active'&&!a.count;
  if(!training&&a?.status==='active'&&['farm','gear'].includes(a.id))return;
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
 // Practice slots live only in quest progress, separate from gear, claims and combat.
 const character=refreshCharacter;
 refreshCharacter=function(){
  character();showKnife();
  if(!p.story||!Story.match()||p.story.status!=='active')return;
  const id=p.story.id,stats=id==='stat',done=!!p.story.count;
  if(!['gear','stat'].includes(id)||stats!==(characterTab==='Stats'))return;
  const panel=document.createElement('div');
  panel.className='leaf-practice';
  $('characterDetails').prepend(panel);
  const finish=()=>{Story.practice(id);closeMenu()};
  if(stats){
   panel.textContent='내 체력과 공격력을 아래에서 확인해 보세요.';
   if(!done)panel.append(button('확인했어요',finish));
  }else if(id==='gear'){
   panel.textContent='훈련용 무기 · 공격력이 높은 쪽을 고르세요.';
   panel.append(button('나무 검 +1',()=>{panel.firstChild.textContent='공격력 보너스가 더 큰 무기를 찾아보세요.'}),button('무쇠 단검 +4',finish));
  }
 };
 const open=openMenu;
 openMenu=function(type,...args){
  if(type==='inventory'&&Story.lesson()?.[0]==='inventory')inventoryTab=p.story.id==='heal'?'소비':'장비';
  const learn=type==='skills'&&needsRock();
  if(learn)skillTab='adventurer';
  open(type,...args);
  if(learn&&menuOpen==='skills')$('card-rock').scrollIntoView({block:'nearest'});
 };
 const refresh=refreshMenus;
 refreshMenus=function(){
  refresh();
  const training=needsRock();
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
 const defaults={basic:'KeyX',rock:'KeyZ',punch:'KeyC',highJump:'KeyV',potion:'KeyH'};
 const names={basic:'기본 공격',rock:'돌 던지기',punch:'정권지르기',highJump:'하이점프',potion:'물약'};
 let notice;
 function begin(){
  p.directKeys=true;p.story.hotbar={};
  quickConfig.slots=[];
  for(const id in defaults)bindings[id]=null;
  renderExtraSlots();
 }
 function learn(id){
  if(!p.story||p.job||!Object.hasOwn(defaults,id)||p.story.hotbar?.[id])return;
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
  const tile=quickButtons.find(b=>controlOnKey(b.dataset.code)===id),code=tile?.dataset.code||bindings[id];
  const line=document.createElement('div');line.className='leaf-key-note';
  line.textContent=names[id]+' · '+(code?keyName(code)+' 키로 사용':'스킬창에서 키 지정')+
    (tile?' · 퀵슬롯에 등록됨':' · 스킬창에서 키 변경');
  $('quickStack').append(line);
  tile?.animate([{outline:'3px solid #ffdc69'},{outline:'3px solid transparent'}],{duration:850,iterations:5});
  setTimeout(()=>line.remove(),4800);
 }
 return {begin,learn,show};
})();
