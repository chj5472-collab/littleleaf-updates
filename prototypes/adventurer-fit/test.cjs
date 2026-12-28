const {createCanvas,ImageData}=require('@napi-rs/canvas'),{PNG}=require('pngjs'),fs=require('fs'),assert=require('assert')
const d=require('./frames.json'),{wardrobe,pose,unpack,motions,labels}=require('./wardrobe.js'),w=wardrobe(d,createCanvas)
const enabled=Object.fromEntries(Object.keys(labels).map(k=>[k,true]))
function decode(f){
 let a={mask:unpack(f,d)}
 for(let key of ['body','hat','hatBack','cape','blade','grip'])if(f[key]){
  const {data,width,height}=PNG.sync.read(Buffer.from(f[key],'base64'))
  assert(width===280&&height===260)
  if(key==='body')for(let i=0;i<a.mask.length;i++)assert(!!a.mask[i]===!!data[i*4+3])
  const b=createCanvas(width,height);b.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data),width,height),0,0);a[key]=b
 }
 for(let p of Object.values(f.joints))if(p)assert(p.every(Number.isFinite))
 return a
}
let sheet=createCanvas(1200,680),g=sheet.getContext('2d'),count=0
g.fillStyle='#102525';g.fillRect(0,0,1200,680)
function text(t,x,y,n,col){g.fillStyle=col;g.font='bold '+n+'px "Noto Sans CJK KR"';g.fillText(t,x,y)}
text('L I T T L E   L E A F     /     0 1',30,36,15,'#91d9c0')
text('모험가  ·  장비 착용 테스트',30,83,32,'#fff1c9')
text('남녀 공통 기준    /    동작 9종    /    장비 7부위',802,80,17,'#bed3c9')
for(let [j,actor] of Object.values(d.actors).entries()){
 for(let m of Object.keys(motions))for(let k=0;k<(m==='death'?10:actor[m].frames.length);k++){
  let {f,height,x,y,r}=pose(actor,m,k),a=decode(f)
  let b=createCanvas(d.W,d.H)
  w.paint(b.getContext('2d'),a,m,{enabled,mode:'gear'});count++
  const ctx=createCanvas(600,440).getContext('2d');ctx.translate(300+2*x,383+2*y);ctx.rotate(r);ctx.scale((m==='death'?222:294)/height,(m==='death'?222:294)/height);ctx.drawImage(b,-140,-236)
  for(let [i,[motion,index,title]] of [['idle',0,'기본 모습'],['idle',0,'부위 분리'],['walk',1,'걷기'],['attack',1,'단검 공격'],['rope',1,'밧줄']].entries()){
   if(m!==motion||index!==k)continue
   g.save();g.translate(22+232*i,111+273*j)
   g.fillStyle='#1e3a38';g.beginPath();g.roundRect(0,0,224,263,12);g.fill()
   g.textAlign='center';text((j?'여':'남')+'   /   '+title,112,239,16,'#d8e9da')
   g.translate(112,207);g.scale(172/height,172/height)
   if(i<2){b=createCanvas(d.W,d.H);w.paint(b.getContext('2d'),a,m,{enabled,mode:i?'parts':'base'})}
   g.drawImage(b,-140,-236);g.restore()
  }
 }
}
console.log(count)
fs.writeFileSync('preview.png',sheet.toBuffer('image/png'))
