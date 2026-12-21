'use strict';
(()=>{
 const nav=['Insert','Home','PageUp','Delete','End','PageDown'];
 // Both skill and settings panels use the same native drag/drop renderer.
 const letters=row=>[...row].map(c=>'Key'+c);
 const pad=row=>[...row].map(n=>'Numpad'+n);
 keyboardRows.splice(0,keyboardRows.length,
  ['Escape'],
  ['Backquote',...[...'1234567890'].map(n=>'Digit'+n)],
  ['Tab',...letters('QWERTYUIOP')],
  ['CapsLock',...letters('ASDFGHJKL')],
  ['ShiftLeft',...letters('ZXCVBNM'),'ShiftRight'],
  ['ControlLeft','AltLeft','Space','AltRight','ControlRight'],
  nav.slice(0,3),nav.slice(3),['ArrowUp'],['ArrowLeft','ArrowDown','ArrowRight'],
  pad('789'),pad('456'),pad('123'),pad('0'));

 const leftKeys=['ControlLeft','AltLeft','ShiftLeft','CapsLock','Tab','Backquote'];
 // The four visibility flags only affect the field. Keep every binding live.
 const prefKey='little-leaf.story.hud-groups.v2';
 const groups=[
  ['main','기본 24칸','1~6 · Q~Y · A~H · Z~N'],
  ['nav','편집 키','Ins · Home · PgUp · Del · End · PgDn'],
  ['utility','특수 키','Ctrl · Alt · Shift · Caps · Tab · ~'],
  ['pad','숫자패드','오른쪽 숫자 0~9']
 ];
 let saved;
 try{saved=JSON.parse(localStorage.getItem(prefKey))}catch{}
 const shown=Object.fromEntries(groups.map(([id])=>[id,saved?.[id]!==false]));
 const sizeKey='little-leaf.story.hud-sizes.v1';
 const steps=[70,80,90,100,110,120,130,140,150];
 let sizes;
 try{sizes=JSON.parse(localStorage.getItem(sizeKey))}catch{}
 const percent=Object.fromEntries(groups.map(([id])=>[id,steps.includes(sizes?.[id])?sizes[id]:100]));
 const rack=$('quickRack'),bar=$('extraQuickbar');
 function applyGroups(){
  const side=bar.querySelector('.leaf-side-keys');
  const panes={nav:side.children[0],utility:side.children[1],
   main:bar.querySelector('.leaf-main-keys'),pad:bar.querySelector('.leaf-numpad')};
  for(const [id,pane] of Object.entries(panes)){
   pane.hidden=!shown[id];
   pane.style.setProperty('--ll-scale',String(percent[id]/100));
  }
  side.hidden=!shown.nav&&!shown.utility;
  // Only the wider of the two stacked panels counts toward the width limit.
  const scale=id=>shown[id]?percent[id]/100:0;
  const columns=6*scale('main')+3*Math.max(scale('nav'),scale('utility'))+3*scale('pad');
  bar.style.setProperty('--ll-columns',String(Math.max(1,columns)));
  rack.classList.toggle('ll-no-groups',!shown.main&&!shown.pad&&side.hidden);
  $('quickbarRows').disabled=!shown.main;
 }
 const options=document.createElement('fieldset');
 options.className='ll-slot-groups';
 const legend=document.createElement('legend');legend.textContent='퀵슬롯 표시 및 크기';options.append(legend);
 for(const [id,title,detail] of groups){
  const row=document.createElement('label'),box=document.createElement('input'),note=document.createElement('small');
  box.type='checkbox';box.checked=shown[id];box.dataset.group=id;
  box.onchange=()=>{
   shown[id]=box.checked;applyGroups();
   try{localStorage.setItem(prefKey,JSON.stringify(shown))}catch{}
  };
  const line=document.createElement('div'),size=document.createElement('select');
  line.className='ll-size-row';
  size.setAttribute('aria-label',title+' 크기');
  size.dataset.group=id;
  for(const value of steps)size.add(new Option(value+'%',String(value)));
  size.value=String(percent[id]);
  size.onchange=()=>{
   percent[id]=Number(size.value);
   applyGroups();
   try{localStorage.setItem(sizeKey,JSON.stringify(percent))}catch{}
  };
  note.textContent=detail;row.append(box,title,note);line.append(row,size);options.append(line);
 }
 const hint=document.createElement('small');
 hint.textContent='숨긴 퀵슬롯의 단축키도 계속 사용할 수 있어요.';
 options.append(hint);$('settings-quickbar').append(options);
 const transparencyKey='little-leaf.story.hud-transparency.v1';
 const shade=document.createElement('label'),slider=document.createElement('input'),value=document.createElement('span');
 shade.className='ll-slot-shade';
 slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.value='40';
 slider.setAttribute('aria-label','퀵슬롯 배경 투명도');
 try{
  const stored=localStorage.getItem(transparencyKey);
  if(stored!==null&&/^\d{1,3}$/.test(stored)&&Number(stored)<=100)slider.value=stored;
 }catch{}
 function updateShade(){
  const t=Number(slider.value);
  value.textContent=t+'%';
  slider.setAttribute('aria-valuetext',value.textContent);
  // Keep the original gradient at 40% and reach solid / clear at both ends.
  const alpha=a=>t<=40?1-(1-a/255)*t/40:(a/255)*(100-t)/60;
  for(const a of [153,168,117,133,128])rack.style.setProperty('--ll-bg-'+a,String(alpha(a)));
 }
 slider.oninput=updateShade;
 slider.onchange=()=>{
  updateShade();
  try{localStorage.setItem(transparencyKey,slider.value)}catch{}
 };
 shade.append('배경 투명도',slider,value);
 options.before(shade);
 updateShade();
 const originalSlots=renderExtraSlots;
 renderExtraSlots=function(){
  originalSlots();
  function cluster(label,codes,isPad=false){
   const group=document.createElement('div');
   group.className=isPad?'leaf-numpad':'leaf-navigation';
   group.setAttribute('role','group');group.setAttribute('aria-label',label);
   for(const code of codes){
    const b=quickButtons[0].cloneNode(true);
    b.dataset.code=code;
    b.querySelector('kbd').textContent=isPad?code.slice(-1):keyName(code);
    group.append(b);quickButtons.push(b);
   }
   return group;
  }
  // Move the native slots, keeping their listeners and quickButtons order.
  const main=document.createElement('div');
  main.className='leaf-main-keys';
  main.append(...quickButtons);
  const side=document.createElement('div');
  side.className='leaf-side-keys';
  side.append(cluster('편집 키',nav),cluster('왼쪽 특수 키',leftKeys));
  bar.append(side,main,cluster('숫자패드',pad('7894561230'),true));
  applyGroups();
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
