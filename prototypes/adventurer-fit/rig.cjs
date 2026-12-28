// All positions are in half-resolution source cells, +x right / +y down.
// Near / far denote paint order, not an anatomical left/right assumption.
const names=['empty','hairBack','face','fringe','torso','pelvis',
 'upperArmA','forearmA','wristA','handA','upperArmB','forearmB','wristB','handB',
 'thighA','shinA','footA','thighB','shinB','footB']
const slots={hat:[],shirt:[4,6,7,10,11],pants:[5,14,15,17,18],gloves:[8,9,12,13],boots:[16,19],cape:[],weapon:[]}
const angles={idle:[0],walk:[.10,.09,.06,.10,.09,.06],attack:[.06,.14,.05,.11,.19,.10,.05],punch:[0,.12,.12,.18,.13,.06],rock:[0,.06,-.12,.24,.23,.05],jump:[.07,.13,.1,.1,.15,.08,.1],hit:[-.02,-.34,.24,.02]}
// Bent knees do not sit on the straight hip-to-ankle segment.
const knees={
 walk:[[70,133,98,124],[86,128,90,130],[85,128,76,130],[72,131,99,125],[84,127,81,128],[88,127,86,129]],
 jump:[[93,151,108,151],[107,148,125,142],[108,139,132,141],[130,138,151,122],[105,146,125,133],[62,142,92,150],[103,149,123,144]],
 attack:[[91,146,115,145],[89,144,117,143],[89,142,119,142],[92,144,122,142],[93,144,123,142],[95,142,120,142],[94,144,116,144]],
 punch:[[92,143,110,142],[117,139,148,135],[94,142,123,137],[86,140,133,136],[92,141,122,139],[92,143,110,142]],
 hit:[[69,122,88,121],[73,118,87,120],[69,122,85,123],[67,122,84,122]]
}
const elbows={attack:[[91,116,118,110],[87,105,117,119],[81,91,115,117],[119,97,118,110],[129,116,122,123],[94,113,118,118],[89,116,118,112]],
 rock:[[84,110,112,122],[83,110,119,99],[83,114,52,84],[92,110,132,89],[90,114,130,109],[85,110,113,110]]}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t=.5)=>a.map((x,i)=>x*(1-t)+b[i]*t)
function segment(x,y,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)))
 return (x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2
}
function anchors(o,z,w,h){
 const {hx,hy,ax,ay,k,m,sex,u}=o, female=sex==='female',mirror=m==='hit'&&female
 const [gx,gy,a,L]=o.guard,grip=[gx/2-7*u*Math.cos(a),gy/2-7*u*Math.sin(a)]
 let free=[],hip=[],feet=[[],[]],ankles=[o.boots.slice(0,2),o.boots.slice(3,5)]
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
  let i=4*(y*w+x);if(!z[i+3])continue
  let point=[x/2,y/2]
  if(z[i]===3&&dist(point,grip)>19*u)free.push(point)
  if(z[i]===1)hip.push(point)
  if(z[i]===2)feet[+(dist(point,ankles[1])<dist(point,ankles[0]))].push(point)
 }
 const mean=pts=>[0,1].map(d=>pts.reduce((sum,p)=>sum+p[d],0)/pts.length)
 let pelvis=hip.length?mean(hip):[hx,ay+50*u];pelvis[1]-=12*u
 const A=o.shoulder.slice(0,2),sign=mirror?-1:1
 if(mirror)A[0]=hx+10
 let B=[A[0]+sign*19*u,A[1]+1],handB=free.length>=6?mean(free):null
 if(m==='rock'&&k===2)B=[72,97]
 if(m==='rock'&&k===4)handB=[144,129]
 let joints={head:[hx,hy],cape:[ax,ay],pelvis,guard:[gx/2,gy/2],grip}
 for(let j=0;j<2;j++){
  const key=j?'B':'A',shoulder=j?B:A,hand=j?handB:grip
  let el=elbows[m]?.[k]?.slice(j*2,j*2+2)??mix(shoulder,hand||pelvis,.52)
  if(m==='walk'||m==='idle')el[0]-=1
  if(m==='punch'&&j===1&&k>0&&k<5)el[1]+=5
  joints['shoulder'+key]=shoulder
  joints['elbow'+key]=el
  joints['wrist'+key]=hand?mix(hand,el,Math.min(.54,9*u/(dist(hand,el)||1))):null
  joints['hand'+key]=hand
  let knee=knees[m]?.[k]?.slice(2*j,2*j+2)??mix(pelvis,ankles[j],.55)
  if(female&&m==='walk')knee[0]+=8
  if(feet[j].length>15)ankles[j]=mix(ankles[j],[mean(feet[j])[0]-2,mean(feet[j])[1]-9*u],.42)
  joints['knee'+key]=knee;joints['ankle'+key]=ankles[j]
 }
 return {joints,tilt:angles[m][k]||0,bladeAngle:a,length:L/2,unit:u}
}
function classify(x,y,f,zone,cloth,sex,skin){
 const q=f.joints,u=f.unit,[hx,hy]=q.head
 if(zone===2)return dist([x,y],q.ankleA)<dist([x,y],q.ankleB)?16:19
 if(zone===3){
  const b=q.handB&&dist([x,y],q.handB)<dist([x,y],q.handA),p=b?'B':'A'
  return (b?12:8)+(dist([x,y],q['hand'+p])<dist([x,y],q['wrist'+p])?1:0)
 }
 if(zone===1){
  if(y<q.pelvis[1]+4*u)return 5
  let score=Infinity,id=5
  for(let [p,base] of [['A',14],['B',17]]){
   let knee=q['knee'+p],ankle=q['ankle'+p]
   let hip=[q.pelvis[0]+(p==='A'?-6:6)*u,q.pelvis[1]]
   const s=segment(x,y,hip,knee),t=segment(x,y,knee,ankle)
   if(Math.min(s,t)<score){score=Math.min(s,t);id=base+(t<s?1:0)}
  }
  return id
 }
 if(cloth||y>hy+25*u&&skin){
  let best=1e6,part=4
  for(let [p,id] of [['A',6],['B',10]]){
   const a=q['shoulder'+p],b=q['elbow'+p],c=q['wrist'+p]
   if(!c)continue
   const d=segment(x,y,a,b),e=segment(x,y,b,c)
   if(Math.min(d,e)<best){best=Math.min(d,e);part=id+(e<d?1:0)}
  }
  if(best<(u*10)**2)return part
  if(cloth)return 4
 }
 if(y<hy+25*u||sex==='female'&&x<q.cape[0]-2*u&&y<q.pelvis[1]){
  const dx=(x-hx)/u,dy=(y-hy)/u
  if(dx< -6&&dy>0||dx< -14||dy< -16)return 1
  return dy>5||dy>0&&dx>2&&skin?2:3
 }
 if(y>q.pelvis[1]+5*u)return 5
 return 4
}
module.exports={names,slots,anchors,classify}
