// Optional build step. Pack the field sprites in LeafEquipment.allIds order.
// The two existing atlases, including their menu backgrounds, stay unchanged.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),sharp=require('sharp');
const dir=path.join(__dirname,'../dist/gear');
const fs=require('node:fs'),vm=require('node:vm');
const E=vm.runInNewContext(fs.readFileSync(path.join(dir,'model.js'),'utf8')+';window.LeafEquipment',{window:{}});
const cell=84,body=72,columns=7;

// Start outside the item. A pale shirt, gloves and metal highlights surrounded
// by ink share the paper palette and must not be keyed out by colour alone.
function clearPaper(buf,w){
 const stack=[],seen=new Uint8Array(w*w);
 function visit(i){
  const k=i*4;
  if(buf[k+3]&&(buf[k]<185||buf[k+1]<157||buf[k+2]<109))return;
  if(seen[i])return;
  seen[i]=1;buf[k+3]=0;
  stack.push(i);
 }
 for(let x=0;x<w;x++){
  visit(x);visit(w*(w-1)+x);visit(x*w);visit(x*w+w-1);
 }
 while(stack.length){
  const i=stack.pop(),x=i%w;
  if(x)visit(i-1);
  if(x<w-1)visit(i+1);
  if(i>=w)visit(i-w);
  if(i<w*w-w)visit(i+w);
 }
}
async function tile(file,i,w,cols,paper){
 const raw={width:w,height:w,channels:4};
 const rgba=await sharp(file).extract({left:i%cols*w,top:Math.floor(i/cols)*w,width:w,height:w})
  .ensureAlpha().raw().toBuffer();
 if(paper)clearPaper(rgba,w);
 const pixels=await sharp(rgba,{raw}).trim({threshold:16,background:'#0000'})
  .resize(body,body,{fit:'contain',background:'#0000'}).raw().toBuffer();
 // Mask at double field resolution. A one-pixel warm rim and a short dark
 // under-edge keep the silhouette readable against both caves and sunlit grass.
 const output=Buffer.alloc(cell*cell*4),pad=(cell-body)/2;
 const alpha=(x,y)=>x<0||x>=body||y<0||y>=body?0:pixels[(y*body+x)*4+3];
 for(let y=-pad;y<body+pad;y++)for(let x=-pad;x<body+pad;x++){
  const n=((y+pad)*cell+x+pad)*4,k=(body*y+x)*4;
  const a=alpha(x,y);
  let rim=false,shadow=false;
  for(let v=-4;v<=2;v++)for(let u=-3;u<=3;u++){
   if(alpha(x+u,y+v)<112)continue;
   if(u*u+v*v<=5)rim=true;
   if(u*u+(v+1)**2<=9)shadow=true;
  }
  if(!rim&&!shadow)continue;
  const bg=rim?(y<body*.6?[255,236,161]:[246,189,94]):[67,33,25];
  const t=Math.min(1,Math.max(0,(a-40)/180));
  for(let c=0;c<3;c++)output[n+c]=Math.round(t?pixels[k+c]*t+bg[c]*(1-t):bg[c]);
  output[n+3]=rim?255:213;
 }
 return output;
}
async function build(){
 const ids=E.allIds;
 assert.deepEqual([...ids],[...E.ids,...E.campIds,...E.huntIds]);
 assert.equal(ids.length,columns*3);
 const width=columns*cell,height=3*cell;
 const output=Buffer.alloc(width*height*4);
 for(let j=0;j<ids.length;j++){
  const hunt=E.huntIds.indexOf(ids[j]);
  const buf=hunt<0?await tile(path.join(dir,'icons.webp'),j,96,7,true):
   await tile(path.join(dir,'hunt.webp'),hunt,128,4,false);
  // Fail the rebuild if a replacement poster leaks into the sprite gutter.
  const alpha=(x,y)=>buf[(y*cell+x)*4+3];
  let solid=0;
  for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
   const a=alpha(x,y);
   if(x<2||y<2||x>=cell-2||y>=cell-2)assert.equal(a,0,ids[j]+' gutter');
   if(a===255)solid++;
  }
  assert(solid>cell*cell*.12&&solid<cell*cell*.80,ids[j]+' silhouette');
  const x=(j%columns)*cell,y=Math.floor(j/columns)*cell;
  for(let r=0;r<cell;r++)buf.copy(output,((y+r)*width+x)*4,r*cell*4,(r+1)*cell*4);
 }
 return sharp(output,{raw:{width,height,channels:4}}).webp({lossless:true}).toBuffer();
}
if(require.main===module)build().then(data=>fs.writeFileSync(path.join(dir,'drops.webp'),data));
module.exports={build};
