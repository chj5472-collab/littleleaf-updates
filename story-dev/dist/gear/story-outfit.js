'use strict';
// Development renderer. The event owns its clock and the one decoded hero sheet.
window.LeafStoryOutfit=(()=>{
 const {lookFor,slots,hatImage,campImage,huntImage,release}=window.PrologueParts;
 const headwear=mask=>mask&32768?huntImage('gear/hunt.webp'):mask&256?campImage('gear/camp-atlas.webp'):hatImage('gear/village.webp');
 const {renderer,poses}=window.PrologueInspector;
 const active=(map,state)=>map?.yard&&state?.id==='dream'&&state.prologue==='wake';
 const grove=map=>map?.storyId==='flowers';
 const nap=cue=>cue?.id==='sleep'||cue?.id==='wake'||cue?.id==='rise';
 // Starter shop gear, farm sprout cap and hill trousers. Never grant equipment.
 function groveMask(player){
  const mask=maskOf(player);
  const hunt=(mask>>14)&127,camp=(mask>>7)&127;
  const allowed=hunt&10;
  return ((mask&127)&~(camp|hunt))|allowed|(allowed<<14);
 }
 function drawBlade(g,frame,unit){
  const atlas=hatImage('gear/village.webp');
  if(!atlas.complete||!atlas.naturalWidth)return;
  g.save();
  try{
   const held=frame.motionId==='palm'&&frame.k>=8;
   if(held){
    const [x,y]=frame.gripZone;
    g.translate((x-200)*unit,(y-380)*unit);g.rotate(-1.77);
   }else{
    g.translate(-24,3);g.rotate(.84);
   }
   g.scale(.18,.18);g.translate(-119,-43);
   if(held){g.beginPath();g.rect(0,62,170,108);g.clip()}
   g.beginPath();
   for(const [x,y] of [[27,160],[39,119],[80,76],[69,68],[78,58],[93,60],[119,26],[129,16],[144,19],[152,32],[148,43],[116,74],[125,87],[119,101],[106,95],[74,132]])g.lineTo(x,y);
   g.closePath();g.clip();g.drawImage(atlas,55,745,170,170,0,0,170,170);
  }finally{g.restore()}
 }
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
  let forest=false,sheet=null,sex=null,cache=null,idle=null;
  function cancel(){
   if(idle!=null)window.cancelIdleCallback?.(idle);
   idle=null;
  }
  function clear(){
   cancel();forest=false;cache=null;sheet=null;sex=null;release();
  }
  function images(map,value,state){
   clear();
   const list=art.images(map,value,state);
   forest=grove(map);
   if(!forest&&!active(map,state))return list;
   sex=gender(value);sheet=list[forest?1:0];
   // The grove also uses the village atlas for the resting dagger.
   const mask=selected();
   const assets=new Set(list);
   if(mask&2)assets.add(headwear(mask));
   if(forest&&(mask&1))assets.add(hatImage('gear/village.webp'));
   return [...assets];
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
   const inGrove=grove(map);
   if(inGrove&&(p.story?.actorCue!=='alarm'||!nap(cue)))return art.player(g,p,value,map,cue);
   if(!inGrove&&!active(map,p.story)){
    if(sheet||cache)clear();
    return art.player(g,p,value,map,cue);
   }
   if(!sheet||forest!==inGrove||sex!==gender(value))images(map,value,p.story);
   // Do not fall through to the dagger-bearing field sprite while loading.
   if(!sheet?.complete||sheet.naturalWidth!==9600||sheet.naturalHeight!==800)return true;
   let mask=inGrove?groveMask(p):selected();
   if(mask&2){
    const hat=headwear(mask);
    if(!hat.complete||!hat.naturalWidth)mask&=~2;
   }
   if(!(mask&(inGrove?127:126))){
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
    if(inGrove&&(mask&1))drawBlade(g,frames[i],unit);
   }finally{g.restore()}
   return true;
  }
  return Object.freeze({images,player});
 }
 return Object.freeze({maskOf,connect});
})();
