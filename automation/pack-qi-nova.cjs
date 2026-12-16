const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas');
(async()=>{
 const rects=[],size=884;
 for(let i=0;i<48;i++){
  let c=createCanvas(size,size),q=c.getContext('2d');
  q.imageSmoothingQuality='high';
  q.drawImage(await loadImage('source/'+i+'.png'),0,0,size,size);
  let d=q.getImageData(0,0,size,size),x0=size,y0=size,x1=0,y1=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let index=(y*size+x)*4+3;
   if(d.data[index]<3){d.data[index]=0;continue;}
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y0,y);y1=Math.max(y,y1);
  }
  q.putImageData(d,0,0);
  if(x1<x0||y1<y0)throw Error('Empty nova frame '+i);let w=x1-x0+1,h=y1-y0+1;
  let b=createCanvas(w,h);b.getContext('2d').drawImage(c,-x0,-y0);
  fs.writeFileSync('overlay/dist/assets/qi-ult/nova-'+i+'.webp',b.toBuffer('image/webp',88));rects.push([x0,y0,w,h]);
 }
 fs.writeFileSync('rects.json',JSON.stringify(rects));
})();
