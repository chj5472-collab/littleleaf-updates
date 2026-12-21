'use strict';
// Display only. The story controller owns the journal, spring, visits and timing of story calls.
window.LeafChapterUI=(()=>{
 const items=new Map([
  ['mushroom_cap',['버섯방울의 빨간 갓이다. 안쪽에는 가느다란 주름이 촘촘하게 나 있다.','windhaven:13']],
  ['corrupted_mushroom_cap',['검은 기운에 잠식된 버섯갓이다. 갈라진 틈 사이로 보랏빛 연기가 피어오른다.','windhaven:14']],
  ['crystal_fragment',['수정방울이 남긴 푸른 조각이다. 빛을 받으면 작은 별처럼 반짝인다.','windhaven:17']],
  ['corrupted_leaf',['햇살잎 마을의 잿더미에서 발견한 잎새다. 꿈에서 본 잎과 모양이 같다.','ash']],
  ['corrupted_leaf_core',['타락한 수정방울이 남긴 검은 잎새다. 중심에서 검붉은 빛이 맥박처럼 뛰고 있다.','windhaven:20']]
 ]);
 const icon=id=>items.has(id)?'gear/quest/'+id+'.webp':null;
 const el=(tag,cls,text)=>{
  const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n;
 };
 function image(src){
  const n=el('img','');n.alt='';n.src=src;return n;
 }
 const selected=new WeakMap();
 function tab(root){
  const tabs=root.querySelector('.skill-tabs');if(!tabs)return;
  const active=inventoryTab==='퀘스트';
  const b=el('button','skill-tab'+(active?' active':''),'퀘스트');
  b.type='button';b.id='ll-quest-tab';b.setAttribute('aria-pressed',String(active));
  b.onclick=()=>{
   if(!b.isConnected||menuOpen!=='inventory')return;
   inventoryTab='퀘스트';refreshInventory();$('ll-quest-tab')?.focus({preventScroll:true});
  };
  tabs.append(b);
 }
 function bag(list){
  const player=p,slot=activeCharacterSlot;
  const records=LeafQuestItems.snapshot().filter(r=>r.count>0&&items.has(r.id));
  const box=el('div','lq-bag'),rows=el('div','lq-rows'),detail=el('section','lq-detail');
  detail.setAttribute('aria-live','polite');
  const heading=el('div','lq-heading','퀘스트 아이템');heading.append(el('small','',records.length+'종'));
  rows.append(heading);box.append(rows,detail);list.replaceChildren(box);
  if(!records.length){
   rows.append(el('p','','보유한 퀘스트 아이템이 없어요.'));
   detail.append(image('gear/quest/chapter_sprout.webp'),el('p','','모험 중에 얻은 퀘스트 아이템이 여기에 표시돼요.'));
   box.classList.add('lq-empty');return;
  }
  const titles=new Map(LeafWindhaven.list().map(q=>[q.id,q.title]));
  titles.set('ash',Story.stages.find(q=>q.id==='ash')?.title||'검게 물든 잎새');
  function draw(row){
   selected.set(player,row.id);
   for(const b of rows.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.id===row.id));
   const [description,quest]=items.get(row.id);
   const hero=el('div','lq-hero'),info=el('div','');
   info.append(el('b','','퀘스트 전용'),el('strong','',row.name),el('span','','보유 수량　'+row.count+'개'));
   hero.append(image(icon(row.id)),info);
   const link=el('div','lq-link','관련 퀘스트');
   link.append(el('strong','','◆　'+titles.get(quest)));
   detail.replaceChildren(hero,el('p','',description),link,el('div','lq-lock','판매 · 버리기 · 강화 · 장착 불가'));
  }
  for(const row of records){
   const b=el('button','lq-item');b.type='button';b.dataset.id=row.id;
   b.append(image(icon(row.id)),el('span','',row.name),el('b','','× '+row.count));
   b.onclick=()=>{
    if(b.isConnected&&p===player&&activeCharacterSlot===slot&&menuOpen==='inventory'&&inventoryTab==='퀘스트')draw(row);
   };
   rows.append(b);
  }
  draw(records.find(r=>r.id===selected.get(player))||records[0]);
 }
 // Registration has its own timing. Other messages keep the engine toast and expiry.
 const texts={
  activate:()=>['생명의 샘 활성화','부활 지점 등록 · HP/MP 회복'],
  heal:name=>['생명의 샘 · '+name,'HP와 MP를 모두 회복했어요.'],
  return:name=>[name+' 귀환','생명의 샘에 도착했어요.'],
  revive:name=>[name+'에서 부활','생명의 샘에서 HP와 MP를 모두 회복했어요.']
 };
 function decorate(node,kind,name,registered=false){
  const [title,body]=texts[kind](name);
  if(kind==='activate'){
   const crest=el('div','lq-crest'),line=el('div','lq-wings');
   const wing=el('i','');
   wing.setAttribute('aria-hidden','true');
   wing.innerHTML='<svg viewBox="0 0 30 18" shape-rendering="crispEdges"><path fill="#482809" d="M0 0h9v1h6v2h5v2h4v3h3v4h3v4h-5v-1h-3v3H11v-2H7v-2H4v-3H2V7H0Z"/><path fill="#dc7714" d="M2 2h7v1h6v2h5v2h3v2h2v4h3v1h-4v-1h-5v2h2v1h-9v-2H8v-2H6V9H4V6H2Z"/><path fill="#ffc22b" d="M3 2h6v1h6v2h5v2h3v2h1v3h-3v-2h-4V8h-5V6H8v2h4v2h4v2h-5v-2H7V8H5V6H3Zm7 11h7v2h-5Z"/><path fill="#fff397" d="M4 2h5v1h5v2H8V4H4Zm12 3h3v2h-3ZM6 8h3v1H6Z"/></svg>';
   line.append(wing,el('strong','',title),wing.cloneNode(true));
   crest.append(line,el('span','',body));
   for(let i=0;i<6;i++)crest.append(el('i','lq-glint'));
   node.replaceChildren(crest);return;
  }
  const toast=el('div','lq-toast'),copy=el('div','');
  toast.innerHTML='<svg width="52" height="58" viewBox="0 0 48 58" fill="none" aria-hidden="true"><path d="M24 3Q53 38 24 43Q-5 38 24 3Z" fill="#53cda7" stroke="#ffde85" stroke-width="2"/><path d="M23 17Q12 31 20 34" stroke="#fff9cc" stroke-width="3"/><path d="M12 39Q-9 47 24 52Q57 47 36 39M16 44Q24 48 32 44" stroke="#ffde85" stroke-width="2"/></svg>';
  copy.append(el('strong','',title),el('span','',registered?name+'에 부활 지점을 등록했어요. '+body:body));
  toast.append(copy);node.replaceChildren(toast);
 }
 let clearCrest;
 function activation(){
  clearCrest?.();
  const owner=p,map=MAPS[p.map],slot=activeCharacterSlot;
  const node=el('div','lq-registration');
  node.setAttribute('role','status');
  const valid=()=>started&&!window.leafLoading&&owner===p&&slot===activeCharacterSlot&&map===MAPS[p.map];
  let end;
  const show=setTimeout(()=>{
   if(!valid())return clear();
   $('game').append(node);
   decorate(node,'activate');
   end=setTimeout(clear,2400);
  },800);
  const watch=setInterval(()=>{if(!valid())clear()},100);
  function clear(){
   clearTimeout(show);clearTimeout(end);clearInterval(watch);node.remove();
   if(clearCrest===clear)clearCrest=null;
  }
  clearCrest=clear;
 }
 const lastSpring=new WeakMap();
 window.addEventListener('leaf:spring',({detail:s})=>{
  const kind=s?.state;
  if(kind==='revive'||kind==='heal'||kind==='return'||kind==='dry')clearCrest?.();
  if(!Object.hasOwn(texts,kind)){
   if(p?.story)lastSpring.set(p,p.story.springs?.last);
   return;
  }
  const owner=p,map=MAPS[p.map],name=map.name,box=$('toast');
  if(!box||map.spring?.id!==s.id)return;
  if(kind==='activate'){lastSpring.set(owner,s.id);return}
  const expected={heal:'체력과 마나를 회복했어요.',
   return:name+' 귀환',revive:'생명의 샘에서 부활했어요.'};
  const registered=kind==='heal'&&lastSpring.has(owner)&&lastSpring.get(owner)!==s.id;
  if(kind==='heal')lastSpring.set(owner,s.id);
  queueMicrotask(()=>{
   if(owner===p&&map===MAPS[p.map]&&box.textContent===expected[kind])decorate(box,kind,name,registered);
  });
 });
 const first={title:'잿더미 속에서 피어난 잎새',ending:'그리고 작은 잎새는\n세상을 향해 첫걸음을 내디뎠다.'};
 let running=null;
 function stop(reason='cancelled'){running?.finish(reason)}
 function play(mode,label,text,ms,preview=false){
  stop('replaced');
  const layer=el(preview?'dialog':'div','lq-show lq-'+mode),owner=p,slot=activeCharacterSlot,map=p.map;
  layer.setAttribute('role','status');layer.setAttribute('aria-live','polite');
  const scene=el('section','lq-scene'),ornament=t=>el('div','lq-gold',t);
  const sprout=image('gear/quest/chapter_sprout.webp');
  if(mode==='region'){
   const line=ornament();line.append(sprout);
   scene.append(line,el('strong','',label),el('p','',text));
  }else if(mode==='notice'){
   decorate(scene,label,text);
  }else{
   for(let i=0;i<80;i++){
    const dot=el('i','lq-spark');dot.style.left=50+49*Math.sin(i*314.1335)+'%';dot.style.top=50+49*Math.cos(i*78.7321)+'%';
    dot.style.animationDelay=-(i%29)*.2+'s';layer.append(dot);
   }
   scene.append(sprout,ornament(label),el('strong','',text),ornament('✦'));
  }
  layer.append(scene);document.body.append(layer);
  return new Promise(resolve=>{
   const finish=reason=>{
    if(running?.layer!==layer)return;
    running=null;clearTimeout(timer);clearInterval(watch);
    if(preview&&layer.open)layer.close();
    layer.remove();resolve(reason);
   };
   running={layer,finish,preview};
   const timer=setTimeout(()=>finish('complete'),mode==='notice'&&label==='activate'?3200:ms);
   const watch=setInterval(()=>{
    if(!started||owner!==p||slot!==activeCharacterSlot||p.map!==map||preview&&!$('lab-box')?.open)finish('cancelled');
   },120);
   if(preview){
    layer.oncancel=e=>{e.preventDefault();finish('cancelled')};
    layer.onclick=()=>finish('cancelled');layer.showModal();
   }
  });
 }
 function region(title='바람결 마을',subtitle='산들바람이 머무르는 평화로운 마을'){
  return play('region',title,subtitle,5000);
 }
 function chapter({number=1,title=first.title,ending=first.ending,end=false}={}){
  return play(end?'end':'start','제'+number+'장'+(end?' 완료':''),end?ending:title,end?7000:5000);
 }
 function lab(){
  const status=$('lab-status');if(!status||$('lq-lab'))return;
  const row=el('section','');row.id='lq-lab';row.append(el('strong','','1장 UI'));
  for(const [name,mode,label,text] of [
   ['지역 진입','region','바람결 마을','산들바람이 머무르는 평화로운 마을'],
   ['챕터 시작','start','제1장',first.title],['챕터 완료','end','제1장 완료',first.ending],
   ...['activate','heal','return','revive'].map((kind,i)=>[['샘 활성화','회복','귀환','부활'][i],'notice',kind,'바람결 마을'])
  ]){
   const b=el('button','',name);b.type='button';
   b.onclick=()=>{if(!running&&$('lab-box').open)play(mode,label,text,mode==='end'?7000:5000,true)};
   row.append(b);
  }
  status.after(row);
 }
 if($('lab-status'))lab();else if(document.readyState!=='complete')window.addEventListener('load',lab,{once:true});
 if(menuOpen==='inventory')refreshInventory();
 return Object.freeze({tab,bag,icon,region,chapter,stop,activation});
})();
