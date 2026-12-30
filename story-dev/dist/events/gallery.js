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
 // These pages are a transcript, not a playable oath. A returning character
 // can read them even if no expedition or firstOath journal existed yet.
 const cities=['mage','archer','fighter'];
 function oathOf(hero){
  const d=window.LeafFirstOath?.memory?.(hero);
  if(d&&d.job===hero?.job&&cities.includes(d.job)&&present(d.title)&&
    Array.isArray(d.pages)&&d.pages.length===4&&d.pages.every(a=>present(a?.place)&&present(a.caption)&&
    Array.isArray(a.lines)&&a.lines.length&&a.lines.every(l=>present(l?.speaker)&&present(l.line))))return d;
 }
 function illustrate(art,job,i,scene){
  // Only the open page references images. CSS crops the same harbor, civic
  // building, mentor's room and 2x2 portrait sheets used in the field.
  const frame=el('div','lpg-frame');
  frame.setAttribute('role','img');frame.setAttribute('aria-label',scene.place+' · '+scene.lines[0].speaker);
  const source=i<2?'story/landings/'+job:'job-rooms/'+job+'-background';
  frame.setAttribute('style','background-image:url("assets/'+source+'.webp");background-position:'+[63,24,23,82][i]+'% center');
  if(i===1){
   const civic=el('div','lpg-civic');
   civic.setAttribute('style','background-position:0 '+[0,50.3,100][cities.indexOf(job)]+'%');
   frame.append(civic);
  }
  const who=window.LeafRoads?.dialogueBust?.(scene.lines[0].speaker);
  if(who){
   const face=el('div','lpg-face');
   face.setAttribute('style','background-image:url("'+who.url+'");background-position:'+who.cell%2*100+'% '+(who.cell>1?100:0)+'%');
   frame.append(face);
  }
  art.setAttribute('data-page',String(i));
  const note=el('div','lpg-note');
  note.append(el('h3','lpg-place',scene.place),el('p','lpg-caption',scene.caption));
  art.replaceChildren(frame,note);
 }
 function detach(book){bound.get(book)?.dispose()}
 function mount(book,hero,slot,owns){
  detach(book);
  const total=()=>items.reduce((n,_,c)=>n+Number(!!record(hero,c)),0);
  const count=window.LeafPassageProps&&window.LastLeaf?.lines?total():0;
  const route=oathOf(hero)?.job;
  if(!count&&!route)return;
  const filter=book.querySelector('.lm-bar select');
  const oath=route&&button('lpg-oath','첫 맹세',()=>{if(valid()&&!view)readOath()});
  const trigger=count?button('lpg-enter','돌아온 물건들　'+count+'/6',()=>{if(valid()&&!view)showList()}):null;
  if(oath)filter.before(oath);
  if(trigger)filter.before(trigger);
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
   leave();
   for(const b of [trigger,oath])if(b){b.remove();b.onclick=null}
   bound.delete(book);
  }};
  bound.set(book,handle);
  // Every callback belongs to a specific opening of a page. Detached buttons
  // or an image finishing after a slot change cannot repopulate a later book.
  function begin(first=false){
   cancel();
   const page=version;
   if(!snapshot){
    snapshot={title:title.textContent,tally:tally.textContent,max:progress.max,value:progress.value,
     progress:progress.getAttribute('aria-label'),exit:exit.getAttribute('aria-label'),scroll:list.scrollTop};
    view=el('div','lpg-pages');
    title.textContent=first?'첫 맹세':'돌아온 물건들';
    progress.setAttribute('aria-label',first?'읽고 있는 장면':'되찾은 물건');
    exit.setAttribute('aria-label',first?'첫 맹세 닫기':'도감 닫기');
    book.classList.add('lpg-active');
    book.append(view);
   }
   if(!first){const n=total();tally.textContent=n+' / 6';progress.max=6;progress.value=n}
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
   reader(live,d.title,labels.slice(0,keys.length),()=>showList(c),(i,art)=>{
    const now=record(hero,c);
    if(now?.d!==d||now.report!==report)return;
    if(!art.children.length)art.append(picture(c,true,live),el('h3','',items[c]));
    return window.LastLeaf.lines(d[keys[i]]);
   });
  }
  function readOath(){
   const d=oathOf(hero);if(d?.job!==route)return;
   const live=begin(true);
   reader(live,d.title,d.pages.map(a=>a.place),()=>{leave();focus(oath)},(i,art)=>{
    const now=oathOf(hero);if(now?.job!==route)return;
    const scene=now.pages[i];
    illustrate(art,route,i,scene);
    tally.textContent=(i+1)+' / '+now.pages.length;
    progress.max=now.pages.length;progress.value=i+1;
    return scene.lines;
   },true);
  }
  function reader(live,name,labels,backTo,rows,first=false){
   const top=el('div','lpg-tools'),body=el('div','lpg-reader'),art=el('div','lpg-art');
   if(first)art.classList.add('lpg-oath-art');
   const back=button('lpg-return',first?'‹ 모험 업적':'‹ 물건 목록',()=>{if(live())backTo()});
   const jump=el('select','lpg-select');jump.setAttribute('aria-label','다시 읽을 장면');
   labels.forEach((label,i)=>jump.append(el('option','',number(i)+' · '+label)));
   top.append(back,el('h3','',name),jump);
   const paper=el('div','lpg-paper'),lines=el('div','lpg-lines'),turn=el('div','lpg-turn');
   lines.tabIndex=0;lines.setAttribute('role','region');
   const page=el('span');page.setAttribute('role','status');
   let i=0;
   const prev=button('','‹ 이전',()=>show(i-1)),next=button('','다음 ›',()=>show(i+1));
   function show(at){
    if(!live()||!Number.isInteger(at)||at<0)return;
    if(at>=labels.length)return backTo();
    const data=rows(at,art);if(!data)return backTo();
    i=at;jump.selectedIndex=i;
    page.textContent=(i+1)+' / '+labels.length;
    lines.setAttribute('aria-label',labels[i]+' 대화');
    lines.replaceChildren();
    for(const row of data){
     const line=el('div',row.npcId==='player'||first&&row.speaker==='모험가'?'lpg-hero':'lpg-guide');
     line.append(el('b','',row.speaker),el('p','',row.line));lines.append(line);
    }
    lines.scrollTop=0;
    prev.disabled=i===0;next.textContent=i===labels.length-1?(first?'업적으로':'목록으로'):'다음 ›';
   }
   jump.onchange=()=>show(jump.selectedIndex);
   turn.append(prev,page,next);paper.append(lines,turn);body.append(art,paper);
   view.append(top,body);
   show(0);focus(jump);
  }
 }
 return Object.freeze({mount,detach});
})();
