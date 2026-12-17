'use strict';
// Development renderer. The event owns its clock and the one decoded hero sheet.
window.LeafStoryOutfit=(()=>{
 const {lookFor,slots,hatImage,campImage,huntImage,release}=window.PrologueParts;
 const headwear=mask=>mask&32768?huntImage('gear/hunt.webp'):mask&256?campImage('gear/camp-atlas.webp'):hatImage('gear/village.webp');
 const {renderer,poses}=window.PrologueInspector;
 const active=(map,state)=>map?.yard&&state?.id==='dream'&&state.prologue==='wake';
 const gender=sex=>sex==='female'?'female':'male';
 const index={sleep:0,wake:12,palm:36};
 // An existing character ledger always wins. Do not create, repair or equip anything.
 function maskOf(player,preview=0){
  if(player.job)return 0;
  const gear=player.gear;
  if(gear==null)return preview&0x1fffff;
  if(gear.version!==1||!Array.isArray(gear.inventory)||!gear.equipped)return 0;
  let mask=0;
  for(let i=0;i<slots.length;i++){
   const {id}=slots[i],uid=gear.equipped[id];
   if(typeof uid!=='string'||!uid.trim())continue;
   const row=gear.inventory.find(item=>item?.uid===uid&&!item.pending);
   mask|=lookFor(i,row?.itemId);
  }
  return mask;
 }
 function connect(art,selected){
  let sheet=null,sex=null,cache=null,idle=null;
  function cancel(){
   if(idle!=null)window.cancelIdleCallback?.(idle);
   idle=null;
  }
  function clear(){
   cancel();cache=null;sheet=null;sex=null;release();
  }
  function images(map,value,state){
   clear();
   const list=art.images(map,value,state);
   if(!active(map,state))return list;
   sex=gender(value);sheet=list[0];
   // Only the equipped hat needs a texture. The mantle uses local cloth coordinates.
   const mask=selected();
   return mask&2?[...list,headwear(mask)]:list;
  }
  function build(img,frames,mask){
   const paint=renderer(img),buffers=[0,1].map(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=560;canvas.height=520;
    return {canvas,frame:null};
   });
   function compose(slot,frame){
    paint(slot.canvas,frame,mask);
    slot.frame=frame;
   }
   function get(i){
    const f=frames[i];
    if(buffers[0].frame===f)return buffers[0].canvas;
    cancel();
    if(buffers[1].frame===f)buffers.reverse();
    else compose(buffers[0],f);
    // At most one following cell, never a second hero sheet or 48 full canvases.
    if(frames[i+1]&&window.requestIdleCallback){
     idle=window.requestIdleCallback(()=>{
      idle=null;
      if(cache?.get===get&&buffers[0].frame===f)compose(buffers[1],frames[i+1]);
     });
    }
    return buffers[0].canvas;
   }
   return {mask,get};
  }
  function player(g,p,value,map,cue){
   if(!active(map,p.story)){
    if(sheet||cache)clear();
    return art.player(g,p,value,map,cue);
   }
   if(!sheet||sex!==gender(value))images(map,value,p.story);
   // Do not fall through to the dagger-bearing field sprite while loading.
   if(!sheet?.complete||sheet.naturalWidth!==9600||sheet.naturalHeight!==800)return true;
   let mask=selected();
   if(mask&2){
    const hat=headwear(mask);
    if(!hat.complete||!hat.naturalWidth)mask&=~2;
   }
   if(!(mask&126)){
    cancel();cache=null;
    return art.player(g,p,value,map,cue);
   }
   const [id,k]=art.pose(cue),i=index[id]+k,frames=poses[sex];
   if(frames[i]?.motionId!==id||frames[i]?.k!==k)return art.player(g,p,value,map,cue);
   if(cache?.mask!==mask){cancel();cache=build(sheet,frames,mask)}
   const canvas=cache.get(i),unit=124*.85/(sex==='female'?334:338);
   g.save();
   try{
    g.translate(p.x,p.y);g.scale(p.dir<0?-1:1,1);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(canvas,-280*unit,-472*unit,560*unit,520*unit);
   }finally{g.restore()}
   return true;
  }
  return Object.freeze({images,player});
 }
 return Object.freeze({maskOf,connect});
})();
