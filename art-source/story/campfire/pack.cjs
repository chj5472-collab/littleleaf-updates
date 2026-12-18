'use strict';
// Node + sharp 0.35.6. Build all runtime textures from the three original PNGs.
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs');
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/campfire');
const blank=(width,height,channels=4)=>sharp({create:{width,height,channels,background:'#00000000'}});
async function piece(id,x,y,w,h,width,height,left,top){
 const image=sharp(path.join(__dirname,id+'.png')).extract({left:x,top:y,width:w,height:h}).resize(width,height,{fit:'fill'});
 if(id==='bank')return {left,top,input:await image.png().toBuffer()};
 const data=await image.ensureAlpha().raw().toBuffer();
 for(let j=3;j<data.length;j+=4)if(data[j]<48)data[j]=0;
 return {left,top,input:await sharp(data,{raw:{width,height,channels:4}}).png().toBuffer()};
}
// Bake a looping heat field. Each plume narrows as the rising gas cools,
// leans with the gust and separates into small billows at its tip.
function flames(){
 const size=80,n=48,cols=8,width=size*cols,height=size*n/cols;
 const data=Buffer.alloc(width*height*4),tau=Math.PI*2;
 const stops=[[.19,235,47,11,125],[.27,255,69,11,230],[.38,255,108,9,255],
  [.51,255,151,11,255],[.65,255,184,19,255],[.83,255,221,39,255],
  [1.08,255,244,111,255],[1.42,255,255,201,255]];
 for(let f=0;f<n;f++){
  const t=tau*f/n,heat=new Float32Array(size*size);
  for(const [j,[dx,lift,diam]] of [[-18,36,8],[-11,51,11],[1,70,12],[12,54,10],[19,32,7]].entries()){
   const s=t*(3+j%2)+j*3.7;
   const h=lift*(.88+.12*Math.sin(s)+.073*Math.cos(t*7+j));
   for(let k=0;k<19;k++){
    const u=(k+(t/tau*38)%1)/19;
    const y=73-u*h,drift=(3+7*u)*Math.sin(t*2-u*2);
    const x=40+dx*(1-.49*u)+u*drift+Math.sin(s-u*10)*(1+u*3)+1.8*Math.sin(t*7-u*16+j);
    const r=diam*(1-.75*u)*(.89+.17*Math.cos(17*u-s)+.14*Math.sin(t*8-22*u+j));
    const strength=(.66+.22*Math.sin(u*21-t*5+j))*Math.min(1,(1-u)*4,u*12);
    for(let yy=Math.max(1,Math.ceil(y-r*1.6));yy<=Math.min(76,y+r*1.6);yy++)
     for(let xx=Math.ceil(x-r);xx<=x+r;xx++){
      const v=1-((xx-x)**2+((yy-y)/1.6)**2)/(r*r);
      if(v>0)heat[yy*size+xx]+=strength*v*v*2.6/r;
     }
   }
  }
  for(let i=0;i<heat.length;i++){
   const a=heat[i],s=stops.findLast(row=>row[0]<=a);
   if(!s)continue;
   const k=4*((Math.floor(f/cols)*size+Math.floor(i/size))*width+f%cols*size+i%size);
   for(let b=0;b<4;b++)data[k+b]=s[b+1];
  }
 }
 return sharp(data,{raw:{width,height,channels:4}}).webp({lossless:true,effort:6}).toFile(path.join(out,'flame.webp'));
}
async function pack(){
 fs.mkdirSync(out,{recursive:true});
 // Camera travel 100 px. Bank moves 68 px against the fixed 1380 px path.
 // The top edge of the dirt path stays at y=550, its center is GROUND 574.
 await blank(1380,720,3).composite([
  await piece('bank',0,0,1738,677,1348,550,0,0),
  await piece('bank',0,677,1738,228,1380,170,0,550)
 ]).webp({quality:95,smartSubsample:true,effort:6}).toFile(path.join(out,'lake.webp'));
 const parts=[];
 for(const coords of [
  [48,260,618,294,216,102,2,2],[834,22,316,548,64,111,222,2],
  [33,603,615,567,104,96,290,2],[662,599,616,556,106,96,398,2]
 ])parts.push(await piece('firekit',...coords));
 // Anchor the two soles midway between the boots at (60,134) in each
 // 120x144 cell. The bound pack and raised hand can move independently.
 for(const [i,cx] of [245,746,1252,245,746,1252].entries()){
  const cy=i<3?499:1012;
  parts.push(await piece('trader',cx-225,cy-498,450,508,114,129,3+i%3*120,124+Math.floor(i/3)*144));
 }
 await blank(508,412).composite(parts).webp({lossless:true,effort:6}).toFile(path.join(out,'provisions.webp'));
 await flames();
}
pack().catch(e=>{console.error(e);process.exitCode=1});
