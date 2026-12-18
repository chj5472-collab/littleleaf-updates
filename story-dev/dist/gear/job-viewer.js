'use strict';
(()=>{
 const db=window.LeafJobSheets,composer=window.LeafJobLayers,$=id=>document.getElementById(id);
 const jobs={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'};
 const kits={
  warrior:{greatsword:'거대한 대검',dualBlades:'쌍검',swordShield:'검과 방패'},
  mage:{staff:'수련용 지팡이',spellbook:'마법서',distanceStaff:'디스턴스 스태프',orb:'마력 보주'},
  archer:{shortbow:'단궁',longbow:'장궁',crossbow:'쇠뇌'},
  fighter:{handWrap:'맨손붕대',leatherFist:'가죽장갑',ironFist:'철장갑'}
 };
 const names={
  idle:'대기',belt:'대기 · 허리띠',walk:'걷기',basic:'기본 공격',down:'기본 공격 · 내려베기',up:'기본 공격 · 올려베기',
  slash:'기본 공격 · 베기',thrust:'기본 공격 · 찌르기',jump:'점프',punch:'정권지르기',rock:'돌 던지기',
  motion:'피격',skills:'하이점프',doubleAttack:'더블 어택',double:'더블 어택',mega:'메가 슬래쉬',megaSlash:'메가 슬래쉬',
  ironGuard:'아이언 가드',twinMoon:'쌍월참',magicBolt:'매직 볼트 · 파이어볼',forwardCast:'매직 볼트 · 파이어볼',
  frostNova:'얼음 방패',meteor:'메테오',twinShot:'더블 샷',keenEye:'샤프 아이즈',piercingShot:'피어싱 샷',
  backstep:'백스텝','arrow-rain':'애로우 레인',chain:'연환권',gale:'질풍각',flashStep:'순보',skybreaker:'천붕권',
  side:'측면',front:'정면'
 };
 const figures=Array.from(document.querySelectorAll('figure'));
 const pressed=b=>b.getAttribute('aria-pressed')==='true';
 const kit=$('kit'),motion=$('motion'),scrub=$('scrub');
 const profiles={warrior:window.LeafWarriorParts,mage:window.LeafMageParts,archer:window.LeafArcherParts,fighter:window.LeafFighterParts};
 const view=$('warrior-view');
 const weaponLabel=document.createElement('label'),weaponSelect=document.createElement('select'),weaponField=document.createElement('button');
 weaponLabel.textContent='전용 무기 외형 ';weaponSelect.setAttribute('aria-label','전용 무기 외형');weaponLabel.append(weaponSelect);weaponField.type='button';weaponField.textContent='무기 필드 시험';$('warrior-menu').after(weaponLabel,weaponField);
 const weapons=window.LeafFirstWeapons,weaponArt=window.LeafWeaponArt;
 const picked=()=>weapons.get(weaponSelect.value,job);
 function weaponOptions(){const previous=weaponSelect.value;weaponSelect.replaceChildren(new Option('기본 무기 외형',''),...weapons.list(job).filter(r=>r.kit===kit.value).map(r=>new Option(r.group,r.id)));if([...weaponSelect.options].some(o=>o.value===previous))weaponSelect.value=previous;weaponField.textContent=picked()?'무기 필드 시험':'무기 시험 해제';}
 weaponSelect.onchange=()=>{view.value='original';weaponField.textContent=picked()?'무기 필드 시험':'무기 시험 해제';render()};
 weaponField.onclick=()=>{try{const id=picked()?.id??null,ok=window.parent.LeafWeaponWear?.show(id);weaponField.textContent=ok?(id?'필드 적용됨':'해제됨'):'필드에서 같은 1차 무기 착용 필요'}catch{weaponField.textContent='필드 연결 실패'}};
 let wardrobe=null,parts;
 function requestPack(){
  const value=kit.value;
  if(wardrobe?.kit===value&&wardrobe.job===job)return wardrobe.ready;
  wardrobe?.controller.abort();
  const controller=new AbortController();
  const ready=Promise.all(['male','female'].map(sex=>parts.load(sex,value,controller.signal)));
  wardrobe={job,kit:value,controller,ready};
  ready.catch(()=>{if(wardrobe?.controller===controller)wardrobe=null});
  return ready;
 }
 const title=m=>names[m.replace(/^field-/,'')]||m;
 const rank=m=>Object.keys(names).indexOf(m.replace(/^field-/,''));
 const byPath=new Map(db.sheets.map(s=>[[s.job,s.kit,s.sex,s.move].join('/'),s]));
 let job,clips=[],loading,audit,playing=false,frame=0,last=0,timer=0;
 const count=db.sheets.reduce((sum,s)=>sum+(s.count||0),0);
 $('summary').textContent='남녀 4직업 · 원본 '+db.sheets.length+'장 · '+count.toLocaleString('ko-KR')+'프레임';
 async function verified(path,expected,signal){
  const response=await fetch('../'+path,{signal});
  if(!response.ok)throw Error(path);
  const data=await response.arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',data);
  const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(hex!==expected)throw Error(path);
  return data;
 }
 async function picture(sheet,signal){
  const bytes=await verified(sheet.path,sheet.sha256,signal);
  const image=await createImageBitmap(new Blob([bytes],{type:'image/webp'}));
  if(signal.aborted||image.width!==sheet.width||image.height!==sheet.height){
   image.close();throw Error(sheet.path);
  }
  return image;
 }
 function source(sex,view){
  const shared=job==='fighter'&&view!=='front'&&view!=='hands';
  return byPath.get([job,shared?'unarmed':kit.value,sex,view].join('/'));
 }
 function release(list){
  for(const {image,hands,bare,weaponFrame,weaponHands} of list){image?.close();hands?.close();bare?.image?.close();if(weaponFrame?.piece?.image)weaponFrame.piece.image.width=0;if(weaponHands?.image)weaponHands.image.width=0}
 }
 // Optional exhaustive check for equipment authors. One decoded kit at a time.
 window.auditJobHat=async function(id,signal){
  if(!fit.ids().includes(id))throw Error('등록되지 않은 모자');
  const check=fit.inspector(id),warnings=[];
  const loaders={straw_hat:'hatImage',traveler_leather_hat:'campImage',sprout_slime_cap:'huntImage'};
  if(Object.hasOwn(loaders,id))await window.PrologueParts[loaders[id]]().decode();
  let frames=0;
  for(const [profession,profile] of Object.entries(profiles)){
   for(const sex of ['male','female'])for(const key of [...Object.keys(kits[profession]),'unarmed']){
    signal?.throwIfAborted();
    const pack=await (profile.loadPack??profile.load)(sex,key,signal);
    for(const sheet of pack.values()){
     for(let k=0;k<sheet.count;k++){
      const issues=check(sheet,k);frames++;
      if(issues.length)warnings.push({profession,sex,key,move:sheet.move,frame:k+1,issues});
     }
     await new Promise(resolve=>setTimeout(resolve,0));
     signal?.throwIfAborted();
    }
   }
  }
  return {id,frames,warnings};
 };
 const hatMenu=$('fit-hat'),report=$('fit-report');
 const fit=window.LeafHatFit;
 for(const id of fit.ids())if(!Array.from(hatMenu.options).some(o=>o.value===id))hatMenu.add(new Option(id,id));
 let fitted='',revision=0;
 async function inspectHats(){
  const ticket=++revision,id=hatMenu.value;
  fitted='';report.hidden=!id||!clips.length;
  if(report.hidden){render();return}
  const summary=report.querySelector('summary'),list=report.querySelector('div');
  summary.textContent='모자 검사 중…';list.replaceChildren();
  try{
   const parts=window.PrologueParts;
   const load={straw_hat:parts.hatImage,traveler_leather_hat:parts.campImage,sprout_slime_cap:parts.huntImage};
   if(Object.hasOwn(load,id))await load[id]().decode();
   if(ticket!==revision)return;
   fitted=id;
   const check=fit.inspector(id);
   let total=0,flagged=0;
   for(const entry of clips){
    const sheet=(entry.bare&&['hidden','base'].includes(view.value)?entry.bare:entry).split;
    if(!sheet)continue;
    for(let k=0;k<sheet.count;k++){
     total++;
     const issues=check(sheet,k);
     if(!issues.length)continue;
     flagged++;
     const b=document.createElement('button');
     b.textContent=(sheet.sex==='female'?'여':'남')+' '+(k+1)+'장 · '+issues.join(', ');
     b.onclick=()=>{play(false);frame=k;render()};
     list.append(b);
    }
   }
   summary.textContent='모자 자동 검사 · 현재 동작 '+total+'장 중 확인 권장 '+flagged+'장';
  }catch{fitted='';summary.textContent='모자를 불러오지 못했어요.'}
  render();
 }
 const costumes=document.createElement('label'),styles=document.createElement('select');
 const wear=document.createElement('button');
 costumes.style.flex='1 0 100%';wear.style.flex='0 0 auto';styles.setAttribute('aria-label','기본 세트');
 const caption=document.createElement('span');costumes.append(caption,styles,wear);styles.add(new Option('기본 외형',''));
 wear.textContent='시험 해제';wear.type='button';
 $('warrior-menu').after(costumes);
 const loadSets=document.createElement('script');
 loadSets.src='warrior-sets.js';
 loadSets.onload=async()=>{
  try{
   await window.LeafWarriorSets.ready;
   for(const [key,name] of window.LeafWarriorSets.sets)styles.add(new Option(name,key));
  }catch{styles.disabled=true;wear.textContent='로드 실패'}
 };
 loadSets.onerror=()=>{styles.disabled=true;wear.textContent='로드 실패'};
 document.head.append(loadSets);
 styles.onchange=()=>{
  view.value='original';hatMenu.value='';wear.textContent=styles.value?'필드 시험':'시험 해제';
  inspectHats();
 };
 wear.onclick=async()=>{
  wear.disabled=true;
  try{
   const id=styles.value,ok=!id?await window.parent.LeafSharedWear?.show([]):job==='warrior'?await window.parent.LeafWarriorWear?.show(id):await window.parent.LeafSharedWear?.showSet(id,job);
   wear.textContent=ok?(id?'필드 적용됨':'해제됨'):'해당 1차 직업 필요';
  }catch{wear.textContent='연결 실패'}
  finally{wear.disabled=false}
 };
 hatMenu.onchange=()=>{if(hatMenu.value){styles.value='';wear.textContent='시험 해제'}inspectHats()};
 let sharedLook=null,resetArmor=()=>{};
 const openShared=document.createElement('button');
 openShared.textContent='방어구 · 전용/공용';openShared.style.fontSize='13px';
 $('check').before(openShared);
 const module=document.createElement('script');
 module.src='shared-armor.js';openShared.disabled=true;
 module.onerror=()=>{openShared.textContent='방어구 로드 실패'};
 module.onload=async()=>{
  const api=window.LeafSharedArmor;
  try{await api.ready}catch{return module.onerror()}
  openShared.disabled=false;
  const dialog=document.createElement('dialog');
  dialog.style.cssText='width:min(700px,96vw);max-height:90dvh;padding:14px;border:2px solid #c89b50;border-radius:12px;color:#fff1bf;background:#153d31;box-shadow:0 6px 40px #15201488';
  document.body.append(dialog);
  const toolbar=document.createElement('div'),grid=document.createElement('div'),info=document.createElement('div');
  toolbar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center';
  grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:6px;overflow:auto;max-height:48dvh';
  info.style.cssText='margin:10px 0;font-size:14px';info.role='status';
  dialog.append(toolbar,info,grid);
  const filter=document.createElement('select');
  filter.setAttribute('aria-label','장비 분류');toolbar.append(filter);
  let activeJob,choices=[],selectedItems=[];
  resetArmor=()=>{
   if(sharedLook){
    const keep=chosen().filter(it=>!it.job);
    sharedLook=keep.length?api.outfit(keep.map(it=>it.id)):null;
   }
   activeJob=null;update();
  };
  function button(text,fn){
   const b=document.createElement('button');b.textContent=text;b.onclick=fn;toolbar.append(b);return b;
  }
  const all=button('3부위 착용',()=>select(list(),false));
  const half=button('머리·상의·하의',()=>select(list().slice(0,3),false));
  button('비우기',()=>select([],false));
  const field=button('필드 시험',async()=>{
   field.disabled=true;
   try{
    const ids=chosen().map(it=>it.id);
    const ok=await window.parent.LeafSharedWear?.show(ids);
    info.textContent=ok?(ids.length?'현재 1차 직업 캐릭터에 외형만 적용했어요.':'공용 외형 시험을 해제했어요.'):'필드 캐릭터의 1차 직업과 장비 조건을 확인해 주세요.';
   }catch{info.textContent='필드 연결을 확인해 주세요.'}
   finally{field.disabled=false}
  });
  button('모션 보기',()=>dialog.close());
  const chosen=()=>Object.values(sharedLook||{});
  const list=()=>selectedItems.filter(it=>it.group===choices[+filter.value]);
  function select(items,toggle){
   const next=items.length?{...sharedLook}:{};
   for(const it of items){
    if(toggle&&next[it.slot]===it)delete next[it.slot];
    else next[it.slot]=it;
   }
   sharedLook=Object.keys(next).length?api.outfit(Object.values(next).map(it=>it.id),job):null;
   view.value='original';hatMenu.value='';styles.value='';wear.textContent='시험 해제';
   inspectHats();update();
  }
  function update(){
   const count=list().length;
   half.hidden=count!==6;
   all.hidden=count!==3&&count!==6;
   all.textContent=count+'부위 착용';
   field.textContent=sharedLook?'필드 시험':'필드 해제';
   info.textContent=sharedLook?chosen().map(it=>it.name).join(' · '):'같은 부위를 다시 누르면 벗어요. 필드 시험은 저장되지 않아요.';
   openShared.textContent='방어구 · 전용/공용'+(sharedLook?' · '+chosen().length:'');
   for(const b of grid.children)b.setAttribute('aria-pressed',String(chosen().some(it=>it.id===b.dataset.id)));
  }
  filter.onchange=()=>{
   grid.replaceChildren();grid.scrollTop=0;
   for(const it of list()){
    const b=document.createElement('button'),icon=document.createElement('canvas');
    b.style.cssText='font-size:13px;padding:6px';b.dataset.id=it.id;
    icon.width=icon.height=96;icon.style.cssText='display:block;width:60px;margin:auto';
    api.stamp(icon.getContext('2d'),it,0,0,96,96);
    b.append(icon,it.name);b.onclick=()=>select([it],true);grid.append(b);
   }
   update();
  };
  openShared.onclick=async()=>{
   const requested=job;
   openShared.disabled=true;
   try{
    await api.prepare(requested);
    if(job!==requested)return;
    if(activeJob!==job){
     const special=api.exclusive.filter(it=>it.job===job);
     selectedItems=[...special,...api.items];
     choices=[...new Set(selectedItems.map(it=>it.group))];
     filter.replaceChildren(...choices.map((name,i)=>new Option((i<2?jobs[job]+' 전용 · ':'공용 · ')+name,i)));
     activeJob=job;
    }
    filter.onchange();dialog.showModal();
   }catch{openShared.textContent='다시 불러오기'}
   finally{openShared.disabled=false}
  };
  for(const control of [view,hatMenu,styles])control.addEventListener('change',()=>{
   sharedLook=null;update();render();
  });
 };
 document.head.append(module);
 function render(){
  if(!clips.length)return;
  const dir=pressed($('mirror'))?-1:1,guide=pressed($('guides'));
  const frames=clips.map(({sheet})=>composer.frame(sheet,frame));
  // Fit both full cells, but keep body height identical even on a tall phone.
  const px=Math.min(2,window.devicePixelRatio||1);
  const scale=Math.min(...frames.map((f,i)=>{
   const canvas=figures[i].querySelector('canvas');
   return Math.min(canvas.clientWidth*.96/f.w,canvas.clientHeight*.88/f.root[1],
    canvas.clientHeight*.09/Math.max(1,f.h-f.root[1]))*px*f.ref;
  }));
  if(!(scale>0))return;
  const selection=parts?view.value:'original';
  const bare=job==='fighter'&&['hidden','base'].includes(selection);
  const mode=bare?(selection==='base'?'cloth':'original'):selection;
  clips.forEach((entry,i)=>{
   const clip=bare&&entry.bare?entry.bare:entry;
   const {sheet,image,hands,split}=clip;
   const panel=figures[i],cv=panel.querySelector('canvas'),g=cv.getContext('2d');
   const f=frames[i];
   const w=Math.max(1,Math.round(cv.clientWidth*px)),h=Math.max(1,Math.round(cv.clientHeight*px));
   if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
   g.clearRect(0,0,w,h);
   const x=w/2,y=h*.91;
   const unit=scale/f.ref;
   const layers={body:{image}};
   if(split&&sharedLook&&mode==='original'){
    if(clip.shared?.look!==sharedLook||clip.shared.k!==frame)
     clip.shared={look:sharedLook,k:frame,body:window.LeafSharedArmor.render(image,split,frame,sharedLook)};
    layers.body=clip.shared.body;
   }else if(split&&styles.value&&mode==='original'){
    const api=window.LeafWarriorSets;
    if(clip.style!==styles.value){
     clip.costumes=new Map();
     clip.style=styles.value;
    }
    if(!clip.costumes.has(frame)){
     if(clip.costumes.size>=4)clip.costumes.delete(clip.costumes.keys().next().value);
     clip.costumes.set(frame,api.render(image,split,frame,job==='warrior'?api.outfit(styles.value):api.armor(styles.value)));
    }
    layers.body=clip.costumes.get(frame);
   }else if(split&&mode==='joined'){
    if(clip.assembled?.k!==frame)clip.assembled={k:frame,layers:parts.split(image,split,frame)};
    Object.assign(layers,clip.assembled.layers);
   }else if(split&&mode!=='original'&&mode!=='joints'){
    if(clip.mode!==mode){clip.mode=mode;clip.cells=[]}
    layers.body=clip.cells[frame]??=parts.render(image,split,frame,mode);
   }
   const weapon=mode==='original'?picked():null;
   if(weapon&&split&&split.kit===weapon.kit&&!(job==='fighter'&&hands)){
    const base=layers.body===undefined||layers.body.image===image?null:layers.body;
    if(clip.weaponFrame?.item!==weapon||clip.weaponFrame.k!==frame||clip.weaponFrame.base!==base){
     if(clip.weaponFrame?.piece?.image)clip.weaponFrame.piece.image.width=0;
     clip.weaponFrame={item:weapon,k:frame,base,piece:weaponArt.render(image,split,frame,weapon,base)};
    }
    if(clip.weaponFrame.piece)layers.body=clip.weaponFrame.piece;
   }
   if(hands){
    if(weapon&&clip.weaponHands?.item!==weapon){
     if(clip.weaponHands?.image)clip.weaponHands.image.width=0;
     clip.weaponHands={item:weapon,image:weaponArt.handAtlas(hands,weapon)};
    }
    const handImage=weapon?clip.weaponHands.image:hands;
    const rect=fighterHandFrames[sheet.sex][sheet.move][f.tile];
    if(clip.handMode!==selection||clip.handTile!==f.tile||clip.handImage!==handImage){
     clip.handImage=handImage;
     clip.handMode=selection;clip.handTile=f.tile;
     clip.overlay=parts.handLayer(handImage,rect,selection);
    }
    layers.handGear=clip.overlay;
   }
   if(fitted&&split)layers.hat={fitId:fitted,sheet:split};
   composer.draw(g,{sheet,k:frame,x,y,unit,dir,layers});
   if(split&&mode==='joints')parts.trace(g,f,split.frames[frame].rig,x,y,unit,dir,px);
   if(guide){
    g.save();g.lineWidth=px;g.strokeStyle='#123625aa';g.setLineDash([6*px,4*px]);
    g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.moveTo(x,0);g.lineTo(x,h);g.stroke();
    g.setLineDash([]);g.strokeStyle='#fff6ca';g.fillStyle='#b33d15';g.beginPath();
    g.arc(x,y,3.6*px,0,Math.PI*2);g.fill();g.stroke();g.restore();
   }
   panel.querySelector('figcaption span').textContent=f.w+' × '+f.h+' px';
   const slot=parts?.names.indexOf(mode)??-1;
   const empty=split&&slot>=0&&!split.frames[frame].counts[slot]&&!(mode==='weapon'&&layers.handGear);
   panel.querySelector('output').textContent=empty?'이 프레임에는 보이지 않아요':'발 기준 ('+f.root.join(', ')+')  ·  원본 칸 '+f.tile;
  });
  const n=clips[0].sheet.count;
  if(clips[0].summary){
   const legend=job==='fighter'?'빨강 손 장비 · 분홍 맨손 · 초록 상의 · 파랑 하의 · 보라 발 · 노랑 띠':
    job==='archer'?'빨강 활 · 흰색 시위 · 노랑 화살 · 자주 화살통 · 분홍 손 · 초록 상의':
    job==='mage'?'빨강 무기 · 하늘 망토 · 초록 상의 · 파랑 하의 · 주황 소매 · 분홍 손':
    '빨강 주 무기 · 하늘 보조 · 초록 상의 · 파랑 하의 · 주황 장갑 · 보라 신발';
   $('status').textContent=mode==='parts'?legend:
    mode==='joints'?'머리 · 어깨 · 팔꿈치 · 손 · 골반 · 무릎 · 신발 · 무기':
    bare?'손 장비를 제외한 기존 맨손 원본으로 표시해요.':
    mode==='hidden'||mode==='base'?'가려진 부분은 주변 픽셀로 복원한 검수용 외형이에요.':clips[0].summary;
  }
  scrub.value=String(frame);$('counter').textContent=(frame+1)+' / '+n;
 }
 function tick(now){
  if(!playing)return;
  if(!window.studioHidden&&!document.hidden&&now-last>=1000/Number($('speed').value)){
   last=now;frame=(frame+1)%clips[0].sheet.count;render();
  }
  timer=requestAnimationFrame(tick);
 }
 function play(on){
  cancelAnimationFrame(timer);playing=!!on;
  $('play').textContent=on?'일시 정지':'재생';
  if(on){last=performance.now();timer=requestAnimationFrame(tick)}
 }
 function controls(disabled){
  for(const id of ['prev','next','scrub','play','speed'])$(id).disabled=disabled;
 }
 async function change(){
  revision++;report.hidden=true;fitted='';
  const resume=playing;play(false);controls(true);
  loading?.abort();release(clips);clips=[];frame=0;
  const ticket=loading=new AbortController(),pair=[];
  const status=$('status');
  status.dataset.error='false';status.textContent='남녀 원본 확인 중…';
  $('counter').textContent='—';scrub.value='0';
  for(const fig of figures){
   const cv=fig.querySelector('canvas');cv.getContext('2d').clearRect(0,0,cv.width,cv.height);
   fig.querySelector('output').textContent='';fig.querySelector('figcaption span').textContent='';
  }
  try{
   for(const sex of ['male','female']){
    const sheet=source(sex,motion.value),part={sheet};
    pair.push(part);part.image=await picture(sheet,ticket.signal);
    if(sheet.job==='fighter'&&sheet.move!=='front'&&kit.value!=='unarmed'){
     part.hands=await picture(source(sex,'hands'),ticket.signal);
    }else if(sheet.job==='fighter'&&sheet.move==='front'&&sheet.kit!=='unarmed'){
     const body=byPath.get(['fighter','unarmed',sex,'front'].join('/'));
     part.bare={sheet:body,image:await picture(body,ticket.signal)};
    }
   }
   if(ticket.signal.aborted){release(pair);return}
   if(parts){
    const packs=await requestPack();
    if(ticket.signal.aborted){release(pair);return}
    for(const [i,clip] of pair.entries()){
     const split=packs[i].get(clip.sheet.path);
     if(!split||split.sha256!==clip.sheet.sha256)throw Error(clip.sheet.path);
     clip.split=split;
     if(clip.bare){
      const body=clip.bare.sheet;
      clip.bare.split=packs[i].get(body.path);
      if(clip.bare.split?.sha256!==body.sha256)throw Error(body.path);
     }
    }
   }
   clips=pair;
   const s=clips[0].sheet;
   controls(s.count===1);scrub.max=String(s.count-1);
   const split=clips[0].hands?' · 손 장비 별도 합성':'';
   const shared=job==='mage'&&kit.value==='staff'&&s.move==='frostNova'?' · 메테오 공용':
    job==='archer'&&s.move==='basic'&&kit.value!=='crossbow'&&kit.value!=='unarmed'?' · 더블 샷 공용':'';
   clips[0].summary=jobs[job]+' · '+kit.selectedOptions[0].text+' · '+title(s.move)+shared+split;
   render();inspectHats();
   if(resume&&s.count>1)play(true);
  }catch(error){
   release(pair);if(ticket.signal.aborted)return;
   clips=[];controls(true);status.dataset.error='true';
   status.textContent='원본을 확인할 수 없어요. v'+db.base+' 설치 파일을 확인하세요. '+error.message;
  }
 }
 function chooseKit(){
  weaponOptions();
  const previous=motion.value;
  const moves=db.sheets.filter(s=>s.job===job&&s.sex==='male'&&s.move!=='hands'&&source('male',s.move)===s)
   .sort((a,b)=>rank(a.move)-rank(b.move));
  motion.replaceChildren(...moves.map(s=>new Option(title(s.move)+' · '+s.count+'장',s.move)));
  if(moves.some(s=>s.move===previous))motion.value=previous;
  change();
 }
 function chooseJob(id){
  if(job!==id){resetArmor();wardrobe?.controller.abort();wardrobe=null;view.value='original'}
  caption.textContent=id==='warrior'?'전사 세트':'공용 세트 · 무기 유지';job=id;parts=profiles[id];$('warrior-menu').hidden=!parts;
  if(parts){
   $('parts-title').textContent=jobs[id]+' 외형';
   const labels=job==='fighter'?{cloth:'수련복 해제',hidden:'손 장비 숨김',gloves:'소매 끝 · 손목',pants:'하의'}:
    job==='archer'?{cloth:'가죽옷 해제',hidden:'활 · 시위 · 화살 숨김',gloves:'팔 보호대 · 손목',pants:'하의'}:
    job==='mage'?{cloth:'로브 해제',hidden:'무기 숨김',gloves:'소매 · 손목',pants:'로브 자락 · 하의'}:
    {cloth:'흉갑 해제',hidden:'검과 방패 숨김',gloves:'장갑 · 손목',pants:'하의'};
   Object.assign(labels,job==='fighter'?
    {boots:'발 · 발목 붕대',weapon:'손 장비',belt:'허리띠',cape:'머리끈',effect:'들고 있는 돌'}:
    {boots:'신발',weapon:'주 무기',belt:'허리띠 · 주머니',cape:'어깨 망토',effect:'시전 효과'});
   for(const option of view.options){
    if(labels[option.value])option.textContent=labels[option.value];
    if(option.parentElement.tagName==='OPTGROUP')option.hidden=option.disabled=!parts.names.includes(option.value);
   }
  }
  for(const b of $('jobs').children)b.setAttribute('aria-pressed',String(b.dataset.job===id));
  kit.replaceChildren(...Object.entries({...kits[job],unarmed:'무기 해제'}).map(([k,label])=>new Option(label,k)));
  chooseKit();
 }
 for(const [id,label] of Object.entries(jobs)){
  const b=document.createElement('button');b.textContent=label;b.dataset.job=id;
  b.onclick=()=>chooseJob(id);$('jobs').append(b);
 }
 function step(delta){
  play(false);const n=clips[0].sheet.count;
  frame=(frame+delta+n)%n;render();
 }
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('play').onclick=()=>play(!playing);
 scrub.oninput=()=>{play(false);frame=Number(scrub.value);render()};
 for(const id of ['mirror','guides']){
  const b=$(id);b.onclick=()=>{b.setAttribute('aria-pressed',String(!pressed(b)));render()};
 }
 kit.onchange=chooseKit;motion.onchange=change;
 view.onchange=()=>{if(view.value!=='original'){styles.value='';wear.textContent='시험 해제'}inspectHats()};
 new ResizeObserver(render).observe($('pair'));
 // Full verification is explicit, sequential and cancellable. Keep no decoded inspection atlas.
 $('check').onclick=async()=>{
  if(audit){audit.abort();return}
  const button=$('check'),report=$('result'),controller=audit=new AbortController();
  button.textContent='검사 중지';report.hidden=false;report.dataset.error='false';report.textContent='좌표표 확인 중…';
  let n=0;
  try{
   await verified('fighter-hand-frames.js',db.handSHA,controller.signal);
   for(const sheet of db.sheets){
    if(controller.signal.aborted||window.studioHidden){controller.abort();break}
    report.textContent='원본 검사 '+n+' / '+db.sheets.length+' · '+sheet.path.split('/').pop();
    const image=await picture(sheet,controller.signal);image.close();n++;
   }
   if(!controller.signal.aborted)report.textContent='원본 '+n+'장과 격투가 손 좌표표가 v'+db.base+'와 일치해요.';
  }catch(e){
   report.dataset.error='true';report.textContent='검사 중단 · '+e.message;
  }finally{
   if(controller.signal.aborted){report.dataset.error='false';report.textContent=n+'장 확인 후 검사를 중지했어요.'}
   audit=null;button.textContent='원본 전체 검사';
  }
 };
 window.addEventListener('pagehide',()=>{play(false);loading?.abort();audit?.abort();wardrobe?.controller.abort();release(clips);clips=[]});
 chooseJob('warrior');
})();
