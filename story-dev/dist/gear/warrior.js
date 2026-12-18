'use strict';
// One byte of ownership per texel in a cropped source cell. No approximate resampling of the source.
((root,make)=>{
 if(typeof module==='object'&&module.exports)module.exports=make(require('./job-layers.js'));
 else root.LeafWarriorParts=make(root.LeafJobLayers);
})(globalThis,L=>{
 const names=Object.freeze(['body','hair','shirt','pants','boots','gloves','weapon','offhand']);
 const swatches=[[251,204,151],[159,90,56],[68,214,145],[89,153,246],[190,103,215],[255,180,47],[255,74,62],[47,225,247]];
 const prefix=typeof document==='undefined'?'':new URL('warrior/',document.currentScript.src).href;
 const sizes=new Set(['greatsword','swordShield','dualBlades','unarmed']);
 const keyOf=s=>s.sex+'-'+s.kit;
 function unpack(data,key){
  const offset=data.indexOf(10);
  if(offset<1||offset>500000)throw Error('전사 장비 헤더 오류');
  const header=JSON.parse(new TextDecoder().decode(data.subarray(0,offset)));
  if(header.version!==1||header.key!==key)throw Error('전사 장비 버전 오류');
  let pos=offset+1;
  const sheets=new Map();
  for(const sheet of header.sheets){
   if(sheet.job!=='warrior'||keyOf(sheet)!==key||sheets.has(sheet.path)||sheet.frames.length!==sheet.count)
    throw Error('전사 원본 목록 오류');
   sheet.frames.forEach((cell,k)=>{
    const {w,h}=L.frame(sheet,k),{l,t,W,H,rig}=cell;
    if(![l,t,W,H].every(Number.isInteger)||W<=0||H<=0||l<0||t<0||W+l>w||H+t>h||
       L.validate(sheet,k,rig).length||pos+W*H>data.length)throw Error('전사 프레임 오류');
    cell.mask=data.subarray(pos,pos+W*H);pos+=W*H;
   });
   sheets.set(sheet.path,sheet);
  }
  if(pos!==data.length)throw Error('전사 장비 길이 오류');
  return sheets;
 }
 async function load(sex,kit,signal){
  if(!['male','female'].includes(sex)||!sizes.has(kit))throw Error('지원하지 않는 전사 원본');
  const key=sex+'-'+kit;
  const res=await fetch(prefix+key+'.bin',{signal});
  if(!res.ok)throw Error('전사 장비 파일을 읽을 수 없습니다.');
  const bytes=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(signal?.aborted)throw new DOMException('cancelled','AbortError');
  return unpack(new Uint8Array(bytes),key);
 }
 // Bridge gaps covered by steel using opposing edges from the same pose. Leave the outer silhouette transparent.
 function uncover(cell,src,out){
  const {mask,W,H}=cell,n=W*H;
  const scale=cell.span/100,maxSpan=Math.ceil(scale*21);
  const shield=cell.rig?.offhand?.center,hand=cell.rig?.freeHandZone;
  const best=new Uint16Array(n);
  const stride=Math.max(1,Math.round(Math.max(W,H)/150));
  function scan(first,step,count){
   let start=-1;
   for(let x=0,i=first;x<count;x++,i+=step){
    if(mask[i]>=6){if(start<0)start=x;continue}
    if(start<0)continue;
    const len=x-start,prev=i-step*(len+1);
    if(start>0&&len<=maxSpan&&src[prev*4+3]>90&&src[i*4+3]>90){
     const usable=j=>j>=0&&j<n&&mask[j]<6&&src[j*4+3]>170;
     const a=usable(prev-stride*step)?prev-stride*step:prev;
     const b=usable(i+stride*step)?i+stride*step:i;
     const cost=1+len*(mask[a]===mask[b]?2:3)*(step>W||step===W-1?1.4:1);
     for(let k=1,j=prev+step;k<=len;k++,j+=step){
      if(best[j]&&best[j]<=cost)continue;
      if(shield&&mask[j]===7){
       // Never pull a face or a knee across the full width of a removed shield.
       if(len>scale*10&&(!hand||Math.abs(Math.floor(j/W)+cell.t-hand[1])>4*scale))continue;
       if(Math.abs(j%W+cell.l-shield[0])<scale&&len>scale*15)continue;
      }
      best[j]=cost;
      const f=mask[a]===mask[b]?Math.round(4*k/(len+1))/4:+(k*2>len+1);
      for(let c=0;c<3;c++)out[j*4+c]=Math.round(src[a*4+c]*(1-f)+src[b*4+c]*f);
      out[j*4+3]=255;
     }
    }
    start=-1;
   }
  }
  for(let y=0;y<H;y++)scan(y*W,1,W);
  for(let x=0;x<W;x++){
   scan(x,W,H);scan(x,W+1,Math.min(W-x,H));scan(x,W-1,Math.min(x+1,H));
  }
  for(let y=1;y<H;y++){
   scan(y*W,W+1,Math.min(W,H-y));scan(y*W+W-1,W-1,Math.min(W,H-y));
  }
  // Blend only newly uncovered texels. Keep original pixels (especially the gripping fingers) intact.
  const scratch=new Uint8ClampedArray(out.length);
  for(let d=stride*2;d>=1;d=Math.floor(d/2)){
   scratch.set(out);
   for(let i=0;i<n;i++)if(best[i]){
    const x=i%W,p=i*4;
    let r=out[p],g=out[p+1],b=out[p+2],m=1;
    for(const j of [x>=d?i-d:-1,x+d<W?i+d:-1,i-d*W,i+d*W]){
     if(!scratch[4*j+3])continue;
     r+=scratch[4*j];g+=scratch[4*j+1];b+=scratch[4*j+2];m++;
    }
    if(m<=2){out[p+3]=0;continue}
    const weight=(d===1&&m<5?.58:1)/m;
    out[p]=r*weight;out[p+1]=g*weight;out[p+2]=b*weight;
   }
  }
  return out;
 }
 // A dark moss cloth under the training plate. Retain the belt, outlines and skin.
 const cloth=[[47,37,26],[60,53,31],[74,72,39],[91,91,49],[114,111,57],[142,135,75],[171,157,93]];
 function undress(bytes,p){
  const r=bytes[p],g=bytes[p+1],b=bytes[p+2];
  if(r<55||b<g-12&&g-b>28||r-b>68)return;
  const c=cloth[Math.min(6,Math.floor(g/37))];
  bytes[p]=c[0];bytes[p+1]=c[1];bytes[p+2]=c[2];
 }
 function paint(cell,src,mode='original'){
  const {mask}=cell;
  if(src.length!==4*mask.length)throw RangeError('잘못된 전사 원본 크기');
  const out=new Uint8ClampedArray(src.length),slot=names.indexOf(mode);
  const bare=mode==='hidden'||mode==='base';
  if(slot<0&&!bare&&!['original','parts','cloth','joints'].includes(mode))throw RangeError('잘못된 전사 부위');
  for(let i=0;i<mask.length;i++){
   const id=mask[i],p=i*4;
   if((slot>=0&&slot!==id)||(bare&&id>=6))continue;
   out[p+3]=src[p+3];
   if(mode==='parts'){
    const tint=swatches[id];
    for(let c=0;c<3;c++)out[p+c]=Math.round(src[p+c]*.25+tint[c]*.75);
   }else{
    out[p]=src[p];out[p+1]=src[p+1];out[p+2]=src[p+2];
    if(id===2&&(mode==='cloth'||mode==='base'))undress(out,p);
   }
  }
  return bare?uncover(cell,src,out):out;
 }
 function surface(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas;
 }
 function read(image,sheet,k){
  const cell=sheet.frames[k],{l,t,W,H}=cell,f=L.frame(sheet,k);
  const canvas=surface(W,H),g=canvas.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,f.sx+l,f.sy+t,W,H,0,0,W,H);
  const src=g.getImageData(0,0,W,H).data;
  canvas.width=0;
  return src;
 }
 function layer(cell,src,mode){
  const {l,t,W,H}=cell,canvas=surface(W,H),g=canvas.getContext('2d');
  g.putImageData(new ImageData(paint(cell,src,mode),W,H),0,0);
  return {image:canvas,rect:[0,0,W,H,l,t]};
 }
 function render(image,sheet,k,mode){
  return layer(sheet.frames[k],read(image,sheet,k),mode);
 }
 // Ready for LeafJobLayers.draw. The source is sampled once per frame, with no destructive erase.
 // Disjoint alpha keeps pre-existing finger and crossing-blade occlusion at the original edges.
 function split(image,sheet,k){
  const cell=sheet.frames[k],src=read(image,sheet,k),layers={};
  for(let i=0;i<names.length;i++)if(cell.counts[i]){
   // The inventory slot is "gloves", the shared paint order calls the visible hand "glove".
   const name=names[i];
   layers[name==='gloves'?'glove':name]=layer(cell,src,name);
  }
  return layers;
 }
 function trace(g,f,rig,x,y,unit,dir,px){
  const at=p=>L.world(f,p,x,y,unit,dir);
  g.save();
  try{
   g.lineWidth=px*1.5;
   function line(points,color){
    const list=points.filter(Boolean).map(at);
    if(!list.length)return;
    g.strokeStyle=color;g.beginPath();g.moveTo(...list[0]);
    for(const point of list.slice(1))g.lineTo(...point);
    g.stroke();
    for(const point of list){
     g.beginPath();g.arc(...point,3*px,0,2*Math.PI);
     g.fillStyle='#132d25';g.fill();g.stroke();
    }
   }
   line([rig.brow,rig.cape,rig.shoulder,rig.shirtCenter,rig.hip,rig.pantsCenter],'#fff5b1');
   line([rig.shoulder,rig.elbow,rig.gripZone],'#6dff99');
   for(let i=0;i<2;i++)line([rig.hip,rig.knees[i],rig.bootTops[i]],i?'#ffe993':'#67e5ff');
   const blade=(r,color)=>line([r.guard,[r.guard[0]+r.bladeLength*Math.cos(r.bladeRad),
    r.guard[1]+r.bladeLength*Math.sin(r.bladeRad)]],color);
   if(rig.guard)blade(rig,'#ff6d49');
   if(rig.offhand?.guard)blade(rig.offhand,'#54ecff');
   line([rig.freeHandZone,rig.offhand?.center],'#54ecff');
  }finally{g.restore()}
 }
 return Object.freeze({names,unpack,load,paint,render,split,trace});
});
