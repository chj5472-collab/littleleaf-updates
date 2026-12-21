'use strict';
// Art layer only. The atlas owns discovery, navigation, button semantics and fog.
// Observe its visible pins, never the save or a second copy of the route graph.
(()=>{
 if(typeof document==='undefined'||typeof MutationObserver!=='function')return;
 const dialog=document.getElementById?.('leaf-atlas');
 const chart=dialog?.querySelector('.la-map'),card=dialog?.querySelector('.la-art');
 if(!chart||!card)return;
 const root='assets/story/world-atlas/';
 const ids=['homeYard','home','village','farm','hill','flowers','fire','ruins','wind','training','mushroom','camp','trial','crystal','cave','windhaven','leafHarbor'];
 const ascent=['mistVale','mapleDusk','whisperWood','darkSanctum'];
 const cache=new Map();
 function ready(name,show){
  if(!cache.has(name)){
   const picture=new Image();
   cache.set(name,picture);
   picture.src=root+name+'.webp';
  }
  const picture=cache.get(name);
  if(picture.naturalWidth)show(picture.src);
  else if(!picture.complete)picture.addEventListener('load',()=>show(picture.src),{once:true});
 }
 function terrain(){
  const fog=chart.querySelector('svg > rect[mask="url(#la-fog)"]');
  if(!fog)return;
  ready('sunleaf',url=>{
   if(!chart.contains(fog))return;
   const plate=document.createElementNS('http://www.w3.org/2000/svg','image');
   plate.setAttribute('width','800');
   plate.setAttribute('height','460');
   plate.setAttribute('preserveAspectRatio','none');
   plate.setAttribute('href',url);
   // Only retire the placeholder between defs and fog after loading the art.
   const svg=fog.parentNode;
   for(const node of [...svg.children]){
    if(node===fog)break;
    if(node.localName!=='defs')node.remove();
   }
   svg.insertBefore(plate,fog);
  });
 }
 let selected;
 function landscape(){
  const id=chart.querySelector('.la-pin[aria-pressed="true"]')?.dataset.landmark;
  if(id===selected)return;
  selected=id;
  card.style.removeProperty('--leaf-landscape');
  card.classList.remove('leaf-landscape');
  if(id)ready('views/'+id,url=>{
   if(selected!==id)return;
   card.style.setProperty('--leaf-landscape','url("'+url+'")');
   card.classList.add('leaf-landscape');
  });
 }
 function illustrate(){
  if(dialog.querySelector('.la-title')?.textContent!=='햇살잎 일대')return;
  // The short town caption is shared. The accessible name carries the actual
  // village/fire/ruins state. Resolve it against the registered maps at paint.
  const places=new Map(MAPS.filter(m=>ids.includes(m?.storyId)||ascent.includes(m?.storyId)).map(m=>[m.name,m.storyId]));
  const pins=[];
  for(const pin of chart.querySelectorAll('.la-pin')){
   const name=(pin.getAttribute('aria-label')||'').split(' · ')[0];
   const id=places.get(name);
   if(!id)continue;
   pin.dataset.landmark=id;
   const tile=ascent.indexOf(id);
   if(tile!==-1){
    // Use the dedicated preview above and keep the field background as fallback.
    ready('ascent-pins',url=>{
     if(!chart.contains(pin))return;
     const icon=pin.querySelector('svg');
     if(!icon)return;
     icon.style.backgroundImage='url("'+url+'")';
     icon.style.backgroundSize='200% 200%';
     icon.style.backgroundPosition=(tile%2)*100+'% '+Math.floor(tile/2)*100+'%';
     icon.classList.add('leaf-landmark');
    });
    continue;
   }
   if(id==='windhaven'||id==='leafHarbor'){
    ready(id,url=>{
     if(!chart.contains(pin))return;
     const icon=pin.querySelector('svg');
     if(!icon)return;
     icon.style.backgroundImage='url("'+url+'")';
     icon.style.backgroundPosition='center';icon.style.backgroundSize='100% 100%';
     icon.classList.add('leaf-landmark');
    });
   }
   pins.push(pin);
  }
  terrain();
  if(!pins.length)return;
  ready('landmarks',url=>{
   for(const pin of pins){
    if(!chart.contains(pin))continue;
    if(['windhaven','leafHarbor'].includes(pin.dataset.landmark))continue;
    const i=ids.indexOf(pin.dataset.landmark);
    const symbol=pin.querySelector('svg');
    if(!symbol)continue;
    symbol.style.backgroundImage='url("'+url+'")';
    symbol.style.backgroundPosition=(i%5)*25+'% '+Math.floor(i/5)*50+'%';
    symbol.classList.add('leaf-landmark');
   }
  });
 }
 // One pass per chart replacement. Hover/focus only load the selected view.
 new MutationObserver(records=>{
  if(records.some(r=>r.target===chart&&r.type==='childList'))illustrate();
  landscape();
 }).observe(chart,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
})();
