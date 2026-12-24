const fs=require('fs'),sharp=require('sharp'),dir=__dirname+'/../../dist/assets/story/harvest/attacks/';
fs.mkdirSync(dir,{recursive:true});
const ids=["barleyMouse","plumpSparrow","strawRaccoon","stoneGoat","chestnutHedgehog","maneBoar","ram","beak","rust","coil","hound","pike"];
function breaks(v,n){
 let a=[0],step=v.length/n;for(let j=1;j<n;j++){
  let best=Infinity,pos=-1;
  for(let k=Math.floor((j-.25)*step);k<(j+.25)*step;k++){
   const e=(v[k]+v[k-1])*100+Math.abs(k-step*j);
   if(e<best){pos=k;best=e}
  }
  if(best>100)console.log('low gutter',j,pos,best|0);
  a.push(pos)
 }
 a.push(v.length);return a;
}
async function pack(n){
 let item=n===-1;
 const im=sharp(__dirname+'/harvest-'+(item?'loot':'vfx'+n)+'.png');
 const {data,info:{width:w,height:h}}=await im.ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const cols=4,rows=item?3:4,yy=Array(h).fill(0),frames=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4+3;
  if(data[k]<112)data[k]=0;else{yy[y]++;data[k]=255}
 }
 const Y=breaks(yy,rows);
 for(let j=0;j<rows;j++){
  const xx=Array(w).fill(0);
  for(let y=Y[j];y<Y[j+1];y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3])xx[x]++;
  const X=breaks(xx,cols),parts=[];
  for(let i=0;i<4;i++){
   let l=w,t=h,b=0,r=0;
   for(let y=Y[j];y<Y[j+1];y++)for(let x=X[i];x<X[i+1];x++)if(data[(y*w+x)*4+3]){
    l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y)
   }
   parts.push({left:l,top:t,width:r-l+1,height:b-t+1})
  }
  const dim=item?96:208,ratio=Math.min(1,(dim-8)/Math.max(...parts.flatMap(p=>[p.width,p.height])));
  for(const [i,p] of parts.entries()){
   const z=item?Math.min(1,(dim-8)/Math.max(p.width,p.height)):ratio;
   const width=Math.round(p.width*z),height=Math.round(p.height*z);
   const layer=await sharp(data,{raw:{width:w,height:h,channels:4}}).extract(p).resize(width,height,{kernel:item?'lanczos3':'nearest',fit:'fill'}).png().toBuffer();
   const draw={input:layer,left:Math.round((dim-width)/2),top:Math.round((dim-height)/2)};
   if(item)await sharp({create:{width:dim,height:dim,channels:4,background:'#00000000'}}).composite([draw]).webp({lossless:true}).toFile(dir+ids[j*4+i]+'.webp');
   else frames.push({...draw,left:dim*i+draw.left,top:dim*j+draw.top})
  }
 }
 if(!item)await sharp({create:{width:832,height:832,channels:4,background:'#00000000'}}).composite(frames).webp({quality:94,alphaQuality:100}).toFile(dir+'sparks-'+n+'.webp');
}
(async()=>{for(const i of [-1,0,1,2])await pack(i)})()
