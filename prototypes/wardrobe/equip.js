const rig=RIGDATA
const palettes=[
 null,[[19,23,49],[38,64,125],[122,167,228]],[[26,17,38],[79,49,92],[172,122,163]],
 [[18,23,44],[47,70,113],[144,191,229]],[[41,12,17],[125,32,47],[239,115,77]],
 [[26,19,35],[48,61,95],[141,176,219]],[[48,21,25],[111,52,39],[225,144,74]],
 [[46,26,33],[193,121,47],[255,238,148]],[[25,21,45],[101,102,150],[231,237,255]]
]
const groups={legs:['하의','기본','남빛','자두빛'],shoes:['신발','기본','강철 장화','적갈색 장화'],hands:['장갑','맨손','남빛 장갑','가죽 장갑'],hair:['머리','갈색','금발','은발'],helmet:['투구','벗기','새잎 투구'],cape:['망토','벗기','진홍','청록']}
const gear={legs:1,shoes:1,hands:1,hair:1,helmet:1,cape:1},shades=new Map()
function choose(name){
 let v=name==='royal'?1:name==='forest'?2:0
 for(let k of Object.keys(gear))gear[k]=k==='helmet'?+(v===1):v
 topID=['standard','blue','red'][v];weapon=v?'leaf':'basic';refresh()
}
for(let [id,[label,...choices]] of Object.entries(groups)){
 const row=document.createElement('nav');row.id=id;row.innerHTML='<strong>'+label+'</strong>';el('items').append(row)
 menu(id,Object.fromEntries(choices.map((s,n)=>[id+n,s])),k=>gear[id]=Number(k.slice(-1)))
}
function paint(g,key,n,w,h){
 const zone=img(key+'-zones.png');if(!zone.naturalWidth)return
 const cols=[0,gear.legs,gear.shoes&&gear.shoes+2,gear.hands&&gear.hands+4,gear.hair&&gear.hair+6]
 if(!cols.some(Boolean))return
 const token=key+'_'+n+cols.join('')
 if(!shades.has(token)){
  const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h
  const b=tmp.getContext('2d',{willReadFrequently:true});b.drawImage(zone,n*w,0,w,h,0,0,w,h)
  const pixels=b.getImageData(0,0,w,h),a=pixels.data
  for(let k=0;k<a.length;k+=4){
   if(!a[k+3])continue
   let P=palettes[cols[a[k]]],z=a[k+1]/128
   if(!P){a[k+3]=0;continue}
   if(a[k+2])P=[[94,47,21],[210,138,46],[255,236,149]]
   let j=z>=1?1:0;z-=j
   for(let c=0;c<3;c++)a[k+c]=P[j][c]*(1-z)+P[j+1][c]*z
  }
  b.putImageData(pixels,0,0)
  if(shades.size>22)shades.delete(shades.keys().next().value)
  shades.set(token,tmp)
 }
 g.drawImage(shades.get(token),0,0)
}
function cloak(g,key,n){
 const [, ,ax,ay,u]=rig[key][n],phase=n*6.283185/map[key].length
 const moving=/walk|jump|attack/.test(key),wind=moving?.86:.23
 const colors=gear.cape===1?['#381720','#751a32','#ba3040','#f25d4c']:['#0e2630','#0a505b','#148785','#51ccc1']
 g.save();g.translate(ax*2,ay*2);g.scale(2*u,2*u)
 function pt(t,v){
 let wave=Math.sin(phase-3*t+v*1.4),trail=(26+wind*40)*t**1.3
 return [5-trail+(v-.5)*(14+32*t)+wave*6*t,(87-wind*24)*t+v*5+Math.sin(phase-4*t+v*4)*wind*t*10+4*Math.sin(12*v)*t**4]
 }
 function panel(a,b,l,r,col,stroke){
  g.beginPath()
  for(let j=0;j<=20;j++)g.lineTo(...pt(a+(b-a)*j/20,l))
  for(let j=0;j<=16;j++)g.lineTo(...pt(b,l+(r-l)*j/16))
  for(let j=20;j>=0;j--)g.lineTo(...pt(a+(b-a)*j/20,r))
  for(let j=16;j>=0;j--)g.lineTo(...pt(a,l+(r-l)*j/16))
  g.closePath();g.fillStyle=col;g.fill();if(stroke){g.strokeStyle=colors[0];g.lineWidth=1.6;g.stroke()}
 }
 panel(0,1,0,1,colors[1],true);panel(0,.99,.04,.64,colors[2]);panel(.1,.96,.11,.22,colors[3]);panel(.25,.97,.4,.5,colors[1]);panel(.9,.934,.015,.99,'#f4c067');panel(0,.91,.025,.055,'#ffda87')
 g.restore()
}
function hat(g,key,n){
 const h=img('helmet.png');if(!h.naturalWidth)return
 const [hx,hy,,,u]=rig[key][n]
 g.save();g.translate(hx*2,hy*2);g.scale(2*u,2*u)
 g.rotate(/jump|walk/.test(key)?.085:0)
 g.drawImage(h,159,178,1266,657,-47,-33,83,43);g.restore()
}
