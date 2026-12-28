'use strict';
// Shared by the prologue and the F8 inspector. No player or combat state.
window.PrologueInspector=(()=>{
 const {hat,cloak,ramps,campRamps,huntRamps,trimPiece,drawStoryFrame}=window.PrologueParts;
 const labels=[0,4,8,16,17,32,64];
 const key={4:4,8:1,16:3,17:3,32:2,64:1};
 const colors={4:[109,216,163],8:[101,161,245],16:[255,191,73],17:[252,125,180],32:[190,152,255],64:[252,244,140]};
 const poses=window.PrologueFrames;
 function surface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
 }
 function runs(frame,visit){
  const bytes=atob(frame.mask);
  for(let i=0;i<bytes.length;i+=4){
   const n=bytes.charCodeAt(i)|bytes.charCodeAt(i+1)<<8|bytes.charCodeAt(i+2)<<16|bytes.charCodeAt(i+3)<<24;
   const tag=labels[n>>>27];
   if(tag===17&&frame.hidden)continue;
   visit(tag,n&511,(n>>>9)&511,(n>>>18)&511);
  }
 }
 // Local details are clipped to visible material. No paint on an obscured hand.
 function hardware(ctx,f,paths,wild){
  for(const [tag,clip] of paths){
   ctx.save();ctx.clip(clip);
   if(tag===4)trimPiece(ctx,4,...f.shoulder,f.shoulderRad,2,wild&4);
   if(tag===8)for(const knee of f.knees)trimPiece(ctx,8,...knee,0,1.6,wild&8);
   if(tag===16){
    trimPiece(ctx,16,...f.gripZone,0,1.65,wild&16);
    if(!f.hidden)trimPiece(ctx,16,...f.freeHandZone,0,1.65,wild&16);
   }
   if(tag===32)for(const boot of f.bootTops)trimPiece(ctx,32,...boot,1.65,wild&32);
   ctx.restore()
  }
 }
 function tint(ctx,f,mask,inspect){
  if(!(mask&124))return;
  const img=ctx.getImageData(0,0,400,400),p=img.data;
  const high=mask&(mask>>7),wild=mask&(mask>>14),paths=new Map();
  runs(f,(tag,x,y,len)=>{
   const bit=tag===17?16:tag;
   if(!(mask&bit))return;
   const premium=(wild|high)&bit;
   const palette=premium?(wild&bit?huntRamps:campRamps)[tag===64?5:key[tag]]:ramps[key[tag]];
   if(!inspect&&premium&&bit!==64){
    if(!paths.has(bit))paths.set(bit,new Path2D());
    paths.get(bit).rect(x,y,len,1);
   }
   for(let i=(400*y+x)*4,last=i+4*len;i<last;i+=4){
    const tone=tag===4?(p[i]-34)*1.87:tag===8?(p[i]-42)*2.26:tag===32?(p[i]-47)*1.41:
     tag===64?(p[i]-112)*1.8:(p[i+1]-50)*1.45;
    const rgb=inspect?colors[tag]:palette[Math.max(0,Math.min(255,tone|0))];
    p[i]=rgb[0];p[i+1]=rgb[1];p[i+2]=rgb[2];
   }
  });
  ctx.putImageData(img,0,0);
  if(paths.size)hardware(ctx,f,paths,wild);
 }
 // Use the pose's brow for the hair mask and both halves of the brim.
 function crown(g,f,mask){
  const rest=Math.min(1,Math.max(0,(f.brow[1]-274)/50));
  const sprout=!!(mask&32768),leather=!!(mask&256);
  g.translate(...f.brow);g.rotate(f.hatRad);
  g.translate(-11, -8*rest-(sprout?8:leather?11:4));
  g.scale(1.54,1.54*(1-.24*rest));
 }
 function brim(g,f,back,mask){
  g.save();crown(g,f,mask);
  hat(g,{hx:0,hy:0,u:1,m:'idle',k:0},back,mask&256,mask&32768);g.restore();
 }
 function mantle(g,f,mask){
  const [x,y]=f.cape, k=f.k;
  // Ease the trailing fabric beneath the torso during the turn. The supplied
  // shoulder changes sides at wake 9; it is not a trajectory for the hem.
  const turn=f.motionId==='sleep'?0:f.motionId==='wake'?Math.max(0,Math.min(1,(k-3)/11)):1;
  const rise=f.motionId==='palm'&&k>=6;
  const width=1.05+.47*turn;
  const dx=111*(1-turn)-(rise?55:71)*turn;
  // Shorten the crystal scallops as the cape rests on the floor during wake.
  const dy=Math.min(149,359-y-(mask&1048576?14:9)*(1-turn));
  const angle=Math.atan2(dy,dx)-1.86;
  g.save();g.translate(x,y);g.rotate(angle);
  g.scale(width,Math.hypot(dx,dy)/80);
  cloak(g,{ax:0,ay:0,u:1,m:'idle',k:0,phase:0},mask&8192,mask&1048576);g.restore();
 }
 function renderer(sheet){
  if(sheet.naturalWidth!==9600||sheet.naturalHeight!==800)throw Error('모션 시트 규격을 확인해 주세요.');
  const body=surface(400,400),b=body.getContext('2d',{willReadFrequently:true});
  return (target,frame,mask,dir=1,inspect=false)=>{
   b.clearRect(0,0,400,400);
   b.drawImage(sheet,frame.sx,frame.sy,400,400,0,0,400,400);
   tint(b,frame,mask,inspect);
   if(mask&2){
    b.save();crown(b,frame,mask);
    b.beginPath();b.moveTo(-64,-75);b.lineTo(58,-75);b.lineTo(58,2);
    b.quadraticCurveTo(0,-19,-64,2);b.closePath();b.clip();
    b.clearRect(-64,-75,122,78);
    b.restore();
   }
   const g=target.getContext('2d');
   g.clearRect(0,0,560,520);
   // The packed cell was extracted above. k=0 now addresses the one-cell scratch canvas.
   return drawStoryFrame(g,{image:body,k:0,x:280,y:472,dir,mask,motionId:frame.motionId,
    weaponVisible:false,guard:null,bladeRad:null,bladeLength:null,
    drawBack(ctx,plan){
     if(plan.mask&64)mantle(ctx,frame,mask);
     if(plan.mask&2)brim(ctx,frame,true,mask);
    },
    drawOutfit(ctx,plan){if(plan.mask&2)brim(ctx,frame,false,mask)}
   });
  };
 }
 return Object.freeze({renderer,poses,runs});
})();
