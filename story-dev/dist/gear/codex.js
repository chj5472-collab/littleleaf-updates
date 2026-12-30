'use strict';
// Per-window selection only. Inventory UIDs and the permanent collection remain separate.
window.LeafCodex=({ids,items,read,info,el,btn,glyph,head,pressed,portrait,tryButton,undo,notice})=>{
 const {milestone,slots}=window.LeafEquipment;
 // Store bare names. Only actual sets receive the suffix, never equipment categories.
 const setNames=['풍요의 첫걸음','숲길 여행자','태초의 새싹'];
 const setTitle=name=>name.trim().replace(/(?:\s+세트)+$/u,'')+' 세트';
 const jobs={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'};
 const parts={hat:'모자',shirt:'상의',pants:'하의',gloves:'장갑',boots:'신발',cape:'망토',weapon:'무기'};
 function arrivalJob(story){
  const journey=story?.journal?.windhaven;
  // The harbor saves this after disembarking. Returning to Windhaven keeps it.
  if(Object.hasOwn(jobs,journey?.arrivedJob))return journey.arrivedJob;
  // Older saves can still be on a landing or past the Caldeon gate.
  const dock=Object.keys(jobs).find(job=>story?.place==='landing_'+job);
  if(dock)return dock;
  if(journey?.gatePermit||journey?.cityIntro||story?.springs?.active?.spring_caldeon||
   /^caldeon/.test(story?.place))return 'warrior';
  return null;
 }
 // These entries are display-only. Keep them outside the adventurer bonus IDs.
 function laterGroups(job,known,player){
  const armor=window.LeafSharedArmor,first=window.LeafFirstJob;
  if(!armor||!first)return [];
  const groups=new Map();
  const warrior=job==='warrior';
  const pool=warrior?[...first.stock,...armor.items.filter(it=>it.set),...first.legacy.filter(it=>known.includes(it.id))]:[...armor.items];
  if(Object.hasOwn(jobs,job))pool.push(...armor.exclusive,...window.LeafFirstWeapons.list(job));
  if(!warrior&&job)pool.push(...(first.roadStock||[]).filter(it=>it.job===job));
  if(job)pool.push(...(first.trophies||[]).filter(it=>it.job===job&&(known.includes(it.id)||window.LeafFirstJobDrops?.get(it))));
  if(first.advanced?.(player))pool.push(...first.late.filter(it=>it.job===job&&(!it.kit||it.kit===first.kitFor(player))));
  for(const item of pool){
   if(item.job&&item.job!==job||item.set&&!first.wearable(item))continue;
   if(!known.includes(item.id)&&(['stonewind','frostkeep'].includes(item.chapter)||
      job&&!warrior&&['rabbit','vampire'].includes(item.set)))continue;
   const plan=first.plan(item);
   if(!item.set&&!item.chapter&&(!known.includes(item.id)||plan.rarity!=='common'))continue;
   const key=item.roadBasic||item.warriorBasic?item.group:item.chapter?'trophy':item.set||'ordinary';
   if(!groups.has(key))groups.set(key,{
    title:item.roadBasic||item.warriorBasic?item.group+' 기본 장비':item.chapter?'보스 고유 망토':item.set?setTitle(item.group):warrior?'기존 일반 장비':'일반 장비',
    basic:item.roadBasic||item.warriorBasic,level:item.set||item.warriorBasic?plan.level:0,job:item.job,rows:[]
   });
   groups.get(key).rows.push({item,plan});
  }
  return [...groups.values()].sort((a,b)=>a.level-b.level);
 }
 function unknownIcon(){
  const mark=el('span','lc-unknown-icon','?');
  mark.setAttribute('aria-hidden','true');
  return mark;
 }
 // Only the common, non-set armor uses the shared sheet before advancement.
 function silhouette(item){
  if(item.caldeonBasic||item.warriorBasic){
   const icon=window.LeafFirstJob.icon(item);icon.style.filter='brightness(0.25)';return icon;
  }
  const art=el('canvas','ljb-armor-art lc-silhouette'),armor=window.LeafSharedArmor;
  art.width=art.height=96;
  art.setAttribute('aria-hidden','true');
  armor.ready.then(()=>{
   const g=art.getContext('2d');
   armor.stamp(g,item,0,0,96,96);
   g.globalCompositeOperation='source-in';
   g.fillStyle='#40392f';
   g.fillRect(0,0,96,96);
  }).catch(()=>{
   const mark=unknownIcon();
   if(art.classList.contains('ll-icon'))mark.classList.add('ll-icon');
   art.replaceWith(mark);
  });
  return art;
 }
 const steps=[];
 for(let n=1;n<=ids.length;n++){
  if(milestone(n)>milestone(n-1))steps.push(n);
 }
 function progress(n){
  const panel=el('div','lc-progress'),summary=el('div','lc-summary');
  const count=el('div','lc-count');
  count.append(el('span','','모험가 장비'),el('strong','',n+' / '+ids.length+'종'));
  summary.append(glyph(23),count,el('strong','lc-attack','도감 공격력 +'+milestone(n)+'%'));
  const track=el('div','lc-track'),next=steps.find(target=>target>n);
  const hint=next?(next-n)+'종 더 모으면 공격력 +'+milestone(next)+'%':
   n===ids.length?'모험가 장비 등록 완료':'최대 보너스 달성';
  track.append(el('strong','lc-next',hint));
  const bar=el('div','lc-bar'),fill=el('div','lc-fill');
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','장비 등록 수');
  bar.setAttribute('aria-valuenow',String(n));bar.setAttribute('aria-valuemax',String(ids.length));
  fill.style.width=n/ids.length*100+'%';bar.append(fill);
  const marks=el('div','lc-marks');
  for(const target of steps){
   if(target<ids.length){
    const tick=el('i','lc-tick');
    tick.style.left=target/ids.length*100+'%';bar.append(tick);
   }
   const mark=el('span','lc-step',target+'종 +'+milestone(target)+'%');
   if(target<=n)mark.classList.add('lc-earned');
   else if(target===next)mark.setAttribute('aria-current','step');
   marks.append(mark);
  }
  track.append(bar,marks);panel.append(summary,track);return panel;
 }
 return function show(root,view,current){
  const {player,slot}=view,{book,bag}=read(player);
  const box=el('div','lc-codex'),layout=el('div','ll-catalog');
  const left=el('section','lc-shelf'),filters=el('div','lc-filters'),grid=el('div','ll-grid ll-book');
  const side=el('section','ll-item');
  grid.tabIndex=0;grid.setAttribute('role','region');grid.setAttribute('aria-label','레벨별 장비 목록');
  const live=()=>current()&&root.contains(box);
  const active=()=>live()&&view.catalogMode==='known';
  const advanced=Object.hasOwn(jobs,player.job);
  // Choosing a destination sizes the hidden class sets. Only landing reveals outlines.
  const arrived=arrivalJob(player.story);
  const route=arrived||player.story?.journal?.windhaven?.destinationJob;
  const groups=laterGroups(advanced?player.job:route,player.gear?.collection||[],player);
  const entries=groups.flatMap(group=>group.rows.map(row=>({...row,group})));
  const collection=new Set((player.gear?.collection||[]).filter(id=>advanced||window.LeafFirstJob?.offer?.(id)));
  const total=ids.length+entries.length;
  const registered=i=>i<ids.length?book.has(ids[i]):collection.has(entries[i-ids.length].item.id);
  const found=book.size+entries.filter(({item})=>collection.has(item.id)).length;
  const first=window.LeafFirstJob;
  // Use the same eligible slots as combat, never the collection or preview outfit.
  const worn=advanced&&first?first.load(player,true).counts:{};
  function setRows(item,plan){
   const n=worn[item.set]||0;
   return plan.setEffects.flatMap(({count,lines})=>lines.map(text=>
    [count+'세트',text,n>=count?'set-on':'set-off']));
  }
  const outlined=item=>arrived!==null&&(!item.set||item.warriorBasic);
  const hiddenTag=item=>outlined(item)?'일반 장비 · 실루엣':'미공개 장비';
  function designData({item,plan,group}){
   if(!advanced&&!collection.has(item.id)){
    return {title:'?',icon:outlined(item)?()=>silhouette(item):unknownIcon,
     tag:hiddenTag(item),detail:'1차 전직 후 정보가 공개돼요.',
     facts:item.warriorBasic?[['능력치','?']]:[['능력치','?'],['세트 효과','?']]};
   }
   const best=window.LeafEquipment.bestGrade(player.gear,item.id);
   return {title:item.name,icon:()=>first.icon(item),
    tag:'Lv.'+plan.level+' · '+(best?window.LeafEquipment.gradeNames[best-1]:plan.rarityName)+' · '+(item.label||parts[item.slot]),
    detail:plan.statText+(item.id==='shared_vampire_cape'?' · 20년 동안 한 가족을 지켜 온 낡은 망토. 안쪽에는 서툰 글씨로 한 사람의 이름이 수없이 적혀 있다.':''),source:item.late||item.roadBasic||item.chapter||item.set==='rage'||item.set==='lion'?first.source(player,item,true):item.id==='shared_vampire_cape'?'보리여울 · 돌아오지 않는 아버지 마지막 의뢰':plan.level===10||item.set==='vampire'||item.warriorBasic&&[15,20,25].includes(plan.level)?first.source(player,item,true):plan.questTitle,
    facts:[...(item.chapter?[[item.skill,item.description]]:[]),...(item.job?[['착용 직업',first.wearer?.(item,player)||jobs[item.job]]]:[]),
     ...(item.set?[['세트',group.title]]:[]),
     ...setRows(item,plan)]};
  }
  function sourceRow(title){
   const row=el('div','lc-route');
   row.append(el('b','','획득처'),el('span','ll-source',title));
   return row;
  }
  function designDetail(i){
   const entry=entries[i-ids.length],data=designData(entry);
   const line=el('div','ll-line'),scene=el('div','lc-design-portrait');
   line.append(el('strong','',data.title),el('span','',data.tag));
   scene.append(data.icon(),el('small','lc-design-label',registered(i)?'등록':advanced?'미등록':'미공개'));
   const stats=el('div','ll-compare');
   if(data.source)stats.append(sourceRow(data.source));
   stats.append(el('div','lc-base',data.detail),info.facts(data));
   if(advanced&&first.rewards){
    for(const r of first.rewards(player).filter(x=>x.ready)){
     const take=btn(r.name+' · 강화석 +'+r.amount,()=>{
      if(active()&&side.contains(take)&&first.claimReward(player,slot,r.id))designDetail(i);
     });
     stats.append(take);
    }
   }
   side.replaceChildren(line,scene,stats);
   side.scrollTop=0;
  }
  const categories=[
   ['전체',total,()=>true],
   ['미등록',total-found,i=>!registered(i)],
   ['등록',found,registered]
  ];
  if(!categories[view.filter][1])view.filter=0;
  function detail(i){
   if(i>=ids.length)return designDetail(i);
   const data=info.gear(player,slot,i,undefined,false,true),owned=bag.filter(row=>row.i===i);
   const id=ids[i];
   const waiting=!registered(i)&&player.gear?.version===1&&Array.isArray(player.gear.inventory)&&
    player.gear.inventory.some(row=>row?.pending&&row.itemId===id);
   const status=waiting?'미등록 · 수령 대기':!registered(i)?'미등록':!owned.length?'등록 · 미보유':
    '등록 · 보유 '+owned.length+'개'+(owned.some(row=>row.worn)?' · 착용 중':'');
   const line=head(i,data.title,data.tag),scene=el('div','ll-vista ll-shop-view');
   scene.append(portrait());
   const badge=el('strong',registered(i)?'lc-status lc-found':'lc-status',status);
   scene.append(badge);
   const facts=el('div','ll-compare');
   facts.append(sourceRow(data.source),el('div','lc-base','기본형 기준　'+data.detail),info.facts(data),info.compare(data));
   const controls=el('div','ll-controls');
   const stillSelected=()=>active()&&side.contains(controls);
   if(waiting){
    facts.append(el('small','lc-hint','장비 가방에 자리를 비워 대기 장비를 받으면 등록돼요.'));
   }else if(items[i].hunt&&!registered(i)){
    if(Story.canHunt?.(id)){
     controls.append(btn('다시 사냥',()=>{
      if(stillSelected()&&Story.canHunt(id))Story.revisit(id);
     },'ll-button ll-main'));
    }else facts.append(el('small','lc-hint','모든 초반 사냥터에서 획득할 수 있어요.'));
   }
   for(const button of [tryButton(i),undo()]){
    const run=button.onclick;
    button.onclick=()=>{if(stillSelected()&&!button.disabled)return run()};
    controls.append(button);
   }
   side.replaceChildren(line,scene,facts,controls,notice(i));
  }
  function list(){
   info.hide();
   const normalize=value=>value.toLocaleLowerCase('ko').replace(/\s+/g,'');
   const query=normalize(view.query||'');
   const visible=i=>{
    if(!Number.isInteger(i)||i<0||i>=total||!categories[view.filter][2](i))return false;
    if(!query)return true;
    if(i<ids.length)return normalize(items[i].name).includes(query)||
     normalize(setTitle(setNames[Math.floor(i/slots.length)])).includes(query);
    const {item,plan,group}=entries[i-ids.length];
    if(!advanced&&!registered(i))return query==='?'||normalize(hiddenTag(item)).includes(query);
    return [item.name,group.title,item.label||parts[item.slot],jobs[item.job]||'','Lv.'+plan.level].some(t=>normalize(t).includes(query));
   };
   if(!visible(view.index)){
    view.index=-1;
    for(let i=0;i<total;i++)if(visible(i)){view.index=i;break}
   }
   function choose(i,cell){
    info.hide();
    pressed(grid.querySelector('[aria-pressed="true"].ll-cell'),false);
    view.index=i;pressed(cell,true);detail(i);
    if(window.innerWidth<=690)side.scrollIntoView?.({block:'nearest'});
   }
   grid.replaceChildren();
   const width=slots.length;
   for(let start=0;start<ids.length;start+=width){
    const group=ids.slice(start,start+width),count=group.filter(id=>book.has(id)).length;
    if(!group.some((_,j)=>visible(start+j)))continue;
    const label=el('div','ll-book-group');
    label.classList.add('lc-adventurer-set');
    const E=window.LeafEquipment,lv=E.levelOf(group[0]);
    label.append(el('strong','','Lv.'+lv+' '+setTitle(setNames[start/width])+' ('+count+'/'+group.length+')'),
     el('span','',info.setBase(start,group.length,slot)));
    grid.append(label);
    for(let j=0;j<group.length;j++){
     const i=start+j;
     if(!visible(i))continue;
     const cell=btn('',()=>choose(i,cell),'ll-cell');
     pressed(cell,i===view.index);
     cell.title=items[i].name;
     cell.setAttribute('aria-label',cell.title+' · '+(registered(i)?'등록':'미등록'));
     if(!registered(i))cell.classList.add('ll-locked');
     cell.append(glyph(i),el('small','',items[i].name));
     grid.append(cell);
     info.attach(cell,()=>active()&&grid.contains(cell),()=>({...info.gear(player,slot,i,undefined,false,true),help:'도감 · 기본 품목 기준'}));
    }
   }
   let offset=ids.length;
   for(const group of groups){
    const start=offset;
    offset+=group.rows.length;
    if(!group.rows.some((_,j)=>visible(start+j)))continue;
    // Different weapon types fill one slot. All variants remain searchable.
    const {item,plan}=group.rows[0];
    const set=!!item.set;
    const size=rows=>set?new Set(rows.map(r=>r.item.slot)).size:rows.length;
    const count=size(group.rows.filter((_,j)=>registered(start+j))),totalSlots=size(group.rows);
    const label=el('div','ll-book-group lc-adventurer-set');
    const title=advanced?(group.level?'Lv.'+group.level+' ':'')+group.title:
     group.basic?(arrived?'Lv.'+group.level+' ':'')+'기본 장비':group.level?'? 세트':'일반 장비';
    label.append(el('strong','',title+' ('+count+'/'+totalSlots+')'));
    if(!advanced&&group.level&&!group.basic)label.append(el('span','','세트 효과 ?'));
    else if(advanced&&set){
     const prefix=group.job&&!group.basic?jobs[group.job]+' · ':'';
     label.append(el('span','lc-worn',prefix+(worn[item.set]||0)+'/'+totalSlots+' 착용'));
     const effects=el('div','lc-set-effects');
     for(const [step,text,tone] of setRows(item,plan)){
      const effect=el('span','lc-effect',step+' '+text);
      effect.dataset.gearTone=tone;
      effect.setAttribute('aria-label',effect.textContent+(tone==='set-on'?' 적용 중':' 미적용'));
      effects.append(effect);
     }
     label.append(effects);
    }else if(advanced&&group.job)label.append(el('span','',jobs[group.job]));
    grid.append(label);
    group.rows.forEach(({item,plan},j)=>{
     const i=start+j;
     if(!visible(i))return;
     const cell=btn('',()=>choose(i,cell),'ll-cell');
     const data=designData(entries[i-ids.length]);
     if(advanced||registered(i))cell.dataset.catalogId=item.id;
     pressed(cell,i===view.index);
     cell.setAttribute('aria-label',advanced||registered(i)?data.title+' · Lv.'+plan.level+' · '+(registered(i)?'등록':'미등록'):data.tag+' · ?');
     if(!registered(i))cell.classList.add('ll-locked');
     const art=data.icon();
     art.style.backgroundImage='none';art.classList.add('ll-icon');
     cell.append(art,el('small','',data.title));
     grid.append(cell);
     info.attach(cell,()=>active()&&grid.contains(cell),()=>data);
    });
   }
   if(view.index<0){
    grid.append(el('p','lc-empty','일치하는 장비가 없어요.'));
    side.replaceChildren(el('p','lc-empty','세트명이나 장비 이름을 확인해 주세요.'));
   }else detail(view.index);
  }
  filters.setAttribute('role','group');filters.setAttribute('aria-label','도감 등록 상태');
  categories.forEach(([name,n],index)=>{
   const filter=btn(name+' '+n,()=>{
    if(!active()||!n||view.filter===index)return;
    view.filter=index;
    for(const b of filters.children)pressed(b,b===filter);
    list();grid.scrollTop=0;
   },'ll-button lc-filter');
   pressed(filter,index===view.filter);filter.disabled=!n;filters.append(filter);
  });
  left.append(filters,grid);
  layout.append(left,side);
  const tabs=el('div','lc-library-tabs');
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','도감 종류');
  const content=el('div','lc-library-content'),summary=progress(book.size);
  const empty=el('p','lc-placeholder'),extra=el('section','lc-life');
  const modes=[['known','장비 도감'],['monster','몬스터 도감'],['gather','채집 도감'],['explore','탐험 도감'],['craft','제작'],['achievement','업적']];
  const tools=root.closest('#inventoryPanel').querySelector('.lc-search');
  const input=tools.querySelector('input');
  input.value=view.query||'';
  let releaseCards;
  function select(mode,clicked=false){
   if(!live())return;
   releaseCards?.();releaseCards=null;
   info.hide();view.catalogMode=mode;
   const equipment=mode==='known';
   for(const b of tabs.children)pressed(b,b.dataset.mode===mode);
   layout.hidden=summary.hidden=tools.hidden=!equipment;
   empty.hidden=mode!=='intro';
   extra.hidden=equipment||mode==='intro';
   extra.replaceChildren();
   if(equipment){
    list();
    if(clicked)Story.viewedCodex();
   }else if(mode==='intro')empty.textContent='장비 도감 탭을 눌러 수집한 장비를 확인하세요.';
   else if(mode==='monster'&&window.LeafMonsterCodex){
    // Floating menus release menuOpen between input events. Sprite decoding
    // and scrolling must still belong to this visible pane and this slot.
    const mounted=()=>view.catalogMode===mode&&(live()||window.LeafWindows?.has('inventory')&&
     inventoryTab==='도감'&&player===p&&slot===activeCharacterSlot&&root.isConnected&&root.contains(box));
    releaseCards=LeafMonsterCodex.mount(extra,player,mounted,view);
   }else window.LeafLife.mount(extra,mode,view,()=>live()&&view.catalogMode===mode,select);
  }
  for(const [id,title] of modes){
   const b=btn(title,()=>select(id,true),'ll-button lc-library-tab');
   b.dataset.mode=id;tabs.append(b);
  }
  function search(){
   if(!active())return;
   view.query=input.value;view.filter=0;
   for(const b of filters.children)pressed(b,b===filters.firstChild);
   list();grid.scrollTop=0;
  }
  input.oninput=search;
  tools.querySelector('button').onclick=()=>{search();input.focus();input.select()};
  content.append(layout,empty,extra);box.append(summary,tabs,content);root.replaceChildren(box);
  grid.onscroll=side.onscroll=root.onscroll=info.hide;
  select(view.catalogMode||(Story.codexLesson()?'intro':'known'));
 };
};
