const motions={idle:'대기',walk:'걷기',jump:'점프',attack:'단검',punch:'주먹',rock:'돌 던지기',hit:'피격',death:'사망',rope:'밧줄'}
const labels={hat:'모자',shirt:'상의',pants:'하의',gloves:'장갑',boots:'신발',cape:'망토',weapon:'무기'}
const colors={hat:'#ffbc57',shirt:'#30d7cc',pants:'#a490ff',gloves:'#ff9b43',boots:'#85ce63',cape:'#5698ff',weapon:'#df6cff'}
function pose(actor,m,k){
 const src=actor[m==='death'?'hit':m]
 let i=k,x=0,y=0,r=0
 if(m==='death'){
  i=Math.min(3,k)
  const t=k*.076,u=Math.max(0,Math.min(1,(t-.09)/.39)),v=u*u*(3-2*u),h=Math.sin(Math.PI*Math.min(1,t/.22))
  x=25*v-9*h;y=-24*Math.sin(v*Math.PI/2)-(k===7?4:0);r=-1.49*v-.15*h
 }
 return {f:src.frames[i],height:src.height,x,y,r}
}
function unpack(f,d){
 const s=atob(f.mask),mask=new Uint8Array(d.W*d.H)
 let n=0
 for(let i=0;i<s.length;i+=2){
  let len=s.charCodeAt(i),id=s.charCodeAt(i+1)
  if(!len||!d.names[id])throw Error('part')
  mask.fill(id,n,n+len);n+=len
 }
 if(n!==mask.length)throw Error('size')
 return mask
}
function wardrobe(d,canvas){
 const lookup=d.names.map((_,i)=>Object.keys(d.slots).find(k=>d.slots[k].includes(i)))
 const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16))
 const palette=d.names.map((_,i)=>[0,2,4].map(v=>Math.round(158+93*Math.cos(i*2.39+v))))
 function layer(a,mode,enabled,id){
  let b=canvas(d.W,d.H),g=b.getContext('2d');g.drawImage(a.body,0,0)
  let pixels=g.getImageData(0,0,d.W,d.H),p=pixels.data
  let tint=lookup.map(k=>enabled[k]?rgb(colors[k]):null)
  a.mask.forEach((part,i)=>{
   if(!part)return
   let j=i*4
   if(id&&part!==id){p[j+3]=0;return}
   const tone=mode==='parts'?palette[part]:mode==='gear'?tint[part]:null
   if(!tone)return
   const l=(p[j]*.34+p[j+1]*.55+p[j+2]*.11)/133
   for(let c=0;c<3;c++)p[j+c]=tone[c]*Math.min(1,l)+Math.max(0,l-1)*80
  })
  g.putImageData(pixels,0,0);return b
 }
 function paint(g,a,m,state){
  const e=state.mode==='gear'?state.enabled:{},rear=m==='rope'
  const draw=k=>{if(a[k])g.drawImage(a[k],0,0)}
  if(!rear&&e.cape)draw('cape')
  if(e.hat)draw('hatBack')
  const body=layer(a,state.mode,e,state.part)
  g.drawImage(body,0,0)
  if(rear&&e.cape)draw('cape')
  if(e.weapon&&!['punch','rock'].includes(m)){
   draw('grip');draw('blade')
   if(!rear)for(const id of [8,9])g.drawImage(layer(a,state.mode,e,id),0,0)
  }
  if(e.hat)draw('hat')
 }
 function marks(g,q){
  g.strokeStyle='#182c36';g.lineWidth=2
  for(let s of ['A','B'])for(let chain of [['shoulder','elbow','wrist','hand'],['pelvis','knee','ankle']]){
   g.beginPath()
   for(let key of chain){let p=q[key==='pelvis'?key:key+s];if(p)g.lineTo(...p)}
   g.stroke();g.strokeStyle='#ffed9b';g.lineWidth=.8;g.stroke();g.strokeStyle='#182c36';g.lineWidth=2
  }
  for(let [k,p] of Object.entries(q))if(p){
   g.beginPath();g.arc(...p,2.2,0,Math.PI*2);g.fillStyle=['head','cape','grip','backWeapon'].includes(k)?'#ff765e':'#8bffe7';g.fill();g.lineWidth=.9;g.stroke()
  }
 }
 return {paint,marks,layer}
}
if(typeof module!=='undefined')module.exports={wardrobe,pose,unpack,motions,labels}
