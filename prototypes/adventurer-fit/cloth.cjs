const {createCanvas}=require('@napi-rs/canvas')
const tau=2*Math.PI
// Inextensible centre line, with a delayed bend toward the free end.
function bend(m,t,s){
 const lag=1.85*s
 if(m==='walk')return .165*Math.sin(2*t-lag)+.085*Math.sin(t-lag*.78)+.04*Math.sin(4*t-2*lag)
 if(m==='idle')return .082*Math.sin(t-lag)+.035*Math.sin(2*t-lag)
 const impulses={jump:[0,.12,.28,.23,-.16,-.28,-.06,0],attack:[0,.04,.14,.36,.14,-.14,0],punch:[0,.09,.18,.31,.04,-.06,0],rock:[0,.01,-.12,.24,.33,.05,0],hit:[-.14,.25,-.13,0]}
 const a=impulses[m]
 if(!a)return 0
 const f=Math.max(0,Math.min(a.length-1,t-s*1.2)),i=Math.floor(f)
 return a[i]+((a[i+1]??a[i])-a[i])*(f-i)
}
let source
function cloth(g,profiles,m,t){
 if(!source){
  let b=createCanvas(260,260),c=b.getContext('2d');c.translate(130,130);c.rotate(-.73)
  c.drawImage(profiles,576,576,192,192,-77,-13,91,106);source=c.getImageData(0,0,260,260).data
 }
 const c=createCanvas(106,144),ctx=c.getContext('2d'),px=ctx.createImageData(106,144)
 let cx=0,cy=0,curve=[]
 for(let j=0;j<130;j++){
  const s=j/106,a=bend(m,t,s)*Math.min(1,s*2.8)
  curve.push([cx,cy,Math.cos(a),Math.sin(a)])
  cx-=Math.sin(a);cy+=Math.cos(a)
 }
 for(let y=-15;y<129;y++)for(let x=-53;x<53;x++){
  let h=Math.max(0,y),u=x,v=y
  for(let step=0;step<3;step++){
   const [a,b,co,si]=curve[h]
   u=(x-a)*co+(y-b)*si;v=h+(y-b)*co-(x-a)*si
   h=Math.max(0,Math.min(129,Math.round(v)))
  }
  const i=((130+Math.round(v))*260+130+Math.round(u))*4
  if(!source[i+3])continue
  const l=((y+15)*106+x+53)*4
  for(let z=0;z<4;z++)px.data[l+z]=source[i+z]
 }
 ctx.putImageData(px,0,0)
 g.save();g.rotate(.73);g.drawImage(c,-53,-15);g.restore()
}
module.exports=cloth
