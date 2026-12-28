'use strict';
// Keep the tracker and combat slots in the same logical coordinates as the character.
// The skills window borrows quickRack. Only fade it while it belongs to the field.
window.LeafQuestOverlap=(()=>{
 const board=document.getElementById('questPanel'),world=document.getElementById('world');
 const stack=document.getElementById('quickStack'),rack=document.getElementById('quickRack');
 for(const node of document.querySelectorAll('[data-leaf-overlap]'))node.removeAttribute('data-leaf-overlap');
 if(!world)return;
 const panels=[];
 if(board)panels.push({node:board});
 if(stack&&rack)panels.push({node:rack});
 let expires=0;
 const invalidate=()=>{expires=0};
 if(window.ResizeObserver){
  const observer=new ResizeObserver(invalidate);
  for(const {node} of panels)observer.observe(node);
  observer.observe(world);
 }
 window.addEventListener('resize',invalidate);
 board?.addEventListener('toggle',invalidate);
 function measure(){
  const r=world.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H);
  const x=r.left+(r.width-W*scale)/2,y=r.top+(r.height-H*scale)/2;
  for(const panel of panels){
   const b=panel.show&&panel.node.getBoundingClientRect();
   panel.box=scale&&b&&b.width&&b.height?
    {left:(b.left-x)/scale,right:(b.right-x)/scale,top:(b.top-y)/scale,bottom:(b.bottom-y)/scale}:null;
  }
 }
 function fade(panel,on){
  if(on===panel.dim)return;
  panel.dim=on;
  if(on)panel.node.setAttribute('data-leaf-overlap','player');
  else panel.node.removeAttribute('data-leaf-overlap');
 }
 return function update(x,y,scale){
  let visible=false;
  const windows=window.LeafWindows;
  const editing=windows&&(windows.has('skills')||windows.has('settings')||windows.has('inventory')||windows.has('character'));
  for(const panel of panels){
   const n=panel.node,show=!n.hidden&&!menuOpen&&!window.leafLoading&&
    (n!==rack||!editing&&!stack.hidden&&stack.contains(rack));
   if(show!==panel.show){panel.show=show;invalidate()}
   if(show)visible=true;else fade(panel,false);
  }
  if(!visible)return;
  const now=performance.now();
  // Handle position-only shifts without forcing layout every frame.
  if(now>=expires){measure();expires=now+250}
  for(const panel of panels){
   if(!panel.show)continue;
   const {box,dim}=panel,pad=dim?10:3;
   fade(panel,!!box&&x+47*scale+pad>box.left&&x-47*scale-pad<box.right&&
        y+pad>box.top&&y-132*scale-pad<box.bottom);
  }
 };
})();
