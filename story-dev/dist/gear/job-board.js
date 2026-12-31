'use strict';
// Actual inventory selections are UID-based. Fitting-room selections never write to the actor.
((root,make)=>{
 const api=make(root);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LeafJobBoard=api;
})(globalThis,root=>{
 const slots=Object.freeze([
  ['hat','모자'],['weapon','무기'],['shirt','상의'],['gloves','장갑'],
  ['pants','하의'],['boots','신발'],['cape','망토']
 ].map(row=>Object.freeze(row)));
 // Inventory marks share one metal ramp and retain a one-pixel ink outline at 2x.
 const charms={
  bell:[
   '........####',
   '.......#nyyy#',
   '.......#y##a#',
   '....###.naaa.###',
   '...#rpp######ppc#',
   '...#prc#ywwyn#rc#',
   '..#prc#wyynnaa#rc#',
   '..#rc#wyynnaaaa#c#',
   '..###wynnnnanana##',
   '....#wyynnnaana#',
   '....#wyynnnaana#',
   '....#wyynnddana#',
   '...#yynnn#tt#aaa#',
   '...#ynnnn#vb#naa#',
   '..#ynyynnn##nanaa#',
   '.#ywwwyyyyyynnnnaa#',
   '.#ynaadddddddddaaa#',
   '..#######yy#######',
   '........#yna#',
   '.........###'
  ],
  seal:[
   '........##...##',
   '.......#tb#.#tb#',
   '.......#vtb#vtb#',
   '......###dndd###',
   '....##ywyynnynnn##',
   '...#wynadrppprdnna#',
   '..#wya#rpwwwrpr#ana#',
   '..#yn#rpwwpprrrc#ya#',
   '.#wn#rpwppryrrrcc#na#',
   '.#yy#pwpprywyrccc#na#',
   '.#yn#rprrywwwyrcc#na#',
   '.#yn#rprrrywyrccc#na#',
   '.#na#rrrrrryrcccc#aa#',
   '..#ya#crrrrrcccc#aa#',
   '..#yna#cccccccc#ana#',
   '...#ynna#ccccc#nna#',
   '....##ynaaaaaana##',
   '....#btb######btb#',
   '...#vtbb#....#vtbb#',
   '...#tb##......##tb#',
   '...###..........###'
  ],
  spoke:[
   '..............####',
   '..........####xux#',
   '.........#uxx#ul#',
   '.........#luxul#',
   '......#####lu#l#',
   '....##ynnad##l####',
   '...#yyyaaaaana#nuu#',
   '..#yynaadnnnnnd#ll#',
   '.#ynna###dddaad###',
   '.#ynd#....##anaa#',
   '#yya#.......#naa#',
   '#yna#.......#yad#',
   '#yna#.......#yad#',
   '#nna#......#yyad#',
   '#naa#.....#ynna#',
   '.#aad#..##ynana#',
   '.#anda##yyynaa#',
   '..#anaayyynad#',
   '...#annaandd#',
   '....##dddd##',
   '......####'
  ],
  signal:[
   '.##..............##',
   '.#ny###......###yn#',
   '.#wynny######yynna#',
   '.#ynyyaaddddaayyna#',
   '..#yna#cccccc#ana#',
   '..#ya#cccrpccc#na#',
   '..#ya#ccrprccc#na#',
   '..#ya#ccryrccp#na#',
   '..#ya#crpyrcrr#na#',
   '..#ya#rpyyprpr#na#',
   '..#ya#prywyprc#na#',
   '..#ya#rywwwyrc#na#',
   '...#na#rwyyr#naa#',
   '...#ynacrrrcaana#',
   '....#ynaadddana#',
   '.....#ynnynnaa#',
   '......##yyna##',
   '........#na#',
   '.........##'
  ],
  hinge:[
   '.......######',
   '......#ywwyna#',
   '.....#yy#vv#na#',
   '....#yy#vwwv#na#',
   '....#ya#vttb#na#',
   '....#ana#bb#aaa#',
   '...##danyyyynaad##',
   '..#yyynaa##aaanyya#',
   '.#wyynnd#yy#dnnyna#',
   '.#yna###nwwn###ana#',
   '#wyna#..#yn#..#nana#',
   '#yyna#...##...#nana#',
   '#ynaa#........#yana#',
   '.#yna#........#yna#',
   '.#yna#........#yna#',
   '..#wny#......#yna#',
   '..#wyny######yyna#',
   '...#wwyyynnyyyya#',
   '....##ynnannna##',
   '......########'
  ],
  vein:[
   '.##...............##',
   '.#na#...........#na#',
   '..#yy#.........#yy#',
   '...#an#.......#an#',
   '....#yy##...##yy#',
   '......#na###na#',
   '........#yyy#..####',
   '........#yna###xux#',
   '.......##na#uxxul#',
   '.....##xxy##lll##',
   '....#xuxuynu###',
   '...#xxunyyunuul#',
   '...#xuxyyuxuul#',
   '..#uxluyulxul#',
   '..#uluyxluul#',
   '..#luyulull#',
   '.#llynllll#',
   '.#lynlll##',
   '.#yall##',
   '#ya###',
   '##'
  ]
 };
 function drawCharm(icon,id){
  const palette={'#':'#361d20',d:'#6a342a',a:'#ae582b',n:'#ee9b34',y:'#ffda70',w:'#fffce2',
   c:'#822136',r:'#d83e35',p:'#ff8762',b:'#25435e',t:'#358ba5',v:'#9ae9f9',l:'#175847',u:'#45a669',x:'#b8ef69'};
  const rows=charms[id];
  icon.width=icon.height=24;icon.setAttribute('aria-hidden','true');
  const ctx=icon.getContext('2d'),dx=Math.floor((24-Math.max(...rows.map(r=>r.length)))/2),dy=Math.floor((24-rows.length)/2);
  rows.forEach((r,y)=>[...r].forEach((mark,x)=>{
   if(mark!=='.'){ctx.fillStyle=palette[mark];ctx.fillRect(dx+x,dy+y,1,1)}
  }));
 }
 const classes=new Set(['warrior','mage','archer','fighter']);
 const same=(a,b)=>!!a&&!!b&&a.actor===b.actor&&a.slot===b.slot&&a.sex===b.sex&&a.job===b.job&&a.secondJob===b.secondJob;
 function allowed(item,job,slot){
  return !!item&&classes.has(job)&&item.slot===slot&&(!item.job||item.job===job);
 }
 function choices(armor,weapons,job,slot){
  if(!classes.has(job))return [];
  return (slot==='weapon'?weapons.filter(r=>r.job===job):armor.filter(r=>allowed(r,job,slot))).filter(r=>allowed(r,job,slot));
 }
 const names={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'};
 function plannedDetail(item,selection={},armor=[],weapons=[]){
  const members=item.set?[...armor,...weapons].filter(r=>r.set===item.set&&r.job===item.job):[];
  const total=new Set(members.map(r=>r.slot)).size;
  const chosen={...selection,[item.slot]:item};
  const count=Object.values(chosen).filter(r=>r.set===item.set&&r.job===item.job).length;
  const plan=root.LeafFirstJobGearData?.get(item),drop=root.LeafFirstJobDrops?.get(item),effects=plan?.setEffects||[];
  return {title:item.name,tag:root.LeafFirstJob?'외형 시험':plan?'밸런스 개발안 · 실제 연동 대기':'외형 시험 전용',facts:[
   ['착용 직업',item.job?names[item.job]:'공용 (1차 직업)'],
   ['장착 부위',slots.find(([slot])=>slot===item.slot)?.[1]],
   ['디자인 분류',item.group||'미정'],
   ...(item.label?[['무기 종류',item.label]]:[]),
   ['등급 / 요구 레벨',plan?plan.rarityName+' · Lv. '+plan.level:'미확정'],
   ['기본 능력치',plan?.statText||'미확정'],
   ['강화',plan?.enhancement||'미확정'],
   ['랜덤 옵션',plan?.randomOption||'미확정'],
   ...(drop?[['드롭 구간',drop.sources[0].kind==='boss'?'스토리 보스':'일반 사냥터'],['드롭 확률',drop.sources[0].chanceText]]:[]),
   ['세트',item.set?item.group+' · 시험 '+count+'/'+total+'부위':'없음'],
   ...(item.set?[['세트 효과',effects.length?effects.map(e=>e.count+'세트 '+e.text).join(' / '):'없음']]:[])
  ],detail:root.LeafFirstJob?plan.statText:plan?'기본 능력치 개발안 · '+plan.statText:'능력치 · 미확정 (실제 적용 없음)',
   source:drop?.summary||plan?.acquisition||'미확정',
   meta:root.LeafFirstJob?'외형 시험은 실제 장비와 능력치를 바꾸지 않습니다.':plan?'수치·드롭표·세트 효과는 메인 개발실 연동 전 개발안입니다. 시험 외형과 저장·전투에는 반영되지 않습니다.':
    '시험 외형만 변경됩니다. 실제 장비·저장·전투 능력치에 영향 없음.'};
 }
 // Fitting state is deliberately separate from actor.equipment/gear. IDs, not game UIDs.
 function session(context){
  let owner=null,mode='actual',worn={};
  function check(){
   const next=context();
   if(!same(owner,next)){owner=next;mode='actual';worn={}}
   return next;
  }
  return Object.freeze({
   mode(){check();return mode},setMode(next){check();mode=['fit','style'].includes(next)?next:'actual';return mode},
   selection(){check();return {...worn}},reset(){check();worn={}},
   select(slot,item){
    const c=check();
    if(mode!=='fit'||!slots.some(([s])=>s===slot)||!c||c.secondJob||!classes.has(c.job))return false;
    if(item==null){delete worn[slot];return true}
    if(!allowed(item,c.job,slot))return false;
    worn={...worn,[slot]:item};return true;
   }
  });
 }
 const scriptURL=typeof document!=='undefined'?document.currentScript?.src:null;
 let armorLoading=null;
 function armorAPI(){
  if(root.LeafSharedArmor)return root.LeafSharedArmor.ready.then(()=>root.LeafSharedArmor);
  if(!armorLoading)armorLoading=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src=new URL('shared-armor.js',scriptURL).href;
   tag.onload=()=>root.LeafSharedArmor.ready.then(()=>resolve(root.LeafSharedArmor),reject);tag.onerror=reject;document.head.append(tag);
  }).catch(e=>{armorLoading=null;throw e});
  return armorLoading;
 }
 const profiles=()=>({warrior:root.LeafWarriorParts,mage:root.LeafMageParts,archer:root.LeafArcherParts,fighter:root.LeafFighterParts});
 const weaponURL=()=>new URL('first-job-weapons.png',scriptURL).href;
 function artIcon(item,armor){
  if(item.slot==='weapon'){
   const i=document.createElement('i');i.className='ljb-weapon-art';i.setAttribute('aria-hidden','true');
   i.style.backgroundImage='url("'+weaponURL()+'")';i.style.backgroundPosition=(-item.rect[0]/2)+'px '+(-item.rect[1]/2)+'px';return i;
  }
  const c=document.createElement('canvas');c.width=c.height=96;c.className='ljb-armor-art';c.setAttribute('aria-hidden','true');
  armor.stamp(c.getContext('2d'),item,0,0,96,96);return c;
 }
 let state=null,contextNow=()=>null,ticket=0,controller=null,packCache=null;
 const makeState=()=>session(()=>contextNow());
 function cleanup(){ticket++;controller?.abort();controller=null}
 function reset(){cleanup();packCache=null;state=null;contextNow=()=>null}
 function render({hero,details,context,character,weaponItems,uniform,icon,changeNative,portrait,refresh,tips,weaponInfo,armorInfo,compare,nativeDetail,detailPanel,el,btn}){
  contextNow=context;state??=makeState();
  const here=context(),mode=state.mode(),styling=mode==='style',fitting=mode==='fit',selection=state.selection(),owner={...here};
  // Rendering is tied to this fresh DOM and active actor. Never let an old dialog write a different save slot.
  const renderState=state;
  const alive=()=>renderState===state&&hero.isConnected&&same(owner,context())&&details.contains(hero);
  cleanup();
  let armor=null,ready=null;
  const head=el('div','ljb-header'),title=el('div','ljb-ident');
  title.append(el('strong','',character.name),el('small','','Lv. '+character.level+' · '+character.jobName));
  const modes=el('div','ljb-modes');
  for(const [id,name] of here.secondJob?[]:[['actual','실제 장비'],['fit','외형 시험'],...(root.LeafFirstJob?.style?[['style','외형 변경']]:[])]){
   const b=btn(name,()=>{if(!alive())return;state.setMode(id);refresh()},'ljb-mode');
   b.setAttribute('aria-pressed',String(mode===id));modes.append(b);
  }
  head.append(title,modes);
  const stage=el('div','ljb-stage'),center=el('div','ljb-center'),status=el('div','ljb-status');
  status.setAttribute('role','status');
  const initial=portrait();center.append(initial);stage.append(center);
  const slotNodes=new Map();
  const currentKit=here.kit??'unarmed';
  const live=root.LeafFirstJob?.eligible(here.actor)?root.LeafFirstJob:null,owned=live?.load(here.actor).items||{};
  const shown=live?.load(here.actor).visible||owned;
  const saved=here.actor.gear?.firstStyle||{};
  const actual=slot=>owned[slot]||nativeSlot(slot);
  const nativeSlot=slot=>slot==='weapon'&&here.kit&&weaponItems[here.kit]?{id:here.kit,name:weaponItems[here.kit].name}:slot==='shirt'&&here.armor&&uniform?{id:'uniform',name:uniform}:null;
  function paintSlot(slot,node){
   const item=fitting?selection[slot]:styling?shown[slot]||actual(slot):actual(slot),label=slots.find(([k])=>k===slot)[1];
   node.replaceChildren(el('small','ljb-label',label));
   if(item){
    const pic=!fitting&&item.slot?live.icon(item):fitting?item.slot==='weapon'?artIcon(item):armor?artIcon(item,armor):null:icon(slot==='weapon'?item.id:'armor-'+here.job);
    if(pic)node.append(pic);
    node.append(el('span','ljb-item-name',(styling&&saved[slot]===item.id?'✦ ':'')+item.name));
   }else{
    node.append(el('span','ljb-empty-mark',fitting||live||slot==='weapon'||slot==='shirt'?'+':'—'));
    node.append(el('span','ljb-item-name',fitting?'선택 안 함':live||slot==='weapon'||slot==='shirt'?'미착용':'미연동'));
   }
   node.dataset.filled=String(!!item);
   node.setAttribute('aria-label',label+' · '+(item?.name||(fitting?'외형 선택':live||slot==='weapon'||slot==='shirt'?'미착용':'아직 개별 장착 미연동')));
  }
  for(const [slot,label] of slots){
   const active=!!live||fitting||slot==='weapon'||slot==='shirt'&&!!uniform;
   const b=btn('',()=>{if(alive()){tips?.hide();open(slot,b)}},'ljb-slot');
   b.dataset.slot=slot;b.disabled=!active;
   if(active)b.setAttribute('aria-haspopup','dialog');
   paintSlot(slot,b);slotNodes.set(slot,b);stage.append(b);
   if(mode==='actual'&&tips&&actual(slot)){
    tips.attach(b,()=>alive()&&context().kit===here.kit&&context().armor===here.armor&&!details.querySelector('.ljb-dialog'),()=>{
     if(owned[slot]){
      const row=live.choices(here.actor,slot).find(r=>live.equipped(here.actor,r));
      return row?live.detail(here.actor,row):null;
     }
     return slot==='weapon'?weaponInfo(weaponItems[here.kit],true,here.kit):armorInfo(true);
    });
   }
  }
  const foot=el('div','ljb-foot');
  if(styling){
   const reset=btn('전체 원복',()=>{
    if(alive()&&live.style(here.actor,here.slot,null,null))refresh();
   },'ljb-reset');
   reset.disabled=!Object.keys(saved).length;
   foot.append(el('span','','✦ 변경한 외형 · 능력치 유지'),reset);
   status.textContent='착용 부위를 선택하세요. 도감에 등록된 외형을 무료로 적용합니다.';
  }else if(fitting){
   const resetButton=btn('외형 초기화',()=>{if(alive()){state.reset();refresh()}},'ljb-reset');
   foot.append(el('span','','시험 외형 · 저장 및 능력치에 반영하지 않음'),resetButton);
   status.textContent='장비 칸을 눌러 외형을 골라 보세요.';
  }else{
   const sets=Object.entries(live?.load(here.actor).counts||{}).map(([key,n])=>{
    const part=Object.values(owned).find(it=>it.set===key);
    const steps=live.plan(part).setEffects;
    const badge=el('span','ljb-threshold',part.group+' '+n+'/'+steps.at(-1).count+' ');
    for(const step of steps){
     const on=n>=step.count;
     const mark=el('b',on?'ljb-on':'ljb-off',(on?'✓':'○')+step.count);
     mark.title=step.count+'세트 · '+step.text;
     mark.setAttribute('aria-label',mark.title+(on?' 발동':' 미달'));
     badge.append(mark);
    }
    return badge;
   });
   if(sets.length)foot.append(...sets);
   else foot.append(el('span','','장비 칸을 눌러 보유 장비를 선택하세요.'));
   status.textContent=(root.LeafSharedWear?.preview?.()||root.LeafWeaponWear?.preview?.())?'F8 외형 시험 중 · 슬롯은 실제 착용 장비를 표시해요.':live?'장비 칸을 눌러 착용하거나 해제하세요.':'무기와 방어구를 선택할 수 있어요.';
  }
  if(mode==='actual'&&live?.preset){
   const trigger=btn('장비 프리셋',()=>{if(alive())openPresets(trigger)},'ljb-reset');
   const hint=status.textContent;
   status.textContent='';status.append(trigger,el('span','',hint));
  }
  hero.append(head,stage,foot,status);
  if(mode==='actual'&&here.secondJob&&live?.keepsakes){
   const item=live.wornKeepsake(here.actor);
   const trigger=btn(item?'장신구 · '+item.name:'장신구 · 미착용',()=>{
    if(alive())openKeepsakes(trigger);
   },'ljb-mode ljb-keepsake');
   trigger.setAttribute('aria-haspopup','dialog');
   trigger.title=item?item.description:'각 원정의 마지막 보고를 마치면 장신구가 열려요.';
   if(item)trigger.setAttribute('aria-pressed','true');
   modes.append(trigger);
  }
  function openKeepsakes(trigger){
   if(details.querySelector('.ljb-dialog'))return;
   const journal=here.actor.story?.journal?.finale;
   const dialog=el('dialog','ljb-dialog ljb-keepsakes'),bar=el('div','ljb-dialog-head');
   const title=el('strong','','원정 장신구'),list=el('div','ljb-keepsake-list'),note=el('p','ljb-keepsake-note');
   const subtitle=el('small','','한 번에 하나만 착용해요. 장비 프리셋을 바꿔도 유지돼요.');
   const old=live.wornKeepsake(here.actor);
   const available=live.keepsakes.filter(it=>live.hasKeepsake(here.actor,it));
   title.textContent+=' · '+available.length+'/6';
   dialog.setAttribute('aria-label','원정 장신구');note.setAttribute('role','status');
   function exit(){
    dialog.close();dialog.remove();
    if(trigger.isConnected)trigger.focus({preventScroll:true});
   }
   bar.append(title,btn('닫기',exit,'ljb-cancel'));
   dialog.oncancel=e=>{e.preventDefault();exit()};
   dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();exit()}
   };
   const pick=item=>{
    if(!alive()||!dialog.open||!dialog.isConnected||state.mode()!=='actual'||
       here.actor.story?.journal?.finale!==journal||live.wornKeepsake(here.actor)!==old)return;
    const on=old===item;
    if(!live.setKeepsake(here.actor,here.slot,on?null:item.id)){
     note.textContent='장신구를 저장하지 못했어요. 이전 상태를 유지해요.';return;
    }
    exit();refresh();
    details.querySelector('.ljb-keepsake')?.focus({preventScroll:true});
   };
   for(const it of live.keepsakes){
    const owned=available.includes(it),on=it===old;
    const row=el('article','ljb-keepsake-row'),art=el('canvas'),body=el('div');
    const chapter=it.chapter+1,place=root.LastLeaf?.rows?.[it.chapter]?.places?.[0];
    const hint=chapter+'장 '+(place||'원정')+' 최종 보고';
    drawCharm(art,it.id);
    row.dataset.state=on?'worn':owned?'open':'locked';
    body.append(el('strong','',it.name),el('span','',it.description),el('small','',owned?it.memory:hint));
    const action=btn(!owned?'잠김':on?'해제':'착용',()=>pick(it),on?'ljb-cancel':'ljb-confirm');
    action.disabled=!owned;action.dataset.keepsake=it.id;
    action.setAttribute('aria-label',it.name+' '+action.textContent);
    row.append(art,body,action);list.append(row);
   }
   note.textContent=old?'착용 중 · '+old.name+' · '+old.description:
    available.length?'원하는 장신구의 착용 버튼을 누르세요.':'첫 원정에서 신호수 린에게 마지막 보고를 마치세요.';
   dialog.append(bar,subtitle,list,note);details.append(dialog);dialog.showModal();
   if(old)list.querySelector('[data-state="worn"]')?.scrollIntoView({block:'nearest'});
  }
  function openPresets(trigger){
   if(details.querySelector('.ljb-dialog'))return;
   const dialog=el('dialog','ljb-dialog ljb-presets'),bar=el('div','ljb-dialog-head');
   const tabs=el('div','ljb-actions'),list=el('div','ljb-summary'),note=el('div','ljb-status'),actions=el('div','ljb-actions');
   const names=['사냥용','보스용','이동용'];
   let index=0,revision=0;
   const valid=()=>alive()&&dialog.open&&dialog.isConnected&&state.mode()==='actual';
   function close(){revision++;dialog.close();dialog.remove();if(trigger.isConnected)trigger.focus()}
   dialog.setAttribute('aria-label','장비 프리셋');note.setAttribute('role','status');
   bar.append(el('strong','','장비 프리셋'),btn('닫기',close,'ljb-cancel'));
   dialog.append(bar,tabs,list,note,actions);details.append(dialog);
   dialog.oncancel=e=>{e.preventDefault();close()};
   dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}};
   function show(i,notice=''){
    index=i;
    const ticket=++revision,entry=here.actor.gear?.firstPresets?.[i]??null;
    const expected=JSON.stringify(entry),result=live.inspectPreset(here.actor,entry);
    tabs.replaceChildren();list.replaceChildren();actions.replaceChildren();
    names.forEach((name,n)=>{
     const tab=btn(name,()=>{if(valid())show(n)},'ljb-mode');
     tab.setAttribute('aria-pressed',String(n===i));tabs.append(tab);
    });
    if(result.error)list.append(el('p','',result.error));
    else slots.forEach(([,label],n)=>list.append(el('span','',label),el('strong','',result.labels[n])));
    note.textContent=notice||'빈 부위까지 함께 변경해요. 외형 설정은 유지됩니다.';
    function run(action){
     if(!valid()||ticket!==revision||index!==i)return;
     const error=live.preset(here.actor,here.slot,i,action,expected);
     if(error)return show(i,error);
     if(action==='apply'){close();return}
     show(i,names[i]+(action==='clear'?' 프리셋을 비웠어요.':' 프리셋을 저장했어요.'));
    }
    function ask(action){
     if(!valid()||ticket!==revision)return;
     note.textContent=names[i]+(action==='clear'?' 프리셋을 비울까요? 장비는 유지돼요.':' 조합을 현재 장비로 덮어쓸까요?');
     actions.replaceChildren(btn('취소',()=>show(i),'ljb-cancel'),btn('확인',()=>run(action),'ljb-confirm'));
    }
    const apply=btn('일괄 착용',()=>run('apply'),'ljb-confirm');apply.disabled=!!result.error;
    if(entry)actions.append(btn('비우기',()=>ask('clear'),'ljb-cancel'));
    actions.append(btn('현재 장비 저장',()=>entry?ask('store'):run('store'),'ljb-reset'),apply);
   }
   dialog.showModal();show(0);
  }
  function ensureArmor(){
   return ready??=(armorAPI().then(async api=>{await api.prepare(here.job);armor=api;if(alive())for(const [slot,b] of slotNodes)paintSlot(slot,b);return api}).catch(e=>{ready=null;throw e}));
  }
  async function drawFit(candidate=null,target=center){
   if(!fitting&&!styling)return;
   if(styling&&!candidate){status.textContent='등록한 장비로 외형만 바꿉니다. 능력치와 세트 효과는 유지돼요.';return}
   if(styling&&Object.values(candidate).some(it=>it?.warriorBasic||it?.starter||it?.chapter)){
    target.replaceChildren(...Object.values(candidate).filter(Boolean).map(it=>live.icon(it)));
    return;
   }
   const request=++ticket,control=controller=new AbortController(),signal=control.signal;
   const selected=candidate||(styling?shown:state.selection()),kit=selected.weapon?.kit??currentKit;
   try{
    status.textContent='착용 외형을 준비하고 있어요.';
    const profile=profiles()[here.job];
    if(!profile)throw Error('직업 원본 없음');
    // Only one selected sex and weapon family is cached. Preview does not touch the field.
    const key=here.job+'/'+here.sex+'/'+kit;
    let index;
    if(packCache?.key===key)index=packCache.index;
    else{
     index=await (profile.loadPack??profile.load)(here.sex,kit,signal);
     if(signal.aborted||request!==ticket)return;
     packCache={key,index};
    }
    const sheet=[...index.values()].find(s=>s.move==='front'&&s.kit===kit);
    if(!sheet)throw Error('정면 원본 없음');
    const response=await fetch(new URL('../'+sheet.path,scriptURL),{signal});
    if(!response.ok)throw Error('정면 로드 실패');
    const image=await createImageBitmap(await response.blob());
    try{
     if(signal.aborted||request!==ticket||!alive())return;
     if(image.width!==sheet.width||image.height!==sheet.height)throw Error('정면 규격 오류');
     const api=await ensureArmor();
     if(signal.aborted||request!==ticket||!alive())return;
     const ids=Object.values(selected).filter(x=>x.slot!=='weapon').map(x=>x.artId||x.id);
     const look=ids.length?api.outfit(ids,here.job):null;
     if(ids.length&&!look)throw Error('외형 조합 오류');
     let piece=look?api.render(image,sheet,0,look):!here.armor?profile.render(image,sheet,0,'cloth'):null;
     if(selected.weapon){
      const old=piece;piece=root.LeafWeaponArt.render(image,sheet,0,styling?root.LeafWeaponArt.enhanced(selected.weapon.artId?root.LeafFirstWeapons.get(selected.weapon.artId,here.job):selected.weapon,live.load(here.actor).weaponLevel):selected.weapon,piece);
      if(old&&old!==piece)old.image.width=0;
     }
     const cv=el('canvas','ljb-portrait');cv.width=260;cv.height=240;cv.setAttribute('aria-label',character.name+' 외형 시험 모습');
     const g=cv.getContext('2d'),f=root.LeafJobLayers.frame(sheet,0),unit=Math.min(215/f.ref,248/f.w,224/f.h);
     const layer=piece??{image};
     root.LeafJobLayers.draw(g,{sheet,k:0,x:130,y:230,unit,layers:{body:layer}});
     target.replaceChildren(cv);
     if(piece)piece.image.width=0;
     status.textContent=styling?'도감 등록 외형만 적용 가능 · 무기는 같은 계열만 가능':'외형 시험 · 실제 장착과 능력치는 바뀌지 않아요.';
    }finally{image.close()}
   }catch(e){if(!signal.aborted&&request===ticket&&alive()){status.textContent='외형 미리보기를 불러오지 못했어요. 실제 장비는 유지됩니다.';if(candidate)target.textContent='미리보기 불가'}}
  }
  if(fitting||styling)drawFit();
  else if(!initial.dataset?.front){
   // Native front images can finish decoding just after opening the character window.
   for(const delay of [250,800,1600])setTimeout(()=>{if(alive()&&state.mode()==='actual')center.replaceChildren(portrait())},delay);
  }
  async function open(slot,trigger){
   if(details.querySelector('.ljb-dialog'))return;
   const label=slots.find(([k])=>k===slot)[1];
   const dialog=el('dialog','ljb-dialog'),toolbar=el('div','ljb-dialog-head'),list=el('div','ljb-options'),msg=el('div','ljb-dialog-msg');
   dialog.setAttribute('aria-label',label+' 선택');msg.setAttribute('role','status');
   if(live&&!fitting&&!styling){
    dialog.classList.add('ljb-compare');
    msg.tabIndex=0;msg.textContent='목록에서 장비를 선택하세요.';
   }
   let closed=false,selected=null;
   const valid=()=>!closed&&dialog.open&&dialog.isConnected&&alive()&&state.mode()===mode&&context().kit===here.kit&&context().armor===here.armor;
   function close(){if(closed)return;closed=true;if(styling){cleanup();if(alive())drawFit()}dialog.close();dialog.remove();if(trigger.isConnected)trigger.focus({preventScroll:true})}
   const exit=btn('닫기',close,'ljb-cancel');toolbar.append(el('strong','',label+(fitting||styling?' 외형 선택':' 장비 선택')),exit);
   const actions=el('div','ljb-actions'),confirm=btn(fitting?'입어보기':'착용',()=>{
    if(!valid()||selected===null)return;
    if(styling){
     if(live.style(here.actor,here.slot,slot,selected.skin)){close();refresh()}
     else msg.textContent='현재 장비와 수집 기록을 다시 확인해 주세요.';
     return;
    }
    if(fitting){if(!state.select(slot,selected.item))return;close();refresh();return}
    // Closing a modal focuses its opener. LeafWindows releases menuOpen at
    // the end of that nested focusin, so validate and equip on this click.
    const ok=selected.first?live.equip(here.actor,here.slot,slot,selected.uid):
     changeNative(slot==='shirt'?'armor':'weapon',selected.value);
    if(ok===false){
     msg.textContent='장비를 변경하지 못했어요. 장비와 착용 조건을 확인해 주세요.';
     msg.scrollTop=0;return;
    }
    if(alive())refresh();
    close();
    // The commit can redraw both inventory and equipment. Restore keyboard
    // focus to the new slot only if nothing else has taken focus.
    root.queueMicrotask?.(()=>{
     if(details.isConnected&&same(owner,context())&&root.document.activeElement===root.document.body&&!details.closest('[hidden]'))
      details.querySelector('.ljb-slot[data-slot="'+slot+'"]')?.focus({preventScroll:true});
    });
   },'ljb-confirm');confirm.disabled=true;
   actions.append(btn('취소',close,'ljb-cancel'),confirm);
   dialog.append(toolbar,list,msg,actions);details.append(dialog);
   dialog.oncancel=e=>{e.preventDefault();close()};dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}};
   dialog.onclick=e=>{if(e.target===dialog)close()};dialog.showModal();
   function add(option,pic,description,checked=false){
    const b=btn('',()=>{if(!valid())return;selected=option;for(const tile of list.querySelectorAll('.ljb-choice'))tile.setAttribute('aria-pressed',String(tile===b));confirm.disabled=!fitting&&(option.first?checked||option.blocked:!owned[slot]&&(slot==='weapon'?option.value===(here.kit??null):option.value===!!here.armor));confirm.textContent=option.blocked?'착용 조건 미충족':confirm.disabled?'현재 장착':option.remove?(fitting?'외형 해제':'해제'):(fitting?'입어보기':'착용');msg.replaceChildren();msg.scrollTop=0;
     if(styling){
      confirm.disabled=checked;confirm.textContent=checked?'적용 중':option.skin?'외형 적용':'원복';
      const preview=el('div','ljb-preview','미리보기 준비 중…');
      msg.replaceChildren(preview,el('small','',description));
      const candidate={...shown},skin=live.get(option.skin)||owned[slot];
      if(skin)candidate[slot]=skin;else delete candidate[slot];
      controller?.abort();drawFit(candidate,preview);return;
     }
     // Project only the selected copy, including a switch to a basic kit.
     const replacing=!fitting&&!option.first&&owned[slot]&&live?.choices(here.actor,slot).find(r=>live.equipped(here.actor,r));
     const row=option.row||replacing;
     if(row&&!checked&&!option.blocked&&live?.comparison){
       const delta=live.comparison(here.actor,row,!!option.remove||!!replacing,option.value)
        .filter(([,value,tone])=>tone==='gain'||tone==='loss');
       if(delta.length){
        const box=el('div','ljb-outcome');
        box.append(el('strong','',option.remove?'해제 시 장비 능력치 변화':'착용 시 장비 능력치 변화'));
        for(const [name,value,tone] of delta){
         const line=el('div','ljb-delta ljb-'+tone);
         line.append(el('span','',name),el('strong','',value.replace(/ · (?:미적용 → 적용|적용 → 미적용)$/,'')));
         box.append(line);
        }
        msg.append(box);
       }
     }
     if(option.detail&&detailPanel)msg.append(detailPanel(option.detail()));
     else if(!fitting&&option.info&&detailPanel)msg.append(detailPanel({...option.info(),title:option.name,detail:description}));
     else{msg.textContent=description;if(!fitting&&option.info&&compare)msg.append(compare(option.info()))}},'ljb-choice');
    b.setAttribute('aria-pressed','false');const text=el('div','ljb-choice-name');text.append(el('strong','',option.name),el('small','',checked?'현재 선택':description));if(pic)b.append(pic);b.append(text);list.append(b);
    if(checked)b.click();
   }
   if(styling){
    const base=actual(slot),current=saved[slot];
    const hint=!base?'먼저 해당 부위 장비를 착용하세요.':slot==='weapon'?'같은 계열로 등록한 무기만 표시해요.':'도감에 등록한 외형만 표시해요.';
    if(current)add({name:'원래 외형으로',skin:null},null,'저장된 외형을 해제합니다.');
    const skins=(here.actor.gear?.collection||[]).map(live.get).filter(it=>live.compatible(here.actor,slot,it,owned));
    for(const it of skins)add({name:it.name,skin:it.id},live.icon(it),'실제 장비 · '+base.name+' / 능력치와 세트 효과 유지',current===it.id);
    if(!msg.textContent)msg.textContent=hint;
   }else if(fitting){
    msg.textContent='외형 목록을 불러오는 중…';
    try{
     const api=await ensureArmor();if(!valid())return;
     const allArmor=[...api.items,...api.exclusive],weapons=root.LeafFirstWeapons.list();
     const rows=choices(allArmor,weapons,here.job,slot);
     add({name:'기본 외형으로',item:null,remove:true},null,'선택한 부위만 초기화',!selection[slot]);
     for(const item of rows)add({name:item.name,item,detail:()=>{const d=plannedDetail(item,state.selection(),allArmor,weapons);if(live)d.source=live.source(here.actor,item);return d}},artIcon(item,api),item.group||'일반',selection[slot]?.id===item.id);
    }catch(e){if(valid())msg.textContent='장비 목록 로드 실패'}
   }else{
    if(live){
     if(owned[slot]){
      const worn=live.choices(here.actor,slot).find(r=>live.equipped(here.actor,r));
      if(worn)add({name:label+' 해제',first:true,uid:null,remove:true,row:worn,detail:()=>live.detail(here.actor,worn)},null,'착용한 장비를 벗습니다.');
     }
     for(const row of live.choices(here.actor,slot)){
      const item=live.piece(row.itemId),d=live.detail(here.actor,row);
      add({first:true,row,uid:row.uid,name:d.title,detail:()=>d,blocked:!live.usable(here.actor,item)},live.icon(item),d.detail,live.equipped(here.actor,row));
     }
     if(slot!=='weapon'&&slot!=='shirt'&&!list.children.length)msg.textContent='보유한 '+label+' 장비가 없어요. 장비 도감에서 획득처를 확인하세요.';
    }
    if(slot==='weapon'){
    if(!here.secondJob&&!owned.weapon)add({name:'무기 해제',value:null,remove:true},null,'맨손',!here.kit);
    // Older saves can have no native weapon even after advancement. Offer
    // just the specialist's kit. Removing a real UID also returns to this kit.
    for(const [id,item] of Object.entries(weaponItems)){
     if(here.secondJob&&(owned.weapon||id!==live?.kitFor?.(here.actor)))continue;
     add({name:item.name,value:id,info:weaponInfo?()=>weaponInfo(item,here.kit===id,id):null},icon(id),nativeDetail?nativeDetail(item):'기존 직업 무기',!owned.weapon&&here.kit===id);
    }
   }else if(slot==='shirt'){
    if(!owned.shirt)add({name:'수련복 해제',value:false,remove:true},null,'기본 복장',!here.armor);
    if(uniform)add({name:uniform,value:true,info:armorInfo?()=>armorInfo(!!here.armor):null},icon('armor-'+here.job),'기존 수련복 · 방어력 +2',!!here.armor);
    }
   }

  }
 }
 return Object.freeze({slots,same,allowed,choices,plannedDetail,armorAPI,artIcon,session,render,reset});
});
