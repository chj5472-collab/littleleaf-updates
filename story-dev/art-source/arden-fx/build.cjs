'use strict';
// Run with Node and sharp from any directory. Keep the same scale for every
// frame of a cue. Pin the contact point to the floor, including the last wisps.
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
const dest=path.resolve(__dirname,'../../dist/assets/story/harvest/arden-fx');
async function pack(name,feet,cellHeight=208){
 const {data,info:{width,height}}=await sharp(path.join(__dirname,name+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(width!==1254||height!==1254)throw Error('Check sprite gutters and anchors for '+name);
 // Remove the soft outer halo before nearest-neighbor enlargement in the game.
 for(let k=3;k<data.length;k+=4)data[k]=data[k]<104?0:255;
 const layers=[];
 for(let n=0;n<16;n++){
  const row=n>>2,col=n%4;
  const x=Math.round(col*width/4),y=Math.round(row*height/4);
  const w=Math.round((col+1)*width/4)-x,h=Math.round((row+1)*height/4)-y;
  const crop={left:x,top:y,width:w,height:h};
  const sprite=await sharp(data,{raw:{width,height,channels:4}}).extract(crop)
   .resize(208,208,{kernel:'nearest',fit:'fill'}).raw().toBuffer();
  const offset=cellHeight-4-Math.round((feet[row]-y)*208/h);
  const tile=Buffer.alloc(208*cellHeight*4);
  for(let yy=0;yy<208;yy++)for(let xx=0;xx<208;xx++){
   const k=(yy*208+xx)*4;
   if(!sprite[k+3])continue;
   const v=yy+offset;
   if(xx<1||xx>=207||v<1||v>=cellHeight-1)throw Error([name,n,xx,v].join(' '));
   // Break up the square ends of the rising light with a stepped falloff.
   if(name==='release'&&n>=4){
    const tip=8+Math.abs(xx-104)*.34+(xx*17%11);
    const fade=Math.max(0,Math.min(1,(v-tip)/24,(202-v)/21));
    sprite[k+3]=Math.round(fade*5)*51;
   }
   sprite.copy(tile,(v*208+xx)*4,k,k+4);
  }
  layers.push({input:tile,raw:{width:208,height:cellHeight,channels:4},left:208*col,top:cellHeight*row});
 }
 await sharp({create:{width:832,height:cellHeight*4,channels:4,background:'#00000000'}})
  .composite(layers).webp({lossless:true,effort:5}).toFile(path.join(dest,name+'.webp'));
}
(async()=>{
 fs.mkdirSync(dest,{recursive:true});
 await pack('arrival',[226,556,852,1157],160);
 await pack('rupture',[281,595,910,1223]);
 await pack('release',[290,606,923,1236]);
})()
