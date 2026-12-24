'use strict';
// Foot-anchored art only. Placement, visibility and dialogue belong to the caller.
window.LeafGateCast=(()=>{
 const ids=Object.freeze(['barley_howard','barley_bruno','barley_emil','barley_marta',
  'barley_lucy','barley_theo','barley_betty','barley_rosie','edda','ren','ren_injured','lin','mol','otto','pio','gara']);
 const labels=new Map([['성문대장 에다','edda'],['마부 렌','ren'],['신호수 린','lin'],
  ['수리공 몰','mol'],['기관사 오토','otto'],['칼데온의 오토','otto'],['종이장이 피오','pio'],['퇴역병 가람','gara']]);
 const pool=new Map();
 function image(id){
  if(!ids.includes(id))return;
  if(!pool.has(id)){
   const sheet=new Image();
   sheet.decoding='async';sheet.src='assets/story/gate-cast/'+id+'.webp';
   pool.set(id,sheet);
  }
  return pool.get(id);
 }
 // t in seconds. A cutscene may supply positive cumulative movement in world pixels.
 function frame(id,t,action='idle',distance){
  const index=ids.indexOf(id);
  if(action==='walk'){
   const pace=id==='ren_injured'?7:id==='gara'?8:10;
   const length=index===4||index===5?58:id==='ren_injured'?64:88;
   return 6+(Math.floor(Number.isFinite(distance)?Math.abs(distance)*8/length:t*pace)&7);
  }
  const base=action==='front'?0:3;
  const cycle=t+index*.791;
  if(cycle%(3.4+index%4*.31)<.13)return base+2;
  return base+Number(Math.sin(cycle*(2.35+index%5*.11))>.16);
 }
 function draw(g,id,x,y,t,dir=1,action='idle',distance){
  const sheet=image(id);
  if(!sheet?.naturalWidth)return false;
  const n=frame(id,t,action,distance);
  g.save();g.imageSmoothingEnabled=false;
  g.translate(Math.round(x),Math.round(y));if(dir<0)g.scale(-1,1);
  g.drawImage(sheet,n%7*128,Math.floor(n/7)*152,128,152,-64,-144,128,152);
  g.restore();return true;
 }
 return Object.freeze({ids,image,frame,draw,byName:name=>labels.get(name)});
})();
