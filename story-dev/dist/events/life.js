'use strict';
// All permanent progress belongs to the character, including cooldowns and receipts.
// The atlas already tracks real visits, so this window never infers discovery from level.
window.LeafLife=(()=>{
 const num=n=>Number.isSafeInteger(n)&&n>0?n:0;
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const usable=(hero,slot)=>started&&p===hero&&Number.isInteger(slot)&&slot>=0&&activeCharacterSlot===slot&&
  !!hero?.story&&hero.hp>0&&!window.leafLoading&&!Story.paused&&!window.StoryTrial?.active?.()&&
  !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit);
 const band=level=>Math.max(0,Math.min(9,Math.floor((level-10)/5)));
 const rank=n=>Math.min(10,Math.floor(Math.sqrt(n/3))+1);
 const stock=(hero,id)=>num(hero.story.materials?.[id]);
 const item=(part,kind)=>LeafMaterials.gatheredAt(part,kind);
 const resource=id=>LeafMaterials.get(id);
 const sound=name=>{if(typeof leafSound!=='undefined')leafSound.play(name)};
 function book(hero){
  const old=obj(hero.story.life);
  return {...old,version:1,xp:num(old.xp),counts:{...obj(old.counts)},where:{...obj(old.where)},made:{...obj(old.made)},rewards:{...obj(old.rewards)}};
 }
 function acquired(hero,id){return Math.max(stock(hero,id),num(hero.story.life?.counts?.[id]))}
 function saveChange(hero,operation){
  const old={life:hero.story.life,materials:hero.story.materials,gathering:hero.story.gathering,consumables:hero.story.consumables};
  const {coins,potions,gear}=hero;
  const life=book(hero),bag={...obj(old.materials)};
  let undoGear;
  try{
   const result=operation(life,bag,()=>{
    // StoryLedger caches references to inventory and collection. Restore those arrays
    // in place on a failed write so the next successful pickup remains visible.
    const snapshot=gear&&{...gear},bagLength=gear?.inventory?.length,known=gear?.collection?.length;
    if(gear?.bestGrades)snapshot.bestGrades={...gear.bestGrades};
    undoGear=()=>{
     if(gear){
      for(const key of Object.keys(gear))if(!Object.hasOwn(snapshot,key))delete gear[key];
      Object.assign(gear,snapshot);
      if(bagLength!=null)gear.inventory.length=bagLength;
      if(known!=null)gear.collection.length=known;
     }
     hero.gear=gear;
    };
   });
   if(!result)throw Error('transaction');
   hero.story.life=life;hero.story.materials=bag;
   if(save()!==true)throw Error('save');
  }catch{
   Object.assign(hero.story,old);hero.coins=coins;hero.potions=potions;undoGear?.();
   return false;
  }
  hud();window.LeafWindows?.refresh();return true;
 }
 function collect(a,it,until){
  const {hero,slot,map,node}=a,now=Date.now(),end=hero?.story?.gathering?.cooldowns?.[node.id];
  if(!usable(hero,slot)||MAPS[hero.map]!==map||!it?.gathered||node.itemId!==it.id||
   !LeafRoads.gatherNodes(map).includes(node)||Math.abs(hero.x-node.x)>81||Math.abs(hero.y-node.y)>20||
   !Number.isFinite(until)||until<=now||end>now&&end<=until+5000)return false;
  if(stock(hero,it.id)>=999999){msg('이 재료를 더 보관할 수 없어요.');return false}
  let detail;
  const ok=saveChange(hero,(life,bag)=>{
   const oldRank=rank(life.xp);
   const add=(id,n)=>{
    const before=stock(hero,id),count=Math.min(n,999999-before);
    if(count<=0)return 0;
    life.counts[id]=Math.min(Number.MAX_SAFE_INTEGER,acquired(hero,id)+count);
    life.where[id]=map.storyId;
    bag[id]=before+count;
    return count;
   };
   const fresh=!acquired(hero,it.id);
   const earned=add(it.id,1+Number(Math.random()<(oldRank-1)*.035));
   const resin=node.kind===3&&Math.random()<.15&&add('gather_amber',1);
   const state=obj(hero.story.gathering);
   hero.story.gathering={...state,version:1,cooldowns:{...obj(state.cooldowns),[node.id]:until}};
   life.xp+=1;
   detail=it.name+' × '+earned+(resin?' · 호박빛 수지 발견':'')+
    (rank(life.xp)>oldRank?' · 생활 Lv.'+rank(life.xp):fresh?' · 도감에 등록했어요':'');
   return true;
  });
  if(!ok){msg('저장하지 못해 재료를 남겨 두었어요.');return false}
  sound('portal');msg(detail);window.LeafHuntLog?.push(detail);return true;
 }
 const requirements=(hero,recipe)=>recipe.cost.map(([id,n])=>({name:resource(id).name,n,have:stock(hero,id)}));
 function recipes(hero,part){
  if(!Number.isInteger(part)||part<0||part>9)return [];
  const herb=item(part,0),ore=item(part,1),crystal=item(part,2),wood=item(part,3),resin=item(part,4);
  const n=2+Math.floor(part/2);
  const rows=[
   {key:'heal',name:'체력 물약',kind:'hp_potion',amount:n,cost:[[herb,1]]},
   {key:'mana',name:'마나 물약',kind:'mp_potion',amount:n,cost:[[crystal,1]]},
   {key:'mixed',name:'혼합 물약',kind:'mixed_potion',amount:n*2,cost:[[herb,1],[crystal,1]]},
   {key:'forge',name:'강화석',kind:'shard',amount:n,cost:[[ore,1],[crystal,1]]},
   {key:'resin',name:'강화석',kind:'shard',amount:n*3,cost:[[ore,1],[resin,1]]},
   {key:'scroll',name:'가까운 마을 귀환 주문서',kind:'return_nearest',amount:1,cost:[[wood,1],[herb,1]]}
  ];
  if(part>=4){
   const levels=part===9?[55,60]:[Math.max(31,10+5*part)];
   for(const level of levels)if(hero.level>=level){
    for(const it of window.LeafFirstJob?.craftPool?.(hero,level)||[]){
     rows.push({key:'gear/'+it.id,name:'Lv.'+level+' '+it.name,kind:'gear',gear:it,amount:1,
      cost:[[ore,level===60?4:2],[crystal,level===60?3:2],[wood,1]]});
    }
   }
  }
  return rows;
 }
 function craft(hero,slot,part,key){
  if(!usable(hero,slot)||!hero.job||band(hero.level)<part||hero.level<10)return false;
  const recipe=recipes(hero,part).find(r=>r.key===key);
  if(!recipe||requirements(hero,recipe).some(i=>i.have<i.n))return false;
  const {amount,kind}=recipe;
  const ok=saveChange(hero,(life,bag,protect)=>{
   if(kind==='gear'){
    protect();
    if(!LeafFirstJob.craft(hero,slot,recipe.gear.id))return false;
   }else if(kind==='shard'){
    if(hero.gear?.version!==1||num(hero.gear.forgeShards)+amount>999999)return false;
    protect();hero.gear.forgeShards=num(hero.gear.forgeShards)+amount;
   }else{
    const max=LeafConsumables.catalog()[kind].maxStack;
    const data=hero.story.consumables||{version:1,counts:{},until:{},visited:{}};
    const before=num(kind==='mixed_potion'?hero.potions:data.counts?.[kind]);
    if(before+amount>max)return false;
    if(kind==='mixed_potion')hero.potions=before+amount;
    else hero.story.consumables={...data,counts:{...data.counts,[kind]:before+amount}};
   }
   for(const [id,n] of recipe.cost){
    life.counts[id]=acquired(hero,id);
    bag[id]-=n;
   }
   life.made[key]=num(life.made[key])+1;life.xp+=2;
   return true;
  });
  if(ok){sound('questDone');msg(recipe.name+' × '+amount+' 제작 완료')}
  return ok;
 }
 function recordKill(m){
  const map=MAPS[p.map];
  if(!map?.finale?.stage||!m?.finale||m.alive!==false||!m.paid||m.monsterId!==map.storyId+'_mob'||
    !mobs.includes(m)||!usable(p,activeCharacterSlot))return;
  const log=p.story.monsterBook??={version:1,entries:{}};
  if(log.version!==1)return;
  const entries=log.entries??={},id='finale/'+m.monsterId;
  entries[id]={seen:true,kills:Math.min(Number.MAX_SAFE_INTEGER,num(entries[id]?.kills)+1)};
 }
 function visited(hero,slot){
  if(typeof LeafAtlasData==='undefined')return [];
  const atlas=LeafAtlasData.visit();
  if(atlas?.owner!==hero||atlas.slot!==slot)return [];
  return MAPS.filter((m,i)=>m&&!m.retiredFirstJob&&m.name&&atlas.maps.has(m.storyId||'field-'+i));
 }
 function tasks(hero,slot){
  const v=book(hero),collected=new Set(LeafMaterials.entries(hero).map(a=>a[0]).concat(Object.keys(v.counts)));
  const count=[...collected].filter(id=>resource(id)?.gathered&&acquired(hero,id)>0).length;
  const crafted=Object.values(v.made).filter(n=>num(n)).length;
  const places=visited(hero,slot).length;
  return [
   ['field','로제의 채집 수업','서로 다른 채집물 발견',count,3,40,'gather'],
   ['amber','숲에 갇힌 햇빛','호박빛 수지 발견',acquired(hero,'gather_amber'),1,80,'gather'],
   ['alchemist','여행자의 작은 공방','서로 다른 물품 제작',crafted,4,120,'craft'],
   ['road','낯선 길에 남긴 발자국','지역 방문',places,12,60,'explore'],
   ['seeker','대륙의 길잡이','지역 방문',places,35,180,'explore'],
   ['library','대지의 기억','서로 다른 채집물 발견',count,20,400,'gather']
  ].map(([id,name,label,n,target,coins,mode])=>({id,name,label,n,target,coins,mode,paid:!!v.rewards[id]}));
 }
 function reward(hero,slot,id){
  if(!usable(hero,slot))return false;
  const row=tasks(hero,slot).find(r=>r.id===id);
  if(!row||row.paid||row.n<row.target||!Number.isSafeInteger(hero.coins+row.coins))return false;
  const ok=saveChange(hero,life=>{life.rewards[id]=true;hero.coins+=row.coins;return true});
  if(ok){sound('questDone');msg(row.name+' · '+row.coins+' 코인 획득')}
  return ok;
 }
 function mount(root,mode,view,live,select){
  const {player:hero,slot}=view,progress=book(hero);
  const current=()=>live()&&usable(hero,slot)&&root.isConnected;
  const el=(tag,cls,text)=>{
   const node=document.createElement(tag);
   if(cls)node.className=cls;
   if(text!=null)node.textContent=text;
   return node;
  };
  function button(label,run,enabled=true){
   const b=el('button','ll-button',label);b.type='button';b.disabled=!enabled;
   b.onclick=()=>{if(current()&&!b.disabled)run()};
   return b;
  }
  const head=el('div','life-head'),title=el('strong'),controls=el('div','life-controls'),list=el('div','life-list'),notice=el('div','life-notice');
  notice.setAttribute('role','status');
  head.append(title,controls);root.append(head,notice,list);
  function card(name,details,badge,art){
   const row=el('article','life-card'),body=el('div');
   if(art)row.append(art);
   body.append(el('strong','',name),el('small','',details));
   row.append(body);
   if(badge)row.append(typeof badge==='string'?el('span','life-value',badge):badge);
   list.append(row);return row;
  }
  function repaint(note){
   const top=list.scrollTop;
   view.lifeNotice=note;view.lifeScroll=top;
   select(mode);
  }
  function claimables(){
   for(const r of tasks(hero,slot).filter(r=>r.mode===mode)){
    const b=r.paid?'수령 완료':r.n>=r.target?button(r.coins+' 코인 받기',()=>{
     const ok=reward(hero,slot,r.id);
     repaint(ok?r.name+' · '+r.coins+' 코인을 받았어요.':'보상 내역과 저장 공간을 확인해 주세요.');
    }):Math.min(r.n,r.target)+' / '+r.target;
    card(r.name,r.label+' · 보상 '+r.coins+' 코인',b).classList.add('life-task');
   }
  }
  function link(label,open){
   controls.append(button(label,()=>{
    if(window.LeafWindows)LeafWindows.hide('inventory');else closeMenu();
    if(usable(hero,slot))open();
   }));
  }
  if(mode==='gather'||mode==='craft'){
   const currentBand=band(hero.level),selected=view.lifeBand??currentBand;
   const top=el('select');
   top.setAttribute('aria-label','채집 지역 레벨');
   for(let i=0;i<10;i++){
    const option=el('option','',('Lv.'+(10+5*i)+'~'+(15+5*i))+(i===currentBand?' · 현재':''));
    option.value=String(i);top.append(option);
   }
   top.value=String(selected);
   top.onchange=()=>{if(current()){view.lifeBand=Number(top.value);select(mode)}};
   controls.append(top,button(mode==='gather'?'제작하기':'채집 도감',()=>select(mode==='gather'?'craft':'gather')));
   const r=rank(progress.xp);
   title.textContent='생활 Lv.'+r+(r===10?' · 달인':'   '+progress.xp+' / '+(3*r*r));
   const data=recipes(hero,selected);
   if(mode==='gather'){
    notice.textContent='채집물 앞에서 '+Story.control('talk')+' 키를 누르고 잠시 멈춰 서세요. 숙련도가 오르면 추가 획득 확률이 높아져요.';
    const maps=MAPS.filter(m=>m&&!m.retiredFirstJob&&(!m.journey||m.journey.job===hero.job));
    for(let k=0;k<5;k++){
     const id=item(selected,k),it=resource(id),n=acquired(hero,id),where=progress.where[id];
     const sites=maps.filter(m=>window.LeafRoads?.gatherNodes(m).some(node=>node.itemId===(k===4?'gather_wood':id)&&node.part===selected)).map(m=>m.name);
     const last=MAPS.find(m=>m?.storyId===where)?.name;
     const source=(k===4?'마른 가지 채집 시 15% · ':'')+(sites.slice(0,2).join(', ')||it.source);
     const uses=[...new Set(data.filter(row=>row.cost.some(([key])=>id===key)).map(row=>row.gear?'장비':row.name))];
     card(it.name,source+(last?'\n최근 발견 · '+last:'')+'\n'+uses.join(' · '),
      n?'보유 '+stock(hero,id)+'\n누적 '+n:'미발견',LeafMaterials.icon(id)).dataset.known=String(!!n);
    }
   }else{
    notice.textContent=hero.job?'채집 재료로 제작합니다. 강화석은 대장간에서 강화 비용 대신 사용할 수 있어요.':'전직 후 사냥터에서 재료를 모아 제작하세요.';
    for(const recipe of data){
     const needs=requirements(hero,recipe);
     let enabled=hero.job&&hero.level>=10&&selected<=currentBand&&needs.every(v=>v.have>=v.n);
     const b=button('제작',()=>{
      const ok=craft(hero,slot,selected,recipe.key);
      repaint(ok?recipe.name+' × '+recipe.amount+' 제작 완료':'재료, 가방 여유와 보유 한도를 확인해 주세요.');
     },enabled);
     card(recipe.name+' × '+recipe.amount,needs.map(r=>r.name+' '+r.have+'/'+r.n).join('  ·  '),b,LeafMaterials.icon(recipe.cost[0][0]));
    }
    if(selected>=4&&!data.some(r=>r.gear))list.append(el('p','life-hint','2차 전직 후 해당 장비 레벨에 도달하면 직업별 장비를 제작할 수 있어요.'));
   }
   claimables();
  }else if(mode==='explore'){
   const maps=visited(hero,slot);
   title.textContent='탐험한 지역 '+maps.length+'곳';
   notice.textContent='직접 발걸음을 남긴 곳과 이곳에서 만날 수 있는 사람들을 기록합니다.';
   claimables();
   for(const m of maps.sort((a,b)=>Number(b===MAPS[hero.map])-Number(a===MAPS[hero.map]))){
    const names=[...new Set((m.npcs||[]).map(n=>n.npcName||n.name).filter(Boolean))];
    const goods=window.LeafRoads?.gatherNodes(m).map(n=>resource(n.itemId)?.name).filter(Boolean)||[];
    const summary=[m.range||m.journey?.region||m.mob||'',names.slice(0,4).join(' · '),goods.join(' · ')].filter(Boolean);
    if(m.finale){
     const {chapter,stage}=m.finale;
     const entry=hero.story.journal?.finale?.books?.[chapter],story=window.LastLeaf?.rows[chapter];
     if(stage===4&&entry?.boss)summary.push(m.mob+' 처치 '+entry.boss+'회');
     if(stage===0&&entry?.step>0&&story){
      summary.push('「'+story.title+'」');
      const opening=LastLeaf.lines(story.begin)[0];
      if(opening)summary.push(opening.speaker+' · '+opening.line);
     }
    }
    card(m.name,summary.join('\n')||'탐험 기록',m===MAPS[hero.map]?'현재 위치':'방문 완료');
   }
  }else if(mode==='monster'){
   const api=window.LeafRoads;
   const rows=(api?.monsterBook()||[]).map(r=>({...r,...api.knowledge(hero,r.id)})).filter(r=>r.seen);
   for(const m of MAPS)if(m?.finale?.stage){
    const info=api?.knowledge(hero,'finale/'+m.storyId+'_mob');
    if(info?.seen)rows.push({...info,name:(m.finale.stage===4?'보스 · ':'')+m.mob,sources:[{name:m.name,level:m.min}]});
   }
   title.textContent='발견 '+rows.length+'종';
   notice.textContent='전직 후 사냥터에서 만난 몬스터를 기록합니다. 상세 도감에서 서식지와 드롭 목록을 볼 수 있어요.';
   if(hero.story.chapter&&hero.job&&api)link('상세 도감',()=>api.openFieldBook());
   for(const row of rows.sort((a,b)=>b.kills-a.kills)){
    card(row.name,row.sources.map(s=>'Lv.'+s.level+' '+s.name).join(' · '),row.kills+'마리');
   }
  }else if(mode==='achievement'){
   const rows=window.LeafAchievements?.read(hero,slot)||[];
   title.textContent='달성한 업적 '+rows.filter(r=>r.earned).length+' / '+rows.length;
   notice.textContent='달성한 업적의 보상은 모험 업적 창에서 받을 수 있어요.';
   if(rows.length)link('보상 받기',()=>window.LeafMedals?.toggle());
   for(const r of rows)card(r.title,r.hint,r.claimed?'수령 완료':r.earned?'수령 가능':r.n+' / '+r.goal);
  }
  if(view.lifeNotice){notice.textContent=view.lifeNotice;delete view.lifeNotice}
  list.scrollTop=view.lifeScroll||0;delete view.lifeScroll;
 }
 return Object.freeze({recordKill,collect,recipes,craft,tasks,reward,mount});
})();
