'use strict';
// Both catalogue entrances share the same field notes and lifetime kill counter.
// The only state kept here is the page of the open book, never a character field.
window.LeafMonsterCodex=(()=>{
 const thresholds=[0,100,300,500,1000];
 const names=['실루엣','희미한 윤곽','옅은 빛깔','선명한 모습','원화 완성'];
 const jobs={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'};
 const format=new Intl.NumberFormat('ko-KR').format;
 const pages=new WeakMap();
 function progress(value){
  const kills=Number.isSafeInteger(value)&&value>0?value:0;
  let tier=0;
  while(kills>=thresholds[tier+1])tier++;
  const next=thresholds[tier+1]??null,base=thresholds[tier];
  return {kills,tier,label:names[tier],next,left:next===null?0:next-kills,
   fraction:next===null?1:(kills-base)/(next-base)};
 }
 function imageFrame(row,sheet,tick){
  const {w,h,cols,start,n,boss}=sheet,f=start+tick%n;
  const x=cols?w*(f%cols):boss?672:112*row.species,y=cols?h*Math.floor(f/cols):boss?0:72;
  // Some early atlases reserve room for a leap. Remove empty gutters from
  // the idle cells so the tiny otter is as legible as the other creatures.
  if(row.key==='opening'&&!boss){
   if(row.species<3)return [x+4,y+24,116,104];
   return row.species===3?[x+26,y+33,76,54]:[x+26,y+9,76,78];
  }
  return [x,y,w,h];
 }
 const el=(tag,cls,text)=>{
  const e=document.createElement(tag);e.className=cls;
  if(text!=null)e.textContent=text;
  return e;
 };
 const span=(cls,text)=>el('span',cls,text);
 function select(label,options,initial){
  const input=el('select','mc-choice');
  input.setAttribute('aria-label',label);
  for(const [id,text]of Object.entries(options)){
   const o=el('option','',text);o.value=id;input.append(o);
  }
  input.value=initial;return input;
 }
 const level=row=>{
  const levels=row.sources.map(s=>s.level),lo=Math.min(...levels),hi=Math.max(...levels);
  return 'Lv.'+lo+(lo===hi?'':'~'+hi);
 };
 const zone=r=>r.key==='opening'?'모험가':jobs[r.job]||'원정 공통';
 const kind=r=>r.kind==='boss'?'보스':'일반';
 const number=e=>'No. '+String(e.no).padStart(3,'0');
 function matches(r,job){
  return job==='all'||r.key==='opening'||job!=='opening'&&(r.key==='finale'||r.job===job);
 }
 // Identical source cells for the thumbnail and detail. Only a selected
 // creature animates. Empty canvases outside the scroll window stay unloaded.
 function renderImage(canvas,row,active,animate){
  const sheet=LeafRoads.portraitSheet(row),img=new Image();
  const frame=()=>active()&&canvas.isConnected;
  img.decoding='async';
  img.onload=()=>{
   if(!frame())return;
   const g=canvas.getContext('2d');if(!g)return;
   const motion=animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
   let last=-1;
   function draw(t){
    if(!frame())return;
    const tick=Math.floor(t*sheet.fps/1000);
    if(tick!==last){
     last=tick;
     const [x,y,w,h]=imageFrame(row,sheet,tick);
     const scale=Math.min(canvas.width/w,canvas.height/h);
     const width=Math.round(w*scale),height=Math.round(h*scale);
     const dx=Math.round((canvas.width-width)/2),dy=Math.round((canvas.height-height)/2);
     g.imageSmoothingEnabled=false;
     g.clearRect(0,0,canvas.width,canvas.height);
     g.drawImage(img,x,y,w,h,dx,dy,width,height);
    }
    if(motion&&sheet.n>1)requestAnimationFrame(draw);
   }
   draw(0);
  };
  img.onerror=()=>{if(frame())canvas.replaceWith(span('mc-missing','그림을 읽지 못했어요.'))};
  img.src=sheet.src;
 }
 function picture(entry,large){
  const {row,stage}=entry;
  const image=span('mc-art');
  image.dataset.tier=stage.tier;
  image.dataset.land=row.kind==='boss'?'dusk':row.key==='finale'?'lake':row.job||'forest';
  const canvas=el('canvas','mc-sprite');
  canvas.width=large?320:152;canvas.height=large?280:133;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',row.name+' · '+stage.label);
  image.append(span('mc-hills'),span('mc-floor'),canvas,span('mc-no',number(entry)),span('mc-level',level(row)));
  return image;
 }
 function bar(stage){
  const track=span('mc-track'),fill=span('mc-fill');
  fill.style.width=(100*stage.fraction)+'%';track.append(fill);
  track.setAttribute('aria-hidden','true');
  return track;
 }
 function fillCard(button,entry){
  const {row,stage,seen}=entry;
  const name=el('strong','mc-name',row.name);
  const count=span('mc-count',format(stage.kills)+'마리');
  const next=span('mc-next',stage.left?'다음까지 '+format(stage.left)+'마리':'완성');
  const tier=span('mc-rank',entry.command?(entry.leader.count?'대장 기록 ✓':'대장 미기록'):stage.label);
  const line=span('mc-state');
  line.append(count,next);
  button.dataset.id=row.id;button.dataset.tier=stage.tier;
  button.dataset.kind=row.kind;
  button.title=row.name+' · '+(seen?'발견':'미발견')+' · '+stage.label+(entry.command?' · '+entry.leader.name+' '+entry.leader.count+'마리':'');
  button.setAttribute('aria-label',button.title+' · 처치 '+format(stage.kills)+'마리'+
   (stage.left?' · 다음 단계까지 '+stage.left+'마리':''));
  button.replaceChildren(picture(entry,false),name,tier,line,bar(stage));
 }
 function profile(side,hero,entry,active){
  const {row,stage,seen}=entry;
  const photo=picture(entry,true),name=el('h3','mc-title',row.name);
  const note=LeafRoads.fieldDetails(hero,row);
  const tags=span('mc-tags',zone(row)+' · '+kind(row)+' · '+(seen?'발견 완료':'미발견'));
  const record=el('div','mc-record'),milestones=el('div','mc-marks');
  const heading=el('div','mc-heading');
  heading.append(el('strong','',stage.label+' · '+(stage.tier+1)+'/5'),span('','누적 처치 '+format(stage.kills)+'마리'));
  thresholds.forEach((n,i)=>{
   const mark=span('mc-mark',format(n));
   if(i===stage.tier)mark.setAttribute('aria-current','step');
   mark.dataset.earned=i<=stage.tier;milestones.append(mark);
  });
  const goal=el('p','mc-goal',stage.left?'다음 단계까지 '+format(stage.left)+'마리 · '+format(stage.next)+'마리 달성 시 '+names[stage.tier+1]:'1,000마리 달성 · 원래 모습이 모두 드러났어요.');
  record.append(heading,milestones,bar(stage),goal);
  const details=el('div','mc-details');
  function section(label,text){
   details.append(el('h4','',label),el('p','',text));
  }
  if(entry.leader){
   const l=entry.leader;
   section('무리 대장 · '+l.name+'  '+format(l.count)+'마리',l.tactic+' '+(l.note||l.hint));
  }
  details.append(el('p','mc-notes',note.notes));
  section('서식지',row.sources.map(s=>s.name+' Lv.'+s.level).join(' · '));
  section('발견한 전리품',note.found.join(', ')||'아직 기록된 전리품이 없어요.');
  details.append(el('h4','','획득 가능 아이템'));
  if(!note.items.length)details.append(el('p','',row.key==='finale'?'2차 전직 후 직업별 장비 목록이 표시돼요.':'등록된 장비·재료 드롭 없음'));
  for(const line of note.guide)details.append(el('p','mc-rates',line));
  const items=el('ul','mc-items');
  for(const item of note.items)items.append(el('li','',item));
  details.append(items);
  side.replaceChildren(photo,name,tags,record,details);side.scrollTop=0;
  renderImage(photo.querySelector('canvas'),row,active,true);
 }
 function mount(root,hero,live,view){
  const settings=view&&pages.get(view)||{job:jobs[hero.job]?hero.job:'opening',kind:'all',status:'all',query:'',id:'',scroll:0};
  if(view)pages.set(view,settings);
  const book=el('div','mc-book'),tools=el('div','mc-tools'),summary=el('div','mc-summary');
  const job=select('직업',{all:'모든 직업',opening:'모험가',...jobs},settings.job);
  const type=select('몬스터 종류',{all:'모든 종류',field:'일반',boss:'보스',leader:'무리 대장'},settings.kind);
  const status=select('발견 상태',{all:'전체',seen:'발견',unknown:'미발견',done:'원화 완성'},settings.status);
  const search=el('input','mc-query');search.type='search';search.placeholder='몬스터 / 서식지 검색';
  search.setAttribute('aria-label','몬스터 검색');search.value=settings.query;
  const layout=el('div','mc-layout'),grid=el('div','mc-grid'),side=el('section','mc-profile');
  grid.setAttribute('aria-label','몬스터 카드 목록');grid.setAttribute('role','group');
  side.setAttribute('aria-label','몬스터 상세 정보');side.tabIndex=0;
  tools.append(job,type,status,search);layout.append(grid,side);
  book.append(tools,summary,layout);root.replaceChildren(book);
  const rows=[...LeafRoads.monsterBook()].sort((a,b)=>a.sources[0].level-b.sources[0].level);
  let selected,pressed,timer,disposed=false;
  const active=()=>!disposed&&root.contains(book)&&live();
  const observer=window.IntersectionObserver&&new IntersectionObserver(records=>{
   for(const rec of records){
    if(!rec.isIntersecting||!active()||!grid.contains(rec.target))continue;
    observer.unobserve(rec.target);
    renderImage(rec.target,rows[Number(rec.target.dataset.index)],active,false);
   }
  },{root:grid,rootMargin:'90px'});
  const entries=rows.map((row,index)=>{
   const note=LeafRoads.knowledge(hero,row.id);
   return {row,no:index+1,stage:progress(note.kills),seen:note.seen,leader:window.LeafFinale?.leaderNote?.(hero,row)};
  });
  function choose(entry,button){
   if(!active())return;
   pressed?.setAttribute('aria-pressed','false');
   selected=entry;pressed=button;settings.id=entry?.row.id||'';
   if(!entry){side.replaceChildren();return}
   button.setAttribute('aria-pressed','true');
   profile(side,hero,entry,()=>active()&&selected===entry);
  }
  function render(){
   const command=settings.kind==='leader';
   const base=entries.filter(({row:r,leader})=>matches(r,settings.job)&&(command?leader:settings.kind==='all'||settings.kind===r.kind));
   const seen=base.filter(e=>e.seen).length,complete=base.filter(e=>!e.stage.left).length;
   summary.replaceChildren(span('','발견 '+seen+' / '+base.length+'종　·　원화 완성 '+complete+'종'),
    span('','누적 처치 '+format(base.reduce((n,e)=>n+e.stage.kills,0))+'마리'));
   if(command)summary.replaceChildren(span('','무리 대장 기록 '+base.filter(e=>e.leader.count).length+' / '+base.length+'종'),
    span('','처치 수와 원화 단계는 일반 몬스터와 공유해요.'));
   const q=settings.query.trim().toLowerCase();
   const listed=base.filter(({row,seen,stage,leader})=>
    (settings.status==='all'||(settings.status==='done'?!stage.left:seen===(settings.status==='seen')))&&
    (!q||[row.name,leader?.name||'',...row.sources.map(v=>v.name)].some(t=>t.toLowerCase().includes(q))));
   if(command)listed.sort((a,b)=>Number(!!a.leader.count)-Number(!!b.leader.count)||a.no-b.no);
   else listed.sort((a,b)=>b.stage.kills-a.stage.kills||Number(b.seen)-Number(a.seen));
   observer?.disconnect();grid.replaceChildren();
   if(!listed.length){
    choose(null,null);grid.append(el('p','mc-empty','조건에 맞는 몬스터가 없어요.'));return;
   }
   const focus=listed.find(e=>e.row.id===settings.id)||listed[0];
   for(const e of listed){
    const b=el('button','mc-card');b.type='button';b.setAttribute('aria-pressed','false');
    e.command=command;b.onclick=()=>choose(e,b);fillCard(b,e);grid.append(b);
    const canvas=b.querySelector('canvas');canvas.dataset.index=e.no-1;
    if(observer)observer.observe(canvas);else renderImage(canvas,e.row,active,false);
    if(e===focus)choose(e,b);
   }
   grid.scrollTop=settings.scroll;
  }
  function filter(){
   if(!active())return;
   Object.assign(settings,{job:job.value,kind:type.value,status:status.value,query:search.value,id:'',scroll:0});
   render();
  }
  grid.onscroll=()=>{if(active())settings.scroll=grid.scrollTop};
  job.onchange=type.onchange=status.onchange=search.oninput=filter;
  function dispose(){disposed=true;observer?.disconnect();clearInterval(timer)}
  render();
  // The floating field guide does not pause the world. Refresh only when
  // discovery or a count has actually changed; keep focus and both scrolls.
  timer=setInterval(()=>{
   if(!active()||!book.isConnected){dispose();return}
   let changed=false;
   for(const e of entries){
    const note=LeafRoads.knowledge(hero,e.row.id);
    if(note.kills!==e.stage.kills||note.seen!==e.seen){
     changed=true;e.stage=progress(note.kills);e.seen=note.seen;e.leader=window.LeafFinale?.leaderNote?.(hero,e.row);
    }
   }
   if(changed){
    const y=side.scrollTop,id=grid.contains(document.activeElement)&&document.activeElement.dataset.id;
    const old=selected;render();
    if(old===selected)side.scrollTop=y;
    if(id)Array.from(grid.children).find(b=>b.dataset.id===id)?.focus({preventScroll:true});
   }
  },900);
  return dispose;
 }
 return Object.freeze({progress,imageFrame,mount});
})();
