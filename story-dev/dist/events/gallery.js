'use strict';
// Read-only pages inside the existing achievement book. Replaying here never
// starts a story event, takes control of the character, or claims rewards.
window.LeafPassageGallery=(()=>{
 const bound=new WeakMap();
 const items=['빈 찬합','물약 그림 쪽지','작은 돌멩이','던컨의 단검','별꽃 옆 새순','잿빛 손자국'];
 const scenes=['brief','room1','room2','room3','before','after'];
 const present=value=>typeof value==='string'&&!!value.trim();
 function record(hero,c){
  const books=hero?.story?.journal?.finale?.books;
  const page=Array.isArray(books)?books[c]:null,r=page?.passage;
  // Match the actual final checkpoint, not merely a high story level. Check
  // before touching art, titles or dialogue, including for older save slots.
  if(r?.v!==1||r.status!=='done'||r.room!==3||r.wave!==3||r.seen!==true)return;
  const d=window.LeafPassageStory?.chapters?.[c];
  if(!d||!present(d.title)||!present(d.caption)||!Array.isArray(d.rooms)||
     d.rooms.length!==3||!d.rooms.every(present)||!scenes.every(k=>present(d[k])))return;
  return {d,report:page.step===6&&present(d.report)};
 }
 const el=(tag,name='',label='')=>{
  const a=document.createElement(tag);a.className=name;if(label)a.textContent=label;return a;
 };
 const button=(name,label,fn)=>{
  const b=el('button',name,label);b.type='button';b.onclick=fn;return b;
 };
 const focus=b=>b.focus({preventScroll:true});
 const number=c=>String(c+1).padStart(2,'0');
 function detach(book){bound.get(book)?.dispose()}
 function mount(book,hero,slot,owns){
  detach(book);
  if(!window.LeafPassageProps||!window.LastLeaf?.lines)return;
  const total=()=>items.reduce((n,_,c)=>n+Number(!!record(hero,c)),0);
  const count=total();if(!count)return;
  const trigger=button('lpg-enter','돌아온 물건들　'+count+'/6',()=>{if(valid())showList()});
  book.querySelector('.lm-bar select').before(trigger);
  const title=book.querySelector('header h2'),tally=book.querySelector('header strong');
  const progress=book.querySelector('header progress'),exit=book.querySelector('header button');
  const list=book.querySelector('section');
  let view,snapshot,disposeImages=[],version=0;
  const valid=()=>bound.get(book)===handle&&book.open&&hero.hp>0&&owns(hero,slot);
  const cancel=()=>{
   version++;
   for(const off of disposeImages)off();
   disposeImages=[];
  };
  function leave(){
   cancel();
   if(!snapshot)return;
   view.remove();view=null;
   book.classList.remove('lpg-active');
   title.textContent=snapshot.title;tally.textContent=snapshot.tally;
   progress.max=snapshot.max;progress.value=snapshot.value;
   progress.setAttribute('aria-label',snapshot.progress);
   exit.setAttribute('aria-label',snapshot.exit);
   list.scrollTop=snapshot.scroll;
   snapshot=null;
  }
  const handle={dispose(){
   leave();trigger.remove();trigger.onclick=null;bound.delete(book);
  }};
  bound.set(book,handle);
  // Every callback belongs to a specific opening of a page. Detached buttons
  // or an image finishing after a slot change cannot repopulate a later book.
  function begin(){
   cancel();
   const page=version;
   if(!snapshot){
    snapshot={title:title.textContent,tally:tally.textContent,max:progress.max,value:progress.value,
     progress:progress.getAttribute('aria-label'),exit:exit.getAttribute('aria-label'),scroll:list.scrollTop};
    view=el('div','lpg-pages');
    title.textContent='돌아온 물건들';
    progress.setAttribute('aria-label','되찾은 물건');
    exit.setAttribute('aria-label','도감 닫기');
    book.classList.add('lpg-active');
    book.append(view);
   }
   const n=total();tally.textContent=n+' / 6';progress.max=6;progress.value=n;
   view.replaceChildren();
   return ()=>page===version&&valid();
  }
  function picture(c,large,live){
   const canvas=el('canvas','lpg-picture');
   canvas.width=large?816:128;canvas.height=large?510:128;
   canvas.setAttribute('role','img');canvas.setAttribute('aria-label',items[c]);
   const g=canvas.getContext('2d');
   if(!g)return canvas;
   const source=window.LeafPassageStory,props=window.LeafPassageProps;
   const images=large?source.images(c):props.images(c);
   const draw=()=>{
    if(!live()||!record(hero,c))return;
    g.clearRect(0,0,canvas.width,canvas.height);
    if(large){
     // A tighter crop of the original reveal, including the written caption.
     g.save();g.translate(-232,-74);source.paint(g,c,.84);g.restore();
    }else props.draw(g,c,64,64,124,.5);
   };
   for(const img of images)if(!img.complete&&img.addEventListener){
    img.addEventListener('load',draw,{once:true});
    disposeImages.push(()=>img.removeEventListener('load',draw));
   }
   draw();return canvas;
  }
  function showList(returnTo){
   const live=begin();
   const top=el('div','lpg-tools'),shelf=el('div','lpg-shelf');
   const back=button('lpg-return','‹ 모험 업적',()=>{if(live()){leave();focus(trigger)}});
   top.append(back,el('span','','물건을 고르면 그날 나눈 대화를 다시 읽을 수 있어요.'));
   view.append(top,shelf);
   let target;
   items.forEach((name,c)=>{
    const entry=record(hero,c);
    if(!entry){
     const blank=el('div','lpg-locked');
     blank.append(el('small','',number(c)),el('b','','?'),el('span','','아직 찾지 못했어요'));
     shelf.append(blank);return;
    }
    const pick=button('lpg-pick','',()=>{
     if(live()&&record(hero,c))read(c);
    });
    pick.append(el('small','',number(c)),picture(c,false,live),el('b','',name),el('span','',entry.d.title));
    shelf.append(pick);
    if(c===returnTo||!target)target=pick;
   });
   focus(target||back);
   if(returnTo!=null)target?.scrollIntoView?.({block:'nearest'});
  }
  function read(c){
   const entry=record(hero,c);if(!entry)return;
   const live=begin(),{d,report}=entry;
   const keys=report?[...scenes,'report']:scenes;
   const labels=['길을 떠나며',...d.rooms,'다시 만난 물건','그날의 기억','마을에 돌아와서'];
   const top=el('div','lpg-tools'),body=el('div','lpg-reader'),art=el('div','lpg-art');
   const back=button('lpg-return','‹ 물건 목록',()=>{if(live())showList(c)});
   const jump=el('select','lpg-select');jump.setAttribute('aria-label','다시 읽을 장면');
   keys.forEach((_,i)=>jump.append(el('option','',number(i)+' · '+labels[i])));
   top.append(back,el('h3','',d.title),jump);
   art.append(picture(c,true,live),el('h3','',items[c]));
   const paper=el('div','lpg-paper'),lines=el('div','lpg-lines'),turn=el('div','lpg-turn');
   lines.tabIndex=0;lines.setAttribute('role','region');
   const page=el('span');page.setAttribute('role','status');
   let i=0;
   const prev=button('','‹ 이전',()=>show(i-1)),next=button('','다음 ›',()=>show(i+1));
   function show(at){
    if(!live()||at<0)return;
    const now=record(hero,c);
    if(now?.d!==d||now.report!==report){showList(c);return}
    if(at>=keys.length){showList(c);return}
    i=at;jump.selectedIndex=i;
    page.textContent=(i+1)+' / '+keys.length;
    lines.setAttribute('aria-label',labels[i]+' 대화');
    lines.replaceChildren();
    for(const row of window.LastLeaf.lines(d[keys[i]])){
     const line=el('div',row.npcId==='player'?'lpg-hero':'lpg-guide');
     line.append(el('b','',row.speaker),el('p','',row.line));lines.append(line);
    }
    lines.scrollTop=0;
    prev.disabled=i===0;next.textContent=i===keys.length-1?'목록으로':'다음 ›';
   }
   jump.onchange=()=>show(jump.selectedIndex);
   turn.append(prev,page,next);paper.append(lines,turn);body.append(art,paper);
   view.append(top,body);
   show(0);focus(jump);
  }
 }
 return Object.freeze({mount,detach});
})();
