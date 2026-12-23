'use strict';
// Both images use object-fit: contain and bottom alignment. Keep the layout
// boxes fixed so changing slots never moves the controls or adds scrollbars.
window.alignSlotFeet = (() => {
 let canvas, board, feet, surface, observer;
 function measureFeet(c) {
  // Read only the central boot area, once per portrait draw, ignoring faint shadows.
  const w=Math.round(c.width*.36), h=Math.round(c.height*.4);
  try {
   const rgba=c.getContext('2d').getImageData((c.width-w)>>1,c.height-h,w,h).data;
   for(let y=h-1;y>=0;y--){
    let solid=0;
    for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>=160&&++solid>=4)return c.height-h+y+1;
   }
  } catch { /* Local-file canvases can restrict pixel reads. */ }
  return 340; // drawCharacterFront foot anchor
 }
 function measureBoard(){
  const sample=document.createElement('canvas');
  sample.width=1;sample.height=256;
  try {
   const ctx=sample.getContext('2d');
   ctx.drawImage(board,Math.floor(board.naturalWidth/2),0,1,board.naturalHeight,0,0,1,256);
   const rgba=ctx.getImageData(0,0,1,256).data;
   let top=0,bottom=255;
   while(top<bottom&&rgba[top*4+3]<170)top++;
   while(bottom>top&&rgba[bottom*4+3]<170)bottom--;
   if(bottom>top)return (top+(bottom+1-top)*.32)/256;
  } catch { /* Fall back to the top face of the unpadded pedestal. */ }
  return .32;
 }
 function place(){
  if(canvas.hidden||!board.naturalWidth||!canvas.offsetHeight)return;
  canvas.style.removeProperty('--slot-foot-offset');
  const c=canvas.getBoundingClientRect(), b=board.getBoundingClientRect();
  if(!c.height||!b.height)return;
  surface??=measureBoard();
  const boardHeight=Math.min(b.height,b.width*board.naturalHeight/board.naturalWidth);
  const floor=b.bottom-boardHeight*(1-surface);
  const scale=Math.min(c.width/canvas.width,c.height/canvas.height);
  const baseline=c.bottom-(canvas.height-feet)*scale;
  canvas.style.setProperty('--slot-foot-offset',((floor-baseline)*canvas.offsetHeight/c.height)+'px');
 }
 return c=>{
  if(canvas!==c){
   board=c.parentElement.querySelector('.slot-pedestal');
   if(!board)return;
   canvas=c;
   board.addEventListener('load',()=>{surface=undefined;place()});
   observer=new ResizeObserver(place);
   for(const el of [canvas,board,c.parentElement])observer.observe(el);
   window.addEventListener('resize',place);
  }
  feet=measureFeet(c);
  place();
 };
})();

// Slot buttons are rebuilt on return to the title. Never publish a late frame.
window.LeafSlotPreview=(()=>{
 let active;
 function cancel(){
  active?.abort();
  active=null;
 }
 async function show(canvas,save,native,visible){
  cancel();
  const owner=active=new AbortController(),signal=owner.signal;
  const current=()=>!signal.aborted&&visible();
  const g=canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  if(!save.p.job&&(save.p.gear||save.p.story?.id)&&window.LeafFieldPreview?.slotPortrait){
   try{
    const frame=await window.LeafFieldPreview.slotPortrait(save,signal);
    if(!current())return;
    if(frame){
     const {surface,x,y,height}=frame,unit=124*1.8/.85/height;
     g.save();
     try{
      g.imageSmoothingEnabled=true;
      g.imageSmoothingQuality='high';
      g.drawImage(surface,180-x*unit,340-y*unit,surface.width*unit,surface.height*unit);
     }finally{g.restore()}
     window.alignSlotFeet(canvas);
     return;
    }
   }catch(error){
    if(!current())return;
    console.warn('저장된 장비 그림을 불러오지 못했어요.',error);
   }
  }
  // Existing class-specific fronts and pre-story slots retain their native renderer.
  if(!current())return;
  const art=native(save);
  await Promise.allSettled(art.map(image=>image.decode()));
  if(current())native(save);
 }
 return {show,cancel};
})();
