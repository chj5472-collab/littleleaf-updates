const {createCanvas,loadImage,read}=require('./data.cjs'),{Path2D}=require('@napi-rs/canvas'),{decode}=require('./grid.cjs')
const d=require('./frames.json'),{pose,unpack,motions}=require('./wardrobe.js'),vm=require('vm'),fs=require('fs')
const canvas=()=>createCanvas(280,260),ctx=a=>a.getContext('2d')
const inks={shirt:[147,82,45],pants:[214,180,134],boots:[139,78,43],gloves:[122,70,45]}
const gear=['weapon','','','hat','shirt','pants','gloves','boots','cape'].reduce((o,key,i)=>{if(key)o[key]={tier:0,warriorBasic:true,rect:[96*i,0],kit:i===0?'greatsword':null};return o},{})
async function setup(){
 const [atlas,profiles,art]=await Promise.all(['gear/warrior-basics.webp','gear/field-profiles.webp','assets/story/ascent/climb.webp'].map(n=>loadImage(read(n))))
 let c=vm.createContext({Path2D,document:{createElement:canvas},atlas,art,LeafFirstJob:{draw(g,it,x,y,s){g.drawImage(atlas,0,0,96,96,x,y,s,s)}},LeafFieldOutfit:{rearHat(g,it,x,y){g.drawImage(profiles,768,192,192,192,x-46,y-52,92,79);return true}}});c.window=c
 vm.runInContext(read('maps/terrain-traversal.js').toString().replace('let rearArt;','let rearArt=window.art;window.rear=rearCel;').replace('g.save();g.translate(x,y-20);','g.save();g.translate(x,y-22);').replace('15+14*t','21+8*t').replace('for(let i=-16;i<=16;i++)','for(let i=-21;i<=21;i++)').replace("backX=[40,41,37,36][k],backY=[72,71,74,72][k]","backX=[40,40,37,37][k],backY=[72,70,74,71][k]").replace('const t=j/length,mid=Math.round(drift*t*t);','const t=j/length,mid=Math.round((drift+3*Math.sin(k*1.57-2*t))*t*t);').replace('warriorArt,loading','warriorArt=window.atlas,loading'),c)
 function side(sex,m,k,f,weapon,turn=0,t=k){
  const {body,mask,frame}=require("./bind.cjs")(sex,m,k,f);f=frame;let a=canvas(),g=ctx(a),b=ctx(body),q=f.joints,[hx,hy]=q.head,[gx,gy]=q.grip,[cx,cy]=q.cape,u=f.unit
  const female=sex==='female',hit=m==='hit',walk=m==='walk',jump=m==='jump',attack=m==='attack'
  let pix=b.getImageData(0,0,280,260),p=pix.data
  const hand=canvas(),hands=ctx(hand).createImageData(280,260)
  for(let i=0;i<mask.length;i++){
   const j=i*4,id=mask[i];if(!id)continue
   let x=i%280,y=Math.floor(i/280)
   const slot=id===5||[14,15,17,18].includes(id)?'pants':id===16||id===19?'boots':[8,9,12,13].includes(id)?'gloves':[4,6,7,10,11].includes(id)?'shirt':null
   if(!slot)continue
   const l=(p[j]*.38+p[j+1]*.52+p[j+2]*.10)
   const tint=inks[slot],isSkin=p[j]>165&&p[j+1]>102&&p[j]-p[j+2]>45
   if(slot==='shirt'&&(isSkin||female&&p[j]>p[j+1]*1.6&&p[j+2]>p[j+1]*.65)||slot==='gloves'&&l>191&&y>gy+u*2)continue
   const ratio=l/(slot==='pants'?88:slot==='shirt'?105:slot==='gloves'?167:116)
   for(let ch=0;ch<3;ch++)p[j+ch]=l<40?p[j+ch]:tint[ch]*Math.min(1.18,ratio)+Math.max(0,l-161)*.52
  }
  b.putImageData(pix,0,0)
  if(hit&&!female&&k===1)b.clearRect(0,0,108,175)
  if(hit&&!female&&k!==1){
   const src=side('female','hit',0,d.actors.female.hit.frames[0],false).body
   const x=k===0?125:122
   b.clearRect(x-3,221,18,15)
   for(let y=210;y<236;y++){
    const h=y-210,t=Math.max(0,1-h/17),dx=Math.round(x+7*t)
    b.drawImage(src,110,y,21-Math.round(h*.2),1,dx,y,18-Math.round(h*.14),1)
   }
  }
  if(walk){b.save();b.globalCompositeOperation="destination-over";b.fillStyle="#a58057";b.beginPath();b.ellipse(140,179,15,11,0,0,Math.PI*2);b.fill();b.restore()}
  const arm=walk?require("./stride.cjs").lift(body,f,sex,t):null
  let angle=walk?.02:jump?.10:hit?.0:m==="idle"?-.12:.08
  g.save();g.translate(f.neck[0]+3*u,f.neck[1]+4*u);g.rotate(angle+turn*.55);g.scale(u*(1+turn*.24),u)
  require("./cloth.cjs")(g,profiles,m,t);g.restore()
  g.save();g.translate(hx,hy);g.rotate(f.tilt);g.scale(u,u);g.beginPath();g.rect(-500,-500,1000,1000);g.moveTo(-39,-100);g.lineTo(34,-100);g.lineTo(34,1);g.lineTo(26,4);g.lineTo(26,-3);g.lineTo(21,-9);g.lineTo(17,-15);g.lineTo(-13,-19);g.lineTo(-21,-5);g.lineTo(-39,-4);g.closePath();g.clip("evenodd");g.scale(1/u,1/u);g.rotate(-f.tilt);g.translate(-hx,-hy);g.drawImage(body,0,0);g.restore()
  if(arm)arm.draw(g)
  require("./collar.cjs")(g,f,sex,m,k,body)
  // Profile leather cap, fitted by the skull rather than the top of the hair.
  g.save();g.translate(hx,hy);g.rotate(f.tilt);g.scale(u,u)
  const width=hit?107:jump?100:99
  g.translate(hit?-1:-2,0);g.scale(width/192,width/192);g.translate(-100,-125);g.drawImage(profiles,0,64,160,69,0,64,160,69);g.drawImage(profiles,0,133,160,42,0,133,160,22)
  g.restore()
  if(m==="rock"&&k===2){g.save();g.beginPath();g.ellipse(hx-36,hy-4,13,16,0,0,Math.PI*2);g.clip();g.drawImage(body,0,0);g.restore()}
  const rad=hit?(female?.38-turn*.105:2.88-turn*.22)-turn:attack?[.31,2.5,-2.35,-.38,.39,.34,.31][k]:.31
  if(arm){
   g.save();g.translate(...arm.hand);g.rotate(arm.angle-2.35619449);g.scale(.86,.86);g.drawImage(atlas,0,0,96,96,-82,-14,96,96);g.restore();g.save();g.beginPath();g.arc(...arm.hand,8,0,Math.PI*2);g.clip();arm.draw(g);g.restore()
  }else if(weapon){
   g.save();g.translate(gx,gy);g.rotate(rad-2.35619449);g.scale(u*.86,u*.86)
   g.drawImage(atlas,0,0,96,96,-82,-14,96,96);g.restore()
   const now=b.getImageData(0,0,280,260).data
   for(let i=0;i<mask.length;i++)if(Math.hypot(i%280-gx,Math.floor(i/280)-gy)<10*u&&([8,9,12,13].includes(mask[i])||Math.hypot(i%280-gx,Math.floor(i/280)-gy)<6*u))hands.data.set(now.subarray(i*4,i*4+4),i*4)
   ctx(hand).putImageData(hands,0,0);g.drawImage(hand,0,0)
  }
  return {a,body,rad}
 }
 let table={}
 for(const [sex,actor] of Object.entries(d.actors)){
  let frames=table[sex]={}
  for(const [m,src] of Object.entries(actor)){
   if(m==="walk"||m==="idle"){const n=m==="walk"?18:12;frames[m]=Array.from({length:n},(_,i)=>{let k=Math.floor(i*6/n);return side(sex,m,k,src.frames[k],true,0,2*Math.PI*i/n).a});continue}
   frames[m]=src.frames.map((f,k)=>{
    if(m==='rope'){
     let a=canvas();ctx(a).drawImage(c.rear(0,sex==='female',k,gear,'greatsword'),84,74);return a
    }
    return side(sex,m,k,f,!['rock','punch'].includes(m)).a
   })
  }
 }
 for(const [sex,actor] of Object.entries(d.actors))table[sex].death=Array.from({length:10},(_,k)=>{const {f,r}=pose(actor,"death",k);return side(sex,"hit",sex==="female"?1:0,actor.hit.frames[sex==="female"?1:0],true,r).a})
 return table
}
module.exports={setup}
