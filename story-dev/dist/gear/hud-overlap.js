'use strict';
// The character is in logical canvas coordinates. Cache the tracker's border
// box in the same space, including the margins around a contained canvas.
window.LeafQuestOverlap=(()=>{
 const board=document.getElementById('questPanel'),world=document.getElementById('world');
 for(const node of document.querySelectorAll('[data-leaf-overlap]'))node.removeAttribute('data-leaf-overlap');
 if(!board||!world)return;
 let box,expires=0,dim=false;
 const invalidate=()=>{expires=0};
 if(window.ResizeObserver){
  const observer=new ResizeObserver(invalidate);
  observer.observe(board);observer.observe(world);
 }
 window.addEventListener('resize',invalidate);
 board.addEventListener('toggle',invalidate);
 function measure(){
  const r=world.getBoundingClientRect(),b=board.getBoundingClientRect();
  const scale=Math.min(r.width/W,r.height/H);
  if(!scale||!b.width||!b.height)return null;
  const x=r.left+(r.width-W*scale)/2,y=r.top+(r.height-H*scale)/2;
  return {left:(b.left-x)/scale,right:(b.right-x)/scale,top:(b.top-y)/scale,bottom:(b.bottom-y)/scale};
 }
 function fade(on){
  if(on===dim)return;
  dim=on;
  if(on)board.setAttribute('data-leaf-overlap','player');
  else board.removeAttribute('data-leaf-overlap');
 }
 return function update(x,y,scale){
  if(board.hidden||menuOpen||window.leafLoading){
   invalidate();fade(false);return;
  }
  const now=performance.now();
  // Recheck position-only shifts (such as the shop prompt) without forcing layout every frame.
  if(now>=expires){box=measure();expires=now+250}
  if(!box){fade(false);return}
  const pad=dim?10:3;
  fade(x+47*scale+pad>box.left&&x-47*scale-pad<box.right&&
       y+pad>box.top&&y-132*scale-pad<box.bottom);
 };
})();
