'use strict'
const fs=require('node:fs'),vm=require('node:vm'),{Path2D}=require('@napi-rs/canvas')
const {read,load,createCanvas,loadImage,moves}=require('./data.cjs')
const {names,slots,anchors,classify}=require('./rig.cjs')
const c=vm.createContext({Path2D,document:{createElement:()=>createCanvas(1,1)}})
c.window=c
for(let file of ['hat-fit','prologue-data','field-kit']){
 let src=read('gear/'+file+'.js').toString()
 if(file==='field-kit')src=src.replace('return Object.freeze({bake});','return {renderer};').replace('return Object.freeze({discard()', 'return Object.freeze({hat,cloak,knife,discard()')
 vm.runInContext(src,c)
}
const kit=c.LeafFieldKit.renderer(p=>p.startsWith('../')?load(p.split('/kit/')[1]):loadImage(read('gear/'+(p==='shop.webp'?'village.webp':p))))
const W=280,H=260
const image=()=>createCanvas(W,H)
const bytes=canvas=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
const encode=canvas=>canvas.toBuffer('image/png').toString('base64')
const shrink=canvas=>{let a=image();a.getContext('2d').drawImage(canvas,0,0,W,H);return a}
function crop(a,w,h,k){
 let g=createCanvas(w,h).getContext('2d');g.drawImage(a,-k*w,0);return bytes(g.canvas)
}
function place(f,ox,oy){
 for(let [id,p] of Object.entries(f.joints))if(p)f.joints[id]=[+(p[0]+ox).toFixed(1),+(p[1]+oy).toFixed(1)]
 return f
}
function encodeMask(a){
 let r=[]
 for(let i=0,j;i<a.length;i=j){
  for(j=i+1;j<a.length&&a[j]===a[i]&&j-i<255;j++);
  r.push(j-i,a[i])
 }
 return Buffer.from(r).toString('base64')
}
async function cell(sex,m,k){
 let key=sex+'/'+m,o=kit.infoFor(sex,m,k),w=zones.width/moves[m],h=zones.height
 let ox=140-w/4,oy=236-(h===320?145:h===360?175:190)
 const z=crop(zones,w,h,k),t=crop(cloth,w,h,k),f=anchors(o,z,w,h)
 const body=shrink(kit.sprite(sex,m,k,0,{weaponVisible:false}))
 const raw=bytes(body),mask=new Uint8Array(W*H)
 for(let i=0;i<mask.length;i++){
  if(!raw[i*4+3])continue
  let x=i%W-ox,y=Math.floor(i/W)-oy,l=4*(2*y*w+2*x)
  const id=z[l+3]?z[l]:0
  mask[i]=classify(x,y,f,id,t[l+3],sex,raw[i*4]>174&&raw[i*4+1]>97)
 }
 const layers={}
 for(let name of ['cape','hatBack','hat','blade','grip']){
  let a=image(),g=a.getContext('2d');g.translate(ox,oy)
  if(name==='cape')kit.cloak(g,o,false,true)
  if(name.startsWith('hat')){
   let fit=['hit','idle','walk'].includes(m)?{...o,u:o.u*(sex==='female'?.84:.87),hx:o.hx-o.u,hy:o.hy-o.u}:o
   kit.hat(g,fit,name==='hatBack',false,false)
  }
  if(name==='blade')kit.knife(g,o,false,true)
  if(name==='grip'){
   let [x,y,r]=o.guard;g.translate(x/2,y/2);g.rotate(r);g.scale(o.u,o.u)
   g.fillStyle='#381f29';g.fillRect(-18,-3,18,6);g.fillStyle='#d68351';g.fillRect(-17,-2,17,3)
  }
  layers[name]=encode(a)
 }
 return {...place(f,ox,oy),body:encode(body),mask:encodeMask(mask),...layers}
}
let zones,cloth
function rear(sex,p){
 const female=sex==='female',k=p%4
 const render=bit=>{
  const a=image();a.getContext('2d').drawImage(c.rear(bit,female,p,{},null),84,74);return a
 }
 const body=render(0),raw=bytes(body),mask=new Uint8Array(W*H)
 const pt=(x,y)=>[100+(p>=4?80-x:x),98+y]
 const joints={head:pt((female?[40,41,33,34]:[40,39,34,35])[k],[33,31,35,32][k]),
 cape:pt([40,41,37,36][k],54),pelvis:pt(39,84),shoulderA:pt(24,56),shoulderB:pt(53,54),
 elbowA:pt(17,61),elbowB:pt(60,k?41:60),handA:null,handB:k>1?pt(40,k===2?6:14):null,
 wristA:null,wristB:k>1?pt(42,k===2?12:20):null,kneeA:pt(31,k?103:94),kneeB:pt(45,k?89:107),
 ankleA:pt(36,k?121:105),ankleB:pt(45,k?102:125),grip:null,guard:null,backWeapon:pt([40,41,37,36][k],76)}
 const f={joints,unit:.7,tilt:0}
 const [pants,boots,gloves,shirt,hair]=[1,4,7,10,13].map(row=>{
  let a=image(),g=a.getContext('2d');g.translate(p>=4?180:100,98);if(p>=4)g.scale(-1,1)
  g.drawImage(c.climbSheet,(k+(female?4:0))*80,row*144,80,144,0,0,80,144);return bytes(a)
 })
 for(let i=0;i<mask.length;i++){
  let l=i*4+3;if(!raw[l])continue
  let x=i%W,y=Math.floor(i/W),a=p>=4?x>=140:x<140
  mask[i]=gloves[l]||y<120?(a?9:13):female&&hair[l]?1:boots[l]?(a?16:19):pants[l]?classify(x,y,f,1,false,sex,false):shirt[l]?(Math.abs(x-140)>14?(a?6:10):4):y<151?1:y<176?4:5
 }
 for(const [name,bit] of [['hat',2],['cape',64],['blade',1]]){
  const a=render(bit),g=a.getContext('2d'),r=g.getImageData(0,0,W,H),z=r.data
  for(let i=0;i<z.length;i+=4)if(z[i]===raw[i]&&z[i+1]===raw[i+1]&&z[i+2]===raw[i+2]&&z[i+3]===raw[i+3])z[i+3]=0
  g.putImageData(r,0,0);f[name]=encode(a)
 }
 return {...f,body:encode(body),mask:encodeMask(mask)}
}
async function run(){
 await kit.ready()
 c.climbSheet=await loadImage(read("assets/story/ascent/climb.webp"))
 vm.runInContext(read("maps/terrain-traversal.js").toString().replace("let rearArt;","let rearArt=window.climbSheet; window.rear=rearCel;"),c)
 const data={version:1,W,H,names,slots,actors:{}}
 for(const sex of ['male','female']){
  let result=data.actors[sex]={}
  result.rope={height:124,fps:7,frames:Array.from({length:8},(_,p)=>rear(sex,p))}
  for(let m of kit.motions){
   let key=sex+'/'+m.id
   await kit.prepare(sex,m.id)
   zones=await load(key+'-zones.png');cloth=await load(key+'-cloth.webp')
   let frames=[]
   for(let k=0;k<m.n;k++)frames.push(await cell(sex,m.id,k))
   result[m.id]={height:m[sex]/2,fps:m.fps,frames}
   kit.discard()
  }
 }
 fs.writeFileSync('frames.json',JSON.stringify(data))
}
run().catch(e=>{console.error(e);process.exitCode=1})
