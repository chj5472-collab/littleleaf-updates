const sharp=require('sharp'),path=require('path');
const out=path.resolve(__dirname,'../../dist/gear/front');
const pages=[['f8a2',6,5],['3856',6,5],['9c61',4,7],['5ca8',5,5]];
(async()=>{for(const [name,cols,rows] of pages){
 const {data,info:{width:w,height:h}}=await sharp(path.join(__dirname,name+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let j=0;j<data.length;j+=4){
  const d=Math.min(data[j+1],data[j+2])-data[j];
  if(d>82)data.fill(0,j,j+4);
  else if(d>5){data[j+1]-=d;data[j+2]-=d}
 }
 const tiles=[];
 for(let i=0;i<rows*cols;i++){
  const col=i%cols,row=Math.floor(i/cols);
  const ys=name==='9c61'?[0,241,465,695,925,1160,1392,h]:name==='3856'?[0,230,458,672,900,h]:Array.from({length:rows+1},(_,n)=>Math.round(n*h/rows));
  let x0=Math.round(col*w/cols),x1=Math.round((col+1)*w/cols),y0=ys[row],y1=ys[row+1];
  if(name==='3856'&&col===4)x1=1110;
  if(name==='3856'&&col===5)x0=1110;
  if(name==='3856'&&i===16)x1=1009;
  if(name==='3856'&&i===22)x1=1009;
  if(name==='5ca8'&&i===24)x1=1120;
  let l=w,t=h,b=0,r=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(data[(w*y+x)*4+3]){
   l=Math.min(x,l);t=Math.min(y,t);b=Math.max(y,b);r=Math.max(x,r);
  }
  if(l===x0||r===x1-1||t===y0||b===y1-1)console.log(name,i,l,t,r,b);
  let sprite=sharp(data,{raw:{width:w,height:h,channels:4}}).extract({left:l,top:t,width:r-l+1,height:b-t+1});
  if(name==='9c61'&&[13,20,21,22].includes(i))sprite=sprite.flip();
  const input=await sprite.resize(144,168,{fit:'fill'}).png().toBuffer();
  tiles.push({input,left:col*148+2,top:row*172+2});
 }
 await sharp({create:{width:cols*148,height:rows*172,channels:4,background:'#00000000'}}).composite(tiles).webp({quality:96,alphaQuality:100,smartSubsample:true}).toFile(out+'/'+name+'.webp')
}})()
