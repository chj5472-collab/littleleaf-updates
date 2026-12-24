'use strict';
// Display only. The story controller owns the journal, spring, visits and timing of story calls.
window.LeafChapterUI=(()=>{
 const items=new Map([
  ['ash_shadow',['잿빛 관문에 남은 어둠이 맺힌 조각. 가람이 낡은 망토의 올을 엮을 때 쓴다.','side:shadow-cloak']],
  ['barley_flour',['풍차 언덕에서 되찾은 밀가루. 자루 한쪽에 작은 이빨 자국이 남았다.','harvest:6']],
  ['hoist_cog',['옛 권양기의 맞물림 톱니. 기름때 사이로 황동빛이 보인다.','harvest:16']],
  ['milly_clover',['길고 유연한 줄기에 노란 리본을 묶은 클로버. 팔찌의 끈으로 쓴다.','side:milly-bracelet']],
  ['milly_fluff',['노란 리본으로 묶은 부드러운 솜털. 클로버 줄기에 감으면 손목이 간지럽다.','side:milly-bracelet']],
  ['mushroom_cap',['버섯방울의 빨간 갓이다. 안쪽에는 가느다란 주름이 촘촘하게 나 있다.','windhaven:13']],
  ['corrupted_mushroom_cap',['검은 기운에 잠식된 버섯갓이다. 갈라진 틈 사이로 보랏빛 연기가 피어오른다.','windhaven:14']],
  ['crystal_fragment',['수정방울이 남긴 푸른 조각이다. 빛을 받으면 작은 별처럼 반짝인다.','windhaven:17']],
  ['corrupted_leaf',['햇살잎 마을의 잿더미에서 발견한 잎새다. 꿈에서 본 잎과 모양이 같다.','ash']],
  ['corrupted_leaf_core',['타락한 수정방울이 남긴 검은 잎새다. 중심에서 검붉은 빛이 맥박처럼 뛰고 있다.','windhaven:20']]
 ]);
 for(const d of window.LeafErrands?.defs||[])items.set(d.itemId,[d.detail,d.id]);
 const tickets=new Set();
 for(const path of Object.values(window.LeafWindhaven?.paths||{})){
  tickets.add(path.ticket);
  items.set(path.ticket,['레온이 건넨 '+path.town+'행 배표. 바람결 마을 동쪽 성소 옆 바람잎 항구에서 레온을 만나자.',LeafWindhaven.trialId]);
 }
 const passArt='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" shape-rendering="crispEdges"><g transform="rotate(-12 24 24)"><path fill="#ffe5a0" stroke="#714125" stroke-width="2" d="M3 11H45V21H42V27H45V37H3V27H6V21H3Z"/><path fill="#16615d" d="M8 15H31V33H8Z"/><path fill="#fff3ce" d="M18 16V26H11ZM20 17V26H28ZM10 27H29L25 31H14Z"/><path stroke="#ad6337" stroke-dasharray="3 2" stroke-width="2" d="M35 13V36"/></g></svg>');
 const icon=id=>window.LeafHarvestErrands?.art(id)?.toDataURL()??window.LeafHarvest?.art(id)?.toDataURL()??(tickets.has(id)?passArt:items.has(id)?'gear/quest/'+id+'.webp':null);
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
  for(const d of window.LeafErrands?.defs||[])titles.set(d.id,d.title);
  for(const q of window.LeafHarvestErrands?.quests()||[])titles.set(q.id,q.title);
  for(const q of window.LeafHarvest?.log()||[])titles.set(q.id,q.title);
  if(window.LeafMilly)titles.set(LeafMilly.id,LeafMilly.title);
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
 const texts={
  activate:()=>['생명의 샘 활성화','부활 지점 등록 · HP/MP 회복'],
  heal:(name,registered)=>['회복 완료',registered?'부활 지점 변경 · HP/MP 회복':'HP와 MP를 모두 회복했어요.'],
  return:name=>[name+' 귀환','생명의 샘에 도착했어요.'],
  revive:name=>['생명의 샘에서 부활',name+' · HP/MP 회복']
 };
 function decorate(node,kind,name,registered=false){
  const [title,body]=texts[kind](name,registered);
  const wind=kind==='return';
  const crest=el('div',wind?'lq-crest lq-wind':'lq-crest'),line=el('div','lq-wings');
  const wing=el('i',''),heading=el('strong','',title);
  wing.setAttribute('aria-hidden','true');
  if(wind){
   const leaf='<path d="M1 12L3 5 7 3 16 0 14 8 9 13 3 13 0 16Z" fill="#83d62a" stroke="#103a15" stroke-width="1.5"/><path d="M3 10L5 6 14 2 9 7Z" fill="#f7ff97"/><path d="M2 13L13 4M7 9V5M8 8H13" fill="none" stroke="#387c0a"/>';
   wing.innerHTML=`<svg viewBox="0 0 74 45" overflow="visible">
    <g fill="none" stroke-linecap="round">
     <path d="M1 25Q18 8 43 24T78 29" stroke="#9bff91" stroke-width="3"/>
     <path d="M6 19Q19 5 45 20T79 25M16 26Q28 20 46 31T75 35" stroke="#f4ffdb" stroke-width="1.2"/>
    </g>
    <g class="lq-breeze"><g transform="translate(31 -5)">${leaf}</g>
     <g transform="translate(24 32) rotate(73 8 8) scale(.78)">${leaf}</g></g>
    <g fill="#fff577"><circle cx="14" cy="7" r="2"/><circle cx="54" cy="41" r="2"/><circle cx="55" cy="10" r="1.6"/></g>
   </svg>`;
   heading.dataset.title=title;
  }else{
   wing.innerHTML='<svg viewBox="0 0 30 18" shape-rendering="crispEdges"><path fill="#482809" d="M0 0h9v1h6v2h5v2h4v3h3v4h3v4h-5v-1h-3v3H11v-2H7v-2H4v-3H2V7H0Z"/><path fill="#dc7714" d="M2 2h7v1h6v2h5v2h3v2h2v4h3v1h-4v-1h-5v2h2v1h-9v-2H8v-2H6V9H4V6H2Z"/><path fill="#ffc22b" d="M3 2h6v1h6v2h5v2h3v2h1v3h-3v-2h-4V8h-5V6H8v2h4v2h4v2h-5v-2H7V8H5V6H3Zm7 11h7v2h-5Z"/><path fill="#fff397" d="M4 2h5v1h5v2H8V4H4Zm12 3h3v2h-3ZM6 8h3v1H6Z"/></svg>';
  }
  line.append(wing,heading,wing.cloneNode(true));
  crest.append(line,el('span','',body));
  for(let i=0;i<6;i++)crest.append(el('i','lq-glint'));
  node.replaceChildren(crest);
 }
 // Queue only new registrations, with the same anchor as the spring crest.
 const books=[];
 let bookNode,bookTimer;
 function bookTick(){
  bookTimer=null;
  const next=books[0];
  if(!next)return;
  const valid=started&&next.owner===p&&next.slot===activeCharacterSlot;
  const blocked=!valid||clearCrest||running||window.leafLoading||document.hidden||
   document.querySelector('dialog.ll-shop[open],dialog.lfw[open],dialog[open].lf-confirm');
  if(blocked){
   bookNode?.remove();bookNode=null;
   if(!valid)books.shift();
  }else if(!bookNode){
   const node=el('div','lq-registration'),scroll=el('div','lq-scroll'),copy=el('div','lq-copy');
   node.setAttribute('role','status');
   copy.append(el('small','','장비 도감 등록'),el('strong','',next.name));
   const seal=el('i','lq-seal');seal.setAttribute('aria-hidden','true');
   seal.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="#ffb572"><path d="M11 20v-6C5 14 3 10 3 6c6 0 9 3 9 7C12 7 15 4 22 4c0 6-3 10-9 10v6Z"/></svg>';
   scroll.append(next.art,copy,seal);node.append(scroll);$('game').append(node);
   bookNode=node;next.until=performance.now()+3000;
   if(!next.chimed){next.chimed=true;try{window.LeafGearFeedback?.play('codex')}catch{}}
  }else if(performance.now()>=next.until){
   bookNode.remove();bookNode=null;books.shift();
  }
  if(books.length)bookTimer=setTimeout(bookTick,100);
 }
 function registration(name,art){
  books.push({owner:p,slot:activeCharacterSlot,name,art});
  if(!bookTimer)bookTimer=setTimeout(bookTick,0);
 }
 let clearCrest;
 function springNotice(kind,registered=false){
  clearCrest?.();
  const owner=p,map=MAPS[p.map],slot=activeCharacterSlot;
  const node=el('div','lq-registration');
  node.setAttribute('role','status');
  const valid=()=>started&&owner===p&&slot===activeCharacterSlot&&map===MAPS[p.map];
  let end;
  let show=setTimeout(function display(){
   if(!valid())return clear();
   if(window.leafLoading){show=setTimeout(display,100);return}
   $('game').append(node);
   decorate(node,kind,map.name,registered);
   end=setTimeout(clear,2400);
  },800);
  const watch=setInterval(()=>{if(!valid()||end&&window.leafLoading)clear()},100);
  function clear(){
   clearTimeout(show);clearTimeout(end);clearInterval(watch);node.remove();
   if(clearCrest===clear)clearCrest=null;
  }
  clearCrest=clear;
 }
 const activation=()=>springNotice('activate');
 window.addEventListener('leaf:spring',({detail:s})=>{
  if(s?.state==='dry'||s?.state==='return')clearCrest?.();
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
   const timer=setTimeout(()=>finish('complete'),mode==='notice'&&label!=='return'?3200:ms);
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
 return Object.freeze({tab,bag,icon,region,chapter,stop,activation,springNotice,registration});
})();
