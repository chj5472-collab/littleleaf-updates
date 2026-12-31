// Native development windows. Inventory, collection and coins belong to the current player.
// Preview controls remain separate from bound shop and inventory actions.
'use strict';
window.LeafGearUI=(()=>{
 const field=window.LeafFieldPreview,parts=window.PrologueParts;
 const ids=window.LeafEquipment.allIds,items=[...parts.slots,...parts.campSlots,...parts.huntSlots];
 const grades=window.LeafEquipment.gradeNames,flags=[1,129,16385];
 const prices=[12,5,8,8,6,6,9,48,10,16,16,24,24,18];
 const shopName=i=>{
  if(items[i].hunt)return '몬스터 드롭';
  const counter=items[i].id==='blade'?'무기 상점':'방어구 상점';
  return (items[i].camp?'':'던컨의 대장간 / ')+'바람결 마을 '+counter;
 };
 const grade=(i,rank=1)=>grades[rank-1]||grades[0];
 const effect=(i,level=0)=>{
  const boost=level<=window.LeafForge.limit?level:0;
  const base=window.LeafEquipment.intrinsic({itemId:ids[i]});
  return base.label+' +'+(base.value+([0,4,5].includes(i%7)?boost:0))+base.unit;
 };
 const at=(mask,i)=>mask&(1<<i)?i+(mask&(16384<<i)?14:mask&(128<<i)?7:0):-1;
 function change(mask,index){
  const i=index%7,rest=mask&~(16513<<i);
  return at(mask,i)===index?rest:rest|(flags[Math.floor(index/7)]<<i);
 }
 const training=()=>p.story?.id==='knife'&&p.story.status==='active'&&!p.story.count;
 // Display both catalogs in pickup order without moving the saved rows.
 function acquisitionOrder(player,bag){
  const order=new Map(player.gear.inventory.map((row,i)=>[row?.uid,i]));
  bag.sort((a,b)=>order.get(a.uid)-order.get(b.uid));
 }
 function read(player){
  const gear=player?.gear;
  const valid=gear?.version===1&&Array.isArray(gear.inventory);
  const book=new Set(valid&&Array.isArray(gear.collection)?gear.collection.filter(id=>ids.includes(id)):[]);
  const bag=[],seen=new Set();
  if(valid)for(const row of gear.inventory){
   if(!row||typeof row.uid!=='string'||!row.uid.trim()||seen.has(row.uid))continue;
   const i=ids.indexOf(row.itemId);
   if(i<0||row.pending)continue;
   seen.add(row.uid);book.add(row.itemId);
   bag.push({i,base:window.LeafEquipment.intrinsic(row),grade:window.LeafEquipment.gradeOf(row),uid:row.uid,option:{...window.LeafOptions.describe(row.options),protected:window.LeafOptions.protectedGear(row)},level:Number.isSafeInteger(row.enhance)&&row.enhance>0?row.enhance:0,
    worn:player.job?!!window.LeafFirstJob?.equipped(player,row):gear.equipped?.[items[i].id]===row.uid});
  }
  return {bag,book,coins:Number.isSafeInteger(player.coins)?player.coins:0};
 }
 const el=(tag,cls='',text='')=>{
  const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e
 };
 const btn=(title,run,cls='ll-button')=>{
  const b=el('button',cls,title);b.type='button';b.onclick=run;return b
 };
 function glyph(i){
  const art=el('i','ll-icon');art.setAttribute('aria-hidden','true');
  if(i>=14&&i<=21){
   const tile=i-14;art.classList.add('ll-hunt-icon');
   art.style.backgroundPosition=(tile%4)*100/3+'% '+Math.floor(tile/4)*100+'%';
  }else{
   const tile=i>=22?i-8:i;
   art.style.backgroundPosition=(tile%7)*100/6+'% '+Math.floor(tile/7)*50+'%';
  }
  return art
 }
 // Starter equipment lives in JOB_ITEMS, outside the inventory UID catalog.
 const kitIds=[
  'greatsword','dualBlades','swordShield','armor-warrior',
  'shortbow','longbow','crossbow','armor-archer',
  'staff','spellbook','distanceStaff','orb','armor-mage',
  'handWrap','leatherFist','ironFist','armor-fighter'
 ];
 const originalIcon=typeof gearIcon==='function'?gearIcon:null;
 function kitIcon(id){
  if(id==='broom'&&window.LeafFirstJob?.broomArt){
   const image=el('img','gear-icon ll-icon');
   image.alt='';image.src=window.LeafFirstJob.broomArt;image.style.backgroundImage='none';
   return image;
  }
  const index=kitIds.indexOf(id);
  if(index<0)return originalIcon(id);
  const art=el('i','gear-icon ll-icon ll-kit-icon');
  art.setAttribute('aria-hidden','true');
  Object.assign(art.style,{display:'inline-block',backgroundImage:'url("gear/promotion-kit.webp")',
   backgroundRepeat:'no-repeat',backgroundSize:'600% 300%',imageRendering:'pixelated',
   backgroundPosition:(index%6)*20+'% '+Math.floor(index/6)*50+'%'});
  return art;
 }
 // The native equipment menu also builds icons before the story grid replaces it.
 if(originalIcon)gearIcon=kitIcon;
 function kitInfo(id,item,worn,armor=false){
  const current=armor?(p.equipment?.armor?{name:item.name,def:2}:null):currentWeapons()[p.equipment?.weapon];
  return {...info.job(item,current,worn,armor,currentJobName(p)),icon:()=>kitIcon(id)};
 }
 function pressed(button,state){button.setAttribute('aria-pressed',String(state))}
 function head(icon,title,note){
  const line=el('div','ll-line');line.append(glyph(icon),el('strong','',title),el('span','',note));return line
 }
 const owner=()=>({player:p,slot:activeCharacterSlot,sex:custom.gender});
 const same=o=>o&&o.player===p&&o.slot===activeCharacterSlot&&o.sex===custom.gender;
 // The hold timer and Shift+F10 fire outside the pointer dispatch. Recognise
 // the original floating window for inspection only. Writes still need focus.
 const panelActive=(type,inspect)=>menuOpen===type||inspect===true&&!menuOpen&&started&&
  !window.leafLoading&&!Story.paused&&window.LeafWindows?.has?.(type)&&!document.querySelector('dialog:modal');
 let fitting=null,binding=null,store=null,redraw=null;
 const integrated=typeof StoryLedger!=='undefined'&&typeof attachLeafGearHost==='function';
 function bound(open=false){
  if(integrated&&(open||p.gear))StoryLedger.connect({bind},p,activeCharacterSlot,custom.gender);
  return same(binding)?binding.host:null;
 }
 // ① supplies the active character's adapter via StoryLedger.connect.
 function bind(host){
  if(!host||host.player!==p||host.slot!==activeCharacterSlot||!Number.isInteger(host.slot))
   throw Error('다른 캐릭터의 장비 연결입니다.');
  if(binding)throw Error('기존 장비 창 연결을 먼저 해제하세요.');
  const record=binding={...owner(),host};
  return ()=>{if(binding===record){if(store)closeShop();binding=null}};
 }
 function cancel(){
  fitting?.controller.abort();fitting=null;
 }
 function state(){
  if(fitting&&!same(fitting))cancel();
  return fitting?{mask:fitting.mask,preview:true}:field.snapshot();
 }
 function paint(canvas,frame){
  if(!canvas||!frame)return;
  const g=canvas.getContext('2d');g.clearRect(0,0,canvas.width,canvas.height);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(field.paint){
   g.save();g.translate(canvas.width/2,canvas.height-14);field.paint(g,frame);g.restore();
  }else g.drawImage(frame.surface,canvas.width/2-frame.x,canvas.height-14-frame.y);
 }
 function portrait(actual=false){
  const cv=el('canvas',actual?'ll-hero':'ll-hero ll-fitting');cv.width=260;cv.height=240;
  cv.setAttribute('aria-label',custom.name+' 착용 모습');
  if(actual){
   const actor=p,slot=activeCharacterSlot,gender=custom.gender,control=new AbortController();
   const current=()=>cv.isConnected&&p===actor&&slot===activeCharacterSlot&&custom.gender===gender;
   const g=cv.getContext('2d');
   // The static front atlas has no road sets or advanced job layers.
   const jobs=window.LeafFirstJob;
   if(typeof window.hero==='function'&&jobs?.eligible?.(actor)&&
     (jobs.advanced(actor)||Object.values(jobs.load(actor).visible).some(it=>it.roadBasic||it.chapter)||Object.keys(actor.gear?.firstStyle||{}).length)){
    const job=actor.secondJob;
    const redraw=()=>{
     if(!current()||job!==actor.secondJob)return;
     g.clearRect(0,0,260,240);
     window.hero(g,130,218,1.16,0,null);
    };
    requestAnimationFrame(redraw);
    return cv;
   }
   cv.dataset.front='true';
   const native=()=>{
    if(!current())return;
    g.clearRect(0,0,260,240);
    drawCharacterFront(g,130,224,1.23);
   };
   field.slotPortrait({p:actor,custom:{gender}},control.signal).catch(error=>{
    console.warn('정면 장비 그림을 불러오지 못했어요.',error);
   }).then(frame=>{
    if(!current())return;
    if(!frame){
     native();
     Promise.allSettled(characterFrontImages().map(im=>im.decode?.())).then(native);
     return;
    }
    const {surface,x,y,height}=frame,scale=Math.min(183/height,221/y,258/surface.width);
    g.imageSmoothingQuality='high';
    g.drawImage(surface,130-x*scale,224-y*scale,surface.width*scale,surface.height*scale);
   });
   return cv;
  }
  const look=field.sync(actual);
  const draw=()=>{
   const image=(!actual&&fitting?.first)||look?.clips.idle?.[0]||look?.portrait;
   if(image)paint(cv,image);
   else if(typeof drawCharacterFront==='function')drawCharacterFront(cv.getContext('2d'),130,224,1.23);
  };
  draw();
  if(look?.first&&!look.portrait)look.first.then(()=>{
   if(cv.isConnected&&currentLook()&&look.portrait)draw();
  });
  if(look?.ready&&!look.clips.idle)look.ready.then(()=>{
   if(cv.isConnected&&currentLook()){
    draw();
    if(look.failed&&!actual){
     for(const e of document.querySelectorAll('.ll-notice'))e.textContent='착용 그림을 불러오지 못했어요. 원래 모습으로 다시 시도하세요.';
     for(const b of document.querySelectorAll('.ll-undo'))b.disabled=false;
    }
   }
  });
  function currentLook(){return same(record)&&look===field.sync(actual)}
  const record=owner();
  return cv;
 }
 function report(message=''){
  if(store&&!same(store)){closeShop();return}
  if(menuOpen==='character'&&characterTab==='Equipment')refreshCharacter();
  if(menuOpen==='inventory')refreshInventory();
  if(store)redraw();
  window.LeafWindows?.refresh();
  if(message)for(const line of document.querySelectorAll('.ll-notice'))line.textContent=message;
 }
 async function fit(mask){
  if(field.hoe?.())return report('농장 일을 마치면 장비를 입어볼 수 있어요.');
  if(!field.eligible())return;
  cancel();
  const ticket=fitting={...owner(),controller:new AbortController(),mask};
  report();
  try{
   const ok=await field.preview(mask,ticket.controller.signal,image=>{
    if(fitting!==ticket||!same(ticket))return;
    ticket.first=image;
    for(const cv of document.querySelectorAll('.ll-fitting'))paint(cv,image);
   });
   if(fitting!==ticket)return;
   fitting=null;
   if(same(ticket))report(ok?'':'착용 정보가 바뀌었어요. 다시 선택하세요.');
  }catch(error){
   if(fitting!==ticket)return;
   fitting=null;
   if(same(ticket))report('그림을 불러오지 못했어요. 다시 선택하세요.');
  }
 }
 function revert(){cancel();field.reset();report()}
 function notice(bookIndex=null){
  const view=state();
  let message=!field.eligible()?'필드 착용은 기본 모습의 전직 전 모험가만 지원해요.':
   fitting?'필드 모션 준비 중…':view.sets?'세트 외형 시험 중':view.preview?
    '필드에서 입어보는 중 · 소유 장비와 능력치는 유지돼요.':'입어보기는 필드 외형에만 적용돼요.';
  if(bookIndex!==null&&field.eligible()&&!fitting&&view.preview&&!view.sets){
   const part=bookIndex%7,shown=at(view.mask,part);
   const outfit=shown>=0?items[shown].name:part===0?(field.hoe?.()?'호미':'빈손'):'기본 복장';
   message='미리보기 · '+outfit+'　실제 장비와 능력치는 유지돼요.';
  }
  const e=el('p','ll-notice',message);e.setAttribute('role','status');return e;
 }
 function tryButton(i){
  const worn=at(state().mask,i%7)===i;
  const b=btn(worn?'외형 벗기':'입어보기',()=>fit(change(state().mask,i)),'ll-button ll-main');
  b.disabled=!field.eligible();return b;
 }
 function undo(){
  const b=btn('원래 모습',revert,'ll-button ll-undo');
  b.disabled=!state().preview&&!field.sync()?.failed;return b;
 }
 function perform(handle,kind,detail){
  if(store?.forge||!handle||handle!==bound()||!handle.perform||!handle.perform(kind,detail))return false;
  cancel();field.reset();return true;
 }
 function request(handle,kind,detail){
  const ok=perform(handle,kind,detail);
  report(ok?'':'처리할 수 없어요. 코인과 가방, 착용 상태를 확인하세요.');
 }
 // Inspect a detached snapshot. Fitting masks and the training preview are never equipment.
 function effects(parent){
  // Before the first grant, opening O must not initialize a gear ledger.
  const b=p.gear==null?{registered:0,attackFlat:0,attackPct:0,walkPct:0,book:0}:
   integrated?StoryLedger.inspect(p,activeCharacterSlot):null;
  if(!b){
   const fallback=el('div','ll-effect-title');
   fallback.append(el('span','ll-empty','장비 효과를 확인할 수 없어요.'));
   parent.append(fallback);return;
  }
  const panel=el('section','ll-effects');
  const bar=el('div','ll-effect-title');
  bar.append(el('strong','',p.job?'도감 효과':'착용 장비와 도감 효과'),
   el('span','ll-book-count','도감 '+b.registered+' / '+ids.length));
  // The installed character window lays out every dl as a two-column stats table.
  const list=el('div','ll-effect-list');
  list.setAttribute('role','list');
  const value=(label,amount,suffix='')=>{
   const cell=el('div','ll-effect');
   cell.setAttribute('role','listitem');
   cell.append(el('span','ll-effect-label',label),el('strong','ll-effect-number','+'+Number(amount.toFixed(2))+suffix));
   list.append(cell);
  };
  if(!p.job)value('고정 공격력',b.attackFlat);
  value('공격력 증가',p.job?b.book:b.attackPct,'%');
  if(!p.job){
   value('이동속도',b.walkPct,'%');
   value('공격속도',window.LeafEquipment.equippedBase(p,'gloves'),'%');
   value('받는 피해 감소',window.LeafEquipment.equippedBase(p,'pants'),'%');
  }
  panel.append(bar,list);
  if(!p.job){
   // The cap has already been applied by the ledger. The book is included exactly once.
   const worn=Number((b.attackPct-b.book).toFixed(2));
   panel.append(el('p','ll-effect-split','공격력 증가율　장비 +'+worn+'% · 도감 +'+b.book+'%'));
  }
  parent.append(panel);
 }
 // Enrich the native O window only after the existing lesson has decorated it.
 function canSwap(j){
  const a=p.story;
  if(!started||window.leafLoading||p.job||store||training()||!p.gear||(!integrated&&!same(binding)))return false;
  // The farm loan and Leon's comparison lesson own the weapon slot.
  return j!==0||(!field.hoe()&&!(a?.status==='active'&&
   ((a.id==='farm'&&a.hoeIssued)||(a.id==='gear'&&!a.count))));
 }
 function character(details){
  if(!details)return;
  document.getElementById('windowTitle').textContent='장비 · 스탯';
  if(characterTab!=='Equipment')return;
  const grid=details.querySelector('.paper-doll');
  if(!grid)return;
  const board=el('div','ll-board'),hero=el('section','ll-profile');
  const side=el('section','ll-stats');
  const weapon=equippedWeapon();
  const reach=isDarkKnight()?(weapon?.range??105)*darkCutScale:
   weapon?.range??(!p.job||p.job==='warrior'||p.job==='fighter'?105:670);
  const critical=typeof StoryLedger!=='undefined'?StoryLedger:null;
  const pairs=[
   ['레벨',p.level],['직업',currentJobName(p)],
   ['HP',p.hp+' / '+maxHP()],['MP',Math.floor(p.mp)+' / '+maxMP()],
   [p.job==='mage'?'주문력':'공격력',basicPower().toFixed(1)],['방어력',defense()+(window.LeafFirstJob?.defenseBonus(p,defense())||0)],
   ['공격 간격',(attackInterval()/(1+window.LeafEquipment.equippedBase(p,'gloves')/100)).toFixed(2)+'초'],['사거리',reach],
   ['치명타 확률',(critical?.critChance(p)??0)+'%'],['치명타 데미지',(critical?.critDamage(p)??0)+'%'],
   ['모험가 SP',skillPoints()],p.secondJob?['1차 / 2차 SP',jobPoints()+' / '+advancementPoints()]:['직업 SP',jobPoints()]
  ];
  const stats=el('dl','ll-values');
  for(const [label,value] of pairs){
   const cell=el('div','ll-value');
   if(label==='치명타 데미지')cell.title='치명타가 발생할 때 기본 피해에 더해지는 비율입니다.';
   cell.append(el('dt','',label),el('dd','',String(value)));stats.append(cell);
  }
  const title=head(23,'스탯','남은 포인트 '+availableStats());
  title.classList.add('ll-stat-title');
  side.append(title,stats);
  renderStatAllocation(side);
  side.querySelector('.stat-board-header h3')?.remove();
  if(!p.job)side.querySelector('.stat-board-header')?.remove();
  grid.replaceWith(board);
  if(p.job&&(window.LeafJobLayers?.firstJob(p)||window.LeafFirstJob?.advanced?.(p))&&window.LeafJobBoard){
   window.LeafJobBoard.render({hero,details,
    context:()=>({actor:p,slot:activeCharacterSlot,sex:custom.gender,job:p.job,kit:p.equipment?.weapon??null,armor:!!p.equipment?.armor,secondJob:p.secondJob}),
    character:{name:custom.name||'모험가',level:p.level,jobName:currentJobName(p)},
    weaponItems:currentWeapons(),uniform:currentArmor(),icon:kitIcon,
    changeNative:(kind,value)=>changeEquipment(kind,value),
    portrait:()=>portrait(true),
    refresh:()=>{if(menuOpen==='character'&&characterTab==='Equipment')refreshCharacter()},
    tips:info,compare:info.compare,detailPanel:info.panel,nativeDetail:gearStats,weaponInfo:(item,worn,id)=>kitInfo(id,item,worn),
    armorInfo:worn=>kitInfo('armor-'+p.job,{name:currentArmor(),def:2},worn,true),
    el,btn});
  }else if(p.job)hero.append(grid);
  else{
   const vista=el('div','ll-vista'),record=owner(),hoe=field.hoe();
   const gear=p.gear,bag=read(p).bag;
   const current=inspect=>same(record)&&panelActive('character',inspect)&&characterTab==='Equipment'&&
    p.gear===gear&&details.querySelector('.ll-board')===board;
   hero.append(head(22,custom.name||'모험가','Lv. '+p.level+' · '+(hoe?'호미 착용 중':'현재 장비')),vista);
   vista.append(portrait(true));
   for(let j=0;j<7;j++){
    const rows=bag.filter(r=>r.i%7===j),row=rows.find(r=>r.worn);
    const enabled=rows.length>0&&canSwap(j);
    const slot=btn('',enabled?()=>{
     if(!current()||!canSwap(j)||details.querySelector('.ll-swap'))return;
     hideTip();
     const snapshot=JSON.stringify(bag);
     const valid=()=>current()&&canSwap(j)&&snapshot===JSON.stringify(read(p).bag);
     if(!valid()){refreshCharacter();return}
     window.LeafGearSwap({details,slot,rows,bag,items,grade,glyph,el,btn,info,valid,
      inspect:r=>info.gear(p,record.slot,r.i,r.uid,true),
      apply:r=>perform(bound(),r.worn?'unequip':'equip',{uid:r.uid}),
      refresh(){
       if(!same(record)||menuOpen!=='character')return;
       refreshCharacter();
       details.querySelectorAll('.ll-spot')[j]?.focus({preventScroll:true});
      }
     });
    }:null,'ll-spot');
    slot.dataset.part=String(j);
    if(j===0&&window.LeafChapter?.broomWorn?.()){
     slot.append(broomIcon(),el('small','','빗자루'));
     slot.setAttribute('aria-label','기사단 빗자루 · 착용 중');
     slot.onclick=()=>{if(current()&&LeafChapter.broomWorn()&&LeafChapter.toggleBroom()){field.reset();refreshCharacter()}};
     slot.disabled=false;vista.append(slot);continue;
    }
    if(j===0&&hoe){
     slot.append(hoeIcon(),el('small','','호미'));
     slot.setAttribute('aria-label','베론의 호미 · 착용 중');slot.disabled=true;
    }else if(!row){
     slot.append(el('small','',j===0?'빈손':items[j].label));
     slot.setAttribute('aria-label',items[j].label+' · 미착용');slot.disabled=!enabled;
    }else{
     slot.append(glyph(row.i),el('small','',items[j].label));
     slot.setAttribute('aria-label',items[row.i].name+' · 착용 중');
     info.attach(slot,inspect=>current(inspect)&&p.gear?.equipped?.[items[j].id]===row.uid,()=>{
      const item=info.gear(p,record.slot,row.i,row.uid);
      return enabled&&item?{...item,help:'눌러서 장비 교체 또는 해제'}:item;
     });
    }
    if(enabled){
     slot.setAttribute('aria-haspopup','dialog');
     slot.setAttribute('aria-label',slot.getAttribute('aria-label')+' · 보유 '+rows.length+'개 보기');
     if(!row)slot.append(el('span','ll-swap-plus','+'));
    }
    vista.append(slot);
   }
  }
  effects(hero);
  board.append(hero,side);
 }
 let selection=null;
 function pick(mode,rows){
  if(!same(selection)||selection.mode!==mode||!rows.some(r=>r.key===selection.key))
   selection={...owner(),mode,key:rows[0]?.key};
  return rows.find(r=>r.key===selection.key);
 }
 // Only the bag uses owned instances. A sold item can still appear in the collection.
 const capacity=typeof StoryLedger==='undefined'?50:StoryLedger.capacity;
 const info=window.LeafItemDetails({items,ids,read,grade,shopName,prices,glyph,el});
 // Include ordinary higher-level pieces in trade and storage only. Keep the
 // 21 adventurer glyph indices and combat comparisons unchanged.
 function tradeView(expedition=false){
  const first=window.LeafFirstJob,stock=first?.tradeStock||first?.stock||[];
  // Some quest, crafted and boss items have a workshop price only. Show
  // owned copies in the expedition bag without adding them to NPC stock.
  const special=new Map();
  if(expedition&&first)for(const row of first.rows(p)){
   if(!first.offer(row.itemId))special.set(row.itemId,first.get(row.itemId));
  }
  const extra=special.size?stock.concat([...special.values()]):stock;
  const list=ids.concat(extra.map(x=>x.id)),catalog=items.concat(extra);
  const design=i=>extra[i-ids.length];
  function icon(i){
   const item=design(i);
   if(!item)return glyph(i);
   const art=first.icon(item);art.style.backgroundImage='none';art.classList.add('ll-icon');return art;
  }
  function detail(player,i,row){
   return {...first.detail(player,row||{itemId:list[i]}),icon:()=>icon(i)};
  }
  function inventory(player){
   const result=read(player),original=result.bag.length;
   for(const row of player.gear?.inventory||[]){
    const offer=first?.offer?.(row.itemId);
    const item=offer?.item||special.get(row.itemId);
    if(!item||row.pending)continue;
    const plan=first.plan(item);
    result.bag.push({i:list.indexOf(item.id),itemId:item.id,workshopOnly:!offer,part:window.LeafEquipment.slots.indexOf(item.kit?'blade':item.slot),
     uid:row.uid,grade:window.LeafEquipment.gradeOf(row),base:{text:plan.statText},option:window.LeafOptions.describe(row.options),
     level:row.enhance||0,worn:first.equipped(player,row),required:plan.level});
   }
   if(original&&result.bag.length>original)acquisitionOrder(player,result.bag);
   return result;
  }
  return {ids:list,items:catalog,glyph:icon,read:inventory,info:{...info,
   gear:(a,s,i,uid,...args)=>{
    if(!design(i))return info.gear(a,s,i,uid,...args);
    const row=uid==null?null:a.gear?.inventory?.find(r=>r.uid===uid&&r.itemId===list[i]);
    return uid!=null&&!row?null:detail(a,i,row);
   },
   receipt:(a,row)=>first?.offer?.(row.itemId)?detail(a,list.indexOf(row.itemId),row):info.receipt(a,row)}};
 }
 const hideTip=info.hide,organizer=window.LeafBag;
 function broomIcon(){
  const icon=el('i','ll-hoe');
  icon.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#48291c" stroke-width="2" stroke-linejoin="round"><path fill="#bd7731" d="M14 24 34 3 37 6 17 27Z"/><path fill="#fac453" d="M14 17 23 25 15 38 3 36 2 25Z"/><path stroke="#ac6b28" d="M14 23 5 32M16 25 9 35M19 26 13 35"/><path fill="#b63122" d="M13 18 17 15 26 23 22 27Z"/></g></svg>';
  return icon;
 }
 function hoeIcon(){
  const icon=el('i','ll-hoe');
  icon.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#432819" stroke-width="2" stroke-linejoin="round"><path fill="#c18543" d="M4 33 27 7l4 4L9 37H5Z"/><path fill="#888e88" d="M19 4h9l8 8-1 8-7 8-3-12-8-7Z"/></g><path fill="#fff5bb" d="M6 33 22 15 8 34ZM19 7l8-1 7 7-8-5ZM28 24l6-8-1 4Z"/></svg>';
  return icon;
 }
 function inventorySlots(list,scroll){
  const tab=inventoryTab;
  const rows=tab==='장비'?[]:Array.from(list.querySelectorAll('.gear-row'));
  list.replaceChildren();
  const record=owner(),host=p.job||tab!=='장비'?null:bound(),grid=el('div','ll-bag');
  grid.setAttribute('role','group');grid.setAttribute('aria-label',tab+' 보관함');grid.dataset.tab=tab;grid.tabIndex=0;
  grid.onscroll=hideTip;
  function add(icon,name,worn,action,quantity,extra='',detail,select){
   const gear=tab==='장비'||(tab==='소비'&&!!window.LeafSupplyUI);
   const index=grid.children.length;
   const cell=btn('',event=>{
    if(gear&&event?.detail>0){if(event.detail===1)select?.();return}
    if(!same(record)||menuOpen!=='inventory'||inventoryTab!==tab||!cell.isConnected||
       event?.detail>1||!action)return;
    hideTip();action();
    if(menuOpen==='inventory')document.getElementById('inventoryDetails').querySelectorAll('.ll-cell')[index]?.focus({preventScroll:true});
   },'ll-cell');
   if(quantity!=null){
    cell.title=name+' · '+quantity+'개'+(action?' · 사용':'');
    cell.append(el('span','ll-quantity',quantity.toLocaleString('ko-KR')));
   }
   const help=gear&&tab==='소비'?'더블 클릭으로 사용':gear?(action?'더블 클릭으로 '+(worn?'해제':'착용'):
    worn?'착용 중':training()?'먼저 지급받은 단검을 착용하세요':'조회 전용'):action?'눌러서 사용':'';
   if(gear){
    if(action)cell.ondblclick=()=>cell.onclick();
    cell.setAttribute('aria-label',name+' · '+help);cell.title='';
   }else cell.setAttribute('aria-label',cell.title);
   pressed(cell,worn);cell.setAttribute('aria-disabled',String(!action));
   cell.append(icon);grid.append(cell);
   info.attach(cell,inspect=>same(record)&&panelActive('inventory',inspect)&&inventoryTab===tab,()=>{
    const [title,...lines]=name.split(' · ');
    const specific=detail?.();
    if(specific===null)return null;
    return {title,tag:tab,detail:lines.join(' · '),icon:()=>icon.cloneNode(true),source:extra,
     meta:quantity==null?'':'보유 '+quantity.toLocaleString('ko-KR')+'개',help,...specific};
   },select);
   if(select){
    const focus=cell.onfocus;
    cell.onfocus=()=>{if(cell.matches(':focus-visible'))select();focus()};
   }
   return cell;
  }
  function markUpgrade(cell,trends){
   if(cell.getAttribute('aria-disabled')==='true'||!trends.includes('gain')||trends.includes('loss'))return;
   const arrow=el('span','lb-up','▲');arrow.setAttribute('aria-hidden','true');cell.append(arrow);
   cell.setAttribute('aria-label',cell.getAttribute('aria-label')+' · 능력치 상승');
  }
  let managed,storedCount=0,jobCount=null;
  if(tab==='소비'&&window.LeafSupplyUI){
   window.LeafSupplyUI.renderBag({add,grid,list,record,hide:hideTip});
  }else if(tab!=='장비'){
   // Keep the native icons and potion action, including the lesson checks.
   const counts=tab==='소비'?[p.potions]:[...(p.kingTokens?[p.kingTokens]:[]),...Object.values(p.loot||{})];
   rows.forEach((row,i)=>{
    if(!(counts[i]>0))return;
    const use=row.querySelector('.leaf-action');
    add(row.children[0],row.querySelector('h3').textContent,false,
     use&&!use.disabled?()=>use.onclick():null,counts[i],'',()=>tab==='소비'?
      {detail:['hp','mp'].map(k=>{const n=window.LeafConsumables?.catalog().mixed_potion[k];return n&&k.toUpperCase()+' +'+n}).filter(Boolean).join(' · '),source:'미아 · 다친 상처',help:use?.disabled?'HP와 MP가 가득해요.':'눌러서 사용'}:
      {detail:row.querySelector('small')?.textContent?.split(' · ').slice(1).join(' · ')||'기타 아이템'});
   });
   // The harvest receipt is the unique, non-tradable keepsake, including legacy saves.
   if(tab==='기타'&&p.story?.journal?.harvest?.paid?.[10]!=null){
    const badge=el('img','gear-icon');badge.src='assets/story/feast/badge.webp';badge.alt='';
    add(badge,'보리 기사단의 훈장',false,null,1,'오랜만의 평화',
     ()=>({detail:'루시와 테오가 서툰 손으로 직접 엮은 작은 훈장.',help:'세상에서 가장 작은 기사단이 가장 용감한 기사에게 수여했다. · 판매 불가'}));
   }
   if(tab==='기타'&&window.LeafMaterials){
    for(const [id,n] of window.LeafMaterials.entries(p)){
     const item=window.LeafMaterials.get(id);
     add(window.LeafMaterials.icon(id),item.name,false,null,n,item.source,()=>{
      const use=window.LeafLife?.materialInfo?.(record.player,id);
      const sale='판매가 '+item.price+' 코인';
      if(!use)return {detail:'일반 전리품 · '+sale,help:'상점의 기타 탭에서 판매할 수 있어요.'};
      return {detail:'쓰임새　'+use.uses.join(' · '),source:use.source,
       meta:'보유 '+n.toLocaleString('ko-KR')+'개 · '+sale,help:use.help};
     });
    }
   }
  }else if(p.job){
   const jobPlan=window.LeafJobLayers?.firstJob;
   const armorPlan=jobPlan?.(p,null),first=window.LeafFirstJob;
   function addDefaults(){
    for(const [id,item] of Object.entries(currentWeapons())){
     const plan=jobPlan?.(p,id);
     const worn=p.equipment?.weapon===id&&!(first?.eligible(p)&&p.gear?.firstEquipped?.weapon);
     const fixed=worn&&first?.advanced?.(p);
     add(gearIcon(id),item.name+' · '+gearStats(item),worn,fixed?null:()=>changeEquipment('weapon',worn?null:id),
      null,'',()=>{
       const data=kitInfo(id,item,worn);
       if(fixed)data.help='착용 중 · 같은 계열 무기로 교체할 수 있어요.';
       return plan?{...data,tag:plan.weaponTag}:data;
      });
    }
    const armor=currentArmor();
    if(armor)add(gearIcon('armor-'+p.job),armor+' · 방어력 +2',!!p.equipment?.armor,()=>changeEquipment('armor',!p.equipment?.armor),
     null,'',()=>{
      const data=kitInfo('armor-'+p.job,{name:armor,def:2},!!p.equipment?.armor,true);
      return armorPlan?{...data,tag:armorPlan.armorTag}:data;
     });
   }
   // Keep old rows in the same grid, using their original inventory UIDs.
   const promoted=first?.eligible(p),owned=promoted?first.rows(p):[];
   const usage=promoted?window.LeafEquipment.bagUsage(p):null;
   if(promoted)jobCount=usage.used;
   const catalog=[...items,...owned.map(r=>first.get(r.itemId))];
   const old=read(p).bag.map(r=>({...r,itemId:ids[r.i],stored:true}));
   storedCount=old.length;
   const bag=owned.map((r,n)=>{
    const i=items.length+n,item=catalog[i];
    return {i,itemId:r.itemId,uid:r.uid,level:r.enhance,worn:first.equipped(p,r),
     grade:window.LeafEquipment.gradeOf(r),part:Object.keys(window.LeafFirstJobGearData.slots).indexOf(item.slot),
     option:window.LeafOptions.describe(r.options)};
   }).concat(old);
   if(storedCount&&owned.length)acquisitionOrder(p,bag);
   if(bag.length){
    const gear=p.gear,active=inspect=>same(record)&&p.gear===gear&&panelActive('inventory',inspect)&&inventoryTab===tab&&grid.isConnected;
    managed=organizer.controls({view:organizer.sync(p,record.slot),bag,capacity,usage,items:catalog,el,btn,pressed,list,active,
     searchable:true,refresh(reset){if(reset)grid.scrollTop=0;refreshInventory()}});
    if(!managed.filtering)addDefaults();
    for(const entry of managed?.rows||[]){
     if(entry.stored){
      const {i,uid,level}=entry;
      const it=first?.piece(ids[i]);
      const toggle=first?.usable(p,it)?()=>first.equip(record.player,record.slot,it.slot,entry.worn?null:uid):null;
      const cell=add(glyph(i),items[i].name+' · 모험가',entry.worn,toggle,null,'',()=>{
       const data=info.gear(p,record.slot,i,uid);
       if(!toggle||!data)return data;
       return {...data,
        help:'더블 클릭으로 '+(entry.worn?'해제':'착용')+(it.slot==='weapon'?' · 전직 스킬은 직업 무기 착용 시 사용 가능':'')};
      },()=>{if(active())managed.choose(entry)});
      managed.decorate(cell,entry);
      if(level)cell.append(el('span','ll-quantity','+'+level));
      continue;
     }
     const row=owned[entry.i-items.length];
     const item=first.get(row.itemId),worn=first.equipped(p,row);
     const toggle=()=>first.equip(record.player,record.slot,item.slot,worn?null:row.uid);
     const cell=add(first.icon(item),item.name,worn,first.usable(p,item)?toggle:null,null,'',()=>first.detail(p,row),()=>{if(active())managed.choose(entry)});
     const badges=managed.decorate(cell,entry);
     if(badges)cell.setAttribute('aria-label',cell.getAttribute('aria-label')+' · '+badges);
     if(!first.usable(p,item))cell.append(el('span','lb-level',first.plan(item).level>p.level?'Lv.'+first.plan(item).level:'직업 제한'));
     else if(!worn)markUpgrade(cell,first.comparison(p,row).map(f=>f[2]));
     if(row.enhance)cell.append(el('span','ll-quantity','+'+row.enhance));
    }
   }else addDefaults();
  }else{
   const a=p.story;
   if(window.LeafChapter?.hasBroom?.()){
    const worn=LeafChapter.broomWorn();
    const tool=add(broomIcon(),'기사단 빗자루 · 청소용',worn,()=>{
     if(!LeafChapter.toggleBroom(uid=>perform(host,'unequip',{uid})))return;
     field.reset();refreshInventory();
    },null,'',()=>({tag:'퀘스트 장비',detail:'장착 후 기본 공격으로 먼지구름을 세 번 쓸어 내세요.'}));
    if(!worn&&LeafChapter.needsBroom?.())tool.classList.add('ll-objective');
   }
   if(a?.id==='farm'&&a.status==='active'&&a.hoeIssued){
    const hoe=add(hoeIcon(),'베론의 호미 · 당근 수확용 농기구',!!a.hoe,a.hoe?null:()=>{
     if(p.story!==a||!Story.match())return;
     Story.practice('farm');if(a.hoe)closeMenu();else refreshInventory();
    },null,'베론의 농장 · 농장 일을 마치면 돌려줘요.',()=>({tag:'퀘스트 장비',meta:a.hoe?'착용 중':'착용 후 당근을 수확하세요.'}));
    if(!a.hoe)hoe.classList.add('ll-objective');
   }
   const {read,items,ids,glyph,info}=tradeView();
   const {bag}=read(p),gear=p.gear;
   const active=inspect=>same(record)&&p.gear===gear&&panelActive('inventory',inspect)&&inventoryTab===tab&&
    document.getElementById('inventoryDetails').querySelector('.ll-bag')===grid;
   const hat=a?.id==='veronTrade'&&a.status==='active'&&a.count===2?a.hatUid:null;
   const pair=hat?[hat]:a?.id==='gear'&&a.status==='active'&&!a.count?a.blades:null;
   const view=organizer.sync(p,record.slot);
   if(pair){
    view.filter='all';
    bag.sort((x,y)=>Number(pair.includes(y.uid))-Number(pair.includes(x.uid)));
    if(hat)list.append(el('p','ll-training','방금 산 밀짚모자를 더블 클릭해 장착하세요.'));
    else if(a.chapter&&window.LeafChapter?.on()&&pair.every(id=>bag.some(r=>r.uid===id))){
     list.append(el('p','ll-training',items[ids.indexOf('iron_dagger')].name+' +3 · '+items[ids.indexOf('steel_hunting_knife')].name+' +6　강한 무기를 더블 클릭하세요.'));
     LeafChapter.record('gear','compare');
    }else list.append(el('p','ll-training','레온의 무기 두 자루를 비교하고 더 강한 쪽을 더블 클릭하세요.'));
   }
   if(bag.length)managed=organizer.controls({view,bag,capacity,items,grades,el,btn,pressed,list,active,searchable:true,
    objective:training()?a.knifeUid:pair,refresh(reset){if(reset)grid.scrollTop=0;refreshInventory()}});
   for(const row of managed?.rows||[]){
    const {i,uid,worn,level}=row;
    const base=row.base.text,option=row.option;
    const name=grades[row.grade-1]+' · '+items[i].name+(level?' +'+level:'')+
     (option.rank&&base==='추가 효과 없음'?'':' · '+base)+
     (option.rank?' · '+option.label+' 옵션 '+option.text+(option.protected?' · 자동 판매 보호':''):'');
    const locked=!!row.required||!worn&&!window.LeafEquipment.canWear(p,ids[i]);
    const use=locked?null:training()?uid===a.knifeUid?()=>{if(Story.wearKnife(uid))closeMenu()}:null:
     host?()=>request(host,worn?'unequip':'equip',{uid}):null;
    const cell=add(glyph(i),name,worn,use,null,'',()=>{
     const data=info.gear(p,record.slot,i,uid);
     const marks=badges.split(' · ').filter(x=>x&&x!=='신규');
     if(data&&marks.length)data.meta+=' · '+marks.join(' · ');
     return data;
    },()=>{if(active())managed.choose(row)});
    if(training()&&uid===a.knifeUid)cell.classList.add('lt-knife');
    if(hat&&uid===hat)cell.classList.add('lt-hat');
    const badges=managed.decorate(cell,row);
    if(locked)cell.append(el('span','lb-level','Lv.'+(row.required||window.LeafEquipment.levelOf(ids[i]))));
    else if(!worn&&use)markUpgrade(cell,info.gear(p,record.slot,i,uid).changes.map(c=>c.trend==='up'?'gain':'loss'));
    if(badges)cell.setAttribute('aria-label',cell.getAttribute('aria-label')+' · '+badges);
    if((training()&&a.knifeUid===uid)||pair?.includes(uid))cell.classList.add('ll-objective');
   }
  }
  // Default and carried equipment are visible but don't spend promoted bag slots.
  const count=grid.children.length,used=jobCount??count;
  for(let i=used;!managed?.filtered&&i<capacity;i++){
   const empty=el('span','ll-free');empty.setAttribute('aria-hidden','true');grid.append(empty);
  }
  if(jobCount!==null){
   const waiting=p.gear?.inventory?.filter(r=>r.pending&&window.LeafFirstJob.get(r.itemId)).length||0;
   grid.append(el('span','ll-count',(storedCount?'모험가 '+storedCount+'개 · 가방 ':'')+jobCount+' / '+capacity+(waiting?' · 대기 '+waiting:'')));
  }else if(!managed&&count<=capacity)grid.append(el('span','ll-count',count+' / '+capacity));
  list.append(grid);grid.scrollTop=scroll;
  if(count)list.append(el('small','ll-bag-guide',tab==='장비'?'길게 눌러 정보 보기 · 두 번 눌러 착용 또는 해제':
   tab==='소비'?'길게 눌러 정보 보기 · 두 번 눌러 사용':'길게 눌러 정보 보기'));
  const tile=grid.querySelector('.ll-objective');
  if(tile&&grid.clientHeight){
   const r=tile.getBoundingClientRect(),g=grid.getBoundingClientRect();
   if(r.top<g.top||r.bottom>g.bottom)grid.scrollTop+=r.top-g.top-(g.height-r.height)/2;
  }
 }
 // Use the equipped UID for every comparison, independent of field dress-up.
 function browse(mode,root){
  const {bag,book,coins}=read(p),shop=mode==='duncan';
  const host=bound(),visitor=owner(),counter=store;
  const gear=p.gear;
  if(shop)organizer.sync(p,visitor.slot);
  const protectedItem=r=>organizer.protectedItem(visitor.player,visitor.slot,{uid:r.uid,itemId:ids[r.i]});
  const atCounter=()=>same(visitor)&&p.gear===gear&&store===counter&&!!counter&&!counter.forge&&
   counter.host===host&&started&&!p.job&&Story.shopAt()?.target===mode&&root.querySelector('.ll-catalog')===box;
  const quotes=new Map();
  const price=i=>{
   if(!quotes.has(i))quotes.set(i,host?host.price('buy',mode,ids[i]):prices[i]);
   return quotes.get(i);
  };
  const cost=i=>price(i)==null?'판매 준비 중':price(i)+' 코인';
  const rows=ids.map((id,i)=>({i,key:id})).filter(r=>window.LeafEquipment.stockedBy(mode,r.key));
  if(shop&&host){
   for(const r of bag){
    if(!r.worn&&r.uid!==window.LeafEquipment.lessonKnifeUid(p.story)&&!rows.some(x=>x.i===r.i))
     rows.push({i:r.i,key:ids[r.i],resale:true});
   }
  }
  const selected=pick(mode,rows),box=el('div','ll-catalog'),left=el('section','ll-rack');
  left.append(head(22,shopName(rows[0].i),coins.toLocaleString('ko-KR')+' 코인'));
  if(shop){
   const waiting=p.gear?.inventory?.filter?.(x=>x?.pending).length||0;
   left.append(el('small','','가방 '+bag.length+' / '+capacity+(waiting?' · 판매 시 대기 장비 '+waiting+'개부터 수령':'')));
  }
  if(shop&&host?.perform){
   const bulk=organizer.sellButton({player:p,slot:visitor.slot,shop:mode,host,current:atCounter,items,btn,
    done(message){if(same(visitor)&&store===counter)report(message)}});
   if(bulk)left.append(bulk);
  }
  const grid=el('div','ll-grid');
  for(const row of rows){
   const {i}=row;
   const b=btn('',()=>{
    selection={...owner(),mode,key:row.key};
    const scroll=grid.scrollTop;
    root.replaceChildren();browse(mode,root);
    root.querySelector('.ll-grid').scrollTop=scroll;
    root.querySelector('[aria-pressed="true"].ll-cell')?.focus({preventScroll:true});
   },'ll-cell');
   pressed(b,row.key===selected.key);
   const text=row.resale?'판매 전용':cost(i);
   b.append(glyph(i),el('small','',text));b.title=items[i].name;
   b.setAttribute('aria-label',b.title+' · '+text);grid.append(b);
   info.attach(b,()=>same(visitor)&&store===counter&&!!store&&!store.forge,()=>({...info.gear(p,visitor.slot,i),
    help:row.resale?'판매 전용':'구매가　'+cost(i)}));
  }
  left.append(grid);
  const {i}=selected,part=i%7,shown=at(state().mask,part);
  const side=el('section','ll-item');
  side.append(head(i,items[i].name,grade(i)));
  const figures=el('div','ll-compare');
  const selectedInfo=info.gear(p,visitor.slot,i);
  figures.append(info.panel(selectedInfo),el('small','',selected.resale?'보유 장비 판매':(host?'가격　':'시험 가격　')+cost(i)));
  if(state().preview)figures.append(el('small','','외형 미리보기　'+(shown>=0?items[shown].name:part===0?(field.hoe?.()?'호미':'빈손'):'기본 복장')));
  if(i===0){
   if(shop&&!p.gear?.claimed?.['story.knife'])
    figures.append(el('small','','던컨의 단검 수업을 수락하면 무쇠 단검을 받아요.'));
  }
  if(shop){
   const stage=el('div','ll-vista ll-shop-view');stage.append(portrait());side.append(stage);
  }
  const controls=el('div','ll-controls');controls.append(tryButton(i),undo());
  if(host?.perform){
   if(shop){
    const quoted=price(i);
    if(quoted!=null){
     const buy=btn('구매',()=>request(host,'buy',{shop:mode,itemId:ids[i],quoted}));
     buy.disabled=coins<quoted||bag.length>=capacity;controls.append(buy);
    }
    for(const owned of bag.filter(x=>x.i===i&&!x.worn&&x.uid!==window.LeafEquipment.lessonKnifeUid(p.story))){
     const amount=host.price('sell',mode,ids[i]);
     if(amount==null)continue;
     const blocked=protectedItem(owned),row=gear?.inventory?.find(r=>r?.uid===owned.uid);
     const name=items[i].name+' +'+owned.level;
     const canSell=()=>!!row&&atCounter()&&!blocked&&!protectedItem(owned)&&
      gear?.inventory?.includes(row)&&row.uid===owned.uid&&row.itemId===ids[i]&&!row.pending&&
      (row.enhance??0)===owned.level&&!Object.values(gear.equipped||{}).includes(owned.uid)&&
      owned.uid!==window.LeafEquipment.lessonKnifeUid(p.story)&&host.price('sell',mode,ids[i])===amount;
     const text=blocked?'판매 보호 +'+owned.level:'판매 +'+owned.level+' · '+amount+' 코인';
     const sell=btn(text,()=>{
      if(!canSell())return;
      window.LeafOptions.confirmSale(box,[{source:row,name,index:i,quoted:amount}],p,amount,1,canSell,()=>{
       request(host,'sell',{shop:mode,uid:owned.uid,quoted:amount});
      });
     });
     if(owned.option.rank&&!blocked){
      sell.dataset.rank=String(owned.option.rank);
      sell.dataset.option=owned.option.label+(owned.option.protected?' · 보호':'');
      sell.setAttribute('aria-label',text+' · '+sell.dataset.option+' · '+owned.option.text);
     }
     if(blocked){
      sell.setAttribute('aria-disabled','true');sell.classList.add('lb-protected');
      sell.title='가방에서 즐겨찾기와 판매 잠금을 해제하세요.';
     }
     controls.append(sell);
     info.attach(sell,()=>same(visitor)&&store===counter&&!store.forge,()=>{
      const item=info.gear(p,visitor.slot,i,owned.uid);
      return item&&{...item,help:blocked?'가방에서 즐겨찾기와 판매 잠금을 해제하세요.':owned.option.protected?'판매하려면 이번 한 번만 보호를 해제하세요.':'판매가　'+amount+' 코인 · 판매 전 확인'};
     });
    }
   }
  }
  side.append(figures,controls,notice());
  box.append(left,side);root.append(box);
 }
 // Floating panels temporarily change menuOpen. Wait for the panel to
 // finish rendering before validating and updating its associated counter.
 function refreshCounter(){
  const visit=store;
  if(visit?.syncGear&&!visit.forge)queueMicrotask(()=>{
   if(store===visit&&!visit.forge)visit.syncGear();
  });
 }
 const originalCharacter=refreshCharacter,originalInventory=refreshInventory;
 refreshCharacter=function(...args){
  refreshCounter();
  characterTab='Equipment';
  hideTip();originalCharacter(...args);
  if(menuOpen==='character')character(document.getElementById('characterDetails'));
 };
 const showBook=window.LeafCodex({ids,items,read,info,grade,shopName,el,btn,glyph,head,pressed,portrait,tryButton,undo,notice});
 let previousTab='장비',bookView=null;
 function openBlueprint(){
  const plan=window.LeafLife?.blueprint?.(p);
  if(!plan)return;
  openBook(plan);
 }
 function openBook(request,smith){
  const fromSmith=smith&&smith===store&&store.expedition==='smith'&&same(store)&&request?.recipe?.key;
  if(!started||!p?.story||p.hp<=0||window.leafLoading||Story.paused||capturing||store&&!fromSmith||
     menuOpen&&menuOpen!=='inventory'||document.querySelector('dialog:modal'))return;
  const windows=window.LeafWindows;
  const focus=request?.recipe?.key&&request?.part>=4;
  if(!focus&&inventoryTab==='도감'&&(windows?.has('inventory')||menuOpen==='inventory')){
   if(windows)windows.hide('inventory');else closeMenu();
   return;
  }
  previousTab=inventoryTab==='도감'?'장비':inventoryTab;
  bookView=focus?{...owner(),filter:0,index:0,catalogMode:'craft',lifeBand:request.part,gearFirst:!!request.recipe.gear,focusPinned:true}:null;
  inventoryTab='도감';
  if(windows)windows.open('inventory');else switchWithBook('inventory');
  if(!(windows?.has('inventory')||menuOpen==='inventory'))inventoryTab=previousTab;
 }
 const nav=btn('도감 ',openBook,'navbutton');
 const bookKey=el('kbd');bookKey.dataset.bind='codex';
 nav.id='openCodex';nav.append(bookKey);
 document.getElementById('openInventory')?.after(nav);
 const bookButton=el('div','lc-search');
 const query=el('input','');query.type='search';query.maxLength=60;
 query.placeholder='세트명 또는 장비 이름';query.setAttribute('aria-label',query.placeholder);
 bookButton.append(btn('검색',null,'ll-book-button'),query);
 const closeWithBook=closeMenu;
 closeMenu=function(...args){
  window.LeafJobBoard?.reset();
  if((!window.LeafWindows||menuOpen==='inventory')&&inventoryTab==='도감'){inventoryTab=previousTab;bookView=null;if(bookButton.parentNode)bookButton.remove()}
  return closeWithBook.apply(this,args);
 };
 const switchWithBook=openMenu;
 openMenu=function(type,...args){
  if(!window.LeafWindows&&type!=='character')window.LeafJobBoard?.reset();
  if(!window.LeafWindows&&inventoryTab==='도감'){inventoryTab=previousTab;bookView=null;if(bookButton.parentNode)bookButton.remove()}
  return switchWithBook.call(this,type,...args);
 };
 refreshInventory=function(...args){
  refreshCounter();
  const root=document.getElementById('inventoryDetails');
  hideTip();
  const old=root?.querySelector('.ll-bag');
  const scroll=old?.dataset.tab===inventoryTab?old.scrollTop:0;
  const bookScroll=same(bookView)?root?.querySelector('.ll-grid.ll-book')?.scrollTop:0;
  // A successful craft or claim also schedules an inventory refresh to update
  // the equipment book. Preserve the visible result across that second render.
  if(inventoryTab==='도감'&&same(bookView)&&!bookView.focusPinned){
   const life=root?.querySelector('.life-list'),notice=root?.querySelector('.life-notice');
   if(life){
    bookView.lifeScroll=life.scrollTop;
    if(notice?.dataset.result)bookView.lifeNotice=notice.textContent;
   }
  }
  originalInventory(...args);
  if(menuOpen!=='inventory'||!root)return;
  const list=root.querySelector('.inventory-list'),book=inventoryTab==='도감';
  const footer=document.getElementById('inventoryPanel').querySelector('.inventory-footer');
  if(!list||!footer)return;
  if(window.LeafChapterUI&&!book)window.LeafChapterUI.tab(root);
  if(book){
   if(bookButton.parentNode!==footer)footer.prepend(bookButton);
   document.getElementById('windowTitle').textContent='도감';
  }else if(bookButton.parentNode)bookButton.remove();
  list.classList.add('ll-list');
  if(book){
   if(!same(bookView))bookView={...owner(),filter:0,index:0};
   const view=bookView;
   delete view.focusPinned;
   showBook(list,view,()=>same(view)&&menuOpen==='inventory'&&inventoryTab==='도감'&&
    root.isConnected&&root.querySelector('.ll-list')===list);
   list.querySelector('.ll-grid.ll-book').scrollTop=bookScroll||0;
  }else{
   bookView=null;
   if(inventoryTab==='퀘스트'&&window.LeafChapterUI)window.LeafChapterUI.bag(list);
   else inventorySlots(list,scroll);
  }
 };
 const windShop=target=>['windhaven_general','windhaven','windvale'].includes(target);
 // New 잡화상점 use a stable generalStore counter in map.shops. Keep the legacy save keys.
 function supplyShop({scene,target,generalStore}){
  if(generalStore)return scene;
  if(scene==='caldeonCity'&&target==='caldeon_potion')return 'caldeon';
  if(scene==='village'&&target==='mia')return 'sunleaf';
  if(scene==='camp'&&target==='camp')return 'camp';
  if(windShop(target))return 'windhaven';
  return null;
 }
 const windGear=target=>['windhaven_weapon','windhaven_armor','windhaven_smith'].includes(target);
 const trading=()=>p.story?.id==='veronTrade'&&p.story.status==='active'&&p.story.count<2;
 function explainHat(visit){
  const a=p.story;
  if(!visit.lesson||!same(visit)||!trading()||a.count!==1||a.hatExplained||visit.explained||
     Story.paused||!started||Story.shopAt()?.target!=='duncan'||!StoryDialogue.open)return;
  visit.explained=true;
  StoryDialogue.open({id:'duncanHat',npc:'던컨'},'field',()=>{
   if(!same(visit)||p.story!==a||a.count!==1)return;
   a.hatExplained=true;save();
  });
 }
 function available(request){
  if(!started||menuOpen||window.leafLoading||Story.paused||StoryEvents.active()||
     StoryDialogue.active()||StoryTrial.active()||!Story.here())return null;
  // Life instructors choose between a quest and a counter in their own
  // dialogue. Never turn a nearby instructor into an automatic shop prompt.
  if(request?.toolKind){
   const life=window.LeafLife,kind=request.toolKind;
   if(!['mine','gather','explore'].includes(kind)||request.target!=='life_'+kind||
      request.scene!==MAPS[p.map]?.storyId||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0||
      !p.story||!(p.hp>0)||!life?.atTool?.(kind)||!life.tools||!life.tool||!life.buyTool)return null;
   return request;
  }
  if(request?.expedition&&request!==window.LeafExpeditionShop?.counter?.())return null;
  if(request?.expedition==='smith')return window.LeafConsumables?.snapshot().shop==='road'?request:null;
  const s=Story.shopAt();
  if(!s||s.expedition&&window.LeafExpeditionShop?.counter?.()!==s)return null;
  // These NPCs are greeted by their district. Only that exact counter may
  // open the common market; leave its talk prompt and input to the map.
  if(request?.cityMarket||s.cityMarket){
   if(request!==s||!window.LeafEquipment.cityDesk(s,MAPS[p.map],p)||s.kind==='smith')return null;
   if(s.generalStore&&window.LeafConsumables?.snapshot().shop!==s.scene)return null;
   return s;
  }
  const supply=supplyShop(s);
  if(p.job&&!supply&&!window.LeafEquipment.promotedDesk(s,MAPS[p.map]))return null;
  if(supply){
   if(!window.LeafSupplyUI||window.LeafConsumables?.snapshot().shop!==supply)return null;
  }else if(!windGear(s.target)&&!(s.scene==='village'&&s.target==='duncan'))return null;
  if(typeof LeafHarbor!=='undefined'&&LeafHarbor.armorDirections?.(s))return s;
  if(s.target==='duncan'&&trading())return s;
  if(s.target==='mia'&&p.story?.id==='miaMana'&&p.story.status==='active'&&!p.story.count)return s;
  // A moved speaker or a collection target keeps priority over the counter.
  const point=Story.target(),npc=Story.marker();
  if((point&&Math.abs(p.x-point[0])<95&&Math.abs(p.y-point[1])<64)||
    (npc!=null&&Math.abs(p.x-npc)<=134))return null;
  return s;
 }
 const dialog=el('dialog','ll-shop'),body=el('div','ll-shop-body'),prompt=btn('',openShop,'ll-shop-prompt');
 prompt.hidden=true;
 const bar=el('header','ll-shop-head');
 const label=el('strong');
 const exit=btn('닫기',closeShop);
 dialog.append(bar,body);
 document.body.append(dialog,prompt);
 function closeShop(){
  if(!store)return;
  const session=store;store=redraw=null;
  hideTip();session.forge?.close();
  dialog.querySelector('.lo-sale[open]')?.close();
  dialog.close();body.replaceChildren();bar.replaceChildren();bar.hidden=false;
  if(!window.LeafWindows){Story.paused=session.paused;clearHeldInputs()}
  document.getElementById('world')?.focus({preventScroll:true});
  session.host?.close?.();
  window.LeafBuyback?.clear?.(session.player);
  if(session.lesson&&same(session)){
   hud();
   if(!window.LeafWindows)explainHat(session);
  }
 }
 function teachTrade(){
  return trading()&&available()?.target==='duncan'&&openShop();
 }
 window.LeafToolShop=Object.freeze({
  open(kind,npcName){
   if(!started||!p?.story||!['mine','gather','explore'].includes(kind)||typeof npcName!=='string'||!npcName.trim())return false;
   return openShop(Object.freeze({toolKind:kind,target:'life_'+kind,scene:MAPS[p.map]?.storyId,name:npcName+' · 생활 도구'}));
  }
 });
 function openShop(request){
  const at=available(request);
  if(!at||store)return false;
  if(typeof LeafHarbor!=='undefined'&&LeafHarbor.armorDirections?.(at))return LeafHarbor.residentTalk();
  const expedition=at.expedition;
  const only=!at.toolKind&&!!(expedition||supplyShop(at)),host=only&&!expedition?null:bound(true);
  if(expedition&&!host?.open)return false;
  if(only&&!(window.LeafMarket&&window.LeafSupplyUI?.market))return false;
  // Never alias Windhaven to another merchant or enable preview trading here.
  const smith=at.target==='windhaven_smith';
  if((at.toolKind||windGear(at.target)||at.cityMarket&&!only)&&(!host?.open||!(smith?host.forge:window.LeafMarket&&host.price&&host.perform)))return false;
  if(host?.open&&!host.open(at))return false;
  window.LeafBuyback?.clear?.(p);
  store={...owner(),paused:Story.paused,host,target:at.target,scene:at.scene,lesson:trading()&&at.target==='duncan',
   toolKind:at.toolKind,expedition,bagTab:expedition==='general'?'소비':'장비'};
  try{
   prompt.hidden=true;if(!window.LeafWindows){Story.paused=true;clearHeldInputs()}
   label.textContent=(at.name||(only?'잡화상점':'장비 상점'))+(host||only?'':' · 외형 시험');
   if(p.job&&at.scene==='windhaven'&&!only&&!smith&&!at.toolKind)
    label.textContent+=at.target==='windhaven_weapon'&&p.secondJob?' · 모험가용 (2차 직업 착용 불가)':' · 모험가용';
   dialog.setAttribute('aria-label',label.textContent);
   const visit=store,job=p.job,second=p.secondJob,map=MAPS[p.map],ledger=p.gear;
   const atCounter=()=>{
    if(store!==visit||!same(visit)||!started||job!==p.job)return false;
    if(expedition)return map===MAPS[p.map]&&p.secondJob===second&&p.gear===ledger&&
     window.LeafExpeditionShop?.counter?.()===at;
    if(at.toolKind)return map===MAPS[p.map]&&second===p.secondJob&&p.hp>0&&!window.leafLoading&&
     !menuOpen&&!!window.LeafLife?.atTool?.(at.toolKind);
    const desk=Story.shopAt();
    if(at.cityMarket)return desk===at&&map===MAPS[p.map]&&second===p.secondJob&&!window.leafLoading&&
     !menuOpen&&window.LeafEquipment.cityDesk(at,map,p);
    // Sunleaf creates a fresh descriptor per lookup. Overseas desks have stable identities.
    return job&&at.scene!=='village'?desk===at:desk?.target===at.target&&desk.scene===at.scene;
   };
   const supplies=window.LeafSupplyUI&&window.LeafConsumables.snapshot().shop;
   // Inventory and equipment panels can stay open next to the counter.
   // Compare only the seven equipped UIDs. Never interrupt a confirmation.
   if(expedition){
    const parts=Object.keys(window.LeafFirstJobGearData?.slots||{});
    visit.syncGear=()=>{
     for(const part of parts){
      if(visit.worn[part]===ledger.firstEquipped?.[part])continue;
      if(atCounter()&&!dialog.querySelector('dialog[open]'))redraw();
      break;
     }
    };
   }
   let supplyMode=only;
   redraw=(message='')=>{
    if(visit!==store||visit.forge)return;
    if(expedition)visit.worn={...ledger.firstEquipped};
    hideTip();body.replaceChildren();
    if(supplyMode){
     const current=()=>atCounter()&&!visit.forge&&supplyMode;
     const supply=window.LeafSupplyUI.market(visit,at.target,current);
     if(supply){
      const counter=expedition?{
       price:(kind,...args)=>(kind==='supply'||kind==='buy'?supply.host:host).price(kind,...args),
       perform:supply.host.perform,checkout:host.checkout
      }:supply.host;
      const stock=expedition?tradeView(true):{glyph,ids,items,info,read};
      window.LeafMarket({root:body,visit,shop:at.target,host:counter,supply,el,btn,...stock,grades,organizer,capacity,pressed,redraw,current});
     }
    }else if(window.LeafMarket&&host){
     const ownGear=p.gear;
     window.LeafMarket({root:body,visit,shop:at.target,host,el,btn,...tradeView(),grades,organizer,capacity,pressed,redraw,
      current:()=>atCounter()&&p.gear===ownGear&&!visit.forge});
    }else browse(at.target,body);
    if(dialog.open)explainHat(visit);
   };
   bar.replaceChildren(label);
   if(expedition==='smith'){
    // Keep the visit, cart and buyback receipts alive while changing services.
    const manage=tools=>{
     if(!atCounter()||visit.forge||body.querySelector('dialog[open]'))return;
     hideTip();
     const back=()=>{
      if(!atCounter()||!visit.forge)return;
      visit.forge.close();visit.forge=null;bar.hidden=false;redraw();
     };
     const panel=window.LeafFirstWorkshop.open(at.x,undefined,undefined,{root:body,tools,back,close:closeShop});
     if(panel){bar.hidden=true;visit.forge=panel}
    };
    bar.append(btn('장비 관리',()=>manage(false),'ll-button lfw-manage'));
    const part=4+map.finale.chapter;
    const plan=window.LeafLife?.smithPlan?.(p,part);
    if(plan?.recipe){
     const make=btn('장비 제작',()=>{
      if(!atCounter()||visit.forge||body.querySelector('dialog[open]'))return;
      const current=LeafLife.smithPlan(p,part);
      if(!current?.recipe)return;
      // Keep the counter alive beneath the book until the player actually leaves.
      if(window.LeafWindows&&window.LeafBuyback?.hasReceipts?.(p)){
       hideTip();openBook(current,visit);return;
      }
      closeShop();
      if(same(visit)&&MAPS[p.map]===map)openBook(current);
     },'ll-button lfw-craft');
     make.title=plan.tracked?'추적 중 · '+plan.recipe.name:plan.pick?'첫 제작 추천 · '+plan.pick.name:'이 지역의 장비 제작법 보기';
     bar.append(make);
    }else if(plan&&part===4&&p.level===30){
     const locked=btn('장비 제작 · Lv.31',null,'ll-button lfw-craft');
     locked.disabled=true;
     locked.title='31레벨부터 이곳에서 내 직업에 맞는 장비를 제작할 수 있어요.';
     bar.append(locked);
    }
    bar.append(btn('보급품',()=>manage(true)));
   }
   if(supplies&&!only&&!at.toolKind&&!at.cityMarket&&!windGear(at.target)){
    const swap=btn('잡화',()=>{
     if(visit!==store||!same(visit)||visit.forge)return;
     visit.feedback='';visit.stockScroll=0;visit.bagScroll=0;supplyMode=!supplyMode;swap.textContent=supplyMode?'장비':'잡화';redraw();dialog.scrollTop=0;
    },'ll-button lsu-toggle');
    bar.append(swap);
   }
   if(at.target==='duncan'&&host?.forge){
    const originalGear=p.gear;
    const current=()=>store===visit&&same(visit)&&p.gear===originalGear&&started&&!p.job&&Story.shopAt()?.target===at.target;
    const optionTitle=host.options?'옵션 재설정':'옵션 연습';
    function changeDesk(kind,event){
     if(event?.detail>1||!current())return;
     const back=visit.desk===kind;
     hideTip();cancel();visit.forge?.close();visit.forge=null;
     visit.desk=back?null:kind;
     if(!back){
      if(kind==='forge')visit.forge=host.forge(body,current);
      else if(host.options)visit.forge=host.options(body,current);
      else visit.forge=window.LeafOptionScreen.mount(body,{current,
       start:()=>window.LeafOptions.practice(visit.player,visit.slot,current)});
     }
     if(!visit.forge){visit.desk=null;redraw()}
     toggle.textContent=visit.desk==='forge'?'거래로':'장비 강화';
     options.textContent=visit.desk==='options'?'거래로':optionTitle;
     dialog.scrollTop=0;
    }
    const toggle=btn('장비 강화',e=>changeDesk('forge',e),'lf-toggle');
    const options=btn(optionTitle,e=>changeDesk('options',e),'lo-toggle ll-button');
    bar.append(toggle);
    bar.append(options);
   }
   if(smith){
    const ledger=p.gear;
    const current=()=>atCounter()&&p.gear===ledger;
    const forgeButton=btn('장비 강화',()=>changeSmith('forge'),'lf-toggle');
    const optionButton=btn('옵션 재설정',()=>changeSmith('options'),'lo-toggle ll-button');
    const tips={
     hide:hideTip,
     bind(cell,active,selection){
      cell.title='';
      info.attach(cell,active,()=>{
       const row=selection();
       if(row?.index===-1&&job){
        const owned=ledger.inventory.find(r=>r.uid===row.uid&&r.itemId===row.itemId);
        return owned?window.LeafFirstJob.detail(visit.player,owned):null;
       }
       return row?info.gear(visit.player,visit.slot,row.index,row.uid):null;
      });
     }
    };
    function changeSmith(kind){
     if(!current()||visit.desk===kind)return false;
     if(kind==='options'&&!host.options)return false;
     hideTip();cancel();visit.forge?.close();visit.forge=null;
     visit.desk=kind;
     visit.forge=kind==='forge'?host.forge(body,current,tips):host.options(body,current,tips);
     if(!visit.forge){closeShop();return false}
     pressed(forgeButton,kind==='forge');pressed(optionButton,kind==='options');dialog.scrollTop=0;
     return true;
    }
    if(host.options)bar.append(forgeButton,optionButton);
    bar.append(exit);
    if(!changeSmith('forge'))return false;
   }else{bar.append(exit);redraw()}
   if(window.LeafWindows)window.LeafWindows.show(dialog,closeShop,atCounter);
   else dialog.showModal();
   explainHat(visit);
   return true;
  }catch(e){closeShop();throw e}
 }
 dialog.oncancel=e=>{e.preventDefault();closeShop()};
 dialog.onclick=e=>{if(e.target===dialog)closeShop()};
 window.addEventListener('keydown',e=>{
  // Let the topmost quantity dialog handle Escape without leaving the shop.
  if(store&&e.key==='Escape'&&(dialog.querySelector('.lf-confirm[open],.lm-quantity')||dialog.querySelector('.lb-sale')))return;
  if(store&&(e.code==='F8'||!window.LeafWindows&&e.key==='Escape')){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)closeShop();
  }
 },true);
 const talk=ACTIONS.talk;
 ACTIONS.talk=function(...args){
  // The shop prompt still opens directly. Talk uses the standard story card.
  const counter=available();
  if(typeof LeafHarbor!=='undefined'&&LeafHarbor.armorDirections?.(counter))return LeafHarbor.residentTalk();
  if(counter?.scene==='caldeonCity'||counter?.generalStore&&counter.npc?.line){
   const hero=p,slot=activeCharacterSlot,{npcName,npcId,frame,line}=counter.npc;
   const city=counter.scene==='caldeonCity';
   StoryDialogue.open({id:(city?'caldeon':counter.scene)+'-'+npcId,npc:npcName,npcId,
    caldeonFace:city?frame:undefined,fieldLines:[line],alwaysShow:true},'field',()=>{
    if(p===hero&&activeCharacterSlot===slot&&Story.shopAt()===counter)openShop();
   });
   return;
  }
  if(typeof Windhaven!=='undefined'&&Windhaven.greet(counter,()=>openShop()))return;
  if(!openShop())return talk(...args)
 };
 let progress=null;
 function showRegistration(id,ui){
  if(!ui?.registration)return;
  const i=ids.indexOf(id);
  if(i<0){
   const api=window.LeafFirstJob,item=api?.get(id);
   if(item&&api.wearable(item))ui.registration(item.name,api.icon(item));
   return;
  }
  if(!items[i])return;
  const art=glyph(i);
  art.className=i>=14?'lf-icon lf-hunt':'lf-icon';
  if(i<14)art.style.webkitMaskPosition=art.style.maskPosition=art.style.backgroundPosition;
  ui.registration(items[i].name,art);
 }
 function progressNotices(){
  const gear=p.gear,api=window.LeafFirstJob;
  if(!Array.isArray(gear?.collection)||!Array.isArray(gear.inventory)){
   if(!gear){if(progress?.owner!==p||progress.slot!==activeCharacterSlot||progress.gear)progress={owner:p,slot:activeCharacterSlot,known:new Set()}}
   else progress=null;
   return;
  }
  const n=gear.collection.length,len=gear.inventory.length;
  const prev=progress;
  if(prev?.owner===p&&prev.gear===gear&&prev.slot===activeCharacterSlot&&prev.job===p.job&&prev.n===n&&prev.len===len)return;
  const size=window.LeafEquipment.bagUsage(p).used;
  const known=new Set(gear.collection);
  progress={owner:p,known,gear,n,len,size,slot:activeCharacterSlot,job:p.job};
  if(prev?.owner===p&&prev.slot===activeCharacterSlot){
   for(const id of known){
    if(prev.known.has(id))continue;
    if(window.LeafChapterUI)showRegistration(id,window.LeafChapterUI);
    else window.LeafChapterReady?.then(ui=>{
     if(started&&prev.owner===p&&prev.slot===activeCharacterSlot&&p.gear?.collection?.includes(id))
      showRegistration(id,ui);
    });
   }
  }
  if(prev?.gear!==gear||prev.slot!==activeCharacterSlot||prev.job!==p.job)return;
  const notify=t=>window.LeafHuntLog?.push(t);
  if(size>prev.size&&(size===capacity||prev.size<capacity-5&&size>=capacity-5))
   notify(size===capacity?'장비 가방 가득 참 · 다음 장비는 수령 대기':'장비 가방 · '+(capacity-size)+'칸 남음');
  if(n<=prev.n||!api?.eligible(p))return;
  const fresh=api.unlocked(p,prev.n);
  if(!fresh.length)return;
  const sets=fresh.filter(r=>r.id.startsWith('codex.first.set.'));
  if(sets.length)notify('세트 수집 완료 · '+sets.map(r=>r.name).join(', '));
  notify('장비 도감 · 수집 보상 '+fresh.length+'건 수령 가능');
 }
 function trackBag(){
  if(started&&Number.isInteger(activeCharacterSlot)){organizer.start(p,activeCharacterSlot);progressNotices()}
 }
 function near(){
  // An open workshop cannot survive the NPC leaving, a scene change or a slot switch.
  if(['forge','options'].includes(store?.desk)){
   const desk=Story.shopAt();
   if(!same(store)||desk?.target!==store.target||desk.scene!==store.scene||
      p.job&&!window.LeafEquipment.promotedDesk(desk,MAPS[p.map]))closeShop();
  }
  // The first field frame baselines existing items before the next pickup.
  trackBag();
  const s=store?null:available();
  if(MAPS[p.map]?.storyId==='village'||s?.generalStore){prompt.hidden=true;return}
  if(prompt.hidden===!!s)prompt.hidden=!s;
  if(!s)return;
  const title=(keyName(bindings.talk)||'대화')+'　'+s.name+(s.target==='windhaven_smith'?' · 장비 강화 / 옵션':'');
  if(prompt.textContent!==title)prompt.textContent=title;
 }
 function tradeGuide(){
  if(Story.codexLesson()){
   if(store)return;
   if(inventoryTab==='도감'&&(window.LeafWindows?.has('inventory')||menuOpen==='inventory'))
    return {node:document.querySelector('#inventoryDetails [data-mode="known"]'),label:'장비 도감 탭을 눌러 보세요'};
   return {node:nav,label:bindings.codex?keyName(bindings.codex)+' 키로 도감을 열어 보세요':'도감 버튼을 눌러 보세요'};
  }
  const a=p?.story;
  const knife=training()&&!!a.knifeUid;
  const mana=a?.id==='miaMana'&&a.status==='active'&&a.count<2;
  if(!knife&&!mana&&(a?.id!=='veronTrade'||a.status!=='active'||a.count>=3))return;
  if(store){
   const target=mana?'mia':'duncan';
   if(knife||!same(store)||store.target!==target||!dialog.open||store.forge||
      body.querySelector('.lm-quantity')||Story.shopAt()?.target!==target)return;
   if(mana&&a.count===1)return {node:exit,label:'상점을 닫고 마나 물약을 마셔 보세요'};
   if(a.count===2)return {node:exit,label:'상점을 닫고 모자를 장착해 보세요'};
   return store.tradeStep;
  }
  if(mana?a.count!==1:!knife&&(a.count!==2||!a.hatUid))return;
  if(!(window.LeafWindows?.has?.('inventory')??(menuOpen==='inventory')))
   return {node:document.getElementById('openInventory'),label:'인벤토리를 열어 보세요'};
  const root=document.getElementById('inventoryDetails');
  if(mana){
   if(inventoryTab!=='소비')return {node:Array.from(root.querySelectorAll('.skill-tab')).find(b=>b.textContent==='소비'),label:'소비 탭을 눌러 보세요'};
   return {node:root.querySelector('.lt-mana'),label:'마나 물약을 더블 클릭해 마셔 보세요',scroll:root.querySelector('.ll-bag')};
  }
  if(inventoryTab!=='장비')return {node:root.querySelector('.skill-tab'),label:'장비 탭을 눌러 보세요'};
  return {node:root.querySelector(knife?'.lt-knife':'.lt-hat'),
   label:(knife?'무쇠단검을':'밀짚모자를')+' 더블 클릭해 장착하세요',scroll:root.querySelector('.ll-bag')};
 }
 return Object.freeze({near,trackBag,openBook,openBlueprint,openShop,tradeGuide,rewardItem(id){
  const i=ids.indexOf(id);return i<0?null:{name:items[i].name,icon:glyph(i)};
 },teachTrade,bind,cancel,refresh:report});
})();
