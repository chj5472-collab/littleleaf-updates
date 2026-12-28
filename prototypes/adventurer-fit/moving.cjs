const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),{setup}=require('./flowing.cjs'),d=require('./frames.json'),{pose}=require('./wardrobe.js')
const names={idle:'대기',walk:'걷기',jump:'점프',attack:'대검 공격',punch:'주먹 공격',rock:'돌 던지기',rope:'밧줄 등반',hit:'피격',death:'사망'}
const order=Object.keys(names)
const actors=['male','female']
const text=(g,s,x,y,n,col,align='left')=>{g.fillStyle=col;g.font='bold '+n+'px "Noto Sans CJK KR"';g.textAlign=align;g.fillText(s,x,y)}
function box(g,x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function frame(img,sex,m,k){if(m==="walk")k=Math.floor(k/3);if(m==="idle")k=Math.floor(k/2)
 const {r,x,height}=pose(d.actors[sex],m,k)
 const s=200/height
 const hip=pose(d.actors[sex],m,k).f.joints.pelvis[0]
 const shift=m==="jump"||m==="punch"?140-hip:m==="attack"?143-hip:0
 const c=createCanvas(490,410),g=c.getContext("2d");g.translate(245+(x+shift)*s,253);g.rotate(r);g.scale(s,s);g.drawImage(img,-140,-236)
 const p=g.getImageData(0,0,c.width,c.height).data
 let bottom=0,left=c.width,right=0,top=c.height
 for(let y=0;y<410;y++)for(let x=0;x<490;x++)if(p[(y*490+x)*4+3]>32){
 bottom=y;top=Math.min(top,y);left=Math.min(x,left);right=Math.max(x,right)
 }
 if(!left||!top||right>=c.width-1||bottom>=c.height-1)throw Error([sex,m,k,top,bottom,left,right])
 const b=createCanvas(490,274),h=b.getContext('2d')
 let adjust=m==='death'?253-bottom-(k===7?5:0):m==='jump'?- [0,17,32,43,56,22,0][k]:0
 h.drawImage(c,0,adjust)
 if(top+adjust<0||bottom+adjust>265)throw Error([sex,m,k,top,bottom,adjust])
 return b
}
async function generate(){
 const src=await setup(),out={}
 for(let sex of actors){
  out[sex]={}
  for(let m of order)out[sex][m]=src[sex][m].map((img,k)=>frame(img,sex,m,k))
 }
 return out
}
module.exports={generate,actors,order,names,text,box}
if(require.main===module)generate().then(out=>{
 let a=createCanvas(1800,9*2*112),g=a.getContext('2d');g.fillStyle='#617d73';g.fillRect(0,0,a.width,a.height)
 let j=0
 for(let m of order)for(let sex of actors){
  out[sex][m].forEach((img,k)=>g.drawImage(img,180*k,j*112,180,101));j++
 }
 fs.writeFileSync('/tmp/all.png',a.toBuffer('image/png'))
})
