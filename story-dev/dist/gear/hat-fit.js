'use strict';
// Local coordinates: the origin is the brow, +Y points toward the chin.
// The learned width belongs to the band, not to the feather, brim or horns.
((root,create)=>{
 const api=create();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LeafHatFit=api;
})(globalThis,()=>{
 const cache=new WeakMap(),catalog=new Map();
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
 const finite=Number.isFinite;
 const pair=v=>Array.isArray(v)&&v.length===2&&v.every(finite);
 function pose(x,y,width,angle,sex,front=false){
  if(![x,y,width,angle].every(finite)||width<=0)throw RangeError('invalid head pose');
  return {x,y,width,angle,sex,front};
 }
 function apply(g,p){
  g.translate(p.x,p.y);g.rotate(p.angle);g.scale(p.width/56,p.width/56);
 }
 function starter(g,o,tilt){
  const {hx,hy,u,sex,m}=o;
  const width=(sex==='female'?56.5:56)*u;
  apply(g,pose(hx,hy-(m==='hit'?4:0)*u,width,tilt,sex));
 }
 // Hair near the forehead only. Ignore ponytails, effects and distant weapon pixels.
 function measure(cell,s){
  const {rig:r,mask,W,H,l,t}=cell,[x,y]=r.brow,ref=s.ref;
  const co=Math.cos(r.hatRad),si=Math.sin(r.hatRad),rows=new Map();
  for(let j=Math.max(0,Math.floor(y-t-ref*.34));j<Math.min(H,y-t+ref*.25);j+=2){
   for(let i=Math.max(0,Math.floor(x-l-ref*.4));i<Math.min(W,x-l+ref*.4);i+=2){
    if(mask[j*W+i]!==1)continue;
    const dx=l+i-x,dy=t+j-y,a=dx*co+dy*si,b=dy*co-dx*si;
    if(b<-.16*ref||b>-.02*ref||Math.abs(a)>.31*ref)continue;
    const k=Math.round(b/3),row=rows.get(k);
    if(row){row[0]=Math.min(row[0],a);row[1]=Math.max(row[1],a)}
    else rows.set(k,[a,a]);
   }
  }
  const spans=[...rows.values()].filter(([a,b])=>b-a>.16*ref);
  return {width:median(spans.map(([a,b])=>b-a))||ref*.34,
   shift:median(spans.map(([a,b])=>(a+b)/2))||0,estimated:spans.length<2};
 }
 function job(s,k){
  if(!s.frames?.[k]?.rig)throw RangeError('missing job frame');
  if(!cache.has(s)){
   const samples=s.frames.map(c=>measure(c,s)),ref=s.ref;
   const width=clamp(median(samples.map(a=>a.width)),.29*ref,.41*ref);
   const offset=median(samples.map(a=>a.shift));
   const frames=s.frames.map(({rig:r},i)=>{
    const a=samples[i],angle=r.hatRad;
    const dx=clamp(offset+clamp(a.shift-offset,-.018*ref,.018*ref),-.095*ref,.045*ref);
    const w=clamp(a.width,width*.97,width*1.03)*1.08;
    const p=pose(r.brow[0]+dx*Math.cos(angle)+.065*w*Math.sin(angle),r.brow[1]+dx*Math.sin(angle)-.065*w*Math.cos(angle),w,angle,s.sex,s.move==='front');
    return Object.freeze({...p,estimated:a.estimated});
   });
   cache.set(s,frames);
  }
  return cache.get(s)[k];
 }
 // A new item supplies transparent artwork, its band width and the brow pivot once.
 function register(id,d){
  if(typeof id!=='string'||!id.trim()||catalog.has(id))throw Error('invalid or duplicate hat');
  function profile(v){
   if(!v?.image||!pair(v.pivot)||!finite(v.band)||v.band<=0||!finite(v.angle??0))throw Error('invalid hat profile');
   return Object.freeze({image:v.image,back:v.back,pivot:[...v.pivot],band:v.band,angle:v.angle??0});
  }
  const data={side:profile(d),front:d.front&&profile(d.front)};
  catalog.set(id,(g,p,behind)=>{
   const v=p.front&&data.front||data.side,img=behind?v.back:v.image;
   if(!img||img.complete===false||!(img.naturalWidth??img.width))return false;
   g.rotate(v.angle);g.scale(56/v.band,56/v.band);
   g.drawImage(img,-v.pivot[0],-v.pivot[1]);return true;
  });
 }
 const presets=['straw_hat','traveler_leather_hat','sprout_slime_cap'];
 for(const [i,id] of presets.entries())catalog.set(id,(g,p,behind,source)=>{
  const parts=globalThis.PrologueParts;
  if(!parts)return false;
  const img=source||[parts.hatImage,parts.campImage,parts.huntImage][i]();
  if(!img.complete||!img.naturalWidth)return false;
  parts.hat(g,{local:true,hx:0,hy:0,u:1,m:'idle',k:0},behind,i===1,i===2,img);return true;
 });
 function draw(g,p,id,behind=false,source){
  const paint=catalog.get(id);
  if(!paint)return false;
  g.save();
  try{apply(g,p);return paint(g,p,behind,source)}finally{g.restore()}
 }
 // Cache the front silhouette once per asset/view. Clip only labelled hair,
 // never a rectangular portion of the face or a weapon crossing the head.
 const silhouettes=new Map(),clips=new WeakMap();
 function silhouette(id,p,surface){
  const key=id+'|'+p.front;
  if(silhouettes.has(key))return silhouettes.get(key);
  const cv=surface();cv.width=cv.height=224;
  const g=cv.getContext('2d',{willReadFrequently:true});
  if(!draw(g,pose(112,144,112,0,p.sex,p.front),id))return null;
  const data=g.getImageData(0,0,224,224).data;
  const top=new Int16Array(224).fill(224),bottom=new Int16Array(224).fill(-1);
  for(let y=0;y<224;y++)for(let x=0;x<224;x++)if(data[(y*224+x)*4+3]>96){
   top[x]=Math.min(top[x],y);bottom[x]=y;
  }
  cv.width=0;
  const value={top,bottom,data};
  silhouettes.set(key,value);
  if(silhouettes.size>12)silhouettes.delete(silhouettes.keys().next().value);
  return value;
 }
 function tucked(x,y,shape){
  // Leave trailing hair outside the band alone. Include a small seam
  // allowance so a moving fringe cannot peek through the band edges.
  return Math.abs(x-112)<=59&&shape.bottom[x]>=0&&y<Math.min(139,shape.top[x]+2);
 }
 function clipHair(g,s,k,id){
  const p=job(s,k),cell=s.frames[k];
  let cached=clips.get(cell);
  if(cached?.id!==id){
   const shape=silhouette(id,p,()=>document.createElement('canvas'));
   if(!shape)return;
   const {W,H,l,t,mask}=cell,scale=112/p.width,co=Math.cos(p.angle)*scale,si=Math.sin(p.angle)*scale;
   const path=new Path2D();
   path.rect(0,0,s.width/s.cols,s.height/s.rows);
   const radius=p.width*1.35;
   const end=Math.min(W,Math.ceil(p.x-l+radius));
   for(let j=Math.max(0,Math.floor(p.y-t-radius));j<Math.min(H,p.y-t+radius);j++){
    const dy=j+t+.5-p.y;
    let start=-1;
    for(let i=Math.max(0,Math.floor(p.x-l-radius));i<=end;i++){
     const dx=i+l+.5-p.x;
     if(i<end&&mask[j*W+i]===1&&tucked(Math.round(112+dx*co+dy*si),144+dy*co-dx*si,shape)){
      if(start<0)start=i;
     }else if(start>=0){path.rect(start+l,j+t,i-start,1);start=-1}
    }
   }
   cached={id,path};clips.set(cell,cached);
  }
  g.clip(cached.path,'evenodd');
 }
 function inspector(id,surface=()=>document.createElement('canvas')){
  return (s,k)=>{
   const p=job(s,k),c=s.frames[k],warnings=[];
   const shape=silhouette(id,p,surface);
   if(!shape)return ['이미지 미준비'];
   const {top,bottom,data}=shape;
   const co=Math.cos(p.angle),si=Math.sin(p.angle),scale=112/p.width;
   let overlap=0,leak=0,eyes=0,area=0;
   for(let x=48;x<=176;x++){
    if(bottom[x]<0)continue;
    for(let y=58;y<177;y++){
     const a=(x-112)/scale,b=(y-144)/scale;
     const i=Math.round(p.x+a*co-b*si-c.l),j=Math.round(p.y+a*si+b*co-c.t);
     const hair=i>=0&&j>=0&&i<c.W&&j<c.H&&c.mask[j*c.W+i]===1;
     const ink=data[4*(224*y+x)+3]>96;
     if(hair&&ink)overlap++;
     if(hair&&!tucked(x,y,shape)&&y<130&&y<top[x]-3)leak++;
     if(y>=157&&y<172&&(x>128&&x<150||p.front&&x<96&&x>74)){area++;if(ink)eyes++}
    }
   }
   if(p.estimated)warnings.push('머리 폭 추정');
   if(overlap<45)warnings.push('들뜸 의심');
   if(area&&eyes/area>.22)warnings.push('눈 가림 의심');
   if(leak>90)warnings.push('머리카락 돌출 의심');
   return warnings;
  };
 }
 return Object.freeze({pose,starter,job,register,draw,clipHair,inspector,ids:()=>[...catalog.keys()]});
});
