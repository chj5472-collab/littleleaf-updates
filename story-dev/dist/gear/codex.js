'use strict';
// Per-window selection only. Inventory UIDs and the permanent collection remain separate.
window.LeafCodex=({ids,items,read,info,grade,shopName,el,btn,glyph,head,pressed,portrait,tryButton,undo,notice})=>{
 const {milestone,slots}=window.LeafEquipment;
 // Store bare names. Only actual sets receive the suffix, never equipment categories.
 const setNames=['풍요의 첫걸음','숲길 여행자','태초의 새싹'];
 const setTitle=name=>name.trim().replace(/(?:\s+세트)+$/u,'')+' 세트';
 const groupTitle=row=>row.set?setTitle(row.group):row.group;
 const jobs=[['all','전체'],['shared','공용'],['warrior','전사'],['mage','마법사'],['archer','궁수'],['fighter','격투가']];
 const jobName=id=>jobs.find(([key])=>key===id)?.[1]||'공용';
 const groupKey=row=>(row.job||'shared')+'/'+(row.set||row.group);
 const pageSize=24;
 function catalogRows(armor,weapons){
  const rows=[...armor.items,...armor.exclusive,...weapons];
  // Map grouping keeps weapons beside the armor from the same set.
  const groups=new Map();
  for(const row of rows){const key=groupKey(row);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row)}
  return [...groups.values()].flat();
 }
 function filtered(rows,filter){
  const query=(filter.query||'').trim().toLocaleLowerCase('ko');
  return rows.filter(row=>(filter.job==='all'||(row.job||'shared')===filter.job)&&
   (filter.group==='all'||groupKey(row)===filter.group)&&(filter.part==='all'||row.slot===filter.part)&&
   (!query||[row.name,groupTitle(row),row.label,jobName(row.job)].some(t=>t?.toLocaleLowerCase('ko').includes(query))));
 }
 const steps=[];
 for(let n=1;n<=ids.length;n++){
  if(milestone(n)>milestone(n-1))steps.push(n);
 }
 function progress(n){
  const panel=el('div','lc-progress'),summary=el('div','lc-summary');
  const count=el('div','lc-count');
  count.append(el('span','','장비 도감'),el('strong','',n+' / '+ids.length+'종'));
  summary.append(glyph(23),count,el('strong','lc-attack','도감 공격력 +'+milestone(n)+'%'));
  const track=el('div','lc-track'),next=steps.find(target=>target>n);
  const hint=next?(next-n)+'종 더 모으면 공격력 +'+milestone(next)+'%':
   n===ids.length?'모든 장비 등록 완료':'최대 보너스 달성';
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
  const live=()=>current()&&root.contains(box);
  const active=()=>live()&&view.catalogMode==='known';
  const registered=i=>book.has(ids[i]);
  const categories=[
   ['전체',ids.length,()=>true],
   ['미등록',ids.length-book.size,i=>!registered(i)],
   ['등록',book.size,registered]
  ];
  if(!categories[view.filter][1])view.filter=0;
  function detail(i){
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
   const facts=el('div','ll-compare'),source=el('div','lc-route');
   source.append(el('b','','획득처'),el('span','ll-source',data.source));
   facts.append(source,el('div','lc-base','기본형 기준　'+data.detail),info.facts(data),info.compare(data));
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
   const visible=categories[view.filter][2];
   if(!visible(view.index))view.index=ids.findIndex((_,i)=>visible(i));
   grid.replaceChildren();
   const width=slots.length;
   for(let start=0;start<ids.length;start+=width){
    const group=ids.slice(start,start+width),count=group.filter(id=>book.has(id)).length;
    if(!group.some((_,j)=>visible(start+j)))continue;
    const label=el('div','ll-book-group');
    label.classList.add('lc-adventurer-set');
    label.append(el('strong','',setTitle(setNames[start/width])+' ('+count+'/'+group.length+')'),
     el('span','',info.setBase(start,group.length,slot)));
    grid.append(label);
    for(let j=0;j<group.length;j++){
     const i=start+j;
     if(!visible(i))continue;
     const cell=btn('',()=>{
      info.hide();
      pressed(grid.querySelector('[aria-pressed="true"].ll-cell'),false);
      view.index=i;pressed(cell,true);detail(i);
      if(window.innerWidth<=690)side.scrollIntoView?.({block:'nearest'});
     },'ll-cell');
     pressed(cell,i===view.index);
     const best=window.LeafEquipment.bestGrade(player.gear,ids[i]);
     if(best)cell.dataset.quality=String(best);
     cell.title=items[i].name+(best?' · 최고 '+grade(i,best):'');
     cell.setAttribute('aria-label',cell.title+' · '+(registered(i)?'등록':'미등록'));
     if(!registered(i))cell.classList.add('ll-locked');
     cell.append(glyph(i),el('small','',best?grade(i,best):items[i].label));
     grid.append(cell);
     info.attach(cell,()=>active()&&grid.contains(cell),()=>({...info.gear(player,slot,i,undefined,false,true),help:'도감 · 기본 품목 기준'}));
    }
   }
   detail(view.index);
  }
  filters.setAttribute('role','group');filters.setAttribute('aria-label','도감 등록 상태');
  categories.forEach(([name,n],index)=>{
   const filter=btn(name+' '+n,()=>{
    if(!active()||!n||view.filter===index)return;
    view.filter=index;
    for(const b of filters.children)pressed(b,b===filter);
    list();
   },'ll-button lc-filter');
   pressed(filter,index===view.filter);filter.disabled=!n;filters.append(filter);
  });
  left.append(filters,grid,el('div','lc-key','7종 착용 기본 합계 · 별도 세트 효과 없음 · 판매 후에도 등록 유지'));
  layout.append(left,side);
  const tabs=el('div','lc-library-tabs');
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','장비 도감 종류');
  const knownTab=btn('수집 도감 '+ids.length+'종',()=>switchMode('known'),'ll-button lc-library-tab');
  const designTab=btn('1차 직업 장비 125종',()=>switchMode('design'),'ll-button lc-library-tab');
  tabs.append(knownTab,designTab);
  const api=window.LeafFirstJob;
  const bossTab=btn('보스 고유 16종',()=>switchMode('boss'),'ll-button lc-library-tab');
  if(api?.trophies)tabs.append(bossTab);
  const rewardTab=btn('수집 보상',()=>switchMode('rewards'),'ll-button lc-library-tab');
  function badge(){
   const n=api.rewards(player).filter(r=>r.ready).length;
   rewardTab.textContent='수집 보상'+(n?' ('+n+')':'');
  }
  if(api?.rewards&&api.eligible(player)){badge();tabs.append(rewardTab)}
  const content=el('div','lc-library-content');
  box.append(progress(book.size),tabs,content);root.replaceChildren(box);
  root.onscroll=info.hide;
  function switchMode(mode){
   if(!live())return;
   info.hide();view.catalogMode=mode;
   pressed(knownTab,mode==='known');pressed(designTab,mode==='design');
   pressed(bossTab,mode==='boss');
   if(mode==='boss')showBoss();
   else if(mode==='known'){content.replaceChildren(layout);list()}
   else if(mode==='rewards')showRewards();
   else showDesign();
   pressed(rewardTab,mode==='rewards');
  }
  function showBoss(){
   const panel=el('section','ll-book lc-boss'),known=new Set(player.gear?.collection||[]);
   const order=jobs.slice(2).sort(([a],[b])=>Number(b===player.job)-Number(a===player.job));
   panel.append(el('strong','lc-boss-count','보스 고유 망토 · '+api.trophies.filter(it=>known.has(it.id)).length+' / 16종'));
   for(const [id,label] of order){
    const group=api.trophies.filter(it=>it.job===id);
    panel.append(el('strong','lc-boss-count',label+' · '+group.filter(it=>known.has(it.id)).length+' / 4'));
    for(const item of group){
     const data=api.plan(item),registered=known.has(item.id),worn=api.load(player).items.cape===item;
     const row=el('article','lc-trophy'),body=el('div','');
     row.dataset.known=String(registered);
     body.append(el('strong','',item.name+' · '+(worn?'착용 중':registered?'등록':'미등록')),
      el('small','',data.rarityName+' · Lv. '+data.level+' · '+data.statText),
      el('span','',item.skill+' · '+item.description),
      el('small','lc-boss-source','획득처 · '+(api.source(player,item,true)||'지역 정보 준비 중')));
     row.append(api.icon(item),body);panel.append(row);
    }
   }
   content.replaceChildren(panel);
  }
  function showRewards(message=''){
   const panel=el('section','ll-book lc-rewards'),summary=el('strong','lc-prize-heading');
   const entries=api.rewards(player);
   if(!entries.length)return switchMode('known');
   summary.textContent='공용 + 내 직업  '+entries[3].n+' / '+entries[3].total+'종　·　강화석 '+(player.gear?.forgeShards??0)+'개';
   const result=el('div','lc-prize-msg',message||'보상은 캐릭터마다 한 번씩 받아요. 판매하거나 분해해도 등록 기록은 남아요.');
   result.setAttribute('role','status');panel.append(summary,result);
   for(const [i,r] of entries.entries()){
    if(i===0||i===4||i===8)panel.append(el('strong','lc-prize-section',i===0?'등록 수':i===4?'등급별 수집':'세트별 수집 · 같은 부위는 한 번만 계산'));
    const row=el('div','lc-prize'),label=el('span','',r.name);
    const take=btn(r.claimed?'수령 완료':r.ready?'받기':'수집 중',()=>{
     if(!live()||view.catalogMode!=='rewards'||!content.contains(panel)||take.disabled)return;
     take.disabled=true;
     const amount=api.claimReward(player,slot,r.id);
     badge();showRewards(amount?r.name+' · 강화석 '+amount+'개 획득':'수령 조건을 다시 확인하세요.');
    },'ll-button');
    take.disabled=!r.ready;take.setAttribute('aria-label',r.name+' '+take.textContent);
    row.dataset.state=r.claimed?'taken':r.ready?'ready':'waiting';
    row.append(label,el('span','',Math.min(r.n,r.total)+' / '+r.total),el('strong','','강화석 '+r.amount+'개'),take);
    panel.append(row);
   }
   content.replaceChildren(panel);
  }
  function showDesign(){
   view.design??={job:'all',group:'all',part:'all',query:'',page:0,selected:null};
   const filter=view.design;
   const liveGear=window.LeafFirstJob;
   const status=row=>!liveGear?'수집 연동 대기':player.gear?.collection?.includes(row.id)?'등록 · 보유 '+(player.gear.inventory||[]).filter(r=>!r.pending&&r.itemId===row.id).length+'개':'미등록';
   const totalKnown=player.gear?.collection?.filter(id=>liveGear?.get(id)&&!liveGear.get(id).chapter).length||0;
   const area=el('div','lc-design-area'),note=el('div','lc-design-note','1차 장비 등록 '+totalKnown+' / 125종 · 모험가 도감 보너스는 별도로 계산합니다.');
   const designLayout=el('div','ll-catalog lc-design-layout'),shelf=el('section','lc-shelf lc-design-shelf'),detailSide=el('section','ll-item lc-design-side');
   const controls=el('div','lc-design-controls'),classTabs=el('div','lc-class-tabs'),fields=el('div','lc-design-fields');
   const display=el('div','ll-grid ll-book lc-design-grid'),pager=el('div','lc-design-pager');
   shelf.append(controls,display,pager);designLayout.append(shelf,detailSide);area.append(note,designLayout);content.replaceChildren(area);
   const valid=()=>live()&&view.catalogMode==='design'&&content.contains(area);
   const board=window.LeafJobBoard,weaponAPI=window.LeafFirstWeapons;
   let ticket=0;
   if(!board?.armorAPI||!weaponAPI){display.append(el('p','lc-design-message','장비 자료를 불러올 수 없어요.'));return}
   display.append(el('p','lc-design-message','장비 자료 불러오는 중…'));
   board.armorAPI().then(armor=>{
    if(!valid())return;
    const weapons=weaponAPI.list(),rows=catalogRows(armor,weapons),allArmor=[...armor.items,...armor.exclusive];
    const partLabels=new Map(board.slots);
    const selectionTitle=el('strong','lc-design-count');
    const search=el('input','lc-design-search');search.type='search';search.value=filter.query;search.placeholder='장비 이름 검색';search.setAttribute('aria-label','장비 이름 검색');
    const group=el('select','lc-design-select'),part=el('select','lc-design-select');
    group.setAttribute('aria-label','세트 및 분류');part.setAttribute('aria-label','장착 부위');
    function options(select,values,value){
     select.replaceChildren();
     for(const [id,label] of values){const opt=el('option','',label);opt.value=id;select.append(opt)}
     select.value=values.some(([id])=>id===value)?value:'all';return select.value;
    }
    function groups(){
     const choices=new Map();
     for(const row of rows)if(filter.job==='all'||(row.job||'shared')===filter.job)
      choices.set(groupKey(row),groupTitle(row));
     filter.group=options(group,[['all','모든 세트·분류'],...choices],filter.group);
    }
    const buttons=[];
    for(const [id,label] of jobs){
     const count=rows.filter(r=>id==='all'||(r.job||'shared')===id).length;
     const b=btn(label+' '+count,()=>{
      if(!valid())return;
      filter.job=id;filter.group='all';filter.page=0;groups();render();
     },'ll-button lc-class-tab');
     buttons.push([id,b]);classTabs.append(b);
    }
    groups();filter.part=options(part,[['all','모든 부위'],...board.slots],filter.part);
    group.onchange=()=>{if(valid()){filter.group=group.value;filter.page=0;render()}};
    part.onchange=()=>{if(valid()){filter.part=part.value;filter.page=0;render()}};
    search.oninput=()=>{if(valid()){filter.query=search.value;filter.page=0;render()}};
    fields.append(search,group,part);controls.append(classTabs,fields,selectionTitle);
    function annotate(data,row){
     data.facts=data.facts.filter(([key])=>!['강화','강화 후 옵션','랜덤 옵션','드롭 구간','드롭 확률'].includes(key));
     data.detail='';
     if(!liveGear){data.source='';return}
     data.source=liveGear.source(player,row,true);
     data.meta='도감은 기본 수치와 현재 착용한 세트 효과를 표시합니다.';
     data.facts=data.facts.filter(([key])=>key!=='세트 효과');
     const level=liveGear.plan(row).level;
     if(row.job&&row.job!==player.job)data.facts.push(['착용 조건',jobName(row.job)+' 전용','loss']);
     else if(!liveGear.eligible(player)||player.level<level)data.facts.push(['착용 조건','1차 전직 · Lv. '+level+' 필요','loss']);
     data.facts.push(...liveGear.setFacts(player,row));
    }
    function detail(row,icon){
     if(!valid())return;
     const data=board.plannedDetail(row,{},allArmor,weapons);
     const members=rows.filter(x=>row.set&&x.set===row.set&&x.job===row.job);
     const total=new Set(members.map(x=>x.slot)).size;
     const setText=row.set?groupTitle(row)+' · '+total+'부위 / '+members.length+'종':'없음';
     data.tag=status(row);
     data.facts=data.facts.map(([k,v])=>[k,k==='세트'?setText:v]);
     annotate(data,row);
     const picture=el('div','lc-design-portrait');picture.append(icon(),el('span','lc-design-label',partLabels.get(row.slot)));
     detailSide.replaceChildren(picture,info.panel(data));
     if(row.set){
      const setList=el('div','lc-set-members');
      const equipped=liveGear?.load(player).items||{};
      setList.append(el('strong','','세트 구성 · 부위를 누르면 획득처 확인'));
      for(const member of members){
       const worn=equipped[member.slot]?.id===member.id;
       const b=btn((worn?'✓ 착용 · ':'')+member.name,()=>{
        if(!valid())return;
        filter.job=member.job||'shared';filter.group=groupKey(member);filter.part='all';filter.query='';search.value='';part.value='all';
        filter.selected=member.id;groups();
        const selectedRows=filtered(rows,filter);filter.page=Math.floor(selectedRows.findIndex(r=>r.id===member.id)/pageSize);render();
       },'ll-button lc-set-member');
       b.dataset.worn=String(worn);
       if(!worn&&liveGear)b.title=liveGear.source(player,member,true);
       b.setAttribute('aria-pressed',String(member.id===row.id));setList.append(b);
      }
      detailSide.append(setList);
     }
     return data;
    }
    async function render(){
     if(!valid())return;
     info.hide();
     const serial=++ticket,matching=filtered(rows,filter),pages=Math.max(1,Math.ceil(matching.length/pageSize));
     filter.page=Math.max(0,Math.min(filter.page,pages-1));
     const page=matching.slice(filter.page*pageSize,(filter.page+1)*pageSize);
     if(!page.some(r=>r.id===filter.selected))filter.selected=page[0]?.id||null;
     for(const [id,b] of buttons)pressed(b,filter.job===id);
     selectionTitle.textContent=!liveGear?matching.length+'종 · 수집 등록 대기':matching.length+'종 · 등록 '+matching.filter(r=>player.gear?.collection?.includes(r.id)).length+'종';
     display.replaceChildren();detailSide.replaceChildren();
     const nav=(label,inc)=>btn(label,()=>{if(valid()){filter.page+=inc;render()}},'ll-button lc-page');
     const prev=nav('이전',-1),next=nav('다음',1);prev.disabled=filter.page===0;next.disabled=filter.page===pages-1;
     pager.replaceChildren(prev,el('span','',filter.page+1+' / '+pages),next);
     if(!page.length){display.append(el('p','lc-design-message','조건에 맞는 장비가 없어요.'));return}
     display.append(el('p','lc-design-message','장비 외형 준비 중…'));
     try{
      // Decode only sheets needed by this page; reuse the existing art cache.
      await Promise.all([...new Set(page.filter(r=>r.slot!=='weapon'&&r.job).map(r=>r.job))].map(job=>armor.prepare(job)));
      if(!valid()||serial!==ticket)return;
      display.replaceChildren();
      let last=null;
      const cells=new Map(),icon=row=>()=>board.artIcon(row,armor);
      function choose(row){
       if(!valid()||serial!==ticket)return;
       info.hide();filter.selected=row.id;
       for(const [id,b] of cells)pressed(b,id===row.id);
       detail(row,icon(row));
      }
      for(const row of page){
       const key=groupKey(row);
       if(key!==last){
        const heading=el('div','ll-book-group');
        heading.append(el('strong','',jobName(row.job)+' · '+groupTitle(row)),
         el('span','',rows.filter(x=>groupKey(x)===key).length+'종'));
        display.append(heading);last=key;
       }
       const cell=btn('',()=>choose(row),'ll-cell ll-locked lc-design-cell');
       const found=player.gear?.collection?.includes(row.id);
       if(found)cell.classList.remove('ll-locked');
       cell.title=row.name;cell.setAttribute('aria-label',row.name+' · '+status(row));
       cell.append(icon(row)(),el('small','',(found?'✓ ':'')+row.name));display.append(cell);cells.set(row.id,cell);
       // Read-only hover uses the same facts but does not claim actual collection status.
       info.attach(cell,()=>valid()&&serial===ticket&&display.contains(cell),()=>{
        const data=board.plannedDetail(row,{},allArmor,weapons);
        data.tag=status(row);
        data.facts=data.facts.map(([k,v])=>[k,k==='세트'&&row.set?groupTitle(row):v]);annotate(data,row);
        return {...data,icon:icon(row)};
       });
      }
      choose(page.find(r=>r.id===filter.selected)||page[0]);
     }catch(e){if(valid()&&serial===ticket){display.replaceChildren(el('p','lc-design-message','장비 외형을 불러오지 못했어요.'));detailSide.replaceChildren()}}
    }
    render();
   }).catch(()=>{if(valid())display.replaceChildren(el('p','lc-design-message','장비 자료를 불러오지 못했어요. 탭을 다시 열어 주세요.'))});
  }
  switchMode(view.catalogMode==='boss'&&api?.trophies?'boss':view.catalogMode==='rewards'&&tabs.contains(rewardTab)?'rewards':view.catalogMode==='design'?'design':'known');
 };
};
