
'use strict';
// Device preferences only. Menu content and character saves remain owned by the game.
window.LeafDisplay=(()=>{
 const key='little-leaf.story.display.v1',sizes=[85,90,100,110,120];
 let saved;
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 const prefs={size:sizes.includes(saved?.size)?saved.size:100,damage:saved?.damage!==false,
  notices:saved?.notices!==false,positions:{...saved?.positions}};
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}};
 const clamp=(n,max)=>Math.max(0,Math.min(n,Math.max(0,max)));
 function position(rect,w,h,x,y){
  return [clamp(rect.left+x,w-rect.width)-rect.left,clamp(rect.top+y,h-rect.height)-rect.top];
 }
 const api={refresh(){
  document.querySelectorAll('[data-bind]').forEach(node=>{node.textContent=keyName(bindings[node.dataset.bind])||'미지정'});
  if(dialog.open)help.textContent=hint();
  schedule();
 },get damage(){return prefs.damage},get notices(){return prefs.notices},position};
 const main=document.querySelector('#menuBackdrop .game-window'),options=document.getElementById('settings-options');
 if(!main||!options)return api;
 const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
 const open=make('button','화면 설정'),dialog=make('dialog',''),title=make('strong','화면 설정');
 options.append(open);dialog.className='leaf-display';dialog.setAttribute('aria-label','화면 설정');
 const size=make('select',''),label=make('label','창 크기');
 for(const n of sizes)size.add(new Option(n+'%',n));
 const full=make('button','전체화면으로 전환'),note=make('p','');
 full.type='button';note.className='leaf-fullscreen-note';
 note.setAttribute('role','status');note.hidden=true;
 // Electron handles F11 at the window level. The settings button uses
 // the Fullscreen API so installed V4 launchers can receive this change.
 function syncScreen(){
  const htmlFull=!!document.fullscreenElement;
  const nativeFull=!htmlFull&&(window.matchMedia?.('(display-mode: fullscreen)').matches||
   (window.location?.protocol==='leaf:'&&window.screen&&innerWidth===screen.width&&innerHeight===screen.height));
  full.hidden=!!nativeFull;
  full.textContent=htmlFull?'창 모드로 전환':'전체화면으로 전환';
  note.textContent=nativeFull?'전체화면 사용 중 · F11로 창 모드 전환':'';
  note.hidden=!nativeFull;
 }
 full.onclick=async()=>{
  full.disabled=true;
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
   syncScreen();
  }catch{
   note.textContent='F11 키로 전체화면과 창 모드를 전환할 수 있어요.';
   note.hidden=false;
  }finally{full.disabled=false}
 };
 document.addEventListener('fullscreenchange',syncScreen);
 window.addEventListener('resize',()=>{if(dialog.open)syncScreen()});
 size.value=prefs.size;label.append(size);dialog.append(title,full,note,label);
 for(const [id,name] of [['damage','피해 숫자'],['notices','사냥·획득 알림']]){
  const line=make('label',name),check=make('input','');check.type='checkbox';check.checked=prefs[id];
  check.onchange=()=>{prefs[id]=check.checked;persist();
   if(id==='notices')document.documentElement.classList.toggle('leaf-muted-log',!prefs.notices)};
  line.append(check);dialog.append(line);
 }
 const reset=make('button','창 위치 초기화'),done=make('button','닫기'),help=make('small','');
 dialog.append(help,reset,done);document.body.append(dialog);
 const hint=()=>['equipment','inventory','skills','questLog','pickup'].map((k,i)=>
  ['장비','가방','스킬','퀘스트','줍기'][i]+' '+(keyName(bindings[k])||'미지정')).join('  ·  ');
 open.onclick=()=>{
  syncScreen();
  help.textContent=hint();
  if(dialog.open)return;
  if(window.LeafWindows)window.LeafWindows.show(dialog,()=>dialog.close());
  else dialog.showModal();
 };
 done.onclick=()=>dialog.close();
 dialog.onkeydown=e=>{if(!window.LeafWindows)e.stopPropagation()};
 dialog.onclose=()=>open.focus({preventScroll:true});
 const selector='[data-leaf-panel],dialog[data-leaf-float][open],dialog.lfw[open],dialog.ljb-dialog[open],dialog.leaf-display[open]';
 const offsets=new WeakMap();
 const id=node=>node.dataset.leafPanel||node.dataset.leafFloat||(node===main?String(menuOpen)+(inventoryTab==='도감'&&menuOpen==='inventory'?'-book':''):node.className.split(' ')[0]);
 function move(node,x,y){
  const r=node.getBoundingClientRect(),[ox,oy]=offsets.get(node)||[0,0],z=Number(node.style.zoom)||1;
  const delta=position({left:r.left-ox,top:r.top-oy,width:r.width,height:r.height},innerWidth,innerHeight,x,y);
  offsets.set(node,delta);node.style.translate=delta.map(v=>v/z+'px').join(' ');
  return delta;
 }
 function layout(node){
  if(!node.getClientRects().length)return;
  const z=prefs.size/100;
  node.style.zoom=String(z);
  node.style.maxWidth=Math.floor((innerWidth-10)/z)+'px';
  node.style.maxHeight=Math.floor((innerHeight-10)/z)+'px';
  const defaults={inventory:[95,32],character:[-95,-30],skills:[0,-54],journal:[-55,45]};
  const pos=prefs.positions[id(node)]||defaults[id(node)];
  move(node,...(Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite)?pos:[0,0]));
 }
 let pending=false;
 function schedule(){
  if(pending)return;
  pending=true;requestAnimationFrame(()=>{
   pending=false;layout(main);document.querySelectorAll(selector).forEach(layout);
   const head=main.querySelector('#windowEyebrow');
   const action=({character:'equipment',inventory:'inventory',skills:'skills',questLog:'questLog'})[menuOpen];
   if(head&&action){head.dataset.shortcut=keyName(bindings[action])||'미지정'}
   else if(head)delete head.dataset.shortcut;
  });
 }
 size.onchange=()=>{prefs.size=Number(size.value);persist();schedule()};
 reset.onclick=()=>{prefs.positions={};persist();schedule()};
 const observer=new MutationObserver(changes=>{
  if(changes.some(c=>c.type==='childList'?Array.from(c.addedNodes).some(n=>n.matches?.(selector)):
    c.oldValue!==c.target.getAttribute(c.attributeName)))schedule();
 });
 observer.observe(main.parentElement,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden','open']});
 observer.observe(document.body,{childList:true,attributes:true,attributeFilter:['open'],attributeOldValue:true,subtree:true});

 window.addEventListener('resize',schedule);
 document.addEventListener('toggle',e=>{if(e.target.matches?.(selector))schedule()},true);
 document.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('.window-header,dialog[data-leaf-float]>header,#jrwin>header,.lfw header,.ljb-dialog-head,.leaf-display>strong');
  if(!handle||e.button!==0||!e.isPrimary||e.target.closest('button,input,select,a'))return;
  const node=handle.closest('dialog,.game-window');
  if(!node||node!==main&&!node.matches(selector))return;
  const [ox,oy]=offsets.get(node)||[0,0],name=id(node);
  handle.setPointerCapture(e.pointerId);
  handle.onpointermove=m=>{
   if(m.pointerId===e.pointerId&&name===id(node))prefs.positions[name]=move(node,ox+m.clientX-e.clientX,oy+m.clientY-e.clientY);
  };
  handle.onlostpointercapture=()=>{handle.onpointermove=null;persist()};
 },true);
 window.addEventListener('keydown',e=>{
  if(e.code!=='Escape'||e.defaultPrevented||typeof capturing!=='undefined'&&capturing)return;
  if(e.repeat){e.stopImmediatePropagation();e.preventDefault();return}
  if(document.querySelector('.ll-gear-tip[data-pinned="true"],.lb-edit:popover-open'))return;
  const top=Array.from(document.querySelectorAll('dialog[open]')).reverse().find(n=>n.matches(':modal'));
  if(!top||!top.matches(selector))return;
  e.stopImmediatePropagation();e.preventDefault();
  if(top.dispatchEvent(new Event('cancel',{cancelable:true})))top.close();
 },true);
 document.documentElement.classList.toggle('leaf-muted-log',!prefs.notices);
 schedule();return api;
})();
