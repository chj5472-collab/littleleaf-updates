const {unpack}=require('./wardrobe.js')
const {decode}=require('./grid.cjs')
const data=require('./frames.json')
const legIds=new Set([5,14,15,16,17,18,19])
// Exchange the lower-body pixels below the belt. Use the same source pose for
// head, upper body, cloak, arm and blade throughout the walking cycle.
function stride(sex,m,k,f){
 const src=data.actors[sex][m].frames[0],idle=m==='idle'
 const dy=(idle?[0,0,-1,-1,-1,0]:[1,-2,-1,1,-2,-1])[k]
 const dx=idle?0:(sex==="female"?-10:-3)+[0,1,1,0,-1,-1][k]
 const raw=decode(f.body),img=decode(src.body),read=c=>c.getContext('2d').getImageData(0,0,280,260)
 const p=read(raw).data,q=read(img),r=q.data.slice(),a=unpack(f,data),b=unpack(src,data),mask=new Uint8Array(a.length)
 q.data.fill(0)
 const offset=Math.round(140-f.joints.pelvis[0])
 for(let i=0;i<a.length;i++){
  const y=Math.floor(i/280)
  if(legIds.has(a[i])&&y>161){
   const j=i+offset;mask[j]=a[i];q.data.set(p.subarray(i*4,i*4+4),j*4)
  }
 }
 for(let i=0;i<b.length;i++){
  const y=Math.floor(i/280)
  if(!b[i]||legIds.has(b[i])&&y>178||y>193)continue
  const j=i+dx+dy*280
  mask[j]=b[i];q.data.set(r.subarray(i*4,i*4+4),j*4)
 }
 img.getContext('2d').putImageData(q,0,0)
 const joints=Object.fromEntries(Object.entries(src.joints).map(([key,p])=>[key,p&&[p[0]+dx,p[1]+dy]]))
 return {body:img,mask,frame:{...src,joints}}
}
function bind(sex,m,k,f){
 let {body,mask,frame}=m==='walk'||m==='idle'?stride(sex,m,k,f):{body:decode(f.body),mask:unpack(f,data),frame:f}
 const u=f.unit,q=frame.joints,[gx,gy]=q.grip,[cx,cy]=q.cape
 let x=0,y=0,n=0
 mask.forEach((id,i)=>{
  if(![8,9,12,13].includes(id))return
  const a=i%280,b=Math.floor(i/280)
  if(Math.hypot(a-gx,b-gy)>u*10)return
  x+=a;y+=b;n++
 })
 const grip=n?[Math.round(x/n),Math.round(y/n)]:q.grip
 const hit=m==='hit',female=sex==='female'
 const neck=[cx+u*(hit?(female?[-3,0,-2,-1][k]:[-6,8,-12,-5][k]):m==='attack'?[-2,-4,-3,-4,-6,-3,0][k]:m==='rock'&&k===2?-9:m==='jump'?-4:m==='punch'?-4:0),
 cy+u*(hit?(female?-7:[-6,-9,-8,-6][k]):m==='attack'||m==='jump'?-4:-3)].map(Math.round)
 return {body,mask,frame:{...frame,neck,joints:{...q,grip}}}
}
module.exports=bind
