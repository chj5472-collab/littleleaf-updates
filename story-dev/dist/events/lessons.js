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
 const inventory=refreshInventory;
 refreshInventory=function(){
  inventory();
  const details=$('inventoryDetails');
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
  character();
  if(!p.story||!Story.match()||p.story.status!=='active')return;
  const id=p.story.id,stats=id==='stat',done=!!p.story.count;
  if(!['farm','knife','gear','stat'].includes(id)||stats!==(characterTab==='Stats'))return;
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
  }else{
   const item=id==='farm'?'호미':'무쇠 단검';
   const equipped=id==='farm'?p.story.hoe:done;
   panel.textContent='착용 연습 · '+item+(equipped?' 장착 중':'');
   if(!equipped)panel.append(button('착용',finish));
   else{
    const tile=panel.parentNode.querySelector('.equip-tile.weapon:not(.equipped)');
    if(tile){
     tile.querySelector('strong').textContent='연습 장비';
     tile.querySelector('span').textContent=item;
     tile.classList.add('equipped');
    }
   }
  }
 };
 const open=openMenu;
 openMenu=function(type,...args){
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
